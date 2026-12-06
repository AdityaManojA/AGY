# FIELD NOTES: the stickman-in-3D format, cross-checked

> Companion to `ANTIGRAVITY_PROMPT.md`. That file was written from two reference shorts. These notes add a second, independent study of the channel the format comes from, compare the two against the measured frames in `REF_INDEX.md`, and say which number to build with. Read section 3 before writing a `film.json`.

**Update, same day:** the open questions in section 5 were then answered by decomposing three of the channel's videos with rea-video and reviewing them frame by frame. The results are in `STYLE_SPEC.md`, which now wins over section 3 here wherever they differ (notably: captions have no pop animation, hard cuts are rare, narration runs at 3.3 to 3.9 words per second, faces stay near-white). These notes remain the record of where each claim came from.

Collected 2026-12-06. Copy the craft, never the content: cast, sets, signs and stories are always our own.

---

## 1. Sources and how far to trust each

| Source | What it is | Trust |
|---|---|---|
| A. `ANTIGRAVITY_PROMPT.md` | This pack's build prompt, reverse-engineered from 2 shorts (space toilet, prison tunnel) | Good on construction and engine design; several numbers were eyeballed |
| B. `REF_INDEX.md` | Pixel measurements and frame-by-frame notes on the 21 stills in `refs/` | Highest for anything visible in a still. Says nothing about motion, pace or sound |
| C. Third-party style kit | `github.com/javed9265/ricksclips-style-kit` (MIT, fan project). Says it measured about 20 of the channel's top videos | Best available on motion, pacing and audio. Unverified against the channel; treat as plausible |
| D. Channel statistics | vidIQ pages for @RicksClips3000, read 2026-12-06 | Good for counts and lengths |
| E. The tutorial | Goretska AI, "How I Make ANY Style of Viral 3D Shorts with Antigravity", 2:05 to 5:40 | Describes the method, gives no numbers |

Not done: nobody in this study watched the channel's videos frame by frame. Section 5 lists what a frame-level pass would settle.

---

## 2. The channel

- Handle `@RicksClips3000`. About 226 to 229 thousand subscribers, about 150 videos, about 484 million total views (source D).
- Topics: "why" and "how" true stories from history, engineering, law and psychology. Titles are plain statements or paradoxes:
  "Why Perfect Railroads Don't Work", "The Job Nobody Wants in Japan", "Why Sailors Carried Storm Oil", "The Window That Breaks Japan's Gambling Law", "This Shape Saved Roller Coasters", "What the Grave Bell Really Meant", "The Pink Prison Cell Experiment".
- Top video about 36 million views; the tenth about 12 million; median about 4 million.
- Length: median 55 to 60 s, most between 60 and 66 s, range 39 to 66 s.
- Cadence: roughly daily in the sampled period.

Title pattern to borrow: `Why [sensible thing] [doesn't work]`, `The [ordinary object] That [did something huge]`, `What the [odd object] Really Meant`. Four to seven words, no question mark needed, no emoji.

---

## 3. Where the sources disagree, and what to build

