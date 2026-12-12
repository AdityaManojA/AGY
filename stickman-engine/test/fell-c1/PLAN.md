# PLAN: fell-c1 (Juliane Koepcke character pieces)
Files: `src/characters/hairHatsProps.js`, `src/characters/poses.js`, `src/characters/faces.js`, `films/fell-c1/film.json`, `test/fell-c1/PLAN.md`.
Hardest problems:
1. Timing `seatbelt` (body-attached waist strap) via face keys without modifying `Character.js` by syncing it to `bodyGroup` inside `createPropsSet.updateForPose`.
2. Aligning `fuelcan` tilted spout + world-vertical amber pour stream onto the extended `armL` forearm in `pour`, and keeping `blondebob` side fringe clear of `roundglasses` and `bruised` plaster.
Coverage: s01 (0-2.5s) `juliane` `sit`, `blondebob`, `collarv`, `roundglasses`, `seatbelt`, `wide`; s02 (2.5-5s) `juliane` `bruised`, `clutchshoulder`; s03 (5-7.5s) `juliane` `holdup` + `candybag`; s04 (7.5-10s) `juliane` `pour` + `fuelcan`, then `wade` at t=1.7s; s05 (10-12s) `julold` (`greybob`, `roundglasses`, `pocket`, `sleeves`, `net`) + `juliane` (`float`, `wet`).

Framing table (`placeholder` set, `center`=[0,0,0], `box`=[0.6,0.5,-0.4], actors at z=1.6, `fov = 2*atan(18/mm)`, `headPx = 0.5/(2*d*tan(fov/2))*1920`, target 210-240 MS):
| Shot | Subject (anchor, world pos) | Head Y (m) | Cam pos (to) | Cam target | d (m) | mm | Head px | Set LOS check |
|---|---|---|---|---|---|---|---|---|
| s01 | `juliane` (`center`+[0,0,1.6]) | 0.989 | [0,1.02,6.95] | [0,0.92,1.6] | 5.35 (5.19 end) | 45 | 224-231 | Clear: box z=[-0.9,0.1] behind actor |
| s02 | `juliane` (`center`+[0,0,1.6]) | 1.139 | [0,1.10,6.95] | [0,1.00,1.6] | 5.35 (5.19 end) | 45 | 224-231 | Clear: box behind actor, cam z>=6.79 |
| s03 | `juliane` (`center`+[0,0,1.6]) | 1.159 | [0,1.14,6.95] | [0,1.04,1.6] | 5.35 (5.19 end) | 45 | 224-231 | Clear: box behind actor, cam z>=6.79 |
| s04 | `juliane` (`center`+[0,0,1.6]) | 1.159 | [0,1.10,6.95] | [0,1.00,1.6] | 5.35 (5.19 end) | 45 | 224-231 | Clear: box behind actor, cam z>=6.79 |
| s05 | `julold` [-0.50,0,1.6], `juliane` [0.50,0,1.6] | 1.169 / 1.129 | [0,1.12,6.95] | [0,1.05,1.6] | 5.35 (5.19 end) | 45 | 224-231 | Clear: box behind actors, cam z>=6.79 |

Targets: `candybag` 0.50 H tall x 0.30 H wide (#f4f1ea, under 0.95 bloom); `fuelcan` 0.42 H x 0.48 H; `net` pole 2.50 H (ring 0.68 H x 0.40 H); `seatbelt` 0.90 H x 0.11 H; outline 10.5 px (`0.047*224`).
