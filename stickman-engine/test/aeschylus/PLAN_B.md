# PLAN_B: Aeschylus Shots s13-s25

## Files
- `films/aeschylus/shots_b.json`: shots `s13` to `s25` (`18.38` to `41.90` s, 30 fps, frames `551` to `1257`).
- `test/aeschylus/PLAN_B.md`: framing table, line-of-sight checks, text-fit checks, and word-cue alignment.

## Hardest Two Problems
1. **Continuous 4-shot chain (`s17 -> s18 -> s19 -> s20`) & top-down dome isolation (`s17`)**: `s17` must isolate only the bald head dome (`elev > 1.31 rad` so `Character.js` tilts the head flat and hides `faceLayer`, while the head disk occludes the seated body and scroll), then `s18`, `s19`, and `s20` must each copy the exact post-drift `evalCamera(prev, 1.0)` pose and keep the tortoise continuous across the freeze and rewind.
2. **Exact loop ending (`s25`)**: solving `toPos` and `toTarget` inversely against `applyDriftOffset` so the camera's final post-drift state matches shot 1 frame 0 (`[0, 5.6, 0.50]` -> `[0, 1.15, 0.15]`, `50 mm`, `roll 0`) while keeping motion continuous to the last frame and routing the falling tortoise well clear (`>= 1.6 m`) of the lens.

## Framing Table (at `camera.to`, 1080x1920, `0.5 m` head reference)
Head diameter formula: `px = 0.5 / (2 * d * tan(fov/2)) * 1920 = (80 / 3) * (mm / d)`.
Caption band to keep faces out of: `y = 1250 to 1440 px` (0.651 to 0.750 of frame height).

| Shot | Subject | Anchor | World Pos | Head Centre Y | Cam Pos (to) | Cam Target | Dist (m) | mm | Head Dia (px) | Face Band Y (px) | Line-of-Sight Check (>= 0.5 m clear; nothing < 0.35 m of lens) | Text-Fit Check (<= 0.84 * visW) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| s13 | eagle | hill.crag | [-3.6, 6.0, -9.8] | 6.65 | [-2.9, 6.75, -6.9] | [-3.6, 6.45, -9.8] | 3.00 | 50 | 444 (eagle 0.25m head: 222) | ~880 (clear) | House roof max y=4.05 m, olive crowns y=3.2 m; ray stays y>=6.45 m (>2.4 m clear). | n/a |
| s14 | eagle + tortoise | hill.boulder / grass | [1.8, 0, -7.35] | 0.45 (eagle grab) | [1.1, 1.9, 0.3] | [1.8, 1.2, -7.35] | 7.72 | 28 | 97 (WS ref) | tortoise ~1193 (clear) | Ray passes z=-5 at x=1.32 (>1.9 m clear of olive [4.8,0,-5]), z=-2.5 at x=1.55 (>2.6 m clear of rock); bed z<=0.28 behind/below cam. | n/a |
| s15 | tortoise + boulder | hill.boulder | [2.8, 0.90, -7.35] | 1.00 (on boulder) | [2.5, 2.0, -2.5] | [3.1, 1.35, -7.2] | 4.78 | 35 | 195 (tortoise 0.34m: 137) | boulder ~1135, grass ~1487 (clear) | Ray passes z=-5 at x=2.81, y=1.66 (olive trunk [4.8,0,-5] is 1.99 m away; crown dist 2.51 m); rock [4.2,0.2,-2.5] is 1.7 m right. | n/a |
| s16 | hill + bed (POV) | hill.bed | [0, 0, 0.15] | 1.014 | [0.5, 15.0, 2.0] | [0.0, 0.5, 0.15] | 14.63 | 28 | 51 (XWS dot) | ~920 (clear) | Cam at y=15.0 m looking down; crag [-3.6,6,-9.8] and all olive trees (y<=4.3 m) are >5 m clear of ray. | n/a |
| s17 | aeschylusscroll dome | hill.bed | [0, 0, 0.15] | 1.014 | [0, 3.18, 0.22] | [0, 1.014, 0.15] | 2.17 | 85 | 1046 (ECU dome) | ~960 (face hidden: elev=1.538>0.96) | Cam directly overhead at y=3.18..3.45 m; no scene object above y=1.014 m within 4 m of hill.bed. | n/a |
| s18 | aeschylusscroll | hill.bed | [0, 0, 0.15] | 1.014 | [0.25, 1.55, 4.15] | [0.0, 0.85, 0.15] | 4.07 | 35 | 229 (MS) | ~885 (clear) | Ray stays x in [0,0.25], y in [0.85,1.55], z in [0.15,4.15]; nearest rocks [1.8,0.14,3.6] and [-2.4,0.13,4.2] are >=1.5 m clear. | n/a |
| s19 | aeschylusscroll + tortoise | hill.bed | [0, 0, 0.15] | 1.014 | [0.22, 1.50, 3.82] | [0.0, 0.85, 0.15] | 3.73 | 35 | 250 (MS) | ~878 (clear) | Same clear corridor as s18; tortoise frozen at [0, 1.42, 0.15] (3.67 m from lens). | n/a |
| s20 | aeschylusscroll + tortoise | hill.bed | [0, 0, 0.15] | 1.014 | [0.18, 1.44, 3.55] | [0.0, 0.85, 0.15] | 3.46 | 35 | 270 (MS/MCU) | ~870 (clear) | Same clear corridor as s18/s19; tortoise rewinds vertically at x=0, z=0.15 (>3.4 m from lens). | n/a |
| s21 | calendar | desk-props | [0, 0.024, 0.04] | n/a | [0.0, 1.78, 0.64] | [0.0, 0.03, 0.06] | 1.84 | 50 | n/a | ~960 (no char) | Lamp [-0.58,0.45,-0.38] and inkwell [0.56,0.11,-0.36] are >=0.55 m off-axis behind target. | d_end=1.77 m -> visW=0.717 m; 0.84*visW=0.602 m. Backing=0.58 m (<=0.602), page=0.54 m (0.75*visW). Fits >=9.5% margin. |
| s22 | stele + tomb | tomb.stone | [80, 1.30, 81.84] | 1.30 (stele mid) | [79.1, 2.15, 74.9] | [80.2, 1.25, 81.8] | 7.05 | 28 | 106 (WS ref; stele 570 px) | ~960 (no char) | Amphora [79.05,0.57,81.55] is >0.8 m below ray; cypress [82.3,0,83.2] is behind stele & 2.1 m right; rocks >2.4 m clear. | n/a |
| s23 | epitaph | desk-props | [0, 0.044, 0.04] | n/a | [0.0, 1.86, 0.64] | [0.0, 0.04, 0.12] | 1.89 | 40 | n/a | ~900 (no char) | Lamp and inkwell are >=0.55 m off-axis behind target. | d_end=1.817 m -> visW=0.920 m; 0.84*visW=0.773 m. Slab=0.76 m (<=0.773), text=0.583 m (0.63*visW). Fits >=8.7% margin on slab, >=18% on text. |
| s24 | aeschylus | hill.bed | [0, 0, 0.15] | 1.014 | [0.4, 1.75, 6.2] | [-0.2, 1.35, -1.5] | 6.11 | 28 | 122 (WS) | ~1063 (1002..1124, clear) | Ray passes z=3.6 at x=0.23, y=1.43 (rock [1.8,0.14,3.6] is 2.03 m clear; rock [-2.4,0.13,4.2] is 2.67 m clear). | n/a |
| s25 | aeschylusscroll + tortoise | hill.bed | [0, 0, 0.15] | 1.014 | [0, 5.6176, 0.5108] (end after drift: [0, 5.6, 0.5]) | [0, 1.03, 0.15] (end: [0, 1.15, 0.15]) | 4.46 (end) | 28->50 | 141->299 | ~966 (clear) | Crane sweeps clear above bed; tortoise falls from [0.55, 5.0, -0.9] to [0.12, 3.9, 0.37], staying >=1.61 m from lens. | n/a |

