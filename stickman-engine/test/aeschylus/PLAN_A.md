# PLAN_A: aeschylus shots s01-s12

Files written:
- `D:\Projects\AGY\stickman-engine\films\aeschylus\film.json` (cast + shots `s01`..`s12`, `0.00`..`18.38 s`, 30 fps)
- `D:\Projects\AGY\stickman-engine\test\aeschylus\PLAN_A.md`

## Frame-0 Tortoise Adjustment (for Shot 25 Worker)
- Camera kept exact: `pos = hill.bed + [0, 5.6, 0.35]` (`[0, 5.6, 0.50]`), `target = hill.bed + [0, 1.15, 0]` (`[0, 1.15, 0.15]`), `50 mm`.
- Because camera forward is `[0, -0.9969, -0.0784]` and camera up is `[0, 0.0784, -0.9969]`, a tortoise at `hill.bed + [0.12, 3.9, +0.22]` projects to `y_px = 964 px`, directly occluding `aeschylusscroll`'s head (`y_px = 966 px`).
- Adjusted frame-0 tortoise position to `hill.bed + [0.12, 3.9, -0.15]` (`[0.12, 3.9, 0.00]`, `y_px = 398 px`, upper third) using `fall` from `hill.bed + [0.136, 4.21, -0.17]` to `hill.bed + [0, 1.6, 0]`, `t: -0.6`, `dur: 1.75`, `spin: 1.5` (because `eagle.js` uses quadratic `u*u` gravity easing). Shot 25 should end with the tortoise at `hill.bed + [0.12, 3.9, -0.15]`.

## Timing Table (30 fps, contiguous)
| Shot | t0 (s) | t1 (s) | f0 | f1 | Frames | Set / Zone | Transition In | First Word (frame) |
|---|---|---|---|---|---|---|---|---|
| s01 | 0.00 | 1.10 | 0 | 33 | 33 | greece (hill) | open | "A" (f6) |
| s02 | 1.10 | 2.25 | 33 | 68 | 35 | greece (theater) | cut | "the" (f36) |
| s03 | 2.25 | 4.30 | 68 | 129 | 61 | desk-props (map) | wipeForeground (6f, left) | "Sicily," (f70) |
| s04 | 4.30 | 6.47 | 129 | 194 | 65 | greece (theater) | dissolve (8f) | "Aeschylus" (f132) |
| s05 | 6.47 | 7.72 | 194 | 232 | 38 | greece (plain) | dissolve (8f) | "He" (f197) |
| s06 | 7.72 | 9.30 | 232 | 279 | 47 | desk-props (scrolls) | wipeForeground (6f, right) | "He" (f234) |
| s07 | 9.30 | 10.25 | 279 | 308 | 29 | greece (temple) | dissolve (8f) | "Then" (f282) |
| s08 | 10.25 | 12.05 | 308 | 362 | 54 | greece (temple) | dissolve (8f) | "he" (f310) |
| s09 | 12.05 | 14.35 | 362 | 431 | 69 | greece (hill) | dissolve (8f) | "So" (f364) |
| s10 | 14.35 | 15.96 | 431 | 479 | 48 | greece (hill) | dissolve (8f) | "No" (f433) |
| s11 | 15.96 | 17.38 | 479 | 521 | 42 | greece (hill) | dissolve (8f) | "Nothing" (f482) |
| s12 | 17.38 | 18.38 | 521 | 551 | 30 | greece (hill) | dissolve (8f) | "Remember" (f524) |

## Framing Table (at `camera.to`, plus `arrive.from` check)
Formula: `headPx = 0.5 / (2 * d * tan(fov / 2)) * 1920`, where `tan(fov/2) = 18 / mm`. Caption band: `y = 1250..1440 px`.

