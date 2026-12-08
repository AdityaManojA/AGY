# DESIGN: "The First Passengers" (Versailles, 19 September 1783)

Slug `balloon`. Narration and timings are fixed: `stickman-engine/films/balloon/words.json` (136 tokens, 0.20 to 37.12 s). The film ends at 37.6 s and cuts straight back to frame 0 (a replay loop). The first film in the engine's new glossy explainer look (see `films/balloon-test`): the film-level keys `"look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }` and `"cards"` (src/cards.js), light `golden-hour` for every shot, and a narrator stickman (`guide`) who appears in the scene and explains, like a game-world tour guide.

## 1. Look
Golden-hour Versailles. Glossy lacquered royal-blue and gold balloon (already built: src/sets/balloon.js), striped lawn, gravel, white-and-gold palace, layered forest hills in warm haze, a big crowd. Toys-in-a-diorama feel: shiny, clean, sharp, soft background blur.

## 2. Cast (film.json cast ids)
| id | who | look |
|---|---|---|
| `guide` | the narrator | bodyH 1.0, color `#2f5d8a`, hat `aviator` (new), extras `coat`, `collar` |
| `joseph` | Joseph Montgolfier | bodyH 1.05, color `#6b4a2f`, hair `periwig` (new), hat `tricorn` (new), extras `frockcoat` (new), `cravat` (new) |
| `etienne` | Étienne Montgolfier | bodyH 0.98, color `#2f6b4a`, hair `periwig`, hat `tricorn`, extras `frockcoat`, `cravat` |
| `king` | Louis XVI | bodyH 1.0, color `#1d3f8f`, hair `periwig`, hat `crown` (new), extras `frockcoat`, `cravat`, `medals` |
| `queen` | Marie Antoinette | bodyH 0.95, color `#9fc3e6`, hair `pouf` (new), extras `gown` (new) |
| `pilatre` | first human aeronaut | bodyH 1.0, color `#7a2f2f`, hair `periwig`, hat `tricorn`, extras `frockcoat` |
| `arlandes` | second aeronaut | bodyH 1.0, color `#3a3a5a`, hair `periwig`, hat `tricorn`, extras `frockcoat` |
| `prisoner` | a prisoner the king wanted to send | bodyH 0.95, extras `stripes` (new) |
| crowd | spectators | createCrowd via the balloon set's `crowd` setOpt |

## 3. New engine pieces and their names (fixed: every job uses exactly these)

### C1: characters (src/characters/*, key lists in src/core/timeline.js only if needed)
- Hair:
  - `periwig`: a white powdered 18th-century wig: smooth top, two rolled curls over each ear, a short ribbon-tied queue at the back. Reads as a wig at 60 px head size.
  - `pouf`: Marie Antoinette's tall powdered pouf, about 0.55 m tall above the head, with a pale-blue ribbon, a few pearl strings and one white ostrich feather.
- Hats (must sit correctly on top of `periwig`, which is worn with them):
  - `tricorn`: a black three-cornered hat with a thin gold edge braid, one corner pointing forward.
  - `crown`: a small gold crown (fleur-de-lis points, a few red and blue gems) sitting on top of the wig.
  - `aviator`: a brown leather flying cap with ear flaps and a pair of round brass goggles pushed up on the forehead (a modern-cartoon tour-guide look).
- Extras:
  - `frockcoat`: an 18th-century knee-length coat in the actor's `color`, with gold-trimmed edges, wide cuffs and a row of gold buttons.
  - `cravat`: a white lace neck cloth spilling from the collar.
  - `gown`: a wide bell-shaped court gown (pannier hips) in the actor's `color` with gold trim and a lace neckline; it replaces the legs visually (the hem near the ground), and `sit` still reads (the skirt spreads over the seat).
  - `stripes`: horizontal black and white prison stripes over the torso and a matching round cap is not needed.
- New materials on these may use `gloss()` from src/materials/gloss.js (gold braid, crown, goggles) so they shine like the balloon, but only these new pieces; existing pieces stay as they are.
- No new poses: use the existing list (`point`, `lookup`, `shrug`, `sternpoint`, `armswide`, `cheer`, `sit`, `sitsmug`, `wave`, `tiphat`, `jawdrop`, `peer`, `binocularsup`, `handonhip`, `armscrossed`, `laugh`, `bow`).
- Test film `films/bal-c1/film.json`.

### C2: balloon set additions (src/sets/balloon.js, set name `balloon`; existing anchors, props and anims keep working unchanged)
- Royal stand in the field zone: a raised wooden platform 0.6 m high at about [-8, 0, 7] with a royal-blue and gold canopy on four gilded posts and two gilded chairs side by side, seats facing +z. Anchors `royal.king` and `royal.queen`: the floor points where an actor with pose `sit` sits on each chair (heights included). `royal.centre`. It must not block the balloon in the shot from `field.wide`.
- Fuel and smoke at the brazier: anchor `field.brazier` (top centre of the fire). Prop `fuel` with anim `feed` `{ t, item }` (item `"straw"`, `"wool"` or `"shoes"`): a bundle of that item (straw sheaf, a grey wool fleece, a pair of old buckled shoes) arcs in from 0.8 m away and drops into the fire over 0.4 s, the fire flares for 0.3 s; items already fed stay in the fire. Prop `smoke` with anim `billow` `{ t, dur }`: a thick grey-brown smoke column from the brazier up into the envelope's throat (emitter, pure function of frame), dense enough to read in a MS.
- Animals in the basket (props `sheep`, `duck`, `rooster` already exist with `peek`): add anim `kick` `{ t }` on `sheep` (it rears and kicks backward with a hind leg toward the rooster, 0.35 s), anim `ouch` `{ t }` on `rooster` (jolts up, one wing flicks out, 3 feathers pop off and fall), anim `hidden` `{}` on all three (not shown).
- Balloon seats: two Object3D markers inside the basket named `seat.a` and `seat.b` (children of the swaying, rising balloon group, at the basket floor, facing +z) so actors can `"ride": { "prop": "balloon", "seat": "a" }`.
- Zone `meadow` at [120, 0, 0], at least 60 m from the field: a soft green meadow at a forest edge (dense round-crown trees behind, wild flowers, a wooden fence), the landed balloon lying half-deflated on the grass (a separate static crumpled glossy blue-and-gold envelope mesh with the basket upright beside it). Anchors `meadow.centre`, `meadow.balloon`, `meadow.sheep`, `meadow.duck`, `meadow.rooster` (floor points 2 to 3 m in front of the landed balloon, on the +z side, about 1 m apart).
  - Ground animals, props `gsheep`, `gduck`, `grooster` (the same toy look as the basket animals, standing on the ground, about 0.6 to 0.9 m tall so they fill a MS): `gsheep` anims `graze` `{ t }` (head down chewing, tail flick cycle); `gduck` anim `happy` `{ t }` (a little hop and wing flap, then idle bob); `grooster` anim `hurt` `{ t }` (one wing in a white sling, the other flaps weakly, a wobble cycle).
- Aerial: the balloon `rise` anim works for heights up to 60 m and the world below reads from the air: the lawn, palace roofs, crowd dots and forest layers seen from 20 to 60 m up with no holes or edges in frame for a camera looking down at 30 to 60 degrees toward -z.
- Test film `films/bal-c2/film.json`.

## 4. Cards (film-level, src/cards.js)
Panel and counter at x 0.06, y 0.10, w 0.6; badges at x 0.56, y 0.12. Never between y 0.64 and 0.76 (caption band).
