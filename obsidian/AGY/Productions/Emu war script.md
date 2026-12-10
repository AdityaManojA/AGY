---
tags: [agy]
source: "D:\Projects\AGY\productions\emu-war\SCRIPT.md"
up: "[[AGY]]"
---

Part of [[AGY]] > Productions. Copied from `D:\Projects\AGY\productions\emu-war\SCRIPT.md`; the repo copy is the live one.

# SCRIPT: "The Emu War" (60 s, true story, comic history)

Slug `emu-war`. Voice: edge-tts en-US-AndrewNeural, rate +16 %, 196 timed words, 0.10 to 60.12 s (3.27 words/s). Files: `stickman-engine/films/emu-war/audio/vo.wav`, `words.json`. Film ends at 60.4 s.

## 1. Narration (fact-checked, see section 4)

In 1932, Australia went to war against birds. It did not go well. An estimated twenty thousand emus had invaded the wheat farms of Western Australia. The farmers, war veterans, asked the army for machine guns. The Minister said yes. In went Major Meredith, two soldiers, two machine guns, and ten thousand bullets. Day one: the emus split up and ran out of range. Day three: an ambush at a dam. A thousand emus walked straight at the guns. Fire! About a dozen fell. Then the gun jammed. So they bolted a machine gun to a truck. Emus run at nearly fifty kilometres an hour. The truck could not, and nobody could aim. Six days in, after mocking headlines, the army pulled out. In Parliament, someone asked if the soldiers would get medals. They went back. By December, the Major claimed nine hundred and eighty-six birds, for nine thousand eight hundred and sixty bullets. Ten bullets per bird. His verdict: they can face machine guns with the invulnerability of tanks. Two years later, farmers with a bounty claimed fifty-seven thousand in six months. The emus outran the army. They could not outrun a price on their heads.

Structure (craft/REELS_CRAFT.md): hook image plus an open loop in 3 s ("It did not go well"); an escalation every 4 to 6 s (army, ambush, jam, truck, withdrawal, return, the numbers); a turn at 52.5 s (the bounty); a button that pays off the open loop. No outro.

## 2. Cast

| id | who | defined in |
|---|---|---|
| `meredith` | the Major: khaki, slouch hat, walrus moustache, binoculars | EMU_DESIGN.md |
| `gunner1`, `gunner2` | his two soldiers | EMU_DESIGN.md |
| `farmer` | wheat farmer, WWI veteran (two medals on his chest) | EMU_DESIGN.md |
| `minister` | the Minister of Defence (never named on screen) | EMU_DESIGN.md |
| `mp` | the mocking MP in Parliament (reuse the existing `mp` look) | stickman-demo film |
| `emu1` to `emu3` | hero emus with faces | EMU_DESIGN.md |
| flock | 1 to 400 instanced emus | EMU_DESIGN.md |

## 3. Shot list (37 compositions)

Times: a shot starts 3 frames before its first word (shot 1 at 0). Sets: `outback` (zones: field, fence, farmhouse, dam, road), `outback` light `outback-noon` or `outback-dusk`, `hall`, `office-desk`, `desk-props` (newspaper, tally board, wanted poster). Transitions follow STYLE_SPEC: mostly continuous moves and 8-frame moving dissolves, whips on energy, one hard cut.

