# FIX G3: shots 11 and 27 (low)

```
<read_first>
D:\Projects\AGY\stickman-engine\films\emu-war\NAMES.md sections 1, 2, 9
D:\Projects\AGY\stickman-engine\films\emu-war\film.json shots s10, s11, s12, s26, s27, s28 only
D:\Projects\AGY\stickman-engine\src\sets\warProps.js lines 1-60 (Lewis gun size) and D:\Projects\AGY\stickman-engine\src\sets\hall.js or the hall set file (anchor and banner positions), only the lines you need
D:\Projects\AGY\stickman-engine\test\emu-war\g1\frames\f00480.png and D:\Projects\AGY\stickman-engine\test\emu-war\g2\frames\f01140.png
</read_first>
<faults>
s11 ("two machine guns,"): both guns read as small tripods far away (f00480). At the snap the two guns must fill 55 to 70 % of frame width with barrel, drum magazine and tripod clearly visible; camera 0.5 to 0.8 m above the guns, looking slightly down.
s27 (hall, "MEDALS?"): the mp is cut by the right frame edge (f01140). Frame so the mp's whole head and torso, the "MEDALS?" scroll and the whole banner are inside the frame with 8 % margin each side; the mp's face 120 px or more and above y 1250 px.
</faults>
<rules>Compute visible width = 2 d tan(hfov/2). Keep t0, t1 and actions unchanged. If you change a shot's end camera and the next shot joins continuously, rewrite the next shot's arrive.from to that rendered end state including drift, or make the next shot a dissolve.</rules>
<constraints>DO write only D:\Projects\AGY\stickman-engine\films\emu-war\fix_c.json (array of full replacement shot objects). DO NOT run any command.</constraints>
<output_contract>STATUS: done | blocked
SHOTS: ids
NUMBERS: one line per shot</output_contract>
```
