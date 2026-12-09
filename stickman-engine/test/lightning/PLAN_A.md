# PLAN_A: Human Lightning Rod (Shots s01-s11 + All Cards)

## Files to Write
- `D:\Projects\AGY\stickman-engine\films\lightning\film.json` (root config, all 24 cards, full cast, shots `s01` to `s11`, `0.00` to `23.03 s` at 30 fps)
- `D:\Projects\AGY\stickman-engine\test\lightning\PLAN_A.md` (this plan, frame-0 handoff spec, framing table, word-cue check)

## Hardest Problems
1. Keeping Roy and readable set objects below cards (`y <= 0.30`) and above the caption band (`y 0.651..0.750` = `1250..1440 px`) across 28/35/40/50 mm lenses while hitting target head diameters (`WS 100-130 px`, `MS 210-240 px`, `MCU 270-300 px`, `CU 340-370 px`).
2. Ranger station interior (`s10`, `s11`): cabin front wall sits at `z = 4.8`, so camera must stay inside `z <= 4.35` with `24 mm` in `s10` to hold `WS` head size (`129 px`) and frame the window, desk, and map cleanly.

## Frame-0 Hand-Off Spec (Shot 21 End -> Shot 1 Frame 0)
- **Camera**: `pos = [76.72, 1.35, 6.95]`, `target = [78.05, 1.32, 2.0]`, `mm = 40`, `roll = 0`, `focus = 4.8` (`arrive` over 12 frames `outCubic` to `to = [76.80, 1.32, 6.65]`, `drift = { push: 0.06, rollDeg: 1.2 }`).
- **Roy**: `at = "road.shoulder"` (`[77.8, 0, 2.0]`), `offset = [0, 0, 0]`, `scale = 1`, `pose = "stand"`, `face = { t: 0.0, eyes: "dot", brows: "none", mouth: "line", extras: ["onfire", "singed", "smoke"] }`.
- **Flash & Bolt**: `flash` `on` at `t = 0.0`, `dur = 0.25` (pulse 1.0 fading from frame 0); `bolt` `strike` at `t = 0.0`, `at = [77.8, 1.21, 2.0]` (visible frames 0..5).
- **HUD**: `hpbar` at `v = 1` (`"LV 7  ROY SULLIVAN"`, blinking red `"HP 1/100"`); caption `"One"` active at frame 0.

## Framing Table (Shots s01-s11, 1080x1920, head diam H = 0.50 m, formula: 0.5 / (2 d tan(fov/2)) * 1920)
| Shot | Size / mm | Subject & Anchor | World Pos [x,y,z] | Head y | Cam Pos -> Target (to) | Dist d (m) | Head px | Screen Y (px) | Line of Sight & Solid Clearance | Card / Caption Check |
|---|---|---|---|---|---|---|---|---|---|---|
| s01 | MS 40 | roy (`road.shoulder`) | [77.8, 0, 2.0] | 1.209 | [76.80, 1.32, 6.65] -> [78.05, 1.32, 2.0] | 4.77 (4.48-5.06) | 224 (211-238) | 0.525 (1008) | Clear; truck behind at [81,0,-1], log at [73.5,0,4.6] (>3 m left) | Below hpbar (0.04-0.098) & stat (0.13-0.234); above 1250 px |
| s02 | WS 28 | roy (`tower.base` + travel) | [0, 0, 1.5..2.8] | 1.209 | [0.70, 1.95, 8.90] -> [0.0, 2.30, 0.0] | 7.42 -> 5.75 | 101 -> 130 | 0.605..0.632 (1162..1214) | Clear in tree-free corridor (`|x|<5.8, z<17.5`); tower at z=-2.8 | Tower cabin y=0.21 below badge (0.12-0.164); Roy < 1250 px |
| s03 | MS 35 | roy (`tower.base` + [0,0,1.3]) | [0, 0, 2.8] | 1.209 | [0.0, 0.85, 7.00] -> [0.0, 1.45, 2.8] | 4.21 (end 4.00) | 222 (end 233) | 0.555 (1066) | Clear; continuous join from s02 end [0.672,1.964,8.544] | Roy below stat card (0.13-0.234); cloud [0,2.9,1.8] visible at y~0.27 |
| s04 | WS 28 | roy (`tower.base` -> `tower.run`) | [0, 0, 1.5..5.5] | 1.209 | [-1.20, 1.45, 9.70] -> [0.0, 1.85, 0.0] | 8.27 -> 4.30 | 90 -> 174 | 0.555..0.576 (1065..1105) | Clear; trail sign [-3.1,1.48,3.3] at x=0.10..0.40 (>8% margin) | Tower cabin y=0.194 below badge (0.12-0.164); Roy < 1250 px |
| s05 | MS 35 | roy (`tower.run`) | [0, 0, 5.5] | 1.209 | [0.20, 1.38, 9.75] -> [0.0, 1.38, 5.5] | 4.26 (end 4.04) | 219 (end 231) | 0.539 (1035) | Clear; z in [5.5, 10.25], >4 m from trail sign/fence | Roy head 925..1145 px below float "-1 TOENAIL" (y=0.44->0.37) |
| s06 | WS 28 | roy (ride `truck.pilot`) | [83.8..73.8, 0.38, -0.76] | 1.419 | [82.6->74.0, 1.85, 7.0] -> [x, 1.85, -1.0] | 7.76 | 96 | 0.543 (1043) | Clear; truck drives road z=-1.0, camera z=7.0 in cleared corridor | Below badge (0.12-0.164); above 1250 px; truck inside frustum 100% |
| s07 | CU 50 | roy (`road.truckside`) | [80.8, 0, 0.8] | 1.209 | [80.8, 1.30, 4.65] -> [80.8, 1.30, 0.8] | 3.85 (end 3.66) | 346 (end 364) | 0.533 (1023) | Clear; truck behind Roy at [81,0,-1], camera at z=4.65..4.95 | Head 843..1193 px below float "-2 EYEBROWS" (y=0.36->0.29) & <1250 |
| s08 | WS 28 | roy (`yard.lawn`) & transformer | [160, 0, 1.2] / [162.94, 4.9, -1.08] | 1.209 | [160.8, 1.75, 8.20] -> [161.3, 1.95, 0.0] | 6.92 (pole 9.47) | 108 | 0.580 (1113) | Clear; ray passes fence opening x in [157.5,162.5] at z=4.2 | Transformer y=0.260 below badge (0.12-0.164); Roy < 1250 px |
| s09 | MS 40 | roy (`yard.lawn`) | [160, 0, 1.2] | 1.209 | [160.0, 1.36, 5.95] -> [160.0, 1.36, 1.2] | 4.75 (end 4.51) | 225 (end 237) | 0.535 (1028) | Clear; continuous join from s08 end [160.82,1.758,7.872] | Head 916..1140 px below float "-1 SHOULDER" (y=0.42->0.35) & <1250 |
| s10 | WS 24 | roy (`station.desk`) | [239.6, 0, -0.7] | 1.209 | [240.2, 1.55, 4.20] -> [240.2, 1.48, -1.5] | 4.95 (end 4.73) | 129 (end 135) | 0.538 (1033) | Clear; inside cabin (z<=4.35, >0.45 m clear of front wall z=4.8) | Window y=0.376 below badge (0.12-0.164); Roy < 1250 px |
| s11 | MCU 50 | roy (`station.desk`) | [239.6, 0, -0.7] | 1.209 | [239.6, 1.28, 3.98] -> [239.6, 1.28, -0.7] | 4.68 (end 4.49) | 285 (end 297) | 0.521 (1000) | Clear; continuous join from s10 end [240.2,1.5472,3.972] | Head 850..1150 px below float "-HAIR" (y=0.34->0.27) & <1250 px |

