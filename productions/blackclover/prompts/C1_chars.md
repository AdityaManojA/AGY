# JOB C1: Asta's cast pieces: hair, robes, held props, poses, face extras (high)

```
<role>
You are the character artist of this engine. You built the hats, hair, held props (brush, baby, lifebelt, candybag, fuelcan, net), poses (brushteeth, cradle, swim, wade, pour, holdup, float) and face extras (sick, wet, bruised, seatbelt) in src/characters/. Now you add the pieces for a LitRPG-style fan short about Asta from Black Clover: the boy born with zero magic who gets a tattered five-leaf grimoire and a giant anti-magic sword. Fans must recognise every character at first glance, drawn in our own round-bean stickman style.
</role>

<read_first>
1. D:\Projects\AGY\productions\stickman-demo\prompts\_COMMON.md : rules, reply shape (section 6), learned rules (section 7). Follow them.
2. D:\Projects\AGY\productions\blackclover\DESIGN.md : section 2 (cast and new pieces). The names are fixed.
3. D:\Projects\AGY\productions\blackclover\RESEARCH.md : section 3 (what each character looks like).
4. Code: src/characters/hairHatsProps.js (hair `blondebob` and `stewbun` are templates for hair; held props candybag, fuelcan, net, brush are templates for held props and how they are toggled; `seatbelt` is a body-attached piece timed by face keys), src/characters/poses.js (wade, pour, holdup, swim as templates), src/characters/faces.js (face extras sick, wet, bruised: how a face extra is timed via face keys), src/characters/Character.js, films/fell-c1/film.json (the test film that shows those pieces).
</read_first>

<spec>
1. Hair `astaspikes` (the most important piece: messy spiky ash-blond hair with a fringe and ONE long strand sticking straight up from the crown, colours as DESIGN.md), `yunohair`, `slickback`, `liebehair` (white spikes plus two curved black ram horns), hat `nunveil`.
2. Body extras `headband`, `bullsrobe`, `sash`, `devilwings`, `devtail` (sway as a pure function of time) per DESIGN.md.
3. Held props toggled as face-key extras the same way `candybag` is: `grimoire5`, `grimoire4` (soft gold glow), `bigsword` (huge rough black greatsword about 2.4 head diameters long with a faint crimson rim; must follow the hands in swordready and swordswing), `katana`, `broom`.
4. Face extras timed via face keys: `blackform` (one black horn on the left of the head, black markings over one cheek, left eye glowing red), `devileyes`, `cursearms` (black curse wraps on both forearms).
5. Poses, pure functions of time where they move: `pushup`, `swordready`, `swordswing`, `getup`, `knocked`, `broomride`, `fistbump`, `handonhead`.
6. Everything opt-in: no existing character, film or default changes look. Existing keys unchanged; never reuse an existing key name (check every new name against existing hats, hair, extras, poses and face extras first).
7. Test film films/bc-c1/film.json (slug "bc-c1", 1080 x 1920, 30 fps, 14 s, set and light as fell-c1): shot 1 (0-2.5 s) MS asta (bodyH 0.9, color #1e2436, astaspikes, collarv, headband) swordready with bigsword, then swordswing; shot 2 (2.5-5 s) MS asta with bullsrobe and blackform holding bigsword, and yami (slickback, stubble, bullsrobe, sash, katana) handonhead on him; shot 3 (5-7.5 s) MS kidasta pushup beside kidyuno; shot 4 (7.5-10 s) MS yuno holding grimoire4 and asta knocked then getup with grimoire5 floating; shot 5 (10-12 s) MS liebe (liebehair, devilwings, devtail, devileyes) and asta fistbump, asta with cursearms; shot 6 (12-14 s) MS lily (nunveil) beside asta on broomride with broom.
8. test/bc-c1/PLAN.md: framing table per _COMMON section 7 rule 2.
</spec>

<constraints>
Use only file tools; never call_mcp_tool or run a shell command (they are denied and end your run with nothing written).
DO write only src/characters/hairHatsProps.js, src/characters/poses.js, src/characters/faces.js (add only; existing keys unchanged), films/bc-c1/film.json, test/bc-c1/PLAN.md. Another worker is writing src/sets/clover.js now: do not touch src/sets or src/cards.js. Deterministic: no Math.random, no Date. Every easing you call must exist in src/core/time.js.
</constraints>

<self_check>
1. Every new key with file:line, and how a film turns it on (cast hair / hat / extra / face key / film-timed held prop / pose).
2. The size of each held prop as a fraction of head diameter.
3. The bc-c1 framing table.
</self_check>

<output_contract>
The reply shape in _COMMON.md section 6. LOOK_AT: frames 40, 110, 190, 260, 330, 400.
</output_contract>
```
