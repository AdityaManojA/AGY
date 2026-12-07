# bb-e2 PLAN
Files: `src/sets/street.js`, `films/bb-e2/film.json`, `test/bb-e2/PLAN.md`.
Hardest problems:
1. `street-night` fog (`near 28, far 95`) erases `river` water/skyline from `y=120` unless `river` materials set `fog: false`.
2. Keeping `straw-hat` byte-identical while adding `heights`, `field`, `river`, `avenue.land`, and `plane`/`plane2` wiring.

## Framing Table (1080x1920, px = 0.5 / (2*d*tan(fov/2)) * 1920 = 26.67*mm/d)
| Shot | Subject & Anchor | World [x,y,z] (mid) | Head y | Cam Pos -> Target | d (m) | mm | Head px | LoS Check |
|---|---|---|---|---|---|---|---|---|
| s01 (0-2.5s) | `plane`+`tommy` (`heights.land`) | [-120,0,-19.4] | 1.45 | [-124.5,1.4,12] -> [-117.5,3,-10] | 31.7 | 26 | 21.9 | Clear (roadway >1m from kerb) |
| s02 (2.5-4.5s) | `plane`+`tommy` (`field.plane`->`runway`) | [-142,0,-125] | 1.45 | [-120,3.2,-104] -> [-142,2.2,-136] | 30.5 | 28 | 24.5 | Clear (open grass >15m from props) |
| s03 (4.5-6.5s) | `plane`+`tommy` (`river.centre`) | [0,121,140] | 122.45 | [-18,122,144] -> [10,118,136] | 18.5 | 28 | 40.4 | Clear (open air y=120m) |
| s04 (6.5-8.0s) | `plane2`+`tommy` (`avenue.land`) | [0,0.45,-100.8] | 1.90 | [-5.25,1.5,-77] -> [1.5,2.2,-96] | 24.4 | 28 | 30.6 | Clear (18m avenue >3.5m from kerb) |

Requirements shown: f40 `plane` touchdown + neon `BAR` in `heights`; f105 `plane` taxi + hangar/windsock/fence in `field`; f165 `plane` wobble + water glints/bridge/skyline/moon in `river`; f225 `plane2` landing at `avenue.land`.
