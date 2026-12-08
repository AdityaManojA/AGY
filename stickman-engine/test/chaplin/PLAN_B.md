# PLAN_B: "Hitler vs Chaplin" (Shots s12 to s22)

## Files to write
- `D:\Projects\AGY\stickman-engine\films\chaplin\shots_b.json` (JSON array of shot objects `s12`..`s22`)
- `D:\Projects\AGY\stickman-engine\test\chaplin\PLAN_B.md` (this framing plan)

## Assumed Shot 1 Frame-0 State (for Shot 22 Loop Reconciliation)
- Camera: `mm: 28`, `pos: [0.0, 3.2, 12.0]`, `target: [0.0, 1.5, -0.5]`, `roll: 0` (from `stage.wide`, matching `chap-c2` `s01` `arrive.from`). Shot 22 (`42.92..44.80`, `f0=1288`, `f1=1344`, 56 frames) uses `move: "crane"`, `arrive.frames: 55`, `arrive.ease: "inOutCubic"`, `drift: { "push": 0, "pedestal": 0, "rollDeg": 0 }`. Because `rig.js` enters the drift branch at `localFrame === arriveFrames` (`55`) with `tDrift = 0` (`s = 0`), on the last rendered frame (`1343`) the camera arrives at `[0.0, 3.2, 12.0]` -> `[0.0, 1.5, -0.5]`, `mm: 28`, `roll: 0` with zero drift.
- Actors:
  - `hitler` at `stage.left` `[-2.6, 0, -0.58]`, `pose: "armscrossed"`, `face: { eyes: "dot", brows: "angryv", mouth: "line", extras: ["toothbrush"] }`
  - `chaplin` at `stage.right` `[2.6, 0, -0.58]`, `pose: "stand"`, `face: { eyes: "smug", brows: "raised", mouth: "smirk", extras: ["toothbrush"] }`
  - `judge` at `judge.seat` `[6.20, 0, 2.63]`, `pose: "sit"`, `face: { eyes: "dot", brows: "raised", mouth: "smirk", extras: ["roundglasses"] }`
- Props: `spot` `on` at `[0.0, 0.0, 1.2]` (mic); `globe`, `globe2`, `confetti` `hidden`.
- `setOpts`: `{ "audience": { "count": 36, "behaviour": "stare", "seed": "chaplin:aud" } }`.

## Hardest Two Problems
1. **Caption-band & card-clearance framing**: Keeping every subject head out of `y 1250..1440 px` (caption band) while keeping heads, hats, and the cinema marquee below `y = 0.32` (`615 px`) during Cards 5–9 (`y 0.10..0.30`).
2. **Exact frame-0 loop arrival with zero drift**: `rig.js` `resolveDrift` substitutes `push: 0.03` when all drift fields are 0. Setting `arrive.frames = totalFrames - 1` (`55`) places the final rendered frame (`1343`) at `tDrift = 0` (`s = 0`), yielding exact `to` coordinates and zero drift.

## Framing Table (`headPx = 0.5 / (2 * d * tan(fov/2)) * 1920 = 26.6667 * mm / d`)

