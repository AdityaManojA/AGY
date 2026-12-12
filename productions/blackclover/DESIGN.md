# DESIGN: "Zero Mana" (Black Clover, Asta, LitRPG style)

Slug `blackclover`. Narration and timings fixed: `stickman-engine/films/blackclover/words.json` (0.25 to 53.6 s, voice en-US-BrianNeural +14%, tightened by `films/blackclover/make_vo.py`). Film is 54.6 s. HUD cards fixed in `stickman-engine/films/blackclover/cards.json` (paste verbatim). Same glossy explainer look and captions as `films/fell` (`"look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }`). Music is the real opening song, mixed later; the film has sfx only.

Fan short: every character, prop and place is our own stickman drawing in the house style, but must be instantly recognisable to Black Clover fans (hair shape, colours, robe, giant black sword, grimoires). No logos, no official art, no text from the show except the names.

## 1. Look
Bright saturated toy-diorama fantasy-medieval world: chunky stone and timber buildings, round glossy trees, warm farmland. The anti-magic moments are black with a crimson rim light and black-red energy wisps; magic is bright (Yuno's wind is pale green swirls, grimoires glow gold). Night and dark scenes are deep blue or purple, never muddy: faces always read (fill light on actors). Game-UI panels on top as in fell.

## 2. Cast (film.json cast ids)
| id | who | look |
|---|---|---|
| `asta` | Asta, 15 | bodyH 0.9, color `#1e2436` (navy jacket), hair `astaspikes` (new), extras `collarv`, `headband` (new); later `bullsrobe` (new); face extras as needed |
| `kidasta` | Asta as a small boy | bodyH 0.62, color `#e8e2d2` (plain tunic), hair `astaspikes` |
| `babyasta`, `babyyuno` | only as the `babybasket` prop (no cast) | |
| `yuno` | Yuno, 15 | bodyH 0.98, color `#141519`, hair `yunohair` (new), extras `belt` |
| `kidyuno` | Yuno as a small boy | bodyH 0.66, color `#a68a64`, hair `yunohair` |
| `lily` | Sister Lily, the nun | bodyH 0.98, color `#1d1e24`, hat `nunveil` (new) |
| `revchi` | the thief, an ex-Magic Knight | bodyH 1.05, color `#4a3b5a`, hat `hood`, extras `robe`; face extra `stubble` |
| `yami` | Captain Yami | bodyH 1.12, color `#22242a` (dark tank top), hair `slickback` (new), face extra `stubble`, extras `bullsrobe`, `sash` (new); held prop `katana` |
| `liebe` | the devil in the grimoire | bodyH 0.78, color `#18181c`, hair `liebehair` (new: spiky white hair with two curved black ram horns), extras `devilwings`, `devtail` (new); face extra `devileyes` (new) |
| `cap1`, `cap2`, `cap3` | other squad captains (background, on the balcony) | bodyH 1.0-1.05, colors `#c9a43a`, `#7a2f2f`, `#2f5a7a`, extras `robe`, hair `sidepart`/`curly`/none, hat `crown` on none |
| `teen1`, `teen2` | other kids at the ceremony | bodyH 0.9, colors `#8a6a4a`, `#5a7a5a`, hair `tuft`/`curly` |

New pieces (C1):
- Hair `astaspikes`: messy spiky ash-blond hair (#c9c7bd, darker #9b988e accents) with a fringe and ONE long strand sticking straight up from the crown; reads from front and 3/4. Must read as Asta at first glance.
- Hair `yunohair`: messy black hair (#191a20) with long swept bangs framing the face.
- Hair `slickback`: black hair combed back, slightly messy, for Yami.
- Hair `liebehair`: spiky white hair (#eaecef) with two curved black ram horns.
- Hat `nunveil`: black nun's veil with a white band around the face.
- Body extras: `headband` (black headband with a small gold oval emblem at the front, for Asta), `bullsrobe` (a short black cape over the shoulders reaching mid-back, gold trim, a small gold bull-skull emblem on the chest clasp), `sash` (pale cloth waist sash, Yami), `devilwings` (two small black bat wings on the back), `devtail` (thin black tail with an arrow tip, gentle sway as a pure function of time).
- Held props, toggled as face-key extras the way `brush` and `candybag` are: `grimoire5` (a tattered black book, dirty, with a dark five-leaf clover on the cover, about 0.6 head diameters tall, floats beside the hand when not held), `grimoire4` (a clean gold-and-green book with a glowing four-leaf clover), `bigsword` (Asta's huge black greatsword, rough-edged, dull blade, about 2.4 head diameters long, held two-handed or resting on the shoulder; faint crimson rim), `katana` (Yami's katana in a dark sheath at the waist, or drawn), `broom` (a straw broom, for riding).
- Face extras timed via face keys like `sick`: `blackform` (a single black horn on the left side of the head, black markings across one cheek, the left eye glowing red; for Asta's Black Form), `devileyes` (red pupils on black sclera, for Liebe), `cursearms` (both forearms wrapped in black bandage-like curse marks; body-attached but timed via face keys).
- Poses, pure functions of time where they move: `pushup` (body horizontal, arms pumping), `swordready` (two-handed guard stance with the held sword angled up), `swordswing` (big two-handed overhead slash, wind-up then follow-through), `getup` (on one knee pushing up to standing), `knocked` (thrown back on the ground, leaning on one elbow), `broomride` (sitting sideways on the broom, wobbling; combine with the held broom), `fistbump` (one arm extended forward, fist closed), `handonhead` (one hand resting on someone else's head, Yami on Asta).

## 3. The `clover` set (src/sets/clover.js) and props
Zones 80 m apart, actors face +z. Every outdoor zone has scenery to the horizon; no void.
- `battle` [0,0,0]: a ruined battlefield at dusk: broken stone walls, rubble, cracked ground, a dark red sky with black clouds, drifting embers. Global anim `slash { t, at }` (a huge black crescent with a crimson rim sweeps through the air in front of the anchor, a pure function of t) and `freeze { t }` (everything in the zone stops moving: embers and wisps hold). Anchors `battle.hero`.
- `church` [80,0,0]: Hage: a small poor stone church with a wooden door, pitched roof and a little bell tower with a cross, a dirt path, farmland and fences, a few cottages; looming behind it, a COLOSSAL bleached-white demon skull with long horns half buried in the hillside, with a small stone statue of a robed wizard standing on top of the skull. Prop `babybasket` (a wicker basket on the doorstep with two swaddled babies: one with a tuft of ash-blond hair, one with a tuft of black hair). Anchors `church.door` (standing in the doorway), `church.step` (doorstep, in front of the basket), `church.yard` (open ground for the kids).
- `tower` [160,0,0]: inside the grimoire tower: a tall round stone hall, high windows with shafts of light, shelves and ledges up the walls; prop `grimoires` (a cloud of books floating high up; anim `descend { t, dur }`: books float down one by one toward the teens' raised hands; one glowing gold book (the four-leaf) sinks last toward anchor `tower.b`), anchors `tower.a`, `tower.b`, `tower.c`, `tower.d` (teens standing in a row; Asta at tower.d).
- `ruins` [240,0,0]: outside the tower at night: crumbling stone walls under a big moon, purple sky, grass. Prop `chains` (glowing purple magic chains; anim `bind { t, from, to }` (chains shoot from the anchor `ruins.thief` and wrap around the target position), `shatter { t }` (chains break into pieces)). Prop `fivebook` (the tattered black grimoire falling from the sky with a dark glow; anim `drop { t, dur, to }`, `open { t }` (it opens and a black sword hilt rises out of it)). Anchors `ruins.thief`, `ruins.yuno`, `ruins.asta`, `ruins.down` (where Asta lies knocked down).
- `arena` [320,0,0]: the Magic Knights exam arena: a sandy oval arena in an open-air stone coliseum with crowded stands (simple blocky crowd), banners in nine colours with no logos, and a raised stone balcony at the back for the captains. Prop `broomprop` (a broom floating at chest height; anim `wobble { t, dur }` and `drop { t }`). Anchors `arena.center`, `arena.land` (where Yami lands), `arena.balcony1` to `arena.balcony3` (captains on the balcony).
- `hideout` [400,0,0]: inside the Black Bulls hideout: a crooked dark wooden hall, a big round table with bottles and food, a worn sofa, candles, a large carved bull skull above the fireplace, a warm fire. Anchors `hideout.sofa`, `hideout.table`, `hideout.fire`.
- `ritual` [480,0,0]: a dark stone chamber with a glowing five-leaf clover circle on the floor, black-purple mist, floating dust. Anim `glow { t, dur }` (the circle brightens). Anchors `ritual.asta`, `ritual.liebe` (Liebe floats here, 0.4 m up).
- `skulltop` [560,0,0]: on top of the giant demon skull at sunrise: bone surface, the stone wizard statue towering behind (about 4 m tall, robed, staff raised), the whole kingdom spread out below to the horizon with a castle on a mountain far away, golden sky. Anchors `skulltop.edge` (standing near the edge, looking out), `skulltop.statue`.
Global: `slash { t, at }`, `flash { t }` (a full-zone white flash), `wisps { t, dur, at }` (black-red anti-magic wisps rising around a point).

Light presets: existing only (`exterior-sunny`, `golden-hour`, `storm`, `day-interior-window`, `outback-dusk`, `street-night`).

## 4. Cards
From cards.json: HP bar at x 0.05, y 0.04, w 0.62 for the whole film. Badges at y 0.12. Stat cards at x 0.06, y 0.13, w 0.88. Floats near Asta between y 0.40 and 0.58. Nothing between y 0.64 and 0.76 (caption band).