| Shot | Subject | Anchor | World Pos | Head Centre Y (m) | Camera Pos -> Target (to) | d (m) | mm | Head Dia (px) | Face y_px | Line-of-Sight Check (>= 0.5 m clear) | Text-Fit / Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| s01 | `aeschylusscroll` + `tortoise` | `hill.bed` | `[0, 0, 0.15]` (tortoise `[0.12, 3.9, -0.15]` at f0) | 1.014 | `[0, 5.15, 0.465]` -> `[0, 1.15, 0.15]` (`from` `[0, 5.6, 0.5]`) | 4.60 (f0) / 4.15 (to) | 50 | 290 (f0) / 321 (to) | 966 (tortoise 398) | Clear; tortoise offset `-Z` so it sits above head, never occludes | First caption `"A falling"` at f0; bald head below tortoise |
| s02 | Empty theater + masks | `theater.stage` / `theater.masks` | `[90, 0.1, 0]` / `[93.2, 0.55, -3.6]` | n/a | `[90.2, 3.10, 11.0]` -> `[90.8, 1.15, -1.8]` | 13.00 | 24 | n/a (WS) | n/a | Row 4 (`r=11.3, h=2.02`) is 1.08 m below; Row 5 (`r=12.45, h=2.42`) is 0.96 m behind `from` (`11.8`) | Masks at `x=93.2` inside `24 mm` half-width `6.24 m` at `z=-3.6` |
| s03 | Greece/Sicily map + pin | `desk.pin` | `[0, 0.024, 0.04]` (pin `[-0.198, 0.026, 0.070]`) | n/a | `[0.0, 1.82, 0.56]` -> `[0.0, 0.024, 0.04]` | 1.87 | 40 | n/a (CU) | n/a | Lamp `[-0.58, 0.45, -0.38]` is > 0.7 m off-axis; clear | Visible width `0.947 m` (`0.909 m` post-drift); `0.84*W = 0.763 m >= 0.76 m` map sheet (> 8% margin) |
| s04 | `aeschylus` + `crowd` | `theater.stage` + `[0, 0, 2.8]` | `[90, 0.10, 2.8]` (crowd `[90, 0.82, 7.8]`, r=1.4) | 1.284 (1.124 bow) | `[90.0, 4.0, 9.6]` -> `[90.0, 1.4, 2.8]` | 7.31 | 28 | 102 (WS) | 982 | Sightline at `z=6.4..7.8` is `2.74..3.26 m`, > 0.67 m above crowd heads (`2.07 m`) | Crowd sits low (`y_px ~ 1200..1650`); Aeschylus >= 90 px |
| s05 | `hoplite` | `plain.run0` (`travel [6,0,0]`) | `[-94.. -88, 0, 0]` | 1.19 | `[-88.3, 1.35, 4.2]` -> `[-88.0, 1.05, 0.0]` (`36f` linear truck) | 4.22 | 35 | 221 (MS) | 899 | All plain props at `z <= -3.2`; nothing between `z=4.2` and `z=0` | `hoplite` centered across full 38-frame run |
| s06 | Scroll tower (90) | `desk.scrolltop` | `[0, 0.015..1.275, 0.04]` | n/a | `[0.0, 1.18, 2.05]` -> `[0.0, 0.92, 0.04]` (`36f` pedestal up) | 2.03 | 40 | n/a (MS) | n/a | Lamp & inkwell at `z = -0.36..-0.38` behind tower; clear | Visible H `1.82 m`, W `1.03 m`; 0.34 m scrolls fit easily |
| s07 | `seer` | `temple.seer` | `[0, 0, 88.9]` | 1.126 (peer) | `[0.30, 1.45, 93.50]` -> `[0.0, 0.85, 88.9]` | 4.65 | 50 | 287 (MCU) | 803 | Bowl (`[0, 1.05, 90]`) sits below sightline (`1.15 m` at `z=90`); columns at `x=±3.3` clear | `y_px = 803` (head `660..946`), well above caption band |
| s08 | `aeschylus` | `temple.visitor` + `[0.25, 0, -0.9]` | `[0.25, 0, 90.7]` | 1.184 (1.15 lookup) | `[-0.20, 1.45, 95.30]` -> `[0.18, 0.98, 90.7]` | 4.65 | 50 | 287 (MCU) | 847 | `cam.z = 95.30` (`from 95.48`) is `>= 0.52 m` inside `frontWall` (`z=96.0`) and clear of cols (`x=±1.5`) | `y_px = 847` (head `704..991`), clear of caption band |
| s09 | `aeschylus` | `hill.house` (`travel [2,0,4.65]`) | `[-2, 0, -4.5]` -> `[0, 0, 0.15]` | 1.184 | `[-0.2, 2.05, 2.6]` -> `[0.8, 2.15, 6.0]` | 7.38 (f0) / 5.98 (to) | 28 | 101 (f0) / 125 (to) | 940-950 | Camera `y = 2.05..2.15` clears all rocks (`y<=0.4`) and bed (`y<=0.7`) by > 1.3 m | Character >= 90 px across entire WS |
| s10 | `aeschylus` | `hill.bed` | `[0, 0, 0.15]` | 1.014 (sit) / 1.184 (stand) | `[0.25, 1.50, 4.85]` -> `[0.0, 0.90, 0.15]` | 4.75 | 40 | 225 (MS) | 909 / 833 | Rocks `[1.8, 3.6]` & `[-2.4, 4.2]` > 1.8 m lateral; clear | Seated & standing heads well above caption band |
| s11 | `aeschylus` | `hill.bed` | `[0, 0, 0.15]` | 1.014 | `[0.0, 0.55, 6.65]` -> `[0.0, 4.35, 0.15]` | 6.14 (f0) / 5.85 (to) | 24 | 104 (f0) / 110 (to) | 1528..1591 | Camera `y >= 0.55` clear of ground/grass (`y<=0.32`) | Face spans `1536..1646 px`, 100% below caption band (`1250..1440`); sky fills upper 75% |
| s12 | `eagle` (circling) | `hill.bed` | `[3.48..-1.82, 24.0, 3.74..4.93]` | n/a | `[0.0, 1.5, 8.0]` -> `[0.0, 23.5, 0.15]` | 22.13..22.26 | 35 | n/a (XWS) | eagle 420..576 | Clear open sky; no obstructions | Eagle inside 35 mm frustum (`ndcX -0.28..+0.54`) for 100% of shot |

