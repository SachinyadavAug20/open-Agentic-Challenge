import { useCallback, useState, type DragEvent } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from "@xyflow/react";
import {
  ArrowLeftRight,
  ArrowUpDown,
  LayoutGrid,
  Map as MapIcon,
  Plus,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
} from "lucide-react";
import { AgentNodeCard } from "./AgentNodeCard";
import { LayoutDirContext } from "./LayoutDirContext";
import { NodeInspectorPanel } from "./NodeInspectorPanel";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import type { AgentDagEdge, AgentDagNode, AgentNodeKind } from "../types/dag";

const NODE_TYPES = {
  trigger: AgentNodeCard,
  data_fetch: AgentNodeCard,
  peer_agentic_site: AgentNodeCard,
  causal_agent: AgentNodeCard,
  loop: AgentNodeCard,
  gate: AgentNodeCard,
  output: AgentNodeCard,
};

interface DagCanvasProps {
  dagKey: string;
  flowNodes: Node[];
  flowEdges: Edge[];
  runInput: string;
  selectedNode: AgentDagNode | null;
  selectedEdge: AgentDagEdge | null;
  layoutDir: "LR" | "TB";
  canUndo: boolean;
  canRedo: boolean;
  onRunInputChange: (val: string) => void;
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  onSelectNode: (nodeId: string | null) => void;
  onSelectEdge: (edgeId: string | null) => void;
  onUpdateEdgeLabel: (edgeId: string, label: string) => void;
  onDeleteEdge: (edgeId: string) => void;
  onAddNode: (kind?: AgentNodeKind, label?: string, position?: { x: number; y: number }) => void;
  onDuplicateNode: (node: AgentDagNode) => void;
  onAutoLayout: () => void;
  onToggleLayoutDir: () => void;
  onResetStatus: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onUpdateNode: (updated: AgentDagNode) => void;
  onDeleteNode: (nodeId: string) => void;
}

