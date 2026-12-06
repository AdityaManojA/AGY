# JOB E2: the street set, the car, three light presets (medium)

```
<role>
You are the environment artist and lighter of this engine. You built the harbour and the outback; now you build New York's Lower East Side and Upper West Side in September 1922.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set, colour and light numbers, set and light interfaces, determinism rules.
3. D:\Projects\AGY\productions\straw-hat\DESIGN.md : sections 1 and 3 "E2". Your specification; the names are fixed.
4. D:\Projects\AGY\productions\straw-hat\SCRIPT.md section 3 : every street shot. Each picture must be buildable with your anchors, props and light.
5. Code to copy patterns from: src/sets/outback.js (zones, anchors, setOpts, how the flock is built and its prop anims routed; lines 900 to 1000), src/sets/crowd.js and src/sets/looseHats.js (createCrowd, createLooseHats: wire them exactly as outback wires createFlock, props "crowd" and "hats"), src/sets/placeholder.js (how the crowd is wired there), src/sets/sign.js, src/sets/harbour.js, src/materials/painted.js, src/light/presets.js, src/sets/index.js.
6. Image: D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\21_v2_street_payoff.jpg : match its density, colour and light.
</read_first>

<spec>
1. src/sets/street.js: export buildStreet(opts), registered as "street" in src/sets/index.js. Zones bend, docks (with the Manhattan Bridge: two steel towers, cables, deck, in the background of docks.centre and bridge.road), avenue, station, as in DESIGN.md, with every anchor listed there. Zones far enough apart (at least 60 m) that a 28 mm wide in one zone does not show another zone's buildings in the wrong place, but each zone is dense: from any zone centre, a 28 mm wide shows at least 30 distinct objects (facades with windows, fire escapes, signs, awnings, pushcarts, barrels, laundry lines, lampposts, hydrants, crates, bollards) besides people. Painted materials, no outlines on architecture.
2. setOpts as in DESIGN.md (time, board, signs, crowd, hats). time "night": windows lit warm (emissive, seeded on/off), lamp heads glow; the light preset does the rest.
3. Props: car with anims brake and honk (pure functions of time), parked at bridge.car by default; crowd and hats from E3's modules.
4. src/light/presets.js: add street-day, street-dusk, street-night. Night: deep blue ambient, warm lamp pools; heads stay near-white per the brief (luminance at least 215/255 on faces) so faces read at night.
5. Test film films/sh-e2/film.json (slug "sh-e2", 1080 x 1920, 30 fps, 8 s): shot 1 (0-2 s) WS of bend.centre, day, crowd 120 mill, hats fly n 8 at 0.5 s. Shot 2 (2-4 s) XWS of docks with the bridge, dusk, car brake at 2.5 s, crowd 200 brawl. Shot 3 (4-6 s) XWS high of avenue, night, crowd 1000 surge toward avenue.sign, hats rain n 20. Shot 4 (6-8 s) WS of station steps at night.
6. test/sh-e2/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
DO write only src/sets/street.js, src/sets/index.js, src/light/presets.js, films/sh-e2/film.json, test/sh-e2/PLAN.md. DO NOT edit crowd.js, looseHats.js, characters, main.js, core. If something there must change, list the exact change under NEEDS. DO NOT run any command.
</constraints>

<self_check>
1. Every anchor from DESIGN.md with its [x,y,z].
2. Object count in each zone's wide.
3. Night face luminance from the preset numbers.
4. The sh-e2 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 90, 150, 210.
</output_contract>
```
