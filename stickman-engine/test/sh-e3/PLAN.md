# PLAN: sh-e3 (Crowd, Loose Hats, Calendar, Courtroom Props)

## Files to write
- `src/sets/crowd.js`, `src/sets/looseHats.js`, `src/sets/deskProps.js`, `src/sets/inserts.js`, `src/sets/placeholder.js`, `films/sh-e3/film.json`, `test/sh-e3/PLAN.md`

## Hardest two problems
1. Keeping 1200 instanced stickmen within <=12 draw calls and zero per-frame allocations while supporting 7 closed-form behaviours and deterministic brawl hat-pops.
2. Sizing calendar, headline, nameplate, and banner text so every block fits with >=8% margin and reads crisply in INS/MS shots.

## How sh-e3 exercises requirements
- Shot 1 (`0-4 s`, `placeholder`): 400-person crowd (`strawhat` 0.5 / `flatcap` 0.5) mills then brawls at 1.5 s (hats pop every 0.3 s), plus `looseHats` `fly` (n=12) at 2.0 s.
- Shot 2 (`4-6 s`, `desk-props`): `calendar` starts `"SEPT 15"`, flips to `"SEPT 13"` at 4.5 s (t=0.5).
- Shot 3 (`6-9 s`, `hall`): brass `nameplate` `"MAGISTRATE PETER A. HATTING"`, `bannerText` `"NIGHT COURT"`, `gavel` `slam` at 7.0 s (t=1.0).

## Framing table (1080x1920, fov = 2*atan(18/mm))
| Shot | Subject & Anchor | World Pos | Head Y | Cam Pos -> Target | Dist (m) | mm | Head px | Line of Sight |
|---|---|---|---|---|---|---|---|---|
| s01 | crowd (`center`) | [0, 0, 0] | 1.25 | [0.8, 3.6, 11.0] -> [0, 1.0, 0] | 11.33 | 35 | 82 | Clear; box at z=-0.4 behind |
| s02 | calendar (`item.centre`) | [0, 0.03, 0.04] | n/a | [0, 1.45, 1.25] -> [0, 0.08, 0.04] | 1.83 | 50 | n/a | Clear; W_vis=0.74m, cal=0.58m |
| s03 | lectern/banner (`hall.lectern`) | [0, 0.86, -0.07] | 1.55 | [0.25, 1.55, 5.2] -> [0, 1.45, -1.0] | 5.53 | 28 | 135 | Clear; W_vis=6.54m at banner |
