# DESIGN: "Toilet Break" (Black Clover hook reel, In This World format)

Slug `bc-toilet`. Narration fixed: `stickman-engine/films/bc-toilet/words.json` (0.25 to 41.0 s; each word has `who`: asta narrator, yami lines). Film is 42.0 s. Cards fixed in `films/bc-toilet/cards.json` (paste verbatim). Look and captions exactly as `films/blackclover` (`"look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }`). Music: the real opening song, mixed later; sfx only in the film. Script: productions/blackclover/HOOK_SCRIPTS.md section B.

FRAMING RULE (the user's main note): no character may be buried in a wall, door, prop or the floor, and no character is cut by the frame edge except in a deliberate close-up of one face. Every person in a shot is fully inside the frame with margin.

## 1. Cast (reuse the Black Clover pieces from films/blackclover)
| id | look |
|---|---|
| `asta` | as films/blackclover: bodyH 0.9, color #1e2436, hair astaspikes, extras collarv, headband, bullsrobe; later `gloves` (new) |
| `yami` | as films/blackclover: bodyH 1.12, color #22242a, hair slickback, face extra stubble, extras bullsrobe, sash; held katana; held `newspaper` (new) |
| `noelle` | Noelle: bodyH 0.92, color #5c3a78 (purple dress), hair `twintails` (new: long silver #d5dbe5 twin high pigtails with centre bangs), extras bullsrobe |
| `magna` | Magna: bodyH 1.0, color #2a2a30, hair `pompadour` (new: tall blond #e8c84a pompadour with shaved sides), face extra sunglasses, extras bullsrobe |
| `bull1`, `bull2` | other squad members in the queue: bodyH 0.95-1.05, colors #6a4a3a, #3a5a6a, hair tuft / curly, extras bullsrobe |

New pieces (C1): hair `twintails`, `pompadour`; held props toggled as face-key extras like `bigsword`: `newspaper` (a folded grey newspaper with printed lines, held open in one hand), `gloves` (bright yellow rubber gloves to the elbow, a body-attached extra timed by face keys), `scrubbrush` (a toilet brush held in the gloved hand); poses `onehandslash` (one arm swings the held katana in a fast flat slash while the other hand stays raised holding the newspaper; pure function of time), `scrub` (kneeling, one arm scrubbing back and forth), `castspell` (both hands thrust forward, for Noelle and Magna).

## 2. Set additions: three new zones in src/sets/clover.js (same file, same exports; existing zones untouched)
- `corridor` [640,0,0]: a crooked dark-wood hideout corridor with candles, a rug and portraits; at the back wall, the bathroom door (prop `bathdoor`: a sturdy wooden door with a hand-painted sign reading "DO NOT DISTURB" and a small bull skull; anim `blast { t }` (the door flies toward camera and away, spinning, leaving an open doorway with steam pouring out), `wreck { t }` (from t, the doorway and the wall around it are a smashed hole with broken planks; steam)). Steam wisps from the doorway after blast (pure function of time). Anchors `corridor.q1` to `corridor.q5` (a queue standing in a line toward the door, q1 nearest the door), `corridor.door` (standing in the doorway, in front of the door slab, never inside it), `corridor.front` (open floor near camera).
- `yard` [720,0,0]: outside the Black Bulls hideout: the crooked multi-storey gothic hideout building behind, a grassy yard, a forest edge, and a big round green hill rising behind the hideout. Prop `golem` (a huge stone golem about 6 m tall, mossy rock blocks, glowing eyes; anims `walk { t, dur, from, to }`, `punch { t }` (one arm swings forward), `split { t }` (a clean diagonal cut: the upper half slides off and both halves fall apart, dust)). Prop `hill`: anim `split { t }` (the hill gets the same diagonal cut and its top slides down a little, dust). Anchors `yard.yami` (in front of the hideout door), `yard.asta`, `yard.noelle`, `yard.magna`, `yard.golem` (where the golem stands, about 9 m from yard.yami).
- `toiletroom` [800,0,0]: a long bathroom with tiled walls and floor: a huge pile of about 40 toilets stacked high (a comic mountain), a mop bucket, a single dangling lamp. Anchors `toiletroom.scrub` (kneeling spot in front of the pile), `toiletroom.door` (where Yami stands, behind, arms crossed).
Global anim `rift { t, at, from, to }`: a thin pitch-black crack in the air drawn from `from` to `to` (offsets from `at`) over 4 frames, with a faint violet rim, then it widens slightly and fades over 1 s (Dimension Slash). Reuse `slash`, `flash`, `wisps`.
