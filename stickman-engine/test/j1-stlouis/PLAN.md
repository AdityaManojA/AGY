# Plan: j1-stlouis

## Files to write
- `src/sets/stlouis.js` (new set builder `buildStlouis`)
- `src/sets/index.js` (import `buildStlouis` and add `stlouis` to `BUILDERS`)
- `films/j1-stlouis/film.json` (6 shots x 1.5 s, `warm-day`, `dress` dirt/stones/grass/leaves)
- `test/j1-stlouis/PLAN.md` (this file)

## Hardest two problems
1. **Two zones & warm-day shadows**: Put `road` centered at `[0, 0, 0]` (inside `warm-day`'s `[-34, +34]` shadow box) and `stadium` at `[300, 0, 0]` (70 m ground gap, >110 m mesh gap, beyond 92 m fog). Keep south roadside fences clear of `x in [-14, +24]` so no fence blocks camera lines of sight.
2. **Hero 1904 car + tiered stadium crowd under 2,000 draw calls**: Build a reusable spoked-wheel open car with `seat.front`/`seat.back`/`seat.pilot` `Object3D`s, dynamic curve driving + `emitter` dust trail, and open-bonnet + tilted-wheel + steam `broken` state. Instance fences, grass, apples, and use 12 tiered `createCrowd` bays (~350 total draw calls with `dress`).

## Verification mapping (films/j1-stlouis/film.json)
- `s01` (0-1.5s): Wide road, well + Otto, car `"driving"` (`x=-7.7..+5.5`), `dust: 0.7`, `bucket: "full"`.
- `s02` (1.5-3.0s): Close of well & full bucket with water glint + Otto (`mm=32, d=3.4m, head ~193px`).
- `s03` (3.0-4.5s): Apple orchard, Carvajal sitting asleep against `"orchard.tree"` (`mm=28, d=4.35m, head ~172px`).
- `s04` (4.5-6.0s): Car `"broken"` at roadside (`[7.2,0.02,2.1]`), open bonnet, steam, tilted wheel, Lorz at `"car.side"`.
- `s05` (6.0-7.5s): Stadium wide at `[300,0,0]`, cinder track, bunting grandstands, `createCrowd`, judges' stand.
- `s06` (7.5-9.0s): Close at `"stadium.finish"` (`[300,0.035,0]`), runner breaking white finish tape (`head ~189px`).
