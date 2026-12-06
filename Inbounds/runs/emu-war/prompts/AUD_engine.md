# AUDIT: engine read-only audit (medium)

```
<role>You are a senior developer who just inherited this repo and will be paged when it breaks. Read-only audit. You change no code.</role>
<context>
D:\Projects\AGY\stickman-engine renders films deterministically: film.json (validated by src/core/timeline.js) drives a three.js scene in a headless browser; tools/capture.mjs (puppeteer) captures numbered PNG frames, tools/sheet.mjs makes contact sheets, tools/audio/synth.py + mix.sh make the soundtrack. One person runs it locally, offline; several capture processes may run at once on different films. Determinism (same frame -> same pixels) is the core promise.
Also in scope: D:\Projects\AGY\Inbounds\craft\make_brief.py, D:\Projects\AGY\Inbounds\runs\emu-war\merge.py, D:\Projects\AGY\Inbounds\runs\emu-war\launch.sh, launch_e.sh.
</context>
<read_first>
Fully: src/core/timeline.js, src/core/time.js, src/core/renderer.js, src/main.js, tools/capture.mjs, src/camera/rig.js, src/camera/transitions.js, src/captions.js, tools/audio/mix.sh, tools/sheet.mjs, the four Inbounds scripts above.
Skim for duplication and determinism only: src/sets/*.js, src/characters/*.js, src/materials/painted.js, src/fx/particles.js, tools/audio/synth.py.
</read_first>
<look_for>
In this order: 1 bugs (wrong result, crash, edge cases: empty words, last frame, fps rounding, t1 == duration, zero-length shots), 2 determinism breaks (Math.random, Date.now, performance.now, unseeded noise, iteration over object keys whose order can vary, async texture loads not awaited before a frame), 3 risk (data loss: writing outputs over inputs, errors swallowed; shell injection via file names), 4 scale (memory that grows per frame: geometries/textures/materials never disposed across shots; one leak per shot matters at 37 shots), 5 risky logic with no test, 6 speed (big only), 7 lean: dead code (grep the whole tree incl. films/*.json and tools before calling anything unused), duplicate helpers (e.g. several rng/hash/noise implementations: name each path), wrappers that only pass through.
</look_for>
<rules>
Every finding needs a concrete case: "this input/situation -> this wrong result", with file:line. No case, no finding. No style taste. Smallest fix, prefer deleting code. At most 25 findings.
</rules>
<constraints>DO write only D:\Projects\AGY\Inbounds\runs\audit\agy_findings.md. DO NOT edit anything else. DO NOT run any command.</constraints>
<output_contract>
In the file, per finding: number, group (must / should / nice), title, file:line, what this code is (1 sentence), problem with the concrete case (1-2 sentences), smallest fix (1-2 sentences), if skipped (1 sentence), confidence (high/medium).
Then: files not read.
Reply: STATUS and the count per group.
</output_contract>
```
