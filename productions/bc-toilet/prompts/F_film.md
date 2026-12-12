# JOB F: the whole "Toilet Break" (Black Clover hook reel) film.json (16 shots, 42.0 s) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json for this engine. You cannot see renders, so every camera is computed, never guessed. This is a comedy: hold on reactions, land each gag on its word.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, frame-0 rules, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\bc-toilet\SHOTLIST.md : the 16 timed shots. Anim times in it are FILM seconds: convert to shot-relative.
4. D:\Projects\AGY\stickman-engine\films\bc-toilet\NAMES.md : every name you may use. Use nothing that is not on it.
5. D:\Projects\AGY\stickman-engine\films\bc-toilet\words.json : the real word timings (each word has who: asta or yami).
6. D:\Projects\AGY\productions\bc-toilet\DESIGN.md : cast (section 1), set zones (section 2), FRAMING RULE.
7. D:\Projects\AGY\stickman-engine\films\bc-toilet\cards.json : the cards, final.
8. Working examples: films/bct-c2/film.json and src/sets/clover.js (zones corridor, yard, toiletroom; anchors; props bathdoor (blast, wreck), golem (walk, punch, split), hill (split); global rift, slash, flash, wisps; test/bct-c2/PLAN.md has framing numbers), films/bct-c1/film.json (twintails, pompadour, scrubbrush, gloves, onehandslash, scrub, castspell, readpaper with the newspaper), films/blackclover/film.json (the finished Black Clover film in this exact format: root keys, look, captions, cast looks for asta and yami, shot shapes).
</read_first>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\bc-toilet\film.json: root keys as films/blackclover/film.json (slug "bc-toilet", fps 30, 1080 x 1920, duration 42.0; "audio": {"vo": "films/bc-toilet/audio/vo.wav", "mix": "films/bc-toilet/audio/mix.wav"}; "captions" exactly as blackclover's), "look" as blackclover's, "cards": the array in cards.json verbatim, "cast" with every id in DESIGN.md section 1 (asta and yami looks copied from films/blackclover/film.json), "shots" s01 to s16 per SHOTLIST.md. Shot 16 ends at 42.0.
2. Frame 0 (shot 1) reads at once: Yami with his katana mid one-hand slash, the black rift opening in the air, the yard at golden hour.
3. FRAMING (the user's main complaint about the last film): no actor stands inside a wall, door, prop or another actor, and no actor is cut by the frame edge, except the single-face close-up in shot 14. In every WS and MS, every visible actor's full body or full upper body is inside the frame with at least 6 % margin. Put actors only on the named anchors or open floor near them; compute it.
4. Word-timed actions per SHOTLIST.md (2 to 4 frames before the word). Every shot shows what the narration says at that moment. Asta always looks like Asta (astaspikes, headband, bullsrobe); gloves and scrubbrush only in shots 15 and 16.
5. Comic timing: shot 9 ends in stillness (no drift push, tiny shake on the blast only); shot 14 is a slow push on Yami's glare; shot 12 holds a beat on the split hill.
6. Learned from the last films, do these: never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band) and no card there; a character in a WS is at least 90 px of head diameter, or the shot is about the set and no face needs to read; readable text sits inside the frame with an 8 % margin; continuous joins copy the previous shot's rendered final camera state including drift; something moves in every frame (drift on every camera, except the shot 9 stillness after the blast); faces change at least 3 times per second on characters in MS or closer; actors face +z, so the camera sits on the +z side of anyone whose face must read; cards sit at y 0.04 to 0.32, so keep faces and the subject below y 0.33 of the frame while a card shows.
7. sfx: only names from NAMES.md's sfx list; sparse, the real opening song plays under everything: whoosh on each rift (0.35, 5.8, 25.6), splash on Noelle (14.2), thud on each wall (16.6, 16.9, 17.2), slam on the door blast (18.4), paper rustle as Yami walks out (21.4), sting at 32.9 (the glare), levelUp on the QUEST card (36.6), brush on the scrubbing (40.4).
8. Framing table for every shot in D:\Projects\AGY\stickman-engine\test\bc-toilet\PLAN.md (subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px = 0.5 / (2 d tan(fov/2)) * 1920, the left and right frame edges at the subject's depth against every actor's x, line-of-sight check, card-overlap check).
</spec>

<constraints>
Use only file tools; never call_mcp_tool or run a shell command (they are denied and end your run with nothing written).
DO write only films/bc-toilet/film.json and test/bc-toilet/PLAN.md. DO NOT edit any source file, cards.json or words.json. DO NOT change narration or shot order.
</constraints>

<self_check>
1. 16 shots, contiguous, shot 16 ends at 42.0; the timing table.
2. Every name used appears in NAMES.md.
3. Framing table complete; every actor inside the frame edges; no face or card in the caption band.
4. Each word-timed action's frame against its word's onset frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frame 0 and the middle frame of every shot.
</output_contract>
```
