# DESIGN: "The Toilet Paper Panic" (December 1973, USA)

Slug `tp-panic`. Narration and timings are fixed: `stickman-engine/films/tp-panic/words.json` (151 tokens, 0.1 to 45.06 s). The film ends at 45.3 s and cuts straight back to frame 0 (a replay loop). Same engine and stickman look as `straw-hat` and `bar-bet`.

## 1. Look
1973 America in 70s colour: avocado, harvest gold, burnt orange, brown wood panelling.
- **Supermarket:** cream floor tiles, white fluorescent strips, long steel shelves. The toilet paper aisle is stacked with white rolls in pastel wrappers (pink, mint, sky). When the aisle is empty, the bare shelf metal shows and one roll is left. A green aisle sign reads `PAPER GOODS`.
- **Late-night studio:** a deep blue curtain with gold stripes, a wooden desk with a short microphone, a skyline backdrop, a sign `LATE NIGHT` in warm bulbs, and dark audience silhouettes in the foreground.
- **Living room:** a brown plaid sofa, an orange shag rug, a wood-panelled wall, and a wooden console TV whose screen glows blue-white and shows the studio desk.
- **Congressman's office:** a desk with a US flag, stacks of paper and a lamp; this reuses `office-desk`.
- **Factory:** a pale green floor, a long conveyor carrying a stream of white rolls, and pallets of wrapped rolls. Nobody is in it.
- **Store front at dawn:** a brick store with a big window, an orange sign `SUPER MARKET`, glass doors and parked 70s cars, under a pink-orange dawn sky.

## 2. Cast (film.json cast ids)
| id | who | look |
|---|---|---|
| `host` | Johnny Carson (generic late-night host) | bodyH 1.0, hair `sidepart`, extras `suit`, `tie` |
| `congressman` | Rep. Harold Froehlich | bodyH 1.0, hair `greysidepart`, extras `suit`, `tie`; face extra `roundglasses` |
| `shopper1` | mother | bodyH 0.95, hat `headscarf` (new), extras `coat` |
| `shopper2` | dad | bodyH 1.05, hair `tuft`, extras `cardigan` (new) |
| `grocer` | store owner | bodyH 1.0, hair `sidepart`, extras `apron`, `collar`; face extra `walrusmoustache` |
| `viewer` | man on the sofa | bodyH 1.0, hair `tuft`, extras `bathrobe` (new) |
| `crowd` | shoppers in WS | createCrowd as in street.js |

## 3. New engine pieces and their names (fixed: every job uses exactly these)

### C1: characters (src/characters/*, the key lists in src/core/timeline.js if needed)
- New hat `headscarf`: a 70s headscarf knotted under the chin, in burnt orange with a white pattern.
- New extras:
  - `cardigan`: a mustard knit cardigan with buttons.
  - `bathrobe`: a maroon robe with a belt.
- New held props: they follow the right hand like `mug` and `hookstick`, and every film can use them through the same key as `mug`.
  - `roll`: one toilet roll in a pastel wrapper.
  - `armful`: about 8 rolls stacked in both arms against the chest; this one is two-handed.
  - `newspaper`: a folded paper held in both hands, front page `SHORTAGE!`.
  - `pricegun`: an orange price gun.
- New poses:
  - `grab`: reach forward and close the hand; a one-shot, about 0.4 s.
  - `pushcart`: walking while leaning on a cart handle; a cycle.
  - `hug`: arms wrapped around an armful; a cycle with a happy sway.
  - `shrug`
  - `apologize`: hands pressed together and the head bowed slightly.
  - `readpaper`: the newspaper held up at chest height.
  - `laugh`: rocking back; a cycle.
  - `sofa`: seated, slumped back.
  - `tagprice`: the arm jabs forward with the gun; a cycle.
  - `run`: a fast run cycle, unless one already exists. In that case name it under NEEDS.
- Test film `films/tp-c1/film.json`.

### C2: supermarket, store front and factory (src/sets/store.js, registered as `store`)
- One set, three zones, each at least 60 m from the others; a 28 mm wide shot from any zone's centre shows only that zone.
  - Zone `aisle`: the toilet paper aisle. Two facing 5-tier shelf runs about 14 m long and 2 m tall, 2.4 m apart. Fluorescent ceiling, end caps, a hanging aisle sign `PAPER GOODS`, and other aisles visible beyond the end caps (cereal and cans as coloured blocks). Anchors:
    - `aisle.centre`
    - `aisle.end` (the far end of the aisle)
    - `aisle.shelfL` (the left shelf face, mid-height)
    - `aisle.shelfR`
    - `aisle.lastroll` (the spot on the left shelf where the last roll sits, at chest height)
    - `aisle.cart1`, `aisle.cart2`
    - `aisle.top` (a point 12 m above `aisle.centre`, for a top-down view)
  - Zone `front`: the store front at dawn. A brick facade with the orange `SUPER MARKET` sign, a big window with shelves visible inside, glass doors, a parking lot with 3 parked 70s cars, a light pole and a dawn sky. Anchors: `front.doors`, `front.lot` (12 m out from the doors), `front.centre`.
  - Zone `factory`: a factory floor. A conveyor 20 m long with rolls streaming along it, pallets of wrapped rolls, a sign `MILL NO. 2`, and high windows. Anchors: `factory.line` (on the belt, mid-length), `factory.centre`.
