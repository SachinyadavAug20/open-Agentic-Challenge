"""
Automated headless video capture script for Open Agentic DAG Studio.
Starts `vite preview`, drives headless Chromium via Playwright, captures a
step-by-step walkthrough as PNG frames, and encodes them with system `ffmpeg`
into `docs/videos/demo-walkthrough.mp4` (and `.webm`).

Usage:
    uv run --with playwright python3 scripts/capture_video.py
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

from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "docs" / "videos"
PREVIEW_URL = "http://127.0.0.1:4174/#studio"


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


class FrameRecorder:
    def __init__(self, page: Page, frames_dir: Path, fps: int = 2) -> None:
        self.page = page
        self.frames_dir = frames_dir
        self.fps = fps
        self.index = 0

    def hold(self, seconds: float) -> None:
        count = max(1, round(seconds * self.fps))
        frame_path = self.frames_dir / f"frame_{self.index:04d}.png"
        self.page.screenshot(path=str(frame_path))
        self.index += 1
        for _ in range(count - 1):
            next_path = self.frames_dir / f"frame_{self.index:04d}.png"
            shutil.copy2(frame_path, next_path)
            self.index += 1


def record_demo() -> None:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("System `ffmpeg` is required to encode the walkthrough video.")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    chromium_bin = find_chromium()

    server = subprocess.Popen(
        ["npm", "run", "preview", "--", "--port", "4174", "--host", "127.0.0.1"],
        cwd=ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        wait_for_server(PREVIEW_URL)

        with tempfile.TemporaryDirectory() as tmp_dir:
            frames_dir = Path(tmp_dir)
            with sync_playwright() as p:
                launch_kwargs: dict[str, object] = {
                    "headless": True,
                    "args": ["--no-sandbox", "--disable-gpu"],
                }
                if chromium_bin:
                    launch_kwargs["executable_path"] = chromium_bin
                browser = p.chromium.launch(**launch_kwargs)
                page = browser.new_page(viewport={"width": 1280, "height": 720})
                rec = FrameRecorder(page, frames_dir, fps=2)

                page.goto(PREVIEW_URL, wait_until="networkidle")
                page.wait_for_timeout(800)
                rec.hold(2.0)

                # 1. Execute Causal Market Watcher in browser
                page.get_by_role("button", name="Run in Browser").click()
                page.wait_for_timeout(1200)
                rec.hold(2.5)

                # 2. Inspect Airflow Run Grid
                page.get_by_role("button", name="Airflow Run Grid").click()
                page.wait_for_timeout(350)
                rec.hold(2.0)

                # 3. Inspect Diagnostics tab
                page.get_by_role("button", name="Diagnostics").click()
                page.wait_for_timeout(350)
                rec.hold(2.0)

                # 4. Inspect Open Agentic Spec (.json) tab
                page.get_by_role("button", name="Open Agentic Spec (.json)").click()
                page.wait_for_timeout(350)
                rec.hold(2.0)

                # 5. Switch to ResourceOS Coordinator & inspect peer node
                page.get_by_role("button", name="ResourceOS Coordinator").click()
                page.wait_for_timeout(600)
                rec.hold(1.0)
                page.locator('[data-id="peer_provider_query"]').dispatch_event("click")
                page.wait_for_timeout(400)
                rec.hold(2.0)
                page.get_by_role("button", name="Close").click()
                page.wait_for_timeout(300)

                # 6. Open Peer Explorer and load local agent-manifest.json
                page.get_by_role("button", name="Discover Peers").click()
                page.wait_for_timeout(300)
                page.get_by_role("button", name="Load Manifest").click()
                page.wait_for_timeout(600)
                rec.hold(2.5)
                page.get_by_role("button", name="Close").click()
                page.wait_for_timeout(300)

                # 7. Open BYOK Keys modal and show Mozilla Otari / NVIDIA options
                page.get_by_role("button", name="BYOK Keys").click()
                page.wait_for_timeout(300)
                provider_select = page.get_by_role("dialog").locator("select").first
                provider_select.select_option("otari")
                page.wait_for_timeout(250)
                rec.hold(1.5)
                provider_select.select_option("nvidia")
                page.wait_for_timeout(250)
                rec.hold(1.5)
                page.keyboard.press("Escape")
                page.wait_for_timeout(300)

                # 8. Show responsive mobile viewport briefly
                page.set_viewport_size({"width": 390, "height": 844})
                page.wait_for_timeout(500)
                rec.hold(2.0)

                browser.close()

            mp4_out = OUT_DIR / "demo-walkthrough.mp4"
            subprocess.run(
                [
                    ffmpeg,
                    "-y",
                    "-framerate",
                    "2",
                    "-i",
                    str(frames_dir / "frame_%04d.png"),
                    "-vf",
                    "fps=24,format=yuv420p",
                    "-c:v",
                    "libx264",
                    "-movflags",
                    "+faststart",
                    str(mp4_out),
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            print(f"Saved MP4 walkthrough to {mp4_out}")
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()


if __name__ == "__main__":
    try:
        record_demo()
    except Exception as exc:
        print(f"Video capture failed: {exc}", file=sys.stderr)
        sys.exit(1)
