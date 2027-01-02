"""
Automated screenshot capture script for Open Agentic DAG Studio.
Starts `vite preview`, drives headless Chromium via Playwright, and saves
use-case & edge-case screenshots into `docs/screenshots/`.

Usage:
    uv run --with playwright python3 scripts/capture_screenshots.py
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "docs" / "screenshots"
PREVIEW_URL = "http://127.0.0.1:4173/#studio"


def find_chromium() -> str | None:
    env_bin = os.environ.get("CHROMIUM_PATH")
    if env_bin and Path(env_bin).exists():
        return env_bin
    for name in ("chromium", "chromium-browser", "google-chrome"):
        found = shutil.which(name)
        if found:
            return found
    return None


def wait_for_server(url: str, timeout_s: float = 20.0) -> None:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.3)
    raise RuntimeError(f"Preview server did not become ready at {url}")


def capture_all() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    server = subprocess.Popen(
        ["npm", "run", "preview", "--", "--port", "4173", "--host", "127.0.0.1"],
        cwd=ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        wait_for_server(PREVIEW_URL)

        with sync_playwright() as p:
            chromium_bin = find_chromium()
            launch_kwargs: dict[str, object] = {
                "headless": True,
                "args": ["--no-sandbox", "--disable-gpu"],
            }
            if chromium_bin:
                launch_kwargs["executable_path"] = chromium_bin
            browser = p.chromium.launch(**launch_kwargs)
            page = browser.new_page(viewport={"width": 1440, "height": 900})
            page.goto(PREVIEW_URL, wait_until="networkidle")
            page.wait_for_timeout(600)

            # 1. Causal Watcher executed in Demo mode
            page.wait_for_timeout(800)
            page.get_by_role("button", name="Run in Browser").click()
            page.wait_for_timeout(800)
            page.screenshot(path=str(OUT_DIR / "01-causal-watcher-executed.png"))

            # 2. ResourceOS template + Node Inspector on Peer Agentic Site Query
            page.get_by_role("button", name="ResourceOS Coordinator").click()
            page.wait_for_timeout(1000)
            page.locator('[data-id="peer_provider_query"]').dispatch_event("click")
            page.wait_for_timeout(400)
            page.screenshot(path=str(OUT_DIR / "02-resource-os-inspector.png"))

            # Close inspector and run ResourceOS twice to populate Airflow Run Grid
            page.get_by_role("button", name="Close").click()
            page.get_by_role("button", name="Run in Browser").click()
            page.wait_for_timeout(500)
            page.get_by_role("button", name="Run in Browser").click()
            page.wait_for_timeout(500)
            page.get_by_role("button", name="Airflow Run Grid").click()
            page.wait_for_timeout(300)
            page.screenshot(path=str(OUT_DIR / "03-airflow-run-grid.png"))

            # 4. BYOK Modal with NVIDIA NIM selected
            page.get_by_role("button", name="BYOK Keys").click()
            page.wait_for_timeout(250)
            page.get_by_role("dialog").locator("select").first.select_option("nvidia")
            page.wait_for_timeout(250)
            page.screenshot(path=str(OUT_DIR / "04-byok-nvidia-modal.png"))
            page.get_by_role("button", name="Cancel").click()
            page.wait_for_timeout(200)

            # 5. Open Agentic Spec (.json) tab with validation & exports
            page.get_by_role("button", name="Open Agentic Spec (.json)").click()
            page.wait_for_timeout(300)
            page.screenshot(path=str(OUT_DIR / "05-open-agentic-spec.png"))

            # 6. Price Watcher template in Vertical (TB) layout + MiniMap
            page.get_by_role("button", name="Flight & Rent Price Watcher").click()
            page.wait_for_timeout(400)
            page.get_by_role("button", name="LR").click()
            page.wait_for_timeout(400)
            page.locator('button[title="Toggle MiniMap"]').click()
            page.wait_for_timeout(300)
            page.screenshot(path=str(OUT_DIR / "06-vertical-layout-minimap.png"))

            # Reset back to LR and hide MiniMap for remaining shots
            page.get_by_role("button", name="TB").click()
            page.locator('button[title="Toggle MiniMap"]').click()
            page.wait_for_timeout(300)

            # 7. Natural-language goal -> Build DAG
            page.locator("aside textarea").fill(
                "Track semiconductor tariffs and compute 1st & 2nd order NVDA ripple effects"
            )
            page.get_by_role("button", name="Build DAG").click()
            page.wait_for_timeout(600)
            page.screenshot(path=str(OUT_DIR / "07-nl-dag-generation.png"))

            # 8. Edge label editor bar
            page.locator(".react-flow__edge").first.dispatch_event("click")
            page.wait_for_timeout(300)
            page.screenshot(path=str(OUT_DIR / "08-edge-label-editor.png"))

            # 9. Data Fetch node with CoinGecko / HackerNews presets
            page.get_by_role("button", name="Flight & Rent Price Watcher").click()
            page.wait_for_timeout(600)
            page.locator('[data-id="signal_fetch"]').dispatch_event("click")
            page.wait_for_timeout(300)
            page.get_by_role("button", name="CoinGecko BTC/ETH").click()
            page.wait_for_timeout(200)
            page.screenshot(path=str(OUT_DIR / "09-data-fetch-presets.png"))
            page.get_by_role("button", name="Close").click()

            # 10. Watch 30s active mode + expanded dock
            watch_btn = page.get_by_role("button", name="Watch 30s")
            if watch_btn.count() == 0:
                page.get_by_role("button", name="More actions").click()
                page.get_by_role("menuitem", name="Watch 30s").click()
            else:
                watch_btn.click()
            page.wait_for_timeout(300)
            page.screenshot(path=str(OUT_DIR / "10-watch-mode-active.png"))
            stop_watch_btn = page.get_by_role("button", name="Watching (30s)")
            if stop_watch_btn.count() == 0:
                page.get_by_role("button", name="More actions").click()
                page.get_by_role("menuitem", name="Watching (30s)").click()
            else:
                stop_watch_btn.click()

            # 11. Diagnostics tab (critical path, LLM call estimate, warnings)
            page.get_by_role("button", name="Diagnostics").click()
            page.wait_for_timeout(300)
            page.screenshot(path=str(OUT_DIR / "11-diagnostics-tab.png"))

            # 12. Mobile responsive layout (390x844)
            page.set_viewport_size({"width": 390, "height": 844})
            page.wait_for_timeout(400)
            page.screenshot(path=str(OUT_DIR / "12-mobile-responsive.png"))

            browser.close()
        print(f"Saved 12 screenshots to {OUT_DIR}")
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()


if __name__ == "__main__":
    try:
        capture_all()
    except Exception as exc:
        print(f"Screenshot capture failed: {exc}", file=sys.stderr)
        sys.exit(1)
