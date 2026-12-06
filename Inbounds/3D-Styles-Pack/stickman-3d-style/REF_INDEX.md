# Stickman-3D reference index (21 frames, 1080x1920)

> Measured companion to `ANTIGRAVITY_PROMPT.md`. Where this index and the prompt disagree on a number, this index wins: it was measured from the 21 frames in `refs/` on 2026-12-06.

## How to use this index
- Find a shot type or lighting mood in the summary table, then open that image's section for the numbers.
- "Measured" values come from Pillow/numpy scripts (palette, luminance, saturation, caption). "est." marks my visual estimates (head px, outline px, positions, counts). The visual estimates are good to about +/-15%.
- Palette hex values are quantized cluster centres from a 270x480 downsample, so they are approximate. Lum = Rec.709 luma 0-255. p5/p95 = darkest 5% / brightest 5% luma. Sat = mean HSV saturation as a percent.

## Summary table
| file | shot size | lighting mood | caption | best reference for |
|---|---|---|---|---|
| 01 bathroom | medium-close | cool dark interior, planet-blue window key, checker floor | "the" | hero character in a set: contact shadow on floor, white props against a dark room |
| 02 exterior ship | wide, no character | space sun-lit, dark sky and blue Earth | "never" | planet limb, stars, wide establishing |
| 03 mission control | medium, low angle | indigo emissive screens, cool and dark | "exactly" | glowing display and practical bloom, desk occlusion, 5-character row |
| 04 galley three-shot | medium | flat soft daylight-grey, hard blob shadows on floor | "the new guy" | three-shot with cast stick-shadows, readable signs, screen-in-screen |
| 05 shock | close (low angle) | dark navy with warm orange strip practicals, drifting star dust | "the window," | shock face (ring eyes), glass/enclosure occlusion |
| 06 pullback | wide, high 3/4 | dark with white sparkle bloom, glass cabin | "stars" | reveal pull-back and cross-section-style cutaway, character tiny in set |
| 07 exploded toilet | medium, wide lens | dark metal, cyan electrical glow from toilet | "toilet" | emissive cyan practical lighting a prop, floor leading lines, smug face |
| 08 macro droplet | macro | black space with orange strip, bright refraction | "boils" | liquid blob material and bubbles, no character |
| 09 sun glitter | wide, low angle, no character | black space with a blown-out sun and white glitter | "glitter" | sun bloom and sparkle particles |
| 10 POV phone | POV, hands holding phone | night starfield, blue-violet | "no GPS" | POV with inked arm stubs holding a 3D UI prop, starfield with star spikes |
| 11 cell god rays | medium-close | bright day interior, one hard window shaft | "prison" | god rays plus day interior, cracked-floor decal |
| 12 cross-section | wide cutaway, tiny hero | bright day, blue sky and orange soil | "lead" | cross-section set (inked soil layers, brick shaft) |
| 13 pop-out vault | medium-close, low angle | warm gold key light, symmetric, navy background | "right" | pop-out and shock face, symmetric hero set piece, emblem floor |
| 14 canteen spotlight | medium, high 3/4 | dim cool hall, single warm-white floor spotlight | "He can't spend" | spotlight pool plus hard cast shadows, three-shot |
| 15 corridor sweat | medium-close in a deep corridor, slight dutch | cool bounce, white window shafts at the back, magenta floor | "find" | sweat/teeth panic face, strong perspective, lens flare |
| 16 night cell glow | medium, high 3/4 | night indigo with orange hole glow and moon shaft | "stares" | night mood, glowing hole as a practical, two-scale heroes |
| 17 search debris | medium-wide, symmetric | day interior, window-lit with warm walls | "apart," | angry face, debris and dust particles, bars as foreground |
| 18 guard closeup | medium-close | warm window-glow rim, interior | "nothing" | hero close-up with rim light, character with props (lunchbox) |
| 19 CCTV room | medium (two heads fill the frame) | cold white fluorescent ceiling bloom, screen glow | "guards" | screen-in-screen, two-shot occlusion, diegetic UI text |
| 20 X-ray screening | wide, frontal | flat cool blue-grey office | "rides" | readable UI and signage, machine occluding characters |
| 21 street payoff | wide, eye-level, low sun | warm-cool daylight, long hard shadows, blue sky | "collect" | outdoor day, shadows, leaves/particles, many small props |

