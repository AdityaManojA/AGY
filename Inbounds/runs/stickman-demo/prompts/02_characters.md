# JOB J2: characters

Model: `gemini-4-hydrogen-high` (the hardest module). Mode: `accept-edits`. Folder: `D:\Projects\AGY\stickman-engine`. Runs in parallel with J3 and J4, after J1 has passed its gate.

---

```
<role>
You are a character technical director building flat 2D ink characters that live convincingly inside a lit 3D scene.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules and the reply shape. Follow it exactly.
2. D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\STYLE_SPEC.md : section 2.5 is your specification. It wins over file 4.
3. D:\Projects\AGY\Inbounds\runs\stickman-demo\CONTRACT.md : sections 1, 2, 4.6 and the "cast" and "actors" parts of section 5.
4. D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\ANTIGRAVITY_PROMPT.md : section 3 only (construction, faces, rig, poses). Use its vocabulary and construction method. Ignore its outline width, outline colour, blink cycle and light-tinting numbers.
5. D:\Projects\AGY\Inbounds\runs\stickman-demo\SCRIPT.md : section 3 (cast) and the "Subject action" column of section 4, to know which poses and faces this film needs.
6. D:\Projects\AGY\stickman-engine\src\characters\Character.js, src\main.js, src\core\time.js : the placeholder you are replacing and how it is called.
Reference images. Open each one and look:
- D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\11_v2_cell_godrays.jpg : take the proportions (head to body to legs), outline weight relative to the head, the smug face, how a held prop overlaps the hand. Ignore the cell, the hole, the caption.
- ...\refs\05_v1_shock_reaction.jpg : take the shock face (ring eyes, open mouth), the close-up outline weight, wobbly leg strokes. Ignore the set.
- ...\refs\18_v2_guard_closeup.jpg : take a close-up with hat, moustache and a prop; rim light on one side only. Ignore the room.
- ...\refs\04_v1_three_shot_galley.jpg : take how three characters differ by silhouette, and their cast shadows on the floor. Ignore signs.
- ...\refs\14_v2_canteen_spotlight.jpg : take sitting poses and shadows under a hard spotlight.
</read_first>

<context>
J1 built the core. src/main.js creates characters with createCharacter(def), places character.group at a set anchor, and calls setPose, setFace and update(frame, camera, light) every frame. You replace three placeholder files. Sets and lighting are being built by another worker at the same time; test against the placeholder set.
</context>

<spec>
CONSTRUCTION
1. A character is a THREE.Group of flat vector meshes on one plane that faces the camera by rotating about world Y only. Never a bitmap of the whole character; never 3D cylinders or spheres.
2. Parts, in units of head diameter H (def.bodyH scales the body): head 1.0 W x 0.92 H near-circle; body a bean or tall capsule, 0.85 to 1.0 H wide; no neck, head overlaps the body top by 10 %; legs single strokes 1.0 to 1.15 H; arms single strokes 0.8 H; hands filled dots 0.12 H; feet half-capsule nubs 0.18 H. Total about 3 H.
3. Limbs are quadratic Bezier ribbons {root, ctrl, end} with round caps. Bending a limb moves ctrl.
4. Draw order back to front with small z offsets and polygonOffset so nothing z-fights: far arm, far leg, body fill, body details, near leg, head fill, hair or hat, face, near arm, held prop.

LINE AND COLOUR (STYLE_SPEC 2.5)
5. Outline on head, body, hat, hair and props: colour #0a0204. Width in SCREEN pixels = clamp(0.047 * projected head diameter in px, 5, 16), recomputed in update() every frame from the camera. Lower edge 15 % heavier than the upper edge.
6. Limb stroke: colour #231a17, width = clamp(0.03 * projected head diameter px, 3.5, 11).
7. Head fill #fbfaf5. Tint toward the light's ambient colour by at most 15 %. Clamp so the head's relative luminance never falls below 0.84. No shading crescent.
8. Body fill: def.color with a vertical gradient to 10 % darker at the bottom. Outfit details drawn in ink on top (collar V, buttons, pocket) chosen from def.extras.
9. Scene light does not otherwise change the character. Provide an optional rim: update() accepts light.rim = { dir, color, strength } and, only then, draws a 2 to 4 px coloured stroke on the outline edge facing dir.

FACES (faces.js)
10. A face is a flat layer on the head drawn as vector shapes (preferred) or a crisp 512 px CanvasTexture. Features: eyes, brows, mouth, extras.
11. Implement at least: eyes dot, smug, wide (white rings with ink outline and small pupils), happy (arcs), squint, side, sleep; brows flat, raised, angryV, worried, oneUp; mouth line, smirk, o, openShout (D shape with red tongue), grinTeeth (white with vertical ink teeth), grimace, talkA, talkE, talkO, closed; extras sweatDrop, blush, moustacheCurl, sunglasses.
12. setFace swaps in ONE frame. No tweening, no cross-fade, no blink cycle.
13. Provide talk(startFrame, endFrame): while a frame is inside the range, the mouth cycles talk shapes with a new shape every 1 to 3 frames, chosen by rng("talk:" + id) so it is deterministic.

RIG AND ACTING (poses.js)
14. A pose is { bodyOffset, bodyTilt, squash, headOffset, headTilt, armL, armR, legL, legR } with each limb as {root, ctrl, end} in body space.
15. Pose library, at least: stand, handOnHip, armsCrossed, point, shrug, wave, holdPurse, tipCoins, holdPaper, readPaper, slamLectern, carryCrate, stackCrate, paintBrush, armsWide, climbLadder, sit.
16. setPose(name, { at: frame }) starts a transition AT that frame lasting 4 frames with easeOutBack (slight overshoot). The pose at any frame is computed from the list of setPose calls, never from stored mutable state, so rendering frame 500 first gives the same picture as rendering 0 to 500.
17. The body is never still: on every frame add seeded motion: breathing squash +/-1.5 % at 0.4 Hz, weight shift +/-0.01 H at 0.23 Hz, head bob +/-1 px. Phase from rng("idle:" + id). Closed form in frame index.
18. Squash and stretch helper impact(frame): squash 0.8 for 2 frames then 1.08 then 1.0; leap(frame): head scale up to 1.6 for 3 frames.
19. Hold-and-hit: holdFrom(frame, n) freezes limbs and face for n frames while idle motion continues at 30 % amplitude.

EMBEDDING IN THE 3D WORLD
20. A hidden duplicate silhouette mesh (head + body + limbs as one merged shape) with castShadow and an alpha-tested depth material, so a directional or spot light casts a correct flat-cutout shadow, stick legs included.
21. A soft contact shadow: a dark radial-gradient ellipse on the ground under the feet, 0.9 H wide, opacity 0.35, always present.
22. Characters write depth, so foreground set geometry occludes them.
23. Identity by silhouette: def.hat and def.hair are separate outlined shapes: implement topHat, flatCap, sidePart, tuft, bald.

TEST FILM
24. films/j2/film.json (slug "j2"), 6 seconds on the placeholder set, four characters matching SCRIPT.md section 3, one shot each of 1.5 s:
   shot 1 MS: owner, tipCoins, faces grinTeeth then smug at 0.7 s.
   shot 2 CU: owner, readPaper, eyes dot then side then smug, brow oneUp. Head must be 340 to 370 px across.
   shot 3 MS: mp, slamLectern with impact at 0.5 s, angryV + grimace; then talk for 0.6 s.
   shot 4 WS: all four in depth (not in a row), dockers carryCrate and stackCrate, heads 100 to 130 px.
</spec>

<example>
Outline width, computed per frame (shape of the logic to keep):

const headPx = projectedDiameterPx(headWorldPos, H, camera, 1920);   // px on a 1920-tall frame
const outlinePx = clamp(0.047 * headPx, 5, 16);
const limbPx    = clamp(0.03  * headPx, 3.5, 11);
const worldPerPx = worldUnitsPerPixelAt(headWorldPos, camera, 1920);
outlineMesh.scale.setScalar(1 + (2 * outlinePx * worldPerPx) / (H * group.scale.x));

A film.json actor entry you must support:
{ "id": "owner", "at": "origin", "offset": [0,0,0], "scale": 1,
  "poses": [ { "t": 0.0, "pose": "tipCoins" }, { "t": 0.9, "pose": "holdPurse" } ],
  "faces": [ { "t": 0.0, "eyes": "happy", "brows": "raised", "mouth": "grinTeeth" },
             { "t": 0.7, "eyes": "smug", "brows": "flat", "mouth": "smirk" } ],
  "talk":  [ { "t0": 1.0, "t1": 1.4 } ] }
</example>

<constraints>
DO replace only: src/characters/Character.js, src/characters/faces.js, src/characters/poses.js. Add private helper files under src/characters/ if needed.
DO write films/j2/film.json and test/j2/PLAN.md.
DO NOT edit main.js, the renderer, sets, lights, camera or captions. If main.js does not call something you need (for example talk or rim), list the exact lines to add under NEEDS and keep your module working without them.
DO NOT use bitmaps for the whole character, 3D primitives for body parts, a blink cycle, tweened faces, or a shading crescent on the head.
</constraints>

<self_check>
1. Rendering frame 100 directly equals rendering frames 0..100 in order (no hidden state): explain in one line why your pose and face lookups guarantee it.
2. In the CU shot the projected head is 340 to 370 px and the outline computes to 16 px (clamped); in the WS shot heads are 100 to 130 px and outlines 5 to 6 px.
3. Outline colour is #0a0204 and limb colour #231a17 everywhere; no other dark colours on the character.
4. Head luminance clamp holds under a dark blue ambient (#1b1f4a): state the resulting colour.
5. A face change takes exactly one frame: frame f-1 old, frame f new.
6. Each character casts a shadow whose shape includes the stick legs, and has a contact ellipse.
7. The four characters are distinguishable as black silhouettes: say what differs for each.
8. No Math.random, Date.now or Clock; all randomness through rng with a string seed.
</self_check>

<task>
Write the plan file, replace the three character modules, write the test film, review against the self-check, and reply in the shape in _COMMON.md section 6.
</task>

<output_contract>
The reply shape in _COMMON.md section 6, exactly. In LOOK_AT give, for film j2: the frame for the smug face, the frame for the CU, the impact frame and the frame after it, and the WS frame.
</output_contract>
```

---

## Gate (orchestrator)

| # | Check | Method | Pass |
|---|---|---|---|
| 1 | Determinism | `capture.mjs --film j2 --frames 20,65,105,150 --verify` | exit 0 |
| 2 | Outline width | Measure outline thickness in the CU and WS frames in pixels | CU 14 to 16 px; WS 5 to 7 px |
| 3 | Head size | Measure head diameter | CU 340 to 370; MS 210 to 240; WS 100 to 130 |
| 4 | Colours | Sample outline and head pixels | outline within 12 of `#0a0204`; head luminance at or above 215 |
| 5 | One-frame faces | Diff frames either side of a face change | change is complete in one frame |
| 6 | Look | `sidebyside.mjs` of the MS frame against ref 11, the CU against ref 18, the shock face against ref 05 | Proportion, line weight and face read as the same family; orchestrator's eyes |
| 7 | Silhouettes | Threshold the WS frame to black | four distinct shapes |
| 8 | Always alive | Diff two frames 5 apart inside a hold | body pixels differ |
