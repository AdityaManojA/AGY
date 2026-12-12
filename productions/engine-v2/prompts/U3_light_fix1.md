# JOB U3 fix 1: lighting QA fixes (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Last run you added the warm-day, night-lanterns, night-meadow, fog-night, fog-day and dawn presets and the "title" card. The orchestrator rendered films/u3-light. night-lanterns on street, night-meadow, fog-day, dawn and the title card look right; keep them. Fix the five problems below and nothing else.
Writes allowed only in: src/light/presets.js, src/light/env.js, films/u3-light/film.json, test/u3-light/PLAN.md, and for finding 3 only, the one file that creates the ink outline / contour material (find it by reading src/characters/Character.js, src/characters/shapes.js and src/materials/*.js; change only that material's fog handling).
</role>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with exact paths. Do not list folders. The orchestrator renders after you finish.
Read first: src/light/presets.js, src/light/env.js, films/u3-light/film.json. Reference stills: D:\Projects\AGY\productions\engine-v2\refs\t_1.jpg (warm day), t_29.jpg and t_36.jpg (night and fog).
</tools>

<qa_findings>
Rendered frames 15, 70, 87, 112, 157, 202, 247, 292 of u3-light:
1. warm-day (frame 15, pisa): reads flat and washed out, close to plain white noon. There is no golden feel. Compare t_1.jpg: a warm low-ish sun from one side, shadows tinted warm brown not grey, a slightly warmer sky, light ground with visible warm-cool contrast. Keep the white head readable (luma >= 215) but clearly golden.
2. fog-night (frame 247, street avenue): the frame is the character on a flat dark-blue field. Nothing else is visible, so it reads as empty. The street and tenements should show as soft silhouettes at 6 to 12 m, with lamps glowing through the fog as soft halos (a fogged sprite or glow per lamp is fine). Lower fog density or push its start out so the middle ground survives.
3. Ink outlines ignore fog (frame 70, fog-day, outback): the emus at 8 to 15 m have fogged fills but full-strength black outlines, so they look like hollow line drawings floating in mist. Outlines must fade with the same fog factor as the surfaces they belong to (fog: true on the outline material, or the equivalent in its shader). Change nothing else in that file.
4. Stars (frames 112, 157, 202): they read as big snowflakes: dense, all the same size, about 6 px wide on a 1080 frame. Make them smaller (1 to 3 px), fewer, with varied brightness, and fewer near the horizon.
5. night-lanterns on paris (frame 202): the bridge and plaza ground is bright near-white, which reads like a snowy day, not night. At night the ground should be dark blue-grey and lit only in warm pools under lamps and lanterns. Fix this in the preset (ambient and hemisphere levels, ground bounce), not in the paris set file.
</qa_findings>

<done_when>
All files written. Reply with what you changed per finding, anything not done, and the exact list of files you changed.
</done_when>
```
