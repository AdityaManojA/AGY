# PLAN_A: "The Arch" — Shots 1 to 15 & All Cards

## Files to write
- `D:\Projects\AGY\stickman-engine\test\arch\PLAN_A.md` (this framing & timing plan)
- `D:\Projects\AGY\stickman-engine\films\arch\film.json` (cards 1–9, cast, shots `s01`–`s15` spanning `0.00` to `28.55` s)

## Hardest two problems
1. **Toll booth `s07` (`TOLL 1`) line-of-sight & geometry**: `toll.arch` (`z = +2.37`) sits in front of `toll.slab` (`z = -11.63`), so looking `-z` at `TOLL 1` cannot put `toll.arch` behind `toll.slab`, and a cypress at `[-7.5, 0, -11.0]` plus a house at `[-10.6, 0, -8.2]` flank the approach. Placing the 50 mm CU at `[-7.6, 1.90, -6.9]` -> `[-8.6, 1.55, -11.63]` (`d = 4.84 m`) clears both obstacles (`~0.97 m` from cypress center, `~1.0 m` from house wall) and frames the `1.25 m` sign at 64% width (18% margin each side) with spilling coins above `y = 1250 px`.
2. **Frame 0 Card 1 & Badge right margin**: `cards.js` fades in over `0.15 s` from `t0`, so Card 1 uses `t0: -0.15` (`t1: 1.36`, `dur: 1.0`) to be 100% opaque and mid-count (`140` of `365`) at frame 0. Badge 7b (`"SQUEEZE: ALL"`) at `x: 0.56` would approach the 8% right margin, so badges 7a/7b sit at `x: 0.50, y: 0.12`.

## Framing Table (Shots `s01`–`s15`, `fov = 2*atan(18/mm)`, `headPx = 26.6667*mm/d`)