## Per-image sections
Format: palette (hex:%) | meanL / p5 / p95 | sat. All images 1080x1920. Caption detection method: white pixels with black pixels within 5 px, searched in the 58-82% height band.

### 01_v1_character_bathroom
- Palette: #01000f:19 #171b23:14 #f4efe0:13 #464149:13 #bdd5da:13 #878587:9. meanL 91, p5 1, p95 252, sat 38%.
- Caption: detected, center 71.8% (rows 1324-1434, includes the toilet seat edge). Visual center is about 70.3%. Ascender height about 53 px.
- Shot: medium-close, eye-level, normal-to-wide lens. Hero face at (29%, 38%) (est.).
- Head diameter about 340 px (est.). Outline about 14-16 px at the head (est.). Limbs about 10 px.
- Key light: cool blue from the window at the upper left, plus ambient. Practical: orange handrail strip, planet window.
- Atmosphere: none; dark with no bloom. Props about 12: toilet, paper roll, shelf, plant, window, floor checker, handrail.
- Sign: "NEW GUY" nametag, US flag patch.
- Face: closed happy eyes (arcs), small brows, open mouth showing tongue. Pose: hands on hips, standing.
- Embedding: soft contact shadow on the checker, white fill hits head from the sky. Outline never reads on walls; only the character is inked.

### 02_v1_exterior_ship_earth
- Palette: #6ba1c0:23 #b4d9d2:17 #000014:14 #e9f2f5:14 #1b2745:5. meanL 103, p5 1, p95 252, sat 58%.
- Caption: center 70.4% (rows 1329-1376), height 47 px.
- Shot: wide, high angle looking down on the Earth limb, tele-ish. No character.
- Key: hard sun from the right with a white atmosphere rim. Practical: yellow ship windows, engine plume. Atmosphere: stars plus a faint nebula.
- Props: ship, solar fins, tanks (about 5). Sign: "LOBSTAR" on the hull. Caption "never".
- Embedding: n/a. No outlines on the ship or planet.

### 03_v1_mission_control
- Palette: #5f679c:17 #2e3452:16 #171f3d:13 #37416c:12 #070b22:12 #c0c5c9:9. meanL 74, p5 6, p95 244, sat 48%.
- Caption: detector falsely hit the glowing "3" (62.4%). Real caption is about 70.3% (y about 1350). Word "exactly".
- Shot: medium, low angle (about 15 degrees up), wide lens, slight lean. Hero face at (44%, 58%) (est.).
- Head about 210 px (est.); side characters about 170 px. Outline about 8-9 px (est.).
- Key: cool blue ceiling grid, emissive screens. Practicals: yellow "3" with a ring, cyan bar, LED clocks, green button, yellow "NO GO" button, ceiling spot discs.
- Atmosphere: soft bloom on the number and bar. Props about 15. Signs: "FLUSH WINDOW", "GUIDO", "MET/CST/LOS" counters, "NO GO".
- Face: lowered lids, flat brow, flat mouth. Pose: hand on hip, one arm raised, headset.
- Embedding: characters sit behind the desk (occlusion), floor spec glints, a ring decal under the stand.

