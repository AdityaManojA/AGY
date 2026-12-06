# JOB X1: name index for the film jobs (low)

```
<role>
You are writing the reference card that two film-assembly workers will use instead of reading the engine's source. It must be complete and exact: they may use only names that appear on it.
</role>

<read_first>
D:\Projects\AGY\stickman-engine\src\core\timeline.js
D:\Projects\AGY\stickman-engine\src\main.js
D:\Projects\AGY\stickman-engine\src\sets\index.js
D:\Projects\AGY\stickman-engine\src\sets\outback.js
D:\Projects\AGY\stickman-engine\src\sets\flock.js
D:\Projects\AGY\stickman-engine\src\sets\warProps.js
D:\Projects\AGY\stickman-engine\src\sets\deskProps.js
D:\Projects\AGY\stickman-engine\src\sets\inserts.js
D:\Projects\AGY\stickman-engine\src\light\presets.js
D:\Projects\AGY\stickman-engine\src\characters\Character.js
D:\Projects\AGY\stickman-engine\src\characters\Emu.js
D:\Projects\AGY\stickman-engine\src\characters\poses.js
D:\Projects\AGY\stickman-engine\src\characters\faces.js
D:\Projects\AGY\stickman-engine\src\characters\hairHatsProps.js
D:\Projects\AGY\stickman-engine\src\camera\rig.js
D:\Projects\AGY\stickman-engine\src\camera\transitions.js
D:\Projects\AGY\stickman-engine\tools\audio\synth.py (only the SOUNDS names)
</read_first>

<task>
Write D:\Projects\AGY\stickman-engine\films\emu-war\NAMES.md, at most 220 lines, plain markdown tables or lists, no prose. Sections:
1. film.json keys allowed at each level (root, cast entry, shot, camera, arrive, drift, actor, prop, prop anim, sfx, transitionIn), exactly as the validator in timeline.js accepts them.
2. Sets: for outback, desk-props, office-desk, hall: every setOpts key with allowed values and default; every anchor name with its [x,y,z].
3. Props: every prop id per set, each animation name, the extra fields it reads (dur, n, to, ...) and what it does in five words.
4. Flock: behaviours and the fields each reads.
5. Light presets: names (all).
6. Characters: species; body types; hats; hair; extras; pose names for humans and for emus (note which are cycles); face fields and allowed values for humans and for emus; actor action fields (talk, impacts, leaps, holds) with their shape.
7. Camera: move presets and the extra camera keys each reads; transition types with defaults.
8. Sound effect names.
9. Heights for framing: human head centre above the feet for bodyH 0.85, 1.0, 1.15 and the head diameter; emu head centre and eye-disc centre above the feet.
Every name must be copied from the code, with the file:line it comes from in a last column. Do not invent; if unsure, omit and list it under "UNSURE" at the end.
</task>

<constraints>DO write only films/emu-war/NAMES.md. DO NOT run any command.</constraints>

<output_contract>
STATUS: done | blocked
LINES: number of lines written
UNSURE: list or none
</output_contract>
```
