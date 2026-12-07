# How this video was made: ref.mp4

**In one line**: A 43 s architecture explainer that fixes two bathroom mistakes (flooding past a glass partition, a round drain) using animated SketchUp-style cutaways, then turns viewers into comments with a free ebo
**How it was made**: Mixed production: 3D render 93% + code / template render 7%

- 0:43 · vertical 9:16 · 6 shots, 7.2s each on average
- Confidence 90%, based on: tool measurements + AI assistant reviewed 6 shots
- ⚠️ 2 points are uncertain, see “Open questions”

![storyboard](storyboard.jpg)

# Part one · Breakdown: how this video is built

## What makes it work

- **The hook**: 0-4 s: the very first frame already shows water spreading across the dry floor next to a showering figure, with the line 'Glass partition is there, and the bathroom floor still floods. Here's why.' Th
- 0-17 s: problem shown, then the fix shown in the same model (section view + 10 mm drop + tick): the viewer sees cause and cure without a cut to a new place
- Red X / green tick labels on every claim (3 s, 7 s, 14 s, 17 s, 20 s, 31 s): each point is judged visually so it reads with the sound off
- 31-40 s: exact dimensions in mm and inches: saveable reference info drives saves and shares
- 40-43 s: 'Comment READ for the ebook link' keyword CTA: comments boost reach and feed a DM funnel (2,193 comments on 23.7k likes)

## Production pipeline at a glance

| Stage | What this video uses | Remake approach |
|---|---|---|
| **Base picture** | 3D render 4 shots (93%), code / template render 2 shots (7%); includes real material in 2 shots (45%) | AI in 5 generations; screen recording / motion graphics in code |
| **Packaging** | 8 subtitle lines (middle, up to 1 rows): orange text, white outline, line height 2.0%; entrance: type-on×4, fade in×2, hard in×1; bounce / colour-change motion inside lines; styled text ×1 (blue fill, thick outline): "SHOWER"; title ×1: "BAThR0Om tESIg"; text label ×13 (6 of them follow an object): "@OTSKETCHES", "WATER IN DRY A", "SECTION", "SAme fLoor lev", "SHOWER", "(0 MM CO.4")" …; SFX hits on: text label in ×2, cut ×2, styled text in ×1, subtitle in ×1; Placed by spoken line ×1 (with new wording they follow the line, not the old second): text label "8O MM C3")" → 0.5s into "9I4 MM C36")", on "mmc3" | export `packaging/subtitles.srt` for timeline alignment |
| **Sound** | voice（TTS voice-over）, 9 distinct effects (15 hits) | voice: TTS voice-over; effects: add from a library at the listed times |

## Content and structure

**Narrative line**

Keep this line in a remake: same order, same job at each step, with the point refilled from your own cases, numbers and material, so it is more than a change of subject.

| Time | Shots | Job | What it says |
|---|---|---|---|
| 0.0–17.8s | #1 | grab attention | Name a common, visible household failure and promise the reason |
| 17.8–18.2s | #2 | add information | Quick bridge from problem to the second mistake |
| 18.2–31.5s | #3 | show evidence | Show the bad option failing, then the better option working, in the same view |
| 31.5–40.0s | #4 | add information | Give concrete, saveable numbers the viewer can use |
| 40.0–43.0s | #5, #6 | call to action | Trade a freebie for a keyword comment → Repeat the comment keyword on the final frame |

**Script** (local speech recognition, unchecked; trust on-screen subtitles for names and homophones)

<details class="ref"><summary>all 15 lines</summary>

