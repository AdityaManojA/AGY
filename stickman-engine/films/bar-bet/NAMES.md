# stickman-engine Reference Card

## 1. film.json Keys (timeline.js)
| Level | Allowed Keys | Source |
|---|---|---|
| root | `slug`, `fps`, `width`, `height`, `audio`, `captions`, `cast`, `shots` | timeline.js:3-5 |
| root.audio | `vo`, `mix` | timeline.js:7-7 |
| root.captions | `font`, `lineHeightPx`, `centerY`, `fill`, `stroke`, `strokePx`, `shadowPx`, `maxWordsPerCard` | timeline.js:9-11 |
| cast.\<id\> | `species`, `body`, `bodyH`, `color`, `hair`, `hat`, `extras` | timeline.js:13-13 |
| shot | `id`, `t0`, `t1`, `set`, `setOpts`, `light`, `transitionIn`, `camera`, `actors`, `props`, `fx`, `sfx` | timeline.js:15-18 |
| transitionIn | `type`, `frames`, `dir`, `ease`, `opts` | timeline.js:24-24 |
| camera | `move`, `mm`, `arrive`, `to`, `drift`, `revealFrom`, `snapAt`, `shake`, `follow`, `targetId` | timeline.js:26-29 |
| camera.arrive | `from`, `frames`, `ease` | timeline.js:30-30 |
| camera.to / arrive.from | `pos`, `target`, `mm`, `roll` | timeline.js:31-31 |
| actor | `id`, `at`, `offset`, `scale`, `poses`, `faces`, `talk`, `impacts`, `leaps`, `holds`, `hatKnocks`, `travel`, `ride` | timeline.js:33-36 |
| actor.poses[] | `t`, `pose` | timeline.js:38-38 |
| actor.faces[] | `t`, `eyes`, `brows`, `mouth`, `extras` | timeline.js:39-39 |
| prop | `id`, `anim` | timeline.js:40-40 |
| prop.anim[] | `t`, `do`, `dur`, `n`, `to`, `at`, `from`, `area`, `radius`, `target`, `path`, `on` | timeline.js:41-41 |
| sfx[] | `t`, `name`, `gain` | timeline.js:42-42 |
| camera.drift | `push`, `orbitDeg`, `rollDeg`, `pedestal`, `truck`, `follow`, `targetId`, `snapAt`, `snapMm`, `revealFrom`, `shake` | rig.js:117 |

## 2. Sets: setOpts & Anchors (`harbour`, `office-desk`, `hall`, `placeholder`, `outback`, `desk-props`, `street`, `bar`)
### outback
| setOpts Key | Default / Type | Source |
|---|---|---|
| `board` | string or `'none'` (def `'DAY 1'`) | outback.js:859 |
| `posters` | array of `{ at, text, kind }` | outback.js:893 |
| `flock` | `{ count, area, behaviour, seed }` | outback.js:941 |

| Anchor | [x, y, z] | Source |
|---|---|---|
| `field.centre` | `[0, 0, 0]` | outback.js:303 |
| `field.gunPos` | `[0, 0, 12]` | outback.js:304 |
| `field.edge` | `[14, 0, 4]` | outback.js:305 |
| `fence.post1` | `[-10.5, 0, -12]` | outback.js:306 |
| `fence.post2` | `[-3.5, 0, -12]` | outback.js:307 |
| `fence.post3` | `[3.5, 0, -12]` | outback.js:308 |
| `fence.post4` | `[10.5, 0, -12]` | outback.js:309 |
| `farmhouse.door` | `[6, 0, -29.5]` | outback.js:310 |
| `dam.bank` | `[-26, 0.75, 10.5]` | outback.js:311 |
| `dam.water` | `[-26, -0.35, 4]` | outback.js:312 |
| `road.start` | `[-48, 0, 22]` | outback.js:313 |
| `road.bend` | `[0, 0, 16]` | outback.js:314 |
| `road.end` | `[48, 0, 4]` | outback.js:315 |
| `board.pos` | `[3.5, 0, 8.5]` | outback.js:316 |
| `truck.park` | `[18, 0, 11.5]` | outback.js:317 |

### desk-props
| setOpts Key | Default / Type | Source |
|---|---|---|
| `item` | `'newspaper'`, `'tally'`, `'letter'` (def `'newspaper'`) | deskProps.js:7 |
| `headline` | string (newspaper) | deskProps.js:993 |
| `birds` | number (tally, def `986`) | deskProps.js:1045 |
| `bullets` | number (tally, def `9860`) | deskProps.js:1046 |

| Anchor | [x, y, z] | Source |
|---|---|---|
| `item.centre` | `[0, 0.03, 0.04]` | deskProps.js:1481 |
| `item.top` | `[0, 0.03, -0.36]` | deskProps.js:1482 |
| `lamp` | `[-0.58, 0.45, -0.38]` | deskProps.js:1483 |

