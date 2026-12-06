---
videomd: 1
part: remake
tokens: 6836
---

## Remake plan

### Step by step

This is a 3D / animation. Do the steps in this order; the detail for each is in the matching subsection below.

1. **Write the content**: write yours in the same 10 steps as the original (narrative line under “Content and structure”)
2. **Collect material**: one reference image per recurring character to lock appearance across shots: young engineer, boss, rival tycoon
3. **Generate**: 9 calls (65 s), several shots each. Each shot gets one source frame for composition (subtitles erased, in `remake/refs/`), the swapped-in people, animals and products get reference images, and the prompt lists the shots in order
4. **Adapt the prompts to your model**: each unit's draft is already laid out in MiniMax H3 / H3 Max's shot, tag and audio format; refine it against the model's prompt guide before generating, or have the agent rewrite it against the guide
5. **Voice**: the original is TTS voice-over; record it yourself or use TTS; 10 lines with their pace in the script table under “Sound”; delivery per “Acting and emotion”
6. **Edit**: follow the order and lengths in the shot list; the original has 15 shots at 4.3s each; 9 transitions under “Edit”
7. **Subtitles and styled text**: import `packaging/subtitles.srt` and replace the words; timing and style under “Packaging layer”
8. **Sound effects**: 25; place similar ones from a library at the times under “Sound”
9. **Put it together and compare**: hand the shots you made to the agent; it places them on the original timeline, keeps the original where yours are missing, and renders a side-by-side comparison with the original

**15 3D render shots → 8 generation units, 9 MiniMax H3 / H3 Max calls**

### Generation units

- **How it is generated**: multi-shot from key frames

| Part | Shots | Time | Length | Prepare |
|---|---|---|---|---|
| G1 | #1–#3 | 0.0–8.5s | 8.5s | reference images |
| G2 | #4, #5 | 8.5–11.7s | generate 4s, trim to 3.2s | reference images |
| G3 | #6 | 11.7–28.4s | generate 9s, trim to 8.4s (2 calls) | reference images |
| G4 | #7 | 28.4–31.2s | generate 4s, trim to 2.8s | reference images |
| G5 | #8 | 31.2–44.0s | 12.8s | reference images |
| G6 | #9 | 44.0–48.0s | 4.0s | reference images |
| G7 | #10, #11 | 48.0–57.9s | 9.9s | reference images |
| G8 | #12–#15 | 57.9–65.2s | generate 8s, trim to 7.2s | reference images |

**Why it is split this way**

- Grouping: consecutive shots share a call where they fit, ≤10s per call, ≤4 shots; a long stretch is cut at a scene change first
- Inputs: the model also takes reference video, but key frames are used here: one key frame per shot fixes composition and look, swapped-in things get their own images
- Audio: the model can generate action sound effects and ambience along with the picture; voice-over is better done as separate TTS and mixed in, so copy and timing stay editable
- Packaging: the text label, subtitle, styled text on the generated shots is post-production packaging: keep it out of the prompts (erased from source references) and lay it back on from the packaging timeline after generation

**Frames to make first (15)**

When swapping people or products, or switching to shot-by-shot image-to-video, prepare each shot's first frame as below:

| Shot | Role | How | Reference images | Save as |
|---|---|---|---|---|
| #1 | first frame | text-to-image (also serves as character anchor image) | `shots/shot_001_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot001.png` |
| #2 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks young engineer look and outfit); `shots/shot_002_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot002.png` |
| #3 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks young engineer look and outfit); `shots/shot_003_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot003.png` |
| #4 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_004_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot004.png` |
| #5 | first frame | text-to-image (also serves as character anchor image) | `shots/shot_005_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot005.png` |
| #6 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks young engineer look and outfit); `shots/shot_006_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot006.png` |
| #7 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #6 (locks boss look and outfit); `shots/shot_007_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot007.png` |
| #8 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks young engineer look and outfit); `shots/shot_008_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot008.png` |
| #9 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks young engineer look and outfit); `shots/shot_009_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot009.png` |
| #10 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #5 (locks rival tycoon look and outfit); `shots/shot_010_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot010.png` |
| #11 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks young engineer look and outfit); `shots/shot_011_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot011.png` |
| #12 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks young engineer look and outfit); `shots/shot_012_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot012.png` |
| #13 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_013_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot013.png` |
| #14 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_014_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot014.png` |
| #15 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks young engineer look and outfit); `shots/shot_015_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot015.png` |

