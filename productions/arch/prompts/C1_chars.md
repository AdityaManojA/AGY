# JOB C1: laurel wreath and toga (medium)

```
<role>
You are the character technical artist of this engine. You built the stickmen, the hats, the held props, the Greek cast and the court of Versailles; now you dress an emperor and a Roman merchant.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e1.md : character style numbers and determinism rules.
3. D:\Projects\AGY\productions\arch\DESIGN.md : sections 1, 2 and 3 "C1". Your specification; the names are fixed.
4. D:\Projects\AGY\productions\arch\SHOTLIST.md : every shot with gaius or the emperor. Each must be buildable with your pieces and the existing poses.
5. Your code: src/characters/Character.js, shapes.js, faces.js, poses.js, hairHatsProps.js (how crown, tricorn, chiton, robe, frockcoat and gown are built and registered); src/main.js (how actors are applied); src/materials/gloss.js; films/bal-c1/film.json (a working test film).
</read_first>

<spec>
1. Hat laurel and extra toga per DESIGN.md C1, registered wherever hats and extras are listed so film.json accepts them. Pure functions of time; no new poses.
2. toga: no limb poking through the cloth wrongly in stand, walk, point, sternpoint, laugh, handonhip, armscrossed, jawdrop, cheer, wave and sit; the border stripe uses the actor's color; it reads as a toga (white, draped over the left shoulder) at a MS.
3. laurel sits correctly on a bare head and over tuft and sidepart hair.
4. Test film films/arch-c1/film.json (slug "arch-c1", set "placeholder", light "exterior-sunny", 1080 x 1920, 30 fps, 6 s, no audio, "look": { "env": 0.8, "dof": { "aperture": 10, "maxBlur": 10 } }): shot 1 (0-2 s) MS line-up marcus, gaius, emperor, messenger (cast exactly as DESIGN.md section 2), gaius laugh at 1.0; shot 2 (2-4 s) MS emperor sternpoint at 2.5, gaius jawdrop at 3.2; shot 3 (4-6 s) MCU gaius handonhip then cheer at 4.8, emperor sit beside him.
5. test/arch-c1/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/characters/*, the key lists in src/core/timeline.js if needed, films/arch-c1/film.json, test/arch-c1/PLAN.md. Another worker is writing src/sets/bridges.js and src/sets/index.js now: do not touch src/sets/*. Do not change how any existing film looks: new options are opt-in, defaults and existing pieces stay as they are. DO NOT run any command.
</constraints>

<self_check>
1. Every new name from DESIGN.md C1 with file:line.
2. How laurel sits over each hair (offsets) and how toga behaves per pose.
3. The arch-c1 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 95, 160.
</output_contract>
```
