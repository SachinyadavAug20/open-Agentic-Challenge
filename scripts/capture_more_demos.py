"""
Captures 3 additional high-detail, hookable demos showcasing core Open Agentic
DAG Studio capabilities (zero API key required), complete with studio-matched:
  - 2.5s Hook Intro Card
  - Timed plain-English step caption pills
  - Bottom emerald progress bar
  - 2.5s Outcome End Card

Outputs both crisp H.264 MP4s and native 1280x720 zero-dither GIFs in `docs/videos/`:
  - 04-approval-gate-and-loop-safeguards.{mp4,gif}
  - 05-peer-explorer-diff-and-import.{mp4,gif}
  - 06-spec-export-and-mobile-responsive.{mp4,gif}

Usage:
    uv run --with playwright --with pillow python3 scripts/capture_more_demos.py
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

# Reuse exact studio styling helpers from enhance_demos.py
sys.path.insert(0, str(Path(__file__).resolve().parent))
from enhance_demos import (  # noqa: E402
    FONT_BOLD,
    HEIGHT,
    WIDTH,
    DemoSpec,
    load_font,
    overlay_caption,
    render_intro_card,
    render_outcome_card,
)

ROOT = Path(__file__).resolve().parent.parent
VID_DIR = ROOT / "docs" / "videos"
PREVIEW_URL = "http://127.0.0.1:4176/#studio"
FPS = 2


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


class Capturer:
    def __init__(self, page: Page, raw_dir: Path) -> None:
        self.page = page
        self.raw_dir = raw_dir
        self.entries: list[tuple[Path, str]] = []
        self.idx = 0

    def hold(self, seconds: float, caption: str) -> None:
        count = max(1, round(seconds * FPS))
        path = self.raw_dir / f"raw_{self.idx:04d}.png"
        self.page.screenshot(path=str(path))
        self.entries.append((path, caption))
        self.idx += 1
        for _ in range(count - 1):
            dup = self.raw_dir / f"raw_{self.idx:04d}.png"
            shutil.copy2(path, dup)
            self.entries.append((dup, caption))
            self.idx += 1


def finalize_video(ffmpeg: str, spec: DemoSpec, entries: list[tuple[Path, str]], tmp_path: Path) -> None:
    out_dir = tmp_path / "out"
    out_dir.mkdir(exist_ok=True)
    f_cap = load_font(FONT_BOLD, 17)

    intro = tmp_path / "intro.png"
    outcome = tmp_path / "outcome.png"
    render_intro_card(spec, intro)
    render_outcome_card(spec, outcome)

    seq = 0
    for _ in range(5):
        shutil.copy2(intro, out_dir / f"seq_{seq:04d}.png")
        seq += 1

    total = max(1, len(entries))
    for i, (src_frame, caption) in enumerate(entries):
        dst = out_dir / f"seq_{seq:04d}.png"
        from PIL import Image
        im = Image.open(src_frame).convert("RGB")
        if im.size != (WIDTH, HEIGHT):
            canvas = Image.new("RGB", (WIDTH, HEIGHT), (11, 13, 18))
            im.thumbnail((WIDTH - 40, HEIGHT - 84), Image.Resampling.LANCZOS)
            canvas.paste(im, ((WIDTH - im.width) // 2, (HEIGHT - 60 - im.height) // 2))
            canvas.save(dst)
        else:
            shutil.copy2(src_frame, dst)
        overlay_caption(dst, caption, (i + 1) / total, f_cap)
        seq += 1

    for _ in range(5):
        shutil.copy2(outcome, out_dir / f"seq_{seq:04d}.png")
        seq += 1

    mp4_dst = VID_DIR / f"{spec['name']}.mp4"
    gif_dst = VID_DIR / f"{spec['name']}.gif"

    subprocess.run(
        [
            ffmpeg, "-y", "-framerate", str(FPS),
            "-i", str(out_dir / "seq_%04d.png"),
            "-vf", "fps=24,format=yuv420p",
            "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-movflags", "+faststart",
            str(mp4_dst),
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    subprocess.run(
        [
            ffmpeg, "-y", "-framerate", str(FPS),
            "-i", str(out_dir / "seq_%04d.png"),
            "-vf", "split[s0][s1];[s0]palettegen=max_colors=256:reserve_transparent=0:stats_mode=full[p];[s1][p]paletteuse=dither=none:diff_mode=rectangle",
            "-loop", "0",
            str(gif_dst),
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    print(
        f"Saved {spec['name']}: MP4={mp4_dst.stat().st_size // 1024} KB, "
        f"GIF={gif_dst.stat().st_size // 1024} KB"
    )


def run_all() -> None:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("System `ffmpeg` is required.")

    VID_DIR.mkdir(parents=True, exist_ok=True)
    chromium_bin = find_chromium()

    server = subprocess.Popen(
        ["npm", "run", "preview", "--", "--port", "4176", "--host", "127.0.0.1"],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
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

            # --- Demo 4: Approval Gate & Loop Safeguards ---
            with tempfile.TemporaryDirectory() as tmp:
                tmp_path = Path(tmp)
                raw_dir = tmp_path / "raw"
                raw_dir.mkdir()
                ctx = browser.new_context(viewport={"width": WIDTH, "height": HEIGHT})
                page = ctx.new_page()
                page.goto(PREVIEW_URL, wait_until="networkidle")
                page.wait_for_timeout(500)
                cap = Capturer(page, raw_dir)

                cap.hold(1.5, "Start with Market & Event Causal Watcher ready on the canvas")

                # Click to add Approval Gate (no dragging needed!)
                page.locator("aside").get_by_role("button", name="Approval Gate").click()
                page.wait_for_timeout(400)
                cap.hold(2.0, "Click 'Approval Gate' to add a human-in-the-loop safety pause")

                # Run -> Gate blocks execution cleanly!
                page.get_by_role("button", name="Run in Browser").click()
                page.wait_for_timeout(800)
                cap.hold(2.5, "Unapproved gate safely blocks execution and surfaces the exact reason")

                # Check Diagnostics tab to see blocked gate warning
                page.get_by_role("button", name="Diagnostics").click()
                page.wait_for_timeout(350)
                cap.hold(2.0, "Diagnostics flags the blocked gate before you even deploy")

                # Click the Approval Gate checkbox in Node Inspector to approve it
                gate_cb = page.locator("input[type='checkbox']").first
                if gate_cb.count() > 0:
                    gate_cb.check()
                    page.wait_for_timeout(300)
                    cap.hold(2.0, "Toggle 'Approved' in the Node Inspector to unlock execution")

                # Also add a Loop node to show bounded refinement
                page.locator("aside").get_by_role("button", name="Loop").click()
                page.wait_for_timeout(350)
                cap.hold(2.0, "Add a Loop node for bounded multi-pass refinement (1–5 iterations)")

                page.get_by_role("button", name="Run in Browser").click()
                page.wait_for_timeout(900)
                cap.hold(2.5, "Re-run with the approved gate — all stages finish cleanly!")

                ctx.close()
                spec4: DemoSpec = {
                    "name": "04-approval-gate-and-loop-safeguards",
                    "badge": "SAFETY & CONTROL  ·  HITL + LOOPS",
                    "hook_title": "Stop Runaway Agents with Approval Gates",
                    "hook_sub": "Click to add gates & bounded loops. Pause execution until humans approve.",
                    "captions": [],
                    "outcome_title": "Outcome: Safe, Controllable Agent Workflows",
                    "outcome_pills": ["Human Approval Gates", "Bounded Loop Passes", "Live Diagnostics"],
                    "outcome_footer": "Click-to-add building blocks  ·  Zero setup required",
                }
                finalize_video(ffmpeg, spec4, cap.entries, tmp_path)

            # --- Demo 5: Peer Explorer, Diff Preview & Direct Execution ---
            with tempfile.TemporaryDirectory() as tmp:
                tmp_path = Path(tmp)
                raw_dir = tmp_path / "raw"
                raw_dir.mkdir()
                ctx = browser.new_context(viewport={"width": WIDTH, "height": HEIGHT})
                page = ctx.new_page()
                page.goto(PREVIEW_URL, wait_until="networkidle")
                page.wait_for_timeout(500)
                cap = Capturer(page, raw_dir)

                cap.hold(1.5, "Open Agentic Web sites publish machine-readable agent-manifest.json")

                page.get_by_role("button", name="Discover Peers").click()
                page.wait_for_timeout(350)
                cap.hold(2.0, "Open Peer Explorer to discover any compatible agentic website by URL")

                page.get_by_role("button", name="Load Manifest").click()
                page.wait_for_timeout(600)
                cap.hold(2.5, "Loads manifest & lists all 3 declared networks with descriptions")

                # Run ResourceOS directly from Peer Explorer
                run_btns = page.get_by_role("dialog").get_by_role("button", name="Run", exact=True)
                if run_btns.count() >= 2:
                    run_btns.nth(1).click()
                    page.wait_for_timeout(800)
                    cap.hold(2.5, "Call a peer network directly inside the browser with full trace output")

                # Preview Diff before importing ResourceOS onto the canvas
                preview_btns = page.get_by_role("dialog").get_by_role("button", name="Preview Import")
                if preview_btns.count() >= 2:
                    preview_btns.nth(1).click()
                    page.wait_for_timeout(500)
                    cap.hold(2.5, "Preview exact DAG diff (added/removed nodes) before replacing your canvas")
                else:
                    import_btns = page.get_by_role("dialog").get_by_role("button", name="Import")
                    if import_btns.count() >= 2:
                        import_btns.nth(1).click()
                        page.wait_for_timeout(500)
                        cap.hold(2.0, "Import peer network directly onto the visual canvas")

                confirm_btn = page.get_by_role("dialog").get_by_role("button", name="Confirm Import")
                if confirm_btn.count() > 0:
                    confirm_btn.click()
                    page.wait_for_timeout(500)
                    cap.hold(2.0, "Peer network imported onto the canvas — ready to customize & run!")

                ctx.close()
                spec5: DemoSpec = {
                    "name": "05-peer-explorer-diff-and-import",
                    "badge": "OPEN AGENTIC WEB  ·  PEER DISCOVERY",
                    "hook_title": "Discover & Call Other Agentic Websites",
                    "hook_sub": "Load any agent-manifest.json, run it live, diff it, and import safely.",
                    "captions": [],
                    "outcome_title": "Outcome: True Cross-Site Agent Interop",
                    "outcome_pills": ["URL Manifest Discovery", "Direct Peer Execution", "Safe DAG Diff Import"],
                    "outcome_footer": "CORS-enabled public manifests  ·  Safe http(s) URL checks",
                }
                finalize_video(ffmpeg, spec5, cap.entries, tmp_path)

            # --- Demo 6: Spec Compiler, Diagnostics, TB Layout & Mobile ---
            with tempfile.TemporaryDirectory() as tmp:
                tmp_path = Path(tmp)
                raw_dir = tmp_path / "raw"
                raw_dir.mkdir()
                ctx = browser.new_context(viewport={"width": WIDTH, "height": HEIGHT})
                page = ctx.new_page()
                page.goto(PREVIEW_URL, wait_until="networkidle")
                page.wait_for_timeout(500)
                cap = Capturer(page, raw_dir)

                # Run twice so Airflow Run Grid has comparison history
                page.get_by_role("button", name="Run in Browser").click()
                page.wait_for_timeout(700)
                page.get_by_role("button", name="Run in Browser").click()
                page.wait_for_timeout(700)

                page.get_by_role("button", name="Airflow Run Grid").click()
                page.wait_for_timeout(350)
                cap.hold(2.5, "Airflow Run Grid tracks every run, duration, status & analytics in browser")

                page.get_by_role("button", name="Diagnostics").click()
                page.wait_for_timeout(350)
                cap.hold(2.5, "Static Diagnostics computes critical path & worst-case LLM call budget")

                page.get_by_role("button", name="Open Agentic Spec (.json)").click()
                page.wait_for_timeout(350)
                cap.hold(2.5, "Live Spec Validator + 1-click export: manifest.json, network.json & index.html")

                # Switch to vertical TB layout + MiniMap
                page.get_by_role("button", name="LR").click()
                page.wait_for_timeout(400)
                page.locator('button[title="Toggle MiniMap"]').click()
                page.wait_for_timeout(350)
                cap.hold(2.5, "Layout-aware handles snap cleanly Top-to-Bottom in TB mode + MiniMap")

                # Show mobile responsive drawer
                page.set_viewport_size({"width": 390, "height": 844})
                page.wait_for_timeout(450)
                cap.hold(2.0, "Adaptive mobile layout with collapsible dock & compact top bar")

                ctx.close()
                spec6: DemoSpec = {
                    "name": "06-spec-export-and-mobile-responsive",
                    "badge": "SPEC COMPILER  ·  DEPLOY ANYWHERE",
                    "hook_title": "Visual DAG -> Valid Open Agentic Website",
                    "hook_sub": "Compile, diagnose, export standalone HTML, and run cleanly on mobile.",
                    "captions": [],
                    "outcome_title": "Outcome: Ship Open Agentic Specs in 1 Click",
                    "outcome_pills": ["Airflow Run Analytics", "Standalone index.html", "Mobile Responsive"],
                    "outcome_footer": "Open source  ·  185 passing unit tests  ·  Zero backend",
                }
                finalize_video(ffmpeg, spec6, cap.entries, tmp_path)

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
        print(f"More demos capture failed: {exc}", file=sys.stderr)
        sys.exit(1)
