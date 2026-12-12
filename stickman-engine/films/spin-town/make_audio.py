"""Build the demo VO + chant + music mix and cues.json (word times for captions, chant times, shot anchors)."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
HERE = Path(__file__).parent; A = HERE / "audio"; SR = 48000
VOICE, RATE = "en-US-AndrewNeural", "+15%"
SEGS = [  # (kind, text) in order; chant = the one reused BOOM-CHA clip; v2 full 60 s script
    ("vo", "In this town, everybody dances. Except me."),
    ("vo", "They dance at weddings. At funerals. At the dentist."),
    ("vo", "Me? I spin. And one night, my spinning saves four hundred people."),
    ("vo", "Five a.m. hip stretches. Two hundred spins before breakfast."),
    ("chant", None),
    ("vo", "Spin, spin, stop. Three seconds. Too slow. I spun the chair. I spun the dog. I spun the mailman."),
    ("vo", "The mailman is fine. The mailman is dizzy."),
    ("chant", None),
    ("vo", "Spin, spin. One second. I can't see my own feet."),
    ("vo", "Then came the town audition. The judge pressed play. I spun. The song ended. I spun. The judge went home. I spun."),
    ("vo", "Next day, one question. Can you stop?"),
    ("vo", "I have never stopped. Rejected."),
    ("vo", "But on Saturday, at the biggest dance of the year, the power goes out. Four hundred people. Zero music."),
    ("silence", "Silence."),
    ("vo", "Then, a sound from my garage."),
    ("chant", None), ("chant", None), ("chant", None),
    ("vo", "I'm strapped to the town generator. Spinning. Like always."),
    ("vo", "The lights come back. The music comes back. The judge runs in. Can you stop?"),
    ("gap", 0.45),
    ("vo", "Never."),
    ("vo", "Which is why, in this town,"),
]
def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()
def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]; return a[idx[0]:idx[-1] + 1] if len(idx) else a
(A / "vo").mkdir(exist_ok=True)
chant_mp3 = A / "vo" / "chant.mp3"
if not chant_mp3.exists():
    subprocess.run([sys.executable, str(HERE / "voice.py"), VOICE, "-5%", "+25Hz", str(chant_mp3), "BOOM-CHA!"], check=True)
chant = trim(load(chant_mp3)); chant = chant / np.abs(chant).max()
t = 0.15; words = []; chants = []; parts = []; mute = []
for i, (kind, text) in enumerate(SEGS):
    if kind == "chant":
        parts.append((t, chant * 1.0)); chants.append(round(t, 3)); t += len(chant) / SR + 0.12; continue
    if kind == "gap": t += text; continue
    if kind == "silence": t += 0.3; mute.append(t - 0.3)  # music cuts just before "Silence."
    mp3 = A / "vo" / f"v2_{i}.mp3"
    rate = "-15%" if kind == "silence" else RATE
    if not mp3.exists(): subprocess.run([sys.executable, str(HERE / "voice.py"), VOICE, rate, "+0Hz", str(mp3), text], check=True)
    a = load(mp3); w = json.loads(mp3.with_suffix(".words.json").read_text())
    lead = np.where(np.abs(a) > 0.01)[0][0] / SR; a = trim(a)
    toks = text.split(); assert len(toks) == len(w), (toks, [x["w"] for x in w])
    for x, tok in zip(w, toks): words.append({"w": tok, "s": round(t + x["s"] - lead, 3), "e": round(t + x["e"] - lead, 3), "brk": tok[-1] in ".,!?"})
    parts.append((t, a / np.abs(a).max() * 0.85)); t += len(a) / SR + (0.5 if kind == "silence" else 0.12)
dur = round(t + 0.1, 2); N = int(dur * SR)
vo = np.zeros(N)
for s, a in parts: i = int(s * SR); vo[i:i + len(a)] += a[:N - i]
music = load(A / "music_ref.wav")[:N]; music = np.pad(music, (0, N - len(music)))
music = music / (np.abs(music).max() + 1e-9) * 10 ** (-7 / 20)  # bed ~7 dB under the voice
fade = np.ones(N)  # no fade at the end: the music runs into the loop (rule 6.3)
m0, m1 = int(mute[0] * SR), int(chants[2] * SR); music[m0:m1] = 0  # hard cut for SILENCE, back on the first garage BOOM-CHA
# 2 SFX only: a whoosh on the first "spin", a power-up hum on "The lights come back"
rng = np.random.default_rng(1); sfx = np.zeros(N)
def at(word, n=0): return [x["s"] for x in words if x["w"].strip(".,?!").lower() == word][n]
ws = int(at("spin") * SR); L = int(0.45 * SR); env = np.sin(np.linspace(0, np.pi, L)) ** 2
wh = np.convolve(rng.standard_normal(L), np.ones(30) / 30, "same") * env; sfx[ws:ws + L] += wh / np.abs(wh).max() * 0.35
hs = int(at("lights") * SR); L = int(1.2 * SR); tt = np.arange(L) / SR; f = 60 + 200 * (tt / 1.2) ** 2
hum = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, tt * 4) * np.exp(-np.maximum(0, tt - 0.9) * 8); sfx[hs:hs + L] += hum * 0.35
mix = (vo * 0.9 + music * 0.6 + sfx) * fade; mix /= max(1, np.abs(mix).max() / 0.95)
raw = A / "demo_raw.f32"; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5", "-ar", str(SR), "-ac", "2", str(A / "full_mix.wav")], check=True)
raw.unlink()
json.dump({"duration": dur, "words": words, "chants": chants, "mute": [round(mute[0], 3), chants[2]]}, open(HERE / "cues.json", "w"), indent=1)
print("duration", dur, "chants", chants); print(" ".join(f'{x["w"]}@{x["s"]}' for x in words))
