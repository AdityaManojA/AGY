"""Party Town: VO + CLICK-CLACK chant (take B) + an original 144 BPM party bed + 2 SFX -> audio/full_mix.wav and cues.json."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent; A = HERE / "audio"; SR = 48000
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
VOICE, RATE = "en-US-AndrewNeural", "+15%"
SEGS = [  # (kind, text); quotes left out of the text so word counts match the TTS word timings
    ("vo", "In this town, everybody goes out partying. Except me."),
    ("chant", None),
    ("vo", "They party on weekdays. They party on weekends. They party at the library."),
    ("vo", "Me? I knit. And one night, my knitting saves four hundred people."),
    ("vo", "Five a.m. finger stretches. Two hundred rows before breakfast."),
    ("chant", None),
    ("vo", "Knit, knit, done. Three minutes. Too slow."),
    ("vo", "I knitted the dog a sweater. The cat a sweater. The mailman a sweater."),
    ("vo", "The mailman is fine. The mailman is cosy."),
    ("chant", None),
    ("vo", "Knit, knit. Ten seconds. I can't see my own needles."),
    ("vo", "Then came the party crew tryouts. The bouncer said, show me your moves. I knitted. The music got louder. I knitted. The bouncer went home. I knitted."),
    ("vo", "Next day, one question. Can you dance?"),
    ("vo", "I have never danced. Rejected."),
    ("vo", "But on New Year's Eve, at the biggest party of the year, on the frozen lake, the heaters break. Four hundred people. Party clothes. Minus twenty."),
    ("silence", "Shivering."),
    ("vo", "Then, a sound from my porch."),
    ("chant", None), ("chant", None), ("chant", None),
    ("vo", "One scarf. Four hundred people long."),
    ("vo", "The whole town, warm. The music comes back. The bouncer finds me, in my sweater. Can you dance?"),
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

chant = load(A / "chant_B.wav"); chant /= np.abs(chant).max()  # the approved take, reused identically every time
t = 0.15; words = []; chants = []; parts = []; mute = []
for i, (kind, text) in enumerate(SEGS):
    if kind == "chant":
        parts.append((t, chant * 1.12)); chants.append(round(t, 3)); t += len(chant) / SR + 0.12; continue  # ~3 dB over the voice after the VO's 0.85 scale
    if kind == "gap": t += text; continue
    if kind == "silence": t += 0.3; mute.append(t - 0.3)  # music cuts just before "Shivering."
    mp3 = A / "vo" / f"seg_{i}.mp3"  # cache keyed by index: delete audio/vo/seg_* if SEGS changes
    rate = "-15%" if kind == "silence" else RATE
    if not mp3.exists(): subprocess.run([sys.executable, str(VOICE_PY), VOICE, rate, "+0Hz", str(mp3), text], check=True)
    a = load(mp3); w = json.loads(mp3.with_suffix(".words.json").read_text())
    lead = np.where(np.abs(a) > 0.01)[0][0] / SR; a = trim(a)
    toks = text.split(); assert len(toks) == len(w), (toks, [x["w"] for x in w])
    for x, tok in zip(w, toks): words.append({"w": tok, "s": round(t + x["s"] - lead, 3), "e": round(t + x["e"] - lead, 3), "brk": tok[-1] in ".,!?"})
    parts.append((t, a / np.abs(a).max() * 0.85)); t += len(a) / SR + (0.5 if kind == "silence" else 0.12)
dur = round(t + 0.1, 2); N = int(dur * SR)
vo = np.zeros(N)
for s, a in parts: i = int(s * SR); vo[i:i + len(a)] += a[:N - i]

# --- music: the reference reel's own bed (same as Spin Town), 144 BPM; may get muted on upload, fix = Instagram "Use audio" ---
BEAT = 60 / 144; rng = np.random.default_rng(7)
def tone(f, d, decay):
    tt = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * f * tt) * np.exp(-tt / decay)
music = load(HERE.parent / "spin-town" / "audio" / "music_ref.wav")[:N]; music = np.pad(music, (0, N - len(music)))
music = music / (np.abs(music).max() + 1e-9) * 10 ** (-7 / 20)  # bed ~7 dB under the voice
m0, m1 = int(mute[0] * SR), int(chants[3] * SR); music[m0:m1] = 0  # hard cut for "Shivering.", back on the first porch CLICK-CLACK; no end fade (loop)

# --- 2 SFX only: needles clicking on "I knit.", heaters sputtering out on "heaters" ---
def at(word, n=0): return [x["s"] for x in words if x["w"].strip(".,?!").lower() == word][n]
sfx = np.zeros(N)
s0 = at("knit")
for k in range(6):  # quick needle clicks, alternating bright/low
    f = 3150 if k % 2 == 0 else 1900; x = filt(tone(f, 0.04, 0.008) + 0.5 * rng.standard_normal(int(0.04 * SR)) * np.exp(-np.arange(int(0.04 * SR)) / SR / 0.002), 900, "hp")
    i = int((s0 + k * BEAT / 2) * SR); sfx[i:i + len(x)] += 0.3 * x / np.abs(x).max()
h0 = at("heaters"); L = int(1.0 * SR); tt = np.arange(L) / SR
gate = (np.sin(2 * np.pi * (6 + 10 * tt) * tt) > 0.2 - tt).astype(float)  # flame stutters, then stops
fl = filt(rng.standard_normal(L), [200, 2500], "bp") * gate * np.exp(-tt / 0.6)
i = int(h0 * SR); sfx[i:i + L] += 0.35 * fl / np.abs(fl).max()

mix = vo * 0.9 + music * 0.6 + sfx; mix /= max(1, np.abs(mix).max() / 0.95)
raw = A / "mix_raw.f32"; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5,volume=1.5dB", "-ar", str(SR), "-ac", "2", str(A / "full_mix.wav")], check=True)
raw.unlink()  # volume=1.5dB: one-pass loudnorm lands ~1.5 dB short of -14
json.dump({"duration": dur, "words": words, "chants": chants, "mute": [round(mute[0], 3), chants[3]]}, open(HERE / "cues.json", "w"), indent=1)
assert len(chants) == 6 and 50 < dur < 66, (len(chants), dur)
print("duration", dur, "chants", chants, "mute", mute[0]); print(" ".join(f'{x["w"]}@{x["s"]}' for x in words))