### office-desk
| setOpts Key | Default / Type | Source |
|---|---|---|
| `paperTitle` | string | inserts.js:127 |
| `paperLines` | array of string or `{ text, px, y, color }` | inserts.js:127 |
| `stampText` | string (def `'INSURED'`) | inserts.js:182 |

| Anchor | [x, y, z] | Source |
|---|---|---|
| `desk.center` | `[0, 0.02, 0.05]` | inserts.js:399 |
| `desk.stamp` | `[0.02, 0.025, 0.19]` | inserts.js:400 |

### hall
| setOpts Key | Default / Type | Source |
|---|---|---|
| `scrollText` | string (`\n` splits lines) | inserts.js:664 |
| `bannerText` | string (optional) | inserts.js:739 |

## 3. Props & Animations
| Set | Prop ID | Anim `do` | Source |
|---|---|---|---|
| outback | `flock` | (see Flock) | outback.js:976 |
| outback | `lewisGun`, `lewisGun2` | `jam`, `fire` | warProps.js:179 |
| outback | `truck` | `drive`, `bounce`, `park` | warProps.js:384 |
| outback | `casings` | `pile` | warProps.js:552 |
| outback | `ammo`, `wrench` | — | outback.js:956 |
| desk-props | `newspaper`, `tally`, `letter`, `lamp` | `flip`, `spin`, `countBirds`, `countBullets`, `draw`, `ring` | deskProps.js:849 |
| office-desk / hall | `policy`, `stamp`, `wipeCrate`, `scroll`, `lectern`, `banner` | `slam`, `wipe`, `unroll` | inserts.js:337 |

## 4. Flock (flock.js)
| Behaviour | Source |
|---|---|
| `graze` | flock.js:458 |
| `stand` | flock.js:458 |
| `peck` | flock.js:458 |
| `walk` | flock.js:476 |
| `run` | flock.js:483 |
| `scatter` | flock.js:503 |
| `charge` | flock.js:512 |
| `stare` | flock.js:521 |
| `fall` | flock.js:555 |

## 5. Light Presets (light/presets.js)
`exterior-sunny`, `canteen-spotlight`, `day-interior-window`, `outback-noon`, `outback-dusk`, `street-day`, `street-dusk`, `street-night`, `bar-warm` (presets.js:5-15)

## 6. Characters (Character.js, Emu.js, poses.js, faces.js, hairHatsProps.js)
| Category | Values | Source |
|---|---|---|
| `species` | `human` (default), `emu` | Character.js:91 |
| `hat` | `tophat`, `flatcap`, `slouchhat`, `strawhat`, `copcap`, `fedora` | hairHatsProps.js:48-199 |
| `hair` | `sidepart`, `greysidepart`, `tuft` | hairHatsProps.js:233-252 |
| `extras` (body) | `collar`, `collarv`, `suit`, `coat`, `tie`, `buttons`, `pocket`, `belt`, `badge`, `braces`, `bandolier`, `binoculars`, `medals`, `robe`, `sleeves`, `apron` | hairHatsProps.js:308-494 |
| Human `poses` | `stand`, `handonhip`, `armscrossed`, `point`, `shrug`, `wave`, `holdpurse`, `tipcoins`, `holdpaper`, `readpaper`, `slamlectern`, `carrycrate`, `stackcrate`, `paintbrush`, `armswide`, `climbladder`, `sit`, `aimgun`, `salute`, `shout`, `hammer`, `binocularsup`, `walk`, `run`, `stomp`, `punch`, `swingstick`, `grabhead`, `tiphat`, `cheer`, `gavel`, `sternpoint`, `drink`, `slapcounter`, `pilot`, `tiptoe`, `hiccup`, `jawdrop`, `wipeglass` | poses.js:36-194 |
| Emu `poses` | `stand`, `walk`, `run`, `peck`, `flap`, `tumble`, `stand` | Emu.js:624 |
| Human `faces.eyes` | `dot`, `smug`, `wide`, `happy`, `squint`, `side`, `sleep` | faces.js:104-179 |
| Human `faces.brows` | `flat`, `raised`, `angryv`, `worried`, `oneup` | faces.js:194-234 |
| Human `faces.mouth` |  | faces.js:1-1 |
| Human `faces.extras` | `blush`, `moustachecurl`, `sunglasses`, `walrusmoustache`, `roundglasses` | faces.js:376-495 |
| Emu `faces.eyes` | `dot`, `wide`, `narrow`, `side` | Emu.js:458 |
| Emu `faces.brows` | `none`, `angry`, `raised` | Emu.js:502-515 |
| `talk`, `impacts`, `leaps`, `holds` | shot-relative arrays | main.js:107-117 |

