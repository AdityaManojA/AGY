# J3 Test Plan: Materials, Lighting, Sets, FX

## Files
- `src/materials/painted.js` — Canvas2D painterly texture generator, cache, `inkContour`.
- `src/fx/particles.js` — Closed-form emitters (`dust`, `bubbles`, `glints`, `leaves`, `smoke`, `inkSplat`).
- `src/light/presets.js` — `exterior-sunny`, `canteen-spotlight`, `day-interior-window` + `anim`.
- `src/sets/index.js` — Set registry & cache (`harbour`, `office-desk`, `hall`).
- `src/sets/harbour.js` — Sea, 14 m dock (36 props), office sign, S.S. Marigold, load-line mark, 13 anchors.
- `src/sets/inserts.js` — `office-desk` (policy, stamp, wipeCrate) and `hall` (lectern, benches, scroll).
- `films/j3/film.json` — 8 s (240 frames) test film covering all 5 looks.

## Hardest Two Problems
1. **Deterministic prop & light animations without `main.js` edits**: `main.js` currently calls `set.update(tSec, frame)` without dispatching `shot.props` or `lightPreset.update`. We expose clean hooks (`set.applyProps`, `lightPreset.update`) and document the exact `main.js` lines in `NEEDS`.
2. **Harbour scale & shadow frustum**: Fitting a 14 m dock, office facade, and 16 m ship into one continuous 2048 shadow map (`[-18, 18]`) without acne or clipping while keeping 85 mm macro inserts crisp.

## Test Film Coverage (`films/j3/film.json`)
- Shot 1 (`0–2 s`): `harbour` WS, `ship: "afloat"`, `exterior-sunny`, 36 dock props + office sign.
- Shot 2 (`2–4 s`): `harbour` low, `ship: "sinking"`, `sink` anim + bubbles.
- Shot 3 (`4–5.5 s`): `office-desk` 85 mm macro, `canteen-spotlight`, `stamp` `slam` at 0.6 s.
- Shot 4 (`5.5–7 s`): `hall` MS, `day-interior-window` god-ray + dust, `scroll` `unroll` at 0.3 s.
- Shot 5 (`7–8 s`): `harbour` XWS low, `ship: "overloaded"`, `mark: "funnel"`.

## Fix F3
- `src/light/presets.js`: Lower `canteen-spotlight` intensity/angle/bloom for 90–140 luma & dark corners; add `#9cc8ea`→`#d9ebf5` sky dome + `#d9ebf5` fog and warm orange sun key in `exterior-sunny`; boost `day-interior-window` god-ray opacity/angle.
- `src/fx/particles.js`: Shrink `bubbles` to 0.02–0.06 m, pale cyan translucent, shrinking as they rise.
- `src/materials/painted.js` & `src/sets/harbour.js`: Mid-blue `#3d6fae` sea, orange-band hull/brick hues, dual-side `S.S. MARIGOLD` nameplate, gentler `sinking` start pose.
- `src/sets/inserts.js`: Warm cream policy paper (`#ebdcb9`) and toned-down bulb emissive.
- `films/j3/film.json`: Reframe `s01` as a true wide (ship, dock, office + both signs) and `s02` to frame stern/hull/name going under.
