# JOB C2: the shenandoah set (tower, road, yard, station, pool, hall), bolt, flash, rain, cloud, truck, bear, and the storm light (high)

```
<role>
You are the environment artist and prop maker of this engine. You built src/sets/balloon.js, bridges.js and gameshow.js (glossy toy-diorama sets with zones, props and anims); now you build a stormy Shenandoah National Park for a true story about a ranger struck by lightning seven times.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set interfaces, determinism rules.
3. D:\Projects\AGY\productions\lightning\DESIGN.md : sections 1 and 3 "C2". Your specification; the names are fixed.
4. D:\Projects\AGY\productions\lightning\SHOTLIST.md : every shot. Each must be buildable with your anchors, props and anims, and look right from the camera the row names.
5. Code: src/sets/gameshow.js and src/sets/bridges.js (your last sets: structure, zones, props with anims, gloss materials, how a prop is positioned per shot), src/sets/outback.js (a truck prop with drive and a ride seat), src/sets/index.js (registration), src/sets/crowd.js, src/fx/emitter.js (sparks, smoke, splashes), src/fx/particles.js, src/materials/gloss.js, src/light/presets.js (how a preset is defined), src/core/time.js (the easings that exist), src/main.js (how props, anims, anchors and the "ride" actor key are resolved), films/chap-c2/film.json (a working test film for a set).
</read_first>

<spec>
1. Everything in DESIGN.md C2 in a new file src/sets/shenandoah.js, set name "shenandoah", registered in src/sets/index.js: zones tower, road, yard, station, pool and hall; every anchor, prop and anim with exactly the names given; the global props bolt, flash, rain and cloud usable in every zone (positioned in world coordinates via their anim's at/from/to).
2. A new light preset "storm" in src/light/presets.js (new key only; existing presets unchanged). Stormy but bright and saturated: faces and the HUD must read; no muddy blacks. The bolt's flash must visibly light the actors for its frames.
3. Dense like your last sets: from each zone's WS camera in the shot list at least 10 distinct objects, and no empty void beyond the set in any direction (sky backdrop, mountain layers, trees).
4. bolt strike: a jagged multi-segment bolt with 2 or 3 branches from a cloud base about 14 m up down to the given point, visible 6 frames with a flicker, then gone; pure function of t. flash on: a scene-wide light pulse (dur seconds, sharp attack, fast decay).
5. The truck must carry a seated actor via the existing ride mechanism (seat name documented). The bear reads as a friendly cartoon black bear.
6. All anims pure functions of tRel or frame; later anims by t win; hidden hides for the whole shot.
7. Keep every zone's geometry inside its own zone (nothing taller than 20 m or reaching within 30 m of another zone's origin).
8. Test film films/light-c2/film.json (slug "light-c2", 1080 x 1920, 30 fps, 12 s, light "storm", "look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }, placeholder actors from any existing cast): shot 1 (0-2 s) WS tower, towerfire burn 0, an actor runs from tower.base to tower.run, bolt strike at its feet + flash at 1.3; shot 2 (2-4 s) WS road, truck drive with an actor riding, bolt strike on the truck at 3.2; shot 3 (4-6 s) WS yard, transformer spark 4.8, bolt strike 5.0; shot 4 (6-8 s) WS station interior, bolt outside the window 7.0; shot 5 (8-10 s) MS pool, actor fishing, bear walk in, steal 9.0, bonk 9.5; shot 6 (10-12 s) MS hall cases, then cloud follow over nothing (just to see it) is not needed: keep shot 6 on the hall.
9. test/light-c2/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/shenandoah.js, src/sets/index.js (one import and one registration line), src/light/presets.js (one new preset), films/light-c2/film.json, test/light-c2/PLAN.md. Another worker is writing src/characters/* and src/cards.js now: do not touch them. Do not change any other set or how any existing film looks. Deterministic: no Math.random, no Date. Every easing you call must exist in src/core/time.js: check before using one. DO NOT run any command.
</constraints>

<self_check>
1. Every anchor with its [x,y,z]; every prop and anim with file:line; the truck's ride seat name.
2. Object counts from each zone's WS.
3. What fills the frame from each zone's WS at 28 mm in every direction.
4. The storm preset values and why faces will read.
5. The light-c2 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 40, 96, 150, 210, 270, 330.
</output_contract>
```
