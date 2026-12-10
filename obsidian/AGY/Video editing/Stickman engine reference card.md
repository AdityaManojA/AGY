---
tags: [agy]
source: "D:\Projects\AGY\stickman-engine\films\emu-war\NAMES.md"
up: "[[AGY]]"
---

Part of [[AGY]] > Video editing. Copied from `D:\Projects\AGY\stickman-engine\films\emu-war\NAMES.md`; the repo copy is the live one.

# stickman-engine Reference Card

## 1. film.json Keys (timeline.js)
| Level | Allowed Keys | Source |
|---|---|---|
| root | `slug`, `fps`, `width`, `height`, `audio`, `captions`, `cast`, `shots` | timeline.js:3-5 |
| root.audio | `vo`, `mix` | timeline.js:7 |
| root.captions | `font`, `lineHeightPx`, `centerY`, `fill`, `stroke`, `strokePx`, `maxWordsPerCard` | timeline.js:9-11 |
| cast.\<id\> | `species`, `body`, `bodyH`, `color`, `hair`, `hat`, `extras` | timeline.js:13 |
| shot | `id`, `t0`, `t1`, `set`, `setOpts`, `light`, `transitionIn`, `camera`, `actors`, `props`, `fx`, `sfx` | timeline.js:15-18 |
| transitionIn | `type`, `frames`, `dir`, `ease`, `opts` | timeline.js:24 |
| camera | `move`, `mm`, `arrive`, `to`, `drift`, `revealFrom`, `snapAt`, `shake`, `follow`, `targetId` | timeline.js:26-29 |
| camera.arrive | `from`, `frames`, `ease` | timeline.js:30 |
| camera.to / arrive.from | `pos`, `target`, `mm`, `roll` | timeline.js:31 |
| camera.drift | `push`, `orbitDeg`, `rollDeg`, `pedestal`, `truck`, `follow`, `targetId`, `snapAt`, `snapMm`, `revealFrom`, `shake` | rig.js:119-132,172,253,275,321 |
| actor | `id`, `at`, `offset`, `scale`, `poses`, `faces`, `talk`, `impacts`, `leaps`, `holds` | timeline.js:33-36 |
| actor.poses[] | `t`, `pose` | timeline.js:37 |
| actor.faces[] | `t`, `eyes`, `brows`, `mouth`, `extras` | timeline.js:38 |
| prop | `id`, `anim` | timeline.js:39 |
| prop.anim[] | `t`, `do`, `dur`, `n` | timeline.js:40 |
| sfx[] | `t`, `name`, `gain` | timeline.js:41 |

## 2. Sets: setOpts & Anchors
### outback
| setOpts Key | Allowed / Type | Default | Source |
|---|---|---|---|
| `board` | string or `'none'` | `'DAY 1'` | outback.js:859-860 |
| `posters` | array of `{ at, text, kind }` (`'wanted'`\|other) | `undefined` | outback.js:23-24,892-900 |
| `flock` | `{ count, area, behaviour, seed }` | `{ count: 80, area: 'field.centre', behaviour: 'graze', seed: 'outback:flock' }` | outback.js:939 |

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
| setOpts Key | Allowed / Type | Default | Source |
|---|---|---|---|
| `item` | `'newspaper'`, `'tally'`, `'letter'` | `'newspaper'` | deskProps.js:7,439 |
| `headline` | string (when `item: 'newspaper'`) | `'THE EMU WAR: ROUND ONE TO THE BIRDS'` | deskProps.js:549 |
| `birds` | number (when `item: 'tally'`) | `986` | deskProps.js:599 |
| `bullets` | number (when `item: 'tally'`) | `9860` | deskProps.js:600 |

| Anchor | [x, y, z] | Source |
|---|---|---|
| `item.centre` | `[0, 0.03, 0.04]` | deskProps.js:770 |
| `item.top` | `[0, 0.03, -0.36]` | deskProps.js:771 |
| `lamp` | `[-0.58, 0.45, -0.38]` | deskProps.js:772 |

### office-desk
| setOpts Key | Allowed / Type | Default | Source |
|---|---|---|---|
| `paperTitle` | string | `'MARINE UNDERWRITERS'` / `'POLICY:'` | inserts.js:126-148 |
| `paperLines` | array of string or `{ text, px, y, color }` | default policy lines | inserts.js:150-160 |
| `stampText` | string | `'INSURED'` | inserts.js:180 |

| Anchor | [x, y, z] | Source |
|---|---|---|
| `desk.center` | `[0, 0.02, 0.05]` | inserts.js:340 |
| `desk.stamp` | `[0.02, 0.025, 0.19]` | inserts.js:341 |

