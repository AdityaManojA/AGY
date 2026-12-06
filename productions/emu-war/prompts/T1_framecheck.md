# T1: numeric framing check tool (medium)

```
<role>You build a headless measuring tool for this deterministic three.js film engine, so framing faults are found as numbers before anyone looks at a picture.</role>
<read_first>
D:\Projects\AGY\stickman-engine\tools\capture.mjs (how a film is loaded in puppeteer and renderFrame is called)
D:\Projects\AGY\stickman-engine\src\main.js (what window exposes; drawShot, the camera, active actors)
D:\Projects\AGY\stickman-engine\films\emu-war\NAMES.md sections 2 and 3 (sets and props)
Only the lines that create readable text in: src/sets/inserts.js, src/sets/deskProps.js, src/sets/outback.js (board, posters), the hall set file (banner, scroll). Search for CanvasTexture / fillText.
</read_first>
<spec>
1. Mark every mesh that shows readable text with mesh.userData.readable = '<short label>' (letter, stamp, board, poster:<text>, banner, scroll, tally, newspaper). Change nothing else in those files: no visual change.
2. In main.js expose window.__measure(i): render frame i like renderFrame, then return JSON for the outgoing shot (and incoming during a transition) with: shot id; texts: for each visible readable mesh, its label, screen bbox in px (project the 8 bbox corners), fraction of the bbox inside the frame, min margin to the frame edge in px, overlap in px with the caption band y 1250-1440, and occluded: fraction of a 5x3 grid of sample points on the mesh where a ray from the camera hits another mesh first (ignore the mesh's own group); faces: for each actor, head centre screen px, head diameter px, inside frame, inside caption band, occluded (centre ray); flock: count of birds, fraction whose position is inside the frustum.
3. Write tools/framecheck.mjs: same CLI shape as capture.mjs (--film, --frames list or --every N, --out file.json, --report-only). It calls window.__measure for each frame, writes {film, frames:[...]} to --out, and prints one FAIL line per problem: text inside fraction < 1 or margin < 4 % of frame width or caption overlap > 0 or occluded > 0.1; face outside frame or in caption band or occluded; flock in-frustum < 0.7 when the shot has a moving flock. Exit 1 if any FAIL unless --report-only (then exit 0 unless it crashed).
4. Frames rendered by capture.mjs must stay byte-identical.
</spec>
<constraints>Write only: the readable markers in the set files, window.__measure in main.js, tools/framecheck.mjs. DO NOT run any command.</constraints>
<output_contract>STATUS: done | blocked
CHANGES: file:line ranges</output_contract>
```
