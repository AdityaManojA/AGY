# paris-test PLAN

Files: `src/sets/paris.js`, `films/paris-test/film.json`, `test/paris-test/PLAN.md` (not editing `src/sets/index.js`).
Hardest 2 problems: (1) Building a true open-lattice 30 m Eiffel Tower (crossed girders, curved legs, 2 platforms at y=7, y=15, lantern/flagpole at y=30) that grows cleanly in `build` without casting dark shadows on actors; (2) Seamless 360-deg Paris ring (Seine, Pont d'Iena, Haussmann ring r>=40, Sacre-Coeur on north hill) + 11 pure-function animated props.
Targets: day frame mean luma 0.48-0.62, war frame luma 0.24-0.36; >=12 distinct objects from lawn & cafe; zero empty void.

| Shot | Subject (Anchor) | Subject Pos | Head Y | Cam Pos -> Target | Dist | mm | Head px | LOS |
|---|---|---|---|---|---|---|---|---|
| s01 (0-2s) | Tower + tom (`lawn`) | `[0,0,-18]` / `[0,12.5,0]` | 1.18 | `[-4.0,2.0,-29.0] -> [0,12.5,0]` | 11.7 / 31.1 | 26 | 59 px | Clear esplanade |
| s02 (2-4s) | `letter` + tom (`kiosk`) | `[-9.6,0,-12.0]` | 1.18 | `[-7.0,1.65,-21.0] -> [-7.5,1.5,-12.0]` | 9.4 | 24 | 68 px | Clear lawn |
| s03 (4-6s) | `weather`, `drop`, tom (`tower.top`) | `[0.75,27.5,-0.75]` | 28.68 | `[-7.5,19.5,-18.5] -> [0,21.5,0]` | 21.6 | 32 | 40 px | Open sky |
| s04 (6-8s) | `antenna` + `pulse` + tom (`office`) | `[-4.5,0.08,-6.7]` | 1.26 | `[-9.0,3.2,-28.0] -> [-1.0,15.0,-1.0]` | 21.9 | 24 | 29 px | Open lawn |
| s05 (8-10s) | `war`, `message`, tom (`office`) | `[-4.5,0.08,-6.7]` | 1.26 | `[-11.5,3.6,-24.5] -> [-2.0,14.0,-3.0]` | 19.3 | 24 | 33 px | Open lawn |
