# JOB G1: glossy showcase set: 1783 hot-air balloon field (high)

```
<role>
You are the environment artist and prop maker of this engine. You built the harbour, the street, the store and ancient Greece. Now you build the engine's first set in its new glossy look: lacquered toy-like props that reflect a golden sky, dense layered scenery, soft haze.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\emu-war\briefs\e2.md : set interfaces, determinism rules.
3. The new look, already in the engine (read, do not edit): src/materials/gloss.js (gloss({ base, metal, roughness, clearcoat }) -> MeshPhysicalMaterial; metal: 1 for brass, gold, chrome), src/light/env.js (the golden sky every glossy surface reflects), src/core/renderer.js (DofShader), src/cards.js, films/look-test/film.json (the film-level "look" and "cards" keys, camera "focus").
4. Code to copy patterns from: src/sets/greece.js (a recent multi-zone set: anchors, props, applyProps, InstancedMesh scenery, emitter smoke), src/sets/outback.js (open land, sky, hills), src/sets/plane.js (an object on a path), src/sets/index.js, src/light/presets.js.
5. Images (the look to match; frames from a reference reel, look only, copy no object from them): C:\Users\adity\AppData\Local\Temp\claude\s\837033156782\scratchpad\rv_DgccSp4tTVE\f_3.5.png (glossy lacquer with polished brass bands, rim light, strong specular highlights), f_14.png (density: a hillside of hundreds of round low-poly tree crowns in 3 to 4 layers, haze lifting the far layers toward warm cream), f_1.5.png and f_33.png.
</read_first>

<spec>
1. src/sets/balloon.js: export buildBalloon(opts, ctx), register it as "balloon" in src/sets/index.js (one import line, one BUILDERS line).
2. The hero prop, a 1783 Montgolfier-style hot-air balloon (prop id "balloon", anchor balloon.basket = the basket floor centre, balloon.top):
   - envelope about 9 m tall: a lathe/pear shape built from 16 vertical gores, lacquered deep royal blue gloss({ base: '#1b3f8f' }) with gold gloss({ base: '#e2b04a', metal: 1, roughness: 0.25 }) bands, swags and a crown band; at least 3 raised gold trim rings and 16 gold gore seams so the highlights break up the surface;
   - a round gallery/basket under it (wicker as a painted brown with a woven canvas texture, brass rail), 8 ropes to the envelope, a brazier with a flickering fire (emissive, pure function of frame) and smoke from src/fx emitter;
   - anims (pure functions of tRel, later ones by t win): "tethered" (default: gentle sway +-2 degrees, rope slack), "rise" { t, dur, height } (eases up by height metres), "drift" { t, dur, to: [x,y,z] }.
   - 3 animal passengers as simple glossy toys in the basket (prop ids "sheep", "duck", "rooster"; anchors basket.sheep, basket.duck, basket.rooster): rounded readable silhouettes at 40 px wide, each with an anim "peek" { t } that raises its head over the rail.
3. The world (zone origin, the balloon at [0,0,0]):
   - a mown lawn with stripes (grass tufts InstancedMesh), a gravel path, a low stone balustrade with urns, a small crowd area anchor field.crowd [0,0,8] (createCrowd as greece.js does it, opt-in setOpt crowd);
   - behind: 3 to 4 layers of hills covered with at least 600 round low-poly tree crowns (InstancedMesh, varied green, a few cypresses), the far layers lifted toward warm cream by distance (fog or per-layer colour, deterministic), a long palace facade with a row of windows in the middle distance (gloss white with gold roof trim);
   - sky: a warm golden-hour gradient dome with soft clouds, matching src/light/env.js (sun low at direction (-0.5, 0.35, 0.45));
   - anchors: field.ground [0,0,4], field.wide [0,1.6,16] (a good camera spot for the WS), basket ones above.
4. src/light/presets.js: new preset "golden-hour": low warm key from the sun direction above (shadows on, soft), a cool sky hemi fill, a warm rim from behind, grade warm and slightly lifted blacks, bloom 0.45. Add it to PRESET_NAMES. Existing presets unchanged.
5. Test film films/balloon-test/film.json (slug "balloon-test", 1080 x 1920, 30 fps, 8 s, no audio, "look": { "env": 0.8, "dof": { "aperture": 12, "maxBlur": 12 } }, light "golden-hour"):
   shot 1 (0-2.5 s) WS from field.wide, 28 mm, slow push, balloon whole in frame, forest layers behind;
   shot 2 (2.5-4.5 s) MCU 50 mm on the envelope's lower half and gold bands, slow orbit so the highlights slide, camera focus on the envelope;
   shot 3 (4.5-6.5 s) MS on the basket rail, 40 mm: sheep peek 4.8, duck 5.2, rooster 5.6;
   shot 4 (6.5-8 s) low-angle 24 mm from field.ground, rise at 6.6 dur 1.4 height 3;
   cards: a panel at 0.3-2.3 titled "Sept 19, 1783" with lines "first passengers", "a sheep", "a duck", "a rooster"; a counter 4.6-6.4 label "Minutes aloft" from 0 to 8.
6. test/balloon-test/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/balloon.js, src/sets/index.js (the 2 lines), src/light/presets.js (the new preset only), films/balloon-test/film.json, test/balloon-test/PLAN.md. Do not change how any existing film looks: no edits to existing presets, materials, sets or the renderer. Deterministic: no Math.random, no Date; use the ctx.rng / rng() helpers. DO NOT run any command.
</constraints>

<self_check>
1. Every anchor, prop id and anim with file:line.
2. Tree crown count and layer list; gold trim count on the envelope.
3. The balloon-test framing table, with head-size and text-fit numbers.
4. Determinism: each anim computed from tRel alone.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 30, 100, 150, 175, 230.
</output_contract>
```
