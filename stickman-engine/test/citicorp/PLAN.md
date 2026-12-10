# PLAN: citicorp

Files: `src/sets/manhattan.js`, `films/citicorp/film.json`, `test/citicorp/PLAN.md`.
Hardest two problems: (1) keeping the 45-degree silver roof wedge solid & closed in `s02` while placing the `damper` cutaway window and sliding concrete block high enough inside the wedge (`y=33.35..34.8`) to clear the `y=32` sill from `s21`'s `y=22` orbit camera; (2) framing the low 3/4 SW corner in `s03` so the overhanging corner and both middle stilts read against sky with St Peter's Church and 3 plaza pedestrians for scale, plus turning `sea` into a 3D US East Coast map with stacked hurricane clouds, rain bands, and Manhattan's glinting silver wedge.
Targets: mean luma 0.42-0.62 (day/office/golden-hour), 0.25-0.42 (night/storm); unlit emissives `toneMapped: false`; head px 80-360; >=10 distinct objects in exterior shots.

| Shot | Subject & Anchor (World Pos) | Head Y | Cam Pos -> Target | d (m) | mm | Head px | Line-of-Sight Check |
|---|---|---|---|---|---|---|---|
| s01 | `eng` @ `street` `[0,0,-14]` + Tower | 1.184 | `[-1.7,1.25,-19.2]` -> `[0,10.0,-1.0]` | 4.79 | 21 | 117 | Clear; `1.55 m` clear of `mayorCar` |
| s02 | Citicorp Tower `[0,0..40,0]` (45° wedge) | n/a | `[-10.0,12.0,-24.0]` -> `[0,22.0,0.0]` | 27.9 | 21 | n/a | Clear elevated crane above street (`y=12`) |
| s03 | SW corner `[ -4,9,-4 ]`, 2 stilts, Church, 3 peds @ `plaza` | 1.15 | `[-7.5,0.55,-7.8]` -> `[-2.0,6.0,-2.0]` | 9.6 | 19 | 80 | Clear low 3/4 SW view on plaza; >=3 m clear of trees/newsstand |
| s04 | `eng` @ `office` `[200,0,-2.15]` + `phone` | 1.184 | `[201.1,1.32,1.3]` -> `[200.2,1.05,-1.5]` | 3.62 | 24 | 177 | Clear; `1.98 m` clear of desk front |
| s05 | `eng` @ `office` `[200,0,-2.15]` + papers | 1.184 | `[199.6,1.32,0.8]` -> `[200.0,1.12,-1.9]` | 2.98 | 26 | 233 | Clear; `1.48 m` clear of desk front |
| s06 | `eng` CU (`jawdrop`, `wide/worried/o/sweatdrop`) | 1.184 | `[199.9,1.24,0.0]` -> `[200.0,1.16,-2.15]` | 2.15 | 29 | 360 | Clear; `0.675 m` clear of desk front |
| s07 | Chevron Joint `[-199.6,1.85,-0.9]` (`bolts`) | n/a | `[-199.6,1.85,1.8]` -> `[-199.6,1.85,-0.9]` | 2.70 | 28 | n/a | Clear; work lights at `x=-202.2,-197.2` |
| s08 | Tower `xray` + `wind` `[0,0..40,0]` | n/a | `[-16.0,9.0,-20.0]` -> `[0,20.0,0.0]` | 27.9 | 21 | n/a | Clear elevated 3/4 view (`y=9`) |
| s09 | Chevron Joint `[-199.6,1.85,-0.9]` (`snap`) | n/a | `[-199.6,1.85,1.4]` -> `[-199.6,1.85,-0.9]` | 2.30 | 30 | n/a | Clear; `2.3 m` clear of joint |
| s10 | Storm Tower `sway` `[0,0..40,0]` | n/a | `[11.0,4.5,-24.0]` -> `[0,20.0,0.0]` | 30.6 | 21 | n/a | Clear above avenue (`y=4.5`) |
| s11 | US East Coast + 3D Hurricane `[7,2.5,403]` | n/a | `[1.5,20.5,433.0]` -> `[1.0,1.5,400.0]` | 38.1 | 20 | n/a | Clear 31° aerial view framing coast, NYC & storm |
| s12 | `eng` @ `office` (`worried` -> `grabhead`) | 1.184 | `[200.4,1.28,0.4]` -> `[200.0,1.15,-2.15]` | 2.58 | 27 | 279 | Clear; `1.08 m` clear of desk front |
| s13 | `eng` + `boss` @ `street` `[±0.65,0,-14]` | 1.184 | `[-0.2,1.35,-18.0]` -> `[0,1.6,-14.0]` | 4.01 | 26 | 173 | Clear; `1.2 m` clear of `mayorCar` |
| s14 | Night Tower + `nightwork` `[0,0..40,0]` | n/a | `[-11.0,2.5,-24.0]` -> `[0,20.0,0.0]` | 31.6 | 21 | n/a | Clear above avenue (`y=2.5`) |
| s15 | `weld` @ `joint` `[-200.9,0,0.4]` + `weld` | 1.184 | `[-200.0,1.45,3.5]` -> `[-200.1,1.5,-0.6]` | 3.23 | 24 | 198 | Clear; `1.1 m` clear of front wall |
| s16 | Hurricane Ella + red arrow -> NYC `[-7.3,2.5,396.5]` | n/a | `[-1.0,18.5,431.0]` -> `[-0.5,1.5,399.5]` | 35.8 | 20 | n/a | Clear 28° aerial view framing NYC, arrow & 3D storm |
| s17 | `cop` @ `street` `[0,0,-14]` + `evac` | 1.184 | `[-1.8,1.35,-19.2]` -> `[0,2.4,-13.5]` | 5.50 | 22 | 107 | Clear; `1.45 m` clear of `mayorCar` |
| s18 | Storm moving E `[4..17.5,2.5,401..405]`, arrow fading | n/a | `[3.5,21.5,434.5]` -> `[3.0,1.5,400.5]` | 39.4 | 20 | n/a | Clear 30° aerial view framing NYC & eastward storm |
| s19 | `eng` @ `street` `[-5.4,0,-14]` + `newspaper` | 1.184 | `[-6.3,1.35,-17.6]` -> `[-6.3,1.25,-13.8]` | 3.71 | 24 | 173 | Clear; `0.84 m` clear of `mayorCar` |
| s20 | `eng` (`sitsmug`) @ `office` `[200,0,-2.15]` | 1.014 | `[200.6,1.25,0.5]` -> `[200.0,1.08,-2.0]` | 2.72 | 26 | 255 | Clear; `1.18 m` clear of desk front |
| s21 | Tower `golden-hour` + wedge `damper` cutaway | n/a | `[15.0,22.0,-23.0]` -> `[0,22.0,0.0]` | 27.5 | 20 | n/a | Clear orbit facing SE roof-wedge cutaway & sliding block |
