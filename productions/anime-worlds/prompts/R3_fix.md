# JOB R3: The Mirror, bloom and end card (medium)

```
<role>
You maintain the stickman engine in /Users/aditya/Desktop/Projects/AGY/stickman-engine. Fix films/rb-mirror after the second QA. Writes allowed only in films/rb-mirror/scene.js, models.js and motion.js. Everything not listed below passed QA: keep it exactly as it is.
</role>

<read_first>
films/rb-mirror/scene.js, models.js, cues.json.
</read_first>

<tools>
You cannot run shell commands in this job. Use only file read/write tools with the exact paths given here. Do not list folders.
</tools>

<fixes>
1. Blown-out bloom. In shot 9b ("My hand caught fire.", about 27.3 to 28.7 s) and in the montage beats (cues.montage0 to cues.montage_end), the flames, frost and glow rings are so bright that Rin's and Blaze's faces, bodies and the background turn pure white: at 46.9 s, 47.9 s, 48.4 s and 49.4 s the frame is mostly white. Faces must stay readable in every frame. Fix it by: scaling the emissive colours of makeFlameHand / makeFrostHand / makePowerBlast / the glow rings down so only their cores pass the bloom threshold; making the effects smaller (a flame about the size of a hand and forearm, not the whole body); lowering the bloom strength in these shots (for example strength 0.6 to 0.8 and a threshold near 1.0); and keeping the effects off the face. The white flash on cues.drop stays, but only 2 to 3 frames long.
2. Montage beat (3) (Rin running up the wall/monster leg, about 47.7 to 48.2 s): Rin is tiny and sideways in a corner. Frame him full body at about a third of the frame height, from the side, clearly running up.
3. End card (cues.end_card to the end): the text is still too small and wraps badly ("What would you / copy?"). Draw it as two fixed lines centred: "WHAT WOULD YOU" and "COPY?" in bold white at about 120 px, with "Comment it." in yellow at about 90 px below, all centred horizontally, the block centred vertically. Measure with ctx.measureText and shrink only if a line would be wider than 980 px.
</fixes>

<done_when>
All fixes written. Reply with what you changed per fix and the exact list of files you changed.
</done_when>
```
