# PLAN: bc-c1 (Black Clover character pieces)

Files: `src/characters/hairHatsProps.js`, `src/characters/poses.js`, `src/characters/faces.js`, `films/bc-c1/film.json`, `test/bc-c1/PLAN.md`.
Hardest problems:
1. `pushup`/`knocked` world-space limb grounding under `bodyTilt` (solved via `worldToBody` inverse transform in `poses.js`) and `cursearms` forearm wrapping (reading `armL`/`armR` limb ribbon mid-segments in `hairHatsProps.js`).
2. `bigsword` following both hands seamlessly through `swordready` and `swordswing` wind-up/slash, plus `bullsrobe`/`sash`/`devilwings`/`devtail` working via both `cast.extras` and `faces[].extras`.
Targets: outline 5-16 px (`0.047 * headPx`), MS `headPx` 222 px (`mm=45, d=5.40 m`), pure time functions via `frame/30` and `src/core/time.js` easings only.

| Shot | Time (s) | Subject (world pos) | Head Y | Cam Pos -> To | Target | d (m) | mm | Head px | Set LOS |
|---|---|---|---|---|---|---|---|---|---|
| s01 | 0.0-2.5 | `asta` [0,0,1.6] | 1.13 | [0,1.12,7.20]->[0,1.10,7.00] | [0,1.00,1.6] | 5.40 | 45 | 222 | box z=-0.4, 2.0m behind |
| s02 | 2.5-5.0 | `asta` [-0.31,0,1.6], `yami` [0.31,0,1.6] | 1.13, 1.24 | [0,1.18,7.20]->[0,1.16,7.00] | [0,1.06,1.6] | 5.40 | 45 | 222 | box z=-0.4, 2.0m behind |
| s03 | 5.0-7.5 | `kidasta` [-0.45,0,1.6], `kidyuno` [0.45,0,1.6] | 0.22, 1.01 | [0,0.82,7.20]->[0,0.80,7.00] | [0,0.68,1.6] | 5.40 | 45 | 222 | box z=-0.4, 2.0m behind |
| s04 | 7.5-10.0 | `asta` [-0.42,0,1.6], `yuno` [0.48,0,1.6] | 1.13, 1.17 | [0,1.02,7.20]->[0,1.00,7.00] | [0,0.92,1.6] | 5.40 | 45 | 222 | box z=-0.4, 2.0m behind |
| s05 | 10.0-12.0 | `asta` [-0.44,0,1.6], `liebe` [0.46,0.10,1.6] | 1.13, 1.17 | [0,1.12,7.20]->[0,1.10,7.00] | [0,1.02,1.6] | 5.40 | 45 | 222 | box z=-0.4, 2.0m behind |
| s06 | 12.0-14.0 | `lily` [-0.52,0,1.6], `asta` [0.42,0.15,1.6] | 1.17, 1.28 | [0,1.14,7.20]->[0,1.12,7.00] | [0,1.04,1.6] | 5.40 | 45 | 222 | box z=-0.4, 2.0m behind |
