# JOB E3: the bar set, the map and clock inserts, the stamp text (medium)

```
<role>
You are the environment artist and prop maker of this engine. You built the harbour, the hall, the desk props and the inserts; now you build a 1956 New York tavern and two inserts.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set, colour and light numbers, set and light interfaces, determinism rules.
3. D:\Projects\AGY\productions\bar-bet\DESIGN.md : sections 1 and 3 "E3". Your specification; the names are fixed.
4. D:\Projects\AGY\productions\bar-bet\SCRIPT.md section 4 : the bar, map, clock and stamp shots. Each must be buildable with your anchors and props.
5. Code to copy patterns from: src/sets/inserts.js (hall, office-desk, stamp, applyProps), src/sets/deskProps.js (newspaper, calendar and its flip, items, anchors), src/sets/harbour.js, src/sets/sign.js (text textures), src/materials/painted.js, src/light/presets.js, src/sets/index.js.
6. Image: D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\21_v2_street_payoff.jpg : density and colour.
</read_first>

<spec>
1. src/sets/bar.js: export buildBar(opts), registered as "bar" in src/sets/index.js, with every anchor, setOpt and prop in DESIGN.md. Dense: an MS from bar.stool2 toward bar.counter shows at least 25 distinct objects behind the actors. The calendar is the desk-props calendar code imported, not a copy.
2. Light preset bar-warm in src/light/presets.js.
3. desk-props items map (with anim draw) and clock (setOpts clock, anim ring) as DESIGN.md. All text fits its surface with an 8 % margin.
4. office-desk setOpts stampText.
5. Test film films/bb-e3/film.json (slug "bb-e3", 1080 x 1920, 30 fps, 8 s): shot 1 (0-3 s) WS of the bar from bar.door toward the counter, bar-warm, calendar "1956" readable, coins drop at 1.0 s; shot 2 (3-5 s) desk-props map, draw at 3.3 s dur 1.4; shot 3 (5-6.5 s) desk-props clock "3:00", ring at 5.5 s; shot 4 (6.5-8 s) office-desk stamp slam with stampText "$100 FINE" at 6.9 s. No actors needed.
6. test/bb-e3/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/bar.js, src/sets/index.js, src/sets/deskProps.js, src/sets/inserts.js, src/light/presets.js, films/bb-e3/film.json, test/bb-e3/PLAN.md. Another worker is writing src/characters/*, plane.js, placeholder.js, main.js and core/timeline.js now: do not touch them; list any change they need under NEEDS. Do not change how any existing film looks: new options are opt-in, defaults stay as they are. DO NOT run any command.
</constraints>

<self_check>
1. Every anchor with its [x,y,z]; every new setOpt and prop with file:line.
2. Object count in the stool2 MS.
3. Face luminance under bar-warm from the preset numbers.
4. The bb-e3 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 120, 170, 215.
</output_contract>
```
