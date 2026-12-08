# PLAN: ae-c2 (greece set)

Files: `src/sets/greece.js`, `films/ae-c2/film.json`, `test/ae-c2/PLAN.md`.
Hardest two problems: (1) framing bed, house, 6m crag, 8m-offset boulder and sea inside a portrait 28mm WS from 8m while keeping sea visible over the coastal bluff; (2) pinch-free zenith clouds for low-angle sky shots plus deterministic eagle, tortoise, glint, crowd, dust and smoke.
Look targets: day face luma ~245/255 (>=215), dusk >=190/255; >=25 objects in hill & theater WS, >=12 in temple MCU.

| Shot | Subject | Anchor [x,y,z] | HeadY | Cam pos -> target | d(m) | mm | HeadPx | LoS check |
|---|---|---|---|---|---|---|---|---|
| s01 | aeschylus+hill | hill.bed [0,0,0.15] | 1.01 | [0.5,3.35,8.15] -> [-0.3,1.35,-3.5] | 8.66 | 28 | 86 | Clear grass z=8.15..0.15 |
| s02 | aeschylus+sky | hill.ground [0,0.25,6.15] | 1.01 | [0,0.35,6.15] -> [0,3.6,0.15] | 6.00 | 24 | 107 | Clear grass z=6.15..0.15 |
| s03 | aeschylus+crowd | theater.stage [90,0.1,0] | 1.28 | [90,3.05,11.3] -> [90,1.3,-0.5] | 11.5 | 28 | 65 | Ray 0.59m above crowd heads |
| s04 | hoplite+dust | plain.run0 [-94,0,0] | 1.18 | [-88,1.35,4.4] -> [-88,1.05,0] | 4.40 | 35 | 212 | Clear plain z=4.4..0 |
| s05 | seer+bowl | temple.seer [0,0,88.9] | 1.16 | [0.35,1.4,93.3] -> [0,1.12,89.5] | 4.42 | 50 | 302 | Bowl at z=90 below head ray |
| s06 | stele+cypress | tomb.stone [80,1.3,81.84] | - | [79.2,2.15,74.8] -> [80.4,1.25,81.8] | 7.14 | 28 | - | Clear hilltop z=74.8..81.84 |
| s07 | eagle+tortoise+glint | hill.bed [0,0,0.15] | 1.01 | [0.6,3.2,9.4] -> [-0.2,2.2,-3.5] | 9.80 | 24 | 65 | Clear grass; crag/boulder in frame |
