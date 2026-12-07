# bb-e1 Plan

## Files to write
- `src/sets/plane.js` (`createPlane`, closed-form `taxi`, `fly`, `land`, `wobble`, `engine`, `seat.pilot`)
- `src/sets/placeholder.js` (opt-in `plane`/`plane2` setOpts + prop routing)
- `src/characters/hairHatsProps.js` (`fedora`, `apron`, `mug`), `poses.js` (7 poses), `Character.js` (seat-up billboarding)
- `src/main.js` (`ride` transform + `pilot` pose), `src/core/timeline.js` (`ride`, `path`, `on`)
- `films/bb-e1/film.json` (8 s, 3-shot test film)

## Hardest two problems
1. Pure closed-form `land` (55% touch + 1 bounce + rollout + tail settle + 3 sparks) and `fly` banking with zero frame-to-frame state.
2. Rider `seat.pilot` world-transform billboarding so Tommy tilts with the plane in `s02` while his face stays readable in the side window (`rayOccluded`-clean glass).

## Requirement coverage
- `s01` (0-3 s): `land` from `[0,12,-60]` to `[0,0,0]` with Tommy riding (`pilot`), 3 touchdown sparks at 55%.
- `s02` (3-5 s): `fly` curve + `wobble` MCU, Tommy's face readable in side window (`depthWrite: false` glass).
- `s03` (5-8 s): MS 5-char line-up showing `drink`+`mug`, `wipeglass`+`apron`, `fedora`+`jawdrop`, `hiccup`, `slapcounter`.

## Framing table (_COMMON 7.2)
| Shot | Subject & Anchor | World Pos (mid) | Head Y (m) | Cam Pos -> Target | d (m) | mm | Head px | Line of Sight |
|---|---|---|---|---|---|---|---|---|
| s01 WS | tommy/plane (`center`) | [0,0,-17.4] touch | 1.46 | [8.2,2.3,3.2] -> plane | 22.3 touch / 8.9 stop | 38 | 45 touch / 114 stop | Clear (>=0.5 m outside wingspan) |
| s02 MCU | tommy/plane (`center`) | [1.2,18.6,0] | 20.06 | [6.98,20.06,0.4] -> [0.9,20.06,0.4] | 5.78 | 65 | 300 (285 ends) | Clear (>0.78 m past wingtip; strut z<=-0.1) |
| s03 MS | 5-char line-up (`center`) | x=-0.88..0.88, z=1.3..1.75 | 1.18 | [0,1.15,7.0] -> [0,1.15,1.6] | 5.25 front / 5.70 back | 45 | 229 front / 211 back | Clear (box at z=-0.9..0.1 behind cast) |
