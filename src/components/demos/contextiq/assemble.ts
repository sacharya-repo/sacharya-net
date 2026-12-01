import packJson from './pack.json';
import { canonicalize, sha256 } from './hash';
import { scenarioById } from './scenarios';
import {
  CITATION_FLOOR,
  POLICY_VERSION,
  type AssembleInput,
  type AssemblyResult,
  type Citation,
  type DroppedItem,
  type GraphEdge,
  type Ledger,
  type Outcome,
  type Pack,
  type PolicyDecision,
  type StageTrace,
} from './types';

const pack = packJson as Pack;

interface Candidate {
  id: string;
  kind: 'graph' | 'evidence' | 'temporal' | 'episodic' | 'inference';
  text: string;
  confidence: number;
  tokens: number;
  phi: boolean;
  sourceType: string;
}

export function latencyFor(count: number): number {
  return Math.max(120, Math.min(250, 120 + count * 6));
}

function intentFor(query: string): 'diagnosis_lookup' | 'prior_auth_history' | 'plan_as_of' | 'claim_status' {
  if (/diagnos/i.test(query)) return 'diagnosis_lookup';
  if (/prior[- ]auth/i.test(query)) return 'prior_auth_history';
  if (/which plan|plan covered/i.test(query)) return 'plan_as_of';
  return 'claim_status';
}

function entitiesIn(query: string): string[] {
  const found = query.match(/\b[A-Z]{2,4}-DEMO-[A-Z0-9]+\b/g) ?? [];
  return [...new Set(found)];
}

function validOn(from: string, to: string | null, asOf: string): boolean {
  return from <= asOf && (to === null || asOf <= to);
}

function neighborhood(seeds: string[], hops: number): { nodeIds: string[]; edges: GraphEdge[] } {
  const instance = pack.edges.filter((edge) => edge.graph === 'instance');
  const adjacent = new Map<string, GraphEdge[]>();
  for (const edge of instance) {
    const from = adjacent.get(edge.from) ?? [];
    from.push(edge);
    adjacent.set(edge.from, from);
    const to = adjacent.get(edge.to) ?? [];
    to.push(edge);
    adjacent.set(edge.to, to);
  }
  const seen = new Set(seeds.filter((id) => pack.nodes.some((node) => node.id === id)));
  let frontier = [...seen];
  for (let depth = 0; depth < hops; depth += 1) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const edge of adjacent.get(id) ?? []) {
        const other = edge.from === id ? edge.to : edge.from;
        if (!seen.has(other)) {
          seen.add(other);
          next.push(other);
        }
      }
    }
    frontier = next;
  }
  const edges = instance.filter((edge) => seen.has(edge.from) && seen.has(edge.to));
  return { nodeIds: [...seen].sort(), edges };
}

function conceptsFor(intent: ReturnType<typeof intentFor>) {
  const labels =
    intent === 'diagnosis_lookup'
      ? ['Diagnosis', 'Member', 'Claim']
      : intent === 'prior_auth_history'
        ? ['PriorAuth', 'Claim', 'Member', 'Authorization']
        : intent === 'plan_as_of'
          ? ['Plan', 'Coverage', 'Member']
          : ['Claim', 'Plan', 'Member', 'Provider'];
  return pack.concepts.filter((concept) => labels.includes(concept.label));
}

function stage(
  index: number,
  id: StageTrace['id'],
  label: string,
  inputCount: number,
  outputCount: number,
  dropped: number,
  sentence: string,
  detail: string,
): StageTrace {
  return {
    id,
    index,
    label,
    input_count: inputCount,
    output_count: outputCount,
    latency_ms: latencyFor(outputCount),
    dropped,
    sentence,
    detail,
  };
}

function stableInput(input: AssembleInput) {
  return {
    asOf: input.asOf,
    confidenceFloor: input.confidenceFloor,
    hops: input.hops,
    includeEpisodic: input.includeEpisodic,
    scenarioId: input.scenarioId,
    scopes: {
      contextRead: input.scopes.contextRead,
      phiRead: input.scopes.phiRead,
      policyOverride: input.scopes.policyOverride,
    },
    tokenBudget: input.tokenBudget,
  };
}

