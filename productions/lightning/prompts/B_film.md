# JOB B: film assembly part 2 (shots 12 to 21) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json shots for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including the framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, ending, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\lightning\SHOTLIST.md : the 21 timed shots. You build rows 12 to 21. Anim times in it are FILM seconds: convert to shot-relative.
4. D:\Projects\AGY\stickman-engine\films\lightning\NAMES.md : every name you may use. Use nothing that is not on it. sfx names only from its sfx section.
5. D:\Projects\AGY\stickman-engine\films\lightning\words.json : the real word timings.
6. D:\Projects\AGY\productions\lightning\DESIGN.md : the cast (section 2) and the set (section 3).
7. Working examples: D:\Projects\AGY\stickman-engine\films\light-c2\film.json (the shenandoah set, its zones, anchors, props (bolt, flash, rain, cloud, truck, bear) and anims, cameras that work), films\light-c1\film.json (the cast, the timed onfire/singed/smoke faces, brows none, the held props, and the hpbar, stat and float cards), films\arch\film.json (a finished film in this look: root keys, look, cards, captions, shot shapes), films\balloon\film.json (a finished film with a frame-0 loop ending in its last shot) (a finished film in this look).
</read_first>

<context>
A 45.9-second true comic-history short in the engine's glossy explainer look, styled like a LitRPG game: park ranger Roy Sullivan narrates in first person how he was struck by lightning seven times (1942 to 1977) and survived; a game HUD sits over the film (a persistent HP bar that drains one strike at a time, item/class/achievement cards, floating damage numbers, strike badges). Cold open mid-climax at 1 HP; the last frame is a white lightning flash that loops into frame 0. No narrator on screen besides Roy. Another worker writes the header, the cards and shots 1 to 11 at the same time (look and cards are film-level; the other worker writes them). Cast ids: roy, boss, ranger2, ranger3.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\lightning\shots_b.json: a JSON array of shot objects (same shape as film.json "shots") for rows 12 to 21 only, ids "s12" to "s21".
2. Timing: the t0 values in SHOTLIST.md; shot 12 t0 = 23.03 exactly. Each t1 = the next shot's t0. Shot 21's t1 = 45.9.
3. Each row per the shot list: set "shenandoah", light "storm" (or what films/light-c2 uses for each zone), camera with "focus" when the background should blur. State carries across shots: rain in every outdoor shot; onfire, singed, smoke and brows none per the shot list.
4. Word-timed actions per SHOTLIST.md (2 to 4 frames before the word).
5. The ending: shot 21 ends on a full-frame white flash (bolt strike on roy plus flash on at 45.70 running to the last frame), which hands over to shot 1's frame 0 (the same flash fading on roy at road.shoulder, MS, onfire). Keep roy at road.shoulder in shot 21 with a camera close to shot 1's (a MS 35 to 40 mm on the +z side); write the values you assumed in PLAN_B.md; the orchestrator reconciles them with shot 1 afterwards.
6. Learned from the last films, do these: never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band); a character in a WS is at least 90 px of head diameter, or the shot is about the set and no face needs to read; continuous joins copy the previous shot's rendered final camera state including drift; something moves in every frame (drift on every camera); faces change at least 3 times per second on characters in MS or closer; each action lands 2 to 4 frames before its word; actors face +z, so the camera sits on the +z side of anyone whose face must read; the cards (SHOTLIST.md "Cards") sit at the top of the frame (y 0.10 to 0.30), so keep faces and the subject below y 0.32 of the frame while a card shows.
7. Framing table in D:\Projects\AGY\stickman-engine\test\lightning\PLAN_B.md (same columns as PLAN_A: subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px, line-of-sight check, card-overlap check).
8. sfx: at most 8 hits per 10 s.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/lightning/shots_b.json and test/lightning/PLAN_B.md. DO NOT edit film.json, any source file or words.json. DO NOT run any command.
</constraints>

<self_check>
1. 11 shots, contiguous from 21.92, ending 44.8.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face in the caption band.
4. Each word-timed action's frame against its word's onset frame; the last frame against shot 1's frame 0.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: each word-timed action's frame and the last frame.
</output_contract>
```
