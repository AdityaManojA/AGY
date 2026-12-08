# JOB C2: Versailles field additions: royal stand, fuel and smoke, animal anims, seats, meadow, aerial (high)

```
<role>
You are the environment artist and prop maker of this engine. You built src/sets/balloon.js (the glossy 1783 balloon field); now you extend it for the full film.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set interfaces, determinism rules.
3. D:\Projects\AGY\productions\balloon\DESIGN.md : sections 1 and 3 "C2". Your specification; the names are fixed.
4. D:\Projects\AGY\productions\balloon\SHOTLIST.md : every shot. Each must be buildable with your anchors, props and anims.
5. Code: src/sets/balloon.js (yours, extend it; keep every existing anchor, prop and anim working the same), src/sets/greece.js (zones far apart), src/sets/crowd.js, src/fx/emitter.js, src/materials/gloss.js, src/main.js (how "ride" finds seat.<name> in a prop), films/balloon-test/film.json.
6. Image for the look: C:\Users\adity\AppData\Local\Temp\claude\s\837033156782\scratchpad\rv_DgccSp4tTVE\f_14.png (density) and D:\Projects\AGY\stickman-engine\out\balloon-test\sheet.png (your current set rendered).
</read_first>

<spec>
1. Everything in DESIGN.md C2, in src/sets/balloon.js: royal stand with anchors, fuel (feed) and smoke (billow) props, sheep kick, rooster ouch, hidden on the three basket animals, seat.a and seat.b in the basket, the meadow zone with the landed balloon and gsheep (graze), gduck (happy), grooster (hurt), and aerial readiness up to 60 m.
2. Dense like the reference: the meadow MS background shows at least 12 distinct objects; the royal stand reads as royal (gold, blue, canopy) in a MS.
3. All anims pure functions of tRel or frame; later anims by t win; `hidden` hides for the whole shot.
4. Test film films/bal-c2/film.json (slug "bal-c2", 1080 x 1920, 30 fps, 10 s, light "golden-hour", "look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }): shot 1 (0-2 s) MS royal stand, two placeholder actors (any existing cast, e.g. a "body" stickman) seated at royal.king and royal.queen with pose sit; shot 2 (2-4 s) CU brazier, fuel feed straw 2.3, wool 2.9, shoes 3.4; smoke billow 2.2 dur 1.8; shot 3 (4-5.5 s) MCU basket, sheep kick 4.5, rooster ouch 4.56; shot 4 (5.5-7 s) MS basket in the air (rise t 0 dur 1.5 height 6) with two stickmen riding seats a and b, animals hidden; shot 5 (7-8.5 s) meadow MS gsheep graze, gduck happy 7.4, grooster hurt; shot 6 (8.5-10 s) aerial WS 28 mm from 45 m up looking down at the field, balloon risen 30 m.
5. test/bal-c2/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/balloon.js, films/bal-c2/film.json, test/bal-c2/PLAN.md. Another worker is writing src/characters/* now: do not touch it. Do not change how any existing film looks: films/balloon-test must render the same except for new opt-in pieces. Deterministic: no Math.random, no Date. DO NOT run any command.
</constraints>

<self_check>
1. Every new anchor with its [x,y,z]; every new prop and anim with file:line.
2. Object counts in the meadow MS and the royal stand MS.
3. The aerial check: what fills the frame from 45 m up in every direction the shot list uses.
4. The bal-c2 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 90, 140, 190, 230, 280.
</output_contract>
```
