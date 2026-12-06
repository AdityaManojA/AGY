# FIX F2: characters (after J2 gate)

Model: `gemini-4-hydrogen-medium`. Folder: `D:\Projects\AGY\stickman-engine`. Runs in parallel with F3 (disjoint files).

```
<role>
You are the character technical artist who built src/characters. The orchestrator rendered your test film and measured it. Fix exactly the faults below.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules and the reply shape.
2. D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\STYLE_SPEC.md : section 2.5 (characters), rows Head, Head diameter by shot, Outline.
3. Your files: src/characters/Character.js, shapes.js, hairHatsProps.js, faces.js, poses.js, and films/j2/film.json.
4. D:\Projects\AGY\stickman-engine\src\sets\placeholder.js : the flat test set (ground at y = 0).
5. D:\Projects\AGY\stickman-engine\src\light\presets.js : the preset names.
6. D:\Projects\AGY\stickman-engine\src\core\renderer.js : lines 120 to 180 (tone mapping and bloom).
7. Images. Look at each:
   - D:\Projects\AGY\stickman-engine\test\j2\gate\sbs_100.jpg : left is your frame 100, right is reference 11. This is the fault picture.
   - D:\Projects\AGY\stickman-engine\test\j2\gate\sheet.jpg : your whole test film, every 10th frame.
   - D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\11_v2_cell_godrays.jpg, refs\18_v2_guard_closeup.jpg, refs\05_v1_shock_reaction.jpg : the target look.
</read_first>

<faults>
F2.1 PLACEMENT. Every actor in films/j2 stands at y = 0, but the harbour deck top is y = 1.12, so bodies are buried and only heads show above the deck edge. A dock bollard also fills the close-up frames 50 to 80.
F2.2 TOP HAT. The owner's top hat is about 1.4 times the head's height, sits low and hides the eyes and upper face in every frame. In the references the face is always fully visible.
F2.3 HEAD GLOW. The heads bloom: a white halo spreads 20 to 40 px beyond the outline. Cause: near-white unlit MeshBasicMaterial heads go through ACES tone mapping, and UnrealBloomPass has threshold 0.85 (renderer.js line 143). Reference heads are matte with a crisp ink outline and no halo.
</faults>

<spec>
1. Rewrite films/j2/film.json to use set "placeholder" and the brightest exterior day preset in src/light/presets.js. Keep the same five LOOK_AT moments (face swap, CU, impact, frame after impact, four-character WS) and the same durations. Compute camera distances so head diameters are: CU 340 to 370 px, MS 210 to 240 px, WS 100 to 130 px on the 1920 px tall frame (vertical fov = 2*atan(18/mm)). Each hero face centre at 35 to 45 % of frame height, never between y 1250 and 1440 px. Nothing between camera and faces.
2. Top hat: brim centre at 0.92 of head height from the head's bottom, so it sits above the eyes. Crown height at most 0.55 x head diameter, crown width about 0.6 x head diameter, brim width at most 1.15 x head diameter. Same rule for every hat (flatCap crown at most 0.25 x head diameter). From an eye-level camera the eyes, brows and mouth are fully visible.
3. Head glow: set toneMapped: false on the head fill, face sprites, outline and limb materials so the head renders as its exact hex (base #fbfaf5, tinted at most 15 %, luminance at or above 215/255). In src/core/renderer.js change only the UnrealBloomPass threshold from 0.85 to 0.97 (one value on line 143). No other renderer edit.
4. Keep everything that already passes: one-frame face swaps, determinism, silhouettes, colours.
</spec>

<constraints>
DO write only: src/characters/*, films/j2/film.json, the one threshold value in src/core/renderer.js, test/j2/PLAN.md (append a "Fix F2" section).
DO NOT edit sets, light, camera, captions, timeline or main.js. DO NOT run any command.
</constraints>

<self_check>
1. For each shot in films/j2: camera mm, distance to the hero head, predicted head diameter in px (show the arithmetic), predicted face centre y in px.
2. The hat dimensions as fractions of head diameter, and the brim height on the head.
3. The materials that now set toneMapped: false, by file and line.
4. The renderer.js line you changed, before and after.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: the CU frame, the MS frame, the WS frame, and the frame after a face swap.
</output_contract>
```
