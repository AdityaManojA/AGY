---
tags: [agy, anime-worlds]
up: "[[AGY]]"
---

Part of [[AGY]] > Productions. First reel of the [[In This World series]]. Script: [[The Blindfold v2 script]]. Research: [[Roblox Gojo reels research]].

# The Blindfold: log

Slug `aw-blindfold`. Engine files in `D:\Projects\AGY\stickman-engine\films\aw-blindfold\`, outputs in `D:\Projects\AGY\productions\anime-worlds\`.

## v1 (rejected, 2026-12-10)

- agy wrote `scene.js` from a tightened `BRIEF.md` (exact lib.js exports, reset rules, no dark-on-dark, camera at least 4 units from characters). It loaded first try; I fixed the station hidden behind the street buildings, a Push Town gym extra standing mid-shot (`ct.gymmers.forEach(OFF)` after `T.resetTown`), cameras inside characters, close-ups too tight for portrait.
- 93 s, narrator Kenji, original "Sensei Haru" archetype, synth music bed, Delirious only on the explanation beat, Gojo domain expansion SFX clip.
- Blindfold showed the bottom of the eyes on the close-up; fixed by a taller, lower band (0.4 high at y 0.69).

![[attachments/aw-blindfold/v1-contact-sheet.jpg]]

### User feedback on v1

- "The script is bad."
- "The eyes animation is bad... what is with the blue eyes? It's just 2 squares."
- "It should look like Gojo if you're trying to do it."
- "The music did not even play." SFX were OK.
- Earlier: the synth "explanation melody" was not the right JJK audio: use the exact clip, or find the free clip on YouTube.

### Why the music didn't play

The bed was a low-passed sawtooth pad at 55 to 110 Hz under 420 Hz, at -12 dB. Phone speakers can't reproduce that, so on a phone it was silent. Delirious played for only about 7 s.

## v2 (approved script, building)

### Look

New reusable model `films/aw-blindfold/gojo.js` (`makeGojo()`):
- Blindfold mode: black band (also hides the eye area), knot and tails at the back, white hair pushed up into a spiky crown.
- Eyes mode: hair drops into a cap with short bangs and side locks; irises are textured circles (white core, cyan, deep blue rim, radial streaks, two highlights), dark lash bars, colour scaled above 1 so an `UnrealBloomPass` (threshold 1.02) makes only them glow; a horizontal lens streak for the reveal glint.
- High-collar dark navy uniform, coat skirt, zip line.
- `c.mode('fold' | 'eyes', glow, glint)`, faces `smirk`, `grin`, `flat`, `eyesSmirk`, `eyesFlat`, `eyesGrin`.
- Look test film: `films/aw-gojo-look/`.

![[attachments/aw-blindfold/gojo-look-test.jpg]]

### Audio (`make_audio.py`, v1 kept as `make_audio_v1.py`)

All Gojo lines are the real show clips from YouTube, in `audio/src/`:

| Line | File | Cut |
|---|---|---|
| "But would you lose?" | `MZHe17OT5yM.wav` | 12.42 to 13.5 s |
| "Nah, I'd win." | `KTzvPr9eutc.wav` (1.6M-view clip) | 0.5 to 2.3 s (a swear follows at 3.6 s) |
| "Domain expansion." | `MQQi5EaMzbs.wav` | 0.35 to 9.6 s, impact about 6.85 s in |
| Music: Delirious (JJK S2 OST) | `Z8A3Fo-8zY4.wav` | from 6.1 s as the bed, from 40 s after the impact |

- Music bed at -9 dB, ducked about 7 dB under speech (moving-average envelope), silent from "Nah, I'd win" to the domain impact, halved under the punchline.
- 2 SFX: a shimmer on the eye glint, a plop on the mochi.
- Duration 39.4 s. Cues: lose 15.88, nah 17.41, glint 21.10, domain 22.59, flash 29.44.
- Gotcha: `np.convolve` with a 0.25 s kernel over 1.9M samples hung the script for 5+ minutes; use a cumsum moving average.

### Scene (`scene.js`, v1 kept as `scene_v1.js`)

13 shots on the city set (dark station, blue lights) plus a domain void set (streaming starfield, expanding ring). Speed lines while the domain charges, white flash on the impact, curse crumbles into blocks on "seconds", dropped mochi at the end.

## Status

- 2026-12-10: v2 script and look approved. Audio done. Scene written, test sheet and full render next. Not posted yet; ask before posting.
