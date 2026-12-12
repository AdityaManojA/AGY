"""Verify mix2.wav, stems, loudnorm LUFS, and 0.5s crossfade/drop timeline."""
import json
import subprocess
from pathlib import Path
import numpy as np

BC_B = Path(r"D:\Projects\AGY\stickman-engine\films\bc-b")
AUDIO = BC_B / "audio"
SR = 48000


def load_pcm(path: Path, ch: int = 2) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", str(ch), "-ar", str(SR), "-"],
        capture_output=True, check=True,
    ).stdout
    arr = np.frombuffer(raw, np.float32).copy()
    return arr.reshape(-1, ch) if ch > 1 else arr


def rms_db(x: np.ndarray) -> float:
    return float(20.0 * np.log10(np.sqrt(np.mean(x.astype(np.float64) ** 2)) + 1e-12))


# 1. Check file durations and sample counts
for name in ["mix2.wav", "music2.wav", "vo2.wav", "bc2.wav", "phonk2.wav", "sfx2.wav"]:
    p = AUDIO / name
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "stream=sample_rate,channels,duration", "-of", "json", str(p)],
        capture_output=True, check=True, text=True,
    ).stdout
    st = json.loads(out)["streams"][0]
    print(f"{name:10s}: sr={st['sample_rate']}, ch={st['channels']}, dur={float(st['duration']):.4f}s")

# 2. Check integrated LUFS & True Peak of mix2.wav via ffmpeg ebur128
ebur = subprocess.run(
    ["ffmpeg", "-hide_banner", "-nostats", "-i", str(AUDIO / "mix2.wav"), "-af", "ebur128=peak=true", "-f", "null", "-"],
    capture_output=True, text=True, check=True,
).stderr
for line in ebur.splitlines():
    if any(k in line for k in ["I:", "LRA:", "Peak:", "Threshold:"]):
        print("ebur128:", line.strip())

# 3. Verify vo2 == vo * 0.95 and bc2 == 0 after 30.59s
vo_orig = load_pcm(AUDIO / "vo.wav", 1)
vo2 = load_pcm(AUDIO / "vo2.wav", 2)
bc2 = load_pcm(AUDIO / "bc2.wav", 2)
ph2 = load_pcm(AUDIO / "phonk2.wav", 2)
mu2 = load_pcm(AUDIO / "music2.wav", 2)
mx2 = load_pcm(AUDIO / "mix2.wav", 2)

diff_vo = np.max(np.abs(vo2[:len(vo_orig), 0] - vo_orig * 0.95))
bc_after = float(np.max(np.abs(bc2[int(30.595 * SR):])))
ph_before = float(np.max(np.abs(ph2[:int(23.095 * SR)])))
end_tail = float(np.max(np.abs(mx2[int(44.13 * SR):])))
print(f"\nChecks: vo_diff={diff_vo:.6f}, bc_max_after_30.595s={bc_after:.6f}, ph_max_before_23.095s={ph_before:.6f}, end_tail_max={end_tail:.6f}")

# 4. 0.5s timeline across 22.0s .. 44.15s
print("\n=== 0.5s Timeline (22.0s .. 44.0s) ===")
print("  time   |   bc2   |  phonk2 | music2  |   vo2   |  mix2")
for k in range(44, 88):
    t0 = k * 0.5
    t1 = min(44.15, (k + 1) * 0.5)
    i0, i1 = int(t0 * SR), int(t1 * SR)
    print(
        f"  {t0:4.1f}s  | {rms_db(bc2[i0:i1]):6.1f}  | {rms_db(ph2[i0:i1]):6.1f}  | "
        f"{rms_db(mu2[i0:i1]):6.1f}  | {rms_db(vo2[i0:i1]):6.1f}  | {rms_db(mx2[i0:i1]):6.1f}"
    )
