# JOB J2: the 1904 marathon film (high)

```
<role>
You maintain the stickman engine in /Users/aditya/Desktop/Projects/AGY/stickman-engine (this Mac; older docs say D:\Projects\AGY\..., which is the same tree at /Users/aditya/Desktop/Projects/AGY/...). Write the full film for the 51 s short "The 1904 Olympic Marathon" on the stlouis set you built (src/sets/stlouis.js). Writes allowed only in films/marathon-1904/film.json (new) and test/marathon-1904/PLAN.md (new). Do not edit words.json, make_vo.py or audio/. If the film exposes a real bug in stlouis.js, you may make a small fix there and list it.
</role>

<read_first>
1. /Users/aditya/Desktop/Projects/AGY/productions/stickman-demo/prompts/_COMMON.md (read its D:\Projects\AGY\ paths as /Users/aditya/Desktop/Projects/AGY/)
2. /Users/aditya/Desktop/Projects/AGY/productions/marathon-1904/SCRIPT.md (script, characters, shot and look plan)
3. /Users/aditya/Desktop/Projects/AGY/docs/research/REF_TRENCHES.md section 4 (the checklist this film must pass)
4. films/marathon-1904/words.json (word timings; the voice is films/marathon-1904/audio/vo.wav, 51.0 s), films/molasses/film.json and films/citicorp/film.json (top-level fields, audio, captions, cards, cast, shots), films/v2-showcase/film.json (expr, setOpts.dress with keepClear and cameraClear, title card, light presets), films/j1-stlouis/film.json and test/j1-stlouis/PLAN.md (stlouis setOpts: car, dust, bucket, and the anchors), top comments of src/sets/stlouis.js, src/characters/faces.js, src/characters/poses.js, src/characters/hairHatsProps.js and src/sets/dress.js.
</read_first>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with the exact paths given here. Do not list folders. The orchestrator validates and renders after you finish and will send fixes.
</tools>

<beats>
Sentence timings from words.json (seconds):
 0.2-1.9 St. Louis, 1904. | 2.2-4.9 Otto stood by the only well on the Olympic marathon route. | 5.2-6.0 Twelve miles in. | 6.3-6.9 One bucket.
 7.2-8.3 It was ninety degrees. | 8.6-12.8 The roads were dirt, and cars full of officials drove ahead of the runners, raising dust. | 13.1-15.3 The organiser kept water scarce on purpose. | 15.6-17.0 He wanted to study dehydration.
 17.3-19.3 At mile nine, Fred Lorz got a cramp. | 19.6-20.8 So he climbed into a car.
 21.1-25.0 A Cuban postman, Félix Carvajal, had lost his money gambling on the way. | 25.3-28.9 He ran in cut-off trousers, stopped to eat apples from an orchard, and took a nap. | 29.2-30.2 He still came fourth.
 30.5-32.4 Lorz's car broke down at mile nineteen. | 32.7-35.7 He hopped out, jogged into the stadium, and was cheered as the winner. | 36.0-37.1 Then someone saw the car.
 37.4-41.7 The real winner, Thomas Hicks, was fed rat poison mixed with brandy by his own trainers. | 42.0-43.9 Then they practically carried him over the line.
 44.2-45.9 Fourteen of thirty-two runners finished. | 46.2-47.5 Otto still had a full bucket. | 47.8-48.7 Nobody had stopped. | 49.0-50.7 Send this to the friend who takes shortcuts.
</beats>

<spec>
A. About 20 to 24 shots covering 0 to 51.0 s with no gaps, cutting on the beat boundaries above; most shots 1.5 to 3 s. At least 60% medium or close shots where a face is a third of the frame. Wide shots only to set the place, the dust and the stadium.
B. Cast with fixed looks all film: Otto (farm boy, straw hat, overalls or a plain shirt, holding or standing by his bucket), Fred Lorz (runner vest with number 31, cheeky), Félix Carvajal (beret, long trousers cut off at the knee, moustache), Thomas Hicks (runner vest number 20), the organiser (suit, bowler hat, clipboard, stern), 2 trainers (bowler hats), a driver and 1 or 2 officials in the car, a few other runners, and the stadium crowd. Every shot sets an "expr" that fits the beat (Otto hopeful, then puzzled, then flat at the end; Lorz pained at the cramp, sly in the car, beaming at the stadium, caught when the car is seen; Carvajal cheerful, sleepy; Hicks dazed; the organiser smug). No neutral faces.
C. Story pictures: Otto at the well with the bucket (title card on top); a sign or card "MILE 12"; the heat (a sun-baked wide, heat haze, a runner wiping his brow); cars of officials in front of runners kicking up dust onto them (runners coughing); the organiser holding his clipboard next to a "NO WATER" feel (a padlocked or covered water barrel is fine); Lorz clutching his leg at "got a cramp"; Lorz waving from the car seat as it passes the runners; Carvajal running in cut-off trousers, then reaching for apples, then asleep against the orchard tree (sleepy expr); a "4th" card at "came fourth"; the car "broken" with steam and Lorz hopping out; Lorz jogging over the finish line with the crowd cheering and arms up; at "someone saw the car" a cut to an official pointing and Lorz caught; Hicks swaying with the two trainers holding a small brown bottle to him; the trainers half-carrying Hicks over the line, his feet barely touching; a card "14 / 32 finished"; the end mirrors the opening shot exactly (same camera and anchor), Otto by the full bucket (bucket "full"), road empty.
D. Light: the hottest preset in src/light/presets.js for the road (dust 0.4 to 0.8 there), a dappled shade feel for the orchard nap, bright day for the stadium. Keep faces readable.
E. Title card on 0 to 5 s: "The worst {OLYMPIC} race ever run". Captions on from the words, as in molasses, kept clear of the title card. Optional stat cards: "90°F" at 7.2-8.3 s, "MILE 9" at 17.3-19.3 s, "4th" at 29.2-30.2 s, "14 / 32" at 44.2-45.9 s.
F. Every road shot uses setOpts.dress on dirt with stones, grass tufts and leaves; stadium shots on the track. keepClear at every actor's feet and cameraClear at every camera; set car / dust / bucket for each beat.
</spec>

<done_when>
All files written. Reply with the shot list (id, time range, shot size, what is in frame, expr, light), anything not done, and the exact list of files you created or changed.
</done_when>
```
