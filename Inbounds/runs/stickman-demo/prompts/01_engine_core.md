# JOB J1: engine core and capture tools

Model: `gemini-4-hydrogen-medium`. Mode: `accept-edits`. Folder: `D:\Projects\AGY\stickman-engine`. Runs alone, first.

---

```
<role>
You are a graphics engineer building the deterministic core of a three.js film renderer and its headless capture tools.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules for every job, and the reply shape. Follow it exactly.
2. D:\Projects\AGY\Inbounds\runs\stickman-demo\CONTRACT.md : every path, signature and schema you must implement. Sections 2, 3, 4.1 to 4.3, 5, 6, 7 are yours.
3. D:\Projects\AGY\Inbounds\3D-Styles-Pack\ink-story-shorts\previs\capture.mjs : a working example of headless deterministic capture with puppeteer-core and system Chrome on this machine. Take the approach (local static server, wait for ready, call renderFrame per frame, ffmpeg encode). Do not copy its film-specific logic.
4. D:\Projects\AGY\Inbounds\3D-Styles-Pack\ink-story-shorts\previs\package.json : the dependency versions known to work here.
</read_first>

<context>
Nothing exists yet in the project folder except test/p0. After you, three workers will replace the placeholder modules in parallel (characters, sets and light, camera and captions). They can only succeed if your core runs end to end with placeholders and if you implement the contract exactly.
The orchestrator will run: npm install, then the commands in <self_check>. You cannot run anything.
</context>

<spec>
1. package.json: "type": "module"; dependencies three (^0.170.0) and puppeteer-core (^23.11.1) only; scripts: "capture", "sheet".
2. index.html: one <canvas id="c" width="1080" height="1920">, an import map mapping "three" and "three/addons/" to ./node_modules/three/, and <script type="module" src="./src/main.js">. Body background #000, no margins, no scrollbars. Query parameters: film (slug, required), frame (integer; if present render that frame once ready), debug (1 shows a small text overlay: frame, shot ids, transition, caption text; the overlay is a DOM element, never drawn into the canvas).
3. src/core/time.js: exactly the exports in CONTRACT 4.2. rng(seed) hashes the string with a 32-bit FNV-1a and feeds mulberry32. Easings are pure functions on [0,1].
4. src/core/timeline.js: buildTimeline(film) per CONTRACT 4.3. Validate the film against CONTRACT section 5: unknown fields, missing required fields, overlapping or unordered shots, a transition longer than the outgoing shot, t1 <= t0. Collect ALL problems and throw one Error listing them, each with shot id and field.
5. src/core/renderer.js:
   a. WebGLRenderer on #c, antialias on, preserveDrawingBuffer true (needed for capture), pixelRatio 1, size 1080x1920, SRGBColorSpace, ACESFilmicToneMapping, exposure 1.05, PCFSoftShadowMap.
   b. Two full-size render targets A and B so two shots can be drawn in one frame and blended.
   c. A post chain applied to the blended result: bloom (UnrealBloomPass: threshold 0.85, strength from the active light preset, radius 0.5), a colour grade pass (lift/gamma/gain + saturation as uniforms), vignette 0.3, film grain 2 % seeded by frame index, then OutputPass, then FXAA. Grain must use the frame index as its seed, not time.
   d. Captions are drawn after the whole chain by calling captions.draw(renderer, frame).
   e. Export createRenderer(canvas) -> { renderShot(target, scene, camera), blend(type, mix, opts), finish(frame, postParams), dispose() }.
6. src/main.js: load films/<slug>/film.json and words.json (words.json may be missing: then no captions), build the timeline, build sets, lights, characters and captions through the contract functions, then expose window.__film exactly as CONTRACT 4.1. renderFrame(i) must be synchronous and must set every animated value from i alone. Resolve __film.ready only after document.fonts.ready and all textures exist.
7. Placeholders, each implementing the contract signature so the pipeline runs before the other jobs land. Put a first-line comment "// PLACEHOLDER: replaced by J2|J3|J4" in each:
   - src/characters/Character.js, faces.js, poses.js: a camera-facing grey capsule with a white circle head. setPose and setFace accept anything and do nothing.
   - src/sets/index.js: one set named anything: a 12 m ground plane, one box, one directional light. anchors: { "origin": [0,0,0] }.
   - src/light/presets.js: applyPreset adds a hemisphere light and returns the contract object with bloom 0.3.
   - src/materials/painted.js, src/fx/particles.js: export empty stubs.
   - src/camera/rig.js: evalCamera linearly interpolates shot.camera.arrive.from to shot.camera.to; applyCamera sets position, lookAt, fov.
   - src/camera/transitions.js: composite supports "cut" and a plain linear "dissolve"; other types fall back to "cut".
   - src/captions.js: createCaptions returns { textAt: () => "", draw: () => {} }.
8. tools/capture.mjs: per CONTRACT section 7. Start a static http server on a free localhost port rooted at the project; launch Chrome headless on the default GPU path first and fall back to --use-gl=angle --use-angle=swiftshader only if context creation fails, and print which was used. Viewport 1080x1920, deviceScaleFactor 1. For each frame: page.evaluate(i => window.__film.renderFrame(i)), then read the canvas with canvas.toDataURL('image/png') inside the page and write the bytes (do not use page.screenshot: it can rescale). Write frames as f%05d.png. Encode with ffmpeg: -framerate 30 -i f%05d.png -c:v libx264 -profile:v high -pix_fmt yuv420p -crf 16 -movflags +faststart; if films/<slug>/audio/mix.wav exists, mux it with -c:a aac -b:a 192k -shortest. Write report.json with frameCount, sha256 of the first and last PNG, total ms, and the GL path used. --verify renders each listed frame in two separate fresh pages and exits 1 with the frame numbers if any differ. Print one progress line per 30 frames. On any page error or console error, print it and exit 1.
9. tools/sheet.mjs: build a contact sheet with ffmpeg from a frames folder: every Nth frame, each tile 216 px wide with its frame number and time burned in the corner (drawtext), tiled to the given columns.
10. tools/sidebyside.mjs: render one frame with capture's machinery, then use ffmpeg to place it left of the reference image, both scaled to 540x960, with labels "OURS f<n>" and "REF <filename>", output one JPG.
11. films/j1/film.json: a 3-second test film, slug "j1", two shots of 1.5 s on the placeholder set, the second arriving by an 8-frame dissolve, the camera moving in both, one placeholder character. films/j1/words.json with 6 words. The loader resolves ?film=j1 to films/j1/. Only PLAN.md goes in test/j1/.
</spec>

<example>
The core of renderFrame, to show the required shape (adapt names, keep the logic):

function renderFrame(i) {
  const s = timeline.at(i);                       // { a:{shot,k}, b:null|{shot,k}, mix, type }
  drawShot(targetA, s.a.shot, s.a.k, i);
  if (s.b) { drawShot(targetB, s.b.shot, s.b.k, i); R.blend(s.type, s.mix, s.opts); }
  else     { R.blend("cut", 0); }
  R.finish(i, postParamsFor(s));                  // bloom, grade, vignette, grain(seed=i), output, fxaa
  captions.draw(R.renderer, i);                   // after everything
}
function drawShot(target, shot, k, i) {
  const set = sets.get(shot);                     // cached
  set.update(i / fps, i);
  for (const a of actorsOf(shot)) a.char.update(i, camera, light);
  applyCamera(camera, evalCamera(shot, k, ctx));
  R.renderShot(target, set.scene, camera);
}
</example>

<constraints>
DO write every file in your column of CONTRACT section 3, plus the placeholders in spec item 7, plus films/j1/* and test/j1/PLAN.md.
DO NOT write real characters, sets, lighting presets, camera moves or captions: other jobs own those.
DO NOT use page.screenshot, requestAnimationFrame loops, or any time source.
DO NOT add dependencies.
Files you may create: package.json, index.html, src/main.js, src/core/*, the placeholder modules listed in spec 7, tools/capture.mjs, tools/sheet.mjs, tools/sidebyside.mjs, films/j1/*, test/j1/PLAN.md, .gitignore (node_modules, out).
Files you must not touch: anything under D:\Projects\AGY\Inbounds.
</constraints>

<self_check>
The orchestrator will run these. Reason through each and mark it pass, fail or not-verifiable.
1. `npm install` succeeds with exactly two dependencies.
2. `node tools/capture.mjs --film j1 --frames 0,44,45,89 --verify` exits 0: frames identical across two fresh pages.
3. `node tools/capture.mjs --film j1` writes 90 PNGs of exactly 1080x1920 and out/j1/video.mp4 of 3.0 s at 30 fps.
4. Frame 44 shows a blend of both shots (the 8-frame dissolve spans frames 37 to 45).
5. A film.json with an unknown field and an overlapping shot makes the loader throw one error naming both problems.
6. grep finds no Math.random, Date.now, performance.now or THREE.Clock under src/.
7. Opening index.html?film=j1&frame=10&debug=1 shows the overlay as a DOM element and the canvas pixels do not include it.
8. Every export named in CONTRACT 4.1 to 4.9 exists with the stated signature, placeholders included.
</self_check>

<task>
Write the plan file, then all files in the spec, then review them against the self-check, then reply in the shape given in _COMMON.md section 6.
</task>

<output_contract>
The reply shape in _COMMON.md section 6, exactly. In LOOK_AT list frames 0, 41 and 89 of film j1 with what each should show.
</output_contract>
```

---

## Gate (orchestrator runs)

| # | Command or check | Pass |
|---|---|---|
| 1 | `npm install` | exit 0 |
| 2 | `node tools/capture.mjs --film j1 --frames 0,44,45,89 --verify` | exit 0 |
| 3 | `node tools/capture.mjs --film j1` then `ffprobe out/j1/video.mp4` | 1080x1920, 30 fps, 90 frames |
| 4 | Run 3 twice; compare `report.json` hashes | identical |
| 5 | `grep -rnE "Math\.random|Date\.now|performance\.now|THREE\.Clock" src/` | no output |
| 6 | `node tools/sheet.mjs --dir out/j1/frames --every 5 --cols 6 --out out/j1/sheet.jpg`; orchestrator looks | two shots, a dissolve between, camera moving |
| 7 | Feed a broken film.json | one error listing every problem |

One fix job on failure, carrying the exact error text. A second failure goes to the user.
