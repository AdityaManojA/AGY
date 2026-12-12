# JOB U1 fix 0: allow "expr" in face keyframes (small)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. Writes allowed only in src/core/timeline.js.
</role>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with the exact path D:\Projects\AGY\stickman-engine\src\core\timeline.js.
</tools>

<task>
films/u1-faces fails validation with: [s01.actors[0].faces[0]] unknown field "expr". Face keyframes now take an "expr" preset name (resolved later by resolveFaceSpec in src/characters/faces.js). In src/core/timeline.js line 39:
  export const FACE_KEYS = new Set(['t', 'eyes', 'brows', 'mouth', 'extras']);
add 'expr' to that set. Change nothing else.
</task>

<done_when>
Reply with the changed line.
</done_when>
```
