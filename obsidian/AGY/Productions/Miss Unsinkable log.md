---
tags: [agy]
up: "[[AGY]]"
---

# Miss Unsinkable log

57.4 s, 1080x1920, slug `unsinkable`. Story: Violet Jessop survived the Olympic collision (1911), the Titanic (1912) and the Britannic (1916). See [[Miss Unsinkable script]], [[Miss Unsinkable design]]. Format from [[Reel breakdown - LitRPG HUD story]].

## Posted
- 2026-12-10 on Instagram @xo.adityaaa.studios: https://www.instagram.com/xo.adityaaa.studios/reel/DgwqOMfotNX/
- Uploaded `videos/unsinkable/final_ig_small.mp4` (8.6 MB, re-encoded because the Chrome upload tool caps files at 10 MB), crop set to Original (Instagram defaulted near-square), cover `cover.jpg` (hook frame), AI label off.
- Committed and pushed: 3502a6c on main.

## How it was made
- Voice: edge-tts en-IE-EmilyNeural at +45%, pauses capped at 0.30 s by `films/unsinkable/make_vo.py` (3.19 words/s).
- agy jobs: C1 characters (stewcap, officercap, stewbun, brush, baby, lifebelt, poses brushteeth/cradle/swim/jump, faces sick/wet), C2 `liner` set (11 zones), F film.json (29 shots).
- Audio: synth.py nautical style, 25 SFX hits; mix.sh at -14 LUFS, -1.5 dBTP.
- Render: 1722 frames in 677 s.

## Fixes along the way
- Held prop named `toothbrush` clashed with the old moustache face extra: renamed `brush`.
- Propellers were behind the stern hull: moved to the camera side, foam shrunk.
- Riders missing on a shot's first frame: `src/main.js` now uses `updateWorldMatrix(true, true)` (stale parent zone matrix). Affects every film with ride.
- Hook frame had no Violet: camera raised and boat start moved.

## Accepted nits
- A caption chunk reads "it. 1916."; lifeboat plate says "12"; bedroom overbright.
