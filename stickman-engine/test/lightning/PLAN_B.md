# PLAN_B: Shots 12 to 21 (`lightning`)

## Files
- `D:\Projects\AGY\stickman-engine\test\lightning\PLAN_B.md` (this plan and framing table)
- `D:\Projects\AGY\stickman-engine\films\lightning\shots_b.json` (JSON array of `s12`..`s21`, `23.03`..`45.90` s at 30 fps)

## Hardest Two Problems
1. **Shot 21 -> Shot 1 handoff (`road.shoulder`)**: `boss` must stand beside `roy` (`78.55` vs `77.80`), wave at `44.70`, exit off the right edge before `45.40`, while the camera pushes + trucks onto `roy` (`pos [77.80, 1.30, 5.87]`, `target [77.80, 1.21, 2.0]`, `mm 35`, `roll 1.0`, `headPx 241`) and `bolt` + `flash` fire at `45.70` so the final frame (`1376`) is peak white flash handing directly to Shot 1 frame 0 (`roy` at `road.shoulder`, MS 35–40 mm, `+z` side, `onfire` + `singed` + `smoke`, `brows: "none"`).
2. **Card & caption clearances in MS/WS**: HP bar (`0.04..0.10`), `stat` cards (`0.13..0.234`), `badge` (`0.12..0.164`), and `float` (`0.34..0.50`) sit above `y 0.32` or above heads, while captions occupy `y 1250..1440 px` (`0.651..0.750`). Target Y is tuned so heads stay in `y 850..1080 px` (`0.44..0.56`) and face bottoms stay under `1130 px`.

## Framing Table (`d` and `headPx` at `camera.to`; `0.5 / (2 * d * tan(fov/2)) * 1920`)

| Shot | Subject | Anchor | World Pos [x,y,z] | Head Y (m) | Cam Pos [x,y,z] -> Target [x,y,z] | d (m) | mm | Head px | Line of Sight | Card Overlap |
|---|---|---|---|---|---|---|---|---|---|---|
| s12 | roy | `road.truckside` | [80.8, 0, 0.8] | 1.209 | [80.5, 1.35, 4.95] -> [80.9, 1.15, 0.8] | 4.16 | 35 | 224 | Clear (`x 73.5..86.5, z 0..17` clear; truck behind at z -1) | Stat `0.13..0.234`; hat top `0.394`, clear |
| s13 | roy | `road.shoulder` | [77.8, 0, 2.0] | 1.209 | [77.5, 1.28, 6.43] -> [77.8, 1.21, 2.0] | 4.44 | 40 | 240 | Clear (tree-free road verge; truck behind-right) | Badge `0.12..0.164`, float `0.34->0.27` above flames `0.35`, clear |
| s14 | roy (run) | `road.shoulder` + off | [75..79, 0, -0.8] | 1.209 | [77.2, 2.00, 6.40] -> [77.2, 1.75, -0.8] | 7.25 | 28 | 103 | Clear (`truck` stopped at x 85.5; road clear) | Badge `0.12..0.164`, float `0.50->0.43` above head `0.558`, clear |
| s15 | roy | `pool.bank` | [320.0, 0.16, -0.8] | 1.369 | [321.2, 2.35, 6.00] -> [319.2, 1.55, 0.2] | 6.97 | 28 | 107 | Clear (`bear` hidden; reeds/rocks `|x-320|>=2.8`) | Badge `0.12..0.164`; hat top `0.461`, clear |
| s16 | roy | `pool.bank` | [320.0, 0.16, -0.8] | 1.369 | [320.3, 1.38, 3.93] -> [320.0, 1.24, -0.8] | 4.74 | 40 | 225 | Clear (`bear` hidden; camera over open pool water) | Float `0.40->0.33` above hat/flames `0.378`, clear |
| s17 | roy, bear | `pool.bank` | [320.0, 0.16, -0.8] | 1.369 | [320.7, 1.50, 3.70] -> [320.7, 1.25, -0.8] | 4.56 | 32 | 187 | Clear (over pool water; bear enters/exits right) | Float `0.40->0.33` at x `0.62` above bonked bear, clear |
| s18 | roy | `pool.bank` | [320.0, 0.16, -0.8] | 1.369 | [320.0, 1.38, 3.10] -> [320.0, 1.32, -0.8] | 3.90 | 35 | 239 | Clear (`bear` hidden; over open pool water) | Float `0.36->0.29` above hat `0.390`, clear |
| s19 | 2 hat cases | `hall.cases` | [400.0, 0, -0.4] | 1.56 (hats) | [400.0, 1.72, 5.10] -> [400.0, 1.35, -0.4] | 5.50 | 35 | n/a | Clear (0.9..1.4 m clear of front wall z 6.5; rope below sightline) | Stat `0.13..0.234`; case tops `0.387`, clear |
| s20 | roy, r2, r3 | `station.porch` | [239..241.8, 0.35, 6] | 1.559 | [240.0, 1.95, 12.7] -> [240.2, 1.45, 5.9] | 6.55 | 28 | 114 | Clear (2.7 m open porch center `238.65..241.35`; sign y 3.45 above) | Stat `0.13..0.234`; hats `0.444`, clear |
| s21 | roy, boss | `road.shoulder` | [77.8, 0, 2.0] | 1.209 | [78.25, 1.32, 6.50] -> [78.25, 1.21, 2.0] | 4.50 | 35 | 207 | Clear (tree-free zone; `truck` behind-right at z -1) | Float `0.36->0.29` above Roy hat `0.402`, clear |

## Assumed Shot 1 Handoff State (for Orchestrator Reconciliation)
- **Shot 21 final camera (`k = 1.0`)**: `pos: [77.80, 1.30, 5.87]`, `target: [77.80, 1.21, 2.0]`, `mm: 35`, `roll: 1.0`, `d = 3.87 m`, `headPx = 241 px` (MS on `roy` at `road.shoulder`, `brows: "none"`, `onfire` + `singed` + `smoke`, peak white `flash` + `bolt`).
- **Assumed Shot 1 frame 0**: MS `35..40 mm` on `roy` at `road.shoulder` (`[77.8, 0, 2.0]`) from `+z` (`pos ~ [77.8, 1.30, 5.87..6.43]`, `target [77.8, 1.21, 2.0]`), `flash on at 0.0 dur 0.25`, `bolt strike at 0.0`, `roy stand`, `brows: "none"`, `onfire` + `singed` + `smoke`.
