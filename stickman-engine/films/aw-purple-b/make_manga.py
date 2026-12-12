"""Gojo manga edit for the ending: 22 beats of KwnsLKeX-K8 phonk cut from source.mp4, 9:16 crops -> manga/manga.mp4 + manga/end.png.
Same structure as films/bc-toilet/make_manga.py. Usage: python make_manga.py"""
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
OUT_DIR = HERE / "manga"
OUT_DIR.mkdir(parents=True, exist_ok=True)

M = r"D:\Projects\AGY\research\gojo-phonk\source.mp4"
B = 0.6037
CUTS = [
    (0.00, 2, 1167),    # Glowing Six Eyes over collar
    (9.50, 2, 1060),    # Looking back over round shades
    (5.95, 2, 1180),    # Cosmic Domain Expansion hand sign
    (87.50, 2, 1100),   # Dark red/blue Six Eyes
    (98.60, 2, 1860),   # Shinjuku Six Eyes smirk
    (105.50, 2, 1240),  # Hollow Purple lightning charge
    (123.00, 3, 1180),  # Unlimited Hollow Purple arm raised
    (139.20, 2, 1360),  # Hollow Purple electric surge
    (292.20, 2, 1260),  # B&W manga "Throughout heaven and earth" grin
    (297.45, 3, 620),   # B&W manga Hollow Purple finger-snap climax
]  # (source s, beats, crop x in the 3414-wide scale)
assert 9 <= len(CUTS) <= 10
assert sum(n for _, n, _ in CUTS) == 22

args = ["ffmpeg", "-v", "error", "-y"]
fc = ""
for i, (s, n, x) in enumerate(CUTS):
    args += ["-ss", str(s), "-t", f"{n * B:.4f}", "-i", M]
    fc += f"[{i}:v]fps=30,scale=-2:1920,crop=1080:1920:{x}:0,setsar=1[v{i}];"
fc += "".join(f"[v{i}]" for i in range(len(CUTS))) + f"concat=n={len(CUTS)}:v=1:a=0,eq=contrast=1.08:saturation=1.1"
subprocess.run(
    args + ["-filter_complex", fc, "-an", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", str(OUT_DIR / "manga.mp4")],
    check=True,
)

# 1080x1920 black end card with "THE END" in yellow #F8F30C matching bc-toilet/manga/end.png
end_img = Image.new("RGB", (1080, 1920), (0, 0, 0))
draw = ImageDraw.Draw(end_img)
font = ImageFont.truetype(r"C:\Windows\Fonts\arialbd.ttf", 150)
draw.text((540, 944), "THE END", fill=(248, 243, 12), font=font, anchor="mm")
end_img.save(OUT_DIR / "end.png")
print("ok:", OUT_DIR / "manga.mp4", OUT_DIR / "end.png")
