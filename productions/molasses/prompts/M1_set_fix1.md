# JOB M1 fix 1: North End set QA (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Last run you built src/sets/northend.js and films/m1-northend. It validates and renders with no errors; the structure (tank states, wave, after, anchors) is right. The look is not there yet. Fix the findings below.
Writes allowed only in: src/sets/northend.js, films/m1-northend/film.json, test/m1-northend/PLAN.md, and for finding 2b only, the one place in src/characters/hairHatsProps.js that builds the held mug prop: add a new separate prop key "tincup" next to it without changing the mug or anything else in that file (keep the edit in one contiguous block).
</role>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with exact paths. Do not list folders.
The rendered frames are PNG files you can open: D:\Projects\AGY\stickman-engine\out\m1\frames\f00020.png, f00065.png, f00110.png, f00155.png, f00200.png, f00245.png (shots 1 to 6 of m1-northend). Look at them first.
Read: src/sets/northend.js, films/m1-northend/film.json, D:\Projects\AGY\productions\molasses\SCRIPT.md, reference D:\Projects\AGY\productions\engine-v2\refs\t_8.jpg and t_29.jpg (density and texture).
</tools>

<qa_findings>
1. Wide (f00020): the tank reads as a clean tan/gold cylinder, small and far away, on an empty street. It must read instantly as a big dark-brown riveted molasses tank looming over a busy street: darker, warmer brown paint with streaks and dark drip stains down the seams, visible rivet rows, and closer/bigger in this wide (it should fill about the top half of frame behind the street). The elevated railway is only a sliver at the left edge with no train visible; frame it so the girders and train car cross the shot. Tenements, firehouse, shop signs, awnings, lamp posts, a horse cart, crates and barrels should line the street so it feels lived in.
2a. Drip close (f00065): the drips are clear, glassy, lens-like bubbles. Molasses drips are opaque dark brown, long and stringy (a thick drop hanging from a thin strand), slow, with small dark puddles on the ground under them. The tank base reads as plain wood; it should be the same brown riveted steel with stains.
2b. Pasquale holds a beer mug with foam. He must hold a small grey tin cup (dented metal cup, small handle, no foam, a little dark syrup inside). Add prop key "tincup" as described in <role>, and use it in the film.
3. Popping (f00110): the frame is a wall of tank with two white puffs; it does not read as rivets bursting. Show the seam: a vertical seam bulging outward, several dark rivets visibly flying out at speed with motion streaks, short dark syrup jets squirting from the holes, and part of the street or a person in frame for scale. Pick a camera that shows the tank edge against the sky.
4. Wave (f00155): the wave is a smooth brown dome, like a chocolate pudding, with no direction. It must be a tall rolling front coming down the street toward camera: a steep curling lip at the top, thick rounded folds, a glossy surface with warm highlights, debris (planks, a barrel, a cart wheel) riding in it, the street and buildings visible on both sides, and a person running in front of it for scale.
5. Burst + after (f00200) and 6. Gone at the wharf (f00245): under fog-day the whole frame is near white; the burst tank is pale grey and the brown coating disappears. The brown must stay brown: the fog must not wash out objects within about 25 m, the split tank must show its brown paint and dark coated inside, and the ground must show the glossy brown flood with stuck crates and barrels and the bent railway girder. In the test film use dawn for shot 5 and warm-day for shot 6 instead of fog-day, and make the set's own materials read in any preset.
</qa_findings>

<done_when>
All files written. Reply with what you changed per finding, anything not done, and the exact list of files you changed.
</done_when>
```
