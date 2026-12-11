# molasses Film Plan

## Files to Write
- `films/molasses/film.json` (23 shots, 0.00-53.70 s, `northend` set, full cast, cards, captions, SFX)
- `test/molasses/PLAN.md` (this plan)

## Hardest Two Problems
1. Framing 65%+ medium/close shots (head diameter 224-436 px, ~1/3 frame in CU/MCU) across 23 beat-aligned cuts with faces in the upper-middle and captions at `centerY: 0.78` in the lower third, while keeping `fog-day` aftermath shots within 3.0 m so Pasquale, the neighbour, the knee-deep stuck rescuer, and rich dark-brown molasses stay crisp and readable.
2. Staging the low-angle curling wave shots (`s12` p 0.20->0.40 from `z = 8.4`, `s13` p 0.40->0.58 from `z = 16.5`) down Commercial St so the ~7.2 m overhanging crest fills into the top half of frame against open sky with Pasquale (`expr: "scared"`, `run`, glancing back in `s13`) close to camera in the lower-left third (`d = 2.8-3.2 m`, ~1/4 frame height).

## Requirement Coverage
- **Beats & rhythm**: 23 shots cutting 2-4 frames before each sentence onset (`0.00-53.70 s`), mirror medium opening `s01` & ending `s23` (`tank.drip`, identical `[9.25, 0.58, -10.25] -> [6.30, 0.98, -13.60]` camera at `21 mm` framing Pasquale at ~1/3 frame height in the lower half with tank wall on the right & sky top-left).
- **Cast & expressions**: Fixed `pasquale` (`#3d6b9c`, `flatcap`, `tincup` held clear of face in `s03`), `treasurer` (`capsule-tall`, `suit`, `roundglasses`, `moustachecurl`), `neighbour` (`burly`, `apron`, `walrusmoustache`), 3 bucket kids (`watercan`), `rescuer` (`copcap`, `badge`, knee-deep `y = -0.14` struggling `determined`/`scared` in `s16`), 2 bystanders; `expr` set on every key, zero neutral faces.
- **Story & light**: `warm-day` WNW street/sky daylight framing for `s01`-`s04` & `s06`, `s14` crushed shed + bent elevated girder + brown flood, `s17` outside street push-in on burst tank seam, `s21` perpendicular west camera `[-4.0, 1.35, -5.75] -> [-7.6, 1.05, -5.75]` clear of `ENGINE 31` & `BAKERY` signs; `street-dusk` scale (`s05`), `night-lanterns` (`s07`), `dawn` Jan 15 & ending (`s08`, `s22`, `s23`), `fog-day` aftermath (`s15`-`s16`); bold >=72 px `title`-style top-third cards (`{2.3 MILLION} GALLONS`, `{JAN 15,} 1919`, `{25 FT} HIGH`, `{35 MPH}`, `{6 INCHES}`, `STRICTER {BUILDING CODES}`).
- **Target metrics**: Head diameter 224-436 px in CU/MCU/MS; `dress` on `cobble`/`dirt` with `keepClear`/`cameraClear` every shot; <= 7 SFX hits per 10 s.
