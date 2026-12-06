# J2 Character System Plan

## Files
- `test/j2/PLAN.md` (this plan)
- `src/characters/shapes.js` (private: 2D contours, variable-bottom outline & rim ribbons, Bezier limbs, hair/hats, outfit details, props)
- `src/characters/poses.js` (17+ poses, deterministic 4-frame easeOutBack interpolation, idle motion, impact/leap/hold)
- `src/characters/faces.js` (vector eyes/brows/mouths/extras, 1-frame instant swap, deterministic talk mouth cycling)
- `src/characters/Character.js` (`createCharacter(def)`: assembly, Y-billboarding, screen-px widths, luminance clamp, shadow cutout + contact ellipse)
- `films/j2/film.json` (6 s, 4-shot test film with `owner`, `mp`, `docker1`, `docker2`)

## Hardest Two Problems
1. Screen-space outline weight (+15% heavier lower edge) and rim stroke on arbitrary concave shapes (hats, hair, bean/capsule): solved with precomputed outward 2D miter normals updated per frame from `projectedDiameterPx` and `worldUnitsPerPixelAt`.
2. Pure-function determinism with `main.js` calling `setPose`/`setFace` per frame: solved by storing pose schedules keyed by `at` frame (no mutable tween state) and computing transitions, idle phases (`rng("idle:"+id)`), and talk mouths (`rng("talk:"+id)`) in closed form from `frame`.

## Test Film (`films/j2/film.json`) Coverage
- Shot 1 (MS, frames 0-44): `owner`, `tipCoins`, `grinTeeth` -> `smug` instant swap at frame 21 (0.7 s).
- Shot 2 (CU, frames 45-89): `owner`, `readPaper`, head 340-370 px (16 px clamped outline), `dot` -> `side` -> `smug`, `oneUp` brow.
- Shot 3 (MS, frames 90-134): `mp`, `holdPaper` -> `slamLectern` at frame 105 (0.5 s), `angryV` + `grimace`, then 0.6 s talk mouth sequence.
- Shot 4 (WS, frames 135-179): all 4 staggered in depth, heads 100-130 px (5-6 px outline), `docker1` `carryCrate`, `docker2` `stackCrate`.

## Fix F2
- F2.1 Placement: switched `films/j2/film.json` to `placeholder` (ground y = 0) and `exterior-sunny`, placing actors clear of the `[0.6, 0.5, -0.4]` box and framing each hero face at ~40% frame height (`y ≈ 768 px`) with exact CU/MS/WS distances.
- F2.2 Top hat & flat cap (`src/characters/hairHatsProps.js`): placed brim/visor centre at `0.92 * 0.92 H = 0.3864 H` above head centre (`0.92` of head height from bottom), `tophat` crown `0.52 H` tall x `~0.61 H` wide with `1.12 H` brim, `flatcap` crown `0.24 H` tall.
- F2.3 Head glow: added `toneMapped: false` in `makeInkMaterial` (`src/characters/shapes.js`) and `lensMat` (`src/characters/faces.js`), and raised `UnrealBloomPass` threshold from `0.85` to `0.97` (`src/core/renderer.js` line 143).
