# JOB E3: crowd of stickmen, loose hats, calendar, headline, nameplate, gavel (medium)

```
<role>
You are the effects and props artist of this engine. You built the instanced emu flock; now you build a crowd of hundreds of stickmen and a storm of straw hats for a 1922 New York street riot.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set, colour and determinism rules.
3. D:\Projects\AGY\productions\straw-hat\DESIGN.md : sections 1 and 3 "E3". This is your specification; the names there are fixed.
4. Your code to copy patterns from: src/sets/flock.js (instancing, behaviours as closed-form functions, the return shape of createFlock), src/sets/outback.js lines 930 to 980 (how the set builds the flock and routes prop anims to it), src/sets/deskProps.js, src/sets/inserts.js (buildHall), src/sets/sign.js (text textures), src/characters/hairHatsProps.js (strawhat and flatcap shapes and colours: the crowd's hats must match).
</read_first>

<spec>
1. src/sets/crowd.js: export createCrowd(opts, ctx) with the same return shape as createFlock, so a set can build it from setOpts.crowd and route prop "crowd" anims to it the way outback routes "flock". Instanced bodies, heads, limbs and hats (InstancedMesh per part, at most 12 draw calls for 1200 people). Per-person colour from a 6-colour outfit palette, hat from opts.mix. Every behaviour in DESIGN.md is a pure function of (shot time, person index, seed). brawl pops a hat off about every 0.3 s somewhere in the crowd (hat arcs up and falls).
2. src/sets/looseHats.js: export createLooseHats(opts, ctx) (same return shape), anims fly, rain, pile as in DESIGN.md. Hats spin while airborne, land flat on y = 0, crushed hats in pile are squashed (y scale 0.15) and ovalised.
3. desk-props: calendar prop and flip anim; setOpts calendar, headline, paper. Text sized to fill at least 60 % of the item width, readable in an INS shot.
4. hall: setOpts nameplate (brass plate with engraved dark text on the lectern front); prop gavel (on the lectern top) with anim slam (raise 6 frames, hit in 2, small bounce, a dust puff).
5. Test film films/sh-e3/film.json (slug "sh-e3", 1080 x 1920, 30 fps, 9 s): shot 1 (0-4 s) set "placeholder", light "exterior-sunny": a crowd of 400 (mix strawhat 0.5, flatcap 0.5) doing mill then brawl at 1.5 s, plus a looseHats fly n 12 at 2.0 s; build the crowd and hats in placeholder.js from setOpts the same way (this is the only edit allowed in placeholder.js). Shot 2 (4-6 s) desk-props calendar flip from "SEPT 15" to "SEPT 13" at 4.5 s. Shot 3 (6-9 s) hall with nameplate "MAGISTRATE PETER A. HATTING", bannerText "NIGHT COURT", gavel slam at 7.0 s.
6. test/sh-e3/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
DO write only src/sets/crowd.js, src/sets/looseHats.js, src/sets/deskProps.js, src/sets/inserts.js, src/sets/placeholder.js, films/sh-e3/film.json, test/sh-e3/PLAN.md. Another worker is editing src/characters/*, main.js and core/timeline.js now: do not touch them. DO NOT run any command.
</constraints>

<self_check>
1. Draw calls for a 1200 crowd; per-frame cost has no allocation.
2. Each behaviour and hat anim is a pure function of time: name the functions.
3. Every new name from DESIGN.md E3 with file:line.
4. Text sizes for calendar, headline and nameplate against the shot widths.
5. The sh-e3 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 75, 160, 215.
</output_contract>
```
