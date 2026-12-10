# JOB C1: the "manhattan" set: Citicorp Center 1978 and its props (high)

```
<role>
You are the environment artist and prop maker of this engine (you built src/sets/paris.js, thames.js, eddystone.js). Build a glossy toy-diorama 1978 Midtown Manhattan for a 48 s reel: "A student's question saved a New York skyscraper." I will write the film.json myself from your anchors, props and anims, so names and anim keys must be exactly as listed here.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7).
2. D:\Projects\AGY\productions\citicorp\narration.txt : the story.
3. src/sets/paris.js : the most recent set; copy its structure exactly (builder signature, setOpts, anchors, props with userData.applyAnim(list,tRel,fps), update(tSec,frame), dispose, ctx.lightPreset use). Also src/sets/index.js, src/core/timeline.js (allowed prop anim keys: t, do, dur, n, to, at, from, area, radius, target, path, on, arc, centre, count, height, period, pos, spin, item), src/core/time.js (easings), src/materials/gloss.js, src/fx/emitter.js, src/light/presets.js.
</read_first>

<spec>
1. src/sets/manhattan.js exporting buildManhattan, set name "manhattan". Do NOT edit src/sets/index.js: I register it myself. setOpts { time: 'day' | 'night' | 'storm' } ('night': lit windows, street lamps, dark blue sky; 'storm': grey sky, rain streaks, wind-bent trees, choppy grey look).
2. World layout (metres, y up): Citicorp Center at the origin, 40 m tall in toy scale: a square silver-white aluminium tower with horizontal ribbon windows, raised on four massive square stilts (about 9 m tall) placed at the MIDDLE of each side (not the corners), with the corners cantilevered over empty space; a 45-degree slanted roof at the top facing south; under the tower a small white church (St Peter's) in the corner gap and a sunken plaza. Lexington Avenue along x with yellow taxis and 1970s cars, sidewalks, a subway entrance, a newsstand, fire hydrants, street lamps; a ring of brown/grey Midtown towers and brownstones from radius 35 outward so every camera direction has a city behind; the Chrysler Building visible far away.
   Interior zones far from the city: office [200,0,0] the engineer's 1970s office (desk, phone with a cord, drafting table, lamp, blueprints, window to a night city); joint [-200,0,0] a big close-up of one diagonal steel chevron joint inside the tower (two I-beams meeting at a gusset plate with a row of bolts), with work lights.
3. Anchors (exact names): street [0,0,-14] (sidewalk facing the tower), plaza [4,0,-4] (under the tower beside a stilt), roof [0,40,0] (on the slanted roof), office (engineer's chair), desk (in front of the desk, standing), joint (standing beside the joint, facing it), mayor [-6,0,-18] (by a city car at the kerb).
4. Props and anims (exact names; all pure functions of tRel):
   - tower: always visible; sway {t,dur,n} the tower leans gently side to side n times (max 1.5 deg, pivot at the base) ; xray {t} shows the hidden steel skeleton: the outer skin goes 80 % transparent and a bronze-red frame of eight-storey diagonal chevrons appears on each face; hidden when not used.
   - wind: on {t}, off {t}: big translucent arrow ribbons hitting the tower diagonally from a corner (the "quartering wind"), streaks flowing past.
   - bolts: show {t}; snap {t,dur} at the joint zone: bolts pop out one by one with sparks and the gusset plate slides (stop before anything falls apart); reset is not needed.
   - weld {t,dur}: at the joint zone a thick steel plate slides over the joint and a welding torch flame with bright sparks runs along its edges, leaving a glowing seam that cools from orange to grey.
   - nightwork: on {t}: a few lit floors of the tower glow with welding flicker behind the windows at night (the repairs after hours).
   - hurricane: on {t}, off {t}: a big swirling cloud spiral seen from above far offshore (a separate zone 'sea' at [0,0,400] with a toy coastline and the spiral) and an arrow toward the city; turn {t,dur}: the spiral swings away out to sea.
   - evac: show {t}: red cordon lines and police barriers around the ten blocks around the tower, flashing police lights (no text).
   - damper: show {t}: a cutaway at the top of the tower revealing a giant concrete block on rails (tuned mass damper) sliding opposite to the sway.
   - phone: ring {t}: the office desk phone shakes with small ring arcs.
   - newspaper: show {t}: a stack of newspapers on the newsstand with blank headlines (cards carry text), flutter.
5. Density: from the street anchor looking up at the tower, and from the office, at least 12 distinct objects; no empty void in any direction. Glossy, saturated. Faces at anchors must be readable.
6. Test film films/manhattan-test/film.json (slug "manhattan-test", 1080x1920, 30 fps, 10 s, look like films/eiffel/film.json, existing preset lights only, cast from films/eiffel/film.json's gus): shot 1 (0-2 s) street looking up, tower sway; shot 2 (2-4 s) xray + wind on; shot 3 (4-6 s) joint zone, bolts snap at 4.3; shot 4 (6-8 s) night, nightwork on, then weld at the joint is not needed here; shot 5 (8-10 s) sea zone, hurricane on then turn at 8.6.
7. test/manhattan-test/PLAN.md: framing table per _COMMON section 7 rule 2.
8. Use plain Meshes, not InstancedMesh. Never chain .position/.rotation/.scale on the return value of Object3D.add (it returns the parent, not the child).
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/manhattan.js, films/manhattan-test/film.json, test/manhattan-test/PLAN.md. Another worker is writing src/sets/pisa.js now: do not touch it. Do not change any other file. Deterministic: no Math.random, no Date. DO NOT run any command.
</constraints>

<self_check>
1. Every anchor with its [x,y,z]; every prop and anim with file:line and the keys it reads.
2. Tower dimensions: stilt height, stilt positions, roof height.
3. Object counts from the street and office cameras.
4. The manhattan-test framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 90, 150, 210, 270.
</output_contract>
```
