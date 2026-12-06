# SCRIPT: "The Straw Hat Riot" (60 s, true story, comic history)

Slug `straw-hat`. Voice: edge-tts en-US-AndrewNeural, rate +10 %, 188 timed words, 0.2 to 58.43 s (3.23 words/s). Files: `stickman-engine/films/straw-hat/audio/vo.wav`, `words.json`. Film ends at 58.9 s.

## 1. Narration (fact-checked, see section 4)

In 1922, New York went to war over a hat. And it ended in front of a judge with the worst possible name. Back then, straw hats were for summer only. After September fifteenth, Felt Hat Day, any stranger could knock yours off and stomp it flat. Newspapers printed warnings. It was tradition. But that year, the teenagers started two days early. On September thirteenth, a gang hit the factory workers of Mulberry Bend, stomping hat after hat. Then they tried it on the dockworkers. The dockworkers hit back. The brawl stopped traffic on the Manhattan Bridge. The next night, the gangs came back with sticks, a nail in the tip for hooking hats off heads. A mob of a thousand swept up Amsterdam Avenue. Even off-duty policemen lost their hats. Victims dragged boys to the station themselves. Seven were under fifteen, so police sent for their parents to punish them. It went on for eight days. Rioters were hauled into Night Court. Most paid a fine. The longest sentence was three days in jail. It came from the night court magistrate. His name? Peter Hatting. Real name. Look it up.

Structure (craft/REELS_CRAFT.md): frame-0 hook already in motion plus an open loop ("a judge with the worst possible name"); escalations every 4 to 6 s (tradition, two days early, Mulberry Bend, dockworkers, Manhattan Bridge, hooked sticks, mob of a thousand, off-duty cops, parents, eight days, Night Court); a reveal on the punchline name at 56.1 s and a final button ("Look it up.").

## 2. Cast

| id | who | defined in |
|---|---|---|
| `walter` | the victim, an office clerk: suit, tie, collar, strawhat, sidepart, moustachecurl | DESIGN.md |
| `teen1` | gang leader: flatcap, braces, tuft hair, carries `hookstick` | DESIGN.md |
| `teen2`, `teen3` | gang: flatcap, braces / collarv | DESIGN.md |
| `docker` | dockworker: burly, strawhat, braces, `sleeves`, walrusmoustache | DESIGN.md |
| `offcop` | off-duty policeman: strawhat, coat, badge | DESIGN.md |
| `sergeant` | desk sergeant: `copcap`, coat, buttons, badge, walrusmoustache | DESIGN.md |
| `father` | a parent: flatcap, braces, walrusmoustache | DESIGN.md |
| `hatting` | Magistrate Peter A. Hatting: `robe`, greysidepart, roundglasses | DESIGN.md |
| `crowd` | 1 to 1000 instanced stickmen | DESIGN.md |

## 3. Shot list (35 compositions)

Times: a shot starts 3 frames before its first word (shot 1 at 0). Sets: `street` (zones: `bend`, `docks`, `avenue`, `station`; light `street-day`, `street-dusk`, `street-night`), `desk-props` (`newspaper`, `calendar`), `office-desk` (`stamp`), `hall` (`bannerText` `"NIGHT COURT"`, `nameplate` `"MAGISTRATE PETER A. HATTING"`). Transitions: mostly `continuous` moves and 8-frame `dissolve`s, `whip` 6 on energy, `wipeForeground` 6 on inserts, and one hard `cut` on `"Peter"`.

