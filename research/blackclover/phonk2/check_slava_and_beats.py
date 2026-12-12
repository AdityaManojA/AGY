"""Inspect exact onset/beat timing around drop of slava_funk_bc and check for any speech/dialogue."""
import json
from pathlib import Path
import librosa
import numpy as np

OUT_DIR = Path(r"D:\Projects\AGY\research\blackclover\phonk2")
wav = OUT_DIR / "slava_funk_bc_mD0Wp1XH6Xk.wav"
y, sr = librosa.load(str(wav), sr=48000, mono=True)

# 1. Inspect 20.5s .. 22.5s at 20ms steps
hop = int(0.02 * sr)
win = int(0.04 * sr)
rms = librosa.feature.rms(y=y[int(20.5*sr):int(22.5*sr)], frame_length=win, hop_length=hop)[0]
S = np.abs(librosa.stft(y[int(20.5*sr):int(22.5*sr)], n_fft=4096, hop_length=hop))
freqs = librosa.fft_frequencies(sr=sr, n_fft=4096)
sub = np.sqrt(np.mean(S[freqs <= 120.0, :] ** 2, axis=0))[:len(rms)]

print("=== Fine 20ms profile 20.5s - 22.5s ===")
for k in range(len(rms)):
    t = 20.5 + k * 0.02
    rdb = 20 * np.log10(rms[k] + 1e-9)
    sdb = 20 * np.log10(sub[k] + 1e-9)
    print(f"  {t:6.2f}s: rms={rdb:5.1f}dB  sub120={sdb:5.1f}dB")

# 2. Check onset times around 20.5 - 22.5s
onsets = librosa.onset.onset_detect(y=y, sr=sr, units="time", backtrack=True)
print("\n=== Onsets 13s - 28s ===")
print([round(float(o), 3) for o in onsets if 13.0 <= o <= 28.0])

# 3. Check beat intervals of slava_funk_bc from 21s to 36s
y22, sr22 = librosa.load(str(wav), sr=22050, mono=True, offset=20.5, duration=16.0)
tempo, beats = librosa.beat.beat_track(y=y22, sr=sr22, units="time")
beats_abs = beats + 20.5
diffs = np.diff(beats_abs)
print(f"\n=== Drop-region beat_track (20.5-36.5s) ===")
print(f"tempo={float(np.atleast_1d(tempo)[0]):.2f} bpm, median_diff={np.median(diffs):.4f}s")
print("beats:", [round(float(b), 4) for b in beats_abs])
