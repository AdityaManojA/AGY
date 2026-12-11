# JOB M2: the Molasses Flood film (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Write the full film for the 54 s short "The Molasses Flood" on the northend set you built and fixed (src/sets/northend.js). Writes allowed only in films/molasses/film.json (new) and test/molasses/PLAN.md (new). Do not edit words.json or audio/. If the film exposes a real bug in northend.js, you may make a small fix there and list it.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md
2. D:\Projects\AGY\productions\molasses\SCRIPT.md (script, characters, shot and look plan)
3. D:\Projects\AGY\docs\research\REF_TRENCHES.md section 4 (the checklist this film must pass)
4. films/molasses/words.json (word timings; the voice is films/molasses/audio/vo.wav, 53.7 s), films/citicorp/film.json and films/pisa/film.json (top-level fields, audio, captions, cards, cast, shots), films/v2-showcase/film.json (expr, setOpts.dress with keepClear and cameraClear, title card, light presets), films/m1-northend/film.json and test/m1-northend/PLAN.md (northend setOpts: tank, wave, after, and the anchors), top comments of src/characters/faces.js and src/sets/dress.js.
</read_first>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with the exact paths given here. Do not list folders. The orchestrator validates and renders after you finish and will send fixes.
</tools>

<beats>
Sentence timings from words.json (seconds):
 0.0-1.7 Boston, 1919. | 2.5-5.6 Pasquale held a tin cup under the biggest tank in town. | 6.1-6.6 Free molasses. | 7.2-8.0 It dripped from the seams. | 8.6-9.3 Kids came with buckets.
 9.9-12.6 five stories tall, over two million gallons. | 13.2-13.8 And it groaned. | 14.3-15.3 Neighbours heard it creak at night.
 16.1-17.1 January fifteenth. | 17.2-18.9 After a freezing week, a warm day. | 19.3-21.3 Just after noon, a sound like machine-gun fire. | 21.9-22.7 The rivets were popping.
 23.2-28.0 A brown wave, about twenty-five feet high, ran down Commercial Street at thirty-five miles an hour. | 28.4-30.3 It crushed houses and bent the elevated railway. | 30.9-34.2 Twenty-one people died, and the cold syrup set like glue around the rescuers.
 34.7-35.5 So why did it burst? | 36.0-37.3 The man in charge wasn't an engineer. | 37.8-38.9 He was the company's treasurer. | 39.4-41.2 He tested the tank with six inches of water. | 41.7-44.5 And when it leaked, he had it painted brown, so the leaks wouldn't show.
 45.0-47.9 After the trial, states across America got stricter building codes. | 48.5-49.4 Pasquale kept his cup. | 49.8-50.7 He never filled it again. | 51.3-52.6 Send this to the friend who ignores leaks.
</beats>

<spec>
A. About 20 to 24 shots covering 0 to 53.7 s with no gaps, cutting on the beat boundaries above; most shots 1.5 to 3 s. At least 60% medium or close shots where a face is a third of the frame. Wide shots only to set the place, show the tank's scale and the wave.
B. Cast with fixed looks all film: Pasquale (kid, blue shirt, cap, tincup prop always in hand), the treasurer (suit, round glasses, moustache, smug), a neighbour (apron, moustache), plus 2 or 3 extra kids with buckets and a few bystanders. Every shot sets an "expr" that fits the beat (Pasquale happy, then curious at the groan, shocked at the rivets, scared running, sad after; treasurer smug, then caught). No neutral faces.
C. Story pictures: drips into the cup; kids with buckets under the seams; the tank's scale with tiny people; night shot with the neighbour in a window hearing it creak (night-lanterns); a calendar or sign card "JAN 15, 1919"; the rivets popping; the wave down Commercial Street with a runner in front; houses crushed and the bent railway girder; at "twenty-one people died" a quiet, sad close-up of Pasquale and the neighbour in the brown aftermath (no bodies, no gore); a rescuer stuck to the knees in syrup at "set like glue"; at "so why did it burst?" a push-in on the burst tank; the treasurer holding a ruler in a tank with a thin layer of water at "six inches"; the treasurer with a paint brush painting a leak brown; a stack of law books or a gavel and a "BUILDING CODE" card at "stricter building codes"; the end mirrors the opening shot exactly (same camera and anchor), with Pasquale holding the empty cup under the gone tank.
D. Light: warm-day for 0 to 9.3 s; dusk then night-lanterns for 9.9 to 15.3 s; dawn or warm-day for 16.1 s onward through the wave; fog-day for the aftermath at 30.9 to 34.2 s (keep the brown readable); warm-day for the explanation; dawn for the ending.
E. Title card on 0 to 5 s: "Why did a {SYRUP} wave flatten Boston?". Captions on from the words, as in citicorp, kept clear of the title card. Optional stat cards: "2,300,000 gallons" at 9.9 to 12.6 s, "35 mph" at 23.2 to 28.0 s, "6 inches" at 39.4 to 41.2 s.
E2. Wave shots: the wave reads as a dark-brown wall with debris (see D:\Projects\AGY\stickman-engine\out\m1c\frames\f00155.png), but its top edge is flat. Frame wave shots low and looking up so the top edge and its curl are in frame against the sky, with a scared runner close to camera, and animate the wave progress (from/to) across the shot so it visibly advances.
F. Every shot uses setOpts.dress on cobble or dirt with crates, barrels, leaves and street clutter, keepClear at every actor's feet and cameraClear at every camera, and the right tank / wave / after setOpts for that beat.
</spec>

<done_when>
All files written. Reply with the shot list (id, time range, shot size, what is in frame, expr, light), anything not done, and the exact list of files you created or changed.
</done_when>
```
