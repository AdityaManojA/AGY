# JOB C1: new hat, extras, held props and poses (medium)

```
<role>
You are the character technical artist of this engine. You built the stickmen, the hats, the mug and the bar poses; now you add what a 1973 toilet-paper-panic story needs.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e1.md : character style numbers and determinism rules.
3. D:\Projects\AGY\productions\tp-panic\DESIGN.md : sections 1, 2 and 3 "C1". Your specification; the names are fixed.
4. D:\Projects\AGY\productions\tp-panic\SCRIPT.md section 4 : every shot with a character. Each must be buildable with your poses and props.
5. Your code: src/characters/Character.js, shapes.js, faces.js, poses.js, hairHatsProps.js (how mug and hookstick follow the hand, how fedora and apron are built and registered); src/main.js (how actors, poses and holds are applied); src/core/timeline.js (key lists); films/bb-e1/film.json (a working test film with poses and the mug).
6. Image for line weight and face style: D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\18_v2_guard_closeup.jpg
</read_first>

<spec>
1. Hat headscarf; extras cardigan and bathrobe; held props roll, armful, newspaper, pricegun; poses grab, pushcart, hug, shrug, apologize, readpaper, laugh, sofa, tagprice, run (or reuse an existing run cycle and say its name). Registered wherever hats, extras, props and poses are listed so film.json accepts them. Every pose is a pure function of time.
2. Test film films/tp-c1/film.json (slug "tp-c1", set "placeholder", light "exterior-sunny", 1080 x 1920, 30 fps, 6 s, no audio): shot 1 (0-3 s) MS line-up of shopper1 (headscarf, coat, pushcart), shopper2 (cardigan, armful, hug), grocer (apron, pricegun, tagprice), viewer (bathrobe, sofa pose sitting on nothing is fine); shot 2 (3-6 s) MS of host (suit, tie, newspaper, readpaper then laugh at 4.5 s) and congressman (roundglasses, shrug then apologize at 4.5 s), plus a third actor doing grab with roll at 3.5 s.
3. test/tp-c1/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/characters/*, the hold/prop wiring lines in src/main.js if a new held prop needs them, the key lists in src/core/timeline.js, films/tp-c1/film.json, test/tp-c1/PLAN.md. Other workers are writing src/sets/* and src/light/presets.js now: do not touch them. Do not change how any existing film looks: new options are opt-in, defaults stay as they are. DO NOT run any command.
</constraints>

<self_check>
1. Every new name from DESIGN.md C1 with file:line.
2. How each held prop attaches (hand bone, offset) and that armful uses both hands.
3. The tp-c1 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 45, 105, 150.
</output_contract>
```
