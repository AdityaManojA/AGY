# JOB M1: North End set with the molasses tank (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Build a new set, "northend", for a 54 s comic-history short about the Great Molasses Flood (Boston, 15 January 1919). Writes allowed only in: src/sets/northend.js (new), src/sets/index.js (one import line and one BUILDERS entry, nothing else), films/m1-northend/ and test/m1-northend/ (a test film).
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md
2. D:\Projects\AGY\productions\molasses\SCRIPT.md (story, shot and look plan)
3. D:\Projects\AGY\docs\research\REF_TRENCHES.md section 4 (dense, cluttered, lived-in sets)
4. src/sets/index.js, src/sets/street.js and src/sets/harbour.js (closest existing sets: copy their build style, materials, anchors and how they return { group, anchors, dispose }), src/sets/manhattan.js and src/sets/pisa.js (how a set takes opts and animates parts over time, if it does), src/sets/dress.js (top comment: setOpts.dress for ground clutter; you do not need to add clutter yourself, films add it via dress), src/materials/*.js, src/core/time.js (seeded rng).
</read_first>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with the exact paths given here. Do not list folders. The orchestrator validates and renders after you finish and will send fixes.
Engine files you may need: src/main.js, src/sets/index.js, src/sets/{street,harbour,manhattan,pisa,dress}.js, src/materials/{gloss,painted,ground}.js, src/core/time.js, src/core/timeline.js (validateFilm), src/light/presets.js, films/u2-dress/film.json, films/v2-showcase/film.json, films/citicorp/film.json.
</tools>

<spec>
A. Place: Boston's North End waterfront, 1919, stylised and readable on a phone. Commercial Street as a cobbled street (use the cobble look; films will also dress it), 3 to 5 storey brick tenements and a firehouse along one side, the harbour and a wharf behind, and an elevated railway on riveted steel girders running along the street at about 2nd-storey height, with one short train car on it.
B. Hero prop: the molasses tank, about 15 m tall and 27 m across (scale it so it dominates a wide shot but still fits frame with the street), riveted steel plates in rings, painted a dull brown with streaks, a ladder, a walkway at the top, and visible drip stains running down the seams. Anchors at its base for a child standing under a drip (anchor "tank.drip") and for a wide view of the street ("street.wide", "street.close", "rail.under", "firehouse", "wharf").
C. Tank states via setOpts.tank (string), so each shot picks one:
   - "intact": standing, with 3 to 5 slow dark drips falling from seams (animated, deterministic from the shot time).
   - "popping": same tank, rivets popping out along one vertical seam as small dark bolts flying off with a short puff, the seam bulging; deterministic over the shot.
   - "burst": the tank split open along that seam, plates peeled outward, mostly empty, brown coating inside.
   - "gone": only the base ring and twisted plates on the ground, the area coated brown and glossy.
D. The wave via setOpts.wave: { "progress": 0..1 } or { "from": 0, "to": 1 } animated across the shot. A glossy dark-brown molasses sheet that rolls out from the tank base down Commercial Street: at progress 0 nothing, at 0.5 a 7 to 8 m tall curling front halfway down the street, at 1 the street flooded about 1 m deep and glossy. Use a gloss material (low roughness, dark brown, warm highlights). The wave front must look thick and slow, like syrup, not water (rounded lip, no spray).
E. After states via setOpts.after: true: the street, girders and buildings near the tank coated brown and glossy up to about 1 m, one elevated-railway girder visibly bent down, a crushed small wooden house or shed, crates and barrels stuck in the syrup.
F. Determinism: seeded rng only, no Math.random, no Date.now. Under 2,000 draw calls with dress on top. Old films must not change (only add the new set).
G. films/m1-northend/film.json + test/m1-northend/PLAN.md: 6 shots of about 1.5 s, captions off, showing: a wide of the street with the intact tank and the train; a low close of the tank base with drips (a kid stickman under it, from anchor tank.drip); "popping"; the wave at progress 0.5 seen down the street; "burst" with after: true; "gone" with after: true at the wharf. Use light presets warm-day and fog-day; add setOpts.dress cobble with crates, barrels, leaves, keepClear at feet and cameraClear at each camera.
</spec>

<done_when>
All files written. Reply with: what you built (setOpts fields and anchors with their world positions), anything not done, and the exact list of files you created or changed.
</done_when>
```