### hall
| setOpts Key | Allowed / Type | Default | Source |
|---|---|---|---|
| `scrollText` | string (`\n` splits lines) | `'BILL OF SAFETY'` / `'NO MORE'` / `'COFFIN SHIPS'` | inserts.js:487-505 |
| `bannerText` | string | `undefined` (none) | inserts.js:561 |

| Anchor | [x, y, z] | Source |
|---|---|---|
| `hall.lectern` | `[0, 0, -0.4]` | inserts.js:614 |
| `hall.speaker` | `[0, 0, -1.0]` | inserts.js:615 |
| `hall.benches` | `[-2.4, 0, -2.0]` | inserts.js:616 |

## 3. Props & Animations
| Set | Prop ID | Anim `do` | Extra Fields | Effect (5 words) | Source |
|---|---|---|---|---|---|
| outback | `flock` | (see Flock) | (see Flock) | Animates instanced emu flock behaviour | outback.js:955,971-973 |
| outback | `lewisGun` | `fire` | `t`, `dur` (def 2.0) | Fires with recoil, flash, casings | warProps.js:180,195-236 |
| outback | `lewisGun` | `jam` | `t` | Shakes gun with smoke puff | warProps.js:179,182-193 |
| outback | `lewisGun2` | `fire`, `jam` | `t`, `dur` | Second Lewis gun (same anims) | outback.js:915,957 |
| outback | `truck` | `drive` | `t`, `dur` (def 2.5) | Drives truck along road curve | warProps.js:384,388-397 |
| outback | `truck` | `bounce` | `t` | Bounces chassis and wobbles gun | warProps.js:385,402-409 |
| outback | `truck` | `park` | `t` | Parks truck at `truck.park` | warProps.js:386,398-400 |
| outback | `casings` | `pile` | `t`, `dur` (def 1.5) | Grows brass casings pile 0-100% | warProps.js:552-555 |
| outback | `ammo`, `wrench` | — | — | Static props (no anim) | outback.js:959-961 |
| desk-props | `newspaper`, `item` | `spin` | `t`, `dur` (def 0.75) | Spins newspaper onto desk | deskProps.js:583-589 |
| desk-props | `tally`, `item` | `countBirds` | `t`, `dur` (def 0.8) | Counts birds up to target | deskProps.js:699-703 |
| desk-props | `tally`, `item` | `countBullets` | `t`, `dur` (def 0.9) | Counts bullets up to target | deskProps.js:704-708 |
| desk-props | `letter`, `lamp` | — | — | Static props (no anim) | deskProps.js:545,748-750 |
| office-desk | `stamp` | `slam` | `t` | Slams stamp, leaves red imprint | inserts.js:277-302 |
| office-desk | `wipeCrate` | `wipe` | `t`, `dur` (def 0.25) | Sweeps crate across desk | inserts.js:316-321 |
| office-desk | `policy` | — | — | Static policy sheet | inserts.js:344 |
| hall | `scroll` | `unroll` | `t`, `dur` (def 0.8) | Unrolls scroll downward on lectern | inserts.js:594-597 |
| hall | `lectern`, `banner` | — | — | Static lectern and optional banner | inserts.js:620-621 |

## 4. Flock (flock.js)
| Behaviour | Fields Read | Notes | Source |
|---|---|---|---|
| `graze`, `stand`, `peck` | `t` | Peck cycle + head snaps | flock.js:437-454 |
| `walk` | `t` | Walks along seeded heading | flock.js:455-461 |
| `run` | `t` | Sprints (follows road if `road*`) | flock.js:462-481 |
| `scatter` | `t` | Sprints outward in 4-7 groups | flock.js:482-490 |
| `charge` | `t` | Charges toward `dam.bank` (+Z) | flock.js:491-499 |
| `stare` | `t` | Faces camera position | flock.js:500-506 |
| `fall` | `t`, `n` (def 5) | First `n` birds tumble down | flock.js:534-548 |

## 5. Light Presets (light/presets.js)
`exterior-sunny`, `canteen-spotlight`, `day-interior-window`, `outback-noon`, `outback-dusk` (presets.js:5-11)

