# PLAN: arch-c1 (laurel & toga)

Files: `src/characters/hairHatsProps.js`, `films/arch-c1/film.json`, `test/arch-c1/PLAN.md`.
Hardest two problems:
1. `toga` limb layering across 11 poses: placing the white wool toga wrap and actor-colored border at `z=0.004` inside `bodyDetails` (`z=0.006` world) covers `legR` (`z=0.004`) and `legL` (`z=-0.012`) down to shin hem `-0.62 H` while leaving shins/feet visible below, `armR` (`z=0.018`) free in front, and `armL` (`z=-0.016`) behind; `sit` scales the lower wrap `(1.18, 0.58)` around the waist pivot.
2. `laurel` fit over bare head, `tuft`, and `sidepart`: lifting `0.025 H` and widening `1.04x` when `hair` is `tuft` or `sidepart` keeps the gold-green `gloss()` leaves hugging the temples above the brows (`0.145 H`) and below the `tuft` cowlick (`0.48..0.72 H`), with ribbon tails behind (`z=-0.005`).

Test film (`films/arch-c1/film.json`): `s01` shows all 4 cast members (`marcus`, `gaius` toga+sidepart+laugh, `emperor` laurel+toga+medals, `messenger`); `s02` shows `emperor` `sternpoint` and `gaius` `jawdrop`; `s03` shows MCU `gaius` `handonhip`->`cheer` and `emperor` `sit`.

| Shot | Subject | Anchor & World Pos | Head Y | Cam Pos -> Target | d (m) | mm | Head px | LOS |
|---|---|---|---|---|---|---|---|---|
| s01 | marcus, gaius, emperor, messenger | `center` [-0.81..0.81, 0, 1.6] | 1.18 | [0,1.18,7.2]->[0,1.15,1.6] (to 7.0) | 5.6->5.4 | 45 | 214->222 (MS) | clear (box at z=-0.4) |
| s02 | emperor, gaius | `center` [-0.45/+0.45, 0, 1.6] | 1.19 | [0,1.18,7.0]->[0,1.15,1.6] (to 6.8) | 5.4->5.2 | 45 | 222->231 (MS) | clear (box at z=-0.4) |
| s03 | gaius, emperor(sit) | `center` [-0.38/+0.38, 0, 1.6] | 1.19/1.01 | [0,1.10,6.4]->[0,1.08,1.6] (to 6.25) | 4.8->4.65 | 50 | 278->287 (MCU) | clear (box at z=-0.4) |