| # | First word | Words | Picture | Size, lens | Move | In |
|---|---|---|---|---|---|---|
| 1 | In | In 1922, | Hook (`street-day`, `bend.centre`): `walter` (`wide` eyes, `grimace`) mid-stride as `hatKnocks` sends his `strawhat` flying toward the lens; `teen1` (`swingstick`, `smirk`) behind him mid-swing with `hookstick`; crushed `strawhat`s (`hats` `pile`) on cobbles | MCU low, 35 mm | `pushIn` + `orbit` | `open` |
| 2 | New | New York went to war over a hat. | `street` (`street-day`, `bend.centre`): `walter` (`grabhead`, `worried` brows, `o` mouth) ringed by `teen1`, `teen2`, `teen3` (`stomp`, `grinteeth`); `hats` `fly` tossing straw hats skyward | WS high, 28 mm | `crane` up and back | `continuous` |
| 3 | And | And it ended in front of a judge | `hall` (`canteen-spotlight`, `hall.lectern`, `bannerText` `"NIGHT COURT"`): `hatting` (`gavel`, `squint` eyes, `flat` brows) slams `gavel` (`slam`) on the lectern beside a `strawhat` | MS low, 35 mm | `pushIn` | `whip` 6 |
| 4 | with | with the worst possible name. | `hall` (`hall.lectern`): the lectern top as `hatting`'s `gavel` drops into frame; the `nameplate` stays out of frame until shot 33 | INS, 85 mm | `snapZoom` | `continuous` |
| 5 | Back | Back then, straw hats were for summer only. | `street` (`street-day`, `avenue.centre`): `walter` (`tiphat`, `happy` eyes, `smirk`) and `offcop` (`walk`, `happy` eyes) stroll in warm sun; `crowd` (`mill`) tips hats; one `strawhat` arcs high (`hats` `fly`) | MWS, 35 mm | `truck` along curb | `dissolve` 8 |
| 6 | After | After September fifteenth, Felt Hat Day, | `desk-props` (`exterior-sunny`, `item.centre`): `calendar` reading `"SEPT 15"` with a `strawhat` resting on the corner | INS, 85 mm | `pushIn` + 2 deg roll | `dissolve` 8 |
| 7 | any | any stranger could knock yours | `street` (`street-day`, `bend.corner`): `teen2` (`leaps`, `smirk`) swats `walter`'s `strawhat` off (`hatKnocks`); `walter` (`wide` eyes, `sweatdrop`, `o` mouth) | WS, 28 mm | `whip` into `pushIn` | `wipeForeground` 6 |
| 8 | off | off and stomp it flat. | `street` (`street-day`, `bend.corner`): `teen2` (`stomp`, `grinteeth`, `impacts`) stomps `walter`'s `strawhat` flat (`hatKnocks` `stomp: true`) on the cobbles | MCU low, 50 mm | `snapZoom` on stomp | `continuous` |
| 9 | Newspapers | Newspapers printed warnings. | `desk-props` (`exterior-sunny`, `item.centre`): `newspaper` (`spin`) lands on desk; `headline` `"FELT HAT DAY: PUT AWAY YOUR STRAW"` | INS, 85 mm | `pushIn` + roll | `dissolve` 8 |
| 10 | It | It was tradition. But that year, | `street` (`street-day`, `bend.cart`): `walter` (`shrug`, `raised` brows, `line` mouth) tips his `strawhat` (`tiphat`); behind him `teen1`, `teen2`, `teen3` (`squint` eyes, `smirk`) creep around `bend.corner` past `hats` `pile` | WS, 28 mm | `pullOut` | `wipeForeground` 6 |
| 11 | the | the teenagers started two days early. | `street` (`street-day`, `bend.centre`): `teen1` (`run`, `angryv` brows, `openshout`) leads `teen2` and `teen3` (`run`, `cheer`) charging forward, swinging `hookstick` (`swingstick`); `hats` `fly` | MS low, 28 mm | `track` backward | `whip` 6 |
| 12 | On | On September thirteenth, | `desk-props` (`exterior-sunny`, `item.centre`): `calendar` (`flip`) tears off `"SEPT 15"` to `"SEPT 13"` | INS, 85 mm | `snapZoom` on flip | `dissolve` 8 |
| 13 | a | a gang hit the factory workers | `street` (`street-day`, `bend.door`): outside `"SHIRT FACTORY"`, `teen1` and `teen2` (`punch`, `swingstick`) ambush `walter` and `crowd` (`brawl`); straw hats pop into the air (`hats` `fly`) | WS, 28 mm | `whip` into `pushIn` | `whip` 6 |
| 14 | of | of Mulberry Bend, | `street` (`street-day`, `bend.centre`): `walter` (`grabhead`, `wide` eyes, `grimace`) ducks as `hats` `fly` past `bend.cart` and fire escapes | MS, 40 mm | `orbit` | `continuous` |
| 15 | stomping | stomping hat after hat. | `street` (`street-day`, `bend.centre`): `teen3` (`stomp`, `grinteeth`, `impacts`) crushes a `strawhat` onto a growing `hats` `pile` | CU low, 50 mm | `crane` down to pile | `continuous` |
| 16 | Then | Then they tried it on the dockworkers. | `street` (`street-day`, `docks.pier`): `docker` (`armscrossed`, `squint` eyes, `walrusmoustache`, `sleeves`) stands by crates; `teen1` (`swingstick`, `smirk`) reaches for `docker`'s `strawhat`; `hats` `pile` on pier | MWS, 35 mm | `pushIn` | `dissolve` 8 |
| 17 | The | The dockworkers hit back. | `street` (`street-day`, `docks.centre`): `docker` (`punch`, `angryv` brows, `openshout`, `impacts`) decks `teen1` (`leaps`, `wide` eyes, `o` mouth); `teen1`'s `flatcap` and `hats` `fly` skyward | CU, 35 mm | `whip` + shake | `whip` 6 |
| 18 | The | The brawl stopped traffic | `street` (`street-dusk`, `bridge.road`): `car` (`brake`, `honk`) skids to a stop as `crowd` (`brawl`) spills across the road; `hats` `fly` | MS, 35 mm | `track` with `car` | `continuous` |
| 19 | on | on the Manhattan Bridge. | `street` (`street-dusk`, `bridge.car`): `crowd` (`brawl`) swarming around the stopped `car` before the Manhattan Bridge towers; `hats` `fly` over the span | XWS high, 24 mm | `crane` up and back | `continuous` |
| 20 | The | The next night, the gangs came back | `street` (`street-night`, `avenue.far`): sodium-orange lamp pools; `teen1`, `teen2`, `teen3` (`walk`, `squint` eyes) stride out of the dark with `hookstick`s; `hats` `pile` under lamppost | MS low, 35 mm | `pushIn` | `dissolve` 8 |
| 21 | with | with sticks, a nail in the tip | `street` (`street-night`, `avenue.lamp`): tight on `teen1`'s `hookstick` raised under the lamp, nail hook glinting; `teen1` (`smirk`, `oneup` brow) behind, `hats` `pile` below | INS, 85 mm | `orbit` | `continuous` |
| 22 | for | for hooking hats off heads. | `street` (`street-night`, `avenue.centre`): `teen1` (`swingstick`, `grinteeth`) hooks `walter`'s `strawhat` (`hatKnocks`) off his head as `walter` (`wide` eyes, `o` mouth) ducks | MCU, 50 mm | `whip` + `pushIn` | `whip` 6 |
| 23 | A | A mob of a thousand swept up Amsterdam Avenue. | `street` (`street-night`, `avenue.centre`): `crowd` (`count: 1000`, `surge` toward `avenue.sign` `"AMSTERDAM AV"`) fills the avenue; `hats` `rain` through the lamplight | XWS high, 24 mm | `crane` over mob | `dissolve` 8 |
| 24 | Even | Even off-duty policemen lost their hats. | `street` (`street-night`, `avenue.lamp`): `offcop` (`grabhead`, `wide` eyes, `angryv` brows, `grimace`) watches his `strawhat` fly off (`hatKnocks`); `crowd` (`brawl`) behind | MS, 40 mm | `pushIn` | `whip` 6 |
| 25 | Victims | Victims dragged boys to the station themselves. | `street` (`street-night`, `station.steps`): `docker` (`walk`, `angryv` brows) hauls `teen2` (`grimace`, `worried` brows) up `station.steps` toward `station.door` under `"POLICE"`; `hats` `pile` on steps | WS, 28 mm | `truck` up steps | `dissolve` 8 |
| 26 | Seven | Seven were under fifteen, | `street` (`street-night`, `station.door`): `teen2` and `teen3` (`grabhead`, `worried` brows, `sweatdrop`) shrink before `sergeant` (`sternpoint`, `copcap`); bent `strawhat` (`hats` `pile`) on step | MCU high, 50 mm | `pushIn` | `continuous` |
| 27 | so | so police sent for their parents to punish them. | `street` (`street-night`, `station.steps`): `father` (`sternpoint`, `angryv` brows, `openshout`, `walrusmoustache`) scolds `teen2` (`worried` brows, `grimace`); `sergeant` (`armscrossed`, `smirk`) watches; `hats` `pile` by lamp | MWS, 35 mm | `pullOut` | `continuous` |
| 28 | It | It went on for eight days. | `desk-props` (`exterior-sunny`, `item.centre`): `calendar` (`flip`) tears rapidly from `"SEPT 13"` to `"SEPT 20"` | INS, 85 mm | `pushIn` + 2 deg roll | `dissolve` 8 |
| 29 | Rioters | Rioters were hauled into Night Court. | `hall` (`canteen-spotlight`, `hall.benches`, `bannerText` `"NIGHT COURT"`): `sergeant` (`walk`) marches `teen1`, `teen2`, `teen3` (`worried` brows, `grimace`) past `hall.benches` toward `hall.lectern` | WS, 28 mm | `crane` down to dock | `dissolve` 8 |
| 30 | Most | Most paid a fine. | `office-desk` (`exterior-sunny`, `desk.stamp`, `paperTitle` `"NIGHT COURT"`, `stampText` `"FINED"`): `stamp` (`slam`) slams `"FINED"` onto the court sheet | INS, 85 mm | `snapZoom` on slam | `dissolve` 8 |
| 31 | The | The longest sentence was three days in jail. | `hall` (`canteen-spotlight`, `hall.lectern`, `bannerText` `"NIGHT COURT"`): `hatting` (`sternpoint`, `angryv` brows, `openshout`) points at `teen1` (`wide` eyes, `sweatdrop`, `o` mouth) below the bench | MWS low, 35 mm | `orbit` | `dissolve` 8 |
| 32 | It | It came from the night court magistrate. | `hall` (`canteen-spotlight`, `hall.speaker`): `hatting` (`gavel`, `squint` eyes, `flat` brows) raises the `gavel` high and slams (`slam`) onto `hall.lectern` | MCU low, 50 mm | `pushIn` | `continuous` |
| 33 | His | His name? | `hall` (`canteen-spotlight`, `hall.lectern`, `nameplate` `"MAGISTRATE PETER A. HATTING"`): tight on the brass `nameplate` on the lectern front | CU, 85 mm | `pushIn` | `continuous` |
| 34 | Peter | Peter Hatting. Real name. | `hall` (`canteen-spotlight`, `hall.speaker`): `hatting` (`stand`, `squint` eyes, `flat` brows, `line` mouth, `roundglasses`, `greysidepart`) deadpan into lens | CU, 50 mm | `pushIn` + 1 deg roll | `cut` |
| 35 | Look | Look it up. | `hall` (`canteen-spotlight`, `hall.speaker`): still-moving `hatting` (`squint` eyes, `flat` brows, `smirk`) as one `strawhat` drops into frame (`hats` `rain`) onto `hall.lectern` | CU, 50 mm | `pullOut` | `continuous` |

