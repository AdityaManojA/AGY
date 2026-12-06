# JOB E2a: the outback set, the flock, the gun, the truck, two light presets

Model: `gemini-4-hydrogen-medium`. Folder: `D:\Projects\AGY\stickman-engine`. Parallel with E1, E2b (disjoint files).

```
<role>
You are the environment artist and lighter of this engine. You built the harbour; now you build the world of a new film: the Western Australian wheat belt in 1932.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6) and learned rules (section 7). Follow them.
2. D:\Projects\AGY\Inbounds\runs\emu-war\briefs\e2.md : the set, colour and light numbers, the set and light interfaces, determinism rules.
3. D:\Projects\AGY\Inbounds\runs\emu-war\EMU_DESIGN.md : the emu (for the flock), the motion table, the props table. Your specification for flock, lewisGun, truck, ammo.
4. D:\Projects\AGY\Inbounds\runs\emu-war\SCRIPT.md section 3 : every shot set in the outback. Every picture in that table must be buildable with your anchors, props and animations.
5. Your existing code for patterns to reuse: src/sets/harbour.js (structure, anchors, applyProps, update, dispose), src/sets/sign.js (text textures), src/materials/painted.js, src/fx/particles.js, src/light/presets.js, src/sets/index.js.
6. Images. Look at each:
   - D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\21_v2_street_payoff.jpg : exterior colour, density, light. The previous film's sets were judged too sparse and toy-like next to this: match its density.
   - ...\refs\02_v1_exterior_ship_earth.jpg : a big vista.
   - D:\Projects\AGY\stickman-engine\test\j3\gate\sheet.jpg : the current harbour, for continuity of material style.
</read_first>

<context>
"The Emu War": soldiers with machine guns fail to stop emus in a wheat field. The look: golden wheat and red earth under a huge hard-blue sky (hot against cold), dense with life and detail: fences, posts, sheds, water tank, gum trees, dust, birds. Hundreds of emus on screen at once.
</context>

<spec>
SET "outback" (src/sets/outback.js)
1. One continuous world, 400 m x 400 m, with zones and anchors: field (wheat around the centre, instanced stalks that sway in closed form), fence (a long post-and-wire fence line), farmhouse (corrugated-iron house, verandah, water tank on a stand, windmill with turning blades), dam (a muddy water hole with a raised earth bank the crew can hide behind), road (a red dirt road with ruts, the truck's path as a named curve "road"), hills (distant low hills), gums (gum trees, clumps). Anchors at least: field.centre, field.gunPos, field.edge, fence.post1 to fence.post4, farmhouse.door, dam.bank, dam.water, road.start, road.bend, road.end, board.pos, truck.park.
2. Density: in the wide from field.gunPos toward the farmhouse at least 40 distinct objects besides wheat and emus. Painted materials, no outlines on architecture (as in the harbour).
3. setOpts: { time: "noon" | "dusk", board: "DAY 1" (text on a painted board in the ground at board.pos, or none), posters: [ { at: anchor, text: "...", kind: "wanted" | "bounty" } ], flock: { count, area: anchor, behaviour, seed } }.

FLOCK (src/sets/flock.js, used by outback)
4. Instanced emus following EMU_DESIGN exactly (shape, colours, outline 3 to 6 px by distance via inverted hull, toneMapped false on the flat parts). Up to 400 birds at 30 fps without per-bird draw calls: one InstancedMesh per part (body, neck, head, legs as two simple quads or thin boxes, eyes). Every bird's position, heading and pose are closed-form in (frame, seed, index).
5. Behaviours, switched by prop animations on prop id "flock" with "do": graze, walk, run (toward a direction or along the "road" curve at up to 13 m/s), scatter (from a point, into 4 to 7 groups), charge (walk toward an anchor in a loose wall), stare (stop and face the camera), fall (n birds at the front tumble over, legs up: "n" in the animation entry). A switch blends over 6 frames from the previous behaviour's state at that frame, computed in closed form.

PROPS (src/sets/warProps.js, used by outback; ids usable in film.json "props")
6. lewisGun (on a bipod; anims fire with dur, jam; muzzle flash star sprites, recoil, brass casings arcing; 10 shots/s; all closed-form), lewisGun2, truck (anims drive along "road" from t to t+dur, bounce, park; a Lewis gun mounted on the tray that swings on bounce), ammo (a stack of crates stencilled "10,000 ROUNDS", setOpts-free), casings (a pile of brass casings whose height grows with anim "pile" from 0 to 1 over dur), wrench.

LIGHT (src/light/presets.js: add, do not change existing presets)
7. outback-noon: hard white-yellow sun high from upper left, deep blue sky (#4f8fd6 to #cfe4f2 at the horizon), red earth #b5532d, golden wheat #d9a441; heat shimmer allowed as a subtle screen-space ripple near the horizon only. outback-dusk: low orange sun, long shadows, sky #f2a15a to #5b4b7a, rim light on characters. Targets on exterior wides: mean saturation 0.35 to 0.6, orange-band share at least 25 %, blue-band share 15 to 45 %, mean luma 110 to 175 at noon, 70 to 120 at dusk.

REGISTRY
8. src/sets/index.js: add "outback" (from ./outback.js) and "desk-props" (import { buildDeskProps } from './deskProps.js'; that file is written by a parallel job at the same time). Keep every existing set registered.

TEST FILM
9. films/e2a/film.json (slug "e2a"), 12 s, no actors: WS of the field with 300 grazing emus then scatter; the dam with charge toward dam.bank and fall n 5; the truck driving the road with bounce while the flock runs alongside; lewisGun fire then jam in MS; dusk WS of the road with posters on fence posts (one wanted, one bounty) and board "DAY 3". Include the framing table in test/e2a/PLAN.md (_COMMON rule 2).
</spec>

<constraints>
DO write only: src/sets/outback.js, src/sets/flock.js, src/sets/warProps.js, additions to src/light/presets.js and src/sets/index.js, films/e2a/film.json, test/e2a/PLAN.md. Private helpers under src/sets/ if needed.
DO NOT edit src/sets/harbour.js, inserts.js, deskProps.js, characters, camera, captions, core, main.js, tools. DO NOT run any command.
</constraints>

<self_check>
1. Anchor list with world positions.
2. Object count in the field wide.
3. Flock: draw calls for 400 birds; the closed-form position function for each behaviour; how a behaviour switch blends.
4. Lewis gun fire: flash, recoil, casings as functions of frame.
5. Predicted palette numbers for noon and dusk, and why.
6. The e2a framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: one frame per test shot.
</output_contract>
```
