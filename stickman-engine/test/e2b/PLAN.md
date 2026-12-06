# e2b Plan: Desk Props & Insert Options
Files: `src/sets/deskProps.js`, `src/sets/inserts.js`, `films/e2b/film.json`, `test/e2b/PLAN.md`.
Hardest two problems: (1) preventing spotlight blowout on paper surfaces under `canteen-spotlight` (solved with `#cbb994` albedo, `roughness: 0.9`); (2) deterministic closed-form `tally` count-up + canvas redraw without `Math.random` or clock state.
Test film `e2b` (9s, 270f): `s01` newspaper+spin, `s02` tally+countBirds/countBullets+chalk dust, `s03` letter+thumbprint, `s04` office-desk+paperTitle/stampText+slam, `s05` hall+scrollText/bannerText+unroll.
Measurable aims: headline/row screen height >= 65 px at 1080x1920 (80%+ item width); desk paper luma 0.45-0.78 (no clipping); `plimsoll-demo` unchanged.

## Framing Table (`headPx = 0.5 / (2 * d * tan(fov/2)) * 1920`, `actors: none`)
| Shot | Set / Anchor | Anchor Pos | Camera Pos | Target | d (m) | mm | Head px | Item Width % | LOS Clear |
|---|---|---|---|---|---|---|---|---|---|
| s01 | desk-props / item.centre | [0,0.03,0.04] | [0,2.50,2.26] | [0,0.024,0.04] | 3.33 | 85 | 681 | 80.8% (0.64m) | >1.5m clear |
| s02 | desk-props / item.centre | [0,0.03,0.04] | [0,2.40,2.45] | [0,0.05,0.04] | 3.37 | 85 | 673 | 84.8% (0.68m) | >1.5m clear |
| s03 | desk-props / item.centre | [0,0.03,0.04] | [0,2.38,2.15] | [0,0.022,0.04] | 3.16 | 85 | 717 | 82.2% (0.62m) | >1.5m clear |
| s04 | office-desk / desk.center | [0,0.02,0.05] | [0.02,2.35,2.12] | [0.02,0.022,0.08] | 3.10 | 85 | 731 | 84.1% (0.62m) | >1.5m clear |
| s05 | hall / hall.lectern | [0,0,-0.4] | [0.05,1.72,2.65] | [0,1.85,-1.0] | 3.65 | 35 | 256 | 54% scroll | >2.0m clear |
