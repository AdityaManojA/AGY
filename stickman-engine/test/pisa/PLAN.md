# Pisa Film Plan

Files: `src/sets/pisa.js`, `films/pisa/film.json`, `test/pisa/PLAN.md`.
Hardest two problems: (1) Exaggerated toy-scale lean (`displayLean = leanDeg * 2.2`, so 5.5 -> 12.1 deg, 4.0 -> 8.8 deg) pivoted at the +x base edge with 1.76 m buried footing and side-on cameras (`|dx|` small, `rollDeg: 0`) so the lean reads across the frame without lifting, while hiding the `curve` guide line (`on: false`) from s14 onward; (2) Full side-cutaway framing (`z=12.8..15.6, y=2.9..3.6`, rim ray > +0.76 m above `z=10.5`) so s04/s09 show the whole 3F stub + sinking clay/sand strata, s16-s17 show tower base + high side + weights + inclined pipes + rising buckets + `eng` at ground level, and s20-s21 align the foreground `tourist` (~1/3 frame height, `cheer` raised hands) onto the tower's +x flank.
Look targets: mean luma 0.50-0.68 sunny / 0.38-0.50 dusk, head diameter 213-236 px in s20-s21 MS and 231-253 px in eng MCU, >= 10 distinct objects per frame, outline 5-16 px, caption centerY 0.705, cards within 8% horizontal margin.

| Shot | Subject | Anchor & World Pos | Head Y | Cam Pos -> Target (to) | Dist (m) | mm | Head (px) | LOS Check |
|---|---|---|---|---|---|---|---|---|
| s01 | Tower base & Piazza | `tower.base` [0,0.03,0] | - | [1.5,3.2,27.5] -> [0,6.5,0] | 27.74 | 24 | - | Clear central lawn/path |
| s02 | Mason at hut | `mason.hut` [-6.8,0.03,6.2] | 1.21 | [-5.8,1.75,11.6] -> [-6.6,1.5,6.2] | 5.47 | 35 | 171 | Open +z hut front; clear >=1m |
| s03 | Mason & leaning stub | `plaza.front` [-1.8,0.03,7.2] | 1.21 | [0.6,2.5,18.0] -> [-0.4,3.6,2.5] | 15.57 | 24 | 57* | (*d=11.1m); side-on 3.7 deg; clear |
| s04 | Soil cutaway + 3F stub | `tower.base` [0,0,0] | - | [0.2,3.0,13.0] -> [0.2,2.0,0] | 13.04 | 24 | - | Ray z=10.5 y=+1.44m > 0; stub+strata fit |
| s05 | Pisan soldier at war | `plaza.front` [-1.8,0.03,7.2] | 1.22 | [-2.2,1.5,11.1] -> [-1.8,1.35,7.2] | 3.93 | 35 | 237 | Clear open plaza; war count=0 |
| s06 | 3 enemy banners | `tower.base` [0,0,0] | - | [0.0,2.4,17.0] -> [0,2.2,5.2] | 11.80 | 24 | - | Clear to banners z=5.2..5.6 |
| s07 | Overgrown 3F stub | `tower.base` [0,0,0] | - | [-2.0,3.4,16.0] -> [0,3.8,0] | 16.13 | 24 | - | Clear open lawn |
| s08 | Mason & soldier cheer | `plaza.front` [-1.8,0.03,7.2] | 1.21 | [-0.9,1.6,11.4] -> [-1.4,2.1,6.2] | 5.25 | 28 | 174 | Actor d=4.30m; clear plaza |
| s09 | Soil clay packing + 3F | `tower.base` [0,0,0] | - | [0.2,2.9,12.8] -> [0.2,2.0,0] | 12.83 | 24 | - | Ray z=10.5 y=+1.46m > 0; stub+clay fit |
| s10 | Ghostfall collapse | `plaza.left` [-4.8,0.03,6.0] | 1.21 | [4.5,5.2,32.0] -> [5.5,6.8,0] | 32.08 | 24 | 24* | (*wide disaster); clear lawn |
| s11 | Work restarts 3->5.5F | `tower.base` [0,0,0] | - | [-0.4,5.5,18.5] -> [0.6,6.5,0] | 18.55 | 24 | - | Side-on 3.1 deg; full 5.5F in frame |
| s12 | Upper floors 5.5->8F | `tower.base` [0,0,0] | - | [0.6,11.2,12.2] -> [0.6,11.8,0] | 12.21 | 28 | - | Side-on 0 deg; guide ON |
| s13 | Banana curve + axis | `tower.base` [0,0,0] | - | [0.8,6.8,22.8] -> [0.8,9.0,0] | 22.91 | 24 | - | Side-on 0 deg; guide ON |
| s14 | 1990 extreme 5.5 (12.1) | `tower.base` [0,0,0] | - | [0.8,3.2,21.5] -> [1.4,8.8,0] | 22.23 | 24 | - | Side-on 1.6 deg; guide OFF |
| s15 | Eng + closed fence | `plaza.front` [-1.8,0.03,7.2] | 1.21 | [-2.2,1.6,11.2] -> [-1.2,1.8,5.2] | 4.04* | 35 | 231 | (*d_eng=4.04m); side-on behind; guide OFF |
| s16 | Side cutaway + eng + dig | `plaza.high` [-7.0,0.03,-0.35] | 1.21 | [-2.0,3.6,15.6] -> [-2.0,1.8,0] | 15.70 | 24 | 38* | (*d_eng=16.7m); ray z=10.5 y=+0.76m > 0 |
| s17 | Side cutaway buckets | `plaza.high` [-7.0,0.03,-0.35] | 1.21 | [-2.2,3.1,14.2] -> [-2.2,1.4,0] | 14.34 | 24 | 42* | (*d_eng=15.4m); ray z=10.5 y=+0.97m > 0 |
| s18 | Swing back 5.5->4.0 | `tower.base` [0,0,0] | - | [0.4,3.8,21.5] -> [1.2,8.8,0] | 22.14 | 24 | - | Same side-on view 2.1 deg; guide OFF |
| s19 | Eng hand up stop | `plaza.front` [-1.8,0.03,7.2] | 1.21 | [-1.0,1.5,10.8] -> [-1.8,1.4,7.2] | 3.69 | 35 | 253 | Clear; tower side-on behind; guide OFF |
| s20 | Tourist hold-up pose | `plaza.tourist` [2.16,0.03,17.2] | 1.20 | [1.55,1.38,20.5] -> [1.2,5.2,0] | 3.36* | 24 | 213 | (*d_tourist=3.36m); handL aligns tower +x |
| s21 | Sunny Pisa finale | `plaza.tourist` [2.16,0.03,17.2] | 1.20 | [1.55,1.38,20.1] -> [1.2,5.2,0] | 2.97* | 24 | 236 | (*d_tourist=2.97m); tourists+umbrellas behind |
