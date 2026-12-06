# FIX F6: cast key "species" (low)

```
<role>You make one validation change. Smallest possible change.</role>
<read_first>D:\Projects\AGY\stickman-engine\src\core\timeline.js</read_first>
<error>
films/e1 fails: film.json validation failed: [cast.emu1] unknown field "species" (same for emu2, emu3).
src/characters/Character.js now supports def.species ("human" default, "emu").
</error>
<task>
Find the set of allowed cast keys in timeline.js and add "species". If there is a set of allowed values for cast fields, allow "human" and "emu" for species. Change nothing else. Do not run any command.
</task>
<output_contract>
STATUS: done | blocked
CHANGES: file:line, before -> after
</output_contract>
```
