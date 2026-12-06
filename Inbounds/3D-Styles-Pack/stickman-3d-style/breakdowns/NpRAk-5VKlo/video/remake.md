---
videomd: 1
part: remake
tokens: 6602
---

## Remake plan

### Step by step

This is a 3D / animation. Do the steps in this order; the detail for each is in the matching subsection below.

1. **Write the content**: write yours in the same 13 steps as the original (narrative line under “Content and structure”)
2. **Collect material**: the real material in the picture (UI screenshot) needs the original files, listed under “What to prepare”; one reference image per recurring character to lock appearance across shots: New Guy, Navigator, Flight director
3. **Generate**: 8 calls (61 s), several shots each. Each shot gets one source frame for composition (subtitles erased, in `remake/refs/`), the swapped-in people, animals and products get reference images, and the prompt lists the shots in order
4. **Adapt the prompts to your model**: each unit's draft is already laid out in MiniMax H3 / H3 Max's shot, tag and audio format; refine it against the model's prompt guide before generating, or have the agent rewrite it against the guide
5. **Voice**: the original is TTS voice-over; record it yourself or use TTS; 10 lines with their pace in the script table under “Sound”; delivery per “Acting and emotion”
6. **Edit**: follow the order and lengths in the shot list; the original has 18 shots at 3.4s each; 6 transitions under “Edit”
7. **Subtitles and styled text**: import `packaging/subtitles.srt` and replace the words; timing and style under “Packaging layer”
8. **Sound effects**: 34; place similar ones from a library at the times under “Sound”
9. **Put it together and compare**: hand the shots you made to the agent; it places them on the original timeline, keeps the original where yours are missing, and renders a side-by-side comparison with the original

**18 3D render shots → 8 generation units, 8 MiniMax H3 / H3 Max calls**

### Generation units

- **How it is generated**: multi-shot from key frames

| Part | Shots | Time | Length | Prepare |
|---|---|---|---|---|
| G1 | #1, #2 | 0.0–8.8s | 8.8s | reference images |
| G2 | #3–#5 | 8.8–17.7s | 8.9s | reference images |
| G3 | #6–#8 | 17.7–26.8s | generate 10s, trim to 9.1s | reference images |
| G4 | #9, #10 | 26.8–33.3s | 6.5s | reference images |
| G5 | #11, #12 | 33.3–42.8s | generate 10s, trim to 9.5s | reference images |
| G6 | #13 | 42.8–52.0s | generate 10s, trim to 9.2s | reference images |
| G7 | #14, #15 | 52.0–57.9s | 5.9s | reference images |
| G8 | #16–#18 | 57.9–61.2s | generate 4s, trim to 3.3s | reference images |

**Why it is split this way**

- Grouping: consecutive shots share a call where they fit, ≤10s per call, ≤4 shots; a long stretch is cut at a scene change first
- Inputs: the model also takes reference video, but key frames are used here: one key frame per shot fixes composition and look, swapped-in things get their own images
- Audio: the model can generate action sound effects and ambience along with the picture; voice-over is better done as separate TTS and mixed in, so copy and timing stay editable
- Packaging: the text label, counter, subtitle, styled text on the generated shots is post-production packaging: keep it out of the prompts (erased from source references) and lay it back on from the packaging timeline after generation

**Frames to make first (18)**

When swapping people or products, or switching to shot-by-shot image-to-video, prepare each shot's first frame as below:

| Shot | Role | How | Reference images | Save as |
|---|---|---|---|---|
| #1 | first frame | text-to-image (also serves as character anchor image) | `shots/shot_001_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot001.png` |
| #2 | first frame | text-to-image (also serves as character anchor image) | `shots/shot_002_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot002.png` |
| #3 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks New Guy look and outfit); `shots/shot_003_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot003.png` |
| #4 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks New Guy look and outfit); `shots/shot_004_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot004.png` |
| #5 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks New Guy look and outfit); `shots/shot_005_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot005.png` |
| #6 | first frame | text-to-image (also serves as character anchor image) | `shots/shot_006_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot006.png` |
| #7 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_007_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot007.png` |
| #8 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_008_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot008.png` |
| #9 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #2 (locks Flight director look and outfit); `shots/shot_009_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot009.png` |
| #10 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_010_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot010.png` |
| #11 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks New Guy look and outfit); `shots/shot_011_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot011.png` |
| #12 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_012_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot012.png` |
| #13 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_013_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot013.png` |
| #14 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks New Guy look and outfit); `shots/shot_014_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot014.png` |
| #15 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_015_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot015.png` |
| #16 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #6 (locks Navigator look and outfit); `shots/shot_016_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot016.png` |
| #17 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_017_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot017.png` |
| #18 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_018_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot018.png` |

