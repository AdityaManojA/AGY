# fell-c2 PLAN
Files: `src/sets/jungle.js` (`buildJungle`, set `"jungle"`), `films/fell-c2/film.json` (16s, 8x2s), `test/fell-c2/PLAN.md`.
Hardest problems: (1) Keeping `sky` `seatrow` near origin for MS while clouds/rain/canopy/lightning animate deterministically inside 30 m with readable face fill; (2) 1960s 4-engine turboprop `airliner` breakup + opaque water plane cuts (`stream.wade` knee-thigh, `river.swim` waist) + 28 mm zero-void rainforest walls inside 30 m/zone.
Coverage: s01 `sky` `seatrow.seat1`+`fall`; s02 `station` WS; s03 `cabin` `flash`+`shake`; s04 `stormair` `fly`+`strike`+`breakup`; s05 `floor` `wreckseat`+`candy`; s06 `stream.wade` cut; s07 `river.swim`+`canoe` arrive; s08 `hut` dusk+`fuelcan`.

| shot | subject | anchor / world pos | head y | cam pos -> target | d | mm | headPx | LOS (>0.5m clear) |
|---|---|---|---|---|---|---|---|---|
| s01 | juliane (`seatrow.seat1`) | `sky.row` [-0.58,0.89,0.08] | 1.88 | [-0.35,1.80,3.70] -> [-0.45,1.60,0.08] | 3.63 | 32 | 235 | clouds r>=5.5m, clear |
| s02 | juliane, father | `station.porch` [78.2,0.65,-2.1] | 1.81 | [80.6,2.20,10.0] -> [80.5,1.50,-2.0] | 12.02 | 28 | 62 | clearing |x-80|<6m, clear |
| s03 | juliane, mother | `cabin.seatA` [158.61,0.12,-1.0] | 1.11 | [159.35,1.32,2.25] -> [159.05,1.05,-1.0] | 3.27 | 32 | 261 | aisle z=2.25, walls >1.5m |
| s04 | `airliner` (no actor) | [240.0,2.50,-2.5] | n/a | [240.0,3.00,18.8] -> [240.0,2.10,-2.5] | 21.32 | 28 | n/a | corridor z>-5m clear |
| s05 | juliane (`wreckseat`) | `floor.seat` [319.1,0.08,-0.5] | 1.07 | [320.3,1.80,7.60] -> [320.0,0.90,-0.4] | 8.06 | 28 | 93 | clearing |x-320|<2.8m, clear |
| s06 | juliane (wading) | `stream.wade` [400.0,-0.34,0.0] | 0.82 | [400.2,1.60,8.00] -> [400.0,0.65,0.0] | 8.06 | 28 | 93 | stream |x-400|<2.2m, clear |
| s07 | juliane, worker (`canoe`) | `river.swim` [478.6,-0.75,0.6] | 0.41 | [480.6,2.40,11.2] -> [480.4,0.50,-0.4] | 11.76 | 28 | 63 | river |x-480|<4.5m, clear |
| s08 | juliane, worker (`hut`) | `hut.floor` [559.1,0.45,-1.7] | 1.44 | [560.3,1.90,8.80] -> [560.0,1.10,-1.2] | 10.04 | 28 | 74 | clearing z>-0.5m, clear |
