# JOB M2 fix 1: Molasses Flood film QA (high)

```
<role>
You maintain the stickman engine in D:\Projects\AGY\stickman-engine. You wrote films/molasses/film.json (23 shots). It validates and renders. The cast, looks, expressions and most story beats are right; keep them, and keep the shot timings (they match the voice). Fix the findings below.
Writes allowed only in films/molasses/film.json and test/molasses/PLAN.md, plus small fixes in src/sets/northend.js if a finding needs one (list each).
</role>

<tools>
You cannot run shell commands in this job (run_command, ls, node are denied and end the job). Use only file read/write tools with exact paths. Do not list folders.
The middle frame of every shot is rendered; open them first. Folder: D:\Projects\AGY\stickman-engine\out\molasses-qa\frames\ . Shot to file: s01 f00035, s02 f00124, s03 f00216, s04 f00273, s05 f00342, s06 f00409, s07 f00453, s08 f00496, s09 f00545, s10 f00615, s11 f00672, s12 f00729, s13 f00807, s14 f00885, s15 f00946, s16 f01004, s17 f01056, s18 f01127, s19 f01213, s20 f01296, s21 f01399, s22 f01494, s23 f01573 (all .png).
Read: films/molasses/film.json, test/molasses/PLAN.md, src/sets/northend.js (anchors and setOpts), src/cards.js (card kinds and sizes), films/v2-showcase/film.json (a title card and readable cards).
</tools>

<qa_findings>
1. The wave is missing. s12 (f00729) and s13 (f00807) are the "brown wave ... thirty-five miles an hour" shots, and no wave is in frame: just the street and small people. These are the most important shots in the film. Use the wave as tested in films/m1-northend (the shot that rendered out/m1c/frames/f00155.png): camera low in the street looking up toward the tank, the wave filling at least the top half of frame with its top edge against the sky, animated with from/to so it advances during the shot, and a scared runner (expr scared) close to camera. s12 = the wave rolling out from the tank, s13 = it nearly on top of the runner.
2. s17 (f01056, "So why did it burst?") is almost entirely black with a blue triangle at the top; the camera is inside or behind geometry. Reframe: a push-in on the burst tank from the street outside (tank "burst", after true), with the split seam centred and clearly lit.
3. The opening is too dark. s01 to s04 and s06 (f00035 to f00273, f00409) are supposed to be a warm sunny afternoon, but most of the frame is a dark-brown tank wall and the faces sit on near-black. Show daylight: frame so sky and the lit street are visible behind the characters, or light the tank side the camera sees. s01 is also a wide where Pasquale is tiny and lost; make it a medium wide where he and his cup under the tank read clearly.
4. s03 (f00216): Pasquale holds the cup up over his face and it hides one eye. Hold the cup at chest height under the drip, face clear.
5. Cards are unreadable on a phone: the "JAN 15, 1919" card (s08, s09), the "BUILDING CODE / engineer approval required" card (s21) and the "35 MPH · 25 FT HIGH" and "6 INCHES" pills use tiny monospace text in dark terminal boxes. Make every info card big and bold like the title card: at least 70 px text on the 1080 px wide frame, 1 to 4 words, high contrast, in the top third, never over a face. Text: "JAN 15, 1919", "35 MPH", "25 FT HIGH" (can be one card on two lines), "6 INCHES", "STRICTER BUILDING CODES". Change the gallons card from "2,296,845" to "2.3 MILLION GALLONS".
6. s14 (f00885, "It crushed houses and bent the elevated railway"): no crushed house or bent girder is visible; frame the after state on the bent girder and a crushed shed with the brown flood, in daylight.
7. s16 (f01004, "set like glue around the rescuers"): the rescuer stands on clean ground in white haze. Show him stuck knee-deep in dark-brown syrup, struggling (expr determined or scared), with the brown readable through the fog.
8. s21 (f01399): a cut-off sign reading "GINE 2" fills the top of frame. Reframe to remove it.
9. s23 (f01573) must mirror s01 exactly: the same camera and anchor as the opening, with Pasquale holding the empty cup where the tank was, now "gone" with after true, at dawn. Right now he is a tiny figure at the frame edge.
10. Captions sit over chests and faces in close-ups (s02, s06, s07, s09, s10). Keep characters' faces in the upper-middle and the captions in the lower third so they do not cover faces.
</qa_findings>

<done_when>
All files written. Reply with what you changed per finding, anything not done, and the exact list of files you changed.
</done_when>
```
