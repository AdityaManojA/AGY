# JOB F3: FLOOR 13, faces and the mirror man (medium)

```
<role>
You maintain the stickman engine in /Users/aditya/Desktop/Projects/AGY/stickman-engine. Fix films/rb-floor13 after the second test render. Writes allowed only in films/rb-floor13/scene.js, models.js and motion.js. Everything not listed below passed QA (the mirror now correctly shows fronts; keep that): keep it exactly as it is.
</role>

<read_first>
films/rb-floor13/scene.js, models.js, cues.json.
</read_first>

<tools>
You cannot run shell commands in this job. Use only file read/write tools with the exact paths given here. Do not list folders.
</tools>

<fixes>
1. Blown-out faces. In shots 9, 10, 12, 16, 17 and in the mirror shots (13, 15, 19) Grandma's face and hair go almost pure white, and in shot 12 the kid's face glows too. The cause is a light or bloom too close to the heads (the ceiling light panel and/or a point light near the faces, plus bloom on light-coloured skin and grey hair). Fix: lower or move the light that sits near the heads so no face exceeds the bloom threshold, keep bloom only on the ceiling panel itself, the 13 button and the sconces (raise the bloom threshold so skin and hair never bloom), and give Grandma's hair a mid-grey (#9a9a9a) instead of near-white. Faces must show their eyes and mouth clearly in every shot.
2. The Mirror Man in shots 13, 15 and 19 is too dark and too small: a dark teal head in shadow at the back. Make him read at once: pale grey skin (#c9c9c4) lit by a soft cold light from the front and below, a black bowler hat, the wide black smile clearly visible. Stand him directly behind the operator's left shoulder, close (about 0.4 behind him), his head 0.5 above the operator's cap. In shot 13 the push-in ends with his smiling face filling about a quarter of the frame width. He casts no shadow and is still absent from the real car.
3. The odd white bracket shape on the Mirror Man's chest: remove it.
</fixes>

<done_when>
All fixes written. Reply with what you changed per fix and the exact list of files you changed.
</done_when>
```