- **#1 first frame (text-to-image (also serves as character anchor image))**
  - Image prompt: Vertical 9:16. medium close-up, subject in the left of the frame, camera push-in. New Guy, a white-headed ink stickman in a yellow jumpsuit, stands hand-on-hip beside a toilet in a checkerboard-floored spaceship bathroom with Earth in the porthole; toilet paper flutters; fast pull-back at 1.1s
- **#2 first frame (text-to-image (also serves as character anchor image))**
  - Image prompt: Vertical 9:16. medium close-up, subject centred in frame, camera push-in. Ship exterior over Earth: close hull pull-back to wide, ship banks and fires thruster; then the view becomes a monitor in mission control and the camera pulls out of it; mission-control crew walk in; map screen swaps to FLUSH WINDOW 3-2-1 GO then NO GO
- **#3 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium shot, subject in the left of the frame, camera push-in. Poster-screen NO FLUSHING TONIGHT pulls back to three crew on a bench; New Guy (center) rolls eyes, then laughs dismissively; hard shadows on floor
- **#4 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject centred in frame, camera pull-out. Dissolve to dark sleeping cabin; New Guy rises from a green sleeping bag, floats to the back and into the toilet room
- **#5 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject in the upper middle of the frame, camera push-in. Medium close-up of New Guy by the toilet, sweat drop, smirk; toilet glows blue; tilt-up dissolve
- **#6 first frame (text-to-image (also serves as character anchor image))**
  - Image prompt: Vertical 9:16. medium close-up, subject in the left of the frame, camera pull-out. Navigator in purple suit at cockpit, eyes go wide as stars appear around the glass canopy; camera pulls back to WS of the canopy filled with glittering particles
- **#7 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. medium close-up, subject centred in frame, camera push-in. Taped star chart with circled position on black; constellation lines and glow drift in a slow pull and roll
- **#8 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. medium close-up, subject in the lower middle of the frame, camera push-in. Close-up comm console COMM INCOMING lights, red warning, orbiting camera
- **#9 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #2's anchor image: Vertical 9:16. medium shot, subject in the lower left of the frame, camera push-in. Flight director shouts: You're drifting off course, who flushed; OFF COURSE red board behind
- **#10 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. medium close-up, subject centred in frame, camera pull-out. Porthole with New Guy then tracking along LODESTAR hull, then wide of ship with ice-particle trail drifting away from Earth
- **#11 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium shot, subject in the lower middle of the frame, camera push-in. Toilet room, New Guy and officer talking; camera dives down the waste pipe through the hose into a vent opening
- **#12 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. medium close-up, subject centred in frame, camera pan / track. Particle burst from vent nozzle, then tracking along the hull as the flush button fires and the ship kicks sideways, faces in portholes
- **#13 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. medium close-up, subject centred in frame, camera push-in. Ship as tiny rocket, then nozzle close-up; spray forms a water sphere that boils then freezes into a snowflake crystal; millions of crystals glitter in sunlight
- **#14 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject centred in frame, camera push-in. Low angle, crew of three in glass cockpit looking out at ice glitter; New Guy wide-eyed then deadpan
- **#15 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. medium close-up, subject in the lower middle of the frame, camera push-in. A phone with a maps UI held by black stick arms shows No GPS Signal against a starfield; arms pull away
- **#16 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #6's anchor image: Vertical 9:16. medium close-up, subject in the lower middle of the frame, camera push-in. Navigator in seat points a telescope up, smug
- **#17 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. close-up, subject centred in frame. Telescope reticle: two bright stars and Earth lock with LOCK label
- **#18 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. medium close-up, subject in the lower middle of the frame. Final: ship with blue engine plume flying away toward two stars and Earth, static camera

**G1 · shots #1, #2 · 8.8s**