- **#1 first frame (text-to-image (also serves as character anchor image))**
  - Image prompt: Vertical 9:16. medium close-up, subject in the lower middle of the frame, camera push-in. Crouching engineer in teal vest saws a gap in a rail while a steam locomotive glows head-on in a red canyon; camera orbits, swings out to a standing wide of the same engineer, then a locomotive sweeps through the foreground
- **#2 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject in the lower right of the frame, camera push-in. Camera dives down a vertical canyon wall into blue void, passes a trestle bridge under construction with crane and workers, ends on the engineer standing on a cantilever beam over the abyss
- **#3 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject in the lower right of the frame, camera pull-out. Whip-blur past striped canyon strata with the engineer atop a beam end; camera tilts up off the wall into sky
- **#4 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. medium shot, subject in the lower middle of the frame. Open sky and desert plain with footprints and a town on the horizon; fast forward push with blur, ending in streaking rails
- **#5 first frame (text-to-image (also serves as character anchor image))**
  - Image prompt: Vertical 9:16. medium close-up, subject centred in frame, camera push-in. Fast fly-in over rails to a glass-roofed Union Station; a top-hat tycoon on a gold and money-bag pile under a banner FIRST LINE IN GETS IT ALL! winks and grins; moving dissolve into the next set
- **#6 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject centred in frame, camera push-in. Long run of 2D-in-3D acting: four engineers on a beam; bowler-hatted boss on tracks inspects a finger-wide rail gap, glares, his face fills purple with steam puffs, shouts; two-shot with the young engineer; whip to the rival bridge deck where a navy-capped captain and top-hat tycoon weld rails with sparks; tycoon sips tea in a red-velvet Vandergold carriage
- **#7 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #6's anchor image: Vertical 9:16. medium close-up, subject centred in frame, camera push-in. Red Canyon Short Line carriage on a trestle; camera pushes into an arched window where the boss, sweating, stirs coffee while the rails clickety-clack; dissolve to the station
- **#8 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject centred in frame, camera push-in. Station plaza: a man behind a newspaper headlined THE CLICKETY CLACK LINE!, crowd leaves for quiet trains, boss holds an ALL ABOARD! sign; then calendar/thermometer box and a rail gap that changes colour purple to pink to yellow while calipers and a sheet of paper measure the shrinking gap; engineer wipes sweat
- **#9 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject in the lower middle of the frame, camera push-in. Low two-shot: the boss, thrilled, mocks the unmoved engineer, cane tapping; moving dissolve out
- **#10 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #5's anchor image: Vertical 9:16. medium close-up, subject centred in frame, camera push-in. Perfect rail seen from rail level in warm light; rails glow purple to yellow to pink with sparks; tycoon in a deck chair under a striped umbrella sweats and loses his hat; moving dissolve to the engineer
- **#11 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject in the lower middle of the frame, camera pull-out. Engineer grins in front of the orange wall, then a rail glows hot yellow and the gaps close; camera drops to the rail
- **#12 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject in the lower left of the frame, camera push-in. Wide of the engineer smiling on the track as rail meets rail; dissolve out to a dawn canyon
- **#13 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. medium close-up, subject centred in frame, camera push-in. Dawn gold-and-pink bridge arch; camera flies over the deck toward a locomotive in smoke; the perfect rail kicks sideways like a snake; dissolve to a side view
- **#14 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. medium close-up, subject centred in frame, camera pan / track. Side view of the bridge arch: the whole train tilts off the rail and falls; flash cut to a white-orange blast
- **#15 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject in the lower middle of the frame, camera pull-out. Fill-frame explosion becoming a mushroom cloud; the boss and engineer stand on the bridge deck with mouths open as the top hat spins away; video ends 0.35 s after the last word

**G1 · shots #1–#3 · 8.5s**

