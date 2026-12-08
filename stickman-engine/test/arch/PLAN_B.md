# PLAN_B: "The Arch" (Shots s16 to s30)

## Files to Write
- `films/arch/shots_b.json`: JSON array of 15 shot objects (`s16` to `s30`, `t0 = 28.55` to `t1 = 55.60`).
- `test/arch/PLAN_B.md`: this framing and verification plan.

## Framing Table (1080x1920, 30 fps)
| Shot | Subject | Anchor | World Pos | Head Ctr Y (m) | Camera Pos | Camera Target | Dist (m) | mm | Pred Head Diam (px) | Line-of-Sight Check | Card-Overlap Check |
|---|---|---|---|---|---|---|---|---|---|---|---|
| s16 | slab bottom edge & stretch arrows | `slab.deck` | [0, 1.48, -12.7] | n/a | [0.4, 1.45, -4.3] | [0.0, 2.05, -12.7] | 8.41 | 50 | n/a (CU slab) | clear over river (`skiff` >2.8m away, `banners` x=±5.4) | Card 5b (y 0.12-0.164); slab/arrows y=998..1190 px (>614, <1250) |
| s17 | `marcus` + `teststone` rig | `yard.test` | [7.95, 0, 4.15] (rig [9.2, 0.95, 3.8]) | 1.184 | [10.05, 1.65, 8.55] | [8.70, 1.45, 3.90] | 4.83 | 40 | 221 | clear over east yard grass (`yard.block` & rough blocks >1.3m off ray) | Card 6 (y 0.10-0.206); head y=1078 px, weight y=724 px, bar y=1155 px (>614, <1250) |
| s18 | `teststone` clamped bar | `yard.test` | [9.63, 0.98, 3.44] | n/a | [11.8, 1.50, 6.2] | [9.63, 1.12, 3.44] | 3.53 | 50 | n/a (CU bar) | clear over east yard grass | Card 6 (y 0.10-0.206); bar y=1066 px (>614, <1250) |
| s19 | slab underside & crack | `slab.under` | [0, 1.48, -12.7] | n/a | [0.4, -0.15, -5.2] | [0.0, 1.35, -13.2] | 7.68 | 50 | n/a (CU slab) | clear over river (1.05m above water, `skiff` >2.8m clear) | no card; crack y=884 px (<1250) |
| s20 | slab collapse & cart fall | `slab.deck` | [0, 1.60, -14.0] | n/a | [1.5, 2.2, -2.3] | [0.0, 0.9, -14.0] | 11.87 | 28 | n/a (WS slab) | clear over river (0.87m clear of `arch` z=-1.43) | no card; slab/cart y=650..1300 px |
| s21 | `gaius` reaction (broken slab behind) | `slab.west` | [-4.4, 0, -11.2] | 1.194 | [-6.8, 1.18, -7.2] | [-4.4, 1.05, -11.2] | 4.66 | 50 | 286 | clear (`stall` >0.9m, `barrels` >2.1m, `banner` >1.07m clear of ray) | no card; head y=878 px (<1250) |
| s22 | arch face, `cart` at 0, `marcus` | `arch.east` | [4.6, 0, 3.5] (`arch` [0, 1.4, 0]) | 1.184 | [-0.6, 0.55, 21.0] | [-0.4, 1.45, 0.0] | 17.52 (21.0 arch) | 28 | 43 (set WS) | clear over river (bench at [5.1,2.3] >0.85m north of `marcus`) | no card; arch y=885 px, `marcus` y=919 px (<1250) |
| s23 | arch crown voussoirs glow | `arch.keystone` | [0, 2.6, 0] | n/a | [-1.4, 2.5, 4.4] | [0.0, 2.55, 0.0] | 4.62 | 40 | n/a (CU stone) | clear over river | no card; crown y=950 px (<1250) |
| s24 | arch side view & `cart` roll | `arch.deck` | [0, 2.9, 0] | n/a | [0.0, 0.6, 12.0] | [0.0, 1.9, 0.0] | 12.07 | 35 | n/a (MS arch) | clear over river | no card; arch/cart y=620..1200 px |
| s25 | whole arch, both banks, `archflow` | `arch.deck` | [0, 1.5, 0] | n/a | [0.0, 2.4, 24.0] | [0.0, 1.5, 0.0] | 24.02 | 28 | n/a (WS arch) | clear over river | no card; arch/banks y=750..1200 px |
| s26 | arch underside & blue `archflow` | `arch.under` | [0, 2.3, 0] | n/a | [0.2, -0.55, 4.4] | [0.0, 3.1, -0.4] | 5.23 | 35 | n/a (CU under) | clear (0.65m above water y=-1.2) | Card 7a (y 0.12-0.164); crown y=1101 px, arrow y=653 px (>614, <1250) |
| s27 | `marcus` on arch deck beside `cart` | `arch.deck` | [-2.2, 2.9, 0.55] | 4.084 | [-2.4, 4.25, 5.25] | [-1.45, 4.15, 0.45] | 4.65 | 40 | 229 | clear above river (`z=0.55` inside parapet `z=1.22`, clear of cart `x=-1.3`) | Card 7b (y 0.12-0.164); head y=993 px (>614, <1250) |
| s28 | arch payoff, `crowd`, `marcus`, `gaius` | `arch.deck` / `arch.east` | `marcus` [-2.2, 2.9, 0.55], `gaius` [9.8, 0, -2.0] | 4.084 / 1.194 | [0.8, 5.4, 24.0] | [0.8, 2.1, -1.5] | 25.0 (26.2) | 28 | 30 / 28 (set WS) | clear (`gaius` beyond east ramp end x=9.2; `crowd` visible over ramps at y=0.12m+) | no card; `marcus` y=760 px, `gaius` y=1040 px (<1250) |
| s29 | Pont du Gard golden-hour | `aqueduct.view` | [-420, 18.0, 0] | n/a | [-420.0, 14.8, 67.0] | [-420.0, 21.5, 0.0] | 67.3 | 24 | n/a (WS set) | clear over 50m-wide gorge river | Card 8 (y 0.10-0.206); top y=715 px (>614), base y=1371 px |
| s30 | Pont du Gard crane up & finale | `aqueduct.centre` | [-420, 18.0, 0] | n/a | [-420.0, 19.5, 76.0] | [-420.0, 22.5, 0.0] | 76.1 | 24 | n/a (XWS set) | clear over 50m-wide gorge river | Card 9 (y 0.10-0.20); top y=736 px (>614), base y=1339 px |

