<!-- from 3D-Styles-Pack/stickman-3d-style/STYLE_SPEC.md -->
### 2.1 Opening

| Rule | Value | Tag |
|---|---|---|
| Frame 0 | Hero mid-action, the stakes visible in the same frame, camera already moving | [M] all three |
| First caption | On screen at frame 0 | [M] |
| Voice onset | 0.05 to 0.07 s | [M] |
| Visual beats in the first 3 s | 3 to 5: roughly one every 0.6 to 1.0 s | [M] |
| Big spatial move | By 3.6 s (a dive, a crane, a cut to a huge wide) | [M] A |
| Face states in the first 3 s | 6 to 9 | [E] |

<!-- from 3D-Styles-Pack/stickman-3d-style/STYLE_SPEC.md -->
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

<!-- from 3D-Styles-Pack/stickman-3d-style/STYLE_SPEC.md -->
### 2.8 Ending

- The largest image of the film is in the last 4 s (a train falling off a bridge and an explosion; a ship flying toward the stars; the hero walking free).
- The final composition is 0.6 to 2.6 s. The file ends 0 to 0.35 s after the last word.
- No outro, logo, or call to action.
- None of the three is a seamless picture loop. They loop by sound: the voice starts at 0.05 s, so the restart reads as the next sentence. Do not spend effort on a match cut.

---

<!-- from craft/REELS_CRAFT.md -->
### 1.1 Frame-0 rules [craft]

1. **Frame 0 is mid-action.** No establishing shot, no title card, no logo, no fade from black. The most striking image of the story is on screen before the first word ends.
2. **The camera is already moving at frame 0.** Start the move before the clip starts, so the first frame has velocity.
3. **First spoken word lands by 0.2 s.** Trim all leading silence from the voice-over.
4. **A second visual beat lands by 2.5 s.** One image for three seconds reads as a still.
5. **The first caption is on screen in frame 0** and is one of the hook's concrete nouns, never "so" or "did".
6. **The cover frame is chosen, not accidental.** Pick the frame that works as a silent poster: one face or one object, one readable word.

<!-- from craft/REELS_CRAFT.md -->
## 3. Pacing and shot grammar

| Rule | Value | Tag |
|---|---|---|
| New composition | Every 1.2 to 2.5 s; none over 3.5 s | [measured] across packs |
| Camera at rest | Never. Longest near-still under 0.5 s | [measured] stickman study |
| Shot-size alternation | Never two shots of the same size in a row. Cycle macro, wide, face | [craft] |
| Change on the word | New composition starts on the first word of a new idea or on the punch word | [measured] |
| Picture leads sound | Start the move 2 to 4 frames before the word it illustrates | [craft] |
| Hold-and-hit | On the punchline, the subject freezes 10 to 15 frames while the camera keeps drifting | [measured] library guide |
| Arrive fast, then drift | 0.3 to 0.6 s eased move into each composition, then slow drift with 1 to 3 degrees of roll | [measured] stickman study |
| Motion continuity | Across a dissolve or cut, keep the direction of travel the same unless the story reverses | [craft] |
| Eye-trace | The point of interest in the new shot sits within about 15 % of frame from where the eye was in the old one | [craft] |

Cut or dissolve? It is a style decision, so the style pack decides. As a default [craft]: hard cut for a change of idea, moving dissolve for a change of time, continuous move (through a window, along an object) for cause and effect.

Vertical framing [craft]:
- Stack the frame: subject in the upper-middle, supporting object below, caption below that.
- Stage depth, not width. Three characters stand at three distances, not in a row.
- Faces: frame close-ups by width. A 9:16 close-up framed by height shows a nose.
- Leave 6 to 10 % headroom on mediums.

Camera vocabulary is in `craft/CAMERA_LANGUAGE.md`.

---

<!-- from craft/REELS_CRAFT.md -->
## 4. Captions and safe zones

### 4.1 Where the app covers your frame

Pixel margins on a 1080x1920 frame. These come from third-party guides and TikTok's ad templates, not from first-party pixel specs, so treat them as conservative estimates and re-check on a real phone.

