# JOB B: film assembly part 2 (shots 15 to 27) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json shots for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including the framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, ending, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\tp-panic\SHOTLIST.md : the 27 timed shots. You build rows 15 to 27.
4. D:\Projects\AGY\stickman-engine\films\tp-panic\NAMES.md : every name you may use, sections 1 to 10 (section 10 has the store, studio, release, calendar and character additions). Use nothing that is not on it. sfx names only from section 8 (map the shot list's sfx words to the nearest one: flip/rip -> paper, marker -> rustle, hit/slap/click -> slam or thud, applause/laugh -> crowdMurmur, swipe/pop -> whoosh).
5. D:\Projects\AGY\stickman-engine\films\tp-panic\words.json : the real word timings.
6. D:\Projects\AGY\productions\tp-panic\DESIGN.md : the cast (section 2).
7. Working examples: D:\Projects\AGY\stickman-engine\films\tp-c1\film.json (cast with held props, poses), tp-c2\film.json (store zones, stock, shelf/sign/tag anims, crowd charge), tp-c3\film.json (studio, den, release circle/tear, newspaper), and D:\Projects\AGY\stickman-engine\films\bar-bet\film.json (shot shapes, calendar flip).
</read_first>

<context>
A 45-second comic history short, "The Toilet Paper Panic" (USA, December 1973), built to go viral. Another worker writes the header and shots 1 to 14 at the same time. Cast ids: host, hostpaper (host with extras newspaper), congressman, shopper1, shopper2, shopper2arm (shopper2 with extras armful), grocer (with pricegun), viewer; crowds come from store setOpts crowd.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\tp-panic\shots_b.json: a JSON array of shot objects (same shape as film.json "shots") for rows 15 to 27 only, ids "s15" to "s27".
2. Timing: the t0 values in SHOTLIST.md; shot 15 t0 = 23.95 exactly. Each t1 = the next shot's t0. Shot 27's t1 = 45.3.
3. Each row per the shot list.
   - Store: set "store", light "exterior-sunny". The front zone uses setOpts time "dawn" with a crowd charging to front.doors.
   - Studio: set "studio", light "studio-warm".
   - Calendar shot 25: desk-props item calendar, calendarHeader "1973", calendar "DEC 19", with flips to "DEC 26", "JAN 2" and "JAN 9".
   - Release shot 26: desk-props item "release" with the tear already done (circle t -2 dur 0.5, tear t -1 dur 0.5), the camera pushing on desk.may.
4. Word-timed actions per SHOTLIST.md (2 to 4 frames before the word).
5. The ending: shot 27 ends on exactly the frame-0 composition of shot 1. Shot 1 frame 0 is a CU of aisle.lastroll (stock "last") with shopper1's hand reaching in from frame right, camera pos = aisle.lastroll + [0.55, 0.12, 0.75] looking at aisle.lastroll, 50 mm. The camera at the last frame of shot 27 (after drift) equals that camera; motion continues to the last frame (a push that ends there), and shopper1 is placed exactly as in shot 1 by the last frame.
6. Learned from the last films, do these: inserts use light "exterior-sunny"; never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band); a character in a WS is at least 90 px of head diameter; readable text sits inside the frame with an 8 % margin; continuous joins copy the previous shot's rendered final camera state including drift; something moves in every frame (drift on every camera); faces change at least 3 times per second on characters in MS or closer; each action lands 2 to 4 frames before its word.
7. Framing table in D:\Projects\AGY\stickman-engine\test\tp-panic\PLAN_B.md (same columns as PLAN_A: subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px, line-of-sight check, text-fit check).
8. sfx: at most 8 hits per 10 s.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/tp-panic/shots_b.json and test/tp-panic/PLAN_B.md. DO NOT edit film.json, any source file or words.json. DO NOT run any command.
</constraints>

<self_check>
1. 13 shots, contiguous from 23.95, ending 45.3.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face in the caption band; text fits.
4. Each word-timed action's frame against its word's onset frame; the last frame against frame 0.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: each word-timed action's frame and the final frame.
</output_contract>
```