- setOpts:
  - `stock`: `"full"`, `"empty"` or `"last"`. Last means empty except for one roll at `aisle.lastroll`. The default is `"full"`.
  - `limitSign: true`: a red-and-white card `LIMIT 2 ROLLS PER CUSTOMER` taped on the left shelf at eye height.
  - `price`: a shelf tag text, for example `"39¢"`.
  - `time`: `"day"` (the aisle) or `"dawn"` (the front).
  - `crowd`: createCrowd options, exactly as street.js does it.
  - `carts`: a list of `{ at, fill }` where `fill` is 0 to 1 (rolls stacked in the cart). A fill of 1 stacks rolls higher than a person.
- Props and anims (pure functions of shot time):
  - `shelf`: anim `empty` `{ t, dur }`. Rolls vanish from the shelves in a ripple from both ends toward `aisle.lastroll` until the stock is `"last"`. Anim `take` `{ t }`: the last roll vanishes at t, because a hand took it.
  - `sign`: anim `slap` `{ t }`. The limit sign drops onto the shelf with a squash and a small shake.
  - `tag`: anim `reprice` `{ t, to }`. The price tag flips to show the new text `to`, for example `"69¢"`.
  - `line`: the factory conveyor. It always moves and needs no anim; rolls stream at about 1.5 m/s.
- Light: use the existing presets. `exterior-sunny` for the aisle and factory, with faces at luminance 215/255 or more; the `front` zone at dawn with `street-night` or `exterior-sunny`, whichever reads better (say which). If a new preset is needed, write its exact code under NEEDS; do not edit presets.js.
- Test film `films/tp-c2/film.json`.

### C3: studio, living room, press-release insert (src/sets/studio.js, registered as `studio`; src/sets/deskProps.js; src/light/presets.js; src/sets/index.js)
- Set `studio`, two zones at least 60 m apart.
  - Zone `stage`: the late-night set. A desk (host side and guest chair), a short desk mic, a coffee mug, a curtain, a skyline backdrop and the bulb sign `LATE NIGHT`. Three rows of audience heads (dark silhouettes, seeded) between the camera position and the stage, plus a studio camera on a pedestal at the side. Anchors:
    - `stage.desk`: behind the desk, the host's seat.
    - `stage.centre`
    - `stage.audience`: the middle of the audience rows, looking at the desk.
  - Zone `den`: the living room. A sofa, a rug, a lamp, a console TV with rabbit ears, panelled walls with a framed picture, and a window at night. The TV screen is a canvas texture: blue-white glow, the desk and a host silhouette, and the `LATE NIGHT` sign. It flickers gently, as a pure function of time. Anchors:
    - `den.sofa`: the seat where the viewer sits.
    - `den.tv`: the screen centre.
    - `den.centre`
- setOpts:
  - `tvText`: optional text on the TV screen.
  - `laughs: true`: the audience heads bob, seeded, as a pure function of time.
- Props: `audience`, anim `laugh` `{ t, dur }`: the heads bob hard.
- Light preset `studio-warm` in src/light/presets.js. The stage gets a warm key and a blue rim light; the den is lit by a cool TV glow plus a warm lamp. Faces stay at luminance 215/255 or more. Register `studio` and `store` in src/sets/index.js (store.js is written by another worker at the same time: add `import { buildStore } from './store.js';` and `store: buildStore` anyway).
- desk-props item `release`: a typed press release on letterhead.
  - Title: `PRESS RELEASE`.
  - Line 1: `REP. HAROLD V. FROEHLICH`.
  - Line 2: `DEC 11, 1973`.
  - Body: `THE U.S. MAY FACE A SHORTAGE OF TOILET PAPER WITHIN A FEW MONTHS`, with `MAY` in its own span.
  - Anim `circle` `{ t, dur }`: a red marker circle draws around `MAY`.
  - Anim `tear` `{ t, dur }`: the circled `MAY` patch tears out of the page and flutters off up and to the right, leaving a hole.
  - Anchor `desk.may`: the world point of the word `MAY`, for close-ups.
  - All text fits with an 8 % margin.
- desk-props newspaper: the existing setOpts `headline` must fit `SHORTAGES: GAS, MEAT, PAPER`. Check it, and fix the fit if it does not.
- Test film `films/tp-c3/film.json`.

## 4. Reused, no work
- `office-desk`: stamp with `stampText` `"SHORT"`, `paperTitle` `"BIDS: TOILET TISSUE"`, and `paperLines`.
- `desk-props`: calendar and flip, newspaper and spin.
- Poses `jawdrop` and `drink`.
- Crowd and sfx.

## 5. Pipeline
1. C1, C2 and C3 run in parallel; they write different files.
2. `tools/names.mjs` regenerates `films/tp-panic/NAMES.md`.
3. S1 turns the shot list into a timed shot list with engine names.
4. A and B assemble film.json.
5. Render, then the QA loop.
6. Audio: synth style `march` (or `swing`), with a pivot at the twist.
7. Mix at -14 LUFS and export.