## 4. Fact basis per line (RESEARCH.md and Wikipedia "Straw Hat Riot")

- **"In 1922, New York went to war over a hat."**: The Straw Hat Riot took place in New York City in September 1922 over men wearing straw boater hats.
- **"And it ended in front of a judge with the worst possible name."**: Arrested rioters were brought before Magistrate Peter A. Hatting in Night Court.
- **"Back then, straw hats were for summer only. After September fifteenth, Felt Hat Day, any stranger could knock yours off and stomp it flat. Newspapers printed warnings. It was tradition."**: Unwritten social custom restricted straw boaters to May 15 ("Straw Hat Day") through September 15 ("Felt Hat Day"); newspapers reminded men to switch hats, and youths traditionally knocked off and crushed stray boaters after the deadline.
- **"But that year, the teenagers started two days early. On September thirteenth, a gang hit the factory workers of Mulberry Bend, stomping hat after hat."**: Trouble began on September 13, 1922—two days early—when a gang of youths attacked factory workers in Mulberry Bend, Manhattan, grabbing and stomping their straw hats.
- **"Then they tried it on the dockworkers. The dockworkers hit back. The brawl stopped traffic on the Manhattan Bridge."**: When youths targeted dockworkers near the waterfront, the dockworkers fought back, sparking a brawl that halted traffic on the Manhattan Bridge.
- **"The next night, the gangs came back with sticks, a nail in the tip for hooking hats off heads."**: On September 14, gangs returned armed with sticks fitted with nails at the tips to hook hats off heads.
- **"A mob of a thousand swept up Amsterdam Avenue. Even off-duty policemen lost their hats."**: A mob estimated at a thousand youths swept up Amsterdam Avenue; even off-duty policemen had their hats knocked off.
- **"Victims dragged boys to the station themselves. Seven were under fifteen, so police sent for their parents to punish them."**: Victims brought youths directly to police stations; because seven arrested boys were under fifteen, police summoned their parents to administer punishment.
- **"It went on for eight days. Rioters were hauled into Night Court. Most paid a fine. The longest sentence was three days in jail."**: The disturbances lasted eight days; scores of rioters were hauled into Night Court, where most were fined and the longest sentence handed down was three days in jail.
- **"It came from the night court magistrate. His name? Peter Hatting. Real name. Look it up."**: Magistrate Peter A. Hatting presided in Night Court and handed down the sentences (also declaring a man had the right to wear his straw hat even in a January snowstorm).

## 5. New names used (not in `NAMES.md`, all in `DESIGN.md`)

- **Cast IDs**: `walter`, `teen1`, `teen2`, `teen3`, `docker`, `offcop`, `sergeant`, `father`, `hatting`, `crowd`
- **Set & anchors**: `street`, `bend.centre`, `bend.door`, `bend.corner`, `bend.cart`, `docks.centre`, `docks.pier`, `bridge.road`, `bridge.car`, `avenue.centre`, `avenue.far`, `avenue.sign`, `avenue.lamp`, `station.door`, `station.steps`
- **Light presets**: `street-day`, `street-dusk`, `street-night`
- **Hats / extras / held props**: `copcap`, `robe`, `sleeves`, `hookstick`
- **Poses**: `walk`, `run`, `stomp`, `punch`, `swingstick`, `grabhead`, `tiphat`, `cheer`, `gavel`, `sternpoint`
- **Actor action**: `hatKnocks`
- **Props & anims**: `crowd` (`mill`, `surge`, `brawl`), `hats` (`fly`, `rain`, `pile`), `car` (`brake`, `honk`), `calendar` (`flip`), `gavel` (`slam`)
- **SetOpts**: `nameplate`
