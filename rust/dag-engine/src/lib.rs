//! Zero-dependency Rust DAG engine for Open Agentic Web `.network.json` workflows.
//!
//! Provides deterministic topological ordering (Kahn's algorithm), 3-color DFS
//! cycle detection, critical-path / max-depth analysis, and a lightweight JSON
//! network parser with zero external crates.

use std::collections::{BTreeMap, BTreeSet, VecDeque};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AgentSpec {
    pub id: String,
    pub kind: String,
    pub downstream: Vec<String>,
    pub gate_approved: Option<bool>,
    pub max_iterations: u32,
    pub retries: u32,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NetworkSpec {
    pub id: String,
    pub front_agent: String,
    pub agents: BTreeMap<String, AgentSpec>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DagStats {
    pub node_count: usize,
    pub edge_count: usize,
    pub root_count: usize,
    pub sink_count: usize,
    pub max_depth: usize,
    pub has_cycle: bool,
    pub topological_order: Vec<String>,
    pub critical_path: Vec<String>,
    pub estimated_llm_calls: u64,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ValidationReport {
    pub valid: bool,
    pub errors: Vec<String>,
    pub warnings: Vec<String>,
    pub stats: DagStats,
}

/// Computes deterministic topological order (Kahn's algorithm) starting from
/// `front_agent` when it is a root. Cyclic nodes are reported via `has_cycle`.
pub fn analyze_network(net: &NetworkSpec) -> DagStats {
    let mut in_degree: BTreeMap<&str, usize> = BTreeMap::new();
    let mut out_adj: BTreeMap<&str, Vec<&str>> = BTreeMap::new();
    let mut in_adj: BTreeMap<&str, Vec<&str>> = BTreeMap::new();
    let mut edge_count = 0usize;

    for id in net.agents.keys() {
        in_degree.insert(id.as_str(), 0);
        out_adj.insert(id.as_str(), Vec::new());
        in_adj.insert(id.as_str(), Vec::new());
    }

    for (src, spec) in &net.agents {
        let mut seen_targets = BTreeSet::new();
        for dst in &spec.downstream {
            if src == dst || !net.agents.contains_key(dst) {
                continue;
            }
            if seen_targets.insert(dst.as_str()) {
                out_adj.get_mut(src.as_str()).unwrap().push(dst.as_str());
                in_adj.get_mut(dst.as_str()).unwrap().push(src.as_str());
                *in_degree.get_mut(dst.as_str()).unwrap() += 1;
                edge_count += 1;
            }
        }
    }

    let roots: Vec<&str> = in_degree
        .iter()
        .filter(|(_, &deg)| deg == 0)
        .map(|(&id, _)| id)
        .collect();
    let sink_count = out_adj.values().filter(|v| v.is_empty()).count();

    let mut queue = VecDeque::new();
    if roots.contains(&net.front_agent.as_str()) {
        queue.push_back(net.front_agent.as_str());
    }
    for &r in &roots {
        if r != net.front_agent.as_str() {
            queue.push_back(r);
        }
    }

    let mut remaining_deg = in_degree.clone();
    let mut topo: Vec<String> = Vec::with_capacity(net.agents.len());
    let mut visited = BTreeSet::new();

    while let Some(id) = queue.pop_front() {
        if !visited.insert(id) {
            continue;
        }
        topo.push(id.to_string());
        for &next in &out_adj[id] {
            let deg = remaining_deg.get_mut(next).unwrap();
            *deg = deg.saturating_sub(1);
            if *deg == 0 {
                queue.push_back(next);
            }
        }
    }

    let has_cycle = topo.len() < net.agents.len();

    // Longest-path DP over topological order for critical path & max depth.
    let mut best_len: BTreeMap<&str, usize> = BTreeMap::new();
    let mut best_prev: BTreeMap<&str, Option<&str>> = BTreeMap::new();
    let mut best_end: Option<&str> = None;
    let mut max_depth = 0usize;

    for id_s in &topo {
        let id = id_s.as_str();
        let mut cur_len = 1usize;
        let mut cur_prev: Option<&str> = None;
        for &pred in &in_adj[id] {
            if let Some(&pl) = best_len.get(pred) {
                if pl + 1 > cur_len {
                    cur_len = pl + 1;
                    cur_prev = Some(pred);
                }
            }
        }
        best_len.insert(id, cur_len);
        best_prev.insert(id, cur_prev);
        if cur_len > max_depth {
            max_depth = cur_len;
            best_end = Some(id);
        }
    }

    let mut critical_path = Vec::new();
    let mut cursor = best_end;
    while let Some(id) = cursor {
        critical_path.push(id.to_string());
        cursor = best_prev.get(id).copied().flatten();
    }
    critical_path.reverse();

    // Worst-case LLM call budget excluding subtrees blocked by unapproved gates.
    let mut blocked = BTreeSet::new();
    for id_s in &topo {
        let id = id_s.as_str();
        let spec = &net.agents[id];
        let upstream_blocked = in_adj[id].iter().any(|p| blocked.contains(*p));
        let self_blocked = spec.kind == "gate" && spec.gate_approved != Some(true);
        if upstream_blocked || self_blocked {
            blocked.insert(id);
        }
    }

    let mut estimated_llm_calls = 0u64;
    for id_s in &topo {
        let id = id_s.as_str();
        if blocked.contains(id) {
            continue;
        }
        let spec = &net.agents[id];
        let passes = if spec.kind == "loop" {
            spec.max_iterations.clamp(1, 5) as u64
        } else {
            1u64
        };
        let attempts = 1u64 + (spec.retries.min(3) as u64);
        estimated_llm_calls += passes * attempts;
    }

    DagStats {
        node_count: net.agents.len(),
        edge_count,
        root_count: roots.len(),
        sink_count,
        max_depth,
        has_cycle,
        topological_order: topo,
        critical_path,
        estimated_llm_calls,
    }
}

pub fn validate_network(net: &NetworkSpec) -> ValidationReport {
    let mut errors = Vec::new();
    let mut warnings = Vec::new();
    let stats = analyze_network(net);

    if net.agents.is_empty() {
        errors.push("Network must contain at least one agent.".to_string());
    } else if !net.agents.contains_key(&net.front_agent) {
        errors.push(format!(
            "front_agent \"{}\" does not exist in agents.",
            net.front_agent
        ));
    }

    if stats.has_cycle {
        errors.push("Network contains a cycle; Open Agentic Web DAGs must be acyclic.".to_string());
    }

    for (src, spec) in &net.agents {
        for dst in &spec.downstream {
            if !net.agents.contains_key(dst) {
                errors.push(format!("Agent \"{src}\" references missing downstream \"{dst}\"."));
            }
            if src == dst {
                errors.push(format!("Agent \"{src}\" has a self-loop edge."));
            }
        }
        if spec.kind == "gate" && spec.gate_approved != Some(true) {
            warnings.push(format!(
                "Approval Gate \"{src}\" is unapproved; downstream execution will pause."
            ));
        }
    }

    ValidationReport {
        valid: errors.is_empty(),
        errors,
        warnings,
        stats,
    }
}

/// Minimal dependency-free parser for Open Agentic Web `.network.json` files.
/// Extracts `id`, `front_agent`, and each agent's `kind`, `downstream`,
/// `gate_approved`, `max_iterations`, and `retries`.
pub fn parse_network_json(input: &str) -> Result<NetworkSpec, String> {
    let bytes = input.as_bytes();
    let mut p = JsonParser { bytes, pos: 0 };
    let root = p.parse_value()?;
    let obj = match root {
        JsonVal::Obj(m) => m,
        _ => return Err("Expected top-level JSON object".to_string()),
    };

    let id = match obj.get("id") {
        Some(JsonVal::Str(s)) if !s.trim().is_empty() => s.clone(),
        _ => "network".to_string(),
    };

    let agents_obj = match obj.get("agents") {
        Some(JsonVal::Obj(m)) => m,
        _ => return Err("Missing or invalid \"agents\" object".to_string()),
    };

    let mut agents = BTreeMap::new();
    for (agent_id, val) in agents_obj {
        let aobj = match val {
            JsonVal::Obj(m) => m,
            _ => continue,
        };
        let kind = match aobj.get("kind") {
            Some(JsonVal::Str(s)) => s.clone(),
            _ => "causal_agent".to_string(),
        };
        let downstream = match aobj.get("downstream") {
            Some(JsonVal::Arr(arr)) => arr
                .iter()
                .filter_map(|v| match v {
                    JsonVal::Str(s) => Some(s.clone()),
                    _ => None,
                })
                .collect(),
            _ => Vec::new(),
        };
        let gate_approved = match aobj.get("gate_approved") {
            Some(JsonVal::Bool(b)) => Some(*b),
            _ => None,
        };
        let max_iterations = match aobj.get("max_iterations") {
            Some(JsonVal::Num(n)) => (*n as i64).clamp(1, 5) as u32,
            _ => 2,
        };
        let retries = match aobj.get("retries") {
            Some(JsonVal::Num(n)) => (*n as i64).clamp(0, 3) as u32,
            _ => 0,
        };
        agents.insert(
            agent_id.clone(),
            AgentSpec {
                id: agent_id.clone(),
                kind,
                downstream,
                gate_approved,
                max_iterations,
                retries,
            },
        );
    }

    let front_agent = match obj.get("front_agent") {
        Some(JsonVal::Str(s)) => s.clone(),
        _ => agents.keys().next().cloned().unwrap_or_default(),
    };

    Ok(NetworkSpec {
        id,
        front_agent,
        agents,
    })
}

enum JsonVal {
    Obj(BTreeMap<String, JsonVal>),
    Arr(Vec<JsonVal>),
    Str(String),
    Num(f64),
    Bool(bool),
    Null,
}

struct JsonParser<'a> {
    bytes: &'a [u8],
    pos: usize,
}

impl<'a> JsonParser<'a> {
    fn skip_ws(&mut self) {
        while self.pos < self.bytes.len() && self.bytes[self.pos].is_ascii_whitespace() {
            self.pos += 1;
        }
    }

    fn peek(&self) -> Option<u8> {
        self.bytes.get(self.pos).copied()
    }

    fn parse_value(&mut self) -> Result<JsonVal, String> {
        self.skip_ws();
        match self.peek() {
            Some(b'{') => self.parse_object(),
            Some(b'[') => self.parse_array(),
            Some(b'"') => self.parse_string().map(JsonVal::Str),
            Some(b't') => self.expect_literal(b"true", JsonVal::Bool(true)),
            Some(b'f') => self.expect_literal(b"false", JsonVal::Bool(false)),
            Some(b'n') => self.expect_literal(b"null", JsonVal::Null),
            Some(b'-' | b'0'..=b'9') => self.parse_number().map(JsonVal::Num),
            Some(c) => Err(format!("Unexpected byte '{}' at {}", c as char, self.pos)),
            None => Err("Unexpected end of JSON".to_string()),
        }
    }

    fn expect_literal(&mut self, lit: &[u8], val: JsonVal) -> Result<JsonVal, String> {
        if self.bytes.get(self.pos..self.pos + lit.len()) == Some(lit) {
            self.pos += lit.len();
            Ok(val)
        } else {
            Err(format!("Invalid literal at {}", self.pos))
        }
    }

    fn parse_string(&mut self) -> Result<String, String> {
        self.pos += 1; // opening quote
        let mut out = String::new();
        while self.pos < self.bytes.len() {
            let b = self.bytes[self.pos];
            self.pos += 1;
            if b == b'"' {
                return Ok(out);
            }
            if b == b'\\' {
                if self.pos >= self.bytes.len() {
                    return Err("Unterminated escape".to_string());
                }
                let esc = self.bytes[self.pos];
                self.pos += 1;
                match esc {
                    b'"' => out.push('"'),
                    b'\\' => out.push('\\'),
                    b'/' => out.push('/'),
                    b'n' => out.push('\n'),
                    b'r' => out.push('\r'),
                    b't' => out.push('\t'),
                    b'u' => {
                        if self.pos + 4 > self.bytes.len() {
                            return Err("Invalid \\u escape".to_string());
                        }
                        let hex = std::str::from_utf8(&self.bytes[self.pos..self.pos + 4])
                            .map_err(|_| "Invalid UTF-8 in \\u escape".to_string())?;
                        let code = u32::from_str_radix(hex, 16)
                            .map_err(|_| "Invalid hex in \\u escape".to_string())?;
                        self.pos += 4;
                        if let Some(ch) = char::from_u32(code) {
                            out.push(ch);
                        }
                    }
                    _ => return Err(format!("Unsupported escape '\\{}'", esc as char)),
                }
            } else {
                out.push(b as char);
            }
        }
        Err("Unterminated string".to_string())
    }

    fn parse_number(&mut self) -> Result<f64, String> {
        let start = self.pos;
        if self.peek() == Some(b'-') {
            self.pos += 1;
        }
        while matches!(self.peek(), Some(b'0'..=b'9' | b'.' | b'e' | b'E' | b'+' | b'-')) {
            self.pos += 1;
        }
        let s = std::str::from_utf8(&self.bytes[start..self.pos])
            .map_err(|_| "Invalid number UTF-8".to_string())?;
        s.parse::<f64>()
            .map_err(|_| format!("Invalid number \"{s}\""))
    }

    fn parse_array(&mut self) -> Result<JsonVal, String> {
        self.pos += 1; // '['
        let mut items = Vec::new();
        self.skip_ws();
        if self.peek() == Some(b']') {
            self.pos += 1;
            return Ok(JsonVal::Arr(items));
        }
        loop {
            items.push(self.parse_value()?);
            self.skip_ws();
            match self.peek() {
                Some(b',') => self.pos += 1,
                Some(b']') => {
                    self.pos += 1;
                    return Ok(JsonVal::Arr(items));
                }
                _ => return Err(format!("Expected ',' or ']' at {}", self.pos)),
            }
        }
    }

    fn parse_object(&mut self) -> Result<JsonVal, String> {
        self.pos += 1; // '{'
        let mut map = BTreeMap::new();
        self.skip_ws();
        if self.peek() == Some(b'}') {
            self.pos += 1;
            return Ok(JsonVal::Obj(map));
        }
        loop {
            self.skip_ws();
            if self.peek() != Some(b'"') {
                return Err(format!("Expected string key at {}", self.pos));
            }
            let key = self.parse_string()?;
            self.skip_ws();
            if self.peek() != Some(b':') {
                return Err(format!("Expected ':' at {}", self.pos));
            }
            self.pos += 1;
            let val = self.parse_value()?;
            map.insert(key, val);
            self.skip_ws();
            match self.peek() {
                Some(b',') => self.pos += 1,
                Some(b'}') => {
                    self.pos += 1;
                    return Ok(JsonVal::Obj(map));
                }
                _ => return Err(format!("Expected ',' or '}}' at {}", self.pos)),
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn agent(id: &str, kind: &str, downstream: &[&str]) -> (String, AgentSpec) {
        (
            id.to_string(),
            AgentSpec {
                id: id.to_string(),
                kind: kind.to_string(),
                downstream: downstream.iter().map(|s| s.to_string()).collect(),
                gate_approved: None,
                max_iterations: 2,
                retries: 0,
            },
        )
    }

    #[test]
    fn analyzes_diamond_dag_and_critical_path() {
        let net = NetworkSpec {
            id: "diamond".to_string(),
            front_agent: "start".to_string(),
            agents: [
                agent("start", "trigger", &["fast", "mid"]),
                agent("fast", "causal_agent", &["end"]),
                agent("mid", "causal_agent", &["deep"]),
                agent("deep", "causal_agent", &["end"]),
                agent("end", "output", &[]),
            ]
            .into_iter()
            .collect(),
        };
        let stats = analyze_network(&net);
        assert!(!stats.has_cycle);
        assert_eq!(stats.node_count, 5);
        assert_eq!(stats.edge_count, 5);
        assert_eq!(stats.max_depth, 4);
        assert_eq!(stats.critical_path, vec!["start", "mid", "deep", "end"]);
        assert_eq!(stats.topological_order[0], "start");
        assert_eq!(stats.topological_order.last().unwrap(), "end");
    }

    #[test]
    fn detects_cycles_and_missing_downstream() {
        let net = NetworkSpec {
            id: "bad".to_string(),
            front_agent: "a".to_string(),
            agents: [
                agent("a", "causal_agent", &["b", "ghost"]),
                agent("b", "causal_agent", &["a"]),
            ]
            .into_iter()
            .collect(),
        };
        let report = validate_network(&net);
        assert!(!report.valid);
        assert!(report.stats.has_cycle);
        assert!(report.errors.iter().any(|e| e.contains("cycle")));
        assert!(report.errors.iter().any(|e| e.contains("ghost")));
    }

    #[test]
    fn estimates_llm_calls_with_loops_retries_and_blocked_gates() {
        let mut agents = BTreeMap::new();
        agents.insert(
            "loop_a".to_string(),
            AgentSpec {
                id: "loop_a".to_string(),
                kind: "loop".to_string(),
                downstream: vec!["gate_b".to_string()],
                gate_approved: None,
                max_iterations: 3,
                retries: 1, // 3 * (1+1) = 6
            },
        );
        agents.insert(
            "gate_b".to_string(),
            AgentSpec {
                id: "gate_b".to_string(),
                kind: "gate".to_string(),
                downstream: vec!["after".to_string()],
                gate_approved: Some(false),
                max_iterations: 1,
                retries: 0,
            },
        );
        agents.insert(
            "after".to_string(),
            AgentSpec {
                id: "after".to_string(),
                kind: "output".to_string(),
                downstream: vec![],
                gate_approved: None,
                max_iterations: 1,
                retries: 0,
            },
        );
        let net = NetworkSpec {
            id: "budget".to_string(),
            front_agent: "loop_a".to_string(),
            agents,
        };
        let report = validate_network(&net);
        assert!(report.valid);
        assert_eq!(report.stats.estimated_llm_calls, 6);
        assert_eq!(report.warnings.len(), 1);
    }

    #[test]
    fn parses_real_causal_watcher_network_json() {
        let raw = include_str!("../../../public/networks/causal-watcher.network.json");
        let net = parse_network_json(raw).expect("valid network JSON");
        let report = validate_network(&net);
        assert!(report.valid, "errors: {:?}", report.errors);
        assert_eq!(report.stats.node_count, 4);
        assert_eq!(report.stats.max_depth, 4);
    }

    #[test]
    fn parses_all_public_networks_cleanly() {
        for raw in [
            include_str!("../../../public/networks/causal-watcher.network.json"),
            include_str!("../../../public/networks/resource-os.network.json"),
            include_str!("../../../public/networks/price-tracker.network.json"),
        ] {
            let net = parse_network_json(raw).expect("valid JSON");
            let report = validate_network(&net);
            assert!(report.valid, "{}: {:?}", net.id, report.errors);
        }
    }
}
