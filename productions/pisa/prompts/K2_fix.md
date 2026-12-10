# JOB K2: fix the Pisa film after the first render (high)

```
<role>
You built src/sets/pisa.js and films/pisa/film.json (job K1). I rendered the middle frame of every shot. It is a good first pass; fix exactly the problems below.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md
2. D:\Projects\AGY\productions\pisa\replies\qa1_sheet.jpg : middle frame of all 21 shots, in order, 8 per row.
3. D:\Projects\AGY\productions\pisa\replies\qa1_three.jpg : s14 ("By 1990"), s17 ("at a"), s21 ("tower.") at larger size.
4. src/sets/pisa.js, films/pisa/film.json, films/pisa/words.json, test/pisa/PLAN.md.
</read_first>

<spec>
1. THE LEAN DOES NOT READ. At "By 1990 ... five and a half degrees" (s14, qa1_three left) the tower looks almost upright. The story is about a lean everyone knows: it must be obvious in every shot after 1178. In pisa.js, make the visible tilt an exaggerated toy-scale angle: displayed angle = lean degrees x 2.2 (so 5.5 shows as about 12 degrees, 4.0 as about 9), pivoting about the low-side base edge so the low side sinks slightly into the ground and the base never floats or lifts. Keep the film's lean numbers as the real degrees (cards stay 5.5 and 4.0). Pick cameras that look at the tower side-on to the lean (the lean must be across the frame, not toward or away from the camera) in every shot where the lean matters: s03, s11-s15, s18-s21.
2. The glowing cyan guide line of curve must only be visible during the banana beat (s12 and s13). From s14 on, no guide line: remove curve from the later shots or add a way to hide it, so the banana shape stays but the line goes.
3. s16-s17 dig ("drilled under the high side and pulled out soil, a few buckets at a time"): the close-up (qa1_three middle) does not read: two black pipes and yellow blocks with no tower in frame. Reframe as a side cutaway where the tower base, the high side, the inclined drill pipes going under it and the buckets rising out are all in one frame, the engineer "eng" standing beside it at ground level. At s18 ("swung back about forty centimetres") the tower visibly rotates from 5.5 to 4.0 in the same side-on view.
4. s20-s21 ending: the tourist must be big in frame doing the classic photo pose of holding up the leaning tower: tourist in the foreground (about a third of the frame height, face readable), the leaning tower behind, lined up so the tourist's raised hands appear to touch the tower's leaning side. Use an existing pose with raised arms (check src/characters/poses.js: e.g. armswide, cheer or grab). Today era, sunny, a few other tourists and umbrellas behind.
5. s04 and s09 soil cutaways: keep, but frame them so the tower stub and the soil layers under it are both fully in frame and the layers are labelled visually by colour (grey-blue clay, yellow sand) with the sinking side clearly lower.
6. Keep everything else: the cards, the war shots, the grass shots, the ghostfall, the cut times.
7. Update test/pisa/PLAN.md for the shots you change.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/pisa.js, films/pisa/film.json, test/pisa/PLAN.md. Plain Meshes, never chain .position on Object3D.add's return value. Deterministic. DO NOT run any command.
</constraints>

<self_check>
1. The new lean mapping with file:line, and the pivot point.
2. For each changed shot: camera pos/target and why the lean reads across the frame.
3. Where the guide line is hidden from s14 on.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: middle frames of s03, s11, s12, s14, s16, s17, s18, s20, s21.
</output_contract>
```
