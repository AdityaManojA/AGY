# PLAN_B: Balloon Shots s13-s23 (18.92 to 37.60 s)

## Files to write
- `films/balloon/shots_b.json` (11 shots: `s13`..`s23`, 18.92..37.60 s, 30 fps)
- `test/balloon/PLAN_B.md` (this plan, framing table, and Shot 1 frame-0 assumptions)

## Hardest two problems
1. **Shot 23 -> Shot 1 loop reconciliation**: Matching Shot 23's last rendered frame (`frame 1127`, `tRel = 1.80` s) to Shot 1's `frame 0` (`tRel = 0.0` s) with `arrive.frames = 54` (`inOutCubic`, zero drift at `localFrame = 54`) and `rise` time-shifted by `+1.80` s (`t: 1.20` in `s23` vs `t: -0.60` in `s01`). Note: `balloon.js` sway (`roll`/`pitch`/`bobY`) evaluates `tRel` directly, so `roll` at `tRel = 1.80` is `+0.98 deg` vs `0 deg` at `tRel = 0.0`.
2. **Cards + Caption Band clearance**: Keeping all subjects/faces below `y = 0.32` (`614 px`) while Cards 5-9 are visible and outside `y = 1250..1440 px`, plus routing `s16 -> s17` via an exact computed `continuous` join and keeping `s20`'s two foreground crowd witnesses below the basket sightline.

## Assumed Shot 1 Frame-0 State (for orchestrator reconciliation)
- **Camera**: `mm: 40`, `pos: [1.50, 1.50, 4.65]`, `target: [0.0, 1.85, 0.30]`, `roll: 0` (at `t = 0.0`, i.e., `arrive.from` or `to` at frame 0 before drift).
- **Balloon anim (`s01`)**: `[{ "t": -0.60, "do": "rise", "dur": 2.2, "height": 4.0 }]` -> at frame 0 (`tRel = 0`), `u = 0.60/2.2 = 0.2727`, `riseY = +0.324 m`, `swayAmp = 0.75`.
- **Animals (`s01`)**: `sheep`, `duck`, `rooster` each `[{ "t": -0.50, "do": "peek" }]` -> `peekAmount = 1.0` at frame 0.
- **In `s23`**: `balloon` `[{ "t": 0.0, "do": "tethered" }, { "t": 1.20, "do": "rise", "dur": 2.2, "height": 4.0 }]`; animals `[{ "t": -0.50, "do": "peek" }]`; `crane` `arrive.frames = 54` to `{ pos: [1.50, 1.50, 4.65], target: [0.0, 1.85, 0.30], mm: 40, roll: 0 }`, `drift: { push: 0, pedestal: 0, rollDeg: 0 }`.

## Framing Table (at shot `to` / end unless noted; 1080x1920, 30 fps)

