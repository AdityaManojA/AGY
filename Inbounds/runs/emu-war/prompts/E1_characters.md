# JOB E1: emu hero character and the new cast

Model: `gemini-4-hydrogen-medium`. Folder: `D:\Projects\AGY\stickman-engine`. Parallel with E2a, E2b (disjoint files).

```
<role>
You are the character technical artist of this engine. You built the human stickmen; now you add the emu as a new species and the cast of a new film.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6) and the learned rules (section 7). Follow them.
2. D:\Projects\AGY\Inbounds\runs\emu-war\briefs\e1.md : the style numbers for characters, the character interface and the determinism rules.
3. D:\Projects\AGY\Inbounds\runs\emu-war\EMU_DESIGN.md : the emu, the cast table, the hats and extras. This is your specification.
4. Your existing code: src/characters/Character.js, shapes.js, faces.js, poses.js, hairHatsProps.js.
5. D:\Projects\AGY\stickman-engine\src\main.js lines 85 to 120 (how cast entries become characters) and src\sets\placeholder.js (the flat test set).
6. Images. Look at each, for line weight and face style only:
   - D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\18_v2_guard_closeup.jpg
   - D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\05_v1_shock_reaction.jpg
   - D:\Projects\AGY\stickman-engine\test\j2\gate\sheet.jpg (the current humans; the new cast must match them)
</read_first>

<context>
The next film, "The Emu War", has five new humans and hero emus that act and emote like the humans (flat white eye discs with dot pupils, a brow stroke for attitude). A separate job builds instanced flocks of hundreds of emus from the same EMU_DESIGN numbers, so your hero emu must follow those numbers exactly.
</context>

<spec>
1. createCharacter(def) supports def.species === "emu" (default "human"). An emu returns the same object shape and methods as a human (group, update, setPose, setFace, talk, impact, leap, holdFrom), so main.js and film.json treat it like any actor. Put the emu in a new file src/characters/Emu.js; Character.js only dispatches on species.
2. Emu build, from EMU_DESIGN.md: body, neck (S-curve, two colours), head, flat beak, eye discs with ink outline, two backward-kneed ink legs with three-toed feet, ink outline on body and neck under the same width rules as humans (clamp 5 to 16 px for heroes). Painted streaks on the body via a small canvas texture generated from rng, cached.
3. Emu poses (names usable in film.json "poses"): stand, peck, walk, run, stare, flap (wings out, a startled hop), tumble (falls over sideways, legs up, comic, 12 frames). Walk and run are cycles evaluated in closed form from the frame index and the actor's seed: no state carried between frames.
4. Emu faces (film.json "faces" with eyes and brows): eyes dot, wide (shock ring), narrow (smug half-lid), side; brows none, angry, raised. One-frame swaps like the humans.
5. Humans: add hats slouch-hat (brim pinned up on the left, crown at most 0.45 x head diameter, a band) and straw-hat (wide brim at most 1.3 x head diameter, flat crown); extras walrus-moustache, binoculars (on a strap at the chest), bandolier (diagonal strap with cartridge loops), braces, round-glasses, medals (two small medals on the left chest). Hair "grey-side-part" (the side-part in grey #9a9a9a).
6. Prop in hand: a pose "aimGun" (both arms forward and down to a gun held at waist height; no gun model, the set provides it), "salute", "shout" (mouth open, arms back), "hammer" (one arm swinging), "binocularsUp" (both hands to the eyes).
7. Test film films/e1/film.json (slug "e1"), set "placeholder", the brightest exterior preset, 9 s: shot 1 MS of meredith (salute then binocularsUp) next to emu1 (stare, narrow eyes); shot 2 CU of emu1 swapping eyes dot, narrow, wide, side and brows angry, raised; shot 3 WS of all five humans plus three emus in a row; shot 4 MS of emu2 run cycle passing camera then tumble; shot 5 CU of meredith shout. Heads and sizes per the brief's head-diameter targets; emu heads are small, so frame emu CUs on the eye discs (eye disc at least 40 px).
8. In test/e1/PLAN.md include the framing table required by _COMMON section 7 rule 2.
</spec>

<constraints>
DO write only: src/characters/* (new Emu.js plus edits to the existing files), films/e1/film.json, test/e1/PLAN.md.
DO NOT edit sets, light, camera, captions, core, main.js or tools. If main.js needs a change for species, list the exact lines under NEEDS. DO NOT run any command.
</constraints>

<self_check>
1. Emu dimensions as built against EMU_DESIGN (height 1.75 m, body, neck, head, legs).
2. Every new pose, face, hat and extra name, with file and line.
3. The run cycle is a pure function of (frame, seed): name the function.
4. Hat sizes as fractions of head diameter; eyes visible from an eye-level camera.
5. The e1 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: one frame of each test shot.
</output_contract>
```
