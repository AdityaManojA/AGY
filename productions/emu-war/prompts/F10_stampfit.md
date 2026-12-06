# FIX F10: stamp text fit (low)

```
<read_first>D:\Projects\AGY\stickman-engine\src\sets\inserts.js lines 175 to 200 only</read_first>
<fault>Line 187 picks the imprint font size by letter count. "APPROVED" (8 letters) gets 88 px and overflows the stamp border: the border cuts through the A and the D.</fault>
<task>Make the imprint text always fit inside its border with a margin of at least 6 % of the border width on each side, for any stampText: measure the text width with the canvas context (measureText) and shrink the font until it fits, starting from 88 px. Keep everything else unchanged. Do not run any command.</task>
<output_contract>STATUS: done | blocked
CHANGES: file:line ranges</output_contract>
```
