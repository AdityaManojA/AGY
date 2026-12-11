# JOB M1 fix 2: the wave and the flooded ground (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Fix round 1 worked: the tank is dark brown and riveted, the drips are stringy syrup, the tin cup is right, and the rivet burst reads well. Keep all of that. Two things are still wrong; fix only these.
Writes allowed only in: src/sets/northend.js, films/m1-northend/film.json, test/m1-northend/PLAN.md.
</role>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with exact paths. Do not list folders.
Current renders (open them first): D:\Projects\AGY\stickman-engine\out\m1b\frames\f00155.png (wave), f00200.png (burst + after, dawn), f00245.png (gone + after at the wharf, warm-day).
Read: src/sets/northend.js (wave and after code), src/materials/gloss.js.
</tools>

<qa_findings>
1. The wave (f00155) is still a lumpy brown loaf sitting on the street. It has no front, no lip and no motion, and the running person is a tiny dot behind it. Build the wave as a wall moving toward camera down the street: a near-vertical face about 7 m tall that leans forward, with a thick curled lip rolling over at the top (a half-pipe curl, like a slow ocean wave made of syrup), stacked horizontal folds on the face, and a long glossy sheet behind it back to the tank. Debris (planks, a barrel, a cart wheel, a hat) sits in the face. Put the runner in front of the wave, close to camera, about 3 to 5 m ahead of the front, big enough to read (camera about 6 m in front of the runner, low, looking up at the wave). The wave front position must follow progress so a shot with from/to shows it advancing.
2. The flooded ground (f00200, f00245) reads as white snow or pink ice. The flood surface reflects the bright sky and loses all its brown. Molasses is near-opaque, very dark brown (around #2a1406 to #3d1f0a), glossy only in small warm highlights. Fix the after/flood material: dark brown base colour, roughness about 0.25 to 0.35, envMapIntensity low (0.2 to 0.35) and tinted warm, no white specular sheen across large areas, slight thickness bumps and drag ripples so it reads as goo. It must look dark brown under warm-day, dawn, fog-day and night presets. Same for the brown coating on the girders and buildings and the inside of the burst tank.
</qa_findings>

<done_when>
All files written. Reply with what you changed per finding, anything not done, and the exact list of files you changed.
</done_when>
```
