# Live Demo Videos

All videos are generated headlessly via Playwright + system `ffmpeg` against the production Vite preview build (`npm run build`).

| File | What It Demonstrates | Mode |
| :--- | :--- | :--- |
| [01-live-causal-market-analysis.mp4](01-live-causal-market-analysis.mp4) | Semiconductor export restriction analysis across 4 streaming AI agents, Airflow Run Grid, token/cost summary, and Diagnostics | Live OpenRouter (`openai/gpt-4o-mini`) |
| [02-live-price-and-crypto-watcher.mp4](02-live-price-and-crypto-watcher.mp4) | CoinGecko live BTC/ETH API fetch fed into AI trend analysis and Open Agentic Spec (`.json`) export | Live CoinGecko + OpenRouter |
| [03-live-nl-dag-and-peer-discovery.mp4](03-live-nl-dag-and-peer-discovery.mp4) | Generating a custom EV battery supply-chain DAG from plain English, executing it live, and loading `agent-manifest.json` in Peer Explorer | Live OpenRouter |
| [demo-walkthrough.mp4](demo-walkthrough.mp4) | Fast offline overview covering templates, inspector, BYOK modal (Otari & NVIDIA NIM), and mobile responsive view | Offline Demo Simulator |

## Regenerate

```bash
# Offline walkthrough
npm run docs:video

# Live real-world use-case videos (key is read from env only, never saved or displayed)
OPENROUTER_API_KEY=sk-or-... npm run docs:usecases
```
