# DESIGN: "The Bar Bet Pilot" (1956 to 1958, New York)

Slug `bar-bet`. Narration and timings are fixed: `stickman-engine/films/bar-bet/words.json` (163 words, 0.2 to 44.45 s). The film ends at 44.6 s and cuts straight back to frame 0 (a replay loop). Same engine and stickman look as `straw-hat`.

## 1. Look
Upper Manhattan at 3 a.m., 1956: brick apartment canyons, lamp pools of sodium orange against deep blue, a red neon `BAR` sign as the warm accent, wet asphalt with lamp reflections. Inside the bar: warm amber, dark wood, brass, a green-shaded lamp. The airfield: black grass, a chain-link fence, one hangar lamp. The Hudson: black water with moon glints, the Manhattan skyline as a band of lit windows. The plane is cream with a red stripe, so it reads against every night background.

## 2. Cast (film.json cast ids)
| id | who | look |
|---|---|---|
| `tommy` | Tommy Fitzpatrick, 26, steamfitter | bodyH 1.0, hat `flatcap`, hair `tuft`, extras `collar`, `braces`, `sleeves`; face extra `blush` in the bar and the plane |
| `doubter` | the 1958 bar patron | bodyH 1.0, hat `fedora`, extras `suit`, `tie`; brows `oneup` |
| `barman` | bartender | bodyH 1.05, hair `sidepart`, extras `apron`, `collar`; face extra `walrusmoustache` |
| `patron1`, `patron2` | regulars at the bar | bodyH 0.95 and 1.05, hats `fedora` and `flatcap`, extras `coat` / `braces` |
| `mullen` | Judge John A. Mullen, 1958 | bodyH 1.0, extras `robe`, hair `greysidepart`, face extra `roundglasses`, scale 1.45 behind the lectern as `hatting` was |

## 3. New engine pieces and their names (fixed: every job uses exactly these)

### E1: the plane, characters, riding (src/sets/plane.js, src/characters/*, main.js actor wiring, core/timeline.js key lists, src/sets/placeholder.js wiring for the test)
- `createPlane(opts, ctx)` in `src/sets/plane.js`, the same return shape and wiring pattern as `createCrowd` and the street `car`. A 1950s two-seat high-wing light plane: a slim fuselage about 6.5 m long, a high straight wing about 10 m span on two struts, a tail with fin and tailplane, a two-blade propeller, **taildragger** gear (two main wheels plus a small tail wheel), side windows through which the pilot reads. Cream body, a red stripe and red wing tips. `opts`: `{ at (anchor or [x,y,z]), heading (deg), variant: "140" | "120" (120 has a blue stripe), seed }`.
- Plane anims (pure functions of shot time; rendering frame 900 before frame 10 gives the same image):
  - `taxi` `{ t, dur, to }`: rolls on the ground from its position to `to` (anchor or [x,y,z]), propeller spinning.
  - `fly` `{ t, dur, path: [[x,y,z], ...] }`: follows a smooth curve through the points, nose along the tangent, banks into turns.
  - `land` `{ t, dur, from: [x,y,z], at }`: descends from `from`, flares, main wheels touch at 55 % of `dur` with one bounce, rolls and brakes to a stop at `at`; three white spark puffs at the touchdown. The tail settles last.
  - `wobble` `{ t, dur }`: adds a drunk roll and pitch wobble (sum of two sines, seeded) on top of any other anim.
  - `engine` `{ t, on }`: the propeller spins up (on true) or winds down; default on while `fly`, `taxi` or `land` runs.
- Actor key `ride: { prop: "plane" | "plane2", seat: "pilot" }`: each frame the actor is placed in the plane's pilot seat (head visible in the side window) and follows the plane's full transform, after props are animated. Seated pose `pilot` is applied automatically. Add `ride` to the actor key list in timeline.js.
- New hat `fedora` (1950s, grey felt, black band, pinched crown). New extras `apron` (white bar apron, waist to knees) and held prop `mug` (a glass beer mug in the right hand, follows the hand like `hookstick`).
- New human poses: `drink` (mug to the mouth, head tilted back), `slapcounter` (one palm slaps down, cycle), `pilot` (seated, hands forward on a yoke), `tiptoe` (sneaking cycle, knees high, arms bent), `hiccup` (cycle: a sharp shoulder jolt every 0.8 s), `jawdrop` (mouth-open lean back, arms limp), `wipeglass` (barman polishing a glass, cycle).

