---
tags: [agy, production, client, log, animation-style]
style: "[[Sketch section style]]"
script: "[[Dream Kitchens EP6 script]]"
client: "Dream Kitchens & Interiors (Sleek Kitchens by Asian Paints), Thrissur"
status: final (v4, 2026-12-09)
up: "[[AGY]]"
---

Part of [[AGY]] > Productions. The first film made in the [[Sketch section style]], built to match the look of the reel broken down in [[Reel breakdown - 07sketches shower drain]]. Script and beat sheet: [[Dream Kitchens EP6 script]].

# Dream Kitchens EP6: production log

**One line:** a 60 s portrait client reel (1080×1920, 30 fps, −14.4 LUFS) with five tips for a premium kitchen, in Malayalam. One sketch-style 3D kitchen starts wrong and is fixed one tip at a time. Every claim gets a red X or a green tick, and the reel ends on a "COMMENT KITCHEN" call to action.

![[dream-kitchens-ep6_final_v4.mp4]]

![[dk6-v4-contact-sheet.jpg]]

## 1. Final files

| What | Where |
|---|---|
| **Current final (v4, 2026-12-09)** | `D:\Projects\AGY\productions\dream-kitchens-ep6\final\dream-kitchens-ep6_final_v4.mp4` (a copy is embedded above) |
| Earlier cuts | `final\dream-kitchens-ep6_final.mp4` (v1, approved 2026-12-07); `_v2`, `_v3` (2026-12-09) |
| Script (live copy) | `productions\dream-kitchens-ep6\SCRIPT.md`, mirrored in [[Dream Kitchens EP6 script]] |
| Film code | `stickman-engine\films\dream-kitchens-ep6\` (scene.js, cues.json, mix.py, checktext.mjs, testsheet.sh) |
| Client reference carousel | `productions\dream-kitchens-ep6\refs\` (7 images, also in the vault attachments) |
| Git | v1 committed as `d2501cd` on main, **not pushed**. The v4 edits to `scene.js` are **not committed**. Videos, fonts and audio are kept out of git |

## 2. Decisions and feedback, in order

1. **Brief:** the client's Episode 6 text (5 tips plus a "comment KITCHEN" call to action) and their 7-image carousel, used as content reference only.
2. **Draft 1** used the carousel look. The user then asked for a separate account and the exact @07sketches look: 60 s, portrait, Malayalam voice.
3. **Draft 2:** Malayalam voice-over timed with real TTS, with a Manglish version for reading aloud. The CTA moved to the end, as in the reel.
4. **Font:** the user supplied **Season** (`Season Font.zip`, a licensed .otf). It is all caps and thin, so every text draw gets a same-colour outline to read as bold. Labels and the header sit on solid white and cut out instead of fading.
5. **Feedback before render:** see the script, font and voice before any full render. A per-frame text check (`checktext.mjs`) was added; it flags overlapping or cut-off text on all 1800 frames, and it passes.
6. **Voice:** the user tried to drop Midhun, then kept him for this film. Free alternatives are set up for later (section 5).
7. **Draft 3:** Dream Kitchens is named in L02 (intro) and L10 (tip 4). L14 says "ഡിസൈനുകൾ നമ്മൾ അയച്ചുതരാം" (we'll send), not the brand in the third person.
8. **v1 fixes:**
   - The broken bridge shot and the white wipe at the handles transition became a plain 0.5 s dissolve.
   - The drawer plates had been hidden inside a solid cabinet; the cabinet is now a hollow shell, with a steeper camera.
   - The per-label dings were "too generic", so the SFX were cut to two (3.9 s and 56.4 s).
9. **v2 to v4 (2026-12-09, another session; uncommitted `scene.js` diff):**
   - In tip 1, the tiles, counter and island top join the 2–3 colour palette along with the cabinets and floor.
   - The header handle became `@dreamkitchens.in`. The @ is in Season and the name in Ink Free, because Season has no lowercase.
   - What separates v2, v3 and v4 beyond that isn't recorded here.

## 3. What was built (new engine pieces)

The sketch look needed features the stickman engine lacked, so this film has its own page (`stickman-engine/sketch.html?film=dream-kitchens-ep6`) and is captured with the house tool (`tools/capture.mjs --page sketch.html`).

- **Sketchy edges:** `EdgesGeometry` jittered once per edge with a seeded RNG (small overshoot, bowed midpoint), drawn as `LineSegments2` fat lines. They never flicker between frames.
- **Flat pastel shading:** Lambert, with ambient 0.76π and directional 0.34π. three.js divides by π, so the first attempt rendered grey.
- **Hatched cut faces:** canvas hatch textures on wall tops, slab ends and the drawer section.
- **Camera:** a single view model (target, azimuth, elevation, frame height, fov). Orthographic views are approximated with a 3–5° lens, so glides between perspective and "ortho" stay smooth. Cuts can carry a dissolve.
- **Pure function of time:** every frame sets all of its own state, so any frame renders alone and renders are repeatable.
- **2D overlay:**
  - labels pinned to 3D points with curved leaders, typing on at 0.3–0.5 s
  - red X and green tick drawn on
  - the colour swatch row
  - the persistent header
  - a CTA card whose plan, elevation and 3D-view thumbnails are rendered from the film's own model
- **Light shown as flat warm shapes** (#f1e08d with a darker edge), the way the reel draws water.
- **Audio:** `mix.py` places the VO lines and two synthesized dings from `cues.json`, then runs loudnorm to −14 LUFS.

## 4. How to re-render

```bash
cd D:/Projects/AGY/stickman-engine
bash films/dream-kitchens-ep6/testsheet.sh 2.5 11 19 24.8 38.8 47.5 57   # tile chosen seconds into out/dk-test/sheet.jpg
node films/dream-kitchens-ep6/checktext.mjs                              # all frames: text overlap / cut-off check
cd films/dream-kitchens-ep6 && uv run --with numpy python -I mix.py      # audio/mix.wav
cd ../.. && node tools/capture.mjs --film dream-kitchens-ep6 --page sketch.html --out out/dream-kitchens-ep6
```

A full render of 1800 frames takes a few minutes on the GTX 1060. Labels, voice timings and SFX all live in `cues.json`.

## 5. Voice

- **Used:** edge-tts `ml-IN-MidhunNeural`, rate +15%, silence trimmed, 14 lines. Speech fills ~45 s of the 60.
- **Free alternatives, set up but not tried:** a venv at `~/.venvs/indic-tts` (PyTorch 2.5.1 cu121, parler-tts, transformers 4.46.1; works on the GTX 1060). The sample script is `productions/dream-kitchens-ep6/voice_samples/free_tts.py`.
  - **AI4Bharat Indic Parler-TTS**, Malayalam male voice **Harish**, Apache 2.0. The model download (~3.8 GB) has **not** been run.
  - **Meta MMS-TTS Malayalam** (~150 MB), one voice.
- **Paid, ruled out by the user (free tools only):** Sarvam Bulbul V3 (Shubh, Manan), ElevenLabs.

## 6. Open points

- Push `d2501cd` and commit the v4 `scene.js` edits when the user asks.
- Confirm `@dreamkitchens.in` is the client's real handle.
- A Malayalam native-speaker read of L01–L14 hasn't been done.

## 7. Reference stills

| Client carousel (content reference) | |
|---|---|
| ![[01_cover-5-ways.jpg\|200]] | ![[04_less-colours.jpg\|200]] |
| ![[07_minimal-handles.jpg\|200]] | ![[02_breathe-open-space.jpg\|200]] |
| ![[03_detail-cohesive.jpg\|200]] | ![[06_lighting.jpg\|200]] |
| ![[05_premium-cta.jpg\|200]] | ![[dk6-font-check.png\|200]] |
