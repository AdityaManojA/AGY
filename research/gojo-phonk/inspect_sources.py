import json
import subprocess
from pathlib import Path
import librosa
import numpy as np

DIR = Path(r"D:\Projects\AGY\research\gojo-phonk")
SHEETS = DIR / "sheets"
SHEETS.mkdir(exist_ok=True)


def inspect_phonk_detail():
    data = json.loads((DIR / "phonk.json").read_text(encoding="utf-8"))
    k = data["tracks"][0]
    print(f"Track 0: {k['id']} | bpm={k['effective_bpm']} | beat={k['beat_interval']}")
    print("Beat stats 40s - 80s:")
    for b in k["beat_stats"]:
        if 40.0 <= b["t"] <= 80.0:
            bar = "#" * int(b["bass"] * 40)
            print(f"  beat {b['beat']:3d} @ {b['t']:7.4f}s | rms={b['rms']:.4f} bass={b['bass']:.4f} peak={b['peak']:.4f} | {bar}")

    # Find exact onset sample near 48.64s and 59.51s
    y, sr = librosa.load(str(DIR / f"{k['id']}.wav"), sr=48000, mono=True)
    for center in [48.65, 59.51]:
        s0 = int((center - 0.8) * sr)
        s1 = int((center + 0.8) * sr)
        seg = np.abs(y[s0:s1])
        # 10ms RMS
        hop = int(0.01 * sr)
        rms10 = np.array([np.sqrt(np.mean(y[s0 + j:s0 + j + hop] ** 2)) for j in range(0, len(seg) - hop, hop)])
        idx = int(np.argmax(np.diff(rms10)))
        t_onset = (s0 + idx * hop) / sr
        print(f"  Max 10ms RMS jump near {center}s -> {t_onset:.4f}s (rms {rms10[idx]:.4f} -> {rms10[idx+1]:.4f})")


def make_contact_sheets():
    # 11 sheets covering 0..318s, 30s per sheet (1 fps, 6x5 tiles)
    for idx in range(11):
        t0 = idx * 30
        out = SHEETS / f"sheet_{idx:02d}_{t0:03d}s.jpg"
        cmd = [
            "ffmpeg", "-v", "error", "-y",
            "-ss", str(t0), "-t", "30",
            "-i", str(DIR / "source.mp4"),
            "-vf", "fps=1,scale=320:180,tile=6x5",
            "-frames:v", "1", "-q:v", "3",
            str(out),
        ]
        subprocess.run(cmd, check=True)
    print("Generated", len(list(SHEETS.glob("sheet_*.jpg"))), "contact sheets")


if __name__ == "__main__":
    inspect_phonk_detail()
    make_contact_sheets()
