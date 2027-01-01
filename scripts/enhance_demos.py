"""
Enhances the raw demo MP4s in `docs/videos/` with crisp, studio-matched:
  - 2.5s Hook Intro Card (problem + value prop)
  - Plain-English timed caption pills over every live frame
  - Subtle bottom progress bar
  - 2.5s Outcome End Card (concrete takeaways)

Outputs razor-sharp H.264 MP4s and native 1280x720, 256-color, zero-dither GIFs
suitable for instant GitHub README autoplay.

Usage:
    uv run --with pillow python3 scripts/enhance_demos.py
"""

from __future__ import annotations

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import TypedDict

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
VID_DIR = ROOT / "docs" / "videos"
WIDTH, HEIGHT = 1280, 720
FPS_WORK = 2

FONT_BOLD = "/usr/share/fonts/noto/NotoSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/noto/NotoSans-Regular.ttf"

BG = (11, 13, 18)
CARD = (18, 21, 28)
BORDER = (38, 45, 61)
EMERALD = (16, 185, 129)
EMERALD_SOFT = (52, 211, 153)
INDIGO = (129, 140, 248)
TEXT = (244, 244, 245)
MUTED = (161, 161, 170)


class DemoSpec(TypedDict):
    name: str
    badge: str
    hook_title: str
    hook_sub: str
    captions: list[tuple[float, str]]  # (progress 0..1 threshold, text)
    outcome_title: str
    outcome_pills: list[str]
    outcome_footer: str


DEMOS: list[DemoSpec] = [
    {
        "name": "01-live-causal-market-analysis",
        "badge": "LIVE AI DEMO  ·  OPENROUTER GPT-4O-MINI",
        "hook_title": "4 AI Agents Analyze Chip Tariffs Live",
        "hook_sub": "Zero backend server. Every reasoning step runs right in your browser.",
        "captions": [
            (0.18, "Step 1  ·  Ask a real-world question about semiconductor export restrictions"),
            (0.55, "Step 2  ·  4 agents stream 1st- and 2nd-order ripple effects live in-browser"),
            (0.80, "Step 3  ·  Inspect every run in the Airflow-style Run Grid with token & cost stats"),
            (1.01, "Step 4  ·  Static Diagnostics surfaces critical path & worst-case LLM calls"),
        ],
        "outcome_title": "Outcome: Decision-Ready Analysis in Seconds",
        "outcome_pills": ["4 / 4 Stages Live", "Streaming + Cost Tracking", "100% Browser Runtime"],
        "outcome_footer": "Open Agentic DAG Studio  ·  Export as agent-manifest.json",
    },
    {
        "name": "02-live-price-and-crypto-watcher",
        "badge": "LIVE API + AI  ·  COINGECKO + OPENROUTER",
        "hook_title": "Live Market Prices -> AI Buy / Wait Call",
        "hook_sub": "Connect real public APIs directly into visual multi-agent pipelines.",
        "captions": [
            (0.22, "Step 1  ·  Choose Flight & Rent Price Watcher and pick a live CoinGecko preset"),
            (0.68, "Step 2  ·  Fetch live BTC/ETH prices and feed them into AI trend analysis"),
            (1.01, "Step 3  ·  Validate & export the entire workflow as Open Agentic Spec (.json)"),
        ],
        "outcome_title": "Outcome: Live Data -> Actionable Stance",
        "outcome_pills": ["Real CoinGecko Fetch", "AI Buy / Wait Summary", "Spec-Valid JSON Export"],
        "outcome_footer": "Publish directly as a conforming Open Agentic Website",
    },
    {
        "name": "03-live-nl-dag-and-peer-discovery",
        "badge": "AI BUILDER + PEER WEB  ·  OPENROUTER",
        "hook_title": "Plain English -> Working Agent Network",
        "hook_sub": "Describe any goal. Watch AI build, run, and connect to peer agentic sites.",
        "captions": [
            (0.25, "Step 1  ·  Type a goal: EV battery supply chain & lithium hedging actions"),
            (0.55, "Step 2  ·  AI automatically builds a typed, connected multi-agent DAG"),
            (0.82, "Step 3  ·  Execute the generated workflow live in the browser"),
            (1.01, "Step 4  ·  Discover & inspect peer agentic websites via agent-manifest.json"),
        ],
        "outcome_title": "Outcome: Anyone Can Build Agent Networks",
        "outcome_pills": ["Text -> Visual DAG", "Live In-Browser Run", "Peer Site Discovery"],
        "outcome_footer": "No backend, no Python setup  ·  Shareable via #ws= link",
    },
    {
        "name": "demo-walkthrough",
        "badge": "FULL STUDIO TOUR  ·  OFFLINE DEMO MODE",
        "hook_title": "Open Agentic DAG Studio",
        "hook_sub": "Design, inspect, test with BYOK, and export standalone AI websites.",
        "captions": [
            (0.20, "1. Guided 1-2-3 sidebar + one-click execution in Demo Mode (no key needed)"),
            (0.45, "2. Run history grid, Diagnostics tab & conforming Open Agentic Spec JSON"),
            (0.68, "3. Inspect peer nodes & load external agent-manifest.json networks"),
            (0.85, "4. Switch BYOK providers anytime: Mozilla Otari, NVIDIA NIM, OpenRouter, Ollama"),
            (1.01, "5. Adaptive responsive layout works cleanly from ultrawide to mobile"),
        ],
        "outcome_title": "Built for the Open Agentic Web Challenge",
        "outcome_pills": ["3 Ready Templates", "6 LLM Providers (BYOK)", "Standalone HTML Export"],
        "outcome_footer": "Open source  ·  MIT-style open web standards  ·  CORS enabled",
    },
]