### 04_v1_three_shot_galley
- Palette: #c8baa7:20 #a9a3a1:16 #4d2a33:15 #9e897d:13 #0e0b16:12 #e4ded4:9. meanL 132, p5 3, p95 241, sat 30%.
- Caption: center 70.7% (rows 1324-1389, incl. the "g" descenders), phrase "the new guy" (3 words).
- Shot: medium three-shot, eye-level, normal lens. Hero (center) face at (52%, 48%) (est.).
- Heads about 225 px (est.). Outline about 8 px (est.).
- Key: soft top light, flat. Practical: screen in the wall.
- Props about 25: bags, TV, HEAD sign, hatch, hot sauce, tray. Signs: "NO FLUSHING TONIGHT" (red banner), "HEAD AFT", "LINK - HOUSTON FLIGHT", "GUIDO".
- Faces: half-lid smug, flat mouth, pencil in mouth. Poses: leaning, sitting, holding a clipboard.
- Embedding: big dark stick-figure cast shadows on the floor (extending below), diamond mesh texture. A screen shows the earlier frame (screen-in-screen).

### 05_v1_shock_reaction
- Palette: #212539:16 #11162a:16 #5d4954:14 #a497a2:9. meanL 52, p5 14, p95 165, sat 40%. Lowest-key frame of the set.
- Caption: center 70.3%, "the window,". Height 52.
- Shot: close, low angle, wide lens. Face at (50%, 51%).
- Head about 360 px (est.), widest in the set. Outline about 14 px (est.).
- Key: dim top, orange strip practicals at the ceiling (hot spots), blue-navy fill. Atmosphere: floating white dust specks.
- Props about 10: chair, strips, floating astronaut doll, badge, seat stripes. Sign: "STAR" on the badge.
- Face: wide ring eyes (white with black rings), open mouth with a bite of food and a straw. Pose: arms apart, leaning forward.
- Embedding: character sits in front of the chair (clear overlap), purple body tinted dark, legs are plain wiggly strokes.

### 06_v1_reveal_pullback
- Palette: #6b606a:18 #1b1c2b:16 #2b2a3a:15 #030116:14 #403a48:11 #a89d9c:8. meanL 57, p5 2, p95 174, sat 37%.
- Caption: center 70.3%, "stars".
- Shot: wide pull-back, high angle, strong 3/4 cutaway (cabin glass). Hero at (48%, 49%), head about 110 px (est.). Outline about 5-6 px (est.).
- Key: bright rim from the left glass edge. Atmosphere: heavy white sparkle bloom everywhere.
- Props about 15 inside, plus dish and cabin. Face: eyes up-looking, small o-mouth. Pose: clinging to the wall.
- Embedding: glass pane crosses in front, sparkles over the character.

### 07_v1_exploded_toilet
- Palette: #27292c:17 #fafcfb:17 #575b5d:15 #010003:14 #0b1217:9 #304a6c:9. meanL 86, p5 0, p95 254, sat 27%.
- Caption: center 69.4% (rows 1275-1390, includes a cyan streak), "toilet".
- Shot: medium, low angle slightly tilted, wide lens. Face at (40%, 46%). Head about 230 px (est.). Outline about 9 px (est.).
- Key: dark moody ambient plus cyan crackle practical from the toilet. Atmosphere: glow bloom around the bowl.
- Props about 15: toilet, towel, shelf, hose, door, window. Face: closed lids, smirk. Pose: arm out pointing, lean.
- Embedding: cyan light spilling onto the checker floor; inked character receives no cyan tint (a limit).

### 08_v1_macro_droplet
- Palette: #000019:22 #2c2c37:19 #cad5d8:14 #686976:13 #d39250:11 #303d55:11. meanL 80, p5 2, p95 230, sat 55%.
- Caption: center 70.0%, "boils".
- Shot: macro, slightly low. No character. Water blob with refraction, bubbles; orange hull strip, starfield. Props: blob, bubbles (about 20).
- Embedding: n/a.

### 09_v1_sun_glitter
- Palette: #1c1b25:14 #302f39:13 #424451:13 #6d6e76:13 #cac8cb:11 #0a0319:9. meanL 66, p5 4, p95 223, sat 28%.
- Caption: center 70.7%, "glitter".
- Shot: wide, low angle upward, no character. Blown-out sun with large radial bloom; glitter particles by the hull. Props: ship hull, windows.

