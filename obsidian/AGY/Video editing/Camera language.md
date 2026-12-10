---
tags: [agy]
source: "D:\Projects\AGY\Inbounds\craft\CAMERA_LANGUAGE.md"
up: "[[AGY]]"
---

Part of [[AGY]] > Video editing. Copied from `D:\Projects\AGY\Inbounds\craft\CAMERA_LANGUAGE.md`; the repo copy is the live one.

# CAMERA LANGUAGE: one shot vocabulary for every style, mapped to code

> The style packs each invent their own shot codes. This file is the shared vocabulary underneath them, with the numbers a three.js camera needs. Use these words in scripts, shot lists and `film.json`, so a human, Claude and agy all mean the same move.
>
> Vocabulary structure adapted from the `shot-director` skill in https://github.com/AustinZ21/cinematic-skills (MIT; it credits a guide by Adrian Punk). The vertical-video rules, lens table and three.js mappings are this library's own.

---

## 1. The order of a shot description

Always write a shot in this order. Skipping a slot is allowed; reordering is not.

```
[size] + [angle / height] + [lens / focus] + [subject action] + [move] +
[direction, speed, what it follows] + [start frame -> end frame] +
[what stays fixed] + [light] + [duration]
```

Example: "Medium-close, low angle, 40 mm, shallow focus. The digger wipes his brow; push in, slow, toward his face; starts waist-up, ends head-and-shoulders; horizon stays level; warm glow from the hole below; 1.8 s."

---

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

## 3. Angle and height

| Term | Camera | Reads as |
|---|---|---|
| Eye level | At the subject's eyes | Neutral |
| Low angle | Below eyes, tilted up 10 to 25 degrees | Heroic, funny, imposing |
| High angle | Above, tilted down 20 to 40 degrees | Small, trapped, overview |
| Overhead / top-down | Straight down | Map, plan, mechanism |
| Ground level | On the floor | Scale, speed, feet and debris |
| Over-the-shoulder | Behind one subject, past them to another | Confrontation, shared attention |
| Dutch | Rolled 5 to 15 degrees and held | Unease, comedy tension |

In big-head styles the default is **at or slightly below eye level**.

---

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

## 5. Moves

22 moves in three groups. "Implement" gives the camera parameters that change. `p` = camera position, `t` = look-at target, `f` = focal length.

### 5.1 Camera body stays put

| Move | What changes | Implement | Vertical-video note |
|---|---|---|---|
| Static | Nothing | Hold `p`, `t` | Almost never in these styles. Add a 1 % drift |
| Pan | Turns left or right | `t` moves horizontally, `p` fixed | Weak in 9:16: little width to travel |
| Whip pan | Very fast pan with blur | `t` sweeps in 6 frames, motion blur on | A transition as much as a move |
| Tilt | Turns up or down | `t` moves vertically, `p` fixed | Strong in 9:16: reveals height |
| Zoom | Lens changes | `f` changes, `p` fixed | Reads as artificial; use for comedy |
| Crash zoom / snap zoom | Zoom in 4 frames | `f` jumps with `easeOutExpo` | On the reaction word |
| Rack focus | Focus distance changes | DoF focus distance animates | Needs a DoF pass |

### 5.2 Camera body travels

| Move | What changes | Implement | Vertical-video note |
|---|---|---|---|
| Push in | Moves toward subject | `p` toward `t`, 3 to 8 % of distance for a drift, 30 %+ for a statement | The default move |
| Pull out | Moves away | `p` away from `t` | Reveal the context |
| Truck | Slides left or right | `p` and `t` both move sideways | Weak in 9:16 unless foreground passes close |
| Pedestal | Rises or lowers, staying level | `p.y` and `t.y` both change | Strong in 9:16 |
| Tracking / follow | Travels with a moving subject | `p` and `t` keep a fixed offset from the subject | Keep the subject's size constant |
| Orbit / arc | Circles the subject | `p` on a circle around `t` | 15 to 30 degrees is an arc; 90+ is a statement |

### 5.3 Advanced

