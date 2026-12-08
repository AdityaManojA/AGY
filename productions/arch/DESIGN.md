# DESIGN: "The Arch" (a made-up Roman bridge rivalry; real engineering)

Slug `arch`. Narration and timings are fixed: `stickman-engine/films/arch/words.json` (194 tokens, 0.20 to 54.98 s). The film ends at 55.6 s. Same glossy explainer look as `films/balloon` (`"look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }`, `"cards"`). No narrator on screen: the characters tell the story, like the reference reel (bright toy-diorama world, stickmen with hats, strong colour, chunky props, soft background blur).

## 1. Look
Sunny Roman river valley in summer: a clear blue-green glossy river between grassy banks, terracotta roofs and cypress trees, warm stone, red and gold banners, rolling hills. Light `outback-noon` for shots 1 to 28, `golden-hour` for 29 and 30 (the real Roman bridge). Toys-in-a-diorama feel: shiny, clean, sharp.

## 2. Cast (film.json cast ids)
| id | who | look |
|---|---|---|
| `marcus` | the patient arch builder | bodyH 1.0, color `#8a5a3a`, hair `tuft`, extras `chiton`, `belt` (no beard, no apron: both render as white blocks) |
| `gaius` | the smug rival with the flat slab | bodyH 1.02, color `#a32b2b`, hair `sidepart`, extras `toga` (new), `belt`; face extra `moustachecurl` |
| `emperor` | the emperor | bodyH 1.0, color `#5a2a7a`, hat `laurel` (new), extras `toga`, `medals` |
| `messenger` | the emperor's messenger | bodyH 0.95, color `#c9a227`, hair `tuft`, extras `chiton`, `belt` |
| crowd | townspeople | the `bridges` set's `crowd` setOpt |

## 3. New engine pieces and their names (fixed: every job uses exactly these)

### C1: characters (src/characters/*, key lists in src/core/timeline.js only if needed)
- Hat `laurel`: a gold-green laurel wreath ringing the head just above the ears, two leaf sprays meeting at the forehead, tied at the back with a short ribbon; leaves in `gloss()` gold-green so they shine. Sits on a bare head and over `tuft` / `sidepart` hair.
- Extra `toga`: a white wool toga wrapped over the left shoulder and around the body to the shins, with a broad border stripe in the actor's `color` (purple for the emperor, red for gaius) along the draped edge; folds read as 3 to 4 soft diagonal ridges. Works with `stand`, `walk`, `point`, `sternpoint`, `laugh`, `handonhip`, `armscrossed`, `jawdrop`, `cheer`, `wave`, `sit` without limbs poking through the cloth wrongly (legs below the hem stay visible).
- No new poses.
- Test film `films/arch-c1/film.json`.

