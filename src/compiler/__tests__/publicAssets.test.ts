import { describe, expect, it } from "vitest";
import manifestRaw from "../../../public/agent-manifest.json?raw";
import runtimeRaw from "../../../public/runtime/browser-runtime.js?raw";
import causalWatcherRaw from "../../../public/networks/causal-watcher.network.json?raw";
import priceTrackerRaw from "../../../public/networks/price-tracker.network.json?raw";
import resourceOsRaw from "../../../public/networks/resource-os.network.json?raw";
import vercelRaw from "../../../vercel.json?raw";
import wellKnownManifestRaw from "../../../public/.well-known/agent-manifest.json?raw";
import { parseNetworkJson } from "../parseDag";

const AGGREGATED_NETWORK_FILES: Record<string, string> = {
  "/agent-manifest.json": manifestRaw,
  "/runtime/browser-runtime.js": runtimeRaw,
  "/networks/causal-watcher.network.json": causalWatcherRaw,
  "/networks/price-tracker.network.json": priceTrackerRaw,
  "/networks/resource-os.network.json": resourceOsRaw,
};

describe("public Open Agentic Web assets", () => {
  it("agent-manifest.json is valid and all referenced network files exist and parse", () => {
    const manifest = JSON.parse(manifestRaw) as {
      spec_version: string;
      runtime: string;
      networks: Array<{ id: string; network_file: string; front_agent: string }>;
    };
    expect(manifest.spec_version).toBeTruthy();
    expect(Array.isArray(manifest.networks)).toBe(true);
    expect(manifest.networks.length).toBeGreaterThan(0);
    expect(AGGREGATED_NETWORK_FILES[manifest.runtime]).toBeDefined();

    for (const meta of manifest.networks) {
      const raw = AGGREGATED_NETWORK_FILES[meta.network_file];
      expect(raw, `missing ${meta.network_file}`).toBeDefined();
      const network = parseNetworkJson(raw);
      expect(network, `invalid ${meta.network_file}`).not.toBeNull();
      expect(network!.id).toBe(meta.id);
      expect(network!.front_agent).toBe(meta.front_agent);
      expect(network!.agents[meta.front_agent]).toBeDefined();
    }
  });

  it("browser-runtime.js is bundled and exposes the window global", () => {
    expect(runtimeRaw).toContain("OpenAgenticRuntime");
    expect(runtimeRaw).toContain("runAgentNetwork");
    expect(() => new Function(runtimeRaw)).not.toThrow();
  });

  it("vercel.json enables CORS for public Open Agentic Web assets", () => {
    const config = JSON.parse(vercelRaw) as {
      headers?: Array<{
        source: string;
        headers: Array<{ key: string; value: string }>;
      }>;
    };
    const bySource = new Map(
      (config.headers ?? []).map((entry) => [entry.source, entry.headers])
    );
    for (const source of [
      "/agent-manifest.json",
      "/.well-known/(.*)",
      "/networks/(.*)",
      "/runtime/(.*)",
    ]) {
      const headers = bySource.get(source);
      expect(headers, `missing CORS headers for ${source}`).toBeDefined();
      expect(
        headers!.some(
          (h) => h.key.toLowerCase() === "access-control-allow-origin" && h.value === "*"
        )
      ).toBe(true);
    }
  });

  it(".well-known/agent-manifest.json stays in sync with /agent-manifest.json", () => {
    expect(JSON.parse(wellKnownManifestRaw)).toEqual(JSON.parse(manifestRaw));
  });
});
