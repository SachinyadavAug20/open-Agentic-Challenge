# Live Demo GIFs & Videos

All demos are generated headlessly via Playwright + Pillow + system `ffmpeg` against the production Vite preview build (`npm run build`). Every demo includes a studio-matched **hook intro card**, **timed step captions**, a **progress bar**, and an **outcome takeaway card**. Animated GIFs are full native **1280×720**, 256-color, zero-dither for crisp UI text and instant inline playback on GitHub.

## Flagship Tour: Home → Docs Live Simulation → Tool
![Home, Docs Live Simulation and Tool Tour](00-home-docs-and-tool-tour.gif)
- MP4: [00-home-docs-and-tool-tour.mp4](00-home-docs-and-tool-tour.mp4)

## 0. Quick Start & Share Link (Latest Decluttered Studio)
![Quick Start and Share Link](07-quick-start-and-share-link.gif)
- MP4: [07-quick-start-and-share-link.mp4](07-quick-start-and-share-link.mp4)

## 1. Live Causal Market Analysis (OpenRouter `openai/gpt-4o-mini`)
![Live Causal Market Analysis](01-live-causal-market-analysis.gif)
- MP4: [01-live-causal-market-analysis.mp4](01-live-causal-market-analysis.mp4)

## 2. Live CoinGecko Crypto Watcher (CoinGecko + OpenRouter)
![Live CoinGecko Crypto Watcher](02-live-price-and-crypto-watcher.gif)
- MP4: [02-live-price-and-crypto-watcher.mp4](02-live-price-and-crypto-watcher.mp4)

## 3. AI Natural-Language DAG Builder + Peer Discovery (OpenRouter)
![AI Natural-Language DAG Builder and Peer Discovery](03-live-nl-dag-and-peer-discovery.gif)
- MP4: [03-live-nl-dag-and-peer-discovery.mp4](03-live-nl-dag-and-peer-discovery.mp4)

## 4. Human-in-the-Loop Approval Gates & Bounded Loops
![Approval Gates and Bounded Loops](04-approval-gate-and-loop-safeguards.gif)
- MP4: [04-approval-gate-and-loop-safeguards.mp4](04-approval-gate-and-loop-safeguards.mp4)

## 5. Peer Explorer, Direct Call & DAG Diff Import
![Peer Explorer Diff and Import](05-peer-explorer-diff-and-import.gif)
- MP4: [05-peer-explorer-diff-and-import.mp4](05-peer-explorer-diff-and-import.mp4)

## 6. Spec Compiler, Diagnostics, TB Layout & Mobile Responsive UX
![Spec Compiler Diagnostics and Mobile Responsive](06-spec-export-and-mobile-responsive.gif)
- MP4: [06-spec-export-and-mobile-responsive.mp4](06-spec-export-and-mobile-responsive.mp4)

## 7. Full Studio Walkthrough (Offline Demo Mode)
![Studio Walkthrough](demo-walkthrough.gif)
- MP4: [demo-walkthrough.mp4](demo-walkthrough.mp4)

## Regenerate

```bash
# Offline walkthrough
npm run docs:video

# Live real-world use-case videos (key is read from env only, never saved or displayed)
OPENROUTER_API_KEY=sk-or-... npm run docs:usecases

# Add hook intro cards, timed step captions, progress bar & outcome end cards (+ crisp 1280x720 GIFs)
npm run docs:enhance

# Detailed feature demos (04, 05, 06 — no API key required)
npm run docs:more

# Quick Start hero demo (07 — latest decluttered UI & #ws= share link)
npm run docs:quickstart

# Flagship Home -> Docs Live Simulation -> Tool tour (00 + mobile Home)
npm run docs:tour
```
