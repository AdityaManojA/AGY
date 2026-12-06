# FIX F3: sets, light, palette (after J3 gate)

Model: `gemini-4-hydrogen-medium`. Folder: `D:\Projects\AGY\stickman-engine`. Runs in parallel with F2 (disjoint files).

```
<role>
You are the environment artist and lighter who built the sets. The orchestrator rendered your test film and measured it. Fix exactly the faults below.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules and the reply shape.
2. D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\STYLE_SPEC.md : the set, light and colour sections.
3. Your files: src/sets/harbour.js, inserts.js, sign.js, src/light/presets.js, src/materials/painted.js, src/fx/particles.js, films/j3/film.json.
4. Images. Look at each:
   - D:\Projects\AGY\stickman-engine\test\j3\gate\sheet.jpg : your test film, every 15th frame.
   - D:\Projects\AGY\stickman-engine\test\j3\gate\f00015.png (harbour), f00090.png (sinking), f00141.png (office desk), f00188.png (hall) : full-size frames.
   - D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\21_v2_street_payoff.jpg (exterior colour and light), refs\14_v2_canteen_spotlight.jpg (spotlight interior), refs\11_v2_cell_godrays.jpg (god-ray shaft), refs\02_v1_exterior_ship_earth.jpg (a ship read at a distance).
</read_first>

<faults>
F3.1 OFFICE DESK BLOWN OUT. Frames 120 to 150: almost the whole frame is white (mean luma above 230); the policy text is barely readable and the INSURED imprint cannot be seen. Reference 14 is a warm pool of light falling off to dark at the edges.
F3.2 BUBBLES TOO BIG. Frames 60 to 105: bubbles are 30 to 45 px in radius, flat white spheres filling the sea. They read as balls, not bubbles.
F3.3 PALETTE. Measured on exterior frames 15, 30, 90: mean saturation 0.62 (target 0.35 to 0.6); orange-band pixels (hue 15 to 50, saturation over 0.25) 7 to 8 % (target 20 % or more); blue-band pixels (hue 190 to 250) 66 to 75 % (target at most 55 %). The sea is a flat, fully saturated cobalt.
F3.4 HORIZON STRIPE. A hard magenta-violet band runs along the horizon in every exterior frame. It reads as an artefact, not haze.
F3.5 TEST FILM FRAMING. Shot 1 should be a harbour wide but shows only the dock edge and part of the office; the ship and the HARBOUR MUTUAL sign are not readable. The sinking shot never shows the hull or the ship's name.
F3.6 GOD-RAY. In the hall frames 165 to 195 no light shaft is visible.
</faults>

<spec>
1. The office-desk light preset: one warm key spot on the desk; frame mean luma 90 to 140; brightest paper at most 240 luma; corners under 60 luma. Policy text and the red INSURED imprint clearly legible.
2. Bubbles: radius 0.02 to 0.06 m, slightly translucent with a pale cyan tint, rising and shrinking; in a medium shot of the stern no bubble over 12 px radius.
3. Exterior palette: sea a mid blue (around #3d6fae with painted variation), sky lighter and less saturated (around #9cc8ea fading to #d9ebf5 at the horizon), a warm, slightly orange sun key so dock, hull, crates and buildings carry the orange family. Meet all three numbers in F3.3 on frames 15, 30 and 90.
4. Replace the horizon band with distance haze: fog colour close to the horizon sky colour, soft gradient, no visible edge.
5. Rewrite films/j3/film.json so shot 1 is a true wide (the whole ship with S.S. MARIGOLD readable, the dock, the office with its sign readable) and the sinking shot frames the stern and hull going under with the name visible at its start. Keep the other shots' looks. Use only anchors from harbour.js.
6. Hall: a visible god-ray shaft from the window across the lectern, as in reference 11.
7. Keep what passes: determinism, prop count, signs, no outlines on architecture.
</spec>

<constraints>
DO write only: src/sets/*, src/light/presets.js, src/materials/painted.js, src/fx/particles.js, films/j3/film.json, test/j3/PLAN.md (append a "Fix F3" section).
DO NOT edit src/core/*, src/characters/*, src/camera/*, src/captions.js, main.js or films/j3/words.json. DO NOT run any command.
</constraints>

<self_check>
1. The office preset's light values before and after, and why mean luma lands in 90 to 140.
2. The bubble radius range and the predicted on-screen radius in the sinking shot.
3. The new sea, sky, fog and sun colours, and why the orange share rises above 20 %.
4. The new camera blocks for shot 1 and the sinking shot.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: the harbour wide, a sinking frame, the office desk frame, the hall god-ray frame.
</output_contract>
```
