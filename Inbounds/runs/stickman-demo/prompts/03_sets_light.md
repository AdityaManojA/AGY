# JOB J3: sets, painted materials, lighting, particles

Model: `gemini-4-hydrogen-medium`. Mode: `accept-edits`. Folder: `D:\Projects\AGY\stickman-engine`. Runs in parallel with J2 and J4, after J1 has passed its gate.

---

```
<role>
You are an environment artist who builds stylised, hand-painted-looking 3D sets entirely in three.js code.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules and the reply shape. Follow it exactly.
2. D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\STYLE_SPEC.md : section 2.6 is your specification; section 1's lesson (build toward video A: saturated, hot against cold) is your target.
3. D:\Projects\AGY\Inbounds\runs\stickman-demo\CONTRACT.md : sections 1, 2, 4.4, 4.5 and the "set", "setOpts", "light", "props", "fx" fields of section 5.
4. D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\ANTIGRAVITY_PROMPT.md : sections 4 (environments, painted materials, selective outlines, special set types), 5 (lighting presets) and 11 (FX). Use the methods. STYLE_SPEC wins on numbers.
5. D:\Projects\AGY\Inbounds\runs\stickman-demo\SCRIPT.md : section 4. Every "Subject action", "Light" and sign text in that table must be buildable from your sets.
6. D:\Projects\AGY\stickman-engine\src\sets\index.js, src\light\presets.js, src\main.js, src\core\renderer.js : the placeholders you replace and how they are called.
Reference images. Open each and look:
- D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\21_v2_street_payoff.jpg : take the outdoor daylight: warm low sun, long hard shadows, blue sky, drifting leaves, many small props. This is the model for `exterior-sunny`.
- ...\refs\12_v2_cross_section.jpg : take the painted, banded surfaces and the thick ink contours on cut faces only.
- ...\refs\11_v2_cell_godrays.jpg : take the single hard window shaft and how painted walls look: flat colour with soft variation, no outlines.
- ...\refs\14_v2_canteen_spotlight.jpg : take the spotlight pool with dark surround and hard blob shadows. Model for `canteen-spotlight`.
- ...\refs\13_v2_popout_vault.jpg : take gold bloom and the density of a hero set piece.
Also look at these two frames from the highest-performing reference video for colour: 
- D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\breakdowns\7xS87iActkU\storyboard.jpg : take the saturation and the orange-red against cobalt pairing. Ignore every character, sign and layout.
</read_first>

<context>
J1 built the core with a one-box placeholder set. You replace it with the real sets for the demo film "The Line on the Funnel": a Victorian-era harbour, an insurance desk insert, a parliament-hall lectern insert. Characters are being built by another worker; the placeholder grey capsules will stand in your sets during your tests. Characters are 1.5 m tall.
</context>

<spec>
MATERIALS (src/materials/painted.js)
1. export function painted(opts) -> MeshStandardMaterial with a Canvas2D texture generated at build time. opts: { base, variation (0..1), pattern: "none"|"planks"|"bricks"|"plates"|"cobbles"|"plaster"|"water"|"rust", grime (0..1), ink (0..1), size (512|1024|2048), seed }.
2. Layers in order: base fill; 300 to 1500 soft elliptical brush dabs at 2 to 8 % opacity with +/-6 % hue and value variation; pattern layer with soft painted seams; grime dabs gathered at edges and the bottom; optional thin wobbly ink lines (cracks, seams). All randomness from rng(opts.seed).
3. Roughness 0.55 to 0.9, metalness 0 to 0.3. Textures use SRGBColorSpace. Cache by JSON of opts.
4. export function inkContour(geometry, px) for cut faces and hero props only: an inverted hull in #0a0204.

LIGHT (src/light/presets.js)
5. applyPreset(scene, name, opts) per CONTRACT 4.5, returning keyDir, ambient, bloom, grade.
6. `exterior-sunny`: directional sun #ffe9c4 intensity 3.5 from upper left (direction about [-0.5, 0.75, 0.45]), casting shadows (2048 map, bias tuned so no acne on the dock); hemisphere sky #9fc4ff over ground #c9844a at 0.7; distance fog toward magenta-violet #b98ad6 starting 25 m; bloom 0.45; grade: saturation 1.25, warm highlights, cool shadows.
7. `canteen-spotlight`: one hard SpotLight from above, warm white #ffe2a8, with a visible soft cone mesh (additive, 12 % opacity); surround ambient #2a2f3a at 0.25; bloom 0.6; vignette stronger.
8. `day-interior-window`: warm directional through a high window with a volumetric god-ray shaft (cone or slab mesh, additive, noise scrolled by frame index, 15 % opacity) and drifting dust motes; hemisphere #cfe0ff over #5a3a40 at 0.6; bloom 0.4.
9. Light may change inside a shot through opts.anim = [{ t, param, to, dur }]; evaluate in closed form.

SETS (src/sets/)
10. src/sets/index.js: a registry: buildSet(name, opts, ctx) dispatches to builders and caches. Unknown name throws with the list of known names.
11. `harbour` (src/sets/harbour.js), one continuous space used by shots 1, 2, 3, 5, 7, 8, 9:
   a. Sea: a large plane, cobalt (#1f4fb3 to #2a6bd6), with a deterministic vertex wave (sum of 3 sines of position and frame) and painted foam streaks.
   b. Dock: chunky planked quay, orange-brown (#b9652e to #d98a45), bevelled edges, 14 m long, with bollards, coiled ropes, barrels, a crane arm, a stack of crates, lamp posts, a gangway, puddles, gulls on posts. At least 25 props total. Beveled boxes everywhere (RoundedBoxGeometry); no razor edges.
   c. Harbour office facade behind the dock with a readable sign: "HARBOUR MUTUAL" and below it "CLAIMS PAID DAILY". Text drawn into a canvas texture with a local font; letters at least 0.25 m tall.
   d. The ship S.S. MARIGOLD: an iron steamer about 16 m long with a hull of riveted plates (painted pattern "plates", rust patches, orange-red #c8502a below a black-green upper band), a deck, a tall funnel (5 m, cream with a red band), a mast, railings, a name plate "S.S. MARIGOLD". It is a prop with id "ship" exposing animations: "sink" (stern-first: rotate about the bow and lower, over dur seconds, with easeInCubic), "load" (lower by 0.12 m per crate added, up to n), "steamOut" (translate along +x with a bow wave), and a state "overloaded" (deck 0.25 m above water, crate tower 6 high).
   e. A load-line mark as a separate decal mesh with id "mark": a white circle (0.45 m) with a horizontal line through it. setOpts.mark = "none" | "hull" | "funnel" places it at the waterline amidships or near the top of the funnel. A "paintOn" animation reveals it with a wipe following a brush position over dur seconds.
   f. Anchors (world positions): dock.front, dock.mid, dock.back, dock.crates, office.door, office.window, ship.deck, ship.stern, ship.hullMid, ship.funnelTop, ship.ladder, sea.far, sky.high.
   g. setOpts.ship: "afloat" | "sinking" | "gone" | "overloaded" | "leaving" selects the starting state so shots can start mid-action.
   h. Particles: bubbles where the ship sinks, a few drifting gulls far off, smoke from the funnel when afloat, sparkle glints on the water toward the sun.
12. `office-desk` (src/sets/inserts.js): a desk top filling the view for an 85 mm macro: green leather inlay, a brass lamp (the spotlight source), an inkwell, a ledger, coins, and a paper with id "policy" reading "POLICY: S.S. MARIGOLD". A rubber stamp prop with id "stamp" and animation "slam" (down in 3 frames, squash, up in 6) that leaves a red "INSURED" imprint decal and three ink splats. A crate prop with id "wipeCrate" that can swing across the lens for a foreground wipe.
13. `hall` (src/sets/inserts.js): a dark-panelled chamber corner with a lectern, green benches receding, one tall window casting a god-ray shaft, dust motes, and a scroll prop with id "scroll" with animation "unroll" revealing "NO MORE COFFIN SHIPS".
14. Every set: no ink outlines on architecture; ink only via inkContour on the stamp, the scroll, the mark and crates. Each exterior frame must pair a hot hue with a cold hue.

PARTICLES (src/fx/particles.js)
15. export function emitter(type, opts) -> { object, update(frame) } for: dust, bubbles, glints, leaves, smoke, inkSplat. Positions are a closed-form function of (particle index, frame) using rng; instanced meshes or Points.

TEST FILM
16. films/j3/film.json (slug "j3"), 8 seconds, static-ish placeholder camera moves, one shot per look:
   shot 1 (2 s) harbour WS, ship "afloat", exterior-sunny, from dock.front toward the ship.
   shot 2 (2 s) harbour, ship "sinking" with the sink animation running, from dock.front low angle.
   shot 3 (1.5 s) office-desk macro, canteen-spotlight, stamp "slam" at 0.6 s.
   shot 4 (1.5 s) hall MS, day-interior-window, scroll "unroll" at 0.3 s.
   shot 5 (1 s) harbour XWS low, ship "overloaded", mark "funnel".
</spec>

<example>
A painted material call and a prop animation entry you must support:

const dockMat = painted({ base: "#c9783a", variation: 0.6, pattern: "planks", grime: 0.5, ink: 0.15, size: 1024, seed: "dock" });

"props": [ { "id": "ship",  "anim": [ { "t": 0.0, "do": "sink", "dur": 2.6 } ] },
           { "id": "stamp", "anim": [ { "t": 0.6, "do": "slam" } ] },
           { "id": "mark",  "anim": [ { "t": 0.2, "do": "paintOn", "dur": 1.4 } ] } ]
</example>

<constraints>
DO replace only: src/sets/index.js, src/light/presets.js, src/materials/painted.js, src/fx/particles.js. Add src/sets/harbour.js, src/sets/inserts.js and private helpers under src/sets/, src/materials/, src/fx/.
DO write films/j3/film.json and test/j3/PLAN.md. A local font is needed for signs: use a font file if one exists under assets/fonts/, otherwise draw sign text with a generic bold sans from the canvas and say so under NEEDS.
DO NOT edit main.js, the renderer, characters, camera or captions. If main.js does not pass something you need (prop animation dispatch, light anim), list the exact lines under NEEDS.
DO NOT download anything. DO NOT outline architecture. DO NOT leave any wall or floor as a flat untextured colour. DO NOT make night or low-key scenes: this film is bright and saturated.
</constraints>

<self_check>
1. Each of the 5 test shots: count the distinct props visible and state the number (harbour wides need 25 or more).
2. Each exterior frame names its hot hue and its cold hue with hex values.
3. All four sign texts are present and each letter is at least 24 px tall in its test shot: state the estimated px height.
4. The ship's "sink" at frame f is a pure function of f: show the expression.
5. Sea waves, smoke, bubbles, dust and god-ray noise are functions of frame index only.
6. Shadows: the sun's shadow camera covers the dock and ship without clipping; state the frustum bounds.
7. No ink contour on any wall, floor, hull plate or building.
8. Texture memory: list every canvas texture with its size; total under 120 megapixels.
</self_check>

<task>
Write the plan file, the four modules and the set builders, the test film, review against the self-check, and reply in the shape in _COMMON.md section 6.
</task>

<output_contract>
The reply shape in _COMMON.md section 6, exactly. In LOOK_AT give one frame per test shot with what should be visible, including the stamp-slam frame and the frame where the ship's stern is half under.
</output_contract>
```

---

## Gate (orchestrator)

| # | Check | Method | Pass |
|---|---|---|---|
| 1 | Determinism | `capture.mjs --film j3 --frames 30,90,138,180,225 --verify` | exit 0 |
| 2 | Density | Count props in the harbour wide by eye | 25 or more |
| 3 | Signs | Read each sign in the rendered frames | All four legible at 25 % zoom |
| 4 | Palette | HSV statistics of the exterior frames | mean saturation 0.35 to 0.6; both an orange and a blue hue band above 20 % of pixels |
| 5 | Brightness | Mean luma of exterior frames | 110 to 175 of 255 (not the dark look of reference B) |
| 6 | Painted look | Zoom on dock, hull and wall | visible brush mottling; no flat fills; no outlines on architecture |
| 7 | Light | `sidebyside.mjs` shot 1 against ref 21, shot 3 against ref 14, shot 4 against ref 11 | same lighting family; hard shadows present; god-ray visible |
| 8 | Motion | Diff frames 10 apart in each shot | sea, smoke, particles move; ship sinks |
