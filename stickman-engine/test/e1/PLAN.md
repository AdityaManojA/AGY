# E1 Plan: Emu Species & Emu War Cast
Files: `src/characters/Emu.js`, `src/characters/Character.js`, `src/characters/poses.js`, `src/characters/faces.js`, `src/characters/hairHatsProps.js`, `films/e1/film.json`, `test/e1/PLAN.md`.
Hardest problems: (1) Closed-form emu walk/run/peck/tumble cycles with backward-bending tapered ink legs and 1.75 m standing height; (2) Framing emu CU on 0.05 m eye discs (>= 40 px) and fitting all 8 cast members in WS at 100-130 px head diameter.

| Shot | Subject (Anchor) | World Pos | Head Y | Cam Pos | Target | d (m) | mm | Pred px | LOS |
|---|---|---|---|---|---|---|---|---|---|
| s01 | meredith, emu1 (center) | [-0.45,0,0], [0.45,0,0] | 1.26, 1.69 | [0,1.26,4.15] | [0,1.26,0] | 4.15 | 35 | 225 (MS) | clear |
| s02 | emu1 (center) | [0,0,0] | 1.69 | [0.30,1.69,1.60] | [0.30,1.69,0] | 1.60 | 85 | 142 eye (CU) | clear |
| s03 | 5 humans + 3 emus (center) | x=-1.96..1.96, y=0, z=0 | 1.15..1.69 | [0,1.30,8.80] | [0,1.30,0] | 8.80 | 35 | 106 (WS) | clear |
| s04 | emu2 (center) | [0,0,0] | 1.69 | [0.30,1.25,4.15] | [0.30,1.25,0] | 4.15 | 35 | 225 (MS) | clear |
| s05 | meredith (center) | [0,0,0] | 1.26 | [0,1.26,3.76] | [0,1.26,0] | 3.76 | 50 | 355 (CU) | clear |

Targets: emu height 1.75 m, outline 5-16 px, eye disc >= 40 px in s02, hat brims above eyes, exterior-sunny luma >= 0.45.

Fix F8: (1) Planar 2D UVs on emu body with 180 curved feather strokes (0.04-0.08 m, down-and-back, denser at rear, max < 0.1 m); (2) In-place 12-frame tumble keeping body, neck, head and legs attached via bodyLocalToRig; (3) Khaki #8a7a52 cylinder binoculars with rubber rings, white lens glints, bridge, and visible gripping fingers on both sides; (4) Actors at z=+0.80 so placeholder box (z in [-0.9, 0.1]) is behind every subject.
