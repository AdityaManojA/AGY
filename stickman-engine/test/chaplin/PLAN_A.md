# PLAN_A: Chaplin (Shots s01-s11 + Cards)

## 1. Frame-0 State (for Worker B to match at Shot 22's final frame)
- **Set & setOpts**: `set: "gameshow"`, `setOpts: { "audience": { "count": 36, "behaviour": "stare", "seed": "chaplin:aud" } }`, `light: "studio-warm"`
- **Camera at Frame 0**: `pos: [0.0, 2.50, 7.60]`, `target: [0.0, 1.85, -0.58]`, `mm: 28`, `roll: 0`, `focus: 8.21`
- **Actors at Frame 0**:
  - `hitler`: `at: "stage.left"` (`[-2.6, 0, -0.58]`), `pose: "armscrossed"`, `face: { eyes: "dot", brows: "angryv", mouth: "line", extras: ["toothbrush"] }`
  - `chaplin`: `at: "stage.right"` (`[2.6, 0, -0.58]`), `pose: "stand"`, `face: { eyes: "smug", brows: "raised", mouth: "smirk", extras: ["toothbrush"] }`
- **Props at Frame 0**:
  - `spot`: `[{ "t": 0.0, "do": "on", "at": [0.0, 0.0, 1.2] }]` (spot on the centre mic)
  - `mic`: default visible (stationary)
  - `globe`, `globe2`, `confetti`: `[{ "do": "hidden" }]`

## 2. Framing Table (s01 to s11, 1080x1920, 30 fps)
Formula: `headPx = (headDiam / (2 * d * tan(fov/2))) * 1920`, where `tan(fov/2) = 18 / mm`. Human `headDiam = 0.50 m` (`scale = 1`); baby `headDiam = 0.36 m` (`scale = 0.72`). Caption band: `y = 1250..1440 px` (`0.651..0.750`). Cards: `y = 0.10..0.30` (`192..576 px`); keep faces/subject below `y = 0.32` (`> 614 px`).

| Shot | Subject | Anchor | World Pos | Head Y (m) | Cam Pos (from -> to) | Cam Target (from -> to) | d (m) | mm | Head Px (start -> end) | LOS Check (objects <= 1 m) | Card / Caption Check |
|---|---|---|---|---|---|---|---|---|---|---|---|
| s01 | hitler, chaplin | stage.left, stage.right | [-2.6,0,-0.58], [2.6,0,-0.58] | 1.184, 1.174 | [0,2.50,7.60] -> [0,2.25,6.90] | [0,1.85,-0.58] -> [0,1.80,-0.58] | 8.21 -> 7.49 | 28 | 91 -> 100 | mic [0,0..1.02,1.2] is 0.97 m below center ray, 2.6 m clear of side rays | No card. Heads at y ~1080 px (< 1250) |
| s02 | LED LIVE & 30:00 | stage backdrop | [-0.27,4.05,-3.45] | n/a | [-0.27,4.20,7.60] -> [-0.27,4.20,7.35] | [-0.27,4.18,-3.45] | 11.05 -> 10.80 | 50 | n/a (w=4.37->4.27m) | Truss y=5.75 is 1.55 m above; spots y=5.32 are 1.12 m above | Card 1 y=230..315 px; LIVE+clock y ~990 px, 8% horiz margin |
| s03 | mic | stage.mic prop | [0,0.95,1.23] | n/a (prop) | [-0.45,0.55,3.35] -> [0.15,0.62,3.38] | [0,0.92,1.22] | 2.21 -> 2.19 | 50 | n/a | Floor monitors 1.2 m clear; cam 0.55 m above floor | No card. Mic head at y ~960 px (< 1250) |
| s04 | hitler, chaplin | stage.left, stage.right | [-2.6,0,-0.58], [2.6,0,-0.58] | 1.184, 1.174 | [0,1.52,9.62] -> [0,1.48,9.32] | [0,1.45,-0.58] | 10.20 -> 9.90 | 35 | 91.5 -> 94.3 | mic at [0,0..1.02,1.2] between them, 0.48 m below center ray | Card 2 y=230..315 px; heads y ~1010 px (clear of 614 & 1250) |
| s05 | judge | judge.seat | [6.20,0,2.63] | 1.014 | [3.50,1.38,6.50] -> [3.68,1.34,6.24] | [6.20,0.98,2.63] | 4.74 -> 4.41 | 40 | 225 -> 242 | Desk top y=0.82 is 0.25 m below ray; bell 0.3 m left | No card. Head at y ~945 px (< 1250) |
| s06 | babyc, babyh | nursery.left, nursery.right | [79.4,0.38,0], [80.6,0.38,0] | 0.912 (s=0.72) | [79.80,1.42,3.95] -> [80.08,1.42,3.92] | [79.88,1.15,0] -> [80.02,1.15,0] | 3.97 -> 3.92 | 35 | 169 -> 171 | Front wall z=4.5 is 0.55 m behind lens; ceiling y=4.0 | Card 3 y=192..396 px; heads y ~1073 px; calendar y ~700 px |
| s07 | chaplin | silent.tramp | [160.0,0,-0.3] | 1.174 | [160.0,1.24,4.38] -> [160.0,1.15,3.40] | [160.0,1.18,-0.30] -> [160.0,1.12,-0.30] | 4.68 -> 3.70 | 50 | 285 -> 360 | dirChair 1.8 m left; filmcam 1.65 m right; nothing in path | No card. Head at y ~960 px (< 1250) |
| s08 | chaplin, hitler | silent.tramp | [158.6->161.4,0,0.1], [160.2->158.6,0,-1.0] | 1.174, 1.184 | [160.1,1.68,6.60] -> [160.1,1.62,6.20] | [160.1,1.28,-0.40] | 6.50->6.10 (C), 7.60->7.20 (H) | 28 | C 115->122, H 98->104 | filmcam x=161.65 right; dirChair x=158.2 left; 1.45 m apart at t=1.90 | Card 4 y=230..315 px; heads y ~980 px (< 1250) |
| s09 | hitler | stage.left -> stage.mic | [-2.6,0,-0.58] -> [0,0,0.75] | 1.184 | [-2.4,1.38,3.85] -> [-0.1,1.34,5.05] | [-2.5,1.16,-0.58] -> [0.0,1.16,0.75] | 4.44 -> 4.30 | 35 | 210 -> 217 | Floor monitor 1.0 m below ray; mic head 0.23 m below final ray | No card. Head at y ~950 px (< 1250) |
| s10 | hitler | stage.mic | [0,0,0.75] | 1.184 | [0.0,1.44,5.69] -> [0.0,1.40,5.19] | [0.0,1.16,0.75] | 4.94 -> 4.44 | 50 | 270 -> 300 | micHead [0,0.95,1.23] is 0.23 m below ray; clear of mouth | No card. Head at y ~947 px (< 1250) |
| s11 | judge | judge.seat | [6.20,0,2.63] | 1.014 | [3.42,1.32,6.60] -> [3.62,1.28,6.32] | [6.20,1.00,2.63] | 4.85 -> 4.50 | 50 | 275 -> 296 | Desk top y=0.82 is 0.23 m below ray; bell 0.26 m left | No card. Head at y ~952 px (< 1250) |

