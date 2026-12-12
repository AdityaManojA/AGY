"""The Red Cap, Part 1: calm VO + a low synth bed (hard cut at the blackout) + 2 SFX (window knock, power-out thud) -> audio/mix.wav and cues.json."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent; A = HERE / "audio"; SR = 48000
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
VOICE, RATE = "en-US-AndrewNeural", "+5%"
SEGS = [  # (kind, text); quotes left out so word counts match the TTS word timings
    ("vo", "In this world, powers live in hats. Whoever wears the hat, has the power."),
    ("vo", "And last night, the number one hero in the world landed on my roof, and asked to borrow mine."),
    ("vo", "My name is Milo. I'm twelve. And my hat doesn't do anything."),
    ("vo", "On your twelfth birthday, you get your hat. Fire hats. Flying hats."),
    ("vo", "My best friend Jade got a hat that makes her invisible. She's been late to school ever since."),
    ("vo", "I got a red cap. From a box in the attic, with my dad's name on it."),
    ("vo", "No glow. No sparks. Nothing."),
    ("vo", "The whole town laughed. Even the mailman. And his hat only sorts letters."),
    ("gap", 0.3),
    ("vo", "Then, at midnight, something knocked on my window."),
    ("vo", "Gold light. A gold helmet. Captain Comet. A hundred powers. Never lost a fight."),
    ("vo", "Nice cap, he said. Where did you get it?"),
    ("vo", "My dad, I said. He's gone."),
    ("vo", "He smiled. I'll trade you. My helmet for your cap. Any power you want."),
    ("vo", "Every kid in town would say yes."),
    ("gap", 0.35),
    ("vo", "I said no."),
    ("gap", 0.3),
    ("vo", "He stopped smiling. He reached for my head."),
    ("vo", "The moment his fingers touched my cap, every light in town went out."),
    ("vo", "Every street lamp. Every window. Every hat. Every glow in the whole town, gone."),
    ("gap", 0.4),
    ("vo", "Except one. Mine."),
    ("vo", "My cap was glowing red."),
    ("vo", "Captain Comet pulled his hand back like it burned, and he whispered,"),
    ("vo", "Your father hid that from me for twelve years."),
    ("gap", 0.3),
    ("vo", "Then he flew away. And in the dark, I could hear the whole town waking up without their powers."),
    ("gap", 2.2),  # end card: PART 2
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
    rate = "-5%" if text.startswith("Your father") else RATE  # the whisper, slower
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
m0, m1 = at("out"), at("then", 1)
music[int(m0 * SR):int(m1 * SR)] = 0
ramp = int(1.5 * SR); music[int(m1 * SR):int(m1 * SR) + ramp] *= np.linspace(0, 1, ramp)[:N - int(m1 * SR)]

# --- 2 SFX: three knocks on the window, the power-out thud ---
rng = np.random.default_rng(3); sfx = np.zeros(N)
tk = np.arange(int(0.09 * SR)) / SR
knock = (filt(rng.standard_normal(len(tk)), [150, 1200], "bp") + 0.6 * np.sin(2 * np.pi * 190 * tk)) * np.exp(-tk / 0.018); knock /= np.abs(knock).max()
k0 = at("knocked") + 0.25
for d in (0, 0.22, 0.44): i = int((k0 + d) * SR); sfx[i:i + len(knock)] += 0.55 * knock
th = np.arange(int(1.4 * SR)) / SR
thud = np.sin(2 * np.pi * (60 - 25 * th) * th) * np.exp(-th / 0.35) + 0.25 * filt(rng.standard_normal(len(th)), 300, "low") * np.exp(-th / 0.12)
thud /= np.abs(thud).max(); i = int(m0 * SR); sfx[i:i + len(thud)] += 0.8 * thud[:N - i]

mix = vo * 0.9 + music + sfx; mix /= max(1, np.abs(mix).max() / 0.95)
raw = A / "mix_raw.f32"; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5,volume=1.5dB", "-ar", str(SR), "-ac", "2", str(A / "mix.wav")], check=True)
raw.unlink()
json.dump({"duration": dur, "words": words, "mute": [round(m0, 3), round(m1, 3)], "knock": round(k0, 3)}, open(HERE / "cues.json", "w"), indent=1)
assert 80 < dur < 120, dur
print("duration", dur, "mute", m0, m1); print(" ".join(f'{x["w"]}@{x["s"]}' for x in words))
