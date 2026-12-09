# JOB P1: the "paris" set: Eiffel Tower, 1887-1914 Paris, and its props (high)

```
<role>
You are the environment artist and prop maker of this engine (you built src/sets/bridges.js, gameshow.js, shenandoah.js). Build a glossy toy-diorama Paris for a 51 s reel: "The Eiffel Tower was meant to be torn down in 1909. An antenna saved it." I will write the film.json myself from your anchors, props and anims, so names and anim keys must be exactly as listed here.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7).
2. D:\Projects\AGY\productions\eiffel\narration.txt : the story.
3. src/sets/eddystone.js : the most recent set; copy its structure exactly (builder signature, setOpts, anchors, props with userData.applyAnim(list,tRel,fps), update(tSec,frame), dispose, ctx.lightPreset use). Also src/sets/index.js, src/core/timeline.js (allowed prop anim keys: t, do, dur, n, to, at, from, area, radius, target, path, on, arc, centre, count, height, period, pos, spin, item), src/core/time.js (easings), src/materials/gloss.js, src/fx/emitter.js, src/light/presets.js.
</read_first>

<spec>
1. src/sets/paris.js exporting buildParis, set name "paris". Do NOT edit src/sets/index.js: I register it myself. setOpts { era: '1889' | 'today' } ('today' adds modern touches: trees grown, tourists' umbrellas, no scaffolding).
2. World layout (metres, y up): the Eiffel Tower at the origin, 30 m tall in toy scale: four curved lattice legs on stone piers, the first-floor platform with a restaurant (warm windows) at y 7, second platform at y 15, the tapering top with a small lantern and flagpole at y 30. The lattice must read as lattice (crossed girders, not solid), in the classic bronze-brown paint. The Seine runs along x at z = +14 with a stone bridge (Pont d'Iena) at x 0; Champ de Mars lawn and paths toward -z; a ring of Haussmann buildings (cream stone, grey mansard roofs, chimneys, balconies) from radius 40 outward so every camera direction has a city behind. A cafe terrace with tables near [12,0,-10]. A newspaper kiosk near [-10,0,-12]. Sky backdrop, distant hills, Sacre-Coeur on a hill far away to the north.
3. Anchors (exact names): tower.base [0,0,0], tower.first (on the restaurant floor, by the railing), tower.top (beside the lantern), lawn (on the Champ de Mars facing the tower, ~[0,0,-18]), cafe (a chair at the terrace), kiosk (in front of the kiosk), bridge (middle of the bridge), office (inside a small army radio hut at the foot of the south pillar, interior visible through an open side), study (inside an office interior zone far away at [200,0,0]: a desk with a lamp, papers, a wall calendar, a window showing the tower).
4. Props and anims (exact names; all pure functions of tRel):
   - tower: build {t,dur,from,to} grows the tower from the ground in segments (from/to as height fraction 0..1, scaffolding cranes visible while building); hidden.
   - antenna: show {t} wires strung from the top down to the radio hut, with a pulsing glow; pulse {t} radio rings radiating from the top across the sky (expanding translucent torus rings, 3 waves, ~2.5 s).
   - weather: show {t} anemometer cups spinning and a little instrument box at the top.
   - drop: fall {t,dur} a small object (ball) dropped from the second platform falling with a dotted trail.
   - letter: show {t} a giant newspaper page standing on the lawn (headline area left blank: the film's cards carry text), flutter.
   - permit: show {t} a big parchment document on an easel by the tower; stamp {t} a red stamp hits it with a small bounce; burn is NOT needed.
   - scrap: show {t} a ghost/X-ray version of the tower with red "cut" lines at the legs and a scrap-metal pile beside it (the threat).
   - crane: on {t} two demolition cranes approaching the tower from -x.
   - war: on {t} a darker mood: searchlight beams sweeping the sky from near the tower, distant flashes on the horizon.
   - message: send {t,from,to} a glowing paper envelope flying in an arc from 'from' to 'to' (anchor names or [x,y,z]).
   - fireworks: on {t} a few gentle bursts over the tower (for the ending).
5. Density: from a wide camera on the lawn looking at the tower, and from the cafe, at least 12 distinct objects; no empty void in any direction (buildings ring, sky, hills). Glossy, saturated, warm. Faces of actors standing at anchors must be readable (no dark shadows on them from the tower).
6. Test film films/paris-test/film.json (slug "paris-test", 1080x1920, 30 fps, 10 s, look like films/lighthouse/film.json, existing preset lights only, cast from films/lighthouse/film.json's tom): shot 1 (0-2 s) wide from lawn, tower build 0..1 over 1.6 s; shot 2 (2-4 s) letter show + tom at kiosk; shot 3 (4-6 s) up at the top, weather show, drop fall at 4.6; shot 4 (6-8 s) antenna show at 6.2 then pulse at 6.8, wide; shot 5 (8-10 s) war on, message send from tower.top to office at 8.5.
7. test/paris-test/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/paris.js, films/paris-test/film.json, test/paris-test/PLAN.md. Another worker is writing src/sets/thames.js now: do not touch it. Do not change any other file. Deterministic: no Math.random, no Date. DO NOT run any command.
</constraints>

<self_check>
1. Every anchor with its [x,y,z]; every prop and anim with file:line and the keys it reads.
2. Tower heights of each platform and the top.
3. Object counts from the lawn and cafe cameras.
4. The paris-test framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 90, 150, 210, 270.
</output_contract>
```