### E3: the bar set and the inserts (src/sets/bar.js, src/sets/index.js entry for bar, src/sets/deskProps.js, src/sets/inserts.js, src/light/presets.js entry `bar-warm`)
- Set `bar` (`buildBar(opts)`): a narrow 1950s Washington Heights tavern. A long dark wood counter with a brass foot rail, 6 stools, a back bar with shelves of bottles and a mirror, beer taps, a cash register, a green-shaded lamp, a front window with a red neon `BAR` sign seen from inside (mirrored text is wrong: show the sign from inside as a glow with the text on the outside face only), a wall calendar. Anchors: `bar.counter` (behind the counter, barman's place), `bar.stool1`, `bar.stool2`, `bar.stool3` (customer side, sitting height), `bar.door`, `bar.window`, `bar.calendar`.
- `bar` setOpts: `{ calendar: "1956", neon: true }`. Props: `calendar` anim `flip` `{ t, to }` (reuse the desk-props calendar code; no copy-paste of a second implementation), `coins` anim `drop` `{ t, n }` (coins drop and spin on the counter), `mugs` (static mugs on the counter).
- Light preset `bar-warm`: amber key from the lamp, cool blue fill from the window, faces stay at luminance 215/255 or more.
- desk-props items:
  - `map`: a stylised paper map lying on the desk. Left `NEW JERSEY`, a blue band `HUDSON`, right `MANHATTAN`; a red pin marked `BAR`. Anim `draw` `{ t, dur }`: a red dashed line grows from New Jersey across the river to the pin, then a stopwatch badge reading `15 MIN` pops in at the pin.
  - `clock`: a round brass alarm clock standing on the desk; setOpts `clock: "3:00"` sets the hands; anim `ring` `{ t, dur }` (shakes, bells blur).
- office-desk: setOpts `stampText` (the text the `stamp` prints, default as now). Used as `"$100 FINE"`.

### E2: three new street zones and the plane wiring (src/sets/street.js only; runs after E1)
- Zone `heights` (St. Nicholas Avenue, Washington Heights, 1956): a straight avenue 12 m wide between 6-storey brick apartment blocks, lampposts both sides, a corner bar front with a red neon `BAR` sign and a door, a street sign `ST NICHOLAS AV`, two parked 1950s cars at the kerb, wet asphalt. Anchors: `heights.centre`, `heights.bar` (the bar door on the pavement), `heights.land` (the street centre 6 m in front of the bar, where the plane stops), `heights.approach` (60 m up the avenue, 25 m high: where the landing starts), `heights.sign`.
- Zone `field` (Teterboro, New Jersey, night): a grass strip, a chain-link fence with a gate, a hangar with one lamp and the sign `TETERBORO`, a windsock, two parked planes (`plane` and `plane2` start here by default). Anchors: `field.gate`, `field.plane`, `field.plane2`, `field.hangar`, `field.runway`.
- Zone `river` (over the Hudson, night): black water with moon glints, a low New Jersey shore, the George Washington Bridge as a line of lights, the Manhattan skyline as a band of lit windows, a moon. Anchors: `river.centre` (in the air, 120 m up), `river.nj`, `river.manhattan`.
- The existing `avenue` zone gets anchor `avenue.land` (centre of the avenue near the sign, where the second plane stops).
- setOpts additions: `plane` and `plane2` (createPlane opts; each plane exists only if its key is set). Props `plane`, `plane2` route to the plane anims. Use the existing light presets (`street-night`); the river zone reads with it.

## 4. Pipeline
1. E1 and E3 run in parallel (different files). Then E2 (needs plane.js).
2. tools/names.mjs regenerates `films/bar-bet/NAMES.md`; a hand section lists the new keys.
3. S1 turns SCRIPT.md section 4 into a timed shot list with engine names. A and B assemble film.json (shots 1 to 11, 12 to 22).
4. Render, QA loop with framecheck and agy QA, audio (synth music in style `march` replaced by a lighter `swing` if the synth has it), mix at -14 LUFS, export.
