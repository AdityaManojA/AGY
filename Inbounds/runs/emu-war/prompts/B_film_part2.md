# JOB B: film assembly, part 2 (shots 21 to 37)

Model: `gemini-4-hydrogen-medium`. Parallel with job A (header and shots 1 to 20).

```
<role>
You are the film's assistant director. You turn an approved script, shot list and word timings into film.json shots for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Rule 2 (the framing table) is mandatory here.
2. D:\Projects\AGY\Inbounds\runs\emu-war\briefs\film.md : rhythm, ending, pacing, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\Inbounds\runs\emu-war\SCRIPT.md : the narration, cast and the 37-row shot list. You build rows 21 to 37.
4. D:\Projects\AGY\stickman-engine\films\emu-war\NAMES.md : every name you may use. Use nothing that is not on it.
5. D:\Projects\AGY\stickman-engine\films\emu-war\words.json : the real word timings.
6. D:\Projects\AGY\Inbounds\runs\emu-war\EMU_DESIGN.md : the cast ids.
</read_first>

<context>
A 60-second comic history short, "The Emu War". It must be super watchable: something moves in every frame, faces change at least 3 times per second on characters in MS or closer, each action lands 2 to 4 frames before the word it illustrates, flocks are big and alive, and every shot has a clear subject placed with intent. Another worker writes the header and shots 1 to 20 at the same time. Cast ids: meredith, gunner1, gunner2, farmer, minister, mp, emu1, emu2, emu3.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\emu-war\shots_b.json: a JSON array of shot objects (the same shape as entries of film.json "shots") for rows 21 to 37 only.
2. Timing: shot 21 t0 = 27.87 exactly. Every other shot's t0 = the t0 of its first word in words.json minus 0.1 s (when a word repeats, take its occurrence inside that shot's words), EXCEPT shot 37, which starts exactly on the onset of the word "price" (no minus 0.1) with transitionIn type "cut": the film's only hard cut. So shot 36 covers "The emus outran the army. They could not outrun a". Each shot's t1 = the next shot's t0. Shot 37's t1 = the last word's t1 + 0.3.
3. Each row: set, setOpts, light, transitionIn, camera, actors, props, sfx per the shot list. Shot 26 uses outback "dusk"; others in the outback use "noon". Shot 21's transitionIn is a dissolve, so it needs no camera state from shot 20. Inserts use desk-props (newspaper, tally) and hall (scrollText "MEDALS?", bannerText "HOUSE OF REPRESENTATIVES") per NAMES.md; "1934" via the outback board; posters via outback setOpts.
4. Framing: for every shot write the row in test/emu-war/PLAN_B.md (subject, anchor, world position, head or eye-disc centre height, camera pos and target, distance, mm, predicted head diameter px = 0.5 / (2 d tan(fov/2)) * 1920 (for emus use the eye disc, at least 40 px in CU), line-of-sight check naming every object between camera and subject, clearance at least 0.5 m). Faces and eye discs never between y 1250 and 1440 px.
5. Word-timed actions (start 2 to 4 frames before the word): shot 22 flock run from the shot start; shot 23 truck bounce on "could"; shot 25 newspaper spin to land flat on "headlines,"; shot 27 mp smirk-then-talk on "medals."; shot 29 count birds to 986 ending on "birds,"; shot 30 count bullets to 9,860 ending on "bullets.", casings pile; shot 31 emu2 face to narrow on "bird."; shot 33 emu1 walks at the lens through muzzle flashes; shot 35 farmer hammer on "bounty"; shot 36 flock run past the truck; shot 37 emu3 eyes to wide on "heads." and held to the end.
6. The ending: the last 0.4 s is a still-moving close-up of emu3's shocked face with the WANTED poster readable behind it; nothing covers the poster text.
7. sfx: at most 8 hits per 10 s across your shots.
8. Continuous joins inside your range: the incoming shot's arrive.from equals the outgoing shot's final camera state (copy the numbers).
</spec>

<constraints>
DO write only films/emu-war/shots_b.json and test/emu-war/PLAN_B.md. DO NOT edit film.json, any source file or words.json. DO NOT change narration or shot order. DO NOT run any command.
</constraints>

<self_check>
1. 17 shots, contiguous from 27.87, shot 37 starting on "price"; the timing table.
2. Every name used appears in NAMES.md.
3. The framing table complete; no subject blocked; no face in the caption band.
4. Face changes per second per character in each MS-or-closer shot.
5. Each word-timed action's frame against its word's onset frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: the frame of each word-timed action in spec 5 and the final frame.
</output_contract>
```
