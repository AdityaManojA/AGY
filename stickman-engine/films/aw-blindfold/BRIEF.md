# Brief: build `films/aw-blindfold/scene.js` ("The Blindfold", 86.0 s)

Write ONE file: `D:\Projects\AGY\stickman-engine\films\aw-blindfold\scene.js`. Don't touch any other file. You cannot run anything, so the code must load and run first time. Read the files below before writing.

## Read these first (all under D:\Projects\AGY\stickman-engine)
1. `films/shadow-chores/scene.js`: the WORKING template. Copy its whole structure: imports, `cueHelpers`/`F()`, `shotAt`, `setState`, `renderFrame`, `init`, composer, cover tag, captions (`drawCaption`, `KEY` set), end card, `window.__film`. Change only what this film needs.
2. `films/aw-blindfold/cues.json`: word timings. `F('phrase')` finds the start of a lowercase phrase with punctuation stripped.
3. `films/party-town/lib.js`: `avatar()` (line 128) and the export list at line 492.
4. `films/stair-town/tower.js` and `films/push-town/street.js`: only if you use those sets.
5. `productions/anime-worlds/SCRIPTS.md`, section 1: the story and look.

## Hard rules (these broke the last build)
- **Imports:** only names that appear in the export list of the file you import from. lib.js exports exactly:
  `THREE, H, FPS, RoundedBoxGeometry, COL, D2R, SHIRTS, W_, avatar, blinkAt, buildBedroom, buildDentist, buildFuneral, buildPorch, buildTheatre, buildTown, buildWedding, canvasTex, chair, clamp01, confettiFall, confettiSet, crowdLayout, dance, dog, emis, faceCache, faceTex, gradientBg, idle, knit, knitTube, lerp, lerp3, lights, mat, mats, plankTex, rbox, resetPose, setTubeProgress, sign, smallSet, smooth, stopwatch, textTex, tophat, townPower, tpose, veil`.
  If you call a function, it must be imported or defined in your file.
- **resetAll only touches objects your own build functions created**, by the exact property names you gave them. Never reset a property of a set you haven't seen assigned in its builder (e.g. `buildBedroom()` has no `pup`, `sw`, `rings` you can rely on). If unsure, don't reset it.
- `avatar()` returns `{root, pelvis, torso, head, armL, armR, legL, legR, setFace}`. Faces that exist: `smile, blink, grin, smug, shock, shout, shiver, determined, dizzy`. `extra` face options: `glasses, shades, stache`.
- Use `resetPose(c)` from lib.js to reset avatars (it exists). Park unused avatars at y = -200.
- **Dark sets:** never put dark characters on a dark background. Every shot's subject must contrast with what's behind it (bright sky, lit wall, or rim light).
- Cameras: aim every camera at the subject's chest/head height and keep the camera at least 4 units from any character. No camera inside walls or roofs; build sets as open boxes with the camera-facing side missing.
- Keep it simple. Better 12 clean shots than 20 broken ones.

## Characters (build with `avatar()` plus extra boxes added to `c.head` / `c.torso`)
- **Haru:** tall (root.scale 1.12), black long coat (shirt `#1b1d24`, pants `#1b1d24`). Spiky WHITE hair: 5–7 small white `rbox` blocks on top of the head at jaunty angles. A black blindfold strip: `rbox(1.06, 0.26, 1.06, '#0c0c0f')` across the eyes (head y about 0.75). Face `smug` most of the time. Signature pose: right arm raised, one finger up (arm rotation x about -2.6).
- **Kenji (narrator):** school uniform, navy shirt `#24304a`, gold `stripe`. Black block hair (one flat box on top). Faces: `shock`, `shiver`, `determined`.
- **Classmates:** 4 more uniform avatars with different hair colours.
- **The Curse:** an `avatar()` with grey shirt and pants (`#7d8088`), root.scale 8, face `shout`, plus 3 extra eye boxes (emissive purple, `emis('#B04DFF')`) on the head. It sits on the station roof.
- **Haru's eyes (end only):** two bright emissive squares `emis('#5EC8FF')` that replace the blindfold for the reveal shots.

