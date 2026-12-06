# FIX G1: shots 7, 8, 11, 17 (medium)

```
<role>You are the assistant director fixing framing faults the orchestrator found in the render. You cannot see the render beyond the images given; compute everything.</role>
<read_first>
1. D:\Projects\AGY\stickman-engine\films\emu-war\NAMES.md : the only names you may use.
2. D:\Projects\AGY\stickman-engine\films\emu-war\film.json : read only the shots named in your faults, plus the shot before each (for continuous joins).
3. D:\Projects\AGY\stickman-engine\src\camera\rig.js : only to compute field of view from mm.
4. The files named in each fault, only the line ranges given.
5. D:\Projects\AGY\stickman-engine\test\emu-war\s1\check1.jpg and the frames named (test\emu-war\s1\frames\fNNNNN.png).
</read_first>
<framing_rules>
R1 Readable text (letter, stamp, tally, banner, poster): the whole text block plus its border fits inside the frame with at least 8 % margin on each side for every frame of the shot. Compute: visible width at the text plane = 2 d tan(hfov/2); text block width must be at most 0.84 of it. Write the numbers.
R2 Nothing may stand between the camera and the subject: list every object from the set file whose position is within 1 m of the camera-to-subject line, and move the camera if any.
R3 A moving flock must be inside the frame for at least 70 % of the shot: compute bird positions at the shot's first, middle and last frame from the behaviour code and check each against the frustum.
R4 Continuous joins: arrive.from equals the previous shot's final camera state INCLUDING its drift and shake at its last frame (the validator compares the rendered state, not "to"). If you cannot compute that, use transitionIn "dissolve" instead.
R5 Keep t0, t1, words and actions unchanged. Faces never between y 1250 and 1440 px.
</framing_rules>
<faults>
s07 (letter insert, 85 mm): the letter's text is cut at the left edge ("LEASE SEND", "ACHINE GUN"). Fix with R1. Letter geometry: src/sets/deskProps.js lines 530-560.
s08 (office-desk stamp): frames 360-380 show only the underside of the stamp filling the frame; frame 390 crops the stamp word ("PPROVE"). Fix: the paper and the full stamp border are framed per R1 for the whole shot; the stamp enters from the top of frame and is never closer to the lens than 0.35 m. Stamp and paper geometry: src/sets/inserts.js lines 175-200 and 282-340.
s11 ("two machine guns,", snap zoom): frames 465 and 480 show only wheat, a rock and a stick; neither gun is visible. Find the real positions of lewisGun, lewisGun2 and ammo in src/sets/outback.js (lines 900-965) and frame both guns per R2, guns filling 40 to 60 % of frame width at the snap.
s17 (flock charge from dam.water, 85 mm): frames 690-735 are filled by a dark brown vertical object at the lens. Apply R2 using src/sets/outback.js (search for objects near x -26); move the camera so the charging flock reads, birds' eye discs at least 20 px.
</faults>
<constraints>DO write only D:\Projects\AGY\stickman-engine\films\emu-war\fix_a.json: a JSON array of the full replacement shot objects for s07, s08, s11, s17 (and the shot after any you changed whose arrive.from must follow). DO NOT edit film.json or any other file. DO NOT run any command.</constraints>
<output_contract>STATUS: done | blocked
SHOTS: ids written
NUMBERS: per shot, the R1/R2/R3 numbers in one line each</output_contract>
```
