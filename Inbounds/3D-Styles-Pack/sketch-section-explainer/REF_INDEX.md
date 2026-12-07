# REF_INDEX: sketch-section-explainer

Measured from `source_videos/DgHMDEQR1io.mp4` (@07sketches, 1080×1920, 30 fps, 43.0 s) and the stills in `refs/`. **This file wins over the guide on any number.** Every value is marked *measured* (tool or pixel sampling) or *estimated* (by eye).

## 1. Timing (measured, rea-video survey + decompose, 2026-12-07)

| Item | Value |
|---|---|
| Shots | 6: 0.0–17.8, 17.8–18.2, 18.2–31.5, 31.5–40.0, 40.0–41.4, 41.4–43.0 s |
| Cuts per minute | 7.0 |
| Transitions | cut 17.8; wipe 18.2; fade through white 31.3–31.6 (0.3 s); editor effect 41.2–41.5 (0.3 s) |
| Text events | 23 in 0–40 s; label type-on ~0.3–0.5 s *(estimated from frames)* |
| Voice lines | 15, 0.29–42.52 s; 2.4–4.8 words/s per line, ~2.9 average |
| SFX | 15 hits: 3.2, 4.7, 9.4, 11.3, 18.1, 18.7, 19.8, 20.8, 22.6, 26.4, 31.2 (whoosh), 34.5, 35.9, 36.8, 40.0 s |
| Music | none detected |
| Loudness | −18.4 dBFS, peak −0.5 dBFS |

## 2. Palette (measured: median-cut quantization; accents from pixels with saturation > 0.45 across refs 01–12)

| Still | Main colours (share of frame) |
|---|---|
| 01 iso room | #ffffff 33%, #c1b9a6 14%, #d0d9d8 12%, #98a8b6 11%, #d1d1cc 8%, #b3b7ad 7%, #867670 6% |
| 05 detail section | #fefefe 38%, #c2d5dc 20%, #a8a595 18%, #bcbaad 18% |
| 10 linear drain iso | #fefefe 37%, #afc1ca 21%, #c3bfaf 17%, #989997 13%, #e2e5e2 8% |
| 11 exploded part | #fefefe 76%, #bcb7a2 8%, #c3cad0 7%, #515052 4%, #aaa69e 3% |
| 14 CTA card | #fefefe 66%, #d3d8d1 15%, #90a7bc 7%, #f1e08d 5%, #42373a 4% |

Accent colours: water **#6ea0ce** (33% of saturated pixels) and #6699c8; wood **#c2835e**; red **#d84739** (X marks, dimension text, shirt); shadowed red #8e4943. Green tick ~#3fae49 *(estimated; too few pixels to measure)*.

## 3. Layout (measured, pixel rows with > 2% non-white pixels)

| Still | Bands (y px at 1920 tall) |
|---|---|
| 01 iso room | content 237–1841 |
| 11 exploded part | title 237–277, handle 299–320, model 517–1319 |
| 05 detail | full-bleed model 78–1354 (the header sits on a white panel over the model) |

Side margins: labels stay ≥ 60 px from the edges in every still *(estimated)*.

## 4. Text (OCR read is poor on this font; values are estimated from frames)

- Header: title cap height ~40 px, handle ~20 px, black (#1f1b1b).
- Labels: ~34–40 px line height, all caps, black or blue text in white chips with a ~2 px black outline and ~8 px corner radius.
- Dimensions: red text, same chip.
- Font: a handwritten marker/comic all-caps face *(estimated; not identified)*.

## 5. Breakdown files

`breakdowns/DgHMDEQR1io/`: the rea-video output after Claude's visual review. Start with `VIDEO.md`, then `video/rhythm.md` and `video/packaging.md`. The tool's "real material: UI screenshot" flag on shot 1 is wrong (the header panel fooled it), and its OCR text is garbled: use section 4 above instead.
