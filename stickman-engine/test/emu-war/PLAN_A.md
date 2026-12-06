# PLAN_A: The Emu War (Shots 1 to 20)

## Files to Write
- `D:\Projects\AGY\stickman-engine\test\emu-war\PLAN_A.md`
- `D:\Projects\AGY\stickman-engine\films\emu-war\film.json`

## Framing & Line-of-Sight Table (Shots 1–20)
Caption band to avoid: `y` 1250–1440 px at 1080×1920. Formula: `px = 0.5 / (2 * d * tan(fov/2)) * 1920` (`tan(fov/2) = 18 / mm`; emu eye disc = `0.05 m` = `0.1 * px`).

| Shot | Subject | Anchor | World Pos | Head/Eye y | Camera Pos | Camera Target | d (m) | mm | Pred px (Head / Emu Eye) | Caption Band & Line-of-Sight Check |
|---|---|---|---|---|---|---|---|---|---|---|
| s01 | meredith, emu1 | field.gunPos | [0,0,12.55], [0.45,0,10.5] | 1.259 / 1.702 | [-1.45,0.85,8.6] | [0.15,1.15,11.4] | 4.23 / 2.82 | 35 | 220.6 / 33.1 | Heads y≈900, 640 px (<1250). lewisGun below y=1.0, >0.5 m clear. |
| s02 | meredith + crew | field.gunPos | [0,0,12.55] | 1.259 | [0.5,4.2,18.0] | [0.0,1.2,8.0] | 6.21 | 28 | 120.2 | Head y≈940 px (<1250). High camera over crew toward field; clear. |
| s03 | emu1 | field.gunPos | [0.2,0,11.25] | 1.702 (eye) | [0.95,1.68,8.65] | [0.2,1.48,11.25] | 2.71 | 50 | 49.2 (eye) | Eye y≈850 px (<1250). lewisGun behind emu1; clear. |
| s04 | flock (400) | field.centre | [0,0,0] | 1.702 (eye) | [-2.0,9.0,14.0] | [2.0,1.5,-18.0] | 15.9 | 24 | 4.0 (eye) | High XWS over wheat toward farmhouse [6,0,-29.5]; clear. |
| s05 | emu1, flock | fence.post2 | [-2.7,0,-10.8] | 1.702 (eye) | [-1.5,1.6,-5.0] | [0.0,1.4,-12.0] | 5.92 | 35 | 15.8 (eye) | Eye y≈900 px (<1250). Emus on camera side of fence z=-12; clear. |
| s06 | farmer | fence.post2 | [-3.5,0,-11.0] | 1.209 | [-3.2,0.95,-6.9] | [-3.5,1.0,-11.0] | 4.12 | 35 | 226.5 | Head y≈860 px (<1250). Farmer in front of fence z=-12; clear. |
| s07 | letter | item.centre | [0,0.03,0.04] | 0.03 | [0.0,1.35,0.55] | [0.0,0.03,0.04] | 1.42 | 85 | n/a (INS) | No face. Lamp at [-0.58,0.45,-0.38] off-axis; clear. |
| s08 | stamp, policy | desk.stamp | [0.02,0.025,0.19] | 0.025 | [0.02,1.05,0.48] | [0.02,0.025,0.14] | 1.07 | 85 | n/a (INS) | No face. Stamp above paper until slam; clear. |
| s09 | meredith | field.gunPos | [0,0,13.5] | 1.259 | [-0.4,0.95,16.8] | [0.0,1.05,13.5] | 3.34 | 28 | 223.5 | Head y≈850 px (<1250). Truck at [18,0,11.5] behind right; clear. |
| s10 | meredith, gunners | field.gunPos | [0,0,13.5] | 1.259 | [0.0,1.15,19.0] | [0.0,1.05,13.6] | 5.40 | 35 | 172.8 | Heads y≈890 px (<1250). Nothing between camera and crew; clear. |
| s11 | lewisGun, lewisGun2 | field.gunPos | [0,0,12] | 0.55 | [-0.9,1.15,14.3] | [-0.6,0.55,12.1] | 2.54 | 50 | n/a (INS) | No face. Ammo at [1.8,0,12.4] to right; clear. |
| s12 | gunner2, ammo | field.gunPos | [1.1,0,12.5] | 1.159 | [2.2,1.4,17.5] | [1.5,1.0,12.4] | 5.13 | 35 | 181.9 | Head y≈890 px (<1250). Ammo beside gunner2; clear. |
| s13 | board "DAY 1" | board.pos | [3.5,0,8.5] | 1.35 | [3.0,1.4,12.5] | [3.5,1.35,8.5] | 4.03 | 50 | n/a (INS) | No face. Ammo at [1.8,0,12.4] >1 m left; clear. |
| s14 | meredith, flock | field.gunPos | [0,0,12.55] | 1.259 | [1.5,3.8,17.5] | [0.0,1.1,2.0] | 5.76 | 28 | 129.6 | Head y≈860 px (<1250). High WS over crew toward field; clear. |
| s15 | board "DAY 3" | board.pos | [3.5,0,8.5] | 1.35 | [3.9,1.4,12.4] | [3.5,1.35,8.5] | 3.92 | 50 | n/a (INS) | No face. Dusk light; clear line to board. |
| s16 | meredith, gunner1 | dam.bank | [-26,0.75,11.3] | 2.009 | [-23.0,1.4,16.5] | [-26.0,1.6,10.5] | 6.03 | 28 | 123.8 | Head y≈800 px (<1250). Behind dam.bank, dusk light; clear. |
| s17 | emu1, flock | dam.water | [-26,0,4.5] | 1.702 (eye) | [-26.0,0.9,23.0] | [-26.0,1.4,5.0] | 18.52 | 85 | 12.2 (eye) | Eye y≈890 px (<1250). Ray over dam.bank y=1.25 m (>0.5 m clear). |
| s18 | meredith | field.gunPos | [0,0,12.55] | 1.259 | [0.3,1.25,8.9] | [0.0,1.15,12.55] | 3.66 | 50 | 364.3 | Head y≈920 px (<1250). lewisGun below y=1.0, >0.5 m clear. |
| s19 | gunner1, lewisGun | field.gunPos | [-0.35,0,12.55] | 1.184 | [1.6,1.15,15.8] | [-0.2,0.95,11.8] | 3.79 | 35 | 246.3 | Head y≈840 px (<1250). Behind-right of gunner1; clear. |
| s20 | gunner1, lewisGun | field.gunPos | [-0.35,0,12.55] | 1.184 | [0.6,1.15,8.0] | [-0.35,1.05,12.55] | 4.65 | 50 | 286.7 | Head y≈900 px (<1250). lewisGun below y=1.0, >0.5 m clear. |

## Word-Timed Actions
- s08 stamp slam on `"yes."` (word t0 12.625 / f379): action at `t = 0.722` (global 12.525 s / f376, -3 f).
- s11 guns thud on `"guns,"` (word t0 15.794 / f474): snapZoom & sfx at `t = 0.464` (global 15.694 s / f471, -3 f).
- s14 flock scatter on `"split"` (word t0 18.832 / f565): action at `t = 0.398` (global 18.732 s / f562, -3 f).
- s17 flock charge from first frame: `t = 0.0` (global 22.515 s / f675, -3 f before `"A"`).
- s18 meredith shout on `"Fire!"` (word t0 24.878 / f746): `t = 0.0` (global 24.778 s / f743, -3 f).
- s19 gun fire from shot start (`t = 0.0`, f766); flock fall `n: 12` on `"dozen"` (word t0 25.988 / f780) at `t = 0.367` (global 25.888 s / f777, -3 f).
- s20 gun jam on `"jammed."` (word t0 27.313 / f819): action at `t = 0.474` (global 27.213 s / f816, -3 f).
