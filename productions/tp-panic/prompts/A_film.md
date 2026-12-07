# JOB A: film assembly part 1 (header and shots 1 to 14) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including the framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, frame-0 rules, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\tp-panic\SHOTLIST.md : the 27 timed shots. You build rows 1 to 14.
4. D:\Projects\AGY\stickman-engine\films\tp-panic\NAMES.md : every name you may use, sections 1 to 10 (section 10 has the store, studio, release, calendar and character additions). Use nothing that is not on it. sfx names only from section 8 (map the shot list's sfx words to the nearest one: flip/rip -> paper, marker -> rustle, hit/slap/click -> slam or thud, applause/laugh -> crowdMurmur, swipe/pop -> whoosh).
5. D:\Projects\AGY\stickman-engine\films\tp-panic\words.json : the real word timings.
6. D:\Projects\AGY\productions\tp-panic\DESIGN.md : the cast (section 2).
7. Working examples: D:\Projects\AGY\stickman-engine\films\tp-c1\film.json (cast with held props, poses), tp-c2\film.json (store zones, stock, shelf/sign/tag anims, crowd charge), tp-c3\film.json (studio, den, release circle/tear, newspaper), and D:\Projects\AGY\stickman-engine\films\bar-bet\film.json (root keys, audio, captions, calendar flip, office-desk stamp, the hall shot with a speaker at scale 1.45).
</read_first>

<context>
A 45-second comic history short, "The Toilet Paper Panic" (USA, December 1973), built to go viral. Another worker builds shots 15 to 27 at the same time.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\tp-panic\film.json: root keys as bar-bet (slug "tp-panic", fps 30, 1080 x 1920; "audio": {"vo": "films/tp-panic/audio/vo.wav", "mix": "films/tp-panic/audio/mix.wav"}; "captions" exactly as bar-bet's), "cast" with every id in DESIGN.md section 2 plus these prop variants: hostpaper (host plus extras newspaper), shopper2arm (shopper2 plus extras armful); grocer carries pricegun. "shots" rows 1 to 14 only (ids "s01" to "s14").
2. Timing: the t0 values in SHOTLIST.md (shot 1 at 0). Each t1 = the next shot's t0. Shot 14's t1 = 23.95 exactly.
3. Each row: set, setOpts, light, transitionIn, camera, actors, props, sfx per the shot list.
   - Calendar shot 3: desk-props item calendar, calendarHeader "1973", calendar "NOV 1973", flip to "DEC 1973".
   - Newspaper shot 4: paper "THE DAILY NEWS", paperDate "DECEMBER 1973", headline "SHORTAGES: GAS, MEAT, PAPER".
   - Stamp shot 6: office-desk, stampText "SHORT", paperTitle "BIDS: TOILET TISSUE", paperLines ["GENERAL SERVICES ADMIN.", "NATIONAL BUYING CENTER", "BIDS RECEIVED: HALF OF NEED"], camera wide enough that the whole imprint stays in frame.
   - Hall shot 7: setOpts { "bannerText": "CONGRESS", "scroll": false }, congressman at hall.speaker scale 1.45, talk on.
4. Frame 0: CU of the last roll on the bare shelf (stock "last") with shopper1's hand already in frame right, reaching; the first caption present. Use camera pos = aisle.lastroll + [0.55, 0.12, 0.75] looking at aisle.lastroll, 50 mm, as the frame-0 camera (the other worker ends shot 27 on exactly this camera; if you must change it, write the change in PLAN_A.md and your reply).
5. Word-timed actions per SHOTLIST.md (2 to 4 frames before the word).
6. Learned from the last films, do these: inserts and hall use light "exterior-sunny"; store uses "exterior-sunny"; studio uses "studio-warm"; never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band); a character in a WS is at least 90 px of head diameter; readable text sits inside the frame with an 8 % margin; continuous joins copy the previous shot's rendered final camera state including drift; something moves in every frame (drift on every camera); faces change at least 3 times per second on characters in MS or closer; each action lands 2 to 4 frames before its word.
7. Framing table for every shot in D:\Projects\AGY\stickman-engine\test\tp-panic\PLAN_A.md (subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px = 0.5 / (2 d tan(fov/2)) * 1920, line-of-sight check, text-fit check).
8. sfx: at most 8 hits per 10 s.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/tp-panic/film.json and test/tp-panic/PLAN_A.md. DO NOT edit any source file or words.json. DO NOT change narration or shot order. DO NOT run any command.
</constraints>

<self_check>
1. 14 shots, contiguous, shot 14 ends at 23.95; the timing table.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face in the caption band; text fits.
4. Each word-timed action's frame against its word's onset frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frame 0 and each word-timed action's frame.
</output_contract>
```
