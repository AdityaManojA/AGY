"""Check if slava_funk_bc has any Asta voice/speech, and inspect exact kick peaks 19s..26s."""
from pathlib import Path
import numpy as np
import librosa
from faster_whisper import WhisperModel

wav = Path(r"D:\Projects\AGY\research\blackclover\phonk2\slava_funk_bc_mD0Wp1XH6Xk.wav")

# 1. Whisper check across 0..45s
model = WhisperModel("base", device="cpu", compute_type="int8")
segs, info = model.transcribe(str(wav), language="en")
print("=== Whisper check (all segments) ===")
for s in segs:
    if s.start < 50.0:
        print(f"  [{s.start:5.2f} - {s.end:5.2f}] nsp={s.no_speech_prob:.2f}: {s.text.strip()}")

# 2. Check instantaneous low-pass (<120Hz) waveform peaks around 20.5..24.5s
y, sr = librosa.load(str(wav), sr=48000, mono=True)
from scipy.signal import butter, sosfilt
low = sosfilt(butter(4, 120.0, "low", fs=sr, output="sos"), y)
print("\n=== Sub-120Hz peak amplitude per 0.1s from 20.0 to 24.5s ===")
for k in range(200, 245):
    t = k / 10.0
    seg = low[int(t*sr):int((t+0.1)*sr)]
    pk = float(np.max(np.abs(seg)))
    bar = "#" * int(pk * 40)
    print(f"  {t:4.1f}s: {pk:.3f} {bar}")
