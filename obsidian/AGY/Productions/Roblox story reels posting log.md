---
tags: [agy, instagram]
up: "[[AGY]]"
---

Part of [[AGY]] > Productions. Blocky story reels posted on Instagram (xo.adityaaa.studios).

# Roblox story reels: posting log

## Posted

- Stair Town
- The Red Cap, parts 1 to 3
- Flat Pete (`shadow-chores`; agy scene, fixed: missing `buildBedroom` import, `resetAll` on undefined props, dark club walls, cameras)
- Push Town (its scheduled post task `post-push-town-reel` was deleted after posting)

## Next

- The Blindfold, first of the [[In This World series]]: see [[The Blindfold log]].

## How we post (Claude in Chrome)

The built-in browser can't upload files, so uploads go through Claude in Chrome. Ask the user before every post.

1. Home, Create, Post.
2. `find` the file input, `file_upload` the IG copy (under 10 MB).
3. Crop icon, Original.
4. Next, Next.
5. Type the caption.
6. Share, then wait 40 to 70 s.

Don't press Escape: it opens "Discard post?".

## Encodes

- Master: libx264 CRF 18, AAC 192k.
- IG copy: two-pass libx264 at 760k, AAC 96k, faststart, under 10 MB.
- Contact sheet: `fps=1/3,scale=270:480,tile=8x4`.
