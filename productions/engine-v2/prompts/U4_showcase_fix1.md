# JOB U4 fix 1: the turnip is missing (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. You wrote films/v2-showcase last run, and it rendered well: dressed fairground, three clear characters, every expr reads, the light changes from warm-day to night-lanterns to fog-night to dawn, the title card and the single-word captions work. Keep all of that.
The one big problem: the story is "Who stole the GIANT turnip?" and there is no turnip in any frame. Fix that and nothing else.
Writes allowed only in: src/sets/dress.js (add one prop kind), films/v2-showcase/film.json, test/v2-showcase/PLAN.md.
</role>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with exact paths. Do not list folders. The orchestrator renders after you finish.
Read first: src/sets/dress.js (how story props such as "crates" and "lanterns" are built and placed), films/v2-showcase/film.json, test/v2-showcase/PLAN.md. If the engine already has a way for an actor to hold a prop, it will be in src/characters/Character.js or src/main.js; read them only to check that.
</tools>

<spec>
A. In src/sets/dress.js add a story prop kind "turnip": a cartoon turnip, low-poly flat-shaded, white-to-purple body (purple top third), a pointed tapering root and a tuft of 3 to 5 green leaves, with the same ink outline look as other props if they have one. Props entries may carry "scale" (default 1 = about 0.25 m tall) and an explicit "pos": [x, y, z] instead of area + count, so a single turnip can be placed exactly. Keep the existing prop kinds unchanged.
B. In films/v2-showcase/film.json:
   - s01 to s03 (fair, warm-day): one GIANT turnip (scale about 5, so about 1.2 m tall) on display on top of a crate or barrel next to the farmer, clearly in frame in the wide shot and visible behind or beside the farmer in his close-ups. Add a small rosette or ribbon if a simple shape does it; otherwise skip it.
   - s04 (midnight): the giant turnip still on its crate, lit by a lantern.
   - s05 (fog-night, rival close-up): the giant turnip in frame next to the rival or on the cart behind him, so it reads as "he is taking it".
   - s06 to s08 (dawn): on the same crate, a TINY turnip (scale about 0.4) where the giant one was, in frame in the reveal and visible in at least one close-up.
   Keep keepClear and cameraClear working; the turnip must not hide any face.
C. Update PLAN.md with the turnip positions per shot.
</spec>

<done_when>
All files written. Reply with what you changed, anything not done, and the exact list of files you changed.
</done_when>
```
