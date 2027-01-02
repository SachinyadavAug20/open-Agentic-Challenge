"""
Headless real-world use-case video generator for Open Agentic DAG Studio.
Reads OPENROUTER_API_KEY from the environment (never hardcoded or saved to disk),
seeds OpenRouter BYOK config into browser localStorage (never displayed on screen),
executes 3 real live AI workflows against the built app (`vite preview`), and
encodes crisp MP4 videos into `docs/videos/` using system `ffmpeg`.

Usage:
    OPENROUTER_API_KEY=sk-or-... uv run --with playwright python3 scripts/capture_usecase_videos.py
"""

from __future__ import annotations

import json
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
PREVIEW_URL = "http://127.0.0.1:4175/#studio"
DEFAULT_MODEL = os.environ.get("OPENROUTER_MODEL", "openai/gpt-4o-mini")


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

    def snap(self) -> None:
        frame_path = self.frames_dir / f"frame_{self.index:04d}.png"
        self.page.screenshot(path=str(frame_path))
        self.index += 1

    def hold(self, seconds: float) -> None:
        count = max(1, round(seconds * self.fps))
        frame_path = self.frames_dir / f"frame_{self.index:04d}.png"
        self.page.screenshot(path=str(frame_path))
        self.index += 1
        for _ in range(count - 1):
            next_path = self.frames_dir / f"frame_{self.index:04d}.png"
            shutil.copy2(frame_path, next_path)
            self.index += 1

    def capture_until_done(self, max_seconds: float = 45.0, interval_s: float = 1.0) -> None:
        """Captures live frames while a workflow runs until Cancel Run disappears."""
        deadline = time.time() + max_seconds
        while time.time() < deadline:
            self.snap()
            cancel_count = self.page.get_by_role("button", name="Cancel Run").count()
            if cancel_count == 0:
                break
            self.page.wait_for_timeout(int(interval_s * 1000))


