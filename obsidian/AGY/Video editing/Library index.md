---
tags: [agy]
source: "D:\Projects\AGY\Inbounds\LIBRARY_INDEX.md"
up: "[[AGY]]"
---

Part of [[AGY]] > Video editing. Copied from `D:\Projects\AGY\Inbounds\LIBRARY_INDEX.md`; the repo copy is the live one.


# INBOUNDS LIBRARY INDEX

Reference library for code-rendered and AI-assisted short-form video. Start here.

Last updated 2026-12-07.

---

## 1. How the library is organised

```
Inbounds/
  LIBRARY_INDEX.md            this file
  AGY_setup.md                how agy runs as a Claude Code sub agent
  REAS prompt.txt             the tutorial's "Reverse Engineer Any Style" prompt
  agy-worker-permissions.json read-only permission profile for agy
  craft/                      rules that apply to every style
    REELS_CRAFT.md            hooks, structure, pacing, captions, sound, delivery, QC
    CAMERA_LANGUAGE.md        shot sizes, lenses, 22 moves, three.js mappings
    PROMPTING_AGY.md          how to brief agy headless: skeleton, gates, failure modes
  3D-Styles-Pack/             one folder per visual style
  runs/                       one folder per production: plan, prompts, outputs
```

Reading order for a new production:
1. `craft/REELS_CRAFT.md` (what makes it get watched)
2. The style pack's guide, then its `REF_INDEX.md` and field notes if it has them
3. `craft/CAMERA_LANGUAGE.md` while writing the shot list
4. `craft/PROMPTING_AGY.md` before writing any agy job

Precedence when files disagree: measured index, then field notes, then the style guide, for anything about the look. `craft/` wins on hook, pacing, safe zones and mix.

---

## 2. Style packs

Eight of the nine guides are **build prompts**: they tell Gemini in Antigravity to write a deterministic code renderer (three.js, or Python for the evidence board) driven by a `film.json`, captured with Puppeteer and encoded with ffmpeg. Only `ink-story-shorts` uses generative image and video models.

| Pack | Look | Format | Renderer | Refs | Words/s | Best for |
|---|---|---|---|---|---|---|
| `stickman-3d-style` | Flat ink stickmen in painted 3D dioramas, one-word captions | 9:16, 55 to 62 s | three.js | 21 stills, 3 source videos, measured index | 2.7 to 3.7 | "Why/how" true stories with a mechanism to reveal |
| `photoreal-3d-explainer-shorts` | Glossy near-photoreal toy-commercial 3D, every phrase a literal prop | 9:16, 30 to 35 s | three.js + downloaded assets | 45 stills | 2.6 to 2.75 | Single surprising facts, science and body |
| `mascot-explainer-reels` | 2D mascot bust below, word captions above, clean 3D analogy in the middle | 9:16 | three.js | 57 stills | 3.4 to 3.6 | Tech and how-it-works explainers by analogy |
| `pixel-explainer-reels` | Real 3D machines rendered as dithered pixel art, music-driven, no voice | 9:16, loops | three.js, 60 fps | 28 stills | none | Mechanisms in slow motion; satisfying loops |
| `roblox-style-story-reels` | Blocky toy avatars, boxed karaoke captions | 9:16 | three.js | 36 stills | ~3.6 | Comedy feuds, "real fact as a game" |
| `documentary-evidence-board` | Investigator's board: cards, red string, stamps, one gliding camera | 16:9 long form | Python / canvas | 25 stills | ~2.3 | Investigations, business and mystery documentaries |
| `mannequin-doc-3d` | Faceless lacquered mannequins in photoreal sets, 2.35:1 | 16:9 long form, ~23 min | three.js, path tracer for finals | 61 stills | ~2.75 | True-crime and narrative documentary |
| `sketch-section-explainer` | Hand-sketched architectural 3D model on a white page: sketchy edges, flat pastels, section cuts, in-scene labels with X / tick verdicts | 9:16, 30 to 45 s | three.js | 14 stills, 1 source video, measured index, rea-video breakdown | ~2.9 | "Mistake and fix" explainers: home design, building details, how a hidden layout works |
| `ink-story-shorts` | Flat ligne-claire 2D with a continuously travelling camera | 9:16, 85 to 105 s | Previs in three.js, then GPT Image + Seedance on kie.ai | Moves, stills, style crops, approved example, failures | 2.7 | Cinematic character stories; costs credits |

Choosing:
- **Free, fully code-rendered, vertical:** stickman, mascot, pixel, blocky, photoreal, sketch section.
- **Needs paid generation:** ink-story-shorts (about 20,000 kie.ai credits for a 90 s short, by its own guide).
- **Long form, 16:9:** evidence board, mannequin.
- **Fastest to a first result:** stickman or pixel, because every asset is procedural.

---

## 3. What each pack contains

