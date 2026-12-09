# JOB A: film assembly part 1 (header, cards and shots 1 to 11) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including the framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, frame-0 rules, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\lightning\SHOTLIST.md : the 21 timed shots and the cards. You build rows 1 to 11 and all cards. Anim times in it are FILM seconds: convert to shot-relative.
4. D:\Projects\AGY\stickman-engine\films\lightning\NAMES.md : every name you may use. Use nothing that is not on it. sfx names only from its sfx section.
5. D:\Projects\AGY\stickman-engine\films\lightning\words.json : the real word timings.
6. D:\Projects\AGY\productions\lightning\DESIGN.md : the cast (section 2), the set (section 3), the card layout (section 4).
7. Working examples: D:\Projects\AGY\stickman-engine\films\light-c2\film.json (the shenandoah set, its zones, anchors, props (bolt, flash, rain, cloud, truck, bear) and anims, cameras that work), films\light-c1\film.json (the cast, the timed onfire/singed/smoke faces, brows none, the held props, and the hpbar, stat and float cards), films\arch\film.json (a finished film in this look: root keys, look, cards, captions, shot shapes), films\chaplin\film.json (a finished film in this look with cards and a frame-0 loop), src\cards.js (card fields, including "times").
</read_first>

<context>
A 45.9-second true comic-history short in the engine's glossy explainer look, styled like a LitRPG game: park ranger Roy Sullivan narrates in first person how he was struck by lightning seven times (1942 to 1977) and survived; a game HUD sits over the film (a persistent HP bar that drains one strike at a time, item/class/achievement cards, floating damage numbers, strike badges). Cold open mid-climax at 1 HP; the last frame is a white lightning flash that loops into frame 0. No narrator on screen besides Roy. Another worker writes shots 12 to 21 at the same time. Cast ids: roy, boss, ranger2, ranger3.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\lightning\film.json: root keys as films/arch/film.json (slug "lightning", fps 30, 1080 x 1920; "audio": {"vo": "films/lightning/audio/vo.wav", "mix": "films/lightning/audio/mix.wav"}; "captions" exactly as arch's), "look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }, "cards" exactly as SHOTLIST.md lists them (positions per DESIGN.md section 4), "cast" with every id in DESIGN.md section 2, "shots" rows 1 to 11 only (ids "s01" to "s11").
2. Timing: the t0 values in SHOTLIST.md (shot 1 at 0). Each t1 = the next shot's t0. Shot 11's t1 = 23.03 exactly.
3. Each row: set "shenandoah", light "storm" (or what films/light-c2 uses per zone), transitionIn, camera (with "focus" when the background should blur), actors, props, sfx per the shot list.
4. Frame 0 (shot 1): roy at road.shoulder in MS, onfire + singed + smoke, brows none, the white flash fading (flash on at 0.0) and the bolt on his head: the hook reads at frame 0 together with the hpbar at 1 HP. The other worker ends shot 21 on a full white flash that must hand over to this frame: write the exact frame-0 camera pos/target/mm, roy's position, pose and face, and the flash/bolt states in PLAN_A.md.
5. Word-timed actions per SHOTLIST.md (2 to 4 frames before the word).
6. Learned from the last films, do these: never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band) and no card there; a character in a WS is at least 90 px of head diameter, or the shot is about the set and no face needs to read; readable text sits inside the frame with an 8 % margin; continuous joins copy the previous shot's rendered final camera state including drift; something moves in every frame (drift on every camera); faces change at least 3 times per second on characters in MS or closer; each action lands 2 to 4 frames before its word; actors face +z, so the camera sits on the +z side of anyone whose face must read; a card never covers the face or the subject the words are about (cards sit at y 0.10 to 0.30, so keep faces and the subject below y 0.32 while a card shows).
7. Framing table for every shot in D:\Projects\AGY\stickman-engine\test\lightning\PLAN_A.md (subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px = 0.5 / (2 d tan(fov/2)) * 1920, line-of-sight check, card-overlap check).
8. sfx: at most 8 hits per 10 s.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/lightning/film.json and test/lightning/PLAN_A.md. DO NOT edit any source file or words.json. DO NOT change narration or shot order. DO NOT run any command.
</constraints>

<self_check>
1. 11 shots, contiguous, shot 11 ends at 23.03; the timing table; all cards.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face or card in the caption band; text fits.
4. Each word-timed action's frame against its word's onset frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frame 0 and each word-timed action's frame.
</output_contract>
```
