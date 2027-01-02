"""
Captures a crisp, clean, decluttered Quick Start hero demo showcasing the
latest studio UI (`84a2b16+`): 1-click run, collapsible Advanced tuning,
and Share workspace link.

Outputs:
  - docs/videos/07-quick-start-and-share-link.mp4
  - docs/videos/07-quick-start-and-share-link.gif (native 1280x720 zero-dither)

Usage:
    uv run --with playwright --with pillow python3 scripts/capture_quickstart.py
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from capture_more_demos import Capturer, finalize_video  # noqa: E402
from enhance_demos import HEIGHT, WIDTH, DemoSpec  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
PREVIEW_URL = "http://127.0.0.1:4177/#studio"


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


def main() -> None:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("System `ffmpeg` is required.")

    chromium_bin = find_chromium()
    server = subprocess.Popen(
        ["npm", "run", "preview", "--", "--port", "4177", "--host", "127.0.0.1"],
        cwd=ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        wait_for_server(PREVIEW_URL)
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            raw_dir = tmp_path / "raw"
            raw_dir.mkdir()

            with sync_playwright() as p:
                launch_kwargs: dict[str, object] = {
                    "headless": True,
                    "args": ["--no-sandbox", "--disable-gpu"],
                }
                if chromium_bin:
                    launch_kwargs["executable_path"] = chromium_bin
                browser = p.chromium.launch(**launch_kwargs)
                ctx = browser.new_context(viewport={"width": WIDTH, "height": HEIGHT})
                page = ctx.new_page()
                page.goto(PREVIEW_URL, wait_until="networkidle")
                page.wait_for_timeout(500)
                cap = Capturer(page, raw_dir)

                cap.hold(2.0, "Zero clutter: 1-2-3 sidebar, question bar & canvas all fit cleanly")

                page.get_by_role("button", name="Run this workflow").click()
                page.wait_for_timeout(900)
                cap.hold(2.5, "1-click run: every stage finishes with Final result highlighted")

                page.locator('[data-id="event_intake"]').dispatch_event("click")
                page.wait_for_timeout(350)
                cap.hold(2.0, "Clean Edit Step panel — Duplicate & Delete always visible")

                page.locator("summary", has_text="Advanced tuning").click()
                page.wait_for_timeout(300)
                cap.hold(2.0, "Expand Advanced tuning only when you need custom model/temp/retries")

                page.get_by_role("button", name="Close").click()
                page.wait_for_timeout(250)
                page.get_by_role("button", name="Share workspace").click()
                page.wait_for_timeout(300)
                cap.hold(2.0, "1-click Share copies a portable #ws= link — no server storage needed")

                ctx.close()
                browser.close()

            spec: DemoSpec = {
                "name": "07-quick-start-and-share-link",
                "badge": "QUICK START  ·  CLEAN, MODERN STUDIO",
                "hook_title": "Build, Run & Share in 10 Seconds",
                "hook_sub": "Zero clutter. Zero setup. Portable multi-agent workflows in your browser.",
                "captions": [],
                "outcome_title": "Outcome: Effortless Open Agentic Workflows",
                "outcome_pills": ["1-Click Execution", "Clean Edit Controls", "Instant #ws= Share Link"],
                "outcome_footer": "Open Agentic DAG Studio  ·  Ready for the Open Agentic Web",
            }
            finalize_video(ffmpeg, spec, cap.entries, tmp_path)
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"Quick start capture failed: {exc}", file=sys.stderr)
        sys.exit(1)
