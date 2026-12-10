# JOB K1: the whole "Leaning Tower of Pisa" film: a Pisa set and a 48.4 s film.json (high)

```
<role>
You are the environment artist, prop maker and director of this engine. You built the sets in src/sets/ and you know how films/*/film.json drives them. You now make a complete 48.4 s vertical reel: "A war saved the Leaning Tower of Pisa", in the same glossy toy-diorama look and film structure as films/eiffel (your reference for everything: shots, cameras, cards, captions, cast, anims).
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\pisa\narration.txt : the narration, word for word.
3. films/pisa/words.json : every word with its start time (t0) in seconds. Shots and anims are timed to these words. The film is 48.4 s long.
4. films/eiffel/film.json and src/sets/paris.js : the reference film and set. Copy their structure: shot list with cameras, set/setOpts, light preset per shot, cast block, cards (panel, counter, badge), captions, look, audio block. Match how cards and badges are declared there exactly.
5. src/sets/index.js (registration), src/core/timeline.js (validateFilm: the allowed prop anim keys are only t, do, dur, n, to, at, from, area, radius, target, path, on, arc, centre, count, height, period, pos, spin, item), src/main.js, src/core/time.js (the easings that exist), src/materials/gloss.js, src/fx/emitter.js, src/light/presets.js (use only existing presets).
</read_first>

<spec>
1. New set src/sets/pisa.js exporting buildPisa, set name "pisa". Do NOT edit src/sets/index.js: I register it myself. setOpts { era: '1200' | 'today' }.
   - Piazza dei Miracoli: bright green lawn, white marble paths, the Cathedral (striped white marble, arcades) and the round Baptistery behind, a city wall with crenellations, red-roofed houses and cypress trees beyond, Tuscan hills far away. 'today' adds tourists' stalls and umbrellas; '1200' adds wooden scaffolds, stone blocks, carts, a mason's hut.
   - The tower at the origin, 18 m tall in toy scale: a white marble cylinder of 8 storeys (ground floor with blind arches, six open arcaded galleries, a smaller bell chamber on top with bells). Prop "tower" with anims:
     build {t,dur,from,to}: storeys appear one by one (from/to as storey count 0..8), wooden scaffold rings around the top storey while building;
     lean {t,dur,from,to}: tilt in degrees about the base edge toward +x (pivot at the ground on the low side, so the tower sinks into the ground on the low side, never floats);
     curve {t}: shows the banana shape: storeys 4-8 slightly re-angled back toward vertical, with a thin glowing guide line along the axis so the bend reads;
     ghostfall {t,dur}: a translucent copy of the tower toppling over to the +x side (the "would have fallen" what-if).
     Use plain Meshes, not InstancedMesh. Never chain .position on the return value of Object3D.add (it returns the parent).
   - Prop "soil": a cutaway under the tower: the ground section drops away to show layered clay (grey-blue) and sand (yellow) strata; anims show {t}; squash {t,dur} the clay layer under the +x side compresses and darkens ("packs down"); dig {t,dur} small inclined drill pipes under the -x (high) side pull out little buckets of soil that rise up out of the ground.
   - Prop "war": on {t}: three banners (shields of Genoa red cross on white, Lucca, Florence red lily) and toy catapult/stone flashes on the horizon, smoke; off {t}.
   - Prop "grass": grow {t,dur}: weeds and grass grow over the half-built tower and the abandoned scaffold (the hundred-year pause), with a pigeon or two.
   - Prop "fence": show {t}: red-white barriers and a "closed" barrier gate around the tower base (no text: cards carry text).
   - Prop "weights": show {t}: lead ingots stacked on the high-side foot; optional.
2. Cast (in film.json, using the existing character system exactly as films/eiffel does; check src/characters/ before using any key): "mason" a medieval master builder (tunic, cap), "soldier" a Pisan soldier, "eng" a 1990s engineer (hard hat, high-vis), "tourist" a modern tourist doing the classic pushing-the-tower pose (pose that exists; e.g. a pushing/pointing pose).
3. film.json at films/pisa/film.json, slug "pisa", 1080x1920, 30 fps, duration 48.4, "look" like eiffel, audio block like eiffel (vo.wav, music.wav, sfx.wav, mix.wav under films/pisa/audio; they will exist). 20 to 24 shots, each 1.5-3.5 s, cut on word times from words.json, never mid-word. Every shot must show what the narration says at that moment. Beats: "1173" panel "PISA, 1173 / a bell tower" and the build starting; "third floor ... lean" build to 3 storeys then lean 0 -> 0.6 deg with the mason scratching his head; "soft clay and sand" soil cutaway; "went to war" war on, soldier; "Genoa, Lucca, Florence" banners, one per word; "almost a hundred years" counter card YEARS 0 -> 100 (or 94) over grass growing on the stub; "That war saved the tower" badge; "soil ... packed down" squash; "would have fallen over" ghostfall; "work started again" build 3 -> 8; "taller on the short side ... curved, like a banana" curve with a badge "BANANA"; "1990 ... five and a half degrees" panel "1990" and counter DEGREES 5.5, fence show, eng; "drilled ... pulled out soil" dig; "swung back about forty centimetres" lean 5.5 -> 4.0 with counter CM 0 -> 40; "stopped, on purpose" eng holds a hand up; last line: the tourist pushing the leaning tower, era today, sunny, tower at about 4 degrees.
   Captions: the same word-by-word caption setup as eiffel.
4. Dense like your other sets: from every shot's camera at least 10 distinct objects in frame, no empty void, bright readable faces. Warm Tuscan sun, saturated, glossy. Existing light presets only.
5. All anims pure functions of shot-relative time; deterministic: no Math.random, no Date. Every easing must exist in src/core/time.js.
6. test/pisa/PLAN.md: framing table per _COMMON section 7 rule 2, one row per shot.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/pisa.js, films/pisa/film.json, test/pisa/PLAN.md. Another worker is writing src/sets/manhattan.js now: do not touch it. Do not change any other set, character, engine file or film. DO NOT run any command.
</constraints>

<self_check>
1. Every zone with its origin, every prop and anim with file:line.
2. The shot table: id, start-end, the word it cuts on (with its t0 from words.json), camera, light preset.
3. Every anim key you used in film.json is in the allowed list above.
4. Object counts from 5 representative shots' cameras.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: the middle frame of every shot (list them as frame numbers at 30 fps).
</output_contract>
```
