"""The Mirror (rb-mirror): Andrew VO + system chime on Stone readings + thuds on hits + Dark Aria bed + Mortals Funk Remix phonk from the touch -> audio/mix.wav, cues.json.
Run: uv run --with edge-tts --with numpy --with scipy python -I films/rb-mirror/make_audio.py"""
import json, math, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent
A = HERE / "audio"; (A / "vo").mkdir(parents=True, exist_ok=True)
RES = HERE.parents[2] / "research" / "sololeveling"
SRC, PHONK_MP4 = RES / "src", RES / "source.mp4"
SR = 48000
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
VOICE, RATE = "en-US-AndrewNeural", "+12%"
BEAT, DROP = 0.5092, 35.375  # Mortals Funk Remix beat period and first drop in source.mp4
MONTAGE_BEATS, END_CARD = 8, 2.6

SEGS = [
    ("vo", "In this town, on your twelfth birthday, you touch the Stone. It shows your power."),
    ("vo", "Mrs. Rao got super speed. She still misses the bus."),
    ("vo", "My uncle got super strength. We don't have doors anymore."),
    ("vo", "I'm Rin. Today was my turn."),
    ("gap", 0.2),
    ("vo", "Red means fire."), ("sys", 0.35),
    ("vo", "Blue means ice."), ("sys", 0.35),
    ("vo", "Gold means strength."), ("sys", 0.6),
    ("vo", "Mine showed..."), ("gap", 0.45),
    ("vo", "a mirror."), ("sys", 0.55),
    ("vo", "Just my own face."),
    ("gap", 0.35),
    ("vo", "Blaze laughed first. \"Your power is looking at yourself?\""),
    ("vo", "By lunch, the whole school called me Mirror Boy."),
    ("gap", 0.25),
    ("vo", "Then Blaze shoved me. I grabbed his arm."),
    ("gap", 0.2),
    ("vo", "My hand caught fire."),
    ("gap", 0.35),
    ("vo", "Blaze hasn't high-fived anyone since."),
    ("gap", 0.3),
    ("vo", "I touched the coach. I could run up walls."),
    ("vo", "I touched a girl from the ice club. Frost on my fingers."),
    ("vo", "I didn't tell anyone. I just... kept shaking hands."),
    ("gap", 0.35),
    ("vo", "Then the sky cracked open over the school."),
    ("vo", "Fire, ice, strength. Nothing even scratched it."),
    ("gap", 0.2),
    ("vo", "So I walked up..."), ("gap", 0.3),
    ("vo", "and touched it."),
    ("montage", MONTAGE_BEATS),
    ("vo", "Then it smiled."),
    ("gap", 0.55),
    ("vo", "With my face."),
]


def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]
    return a[idx[0]:idx[-1] + 1] if len(idx) else a


t, words, parts, sys_times = 0.2, [], [], []
drop_t = montage0 = montage_end = None
for i, (kind, val) in enumerate(SEGS):
    if kind == "gap":
        t += val; continue
    if kind == "sys":
        sys_times.append(round(t, 3)); t += val; continue
    if kind == "montage":
        drop_t = [w["s"] for w in words if w["w"].strip(".,?!\"").lower() == "touched"][-1]
        montage0 = drop_t + math.ceil((t - drop_t + 0.15) / BEAT) * BEAT  # first beat after "it" ends
        montage_end = montage0 + val * BEAT
        t = montage_end + 0.45
        continue
    mp3 = A / "vo" / f"seg_{i}.mp3"
    if not mp3.exists():
        subprocess.run([sys.executable, str(VOICE_PY), VOICE, RATE, "+0Hz", str(mp3), val], check=True)
    a = load(mp3)
    w = json.loads(mp3.with_suffix(".words.json").read_text())
    lead = np.where(np.abs(a) > 0.01)[0][0] / SR
    a = trim(a)
    w = [{"s": x["s"] + (x["e"] - x["s"]) * k / len(x["w"].split()), "e": x["s"] + (x["e"] - x["s"]) * (k + 1) / len(x["w"].split())}
         for x in w for k, _ in enumerate(x["w"].split())]
    toks = val.split()
    assert len(toks) == len(w), (toks, len(w))
    for x, tok in zip(w, toks):
        words.append({"w": tok, "s": round(t + x["s"] - lead, 3), "e": round(t + x["e"] - lead, 3), "brk": tok[-1] in ".,!?\""})
    parts.append((t, a / np.abs(a).max() * 0.85))
    t += len(a) / SR + 0.16

