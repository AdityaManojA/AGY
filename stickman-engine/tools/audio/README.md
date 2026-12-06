# Audio Tools

Synthesize deterministic music and SFX, then mix with voice-over:

```bash
uv run --with numpy python -I tools/audio/synth.py --film films/<slug>/film.json --words films/<slug>/words.json --out films/<slug>/audio
bash tools/audio/mix.sh films/<slug>
```

Outputs in `films/<slug>/audio/`:
- `music.wav`: 48 kHz 16-bit stereo nautical bed (plucks, bass, concertina pad) with pivot swell and 3 s ending rise.
- `sfx.wav`: 48 kHz 16-bit stereo synthesized effect hits and automatic transition whooshes.
- `mix.wav`: 48 kHz 16-bit stereo master (-14 LUFS, -1.5 dBTP, music -18 dB under voice, no ducking).

Parameters on `synth.py`: `--tempo 104` (BPM), `--key D` (major key), `--bed-db -18` (bed dBFS), `--swell-db 8` (pivot swell dB), `--sfx-gain 0` (dB trim), `--pivot <shot_id>`.

March style (`--style march`, 112 BPM, Bb major, 2/4):
```bash
uv run --with numpy python -I tools/audio/synth.py --film films/<slug>/film.json --words films/<slug>/words.json --out films/<slug>/audio --style march --pivots <id1,id2>
```
