# PLAN: light-c1 (Characters + HUD Cards)
Files: `src/characters/hairHatsProps.js`, `src/characters/faces.js`, `src/characters/Character.js`, `src/cards.js`, `films/light-c1/film.json`, `test/light-c1/PLAN.md`.
Hardest 2 problems: (1) `onfire` around `rangerhat` without clipping into crown or eyes (hat-aware layout + brim/crown flames above `0.28 H`); (2) `hpbar` damage ghost & blink + `stat`/`float` pure-time rendering without overlapping `hpbar`, badge, hat, or caption band (`0.64-0.76`).
Coverage: s01 (`0-2s`) MS `roy` (`watercan`, `onfire` from `1.0s`) + `boss` (`walrusmoustache`), `hpbar` (`100->40`), `float` `"-15 HP"`; s02 (`2-4s`) CU `roy` (`brows:"none"`, `singed`, `smoke`), `hpbar` (`4` red blink), `stat` `cursed` (`line` at `3.0s`); s03 (`4-6s`) MS `roy` (`fishingrod` -> `stick`+`swingstick` at `5.0s`), `hpbar` (`100` green), `badge` `"STRIKE 7/7"`, `stat` `legendary`.
Look targets: outline `5-16 px`, `onfire` flame height `~0.33-0.42 H` (`~75 px` MS, `~120 px` CU), `hpbar` green `#5ad16a`/amber `#e7a83a`/red `#e05a4a`, card text width `<= 0.84 * 1080 = 907 px` (8% margin).

| Shot | Subject | Anchor & World | Head Y | Cam Pos | Cam Target | d (m) | mm | Head px | LOS Check |
|---|---|---|---|---|---|---|---|---|---|
| s01 | `roy` | `center` `[-0.45,0,1.6]` | `1.209` | `[0,1.13,6.95]` | `[0,1.05,1.6]` | `5.35` | `45` | `224` (MS) | Clear (`box` at `z=-0.4` behind) |
| s01 | `boss` | `center` `[0.45,0,1.6]` | `1.184` | `[0,1.13,6.95]` | `[0,1.05,1.6]` | `5.35` | `45` | `224` (MS) | Clear (`box` at `z=-0.4` behind) |
| s02 | `roy` | `center` `[0,0,1.6]` | `1.209` | `[0,1.22,5.36]` | `[0,1.21,1.6]` | `3.76` | `50` | `355` (CU) | Clear (`box` at `z=-0.4` behind) |
| s03 | `roy` | `center` `[0,0,1.6]` | `1.209` | `[0,1.13,6.95]` | `[0,1.05,1.6]` | `5.35` | `45` | `224` (MS) | Clear (`box` at `z=-0.4` behind) |

Text/HUD fit: `hpbar` `x 0.05 y 0.04 w 0.62` (`54-724px`, `y 77-189px`); `badge` `x 0.56 y 0.12` (`w~324px`, right margin `151px > 86px`); `stat` s02 `y 0.13` / s03 `y 0.18` (`w 0.88 = 950px`, auto-fit text `<=880px`, bottom `<=562px < 1229px`); `float` `x 0.34 y 0.38` (`<=907px` width, above `0.64`).
