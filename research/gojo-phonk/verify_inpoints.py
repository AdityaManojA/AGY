import json
import subprocess
from pathlib import Path

DIR = Path(r"D:\Projects\AGY\research\gojo-phonk")
SRC = DIR / "source.mp4"
FRAMES = DIR / "candidates"
FRAMES.mkdir(exist_ok=True)

# Print 0..45s beat stats of KwnsLKeX-K8 to confirm full song structure
data = json.loads((DIR / "phonk.json").read_text(encoding="utf-8"))
k = data["tracks"][0]
print("=== KwnsLKeX-K8 beats 0s - 45s ===")
for b in k["beat_stats"]:
    if b["t"] < 45.0:
        bar = "#" * int(b["bass"] * 40)
        print(f"  beat {b['beat']:3d} @ {b['t']:7.4f}s | rms={b['rms']:.4f} bass={b['bass']:.4f} | {bar}")

# Detect scene cuts in key ranges of source.mp4 using ffmpeg scdet
RANGES = [
    ("00_032", 0, 32),
    ("087_112", 87, 25),
    ("122_150", 122, 28),
    ("290_303", 290, 13),
]

for name, t0, dur in RANGES:
    cmd = [
        "ffmpeg", "-hide_banner", "-ss", str(t0), "-t", str(dur), "-i", str(SRC),
        "-vf", "scdet=threshold=12", "-f", "null", "-"
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    cuts = []
    for line in res.stderr.splitlines():
        if "lavfi.scd.time:" in line:
            parts = line.split("lavfi.scd.time:")
            rel_t = float(parts[1].strip().split()[0])
            cuts.append(round(t0 + rel_t, 3))
    print(f"Scene cuts in {name}: {cuts}")

# Extract full-res frames at key candidate timestamps to visually verify zero watermark/text
CHECKS = [
    ("eyes_collar", 0.5),
    ("heaven_earth_float", 3.5),
    ("domain_cosmic", 6.5),
    ("eyes_glasses", 10.5),
    ("purple_snap", 14.5),
    ("eyes_glow_hand", 16.5),
    ("domain_blackhole", 18.5),
    ("heaven_earth_halo", 29.5),
    ("eyes_red_blue", 88.0),
    ("domain_dark", 91.0),
    ("eyes_shinjuku", 100.0),
    ("purple_charge", 106.5),
    ("unlimited_hollow_arm", 124.0),
    ("split_eyes", 133.5),
    ("domain_grid", 136.5),
    ("purple_fire", 139.0),
    ("eyes_profile", 147.0),
    ("bw_heaven_earth", 293.0),
    ("bw_purple_fingers", 298.5),
]
for label, ts in CHECKS:
    out = FRAMES / f"{label}_{ts:.2f}.jpg"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-ss", str(ts), "-i", str(SRC), "-frames:v", "1", "-q:v", "2", str(out)],
        check=True,
    )
print("Saved", len(CHECKS), "full-res candidate frames to", FRAMES)
