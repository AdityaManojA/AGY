"""The Blindfold v2: Kenji VO + real JJK clips (would you lose / Nah, I'd win / domain expansion) + Delirious bed + 2 SFX -> audio/mix.wav and cues.json."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent; A = HERE / "audio"; SR = 48000
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
VOICE, RATE = "en-US-AndrewNeural", "+5%"
SEGS = [  # narrator is Kenji; Gojo's lines are the real show clips (YouTube)
    ("vo", "In this world, the strongest sorcerer alive is my teacher."),
    ("vo", "He wears a blindfold. Not because he can't see."),
    ("vo", "Because when he takes it off, fights end in point two seconds."),
    ("gap", 0.3),
    ("vo", "Yesterday, the biggest curse in the city showed up at the train station."),
    ("vo", "Everyone ran. Even the other teachers."),
    ("gap", 0.4),
    ("clip", ("MZHe17OT5yM.wav", 12.42, 13.5, [("But", 0.1), ("would", 0.26), ("you", 0.42), ("lose?", 0.6)])),
    ("gap", 0.35),
    ("clip", ("KTzvPr9eutc.wav", 0.5, 2.3, [("Nah,", 0.18), ("I'd", 1.04), ("win.", 1.24)])),
    ("gap", 0.6),
    ("vo", "Then he pulled it down."),
    ("gap", 1.6),  # the eye glint, in silence
    ("clip", ("MQQi5EaMzbs.wav", 0.35, 9.6, [("Domain", 0.15), ("expansion.", 0.75)])),
    ("vo", "Point two seconds."),
    ("gap", 0.6),
    ("vo", "When the dust cleared, he was upset about one thing."),
    ("gap", 0.4),
    ("vo", "He dropped his mochi."),
    ("gap", 1.8),  # end card
]

def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()
def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]; return a[idx[0]:idx[-1] + 1] if len(idx) else a
def filt(a, f, kind): return sosfilt(butter(2, f, kind, fs=SR, output="sos"), a)

t = 0.2; words = []; parts = []; clips = []
for i, (kind, text) in enumerate(SEGS):
    if kind == "gap": t += text; continue
    if kind == "clip":
        f, c0, c1, cw = text; a = load(A / "src" / f)[int(c0 * SR):int(c1 * SR)]
        for wtok, ws in cw: words.append({"w": wtok, "s": round(t + ws, 3), "e": round(t + ws + 0.5, 3), "brk": wtok[-1] in ".,!?"})
        clips.append(t); parts.append((t, a / np.abs(a).max() * 0.8)); t += len(a) / SR + 0.1; continue
    pete = kind == "haru"
    mp3 = A / "vo" / f"seg_{i}.mp3"  # cache keyed by index: delete audio/vo/seg_* if SEGS changes
    rate = "-8%" if pete else RATE
    if not mp3.exists(): subprocess.run([sys.executable, str(VOICE_PY), VOICE, rate, "-4Hz" if pete else "+0Hz", str(mp3), text], check=True)
    a = load(mp3); w = json.loads(mp3.with_suffix(".words.json").read_text())
    lead = np.where(np.abs(a) > 0.01)[0][0] / SR; a = trim(a)
    w = [{"w": p, "s": x["s"] + (x["e"] - x["s"]) * k / len(x["w"].split()), "e": x["s"] + (x["e"] - x["s"]) * (k + 1) / len(x["w"].split())} for x in w for k, p in enumerate(x["w"].split())]  # TTS sometimes merges two words into one timing
    toks = text.split(); assert len(toks) == len(w), (toks, [x["w"] for x in w])
    for x, tok in zip(w, toks): words.append({"w": tok, "s": round(t + x["s"] - lead, 3), "e": round(t + x["e"] - lead, 3), "brk": tok[-1] in ".,!?"})
    parts.append((t, a / np.abs(a).max() * (0.6 if pete else 0.85))); t += len(a) / SR + 0.22
dur = round(t + 0.1, 2); N = int(dur * SR)
vo = np.zeros(N)
for s, a in parts: i = int(s * SR); vo[i:i + len(a)] += a[:N - i]

def at(word, n=0): return [x["s"] for x in words if x["w"].strip(".,?!").lower() == word][n]
# --- music: Delirious (JJK S2 OST) as an audible bed under the voice, silent from "Nah, I'd win" to the domain impact, back after ---
tt = np.arange(N) / SR
lose_at, nah_at, dom_at = clips; impact = dom_at + 7.2 - 0.35
glint = at("down") + 0.7
dl = load(A / "src" / "Z8A3Fo-8zY4.wav"); dl = dl / np.abs(dl).max()
music = np.zeros(N)
seg = dl[int(6.1 * SR):int(6.1 * SR) + int(nah_at * SR) + SR]; i1 = int((nah_at + 0.15) * SR)
music[:min(N, len(seg), i1)] = seg[:min(N, len(seg), i1)]
k = np.arange(int(0.12 * SR)); music[i1 - len(k):i1] *= 1 - k / len(k)  # quick fade into the silence
seg2 = dl[int(40 * SR):]; i2 = int(impact * SR); n2 = min(N - i2, len(seg2)); music[i2:i2 + n2] = seg2[:n2]
k = np.arange(int(1.0 * SR)); music[i2:i2 + len(k)] *= k / len(k)
w_ = int(0.25 * SR); cs = np.concatenate([[0], np.cumsum(np.abs(vo))]); env = (cs[np.clip(np.arange(N) + w_ // 2, 0, N)] - cs[np.clip(np.arange(N) - w_ // 2, 0, N)]) / w_  # moving average
duck = 1 - 0.55 * np.clip(env / (np.percentile(env[env > 1e-4], 60) + 1e-9), 0, 1)  # dip ~7 dB under speech
music *= duck * 10 ** (-9 / 20)
i3 = int((at("dropped") - 0.3) * SR); music[i3:] *= 0.5  # quieter under the punchline

# --- 2 SFX: the eye-glint shimmer, the mochi plop ---
rng = np.random.default_rng(3); sfx = np.zeros(N)
tg = np.arange(int(1.2 * SR)) / SR
shimmer = sum(np.sin(2 * np.pi * f * tg) for f in (1760, 2637, 3520)) * np.exp(-tg / 0.35) + 0.5 * filt(rng.standard_normal(len(tg)), 4000, "high") * np.exp(-tg / 0.15)
shimmer /= np.abs(shimmer).max(); i = int(glint * SR); sfx[i:i + len(shimmer)] += 0.45 * shimmer[:N - i]
tp = np.arange(int(0.25 * SR)) / SR
plop = np.sin(2 * np.pi * (320 - 900 * tp) * tp) * np.exp(-tp / 0.05); plop /= np.abs(plop).max()
i = int((at("mochi") - 0.9) * SR); sfx[i:i + len(plop)] += 0.6 * plop[:N - i]
k0 = impact

mix = vo * 0.9 + music + sfx; mix /= max(1, np.abs(mix).max() / 0.95)
raw = A / "mix_raw.f32"; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5,volume=1.5dB", "-ar", str(SR), "-ac", "2", str(A / "mix.wav")], check=True)
raw.unlink()
json.dump({"duration": dur, "words": words, "lose": round(lose_at, 3), "nah": round(nah_at, 3), "glint": round(glint, 3), "domain": round(dom_at, 3), "flash": round(k0, 3)}, open(HERE / "cues.json", "w"), indent=1)
assert 30 < dur < 70, dur
print("duration", dur, "lose", lose_at, "nah", nah_at, "glint", glint, "domain", dom_at, "flash", k0); print(" ".join(f'{x["w"]}@{x["s"]}' for x in words))
