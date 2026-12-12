# JOB U1: stronger faces and more distinct characters (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Our films read flat next to a reference reel because faces are small, mostly neutral and every man looks the same. Add the expressions and character looks below. Writes allowed only in the files listed under <files>.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md
2. D:\Projects\AGY\docs\research\REF_TRENCHES.md (sections 2 and 4)
3. Reference stills (copy the craft, never the characters): D:\Projects\AGY\productions\engine-v2\refs\t_8.jpg, t_11.5.jpg, t_19.5.jpg, t_41.jpg, t_52.jpg, t_55.jpg. Our current look: refs\ours_pisa.jpg.
4. src/characters/faces.js (all of it: the reg() maps and extrasMap), src/characters/Character.js, src/characters/hairHatsProps.js (hair/hat builders and their names), src/characters/poses.js (pose names).
</read_first>

<files>
src/characters/faces.js, src/characters/hairHatsProps.js, src/characters/Character.js, films/u1-faces/, test/u1-faces/. Nothing else.
</files>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools, with the exact paths given here. Do not try to list folders. The orchestrator runs validation and renders after you finish and will send fixes.
Engine files you may need: src/materials/gloss.js, src/materials/painted.js, src/core/time.js (rng), src/core/timeline.js (validateFilm), src/main.js, src/sets/index.js, src/cards.js, src/captions.js, src/light/presets.js, src/light/env.js, src/characters/{Character,faces,hairHatsProps,poses,shapes}.js, src/sets/{pisa,outback,greece,manhattan}.js, films/manhattan-test/film.json, test/manhattan-test/PLAN.md, films/pisa/film.json.
</tools>

<resume>
An earlier run of this exact job was cut off by a quota limit partway through. Some of your files are already written (for this job see git-visible changes in the files under <files>, e.g. src/sets/dress.js, src/materials/ground.js, src/characters/faces.js, src/light/env.js). Read those files first, keep what is correct, and finish only what is missing from the spec. Do not start over.
</resume>

<spec>
Keep every existing key working exactly as before (old films must render unchanged). Only add.

A. New face keys (registered with the same reg() pattern, readable at a close-up where the head is a third of the frame AND at a medium shot):
  eyes:   "shock" (big white eyes, pin-prick pupils), "angry" (eyes cut flat on top by the brow line), "sad" (droopy outer corners), "tears" (sad eyes with a wet line and one tear drop), "dizzy" (spirals), "determined" (narrowed, slight squint, pupils centred)
  brows:  "sad" (inner ends up), "furious" (thick, steep V, thicker stroke than angryv)
  mouths: "frown", "bigsmile" (wide open D-shape with a tongue), "clench" (teeth bared, closed jaw), "wobble" (wavy scared line), "gasp" (tall oval, darker inside)
  extras: "pale" (face goes blue-white with a soft grey-blue wash on the lower half of the head; for "goes pale"), "redface" (angry red wash rising from the chin), "anger" (the cartoon cross-vein mark at the temple), "sweatbig" (two large sweat drops), "zzz" (three small Zs floating up and drifting with time, deterministic from the frame time), "sparkle" (two small stars beside the head for pride/smugness)
B. Expression presets so film.json can say one word. Add "expr": "<name>" on a face key that expands to eyes/brows/mouth/extras (explicit fields in the same key override the preset). Presets: shocked, scared, pale, angry, furious, smug, proud, sad, crying, determined, laughing, asleep, dizzy, confused, relieved. Document the table in a comment at the top of faces.js.
C. Character variety. Add these looks as hair/hat/extra options (check names don't clash with existing ones):
  hair "blondtuft" (small spiky yellow tuft under a hat brim), hair "curlybrown", hair "baldshine" (bald with a highlight), "freckles" extra, "stubble" extra, hat "brodie" (WW1 round steel helmet, olive), hat "stahlhelm" (coal-scuttle helmet, field grey), hat "campaign" (wide-brim drill-sergeant hat with a pinched crown).
  These are generic period costume shapes, not copies of the reference characters.
D. Close-up quality: at a camera distance where the head fills ~35% of frame height, outlines must stay crisp and not alias, eye whites must not z-fight with the head, extras must not clip through hats. Fix whatever breaks.
E. Write films/u1-faces/film.json (and a short test/u1-faces/PLAN.md, like films/manhattan-test + test/manhattan-test): one still shot per row of a grid is fine, or several 1-second shots, showing every new preset in B on 3 visibly different characters (different hats, hair, body colours) at close-up, plus 2 shots at medium distance. Captions off. Must pass validateFilm/buildTimeline.
</spec>

<done_when>
All files written. Reply with: what you added (names, film.json fields), anything not done, and the exact list of files you created or changed. The orchestrator will validate and render.
</done_when>
```
