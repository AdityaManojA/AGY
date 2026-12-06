# PLAN_B: Emu War Shots 21–37 (Assistant Director)

## 1. Timing Table (30 fps, contiguous from 27.87 s)

| Shot | First word | t0 | t1 | f0 | f1 | Frames | Dur (s) | TransIn |
|---|---|---|---|---|---|---|---|---|
| s21 | So (27.970) | 27.870 | 29.896 | 836 | 897 | 61 | 2.026 | dissolve 8 |
| s22 | Emus (29.996) | 29.896 | 32.407 | 897 | 972 | 75 | 2.511 | whip 6 |
| s23 | The (32.507) | 32.407 | 33.528 | 972 | 1006 | 34 | 1.121 | continuous |
| s24 | and (33.628) | 33.528 | 34.627 | 1006 | 1039 | 33 | 1.099 | continuous |
| s25 | Six (34.727) | 34.627 | 36.674 | 1039 | 1100 | 61 | 2.047 | dissolve 8 |
| s26 | the (36.774) | 36.674 | 37.838 | 1100 | 1135 | 35 | 1.164 | wipeForeground 6 |
| s27 | In (37.938) | 37.838 | 40.898 | 1135 | 1227 | 92 | 3.060 | dissolve 8 |
| s28 | They (40.998) | 40.898 | 41.868 | 1227 | 1256 | 29 | 0.970 | whip 6 |
| s29 | By (41.968) | 41.868 | 45.036 | 1256 | 1351 | 95 | 3.168 | dissolve 8 |
| s30 | for (45.136) | 45.036 | 47.396 | 1351 | 1422 | 71 | 2.360 | continuous |
| s31 | Ten (47.496) | 47.396 | 48.732 | 1422 | 1462 | 40 | 1.336 | dissolve 8 |
| s32 | His (48.832) | 48.732 | 49.551 | 1462 | 1487 | 25 | 0.819 | continuous |
| s33 | they (49.651) | 49.551 | 52.493 | 1487 | 1575 | 88 | 2.942 | dissolve 8 |
| s34 | Two (52.593) | 52.493 | 53.495 | 1575 | 1605 | 30 | 1.002 | dissolve 8 |
| s35 | farmers (53.595) | 53.495 | 56.685 | 1605 | 1701 | 96 | 3.190 | continuous |
| s36 | The (56.785) | 56.685 | 59.231 | 1701 | 1777 | 76 | 2.546 | whip 6 |
| s37 | price (59.231) | 59.231 | 60.425 | 1777 | 1813 | 36 | 1.194 | cut |

## 2. Framing Table & Line-of-Sight Check (Rule 2)

Formula: `head_px = 0.5 / (2 * d * tan(fov/2)) * 1920 = 26.6667 * mm / d`. For emus, eye-disc (0.05 m) `eye_px = 2.6667 * mm / d`. Caption band to avoid: `y 1250..1440 px`.

