# fell PLAN
Files: `films/fell/film.json` (55.8 s, 23 shots, 1080x1920 @ 30 fps), `test/fell/PLAN.md`.
Hardest problems: (1) Exact `continuous` camera joins (s02, s03, s06, s09, s13, s14, s19, s23) matching `evalCamera(prev, 1.0)` with drift while holding faces in y 700..1150 px (below cards at y<=0.32 and above captions at 1250..1440 px) and WS head sizes >= 90 px; (2) Framing `station` shots so `PANGUANA` sign stays >= 8% inside frame (s04, s05, s22, s23) or cleanly off-screen (s06, s21), and keeping `s20` sombre (no shake, no sfx, no comic faces).
Word-timed actions lead words by 2-4 frames; SFX <= 6 hits/10s (`whoosh`, `thunder`, `levelUp` at 3.35/12.6/30.6/38.65/49.15, `slam`, `groan`, `splash`, `drip`, `bubbles`, `rustle`, `flutter`).

| shot | subject | anchor / world pos | head y | cam pos -> target | d | mm | headPx | LOS (>0.5m clear) | card overlap |
|---|---|---|---|---|---|---|---|---|---|
| s01 | juliane (`seatrow.seat1`) | `sky.row` [-0.56,0.89,0.06] | 1.88 | [-0.35,1.48,3.65] -> [-0.52,1.72,0.06] | 3.62 | 32 | 236 | `|x|<3.6` corridor clear | headTop 766 > 634; cap <1250 |
| s02 | juliane (`seatrow.seat1`) | `sky.row` [-0.56,0.89,0.06] | 1.88 | [2.10,3.80,7.70] -> [-0.30,0.85,0.00] | 8.31 | 32 | 103 | `|x|<3.6` corridor clear | headY 759 > stat 498; <1250 |
| s03 | juliane (`seatrow.seat1`) | `sky.row` [-0.56,0.89,0.06] | 1.88 | [-0.45,1.75,2.55] -> [-0.56,1.75,0.06] | 2.50 | 32 | 341 | `|x|<3.6` corridor clear | headTop 700 > 634; <1250 |
| s04 | julold | `station.porch` [78.2,0.65,-2.1] | 1.82 | [78.2,1.68,2.50] -> [78.2,1.55,-2.10] | 4.60 | 35 | 203 | clearing center clear | headTop 740 > 634; sign 9.9% |
| s05 | mother, father, littlej | `station.porch`/table [78.2..82.5] | 1.83/1.20/1.02 | [79.6,1.92,6.20] -> [79.5,1.45,-1.70] | 8.35/7.90/5.50 | 28 | 89/95/136 | clearing `|x-80|<6.4` | heads 899..1097; sign >=8.9% |
| s06 | father, littlej | `station.bank` [83.75..84.65,0,0.6] | 1.20/1.02 | [84.1,1.38,3.75] -> [84.2,1.05,0.60] | 3.27/3.09 | 28 | 228/242 | 0.92m clear of rock | heads 894/974 > stat 498 |
| s07 | worker1, worker2 (`canoe`) | [481.0,0,-3.5] mid | 0.95 | [480.5,3.20,5.60] -> [481.0,0.80,-3.50] | 9.38 | 32 | 91 | open river clear | headY 933 > stat 498 |
| s08 | juliane, mother, pass1/2 | `cabin.seatA`/`B` [158.61..159.29,0.12,-1] | 1.11/1.13 | [159.15,1.32,2.75] -> [158.95,1.08,-1.0] | 3.79/3.76 | 32 | 225/227 | aisle >1.4m clear | heads 946/937; badge clear |
| s09 | juliane, mother, pass1/2 | `cabin.seatA`/`B` [158.61..159.29,0.12,-1] | 1.11/1.13 | [159.05,1.24,1.85] -> [158.95,1.12,-1.0] | 2.89/2.86 | 32 | 295/298 | aisle >1.3m clear | heads 966/955; badge clear |
| s10 | `airliner` (no actor) | [239.5,2.40,-2.5] mid | n/a | [240.0,2.90,14.2] -> [239.5,2.40,-2.50] | 16.72 | 28 | n/a | clouds r>=19.5m clear | hpbar clear |
| s11 | `airliner` breakup (no actor) | [241.7,2.15,-2.5] mid | n/a | [241.0,3.20,18.8] -> [241.5,1.80,-2.50] | 21.35 | 28 | n/a | clouds r>=19.5m clear | float -40 HP clear of plane |
| s12 | juliane (`wreckseat`) | `floor.seat` [319.11,0.25,-0.35] | 1.24 | [320.1,1.90,7.00] -> [319.6,1.10,-0.35] | 7.45 | 32 | 115 | clearing `|x-320|<2.9` | headY 928; hpbar clear |
| s13 | juliane | `floor.stand` [321.15,0,0.55] | 1.16 | [321.15,1.08,5.45] -> [321.15,0.82,0.55] | 4.90 | 32 | 174 | clearing `|x-320|<2.9` | headY 842; floats above head |
| s14 | juliane | `floor.stand` [321.15,0,0.55] | 1.16 | [320.95,1.18,3.60] -> [320.95,1.02,0.55] | 3.06 | 32 | 279 | clearing `|x-320|<2.9` | headTop 742 > stat 449 |
| s15 | juliane (wading) | `stream.wade` [400.0,-0.34,0.7] mid | 0.82 | [400.2,1.35,5.60] -> [400.0,0.55,0.70] | 4.93 | 32 | 173 | stream center >=1.5m | headY 866; badge clear |
| s16 | juliane (floating) | `river.swim` [478.9,-0.75,1.0] mid | 0.38 | [478.5,2.25,9.00] -> [478.5,0.30,-0.50] | 8.23 | 32 | 104 | open river clear | headY 1008; badge clear |
| s17 | juliane | `river.bank` [486.2,0.18,0.8] | 1.34 | [486.4,1.44,4.70] -> [486.2,1.25,0.80] | 3.91 | 40 | 273 | open sandbank clear | headY 911 > stat 461 & float |
| s18 | juliane | `hut.floor` [559.1,0.45,-1.7] | 1.61 | [559.4,1.68,2.55] -> [559.35,1.38,-1.65] | 4.26 | 35 | 219 | 2.6m ahead of shelter | headTop 748 > stat 498 |
| s19 | worker1, worker2, juliane | `hut.path`/floor [556.5..559.1] | 1.18/1.19/1.44 | [558.1,1.80,5.20] -> [557.8,1.25,-0.80] | 5.33/4.83/7.00 | 35 | 175/193/133 | hut clearing clear | heads 940..985; badge clear |
| s20 | juliane, worker1 (`canoe`) | [479.5,0,-1.85] mid | 0.95 | [480.0,2.05,7.00] -> [479.8,0.85,-1.60] | 8.93 | 32 | 96 | open river clear | headY 941; badge clear |
| s21 | julold | `station.table` [82.1,0,-1.3] | 1.17 | [82.2,1.62,3.55] -> [82.1,1.48,-1.30] | 4.87 | 40 | 219 | clearing clear | headY 1096; net ~604 > stat 461 |
| s22 | julold | `station.porch` [78.2,0.65,-2.1] | 1.82 | [79.4,2.00,6.70] -> [79.1,1.50,-2.00] | 8.88 | 32 | 96 | clearing clear | headY 898; sign 12.7% |
| s23 | julold | `station.porch` [78.2,0.65,-2.1] | 1.82 | [78.2,1.75,2.50] -> [78.2,1.48,-2.10] | 4.61 | 35 | 202 | clearing clear | headY 822; sign 8.6% |
