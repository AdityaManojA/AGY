# T2: NAMES.md generator (medium)

```
<role>You replace a hand-written reference card with a generator, so it never goes stale and costs no model call.</role>
<read_first>
D:\Projects\AGY\stickman-engine\films\emu-war\NAMES.md (the card to reproduce: its sections and columns)
D:\Projects\AGY\stickman-engine\src\core\timeline.js (the key lists the validator accepts)
D:\Projects\AGY\stickman-engine\src\sets\index.js, src\light\presets.js (names lists), src\characters\poses.js, faces.js, hairHatsProps.js, Emu.js (only where name tables are defined), src\camera\rig.js and transitions.js (move and transition names), src\sets\flock.js (behaviour names), tools\audio\synth.py (SOUNDS names only)
</read_first>
<spec>
1. Where a name list is a private literal, export it (export const ... or add to an existing export). No behaviour change.
2. Write tools/names.mjs (plain node, no browser): import the exported lists, read anchors and setOpts defaults where they are plain data (for anything only known inside a builder that needs a browser, parse the source file with a small regex and cite file:line), read SOUNDS from synth.py by regex, and write NAMES.md in the same sections as the current card, each row with its source file:line. CLI: node tools/names.mjs --out <path> (default films/<film>/NAMES.md is not needed; --out is required).
3. Under 250 lines of output. Plain markdown, no prose.
4. Frames rendered by capture.mjs must stay byte-identical.
</spec>
<constraints>Write only: export keywords in src files, tools/names.mjs. DO NOT run any command.</constraints>
<output_contract>STATUS: done | blocked
CHANGES: file:line ranges</output_contract>
```