### 10_v1_pov_phone
- Palette: #222638:21 #eff0ec:17 #010006:17 #4d5776:14 #2f344c:13 #abb3be:5. meanL 84, p5 0, p95 242, sat 34%.
- Caption: center 70.4%, "no GPS". The caption is larger than the others (about 75 px tall and wider glyphs).
- Shot: POV, hands (dark ink arm stubs) holding a phone. Key: night sky blue, star spikes (4-point flare). Practical: phone screen.
- Signs: "No GPS Signal", "Home", "Maple St", "4 Maple St, Springfield, OH 45501".
- Embedding: arms are plain thick dark-purple strokes with round hands, no outline of their own.

### 11_v2_cell_godrays
- Palette: #7191ab:18 #5d394b:16 #cac9c9:15 #462d3d:11 #e5e3e0:11 #b7ada9:11. meanL 138, p5 51, p95 222, sat 26%.
- Caption: center 70.7%, "prison". Height 39 (x-height word with no ascenders except "p"/"i" dot).
- Shot: medium-close, slightly high eye-level, normal lens. Hero face at (42%, 35%). Head about 300 px (est.). Outline about 12 px (est.).
- Key: bright window upper right, one hard-edged volumetric shaft crossing the floor and wall (white-blue, about 30% opacity); warm orange bounce from the hole.
- Atmosphere: god rays (shaft) plus gravel debris. Props about 12: bunk, shovel (labelled "D.O.C. GROUNDS"), cracked floor, rubble, orange cable.
- Face: half-lid brow, smirk. Pose: leaning on shovel. Headlamp band, topknot hair.
- Embedding: the shaft overlaps the head; floor cracks and rubble lie beside the feet; bunk occludes the arm.

### 12_v2_cross_section
- Palette: #dc914c:21 #d0b277:17 #b9c8d1:13 #9eb2c7:12 #644341:11 #ae7752:9. meanL 161, p5 49, p95 227, sat 41%.
- Caption: center 70.3%, "lead".
- Shot: wide cutaway, eye-level looking at a vertical slice, tele-ish. Hero tiny at (72%, 71%), head about 100 px (est.), outline about 4-5 px (est.).
- Key: sun from the right, blue sky. Practical: warm tunnel bulbs, sparkles.
- The cut faces have thick black ink contour outlines (soil layer edges about 5-6 px). This is the only frame where the set has inked outlines.
- Props about 40: bricks, shaft ladder, pebbles, buildings, steeple, bare trees. Sign: "PETE'S DINER" (illegible).

### 13_v2_popout_vault
- Palette: #656157:16 #af9c72:15 #ab8940:15 #23222c:14 #94866f:12 #4b4435:10. meanL 117, p5 33, p95 183, sat 36%.
- Caption: detector falsely hit the vault (62.5%); real center about 70.3%, "right".
- Shot: medium-close, slightly low, symmetric frame, normal lens. Face at (47%, 64%). Head about 290 px (est.). Outline about 10 px (est.).
- Key: warm gold from above and front; navy backdrop. Practical: none beyond gold sheen.
- Props about 15: vault door, gold floor seal, ladder cart, columns. Signs: "COBBLE FALLS SAVINGS & TRUST", "EST 1921".
- Face: ring eyes, open smiling mouth. Pose: popping out of a floor hole.
- Embedding: the character is partly occluded by the hole rim; the dark hole shadow wraps the head.

