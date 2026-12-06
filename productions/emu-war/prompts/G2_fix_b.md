# FIX G2: shots 22, 23, 27, 29, 36 (medium)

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
s22 ("Emus run at fifty kilometres an hour", truck move): no emu is visible in any frame (900 to 960); only wheat and an empty field. Apply R3. The run behaviour is src/sets/flock.js lines 380-500; road anchors in src/sets/outback.js (search "road."). Make the flock pour through the frame for the whole shot: big, close, left to right.
s23 (truck drives, flock runs): same fault, frame 975. Apply R3.
s36 ("The emus outran the army", truck parked): frames 1710-1770 show the parked truck and no emus. Apply R3: the flock sprints past the truck in the frame, overtaking it, for the whole shot.
s27 (hall): the banner "HOUSE OF REPRESENTATIVES" is cut at the left ("USE OF REPRESENTATIVES"). Apply R1 to the banner while keeping the mp and the "MEDALS?" scroll in frame. Hall geometry: src/sets (search "bannerText").
s29 (tally, desk-props, 50 mm): frames 1260-1350 crop the tally ("DS:", "LETS: 9,"). Apply R1 to the whole tally board for the whole shot. Tally geometry: src/sets/deskProps.js lines 600-710.
</faults>
<constraints>DO write only D:\Projects\AGY\stickman-engine\films\emu-war\fix_b.json: a JSON array of the full replacement shot objects for s22, s23, s27, s29, s36 (and the shot after any you changed whose arrive.from must follow). If R3 cannot be met with film.json alone, say so under NEEDS with the exact engine change. DO NOT edit film.json or any other file. DO NOT run any command.</constraints>
<output_contract>STATUS: done | blocked
SHOTS: ids written
NUMBERS: per shot, the R1/R2/R3 numbers in one line each
NEEDS: engine changes or none</output_contract>
```
