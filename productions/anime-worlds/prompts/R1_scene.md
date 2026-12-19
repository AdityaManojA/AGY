# JOB R1: The Mirror scene (high)

```
<role>
You maintain the stickman engine in /Users/aditya/Desktop/Projects/AGY/stickman-engine (this Mac; older notes say D:\Projects\AGY\..., which is the same tree at /Users/aditya/Desktop/Projects/AGY/...). Write the scene for a 56 s blocky "In This Town" story reel, "The Mirror" (slug rb-mirror). Writes allowed only in films/rb-mirror/scene.js (new), films/rb-mirror/models.js and films/rb-mirror/motion.js (copies of sl-weakest's that you may extend). Do not edit anything else, and do not edit cues.json, make_audio.py or audio/.
</role>

<read_first>
1. /Users/aditya/Desktop/Projects/AGY/productions/anime-worlds/rb-mirror_SCRIPT.md (the script: every line and its picture, the references, the rules)
2. films/sl-weakest/scene.js: your template. Copy its whole structure: imports (../party-town/lib.js, ../push-town/street.js, ./anime.js, ./models.js, ./motion.js, bloom composer), cue helper F(phrase), the SHOTS list with t ranges and per-shot set/camera/update, the word-by-word captions (900 70px bold font, dark rounded box, yellow key words), the cover tag at 0-2 s, the 2-frame inverted impact frames on hits, renderFrame(i) as a pure function of time, the init that fetches cues.json. Change BASE to './films/rb-mirror/'. Drop the manga section and its image loading entirely.
3. films/rb-mirror/cues.json: duration 56.09; words[] with s/e times; sys[] = the 4 Stone chime times; hits[] = thud times (shove, the heroes thrown, the touch/drop, then montage downbeats); drop (the touch, phonk drop); montage0 and montage_end (8 beats of 0.5092 s); end_card (black end card from here to the end).
4. films/rb-mirror/models.js, motion.js, anime.js (avatar, hair, toonify), films/push-town/street.js (buildTown: LANE, X.gym, X.home, houses, the bus/vehicle helpers), films/party-town/lib.js exports.
</read_first>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with the exact paths given here. Do not list folders. The orchestrator renders test frames after you finish and will send fixes.
</tools>

<spec>
A. Shots follow the script table, one or more shots per line, cut on the word cues (use F('phrase') like sl-weakest; e.g. F('mrs rao'), F('my uncle'), F('im rin'), F('red means'), F('mine showed'), F('a mirror'), F('blaze laughed'), F('by lunch'), F('then blaze'), F('my hand'), F('blaze hasnt'), F('i touched the'), F('i touched a'), F('i didnt'), F('then the sky'), F('fire ice'), F('so i'), F('and touched'), F('then it'), F('with my')). Most shots 1.5 to 3 s. No gaps: the SHOTS ranges cover 0 to cues.duration.
B. Cast (Roblox-style blocky avatars from anime.js, fixed looks all film): Rin (messy dark-brown hair, blue hoodie, grey pants, small backpack); Blaze (spiky red hair, red jacket, smug); Mrs. Rao (purple top, bun, handbag); the uncle (big, wide, green shirt, beard block); the coach (whistle, tracksuit, cap); the ice-club girl (light-blue hair, white top); a few queueing kids and students.
C. New models in models.js: the Stone (a tall rough stone slab on a pedestal in the town square; setGlow(colour) makes it glow red / blue / gold with bloom; setMirror(k) morphs its face into a flat silver mirror that shows Rin's face (a canvas texture of his blocky face, or a small reflected copy of his head)); a sky crack (a jagged black-and-violet tear across the sky with bloom edges); the sky monster (huge dark blocky shape with glowing eyes; its head can swap to a giant copy of Rin's face, grinning, for the last line); hand effects: flames on a hand (bloom, flicker), frost on a hand (pale blue crystals), speed lines for Mrs. Rao.
D. Story pictures (see the table): line 1 the square, the queue, a kid touches the Stone and it glows red (chime at sys[0] is on "Red means fire" later; line 1 can just show a red glow). Lines 2-3 the two jokes, staged clearly and funny: Mrs. Rao zooms in with speed lines just as the bus pulls away; the uncle walks through a doorless house, holding the door. Line 5: three kids touch the Stone in turn with red/blue/gold glow on each chime sys[0..2]. Line 6: silence beat, Rin touches it, the Stone turns into a mirror with his face exactly on sys[3]. Line 7 Blaze laughs and points, the crowd laughs. Line 8 canteen or corridor with a "MIRROR BOY" note on his tray. Line 9 the shove on hits[0] (impact frame), he grabs Blaze's arm, close-up of Rin's hand bursting into flame on "fire", Blaze's face drops. Line 10 deadpan: Blaze hides his hands in his pockets as a kid offers a high five. Line 11 coach handshake, then Rin running straight up the gym wall (full body in frame). Line 12 the girl hands him a book, frost creeps over his fingers. Line 13 corridor montage of handshakes, a small smirk. Line 14 the sky cracks over the school, the monster pushes through, students flee. Line 15 three heroes blast it (fire, ice, a punch), nothing; one thrown into a wall on hits[1]. Line 16 Rin walks against the fleeing crowd, palm on the monster exactly on cues.drop with a white flash. Montage (montage0 to montage_end): one cut per beat, Rin using every power at once (fire hand, frost, wall run, strength punch), impact frames on the hits[] that fall inside the montage, the monster staggering. Then "Then it smiled": everything stops, slow push-in on the monster. "With my face": its face is Rin's grinning face. Then black end card from cues.end_card: "What would you copy?" (bold white, big) and "Comment it." (yellow), nothing else.
E. Expressions: every shot sets faces that fit (Rin nervous, then hurt, then shocked, then a smirk, then scared at the end; Blaze smug then shocked). No neutral faces.
F. Readability on a phone (lessons from past reels): camera at least 4 units from any character; close-ups not too tight for 9:16; no dark-on-dark (the sky-crack and monster shots need a strong rim light and a lighter sky behind); full body in frame for actions (zoom, wall run, shove, throw); keep the caption box clear of faces; nobody stands mid-shot by accident (reset/hide every extra per shot like sl-weakest's OFF()).
G. Determinism: pure function of time; seeded randomness only.
</spec>

<done_when>
All files written. Reply with the shot list (id, time range, what is in frame, faces), anything not done, and the exact list of files you created or changed.
</done_when>
```
