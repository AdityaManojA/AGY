# JOB P2: fix three bugs in src/sets/paris.js (high)

```
<role>
You built src/sets/paris.js. I rendered it. Three bugs need fixing; everything else stays as it is.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules and reply shape.
2. D:\Projects\AGY\productions\eiffel\replies\bug_paris_test.jpg : your films/paris-test frames 30, 90, 150, 210, 270, left to right.
3. D:\Projects\AGY\productions\eiffel\replies\bug_eiffel_sheet.jpg : the mid frame of every shot of films/eiffel/film.json (my film on your set; its cameras are in that file).
4. src/sets/paris.js, films/paris-test/film.json, films/eiffel/film.json.
</read_first>

<spec>
1. Floating top: the top deck, lantern and flagpole (segment 'TOP', y 27.5..30) float well above where the lattice visibly ends (bug_paris_test frames 150, 210, 270: a big brown square hangs in the sky above the spire). Make the upper tower read like the real Eiffel Tower: the four legs merge into one tapering square lattice shaft that runs continuously from the second platform up to the top deck; the top deck is small (about 1.4 m) and sits directly on the shaft; the lantern and flagpole on top of it. No gap anywhere between lattice and deck. Also check segments 11..16 so the shaft is not too thin to read from 40 m away (struts thick enough, visible cross-bracing).
2. Beige blockers: in bug_paris_test frame 30 (camera [-4,2,-29] looking at the tower) a large flat beige slab about 1 m high spans the whole foreground between the lawn anchor and the tower, and in frame 90 a beige block stands next to the kiosk. In bug_eiffel_sheet several shots show the same big beige boxes (row 1 frames 4, 7, 8; row 2 frames 7, 8; row 3 frame 1). Find what these meshes are and fix them: the Champ de Mars between lawn [0,0,-18] and the tower must be open ground (lawn, gravel paths, flowerbeds, low hedges under 0.4 m, benches, lamps), never a wall or slab above 0.4 m, so a camera at y 1.5-2 near the lawn sees the actors and the tower behind them.
3. Stray cone: in bug_paris_test frame 30 and bug_eiffel_sheet row 1 frames 1, 6 and 8 a tall plain brown cone (about 10 m) stands near the tower. Find it; if it is the study window's mini tower (miniTower) showing outside the study, or anything else in the main zone, fix it so nothing like it appears in the main zone.
4. The 'office' anchor (army radio hut) must be visible and readable from a camera at about [0,1.8,-12] looking at it: if a wall of the hut faces that way, open that side.
5. Do not rename or change any anchor, prop or anim interface; keep everything deterministic.
</spec>

<constraints>
Use only file tools; never call_mcp_tool. DO write only src/sets/paris.js. DO NOT run any command.
</constraints>

<self_check>
1. For each bug: the mesh(es) responsible with file:line before, and what you changed.
2. The y range of the lattice shaft and of the top deck after the fix.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: paris-test frames 30, 150, 210.
</output_contract>
```
