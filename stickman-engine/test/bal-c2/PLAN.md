# bal-c2 Plan

Files: `src/sets/balloon.js`, `films/bal-c2/film.json`, `test/bal-c2/PLAN.md`.

Hardest problems:
1. Pure-function anims across multi-stage props (`fuel` arcs + fire flare + persistent items; `sheep` kick + `rooster` ouch feathers; `smoke` dense grey-brown column into envelope throat) without breaking `balloon-test`.
2. Aerial 45 m WS at 28 mm looking 30-60 deg down toward -z with no terrain/hill edges and clean separation from the `[120, 0, 0]` meadow zone.

Framing table (`1080x1920`, 30 fps, `golden-hour`):
| Shot | t0-t1 | Subject & Anchor (world) | Head Y | Cam Pos -> Target | d (m) | mm | Head px | LoS (>=0.5m clear) |
|---|---|---|---|---|---|---|---|---|
| s01 | 0-2 | King/Queen `royal.king`/`queen` [-8.62/-7.38,0.6,6.85] | 1.61 | [-8,1.85,12.9] -> [-8,1.75,6.85] | 6.05 | 35 | 154 | clear (canopy y=2.75 > ray 1.77) |
| s02 | 2-4 | Brazier/fuel/smoke `field.brazier` [0,1.80,-0.18] | 1.80 | [0.20,2.18,2.90] -> [0,1.82,-0.18] | 3.10 | 50 | 430 | clear (rail y=1.30 < ray 1.98; arcs +-0.78x) |
| s03 | 4-5.5 | Basket animals `basket.*` [+-0.58/0,0.3,0.78..0.88] | 1.46 | [0.12,1.72,4.65] -> [0.05,1.35,0.80] | 3.85 | 40 | 277 | clear (heads 1.46 > rail 1.30) |
| s04 | 5.5-7 | Riding stickmen `seat.a`/`b` [+-0.28,0.36+y,0.62] | 1.37+y | [0,2.25..8.25,6.2] -> [0,1.35..7.35,0.55] | 5.72 | 35 | 163 | clear (tracks rise; ray 1.47 > rail 1.30) |
| s05 | 7-8.5 | Ground animals `meadow.*` [119..121,0.015,-0.5] | 0.65 | [120,1.08,4.90] -> [120,0.65,-0.50] | 5.42 | 35 | 172 | clear (fg flat; balloon z=-3.2, fence z=-7.5) |
| s06 | 8.5-10 | Field + balloon (y+30m) `field.crowd` [0,0,8] | 0/35 | [0,45,30] -> [0,12,-18] | 58.2 | 28 | 15/24 | clear (cam y=45 > crown 41.85; 34.5deg down) |

Look targets: `bal-c2` frames 30 (s01 royal stand), 90 (s02 wool mid-arc + smoke), 140 (s03 kick + ouch), 190 (s04 riders +3.5m), 230 (s05 meadow animals), 280 (s06 aerial 45m).
