# JOB B: film assembly part 2 (shots 16 to 30) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json shots for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including the framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, ending, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\arch\SHOTLIST.md : the 30 timed shots. You build rows 16 to 30. Anim times in it are FILM seconds: convert to shot-relative.
4. D:\Projects\AGY\stickman-engine\films\arch\NAMES.md : every name you may use. Use nothing that is not on it. sfx names only from its sfx section.
5. D:\Projects\AGY\stickman-engine\films\arch\words.json : the real word timings.
6. D:\Projects\AGY\productions\arch\DESIGN.md : the cast (section 2) and the set (section 3).
7. Working examples: D:\Projects\AGY\stickman-engine\films\arch-c2n\film.json (the bridges set, its anchors, props and anims, cameras that work), films\arch-c1\film.json (the cast), films\balloon\film.json (a finished film in this look).
</read_first>

<context>
A 55.6-second engineering parable in the engine's glossy explainer look (look and cards are film-level; the other worker writes them). Another worker writes the header, the cards and shots 1 to 15 at the same time. Cast ids: marcus, gaius, emperor, messenger.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\arch\shots_b.json: a JSON array of shot objects (same shape as film.json "shots") for rows 16 to 30 only, ids "s16" to "s30".
2. Timing: the t0 values in SHOTLIST.md; shot 16 t0 = 28.55 exactly. Each t1 = the next shot's t0. Shot 30's t1 = 55.6.
3. Each row per the shot list: set "bridges", light per SHOTLIST.md, camera with "focus" when the background should blur.
   - Slab state carries across shots: every shot on the slab bridge from 16 on repeats the earlier anims needed so the state at its frame 0 matches the end of the previous slab shot (anims are pure functions of shot-relative time: use negative t for things that already happened, e.g. slab load and forces in 16 and 19; slab break and cart fall at negative t in every later valley shot that shows the slab bridge, so it stays broken in the river).
   - The cart state carries the same way on the arch (parked at 0.5 after shot 24 until shot 28 rolls it on).
4. Word-timed actions per SHOTLIST.md (2 to 4 frames before the word).
5. The ending (shot 30) ends on the whole aqueduct in warm light with the counter card done; no loop.
6. Learned from the last films, do these: never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band); a character in a WS is at least 90 px of head diameter, or the shot is about the set and no face needs to read; continuous joins copy the previous shot's rendered final camera state including drift; something moves in every frame (drift on every camera); faces change at least 3 times per second on characters in MS or closer; each action lands 2 to 4 frames before its word; actors face +z, so the camera sits on the +z side of anyone whose face must read; the cards (SHOTLIST.md "Cards") sit at the top of the frame (y 0.10 to 0.30), so keep faces and the subject below y 0.32 of the frame while a card shows.
7. Framing table in D:\Projects\AGY\stickman-engine\test\arch\PLAN_B.md (same columns as PLAN_A: subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px, line-of-sight check, card-overlap check).
8. sfx: at most 8 hits per 10 s.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/arch/shots_b.json and test/arch/PLAN_B.md. DO NOT edit film.json, any source file or words.json. DO NOT run any command.
</constraints>

<self_check>
1. 15 shots, contiguous from 28.55, ending 55.6.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face in the caption band.
4. Each word-timed action's frame against its word's onset frame; the slab and cart state at each shot's frame 0.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: each word-timed action's frame and the last frame.
</output_contract>
```
