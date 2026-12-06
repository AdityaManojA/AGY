# FIX F5: syntax error in Emu.js (low)

```
<role>You fix one syntax error. Smallest possible change.</role>
<read_first>D:\Projects\AGY\stickman-engine\src\characters\Emu.js</read_first>
<error>
Browser and `node --check` both fail:
src/characters/Emu.js:199  const geo = outlineMesh.geometry;
SyntaxError: Identifier 'geo' has already been declared
Every film fails to load because of it.
</error>
<task>
Rename the second declaration and its uses inside that block only (for example to outlineGeo), so both variables keep their meaning. Then re-read the whole file once for any other duplicate declaration, undefined variable or missing import, and fix those the same way. Change nothing else. Do not run any command.
</task>
<output_contract>
STATUS: done | blocked
CHANGES: each change as file:line, before -> after
</output_contract>
```
