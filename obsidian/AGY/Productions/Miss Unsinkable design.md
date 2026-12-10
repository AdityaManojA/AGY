---
tags: [agy]
source: "D:\Projects\AGY\productions\unsinkable\DESIGN.md"
up: "[[AGY]]"
---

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


# SHOTLIST: "Miss Unsinkable" (57.4 s, 29 shots)

Times are FILM seconds; each shot's t1 is the next shot's t0. Cuts sit 2 to 4 frames before the word named. Set `liner` everywhere. Cards come from `films/unsinkable/cards.json` (verbatim). Actions land 2 to 4 frames before their word.

| # | t0 | t1 | on word | zone / light | picture | actions (film s) |
|---|---|---|---|---|---|---|
| 1 | 0.00 | 4.45 | November | stern / exterior-sunny | HOOK. MS-WS from low over the water: violet (lifebelt, face wet, eyes wide) in the driftboat, drifting toward the two huge spinning propellers that fill the top of frame; foam churning. Frame 0 already reads: boat, propellers, Violet, HP bar low. | props spin 0; driftboat drift 0 to 4.45 toward the props; face fear keys 3/s; at 2.9 "sucked" a small camera shake |
| 2 | 4.45 | 5.60 | I (can't swim) | stern / exterior-sunny | CU violet in the boat, swim pose half up, wet, mouth open | face changes |
| 3 | 5.60 | 7.20 | And (third shipwreck) | open / exterior-sunny | WS britannic listing in the sea, smoke, lifeboats around | britannic list 5.6 |
| 4 | 7.20 | 8.80 | Let's (go back) | sunset / golden-hour | dissolve: violet adult at the rail turns to camera and points back over her shoulder (rewind gag); HP bar refills to 100, label LV 1 | point at 7.4 |
| 5 | 8.80 | 11.00 | Argentina | bedroom / day-interior-window | WS the bedroom, the window with golden pampas and the windmill; push in | camera pushIn |
| 6 | 11.00 | 14.20 | I (was a sick) | bedroom / day-interior-window | MS littlev in bed, face sick; doctor at bedroom.side shakes his head at 12.5 ("Doctors"), holds up a hand | doctor shrug 12.5 |
| 7 | 14.20 | 15.45 | I (lived anyway) | bedroom / day-interior-window | MS littlev sits up, cheer, sick extra gone, big grin; doctor jawdrop | cheer 14.3 |
| 8 | 15.45 | 17.60 | I (grew up) | harbour / exterior-sunny | WS quay, the olympic moored; violet adult in uniform walks to it, gulls | walk 15.5 to 17.4 |
| 9 | 17.60 | 19.95 | 1911 | open / exterior-sunny | WS olympic sailing; the warship enters from the side | olympic sail, warship sail |
| 10 | 19.95 | 21.00 | rams | open / exterior-sunny | MS-WS the warship's ram hits the olympic's side, bump with sparks; camera shake | bump 20.0 |
| 11 | 21.00 | 22.20 | Nobody | harbour / exterior-sunny | MS violet on the quay, shrug, unbothered face | shrug 21.1 |
| 12 | 22.20 | 24.85 | 1912 | open / exterior-sunny | WS titanic sailing, slow drift | titanic sail |
| 13 | 24.85 | 25.90 | The (Titanic) | nightsea / storm | WS the far sinking liner lights tilting by the iceberg | (set dressing) |
| 14 | 25.90 | 28.10 | An (officer) | boatdeck / storm | MS officer hands violet the baby beside boat16; violet cradle from 28.0 ("baby") | officer point 26.4 ("lifeboat"); baby appears on violet at 28.0, cradle |
| 15 | 28.10 | 29.75 | On (the rescue ship) | nightsea / storm | MS violet in the lifeboat, cradle with baby, iceberg behind, stars | lifeboat bob |
| 16 | 29.75 | 31.60 | a (woman grabs) | rescue / golden-hour | MS rescue deck at dawn: woman grabs the baby from violet at 30.1 and runs off right | woman grab 30.05, run 30.4 to 31.6; violet's baby gone at 30.1 |
| 17 | 31.60 | 33.05 | Not (one word) | rescue / golden-hour | CU violet jawdrop, then annoyed squint | face keys |
| 18 | 33.05 | 36.40 | And (I'd lost) | rescue / golden-hour | MS violet at the rail holding up an empty hand, sad; at 34.7 ("friends") sailor1 and sailor2 point and laugh | laugh 34.7 |
| 19 | 36.40 | 40.70 | 1916 | open / exterior-sunny | WS the britannic sailing (white, green band, red crosses); slow push | britannic sail |
| 20 | 40.70 | 41.50 | A (German mine) | open / exterior-sunny | MS mine blast against the britannic's hull; shake | mine blast 40.78 |
| 21 | 41.50 | 44.20 | This (time) | cabin / day-interior-window | MS cabin tilting; violet runs in, grabs the toothbrush from the cup at 43.3 ("toothbrush") and holds it high like a trophy | cabin tilt 41.5; run 41.6 to 42.6; cup grab 43.3, toothbrush in hand from 43.3 |
| 22 | 44.20 | 45.35 | Then (the propellers) | stern / exterior-sunny | WS stern, props spinning, the driftboat with violet sliding toward them | props spin, driftboat drift |
| 23 | 45.35 | 46.20 | I (jump) | stern / exterior-sunny | MS violet jump pose from the boat, splash at 45.9 | jump 45.4; splash 45.9 |
| 24 | 46.20 | 47.60 | My (head) | under / storm | MS under water: violet float in lifebelt, the keel passes overhead and hits at 46.9 ("keel"), stars; bubbles | keel pass 46.2; face dizzy 46.9 |
| 25 | 47.60 | 49.10 | A (motor boat) | motorboat / exterior-sunny | MS the launch arrives; sailor1 reaches down; violet wet, swim, relieved | launch arrive 47.6; reach 48.2 |
| 26 | 49.10 | 50.70 | Thirty | open / exterior-sunny | WS the britannic sinking bow first, lifeboats around, sombre | britannic list |
| 27 | 50.70 | 52.70 | I (went back) | harbour / exterior-sunny | WS violet, older, walks up to a liner again, toothbrush in apron pocket not needed | walk |
| 28 | 52.70 | 54.40 | They (called me) | sunset / golden-hour | MS violet at the rail at sunset, proud, hands on hips | handonhip |
| 29 | 54.40 | 57.40 | Honestly | sunset / golden-hour | MCU violet shrugs at 54.6, then brushteeth from 55.4 with a satisfied face to the end | shrug 54.5; brushteeth 55.35 |


