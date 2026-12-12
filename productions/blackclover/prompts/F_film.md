# JOB F: the whole "Zero Mana" (Black Clover) film.json (23 shots, 54.6 s) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, frame-0 rules, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\blackclover\SHOTLIST.md : the 23 timed shots. Anim times in it are FILM seconds: convert to shot-relative.
4. D:\Projects\AGY\stickman-engine\films\blackclover\NAMES.md : every name you may use. Use nothing that is not on it.
5. D:\Projects\AGY\stickman-engine\films\blackclover\words.json : the real word timings.
6. D:\Projects\AGY\productions\blackclover\DESIGN.md : cast (section 2), set (section 3), card layout (section 4).
7. D:\Projects\AGY\stickman-engine\films\blackclover\cards.json : the cards, final.
8. Working examples: films/bc-c2/film.json and src/sets/clover.js (zones, anchors, props, anims, ride seats, cameras that work; test/bc-c2/PLAN.md has framing numbers), films/bc-c1/film.json (the cast pieces: astaspikes, yunohair, slickback, liebehair, nunveil, headband, bullsrobe, sash, devilwings, devtail, grimoire5, grimoire4, bigsword, katana, broom, blackform, devileyes, cursearms, pushup, swordready, swordswing, getup, knocked, broomride, fistbump, handonhead), films/fell/film.json (the last finished film in this exact format: root keys, look, captions, cards, shot shapes, frame-0 rules).
</read_first>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\blackclover\film.json: root keys as films/fell/film.json (slug "blackclover", fps 30, 1080 x 1920, duration 54.6; "audio": {"vo": "films/blackclover/audio/vo.wav", "mix": "films/blackclover/audio/mix.wav"}; "captions" exactly as fell's), "look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }, "cards": the array in cards.json verbatim, "cast" with every id in DESIGN.md section 2, "shots" s01 to s23 per SHOTLIST.md. Shot 23 ends at 54.6.
2. Frame 0 (shot 1) reads at once: Asta in Black Form (bullsrobe, blackform, bigsword) mid swordswing with the black slash and wisps, battle zone, the MANA: 0 / 0 card about to appear.
3. Word-timed actions per SHOTLIST.md (2 to 4 frames before the word). Every shot shows what the narration says at that moment. Asta must always look like Asta: astaspikes, headband, and from shot 17 on the bullsrobe.
4. Held props are face-key extras: keep them in every face key of the shot while they should show (grimoire5, bigsword, katana, broom, grimoire4), and in cast extras only where they show the whole film. Black Form (blackform) only in shots 1 and 22.
5. Anime energy: shake on hits (shots 9, 13, 16, 22), punch-ins, whip pans between bright shots; dissolve into dark shots (ruins, ritual, battle at 22).
6. Learned from the last films, do these: never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band) and no card there; a character in a WS is at least 90 px of head diameter, or the shot is about the set and no face needs to read; readable text sits inside the frame with an 8 % margin; continuous joins copy the previous shot's rendered final camera state including drift; something moves in every frame (drift on every camera); faces change at least 3 times per second on characters in MS or closer; actors face +z, so the camera sits on the +z side of anyone whose face must read; cards sit at y 0.04 to 0.32, so keep faces and the subject below y 0.33 of the frame while a card shows.
7. sfx: only names from NAMES.md's sfx list; at most 8 hits per 10 s, and keep them sparse: the real opening song will play under everything. whoosh on the rewind (4.7) and the slashes, thud on Yami's landing, slam on the chains breaking, levelUp on the stat cards at 25.1, 28.4, 37.5 and 48.6, groan on CURSED ARMS, no coins.
8. Framing table for every shot in D:\Projects\AGY\stickman-engine\test\blackclover\PLAN.md (subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px = 0.5 / (2 d tan(fov/2)) * 1920, line-of-sight check, card-overlap check).
</spec>

<constraints>
Use only file tools; never call_mcp_tool or run a shell command (they are denied and end your run with nothing written).
DO write only films/blackclover/film.json and test/blackclover/PLAN.md. DO NOT edit any source file, cards.json or words.json. DO NOT change narration or shot order. DO NOT run any command.
</constraints>

<self_check>
1. 23 shots, contiguous, shot 23 ends at 54.6; the timing table.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face or card in the caption band; text fits.
4. Each word-timed action's frame against its word's onset frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frame 0 and the middle frame of every shot.
</output_contract>
```
