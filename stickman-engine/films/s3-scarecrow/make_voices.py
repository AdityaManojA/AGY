"""THE FOURTH SCARECROW: acted dialogue with open local models only.
Chatterbox (MIT, Resemble AI) does the acting (exaggeration = emotion strength, cfg = pacing).
Every voice clones a reference made with Kokoro (Apache-2.0): Grandpa bm_george lowered, the kids af_sky / af_heart lifted to a child range.
Writes audio/vo2/shot_XX.wav (48 kHz mono). make_audio.py picks these up.
Run: uv run -q --python 3.11 --with chatterbox-tts --with "setuptools<81" --with soundfile python -I films/s3-scarecrow/make_voices.py [REF_WAV]"""
import os, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf, torch, torchaudio as ta
from chatterbox.tts import ChatterboxTTS

HERE = Path(__file__).parent
OUT = HERE / "audio" / "vo2"; OUT.mkdir(parents=True, exist_ok=True)
GRANDPA_REF = sys.argv[1] if len(sys.argv) > 1 else str(HERE / "audio" / "ref_grandpa.wav")
SR_OUT = 48000
LIFT = {"ME": 1.04, "JUNE": 1.04, "GRANDPA": 0.97, "GRANDPA_IN": 0.97}
REF = {"ME": HERE / "audio" / "ref_me.wav", "JUNE": HERE / "audio" / "ref_june.wav"}  # Kokoro af_sky / af_heart lifted to a child range

# shot, speaker, spoken text (acting punctuation), exaggeration, cfg_weight, takes
LINES = [
    (1, "GRANDPA", "Before the sun goes... count the scarecrows. There's always three.", 0.55, 0.3, 3),
    (2, "ME", "Why do we count them?", 0.55, 0.45, 3),
    (3, "GRANDPA", "So you know they're still... where I put them.", 0.65, 0.25, 3),
    (4, "ME", "One.", 0.4, 0.5, 3),
    (5, "ME", "Two.", 0.4, 0.5, 3),
    (6, "ME", "Three.", 0.45, 0.5, 3),
    (7, "JUNE", "Four.", 0.8, 0.45, 1),
    (9, "ME", "Grandpa? ...Grandpa, there's four!", 1.0, 0.35, 3),
    (10, "JUNE", "It wasn't there at lunch... it wasn't there!", 1.0, 0.35, 3),
    (12, "ME", "Don't look away from it. Don't look away.", 1.1, 0.3, 3),
    (13, "JUNE", "I... I blinked.", 1.3, 0.3, 3),
    (15, "GRANDPA_IN", "Kids? Come inside. Quick! Lock the door!", 1.0, 0.4, 3),
    (16, "JUNE", "But... Grandpa's in the field.", 1.1, 0.3, 3),
    (17, "ME", "Then who's in the house?", 1.2, 0.25, 3),
]

dev = "mps" if torch.backends.mps.is_available() else "cpu"
m = ChatterboxTTS.from_pretrained(device=dev)
only = {int(x) for x in sys.argv[2:]}
for sid, spk, text, ex, cfg, takes in LINES:
    if only and sid not in only: continue
    torch.manual_seed(1000 + sid + int(os.environ.get("SEED", 0)))
    kw = dict(exaggeration=ex, cfg_weight=cfg, temperature=0.8)
    kw["audio_prompt_path"] = GRANDPA_REF if spk.startswith("GRANDPA") else str(REF[spk])
    best = None
    for k in range(takes):  # keep the take whose length is closest to the median: drops rushed or rambling takes
        w = m.generate(text, **kw).squeeze(0).cpu().numpy()
        best = (best or []) + [w]
    lens = [len(w) for w in best]; w = best[int(np.argsort(lens)[len(lens) // 2])]
    # lift pitch and formants by LIFT (asetrate), then atempo 1/LIFT so the acted pacing is kept
    raw = OUT / f"_raw_{sid:02d}.wav"; sf.write(raw, w, m.sr)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af",
                    f"asetrate={int(m.sr * LIFT[spk])},atempo={1 / LIFT[spk]:.5f},aresample={SR_OUT}",
                    "-ac", "1", str(OUT / f"shot_{sid:02d}.wav")], check=True)
    raw.unlink()
    w, _ = sf.read(OUT / f"shot_{sid:02d}.wav")
    sf.write(OUT / f"shot_{sid:02d}.wav", w / (np.abs(w).max() + 1e-9) * 0.9, SR_OUT)
    print(sid, spk, round(len(w) / SR_OUT, 2), "s")
