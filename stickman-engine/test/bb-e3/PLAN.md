# PLAN: bb-e3 (Bar Set, Bar-Warm Light, Desk-Props Map & Clock)
Files: `src/sets/bar.js`, `src/sets/index.js`, `src/sets/deskProps.js`, `src/light/presets.js`, `films/bb-e3/film.json`, `test/bb-e3/PLAN.md` (`office-desk` `stampText` already in `src/sets/inserts.js`).
Hardest problems:
1. Reusing `deskProps.js` calendar in `bar.js` wall-mounted (+90 deg X) with `1956` header/body without altering existing `1922` `SEPT 15` behaviour.
2. Keeping `bar-warm` amber lamp key + blue window fill rich while unlit stickman faces (`0xfbfaf5`) stay >= 215/255 sRGB across the frame.
Test film `films/bb-e3/film.json` (1080x1920, 30fps, 8s):
- s01 (0-3s): WS `bar` from `bar.door`, `bar-warm`, `calendar:"1956"`, `coins` drop at t=1.0s.
- s02 (3-5s): `desk-props` `map`, `draw` t=0.3s (3.3s) dur=1.4s (line across Hudson + `15 MIN` badge).
- s03 (5-6.5s): `desk-props` `clock` `"3:00"`, `ring` t=0.5s (5.5s) dur=0.8s (shake + bell blur).
- s04 (6.5-8s): `office-desk` `stampText:"$100 FINE"`, `stamp` `slam` t=0.4s (6.9s).
Targets: `bar-warm` face luma >= 215/255 (~233 center); >= 25 distinct objects behind `bar.counter` in `stool2` MS; all text >= 8% margin.

| Shot | Subject & Anchor | World Pos | HeadY | Cam Pos | Target | d (m) | mm | Head px | LoS |
|---|---|---|---|---|---|---|---|---|---|
| s01 | counter/cal `bar.door` | [0,1.1,-1.65] | 1.25 | [-2.0,1.65,3.45] | [0.35,1.35,-2.2] | 5.51 | 24 | 116 | clear >=0.75m |
| s02 | map `item.centre` | [0,0.03,0.04] | - | [0,1.55,0.92] | [0,0.03,0.04] | 1.76 | 38 | 575 | clear (visW 0.94m) |
| s03 | clock `item.centre` | [0,0.19,0.04] | - | [0.08,0.42,1.05] | [0,0.19,0.04] | 1.04 | 45 | 1154 | clear (visW 0.47m) |
| s04 | stamp `desk.stamp` | [0.02,0.03,0.19] | - | [0.05,1.05,0.82] | [0.02,0.03,0.14] | 1.23 | 40 | 867 | clear (visW 0.62m) |
