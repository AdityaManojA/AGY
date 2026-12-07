# JOB B: film assembly part 2 (shots 15 to 28) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json shots for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including the framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, ending, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\bar-bet\SHOTLIST.md : the 28 timed shots. You build rows 15 to 28.
4. D:\Projects\AGY\stickman-engine\films\bar-bet\NAMES.md : every name you may use, sections 1 to 11. Use nothing that is not on it.
5. D:\Projects\AGY\stickman-engine\films\bar-bet\words.json : the real word timings.
6. D:\Projects\AGY\productions\bar-bet\DESIGN.md : the cast ids (section 2).
7. Working examples: D:\Projects\AGY\stickman-engine\films\bb-e1\film.json, bb-e2\film.json, bb-e3\film.json, and the hall shots s32 to s35 in D:\Projects\AGY\stickman-engine\films\straw-hat\film.json (hatting at scale 1.45 behind the lectern, light exterior-sunny, setOpts scroll false, gavel true, nameplate).
</read_first>

<context>
A 45-second comic history short, "The Bar Bet Pilot" (New York, 1956 and 1958), built to go viral. Another worker writes the header and shots 1 to 14 at the same time. Cast ids: tommy, doubter, barman, patron1, patron2, mullen.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\bar-bet\shots_b.json: a JSON array of shot objects (same shape as film.json "shots") for rows 15 to 28 only, ids "s15" to "s28".
2. Timing: the t0 values in SHOTLIST.md; shot 15 t0 = 20.37 exactly. Each t1 = the next shot's t0. Shot 28's t1 = 44.6.
3. Each row per the shot list. Street shots: setOpts time "night", light "street-night", "plane" / "plane2" set wherever a plane is in frame; riders use "ride". Bar: set "bar", light "bar-warm". Newspaper and stamp inserts: desk-props and office-desk with light "exterior-sunny"; the stamp shot uses setOpts stampText "$100 FINE", paperTitle "CITATION: T. FITZPATRICK", paperLines ["FELONY COURT, NEW YORK", "SEPT 30, 1956"], and a camera wide enough that the whole imprint stays in frame. The newspaper headline is "FINE LANDING" (setOpts headline). Court: set "hall", light "exterior-sunny", setOpts { "bannerText": "COURT", "scroll": false, "gavel": true, "nameplate": "JUDGE JOHN A. MULLEN" }, mullen at hall.speaker scale 1.45.
4. Word-timed actions (2 to 4 frames before the word): touchdown on "drops"; barman steps out of heights.bar on "right"; newspaper spin landing on "Times"; stamp slam on "fine." (shot 19); calendar flip 1956 to 1958 in the bar ending on "isn't."; doubter jawdrop or head-shake on "believe"; second takeoff rhymes shot 9 and 10 (same anchors and angles); plane2 touchdown at avenue.land on "lands"; gavel slam on "months"; tommy points at a mug (drink) on "drink."
5. The ending: shot 28 ("So next time a guy at a bar says...") ends on a composition that matches frame 0 of shot 1 (the plane rolling toward the lens on heights, the neon BAR in frame) so the video loops seamlessly; keep motion going to the last frame.
6. Learned from the last film: never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px; a character in a WS is at least 90 px of head diameter; readable text inside the frame with an 8 % margin and nothing crossing it; continuous joins copy the previous shot's rendered final camera state including drift.
7. Framing table in D:\Projects\AGY\stickman-engine\test\bar-bet\PLAN_B.md (same columns as PLAN_A).
8. sfx: at most 8 hits per 10 s (thud on touchdowns, newspaperSpin, stampSlam, slam on the gavel).
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/bar-bet/shots_b.json and test/bar-bet/PLAN_B.md. DO NOT edit film.json, any source file or words.json. DO NOT run any command.
</constraints>

<self_check>
1. 14 shots, contiguous from 20.37, ending 44.6.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face in the caption band; text fits.
4. Each word-timed action's frame against its word's onset frame; the last frame against frame 0.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: each word-timed action's frame and the final frame.
</output_contract>
```
