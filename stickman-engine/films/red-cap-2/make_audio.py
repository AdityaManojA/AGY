"""The Red Cap, Part 2: calm VO + a low synth bed (hard cut on the last line) + 2 SFX (poster flap, door creak) -> audio/mix.wav and cues.json."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent; A = HERE / "audio"; SR = 48000
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
VOICE, RATE = "en-US-AndrewNeural", "+5%"
SEGS = [  # (kind, text); quotes left out so word counts match the TTS word timings
    ("vo", "In this world, powers live in hats. Last night, every hat in town went dark."),
    ("vo", "And by breakfast, every poster in town had my face on it."),
    ("gap", 0.25),
    ("vo", "Wanted. The boy in the red cap."),
    ("vo", "My name is Milo. And I didn't steal anyone's power."),
    ("gap", 0.3),
    ("vo", "I think."),
    ("vo", "I couldn't take the cap off. I tried. It just glowed. Warm, like a radiator."),
    ("vo", "The fire kids couldn't light a match. The flying kids took the stairs."),
    ("vo", "The mailman sorted letters by hand. He cried a little."),
    ("gap", 0.3),
    ("vo", "I hid in the old tower. Two hundred floors, and nobody takes the stairs."),
    ("vo", "In the basement, behind a crate, there was a door with my dad's name on it."),
    ("vo", "Inside, a workshop. Hats everywhere. And on the wall, newspaper clippings."),
    ("vo", "Captain Comet saves the city. Captain Comet saves the city again."),
    ("vo", "And under every one, in my dad's handwriting, one word."),
    ("gap", 0.4),
    ("vo", "Stolen."),
    ("gap", 0.3),
    ("vo", "Next to them, smaller clippings. Fire kid goes missing. Flying kid goes missing."),
    ("vo", "A hundred kids. A hundred powers. One helmet."),
    ("gap", 0.3),
    ("vo", "Captain Comet never had a power. He took them."),
    ("vo", "On the workbench, a note."),
    ("vo", "Milo. The red cap has no power of its own. It holds them."),
    ("vo", "Every power in town, safe, until you take it off."),
    ("vo", "He can't steal what you're holding. Don't give it to him. Love, Dad."),
    ("gap", 0.4),
    ("vo", "Through the basement window, I saw the whole town gathering outside the tower."),
    ("vo", "Every kid. Every parent. Every dark hat."),
    ("vo", "And floating above them, Captain Comet, his helmet dark for the first time in his life."),
    ("vo", "Give me the boy, he said, and I'll give you back your powers."),
    ("gap", 0.4),
    ("vo", "And the whole town started walking toward the door."),
    ("gap", 2.2),  # end card: PART 3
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
    rate = "+0%" if text.startswith(("Milo.", "Every power", "He can")) else RATE  # Dad's note, slower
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
m0 = at("started") - 0.45  # "And the whole town started walking": music drops out, stays out
music[int(m0 * SR):] = 0; m1 = dur

# --- 2 SFX: the poster flapping in the wind, the workshop door creaking open ---
rng = np.random.default_rng(3); sfx = np.zeros(N)
tf = np.arange(int(0.9 * SR)) / SR
flap = filt(rng.standard_normal(len(tf)), [300, 3000], "bp") * (0.35 + 0.65 * np.abs(np.sin(2 * np.pi * 7 * tf))) * np.exp(-tf / 0.4); flap /= np.abs(flap).max()
k0 = at("wanted") - 0.15; i = int(k0 * SR); sfx[i:i + len(flap)] += 0.45 * flap
tc = np.arange(int(1.1 * SR)) / SR
creak = np.sign(np.sin(2 * np.pi * (180 + 70 * np.sin(2 * np.pi * 1.3 * tc)) * tc)) * filt(np.abs(rng.standard_normal(len(tc))), 40, "low")
creak = filt(creak, [250, 2200], "bp") * np.sin(np.pi * tc / tc[-1]); creak /= np.abs(creak).max()
d0 = at("inside") - 0.9; i = int(d0 * SR); sfx[i:i + len(creak)] += 0.4 * creak

mix = vo * 0.9 + music + sfx; mix /= max(1, np.abs(mix).max() / 0.95)
raw = A / "mix_raw.f32"; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5,volume=1.5dB", "-ar", str(SR), "-ac", "2", str(A / "mix.wav")], check=True)
raw.unlink()
json.dump({"duration": dur, "words": words, "mute": [round(m0, 3), round(m1, 3)], "flap": round(k0, 3), "door": round(d0, 3)}, open(HERE / "cues.json", "w"), indent=1)
assert 85 < dur < 125, dur
print("duration", dur, "mute", m0, m1); print(" ".join(f'{x["w"]}@{x["s"]}' for x in words))
