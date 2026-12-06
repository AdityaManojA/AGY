# E3 Plan: March Music, 10 SFX, and Density Cap

## Files to write
- `tools/audio/synth.py`: add `--style march|nautical`, `--pivots`, 10 new SFX, and 10 s density cap.
- `tools/audio/README.md`: document `--style march` and `--pivots` in <= 4 lines.
- `test/e3/PLAN.md`: this plan.
(`tools/audio/mix.sh` does not call `synth.py`, so it is left unchanged.)

## Hardest two problems
1. Preserving byte-identical `--style nautical` output while adding `--style march` and the 10 s density cap (solved by keeping `nautical` RNG seeds, envelopes, and summation order untouched when <= 8 hits/10 s).
2. Making `--style march` sound like a pompous, deflating 2/4 Bb-major military march (112 BPM) with 0.4 s dead-stop pivots that restart on the next beat and a final-frame trombone slide down, using only `numpy`.

## How the test film shows each requirement
- Default `--style nautical` on existing film produces identical `music.wav` and `sfx.wav` bytes.
- `--style march` on `emu-war` (`words.json` 60.1 s) produces 112 BPM Bb-major 2/4 march with snare/bass/tuba/bugle/bassoon, 4 phrase variants, 0.4 s `--pivots` stops, and 3 s ending build + trombone slide down.
- All 10 new SFX (`machineGunBurst`, `gunJam`, `truckEngine`, `truckBounce`, `emuBoom`, `emuRun`, `chalk`, `wrench`, `crowdMurmur`, `newspaperSpin`) synthesize cleanly and obey the 8-hits-per-10 s cap.