## 3. Word-Timed Actions & Transitions
- **s01** (`0.00-2.82`, f0-85): `chaplin tiphat` at `t=1.00` (f30, 2f before `"Chaplin"` 1.079s f32). `whoosh` 0.0.
- **s02** (`2.82-3.86`, f85-116, dissolve 8f): Card 1 `"LIVE"` `2.86-3.84`; `sting` at `t=0.08` (2.90s).
- **s03** (`3.86-4.83`, f116-145, whip down 6f): `spot on` at `t=0.22` (4.08s, f123, 2f before `"microphone"` 4.154s f125).
- **s04** (`4.83-5.92`, f145-178, dissolve 8f): `eyes side` at `t=0.25` (5.08s, f153, 2f before `"Hitler"` 5.16s f155); Card 2 `"BEST HITLER WINS"` `4.90-5.90` (`x: 0.40`).
- **s05** (`5.92-8.97`, f178-269, wipeForeground left 6f): `judge laugh` at `t=0.40` (6.32s, f190, 2f before `"laughs"` 6.40s f192); `judge point` at `t=2.20` (8.12s, f244, 2f before `"He"` 8.216s f246).
- **s06** (`8.97-12.46`, f269-374, dissolve 8f): `babies rock right` at `t=1.03` (10.00s, f300, 3f before `"days"` 10.091s f303); Card 3 `"BORN"` `9.05-12.44`.
- **s07** (`12.46-14.52`, f374-436, dissolve 8f): `chaplin tiphat` at `t=0.51` (12.97s, f389, 2f before `"wore"` 13.041s f391); push ends (`arrive.frames: 34`) at 13.59s (f408, 1-2f before `"moustache"` 13.627s f409).
- **s08** (`14.52-17.26`, f436-518, dissolve 8f): `hitler shrug` at `t=1.90` (16.42s, f493, 2f before `"Hitler's"` 16.498s f495); Card 4 `"1914: THE TRAMP"` `14.60-17.24` (`x: 0.42`).
- **s09** (`17.26-18.40`, f518-552, dissolve 8f): `hitler walk` `t=0.0..1.04` (17.26-18.30s), `stand` at `t=1.04`.
- **s10** (`18.40-20.90`, f552-627, dissolve 6f): `hitler shout` + `mic wobble` at `t=0.13` (18.53s, f556, 2f before `"shouts"` 18.597s f558); `mic feedback` at `t=0.60` (19.00s); `hitler rage` + `sting` at `t=1.90` (20.30s, f609, 2f before `"purple"` 20.365s f611).
- **s11** (`20.90-21.92`, f627-658, whip right 6f): `judge sleep + openshout` at `t=0.38` (21.28s, f638, 3f before `"yawns"` 21.351s f641); `groan` at `t=0.40` (21.30s).