- reference images: source frames of shots #1, #2, #3 (subtitles erased)
- Acting #1 (key): smug (medium) · one eyebrow raised, lopsided smirk, eyes squint to happy arcs at 0.6s, mouth shape swaps every 2-4 frames (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Crouching engineer in teal vest saws a gap in a rail while a steam locomotive glows head-on in a red canyon; camera orbits, swings out to a standing wide of the same engineer, then a locomotive sweeps through the foreground.Acting (moderate, not exaggerated): one eyebrow raised, lopsided smirk, eyes squint to happy arcs at 0.6s, mouth shape swaps every 2-4 frames; body bobs, saw arm pumps, stands hands on hips from 2s (composition: <Picture 1>)
[Shot 2] At 00:03.733, the camera cuts to: Camera dives down a vertical canyon wall into blue void, passes a trestle bridge under construction with crane and workers, ends on the engineer standing on a cantilever beam over the abyss. (composition: <Picture 2>)
[Shot 3] At 00:07.600, the camera cuts to: Whip-blur past striped canyon strata with the engineer atop a beam end; camera tilts up off the wall into sky. (composition: <Picture 3>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G2 · shots #4, #5 · 3.2s**

- reference images: source frames of shots #4, #5 (subtitles erased)
- Acting #5 (key): smug (medium) · wide toothy grin, one-eye wink, eyebrow lift (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Open sky and desert plain with footprints and a town on the horizon; fast forward push with blur, ending in streaking rails. (composition: <Picture 1>)
[Shot 2] At 00:00.667, the camera cuts to: Fast fly-in over rails to a glass-roofed Union Station; a top-hat tycoon on a gold and money-bag pile under a banner FIRST LINE IN GETS IT ALL! winks and grins; moving dissolve into the next set.Acting (moderate, not exaggerated): wide toothy grin, one-eye wink, eyebrow lift; stands on gold pile, hands out (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G3 · shots #6 · 16.7s**

- reference images: source frames of shots #6 (subtitles erased)
- Acting #6 (key): angry (strong) · brows knit, teeth grit, mouth shape swaps every 2-3 frames, face fills with purple over about 6 frames (first frame + performance transfer, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Long run of 2D-in-3D acting: four engineers on a beam; bowler-hatted boss on tracks inspects a finger-wide rail gap, glares, his face fills purple with steam puffs, shouts; two-shot with the young engineer; whip to the rival bridge deck where a navy-capped captain and top-hat tycoon weld rails with sparks; tycoon sips tea in a red-velvet Vandergold carriage.Acting (openly expressed, features stay natural): brows knit, teeth grit, mouth shape swaps every 2-3 frames, face fills with purple over about 6 frames; leans, jabs cane, steam puffs from ears; later closed-eye smile while sipping (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G4 · shots #7 · 2.8s**

- reference images: source frames of shots #7 (subtitles erased)
- Acting #7 (key): anxious (medium) · round glasses eyes, sweat drop, wavy worry mouth (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Red Canyon Short Line carriage on a trestle; camera pushes into an arched window where the boss, sweating, stirs coffee while the rails clickety-clack; dissolve to the station.Acting (moderate, not exaggerated): round glasses eyes, sweat drop, wavy worry mouth; slumps in window, sips (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G5 · shots #8 · 12.8s**

- reference images: source frames of shots #8 (subtitles erased)
- Acting #8 (key): worried (medium) · sweat drops, eyes wide then tight, wobbly mouth (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Station plaza: a man behind a newspaper headlined THE CLICKETY CLACK LINE!, crowd leaves for quiet trains, boss holds an ALL ABOARD! sign; then calendar/thermometer box and a rail gap that changes colour purple to pink to yellow while calipers and a sheet of paper measure the shrinking gap; engineer wipes sweat.Acting (moderate, not exaggerated): sweat drops, eyes wide then tight, wobbly mouth; holds paper up, walks away; engineer wipes brow (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G6 · shots #9 · 4.0s**

- reference images: source frames of shots #9 (subtitles erased)
- Acting #9 (key): smug (medium) · boss mouth swaps o / grin / flat every ~3 frames, engineer half-closed eyes and small smirk by 47.4s (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Low two-shot: the boss, thrilled, mocks the unmoved engineer, cane tapping; moving dissolve out.Acting (moderate, not exaggerated): boss mouth swaps o / grin / flat every ~3 frames, engineer half-closed eyes and small smirk by 47.4s; cane taps, small head bobs (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G7 · shots #10, #11 · 9.9s**

- reference images: source frames of shots #10, #11 (subtitles erased)
- Acting #10 (key): uneasy (medium) · eyes pop wide, mouth O, sweat drop (expression in the first frame, see “Acting and emotion”)
- Acting #11 (key): happy (medium) · wide grin, round eyes, eyes close to happy arcs (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Perfect rail seen from rail level in warm light; rails glow purple to yellow to pink with sparks; tycoon in a deck chair under a striped umbrella sweats and loses his hat; moving dissolve to the engineer.Acting (moderate, not exaggerated): eyes pop wide, mouth O, sweat drop; hat flies off, arm waves (composition: <Picture 1>)
[Shot 2] At 00:06.367, the camera cuts to: Engineer grins in front of the orange wall, then a rail glows hot yellow and the gaps close; camera drops to the rail.Acting (moderate, not exaggerated): wide grin, round eyes, eyes close to happy arcs; stands, small bob (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G8 · shots #12–#15 · 7.2s**

- reference images: source frames of shots #12, #13, #14, #15 (subtitles erased)
- Acting #12 (key): happy (light) · closed-eye smile (expression in the first frame, see “Acting and emotion”)
- Acting #15 (key): shocked (medium) · eyes wide dots, mouths in O (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Wide of the engineer smiling on the track as rail meets rail; dissolve out to a dawn canyon.Acting (very subtle, barely visible): closed-eye smile; stands (composition: <Picture 1>)
[Shot 2] At 00:01.500, the camera cuts to: Dawn gold-and-pink bridge arch; camera flies over the deck toward a locomotive in smoke; the perfect rail kicks sideways like a snake; dissolve to a side view. (composition: <Picture 2>)
[Shot 3] At 00:05.033, the camera cuts to: Side view of the bridge arch: the whole train tilts off the rail and falls; flash cut to a white-orange blast. (composition: <Picture 3>)
[Shot 4] At 00:06.300, the camera cuts to: Fill-frame explosion becoming a mushroom cloud; the boss and engineer stand on the bridge deck with mouths open as the top hat spins away; video ends 0.35 s after the last word.Acting (moderate, not exaggerated): eyes wide dots, mouths in O; stand frozen, hat spins away (composition: <Picture 4>)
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

### Acting and emotion

In a prompt, describe the visible expression and movement rather than words like “happy” or “sad”, and keep it smaller rather than bigger (strong emotion words tend to give mask faces and forced smiles); get the expression right in the first frame; for shots with lines, make the voice with its delivery first and let the picture act to it. For generated shots the Face and Movement below are already in the generation-unit prompts.

| Shot | Who | Emotion (strength) | Face | Movement / change | Delivery | How to get it |
|---|---|---|---|---|---|---|
| #1 | stickman character | smug (medium) ★key | one eyebrow raised, lopsided smirk, eyes squint to happy arcs at 0.6s, mouth shape swaps every 2-4 frames | body bobs, saw arm pumps, stands hands on hips from 2s | — | expression in the first frame |
| #5 | stickman character | smug (medium) ★key | wide toothy grin, one-eye wink, eyebrow lift | stands on gold pile, hands out | — | expression in the first frame |
| #6 | stickman character | angry (strong) ★key | brows knit, teeth grit, mouth shape swaps every 2-3 frames, face fills with purple over about 6 frames | leans, jabs cane, steam puffs from ears; later closed-eye smile while sipping | — | first frame + performance transfer |
| #7 | stickman character | anxious (medium) ★key | round glasses eyes, sweat drop, wavy worry mouth | slumps in window, sips | — | expression in the first frame |
| #8 | stickman character | worried (medium) ★key | sweat drops, eyes wide then tight, wobbly mouth | holds paper up, walks away; engineer wipes brow | — | expression in the first frame |
| #9 | stickman character | smug (medium) ★key | boss mouth swaps o / grin / flat every ~3 frames, engineer half-closed eyes and small smirk by 47.4s | cane taps, small head bobs | — | expression in the first frame |
| #10 | stickman character | uneasy (medium) ★key | eyes pop wide, mouth O, sweat drop | hat flies off, arm waves | — | expression in the first frame |
| #11 | stickman character | happy (medium) ★key | wide grin, round eyes, eyes close to happy arcs | stands, small bob | — | expression in the first frame |
| #12 | stickman character | happy (light) ★key | closed-eye smile | stands | — | expression in the first frame |
| #15 | stickman character | shocked (medium) ★key | eyes wide dots, mouths in O | stand frozen, hat spins away | — | expression in the first frame |

- **expression in the first frame**: Get the expression right in the first frame; the prompt only describes the motion and the change
- **first frame + performance transfer**: The emotion is the point of the shot: get the expression right in the first frame; if that is not enough, act it once on camera and transfer the performance to the character (Runway Act-Two, Kling Motion Control, Wan Animate)
