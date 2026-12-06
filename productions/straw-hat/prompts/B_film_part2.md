# JOB B: film assembly part 2 (shots 19 to 35) (medium)

```
<role>
You are the film's assistant director. You turn an approved script, shot list and word timings into film.json shots for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including the framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, ending, pacing, caption band, the film.json schema, shot sizes, lenses, camera rules (ignore its emu-specific lines).
3. D:\Projects\AGY\productions\straw-hat\SCRIPT.md : narration, cast and the 35-row shot list. You build rows 19 to 35.
4. D:\Projects\AGY\stickman-engine\films\straw-hat\NAMES.md : every name you may use. Use nothing that is not on it.
5. D:\Projects\AGY\stickman-engine\films\straw-hat\words.json : the real word timings.
6. D:\Projects\AGY\productions\straw-hat\DESIGN.md : the cast ids.
7. D:\Projects\AGY\stickman-engine\films\emu-war\shots_b.json : two entries, to copy the shot shape.
</read_first>

<context>
A 60-second comic history short, "The Straw Hat Riot" (New York, 1922). It must be super watchable: something moves in every frame, faces change at least 3 times per second on characters in MS or closer, each action lands 2 to 4 frames before the word it illustrates, crowds are big and alive. Another worker writes the header and shots 1 to 18 at the same time. Cast ids: walter, teen1, teen2, teen3, docker, offcop, sergeant, father, hatting.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\straw-hat\shots_b.json: a JSON array of shot objects (same shape as film.json "shots") for rows 19 to 35 only.
2. Timing: shot 19 t0 = 29.493 exactly. Every other shot's t0 = its first word's t0 in words.json minus 0.1 s (occurrence inside that shot's words), EXCEPT shot 34, which starts exactly on the onset of "Peter" (56.116, no minus 0.1) with transitionIn type "cut": the film's only hard cut. Each t1 = the next shot's t0. Shot 35's t1 = 58.9.
3. Each row per the shot list. Street setOpts.time dusk for 19, night for 20 to 27. The crowd in shot 23 is count 1000 and fills the avenue; hats rain through the lamplight.
4. Word-timed actions (2 to 4 frames before the word): shot 19 car stopped, crowd brawl from the start; shot 22 knock on "hooking"; shot 23 surge from the start; shot 24 offcop knock on "lost"; shot 28 calendar flip to "SEPT 20" ending on "days."; shot 30 stamp slam on "fine."; shot 31 sternpoint on "three"; shot 32 gavel slam on "magistrate."; shot 34 deadpan with one face change on "Real"; shot 35 a straw hat (hats rain n 1) lands on the lectern on "up.".
5. The ending: the last 0.4 s is a still-moving CU of hatting with the hat on the lectern in frame.
6. Framing table in D:\Projects\AGY\stickman-engine\test\straw-hat\PLAN_B.md per the shot-size and line-of-sight rules; in the nameplate CU (shot 33) the text fills 70 to 90 % of frame width.
7. sfx: at most 8 hits per 10 s.
8. Extra rules: desk-props and office-desk inserts use light "exterior-sunny". Every hall shot uses setOpts { "bannerText": "NIGHT COURT", "scroll": false, "nameplate": "MAGISTRATE PETER A. HATTING" } and light "canteen-spotlight". Text fits with an 8 % margin and nothing (beam, prop, person) crosses it. Faces never between y 1250 and 1440 px. At least 70 % of a crowd inside the frame for the whole shot. Continuous joins inside your range copy the previous shot's rendered final camera state including drift.
</spec>

<constraints>
DO write only films/straw-hat/shots_b.json and test/straw-hat/PLAN_B.md. DO NOT edit film.json, any source file or words.json. DO NOT run any command.
</constraints>

<self_check>
1. 17 shots, contiguous from 29.493, shot 34 starting on "Peter" with a cut, ending 58.9.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face in the caption band; text fits.
4. Each word-timed action's frame against its word's onset frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: each word-timed action's frame and the final frame.
</output_contract>
```
