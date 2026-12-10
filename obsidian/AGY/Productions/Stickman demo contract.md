---
tags: [agy]
source: "D:\Projects\AGY\productions\stickman-demo\CONTRACT.md"
up: "[[AGY]]"
---

Part of [[AGY]] > Productions. Copied from `D:\Projects\AGY\productions\stickman-demo\CONTRACT.md`; the repo copy is the live one.

# ENGINE CONTRACT: stickman-engine

The interfaces every job builds against. Jobs may add private helpers. Jobs may not change a signature, a file path or a schema field in this file. If the contract is wrong, say so in `NEEDS:` and stop.

Project root: `D:\Projects\AGY\stickman-engine`
Style numbers: `D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\STYLE_SPEC.md`

---

## 1. Fixed facts

| Fact | Value |
|---|---|
| Frame | 1080 x 1920, `devicePixelRatio` 1 |
| Rate | 30 fps. Frame `i` is time `i / 30` s |
| Units | Metres. Y up. Characters are about 1.5 m tall (head diameter H = 0.5 m) |
| Camera | `THREE.PerspectiveCamera`, vertical fov from focal length: `fov = 2 * atan(18 / mm)` in degrees |
| three.js | The version in `node_modules/three`, loaded through the import map in `index.html`. ES modules. No build step, no CDN, no network at render time |
| Colour | `SRGBColorSpace` output, `ACESFilmicToneMapping` |
| Language | Plain JavaScript modules in the browser; Node 22 for tools |

## 2. Determinism (non-negotiable)

- The picture is a pure function of the frame index. `renderFrame(i)` twice gives byte-identical pixels.
- Forbidden in `src/`: `Math.random`, `Date.now`, `performance.now`, `requestAnimationFrame`-driven state, `THREE.Clock`, any physics that integrates over real time.
- Randomness comes only from `rng(seed)` in `src/core/time.js`. Seed with a string unique to the thing (`"dust:" + shot.id`).
- Anything that evolves (particles, cloth, drips) is computed in closed form from frame index, or simulated from frame 0 of its shot each time it is asked for a frame.
- Fonts and textures must be fully loaded before `window.__film.ready` resolves.

## 3. Files and owners

```
stickman-engine/
  package.json                 J1   deps: three, puppeteer-core. No others without asking.
  index.html                   J1   import map, one canvas, ?film=<slug>&frame=<n>&debug=1
  src/main.js                  J1   boot; exposes window.__film
  src/core/time.js             J1   easings, rng, clamp, lerp, remap
  src/core/timeline.js         J1   film.json -> frames; which shots are live at frame i
  src/core/renderer.js         J1   WebGLRenderer, render targets, post chain, final composite
  src/characters/Character.js  J2   (J1 leaves a grey placeholder)
  src/characters/faces.js      J2
  src/characters/poses.js      J2
  src/sets/index.js            J3   registry (J1 leaves a one-box placeholder set)
  src/sets/harbour.js          J3
  src/sets/inserts.js          J3   office-desk, hall
  src/materials/painted.js     J3
  src/light/presets.js         J3
  src/fx/particles.js          J3
  src/camera/rig.js            J4   (J1 leaves a static placeholder)
  src/camera/transitions.js    J4
  src/captions.js              J4   (J1 leaves a no-op)
  films/<slug>/film.json       J5
  films/<slug>/words.json      orchestrator (from the voice file)
  films/<slug>/audio/          orchestrator + J6
  tools/capture.mjs            J1   frames -> PNG -> MP4
  tools/sheet.mjs              J1   contact sheet
  tools/sidebyside.mjs         J1   one rendered frame beside a reference image
  tools/audio/synth.py         J6
  tools/audio/mix.sh           J6
  test/                        each job writes its own test film under test/<job>/
  out/                         all generated files; never committed, never read as source
```

A job writes only the files in its column plus `test/<job>/`. Reading any file is allowed.

## 4. Interfaces

### 4.1 `window.__film` (src/main.js)

```js
window.__film = {
  ready,              // Promise<void>: film, fonts and textures loaded
  slug, fps, width, height,
  frameCount,         // integer
  renderFrame(i),     // draws frame i to the canvas; returns nothing; synchronous
  info(i),            // { shotIds: [...], transition: null | {type, k}, captionText }
};
```

