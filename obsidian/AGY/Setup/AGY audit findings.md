---
tags: [agy]
source: "D:\Projects\AGY\productions\audit\agy_findings.md"
up: "[[AGY]]"
---

Part of [[AGY]] > Setup. Copied from `D:\Projects\AGY\productions\audit\agy_findings.md`; the repo copy is the live one.

# Stickman Engine & Inbounds Scripts Audit

## Must

### 1. `film.fps` is never passed to `createCaptions`
- **File:** `D:\Projects\AGY\stickman-engine\src\main.js:121` (also `src/captions.js:58`, `src/core/timeline.js:9-11`)
- **What this code is:** Initializes the caption renderer from `words.json` and `film.captions`.
- **Problem:** `main.js:121` passes `film.captions || {}` to `createCaptions`, and `timeline.js:9-11` rejects `fps` inside `film.captions`, so `captions.js:58` always falls back to `30`. For a `film.json` with `fps: 60`, a word at `t0: 2.0` gets `startFrame: 59` instead of `119` and appears 1 second early.
- **Smallest fix:** Pass `{ ...(film.captions || {}), fps: film.fps, width: film.width, height: film.height }` from `main.js:121`.
- **If skipped:** Any film not authored at 30 fps will have desynchronized captions.
- **Confidence:** high

### 2. `film.width` and `film.height` are ignored by renderer, transitions, and canvas
- **File:** `D:\Projects\AGY\stickman-engine\src\core\renderer.js:9-10` (also `src/camera/transitions.js:39`, `index.html:17-19`, `tools/capture.mjs:68-69`)
- **What this code is:** Configures the WebGLRenderer, render targets, post-processing composer, and transition shader resolution.
- **Problem:** `renderer.js:9-10` hardcodes `WIDTH = 1080; HEIGHT = 1920`, `transitions.js:39` hardcodes `uResolution` to `(1080, 1920)`, and `index.html:17-19` hardcodes `#c` CSS size to `1080px x 1920px`. A `film.json` with `width: 1920, height: 1080` sets `camera.aspect = 16/9` in `main.js:61` but renders into a `1080x1920` buffer, squashing the image; similarly `capture.mjs --scale 0.5` only shrinks the viewport while `#c` still exports `1080x1920` PNGs.
- **Smallest fix:** Pass `film.width` and `film.height` into `createRenderer(canvas, width, height)` and `composite(...)` (or update `renderer.setSize` and `uResolution`), and drop fixed pixel dimensions on `#c` in `index.html`.
- **If skipped:** Non-1080x1920 films render distorted, and `--scale` in `capture.mjs` has no effect on output resolution.
- **Confidence:** high

### 3. `actorSpec.faces` mutates shared character state across shots (determinism break)
- **File:** `D:\Projects\AGY\stickman-engine\src\main.js:168-171` (also `src/characters/Character.js:219,234-241`)
- **What this code is:** Applies a character's facial expression for the current shot before rendering.
- **Problem:** `main.js:169` only calls `char.setFace(face)` when `actorSpec.faces` is non-empty, mutating `currentFace` on the shared `castMap` character. If `shot1` omits `faces` on actor `"bob"` and `shot2` sets `faces: [{ t: 0, eyes: 'wide', mouth: 'O' }]`, rendering frame 0 after rendering a frame in `shot2` draws `"bob"` in `shot1` with `shot2`'s `wide`/`O` face instead of the default `dot`/`flat`/`line` face.
- **Smallest fix:** Reset to the default face (`{ eyes: 'dot', brows: 'flat', mouth: 'line', extras: [] }`) when `face` is `null` in `main.js:169`.
- **If skipped:** Scrubbing or rendering frames out of order produces different pixels for the same frame.
- **Confidence:** high

### 4. Zero-length shots in frames when `t1 - t0 < 0.5 / fps`
- **File:** `D:\Projects\AGY\stickman-engine\src\core\timeline.js:126-128,243-244`
- **What this code is:** Validates shot durations and converts `t0`/`t1` seconds to integer frame bounds `f0`/`f1`.
- **Problem:** `validateFilm` only checks `s.t1 <= s.t0` in seconds, not `f1 <= f0` after `Math.round(t * fps)`. At `fps: 30`, a shot with `t0: 1.0, t1: 1.01` passes validation but gets `f0 = 30, f1 = 30`; `at()` skips the shot or, if it is the last shot, returns `currK = -1`.
- **Smallest fix:** In `validateFilm`, also check `Math.round(s.t1 * fps) <= Math.round(s.t0 * fps)` and push a validation problem if true.
- **If skipped:** Sub-half-frame shots silently vanish or evaluate with negative `k`.
- **Confidence:** high