| Time | Who | Line | Delivery |
|---|---|---|---|
| 0.3–4.0s | narration | Glass partition is there, And the bathroom floor still floods. Here's why. | measured: rate normal (3.2 words/s) |
| 4.5–7.3s | narration | When the shower and the dry area are at the same level. | measured: rate fast (4.2 words/s), wide pitch movement |
| 7.7–9.5s | narration | The water flows right across. | measured: rate normal (2.8 words/s) |
| 9.9–11.3s | narration | The fix is a tile drop. | measured: rate fast (4.3 words/s), wide pitch movement |
| 11.8–13.8s | narration | Keep the floor about 10 mime lower. | measured: rate fast (3.4 words/s), wide pitch movement |
| 14.1–16.8s | narration | And the water stays where it belongs next. | measured: rate normal (3.0 words/s), flatter than the other lines, lower than this speaker's other lines |
| 17.1–21.0s | narration | Avoid placing round drain. its small openings clog the hair. | measured: rate normal (2.5 words/s), wide pitch movement, higher than this speaker's other lines |
| 21.4–24.1s | narration | Water pools around it. And it's a pain to clean. | measured: rate fast (3.7 words/s) |
| 24.3–26.1s | narration | Go with linear grain, instead. | measured: rate normal (2.8 words/s), wide pitch movement |
| 26.7–29.1s | narration | Which pulls water quickly and evenly. | measured: rate normal (2.4 words/s), wide pitch movement |
| 29.5–31.1s | narration | And it's much easier to clean. | measured: rate fast (3.9 words/s), flatter than the other lines, lower than this speaker's other lines |
| 31.9–34.7s | narration | A standard one is about 9,1,4 mm long. | measured: rate fast (3.5 words/s), higher than this speaker's other lines, 0.8s pause before |
| 35.0–37.0s | narration | 80 wide and 22 deep. | measured: rate normal (2.6 words/s), wide pitch movement |
| 37.4–38.9s | narration | With a 15 millm outlet. | measured: rate normal (3.2 words/s), wide pitch movement |
| 39.4–42.5s | narration | For Mo such tips, come and read, and I'll send you the ebook link now. | measured: rate fast (4.8 words/s), wide pitch movement |

</details>

## Shot list

