# JOB F1: FLOOR 13 scene (high)

```
<role>
You maintain the stickman engine in /Users/aditya/Desktop/Projects/AGY/stickman-engine. Write the scene for a 57.6 s blocky-avatar POV horror story reel, "FLOOR 13 • Part 1" (slug rb-floor13), in a new style (Style C). Writes allowed only in films/rb-floor13/scene.js (new), films/rb-floor13/models.js and films/rb-floor13/motion.js (copies of rb-mirror's that you may extend). Do not edit anything else, and do not edit cues.json, make_audio.py or audio/.
</role>

<read_first>
1. /Users/aditya/Desktop/Projects/AGY/productions/anime-worlds/STYLE_C_POV_CHOICE.md (the style: POV, one line per shot, muted dusk grade, serif captions, choice end card)
2. /Users/aditya/Desktop/Projects/AGY/productions/anime-worlds/rb-floor13_SCRIPT.md (the script: cast, set, 21 shots with line and picture)
3. films/rb-floor13/cues.json: duration; shots[] = {id, s, e} for shots 1-21 (cut exactly on these times, they cover 0 to duration with no gaps); lines[] = {shot, speaker, text, s, e} (the spoken line inside each shot); sfx[] = {name, t} (click, clunk, ding, boom, doors, flicker); end_card (shot 21 start).
4. films/rb-mirror/scene.js: your template for structure only. Keep: imports (../party-town/lib.js, ./anime.js, ./models.js, ./motion.js, bloom composer), renderFrame(i) as a pure function of time, the init that fetches cues.json, OFF()/reset of every character per shot, avatar(), faces. Change BASE to './films/rb-floor13/'. Do NOT carry over: the town/street set, word-by-word captions, yellow key words, impact frames, the phonk/montage logic, the cover tag style.
5. films/rb-floor13/models.js, motion.js, anime.js.
</read_first>

<tools>
You cannot run shell commands in this job. Use only file read/write tools with the exact paths given here. Do not list folders. The orchestrator renders test frames after you finish and will send fixes.
</tools>

<spec>
A. Set (new, in models.js): a vintage hotel elevator car, about 2.4 wide x 2.4 deep x 2.8 high. Dark wood panel walls with brass trim strips, a patterned carpet floor, a warm ceiling light panel. Front: brass sliding doors (two leaves, open(k) slides them apart 0..1). Above the doors: a brass semicircle floor dial with a needle (setFloor(f) for f in 1..13; numbers 1-12 painted on a canvas texture, the 13 position is blank brass). Right of the doors: a brass button panel with round buttons 1-12 in two columns plus one extra unlabeled button above 12 that can glow red (setGlow13(k), bloom), plus OPEN and CLOSE buttons and a brass lever. Left wall: an old black wall phone with a handset. Back wall: a full-height mirror. Floor 13 hallway beyond the doors (visible only when they open): dark red carpet, dim wall sconces, dark wallpaper, one door ajar at the end with warm light.
B. Mirror: do it with a second camera render or a reflected duplicate set: the mirror must show the car and everyone in it, mirrored. The MIRROR MAN exists only in the mirror (in shots 13, 15, 19 and 21): very tall thin blocky figure, grey suit, black bowler hat, pale grey face with a wide black smile and no eyes, standing right behind the operator. In shot 14 the real car behind the operator is empty.
C. Cast (blocky avatars, fixed looks): ME the operator, seen as POV hands and forearms only (maroon uniform sleeves with brass buttons, white gloves); his full body (cap, maroon uniform) appears only in the mirror. KID: girl about 8, yellow raincoat with hood down, two dark braids, small brown suitcase. GRANDMA: grey bun, long green coat, pearl necklace, calm distant smile. No other characters.
D. Camera: POV shots from the operator's eye height (about 1.6) looking at the panel, phone, dial, kid, doors; over-the-shoulder shots at the mirror; slow push-ins (about 10 % over the shot) on the glowing 13, the phone in shot 7, the mirror in 13, Grandma in 17. Everything else locked or nearly locked. Kid and Grandma are about 1.5 to 2.5 units from the camera; keep faces readable, not cropped.
E. Shots follow the script table exactly, cut on cues.shots. Key beats: shot 1 the 13 button glows; shot 7 lights flicker at the sfx 'flicker' time (a few frames of dimming, seeded); shot 8 clunk + the needle starts sweeping from 1 and reaches 12 at the end of shot 10, and passes into the blank 13 position at the ding in shot 11; shot 13 the mirror reveal with a slow push-in; shot 16 the doors slide open over 1.6 s from the doors sfx; shot 18 the kid's hand on the operator's sleeve in POV; shot 19 in the mirror the man's long finger moves from OPEN to CLOSE and stops; shot 21 holds on the open doors with Grandma at the threshold.
F. Faces: Kid curious, then worried, then scared (wide eyes); Grandma calm and smiling the whole time; never neutral.
G. Grade and light: warm dim interior (tungsten ceiling light, low contrast), cool dark teal shadow fill, light bloom only on the 13 button and sconces. Muted, not saturated. The hallway is darker and redder.
H. Captions (Style C): for each cues.lines entry, draw the whole line from line.s - 0.1 to the shot end, in a white serif (ctx.font '600 58px Georgia, "Times New Roman", serif'), centred horizontally, its top at about 22 % of the frame height, wrapped to at most 2 lines within 900 px, with a soft black shadow (shadowBlur 12, no box). No caption on beat shots. Cover tag 0 to 2.4 s: "FLOOR 13" in 600 64px Georgia white, letter-spaced, with "Part 1" smaller under it, at about 10 % height. End card (cues.end_card to the end, over the held shot 21 picture, darkened 35 %): "What would you do?" in bold 700 72px Georgia white at about 22 % height; at about 70 % height two lines left-aligned in a centred block: "A · Let her off" and "B · Close the doors" (600 60px Georgia, the letters A and B in gold #e8b84a, the rest white).
I. Determinism: pure function of time; seeded randomness only.
</spec>

<done_when>
All files written. Reply with the shot list (id, time range, camera, what is in frame, faces), anything not done, and the exact list of files you created or changed.
</done_when>
```
