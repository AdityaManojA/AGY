---
tags: [agy, research]
source: "D:\\Projects\\AGY\\Inbounds\\rea\\DgmivAHMu71\\out\\ref\\report.html"
up: "[[AGY]]"
---

# Reel breakdown - LitRPG HUD story (DgmivAHMu71)

Reference: instagram.com/reel/DgmivAHMu71. Full report: `D:\Projects\AGY\Inbounds\rea\DgmivAHMu71\out\ref\report.html`. Remade twice in our pipeline: [[Miss Unsinkable script]] and [[The Girl Who Fell script]] (earlier: `lightning`, Roy Sullivan).

![[DgmivAHMu71-storyboard.jpg]]

---
videomd: 1
name: ref
description: 'Animated LitRPG short: a level-1 scrap sorter in a quarantine slum finds that cursed dungeon gear works in reverse for him, kills a Rot Hound with a life-draining dagger, then spots an Instant Death r Made with (inferred): still image + pan/zoom 41%, 2D animation 30% (to confirm), AI-generated video 24%, 3D render 5%'
source:
  file: ref.mp4
  sha256: 89b48374ee8686824f9cf60cc99c7e8eabd17ed1b68555b51c1bb97747271521
  duration: 210.0
  size: 1920x1080
  fps: 30.0
  aspect: '16:9'
shots: 41
tracks:
  transcript: video/transcript.vtt
lang: en
made_mix:
  still_motion: 0.4095
  anim_2d: 0.3014
  ai_video: 0.2424
  cg_3d: 0.0467
confidence: 0.629
readers:
- tools
- agent
open_questions: 33
generator:
  name: rea-video
  version: 0.1.0
---

# ref.mp4

**Verdict** (inferred): Mixed production: still image + pan/zoom 41% + 2D animation 30% + AI-generated video 24% + 3D render 5% (30% of the duration lacks evidence for live action vs AI, to confirm); overlays: styled text, text labels, static graphics, static sticker, subtitles, title (composited in code / an editor); real material used: UI screenshot (7.7s); audio: voice + 10 sound effects; packaging: 139 subtitle lines, styled text ×3, title ×1, text labels ×23, stickers / GIFs ×1, 4 sound effects land on text / sticker pops
**What it says**: Animated LitRPG short: a level-1 scrap sorter in a quarantine slum finds that cursed dungeon gear works in reverse for him, kills a Rot Hound with a life-draining dagger, then spots an Instant Death r
**Narrative**: #01-04 grab attention → #13-24 add information → #25-28 turn → #29-37 add information → #38-41 deliver the conclusion
**Made with** (inferred, by duration): still image + pan/zoom 41%, 2D animation 30% (to confirm), AI-generated video 24%, 3D render 5%
**Remake**: 14 2D animation shots + 9 AI video shots + 2 3D render shots → 17 generation units, 17 MiniMax H3 / H3 Max calls; still-image move / static frame 16 shots → rebuilt locally
**Real material to collect**: 2 shots (4% of the duration), list in `video/remake.md`

## Next steps

- Remake: Capsule Cinema does the generation, assembly and checks. `rea-video remake <this dir>` hands over to it, does what can be done automatically and keeps the original elsewhere; `remake/status.md` says per shot what is left. Add incoming clips to `remake/mine.json` and run it again
- AI shots: prompts are in the generation units of `video/remake.md`; for automatic generation use Capsule Cinema: `scripts/remake_reference.py prepare <this dir>`, then `run <jobs.json> --dry-run` (paid: ask the user first)

## Open questions

- Shot #1 (0.0–2.5s): Tools say 3D render, the image review says AI-generated video; on the AI / live-action axis the fusion follows the tools (eval-calibrated): …
- Shot #2 (2.5–5.6s): AI-generated video at only 48% confidence, runner-up 2D animation
- Shot #3 (5.6–7.6s): AI-generated video at only 48% confidence, runner-up 2D animation
- Shot #4 (7.6–10.0s): AI-generated video at only 49% confidence, runner-up 2D animation
- Shot #5 (10.0–17.0s): photo / image: real material or generated, to confirm
- Shot #6 (17.0–19.6s): Tools say 3D render, the image review says AI-generated video; on the AI / live-action axis the fusion follows the tools (eval-calibrated)…
- Shot #8 (22.8–27.0s): Tools say 3D render, the image review says AI-generated video; on the AI / live-action axis the fusion follows the tools (eval-calibrated)…
- Shot #9 (27.0–30.9s): photo / image: real material or generated, to confirm
- 25 more, see the `flag` lines in `video/timeline.md`

## Map

Read this page first; for detail, open only the file you need. Each line is `path | ~tokens | what is in it · when to read it`; paths are relative to this directory.

```videomd-map
video/timeline.md | 2716 | Timeline: one line per shot · what a stretch says, which shots need review, how a shot was made
video/content.md | 2515 | Content and structure · what it says, the narrative line, structure, the script
video/cast.md | 231 | Cast, scenes and props · reference images for characters, first-frame prompts
video/sound.md | 347 | Sound · voice, music, sound effects, beats and sources
video/rhythm.md | 2269 | Rhythm and key frames · when cuts and transitions happen, shot lengths, the change curve, key frames of each shot
video/packaging.md | 4504 | Packaging · subtitles, styled text, stickers, picture-in-picture: timing and style
video/remake.md | 6865 | Remake plan · generation units, shoots, code builds, real material to collect, acting and emotion
video/transcript.vtt | 1138 | Transcript: who says what, when · quoting speech, subtitles and voice-over
video/shots/*.md | 616 | Per-shot detail, tokens per file on average · checking one shot: what is seen, the inference and its basis, prompts, frames
breakdown.json | 189681 | Full raw data · for programs; a model rarely needs it
shots/ | - | contact sheet, first and last frame of each shot · checking by eye
storyboard.jpg | - | storyboard of the whole video · the whole video at a glance
stems/ | - | voice, music and effects stems · listening, remaking the sound
sfx/ | - | a clip of each sound effect · finding matching effects
packaging/ | - | subtitle files, packaging timeline, sticker frames · remaking subtitles and packaging
audio.png | - | waveform and beat chart · seeing the rhythm
```

## How to read

- One shot per line: `#<n> start-end (s) | key value | …`. A key ending in `~` is the tools' inference; keys without it are visible on screen or measured directly.
- `story` job in the story and the point · `seen` what is on screen · `act` acting (emotion, strength, face) · `camera` camera move · `overlay` overlays · `made~` how it was made (inferred) · `material~` where the material came from (inferred) · `remake` remake route · `flag` needs a second look
- Full detail for a shot is in `video/shots/<n>.md` (e.g. `video/shots/07.md`).
- What is “seen” can be checked against the frames; what is “inferred” is the tools' and image readers' judgement, with the basis in each shot file. When they disagree, trust the frames.
