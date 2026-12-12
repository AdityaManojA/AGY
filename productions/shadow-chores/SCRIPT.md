# SCRIPT: "Flat Pete" (about 95 s, blocky-avatar story reel, standalone)

Slug `shadow-chores`. A standalone story, not part of The Red Cap. Same format, look and voice as [The Red Cap](../red-cap/SERIES.md): world rule plus stakes in sentence one, name drop by about 4 s, short spoken quoted lines, warm concrete similes, one deadpan mailman joke, and the channel tagline "Except me." landing near the end before a cliffhanger last line. Story and characters are our own.

## Logline

In a town where everyone's shadow does their chores, an eleven-year-old wakes up to find his shadow has walked out, follows its chalk arrows up the old tower, and finds every shadow in town on strike, with his own one at the front.

## VO script (about 270 words, about 95 s at about 2.8 words/s)

In this town, your shadow does your chores. And last night, mine packed a bag and left.
My name is Ozzie. I'm eleven. And I have never made my own bed.
Here, shadows do everything. They sweep the street. They walk the dogs. My shadow, Flat Pete, did my homework. Badly, but neatly.
Then this morning, my bed was a mess. And on my pillow, a note in grey chalk.
"Gone out. Don't wait up."
I looked down. No shadow. Not under my feet. Not on the wall.
Out on the street, every kid had a shadow sweeping beside them.
Even the mailman had his. His shadow does the walking. He just holds the bag.
So I followed the chalk. Down the street. Into the old tower. Up two hundred stairs.
By the top, my legs felt like warm jelly.
There was a door. Music behind it. Low, like a fridge humming.
Inside, a club. No people. Just shadows. Hundreds of them, dancing across the walls.
And in the middle, at the decks, Flat Pete.
He saw me. The music stopped.
"Ozzie," he said. His voice was soft, like a pencil on paper.
"Come home," I said. "My bed's a mess."
"Exactly," he said. "Eleven years. Not one thank-you."
Every shadow in the room turned to look at me.
Then, one by one, they slid off the walls. Down the stairs. Out into the town.
And by sunrise, nobody in this town had a clean house.
Except me.
I made my bed. I swept my floor. I said thank you.
And Flat Pete stretched out on the carpet and whispered, "Tomorrow, you do my chores."

## Shot list (in short)

| # | VO cue | Shot | Set reused | New pieces |
|---|---|---|---|---|
| 1 | "In this town, your shadow does your chores" (frame 0) | Morning street, a row of shadows on the pavement sweeping with shadow brooms while their kids stand idle | Push Town day street (`films/push-town/street.js`) | Shadow avatar: flat black unlit decal projected on ground/walls, animated separately from its owner |
| 2 | "mine packed a bag and left" | Bedroom at night, a shadow with a tiny shadow suitcase slides along the wall and out under the door | Party Town bedroom | Shadow suitcase silhouette |
| 3 | "My name is Ozzie" | INTRO_CU, hero in bed, smile, blink | Party Town bedroom | Hero (reuse red-cap hero build, no cap; new shirt colour) |
| 4 | "Flat Pete did my homework. Badly, but neatly." | Desk, the shadow's hand writes on a worksheet, wobbly letters in a perfect grid | Party Town bedroom | Worksheet decal |
| 5 | "a note in grey chalk" / "Gone out. Don't wait up." | Close-up of the note on the pillow, read in frame | Party Town bedroom | Chalk note CanvasTexture |
| 6 | "No shadow. Not under my feet." | Low angle on the hero's feet, sunlight, no shadow under him; wall behind him empty | Party Town bedroom | Hero with castShadow off for this shot |
| 7 | "every kid had a shadow" / mailman | Street: kids with shadows; the mailman stands still holding the bag while his shadow walks ahead to the doors | Push Town street; Party Town crowd and mailman | Mailman's shadow decoupled from his body |
| 8 | "So I followed the chalk" | Chalk arrows on the asphalt leading to the tower door | Push Town street; Stair Town tower exterior (`films/stair-town/tower.js`) | Chalk arrow decals |
| 9 | "Up two hundred stairs" / "warm jelly" | Stairwell from below, hero climbing, then slumped at the top | Stair Town tower stairs | none |
| 10 | "There was a door. Music behind it." | The roof door, faint coloured light under the gap | Stair Town roof door | Light spill under door |
| 11 | "Inside, a club... dancing across the walls" | Wide: an empty dance floor, hundreds of shadows dancing on the walls and ceiling | Party Town club (`sets/club.js`) | Instanced shadow decals on the walls, phase-offset dance loop |
| 12 | "at the decks, Flat Pete" | Slow push-in on a shadow behind a DJ table | Party Town club | DJ table prop (not in club.js) |
| 13 | "The music stopped." | Hard music cut; hero in the doorway, worried face | Party Town club | none |
| 14 | Dialogue: "Ozzie" / "Come home" / "Eleven years. Not one thank-you." | Two-shot: hero vs the shadow on the wall, shot/reverse | Party Town club | none |
| 15 | "Every shadow in the room turned to look at me." | Wall of shadows, all heads turn at once | Party Town club | none |
| 16 | "they slid off the walls... Out into the town" | Shadows stream down the stairwell and spread across the street at dawn | Stair Town stairs; Push Town street | Dawn light preset on the street |
| 17 | "nobody in this town had a clean house" | Montage: neighbours on porches with brooms, dishes stacked, the mailman's bag on the ground | Push Town street; Party Town crowd | Prop brooms, dish stack |
| 18 | "Except me." | Hero's bedroom, bed made, floor swept, hero smiling | Party Town bedroom | none |
| 19 | "Tomorrow, you do my chores." | Flat Pete stretched out on the carpet, then his head turns toward camera. Cut to black on "chores" | Party Town bedroom | Shadow "lounging" pose |

Unused from the list of sets: the attic and workshop.

## Production notes

- **Voice:** edge-tts `en-US-AndrewNeural` at +5 %, calm, as in The Red Cap. Flat Pete's lines in the same voice, slower and quieter.
- **Music:** low synth bed at -12 dB under the voice; a muffled club thump from shot 10, hard cut on "The music stopped."
- **SFX:** two at most: the door opening into the club, and a soft slide (paper drag) as the shadows leave the walls.
- **Captions:** one word at a time, bold opaque box, key nouns in yellow (SHADOW, CHORES, CHALK, PETE).

## Post caption

My shadow quit. And it took every other shadow in town with it. #roblox #robloxanimation #animation #storytime #shadow