| Shot | Subject | Anchor | World Pos [x,y,z] | Head Centre Y (m) | Camera Pos -> Target (final / mid) | Distance d (m) | mm | Pred. Head Dia (px) | Line-of-Sight Check (<=1 m of ray) | Card-Overlap Check (y >= 615 px) |
|---|---|---|---|---|---|---|---|---|---|---|
| s12 | chaplin | stage.right + offset/travel | [0.90->0.0, 0, 0.27->0.75] | 1.174 (1.20 shout) | [0.25,1.38,4.65] -> [0.15,1.10,0.65] | 4.15 (mid) | 35 | 225 (MS) | Clear: mic pole [0,0,1.2] is 0.5m left/below head ray; >0.5m clear of solids | No card; head y=933 px (<1250) |
| s13 | chaplin | stage.mic | [0.0, 0, 0.75] | 1.221 (shout) | [0.15,1.32,4.55] -> [0.0,1.26,0.75] | 3.80 | 50 | 351 (CU) | Clear: mic head y=0.95m is 0.32m below ray (y=1.27m at z=1.2) | Card 5: hat top y=743 px (>=615), head y=987 px (chin 1162 <1250) |
| s14 | judge (FG), bleachers (BG) | judge.seat / stage.audience | [6.20,0,2.63] / [-5.0,0.8,7.0] | 1.210 (judge laugh) / 1.45 | [9.8,1.65,3.2] -> [0.0,0.95,4.1] | 3.55 (judge) / 15.09 (crowd) | 28 | 210 (judge) / 49 (crowd) | Clear: desk [5.8,0,3.2] top 0.82m is below ray (y=1.47m); inside r=16.5m cyc | No card; judge y=1040 px (<1250), crowd y=918 px |
| s15 | hitler, chaplin, globe | stage.left, stage.right | [-2.6,0,-0.58], [2.6,0,-0.58] | 1.184 / 1.174 | [0.0,2.05,7.45] -> [0.0,1.35,-0.58] | 8.06 (to) / 8.24 (from) | 28 | 92.6 (90.6 from) | Clear: mic [0,0,1.2] top 1.01m below sightlines; bleachers at [-5,0,7] clear | Card 6: hat top y=929 px (>=615), heads y=991 px (<1250) |
| s16 | chaplin, globe | stage.right | [2.6,0,-0.58] | 1.20 (armswide) | [2.20,1.50,3.90] -> [2.45,1.35,-0.25] | 4.51 | 35 | 207 (MS) | Clear: Chaplin podium [2.6,0,0] top 0.58m is 0.66m below head ray | No card; head y=1020 px (<1250) |
| s17 | hitler, globe2 | stage.left | [-2.6,0,-0.58] | 1.184 (1.15 jawdrop) | [-2.25,1.42,4.45] -> [-2.20,1.18,-0.15] | 5.05 | 40 | 211 (MS) | Clear: podium [-2.6,0,0] top 0.58m below ray; TV cam [-4.3,0,2.5] 2m left | No card; head y=975 px (<1250) |
| s18 | chaplin, hitler | stage.right, stage.left | [2.6,0,-0.58], [-2.6,0,-0.58] | 1.20 / 1.15 | [0.3,2.25,7.45] -> [0.1,1.35,-0.58] | 8.08 | 28 | 92.4 (WS) | Clear: stage floor & podiums below sightlines; confetti falls around z=-1.8..3.8 | Card 7: hat top y=923 px (>=615), heads y=990 px (<1250) |
| s19 | marquee, queue | cinema.front | [240,4.05,0.52] / [237.6,0,0.55] | 1.15 (queue) | [239.5,2.75,11.2] -> [239.5,2.65,-0.2] | 10.88 (marquee) | 28 | 69 (queue) | Clear: open pavement/street between z=11.8 and z=0.55; sign 5.8m <= 0.84*7.86m | Card 8: marquee top y=665..690 px (>=615), queue y=1157..1213 (<1250) |
| s20 | hitler | stage.left | [-2.6,0,-0.58] | 1.184 (1.05 slam) | [-2.45,1.30,4.05] -> [-2.60,1.15,-0.58] | 4.63 | 50 | 288 (MCU) | Clear: podium top 0.58m below ray; TV cam [-4.3,0,2.5] >1.5m left | Card 9: hair top y=789 px (>=615), head y=1017 px (chin 1159 <1250) |
| s21 | hitler, chaplin | stage.left, stage.right | [-2.6,0,-0.58], [2.6,0,-0.58] | 1.184 / 1.174 | [0.0,1.40,9.55] -> [0.0,1.12,-0.58] | 10.13 (9.98 end) | 35 | 92.1 (93.5 end) | Clear: mic [0,0,1.2] at x=0 is 2.6m from both actors; heads fit in 5.77m width | No card; heads y=940 px (<1250) |
| s22 | hitler, chaplin, judge | stage.left, stage.right, judge.seat | [-2.6,0,-0.58], [2.6,0,-0.58], [6.2,0,2.63] | 1.184 / 1.174 / 1.014 | [0.0,3.2,12.0] -> [0.0,1.5,-0.5] | 12.58 (set WS) | 28 | 59.4 (set WS) | Clear: inside r=16.5m cyc; bleachers [-5,0,7] >4m left of camera path | No card; heads y=996 px (<1250) |