| Shot | Subject | Anchor & World Pos | Head y | Cam `to.pos` | Cam `to.target` | d (m) | mm | Head px | Screen y (px) | Line-of-sight check | Card / Caption check |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `s01` | `marcus` | `yard.carver` `[5.8,0,4.8]` | 1.184 | `[8.6,2.35,8.2]` | `[5.8,1.35,4.8]` | 4.52 | 40 | 236 | 1037 | Clears `yard.block` `[6.4,0.78,5.1]` by +0.56 m; `yard.test` 4.4 m clear | Card 1 (`y<=382`) above head top (898); chin (1175) < 1250 |
| `s02` | `voussoirs`, `marcus` | `arch.keystone` `[0,2.6,0]`, `arch.east`+`[-5.3,0,3.3]` `[3.9,0,3.3]` | 1.184 | `[1.2,1.8,14.2]` | `[0.9,1.9,0.0]` | 14.21 / 11.23 | 28 | 66 (set WS) | 1056 | Open river `x=-3.5..+3.5`, water `y=-1.2`; `marcus` 0.65 m clear of workbench `[5.1,2.3]` | No card; `marcus` head 1056 < 1250 |
| `s03` | `slab`, `gaius` | `slab.deck` `[0,2.05,-14]`, `slab.west`+`[4.2,0,2.6]` `[-4.4,0,-11.4]` | 1.194 | `[-0.5,4.9,-1.0]` | `[-0.5,1.8,-14.0]` | 13.37 / 11.61 | 28 | 64 (set WS) | 1085 | Arch parapet `z=-1.36, y=3.24` is 1.5 m below ray (`y=4.8`); banners `x=-5.4` clear | Card 2 (`y<=382`) above dropping slab (`y>=710`); `gaius` 1085 < 1250 |
| `s04` | `gaius` | `slab.west`+`[4.2,0,2.6]` `[-4.4,0,-11.4]` | 1.194 | `[-4.2,1.35,-6.8]` | `[-4.4,1.25,-11.4]` | 4.61 | 50 | 289 | 992 | Stall `[-7,-5.8]` behind cam; banner `[-5.4,-10.6]` 1.1 m left; barrel `[-5.4,-8.8]` 1.1 m left | No card; chin 1137 < 1250 |
| `s05` | `gaius`, `marcus` | `arch.west`+`[4,0,3.6]` `[-5.2,0,3.6]`, `arch.deck`+`[0.6,0,0]` `[0.6,2.9,0]` | 1.194 / 4.084 | `[-7.3,1.25,7.2]` | `[-2.8,1.50,1.8]` | 4.08 / 10.68 | 35 | 229 / 87 | 1052 / 530 | `toll.arch` `[-9.4,2.2]` left of cam; open grass & river between cam and arch | No card; `gaius` chin 1166 < 1250 |
| `s06` | `gaius`, `slab`, crowd | `toll.slab`+`[0,0,0.55]` `[-8.6,0,-11.25]` | 1.194 | `[-2.0,5.7,5.0]` | `[-2.0,1.5,-12.5]` | 17.1 (gaius) | 28 | 44 (set WS) | 1075 | Above arch (`y=3.24` vs ray `4.1` at `z=-1.36`); cypress `[-7.5,-11]` 1.0 m right of `gaius` ray | No card; `gaius` 1075 < 1250 |
| `s07` | `TOLL 1` sign, `coins` | `toll.slab` sign `[-8.6,2.02,-11.63]`, counter `[-8.6,1.02,-11.76]` | n/a | `[-7.6,1.90,-6.9]` | `[-8.6,1.55,-11.63]` | 4.84 | 50 | n/a | sign 705, coins 1248 | Stall `[-7,-5.8]` behind cam; house `[-10.6,-8.2]` 1.0 m left; cypress `[-7.5,-11]` 0.97 m right | Card 3 (`y<=396`) above sign top (574); sign width 1.25 m / 1.96 m = 64% (18% margin/side) |
| `s08` | `traffic`, `slab` | `slab.deck` `[0,2.05,-14]` | n/a | `[1.4,6.6,-1.9]` | `[0.8,1.8,-14.0]` | 13.04 | 35 | n/a | 960 | `z=-1.9` clears arch (`z=-1.36`) by 0.54 m and `y=6.6` is 3.4 m above parapet | No card; slab deck centered above caption band |
| `s09` | `marcus` | `arch.deck`+`[3.2,0,0]` `[3.2,2.9,0]` | 4.084 | `[2.2,4.25,4.2]` | `[2.2,4.05,0.0]` | 4.32 | 35 | 216 | 946 | Open air above arch deck (`y=2.9..3.24`) | No card; chin 1051 < 1250 |
| `s10` | `emperor`, `messenger` | `forum.emperor` `[85.5,0.5,1.15]`, `forum.messenger` `[87,0,2.65]` | 1.684 / 1.159 | `[86.3,1.65,7.0]` | `[86.25,1.35,1.8]` | 5.91 / 4.41 | 40 | 181 / 242 | 864 / 1056 | Open forum plaza; cypresses at `x=79,100` far outside | No card; `messenger` chin 1176 < 1250 |
| `s11` | `temple`, `cart`, `emperor` | `forum.temple` `[90,0.75,-7.5]`, `forum.cart` `[91.2,0,-1.2]`, `forum.emperor` `[85.5,0.5,1.15]` | 1.684 | `[88.2,3.4,11.2]` | `[88.8,2.6,-3.5]` | 18.7 / 12.4 / 10.1 | 28 | 74 (set WS) | 1090 (emp) | Open forum plaza; cypresses at `x=79,100` clear | Card 4 (`y<=450`) above temple architrave (`y=5.8` at 705 px); `cart` ~1050 |
| `s12` | `marcus`, `gaius` | `arch.west`+`[3.6,0,3.8]` `[-5.6,0,3.8]`, `arch.west`+`[2.8,0,3.8]` `[-6.4,0,3.8]` | 1.184 / 1.194 | `[-6.5,1.45,8.0]` | `[-5.6,1.40,3.8]` | 4.29 | 35 | 218 | 1046 | Open west bank grass; `toll.arch` `[-9.4,2.2]` behind-left | Card 4 (`y<=450`) above head tops (943); chins (1150) < 1250 |
| `s13` | `gaius`, `cart` | `slab.west`+`[2.4,0,2.5]` `[-6.2,0,-11.5]`, `cart` `[-8.6,0,-14]` | 1.194 | `[-6.0,1.45,-7.2]` | `[-6.7,1.35,-12.0]` | 4.36 | 35 | 214 | 1027 | Stall `[-7,-5.8]` behind cam; barrel `[-5.4,-8.8]` 0.83 m right (below ray); cypress `[-7.5,-11]` 0.95 m left | No card; chin 1135 < 1250 |
| `s14` | `cart`, `slab` | `slab.deck` `[0,2.05,-14]` | n/a | `[-0.3,2.20,-2.6]` | `[-0.3,1.70,-14.0]` | 11.41 | 35 | n/a | 960 | `z=-2.0..-2.6` clears arch (`z=-1.36`) by 0.64+ m; open river water | No card; slab/cart centered |
| `s15` | `slab`, `forces` (squeeze), `cart` wheels | `slab.deck` `[0,2.05,-14]` (`forces` `z=-12.56`) | n/a | `[0.0,2.20,-5.8]` | `[0.0,2.00,-13.0]` | 7.20 (`6.76` arrows) | 50 | n/a | 922 (arrows) | Continuous from `s14` (`[-0.3,2.18,-3.056]`, `mm=35`, `roll=1.0`); open river water | Card 5a (`y<=315`) above column top (~480); slab bottom (~1170) < 1250 |

