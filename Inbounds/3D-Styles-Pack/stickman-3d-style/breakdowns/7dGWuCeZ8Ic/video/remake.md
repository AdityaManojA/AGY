---
videomd: 1
part: remake
tokens: 6086
---

## Remake plan

### Step by step

This is a 3D / animation. Do the steps in this order; the detail for each is in the matching subsection below.

1. **Write the content**: write yours in the same 8 steps as the original (narrative line under “Content and structure”)
2. **Collect material**: the real material in the picture (UI screenshot) needs the original files, listed under “What to prepare”; one reference image per recurring character to lock appearance across shots: Hero prisoner, Guards
3. **Generate**: 8 calls (55 s), several shots each. Each shot gets one source frame for composition (subtitles erased, in `remake/refs/`), the swapped-in people, animals and products get reference images, and the prompt lists the shots in order
4. **Adapt the prompts to your model**: each unit's draft is already laid out in MiniMax H3 / H3 Max's shot, tag and audio format; refine it against the model's prompt guide before generating, or have the agent rewrite it against the guide
5. **Voice**: where the original voice comes from is to confirm; record it yourself or use TTS; 11 lines with their pace in the script table under “Sound”; delivery per “Acting and emotion”
6. **Edit**: follow the order and lengths in the shot list; the original has 12 shots at 4.6s each; 8 transitions under “Edit”
7. **Subtitles and styled text**: import `packaging/subtitles.srt` and replace the words; timing and style under “Packaging layer”
8. **Sound effects**: 12; place similar ones from a library at the times under “Sound”
9. **Put it together and compare**: hand the shots you made to the agent; it places them on the original timeline, keeps the original where yours are missing, and renders a side-by-side comparison with the original

**12 3D render shots → 8 generation units, 8 MiniMax H3 / H3 Max calls**

### Generation units

- **How it is generated**: multi-shot from key frames

| Part | Shots | Time | Length | Prepare |
|---|---|---|---|---|
| G1 | #1, #2 | 0.0–4.1s | generate 5s, trim to 4.1s | reference images |
| G2 | #3, #4 | 4.1–11.1s | generate 8s, trim to 7.0s | reference images |
| G3 | #5, #6 | 11.1–18.0s | 6.9s | reference images |
| G4 | #7 | 18.0–30.6s | 12.6s | reference images |
| G5 | #8 | 30.6–32.5s | generate 4s, trim to 1.9s | reference images |
| G6 | #9 | 32.5–43.7s | generate 12s, trim to 11.2s | reference images |
| G7 | #10, #11 | 43.7–49.2s | 5.6s | reference images |
| G8 | #12 | 49.2–55.3s | generate 7s, trim to 6.1s | reference images |

**Why it is split this way**

- Grouping: consecutive shots share a call where they fit, ≤10s per call, ≤4 shots; a long stretch is cut at a scene change first
- Inputs: the model also takes reference video, but key frames are used here: one key frame per shot fixes composition and look, swapped-in things get their own images
- Audio: the model can generate action sound effects and ambience along with the picture; the generated stretches have spoken lines: write them into the prompt in the model's format so the model speaks them with the picture, or record them separately and lip-sync afterwards; voice in the live-action stretches is recorded as before
- Packaging: the subtitle, text label, counter on the generated shots is post-production packaging: keep it out of the prompts (erased from source references) and lay it back on from the packaging timeline after generation

**Frames to make first (12)**

When swapping people or products, or switching to shot-by-shot image-to-video, prepare each shot's first frame as below:

| Shot | Role | How | Reference images | Save as |
|---|---|---|---|---|
| #1 | first frame | text-to-image (also serves as character anchor image) | `shots/shot_001_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot001.png` |
| #2 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_002_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot002.png` |
| #3 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_003_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot003.png` |
| #4 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_004_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot004.png` |
| #5 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_005_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot005.png` |
| #6 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_006_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot006.png` |
| #7 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_007_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot007.png` |
| #8 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #6 (locks Guards look and outfit); `shots/shot_008_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot008.png` |
| #9 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_009_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot009.png` |
| #10 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_010_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot010.png` |
| #11 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_011_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot011.png` |
| #12 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_012_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot012.png` |

- **#1 first frame (text-to-image (also serves as character anchor image))**
  - Image prompt: Vertical 9:16. medium shot, subject centred in frame, camera push-in. Camera pushes in and drifts right as the hero strikes the floor, a hole bursts open with debris, the hero springs up and swells toward the lens, then the shot dissolves out
