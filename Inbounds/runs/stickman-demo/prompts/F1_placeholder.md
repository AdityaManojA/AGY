# FIX F1: register the placeholder set again

Model: `gemini-4-hydrogen-low`. Folder: `D:\Projects\AGY\stickman-engine`.

```
<role>
You are fixing one missing registry entry in a three.js engine. Small, exact change.
</role>

<read_first>
1. D:\Projects\AGY\stickman-engine\src\sets\index.js : the set registry.
2. D:\Projects\AGY\stickman-engine\src\sets\inserts.js : read only the first builder function, to copy its return shape (what a builder returns: group, update, anchors and any other fields).
3. D:\Projects\AGY\stickman-engine\films\j4\film.json : a test film that uses set "placeholder".
</read_first>

<context>
The test films films/j1 and films/j4 use set "placeholder". When the real sets were added, the placeholder was removed from the registry, so those films now fail with: unknown set "placeholder". Known sets: harbour, office-desk, hall
The placeholder must exist so the camera and character test films keep working.
</context>

<spec>
1. Create src/sets/placeholder.js exporting buildPlaceholder(opts, ctx). It returns exactly the same shape as the builders in inserts.js (same field names, same anchor object form, update(tSec, frameIndex) as a no-op), so main.js treats it like any other set.
2. Content: a 12 m x 12 m grey ground plane (#3a3f4a, MeshStandardMaterial, receives shadows) at y = 0 and one 1 m orange box (#c8704a, casts shadows) centred at (0.6, 0.5, -0.4). Anchors: "center" at (0,0,0) and "box" at the box centre. No randomness, no time source.
3. In src/sets/index.js, import buildPlaceholder and add placeholder: buildPlaceholder to BUILDERS. Change nothing else in index.js.
</spec>

<constraints>
DO write only: src/sets/placeholder.js, and the two-line change to src/sets/index.js.
DO NOT edit any other file. DO NOT run any command.
</constraints>

<output_contract>
Reply with exactly:
STATUS: done | blocked
FILES: each file with line count
SHAPE: the field names the builder returns, and the inserts.js builder you matched them to
</output_contract>
```
