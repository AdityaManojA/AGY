# PLAN_A: "The First Passengers" (`balloon`, shots s01–s12 & cards)

## Files to write
- `D:\Projects\AGY\stickman-engine\films\balloon\film.json`
- `D:\Projects\AGY\stickman-engine\test\balloon\PLAN_A.md`

## Hardest two problems
1. **Frame-0 handoff to shot 23**: Shot 1 opens mid-climb (`rise` starts at `t = -1.5`, `dur = 3.2`, `height = 14`), with animals already peeked (`t = -1.0`) and camera already moving upward (`arrive` at `outCubic` from frame 0). Shot 23 must end on the exact same frame-0 state below.
2. **WS 28 mm Versailles composition (s03)**: `royal.centre` (`[-8, 0.6, 7]`) and `balloon` (`[0, 6, 0]`) are 41.6 deg apart from `field.wide` (`[0, 1.6, 16]`), wider than 28 mm hfov (39.8 deg). Placing the WS camera at `[-10.8, 1.85, 14.8]` looking past the royal stand toward the balloon and palace puts king/queen at `d = 7.3..7.8 m` (`headPx = 95..103 >= 90`) with palace, tethered balloon, crowd, and stand all in frame.

## Exact Frame-0 State (copy into shot 23's last frame)
- **Camera at frame 0**: `pos: [1.95, 5.95, 4.75]`, `target: [0.0, 7.20, 0.80]`, `mm: 40`, `roll: 0`
- **Balloon anim in s01**: `[{ "t": -1.5, "do": "rise", "dur": 3.2, "height": 14 }]` (at `tRel = 0`: `u = 0.46875`, `y_rise = 5.7678 m`, `pos = [0, 5.7678, 0]`, `pitch = 0.020 rad`, `roll = 0 rad`)
- **Animal anims in s01** (`sheep`, `duck`, `rooster`): `[{ "t": -1.0, "do": "peek" }]` (at `tRel = 0`: `peekAmount = 1.0`)

## Shot Timing & Word-Action Alignment (30 fps)
| Shot | t0–t1 | Frames | TransitionIn | First Word (t0, f) | Action Cue (film s, f) | Word Onset (f) | Lead |
|---|---|---|---|---|---|---|---|
| s01 | 0.00–1.66 | 0–50 | open | The (0.200, f6) | balloon rising (t=-1.5, f0 active) | — | — |
| s02 | 1.66–3.45 | 50–104 | dissolve (8f) | were (1.587, f48) | sheep 1.70(f51), duck 2.36(f71), rooster 2.82(f85) | sheep f53, duck f73, rooster f87 | -2f each |
| s03 | 3.45–5.32 | 104–160 | dissolve (8f) | Versailles (3.548, f106) | crowdMurmur 3.45(f104) | f106 | -2f |
| s04 | 5.32–7.53 | 160–226 | dissolve (8f) | The (5.423, f163) | etienne point 6.62(f199) | giant f202 | -3f |
| s05 | 7.53–8.66 | 226–260 | whip up (6f) | Blue (7.630, f229) | whoosh 7.53(f226) | f229 | -3f |
| s06 | 8.66–9.77 | 260–293 | whip down (6f) | Taller (8.763, f263) | guide lookup 8.70(f261) | Taller f263 | -2f |
| s07 | 9.77–11.45 | 293–344 | continuous | Nobody (9.867, f296) | guide shrug 10.50(f315) | can f317 | -2f |
| s08 | 11.45–12.95 | 344–389 | wipeForeground right (6f) | So (11.547, f346) | etienne point 11.95(f359), sheep peek 12.00(f360) | animals f362 | -3f, -2f |
| s09 | 12.95–13.83 | 389–415 | wipeForeground left (6f) | How (13.050, f392) | guide point 13.25(f398) | lift f400 | -2f |
| s10 | 13.83–15.85 | 415–476 | continuous | Burn (13.929, f418) | straw 14.10(f423), wool 14.79(f444), shoes 15.05(f452) | wet f425, wool f446, old f454 | -2f each |
| s11 | 15.85–17.36 | 476–521 | dissolve (8f) | They (15.951, f479) | smoke 15.90(f477), etienne point 16.25(f488) | smoke f490 | -2f |
| s12 | 17.36–18.92 | 521–568 | dissolve (8f) | It (17.464, f524) | sternpoint 17.55(f527), Card4/sting 18.36(f551) | doesn't f529, heat f553 | -2f each |

## Framing Table (all 12 shots)
`headPx = 0.5 / (2 * d * (18 / mm)) * 1920 = 26.667 * mm / d`. Caption band: `y = 1250..1440 px`.

