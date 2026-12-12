# bc-c2 Plan: `clover` Set
Files: `src/sets/clover.js`, `films/bc-c2/film.json`, `test/bc-c2/PLAN.md` (no `src/sets/index.js` or `src/characters/*` edits).
Hardest problems: (1) Keeping every 28 mm WS free of edges/voids inside `r<=30 m` (zone sky domes + 360 perimeter mounds/walls/mountains); (2) Making the colossal horned demon skull + Wizard King statue read cleanly behind Hage church while keeping dark zones (`battle`,`ruins`,`hideout`,`ritual`) face-lit.
Test film (`16 s`, 8x2 s shots, 1080x1920 @ 30 fps) verifies: `slash`+`freeze` in `battle`, skull+statue+`babybasket` in `church`, `grimoires` `descend` in `tower`, `chains` `bind`+`fivebook` `drop`/`open` in `ruins`, `broomprop` `wobble`/`drop`+balcony in `arena`, `hideout` interior, `ritual` `glow`+floating `ritual.liebe`, sunrise `skulltop`+statue+distant castle. Targets: actor face luma >= 210/255, >=10 distinct props per WS, pure `tRel`/`frame` anims.

| Shot | Subject & Anchor | World Pos | Head Y | Cam Pos -> Target | d (m) | mm | Head px | LOS / Clearance |
|---|---|---|---|---|---|---|---|---|
| s01 battle | `hero` @ `battle.hero` | [0,0,0] | 1.16 | [0.25,1.3,4.0] -> [0,1.05,0] | 4.02 | 38 | 252 | Clear; walls |x|>4.5, z<-1.5; cam >0.5m clear |
| s02 church | `hero` @ `church.door` | [80,0.22,-2.5] | 1.38 | [80.6,1.9,8.8] -> [80,3.4,-6] | 11.33 | 28 | 66 | Clear center path; fences |x|>5; cam >0.5m clear |
| s03 tower | `a..d` @ `tower.b` | [159.45,0,0.5] | 1.18 | [160,2.2,8.8] -> [160,2.4,-1] | 8.32 | 28 | 90 | Clear inside r=12m hall; cam 3.2m inside wall |
| s04 ruins | `hero` @ `ruins.asta` | [239.8,0,1.2] | 1.16 | [240,2.0,9.2] -> [240,2.1,-1] | 8.00 | 28 | 93 | Clear courtyard; broken walls |x|>4.5, z<-3 |
| s05 arena | `hero` @ `arena.center` | [320,0,0.5] | 1.16 | [320,2.5,10.2] -> [320,2.6,-2.5] | 9.70 | 28 | 77 | Clear oval sand; balcony at z=-7.2, y=4.2 |
| s06 hideout | `hero` @ `hideout.table` | [402,0,-0.2] | 1.16 | [400,1.9,6.8] -> [400,1.5,-1.6] | 7.30 | 28 | 102 | Clear; front wall z=8.8 (2m behind cam); table z=-1.4 |
| s07 ritual | `asta` @ `ritual.asta` | [479.15,0,0.3] | 1.16 | [480,1.9,7.6] -> [480,1.2,-0.5] | 7.39 | 28 | 101 | Clear inside r=11m chamber; pillars r=6.8m |
| s08 skulltop | `hero` @ `skulltop.edge` | [559.4,0,1.2] | 1.16 | [559.6,2.0,8.6] -> [560,2.2,-2.5] | 7.45 | 28 | 100 | Clear skull plateau; statue z=-2.5; horns |x|=4.5 |
