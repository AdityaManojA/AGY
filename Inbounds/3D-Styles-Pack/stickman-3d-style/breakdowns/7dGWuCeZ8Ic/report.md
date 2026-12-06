# How this video was made: 7dGWuCeZ8Ic.mp4

**In one line**: A 55 s explainer-joke told as a code-rendered style: 3D painted sets with 2D ink stickmen, one or two word captions, a camera that never stops; the hook is a tunnel that leads into a bank vault and th
**How it was made**: Mixed production: 3D render 100%

- 0:55 · vertical 9:16 · 12 shots, 4.6s each on average
- Confidence 74%, based on: tool measurements + AI assistant reviewed 12 shots
- ⚠️ 2 points are uncertain, see “Open questions”

![storyboard](storyboard.jpg)

# Part one · Breakdown: how this video is built

## What makes it work

- **The hook**: 0.0-2.5 s: mid-action shovel strike in the cell with the first caption word on frame 0, then a leap toward the lens and a moving dissolve at 2.5 s.
- 0.0-2.5 s: first word and first action on frame 0, face changes ~3 times per second.
- Every 0.3-5 s a moving dissolve (0.27 s) carries the camera into a new set; only one hard cut (32.47 s).
- Captions at 70% height, 1-2 words per card, hard-cut in, never colored, 161 cards in 55 s (about 2.9 cards/s).
- Final 8 s resolves with the skeptic question answered by a visual gag (lunch boxes through an X-ray), then a grin held to the end.

## Production pipeline at a glance

| Stage | What this video uses | Remake approach |
|---|---|---|
| **Base picture** | 3D render 12 shots (100%); includes real material in 1 shot (11%) | AI in 8 generations |
| **Packaging** | 45 subtitle lines (bottom, up to 1 rows): white text, black outline, line height 4.4%; entrance: hard in×35, fade in×4, slide in×1; text label ×151 (25 of them follow an object): "back", "But", "he just", "it", "mattress.", "Blue Wate" …; counter ×5: "2 3", "1 3", "2 4", "11/19/2026", "11/19/2026 02:"; SFX hits on: text label in ×7, subtitle in ×4 | export `packaging/subtitles.srt` for timeline alignment |
| **Sound** | voice, 10 distinct effects (12 hits) | effects: add from a library at the listed times |

## Content and structure

**Narrative line**

Keep this line in a remake: same order, same job at each step, with the point refilled from your own cases, numbers and material, so it is more than a change of subject.

| Time | Shots | Job | What it says |
|---|---|---|---|
| 0.0–2.5s | #1 | grab attention | Open mid-action on the impossible act (tunnelling out of a cell) with the first word on frame 0. |
| 2.5–7.6s | #2, #3 | set the scene | Show the scale of the tunnel as a diagram, not as a gag. → Reveal the tunnel exits inside the bank vault. |
| 7.6–11.1s | #4 | turn | Pose the skeptic question: why rob a vault you cannot leave. |
| 11.1–30.6s | #5–#7 | add information | Show that the only way out of the vault is the tunnel back. → Establish the new problem: stolen cash cannot be used inside. → Show the loop: rob, crawl back, hide it, repeat. |
| 30.6–32.5s | #8 | set the mood | Raise tension: the surprise search begins. |
| 32.5–43.7s | #9 | show evidence | Prove the cash stays hidden because the guard skips the bunk. |
| 43.7–47.4s | #10 | turn | Reveal the guards slip the prisoner a shovel and skip the bunk. |
| 47.4–55.3s | #11, #12 | deliver the conclusion | Resolve: the guards have been using him to dig for them. → Close the loop: cash leaves through the guards' lunch boxes and the hero walks free. |

**Script** (local speech recognition, unchecked; trust on-screen subtitles for names and homophones)

| Time | Who | Line | Delivery |
|---|---|---|---|
| 0.1–7.2s | narration | He dug a tunnel under his prison cell yet it didn't lead out to freedom it came up right inside the vault of the bank across the street, | measured: rate fast (3.9 words/s), wide pitch movement |
| 7.2–12.7s | narration | but why even if he robs it, he still locked in the vault with a tunnel that only leads back to his cell, | measured: rate fast (4.2 words/s), wide pitch movement |
| 12.7–21.6s | narration | he can't spend a dime in prison and the first time the guard search his cell they'll find every bill still he grabs all the cash he can carry and crawls all the way back. | measured: rate fast (3.9 words/s), wide pitch movement |
| 21.7–26.4s | narration | Where his cellmate just stares at him, congrats, you're the first guy to ever break back in, | measured: rate fast (3.7 words/s), wide pitch movement |
| 26.4–33.8s | narration | but he just tucks it under his mattress and the next night he goes back for more then one morning the guard stormed the block for a surprise search, | measured: rate fast (3.9 words/s), wide pitch movement |
| 33.8–34.7s | narration | ripping it apart. | measured: rate fast (3.5 words/s), wide pitch movement, higher than this speaker's other lines |
| 35.3–41.5s | narration | Bunk until they finally get to his they flip the mattress and there's nothing under it says the guard and moves on you see, | measured: rate fast (3.8 words/s), wide pitch movement, lower than this speaker's other lines |
| 41.5–47.2s | narration | some prison guards figured out that if they slipped a prisoner a shovel and skipped his bunk at every headcount, | measured: rate fast (3.5 words/s), wide pitch movement |
| 47.2–48.9s | narration | he'd do all the digging for them. | measured: rate fast (4.2 words/s), wide pitch movement |
| 49.0–53.1s | narration | So every morning, his cash rides out the front gate in their lunch boxes, half for them, | measured: rate fast (4.1 words/s), wide pitch movement, lower than this speaker's other lines |
| 53.1–55.3s | narration | and half for him to collect the day he gets out. | measured: rate fast (4.9 words/s), wide pitch movement |

## Shot list

