# JOB F: the whole "The Girl Who Fell" film.json (23 shots, 55.8 s) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, frame-0 rules, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\fell\SHOTLIST.md : the 23 timed shots. Anim times in it are FILM seconds: convert to shot-relative.
4. D:\Projects\AGY\stickman-engine\films\fell\NAMES.md : every name you may use. Use nothing that is not on it.
5. D:\Projects\AGY\stickman-engine\films\fell\words.json : the real word timings.
6. D:\Projects\AGY\productions\fell\DESIGN.md : cast (section 2), set (section 3), card layout (section 4).
7. D:\Projects\AGY\stickman-engine\films\fell\cards.json : the cards, final.
8. Working examples: films/fell-c2/film.json and src/sets/jungle.js (zones, anchors, props, anims, ride seats, cameras that work; test/fell-c2/PLAN.md has framing numbers), films/fell-c1/film.json (the cast pieces: blondebob, greybob, candybag, fuelcan, net, bruised, seatbelt, wade, pour, holdup, clutchshoulder, float), films/unsinkable/film.json (the last finished film in this exact format: root keys, look, captions, cards, shot shapes, frame-0 rules).
</read_first>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\fell\film.json: root keys as films/unsinkable/film.json (slug "fell", fps 30, 1080 x 1920, duration 55.8; "audio": {"vo": "films/fell/audio/vo.wav", "mix": "films/fell/audio/mix.wav"}; "captions" exactly as unsinkable's), "look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }, "cards": the array in cards.json verbatim, "cast" with every id in DESIGN.md section 2 (juliane uses hair blondebob, not the sidepart placeholder fell-c2 used), "shots" s01 to s23 per SHOTLIST.md. Shot 23 ends at 55.8.
2. Frame 0 (shot 1) reads at once: Juliane strapped in the seat row (seatbelt extra, wide eyes) falling through the storm clouds and rain, canopy below, HP bar at 60.
3. Word-timed actions per SHOTLIST.md (2 to 4 frames before the word). Every shot shows what the narration says at that moment.
4. Water: stream.wade cuts a standing actor at knee to thigh, river.swim at the waist; stand actors on those anchors in the stream and river shots so the water line reads. Use the float pose for swimming.
5. Tone: the deaths (around "Ninety-one people died. My mother was one of them.") get a quiet, slow shot: no shake, no sfx, no comic faces.
6. Learned from the last films, do these: never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band) and no card there; a character in a WS is at least 90 px of head diameter, or the shot is about the set and no face needs to read; readable text sits inside the frame with an 8 % margin; continuous joins copy the previous shot's rendered final camera state including drift; something moves in every frame (drift on every camera); faces change at least 3 times per second on characters in MS or closer; actors face +z, so the camera sits on the +z side of anyone whose face must read; cards sit at y 0.04 to 0.32, so keep faces and the subject below y 0.33 of the frame while a card shows.
7. sfx: only names from NAMES.md's sfx list; at most 8 hits per 10 s. whoosh on the fall, thunder on the lightning strike, splash when she enters the stream, drip or bubbles for water, levelUp on the stat cards at 3.35, 12.6, 30.6, 38.65 and 49.15 (not on MAGGOTS at 36.7: use groan or nothing), no coins.
8. Framing table for every shot in D:\Projects\AGY\stickman-engine\test\fell\PLAN.md (subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px = 0.5 / (2 d tan(fov/2)) * 1920, line-of-sight check, card-overlap check).
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/fell/film.json and test/fell/PLAN.md. DO NOT edit any source file, cards.json or words.json. DO NOT change narration or shot order. DO NOT run any command.
</constraints>

<self_check>
1. 23 shots, contiguous, shot 23 ends at 55.8; the timing table.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face or card in the caption band; text fits.
4. Each word-timed action's frame against its word's onset frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frame 0 and the middle frame of every shot.
</output_contract>
```
