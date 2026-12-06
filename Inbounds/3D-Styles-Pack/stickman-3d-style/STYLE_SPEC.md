# STYLE SPEC: flat ink stickmen in a painted 3D world (measured, v2)

> The single source of numbers for building this style. It supersedes `ANTIGRAVITY_PROMPT.md` wherever the two disagree, because this file was measured from three full reference videos and 21 stills, and that file was written by eye from two videos. Keep using `ANTIGRAVITY_PROMPT.md` for engine architecture, the pose and face vocabulary, set construction and the FX library.
>
> Measured 2026-12-06. Sources: `REF_INDEX.md` (21 stills), `breakdowns/` (rea-video decompositions, reviewed frame by frame), ffmpeg scene and loudness analysis of `source_videos/`. Tags: **[M]** measured, **[E]** estimated by eye from contact sheets.
>
> Copy the craft, never the content. Cast, sets, signs and stories are always our own.

---

## 1. The three reference videos

| | A: railroad short | B: space short | C: prison short |
|---|---|---|---|
| File | `source_videos/7xS87iActkU.mp4` | `NpRAk-5VKlo.mp4` | `7dGWuCeZ8Ic.mp4` |
| Views when measured | ~33 million | ~1.1 million | ~1.3 million |
| Length | 65.2 s | 61.3 s | 55.4 s |
| Compositions [E] | 43 | 27 | 28 |
| Median composition | 1.40 s | 2.2 s | 1.88 s |
| Longest composition | 4.4 s | 5.4 s | 3.6 s |
| Compositions per minute | 39.6 | 26.4 | 30.4 |
| Hard cuts [E] | 2 % (1) | 58 % (15) | 4 % (1) |
| Continuous move | 55 % | 27 % | 22 % |
| Moving dissolve | 26 % | 11 % | 67 % |
| Foreground wipe | 10 % | 4 % | 7 % |
| Whip with blur | 7 % | 0 | 0 |
| Words / words per second | 212 / 3.25 | 203 / 3.3 | 214 / 3.87 |
| Longest pause [M] | ~0.3 s | ~0.3 s | 0.26 s |
| Quoted character lines | 2 | 2 | 2 |
| Caption cards per second | 2.6 | 3.3 | 2.9 |
| One-word cards | 78 % | 86 % | 73 % |
| Music under voice [M] | 19 to 20 dB | ~19 dB | ~15 dB |
| Music swells | +8 to +14 dB at turns and the last 3 s | slight | none |
| Sound hits per 10 s | 3.4 | 5.5 | 2.2 |
| Integrated loudness [M] | -14.1 LUFS | -14.1 LUFS | -14.2 LUFS |
| True peak / loudness range [M] | -2.2 dBTP / 3.1 LU | -1.8 / 1.9 | -1.9 / 1.6 |
| Ends after last word | 0.35 s | 0 to 0.15 s | 0 to 0.1 s |

**The lesson in that table:** the video with 30 times the views has the most compositions, the fewest hard cuts, the most continuous travel, the most saturated colour, the only music swells and the biggest final image. Build toward video A.

---

## 2. Build-with numbers

### 2.1 Opening

| Rule | Value | Tag |
|---|---|---|
| Frame 0 | Hero mid-action, the stakes visible in the same frame, camera already moving | [M] all three |
| First caption | On screen at frame 0 | [M] |
| Voice onset | 0.05 to 0.07 s | [M] |
| Visual beats in the first 3 s | 3 to 5: roughly one every 0.6 to 1.0 s | [M] |
| Big spatial move | By 3.6 s (a dive, a crane, a cut to a huge wide) | [M] A |
| Face states in the first 3 s | 6 to 9 | [E] |

### 2.2 Rhythm and transitions

| Rule | Value |
|---|---|
| Compositions | 30 to 40 per minute. Median 1.4 to 2.0 s, minimum 0.4 s, none over 4.5 s, about 30 % under 1 s |
| Transition mix to aim for | Continuous move 45 %, moving dissolve 35 %, foreground wipe 10 %, whip with blur 5 %, hard cut 5 % at most |
| Moving dissolve | 8 to 9 frames (0.27 s). **Both** shots keep moving through it |
| Hard cut | One or two per film, spent on the climax or the final blast |
| Holds | Never static. About half are push-ins (15 to 20 % closer over 2.5 s); the rest pull, crane, truck or orbit. Roll up to about 10 degrees. Longest near-still 0.6 s |
| Shot sizes | MS and WS about 55 %, INS/CU/MCU about 30 %, XWS about 12 %. An XWS dive or cross-section every 20 to 30 s |
| Camera height | Low about 40 %, eye-level about 45 %, high about 15 % |
| Signature moves | Dive into a cross-section; pull out of an in-world screen; ride through a pipe or tunnel; foreground object sweeps the lens |

### 2.3 Captions

