# JOB C2: three new zones in the clover set: hideout corridor with the bathroom door, the hideout yard with a golem and a hill, the toilet room (high)

```
<role>
You are the environment artist and prop maker of this engine. You built src/sets/clover.js (Black Clover world: battle, church, tower, ruins, arena, hideout, ritual, skulltop). Now you add three zones for a comic short: Yami's sacred bathroom, a stone golem that Yami cuts in half along with the hill behind it, and a mountain of toilets.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set interfaces, determinism rules.
3. D:\Projects\AGY\productions\bc-toilet\DESIGN.md : section 2. Your specification; zone, anchor, prop and anim names are fixed. Also read its FRAMING RULE.
4. D:\Projects\AGY\productions\bc-toilet\SHOTLIST.md : the beats each zone must serve.
5. Code: src/sets/clover.js (your file: zone helpers, hideout zone style, slash/flash/wisps globals, anims, how anchors and props are registered; note Mesh.position is read-only, so never Object.assign a position onto a mesh), src/sets/jungle.js, src/fx/emitter.js, src/materials/gloss.js, src/light/presets.js, src/core/time.js, src/core/timeline.js (allowed prop anim keys: t, do, dur, n, to, at, from, area, radius, target, path, on, arc, centre, count, height, period, pos, spin, item), src/main.js, films/bc-c2/film.json.
</read_first>

<spec>
1. Add zones `corridor` [640,0,0], `yard` [720,0,0], `toiletroom` [800,0,0] to src/sets/clover.js with exactly the names in DESIGN.md section 2, plus the global anim `rift`. Existing zones, anchors and props must not change.
2. Anchors are standing spots in open floor: never inside a door, wall or prop. `corridor.door` stands in front of the door slab (at least 0.35 m in front of its front face) so a standing actor is never buried in it; after `blast` it is the open doorway.
3. The golem is the comic villain: big, chunky, readable at 28 mm from yard.yami's shot. `split` is a clean diagonal cut (the same cut line the rift draws), halves slide apart and tip, dust puffs; `hill split` is the same gag on the hill behind. All pure functions of tRel.
4. The toilet mountain reads instantly as a heap of about 40 white toilets.
5. At least 10 distinct objects from each zone's WS; no edge or void from any zone's WS at 28 mm in any direction; dark interiors still give faces fill light. No long straight light stripes on floors.
6. Test film films/bct-c2/film.json (slug "bct-c2", 1080 x 1920, 30 fps, 12 s, look as bc-c2, placeholder actors, register nothing): 6 shots of 2 s: corridor WS with five actors at corridor.q1-q5 and a rift at 0.5 s; corridor MS bathdoor blast at 0.4 s with an actor at corridor.door; corridor wreck; yard WS with golem walk then punch, actors at yard.asta/noelle/magna, all fully in frame; yard WS rift at 0.3 s then golem split at 0.6 s and hill split at 1.2 s; toiletroom WS with an actor at toiletroom.scrub and one at toiletroom.door.
7. test/bct-c2/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool or run a shell command (they are denied and end your run with nothing written).
DO write only src/sets/clover.js (add only), films/bct-c2/film.json, test/bct-c2/PLAN.md. Another worker is writing src/characters/* now: do not touch them. Deterministic: no Math.random, no Date. Every easing you call must exist in src/core/time.js.
</constraints>

<self_check>
1. Every new zone origin and anchor with [x,y,z]; every new prop and anim with file:line; the clearance of corridor.door from the door's front face.
2. Object counts from each new zone's WS.
3. The bct-c2 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 90, 150, 210, 270, 330.
</output_contract>
```
