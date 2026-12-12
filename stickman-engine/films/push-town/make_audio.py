"""Push Town: VO + the approved HUSS chant + the reference reel's 144 BPM bed + 2 SFX (car honk, dead ignition clicks) -> audio/full_mix.wav and cues.json."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent; A = HERE / "audio"; SR = 48000
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
VOICE, RATE = "en-US-AndrewNeural", "+20%"
SEGS = [  # (kind, text); quotes left out of the text so word counts match the TTS word timings
    ("vo", "In this town, everybody drives. Except me."),
    ("chant", 3),
    ("vo", "They drive to work. They drive to the gym. They drive to the mailbox."),
    ("vo", "Me? I push. And one night, my pushing saves Christmas."),
    ("vo", "Five a.m. leg stretches. Two hundred pushes before breakfast."),
    ("chant", 3),
    ("vo", "Push, push, stop. One street. Ten minutes. Too slow."),
    ("vo", "I pushed my car. Then the bus. Then the mailman's van, with the mailman in it."),
    ("vo", "The mailman says it's the smoothest ride of his life."),
    ("chant", 3),
    ("vo", "Push, push. Ten streets. One minute. My car alarm is still going off at home."),
    ("vo", "Then came the Santa delivery crew tryouts. The judge drove the course. I pushed it. When he parked, I was already there. The judge drove home. Very slowly."),
    ("vo", "Next day, one question. Can you drive?"),
    ("vo", "I have never driven a car. Rejected."),
    ("vo", "But on Christmas Eve, Santa's truck is full of presents, and the only road out of town goes up Snow Hill. One hour to midnight. The engine dies."),
    ("silence", "Click. Click."),
    ("vo", "Then, a sound from the bottom of the hill."),
    ("chant", 5),
    ("vo", "Forty houses. Fifty-nine minutes."),
    ("vo", "Midnight. Every chimney has a present. Santa hands me the keys."),
    ("gap", 0.45),
    ("vo", "I put them in my pocket."),
    ("vo", "Which is why, in this town,"),
]

def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()
def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]; return a[idx[0]:idx[-1] + 1] if len(idx) else a
def filt(a, f, kind): return sosfilt(butter(2, f, kind, fs=SR, output="sos"), a)

CH = {n: load(A / f"chant{n}_B.wav") for n in (3, 5)}; CH = {n: c / np.abs(c).max() for n, c in CH.items()}  # one take, reused identically every time
t = 0.15; words = []; chants = []; parts = []; mute = []
for i, (kind, text) in enumerate(SEGS):
    if kind == "chant":
        c = CH[text]; parts.append((t, c, True)); chants.append(round(t, 3)); t += len(c) / SR + 0.12; continue
    if kind == "gap": t += text; continue
    if kind == "silence": mute.append(t); t += 1.0  # music cuts, two dead clicks play alone, then the deadpan "Click. Click."
    mp3 = A / "vo" / f"seg_{i}.mp3"  # cache keyed by index: delete audio/vo/seg_* if SEGS changes
    rate = "-15%" if kind == "silence" else RATE
    if not mp3.exists(): subprocess.run([sys.executable, str(VOICE_PY), VOICE, rate, "+0Hz", str(mp3), text], check=True)
    a = load(mp3); w = json.loads(mp3.with_suffix(".words.json").read_text())
    lead = np.where(np.abs(a) > 0.01)[0][0] / SR; a = trim(a)
    w = [{"w": p, "s": x["s"] + (x["e"] - x["s"]) * k / len(x["w"].split()), "e": x["s"] + (x["e"] - x["s"]) * (k + 1) / len(x["w"].split())} for x in w for k, p in enumerate(x["w"].split())]  # TTS sometimes merges two words into one timing
    toks = text.split(); assert len(toks) == len(w), (toks, [x["w"] for x in w])
    for x, tok in zip(w, toks): words.append({"w": tok, "s": round(t + x["s"] - lead, 3), "e": round(t + x["e"] - lead, 3), "brk": tok[-1] in ".,!?"})
    parts.append((t, a / np.abs(a).max() * 0.85, False)); t += len(a) / SR + (0.5 if kind == "silence" else 0.12)
dur = round(t + 0.1, 2); N = int(dur * SR)
vo = np.zeros(N)
def lvl(x, w=int(0.05 * SR), q=80): return np.percentile([np.sqrt(np.mean(x[i:i + w] ** 2)) for i in range(0, len(x) - w, w)], q)
speech = lvl(np.concatenate([a for _, a, ch in parts if not ch]))
hg = speech * 10 ** (5.5 / 20) / np.sqrt(np.mean(CH[3][:int(0.06 * SR)] ** 2))  # reference: each huss ~5.5 dB over the narration
for s, a, ch in parts: i = int(s * SR); a = a * hg if ch else a; vo[i:i + len(a)] += a[:N - i]
print("huss gain", round(float(hg), 2))

# --- music: the reference reel's own bed (same as Spin Town), 144 BPM; may get muted on upload, fix = Instagram "Use audio" ---
BEAT = 60 / 144; rng = np.random.default_rng(7)
def tone(f, d, decay):
    tt = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * f * tt) * np.exp(-tt / decay)
music = load(HERE.parent / "spin-town" / "audio" / "music_ref.wav")[:N]; music = np.pad(music, (0, N - len(music)))
music = music / (np.abs(music).max() + 1e-9) * 10 ** (-7 / 20)  # bed ~7 dB under the voice
m0, m1 = int(mute[0] * SR), int(chants[3] * SR); music[m0:m1] = 0  # hard cut for the broken lift, back on the five-breath HUSS; no end fade (loop)

# --- 2 SFX only: one car honk under "drives" in the hook, and two dead ignition clicks alone in the silence ---
def at(word, n=0): return [x["s"] for x in words if x["w"].strip(".,?!").lower() == word][n]
sfx = np.zeros(N); tt = np.arange(int(0.45 * SR)) / SR
x = sum(np.sign(np.sin(2 * np.pi * f * tt)) for f in (370, 466)) * np.minimum(1, tt / 0.01) * np.clip((0.45 - tt) / 0.05, 0, 1)
x = filt(x, 3000, "low"); i = int(at("drives") * SR); sfx[i:i + len(x)] += 0.12 * x / np.abs(x).max()  # two-tone car horn
tc = np.arange(int(0.06 * SR)) / SR; click = filt(rng.standard_normal(len(tc)), [800, 4000], "bp") * np.exp(-tc / 0.008); click /= np.abs(click).max()
for k in (0.05, 0.6): i = int((mute[0] + k) * SR); sfx[i:i + len(click)] += 0.5 * click  # key turned twice, nothing

mix = vo * 0.9 + music * 0.6 + sfx; mix /= max(1, np.abs(mix).max() / 0.95)
raw = A / "mix_raw.f32"; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5,volume=1.5dB", "-ar", str(SR), "-ac", "2", str(A / "full_mix.wav")], check=True)
raw.unlink()  # volume=1.5dB: one-pass loudnorm lands ~1.5 dB short of -14
json.dump({"duration": dur, "words": words, "chants": chants, "mute": [round(mute[0], 3), chants[3]]}, open(HERE / "cues.json", "w"), indent=1)
assert len(chants) == 4 and 50 < dur < 68, (len(chants), dur)
print("duration", dur, "chants", chants, "mute", mute[0]); print(" ".join(f'{x["w"]}@{x["s"]}' for x in words))
