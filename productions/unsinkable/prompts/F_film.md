# JOB F: the whole "Miss Unsinkable" film.json (29 shots, 57.4 s) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, frame-0 rules, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\unsinkable\SHOTLIST.md : the 29 timed shots. Anim times in it are FILM seconds: convert to shot-relative.
4. D:\Projects\AGY\stickman-engine\films\unsinkable\NAMES.md : every name you may use. Use nothing that is not on it.
5. D:\Projects\AGY\stickman-engine\films\unsinkable\words.json : the real word timings.
6. D:\Projects\AGY\productions\unsinkable\DESIGN.md : cast (section 2), set (section 3), card layout (section 4).
7. D:\Projects\AGY\stickman-engine\films\unsinkable\cards.json : the cards, final.
8. Working examples: films/uns-c2/film.json and src/sets/liner.js (zones, anchors, props, anims, ride seats, cameras that work; test/uns-c2/PLAN.md has framing numbers), films/uns-c1/film.json (the cast pieces: stewcap, stewbun, officercap, brush (the toothbrush, a face-key extra; never use the extra "toothbrush": that is a moustache), baby, lifebelt, brushteeth, cradle, swim, jump, sick, wet), films/lightning/film.json (a finished film in this look: root keys, look, captions, cards, shot shapes, frame-0 rules).
</read_first>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\unsinkable\film.json: root keys as films/lightning/film.json (slug "unsinkable", fps 30, 1080 x 1920, duration 57.4 if lightning has that key; "audio": {"vo": "films/unsinkable/audio/vo.wav", "mix": "films/unsinkable/audio/mix.wav"}; "captions" exactly as lightning's), "look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }, "cards": the array in cards.json verbatim, "cast" with every id in DESIGN.md section 2, "shots" s01 to s29 per SHOTLIST.md. Shot 29 ends at 57.4.
2. Frame 0 (shot 1) reads at once: Violet in the drifting lifeboat in front of the spinning propellers, HP bar low.
3. Word-timed actions per SHOTLIST.md (2 to 4 frames before the word). Every shot shows what the narration says at that moment.
4. Learned from the last films, do these: never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band) and no card there; a character in a WS is at least 90 px of head diameter, or the shot is about the set and no face needs to read; readable text sits inside the frame with an 8 % margin; continuous joins copy the previous shot's rendered final camera state including drift; something moves in every frame (drift on every camera); faces change at least 3 times per second on characters in MS or closer; actors face +z, so the camera sits on the +z side of anyone whose face must read; cards sit at y 0.04 to 0.32, so keep faces and the subject below y 0.33 of the frame while a card shows.
5. sfx: only names from NAMES.md's sfx section; at most 8 hits per 10 s. Use splash on the jump, a boom on the mine, thud on the keel, level_up (or the closest) on the stat cards at 14.35, 42.55 and 53.9, coins-free.
6. Framing table for every shot in D:\Projects\AGY\stickman-engine\test\unsinkable\PLAN.md (subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px = 0.5 / (2 d tan(fov/2)) * 1920, line-of-sight check, card-overlap check).
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/unsinkable/film.json and test/unsinkable/PLAN.md. DO NOT edit any source file, cards.json or words.json. DO NOT change narration or shot order. DO NOT run any command.
</constraints>

<self_check>
1. 29 shots, contiguous, shot 29 ends at 57.4; the timing table.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face or card in the caption band; text fits.
4. Each word-timed action's frame against its word's onset frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frame 0 and the middle frame of every shot.
</output_contract>
```
