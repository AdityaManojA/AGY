# Balloon Test Plan

Files: `src/sets/balloon.js`, `src/sets/index.js`, `src/light/presets.js`, `films/balloon-test/film.json`, `test/balloon-test/PLAN.md`.
Hardest problems:
1. Building a 16-gore lacquered Montgolfier envelope with raised gold gore seams, 5 trim rings, swags, and crown finial catching golden-hour env highlights without Z-fighting.
2. Framing 4 vertical shots across an 11.8 m balloon and 0.45 m toy passengers with clear cards, >=0.5 m ground clearance, and 4-layer hazy hillside depth (760+ crowns).

Framing table (1080x1920, predicted 0.5m px = 0.5 / (2*d*tan(fov/2)) * 1920):
| Shot | Subject & Anchor (World) | Ctr Y | Cam Pos -> Target | d (m) | mm | 0.5m px | LOS check |
|---|---|---|---|---|---|---|---|
| s01 (0-2.5s) | Balloon whole `balloon.basket` [0,0.3,0]..`top` [0,11.85,0] | 6.40 | [0,1.65,15.2] -> [0,6.4,0] | 15.92 | 28 | 47 px | Clear, >1.6m above lawn |
| s02 (2.5-4.5s) | Envelope lower half & gold bands [0,5.1,0] | 5.10 | [0,4.2,9.75] -> [0,5.1,0] (focus 7.1) | 9.79 | 50 | 136 px | Clear, >4.3m off shell |
| s03 (4.5-6.5s) | Rail & `basket.sheep/duck/rooster` [±0.58/0,0.3,0.78/0.88] | 1.42 | [0.25,1.62,6.10] -> [0,1.15,0.75] | 5.38 | 40 | 198 px | Clear, ropes at ±22.5deg |
| s04 (6.5-8.0s) | Rising balloon `field.ground` [0,0,4] -> +3m | 5.20 | [0,0.65,4.4] -> [0,5.2,0] | 6.34 | 24 | 101 px | Clear, 0.65m above lawn |

Card text fit (8% margin = 86.4px, max width 0.84*1080 = 907px):
- Panel "Sept 19, 1783" (0.3-2.3s): x=0.08 (86px), w=0.56 (605px <= 907px), y=0.06 (115..427px, above balloon top at 449px).
- Counter "Minutes aloft" (4.6-6.4s): x=0.08 (86px), w=0.44 (475px <= 907px), y=0.06 (115..305px, above basket/burner).

Look & requirements targets:
- `golden-hour`: sun key (-0.5,0.35,0.45), cool hemi fill, warm back rim, bloom 0.45, warm lifted blacks, 4-layer hills (768 round crowns + 48 cypresses) fading into cream fog.
- Shot 1 WS + panel; Shot 2 MCU orbit + DOF focus on envelope; Shot 3 MS rail + sheep(4.8)/duck(5.2)/rooster(5.6) peek + counter; Shot 4 low-angle rise(6.6 dur 1.4 h=3).
