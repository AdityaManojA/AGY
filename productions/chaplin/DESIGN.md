# DESIGN: "Hitler vs Chaplin: the Hitler impression contest"

Slug `chaplin`. Narration and timings fixed: `stickman-engine/films/chaplin/words.json` (155 tokens, 0.20 to 44.21 s). Film ends at 44.8 s and cuts straight back to frame 0 (replay loop: the last line "And the whole internet asked..." leads into the first). Same glossy explainer look as `films/arch` (`"look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }`, `"cards"`). Shape from the reference reel (instagram.com/reel/Dgda9h1zytG: a versus matchup on a live TV game show with a judge; real facts drive every beat; the loser's face turns purple).

Rules: mock Hitler, never glorify him. No swastikas, eagles, armbands, flags or any Nazi symbol anywhere. No Holocaust jokes. Hitler wears a plain brown suit.

## 1. Look
A bright, saturated TV game-show stage: glossy red and blue floor, light-bulb borders, a big LED screen backdrop reading "LIVE", a spotlit centre microphone, two contestant podiums, a judge's desk with a bell, audience bleachers, lighting truss. Flashbacks: a warm 1889 nursery and a sepia 1914 silent-film set. A 1940 cinema front with a lit marquee.

## 2. Cast (film.json cast ids)
| id | who | look |
|---|---|---|
| `hitler` | contestant 1 | bodyH 1.0, color `#7a5a32` (brown), hair `hitlerhair` (new), extras `suit`, `tie`, `collar`; face extra `toothbrush` (new) |
| `chaplin` | contestant 2, the Tramp | bodyH 0.98, color `#26262b`, hair `curly` (new), hat `bowler` (new), extras `suit`, `tie`, `collar`; face extra `toothbrush`; extras `cane` (new) |
| `judge` | the TV judge | bodyH 1.0, color `#6a2f3a`, hair `greysidepart`, extras `suit`, `tie`, `collar`; face extra `roundglasses` |
| `babyc` / `babyh` | the two babies (1889) | bodyH 0.45, color `#f1e6d2`, extras none (they lie in cradles; only heads and arms show) |
| crowd | studio audience; cinema queue | the `gameshow` set's `audience` and `queue` setOpts |

## 3. New engine pieces and their names (fixed)

### C1: characters (src/characters/*, key lists in src/core/timeline.js only if needed)
- Hair `hitlerhair`: flat, glossy black hair parted on the left, combed across, with one lock falling over the right side of the forehead.
- Hair `curly`: short black curly hair (small curls), shows under a bowler hat and on a bare head.
- Hat `bowler`: a black round-crowned bowler (derby) hat with a narrow curled brim and a thin band; sits over `curly`.
- Face extra `toothbrush`: a small black square moustache under the nose (no wider than the nose), clearly readable at MS.
- Face extra `rage`: the whole head fill turns purple (#7a3fb0) with two red anger veins (a small red cross-hatch mark at the upper temple). Used as a face key so it can switch on at a time: `"faces": [{ "t": ..., "extras": ["toothbrush", "rage"] }]` (check how faces extras are keyed in faces.js and main.js; if extras are per-actor only, add a timed way, e.g. face key field `"tint": "rage"`, and document it).
- Held prop `cane`: a thin black walking cane with a curved crook, held in the right hand (via the existing holds / props mechanism, see createPropsSet); readable in stand, walk, tiphat, shout, cheer, armswide.
- No new poses.
- Test film `films/chap-c1/film.json`.

### C2: the `gameshow` set (src/sets/gameshow.js, registered in src/sets/index.js)
Actors face +z. Zones far apart.
- Zone `stage` at [0, 0, 0]: a glossy TV game-show stage 14 m wide.
  - Two contestant podiums (waist-high glossy desks with bulb borders and name plates "HITLER" (left) and "CHAPLIN" (right)) at x = -2.6 and x = +2.6, z = 0. Anchors `stage.left`, `stage.right` (floor points behind each podium where a contestant stands, facing +z).
  - Centre microphone on a chrome stand at [0, 0, 1.2], spotlit from above (a visible cone of light); anchor `stage.mic` (floor point 0.45 m behind the mic where a contestant stands to speak, facing +z).
  - Judge's desk on the right side of the stage at [5.8, 0, 3.2], angled 35 degrees toward the centre, so a camera on the +z side sees the judge's face. Anchor `judge.seat` (floor point for pose `sit`, chair included), with a brass bell and a stack of score cards on the desk.
  - Backdrop: a giant LED screen behind the podiums (z = -3.5) showing a red "LIVE" badge, a big digital clock "30:00" and the show title "BEST HITLER WINS"; bulb-lit arch frame; lighting truss above with coloured spotlights.
  - Audience bleachers in front-left of the stage (around [-5, 0, 7], facing the stage), `audience` setOpt: createCrowd options for a seated studio audience on the bleachers. Anchor `stage.audience`.
  - Camera spots `stage.wide` [0, 3.2, 12] (WS of the whole stage) and `stage.front` [0, 1.5, 5] (MS height on the contestants).
- Zone `nursery` at [80, 0, 0]: a warm 1889 nursery: wallpaper, a window with lace curtain, a rug, two wooden cradles side by side 1.2 m apart, each with a painted name board ("CHARLIE" left, "ADOLF" right) and a framed calendar page "APRIL 1889" on the wall. Anchors `nursery.left`, `nursery.right` (the cradle mattress point where a baby actor lies; a baby actor with pose `sit` reads as sitting up in the cradle).
- Zone `silent` at [160, 0, 0]: a 1914 silent-film set in sepia (every material in this zone in warm sepia / brown-grey tones, slight film grain is a bonus): a painted park backdrop with a bench and a lamp post, a hand-cranked wooden movie camera on a tripod, a director's chair with a megaphone, two big film lights. Anchors `silent.tramp` (floor point in front of the backdrop, faces +z), `silent.camera`. Prop `filmcam` anim `crank` `{ t }` (the side crank turns, the film reels spin).
- Zone `cinema` at [240, 0, 0]: a 1940 cinema front at night-ish dusk: a big marquee with chasing light bulbs reading "CHARLIE CHAPLIN" / "THE GREAT DICTATOR", poster frames, a ticket booth, a queue of people (setOpt `queue`: createCrowd options along the pavement). Anchor `cinema.front` (pavement point in front of the doors). Prop `marquee` anim `light` `{ t }` (before t the bulbs are dark; at t they flash on and start chasing).
- Props and anims (pure functions of shot-relative time; later anims by t win; `hidden {}` on every prop):
  - `mic` (the centre microphone): `wobble` `{ t, dur }` (the stand shakes from a shout), `feedback` `{ t }` (three short sound-wave rings burst from the mic head).
  - `globe` and `globe2`: giant glossy inflatable world-globe balloons, about 0.9 m across, light blue oceans and green continents (generic blobby continents, no borders or flags). `float` `{ at: [x,y,z] }` (bobbing in the air at that point), `dance` `{ t, dur, around: [x,y,z] }` (floats up, bounces lightly off an invisible head and hands, drifts in slow loops around the point, spinning, like a ballet partner), `pop` `{ t }` (bursts into rubber shreds and a puff; nothing left).
  - `confetti`: `burst` `{ t }` (a big confetti shower from the truss over the whole stage, falling for about 2 s).
  - `spot`: the stage follow-spot cone, `on` `{ t, at: [x,y,z] }` (the cone snaps onto that floor point).
  - `babies`: optional helpers in the nursery: `rock` `{ t, which: "left" | "right" }` (that cradle rocks).
- Test film `films/chap-c2/film.json`.

## 4. Cards (film-level, src/cards.js)
Panel and counter at x 0.06, y 0.10, w 0.6; badges at x 0.56, y 0.12. Never between y 0.64 and 0.76 (caption band).
