# FIX F7: outback wheat, ground, dam, dusk; two insert details (medium)

```
<role>
You are the environment artist who built the outback, flock and inserts. The orchestrator rendered your test films and measured them. Fix exactly the faults below.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules, reply shape, learned rules (section 7).
2. Your files: src/sets/outback.js, src/sets/flock.js, src/sets/warProps.js, src/light/presets.js (outback presets only), src/sets/inserts.js, src/sets/deskProps.js, films/e2a/film.json.
3. Images. Look at each:
   - D:\Projects\AGY\stickman-engine\test\e2a\gate\sheet.jpg : the e2a test film, every 20th frame.
   - test\e2a\gate\f00000.png (field), f00100.png (dam), f00330.png (dusk) : full frames.
   - test\e2b\gate\sheet.jpg and f00180.png : the inserts.
   - D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\21_v2_street_payoff.jpg : target density and ground detail.
</read_first>

<faults>
F7.1 NO WHEAT. The story is emus invading wheat farms, but the field frames show bare flat red earth; wheat appears only as a few sparse stalks in some shots. Measured f15: orange share 19 %, mean saturation 0.61.
F7.2 FLAT GROUND. The red earth is one smooth saturated colour with no painted variation, ruts, tufts or stones. Mean saturation 0.61 to 0.64 on noon wides (target 0.40 to 0.60).
F7.3 DAM. Frames 80 to 140: a huge featureless red slab fills the lower 60 % of the frame; no water is visible.
F7.4 DUSK TOO DARK. f330: mean luma 67 (target 80 to 110); silhouettes merge into the ground.
F7.5 STAMP. In office-desk, black ink splats cover part of the stamped word (APPROVED in the e2b film, INSURED in the old film).
F7.6 NEWSPAPER BIRD. The woodcut picture reads as a duck or goose.
</faults>

<spec>
1. Wheat: in the "field" zone, dense instanced wheat covering at least 60 % of the visible ground in the field wides from field.gunPos. Stalks 0.9 to 1.2 m (emu bodies wade half-hidden in it), golden #d9a441 with painted variation (#c38f35 to #e8c070), seeded sway in closed form. Paths the emus walk leave flattened wheat only if cheap; not required. Keep frame render time under 1.2 s at 1080 x 1920.
2. Ground outside the wheat: painted red earth with variation (#b5532d, #9c4526, #c8714a, dry yellow grass tufts, scattered stones, wheel ruts on the road). Noon wides: mean saturation 0.40 to 0.60; orange share at least 25 %; blue share 15 to 45 %.
3. Dam: the bank is a rounded mound at most 1.2 m high and 4 m deep with grass tufts and cracked mud; the water is a visible muddy surface (#6b7a6e blending to sky reflection) at least 12 m across. Re-frame the e2a dam shot from behind and above the crew at dam.bank so the bank, the water and the approaching emus are all in frame.
4. Dusk: outback-dusk frame mean luma 80 to 110 on wides; sky stays dramatic; add a warm fill so figures read against the ground.
5. office-desk: after the slam the stamp lifts straight up and out of frame within 8 frames, and its shadow leaves the paper with it; ink splats sit around the stamped word, never over it. From 10 frames after the slam the whole stamped word is fully visible with nothing dark over any letter (applies to the old film too). The same rule for every readable text in every set: no prop, splat, shadow block or particle may sit over a letter of a sign, headline, board or poster once it is meant to be read.
6. Newspaper woodcut: an emu (long neck, shaggy oval body, long legs, small head), drawn in the same engraving style.
7. Keep what passes: the flock, the gun, the truck, the farmhouse, determinism, the old film unchanged apart from the splat placement.
</spec>

<constraints>
DO write only the files listed in read_first item 2 and test/e2a/PLAN.md (append "Fix F7"). DO NOT run any command.
</constraints>

<self_check>
1. Wheat coverage estimate in the field wide and the instance count.
2. Predicted saturation, orange and blue shares at noon; predicted dusk luma.
3. The new dam shot camera and what is in frame.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: the field wide, the dam shot, a dusk frame, the office-desk stamp frame.
</output_contract>
```
