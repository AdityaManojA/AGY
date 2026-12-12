# JOB U3: more lighting moods and a title question card (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Our films use one even sunny look start to finish. The reference reel changes mood for the story: warm golden day, then a blue night lit by lanterns, then fog for the twist. It also keeps a title question on screen for the first seconds. Add both. Writes allowed only in the files listed under <files>.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md
2. D:\Projects\AGY\docs\research\REF_TRENCHES.md
3. Reference stills (copy light and text craft only): D:\Projects\AGY\productions\engine-v2\refs\t_1.jpg (title card), t_8.jpg and t_11.5.jpg (warm day), t_29.jpg (night meadow), t_36.jpg and t_41.jpg (night, lanterns), t_25.jpg (fog). Our current look: refs\ours_pisa.jpg.
4. src/light/presets.js (all presets, PRESET_NAMES, applyPreset), src/light/env.js, src/cards.js (CARD_KINDS and how 'panel' draws), src/captions.js, src/main.js (how shot.light and film cards are applied).
</read_first>

<files>
src/light/presets.js, src/light/env.js, src/cards.js, films/u3-light/, test/u3-light/. Nothing else.
</files>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools, with the exact paths given here. Do not try to list folders. The orchestrator runs validation and renders after you finish and will send fixes.
Engine files you may need: src/materials/gloss.js, src/materials/painted.js, src/core/time.js (rng), src/core/timeline.js (validateFilm), src/main.js, src/sets/index.js, src/cards.js, src/captions.js, src/light/presets.js, src/light/env.js, src/characters/{Character,faces,hairHatsProps,poses,shapes}.js, src/sets/{pisa,outback,greece,manhattan}.js, films/manhattan-test/film.json, test/manhattan-test/PLAN.md, films/pisa/film.json.
</tools>

<resume>
An earlier run of this exact job was cut off by a quota limit partway through. Some of your files are already written (for this job see git-visible changes in the files under <files>, e.g. src/sets/dress.js, src/materials/ground.js, src/characters/faces.js, src/light/env.js). Read those files first, keep what is correct, and finish only what is missing from the spec. Do not start over.
</resume>

<spec>
Keep every existing preset and card kind unchanged. Only add.

A. New presets:
   "warm-day": low-ish golden sun from one side, long soft shadows, warm bounce, slightly hazy distance, saturated but not orange-washed. Characters' white heads must stay white-ish.
   "night-lanterns": deep blue sky and ambient, moon rim light, and support for warm point lights: any object in the scene with userData.lantern = true (or named lantern*) gets a warm small PointLight with soft falloff (cap at 8 lights, nearest to camera wins, deterministic). Faces must stay readable.
   "night-meadow": cooler, moonlit, darker ground, stars optional.
   "fog-night" and "fog-day": thick scene fog that hides the background after ~8 to 12 m, with a gentle drifting fog-sheet layer (deterministic from frame time).
   "dawn": pink-orange low light, for endings.
B. Per-shot light already exists; also allow a light change inside a long continuous shot only if cheap (optional; say if skipped).
C. Card kind "title": a question/headline at the top third (centre ~ y 0.2 of height), bold white text with a dark outline and soft shadow, wraps to max 2 lines, max width 0.86 of frame, one word may be highlighted in yellow via {curly braces}, fades out over 6 frames at t1. Safe from the IG top bar. Example: { "t0": 0, "t1": 5.5, "kind": "title", "text": "Why were trenches {NEVER} straight?" }. Must not collide with captions at 70.5%.
D. films/u3-light/film.json + test/u3-light/PLAN.md: 7 shots, about 1.5 s each, one per new preset on existing sets (put 3 to 5 lantern-tagged objects in the night shots by any means that does not edit set files, e.g. a set option or a film-level prop list if one exists; if none exists, say so and test lanterns via whatever set already has lamps), with a stickman at medium distance in each, plus the title card on the first two shots. Captions off.
</spec>

<done_when>
All files written. Reply with: what you added (names, film.json fields), anything not done, and the exact list of files you created or changed. The orchestrator will validate and render.
</done_when>
```
