# JOB J4: camera rig, transitions, captions

Model: `gemini-4-hydrogen-medium`. Mode: `accept-edits`. Folder: `D:\Projects\AGY\stickman-engine`. Runs in parallel with J2 and J3, after J1 has passed its gate.

---

```
<role>
You are a camera and editorial engineer. You build the virtual camera, the transitions between compositions and the caption layer.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules and the reply shape. Follow it exactly.
2. D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\STYLE_SPEC.md : sections 2.1, 2.2 and 2.3 are your specification. Section 3 lists what the older guide got wrong: do not build those.
3. D:\Projects\AGY\Inbounds\craft\CAMERA_LANGUAGE.md : sections 4 (lens to fov), 5 (the moves and how each maps to position, target and focal length), 7 (speed tiers and easing) and 8 (rules).
4. D:\Projects\AGY\Inbounds\runs\stickman-demo\CONTRACT.md : sections 1, 2, 4.3, 4.7, 4.8, 4.9, and the "camera", "transitionIn" and "captions" fields of section 5, and section 6 (words.json).
5. D:\Projects\AGY\Inbounds\runs\stickman-demo\SCRIPT.md : section 4. Every "Move" and "Transition in" in that table must be expressible with what you build.
6. D:\Projects\AGY\stickman-engine\src\camera\rig.js, src\camera\transitions.js, src\captions.js, src\core\timeline.js, src\core\renderer.js, src\main.js : the placeholders you replace and how they are called.
Reference images. Open each and look at the caption only:
- D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\11_v2_cell_godrays.jpg
- ...\refs\21_v2_street_payoff.jpg
- ...\refs\04_v1_three_shot_galley.jpg  (a three-word card)
Take: the caption's vertical position, its size relative to the frame, weight, stroke thickness, and that there is no box and no shadow.
</read_first>

<context>
J1 built the core. timeline.at(i) tells the renderer which one or two shots are live and the blend amount. You replace the placeholder camera, the placeholder transitions and the no-op captions. The reference videos change composition about every 1.5 to 2 s, almost never by a hard cut: mostly the camera travels, or two moving shots dissolve over 8 frames. Captions hard-swap with no animation.
</context>

<spec>
CAMERA (src/camera/rig.js)
1. evalCamera(shot, k, ctx) returns { pos, target, mm, roll } as a pure function of the shot definition and local progress k (which may be below 0 or above 1 during a transition: extrapolate smoothly, never clamp to a frozen pose).
2. Two phases per shot. ARRIVE: from shot.camera.arrive.from to shot.camera.to over arrive.frames (9 to 18, default 12) with arrive.ease (default outCubic). DRIFT: for the rest of the shot, continuous slow motion from shot.camera.drift: push (fraction of subject distance to close over the shot, default 0.06; negative pulls out), orbitDeg (default 0), rollDeg (total roll over the shot, default 2, max 10), pedestal (m), truck (m). Drift uses inOutSine and is never zero: if every drift value is 0, apply push 0.03.
3. Interpolate pos and target separately and aim with lookAt. Never interpolate quaternions. Roll is applied after lookAt by rotating camera.up about the view axis.
4. applyCamera sets position, up, lookAt, fov = 2*atan(18/mm) in degrees, then updateProjectionMatrix.
5. Named moves in shot.camera.move are presets that fill arrive and drift when those are omitted: pushIn, pullOut, orbit, crane, truck, pedestal, track, revealPullback, whip, snapZoom, followObject. revealPullback: start framed tight on shot.camera.revealFrom (a point and a distance), pull back and up to shot.camera.to over the whole shot with outCubic, the last 8 frames still drifting. snapZoom: mm changes over 4 frames with outExpo at shot.camera.snapAt. track and followObject: target follows a named prop or actor each frame with a 6-frame low-pass computed in closed form from the object's path.
6. Handheld: shot.camera.shake = { deg, hz } adds seeded smooth noise to rotation (sum of sines with rng phases, in frame index).
7. Motion blur: for frames inside a whip or snap, the renderer may ask for sub-frame camera states: export subframes(shot, frame, n) returning n states spread across the frame interval.

TRANSITIONS (src/camera/transitions.js)
8. composite(renderer, texA, texB, type, mix, opts) with:
   - "cut": show B when mix >= 0.5 (used with 0 frames).
   - "dissolve": cross-fade with a smoothstep on mix over the transition frames (default 8). Both shots must keep moving through it: this is guaranteed by timeline k extending past the shot ends; verify in the test.
   - "wipeForeground": a dark soft-edged shape sweeps across the frame; pixels behind its leading edge show B. opts.dir ("left"|"right"|"up"|"down"), default 6 frames. The shape is a tilted rounded rectangle 1.4 frames wide with a 40 px soft edge, colour opts.color default #1a0f0a, so it reads as an object passing the lens.
   - "whip": a 6-frame directional blur: sample texA then texB along opts.dir with 12 taps and a blur length that peaks at mix 0.5 (up to 35 % of frame width), switching source at mix 0.5.
   - "continuous": no blend. Shots A and B share a set; the incoming shot's arrive.from must equal the outgoing shot's camera state at its last frame. Export joinContinuous(prevShot, nextShot) that returns that state so the film builder can copy it, and make the timeline validation message say which values differ if they do not match within 1 cm and 0.5 degrees.
9. All implemented as one full-screen ShaderMaterial pass with a type uniform. No time uniforms.

CAPTIONS (src/captions.js)
10. createCaptions(words, style) builds caption cards from words.json: one word per card; a word of 3 letters or fewer joins the following word unless the card would exceed 12 characters; never more than style.maxWordsPerCard (default 2). Punctuation stays attached. Case exactly as given.
11. A card is shown from its first word's t0 minus 1 frame until the next card starts. No gaps: the last card holds to the end of the film. textAt(frame) returns the current card text.
12. Drawing: a separate orthographic pass after all post-processing. Text is rendered to a canvas texture per card (cached), font Poppins ExtraBold from assets/fonts/ if present, else the heaviest available sans (report under NEEDS). Line height style.lineHeightPx (82), fill #FDFCFB, stroke #0a0204 at style.strokePx (4) with round joins drawn under the fill, no shadow, no box. Horizontally centred; vertical centre at style.centerY (0.705) of frame height.
13. Hard swap: a card appears complete in one frame. No scale, no fade, no colour change, no per-letter effect. The caption layer ignores transitions entirely.
14. If a card is wider than 70 % of frame width, reduce its font size for that card only so it fits.

TEST FILM
15. films/j4/film.json (slug "j4") and films/j4/words.json, 9 seconds on the placeholder set, six shots of 1.5 s exercising: open with orbit+push; "continuous" into a crane up; "dissolve" (8 frames) into a low-angle push; "wipeForeground" into an 85 mm insert with snapZoom at 0.5 s; "whip" into a medium shot with handheld shake; "cut" into a revealPullback. words.json: 27 words across the 9 s at about 3 words per second, including two words of 3 letters or fewer and one 13-letter word.
</spec>

<example>
A shot camera block you must support, and the caption rule applied:

"camera": { "move": "orbit", "mm": 35,
  "arrive": { "from": { "pos": [1.6,1.0,3.4], "target": [0,1.1,0] }, "frames": 12, "ease": "outCubic" },
  "to":     { "pos": [0.9,0.95,2.6], "target": [0,1.15,0] },
  "drift":  { "push": 0.06, "rollDeg": 2, "orbitDeg": 6 } }

words: "So" "they" "painted" "it" "on" "the" "funnel."
cards: "So they" | "painted" | "it on" | "the funnel."
</example>

<constraints>
DO replace only: src/camera/rig.js, src/camera/transitions.js, src/captions.js. Add private helpers under src/camera/ if needed.
DO write films/j4/film.json, films/j4/words.json and test/j4/PLAN.md.
DO NOT edit main.js, timeline.js, the renderer, characters or sets. If the renderer does not call subframes() or pass opts to composite, list the exact lines to add under NEEDS and keep your modules working without them.
DO NOT animate captions in any way. DO NOT slerp. DO NOT leave any frame with a motionless camera.
</constraints>

<self_check>
1. For every shot in the test film, the camera state at frame f and f+1 differ: explain what guarantees a non-zero drift.
2. Through the dissolve, both A and B change between consecutive frames: point to the code that extends k beyond [0,1].
3. The "continuous" join: state the outgoing final pos/target and the incoming arrive.from and confirm they match.
4. fov for 28, 35, 50 and 85 mm computes to 65.5, 54.4, 39.6 and 23.9 degrees.
5. The caption vertical centre is at y = 0.705 * 1920 = 1354 px; line height 82 px; stroke 4 px.
6. Card building on the example words gives exactly the cards in <example>.
7. A caption change completes in one frame, and the frame during a dissolve shows the caption at full opacity.
8. No time source and no Math.random in your three files.
</self_check>

<task>
Write the plan file, replace the three modules, write the test film and its words, review against the self-check, and reply in the shape in _COMMON.md section 6.
</task>

<output_contract>
The reply shape in _COMMON.md section 6, exactly. In LOOK_AT give: the mid-frame of each of the five transitions, the snapZoom frame and the frame before it, and two frames either side of one caption change.
</output_contract>
```

---

## Gate (orchestrator)

| # | Check | Method | Pass |
|---|---|---|---|
| 1 | Determinism | `capture.mjs --film j4 --frames 22,45,88,133,178,224 --verify` | exit 0 |
| 2 | Never static | Frame-difference every consecutive pair across the film | no pair is identical outside the caption area |
| 3 | Moving dissolve | Diff frames inside the dissolve after subtracting the blend | both layers move |
| 4 | Caption position | Detect the caption box on 10 frames | centre 70.0 to 71.0 % of height; line height 78 to 88 px |
| 5 | Caption swap | Frames either side of each card change | complete in one frame; no scale or fade |
| 6 | Caption look | `sidebyside.mjs` against ref 11 and ref 21 | weight, stroke and size match; orchestrator's eyes |
| 7 | Transitions | Contact sheet at every frame through each transition | wipe reads as an object passing; whip has directional blur; continuous has no visible join |
| 8 | Cards | Print `textAt` for every frame and compare with the rule | matches |
