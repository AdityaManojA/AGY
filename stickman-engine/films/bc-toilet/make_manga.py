"""Yami manga edit for the ending: 22 beats of the SHAKISOFF phonk cut from the Yami manga animation (Twixtor), 9:16 crops -> manga.mp4.
Same structure as films/aw-wheel (Mahoraga ending). Usage: python -I make_manga.py"""
import subprocess
M = "D:/Projects/AGY/research/blackclover/manga/VA1cH_Nhz8s.mp4"; B = 0.5341
CUTS = [(1.6, 2, 893), (8.2, 2, 1167), (13.1, 2, 996), (17.2, 3, 1678), (20.1, 2, 1167),
        (21.2, 2, 1167), (24.3, 3, 1337), (30.0, 3, 1508), (37.6, 3, 996)]  # (source s, beats, crop x in the 3413-wide scale)
assert sum(n for _, n, _ in CUTS) == 22
args = ["ffmpeg", "-v", "error", "-y"]; fc = ""
for i, (s, n, x) in enumerate(CUTS):
    args += ["-ss", str(s), "-t", f"{n * B:.4f}", "-i", M]
    fc += f"[{i}:v]fps=30,scale=-2:1920,crop=1080:1920:{x}:0,setsar=1[v{i}];"
fc += "".join(f"[v{i}]" for i in range(len(CUTS))) + f"concat=n={len(CUTS)}:v=1:a=0,eq=contrast=1.08:saturation=1.1"
subprocess.run(args + ["-filter_complex", fc, "-an", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "manga/manga.mp4"], check=True)
print("ok")
