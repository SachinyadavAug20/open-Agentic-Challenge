use dag_engine::{analyze_network, parse_network_json, validate_network, AgentSpec, NetworkSpec};
use std::collections::BTreeMap;
use std::env;
use std::fs;
use std::process;
use std::time::Instant;

fn usage() {
    eprintln!("Usage:");
    eprintln!("  dag-engine validate <file.network.json>");
    eprintln!("  dag-engine order <file.network.json>");
    eprintln!("  dag-engine stats <file.network.json>");
    eprintln!("  dag-engine bench [node_count]");
}

fn load_network(path: &str) -> NetworkSpec {
    let raw = fs::read_to_string(path).unwrap_or_else(|e| {
        eprintln!("Failed to read {path}: {e}");
        process::exit(1);
    });
    parse_network_json(&raw).unwrap_or_else(|e| {
        eprintln!("Invalid network JSON in {path}: {e}");
        process::exit(1);
    })
}

fn run_bench(n: usize) {
    let mut agents = BTreeMap::new();
    for i in 0..n {
        let mut downstream = Vec::new();
        if i + 1 < n {
            downstream.push(format!("n_{}", i + 1));
        }
        if i + 3 < n && i % 5 == 0 {
            downstream.push(format!("n_{}", i + 3));
        }
        agents.insert(
            format!("n_{i}"),
            AgentSpec {
                id: format!("n_{i}"),
                kind: if i == 0 {
                    "trigger"
                } else if i + 1 == n {
                    "output"
                } else {
                    "causal_agent"
                }
                .to_string(),
                downstream,
                gate_approved: None,
                max_iterations: 1,
                retries: 0,
            },
        );
    }
    let net = NetworkSpec {
        id: "bench".to_string(),
        front_agent: "n_0".to_string(),
        agents,
    };

    let t0 = Instant::now();
    let stats = analyze_network(&net);
    let elapsed = t0.elapsed();

    println!("Benchmark: {} nodes, {} edges", stats.node_count, stats.edge_count);
    println!("Has cycle: {}", stats.has_cycle);
    println!("Max depth: {}", stats.max_depth);
    println!("Elapsed:   {:.3} ms", elapsed.as_secs_f64() * 1000.0);
}

fn main() {
    let args: Vec<String> = env::args().collect();
    if args.len() < 2 {
        usage();
        process::exit(2);
    }

    match args[1].as_str() {
        "validate" => {
            let path = args.get(2).unwrap_or_else(|| {
                usage();
                process::exit(2);
            });
            let report = validate_network(&load_network(path));
            if report.valid {
                println!(
                    "VALID ({} nodes, {} edges, max depth {}, <= {} LLM calls)",
                    report.stats.node_count,
                    report.stats.edge_count,
                    report.stats.max_depth,
                    report.stats.estimated_llm_calls
                );
            } else {
                println!("INVALID");
                for err in &report.errors {
                    println!("  ERROR: {err}");
                }
                process::exit(1);
            }
            for warn in &report.warnings {
                println!("  WARN:  {warn}");
            }
        }
        "order" => {
            let path = args.get(2).unwrap_or_else(|| {
                usage();
                process::exit(2);
            });
            let stats = analyze_network(&load_network(path));
            for id in stats.topological_order {
                println!("{id}");
            }
        }
        "stats" => {
            let path = args.get(2).unwrap_or_else(|| {
                usage();
                process::exit(2);
            });
            let stats = analyze_network(&load_network(path));
            println!("nodes:         {}", stats.node_count);
            println!("edges:         {}", stats.edge_count);
            println!("roots:         {}", stats.root_count);
            println!("sinks:         {}", stats.sink_count);
            println!("max_depth:     {}", stats.max_depth);
            println!("has_cycle:     {}", stats.has_cycle);
            println!("llm_calls_max: {}", stats.estimated_llm_calls);
            println!("critical_path: {}", stats.critical_path.join(" -> "));
        }
        "bench" => {
            let n = args
                .get(2)
                .and_then(|s| s.parse::<usize>().ok())
                .unwrap_or(10_000);
            run_bench(n);
        }
        _ => {
            usage();
            process::exit(2);
        }
    }
}
