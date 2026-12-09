# DESIGN: "Human Lightning Rod" (Roy Sullivan, LitRPG style)

Slug `lightning`. Narration and timings fixed: `stickman-engine/films/lightning/words.json` (0.20 to 45.30 s). Film ends at 45.90 s on a white lightning flash that cuts straight back to frame 0 (shot 1 opens on that same flash fading). Same glossy explainer look as `films/chaplin` (`"look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }`, `"cards"`, captions as arch). Format from the reference reel instagram.com/reel/DgmivAHMu71: a game HUD over the story (HP bar, item/class cards, floating damage numbers, achievement).

## 1. Look
A bright, saturated toy-diorama Shenandoah under a storm: deep teal-blue storm sky with big glossy cartoon clouds, rain streaks, wet glossy ground that reflects, warm window and lamp glows, white-violet lightning bolts with a frame-wide flash. Never dark-muddy: faces read in every shot (fill light on the actors). Game-UI panels on top: dark navy boxes, thin borders, tier colours (green common, purple cursed, gold legendary, red debuff).

## 2. Cast (film.json cast ids)
| id | who | look |
|---|---|---|
| `roy` | Roy Sullivan, park ranger | bodyH 1.05, color `#6f7a4a` (olive ranger green), hair `sidepart`, hat `rangerhat` (new), extras `collar`, `pocket`, `badge`, `belt` |
| `boss` | the Chief Ranger | bodyH 1.0, color `#5b6640`, hair `greysidepart`, hat `rangerhat`, extras `collar`, `badge`, `tie`, face extra `walrusmoustache` |
| `ranger2`, `ranger3` | co-workers | bodyH 0.97 / 1.0, colors `#6a7448` / `#77804f`, hat `rangerhat`, extras `collar`, `badge` |

## 3. New engine pieces and their names (fixed)

