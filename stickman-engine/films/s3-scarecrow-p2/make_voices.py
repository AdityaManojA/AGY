"""THE FOURTH SCARECROW Part 2: acted lines with open local models only.
Chatterbox (MIT) acts each line from a Kokoro (Apache-2.0) reference voice; faster-whisper (MIT) checks the words,
and a line is retaken with a new seed until Whisper hears exactly what was written.
Run: uv run -q --python 3.11 --with chatterbox-tts --with "setuptools<81" --with soundfile --with faster-whisper python -I films/s3-scarecrow-p2/make_voices.py [shot ...]"""
import re, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf, torch
from chatterbox.tts import ChatterboxTTS
from faster_whisper import WhisperModel

HERE = Path(__file__).parent
OUT = HERE / "audio" / "vo"; OUT.mkdir(parents=True, exist_ok=True)
REF = {k: str(HERE / "audio" / f"ref_{v}.wav") for k, v in {"ME": "me", "JUNE": "june", "GRANDPA_IN": "grandpa", "GRANDPA_OUT": "grandpa"}.items()}
LIFT = {"ME": 1.04, "JUNE": 1.04, "GRANDPA_IN": 0.97, "GRANDPA_OUT": 0.97}
SR = 48000

# shot, speaker, spoken text, exaggeration, cfg_weight
LINES = [
    (1, "ME", "Okay. It's locked. It's locked.", 0.95, 0.35),
    (2, "GRANDPA_IN", "Good. Now come away from the door.", 0.5, 0.3),
    (3, "JUNE", "Grandpa... why are you sitting in the dark?", 0.8, 0.35),
    (4, "GRANDPA_IN", "Don't look out the window, June.", 0.6, 0.25),
    (6, "ME", "The posts... they're all empty.", 0.9, 0.3),
    (8, "GRANDPA_OUT", "Kids? It's me. Open up, it's getting cold.", 0.6, 0.45),
    (9, "GRANDPA_IN", "Count the knocks.", 0.55, 0.25),
    (11, "JUNE", "Four. There's four.", 0.9, 0.35),
    (12, "GRANDPA_IN", "There were always three of us out there.", 0.7, 0.25),
    (13, "JUNE", "Grandpa... there's straw in your sleeve.", 1.0, 0.3),
    (14, "ME", "Which one of you is real?", 1.15, 0.3),
]
NUM = {"1": "one", "2": "two", "3": "three", "4": "four"}
norm = lambda s: " ".join(NUM.get(w, w) for w in re.sub(r"[^a-z0-9' ]", " ", s.lower()).split())

tts = ChatterboxTTS.from_pretrained(device="mps" if torch.backends.mps.is_available() else "cpu")
asr = WhisperModel("small.en", device="cpu", compute_type="int8")


def take(text, spk, ex, cfg, seed):
    torch.manual_seed(seed)
    w = tts.generate(text, audio_prompt_path=REF[spk], exaggeration=ex, cfg_weight=cfg, temperature=0.8).squeeze(0).cpu().numpy()
    raw, out = OUT / "_raw.wav", OUT / "_take.wav"
    sf.write(raw, w, tts.sr)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", f"asetrate={int(tts.sr * LIFT[spk])},atempo={1 / LIFT[spk]:.5f},aresample={SR}", "-ac", "1", str(out)], check=True)
    a, _ = sf.read(out); raw.unlink(); out.unlink()
    return a / (np.abs(a).max() + 1e-9) * 0.9


def heard(a):
    p = OUT / "_asr.wav"; sf.write(p, a, SR)
    segs, _ = asr.transcribe(str(p), beam_size=5); p.unlink()
    return norm(" ".join(s.text for s in segs))


only = {int(x) for x in sys.argv[1:]}
for sid, spk, text, ex, cfg in LINES:
    if only and sid not in only: continue
    want = norm(text.replace("...", " "))
    for k in range(20):
        a = take(text, spk, ex, cfg, 9000 + sid * 100 + k)
        h = heard(a)
        if h == want:
            sf.write(OUT / f"shot_{sid:02d}.wav", a, SR); print(sid, spk, "ok take", k, round(len(a) / SR, 2), "s"); break
    else:
        print(sid, "NO MATCH, last heard:", repr(h))
