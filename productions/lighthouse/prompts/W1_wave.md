# JOB W1: a proper storm wave for the eddystone set (high)

```
<role>
You are the environment artist and prop maker of this engine (you built src/sets/bridges.js, gameshow.js and shenandoah.js). A new set, src/sets/eddystone.js, has two lighthouses on sea rocks and a storm. Its `wave` prop works but looks like a blocky extruded slab. Make it a convincing toy-diorama breaking wave.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\lighthouse\SCRIPT.md : the story.
3. src/sets/eddystone.js : the whole set; the wave block is the section "the storm wave" (waveShape, waveGeo, wave, waveSpray, wave.userData.applyAnim). Also the spray() helper and stoneR().
4. films/lighthouse/film.json : shots s14 (22.2-25.0), s15 (25.0-28.6) and s20 (35.8-38.8) use the wave; their cameras are the views that matter.
5. src/materials/gloss.js, src/core/time.js (the easings that exist).
</read_first>

<spec>
1. Rewrite only the wave block in src/sets/eddystone.js. Keep the prop id `wave` and its anim exactly: `hit { t, at: 'wood' | 'stone', dur, height }` (the wave travels along +x and reaches the tower at t; height is its scale, default 2.4), plus `hidden {}`. Every existing call in films/lighthouse/film.json must keep working unchanged.
2. Look: a smooth curling breaker about 5-6 m tall at default height, length along z about 6 m. Rounded body (enough segments, no faceted slab look), glossy deep teal to turquoise water darkening toward the base, a thick white foam crest rolling forward over the face, foam streaks down the face. The two ends along z must fade or break into foam, never a flat cut end cap. From the s14, s15 and s20 cameras (which look mostly along -z from the +z side) the curl silhouette must read as a wave at a glance.
3. Motion: pure function of shot-relative time. While travelling, the body swells and the lip curls forward; the crest has a gentle forward roll. At impact (t) it collapses into spray over about 0.35 s. For at 'wood', a white spray burst high on the tower (keep using spray()); for at 'stone', the existing stonetower `spray` anim does the climbing spray, so the wave only collapses.
4. It must not hide the tower at the moment of impact in s14 and s20: the crest may overlap the tower base but the upper tower and lantern stay visible.
5. Deterministic: no Math.random, no Date. All anims pure functions of tRel.
6. Test film films/lh-wave/film.json (slug "lh-wave", 1080 x 1920, 30 fps, 6 s, "look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }, set eddystone with setOpts { "mode": "storm" }, light "storm", no actors, cast {}): shot 1 (0-2 s) copies s14's camera with wave hit at wood t 1.2 dur 1.4 and woodtower lit + sway; shot 2 (2-4 s) copies s15's camera, wave hit at wood t 1.2 dur 1.3; shot 3 (4-6 s) copies s20's camera with stonetower lit and spray at 1.2, wave hit at stone t 1.2 dur 1.3. Copy each camera object verbatim from films/lighthouse/film.json.
7. test/lh-wave/PLAN.md: framing table per _COMMON section 7 rule 2 (what is in frame at frames 20, 33, 80, 93, 140, 153).
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/eddystone.js (the wave block only; do not change any other prop, anchor or name), films/lh-wave/film.json, test/lh-wave/PLAN.md. Do not touch any other set, film or engine file. Every easing you call must exist in src/core/time.js. DO NOT run any command.
</constraints>

<self_check>
1. The wave block's line range in src/sets/eddystone.js and the anim keys it reads.
2. How the ends avoid a flat cap, and how the body avoids faceting (segment counts).
3. Wave top height and x range at impact for at 'wood' and at 'stone', versus the tower heights (wood 8.4 m, stone 7.6 m) and lantern position.
4. The lh-wave framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 20, 33, 80, 93, 140, 153.
</output_contract>
```