| Platform | Top | Bottom | Left | Right |
|---|---|---|---|---|
| Instagram Reels | ~270 | ~672 | ~65 | ~65 |
| YouTube Shorts | ~288 | ~672 | ~48 | ~192 |
| TikTok (plain) | ~240 | ~660 | ~120 | ~120, button column wider |
| TikTok (long caption) | ~252 | 812 to 1014 | ~120 | up to ~240 |

Working zones:

| Zone | Rectangle (x, y) | Use |
|---|---|---|
| Strict, all three apps | x 120 to 840, y 290 to 1010 | Anything that must never be covered |
| Caption band, Shorts and Reels | y 1050 to 1230, x 120 to 880 | Burned-in captions: centre at about **y 1150 (60 %)** |
| Style-accurate band | y 1250 to 1440 (65 to 75 %) | Where the stickman, blocky and photoreal references put captions |

**The conflict to know about:** several packs in this library put captions at 69 to 78 % of height because their reference videos do. That band sits inside the bottom UI margin above. On Shorts and Reels the lower-left carries the handle, title and audio line, so a centred one-word caption usually survives, but a wide two-line caption does not. Default: follow the style pack for a like-for-like replica, and move the caption centre to 60 % when the same film will also run on TikTok or carries long captions. Record the choice in `film.json`.

### 4.2 Caption rules [craft]

- Burn captions in. Do not rely on platform auto-captions.
- One to three words per card. Split at phrase boundaries, never mid-phrase.
- A card appears 1 frame before its word and is replaced, not faded.
- Captions render after all post effects: never bloomed, blurred or graded.
- Never over a face. If the hero's mouth is at the caption line, move the camera, not the caption.
- Emphasis colour at most 3 times per film, on the hook's payoff word and the button.
- Check at 25 % zoom: if the word is not readable, the stroke is too thin.
- Minimum contrast: white fill with a black stroke of at least 10 % of cap height.

---

<!-- from runs/stickman-demo/CONTRACT.md -->
## 5. `film.json`

Times in seconds. The timeline rounds to frames with `Math.round(t * fps)`.

```json
{
  "slug": "plimsoll-demo",
  "fps": 30, "width": 1080, "height": 1920,
  "audio": { "vo": "audio/vo.wav", "mix": "audio/mix.wav" },
  "captions": { "font": "Poppins-ExtraBold", "lineHeightPx": 82, "centerY": 0.705,
                "fill": "#FDFCFB", "stroke": "#0a0204", "strokePx": 4, "maxWordsPerCard": 2 },
  "cast": {
    "owner": { "body": "capsule-tall", "bodyH": 1.2, "color": "#d9a520", "hat": "top-hat",
               "extras": ["moustache-curl"] }
  },
  "shots": [
    {
      "id": "s01", "t0": 0.0, "t1": 1.5,
      "set": "harbour", "setOpts": { "ship": "sinking" },
      "light": "exterior-sunny",
      "transitionIn": { "type": "open" },
      "camera": {
        "move": "orbit", "mm": 35,
        "arrive": { "from": { "pos": [1.6, 1.0, 3.4], "target": [0, 1.1, 0] }, "frames": 12, "ease": "outCubic" },
        "to":     { "pos": [0.9, 0.95, 2.6], "target": [0, 1.15, 0] },
        "drift":  { "push": 0.06, "rollDeg": 2, "orbitDeg": 6 }
      },
      "actors": [
        { "id": "owner", "at": "dock.front", "offset": [0, 0, 0], "scale": 1,
          "poses": [ { "t": 0.0, "pose": "hold-purse" } ],
          "faces": [ { "t": 0.0, "eyes": "happy", "brows": "raised", "mouth": "grin-teeth" },
                     { "t": 0.7, "eyes": "smug",  "brows": "flat",   "mouth": "smirk" } ] }
      ],
      "props": [ { "id": "ship", "anim": [ { "t": 0.0, "do": "sink", "dur": 2.6 } ] } ],
      "fx":    [ { "type": "bubbles", "at": "ship.stern", "count": 60 } ],
      "sfx":   [ { "t": 0.2, "name": "coins" } ]
    }
  ]
}
```

