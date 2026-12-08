# DESIGN: "The Tortoise From the Sky" (Sicily, 456 BC)

Slug `aeschylus`. Narration and timings are fixed: `stickman-engine/films/aeschylus/words.json` (149 tokens, 0.2 to 41.06 s). The film ends at 41.9 s and cuts straight back to frame 0 (a replay loop). Same engine and stickman look as `bar-bet` and `tp-panic`.

## 1. Look
Ancient Sicily in warm Mediterranean colour: sun-bleached limestone, terracotta, olive green, dry golden grass, a deep blue sea and a very blue sky with a few soft clouds.
- **Hill:** a dry grassy hillside above the sea. Olive trees, scattered limestone boulders (one big flat-topped boulder near the bed), a small whitewashed stone house with a terracotta roof and an open doorway, a wooden bed with a white blanket standing alone in the open field, a rocky crag 6 m tall where the eagle perches, the sea and distant hills behind.
- **Theater:** a semicircle of stone seat rows cut into a hill, a round stone stage floor, a low stage building with three doors, tragic and comic masks on a bench at the stage edge, the sea beyond.
- **Plain:** Marathon. A flat dusty plain, low hills, the sea with a few dark ships at the shoreline, dust kicked up behind runners.
- **Temple:** the seer's shrine. Pale columns, a dim interior lit by a bronze tripod bowl with drifting smoke, offerings on a ledge, warm firelight.
- **Tomb:** a small hilltop at dusk with a carved stone stele, a cypress tree and the sea below in orange and violet light.

## 2. Cast (film.json cast ids)
| id | who | look |
|---|---|---|
| `aeschylus` | Aeschylus | bodyH 1.0, hair `bald`, face extra `beard` (new, white), extras `chiton` (new, cream) |
| `aeschylusscroll` | Aeschylus holding a scroll | as `aeschylus` plus held prop `scroll` |
| `seer` | the seer | bodyH 0.95, hat `hood` (new), extras `robe` |
| `hoplite` | young Aeschylus at Marathon | bodyH 1.0, hat `hoplite` (new), extras `chiton`, held prop `shield` (new) |
| `crowd` | theater audience in WS | createCrowd as in street.js, cheering |

## 3. New engine pieces and their names (fixed: every job uses exactly these)

### C1: characters (src/characters/*, the key lists in src/core/timeline.js if needed)
- Face extra `beard`: a full white beard, chin to ears, with a white moustache. Registered where `walrusmoustache` is.
- Extras `chiton`: a knee-length cream Greek tunic with a thin brown belt and a shoulder drape.
- Hats:
  - `hood`: a deep hood in dark purple that shadows the forehead but leaves the eyes readable.
  - `hoplite`: a bronze Corinthian helmet with cheek guards that leave the eyes and mouth visible, and a red horsehair crest.
- Held props (follow the hands like `mug` and `armful`, same key):
  - `scroll`: an open papyrus scroll held in both hands at chest height, rolled at both ends, with faint text lines.
  - `shield`: a round bronze shield (about 0.9 m) on the left forearm facing forward, and a spear in the right hand pointing forward.
- Poses (pure functions of time):
  - `bow`: a deep theatrical bow from the waist, arms out; a one-shot, about 0.6 s, then holds.
  - `sitsmug`: seated (as `sit`), arms crossed, chin up; a slow smug sway cycle.
  - `lookup`: standing, head tilted back to look straight up, shoulders raised.
  - `charge`: a run cycle leaning forward with the left (shield) arm forward and the right arm cocked.
  - `readscroll`: seated, holding the scroll at chest height, head bowed to read; a small head nod cycle. It also reads correctly with `sit` legs.
  - `peer`: leaning forward over a bowl with both hands out, palms down.
- Test film `films/ae-c1/film.json`.

