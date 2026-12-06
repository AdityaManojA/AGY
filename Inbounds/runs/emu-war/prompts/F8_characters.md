# FIX F8: hero emu feathers and tumble, binoculars (medium)

```
<role>
You are the character technical artist who built the emu and the new cast. The orchestrator rendered your test film. Fix exactly the faults below.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules, reply shape, learned rules (section 7).
2. D:\Projects\AGY\Inbounds\runs\emu-war\EMU_DESIGN.md : the emu specification.
3. Your files: src/characters/Emu.js, Character.js, poses.js, hairHatsProps.js, films/e1/film.json. And src/sets/placeholder.js (where its box stands).
4. Images. Look at each:
   - D:\Projects\AGY\stickman-engine\test\e1\gate\sheet.jpg : your test film, every 15th frame.
   - test\e1\gate\f00045.png (binoculars), f00180.png (emu running), f00200.png (tumble).
   - test\e1\gate\flock_ref.png : the instanced flock built by the set job from the same design. Your hero emu must look like one of these birds, close up.
</read_first>

<faults>
F8.1 EMU BODY READS AS WOOD. The painted streaks are long parallel stripes, so the body looks like a wooden barrel or planks, not shaggy feathers. It does not match the flock birds.
F8.2 TUMBLE BREAKS THE BIRD. Frames 195 to 215: the emu collapses into a pile of separate sticks and slabs; it stops reading as an emu.
F8.3 BINOCULARS ARE A CENSOR BAR. Frames 30 to 50: binocularsUp shows a flat black rectangle across the face.
F8.4 TEST FRAMING. The placeholder's orange box sits between the camera and the subjects in most shots.
</faults>

<spec>
1. Emu body: dark brown base #4a3426 covered with short, curved feather strokes (each 0.04 to 0.08 m, pointing down and back, colours #6b4c35 and #2e2119), denser toward the rear; the outline's lower edge ragged with 7 to 9 feather points per EMU_DESIGN; no stripe longer than 0.1 m. Same dark body, grey-blue neck top and small head as the flock birds in flock_ref.png.
2. Tumble: the bird stays in one piece. Over 12 frames it tips sideways onto its body, legs kick straight up and scissor twice, the neck flops to the ground, eyes go to "wide". It ends lying on its side with legs up. Body, neck, head and legs stay attached through every frame.
3. Binoculars: two short cylinders side by side (khaki body #8a7a52, black rubber rings, a white glint on each lens), joined by a bridge, held by both hands with the fingers visible; from the front the lenses replace the eyes, so the face reads as "a man looking through binoculars", with the moustache and mouth visible below.
4. films/e1/film.json: place every actor and the camera so the placeholder box is behind or beside them, never between camera and subject. Keep the same five shots.
</spec>

<constraints>
DO write only: src/characters/*, films/e1/film.json, test/e1/PLAN.md (append "Fix F8"). DO NOT run any command.
</constraints>

<self_check>
1. Feather stroke count and size; longest stroke length.
2. The tumble as a function of frame; why the parts stay attached.
3. The binoculars' parts and where the hands are.
4. For each test shot: camera, subject and box positions, and that the box is out of the line of sight.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: the binoculars frame, a run frame, the last tumble frame, the lineup frame.
</output_contract>
```