## Sets (small and cheap)
- `school`: classroom via `smallSet()`: back wall with a blackboard (canvasTex with chalk text "CURSES 101"), 6 desks (`rbox`), a window strip, and Haru's desk with a cake (`rbox` pink with a red top block).
- `city`: night street. Use `buildTown()` from `../push-town/street.js` (as Flat Pete's `day` set does) for night: do NOT call `townSky` (it only knows 'day' and 'sunset' and crashes on anything else). Instead set `set.scene.background = gradientBg('#0B1430', '#2A3A6A')`, `set.hemi.intensity = 0.6`, `set.key.intensity = 0.8`, and add a few warm street-light PointLights so characters read against the dark. Add a train station box (`rbox(30, 8, 12, '#6f7788')`, glowing sign "STATION" via canvasTex) and the Curse sitting on its roof.
- `sky`: for the domain moment the WHOLE frame turns blue: `scene.background` lerps to `#1E7BFF`, plus a white flash overlay at `CUES.flash`.

## Shots (start times from cues.json; use F() with the phrase, not raw numbers)
| # | Starts at phrase | Set | Shot |
|---|---|---|---|
| 1 | frame 0 ("in this world") | school | Cover. Slow push on Haru from the front, blindfold on, smug. Cover tag "THE BLINDFOLD" |
| 2 | "my name is kenji" | school | Kenji at his desk, mid shot, nervous |
| 3 | "hes called sensei haru" | school | Haru close-up, the hair reads against the lit blackboard |
| 4 | "he eats cake" | school | Haru at his desk eating cake (arm to mouth loop), clock on wall |
| 5 | "our city is full" | city | Wide night street, the station, small grey curses lurking at the entrance (3 avatars scale 2.5) |
| 6 | "we fight them" | city | Classmates swing swords (box props) badly; Haru raises ONE finger, a curse pops (scale to 0) |
| 7 | "once he explained" | school | THE EXPLANATION MEME: Haru at the blackboard, the board fills with chalk diagrams (swap textures every 1.2 s); students' faces go `dizzy` one by one; a curse at the back of the class is also `dizzy` |
| 8 | "why the blindfold" | school | Kenji asks, Haru answers (two-shot, then Haru close-up on "i like the fight") |
| 9 | "nobodys seen his eyes" | school | quick cuts: principal (avatar with stache), a curse, cake shop lady, each squinting at Haru |
| 10 | "then one night" | city | The big Curse rises behind the station (root.y rises), lands on the roof (`CUES.rumble` = camera shake 0.6 s) |
| 11 | "the whole class froze" | city | Class frozen; Kenji drops the sword twice (it falls, he picks it up, it falls) |
| 12 | "haru just yawned" | city | Haru yawns (head tilt back), turns to Kenji, offers the blindfold end |
| 13 | "pull" | city | Close on Kenji's hand pulling the strip; it slides off Haru's head |
| 14 | "domain expansion" | city | Haru does the hand sign: both arms forward, crossed at the wrists, close-up, smug |
| 15 | "and for one second" | sky | Everything goes ocean blue, flash at `CUES.flash`, slow 360 orbit around Haru |
| 16 | "the curse didnt fight" | city (blue) | The Curse bows (torso rotation x to 1.0) then shrinks to 0 by "gone" |
| 17 | "everybody in this city" | city | Wide, the class cheering (arms up) |
| 18 | "except me" | city | Kenji alone, looking up, not at the curse |
| 19 | "because the whole time" | city | Extreme close-up: Haru's bright blue eye squares. Slow push |
| 20 | "now haru whispered" to end | city | Haru smiles at camera, blindfold back on; hard cut to black at `CUES.cut`; "THE END" card after |

Captions: KEY words in yellow: `haru, kenji, blindfold, curse, curses, domain, expansion, blue, eyes, except, me`.

## Report back
- The shot list with each start time in seconds (read from cues.json).
- About 22 sample seconds for a test sheet (one or two per shot).
- Anything you weren't sure about.
