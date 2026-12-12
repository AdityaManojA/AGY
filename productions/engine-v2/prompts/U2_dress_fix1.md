# JOB U2 fix 1: set dressing QA fixes (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. You built src/sets/dress.js and src/materials/ground.js last run, and they work. The orchestrator rendered films/u2-dress. Most of it looks right. Fix the four problems below and nothing else. Writes allowed only in: src/sets/dress.js, src/materials/ground.js, films/u2-dress/film.json, test/u2-dress/PLAN.md.
</role>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with the exact paths given here. Do not list folders. The orchestrator renders after you finish.
Read first: src/sets/dress.js, src/materials/ground.js, films/u2-dress/film.json, test/u2-dress/PLAN.md. Reference stills for density: D:\Projects\AGY\productions\engine-v2\refs\t_8.jpg, t_19.5.jpg, t_29.jpg.
</tools>

<qa_findings>
Rendered frames 20, 65, 110, 155, 200, 245 of u2-dress:
1. Camera foreground blocked. Frame 110 (s03): a rocks-big boulder and two wheat stalks fill the bottom 40% of frame, right in front of the lens. Frame 200 (s05): wheat stalks and a pin stand right in front of the lens. Frame 20 (s01): a pin sits a few cm from the lens at the bottom edge.
2. Cobble (frame 155) reads as polka dots: evenly spaced flat round discs on a dark ground, in a grid. Real cobble is packed: irregular rounded-square stones of varied size and grey/brown tone, touching, with thin dark mortar lines and a few missing or sunken stones. Lower contrast between stone and gaps.
3. Mud (frame 65) is a near-empty flat purple-brown plane. It needs wet mud: darker glossy puddles (low roughness patches reflecting the sky), wheel ruts or boot prints as darker strokes, and more clods. Keep it cheap.
4. Overall density is lower than the reference. In t_8 and t_29 the ground within 3 m of the subject has a small object every 20 to 40 cm. Raise the default count for density 1.0 by about 1.5x, weighted to the area near the subject (inner half of the area radius), still under the draw-call and build-time limits.
</qa_findings>

<spec>
A. Fix 1 in two places: (a) dress.js accepts spec.keepClear entries as now, and also spec.cameraClear: [[x, z, r], ...]; inside those circles place no clutter taller than 0.12 m and no props at all. (b) In films/u2-dress/film.json add a cameraClear circle at each shot's camera x,z with r 1.6 (r 2.2 for the two low ground-level shots), plus keep the existing keepClear. Update PLAN.md with the circles.
B. Fix 2 in ground.js: repaint "cobble" as packed irregular stones with thin mortar, per the finding. No visible tiling at 10 m.
C. Fix 3 in ground.js and dress.js: "mud" gets glossy puddle patches and rut strokes; mud ground adds clods automatically even if the clutter list omits them.
D. Fix 4 in dress.js: the density change above.
E. Keep determinism (seeded rng only), keep every other kind as it is, and no dress key must still mean the set renders exactly as before.
</spec>

<done_when>
All files written. Reply with what you changed per finding, anything not done, and the exact list of files you changed.
</done_when>
```
