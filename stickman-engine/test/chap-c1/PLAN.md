# chap-c1 PLAN
Files: `src/characters/hairHatsProps.js`, `src/characters/faces.js`, `src/characters/Character.js`, `films/chap-c1/film.json`, `test/chap-c1/PLAN.md`.
Hardest two problems:
1. `bowler` over `curly`: lifting `bowler` by `+0.03 H` when `hair === 'curly'` so side curls show under the narrow curled brim while top curls stay tucked inside the dome.
2. Timed `rage` face key: checking `rage` in active face `extras` inside `Character.js` `applyHeadTint` to override head fill to `#7a3fb0` without breaking luminance clamping for normal faces, plus two red temple anger veins in `faces.js`.
Test film (`films/chap-c1/film.json`): s01 shows MS line-up (`hitler` with `hitlerhair`+`toothbrush`, `chaplin` with `curly`+`bowler`+`cane`+`toothbrush` doing `tiphat` at 1.0 s, `judge` with `greysidepart`+`roundglasses`); s02 shows MCU `hitler` `shout` at 2.2 s and `rage` on at 3.0 s; s03 shows MS `chaplin` `armswide` then `cheer` at 4.8 s with `cane`, `babyc` `sit` beside him.

| Shot | Subject (anchor, world pos) | Head y (m) | Cam pos -> target | d (m) | mm | Head px | Line of sight |
|---|---|---|---|---|---|---|---|
| s01 | hitler `[-0.65,0,1.6]`, chaplin `[0,0,1.6]`, judge `[0.65,0,1.6]` (`center`) | 1.184 / 1.174 | `[0,1.18,6.93]` -> `[0,1.15,1.6]` | 5.33 | 45 | 225 | Clear (`box` at `z=-0.4` behind actors) |
| s02 | hitler `[0,0,1.6]` (`center`) | 1.184 | `[0,1.18,6.28]` -> `[0,1.15,1.6]` | 4.68 | 50 | 285 | Clear (`box` at `z=-0.4` behind actor) |
| s03 | chaplin `[-0.35,0,1.6]`, babyc `[0.42,0,1.6]` (`center`) | 1.174 / 0.739 | `[0,1.12,6.93]` -> `[0,1.05,1.6]` | 5.33 | 45 | 225 | Clear (`box` at `z=-0.4` behind actors) |
