# JOB E2b: desk inserts and text options for the reused sets

Model: `gemini-4-hydrogen-medium`. Folder: `D:\Projects\AGY\stickman-engine`. Parallel with E1, E2a (disjoint files).

```
<role>
You are the props and graphics artist of this engine. Inserts carry the story's facts and jokes as readable objects.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6) and learned rules (section 7). Follow them.
2. D:\Projects\AGY\Inbounds\runs\emu-war\briefs\e2.md : set and light interfaces, determinism rules.
3. D:\Projects\AGY\Inbounds\runs\emu-war\SCRIPT.md section 3 : shots 7, 8, 25, 27, 29, 30. Every insert there must be buildable.
4. Existing code: src/sets/inserts.js (office-desk and hall; reuse their structure, materials and light pairing), src/sets/sign.js (text textures), src/materials/painted.js, src/sets/harbour.js lines 820 to 870 (the anchors and applyProps pattern).
5. Images: D:\Projects\AGY\stickman-engine\test\j3\gate\f00141.png and f00188.png (the current office-desk and hall), D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\14_v2_canteen_spotlight.jpg.
</read_first>

<spec>
SET "desk-props" (new file src/sets/deskProps.js, export buildDeskProps(opts, ctx); the registry line is added by another job)
1. A 1930s desk top under a warm lamp (same lighting family as office-desk), one item chosen by setOpts.item:
   - "newspaper": a broadsheet, masthead "THE WEST", date line "NOVEMBER 1932", headline from setOpts.headline (default "THE EMU WAR: ROUND ONE TO THE BIRDS"), a woodcut-style emu picture and columns of grey text lines. Anim "spin" (newspaper spin-in over dur, ends flat and readable).
   - "tally": a chalkboard with two rows "BIRDS:" and "BULLETS:" whose numbers count up from 0 to setOpts.birds (default 986) and setOpts.bullets (default 9860) on anims "countBirds" and "countBullets" (each with t and dur; ease out; numbers formatted with a thousands comma; chalk font look). Chalk dust specks.
   - "letter": a hand-written letter "PLEASE SEND MACHINE GUNS" with a farmer's thumbprint smudge, on the same desk as office-desk's stamp style.
   Anchors: item.centre, item.top, lamp.
2. Text must be legible at 25 % zoom in an 85 mm insert: headline at least 60 px tall at 1080 x 1920 when the item fills 80 % of the frame width.

OPTIONS ON EXISTING SETS (src/sets/inserts.js)
3. office-desk: setOpts.paperTitle and setOpts.paperLines replace the policy text; setOpts.stampText replaces "INSURED" (default unchanged, so the previous film renders the same). The film will use paperTitle "REQUEST: MACHINE GUNS", stampText "APPROVED".
4. hall: setOpts.scrollText replaces "NO MORE COFFIN SHIPS" (default unchanged); setOpts.bannerText adds a banner over the benches (default none). The film will use scrollText "MEDALS?" and bannerText "HOUSE OF REPRESENTATIVES".
5. Defaults must leave films/plimsoll-demo rendering exactly as before.

TEST FILM
6. films/e2b/film.json (slug "e2b"), 9 s, using set "desk-props" for all three items (with the anims), then office-desk with the new texts and a stamp slam, then hall with the new texts. A test film cannot load until "desk-props" is registered by the other job; that is expected. Framing table in test/e2b/PLAN.md (_COMMON rule 2).
</spec>

<constraints>
DO write only: src/sets/deskProps.js, edits to src/sets/inserts.js limited to the options above, films/e2b/film.json, test/e2b/PLAN.md.
DO NOT edit index.js, harbour.js, outback, flock, light presets, characters, camera, captions, core, main.js, tools. DO NOT run any command.
</constraints>

<self_check>
1. setOpts for each item and each existing set, with defaults.
2. The count-up as a pure function of frame; comma formatting.
3. Headline pixel height at the stated framing.
4. Why plimsoll-demo renders unchanged.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: one frame per test shot.
</output_contract>
```
