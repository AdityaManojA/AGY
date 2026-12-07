# JOB E1: the plane, riding, new hat, extras and poses (high)

```
<role>
You are the character and vehicle technical artist of this engine. You built the stickmen, the emu, the hats and the street car; now you build what a 1956 stolen-plane story needs.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e1.md : character style numbers and determinism rules.
3. D:\Projects\AGY\productions\bar-bet\DESIGN.md : sections 1, 2 and 3 "E1". This is your specification; the names there are fixed.
4. Your code: src/characters/Character.js, shapes.js, faces.js, poses.js, hairHatsProps.js (how hookstick follows the hand); src/sets/street.js (how the car prop is built, animated and routed: search "car"); src/sets/crowd.js (createCrowd return shape); src/sets/placeholder.js (how crowd and hats are wired into a set for tests); src/main.js (how actors, poses, impacts, leaps, holds and hatKnocks are applied each frame, and where props are animated); src/core/timeline.js (actor key list, prop anim key list PROP_ANIM_KEYS).
5. Image for line weight and face style: D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\18_v2_guard_closeup.jpg
</read_first>

<spec>
1. src/sets/plane.js: createPlane(opts, ctx) and the anims taxi, fly, land, wobble, engine exactly as DESIGN.md. Every anim is a closed-form function of (shot time - t): no state carried between frames. Expose the pilot seat as a named Object3D ("seat.pilot") so riders can follow it. Painted materials like the car, ink outline on the body like the characters.
2. Wire the plane into src/sets/placeholder.js only (setOpts plane / plane2, props "plane" / "plane2") so the test film can use it. Street wiring is a later job.
3. Actor key ride as DESIGN.md: in main.js, after props are animated for the frame, the rider's group copies the seat's world transform; the pose "pilot" is applied while riding. Add "ride" to the actor keys and any new anim fields (path, from, to, at, on) to PROP_ANIM_KEYS in timeline.js.
4. Hat fedora, extras apron and mug, poses drink, slapcounter, pilot, tiptoe, hiccup, jawdrop, wipeglass, registered wherever hats, extras and poses are listed so film.json accepts them.
5. Test film films/bb-e1/film.json (slug "bb-e1", set "placeholder", light "exterior-sunny", 1080 x 1920, 30 fps, 8 s, no audio): shot 1 (0-3 s) WS: the plane lands (land from [0,12,-60] at [0,0,0], dur 3) with tommy riding; shot 2 (3-5 s) MCU of tommy riding the plane in flight (fly on a gentle curve, wobble on), his face readable in the side window; shot 3 (5-8 s) MS line-up of tommy (drink with mug), barman (wipeglass, apron), doubter (fedora, jawdrop), patron1 (hiccup), patron2 (slapcounter).
6. test/bb-e1/PLAN.md: the framing table from _COMMON section 7 rule 2 for the 3 shots.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/plane.js, src/sets/placeholder.js, src/characters/*, the actor and prop wiring lines in src/main.js, the key lists in src/core/timeline.js, films/bb-e1/film.json, test/bb-e1/PLAN.md. Another worker is writing src/sets/bar.js, deskProps.js, inserts.js, sets/index.js and light/presets.js now: do not touch them. Do not change how any existing film looks: new options are opt-in. DO NOT run any command.
</constraints>

<self_check>
1. Every new name from DESIGN.md E1 with file:line.
2. Name the functions that make taxi, fly, land, wobble and ride pure functions of time.
3. The land arc for the test: height at 0, 25, 55 (touch), 75 and 100 % of dur; the stop point.
4. The bb-e1 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frame 50 (touchdown), frame 120 (pilot in the window), frame 200 (line-up).
</output_contract>
```