| Topic | A: this pack's prompt | C: third-party kit | B: measured frames | Build with |
|---|---|---|---|---|
| Outline width | 7 px at medium, clamped 5 to 9 | About 6 % of head width, heavier at the bottom | About 4.5 % of head diameter: 15 px close, 9 px medium, 6 px wide | **4.5 to 5 % of head diameter**, in screen pixels, clamped 5 to 16. Slightly heavier on the lower edge |
| Outline colour | `#231a17` | "Near-black brown" | Near-black, about `#0a0204` | **`#0a0204` for outlines**, `#231a17` to `#281a1a` for limbs in lit scenes |
| Head fill | `#fbfbf9`, tinted by scene light, shading crescent | Pure white in every scene, unlit, fixed soft shade | `#f9f2e7` to `#ffffff` lit; `#dcdad8` to `#efe5f2` in dark rooms. Never pure white in the dark, never darker than light grey | **Base `#fbfaf5`. Tint toward scene ambient by at most 15 %. Never let head luminance fall below about 215/255.** Both sources are half right: the head stays readable, and it is not flat |
| Body lit by coloured practicals | Rim light and tint | Unlit | Only one frame of 21 shows it clearly (the glowing hole) | **Tint from below or from a rim only when the light is the story.** Default: no practical tint on the character |
| Outlines on the set | Hero props only | Outlines on the world too | No outlines on walls, floors or ordinary props. Ink contours only on cross-section cut faces | **Follow A and B.** Ink on cutaway faces, cracks, and hero props only |
| Hard cuts | About 70 % of transitions | Median 0 per video, max 2. A new composition about every 2.1 s arrives by camera move or a 6 to 10 frame moving dissolve | Stills cannot tell | **Open question (section 5).** Default for the demo: moving dissolves and continuous moves, hard cut only on a punch word. Record it in `film.json` so it can be flipped |
| Camera | Slow push with a 1 to 3 degree arc | Fast eased arrival in 0.3 to 0.6 s, then slow drift with 1 to 3 degrees of roll; about 26 direction reversals a minute; small shake hits | Stills show frequent low angles, mild Dutch tilts and wide lenses | **Arrive fast, then drift with roll.** This is compatible with A and more specific |
| Narration pace | 2.7 words/s, 145 to 170 words | Median 3.67 words/s, longest pause 0.44 s | n/a | **Write for 3.2 words/s**, then tighten the voice file. 3.67 needs a sped-up voice |
| Caption font | Poppins ExtraBold 800, 74 px | Lilita One | Bold geometric sans, double-storey "a", single-storey "g"; ascender about 52 px, consistent with a 70 to 75 px size. Stroke reads about 5 px in the measurement and heavier by eye | **Poppins ExtraBold 74 px.** It matches the measured glyph shapes; Lilita One has a different "a" |
| Words per caption card | One, sometimes 2 to 3 | 1 to 2 | 3 of 21 frames show a 2 to 3 word phrase | **One word; group short function words with their noun** ("the window,", "no GPS") |
| Caption position | 70 % | y 1250 to 1350 | 70.3 % median, range 69.4 to 71.8 | **70 %**, with the safe-zone note in `craft/REELS_CRAFT.md` section 4.1 |
| Character scale | Face readable on a phone | Median only about 7 % of frame width; close-ups of 20 to 45 % for reactions; about 40 % of frames have no face | Head 100 to 370 px by shot size | **Vary hard.** Small figures in rich sets most of the time, big faces for reactions |
| Set density | 25 to 60 props | "Never empty"; 3 to 6 readable signs per video | 10 to 40 props per frame; readable signs in most | **At least 12 props in any frame, 25+ in wides, and a readable sign in most sets** |
| Ending | Ink-iris stamp on the last word | Ends 0.27 s after the last word, no outro | n/a | **End within 0.3 s of the last word.** Keep the iris only if it fits in those frames |

---

## 4. What the format is doing, in an editor's words

1. **It is an explainer disguised as a heist.** Each video sets up something that sounds wrong, lets a character act on it, and then pays it off with a real mechanism. The stickmen are there to give the mechanism someone to happen to.
2. **The set does the storytelling.** Signs, screens and labels inside the world carry facts and jokes, so the narration never has to stop for them. A fact shown as a physical object (a chart taped to a wall, a feed on a monitor) is always preferred to a flat overlay.
3. **The camera is the edit.** New information arrives because the camera travels to it: through a window, down a hose, out of a hole. That is why the pieces feel like one continuous thought.
4. **Faces are punctuation.** Expressions swap instantly on key words and hold. The acting is pose-to-pose with snap, never floaty.
5. **Scale is the variety.** Macro, then wide, then a face. A cross-section or a pull-back to a huge view appears at least once and is usually the image people remember.
6. **Sound is dense and dry.** A close, quick narrator, a light curious bed about 20 dB under, and a small sound on almost every event.

---

## 5. Open questions for a frame-level pass

A shot-by-shot decomposition of two or three of the channel's shorts (with the `rea-video` or `watch` skills) would settle:

1. Hard cuts against moving dissolves: the real transition mix.
2. Real words per second and whether the voice is sped up.
3. Composition length distribution.
4. Whether characters animate between poses or swap.
5. Sound-effect density and where music swells.
6. How the first 3 seconds are built: what frame 0 shows and when the second beat lands.

Until then, section 3's "build with" column is the working spec.

---

## 6. Links

- Channel: https://www.youtube.com/@RicksClips3000/shorts
- Statistics: https://vidiq.com/youtube-stats/channel/@ricksclips3000/about/
- Third-party kit: https://github.com/javed9265/ricksclips-style-kit
- Tutorial: https://www.youtube.com/watch?v=JmR5zS42Bt8 (2:05 to 5:40)
- The tutorial's reference shorts: https://youtube.com/shorts/NpRAk-5VKlo and https://youtube.com/shorts/7dGWuCeZ8Ic
