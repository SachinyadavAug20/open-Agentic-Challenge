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
  icon: LucideIcon;
  output: string;
  ms: number;
}

interface SimScenario {
  id: string;
  templateId: string;
  name: string;
  question: string;
  steps: SimStep[];
}

const SCENARIOS: SimScenario[] = [
  {
    id: "market",
    templateId: "causal-watcher",
    name: "Chip Tariffs",
    question: "Assess NVDA, TSMC & cloud GPU impact from export restrictions.",
    steps: [
      { id: "intake", label: "Event Intake", icon: Zap, output: "Entities: NVDA, TSMC, cloud GPUs.", ms: 320 },
      { id: "first", label: "1st-Order", icon: Sparkles, output: "Shipment shift to compliant SKUs.", ms: 620 },
      { id: "second", label: "2nd-Order", icon: Sparkles, output: "Tighter Q2 cloud GPU spot rates.", ms: 680 },
      { id: "out", label: "Summary", icon: Flag, output: "Neutral-cautious short term. Watch guidance.", ms: 380 },
    ],
  },
  {
    id: "crypto",
    templateId: "price-tracker",
    name: "Crypto Prices",
    question: "Fetch live BTC/ETH prices and suggest buy or wait.",
    steps: [
      { id: "fetch", label: "CoinGecko API", icon: Database, output: "BTC $48,936 · ETH $1,608.58", ms: 280 },
      { id: "trend", label: "Trend Analysis", icon: Sparkles, output: "BTC leads momentum. Moderate volatility.", ms: 560 },
      { id: "rec", label: "Action", icon: Flag, output: "Wait / DCA small tranches. Alert at -8%.", ms: 320 },
    ],
  },
  {
    id: "peer",
    templateId: "resource-os",
    name: "Peer Sites",
    question: "Find 3D printer, CNC & GPU for 5 days under $1,200.",
    steps: [
      { id: "parse", label: "Parse Specs", icon: Sparkles, output: "3 items · 5 days · max $1,200.", ms: 300 },
      { id: "peer", label: "Peer Manifest", icon: Globe, output: "3 sites found. Best quote: $1,040.", ms: 480 },
      { id: "gate", label: "Approval Gate", icon: ShieldCheck, output: "Approved. Ready to confirm.", ms: 200 },
    ],
  },
];

const FLOW = [
  { num: "01", title: "Goal", desc: "Describe or pick a template" },
  { num: "02", title: "Graph", desc: "Auto-laid-out step cards" },
  { num: "03", title: "Run", desc: "Local or BYOK in browser" },
  { num: "04", title: "Check", desc: "Outputs, grid & diagnostics" },
  { num: "05", title: "Export", desc: "Share link or JSON spec" },
];