### 4.2 time.js

```js
export function rng(seed)           // returns () => float in [0,1), mulberry32 over a string hash
export const ease = { linear, inOutSine, outCubic, outExpo, outBack, inOutCubic }
export function clamp(x,a,b); export function lerp(a,b,k); export function remap(x,a,b,c,d)
```

### 4.3 timeline.js

```js
export function buildTimeline(film)  // -> { frameCount, shots:[{...shot, f0, f1}], at(i) }
// at(i) -> { a: {shot, k}, b: null | {shot, k}, mix: 0..1, type: transitionType }
// k = local progress 0..1 inside that shot, extended through its transition frames.
```

A transition of `n` frames belongs to the incoming shot: frames `f0 - n .. f0` blend the outgoing shot (still moving past its `f1`) with the incoming one (already moving before its `f0`).

### 4.4 Sets (src/sets/index.js)

```js
export function buildSet(name, opts, ctx)
// ctx = { rng, lightPreset, THREE }
// returns {
//   group,                 // THREE.Group, everything in the set
//   anchors,               // { name: [x,y,z] } named places for actors, props and cameras
//   props,                 // { id: Object3D } things film.json can animate
//   update(tSec, frame),   // animate water, flags, smoke, screens deterministically
//   dispose()
// }
```

Sets are built once per film and cached by `name + JSON.stringify(opts)`.

### 4.5 Light (src/light/presets.js)

```js
export function applyPreset(scene, name, opts)
// adds lights and fog; returns { keyDir: Vector3, ambient: Color, bloom: number, grade: {...}, dispose() }
```

Presets required for the demo: `exterior-sunny`, `canteen-spotlight`, `day-interior-window`.

### 4.6 Characters (src/characters/Character.js)

```js
export function createCharacter(def)
// def = { id, body:"bean"|"capsule-tall", bodyH, color, hair, hat, extras:[...] }
// returns {
//   group,                      // place with group.position; faces camera around Y only
//   setPose(name, opts),        // from poses.js; opts = { at: frame } so the 3-6 frame tween is deterministic
//   setFace({ eyes, brows, mouth, extras }),   // instant swap
//   update(frame, camera, light),               // billboard, outline width in screen px, idle motion, shadow
//   dispose()
// }
```

Outline width is recomputed every frame from the projected head diameter (STYLE_SPEC 2.5).

### 4.7 Camera (src/camera/rig.js)

```js
export function evalCamera(shot, k, ctx)   // -> { pos:[x,y,z], target:[x,y,z], mm, roll }
// "arrive fast, then drift": shot.camera.arrive {from, frames, ease} then shot.camera.drift
export function applyCamera(camera, state) // sets position, lookAt, fov, roll; never slerps
```

Move names accepted in `shot.camera.move`: `pushIn`, `pullOut`, `orbit`, `crane`, `truck`, `pedestal`, `track`, `revealPullback`, `whip`, `snapZoom`, `followObject`.

### 4.8 Transitions (src/camera/transitions.js)

```js
export function composite(renderer, texA, texB, type, mix, opts)
// type: "cut" | "dissolve" | "wipeForeground" | "whip" | "continuous"
// "continuous" means no blend: the two shots share one set and the camera path is joined.
```

### 4.9 Captions (src/captions.js)

```js
export function createCaptions(words, style)   // words.json
// returns { textAt(frame), draw(renderer, frame) }  // drawn after all post; hard swap; never tweened
```

## 5. `film.json`

Times in seconds. The timeline rounds to frames with `Math.round(t * fps)`.

