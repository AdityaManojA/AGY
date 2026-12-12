"""Build the HUSS chant from the reference reel itself ("In this town, everybody is out partying, except me", Instagram Df1kubCJ-o0).
The user picked the reference's own huss by ear (first clip of huss_ab.mp3), so we cut it from that reel's vocal stem:
normal = the 6-huss moment at 12.9 s, finale = the 10-huss moment at 70.42 s. No synthesis.
Writes audio/chant3_B.wav and audio/chant5_B.wav (names kept so make_audio.py is unchanged)."""
import subprocess
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent; A = HERE / "audio"; SR = 48000
STEM = r"D:\Projects\AGY\Inbounds\rea\town-reel\out\stems\vocals.wav"

def cut(start, dur):
    a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-ss", str(start), "-t", str(dur), "-i", STEM, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                                     capture_output=True, check=True).stdout, np.float32).copy()
    f = int(0.03 * SR); a[:int(0.003 * SR)] *= np.linspace(0, 1, int(0.003 * SR)); a[-f:] *= np.linspace(1, 0, f)
    return a / np.abs(a).max() * 0.89  # peak -1 dBFS

def save(a, p):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", str(p)], input=a.astype(np.float32).tobytes(), check=True)

A.mkdir(exist_ok=True)
c3, c5 = cut(12.87, 1.62), cut(70.39, 2.405)  # 30 ms before the first huss; ends before the narrator resumes
save(c3, A / "chant3_B.wav"); save(c5, A / "chant5_B.wav")
assert abs(len(c3) / SR - 1.62) < 0.01 and abs(len(c5) / SR - 2.405) < 0.01
print("normal", round(len(c3) / SR, 3), "s | finale", round(len(c5) / SR, 3), "s, cut from the reference")
