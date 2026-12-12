# JOB C2: the jungle set (sky fall, station, cabin, storm air, jungle floor, stream, river, hut) (high)

```
<role>
You are the environment artist and prop maker of this engine. You built src/sets/liner.js, shenandoah.js and eddystone.js (glossy toy-diorama sets with zones, props, anims and ride seats); now you build the Peruvian rainforest for a true LitRPG-style story about Juliane Koepcke, who in 1971 fell 3 km strapped to her seat row when lightning broke up her plane, and walked out of the jungle along a stream after 11 days.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set interfaces, determinism rules.
3. D:\Projects\AGY\productions\fell\DESIGN.md : sections 1 and 3. Your specification; zone, anchor, prop and anim names are fixed.
4. D:\Projects\AGY\productions\fell\SCRIPT.md : the beats each zone must serve.
5. Code: src/sets/liner.js (your last set: zones, sea water that cuts actors at the waist, ride seats on boats (driftboat, lifeboat), prop anims, sky dome, storm night), src/sets/shenandoah.js (trees, rivers, truck ride seat), src/sets/plane.js (an existing small aircraft model with prop spin: reuse ideas, do not edit it), src/sets/outback.js, src/fx/emitter.js, src/fx/particles.js, src/materials/gloss.js, src/light/presets.js (existing presets only), src/core/time.js (the easings that exist), src/core/timeline.js (validateFilm: allowed prop anim keys are only t, do, dur, n, to, at, from, area, radius, target, path, on, arc, centre, count, height, period, pos, spin, item; prop opts go in the prop's own fields as other sets do), src/main.js (how props, anims, anchors and the "ride" actor key are resolved: a rider's seat is read with updateWorldMatrix(true, true)), films/uns-c2/film.json (a working test film for a set).
</read_first>

<spec>
1. Everything in DESIGN.md section 3 in a new file src/sets/jungle.js exporting buildJungle, set name "jungle". Do NOT edit src/sets/index.js: I register it myself. Zones, anchors, props and anims with exactly the given names.
2. sky zone: the falling seat row is the hook's first frame. The seat row stays near the zone origin (so a camera can hold it in MS) while the world moves past it: clouds stream upward, rain streaks, the canopy far below slowly grows closer during `fall`, lightning lights the clouds now and then (pure function of time). A rider on seat1 must read clearly with fill light; the seat row tumbles only a few degrees (wobble, slow roll up to 20 degrees) so the face stays readable.
3. Airliner (stormair): reads instantly as a 1960s four-engine turboprop airliner from a WS: long round fuselage with a row of windows, low straight wings with four engines and spinning propellers, a tall fin; white with a single colour cheat line, no airline name or logo. strike and breakup are toy-like: no people shown, no gore.
4. Rainforest look: chunky glossy trees with buttress roots and round leaf clusters, layered depth (foreground ferns, mid trees, far misty walls), hanging vines, light shafts; at least 10 distinct objects from each zone's WS; no edge or void from any zone's WS at 28 mm in any direction.
5. Water: stream and river water surfaces cut actors (knee-to-thigh at stream.wade, waist at river.swim) the way liner.js water does; brown-green glossy water with moving foam lines, pure function of time.
6. Ride seats: seatrow (seat1-3), wreckseat (floor.seat can be an anchor instead, document which), canoe (c1-c3). Document seat names.
7. All anims pure functions of tRel or frame; later anims by t win; hidden hides for the whole shot. Keep every zone inside its own 30 m radius.
8. Test film films/fell-c2/film.json (slug "fell-c2", 1080 x 1920, 30 fps, 16 s, "look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }, placeholder actors from any existing cast, register nothing): 8 shots of 2 s: sky MS of an actor riding seatrow seat1 with fall; station WS; cabin MS two seated actors with flash and shake; stormair WS airliner fly then strike at 0.6 s and breakup at 1.2 s; floor WS with wreckseat and candy; stream WS an actor wading at stream.wade; river WS an actor at river.swim and the canoe arriving; hut WS at dusk with fuelcan.
9. test/fell-c2/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/jungle.js, films/fell-c2/film.json, test/fell-c2/PLAN.md. Another worker is writing src/characters/* now: do not touch them. Do not change any other set, src/sets/index.js, presets, or how any existing film looks. Deterministic: no Math.random, no Date. Every easing you call must exist in src/core/time.js. DO NOT run any command.
</constraints>

<self_check>
1. Every zone origin and anchor with its [x,y,z]; every prop and anim with file:line; ride seat names.
2. Object counts from each zone's WS.
3. What fills the frame from each zone's WS at 28 mm in every direction.
4. The fell-c2 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 90, 150, 210, 270, 330, 390, 450.
</output_contract>
```
