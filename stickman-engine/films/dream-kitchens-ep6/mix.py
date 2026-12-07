"""Mix VO lines and synth SFX from cues.json into audio/mix.wav (48 kHz stereo, -14 LUFS via ffmpeg)."""
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
SR = 48000
cues = json.loads((HERE / "cues.json").read_text(encoding="utf8"))
N = int(cues["duration"] * SR)
rng = np.random.default_rng(20261207)

def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)

def ding():
    n = int(0.6 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1318.5 * t) + 0.5 * np.sin(2 * np.pi * 1975.5 * t) + 0.2 * np.sin(2 * np.pi * 2637 * t)) * env(n, 0.003, 0.16) * 0.22

def pop():
    n = int(0.12 * SR); t = np.arange(n) / SR
    f = 900 * np.exp(-t * 30) + 220
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.035) * 0.45

def noise_band(n, lo, hi):
    x = np.fft.rfft(rng.standard_normal(n)); fr = np.fft.rfftfreq(n, 1 / SR)
    x[(fr < lo) | (fr > hi)] = 0
    y = np.fft.irfft(x, n); return y / (np.abs(y).max() + 1e-9)

def whoosh():
    n = int(0.6 * SR); t = np.linspace(0, 1, n)
    return noise_band(n, 300, 3000) * np.sin(np.pi * t) ** 2 * 0.3

def slide():
    n = int(0.45 * SR); t = np.linspace(0, 1, n)
    return noise_band(n, 150, 1200) * np.sin(np.pi * t) * 0.18

SFX = {"ding": ding, "pop": pop, "whoosh": whoosh, "slide": slide}
sfx = np.zeros(N)
events = [(L["t"], L["sfx"]) for L in cues["labels"] if L.get("sfx")] + [tuple(e) for e in cues["sfx"]]
for t, kind in events:
    s = SFX[kind](); i = int(t * SR); sfx[i:i + len(s)] += s[: N - i]

def read_wav(p):
    with wave.open(str(p)) as w:
        assert w.getframerate() == SR and w.getsampwidth() == 2, p
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        return a.reshape(-1, w.getnchannels()).mean(1)

vo = np.zeros(N)
for t, name in cues["vo"]:
    a = read_wav(HERE / "audio" / "vo" / f"{name}.wav"); i = int(t * SR)
    vo[i:i + len(a)] += a[: N - i]
assert np.abs(vo).max() > 0.05, "voice track is silent"

vo /= np.abs(vo).max()
mix = vo * 0.8 + sfx * 0.5  # SFX sit well under the voice
raw = HERE / "audio" / "raw_mix.wav"
with wave.open(str(raw), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    st = np.repeat(np.clip(mix, -1, 1)[:, None], 2, 1)
    w.writeframes((st * 32767).astype(np.int16).tobytes())
out = HERE / "audio" / "mix.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), "-c:a", "pcm_s16le", str(out)], check=True)
raw.unlink()
print(f"mix.wav: {len(events)} sfx, {len(cues['vo'])} vo lines")
