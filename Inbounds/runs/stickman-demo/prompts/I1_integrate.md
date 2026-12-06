# JOB I1: integrate the module requests into the core

Model: `gemini-4-hydrogen-medium`. Folder: `D:\Projects\AGY\stickman-engine`. Runs alone, before J5.

```
<role>
You are the engine's integrator. Three module workers each listed changes they needed in core files they were not allowed to edit. Apply them, exactly and minimally.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules and the reply shape.
2. D:\Projects\AGY\stickman-engine\src\main.js (all), src\core\timeline.js (all), src\core\renderer.js (lines 120 to 203), tools\capture.mjs (lines 60 to 110).
3. To confirm method names exist before calling them: src\characters\Character.js (talk, impact, leap, holdFrom, setPose), src\sets\harbour.js (applyProps, the returned object), src\light\presets.js (update on the returned preset), src\camera\rig.js (subframes export), src\camera\transitions.js (validateContinuous or joinContinuous export).
</read_first>

<requests>
R1 (from J2, characters). timeline.js: ACTOR_KEYS gains 'talk', 'impacts', 'leaps', 'holds'. main.js drawShot, for each actor: register every pose of the shot, not only the current one, and trigger the extra actions:
  for (const p of actorSpec.poses || []) char.setPose(p.pose, { at: shot.f0 + Math.round(p.t * film.fps) });
  for (const tk of actorSpec.talk || []) char.talk(shot.f0 + Math.round(tk.t0 * film.fps), shot.f0 + Math.round(tk.t1 * film.fps));
  for (const im of actorSpec.impacts || []) char.impact(shot.f0 + Math.round(im * film.fps));
  for (const lp of actorSpec.leaps || []) char.leap(shot.f0 + Math.round(lp * film.fps));
  for (const hd of actorSpec.holds || []) char.holdFrom(shot.f0 + Math.round(hd.t * film.fps), Math.round(hd.frames ?? hd.dur * film.fps));
  First check how setPose stores poses: if calling it for every pose each frame would reset state or stack duplicates, register the schedule once per character per shot instead, and say which you did.
R2 (from J3, sets and light). main.js drawShot, right after entry.set.update(tSec, frameIndex):
  const tRelSet = (frameIndex - shot.f0) / film.fps;
  entry.set.applyProps?.(shot.props, tRelSet, film.fps);
  entry.lightPreset?.update?.(frameIndex, tRelSet);
  renderer.js finish(): gradePass.uniforms.uVignette.value = typeof grade.vignette === 'number' ? grade.vignette : 0.3; (use the variable names actually in that function).
R3 (from J4, camera). timeline.js: CAMERA_KEYS gains 'revealFrom', 'snapAt', 'shake', 'follow', 'targetId'. For a shot whose transitionIn.type is 'continuous', call the continuity check exported by src/camera/transitions.js against the previous shot and add any mismatch to the validation error list (same list, same message style). main.js: when the shot's camera.move is 'whip' or 'snapZoom', render 4 subframes with subframes(shot, frameIndex, 4, ctx) from src/camera/rig.js and average them for that frame; otherwise render once. Keep it deterministic.
R4 (from the orchestrator). tools/capture.mjs treats any page console error as fatal, so a 404 for an optional file (films/<slug>/words.json, a font tried before its fallback) kills the run. Ignore console errors whose text is "Failed to load resource" with status 404; every other console error stays fatal.
</requests>

<constraints>
DO edit only: src/main.js, src/core/timeline.js, src/core/renderer.js, tools/capture.mjs, and write test/i1/PLAN.md.
DO NOT change any module file (characters, sets, light, materials, fx, camera, captions). If a method a request calls does not exist, do not invent it: skip that line and report it under NEEDS.
DO NOT run any command. No Math.random, Date.now, performance.now.
</constraints>

<self_check>
1. Each request R1 to R4: the file and line range you changed.
2. Every method you now call exists: name, file, line.
3. Films j1, j2, j3, j4 still validate with the new keys: name any field in them the stricter continuity check would now reject.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: one whip frame and one snapZoom frame in films/j4.
</output_contract>
```