## Word-Timed Actions Verification
| Shot | Cue Word | Word Onset (s / frame) | Action / SFX | Action Time (sRel / global s / frame) | Lead (frames) |
|---|---|---|---|---|---|
| s01 | "falling" | 0.337 s / f10 | `sfx: whoosh` | `t=0.25` / 0.25 s / f8 | -2 frames |
| s03 | "456" | 3.011 s / f90 | `map: pin` (`at: GELA`) & `sfx: thud` | `pin t=0.66` (2.91 s / f87), `thud t=0.70` (2.95 s / f88) | -3 / -2 frames |
| s04 | "biggest" | 5.043 s / f151 | `aeschylus: bow`, `crowd: cheer`, `sfx: crowdMurmur` | `bow/cheer t=0.64` (4.94 s / f148), `sfx t=0.60` (4.90 s / f147) | -3 / -4 frames |
| s05 | "fought" | 6.810 s / f204 | `sfx: whoosh` | `t=0.24` / 6.71 s / f201 | -3 frames |
| s06 | "ninety" | 8.461 s / f254 | `scrolls: grow` (from 7.9, dur 1.0) & `sfx: paper` | `grow t=0.18` (7.90 s), `paper t=0.68` (8.40 s / f252) | -2 frames (sfx) |
| s07 | "prophecy:" | 9.603 s / f288 | `seer: eyes wide` | `t=0.20` / 9.50 s / f285 | -3 frames |
| s08 | "falling" | 11.332 s / f340 | `aeschylus: lookup` + scared face (`wide`/`worried`/`o`) | `t=0.98` / 11.23 s / f337 | -3 frames |
| s09 | "outside." | 13.724 s / f412 | `aeschylus` walks `hill.house` -> `hill.bed` | `travel [2,0,4.65]` (arrives near bed on f412..431) | lands on word |
| s10 | "roof." | 14.672 s / f440 | `aeschylus: point` | `t=0.20` / 14.55 s / f437 | -3 frames |
| s10 | "walls." | 15.433 s / f463 | `aeschylus: wave` | `t=0.97` / 15.32 s / f460 | -3 frames |
