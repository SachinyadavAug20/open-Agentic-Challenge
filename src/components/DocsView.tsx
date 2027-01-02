import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Database,
  Flag,
  Globe,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Button } from "./ui/button";

interface DocsViewProps {
  onOpenStudio: (templateId?: string) => void;
  onGoHome: () => void;
}

interface SimStep {
  id: string;
  label: string;
  kind: string;
  icon: LucideIcon;
  detail: string;
  output: string;
  ms: number;
}

interface SimScenario {
  id: string;
  templateId: string;
  name: string;
  question: string;
  summary: string;
  steps: SimStep[];
}

const SCENARIOS: SimScenario[] = [
  {
    id: "market",
    templateId: "causal-watcher",
    name: "Chip Tariff Analysis",
    question: "New semiconductor export restrictions announced; assess NVDA, TSMC & cloud GPU impact.",
    summary: "4 agents trace immediate 1st-order impacts into 2nd-order supply-chain ripple effects.",
    steps: [
      {
        id: "intake",
        label: "1. Public Event Intake",
        kind: "Trigger",
        icon: Zap,
        detail: "Extracts policy scope, affected chip classes, and target companies.",
        output: "Parsed scope: high-bandwidth AI accelerators restricted. Entities: NVDA, TSMC, cloud hyperscalers.",
        ms: 320,
      },
      {
        id: "first",
        label: "2. 1st-Order Impact",
        kind: "AI Reasoning",
        icon: Sparkles,
        detail: "Identifies direct revenue, backlog, and margin effects.",
        output: "Direct exposure: near-term shipment shift for restricted SKUs; hyperscalers reallocate capex to compliant chips.",
        ms: 680,
      },
      {
        id: "second",
        label: "3. 2nd-Order Ripple",
        kind: "AI Reasoning",
        icon: Sparkles,
        detail: "Maps secondary supply-chain, pricing, and regional shifts.",
        output: "Ripple effect: tight cloud GPU rental spot pricing in Q2; increased demand for regional inference hubs.",
        ms: 740,
      },
      {
        id: "out",
        label: "4. Final Recommendation",
        kind: "Final Result",
        icon: Flag,
        detail: "Produces a clear, decision-ready summary for the user.",
        output: "Outlook: Neutral-to-cautious short term. Watch foundry guidance and cloud GPU spot rate spreads.",
        ms: 410,
      },
    ],
  },
  {
    id: "crypto",
    templateId: "price-tracker",
    name: "Live Price Watcher",
    question: "Fetch live BTC & ETH prices from CoinGecko and give a concise buy / wait stance.",
    summary: "Pulls real public API data in the browser and feeds it straight into AI trend reasoning.",
    steps: [
      {
        id: "fetch",
        label: "1. Live Data Fetch",
        kind: "Fetch Data",
        icon: Database,
        detail: "Calls CoinGecko public JSON endpoint directly from the browser.",
        output: 'Fetched JSON payload: {"bitcoin":{"usd":48936},"ethereum":{"usd":1608.58}}',
        ms: 290,
      },
      {
        id: "trend",
        label: "2. Trend & Seasonality",
        kind: "AI Reasoning",
        icon: Sparkles,
        detail: "Compares fetched prices against volatility and baseline drivers.",
        output: "BTC shows stronger relative momentum; ETH lags BTC/ETH ratio baseline. Moderate short-term volatility.",
        ms: 610,
      },
      {
        id: "rec",
        label: "3. Buy / Wait Call",
        kind: "Final Result",
        icon: Flag,
        detail: "Outputs a plain-English action plan with risk notes.",
        output: "Stance: Wait / dollar-cost average in small tranches. Set downside alert at -8% from spot.",
        ms: 350,
      },
    ],
  },
  {
    id: "peer",
    templateId: "resource-os",
    name: "Cross-Site Peer Query",
    question: "Need a 3D printer, CNC machine, and GPU workstation for a 5-day prototype under $1,200.",
    summary: "Discovers another website's agent-manifest.json, queries availability, and pauses at a human gate.",
    steps: [
      {
        id: "parse",
        label: "1. Requirement Parser",
        kind: "AI Reasoning",
        icon: Sparkles,
        detail: "Converts plain English into structured budget, dates & equipment specs.",
        output: "Specs: 3D printer + CNC + GPU workstation · Duration: 5 days · Budget ceiling: $1,200.",
        ms: 360,
      },
      {
        id: "peer",
        label: "2. Peer Site Query",
        kind: "External Site",
        icon: Globe,
        detail: "Fetches /agent-manifest.json from peer websites using standard HTTPS + CORS.",
        output: "Discovered 3 compatible network(s). Combined quote: $1,040 (under budget by $160).",
        ms: 520,
      },
      {
        id: "gate",
        label: "3. Human Approval Gate",
        kind: "Approval Gate",
        icon: ShieldCheck,
        detail: "Pauses before finalizing so a human always stays in control.",
        output: "Gate approved — ready to generate final reservation proposal.",
        ms: 210,
      },
    ],
  },
];

