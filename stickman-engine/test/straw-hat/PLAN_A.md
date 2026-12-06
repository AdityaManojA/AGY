# PLAN_A: Straw Hat Riot Shots 1–18 (0.000 s – 29.493 s)

## Files to write
- `D:\Projects\AGY\stickman-engine\test\straw-hat\PLAN_A.md`
- `D:\Projects\AGY\stickman-engine\films\straw-hat\film.json`

## Hardest two problems
1. Keeping `hall` `nameplate` (`[0, 0.86, -0.065]`, facing `+Z`) out of frame in `s03` (`MS` 35 mm) and `s04` (`INS` 85 mm) while framing `hatting` (`[0, 1.184, -1.0]`) and `gavel` (`[0.28, 1.24, -0.70]`): solved in `s03` by placing the camera at `z = -0.25` (behind the front plane of the lectern) and in `s04` by framing `y >= 1.21` at `z = -0.065`.
2. Computing exact `evalCamera(prev, 1.0)` final camera states (including `push`, `orbitDeg`, `rollDeg`) for all six `continuous` joins (`s02`, `s04`, `s08`, `s14`, `s15`, `s18`) so `validateContinuous` passes within `0.01` m / `0.5` deg.

## Timing Table (30 fps)
| Shot | First word | Word t0 | Shot t0 | Shot t1 | f0 | f1 | Dur (f) | Word-timed action (frame vs word frame) |
|---|---|---|---|---|---|---|---|---|
| s01 | In 1922, | 0.200 | 0.000 | 1.430 | 0 | 43 | 43 | `walter` hatKnock `t=0.0` (f0, frame 0) |
| s02 | New | 1.530 | 1.430 | 3.141 | 43 | 94 | 51 | — |
| s03 | And | 3.241 | 3.141 | 4.425 | 94 | 133 | 39 | `gavel` slam `t=0.35` (f105) |
| s04 | with | 4.525 | 4.425 | 5.993 | 133 | 180 | 47 | `gavel` slam `t=0.0` (f133) |
| s05 | Back | 6.093 | 5.993 | 8.402 | 180 | 252 | 72 | `hats` fly `t=0.6` (f198) |
| s06 | After | 8.502 | 8.402 | 10.834 | 252 | 325 | 73 | — |
| s07 | any | 10.934 | 10.834 | 12.107 | 325 | 363 | 38 | `walter` hatKnock `t=0.82` (f350 vs `"knock"` f353, -3f) |
| s08 | off | 12.207 | 12.107 | 13.630 | 363 | 409 | 46 | `teen2` stomp impact `t=0.46` (f377 vs `"stomp"` f380, -3f) |
| s09 | Newspapers | 13.730 | 13.630 | 15.414 | 409 | 462 | 53 | `newspaper` spin `t=0.25, dur=0.75` lands f439 vs `"warnings."` f442 (-3f) |
| s10 | It | 15.514 | 15.414 | 17.266 | 462 | 518 | 56 | — |
| s11 | the | 17.366 | 17.266 | 19.380 | 518 | 581 | 63 | `teen1` swingstick |
| s12 | On | 19.480 | 19.380 | 20.777 | 581 | 623 | 42 | `calendar` flip `t=0.63` (f600 vs `"thirteenth,"` f603, -3f) |
| s13 | a | 20.877 | 20.777 | 22.232 | 623 | 667 | 44 | `crowd` brawl |
| s14 | of | 22.332 | 22.232 | 23.459 | 667 | 704 | 37 | `hats` fly `t=0.1` (f670) |
| s15 | stomping | 23.559 | 23.459 | 24.891 | 704 | 747 | 43 | `teen3` impacts `t=0.40` (f716 vs f719, -3f), `t=0.87` (f730 vs f733, -3f) |
| s16 | Then | 24.991 | 24.891 | 26.789 | 747 | 804 | 57 | — |
| s17 | The | 26.889 | 26.789 | 28.334 | 804 | 850 | 46 | `docker` punch/impact `t=0.73` (f826 vs `"hit"` f829, -3f) |
| s18 | The | 28.434 | 28.334 | 29.493 | 850 | 885 | 35 | `car` brake `t=0.47` (f864 vs `"stopped"` f867, -3f) |