Every guide follows roughly the same skeleton: how to use, role, non-negotiables, script formula with a beat table, look, camera with named shot codes, lighting presets, captions (px, hex, font, y), audio, build pipeline with a `film.json` example, originality rules, QA checklist, common mistakes, reference table.

| Pack | Guide file | Extra material |
|---|---|---|
| `stickman-3d-style` | `ANTIGRAVITY_PROMPT.md` | **`STYLE_SPEC.md` (measured from 3 full videos; the build spec, wins on every number)**, `REF_INDEX.md` (measured stills), `RICKS_CLIPS_FIELD_NOTES.md` (cross-checked spec), `source_videos/`, `breakdowns/` (rea-video output), `Stickman-3D-Style-Bible.pdf` |
| `photoreal-3d-explainer-shorts` | `PHOTOREAL_3D_SHORTS_PROMPT.md` | |
| `sketch-section-explainer` | `SKETCH_SECTION_EXPLAINER_PROMPT.md` | `REF_INDEX.md` (measured; wins on numbers), `refs/` (14 stills), `source_videos/` (local only), `breakdowns/DgHMDEQR1io/` (rea-video output after visual review) |
| `mascot-explainer-reels` | `MASCOT_EXPLAINER_PROMPT.md` | |
| `pixel-explainer-reels` | `PIXEL_EXPLAINER_PROMPT.md` | |
| `roblox-style-story-reels` | `BLOCKY_STORY_REELS_PROMPT.md` | |
| `documentary-evidence-board` | `GEMINI_NEON_SKILL.md` | |
| `mannequin-doc-3d` | `MANNEQUIN_DOC_PROMPT.md` | |
| `ink-story-shorts` | `ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md` (current), `INK_STORY_SHORTS_PIPELINE.md` (older; still right on pacing, script, captions, camera table) | `antigravity_kit/` (refs, approved M01 example, failures, prompt blocks), `previs/`, `tools/`, `skills-reel/DIRECTOR_NOTES.md` |

Worth reading even when working in another style:
- `ink-story-shorts/ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md` section 13: 22 failures with cause and fix. The best lesson in the library on why work must be anchored to references.
- `ink-story-shorts/INK_STORY_SHORTS_PIPELINE.md` section 4: an 18-move camera table with frame strips.
- `roblox-style-story-reels/BLOCKY_STORY_REELS_PROMPT.md` section 2.2: twelve comedy devices.
- `ink-story-shorts/skills-reel/DIRECTOR_NOTES.md`: a worked shot-by-shot director's sheet.

---

## 4. Known issues in the packs

- **Captions sit low.** Several packs place captions at 69 to 78 % of height to match their references. See `craft/REELS_CRAFT.md` section 4.1 before publishing to more than one platform.
- **Numbers were eyeballed in places.** Only `stickman-3d-style` and `sketch-section-explainer` have a measured index so far (the sketch one from a single reel). Build one for a pack before relying on its pixel values.
- **The ink pack cites files it does not include**: `refs/videos/`, `pilot/`, `.env`, and an `ink-shot-qc` agent.
- **Burned-in handles and captions** appear in some reference stills. They are for study; never reproduce them.
- **Emoji in "mistakes" lists** in three guides. New documents in this library do not use emoji.
- **Model names.** The guides say "Gemini 4 Neon". This account's CLI lists Gemini 4 Hydrogen models only.

---

## 5. Conventions for new material

- One folder per style, lowercase-hyphenated. One main guide in UPPER_SNAKE_CASE.md beside a `refs/` folder.
- Reference stills: `NN_<source-id>_<what-it-teaches>.jpg`, two-digit numbering.
- Numbered H2 sections. Tables for anything numeric. Units on every number: px at 1080 wide, frames at the film's fps, hex, degrees.
- Mark every number *measured*, *estimated* or *craft rule*.
- Add a `REF_INDEX.md` (measured palette, sizes, positions per still) and say which file wins on conflict.
- Add a failure log with cause and fix per row as productions teach lessons.
- Productions live in `runs/<slug>/` with `PLAN.md`, `prompts/`, the script, `film.json` and outputs. Lessons go back into the style pack.

---

## 6. Tools installed for this library

Installed 2026-12-06 for both Claude Code (`~/.claude/skills`) and Antigravity (`~/.gemini/config/skills`):

| Skill | Use |
|---|---|
| `threejs-*` (13 skills) | Three.js reference: scenes, materials, lighting, post-processing, shaders, performance |
| `shot-director` | Camera language and shot planning; the source of `craft/CAMERA_LANGUAGE.md`'s vocabulary |
| `still-to-film` | Depth-parallax films from stills (heavy optional toolchain, not installed) |
| `watch` | Download a video, sample frames, read captions. Pinned to local mode so nothing uploads |
| `rea-video` | Shot-by-shot decomposition of a reference video. CLI in `~/.venvs/rea-video`. Never pass `--vlm` unless you mean to upload the video to Google |

Not installed: `webapp-testing` (Anthropic), the fifth skill the tutorial lists.
