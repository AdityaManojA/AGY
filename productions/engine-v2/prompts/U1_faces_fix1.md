# JOB U1 fix 1: faces QA fixes (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Last run you added the new eyes, brows, mouths, extras, "expr" presets and looks. The orchestrator rendered all 18 shots of films/u1-faces. Most of it is right: shocked, scared, angry, furious, smug, proud, sad, crying, determined, laughing, asleep, dizzy and relieved all read clearly, and the close-ups are crisp. Keep all of that. Fix the four problems below and nothing else.
Writes allowed only in: src/characters/faces.js, src/characters/Character.js, src/characters/hairHatsProps.js, films/u1-faces/film.json.
</role>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with exact paths. Do not list folders. The orchestrator renders after you finish.
Read first: the "stubble", "pale" and "baldshine" code in those three files, and films/u1-faces/film.json shots s03 (otto, pale) and s06.
</tools>

<qa_findings>
1. stubble reads as a skin disease. On otto and sarge it is about 30 sparse round brown dots scattered over the cheeks and lower half of the face, at the same size as freckles. Real cartoon stubble is a soft blue-grey shadow over the jaw and chin only (the lower third of the face, below the mouth and along the jawline, never above the mouth corners), with many short fine dashes or tiny dots in a dark grey (not brown), packed close and low contrast. It must look clearly different from freckles.
2. "pale" is almost invisible. Frame 75 (otto, expr pale) shows a head that is barely greyer than normal. pale must read at a glance: a clear cool blue-white or faint green tint on the head, and a grey-blue wash under the eyes and on the cheeks. Make sure the tint is applied to the head material that is actually visible in the render (check applyHeadTint reaches it) and resets when the expression changes.
3. baldshine gleam is not visible. On otto (baldshine) in close-up there is no highlight on the scalp. Add a clear painted gleam: one curved white crescent plus one small dot on the upper left of the scalp, drawn like the face strokes (flat, not a lighting effect), so it shows under every light preset.
4. In s03 (otto, scared) the hands rest on top of the head as two dark balls, which read like hair buns. For expressions that put hands on the head, place the hand balls at the sides of the head, at ear height, slightly overlapping the outline, so they read as hands holding the head. If this is set by a pose in film.json and not by the expression, change the pose values in film.json only.
</qa_findings>

<done_when>
All files written. Reply with what you changed per finding, anything not done, and the exact list of files you changed.
</done_when>
```
