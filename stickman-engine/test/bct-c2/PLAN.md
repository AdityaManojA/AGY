# bct-c2 Plan (clover zones: corridor, yard, toiletroom + rift)

Files: `src/sets/clover.js` (add only), `films/bct-c2/film.json`, `test/bct-c2/PLAN.md`.
Hardest 2 problems:
1. Exact diagonal plane slicing of `golem` and `hill` with capped ink cross-section faces so halves meet seamlessly pre-split and slide/tip cleanly as pure functions of `tRel`.
2. `corridor.door` clearance (`0.59 m` ahead of door slab) + flying `bathdoor` blast trajectory clearing the camera lens (`>2.5 m` away) with zero void behind open/wrecked doorway.
Test film `bct-c2` (12 s, 6 x 2 s shots) covers corridor queue + `rift`, `bathdoor blast`, `bathdoor wreck`, yard golem `walk`+`punch` with all 3 actors in frame, `rift` + `golem split` + `hill split`, and `toiletroom` 42-toilet mountain with `scrub` + `door`.
Targets: corridor/toiletroom face fill >= 0.45 luma; `headPx` 68-246 px; >= 12 objects per zone WS; 0 occluded actors/signs.

| Shot | Subject (Anchor) | World [x,y,z] | Head Y | Cam Pos -> Target | d (m) | mm | Head px | LoS (<1m clear) |
|---|---|---|---|---|---|---|---|---|
| s01 | q1..q5 (teen/rival/thief/cap/hero) | 638.85..641.25, 0, -3.5..1.3 | 1.14..1.21 | [641.6,2.1,7.1]->[640,1.3,-1.8] | 10.99..5.89 | 28 | 68..127 | clear (props |x|>=2.8, y>=4.7) |
| s02 | captain (corridor.door) + sign | [640.0,0,-4.90] | 1.209 | [640.4,1.4,-0.8]->[640,1.25,-5.2] | 4.12 | 38 | 246 | clear (blast flies +X/+Y away) |
| s03 | captain (corridor.door) | [640.0,0,-4.90] | 1.209 | [640.6,1.55,0.6]->[640,1.35,-5.2] | 5.54 | 28 | 135 | clear (debris |x|>=1.3) |
| s04 | hero/teen/thief (yard.asta/noelle/magna) + golem | 717.7..721.5, 0, 3.8..4.2 | 1.14..1.20 | [720.0,2.4,12.4]->[719.6,2.5,-2.5] | 8.31..8.99 | 28 | 83..90 | clear (yard center open) |
| s05 | hero/teen/thief + golem + hill | 717.7..721.5, 0, 3.8..4.2 | 1.14..1.20 | [720.0,2.4,12.4]->[719.6,2.5,-2.5] | 8.31..8.99 | 28 | 83..90 | clear (golem 14.6m, hill 28.9m) |
| s06 | hero (scrub), captain (door) | [799.35,0,0.4], [802.15,0,-1.1] | 1.159, 1.209 | [800.4,2.0,7.1]->[800.1,1.8,-2.5] | 6.83, 8.42 | 28 | 109, 89 | clear (lamp y=4.95, bucket x=1.35) |
