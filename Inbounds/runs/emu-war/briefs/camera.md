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
