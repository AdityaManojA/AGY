# JOB C1: periwig, pouf, tricorn, crown, aviator cap, frock coat, cravat, gown, stripes (medium)

```
<role>
You are the character technical artist of this engine. You built the stickmen, the hats, the held props and the Greek cast; now you dress the court of Versailles in 1783 and a narrator in a flying cap.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e1.md : character style numbers and determinism rules.
3. D:\Projects\AGY\productions\balloon\DESIGN.md : sections 1, 2 and 3 "C1". Your specification; the names are fixed.
4. D:\Projects\AGY\productions\balloon\SHOTLIST.md : every shot with a character. Each must be buildable with your pieces and the existing poses.
5. Your code: src/characters/Character.js, shapes.js, faces.js, poses.js, hairHatsProps.js (how bald, sidepart, tophat, hood, hoplite, coat, robe, chiton, medals are built and registered); src/main.js (how actors are applied); src/materials/gloss.js (the glossy material for gold braid, crown and goggles); films/ae-c1/film.json (a working test film).
</read_first>

<spec>
1. Hair periwig and pouf; hats tricorn, crown and aviator (each sits correctly over periwig when both are set, and over a bare head); extras frockcoat, cravat, gown and stripes. Registered wherever hair, hats and extras are listed so film.json accepts them. Everything is a pure function of time; no new poses.
2. gown: hides the legs below the hem (or covers them) in stand, walk, cheer, sternpoint and sit, without the legs poking through the skirt; sit spreads the skirt over the seat.
3. Test film films/bal-c1/film.json (slug "bal-c1", set "placeholder", light "exterior-sunny", 1080 x 1920, 30 fps, 6 s, no audio, "look": { "env": 0.8, "dof": { "aperture": 10, "maxBlur": 10 } }): shot 1 (0-2 s) MS line-up joseph, king, queen (cast exactly as DESIGN.md section 2), king sternpoint at 1.0; shot 2 (2-4 s) MS guide (aviator) point at 2.5, prisoner (stripes) jawdrop at 3.2; shot 3 (4-6 s) MS king and queen seated side by side (sit), faces happy, queen wave at 4.8.
4. test/bal-c1/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/characters/*, the key lists in src/core/timeline.js if needed, films/bal-c1/film.json, test/bal-c1/PLAN.md. Another worker is writing src/sets/balloon.js now: do not touch src/sets/*. Do not change how any existing film looks: new options are opt-in, defaults and existing pieces stay as they are. DO NOT run any command.
</constraints>

<self_check>
1. Every new name from DESIGN.md C1 with file:line.
2. How each hat sits over periwig (offsets) and how gown hides the legs per pose.
3. The bal-c1 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 95, 160.
</output_contract>
```
