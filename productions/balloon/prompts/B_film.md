# JOB B: film assembly part 2 (shots 13 to 23) (high)

```
<role>
You are the film's assistant director. You turn an approved shot list and word timings into film.json shots for this engine. You cannot see renders, so every camera is computed, never guessed.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7, including the framing rules 9 to 12). Rule 2 (the framing table) is mandatory.
2. D:\Projects\AGY\productions\emu-war\briefs\film.md : rhythm, ending, caption band, the film.json schema, shot sizes, lenses, camera rules.
3. D:\Projects\AGY\productions\balloon\SHOTLIST.md : the 23 timed shots. You build rows 13 to 23.
4. D:\Projects\AGY\stickman-engine\films\balloon\NAMES.md : every name you may use. Use nothing that is not on it. sfx names only from its sfx section.
5. D:\Projects\AGY\stickman-engine\films\balloon\words.json : the real word timings.
6. D:\Projects\AGY\productions\balloon\DESIGN.md : the cast (section 2) and set pieces (section 3).
7. Working examples: D:\Projects\AGY\stickman-engine\films\balloon-test\film.json, films\bal-c1\film.json, films\bal-c2\film.json (royal stand, kick, ouch, seats/ride, meadow, aerial), films\aeschylus\film.json (shot shapes, the loop ending in s25).
</read_first>

<context>
A 37.6-second comic history short in the engine's new glossy explainer look (look and cards are film-level; the other worker writes them). Another worker writes the header, the cards and shots 1 to 12 at the same time. Cast ids: guide, joseph, etienne, king, queen, pilatre, arlandes, prisoner.
</context>

<spec>
1. Write D:\Projects\AGY\stickman-engine\films\balloon\shots_b.json: a JSON array of shot objects (same shape as film.json "shots") for rows 13 to 23 only, ids "s13" to "s23".
2. Timing: the t0 values in SHOTLIST.md; shot 13 t0 = 18.92 exactly. Each t1 = the next shot's t0. Shot 23's t1 = 37.6.
3. Each row per the shot list: set "balloon", light "golden-hour", camera with "focus" when the background should blur.
   - Shot 20 is a flashback before takeoff: balloon tethered, animals in the basket, sheep kick and rooster ouch on the word.
   - Shot 21: animals hidden, pilatre and arlandes ride seats a and b.
4. Word-timed actions per SHOTLIST.md (2 to 4 frames before the word).
5. The ending: shot 23 ends on exactly the frame-0 state of shot 1: the camera (pos, target, mm, after drift), the balloon's rise state and sway, and the animals' peek state. The other worker writes shot 1 at the same time with: a rise anim starting before 0, the three animals peeked before 0, and a camera MS 40 mm slightly below and to the side of the basket. Compute a shot 23 that ends there: use the same anim lists time-shifted so their state at shot 23's last frame equals their state at shot 1's frame 0 (anims are pure functions of shot-relative time), and a crane that arrives at that camera with zero drift at the end. Write the exact frame-0 values you assumed in PLAN_B.md; the orchestrator reconciles them with shot 1 afterwards.
6. Learned from the last films, do these: never whip into a dark shot, dissolve instead; no face between y 1250 and 1440 px (the caption band); a character in a WS is at least 90 px of head diameter; continuous joins copy the previous shot's rendered final camera state including drift; something moves in every frame (drift on every camera); faces change at least 3 times per second on characters in MS or closer; each action lands 2 to 4 frames before its word; actors face +z, so the camera sits on the +z side of anyone whose face must read; the cards (SHOTLIST.md "Cards") sit at the top of the frame (y 0.10 to 0.30), so keep faces and the subject below y 0.32 of the frame while a card shows.
7. Framing table in D:\Projects\AGY\stickman-engine\test\balloon\PLAN_B.md (same columns as PLAN_A).
8. sfx: at most 8 hits per 10 s.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/balloon/shots_b.json and test/balloon/PLAN_B.md. DO NOT edit film.json, any source file or words.json. DO NOT run any command.
</constraints>

<self_check>
1. 11 shots, contiguous from 18.92, ending 37.6.
2. Every name used appears in NAMES.md.
3. Framing table complete; no face in the caption band.
4. Each word-timed action's frame against its word's onset frame; the last frame against frame 0.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: each word-timed action's frame and the final frame.
</output_contract>
```