export function evaluate(input: AssembleInput) {
  const scenario = scenarioById(input.scenarioId);
  const query = scenario.query;
  const intent = intentFor(query);
  const entities = entitiesIn(query);
  const dropped: DroppedItem[] = [];
  const warnings: string[] = [];

  const aligned = conceptsFor(intent);
  const graph = neighborhood(entities, input.hops);
  const graphNodes = pack.nodes.filter((node) => graph.nodeIds.includes(node.id));
  const evidence = pack.evidence.filter((chunk) => chunk.scenario === input.scenarioId);
  const consideredFacts = pack.facts.filter((fact) => entities.includes(fact.entity));
  const validFacts = consideredFacts.filter((fact) => validOn(fact.valid_from, fact.valid_to, input.asOf));
  for (const fact of consideredFacts) {
    if (!validFacts.includes(fact)) {
      dropped.push({ id: fact.id, stage: 'temporal', reason: 'not valid at as-of' });
    }
  }
  const episodePool = pack.episodes.filter((episode) => episode.entities.some((id) => entities.includes(id)));
  const episodes = input.includeEpisodic ? episodePool : [];

  const diagnosis = intent === 'diagnosis_lookup';
  const phiLifted = input.scopes.phiRead;
  const override = input.scopes.policyOverride;
  const phiDeny = diagnosis && !phiLifted && !override;
  const phiRedact = diagnosis && !phiLifted && override;
  const scopeDeny = !input.scopes.contextRead;

  const decisions: PolicyDecision[] = pack.policies.map((policy) => {
    if (policy.id === 'POL-SCOPE-CONTEXT') {
      return {
        id: policy.id,
        name: policy.name,
        decision: scopeDeny ? 'deny' : 'allow',
        detail: scopeDeny ? 'context:read is missing.' : 'context:read is present.',
      };
    }
    if (policy.id === 'POL-PHI-DENY') {
      if (!diagnosis) return { id: policy.id, name: policy.name, decision: 'skip', detail: 'The query does not ask for diagnosis codes.' };
      if (phiDeny) return { id: policy.id, name: policy.name, decision: 'deny', detail: 'phi:read is missing. The section is required.' };
      if (phiRedact) return { id: policy.id, name: policy.name, decision: 'redact', detail: 'policy:override redacts the section. It does not grant phi:read.' };
      return { id: policy.id, name: policy.name, decision: 'allow', detail: 'phi:read is present.' };
    }
    if (policy.id === 'POL-PHI-REDACT') {
      if (!diagnosis || phiLifted) {
        return { id: policy.id, name: policy.name, decision: diagnosis ? 'allow' : 'skip', detail: diagnosis ? 'phi:read is present. Text stays.' : 'No diagnosis section in this query.' };
      }
      return { id: policy.id, name: policy.name, decision: 'redact', detail: 'Diagnosis text is not released without phi:read.' };
    }
    if (policy.id === 'POL-CLAIM-STATUS') {
      return { id: policy.id, name: policy.name, decision: intent === 'claim_status' ? 'allow' : 'skip', detail: policy.note };
    }
    if (policy.id === 'POL-PLAN-TIME') {
      return { id: policy.id, name: policy.name, decision: intent === 'plan_as_of' ? 'allow' : 'skip', detail: policy.note };
    }
    return { id: policy.id, name: policy.name, decision: intent === 'prior_auth_history' ? 'allow' : 'skip', detail: policy.note };
  });

  const planFact = validFacts.find((fact) => fact.predicate === 'enrolled_in');
  const claimFact = validFacts.find((fact) => fact.predicate === 'claim_status');
  const inferences: Candidate[] = [];
  if (planFact && graphNodes.some((node) => node.type === 'Claim')) {
    inferences.push({
      id: 'INF-PLAN-CLAIM',
      kind: 'inference',
      text: `The claim is read against ${planFact.value}, the plan valid on ${input.asOf}.`,
      confidence: 0.88,
      tokens: 80,
      phi: false,
      sourceType: 'inference',
    });
  }
  if (intent === 'prior_auth_history' && graphNodes.some((node) => node.type === 'PriorAuth')) {
    inferences.push({
      id: 'INF-AUTH',
      kind: 'inference',
      text: 'Prior-auth decisions in the neighbourhood are the history. They are not a new authorization.',
      confidence: 0.86,
      tokens: 80,
      phi: false,
      sourceType: 'inference',
    });
  }

  const redactText = (text: string, phi: boolean) => (phi && (phiDeny || phiRedact || (!phiLifted && diagnosis)) ? 'Redacted. phi:read is required.' : text);

  const candidates: Candidate[] = [
    ...graphNodes.map((node) => ({
      id: node.id,
      kind: 'graph' as const,
      text: node.label,
      confidence: node.confidence,
      tokens: node.tokens,
      phi: node.type === 'Diagnosis',
      sourceType: 'graph_node',
    })),
    ...evidence.map((chunk) => ({
      id: chunk.id,
      kind: 'evidence' as const,
      text: chunk.text,
      confidence: chunk.score,
      tokens: chunk.tokens,
      phi: chunk.phi,
      sourceType: 'vector_chunk',
    })),
    ...validFacts.map((fact) => ({
      id: fact.id,
      kind: 'temporal' as const,
      text: `${fact.predicate} = ${fact.value}`,
      confidence: fact.confidence,
      tokens: fact.tokens,
      phi: fact.phi,
      sourceType: 'temporal_fact',
    })),
    ...episodes.map((episode) => ({
      id: episode.id,
      kind: 'episodic' as const,
      text: episode.text,
      confidence: episode.confidence,
      tokens: episode.tokens,
      phi: false,
      sourceType: 'episodic',
    })),
    ...inferences,
  ];

  const seen = new Set<string>();
  const unique = candidates.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
  const aboveFloor = unique.filter((item) => {
    if (item.confidence < input.confidenceFloor) {
      dropped.push({ id: item.id, stage: 'rerank', reason: 'below confidence floor' });
      return false;
    }
    return true;
  });
  aboveFloor.sort((a, b) => b.confidence - a.confidence || a.id.localeCompare(b.id));

  const kept: Candidate[] = [];
  let used = 0;
  for (const item of aboveFloor) {
    if (used + item.tokens <= input.tokenBudget) {
      kept.push(item);
      used += item.tokens;
    } else {
      dropped.push({ id: item.id, stage: 'budget', reason: 'over token budget' });
    }
  }

  const citations: Citation[] = kept.map((item) => ({
    source_id: item.id,
    source_type: item.sourceType,
    text_preview: redactText(item.text, item.phi).slice(0, 180),
    confidence: item.confidence,
  }));
  const coverage = kept.length === 0 ? 0 : citations.length / kept.length;
  const policyBlocked = scopeDeny || phiDeny;
  const coverageBlocked = !policyBlocked && coverage < CITATION_FLOOR;
  let outcome: Outcome = 'ASSEMBLED';
  if (policyBlocked || coverageBlocked) outcome = 'WITHHELD';
  else if (dropped.length > 0 || phiRedact) outcome = 'TRIMMED';

  if (!input.includeEpisodic && episodePool.length > 0) {
    warnings.push('Episodic memory is off. Prior decisions are not in the package.');
  }
  if (dropped.some((item) => item.stage === 'budget')) warnings.push(`Context trimmed to fit the token budget (${input.tokenBudget}).`);
  if (dropped.some((item) => item.stage === 'rerank')) warnings.push('Items under the confidence floor were dropped.');
  if (dropped.some((item) => item.stage === 'temporal')) warnings.push('Facts outside the as-of date were dropped.');
  if (phiRedact) warnings.push('Diagnosis text is redacted. policy:override does not grant phi:read.');
  if (phiDeny) warnings.push('Diagnosis codes are withheld. phi:read is required.');
  if (scopeDeny) warnings.push('The package is withheld. context:read is required.');
  if (coverageBlocked) warnings.push('Citation coverage is under 90%. The package is withheld.');

  const planName = planFact?.value ?? 'no plan in force';
  const claimStatus = claimFact?.value;
  const delivered = outcome !== 'WITHHELD';
  const packageText = !delivered
    ? 'No package. The agent does not receive context for this query.'
    : [
        planFact ? `Plan in force: ${planName}.` : '',
        claimStatus ? `Claim status: ${claimStatus}.` : '',
        `${kept.length} items, ${citations.length} citations, ${used} tokens.`,
      ]
        .filter(Boolean)
        .join(' ');

  const headline =
    outcome === 'WITHHELD'
      ? phiDeny
        ? 'The package is withheld. Diagnosis codes require phi:read.'
        : scopeDeny
          ? 'The package is withheld. context:read is missing.'
          : 'The package is withheld. Citation coverage is under 90%.'
      : outcome === 'TRIMMED'
        ? intent === 'plan_as_of'
          ? `Trimmed. On ${input.asOf} the plan in force is ${planName}.`
          : 'Trimmed. The package is usable, and some items were left out.'
        : intent === 'plan_as_of'
          ? `Assembled. On ${input.asOf} the plan in force is ${planName}.`
          : claimStatus
            ? `Assembled. Claim status is ${claimStatus} under ${planName}.`
            : 'Assembled. The package fits, and every kept item is cited.';

  const detail = delivered
    ? `${packageText} Citation coverage ${Math.round(coverage * 100)}%.`
    : 'The ledger still records the row. The agent gets nothing to answer from.';
  const accountability = 'The context platform is accountable for what was assembled. The agent is accountable for the answer it gives from that package.';

  const temporalDropped = consideredFacts.length - validFacts.length;
  const floorDropped = unique.length - aboveFloor.length;
  const budgetDropped = aboveFloor.length - kept.length;
  const stages: StageTrace[] = [
    stage(1, 'extract', 'Extract', 1, entities.length, 0, `Intent ${intent.replaceAll('_', ' ')}. Entities: ${entities.join(', ') || 'none'}.`, `Query tokens bound to ${entities.length} identifiers.`),
    stage(2, 'align', 'Align', entities.length, aligned.length, 0, `Bound to ${aligned.map((concept) => concept.label).join(', ')}.`, `${aligned.length} ontology concepts.`),
    stage(3, 'traverse', 'Traverse', entities.length, graphNodes.length, 0, `${graphNodes.length} nodes and ${graph.edges.length} edges within ${input.hops} hops.`, `Neighbourhood of ${entities.join(', ')}.`),
    stage(4, 'retrieve', 'Retrieve', 1, evidence.length, 0, `${evidence.length} evidence chunks from the fixed similarity table.`, 'No embeddings. Scores are packed with the scenario.'),
    stage(5, 'temporal', 'Temporal', consideredFacts.length, validFacts.length, temporalDropped, temporalDropped ? `${validFacts.length} facts valid on ${input.asOf}. ${temporalDropped} fell outside.` : `${validFacts.length} facts valid on ${input.asOf}.`, `as_of ${input.asOf}.`),
    stage(6, 'episodic', 'Episodic', episodePool.length, episodes.length, 0, input.includeEpisodic ? `${episodes.length} prior decisions for these entities.` : 'Episodic memory is off. Prior decisions stay out.', input.includeEpisodic ? 'Ranked by the entity overlap in the pack.' : 'Stage toggle excluded the section.'),
    stage(7, 'policy', 'Policy', pack.policies.length, decisions.filter((item) => item.decision !== 'skip').length, policyBlocked ? 1 : 0, policyBlocked ? 'A required section is denied.' : phiRedact ? 'A section is redacted.' : 'No required section is denied.', decisions.map((item) => `${item.id} ${item.decision}`).join(' · ')),
    stage(8, 'infer', 'Infer', 1, inferences.length, 0, inferences.length ? inferences.map((item) => item.text).join(' ') : 'No derived fact from the rules that fired.', `${inferences.length} inferences.`),
    stage(9, 'rerank', 'Rerank', unique.length, aboveFloor.length, floorDropped, floorDropped ? `${floorDropped} items fell under the floor of ${input.confidenceFloor.toFixed(2)}.` : 'Nothing fell under the confidence floor.', 'Deduped by id, then ordered by confidence.'),
    stage(10, 'budget', 'Budget', aboveFloor.length, kept.length, budgetDropped, budgetDropped ? `${used} tokens kept of a ${input.tokenBudget} budget. ${budgetDropped} items did not fit.` : `${used} tokens. The budget is ${input.tokenBudget}.`, 'Lowest confidence leaves first.'),
    stage(11, 'cite', 'Cite', kept.length, citations.length, 0, coverage >= CITATION_FLOOR ? `Citation coverage ${Math.round(coverage * 100)}%.` : `Citation coverage ${Math.round(coverage * 100)}%. Under the 90% floor.`, 'Every surviving item receives one citation.'),
  ];

  const diagnostics = {
    stage1_entities: entities.length,
    stage2_concepts: aligned.length,
    stage3_nodes: graphNodes.length,
    stage3_edges: graph.edges.length,
    stage4_evidence: evidence.length,
    stage5_temporal: validFacts.length,
    stage6_episodic: episodes.length,
    stage7_policies: decisions.filter((item) => item.decision !== 'skip').length,
    stage8_inferences: inferences.length,
  };

  const ledger = {
    policy_version: POLICY_VERSION,
    as_of: input.asOf,
    outcome,
    stages,
    dropped: [...dropped].sort((a, b) => a.id.localeCompare(b.id)),
    citations,
    token_estimate: used,
    token_budget: input.tokenBudget,
    delivered,
    intent,
    query,
    warnings,
    policy_decisions: decisions,
    retrieval_diagnostics: diagnostics,
    citation_coverage: Number(coverage.toFixed(4)),
    package_text: packageText,
  };

  return { outcome, headline, detail, accountability, stages, ledger };
}

export async function assemble(input: AssembleInput): Promise<AssemblyResult> {
  const evaluated = evaluate(input);
  const request_id = (await sha256(canonicalize(stableInput(input)))).slice(0, 16);
  const body = { request_id, ...evaluated.ledger };
  const checksum = await sha256(canonicalize(body));
  const ledger: Ledger = { ...body, checksum };
  return {
    outcome: evaluated.outcome,
    headline: evaluated.headline,
    detail: evaluated.detail,
    accountability: evaluated.accountability,
    stages: evaluated.stages,
    ledger,
    checksum,
    request_id,
  };
}

export { pack };