Rules:
- `transitionIn.type`: `open`, `cut`, `dissolve`, `wipeForeground`, `whip`, `continuous`. `frames` defaults to 8 for `dissolve`, 6 for `whip`, 6 for `wipeForeground`.
- Shot times `t0`/`t1` in a film are word-aligned: `t0` is the onset of the shot's first word minus 2 to 4 frames.
- Every `faces[].t` and `poses[].t` is relative to the shot's `t0`.
- Unknown fields are an error, not ignored. The loader lists every problem and refuses to render.
<!-- from craft/CAMERA_LANGUAGE.md -->
## 2. Shot sizes

Measured head sizes are from the stickman reference frames (`3D-Styles-Pack/stickman-3d-style/REF_INDEX.md`), at 1080x1920. Use them as targets for any big-head character style.

| Size | Code | Frames | Head diameter | Use it for |
|---|---|---|---|---|
| Extreme wide | `XWS` | Whole world, figure tiny or absent | under 100 px | Scale, geography, the last shot |
| Wide | `WS` | Full figure with room around | 100 to 130 px | Establishing, cross-sections, payoff |
| Medium-wide | `MWS` | Full figure fills height | 165 to 190 px | Group action, searches |
| Medium | `MS` | Waist up | 210 to 240 px | Dialogue, two- and three-shots |
| Medium-close | `MCU` | Chest up | 270 to 300 px | Reactions, the default hero shot |
| Close-up | `CU` | Head and shoulders | 340 to 370 px | Shock, the punchline face |
| Macro / insert | `INS` | An object or detail, no face | n/a | Mechanism, proof, sign text |
| POV | `POV` | The character's view, their hands in frame | n/a | Phones, telescopes, discoveries |

Rule: never cut between two shots of the same size. Jump at least two rows.

---

<!-- from craft/CAMERA_LANGUAGE.md -->
## 4. Lens and focus

Focal lengths are full-frame equivalents measured on the **36 mm side held vertical**, which is the convention for a 9:16 frame. `fov` is the vertical field of view to give `THREE.PerspectiveCamera`.

| Focal length | Vertical fov | Feel | Typical use |
|---|---|---|---|
| 24 mm | 73.7 | Very wide, near objects bulge | POV, tight rooms, comedy low angles |
| 28 mm | 65.5 | Wide | Establishing, sets |
| 35 mm | 54.4 | Natural wide | Wides and group shots |
| 40 mm | 48.5 | Neutral | Mediums |
| 50 mm | 39.6 | Slightly tight | Medium-close, reactions |
| 85 mm | 23.9 | Compressed, shallow | Macro, inserts, portraits |
| 135 mm | 15.2 | Flat, stacked | Long-lens reveals, crowd compression |

Formula: `fov = 2 * atan(18 / focal_mm)` in degrees.

Focus terms: **shallow focus** (subject sharp, background soft; use on macro and close-ups only), **deep focus** (everything sharp; wides), **rack focus** (focus shifts from one distance to another inside a shot, in 8 to 12 frames).

---

<!-- from craft/CAMERA_LANGUAGE.md -->
## 8. Rules

1. **One main move per shot.** A short shot gets at most two moves in total.
2. **Arrive fast, then drift.** Fast eased move into the composition, then a slow push with 1 to 3 degrees of roll for the rest of the shot.
3. **Frame 0 is a composed poster frame.**
4. **9:16 favours vertical travel**: tilts, pedestals, cranes and push-ins. Trucks and pans need a close foreground object to read.
5. **Every wide needs a scale reference**: a figure, a door, a vehicle.
6. **Move on the word.** The move begins 2 to 4 frames before the word it serves.
7. **Aim at a travelling target, never interpolate rotations.** Animating `p` and `t` gives stable horizons; slerping quaternions swings the camera through empty space.
8. **Keep the direction of travel** across a dissolve unless the story reverses.
9. **Motion blur only on snap and fast tiers.** Accumulate 4 to 6 sub-frames.
10. **Never park.** The longest near-still is under 0.5 s.

Failure checklist for a shot list:
- "Pan right" with no object or end framing
- A POV that shows the hero's own face
- An FPV with no route
- Two mediums in a row
- A wide with nothing to give scale
- A move that ends on nothing in particular
- Three moves stacked in a 1.5 s shot

---