def load_font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size=size)


def render_intro_card(spec: DemoSpec, out_path: Path) -> None:
    img = Image.new("RGB", (WIDTH, HEIGHT), BG)
    draw = ImageDraw.Draw(img)

    # Subtle dot grid matching the canvas
    for x in range(28, WIDTH, 28):
        for y in range(28, HEIGHT, 28):
            draw.ellipse((x - 1, y - 1, x + 1, y + 1), fill=(28, 33, 45))

    # Centered studio card
    cx1, cy1, cx2, cy2 = 110, 150, WIDTH - 110, HEIGHT - 150
    draw.rounded_rectangle((cx1, cy1, cx2, cy2), radius=24, fill=CARD, outline=EMERALD, width=2)

    # Top accent line
    draw.rounded_rectangle((cx1 + 36, cy1 - 2, cx1 + 220, cy1 + 4), radius=3, fill=EMERALD_SOFT)

    f_badge = load_font(FONT_BOLD, 16)
    f_title = load_font(FONT_BOLD, 50)
    f_sub = load_font(FONT_REG, 24)
    f_brand = load_font(FONT_BOLD, 16)

    # Badge pill
    badge_text = spec["badge"]
    bw = draw.textlength(badge_text, font=f_badge) + 38
    bx = (WIDTH - bw) / 2
    draw.rounded_rectangle(
        (bx, cy1 + 58, bx + bw, cy1 + 98),
        radius=20,
        fill=(13, 38, 31),
        outline=(16, 185, 129),
        width=1,
    )
    draw.text((WIDTH / 2, cy1 + 78), badge_text, fill=EMERALD_SOFT, font=f_badge, anchor="mm")

    # Hook title
    draw.text((WIDTH / 2, cy1 + 178), spec["hook_title"], fill=TEXT, font=f_title, anchor="mm")

    # Subtitle
    draw.text((WIDTH / 2, cy1 + 250), spec["hook_sub"], fill=MUTED, font=f_sub, anchor="mm")

    # Bottom brand mark
    draw.text(
        (WIDTH / 2, cy2 - 54),
        "Open Agentic DAG Studio   ·   Browser-Native Multi-Agent Workbench",
        fill=INDIGO,
        font=f_brand,
        anchor="mm",
    )

    img.save(out_path)


def render_outcome_card(spec: DemoSpec, out_path: Path) -> None:
    img = Image.new("RGB", (WIDTH, HEIGHT), BG)
    draw = ImageDraw.Draw(img)

    for x in range(28, WIDTH, 28):
        for y in range(28, HEIGHT, 28):
            draw.ellipse((x - 1, y - 1, x + 1, y + 1), fill=(28, 33, 45))

    cx1, cy1, cx2, cy2 = 110, 150, WIDTH - 110, HEIGHT - 150
    draw.rounded_rectangle((cx1, cy1, cx2, cy2), radius=24, fill=CARD, outline=EMERALD, width=2)

    f_tag = load_font(FONT_BOLD, 16)
    f_title = load_font(FONT_BOLD, 44)
    f_pill = load_font(FONT_BOLD, 20)
    f_foot = load_font(FONT_REG, 20)

    draw.text((WIDTH / 2, cy1 + 78), "RESULT / TAKEAWAY", fill=EMERALD_SOFT, font=f_tag, anchor="mm")
    draw.text((WIDTH / 2, cy1 + 150), spec["outcome_title"], fill=TEXT, font=f_title, anchor="mm")

    pills = spec["outcome_pills"]
    pill_widths = [int(draw.textlength(p, font=f_pill) + 46) for p in pills]
    gap = 20
    total_w = sum(pill_widths) + gap * (len(pills) - 1)
    px = (WIDTH - total_w) / 2
    py = cy1 + 224
    for p, pw in zip(pills, pill_widths):
        draw.rounded_rectangle(
            (px, py, px + pw, py + 54),
            radius=27,
            fill=(15, 36, 31),
            outline=EMERALD,
            width=2,
        )
        draw.text((px + pw / 2, py + 27), p, fill=EMERALD_SOFT, font=f_pill, anchor="mm")
        px += pw + gap

    draw.text((WIDTH / 2, cy2 - 58), spec["outcome_footer"], fill=MUTED, font=f_foot, anchor="mm")
    img.save(out_path)