## 6. Characters (Character.js, Emu.js, poses.js, faces.js, hairHatsProps.js)
| Category | Values | Source |
|---|---|---|
| `species` | human (default), `emu` | Character.js:90-93 |
| `hat` | `tophat`, `flatcap`, `slouchhat`, `strawhat` | hairHatsProps.js:45-156 |
| `hair` | `sidepart`, `greysidepart`, `tuft`, `bald` (or none) | hairHatsProps.js:157-198 |
| `extras` (body) | `collar`, `collarv`, `suit`, `coat`, `tie`, `buttons`, `pocket`, `belt`, `badge`, `braces`, `bandolier`, `binoculars`, `medals` | hairHatsProps.js:223-366 |
| Human `poses` | `stand`, `handonhip`, `armscrossed`, `point`, `shrug`, `wave`, `holdpurse`, `tipcoins`, `holdpaper`, `readpaper`, `slamlectern`, `carrycrate`, `stackcrate`, `paintbrush`, `armswide`, `climbladder`, `sit`, `aimgun`, `salute`, `shout`, `hammer`, `binocularsup` | poses.js:31-187 |
| Emu `poses` | `stand` (cycle), `walk` (cycle), `run` (cycle), `peck` (cycle), `flap` (cycle), `tumble` | Emu.js:624-688 |
| Human `faces.eyes` | `dot`, `smug`, `wide`, `happy`, `squint`, `side`, `sleep` | faces.js:104-191 |
| Human `faces.brows` | `flat`, `raised`, `angryv`, `worried`, `oneup` | faces.js:194-244 |
| Human `faces.mouth` | `line`, `closed`, `smirk`, `o`, `openshout`, `grinteeth`, `grimace`, `talka`, `talke`, `talko` | faces.js:247-373 |
| Human `faces.extras` | `blush`, `sweatdrop`, `moustachecurl` (alias `mustache`), `sunglasses`, `walrusmoustache`, `roundglasses` | faces.js:376-532 |
| Emu `faces.eyes` | `dot`, `wide`, `narrow`, `side` | Emu.js:458 |
| Emu `faces.brows` | `none`, `angry`, `raised` | Emu.js:502-524 |
| `talk` | array of `{ t0, t1 }` (seconds, shot-relative) | main.js:103-105 |
| `impacts` | array of numbers (seconds, shot-relative) | main.js:106-108 |
| `leaps` | array of numbers (seconds, shot-relative) | main.js:109-111 |
| `holds` | array of `{ t, frames }` or `{ t, dur }` | main.js:112-117 |

## 7. Camera & Transitions (rig.js, timeline.js, transitions.js)
| Move Preset | Extra Camera Keys Read | Default `arriveFrames` | Source |
|---|---|---|---|
| `pushIn`, `pullOut`, `orbit`, `truck`, `pedestal`, `whip` | `to`, `arrive`, `drift`, `mm`, `shake` | 12 (whip: 6) | rig.js:79-90,232-327 |
| `crane` | `to`, `arrive`, `drift`, `mm`, `shake` | 14 | rig.js:83 |
| `track`, `followObject` | `follow`, `targetId` (+ `to`, `arrive`, `drift`, `mm`, `shake`) | 12 | rig.js:86-87,172,245 |
| `revealPullback` | `revealFrom` (`pos`, `target`\|`point`, `dist`\|`distance`, `roll`) | 0 | rig.js:88,274-296 |
| `snapZoom` | `snapAt` (sec), `drift.snapMm` (end mm) | 10 | rig.js:90,252-263 |

| Transition `type` | Default `frames` | Extra Keys | Source |
|---|---|---|---|
| `open`, `cut`, `continuous` | `0` | — | timeline.js:43-46 |
| `dissolve` | `8` | `ease` | timeline.js:47 |
| `whip` | `6` | `dir` (`'left'`\|`'right'`\|`'up'`\|`'down'`, def `'right'`) | timeline.js:48; transitions.js:12-20,141 |
| `wipeForeground` | `6` | `dir` (def `'left'`), `opts.color` (def `'#1a0f0a'`) | timeline.js:49; transitions.js:141-142 |

## 8. Sound Effect Names (tools/audio/synth.py:546-575)
`coins`, `groan`, `bubbles`, `gull`, `thud`, `creak`, `stampSlam`, `paper`, `flutter`, `horn`, `whoosh`, `slam`, `brush`, `drip`, `rustle`, `slideWhistle`, `splash`, `sting`, `machineGunBurst` (reads `dur`), `gunJam`, `truckEngine`, `truckBounce`, `emuBoom`, `emuRun`, `chalk`, `wrench`, `crowdMurmur`, `newspaperSpin`

## 9. Framing Heights
| Subject | Metric | Value (m) | Source |
|---|---|---|---|
| Human (`bodyH: 0.85`) | Head centre above feet | `1.109` | Character.js:94-99,319,363 |
| Human (`bodyH: 1.0`) | Head centre above feet | `1.184` | Character.js:94-99,319,363 |
| Human (`bodyH: 1.15`) | Head centre above feet | `1.259` | Character.js:94-99,319,363 |
| Human | Head diameter | `0.50` | Character.js:31 |
| Emu | Head centre above feet (stand) | `1.69` | Emu.js:612 |
| Emu | Eye-disc centre above feet (stand) | `1.702` | Emu.js:442,612 |

## UNSURE
- `body` types (`shapes.js` not in read_first list; `'bean'` default in Character.js:97)
