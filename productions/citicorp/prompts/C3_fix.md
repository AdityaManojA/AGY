# JOB C3: fix the Citicorp film after the first render (high)

```
<role>
You built src/sets/manhattan.js (C1) and films/citicorp/film.json (C2). I rendered the middle frame of every shot. Good first pass; fix exactly the problems below.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md
2. D:\Projects\AGY\productions\citicorp\replies\qa1_sheet.jpg : middle frame of all 21 shots in order, 8 per row.
3. D:\Projects\AGY\productions\citicorp\replies\qa1_three.jpg : s06 ("and went"), s11 ("hurricane"), s21 ("in seven") larger.
4. src/sets/manhattan.js, films/citicorp/film.json, films/citicorp/words.json, test/citicorp/PLAN.md, src/characters/faces.js (face keys that exist).
</read_first>

<spec>
1. s06 "and went cold": the engineer is grinning (qa1_three left). He must look shocked: jawdrop pose, wide eyes, worried brows, small 'o' mouth, sweat drop fine. Use only face keys that exist in faces.js. Same check for s12 "stay quiet, or risk his whole career": worried, then grabhead.
2. The sea zone (s11, s16, s18) reads as a white swirl next to a flat green slab. Make it a toy map of the US east coast seen from high above at an angle: dark stormy blue sea with wave ripples, a coastline with beaches, a small cluster of toy skyscrapers marking Manhattan with the Citicorp tower's silver top glinting, a few islands; the hurricane as a big thick 3D cloud spiral with height (stacked swirling cloud puffs, a clear eye in the middle), dark rain bands under it; a bold red arrow from the storm to Manhattan for "toward New York" (s16) and the spiral visibly moving away to the east with the arrow fading for "turned back out to sea" (s18). Keep the cameras framing both the storm and Manhattan.
3. The tower top: in s21 (qa1_three right) the top is an open, empty dark box. Citicorp's signature is its 45-degree slanted roof facing south. Give the tower a proper slanted roof wedge (silver, sloped toward the camera side used in s02 and s21) that is closed and solid. The damper cutaway (s21) must show as a cut-open window in the roof wedge with a grey concrete block on rails inside, sliding a little, not a missing roof.
4. The stilts (s03 "four giant stilts"): the frame must show what made the building famous: four columns at the MIDDLE of each side and the corners of the tower hanging over empty air, with the small church tucked under one corner. Reframe s03 as a low, three-quarter view from a corner so one overhanging corner and two stilts are clearly visible against the sky, and people at the plaza for scale.
5. Keep everything else: cards, cut times, the office, the joint and weld shots, the night shot, the evac shot, the ending orbit.
6. Update test/citicorp/PLAN.md for the shots you change.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/manhattan.js, films/citicorp/film.json, test/citicorp/PLAN.md. Plain Meshes; keep using put() for chained position. Deterministic. DO NOT run any command.
</constraints>

<self_check>
1. Face keys used in s06 and s12 with their faces.js lines.
2. The new sea zone contents and the hurricane on/turn anims with file:line.
3. Roof wedge and damper cutaway geometry with file:line.
4. s03 camera and what is in frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: middle frames of s02, s03, s06, s11, s12, s16, s18, s21.
</output_contract>
```
