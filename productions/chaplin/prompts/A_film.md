# JOB A: film assembly part 1 (header, cards and shots 1 to 11) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including the framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, frame-0 rules, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\chaplin\SHOTLIST.md : the 22 timed shots and the cards. You build rows 1 to 11 and all cards. Anim times in it are FILM seconds: convert to shot-relative.
4. D:\Projects\AGY\stickman-engine\films\chaplin\NAMES.md : every name you may use. Use nothing that is not on it. sfx names only from its sfx section.
5. D:\Projects\AGY\stickman-engine\films\chaplin\words.json : the real word timings.
6. D:\Projects\AGY\productions\chaplin\DESIGN.md : the cast (section 2), the set (section 3), the card layout (section 4).
7. Working examples: D:\Projects\AGY\stickman-engine\films\chap-c2\film.json (the gameshow set, its anchors, props and anims, cameras that work), films\chap-c1\film.json (the cast, the timed rage face, the cane), films\arch\film.json (a finished film in this look: root keys, look, cards, captions, shot shapes), films\balloon\film.json (a finished film with a frame-0 loop ending in its last shot) (a finished film in this look: root keys, look, cards, captions, shot shapes), src\cards.js (card fields, including "times").
</read_first>

<context>
A 44.8-second comic history matchup in the engine's glossy explainer look: Hitler and Charlie Chaplin in a made-up TV Hitler-impression contest with a judge; real facts drive every beat; cards pop up with the key facts. No narrator on screen. Mock Hitler, never glorify him; no Nazi symbols anywhere; no Holocaust jokes. Another worker writes shots 12 to 22 at the same time.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\chaplin\film.json: root keys as films/arch/film.json (slug "chaplin", fps 30, 1080 x 1920; "audio": {"vo": "films/chaplin/audio/vo.wav", "mix": "films/chaplin/audio/mix.wav"}; "captions" exactly as arch's), "look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }, "cards" exactly as SHOTLIST.md lists them (positions per DESIGN.md section 4), "cast" with every id in DESIGN.md section 2, "shots" rows 1 to 11 only (ids "s01" to "s11").
2. Timing: the t0 values in SHOTLIST.md (shot 1 at 0). Each t1 = the next shot's t0. Shot 11's t1 = 21.92 exactly.
3. Each row: set "gameshow", setOpts (audience where the shot list shows the studio audience, queue at the cinema), light per SHOTLIST.md, transitionIn, camera (with "focus" when the background should blur), actors, props, sfx per the shot list.
4. Frame 0 (shot 1): both contestants at their podiums, spot on the mic, the LIVE screen behind: the matchup reads at frame 0. The other worker ends shot 22 on exactly this frame: write the exact frame-0 camera pos/target/mm and every actor's position, pose and face and every prop state in PLAN_A.md so they can copy it.
5. Word-timed actions per SHOTLIST.md (2 to 4 frames before the word).
6. Learned from the last films, do these: never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band) and no card there; a character in a WS is at least 90 px of head diameter, or the shot is about the set and no face needs to read; readable text sits inside the frame with an 8 % margin; continuous joins copy the previous shot's rendered final camera state including drift; something moves in every frame (drift on every camera); faces change at least 3 times per second on characters in MS or closer; each action lands 2 to 4 frames before its word; actors face +z, so the camera sits on the +z side of anyone whose face must read; a card never covers the face or the subject the words are about (cards sit at y 0.10 to 0.30, so keep faces and the subject below y 0.32 while a card shows).
7. Framing table for every shot in D:\Projects\AGY\stickman-engine\test\chaplin\PLAN_A.md (subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px = 0.5 / (2 d tan(fov/2)) * 1920, line-of-sight check, card-overlap check).
8. sfx: at most 8 hits per 10 s.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/chaplin/film.json and test/chaplin/PLAN_A.md. DO NOT edit any source file or words.json. DO NOT change narration or shot order. DO NOT run any command.
</constraints>

<self_check>
1. 11 shots, contiguous, shot 11 ends at 21.92; the timing table; all cards.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face or card in the caption band; text fits.
4. Each word-timed action's frame against its word's onset frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frame 0 and each word-timed action's frame.
</output_contract>
```
