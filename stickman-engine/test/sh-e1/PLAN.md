# sh-e1 Plan

Files: `src/characters/{shapes,hairHatsProps,poses,Character}.js`, `src/main.js`, `src/core/timeline.js`, `films/sh-e1/film.json`, `test/sh-e1/PLAN.md`.
Hardest problems:
1. Closed-form `hatKnocks` world-space ballistic arc + 0.5s post-land stomp squash without mutable state.
2. Rendering hair underneath hats so knocked-off hats reveal hair/bald head, and keeping `hookstick` attached to right hand across all poses.
Test coverage: Shot 1 shows `strawhat` knock + stomp + `hookstick` + `swingstick` + `grabhead` + wide eyes; Shot 2 shows 8 cast members (`burly`, `copcap`, `robe`, `sleeves`) in 8 distinct new poses; Shot 3 shows `punch`, `run`, `gavel`.

| Shot | Subject | Anchor & World Pos | Head Y | Cam Pos -> Target | Dist (m) | mm | Head px | LoS Check |
|---|---|---|---|---|---|---|---|---|
| s1 | walter, teen1 | center `[0,0,0]` + `[-0.35,0,0.8]`, `[0.35,0,0.8]` | 1.18, 1.09 | `[0,1.15,4.95]` -> `[0,1.05,0.8]` | 4.15 | 35 | 225 | Clear (box at `z=-0.4` behind) |
| s2 | 8 cast lineup | center `[0,0,0]` + `[-1.96..1.96,0,0.8]` | 1.09..1.27 | `[0,1.25,9.6]` -> `[0,1.10,0.8]` | 8.80 | 35 | 106 | Clear (box at `z=-0.4` behind) |
| s3 | docker, teen2, hatting | center + `[-0.4,0,0.8]`, `[0.4,0,0.8]`, `[0,-0.0,0.1]` | 1.27, 1.09, 1.18 | `[0,1.15,4.95]` -> `[0,1.05,0.8]` | 4.15 | 35 | 225 | Clear (box at `z=-0.4` behind) |