### 14_v2_canteen_spotlight
- Palette: #c2b3a4:16 #313b48:14 #585565:13 #424956:13 #a5968e:12 #1d2029:11. meanL 115, p5 27, p95 214, sat 21%.
- Caption: center 70.3%, "He can't spend" (sentence case, 3 words).
- Shot: medium three-shot, high 3/4 (about 30 degrees down), normal lens. Hero (center) at (50%, 42%). Heads about 210 px (est.). Outline about 8 px (est.).
- Key: one warm-white overhead spotlight pool on the floor with a soft edge; hard black blob shadows from stools and table.
- Props about 30: tables, stools, cards, cash, cells, lamps. Sign: purple TV "SPIN TO WIN" with "$$$".
- Faces: sunglasses and grin, round glasses with closed lids, scowl with mustache. Poses: sitting, holding cards.
- Embedding: shadows fall beyond the chairs; table legs overlap the characters' legs.

### 15_v2_corridor_sweat
- Palette: #5a354e:16 #586a8d:16 #9b9daa:13 #3b2c44:12 #cdced2:12 #404b6e:10. meanL 107, p5 49, p95 207, sat 31%.
- Caption: center 70.2%, "find".
- Shot: medium-close with a deep corridor, slightly wide lens, mild dutch. Hero face at (25%, 53%). Head about 270 px (est.); guards about 130 px. Outline about 11 px on the hero, about 6 px on the guards (est.).
- Key: cool bounce plus white window shafts at the far end; magenta-maroon floor with smudges. Atmosphere: lens flare blob, mist.
- Props about 20: bunks, cash on a bunk, shelf, bars, stool. Faces: sunglasses with teeth-grit and a sweat drop; angry guard.
- Embedding: the floor is magenta-tinted and the characters share that tint on legs; strong perspective scale drop.

### 16_v2_night_cell_glow
- Palette: #1b1e50:15 #353257:14 #3c1d35:13 #725a62:11 #d3c1b0:11 #0b113f:9. meanL 68, p5 17, p95 220, sat 49%.
- Caption: center 70.7%, "stares".
- Shot: medium, high 3/4 with a tilted camera, wide lens. Two characters. Bunk guy face at (34%, 24%), digger at (74%, 73%). Heads about 240 px and 215 px (est.). Outline about 9-10 px (est.).
- Key: cool moon shaft from the window (violet-white). Practical: orange glow from the hole (warm-orange with a bright core).
- Props about 15: bunk, noodle cup, cash stack, vent, window. Faces: bored half-lid; teeth-grit with money on the head.
- Embedding: the glow lights the digger from below (warm tint on the body and legs); the bunk guy gets a rim from the window.

### 17_v2_search_debris
- Palette: #a59a85:18 #524f53:18 #5f5e61:13 #9cb3a4:12 #212e3f:11 #d3d2c9:10. meanL 120, p5 40, p95 227, sat 24%.
- Caption: center 70.7%, "apart,".
- Shot: medium-wide, symmetric, eye-level, normal. Face at (58%, 48%). Head about 190 px (est.). Outline about 8 px (est.).
- Key: warm window light from the right and a ceiling fluorescent. Atmosphere: dust puff and rubble. Props about 20: bars (teal), bunk, vents, keypad, floor stencil "23". Sign: "C-123" plate.
- Face: angry brow, grit teeth, glasses. Pose: arms out, ripped mattress halves in the foreground.
- Embedding: foreground bars occlude the frame; a dark stick-figure shadow on the floor in front.

### 18_v2_guard_closeup
- Palette: #bcb49f:17 #a1a398:15 #5b292e:14 #32272e:14 #f6f2e2:13 #50595f:9. meanL 137, p5 32, p95 253, sat 25%.
- Caption: center 70.6%, "nothing".
- Shot: medium-close, eye-level. Face at (55%, 40%). Head about 340 px (est.). Outline about 14 px (est.). Rim light from the window on the left; blown window panels (p95 253).
- Props about 12: lunchbox (red plaid), bunk, calendar "NOVEMBER", posters. Face: sunglasses with orange-blue reflection, open smile, mustache.
- Embedding: character in front of the bunk; the lunchbox overlaps the leg and gives a visible occlusion order.

