# JOB A: film assembly part 1 (header and shots 1 to 12) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including the framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, frame-0 rules, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\aeschylus\SHOTLIST.md : the 25 timed shots. You build rows 1 to 12.
4. D:\Projects\AGY\stickman-engine\films\aeschylus\NAMES.md : every name you may use (the greece set, eagle, tortoise, desk-props items and the new characters are in it). Use nothing that is not on it. sfx names only from its sfx section (map the shot list's sfx words to the nearest one).
5. D:\Projects\AGY\stickman-engine\films\aeschylus\words.json : the real word timings.
6. D:\Projects\AGY\productions\aeschylus\DESIGN.md : the cast (section 2) and anims (section 3).
7. Working examples: D:\Projects\AGY\stickman-engine\films\ae-c1\film.json (cast, poses, held props, shiny), ae-c2\film.json (greece zones, anchors, eagle, tortoise, glint, crowd cheer), ae-c3\film.json (map pin, scrolls grow, calendar flips, epitaph), and D:\Projects\AGY\stickman-engine\films\tp-panic\film.json (root keys, audio, captions, shot shapes, a frame-0 loop).
</read_first>

<context>
A 42-second comic history short, "The Tortoise From the Sky" (Sicily, 456 BC), built to go viral. Another worker builds shots 13 to 25 at the same time.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\aeschylus\film.json: root keys as tp-panic (slug "aeschylus", fps 30, 1080 x 1920; "audio": {"vo": "films/aeschylus/audio/vo.wav", "mix": "films/aeschylus/audio/mix.wav"}; "captions" exactly as tp-panic's), "cast" with every id in DESIGN.md section 2 (no shiny in cast: shiny goes on each aeschylus actor in a shot, and "beard" in every aeschylus face key, see NAMES.md section 10), "shots" rows 1 to 12 only (ids "s01" to "s12").
2. Timing: the t0 values in SHOTLIST.md (shot 1 at 0). Each t1 = the next shot's t0. Shot 12's t1 = 18.38 exactly.
3. Each row: set, zone, setOpts, light, transitionIn, camera, actors, props, sfx per the shot list. Greece zones: hill, theater (time "golden"), plain (dust true), temple. Light "exterior-sunny" for every greece day zone and every desk-props insert.
4. Frame 0 (shot 1): top-down CU, aeschylusscroll seated at hill.bed in readscroll; camera pos = hill.bed + [0, 5.6, 0.35] looking at hill.bed + [0, 1.15, 0], 50 mm. The tortoise at frame 0 is at hill.bed + [0.12, 3.9, 0.22] (fall anim starting at t -0.6 so it is already moving at frame 0, from hill.bed + [0.12, 5.4, 0.22] to hill.bed + [0, 1.6, 0], dur 1.75); it must fill roughly the upper third of the frame and the bald head must read below it. The first caption present. The other worker ends shot 25 on exactly this camera and tortoise position; if you must change them, write the change in PLAN_A.md and your reply.
5. Word-timed actions per SHOTLIST.md (2 to 4 frames before the word).
6. Learned from the last films, do these: never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band); a character in a WS is at least 90 px of head diameter; readable text sits inside the frame with an 8 % margin; continuous joins copy the previous shot's rendered final camera state including drift; something moves in every frame (drift on every camera); faces change at least 3 times per second on characters in MS or closer; each action lands 2 to 4 frames before its word; actors face +z, so the camera sits on the +z side of anyone whose face must read.
7. Framing table for every shot in D:\Projects\AGY\stickman-engine\test\aeschylus\PLAN_A.md (subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px = 0.5 / (2 d tan(fov/2)) * 1920, line-of-sight check, text-fit check).
8. sfx: at most 8 hits per 10 s.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/aeschylus/film.json and test/aeschylus/PLAN_A.md. DO NOT edit any source file or words.json. DO NOT change narration or shot order. DO NOT run any command.
</constraints>

<self_check>
1. 12 shots, contiguous, shot 12 ends at 18.38; the timing table.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face in the caption band; text fits.
4. Each word-timed action's frame against its word's onset frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frame 0 and each word-timed action's frame.
</output_contract>
```
