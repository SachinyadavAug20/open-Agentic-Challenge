import { ArrowRight, BookOpen, Cpu, Globe, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "./ui/button";

interface HomeViewProps {
  onOpenStudio: () => void;
  onOpenDocs: () => void;
}

const HIGHLIGHTS = [
  {
    icon: Cpu,
    title: "Runs 100% in your browser",
    desc: "No backend server to host, no Python environment, no cold starts. Everything executes right on your device.",
  },
  {
    icon: ShieldCheck,
    title: "Your keys stay with you",
    desc: "Use the built-in Local Sandbox with zero keys, or plug in your own key (BYOK) stored only in your browser.",
  },
  {
    icon: Globe,
    title: "Open Agentic Web ready",
    desc: "Publishes standard agent-manifest.json, .well-known discovery, CORS headers, and a reusable browser runtime.",
  },
];

export function HomeView({ onOpenStudio, onOpenDocs }: HomeViewProps) {
  return (
    <div className="min-h-dvh bg-[#0b0d12] text-zinc-100 flex flex-col">
      {/* Subtle minimal header */}
      <header className="w-full max-w-6xl mx-auto px-5 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400">
            <Globe className="w-4 h-4" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-zinc-100">
            Open Agentic DAG Studio
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onOpenDocs}>
            Docs
          </Button>
          <Button size="sm" onClick={onOpenStudio}>
            Open Tool
          </Button>
        </div>
      </header>

      {/* Clean, focused hero with 2 clear actions */}
      <main className="flex-1 flex flex-col items-center justify-center px-5 py-12 sm:py-20 text-center">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
            <Sparkles className="w-3 h-3" />
            Built for the Open Agentic Web Challenge
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-[56px] font-bold tracking-tight leading-[1.08] text-zinc-50">
            Build &amp; run AI agent networks{" "}
            <span className="text-emerald-400">right in your browser.</span>
          </h1>

          <p className="text-sm sm:text-base text-zinc-400 max-w-xl mx-auto leading-relaxed">
            A calm, visual workflow tool with zero backend servers. Connect AI steps, live data,
            and other agentic websites—then run, inspect, and publish in minutes.
          </p>

          {/* The 2 primary buttons */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              onClick={onOpenStudio}
              className="w-full sm:w-auto h-11 px-6 text-sm rounded-xl"
            >
              Open Tool
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button
              variant="secondary"
              onClick={onOpenDocs}
              className="w-full sm:w-auto h-11 px-6 text-sm rounded-xl"
            >
              <BookOpen className="w-4 h-4 text-emerald-400" />
              Read Docs &amp; Try Simulation
            </Button>
          </div>
        </div>

        {/* 3 crisp pillars — no clutter */}
        <section className="w-full max-w-5xl mt-16 sm:mt-24 grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[#202635] bg-[#12151c] p-5 space-y-2.5"
              >
                <div className="h-9 w-9 rounded-xl bg-[#181d28] border border-[#283042] flex items-center justify-center text-emerald-400">
                  <Icon className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-semibold text-zinc-100">{item.title}</h2>
                <p className="text-xs text-zinc-400 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-5 py-6 border-t border-[#181d28] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-zinc-500">
        <span>Open source · Standard HTML, JS &amp; JSON</span>
        <div className="flex items-center gap-4">
          <a
            href="/agent-manifest.json"
            target="_blank"
            rel="noreferrer"
            className="hover:text-emerald-300 font-mono transition-colors"
          >
            /agent-manifest.json
          </a>
          <a
            href="/.well-known/agent-manifest.json"
            target="_blank"
            rel="noreferrer"
            className="hover:text-emerald-300 font-mono transition-colors"
          >
            /.well-known
          </a>
        </div>
      </footer>
    </div>
  );
}
