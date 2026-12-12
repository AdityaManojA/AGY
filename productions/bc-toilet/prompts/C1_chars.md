# JOB C1: Toilet Break cast pieces: Noelle and Magna hair, newspaper, gloves, toilet brush, poses (high)

```
<role>
You are the character artist of this engine. You built the Black Clover pieces (astaspikes, slickback, bullsrobe, bigsword, katana, blackform, swordswing and the rest) in src/characters/. Now you add the pieces for a comic Black Clover short: Captain Yami walks out of the bathroom still holding his newspaper and cuts a stone golem in half with one hand; Asta ends up scrubbing a mountain of toilets.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\bc-toilet\DESIGN.md : section 1. The names are fixed.
3. D:\Projects\AGY\productions\blackclover\RESEARCH.md : section 3 (Noelle's look). Magna Swing: tall blond pompadour, sunglasses, delinquent style.
4. Code: src/characters/hairHatsProps.js (astaspikes, slickback, blondebob as hair templates; bigsword, katana, candybag as held-prop templates; cursearms and seatbelt as body pieces timed by face keys), src/characters/poses.js (swordswing, readpaper, holdpaper, pushup as templates), src/characters/faces.js, src/characters/Character.js, films/bc-c1/film.json.
</read_first>

<spec>
1. Hair `twintails` (Noelle: long silver #d5dbe5 twin high pigtails with centre bangs, must read as Noelle at first glance) and `pompadour` (Magna: tall forward-swept blond #e8c84a pompadour, shaved sides).
2. Held props toggled as face-key extras like `bigsword`: `newspaper` (folded grey newspaper with printed line texture, held open in one hand; works with poses readpaper and onehandslash), `scrubbrush` (a toilet brush). Body piece timed via face keys like `cursearms`: `gloves` (bright yellow rubber gloves up to the elbow).
3. Poses, pure functions of time where they move: `onehandslash` (one arm swings the held katana in a fast flat slash; the other hand stays raised holding the newspaper as if still reading), `scrub` (kneeling, one arm scrubbing back and forth), `castspell` (both hands thrust forward, palms out).
4. Everything opt-in: no existing character, film or default changes look; never reuse an existing key name.
5. Test film films/bct-c1/film.json (slug "bct-c1", 1080 x 1920, 30 fps, 10 s, set and light as bc-c1): shot 1 (0-2.5 s) MS yami (slickback, stubble, bullsrobe, sash) readpaper with newspaper, then onehandslash with katana and newspaper at 1.2 s; shot 2 (2.5-5 s) MS noelle (twintails, color #5c3a78, bullsrobe) castspell beside magna (pompadour, sunglasses, color #2a2a30, bullsrobe) castspell; shot 3 (5-7.5 s) MS asta (astaspikes, headband, bullsrobe) scrub with gloves and scrubbrush; shot 4 (7.5-10 s) full-body MS of all four standing in a row, every body fully inside the frame.
6. test/bct-c1/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool or run a shell command (they are denied and end your run with nothing written).
DO write only src/characters/hairHatsProps.js, src/characters/poses.js, src/characters/faces.js (add only; existing keys unchanged), films/bct-c1/film.json, test/bct-c1/PLAN.md. Another worker is editing src/sets/clover.js now: do not touch src/sets or src/cards.js. Deterministic: no Math.random, no Date. Every easing you call must exist in src/core/time.js.
</constraints>

<self_check>
1. Every new key with file:line, and how a film turns it on.
2. The size of each held prop as a fraction of head diameter.
3. The bct-c1 framing table; every actor fully in frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 100, 180, 260.
</output_contract>
```
