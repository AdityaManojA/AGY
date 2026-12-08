# JOB C2: the gameshow set: TV stage, nursery, silent-film set, cinema front, globes, confetti (high)

```
<role>
You are the environment artist and prop maker of this engine. You built src/sets/balloon.js and src/sets/bridges.js (glossy toy-diorama sets); now you build a bright TV game-show set with three flashback zones for a comedy matchup.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set interfaces, determinism rules.
3. D:\Projects\AGY\productions\chaplin\DESIGN.md : sections 1 and 3 "C2". Your specification; the names are fixed. Note the rules in the header: no Nazi symbols of any kind.
4. D:\Projects\AGY\productions\chaplin\SHOTLIST.md : every shot. Each must be buildable with your anchors, props and anims, and look right from the camera the row names.
5. Code: src/sets/bridges.js and src/sets/balloon.js (your last sets: structure, zones, props with anims, crowd setOpt, gloss materials), src/sets/studio.js (a 1970s TV studio you may reuse pieces from), src/sets/index.js (registration), src/sets/crowd.js, src/fx/emitter.js (confetti, pop puff), src/materials/gloss.js, src/light/presets.js, src/core/time.js (the easings that exist), src/main.js (how props, anims and anchors are resolved), films/arch-c2n/film.json (a working test film for a set).
6. Image for the look: C:\Users\adity\AppData\Local\Temp\claude\s\837033156782\scratchpad\rv_Dgda9h1zytG\sheet.png (the reference reel: a bright game-show stage, easels, LIVE clock, bulb borders) and D:\Projects\AGY\stickman-engine\out\arch\sheet.png (our current glossy look).
</read_first>

<spec>
1. Everything in DESIGN.md C2 in a new file src/sets/gameshow.js, set name "gameshow", registered in src/sets/index.js: zones stage, nursery, silent and cinema; every anchor, camera spot, setOpt, prop and anim with exactly the names given.
2. Dense and bright like the reference: the stage in a MS from stage.front shows at least 12 distinct objects (podiums, name plates, mic, LED screen with LIVE and clock, bulb arch, truss, spotlights, judge desk, bell, audience); the screen text and name plates are readable at MS.
3. No Nazi symbol of any kind anywhere (no swastika, eagle, armband, flag); the globes have generic blobby continents and no borders.
4. The silent zone reads as a sepia 1914 film set and the nursery as 1889, so the flashbacks are obvious at a glance.
5. All anims pure functions of tRel or frame; later anims by t win; hidden hides for the whole shot.
6. Pick and report the light preset that keeps the stage bright and saturated (try studio-warm first; every zone must also work under it).
7. Test film films/chap-c2/film.json (slug "chap-c2", 1080 x 1920, 30 fps, 10 s, "look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }), placeholder actors from any existing cast: shot 1 (0-2 s) WS from stage.wide, spot on at 0.5 at the mic, actors at stage.left and stage.right; shot 2 (2-4 s) MS from stage.front, mic wobble 2.2 dur 1.2, feedback 2.6, globe float near stage.right then dance 3.0 dur 1.0; shot 3 (4-5.5 s) MS globe2 float then pop 5.0, confetti burst 4.4; shot 4 (5.5-7 s) MS the nursery cradles with two actors sitting in them, babies rock left 6.0; shot 5 (7-8.5 s) MS silent zone, an actor at silent.tramp, filmcam crank 7.0; shot 6 (8.5-10 s) WS cinema front, marquee light 9.0, queue.
8. test/chap-c2/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/gameshow.js, src/sets/index.js (one registration line), films/chap-c2/film.json, test/chap-c2/PLAN.md. Another worker is writing src/characters/* now: do not touch it. Do not change any other set or how any existing film looks. Deterministic: no Math.random, no Date. Every easing you call must exist in src/core/time.js: check before using one. Keep every zone's geometry inside its own zone (nothing taller than 20 m or reaching within 40 m of another zone's origin). DO NOT run any command.
</constraints>

<self_check>
1. Every anchor with its [x,y,z]; every prop and anim with file:line.
2. Object counts in the stage MS.
3. What fills the frame from stage.wide at 28 mm in every direction (no empty void beyond the set).
4. The chap-c2 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 80, 150, 190, 235, 285.
</output_contract>
```
