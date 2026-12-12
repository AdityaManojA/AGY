"""The Wheel: Kenji VO + real Mahoraga wheel-spin SFX on every adaptation + real dub "You can see it, Mahoraga!" + Malevolent Shrine (JJK S2 OST) -> audio/mix.wav, cues.json."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent; A = HERE / "audio"; SR = 48000
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
VOICE, RATE = "en-US-AndrewNeural", "+12%"  # the reference runs about 4 words/s
SEGS = [
    ("vo", "In this world, everyone awakens a random power."),
    ("vo", "My neighbour breathes underwater. My grandma outruns the bus."),
    ("vo", "Mine showed up in the middle of class."),
    ("gap", 0.3),
    ("vo", "A wheel. Just floating over my head."),
    ("vo", "Everyone laughed."),
    ("vo", "I pushed it. I spun it. I yelled at it. Nothing."),
    ("gap", 0.3),
    ("vo", "Then I burned my hand on a noodle pot."),
    ("click", 1.1),
    ("vo", "The next night, same pot. It didn't hurt. Not even a little."),
    ("gap", 0.5),
    ("vo", "Then, on the last night of summer, something crawled out of the sea."),
    ("vo", "Ryo hit it with all his lightning. It didn't even blink."),
    ("vo", "Everyone ran. Except me. My little sister was behind me."),
    ("gap", 0.3),
    ("vo", "It hit me. I flew across the street."),
    ("click", 1.0),
    ("vo", "It hit me again. I slid back one step."),
    ("click", 1.0),
    ("vo", "Third time, with everything it had. I didn't move."),
    ("click", 1.1),
    ("vo", "Whatever hurts me once never hurts me the same way again."),
    ("gap", 0.3),
    ("vo", "The calamity took a step back."),
    ("vo", "And the wheel turned one more time."),
    ("click", 1.4),
    ("clip", ("lIlxE1THoNk.wav", 5.55, 10.85, [("You", 0.13), ("can", 0.39), ("see", 0.65), ("it,", 1.05), ("Mahoraga!", 1.35), ("You", 2.83), ("can", 3.11), ("see", 3.37), ("my", 3.73), ("cursed", 3.99), ("technique!", 4.45)])),
    ("gap", 2.6),  # Mahoraga holds, end card
]

def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()
def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]; return a[idx[0]:idx[-1] + 1] if len(idx) else a
def filt(a, f, kind): return sosfilt(butter(2, f, kind, fs=SR, output="sos"), a)

t = 0.2; words = []; parts = []; clicks = []; clip_at = None
for i, (kind, text) in enumerate(SEGS):
    if kind == "gap": t += text; continue
    if kind == "click": clicks.append(round(t, 3)); t += text; continue
    if kind == "clip":
        f, c0, c1, cw = text; a = load(A / "src" / f)[int(c0 * SR):int(c1 * SR)]
        for wtok, ws in cw: words.append({"w": wtok, "s": round(t + ws, 3), "e": round(t + ws + 0.4, 3), "brk": wtok[-1] in ".,!?"})
        clip_at = t; parts.append((t, a / np.abs(a).max() * 0.85)); t += len(a) / SR + 0.1; continue
    mp3 = A / "vo" / f"seg_{i}.mp3"  # cache keyed by index: delete audio/vo/seg_* if SEGS changes
    if not mp3.exists(): subprocess.run([sys.executable, str(VOICE_PY), VOICE, RATE, "+0Hz", str(mp3), text], check=True)
    a = load(mp3); w = json.loads(mp3.with_suffix(".words.json").read_text())
    lead = np.where(np.abs(a) > 0.01)[0][0] / SR; a = trim(a)
    w = [{"w": p, "s": x["s"] + (x["e"] - x["s"]) * k / len(x["w"].split()), "e": x["s"] + (x["e"] - x["s"]) * (k + 1) / len(x["w"].split())} for x in w for k, p in enumerate(x["w"].split())]
    toks = text.split(); assert len(toks) == len(w), (toks, [x["w"] for x in w])
    for x, tok in zip(w, toks): words.append({"w": tok, "s": round(t + x["s"] - lead, 3), "e": round(t + x["e"] - lead, 3), "brk": tok[-1] in ".,!?"})
    parts.append((t, a / np.abs(a).max() * 0.85)); t += len(a) / SR + 0.18
dur = round(t, 2); N = int(dur * SR)
vo = np.zeros(N)
for s, a in parts: i = int(s * SR); vo[i:i + len(a)] += a[:N - i]
def at(word, n=0): return [x["s"] for x in words if x["w"].strip(".,?!").lower() == word][n]

# --- music: Malevolent Shrine. Quiet intro under the town story, its tense lull from "summer", silence on the last click, the full burst on "Mahoraga" ---
ms = load(A / "src" / "jm5rqq_SP8Q.wav"); ms = ms / np.abs(ms).max()
music = np.zeros(N); summer = at("summer") - 1.2; last = clicks[-1]; maho = at("mahoraga")
def put(t0, t1, src0, fade_in=0.4, fade_out=0.3):
    i0, i1 = int(t0 * SR), min(N, int(t1 * SR)); seg = ms[int(src0 * SR):int(src0 * SR) + i1 - i0].copy()
    k = int(fade_in * SR); seg[:k] *= np.linspace(0, 1, k); k = int(fade_out * SR); seg[-k:] *= np.linspace(1, 0, k)
    music[i0:i0 + len(seg)] += seg
put(0, summer, 0.0, 0.05, 0.6)
put(summer, last + 0.1, 100.0, 0.8, 0.15)
put(maho - 0.05, dur, 121.7, 0.02, 1.2)
w_ = int(0.25 * SR); cs = np.concatenate([[0], np.cumsum(np.abs(vo))]); env = (cs[np.clip(np.arange(N) + w_ // 2, 0, N)] - cs[np.clip(np.arange(N) - w_ // 2, 0, N)]) / w_
duck = 1 - 0.5 * np.clip(env / (np.percentile(env[env > 1e-4], 60) + 1e-9), 0, 1)
music *= duck * 10 ** (-8 / 20); i = int((maho - 0.05) * SR); music[i:] *= 10 ** (5 / 20)  # the reveal plays loud

# --- 2 SFX: the real wheel spin on every click, a body-hit thud on each claw hit ---
wheel = load(A / "src" / "PT3t-hF3v8Y.wav")[int(0.18 * SR):]; wheel /= np.abs(wheel).max()
sfx = np.zeros(N)
for k, c in enumerate(clicks):
    g = 0.95 if k == len(clicks) - 1 else 0.7; i = int(c * SR); n = min(N - i, len(wheel)); sfx[i:i + n] += g * wheel[:n]
rng = np.random.default_rng(5); tp = np.arange(int(0.35 * SR)) / SR
thud = (np.sin(2 * np.pi * (110 - 120 * tp) * tp) + 0.6 * filt(rng.standard_normal(len(tp)), 900, "low")) * np.exp(-tp / 0.07); thud /= np.abs(thud).max()
hits = [at("hit", 1), at("hit", 2), at("third") + 1.4]
for h in hits: i = int(h * SR); sfx[i:i + len(thud)] += 0.8 * thud[:N - i]

mix = vo * 0.9 + music + sfx; mix /= max(1, np.abs(mix).max() / 0.95)
raw = A / "mix_raw.f32"; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5,volume=1.5dB", "-ar", str(SR), "-ac", "2", str(A / "mix.wav")], check=True)
raw.unlink()
json.dump({"duration": dur, "words": words, "clicks": clicks, "hits": [round(h, 3) for h in hits], "clip": round(clip_at, 3), "maho": round(maho, 3)}, open(HERE / "cues.json", "w"), indent=1)
assert 45 < dur < 80 and len(clicks) == 5, dur
print("duration", dur, "clicks", clicks, "hits", hits, "maho", maho); print(" ".join(f'{x["w"]}@{x["s"]}' for x in words))
