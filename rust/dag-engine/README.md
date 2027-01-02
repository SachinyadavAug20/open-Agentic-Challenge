# `dag-engine` (Rust)

Zero-dependency Rust validator, topological scheduler, critical-path analyzer, and benchmark CLI for **Open Agentic Web** `.network.json` files.

```bash
# Run unit tests (includes all 3 public network specs)
cargo test --manifest-path rust/dag-engine/Cargo.toml

# Validate a network spec
cargo run --release --manifest-path rust/dag-engine/Cargo.toml -- validate public/networks/causal-watcher.network.json

# Print topological order or stats
cargo run --release --manifest-path rust/dag-engine/Cargo.toml -- stats public/networks/resource-os.network.json

# Benchmark 10,000-node DAG analysis
cargo run --release --manifest-path rust/dag-engine/Cargo.toml -- bench 10000
```

> Kept completely decoupled from `npm run build` so Vercel deployment remains zero-config Vite.
