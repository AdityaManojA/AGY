"""The Red Cap, Part 3: calm VO + a low synth bed (hard cut on the last line) + 2 SFX (roof door bang, cap flash) -> audio/mix.wav and cues.json."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent; A = HERE / "audio"; SR = 48000
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
VOICE, RATE = "en-US-AndrewNeural", "+5%"
SEGS = [  # (kind, text); quotes left out so word counts match the TTS word timings
    ("vo", "In this world, powers live in hats. Right now, every power in town is in mine."),
    ("vo", "And the whole town is coming up the stairs to take it."),
    ("gap", 0.3),
    ("vo", "My name is Milo. And I have two hundred floors to figure this out."),
    ("gap", 0.25),
    ("vo", "I ran up. They ran up. The mailman was first."),
    ("vo", "Turns out sorting letters by hand gives you very strong legs."),
    ("gap", 0.3),
    ("vo", "On the roof, Captain Comet was waiting. Sunrise behind him."),
    ("vo", "No glow. Just a man in a gold helmet."),
    ("vo", "Take off the cap, he said. Everyone gets their power back. Easy."),
    ("gap", 0.3),
    ("vo", "The door burst open. The whole town, out of breath, staring at me."),
    ("vo", "So I told them. About the missing kids. About my dad. About the helmet."),
    ("vo", "Nobody believed me. Why would they? He's Captain Comet."),
    ("gap", 0.3),
    ("vo", "Then the air next to me shimmered, and Jade appeared. She pointed at his helmet."),
    ("vo", "That's my brother's fire in there, she said. I'd know it anywhere."),
    ("gap", 0.3),
    ("vo", "Captain Comet lunged for my head."),
    ("gap", 0.2),
    ("vo", "So I took off my cap."),
    ("gap", 0.5),
    ("vo", "Every power in town came back. But not to whoever had it last. To whoever it belonged to."),
    ("vo", "A hundred lights flew out of his helmet, across the sky, back to a hundred homes. Back to a hundred kids."),
    ("vo", "The helmet went dark. Forever."),
    ("gap", 0.4),
    ("vo", "Now everyone has a power again. The fire kids. The flying kids."),
    ("vo", "The mailman sorts letters faster than ever."),
    ("gap", 0.4),
    ("vo", "Everyone in this town has a power."),
    ("gap", 0.35),
    ("vo", "Except me."),
    ("gap", 0.6),
    ("vo", "I gave my cap to Jade's brother. He needed a hat."),
    ("gap", 0.3),
    ("vo", "But this morning, when I opened my dad's old box, something at the bottom was glowing."),
    ("gap", 2.4),  # end card
]

def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()
def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]; return a[idx[0]:idx[-1] + 1] if len(idx) else a
def filt(a, f, kind): return sosfilt(butter(2, f, kind, fs=SR, output="sos"), a)

t = 0.2; words = []; parts = []
for i, (kind, text) in enumerate(SEGS):
    if kind == "gap": t += text; continue
    mp3 = A / "vo" / f"seg_{i}.mp3"  # cache keyed by index: delete audio/vo/seg_* if SEGS changes
    rate = RATE
    if not mp3.exists(): subprocess.run([sys.executable, str(VOICE_PY), VOICE, rate, "+0Hz", str(mp3), text], check=True)
    a = load(mp3); w = json.loads(mp3.with_suffix(".words.json").read_text())
    lead = np.where(np.abs(a) > 0.01)[0][0] / SR; a = trim(a)
    w = [{"w": p, "s": x["s"] + (x["e"] - x["s"]) * k / len(x["w"].split()), "e": x["s"] + (x["e"] - x["s"]) * (k + 1) / len(x["w"].split())} for x in w for k, p in enumerate(x["w"].split())]  # TTS sometimes merges two words into one timing
    toks = text.split(); assert len(toks) == len(w), (toks, [x["w"] for x in w])
    for x, tok in zip(w, toks): words.append({"w": tok, "s": round(t + x["s"] - lead, 3), "e": round(t + x["e"] - lead, 3), "brk": tok[-1] in ".,!?"})
    parts.append((t, a / np.abs(a).max() * 0.85)); t += len(a) / SR + 0.22
dur = round(t + 0.1, 2); N = int(dur * SR)
vo = np.zeros(N)
for s, a in parts: i = int(s * SR); vo[i:i + len(a)] += a[:N - i]

def at(word, n=0): return [x["s"] for x in words if x["w"].strip(".,?!").lower() == word][n]
# --- music: low tense synth bed, ~12 dB under the voice; hard cut on "out" (blackout), back on "then he flew" ---
tt = np.arange(N) / SR
saw = lambda f: 2 * ((tt * f) % 1) - 1
pad = sum(saw(f) for f in (55, 55.4, 82.4, 110.3)) * (0.6 + 0.4 * np.sin(2 * np.pi * tt / 8))
pad = filt(pad, 420, "low")
beat = np.zeros(N); pulse = np.sin(2 * np.pi * 48 * np.arange(int(0.25 * SR)) / SR) * np.exp(-np.arange(int(0.25 * SR)) / SR / 0.06)
for k in np.arange(0.2, dur, 1.25):  # slow heartbeat, two thumps
    for d, g in ((0, 1), (0.28, 0.6)):
        i = int((k + d) * SR); beat[i:i + len(pulse)] += g * pulse[:N - i]
music = pad / np.abs(pad).max() * 0.7 + beat * 0.5
music = music / np.abs(music).max() * 10 ** (-12 / 20)
m0 = at("but", 1) - 0.45  # "But this morning...": music drops out, stays out
music[int(m0 * SR):] = 0; m1 = dur

# --- 2 SFX: the roof door banging open, the flash when the cap comes off ---
rng = np.random.default_rng(3); sfx = np.zeros(N)
tb = np.arange(int(0.7 * SR)) / SR
bang = (filt(rng.standard_normal(len(tb)), 900, "low") * np.exp(-tb / 0.07) + 0.8 * np.sin(2 * np.pi * 62 * tb) * np.exp(-tb / 0.12)); bang /= np.abs(bang).max()
d0 = at("burst") - 0.25; i = int(d0 * SR); sfx[i:i + len(bang)] += 0.6 * bang
tf = np.arange(int(2.0 * SR)) / SR
swell = filt(rng.standard_normal(len(tf)), [600, 7000], "bp") * np.clip(tf / 0.18, 0, 1) * np.exp(-np.maximum(tf - 0.18, 0) / 0.5)
boom = np.sin(2 * np.pi * (90 - 40 * np.clip(tf / 0.5, 0, 1)) * tf) * np.exp(-np.maximum(tf - 0.15, 0) / 0.45) * np.clip(tf / 0.15, 0, 1)
flash = swell / np.abs(swell).max() + 0.8 * boom; flash /= np.abs(flash).max()
k0 = at("took", 0) + 0.3; i = int(k0 * SR); sfx[i:i + len(flash)] += 0.55 * flash

mix = vo * 0.9 + music + sfx; mix /= max(1, np.abs(mix).max() / 0.95)
raw = A / "mix_raw.f32"; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5,volume=1.5dB", "-ar", str(SR), "-ac", "2", str(A / "mix.wav")], check=True)
raw.unlink()
json.dump({"duration": dur, "words": words, "mute": [round(m0, 3), round(m1, 3)], "flash": round(k0, 3), "door": round(d0, 3)}, open(HERE / "cues.json", "w"), indent=1)
assert 85 < dur < 125, dur
print("duration", dur, "mute", m0, m1); print(" ".join(f'{x["w"]}@{x["s"]}' for x in words))
