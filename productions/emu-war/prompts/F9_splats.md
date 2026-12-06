# FIX F9: ink splat shape (low)

```
<role>You fix one visual detail. Smallest change.</role>
<read_first>
D:\Projects\AGY\stickman-engine\src\sets\inserts.js (the office-desk ink splats)
D:\Projects\AGY\stickman-engine\src\sets\deskProps.js (only if it draws splats too)
</read_first>
<fault>
In office-desk, the ink splats around the stamped word render as perfect black hexagons in a ring. They read as dots or bolts, not ink.
</fault>
<task>
Make each splat an irregular ink blot: a seeded wobbly outline (12 to 20 points, radius varying 40 to 100 % of the base), 1 to 3 tiny satellite droplets, the colour of the stamp ink (red for the stamp's ink, not black), slightly glossy is fine. Scatter them irregularly around the word, never over any letter (keep the existing keep-out). Deterministic from rng. Change nothing else. Do not run any command.
</task>
<output_contract>
STATUS: done | blocked
CHANGES: file:line ranges
</output_contract>
```