## Framing Table (`head_px = 26.6667 * mm / d`, `vis_w = 20.25 * d / mm`)
| Shot | Subject | Anchor & World Pos | Head Y | Cam Pos | Cam Target | Dist (m) | mm | Head px | Line of Sight & Text Fit |
|---|---|---|---|---|---|---|---|---|---|
| s01 | `walter` | `bend.centre` `[0,0,0]` | 1.184 | `[0.6, 0.85, 3.2]` | `[-0.15, 1.15, -0.1]` | 3.40 | 35 | 274.8 | Clear: road `x in [-4.2,4.2]`; `cart1` `[-3.2,0,4.5]` >3.5m left; `board.pos` `[4.4,0.16,2.5]` >3.5m right |
| s02 | `walter` + gang | `bend.centre` `[0,0,0]` | 1.184 | `[1.2, 4.2, 5.2]` | `[0, 1.0, -0.5]` | 6.65 | 28 | 112.3 | Clear: laundry `l1` at `y=6.2,z=3` above cam; `cart1` >4m left |
| s03 | `hatting` | `hall.speaker` `[0,0,-1.0]` | 1.184 | `[3.8, 1.0, -0.25]` | `[0, 1.25, -1.0]` | 3.88 | 35 | 240.5 | Clear: cam at `z=-0.25` behind `nameplate` (`z=-0.065`); `banner` (`5.4`m at `d=4.65`) `vis_w=2.69`m? Wait: `banner` at `z=-3.8` is behind `hatting` |
| s04 | `gavel` | `hall.lectern` `[0.28,1.24,-0.70]` | n/a | `[1.1, 1.55, 0.55]` | `[0.28, 1.24, -0.70]` | 1.53 | 85 | n/a | Clear: at `z=-0.065` bottom is `y=1.21`m > `nameplate` (`0.86`m) |
| s05 | `walter`, `crowd` | `avenue.centre` `[0,0,-100]` | 1.184 | `[0.5, 1.35, -93.8]` | `[0, 1.15, -100.0]` | 6.22 | 35 | 150.0 | Clear: `18`m road, lamps at `x=±9.3` (>8m); `vis_w=3.60`m vs `4.4`m crowd (>80% in frame) |
| s06 | `calendar` | `item.centre` `[0,0.024,0.04]` | n/a | `[0, 2.35, 1.60]` | `[0, 0.03, 0.04]` | 2.80 | 85 | n/a | Clear: `lamp`/`inkwell` at `z<-0.35`; Text `0.54`m / `vis_w 0.666`m = `0.811 <= 0.84` (9.5% margin) |
| s07 | `walter`, `teen2` | `bend.corner` `[-2.8,0.16,-12.0]` | 1.344 | `[1.2, 1.45, -7.2]` | `[-2.8, 1.25, -12.2]` | 6.41 | 28 | 116.5 | Clear: at `z=-9.5` ray `x=-0.64`, `2.26`m clear of `cart3` (`-2.9`) and `3.64`m clear of `cart2` (`3.0`) |
| s08 | `teen2` | `bend.corner` `[-3.4,0.16,-12.2]` | 1.269 | `[0.2, 0.75, -8.5]` | `[-3.3, 1.05, -12.2]` | 5.10 | 50 | 261.4 | Clear: at `z=-9.5` ray `x=-0.75`, `2.15`m clear of `cart3` (`-2.9`) |
| s09 | `newspaper` | `item.centre` `[0,0.024,0.04]` | n/a | `[0, 2.85, 1.90]` | `[0, 0.024, 0.04]` | 3.38 | 85 | n/a | Clear: `lamp`/`inkwell` behind; Text `0.64`m / `vis_w 0.806`m = `0.794 <= 0.84` (10.3% margin) |
| s10 | `walter` | `bend.cart` `[-1.6,0,4.0]` | 1.184 | `[1.2, 1.5, 9.5]` | `[-1.8, 1.15, 3.8]` | 6.45 | 28 | 115.8 | Clear: `cart1` `1.6`m left; `board.pos` >3m right |
| s11 | `teen1`..`teen3` | `bend.centre` `[0,0,0]` | 1.109 | `[0.4, 0.8, 3.4]` | `[0, 1.1, 0.0]` | 3.44 | 28 | 217.1 | Clear: centre road, `cart1` >3.5m left |
| s12 | `calendar` | `item.centre` `[0,0.024,0.04]` | n/a | `[0, 2.35, 1.60]` | `[0, 0.03, 0.04]` | 2.80 | 85 | n/a | Clear: Text `0.54`m / `vis_w 0.666`m = `0.811 <= 0.84` (9.5% margin) |
| s13 | `crowd`, `walter` | `bend.centre` `[0,0,0]` | 1.184 | `[-2.8, 1.6, 3.5]` | `[1.5, 1.3, -2.5]` | 7.39 | 28 | 101.0 | Clear: `cart1` behind; `SHIRT FACTORY` `4.25`m / `vis_w 6.8`m = `0.625 <= 0.84` |
| s14 | `walter` | `bend.centre` `[0,0,0]` | 1.184 | `[-0.8, 1.25, 4.6]` | `[0, 1.15, 0]` | 4.67 | 40 | 228.4 | Clear: centre road, `cart1` >2.5m left |
| s15 | `teen3` | `bend.centre` `[0,0,0]` | 1.109 | `[0.4, 0.65, 3.65]` | `[0, 0.85, 0]` | 3.68 | 50 | 362.6 | Clear: centre road |
| s16 | `docker`, `teen1` | `docks.pier` `[100,0.35,-10]` | 1.609 | `[100.2, 1.4, -4.6]` | `[100.0, 1.35, -9.8]` | 5.20 | 35 | 179.4 | Clear: centre of `10.5`m pier, crates/barrels >2.5m off-axis |
| s17 | `docker`, `teen1` | `docks.centre` `[100,0,0]` | 1.259 | `[100.2, 1.35, 2.65]` | `[100.0, 1.25, 0.05]` | 2.61 | 35 | 357.6 | Clear: quay centre, crates/lamps >6m away |
| s18 | `car`, `crowd` | `bridge.road` `[108,0,8]` | 1.184 | `[106.5, 1.6, 11.2]` | `[106.0, 1.1, 6.2]` | 5.05 | 35 | 184.8 | Clear: road centre, lamps >5m away; `crowd` (`r=2.5`) >70% in frame |
