# JOB S1: the shot list (medium)

```
<role>
You are the director of a 60-second comic history short in a 3D stickman style. The narration is recorded and fixed; you design the pictures.
</role>

<read_first>
1. D:\Projects\AGY\productions\straw-hat\narration.txt : the narration (fixed, fact-checked).
2. D:\Projects\AGY\stickman-engine\films\straw-hat\words.json : word timings.
3. D:\Projects\AGY\productions\straw-hat\DESIGN.md : look, cast, and every new set, prop, pose and action name.
4. D:\Projects\AGY\stickman-engine\films\emu-war\NAMES.md : the names that already exist (sets hall, office-desk, desk-props; poses; faces; camera moves; transitions; sfx).
5. D:\Projects\AGY\productions\emu-war\SCRIPT.md : the format to copy exactly (sections 1 to 3 and the table columns).
6. D:\Projects\AGY\Inbounds\craft\REELS_CRAFT.md and D:\Projects\AGY\productions\emu-war\briefs\camera.md : pacing and camera rules.
7. D:\Projects\AGY\productions\straw-hat\RESEARCH.md : facts behind each line.
</read_first>

<spec>
Write D:\Projects\AGY\productions\straw-hat\SCRIPT.md in the emu-war SCRIPT.md format:
1. Header (slug straw-hat, voice en-US-AndrewNeural +10 %, 188 words, 0.2 to 58.43 s, film ends 58.9 s), section 1 narration verbatim plus a 2-line structure note, section 2 cast table from DESIGN.md.
2. Section 3: 34 to 38 shots. Every shot boundary falls on a word in words.json; columns # | First word | Words | Picture | Size, lens | Move | In. Use only names from DESIGN.md and NAMES.md, in backticks.
3. It must be very watchable: frame 0 is the hook already in motion (walter's straw hat leaving his head toward the lens, teen1 behind him mid-swing); something flies, stomps or swings in most shots; a new composition every 1.2 to 2.2 s; hats are the visual motif (every street shot has hats in the air or on the ground); faces change on every beat; a big crowd shot for "a mob of a thousand"; the car brakes on "stopped traffic"; the off-duty cop loses his hat on "lost their hats"; the calendar flips on "September thirteenth" / "two days early"; the reveal "Peter Hatting" is a CU of the nameplate then hatting's deadpan face; the last shot ("Look it up.") is a still-moving CU of hatting with one straw hat dropping into frame onto the lectern. Exactly one hard cut, on "Peter".
4. Night shots ("The next night" onward on the street) use street time night; Night Court is the hall.
5. A short section 4: fact basis per line (from RESEARCH.md and the Wikipedia article "Straw Hat Riot"), and section 5: a list of every new name you used that is not in NAMES.md (all must be in DESIGN.md).
</spec>

<constraints>DO write only productions/straw-hat/SCRIPT.md. DO NOT run any command.</constraints>

<output_contract>
STATUS: done | blocked
SHOTS: count, shortest and longest duration
NAMES_NOT_IN_DESIGN: list or none
</output_contract>
```