def encode_mp4(ffmpeg: str, frames_dir: Path, out_path: Path, fps: int = 2) -> None:
    subprocess.run(
        [
            ffmpeg,
            "-y",
            "-framerate",
            str(fps),
            "-i",
            str(frames_dir / "frame_%04d.png"),
            "-vf",
            "fps=24,format=yuv420p",
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "24",
            "-movflags",
            "+faststart",
            str(out_path),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    print(f"Saved {out_path} ({out_path.stat().st_size // 1024} KB)")


def make_byok_init_script(api_key: str, model: str) -> str:
    payload = json.dumps(
        {
            "provider": "openrouter",
            "apiKey": api_key,
            "baseUrl": "https://openrouter.ai/api/v1",
            "model": model,
            "rememberKey": False,
        }
    )
    # Seed sessionStorage only (never displayed on screen, cleared on close).
    meta = json.dumps(
        {
            "provider": "openrouter",
            "apiKey": "",
            "baseUrl": "https://openrouter.ai/api/v1",
            "model": model,
            "rememberKey": False,
        }
    )
    key_json = json.dumps(api_key)
    return f"""
        localStorage.setItem('open_agentic_dag_byok_v1', {json.dumps(meta)});
        sessionStorage.setItem('open_agentic_dag_byok_session_key_v1', {key_json});
        void {json.dumps(payload)};
    """


def run_all() -> None:
    api_key = os.environ.get("OPENROUTER_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("Set OPENROUTER_API_KEY in the environment before running this script.")
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("System `ffmpeg` is required to encode MP4 videos.")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    chromium_bin = find_chromium()
    init_script = make_byok_init_script(api_key, DEFAULT_MODEL)

    server = subprocess.Popen(
        ["npm", "run", "preview", "--", "--port", "4175", "--host", "127.0.0.1"],
        cwd=ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        wait_for_server(PREVIEW_URL)

        with sync_playwright() as p:
            launch_kwargs: dict[str, object] = {
                "headless": True,
                "args": ["--no-sandbox", "--disable-gpu"],
            }
            if chromium_bin:
                launch_kwargs["executable_path"] = chromium_bin
            browser = p.chromium.launch(**launch_kwargs)

            def new_live_page():
                ctx = browser.new_context(viewport={"width": 1280, "height": 720})
                ctx.add_init_script(init_script)
                page = ctx.new_page()
                page.goto(PREVIEW_URL, wait_until="networkidle")
                page.wait_for_timeout(800)
                return ctx, page

            # --- Video 1: Live Causal Market Analysis ---
            with tempfile.TemporaryDirectory() as tmp1:
                frames = Path(tmp1)
                ctx, page = new_live_page()
                rec = FrameRecorder(page, frames, fps=2)
                rec.hold(2.0)

                page.get_by_role("button", name="Run in Browser").click()
                page.wait_for_timeout(400)
                rec.capture_until_done(max_seconds=45.0, interval_s=0.9)
                rec.hold(3.0)

                page.get_by_role("button", name="Airflow Run Grid").click()
                page.wait_for_timeout(350)
                rec.hold(2.5)

                page.get_by_role("button", name="Diagnostics").click()
                page.wait_for_timeout(350)
                rec.hold(2.0)

                ctx.close()
                encode_mp4(ffmpeg, frames, OUT_DIR / "01-live-causal-market-analysis.mp4", fps=2)

            # --- Video 2: Live CoinGecko Crypto Data Fetch + AI Trend Analysis ---
            with tempfile.TemporaryDirectory() as tmp2:
                frames = Path(tmp2)
                ctx, page = new_live_page()
                rec = FrameRecorder(page, frames, fps=2)

                page.get_by_role("button", name="Flight & Rent Price Watcher").click()
                page.wait_for_timeout(500)
                page.locator("#dag-run-input").fill(
                    "Analyze live BTC and ETH prices from CoinGecko and give a concise buy/wait stance with risk notes."
                )
                rec.hold(1.5)

                # Configure live CoinGecko preset on Data Fetch node
                page.locator('[data-id="signal_fetch"]').dispatch_event("click")
                page.wait_for_timeout(350)
                page.get_by_role("button", name="CoinGecko BTC/ETH").click()
                page.wait_for_timeout(300)
                rec.hold(1.5)
                page.get_by_role("button", name="Close").click()
                page.wait_for_timeout(300)

                page.get_by_role("button", name="Run in Browser").click()
                page.wait_for_timeout(400)
                rec.capture_until_done(max_seconds=45.0, interval_s=0.9)
                rec.hold(3.0)

                page.get_by_role("button", name="Open Agentic Spec (.json)").click()
                page.wait_for_timeout(350)
                rec.hold(2.5)

                ctx.close()
                encode_mp4(ffmpeg, frames, OUT_DIR / "02-live-price-and-crypto-watcher.mp4", fps=2)

            # --- Video 3: AI Natural-Language DAG Builder + Live Execution + Peer Explorer ---
            with tempfile.TemporaryDirectory() as tmp3:
                frames = Path(tmp3)
                ctx, page = new_live_page()
                rec = FrameRecorder(page, frames, fps=2)

                goal = (
                    "Monitor EV battery supply chain news, assess 1st-order lithium impacts, "
                    "and output concise hedging actions."
                )
                page.locator("aside textarea").fill(goal)
                rec.hold(1.5)
                page.get_by_role("button", name="Build DAG").click()
                page.wait_for_timeout(800)

                # Wait for AI DAG generation to finish
                deadline = time.time() + 25.0
                while time.time() < deadline:
                    if page.get_by_role("button", name="Building workflow...").count() == 0:
                        break
                    rec.snap()
                    page.wait_for_timeout(600)
                rec.hold(2.0)

                page.get_by_role("button", name="Run in Browser").click()
                page.wait_for_timeout(400)
                rec.capture_until_done(max_seconds=45.0, interval_s=0.9)
                rec.hold(2.5)

                page.get_by_role("button", name="Discover Peers").click()
                page.wait_for_timeout(350)
                page.get_by_role("button", name="Load Manifest").click()
                page.wait_for_timeout(700)
                rec.hold(2.5)

                ctx.close()
                encode_mp4(ffmpeg, frames, OUT_DIR / "03-live-nl-dag-and-peer-discovery.mp4", fps=2)

            browser.close()
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()


if __name__ == "__main__":
    try:
        run_all()
    except Exception as exc:
        print(f"Use-case video capture failed: {exc}", file=sys.stderr)
        sys.exit(1)