const WORKFLOW_STEPS = [
  { num: "01", title: "Ask or Pick", desc: "Describe a goal in plain English or pick a ready-made template." },
  { num: "02", title: "Visual DAG", desc: "Each step is a clear card connected left-to-right (or top-to-bottom)." },
  { num: "03", title: "Run in Browser", desc: "Executes directly in your browser using Local Sandbox or your own BYOK key." },
  { num: "04", title: "Inspect & Check", desc: "View every output, run history, token cost, and static Diagnostics warnings." },
  { num: "05", title: "Share & Publish", desc: "Copy a #ws= link or export agent-manifest.json, .network.json & index.html." },
];

const NODE_BLOCKS = [
  { icon: Zap, label: "Trigger", color: "text-emerald-400", desc: "Starts the workflow with your goal or event." },
  { icon: Database, label: "Data Fetch", color: "text-sky-400", desc: "Pulls live public JSON/text APIs (e.g. CoinGecko, HackerNews)." },
  { icon: Sparkles, label: "Causal Agent", color: "text-indigo-400", desc: "AI reasoning step that transforms upstream context." },
  { icon: Globe, label: "Peer Site", color: "text-fuchsia-400", desc: "Calls another agentic site via its agent-manifest.json." },
  { icon: RefreshCw, label: "Loop", color: "text-violet-400", desc: "Refines an answer up to 5 times until it stabilizes." },
  { icon: ShieldCheck, label: "Approval Gate", color: "text-amber-400", desc: "Stops execution until a human checks Approved." },
  { icon: Flag, label: "Output", color: "text-teal-400", desc: "Synthesizes the final decision-ready result." },
];

