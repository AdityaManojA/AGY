# JOB C3: eagle, tortoise, Greek inserts, dusk light (high)

```
<role>
You are the creature and prop maker of this engine. You built the emu, the plane, the desk props and the press release; now you build an eagle, a tortoise and three Greek inserts.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set, colour and light numbers, set and light interfaces, determinism rules.
3. D:\Projects\AGY\productions\aeschylus\DESIGN.md : sections 1 and 3 "C3". Your specification; the names are fixed.
4. D:\Projects\AGY\productions\aeschylus\SHOTLIST.md : every eagle, tortoise, map, scrolls, calendar and epitaph shot. Each must be buildable with your props and anims.
5. Code to copy patterns from: src/characters/Emu.js (a stickman-style creature: outlines, a cycle as a pure function of time), src/sets/plane.js (a flying object on a path), src/sets/deskProps.js (map, calendar with several flips, release with circle and tear: items, anims, anchors, text fit), src/sets/bar.js (props as Groups with userData.applyAnim), src/sets/sign.js, src/materials/painted.js, src/light/presets.js, src/sets/index.js.
</read_first>

<spec>
1. src/sets/eagle.js: export createEagle({ anchors }) and createTortoise({ anchors }) with exactly the anims in DESIGN.md C3. Pure functions of tRel: given the same anim list and tRel the pose is identical, no state between frames. Anchor names resolve through the anchors map passed in; [x,y,z] arrays are used as is. When several anims apply, later ones (by t) win; perch and at are the defaults before any timed anim. The eagle reads as an eagle in silhouette at 30 px wide (hooked beak, white head, broad wings with finger feathers).
2. src/sets/deskProps.js: map option mapKind "greece" with anim pin and anchor desk.pin; items scrolls (anim grow, anchor desk.scrolltop) and epitaph (anims glow and fadescroll, anchor desk.marathon); calendar text fit for "456 BC", "300 BC", "100 BC", "AD 30" and header "YEAR". All text fits with an 8 % margin.
3. src/light/presets.js: preset greek-dusk. src/sets/index.js: register greece (import { buildGreece } from './greece.js'; written by job C2 at the same time).
4. Test film films/ae-c3/film.json (slug "ae-c3", 1080 x 1920, 30 fps, 9 s): shot 1 (0-2 s) desk-props map mapKind greece, pin at GELA at 0.6 s; shot 2 (2-3.5 s) desk-props scrolls, grow at 2.1 dur 1.0 count 90, camera tilting up; shot 3 (3.5-5 s) desk-props calendar "456 BC" with header "YEAR", flips to "300 BC" 3.8, "100 BC" 4.2, "AD 30" 4.6; shot 4 (5-7 s) desk-props epitaph, fadescroll at 5.4 dur 0.5, glow at 6.0 dur 0.6; shot 5 (7-9 s) set "greece" zone hill (C2's set, anchors per DESIGN.md C2) with the eagle circling and the tortoise fall 7.2 dur 0.8 from hill.bed + [0,6,0] to hill.bed + [0,1.5,0], freeze 7.6, rewind 8.2 dur 0.6.
5. test/ae-c3/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/eagle.js, src/sets/deskProps.js, src/sets/index.js, src/light/presets.js, films/ae-c3/film.json, test/ae-c3/PLAN.md. Other workers are writing src/characters/* and src/sets/greece.js now: do not touch them; list any change they need under NEEDS. Do not change how any existing film looks: new options are opt-in, defaults stay as they are. DO NOT run any command.
</constraints>

<self_check>
1. Every anim and anchor with file:line; the eagle and tortoise exports with their signatures.
2. Determinism: show that each anim is computed from tRel alone.
3. Text fit numbers for the map labels, the epitaph lines and the calendar labels.
4. The ae-c3 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 25, 90, 140, 185, 225, 245.
</output_contract>
```