### 19_v2_cctv_room
- Palette: #eff5f4:15 #1d212d:13 #cbd9d8:13 #425e69:12 #3c3441:12 #897c7b:12. meanL 146, p5 29, p95 247, sat 22%.
- Caption: center 69.9% (rows 1296-1390), "guards".
- Shot: medium, low angle slightly, wide lens. Right guard face at (71%, 72%), left at (27%, 76%). Heads about 370 px and 330 px (est.), the largest in the set. Outline about 15 px (est.).
- Key: white fluorescent ceiling with big bloom at the top. Practical: monitors with a CCTV overlay.
- Signs: "CAM 24", "CELL BLOCK C - CELL 24", "REC", "11/19/2026 02:47:14.46", "CAM 19 BAYROOM", "CAM 03 SALLY PORT". Props: monitors, donut, mug, joystick, panel.
- Faces: dot eyes with open mouth (donut guard); sunglasses and mustache. Embedding: a scene frame is replayed on the monitor.

### 20_v2_xray_screening
- Palette: #334960:28 #c8cac6:21 #252e3d:11 #ecebdd:10 #c2b9a9:9 #989e9c:9. meanL 133, p5 38, p95 248, sat 27%.
- Caption: center 71.1% (rows 1324-1406), "rides". It overlaps the X-ray sign, so the stroke is needed.
- Shot: wide, frontal, flat eye-level, normal. Hero face at (69%, 57%); head about 165 px (est.), guard head about 190 px. Outline about 7 px (est.).
- Key: cool even office light; shadow stripes on the floor from a window.
- Props about 35. Signs: "LANE 2 STAFF SCREENING ALL BAGS ALL SHIFTS", "CURRENCY 97%", "X-RAY INSPECTION", "KEEP HANDS OUT OF THE TUNNEL", "CLEAR / SEARCH". Faces: smile with glasses; sunglasses and mustache.
- Embedding: the machine hides the characters partially; stripe shadows on the floor.

### 21_v2_street_payoff
- Palette: #c6c8c0:15 #eddfc8:14 #394157:13 #615861:12 #faf5e2:12 #b9a58e:11. meanL 170, p5 54, p95 251, sat 22%. Brightest frame.
- Caption: center 70.0%, "collect".
- Shot: wide, eye-level, low sun, normal. Hero face at (55%, 43%). Heads about 125 px (est.). Outline about 6-7 px (est.).
- Key: warm low sun from the right with long hard shadows from the building and tree; blue sky. Atmosphere: blossom tree, drifting green leaves, grain on the pavement.
- Props about 30: lunchboxes in stacks (cat, dino, baseball stickers), a gift bow, bare tree, lamp post, car, steeple. Faces: grins and sunglasses; Hawaiian shirts (the only colorful outfits).
- Embedding: characters stand behind the stack (occluded legs), tree shadow lands on the wall.

