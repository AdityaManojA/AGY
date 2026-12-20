"""THE FOURTH SCARECROW (s3-scarecrow): voiced dialogue, evening-field bed (wind, crickets, low drone), hum / boom / rustle / creak SFX
-> audio/mix.wav + cues.json (shots with start/end, lines with speaker and text, sfx times).
Run: uv run -q --with edge-tts --with numpy --with scipy python -I films/s3-scarecrow/make_audio.py"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent
A = HERE / "audio"; (A / "vo").mkdir(parents=True, exist_ok=True)
SR = 48000
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
VOICES = {  # voice, rate, pitch
    "ME": ("en-US-AnaNeural", "+2%", "-18Hz"),
    "JUNE": ("en-US-AnaNeural", "+0%", "+6Hz"),
    "GRANDPA": ("en-US-RogerNeural", "-14%", "-8Hz"),
    "GRANDPA_IN": ("en-US-RogerNeural", "-6%", "-12Hz"),
}
END_CARD = 3.4

# (shot, kind, speaker|seconds, text, sfx-on-shot-start)
SHOTS = [
    (1, "line", "GRANDPA", "Before the sun goes... count the scarecrows. There's always three.", None),
    (2, "line", "ME", "Why do we count them?", None),
    (3, "line", "GRANDPA", "So you know they're still... where I put them.", None),
    (4, "line", "ME", "One.", "lens"),
    (5, "line", "ME", "Two.", None),
    (6, "line", "ME", "Three.", None),
    (7, "line", "JUNE", "There's... four.", None),
    (8, "beat", 2.6, None, "hum"),
    (9, "line", "ME", "Grandpa? Grandpa, there's four!", "creak"),
    (10, "line", "JUNE", "It wasn't there at lunch... it wasn't there!", None),
    (11, "beat", 2.4, None, "boom"),
    (12, "line", "ME", "Don't look away from it. Don't look away.", None),
    (13, "line", "JUNE", "I blinked... I'm sorry, I blinked!", None),
    (14, "beat", 2.4, None, "rustle"),
    (15, "line", "GRANDPA_IN", "Kids? Come inside. Quick! Lock the door!", "door"),
    (16, "line", "JUNE", "But... Grandpa's in the field.", None),
    (17, "line", "ME", "Then who's in the house?", "boom"),
]
PAD_IN, PAD_OUT = 0.45, 0.75


def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]
    return a[idx[0]:idx[-1] + 1] if len(idx) else a


muffle = butter(4, 1400, "low", fs=SR, output="sos")  # voice through the house wall
t, shots, lines, parts, sfx_at = 0.0, [], [], [], []
for sid, kind, a_, b_, fx in SHOTS:
    s0 = t
    if fx: sfx_at.append((fx, round(s0 + 0.05, 3)))
    if kind == "beat":
        t += a_
    else:
        acted = A / "vo2" / f"shot_{sid:02d}.wav"  # make_voices.py (Chatterbox); edge-tts is only the fallback
        if acted.exists():
            mp3 = acted
        else:
            voice, rate, pitch = VOICES[a_]
            mp3 = A / "vo" / f"shot_{sid:02d}.mp3"
            if not mp3.exists():
                subprocess.run([sys.executable, str(VOICE_PY), voice, rate, pitch, str(mp3), b_], check=True)
        a = trim(load(mp3))
        if a_ == "GRANDPA_IN": a = sosfilt(muffle, a).astype(np.float32)
        a = a / np.abs(a).max() * (0.7 if a_ == "GRANDPA_IN" else 0.85)
        ls = s0 + PAD_IN
        parts.append((ls, a))
        spk = "GRANDPA" if a_ == "GRANDPA_IN" else a_
        lines.append({"shot": sid, "speaker": spk, "text": b_, "s": round(ls, 3), "e": round(ls + len(a) / SR, 3)})
        t = ls + len(a) / SR + PAD_OUT
    shots.append({"id": sid, "s": round(s0, 3), "e": round(t, 3)})
end_card = round(t, 3)
shots.append({"id": 18, "s": end_card, "e": round(end_card + END_CARD, 3)})
dur = round(end_card + END_CARD, 2)
N = int(dur * SR)
tt = np.arange(N) / SR
rng = np.random.default_rng(4)

vo = np.zeros(N, np.float32)
for s, a in parts:
    i = int(s * SR); vo[i:i + len(a)] += a[:N - i]

# Bed: gusting wind through dry corn, crickets, and a low drone that swells from the fourth's first sighting (shot 8).
gust = 0.55 + 0.45 * np.sin(2 * np.pi * 0.11 * tt) * np.sin(2 * np.pi * 0.037 * tt + 1)
wind = sosfilt(butter(2, [250, 2500], "bandpass", fs=SR, output="sos"), rng.standard_normal(N)) * gust
chirp = (np.sin(2 * np.pi * 4300 * tt) * (np.sin(2 * np.pi * 28 * tt) > 0.3) * (np.sin(2 * np.pi * 0.9 * tt) > 0.2)).astype(np.float32)
dark0 = next(x["s"] for x in shots if x["id"] == 8)
dread = np.clip((tt - dark0) / 4.0, 0, 1)
drone = (np.sin(2 * np.pi * 49 * tt) + 0.7 * np.sin(2 * np.pi * 49.5 * tt) + 0.3 * np.sin(2 * np.pi * 73.4 * tt)) * dread
bed = 0.06 * wind / np.abs(wind).max() + 0.012 * chirp * (1 - 0.7 * dread) + 0.11 * drone
bed[:int(0.8 * SR)] *= np.linspace(0, 1, int(0.8 * SR))
w_ = int(0.25 * SR)
cs = np.concatenate([[0], np.cumsum(np.abs(vo))])
env = (cs[np.clip(np.arange(N) + w_ // 2, 0, N)] - cs[np.clip(np.arange(N) - w_ // 2, 0, N)]) / w_
bed *= 1 - 0.45 * np.clip(env / (np.percentile(env[env > 1e-4], 60) + 1e-9), 0, 1)


def tone(dur_, f):
    x = np.arange(int(dur_ * SR)) / SR
    return f(x)


bp = lambda lo, hi, x: sosfilt(butter(2, [lo, hi], "bandpass", fs=SR, output="sos"), x)
FX = {
    "lens": tone(0.12, lambda x: rng.standard_normal(len(x)) * np.exp(-x / 0.015)),
    "hum": tone(2.6, lambda x: (np.sin(2 * np.pi * 110 * x) + 0.5 * np.sin(2 * np.pi * 116.5 * x)) * np.sin(np.pi * x / 2.6) ** 2),
    "creak": tone(1.2, lambda x: bp(300, 1200, rng.standard_normal(len(x))) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * x)) * np.sin(np.pi * x / 1.2)),
    "boom": tone(3.0, lambda x: np.sin(2 * np.pi * (48 - 8 * x) * x) * np.exp(-x / 0.9) * np.clip(x / 0.02, 0, 1)),
    "rustle": tone(2.2, lambda x: bp(1500, 7000, rng.standard_normal(len(x))) * (0.4 + 0.6 * (np.sin(2 * np.pi * 9 * x) > 0)) * np.sin(np.pi * x / 2.2) ** 2),
    "door": tone(1.0, lambda x: bp(200, 900, rng.standard_normal(len(x))) * (0.5 + 0.5 * np.sin(2 * np.pi * (6 + 10 * x) * x)) * np.exp(-x / 0.5)),
}
GAIN = {"lens": 0.3, "hum": 0.5, "creak": 0.45, "boom": 1.0, "rustle": 0.55, "door": 0.5}
sfx = np.zeros(N, np.float32)
for name, at in sfx_at:
    f = FX[name] / np.abs(FX[name]).max(); i = int(at * SR); n = min(N - i, len(f))
    sfx[i:i + n] += GAIN[name] * f[:n]

mix = vo * 0.95 + bed + sfx
mix /= max(1.0, float(np.abs(mix).max()) / 0.95)
raw = A / "mix_raw.f32"; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw),
                "-af", "loudnorm=I=-14:TP=-1.5", "-ar", str(SR), "-ac", "2", str(A / "mix.wav")], check=True)
raw.unlink()

cues = {"duration": dur, "shots": shots, "lines": lines, "sfx": [{"name": n, "t": x} for n, x in sfx_at], "end_card": end_card}
(HERE / "cues.json").write_text(json.dumps(cues, indent=1))
assert 40 <= dur <= 80, f"duration {dur}"
assert len(shots) == 18 and all(x["e"] > x["s"] for x in shots)
print("duration", dur, "end_card", end_card)
for x in shots: print(x["id"], x["s"], x["e"])
