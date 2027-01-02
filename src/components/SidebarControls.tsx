import { useRef, useState, type DragEvent } from "react";
import {
  Database,
  Flag,
  Globe,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Upload,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { TemplatePreset } from "../data/templates";
import type { AgentNodeKind } from "../types/dag";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

const PALETTE_ITEMS: Array<{
  kind: AgentNodeKind;
  label: string;
  desc: string;
  dot: string;
  icon: LucideIcon;
}> = [
  { kind: "trigger", label: "Trigger", desc: "Start", dot: "bg-emerald-400", icon: Zap },
  { kind: "data_fetch", label: "Data Fetch", desc: "Live API", dot: "bg-sky-400", icon: Database },
  { kind: "causal_agent", label: "Causal Agent", desc: "AI think", dot: "bg-indigo-400", icon: Sparkles },
  { kind: "peer_agentic_site", label: "Peer Agentic Site", desc: "Web site", dot: "bg-fuchsia-400", icon: Globe },
  { kind: "loop", label: "Loop", desc: "Refine", dot: "bg-violet-400", icon: RefreshCw },
  { kind: "gate", label: "Approval Gate", desc: "Pause", dot: "bg-amber-400", icon: ShieldCheck },
  { kind: "output", label: "Output", desc: "Result", dot: "bg-teal-400", icon: Flag },
];

const QUICK_GOALS = [
  "Track BTC & ETH news and summarize risks",
  "Compare flights to Tokyo and suggest when to buy",
  "Monitor competitor product launches weekly",
];

function templateIcon(id: string): LucideIcon {
  if (id.includes("resource")) return Globe;
  if (id.includes("price")) return TrendingUp;
  return Sparkles;
}

interface SidebarControlsProps {
  templates: TemplatePreset[];
  activeDagId: string;
  isGenerating: boolean;
  open?: boolean;
  onClose?: () => void;
  onSelectTemplate: (tpl: TemplatePreset) => void;
  onGenerateDag: (prompt: string) => void;
  onAddPeerSite: (url: string) => void;
  onAddNode?: (kind: AgentNodeKind, label: string) => void;
  onImportBundle: (jsonText: string) => {
    ok: boolean;
    kind?: "workspace" | "network";
    name?: string;
    error?: string;
  };
}

export function SidebarControls({
  templates,
  activeDagId,
  isGenerating,
  open = true,
  onClose,
  onSelectTemplate,
  onGenerateDag,
  onAddPeerSite,
  onAddNode,
  onImportBundle,
}: SidebarControlsProps) {
  const [prompt, setPrompt] = useState("");
  const [peerUrl, setPeerUrl] = useState("");
  const [importMessage, setImportMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDragStart = (event: DragEvent<HTMLButtonElement>, kind: AgentNodeKind, label: string) => {
    event.dataTransfer.setData("application/agent-node-kind", kind);
    event.dataTransfer.setData("application/agent-node-label", label);
    event.dataTransfer.effectAllowed = "move";
  };

  const handleFileImport = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setImportMessage({ ok: false, text: "Import failed: file could not be read." });
        return;
      }
      const imported = onImportBundle(reader.result);
      setImportMessage(
        imported.ok
          ? {
              ok: true,
              text: `Imported ${imported.kind === "workspace" ? "workspace" : "network"} "${
                imported.name ?? file.name
              }".`,
            }
          : {
              ok: false,
              text: `Import failed for "${file.name}": ${
                imported.error ?? "not a valid network or workspace JSON"
              }.`,
            }
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.onerror = () => {
      setImportMessage({ ok: false, text: `Import failed: could not read "${file.name}".` });
    };
    reader.readAsText(file);
  };

  return (
    <aside
      id="workflow-sidebar"
      aria-label="Workflow builder"
      className={`fixed inset-y-0 left-0 z-50 w-80 max-w-[86vw] border-r border-[#202635] bg-[#12151c] p-3.5 flex flex-col gap-3.5 overflow-y-auto transition-transform duration-200 ease-out lg:static lg:z-auto lg:col-span-3 lg:w-auto lg:max-w-none lg:translate-x-0 lg:shadow-none ${
        open ? "translate-x-0 shadow-2xl" : "-translate-x-full"
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#202635] pb-2.5 lg:hidden">
        <span className="text-xs font-semibold text-zinc-100">Workflow Builder</span>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close workflow sidebar"
          title="Close sidebar"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* 1. Start with a Goal (AI-first, crystal clear) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            1. Describe a goal
          </span>
        </div>
        <Textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={2}
          placeholder="Tell AI what you want to monitor or decide..."
        />
        <div className="flex flex-wrap gap-1.5">
          {QUICK_GOALS.map((goal) => (
            <button
              key={goal}
              type="button"
              onClick={() => setPrompt(goal)}
              className="rounded-full border border-[#262d3d] bg-[#171b24] hover:border-indigo-400/50 hover:text-zinc-200 px-2 py-0.5 text-[10px] text-zinc-400 transition-colors cursor-pointer text-left"
            >
              {goal.split(" ").slice(0, 4).join(" ")}…
            </button>
          ))}
        </div>
        <Button
          variant="purple"
          className="w-full"
          disabled={isGenerating || !prompt.trim()}
          onClick={() => prompt.trim() && onGenerateDag(prompt.trim())}
        >
          <Sparkles className="w-3.5 h-3.5" />
          {isGenerating ? "Building workflow..." : "Build DAG"}
        </Button>
      </div>

      {/* 2. Ready-to-run Examples */}
      <div className="space-y-1.5 pt-3 border-t border-[#202635]">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          2. Or pick an example
        </div>
        <div className="space-y-1.5">
          {templates.map((tpl) => {
            const active = activeDagId === tpl.id;
            const Icon = templateIcon(tpl.id);
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl)}
                className={`w-full text-left p-2 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                  active
                    ? "border-emerald-500/60 bg-emerald-500/10 shadow-sm"
                    : "border-[#232938] bg-[#161a24] hover:border-[#343d52] hover:bg-[#1a1f2b]"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                    active
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-[#283042] bg-[#0f1219] text-zinc-400"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-100 leading-snug">{tpl.name}</div>
                  <div className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2 leading-snug">
                    {tpl.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Optional customization (collapsed by default for minimal, calm UX) */}
      <details className="group mt-auto rounded-xl border border-[#232938] bg-[#161a24]/60">
        <summary className="cursor-pointer select-none px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200 flex items-center justify-between list-none">
          <span>3. Customize workflow</span>
          <span className="text-[10px] text-zinc-500 group-open:rotate-180 transition-transform">
            ▾
          </span>
        </summary>
        <div className="space-y-3 px-3 pb-3 pt-1 border-t border-[#202635]">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-zinc-300">Add steps</span>
              <label className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-emerald-300 cursor-pointer transition-colors">
                <Upload className="w-3 h-3" />
                Import JSON
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  className="hidden"
                  title="Import a network bundle or workspace snapshot"
                  onChange={(e) => handleFileImport(e.target.files?.[0])}
                />
              </label>
            </div>
            <p className="text-[10px] text-zinc-500">Click to add, or drag onto canvas.</p>
            {importMessage && (
              <p
                role="status"
                className={`text-[11px] font-mono break-words rounded-md px-2 py-1 border ${
                  importMessage.ok
                    ? "text-emerald-300 bg-emerald-500/10 border-emerald-500/30"
                    : "text-rose-300 bg-rose-500/10 border-rose-500/30"
                }`}
              >
                {importMessage.text}
              </p>
            )}
            <div className="grid grid-cols-2 gap-1.5">
              {PALETTE_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.kind}
                    type="button"
                    draggable
                    onDragStart={(e) => handleDragStart(e, item.kind, item.label)}
                    onClick={() => onAddNode?.(item.kind, item.label)}
                    className="group/btn flex items-center gap-1.5 px-2 py-1.5 min-w-0 rounded-lg border border-[#232938] bg-[#12151c] hover:border-emerald-500/50 hover:bg-[#1a1f2b] cursor-pointer active:scale-[0.98] text-left transition-all"
                    title={`Click or drag to add ${item.label}`}
                  >
                    <Icon className="w-3.5 h-3.5 text-zinc-400 group-hover/btn:text-emerald-300 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-medium text-zinc-200">
                        {item.label}
                      </span>
                    </span>
                    <Plus className="w-3 h-3 text-zinc-600 group-hover/btn:text-emerald-400 shrink-0 opacity-0 group-hover/btn:opacity-100 transition-opacity" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 pt-2.5 border-t border-[#202635]">
            <label className="block text-[11px] font-medium text-zinc-300">
              Connect peer site
            </label>
            <div className="flex gap-1.5">
              <Input
                value={peerUrl}
                onChange={(e) => setPeerUrl(e.target.value)}
                placeholder="https://site.com/agent-manifest.json"
                className="font-mono text-[11px] min-w-0"
              />
              <Button
                variant="secondary"
                size="icon"
                onClick={() => {
                  if (!peerUrl.trim()) return;
                  onAddPeerSite(peerUrl.trim());
                  setPeerUrl("");
                }}
                title="Add Peer Agentic Node"
                aria-label="Add Peer Agentic Node"
              >
                <Globe className="w-3.5 h-3.5 text-fuchsia-400" />
              </Button>
            </div>
          </div>
        </div>
      </details>
    </aside>
  );
}
