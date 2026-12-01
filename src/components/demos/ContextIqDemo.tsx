import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { NarrationSwitch } from './NarrationSwitch';
import { assemble } from './contextiq/assemble';
import {
  DEFAULT_SCOPES,
  DEFAULTS,
  SCENARIOS,
  scenarioById,
  type Scenario,
} from './contextiq/scenarios';
import {
  CITATION_FLOOR,
  POLICY_VERSION,
  type AssemblyResult,
  type Hops,
  type Outcome,
  type Scopes,
} from './contextiq/types';

const FOCUS =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a68456]';

const TONE: Record<Outcome, string> = {
  ASSEMBLED: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
  TRIMMED: 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200',
  WITHHELD: 'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300',
};

function toSpeech(text: string): string {
  return text
    .replace(/payer-context@[\d.]+/gi, 'payer context')
    .replace(/MBR-DEMO-(\d+)/g, 'member demo $1')
    .replace(/PLAN-DEMO-([A-Z0-9]+)/g, 'plan demo $1')
    .replace(/phi:read/g, 'phi read')
    .replace(/context:read/g, 'context read')
    .replace(/policy:override/g, 'policy override')
    .replace(/[_/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function ContextIqDemo() {
  const formId = useId();
  const first = SCENARIOS[0];
  const [scenarioId, setScenarioId] = useState(first.id);
  const [tokenBudget, setTokenBudget] = useState(DEFAULTS.tokenBudget);
  const [confidenceFloor, setConfidenceFloor] = useState(DEFAULTS.confidenceFloor);
  const [asOf, setAsOf] = useState(first.asOf);
  const [hops, setHops] = useState<Hops>(DEFAULTS.hops);
  const [scopes, setScopes] = useState<Scopes>(DEFAULT_SCOPES);
  const [includeEpisodic, setIncludeEpisodic] = useState(DEFAULTS.includeEpisodic);
  const [view, setView] = useState<'executive' | 'architect'>('executive');
  const [narration, setNarration] = useState(false);
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [result, setResult] = useState<AssemblyResult | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [runningKey, setRunningKey] = useState('');
  const [live, setLive] = useState('');
  const generation = useRef(0);

  const scenario = scenarioById(scenarioId);
  const controlKey = useMemo(
    () =>
      JSON.stringify({
        scenarioId,
        tokenBudget,
        confidenceFloor,
        asOf,
        hops,
        scopes,
        includeEpisodic,
      }),
    [scenarioId, tokenBudget, confidenceFloor, asOf, hops, scopes, includeEpisodic],
  );
  const stale = result !== null && runningKey !== controlKey;
  const settled = result !== null && activeIndex > result.stages.length;
  const running = result !== null && activeIndex >= 0 && activeIndex <= result.stages.length;

  useEffect(() => {
    const ok = 'speechSynthesis' in window;
    setSupported(ok);
    setNarration(ok);
  }, []);

  useEffect(() => {
    if (!result || activeIndex < 0) return;
    const token = generation.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (activeIndex > result.stages.length) return;

    if (reduced && !narration && activeIndex < result.stages.length) {
      setActiveIndex(result.stages.length + 1);
      return;
    }

    const finish = (next: number) => {
      if (generation.current === token) setActiveIndex(next);
    };

    if (narration && supported) {
      const current = result.stages[activeIndex];
      const line =
        activeIndex === result.stages.length
          ? `${result.outcome}. ${result.headline} ${result.detail}`
          : `${current.label}. ${view === 'executive' ? current.sentence : current.detail}`;
      window.speechSynthesis.cancel();
      const timer = window.setTimeout(() => {
        if (generation.current !== token) return;
        const utterance = new SpeechSynthesisUtterance(toSpeech(line));
        utterance.rate = 0.98;
        utterance.onstart = () => setSpeaking(true);
        utterance.onend = () => {
          setSpeaking(false);
          finish(activeIndex + 1);
        };
        utterance.onerror = () => {
          setSpeaking(false);
          finish(activeIndex + 1);
        };
        window.speechSynthesis.speak(utterance);
      }, 60);
      return () => {
        window.clearTimeout(timer);
        window.speechSynthesis.cancel();
        setSpeaking(false);
      };
    }

    if (activeIndex === result.stages.length) {
      setActiveIndex(result.stages.length + 1);
      return;
    }
    const wait = result.stages[activeIndex].latency_ms;
    const timer = window.setTimeout(() => finish(activeIndex + 1), wait);
    return () => window.clearTimeout(timer);
  }, [result, activeIndex, narration, supported, view]);

  useEffect(() => {
    if (!result) return;
    if (activeIndex >= 0 && activeIndex < result.stages.length) {
      setLive(`${result.stages[activeIndex].label}. ${result.stages[activeIndex].sentence}`);
    } else if (activeIndex > result.stages.length) {
      setLive(`${result.outcome}. ${result.headline}`);
    }
  }, [result, activeIndex]);

  function stopSpeech() {
    generation.current += 1;
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }

  function applyScenario(next: Scenario) {
    stopSpeech();
    setScenarioId(next.id);
    setTokenBudget(DEFAULTS.tokenBudget);
    setConfidenceFloor(DEFAULTS.confidenceFloor);
    setAsOf(next.asOf);
    setHops(DEFAULTS.hops);
    setScopes(DEFAULT_SCOPES);
    setIncludeEpisodic(DEFAULTS.includeEpisodic);
    setResult(null);
    setActiveIndex(-1);
    setLive('');
  }

  async function runAssembly() {
    stopSpeech();
    window.speechSynthesis?.resume();
    const assembled = await assemble({
      scenarioId,
      tokenBudget,
      confidenceFloor,
      asOf,
      hops,
      scopes,
      includeEpisodic,
    });
    setRunningKey(controlKey);
    setResult(assembled);
    setActiveIndex(0);
  }

  function toggleScope(key: keyof Scopes) {
    setScopes((current) => ({ ...current, [key]: !current[key] }));
  }

  const ledgerText =
    !result || !settled
      ? '{\n  "decision": null\n}'
      : JSON.stringify(
        view === 'executive'
          ? {
              outcome: result.outcome,
              headline: result.headline,
              detail: result.detail,
              accountability: result.accountability,
              token_estimate: result.ledger.delivered ? result.ledger.token_estimate : 0,
              token_budget: result.ledger.token_budget,
              citation_coverage: result.ledger.citation_coverage,
              package_text: result.ledger.package_text,
              checksum: result.checksum,
            }
          : result.ledger,
        null,
        2,
      );

  return (
    <form
      aria-label="ContextIQ assembly"
      onSubmit={(event) => {
        event.preventDefault();
        void runAssembly();
      }}
      className="min-w-0 rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950"
    >
      <div className="sr-only" aria-live="polite">
        {live}
      </div>
      <div className="flex flex-col gap-4 border-b border-neutral-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800">
        <div>
          <p className="font-mono text-[11px] tracking-[0.18em] text-neutral-500 uppercase">
            Simulation · {POLICY_VERSION}
          </p>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Same inputs, same ledger. Narration reads each stage in the browser voice.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NarrationSwitch
            enabled={narration}
            speaking={speaking}
            supported={supported}
            onChange={(next) => {
              if (!next) stopSpeech();
              setNarration(next);
            }}
          />
          <fieldset className="shrink-0">
            <legend className="sr-only">View mode</legend>
            <div className="flex rounded-full border border-neutral-200 p-0.5 dark:border-neutral-800" role="radiogroup" aria-label="View mode">
              {(
                [
                  ['executive', 'Executive'],
                  ['architect', 'Architect'],
                ] as const
              ).map(([id, label]) => (
                <label
                  key={id}
                  className={`cursor-pointer rounded-full px-3 py-1.5 text-[13px] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#a68456] ${
                    view === id
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <input
                    type="radio"
                    name={`${formId}-view`}
                    value={id}
                    checked={view === id}
                    onChange={() => setView(id)}
                    className="sr-only"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </div>

      <div className="grid min-w-0 gap-8 p-5 lg:grid-cols-12 lg:p-6">
        <div className="min-w-0 space-y-6 lg:col-span-5">
          <fieldset>
            <legend className="font-mono text-[10px] tracking-[0.16em] text-neutral-500 uppercase">Scenario</legend>
            <div className="mt-3 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Scenario">
              {SCENARIOS.map((item) => {
                const selected = item.id === scenario.id;
                return (
                  <label
                    key={item.id}
                    className={`cursor-pointer rounded-xl border p-3 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#a68456] ${
                      selected
                        ? 'border-neutral-950 bg-neutral-50 dark:border-white dark:bg-neutral-900/60'
                        : 'border-neutral-200 hover:border-neutral-400 dark:border-neutral-800 dark:hover:border-neutral-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${formId}-scenario`}
                      value={item.id}
                      checked={selected}
                      onChange={() => applyScenario(item)}
                      className="sr-only"
                      aria-label={item.query}
                    />
                    <span className={`inline-flex rounded border px-1.5 py-0.5 font-mono text-[10px] tracking-[0.14em] uppercase ${TONE[item.outcome]}`}>
                      {item.kicker}
                    </span>
                    <span className="mt-2 block text-sm leading-relaxed text-neutral-800 dark:text-neutral-200">{item.query}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <label className="block">
            <span className="flex items-baseline justify-between font-mono text-[10px] tracking-[0.16em] text-neutral-500 uppercase">
              Token budget
              <span className="text-neutral-950 dark:text-white">{tokenBudget.toLocaleString('en-US')}</span>
            </span>
            <input
              className="mt-3 h-1 w-full min-w-0 max-w-full cursor-pointer appearance-none rounded-full bg-neutral-200 accent-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a68456] dark:bg-neutral-800 dark:accent-white"
              type="range"
              min={1000}
              max={16000}
              step={100}
              value={tokenBudget}
              aria-valuemin={1000}
              aria-valuemax={16000}
              aria-valuenow={tokenBudget}
              aria-valuetext={`${tokenBudget.toLocaleString('en-US')} tokens`}
              onChange={(event) => setTokenBudget(Number(event.target.value))}
            />
          </label>

          <label className="block">
            <span className="flex items-baseline justify-between font-mono text-[10px] tracking-[0.16em] text-neutral-500 uppercase">
              Confidence floor
              <span className="text-neutral-950 dark:text-white">{confidenceFloor.toFixed(2)}</span>
            </span>
            <input
              className="mt-3 h-1 w-full min-w-0 max-w-full cursor-pointer appearance-none rounded-full bg-neutral-200 accent-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a68456] dark:bg-neutral-800 dark:accent-white"
              type="range"
              min={0.5}
              max={0.95}
              step={0.01}
              value={confidenceFloor}
              aria-valuemin={0.5}
              aria-valuemax={0.95}
              aria-valuenow={confidenceFloor}
              aria-valuetext={confidenceFloor.toFixed(2)}
              onChange={(event) => setConfidenceFloor(Number(event.target.value))}
            />
          </label>

          <label className="block">
            <span className="font-mono text-[10px] tracking-[0.16em] text-neutral-500 uppercase">As-of date</span>
            <input
              type="date"
              value={asOf}
              onChange={(event) => setAsOf(event.target.value)}
              className={`mt-2 h-10 w-full min-w-0 max-w-full rounded-xl border border-neutral-200 bg-transparent px-3 font-mono text-sm text-neutral-950 dark:border-neutral-800 dark:text-white ${FOCUS}`}
            />
          </label>

          <fieldset>
            <legend className="font-mono text-[10px] tracking-[0.16em] text-neutral-500 uppercase">Graph hops</legend>
            <div className="mt-2 flex gap-2" role="radiogroup" aria-label="Graph hops">
              {([1, 2, 3] as const).map((value) => (
                <label
                  key={value}
                  className={`cursor-pointer rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] uppercase focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#a68456] ${
                    hops === value
                      ? 'border-neutral-950 text-neutral-950 dark:border-white dark:text-white'
                      : 'border-neutral-200 text-neutral-500 dark:border-neutral-800'
                  }`}
                >
                  <input
                    type="radio"
                    name={`${formId}-hops`}
                    value={value}
                    checked={hops === value}
                    onChange={() => setHops(value)}
                    className="sr-only"
                  />
                  {value}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-mono text-[10px] tracking-[0.16em] text-neutral-500 uppercase">Agent scope</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(
                [
                  ['contextRead', 'context:read'],
                  ['phiRead', 'phi:read'],
                  ['policyOverride', 'policy:override'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={scopes[key]}
                  onClick={() => toggleScope(key)}
                  className={`rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] uppercase ${FOCUS} ${
                    scopes[key]
                      ? 'border-neutral-950 text-neutral-950 dark:border-white dark:text-white'
                      : 'border-neutral-200 text-neutral-500 dark:border-neutral-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="flex items-start justify-between gap-4 rounded-xl border border-neutral-200 bg-neutral-50/80 px-3 py-3 dark:border-neutral-800 dark:bg-neutral-900/60">
            <div>
              <p className="text-sm text-neutral-950 dark:text-white">Include episodic memory</p>
              <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                Prior decisions for these entities leave the package when this is off. A claim can still assemble. It does so without the earlier review.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={includeEpisodic}
              aria-label="Include episodic memory"
              onClick={() => setIncludeEpisodic((current) => !current)}
              className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full ${FOCUS} ${
                includeEpisodic ? 'bg-neutral-950 dark:bg-white' : 'bg-neutral-300 dark:bg-neutral-700'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white dark:bg-neutral-950 ${
                  includeEpisodic ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <p className="font-mono text-[11px] leading-relaxed text-neutral-500">
            Minimum citation coverage {Math.round(CITATION_FLOOR * 100)}% · policy pack {POLICY_VERSION} · not a slider
          </p>

          <button
            type="submit"
            className={`inline-flex h-10 items-center rounded-full border border-neutral-900 bg-neutral-950 px-4 text-[13px] font-medium text-white hover:bg-neutral-800 dark:border-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 ${FOCUS}`}
          >
            {running ? 'Assembling' : 'Run assembly'}
          </button>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <div aria-live="polite" aria-atomic="true">
            {result && settled ? (
              <div className={`rounded-xl border px-4 py-3 ${TONE[result.outcome]}`}>
                <p className="font-mono text-[11px] tracking-[0.16em] uppercase">{result.outcome}</p>
                <p className="mt-2 text-base font-medium tracking-[-0.02em]">{result.headline}</p>
                {view === 'executive' ? (
                  <>
                    <p className="mt-2 text-sm leading-relaxed opacity-90">{result.detail}</p>
                    <p className="mt-3 font-mono text-[11px] leading-relaxed tracking-wide opacity-80">
                      {result.accountability}
                    </p>
                    <p className="mt-3 font-mono text-[11px] leading-relaxed tracking-wide opacity-80">
                      {result.ledger.delivered ? result.ledger.token_estimate : 0} / {result.ledger.token_budget} tokens · citation coverage{' '}
                      {Math.round(result.ledger.citation_coverage * 100)}%
                    </p>
                  </>
                ) : (
                  <p className="mt-2 font-mono text-[11px] leading-relaxed">
                    {result.ledger.token_estimate} / {result.ledger.token_budget} tokens · coverage{' '}
                    {Math.round(result.ledger.citation_coverage * 100)}% · {result.checksum}
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-neutral-300 px-4 py-3 dark:border-neutral-700">
                <p className="font-mono text-[11px] tracking-[0.16em] text-neutral-500 uppercase">
                  {running ? 'Running' : 'Idle'}
                </p>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
                  {running
                    ? 'Walking the pack from the query to the ledger.'
                    : 'Choose a query and run the assembly. The package is computed here, not requested.'}
                </p>
              </div>
            )}
          </div>
          {stale && settled ? (
            <p className="mt-3 font-mono text-[11px] text-neutral-500" role="status">
              Inputs changed. Run assembly to refresh the ledger.
            </p>
          ) : null}

          <ol className="mt-4 space-y-2" aria-label="Assembly stages">
            {(result?.stages ?? PLACEHOLDER_STAGES).map((item, index) => {
              const done = result !== null && activeIndex > index;
              const active = result !== null && activeIndex === index;
              const waiting = !done && !active;
              return (
                <li
                  key={item.id}
                  aria-current={active ? 'step' : undefined}
                  className={`rounded-xl border px-3 py-3 ${
                    active
                      ? 'border-neutral-950 bg-neutral-50 dark:border-white dark:bg-neutral-900/60'
                      : 'border-neutral-200 dark:border-neutral-800'
                  } ${waiting && result ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-mono text-[11px] tracking-[0.16em] text-neutral-500 uppercase">
                      {String(item.index).padStart(2, '0')} — {item.label}
                    </p>
                    <p className="font-mono text-[11px] text-neutral-500">
                      {done ? `${item.latency_ms} ms` : active ? 'live' : 'wait'}
                    </p>
                  </div>
                  {done ? (
                    <p
                      className={`mt-2 text-sm leading-relaxed text-neutral-800 dark:text-neutral-200 ${
                        view === 'architect' ? 'font-mono text-[11px] whitespace-pre-wrap' : ''
                      }`}
                    >
                      {view === 'executive' ? item.sentence : item.detail}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ol>

          {view === 'architect' && settled && result ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="mb-2 text-left font-mono text-[10px] tracking-[0.16em] text-neutral-500 uppercase">
                  Policy decisions
                </caption>
                <thead>
                  <tr className="font-mono text-[10px] tracking-[0.14em] text-neutral-500 uppercase">
                    <th className="py-1 pr-3 font-medium">Policy</th>
                    <th className="py-1 pr-3 font-medium">Decision</th>
                    <th className="py-1 font-medium">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {result.ledger.policy_decisions.map((decision) => (
                    <tr key={decision.id} className="border-t border-neutral-200 dark:border-neutral-800">
                      <td className="py-2 pr-3 font-mono text-[11px]">{decision.id}</td>
                      <td className="py-2 pr-3 font-mono text-[11px] uppercase">{decision.decision}</td>
                      <td className="py-2 text-neutral-600 dark:text-neutral-400">{decision.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          <div className="mt-4 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50/80 dark:border-neutral-800 dark:bg-neutral-900/60">
            <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-3 py-2 dark:border-neutral-800">
              <p className="font-mono text-[10px] tracking-[0.16em] text-neutral-500 uppercase">
                {view === 'executive' ? 'Decision ledger' : 'Audit ledger'}
              </p>
              {result && settled ? (
                <p className="min-w-0 truncate font-mono text-[10px] text-neutral-500">{result.checksum.slice(0, 12)}</p>
              ) : null}
            </div>
            <pre
              aria-label={view === 'executive' ? 'Decision ledger' : 'Audit ledger'}
              className="max-h-[28rem] max-w-full overflow-auto p-3 font-mono text-[11px] leading-relaxed break-all whitespace-pre-wrap text-neutral-800 dark:text-neutral-200"
            >
              {ledgerText}
            </pre>
          </div>
        </div>
      </div>
    </form>
  );
}

const PLACEHOLDER_STAGES = [
  ['extract', 'Extract'],
  ['align', 'Align'],
  ['traverse', 'Traverse'],
  ['retrieve', 'Retrieve'],
  ['temporal', 'Temporal'],
  ['episodic', 'Episodic'],
  ['policy', 'Policy'],
  ['infer', 'Infer'],
  ['rerank', 'Rerank'],
  ['budget', 'Budget'],
  ['cite', 'Cite'],
].map(([id, label], index) => ({
  id,
  index: index + 1,
  label,
  input_count: 0,
  output_count: 0,
  latency_ms: 0,
  dropped: 0,
  sentence: '',
  detail: '',
}));
