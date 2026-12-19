# JOB F2: FLOOR 13 fixes (high)

```
<role>
You maintain the stickman engine in /Users/aditya/Desktop/Projects/AGY/stickman-engine. Fix films/rb-floor13 (the scene you wrote in job F1) after the first test render. Writes allowed only in films/rb-floor13/scene.js, models.js and motion.js. Keep everything not listed below as it is: the set, the grade, the caption font and the end card passed QA.
</role>

<read_first>
films/rb-floor13/scene.js, models.js, motion.js, cues.json, and /Users/aditya/Desktop/Projects/AGY/productions/anime-worlds/rb-floor13_SCRIPT.md.
</read_first>

<tools>
You cannot run shell commands in this job. Use only file read/write tools with the exact paths given here. Do not list folders.
</tools>

<fixes>
1. THE MIRROR IS WRONG (most important). In shots 13, 15 and 19 the Mirror Man and the people "in the mirror" are seen from BEHIND (grey back of the suit, back of the hat). A mirror on the back wall, seen by someone facing it, shows people's FRONTS. Fix the reflection so that, looking at the mirror, we see the front of the operator (his face, cap, maroon uniform with brass buttons), the kid's face, Grandma's face, and the Mirror Man's FRONT: pale grey face with the wide black smile, no eyes, bowler hat, standing right behind the operator's shoulder, a head taller than him. Simplest correct way: build the mirror scene as a real mirrored duplicate behind the glass (scale.x = -1 copy of the car interior plus copies of the three people placed at their mirrored positions, facing the camera) and keep the Mirror Man only in that duplicate. Or use a CubeCamera/second camera render to a texture with the camera reflected through the mirror plane.
2. Shot 13 (silent mirror reveal): the frame is blocked by a huge dark hair block (the camera is inside or right behind someone's head). Make it an over-the-shoulder from behind and beside the operator, about 2 units from the mirror, the mirror filling most of the frame: in it the operator's face (scared), the kid, Grandma, and the Mirror Man smiling behind the operator. Slow push-in toward the Mirror Man's face. Nothing in the real car occludes the mirror.
3. Shot 14 ("There's only three of us."): POV turned around from the mirror toward the real space behind the operator: empty carpet and wall where the Mirror Man would stand, the kid at the frame edge looking there too. Make the emptiness obvious.
4. Shots 15 and 19: the same mirror framing as 13 (consistent), showing the Mirror Man's long grey finger on the OPEN button (15) and then moving to CLOSE (19), all in the reflection, his smiling face visible.
5. Shot 1 (the hook): the kid is cut off at the left edge and the glowing button is tiny. Frame a POV with the kid on the left third (full head and shoulders, looking up at the camera, curious) and the button panel on the right, close enough that the glowing unlabeled button above 12 is clearly the brightest thing. The "FLOOR 13 / Part 1" tag stays.
6. Shot 2 ("It doesn't."): the panel close-up must show the extra button as its own separate round button above 11/12 with no number, glowing red, and buttons 1-12 numbered. Right now the glow is a blob that covers 12. Shrink the glow halo so the button shape reads.
7. Phone shots 4, 5 and 7: no phone is visible; the arm reaches into darkness. Light the left wall and show the black wall phone clearly. Shot 4: POV, the gloved hand lifting the handset off the wall phone, phone well lit. Shot 5: the handset held at the operator's ear seen as POV toward the dial (handset and its cord visible at the left edge). Shot 7: slow push-in on the wall phone body and cord, its cradle empty, with the flicker.
8. Shot 18 ("Don't let her get off."): the maroon sleeve covers the kid's face. Put the camera at POV looking down-left at the kid: her face fully visible (scared), her yellow-sleeved hand gripping the operator's maroon cuff at the bottom of the frame.
9. Captions overlap faces (shots 10, 12, 17, 18). Move the caption block up so its top is at about 13 % of frame height, and frame those shots so faces sit below 30 % of the frame height.
10. Shot 16 (doors open) is too dark to read. Brighten the hallway: the sconces brighter, a warm light spilling from the ajar door at the end, the red carpet visible, Grandma's silhouette in the doorway in the foreground.
</fixes>

<done_when>
All fixes written. Reply with what you changed per fix and the exact list of files you changed.
</done_when>
```