| Shot | Subject (Anchor & World Pos) | Head Y (m) | Camera Pos -> Target | Dist (m) | mm | Pred Head (px) | Line of Sight & Margins (<0.35m / 1m) |
|---|---|---|---|---|---|---|---|
| s13 | `king` (`royal.king` `[-8.62,0.6,6.85]`), `queen` (`royal.queen` `[-7.38,0.6,6.85]`) | 1.614 / 1.784 (`king`), 1.589 (`queen`) | `[-8.0,1.85,11.90]`->`[-8.0,1.78,11.55]` tgt `[-8.0,1.68,6.85]` | 4.74 | 40 | 225 | Clear: stanchions at `z=8.78` (`y=0.78`) well below ray (`1.74 m`); no solid < 1 m. Head `y=913..1001 px`. |
| s14 | `balloon` (`[0,0.3..11.85,0]`->`[0,25.3..36.85,0]`), `crowd` (`[0,0,-7.5]`) | n/a (env `328 px` w) | `[0,0.65,4.20]`->`[0,0.80,4.80]` tgt `[0,3.8,0]`->`[0,26.5,0]` | 5.28->26.15 | 24 | n/a (55 crowd) | Clear: stakes `2.9 m` away, crowd `>=7.2 m` away; balloon `y=896..973 px` at end, below Card 5 (`<=384 px`). |
| s15 | `balloon` (`[0,28.3,0]`->`[0,26.3,-32]`), `crowd` (`field.crowd`) | n/a | `[5,54,18]`->`[2,56,2]` tgt `[0,24,-24]`->`[0,30,-36]` | 45.2->37.8 | 28 | n/a | Clear: aerial `54..56 m` up (`-35 deg`), `>=15 m` from balloon; balloon `y=796..1137 px`, below Card 6 (`y<=0.32`). |
| s16 | `gduck` (`meadow.duck` `[120.0,0.015,-0.4]`) | 0.575 (hop 0.815) | `[120.2,0.78,2.55]`->`[120.1,0.74,2.40]` tgt `[120,0.55,-0.4]` | 2.81 (2.70 end) | 40 | n/a (animal ~120) | Clear: open meadow grass; `gduck` `y=680..950 px`, below Card 7 (`<=450 px`) & above captions (`1250 px`). |
| s17 | `gsheep` (`meadow.sheep` `[119.0,0.015,-0.5]`) | 0.555 (graze 0.305) | `[120.096,0.7324,2.288]`->`[119.0,0.72,2.35]` tgt `[120,0.55,-0.4]`->`[119,0.55,-0.5]` | 2.86 | 40 | n/a (animal ~110) | Clear: continuous join from `s16` (`pos=[120.096,0.7324,2.288], roll=0.5`); `y=967..1154 px`. |
| s18 | `grooster` (`meadow.rooster` `[121.0,0.015,-0.5]`) | 0.715 (comb 0.885) | `[121.2,0.80,2.05]`->`[121.1,0.76,1.88]` tgt `[121,0.62,-0.5]` | 2.39 | 50 | n/a (animal ~130) | Clear: open meadow grass; `grooster` `y=681..1249 px`, below Card 7 (`<=450 px`) & above captions. |
| s19 | `guide` (`meadow.rooster`+`[0.85,0,0.15]` = `[121.85,0.015,-0.35]`), `grooster` | 1.199 (`guide`) | `[121.55,1.08,3.90]`->`[121.45,1.02,3.60]` tgt `[121.45,0.90,-0.42]` | 4.02 | 35 | 232 (`guide`) | Clear: `0.9 m` beside `grooster`, `1.85 m` from `gduck`; `guide` head `y=821 px`, `grooster` `1053 px`. |
| s20 | `sheep`/`duck`/`rooster` (`[-0.58..0.58,1.45,0.78..0.88]`), 2 crowd (`[0,0,2.6] r=0.55`) | 1.44..1.49 (animals) | `[0.15,2.25,5.40]`->`[0.05,2.18,5.10]` tgt `[0,1.25,0.80]` | 4.40 | 40 | n/a (animals ~115) | Clear: witnesses at `z=2.05..3.15` (`y=1.25`) sit `>=1.95 m` from lens & `0.23 m` below animal sightline; animals `y=815..1013 px`, below Card 8 (`<=315 px`). |
| s21 | `pilatre` (`seat.a`), `arlandes` (`seat.b`) (`y=10->17` m) | 11.374->18.544 | `[-0.5,12.4,5.2]`->`[0.4,19.65,5.2]` tgt `[0,11.65,0.62]`->`[0,18.85,0.62]` | 4.67 | 40 | 228 | Clear: ray at rail (`z=1.19`) clears rail top by `0.17..0.35 m`; heads `y=1086..1100 px`, hats `887..901 px` (below Card 9 `<=315 px`). |
| s22 | `king` (`[-8.62,0.6,6.85]`), then `prisoner` (`balloon.basket`+`[-1.45,-0.3,1.45]`=`[-1.45,0,1.45]`) | 1.614/1.784 (`king`), 1.159 (`prisoner`) | `[-8.62,1.85,11.45]`->`[-1.45,1.28,6.05]` tgt `[-8.62,1.65,6.85]`->`[-1.45,1.05,1.45]` | 4.60 | 40 | 232 | Clear: `pos` sweep stays `>=1.25 m` clear of royal stand & `4+ m` clear of stakes; heads `y=904..909 px`. |
| s23 | `balloon` (`rise` at `1.20`), `sheep`/`duck`/`rooster` (`peek` `-0.5`) | 1.464..1.494 (end) | `[3.8,1.9,8.8]`->`[1.50,1.50,4.65]` tgt `[0,3.8,0]`->`[0,1.85,0.30]` | 9.77->4.61 | 28->40 | n/a | Clear: no crowd; ends `tDrift=0` at exact Shot 1 frame-0 camera; animals `y=1076..1131 px`. |
