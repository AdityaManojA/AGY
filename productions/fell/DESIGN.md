# DESIGN: "The Girl Who Fell" (Juliane Koepcke, LitRPG style)

Slug `fell`. Narration and timings fixed: `stickman-engine/films/fell/words.json` (0.25 to 54.9 s, voice en-GB-LibbyNeural, tightened by `films/fell/make_vo.py`). Film is 55.8 s. HUD cards fixed in `stickman-engine/films/fell/cards.json` (paste verbatim). Same glossy explainer look and captions as `films/unsinkable` (`"look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }`).

## 1. Look
Bright saturated toy-diorama rainforest: chunky glossy trees with big buttress roots, round leaf clusters, ferns, hanging vines, brown-green rivers with foam, light shafts. The storm and falling scenes are deep blue-grey with lightning flashes, never muddy: faces always read (fill light on actors). Game-UI panels on top as in unsinkable. The deaths are never shown: no bodies, no wreck with people; the plane breaking up is seen from outside, far, as a toy.

## 2. Cast (film.json cast ids)
| id | who | look |
|---|---|---|
| `juliane` | Juliane, 17 | bodyH 0.95, color `#8fc1e3` (light blue sleeveless dress), hair `blondebob` (new), face extra `roundglasses` until she loses them; extras `collarv` |
| `littlej` | Juliane as a child at the station | bodyH 0.68, color `#e8b04a`, hair `blondebob` |
| `julold` | Juliane today, biologist | bodyH 0.97, color `#5f7a52` (field shirt), hair `greybob` (new), face extra `roundglasses`, extras `pocket`, `sleeves` |
| `father` | her father, zoologist | bodyH 1.04, color `#a08a5a` (khaki), hat `rangerhat`, extras `pocket`, `belt`, face extra `beard` |
| `mother` | her mother, ornithologist | bodyH 1.0, color `#6b5a7a`, hair `curly`, extras `binoculars`, `cardigan` |
| `worker1`, `worker2` | forest workers | bodyH 1.0 / 1.02, colors `#c46a3a` / `#4a6a8a`, hat `strawhat`, extras `sleeves` |
| `pass1`, `pass2` | other passengers (background, seated) | bodyH 1.0, colors `#7a3b4a` / `#3a4a3a`, hats `fedora` / none, hair `sidepart` |

New pieces (C1): hair `blondebob` (shoulder-length light-blonde #e6c87a bob with a side fringe, reads from front and 3/4), hair `greybob` (same shape, silver-grey #cfcac0); held prop `candybag` (a small white paper bag with red stripes and two wrapped candies peeking out, about 0.5 head diameters tall, held up at chest height; face-key extra like `brush`); held prop `fuelcan` (a small red metal jerrycan held tilted, with a thin stream of liquid pouring as a pure function of time; face-key extra); held prop `net` (a butterfly net on a long pole, for julold/father); face extras `bruised` (one swollen purple eye half closed, a small plaster on the forehead), `seatbelt` (a lap belt strap across the waist, for when she sits in the seat row). Poses: `wade` (walking slowly with arms held out for balance, pure function of time), `pour` (one hand tilting the held can over the other forearm held out), `holdup` (one hand raising a held item high, like a trophy), `clutchshoulder` (right hand gripping left shoulder, wince), `float` (arms out to the sides, lying back as if drifting in water; pure function of time). Reuse `wet` and `sick` face extras.

## 3. The `jungle` set (src/sets/jungle.js) and props
Zones 80 m apart, actors face +z. Every outdoor zone has dense rainforest walls or sky to the horizon; no void.
- `sky` [0,0,0]: high in a storm sky: dark blue-grey clouds, rain streaks, lightning flashes, the green rainforest canopy far below. Prop `seatrow` (a row of three blue airliner seats on a frame with lap belts; actor rides seat `seat1` (and `seat2`, `seat3`); anim `fall { t, dur }`: the row tumbles slowly (spin and wobble) while clouds stream upward past it and the canopy grows nearer, all pure functions of tRel; the seat row stays near the zone origin so cameras can frame it). Anchors `sky.row`.
- `station` [80,0,0]: the Panguana research station at day: a wooden stilt hut with a palm-thatch roof and a porch, a lab table with specimen jars, a butterfly net, a hand-painted sign "PANGUANA", a clear stream beside it, giant trees, parrots (flock or simple flying birds), butterflies. Anchors `station.porch`, `station.table`, `station.bank` (standing point on the stream bank).
- `cabin` [160,0,0]: inside a 1970s propliner cabin: two rows of seats with headrest covers, oval windows (storm outside, lightning flash anim `flash { t }` lights the windows), overhead racks with wrapped Christmas parcels; anims `shake { t, dur }` (the whole cabin jolts). Anchors `cabin.seatA` (window seat, actor uses pose sit) and `cabin.seatB` (aisle seat beside it), `cabin.rowFront` (two seats in front for passengers).
- `stormair` [240,0,0]: outside in the storm: a four-engine turboprop airliner (Lockheed Electra-like: low straight wing, four propeller engines, round nose, livery white with a stripe, no airline name), prop `airliner`, anims `fly { t, dur, from, to }`, `strike { t }` (a bright zig-zag lightning bolt hits the right wing, a white flash, then a small fire on the wing), `breakup { t }` (the right wing separates and drifts away, the fuselage pitches nose-down, small pieces scatter; toy-like, no people visible).
- `floor` [320,0,0]: the jungle floor under the canopy: huge buttress roots, ferns, vines, fallen leaves, shafts of green-gold light, mist; the seat row lying tipped in the ferns (prop `wreckseat`, actor sits on it at anchor `floor.seat`); scattered wrapped Christmas parcels; prop `candy` (a striped paper bag on the ground; anim `pick { t }` hides it). Anchors `floor.seat`, `floor.stand`.
- `stream` [400,0,0]: a narrow jungle stream between ferns and roots, rocks, dragonflies; anchor `stream.wade` (actor standing in the water, surface at knee to thigh height; the water surface cuts the actor).
- `river` [480,0,0]: a wide brown river with sandbanks and jungle walls on both banks, floating logs, a caiman's eyes and snout poking out far off (cute, not scary); anchors `river.swim` (actor waist-deep, water surface cuts them at the waist), `river.bank` (standing point on a sandbank). Prop `canoe` (a long wooden dugout canoe with a small outboard motor; seats `c1`, `c2`, `c3`; anims `bob { }`, `arrive { t, dur, from, to }`, `leave { t, dur, from, to }`).
- `hut` [560,0,0]: a small palm-thatch shelter on stilts on the river bank at dusk, a tied-up dugout, a crate, a red fuel can on the floor (prop `fuelcan` which hides when an actor holds the can: anim `take { t }`); anchors `hut.floor` (sitting/standing point under the roof), `hut.bank`, `hut.path` (where workers walk in from the jungle).
Global: `splash { t, at }`, `flash { t }` (a full-zone lightning flash).

Light presets: existing only (`exterior-sunny`, `golden-hour`, `storm`, `day-interior-window`, `outback-dusk`, `street-night`).

## 4. Cards
From cards.json: HP bar at x 0.05, y 0.04, w 0.62 for the whole film. Badges at y 0.12. Stat cards at x 0.06, y 0.13, w 0.88. Floats near Juliane between y 0.40 and 0.58. Nothing between y 0.64 and 0.76 (caption band).
