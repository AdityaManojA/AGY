---
videomd: 1
part: timeline
shots: 6
tokens: 666
---

# Timeline

One shot per line: `#<n> start-end (s) | key value | …`. A key ending in `~` is the tools' inference; keys without it are visible on screen or measured directly.
`story` job in the story and the point · `seen` what is on screen · `act` acting (emotion, strength, face) · `camera` camera move · `overlay` overlays · `made~` how it was made (inferred) · `material~` where the material came from (inferred) · `remake` remake route · `flag` needs a second look
Full detail for a shot is in `video/shots/<n>.md` (e.g. `video/shots/07.md`).

```videomd-timeline
#01 0.0-17.8 | story grab attention, Name a common, visible household… | seen Isometric cutaway of a bathroom in a sketchy SketchUp style:… | camera static | overlay subtitle, title, styled text | made~ 3D render 91% · runner-up 2D animation 7% | material~ mixed (includes real material): UI scree… | remake AI generation / 3D render · G1
#02 17.8-18.2 | story add information, Quick bridge from problem to th… | seen 0.4 s bridge: the round drain view cuts to an exploded cut-a… | camera smooth move | overlay title, graphic | made~ 3D render 86% · runner-up code / template render 15% | material~ rendered by the creator | remake AI generation / 3D render · G2
#03 18.2-31.5 | story show evidence, Show the bad option failing, then… | seen Round drain shown in section with its pipe ('CLOGS' X), wate… | camera smooth move | transition wipe 0.3s | overlay subtitle, title | made~ 3D render 90% · runner-up 2D animation 5% | material~ rendered by the creator | remake AI generation / 3D render · G3
#04 31.5-40.0 | story add information, Give concrete, saveable numbers… | seen Isolated linear drain on a floor slab with tiled upstand: gr… | camera smooth move | transition fade through 0.3s | overlay subtitle, title | made~ 3D render 88% · runner-up code / template render 16% | material~ rendered by the creator | remake AI generation / 3D render · G4
#05 40.0-41.4 | story call to action, Trade a freebie for a keyword co… | seen White card with mock-ups of the creator's ebook pages and co… | camera static (subject moves) | made~ code / template render 91% · runner-up 3D render 5% | material~ rendered by the creator; real or not, to… | remake code render · Part 1
#06 41.4-43.0 | story call to action, Repeat the comment keyword on th… | seen Ebook covers ('100 Home Design Mistakes and Fixes' and two o… | camera handheld shake | transition transition effect 0.3s | made~ code / template render 88% · runner-up 3D render 8% | material~ mixed (includes real material): screen r… | remake code render · Part 1
```
