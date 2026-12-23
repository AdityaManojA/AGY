"""THE FOURTH SCARECROW Part 3 (s3-scarecrow-p3): acted dialogue (audio/vo from make_voices.py), kitchen bed (room tone, clock,
wind outside, swelling drone), deadbolt / door creak / footsteps above / slam / boom SFX -> audio/mix.wav + cues.json.
Run: uv run -q --with numpy --with scipy python -I films/s3-scarecrow-p3/make_audio.py"""
import json, subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent
A = HERE / "audio"
SR = 48000
END_CARD = 3.6

# (shot, kind, speaker|seconds, caption, sfx at shot start)
SHOTS = [
    (1, "line", "ME", "He's full of straw. June, get to the door!", None),
    (2, "line", "GRANDPA_IN", "Don't let him in. He knocked four times.", None),
    (3, "line", "JUNE", "But he's cold... he's our Grandpa!", None),
    (4, "beat", 1.7, None, "bolt"),
    (5, "beat", 3.4, None, "creak"),
    (6, "line", "GRANDPA_OUT", "There you are. Such good kids.", None),
    (7, "line", "JUNE", "He's gone. It's only straw.", None),
    (8, "line", "GRANDPA_OUT", "Now then. Is everybody home?", None),
    (9, "beat", 3.4, None, "steps"),
    (10, "line", "GRANDMA", "Kids? Who's down there with you?", None),
    (11, "line", "JUNE", "It's okay, Grandma. It's only Grandpa.", None),
    (12, "line", "GRANDMA", "That's not funny, June. Grandpa's up here with me.", "swell"),
    (13, "beat", 2.2, None, "slam"),
    (14, "line", "ME", "Then who did we let in?", "boom"),
]
PAD_IN, PAD_OUT = 0.45, 0.8


def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]
    return a[idx[0]:idx[-1] + 1] if len(idx) else a


upstairs = butter(2, 2200, "low", fs=SR, output="sos")  # Grandma calls from the bedroom upstairs
t, shots, lines, parts, sfx_at = 0.0, [], [], [], []
for sid, kind, a_, b_, fx in SHOTS:
    s0 = t
    if fx: sfx_at.append((fx, round(s0 + 0.15, 3)))
    if kind == "beat":
        t += a_
    else:
        a = trim(load(A / "vo" / f"shot_{sid:02d}.wav"))
        if a_ == "GRANDMA": a = sosfilt(upstairs, a).astype(np.float32)
        a = a / np.abs(a).max() * (0.7 if a_ == "GRANDMA" else 0.85)
        ls = s0 + PAD_IN
        parts.append((ls, a))
        lines.append({"shot": sid, "speaker": "GRANDPA" if a_.startswith("GRANDPA") else a_, "text": b_, "s": round(ls, 3), "e": round(ls + len(a) / SR, 3)})
        t = ls + len(a) / SR + PAD_OUT
    shots.append({"id": sid, "s": round(s0, 3), "e": round(t, 3)})
end_card = round(t, 3)
shots.append({"id": 15, "s": end_card, "e": round(end_card + END_CARD, 3)})
dur = round(end_card + END_CARD, 2)
N = int(dur * SR)
tt = np.arange(N) / SR
rng = np.random.default_rng(22)

vo = np.zeros(N, np.float32)
for s, a in parts:
    i = int(s * SR); vo[i:i + len(a)] += a[:N - i]

# Bed: low room tone, wall clock tick, muffled wind outside, a drone that swells from the door opening (shot 5) on.
room = sosfilt(butter(2, 180, "low", fs=SR, output="sos"), rng.standard_normal(N))
tick = np.zeros(N); ti = (np.arange(0, dur, 1.0) * SR).astype(int)
for k, i in enumerate(ti):
    n = min(N - i, int(0.03 * SR)); tick[i:i + n] += (0.6 if k % 2 else 1.0) * np.exp(-np.arange(n) / (0.004 * SR)) * rng.standard_normal(n)
