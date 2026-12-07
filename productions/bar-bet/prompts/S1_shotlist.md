# JOB S1: the timed shot list (medium)

```
<role>
You are the director of a 45-second comic history short in a 3D stickman style. The narration is recorded and fixed; you design the pictures.
</role>

<read_first>
1. D:\Projects\AGY\productions\bar-bet\SCRIPT.md : the narration, the fact table, the cast and a 22-row draft shot list (section 4). Your shots refine that draft.
2. D:\Projects\AGY\stickman-engine\films\bar-bet\words.json : word timings (163 words, 0.2 to 44.45 s; the film ends 44.6 s).
3. D:\Projects\AGY\productions\bar-bet\DESIGN.md : look, cast, and every new set, zone, anchor, prop, anim, pose and actor key name.
4. D:\Projects\AGY\stickman-engine\films\straw-hat\NAMES.md : the names that already exist (sets street, hall, office-desk, desk-props; poses; faces; camera moves; transitions; sfx; street anchors).
5. D:\Projects\AGY\productions\straw-hat\SCRIPT.md section 3 : the table format to copy exactly.
6. D:\Projects\AGY\productions\bar-bet\VIRAL_RULES.md : sections 1 to 4 (hook, pacing, re-hooks, replay loop).
7. D:\Projects\AGY\productions\emu-war\briefs\camera.md : camera rules.
</read_first>

<spec>
Write D:\Projects\AGY\productions\bar-bet\SHOTLIST.md:
1. A header (slug bar-bet, 163 words, 0.2 to 44.45 s, film ends 44.6 s) and the table: # | t0 | First word | Words | Picture | Size, lens | Move | In. 22 to 28 shots. Every shot boundary falls on a word in words.json; t0 = that word's t0 minus 0.1 s (shot 1 at 0). Use only names from DESIGN.md and NAMES.md, in backticks.
2. Very watchable: frame 0 is the plane already rolling toward the lens on the heights street, sparks behind the wheels, tommy grinning in the window, the neon BAR sign in frame; a new composition every 1.2 to 2.2 s; the plane or a hand or a face moves in every shot; faces change on every beat.
3. Story beats on their words: "Twice." shows the second plane (`plane2`) dropping in behind the first; the calendar reads 1956 in the bar; the bet is a slapcounter with coins dropping; the map draws on "fifteen minutes"; the clock on "three in the morning"; tiptoe at the field gate; "No lights." the plane dark over the river; "No radio." the pilot CU; "Plenty of drinks." hiccup plus wobble; "On a street." a fast POV push down the heights street; the landing touches down on "drops"; the barman steps out on "right in front of the bar"; the newspaper headline FINE LANDING on "The New York Times"; the stamp $100 FINE on "hundred-dollar fine"; the calendar flips 1956 to 1958 on "That should be the end. It isn't."; the doubter jawdrop or head-shake on "doesn't believe"; the second takeoff rhymes the first (same angles); the landing on Amsterdam Avenue at avenue.land on "lands"; mullen's gavel on "six months"; a mug on "The lousy drink."; the last shot ("So next time a guy at a bar says...") ends on a composition that matches frame 0 so the loop is seamless.
4. Exactly one hard cut: shot 3 ("Twice."). Night street shots use street time night and light street-night; the bar uses bar-warm; inserts use exterior-sunny; the court is the hall with bannerText "COURT" and nameplate "JUDGE JOHN A. MULLEN".
5. A section listing every new name you used that is not in NAMES.md (all must be in DESIGN.md).
</spec>

<constraints>Use only file tools; never call_mcp_tool. DO write only D:\Projects\AGY\productions\bar-bet\SHOTLIST.md. DO NOT run any command.</constraints>

<output_contract>
STATUS: done | blocked
SHOTS: count, shortest and longest duration
NAMES_NOT_IN_DESIGN: list or none
</output_contract>
```