## Word-Timed Actions Verification (2 to 4 frames before word onset)
- s01 (`0.00`): blink `sleep` at `2.54 s` (f76) -> `"Again."` at `2.64 s` (f79, -3f).
- s02 (`3.24`): `tiphat` at `0.18 s` (`3.42 s`, f103) -> `"Roy"` at `3.515 s` (f105, -2f); `salute` at `1.26 s` (`4.50 s`, f135) -> `"ranger"` at `4.583 s` (f137, -2f).
- s03 (`5.60`): `eyes: wide, brows: worried` at `2.55 s` (`8.15 s`, f244) -> `"Human"` at `8.246 s` (f247, -3f).
- s04 (`9.15`): `leaps` + panic face at `0.90 s` (`10.05 s`, f302) -> `"run"` at `10.160 s` (f305, -3f).
- s05 (`11.58`): `bolt`/`flash`/`thunder` at `0.03 s` (`11.61 s`, f348) -> `"Lightning"` at `11.679 s` (f350, -2f); `jawdrop` + `singed` at `0.07 s` (`11.65 s`, f349).
- s06 (`12.83`): `bolt`/`flash`/`thunder` at `2.28 s` (`15.11 s`, f453) -> `"truck."` at `15.208 s` (f456, -3f); Roy `wide/o/singed` at `2.31 s` (`15.14 s`, f454).
- s07 (`15.70`): `eyes: wide` at `0.57 s` (`16.27 s`, f488) -> `"gone."` at `16.362 s` (f491, -3f).
- s08 (`16.80`): `bolt`/`flash`/`thunder` at `1.25 s` (`18.05 s`, f541) -> `"yard."` at `18.150 s` (f545, -4f); `grabhead` at `1.28 s` (`18.08 s`, f542).
- s09 (`18.55`): `grabhead` at `0.00 s` (`18.55 s`, f557) -> `"Left"` at `18.650 s` (f560, -3f); `dot/flat/line` at `0.72 s` (`19.27 s`, f578) -> `"cooked."` at `19.362 s` (f581, -3f).
- s10 (`19.80`): `bolt`/`flash`/`thunder` at `1.40 s` (`21.20 s`, f636) -> `"station."` at `21.304 s` (f639, -3f); `jawdrop` at `1.43 s` (`21.23 s`, f637).
- s11 (`21.82`): `onfire` + `grabhead` at `0.16 s` (`21.98 s`, f659) -> `"hair"` at `22.083 s` (f663, -4f); `run` (in place) at `0.62 s` (`22.44 s`, f673) -> `"fire."` at `22.535 s` (f676, -3f).
