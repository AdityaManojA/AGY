# PLAN: bct-c1 (Black Clover toilet-break character pieces)

Files: `src/characters/hairHatsProps.js`, `src/characters/poses.js`, `films/bct-c1/film.json`, `test/bct-c1/PLAN.md`.
Hardest problems:
1. `onehandslash` + face-toggled `newspaper` + `katana`: keeping the grey newspaper steady in `armL` while `armR` swings the katana in a fast flat slash, without breaking existing `cast.extras` `newspaper` ("SHORTAGE!") in other films.
2. `gloves` elbow-to-hand yellow rubber sleeves following `armL`/`armR` limb ribbon segments (`si=7..14`) with cuff flare at `z` behind `scrubbrush`, plus `scrub` kneeling leg grounding at `y=0`.
Targets: outline 5-16 px (`0.047 * headPx`), MS `headPx` 222 px (s01-s03) and full-body MS 151 px (s04), prop sizes `newspaper` 0.48 H x 0.38 H, `scrubbrush` 0.94 H x 0.20 H, `gloves` forearm+hand 0.50 H; pure functions of frame via `src/core/time.js`.
Requirements in `bct-c1`: s01 tests Yami `readpaper`+`newspaper` -> `onehandslash`+`katana`+`newspaper` at 1.2 s; s02 tests Noelle `twintails` + Magna `pompadour` + `castspell`; s03 tests Asta `scrub`+`gloves`+`scrubbrush`; s04 tests all four standing in frame.

| Shot | Time (s) | Subject (anchor/pos) | Head Y | Cam Pos -> To | Target | d (m) | mm | Head px | Set LOS |
|---|---|---|---|---|---|---|---|---|---|
| s01 | 0.0-2.5 | `yami` [-0.18,0,1.6] | 1.24 | [0,1.18,7.20]->[0,1.16,7.00] | [0,1.04,1.6] | 5.40 | 45 | 222 | box z=-0.4, 2.0m behind |
| s02 | 2.5-5.0 | `noelle` [-0.46,0,1.6], `magna` [0.46,0,1.6] | 1.14, 1.18 | [0,1.16,7.20]->[0,1.14,7.00] | [0,1.04,1.6] | 5.40 | 45 | 222 | box z=-0.4, 2.0m behind |
| s03 | 5.0-7.5 | `asta` [-0.10,0,1.6] | 0.89 | [0,0.92,7.20]->[0,0.90,7.00] | [0,0.78,1.6] | 5.40 | 45 | 222 | box z=-0.4, 2.0m behind |
| s04 | 7.5-10.0 | `asta` [-1.14,0,1.6], `noelle` [-0.38,0,1.6], `magna` [0.38,0,1.6], `yami` [1.14,0,1.6] | 1.13-1.24 | [0,0.96,8.00]->[0,0.94,7.80] | [0,0.85,1.6] | 6.20 | 35 | 151 | box z=-0.4, 2.0m behind |
