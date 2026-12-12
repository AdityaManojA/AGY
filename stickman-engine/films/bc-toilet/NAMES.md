# stickman-engine Reference Card

## 1. film.json Keys (timeline.js)
| Level | Allowed Keys | Source |
|---|---|---|
| root | `slug`, `fps`, `width`, `height`, `audio`, `captions`, `cast`, `shots`, `look`, `cards` | timeline.js:3-5 |
| root.audio | `vo`, `mix` | timeline.js:7-7 |
| root.captions | `font`, `lineHeightPx`, `centerY`, `fill`, `stroke`, `strokePx`, `shadowPx`, `maxWordsPerCard` | timeline.js:9-11 |
| cast.\<id\> | `species`, `body`, `bodyH`, `color`, `hair`, `hat`, `extras`, `shiny` | timeline.js:13-13 |
| shot | `id`, `t0`, `t1`, `set`, `setOpts`, `light`, `transitionIn`, `camera`, `actors`, `props`, `fx`, `sfx` | timeline.js:15-18 |
| transitionIn | `type`, `frames`, `dir`, `ease`, `opts` | timeline.js:24-24 |
| camera | `move`, `mm`, `arrive`, `to`, `drift`, `revealFrom`, `snapAt`, `shake`, `follow`, `targetId`, `focus` | timeline.js:26-29 |
| camera.arrive | `from`, `frames`, `ease` | timeline.js:30-30 |
| camera.to / arrive.from | `pos`, `target`, `mm`, `roll` | timeline.js:31-31 |
| actor | `id`, `at`, `offset`, `scale`, `poses`, `faces`, `talk`, `impacts`, `leaps`, `holds`, `hatKnocks`, `travel`, `ride`, `shiny` | timeline.js:33-36 |
| actor.poses[] | `t`, `pose` | timeline.js:38-38 |
| actor.faces[] | `t`, `expr`, `eyes`, `brows`, `mouth`, `extras` | timeline.js:39-39 |
| prop | `id`, `anim` | timeline.js:40-40 |
| prop.anim[] | `t`, `do`, `dur`, `n`, `to`, `at`, `from`, `area`, `radius`, `target`, `path`, `on`, `arc`, `centre`, `count`, `height`, `period`, `pos`, `spin`, `item` | timeline.js:41-41 |
| sfx[] | `t`, `name`, `gain` | timeline.js:42-42 |
| camera.drift | `push`, `orbitDeg`, `rollDeg`, `pedestal`, `truck`, `follow`, `targetId`, `snapAt`, `snapMm`, `revealFrom`, `shake` | rig.js:117 |

## 2. Sets: setOpts & Anchors (`harbour`, `office-desk`, `hall`, `placeholder`, `outback`, `desk-props`, `street`, `bar`, `studio`, `store`, `greece`, `balloon`, `bridges`, `gameshow`, `shenandoah`, `eddystone`, `thames`, `paris`, `pisa`, `manhattan`, `liner`, `jungle`, `clover`, `northend`)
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
| `headline` | string (newspaper) | deskProps.js:1422 |
| `birds` | number (tally, def `986`) | deskProps.js:1474 |
| `bullets` | number (tally, def `9860`) | deskProps.js:1475 |

| Anchor | [x, y, z] | Source |
|---|---|---|
| `item.centre` | `[0, 0.03, 0.04]` | deskProps.js:2404 |
| `item.top` | `[0, 0.03, -0.36]` | deskProps.js:2405 |
| `lamp` | `[-0.58, 0.45, -0.38]` | deskProps.js:2406 |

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
| desk-props | `newspaper`, `tally`, `letter`, `lamp` | `flip`, `spin`, `countBirds`, `countBullets`, `pin`, `draw`, `ring`, `circle`, `tear`, `grow`, `glow`, `fadescroll` | deskProps.js:1266 |
| office-desk / hall | `policy`, `stamp`, `wipeCrate`, `scroll`, `lectern`, `banner` | `slam`, `wipe`, `unroll` | inserts.js:337 |

## 4. Flock (flock.js)
| Behaviour | Source |
|---|---|
| `graze` | flock.js:466 |
| `stand` | flock.js:466 |
| `peck` | flock.js:466 |
| `walk` | flock.js:484 |
| `run` | flock.js:491 |
| `scatter` | flock.js:511 |
| `charge` | flock.js:520 |
| `stare` | flock.js:529 |
| `fall` | flock.js:563 |

## 5. Light Presets (light/presets.js)
`exterior-sunny`, `canteen-spotlight`, `day-interior-window`, `outback-noon`, `outback-dusk`, `street-day`, `street-dusk`, `street-night`, `bar-warm`, `studio-warm`, `greek-dusk`, `golden-hour`, `storm`, `warm-day`, `night-lanterns`, `night-meadow`, `fog-night`, `fog-day`, `dawn` (presets.js:5-25)

