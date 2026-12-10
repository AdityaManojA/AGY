# PLAN: manhattan-test

Files: `src/sets/manhattan.js`, `films/manhattan-test/film.json`, `test/manhattan-test/PLAN.md`.
Hardest two problems: (1) keeping the 40 m Citicorp stilts, cantilevered corners, St Peter's, and 45-deg roof crisp while toggling 80% transparency for the bronze-red 8-storey chevron X-ray and damper cutaway; (2) lighting four spatially separated zones (`[0,0,0]`, `office [200,0,0]`, `joint [-200,0,0]`, `sea [0,0,400]`) cleanly under existing presets without fog washout or void edges.
Test coverage: s01 day street upward view + tower sway; s02 tower xray + wind on; s03 joint zone + bolts snap at 4.3s; s04 night + nightwork welding flicker; s05 storm sea zone + hurricane on + turn out to sea at 8.6s.
Targets: mean luma 0.42-0.62 (day/interior), 0.25-0.42 (night/storm); HSV saturation 0.45-0.70; unlit emissives `toneMapped: false`; head px 100-240; >=12 distinct props in street & office views.

| Shot | Subject & Anchor (World Pos) | Head Y | Cam Pos -> Target | d (m) | mm | Head px | Line-of-Sight Check |
|---|---|---|---|---|---|---|---|
| s01 | `gus` @ `street` `[0,0,-14]` + Tower | 1.184 | `[-2.0,1.2,-19.2]` -> `[0,10.0,-1.0]` | 4.85 | 21 | 115 | Clear; cars outside `x[-3..1.5]`, lamps at `x=±4.5`; lens >1.3 m above road |
| s02 | Citicorp Tower `[0,0..40,0]` (no actor) | n/a | `[-18,10,-22]` -> `[0,20,0]` | 30.1 | 21 | n/a | Clear above avenue (`y=10`); outer buildings at `r>=35` behind camera |
| s03 | `gus` @ `joint` `[-200.9,0,0.4]` + Joint | 1.184 | `[-200.1,1.45,3.6]` -> `[-200.1,1.5,-0.6]` | 3.20 | 24 | 200 | Clear; work lights at `x=-202.2,-197.2`, front wall at `z=4.6` (1.0 m clear) |
| s04 | `gus` @ `street` `[0,0,-14]` + Night Tower | 1.184 | `[2.2,1.25,-19.4]` -> `[0,11.5,-0.5]` | 5.75 | 21 | 97 | Clear; cars/lamps outside sightline cone, lens 1.37 m above road |
| s05 | Hurricane `[9..22,2.2,403..412]` @ `sea` | n/a | `[3,34,372]` -> `[2,1.5,402]` | 44.3 | 22 | n/a | Clear aerial view; coastline at `x<=-5`, clouds `y=2.2` (>30 m below lens) |