const BLOCKS = [
  { icon: Zap, label: "Trigger", color: "text-emerald-400", desc: "Entry input" },
  { icon: Database, label: "Data Fetch", color: "text-sky-400", desc: "Public JSON/text API" },
  { icon: Sparkles, label: "Causal Agent", color: "text-indigo-400", desc: "AI reasoning step" },
  { icon: Globe, label: "Peer Site", color: "text-fuchsia-400", desc: "Calls agent-manifest.json" },
  { icon: RefreshCw, label: "Loop", color: "text-violet-400", desc: "Up to 5 refine passes" },
  { icon: ShieldCheck, label: "Approval Gate", color: "text-amber-400", desc: "Pause until approved" },
  { icon: Flag, label: "Output", color: "text-teal-400", desc: "Final result" },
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

  useEffect(() => () => clearTimers(), []);

  const resetSim = () => {
    clearTimers();
    setIsSimRunning(false);
    setStepStates({});
  };

  const runSimulation = () => {
    clearTimers();
    setIsSimRunning(true);
    setStepStates({});

    let elapsed = 0;
    scenario.steps.forEach((step, idx) => {
      timersRef.current.push(
        window.setTimeout(() => setStepStates((p) => ({ ...p, [step.id]: "running" })), elapsed)
      );
      elapsed += step.ms;
      timersRef.current.push(
        window.setTimeout(() => {
          setStepStates((p) => ({ ...p, [step.id]: "done" }));
          if (idx === scenario.steps.length - 1) setIsSimRunning(false);
        }, elapsed)
      );
    });
  };

  const doneCount = scenario.steps.filter((s) => stepStates[s.id] === "done").length;
  const simProgress = scenario.steps.length ? Math.round((doneCount / scenario.steps.length) * 100) : 0;
  const allDone = doneCount === scenario.steps.length && scenario.steps.length > 0;

  return (
    <div className="min-h-dvh bg-[#0b0d12] text-zinc-100 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[#1f2533] bg-[#0b0d12]/90 backdrop-blur px-4 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={onGoHome}>
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </Button>
          <span className="text-xs font-semibold text-zinc-300">Docs</span>
          <Button size="sm" onClick={() => onOpenStudio()}>
            Open Tool
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </header>

      <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-10 animate-fade-up">
        {/* 1. Why no backend */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-7 space-y-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50">
              Why no backend?
            </h1>
            <p className="text-sm text-zinc-400">
              Agents execute right in your browser on standard HTML, JS, and JSON.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-zinc-300">
              <span className="rounded-full border border-[#262d3d] bg-[#12151c] px-2.5 py-1">Zero setup</span>
              <span className="rounded-full border border-[#262d3d] bg-[#12151c] px-2.5 py-1">Local API keys</span>
              <span className="rounded-full border border-[#262d3d] bg-[#12151c] px-2.5 py-1">CORS discovery</span>
            </div>
          </div>
          <div className="md:col-span-5 space-y-1.5 text-[11px] font-mono">
            {[
              ["/agent-manifest.json", "Manifest"],
              ["/.well-known/agent-manifest.json", "Discovery"],
              ["/networks/causal-watcher.network.json", "Graphs"],
              ["/runtime/browser-runtime.js", "Runtime"],
            ].map(([href, tag]) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-[#222836] bg-[#12151c] px-3 py-2 text-emerald-300 hover:border-emerald-500/50 transition-colors"
              >
                <span className="truncate">{href}</span>
                <span className="text-zinc-500 font-sans text-[10px] shrink-0 ml-2">{tag}</span>
              </a>
            ))}
          </div>
        </section>

        {/* 2. Interactive Simulation */}
        <section className="rounded-2xl border border-[#252b38] bg-[#12151c] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-zinc-50">Live Simulation</h2>
            <div className="flex flex-wrap gap-1.5">
              {SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    resetSim();
                    setScenarioId(sc.id);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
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

          <div className="rounded-xl border border-[#202635] bg-[#0e1118] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-zinc-200">{scenario.question}</span>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="secondary" size="sm" onClick={resetSim} disabled={isSimRunning}>
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </Button>
              <Button size="sm" onClick={runSimulation} disabled={isSimRunning}>
                {isSimRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                {isSimRunning ? "Running…" : "Run"}
              </Button>
            </div>
          </div>

          <div className="h-1 w-full rounded-full bg-[#1a2030] overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-300 ease-out"
              style={{ width: `${simProgress}%` }}
            />
          </div>

          <div className={`grid grid-cols-1 gap-2.5 ${scenario.steps.length === 4 ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
            {scenario.steps.map((step) => {
              const Icon = step.icon;
              const state = stepStates[step.id] ?? "idle";
              return (
                <div
                  key={step.id}
                  className={`rounded-xl border p-3 space-y-1.5 transition-all ${
                    state === "done"
                      ? "border-emerald-500/45 bg-emerald-500/5"
                      : state === "running"
                        ? "border-emerald-400 bg-[#141b26]"
                        : "border-[#232938] bg-[#0e1118]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-100">
                      <Icon className="w-3.5 h-3.5 text-emerald-400" />
                      {step.label}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500">
                      {state === "done" ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" />
                          {step.ms}ms
                        </span>
                      ) : state === "running" ? (
                        <Loader2 className="w-3 h-3 text-emerald-300 animate-spin" />
                      ) : (
                        "ready"
                      )}
                    </span>
                  </div>
                  {state === "done" && (
                    <p className="text-[11px] text-zinc-300 leading-snug">{step.output}</p>
                  )}
                </div>
              );
            })}
          </div>

          {allDone && (
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-emerald-300 font-medium">Done.</span>
              <Button size="sm" onClick={() => onOpenStudio(scenario.templateId)}>
                Open in Tool
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}
        </section>

        {/* 3. Flow */}
        <section className="space-y-3">
          <h2 className="text-base font-bold text-zinc-50">Flow</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {FLOW.map((s) => (
              <div key={s.num} className="rounded-xl border border-[#202635] bg-[#12151c] p-3 space-y-1 transition-colors hover:border-emerald-500/35">
                <div className="text-[10px] font-mono text-emerald-400">{s.num}</div>
                <div className="text-xs font-semibold text-zinc-100">{s.title}</div>
                <p className="text-[11px] text-zinc-400">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. 7 Blocks */}
        <section className="space-y-3">
          <h2 className="text-base font-bold text-zinc-50">Steps</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {BLOCKS.map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.label} className="rounded-xl border border-[#202635] bg-[#12151c] p-3 flex items-start gap-2.5 transition-colors hover:border-[#343d52]">
                  <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${b.color}`} />
                  <div>
                    <div className="text-xs font-semibold text-zinc-100">{b.label}</div>
                    <p className="text-[10px] text-zinc-400">{b.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