### C2: Greek world (src/sets/greece.js, set name `greece`)
- One set, five zones, each at least 60 m from the others; a 28 mm wide shot from any zone's centre shows only that zone.
  - Zone `hill` (at the origin). Anchors:
    - `hill.centre`
    - `hill.bed`: the floor point at the middle of the bed's long side, where a seated actor sits (an actor placed here with pose `sitsmug` or `readscroll` sits on the mattress).
    - `hill.house`: the floor point just outside the house doorway.
    - `hill.boulder`: the top centre of the big flat boulder, 8 m from the bed.
    - `hill.crag`: the top of the crag where the eagle perches.
    - `hill.sky`: a point 30 m above `hill.bed`.
    - `hill.ground`: a camera spot on the ground 6 m from the bed, for a low-angle shot up at the sky with the bed at the bottom of frame.
  - Zone `theater`. Anchors: `theater.stage` (stage floor centre, where the actor stands), `theater.seats` (a camera spot in the middle seat rows looking at the stage), `theater.centre`, `theater.masks` (the bench).
  - Zone `plain`. Anchors: `plain.centre`, `plain.run0` and `plain.run1` (start and end of an 8 m run line across the plain).
  - Zone `temple`. Anchors: `temple.bowl` (the top of the tripod bowl), `temple.seer` (floor spot behind the bowl, facing +z), `temple.visitor` (floor spot 1.6 m in front of the bowl, facing the seer), `temple.centre`.
  - Zone `tomb`. Anchors: `tomb.stone` (the stele's front face centre), `tomb.centre`.
- setOpts:
  - `time`: `"day"` (default), `"golden"` (warm low sun for the theater), `"dusk"` (the tomb).
  - `crowd`: createCrowd options exactly as street.js does it, used to fill the theater seats.
  - `dust: true`: dust puffs on the plain (an fx emitter, pure function of the frame).
  - `smoke: true` (default true in the temple): smoke rising from the bowl.
  - `clouds`: 0 to 1 cloud cover (default 0.3).
- Props and anims (pure functions of shot time; each is a THREE.Group with `userData.applyAnim(animList, tRel, fps)` as bar.js does it):
  - `eagle` and `tortoise`: built by `createEagle` and `createTortoise` from `src/sets/eagle.js` (job C3 writes that file at the same time). Import them, build one of each with `{ anchors }`, add their groups to the set and register them as props `eagle` and `tortoise`. Defaults: the eagle perches at `hill.crag`; the tortoise sits on the grass 1 m from `hill.boulder`.
  - `crowd`: anim `cheer` `{ t, dur }`: the theater crowd jumps and waves.
  - `glint`: anim `flash` `{ t, at, dur }`: a bright star-shaped glint sprite at the anchor or [x,y,z] `at`, growing and fading over dur (default 0.35 s).
- Light: `exterior-sunny` for hill, plain and theater by day; the `golden` and `dusk` looks come from the sky and fog colours set by `time` plus the existing presets. If a new preset is needed, name it `greek-dusk` and write its exact code under NEEDS (job C3 owns presets.js). Faces at luminance 215/255 or more in day zones.
- Test film `films/ae-c2/film.json`.

### C3: eagle, tortoise, inserts, light, registration (src/sets/eagle.js, src/sets/deskProps.js, src/light/presets.js, src/sets/index.js)
- `src/sets/eagle.js` exports:
  - `createEagle({ anchors })`: a big brown eagle with a white head and a yellow hooked beak, wingspan about 2 m, in the stickman style (outlines like the emu). A flap cycle and a glide pose. Talons can hold a small tortoise (its own child copy, shown only while carrying). Returns a Group with `userData.applyAnim(animList, tRel, fps)` and `userData.dispose()`. Anims (positions are anchor names or [x,y,z], all pure functions of tRel):
    - `perch` `{ at }`: stands at `at`, idle breathing and head bob.
    - `tilt` `{ t }`: a curious head tilt at t (0.4 s).
    - `grab` `{ t }`: from t the carried tortoise shows in the talons.
    - `fly` `{ t, dur, from, to, arc }`: flies from `from` to `to` along a curve that rises by `arc` metres in the middle, flapping, body facing the direction of travel.
    - `circle` `{ centre, radius, height, period }`: glides in a circle, banking.
    - `release` `{ t }`: the carried tortoise hides at t.
  - `createTortoise({ anchors })`: a small tortoise (shell about 0.3 m, green-brown dome with hex plates, little legs, head) whose legs paddle while in the air. Returns a Group with `userData.applyAnim`. Anims:
    - `at` `{ pos }`: sits at pos, walking in place slowly.
    - `fall` `{ t, dur, from, to, spin }`: falls from `from` to `to` with gravity easing, slow tumble `spin` turns.
    - `bounce` `{ t, to }`: after landing at t, bounces once onto `to` and lands upright.
    - `freeze` `{ t }`: from t everything about the tortoise holds still (legs too).
    - `rewind` `{ t, dur, to }`: moves back up from its current position to `to` with ease-in, legs paddling.
    - `hidden` `{ }`: not shown.
- `src/sets/deskProps.js`:
  - map option `mapKind: "greece"` (default stays the existing map): a parchment-style map of Greece, the Aegean and Sicily with labels `ATHENS`, `MARATHON`, `SICILY`, `GELA`. Anim `pin` `{ t, at }`: a red pin drops onto the named label (`"GELA"`) with a small bounce. Anchor `desk.pin`: the world point of the GELA label.
  - item `scrolls`: a desk with a tower of rolled scrolls; anim `grow` `{ t, dur, count }` stacks scrolls up one by one from 0 to `count` (default 90) into a tall tidy stack, the camera can tilt up it. Anchor `desk.scrolltop`: the top of the full stack.
  - item `epitaph`: a carved limestone stele face filling the insert. Lines (carved, dark-filled): `AESCHYLUS, SON OF EUPHORION,`, `LIES HERE AT GELA.`, `THE GROVE OF MARATHON`, `CAN TELL OF HIS COURAGE.` with `MARATHON` in its own span. A small papyrus scroll lies at the stele's foot. Anims `glow` `{ t, dur }`: `MARATHON` glows gold; `fadescroll` `{ t, dur }`: the scroll fades out. Anchor `desk.marathon`.
  - calendar: check `"456 BC"`, `"300 BC"`, `"100 BC"`, `"AD 30"` and header `"YEAR"` fit with an 8 % margin; fix the fit if not, keeping existing films identical.
- `src/light/presets.js`: preset `greek-dusk` (orange-violet key from a low sun, cool fill, faces still readable at 190/255 or more).
- `src/sets/index.js`: register `greece` (`import { buildGreece } from './greece.js';`, written by job C2 at the same time).
- Test film `films/ae-c3/film.json`.

## 4. Reused, no work
- Hair `bald`, extras `robe`; poses `walk`, `sit`, `point`, `armswide`, `cheer`, `shrug`, `stand`.
- desk-props calendar with multiple flips; crowds; captions; sfx.

## 5. Pipeline
1. C1, C2 and C3 run in parallel; they write different files.
2. `tools/names.mjs` regenerates `films/aeschylus/NAMES.md` (greece section hand-written if the tool misses it).
3. A and B assemble film.json from SHOTLIST.md.
4. Render, then the QA loop.
5. Audio: synth style `march`, tempo 120, pivot at s19 (the twist).
6. Mix at -14 LUFS and export.