- **#2 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. extra wide, level, slightly high, centered diagram, vertical shaft at right third, vertical format, camera push-in. Static diorama with a faint push-in; the tiny hero scurries along the tunnel
- **#3 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium to extra wide, low angle then high angle, vault wheel centered, hero bottom center, vertical format, camera pull-out. Camera rises and pulls back from the vault door while the hero lifts the lid, continuing up and out through the building to an aerial town cutaway
- **#4 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium wide, low angle, hero lower center, vault door fills upper two thirds, camera push-in. Camera slowly pulls back and lowers, the hero shrinks in frame while the vault door stays dominant
- **#5 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. extra wide, high angle, street in perspective, strata bottom third, camera push-in. Slow pull back and pan across the street cutaway
- **#6 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. wide to medium close-up, level then low angle, table centered; hero left, guards in depth right, camera push-in. Camera slowly cranes up and tilts from the table, then dissolves into a low-angle push on the sweating hero in the corridor
- **#7 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. wide to medium close-up, low angle, subject upper-left to center, light shaft right, camera push-in. Camera pushes in on the cellmate with a slow roll, then dissolves to a seated hero; later a glowing floor hole with the camera dropping toward it
- **#8 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #6's anchor image: Vertical 9:16. medium close-up, subject centred in frame, camera push-in. Static front shot, then the doors open and the camera pushes in
- **#9 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. wide to medium close-up, level to slightly low, bars frame the subject; guard center, camera push-in. Camera dollies forward through the bars, tilts down as a mattress is thrown, then pushes into the guard's face; ends with a bars-wipe to the corridor
- **#10 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject centred in frame, camera pull-out. Camera starts low on the shovel and tilts up to the hero, then dissolves to a slow lateral push following the guard
- **#11 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. extra wide, level, street strip top, strata middle, tube bottom, camera pan / track. Near-static diorama, tiny hero crawls forward
- **#12 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject centred in frame, camera push-in. Camera trucks right along a conveyor past an X-ray machine, dissolves to a sunny sidewalk with a slow drift, hero enters and raises arms

**G1 · shots #1, #2 · 4.1s**

