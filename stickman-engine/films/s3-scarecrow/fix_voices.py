"""Retake lines until Whisper (faster-whisper, open) hears the intended words. Chatterbox invents words on one-word lines,
so the count (shots 4-6) is one take of 'One... Two... Three...' split at its pauses.
Run: uv run -q --python 3.11 --with chatterbox-tts --with "setuptools<81" --with soundfile --with faster-whisper python -I films/s3-scarecrow/fix_voices.py"""
import re, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf, torch
from chatterbox.tts import ChatterboxTTS
from faster_whisper import WhisperModel

HERE = Path(__file__).parent
OUT = HERE / "audio" / "vo2"
REF = {"ME": HERE / "audio" / "ref_me.wav", "JUNE": HERE / "audio" / "ref_june.wav"}
SR = 48000
NUM = {"1": "one", "2": "two", "3": "three", "4": "four"}
norm = lambda s: " ".join(NUM.get(w, w) for w in re.sub(r"[^a-z0-9' ]", " ", s.lower()).split())

tts = ChatterboxTTS.from_pretrained(device="mps" if torch.backends.mps.is_available() else "cpu")
asr = WhisperModel("small.en", device="cpu", compute_type="int8")


def take(text, spk, ex, cfg, seed):
    torch.manual_seed(seed)
    w = tts.generate(text, audio_prompt_path=str(REF[spk]), exaggeration=ex, cfg_weight=cfg, temperature=0.8).squeeze(0).cpu().numpy()
    raw = OUT / "_raw.wav"; sf.write(raw, w, tts.sr)
    out = OUT / "_take.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", f"asetrate={int(tts.sr * 1.04)},atempo={1 / 1.04:.5f},aresample={SR}", "-ac", "1", str(out)], check=True)
    raw.unlink()
    a, _ = sf.read(out); out.unlink()
    return a / (np.abs(a).max() + 1e-9) * 0.9


def heard(a):
    sf.write(OUT / "_asr.wav", a, SR)
    segs, _ = asr.transcribe(str(OUT / "_asr.wav"), beam_size=5)
    (OUT / "_asr.wav").unlink()
    return norm(" ".join(s.text for s in segs))


def retake(sid, spk, text, want, ex, cfg, tries=12):
    for k in range(tries):
        a = take(text, spk, ex, cfg, 5000 + sid * 100 + k)
        h = heard(a)
        print(sid, k, repr(h))
        if h == want:
            sf.write(OUT / f"shot_{sid:02d}.wav", a, SR); return True
    print(sid, "NO MATCH"); return False


ONLY = set(sys.argv[1:])
# The count: one take, split into the three words at the two longest silences.
for k in (range(16) if not ONLY or "count" in ONLY else []):
    a = take("One...... two...... three......", "ME", 0.45, 0.4, 7000 + k)
    if heard(a) != "one two three": print("count", k, "miss"); continue
    env = np.convolve(np.abs(a), np.ones(960) / 960, "same") > 0.03
    runs, i = [], 0  # (start, end) of voiced runs
    while i < len(env):
        if env[i]:
            j = i
            while j < len(env) and env[j]: j += 1
            runs.append((i, j)); i = j
        else: i += 1
    runs = [r for r in runs if r[1] - r[0] > 0.08 * SR]
    if len(runs) != 3: print("count", k, "runs", len(runs)); continue
    pad = int(0.04 * SR)
    words = [a[max(0, s - pad):e + pad] for s, e in runs]
    if [heard(w) for w in words] != ["one", "two", "three"]: print("count", k, "split miss"); continue
    for sid, w in zip((4, 5, 6), words): sf.write(OUT / f"shot_{sid:02d}.wav", w / np.abs(w).max() * 0.9, SR)
    print("count ok", k); break

LINES = {
    "7": ("JUNE", "There's... four.", "there's four", 0.8, 0.4),
    "13": ("JUNE", "I blinked... I'm sorry, I blinked!", "i blinked i'm sorry i blinked", 0.9, 0.35),
    "16": ("JUNE", "But... Grandpa's in the field.", "but grandpa's in the field", 1.0, 0.3),
}
for sid, args in LINES.items():
    if not ONLY or sid in ONLY: retake(int(sid), *args, tries=20)
