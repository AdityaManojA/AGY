"""FLOOR 13 (rb-floor13), Style C: voiced dialogue per character, synth elevator drone bed, ding / clunk / boom / doors SFX
-> audio/mix.wav + cues.json (shots with start/end, lines with speaker and text, sfx times).
Run: uv run -q --with edge-tts --with numpy --with scipy python -I films/rb-floor13/make_audio.py"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent
A = HERE / "audio"; (A / "vo").mkdir(parents=True, exist_ok=True)
SR = 48000
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
VOICES = {  # voice, rate, pitch
    "ME": ("en-US-AndrewNeural", "-4%", "-2Hz"),
    "KID": ("en-US-AnaNeural", "+0%", "+0Hz"),
    "GRANDMA": ("en-GB-SoniaNeural", "-14%", "-10Hz"),
    "DESK": ("en-US-ChristopherNeural", "-6%", "+0Hz"),
}
END_CARD = 3.2

# (shot, kind, a, b, sfx-on-shot-start): line = (speaker, text); beat = (seconds, None)
SHOTS = [
    (1, "line", "KID", "Why does your elevator have a thirteen?", None),
    (2, "line", "ME", "It doesn't.", None),
    (3, "line", "KID", "Then why is it lit up?", None),
    (4, "line", "ME", "Front desk, the panel's acting up again.", "click"),
    (5, "line", "DESK", "Which car are you in?", None),
    (6, "line", "ME", "Car two.", None),
    (7, "line", "DESK", "We only have one car.", None),
    (8, "line", "ME", "We're going up.", "clunk"),
    (9, "line", "GRANDMA", "Eleven. Twelve.", None),
    (10, "line", "KID", "Grandma, we wanted the lobby.", None),
    (11, "line", "GRANDMA", "Thirteen.", "ding"),
    (12, "line", "KID", "Mister. Look at the mirror.", None),
    (13, "beat", 3.0, None, "boom"),
    (14, "line", "ME", "There's only three of us.", None),
    (15, "line", "KID", "Then who's holding the door button?", None),
    (16, "beat", 2.6, None, "doors"),
    (17, "line", "GRANDMA", "This is my floor. I've been riding for forty years.", None),
    (18, "line", "KID", "Don't let her get off.", None),
    (19, "beat", 2.2, None, None),
    (20, "line", "ME", "What do I do?", None),
]
PAD_IN, PAD_OUT = 0.45, 0.75  # picture holds around each line


def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]
    return a[idx[0]:idx[-1] + 1] if len(idx) else a


phone = butter(4, [350, 3200], "bandpass", fs=SR, output="sos")
t, shots, lines, parts, sfx_at = 0.0, [], [], [], []
for sid, kind, a_, b_, fx in SHOTS:
    s0 = t
    if fx: sfx_at.append((fx, round(s0 + 0.05, 3)))
    if kind == "beat":
        t += a_
    else:
        voice, rate, pitch = VOICES[a_]
        mp3 = A / "vo" / f"shot_{sid:02d}.mp3"
        if not mp3.exists():
            subprocess.run([sys.executable, str(VOICE_PY), voice, rate, pitch, str(mp3), b_], check=True)
        a = trim(load(mp3))
        if a_ == "DESK": a = sosfilt(phone, a).astype(np.float32)
        a = a / np.abs(a).max() * 0.85
        ls = s0 + PAD_IN
        parts.append((ls, a))
        lines.append({"shot": sid, "speaker": a_, "text": b_, "s": round(ls, 3), "e": round(ls + len(a) / SR, 3)})
        t = ls + len(a) / SR + PAD_OUT
    shots.append({"id": sid, "s": round(s0, 3), "e": round(t, 3)})
end_card = round(t, 3)
shots.append({"id": 21, "s": end_card, "e": round(end_card + END_CARD, 3)})
dur = round(end_card + END_CARD, 2)
N = int(dur * SR)
tt = np.arange(N) / SR
rng = np.random.default_rng(13)

vo = np.zeros(N, np.float32)
for s, a in parts:
    i = int(s * SR); vo[i:i + len(a)] += a[:N - i]

# Bed: low detuned drone + filtered air + motor hum that rises while the car climbs (shot 8 to 11).
up0 = next(x["s"] for x in shots if x["id"] == 8); up1 = next(x["e"] for x in shots if x["id"] == 11)
lfo = 0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * tt)
drone = (np.sin(2 * np.pi * 55 * tt) + 0.7 * np.sin(2 * np.pi * 55.4 * tt) + 0.4 * np.sin(2 * np.pi * 82.4 * tt) + 0.25 * np.sin(2 * np.pi * 110.3 * tt)) * lfo
air = sosfilt(butter(2, [200, 900], "bandpass", fs=SR, output="sos"), rng.standard_normal(N))
climb = np.clip((tt - up0) / 0.6, 0, 1) * np.clip((up1 - tt) / 0.6, 0, 1)
motor = (np.sin(2 * np.pi * (70 + 25 * np.clip((tt - up0) / (up1 - up0), 0, 1)) * tt) + 0.3 * sosfilt(butter(2, 300, "low", fs=SR, output="sos"), rng.standard_normal(N))) * climb
bed = 0.10 * drone + 0.05 * air / np.abs(air).max() + 0.12 * motor
bed[:int(0.8 * SR)] *= np.linspace(0, 1, int(0.8 * SR))
w_ = int(0.25 * SR)
cs = np.concatenate([[0], np.cumsum(np.abs(vo))])
env = (cs[np.clip(np.arange(N) + w_ // 2, 0, N)] - cs[np.clip(np.arange(N) - w_ // 2, 0, N)]) / w_
bed *= 1 - 0.45 * np.clip(env / (np.percentile(env[env > 1e-4], 60) + 1e-9), 0, 1)

# SFX, all synthesized.
def tone(dur_, f):
    x = np.arange(int(dur_ * SR)) / SR
    return f(x)
FX = {
    "ding": tone(2.2, lambda x: (np.sin(2 * np.pi * 1318.5 * x) + 0.5 * np.sin(2 * np.pi * 2637 * x) + 0.3 * np.sin(2 * np.pi * 3955 * x)) * np.exp(-x / 0.6)),
    "click": tone(0.08, lambda x: rng.standard_normal(len(x)) * np.exp(-x / 0.01)),
    "clunk": tone(0.6, lambda x: (np.sin(2 * np.pi * (90 - 60 * x) * x) + 0.5 * rng.standard_normal(len(x)) * np.exp(-x / 0.03)) * np.exp(-x / 0.15)),
    "boom": tone(3.0, lambda x: np.sin(2 * np.pi * (48 - 8 * x) * x) * np.exp(-x / 0.9) * np.clip(x / 0.02, 0, 1)),
    "doors": tone(1.6, lambda x: sosfilt(butter(2, [300, 2500], "bandpass", fs=SR, output="sos"), rng.standard_normal(len(x))) * np.sin(np.pi * x / 1.6) ** 2),
}
GAIN = {"ding": 0.55, "click": 0.5, "clunk": 0.9, "boom": 1.0, "doors": 0.5}
sfx = np.zeros(N, np.float32)
for name, at in sfx_at:
    f = FX[name] / np.abs(FX[name]).max(); i = int(at * SR); n = min(N - i, len(f))
    sfx[i:i + n] += GAIN[name] * f[:n]
flicker = next(x["s"] for x in shots if x["id"] == 7) + 0.9  # lights flicker on "one car"
sfx_at.append(("flicker", round(flicker, 3)))

mix = vo * 0.95 + bed + sfx
mix /= max(1.0, float(np.abs(mix).max()) / 0.95)
raw = A / "mix_raw.f32"; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw),
                "-af", "loudnorm=I=-14:TP=-1.5", "-ar", str(SR), "-ac", "2", str(A / "mix.wav")], check=True)
raw.unlink()

cues = {"duration": dur, "shots": shots, "lines": lines, "sfx": [{"name": n, "t": x} for n, x in sfx_at], "end_card": end_card}
(HERE / "cues.json").write_text(json.dumps(cues, indent=1))
assert 50 <= dur <= 90, f"duration {dur}"
assert len(shots) == 21 and all(x["e"] > x["s"] for x in shots)
print("duration", dur, "end_card", end_card)
for x in shots: print(x["id"], x["s"], x["e"])
