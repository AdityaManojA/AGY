# PLAN_B: Straw Hat Riot (Shots 19-35)

Files: `films/straw-hat/shots_b.json`, `test/straw-hat/PLAN_B.md`.
Hardest problems:
1. Exact word-timed action framing (2-4 frames before onset) + `hats rain n=1` landing on `hall.lectern.top` by `up.` (`t=-0.55` compensates `fallDur` 0.85-1.30 s).
2. Text fit (>=8% margin) & nameplate CU (`78-83%` of frame width at `d=3.95-4.20 m, 85 mm`) + continuous joins (`s21, s26, s27, s32, s33, s35`).

## Framing & Line-of-Sight Table (1080x1920, 30 fps)

| Shot | Subject (Anchor) | World Pos | Head Y | Cam Pos (to) | Cam Target (to) | d (m) | mm | Head px | Screen Y | LOS Clear |
|---|---|---|---|---|---|---|---|---|---|---|
| s19 | crowd (`bridge.car`) | [105,0,5] | 1.18 | [105,7.0,22.0] | [105,2.2,2.0] | 17.97 | 24 | 35.6 | 1007 | >9m clear |
| s20 | teen1 (`avenue.far`) | [0,0,-124] | 1.11 | [0.2,0.74,-119.85] | [0,1.05,-124] | 4.17 | 35 | 223.8 | 933 | >7m clear |
| s21 | teen1 (`avenue.lamp`) | [-8,0.16,-96] | 1.27 | [-7.2,1.25,-91.8] | [-7.9,1.25,-96] | 4.26 | 85 | 532.3 | 940 | >1.3m clear |
| s22 | walter (`avenue.centre`) | [-0.5,0,-100] | 1.18 | [-0.2,1.18,-95.35] | [0,1.15,-100.1] | 4.75 | 50 | 280.5 | 941 | >7m clear |
| s23 | crowd (`avenue.centre`) | [0,0,-100] | 1.18 | [-1.5,10.5,-73.0] | [3.0,1.5,-97.0] | 26.02 | 24 | 24.6 | 974 | >7m clear |
| s24 | offcop (`avenue.lamp`) | [-7.8,0.16,-95.5] | 1.34 | [-7.3,1.32,-90.8] | [-7.8,1.30,-95.5] | 4.73 | 40 | 225.7 | 940 | >1.5m clear |
| s25 | docker (`station.steps`) | [99.4,0.45,-95.8] | 1.71 | [99.6,1.75,-89.5] | [100.1,1.65,-96] | 6.52 | 28 | 114.5 | 946 | >2.7m clear |
| s26 | teen2 (`station.door`) | [99.4,0.90,-97.8] | 2.01 | [100.0,2.45,-93.1] | [100.0,1.98,-97.8] | 4.72 | 50 | 282.3 | 945 | >3m clear |
| s27 | father (`station.steps`) | [99.2,0.45,-95.8] | 1.63 | [100.0,1.68,-90.7] | [100.0,1.58,-96] | 5.30 | 35 | 176.1 | 940 | >2.7m clear |
| s28 | calendar (`item.centre`) | [0,0.03,0.04] | n/a | [0,3.22,0.70] | [0,0.03,0.04] | 3.26 | 85 | n/a | n/a | >1.2m clear |
| s29 | sergeant (`hall.benches`) | [-1.2,0,-1.5] | 1.18 | [0.2,2.1,5.5] | [0.0,1.35,-1.8] | 7.34 | 28 | 101.7 | 989 | >1.2m clear |
| s30 | stamp (`desk.stamp`) | [0.02,0.025,0.19] | n/a | [0.0,3.45,0.85] | [0.02,0.025,0.12] | 3.50 | 85 | n/a | n/a | >1m clear |
| s31 | hatting (`hall.speaker`) | [0,0,-1.0] | 1.18 | [-0.3,0.85,4.2] | [0.25,1.10,-0.6] | 5.21 | 35 | 179.1 | 930 | clear |
| s32 | hatting (`hall.speaker`) | [0,0,-1.0] | 1.18 | [0.15,0.92,3.65] | [0.0,1.15,-1.0] | 4.66 | 50 | 286.2 | 940 | clear |
| s33 | nameplate (`hall.lectern`) | [0,0.86,-0.065] | n/a | [0.0,0.86,4.135] | [0.0,0.86,-0.065] | 4.20 | 85 | n/a | n/a | clear |
| s34 | hatting (`hall.speaker`) | [0,0,-1.0] | 1.18 | [0.0,1.16,2.75] | [0.0,1.12,-1.0] | 3.75 | 50 | 355.6 | 914 | clear |
| s35 | hatting (`hall.speaker`) | [0,0,-1.0] | 1.18 | [-0.08,1.18,2.75] | [-0.05,1.14,-0.85] | 3.60 | 50 | 370.0 | 927 | clear |

## Text Fit & Crowd Frustum
- `s28` calendar (0.58 m): `d=3.06-3.26 m`, `85 mm` -> `visW=0.729-0.777 m` (74.6-79.6%, margin 10.2-12.7%).
- `s29` banner (5.65 m): `d=9.33 m`, `28 mm` -> `visW=6.75 m` (83.7%, margin 8.15%). Note: `s31` MWS crops banner sides.
- `s30` policy (0.62 m): `d=3.50 m`, `85 mm` -> `visW=0.834 m` (74.3%, margin 12.8%).
- `s33` nameplate (0.78 m back / 0.75 m face): `d=3.95-4.20 m`, `85 mm` -> `visW=0.941-1.001 m` (78.0-82.9% back, 75.0-79.7% face, margin 8.5-11.0%).
- `s23` crowd (radius 7.5 m): `d=26.02 m`, `24 mm` -> `visW=21.95 m` (>90% inside frustum).
