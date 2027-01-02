import { useEffect, useState } from "react";
import { DAG_TEMPLATES } from "./data/templates";
import { TopBar } from "./components/TopBar";
import { SidebarControls } from "./components/SidebarControls";
import { DagCanvas } from "./components/DagCanvas";
import { BottomDock } from "./components/BottomDock";
import { ByokModal } from "./components/ByokModal";
import { PeerExplorerModal } from "./components/PeerExplorerModal";
import { HomeView } from "./components/HomeView";
import { DocsView } from "./components/DocsView";
import { useDagWorkspace } from "./hooks/useDagWorkspace";

type AppRoute = "home" | "docs" | "studio";

function readInitialRoute(): AppRoute {
  if (typeof location === "undefined") return "home";
  const hash = location.hash;
  if (hash.startsWith("#ws=") || hash === "#studio") return "studio";
  if (hash === "#docs") return "docs";
  return "home";
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(readInitialRoute);
  const [showByok, setShowByok] = useState(false);
  const [showPeerExplorer, setShowPeerExplorer] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const ws = useDagWorkspace();

  const navigate = (next: AppRoute) => {
    setRoute(next);
    if (typeof window !== "undefined") {
      const targetHash = next === "home" ? "" : `#${next}`;
      window.history.replaceState(null, "", `${location.pathname}${location.search}${targetHash}`);
      window.scrollTo({ top: 0 });
    }
  };

  const openStudio = (templateId?: string) => {
    if (templateId) {
      const tpl = DAG_TEMPLATES.find((t) => t.id === templateId);
      if (tpl) ws.handleSelectTemplate(tpl);
    }
    navigate("studio");
  };

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = location.hash;
      if (hash === "#docs") setRoute("docs");
      else if (hash === "#studio" || hash.startsWith("#ws=")) setRoute("studio");
      else setRoute("home");
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  if (route === "home") {
    return (
      <HomeView
        onOpenStudio={() => openStudio()}
        onOpenDocs={() => navigate("docs")}
      />
    );
  }

  if (route === "docs") {
    return (
      <DocsView
        onOpenStudio={openStudio}
        onGoHome={() => navigate("home")}
      />
    );
  }

  return (
    <div className="h-dvh min-h-0 flex flex-col overflow-hidden bg-[#0b0d12] text-zinc-100">
      <TopBar
        byok={ws.byok}
        isRunning={ws.isRunning}
        watchMode={ws.watchMode}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((open) => !open)}
        onToggleWatch={ws.toggleWatchMode}
        onExportBundle={() =>
          ws.downloadJson(`${ws.activeDag.id}.agentic-bundle.json`, ws.compiled)
        }
        onExportWorkspace={ws.handleExportWorkspace}
        onOpenByok={() => setShowByok(true)}
        onOpenPeerExplorer={() => setShowPeerExplorer(true)}
        onShare={ws.handleShare}
        onRun={ws.handleRun}
        onCancelRun={ws.handleCancelRun}
        onGoHome={() => navigate("home")}
        onOpenDocs={() => navigate("docs")}
      />

      <div className="relative flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close workflow sidebar"
            className="fixed inset-0 z-30 bg-black/60 lg:hidden cursor-default"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <SidebarControls
          templates={DAG_TEMPLATES}
          activeDagId={ws.activeDag.id}
          isGenerating={ws.isGenerating}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onSelectTemplate={(tpl) => {
            ws.handleSelectTemplate(tpl);
            setSidebarOpen(false);
          }}
          onGenerateDag={(prompt) => {
            void ws.handleGenerateDag(prompt);
            setSidebarOpen(false);
          }}
          onAddPeerSite={(url) => {
            ws.handleAddPeerSite(url);
            setSidebarOpen(false);
          }}
          onAddNode={(kind, label) => {
            ws.handleAddNode(kind, label);
            setSidebarOpen(false);
          }}
          onImportBundle={ws.handleImportBundle}
        />

        <section className="flex-1 min-w-0 min-h-0 flex flex-col lg:col-span-9">
          <DagCanvas
            dagKey={ws.dagKey}
            flowNodes={ws.flowNodes}
            flowEdges={ws.flowEdges}
            runInput={ws.runInput}
            selectedNode={ws.selectedNode}
            selectedEdge={ws.selectedEdge}
            layoutDir={ws.layoutDir}
            canUndo={ws.canUndo}
            canRedo={ws.canRedo}
            onRunInputChange={ws.setRunInput}
            onNodesChange={ws.onNodesChange}
            onEdgesChange={ws.onEdgesChange}
            onConnect={ws.onConnect}
            onSelectNode={ws.setSelectedNodeId}
            onSelectEdge={ws.setSelectedEdgeId}
            onUpdateEdgeLabel={ws.updateEdgeLabel}
            onDeleteEdge={ws.deleteEdge}
            onAddNode={ws.handleAddNode}
            onDuplicateNode={ws.handleDuplicateNode}
            onAutoLayout={ws.handleAutoLayout}
            onToggleLayoutDir={ws.handleToggleLayoutDir}
            onResetStatus={ws.handleResetStatus}
            onUndo={ws.handleUndo}
            onRedo={ws.handleRedo}
            onUpdateNode={ws.updateNode}
            onDeleteNode={ws.deleteNode}
          />

          <BottomDock
            dagId={ws.activeDag.id}
            dagName={ws.activeDag.name}
            model={ws.byok.model}
            runInput={ws.runInput}
            nodes={ws.activeDag.nodes}
            logs={ws.logs}
            runHistory={ws.runHistory}
            isRunning={ws.isRunning}
            validation={ws.validation}
            diagnostics={ws.diagnostics}
            compiled={ws.compiled}
            activeTab={ws.activeTab}
            onTabChange={ws.setActiveTab}
            onDownloadJson={ws.downloadJson}
            onDownloadText={ws.downloadText}
            onDownloadHtml={ws.handleDownloadHtml}
            onImportRunHistory={ws.handleImportRunHistory}
            onSelectNode={ws.setSelectedNodeId}
            onRun={ws.handleRun}
          />
        </section>
      </div>

      {showByok && (
        <ByokModal
          config={ws.byok}
          onSave={ws.updateByok}
          onClose={() => setShowByok(false)}
        />
      )}

      {showPeerExplorer && (
        <PeerExplorerModal
          byok={ws.byok}
          currentDag={ws.activeDag}
          onImportNetwork={ws.handleImportNetwork}
          onClose={() => setShowPeerExplorer(false)}
        />
      )}
    </div>
  );
}