## Continuous Join Verification (`evalCamera(prev, 1.0)`)
- `s17 -> s18`: `pos [9.5792, 1.6220, 7.9702]`, `target [8.70, 1.45, 3.90]`, `mm 40`, `roll 1.0`
- `s19 -> s20`: `pos [0.38, -0.075, -5.60]`, `target [0.0, 1.35, -13.2]`, `mm 50`, `roll 1.0`
- `s22 -> s23`: `pos [-0.584, 0.622, 19.32]`, `target [-0.4, 1.45, 0.0]`, `mm 28`, `roll 0.5`
- `s23 -> s24`: `pos [0.0271, 2.5020, 4.4326]`, `target [0.0, 2.55, 0.0]`, `mm 40`, `roll 1.5`
- `s24 -> s25`: `pos [0.0, 0.496, 12.96]`, `target [0.0, 1.9, 0.0]`, `mm 35`, `roll -0.5`
- `s27 -> s28`: `pos [-2.4475, 4.255, 5.49]`, `target [-1.45, 4.15, 0.45]`, `mm 40`, `roll 0.8`

## Word-Timed Cues (2-4 frames before word onset)
- `s16` stretch: `t=0.72` (f878, 3f before `"stretched"` f881)
- `s17` squeeze: `t=0.87` (f928, 2f before `"mountain"` f930)
- `s18` snap: `t=0.94` (f996, 2f before `"snaps"` f998)
- `s19` crack: `t=0.16` (f1037, 2f before `"crack"` f1039)
- `s20` break/fall: `t=0.82` (f1103, 2f before `"drops"` f1105)
- `s21` jawdrop: `t=0.04` (f1137, 2f before `"column"` f1139)
- `s23` glow/archflow: `t=0.26` (f1207, 3f before `"stone"` f1210)
- `s24` archflow: `t=0.19` (f1256, 2f before `"weight"` f1258)
- `s25` archflow: `t=0.05` (arrows reach banks at 44.55s, 2f before `"riverbanks"` 44.624s)
- `s27` happy/grinteeth: `t=0.53` (f1417, 3f before `"squeezed"` f1420)
- `s28` cheer/crowd: `t=1.17` (f1475, 3f before `"across"` f1478)

## sfx Rate Check
Max sfx hits in any 10 s window across `28.55..55.60`: 6 hits (`29.27..38.94` = `creak`, `thud`, `slam`, `creak`, `splash`, `groan`, `whoosh` = 7 including `whoosh` at `38.94` inside `[29.27, 39.27]`, and 2 wipeForeground transitions at `38.94` and `52.83` coincide with listed `whoosh` cues) <= 8/10s.
