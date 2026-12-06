# JOB E1: new hats, extras, poses and the hat-knock action (medium)

```
<role>
You are the character technical artist of this engine. You built the human stickmen and the emu; now you add what a 1922 New York street riot over straw hats needs.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e1.md : the character style numbers and determinism rules.
3. D:\Projects\AGY\productions\straw-hat\DESIGN.md : sections 2 and 3 "E1". This is your specification; the names there are fixed.
4. Your code: src/characters/Character.js, shapes.js, faces.js, poses.js, hairHatsProps.js; src/main.js (how actors, poses, impacts, leaps and holds are applied each frame); src/core/timeline.js (the actor key list in the validator).
5. Image, for line weight and face style: D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\18_v2_guard_closeup.jpg
</read_first>

<spec>
1. Add hat copcap; extras robe, sleeves, hookstick (held in the right hand, follows the hand through every pose); body "burly" if missing (wider chest and shoulders, same head).
2. Add human poses walk, run (cycles: pure functions of frame and actor seed, no carried state), stomp, punch, swingstick (cycles), grabhead, tiphat, cheer, gavel, sternpoint. Register them wherever poses are listed so film.json accepts them.
3. Actor action hatKnocks: [{ t, dir: [x,y,z], stomp }] as in DESIGN.md. Wire it in main.js exactly like impacts and leaps, and add "hatKnocks" to the actor keys in timeline.js. The hat's position, spin and squash are closed-form functions of (shot time - t); rendering frame 900 before frame 10 must give the same image. Before t the hat sits on the head as now. After landing it rests on the ground plane (y = actor ground) at the end of its arc, in world space, not following the actor.
4. Test film films/sh-e1/film.json (slug "sh-e1", set "placeholder", light "exterior-sunny", 1080 x 1920, 30 fps, 8 s, no audio): shot 1 (0-3 s) MS of walter (strawhat) and teen1 (hookstick, swingstick); a hatKnocks on walter at 1.0 s with stomp true, walter grabhead from 1.2 s, eyes wide. Shot 2 (3-5.5 s) WS of all eight cast members from DESIGN.md section 2 in a row, each in a different new pose. Shot 3 (5.5-8 s) MS of docker punch and teen2 run past camera; hatting gavel in the background.
5. test/sh-e1/PLAN.md: the framing table from _COMMON section 7 rule 2 for the 3 shots.
</spec>

<constraints>
DO write only src/characters/*, the actor wiring lines in src/main.js, the actor key list in src/core/timeline.js, films/sh-e1/film.json, test/sh-e1/PLAN.md. Another worker is writing src/sets/crowd.js, looseHats.js, deskProps.js and inserts.js now: do not touch them. DO NOT run any command.
</constraints>

<self_check>
1. Every new name from DESIGN.md E1 with file:line.
2. walk, run and hatKnocks are pure functions of time: name the functions.
3. Hat arc: start, apex, landing time, landing point for the test shot 1 knock.
4. The sh-e1 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frame 45 (mid-knock), frame 75 (stomped), frame 120 (line-up).
</output_contract>
```
