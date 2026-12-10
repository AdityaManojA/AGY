# PLAN: u2-dress

Files: `src/materials/ground.js`, `src/sets/dress.js`, `src/sets/index.js`, `films/u2-dress/film.json`, `test/u2-dress/PLAN.md`.
Hardest two problems: (1) painting 5 Canvas2D ground textures (`dirt`, `grass`, `mud`, `sand`, `cobble`) with zero visible tiling seams at 10 m via toroidal wrap-around while keeping build time < 20 ms; (2) instancing 9 clutter kinds and 6 story-prop kinds in under 30 draw calls with `keepClear` circles keeping character feet unobscured and `cameraClear` circles keeping props and clutter > 0.12 m clear of the lens.
Test coverage: s01 pisa/1200 dirt+stones/clods/grass/flowers+pins/crates (eye-level); s02 outback/dusk mud+clods/pebbles/planks/debris+sandbags/lanterns (low ground); s03 greece/day sand+stones/pebbles/grass/wheat+barrels/rocks-big (eye-level); s04 pisa/today cobble+pebbles/leaves/debris/grass+lanterns/crates (eye-level); s05 outback/noon grass+grass/wheat/flowers/stones+pins/barrels (eye-level); s06 greece/dusk dirt+stones/clods/planks/debris/leaves+sandbags/lanterns/rocks-big (low ground).
Targets: <= 30 extra draw calls (< 2,000 total); < 20 ms dress build; zero Math.random; head px 160-200; captions off; feet 100% visible inside keepClear r=1.0 m; lens foreground clear inside cameraClear (r=1.6 m eye-level, r=2.2 m low ground).

| Shot | Subject & Anchor (World Pos) | Head Y | Cam Pos -> Target | d (m) | mm | Head px | Clear Circles (`keepClear` / `cameraClear`) & Line-of-Sight Check |
|---|---|---|---|---|---|---|---|
| s01 | `mason` @ `plaza.left` `[-4.8,0.03,6.0]` | 1.214 | `[-4.5,1.05,9.3]` -> `[-4.1,0.68,5.2]` | 3.31 | 24 | 193 | `keepClear [-4.8,6.0,1.0]`, `cameraClear [-4.5,9.3,1.6]`; Pisa hut at `x<=-7.1`, walk at `x<=2.4`, lamps `z>=11.5` |
| s02 | Mud+lanterns @ `[0,0,22]` (outback) | n/a | `[0.0,0.28,25.8]` -> `[0.0,0.22,21.5]` | 4.30 | 28 | n/a | `cameraClear [0.0,25.8,2.2]`; south of road (`z<=18.3`), poles `|x|>=8`, lens 0.28 m high |
| s03 | `runner` @ `plain.centre` `[-90,0,0]` | 1.184 | `[-89.6,1.08,3.6]` -> `[-90.0,0.70,0.0]` | 3.64 | 24 | 176 | `keepClear [-90,0,1.0]`, `cameraClear [-89.6,3.6,1.6]`; camp props at `z<=-3.2`, open plain at `z>=0` |
| s04 | `tourist` @ `plaza.left` `[-4.5,0.03,6.2]` | 1.214 | `[-4.8,1.05,9.2]` -> `[-4.4,0.72,5.5]` | 3.04 | 24 | 211 | `keepClear [-4.5,6.2,1.0]`, `cameraClear [-4.8,9.2,1.6]`; stalls at `x<=-8.2`, umbrellas `z=11.2` behind cam |
| s05 | `scout` @ `[14,0,21]` (outback) | 1.184 | `[14.3,1.08,24.4]` -> `[14.0,0.68,20.8]` | 3.45 | 24 | 185 | `keepClear [14,21,1.0]`, `cameraClear [14.3,24.4,1.6]`; south of road (`z<=14.9`), truck at `[18,0,11.5]` |
| s06 | Debris+lanterns @ `[-90,0,5.5]` (greece) | n/a | `[-90.1,0.34,8.8]` -> `[-90.0,0.28,4.5]` | 4.30 | 28 | n/a | `cameraClear [-90.1,8.8,2.2]`; open plain `z>=0`, lens 0.34 m above ground |
