# I1 Integration Plan

## Files to edit
- `src/core/timeline.js`: extend `ACTOR_KEYS` (`talk`, `impacts`, `leaps`, `holds`) and `CAMERA_KEYS` (`revealFrom`, `snapAt`, `shake`, `follow`, `targetId`); validate `continuous` transitions with `validateContinuous`.
- `src/main.js`: register full character pose/action schedules once per shot; call `set.applyProps` and `lightPreset.update`; render 4 averaged subframes for `whip` and `snapZoom` moves.
- `src/core/renderer.js`: set `gradePass.uniforms.uVignette.value` in `finish()`; add `renderSubframe` for deterministic 4-subframe averaging.
- `tools/capture.mjs`: ignore `console.error` messages matching `"Failed to load resource"` with `"404"`.

## Hardest two problems
1. Subframe averaging in `whip` / `snapZoom` without allocating per-frame GPU targets or breaking `HalfFloatType` / `EffectComposer` state.
2. Registering character schedules (`setPose`, `talk`, `impact`, `leap`, `holdFrom`) once per shot while still updating `setFace` per frame.

## Verification
- Existing films `j1`, `j2`, `j3`, `j4` validate with the new keys and `validateContinuous`.
- `films/j4` exercises `snapZoom` (s04), `whip` transition (s05), `continuous` (s02), and `revealPullback` (s06).
