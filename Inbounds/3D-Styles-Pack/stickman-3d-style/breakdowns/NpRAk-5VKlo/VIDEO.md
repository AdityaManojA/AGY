---
videomd: 1
name: nprak-5vklo
description: 'Space-toilet story: a skeptical astronaut flushes against orders and the ice spray kicks the ship off course. Made with (inferred): 3D render 100%'
source:
  file: NpRAk-5VKlo.mp4
  sha256: fe920487412c835ed7c84441db64bae22dee2213ded600060bf6a2c1a57bb75b
  duration: 61.199
  size: 1080x1920
  fps: 30.0
  aspect: '9:16'
shots: 18
tracks:
  transcript: video/transcript.vtt
lang: en
made_mix:
  cg_3d: 1.0
confidence: 0.812
readers:
- tools
- agent
open_questions: 3
generator:
  name: rea-video
  version: 0.1.0
---

# NpRAk-5VKlo.mp4

**Verdict** (inferred): Mixed production: 3D render 100%; overlays: styled text, text labels, static graphics, subtitles, title (composited in code / an editor); real material used: UI screenshot (2.2s); audio: voice + 34 sound effects; packaging: 5 subtitle lines, styled text ×11, text labels ×232, 27 sound effects land on text / sticker pops
**What it says**: Space-toilet story: a skeptical astronaut flushes against orders and the ice spray kicks the ship off course.
**Narrative**: #01 grab attention → #02 set the scene → #03 turn → #04 add information → #05 deliver the conclusion → #06 turn → #07-08 add information → #09 turn → #10-12 add information → #13 show evidence → #14 deliver the conclusion → #15 add information → #16-18 deliver the conclusion
**Made with** (inferred, by duration): 3D render 100%
**Remake**: 18 3D render shots → 8 generation units, 8 MiniMax H3 / H3 Max calls
**Real material to collect**: 1 shots (4% of the duration), list in `video/remake.md`

## Next steps

- Remake: Capsule Cinema does the generation, assembly and checks. `rea-video remake <this dir>` hands over to it, does what can be done automatically and keeps the original elsewhere; `remake/status.md` says per shot what is left. Add incoming clips to `remake/mine.json` and run it again
- AI shots: prompts are in the generation units of `video/remake.md`; for automatic generation use Capsule Cinema: `scripts/remake_reference.py prepare <this dir>`, then `run <jobs.json> --dry-run` (paid: ask the user first)

## Open questions

- Shot #3 (8.8–13.9s): 3D render at only 54% confidence, runner-up screen recording / screenshot
- Shot #15 (55.7–57.9s): 3D render at only 58% confidence, runner-up screen recording / screenshot
- No AI listened to the soundtrack (the review covered the picture only): real voice versus TTS is inferred from the waveform; the effects were found on the separ…

## Map

Read this page first; for detail, open only the file you need. Each line is `path | ~tokens | what is in it · when to read it`; paths are relative to this directory.

```videomd-map
video/timeline.md | 1753 | Timeline: one line per shot · what a stretch says, which shots need review, how a shot was made
video/content.md | 877 | Content and structure · what it says, the narrative line, structure, the script
video/cast.md | 264 | Cast, scenes and props · reference images for characters, first-frame prompts
video/sound.md | 716 | Sound · voice, music, sound effects, beats and sources
video/rhythm.md | 879 | Rhythm and key frames · when cuts and transitions happen, shot lengths, the change curve, key frames of each shot
video/packaging.md | 4280 | Packaging · subtitles, styled text, stickers, picture-in-picture: timing and style
video/remake.md | 6614 | Remake plan · generation units, shoots, code builds, real material to collect, acting and emotion
video/transcript.vtt | 359 | Transcript: who says what, when · quoting speech, subtitles and voice-over
video/shots/*.md | 809 | Per-shot detail, tokens per file on average · checking one shot: what is seen, the inference and its basis, prompts, frames
breakdown.json | 164980 | Full raw data · for programs; a model rarely needs it
shots/ | - | contact sheet, first and last frame of each shot · checking by eye
storyboard.jpg | - | storyboard of the whole video · the whole video at a glance
stems/ | - | voice, music and effects stems · listening, remaking the sound
sfx/ | - | a clip of each sound effect · finding matching effects
packaging/ | - | subtitle files, packaging timeline, sticker frames · remaking subtitles and packaging
frames/ | - | picture scenes: full-size frames, the drawn layer cut out and sampled, measurements · remaking rendered pictures
audio.png | - | waveform and beat chart · seeing the rhythm
```

## How to read

- One shot per line: `#<n> start-end (s) | key value | …`. A key ending in `~` is the tools' inference; keys without it are visible on screen or measured directly.
- `story` job in the story and the point · `seen` what is on screen · `act` acting (emotion, strength, face) · `camera` camera move · `overlay` overlays · `made~` how it was made (inferred) · `material~` where the material came from (inferred) · `remake` remake route · `flag` needs a second look
- Full detail for a shot is in `video/shots/<n>.md` (e.g. `video/shots/07.md`).
- What is “seen” can be checked against the frames; what is “inferred” is the tools' and image readers' judgement, with the basis in each shot file. When they disagree, trust the frames.
