import { useState } from "react";
import { Check, Copy, Loader2 } from "lucide-react";
import type { NodeRunLog } from "../runtime/browserRunner";
import { formatUsd } from "../runtime/pricing";

interface CausalSummaryViewProps {
  logs: NodeRunLog[];
  isRunning: boolean;
}

export function CausalSummaryView({ logs, isRunning }: CausalSummaryViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (logs.length === 0) {
    return (
      <div className="h-full min-h-[96px] flex items-center justify-center gap-2 text-center px-3 text-zinc-400 text-xs">
        {isRunning ? (
          <>
            <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
            <span>Executing agents in your browser…</span>
          </>
        ) : (
          "Run the workflow to inspect stage-by-stage causal outputs and final recommendations."
        )}
      </div>
    );
  }

  const succeeded = logs.filter((l) => l.status === "success").length;
  const totalMs = logs.reduce((sum, l) => sum + l.durationMs, 0);
  const totalTokens = logs.reduce((sum, l) => sum + (l.tokens ?? 0), 0);
  const hasCostEstimate = logs.some((l) => l.costUsd !== undefined);
  const totalCost = logs.reduce((sum, l) => sum + (l.costUsd ?? 0), 0);

  const handleCopy = (nodeId: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedId(nodeId);
    window.setTimeout(() => setCopiedId((prev) => (prev === nodeId ? null : prev)), 1500);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-[11px] font-mono text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              succeeded === logs.length ? "bg-emerald-400" : "bg-amber-400"
            }`}
          />
          {succeeded}/{logs.length} stages succeeded
        </span>
        <span className="break-words">
          Total runtime: {totalMs}ms
          {totalTokens > 0 ? ` · ${totalTokens} tokens` : ""}
          {hasCostEstimate ? ` · est. ${formatUsd(totalCost)}` : ""}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {logs.map((log, index) => {
          const isFinal = index === logs.length - 1 && log.status === "success";
          return (
            <div
              key={log.nodeId}
              className={`rounded-xl border p-3.5 flex flex-col gap-2 transition-colors ${
                log.status === "failed"
                  ? "border-rose-500/45 bg-rose-500/5"
                  : isFinal
                    ? "border-emerald-500/45 bg-emerald-500/5"
                    : "border-[#232938] bg-[#0e1118]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`min-w-0 text-[11px] font-semibold truncate ${
                    isFinal ? "text-emerald-300" : "text-indigo-300"
                  }`}
                >
                  {isFinal ? `Final · ${log.label}` : `Stage ${index + 1} · ${log.label}`}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    title={`${log.attempts ?? 1} attempt(s)${
                      log.tokens !== undefined ? ` · ${log.tokens} tokens` : ""
                    }${
                      log.promptTokens !== undefined || log.completionTokens !== undefined
                        ? ` (in ${log.promptTokens ?? 0} / out ${log.completionTokens ?? 0})`
                        : ""
                    }${log.costUsd !== undefined ? ` · est. ${formatUsd(log.costUsd)}` : ""}`}
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full border ${
                      log.status === "success"
                        ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                        : "border-rose-500/35 bg-rose-500/10 text-rose-300"
                    }`}
                  >
                    {log.durationMs}ms
                    {(log.attempts ?? 1) > 1 ? ` · ×${log.attempts}` : ""}
                    {log.tokens !== undefined ? ` · ${log.tokens} tok` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(log.nodeId, log.output)}
                    className="p-1 rounded-md hover:bg-[#1e2433] text-zinc-400 hover:text-zinc-100 cursor-pointer transition-colors"
                    title="Copy stage output"
                  >
                    {copiedId === log.nodeId ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
                {log.output}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