| Shot | Subject | Anchor & World Pos | Head y | Cam Pos (to) | Target (to) | d (m) | mm | Head px | Screen y (px) | LOS & Obstacles (>=0.5m clear) | Card Overlap Check |
|---|---|---|---|---|---|---|---|---|---|---|---|
| s01 | duck/sheep/rooster | basket.*[0,5.77+1.47,1.01] | 7.24->15.47 | [1.80,13.05,4.55] | [0.0,14.30,0.80] | 4.58->4.32 | 40 | 233->247 (eq) | 917->1015 | Clear; +z/+x outside rail | No card |
| s02 | sheep, duck, rooster | basket.* [-0.58..0.58,1.44..1.47,0.94..1.01] | 1.44..1.47 | [0.10,1.75,5.45] | [0.0,1.48,0.85] | 4.60 | 50 | 290 (eq) | ~968 | Clear; above 1.30m rail | Card 1 y=192..450, clear |
| s03 | king, queen | royal.king [-8.62,0.6,6.85], royal.queen [-7.38,0.6,6.85] | 1.61, 1.59 | [-10.4,1.80,14.2] | [-3.2,3.8,0.0] | 7.28, 7.83 | 28 | 103, 95 | 1188, 1189 | Clear; +z of stand, stanchions >=5.4m | Card 2 y=230..314, clear |
| s04 | etienne, joseph | balloon.basket + [±0.55,-0.28,2.20] | 1.19, 1.23 | [0.0,1.35,6.35] | [0.0,1.65,2.20] | 4.16 | 35 | 224 | 1157 | Clear; front of stakes [±1.87,1.87] | No card |
| s05 | envelope lower half | balloon [0,5.5,0] (surface z~2.5) | n/a | [0.0,4.5,9.65] | [0.0,5.5,0.0] | 9.70 | 50 | n/a | 960 (env) | Clear; 7m from envelope surface | No card |
| s06 | guide (low WS) | balloon.basket + [1.35,-0.28,1.65] | 1.15 | [1.80,0.50,7.45] | [0.2,6.0,0.0] | 5.06..5.52 | 24 | 116..126 | 1470..1653 | Clear; +z of guide, below caption band | No card |
| s07 | guide (MS) | balloon.basket + [1.35,-0.28,1.65] | 1.18 (1.12) | [1.45,1.25,5.75] | [1.35,1.15,1.65] | 4.10 | 35 | 228 | ~960 | Clear; balloon 1.7m behind blurred | No card |
| s08 | joseph, etienne, sheep | [-2.05,0.02,1.35], [-1.40,0.02,1.20], [-0.58,1.44,0.94] | 1.23, 1.19 | [-0.95,1.35,5.75] | [-0.95,1.30,1.15] | 4.40, 4.55 | 35 | 212, 205 | ~1000 | Clear; left of basket & stake | No card |
| s09 | guide + brazier | [-1.45,0.02,0.20], [0,1.80,-0.18] | 1.18 | [-0.70,1.60,4.45] | [-0.70,1.45,0.05] | 4.25 | 35 | 220 | 1140 | Clear; left of basket, above rail | Card 3 at 13.70 y=192..450, clear |
| s10 | brazier fire + fuel | field.brazier [0,1.80,-0.18] | n/a | [0.20,2.18,2.95] | [0.0,1.82,-0.18] | 3.16 | 50 | n/a | 960 (fire) | Clear; above 1.30m rail, between ropes | Card 3 y=192..450, clear |
| s11 | etienne, joseph, smoke | [±0.88,0.02,1.85], smoke [0,1.52..3.87,-0.18] | 1.19, 1.23 | [0.0,0.78,5.95] | [0.0,1.65,1.40] | 4.10 | 35 | 228 | 1119 | Clear; in front of basket & stakes | No card |
| s12 | guide (MCU) | balloon.basket + [-0.55,-0.28,1.75] | 1.18 | [-0.65,1.12,5.45] | [-0.45,1.25,1.75] | 3.70 | 40 | 288 | ~995 | Clear; fire 1.9m behind blurred | Card 4 y=230..314, clear |

## Card Fit & SFX Budget
- Cards 1–9 (`10` entries in `cards[]`): panels/counters at `x: 0.06, y: 0.10, w: 0.6` (`y = 192..450 px`); badges at `y: 0.12` (`230..314 px`) with `x: 0.48` for 15-char badges (`"VERSAILLES 1783"`, `"HEAT, NOT SMOKE"`, ~430–460 px wide -> right edge <= 975 px, >9% margin), `x: 0.54` for `"NOV 21, 1783"`, `x: 0.56` for `"SUSPECT"`, and `x: 0.56, y: 0.22` for `"2 MILES"` (below Card 6 counter `y = 192..382` so zero overlap). All cards completely outside caption band (`1250..1440 px`).
- SFX in s01–s12: 8 hits across 18.92 s, max 4 hits in any 10 s window (`<= 8`).
