# Anime Worlds house style: B, cel-shaded anime

Picked by the user on 2026-12-10 for The Wheel and every Anime Worlds reel after it. The comparison sheet is `aw-wheel_styles.jpg` (B is the middle row).

## Look
- **Characters:** slim anime build on the block-avatar rig.
  - Rounded-box head.
  - Big anime eyes: white, coloured iris, pupil and two glints, with a thick upper lash line.
  - **No eyebrows.** Anger shows through the cut eye shape and a slanted lash.
  - Small nose tick. Spiky, long or short hair built from cones and slabs.
- **Shading:**
  - `MeshToonMaterial` with a 3-step ramp (90 / 170 / 255).
  - Black ink outline in screen space, ~3–4 px at 1080 wide (`0.0075` in the INK shader).
- **Sets:** every built set gets `toonify(scene)`. It swaps Standard materials for toon materials and inks every mesh except the ground, glass, glow and planes.
- **Light and post:** ACES tone mapping at exposure ~1.1, bloom 0.6 / 0.35 / 1.3, and HDR `toneMapped:false` for glows (wheel, eyes, windows).
- **Monsters:**
  - Armoured, with sphere shells, plated backs and jointed legs with pale spike tips.
  - Glowing HDR eyes, with a point light that lights the monster's own face.

## Code (stickman-engine)
| File | What it gives |
|---|---|
| `films/aw-wheel/anime.js` | `avatar(o)`: same API and rig as party-town `avatar()` (root, pelvis, torso, head, armL/R, legL/R, setFace), so old shot code works unchanged. Also `hair(c, col, 'spiky'\|'long'\|'short')`, `toonify(scene)`, `INK`, `RAMP`. |
| `films/aw-style/chars.js` | `drawFace('anime', expr, ...)`, which draws every face. Expressions: smile, grin, angry/determined, shout, shock/dizzy, smug, blink, flat. It also holds the A (classic) and C (chibi) styles for reference. |
| `films/aw-wheel/models.js` | `makeSpider()` (armoured), `makeWheel`, `makeMahoraga` (built on the anime avatar). |

## How to use it in a new film
```js
import { avatar, hair, toonify } from '../aw-wheel/anime.js';
const hero = avatar({ shirt: '#F2F2F2', pants: '#2A3446', shoe: '#222', stripe: '#E1335D' }); hair(hero, '#1B1418', 'spiky');
// build the set as usual, then once:
toonify(scene);
```
