"""
Captures the flagship pixel-perfect tour of the new minimal experience:
  Home (2 buttons) -> Docs -> Interactive Live Simulation -> Open in Tool -> Run

Outputs:
  - docs/videos/00-home-docs-and-tool-tour.mp4
  - docs/videos/00-home-docs-and-tool-tour.gif (native 1280x720 zero-dither)
  - docs/screenshots/00-home-mobile.png (390x844)

Usage:
    uv run --with playwright --with pillow python3 scripts/capture_home_tour.py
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
SHOT_DIR = ROOT / "docs" / "screenshots"
PREVIEW_URL = "http://127.0.0.1:4181/"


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
            time.sleep(0.25)
    raise RuntimeError(f"Preview server did not become ready at {url}")


def main() -> None:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("System `ffmpeg` is required.")

    SHOT_DIR.mkdir(parents=True, exist_ok=True)
    chromium_bin = find_chromium()

    server = subprocess.Popen(
        ["npm", "run", "preview", "--", "--port", "4181", "--host", "127.0.0.1"],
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
                page.wait_for_timeout(400)
                cap = Capturer(page, raw_dir)

                # 1. Clean minimal Home page
                cap.hold(2.0, "Minimal Home page — 2 clear choices: Open Tool or Docs")

                # 2. Docs page + Live Simulation
                page.get_by_role("button", name="Docs").first.click()
                page.wait_for_timeout(350)
                cap.hold(1.5, "Why no backend? Standard HTML, JS & JSON + live spec links")

                page.get_by_role("button", name="Run").click()
                page.wait_for_timeout(700)
                cap.hold(1.5, "Live Simulation steps through each agent right in Docs")
                page.wait_for_timeout(1900)
                cap.hold(2.0, "Every step completes with output — click Open in Tool")

                # 3. Jump straight into Tool and execute
                page.get_by_role("button", name="Open in Tool").click()
                page.wait_for_timeout(450)
                cap.hold(1.5, "Minimal Studio: Goal, Templates, collapsed Customize drawer")

                page.get_by_role("button", name="Run this workflow").click()
                page.wait_for_timeout(700)
                cap.hold(2.5, "1-click execution in browser — Final result highlighted")

                # Mobile Home check screenshot
                mobile_page = browser.new_page(viewport={"width": 390, "height": 844})
                mobile_page.goto(PREVIEW_URL, wait_until="networkidle")
                mobile_page.wait_for_timeout(300)
                mobile_page.screenshot(path=str(SHOT_DIR / "00-home-mobile.png"))
                mobile_page.close()

                ctx.close()
                browser.close()

            spec: DemoSpec = {
                "name": "00-home-docs-and-tool-tour",
                "badge": "OPEN AGENTIC STUDIO  ·  HOME -> DOCS -> TOOL",
                "hook_title": "AI Agent Workflows in Your Browser",
                "hook_sub": "Zero backend. Minimal UI. Interactive docs & live simulation.",
                "captions": [],
                "outcome_title": "Simple, Fast & Open Agentic Web Ready",
                "outcome_pills": ["2-Button Home", "Live Docs Simulation", "1-Click Browser Run"],
                "outcome_footer": "Open source  ·  186 passing tests  ·  CORS + .well-known",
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
        print(f"Home tour capture failed: {exc}", file=sys.stderr)
        sys.exit(1)