- reference images: source frames of shots #1, #2 (subtitles erased)
- Acting #1 (key): determined (medium) · teeth gritted, then wide round eyes, then eyes closed with a smirk, then half-lidded smirk (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Camera pushes in and drifts right as the hero strikes the floor, a hole bursts open with debris, the hero springs up and swells toward the lens, then the shot dissolves out.Acting (moderate, not exaggerated): gritted teeth, shovel overhead; at 0.8s eyes wide and mouth open; from 1.1s a smirk; at 2.0s eyes closed with an enlarged head floating toward camera (composition: <Picture 1>)
[Shot 2] At 00:02.500, the camera cuts to: Static diorama with a faint push-in; the tiny hero scurries along the tunnel. (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G2 · shots #3, #4 · 7.0s**

- reference images: source frames of shots #3, #4 (subtitles erased)
- Acting #3: delighted (medium) · eyes closed, then wide eyes and big open grin (expression in the first frame, see “Acting and emotion”)
- Acting #4: gleeful (medium) · wide eyes and big open mouth, then eyes covered by headband, then neutral dot eyes (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Camera rises and pulls back from the vault door while the hero lifts the lid, continuing up and out through the building to an aerial town cutaway.Acting (moderate, not exaggerated): eyes closed then wide, grin opens as he lifts the lid overhead (composition: <Picture 1>)
[Shot 2] At 00:03.500, the camera cuts to: Camera slowly pulls back and lowers, the hero shrinks in frame while the vault door stays dominant.Acting (moderate, not exaggerated): grinning with cash, eyes bugged at 0.8s, then calm and small beside the sack (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G3 · shots #5, #6 · 6.9s**

- reference images: source frames of shots #5, #6 (subtitles erased)
- Acting #6: nervous (medium) · teeth gritted behind sunglasses, sweat drop, wide grin turning to strained smile (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Slow pull back and pan across the street cutaway. (composition: <Picture 1>)
[Shot 2] At 00:01.333, the camera cuts to: Camera slowly cranes up and tilts from the table, then dissolves into a low-angle push on the sweating hero in the corridor.Acting (moderate, not exaggerated): gritted teeth behind shades, a sweat drop appears at 3.8s, then a strained smile (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G4 · shots #7 · 12.6s**

- reference images: source frames of shots #7 (subtitles erased)
- Acting #7 (key): smug (medium) · half-lidded eyes, smirk, mouth shapes changing every 2-3 frames (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Camera pushes in on the cellmate with a slow roll, then dissolves to a seated hero; later a glowing floor hole with the camera dropping toward it.Acting (moderate, not exaggerated): cellmate half-lidded smirk sipping noodles; hero smug then eyes closed smiling as he tucks cash (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G5 · shots #8 · 1.9s**

- reference images: source frames of shots #8 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Static front shot, then the doors open and the camera pushes in. (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G6 · shots #9 · 11.2s**

- reference images: source frames of shots #9 (subtitles erased)
- Acting #9 (key): smug (medium) · sunglasses with a wink, mustache mouth shapes, hero half-lidded smirk (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Camera dollies forward through the bars, tilts down as a mattress is thrown, then pushes into the guard's face; ends with a bars-wipe to the corridor.Acting (moderate, not exaggerated): guard mouth shapes while speaking, a wink at 9.4s, hero half-lidded smirk to camera (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G7 · shots #10, #11 · 5.6s**

- reference images: source frames of shots #10, #11 (subtitles erased)
- Acting #10: sly (medium) · half-lidded smirk then wide grin (expression in the first frame, see “Acting and emotion”)
- Acting #11: busy (light) · small dot eyes, mouth closed (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Camera starts low on the shovel and tilts up to the hero, then dissolves to a slow lateral push following the guard.Acting (moderate, not exaggerated): hero half-lidded smirk, guard blank face walking with clipboard (composition: <Picture 1>)
[Shot 2] At 00:03.700, the camera cuts to: Near-static diorama, tiny hero crawls forward.Acting (very subtle, barely visible): crawls through the glass tube, face blank (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

**G8 · shots #12 · 6.1s**

- reference images: source frames of shots #12 (subtitles erased)
- Acting #12 (key): joyful (strong) · wide open grin with teeth, eyes wide (first frame + performance transfer, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Camera trucks right along a conveyor past an X-ray machine, dissolves to a sunny sidewalk with a slow drift, hero enters and raises arms.Acting (openly expressed, features stay natural): walks in grinning then raises both arms with cash and a wide grin (composition: <Picture 1>)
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

1 shots, 6.07s (11%) contain real material (screen recordings, screenshots, photos, embedded video); a model cannot stand in for them:

- **UI screenshot** (part of the frame x0% y29% w100% h71%): shots #12, 6.1s in all

### Acting and emotion

In a prompt, describe the visible expression and movement rather than words like “happy” or “sad”, and keep it smaller rather than bigger (strong emotion words tend to give mask faces and forced smiles); get the expression right in the first frame; for shots with lines, make the voice with its delivery first and let the picture act to it. For generated shots the Face and Movement below are already in the generation-unit prompts.

| Shot | Who | Emotion (strength) | Face | Movement / change | Delivery | How to get it |
|---|---|---|---|---|---|---|
| #1 | Hero (digger) | determined (medium) ★key | teeth gritted, then wide round eyes, then eyes closed with a smirk, then half-lidded smirk | shovel swing overhead, lean in, lifts off the floor and stretches toward camera; 0.0s teeth gritted, shovel raised; 0.8s eyes wide, open mouth as the floor breaks; 1.1s smug smirk, eyebrow up; 2.0s eyes closed, serene, head enlarged as he floats toward the lens | — | expression in the first frame |
| #3 | Hero | delighted (medium) | eyes closed, then wide eyes and big open grin | pops up from the hole holding the gold lid overhead; 0.5s eyes closed, small mouth; 1.0s wide eyes, teeth showing; 1.4s open grin | — | expression in the first frame |
| #4 | Hero | gleeful (medium) | wide eyes and big open mouth, then eyes covered by headband, then neutral dot eyes | hops, hugs the sack, walks off with it; 0.4s grin holding cash; 0.8s eyes bugged, wide mouth; 2.5s small, neutral, standing with sack | — | expression in the first frame |
| #6 | Hero (sunglasses) | nervous (medium) | teeth gritted behind sunglasses, sweat drop, wide grin turning to strained smile | hand behind head, lean back, shifts weight; 2.4s sunglasses, teeth gritted; 3.8s sweat drop appears; 5.0s strained open smile | — | expression in the first frame |
| #7 | Cellmate / hero | smug (medium) ★key | half-lidded eyes, smirk, mouth shapes changing every 2-3 frames | sips cup, leans, hero hands on hips and sits; 3.4s cellmate smirk, steam rising; 9.0s hero smug, eyebrow up; 10.5s hero eyes closed smiling | — | expression in the first frame |
| #9 | Guard / hero | smug (medium) ★key | sunglasses with a wink, mustache mouth shapes, hero half-lidded smirk | guard leans, holds lunch box, hero sits still then turns to camera; 5.9s guard mouth open mid-speech; 7.7s wink under sunglasses; 8.9s hero smirk to camera | — | expression in the first frame |
| #10 | Hero / guard | sly (medium) | half-lidded smirk then wide grin | tall hero tilts in, guard walks with clipboard; 0.8s hero smirk; 2.0s guard blank, eyes aside | — | expression in the first frame |
| #11 | Hero | busy (light) | small dot eyes, mouth closed | crawls along the tube pushing dirt | — | expression in the first frame |
| #12 | Hero (freed) | joyful (strong) ★key | wide open grin with teeth, eyes wide | walks in, raises both arms with cash; 5.1s walks in, grin; 5.9s arms up, wide grin | — | first frame + performance transfer |

- **expression in the first frame**: Get the expression right in the first frame; the prompt only describes the motion and the change
- **first frame + performance transfer**: The emotion is the point of the shot: get the expression right in the first frame; if that is not enough, act it once on camera and transfer the performance to the character (Runway Act-Two, Kling Motion Control, Wan Animate)
