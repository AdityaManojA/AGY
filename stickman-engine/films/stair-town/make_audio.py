"""Stair Town: VO + HUSS chant (take B) + the reference reel's 144 BPM bed + 2 SFX (elevator dings) -> audio/full_mix.wav and cues.json."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent; A = HERE / "audio"; SR = 48000
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
VOICE, RATE = "en-US-AndrewNeural", "+20%"
SEGS = [  # (kind, text); quotes left out of the text so word counts match the TTS word timings
    ("vo", "In this town, everybody takes the elevator. Except me."),
    ("chant", 3),
    ("vo", "They take it to work. They take it to the gym. They take it one floor down."),
    ("vo", "Me? I take the stairs. And one night, my stairs save the whole party."),
    ("vo", "Five a.m. calf stretches. Two hundred floors before breakfast."),
    ("chant", 3),
    ("vo", "Step, step, top. Ten minutes. Too slow."),
    ("vo", "I carried the groceries up. The dog up. The mailman up."),
    ("vo", "The mailman is fine. The mailman lives on floor forty now."),
    ("chant", 3),
    ("vo", "Step, step. Ten floors. One second. My shadow is still downstairs."),
    ("vo", "Then came the rooftop party crew tryouts. The judge pressed the button. The doors closed. I ran. The doors opened. I was already there. The judge went home. In the elevator."),
    ("vo", "Next day, one question. Can you ride an elevator?"),
    ("vo", "I have never ridden an elevator. Rejected."),
    ("vo", "But on New Year's Eve, on the roof of the tallest tower, the fireworks are still in the basement. One minute to midnight. The elevator breaks."),
    ("silence", "Ding."),
    ("vo", "Then, a sound from the stairwell."),
    ("chant", 5),
    ("vo", "One hundred floors. Fifty-nine seconds."),
    ("vo", "Midnight. The sky lights up. The judge finds me on the roof. Can you ride an elevator?"),
    ("gap", 0.45),
    ("vo", "No."),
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
    if kind == "silence": mute.append(t); t += 0.9  # music cuts, the sad elevator ding plays alone, then the deadpan "Ding."
    mp3 = A / "vo" / f"seg_{i}.mp3"  # cache keyed by index: delete audio/vo/seg_* if SEGS changes
    rate = "-15%" if kind == "silence" else RATE
    if not mp3.exists(): subprocess.run([sys.executable, str(VOICE_PY), VOICE, rate, "+0Hz", str(mp3), text], check=True)
    a = load(mp3); w = json.loads(mp3.with_suffix(".words.json").read_text())
    lead = np.where(np.abs(a) > 0.01)[0][0] / SR; a = trim(a)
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

# --- 2 SFX only: a bright elevator ding as the lift doors close on "elevator" in the hook, and a flat, broken ding alone in the silence ---
def at(word, n=0): return [x["s"] for x in words if x["w"].strip(".,?!").lower() == word][n]
def ding(f, d, detune=1.0):
    tt = np.arange(int(d * SR)) / SR
    x = sum(g * np.sin(2 * np.pi * f * m * detune ** m * tt) * np.exp(-tt / (d * dec)) for m, g, dec in ((1, 1, .45), (2.76, .35, .2), (5.4, .12, .08)))
    return x / np.abs(x).max()
sfx = np.zeros(N)
x = ding(1318.5, 1.4); i = int(at("elevator") * SR); sfx[i:i + len(x)] += 0.28 * x[:N - i]  # E6 bell, under the word
x = ding(880 * 0.97, 1.0, 1.015) * np.exp(-np.arange(int(1.0 * SR)) / SR / 0.25)  # flat, slightly out of tune, dies fast
i = int((mute[0] + 0.05) * SR); sfx[i:i + len(x)] += 0.35 * x

mix = vo * 0.9 + music * 0.6 + sfx; mix /= max(1, np.abs(mix).max() / 0.95)
raw = A / "mix_raw.f32"; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5,volume=1.5dB", "-ar", str(SR), "-ac", "2", str(A / "full_mix.wav")], check=True)
raw.unlink()  # volume=1.5dB: one-pass loudnorm lands ~1.5 dB short of -14
json.dump({"duration": dur, "words": words, "chants": chants, "mute": [round(mute[0], 3), chants[3]]}, open(HERE / "cues.json", "w"), indent=1)
assert len(chants) == 4 and 50 < dur < 68, (len(chants), dur)
print("duration", dur, "chants", chants, "mute", mute[0]); print(" ".join(f'{x["w"]}@{x["s"]}' for x in words))
