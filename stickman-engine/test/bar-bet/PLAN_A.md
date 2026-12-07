# PLAN_A: Bar Bet Pilot (Shots s01–s14)

Files: `films/bar-bet/film.json` (root, cast, shots `s01`–`s14`, ending at `20.37` s / f611), `test/bar-bet/PLAN_A.md`.
Hardest problems:
1. Frame-0 (`s01`): keeping `tommy` (`headPx >= 90` at 28 mm, `d <= 8.2 m`), rolling `plane` + sparks, and neon `BAR` (`[-110.78, 4.4, -8.0]`) all inside the 9:16 frame with >= 8% margin and clear LoS through the side window.
2. Continuous joins (`s05`, `s06`, `s10`, `s13`) and `s06` 50mm->35mm pull-back matching exact `evalCamera(prev, 1.0)` drift/roll/mm, plus avoiding `whip` into `street-night` shots (`s02`, `s11`, `s12` use `dissolve` 8).

## Framing Table (1080x1920, `headPx = 26.67 * mm / d`, caption band `y 1250..1440` avoided)

| Shot | t0–t1 (f) | Subject & Anchor | World Pos [x,y,z] (mid) | HeadY | Cam Pos -> Target (to) | d (m) | mm | Head px | LoS / Text-Fit Check |
|---|---|---|---|---|---|---|---|---|---|
| s01 | 0.00–1.28 (0–38) | `tommy`+`plane` (`heights.land`) | [-120,0,-4.18] | 1.46 | [-124.2,1.22,0.8]->[-117.6,2.05,-5.0] | 6.72 | 28 | 111 | Clear (side window, below wing); `BAR` at x=712..878 (18.7% margin) |
| s02 | 1.28–2.58 (38–77) | `patron1`/`patron2` (`heights.bar`) | [-112.2,0.16,-6.8] | 1.31 | [-114.8,1.35,0.4]->[-112.0,2.05,-7.8] | 7.63 | 40 | 140 | Clear (>1.5m from carA/lamps, clear of wing); `BAR` x=698..874 (19% margin) |
| s03 | 2.58–3.38 (77–101) | `tommy`+`plane`, `plane2` (`heights.land`) | [-120,0,-2] / [-120,0,-13.9] | 1.38 | [-122.8,1.20,4.6]->[-119.8,2.45,-7.5] | 6.75 | 28 | 111 | Clear (open roadway, below wing); no readable text |
| s04 | 3.38–5.47 (101–164) | `barman` (`bar.counter`) + `calendar` | [0.85,0,-2.55] | 1.21 | [-1.4,1.42,0.6]->[1.40,1.40,-3.15] | 3.87 | 35 | 241 | Clear (above counter 1.14m); `calendar` x=583..817 (24% margin) |
| s05 | 5.47–6.85 (164–206) | `tommy` (`bar.stool1`) | [-1.2,0.72,-0.82] | 1.90 | [-1.5,1.75,2.85]->[-1.2,1.85,-0.82] | 3.68 | 50 | 362 | Clear (open bar aisle); no readable text |
| s06 | 6.85–8.98 (206–269) | `tommy`/`patron1`/`patron2` (`bar.stool1..3`) | [-0.4,0.72,-0.82] | 1.85 | [-0.8,1.75,3.55]->[-0.35,1.55,-0.95] | 4.38 | 35 | 213 | Clear (0.65m off front wall); `coins` at y=1104 (<1250) |
| s07 | 8.98–11.61 (269–348) | `map` (`item.centre`) | [0,0.024,0.04] | — | [0,3.95,1.35]->[0,0.024,0.14] | 4.11 | 85 | — | Clear (lamp at x=-0.58); `map` 0.764m <= 0.84*0.94m (9.4% margin), y<1171 |
| s08 | 11.61–12.53 (348–376) | `clock` (`item.centre`) | [0,0.19,0.04] | — | [0.08,0.50,2.35]->[0,0.17,0.04] | 2.33 | 105 | — | Clear; `clock` 0.30m <= 0.84*0.432m (15% margin), bells >=9.5% margin |
| s09 | 12.53–13.69 (376–411) | `tommy` (`field.gate`+[4,0,1.5]) | [-156.8,0,-140.1] | 1.21 | [-159.8,1.20,-135.4]->[-149.6,2.45,-145.4] | 5.63 | 28 | 133 | Clear (0.8m inside fence); `TETERBORO` x=479..781 (27.7% margin) |
| s10 | 13.69–15.38 (411–461) | `tommy`+`plane` (`field.plane`->`runway`) | [-143.7,0,-136.0] | 1.38 | [-147.8,1.35,-134.5]->[-143.8,1.38,-137.5] | 5.10 | 35 | 183 | Clear (side window, below wing); taxi tracks via truck drift |
| s11 | 15.38–16.26 (461–488) | `plane`+`tommy` (`river.centre`) | [0,121,140] | 122.46 | [-12,127,164]->[18,88,120] | 24.97 | 24 | 26 | Clear (open air y=120m); bridge/skyline/moon glints in frame |
| s12 | 16.26–17.19 (488–516) | `tommy`+`plane` (`river.centre`) | [18,120.15,127.5] | 121.61 | [19.17,121.70,122.56]->[20.04,121.74,125.97] | 3.52 | 50 | 378 | Clear (side window, 0.44m below wing); no readable text |
| s13 | 17.19–18.26 (516–548) | `tommy`+`plane` (`river.centre`) | [22.4,120.5,124.2] | 122.13 | [23.2,121.8,118.8]->[24.5,122.1,123.2] | 5.22 | 35 | 179 | Clear (side window, below wing); no readable text |
| s14 | 18.26–20.37 (548–611) | `heights` avenue POV (`heights.centre`) | [-114.4,3.21,-14] | — | [-120,5.2,-32]->[-114.5,3.2,-8.0] | 7.0–18.9 | 24 | — | Clear (>=2.9m from lamps); `sign` >=12.6% & `BAR` >=15.9% margin at f611 |

