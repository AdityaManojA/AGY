"""The Blindfold: calm VO + low synth bed (silence on "Pull", swell on the blue sky, hard cut on the last line) + 2 SFX (curse rumble, sky chime) -> audio/mix.wav and cues.json."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent; A = HERE / "audio"; SR = 48000
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
VOICE, RATE = "en-US-AndrewNeural", "+5%"
SEGS = [  # (kind, text); "haru" lines are Sensei Haru, slower and lower
    ("vo", "In this world, the strongest man alive wears a blindfold. Not to hide his eyes. To give everyone else a chance."),
    ("gap", 0.3),
    ("vo", "My name is Kenji. I'm his worst student."),
    ("vo", "He's called Sensei Haru. White hair, like a cloud that forgot to leave."),
    ("vo", "He eats cake for breakfast. He's never once been on time."),
    ("gap", 0.3),
    ("vo", "Our city is full of curses. Big grey things that hide in train stations and eat bad moods."),
    ("vo", "We fight them with homework. Haru fights them with one finger."),
    ("gap", 0.3),
    ("vo", "Once, he explained how his power works. It took eleven minutes. Nobody understood it. Not even the curse."),
    ("gap", 0.3),
    ("vo", "Why the blindfold? I asked him once."),
    ("haru", "Because if I look, he said, it's over too fast. And I like the fight."),
    ("gap", 0.3),
    ("vo", "Nobody's seen his eyes. Not the principal. Not the curses. Not even the cake shop lady."),
    ("gap", 0.3),
    ("vo", "Then one night, the biggest curse in the city woke up. Ten floors tall."),
    ("vo", "It sat on the train station like a cat on a keyboard."),
    ("vo", "The whole class froze. I dropped my sword. Twice."),
    ("gap", 0.3),
    ("vo", "Haru just yawned."),
    ("haru", "Kenji, he said. Want to see something?"),
    ("vo", "He handed me the end of the blindfold."),
    ("haru", "Pull."),
    ("gap", 0.4),
    ("vo", "I pulled."),
    ("gap", 0.3),
    ("clip", ("MQQi5EaMzbs.wav", 0.35, 9.6, [("Domain", 0.15), ("expansion.", 0.75)])),  # the real Gojo domain expansion SFX (YouTube clip)
    ("gap", 0.2),
    ("vo", "And for one second, the whole sky turned blue. Not night blue. Ocean blue."),
    ("vo", "The curse didn't fight. It just bowed. Then it was gone."),
    ("vo", "Everybody in this city saw it."),
    ("gap", 0.4),
    ("vo", "Except me."),
    ("gap", 0.5),
    ("vo", "Because the whole time, I wasn't looking at the curse. I was looking at his eyes."),
    ("vo", "And they were looking right back."),
    ("gap", 0.3),
    ("haru", "Now, Haru whispered, you're my student for real."),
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
    if kind == "clip":
        f, c0, c1, cw = text; a = load(A / "src" / f)[int(c0 * SR):int(c1 * SR)]
        for wtok, ws in cw: words.append({"w": wtok, "s": round(t + ws, 3), "e": round(t + ws + 0.5, 3), "brk": wtok[-1] in ".,!?"})
        clip_at = t; parts.append((t, a / np.abs(a).max() * 0.8)); t += len(a) / SR + 0.1; continue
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
e0 = at("once", 1) - 0.3; e1 = at("curse") + 0.9
dl = load(A / "src" / "Z8A3Fo-8zY4.wav")[int(6.1 * SR):int((6.1 + e1 - e0 + 1.0) * SR)]  # Delirious (JJK S2 OST), the "explanation" meme melody
dl = dl / np.abs(dl).max(); k = np.arange(len(dl)); dl *= np.clip(np.minimum(k / (0.25 * SR), (len(dl) - k) / (0.8 * SR)), 0, 1)
i = int(e0 * SR); music[i:i + len(dl)] *= 0.15; music[i:i + len(dl)] += dl[:N - i] * 10 ** (-10 / 20)
m0 = at("pull") - 0.2; m1 = clip_at + 7.2 - 0.35; m2 = at("now") - 0.4
music[int(m0 * SR):int(m1 * SR)] = 0; music[int(m1 * SR):] *= 1 + 0.8 * np.exp(-np.clip(tt[int(m1 * SR):] - m1, 0, None) / 2.5); music[int(m2 * SR):] = 0

# --- 2 SFX: the curse waking (sub rumble), the blue sky (bright chime shimmer) ---
rng = np.random.default_rng(3); sfx = np.zeros(N)
tr = np.arange(int(2.4 * SR)) / SR
rumble = filt(rng.standard_normal(len(tr)), 90, "low") * np.sin(np.pi * tr / tr[-1]) ** 0.5; rumble /= np.abs(rumble).max()
d0 = at("woke") - 0.2; i = int(d0 * SR); sfx[i:i + len(rumble)] += 0.6 * rumble[:N - i]
tc = np.arange(int(2.0 * SR)) / SR
chime = sum(np.sin(2 * np.pi * f * tc) for f in (880, 1318.5, 1760, 2637)) * np.exp(-tc / 0.7); chime /= np.abs(chime).max()
k0 = clip_at + 7.2 - 0.35  # flash on the clip impact; the clip carries its own sound

mix = vo * 0.9 + music + sfx; mix /= max(1, np.abs(mix).max() / 0.95)
raw = A / "mix_raw.f32"; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5,volume=1.5dB", "-ar", str(SR), "-ac", "2", str(A / "mix.wav")], check=True)
raw.unlink()
json.dump({"duration": dur, "words": words, "mute": [round(m0, 3), round(m1, 3)], "cut": round(m2, 3), "explain": [round(e0, 3), round(e1, 3)], "flash": round(k0, 3), "rumble": round(d0, 3)}, open(HERE / "cues.json", "w"), indent=1)
assert 70 < dur < 125, dur
print("duration", dur, "mute", m0, m1, m2); print(" ".join(f'{x["w"]}@{x["s"]}' for x in words))
