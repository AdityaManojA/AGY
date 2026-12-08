# JOB C1: Hitler's hair, the Tramp (curly hair, bowler, cane), toothbrush moustache, rage tint (medium)

```
<role>
You are the character technical artist of this engine. You built the stickmen, hats, held props, the Greek cast, the court of Versailles and the Roman toga; now you dress two 1889-born rivals for a comedy game show.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e1.md : character style numbers and determinism rules.
3. D:\Projects\AGY\productions\chaplin\DESIGN.md : sections 1, 2 and 3 "C1". Your specification; the names are fixed. Note the rules in the header: no Nazi symbols of any kind.
4. D:\Projects\AGY\productions\chaplin\SHOTLIST.md : every shot with a character. Each must be buildable with your pieces and the existing poses.
5. Your code: src/characters/Character.js, shapes.js, faces.js (face extras walrusmoustache, roundglasses, blush; how face keys are applied over time), poses.js, hairHatsProps.js (sidepart, tophat, laurel, toga, createPropsSet and held props); src/main.js (how actors, faces and holds are applied); src/materials/gloss.js; films/arch-c1/film.json (a working test film).
</read_first>

<spec>
1. Hair hitlerhair and curly, hat bowler, face extras toothbrush and rage, held prop cane, per DESIGN.md C1, registered wherever hair, hats, face extras and held props are listed so film.json accepts them. Pure functions of time; no new poses.
2. rage must be switchable at a time inside a shot (face key), and off by default. Document the exact film.json syntax in your reply and in a comment at its definition.
3. bowler sits correctly over curly and over a bare head; the cane reads in stand, walk, tiphat, shout, cheer and armswide.
4. Test film films/chap-c1/film.json (slug "chap-c1", set "placeholder", light "exterior-sunny", 1080 x 1920, 30 fps, 6 s, no audio, "look": { "env": 0.8, "dof": { "aperture": 10, "maxBlur": 10 } }): shot 1 (0-2 s) MS line-up hitler, chaplin, judge (cast exactly as DESIGN.md section 2), chaplin tiphat at 1.0; shot 2 (2-4 s) MCU hitler shout from 2.2, rage on at 3.0; shot 3 (4-6 s) MS chaplin armswide then cheer at 4.8, babyc sitting beside him.
5. test/chap-c1/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/characters/*, the key lists in src/core/timeline.js and the face application in src/main.js only if strictly needed for the timed rage, films/chap-c1/film.json, test/chap-c1/PLAN.md. Another worker is writing src/sets/gameshow.js and src/sets/index.js now: do not touch src/sets/*. Do not change how any existing film looks: new options are opt-in, defaults and existing pieces stay as they are. Every easing you call must exist in src/core/time.js. DO NOT run any command.
</constraints>

<self_check>
1. Every new name from DESIGN.md C1 with file:line.
2. How bowler sits over curly (offsets), how the cane attaches, how rage switches on.
3. The chap-c1 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 95, 160.
</output_contract>
```
