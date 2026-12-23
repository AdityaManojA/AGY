"""THE FOURTH SCARECROW Part 3: acted lines with open local models only.
Chatterbox (MIT) acts each line from a Kokoro (Apache-2.0) reference voice; faster-whisper (MIT) checks the words,
and a line is retaken with a new seed until Whisper hears exactly what was written.
Run: uv run -q --python 3.11 --with chatterbox-tts --with "setuptools<81" --with soundfile --with faster-whisper python -I films/s3-scarecrow-p3/make_voices.py [shot ...]"""
import re, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf, torch
from chatterbox.tts import ChatterboxTTS
from faster_whisper import WhisperModel

HERE = Path(__file__).parent
OUT = HERE / "audio" / "vo"; OUT.mkdir(parents=True, exist_ok=True)
REF = {k: str(HERE / "audio" / f"ref_{v}.wav") for k, v in {"ME": "me", "JUNE": "june", "GRANDPA_IN": "grandpa", "GRANDPA_OUT": "grandpa", "GRANDMA": "grandma"}.items()}
LIFT = {"ME": 1.04, "JUNE": 1.04, "GRANDPA_IN": 0.97, "GRANDPA_OUT": 0.97, "GRANDMA": 1.0}
SR = 48000

# shot, speaker, spoken text, exaggeration, cfg_weight
LINES = [
    (1, "ME", "He's full of straw. June, get to the door!", 1.1, 0.35),
    (2, "GRANDPA_IN", "Don't let him in. He knocked four times.", 0.65, 0.25),
    (3, "JUNE", "But he's cold... he's our Grandpa!", 1.0, 0.35),
    (6, "GRANDPA_OUT", "There you are. Such good kids.", 0.5, 0.3),
    (7, "JUNE", "He's gone. It's only straw.", 0.9, 0.3),
    (8, "GRANDPA_OUT", "Now then. Is everybody home?", 0.6, 0.25),
    (10, "GRANDMA", "Kids? Who's down there with you?", 0.6, 0.4),
    (11, "JUNE", "It's okay, Grandma. It's only Grandpa.", 0.7, 0.4),
    (12, "GRANDMA", "That's not funny, June. Grandpa's up here with me.", 0.7, 0.3),
    (14, "ME", "Then who did we let in?", 1.1, 0.3),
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
