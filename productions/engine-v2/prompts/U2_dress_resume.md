# JOB U2: ground clutter and textured ground for every set (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Next to a reference reel our sets look clean and empty: flat ground, big bare plazas. The reference is packed with small things: dirt clods, stones, grass tufts, wheat, planks, scattered story props, lanterns. Build a reusable set-dressing module any set can use. Writes allowed only in the files listed under <files>.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md
2. D:\Projects\AGY\docs\research\REF_TRENCHES.md (sections 2 to 4)
3. Reference stills (copy the craft and density, never the content): D:\Projects\AGY\productions\engine-v2\refs\t_1.jpg, t_8.jpg, t_19.5.jpg, t_29.jpg, t_36.jpg. Our current look: refs\ours_pisa.jpg.
4. src/sets/index.js (buildSet(name, opts, ctx) and its cache), src/main.js around line 83 (how shot.setOpts reaches a set), src/sets/pisa.js and src/sets/outback.js (how a set returns anchors and props), src/materials/*.js, src/core/ rng helper.
</read_first>

<files>
New: src/sets/dress.js. Edit: src/sets/index.js (only to apply dressing inside buildSet), src/materials/ (only if you add a painted-ground material in a new file), films/u2-dress/, test/u2-dress/. Do not edit any individual set file.
</files>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools, with the exact paths given here. Do not try to list folders. The orchestrator runs validation and renders after you finish and will send fixes.
Engine files you may need: src/materials/gloss.js, src/materials/painted.js, src/core/time.js (rng), src/core/timeline.js (validateFilm), src/main.js, src/sets/index.js, src/cards.js, src/captions.js, src/light/presets.js, src/light/env.js, src/characters/{Character,faces,hairHatsProps,poses,shapes}.js, src/sets/{pisa,outback,greece,manhattan}.js, films/manhattan-test/film.json, test/manhattan-test/PLAN.md, films/pisa/film.json.
</tools>

<resume>
An earlier run of this exact job was cut off by a quota limit partway through. Some of your files are already written (for this job see git-visible changes in the files under <files>, e.g. src/sets/dress.js, src/materials/ground.js, src/characters/faces.js, src/light/env.js). Read those files first, keep what is correct, and finish only what is missing from the spec. Do not start over.
</resume>

<spec>
A. src/sets/dress.js exports dressSet(root, spec, seed). spec comes from shot.setOpts.dress in film.json, for example:
   "setOpts": { "dress": { "ground": "dirt", "clutter": ["stones","clods","grass","flowers"], "density": 1.0, "area": [cx, cz, radius], "props": [{ "kind": "pins", "count": 6, "area": [x, z, r] }] } }
   buildSet calls it after the builder when opts.dress exists (cache key already includes opts). No dress key = set renders exactly as today.
B. Ground: "dirt", "grass", "mud", "sand", "cobble": a Canvas2D-painted texture (mottled colour, small strokes, darker patches, no tiling seams visible at 10 m) on a ground disc/plane over the area, slightly above the set's ground to avoid z-fighting.
C. Clutter kinds, all low-poly, flat-shaded painted look, varied size/rotation/colour from the seeded rng (no Math.random): stones, clods (dirt lumps), pebbles, grass (tufts of 5 to 9 blades), wheat (tall golden stalks in clumps), flowers (red/blue poppy-like dots on stems), planks, debris (splinters, small boards), leaves. Must be cheap: use InstancedMesh per kind or merged geometry; stay under 2,000 draw calls total and under 20 ms extra build time per set on this machine. Keep a clear radius around any anchor listed in spec.keepClear (array of [x,z,r]) so characters' feet stay visible.
D. Story props helper kinds (scatter a handful): "pins" (bowling-pin-like white skittles), "crates", "barrels", "sandbags", "lanterns" (with a small warm emissive glow), "rocks-big". These are generic; sets keep their own unique hero props.
E. Determinism: the same seed + spec gives the identical scene on every render.
F. films/u2-dress/film.json + test/u2-dress/PLAN.md: 6 shots, about 1.5 s each, on existing sets (use pisa, outback and one other), each shot showing a different ground + clutter mix, at least two shots at character eye level with a stickman standing in the clutter (feet visible) and one low ground-level shot. Captions off.
</spec>

<done_when>
All files written. Reply with: what you added (names, film.json fields), anything not done, and the exact list of files you created or changed. The orchestrator will validate and render.
</done_when>
```
