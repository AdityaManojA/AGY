# J6 Audio Synth & Mix Plan

## Files to write
- `tools/audio/synth.py`: Deterministic 48 kHz 16-bit stereo WAV synthesizer (music + 18 SFX).
- `tools/audio/mix.sh`: Bash/ffmpeg two-pass loudness & level-matched mixer.
- `tools/audio/README.md`: Concise 15-line usage and parameter guide.
- `test/j6/PLAN.md`: This plan.

## Hardest two problems
1. **Non-silent, non-repetitive nautical bed + dynamic swells**: Generating an original 8-bar D-major melody at 104 BPM via a seeded scale walk (no 3x pitch repeats), layering Karplus-Strong plucks, bass, and detuned-saw concertina pad so sample 0 is at full bed level with zero silence until the 60 ms tail fade, plus +8 dB pivot swell and +10 dB 3 s ending rise with a final-frame chord and pluck.
2. **Dynamic gain staging & two-pass loudnorm in bash**: Measuring processed VO RMS, music RMS, and SFX peak via ffmpeg `astats`/`volumedetect` without hard-coded gains, applying exact relative levels (-18 dB music, ~-15 dB SFX peaks, no ducking), and parsing first-pass `loudnorm` JSON for two-pass `-14 LUFS / -1.5 dBTP / LRA 7` mastering.

## Verification against requirements
- `synth.py` outputs `music.wav` and `sfx.wav` of `round(duration * 48000)` stereo samples, byte-identical across runs via per-sound `np.random.default_rng(seed)`.
- All 18 contract SFX functions (0.08–0.9 s) plus automatic whooshes on `whip`/`wipeForeground`/`arrive.frames <= 9` when no SFX is within 0.15 s.
- `mix.sh` verifies two-pass loudnorm and prints integrated loudness, true peak, LRA, and music-to-voice RMS delta.
