# ae-c3 Plan (C3: Eagle, Tortoise, Greek Inserts, Light, Registration)

Files: `src/sets/eagle.js`, `src/sets/deskProps.js`, `src/light/presets.js`, `src/sets/index.js`, `films/ae-c3/film.json`, `test/ae-c3/PLAN.md`.
Hardest two problems: (1) Deterministic tortoise `freeze` + `rewind` evaluated from `(animList, tRel)` with zero stored frame state; (2) 3D stickman-style eagle silhouette readable at 30 px wide across perch, flap, and banked circle.
Test film `ae-c3` (9 s, 30 fps): s01 mapKind `greece` + pin GELA (0.6 s); s02 scrolls `grow` 0..90 (2.1-3.1 s) + tilt up; s03 calendar `"456 BC"`/`"YEAR"` -> `"300 BC"`/`"100 BC"`/`"AD 30"`; s04 epitaph `fadescroll` + `glow`; s05 `greece` hill eagle `circle` + tortoise `fall`/`freeze`/`rewind`.

| Shot | Subject & Anchor | World Pos | Cam Pos -> Target | d (m) | mm | W_vis / Subject | LOS Check |
|---|---|---|---|---|---|---|---|
| s01 | Greece map (`item.centre`) | [0,0.024,0.04] | [0,1.82,0.56] -> [0,0.024,0.04] | 1.87 | 40 | 0.947 / 0.76 m (9.9% margin) | Clear of lamp/ink |
| s02 | Scroll tower (`desk.scrolltop`) | [0,0.65,0.04] | [0,1.18,2.05] -> [0,0.92,0.04] | 2.03 | 40 | H_vis 1.83 / 1.28 m tower | Clear of lamp/ink |
| s03 | Calendar (`item.centre`) | [0,0.04,0.04] | [0,1.82,0.68] -> [0,0.03,0.14] | 1.87 | 50 | 0.757 / 0.58 m (11.7% margin) | Clear of lamp/ink |
| s04 | Epitaph (`desk.marathon`) | [0,0.04,0.04] | [0,1.84,0.58] -> [0,0.04,0.06] | 1.87 | 40 | 0.949 / 0.76 m (10.0% margin) | Clear of lamp/ink |
| s05 | Eagle + Tortoise (`hill.centre`) | [0,4.0,0] | [0,2.8,13.5] -> [0,4.0,0] | 13.55 | 24 | 11.43 m wide; eagle 189 px | Open hill sky LOS |

Text fit: Map labels <= 0.62 m (17.3% margin); Epitaph lines <= 0.616 m (17.5% margin); Calendar `"456 BC"`..`"AD 30"` <= 644 px on 768 px page (>=8.1% page margin, >=14% frame margin). Head diam px: N/A (props/creatures only; eagle 2 m span = 189 px at 13.55 m, 24 mm).
