# DESIGN: "Miss Unsinkable" (Violet Jessop, LitRPG style)

Slug `unsinkable`. Narration and timings fixed: `stickman-engine/films/unsinkable/words.json` (0.25 to 56.6 s, voice en-IE-EmilyNeural, tightened by `films/unsinkable/make_vo.py`). Film is 57.4 s. HUD cards are fixed in `stickman-engine/films/unsinkable/cards.json` (paste verbatim). Same glossy explainer look and captions as `films/lightning` (`"look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }`). Format from the reference reel instagram.com/reel/DgmivAHMu71.

## 1. Look
Bright saturated toy-diorama ocean liners and sea. Glossy cartoon water with small waves and foam, liners as chunky toys (black hull, white superstructure, buff funnels with black tops). Night scenes are deep blue with stars and moonlight, never muddy: faces always read (fill light on actors). Game-UI panels on top, as in lightning.

## 2. Cast (film.json cast ids)
| id | who | look |
|---|---|---|
| `violet` | Violet Jessop, stewardess, adult | bodyH 1.0, color `#2b2f3a` (black-navy dress), hair `stewbun` (new: dark brown hair in a low bun), hat `stewcap` (new: small white frilled stewardess cap), extras `apron`, `collar` |
| `littlev` | Violet as a sick child | bodyH 0.62, color `#e9e2d0` (nightgown), hair `stewbun`, face extra `sick` (new) |
| `doctor` | 1890s doctor | bodyH 1.02, color `#3a3a3a`, hat `tophat`, extras `frockcoat`, face extra moustache if one exists |
| `officer` | ship's officer (Titanic) | bodyH 1.04, color `#1d2333`, hat `officercap` (new: white-top peaked cap, black visor, gold badge), extras `buttons`, `collar` |
| `woman` | the woman on the rescue ship | bodyH 0.98, color `#7a3b4a`, hat `pouf` or `headscarf`, extras `coat` |
| `sailor1`, `sailor2` | crew / motor-boat crew | bodyH 1.0, colors `#2a3550` / `#303d5c`, hat `flatcap`, extras `collar` |

New held props (turned on as face-key extras): `brush` (the toothbrush; named `brush` because `toothbrush` is the old moustache extra) (a small bone-white toothbrush with bristles, readable at MS: sized about 0.6 head diameters long, held up in the hand like a trophy), `baby` (a swaddled baby bundle in a cream blanket with a tiny face, held in both arms at the chest), `lifebelt` (a white-and-red cork ring worn around the torso). New pose `brushteeth` (toothbrush hand at the mouth, small side-to-side scrub as a pure function of time) and `cradle` (both arms holding the baby at the chest). New face extras `sick` (pale-green cheeks, sweat drop, droopy eyes) and `wet` (water drips falling from the head and a shine on the hair, pure function of time).

## 3. The `liner` set (src/sets/liner.js) and props

Zones 80 m apart, actors face +z. Every sea zone has the sea to the horizon, a sky dome and distant clouds; no void.
- `bedroom` [0,0,0]: 1890s Argentine farmhouse bedroom: iron bed with quilt, washstand with a basin, a crucifix-free plain wall with a framed picture, a window showing golden pampas grass and a windmill; anchors `bedroom.bed` (lying/sitting point on the bed, facing +z), `bedroom.side` (floor point beside the bed for the doctor).
- `harbour` [80,0,0]: Southampton quay at day: stone quay, cranes, crates, gulls; a liner moored. Anchor `harbour.quay`.
- `open` [160,0,0]: open sea, day, no land. Props: `liner` (a big four-funnel liner, about 60 m long in toy scale, sails along x; anim `sail { t, dur, from, to }`, `list { t, dur }` (tilts bow-down and sinks slowly), opts `variant`: "olympic" (black hull, white top, buff funnels), "titanic" (same look, nameplate-free), "britannic" (white hull, green stripe, three big red crosses, buff funnels)), `warship` (grey 1900s cruiser with a ram bow; anim `sail { t, dur, from, to }`), `mine` (a spiky black sea mine bobbing; anim `blast { t }`: a white water column and orange flash, debris), `bump { t, at }` (a crunch puff and metal sparks at a point: for the Olympic and the warship meeting).
- `boatdeck` [240,0,0]: a liner's boat deck at night: rail, white davits, two lifeboats hanging, funnel base, deck lamps, sea and stars beyond; anchors `boatdeck.rail`, `boatdeck.boat` (standing point next to lifeboat 16); prop `boat16` (lifeboat with "16" on the bow, seats; anim `lower { t, dur }`).
- `nightsea` [320,0,0]: calm black-blue sea at night, stars, a pale iceberg in the distance, the stern of a sinking liner far off with lights; prop `lifeboat` (open wooden lifeboat on the water with 4 seats, actors ride it: seat names documented), anim `bob { }`.
- `rescue` [400,0,0]: deck of the rescue ship at dawn: rail, blankets, a pile of lifebelts, warm pink sunrise sky; anchors `rescue.deck`, `rescue.rail`.
- `cabin` [480,0,0]: a stewardess cabin: bunk bed, washstand with mirror, a cup holding a toothbrush (prop `cup`, anim `grab { t }` hides the toothbrush), porthole showing the sea, a hanging lamp swinging (pure function of t); the room tilts a few degrees (anim `tilt { t, dur }`); anchors `cabin.wash`, `cabin.door`.
- `stern` [560,0,0]: the Britannic's stern seen from the water at day: white hull with green stripe and red cross, two huge bronze propellers half out of the water spinning (prop `props`, anim `spin { t }`), churning white foam, a lifeboat drifting toward them (prop `driftboat`, anim `drift { t, dur, from, to }`, actors ride it), lifeboats in the water around. Anchors `stern.water` (a point in the water for a swimming actor, waist-deep look), `stern.boat`.
- `under` [640,0,0]: under the surface: blue-green water, light rays, bubbles rising, the dark keel of the hull passing above (prop `keel`, anim `pass { t, dur }`), anchor `under.float` (actor floating).
- `motorboat` [720,0,0]: a small motor launch on the sea at day picking someone up; prop `launch` (seats, anim `bob { }`, `arrive { t, dur, from, to }`); anchor `motorboat.water` (actor in water beside it).
- `sunset` [800,0,0]: a liner deck at sunset years later: rail, deck chairs, a calm golden sea; anchors `sunset.rail`, `sunset.chair`.
Global: `splash { t, at }` (white splash burst), `bubbles { t, at }`.

Light presets: existing ones only (`exterior-sunny`, `golden-hour`, `storm` for night/sea dark scenes, `day-interior-window`, `street-night`).

## 4. Cards
From cards.json: HP bar at x 0.05, y 0.04, w 0.62 for the whole film. Badges at y 0.12. Stat cards at x 0.06, y 0.13, w 0.88. Floats near Violet between y 0.40 and 0.58. Nothing between y 0.64 and 0.76 (caption band).
