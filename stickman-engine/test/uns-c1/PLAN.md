# PLAN: uns-c1 (Violet Jessop character pieces)
Files: `src/characters/hairHatsProps.js`, `src/characters/poses.js`, `src/characters/faces.js`, `films/uns-c1/film.json`, `test/uns-c1/PLAN.md`.
Hardest problems:
1. Keeping `stewbun` low bun visible behind `headFill` (z=0.008) yet in front of `bodyFill` (z=0) and clear of `stewcap` / `wet` hair highlight.
2. Anchoring `lifebelt` at chest height across `swim`, `jump`, and `stand` without clipping the face, and noting `faces.js` already owns `"toothbrush"` moustache.
Coverage: s01 (0-2.5s) `violet` `stand`, `stewcap`, `stewbun`, `apron`, `collar`, `toothbrush`; s02 (2.5-5s) `violet` `cradle` + `baby`, `officer` `officercap`; s03 (5-7.5s) `violet` `lifebelt`, `swim`, `wet`, then `jump` at t=2.0s; s04 (7.5-10s) `littlev` `stewbun` + `sick`, `violet` `brushteeth`.

Framing table (`placeholder` set, `center`=[0,0,0], `box`=[0.6,0.5,-0.4], actors at z=1.6, `fov = 2*atan(18/mm)`, `headPx = 0.5/(2*d*tan(fov/2))*1920`, target headPx 210-240 MS):
| Shot | Subject (anchor, world pos) | Head Y (m) | Cam pos (to) | Cam target | d (m) | mm | Head px | Set LOS check |
|---|---|---|---|---|---|---|---|---|
| s01 | `violet` (`center`+[0,0,1.6]) | 1.184 | [0,1.10,6.95] | [0,1.00,1.6] | 5.35 (5.19 end) | 45 | 224-231 | Clear: box at z=[-0.9,0.1] behind actor |
| s02 | `violet` [-0.45,0,1.6], `officer` [0.45,0,1.6] | 1.184 / 1.204 | [0,1.10,6.95] | [0,1.00,1.6] | 5.35 (5.19 end) | 45 | 224-231 | Clear: box behind actors, cam z>=6.79 |
| s03 | `violet` (`center`+[0,0,1.6]) | 1.184 | [0,1.10,6.95] | [0,1.00,1.6] | 5.35 (5.19 end) | 45 | 224-231 | Clear: box behind actor, cam z>=6.79 |
| s04 | `littlev` [-0.45,0,1.6], `violet` [0.45,0,1.6] | 0.994 / 1.184 | [0,1.02,6.95] | [0,0.95,1.6] | 5.35 (5.19 end) | 45 | 224-231 | Clear: box behind actors, cam z>=6.79 |

Look targets: `stewcap`/`officercap`/`lifebelt` white `#f4f1ea` (under 0.95 bloom threshold); head outline 10-11 px at MS (`0.047*224`); `toothbrush` 0.6 H (134 px); `baby` 0.78 H x 0.42 H; `lifebelt` 1.08 H x 0.64 H.
