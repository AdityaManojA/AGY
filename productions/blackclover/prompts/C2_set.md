# JOB C2: the clover set (battle, Hage church, grimoire tower, ruins, exam arena, Black Bulls hideout, ritual, skull top) (high)

```
<role>
You are the environment artist and prop maker of this engine. You built src/sets/jungle.js, liner.js and shenandoah.js (glossy toy-diorama sets with zones, props, anims and ride seats); now you build the world of a LitRPG-style fan short about Asta from Black Clover, drawn entirely in our own style but recognisable to fans (Hage church under the giant demon skull with the Wizard King statue, the grimoire tower, the exam arena, the Black Bulls hideout).
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set interfaces, determinism rules.
3. D:\Projects\AGY\productions\blackclover\DESIGN.md : sections 1 and 3. Your specification; zone, anchor, prop and anim names are fixed.
4. D:\Projects\AGY\productions\blackclover\SCRIPT.md : the beats each zone must serve. RESEARCH.md section 3C describes the places.
5. Code: src/sets/jungle.js (your last set: zones, props, anims, sky domes; note canvasTex takes a track function OR the disposables array), src/sets/liner.js, src/sets/greece.js and src/sets/paris.js (stone buildings), src/fx/emitter.js, src/fx/particles.js, src/materials/gloss.js, src/light/presets.js (existing presets only), src/core/time.js (the easings that exist), src/core/timeline.js (validateFilm: allowed prop anim keys are only t, do, dur, n, to, at, from, area, radius, target, path, on, arc, centre, count, height, period, pos, spin, item; prop opts go in the prop's own fields as other sets do), src/main.js (how props, anims and anchors are resolved), films/fell-c2/film.json (a working test film for a set).
</read_first>

<spec>
1. Everything in DESIGN.md section 3 in a new file src/sets/clover.js exporting buildClover, set name "clover". Do NOT edit src/sets/index.js: I register it myself. Zones, anchors, props and anims with exactly the given names.
2. The demon skull at Hage is the signature landmark: colossal, bleached white, horned, half buried in the hill behind the church, with the small robed statue on top; it must read in the church WS. The skulltop zone shows the same statue large.
3. Anti-magic look: black shapes with a crimson rim (emissive edge) and black-red wisps; the slash crescent is the hook's key image. Magic chains glow purple; grimoires glow gold.
4. Water is not needed. Do not make flat floors read as roads: no long straight light stripes on the ground.
5. At least 10 distinct objects from each zone's WS; no edge or void from any zone's WS at 28 mm in any direction. Dark zones (battle, ruins, hideout, ritual) still give faces a fill light.
6. All anims pure functions of tRel or frame; later anims by t win; hidden hides for the whole shot. Keep every zone inside its own 30 m radius.
7. Test film films/bc-c2/film.json (slug "bc-c2", 1080 x 1920, 30 fps, 16 s, "look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }, placeholder actors from any existing cast, register nothing): 8 shots of 2 s: battle MS an actor at battle.hero with slash at 0.6 s and freeze at 1.2 s; church WS with the skull, statue, babybasket and an actor at church.door; tower WS with grimoires descend and actors at tower.a to tower.d; ruins WS night with chains bind from ruins.thief to ruins.yuno then fivebook drop and open near ruins.asta; arena WS with broomprop wobble and drop and actors on the balcony; hideout WS; ritual WS with glow and actors at ritual.asta and ritual.liebe; skulltop WS at sunrise with the statue.
8. test/bc-c2/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool or run a shell command (they are denied and end your run with nothing written).
DO write only src/sets/clover.js, films/bc-c2/film.json, test/bc-c2/PLAN.md. Another worker is writing src/characters/* now: do not touch them. Do not change any other set, src/sets/index.js, presets, or how any existing film looks. Deterministic: no Math.random, no Date. Every easing you call must exist in src/core/time.js.
</constraints>

<self_check>
1. Every zone origin and anchor with its [x,y,z]; every prop and anim with file:line.
2. Object counts from each zone's WS.
3. What fills the frame from each zone's WS at 28 mm in every direction.
4. The bc-c2 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 90, 150, 210, 270, 330, 390, 450.
</output_contract>
```
