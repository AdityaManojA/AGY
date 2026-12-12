# JOB U2 fix 2: mud ground (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Engine v2 is committed. Every ground kind passes QA except "mud". Fix mud and nothing else.
Writes allowed only in: src/materials/ground.js, and src/sets/dress.js only if the mud fix needs it. Do not change how dirt, grass, sand or cobble look: those are approved and must render pixel-identical.
</role>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with exact paths. Do not list folders. The orchestrator renders after you finish.
Read first: src/materials/ground.js (drawMudDetails, the roughnessMap, envMapIntensity, texture repeat), the mud branch in src/sets/dress.js, and shot s02 in films/u2-dress/film.json (the mud test shot: outback dusk, low camera about 0.28 m high). Reference for what wet mud should look like: D:\Projects\AGY\productions\engine-v2\refs\t_29.jpg and t_36.jpg.
</tools>

<qa_finding>
Frame 65 of u2-dress (s02, mud, outback-dusk, low camera): the mud shows wide, perfectly straight, light-grey bands that cross each other in a diagonal grid across the whole foreground, like tile grout or road markings. They are much lighter than the mud around them and read as stripes painted on the ground. No puddle is visible anywhere, and no rut reads as a rut.
Likely causes, check each: (1) the rut strokes are straight lines, and toroidal wrapping plus texture repeat turns them into a repeating grid; (2) the low-roughness rut and puddle areas in the roughnessMap reflect the bright env/sky as a flat light grey at grazing angles, so they turn into light bands instead of dark wet ones; (3) the roughness map and the colour map are not aligned or not repeated the same way.
</qa_finding>

<spec>
A. Ruts: two parallel wheel ruts per track, gently curving (not straight), as dark wet troughs slightly darker than the mud, with lighter mud ridges beside them. At most 1 or 2 tracks visible per 10 m, and no visible repetition across the area: if the texture repeats, the ruts must not line up into a grid (vary them across the tile or drop them from the repeated texture and draw them as a few separate decal strips in dress.js).
B. Puddles: a few irregular puddles, 0.4 to 1.5 m across, darker than the mud, that show a soft reflection of the sky colour (at dusk, a dim warm or purple tint), with a thin lighter rim. They must read as water in a low dusk shot. The reflection must never turn a puddle or rut lighter than the surrounding mud in a grazing view; clamp or tint it so wet areas stay darker overall.
C. Boot prints: keep them, small and subtle.
D. Keep it seeded and deterministic; keep the 2,000 draw-call and 20 ms build limits.
</spec>

<done_when>
All files written. Reply with the cause you found, what you changed, anything not done, and the exact list of files you changed.
</done_when>
```
