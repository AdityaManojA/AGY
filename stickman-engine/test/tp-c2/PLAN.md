# tp-c2 PLAN
Files: `src/sets/store.js`, `films/tp-c2/film.json`, `test/tp-c2/PLAN.md`
Hardest 1: Closed-form InstancedMesh empty-ripple (1040 rolls) + take + reprice with zero cross-shot state.
Hardest 2: Framing 2.4 m aisle MS (limit sign + price tag) and 28 mm WS (30+ objects, 8% text margin, 0.5 m camera clearance).
Targets: face luma >= 215/255 (`exterior-sunny`); aisle WS >= 30 objects; text width <= 0.84 * visW; crowd 100% in frustum.
Tests: s01 full->empty ripple (0.5s, dur 2s); s02 lastroll+take (3.8s); s03 slap (4.8s)+reprice (5.4s); s04 dawn crowd; s05 mill line.

| Shot | Subject (Anchor) | Anchor XYZ | Head Y | Cam Pos -> Target | d (m) | mm | Head px | LoS Check |
|---|---|---|---|---|---|---|---|---|
| s01 | shopper1 (`aisle.centre`) | [0,0,0] | 1.16 | [0,1.50,5.8]->[0,1.20,-1.0] | 6.80 | 28 | 110 | 1.2 m clear of shelves; sign y=2.75 above ray |
| s02 | last roll (`aisle.lastroll`) | [-1.32,1.03,-0.4] | n/a | [-0.45,1.12,0.25]->[-1.32,1.03,-0.4] | 1.09 | 35 | n/a | 0.75 m clear of shelfL; unobstructed |
| s03 | sign+tag (`aisle.shelfL`) | [-1.20,1.00,0] | n/a | [0.68,1.40,0.03]->[-1.16,1.40,0.03] | 1.84 | 28 | n/a | 0.52 m clear of shelfR; text 0.89 m <= 1.12 m |
| s04 | crowd (`front.lot`->`front.doors`) | [80,0,12]->[80,0,0] | 1.25 | [80.5,2.3,24.5]->[80.0,2.1,1.0] | 14.60 | 28 | 51 | cars at x=72.2/87.8 clear; sign 9.2 m <= 15.25 m |
| s05 | conveyor (`factory.line`) | [-80,0.95,-0.8] | n/a | [-75.0,2.3,6.8]->[-80.5,1.6,-1.0] | 9.15 | 28 | n/a | 2.2 m clear of walls; sign 3.4 m <= 5.56 m |
