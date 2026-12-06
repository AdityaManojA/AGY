# JOB A: film assembly part 1 (header and shots 1 to 18) (medium)

```
<role>
You are the film's assistant director. You turn an approved script, shot list and word timings into film.json for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including the framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, frame-0 rules, pacing, caption band, the film.json schema, shot sizes, lenses, camera rules (ignore its emu-specific lines).
3. D:\Projects\AGY\productions\straw-hat\SCRIPT.md : narration, cast and the 35-row shot list. You build rows 1 to 18.
4. D:\Projects\AGY\stickman-engine\films\straw-hat\NAMES.md : every name you may use (keys, sets, setOpts, anchors with positions, props, anims, crowd behaviours, light presets, poses, faces, hatKnocks, moves, transitions, sfx, heights). Use nothing that is not on it.
5. D:\Projects\AGY\stickman-engine\films\straw-hat\words.json : the real word timings.
6. D:\Projects\AGY\productions\straw-hat\DESIGN.md : the cast table.
7. D:\Projects\AGY\stickman-engine\films\emu-war\film.json : read only the root keys, "audio", "captions" and two shots, to copy their shape.
</read_first>

<context>
A 60-second comic history short, "The Straw Hat Riot" (New York, 1922). It must be super watchable: something moves in every frame (hats fly, sticks swing, crowds surge), faces change at least 3 times per second on characters in MS or closer, each action lands 2 to 4 frames before the word it illustrates, crowds are big and alive, every shot has a clear subject placed with intent. Another worker builds shots 19 to 35 at the same time.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\straw-hat\film.json: root keys as in emu-war (slug "straw-hat", fps 30, 1080 x 1920), "audio" and "captions" in the same shape, "cast" with all nine ids from DESIGN.md section 2, and "shots" with rows 1 to 18 only.
2. Timing: shot 1 t0 = 0. Every other shot's t0 = the t0 of its first word in words.json minus 0.1 s (take the occurrence inside that shot's words). Each t1 = the next shot's t0. Shot 18's t1 = 29.493 exactly (the other worker starts shot 19 there).
3. Each row: set, setOpts, light, transitionIn, camera, actors, props, sfx per the shot list. The street is one world: zones by anchor; setOpts.time day for shots 1 to 17, dusk for 18.
4. Frame 0: the hook already in motion (walter's hat already leaving his head toward the lens via hatKnocks t 0, teen1 mid swingstick), first caption present.
5. Framing table for every shot in D:\Projects\AGY\stickman-engine\test\straw-hat\PLAN_A.md (subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px = 0.5 / (2 d tan(fov/2)) * 1920, line-of-sight check naming every object between camera and subject with clearance at least 0.5 m, text-fit check for every readable text).
6. Word-timed actions (2 to 4 frames before the word): shot 1 knock from frame 0; shot 7 knock on "knock"; shot 8 stomp on "stomp"; shot 9 newspaper spin to land on "warnings."; shot 12 calendar flip to "SEPT 13" on "thirteenth,"; shot 15 stomp on each "hat"; shot 17 punch on "hit"; shot 18 car brake on "stopped".
7. sfx from NAMES.md: at most 8 hits per 10 s across your shots, ones that sell the joke (whoosh on knocks, thud on stomps, punch, horn, paper).
8. Extra rules: desk-props and office-desk inserts use light "exterior-sunny". Every hall shot uses setOpts { "bannerText": "NIGHT COURT", "scroll": false, "nameplate": "MAGISTRATE PETER A. HATTING" } and light "canteen-spotlight", with the nameplate out of frame. Text fits with an 8 % margin and nothing crosses it. Faces never between y 1250 and 1440 px. At least 70 % of a crowd inside the frame for the whole shot. Continuous joins copy the previous shot's rendered final camera state including drift.
</spec>

<constraints>
DO write only films/straw-hat/film.json and test/straw-hat/PLAN_A.md. DO NOT edit any source file or words.json. DO NOT change narration or shot order. DO NOT run any command.
</constraints>

<self_check>
1. 18 shots, contiguous, shot 18 ends at 29.493; the timing table.
2. Every name used appears in NAMES.md.
3. Framing table complete; no subject blocked; no face in the caption band; text fits.
4. Each word-timed action's frame against its word's onset frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frame 0 and each word-timed action's frame.
</output_contract>
```
