---
tags: [agy, engine, stickman]
up: "[[AGY]]"
status: in progress
started: 2026-12-10
---

Part of [[AGY]] > Productions. Why: [[Reel breakdown - Segment Zero trenches]]. Briefs: `D:\Projects\AGY\productions\engine-v2\prompts\`. Reference stills: `productions/engine-v2/refs/` (third-party frames, keep out of git).

# Engine v2 upgrade

Goal: make the films look like the reference's craft. Bigger, more expressive and more varied characters, cluttered textured sets, and lighting that changes with the story. Old films must render unchanged.

## Jobs (all agy, high)

| Job | What | Files |
|---|---|---|
| U1 faces | New eyes (shock, angry, sad, tears, dizzy, determined), brows (sad, furious), mouths (frown, bigsmile, clench, wobble, gasp), extras (pale, redface, anger, sweatbig, zzz, sparkle). One-word `"expr"` presets (shocked, scared, pale, angry, furious, smug, proud, sad, crying, determined, laughing, asleep, dizzy, confused, relieved). New looks: blondtuft, curlybrown, baldshine, freckles, stubble, brodie, stahlhelm, campaign hat. Crisp close-ups. | `src/characters/faces.js`, `hairHatsProps.js`, `Character.js`, `films/u1-faces` |
| U2 dress | `dressSet(root, spec, seed)` from `setOpts.dress`: painted ground (dirt, grass, mud, sand, cobble), clutter (stones, clods, pebbles, grass, wheat, flowers, planks, debris, leaves), props (pins, crates, barrels, sandbags, lanterns, big rocks), `keepClear` around feet. Seeded, instanced. | `src/sets/dress.js`, `src/materials/ground.js`, `src/sets/index.js`, `films/u2-dress` |
| U3 light | Presets warm-day, night-lanterns (lantern-tagged objects get warm point lights, max 8), night-meadow, fog-night, fog-day, dawn. Card kind `title` (top-third question, `{word}` in yellow). | `src/light/presets.js`, `env.js`, `src/cards.js`, `films/u3-light` |
| U4 showcase | 12 s test scene using all three (a turnip-theft story at a village fair). | `films/v2-showcase` |

## Log

- 2026-12-10, run 1: all three stopped at once. agy tried a shell command (`ls`), which headless mode denies, and the job ends with no output. Fix: briefs now say "no shell commands, exact paths only; the orchestrator validates and renders".
- 2026-12-10, run 2: real progress, then all three hit agy's 5-hour quota (429, about 330k to 440k tokens each). Written so far: `dress.js` (732 lines) and `ground.js` (231), registry hook, about 400 lines in `faces.js`, `env.js` changes, `test/u3-light/PLAN.md`. All parse.
- Next: relaunch with the `*_resume.md` briefs ("read what is written, finish only what is missing"), then render the three test films, QA, send fixes, run U4, commit.
