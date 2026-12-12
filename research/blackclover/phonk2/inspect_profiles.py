"""Inspect 1s RMS & bass energy profiles and onset around candidate drops in phonk2.json."""
import json
from pathlib import Path
import librosa
import numpy as np

OUT_DIR = Path(r"D:\Projects\AGY\research\blackclover\phonk2")
data = json.loads((OUT_DIR / "phonk2.json").read_text(encoding="utf-8"))

for tr in data["tracks"]:
    print(f"\n=== {tr['label']} ({tr['id']}) | bpm={tr['bpm']} (beat={tr['beat_period']}s) | drop={tr['drop_time']}s ===")
    for p in tr["profile_1s"][:35]:
        t = p["t"]
        bar_r = "#" * max(0, int((p["rms_db"] + 30) / 1.5))
        bar_b = "=" * max(0, int((p["bass_db"] + 40) / 1.5))
        print(f"  {t:2d}s: rms={p['rms_db']:5.1f}dB {bar_r:<20} | bass={p['bass_db']:5.1f}dB {bar_b}")

    # Fine 50ms bass & RMS inspection around drop_time - 2s to drop_time + 2s
    y, sr = librosa.load(tr["wav_path"], sr=22050, mono=True)
    d = tr["drop_time"]
    t0 = max(0.0, d - 2.0)
    t1 = min(tr["duration"], d + 2.0)
    seg = y[int(t0 * sr):int(t1 * sr)]
    hop = int(0.05 * sr)
    S = np.abs(librosa.stft(seg, n_fft=2048, hop_length=hop))
    freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
    bass = np.sqrt(np.mean(S[freqs <= 150.0, :] ** 2, axis=0))
    rms = librosa.feature.rms(y=seg, frame_length=int(0.1 * sr), hop_length=hop)[0][:len(bass)]
    print(f"  Fine 100ms steps around drop ({d:.3f}s):")
    for k in range(0, len(bass), 2):
        tk = t0 + k * 0.05
        rdb = 20 * np.log10(rms[k] + 1e-9)
        bdb = 20 * np.log10(bass[k] + 1e-9)
        mark = " <--- DROP" if abs(tk - d) < 0.06 else ""
        print(f"    {tk:6.2f}s: rms={rdb:5.1f}dB, bass={bdb:5.1f}dB{mark}")
