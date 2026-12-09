# light-c2 Plan
Files: `src/sets/shenandoah.js`, `src/sets/index.js`, `src/light/presets.js`, `films/light-c2/film.json`, `test/light-c2/PLAN.md`.
Hardest problems: (1) Keeping every zone's ground/mountains/trees/clouds inside `r<=36m`, `y<=19.5m` with zero void from 28mm WS; (2) `flash`/`bolt` visibly lighting unlit `MeshBasicMaterial` actors via `lightPreset.grade`/`bloom`/`rim` + 3D lights deterministically.
Targets: frame mean luma >=0.38 (normal), >=0.72 (flash peak); actor head >=54px in WS, >=140px in MS; >=10 distinct objects per zone WS.
Test film: s01 tower+towerfire+bolt/flash; s02 road+truck ride+bolt; s03 yard+transformer spark+bolt; s04 station interior+window bolt; s05 pool+bear walk/steal/bonk; s06 hall cases+spotlights.

| Shot | Subject & Anchor (World) | Head Y | Cam Pos -> Target | d (m) | mm | Head px | LOS Check |
|---|---|---|---|---|---|---|---|
| s01 | `c1` tower.base->run `[0,0,1.5..5.5]` | 1.18 | `[0,2.2,13.5]` -> `[0,2.6,-0.5]` | 9.6 | 28 | 78 | Clear; trees `\|x\|>=6.5` |
| s02 | `c1` truck `seat.pilot` `[78.2,1.42,-0.75]` | 1.42 | `[79.4,2.05,12.8]` -> `[79.4,1.5,-1]` | 13.8 | 28 | 54 | Clear; flat road/shoulder |
| s03 | `c1` yard.lawn `[160,0,1.2]` | 1.18 | `[160,2.15,11.8]` -> `[160.4,2.2,-1]` | 10.6 | 28 | 70 | Clear; fence `\|x-160\|>=2.6` |
| s04 | `c1` station.desk `[239.6,0,-0.7]` | 1.18 | `[240,1.45,3.95]` -> `[240,1.4,-1.5]` | 4.7 | 28 | 160 | Clear; 0.85m inside wall |
| s05 | `c1` pool.bank `[320,0.16,-0.8]` + bear | 1.34 | `[320.6,1.65,5.1]` -> `[320.6,1.05,-0.6]` | 5.9 | 32 | 144 | Clear; open water `y=0.04` |
| s06 | `hall.cases` `[400,1.45,-0.4]` | 1.45* | `[400,1.72,4.0]` -> `[400,1.45,-0.4]` | 4.4 | 35 | 212* | Clear; rope `y=0.78` below |
