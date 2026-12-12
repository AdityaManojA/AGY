# JOB U2 fix 4: mud decal QA (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Last run you added mud ruts and puddles as world decals in src/sets/dress.js. They are placed, seeded and deterministic, and other grounds are pixel-identical; keep all of that. The orchestrator rendered the mud from above (camera at 3.2 m looking down at the s02 mud area of films/u2-dress), and three things look wrong. Fix only these.
Writes allowed only in src/sets/dress.js and src/materials/ground.js (ground.js only for finding 3, and only for the mud kind). Dirt, grass, sand and cobble must stay pixel-identical.
</role>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with exact paths. Do not list folders. The orchestrator renders after you finish.
Read first: the mud decal code you wrote in src/sets/dress.js, the ground disc code in src/materials/ground.js and dress.js, and shot s02 in films/u2-dress/film.json (mud area [0, 22.5, 8.0], outback-dusk).
</tools>

<qa_findings>
1. Ruts are thin black lines, about 3 to 4 cm wide, so they read as cables or cracks lying on the mud. They also run past the edge of the mud patch and across the red outback road. Make each rut a trough about 0.22 to 0.30 m wide, a wet dark brown (clearly darker than the mud but brown, not black), with soft edges (an alpha or colour falloff across the width, not a hard line), and a faint lighter ridge strip beside the outer edge. Clip or end every rut inside the mud area (fade out over the last 0.5 m before the area edge).
2. Puddles are solid near-black with a brown rim, so they read as holes or oil spills. Water at dusk should look like a dim mirror: a dark brown-purple base that picks up the sky colour (for outback-dusk, a muted purple-orange tint), a soft highlight streak or gradient across part of the surface, slightly translucent edges, and still darker overall than the mud around it. No pure black.
3. The mud patch ends in a hard straight or circular edge against the red road ground, which reads as a carpet laid on the road. Feather the outer 0.6 to 1.0 m of the mud ground: an irregular, noisy edge that blends into the set's ground (alpha falloff or a ragged edge mask from the seeded rng). Mud only.
</qa_findings>

<done_when>
All files written. Reply with what you changed per finding, anything not done, and the exact list of files you changed.
</done_when>
```
