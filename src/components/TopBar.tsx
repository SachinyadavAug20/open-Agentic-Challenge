import { useEffect, useRef, useState } from "react";
import {
  Download,
  KeyRound,
  Play,
  ExternalLink,
  Radio,
  Square,
  Globe,
  Share2,
  Menu,
  MoreHorizontal,
  X,
} from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { PROVIDER_DEFAULTS, type ByokConfig } from "../runtime/byok";

interface TopBarProps {
  byok: ByokConfig;
  isRunning: boolean;
  watchMode: boolean;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onToggleWatch: () => void;
  onExportBundle: () => void;
  onExportWorkspace: () => void;
  onOpenByok: () => void;
  onOpenPeerExplorer: () => void;
  onShare: () => Promise<boolean>;
  onRun: () => void;
  onCancelRun: () => void;
  onGoHome?: () => void;
  onOpenDocs?: () => void;
}

const MENU_ITEM_CLASS =
  "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[11px] font-mono text-zinc-100 hover:bg-zinc-800 cursor-pointer";

export function TopBar({
  byok,
  isRunning,
  watchMode,
  sidebarOpen,
  onToggleSidebar,
  onToggleWatch,
  onExportBundle,
  onExportWorkspace,
  onOpenByok,
  onOpenPeerExplorer,
  onShare,
  onRun,
  onCancelRun,
  onGoHome,
  onOpenDocs,
}: TopBarProps) {
  const [shareState, setShareState] = useState<"idle" | "copied" | "failed">("idle");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const handleShareClick = async () => {
    setMenuOpen(false);
    const ok = await onShare();
    setShareState(ok ? "copied" : "failed");
    window.setTimeout(() => setShareState("idle"), 1800);
  };

  return (
    <header className="relative z-40 shrink-0 border-b border-[#202635] bg-[#12151c] px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 sm:gap-3">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <Button
          variant="secondary"
          size="icon"
          className="lg:hidden shrink-0"
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? "Close workflow sidebar" : "Open workflow sidebar"}
          aria-expanded={sidebarOpen}
          aria-controls="workflow-sidebar"
          title={sidebarOpen ? "Close workflow sidebar" : "Open workflow sidebar"}
        >
          <Menu className="w-4 h-4" />
        </Button>
        <button
          type="button"
          onClick={onGoHome}
          title="Back to Home"
          className="hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 hover:bg-emerald-500/25 transition-colors cursor-pointer"
        >
          <Globe className="w-4 h-4" />
        </button>
        <div className="min-w-0">
          <button
            type="button"
            onClick={onGoHome}
            className="text-left text-[13px] sm:text-sm font-semibold tracking-tight text-zinc-100 truncate hover:text-emerald-300 transition-colors cursor-pointer block"
          >
            Open Agentic DAG Studio
          </button>
          <p className="hidden sm:block text-[11px] text-zinc-400 truncate">
            Visual AI workflow builder that runs right in your browser
          </p>
        </div>
        {onOpenDocs && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onOpenDocs}
            className="hidden md:inline-flex shrink-0"
          >
            Docs
          </Button>
        )}
        <button
          type="button"
          onClick={onOpenByok}
          title="Click to switch AI provider or add your API key"
          className="hidden md:inline-flex shrink-0 cursor-pointer"
        >
          <Badge variant={byok.provider === "demo" ? "info" : "success"}>
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                byok.provider === "demo" ? "bg-indigo-400" : "bg-emerald-400"
              }`}
            />
            {PROVIDER_DEFAULTS[byok.provider].label}
          </Badge>
        </button>
        {watchMode && (
          <Badge variant="destructive" className="hidden sm:inline-flex shrink-0">
            <Radio className="w-3 h-3 animate-pulse" />
            Watching
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="hidden lg:flex 2xl:hidden items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenPeerExplorer}
            title="Discover and run peer agentic sites"
            aria-label="Discover Peers"
          >
            <Globe className="w-3.5 h-3.5 text-fuchsia-400" />
            <span>Peers</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void handleShareClick()}
            title="Copy a shareable link to this DAG, layout, and run input"
            aria-label="Share workspace"
          >
            <Share2 className="w-3.5 h-3.5 text-sky-400" />
            <span>{shareState === "copied" ? "Copied" : "Share"}</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenByok}
            title="BYOK LLM & Router Settings"
            aria-label="BYOK Keys"
          >
            <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
            <span>AI Keys</span>
          </Button>
        </div>

        <div className="hidden 2xl:flex items-center gap-2">
          <a
            href="/agent-manifest.json"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-sm border-2 border-zinc-600 bg-[#242429] hover:border-fuchsia-500 text-[11px] font-mono text-zinc-100 transition-colors"
          >
            agent-manifest.json
            <ExternalLink className="w-3 h-3 text-fuchsia-400" />
          </a>
          <Button variant="secondary" onClick={onExportBundle}>
            <Download className="w-3.5 h-3.5" />
            Export Bundle
          </Button>
          <Button
            variant="secondary"
            onClick={onExportWorkspace}
            title="Download a full workspace snapshot (DAG, node positions, layout, and run input)"
          >
            <Download className="w-3.5 h-3.5 text-lime-400" />
            Export Workspace
          </Button>
          <Button variant="secondary" onClick={onOpenPeerExplorer} title="Discover and run peer agentic sites">
            <Globe className="w-3.5 h-3.5 text-fuchsia-400" />
            Discover Peers
          </Button>
          <Button
            variant="secondary"
            onClick={() => void handleShareClick()}
            title="Copy a shareable link to this DAG, layout, and run input"
          >
            <Share2 className="w-3.5 h-3.5 text-cyan-400" />
            {shareState === "copied" ? "Link Copied!" : shareState === "failed" ? "Copy Failed" : "Share"}
          </Button>
          <Button variant="purple" onClick={onOpenByok}>
            <KeyRound className="w-3.5 h-3.5" />
            BYOK Keys
          </Button>
          <Button
            variant={watchMode ? "destructive" : "secondary"}
            onClick={onToggleWatch}
            title="Run immediately, then re-run the DAG every 30s while the tab is open"
          >
            <Radio className={`w-3.5 h-3.5 ${watchMode ? "animate-pulse" : ""}`} />
            {watchMode ? "Watching (30s)" : "Watch 30s"}
          </Button>
        </div>

        <div className="relative 2xl:hidden" ref={menuRef}>
          <Button
            variant="secondary"
            size="icon"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="More actions"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            title="More actions"
          >
            {menuOpen ? <X className="w-4 h-4" /> : <MoreHorizontal className="w-4 h-4" />}
          </Button>
          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-2 w-60 max-w-[calc(100vw-1rem)] max-h-[70dvh] overflow-y-auto rounded-xl border border-[#2c3345] bg-[#141821] p-1.5 shadow-2xl z-50 space-y-1"
            >
              <div className="flex items-center justify-between px-2 py-1 text-[10px] font-mono text-zinc-500">
                <span>Provider</span>
                <span>{PROVIDER_DEFAULTS[byok.provider].label}</span>
              </div>
              <a
                href="/agent-manifest.json"
                target="_blank"
                rel="noreferrer"
                role="menuitem"
                className={MENU_ITEM_CLASS}
                onClick={() => setMenuOpen(false)}
              >
                agent-manifest.json
                <ExternalLink className="w-3 h-3 text-fuchsia-400" />
              </a>
              <button
                type="button"
                role="menuitem"
                className={MENU_ITEM_CLASS}
                onClick={() => {
                  setMenuOpen(false);
                  onExportBundle();
                }}
              >
                <Download className="w-3.5 h-3.5" />
                Export Bundle
              </button>
              <button
                type="button"
                role="menuitem"
                className={MENU_ITEM_CLASS}
                onClick={() => {
                  setMenuOpen(false);
                  onExportWorkspace();
                }}
              >
                <Download className="w-3.5 h-3.5 text-lime-400" />
                Export Workspace
              </button>
              <button
                type="button"
                role="menuitem"
                className={MENU_ITEM_CLASS}
                onClick={() => {
                  setMenuOpen(false);
                  onOpenPeerExplorer();
                }}
              >
                <Globe className="w-3.5 h-3.5 text-fuchsia-400" />
                Discover Peers
              </button>
              <button
                type="button"
                role="menuitem"
                className={MENU_ITEM_CLASS}
                onClick={() => void handleShareClick()}
              >
                <Share2 className="w-3.5 h-3.5 text-cyan-400" />
                Share Workspace Link
              </button>
              <button
                type="button"
                role="menuitem"
                className={MENU_ITEM_CLASS}
                onClick={() => {
                  setMenuOpen(false);
                  onOpenByok();
                }}
              >
                <KeyRound className="w-3.5 h-3.5" />
                BYOK Keys
              </button>
              <div className="pt-1 border-t border-zinc-800">
                <button
                  type="button"
                  role="menuitem"
                  className={MENU_ITEM_CLASS}
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleWatch();
                  }}
                >
                  <Radio className={`w-3.5 h-3.5 ${watchMode ? "animate-pulse" : ""}`} />
                  {watchMode ? "Stop Watching (30s)" : "Watch 30s"}
                </button>
              </div>
            </div>
          )}
        </div>

        {isRunning ? (
          <Button
            variant="destructive"
            onClick={onCancelRun}
            title="Abort the current run"
            className="px-2 sm:px-3"
          >
            <Square className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Cancel Run</span>
            <span className="sm:hidden">Cancel</span>
          </Button>
        ) : (
          <Button
            onClick={onRun}
            title="Run the DAG (Ctrl/Cmd+Enter)"
            className="px-2 sm:px-3"
          >
            <Play className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Run in Browser</span>
            <span className="sm:hidden">Run</span>
          </Button>
        )}
      </div>

      {shareState !== "idle" && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-3 top-16 z-[60] rounded-lg border px-3 py-1.5 text-[11px] font-medium shadow-xl ${
            shareState === "copied"
              ? "border-emerald-500/50 bg-[#0d2219] text-emerald-200"
              : "border-rose-500/50 bg-[#271116] text-rose-200"
          }`}
        >
          {shareState === "copied" ? "Workspace link copied to clipboard." : "Could not copy workspace link."}
        </div>
      )}
    </header>
  );
}
