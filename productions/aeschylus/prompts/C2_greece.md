# JOB C2: the Greek world: hill, theater, plain, temple, tomb (high)

```
<role>
You are the environment artist and prop maker of this engine. You built the harbour, the New York street, the bar and the 1973 supermarket; now you build ancient Sicily and Greece.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set, colour and light numbers, set and light interfaces, determinism rules.
3. D:\Projects\AGY\productions\aeschylus\DESIGN.md : sections 1 and 3 "C2" (and the eagle.js interface in "C3"). Your specification; the names are fixed.
4. D:\Projects\AGY\productions\aeschylus\SHOTLIST.md : every hill, theater, plain, temple and tomb shot. Each must be buildable with your anchors and props.
5. Code to copy patterns from: src/sets/store.js (a recent multi-zone set: zones far apart, anchors, setOpts, props, applyProps, instancing, crowd), src/sets/outback.js (open landscape, ground, sky, hills), src/sets/street.js (createCrowd wiring, time "dawn"/"night"), src/sets/crowd.js, src/sets/sign.js, src/fx/emitter.js (dust, smoke), src/materials/painted.js, src/light/presets.js (read only), src/sets/index.js (read only).
6. Image: D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\21_v2_street_payoff.jpg : density and colour.
</read_first>

<spec>
1. src/sets/greece.js: export buildGreece(opts, ctx), with every zone, anchor, setOpt and prop in DESIGN.md C2. Grass tufts, stones and olive leaves are InstancedMesh. Everything animated (smoke, dust, crowd cheer, glint, sea shimmer) is a pure function of shot time or frame; no state between frames.
2. Dense: a 28 mm WS of the hill from 8 m shows at least 25 distinct objects besides people (trees, boulders, house, bed, crag, fence, pots, the sea, hills, clouds); the theater WS at least 25; the temple MCU background at least 12.
3. The eagle and tortoise: import { createEagle, createTortoise } from './eagle.js' (written by job C3 at the same time, with exactly the interface in DESIGN.md C3), build them with { anchors }, add their groups and register them as props "eagle" and "tortoise". Pass anim lists straight through applyProps.
4. Top-down shots: the ground under hill.bed must look good from straight above (grass texture, the bed with a blanket, the actor's shadow). The sky must look good from straight below (shots 11 and 12: a blue gradient dome with soft clouds, never a flat colour or a black void).
5. Test film films/ae-c2/film.json (slug "ae-c2", 1080 x 1920, 30 fps, 10 s): shot 1 (0-2 s) WS hill from 8 m: bed, house, crag, boulder, sea; shot 2 (2-3.5 s) low-angle 24 mm from hill.ground looking up, bed at the bottom of frame; shot 3 (3.5-5 s) WS theater from theater.seats, time golden, crowd, cheer at 4.0 s; shot 4 (5-6.5 s) MS plain with dust; shot 5 (6.5-8 s) MCU temple bowl with smoke; shot 6 (8-9 s) WS tomb at dusk; shot 7 (9-10 s) hill: eagle fly from hill.crag to hill.boulder with grab at 9.1, tortoise fall from 9.4 onto hill.boulder and bounce, glint flash at hill.bed + [0,1.3,0] at 9.6. Set "greece" is registered in src/sets/index.js by another worker at the same time: assume it is there.
6. test/ae-c2/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/greece.js, films/ae-c2/film.json, test/ae-c2/PLAN.md. Other workers are writing src/characters/*, src/sets/eagle.js, src/sets/deskProps.js, src/sets/index.js and src/light/presets.js now: do not touch them; list any change they need under NEEDS. Do not change how any existing film looks. DO NOT run any command.
</constraints>

<self_check>
1. Every anchor with its [x,y,z]; every setOpt and prop with file:line.
2. Object counts in the hill WS, theater WS and temple MCU.
3. Face luminance under exterior-sunny in the hill and theater from the preset numbers.
4. The ae-c2 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 80, 120, 170, 215, 255, 285.
</output_contract>
```
