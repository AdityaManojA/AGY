# m1-northend Plan

## Files to Create / Edit
- `src/sets/northend.js` (Commercial St, dark brown riveted 16.5x27 m tank, El + 2-car train, west/east tenements, Engine 31, horse cart, wharf, curling wave + debris, after, 25 m fog guard)
- `src/sets/index.js` (register `northend` builder)
- `src/characters/hairHatsProps.js` (`tincup` prop key next to `mug`)
- `films/m1-northend/film.json` (6 shots x 1.5 s, captions off, warm-day & dawn, Pasquale `tincup`, scale actors in s03/s04)
- `test/m1-northend/PLAN.md` (this plan)

## Hardest Two Problems
1. Deformable syrupy wave mesh (`setOpts.wave`): wall-to-wall ~7.25 m near-vertical leaning face with stacked horizontal folds, thick half-pipe curled overhanging lip, long glossy sheet back to the tank, embedded debris (planks, barrel, spoked cart wheel, crate, hat) at `progress` (`from`/`to` advancing monotonically), settling to a ~1.05 m flood at `progress: 1.0`.
2. Material & fog readability across presets: keeping dark brown tank paint, near-opaque `#2a1406`–`#3d1f0a` molasses flood/coatings (roughness `0.25`–`0.35`, low warm-tinted `envMapIntensity` `0.22`–`0.28`, bump/drag-ripple maps, displaced goo slabs, no white/pink clearcoat sky sheet), and split tank interior richly legible within 25 m under `warm-day`, `dawn`, `fog-day`, and `night`.

## Shot Plan (6 x 1.5 s, 9.0 s total)
- `s01` (0.0-1.5, warm-day): wide Commercial St (`tank: "intact"`), dark brown riveted tank filling top half, El girders + 2-car train crossing frame, tenements, Engine 31, signs, awnings, lamp posts, horse cart, crates & barrels.
- `s02` (1.5-3.0, warm-day): low close at `tank.drip` with Pasquale (`tincup`), riveted brown tank base with stains, stringy opaque dark brown drips + small ground puddles.
- `s03` (3.0-4.5, warm-day): `tank: "popping"` 3/4 view showing outward-bulging seam, rivet holes, dark syrup jets, flying dark rivets with motion streaks, tank edge against sky, and workman on street for scale.
- `s04` (4.5-6.0, warm-day): `wave: { from: 0.42, to: 0.58 }` advancing down Commercial St toward camera with near-vertical leaning face, half-pipe curled lip, stacked horizontal folds, long rear sheet, embedded debris (barrel, wheel, crate, planks, hat), and runner ~3.7-4.4 m ahead of the wave front framed from a low camera ~6 m in front of the runner.
- `s05` (6.0-7.5, dawn): `tank: "burst"` + `after: true` (split brown tank & dark coated interior, bent El girder with drips, crushed shed, dark brown bumped/rippled flood with stuck crates & barrels).
- `s06` (7.5-9.0, warm-day): `tank: "gone"` + `after: true` at `wharf` (Pasquale with `tincup` on wharf, dark brown bumped/rippled flood with stuck crates/barrels, twisted plates, bent El girder in background).

## Target Metrics
- Draw calls < 500 before dress (< 2,000 with dress); s02/s06 kid head ~155-258 px; wave lip ~7.5 m at p=0.5, ~1.05 m at p=1.
