# JOB A: film assembly, part 1 (shots 1 to 20) and the film header

Model: `gemini-4-hydrogen-medium`. Parallel with job B (shots 21 to 37).

```
<role>
You are the film's assistant director. You turn an approved script, shot list and word timings into film.json for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Rule 2 (the framing table) is mandatory here.
2. D:\Projects\AGY\Inbounds\runs\emu-war\briefs\film.md : opening, rhythm, ending, frame-0 rules, pacing, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\Inbounds\runs\emu-war\SCRIPT.md : the narration, cast and the 37-row shot list. You build rows 1 to 20.
4. D:\Projects\AGY\stickman-engine\films\emu-war\NAMES.md : every name you may use (keys, sets, setOpts, anchors with positions, props, animations, flock behaviours, light presets, poses, faces, moves, transitions, sfx, character heights). Use nothing that is not on it.
5. D:\Projects\AGY\stickman-engine\films\emu-war\words.json : the real word timings.
6. D:\Projects\AGY\stickman-engine\films\plimsoll-demo\film.json : read only the root keys, "audio", "captions" and cast "mp", to copy their shape.
7. D:\Projects\AGY\Inbounds\runs\emu-war\EMU_DESIGN.md : the cast table (colours, hats, extras).
</read_first>

<context>
A 60-second comic history short, "The Emu War". It must be super watchable: something moves in every frame, faces change at least 3 times per second on characters in MS or closer, each action lands 2 to 4 frames before the word it illustrates, flocks are big and alive, and every shot has a clear subject placed with intent. Another worker builds shots 21 to 37 at the same time; you write the header and shots 1 to 20.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\emu-war\film.json: root keys as in plimsoll-demo (slug "emu-war", fps 30, 1080 x 1920), "audio" and "captions" in the same shape, "cast" with meredith, gunner1, gunner2, farmer, minister from EMU_DESIGN, mp copied from plimsoll-demo, emu1, emu2, emu3 (species "emu"), and "shots" with rows 1 to 20 only.
2. Timing: shot 1 t0 = 0. Every other shot's t0 = the t0 of its first word in words.json minus 0.1 s (the "First word" column of the shot list; when a word repeats, take its occurrence inside that shot's words). Each shot's t1 = the next shot's t0. Shot 20's t1 = 27.87 exactly (the other worker starts shot 21 there).
3. Each row: set, setOpts, light, transitionIn, camera, actors, props, sfx per the shot list. The outback is one world: use "noon" for day shots and "dusk" for shot 15 and 16 (Day three, the dam) only if the shot list says dusk; otherwise noon. Boards ("DAY 1", "DAY 3") via the outback setOpts.
4. Frame 0: the hook image already in motion (meredith aiming, emu1 staring into the lens, camera mid-arrive), first caption present.
5. Framing: for every shot write the row in test/emu-war/PLAN_A.md (subject, anchor, world position, head or eye-disc centre height, camera pos and target, distance, mm, predicted head diameter px = 0.5 / (2 d tan(fov/2)) * 1920 (for emus use the eye disc, at least 40 px in CU), line-of-sight check naming every object between camera and subject, clearance at least 0.5 m). Faces and eye discs never between y 1250 and 1440 px (the caption band).
6. Word-timed actions (start 2 to 4 frames before the word): shot 8 stamp slam on "yes."; shot 11 guns thud on "guns,"; shot 14 flock scatter on "split"; shot 17 flock charge from the first frame; shot 18 meredith shout on "Fire!"; shot 19 gun fire from the shot start, flock fall n 12 on "dozen"; shot 20 gun jam on "jammed.".
7. sfx from NAMES.md section 8: at most 8 hits per 10 s across your shots; choose the ones that sell the joke (gun bursts, jam, stamp, emu boom, truck).
8. Continuous joins: the incoming shot's arrive.from equals the outgoing shot's final camera state (copy the numbers).
</spec>

<constraints>
DO write only films/emu-war/film.json and test/emu-war/PLAN_A.md. DO NOT edit any source file or words.json. DO NOT change narration or shot order. DO NOT run any command.
</constraints>

<self_check>
1. 20 shots, contiguous, shot 20 ends at 27.87; the timing table (shot, first word, word t0, shot t0).
2. Every name used appears in NAMES.md (list any you are unsure of).
3. The framing table complete; no subject blocked; no face in the caption band.
4. Face changes per second per character in each MS-or-closer shot.
5. Each word-timed action's frame against its word's onset frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frame 0 and the frame of each word-timed action in spec 6.
</output_contract>
```
