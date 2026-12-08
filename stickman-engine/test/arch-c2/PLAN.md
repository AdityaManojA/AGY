# arch-c2 PLAN
Files: `src/sets/bridges.js`, `src/sets/index.js` (register `bridges`), `films/arch-c2/film.json`, `test/arch-c2/PLAN.md`.
Hardest problems: (1) Slab sag/crack/break deformation synced with cart roll/fall and force arrows without seams; (2) Monumental 3-tier aqueduct filling a 24mm 9:16 frame from 70m with zero world-edge gaps.
Test film (`arch-c2`, 1080x1920, 30fps, 12s): s01 tests valley.wide, voussoirs build & traffic flow; s02 tests slab load & squeeze/stretch arrows + cart roll; s03 tests underside crack, break & cart/oxen fall; s04 tests arch cart roll, voussoirs glow & archflow; s05 tests yard teststone squeeze/snap, chips & background coins spill; s06 tests golden-hour 24mm aqueduct WS.
Look targets: valley luma ~0.58, golden-hour aqueduct ~0.55; voussoirs/arrows glossy specular; >=12 distinct props behind each bridge in MS.

| Shot | Subject & Anchor (world) | Head Y | Cam Pos -> Target | d (m) | mm | Head px | LOS check |
|---|---|---|---|---|---|---|---|
| s01 | marcus `yard.carver` [5.8,0,4.8] | 1.25 | [0,6,22] -> [0,1.4,-7] | 18.8 | 28 | 40 | clear over river |
| s02 | gaius `slab.west`+off [-4.0,1.6,-14.9] | 2.85 | [-0.8,2.5,-2.5] -> [-0.8,1.9,-14] | 12.8 | 28 | 58 | clear over river |
| s03 | slab underside `slab.deck` [0,1.6,-14] | - | [0.8,0.35,-9.2] -> [0,1.15,-14] | 5.0 | 35 | - | clear 1.55m above water |
| s04 | marcus `arch.deck`+off [3.2,2.9,0.9] | 4.15 | [0,1.6,13.5] -> [0,1.4,0] | 13.3 | 28 | 56 | clear over river |
| s05 | marcus `yard.carver` [5.8,0,4.8] | 1.25 | [13.4,1.35,10.2] -> [7.4,1.15,4.2] | 9.3 | 28 | 80 | clear across yard |
| s06 | aqueduct `aqueduct.centre` [-140,0.2,6] | - | [-140,15,70] -> [-140,14,0] | 70.0 | 24 | - | clear 15m above gorge |
