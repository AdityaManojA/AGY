# FIX: timeline test does not run (low)

```
<read_first>
D:\Projects\AGY\stickman-engine\tools\test_timeline.mjs
D:\Projects\AGY\stickman-engine\src\core\timeline.js lines 1-5, 55-65, 245-260
</read_first>
<fault>`node tools/test_timeline.mjs` fails: "The requested module '../src/core/timeline.js' does not provide an export named 'validateFilm'". validateFilm is a plain function at timeline.js:61.</fault>
<task>Export validateFilm from timeline.js (add "export", nothing else in that file). Check that everything test_timeline.mjs imports, directly or through timeline.js (for example src/camera/transitions.js), loads in plain node without a browser; if something cannot, change only the test so it still covers: valid 3-shot film passes, 1 s gap fails, 0.01 s shot fails, at() k in [0, 1) at first, middle and last frame. Do not run any command.</task>
<output_contract>STATUS: done | blocked
CHANGES: file:line ranges</output_contract>
```