### 5. Gaps between shots (`s.t0 > prevShot.t1`) render the next shot with negative `k`
- **File:** `D:\Projects\AGY\stickman-engine\src\core\timeline.js:150-154,262-273`
- **What this code is:** Validates shot continuity and maps a frame index to the active shot(s).
- **Problem:** `validateFilm` only rejects `s.t0 < prevShot.t1`, allowing gaps. If `s1` ends at `t1: 1.0` (`f1: 30`) and `s2` starts at `t0: 2.0` (`f0: 60`), `at(45)` selects `s2` (`45 < 90`) and computes `currK = (45 - 60) / 30 = -0.5`.
- **Smallest fix:** Reject gaps in `validateFilm` when `Math.round(s.t0 * fps) !== Math.round(prevShot.t1 * fps)` (or `s.t0 > prevShot.t1` if intentional silence is not supported).
- **If skipped:** Any accidental gap between shots in `film.json` silently renders the incoming shot backwards before its `t0`.
- **Confidence:** high

### 6. `transitionIn.opts` drops `dir` and `frames` for `wipeForeground` and `whip`
- **File:** `D:\Projects\AGY\stickman-engine\src\core\timeline.js:253` (also `src/camera/transitions.js:141-143`)
- **What this code is:** Extracts transition options from `shot.transitionIn` and passes them to the transition shader.
- **Problem:** `timeline.js:253` sets `transitionOpts: shot.transitionIn?.opts || shot.transitionIn || {}`. If a shot specifies `transitionIn: { type: 'wipeForeground', dir: 'right', frames: 12, opts: { color: '#000' } }`, `transitionOpts` becomes `{ color: '#000' }`, dropping `dir` and `frames`, so `transitions.js:141-143` wipes `'left'` with width for `6` frames.
- **Smallest fix:** Merge both in `timeline.js:253`: `transitionOpts: { ...(shot.transitionIn || {}), ...(shot.transitionIn?.opts || {}) }`.
- **If skipped:** Any `wipeForeground` or `whip` that specifies `opts` alongside `dir` or `frames` silently ignores `dir` and `frames`.
- **Confidence:** high

### 7. `tryRegisterLocalFont` breaks on the first candidate before async load completes
- **File:** `D:\Projects\AGY\stickman-engine\src\captions.js:44-53`
- **What this code is:** Registers a local `FontFace` for caption rendering before `document.fonts.ready` resolves.
- **Problem:** The loop over `candidates` (`woff2`, `.ttf`, `Poppins-ExtraBold.woff2`, `.ttf`) calls `face.load().catch(() => {})` and unconditionally `break`s on the first iteration. If `./assets/fonts/<fontName>.woff2` returns 404 while `<fontName>.ttf` exists, the `.ttf` and fallback candidates are never tried, and captions silently render in system `sans-serif`.
- **Smallest fix:** Remove the synchronous `break` and `await` `face.load()` sequentially in an async helper (or probe with `fetch(..., { method: 'HEAD' })`) until one succeeds, then expose that promise to `main.js`.
- **If skipped:** Missing `.woff2` fonts silently fall back to system fonts instead of `.ttf` or `Poppins-ExtraBold`.
- **Confidence:** high

### 8. Stale PNG frames in `framesDir` corrupt `ffmpeg` output on re-capture
- **File:** `D:\Projects\AGY\stickman-engine\tools\capture.mjs:31-32,201,215`
- **What this code is:** Writes numbered PNG frames to `out/<slug>/frames/f%05d.png` and encodes `video.mp4` with `ffmpeg`.
- **Problem:** `capture.mjs` never clears `framesDir` before writing frames, and `ffmpeg` reads `-i f%05d.png`. Capturing a 300-frame film, then shortening it to 200 frames and re-running `capture.mjs --film <slug>` leaves `f00200.png`..`f00299.png` on disk, so `ffmpeg` encodes 300 frames with 100 stale frames at the end.
- **Smallest fix:** When capturing a full film (`!onlyFrames && fromArg === null && toArg === null`), delete existing `f*.png` files in `framesDir` before starting.
- **If skipped:** Re-capturing a shortened film silently produces a corrupted `video.mp4` with old trailing frames.
- **Confidence:** high