## 7. Camera & Transitions (rig.js, timeline.js, transitions.js)
| Move Preset | arriveFrames | Default drift | Source |
|---|---|---|---|
| `pushIn` | 12 | `{"push":0.06,"orbitDeg":0,"rollDeg":2,"pedestal":0,"truck":0}` | rig.js:80 |
| `pullOut` | 12 | `{"push":-0.08,"orbitDeg":0,"rollDeg":-2,"pedestal":0,"truck":0}` | rig.js:81 |
| `orbit` | 12 | `{"push":0.04,"orbitDeg":8,"rollDeg":2,"pedestal":0,"truck":0}` | rig.js:82 |
| `crane` | 14 | `{"push":-0.04,"orbitDeg":0,"rollDeg":1.5,"pedestal":0.25,"truck":0}` | rig.js:83 |
| `truck` | 12 | `{"push":0.03,"orbitDeg":0,"rollDeg":1,"pedestal":0,"truck":0.3}` | rig.js:84 |
| `pedestal` | 12 | `{"push":0.03,"orbitDeg":0,"rollDeg":1,"pedestal":0.25,"truck":0}` | rig.js:85 |
| `track` | 12 | `{"push":0.04,"orbitDeg":0,"rollDeg":1.5,"pedestal":0,"truck":0}` | rig.js:86 |
| `followObject` | 12 | `{"push":0.05,"orbitDeg":0,"rollDeg":2,"pedestal":0,"truck":0}` | rig.js:87 |
| `revealPullback` | 0 | `{"push":-0.06,"orbitDeg":0,"rollDeg":2,"pedestal":0,"truck":0}` | rig.js:88 |
| `whip` | 6 | `{"push":0.05,"orbitDeg":0,"rollDeg":2,"pedestal":0,"truck":0}` | rig.js:89 |
| `snapZoom` | 10 | `{"push":0.04,"orbitDeg":0,"rollDeg":1,"pedestal":0,"truck":0}` | rig.js:90 |

| Transition `type` | Default `frames` | Source |
|---|---|---|
| `open` | 0 | timeline.js:21 |
| `cut` | 0 | timeline.js:21 / transitions.js:4-10 |
| `dissolve` | 8 | timeline.js:21 / transitions.js:4-10 |
| `wipeForeground` | 6 | timeline.js:21 / transitions.js:4-10 |
| `whip` | 6 | timeline.js:21 / transitions.js:4-10 |
| `continuous` | 0 | timeline.js:21 / transitions.js:4-10 |

## 8. Sound Effect Names (tools/audio/synth.py:546-575)
`coins`, `groan`, `bubbles`, `gull`, `thud`, `creak`, `stampSlam`, `paper`, `flutter`, `horn`, `whoosh`, `slam`, `brush`, `drip`, `rustle`, `slideWhistle`, `splash`, `sting`, `machineGunBurst`, `gunJam`, `truckEngine`, `truckBounce`, `emuBoom`, `emuRun`, `chalk`, `wrench`, `crowdMurmur`, `newspaperSpin`

## 9. Framing Heights
| Subject | Metric | Value (m) | Source |
|---|---|---|---|
| Human | Head diameter | `0.50` | Character.js:31 |
| Emu | Head centre above feet (stand) | `1.69` | Emu.js:612 |
## 10. Straw-hat additions (hand-collected from the code; use exactly these)
### street (src/sets/street.js)
| setOpts key | values | source |
|---|---|---|
| `time` | `day`, `dusk`, `night` (pair with light `street-day`, `street-dusk`, `street-night`) | street.js:751 |
| `signs` | `{ key: text }` overrides | street.js:752 |
| `board` | text on a board at `board.pos`, or omit | street.js:1179 |
| `crowd` | createCrowd opts (below); the crowd exists only if this key is set | street.js:1215 |
| `hats` | `{ seed, area, radius }`; loose hats exist only if this key is set (use `{}` at least) | street.js:1221 |

Anchors: `bend.centre` [0,0,0], `bend.door` [5.8,0.16,-4], `bend.corner` [-4.6,0.16,-12], `bend.cart` [-3.2,0,4.5], `docks.centre` [100,0,0], `docks.pier` [100,0.35,-10], `bridge.road` [108,0,8], `bridge.car` [105,0,5], `avenue.centre` [0,0,-100], `avenue.far` [0,0,-124], `avenue.sign` [9.4,0.16,-92], `avenue.lamp` [-9.3,0.16,-96], `station.door` [100,0.9,-98], `station.steps` [100,0.45,-96], `board.pos` [4.4,0.16,2.5]  (street.js:762-776)

