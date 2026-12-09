# JOB C1: ranger hat, flames, soot, no-brows, smoke, held props, and the HUD cards hpbar / stat / float (high)

```
<role>
You are the character technical artist and motion-graphics coder of this engine. You built the stickmen, hats, held props, face extras (rage, toothbrush) and the explainer cards; now you dress a park ranger who keeps getting struck by lightning and add a video-game HUD on top of the film.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e1.md : character style numbers and determinism rules.
3. D:\Projects\AGY\productions\lightning\DESIGN.md : sections 1, 2, 3 "C1" and 4. Your specification; the names are fixed.
4. D:\Projects\AGY\productions\lightning\SHOTLIST.md : every shot with a character, and the full "Cards" list (every card the film will use must render right with your code).
5. Your code: src/characters/Character.js, shapes.js, faces.js (face extras rage, toothbrush, walrusmoustache; how timed face keys and extras are applied), poses.js, hairHatsProps.js (hats like bowler and fedora, createPropsSet and held props like cane); src/main.js (how actors, faces, holds and cards are applied); src/cards.js (panel, counter, badge: drawing, pop-in, fonts, "times"); src/materials/gloss.js; films/chap-c1/film.json and films/chaplin/film.json (working films with cards and timed face extras).
</read_first>

<spec>
1. Hat rangerhat, face extras onfire and singed, brows value none, extra smoke (timed like rage), held props watercan, fishingrod, stick, per DESIGN.md C1, registered wherever hats, face extras, brows, extras and held props are listed so film.json accepts them. Pure functions of time; no new poses.
2. onfire: flames flicker by time and sit on top of the head; with rangerhat on they rise around the crown and from under the brim, never hidden inside the hat. Readable at WS (roughly a third of the head height) and not covering the eyes at CU.
3. Card kinds hpbar, stat and float in src/cards.js per DESIGN.md C1, added to CARD_KINDS; panel, counter and badge unchanged. All drawing a pure function of film time (blink, ease, damage ghost, float rise). Draw in the same canvas pass and fonts as the existing cards. The hpbar sits under the safe top margin and never overlaps the caption band (y 0.64 to 0.76).
4. If timeline validation lists allowed card fields or face values, extend the lists (opt-in only).
5. Test film films/light-c1/film.json (slug "light-c1", set "placeholder", light "exterior-sunny", 1080 x 1920, 30 fps, 6 s, no audio, "look": { "env": 0.8, "dof": { "aperture": 10, "maxBlur": 10 } }, cast roy and boss exactly as DESIGN.md section 2): shot 1 (0-2 s) MS roy and boss side by side, roy with watercan, onfire on roy from 1.0, hpbar card for the whole film with keys 0 v 100, 1.0 v 40, 3.0 v 4, 5.0 v 100 label "LV 7  ROY SULLIVAN"; float "-15 HP" at 1.0 to 2.0; shot 2 (2-4 s) CU roy, brows none, singed, smoke, stat card 2.2 to 4.0 (header "CLASS UNLOCKED", title "HUMAN LIGHTNING ROD", tier "cursed", one line timed at 3.0); shot 3 (4-6 s) MS roy with fishingrod, then stick and swingstick at 5.0, stat card tier legendary 4.2 to 6.0, badge "STRIKE 7/7" 4.0 to 6.0.
6. test/light-c1/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/characters/*, src/cards.js, the key lists in src/core/timeline.js and the face/card application in src/main.js only if strictly needed, films/light-c1/film.json, test/light-c1/PLAN.md. Another worker is writing src/sets/shenandoah.js, src/sets/index.js and src/light/presets.js now: do not touch src/sets/* or src/light/*. Do not change how any existing film looks: new options are opt-in, defaults and existing pieces stay as they are. Deterministic: no Math.random, no Date. Every easing you call must exist in src/core/time.js (check first). DO NOT run any command.
</constraints>

<self_check>
1. Every new name from DESIGN.md C1 with file:line.
2. How onfire sits with and without rangerhat; how smoke and singed switch on in time; the exact film.json syntax for each, also written in a comment at its definition.
3. Every card in SHOTLIST.md "Cards" checked against your fields (list any field you did not support).
4. The light-c1 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 40, 100, 160.
</output_contract>
```
