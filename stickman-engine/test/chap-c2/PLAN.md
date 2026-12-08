# PLAN: chap-c2 (gameshow set)

Files: `src/sets/gameshow.js`, `src/sets/index.js` (register `gameshow`), `films/chap-c2/film.json`, `test/chap-c2/PLAN.md`.
Hardest problems: (1) keeping all 4 zones well-lit and saturated under `studio-warm` despite its `12-34 m` fog and dark background, via bright glossy surfaces, full studio enclosure (no void at 28 mm), and local zone lights; (2) fitting `stage.front` MS + both podiums/LED text/globe and matching `timeline.js` `PROP_ANIM_KEYS` (`centre`/`target` alongside `around`/`which` in `gameshow.js`).
Targets: stage mean luma >= 110/255 sRGB, zero void pixels at 28 mm, readable LED/plates >= 8% margin and 0 caption overlap.
Test film `chap-c2` (10 s, 30 fps): s01 WS `stage.wide` + `spot` on 0.5; s02 MS `stage.front` + `mic` wobble/feedback + `globe` float/dance; s03 MS `globe2` float/pop 5.0 + `confetti` burst 4.4; s04 MS `nursery` cradles + `babies` rock left 6.0; s05 MS `silent` + `filmcam` crank 7.0; s06 WS `cinema` + `marquee` light 9.0 + `queue`.

| Shot | Subject (anchor, world pos) | Head y | Cam pos -> target | d (m) | mm | Head px | Line-of-sight check |
|---|---|---|---|---|---|---|---|
| s01 | c1/c2 (`stage.left/right`, `±2.6,0,-0.58`) | 1.18 | `0,3.2,12` -> `0,1.5,-0.5` | 13.0 | 28 | 57 | Clear; above mic 0.98 m & podiums 0.85 m |
| s02 | c2/mic (`stage.right/mic`, `2.6,0,-0.58`) | 1.18 | `0,1.5,5` -> `0.45,1.35,0` | 5.9 | 18 | 88 | Clear; mic at `0,0,1.2` below chin `0.98<1.18` |
| s03 | c1/globe2 (`stage.left`, `-2.6,0,-0.58`) | 1.18 | `-2,1.45,4.6` -> `-2.1,1.25,0` | 5.0 | 35 | 187 | Clear; globe2 at `x=-1.85,z=0.3` off axis |
| s04 | baby1/2 (`nursery.left/right`, `79.4/80.6,0.38,0`) | 1.11 | `80,1.35,3.9` -> `80,0.95,0` | 3.8 | 26 | 131 | Clear; cradle front rail `0.56 m` < head |
| s05 | c2/filmcam (`silent.tramp`, `160,0,-0.3`) | 1.18 | `160.5,1.35,4.9` -> `160.75,1,0.2` | 5.0 | 26 | 139 | Clear; `filmcam` at `x=161.65` (>1.3 m clear) |
| s06 | marquee/queue (`cinema.front`, `240,0,0.6`) | 1.25 | `240,2.1,11.8` -> `240,2.2,-0.5` | 11.2 | 26 | 62 | Clear; pavement open, marquee `y=4.05` above |