export function DocsView({ onOpenStudio, onGoHome }: DocsViewProps) {
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id);
  const [stepStates, setStepStates] = useState<Record<string, "idle" | "running" | "done">>({});
  const [isSimRunning, setIsSimRunning] = useState(false);
  const timersRef = useRef<number[]>([]);

  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const resetSim = () => {
    clearTimers();
    setIsSimRunning(false);
    setStepStates({});
  };

  const handleSelectScenario = (id: string) => {
    resetSim();
    setScenarioId(id);
  };

  const runSimulation = () => {
    clearTimers();
    setIsSimRunning(true);
    setStepStates({});

    let elapsed = 0;
    scenario.steps.forEach((step, idx) => {
      const startTimer = window.setTimeout(() => {
        setStepStates((prev) => ({ ...prev, [step.id]: "running" }));
      }, elapsed);
      timersRef.current.push(startTimer);

      elapsed += step.ms;
      const doneTimer = window.setTimeout(() => {
        setStepStates((prev) => ({ ...prev, [step.id]: "done" }));
        if (idx === scenario.steps.length - 1) {
          setIsSimRunning(false);
        }
      }, elapsed);
      timersRef.current.push(doneTimer);
    });
  };

  const allDone =
    scenario.steps.length > 0 && scenario.steps.every((s) => stepStates[s.id] === "done");

  return (
    <div className="min-h-dvh bg-[#0b0d12] text-zinc-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#1f2533] bg-[#0b0d12]/90 backdrop-blur px-4 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={onGoHome}>
              <ArrowLeft className="w-3.5 h-3.5" />
              Home
            </Button>
            <span className="text-zinc-700">|</span>
            <span className="text-xs sm:text-sm font-semibold text-zinc-100">
              Documentation &amp; Interactive Guide
            </span>
          </div>
          <Button size="sm" onClick={() => onOpenStudio()}>
            Open Tool
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </header>

      <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-14">
        {/* 1. Plain-English Intro: Why no backend? */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-7 space-y-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              Start Here
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-zinc-50">
              Why is there no backend server?
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Traditional AI agent apps force you to deploy Python servers, manage databases, and
              trust a third party with your API keys. The{" "}
              <strong className="text-zinc-200 font-medium">Open Agentic Web</strong> works
              differently: everything runs directly in your browser using standard HTML, JavaScript,
              and JSON.
            </p>
            <ul className="space-y-2 pt-1 text-xs text-zinc-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Zero setup:</strong> open the website and click Run—works immediately.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Private by design:</strong> your API keys stay in your browser
                  (localStorage or tab-only sessionStorage).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Discoverable by other AI sites:</strong> publishes{" "}
                  <code className="text-emerald-300">/agent-manifest.json</code> and{" "}
                  <code className="text-emerald-300">/.well-known/agent-manifest.json</code> with
                  CORS enabled.
                </span>
              </li>
            </ul>
          </div>

          <div className="md:col-span-5 rounded-2xl border border-[#202635] bg-[#12151c] p-5 space-y-3">
            <div className="text-xs font-semibold text-zinc-100">
              What files make this an Open Agentic Site?
            </div>
            <div className="space-y-2 text-[11px] font-mono">
              <a
                href="/agent-manifest.json"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-[#252b38] bg-[#0e1118] px-3 py-2 text-emerald-300 hover:border-emerald-500/50 transition-colors"
              >
                <span>/agent-manifest.json</span>
                <span className="text-zinc-500 font-sans text-[10px]">Capabilities</span>
              </a>
              <a
                href="/.well-known/agent-manifest.json"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-[#252b38] bg-[#0e1118] px-3 py-2 text-emerald-300 hover:border-emerald-500/50 transition-colors"
              >
                <span>/.well-known/agent-manifest.json</span>
                <span className="text-zinc-500 font-sans text-[10px]">Auto-discovery</span>
              </a>
              <a
                href="/networks/causal-watcher.network.json"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-[#252b38] bg-[#0e1118] px-3 py-2 text-sky-300 hover:border-sky-500/50 transition-colors"
              >
                <span>/networks/*.network.json</span>
                <span className="text-zinc-500 font-sans text-[10px]">Agent graphs</span>
              </a>
              <a
                href="/runtime/browser-runtime.js"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-[#252b38] bg-[#0e1118] px-3 py-2 text-indigo-300 hover:border-indigo-500/50 transition-colors"
              >
                <span>/runtime/browser-runtime.js</span>
                <span className="text-zinc-500 font-sans text-[10px]">Browser runner</span>
              </a>
            </div>
          </div>
        </section>

        {/* 2. Clear Visual Flow of Work */}
        <section className="space-y-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              How It Works
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-50 mt-1">
              From idea to live agentic website in 5 steps
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {WORKFLOW_STEPS.map((s) => (
              <div
                key={s.num}
                className="rounded-xl border border-[#202635] bg-[#12151c] p-4 space-y-2"
              >
                <div className="text-[11px] font-mono font-semibold text-emerald-400">{s.num}</div>
                <div className="text-sm font-semibold text-zinc-100">{s.title}</div>
                <p className="text-xs text-zinc-400 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Interactive Live Simulation */}
        <section className="rounded-2xl border border-[#252b38] bg-[#12151c] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                Interactive Simulation
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-zinc-50 mt-0.5">
                Watch a workflow run step by step
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleSelectScenario(sc.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    sc.id === scenario.id
                      ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
                      : "border-[#283042] bg-[#0e1118] text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {sc.name}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#202635] bg-[#0e1118] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">Question</div>
              <div className="text-xs sm:text-sm text-zinc-200">{scenario.question}</div>
              <div className="text-[11px] text-zinc-400">{scenario.summary}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="secondary" size="sm" onClick={resetSim} disabled={isSimRunning}>
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </Button>
              <Button size="sm" onClick={runSimulation} disabled={isSimRunning}>
                {isSimRunning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                {isSimRunning ? "Running…" : "Run Simulation"}
              </Button>
            </div>
          </div>

          <div
            className={`grid grid-cols-1 gap-3 ${
              scenario.steps.length === 4 ? "md:grid-cols-4" : "md:grid-cols-3"
            }`}
          >
            {scenario.steps.map((step) => {
              const Icon = step.icon;
              const state = stepStates[step.id] ?? "idle";
              return (
                <div
                  key={step.id}
                  className={`rounded-xl border p-3.5 space-y-2 transition-all duration-200 ${
                    state === "done"
                      ? "border-emerald-500/45 bg-emerald-500/5"
                      : state === "running"
                        ? "border-emerald-400 bg-[#141b26] shadow-[0_0_24px_rgba(16,185,129,0.14)]"
                        : "border-[#232938] bg-[#0e1118]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-zinc-400">
                      <Icon className="w-3.5 h-3.5 text-emerald-400" />
                      {step.kind}
                    </span>
                    <span className="text-[10px] font-mono">
                      {state === "done" ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" />
                          {step.ms}ms
                        </span>
                      ) : state === "running" ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          running
                        </span>
                      ) : (
                        <span className="text-zinc-500">ready</span>
                      )}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-zinc-100">{step.label}</div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">{step.detail}</p>
                  {state === "done" && (
                    <div className="rounded-lg border border-emerald-500/25 bg-[#0b0d12] p-2 text-[10px] text-zinc-200 leading-snug">
                      {step.output}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {allDone && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-emerald-200">
                <strong>Simulation complete.</strong> Want to run this for real with your own
                question or API key?
              </div>
              <Button size="sm" onClick={() => onOpenStudio(scenario.templateId)}>
                Open this in Tool
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}
        </section>

        {/* 4. What It Can Do — Building Blocks */}
        <section className="space-y-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              Building Blocks
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-50 mt-1">
              7 simple steps you can combine
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {NODE_BLOCKS.map((b) => {
              const Icon = b.icon;
              return (
                <div
                  key={b.label}
                  className="rounded-xl border border-[#202635] bg-[#12151c] p-4 flex items-start gap-3"
                >
                  <div className={`mt-0.5 shrink-0 ${b.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-zinc-100">{b.label}</div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">{b.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* CTA Footer */}
        <section className="rounded-2xl border border-[#252b38] bg-[#12151c] p-6 sm:p-8 text-center space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-50">
            Ready to build your first agent network?
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-lg mx-auto">
            Works right now with Local Sandbox (no key) or plug in Mozilla Otari, NVIDIA NIM,
            OpenRouter, OpenAI-compatible, or Local Ollama.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-1">
            <Button onClick={() => onOpenStudio()} className="h-10 px-6 rounded-xl">
              Open Tool
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button variant="secondary" onClick={onGoHome} className="h-10 px-6 rounded-xl">
              Back to Home
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
