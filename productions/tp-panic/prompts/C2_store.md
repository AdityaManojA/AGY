# JOB C2: supermarket aisle, store front and factory (high)

```
<role>
You are the environment artist and prop maker of this engine. You built the harbour, the New York street and the 1956 bar; now you build a 1973 American supermarket, its store front and a paper mill.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set, colour and light numbers, set and light interfaces, determinism rules.
3. D:\Projects\AGY\productions\tp-panic\DESIGN.md : sections 1 and 3 "C2". Your specification; the names are fixed.
4. D:\Projects\AGY\productions\tp-panic\SCRIPT.md section 4 : every aisle, store front and factory shot. Each must be buildable with your anchors and props.
5. Code to copy patterns from: src/sets/bar.js (a recent interior set: anchors, setOpts, props, applyProps, instancing), src/sets/street.js (zones far apart, createCrowd wiring, time "dawn"/"night", the car), src/sets/crowd.js, src/sets/sign.js (text textures), src/materials/painted.js, src/light/presets.js (read only), src/sets/index.js (read only).
6. Image: D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\21_v2_street_payoff.jpg : density and colour.
</read_first>

<spec>
1. src/sets/store.js: export buildStore(opts, ctx), with every zone, anchor, setOpt and prop in DESIGN.md C2. Rolls are InstancedMesh (hundreds of them); the empty ripple and take are pure functions of shot time (compute visibility per instance from t; no state between frames). Dense: a 28 mm WS from aisle.end toward aisle.centre shows at least 30 distinct objects besides people; the empty aisle must still read as a supermarket (shelf edges, price strips, the aisle sign, the other aisles beyond).
2. Text (PAPER GOODS, SUPER MARKET, LIMIT 2 ROLLS PER CUSTOMER, MILL NO. 2, price tags) fits its surface with an 8 % margin and reads at 1080 x 1920 in the shots of SCRIPT.md.
3. Test film films/tp-c2/film.json (slug "tp-c2", 1080 x 1920, 30 fps, 8 s): shot 1 (0-3 s) WS down the aisle from aisle.end, stock full, shelf empty at 0.5 s dur 2; shot 2 (3-4.5 s) CU of aisle.lastroll, stock last, take at 3.8 s; shot 3 (4.5-6 s) MS of the limit sign slap at 4.8 s and a tag reprice "39¢" to "69¢" at 5.4 s; shot 4 (6-7 s) WS front at dawn with a crowd running toward front.doors; shot 5 (7-8 s) WS factory line. Set "store" is registered in src/sets/index.js by another worker at the same time: assume it is there.
4. test/tp-c2/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/store.js, films/tp-c2/film.json, test/tp-c2/PLAN.md. Other workers are writing src/characters/*, src/sets/studio.js, deskProps.js, index.js, light/presets.js and timeline.js now: do not touch them. If you need a light preset or a timeline key, write the exact code under NEEDS. Use only existing actor/pose names in the test film (no new poses). DO NOT run any command.
</constraints>

<self_check>
1. Every anchor with its [x,y,z]; every setOpt and prop with file:line.
2. Object count in the aisle WS.
3. The empty ripple: which instance vanishes when (formula).
4. Face luminance in the aisle under the preset you chose.
5. The tp-c2 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 10, 80, 115, 170, 195, 225.
</output_contract>
```
