---
tags: [agy]
source: "D:\Projects\AGY\productions\emu-war\EMU_DESIGN.md"
up: "[[AGY]]"
---

Part of [[AGY]] > Productions. Copied from `D:\Projects\AGY\productions\emu-war\EMU_DESIGN.md`; the repo copy is the live one.

# Shared design: "The Emu War" (read by the character job E1 and the set job E2)

One look for every emu, whether it is a hero actor (E1, `src/characters/`) or one of hundreds in a flock (E2, `src/sets/flock.js`). Both jobs build from these numbers so a hero emu standing in a flock looks like it belongs.

## The emu (hero and flock share this)

| Part | Rule |
|---|---|
| Height | 1.75 m to the top of the head standing upright (the human characters are about 1.5 m: the emus are taller, which is the joke) |
| Body | Egg-shaped, 0.75 m long, 0.55 m tall, 0.45 m wide, centre 0.95 m above the ground, tilted 10 degrees nose-up. Shaggy: a ragged lower edge of 7 to 9 feather points. Colour #4a3426 with painted streaks of #6b4c35 and #2e2119 |
| Neck | 0.55 m, slight S-curve, thick at the base (0.12 m) to thin under the head (0.05 m). Lower half body colour, upper half blue-grey skin #7d8fa6 |
| Head | Small: 0.16 m long, 0.12 m tall. Blue-grey #7d8fa6. Beak short and flat, #2b2522, 0.07 m |
| Eyes | The style's flat eyes: a white disc #fbfaf5 0.05 m wide with a black dot pupil, ink outline. Expressions: `dot` (calm), `wide` (shock ring), `narrow` (smug half-lid), `side` (pupils to one side), `angry` (one hard brow stroke above each eye) |
| Legs | Two ink strokes #231a17, 0.08 m thick at the thigh, 0.04 m at the shin, knee bending backwards. Three-toed feet, 0.12 m |
| Outline | Same rules as the human characters: #0a0204, 4.5 to 5 % of the body height in screen px, clamped 5 to 16 px for heroes. Flock members use a fixed 3 to 6 px outline by distance |
| Materials | toneMapped: false on the flat parts (eyes, outline, legs), like the humans |

## Motion (both jobs, all closed-form in the frame index)

| Behaviour | Rule |
|---|---|
| `stand` | Body bobs 1 cm at 0.7 Hz; head turns in jerky 3-frame snaps every 0.5 to 1.5 s (seeded) |
| `peck` | Neck dips to the ground in 6 frames, holds 4, returns in 8; repeats every 1 to 2 s (seeded) |
| `walk` | 1.4 m/s, stride 0.9 m, head pumps forward on each step |
| `run` | Up to 13 m/s for flocks (real emus top out near 50 km/h); stride 2.6 m, body bob 6 cm, neck stretched forward 35 degrees, legs a fast scissor |
| `stare` | Frozen except the bob; eyes on the camera |
| `scatter` | From a point: each bird runs away along its own seeded angle, the flock breaks into 4 to 7 small groups |

## The soldiers and farmers (character job E1)

| id | body | bodyH | colour | hat | extras |
|---|---|---|---|---|---|
| `meredith` (the Major) | capsule-tall | 1.15 | khaki #a08a5a | `slouch-hat` (brim pinned up on the left) | collar, buttons, belt, `walrus-moustache`, `binoculars` on a strap |
| `gunner1` | bean | 1.0 | khaki #a08a5a | `slouch-hat` | buttons, belt, `bandolier` |
| `gunner2` | bean | 0.95 | khaki #968152 | `slouch-hat` | buttons, belt |
| `farmer` | bean | 1.05 | faded blue #5b7fa6 | `straw-hat` | buttons, pocket, `braces` |
| `minister` | capsule-tall | 1.1 | charcoal #3a3d46 | (grey side-part hair) | collar, buttons, tie, `round-glasses` |

Hats and extras follow F2's rule: sized as fractions of head diameter, never hiding the eyes.

## Props (set job E2)

| Prop | Look | Animations |
|---|---|---|
| `lewisGun` | 1930s Lewis gun: fat finned barrel shroud, flat drum magazine on top, bipod; dark gunmetal #3b3f45 with ink edges | `fire` (muzzle flash star sprites, 0.03 m recoil per shot, brass casings arcing out; 10 shots per second), `jam` (stops dead, one smoke puff, the gun shakes once) |
| `truck` | 1930s flatbed ute, rounded cab, spoked wheels, cream #e8dcc0 and dark green #2f4a3a, a Lewis gun mounted on the tray | `drive` (along the set's road path), `bounce` (violent rough-ground bounce, gun swinging wildly) |
| `ammo` | Wooden crates stencilled "10,000 ROUNDS" | none |
| `flock` | Instanced emus per the table above, 1 to 400 birds | `graze`, `walk`, `run`, `scatter`, `charge` (walk toward a point), `stare` |
