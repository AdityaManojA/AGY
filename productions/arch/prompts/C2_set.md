# JOB C2: the bridges set: river valley, arch and slab bridges, forum, aqueduct, cart, forces, test rig (high)

```
<role>
You are the environment artist and prop maker of this engine. You built src/sets/balloon.js (the glossy 1783 balloon field, royal stand, meadow, toy animals); now you build a new set for a Roman bridge story in the same glossy toy-diorama look.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set interfaces, determinism rules.
3. D:\Projects\AGY\productions\arch\DESIGN.md : sections 1 and 3 "C2". Your specification; the names are fixed.
4. D:\Projects\AGY\productions\arch\SHOTLIST.md : every shot. Each must be buildable with your anchors, props and anims, and look right from the camera the row names.
5. Code: src/sets/balloon.js (your last set: structure, zones, props with anims, toy animals, crowd setOpt, gloss materials), src/sets/greece.js (stone, columns, temple pieces you may reuse), src/sets/index.js (registration), src/sets/crowd.js, src/fx/emitter.js (splash, dust, chips), src/materials/gloss.js, src/light/presets.js, src/main.js (how props, anims and anchors are resolved), films/bal-c2/film.json (a working test film for a set).
6. Image for the look: C:\Users\adity\AppData\Local\Temp\claude\s\837033156782\scratchpad\rv_Dga14flDHeN\sheet.png (the reference reel: density, colour, chunky toy props, bright sky) and D:\Projects\AGY\stickman-engine\out\balloon-test\sheet.png (our current glossy look).
</read_first>

<spec>
1. Everything in DESIGN.md C2 in a new file src/sets/bridges.js, set name "bridges", registered in src/sets/index.js: zones valley, forum and aqueduct; every anchor, camera spot, prop and anim with exactly the names given.
2. Dense like the reference: a MS behind either bridge shows at least 12 distinct objects; the river reads as water (glossy, moving glints); the arch reads as separate wedge stones with joints; the slab reads as one long grey slab.
3. The physics must read at a glance: the slab sag, the crack growing from the underside, the break, the blue squeeze arrows on top, the red stretch arrows below, and the blue flow along the arch into the banks are big and clear in a CU or MS from the +z side.
4. The aqueduct reads as a famous three-tier Roman stone bridge from 70 m, filling a vertical 24 mm frame without holes or edges of the world in frame, in golden-hour light.
5. All anims pure functions of tRel or frame; later anims by t win; hidden hides for the whole shot.
6. Test film films/arch-c2/film.json (slug "arch-c2", 1080 x 1920, 30 fps, 12 s, light "exterior-sunny" except shot 6, "look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }), placeholder actors from any existing cast: shot 1 (0-2 s) WS from valley.wide, voussoirs build t 0 dur 1.8, traffic flow; shot 2 (2-4 s) MS side view of the slab bridge from +z, cart roll slab 0 to 0.5 t 2.1 dur 1.2, slab load t 3.0 dur 0.6 amount 0.12, forces squeeze 3.3, stretch 3.6; shot 3 (4-6 s) CU under the slab, crack 4.2 dur 0.9, then break 5.3 with cart fall 5.3; shot 4 (6-8 s) MS side view of the arch, cart roll arch 0 to 0.6 t 6.1 dur 1.5, voussoirs glow 6.3 dur 1.2, forces archflow 6.3 dur 1.5; shot 5 (8-10 s) MS stone yard, teststone squeeze 8.4, snap 9.3, chips carve 8.0 every 0.45, coins spill slab 9.0 in the background; shot 6 (10-12 s) light "golden-hour", WS of the aqueduct from aqueduct.view with a slow push.
7. test/arch-c2/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/bridges.js, src/sets/index.js (one registration line), films/arch-c2/film.json, test/arch-c2/PLAN.md. Another worker is writing src/characters/* now: do not touch it. Do not change any other set or how any existing film looks. Deterministic: no Math.random, no Date. DO NOT run any command.
</constraints>

<self_check>
1. Every anchor with its [x,y,z]; every prop and anim with file:line.
2. Object counts behind each bridge in a MS.
3. What fills the frame from aqueduct.view at 24 mm in every direction.
4. The arch-c2 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 100, 160, 200, 255, 280, 340.
</output_contract>
```
