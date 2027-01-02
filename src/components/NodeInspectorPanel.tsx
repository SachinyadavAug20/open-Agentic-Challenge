import { Copy } from "lucide-react";
import type { AgentDagNode, AgentNodeKind } from "../types/dag";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

interface NodeInspectorPanelProps {
  node: AgentDagNode;
  onChange: (updated: AgentDagNode) => void;
  onDuplicate: (node: AgentDagNode) => void;
  onDelete: (nodeId: string) => void;
  onClose: () => void;
}

const NODE_KINDS: AgentNodeKind[] = [
  "trigger",
  "data_fetch",
  "peer_agentic_site",
  "causal_agent",
  "loop",
  "gate",
  "output",
];

export function NodeInspectorPanel({
  node,
  onChange,
  onDuplicate,
  onDelete,
  onClose,
}: NodeInspectorPanelProps) {
  const updateData = (patch: Partial<AgentDagNode["data"]>) => {
    const nextKind = patch.kind ?? node.data.kind;
    onChange({
      ...node,
      type: nextKind,
      data: { ...node.data, ...patch },
    });
  };

  return (
    <div className="absolute inset-y-0 right-0 z-20 w-[min(20rem,calc(100vw-1rem))] max-w-full border-l border-[#202635] bg-[#12151c] p-3.5 sm:p-4 flex flex-col gap-3 overflow-y-auto text-xs shadow-[-12px_0_28px_rgba(0,0,0,0.45)] md:static md:z-auto md:w-72 md:shrink-0 md:shadow-none">
      <div className="flex items-center justify-between border-b border-[#202635] pb-2.5">
        <h3 className="font-semibold text-zinc-100">Edit Step</h3>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>

      <div className="text-[11px] font-mono text-zinc-500">ID: {node.id}</div>

      <div>
        <label className="block text-zinc-300 font-medium mb-1">Label</label>
        <Input
          value={node.data.label}
          onChange={(e) => updateData({ label: e.target.value })}
        />
      </div>

      <div>
        <label className="block text-zinc-300 font-medium mb-1">Node Kind</label>
        <select
          value={node.data.kind}
          onChange={(e) => updateData({ kind: e.target.value as AgentNodeKind })}
          className="w-full h-8 rounded-lg bg-[#0e1118] border border-[#2a3142] px-2.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/70"
        >
          {NODE_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {kind}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-zinc-300 font-medium mb-1">Instructions</label>
        <Textarea
          value={node.data.instructions ?? ""}
          onChange={(e) => updateData({ instructions: e.target.value })}
          rows={4}
        />
      </div>

      {node.data.kind === "data_fetch" && (
        <div className="space-y-1.5">
          <label className="block text-zinc-300 font-medium">Live Data URL (JSON/Text)</label>
          <Input
            value={node.data.dataUrl ?? ""}
            onChange={(e) => updateData({ dataUrl: e.target.value })}
            placeholder="https://api.coingecko.com/api/v3/..."
            className="font-mono"
          />
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() =>
                updateData({
                  dataUrl:
                    "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd",
                })
              }
              className="px-2 py-0.5 rounded-full border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-[10px] text-sky-300 cursor-pointer transition-colors"
            >
              CoinGecko BTC/ETH
            </button>
            <button
              type="button"
              onClick={() =>
                updateData({
                  dataUrl: "https://hacker-news.firebaseio.com/v0/topstories.json",
                })
              }
              className="px-2 py-0.5 rounded-full border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-[10px] text-sky-300 cursor-pointer transition-colors"
            >
              HackerNews IDs
            </button>
          </div>
        </div>
      )}

      {node.data.kind === "peer_agentic_site" && (
        <div>
          <label className="block text-zinc-300 font-medium mb-1">Peer Manifest URL</label>
          <Input
            value={node.data.peerManifestUrl ?? ""}
            onChange={(e) => updateData({ peerManifestUrl: e.target.value })}
            placeholder="https://example.com/agent-manifest.json"
            className="font-mono"
          />
        </div>
      )}

      {node.data.kind === "gate" && (
        <div className="space-y-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
          <label className="flex items-start gap-2.5 text-zinc-100 cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 accent-emerald-400"
              checked={node.data.gateApproved === true}
              onChange={(e) => updateData({ gateApproved: e.target.checked })}
            />
            <span>
              <span className="font-semibold">Approved</span>
              <span className="block text-[11px] text-zinc-300/80 mt-0.5">
                Pause execution here until checked.
              </span>
            </span>
          </label>
        </div>
      )}

      {node.data.kind === "loop" && (
        <div>
          <label className="block text-zinc-300 font-medium mb-1">
            Max Iterations (1–5)
          </label>
          <Input
            type="number"
            min={1}
            max={5}
            value={node.data.maxIterations ?? 2}
            onChange={(e) => {
              const parsed = Number.parseInt(e.target.value, 10);
              updateData({
                maxIterations: Number.isFinite(parsed)
                  ? Math.min(5, Math.max(1, parsed))
                  : 2,
              });
            }}
          />
          <p className="text-[10px] text-zinc-500 mt-1">
            Repeats until output stabilizes or max passes reached.
          </p>
        </div>
      )}

      <details className="group rounded-xl border border-[#232938] bg-[#0e1118]">
        <summary className="cursor-pointer select-none px-3 py-2 text-[11px] font-medium text-zinc-300 hover:text-zinc-100 flex items-center justify-between list-none">
          <span>Advanced tuning (optional)</span>
          <span className="text-[10px] text-zinc-500 group-open:rotate-180 transition-transform">
            ▾
          </span>
        </summary>
        <div className="space-y-2.5 px-3 pb-3 pt-1 border-t border-[#1e2433]">
          <div>
            <label className="block text-zinc-300 font-medium mb-1">Model Override</label>
            <Input
              value={node.data.modelOverride ?? ""}
              onChange={(e) => updateData({ modelOverride: e.target.value || undefined })}
              placeholder="Use global BYOK model"
              className="font-mono text-[11px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-zinc-300 font-medium mb-1">Temperature</label>
              <Input
                type="number"
                min={0}
                max={2}
                step={0.1}
                value={node.data.temperature ?? ""}
                placeholder="0.3"
                onChange={(e) => {
                  if (e.target.value === "") {
                    updateData({ temperature: undefined });
                    return;
                  }
                  const parsed = Number.parseFloat(e.target.value);
                  updateData({
                    temperature: Number.isFinite(parsed)
                      ? Math.min(2, Math.max(0, parsed))
                      : undefined,
                  });
                }}
              />
            </div>
            <div>
              <label className="block text-zinc-300 font-medium mb-1">Max Tokens</label>
              <Input
                type="number"
                min={1}
                max={32768}
                step={1}
                value={node.data.maxTokens ?? ""}
                placeholder="Default"
                onChange={(e) => {
                  if (e.target.value === "") {
                    updateData({ maxTokens: undefined });
                    return;
                  }
                  const parsed = Number.parseInt(e.target.value, 10);
                  updateData({
                    maxTokens: Number.isFinite(parsed)
                      ? Math.min(32768, Math.max(1, parsed))
                      : undefined,
                  });
                }}
              />
            </div>
          </div>
          <div>
            <label className="block text-zinc-300 font-medium mb-1">
              Retries on failure (0–3)
            </label>
            <Input
              type="number"
              min={0}
              max={3}
              value={node.data.retries ?? 0}
              onChange={(e) => {
                const parsed = Number.parseInt(e.target.value, 10);
                updateData({
                  retries: Number.isFinite(parsed)
                    ? Math.min(3, Math.max(0, parsed))
                    : 0,
                });
              }}
            />
            <p className="text-[10px] text-zinc-500 mt-1">
              Retries timeouts, network errors, HTTP 429 &amp; 5xx only.
            </p>
          </div>
        </div>
      </details>

      {node.data.lastOutput && (
        <div>
          <label className="block text-zinc-300 font-medium mb-1">Last Output</label>
          <div className="rounded-lg bg-[#0e1118] border border-[#232938] p-2.5 text-[11px] text-zinc-300 max-h-28 overflow-y-auto whitespace-pre-wrap">
            {node.data.lastOutput}
          </div>
        </div>
      )}

      <div className="mt-auto grid grid-cols-2 gap-2 pt-2">
        <Button variant="secondary" onClick={() => onDuplicate(node)}>
          <Copy className="w-3.5 h-3.5" />
          Duplicate
        </Button>
        <Button variant="destructive" onClick={() => onDelete(node.id)}>
          Delete
        </Button>
      </div>
    </div>
  );
}