| Move | What it is | Implement |
|---|---|---|
| Handheld | Small organic shake | Seeded noise on rotation, 0.3 to 0.8 degrees |
| Gimbal follow | Smooth follow with lag | Target position low-pass filtered, 6-frame lag |
| Crane / jib | Rises on an arc, often tilting down | `p` on an arc, `t` on the subject or travelling |
| Drone | High, wide, travelling | Crane plus forward travel, 24 to 28 mm |
| POV | The character's eyes | `p` at head, stick arms in the lower frame |
| FPV | Fast flight through a route | `p` along a spline through openings |
| Barrel roll | Rotates around the lens axis | `camera.up` rotates |
| Dolly zoom | Push in while zooming out, or the reverse | `p` and `f` change so subject size holds |
| Long take | One unbroken shot across beats | Chain compositions with moves, no cut |
| Combined move | Two of the above at once | One main move plus one secondary, never three |

### 5.4 Reveal moves used by the story-short styles

| Move | Recipe |
|---|---|
| Reveal pullback | Start `INS` or `CU` on a detail, pull out to `WS` in one move |
| Follow-object | The camera rides along a pipe, wire, tunnel or thrown object to the next place |
| Through-opening | One continuous move through a window, hole or doorway joins two sets |
| Screen reveal | Push into a monitor until the scene on it fills the frame, or pull back to show the scene was on a screen |
| Foreground wipe | An object or body sweeps across the lens; the shot behind it has changed |
| Cutaway dive | The camera passes through a wall or the ground into a cross-section |

---

## 6. Look-alike pairs: do not confuse

| Pair | The difference |
|---|---|
| Pan vs truck | Turning the head vs walking sideways. Truck shows parallax; pan does not |
| Tilt vs pedestal | Nodding vs standing up |
| Zoom vs push in | Lens vs position. Push in changes perspective; zoom only crops |
| Crane vs pedestal | An arc vs a straight lift |
| POV vs FPV | Through a character's eyes vs a flying camera with no owner |
| Barrel roll vs Dutch | Rotating continuously vs one tilt that holds |
| Dolly zoom vs zoom | Background stretches while the subject holds vs everything scales |

---

## 7. Specifying a move

Six items. A move missing any of them will be guessed.

1. **Name** from section 5.
2. **Direction** (toward, away, left, right, up, down, clockwise).
3. **Speed** (drift, slow, medium, fast, snap) or a duration in frames.
4. **Object** it moves toward, follows or circles.
5. **Start and end framing**, as sizes from section 2.
6. **What holds** (horizon level, subject size, focus on the eyes).

Complex moves add choreography: the **main move**, one **secondary move**, the **trigger** (the word or event that starts it), and the **holds** before and after.

Speed tiers for a 30 fps story short:

| Tier | Duration into a new composition | Easing |
|---|---|---|
| Snap | 4 frames | `easeOutExpo` |
| Fast | 9 to 18 frames (0.3 to 0.6 s) | `easeOutCubic` |
| Medium | 18 to 30 frames | `easeInOutSine` |
| Slow drift | The whole shot | Linear or `easeInOutSine` |

---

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

## 9. The shot-list table

One row per composition. This is the document a script becomes before it becomes `film.json`.

| # | In (s) | Words | Beat / purpose | Size, angle, lens | Subject action | Move (type, direction, speed) | Start -> end frame | Holds | Light | Transition in | Sound cue | Dur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|

"Words" is the exact narration under the shot. If that cell is empty or the action cell cannot be drawn, the row is wrong.

---

## 10. What a move says

| Intention | Move |
|---|---|
| "Look closer, this matters" | Push in |
| "It's bigger than you thought" | Reveal pullback, crane up |
| "Meanwhile" | Whip pan, through-opening |
| "This caused that" | Follow-object |
| "They're trapped / small" | High angle, slow pull out |
| "They're in charge / ridiculous" | Low angle, wide lens |
| "Something is wrong" | Dutch, handheld, dolly zoom |
| "Here is how it works" | Cutaway dive, macro with rack focus, orbit around the mechanism |
| "And that's the joke" | Snap zoom on the face, then hold |