## Word-Timed Action Verification (`words.json` at 30 fps)
- `s01` `chips.carve`: `t=-0.2` (frame 0 active), `voussoirs.build`: `t=-6.0 dur 12.0` (half-built at frame 0).
- `s02` `voussoirs.build`: `t=-0.58 dur 1.90` -> keystone lands at film `2.624 s` (frame 79) vs `"curve."` `2.733 s` (frame 82, lead = 3 frames).
- `s03` `slab.lay`: `t=0.71 dur 0.50` -> lands at film `4.58 s` (frame 137) vs `"slab"` `4.657 s` (frame 140, lead = 3 frames).
- `s04` `gaius` `laugh`: `t=0.06` (film `6.40 s`, frame 192) vs `"laughed."` `6.521 s` (frame 196, lead = 4 frames).
- `s05` `gaius` `point`: `t=0.35` (film `7.48 s`, frame 224) vs `"bridge,"` `7.584 s` (frame 228, lead = 4 frames); `marcus` `shrug`: `t=1.15` (film `8.28 s`, frame 248) vs `"rainbow?"` `8.374 s` (frame 251, lead = 3 frames).
- `s06` `gaius` `cheer`: `t=0.94` (film `9.95 s`, frame 298) vs `"first."` `10.051 s` (frame 302, lead = 4 frames).
- `s07` `coins.spill`: `t=0.57` (film `11.30 s`, frame 339) vs `"half"` `11.367 s` (frame 341, lead = 2 frames).
- `s09` `marcus` `apologize` + impact: `t=0.96` (film `15.34 s`, frame 460) vs `"empty."` `15.446 s` (frame 463, lead = 3 frames).
- `s10` `emperor` `sternpoint`: `t=0.57` (film `16.55 s`, frame 496) vs `"sends"` `16.652 s` (frame 500, lead = 4 frames).
- `s12` `marcus`/`gaius` `eyes:"side"`: `t=2.11` (film `22.92 s`, frame 688) vs `"city."` `23.001 s` (frame 690, lead = 2 frames).
- `s13` `gaius` `wave`: `t=0.48` (film `24.01 s`, frame 720) vs `"goes"` `24.108 s` (frame 723, lead = 3 frames).
- `s15` `forces.squeeze`: `t=0.96` (film `27.72 s`, frame 832) vs `"squeezed."` `27.836 s` (frame 835, lead = 3 frames).
