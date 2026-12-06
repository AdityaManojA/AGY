# J4 Plan: Virtual Camera, Transitions, and Captions

## Files to write
- `src/camera/rig.js` — `evalCamera`, `applyCamera`, `subframes`
- `src/camera/transitions.js` — `composite`, `joinContinuous`, `validateContinuous`
- `src/captions.js` — `createCaptions` (`textAt`, `draw`)
- `films/j4/film.json` & `films/j4/words.json` — 9s, 6-shot, 27-word test film

## Hardest two problems
1. Smooth extrapolation for `k < 0` and `k > 1`: `time.js` easings clamp to `[0,1]`, which would freeze cameras during transitions. Solved by unclamped cubic arrival for `t < 0` and linear velocity continuation for `tDrift > 1`.
2. Single-pass `ShaderMaterial` transitions (`cut`, `dissolve`, `wipeForeground`, `whip`, `continuous`) without time uniforms, plus `timeline.js` validation compatibility for `snapAt`, `shake`, and `revealFrom` via `camera.drift` fallback.

## How the test film shows each requirement
- `s01` (0.0-1.5s): `open` with `orbit` + `push` drift.
- `s02` (1.5-3.0s): `continuous` join from `s01` end state into `crane` up.
- `s03` (3.0-4.5s): 8-frame `dissolve` into low-angle `pushIn` (both shots move).
- `s04` (4.5-6.0s): 6-frame `wipeForeground` into 85mm `snapZoom` at 0.5s.
- `s05` (6.0-7.5s): 6-frame `whip` into medium shot with seeded `shake`.
- `s06` (7.5-9.0s): `cut` into `revealPullback` from box detail to wide.
- `words.json`: 27 words (3/s), two <=3-letter words, one 13-letter word (`extraordinary`).