```json
{
  "slug": "plimsoll-demo",
  "fps": 30, "width": 1080, "height": 1920,
  "audio": { "vo": "audio/vo.wav", "mix": "audio/mix.wav" },
  "captions": { "font": "Poppins-ExtraBold", "lineHeightPx": 82, "centerY": 0.705,
                "fill": "#FDFCFB", "stroke": "#0a0204", "strokePx": 4, "maxWordsPerCard": 2 },
  "cast": {
    "owner": { "body": "capsule-tall", "bodyH": 1.2, "color": "#d9a520", "hat": "top-hat",
               "extras": ["moustache-curl"] }
  },
  "shots": [
    {
      "id": "s01", "t0": 0.0, "t1": 1.5,
      "set": "harbour", "setOpts": { "ship": "sinking" },
      "light": "exterior-sunny",
      "transitionIn": { "type": "open" },
      "camera": {
        "move": "orbit", "mm": 35,
        "arrive": { "from": { "pos": [1.6, 1.0, 3.4], "target": [0, 1.1, 0] }, "frames": 12, "ease": "outCubic" },
        "to":     { "pos": [0.9, 0.95, 2.6], "target": [0, 1.15, 0] },
        "drift":  { "push": 0.06, "rollDeg": 2, "orbitDeg": 6 }
      },
      "actors": [
        { "id": "owner", "at": "dock.front", "offset": [0, 0, 0], "scale": 1,
          "poses": [ { "t": 0.0, "pose": "hold-purse" } ],
          "faces": [ { "t": 0.0, "eyes": "happy", "brows": "raised", "mouth": "grin-teeth" },
                     { "t": 0.7, "eyes": "smug",  "brows": "flat",   "mouth": "smirk" } ] }
      ],
      "props": [ { "id": "ship", "anim": [ { "t": 0.0, "do": "sink", "dur": 2.6 } ] } ],
      "fx":    [ { "type": "bubbles", "at": "ship.stern", "count": 60 } ],
      "sfx":   [ { "t": 0.2, "name": "coins" } ]
    }
  ]
}
```

Rules:
- `transitionIn.type`: `open`, `cut`, `dissolve`, `wipeForeground`, `whip`, `continuous`. `frames` defaults to 8 for `dissolve`, 6 for `whip`, 6 for `wipeForeground`.
- Shot times `t0`/`t1` in a film are word-aligned: `t0` is the onset of the shot's first word minus 2 to 4 frames.
- Every `faces[].t` and `poses[].t` is relative to the shot's `t0`.
- Unknown fields are an error, not ignored. The loader lists every problem and refuses to render.

## 6. `words.json`

```json
{ "words": [ { "w": "Shipowners", "t0": 0.06, "t1": 0.58 }, { "w": "once", "t0": 0.58, "t1": 0.82 } ] }
```

Caption cards are built from this: one word per card; a word of 3 letters or fewer joins the next word unless that makes the card over 12 characters.

## 7. Tools

```
node tools/capture.mjs --film <slug> [--from 0 --to N] [--frames 0,15,30] [--scale 1] [--out out/<slug>]
   -> out/<slug>/frames/f00000.png ... ; with no --frames also out/<slug>/video.mp4 (H.264 High, yuv420p, CRF 16, 30 fps)
   -> out/<slug>/report.json { frameCount, hashFirst, hashLast, ms }
node tools/capture.mjs --film <slug> --frames 0,15 --verify
   -> renders each listed frame twice in fresh pages and exits 1 if any PNG differs
node tools/sheet.mjs --dir out/<slug>/frames --every 15 --cols 6 --out out/<slug>/sheet.jpg
node tools/sidebyside.mjs --film <slug> --frame 12 --ref <image> --out out/<slug>/sbs_12.jpg
```

`capture.mjs` uses `puppeteer-core` with the system Chrome at `C:\Program Files\Google\Chrome\Application\chrome.exe`, serves the project over a localhost static server, waits for `window.__film.ready`, and calls `renderFrame(i)` per frame. A working example of this exact pattern is `D:\Projects\AGY\Inbounds\3D-Styles-Pack\ink-story-shorts\previs\capture.mjs`.

## 8. Who runs what

Workers write files. Workers do not run commands. The orchestrator runs `npm install`, every `node tools/...` command and ffmpeg, then sends back the exact error text or the rendered image. So:
- Write code that is correct by reading, and keep each module small enough to reason about.
- Put a self-test film in `test/<job>/film.json` that exercises everything the job built, and say which frames to look at and what should be visible in each.
- Report honestly in `DEVIATIONS:` anything not built.