### 9. `merge.py` overwrites `film.json` in place even when validation finds errors
- **File:** `D:\Projects\AGY\productions\emu-war\merge.py:9-21`
- **What this code is:** Merges shots 1-20 from `film.json` with shots 21-37 from `shots_b.json` and checks seam continuity.
- **Problem:** Lines 10-14 record `problems` (wrong shot count, gaps/overlaps), but line 20 unconditionally overwrites `D:/Projects/AGY/stickman-engine/films/emu-war/film.json` before printing `PROBLEMS`. If `shots_b.json` has a gap or missing shot, `film.json` is clobbered with broken data and no backup.
- **Smallest fix:** Abort before writing `film.json` if `problems` is non-empty (`if problems: raise SystemExit(problems)`), and use `with open(...)` context managers.
- **If skipped:** A bad `shots_b.json` silently corrupts `film.json` in place.
- **Confidence:** high

### 10. `mix.sh` produces corrupt gain or crashes `ffmpeg` on silent `vo.wav` or `music.wav`
- **File:** `D:\Projects\AGY\stickman-engine\tools\audio\mix.sh:38-50,64-73`
- **What this code is:** Normalizes and mixes `vo.wav`, `music.wav`, and `sfx.wav` into `mix.wav` via two-pass `loudnorm`.
- **Problem:** Unlike `SFX_PEAK` (line 48), `VO_RMS` and `MUSIC_RMS` have no `-inf` guard: if `vo.wav` or `music.wav` is silent, `volumedetect` outputs `-inf`, which `awk` coerces to `0` on line 46 (computing a bogus `MUSIC_GAIN_DB`). Additionally, `loudnorm` pass 1 outputs `"input_tp" : "-inf"`, causing pass 2 (`measured_TP=-inf`) to fail.
- **Smallest fix:** Guard `VO_RMS` and `MUSIC_RMS` against `-inf` (fail fast if `VO_RMS` is `-inf`, default `MUSIC_GAIN_DB` to `0.000` if `MUSIC_RMS` is `-inf`), and fall back to single-pass `loudnorm` if any `M_*` value is `-inf`/`inf`/empty.
- **If skipped:** Any film with a silent music or VO stem fails or gets wildly mis-gained audio.
- **Confidence:** high

---

## Should

### 11. `particles.js` and `Emu.js` hardcode 30 fps instead of using `film.fps`
- **File:** `D:\Projects\AGY\stickman-engine\src\fx\particles.js:119,176` (also `src/characters/Emu.js:294,326`)
- **What this code is:** Converts frame index `frame` to seconds for particle simulation and emu walk/run cycles.
- **Problem:** Both modules compute `t = f / 30` instead of receiving `fps`. In a 60 fps film, particles (`dust`, `bubbles`, `smoke`, `inkSplat`) and emu strides advance at 2x speed (or 0.8x at 24 fps).
- **Smallest fix:** Pass `fps` into `update(frame, fps = 30)` from `main.js` / set updaters, or pass `tSec` directly.
- **If skipped:** Non-30fps films have mismatched particle and emu animation speeds.
- **Confidence:** high

### 12. `capture.mjs` silently skips rendering if `--from` or `--to` is non-numeric (`NaN`)
- **File:** `D:\Projects\AGY\stickman-engine\tools\capture.mjs:184-187`
- **What this code is:** Parses `--from` and `--to` CLI flags to build the list of frame indices to capture.
- **Problem:** Passing `--from abc` sets `start = NaN`, so `i <= end` is false and 0 frames are rendered; `ffmpeg` then fails or encodes stale `f*.png` files already in `framesDir`.
- **Smallest fix:** Validate `Number.isFinite(start)` and `Number.isFinite(end)` (and `start <= end`) and exit 1 on invalid arguments.
- **If skipped:** A typo in `--from`/`--to` wastes a browser launch and fails late or encodes stale frames.
- **Confidence:** high

