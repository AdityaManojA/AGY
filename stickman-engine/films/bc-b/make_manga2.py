"""Yami manga edit for the ending (re-cut to SLAVA FUNK x ASTA beat length 0.5108 s).
23 beats (11.7484 s, matching cues2.json manga_len=11.750 s) cut from VA1cH_Nhz8s.mp4, 9:16 crops -> manga/manga2.mp4.
Usage: python films/bc-b/make_manga2.py"""
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "manga" / "manga2.mp4"
OUT.parent.mkdir(parents=True, exist_ok=True)

M = "D:/Projects/AGY/research/blackclover/manga/VA1cH_Nhz8s.mp4"
B = 0.5108
# Same 9 source moments and crop x values; final shot extended 3 -> 4 beats (23 beats = 11.7484 s)
# because 22 * 0.5108 = 11.2376 s would run ~0.51 s short of mix2.wav's 11.750 s manga section.
CUTS = [
    (1.6, 2, 893),
    (8.2, 2, 1167),
    (13.1, 2, 996),
    (17.2, 3, 1678),
    (20.1, 2, 1167),
    (21.2, 2, 1167),
    (24.3, 3, 1337),
    (30.0, 3, 1508),
    (37.6, 4, 996),
]  # (source s, beats, crop x in the 3413-wide scale)
assert sum(n for _, n, _ in CUTS) == 23

args = ["ffmpeg", "-v", "error", "-y"]
fc = ""
for i, (s, n, x) in enumerate(CUTS):
    args += ["-ss", str(s), "-t", f"{n * B:.4f}", "-i", M]
    fc += f"[{i}:v]fps=30,scale=-2:1920,crop=1080:1920:{x}:0,setsar=1[v{i}];"
fc += "".join(f"[v{i}]" for i in range(len(CUTS))) + f"concat=n={len(CUTS)}:v=1:a=0,eq=contrast=1.08:saturation=1.1"
subprocess.run(args + ["-filter_complex", fc, "-an", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", str(OUT)], check=True)
print("ok", OUT)
