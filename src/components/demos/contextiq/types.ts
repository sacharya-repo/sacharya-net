export const POLICY_VERSION = 'payer-context@2.1.0';
export const CITATION_FLOOR = 0.9;

export type Outcome = 'ASSEMBLED' | 'TRIMMED' | 'WITHHELD';
export type ScenarioId = 'claim_status' | 'auth_history' | 'plan_asof' | 'diagnosis';
export type Hops = 1 | 2 | 3;

export interface Scopes {
  contextRead: boolean;
  phiRead: boolean;
  policyOverride: boolean;
}

export interface AssembleInput {
  scenarioId: ScenarioId;
  tokenBudget: number;
  confidenceFloor: number;
  asOf: string;
  hops: Hops;
  scopes: Scopes;
  includeEpisodic: boolean;
}

export interface Concept {
  id: string;
  label: string;
  definition: string;
}

export interface GraphNode {
  id: string;
  type: string;
  label: string;
  tokens: number;
  confidence: number;
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  rel: string;
  graph: 'ontology' | 'instance';
}

export interface EvidenceChunk {
  id: string;
  scenario: ScenarioId;
  text: string;
  score: number;
  tokens: number;
  phi: boolean;
  entities: string[];
}

export interface TemporalFact {
  id: string;
  entity: string;
  predicate: string;
  value: string;
  valid_from: string;
  valid_to: string | null;
  confidence: number;
  tokens: number;
  phi: boolean;
}

export interface Episode {
  id: string;
  entities: string[];
  text: string;
  confidence: number;
  tokens: number;
  occurred: string;
}

export interface Policy {
  id: string;
  name: string;
  effect: 'allow' | 'redact' | 'deny';
  section: string;
  requires: string;
  note: string;
}

export interface Pack {
  version: string;
  citationFloor: number;
  concepts: Concept[];
  nodes: GraphNode[];
  edges: GraphEdge[];
  evidence: EvidenceChunk[];
  facts: TemporalFact[];
  episodes: Episode[];
  policies: Policy[];
}

export interface DroppedItem {
  id: string;
  stage: string;
  reason: string;
}

export interface Citation {
  source_id: string;
  source_type: string;
  text_preview: string;
  confidence: number;
}

export interface PolicyDecision {
  id: string;
  name: string;
  decision: 'allow' | 'redact' | 'deny' | 'skip';
  detail: string;
}

export interface StageTrace {
  id: string;
  index: number;
  label: string;
  input_count: number;
  output_count: number;
  latency_ms: number;
  dropped: number;
  sentence: string;
  detail: string;
}

export interface Ledger {
  request_id: string;
  policy_version: string;
  as_of: string;
  outcome: Outcome;
  stages: StageTrace[];
  dropped: DroppedItem[];
  citations: Citation[];
  token_estimate: number;
  token_budget: number;
  checksum?: string;
  delivered: boolean;
  intent: string;
  query: string;
  warnings: string[];
  policy_decisions: PolicyDecision[];
  retrieval_diagnostics: Record<string, number>;
  citation_coverage: number;
  package_text: string;
}

export interface AssemblyResult {
  outcome: Outcome;
  headline: string;
  detail: string;
  accountability: string;
  stages: StageTrace[];
  ledger: Ledger;
  checksum: string;
  request_id: string;
}
