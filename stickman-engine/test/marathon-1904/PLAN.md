# Plan: marathon-1904

## Files to write
- `films/marathon-1904/film.json` (24-shot full film, 0-51.0 s, 30 fps, 1080x1920)
- `test/marathon-1904/PLAN.md` (this file)

## Hardest two problems
1. **Framing 75% medium/close shots without blocking sightlines or clipping props**: Use exact `d = (26.67 * mm * scale) / px` camera distances (2.2-3.4 m at 30-40 mm for 240-450 px heads) and keep road cameras south of `z=-1.6` (well), `z=-4.5` (orchard), and `z=6.3` (broken car), plus stadium cameras inside `z=3.15` or east of the finish post (`[300, 0, 3.55]`), with `keepClear`/`cameraClear` around every actor and lens.
2. **Continuous beat alignment and visual clarity across 3 lighting moods**: Cut all 24 shots on `words.json` sentence boundaries minus 3 frames (`0.10 s`), transition from `"warm-day"` dusty road (`dust` 0.40-0.80) to `"golden-hour"` orchard shade (`s13`-`s14`) to `"street-day"` stadium (`s16`-`s17`, `s21`-`s22`), and end `s24` with `s01`'s exact camera/anchor.

## Verification mapping
- **Hook & callback**: `s01` (0-2.15 s) and `s24` (48.89-51.0 s) share identical camera/anchor (`well`, `bucket: "full"`, empty road); title card `"The worst {OLYMPIC} race ever run"` on 0-5.0 s; captions at `centerY: 0.705`.
- **Road & dust**: `s04` (`90°F` sun-baked wide, `handonhead` brow-wipe), `s05` (`car: "driving"`, `dust: 0.80`, `driver`+`official`), `s06` (runners `hiccup` coughing CU), `s07`-`s08` (`organiser` w/ `readpaper` + barrels + `NO WATER`).
- **Lorz & Carvajal**: `s09` (`MILE 9` cramp `stomp`->`sit`), `s10` (`ride: car.back`, `wave`), `s11`-`s12` (`carvajal` `tipcoins`), `s13`-`s14` (orchard `holdup` apples & `sit`/`asleep` + `4th`).
- **Stadium & Hicks**: `s15` (`car: "broken"` w/ steam), `s16`-`s17` (stadium crowd + breaking `tape`), `s18` (`cut` to `official` pointing + `lorz` caught), `s19`-`s21` (`hicks` `drink` w/ 2 trainers, carried at `y=+0.22` feet running), `s22` (`14 / 32 FINISHED`), `s23` (CU Otto + full bucket).