Props (film.json props: `{ "id": ..., "anim": [ { "t": s, "do": name, ... } ] }`):
| set | id | `do` | fields | source |
|---|---|---|---|---|
| street | `car` | `brake`, `honk` | `t` | street.js:616,633 |
| street | `crowd` | `mill`, `surge`, `charge`, `brawl`, `flee`, `cheer`, `stare` | `t`, `target` (anchor) | crowd.js:451-533 |
| street, hall | `hats` | `fly` | `t`, `n` (12), `dur` (1.2), `from` (anchor) | looseHats.js:255 |
| street, hall | `hats` | `rain` | `t`, `n` (24), `dur` (2.0), `area` (anchor), `radius` (4.0); lands at the anchor's height | looseHats.js:256 |
| street, hall | `hats` | `pile` | `t`, `n` (20), `dur` (1.5), `at` (anchor), `radius` (1.15) | looseHats.js:257 |
| desk-props | `calendar` | `flip` | `t`, `to` (text) | deskProps.js:966 |
| hall | `gavel` | `slam` | `t` | inserts.js:787 |

createCrowd opts: `{ count (0-1200), area (anchor), radius (6), behaviour (start), seed, mix: { strawhat, flatcap, copcap, bare }, target (anchor) }` (crowd.js:241-262).

### desk-props setOpts additions
`calendar` (start text, e.g. "SEPT 15"), `headline` (newspaper, 2 lines max), `paper` (masthead).

### hall setOpts additions
`nameplate` (text on the brass plate on the lectern front), `scroll: false` (hides the scroll), `hats: {}` (enables loose hats). Extra anchor `hall.lectern.top` [-0.15,1.25,-0.35] for a hat `rain` with `n` 1, `radius` 0.

## 11. Bar-bet additions (hand-collected from the code; use exactly these)
Full spec: productions/bar-bet/DESIGN.md section 3. Working examples: films/bb-e1, bb-e2, bb-e3 film.json.

### street: new zones (street.js), light street-night, setOpts time night
Anchors: `heights.centre` [-120,0,0], `heights.bar` [-110.8,0.16,-8] (bar door, neon BAR above it at y 4.4), `heights.land` [-120,0,-2], `heights.approach` [-120,25,-62], `heights.sign` [-114.4,0.16,-14]; the heights avenue runs along z from 32 to -72, closed by buildings at z -76 and 36. `field.gate` [-162,0,-142], `field.plane` [-144,0,-138], `field.plane2` [-132,0,-138], `field.hangar` [-140,0,-154] (sign TETERBORO), `field.runway` [-140,0,-110]. `river.centre` [0,120,140] (in the air), `river.nj` [-95,0,140], `river.manhattan` [95,0,140]. `avenue.land` [0,0,-92].
setOpts `plane`, `plane2`: createPlane opts `{ at (anchor or [x,y,z]), heading (deg), variant "140"|"120", seed }`; a plane exists only if its key is set. Defaults: plane at field.plane, plane2 at field.plane2 variant 120.

### plane props (plane.js): ids `plane`, `plane2`
| do | fields |
|---|---|
| `taxi` | `t`, `dur`, `to` (anchor or [x,y,z]) |
| `fly` | `t`, `dur`, `path` [[x,y,z], ...] |
| `land` | `t`, `dur`, `from` [x,y,z], `at` (anchor); touchdown at 55 % of dur with sparks, stops at `at` |
| `wobble` | `t`, `dur` (adds to the others) |
| `engine` | `t`, `on` |

### actor key `ride`
`"ride": { "prop": "plane" | "plane2", "seat": "pilot" }`: the actor sits in the pilot seat and follows the plane; pose pilot is applied. `at` is ignored while riding.

### characters
hat `fedora`; extras `apron`, `mug` (held in the right hand); poses `drink`, `slapcounter`, `pilot`, `tiptoe`, `hiccup`, `jawdrop`, `wipeglass`.

### bar set (bar.js), light `bar-warm`
Anchors: `bar.counter` [0,0,-2.55] (barman side), `bar.stool1` [-1.2,0.72,-0.82], `bar.stool2` [-0.4,0.72,-0.82], `bar.stool3` [0.4,0.72,-0.82] (seat height), `bar.door` [-2.2,0,3.6], `bar.window` [1.2,0,3.6], `bar.calendar` [2.55,1.95,-3.84]. setOpts `calendar` (start text, default "1956"), `neon` (default true). Props `calendar` (`flip` { t, to }), `coins` (`drop` { t, n }), `mugs`.

### desk-props items `map` and `clock` (light exterior-sunny)
`item: "map"`: anim `draw` { t, dur } on prop `map`. `item: "clock"`, setOpts `clock: "3:00"`: anim `ring` { t, dur } on prop `clock`. Clock camera that works: pos [0.05,0.4,1.0], target [0,0.19,0.04], 45 mm.

### office-desk
setOpts `stampText` (e.g. "$100 FINE"), `paperTitle` (e.g. "CITATION: T. FITZPATRICK"), `paperLines` (array of strings). Keep the stamp imprint fully in frame: frame it wider than 40 mm at 0.8 m.
