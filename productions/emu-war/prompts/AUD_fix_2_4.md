# FIX AUD 2-4: faces, shot gaps, stale frames (low)

```
<read_first>
D:\Projects\AGY\stickman-engine\src\main.js lines 150-175
D:\Projects\AGY\stickman-engine\src\characters\Character.js: only setFace and the default face (search "currentFace")
D:\Projects\AGY\stickman-engine\src\core\timeline.js lines 100-180 and 236-280
D:\Projects\AGY\stickman-engine\tools\capture.mjs lines 20-40 and 175-215
</read_first>
<faults>
1. main.js:168-171 calls char.setFace only when the shot lists faces, so a face from an earlier rendered frame leaks into a later shot and out-of-order renders give different pixels for the same frame.
2. timeline.js validateFilm rejects overlaps but accepts gaps (s2.t0 > s1.t1), and checks t1 > t0 only in seconds; a gap makes at() return the next shot with negative k, and a shot under half a frame gets f0 == f1.
3. capture.mjs never clears framesDir; re-capturing a shortened film leaves old f*.png files that ffmpeg then encodes.
</faults>
<task>
1. When resolvePoseOrFace returns no face, reset to the character's default face (the same default the character starts with; for Emu use its own default). Pixels for shots that list faces must not change.
2. In validateFilm, working in frames (Math.round(t * fps)): every shot must span at least 1 frame, the first shot must start at frame 0, and each shot's first frame must equal the previous shot's last frame (no gap, no overlap). Push a clear problem string for each case.
3. In capture.mjs, on a full-film capture only (no --frames, --from or --to), delete existing f*.png files in framesDir before rendering. Never delete anything else.
4. Write D:\Projects\AGY\stickman-engine\tools\test_timeline.mjs: a plain node script (no test framework, use node:assert) that imports validateFilm and buildTimeline (or whatever timeline.js exports) and asserts: a valid 3-shot film passes; a film with a 1 s gap fails with a gap message; a 0.01 s shot fails; at() on the valid film returns k in [0, 1) for its first, a middle and its last frame. If the exports need a browser, test only what runs in node and say so. Print "timeline tests: ok" at the end.
Change nothing else. Do not run any command.
</task>
<output_contract>STATUS: done | blocked
CHANGES: file:line ranges
NOTES: anything that may change existing films' pixels</output_contract>
```
