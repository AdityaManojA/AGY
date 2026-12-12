# JOB U2 fix 3: mud ruts and puddles as world decals (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Last run you fixed the mud grid: src/materials/ground.js now keeps ruts and puddles out of the repeating texture, and its comment says "ruts & puddles are world decals in dress.js". The job hit a quota limit before you wrote those decals, so mud is now plain. That part is committed (c49716c) and correct; keep it. Finish the decals.
Writes allowed only in src/sets/dress.js. Do not change ground.js. Dirt, grass, sand and cobble must render pixel-identical.
</role>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with exact paths. Do not list folders. The orchestrator renders after you finish.
Read first: src/sets/dress.js (mud branch, keepClear and cameraClear handling, rng), src/materials/ground.js (drawMudDetails and its comment), shot s02 in films/u2-dress/film.json (outback dusk, low camera about 0.28 m high). Reference: D:\Projects\AGY\productions\engine-v2\refs\t_29.jpg, t_36.jpg.
</tools>

<spec>
Only when spec.ground === "mud", add to the dress group:
A. Ruts: 1 or 2 tracks across the area, each two parallel gently curving wheel ruts about 1.4 m apart, built as thin flat ribbon meshes a few mm above the ground, darker and wetter than the mud, with a lighter ridge strip beside each rut. Curves come from the seeded rng; no straight lines and no repetition.
B. Puddles: 3 to 6 irregular flat puddles, 0.4 to 1.5 m across (polygon or rounded shape with 10 to 16 jittered points), darker than the mud, low roughness, showing a soft dim reflection of the sky colour, with a thin lighter rim. Clamp so a puddle is never lighter than the mud around it in a grazing view (cap envMapIntensity, tint the colour dark).
C. Keep keepClear and cameraClear: no puddle or rut under a character's feet, nor inside a cameraClear circle.
D. Use one merged geometry or InstancedMesh per kind, seeded rng only, no z-fighting (polygonOffset or a small y offset).
</spec>

<done_when>
All files written. Reply with what you added, anything not done, and the exact list of files you changed.
</done_when>
```