### C1: characters and HUD cards
Characters (src/characters/*):
- Hat `rangerhat`: the classic US park-ranger campaign hat: wide flat stiff brim, tall crown pinched into four dents at the top ("Montana peak"), tan felt `#b08a52`, dark band. Must read at WS.
- Face extra `onfire`: cartoon flames on top of the head (3 to 5 glossy orange-yellow flame tongues, flickering as a pure function of time) plus a thin grey smoke wisp rising. Works with and without a hat (with the hat, flames rise around the crown and from under the brim). Timed via face keys like `rage`.
- Face extra `singed`: soot smudges on the cheeks and forehead, a few frazzled hair spikes. Timed via face keys.
- Brows value `none` (no eyebrows), for "eyebrows, gone".
- Body extra `smoke`: grey smoke wisps rising from the chest/shoulder (pure function of time). Timed: accept it in face key `extras` too (like `rage`), or document the timed way.
- Held props `watercan` (a dented tin can of water, a small splash of water when tilted), `fishingrod` (rod, line, a small trout on the hook), `stick` (a crooked tree branch). Readable in stand, walk, run, swingstick, drink, point.
- Test film `films/light-c1/film.json`.

HUD cards (src/cards.js, add to CARD_KINDS, opt-in, existing kinds unchanged):
- `hpbar`: a persistent HUD bar, top-left. Fields `label` (e.g. "LV 1  ROY SULLIVAN"), `max` (100), `keys` [{ t, v, label? }] in FILM seconds. The value eases between keys over 0.35 s (drain from the right, a white "damage ghost" segment that lags 0.3 s behind); text "HP 72/100". Bar colour green above 50 %, amber 20 to 50 %, red below 20 %, and below 5 % the bar blinks (pure function of time). A key's `label` changes the label at that time (e.g. "LV 7  ROY SULLIVAN").
- `stat`: an item / class / achievement card. Fields `header` (small caps line, e.g. "CLASS UNLOCKED"), `title` (big, e.g. "HUMAN LIGHTNING ROD"), `tier` ("common" green #5ad16a, "cursed" purple #a36bff, "legendary" gold #e7c35a, "debuff" red #e05a4a), `lines[]` with optional `times[]` (film seconds, typed in like panel). A coloured accent bar on the left edge and a tier chip top-right; pops in with outBack.
- `float`: a floating combat number / label. Fields `text` (e.g. "-15 HP", "-1 TOENAIL", "CRIT!"), `color`, `x`, `y` (0..1 of the frame), `size` (px, default 84). Pops in (scale 0.6 to 1.15 to 1 over 0.25 s), rises 0.07 of the frame height over the card's life, fades in its last 0.35 s, thick dark outline.
- Test film includes all three.

### C2: the `shenandoah` set (src/sets/shenandoah.js, registered in src/sets/index.js) and a `storm` light preset
Actors face +z. Zones far apart (80 m). Every zone has a storm sky backdrop (big glossy clouds, teal-blue gradient), distant blue Blue Ridge mountain layers, dense cartoon conifers and oaks, wet glossy ground.
- Zone `tower` at [0, 0, 0]: a wooden fire lookout tower on a rocky ridge (cabin on stilts about 6 m up, stairs zig-zagging down), anchor `tower.base` (floor point in front of the stairs where Roy runs out, facing +z), `tower.run` (a point 4 m in front of it), prop `towerfire` anim `burn { t }` (glossy flames and smoke on the cabin from t).
- Zone `road` at [80, 0, 0]: a mountain road with a guard rail and a cliff edge on one side; prop `truck` (a 1960s park-service pickup, green with a white door shield, an open window; seat for `ride`), anims `drive { t, dur, from: [x,y,z], to: [x,y,z] }` (wheels turn, slight bounce), `stop { t }`. Anchors `road.truckside` (floor point by the driver door), `road.shoulder` (open verge for standing).
- Zone `yard` at [160, 0, 0]: a small white wooden house with a porch, a picket fence, a clothesline, and a wooden power pole with a grey transformer can; anchor `yard.lawn`; prop `transformer` anim `spark { t }` (sparks and a blue arc from the can).
- Zone `station` at [240, 0, 0]: a ranger station interior: log walls, a desk with a radio and a phone, a hat rack, a park map on the wall, a big window with the storm outside (rain on the glass); anchors `station.desk` (floor point by the desk), `station.door`. Also outside the station a porch with anchor `station.porch` (for the co-workers scene).
- Zone `pool` at [320, 0, 0]: a freshwater mountain pool with rocks, reeds and a small waterfall; anchor `pool.bank` (Roy fishing, facing +z, water in front), prop `bear` (a glossy cartoon black bear, about 1.6 m long on all fours), anims `walk { t, dur, from, to }`, `steal { t }` (rears up and snaps at the fish), `bonk { t }` (dizzy, stars), `flee { t, dur, to }`.
- Zone `hall` at [400, 0, 0]: a Guinness exhibit hall: two glass display cases on plinths, each with a ranger campaign hat with a burn hole (generic museum; no logos), gold spotlights, a velvet rope; anchor `hall.cases` (centre point between the cases).
- Global props usable in every zone:
  - `bolt`: a jagged white-violet lightning bolt from the cloud base to a point, with branches; anim `strike { t, at: [x,y,z] }` (visible 6 frames with flicker, then gone), lights the scene with a bright flash light for those frames.
  - `flash`: anim `on { t, dur }` a full-scene white light pulse (used with strike).
  - `rain`: anim `fall { }` (streaks; on by default in every zone, `hidden` turns it off).
  - `cloud`: a dark glossy storm cloud a few metres above the ground plane; `hover { at: [x,y,z] }` (bobbing there), `follow { t, dur, from, to }` (drifts from one point to another, raining under itself).
- Light preset `storm` in src/light/presets.js (new key, existing presets unchanged): teal-blue ambient, a cool key from above, warm rim, bright enough that faces and the HUD read; no muddy blacks.
- Test film `films/light-c2/film.json`.

## 4. Cards (film-level, src/cards.js)
HP bar at x 0.05, y 0.04, w 0.62 for the whole film. Strike badges at x 0.56, y 0.12. Stat cards at x 0.06, y 0.13, w 0.88. Float numbers next to Roy, between y 0.34 and y 0.58. Nothing between y 0.64 and 0.76 (caption band).