## Word-Timed Cues (30 fps)
- `s13` (`f0=551`): eagle `tilt` at `t=0.48` (`f=565`, 4 f before `"trick."` `18.959` `f=569`).
- `s14` (`f0=584`): eagle `grab` + tortoise `hidden` at `t=0.13` (`f=588`, 2 f before `"grab"` `19.681` `f=590`); climbs above top of frame by `t=1.25` (`f=622`, 2 f before `"high,"` `20.795` `f=624`).
- `s15` (`f0=636`): tortoise `fall` at `t=0.07` (`f=638`, 3 f before `"drop"` `21.371` `f=641`); hits `hill.boulder` + `bounce` at `t=0.71` (`21.90`, `f=657`), peaking on `"crack"` (`22.103`, `f=663`).
- `s17` (`f0=716`): `glint` flash at `t=2.57` (`f=793`, 3 f before `"Shiny."` `26.517` `f=796`).
- `s19` (`f0=859`): tortoise `freeze` + actor `holds` at `t=0.0` (`f=859`, 3 f before `"Here's"` `28.734` `f=862`); `slam` at `t=0.01`.
- `s20` (`f0=888`): tortoise `rewind` at `t=0.50` (`f=903`, 3 f before `"never"` `30.199` `f=906`).
- `s21` (`f0=927`): calendar `flip` to `"300 BC"` at `t=0.80` (`31.70`), `"100 BC"` at `t=1.50` (`32.40`), `"AD 30"` at `t=2.20` (`33.10`).
- `s23` (`f0=1041`): epitaph `fadescroll` at `t=0.70` (`f=1062`, 3 f before `"plays."` `35.511` `f=1065`); `glow` at `t=2.10` (`f=1104`, 3 f before `"Marathon."` `36.908` `f=1107`).
- `s25` (`f0=1172`): tortoise `fall` `t=1.90, dur=0.90` reaches `hill.bed + [0.12, 3.9, 0.22]` at `tRel=2.80` (`f=1256`, last rendered frame), moving downward at ~`2.4 m/s`.
