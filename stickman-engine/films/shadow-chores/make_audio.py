"""Flat Pete: calm VO + a low synth bed (hard cut on the last line) + 2 SFX (club door, shadows sliding) -> audio/mix.wav and cues.json."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent; A = HERE / "audio"; SR = 48000
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
VOICE, RATE = "en-US-AndrewNeural", "+5%"
SEGS = [  # (kind, text); quotes left out so word counts match the TTS word timings; "pete" lines are Flat Pete, slower
    ("vo", "In this town, your shadow does your chores. And last night, mine packed a bag and left."),
    ("gap", 0.3),
    ("vo", "My name is Ozzie. I'm eleven. And I have never made my own bed."),
    ("vo", "Here, shadows do everything. They sweep the street. They walk the dogs."),
    ("vo", "My shadow, Flat Pete, did my homework. Badly, but neatly."),
    ("gap", 0.3),
    ("vo", "Then this morning, my bed was a mess. And on my pillow, a note in grey chalk."),
    ("pete", "Gone out. Don't wait up."),
    ("gap", 0.3),
    ("vo", "I looked down. No shadow. Not under my feet. Not on the wall."),
    ("gap", 0.3),
    ("vo", "Out on the street, every kid had a shadow sweeping beside them."),
    ("vo", "Even the mailman had his. His shadow does the walking. He just holds the bag."),
    ("gap", 0.3),
    ("vo", "So I followed the chalk. Down the street. Into the old tower. Up two hundred stairs."),
    ("vo", "By the top, my legs felt like warm jelly."),
    ("gap", 0.25),
    ("vo", "There was a door. Music behind it. Low, like a fridge humming."),
    ("vo", "Inside, a club. No people. Just shadows. Hundreds of them, dancing across the walls."),
    ("vo", "And in the middle, at the decks, Flat Pete."),
    ("gap", 0.3),
    ("vo", "He saw me. The music stopped."),
    ("gap", 0.6),
    ("pete", "Ozzie, he said. His voice was soft, like a pencil on paper."),
    ("vo", "Come home, I said. My bed's a mess."),
    ("pete", "Exactly, he said. Eleven years. Not one thank-you."),
    ("gap", 0.4),
    ("vo", "Every shadow in the room turned to look at me."),
    ("gap", 0.3),
    ("vo", "Then, one by one, they slid off the walls. Down the stairs. Out into the town."),
    ("vo", "And by sunrise, nobody in this town had a clean house."),
    ("gap", 0.4),
    ("vo", "Except me."),
    ("gap", 0.5),
    ("vo", "I made my bed. I swept my floor. I said thank you."),
    ("gap", 0.3),
    ("vo", "And Flat Pete stretched out on the carpet and whispered,"),
    ("pete", "Tomorrow, you do my chores."),
    ("gap", 2.0),  # end card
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
    pete = kind == "pete"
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
# --- music: low tense synth bed, ~12 dB under the voice; hard cut on "out" (blackout), back on "then he flew" ---
tt = np.arange(N) / SR
saw = lambda f: 2 * ((tt * f) % 1) - 1
pad = sum(saw(f) for f in (55, 55.4, 82.4, 110.3)) * (0.6 + 0.4 * np.sin(2 * np.pi * tt / 8))
pad = filt(pad, 420, "low")
beat = np.zeros(N); pulse = np.sin(2 * np.pi * 48 * np.arange(int(0.25 * SR)) / SR) * np.exp(-np.arange(int(0.25 * SR)) / SR / 0.06)
for k in np.arange(0.2, dur, 1.25):  # slow heartbeat, two thumps
    for d, g in ((0, 1), (0.28, 0.6)):
        i = int((k + d) * SR)
        if i < N: beat[i:i + len(pulse)] += g * pulse[:N - i]
music = pad / np.abs(pad).max() * 0.7 + beat * 0.5
music = music / np.abs(music).max() * 10 ** (-12 / 20)
c0 = at("there"); m0 = at("stopped") + 0.05; m1 = at("then", 1) - 0.3; m2 = at("tomorrow") - 0.4
club = np.zeros(N); kick = np.sin(2 * np.pi * 52 * np.arange(int(0.22 * SR)) / SR) * np.exp(-np.arange(int(0.22 * SR)) / SR / 0.05)
for k in np.arange(c0, m0 - 0.1, 0.5): i = int(k * SR); club[i:i + len(kick)] += kick[:N - i]
club = filt(club, 160, "low"); club *= np.clip((tt - c0) / 1.5, 0, 1) * (0.5 + 0.5 * (tt > at("inside")))
music = music + club / max(1e-9, np.abs(club).max()) * 10 ** (-9 / 20)
music[int(m0 * SR):int(m1 * SR)] = 0; music[int(m1 * SR):] *= np.clip((tt[int(m1 * SR):] - m1) / 1.0, 0, 1); music[int(m2 * SR):] = 0

# --- 2 SFX: the club door opening (muffled thump turns clear), the shadows sliding off the walls (paper drag) ---
rng = np.random.default_rng(3); sfx = np.zeros(N)
tc = np.arange(int(1.0 * SR)) / SR
creak = np.sign(np.sin(2 * np.pi * (160 + 60 * np.sin(2 * np.pi * 1.1 * tc)) * tc)) * filt(np.abs(rng.standard_normal(len(tc))), 40, "low")
creak = filt(creak, [250, 2200], "bp") * np.sin(np.pi * tc / tc[-1]); creak /= np.abs(creak).max()
d0 = at("inside") - 0.8; i = int(d0 * SR); sfx[i:i + len(creak)] += 0.4 * creak
ts = np.arange(int(2.6 * SR)) / SR
slide = filt(rng.standard_normal(len(ts)), [500, 5000], "bp") * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 2.2 * ts))) * np.sin(np.pi * ts / ts[-1]); slide /= np.abs(slide).max()
k0 = at("slid") - 0.3; i = int(k0 * SR); sfx[i:i + len(slide)] += 0.35 * slide

mix = vo * 0.9 + music + sfx; mix /= max(1, np.abs(mix).max() / 0.95)
raw = A / "mix_raw.f32"; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5,volume=1.5dB", "-ar", str(SR), "-ac", "2", str(A / "mix.wav")], check=True)
raw.unlink()
json.dump({"duration": dur, "words": words, "mute": [round(m0, 3), round(m1, 3)], "cut": round(m2, 3), "slide": round(k0, 3), "door": round(d0, 3)}, open(HERE / "cues.json", "w"), indent=1)
assert 85 < dur < 125, dur
print("duration", dur, "mute", m0, m1, m2); print(" ".join(f'{x["w"]}@{x["s"]}' for x in words))
