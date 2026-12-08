# JOB B: film assembly part 2 (shots 12 to 22) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json shots for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including the framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, ending, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\chaplin\SHOTLIST.md : the 22 timed shots. You build rows 12 to 22. Anim times in it are FILM seconds: convert to shot-relative.
4. D:\Projects\AGY\stickman-engine\films\chaplin\NAMES.md : every name you may use. Use nothing that is not on it. sfx names only from its sfx section.
5. D:\Projects\AGY\stickman-engine\films\chaplin\words.json : the real word timings.
6. D:\Projects\AGY\productions\chaplin\DESIGN.md : the cast (section 2) and the set (section 3).
7. Working examples: D:\Projects\AGY\stickman-engine\films\chap-c2\film.json (the gameshow set, its anchors, props and anims, cameras that work), films\chap-c1\film.json (the cast, the timed rage face, the cane), films\arch\film.json (a finished film in this look: root keys, look, cards, captions, shot shapes), films\balloon\film.json (a finished film with a frame-0 loop ending in its last shot) (a finished film in this look).
</read_first>

<context>
A 44.8-second comic history matchup (Hitler vs Chaplin in a made-up TV Hitler-impression contest) in the engine's glossy explainer look (look and cards are film-level; the other worker writes them). Mock Hitler, never glorify him; no Nazi symbols; no Holocaust jokes. Another worker writes the header, the cards and shots 1 to 11 at the same time. Cast ids: hitler, chaplin, judge, babyc, babyh.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\chaplin\shots_b.json: a JSON array of shot objects (same shape as film.json "shots") for rows 12 to 22 only, ids "s12" to "s22".
2. Timing: the t0 values in SHOTLIST.md; shot 12 t0 = 21.92 exactly. Each t1 = the next shot's t0. Shot 22's t1 = 44.8.
3. Each row per the shot list: set "gameshow", light per SHOTLIST.md (use what films/chap-c2 uses for each zone), camera with "focus" when the background should blur. State carries across stage shots: confetti only from shot 18 on; globe popped (hidden) for hitler after shot 17; hitler's rage face from shot 10 can return in 20 and 21.
4. Word-timed actions per SHOTLIST.md (2 to 4 frames before the word).
5. The ending: shot 22 ends on exactly the frame-0 state of shot 1 (camera pos, target, mm after drift; every actor's position, pose and face; spot on the mic; no globes, no confetti). The other worker writes shot 1 at the same time: a WS 28 mm from the stage.wide side with both contestants at stage.left and stage.right, hitler armscrossed with angryv brows, chaplin stand with smug face, spot on the mic. Compute a crane that arrives at that camera with zero drift on the last frame; write the frame-0 values you assumed in PLAN_B.md; the orchestrator reconciles them with shot 1 afterwards.
6. Learned from the last films, do these: never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band); a character in a WS is at least 90 px of head diameter, or the shot is about the set and no face needs to read; continuous joins copy the previous shot's rendered final camera state including drift; something moves in every frame (drift on every camera); faces change at least 3 times per second on characters in MS or closer; each action lands 2 to 4 frames before its word; actors face +z, so the camera sits on the +z side of anyone whose face must read; the cards (SHOTLIST.md "Cards") sit at the top of the frame (y 0.10 to 0.30), so keep faces and the subject below y 0.32 of the frame while a card shows.
7. Framing table in D:\Projects\AGY\stickman-engine\test\chaplin\PLAN_B.md (same columns as PLAN_A: subject, anchor, world position, head centre height, camera pos and target, distance, mm, predicted head diameter px, line-of-sight check, card-overlap check).
8. sfx: at most 8 hits per 10 s.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/chaplin/shots_b.json and test/chaplin/PLAN_B.md. DO NOT edit film.json, any source file or words.json. DO NOT run any command.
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
