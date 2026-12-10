# JOB C2: the liner set (bedroom, harbour, open sea, boat deck, night sea, rescue, cabin, stern, under, motorboat, sunset) (high)

```
<role>
You are the environment artist and prop maker of this engine. You built src/sets/shenandoah.js, eddystone.js and thames.js (glossy toy-diorama sets with zones, props and anims); now you build ocean liners and the sea for a true LitRPG-style story about Violet Jessop, the stewardess who survived the Olympic collision (1911), the Titanic (1912) and the Britannic (1916).
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set interfaces, determinism rules.
3. D:\Projects\AGY\productions\unsinkable\DESIGN.md : sections 1 and 3. Your specification; zone, anchor, prop and anim names are fixed.
4. D:\Projects\AGY\productions\unsinkable\SCRIPT.md : the beats each zone must serve.
5. Code: src/sets/eddystone.js (sea, waves, rocks, storm: your closest reference for water), src/sets/shenandoah.js (zones, global props with anims, the truck ride seat, bear anims), src/sets/thames.js, src/sets/harbour.js (quay, ships), src/fx/emitter.js (splashes, smoke, sparks), src/fx/particles.js, src/materials/gloss.js, src/light/presets.js (use existing presets only), src/core/time.js (the easings that exist), src/core/timeline.js (validateFilm: the allowed prop anim keys are only t, do, dur, n, to, at, from, area, radius, target, path, on, arc, centre, count, height, period, pos, spin, item; prop opts go in the prop's own fields as other sets do), src/main.js (how props, anims, anchors and the "ride" actor key are resolved), films/light-c2/film.json (a working test film for a set).
</read_first>

<spec>
1. Everything in DESIGN.md section 3 in a new file src/sets/liner.js exporting buildLiner, set name "liner". Do NOT edit src/sets/index.js: I register it myself. Zones, anchors, props and anims with exactly the given names. The liner's variant: pick the mechanism the engine already supports for per-prop options (document it); if none, make three props `olympic`, `titanic`, `britannic` sharing one builder, each with the sail and list anims.
2. Liners read instantly as early-1900s four-funnel ocean liners from a WS: long hull, rows of portholes, white superstructure, four tall buff funnels with black tops raked back, masts fore and aft, lifeboats along the top. The Britannic variant is a hospital ship: white hull, a green band along it, big red crosses on the side and funnels buff. The warship: low grey hull, a ram bow, two funnels, turrets.
3. Water: glossy cartoon sea with small moving waves and foam lines (pure function of time), horizon far enough that no edge shows from any zone's WS at 28 mm. Night zones: deep blue, stars, moon glow; faces must still read.
4. Riding: lifeboat (nightsea), driftboat (stern) and launch (motorboat) carry seated actors via the existing ride mechanism; document seat names. Swimming actors at stern.water, motorboat.water and under.float appear waist-deep (the water surface cuts them at the waist) or fully under water for under.float.
5. Propellers at stern: two huge three-blade bronze propellers, upper half out of the water, spinning fast with churning foam; the drifting lifeboat can be moved toward them by drift.
6. Dense like your last sets: from each zone's WS at least 10 distinct objects, no empty void.
7. All anims pure functions of tRel or frame; later anims by t win; hidden hides for the whole shot. Keep every zone inside its own 30 m radius.
8. Test film films/uns-c2/film.json (slug "uns-c2", 1080 x 1920, 30 fps, 16 s, "look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }, placeholder actors from any existing cast, register nothing): 8 shots of 2 s: bedroom WS; open sea WS with the olympic sailing and the warship meeting it (bump); open sea WS of the britannic and a mine blast; boatdeck night with boat16 lower; nightsea with lifeboat bob, an actor riding; cabin with cup grab and tilt; stern with props spin and driftboat drift; under with keel pass.
9. test/uns-c2/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/liner.js, films/uns-c2/film.json, test/uns-c2/PLAN.md. Another worker is writing src/characters/* now: do not touch them. Do not change any other set, src/sets/index.js, presets, or how any existing film looks. Deterministic: no Math.random, no Date. Every easing you call must exist in src/core/time.js. DO NOT run any command.
</constraints>

<self_check>
1. Every zone origin and anchor with its [x,y,z]; every prop and anim with file:line; ride seat names; how variants are chosen.
2. Object counts from each zone's WS.
3. What fills the frame from each zone's WS at 28 mm in every direction.
4. The uns-c2 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 90, 150, 210, 270, 330, 390, 450.
</output_contract>
```
