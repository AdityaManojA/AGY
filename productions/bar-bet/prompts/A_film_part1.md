# JOB A: film assembly part 1 (header and shots 1 to 14) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including the framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, frame-0 rules, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\bar-bet\SHOTLIST.md : the 28 timed shots. You build rows 1 to 14.
4. D:\Projects\AGY\stickman-engine\films\bar-bet\NAMES.md : every name you may use, sections 1 to 11 (section 11 has the new zones, anchors, plane anims, ride, bar). Use nothing that is not on it.
5. D:\Projects\AGY\stickman-engine\films\bar-bet\words.json : the real word timings.
6. D:\Projects\AGY\productions\bar-bet\DESIGN.md : the cast table (section 2).
7. Working examples to copy shapes from: D:\Projects\AGY\stickman-engine\films\bb-e1\film.json (plane land, ride, poses), bb-e2\film.json (street zones, plane setOpts, land at heights.land, taxi at field), bb-e3\film.json (bar, map, clock, stamp), and D:\Projects\AGY\stickman-engine\films\straw-hat\film.json (root keys, audio, captions, a street night shot, a hall shot).
</read_first>

<context>
A 45-second comic history short, "The Bar Bet Pilot" (New York, 1956 and 1958), built to go viral: something moves in every frame, faces change at least 3 times per second on characters in MS or closer, each action lands 2 to 4 frames before its word. Another worker builds shots 15 to 28 at the same time.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\bar-bet\film.json: root keys as straw-hat (slug "bar-bet", fps 30, 1080 x 1920; "audio": {"vo": "films/bar-bet/audio/vo.wav", "mix": "films/bar-bet/audio/mix.wav"}; "captions" exactly as straw-hat's, including strokePx 7 and shadowPx 10), "cast" with every id in DESIGN.md section 2, and "shots" with rows 1 to 14 only (ids "s01" to "s14").
2. Timing: the t0 values in SHOTLIST.md (shot 1 at 0). Each t1 = the next shot's t0. Shot 14's t1 = 20.37 exactly (the other worker starts shot 15 there).
3. Each row: set, setOpts, light, transitionIn, camera, actors, props, sfx per the shot list. Street shots: setOpts time "night", light "street-night", with "plane" (and "plane2" in shot 3) set wherever a plane is in frame. A rider uses "ride" and the plane carries the motion. Bar shots: set "bar", light "bar-warm". Inserts (map, clock): set "desk-props", light "exterior-sunny".
4. Frame 0: the plane already rolling toward the lens on heights (its land anim started before frame 0: give land a negative t so it is past touchdown and still rolling, sparks behind the wheels), tommy riding and grinning, the neon BAR in frame, the first caption present.
5. Word-timed actions (2 to 4 frames before the word): "Twice." plane2 drops in (land) behind plane; coins drop on "bet."; map draw on "fifteen"; clock ring on "three"; tiptoe at field.gate on "walks"; taxi on "takes"; "No lights." the plane dark over the river (fly); "No radio." the pilot CU (ride, face: dot eyes, shrug-like line mouth); "Plenty of drinks." hiccup plus wobble; "On a street." a fast pushIn down the heights avenue.
6. Learned from the last film, do these: hall and insert shots use light "exterior-sunny" (canteen-spotlight was too dark); never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band); a character in a WS is at least 90 px of head diameter; readable text sits inside the frame with an 8 % margin; continuous joins copy the previous shot's rendered final camera state including drift (the validator prints the expected numbers if you are wrong).
7. Framing table for every shot in D:\Projects\AGY\stickman-engine\test\bar-bet\PLAN_A.md (subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px = 0.5 / (2 d tan(fov/2)) * 1920, line-of-sight check, text-fit check).
8. sfx from NAMES.md section 8: at most 8 hits per 10 s, ones that sell the joke (whoosh on whips, thud on the touchdown, coins on the bet, horn or slideWhistle on the wobble).
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/bar-bet/film.json and test/bar-bet/PLAN_A.md. DO NOT edit any source file or words.json. DO NOT change narration or shot order. DO NOT run any command.
</constraints>

<self_check>
1. 14 shots, contiguous, shot 14 ends at 20.37; the timing table.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face in the caption band; text fits.
4. Each word-timed action's frame against its word's onset frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frame 0 and each word-timed action's frame.
</output_contract>
```
