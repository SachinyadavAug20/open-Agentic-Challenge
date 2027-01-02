# Devpost Submission Kit — Open Agentic DAG Studio

Ready-to-paste copy aligned directly to the **Open Agentic Web Challenge** judging criteria.

---

## General Info

- **Project Name** *(25 / 60 chars)*:
  `Open Agentic DAG Studio`

- **Elevator Pitch** *(147 / 200 chars)*:
  `Visual browser-native AI workflow builder & Open Agentic Web runtime—design, run, share, and publish multi-agent DAGs with zero backend servers.`

- **Recommended Thumbnail**:
  `docs/screenshots/01-causal-watcher-executed.png` (static, 182 KB) or `docs/videos/01-live-causal-market-analysis.gif` (animated, 648 KB)

---

## Text Description (Paste into Devpost "About the project")

### Inspiration
Today's multi-agent AI apps are locked behind heavy Python backends, making them hard to inspect, share, or compose across websites. The **Open Agentic Web** vision flips that: agents should run directly in the browser on standard web tech, publish machine-readable manifests, and discover each other by URL. We built **Open Agentic DAG Studio** so *anyone*—not just backend AI engineers—can visually build, run, debug, and publish conforming Open Agentic Web sites in seconds.

### What It Does
- **Guided 1–2–3 Visual Workflow Builder:** Describe a goal in plain English (AI builds the DAG), pick a ready-to-run template, or click/drag 7 typed primitives (`Trigger`, `Data Fetch`, `Causal Agent`, `Peer Agentic Site`, `Loop`, `Approval Gate`, `Output`).
- **100% Browser-Native Execution (BYOK + Offline Demo):** Topological DAG runner with parallel branches, SSE streaming, cancellation, timeouts, retries with backoff, token usage, and USD cost estimates. Supports **Demo Simulator (no key needed)**, **Mozilla Otari**, **NVIDIA NIM** (via edge proxy), **OpenRouter**, **OpenAI-compatible**, and **Local Ollama** with tab-only `sessionStorage` key mode.
- **Open Agentic Web Spec Compliance & Discovery:** Publishes both `/agent-manifest.json` and `/.well-known/agent-manifest.json`, `<link rel="agent-manifest">` HTML discovery, CORS headers for cross-origin callers, 3 `.network.json` definitions, and a standalone `browser-runtime.js` (`window.OpenAgenticRuntime.runAgentNetwork`).
- **Peer Agentic Site Explorer:** Load any external site's `agent-manifest.json`, inspect its declared networks, call them live with full execution traces, preview a **DAG Diff** before importing, and import safely with `http(s)` URL validation.
- **Safety, Observability & Community Exports:** Human-in-the-loop **Approval Gates**, bounded **Loop** refinement, **Airflow-style Run Grid** with cross-run analytics, static **Diagnostics** (critical path, cycle checks, worst-case LLM calls), `#ws=` share links, `.workspace.json` snapshots, and 1-click export of `agent-manifest.json`, `.network.json`, and standalone `index.html`.

### Reusable Community Tools (Potential Impact)
1. **Visual DAG → Open Agentic Spec Compiler** (`src/compiler/specCompiler.ts`)
2. **Dependency-Free Browser Runtime** (`public/runtime/browser-runtime.js`)
3. **Standalone Offline/BYOK HTML Exporter** (`src/utils/exportStandaloneHtml.ts`)
4. **Static DAG Diagnostics Engine** (`src/compiler/diagnostics.ts`)

### Attribution Note
This repository started from an early ResourceOS README brainstorm with Parth Vishwakarma (two initial README concept commits) before he stepped back due to availability. All engineering, browser runtime, UI/UX, tests (186 passing), and demos were built solo by Sachin Yadav.

---

## < 2-Minute YouTube Demo Script (Your Own Voice)

- **0:00–0:20 (Hook):** Show the studio open in your browser. *"Traditional AI agent apps need heavy servers. Open Agentic DAG Studio lets you build, run, and publish Open Agentic Web networks 100% in the browser—zero backend."*
- **0:20–0:50 (Live Run):** Click **Run in Browser** on *Market & Event Causal Watcher*. Show live stage cards turning `Done`, **Causal & Output View**, and **Airflow Run Grid** metrics.
- **0:50–1:15 (Peer Discovery & Safety):** Click **Peers** → **Load Manifest** → **Preview Import** to show the DAG diff. Briefly mention **Approval Gates** and **Loop** nodes.
- **1:15–1:38 (Spec & Export):** Open **Diagnostics** and **Open Agentic Spec (.json)** → show `Spec Valid`, download links (`agent-manifest.json`, `.network.json`, standalone `index.html`), and click **AI Keys** to show BYOK providers (including Mozilla Otari & NVIDIA NIM).
- **1:38–1:55 (Close):** Open `<your-live-url>/agent-manifest.json` in a new tab. *"Open source, 186 passing tests, CORS-enabled so other agentic sites can discover and call it directly. Thanks for watching!"*
