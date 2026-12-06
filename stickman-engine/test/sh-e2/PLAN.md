# sh-e2 Plan: NYC 1922 Street Set & Lighting
Files: `src/sets/street.js`, `src/sets/index.js`, `src/light/presets.js`, `films/sh-e2/film.json`, `test/sh-e2/PLAN.md`.
Hardest problems: (1) Keeping 4 dense NYC zones >=100 m apart while ensuring all 4 receive crisp cast shadows and warm night lamp pools; (2) Maintaining >=215/255 face luminance at night via unlit `0xfbfaf5` heads + calibrated `street-night` grade while keeping the 3D set moody deep-blue with sodium pools.

## Framing Table
| Shot | Subject & Anchor | World Pos | Head y | Cam Pos -> To | Target | Dist (m) | mm | Head px | LOS Check |
|---|---|---|---|---|---|---|---|---|---|
| s01 | crowd `bend.centre` | [0,0,0] | 1.25 | [1.2,2.2,11.5]->[0.6,2.0,9.8] | [0,1.25,0] | 11.6 | 28 | 64 | Clear: road x=+/-4.2, walls +/-6.8 |
| s02 | car/crowd `docks.centre` | [100,0,0] | 1.25 | [104,5.2,22]->[102,4.8,19.5] | [102,3.5,-12] | 22.7 | 24 | 28 | Clear: open quay, shed at x=84 |
| s03 | crowd `avenue.centre` | [0,0,-100] | 1.25 | [-5.5,9.5,-78]->[-4,8.8,-81] | [2,1.25,-98] | 24.1 | 24 | 27 | Clear: avenue +/-13, lamps +/-9.3 |
| s04 | precinct `station.steps` | [100,0.45,-96] | 1.70 | [100,2.1,-83.5]->[100,2,-85.2] | [100,2.2,-97.5] | 12.5 | 28 | 60 | Clear: open street z=-82..-92 |

## Test Coverage (`films/sh-e2/film.json`, 1080x1920, 30fps, 8s)
- `s01` (0-2s): `street-day`, WS `bend.centre`, crowd 120 `mill`, hats `fly` n=8 at t=0.5s.
- `s02` (2-4s): `street-dusk`, XWS `docks` + Manhattan Bridge, car `brake` at 2.5s (tRel=0.5s), crowd 200 `brawl`.
- `s03` (4-6s): `street-night`, XWS high `avenue`, crowd 1000 `surge` toward `avenue.sign`, hats `rain` n=20.
- `s04` (6-8s): `street-night`, WS `station.steps` showing steps, green lamps, `"POLICE"` sign, lit windows.
- Target metrics: >=30 distinct objects per zone wide, night face luma >=215/255, day/dusk/night palettes distinct.
