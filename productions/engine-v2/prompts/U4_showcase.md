# JOB U4: one showcase scene using the whole upgrade (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Three upgrades just landed: new faces/presets and character looks (U1, src/characters/faces.js "expr" presets), set dressing (U2, src/sets/dress.js via setOpts.dress) and new light presets plus a "title" card (U3). Prove they work together in a 12-second showcase that looks like a frame from the reference reel's craft. Writes allowed only in films/v2-showcase/ and test/v2-showcase/, plus small bug fixes in the U1/U2/U3 code if the showcase exposes a bug (list each fix).
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md
2. D:\Projects\AGY\docs\research\REF_TRENCHES.md (section 4 is the checklist this film must pass)
3. Reference stills: D:\Projects\AGY\productions\engine-v2\refs\*.jpg (ours_pisa.jpg is the "before").
4. films/u1-faces, films/u2-dress, films/u3-light and their test/*/PLAN.md, plus the top comment of src/characters/faces.js and src/sets/dress.js.
</read_first>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools, with the exact paths given here. Do not try to list folders. The orchestrator runs validation and renders after you finish and will send fixes.
Engine files you may need: src/materials/gloss.js, src/materials/painted.js, src/core/time.js (rng), src/core/timeline.js (validateFilm), src/main.js, src/sets/index.js, src/cards.js, src/captions.js, src/light/presets.js, src/light/env.js, src/characters/{Character,faces,hairHatsProps,poses,shapes}.js, src/sets/{pisa,outback,greece,manhattan}.js, films/manhattan-test/film.json, test/manhattan-test/PLAN.md, films/pisa/film.json.
</tools>

<notes_from_qa>
All three upgrades passed render QA after one fix round each. Things learned that this film must follow:
- Face keyframes take "expr" (now allowed by src/core/timeline.js FACE_KEYS) plus optional eyes/brows/mouth/extras overrides.
- setOpts.dress takes keepClear [[x,z,r]] around actors' feet AND cameraClear [[x,z,r]] at each shot's camera x,z (r 1.6, or 2.2 for low shots); without cameraClear, wheat, rocks or pins can fill the bottom of the frame.
- Shots are about 1.5 s with dissolves; check the camera and dress of every shot, not just the first.
- Do not use mud ground (its ruts still render as straight grey lines); dirt, grass and cobble look good.
</notes_from_qa>

<spec>
films/v2-showcase/film.json, 8 shots, 12 s, no audio needed, captions off except a few single bold words (use the existing caption mechanism with a stub words list if needed; skip if it needs audio).
Story (ours, not the reference's): a farmer stickman proudly shows a giant prize turnip at a village fair; a rival sneers; the night after, the rival sneaks in with a lantern; fog; morning reveals the turnip replaced by a tiny one; farmer is furious, rival smug.
- Title card on the first 2.5 s: "Who stole the {GIANT} turnip?"
- At least 5 of 8 shots are medium or close: a face fills a third of the frame height. 3 distinct characters with fixed looks throughout.
- Every shot uses an "expr" preset that fits the beat (proud, smug, asleep/sneaky, scared, furious...).
- Every shot is dressed: grass, flowers, stones, crates, lanterns; feet never buried.
- Light: warm-day for the fair, night-lanterns for the theft, fog-night, dawn for the reveal.
- Use any existing set that fits a rural fair (outback, pisa plaza, greece...) and setOpts; do not create a new set file.
</spec>

<done_when>
All files written. Reply with: what you added (names, film.json fields), anything not done, and the exact list of files you created or changed. The orchestrator will validate and render.
</done_when>
```
