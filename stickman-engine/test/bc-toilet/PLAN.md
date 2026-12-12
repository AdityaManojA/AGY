# bc-toilet Plan ("Toilet Break", 42.0 s, 16 shots)

Files: `films/bc-toilet/film.json`, `test/bc-toilet/PLAN.md`.
Hardest 2 problems:
1. Keeping every character inside frame (>= 6% margin) and clear of the caption band (`y 1250..1440 px`) and top cards (`y 0.04..0.32`), while landing >= 90 px head diameter in wide shots (`s03` 5-person queue + Yami, `s12` 3-person squad + golem + hill, `s15` Asta + Yami + 42-toilet mountain).
2. Computing exact `s15 -> s16` continuous camera join including `inOutSine` drift end-state, plus fitting `s04` "DO NOT DISTURB" sign (`0.92 m`) inside 8% side margins below the `stat` card (`y <= 0.26`).

Targets: 16 contiguous shots `0.00..42.00` (1260 frames @ 30 fps); `headPx` 92-120 px (WS), 188 px (MWS), 224-259 px (MS), 275 px (MCU), 351 px (CU); >= 3 face keys/s in MS/MCU/CU; <= 7 sfx hits per 10 s; 0 occluded faces/signs.

| Shot | Subject (Anchor) | World [x,y,z] | Head Y | Cam Pos -> Target | d (m) | mm | Head px | X Edges @ d (6% clear) | LoS / Card Check |
|---|---|---|---|---|---|---|---|---|---|
| s01 | yami (yard.yami) | [726.4,0,2.85] | 1.244 | [726.6,0.85,7.35]->[726.4,1.15,2.85] | 4.51 | 38 | 224 | [725.20,727.60] (50% ctr) | clear; head y=0.48 >0.33 |
| s02 | asta (front), yami (q4) | [639.65,0,2.80], [641.3..640.1,0,0.3] | 1.134, 1.244 | [639.9,1.15,6.9]->[639.9,1.05,2.8] | 4.11, 6.60 | 35 | 227, 141 | [638.71,641.09], [637.99,641.81] | clear; heads y=0.47-0.48 |
| s03 | q1..q5 + yami (door) | 638.85..641.25; [641.8..640.0,0,-4.9] | 1.13..1.24 | [641.3,1.95,5.7]->[640.2,1.35,-1.5] | 4.47..10.76 | 38 | 94..227 | q5 <=641.82; yami <=642.55 | clear; heads y=0.48-0.61 |
| s04 | bathdoor sign | [640.0,1.76,-5.478] (w 0.92m) | n/a | [640.12,1.74,-2.48]->[640.0,1.8,-5.48] | 3.00 | 45 | n/a | visW=1.35m (15.9% margin) | clear; sign y=0.44..0.59 |
| s05 | asta + golem | [717.1..717.7,0,1.6..4.6]; golem z=-5.5..-2.2 | 1.134 | [718.8,1.55,10.6]->[718.3,1.65,-1.5] | 9.0..6.0 | 31 | 92..138 | [715.49,721.37] at t0 | clear; golem top y=0.21 |
| s06 | noelle (yard.noelle) | [719.6,0,4.20] | 1.144 | [720.2,1.18,8.2]->[719.5,1.08,4.2] | 4.06 | 36 | 236 | [718.36,720.64] (45% margin) | clear; head y=0.48 |
| s07 | magna (yard.magna) | [721.5,0,3.80] | 1.184 | [721.1,1.25,7.85]->[721.5,1.18,3.8] | 4.07 | 42 | 275 | [720.52,722.48] (50% ctr) | clear; pomp top y=0.37 |
| s08 | asta (hideout.fire) | [398.4..401.5,0.8..0.3,1.5] | 1.27..0.77 | [400.0,1.45,8.4]->[400.0,1.4,1.5] | 6.90 | 28 | 108 | [397.50,402.50] (7%+ clear) | clear; wall z=9.05 (0.65m) |
| s09 | bathdoor (blast) | [640.0,1.22,-5.55] | n/a | [639.4,1.45,-0.75]->[640.0,1.35,-5.55] | 4.84 | 28 | n/a | visW=3.50m (door 1.66m) | clear; door flies +X/+Y |
| s10 | yami (corridor.door) | [640.0,0,-5.25..-3.85] | 1.244 | [640.25,1.30,-0.05]->[640.0,1.2,-4.55] | 5.20..3.80 | 38 | 195..267 | [638.80,641.20] (50% ctr) | clear; head y=0.49 |
| s11 | yami (yard.yami) | [726.4,0,2.85] | 1.244 | [726.6,0.65,8.2]->[726.4,1.35,2.85] | 5.40 | 38 | 188 | [724.96,727.84] (50% ctr) | clear; head y=0.52 |
| s12 | asta/noelle/magna + golem + hill | [717.7..721.5,0,3.8..4.2] | 1.13..1.18 | [719.7,1.85,11.4]->[719.6,2.3,-2.5] | 7.20..7.86 | 30 | 102..111 | [717.00,722.30] (8.5%+ clr) | clear; heads y=0.61 <0.65 |
| s13 | yami (corridor.door) | [640.65,0,-4.65] | 1.244 | [640.25,1.30,-0.35]->[640.2,1.25,-4.85] | 4.32 | 38 | 235 | [639.05,641.35] (30% R clr) | clear; head y=0.50 |
| s14 | yami (corridor.door) | [640.65,0,-4.65] | 1.244 | [640.65,1.26,-0.85]->[640.65,1.24,-4.65] | 3.80 | 50 | 351 | [639.88,641.42] (50% ctr) | clear; single CU y=0.50 |
| s15 | asta (scrub), yami (door) | [799.35,0,0.4], [802.15,0,-1.1] | 1.134, 1.244 | [800.4,1.95,7.1]->[800.3,2.0,-2.2] | 6.70, 8.20 | 30 | 119, 98 | [798.07,802.59], [797.54,803.08] | clear; pile top y=0.34 >0.33 |
| s16 | asta (toiletroom.scrub) | [799.35,0,0.40] | 0.89 | [799.55,1.08,4.1]->[799.4,0.92,0.4] | 3.71 | 36 | 259 | [798.36,800.44] (47% ctr) | clear; cont. join exact |
