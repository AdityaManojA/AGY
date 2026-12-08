# JOB C1: beard, chiton, hood, hoplite, scroll, shield and Greek poses (medium)

```
<role>
You are the character technical artist of this engine. You built the stickmen, the hats, the held props and the poses; now you add what a 456 BC Greek story needs.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e1.md : character style numbers and determinism rules.
3. D:\Projects\AGY\productions\aeschylus\DESIGN.md : sections 1, 2 and 3 "C1". Your specification; the names are fixed.
4. D:\Projects\AGY\productions\aeschylus\SHOTLIST.md : every shot with a character. Each must be buildable with your poses and props.
5. Your code: src/characters/Character.js, shapes.js, faces.js, poses.js, hairHatsProps.js (how bald, robe, walrusmoustache, headscarf, armful and newspaper are built and registered); src/main.js (how actors, poses and holds are applied); src/core/timeline.js (key lists); films/tp-c1/film.json (a working test film with held props and poses).
6. Image for line weight and face style: D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\18_v2_guard_closeup.jpg
</read_first>

<spec>
1. Face extra beard; extras chiton; hats hood and hoplite; held props scroll and shield; poses bow, sitsmug, lookup, charge, readscroll, peer. Registered wherever hats, extras, props and poses are listed so film.json accepts them. Every pose is a pure function of time. The bald head must read as a smooth round dome from straight above (it is mistaken for a rock in a top-down ECU): check the bald head has no seam, hair tuft or outline artefact on top, and give it a slight specular sheen (opt-in, only when hair is "bald" and the new actor option "shiny": true is set, so existing films stay identical).
2. Test film films/ae-c1/film.json (slug "ae-c1", set "placeholder", light "exterior-sunny", 1080 x 1920, 30 fps, 6 s, no audio): shot 1 (0-3 s) MS line-up of aeschylus (bald, beard, chiton, bow at 0.5 s), seer (hood, robe, peer), hoplite (hoplite, chiton, shield, charge in place); shot 2 (3-4.5 s) MS aeschylus with scroll in readscroll and a second aeschylus in sitsmug; shot 3 (4.5-6 s) top-down CU 50 mm straight down on a seated aeschylus' head (shiny), then lookup at 5.2 s.
3. test/ae-c1/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/characters/*, the hold/prop wiring lines in src/main.js if a new held prop or the shiny option needs them, the key lists in src/core/timeline.js, films/ae-c1/film.json, test/ae-c1/PLAN.md. Other workers are writing src/sets/* and src/light/presets.js now: do not touch them. Do not change how any existing film looks: new options are opt-in, defaults stay as they are. DO NOT run any command.
</constraints>

<self_check>
1. Every new name from DESIGN.md C1 with file:line.
2. How each held prop attaches (hand bone, offset) and that shield uses both hands (shield on the left forearm, spear in the right hand).
3. The ae-c1 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 110, 165.
</output_contract>
```
