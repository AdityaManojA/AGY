# J1 Plan: Deterministic Core & Headless Capture

## Files
- `.gitignore`, `package.json`, `index.html`
- `src/core/time.js`, `src/core/timeline.js`, `src/core/renderer.js`, `src/main.js`
- Placeholders: `src/characters/{Character,faces,poses}.js`, `src/sets/index.js`, `src/light/presets.js`, `src/materials/painted.js`, `src/fx/particles.js`, `src/camera/{rig,transitions}.js`, `src/captions.js`
- `tools/capture.mjs`, `tools/sheet.mjs`, `tools/sidebyside.mjs`
- `films/j1/film.json`, `films/j1/words.json`

## Hardest Two Problems
1. **Deterministic Two-Shot Blend & Post Chain**: Drawing shot A and shot B into separate `WebGLRenderTarget`s with `ACESFilmicToneMapping` + `SRGBColorSpace` handled cleanly (linear render targets -> transition blend -> `EffectComposer` with `UnrealBloomPass`, custom colour grade/vignette/frame-seeded grain `ShaderPass`, `OutputPass`, `FXAAShader` -> `captions.draw` last), ensuring byte-identical pixels across fresh pages.
2. **Strict Schema Validation & Extended Transition Timeline**: Collecting every unknown field, missing required field, overlap, and out-of-range transition in `buildTimeline` into a single Error with shot id + field, while computing extended `k` for outgoing/incoming shots during transitions.

## Test Film (`films/j1/`)
- 3.0 s (90 frames at 30 fps), two 1.5 s shots (`s01` 0.0-1.5, `s02` 1.5-3.0) on the placeholder set.
- `s02` enters via an 8-frame `dissolve` (frames 37..45), so frame 44 (and 41) visibly blends both camera angles.
- Camera moves in both shots; one placeholder capsule character; 6 words in `words.json`.