### C2: the `bridges` set (src/sets/bridges.js, registered in src/sets/index.js)
World axes: the river flows along z (toward +z). Bridges span x. Actors face +z.
- Zone `valley` (origin [0, 0, 0]):
  - The river: 7 m wide between banks at x = -3.5 and x = +3.5, water surface at y = -1.2 (glossy, slightly transparent blue-green, gentle moving ripples and sun glints as a pure function of time), river bed visible under shallow water near the banks, stone-lined banks, grass on top at y = 0, reeds.
  - Arch bridge (front, centred z = 0): a semicircular stone arch spanning the river (springing at x = -3.5 and +3.5 at y = -1.2, crown underside about y = 2.3), built of 17 separate wedge-shaped voussoirs plus a slightly larger keystone, a flat deck on top at y = 2.9 running onto ramps down to the banks, low parapet walls, warm cream-gold stone with visible joints. Anchors `arch.deck` [0, 2.9, 0], `arch.west` / `arch.east` (deck ends on the banks), `arch.under` (on the water under the crown, for low cameras), `arch.keystone`.
  - Slab bridge (upstream, centred z = -14): two square stone piers on the banks (tops at y = 1.6) and one long flat grey stone slab 8.4 m x 2.6 m x 0.45 m lying across them, deck top at y = 2.05. Anchors `slab.deck` [0, 2.05, -14], `slab.west` / `slab.east`, `slab.under`.
  - Toll booths: a small wooden booth with a hanging painted sign at the west end of each bridge, sign text "TOLL 1" on the slab bridge (bright, freshly painted, red and gold) and "TOLL 2" on the arch bridge (plain). Anchors `toll.slab`, `toll.arch` (floor point where a toll keeper stands, facing +z).
  - Stone yard on the east bank near the arch: rough blocks, finished wedge stones, a work bench with a mallet and chisels, stone chips on the ground. Anchors `yard.carver` (floor point where `marcus` stands to carve with pose `hammer`, facing +z) and `yard.block` (the stone he carves, on a low trestle in front of him at hand height). Prop `chips` with anim `carve` `{ t, every }` (a puff of stone chips from `yard.block` every `every` seconds from t).
  - Dense background like the reference: terracotta-roofed houses, cypress and umbrella pines, a hill with a small temple, red banners on poles, a market cart, barrels: at least 12 distinct objects behind each bridge in a MS.
  - `crowd` setOpt: createCrowd options (as balloon/greece) along both banks between the bridges.
  - Camera spots: `valley.wide` [0, 6, 22] (WS of both bridges), `valley.side` [0, 0.2, 12] (low on the water, looking up the river at the arch bridge's face).
- Zone `forum` at [90, 0, 0] (more than 60 m away): a marble temple under construction (four finished white columns, two missing, wooden scaffolding, a crane with a rope), a raised dais with a gilded chair and purple cloth, and the column cart (see `cart`) parked in front of the temple. Anchors `forum.emperor` (dais floor point, faces +z), `forum.messenger` (floor point 1.5 m in front of the dais, to the side), `forum.temple`, `forum.cart`.
- Zone `aqueduct` at [-420, 0, 0]: a grand three-tier Roman aqueduct bridge over a wide river gorge in the style of a 1st-century mortarless stone bridge (lower tier 6 large arches, middle tier 11, top tier many small arches), honey-coloured stone, green water, scrub and pines on rocky banks, tiny tourists in sun hats on the lower walkway. Anchors `aqueduct.centre` (gorge floor in front of the middle arch) and `aqueduct.view` (a camera spot about 70 m in front and 15 m up that frames the whole bridge in a vertical 24 mm view).
- Props and anims (pure functions of shot-relative time; later anims by t win; `hidden {}` on every prop):
  - `voussoirs` (the arch's stones): `build` `{ t, dur }` (before t only the two springers exist; over dur the stones drop into place one after another from both sides, each with a small settle bounce, the keystone last), `glow` `{ t, dur }` (a soft blue pulse travels stone to stone from the crown down both sides into the banks, then holds a faint blue tint).
  - `slab`: `lay` `{ t, dur }` (descends from 3 m above onto the piers with a dust puff), `load` `{ t, dur, amount }` (sags in the middle by `amount` metres, exaggerated, smooth), `crack` `{ t, dur }` (a dark jagged crack grows from the middle of the underside upward to about two thirds of the thickness, a few chips fall), `break` `{ t }` (snaps at the middle; both halves hinge down into the river over about 0.8 s with splash and spray, then lie in the water).
  - `forces`: chunky glossy arrows, readable at MS. `squeeze` `{ t }` (blue arrows along the slab's top edge pointing inward to the middle, pulsing), `stretch` `{ t }` (red arrows along the slab's bottom edge pointing outward, pulsing, with thin red strain lines), `archflow` `{ t, dur }` (blue arrows riding along the arch curve from the crown down both sides into the banks, repeating, synced with the `voussoirs` glow).
  - `cart`: a heavy wooden cart carrying one huge white marble column lying lengthwise, pulled by two toy oxen (same toy style as the balloon set's animals) with a yoke. `roll` `{ t, dur, bridge: "slab" | "arch", from, to }` (along that bridge's deck path; 0 = west approach, 0.5 = mid-span, 1 = east bank; oxen walk while moving, idle sway otherwise), `fall` `{ t }` (synced with the slab `break`: cart, column and oxen tumble into the water; the oxen pop up and paddle toward the bank), `park` `{ bridge, at }` (static at that position; bridge `"forum"` puts it at `forum.cart`).
  - `traffic`: a stream of small market carts (donkeys, turning wheels, sacks and amphorae) crossing the slab bridge both ways, `flow` `{ t }`.
  - `teststone`: a demonstration rig in the stone yard: an upright stone post with a huge round stone weight hanging above it, and a horizontal stone bar gripped at both ends by two wooden clamps. `squeeze` `{ t }` (the weight drops onto the post; the post holds, dust puff), `snap` `{ t }` (the clamps pull outward and the bar snaps in two at the middle with a chalky puff, the halves fall). Anchor `yard.test` (rig centre, camera target).
  - `coins`: a small pile on each toll counter; `spill` `{ t, booth: "slab" | "arch" }` (a few coins drop onto that counter).
- Test film `films/arch-c2/film.json`.

## 4. Cards (film-level, src/cards.js)
Panel and counter at x 0.06, y 0.10, w 0.6; badges at x 0.56, y 0.12. Never between y 0.64 and 0.76 (caption band).
