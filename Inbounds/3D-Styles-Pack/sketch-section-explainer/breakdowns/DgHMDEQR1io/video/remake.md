---
videomd: 1
part: remake
tokens: 4188
---

## Remake plan

### Step by step

This is a 3D / animation. Do the steps in this order; the detail for each is in the matching subsection below.

1. **Write the content**: write yours in the same 5 steps as the original (narrative line under “Content and structure”)
2. **Collect material**: the real material in the picture (UI screenshot, screen recording) needs the original files, listed under “What to prepare”
3. **Generate**: 5 calls (40 s), several shots each. Each shot gets one source frame for composition (subtitles erased, in `remake/refs/`), the swapped-in people, animals and products get reference images, and the prompt lists the shots in order
4. **Adapt the prompts to your model**: each unit's draft is already laid out in MiniMax H3 / H3 Max's shot, tag and audio format; refine it against the model's prompt guide before generating, or have the agent rewrite it against the guide
5. **Motion graphics**: have the agent make an editable first version and change the text and pictures on top of it rather than starting from scratch; the first version is only a start, where it differs from the original is under “Code build”
6. **Voice**: the original is TTS voice-over; record it yourself or use TTS; 15 lines with their pace in the script table under “Sound”
7. **Edit**: follow the order and lengths in the shot list; the original has 6 shots at 7.2s each; 3 transitions under “Edit”
8. **Subtitles and styled text**: import `packaging/subtitles.srt` and replace the words; timing and style under “Packaging layer”
9. **Sound effects**: 15; place similar ones from a library at the times under “Sound”
10. **Put it together and compare**: hand the shots you made to the agent; it places them on the original timeline, keeps the original where yours are missing, and renders a side-by-side comparison with the original

**4 3D render shots → 4 generation units, 5 MiniMax H3 / H3 Max calls; code render / screen capture 2 shots → 1 code project**

### Generation units

- **How it is generated**: multi-shot from key frames

| Part | Shots | Time | Length | Prepare |
|---|---|---|---|---|
| G1 | #1 | 0.0–17.8s | 17.8s (2 calls) | reference images |
| G2 | #2 | 17.8–18.2s | generate 4s, trim to 0.4s | reference images |
| G3 | #3 | 18.2–31.5s | generate 14s, trim to 13.2s | reference images |
| G4 | #4 | 31.5–40.0s | 8.5s | reference images |

**Why it is split this way**

- Grouping: consecutive shots share a call where they fit, ≤10s per call, ≤4 shots; a long stretch is cut at a scene change first
- Inputs: the model also takes reference video, but key frames are used here: one key frame per shot fixes composition and look, swapped-in things get their own images
- Audio: the model can generate action sound effects and ambience along with the picture; voice-over is better done as separate TTS and mixed in, so copy and timing stay editable
- Packaging: the title, text label, styled text, subtitle on the generated shots is post-production packaging: keep it out of the prompts (erased from source references) and lay it back on from the packaging timeline after generation

**Frames to make first (4)**

When swapping people or products, or switching to shot-by-shot image-to-video, prepare each shot's first frame as below:

| Shot | Role | How | Reference images | Save as |
|---|---|---|---|---|
| #1 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_001_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot001.png` |
| #2 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_002_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot002.png` |
| #3 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_003_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot003.png` |
| #4 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_004_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot004.png` |

- **#1 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. medium close-up, subject centred in frame. Isometric cutaway of a bathroom in a sketchy SketchUp style: a flat cut-out man showers behind a glass partition while a blue water plane spreads into the dry area (labelled 'WATER IN DRY AREA' with a red X). Cuts to an orthographic SECTION elevation ('SAME FLOOR LEVEL' X), pushes into the threshold detail where the shower floor drops 10 mm ('WATER STAYS IN' tick), then glides to an iso view of the shower floor with a round drain ('OUTDATED ROUND DRAIN' X)
- **#2 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. medium close-up, subject centred in frame, camera pull-out. 0.4 s bridge: the round drain view cuts to an exploded cut-away of the drain and floor slab (graphic pop with sound effect)
- **#3 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. medium close-up, subject in the upper middle of the frame, camera push-in. Round drain shown in section with its pipe ('CLOGS' X), water pooling around it; camera orbits to an iso view, the round drain swaps for a linear drain along the wall, pooled water drains away evenly; ends on 'EASY TO CLEAN' tick, then fades through white
- **#4 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. medium close-up, subject centred in frame, camera pull-out. Isolated linear drain on a floor slab with tiled upstand: grate lifts off in an exploded view, dimension callouts appear (914 mm (36") long, 80 mm (3") wide, 22 mm deep, 50 mm (2") outlet), camera rotates to orthographic top/front views

**G1 · shots #1 · 17.8s**

