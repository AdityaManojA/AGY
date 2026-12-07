# PLAN_B: bar-bet shots 15 to 28

Files: `films/bar-bet/shots_b.json`, `test/bar-bet/PLAN_B.md`.
Hardest problems:
1. Keeping WS head diameter >= 90 px, all faces above y 1250 px, and all text inside 8% side margins across `street`, `bar`, `desk-props`, `office-desk`, and `hall`.
2. Word-timed triggers (negative `land.t` so touchdown hits 3f before `"drops"`/`"lands"`; `stamp.slam` +3f and `gavel.slam` +8f delays) and `dissolve` on `s15`/`s20`/`s23` (no whip into dark shots, no uncomputable `s14->s15` continuous join).

## Framing Table (1080x1920, headPx = 26.67 * scale * mm / d)
| Shot | Subject & Anchor | World [x,y,z] (key) | Head y | Cam Pos -> Target (mid/end) | d (m) | mm | Head px | Caption/Text & LoS Check |
|---|---|---|---|---|---|---|---|---|
| s15 (20.37-22.32) | `plane`+`tommy` `heights.land` | [-120,0,-2] | 1.37 | [-123.8,1.85,4.2]->[-119.5,1.55,-2.5] | 7.20 | 28 | 104 | `screenY` 1000; clear in 12m road (>1m kerb/poles) |
| s16 (22.32-23.45) | `barman` `heights.bar` | [-111.7,0.16,-7.7] | 1.37 | [-115.2,1.20,-4.4]->[-111.7,1.20,-7.7] | 4.81 | 40 | 222 | `screenY` 885; clear (>1.2m from barrel/bollard) |
| s17 (23.45-25.49) | `newspaper` `item.centre` | [0,0.024,0.04] | - | [0,3.45,1.05]->[0,0.024,0.04] | 3.57 | 85 | - | `visW` 0.85m, 0.64m sheet = 75% (12.4% margin); clear |
| s18 (25.49-27.20) | `tommy`/`mullen` `hall.lectern`/`speaker` | [0.95,0,0.3] / [0,0,-1] | 1.18/1.72 | [-0.5,1.35,5.1]->[0.35,1.25,-0.4] | 5.02/6.13 | 35 | 186/221 | `screenY` 985/805; clear aisle (>1.5m benches) |
| s19 (27.20-29.33) | `stamp`+`policy` `desk.stamp` | [0.02,0.025,0.19] | - | [0.02,3.45,0.95]->[0.02,0.025,0.12] | 3.38 | 65->85 | - | `visW` 0.81m, 0.62m paper 77% (11.5% margin); clear |
| s20 (29.33-31.14) | `barman`+`calendar` `bar.counter` | [1.35,0,-2.7]/[2.55,1.95,-3.84] | 1.21 | [1.95,1.45,2.9]->[1.95,1.45,-3.2] | 5.64/6.78 | 50 | 236 | `screenY` 1073; `cal` 13.9% margin; clear (>1m lamp) |
| s21 (31.14-32.81) | `tommy`/`doubter`/`patron1` `bar.stool1-3` | [-1.2..0.4,0.72,-0.82] | 1.90 | [2.95,1.45,3.5]->[-0.4,1.45,-0.82] | 6.01/5.48 | 28 | 124/136 | `screenY` 837; clear (>=0.54m walls, <3.6m ceil) |
| s22 (32.81-34.33) | `doubter` `bar.stool2` | [-0.4,0.72,-0.82] | 1.90 | [0.25,1.75,3.6]->[-0.45,1.72,-0.82] | 4.47 | 28->50 | 298 | `screenY` 852; clear inside bar aisle |
| s23 (34.33-36.31) | `tommy` `field.gate` | [-158.5,0,-141.5] | 1.18 | [-158.8,1.15,-136]->[-153.5,1.85,-142.8] | 7.10 | 28 | 105 | `screenY` 1005; `TETERBORO` 21% margin; clear fence |
| s24 (36.31-37.35) | `plane2`+`tommy` `field.plane2`->`runway` | [-134.4,0,-129.6] | 1.37 | [-132.3,1.50,-125.8]->[-134.4,1.42,-129.6] | 4.40 | 35 | 212 | `screenY` 980; >1.3m ahead of prop/wing; clear |
| s25 (37.35-38.99) | `doubter`+`plane2` `avenue.sign`/`land` | [9.0,0.16,-82.5]/[0,0,-92] | 1.34/1.37 | [8.5,1.55,-74.5]->[5.2,1.55,-92] | 7.77/18.8 | 28 | 96 | `screenY` 997; `AMSTERDAM AV` 10.1% margin; clear |
| s26 (38.99-40.82) | `mullen`+`gavel` `hall.speaker` | [0,0,-1] | 1.72 | [0.15,1.45,4.6]->[0,1.45,-0.8] | 5.65 | 35 | 240 | `screenY` 877; `nameplate` 36% margin; clear aisle |
| s27 (40.82-42.87) | `tommy` `hall.speaker` (+[1.05,0,1.35]) | [1.05,0,0.35] | 1.18 | [1.05,1.22,4.0]->[1.05,1.18,0.35] | 3.65 | 50 | 365 | `screenY` 967; clear of lectern (>0.56m right/front) |
| s28 (42.87-44.60) | `patron1`->`plane`+`tommy` `heights.bar`->`land` | [-110.8,0.16,-8]->[-120,0.34,-5.1] | 1.32/1.71 | [-123.5,0.95,1.42]->[-117.5,1.85,-5.5] | 5.88/7.30 | 28 | 127/102 | `screenY` 955/1005; `BAR` sign 12.7% margin; clear |
