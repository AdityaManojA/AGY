# JOB S1: the whole "Great Stink" film: a Thames set and a 54 s film.json (high)

```
<role>
You are the environment artist, prop maker and director of this engine. You built the sets in src/sets/ and you know how films/*/film.json drives them. You now make a complete 54 s vertical reel about the Great Stink of London, 1858, in the same glossy toy-diorama look and the same film structure as films/lighthouse (your reference for everything: shots, cameras, cards, captions, cast, anims).
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\stink\narration.txt : the narration, word for word.
3. films/stink/words.json : every word with its start time (t0) in seconds. Shots and anims are timed to these words. The film is 54.8 s long.
4. films/lighthouse/film.json and src/sets/eddystone.js : the reference film and set. Copy their structure: shot list with cameras, set/setOpts, light preset per shot, cast block, cards (panel, counter, badge), captions, look, audio block. Match how cards and badges are declared there exactly.
5. src/sets/index.js (registration), src/core/timeline.js (validateFilm: the allowed prop anim keys are only t, do, dur, n, to, at, from, area, radius, target, path, on, arc, centre, count, height, period, pos, spin, item), src/main.js, src/core/time.js (the easings that exist), src/materials/gloss.js, src/fx/emitter.js, src/light/presets.js (use only existing presets).
</read_first>

<spec>
1. New set src/sets/thames.js, name "thames". Do NOT edit src/sets/index.js: I register it myself. Zones and what they must contain:
   - river: a curving brown-green Thames between brick embankment walls, Victorian terraced houses and chimneys on both banks, outfall pipes pouring sludge into the river, a rowing boat; a green stink haze (soft translucent wisps rising and drifting) the film can switch on and off and fade; a heat shimmer sun.
   - parliament: a toy Houses of Parliament (Gothic facade, a clock tower), a debating chamber interior zone with green benches, tall windows with blinds the film can show as dripping wet (prop "blinds", anim soak {t}); MPs as cast actors use it.
   - street: a cobbled street above a cutaway: the ground can open (anim cutaway {t,dur}) to show a small street sewer feeding into a giant oval brick tunnel below.
   - map: a top-down toy map of London with the river; anim draw {t,dur} grows the sewer network as lines (many small street lines feeding 2-3 thick intercepting lines that run along the river and then downstream to the east); a counter-friendly empty sky area at the top.
   - tunnel: inside a giant brick tunnel (oval, shiny wet brick), workers' lanterns, flowing water; anim build {t,dur} lays brick rings toward camera.
   - embankment: the finished Victoria Embankment today: wide riverside promenade, trees, lamp posts, people walking, clean blue river; the sewer tunnel visible in a cutaway under the promenade (prop "cutaway", anim show {t}).
   Props usable everywhere: "haze" (on {t}, off {t}), "flies" (small dark particle swarm, on {t}), "billcard" is not a prop: use the film's cards for text.
2. Cast (in film.json, using the existing character system exactly as films/lighthouse does): "baz" Joseph Bazalgette (dark coat, very big mutton-chop whiskers and moustache, top hat), "mp1" and "mp2" two MPs (frock coats, one with a top hat), "doc" a doctor (black coat, bag). Use only face, hat, coat and extra keys that exist in the character code; check src/characters/ before using a key.
3. film.json at films/stink/film.json, slug "stink", 1080x1920, 30 fps, duration 54.8, "look" like lighthouse, audio block like lighthouse (vo.wav, music.wav, sfx.wav, mix.wav under films/stink/audio; they will exist). 22 to 26 shots, each 1.5-3.5 s, cut on word times from words.json, never mid-word. Every shot must show what the narration says at that moment. Suggested beats (word -> picture): "1858" hot sun over the stinking river; "Parliament soaked its blinds" MPs gagging, wet blinds; "open sewer" outfall pipes; "two and a half million" a counter card 0 -> 2,500,000 over the houses; "heat cooked it" haze rising; "cholera" the doctor, a skull-free warning badge "CHOLERA"; "wrong about the smell" badge "NOT THE SMELL", "right about the river" badge "THE WATER"; "Joseph Bazalgette" baz introduced with a panel card "JOSEPH BAZALGETTE / chief engineer"; "nobody wanted to pay" MPs waving him off; "Eleven hundred miles" map draw with counter 0 -> 1,100 MILES OF SEWERS; "eighty-two miles of giant brick tunnels" tunnel build, counter 82 MILES; "downstream ... toward the sea" map lines run east; "rejected" baz's plan bounced; "reached the politicians' noses" haze drifts into the chamber, MPs gag; "fifteenth of July" panel "15 JULY 1858 / bill introduced"; "Eighteen days later, it was law" counter DAYS 0 -> 18 then badge "LAW"; "built new land" embankment; "never swept through central London again" clean river; "tripled" counter or badge; "still carry it today" embankment cutaway with flowing tunnel; last line baz tips his hat by the clean river.
   Captions: the same word-by-word caption setup as lighthouse.
4. Dense like your other sets: from every shot's camera at least 10 distinct objects in frame, no empty void, bright readable faces. Glossy toy look, saturated, warm sun in 1858 shots, cleaner blue light in today shots. Use existing light presets only (pick per shot like lighthouse does).
5. All anims pure functions of shot-relative time; deterministic: no Math.random, no Date. Every easing must exist in src/core/time.js.
6. test/stink/PLAN.md: framing table per _COMMON section 7 rule 2, one row per shot (shot id, time range, camera, what is in frame, which word it lands on).
</spec>

<constraints>
Use only file tools; never call_mcp_tool (it is denied and ends your run).
DO write only src/sets/thames.js, films/stink/film.json, test/stink/PLAN.md. Another worker is writing src/sets/paris.js now: do not touch it. Do not change any other set, character, engine file or film. DO NOT run any command.
</constraints>

<self_check>
1. Every zone with its origin, every prop and anim with file:line.
2. The shot table: id, start-end, the word it cuts on (with its t0 from words.json), camera, light preset.
3. Every anim key you used in film.json is in the allowed list above.
4. Object counts from 5 representative shots' cameras.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: the middle frame of every shot (list them as frame numbers at 30 fps).
</output_contract>
```