def overlay_caption(frame_path: Path, text: str, progress: float, f_cap: ImageFont.FreeTypeFont) -> None:
    base = Image.open(frame_path).convert("RGBA")
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # Bottom caption pill (clean, readable, non-intrusive)
    pad_x = 24
    tw = draw.textlength(text, font=f_cap)
    pw = min(WIDTH - 48, tw + pad_x * 2 + 22)
    px1 = (WIDTH - pw) / 2
    py2 = HEIGHT - 16
    py1 = py2 - 44

    draw.rounded_rectangle(
        (px1, py1, px1 + pw, py2),
        radius=22,
        fill=(14, 17, 24, 232),
        outline=(16, 185, 129, 210),
        width=2,
    )
    # Emerald live dot
    draw.ellipse((px1 + 18, py1 + 16, px1 + 28, py1 + 26), fill=(52, 211, 153, 255))
    draw.text((px1 + 40, (py1 + py2) / 2), text, fill=(244, 244, 245, 255), font=f_cap, anchor="lm")

    # Sleek progress bar at very bottom edge
    bar_w = int(WIDTH * max(0.0, min(1.0, progress)))
    draw.rectangle((0, HEIGHT - 4, WIDTH, HEIGHT), fill=(24, 29, 40, 220))
    if bar_w > 0:
        draw.rectangle((0, HEIGHT - 4, bar_w, HEIGHT), fill=(16, 185, 129, 255))

    merged = Image.alpha_composite(base, overlay).convert("RGB")
    merged.save(frame_path)


def caption_for_progress(captions: list[tuple[float, str]], progress: float) -> str:
    for threshold, text in captions:
        if progress <= threshold:
            return text
    return captions[-1][1]


def enhance_one(ffmpeg: str, spec: DemoSpec) -> None:
    src = VID_DIR / f"{spec['name']}.mp4"
    if not src.exists():
        raise FileNotFoundError(f"Missing source video: {src}")

    f_cap = load_font(FONT_BOLD, 17)

    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        raw_dir = tmp_path / "raw"
        out_dir = tmp_path / "out"
        raw_dir.mkdir()
        out_dir.mkdir()

        # Extract native frames at 2 fps (matches Playwright capture rate)
        subprocess.run(
            [ffmpeg, "-y", "-i", str(src), "-vf", f"fps={FPS_WORK},scale={WIDTH}:{HEIGHT}", str(raw_dir / "f_%04d.png")],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        raw_frames = sorted(raw_dir.glob("f_*.png"))
        if not raw_frames:
            raise RuntimeError(f"No frames extracted from {src}")

        intro = tmp_path / "intro.png"
        outcome = tmp_path / "outcome.png"
        render_intro_card(spec, intro)
        render_outcome_card(spec, outcome)

        idx = 0
        # 2.5s intro hook (5 frames @ 2 fps)
        for _ in range(5):
            shutil.copy2(intro, out_dir / f"seq_{idx:04d}.png")
            idx += 1

        total = len(raw_frames)
        for i, frame in enumerate(raw_frames):
            progress = (i + 1) / total
            dst = out_dir / f"seq_{idx:04d}.png"
            shutil.copy2(frame, dst)
            overlay_caption(dst, caption_for_progress(spec["captions"], progress), progress, f_cap)
            idx += 1

        # 2.5s outcome end card (5 frames @ 2 fps)
        for _ in range(5):
            shutil.copy2(outcome, out_dir / f"seq_{idx:04d}.png")
            idx += 1

        mp4_tmp = tmp_path / "enhanced.mp4"
        gif_tmp = tmp_path / "enhanced.gif"

        # Encode crisp H.264 MP4
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-framerate",
                str(FPS_WORK),
                "-i",
                str(out_dir / "seq_%04d.png"),
                "-vf",
                "fps=24,format=yuv420p",
                "-c:v",
                "libx264",
                "-preset",
                "medium",
                "-crf",
                "20",
                "-movflags",
                "+faststart",
                str(mp4_tmp),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        # Encode razor-sharp native 1280x720 zero-dither GIF
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-framerate",
                str(FPS_WORK),
                "-i",
                str(out_dir / "seq_%04d.png"),
                "-vf",
                "split[s0][s1];[s0]palettegen=max_colors=256:reserve_transparent=0:stats_mode=full[p];[s1][p]paletteuse=dither=none:diff_mode=rectangle",
                "-loop",
                "0",
                str(gif_tmp),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        mp4_dst = VID_DIR / f"{spec['name']}.mp4"
        gif_dst = VID_DIR / f"{spec['name']}.gif"
        shutil.copy2(mp4_tmp, mp4_dst)
        shutil.copy2(gif_tmp, gif_dst)
        print(
            f"Enhanced {spec['name']}: MP4={mp4_dst.stat().st_size // 1024} KB, "
            f"GIF={gif_dst.stat().st_size // 1024} KB"
        )


def main() -> None:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("System `ffmpeg` is required.")
    for spec in DEMOS:
        enhance_one(ffmpeg, spec)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"Enhancement failed: {exc}", file=sys.stderr)
        sys.exit(1)
