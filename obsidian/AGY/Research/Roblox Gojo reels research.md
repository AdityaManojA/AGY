---
tags: [agy, research, anime-worlds]
up: "[[AGY]]"
---

Part of [[AGY]] > Research. Done for [[The Blindfold log]] on 2026-12-10, after the user asked to "look up other Roblox videos, do REA on that, and then make it again". Tool: [[rea-video]].

# Roblox Gojo reels research

Search: YouTube (`yt-dlp ytsearch`) for "roblox gojo animation", "roblox gojo story shorts", "gojo roblox edit blindfold"; Instagram keyword search "roblox gojo" in Chrome. Videos and REA output in `D:\Projects\AGY\research\gojo-refs\`.

## 1. "gojo's 0.2 domain roblox version | animation" (6BBWABvoHKM, 35K views, 32 s)

The closest match to what we make.

- Roblox Gojo: white spiky hair falling over the eyes, black suit, red rose; cyan eyes that actually glow (bloom) with a light streak through them.
- Dark station-like room full of Roblox noob extras.
- Cuts: white flash, speed lines, a red domain vortex, glowing-eye close-up to end.
- Music 178 BPM, about 36% of cuts on the beat; 9 SFX (whooshes on cuts, pops, clicks).

![[attachments/roblox-gojo-domain-storyboard.jpg]]
![[attachments/roblox-gojo-domain-eyes.jpg]]

## 2. "When Gojo lost his train:" (NeFXcBtFPcY, 13.8M views, 65 s)

Not Roblox: a realistic Blender comedy short (watermark "Kotte Animation"). REA called it "live action 83%" because no VLM was configured; looking at the frames, it's all 3D render.

- Anticlimax joke: Gojo misses his train, slips on a banana, ends on a "Train To Hell".
- 2 short voice parts, music bed at 146 BPM, very few SFX.

![[attachments/gojo-lost-train-storyboard.jpg]]

## Instagram, "roblox gojo"

Top results: Roblox Gojo in purple-black uniform with blindfold or round shades; word-by-word captions with one highlighted word ("Riku **truly** believes").

## What we took

- The hero must look like the character: hair, outfit, glowing six-eyes with bloom and a glint. Two squares don't read.
- Real show audio, audible the whole way.
- Meme lines that already trend: "But would you lose?" / "Nah, I'd win", "Domain expansion", 0.2 seconds.
- A dumb anticlimax ending (the dropped mochi), like the 13.8M train video.

## REA notes

- `rea-video decompose ... --vlm` with `~/.rea-video/agy.env` ran without a VLM ("no configuration found"). Pixel-only labels are unreliable for 3D; judge from the frames.