## Word-Timed Actions (2–4 frames before word onset)
- `s01` f0 (`t=-2.25` dur `3.6`): `plane` already past touchdown (`-0.27s`) with wheel sparks (`[-120,0,-7.22]`), `tommy` grinning, `BAR` in frame, `"This"` caption active.
- `s03` `"Twice."` (2.681s = f80): `plane2` `land` starts at `t=0.0` (f77, -3f), touchdown at f89 (`-13.93m`).
- `s06` `"bet."` (8.483s = f254): `coins` `drop` at `t=1.50` (f251, -3f).
- `s07` `"fifteen"` (10.650s = f320): `map` `draw` `t=0.30, dur=1.72` -> `15 MIN` badge pops at `t=1.59` (f317, -3f).
- `s08` `"three"` (11.890s = f357): `clock` `ring` at `t=0.20` (f354, -3f).
- `s09` `"walks"` (12.713s = f381): `tommy` `tiptoe` at `t=0.07` (f378, -3f).
- `s10` `"takes"` (14.608s = f438): `plane` `taxi` at `t=0.80` (f435, -3f) after `engine` spin-up from `t=0.0`.
- `s11` `"No"` (15.483s = f464): `plane` `fly` dark over `river` at `t=0.0` (f461, -3f).
- `s12` `"No"` (16.358s = f491): pilot CU `dot` eyes + `line` mouth at `t=0.0` (f488, -3f); `side` glance at `t=0.24` (f495, -3f before `"radio."` f498).
- `s13` `"Plenty"` (17.285s = f519): `wobble` at `t=0.0` (f516, -3f) + `hiccup` at `t=0.04` (f517, -2f).
- `s14` `"On"` (19.598s = f588): fast `drift.push` starts at `arrive.frames=37` (f585, -3f).
- `s14` final camera at `k=1.0` (f611, for `s15` continuous join): `pos: [-117.3600, 4.2400, -20.4800]`, `target: [-114.5000, 3.2000, -8.0000]`, `mm: 24`, `roll: 2.5`.
