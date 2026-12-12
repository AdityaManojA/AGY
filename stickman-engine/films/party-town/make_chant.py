"""Build the CLICK-CLACK chant: two shouted words locked to a 144 BPM grid, each with a needle hit on the word onset.
Writes audio/chant_A.wav (narrator only) and audio/chant_B.wav (narrator + gang double), plus preview_*.wav in context."""
import subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent; A = HERE / "audio"; SR = 48000
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
BEAT = 60 / 144; GAP = BEAT * 0.75  # CLACK lands a dotted eighth after CLICK: tight, but both words stay clear
(A / "vo").mkdir(parents=True, exist_ok=True)

def tts(voice, rate, pitch, text, name):
    out = A / "vo" / f"{name}.mp3"
    if not out.exists():
        subprocess.run([sys.executable, str(VOICE_PY), voice, rate, pitch, str(out), text], check=True)
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(out), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
    a = np.frombuffer(r.stdout, np.float32).copy()
    i = np.where(np.abs(a) > 0.02 * np.abs(a).max())[0]
    a = a[i[0]:i[-1] + 1]
    return a / np.abs(a).max()

def hp(a, f): return sosfilt(butter(2, f, "hp", fs=SR, output="sos"), a)

def needle(freqs, dur=0.06, seed=0):
    """Two knitting needles striking: a noise transient plus a few fast-decaying metal partials."""
    t = np.arange(int(dur * SR)) / SR; rng = np.random.default_rng(seed)
    hit = rng.standard_normal(len(t)) * np.exp(-t / 0.002)
    ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, d in freqs)
    x = hp(hit * 0.6 + ring, 900)
    return x / np.abs(x).max()

CLICK = needle([(3150, .012), (5200, .008), (7400, .005)], seed=1)   # bright, short
CLACK = needle([(1750, .018), (2650, .012), (4100, .007)], seed=2)   # lower, fuller

def word(lead, doubles):
    v = lead.copy()
    for d, g in doubles: v[:len(d)] += g * d[:len(v)]
    v = np.tanh(1.3 * hp(v, 110))  # light drive only: heavier tanh made the TTS sound clipped
    return v / np.abs(v).max()

def chant(gang):
    c1, c2 = tts("en-US-AndrewNeural", "-5%", "+25Hz", "CLICK!", "click"), tts("en-US-AndrewNeural", "-5%", "+20Hz", "CLACK!", "clack")
    if gang:
        c1 = word(c1, [(tts("en-GB-RyanNeural", "-5%", "-10Hz", "CLICK!", "click_g"), .45)])
        c2 = word(c2, [(tts("en-GB-RyanNeural", "-5%", "-15Hz", "CLACK!", "clack_g"), .45)])
    else:
        c1, c2 = word(c1, []), word(c2, [])
    t2 = max(GAP, len(c1) / SR + 0.02)
    out = np.zeros(int((t2 + len(c2) / SR + 0.15) * SR))
    for w, s, n in ((c1, 0.0, CLICK), (c2, t2, CLACK)):
        i = int(s * SR); out[i:i + len(w)] += 0.8 * w; out[i:i + len(n)] += 0.55 * n
    for d, g in ((0.017, .22), (0.031, .14), (0.053, .08)):  # small room so it reads as a shout, not a dry TTS line
        k = int(d * SR); out[k:] += g * out[:-k].copy()
    return out / np.abs(out).max() * 0.89, t2  # peak -1 dBFS

def save(a, p):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", str(p)], input=a.astype(np.float32).tobytes(), check=True)

line = tts("en-US-AndrewNeural", "+15%", "+0Hz", "Two hundred rows before breakfast.", "ctx")
for tag, gang in (("A", False), ("B", True)):
    c, t2 = chant(gang)
    save(c, A / f"chant_{tag}.wav")
    pre = np.concatenate([0.7 * line, np.zeros(int(0.12 * SR)), c, np.zeros(int(0.3 * SR))])
    save(pre, A / f"preview_{tag}.wav")
    assert 0.2 < t2 < 0.6 and len(c) / SR < 1.5, (t2, len(c) / SR)
    print(tag, "CLACK at", round(t2, 3), "s, length", round(len(c) / SR, 3), "s")
