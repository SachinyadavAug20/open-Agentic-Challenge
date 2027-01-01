import { Handle, Position, type NodeProps } from "@xyflow/react";
import {
  CheckCircle2,
  Database,
  Flag,
  Globe,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { AgentDagNodeData, NodeRunStatus } from "../types/dag";
import { useCanvasLayoutDir } from "./LayoutDirContext";

const STATUS_META: Record<NodeRunStatus, { dot: string; label: string; text: string }> = {
  idle: { dot: "bg-zinc-500", label: "Ready", text: "text-zinc-400" },
  queued: { dot: "bg-indigo-400", label: "Queued", text: "text-indigo-300" },
  running: { dot: "bg-emerald-400 animate-pulse", label: "Running", text: "text-emerald-300" },
  success: { dot: "bg-emerald-400", label: "Done", text: "text-emerald-300" },
  failed: { dot: "bg-rose-400", label: "Failed", text: "text-rose-300" },
};

const KIND_META: Record<
  string,
  { icon: LucideIcon; label: string; accent: string; chip: string; borderRun: string }
> = {
  trigger: {
    icon: Zap,
    label: "Start / Trigger",
    accent: "text-emerald-400",
    chip: "bg-emerald-500/10 text-emerald-300 border-emerald-500/25",
    borderRun: "border-emerald-400/70",
  },
  data_fetch: {
    icon: Database,
    label: "Fetch Data",
    accent: "text-sky-400",
    chip: "bg-sky-500/10 text-sky-300 border-sky-500/25",
    borderRun: "border-sky-400/70",
  },
  peer_agentic_site: {
    icon: Globe,
    label: "External Site",
    accent: "text-fuchsia-400",
    chip: "bg-fuchsia-500/10 text-fuchsia-300 border-fuchsia-500/25",
    borderRun: "border-fuchsia-400/70",
  },
  causal_agent: {
    icon: Sparkles,
    label: "AI Reasoning",
    accent: "text-indigo-400",
    chip: "bg-indigo-500/10 text-indigo-300 border-indigo-500/25",
    borderRun: "border-indigo-400/70",
  },
  loop: {
    icon: RefreshCw,
    label: "Refine Loop",
    accent: "text-violet-400",
    chip: "bg-violet-500/10 text-violet-300 border-violet-500/25",
    borderRun: "border-violet-400/70",
  },
  gate: {
    icon: ShieldCheck,
    label: "Approval Gate",
    accent: "text-amber-400",
    chip: "bg-amber-500/10 text-amber-300 border-amber-500/25",
    borderRun: "border-amber-400/70",
  },
  output: {
    icon: Flag,
    label: "Final Result",
    accent: "text-teal-400",
    chip: "bg-teal-500/10 text-teal-300 border-teal-500/25",
    borderRun: "border-teal-400/70",
  },
};

export function AgentNodeCard({ data, selected }: NodeProps) {
  const nodeData = data as unknown as AgentDagNodeData;
  const layoutDir = useCanvasLayoutDir();
  const meta = KIND_META[nodeData.kind] ?? KIND_META.causal_agent;
  const status = STATUS_META[nodeData.status] ?? STATUS_META.idle;
  const Icon = meta.icon;

  const targetPos = layoutDir === "TB" ? Position.Top : Position.Left;
  const sourcePos = layoutDir === "TB" ? Position.Bottom : Position.Right;

  const borderClass = selected
    ? "border-emerald-400 ring-2 ring-emerald-400/20 shadow-[0_12px_32px_rgba(16,185,129,0.16)]"
    : nodeData.status === "running"
      ? `${meta.borderRun} shadow-[0_10px_28px_rgba(16,185,129,0.14)]`
      : nodeData.status === "failed"
        ? "border-rose-500/70 shadow-[0_8px_24px_rgba(244,63,94,0.15)]"
        : "border-[#2a3142] hover:border-[#3e4861] shadow-[0_8px_24px_rgba(0,0,0,0.35)]";

  return (
    <div
      className={`group w-64 rounded-xl border bg-[#141821] text-left transition-all duration-150 ${borderClass}`}
    >
      <Handle
        type="target"
        position={targetPos}
        className="!w-2.5 !h-2.5 !bg-[#1f2636] !border-2 !border-slate-400 hover:!border-emerald-400 hover:!bg-emerald-400 transition-colors"
      />

      <div className="px-3.5 py-2.5 border-b border-[#202635] flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-medium ${meta.chip}`}
        >
          <Icon className="w-3 h-3 shrink-0" />
          {meta.label}
        </span>
        <span className={`inline-flex items-center gap-1.5 text-[10px] font-medium ${status.text}`}>
          {nodeData.status === "success" ? (
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
          ) : (
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
          )}
          {status.label}
        </span>
      </div>

      <div className="p-3.5 space-y-2">
        <div className="text-[13px] font-semibold text-zinc-100 leading-snug">
          {nodeData.label}
        </div>
        {nodeData.instructions && (
          <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
            {nodeData.instructions}
          </p>
        )}

        {nodeData.peerManifestUrl && (
          <p className="text-[10px] font-mono text-fuchsia-300/90 truncate rounded-md bg-fuchsia-500/10 border border-fuchsia-500/20 px-2 py-1">
            {nodeData.peerManifestUrl}
          </p>
        )}
        {nodeData.dataUrl && (
          <p className="text-[10px] font-mono text-sky-300/90 truncate rounded-md bg-sky-500/10 border border-sky-500/20 px-2 py-1">
            {nodeData.dataUrl}
          </p>
        )}

        {nodeData.kind === "gate" && (
          <span
            className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded-full border ${
              nodeData.gateApproved === true
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-amber-500/40 bg-amber-500/10 text-amber-300"
            }`}
          >
            {nodeData.gateApproved === true ? "Approved — will run" : "Paused until approved"}
          </span>
        )}
        {nodeData.kind === "loop" && (
          <span className="inline-block text-[10px] font-medium px-2 py-0.5 rounded-full border border-violet-500/35 bg-violet-500/10 text-violet-300">
            Up to {nodeData.maxIterations ?? 2} passes
          </span>
        )}

        {nodeData.lastOutput && (nodeData.status === "success" || nodeData.status === "failed") && (
          <div
            className={`rounded-md border px-2 py-1.5 text-[10px] leading-snug line-clamp-2 ${
              nodeData.status === "failed"
                ? "border-rose-500/30 bg-rose-500/10 text-rose-200"
                : "border-[#232a3a] bg-[#0e1118] text-zinc-300"
            }`}
          >
            {nodeData.lastOutput}
          </div>
        )}
      </div>

      <Handle
        type="source"
        position={sourcePos}
        className="!w-2.5 !h-2.5 !bg-emerald-500 !border-2 !border-[#141821] hover:!scale-125 transition-transform"
      />
    </div>
  );
}
