import { ArrowRight, BookOpen, Cpu, Globe, ShieldCheck } from "lucide-react";
import { Button } from "./ui/button";

interface HomeViewProps {
  onOpenStudio: () => void;
  onOpenDocs: () => void;
}

const HIGHLIGHTS = [
  {
    icon: Cpu,
    title: "No backend",
    desc: "Runs directly in your browser. Zero server setup.",
  },
  {
    icon: ShieldCheck,
    title: "Private keys",
    desc: "No key needed, or BYOK stored only locally.",
  },
  {
    icon: Globe,
    title: "Open web spec",
    desc: "Publishes agent-manifest.json, .well-known & CORS.",
  },
];

export function HomeView({ onOpenStudio, onOpenDocs }: HomeViewProps) {
  return (
    <div className="relative min-h-dvh bg-[#0b0d12] text-zinc-100 flex flex-col overflow-x-hidden">
      {/* Subtle studio dot grid + emerald ambient spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage: "radial-gradient(#242b3b 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[780px] max-w-[100vw] h-[420px] rounded-full blur-[120px] opacity-20"
        style={{
          background: "radial-gradient(circle, #10b981 0%, transparent 70%)",
        }}
      />

      <header className="relative z-10 w-full max-w-5xl mx-auto px-5 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400">
            <Globe className="w-4 h-4" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-zinc-100">
            Open Agentic Studio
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

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-12 text-center">
        <div className="max-w-2xl space-y-5 animate-fade-up">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06] text-zinc-50">
            AI agent workflows{" "}
            <span className="text-emerald-400">in your browser.</span>
          </h1>

          <p className="text-sm sm:text-base text-zinc-400 max-w-md mx-auto">
            Connect AI steps, live APIs, and peer sites. Zero backend.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              onClick={onOpenStudio}
              className="w-full sm:w-auto h-11 px-7 text-sm rounded-xl"
            >
              Open Tool
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button
              variant="secondary"
              onClick={onOpenDocs}
              className="w-full sm:w-auto h-11 px-7 text-sm rounded-xl"
            >
              <BookOpen className="w-4 h-4 text-emerald-400" />
              Docs
            </Button>
          </div>
        </div>

        <section
          className="w-full max-w-4xl mt-16 grid grid-cols-1 md:grid-cols-3 gap-3 text-left animate-fade-up"
          style={{ animationDelay: "90ms" }}
        >
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-[#202635] bg-[#12151c]/90 backdrop-blur-sm p-4 flex items-start gap-3 transition-colors hover:border-emerald-500/35"
              >
                <div className="h-8 w-8 shrink-0 rounded-lg bg-[#181d28] border border-[#283042] flex items-center justify-center text-emerald-400">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <h2 className="text-sm font-semibold text-zinc-100">{item.title}</h2>
                  <p className="text-xs text-zinc-400">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="relative z-10 w-full max-w-5xl mx-auto px-5 py-5 border-t border-[#181d28] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-500">
        <span>Open source</span>
        <div className="flex items-center gap-4">
          <a href="/agent-manifest.json" target="_blank" rel="noreferrer" className="hover:text-emerald-300">
            /agent-manifest.json
          </a>
          <a href="/.well-known/agent-manifest.json" target="_blank" rel="noreferrer" className="hover:text-emerald-300">
            /.well-known
          </a>
        </div>
      </footer>
    </div>
  );
}
