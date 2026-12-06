# FIX F4: film framing (after J5 gate)

Model: `gemini-4-hydrogen-medium`. Folder: `D:\Projects\AGY\stickman-engine`.

```
<role>
You are the film's assistant director. You wrote films/plimsoll-demo/film.json without being able to see it. The orchestrator rendered it. Several cameras miss their subject. Re-aim them by computation, not by guess.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules and the reply shape.
2. D:\Projects\AGY\Inbounds\runs\stickman-demo\SCRIPT.md : section 4, what each shot must show.
3. D:\Projects\AGY\stickman-engine\films\plimsoll-demo\film.json : your film.
4. Anchors and geometry: src\sets\harbour.js (anchors object near line 831, ship and funnel positions, the office facade), src\sets\inserts.js (hall and office-desk anchors, lectern position), src\characters\Character.js (character height H and head centre height above the feet).
5. Camera: src\camera\rig.js (how move presets fill arrive and drift; revealPullback and revealFrom).
6. Captions: src\captions.js line 29. Timeline: src\core\timeline.js PROP_ANIM_KEYS near line 40.
7. Images. Look at each:
   - D:\Projects\AGY\stickman-engine\test\j5\gate\sheet.jpg : the whole film, every 12th frame (0.4 s), with captions.
   - test\j5\gate\f00000.png, f00084.png, f00207.png, f00324.png, f00389.png : full frames of the faults below.
</read_first>

<faults>
F4.1 s01 (hook, frame 0). The owner is on the dock but the sinking ship is not in frame. Frame 0 must show both: the owner mid-gesture in the foreground and the stern half under water behind him. Also frame 0 has no caption.
F4.2 s03 (overloaded, rotten, ships). The camera looks at the base of the funnel and a bare deck; the dockers are tiny at the edge of frame and no crate landing is visible. The three crate landings and both dockers must be clearly in frame.
F4.3 s06 (stubborn politician). The mp is never on screen: the frames show an empty lectern from behind. The mp must stand at the lectern facing the camera, face clear of the caption band, and slam it on "stubborn".
F4.4 s08 (the law forgot to say where. So they painted). Two seconds of a plain beige wall: the camera is pressed against the funnel or the ship's superstructure. The shot must show the ship's side with the brush mark from s07 and the dockers looking for where to paint, per SCRIPT.md.
F4.5 s09 end. The reveal reaches the funnel mark at frame 372, then the camera ends on a red brick wall filling the frame (frame 384 to 389). The last 0.4 s must be the widest view: the whole ship with the mark on the funnel, owner and mp visible, mp shock face held.
</faults>

<spec>
1. For every shot (all nine, not only the faulty ones), write in test/j5/PLAN.md a "Fix F4" table: subject, subject anchor and world position, head centre y in world (anchor y + head height from Character.js), camera to.pos and to.target, distance, mm, predicted head diameter px = 0.5 / (2 * d * tan(fov/2)) * 1920, and a line-of-sight check: list every set object between camera and subject using positions from harbour.js / inserts.js, and move the camera if any blocks it.
2. Camera target is always the subject's head centre (or the prop's centre for inserts). Camera stays outside every solid object: state its clearance from the nearest wall, funnel, hull or deck in metres (at least 0.5 m).
3. Fix F4.1 to F4.5 in films/plimsoll-demo/film.json, keeping all timings, transitions, word-timed actions and continuous joins (re-derive arrive.from with joinContinuous logic where a changed shot is the source of a continuous join).
4. Caption at frame 0: in src/captions.js line 29 make the first card start at frame 0 (other cards keep the minus-one-frame rule). In src/core/timeline.js add 'n' to PROP_ANIM_KEYS. Those two lines are the only edits outside film.json.
</spec>

<constraints>
DO write only: films/plimsoll-demo/film.json, test/j5/PLAN.md (append), the one line in src/captions.js, the one key in src/core/timeline.js.
DO NOT change narration, words.json, shot order, timings of word-timed actions, or any other source file. DO NOT run any command.
</constraints>

<self_check>
1. The nine-row table from spec 1.
2. For F4.1 to F4.5, what is now in frame and why the arithmetic says so.
3. Continuous joins s02, s05, s08 still match.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 0, 98, 207, 324, 389.
</output_contract>
```
