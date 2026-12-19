# JOB R2: The Mirror fixes (high)

```
<role>
You maintain the stickman engine in /Users/aditya/Desktop/Projects/AGY/stickman-engine. Fix films/rb-mirror/scene.js (the scene you wrote in job R1) after QA. Writes allowed only in films/rb-mirror/scene.js, models.js and motion.js. Keep everything that is not listed below exactly as it is: the rest of the film passed QA.
</role>

<read_first>
films/rb-mirror/scene.js, models.js, motion.js, cues.json, and /Users/aditya/Desktop/Projects/AGY/productions/anime-worlds/rb-mirror_SCRIPT.md.
</read_first>

<tools>
You cannot run shell commands in this job. Use only file read/write tools with the exact paths given here. Do not list folders.
</tools>

<fixes>
1. Shots 5a, 5b, 5c ("Red means fire. Blue means ice. Gold means strength.", about 11.9 to 16.0 s): the camera sits right behind Rin's head and his backpack fills the frame, so the Stone, the kids and the glows are hidden. Re-stage: camera from the side-front of the Stone (a 3/4 view), the Stone and the touching kid fully in frame with the colour glow and the hand effect (flame / frost / flex) clearly visible, Rin small at the edge of frame watching. Same for shot 4 ("I'm Rin. Today was my turn.", about 9.9 to 11.9 s): a foreground green block/character covers the left third; move the camera or hide that extra so Rin's face reads clearly.
2. Shot 9b ("My hand caught fire.", about 27.3 to 28.7 s): no fire is visible. Make it a close-up where Rin's right hand (still holding Blaze's forearm) is in the middle of the frame and visibly bursting into big bright flames (makeFlameHand with strong bloom, flickering), Rin's shocked face and Blaze's shocked face both in frame above it. The flames must be the brightest thing in the shot.
3. Shot 10 ("Blaze hasn't high-fived anyone since.", about 28.7 to 30.7 s): the joke does not read; the other kid's hand looks like it is on Blaze's head. Re-stage as a medium-wide in the corridor: a smiling kid holds a raised open palm toward Blaze at shoulder height; Blaze stands with both hands pushed deep in his pockets (forearms down and hidden at the hips, use hideHands), leaning away, eyes sideways, sweating. Both full-body or knees-up, nothing overlapping their heads.
4. Montage (cues.montage0 to cues.montage_end, 8 beats): the frames are mostly Rin's back and glow rings, so no power reads. Make each beat a distinct, front-facing or side shot of Rin that shows one power clearly, in this order: (1) Rin's fist on fire, face determined, low angle; (2) frost spreading up his arm, ice crystals flying; (3) Rin running straight up the monster's leg/the school wall, full body; (4) a huge strength punch into the monster's chest with an impact frame; (5) fire and frost on both hands at once; (6) the monster staggering back, Rin small in front; (7) Rin mid-air, both fists glowing; (8) close-up of Rin's face, smirk, eyes glowing. Use the hits[] inside the montage for impact frames. Keep the white flash on cues.drop.
5. End card (cues.end_card to the end): the text is too small. "What would you copy?" in bold white about 96 px, wrapped to two lines if needed, centred slightly above middle; "Comment it." in yellow about 80 px below it.
</fixes>

<done_when>
All fixes written. Reply with what you changed per fix (shot ids and time ranges) and the exact list of files you changed.
</done_when>
```
