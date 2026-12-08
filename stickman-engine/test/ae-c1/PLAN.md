# ae-c1 Plan: 456 BC Greek Characters

Files: `src/characters/faces.js`, `src/characters/hairHatsProps.js`, `src/characters/poses.js`, `src/characters/Character.js`, `src/main.js`, `src/core/timeline.js`, `films/ae-c1/film.json`.
Hardest problems: (1) Making a 2D-billboarded bald head read as a seamless, shiny round dome from straight above while revealing the face on `lookup`; solved by pitching `headGroup` toward overhead cameras when `hair === 'bald'` and `shiny === true`, hiding `faceLayer` above 55 deg unless `lookup` is active, and adding a soft specular sheen. (2) Two-handed `shield` prop (0.85 m bronze shield on left forearm + spear in right hand) without occluding the face.

Test film (`films/ae-c1/film.json`, 1080x1920, 30 fps, 6 s, `placeholder`, `exterior-sunny`):
- s01 (0-3 s): MS line-up of `aeschylus` (`bald`, `beard`, `chiton`, `bow` at 0.5 s), `seer` (`hood`, `robe`, `peer`), `hoplite` (`hoplite`, `chiton`, `shield`, `charge`).
- s02 (3-4.5 s): MS `aeschylusscroll` (`scroll`, `readscroll`) and `aeschylus` (`sitsmug`).
- s03 (4.5-6 s): Top-down CU 50 mm on seated `aeschylus` (`shiny: true`), `lookup` at 0.7 s (5.2 s).

| Shot | Subject | Anchor & World Pos | Head Y | Cam Pos -> Target | d (m) | mm | Head px | LOS |
|---|---|---|---|---|---|---|---|---|
| s01 | aeschylus, seer, hoplite | center + [-0.68..0.68,0,1.6] | 1.18 | [0,1.15,7.0] -> [0,1.15,1.6] | 5.40 | 45 | 222 | Clear (box at z=-0.4) |
| s02 | aeschylusscroll, aeschylus | center + [-0.42..0.42,0,1.6] | 1.01 | [0,1.00,7.0] -> [0,1.00,1.6] | 5.40 | 45 | 222 | Clear (box at z=-0.4) |
| s03 | aeschylus (shiny) | center + [0,0,1.6] | 1.01 | [0,4.77,1.601] -> [0,1.014,1.6] | 3.76 | 50 | 355 | Clear (box >2 m away) |

Targets: MS heads 210-240 px, CU head 340-370 px, outline 4.5-5% of head px, face luma >= 215/255.