| Shot | Subject | Anchor | World Pos | Head/Eye Y | Cam Pos (to) | Cam Target (to) | d (m) | mm | Head/Eye px | Head y_px | Line of Sight (>=0.5 m clear) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| s21 | gunner1, gunner2 | truck.park | [16.6, 0, 12.6] | 1.184 | [14.2, 1.45, 15.2] | [16.5, 1.10, 11.8] | 4.12 | 35 | 226.5 | 917 | Clear: open earth between cam and truck rear tray |
| s22 | flock | road.start | [-4, 0, 16.5] | 1.702 | [-4.0, 1.45, 20.7] | [-4.0, 1.25, 16.5] | 4.20 | 35 | 22.2 (eye) | 748 | Clear: open road shoulder, wheat low (0.8 m) |
| s23 | truck | road | [-5.5, 0, 17.2] | 1.20 | [2.5, 1.90, 24.5] | [-5.5, 1.10, 17.2] | 10.86 | 28 | 68.8 (equiv) | 929 | Clear: open road curve, no obstacles |
| s24 | gunner1 | truck.park | [16.65, 0.85, 11.3] | 2.034 | [14.6, 2.15, 13.85] | [16.65, 1.95, 11.3] | 3.28 | 35 | 284.6 | 910 | Clear: cam above tray side, gun/pintle to left |
| s25 | newspaper | item.centre | [0, 0.024, 0.04] | 0.024 | [0, 1.35, 0.35] | [0, 0.03, 0.04] | 1.36 | 50 | n/a (INS) | 960 | Clear: lamp at [-0.58,0.45,-0.38] outside cone |
| s26 | emu1, truck | fence.post2 | [-3.5, 0, -12] | 1.702 | [-6.8, 2.45, -18.0] | [0.0, 1.10, -6.0] | 6.72 | 28 | 11.7 (eye) | 668 | Clear: cam at y=2.45 above fence rails (y<=1.2) |
| s27 | mp, scroll | hall.speaker | [0.65, 0, -1.0] | 1.184 | [0.20, 0.85, 3.10] | [0.30, 1.25, -0.60] | 4.14 | 35 | 225.4 | 995 | Clear: mp offset +0.65 beside lectern [0,0,-0.4] |
| s28 | meredith, gunner1 | truck.park | [16.6, 0, 12.5] | 1.259 | [14.3, 0.85, 14.8] | [16.3, 1.25, 11.6] | 3.28 | 28 | 227.7 | 954 | Clear: open ground beside truck |
| s29 | tally | item.centre | [0, 0.038, 0.04] | 0.038 | [0, 0.95, 0.42] | [0, 0.04, 0.04] | 0.99 | 50 | n/a (INS) | 960 | Clear: lamp/inkwell outside 0.99 m view cone |
| s30 | tally | item.centre | [0, 0.038, 0.04] | 0.038 | [0, 1.05, 0.85] | [0, 0.02, 0.16] | 1.24 | 35 | n/a (INS) | 868 | Clear: desk surface unobstructed |
| s31 | emu2 | field.centre | [0, 0, 0] | 1.702 | [0, 1.72, 2.40] | [0, 1.65, 0] | 2.40 | 50 | 55.6 (eye) | 904 | Clear: open field, board=none |
| s32 | meredith | field.centre | [3.2, 0, -2.5] | 1.259 | [3.2, 1.35, 2.18] | [3.2, 1.22, -2.5] | 4.68 | 50 | 284.9 | 938 | Clear: open field, emu2 at [0,0,0] outside cone |
| s33 | emu1 | field.gunPos | [0.6, 0, 6.5] | 1.702 | [0.6, 0.85, 10.0] | [0.6, 1.45, 6.5] | 3.55 | 28 | 21.0 (eye) | 744 | Clear: lewisGun at z=12 is behind cam (z=10) |
| s34 | board 1934 | board.pos | [3.5, 0, 8.5] | 1.35 | [2.7, 1.38, 12.1] | [3.5, 1.35, 8.58] | 3.61 | 50 | n/a (MS) | 960 | Clear: open field, gun at [0,0,12] outside cone |
| s35 | farmer, poster | fence.post3 | [2.65, 0, -11.65] | 1.209 | [3.1, 1.25, -6.45] | [3.05, 1.15, -11.75] | 5.22 | 35 | 178.8 | 925 | Clear: farmer beside poster [3.5,0.92,-11.86] |
| s36 | flock, truck | truck.park | [18.0, 0, 11.5] | 1.20 | [14.5, 1.85, 17.5] | [17.5, 1.15, 11.5] | 6.74 | 28 | 110.8 (equiv) | 937 | Clear: open road shoulder |
| s37 | emu3, poster | fence.post3 | [2.82, 0, -11.45] | 1.702 | [3.22, 1.35, -9.05] | [3.22, 1.28, -11.55] | 2.55 | 50 | 52.3 (eye) | 519 | Clear: emu3 at x=2.82 (0.68m left of poster x=3.50) |

## 3. Word-Timed Actions & Face Rates

- s21: `wrench` sfx at 0.30 s (f845, 3f before "bolted" f848); `truck` bounce at 1.38 s (f877, 3f before "truck." f881). Faces: 7 states / 2.03 s = 3.45/s.
- s22: `flock` run from 0.0 s (f897).
- s23: `truck` bounce at 0.39 s (f984, 3f before "could" f987).
- s24: `gunner1` faces: 4 states / 1.10 s = 3.64/s.
- s25: `newspaper` spin starts 0.70 s, lands flat 1.45 s (f1082, 3f before "headlines," f1085).
- s27: `mp` smirk-then-talk at 2.33 s (f1205, 3f before "medals." f1208). Faces: 11 states / 3.06 s = 3.59/s.
- s28: `meredith`/`gunner1` faces: 4 states / 0.97 s = 4.12/s.
- s29: `tally` countBirds starts 1.41 s, ends 2.61 s (f1334, 3f before "birds," f1337).
- s30: `tally` countBullets starts 0.41 s, ends 1.61 s (f1399, 3f before "bullets." f1402).
- s31: `emu2` eyes narrow at 0.73 s (f1444, 3f before "bird." f1447). Faces: 5 states / 1.34 s = 3.74/s.
- s32: `meredith` faces: 3 states / 0.82 s = 3.66/s.
- s33: `emu1` faces: 9 states / 2.94 s = 3.06/s.
- s35: `farmer` hammer at 0.54 s (f1621, 3f before "bounty" f1624). Faces: 10 states / 3.19 s = 3.13/s.
- s36: `flock` run from 0.0 s (f1701).
- s37: `cut` on "price" (f1777); `emu3` eyes `wide` at 0.41 s (f1789, 3f before "heads." f1792) held to end (f1813).