tick = sosfilt(butter(2, [1500, 6000], "bandpass", fs=SR, output="sos"), tick)
gust = 0.5 + 0.5 * np.sin(2 * np.pi * 0.08 * tt) * np.sin(2 * np.pi * 0.031 * tt + 2)
wind = sosfilt(butter(2, [120, 700], "bandpass", fs=SR, output="sos"), rng.standard_normal(N)) * gust
d0 = next(x["s"] for x in shots if x["id"] == 5)
dread = np.clip((tt - d0) / 6.0, 0, 1)
drone = (np.sin(2 * np.pi * 46 * tt) + 0.7 * np.sin(2 * np.pi * 46.6 * tt) + 0.3 * np.sin(2 * np.pi * 69 * tt)) * (0.25 + 0.75 * dread)
bed = 0.04 * room / np.abs(room).max() + 0.05 * tick / np.abs(tick).max() + 0.05 * wind / np.abs(wind).max() + 0.10 * drone
bed[:int(0.8 * SR)] *= np.linspace(0, 1, int(0.8 * SR))
w_ = int(0.25 * SR)
cs = np.concatenate([[0], np.cumsum(np.abs(vo))])
env = (cs[np.clip(np.arange(N) + w_ // 2, 0, N)] - cs[np.clip(np.arange(N) - w_ // 2, 0, N)]) / w_
bed *= 1 - 0.45 * np.clip(env / (np.percentile(env[env > 1e-4], 60) + 1e-9), 0, 1)


def tone(dur_, f):
    x = np.arange(int(dur_ * SR)) / SR
    return f(x)


def knocks(n, gap=0.42):
    one = tone(0.25, lambda x: (np.sin(2 * np.pi * 95 * x) + 0.6 * sosfilt(butter(2, [150, 900], "bandpass", fs=SR, output="sos"), rng.standard_normal(len(x)))) * np.exp(-x / 0.05))
    out = np.zeros(int((gap * (n - 1) + 0.3) * SR))
    for k in range(n): i = int(k * gap * SR); out[i:i + len(one)] += one[:len(out) - i]
    return out



def steps(n, gap=0.95):  # slow footsteps on the floor above: a low thud, then a board creak
    f = butter(2, 260, "low", fs=SR, output="sos")
    out = np.zeros(int(gap * n * SR))
    for k in range(n):
        x = np.arange(int(0.8 * SR)) / SR; i = int(k * gap * SR)
        out[i:i + len(x)] += np.sin(2 * np.pi * 62 * x) * np.exp(-x / 0.09) + 3 * sosfilt(f, rng.standard_normal(len(x))) * np.exp(-x / 0.05) + 0.06 * np.sign(np.sin(2 * np.pi * (70 + 40 * x) * x)) * (x > 0.25) * np.exp(-np.abs(x - 0.4) / 0.08)
    return out


FX = {
    "bolt": tone(0.5, lambda x: sosfilt(butter(2, [800, 5000], "bandpass", fs=SR, output="sos"), rng.standard_normal(len(x))) * (np.exp(-x / 0.02) + 0.8 * np.exp(-np.maximum(x - 0.28, 0) / 0.015) * (x > 0.28))),
    "swell": tone(2.6, lambda x: (np.sin(2 * np.pi * 98 * x) + 0.5 * np.sin(2 * np.pi * 103.8 * x)) * np.sin(np.pi * x / 2.6) ** 2),
    "creak": tone(2.8, lambda x: np.sign(np.sin(2 * np.pi * np.cumsum(38 + 22 * np.sin(2 * np.pi * 0.55 * x) + 9 * np.sin(2 * np.pi * 2.3 * x)) / SR)) * np.sin(np.pi * x / 2.8) ** 0.6),
    "steps": steps(3),
    "slam": np.concatenate([knocks(1), np.zeros(int(0.55 * SR)), tone(0.12, lambda x: rng.standard_normal(len(x)) * np.exp(-x / 0.015) * 0.5)]),
    "boom": tone(3.0, lambda x: np.sin(2 * np.pi * (48 - 8 * x) * x) * np.exp(-x / 0.9) * np.clip(x / 0.02, 0, 1)),
}
GAIN = {"bolt": 0.5, "swell": 0.45, "creak": 0.3, "steps": 0.95, "slam": 1.0, "boom": 1.0}
sfx = np.zeros(N, np.float32)
FX["creak"] = sosfilt(butter(2, [350, 2600], "bandpass", fs=SR, output="sos"), FX["creak"])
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
assert len(shots) == 15 and all(x["e"] > x["s"] for x in shots)
print("duration", dur, "end_card", end_card)
for x in shots: print(x["id"], x["s"], x["e"])
