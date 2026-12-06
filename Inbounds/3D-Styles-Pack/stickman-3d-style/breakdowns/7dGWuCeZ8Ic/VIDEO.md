---
videomd: 1
name: 7dgwucez8ic
description: 'A 55 s explainer-joke told as a code-rendered style: 3D painted sets with 2D ink stickmen, one or two word captions, a camera that never stops; the hook is a tunnel that leads into a bank vault and th Made with (inferred): 3D render 100%'
source:
  file: 7dGWuCeZ8Ic.mp4
  sha256: a52bfdc0d30f3ba22e8fa00fad2c9683914a6cbb4e676ff223043152cc3a5450
  duration: 55.299
  size: 1080x1920
  fps: 30.001
  aspect: '9:16'
shots: 12
tracks:
  transcript: video/transcript.vtt
lang: en
made_mix:
  cg_3d: 1.0
confidence: 0.742
readers:
- tools
- agent
open_questions: 2
generator:
  name: rea-video
  version: 0.1.0
---

# 7dGWuCeZ8Ic.mp4

**Verdict** (inferred): Mixed production: 3D render 100%; overlays: text labels, subtitles, title (composited in code / an editor); real material used: UI screenshot (6.1s); audio: voice + 12 sound effects; packaging: 45 subtitle lines, text labels ×151, 11 sound effects land on text / sticker pops
**What it says**: A 55 s explainer-joke told as a code-rendered style: 3D painted sets with 2D ink stickmen, one or two word captions, a camera that never stops; the hook is a tunnel that leads into a bank vault and th
**Narrative**: #01 grab attention → #02-03 set the scene → #04 turn → #05-07 add information → #08 set the mood → #09 show evidence → #10 turn → #11-12 deliver the conclusion
**Made with** (inferred, by duration): 3D render 100%
**Remake**: 12 3D render shots → 8 generation units, 8 MiniMax H3 / H3 Max calls
**Real material to collect**: 1 shots (11% of the duration), list in `video/remake.md`

## Next steps

- Remake: Capsule Cinema does the generation, assembly and checks. `rea-video remake <this dir>` hands over to it, does what can be done automatically and keeps the original elsewhere; `remake/status.md` says per shot what is left. Add incoming clips to `remake/mine.json` and run it again
- AI shots: prompts are in the generation units of `video/remake.md`; for automatic generation use Capsule Cinema: `scripts/remake_reference.py prepare <this dir>`, then `run <jobs.json> --dry-run` (paid: ask the user first)

## Open questions

- No AI listened to the soundtrack (the review covered the picture only): real voice versus TTS is inferred from the waveform; the effects were found on the separ…
- voice source to confirm: most likely TTS voice-over (43%); how to check is under “Sound”

## Map

Read this page first; for detail, open only the file you need. Each line is `path | ~tokens | what is in it · when to read it`; paths are relative to this directory.

```videomd-map
video/timeline.md | 1299 | Timeline: one line per shot · what a stretch says, which shots need review, how a shot was made
video/content.md | 931 | Content and structure · what it says, the narrative line, structure, the script
video/cast.md | 497 | Cast, scenes and props · reference images for characters, first-frame prompts
video/sound.md | 486 | Sound · voice, music, sound effects, beats and sources
video/rhythm.md | 671 | Rhythm and key frames · when cuts and transitions happen, shot lengths, the change curve, key frames of each shot
video/packaging.md | 3939 | Packaging · subtitles, styled text, stickers, picture-in-picture: timing and style
video/remake.md | 6098 | Remake plan · generation units, shoots, code builds, real material to collect, acting and emotion
video/transcript.vtt | 358 | Transcript: who says what, when · quoting speech, subtitles and voice-over
video/shots/*.md | 1003 | Per-shot detail, tokens per file on average · checking one shot: what is seen, the inference and its basis, prompts, frames
breakdown.json | 129413 | Full raw data · for programs; a model rarely needs it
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
