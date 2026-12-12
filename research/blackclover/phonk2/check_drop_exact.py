"""Print 10ms RMS and peak around 20.9s..21.6s of slava_funk_bc."""
from pathlib import Path
import librosa
import numpy as np

y, sr = librosa.load(r"D:\Projects\AGY\research\blackclover\phonk2\slava_funk_bc_mD0Wp1XH6Xk.wav", sr=48000, mono=True)
for ms in range(20900, 21600, 10):
    t = ms / 1000.0
    seg = y[int(t * sr):int((t + 0.01) * sr)]
    pk = float(np.max(np.abs(seg)))
    rms = float(np.sqrt(np.mean(seg ** 2)))
    bar = "#" * int(pk * 40)
    print(f"  {t:6.3f}s: pk={pk:.3f} rms={rms:.3f} {bar}")
