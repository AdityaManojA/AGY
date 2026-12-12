# Black Clover ("Zero Mana") Plan
Files: `films/blackclover/film.json`, `test/blackclover/PLAN.md` (54.6 s, 23 shots, 1080x1920 @ 30 fps).
Hardest problems: (1) keeping faces at `y_frac ~ 0.50-0.53` (strictly between cards `0.04-0.32` / floats `0.40-0.46` and caption band `1250-1440 px`) across low poses (`pushup`, `knocked`, `sofa`); (2) computing exact drift-inclusive continuous joins (`s11->s12`, `s18->s19`, `s20->s21`) and frame-0 slash/wisps visibility.

| Shot | Subject & Anchor | World Pos | Head Y | Cam Pos -> Target | d (m) | mm | Head px | LOS / Card & Caption Check |
|---|---|---|---|---|---|---|---|---|
| s01 | `asta` @ `battle.hero` | [0,0,0] | 1.13 | [0.2,0.9,3.6] -> [0,1.15,0] | 3.61 | 32 | 236 (MS) | Clear (walls \|x\|>4.5); y=0.50 below stat 0.26, above 1250px |
| s02 | set `church+skull` | [80,0,0] | n/a | [80.6,1.9,9.6] -> [80,4.0,-6] | 15.75 | 28 | n/a (set) | Clear center path; skull y=0.18-0.58 clear of captions |
| s03 | `lily` @ `church.door` | [80,0.22,-2.5] | 1.39 | [80.3,1.25,1.8] -> [80.3,1.1,-2.2] | 4.01 | 36 | 239 (MS) | Clear porch/yard; y=0.43 below badge 0.16, above 1250px |
| s04 | `kidasta`/`kidyuno` @ `church.yard` | [80,0,1.5] | 1.00 | [80,1.15,6.3] -> [80,1.05,1.5] | 4.80 | 32 | 178 (MWS) | Clear yard (fences \|x\|>5.5); y=0.51 below float 0.42 |
| s05 | `kidasta` (`pushup`) @ `church.yard` | [80,0,1.5] | 0.39 | [80.35,0.75,4.3] -> [80.35,0.45,1.5] | 2.82 | 30->44 | 284->416 | Clear yard; y=0.52 below +1000 STR floats 0.40-0.44 |
| s06 | `tower.a..d` @ `tower.b` | [159.45,0,0.5] | 1.15 | [160,1.35,8.8] -> [160,1.25,0.5] | 8.30 | 32 | 103 (WS) | Clear r=12.2m hall; y=0.51 below badge 0.16, above 1250px |
| s07 | `yuno` @ `tower.b` | [159.45,0,0.5] | 1.17 | [159.45,1.3,4.9] -> [159.45,1.2,0.5] | 4.40 | 36 | 218 (MS) | Clear hall; y=0.51 below stat 0.23, above 1250px |
| s08 | `asta` @ `tower.d` | [161.65,0,0.5] | 1.13 | [161.65,1.25,3.4] -> [161.65,1.2,0.5] | 2.90 | 38 | 349 (CU) | Clear hall; y=0.52 below NO DROP 0.44, chin 1173px<1250px |
| s09 | `asta`/`yuno`/`revchi` @ `ruins.asta` | [239.8,0,1.2] | 1.13 | [240,1.45,8.2] -> [240,1.25,0] | 7.01 | 32 | 122 (WS) | Clear courtyard; knocked y=0.60 (1152px<1250px) |
| s10 | `asta` (`getup`) @ `ruins.down` | [239.6,0,0.9] | 1.04 | [239.6,0.72,5.1] -> [239.6,1.05,0.9] | 4.21 | 36 | 228 (MS) | Clear courtyard; y=0.50 clear of captions |
| s11 | `asta` @ `ruins.asta` | [239.8,0,1.2] | 1.13 | [240,1.45,7.6] -> [240,1.25,1.2] | 6.40 | 30 | 125 (WS) | Clear courtyard; y=0.52 below stat 0.26, above 1250px |
| s12 | `asta` @ `ruins.asta` | [239.8,0,1.2] | 1.11 | [239.85,1.22,4.45] -> [239.8,1.18,1.2] | 3.25 | 36 | 295 (MCU) | Clear courtyard; y=0.52 below stat 0.26, above 1250px |
| s13 | `asta`/`yuno` @ `ruins.asta` | [239.8,0,1.2] | 1.13 | [240.5,1.35,6.2] -> [240.5,1.22,0.6] | 5.05 | 34 | 180 (MWS) | Clear courtyard; y=0.52 below stat 0.23 & float 0.42 |
| s14 | `asta` @ `arena.center` | [320,0,0.5] | 1.16 | [320,1.40,7.9] -> [320,1.12,0.5] | 7.41 | 28 | 101 (WS) | Clear oval sand (r<11.8m); knocked y=0.57<1250px |
| s15 | `cap1..3`,`yami` @ `arena.balcony2` | [320,4.2,-7.2] | 5.40 | [320,5.55,-1.4] -> [320,5.45,-7.2] | 5.80 | 36 | 166 (MWS) | Clear above parapet y=4.55; y=0.51 below 0/9 OFFERS 0.44 |
| s16 | `yami` @ `arena.land` | [321.6,0,0.8] | 1.24 | [321.6,1.40,6.2] -> [321.6,1.32,0.8] | 5.40 | 36 | 178 (MWS) | Clear sand (from 7.82m/32mm=109px WS); y=0.51 below badge |
| s17 | `asta`/`yami` @ `arena.land` | [321.6,0,0.8] | 1.19 | [321.6,1.32,4.45] -> [321.6,1.22,0.81] | 3.64 | 38 | 278 (MCU) | Clear sand; y=0.51 below stat 0.23, above 1250px |
| s18 | `asta` (`sofa`) @ `hideout.sofa` | [398,0.09,-0.6] | 1.05 | [398,1.24,3.8] -> [398,1.12,-0.6] | 4.40 | 38 | 230 (MS) | Clear inside hall (x>393.5, z<9.2); y=0.52 below stat 0.26 |
| s19 | `asta` @ `hideout.sofa` | [398,0.09,-0.6] | 1.20 | [398,1.32,2.8] -> [398,1.22,-0.6] | 3.40 | 38 | 298 (MCU) | Clear inside hall; y=0.51 below OVERRIDE 0.42 |
| s20 | `asta`/`liebe` @ `ritual.asta` | [479.15,0,0.3] | 1.13 | [480,1.55,6.5] -> [480,1.30,0.3] | 6.20 | 24 | 103 (WS) | Clear inside pillar ring (brazier >1.7m); y=0.52 below badge |
| s21 | `asta`/`liebe` @ `ritual.asta` | [479.55,0,0.3] | 1.15 | [480,1.32,4.4] -> [480,1.20,0.3] | 4.10 | 34 | 221 (MS) | Clear circle; y=0.51 below stat 0.23, above 1250px |
| s22 | `asta`/`yami` @ `battle.hero` | [0,0,0] | 1.19 | [0,1.35,3.6] -> [0,1.24,-0.05] | 3.65 | 38 | 278 (MCU) | Clear (walls \|x\|>4.5); y=0.51 below badge & -9999 0.42 |
| s23 | `asta` @ `skulltop.edge` | [559.4,0,1.2] | 1.13 | [559.6,1.45,7.8] -> [560,1.35,-2.5] | 6.62 | 28 | 113 (WS) | Clear plateau (horns \|x\|=4.8); y=0.53 below badge 0.16 |