| # | Frame | Time | What it says | Picture | Camera | Made with |
|---|---|---|---|---|---|---|
| 1 | ![#1](shots/shot_001_first.jpg) | 0:00.0 · 17.8s | grab attention: Name a common, visible household failure and… | Isometric cutaway of a bathroom in a sketchy SketchUp style:… | static | 3D render |
| 2 | ![#2](shots/shot_002_first.jpg) | 0:17.8 · 0.4s | add information: Quick bridge from problem to the second mis… | 0.4 s bridge: the round drain view cuts to an exploded cut-a… | smooth move | 3D render |
| 3 | ![#3](shots/shot_003_first.jpg) | 0:18.2 · 13.2s | show evidence: Show the bad option failing, then the better … | Round drain shown in section with its pipe ('CLOGS' X), wate… | smooth move | 3D render |
| 4 | ![#4](shots/shot_004_first.jpg) | 0:31.5 · 8.5s | add information: Give concrete, saveable numbers the viewer … | Isolated linear drain on a floor slab with tiled upstand: gr… | smooth move | 3D render |
| 5 | ![#5](shots/shot_005_first.jpg) | 0:40.0 · 1.4s | call to action: Trade a freebie for a keyword comment | White card with mock-ups of the creator's ebook pages and co… | static (subject moves) | code / template render |
| 6 | ![#6](shots/shot_006_first.jpg) | 0:41.4 · 1.6s | call to action: Repeat the comment keyword on the final fram… | Ebook covers ('100 Home Design Mistakes and Fixes' and two o… | handheld shake | code / template render |

## Cast, scenes and props

- **Visual style**: 2.5D architectural illustration: SketchUp-style 3D model with sketchy hand-drawn edge lines, flat pastel fills with light watercolour texture, no realistic lighting or shadows beyond flat shading, no 

| Id | Name | Kind | Look | Role | Voice | Shots |
|---|---|---|---|---|---|---|
| C1 | showering man | cartoon character | flat 2D cut-out adult male, red t-shirt, grey trousers, dark hair, no facial detail beyond outline | scale and context in the bathroom | — | #1 |

**Scenes**

| Scene | Where | When | Set / light | Shots |
|---|---|---|---|---|
| S1 | modern bathroom cutaway: tiled shower with glass partition, wood vanity, mirror, | neutral daylight | isometric and orthographic section views on a white page | #1–#3 |
| S2 | isolated linear drain detail on a floor slab with tiled upstand | neutral | white background exploded detail | #4 |
| S3 | white end card with ebook mock-ups | — | flat graphic card | #5, #6 |

**Props / products / logos**

- round point drain (shots #1–#3): shown as the bad option
- linear drain (shots #3, #4): recommended option with dimensions
- ebook "100 Home Design Mistakes and Fixes" (shots #5, #6): creator's own product, CTA
- BATHROOM DESIGN @07sketches header (shots #1–#4): persistent title card

## Packaging layer (subtitles / styled text / stickers / sound-effect hits)

- 8 subtitle lines (middle, up to 1 rows): orange text, white outline, line height 2.0%; entrance: type-on×4, fade in×2, hard in×1; bounce / colour-change motion inside lines
- styled text ×1 (blue fill, thick outline): "SHOWER"
- title ×1: "BAThR0Om tESIg"
- text label ×13 (6 of them follow an object): "@OTSKETCHES", "WATER IN DRY A", "SECTION", "SAme fLoor lev", "SHOWER", "(0 MM CO.4")" …
- SFX hits on: text label in ×2, cut ×2, styled text in ×1, subtitle in ×1
- Placed by spoken line ×1 (with new wording they follow the line, not the old second): text label "8O MM C3")" → 0.5s into "9I4 MM C36")", on "mmc3"

<details class="ref"><summary>text timeline (23 rows)</summary>

| Time | Kind | Text | Style | In / out | SFX |
|---|---|---|---|---|---|
| 0.00–39.60s | title | BAThR0Om tESIgN | black text, line height 2.5% (about 48px) | hard out | — |
| 0.00–32.10s | text label | @OTSKETCHES | white text, grey outline, line height 1.8% (about 35px) | hard out | — |
| 1.50–3.20s | text label | WATER IN DRY AREA | black text, white outline, line height 1.9% (about 36px) | type-on / slide out (bounces / changes colour midway) | — |
| 4.40–5.50s | text label | SECTION | white text, grey outline, line height 1.9% (about 36px) | hard in / hard out | — |
| 4.90–7.70s | styled text | SHOWER | blue text, white outline, line height 1.8% (about 35px) | hard in / hard out | ding |
| 5.50–7.70s | text label · follows an object | SAme fLoor levei | white text, black outline, line height 1.7% (about 33px) | type-on / hard out (bounces / changes colour midway) | — |
| 9.50–14.50s | text label | SHOWER | blue text, white outline, line height 2.0% (about 39px) | hard in / hard out (bounces / changes colour midway) | whoosh |
| 10.00–10.20s | subtitle | 3IL | black text, white outline, line height 2.5% (about 48px) | hard in | — |
| 10.00–14.50s | text label · follows an object | (0 MM CO.4") | orange text, white outline, line height 2.3% (about 45px) | pop / fade out | — |
| 10.30–11.20s | subtitle | d0R4 3tIP | white text, white outline, line height 2.0% (about 39px) | fade in | — |
| 11.00–12.20s | subtitle | TILE DROP | grey text, white outline, line height 2.3% (about 44px) | hard out | — |
| 13.00–14.60s | subtitle · follows an object | WATER STAYS IN | black text, white outline, line height 1.8% (about 35px) | type-on / hard out | — |
| 16.00–16.10s | text label | 14Ln0 | white text, black outline, line height 1.9% (about 36px) | hard in / hard out | — |
| 16.70–17.80s | text label | OuTDATED ROuND DRAIN | white text, black outline, line height 1.9% (about 37px) | fade in / hard out | — |
| 20.90–21.60s | text label · follows an object | HARD TO CLEAN | white text, black outline, line height 1.9% (about 37px) | type-on / fade out | ding |
| 24.50–26.60s | text label · follows an object | HINEAR DRAIN | white text, white outline, line height 1.8% (about 35px) | fade in / fade out (bounces / changes colour midway) | — |
| 27.00–29.20s | subtitle · follows an object | DRAINS EVENLY | white text, black outline, line height 1.9% (about 36px) | type-on / fade out (bounces / changes colour midway) | — |
| 29.50–31.20s | text label · follows an object | EASy T0 ClEAN | black text, white outline, line height 2.0% (about 38px) | type-on / hard out | — |
| 33.50–39.60s | text label | @07sKetches | white text, grey outline, line height 1.8% (about 35px) | hard out | — |
| 33.50–35.10s | subtitle · follows an object | 22 MM CO.87") | orange text, white outline, line height 1.8% (about 35px) | type-on / fade out (bounces / changes colour midway) | — |
| 34.40–35.60s | subtitle | 5O MM C2") 0UTlET | orange text, white outline, keywords highlighted in orange, line height 1.9% (about 37px) | fade in / hard out | pop |
| 37.50–40.00s | subtitle | 9I4 MM C36") | orange text, white outline, line height 2.3% (about 45px) | type-on / hard out | — |
| 38.00–40.00s | text label · follows an object | 8O MM C3") | orange text, white outline, line height 2.1% (about 40px) | type-on / hard out | — |

</details>

| Time | Layer | Spoken line |
|---|---|---|
| 38.00s | text label "8O MM C3")" | 0.5s into "9I4 MM C36")", on "mmc3" |

- Remake: import `packaging/subtitles.srt` into your editor and replace the words; styled version in `packaging/overlays.ass`

## Sound

**Voice**

- Source: TTS voice-over
- Remake: TTS voice-over: CapCut text-to-speech or another TTS tool, with a similar voice and pace

**Sound effects** (15 hits, 9 distinct sounds)

| Sound | Listen | Type | Times used | At | On screen |
|---|---|---|---|---|---|
| F1 | [listen](sfx/sfx_01.wav) | ding | 4 | 3.2s, 9.4s, 11.3s, 40.0s | text label "SHOWER" appears; cut |
| F2 | [listen](sfx/sfx_02.wav) | ding | 2 | 4.7s, 26.4s | styled text "SHOWER" appears |
| F3 | [listen](sfx/sfx_03.wav) | pop | 2 | 18.1s, 18.7s | cut |
| F4 | [listen](sfx/sfx_04.wav) | ding | 1 | 19.8s | — |
| F5 | [listen](sfx/sfx_05.wav) | ding | 1 | 20.8s | text label "HARD TO CLEAN" appears |
| F6 | [listen](sfx/sfx_06.wav) | ding | 1 | 22.6s | — |
| F7 | [listen](sfx/sfx_07.wav) | whoosh | 1 | 31.2s | — |
| F8 | [listen](sfx/sfx_08.wav) | pop | 2 | 34.5s, 36.8s | subtitle "5O MM C2") 0UTlE" appears |
| F9 | [listen](sfx/sfx_09.wav) | ding | 1 | 35.9s | — |

- Remake: play each sound, find a similar one in your editor's library and place it at the times under “At”

**Listen to the tracks**

- voice: [stems/vocals.wav](stems/vocals.wav)

<details class="ref"><summary>Sound measurements and evidence</summary>

![audio](audio.png)

- Loudness -18.4 dBFS, peak -0.5 dBFS
- sound runs across cuts, laid in post as one bed (background changes 8.1dB at cuts vs 11.1dB within shots)
- Voice on 65% of the duration, pitch about 151.0Hz
- Voice source: TTS voice-over (TTS voice-over 64%, human recording 27%, native dialogue from the AI video model 9%)
  - Voice and background sound run across cuts: the voice-over was laid on separately in post (TTS or a human voice-over)

</details>

## Open questions

- Shot #5 (40.0–41.4s): embedded video clip: real material or generated, to confirm
- No AI listened to the soundtrack (the review covered the picture only): real voice versus TTS is inferred from the waveform; the effects were found on the separated effects track and their types are estimated from the sound. Play the stems and each effect under “Sound” to check

# Part two · Remake plan

Planned for **MiniMax H3 / H3 Max**: ≤15 s per call, several shots per call, takes reference video (3 clips, ≤15 s in all), ≤9 reference images, first / last frame, native sound. Name another model and the split, lengths and prompts are redone for it.

## Remake it yourself: do it in this order

Copy the method and the rhythm, not the pictures: keep what each part does and fill it with your own content and material.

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

### What to prepare

- Real files shown in the picture (screenshots, photos, recordings; get the originals):
  - **UI screenshot** (part of the frame x4% y4% w92% h67%): shots #1, 17.8s in all
  - **screen recording** (part of the frame x8% y18% w85% h32%): shots #6, 1.6s in all

### AI generation

**5 generations, 40 s in total**

> ⚠️ G1, G2, G3, G4: the prompts are the tool's drafts, already in MiniMax H3 / H3 Max's layout. Check them against the model's conventions and good prompts for similar shots, then put the finals into `remake/prompts.json` and have the agent check the format.

- **How it is generated**: multi-shot from key frames

| Part | Shots | Time | Length | Prepare |
|---|---|---|---|---|
| G1 | #1 | 0.0–17.8s | 17.8s (2 calls) | reference images |
| G2 | #2 | 17.8–18.2s | generate 4s, trim to 0.4s | reference images |
| G3 | #3 | 18.2–31.5s | generate 14s, trim to 13.2s | reference images |
| G4 | #4 | 31.5–40.0s | 8.5s | reference images |

<details class="ref"><summary>Why it is split this way</summary>

- Grouping: consecutive shots share a call where they fit, ≤10s per call, ≤4 shots; a long stretch is cut at a scene change first
- Inputs: the model also takes reference video, but key frames are used here: one key frame per shot fixes composition and look, swapped-in things get their own images
- Audio: the model can generate action sound effects and ambience along with the picture; voice-over is better done as separate TTS and mixed in, so copy and timing stay editable
- Packaging: the title, text label, styled text, subtitle on the generated shots is post-production packaging: keep it out of the prompts (erased from source references) and lay it back on from the packaging timeline after generation

</details>

<details><summary>Frames to make first (4)</summary>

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

</details>

<details><summary>G1 · shots #1 · 17.8s</summary>

- reference images: source frames of shots #1 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; high key, soft light, cool tones, background clearly blurred.
[Shot 1] Isometric cutaway of a bathroom in a sketchy SketchUp style: a flat cut-out man showers behind a glass partition while a blue water plane spreads into the dry area (labelled 'WATER IN DRY AREA' with a red X). Cuts to an orthographic SECTION elevation ('SAME FLOOR LEVEL' X), pushes into the threshold detail where the shower floor drops 10 mm ('WATER STAYS IN' tick), then glides to an iso view of the shower floor with a round drain ('OUTDATED ROUND DRAIN' X). (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G2 · shots #2 · 0.4s</summary>

- reference images: source frames of shots #2 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; high key, soft light, cool tones, background clearly blurred.
[Shot 1] 0.4 s bridge: the round drain view cuts to an exploded cut-away of the drain and floor slab (graphic pop with sound effect). (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G3 · shots #3 · 13.2s</summary>

- reference images: source frames of shots #3 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; high key, soft light, cool tones, background clearly blurred.
[Shot 1] Round drain shown in section with its pipe ('CLOGS' X), water pooling around it; camera orbits to an iso view, the round drain swaps for a linear drain along the wall, pooled water drains away evenly; ends on 'EASY TO CLEAN' tick, then fades through white. (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G4 · shots #4 · 8.5s</summary>

- reference images: source frames of shots #4 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; high key, soft light, cool tones, background clearly blurred.
[Shot 1] Isolated linear drain on a floor slab with tiled upstand: grate lifts off in an exploded view, dimension callouts appear (914 mm (36") long, 80 mm (3") wide, 22 mm deep, 50 mm (2") outlet), camera rotates to orthographic top/front views. (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>Prompt guides for MiniMax H3 / H3 Max</summary>

- https://huggingface.co/MiniMaxAI/MiniMax-H3/raw/main/docs/VIDEO_PROMPT_WRITING_GUIDE_base_en.md
- https://huggingface.co/MiniMaxAI/MiniMax-H3/raw/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md
- https://platform.minimax.io/docs/api-reference/video-generation-v2-create
- https://docs.comfy.org/tutorials/video/minimax/minimax-h3-prompt-guide.md
- https://github.com/MiniMax-AI/MiniMax-H3/blob/main/skills/h3-prompt-writing/SKILL.md
- https://fuser.studio/articles/minimax-h3-prompt-guide
- https://fal.ai/learn/devs/minimax-h3-prompting-guide

</details>

### Code build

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

<details class="ref"><summary>Motion #5 40.0–41.4s · 3 events</summary>

![#5 40.0–41.4s](shots/shot_005_strip.jpg)

- Ground #fbfcfd; other main colours #e3e3e3 #cbc8c7 #abaaa9 #857c73; drawn layer #b1a9a5 #87766a #f6be12 #27211e
Element crops (numbers match the motion list below; L = the continuously moving layer mid-shot and at the end, S = elements that never move), full-size files in `shots/`:

![#5 40.0–41.4s](shots/shot_005_elements.jpg)

- S1. never moves: shape / text block · x 21%–33%, y 81%–84% · #282628 · [crop](shots/shot_005_st_01.jpg)
- S2. never moves: shape / text block · x 34%–45%, y 81%–84% · #292729 · [crop](shots/shot_005_st_02.jpg)
- S3. never moves: shape / text block · x 46%–65%, y 81%–84% · #272527 · [crop](shots/shot_005_st_03.jpg)
- S4. never moves: shape / text block · x 66%–79%, y 81%–84% · #1e1c1e · [crop](shots/shot_005_st_04.jpg)
- [crop L1](shots/shot_005_ly_01.jpg) [crop L2](shots/shot_005_ly_02.jpg) · Continuous layer: 27% of the frame moves through the whole shot (x 27%–73%, y 12%–74%), e.g. drifting gradients, particle flow, breathing glow
1. 40.67–40.87s · bottom (x 18%–82%, y 75%–81%) · changes, linear · #fdfbfd · text “READ” · [crop](shots/shot_005_el_01.jpg)
2. 41.13–41.33s · top right (x 60%–76%, y 12%–52%) · changes, moves downward, ease-in-out · #fcfafc · [crop](shots/shot_005_el_02.jpg)
3. 41.20–41.33s · middle (x 24%–42%, y 15%–75%) · changes, moves downward, instant · #d1cfd1 · text “NET-ZERO HOM” · [crop](shots/shot_005_el_03.jpg)

</details>

<details class="ref"><summary>Motion #6 41.4–43.0s · 5 events</summary>

![#6 41.4–43.0s](shots/shot_006_strip.jpg)

- Ground #fbfcfd; other main colours #dbd3cf #a9a8aa #1c7ace #f7c91e; drawn layer #1675ca #a49b99 #2e2624 #f89a2b
Element crops (numbers match the motion list below; L = the continuously moving layer mid-shot and at the end, S = elements that never move), full-size files in `shots/`:

![#6 41.4–43.0s](shots/shot_006_elements.jpg)

- [crop L1](shots/shot_006_ly_01.jpg) [crop L2](shots/shot_006_ly_02.jpg) · Continuous layer: 39% of the frame moves through the whole shot (x 7%–93%, y 12%–84%), e.g. drifting gradients, particle flow, breathing glow
1. 41.43–41.70s · middle (x 22%–73%, y 49%–56%) · disappears, moves rightward, ease-in-out · #e2c6c9 · text “COMMENT” · [crop](shots/shot_006_el_01.jpg)
2. 41.50–41.77s · top left (x 2%–20%, y 14%–49%) · appears, ease-out · #fcc7bf · text “HOME” · [crop](shots/shot_006_el_02.jpg)
3. 41.70–41.97s · top right (x 80%–100%, y 10%–50%) · appears, slides downward, ease-out · #1379d1 · [crop](shots/shot_006_el_03.jpg)
4. 42.37–42.90s · top (x 44%–87%, y 14%–31%) · changes, moves leftward, ease-in · #b6bbd7 · text “The Es / tial Guide / The Essential Guide to” · [crop](shots/shot_006_el_04.jpg)
5. 42.37–42.90s · middle (x 20%–82%, y 49%–64%) · changes, moves leftward, ease-in · #e3cdbd · text “COMMENT” · [crop](shots/shot_006_el_05.jpg)

</details>

### Edit

- Cut in the order and lengths of the shot list
- Rhythm: 7.2s per shot; transitions cut×2, transition effect×1, fade×1, wipe×1

**Transitions**

| Time | Into shot | Transition |
|---|---|---|
| 18.1–18.3s | #3 | wipe, downwards, 0.3s |
| 31.3–31.6s | #4 | fade, 0.3s |
| 41.2–41.5s | #6 | transition effect, 0.3s |

## Appendix

### Shot by shot

Each shot has two parts: what is visible on screen, and how the tools infer it was made (with the basis); remake prompts last. Folded by default.

<details class="ref"><summary>#1 00:00.000–00:17.800 · 3D render + code / editor overlays (subtitles, title, styled text); brings in real material (UI screenshot)</summary>

![shot_001](shots/shot_001.jpg)

**Visible on screen** (check against the frames)
- Picture: Isometric cutaway of a bathroom in a sketchy SketchUp style: a flat cut-out man showers behind a glass partition while a blue water plane spreads into the dry area (labelled 'WATER IN DRY AREA' with a red X). Cuts to an orthographic SECTION elevation ('SAME FLOOR LEVEL' X), pushes into the threshold detail where the shower floor drops 10 mm ('WATER STAYS IN' tick), then glides to an iso view of the shower floor with a round drain ('OUTDATED ROUND DRAIN' X).
- Framing / light: medium close-up; centred; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (almost no lit / shadow edge); cool tone
- Text on objects in the scene (not subtitles): DRY AREA, SHOWER, DRy AREA
- Text track (subtitle/bottom): WATER IN DR / WATER IN DRY AREA
- Text track (subtitle/bottom): SECTIOn / SECTION / S / SAmE FLOOR le
- Text track (subtitle/middle): DRY AREA / SHOWER / DRy AREA / tRy AREA
- Text track (subtitle/middle): 3IL / I0 MI / d0R4 3tIP / (0 MM CO.4")
- Motion beats within the shot: 0.93s, 3.23s, 7.67s, 14.47s, 16.30s
- [AI assistant review] Clean straight-edged geometry with consistent hand-drawn style outlines; no warping or texture boiling between frames
- [AI assistant review] Red vertical section-plane lines visible at 15.5s and 17.7s: SketchUp section planes left visible
- [AI assistant review] Camera glides between fixed viewpoints with ease-in/out, typical of SketchUp scene-tab transitions
- [AI assistant review] Person is a flat 2D cut-out figure placed in the 3D room (SketchUp 2D face-me component style)

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 78%, 2D animation 7%, code / template render 6% (fused_agent)
- Material: mixed (includes real material): UI screenshot
  - UI screenshot: a light UI panel holding 6 text items (6 of them small type)
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 66% flat colour blocks, 95% of pixels use only 45 colours, 64% axis-aligned edges

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender; real material the user must supply: UI screenshot (part of the frame x4% y4% w92% h67%)

</details>

<details class="ref"><summary>#2 00:17.800–00:18.233 · 3D render + code / editor overlays (title, static graphics)</summary>

![shot_002](shots/shot_002.jpg)

**Visible on screen** (check against the frames)
- Picture: 0.4 s bridge: the round drain view cuts to an exploded cut-away of the drain and floor slab (graphic pop with sound effect).
- Framing / light: medium close-up; centred; camera pull-out; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (almost no lit / shadow edge); cool tone
- Text track (title/top): BATHROOm tESIGN / @OTSKETCHES
- [AI assistant review] Clean straight-edged geometry with consistent hand-drawn style outlines; no warping or texture boiling between frames
- [AI assistant review] Red vertical section-plane lines visible at 15.5s and 17.7s: SketchUp section planes left visible
- [AI assistant review] Camera glides between fixed viewpoints with ease-in/out, typical of SketchUp scene-tab transitions
- [AI assistant review] Person is a flat 2D cut-out figure placed in the 3D room (SketchUp 2D face-me component style)

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 69%, code / template render 15%, screen recording / screenshot 4% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 62% flat colour blocks, 95% of pixels use only 43 colours, 26% axis-aligned edges
  - Dense fine high-frequency detail on a flat background (small text / UI), looks like a screenshot or document

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender

</details>

<details class="ref"><summary>#3 00:18.233–00:31.467 · 3D render + code / editor overlays (subtitles, title)</summary>

![shot_003](shots/shot_003.jpg)

**Visible on screen** (check against the frames)
- Picture: Round drain shown in section with its pipe ('CLOGS' X), water pooling around it; camera orbits to an iso view, the round drain swaps for a linear drain along the wall, pooled water drains away evenly; ends on 'EASY TO CLEAN' tick, then fades through white.
- Framing / light: medium close-up; centred; camera push-in; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (almost no lit / shadow edge); cool tone
- Text track (subtitle/middle): CI / cl0gs eAs / cl0gs eAsILy / DRAIN
- Text track (subtitle/middle): HARD / HARD TO CLEAN / EAsy T0 l / EASy T0 ClEAN
- Text track (subtitle/middle): INI / LINEAR DRAlI / HINEAR DRAIN / LINEAR DRAIN
- Text track (title/top): BAThRO0m DESIGN / @OTSKETCHES / BAThRO0m tESIGN / BAThRO0m DESIgN
- Motion beats within the shot: 22.70s, 24.17s, 31.10s
- [AI assistant review] Clean straight-edged geometry with consistent hand-drawn style outlines; no warping or texture boiling between frames
- [AI assistant review] Red vertical section-plane lines visible at 15.5s and 17.7s: SketchUp section planes left visible
- [AI assistant review] Camera glides between fixed viewpoints with ease-in/out, typical of SketchUp scene-tab transitions
- [AI assistant review] Person is a flat 2D cut-out figure placed in the 3D room (SketchUp 2D face-me component style)

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 80%, 2D animation 5%, code / template render 4% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 59% flat colour blocks, 95% of pixels use only 45 colours, 23% axis-aligned edges

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender

</details>

<details class="ref"><summary>#4 00:31.467–00:40.000 · 3D render + code / editor overlays (subtitles, title)</summary>

![shot_004](shots/shot_004.jpg)

**Visible on screen** (check against the frames)
- Picture: Isolated linear drain on a floor slab with tiled upstand: grate lifts off in an exploded view, dimension callouts appear (914 mm (36") long, 80 mm (3") wide, 22 mm deep, 50 mm (2") outlet), camera rotates to orthographic top/front views.
- Framing / light: medium close-up; centred; camera pull-out; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (almost no lit / shadow edge); cool tone
- Text track (subtitle/middle): GRA / GRATE
- Text track (subtitle/middle): 22 / 22 MM CO.87") / 22 MM CO.8F") / 9I4 MM C36'
- Text track (subtitle/middle): 5O MM C2") 0UTlET / 50 MM C2") OuTLET / 50 MM C2") OUTLET
- Text track (title/top): BAThR00m tESIgN / @OTSKETCHeS / BAThR00m DESIgN / @07sKetches
- Motion beats within the shot: 35.53s
- [AI assistant review] Clean straight-edged geometry with consistent hand-drawn style outlines; no warping or texture boiling between frames
- [AI assistant review] Red vertical section-plane lines visible at 15.5s and 17.7s: SketchUp section planes left visible
- [AI assistant review] Camera glides between fixed viewpoints with ease-in/out, typical of SketchUp scene-tab transitions
- [AI assistant review] Person is a flat 2D cut-out figure placed in the 3D room (SketchUp 2D face-me component style)

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 70%, code / template render 16%, screen recording / screenshot 3% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 84% flat colour blocks, 95% of pixels use only 8 colours, 16% axis-aligned edges
  - Nearly colourless frame (saturation 0.04) with only 8 colours: a flat UI / document picture, not a shaded 3D render

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender

</details>

<details class="ref"><summary>#5 00:40.000–00:41.367 · code / template render</summary>

![shot_005](shots/shot_005.jpg)

**Visible on screen** (check against the frames)
- Picture: White card with mock-ups of the creator's ebook pages and covers sliding in; 'COMMENT READ for the ebook link' in a marker font with yellow highlight.
- Text track (text in the picture/bottom): READ / COMMENT / F0r The eB00k hINK
- Text track (text in the picture/middle): NET-ZERO HOM
- [AI assistant review] Flat product mock-up images moving as rigid layers on a white card; no 3D lighting change
- [AI assistant review] Marker-font text with a highlight block, typical editor template

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: code / template render 82%, 3D render 5%, 2D animation 3% (fused_agent)
- Material: rendered by the creator; real or not, to confirm: embedded video clip
- Basis (tool measurements, not necessarily visible to the eye):
  - On a light ground the dark part is almost all thin lines / dots (only 31% shade gently): line art, generative strokes or dot graphics, not a shaded photo or 3D surface
  - Rendered texture: 63% flat colour blocks, 95% of pixels use only 28 colours, 35% axis-aligned edges

- Remake: Code render: have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code from the rhythm, key frames and layout, optionally on an HTML video framework such as HyperFrames or Remotion; 100% controllable, no video model needed

</details>

<details class="ref"><summary>#6 00:41.367–00:43.000 · code / template render; brings in real material (screen recording)</summary>

![shot_006](shots/shot_006.jpg)

**Visible on screen** (check against the frames)
- Picture: Ebook covers ('100 Home Design Mistakes and Fixes' and two others) stack and scale with a shake/zoom effect; 'COMMENT READ' text pops in.
- Text on objects in the scene (not subtitles): Full Version - ilustrated, ANDFIXES/A Complefe Bustrated Guide for Architects,, READ
- Text track (text in the picture/bottom): READ / COMMENT / F0r The eB00K LINK / F0R THE EB00K LINK IN YOuR DMS
- Text track (text in the picture/middle): 100 / The Essential Guide to / Sustainable Architecture / HOME
- Text track (text in the picture/middle): MISTAKES / ANDFIXES / EASY / DESIGN
- Text track (text in the picture/middle): A Complefe Bustrated Guide for Architect / EASY / A Complete d Gde for
- [AI assistant review] Rigid image layers with an editor shake/zoom effect
- [AI assistant review] Text pop-in animation from an editor preset

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: code / template render 76%, 3D render 8%, 2D animation 4% (fused_agent)
- Material: mixed (includes real material): screen recording
  - screen recording: a light UI panel holding 12 text items (7 of them small type)
- Basis (tool measurements, not necessarily visible to the eye):
  - Rendered texture: 74% flat colour blocks, 95% of pixels use only 26 colours, 24% axis-aligned edges
  - Per-frame sharpness oscillates periodically (period 6 frames, correlation 0.11) with no duplicate frames: frame interpolation / rate conversion, or just the rhythm of a re-encode (transcodes whose platform tags were stripped show it too); not enough on its own to call AI

- Remake: Code render: have a strong coding model (such as Claude Opus 5.5 or later, or the Gemini 4 series) rebuild it in code from the rhythm, key frames and layout, optionally on an HTML video framework such as HyperFrames or Remotion; 100% controllable, no video model needed; real material the user must supply: screen recording (part of the frame x8% y18% w85% h32%)

</details>

### Metadata clues

- Encoder: `Lavf63.1.102`

### Notes

- Deterministic forensics is reliable on motion, whole-frame pan/zoom, rendered texture and 24→30 fps conversion; telling live action from AI from 3D needs image reading (a VLM or an AI assistant's review), and a look at the frames yourself.
- Platform transcoding usually strips metadata; missing metadata proves nothing.
- The full data is in `breakdown.json`; the package for models starts at `VIDEO.md`.

---

Made with [REA-VIDEO](https://github.com/JuneYaooo/rea-video) · https://github.com/JuneYaooo/rea-video