### 13. `synth.py` places auto-whoosh 4 frames before a `cut` when `camera.arrive.frames <= 9`
- **File:** `D:\Projects\AGY\stickman-engine\tools\audio\synth.py:1077-1080`
- **What this code is:** Synthesizes automatic whoosh SFX for `whip`/`wipeForeground` transitions and fast `camera.arrive` moves.
- **Problem:** When `t_type` is `"cut"` and `arrive_frames <= 9`, `trans` has no `"frames"` key, so `n_frames` defaults to `8` and `t_mid = t0 - 0.5 * (8 / fps)` places the whoosh 4 frames before the cut instead of at `t0`.
- **Smallest fix:** Only subtract `0.5 * (n_frames / fps)` when `t_type in ("whip", "wipeForeground")`; for fast `arrive` on a `cut`/`open`, place the whoosh at `t0`.
- **If skipped:** Fast camera arrivals on hard cuts trigger their whoosh inside the outgoing shot.
- **Confidence:** high

### 14. `synth.py` truncates fractional `fps` with `int()`
- **File:** `D:\Projects\AGY\stickman-engine\tools\audio\synth.py:1022,1154`
- **What this code is:** Reads `film["fps"]` for SFX and music end-frame alignment.
- **Problem:** `int(film.get("fps", 30))` truncates `29.97` or `23.976` (allowed by `timeline.js:72`) to `29` or `23`, desyncing `last_frame_t` (line 988) and auto-whoosh offsets from the video frames.
- **Smallest fix:** Use `float(film.get("fps", 30))` instead of `int(...)`.
- **If skipped:** Fractional-fps films have misaligned final-frame audio cues.
- **Confidence:** high

### 15. `make_brief.py` truncates sections at `#` comments inside fenced code blocks
- **File:** `D:\Projects\AGY\Inbounds\craft\make_brief.py:17-30`
- **What this code is:** Extracts a markdown section from a heading down to the next heading of the same or higher level.
- **Problem:** `HEAD.match(line)` does not track ` ``` ` code fences. A bash/python snippet inside `## 2. Section` containing `# comment` at column 0 matches `HEAD` with `level = 1 <= 2`, terminating extraction early and dropping the rest of the section.
- **Smallest fix:** Track an `in_fence` boolean toggled on lines starting with ` ``` ` and skip `HEAD.match` while `in_fence` is true.
- **If skipped:** Briefs cut from docs containing `#` comments in code blocks silently lose content.
- **Confidence:** high

