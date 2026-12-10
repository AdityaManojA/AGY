# uns-c2 Plan
Files: `src/sets/liner.js`, `films/uns-c2/film.json`, `test/uns-c2/PLAN.md`.
Hardest problems: (1) Per-zone sky domes + horizon-mist rings inside `r<=39.6m` so sea meets sky with zero edge at 28mm and zero overlap across 80m zones; (2) Waist-deep swimmer anchors (`y=-0.75`) and ride seats (`seat.1..4`, `seat.pilot`) clear of boat/keel geometry.
Coverage: `setOpts.variant` (plus fallback `olympic`/`titanic`/`britannic` props) on `liner`, `warship` ram+`bump`, `mine` `blast`, `boat16` `lower`, `lifeboat` `bob`+ride, `cabin` `tilt`+`cup` `grab`, `props` `spin`+`driftboat` `drift`+`stern.water`, `keel` `pass`+`under.float`, >=10 objects per WS.
Targets: night face luminance >=0.84 via local fill lights; all `headPx` 60-235px; zero LoS hits within 0.5m of camera.

| Shot | Subject & Anchor (world) | HeadY | Cam Pos -> Target | d (m) | mm | Head px | LoS |
|---|---|---|---|---|---|---|---|
| s01 | `violet` @ `bedroom.bed` `[-0.3,0.35,-1.0]` | 1.36 | `[0.3,1.55,3.8]` -> `[0.3,1.15,-1.2]` | 4.84 | 28 | 154 | clear (>0.8m) |
| s02 | `olympic`+`warship` @ `[157,0,-5]`,`[171,0,-2.5]` | - | `[164,5.5,28.0]` -> `[161,2.2,-3.5]` | 31.8 | 28 | - | clear |
| s03 | `britannic`+`mine` @ `[159,0,-4]`,`[168,0.2,-0.5]` | - | `[164,4.8,25.0]` -> `[161,2.0,-3.5]` | 28.8 | 28 | - | clear |
| s04 | `violet` @ `boatdeck.boat` `[240.6,0,-0.8]` | 1.18 | `[240.8,1.9,6.2]` -> `[241.2,1.0,-1.6]` | 7.04 | 28 | 106 | clear |
| s05 | `violet` @ `lifeboat.seat.2` `[319.65,0.25,0]` | 1.26 | `[320.2,2.0,7.5]` -> `[320.0,1.1,-1.5]` | 7.56 | 28 | 99 | clear |
| s06 | `violet` @ `cabin.wash` `[479.85,0,-0.7]` | 1.18 | `[480.0,1.45,2.4]` -> `[480.1,1.15,-1.5]` | 3.16 | 28 | 236 | clear (>0.6m) |
| s07 | `sailor` @ `driftboat.seat.2`, `violet` @ `stern.water` | 1.26 / 0.43 | `[562.0,3.2,13.5]` -> `[560.5,1.2,-2.5]` | 12.5 / 10.8 | 28 | 60 / 69 | clear |
| s08 | `violet` @ `under.float` `[640,-0.5,0]` | 0.68 | `[640.0,0.7,7.2]` -> `[640.0,1.2,-1.0]` | 7.20 | 28 | 104 | clear (keel y=2.6) |
