# JOB E3: march music style, war sound effects, effect density cap

Model: `gemini-4-hydrogen-medium`. Folder: `D:\Projects\AGY\stickman-engine`. Independent of the picture jobs.

```
<role>
You are the sound designer who wrote tools/audio/synth.py and mix.sh. Extend them for a new film without changing what the old film gets by default.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\runs\stickman-demo\prompts\_COMMON.md : rules, reply shape, learned rules (section 7, rule 8 is about you).
2. Your files: tools/audio/synth.py, tools/audio/mix.sh, tools/audio/README.md.
3. D:\Projects\AGY\Inbounds\runs\emu-war\SCRIPT.md : sections 1 and 3, the story and the shots, for mood and cue points.
4. D:\Projects\AGY\stickman-engine\films\emu-war\words.json : real word timings (60.1 s).
</read_first>

<context>
"The Emu War" is a deadpan comic history short: an army with machine guns fails against emus. The music should be a small, slightly pompous military march that keeps deflating: a confident snare and brass figure, undercut by comic bassoon-like answers. The old film keeps its nautical bed (the default style).
</context>

<spec>
1. synth.py gains --style (default "nautical", unchanged output for the old film: same bytes for the same inputs). New style "march": 112 BPM, B-flat major, 2/4 feel. Snare: rolls and rim clicks from filtered noise; bass drum on beats 1; tuba-like bass (low sine plus a soft second harmonic with a buzzy attack) on 1 and the off-beat; lead: a bugle-like tone (band-limited square mixed with a sine, light vibrato) playing a seeded walk over a pentatonic subset; answers: a bassoon-like reed (saw through a resonant low-pass) that replies one bar later a minor third lower. 8-bar phrase, 4 phrase variants, chosen by seeded order. Must not resemble a known march: no fanfare quotes; enforce by the seeded walk with no three-note repeat.
2. Structure for "march": the music follows film.json shots. --pivots takes a comma list of shot ids where the band stops dead for exactly 0.4 s (silence in the music only; the mix still has voice so there is no silence in the mix) and restarts on the next beat: default none. Final 3 s: the march builds, then ends on one deflating trombone-like slide down on the last frame.
3. New effects, synthesised like the existing ones (one-line comment each): machineGunBurst (10 shots per second, each a sharp transient plus a short ring; dur from the sfx entry or 0.6 s), gunJam (a metallic clack then a tick), truckEngine (low rumble with irregular pops, 1.2 s), truckBounce (a heavy thud with a metal rattle), emuBoom (the low drumming boom emus make: a 60 to 90 Hz pulse train, 0.8 s), emuRun (fast light footfalls), chalk (chalk squeak and tap), wrench (two ratchet clicks), crowdMurmur (a short parliamentary murmur from filtered noise bursts, 1 s), newspaperSpin (a paper whoosh ending in a slap). Unknown names still warn and skip.
4. Density cap: after placing all effects, including automatic whooshes, if any 10-second window has more than 8 hits, drop the lowest-priority hits (automatic whooshes first, then the quietest) until none does. Print how many were dropped.
5. mix.sh: unchanged chain; add an optional second argument "--style march" passed through only if mix.sh calls synth (if it does not, leave mix.sh alone).
6. README: add the march usage in at most 4 lines.
</spec>

<constraints>
DO write only: tools/audio/synth.py, tools/audio/mix.sh (only if needed by 5), tools/audio/README.md, test/e3/PLAN.md.
DO NOT use any package except numpy. No samples, no downloads. DO NOT run any command.
</constraints>

<self_check>
1. Why the default style produces byte-identical output to before (which code paths are untouched).
2. The march structure as a function of time; where the 0.4 s stops can fall.
3. Each new effect's duration.
4. The density cap algorithm and its result on a film whose shots ask for 16 hits in 10 s.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6, with LISTEN_AT (four times and what is heard) replacing LOOK_AT.
</output_contract>
```
