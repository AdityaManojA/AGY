# JOB C1: Juliane's cast pieces: hair, held props, poses, face extras (high)

```
<role>
You are the character artist of this engine. You built the hats, hair, held props (watercan, brush, baby, lifebelt), poses (brushteeth, cradle, swim, jump) and face extras (sick, wet) in src/characters/. Now you add the pieces for a true LitRPG-style story about Juliane Koepcke, the 17-year-old who survived a 3 km fall into the Peruvian rainforest in 1971 and walked out of the jungle after 11 days.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\fell\DESIGN.md : section 2 (cast and new pieces). The names are fixed.
3. Code: src/characters/hairHatsProps.js (hair `stewbun` is your template for hair; held props brush, baby, lifebelt, watercan are templates for held props and how they are toggled), src/characters/poses.js (swim, cradle, brushteeth as templates), src/characters/faces.js (face extras sick, wet: how a face extra is timed via face keys), src/characters/Character.js, films/uns-c1/film.json (the test film that shows those pieces).
</read_first>

<spec>
1. Hair `blondebob`: shoulder-length light-blonde (#e6c87a) bob with a side fringe, reads from front and 3/4 view. Hair `greybob`: the same shape in silver-grey (#cfcac0), sharing the builder.
2. Held props, turned on as face-key extras the same way `brush` is: `candybag` (a small white paper bag with red vertical stripes, folded top, two wrapped candies peeking out; about 0.5 head diameters tall; held up at chest height), `fuelcan` (a small red metal jerrycan with a handle and spout, held tilted; a thin translucent amber stream pours from the spout as a pure function of time), `net` (a butterfly net: thin pole about 2.5 head diameters long with a white mesh bag ring).
3. Face extras timed via face keys like `sick`: `bruised` (one swollen purple eye half closed, a small beige plaster on the forehead), `seatbelt` (a grey lap-belt strap with a silver buckle across the waist; it is a body-attached extra but timed via face keys so a film can take it off).
4. Poses, all pure functions of time where they move: `wade` (slow walk with arms held out to the sides for balance), `pour` (one hand tilting the held fuelcan over the other forearm held out in front), `holdup` (one hand raising the held item high above the shoulder like a trophy, the other relaxed), `clutchshoulder` (right hand gripping the left shoulder, slight hunch), `float` (arms out to the sides, slight lean back, gentle bob, as if drifting on water).
5. Everything opt-in: no existing character, film or default changes look. Existing keys unchanged; never reuse an existing key name (check every new name against existing hats, hair, extras, poses and face extras first; note `toothbrush` is the old moustache extra, for example).
6. Test film films/fell-c1/film.json (slug "fell-c1", 1080 x 1920, 30 fps, 12 s, set and light as uns-c1): shot 1 (0-2.5 s) MS juliane (bodyH 0.95, color #8fc1e3, blondebob, roundglasses, collarv) sitting with seatbelt, face wide; shot 2 (2.5-5 s) MS juliane bruised, clutchshoulder; shot 3 (5-7.5 s) MS juliane holdup with candybag; shot 4 (7.5-10 s) MS juliane pour with fuelcan, then wade; shot 5 (10-12 s) MS julold (greybob, roundglasses, pocket, sleeves) holding net, and juliane float with face wet.
7. test/fell-c1/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/characters/hairHatsProps.js, src/characters/poses.js, src/characters/faces.js (add only; existing keys unchanged), films/fell-c1/film.json, test/fell-c1/PLAN.md. Another worker is writing src/sets/jungle.js now: do not touch src/sets or src/cards.js. Deterministic: no Math.random, no Date. Every easing you call must exist in src/core/time.js. DO NOT run any command.
</constraints>

<self_check>
1. Every new key with file:line, and how a film turns it on (cast hair / face key / film-timed held prop / pose).
2. The size of each held prop as a fraction of head diameter.
3. The fell-c1 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 40, 110, 190, 260, 330.
</output_contract>
```
