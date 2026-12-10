# PLAN: u3-light

Files: `src/light/presets.js`, `src/light/env.js`, `src/cards.js`, `films/u3-light/film.json`, `test/u3-light/PLAN.md`.
Hardest two problems: (1) computing nearest-8 lantern PointLights and camera-relative drifting fog sheets deterministically when `main.js` calls `applyPreset` before `scene.add(set.group)` and without passing `camera` (solved via `scene.onBeforeRender` chained and restored on `dispose()`); (2) keeping `title` cards <=2 balanced lines within 0.86 frame width and safe from IG top bar / 70.5% captions with `{yellow}` brace highlights and 6-frame fade-out.
Test coverage: s01 `warm-day` (`pisa` + title card); s02 `fog-day` (`outback` + title card 6-frame fade-out); s03 `night-meadow` (`outback`); s04 `night-lanterns` (`street` bend + `dress` lanterns); s05 `night-lanterns` (`paris` bridge + `dress` lanterns); s06 `fog-night` (`street` ave); s07 `dawn` (`harbour`). Captions off.
Targets: head px 185-215; white heads >=220/255 sRGB; `fog-day` clears foreground <=4 m and hides background >=11.5 m; `fog-night` clears <=5.5 m and preserves middle-ground street/tenement silhouettes and lamp halos at 6-24 m; title y=0.20 (top >14% H, bottom <26% H), width <=0.86 W.

| Shot | Subject & Anchor (World Pos) | Head Y | Cam Pos -> Target | d (m) | mm | Head px | Line-of-Sight Check |
|---|---|---|---|---|---|---|---|
| s01 | `mason` @ `pisa` `plaza.front` `[-1.8,0.03,7.2]` | 1.214 | `[-2.2,1.35,10.4]` -> `[-1.4,1.85,5.0]` | 3.23 | 24 | 198 | Clear; hut x=-8.8, cart x=5.8, lamps z>=11.5 |
| s02 | `ranger` @ `outback` `road.bend` `[0.8,0.03,16]` | 1.210 | `[0.2,1.25,19.6]` -> `[0.6,1.45,15.0]` | 3.65 | 28 | 205 | Clear; nearest pole [-8,19.2], gun at z=12 |
| s03 | `ranger` @ `outback` `[-2.0,0,-13.6]` | 1.184 | `[-1.6,1.2,-17.3]` -> `[-2.0,1.6,-12.0]` | 3.72 | 28 | 201 | Clear; fence at z=-12 behind actor, trough x=8.5 |
| s04 | `gus` @ `street` `bend.centre` `[0,0,0]` | 1.184 | `[0.4,1.25,3.4]` -> `[0.1,1.75,-1.5]` | 3.42 | 24 | 187 | Clear; cart1 [-3.2,4.5], lamps x=±4.4 |
| s05 | `gus` @ `paris` `bridge` `[0,0.85,14]` | 2.034 | `[-0.25,2.05,17.4]` -> `[0,2.35,12]` | 3.41 | 24 | 188 | Clear; umbrella [1.9,16], lamps x=±3.1 |
| s06 | `gus` @ `street` `avenue.centre` `[0,0,-100]` | 1.184 | `[2.2,1.30,-97.5]` -> `[-1.3,1.55,-101.2]` | 3.33 | 24 | 192 | Clear; cart [-7.6,-101], lamp [-9.3,-108], tenements x=-13 |
| s07 | `sailor` @ `harbour` `dock.front` `[0,1.12,1.4]` | 2.304 | `[-0.6,2.35,4.9]` -> `[0.3,2.45,0]` | 3.55 | 28 | 210 | Clear; 1.06 m ahead of office sign z=5.96 |