- reference images: source frames of shots #1, #2 (subtitles erased)
- Acting #1: smug (medium) · smirk to eyes-closed grin to open laugh (expression in the first frame, see “Acting and emotion”)
- Acting #2: stern (medium) · flat mouth, brow low, mouth open on words (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; night / low-light ambient, no dedicated fill, hard light, cool tones, background clearly blurred.
[Shot 1] New Guy, a white-headed ink stickman in a yellow jumpsuit, stands hand-on-hip beside a toilet in a checkerboard-floored spaceship bathroom with Earth in the porthole; toilet paper flutters; fast pull-back at 1.1s.Acting (moderate, not exaggerated): smirk to eyes-closed grin to open laugh; hand on hip (composition: <Picture 1>)
[Shot 2] At 00:01.167, the camera cuts to: Ship exterior over Earth: close hull pull-back to wide, ship banks and fires thruster; then the view becomes a monitor in mission control and the camera pulls out of it; mission-control crew walk in; map screen swaps to FLUSH WINDOW 3-2-1 GO then NO GO.Acting (moderate, not exaggerated): flat mouth, brow low, mouth open on words; walks in, hand to headset (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G2 · shots #3–#5 · 8.9s**

- reference images: source frames of shots #3, #4, #5 (subtitles erased)
- Acting #3: dismissive (medium) · eyes roll, wide grin, mouth open laughing (expression in the first frame, see “Acting and emotion”)
- Acting #4: sneaky (light) · half-lidded, sweat drop (expression in the first frame, see “Acting and emotion”)
- Acting #5: smug (medium) · smirk, eyes narrowed (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; night / low-light ambient, no dedicated fill, hard light, cool tones, background clearly blurred.
[Shot 1] Poster-screen NO FLUSHING TONIGHT pulls back to three crew on a bench; New Guy (center) rolls eyes, then laughs dismissively; hard shadows on floor.Acting (moderate, not exaggerated): eyes roll, wide grin, mouth open laughing; legs swing, holds clipboard (composition: <Picture 1>)
[Shot 2] At 00:05.067, the camera cuts to: Dissolve to dark sleeping cabin; New Guy rises from a green sleeping bag, floats to the back and into the toilet room.Acting (very subtle, barely visible): half-lidded, sweat drop; floats upward, drifts (composition: <Picture 2>)
[Shot 3] At 00:07.767, the camera cuts to: Medium close-up of New Guy by the toilet, sweat drop, smirk; toilet glows blue; tilt-up dissolve.Acting (moderate, not exaggerated): smirk, eyes narrowed; raises hand (composition: <Picture 3>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G3 · shots #6–#8 · 9.1s**

- reference images: source frames of shots #6, #7, #8 (subtitles erased)
- Acting #6: shocked (strong) · eyes wide, mouth O (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; night / low-light ambient, no dedicated fill, hard light, cool tones, background clearly blurred.
[Shot 1] Navigator in purple suit at cockpit, eyes go wide as stars appear around the glass canopy; camera pulls back to WS of the canopy filled with glittering particles.Acting (openly expressed, features stay natural): eyes wide, mouth O; arms drop, floats (composition: <Picture 1>)
[Shot 2] At 00:06.000, the camera cuts to: Taped star chart with circled position on black; constellation lines and glow drift in a slow pull and roll. (composition: <Picture 2>)
[Shot 3] At 00:08.067, the camera cuts to: Close-up comm console COMM INCOMING lights, red warning, orbiting camera. (composition: <Picture 3>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G4 · shots #9, #10 · 6.5s**

- reference images: source frames of shots #9, #10 (subtitles erased)
- Acting #9: angry (strong) · teeth bared, mouth wide, brow down (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; night / low-light ambient, no dedicated fill, hard light, cool tones, background clearly blurred.
[Shot 1] Flight director shouts: You're drifting off course, who flushed; OFF COURSE red board behind.Acting (openly expressed, features stay natural): teeth bared, mouth wide, brow down; arm up, fist, shouting (composition: <Picture 1>)
[Shot 2] At 00:02.133, the camera cuts to: Porthole with New Guy then tracking along LODESTAR hull, then wide of ship with ice-particle trail drifting away from Earth. (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G5 · shots #11, #12 · 9.5s**

- reference images: source frames of shots #11, #12 (subtitles erased)
- Acting #11: cheeky (medium) · smile, eyebrows up (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; night / low-light ambient, no dedicated fill, hard light, cool tones, background clearly blurred.
[Shot 1] Toilet room, New Guy and officer talking; camera dives down the waste pipe through the hose into a vent opening.Acting (moderate, not exaggerated): smile, eyebrows up; shrug, hand gestures (composition: <Picture 1>)
[Shot 2] At 00:06.800, the camera cuts to: Particle burst from vent nozzle, then tracking along the hull as the flush button fires and the ship kicks sideways, faces in portholes. (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G6 · shots #13 · 9.2s**

- reference images: source frames of shots #13 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; night / low-light ambient, no dedicated fill, hard light, cool tones, background clearly blurred.
[Shot 1] Ship as tiny rocket, then nozzle close-up; spray forms a water sphere that boils then freezes into a snowflake crystal; millions of crystals glitter in sunlight. (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G7 · shots #14, #15 · 5.9s**

- reference images: source frames of shots #14, #15 (subtitles erased)
- Acting #14: baffled (medium) · wide eyes, flat mouth, eyes narrow (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; night / low-light ambient, no dedicated fill, hard light, cool tones, background clearly blurred.
[Shot 1] Low angle, crew of three in glass cockpit looking out at ice glitter; New Guy wide-eyed then deadpan.Acting (moderate, not exaggerated): wide eyes, flat mouth, eyes narrow; head tilt (composition: <Picture 1>)
[Shot 2] At 00:03.700, the camera cuts to: A phone with a maps UI held by black stick arms shows No GPS Signal against a starfield; arms pull away. (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G8 · shots #16–#18 · 3.3s**

- reference images: source frames of shots #16, #17, #18 (subtitles erased)
- Acting #16: confident (light) · small smirk, half-lid (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; night / low-light ambient, no dedicated fill, hard light, cool tones, background clearly blurred.
[Shot 1] Navigator in seat points a telescope up, smug.Acting (very subtle, barely visible): small smirk, half-lid; arm raises (composition: <Picture 1>)
[Shot 2] At 00:01.500, the camera cuts to: Telescope reticle: two bright stars and Earth lock with LOCK label. (composition: <Picture 2>)
[Shot 3] At 00:02.233, the camera cuts to: Final: ship with blue engine plume flying away toward two stars and Earth, static camera. (composition: <Picture 3>)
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

### Real material in the picture (the original files are needed)

1 shots, 2.17s (4%) contain real material (screen recordings, screenshots, photos, embedded video); a model cannot stand in for them:

- **UI screenshot** (part of the frame x33% y50% w34% h18%): shots #15, 2.2s in all

### Acting and emotion

In a prompt, describe the visible expression and movement rather than words like “happy” or “sad”, and keep it smaller rather than bigger (strong emotion words tend to give mask faces and forced smiles); get the expression right in the first frame; for shots with lines, make the voice with its delivery first and let the picture act to it. For generated shots the Face and Movement below are already in the generation-unit prompts.

| Shot | Who | Emotion (strength) | Face | Movement / change | Delivery | How to get it |
|---|---|---|---|---|---|---|
| #1 | New Guy | smug (medium) | smirk to eyes-closed grin to open laugh | hand on hip | — | expression in the first frame |
| #2 | Flight director | stern (medium) | flat mouth, brow low, mouth open on words | walks in, hand to headset | — | expression in the first frame |
| #3 | New Guy | dismissive (medium) | eyes roll, wide grin, mouth open laughing | legs swing, holds clipboard | — | expression in the first frame |
| #4 | New Guy | sneaky (light) | half-lidded, sweat drop | floats upward, drifts | — | expression in the first frame |
| #5 | New Guy | smug (medium) | smirk, eyes narrowed | raises hand | — | expression in the first frame |
| #6 | Navigator | shocked (strong) | eyes wide, mouth O | arms drop, floats | — | expression in the first frame |
| #9 | Flight director | angry (strong) | teeth bared, mouth wide, brow down | arm up, fist, shouting | — | expression in the first frame |
| #11 | New Guy | cheeky (medium) | smile, eyebrows up | shrug, hand gestures | — | expression in the first frame |
| #14 | New Guy | baffled (medium) | wide eyes, flat mouth, eyes narrow | head tilt | — | expression in the first frame |
| #16 | Navigator | confident (light) | small smirk, half-lid | arm raises | — | expression in the first frame |

- **expression in the first frame**: Get the expression right in the first frame; the prompt only describes the motion and the change