## 6. Characters (Character.js, Emu.js, poses.js, faces.js, hairHatsProps.js)
| Category | Values | Source |
|---|---|---|
| `species` | `human` (default), `emu` | Character.js:91 |
| `hat` | `tophat`, `flatcap`, `slouchhat`, `strawhat`, `copcap`, `fedora`, `headscarf`, `hood`, `hoplite`, `tricorn`, `crown`, `aviator`, `laurel`, `bowler`, `rangerhat`, `stewcap`, `officercap`, `brodie`, `stahlhelm`, `campaign`, `nunveil` | hairHatsProps.js:51-902 |
| `hair` | `periwig`, `tuft`, `sidepart`, `greysidepart`, `curly`, `pouf`, `hitlerhair`, `stewbun`, `blondebob`, `greybob`, `blondtuft`, `curlybrown`, `astaspikes`, `yunohair`, `slickback`, `liebehair`, `twintails`, `pompadour` | hairHatsProps.js:49-1642 |
| `extras` (body) | `collar`, `collarv`, `suit`, `coat`, `tie`, `buttons`, `pocket`, `belt`, `badge`, `braces`, `bandolier`, `binoculars`, `medals`, `robe`, `sleeves`, `apron`, `cardigan`, `bathrobe`, `chiton`, `frockcoat`, `cravat`, `stripes`, `gown`, `toga`, `watercan`, `fishingrod`, `stick`, `brush`, `baby`, `lifebelt`, `candybag`, `fuelcan`, `net`, `seatbelt`, `bullsrobe`, `sash`, `devilwings`, `devtail`, `cursearms`, `grimoire5`, `grimoire4`, `bigsword`, `katana`, `broom`, `scrubbrush`, `gloves` | hairHatsProps.js:1746-4094 |
| Human `poses` | `stand`, `handonhip`, `armscrossed`, `point`, `shrug`, `wave`, `holdpurse`, `tipcoins`, `holdpaper`, `readpaper`, `slamlectern`, `carrycrate`, `stackcrate`, `paintbrush`, `armswide`, `climbladder`, `sit`, `aimgun`, `salute`, `shout`, `hammer`, `binocularsup`, `walk`, `run`, `stomp`, `punch`, `swingstick`, `grabhead`, `tiphat`, `cheer`, `gavel`, `sternpoint`, `drink`, `slapcounter`, `pilot`, `tiptoe`, `hiccup`, `jawdrop`, `wipeglass`, `grab`, `pushcart`, `hug`, `apologize`, `laugh`, `sofa`, `tagprice`, `bow`, `sitsmug`, `lookup`, `charge`, `readscroll`, `peer`, `brushteeth`, `cradle`, `swim`, `jump`, `wade`, `pour`, `holdup`, `clutchshoulder`, `float`, `pushup`, `swordready`, `swordswing`, `knocked`, `getup`, `broomride`, `fistbump`, `handonhead`, `onehandslash`, `scrub`, `castspell` | poses.js:36-194 |
| Emu `poses` | `stand`, `walk`, `run`, `peck`, `flap`, `tumble`, `stand` | Emu.js:624 |
| Human `faces.eyes` | `dot`, `smug`, `wide`, `happy`, `squint`, `side`, `sleep`, `shock`, `angry`, `sad`, `tears`, `dizzy`, `determined` | faces.js:206-419 |
| Human `faces.brows` | `flat`, `raised`, `angryv`, `worried`, `oneup`, `none`, `sad`, `furious` | faces.js:451-521 |
| Human `faces.mouth` |  | faces.js:1-1 |
| Human `faces.extras` | `blush`, `moustachecurl`, `sunglasses`, `walrusmoustache`, `roundglasses`, `beard`, `toothbrush`, `rage`, `singed`, `pale`, `redface`, `anger`, `freckles`, `stubble`, `bruised`, `headband`, `blackform`, `devileyes` | faces.js:772-1744 |
| Emu `faces.eyes` | `dot`, `wide`, `narrow`, `side` | Emu.js:458 |
| Emu `faces.brows` | `none`, `angry`, `raised` | Emu.js:502-515 |
| `talk`, `impacts`, `leaps`, `holds` | shot-relative arrays | main.js:115-125 |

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

## 8. Sound Effect Names (tools/audio/synth.py:567-598)
`coins`, `groan`, `bubbles`, `gull`, `thud`, `creak`, `stampSlam`, `paper`, `flutter`, `horn`, `whoosh`, `slam`, `brush`, `drip`, `rustle`, `slideWhistle`, `splash`, `sting`, `machineGunBurst`, `gunJam`, `truckEngine`, `truckBounce`, `emuBoom`, `emuRun`, `chalk`, `wrench`, `crowdMurmur`, `newspaperSpin`, `thunder`, `levelUp`

## 9. Framing Heights
| Subject | Metric | Value (m) | Source |
|---|---|---|---|
| Human | Head diameter | `0.50` | Character.js:31 |
| Emu | Head centre above feet (stand) | `1.69` | Emu.js:612 |
