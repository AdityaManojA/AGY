# JOB B: film assembly part 2 (shots 13 to 25) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json shots for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including the framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, ending, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\aeschylus\SHOTLIST.md : the 25 timed shots. You build rows 13 to 25.
4. D:\Projects\AGY\stickman-engine\films\aeschylus\NAMES.md : every name you may use. Use nothing that is not on it. sfx names only from its sfx section (map the shot list's sfx words to the nearest one: flip -> paper, scratch -> slam, glint -> whoosh).
5. D:\Projects\AGY\stickman-engine\films\aeschylus\words.json : the real word timings.
6. D:\Projects\AGY\productions\aeschylus\DESIGN.md : the cast (section 2) and anims (section 3).
7. Working examples: D:\Projects\AGY\stickman-engine\films\ae-c1\film.json, ae-c2\film.json (eagle fly/grab, tortoise fall/bounce, glint), ae-c3\film.json (calendar flips, epitaph glow/fadescroll, tortoise freeze/rewind), and D:\Projects\AGY\stickman-engine\films\tp-panic\film.json (shot shapes, the loop ending in s27).
</read_first>

<context>
A 42-second comic history short, "The Tortoise From the Sky" (Sicily, 456 BC), built to go viral. Another worker writes the header and shots 1 to 12 at the same time. Cast ids: aeschylus, aeschylusscroll, seer, hoplite (every aeschylus actor gets "shiny": true and "beard" in every face key, see NAMES.md section 10).
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\aeschylus\shots_b.json: a JSON array of shot objects (same shape as film.json "shots") for rows 13 to 25 only, ids "s13" to "s25".
2. Timing: the t0 values in SHOTLIST.md; shot 13 t0 = 18.38 exactly. Each t1 = the next shot's t0. Shot 25's t1 = 41.9.
3. Each row per the shot list. Greece zones: hill and tomb (time "dusk", light "greek-dusk"); every other shot light "exterior-sunny".
   - Shots 17 to 20 are one continuous moment: aeschylusscroll seated at hill.bed in readscroll. Shot 17 is a top-down ECU of only the head dome (it must not show the face, beard or scroll until the pull back in shot 18). Glint flash at the top of his head on "Shiny." (26.52).
   - Shot 19: the tortoise frozen (freeze) a hand's width (0.15 m) above the top of his head; shot 20 rewinds it up out of frame.
   - Calendar shot 21: calendarHeader "YEAR", calendar "456 BC", flips to "300 BC", "100 BC", "AD 30".
   - Epitaph shot 23: fadescroll on "plays." and glow on "Marathon." per the shot list.
4. Word-timed actions per SHOTLIST.md (2 to 4 frames before the word).
5. The ending: shot 25 ends on exactly the frame-0 composition of shot 1: camera pos = hill.bed + [0, 5.6, 0.35] looking at hill.bed + [0, 1.15, 0], 50 mm; aeschylusscroll seated at hill.bed in readscroll; the tortoise at hill.bed + [0.12, 3.9, 0.22] on the last frame, falling (a fall anim in shot 25 that reaches that point exactly on the last frame and is moving). The camera's last-frame state (after drift) equals that camera; motion continues to the last frame (a crane that ends there).
6. Learned from the last films, do these: never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band); a character in a WS is at least 90 px of head diameter; readable text sits inside the frame with an 8 % margin; continuous joins copy the previous shot's rendered final camera state including drift; something moves in every frame (drift on every camera, except shot 19 where only the camera moves); faces change at least 3 times per second on characters in MS or closer; each action lands 2 to 4 frames before its word; actors face +z, so the camera sits on the +z side of anyone whose face must read.
7. Framing table in D:\Projects\AGY\stickman-engine\test\aeschylus\PLAN_B.md (same columns as PLAN_A: subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px, line-of-sight check, text-fit check).
8. sfx: at most 8 hits per 10 s.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/aeschylus/shots_b.json and test/aeschylus/PLAN_B.md. DO NOT edit film.json, any source file or words.json. DO NOT run any command.
</constraints>

<self_check>
1. 13 shots, contiguous from 18.38, ending 41.9.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face in the caption band; text fits.
4. Each word-timed action's frame against its word's onset frame; the last frame against frame 0.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: each word-timed action's frame and the final frame.
</output_contract>
```
