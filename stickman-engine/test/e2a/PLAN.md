# e2a Plan: Outback Set, Flock, War Props, Lighting
Files: `src/sets/flock.js`, `src/sets/warProps.js`, `src/sets/outback.js`, `src/light/presets.js`, `src/sets/index.js`, `films/e2a/film.json`, `test/e2a/PLAN.md`.
Hardest problems:
1. 400-bird instanced flock with 3-6 px distance-clamped inverted-hull outlines and closed-form 6-frame behaviour blending without mutable state.
2. Closed-form Lewis gun fire (10 Hz muzzle flash, recoil, arcing brass casings) and jam smoke, plus truck road-following + bounce.
Test coverage (12 s): s01 field WS (300 graze -> scatter); s02 dam (charge -> fall n=5); s03 road (truck drive+bounce, flock run); s04 lewisGun MS (fire -> jam); s05 dusk WS (posters on fence, DAY 3 board).
Palette targets: noon luma 110-175, dusk luma 70-120, sat 0.35-0.60, orange >=25%, blue 15-45%.

| Shot | Subject | Anchor [x,y,z] | HeadY | CamPos | CamTarget | Dist | mm | HeadPx | LOS |
|---|---|---|---|---|---|---|---|---|---|
| s01 | Field + 300 flock | field.centre [0,0,0] | 1.65 | [0,3.2,22] | [0,1.2,-8] | 22.1 | 28 | 34 | clear above wheat |
| s02 | Dam + charge/fall | dam.bank [-26,0.75,10.5] | 2.25 | [-23.5,4.4,17.5] | [-26,0.5,2.0] | 16.2 | 28 | 47 | clear over bank |
| s03 | Truck + run flock | road.bend [0,0,16] | 1.65 | [2,2.4,28] | [0,1.1,16] | 12.2 | 28 | 61 | clear over road |
| s04 | lewisGun MS | field.gunPos [0,0,12] | 0.85 | [1.6,1.25,15.2] | [0,0.85,12] | 3.6 | 35 | 259 | clear |
| s05 | Dusk road+posters | board.pos [3.5,0,8.5] | 1.35 | [0,2.2,17] | [0,1.1,-10] | 8.8 | 28 | 85 | clear |

## Fix F7
Files: `src/sets/outback.js`, `src/light/presets.js`, `src/sets/inserts.js`, `src/sets/deskProps.js`, `films/e2a/film.json`, `test/e2a/PLAN.md`.
Hardest problems: (1) >=60% wheat coverage at <1.2 s render time via multi-blade instanced clumps; (2) dam framing showing bank, 13m water and charging emus together.
Targets: wheat 10,800 clumps (~78% coverage); noon sat 0.48, orange 34%, blue 32%; dusk luma 94; stamp exits >2.5 m in 8 frames with splats outside imprint.
