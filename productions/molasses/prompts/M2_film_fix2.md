# JOB M2 fix 2: Molasses Flood film, last small fixes (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Your last pass on films/molasses/film.json fixed the wave, the black shot, the cards, the captions and the ending. Keep all of that and every shot's timing. Four small framing fixes remain.
Writes allowed only in films/molasses/film.json and test/molasses/PLAN.md.
</role>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with exact paths. Do not list folders.
New middle frames of each shot: D:\Projects\AGY\stickman-engine\out\molasses-qa3\frames\ . s01 f00035.png, s12 f00729.png, s13 f00807.png, s21 f01399.png, s23 f01573.png.
Read: films/molasses/film.json.
</tools>

<qa_findings>
1. s01 (f00035) and s23 (f01573): Pasquale is only about one eighth of the frame height. Move the camera closer (keep the low angle, the tank wall on the right and the sky top-left) so he is about one third of the frame height, standing in the lower half, below the title card and above the caption. s23 must stay the exact same camera and anchor as s01.
2. s12 (f00729): the wave wall reads well, but a small runner faces away behind a wooden shed in the middle. Put the scared runner (expr scared, facing camera, running toward camera) close to camera in the lower-left third so his face is readable, about one quarter of frame height, with the wave behind him. Remove the shed from the centre of the shot or move the camera so it is not in front of the wave.
3. s13 (f00807): no person in frame. Add the same runner close to camera, lower third, glancing back, with the wave now closer behind him.
4. s21 (f01399): the "ENGINE" sign corner still shows at the top right. Pan or move the camera so no sign text is in frame.
</qa_findings>

<done_when>
Files written. Reply with what you changed per finding and the files you changed.
</done_when>
```
