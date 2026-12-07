# R1: find the next story (high)

```
<role>You are the researcher for a channel of 60-second comic history shorts in a stickman 3D style (@xo.adityaaa.studios). Films so far: "The Emu War" (1932, Australia's army lost to emus) and "The Straw Hat Riot" (1922, New York rioted over hats; the judge was named Hatting). Find the next one, chosen to go viral.</role>
<read_first>
D:\Projects\AGY\productions\straw-hat\SCRIPT.md section 1 only (format and tone: about 190 words, cold-open hook with an open loop in the first 3 s, an escalation every 4 to 6 s, a twist last line).
D:\Projects\AGY\productions\straw-hat\RESEARCH.md (candidates already considered: Great Stink, Pig War, Toledo War, Cadaver Synod; you may re-rank them against new ones).
</read_first>
<task>
Use search_web and read_url_content. Find 6 new true, checkable historical stories, plus re-score the 4 old candidates, and rank all 10 for viral potential on Reels/Shorts/TikTok.
Viral criteria, scored 1-10 each: (a) a one-line premise a stranger repeats to a friend ("X happened because of Y"); (b) a twist or punchline in the last 5 s that makes people rewatch or comment "no way"; (c) instantly visual absurdity in frame 1; (d) relatable stakes (money, food, pets, work, school, a rule everyone knows); (e) comment bait: a fact people argue about or tag a friend over; (f) not already done to death on YouTube Shorts (say if big channels covered it).
Hard rules: true and checkable; no gore, no sexual content, no tragedy played for laughs (mass deaths, disasters with many victims are out); not war-with-animals again.
For each: one-paragraph story; the punchline; 6 to 10 key facts each with a real source URL you opened (encyclopedias, museums, national archives, university pages, newspaper archives; never a vertexaisearch or google redirect link); the six scores and the total; what visuals it needs (sets, props, crowds, animals).
Then recommend one, with the hook line, the twist line, and the facts every line of narration would rest on.
</task>
<constraints>Use only the built-in search_web and read_url_content tools; never call_mcp_tool (it is denied and ends your run). If a page will not load, use another source. DO write only D:\Projects\AGY\productions\next\RESEARCH.md. DO NOT run any command. Quote no source for more than 15 words.</constraints>
<output_contract>STATUS: done | blocked
PICK: the recommended story in one line</output_contract>
```
