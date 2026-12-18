# JOB J1: St. Louis 1904 marathon set (high)

```
<role>
You maintain the stickman engine in /Users/aditya/Desktop/Projects/AGY/stickman-engine (this Mac; older docs say D:\Projects\AGY\..., which is the same tree at /Users/aditya/Desktop/Projects/AGY/...). Build a new set, "stlouis", for a 51 s comic-history short about the 1904 Olympic marathon in St. Louis. Writes allowed only in: src/sets/stlouis.js (new), src/sets/index.js (one import line and one BUILDERS entry, nothing else), films/j1-stlouis/ and test/j1-stlouis/ (a test film).
</role>

<read_first>
1. /Users/aditya/Desktop/Projects/AGY/productions/stickman-demo/prompts/_COMMON.md (read its D:\Projects\AGY\ paths as /Users/aditya/Desktop/Projects/AGY/)
2. /Users/aditya/Desktop/Projects/AGY/productions/marathon-1904/SCRIPT.md (story, shot and look plan)
3. /Users/aditya/Desktop/Projects/AGY/docs/research/REF_TRENCHES.md section 4 (dense, cluttered, lived-in sets)
4. src/sets/index.js, src/sets/outback.js (dirt, fields, fences, the truck in src/sets/warProps.js) and src/sets/northend.js (the newest set: build style, anchors, setOpts states, how it returns { group, anchors, dispose }), src/sets/manhattan.js (buildCar: copy its approach for a 1904 open car), src/sets/crowd.js (createCrowd for the stadium stands), src/sets/dress.js (top comment: films add ground clutter via setOpts.dress), src/materials/*.js, src/core/time.js (seeded rng).
</read_first>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with the exact paths given here. Do not list folders. The orchestrator validates and renders after you finish and will send fixes.
Engine files you may need: src/main.js, src/sets/index.js, src/sets/{outback,northend,manhattan,crowd,dress,warProps,sign}.js, src/materials/{gloss,painted,ground}.js, src/core/time.js, src/core/timeline.js (validateFilm), src/light/presets.js, films/m1-northend/film.json, films/v2-showcase/film.json, films/molasses/film.json.
</tools>

<spec>
A. Place: rural Missouri outside St. Louis, August 1904, stylised and readable on a phone. Two zones in one set, far enough apart that a camera in one never sees the other:
   Zone "road": a dusty dirt country road winding through dry fields, split-rail fences, a farmhouse and barn in the distance, telegraph poles, low hills, summer haze. Beside the road: a stone farm well with a little roof, a crank and a rope, and a wooden bucket (Otto's) on the well's edge. A small apple orchard (5 to 8 short trees with red apples, a few apples on the ground) on one side of the road, a bit further along.
   Zone "stadium": a 1904 stadium finish: a cinder track curving past wooden grandstands with bunting (red, white, blue), a white finish-line tape between two posts, a small judges' stand with a flag. Fill the stands with createCrowd.
B. Hero prop: a 1904 open motor car (high wheels with spokes, open seats, brass lamps, no roof), sized for 2 to 3 stickmen sitting in it, with anchors for its seats ("car.seat.front", "car.seat.back") and a "car.side" anchor beside it at road level. setOpts.car (string): "none" (no car), "driving" (on the road, moving along it over the shot, a dust cloud trailing behind it from emitter), "parked" (still, on the road), "broken" (stopped at the roadside, bonnet open, a puff of steam from the engine, one wheel at an angle).
C. setOpts.dust: 0..1, a global amount of hanging dust haze and drifting dust particles over the road zone (deterministic from shot time).
D. setOpts.bucket (string): "full" (water to the brim, with a glint) or "empty".
E. Anchors (report their world positions): "road.wide", "road.close", "well", "well.bucket", "orchard", "orchard.tree" (the foot of one tree, for a runner napping against it), "car.*" as above, "stadium.wide", "stadium.finish" (on the track at the tape), "stadium.stands".
F. Determinism: seeded rng only, no Math.random, no Date.now. Under 2,000 draw calls with dress on top. Old films must not change (only add the new set).
G. films/j1-stlouis/film.json + test/j1-stlouis/PLAN.md: 6 shots of about 1.5 s, captions off, showing: a wide of the road with the well and car "driving" with dust 0.7; a close of the well with the full bucket; the orchard with a stickman sitting against "orchard.tree"; car "broken" at the roadside; the stadium wide with the crowd; a close at "stadium.finish" with a runner breaking the tape. Use light preset warm-day (or the hottest-looking preset in src/light/presets.js) and add setOpts.dress dirt with stones, grass tufts and leaves, keepClear at feet and cameraClear at each camera.
</spec>

<done_when>
All files written. Reply with: what you built (setOpts fields and anchors with their world positions), anything not done, and the exact list of files you created or changed.
</done_when>
```