| # | Frame | Time | What it says | Picture | Camera |
|---|---|---|---|---|---|
| 1 | ![#1](shots/shot_001_first.jpg) | 0:00.0 · 2.5s | grab attention: Open mid-action on the impossible act (tunne… | Prison cell, MWS to CU on the hero (brown topknot, headlamp,… | smooth move |
| 2 | ![#2](shots/shot_002_first.jpg) | 0:02.5 · 1.6s | set the scene: Show the scale of the tunnel as a diagram, no… | Underground cross-section XWS: row-house street and church a… | smooth move |
| 3 | ![#3](shots/shot_003_first.jpg) | 0:04.1 · 3.5s | set the scene: Reveal the tunnel exits inside the bank vault… | Bank vault: hero pops out of a gold manhole cover under the … | smooth move |
| 4 | ![#4](shots/shot_004_first.jpg) | 0:07.6 · 3.5s | turn: Pose the skeptic question: why rob a vault you cannot … | Inside the vault: hero (headlamp) grabs a cash stack and a s… | smooth move |
| 5 | ![#5](shots/shot_005_first.jpg) | 0:11.1 · 1.3s | add information: Show that the only way out of the vault is … | Aerial XWS of the street cutaway with the pipe-like tunnel l… | smooth move |
| 6 | ![#6](shots/shot_006_first.jpg) | 0:12.5 · 5.5s | add information: Establish the new problem: stolen cash cann… | Prison commons: three inmates play cards at a round steel ta… | smooth move |
| 7 | ![#7](shots/shot_007_first.jpg) | 0:18.0 · 12.6s | add information: Show the loop: rob, crawl back, hide it, re… | Hero grabs cash in the vault and dives back down the hatch; … | smooth move |
| 8 | ![#8](shots/shot_008_first.jpg) | 0:30.6 · 1.9s | set the mood: Raise tension: the surprise search begins. | Brick wall with a steel double door; the door swings open, g… | smooth move |
| 9 | ![#9](shots/shot_009_first.jpg) | 0:32.5 · 11.2s | show evidence: Prove the cash stays hidden because the guard… | Cell block search seen through teal bars: a purple guard tea… | smooth move |
| 10 | ![#10](shots/shot_010_first.jpg) | 0:43.7 · 3.7s | turn: Reveal the guards slip the prisoner a shovel and skip … | Floor-level shot of a shovel with a red ribbon on a table-li… | smooth move |
| 11 | ![#11](shots/shot_011_first.jpg) | 0:47.4 · 1.9s | deliver the conclusion: Resolve: the guards have been using … | Cross-section diorama again: guards and an inmate stroll on … | smooth move |
| 12 | ![#12](shots/shot_012_first.jpg) | 0:49.2 · 6.1s | deliver the conclusion: Close the loop: cash leaves through … | Staff security checkpoint: Lane 2 X-ray scanner with CURRENC… | smooth move |

## Cast, scenes and props

- **Visual style**: Rendering medium: 3D CG painted sets without ink outlines on the set; characters are 2D ink-outlined stickmen (white heads, bean bodies, stick limbs). Texture: brushed gradient on bodies, painted PBR 

| Id | Name | Kind | Look | Role | Voice | Shots |
|---|---|---|---|---|---|---|
| A | Hero prisoner | cartoon character | white round head with brown topknot hair and a white headband/headlamp, orange bean jumpsuit with button row, thin brown stick legs, dark ink outline | protagonist | narration only | #1–#4, #6, #7, #9–#12 |
| B | Cellmate | cartoon character | white head with black hair, white-and-orange torso, holds a noodle cup | skeptic | narration quotes his line | #7 |
| C | Guards | cartoon character | grey uniform and cap, sunglasses and mustache, plaid lunch box; purple and clipboard variants | antagonists turned beneficiaries | none | #6, #8–#12 |
| D | Inmates | cartoon character | three inmates with glasses, sunglasses and a beanie | background | none | #6 |

- Character consistency: Hero prisoner, Guards appear across multiple shots; lock an anchor image first and feed it as reference in later shots

**Scenes**

| Scene | Where | When | Set / light | Shots |
|---|---|---|---|---|
| S1 | prison cell | day and night | blue-teal walls, maroon floor, light shaft | #1, #6, #7, #9, #10 |
| S2 | bank vault | interior | gold vault door, navy walls, gold sunburst floor | #3, #4, #7 |
| S3 | cutaway street and strata | day | tan earth bands, row houses, church | #2, #5, #11 |
| S4 | security checkpoint and sidewalk | day | navy wall, X-ray lane; sunny sidewalk with long shadows | #12 |

**Props / products / logos**

- shovel (shots #1, #10): green blade, 'D.O.C. GROUNDS', red ribbon
- cash stacks and sacks (shots #4, #7): green cart, burlap sacks
- lunch boxes (shots #9, #12): plaid, pink, blue; payoff prop
- CCTV monitor (shots #9): CAM 24 CELL BLOCK C

## Packaging layer (subtitles / styled text / stickers / sound-effect hits)

- 45 subtitle lines (bottom, up to 1 rows): white text, black outline, line height 4.4%; entrance: hard in×35, fade in×4, slide in×1
- text label ×151 (25 of them follow an object): "back", "But", "he just", "it", "mattress.", "Blue Wate" …
- counter ×5: "2 3", "1 3", "2 4", "11/19/2026", "11/19/2026 02:"
- SFX hits on: text label in ×7, subtitle in ×4

<details class="ref"><summary>text timeline (120 rows)</summary>

| Time | Kind | Text | Style | In / out | SFX |
|---|---|---|---|---|---|
| 0.00–0.30s | subtitle | duga | white text, black outline, line height 5.4% (about 103px) | fade out | — |
| 0.40–0.70s | subtitle | tunne | white text, black outline, line height 4.0% (about 76px) | hard in / fade out | — |
| 0.90–1.10s | subtitle | his | white text, black outline, line height 4.8% (about 92px) | hard in / hard out | — |
| 1.40–1.70s | subtitle | cell, | white text, black outline, line height 4.7% (about 90px) | hard in / hard out | — |
| 2.00–2.10s | subtitle | yet | white text, black outline, orange box, line height 5.8% (about 111px) | hard in / hard out | ding |
| 2.50–2.80s | subtitle | it didn't | white text, black outline, line height 4.5% (about 85px) | hard in | — |
| 3.00–3.30s | subtitle | outto | white text, black outline, orange box, line height 4.5% (about 85px) | hard in | — |
| 3.40–3.80s | subtitle | freedom. | white text, black outline, line height 4.1% (about 78px) | hard in / hard out | — |
| 4.00–4.20s | subtitle | cameup | white text, black outline, line height 4.7% (about 90px) | hard in / hard out | — |
| 4.50–4.60s | subtitle | right | white text, black outline, line height 5.2% (about 100px) | hard in / hard out | — |
| 5.00–5.10s | subtitle | vault | white text, black outline, line height 4.0% (about 76px) | hard in / hard out | — |
| 5.50–5.60s | subtitle | ofthe | white text, black outline, line height 4.2% (about 81px) | hard in / hard out | — |
| 6.00–6.10s | subtitle | across | white text, black outline, line height 3.1% (about 60px) | hard in / hard out | — |
| 6.50–6.60s | subtitle | thestreet. | white text, black outline, line height 3.9% (about 75px) | hard in / hard out | — |
| 7.00–7.30s | subtitle | But | white text, black outline, line height 4.3% (about 83px) | hard in / hard out | — |
| 7.30–7.70s | subtitle | Why? | white text, black outline, orange box, keywords highlighted in yellow, line height 6.6% (about 126px) | hard in / hard out | — |
| 7.90–8.10s | subtitle | Even if | white text, black outline, line height 4.8% (about 93px) | fade in / hard out | — |
| 8.40–8.60s | subtitle | he robs | white text, black outline, brown box, line height 4.1% (about 79px) | hard in / hard out | — |
| 9.00–9.10s | subtitle | still | white text, black outline, line height 4.9% (about 94px) | hard in / hard out | — |
| 9.50–9.60s | subtitle | locked | white text, black outline, line height 4.4% (about 84px) | hard in / hard out | — |
| 10.00–10.10s | subtitle | thevault | white text, black outline, line height 4.4% (about 84px) | hard in / hard out | — |
| 10.50–10.80s | subtitle | tunnel | white text, black outline, line height 3.9% (about 75px) | hard in | — |
| 10.70–11.20s | subtitle | only | white text, black outline, line height 5.9% (about 114px) | hard out | — |
| 11.90–13.10s | subtitle | He can't spend | white text, black outline, line height 4.8% (about 93px) | fade in / fade out | — |
| 13.40–13.70s | subtitle | a dime | white text, black outline, black box, line height 3.5% (about 68px) | fade out | — |
| 14.00–14.20s | subtitle | prison. | white text, black outline, line height 4.0% (about 76px) | hard in / hard out | pop |
| 14.50–14.60s | subtitle | first time | white text, black outline, black box, line height 4.1% (about 79px) | hard in / hard out | — |
| 15.20–15.80s | subtitle | search | white text, black outline, line height 3.9% (about 75px) | hard out | — |
| 15.90–16.30s | subtitle | cell, | white text, black outline, line height 5.1% (about 98px) | hard in / hard out | — |
| 16.50–16.80s | subtitle | find | white text, black outline, line height 4.6% (about 89px) | hard in / hard out | — |
| 17.00–17.70s | subtitle | bill. | white text, black outline, line height 4.9% (about 93px) | slide in / hard out | — |
| 17.70–18.20s | subtitle | he | white text, black outline, line height 5.2% (about 99px) | hard in / hard out | — |
| 18.50–19.40s | subtitle | all thecash | white text, black outline, line height 4.0% (about 77px) | fade in | — |
| 19.40–19.70s | subtitle | carry | white text, black outline, orange box, line height 4.3% (about 83px) | hard in | — |
| 20.00–20.20s | subtitle | crawls | white text, black outline, line height 4.5% (about 85px) | hard in / hard out | — |
| 20.20–20.60s | subtitle | all | white text, black outline, line height 4.6% (about 89px) | hard out | — |
| 20.90–21.20s | subtitle | back | white text, black outline, line height 4.5% (about 87px) | hard in / hard out | ding |
| 21.50–21.60s | subtitle | where | white text, black outline, line height 4.1% (about 78px) | hard in / hard out | — |
| 22.00–22.10s | subtitle | cellmate | white text, black outline, line height 3.3% (about 63px) | hard in / hard out | — |
| 22.40–22.60s | subtitle | stares | white text, black outline, line height 3.6% (about 69px) | hard in / hard out | — |
| 23.00–23.30s | subtitle | at him. | white text, black outline, line height 3.9% (about 75px) | hard in | — |
| 23.30–23.70s | subtitle | Congrats. | white text, black outline, line height 4.4% (about 84px) | fade in / hard out | pop |
| 24.00–24.10s | subtitle | the | white text, black outline, line height 4.5% (about 87px) | hard in / hard out | — |
| 24.30–24.80s | subtitle | first guy | white text, black outline, grey box, line height 5.2% (about 100px) | hard in / hard out | — |
| 24.80–25.30s | subtitle | toever | white text, black outline, line height 4.1% (about 79px) | hard in / hard out | — |
| 25.30–25.80s | text label | back | white text, black outline, line height 4.1% (about 78px) | hard in / hard out | — |
| 26.00–26.20s | text label | But | white text, black outline, line height 4.3% (about 83px) | hard in / hard out | — |
| 26.50–26.90s | text label | he just | white text, black outline, line height 4.5% (about 85px) | hard in | — |
| 26.90–27.20s | text label | it | white text, black outline, line height 4.4% (about 84px) | hard in / hard out | — |
| 27.50–27.60s | text label | mattress. | white text, black outline, line height 3.8% (about 74px) | hard in / hard out | — |
| 27.60–28.20s | text label | And the | white text, black outline, bold, line height 3.7% (about 70px) | hard out | — |
| 28.00–28.10s | text label | Blue Wate | blue text, line height 1.6% (about 30px) | hard in / hard out | — |
| 28.50–28.60s | text label | Blue Water | blue text, line height 2.3% (about 45px) | hard in / hard out | — |
| 28.50–28.60s | text label | next night | white text, black outline, line height 4.4% (about 84px) | hard in / hard out | — |
| 29.00–29.30s | text label | he goes | white text, black outline, line height 4.5% (about 85px) | hard in / hard out | — |
| 29.50–29.60s | text label | for | white text, black outline, line height 4.9% (about 94px) | hard in / hard out | — |
| 29.90–30.10s | text label | Then | white text, black outline, line height 4.5% (about 85px) | slide in / hard out | — |
| 30.20–30.60s | text label | one | white text, black outline, line height 3.6% (about 69px) | hard out | — |
| 30.90–31.20s | text label | the | white text, black outline, line height 4.4% (about 84px) | hard in / hard out | — |
| 31.30–31.70s | text label | storm | white text, black outline, line height 4.3% (about 83px) | hard in | — |
| 32.00–32.10s | text label | 00 | grey text, white box, line height 3.2% (about 61px) | hard in / hard out | — |
| 32.00–32.10s | text label | theblock | white text, black outline, white box, line height 4.5% (about 85px) | hard in / hard out | — |
| 32.50–33.10s | text label | surprise | white text, black outline, line height 4.4% (about 84px) | hard in / hard out | — |
| 33.00–33.10s | counter | 2 3 | grey text, line height 5.8% (about 111px) | hard in / hard out | — |
| 33.30–33.90s | text label | ripping | white text, black outline, line height 5.2% (about 100px) | hard out | — |
| 33.50–33.70s | counter | 1 3 | grey text, black outline, line height 6.3% (about 122px) | hard in / fade out | — |
| 33.90–34.10s | text label | apart, | white text, black outline, line height 6.1% (about 117px) | fade in / hard out | — |
| 34.50–35.20s | text label | bunk | white text, black outline, line height 4.7% (about 91px) | fade in / fade out | — |
| 35.50–35.60s | text label | they | white text, black outline, line height 5.2% (about 99px) | hard in / hard out | — |
| 35.90–36.20s | text label | finally | white text, black outline, line height 4.8% (about 92px) | hard in / hard out | — |
| 36.50–36.60s | text label | his. | white text, black outline, line height 4.8% (about 93px) | hard in / hard out | — |
| 36.50–36.60s | counter | 2 4 | grey text, black outline, line height 8.1% (about 155px) | hard in / hard out | — |
| 37.00–37.60s | text label | the mattress | white text, black outline, line height 4.4% (about 85px) | type-on | ding |
| 37.60–38.10s | text label | and | white text, black outline, line height 3.4% (about 66px) | hard out | — |
| 38.50–39.10s | text label | NOVEMBER | orange text, line height 1.8% (about 35px) | fade in / shrink out | — |
| 38.50–39.30s | text label | iii | grey text, line height 1.8% (about 35px) | fade in / shrink out | — |
| 38.50–38.60s | text label | nothing | white text, black outline, line height 4.7% (about 90px) | hard in / hard out | — |
| 38.90–39.40s | text label | iii | blue text, yellow box, line height 1.2% (about 22px) | hard in / hard out | — |
| 39.50–39.60s | text label | ii | blue text, yellow box, line height 1.3% (about 26px) | hard in / hard out | — |
| 39.50–39.60s | text label | Clean | white text, black outline, line height 4.2% (about 81px) | hard in / hard out | — |
| 40.00–40.10s | text label | iii | blue text, yellow outline, line height 1.8% (about 35px) | hard in / hard out | — |
| 40.00–40.30s | text label | the | white text, black outline, grey box, line height 4.5% (about 85px) | hard in / hard out | — |
| 40.20–40.60s | text label | and moves | white text, black outline, bold, line height 3.0% (about 59px) | hard out | — |
| 41.00–41.10s | text label | 6 | white text, black outline, bold, line height 1.0% (about 20px) | hard in / hard out | pop |
| 41.50–42.10s | counter | 11/19/2026 | white text, white outline, line height 1.7% (about 33px) | hard in | — |
| 41.50–41.60s | text label | see, | white text, black outline, line height 4.5% (about 85px) | hard in / hard out | — |
| 41.90–42.20s | text label | prison | white text, black outline, line height 4.0% (about 76px) | hard in / hard out | click |
| 42.00–42.60s | text label · follows an object | CAM19 | white text, black outline, line height 1.3% (about 25px) | fade in | — |
| 42.00–42.10s | text label | GATRCOR | white text, black outline, line height 0.8% (about 15px) | hard in / hard out | — |
| 42.00–42.60s | text label · follows an object | REC | white text, blue outline, line height 2.3% (about 44px) | hard in / fade out | — |
| 42.00–42.60s | text label | CAM24 | white text, grey outline, line height 2.5% (about 47px) | hard in | — |
| 42.00–42.60s | text label · follows an object | 11/19/2825 | white text, grey outline, line height 1.5% (about 28px) | fade in / hard out | — |
| 42.00–42.60s | text label · follows an object | CAM03 | white text, black outline, line height 1.4% (about 28px) | fade in / hard out | — |
| 42.00–43.10s | counter | 11/19/2026 02:47:15.20 | grey text, line height 2.1% (about 41px) | fade out (bounces / changes colour midway) | — |
| 42.50–42.60s | text label | DAYROOR | white text, black outline, line height 0.9% (about 17px) | hard in / hard out | — |
| 42.50–43.10s | text label | CELL BLOCK C-CELL | white text, line height 2.1% (about 40px) | fade out | — |
| 43.00–43.10s | text label | CAM | white text, black outline, line height 1.2% (about 22px) | hard in / hard out | — |
| 43.00–43.10s | text label | BAYROO | grey text, keywords highlighted in black, line height 1.1% (about 21px) | hard in / hard out | — |
| 43.00–43.10s | text label | REC | white text, line height 2.6% (about 50px) | hard in / hard out | — |
| 43.00–43.60s | text label | CAM 24 | white text, grey outline, line height 2.7% (about 51px) | fade in | — |
| 43.00–43.10s | text label | 11/19/2 | black text, keywords highlighted in white, line height 1.4% (about 27px) | hard in / hard out | — |
| 43.00–43.10s | text label | CAM | grey text, keywords highlighted in white, line height 1.2% (about 22px) | hard in / hard out | — |
| 43.00–43.20s | text label | ont | white text, black outline, line height 4.2% (about 81px) | hard in / hard out | — |
| 43.40–43.60s | text label | slipped | white text, black outline, line height 4.9% (about 94px) | hard in / hard out | — |
| 43.50–43.60s | text label | REC | grey text, grey outline, line height 2.6% (about 50px) | hard in / hard out | — |
| 43.50–43.60s | text label | CELL BLOCK C-CELL 24 | blue text, line height 2.2% (about 42px) | hard in / hard out | — |
| 43.50–43.60s | text label | 11/19/2026 | pink text, bold, line height 2.0% (about 39px) | hard in / hard out | — |
| 43.80–44.10s | text label | a'prisoner | white text, black outline, line height 4.7% (about 90px) | hard in / hard out | ding |
| 44.50–44.60s | text label | a shovel | white text, black outline, line height 4.1% (about 78px) | hard in / hard out | — |
| 44.50–44.60s | text label | D.O.C. | orange text, brown outline, line height 3.8% (about 72px) | hard in / hard out | — |
| 44.50–44.60s | text label | GROUNDS | orange text, brown outline, line height 4.2% (about 81px) | hard in / hard out | — |
| 44.60–45.10s | text label | and | white text, black outline, line height 4.1% (about 78px) | hard out | — |
| 45.30–45.70s | text label | his | white text, black outline, line height 4.6% (about 89px) | hard in / hard out | — |
| 46.00–46.80s | text label | everyhead | white text, black outline, line height 4.7% (about 89px) | hard out | — |
| 46.80–47.10s | text label | he'd do | white text, black outline, line height 4.0% (about 76px) | hard in / hard out | — |
| 47.30–47.70s | text label | allthe | white text, black outline, line height 4.6% (about 89px) | hard in / hard out | ding |
| 47.90–48.30s | text label | digging | white text, black outline, line height 5.1% (about 98px) | fade in | — |
| 48.30–48.90s | text label | forthem. | white text, black outline, line height 4.7% (about 90px) | hard in | — |
| 49.00–49.60s | text label · follows an object | STAFF SCREENING | white text, blue outline, line height 2.1% (about 41px) | fade in / hard out | — |
| 49.00–49.80s | text label | everymorning, | white text, black outline, grey box, line height 4.1% (about 78px) | hard out | — |

</details>

- Remake: import `packaging/subtitles.srt` into your editor and replace the words; styled version in `packaging/overlays.ass`

## Sound

**Voice**

- Source: to confirm
- Remake: capsule-cinema DoubaoTTSTool / UniversalTTSTool (or a MiniMax cloned voice); use duration-controlled TTS when it must fit the original time window; follow each line's delivery in the script, add tone tags only on the lines where the emotion turns, and write lines the way they are spoken (pauses, fillers), not as written copy

**Sound effects** (12 hits, 10 distinct sounds)

| Sound | Listen | Type | Times used | At | On screen |
|---|---|---|---|---|---|
| F1 | [listen](sfx/sfx_01.wav) | ding | 1 | 2.1s | subtitle "yet" appears |
| F2 | [listen](sfx/sfx_02.wav) | pop | 1 | 13.9s | subtitle "prison." appears |
| F3 | [listen](sfx/sfx_03.wav) | ding | 2 | 20.9s, 47.4s | subtitle "back" appears; text label "allthe" appears |
| F4 | [listen](sfx/sfx_04.wav) | pop | 1 | 23.2s | subtitle "Congrats." appears |
| F5 | [listen](sfx/sfx_05.wav) | click | 2 | 27.2s, 49.8s | text label "86:22:47" appears |
| F6 | [listen](sfx/sfx_06.wav) | ding | 1 | 37.0s | text label "the mattress" appears |
| F7 | [listen](sfx/sfx_07.wav) | pop | 1 | 40.9s | text label "6" appears |
| F8 | [listen](sfx/sfx_08.wav) | click | 1 | 41.7s | text label "prison" appears |
| F9 | [listen](sfx/sfx_09.wav) | ding | 1 | 43.9s | text label "a'prisoner" appears |
| F10 | [listen](sfx/sfx_10.wav) | pop | 1 | 53.9s | text label "collect" appears |

- Remake: play each sound, find a similar one in your editor's library and place it at the times under “At”

**Listen to the tracks**

- voice: [stems/vocals.wav](stems/vocals.wav)

<details class="ref"><summary>Sound measurements and evidence</summary>

![audio](audio.png)

- Loudness -17.2 dBFS, peak -2.3 dBFS
- each clip carries its own sound (background jumps 8.1dB at cuts vs 4.5dB within shots)
- Voice on 73% of the duration, pitch about 193.4Hz
- Voice source: to confirm (TTS voice-over 43%, human recording 43%, native dialogue from the AI video model 14%)

</details>

## Open questions

- No AI listened to the soundtrack (the review covered the picture only): real voice versus TTS is inferred from the waveform; the effects were found on the separated effects track and their types are estimated from the sound. Play the stems and each effect under “Sound” to check
- voice source to confirm: most likely TTS voice-over (43%); how to check is under “Sound”

# Part two · Remake plan

Planned for **MiniMax H3 / H3 Max**: ≤15 s per call, several shots per call, takes reference video (3 clips, ≤15 s in all), ≤9 reference images, first / last frame, native sound. Name another model and the split, lengths and prompts are redone for it.

## Remake it yourself: do it in this order

Copy the method and the rhythm, not the pictures: keep what each part does and fill it with your own content and material.

This is a 3D / animation. Do the steps in this order; the detail for each is in the matching subsection below.

1. **Write the content**: write yours in the same 8 steps as the original (narrative line under “Content and structure”)
2. **Collect material**: the real material in the picture (UI screenshot) needs the original files, listed under “What to prepare”; one reference image per recurring character to lock appearance across shots: Hero prisoner, Guards
3. **Generate**: 8 calls (55 s), several shots each. Each shot gets one source frame for composition (subtitles erased, in `remake/refs/`), the swapped-in people, animals and products get reference images, and the prompt lists the shots in order
4. **Adapt the prompts to your model**: each unit's draft is already laid out in MiniMax H3 / H3 Max's shot, tag and audio format; refine it against the model's prompt guide before generating, or have the agent rewrite it against the guide
5. **Voice**: where the original voice comes from is to confirm; record it yourself or use TTS; 11 lines with their pace in the script table under “Sound”; delivery per “Acting and emotion”
6. **Edit**: follow the order and lengths in the shot list; the original has 12 shots at 4.6s each; 8 transitions under “Edit”
7. **Subtitles and styled text**: import `packaging/subtitles.srt` and replace the words; timing and style under “Packaging layer”
8. **Sound effects**: 12; place similar ones from a library at the times under “Sound”
9. **Put it together and compare**: hand the shots you made to the agent; it places them on the original timeline, keeps the original where yours are missing, and renders a side-by-side comparison with the original

### What to prepare

- Real files shown in the picture (screenshots, photos, recordings; get the originals):
  - **UI screenshot** (part of the frame x0% y29% w100% h71%): shots #12, 6.1s in all

### AI generation

**8 generations, 55 s in total**

> ⚠️ G1, G2, G3, G4, G5, G6, G7, G8: the prompts are the tool's drafts, already in MiniMax H3 / H3 Max's layout. Check them against the model's conventions and good prompts for similar shots, then put the finals into `remake/prompts.json` and have the agent check the format.

- **How it is generated**: multi-shot from key frames

| Part | Shots | Time | Length | Prepare |
|---|---|---|---|---|
| G1 | #1, #2 | 0.0–4.1s | generate 5s, trim to 4.1s | reference images |
| G2 | #3, #4 | 4.1–11.1s | generate 8s, trim to 7.0s | reference images |
| G3 | #5, #6 | 11.1–18.0s | 6.9s | reference images |
| G4 | #7 | 18.0–30.6s | 12.6s | reference images |
| G5 | #8 | 30.6–32.5s | generate 4s, trim to 1.9s | reference images |
| G6 | #9 | 32.5–43.7s | generate 12s, trim to 11.2s | reference images |
| G7 | #10, #11 | 43.7–49.2s | 5.6s | reference images |
| G8 | #12 | 49.2–55.3s | generate 7s, trim to 6.1s | reference images |

<details class="ref"><summary>Why it is split this way</summary>

- Grouping: consecutive shots share a call where they fit, ≤10s per call, ≤4 shots; a long stretch is cut at a scene change first
- Inputs: the model also takes reference video, but key frames are used here: one key frame per shot fixes composition and look, swapped-in things get their own images
- Audio: the model can generate action sound effects and ambience along with the picture; the generated stretches have spoken lines: write them into the prompt in the model's format so the model speaks them with the picture, or record them separately and lip-sync afterwards; voice in the live-action stretches is recorded as before
- Packaging: the subtitle, text label, counter on the generated shots is post-production packaging: keep it out of the prompts (erased from source references) and lay it back on from the packaging timeline after generation

</details>

<details><summary>Frames to make first (12)</summary>

When swapping people or products, or switching to shot-by-shot image-to-video, prepare each shot's first frame as below:

| Shot | Role | How | Reference images | Save as |
|---|---|---|---|---|
| #1 | first frame | text-to-image (also serves as character anchor image) | `shots/shot_001_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot001.png` |
| #2 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_002_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot002.png` |
| #3 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_003_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot003.png` |
| #4 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_004_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot004.png` |
| #5 | first frame | text-to-image (or low-denoise I2I from source frame) | `shots/shot_005_first.jpg` (source first frame: composition and style reference) | `remake/redrawn/shot005.png` |
| #6 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_006_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot006.png` |
| #7 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_007_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot007.png` |
| #8 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #6 (locks Guards look and outfit); `shots/shot_008_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot008.png` |
| #9 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_009_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot009.png` |
| #10 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_010_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot010.png` |
| #11 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_011_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot011.png` |
| #12 | first frame | image-to-image / reference edit (lock character look) | anchor frame from shot #1 (locks Hero prisoner look and outfit); `shots/shot_012_first.jpg` (source first frame: shot framing and pose reference) | `remake/redrawn/shot012.png` |

- **#1 first frame (text-to-image (also serves as character anchor image))**
  - Image prompt: Vertical 9:16. medium shot, subject centred in frame, camera push-in. Camera pushes in and drifts right as the hero strikes the floor, a hole bursts open with debris, the hero springs up and swells toward the lens, then the shot dissolves out
- **#2 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. extra wide, level, slightly high, centered diagram, vertical shaft at right third, vertical format, camera push-in. Static diorama with a faint push-in; the tiny hero scurries along the tunnel
- **#3 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium to extra wide, low angle then high angle, vault wheel centered, hero bottom center, vertical format, camera pull-out. Camera rises and pulls back from the vault door while the hero lifts the lid, continuing up and out through the building to an aerial town cutaway
- **#4 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium wide, low angle, hero lower center, vault door fills upper two thirds, camera push-in. Camera slowly pulls back and lowers, the hero shrinks in frame while the vault door stays dominant
- **#5 first frame (text-to-image (or low-denoise I2I from source frame))**
  - Image prompt: Vertical 9:16. extra wide, high angle, street in perspective, strata bottom third, camera push-in. Slow pull back and pan across the street cutaway
- **#6 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. wide to medium close-up, level then low angle, table centered; hero left, guards in depth right, camera push-in. Camera slowly cranes up and tilts from the table, then dissolves into a low-angle push on the sweating hero in the corridor
- **#7 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. wide to medium close-up, low angle, subject upper-left to center, light shaft right, camera push-in. Camera pushes in on the cellmate with a slow roll, then dissolves to a seated hero; later a glowing floor hole with the camera dropping toward it
- **#8 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #6's anchor image: Vertical 9:16. medium close-up, subject centred in frame, camera push-in. Static front shot, then the doors open and the camera pushes in
- **#9 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. wide to medium close-up, level to slightly low, bars frame the subject; guard center, camera push-in. Camera dollies forward through the bars, tilts down as a mattress is thrown, then pushes into the guard's face; ends with a bars-wipe to the corridor
- **#10 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject centred in frame, camera pull-out. Camera starts low on the shovel and tilts up to the hero, then dissolves to a slow lateral push following the guard
- **#11 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. extra wide, level, street strip top, strata middle, tube bottom, camera pan / track. Near-static diorama, tiny hero crawls forward
- **#12 first frame (image-to-image / reference edit (lock character look))**
  - Image prompt: Keep the exact facial features and outfit from shot #1's anchor image: Vertical 9:16. medium close-up, subject centred in frame, camera push-in. Camera trucks right along a conveyor past an X-ray machine, dissolves to a sunny sidewalk with a slow drift, hero enters and raises arms

</details>

<details><summary>G1 · shots #1, #2 · 4.1s</summary>

- reference images: source frames of shots #1, #2 (subtitles erased)
- Acting #1 (key): determined (medium) · teeth gritted, then wide round eyes, then eyes closed with a smirk, then half-lidded smirk (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Camera pushes in and drifts right as the hero strikes the floor, a hole bursts open with debris, the hero springs up and swells toward the lens, then the shot dissolves out.Acting (moderate, not exaggerated): gritted teeth, shovel overhead; at 0.8s eyes wide and mouth open; from 1.1s a smirk; at 2.0s eyes closed with an enlarged head floating toward camera (composition: <Picture 1>)
[Shot 2] At 00:02.500, the camera cuts to: Static diorama with a faint push-in; the tiny hero scurries along the tunnel. (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G2 · shots #3, #4 · 7.0s</summary>

- reference images: source frames of shots #3, #4 (subtitles erased)
- Acting #3: delighted (medium) · eyes closed, then wide eyes and big open grin (expression in the first frame, see “Acting and emotion”)
- Acting #4: gleeful (medium) · wide eyes and big open mouth, then eyes covered by headband, then neutral dot eyes (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Camera rises and pulls back from the vault door while the hero lifts the lid, continuing up and out through the building to an aerial town cutaway.Acting (moderate, not exaggerated): eyes closed then wide, grin opens as he lifts the lid overhead (composition: <Picture 1>)
[Shot 2] At 00:03.500, the camera cuts to: Camera slowly pulls back and lowers, the hero shrinks in frame while the vault door stays dominant.Acting (moderate, not exaggerated): grinning with cash, eyes bugged at 0.8s, then calm and small beside the sack (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G3 · shots #5, #6 · 6.9s</summary>

- reference images: source frames of shots #5, #6 (subtitles erased)
- Acting #6: nervous (medium) · teeth gritted behind sunglasses, sweat drop, wide grin turning to strained smile (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Slow pull back and pan across the street cutaway. (composition: <Picture 1>)
[Shot 2] At 00:01.333, the camera cuts to: Camera slowly cranes up and tilts from the table, then dissolves into a low-angle push on the sweating hero in the corridor.Acting (moderate, not exaggerated): gritted teeth behind shades, a sweat drop appears at 3.8s, then a strained smile (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G4 · shots #7 · 12.6s</summary>

- reference images: source frames of shots #7 (subtitles erased)
- Acting #7 (key): smug (medium) · half-lidded eyes, smirk, mouth shapes changing every 2-3 frames (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Camera pushes in on the cellmate with a slow roll, then dissolves to a seated hero; later a glowing floor hole with the camera dropping toward it.Acting (moderate, not exaggerated): cellmate half-lidded smirk sipping noodles; hero smug then eyes closed smiling as he tucks cash (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G5 · shots #8 · 1.9s</summary>

- reference images: source frames of shots #8 (subtitles erased)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Static front shot, then the doors open and the camera pushes in. (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G6 · shots #9 · 11.2s</summary>

- reference images: source frames of shots #9 (subtitles erased)
- Acting #9 (key): smug (medium) · sunglasses with a wink, mustache mouth shapes, hero half-lidded smirk (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Camera dollies forward through the bars, tilts down as a mattress is thrown, then pushes into the guard's face; ends with a bars-wipe to the corridor.Acting (moderate, not exaggerated): guard mouth shapes while speaking, a wink at 9.4s, hero half-lidded smirk to camera (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G7 · shots #10, #11 · 5.6s</summary>

- reference images: source frames of shots #10, #11 (subtitles erased)
- Acting #10: sly (medium) · half-lidded smirk then wide grin (expression in the first frame, see “Acting and emotion”)
- Acting #11: busy (light) · small dot eyes, mouth closed (expression in the first frame, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Camera starts low on the shovel and tilts up to the hero, then dissolves to a slow lateral push following the guard.Acting (moderate, not exaggerated): hero half-lidded smirk, guard blank face walking with clipboard (composition: <Picture 1>)
[Shot 2] At 00:03.700, the camera cuts to: Near-static diorama, tiny hero crawls forward.Acting (very subtle, barely visible): crawls through the glass tube, face blank (composition: <Picture 2>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>G8 · shots #12 · 6.1s</summary>

- reference images: source frames of shots #12 (subtitles erased)
- Acting #12 (key): joyful (strong) · wide open grin with teeth, eyes wide (first frame + performance transfer, see “Acting and emotion”)

Draft prompt (in MiniMax H3 / H3 Max's layout; check it and put the final into remake/prompts.json before generating):

```text
integrated_multimodal_description: Generate the shots below in order in one go, hard cuts between them; each shot takes composition, size and camera from its source frame image. Vertical 9:16; soft frontal light, cool tones, background clearly blurred.
[Shot 1] Camera trucks right along a conveyor past an X-ray machine, dissolves to a sunny sidewalk with a slow drift, hero enters and raises arms.Acting (openly expressed, features stay natural): walks in grinning then raises both arms with cash and a wide grin (composition: <Picture 1>)
overall_soundscape: Only the natural sounds of the actions on screen.
non_diegetic_music: N/A
```

</details>

<details><summary>Prompt guides for MiniMax H3 / H3 Max</summary>

- https://huggingface.co/MiniMaxAI/MiniMax-H3/raw/main/docs/VIDEO_PROMPT_WRITING_GUIDE_base_en.md
- https://huggingface.co/MiniMaxAI/MiniMax-H3/raw/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md
- https://platform.minimax.io/docs/api-reference/video-generation-v2-create
- https://docs.comfy.org/tutorials/video/minimax/minimax-h3-prompt-guide.md
- https://github.com/MiniMax-AI/MiniMax-H3/blob/main/skills/h3-prompt-writing/SKILL.md
- https://fuser.studio/articles/minimax-h3-prompt-guide
- https://fal.ai/learn/devs/minimax-h3-prompting-guide

</details>

### Acting and emotion

In a prompt, describe the visible expression and movement rather than words like “happy” or “sad”, and keep it smaller rather than bigger (strong emotion words tend to give mask faces and forced smiles); get the expression right in the first frame; for shots with lines, make the voice with its delivery first and let the picture act to it. For generated shots the Face and Movement below are already in the generation-unit prompts.

| Shot | Who | Emotion (strength) | Face | Movement / change | Delivery | How to get it |
|---|---|---|---|---|---|---|
| #1 | Hero (digger) | determined (medium) ★key | teeth gritted, then wide round eyes, then eyes closed with a smirk, then half-lidded smirk | shovel swing overhead, lean in, lifts off the floor and stretches toward camera; 0.0s teeth gritted, shovel raised; 0.8s eyes wide, open mouth as the floor breaks; 1.1s smug smirk, eyebrow up; 2.0s eyes closed, serene, head enlarged as he floats toward the lens | — | expression in the first frame |
| #3 | Hero | delighted (medium) | eyes closed, then wide eyes and big open grin | pops up from the hole holding the gold lid overhead; 0.5s eyes closed, small mouth; 1.0s wide eyes, teeth showing; 1.4s open grin | — | expression in the first frame |
| #4 | Hero | gleeful (medium) | wide eyes and big open mouth, then eyes covered by headband, then neutral dot eyes | hops, hugs the sack, walks off with it; 0.4s grin holding cash; 0.8s eyes bugged, wide mouth; 2.5s small, neutral, standing with sack | — | expression in the first frame |
| #6 | Hero (sunglasses) | nervous (medium) | teeth gritted behind sunglasses, sweat drop, wide grin turning to strained smile | hand behind head, lean back, shifts weight; 2.4s sunglasses, teeth gritted; 3.8s sweat drop appears; 5.0s strained open smile | — | expression in the first frame |
| #7 | Cellmate / hero | smug (medium) ★key | half-lidded eyes, smirk, mouth shapes changing every 2-3 frames | sips cup, leans, hero hands on hips and sits; 3.4s cellmate smirk, steam rising; 9.0s hero smug, eyebrow up; 10.5s hero eyes closed smiling | — | expression in the first frame |
| #9 | Guard / hero | smug (medium) ★key | sunglasses with a wink, mustache mouth shapes, hero half-lidded smirk | guard leans, holds lunch box, hero sits still then turns to camera; 5.9s guard mouth open mid-speech; 7.7s wink under sunglasses; 8.9s hero smirk to camera | — | expression in the first frame |
| #10 | Hero / guard | sly (medium) | half-lidded smirk then wide grin | tall hero tilts in, guard walks with clipboard; 0.8s hero smirk; 2.0s guard blank, eyes aside | — | expression in the first frame |
| #11 | Hero | busy (light) | small dot eyes, mouth closed | crawls along the tube pushing dirt | — | expression in the first frame |
| #12 | Hero (freed) | joyful (strong) ★key | wide open grin with teeth, eyes wide | walks in, raises both arms with cash; 5.1s walks in, grin; 5.9s arms up, wide grin | — | first frame + performance transfer |

- **expression in the first frame**: Get the expression right in the first frame; the prompt only describes the motion and the change
- **first frame + performance transfer**: The emotion is the point of the shot: get the expression right in the first frame; if that is not enough, act it once on camera and transfer the performance to the character (Runway Act-Two, Kling Motion Control, Wan Animate)

### Edit

- Cut in the order and lengths of the shot list
- Approach: 1 hard cut and ~25 moving dissolves of ~0.27 s, captions on a separate layer that ignores the dissolves, voice continuous with no pauses over 0.3 s.
- Rhythm: 4.6s per shot; transitions cut×3, dissolve×8

**Transitions**

| Time | Into shot | Transition |
|---|---|---|
| 3.4–5.0s | #3 | dissolve, 1.6s |
| 7.6–7.8s | #4 | dissolve, 0.3s |
| 11.1–11.4s | #5 | dissolve, 0.3s |
| 12.4–12.7s | #6 | dissolve, 0.3s |
| 17.8–18.2s | #7 | dissolve, 0.4s |
| 30.4–30.8s | #8 | dissolve, 0.4s |
| 43.6–43.8s | #10 | dissolve, 0.2s |
| 49.1–49.5s | #12 | dissolve, 0.4s |

## Appendix

### Shot by shot

Each shot has two parts: what is visible on screen, and how the tools infer it was made (with the basis); remake prompts last. Folded by default.

<details class="ref"><summary>#1 00:00.000–00:02.500 · 3D render + code / editor overlays (subtitles, text labels)</summary>

![shot_001](shots/shot_001.jpg)

**Visible on screen** (check against the frames)
- Picture: Prison cell, MWS to CU on the hero (brown topknot, headlamp, orange jumpsuit). He swings a shovel, the floor cracks, an orange-earth hole opens with debris and a cable, then he leaps up and stretches toward the lens (head swells, squash/stretch). Hard white light shaft from a barred window, blue-teal wall, maroon floor. Virtual camera drifts and pushes in about 18%. Ends with a moving dissolve to the next set.
- Acting: determined (medium) · teeth gritted, then wide round eyes, then eyes closed with a smirk, then half-lidded smirk
- Framing / light: medium shot; centred; camera push-in; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (almost no lit / shadow edge); cool tone
- Text track (subtitle/bottom): duga / tunne / his / cell,
- Text track (text/middle): 000
- Text track (text/middle): O
- Text track (subtitle/middle): D.O.C. / PR.O.C.S
- [AI assistant review] Every frame is a rendered 3D set (PBR-like surfaces, volumetric light shafts, bloom, depth of field) with 2D ink-outlined stickman characters composited on top; no sensor noise, no handheld shake, camera moves are perfectly smooth virtual-camera arcs.
- [AI assistant review] Characters are flat white heads with drawn faces, bean-shaped orange bodies and thin stick limbs, swapped face sprites every 2-5 frames; this is a 2D rig inside 3D space, not live action and not a diffusion-video look (geometry and text are stable, signs are readable).
- [AI assistant review] Light shaft and floor decal are volumetric/render effects; debris particles are 3D.
- [AI assistant review] Hero face swaps sprite at least 8 times in 2.5 s while the body is tweened every frame.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 55%, 2D animation 23%, AI-generated video 7% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - The whole file is native 30fps and photographic shots carry no 24fps-source duplicate frames (92% of the duration): common in straight-from-phone footage, but generators can output 30fps and frame interpolation leaves no duplicates, so this is weak evidence
  - Platform transcode (YouTube) has compressed the sensor noise away, but the file and this shot are native 30fps with no 24fps-source duplicate frames: a slight lean to phone footage (generators can output 30fps too, and frame interpolation leaves no duplicates)

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender
  - First-frame image prompt: Medium wide, camera slightly high, hero left of center holding a shovel, prison cell with steel bunk, blue wall, maroon floor, hard window light shaft; 3D CG with 2D ink-outlined stickman, volumetric light, soft shadows.
  - Image-to-video motion prompt: Slow push-in ~18% with slight orbit; hero shovel strike at 0.6 s, hole reveal 0.8-1.0 s, leap and stretch 2.0-2.4 s.
  - Full video prompt: Camera pushes in and drifts right as the hero strikes the floor, a hole bursts open with debris, the hero springs up and swells toward the lens, then the shot dissolves out.

</details>

<details class="ref"><summary>#2 00:02.500–00:04.100 · 3D render + code / editor overlays (subtitles, title)</summary>

![shot_002](shots/shot_002.jpg)

**Visible on screen** (check against the frames)
- Picture: Underground cross-section XWS: row-house street and church above, banded earth layers, a brick-lined vertical shaft with ladder rungs, a tiny hero crawling in the tunnel at the bottom. Soft daylight, painted look, slow push. Arrives by a short moving dissolve out of the cell.
- Framing / light: extra wide; level, slightly high; centred; camera push-in; key light frame left, three-quarter front; soft light (wide lit-to-shadow ramp); warm tone
- Text track (subtitle/bottom): it didn't / outto / freedom. / cameup
- Text track (title/top): OPENSSQDAMMON
- [AI assistant review] Every frame is a rendered 3D set (PBR-like surfaces, volumetric light shafts, bloom, depth of field) with 2D ink-outlined stickman characters composited on top; no sensor noise, no handheld shake, camera moves are perfectly smooth virtual-camera arcs.
- [AI assistant review] Characters are flat white heads with drawn faces, bean-shaped orange bodies and thin stick limbs, swapped face sprites every 2-5 frames; this is a 2D rig inside 3D space, not live action and not a diffusion-video look (geometry and text are stable, signs are readable).
- [AI assistant review] Cutaway-diorama set built from layered flat bands plus 3D houses; small hero is a 2D sprite.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 42%, 2D animation 24%, AI-generated video 11% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Photographic texture: noise σ=0.77, 321 colours, 8% flat blocks
  - The whole file is native 30fps and photographic shots carry no 24fps-source duplicate frames (92% of the duration): common in straight-from-phone footage, but generators can output 30fps and frame interpolation leaves no duplicates, so this is weak evidence
  - Temporal noise 1.02, 37% of pixels unchanged frame to frame: sensor noise is present, consistent with live action

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender
  - First-frame image prompt: Extra wide cutaway diorama: sky and town above, wooden-brown earth strata, vertical brick shaft, tiny orange stickman at the bottom of a horizontal tunnel; soft daylight, 3D CG with painterly textures.
  - Image-to-video motion prompt: Barely perceptible push; hero moves left to right along the tunnel.
  - Full video prompt: Static diorama with a faint push-in; the tiny hero scurries along the tunnel.

</details>

<details class="ref"><summary>#3 00:04.100–00:07.600 · 3D render + code / editor overlays (subtitles, title)</summary>

![shot_003](shots/shot_003.jpg)

**Visible on screen** (check against the frames)
- Picture: Bank vault: hero pops out of a gold manhole cover under the vault door, lifts the lid, grins; camera then cranes up and out of the vault through the bank to an aerial city cutaway (street, church, water tower). Gold and blue palette, soft key from above, bloom on the vault wheel. Two dissolves inside the shot.
- Acting: delighted (medium) · eyes closed, then wide eyes and big open grin
- Framing / light: medium to extra wide; low angle then high angle; centred; camera pull-out; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (wide lit-to-shadow ramp); warm tone
- Text on objects in the scene (not subtitles): CONBLEFALLS, COIBLEF, SAVINGS
- Text track (subtitle/bottom): right / vault / ofthe / across
- Text track (subtitle/middle): OPENS9.ODAH MON / OPENIE AP MON / OBBLEFAL / BBLEFA
- Text track (title/top): QPENS 9:00An MON / OPENS SODA MON
- Text track (title/top): CONBLEFALLS / COIBLEF / SAVINGS / EST.1921
- [AI assistant review] Every frame is a rendered 3D set (PBR-like surfaces, volumetric light shafts, bloom, depth of field) with 2D ink-outlined stickman characters composited on top; no sensor noise, no handheld shake, camera moves are perfectly smooth virtual-camera arcs.
- [AI assistant review] Characters are flat white heads with drawn faces, bean-shaped orange bodies and thin stick limbs, swapped face sprites every 2-5 frames; this is a 2D rig inside 3D space, not live action and not a diffusion-video look (geometry and text are stable, signs are readable).
- [AI assistant review] Vault door has readable gauges and 'EST 1921' / 'COBBLE FALLS SAVINGS & TRUST' lettering on the floor disc and bank sign.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 44%, 2D animation 26%, AI-generated video 10% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Photographic texture: noise σ=0.33, 200 colours, 13% flat blocks
  - The whole file is native 30fps and photographic shots carry no 24fps-source duplicate frames (92% of the duration): common in straight-from-phone footage, but generators can output 30fps and frame interpolation leaves no duplicates, so this is weak evidence
  - Platform transcode (YouTube) has compressed the sensor noise away, but the file and this shot are native 30fps with no 24fps-source duplicate frames: a slight lean to phone footage (generators can output 30fps too, and frame interpolation leaves no duplicates)

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender
  - First-frame image prompt: Low angle medium shot of a gold vault door filling the frame, orange-suited stickman rising from a round floor hatch below it, gold and navy palette, soft top light, bloom on brass; 3D CG, no outlines on the set.
  - Image-to-video motion prompt: Crane up and pull back about 4.1-6.6 s; moving dissolves at 4.0 and 5.7.
  - Full video prompt: Camera rises and pulls back from the vault door while the hero lifts the lid, continuing up and out through the building to an aerial town cutaway.

</details>

<details class="ref"><summary>#4 00:07.600–00:11.133 · 3D render + code / editor overlays (subtitles, title)</summary>

![shot_004](shots/shot_004.jpg)

**Visible on screen** (check against the frames)
- Picture: Inside the vault: hero (headlamp) grabs a cash stack and a sack from a trolley, hops on the sack, then carries it; camera pulls back to a low, wide frame with hero small before the vault door and the manhole at left. Captions 'but why? Even if he robs it, he's still locked in the vault.' Moving dissolve in from the city cutaway.
- Acting: gleeful (medium) · wide eyes and big open mouth, then eyes covered by headband, then neutral dot eyes
- Framing / light: medium wide; low angle; centred; camera push-in; key light frame right, three-quarter front; medium-soft; warm tone
- Text on objects in the scene (not subtitles): COBBLE FALLS SAVINGS & TRI, COBBLE FALLS SAVINGS & TRUST
- Text track (subtitle/bottom): Even if / he robs / still / locked
- Text track (subtitle/middle): OPENS9.D0AM ON / OPENS9OAH MON
- Text track (subtitle/middle): OPENS900AM ON / OPENS 9OOAN ON / OPENS DAn ON
- Text track (text/middle): CFSP
- [AI assistant review] Every frame is a rendered 3D set (PBR-like surfaces, volumetric light shafts, bloom, depth of field) with 2D ink-outlined stickman characters composited on top; no sensor noise, no handheld shake, camera moves are perfectly smooth virtual-camera arcs.
- [AI assistant review] Characters are flat white heads with drawn faces, bean-shaped orange bodies and thin stick limbs, swapped face sprites every 2-5 frames; this is a 2D rig inside 3D space, not live action and not a diffusion-video look (geometry and text are stable, signs are readable).
- [AI assistant review] Props: green cart with cash stacks, burlap sacks, gold manhole cover, vault door.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 42%, 2D animation 24%, AI-generated video 11% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - OCR reads 6 lines of small text: the frame holds a UI / document screenshot
  - Photographic texture: noise σ=0.44, 154 colours, 15% flat blocks
  - The whole file is native 30fps and photographic shots carry no 24fps-source duplicate frames (92% of the duration): common in straight-from-phone footage, but generators can output 30fps and frame interpolation leaves no duplicates, so this is weak evidence
  - Platform transcode (YouTube) has compressed the sensor noise away, but the file and this shot are native 30fps with no 24fps-source duplicate frames: a slight lean to phone footage (generators can output 30fps too, and frame interpolation leaves no duplicates)

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender
  - First-frame image prompt: Medium-low shot, vault door behind, small orange stickman holding a sack beside a green cash cart, gold-brown palette; 3D CG hard surfaces.
  - Image-to-video motion prompt: Slow pull-back with slight lowering over 3.5 s.
  - Full video prompt: Camera slowly pulls back and lowers, the hero shrinks in frame while the vault door stays dominant.

</details>

<details class="ref"><summary>#5 00:11.133–00:12.466 · 3D render + code / editor overlays (text labels, title)</summary>

![shot_005](shots/shot_005.jpg)

**Visible on screen** (check against the frames)
- Picture: Aerial XWS of the street cutaway with the pipe-like tunnel linking bank and prison; soft daylight, slight pull and pan. Hero not visible. Short dissolve in and out.
- Framing / light: extra wide; high angle; centred; camera push-in; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (almost no lit / shadow edge); neutral tone
- Text track (text/bottom): to his cell.
- Text track (title/top): COBBLEFALL
- [AI assistant review] Every frame is a rendered 3D set (PBR-like surfaces, volumetric light shafts, bloom, depth of field) with 2D ink-outlined stickman characters composited on top; no sensor noise, no handheld shake, camera moves are perfectly smooth virtual-camera arcs.
- [AI assistant review] Characters are flat white heads with drawn faces, bean-shaped orange bodies and thin stick limbs, swapped face sprites every 2-5 frames; this is a 2D rig inside 3D space, not live action and not a diffusion-video look (geometry and text are stable, signs are readable).
- [AI assistant review] Diorama geometry with readable perspective; no characters.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 47%, 2D animation 27%, AI-generated video 8% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Photographic texture: noise σ=0.25, 195 colours, 14% flat blocks
  - The whole file is native 30fps and photographic shots carry no 24fps-source duplicate frames (92% of the duration): common in straight-from-phone footage, but generators can output 30fps and frame interpolation leaves no duplicates, so this is weak evidence
  - Platform transcode (YouTube) has compressed the sensor noise away, but the file and this shot are native 30fps with no 24fps-source duplicate frames: a slight lean to phone footage (generators can output 30fps too, and frame interpolation leaves no duplicates)

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender
  - First-frame image prompt: Aerial extra wide cutaway of a town street over earth strata with a tunnel pipe, pale sky, soft daylight; 3D CG painterly.
  - Image-to-video motion prompt: Slow pull-up, slight pan.
  - Full video prompt: Slow pull back and pan across the street cutaway.

</details>

<details class="ref"><summary>#6 00:12.466–00:18.000 · 3D render + code / editor overlays (subtitles, text labels, title)</summary>

![shot_006](shots/shot_006.jpg)

**Visible on screen** (check against the frames)
- Picture: Prison commons: three inmates play cards at a round steel table in a spotlight cone; dissolve to the hero in the cell corridor with sunglasses, hand behind head, sweating; guards approach and a bench of cash appears. Low-angle MCU with slow orbit; cool blue palette with purple floor; caption 'he can't spend a dime in prison'.
- Acting: nervous (medium) · teeth gritted behind sunglasses, sweat drop, wide grin turning to strained smile
- Framing / light: wide to medium close-up; level then low angle; centred; camera push-in; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (wide lit-to-shadow ramp); cool tone
- Text track (subtitle/bottom): He can'tspend / He can't spend / a dime / prison.
- Text track (text/bottom): 100
- Text track (text/middle): SPINT
- Text track (text/middle): 00
- [AI assistant review] Every frame is a rendered 3D set (PBR-like surfaces, volumetric light shafts, bloom, depth of field) with 2D ink-outlined stickman characters composited on top; no sensor noise, no handheld shake, camera moves are perfectly smooth virtual-camera arcs.
- [AI assistant review] Characters are flat white heads with drawn faces, bean-shaped orange bodies and thin stick limbs, swapped face sprites every 2-5 frames; this is a 2D rig inside 3D space, not live action and not a diffusion-video look (geometry and text are stable, signs are readable).
- [AI assistant review] Wall TV shows a purple screen; inmates have distinct accessories (glasses, beanie, sunglasses).

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 47%, 2D animation 27%, AI-generated video 8% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Photographic texture: noise σ=0.19, 123 colours, 21% flat blocks
  - The whole file is native 30fps and photographic shots carry no 24fps-source duplicate frames (92% of the duration): common in straight-from-phone footage, but generators can output 30fps and frame interpolation leaves no duplicates, so this is weak evidence
  - Platform transcode (YouTube) has compressed the sensor noise away, but the file and this shot are native 30fps with no 24fps-source duplicate frames: a slight lean to phone footage (generators can output 30fps too, and frame interpolation leaves no duplicates)

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender
  - First-frame image prompt: Wide shot of three stickman inmates at a round steel table in a spotlight, dark bluish prison hall with cell bars behind, purple wall TV; 3D CG, soft shadows, spotlight cone.
  - Image-to-video motion prompt: Slow crane up 12.5-14.8 s; slow orbit push 14.8-18 s.
  - Full video prompt: Camera slowly cranes up and tilts from the table, then dissolves into a low-angle push on the sweating hero in the corridor.

</details>

<details class="ref"><summary>#7 00:18.000–00:30.599 · 3D render + code / editor overlays (subtitles, text labels, title)</summary>

![shot_007](shots/shot_007.jpg)

**Visible on screen** (check against the frames)
- Picture: Hero grabs cash in the vault and dives back down the hatch; dissolve to the cell where the cellmate on the top bunk sips noodles and says 'congrats, first guy to break back in' (low-angle push-in with camera roll); hero tucks cash under his mattress; next night, a glowing hole in the floor and he drops in. Many dissolves, moving camera throughout.
- Acting: smug (medium) · half-lidded eyes, smirk, mouth shapes changing every 2-3 frames
- Framing / light: wide to medium close-up; low angle; centred; camera push-in; key light frame right, three-quarter front; soft light (wide lit-to-shadow ramp); cool tone
- Text track (subtitle/bottom): he / all thecash / carry / crawls
- Text track (text/bottom): 1921
- Text track (text/bottom): 100
- Text track (text/middle): OLE
- [AI assistant review] Every frame is a rendered 3D set (PBR-like surfaces, volumetric light shafts, bloom, depth of field) with 2D ink-outlined stickman characters composited on top; no sensor noise, no handheld shake, camera moves are perfectly smooth virtual-camera arcs.
- [AI assistant review] Characters are flat white heads with drawn faces, bean-shaped orange bodies and thin stick limbs, swapped face sprites every 2-5 frames; this is a 2D rig inside 3D space, not live action and not a diffusion-video look (geometry and text are stable, signs are readable).
- [AI assistant review] Cellmate body is tinted blue-violet by the scene light but head stays near white.
- [AI assistant review] Noodle cup and steam are 3D/particle props.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 47%, 2D animation 27%, AI-generated video 8% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Photographic texture: noise σ=0.16, 169 colours, 22% flat blocks
  - The whole file is native 30fps and photographic shots carry no 24fps-source duplicate frames (92% of the duration): common in straight-from-phone footage, but generators can output 30fps and frame interpolation leaves no duplicates, so this is weak evidence
  - Platform transcode (YouTube) has compressed the sensor noise away, but the file and this shot are native 30fps with no 24fps-source duplicate frames: a slight lean to phone footage (generators can output 30fps too, and frame interpolation leaves no duplicates)

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender
  - First-frame image prompt: Low angle medium close-up of a stickman in white-and-orange sitting on a top bunk with a noodle cup, dusk blue cell, light shaft and warm orange floor glow; 3D CG, volumetric light.
  - Image-to-video motion prompt: Push-in plus 5-10 degree roll over 3 s; dissolve at 26.4 and 28.8.
  - Full video prompt: Camera pushes in on the cellmate with a slow roll, then dissolves to a seated hero; later a glowing floor hole with the camera dropping toward it.

</details>

<details class="ref"><summary>#8 00:30.599–00:32.466 · 3D render + code / editor overlays (subtitles, text labels)</summary>

![shot_008](shots/shot_008.jpg)

**Visible on screen** (check against the frames)
- Picture: Brick wall with a steel double door; the door swings open, guards walk in carrying lunch boxes, camera pushes in toward the cell block. Short dissolve in, warm cream palette.
- Framing / light: medium close-up; centred; camera push-in; key light frame left, three-quarter front; medium-soft; neutral tone
- Text track (subtitle/bottom): the / storm / theblock
- Text track (text/middle): 00
- [AI assistant review] Every frame is a rendered 3D set (PBR-like surfaces, volumetric light shafts, bloom, depth of field) with 2D ink-outlined stickman characters composited on top; no sensor noise, no handheld shake, camera moves are perfectly smooth virtual-camera arcs.
- [AI assistant review] Characters are flat white heads with drawn faces, bean-shaped orange bodies and thin stick limbs, swapped face sprites every 2-5 frames; this is a 2D rig inside 3D space, not live action and not a diffusion-video look (geometry and text are stable, signs are readable).
- [AI assistant review] Wall bricks and door are 3D; guards are 2D sprites with flat faces.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 58%, 2D animation 22%, AI-generated video 6% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - The whole file is native 30fps and photographic shots carry no 24fps-source duplicate frames (92% of the duration): common in straight-from-phone footage, but generators can output 30fps and frame interpolation leaves no duplicates, so this is weak evidence
  - Platform transcode (YouTube) has compressed the sensor noise away, but the file and this shot are native 30fps with no 24fps-source duplicate frames: a slight lean to phone footage (generators can output 30fps too, and frame interpolation leaves no duplicates)

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender
  - First-frame image prompt: Straight-on medium shot of a cream brick wall with a steel double door and floor decal, warm top light; 3D CG.
  - Image-to-video motion prompt: Hold then push-in through the door at 31.8-32.5 s.
  - Full video prompt: Static front shot, then the doors open and the camera pushes in.

</details>

<details class="ref"><summary>#9 00:32.466–00:43.666 · 3D render + code / editor overlays (subtitles, text labels)</summary>

![shot_009](shots/shot_009.jpg)

**Visible on screen** (check against the frames)
- Picture: Cell block search seen through teal bars: a purple guard tears up a mattress, debris flies; hero sits calmly on a stool at the bottom; a sunglasses guard with a plaid lunch box checks the bunk, says clean, and moves on; hero looks to camera; dissolve to the guard office where two guards with a donut watch CCTV. Camera pushes, pans and passes through the bars.
- Acting: smug (medium) · sunglasses with a wink, mustache mouth shapes, hero half-lidded smirk
- Framing / light: wide to medium close-up; level to slightly low; left of centre; camera push-in; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (wide lit-to-shadow ramp); neutral tone
- Text on objects in the scene (not subtitles): iii, ii, 11/1/2247:15.10, CAN19, GATRCOR, CAM24
- Text track (subtitle/bottom): surprise / ripping / apart, / bunk
- Text track (subtitle/bottom): 2 3 / 1 3 / 2 4
- Text track (subtitle/middle): iii / ii / 11/1/2247:15.10 / CAH83
- Text track (subtitle/middle): ii / 6 / 11/1/2252:74.80
- [AI assistant review] Every frame is a rendered 3D set (PBR-like surfaces, volumetric light shafts, bloom, depth of field) with 2D ink-outlined stickman characters composited on top; no sensor noise, no handheld shake, camera moves are perfectly smooth virtual-camera arcs.
- [AI assistant review] Characters are flat white heads with drawn faces, bean-shaped orange bodies and thin stick limbs, swapped face sprites every 2-5 frames; this is a 2D rig inside 3D space, not live action and not a diffusion-video look (geometry and text are stable, signs are readable).
- [AI assistant review] CCTV monitor shows 'CAM 24 CELL BLOCK C - CELL 24 ... REC' and a timestamp, readable in 3D.
- [AI assistant review] Hard cut at 32.47 s is the only true hard cut in the video.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 38%, 2D animation 22%, AI-generated video 12% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - OCR reads 7 lines of small text: the frame holds a UI / document screenshot
  - Photographic texture: noise σ=0.21, 218 colours, 15% flat blocks
  - The whole file is native 30fps and photographic shots carry no 24fps-source duplicate frames (92% of the duration): common in straight-from-phone footage, but generators can output 30fps and frame interpolation leaves no duplicates, so this is weak evidence
  - Platform transcode (YouTube) has compressed the sensor noise away, but the file and this shot are native 30fps with no 24fps-source duplicate frames: a slight lean to phone footage (generators can output 30fps too, and frame interpolation leaves no duplicates)

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender
  - First-frame image prompt: Medium shot through teal cell bars into a cream cell with bunk beds, stickman guard in grey uniform with sunglasses and a plaid lunch box; 3D CG, bright overhead light.
  - Image-to-video motion prompt: Push and tilt 32.5-36 s; pan right 37-37.6 s; push-in 38.3-41 s.
  - Full video prompt: Camera dollies forward through the bars, tilts down as a mattress is thrown, then pushes into the guard's face; ends with a bars-wipe to the corridor.

</details>

<details class="ref"><summary>#10 00:43.666–00:47.366 · 3D render + code / editor overlays (subtitles)</summary>

![shot_010](shots/shot_010.jpg)

**Visible on screen** (check against the frames)
- Picture: Floor-level shot of a shovel with a red ribbon on a table-lit floor, tilt up to the hero smirking with bars behind; dissolve to a guard with clipboard walking and counting at the bars while a glowing orange prisoner sleeps behind. Deep blue night palette with warm practical lamps and bloom.
- Acting: sly (medium) · half-lidded smirk then wide grin
- Framing / light: medium close-up; centred; camera pull-out; key light frontal (from the camera side; both sides of the subject about equally bright); medium-soft; cool tone
- Text track (subtitle/bottom): a'prisoner / a shovel / and / his
- Text track (subtitle/bottom): D.O.C. / GROUNDS
- [AI assistant review] Every frame is a rendered 3D set (PBR-like surfaces, volumetric light shafts, bloom, depth of field) with 2D ink-outlined stickman characters composited on top; no sensor noise, no handheld shake, camera moves are perfectly smooth virtual-camera arcs.
- [AI assistant review] Characters are flat white heads with drawn faces, bean-shaped orange bodies and thin stick limbs, swapped face sprites every 2-5 frames; this is a 2D rig inside 3D space, not live action and not a diffusion-video look (geometry and text are stable, signs are readable).
- [AI assistant review] 'D.O.C. GROUNDS' lettering on the shovel; lamps bloom.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 58%, 2D animation 22%, AI-generated video 6% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - The whole file is native 30fps and photographic shots carry no 24fps-source duplicate frames (92% of the duration): common in straight-from-phone footage, but generators can output 30fps and frame interpolation leaves no duplicates, so this is weak evidence
  - Platform transcode (YouTube) has compressed the sensor noise away, but the file and this shot are native 30fps with no 24fps-source duplicate frames: a slight lean to phone footage (generators can output 30fps too, and frame interpolation leaves no duplicates)

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender
  - First-frame image prompt: Low-angle insert of a shovel with a red bow on a purple-red floor, bokeh lamp behind; then a guard with clipboard before blue-lit cell bars; 3D CG, volumetric glow.
  - Image-to-video motion prompt: Tilt up 43.8-44.9 s; slow lateral push 45-47.3 s.
  - Full video prompt: Camera starts low on the shovel and tilts up to the hero, then dissolves to a slow lateral push following the guard.

</details>

<details class="ref"><summary>#11 00:47.366–00:49.232 · 3D render + code / editor overlays (subtitles, title)</summary>

![shot_011](shots/shot_011.jpg)

**Visible on screen** (check against the frames)
- Picture: Cross-section diorama again: guards and an inmate stroll on the street above, a glass tube tunnel with the hero crawling and digging below. Bright desaturated daylight. Quick 4-frame crossfade in.
- Acting: busy (light) · small dot eyes, mouth closed
- Framing / light: extra wide; level; centred; camera pan / track; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (almost no lit / shadow edge); warm tone
- Text track (subtitle/bottom): allthe / digging / forthem. / everymorning,
- Text track (subtitle/bottom): LANE / UNTE
- Text track (subtitle/middle): PLACE ALL ITEMS ON THE BELT / ONE BAGATA / CLEAR
- Text track (title/top): STAFFSCREENING / ALL BAGS -ALL SHIFTS
- [AI assistant review] Every frame is a rendered 3D set (PBR-like surfaces, volumetric light shafts, bloom, depth of field) with 2D ink-outlined stickman characters composited on top; no sensor noise, no handheld shake, camera moves are perfectly smooth virtual-camera arcs.
- [AI assistant review] Characters are flat white heads with drawn faces, bean-shaped orange bodies and thin stick limbs, swapped face sprites every 2-5 frames; this is a 2D rig inside 3D space, not live action and not a diffusion-video look (geometry and text are stable, signs are readable).
- [AI assistant review] Same earth-strata diorama language as shot 2 but with a glass tunnel tube.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 45%, 2D animation 26%, AI-generated video 10% (fused_agent)
- Material: rendered by the creator
- Basis (tool measurements, not necessarily visible to the eye):
  - Photographic texture: noise σ=0.43, 206 colours, 7% flat blocks
  - The whole file is native 30fps and photographic shots carry no 24fps-source duplicate frames (92% of the duration): common in straight-from-phone footage, but generators can output 30fps and frame interpolation leaves no duplicates, so this is weak evidence
  - Platform transcode (YouTube) has compressed the sensor noise away, but the file and this shot are native 30fps with no 24fps-source duplicate frames: a slight lean to phone footage (generators can output 30fps too, and frame interpolation leaves no duplicates)

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender
  - First-frame image prompt: Extra wide cutaway of street and strata, glass tube tunnel with a tiny orange stickman crawling, light sky; 3D CG pastel.
  - Image-to-video motion prompt: Static with a faint drift.
  - Full video prompt: Near-static diorama, tiny hero crawls forward.

</details>

<details class="ref"><summary>#12 00:49.232–00:55.299 · 3D render; brings in real material (UI screenshot)</summary>

![shot_012](shots/shot_012.jpg)

**Visible on screen** (check against the frames)
- Picture: Staff security checkpoint: Lane 2 X-ray scanner with CURRENCY 97% on the monitor, conveyor carrying lunch boxes, guard and granny; camera trucks right along the belt past a STAFF EXIT sign; dissolve to a sunny sidewalk where stacks of lunch boxes sit beside three characters and the freed hero arrives in a brown suit, arms raised, with falling leaves. Final frame is a held happy ending.
- Acting: joyful (strong) · wide open grin with teeth, eyes wide
- Framing / light: medium close-up; centred; camera push-in; key light frontal (from the camera side; both sides of the subject about equally bright); soft light (wide lit-to-shadow ramp); cool tone
- Text on objects in the scene (not subtitles): everymorning,, CAUTIONX-RAY, KEEP HANDS OUT OF THE TUNNEL, LANE2, UNIT 06-6, 8-90I
- Text track (subtitle/bottom): everymorning, / CAUTIONX-RAY / KEEP HANDS OUT OF THE TUNNEL / cash
- Text track (subtitle/bottom): LANE2 / UNIT 06-6 / 8-90I / LANE 2
- Text track (subtitle/middle): LANE2STAFFEXIT / BAG00412 / SCA / 86:22:47
- Text track (subtitle/middle): SO OPERATOS / S / AUTO / NO OPERATOR
- [AI assistant review] Every frame is a rendered 3D set (PBR-like surfaces, volumetric light shafts, bloom, depth of field) with 2D ink-outlined stickman characters composited on top; no sensor noise, no handheld shake, camera moves are perfectly smooth virtual-camera arcs.
- [AI assistant review] Characters are flat white heads with drawn faces, bean-shaped orange bodies and thin stick limbs, swapped face sprites every 2-5 frames; this is a 2D rig inside 3D space, not live action and not a diffusion-video look (geometry and text are stable, signs are readable).
- [AI assistant review] Readable in-world signs: 'LANE 2 STAFF SCREENING', 'STAFF EXIT', 'X-RAY INSPECTION', 'CURRENCY 97%'.

**How it was made, as inferred by the tools** (inferred, not seen)
- Inference: 3D render 56%, 2D animation 22%, AI-generated video 6% (fused_agent)
- Material: mixed (includes real material): UI screenshot
  - UI screenshot: a light UI panel holding 25 text items (24 of them small type)
- Basis (tool measurements, not necessarily visible to the eye):
  - Platform transcode (YouTube) has compressed the sensor noise away: noise cues no longer apply, live action vs AI rests on frame rate and picture content

- Remake: 3D render: a video model gives an approximation (see the generation units); for precise multiple angles, model in 3D and render in Blender; real material the user must supply: UI screenshot (part of the frame x0% y29% w100% h71%)
  - First-frame image prompt: Wide shot of a sunny sidewalk with stacked colorful lunch boxes, three stickmen and a hero in a brown suit with raised arms, falling leaves, long hard shadows; 3D CG.
  - Image-to-video motion prompt: Lateral truck right 49.4-52.6 s; slow drift 52.8-55.3 s; falling leaf particles throughout.
  - Full video prompt: Camera trucks right along a conveyor past an X-ray machine, dissolves to a sunny sidewalk with a slow drift, hero enters and raises arms.

</details>

### Metadata clues

- Encoder: `Lavf63.1.102`
- platform: YouTube

### Notes

- Deterministic forensics is reliable on motion, whole-frame pan/zoom, rendered texture and 24→30 fps conversion; telling live action from AI from 3D needs image reading (a VLM or an AI assistant's review), and a look at the frames yourself.
- Platform transcoding usually strips metadata; missing metadata proves nothing.
- The full data is in `breakdown.json`; the package for models starts at `VIDEO.md`.

---

Made with [REA-VIDEO](https://github.com/JuneYaooo/rea-video) · https://github.com/JuneYaooo/rea-video
