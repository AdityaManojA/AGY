# PLAN: tp-c3 (Studio, Living Room, Press Release, Newspaper Fit)

Files: `src/sets/studio.js`, `src/sets/index.js`, `src/sets/deskProps.js`, `src/light/presets.js`, `films/tp-c3/film.json`.
Hardest 2 problems: (1) Exact UV-to-world mapping for `MAY` on `release` so `desk.may`, the red `circle` shader, and the `tear` patch + hole align seamlessly. (2) Lighting two zones 80 m apart (`stage` warm key + blue rim; `den` cool TV glow + warm lamp) while keeping unlit heads >= 215/255 sRGB.
Target metrics: Stage MS & Den WS >= 20 distinct objects; head luma >= 215/255 (vignette 0.22, gain [1.03, 1.0, 0.96]); newspaper/release text <= 0.84 visible width (>= 8% margin).

| Shot | Subject & Anchor | World Pos | Head y | Cam Pos -> Target | d (m) | mm | Head px / Text fit | LOS |
|---|---|---|---|---|---|---|---|---|
| s01 | stage.desk `[0,0.12,-2.15]` | `[0,0.12,-2.15]` | 1.57 | `[0.25,1.48,3.5]` -> `[0,1.18,-1.6]` | 5.11 | 28 | 132 px (W=3.70m) | Clear; audience y<=0.92 |
| s02 | den.tv `[79.84,0.56,-1.91]` | `[79.84,0.56,-1.91]` | - | `[82.05,1.52,2.85]` -> `[79.95,0.85,-1.15]` | 4.57 | 28 | W=3.30m; >20 objs | Clear; 0.59m past lamp |
| s03 | desk.may `[-0.067,0.024,-0.053]` | `[-0.067,0.024,-0.053]` | - | `[-0.067,0.34,0.07]` -> `[-0.067,0.024,-0.053]` | 0.34 | 50 | W=0.137m; MAY 0.054m | Clear; 0.34m above desk |
| s04 | item.centre `[0,0.03,0.04]` | `[0,0.03,0.04]` | - | `[0,1.38,0.48]` -> `[0,0.03,0.04]` | 1.42 | 35 | W=0.822m; text 0.54m (0.65W) | Clear; 1.38m above desk |