| # | First word | Words | Picture | Size, lens | Move | In |
|---|---|---|---|---|---|---|
| 1 | In | In 1932, | Hook: `meredith` behind a Lewis gun on its bipod in the wheat, aiming; right in front of the barrel `emu1` stares into the lens, unbothered | MS low, 35 mm | push in + orbit | open on motion |
| 2 | Australia | ...went to war against birds. | The gun crew small in the field; a horizon line of 150 emus facing them | WS high, 28 mm | crane up and back | continuous |
| 3 | It | It did not go well. | `emu1` CU, narrow eyes, pecks the gun barrel twice | CU, 50 mm | slow push, 3 deg roll | dissolve 8 |
| 4 | An | An estimated twenty thousand emus | 400 emus pouring across golden wheat toward the farmhouse | XWS high, 24 mm | drift forward over the flock | whip 6 |
| 5 | invaded | invaded the wheat farms of Western Australia. | Emus pecking wheat beside the fence; stalks shaking; farmhouse behind | MWS, 35 mm | truck along the fence | continuous |
| 6 | The | The farmers, war veterans, | `farmer` at the fence, medals on his chest, angry brows; emus graze behind him | MS low, 35 mm | push in | dissolve 8 |
| 7 | asked | asked the army for machine guns. | Desk insert: a letter "PLEASE SEND MACHINE GUNS" with a thumbprint | INS high, 85 mm | push to the letter | wipe (fence post passes) |
| 8 | The | The Minister said yes. | Same desk: stamp slams "APPROVED" on "yes" | INS, 85 mm | hold-and-hit | continuous |
| 9 | In | In went Major Meredith, | `meredith` strides into frame, salutes; truck and dust behind | MS low, 28 mm | pull back with him | whip 6 |
| 10 | two | two soldiers, | `gunner1` and `gunner2` leap in either side of him | MWS, 35 mm | pull back | continuous |
| 11 | two | two machine guns, | Two Lewis guns thud down on a crate | INS, 50 mm | snap zoom on landing | dissolve 8 |
| 12 | and | and ten thousand bullets. | Crates stencilled "10,000 ROUNDS" stacked high, `gunner2` straining under one | MWS low, 35 mm | crane up the stack | continuous |
| 13 | Day | Day one: | A board in the ground: "DAY 1" | MS, 50 mm | push | dissolve 8 |
| 14 | the | the emus split up and ran out of range. | The flock scatters into small groups; muzzle flashes; birds far out of range | WS, 28 mm | pull back + rise | continuous |
| 15 | Day | Day three: | Board: "DAY 3", dusk light | MS, 50 mm | push | dissolve 8 |
| 16 | an | an ambush at a dam. | The dam: crew hidden behind the bank, gun barrel poking over | WS low, 28 mm | slow truck | continuous |
| 17 | A | A thousand emus walked straight at the guns. | Long lens: a wall of emus walking at the lens through heat shimmer | WS low, 85 mm | slow push | dissolve 8 |
| 18 | Fire! | Fire! | `meredith` CU, mouth wide, shouting | CU, 50 mm | snap zoom | whip 6 |
| 19 | About | About a dozen fell. | The gun firing, flashes and casings; a few emus tumble at the front | MS, 35 mm | handheld shake | continuous |
| 20 | Then | Then the gun jammed. | The gun stops: one smoke puff; `gunner1` shock-ring eyes; emus keep walking behind | MCU, 50 mm | settle | continuous |
| 21 | So | So they bolted a machine gun to a truck. | Gunners bolting the gun onto the truck tray with a wrench | MS, 35 mm | orbit | dissolve 8 |
| 22 | Emus | Emus run at nearly fifty kilometres an hour. | Tracking alongside running emus at full speed, legs a blur | MS, 35 mm | track (follow the flock) | whip 6 |
| 23 | The | The truck could not, | The truck bouncing behind, falling away | WS, 28 mm | track, losing it | continuous |
| 24 | and | and nobody could aim. | `gunner1` on the tray, gun swinging wildly with every bounce | MCU, 35 mm | handheld shake | continuous |
| 25 | Six | Six days in, after mocking headlines, | Newspaper insert: "THE EMU WAR: ROUND ONE TO THE BIRDS" | INS, 50 mm | push + roll | dissolve 8 |
| 26 | the | the army pulled out. | Dusk: the truck drives away down the red road; a row of emus on the fence watches it go | WS, 28 mm | slow pull back | wipe (newspaper passes) |
| 27 | In | In Parliament, someone asked if the soldiers would get medals. | Hall: `mp` stands, smirking; scroll "MEDALS?" | MS low, 35 mm | push in | dissolve 8 |
| 28 | They | They went back. | The truck roars back into frame, crew grim | MS low, 28 mm | whip into push | whip 6 |
| 29 | By | By December, the Major claimed nine hundred and eighty-six birds, | Tally board counting up to "BIRDS: 986" | INS, 50 mm | slow push | dissolve 8 |
| 30 | for | for nine thousand eight hundred and sixty bullets. | Board counts "BULLETS: 9,860"; brass casings pile up below | MWS, 35 mm | crane down to the pile | continuous |
| 31 | Ten | Ten bullets per bird. | `emu2` CU, one brass casing on its head, smug | CU, 50 mm | push | dissolve 8 |
| 32 | His | His verdict: | `meredith` lowers his binoculars, eyes wide | MCU, 50 mm | push | continuous |
| 33 | they | they can face machine guns with the invulnerability of tanks. | Low angle: `emu1` walks at the lens through muzzle flashes, unbothered, like a tank | MS low, 28 mm | slow pull back | dissolve 8 |
| 34 | Two | Two years later, | Board: "1934" in the wheat | MS, 50 mm | push | dissolve 8 |
| 35 | farmers | farmers with a bounty claimed fifty-seven thousand in six months. | `farmer` at the fence nails a poster "BOUNTY: PAID PER EMU"; a tally of 57,034 | MWS, 35 mm | truck | continuous |
| 36 | The | The emus outran the army. | The emus sprint past the abandoned army truck | WS, 28 mm | track | whip 6 |
| 37 | They | They could not outrun a price on their heads. | `emu3` stops at a fence post: a WANTED poster of an emu with a price. `emu3` shock-ring eyes on "heads." | CU, 50 mm | hard cut on "price", then a slow push | cut |

## 4. Fact check (Sonnet agent, Wikipedia "Emu War" and Scientific American; NAA/AWM not reachable)

- True: 2 Nov to 10 Dec 1932, WA; farmers mostly WWI veterans; Defence Minister Pearce approved; Major Meredith (RAA), two soldiers, two Lewis guns, 10,000 rounds; day 1 the emus split into small groups out of range; 4 Nov dam ambush, about 1,000 emus, gun jammed after about a dozen; gun on a truck, could not keep up or aim; withdrawn 8 Nov after bad press, back 13 Nov; an MP mockingly asked about medals.
- Claimed, not fact, and phrased that way: 986 birds for 9,860 rounds ("the Major claimed").
- Quote used: "They can face machine guns with the invulnerability of tanks." (Meredith).
- 57,034 bounties claimed in six months of 1934.
- "An estimated" twenty thousand; emu speed "nearly fifty" km/h.
- Avoided: the emus "won"; the 2,500 wounded; an invented reply in Parliament; the 1953 "bullet-carrying capacity" line.
- Dramatised props, not claims: headline wording, "DAY 1" and "DAY 3" boards, the WANTED poster.