## Style constants measured across all 21
Estimates are marked; others are measured.
- Head diameter by shot size (est., px at 1080x1920): macro/close 340-370 (01, 05, 18, 19); medium-close 270-300 (11, 13, 15 hero); medium 210-240 (03, 04, 07, 14, 16); medium-wide 165-190 (17, 20); wide 100-130 (06, 12, 21). Median over all heroes about 225.
- Outline thickness (est.): about 4.5% of head diameter, so about 15 px on 340 px heads, about 9 px on 220 px heads, about 6 px on 130 px heads. Limbs: about 3% of the head diameter at near range, about 10 px at close range.
- Caption: horizontally centered at x=540. Vertical center 70.3% (median measured over 19 valid detections: 69.4% to 71.8%; 03 and 13 false-hit at 62.4/62.5% and were corrected visually). Ascender height about 52-53 px (range 39-77 with glyph differences; 77 is the large "no GPS"). Lowercase except "He can't spend" and the capitals "GPS". White fill, thick black stroke about 5 px, with a slight drop shadow. A bold geometric sans; lowercase with a double-storey "a" and a single-storey "g". Not one word every time: 3 of 21 are phrases (04, 14, 10).
- Recurring palette (hex, measured): ink #0a0204 to #13060f (outline darkest values read #040000 to #13060f; limbs read dark brown in lit areas, e.g. #281a1a in 16); head white #f9f2e7 to #ffffff in light, #dcdad8 to #efe5f2 in shade (the head is tinted by the environment, never pure white in dark scenes: #3d242e under a hat shadow); outfits: yellow #f5d135, orange #f2a362 / #ecaa70, purple #8d5cda, red #bd2f2e, guard grey #919ba4 / #8992a3. Environment families: space black-navy (#000014, #0b113f) with blue Earth (#6ba1c0, #e9f2f5) and indigo console (#2e3452, #5f679c); prison cool blue-grey wall (#7191ab, #586a8d) with magenta-maroon floor (#5d394b, #5a354e, #4d2a33) and cream block (#c8baa7); warm gold vault (#af9c72, #ab8940); sandy street (#eddfc8, #faf5e2); soil orange (#dc914c) and sand (#d0b277).
- Contrast range typical: p5 about 2-50 and p95 about 175-254. Dark scenes (05, 06, 08, 09): p5 0-14. Day scenes (11, 12, 14, 17, 21): p5 27-54, p95 214-251. Mean luminance 52-170 (median about 107). Mean saturation 21-58% (median about 32%).
- Light: one key plus a colored fill; the key colour is usually opposed to the fill (warm orange vs cool blue). Practical glows (cyan toilet, orange strips, hole glow, phone) are always emissive without lighting the inked character much, except 16.
- Embedding cues that recur: contact or cast shadows on the floor (04, 14, 17, 01), occlusion by foreground props (03, 05, 13, 18, 20, 21), colour tint of legs in coloured light (15, 16), rim light (18, 06), and set outlines only on cutaway surfaces (12).
- What never appears: outlines on walls, floors or props (set is painted and lit without inking except the cross-section 12 layer edges); characters with pupils (eyes are dots, rings or lines); characters with a nose; glow outlines or neon edges on the character; text on the characters other than patches/nametags; pure #fff in dark rooms.

## Disagreements with the written guide
- Outline 7 px at medium shot: partially confirmed. At medium-shot heads (210-240 px) my estimate is 8-9 px, at close range it is 14-16 px, and at wide range 5-7 px. 7 px matches only a head near 150-170 px. Treat 7 px as correct for medium-wide (20, 21) and too thin for 03/04/07/14. Better rule: about 4.5% of head diameter.
- Caption center at 70% height: confirmed. Measured 70.3% median; range 69.4-71.8% with false hits corrected.
- Caption font Poppins ExtraBold 74 px: plausible. The ascender height of 52-53 px matches roughly a 70-75 px font size. The glyph shapes are consistent with a geometric bold sans (Poppins ExtraBold or Montserrat). Not provable from the frames. Contradicting points: it is not always one word (04, 10, 14), and 10 uses a larger size (about 90 px est.).
- Head fill #fbfbf9: partly contradicted. The head white is #f9f2e7-#fcf9f3 in lit places (close to the guide), but it is environment-tinted elsewhere (#dcdad8, #efe5f2, #ddd9da). So the head material is lit, not flat; use a flat base of about #fbfaf5 and let the scene tint it.
- Ink #231a17: contradicted for outlines. The outline darkest pixels are near-black (#040000 to #13060f, about #0a0204). #231a17 is closer to the limb or body-stroke colour in lit scenes (#281a1a in 16, dark brown in 11). Use about #0a0204 for outlines and a lighter brown-black for limbs where they are lit.
- Caveat: head size, outline thickness, positions and counts are visual estimates; palette and luminance values are measured.
