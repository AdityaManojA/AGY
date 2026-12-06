# COMMON BRIEF: read this first in every job

You are one of several workers building a small, deterministic three.js film engine and one short film in a specific visual style. An orchestrator assigns jobs, runs your code and checks the pictures. This brief applies to every job.

## 1. The style in four sentences

Flat 2D ink stickmen (white round heads, bean bodies in one flat colour, single-stroke limbs) live inside lit, painted, fully 3D sets. The camera never stops: it travels from one composition to the next about every 1.5 to 2 seconds, mostly by continuous moves and 8-frame moving dissolves, almost never by a hard cut. Faces change instantly, about three times a second in close-up. One bold white caption word sits at 70.5 % of frame height and swaps with no animation.

## 2. Files that define the work

Read them in this order. Later files in the list win over earlier ones on any number.

1. `D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\ANTIGRAVITY_PROMPT.md`
   Use for: how characters are constructed, the face and pose vocabulary, painted materials, set types, the FX list. Ignore its numbers where file 3 differs.
2. `D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\REF_INDEX.md`
   Use for: what each of the 21 reference stills shows, with measured colours and sizes.
3. `D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\STYLE_SPEC.md`
   The build numbers. This file wins.
4. `D:\Projects\AGY\Inbounds\runs\stickman-demo\CONTRACT.md`
   File paths, function signatures, `film.json` schema. This file wins on anything structural.

Reference stills are in `D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\`. Your job names the ones to open. Open them and look. Do not work from the text description alone: text alone has produced the wrong look before.

## 3. What copying means

Copy the craft: proportions, line weight, how light falls, camera height, density of set dressing, caption placement.
Never copy content: no character, sign, logo, set design or story from the references. Our cast, signs and sets are our own. No real brands or real people.

## 4. Rules for every line of code

DO
- Keep the picture a pure function of the frame index (CONTRACT section 2).
- Generate every mesh and texture in code: primitives, extrusions, lathes, `ShapeGeometry`, Canvas2D-painted textures.
- State sizes in the units the spec uses: px at 1080 wide, frames at 30 fps, metres in the world, hex colours.
- Keep modules small and separate. Export exactly the names in the contract.
- Fail loudly: throw with a message naming the file, the shot id and the field.

DO NOT
- Do not use `Math.random`, `Date.now`, `performance.now` or `THREE.Clock` in `src/`.
- Do not download or reference any external model, texture, HDRI, font URL or CDN. Fonts are local files under `assets/fonts/`.
- Do not add an npm dependency.
- Do not create or change any file outside the list your job gives you.
- Do not change a signature, path or schema field in the contract.
- Do not run shell commands. You cannot: the orchestrator runs everything. Never claim you ran or saw something you did not.
- Do not add React, a bundler, TypeScript, a physics engine or a UI framework.
- Do not outline walls, floors or ordinary props in ink. Ink is for characters, hero props, cracks and cross-section faces.
- Do not put captions through post-processing.

## 5. How to work

1. Read the files in `<read_first>` completely. Look at each listed image.
2. Before writing code, write `test/<job>/PLAN.md`: at most 25 lines listing the files you will write, the hardest two problems, and how the test film will show each requirement.
3. Write the code.
4. Re-read your own code once against `<spec>` and `<self_check>`, line by line, as a reviewer who expects to find three bugs. Fix what you find.
5. Reply in exactly the shape in `<output_contract>`.

## 6. The reply shape

Reply with exactly this and nothing else. No introduction, no summary paragraph.

```
STATUS: done | blocked
FILES:
  <path> (<line count>)
CHECKS:
  <n>: pass | fail | not-verifiable : <one line>
LOOK_AT:
  frame <n> of test/<job>: <what should be visible, in one line>
DEVIATIONS:
  <anything in the spec you did not meet, and why; or "none">
NEEDS:
  <anything you need from the orchestrator; or "none">
```

`not-verifiable` is the honest answer for anything that needs a render to confirm. Use it.

## 7. Rules learned from the first build (each one cost a fix round)

1. Replacing a placeholder, registry entry or default that other test films use: keep it working. Add yours beside it; never remove it.
2. You cannot see renders. Never guess a camera or a position. For every shot write a table: subject, its anchor and world position, head centre y, camera pos and target, distance, mm, predicted head diameter px = 0.5 / (2 * d * tan(fov/2)) * 1920, and a line-of-sight check against the set objects between camera and subject (camera at least 0.5 m clear of any solid).
3. Characters stand on set anchors, never at y 0 unless the set's floor is y 0.
4. Size every attachment (hats, props in hand) as a fraction of head diameter, and keep the face visible from an eye-level camera.
5. Every look requirement gets a number the orchestrator can measure: frame mean luma, px sizes, share of pixels in a hue band, outline px. If the spec gives none, state the number you are aiming for in PLAN.md.
6. Unlit near-white surfaces glow under bloom: set toneMapped: false on them, and never lower the bloom threshold below 0.95.
7. A file that may be missing (word lists, fonts tried before a fallback) must never make the run fail.
8. Sound effects: at most 8 hits per 10 s, automatic whooshes included.

Rules learned from the Emu War run (framing faults found in render):
9. Readable text fits: the whole text block plus its border stays inside the frame with at least 8 % margin each side for every frame of the shot. Compute visible width at the text plane = 2 d tan(hfov/2); the block may be at most 0.84 of it. Write the numbers.
10. Line of sight: list every set object within 1 m of the camera-to-subject line; if any, move the camera. Nothing large passes within 0.35 m of the lens.
11. Moving flocks and vehicles: compute their positions at the shot's first, middle and last frame from the behaviour code; the subject is inside the frustum for at least 70 % of the shot.
12. Continuous joins copy the previous shot's rendered final camera, including its drift and shake at the last frame, not its planned "to". If you cannot compute it, use a dissolve.