### 16. `launch.sh` and `launch_e.sh` truncate prompts at nested ` ``` ` fences
- **File:** `D:\Projects\AGY\productions\emu-war\launch.sh:6` (also `launch_e.sh:6`)
- **What this code is:** Extracts the prompt body between ` ``` ` delimiters from a markdown prompt file.
- **Problem:** `awk '/^```$/{n++; next} n==1'` stops at the second ` ``` ` line. If the prompt itself contains an example code block (` ``` `), `n` increments to `2` on the inner fence and `P` is truncated before the rest of the prompt.
- **Smallest fix:** Extract from the first ` ``` ` line to the last ` ``` ` line in the file (or use a unique sentinel tag).
- **If skipped:** Any prompt containing a code block is silently truncated before `agy.exe` sees it.
- **Confidence:** high

### 17. `main.js` rebuilds lighting & sky dome every frame during a transition between shots sharing a set with different `light`
- **File:** `D:\Projects\AGY\stickman-engine\src\main.js:68-86,208-212`
- **What this code is:** Caches built Three.js scenes/sets by `set` and `setOpts` and swaps `lightPreset` if `shot.light` differs.
- **Problem:** During a transition (`dissolve`, `wipeForeground`, `whip`) between two shots using the same `set` + `setOpts` (e.g. `outback` with `outback-noon` -> `outback-dusk`), `drawShot` for `targetA` and `targetB` hits the same `setCache` entry and calls `lightPreset.dispose()` + `applyPreset()` twice per frame, recreating a 2048x2048 shadow map and sky dome on every transition frame. Also, `JSON.stringify(shot.setOpts || {})` is key-order-sensitive.
- **Smallest fix:** Key `setCache` by `${shot.set}|${shot.light}|${canonicalJson(shot.setOpts)}` (or store separate light states) so both shots in a transition keep their own scene/light entry.
- **If skipped:** Transitions between different lighting presets on the same set thrash GPU shadow maps and sky shaders every frame.
- **Confidence:** high

### 18. `inkContour` meshes in sets/props are never tracked for disposal
- **File:** `D:\Projects\AGY\stickman-engine\src\materials\painted.js:340-370` (called in `src/sets/warProps.js:92,100,116`, `src/sets/inserts.js:607`)
- **What this code is:** Creates a back-face extruded outline mesh (`BufferGeometry.clone()` + `MeshBasicMaterial`) for 3D props.
- **Problem:** `warProps.js` and `inserts.js` add `inkContour(...)` meshes directly to groups without registering the cloned geometry or material in `disposables`, so `set.dispose()` leaks them.
- **Smallest fix:** Return or register `outlineGeo` and `mat` in the caller's `disposables` (or have `set.dispose()` traverse `group` to dispose all mesh geometries/materials).
- **If skipped:** Disposing sets leaks GPU geometries and materials for every `inkContour` prop.
- **Confidence:** high

---

## Nice

### 19. `launch_e.sh` is a near-exact duplicate of `launch.sh`
- **File:** `D:\Projects\AGY\productions\emu-war\launch_e.sh:1-10` (and `launch.sh:1-10`)
- **What this code is:** Shell wrapper invoking `agy.exe` with a prompt file, model suffix, and job ID.
- **Problem:** `launch_e.sh` duplicates all 10 lines of `launch.sh` (even keeping `# usage: launch.sh` on line 2) and only adds `--effort "${EFFORT:-medium}"`.
- **Smallest fix:** Add `--effort "${EFFORT:-medium}"` to `launch.sh` and delete `launch_e.sh`.
- **If skipped:** Future CLI flag updates have to be applied in two places.
- **Confidence:** high

### 20. Duplicate `normKey` / `normPoseName` helper across 4 character modules
- **File:** `D:\Projects\AGY\stickman-engine\src\characters\Emu.js:102-104` (also `faces.js:7-9`, `hairHatsProps.js:10-12`, `poses.js:5-7`)
- **What this code is:** Normalizes pose, eye, brow, hair, and hat names (`trim().toLowerCase().replace(/[-_\s]+/g, '')`).
- **Problem:** Four identical copies of the same normalizer live across `src/characters/`.
- **Smallest fix:** Export `normKey` from `src/characters/shapes.js` (or `poses.js`) and import it in the other three files.
- **If skipped:** Minor maintenance duplication if normalization rules ever change.
- **Confidence:** high

### 21. Duplicate `projectedDiameterPx` / `worldUnitsPerPixelAt` helpers in `Character.js` and `Emu.js`
- **File:** `D:\Projects\AGY\stickman-engine\src\characters\Character.js:34-50` (and `src/characters/Emu.js:106-122`)
- **What this code is:** Computes projected pixel size and world-units-per-pixel at a world position for screen-space outline scaling.
- **Problem:** Both `Character.js` and `Emu.js` implement the exact same camera-depth and frustum-height math.
- **Smallest fix:** Move both helpers to `src/characters/shapes.js` and import them in `Character.js` and `Emu.js`.
- **If skipped:** Minor code duplication between character rigs.
- **Confidence:** high

### 22. Duplicate `place_lr` stereo panner closure in `synth.py`
- **File:** `D:\Projects\AGY\stickman-engine\tools\audio\synth.py:756-767` (and `tools/audio/synth.py:934-945`)
- **What this code is:** Mixes a mono signal into stereo `left`/`right` buffers using equal-power pan (`cos`/`sin`).
- **Problem:** `synthesize_march_music` and `synthesize_music` each define an identical 12-line `place_lr` closure.
- **Smallest fix:** Extract a top-level `place_lr(left, right, sig, t_sec, pan=0.5, gain=1.0)` helper and call it from both functions.
- **If skipped:** Minor duplication in `synth.py`.
- **Confidence:** high

---

## Files Not Read (or Skimmed Partially)
- Read only first 150 lines (and tail `dispose`/`update` blocks where noted):
  - `src/sets/harbour.js` (lines 151-779 not read)
  - `src/sets/outback.js` (lines 151-919 not read)
  - `src/sets/inserts.js` (lines 151-599 not read)
  - `src/sets/deskProps.js` (lines 401-689 not read)
  - `src/sets/flock.js` (lines 151-643 not read)
  - `src/sets/warProps.js` (lines 151-582 not read)
  - `src/characters/Emu.js` (lines 401-649 not read)
  - `src/characters/shapes.js` (lines 151-436 not read)
  - `src/characters/hairHatsProps.js` (lines 151-577 not read)
  - `src/characters/faces.js` (lines 151-573 not read)
  - `src/characters/poses.js` (lines 151-289 not read)
  - `src/light/presets.js` (lines 151-349 not read)
- Not read (not in `read_first` / no directory listing run due to no-command constraint):
  - `films/*.json`, any `tests/` or `package.json`, and any other tools/scripts not listed in the prompt.
