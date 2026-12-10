# JOB C1: Violet's cast pieces: hair, caps, held props, poses, face extras (high)

```
<role>
You are the character artist of this engine. You built the hats, hair, held props (watercan, fishingrod, stick), poses and face extras (onfire, singed) in src/characters/. Now you add the pieces for a true LitRPG-style story about Violet Jessop, the stewardess who survived the Olympic collision, the Titanic and the Britannic.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\unsinkable\DESIGN.md : section 2 (cast and new pieces). The names are fixed.
3. Code: src/characters/hairHatsProps.js (how hats, hair, extras and held props are built and toggled; the watercan/fishingrod/stick block near line 2041 is your template for held props), src/characters/poses.js (poses; drink and swingstick as templates), src/characters/faces.js (face extras onfire, singed: how a face extra is timed via face keys), src/characters/Character.js, films/light-c1/film.json (the test film that shows those pieces).
</read_first>

<spec>
1. Hair `stewbun`: dark brown (#3b2a20) hair parted in the middle with a low bun at the back, reads from front and 3/4 view.
2. Hat `stewcap`: a small white frilled stewardess cap sitting on top of the head (a band with a scalloped frill), toneMapped false is not needed but keep it off-white (#f4f1ea) so bloom does not blow it out.
3. Hat `officercap`: a peaked officer's cap: white top, black band, black glossy visor, small gold badge.
4. Held props, usable both in cast extras and film-timed the same way watercan is: `toothbrush` (bone white handle, a row of bristles, about 0.6 head diameters long, held upright in the hand so it reads as a trophy at MS), `baby` (a swaddled bundle in a cream blanket with a small round pink face and closed eyes, held at the chest), `lifebelt` (a white ring with four red bands worn around the torso at chest height, does not hide the face).
5. Poses: `brushteeth` (the hand holding the toothbrush at the mouth, a small side-to-side scrub as a pure function of time, the other arm relaxed), `cradle` (both forearms across the chest holding the baby; the baby prop sits in that crook), `swim` (arms paddling forward alternately, body upright as if treading water; pure function of time), `jump` (arms up, knees bent: a leap pose).
6. Face extras, timed via face keys exactly like onfire: `sick` (pale green cheeks, a sweat drop, droopy lids), `wet` (water drips falling from the head as a pure function of time and a highlight on the hair).
7. Everything opt-in: no existing character, film or default changes look.
8. Test film films/uns-c1/film.json (slug "uns-c1", 1080 x 1920, 30 fps, 10 s, set "placeholder" or the set light-c1 uses, light as light-c1): shot 1 (0-2.5 s) MS violet stand with stewcap, stewbun, apron, collar, holding toothbrush; shot 2 (2.5-5 s) MS violet cradle with baby, officer beside her; shot 3 (5-7.5 s) MS violet in lifebelt, pose swim, face wet; shot 4 (7.5-10 s) MS littlev (bodyH 0.62, stewbun, face sick) and violet brushteeth.
9. test/uns-c1/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/characters/hairHatsProps.js, src/characters/poses.js, src/characters/faces.js (add only; existing keys unchanged), films/uns-c1/film.json, test/uns-c1/PLAN.md. Another worker is writing src/sets/liner.js now: do not touch src/sets or src/cards.js. Deterministic: no Math.random, no Date. Every easing you call must exist in src/core/time.js. DO NOT run any command.
</constraints>

<self_check>
1. Every new key with file:line, and how a film turns it on (cast extras / face key / film-timed held prop).
2. The size of each held prop as a fraction of head diameter.
3. The uns-c1 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 40, 110, 190, 260.
</output_contract>
```
