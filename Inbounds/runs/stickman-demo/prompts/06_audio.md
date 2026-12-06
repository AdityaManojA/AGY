# JOB J6: music bed, sound effects, mix

Model: `gemini-4-hydrogen-medium`. Mode: `accept-edits`. Folder: `D:\Projects\AGY\stickman-engine`. Independent of J2 to J4; can run alongside them. Needs only the contract.

---

```
<role>
You are a sound designer who synthesises music and effects in code and writes a repeatable ffmpeg mix.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules and the reply shape. Follow it exactly. (Its three.js rules do not apply to this job; its file-boundary, no-download and honesty rules do.)
2. D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\STYLE_SPEC.md : section 2.7 is your specification.
3. D:\Projects\AGY\Inbounds\craft\REELS_CRAFT.md : section 5 (voice chain, levels, effects).
4. D:\Projects\AGY\Inbounds\runs\stickman-demo\CONTRACT.md : section 5, the "audio" and "sfx" fields.
5. D:\Projects\AGY\Inbounds\runs\stickman-demo\SCRIPT.md : section 4, the "Sound cue" column, for which sounds are needed and the mood.
6. D:\Projects\AGY\Inbounds\3D-Styles-Pack\ink-story-shorts\skills-reel\mix.py : a working example on this machine of synthesising a music and effects bed with numpy and writing WAV. Take the approach. Do not copy its notes or sounds.
</read_first>

<context>
The film is a 13-second comic history short with a dry narrator. The reference videos have a continuous voice, a light curious music bed 15 to 20 dB under it with no ducking, a swell at story turns and across the last 3 s, and 2 to 6 soft effect hits per 10 s. Everything must be original: no samples, no downloads. The orchestrator will run your scripts with: uv run --with numpy python -I tools/audio/synth.py ... and bash tools/audio/mix.sh ...
</context>

<spec>
1. tools/audio/synth.py, Python 3.12, numpy only (plus the standard library: wave, json, argparse, math). 48 kHz, 16-bit WAV output. All randomness from numpy.random.default_rng(seed) with a fixed seed per sound.
2. Command: python tools/audio/synth.py --film films/<slug>/film.json --words films/<slug>/words.json --out films/<slug>/audio
   Writes music.wav (stereo, exact film length) and sfx.wav (stereo, exact film length), and prints a JSON summary: duration, number of effect hits, peak level of each file in dBFS.
3. Music: light, curious, slightly nautical. Pizzicato-style plucks (Karplus-Strong or a decaying sine with a short noise attack), a soft bass on beats 1 and 3, a concertina-like pad (two detuned saws through a one-pole low-pass). Tempo 104 BPM. Key D major. An 8-bar pattern with a small melodic variation in bars 5 to 8. It must not sound like any existing tune: generate the melody from a seeded walk over the scale with a rule against repeating a pitch three times.
4. Structure from film.json: find the pivot shot (the one whose id is given by --pivot, default the shot containing the word "So" at a sentence start, else the middle shot) and the final shot. Music level: steady bed; a swell of +8 dB over 0.5 s peaking at the pivot shot's t0 and returning over 0.5 s; a rise of +10 dB across the last 3 s ending in a held chord and a single pluck on the film's last frame. No silence anywhere: the bed starts at sample 0 at full bed level (no fade-in) and ends with a 60 ms fade-out only.
5. Effects: one synthesised sound per name in the contract's list: coins, groan, bubbles, gull, thud, creak, stampSlam, paper, flutter, horn, whoosh, slam, brush, drip, rustle, slideWhistle, splash, sting. Each 0.08 to 0.9 s, built from filtered noise, sine sweeps and short resonators. Each function has a one-line comment saying what real sound it imitates and how. Place each at its absolute time (shot t0 + sfx t). Unknown names: warn and skip.
6. Automatic whooshes: for every transition of type whip or wipeForeground, and every shot whose camera.arrive.frames is 9 or fewer, add a soft whoosh centred on the transition midpoint unless an sfx entry already sits within 0.15 s.
7. Effects are soft: normalise each so its peak sits 12 to 15 dB below the voice's RMS target of -18 dBFS, i.e. effect peaks near -10 to -8 dBFS before the mix lowers them; expose --sfx-gain.
8. tools/audio/mix.sh: bash, ffmpeg only. Usage: mix.sh films/<slug>. Inputs audio/vo.wav, audio/music.wav, audio/sfx.wav. Chain:
   a. Voice: highpass 80 Hz; acompressor threshold -18 dB ratio 3 attack 5 release 80 makeup 3; no silence removal (word timings already match this file).
   b. Music: volume so its RMS sits 18 dB under the processed voice RMS; no sidechain, no ducking.
   c. Effects: volume so peaks sit about 15 dB under the voice RMS.
   d. amix with normalize=0, then loudnorm I=-14 TP=-1.5 LRA=7 in two-pass mode (measure, then apply with the measured values), output audio/mix.wav 48 kHz stereo.
   e. Print the final measured integrated loudness, true peak and loudness range, and the music-to-voice RMS difference in dB.
   Compute the gains by measuring with ffmpeg volumedetect or astats inside the script; do not hard-code them.
9. tools/audio/README.md: 15 lines at most: the two commands, what each output is, and how to change tempo, key, bed level and swell size.
</spec>

<example>
The shape of one effect function and of the placement loop (keep the shape):

def stamp_slam(sr, rng):
    # A rubber stamp hitting a desk: a 60 Hz thump with a fast decay plus a 4 ms noise click.
    t = np.arange(int(0.22 * sr)) / sr
    thump = np.sin(2 * np.pi * 60 * t * (1 - 0.5 * t)) * np.exp(-t * 28)
    click = rng.standard_normal(t.size) * np.exp(-t * 900)
    return 0.9 * thump + 0.35 * click

for shot in film["shots"]:
    for e in shot.get("sfx", []):
        place(sfx_bus, SOUNDS[e["name"]](SR, rng_for(e["name"])), shot["t0"] + e["t"])
</example>

<constraints>
DO write only: tools/audio/synth.py, tools/audio/mix.sh, tools/audio/README.md, test/j6/PLAN.md.
DO NOT download or reference any sample, loop, soundfont or model. DO NOT use any Python package except numpy. DO NOT imitate a known melody. DO NOT duck the music under the voice. DO NOT leave any stretch of digital silence.
</constraints>

<self_check>
1. music.wav and sfx.wav have exactly round(duration * 48000) samples: show the expression.
2. Running synth.py twice gives byte-identical files: explain why.
3. The bed is non-silent from sample 0 to the final 60 ms: state the bed's RMS in dBFS.
4. The pivot swell and the final 3 s rise are present: state the gain curve as a function of time.
5. All 18 effect names exist as functions; state each one's duration.
6. mix.sh measures before setting gains, and runs loudnorm in two passes.
7. Predicted results: integrated -14 LUFS +/- 0.5, true peak at or under -1.5 dBTP, music 17 to 20 dB under the voice. Mark these not-verifiable: only a run can confirm.
</self_check>

<task>
Write the plan file, the synth, the mix script and the README, review against the self-check, and reply in the shape in _COMMON.md section 6. In place of LOOK_AT, give LISTEN_AT: four times in seconds with what should be heard at each.
</task>

<output_contract>
The reply shape in _COMMON.md section 6, with LISTEN_AT replacing LOOK_AT.
</output_contract>
```

---

## Gate (orchestrator)

| # | Check | Method | Pass |
|---|---|---|---|
| 1 | Runs | `uv run --with numpy python -I tools/audio/synth.py ...` then `bash tools/audio/mix.sh ...` | exit 0, three WAVs |
| 2 | Repeatable | Run synth twice, compare hashes | identical |
| 3 | Loudness | `ffmpeg -af loudnorm=print_format=summary` on mix.wav | -14.5 to -13.5 LUFS; true peak at or under -1.5 dBTP |
| 4 | Balance | RMS of music stem against processed voice | 15 to 20 dB under |
| 5 | No silence | `silencedetect=noise=-45dB:d=0.25` on mix.wav | none |
| 6 | Swells | RMS of music.wav per 0.25 s | visible rise at the pivot and across the last 3 s |
| 7 | Hit count | Effects per 10 s | 3 to 8 |
| 8 | Ears | The user listens once with the picture | voice clear on a phone speaker; nothing harsh |

Gate 8 is the one check in this run that only you can do: I cannot hear.
