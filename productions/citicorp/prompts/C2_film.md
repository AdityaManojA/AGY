# JOB C2: the "Citicorp" film.json on your manhattan set (high)

```
<role>
You are the director of this engine. You just built src/sets/manhattan.js. Now write the complete 48.4 s vertical reel on it, in the same structure as films/eiffel/film.json (your reference: shots, cameras, cards, captions, cast, anims).
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7).
2. D:\Projects\AGY\productions\citicorp\narration.txt : the narration, word for word.
3. films/citicorp/words.json : every word with its start time (t0). The film is 48.4 s long.
4. films/eiffel/film.json : the reference film. Copy its structure exactly (shots, camera blocks, cards panel/counter/badge, captions, look, audio, cast).
5. src/sets/manhattan.js : your set: its anchors, zones, props and anim keys. src/core/timeline.js (allowed prop anim keys: t, do, dur, n, to, at, from, area, radius, target, path, on, arc, centre, count, height, period, pos, spin, item), src/characters/poses.js and src/characters/hairHatsProps.js (use only poses, hats, hair and extras that exist), src/light/presets.js (presets that exist: bar-warm canteen-spotlight day-interior-window exterior-sunny golden-hour greek-dusk outback-dusk outback-noon street-day street-dusk street-night studio-warm), tools/audio/synth.py (sfx names that exist: brush bubbles chalk coins creak crowd drip flutter groan gull gun horn level machine newspaper paper rustle slam slide splash stamp sting thud thunder truck whoosh wrench).
</read_first>

<spec>
1. films/citicorp/film.json, slug "citicorp", 1080x1920, 30 fps, duration 48.4, look and captions like eiffel, audio {vo: films/citicorp/audio/vo.wav, mix: films/citicorp/audio/mix.wav}. 20 to 23 shots, each 0.9-3.5 s (the last may run to 5.2 s), cut on word t0 times, never mid-word, shots contiguous from 0 to 48.4.
2. Cast: "eng" William LeMessurier (greysidepart hair, roundglasses, suit, tie), "weld" a welder (flatcap, apron, sunglasses as goggles), "boss" the owner (suit, tie), "cop" a police officer (copcap, badge). setOpts time day/night/storm per shot.
3. Beats, word -> picture -> card:
   "In 1978, New York" street wide, horn | panel NEW YORK, 1978 / a new skyscraper
   "finished a skyscraper" crane up the tower | "four giant stilts" low under the tower on the stilts
   "a student called its engineer" office, phone ring, eng answers
   "William LeMessurier ran the numbers" eng at the desk with papers | panel WILLIAM LeMESSURIER / structural engineer
   "went cold" close on eng, jawdrop
   "swapped his welded joints for cheaper bolts" joint zone, bolts show | badges WELDED then BOLTED
   "a wind hitting the corners" storm, tower xray + wind on
   "bolts could snap" joint, bolts snap on "snap." (14.88)
   "once every sixteen years" storm, tower sway | counter ONCE EVERY ... YEARS 0 -> 16
   "hurricane season" sea zone, hurricane on | badge HURRICANE SEASON
   "stay quiet, or risk his whole career" eng in office, grabhead
   "He told the owners" eng and boss at the street anchor, boss jawdrop
   "every evening, after the office workers went home" night, nightwork on
   "welders covered the joints in steel plates two inches thick" joint, weld with the welder | badge 2 INCHES
   "Hurricane Ella turned toward New York" sea, hurricane | panel HURRICANE ELLA / heading for New York
   "evacuate ten blocks" storm street, evac show, cop | counter BLOCKS TO EVACUATE 0 -> 10
   "half the joints fixed, the storm turned back out to sea" sea, hurricane turn on "turned" (36.53) | badge HALF FIXED
   "the public was never told" day street, newspaper show, eng tiphat | badge NEVER TOLD
   "secret for almost twenty years" office, eng sitsmug | counter YEARS SECRET 0 -> 20
   "Today ... seven hundred years" golden-hour orbit of the tower, damper show, small sway | counter ONCE IN ... YEARS 16 -> 700
4. Cameras must frame what the beat names, from outside any geometry (never inside a wall, a stilt or a desk), faces readable and not cropped, at least 10 distinct objects in every exterior frame.
5. sfx per shot like eiffel (1-3 each, on the visual hit).
6. test/citicorp/PLAN.md: framing table per _COMMON section 7 rule 2, one row per shot.
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only films/citicorp/film.json and test/citicorp/PLAN.md. You may also fix bugs in src/sets/manhattan.js if a shot needs it. Do not touch src/sets/pisa.js or any other file. DO NOT run any command.
</constraints>

<self_check>
1. The shot table: id, start-end, the word it cuts on with its t0, camera pos/target, the anchor or zone it frames, light preset.
2. Every anim key, pose, hat, extra, light preset and sfx name you used exists (cite file:line).
3. Shots contiguous 0 -> 48.4.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: the middle frame of every shot (frame numbers at 30 fps).
</output_contract>
```