function DagCanvasInner({
  dagKey,
  flowNodes,
  flowEdges,
  runInput,
  selectedNode,
  selectedEdge,
  layoutDir,
  canUndo,
  canRedo,
  onRunInputChange,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onSelectNode,
  onSelectEdge,
  onUpdateEdgeLabel,
  onDeleteEdge,
  onAddNode,
  onDuplicateNode,
  onAutoLayout,
  onToggleLayoutDir,
  onResetStatus,
  onUndo,
  onRedo,
  onUpdateNode,
  onDeleteNode,
}: DagCanvasProps) {
  const [showMiniMap, setShowMiniMap] = useState(false);
  const { screenToFlowPosition } = useReactFlow();

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const kind = event.dataTransfer.getData("application/agent-node-kind") as AgentNodeKind;
      const label = event.dataTransfer.getData("application/agent-node-label");
      if (!kind) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      onAddNode(kind, label || undefined, position);
    },
    [screenToFlowPosition, onAddNode]
  );

  return (
    <div className="flex-1 min-h-0 min-w-0 flex flex-col">
      {/* Clean prompt / input bar */}
      <div className="px-3 sm:px-4 py-2.5 border-b border-[#202635] bg-[#12151c] flex items-center gap-2.5 sm:gap-3">
        <label
          htmlFor="dag-run-input"
          className="text-[11px] font-semibold text-zinc-300 shrink-0 whitespace-nowrap"
        >
          Your Question
        </label>
        <Input
          id="dag-run-input"
          value={runInput}
          onChange={(e) => onRunInputChange(e.target.value)}
          placeholder="What should these agents analyze? (e.g. Track semiconductor tariffs and NVDA ripple effects)"
          className="h-8 text-xs bg-[#0b0d12] min-w-0 flex-1"
        />
        <span className="hidden xl:inline-flex items-center rounded-md border border-[#252b38] bg-[#171b24] px-2 py-1 text-[10px] font-mono text-zinc-400 shrink-0">
          Ctrl+Enter to run
        </span>
      </div>

      <div className="relative flex-1 min-h-[clamp(120px,28dvh,280px)] flex min-w-0 bg-[#0b0d12]">
        <div className="flex-1 min-w-0 min-h-0" onDragOver={handleDragOver} onDrop={handleDrop}>
          <LayoutDirContext.Provider value={layoutDir}>
            <ReactFlow
              key={dagKey}
              nodes={flowNodes}
              edges={flowEdges}
              nodeTypes={NODE_TYPES}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={(_, node) => {
                onSelectEdge(null);
                onSelectNode(node.id);
              }}
              onEdgeClick={(_, edge) => {
                onSelectNode(null);
                onSelectEdge(edge.id);
              }}
              onPaneClick={() => {
                onSelectNode(null);
                onSelectEdge(null);
              }}
              snapToGrid
              snapGrid={[16, 16]}
              deleteKeyCode={["Backspace", "Delete"]}
              fitView
              fitViewOptions={{ padding: 0.28, maxZoom: 1 }}
              colorMode="dark"
            >
              <Background variant={BackgroundVariant.Dots} gap={20} size={1.25} color="#242a38" />
              <Controls position="bottom-left" />
              {showMiniMap && (
                <MiniMap
                  position="bottom-right"
                  style={{ width: 148, height: 92 }}
                  nodeColor="#10b981"
                  nodeStrokeColor="#6ee7b7"
                  nodeStrokeWidth={2}
                  maskColor="rgba(11, 13, 18, 0.45)"
                  pannable
                  zoomable
                />
              )}

              {/* Subtle helper pill for first-time users (hidden when Inspector is open to prevent overlap) */}
              {!selectedNode && (
                <Panel
                  position="top-left"
                  className="!m-3 hidden xl:flex items-center gap-2 rounded-full border border-[#242a38] bg-[#12151c]/90 px-3 py-1 text-[11px] text-zinc-400 shadow-lg"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Click any step to edit · Drag dots to connect · Click{" "}
                  <strong className="text-zinc-200 font-medium">Run</strong> to start
                </Panel>
              )}

              <Panel
                position="top-right"
                className="!m-2 sm:!m-3 flex max-w-[calc(100%-1rem)] sm:max-w-[calc(100%-1.5rem)] flex-wrap justify-end gap-1 rounded-xl border border-[#252b38] bg-[#12151c]/95 p-1 shadow-lg"
              >
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2"
                  disabled={!canUndo}
                  onClick={onUndo}
                  title="Undo (Ctrl+Z)"
                  aria-label="Undo"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2"
                  disabled={!canRedo}
                  onClick={onRedo}
                  title="Redo (Ctrl+Shift+Z)"
                  aria-label="Redo"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </Button>
                <div className="w-px h-4 bg-[#252b38] self-center mx-0.5 hidden sm:block" />
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2 sm:px-2.5"
                  onClick={() => onAddNode()}
                  title="Add Node"
                  aria-label="Add Node"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">Add Node</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2 sm:px-2.5"
                  onClick={onAutoLayout}
                  title="Auto-Layout"
                  aria-label="Auto-Layout"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="hidden md:inline">Auto-Layout</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2 sm:px-2.5"
                  onClick={onToggleLayoutDir}
                  title="Switch Horizontal / Vertical layout"
                >
                  {layoutDir === "LR" ? (
                    <ArrowLeftRight className="w-3.5 h-3.5 text-sky-400" />
                  ) : (
                    <ArrowUpDown className="w-3.5 h-3.5 text-sky-400" />
                  )}
                  {layoutDir}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2"
                  onClick={onResetStatus}
                  title="Reset node run statuses"
                  aria-label="Reset node run statuses"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
                </Button>
                <Button
                  variant={showMiniMap ? "purple" : "ghost"}
                  size="sm"
                  className="px-2"
                  onClick={() => setShowMiniMap((v) => !v)}
                  title="Toggle MiniMap"
                  aria-label="Toggle MiniMap"
                >
                  <MapIcon className="w-3.5 h-3.5" />
                </Button>
              </Panel>

              {selectedEdge && (
                <Panel
                  position="bottom-center"
                  className="flex max-w-[calc(100%-1rem)] flex-wrap items-center justify-center gap-2 rounded-xl border border-emerald-500/50 bg-[#141821] px-3 py-2 shadow-xl"
                >
                  <span className="text-[11px] font-medium text-emerald-300">Connection label</span>
                  <Input
                    value={selectedEdge.label ?? ""}
                    onChange={(e) => onUpdateEdgeLabel(selectedEdge.id, e.target.value)}
                    placeholder="e.g. 1st-order"
                    className="h-7 w-32 sm:w-44 text-xs"
                  />
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => onDeleteEdge(selectedEdge.id)}
                    title="Delete edge"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </Panel>
              )}
            </ReactFlow>
          </LayoutDirContext.Provider>
        </div>

        {selectedNode && (
          <NodeInspectorPanel
            node={selectedNode}
            onChange={onUpdateNode}
            onDuplicate={onDuplicateNode}
            onDelete={onDeleteNode}
            onClose={() => onSelectNode(null)}
          />
        )}
      </div>
    </div>
  );
}

export function DagCanvas(props: DagCanvasProps) {
  return (
    <ReactFlowProvider>
      <DagCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
