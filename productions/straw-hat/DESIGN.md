# DESIGN: "The Straw Hat Riot" (1922, New York)

Slug `straw-hat`. Narration and timings are fixed: `stickman-engine/films/straw-hat/words.json` (188 words, 0.2 to 58.43 s; film ends 58.9 s). Same engine, same stickman look as emu-war and plimsoll-demo.

## 1. Look
New York, September 1922. Red-brown brick tenements with black iron fire escapes, laundry lines, painted shop signs, cobbles, iron lampposts. Day: warm late-summer sun, cream and brick against a pale blue sky. Night: sodium-orange lamp pools against deep blue, windows lit warm. Straw hats are the colour accent everywhere: pale gold (#e8c872) with a black band. Teen gangs wear dark flat caps. Dense like `Inbounds/3D-Styles-Pack/stickman-3d-style/refs/21_v2_street_payoff.jpg`.

## 2. Cast (film.json cast ids)
| id | who | look |
|---|---|---|
| `walter` | the victim, an office clerk | bodyH 1.0, suit, tie, collar, strawhat, sidepart hair, face extra moustachecurl |
| `teen1` | gang leader | bodyH 0.85, flatcap, braces, tuft hair, carries the `hookstick` |
| `teen2`, `teen3` | gang | bodyH 0.85, flatcap, braces / collarv |
| `docker` | dockworker | bodyH 1.15, body "burly", strawhat, braces, sleeves rolled (extra `sleeves`), walrusmoustache |
| `offcop` | off-duty policeman | bodyH 1.0, strawhat, coat, badge |
| `sergeant` | desk sergeant | bodyH 1.0, `copcap`, coat, buttons, badge, walrusmoustache |
| `father` | a parent | bodyH 1.0, flatcap, braces, walrusmoustache |
| `hatting` | Magistrate Peter A. Hatting | bodyH 1.0, `robe`, greysidepart, roundglasses |

## 3. New engine pieces and their names (fixed: every job uses exactly these)

### E1 characters (src/characters/*, plus the actor wiring in main.js and the actor key list in core/timeline.js)
- hat `copcap` (peaked police cap, navy, brass badge dot); extras `robe` (black judge robe to the knees, white collar tabs), `sleeves` (rolled white shirt sleeves); body "burly" if not present.
- held prop extra `hookstick`: a 1.1 m wooden stick in the right hand with a nail hook at the tip; follows the hand.
- human poses: `walk` and `run` (cycles, closed form from frame and seed), `stomp` (cycle: one knee high then stamp, arms up), `punch` (cycle, alternating jabs), `swingstick` (cycle: overhead hook swing), `grabhead` (both hands on top of the bare head, shocked), `tiphat`, `cheer` (both arms up), `gavel` (one arm raised then down on the lectern), `sternpoint` (point down at someone, leaning forward).
- actor action `hatKnocks: [{ t, dir: [x, y, z], stomp: true|false }]` (seconds, shot-relative): at t the hat leaves the head on a ballistic arc with spin (pure function of time), lands on the ground; with stomp true it squashes flat (y scale 0.15, brim ovalised) 0.5 s after landing and stays flat. The head below shows the hair (or bald).

### E3 crowd, loose hats, inserts (src/sets/crowd.js, src/sets/looseHats.js, deskProps.js, inserts.js)
- `createCrowd(opts, ctx)` in crowd.js: same return shape and wiring pattern as `createFlock` in flock.js. Instanced simplified stickmen in the house style (round head, ink limbs). opts: { count (0-1200), area (anchor or [x,z]), radius, behaviour, seed, mix: { strawhat, flatcap, copcap, bare } fractions, target (anchor or [x,z]) }. Behaviours (prop anims with t): `mill`, `surge` (whole mass walks to target), `charge` (runs to target), `brawl` (pairs swing at each other, hats pop off a few at a time), `flee` (scatter from target), `cheer`, `stare` (face the camera).
- `createLooseHats(opts, ctx)` in looseHats.js: a prop group of loose straw hats. Anims: `fly` { t, n, from (anchor), dur } (n hats tossed up in arcs, spinning, land), `rain` { t, n, area, dur } (hats tumble down from above frame), `pile` { t, n, at, dur } (crushed flat hats accumulate on the ground), `bonfire`-free. Pure functions of time.
- desk-props: `calendar` prop with anim `flip` { t, to } (pages tear off to the text in `to`, e.g. "SEPT 13"); setOpts `calendar: "SEPT 15"` start text; newspaper headline from setOpts `headline` (two lines max) and `paper` masthead (default "THE NEW YORK DAILY").
- hall: setOpts `nameplate: "MAGISTRATE PETER A. HATTING"` (brass plate on the front of the lectern, readable in an MS); prop `gavel` with anim `slam` { t }; setOpts `bannerText` already exists (use "NIGHT COURT").

### E2 street set and light (src/sets/street.js, src/sets/index.js, src/light/presets.js) — runs after E3, wires crowd and loose hats like outback wires the flock
- set `street`: one continuous world with zones and anchors:
  - `bend` (Mulberry Bend: narrow tenement street, pushcarts, laundry lines, a factory with sign "SHIRT FACTORY"): bend.centre, bend.door, bend.corner, bend.cart
  - `docks` (pier edge, bollards, crates, the Manhattan Bridge towers and span behind, the bridge approach road): docks.centre, docks.pier, bridge.road, bridge.car
  - `avenue` (Amsterdam Avenue: a wide avenue, street sign "AMSTERDAM AV", lampposts, shopfronts): avenue.centre, avenue.far, avenue.sign, avenue.lamp
  - `station` (police station front: steps, two green lamps, sign "POLICE"): station.door, station.steps
  - `board.pos` for a painted text board in the ground.
- setOpts { time: "day" | "dusk" | "night", board: text or none, signs: { key: text } overrides, crowd: createCrowd opts, hats: createLooseHats opts }.
- props: `car` (1920s black sedan) anims `brake` { t } (skids to a stop, nose dips), `honk` { t } (bounce + horn puff); `crowd`, `hats` (from E3).
- light presets `street-day`, `street-dusk`, `street-night` (lamp pools, lit windows).
