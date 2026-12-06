# R1: find the next story (medium)

```
<role>You are the researcher for a channel of 60-second comic history shorts in a stickman 3D style. The last film was "The Emu War" (1932, Australia's army lost to emus). Find the next one.</role>
<read_first>
D:\Projects\AGY\productions\emu-war\SCRIPT.md (the format, tone and length that worked: 196 words, a cold-open hook, a running joke, a twist last line)
D:\Projects\AGY\stickman-engine\films\emu-war\NAMES.md sections 2, 3 and 6 (what the engine can already show: sets outback, office-desk, desk-props, hall, harbour; stickman humans with hats and props; emus as a species; flocks; trucks; Lewis guns; boards, posters, newspapers, tallies, stamps)
</read_first>
<task>
Use search_web and read_url_content. Find 5 true, little-known-but-checkable historical stories that are absurd, visual and fit 60 seconds (one escalation, a punchline). Prefer stories that reuse what the engine already has (stickman humans, a farm or field, an office or parliament, a ship or harbour, one animal species that can be built like the emu) and need at most one new set and one new animal or object. Not war-with-animals again unless the angle is very different. Examples of the kind (check them, do not just copy): the Pig War of 1859 (San Juan Islands), the 1518 dancing plague, the Great Stink of 1858, the Cadaver Synod, the war of the Bucket.
For each candidate: one-paragraph story; the punchline; 6 to 10 key facts each with a source URL (prefer encyclopedias, museums, national archives, university pages); what the engine already has and what is new; a watchability score 1-10 with one sentence why.
Then recommend one, with a 37-shot rough beat list (one line per beat) and the facts that every line of narration would rest on.
</task>
<constraints>DO write only D:\Projects\AGY\productions\next\RESEARCH.md. DO NOT run any command. Quote no source for more than 15 words.</constraints>
<output_contract>STATUS: done | blocked
PICK: the recommended story in one line</output_contract>
```