This is where the old guide was most wrong. There is **no pop animation and no colour emphasis** in any of the three videos.

| Property | Value | Tag |
|---|---|---|
| Position | Centred, vertical centre at 70.5 % of height (y ≈ 1354 px) | [M] |
| Line height | 4.1 to 4.45 % of frame height: 80 to 85 px | [M] |
| Fill / stroke | White `#FDFCFB`; near-black outline about 4 to 5 % of line height (3 to 4 px), no box, no shadow | [M] |
| Face | Heavy geometric sans (double-storey "a", single-storey "g"). Poppins ExtraBold matches | [E] |
| Words per card | One word 73 to 86 %, two words 12 to 25 %, three words 2 %. Group function words with their noun | [M] |
| Cadence | 2.6 to 3.3 cards per second; mean hold 0.30 to 0.40 s | [M] |
| Animation | Hard swap in a single frame. No scale, no fade | [M] |
| Timing | Card changes on the word onset, within 0.1 s, never late | [M]/[E] |
| Through transitions | The caption layer ignores dissolves and wipes | [M] |
| Case | As spoken, lowercase mid-sentence, punctuation kept | [M] |

### 2.4 Narration and script

| Rule | Value |
|---|---|
| Pace | 3.25 to 3.9 words per second. Write for 3.3 |
| Length | 205 to 215 words for 55 to 65 s |
| Pauses | None over 0.3 s. No silence of 0.25 s or more anywhere in the mix [M] |
| Quoted lines | Exactly 2 in each video, 4 to 8 words, delivered by a character on screen |
| Hook | A paradox stated as fact, 8 to 14 words, under 4 s |
| Pivot | Spoken, at 54 to 75 % of runtime ("You see,", or the viewer's question) |
| Button | The last line is the punchline or the answer; the film ends 0 to 0.35 s after its last word |

Beat timings as a fraction of runtime [M]:

| Beat | A | B | C | Use |
|---|---|---|---|---|
| Hook | 0 to 6 % | 0 to 7 % | 0 to 13 % | 0 to 7 % |
| Setup | to 21 % | to 13 % | to 23 % | to 20 % |
| Skeptic / conflict | to 33 % | to 22 % | to 32 % | to 32 % |
| Action | to 44 % | to 30 % | to 40 % | to 42 % |
| Consequence, escalation | to 55 % | to 54 % | to 75 % | to 55 % |
| Pivot | 55 to 59 % | 54 % | 75 % | 55 to 60 % |
| Mechanism | to 90 % | to 85 % | to 88 % | to 88 % |
| Button | last 10 % | last 9 % | last 12 % | last 10 % |

### 2.5 Characters

| Property | Value | Tag |
|---|---|---|
| Head | Near-circle, 1.0 wide by 0.92 tall, base `#fbfaf5`. Stays near-white: tint toward scene ambient by at most 15 %, luminance never under about 215/255 | [M] stills |
| Head diameter by shot | CU 340 to 370 px, MCU 270 to 300, MS 210 to 240, MWS 165 to 190, WS 100 to 130 | [E] stills |
| Outline | 4.5 to 5 % of head diameter in screen pixels, clamp 5 to 16 px, slightly heavier on the lower edge. Colour `#0a0204` | [M]/[E] |
| Limbs | Single strokes about 3 % of head diameter, colour `#231a17`, rubber-hose curves | [E] |
| Body | Bean or capsule in one flat outfit colour with a soft vertical gradient; painted details in ink | [M] |
| Outfit colours seen | Yellow `#f5d135`, orange `#f2a362`, purple `#8d5cda`, red `#bd2f2e`, grey `#919ba4`, teal, mustard | [M] |
| Face | Flat sprite on the head. Eyes are dots, rings or arcs; never pupils-in-whites except the shock ring; no nose | [M] |
| Face changes | Swapped in **one frame**, never tweened. About 3 states per second in a hero close-up; bursts up to 7 per second; holds up to 1.2 s | [M] |
| Mouth | When a character is quoted: a new mouth shape every 1 to 3 frames, following the rhythm of the voice, not true lip-sync | [M] |
| Body motion | Moved on every frame at 30 fps (no stepped animation). Limb gestures tween over 3 to 6 frames | [M] |
| Squash and stretch | On leaps and impacts: head 1.5 to 2 times for 2 to 4 frames. Light otherwise | [E] C |
| Blink cycle | None. Eyes change only as part of an expression | [M] |
| Scene light on the character | Almost none. Add a tint or rim only when the light is the story (a glowing hole, a window rim) | [M] |
| Shadow | A cast shadow in lit interiors and on decks; often none on rough ground. Give every character a soft contact shadow and a real cast shadow where the key light is hard | [E] |
| Outlines on the set | None on walls, floors or ordinary props. Ink contours only on cross-section cut faces and floor cracks | [M] |
| Signature gag | An expression driven to an extreme on one word: a face filling with colour over 7 frames, then steam puffs | [M] A |

### 2.6 Sets, colour and light

| Property | Value | Tag |
|---|---|---|
| Props per frame | Wides 8 to 25, close-ups 3 to 8, macros 2 to 3 but richly textured | [E] |
| Readable in-world signs | 9 to 20 per film: one every 4 to 7 s. They carry script facts and jokes (a newspaper headline, a CCTV timestamp, a banner) | [M] |
| Palette rule | Each scene pairs one hot hue with one cold hue: orange or red against cobalt, gold against navy. Magenta-violet haze in the distance | [M] |
| Saturation | A is very saturated; C averages HSV saturation 0.32; B is dark and low-chroma (luma 27 %). Aim between A and C; avoid B's darkness | [M] |
| Key light | One hard key per set (sun, window shaft, spotlight) over soft ambient, with hard cast shadows | [E] |
| Bloom | On every emissive: lamps, sparks, sun, screens, gold. Nowhere else | [E] |
| Atmosphere | God-ray shafts through windows, dust or haze in interiors, distance fog outdoors, drifting particles (leaves, dust, sparks) | [E] |
| Depth of field | Shallow on macros and close-ups only | [E] |
| Motion blur | Only on whips and the fastest pushes, about 3 times a minute | [E] |
| Mechanism colour-coding | State shown as glowing colour on the object itself (rails heating from purple to pink to yellow) | [M] A |

### 2.7 Sound

| Property | Value | Tag |
|---|---|---|
| Master | -14 LUFS integrated, true peak about -2 dBTP, loudness range 1.6 to 3.1 LU (heavily levelled) | [M] |
| Voice | About -17 to -19 dBFS RMS, continuous, close and dry | [M] |
| Music | A light bed 15 to 20 dB under the voice. **No ducking.** | [M] |
| Swells | +8 to +10 dB for about 1 s at story turns, and +10 to +14 dB across the last 3 s | [M] A |
| Sound effects | 2 to 6 hits per 10 s, soft (about 15 dB under the voice), heaviest in the first 10 s and the last 4 s. Sparks, impacts, pops, dings | [M] counts; kinds are the tool's guesses |
| Silence | None before the end. No gap of 0.25 s or more in the whole mix | [M] |

### 2.8 Ending

- The largest image of the film is in the last 4 s (a train falling off a bridge and an explosion; a ship flying toward the stars; the hero walking free).
- The final composition is 0.6 to 2.6 s. The file ends 0 to 0.35 s after the last word.
- No outro, logo, or call to action.
- None of the three is a seamless picture loop. They loop by sound: the voice starts at 0.05 s, so the restart reads as the next sentence. Do not spend effort on a match cut.

---

## 3. What changed from `ANTIGRAVITY_PROMPT.md`

| Topic | Old guide | This spec |
|---|---|---|
| Transitions | About 70 % hard cuts | Hard cuts 5 % at most; travel and moving dissolves |
| Caption animation | Pop from 0.6 to 1.08 to 1.0 scale | Hard swap, no animation |
| Caption emphasis | Yellow word up to 3 times | None |
| Caption stroke | 9 px plus drop shadow | 3 to 4 px, no shadow |
| Narration pace | 2.7 words/s, 145 to 170 words | 3.3 words/s, 205 to 215 words |
| Average shot | 1.6 to 2.2 s, cuts | Median 1.4 to 2.0 s, compositions by camera travel |
| Outline | 7 px fixed, `#231a17` | 4.5 to 5 % of head diameter, `#0a0204` |
| Head lighting | Tinted by scene light with a shading crescent | Stays near-white; at most 15 % tint |
| Expression changes | Instant, about every 1.5 s | Instant, about 3 per second in close-up |
| Blinks and idle breathing | Blink every 2.5 to 4 s | No blink cycle; body always in motion |
| Music | Ducks 4 dB under speech | No ducking; swells at turns and the end |
| Ending | 6-frame hold and an ink-iris stamp | Ends within 0.35 s of the last word |

The old guide remains right about: flat 2D characters as vector meshes on camera-facing planes, painted procedural materials, selective ink on cutaways and hero props, the pose and face vocabulary, deterministic `renderFrame(i)` rendering, the idea-to-script formula, graphics shown as physical objects in the world, and the cross-section, exploded-view, macro and POV set types.

---

## 4. Limits of this measurement

- Composition boundaries and transition types were judged by eye on contact sheets at 0.2 s resolution.
- Word timings come from caption cards and line-level speech recognition, not word-level alignment.
- Voice, music and effects levels come from stem separation, which bleeds. Treat the music level as a range.
- Sound-effect kinds were classified by the tool; nobody listened.
- Three videos from one channel, all from November 2026 or its top hit. Check a fourth before treating any single number as law.
