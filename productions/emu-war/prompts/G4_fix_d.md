# FIX G4: shots 1, 16, 35, 37 (medium)

```
<role>You are the assistant director fixing faults an independent reviewer found in the finished film. You cannot see the render beyond the images given; compute everything.</role>
<read_first>
1. D:\Projects\AGY\stickman-engine\films\emu-war\NAMES.md : the only names you may use.
2. D:\Projects\AGY\stickman-engine\films\emu-war\film.json : read only the shots named in your faults, plus the shot before each (for continuous joins).
3. D:\Projects\AGY\stickman-engine\src\camera\rig.js : only to compute field of view from mm.
4. The files named in each fault, only the line ranges given.
5. D:\Projects\AGY\stickman-engine\test\emu-war\s1\check1.jpg and the frames named (test\emu-war\s1\frames\fNNNNN.png).
</read_first>
<framing_rules>
R1 Readable text (letter, stamp, tally, banner, poster): the whole text block plus its border fits inside the frame with at least 8 % margin on each side for every frame of the shot. Compute: visible width at the text plane = 2 d tan(hfov/2); text block width must be at most 0.84 of it. Write the numbers.
R2 Nothing may stand between the camera and the subject: list every object from the set file whose position is within 1 m of the camera-to-subject line, and move the camera if any.
R3 A moving flock must be inside the frame for at least 70 % of the shot: compute bird positions at the shot's first, middle and last frame from the behaviour code and check each against the frustum.
R4 Continuous joins: arrive.from equals the previous shot's final camera state INCLUDING its drift and shake at its last frame (the validator compares the rendered state, not "to"). If you cannot compute that, use transitionIn "dissolve" instead.
R5 Keep t0, t1, words and actions unchanged. Faces never between y 1250 and 1440 px.
</framing_rules>
<faults>
Image: D:\Projects\AGY\stickman-engine\test\qa\g4_faults.jpg shows, left to right, frames 0 (s01), 650 (s16), 1660 (s35), 1805 (s37).
s01 (hook, frame 0 is the film's first impression): foreground wheat covers most of the frame; meredith and the Lewis gun are hidden. Script row: meredith behind a Lewis gun on its bipod in the wheat, aiming; right in front of the barrel emu1 stares into the lens. From frame 0, emu1's eye discs at least 40 px, meredith's face and the gun barrel unobstructed per R2 (wheat counts as an object: keep the camera above the wheat tops or clear of wheat blades within 1.5 m of the lens).
s16 ("an ambush at a dam."): shows meredith standing in the open with an emu. Script row: the crew hidden behind the dam bank, only their hats and the gun barrel poking over the bank; WS low, 28 mm, slow truck. Use the dam.bank anchor. Keep the dusk light. Keep the continuous join into s16 from s15 (R4), or make it a dissolve if you must move far.
s35 ("farmers with a bounty claimed fifty-seven thousand in six months."): foreground wheat hides the farmer below the chest and half of the BOUNTY sign; the hammering is not visible; the 57,034 tally from the script row is absent. Frame the farmer full figure at the fence nailing the poster, hammer visible, BOUNTY sign fully readable per R1, nothing in front per R2. If an outback board can show free text (check NAMES.md and outback.js board options), show "57,034 CLAIMED"; if not, say so under NEEDS and skip it.
s37 (the ending, "price on their heads."): the WANTED poster runs off the right frame edge ("WANTED", "DEAD OR ALIVE" clipped) and the caption sits over "EMU: 1/-". The final frames must show emu3's face (eye discs 60 px or more, shock eyes on "heads.") and the whole poster: every poster line inside the frame with 8 % margin (R1), no poster line between y 1250 and 1440 px (caption band), the emu not covering any poster text. Keep the hard cut on "price" and the slow push.
</faults>
<constraints>DO write only D:\Projects\AGY\stickman-engine\films\emu-war\fix_d.json: an array of full replacement shot objects for s01, s16, s35, s37 (plus any following shot whose continuous arrive.from must change). Keep every t0, t1, word-timed action and face timing. DO NOT edit any other file. DO NOT run any command.</constraints>
<output_contract>STATUS: done | blocked
SHOTS: ids written
NUMBERS: one line per shot with the R1/R2/R4 numbers
NEEDS: or none</output_contract>
```