end_card = t + 0.2
dur = round(end_card + END_CARD, 2)
N = int(dur * SR)
vo = np.zeros(N, np.float32)
for s, a in parts:
    i = int(s * SR); vo[i:i + len(a)] += a[:N - i]


def at(word, n=0):
    return [x["s"] for x in words if x["w"].strip(".,?!\"").lower() == word][n]


music = np.zeros(N, np.float32)


def put(src, t0, t1, s0, fi=0.4, fo=0.3, gain=1.0):
    i0, i1 = int(t0 * SR), min(N, int(t1 * SR))
    if i1 <= i0: return
    seg = src[int(s0 * SR):int(s0 * SR) + (i1 - i0)].copy()
    seg = np.pad(seg, (0, (i1 - i0) - len(seg)))
    ki, ko = min(len(seg) // 2, int(fi * SR)), min(len(seg) // 2, int(fo * SR))
    if ki: seg[:ki] *= np.linspace(0, 1, ki)
    if ko: seg[-ko:] *= np.linspace(1, 0, ko)
    music[i0:i1] += seg * gain


# Dark Aria: calm under the town jokes, silent on the mirror beat, tense from the sky crack to the touch.
ost = load(SRC / "uIrv6W7lDTg.wav"); ost /= np.abs(ost).max()
mirror_t = at("mirror") - 0.6
put(ost, 0, mirror_t, 2.0, 0.05, 0.5, 0.75)
put(ost, at("blaze") - 0.2, at("sky") - 0.3, 12.0, 0.5, 0.4, 0.7)
put(ost, at("sky") - 0.3, drop_t - 0.35, 40.0, 0.4, 0.15, 0.95)

# Phonk: enters 0.9 s before the touch, drop on "touched", runs through the montage, hard cut before "Then it smiled."
ph = load(PHONK_MP4); ph /= np.abs(ph).max()
put(ph, drop_t - 0.9, montage_end + 0.05, DROP - 0.9, 0.45, 0.05, 0.85)

# Duck music under VO (cumsum moving average; np.convolve hangs on this length).
w_ = int(0.25 * SR)
cs = np.concatenate([[0], np.cumsum(np.abs(vo))])
env = (cs[np.clip(np.arange(N) + w_ // 2, 0, N)] - cs[np.clip(np.arange(N) - w_ // 2, 0, N)]) / w_
p60 = np.percentile(env[env > 1e-4], 60)
music *= (1 - 0.5 * np.clip(env / (p60 + 1e-9), 0, 1)) * 10 ** (-8 / 20)
music[int((drop_t - 0.05) * SR):] *= 10 ** (4 / 20)

# SFX: real system chime on each Stone reading, thuds on hits.
chime = load(SRC / "K6hPM5xedkw.wav"); chime /= np.abs(chime).max()
sfx = np.zeros(N, np.float32)
for c in sys_times:
    i = int(c * SR); n = min(N - i, len(chime)); sfx[i:i + n] += 0.85 * chime[:n]
rng = np.random.default_rng(7)
tp = np.arange(int(0.35 * SR)) / SR
thud = (np.sin(2 * np.pi * (110 - 120 * tp) * tp) + 0.6 * sosfilt(butter(2, 900, "low", fs=SR, output="sos"), rng.standard_normal(len(tp)))) * np.exp(-tp / 0.07)
thud /= np.abs(thud).max()
hits = [round(at("shoved") + 0.25, 3), round(at("scratched") + 0.1, 3), round(drop_t, 3)]
hits += [round(montage0 + k * BEAT, 3) for k in range(0, MONTAGE_BEATS, 2)]
for h in hits:
    i = int(h * SR); sfx[i:i + len(thud)] += 0.85 * thud[:N - i]

mix = vo * 0.9 + music + sfx
mix /= max(1.0, float(np.abs(mix).max()) / 0.95)
raw = A / "mix_raw.f32"; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw),
                "-af", "loudnorm=I=-14:TP=-1.5,volume=1.5dB", "-ar", str(SR), "-ac", "2", str(A / "mix.wav")], check=True)
raw.unlink()

cues = {"duration": dur, "words": words, "sys": sys_times, "hits": hits, "drop": round(drop_t, 3),
        "montage0": round(montage0, 3), "montage_end": round(montage_end, 3), "end_card": round(end_card, 3), "beat": BEAT}
(HERE / "cues.json").write_text(json.dumps(cues, indent=1))
assert 48 <= dur <= 70, f"duration {dur}"
assert len(sys_times) == 4, sys_times
assert montage_end < at("smiled"), "twist must follow the montage"
print("duration", dur, "sys", sys_times, "drop", drop_t, "montage", round(montage0, 2), round(montage_end, 2), "end_card", round(end_card, 2))
