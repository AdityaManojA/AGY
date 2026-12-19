---
tags: [agy, instagram, comic-history]
up: "[[AGY]]"
updated: 2026-12-10
---

Part of [[AGY]] > Productions. 3D stickman comic-history shorts (about 48 to 57 s) on @xo.adityaaa.studios.

# Comic history shorts: posting log

## Posted (this run, 2026-12-09 to 12-10)

| Film | Slug / set | Reel | Commit |
|---|---|---|---|
| The Lighthouse (Eddystone) | `lighthouse` / `eddystone` | posted, link not recorded here | 84585d7 |
| The Great Stink | `stink` / `thames` | instagram.com/reel/DgvQ0nyICth | d8dab9d |
| The Eiffel Tower | `eiffel` / `paris` | instagram.com/reel/DgvTVo8IvYc | d8dab9d |
| A War Saved the Leaning Tower of Pisa | `pisa` / `pisa` | instagram.com/reel/Dgwa8aHoOzp | 9c7f7db |
| Citicorp: fixed in secret before a hurricane | `citicorp` / `manhattan` | instagram.com/reel/DgwcPkLIFTv | 9c7f7db |
| The worst Olympic race (1904 marathon) | `marathon-1904` / `stlouis` | instagram.com/reel/DhIgbFtov_J (also YouTube Shorts GGF0bBDu3D8, 2026-12-19) | 7f37db9 |

Also posted from another session: [[Miss Unsinkable log|Miss Unsinkable]] (instagram.com/reel/DgwqOMfotNX, commit 3502a6c).

Earlier films: Bar bet, Aeschylus, Balloon, Arch, Chaplin, Lightning (see git log).

## Who does what

- **agy** builds everything: the set (`src/sets/<name>.js`), `film.json`, and every fix pass after QA. Briefs live in `productions/<slug>/prompts/`.
- **Claude** writes the brief, QAs (middle-frame contact sheet, then full render), renders, encodes, commits and posts.
- Pisa: jobs K1 (set + film) and K2 (fixes: invisible lean, stuck guide line, unreadable dig shot, tiny tourist).
- Citicorp: jobs C1 (manhattan set), C2 (film), C3 (fixes: grinning engineer at "went cold", flat hurricane map, open-box roof, unclear stilts shot).

## Pipeline

1. Voice: `python tts.py en-US-AndrewNeural +14% <slug>`, resample to 48 kHz mono `films/<slug>/audio/vo.wav`, align to `words.json`.
2. agy builds the set and film. Validate with `validateFilm` + `buildTimeline`.
3. QA: `node tools/capture.mjs --film <slug> --frames <middles> --out out/<slug>`, sheet `tile=8x3`.
4. Audio: `tools/audio/synth.py --style nautical|march --pivot sNN`, then `tools/audio/mix.sh`.
5. Full render; check freezedetect and loudness (target -14 LUFS).
6. Encodes: IG 2-pass 1220k (under 10 MB), phone 3400k, cover jpg.
7. Post through Claude in Chrome (see [[Roblox story reels posting log]] for the click flow). Verify og:title of the newest reel.
8. Commit as Aditya Manoj, no Claude attribution, no videos (audio wavs are tracked).

## Lessons

- `Object3D.add()` returns the parent: chaining `.position` after it moves the parent. Use a `put(parent, obj)` helper. Prefer plain meshes over InstancedMesh for small counts.
- Check what another session left in `src/sets/index.js` before committing (the liner lines slipped into 9c7f7db once; fixed in 08bb3ce, then liner landed properly in 3502a6c).
- Pisa draws the lean about 2.2 times steeper than real so it reads on a phone; the on-screen numbers stay true.
- Next direction: [[Reel breakdown - Segment Zero trenches]] and [[Engine v2 upgrade]].
- Runs on the Mac too (2026-12-19): agy is at `~/.local/bin/agy` and `launch.sh` finds it. Render with `CHROME_PATH` set to Playwright's Chromium (`~/Library/Caches/ms-playwright/chromium-*/chrome-mac-arm64/...`). Browser uploads cap at 10 MB and must come from the session's folder (copy into `stickman-engine/out/`).
