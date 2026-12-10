# PLAN: u1-faces

Files: `src/characters/faces.js`, `src/characters/hairHatsProps.js`, `src/characters/Character.js`, `films/u1-faces/film.json`, `test/u1-faces/PLAN.md`.
Hardest two problems: (1) keeping close-up (35% frame height = ~667 px head) outlines, eye whites, and gradient washes crisp without polygon faceting or Z-fighting; (2) keeping extras (`anger`, `sweatbig`, `zzz`, `sparkle`) clear of wide/low hat brims (`brodie`, `stahlhelm`, `campaign`) while keeping all legacy keys unchanged.
Note: `src/core/timeline.js` (`FACE_KEYS`) is outside the write allowlist and needs `'expr'` added so `validateFilm` accepts `"expr"` in `faces[]`.
Targets: CU head 657-680 px (34.2-35.4% of 1920), MS head 167 px (8.7%), zero eye-white Z-fighting, zero hat/extra clipping, captions off.

| Shots | Subject & Anchor (`pisa` `1200`) | Head Y | Cam Pos -> Target | d (m) | mm | Head px | Line-of-Sight Check |
|---|---|---|---|---|---|---|---|
| s01,s04,s07,s10,s13 | `kid` @ `plaza.front` + `[1.8,0,0]` (`[0,0.03,7.2]`) | 1.174 | `[0,1.12,8.60]` -> `[0,1.12,7.20]` | 1.40 | 35 | 667 | Clear marble path `x[-2.4..2.4], z[6..16]` |
| s02,s05,s08,s11,s14 | `sarge` @ `plaza.front` + `[1.8,0,0]` (`[0,0.03,7.2]`) | 1.224 | `[0,1.17,8.60]` -> `[0,1.17,7.20]` | 1.40 | 35 | 667 | Clear marble path |
| s03,s06,s09,s12,s15 | `otto` @ `plaza.front` + `[1.8,0,0]` (`[0,0.03,7.2]`) | 1.274 | `[0,1.22,8.60]` -> `[0,1.22,7.20]` | 1.40 | 35 | 667 | Clear marble path |
| s16 (override) | `guard` @ `plaza.front` + `[1.8,0,0]` (`[0,0.03,7.2]`) | 1.214 | `[0,1.16,8.60]` -> `[0,1.16,7.20]` | 1.40 | 35 | 667 | Clear; tests `stahlhelm` + `expr` override |
| ms01, ms02 | `kid,sarge,otto,guard` @ `plaza.wide` (`x=-1.02..1.02, z=11.5`) | 1.17..1.27 | `[0,1.25,17.10]` -> `[0,1.12,11.50]` | 5.60 | 35 | 167 | Clear; benches/lamps `|x|>=7.6` |
