import type { AssembleInput, Hops, ScenarioId, Scopes } from './types';

export interface Scenario {
  id: ScenarioId;
  kicker: string;
  outcome: 'ASSEMBLED' | 'TRIMMED' | 'WITHHELD';
  query: string;
  asOf: string;
  summary: string;
}

export const DEFAULT_SCOPES: Scopes = {
  contextRead: true,
  phiRead: false,
  policyOverride: false,
};

export const DEFAULTS = {
  tokenBudget: 4000,
  confidenceFloor: 0.7,
  asOf: '2026-11-30',
  hops: 2 as Hops,
  includeEpisodic: true,
};

export const SCENARIOS: readonly Scenario[] = [
  {
    id: 'claim_status',
    kicker: 'Assembled',
    outcome: 'ASSEMBLED',
    query: 'What is the claim status and plan for MBR-DEMO-01?',
    asOf: '2026-11-30',
    summary: 'A small neighbourhood. The package fits, and every item is cited.',
  },
  {
    id: 'auth_history',
    kicker: 'Trimmed',
    outcome: 'TRIMMED',
    query: 'Summarize prior-auth history and all related claims for MBR-DEMO-02.',
    asOf: '2026-11-30',
    summary: 'The neighbourhood is larger than the default budget.',
  },
  {
    id: 'plan_asof',
    kicker: 'Trimmed',
    outcome: 'TRIMMED',
    query: 'Which plan covered MBR-DEMO-03 on 2026-03-15?',
    asOf: '2026-03-15',
    summary: 'The as-of date decides which plan fact survives.',
  },
  {
    id: 'diagnosis',
    kicker: 'Withheld',
    outcome: 'WITHHELD',
    query: 'Show diagnosis codes for MBR-DEMO-04.',
    asOf: '2026-11-30',
    summary: 'Diagnosis codes require phi:read. The default scope does not have it.',
  },
];

export function inputFor(scenarioId: ScenarioId, patch: Partial<AssembleInput> = {}): AssembleInput {
  const { scopes: scopePatch, ...rest } = patch;
  return {
    scenarioId,
    tokenBudget: DEFAULTS.tokenBudget,
    confidenceFloor: DEFAULTS.confidenceFloor,
    asOf: DEFAULTS.asOf,
    hops: DEFAULTS.hops,
    includeEpisodic: DEFAULTS.includeEpisodic,
    ...rest,
    scopes: { ...DEFAULT_SCOPES, ...scopePatch },
  };
}

export function scenarioById(id: ScenarioId): Scenario {
  const scenario = SCENARIOS.find((item) => item.id === id);
  if (!scenario) throw new Error(`Unknown scenario ${id}`);
  return scenario;
}
