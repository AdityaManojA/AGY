# JOB E2: three new street zones and the plane wiring (medium)

```
<role>
You are the environment artist and lighter of this engine. You built the New York street for the 1922 Straw Hat Riot; now you add three zones for a 1956 stolen-plane story.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set, colour and light numbers, determinism rules.
3. D:\Projects\AGY\productions\bar-bet\DESIGN.md : sections 1 and 3 "E2". Your specification; the names are fixed.
4. D:\Projects\AGY\productions\bar-bet\SCRIPT.md section 4 : every street, field and river shot. Each picture must be buildable with your anchors.
5. Code: src/sets/street.js (all of it: zones, anchors, setOpts, the car and how crowd and hats are wired and routed), src/sets/plane.js (createPlane, its anims and seat), src/sets/placeholder.js (how the plane is wired for tests: copy that), src/sets/sign.js, src/materials/painted.js, src/light/presets.js (street-night).
6. Image: D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\21_v2_street_payoff.jpg : density and colour.
</read_first>

<spec>
1. In src/sets/street.js add the zones heights, field and river and the anchor avenue.land, with every anchor in DESIGN.md. Each new zone is at least 60 m from every other zone, and a 28 mm wide from its centre shows only its own zone. Dense: from heights.centre a 28 mm wide shows at least 30 distinct objects besides people; field and river read clearly at night (fence, hangar lamp, windsock; water glints, skyline band, moon).
2. setOpts plane and plane2 (createPlane opts), props plane and plane2 routed to the plane anims, exactly as placeholder.js does it.
3. Lit windows and lamp glows at time night, as the existing zones do. Use the existing light preset street-night; do not change it.
4. Test film films/bb-e2/film.json (slug "bb-e2", 1080 x 1920, 30 fps, 8 s, street-night): shot 1 (0-2.5 s) WS low of heights: the plane lands from heights.approach at heights.land (land dur 2.4), the neon BAR in frame; shot 2 (2.5-4.5 s) WS of field: plane taxi from field.plane toward field.runway; shot 3 (4.5-6.5 s) WS over the river: the plane flies across frame with wobble, skyline behind; shot 4 (6.5-8 s) WS low of avenue: plane2 lands at avenue.land.
5. test/bb-e2/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/street.js, films/bb-e2/film.json, test/bb-e2/PLAN.md. Do not change how the existing zones look (straw-hat must render byte-identical): new zones and options only. If plane.js or anything else must change, list the exact change under NEEDS. DO NOT run any command.
</constraints>

<self_check>
1. Every new anchor with its [x,y,z].
2. Object count in the heights wide.
3. The land path for test shot 1: start, touch, stop points.
4. The bb-e2 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 40, 105, 165, 225.
</output_contract>
```
