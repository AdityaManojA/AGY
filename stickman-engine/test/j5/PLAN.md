# J5 Plan: Plimsoll Demo Full Assembly

## Files
- `films/plimsoll-demo/film.json`: 9-shot assembly synced to `words.json`
- `test/j5/CHECKLIST.md`: per-shot inspection frames for the orchestrator

## Hardest Two Problems
1. Matching the 3 continuous camera joins (`s02`, `s05`, `s08`) exactly to `evalCamera(prev, 1.0)` while keeping every hero face out of the `y 1250-1440` caption band.
2. Landing `s09` hard cut on `"funnel"` (`12.307 s`) while pulling back from the funnel mark (`[1.5, 5.3, -3.18]`) to the full harbour XWS in 21 frames.

## Shot Timing Table
| Shot | First word | Word t0 | Shot t0 | Shot t1 |
|---|---|---|---|---|
| s01 | Shipowners | 0.100 | 0.000 | 1.308 |
| s02 | when | 1.408 | 1.308 | 2.473 |
| s03 | They | 2.573 | 2.473 | 4.070 |
| s04 | insured | 4.170 | 4.070 | 5.228 |
| s05 | and | 5.328 | 5.228 | 6.350 |
| s06 | So | 6.450 | 6.350 | 7.774 |
| s07 | forced | 7.874 | 7.774 | 9.626 |
| s08 | The | 9.726 | 9.626 | 12.307 |
| s09 | funnel. | 12.307 | 12.307 | 12.989 |

## Fix F4: Camera Re-aim & Line-of-Sight Table
Formula: `head_px = 0.5 / (2 * d * tan(fov/2)) * 1920 = (80 / 3) * (mm / d)`.
Head heights above feet (`Character.js`): `owner = 1.284 m`, `mp = 1.109 m`, `docker1 = 1.174 m`, `docker2 = 1.224 m`.

| Shot | Subject | Anchor & World Pos | Head y | `to.pos` | `to.target` | d (m) | mm | Pred head px | Line-of-sight & Clearance |
|---|---|---|---|---|---|---|---|---|---|
| s01 | `owner` | `dock.front` `[-0.3, 1.12, 1.4]` | `2.404` | `[-0.25, 2.28, 3.95]` | `[-0.3, 2.404, 1.4]` | `2.554` | 35 | `365` | Clear; bollards `z=0.85` below ray; `0.98 m` from lamp `[0,*,4.9]`, `1.16 m` above dock |
| s02 | `owner` / harbour | `dock.front` `[-0.3, 1.12, 1.4]` | `2.404` | `[1.8, 5.2, -5.8]` | `[0.0, 2.8, 3.2]` | `9.487` (`8.004` to owner) | 28 | `93` | Clear (ship gone at `y=-7.0`); `5.2 m` above sea `y=0` |
| s03 | `docker1`, `docker2`, crates | `ship.deck` `[1.7, 0.34, -3.2]`, `[2.9, 0.34, -3.4]` | `1.564` (`docker2`) | `[2.2, 2.2, 3.1]` | `[2.9, 1.564, -3.4]` | `6.568` | 35 | `142` | Clear; bollards/gangway/hull below ray; `1.08 m` above dock, `1.36 m` from dock crates |
| s04 | `stamp` / `policy` | `desk.stamp` `[0.02, 0.025, 0.19]` | `0.02` (prop) | `[0.02, 0.58, 0.65]` | `[0.02, 0.02, 0.12]` | `0.771` | 85 | n/a | Clear; lamp/inkwell behind; `0.56 m` above desk |
| s05 | `owner` | `dock.front` `[0.0, 1.12, 1.4]` | `2.404` | `[-0.8, 2.1, 5.3]` | `[0.0, 2.404, 1.4]` | `3.993` | 50 | `334` | Clear; lamp `[0,*,4.9]` is `0.72 m` right of ray; `0.80 m` from office wall `z=6.1`, `0.66 m` from sign |
| s06 | `mp` | `hall.speaker` `[0, 0.72, -1.0]` | `1.829` | `[0.25, 1.72, 2.8]` | `[0.0, 1.829, -1.0]` | `3.810` | 35 | `245` | Clear; lectern `y<=1.23` & scroll `y<=1.58` below `mp` head `1.58..2.08`; `1.72 m` above floor, `2.78 m` from scroll |
| s07 | `mark` (hull) | `ship.hullMid` `[1.5, 0.37, -2.02]` | `0.37` (prop) | `[1.5, 0.42, -0.45]` | `[1.5, 0.37, -2.02]` | `1.571` | 85 | n/a | Clear over sea; `1.57 m` from hull, `0.95 m` from dock `z=0.5` |
| s08 | `owner` | `ship.deck` `[3.0, 1.39, -3.2]` | `2.674` | `[3.0, 2.45, -0.15]` | `[3.0, 2.674, -3.2]` | `3.058` | 50 | `436` | Clear; `0.8 m` right of cabin `x<=2.2`, above railing `y=1.87`; `0.65 m` from dock, `1.90 m` from hull |
| s09 | `mp`, `owner`, `docker1`, `mark` | `mp` `[-1.2, 1.12, 1.4]`, `owner` `[0.3, 0.34, -2.8]`, `mark` `[1.5, 5.3, -3.18]` | `2.229` (`mp`) | `[-1.8, 3.0, 5.4]` | `[1.0, 2.8, -2.5]` | `8.384` (`4.117` to `mp`) | 28 | `181` (`mp`) | Clear; in front of office `z=6.1` (`0.70 m`) & sign `z=5.96` (`0.56 m`); `1.87 m` from lamp, `1.88 m` above dock |

### Continuous Joins
- `s02.arrive.from = evalCamera(s01, 1.0)` = `pos: [0.0842, 2.2862, 3.7923], target: [-0.3, 2.404, 1.4], mm: 35, roll: 2`.
- `s05.arrive.from = evalCamera(s04, 1.0)` = `pos: [0.02, 0.552, 0.6235], target: [0.02, 0.02, 0.12], mm: 85, roll: 1.5` (unchanged).
- `s08.arrive.from = evalCamera(s07, 1.0)` = `pos: [1.58, 0.4185, -0.4971], target: [1.58, 0.37, -2.02], mm: 85, roll: 1` (unchanged).