- reference images: source frames of shots #1 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; high key, soft light, cool tones, background clearly blurred.
[Shot 1] Isometric cutaway of a bathroom in a sketchy SketchUp style: a flat cut-out man showers behind a glass partition while a blue water plane spreads into the dry area (labelled 'WATER IN DRY AREA' with a red X). Cuts to an orthographic SECTION elevation ('SAME FLOOR LEVEL' X), pushes into the threshold detail where the shower floor drops 10 mm ('WATER STAYS IN' tick), then glides to an iso view of the shower floor with a round drain ('OUTDATED ROUND DRAIN' X). (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G2 · shots #2 · 0.4s**

- reference images: source frames of shots #2 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; high key, soft light, cool tones, background clearly blurred.
[Shot 1] 0.4 s bridge: the round drain view cuts to an exploded cut-away of the drain and floor slab (graphic pop with sound effect). (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G3 · shots #3 · 13.2s**

- reference images: source frames of shots #3 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; high key, soft light, cool tones, background clearly blurred.
[Shot 1] Round drain shown in section with its pipe ('CLOGS' X), water pooling around it; camera orbits to an iso view, the round drain swaps for a linear drain along the wall, pooled water drains away evenly; ends on 'EASY TO CLEAN' tick, then fades through white. (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G4 · shots #4 · 8.5s**

- reference images: source frames of shots #4 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; high key, soft light, cool tones, background clearly blurred.
[Shot 1] Isolated linear drain on a floor slab with tiled upstand: grate lifts off in an exploded view, dimension callouts appear (914 mm (36") long, 80 mm (3") wide, 22 mm deep, 50 mm (2") outlet), camera rotates to orthographic top/front views. (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**Prompt guides for MiniMax H3 / H3 Max**

- https://huggingface.co/MiniMaxAI/MiniMax-H3/raw/main/docs/VIDEO_PROMPT_WRITING_GUIDE_base_en.md
- https://huggingface.co/MiniMaxAI/MiniMax-H3/raw/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md
- https://platform.minimax.io/docs/api-reference/video-generation-v2-create
- https://docs.comfy.org/tutorials/video/minimax/minimax-h3-prompt-guide.md
- https://github.com/MiniMax-AI/MiniMax-H3/blob/main/skills/h3-prompt-writing/SKILL.md
- https://fuser.studio/articles/minimax-h3-prompt-guide
- https://fal.ai/learn/devs/minimax-h3-prompting-guide

### Code composition

Have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code as one project, optionally on an HTML video framework such as HyperFrames or Remotion: cuts, transitions and each shot's key frames from "Rhythm and key frames", layout, colours and elements from the scenes below. Text and UI are 100% controllable, changing copy is a data change.

- Part 1: shots #5, #6 (40.0–43.0s)

Remake assets (all in the report folder; hand them over together with the data below to whoever writes the code, or to an LLM):
- `shots/shot_XXX_first.jpg` / `_last.jpg`: first / last frame of each shot at full size, for layout, type size and margins
- `shots/shot_XXX_strip.jpg`: key frames about every 0.5 s, to follow the animation
- `shots/shot_XXX_elements.jpg` and `_el_NN.jpg` / `_st_NN.jpg` / `_ly_NN.jpg`: full-size crop of every element once settled, numbered as in the motion timeline; redraw shapes from them, cut out icons, logos and illustrations that cannot be redrawn
- `packaging/overlays.ass`, `packaging/timeline.json`: timing, position and colour of the text

How to build the pictures (by the measured picture type):
- line art / dots: SVG paths drawn on with stroke-dashoffset, or Canvas flow lines from a noise field / dots placed on a target shape; match stroke width, colour and density from the frame
- kinetic type: Word-by-word spring() entrances (offset + scale + opacity), highlight boxes on key words; match font, size and leading from the frame

| Shot | Time | Build | Picture | Camera | Colours | On-screen text |
|---|---|---|---|---|---|---|
| #5 | 40.0–41.4s | line art / dots | White card with mock-ups of the creator's ebook pages and covers sliding in; 'COMMENT READ for the ebook link' in a marker font with yellow highlight. | static frame, elements move inside it | ground #fbfcfd · #e3e3e3 #cbc8c7 #abaaa9 #857c73 · drawn #b1a9a5 #87766a #f6be12 #27211e | NET-ZERO HOM |
| #6 | 41.4–43.0s | kinetic type | Ebook covers ('100 Home Design Mistakes and Fixes' and two others) stack and scale with a shake/zoom effect; 'COMMENT READ' text pops in. | static frame, elements move inside it | ground #fbfcfd · #dbd3cf #a9a8aa #1c7ace #f7c91e · drawn #1675ca #a49b99 #2e2624 #f89a2b | The Es / tial Guide |

**Picture scenes** (a new scene whenever what is drawn moves or changes shape as a whole inside a shot. `frames/` holds first / middle / last full-size frames per scene, `scene_XX_layer.png` the drawn layer of the middle frame (background and text removed, alpha by how strongly it stands out), `frames/points/scene_XX.json` samples of that layer, one `x y r g b a` per row with x, y in 0–1. Place particles, trace lines or redraw shapes from these instead of guessing from a description. `track` in `frames/scenes.json` follows the layer's centre and spread over time)

| Scene | Shot | Time | Ground | Background glow | Drawn colours | Pieces | Area (x0 y0 x1 y1) | Motion |
|---|---|---|---|---|---|---|---|---|
| scene_01 | #5 | 40.0–41.4s | #fefefe | #d1a198, centre (0.47, 0.48), radius 0.34 | #9b948c #4c453b #ec9f26 | 556 | 0.28 0.18 0.77 0.79 | near still |
| scene_02 | #6 | 41.4–43.0s | #fefefe | #5b9ecd, centre (0.59, 0.38), radius 0.30 | #1e7fc7 #bea061 #1e1d1b | 99 | 0.12 0.21 0.88 0.69 | zoom in 2%/s |

Per-shot motion timeline (measured: positions in % of frame width / height, colours sampled once the element settles; read together with the key-frame strip)

**Motion #5 40.0–41.4s · 3 events**

- Ground #fbfcfd; other main colours #e3e3e3 #cbc8c7 #abaaa9 #857c73; drawn layer #b1a9a5 #87766a #f6be12 #27211e
Element crops (numbers match the motion list below; L = the continuously moving layer mid-shot and at the end, S = elements that never move), full-size files in `shots/`:

- S1. never moves: shape / text block · x 21%–33%, y 81%–84% · #282628 · [crop](shots/shot_005_st_01.jpg)
- S2. never moves: shape / text block · x 34%–45%, y 81%–84% · #292729 · [crop](shots/shot_005_st_02.jpg)
- S3. never moves: shape / text block · x 46%–65%, y 81%–84% · #272527 · [crop](shots/shot_005_st_03.jpg)
- S4. never moves: shape / text block · x 66%–79%, y 81%–84% · #1e1c1e · [crop](shots/shot_005_st_04.jpg)
- [crop L1](shots/shot_005_ly_01.jpg) [crop L2](shots/shot_005_ly_02.jpg) · Continuous layer: 27% of the frame moves through the whole shot (x 27%–73%, y 12%–74%), e.g. drifting gradients, particle flow, breathing glow
1. 40.67–40.87s · bottom (x 18%–82%, y 75%–81%) · changes, linear · #fdfbfd · text “READ” · [crop](shots/shot_005_el_01.jpg)
2. 41.13–41.33s · top right (x 60%–76%, y 12%–52%) · changes, moves downward, ease-in-out · #fcfafc · [crop](shots/shot_005_el_02.jpg)
3. 41.20–41.33s · middle (x 24%–42%, y 15%–75%) · changes, moves downward, instant · #d1cfd1 · text “NET-ZERO HOM” · [crop](shots/shot_005_el_03.jpg)

**Motion #6 41.4–43.0s · 5 events**

- Ground #fbfcfd; other main colours #dbd3cf #a9a8aa #1c7ace #f7c91e; drawn layer #1675ca #a49b99 #2e2624 #f89a2b
Element crops (numbers match the motion list below; L = the continuously moving layer mid-shot and at the end, S = elements that never move), full-size files in `shots/`:

- [crop L1](shots/shot_006_ly_01.jpg) [crop L2](shots/shot_006_ly_02.jpg) · Continuous layer: 39% of the frame moves through the whole shot (x 7%–93%, y 12%–84%), e.g. drifting gradients, particle flow, breathing glow
1. 41.43–41.70s · middle (x 22%–73%, y 49%–56%) · disappears, moves rightward, ease-in-out · #e2c6c9 · text “COMMENT” · [crop](shots/shot_006_el_01.jpg)
2. 41.50–41.77s · top left (x 2%–20%, y 14%–49%) · appears, ease-out · #fcc7bf · text “HOME” · [crop](shots/shot_006_el_02.jpg)
3. 41.70–41.97s · top right (x 80%–100%, y 10%–50%) · appears, slides downward, ease-out · #1379d1 · [crop](shots/shot_006_el_03.jpg)
4. 42.37–42.90s · top (x 44%–87%, y 14%–31%) · changes, moves leftward, ease-in · #b6bbd7 · text “The Es / tial Guide / The Essential Guide to” · [crop](shots/shot_006_el_04.jpg)
5. 42.37–42.90s · middle (x 20%–82%, y 49%–64%) · changes, moves leftward, ease-in · #e3cdbd · text “COMMENT” · [crop](shots/shot_006_el_05.jpg)

### Real material in the picture (the original files are needed)

2 shots, 19.43s (45%) contain real material (screen recordings, screenshots, photos, embedded video); a model cannot stand in for them:

- **UI screenshot** (part of the frame x4% y4% w92% h67%): shots #1, 17.8s in all
- **screen recording** (part of the frame x8% y18% w85% h32%): shots #6, 1.6s in all
