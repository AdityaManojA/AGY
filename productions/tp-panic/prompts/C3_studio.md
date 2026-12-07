# JOB C3: late-night studio, living room, press-release insert (medium)

```
<role>
You are the environment artist and prop maker of this engine. You built the hall, the desk props, the inserts and the bar; now you build a 1973 late-night TV studio, a living room with a TV, and a press release insert.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set, colour and light numbers, set and light interfaces, determinism rules.
3. D:\Projects\AGY\productions\tp-panic\DESIGN.md : sections 1 and 3 "C3". Your specification; the names are fixed.
4. D:\Projects\AGY\productions\tp-panic\SCRIPT.md section 4 : every studio, den, press release and newspaper shot. Each must be buildable with your anchors and props.
5. Code to copy patterns from: src/sets/bar.js (a recent interior set), src/sets/inserts.js (hall, office-desk), src/sets/deskProps.js (newspaper, calendar, map draw anim, items, anchors), src/sets/sign.js (text textures), src/materials/painted.js, src/light/presets.js (bar-warm), src/sets/index.js.
6. Image: D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\21_v2_street_payoff.jpg : density and colour.
</read_first>

<spec>
1. src/sets/studio.js: export buildStudio(opts, ctx) with zones stage and den, anchors, setOpts and props as DESIGN.md C3. The TV screen flicker and audience bob are pure functions of time. Dense: an MS of stage.desk shows at least 20 distinct objects; the den WS at least 20.
2. src/sets/index.js: register studio and store (store.js is being written by another worker; import it anyway as DESIGN.md says).
3. src/light/presets.js: preset studio-warm.
4. src/sets/deskProps.js: item release with anims circle and tear and anchor desk.may; check the newspaper headline "SHORTAGES: GAS, MEAT, PAPER" fits with an 8 % margin (fix the fit code if not, keeping existing films identical).
5. Test film films/tp-c3/film.json (slug "tp-c3", 1080 x 1920, 30 fps, 8 s, no actors needed except where noted): shot 1 (0-2.5 s) WS of the stage from stage.audience, studio-warm, audience laugh at 1.0 s; shot 2 (2.5-4.5 s) WS den, viewer-free is fine, TV glowing; shot 3 (4.5-6.5 s) desk-props release, circle at 4.8 s dur 0.6, tear at 5.8 s dur 0.6, camera close on desk.may; shot 4 (6.5-8 s) desk-props newspaper with headline "SHORTAGES: GAS, MEAT, PAPER", spin at 6.6 s.
6. test/tp-c3/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/studio.js, src/sets/index.js, src/sets/deskProps.js, src/light/presets.js, films/tp-c3/film.json, test/tp-c3/PLAN.md. Other workers are writing src/characters/*, src/sets/store.js, main.js and timeline.js now: do not touch them; list any change they need under NEEDS. Do not change how any existing film looks: new options are opt-in, defaults stay as they are. DO NOT run any command.
</constraints>

<self_check>
1. Every anchor with its [x,y,z]; every new setOpt, prop and preset with file:line.
2. Object counts in the stage MS and den WS.
3. Face luminance under studio-warm from the preset numbers.
4. The tp-c3 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 35, 105, 150, 180, 215.
</output_contract>
```
