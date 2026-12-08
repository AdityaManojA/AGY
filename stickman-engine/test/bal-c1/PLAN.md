# bal-c1 Plan
Files: `src/characters/hairHatsProps.js`, `src/characters/Character.js`, `films/bal-c1/film.json`, `test/bal-c1/PLAN.md`.
Hardest 2 problems: (1) Lifting `tricorn`/`crown`/`aviator` cleanly over `periwig` while keeping bare-head placement exact; (2) `gown` hiding legs without poke-through in all poses while spreading the skirt over the seat in `sit`.
Test film (`bal-c1`, 1080x1920, 30fps, 6s):
- `s01` (0-2s): `joseph` (`periwig`, `tricorn`, `frockcoat`, `cravat`), `king` (`periwig`, `crown`, `frockcoat`, `cravat`, `medals`, `sternpoint` at 1.0s), `queen` (`pouf`, `gown`).
- `s02` (2-4s): `guide` (`aviator`, `coat`, `collar`, `point` at 2.5s), `prisoner` (`stripes`, `jawdrop` at 3.2s).
- `s03` (4-6s): `king` & `queen` (`sit`, happy faces, `queen` `wave` at 4.8s).

| Shot | Subject (anchor, world pos) | Head Y | Cam pos -> target | Dist | mm | Head px | LOS |
|---|---|---|---|---|---|---|---|
| s01 | joseph [-0.70,0,1.6], king [0,0,1.6], queen [0.72,0,1.6] (center) | 1.21/1.18/1.16 | [0,1.15,7.0] -> [0,1.15,1.6] | 5.4 | 45 | 222 | clear (box z=-0.4) |
| s02 | guide [-0.45,0,1.6], prisoner [0.45,0,1.6] (center) | 1.18/1.16 | [0,1.15,7.0] -> [0,1.15,1.6] | 5.4 | 45 | 222 | clear (box z=-0.4) |
| s03 | king [-0.45,0,1.6], queen [0.45,0,1.6] (center, sit) | 1.01/0.99 | [0,1.00,7.0] -> [0,1.00,1.6] | 5.4 | 45 | 222 | clear (box z=-0.4) |
