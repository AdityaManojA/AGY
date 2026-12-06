# Cutting token use: agy first, then Claude

Written 2026-12-07, from the stickman-demo run (`productions/stickman-demo/LOG.md`) plus five measured probe calls. Measured numbers are marked **[M]**; claims from forum posts are marked **[forum]** and are not confirmed by Google's docs.

## 1. What the run actually cost

| Job | Counted tokens (`total_tokens`) | Uncached input | Output (of which thinking) | Cache reads (not in total) |
|---|---|---|---|---|
| P0 probe (low) | 27k | 27k | 0.6k | 44k |
| J1 engine core | 124k | 87k | 38k (19k) | 673k |
| J2 characters (high) | 305k | 209k | 96k (58k) | 1,668k |
| J3 sets | 204k | 150k | 54k (18k) | 1,592k |
| J4 camera | 155k | 118k | 36k (20k) | 811k |
| J5 film | 202k | 170k | 32k (23k) | 801k |
| J6 audio | 105k | 80k | 24k (10k) | 384k |
| F1-F4, I1 (fixes, integration) | 582k | 474k | 108k | 2,129k |
| **Total, 12 calls** | **1.70M** | | | **~8.2M** |

**[M]** The 5-hour window went from 72 % to 34 % and the weekly from 93 % to 84 % on this. Roughly **1 % of the 5-hour window = 45k counted tokens; 1 % of weekly = 190k.** How cache reads weigh in is not published; one forum analysis says they weigh much less than uncached input **[forum]**.

What the numbers say:
- **Uncached input is 70 to 85 % of every job.** Reading, not writing, is the cost.
- **About 22k tokens of every call is fixed overhead [M]**: a one-word "OK" reply cost 22,068 input tokens.
- **Fix rounds were a third of the bill (582k of 1.70M).**
- **Thinking was over half of output** on the high-tier job (58k of 96k).

## 2. Probe results (low model, "reply OK, no tools") [M]

| Variant | Input tokens | Note |
|---|---|---|
| Default | 22,068 | baseline |
| `--disable-slash-commands` | 21,290 | saves ~780 input and the thinking (skills index not loaded) |
| `--add-dir D:\Projects\AGY\Inbounds` | 22,077 | adding a folder costs nothing until files are read |
| `--effort low` | 22,064 | no effect on a trivial call |
| Resume an old conversation (`--conversation <id>`), one-line question | 67,972 | **3x a fresh call**: the old context is re-sent and the cache had expired |

MCP servers are cheap here: agy reaches them through one generic `call_mcp_tool`, not one schema per tool. The fixed 22k is mostly agy's own system prompt and 18 built-in tool schemas, plus `~/.gemini/GEMINI.md` (7.3 KB, about 2k tokens).

## 3. agy levers, biggest first

| # | Lever | Expected saving | How |
|---|---|---|---|
| 1 | **Prevent fix rounds** | up to ~30 % of a run (fixes were 582k) | Every look requirement gets a number the gate measures (luma, px, % of hue band, head px). Framing is computed in a table, never guessed. Say "keep X registered" when replacing shared pieces. All of it is in `3D-Styles-Pack/stickman-3d-style/FAILURE_LOG.md`: put those rules into the first prompt, not the fix |
| 2 | **Give each job a pre-cut brief instead of whole docs** | ~10-15k uncached per job, multiplied by every tool step that re-reads context | Prompts said "read section 2.5" but agy reads whole files (STYLE_SPEC 12.6 KB, REELS_CRAFT 17 KB, CONTRACT 11 KB, CAMERA_LANGUAGE 11 KB, SCRIPT 8.5 KB). Paste only the needed sections into one `brief_<job>.md` (or inline them under 30k characters). Claude can cut these cheaply |
| 3 | **Keep code files small and indexed** | large on integration jobs (J5 read 10 source files, harbour.js is 27 KB) | Contract rule: no source file over ~400 lines; each module exports a short `index` of names (anchors, poses, moves) the film job reads instead of the module |
| 4 | **Medium, not high; low for mechanical fixes** | J2 on high: 305k with 58k thinking; comparable medium jobs 155-205k. F1 on low: 39k | Reserve high for one job per run at most, or none |
| 5 | **Never resume a cold conversation** | resume cost 68k vs 22k fresh | A fresh, focused fix job with the exact error beats `-r <id>` once a few minutes have passed. Forum telemetry puts the implicit cache life at about 5 minutes **[forum]** |
| 6 | **Batch tiny jobs** | 22k fixed per call | P0-sized checks and one-line fixes go together in one call |
| 7 | **`--disable-slash-commands` on every headless job** | ~0.8k per call plus thinking | Add to `launch.sh` and `agy-run.sh`. Safe: headless jobs don't use skills |
| 8 | **Trim `GEMINI.md` for headless runs** | ~2k per call (~9 % of the fixed cost) | It holds the imported Claude setup. Keep a short version for workers; only you can approve editing it |
| 9 | **Ask for less output** | output is 15-30 % | The reply shape is already compact. Don't ask for long plans in `test/*/PLAN.md` |

Not worth it: `--effort` (no measured change), removing MCP servers (not loaded per tool), skipping `--add-dir` (free).

A trade-off worth testing: **letting agy run `node tools/capture.mjs` in the engine folder.** It would see its own framing and skip rounds like F4 (161k), but every image it looks at adds input. It needs a permission rule you add yourself. Test it once on a single job before adopting it.

## 4. Claude levers

Claude's cost here was orchestration: reading agy's replies, looking at contact sheets and running gates.

| Lever | How |
|---|---|
| Measure before looking | Numbers (luma, hue share, head px, frame diffs) cost a few hundred tokens; a contact sheet costs ~1.5k as an image. Look only when the numbers pass or don't explain a failure |
| Smaller sheets | Contact sheets at 2,000+ px wide are downscaled anyway. Make them at most ~1,500 px wide |
| Read the tail of agy replies | Print STATUS, CHECKS and NEEDS, not the whole reply or the JSON |
| Haiku for the render loop | Render, measure, return the numbers or the exact error. Claude only gets the result. Only for steps with a mechanical pass or fail |
| Keep prompts in files | Already done. Write each prompt once, launch by path, never paste it into chat |
| No re-reads | Files Claude wrote or just edited don't need reading back |

## 5. Applied 2026-12-07

1. `--disable-slash-commands` is in `productions/launch.sh` and `~/.claude/scripts/agy-run.sh`.
2. The FAILURE_LOG rules are section 7 of `productions/stickman-demo/prompts/_COMMON.md`, so every job reads them before it starts.
3. `craft/make_brief.py` cuts named sections into one brief per job. Example: `python -I craft/make_brief.py runs/<run>/briefs/j2.md "3D-Styles-Pack/stickman-3d-style/STYLE_SPEC.md#2.5"`. For J2 that is 3.8 KB instead of the whole 12.6 KB spec. In the job's `<read_first>`, list the brief instead of the whole docs.
4. Still open, your call: a short `GEMINI.md` for headless workers.

## 6. Round 2: the 60 s Emu War run (second account) [M]

### 6.1 How we run it now
1. Claude writes the script, shot list and design docs, then cuts a **brief** per job (`craft/make_brief.py`, only the sections that job needs).
2. agy builds the engine in parallel jobs, **at most 3 at once**, each owning its own files.
3. After every job: `node --check` on all `src` files, then a few verify frames, then a contact sheet (one image, about 1.5k Claude tokens) plus full-res crops of every readable text and face.
4. One **indexer job (X1)** writes `NAMES.md`, every legal key, anchor, prop, animation and sfx with file:line, so film jobs read one card instead of about 17 source files.
5. The film is assembled in **two parallel halves** (A: shots 1-20 plus the header, B: 21-37), joined and seam-checked by `merge.py`.
6. Fixes: medium for multi-shot framing, **low model + `--effort low` for one-spot fixes**, with `read_first` limited to a line range. Fix jobs write only replacement shots to their own file (`fix_a.json`, `fix_b.json`), so parallel fixers cannot clobber each other and output stays small.
7. Tiny data faults the validator spells out (a seam camera off by 6 cm) are patched by Claude in film.json with the validator's own numbers; engine code is always agy's.

### 6.2 Per job
| Job | Tier | Counted tokens | Note |
|---|---|---|---|
| E1 characters (emu, cast) | medium | 159,502 | vs J2 305k (high) in run 1 |
| E2a outback set | medium | 204,285 | |
| E2b inserts | medium | 159,386 | |
| E3 audio (march style) | medium | 121,053 | |
| F5 syntax (duplicate const) | low, effort low | 38,454 | |
| F6 validator key | low, effort low | 26,970 | |
| F7 set fixes | medium | 187,592 | |
| F8 character fixes | medium | 142,740 | |
| X1 name index | low | 173,718 | input 163k, thinking only 2.7k; one-off, reused by every later job |
| A film shots 1-20 + header | medium | 151,950 | |
| B film shots 21-37 | medium | 159,174 | |
| F9 ink splats | low, effort low | 36,924 | |
| F10 stamp text fit | low, effort low | 27,404 | read 25 lines; 5k over the 22k floor |
| G1 framing fix, shots 7-17 | medium | 163,947 | wrote only replacement shots to fix_a.json |
| G2 framing fix, shots 22-36 | medium | 164,893 | found the flock time-base engine bug |
| F11 flock time base | low, effort low | 38,129 | fixed missing emus in late shots |
| G3 shots 11, 27 | low, effort low | 72,208 | round 2 on the same faults; finished by Claude data edits |
| AUD read-only engine audit | medium | 200,883 | 22 findings; verified by Claude, 19 kept |
| AUD fix 2-4 + timeline test | low, effort low | 54,112 | |
| AUD export validateFilm | low, effort low | 28,848 | |
| G4 reviewer faults, shots 1/16/35/37 | medium | 148,124 | half-fixed; Claude finished with placement numbers |
| **Film total (E1 to G4, excl. audit)** | | **2,176,453** | 60 s film, 18 calls; run 1 was 1,704,346 for 13 s (12 calls): 4.6x the film for 1.28x the tokens |

### 6.3 What the numbers say
- **Film assembly scaled well.** Run 1: J5 built 13 s for 202k. Run 2: A+B built 60 s (37 shots) for 311k, so **4.6x the film for 1.5x the tokens**. The index (X1) and briefs did that; X1's 174k is paid once per engine version.
- **Small fixes are at the floor.** Low model + effort low + a line-range `read_first` costs 27-38k, against 39k-162k for run-1 fixes. Anything above about 30k on a one-spot fix means the prompt let agy read too much.
- **`--effort low` mostly kills thinking**: X1 thought 2.7k against 20-30k on medium jobs.
- **Syntax pre-check saved a render loop.** One `node --check` found the duplicate `const geo` that made every film time out; the fix cost 38k instead of a medium debug round.
- **The recurring fault is framing, not code.** Every visual fault this run was a camera or placement number (text cut at the frame edge, a post in front of the lens, a flock that runs out of frame in its first second). The rules R1-R5 in `productions/emu-war/prompts/_G_common.txt` (text fit computed from FOV, line-of-sight list, flock-in-frustum at first/mid/last frame, seam = rendered state including drift) go into `_COMMON.md` section 7 so the first film pass gets them right.
- **Seam fault pattern:** both film jobs copied the previous shot's planned `to` camera, while the validator compares the rendered state including drift. Two seams were off by 6-8 cm. Rule R4 fixes it at the source.

### 6.3b Last-mile lesson
- After two agy rounds on a framing fault, placement numbers (actor offset, camera target, orbit size, a flock area) were faster and cheaper for Claude to tune from renders: each try cost one 3-frame render. A reviewer subagent with no context (Sonnet, about 90-100k Claude tokens per pass) found 4 faults the orchestrator had missed, all in shots never flagged before. Keep both: agy for code, a fresh reviewer for the final cut.

### 6.4 Next cuts, ranked (from this run plus `research/token_reduction_round2.md`)
1. **Put R1-R5 in `_COMMON.md`** so framing is right the first time. Fix rounds were a third of run 1's bill, and the G jobs are this run's biggest avoidable cost.
2. **One agy process per fix chain** (`--output-format stream-json`, one prompt per turn while the cache is warm). The docs example shows turn 2 sending 278 new tokens against 30k cached. Untested here; try it on the next fix chain. A cold resume still costs 68k, so only back-to-back.
3. **Numeric gates before images:** dump per-shot camera, subject bounding box, text-block bounds in screen px and flock-in-frame % as JSON from the renderer, and send agy only the failing lines. Most of this run's faults would have been caught without a picture.
4. **Regenerate `NAMES.md` by script** after each engine job instead of an agy call (174k to near 0), using exports and the validator's key lists.
5. **A/B probe `--agent` against default** once (about 50k), since one vendor post claims custom agents cost 4x quota. We use the default agent, so this is a check, not a change.
6. **Run `/context` once in interactive agy** to see what makes up the 22k fixed cost before deciding on a short `GEMINI.md`.

### 6.5 Research coverage
GitHub, docs and blogs were searched by a research subagent, with sources in `research/token_reduction_round2.md`. **Reddit could not be reached:** automated fetches were refused, and the built-in browser blocks reddit.com for safety. No claim here rests on Reddit.

### 6.6 Applied after round 2 [M]
- **One agy process per chain works.** `~/.claude/scripts/agy-chain.py` (skill repo `scripts/agy-chain.py`) sends each prompt as a stream-json turn. Measured: turn 1 counted 22,312, turn 2 counted 2,135 (20,261 from cache).
- **Tools chain:** T1 framecheck 154k, its gate-fix turn 21k, T2 NAMES generator 36k. The agy NAMES job it replaces (X1) cost 174k each time; the script now costs nothing per film.
- **Effort is the model suffix.** `--model gemini-4-hydrogen-medium --effort low` is rejected as a conflict. Pick the suffix; drop `--effort`.
- **`/context` is blocked headless.** Print mode refuses it, and interactive mode first asks to trust the folder. The user has to run it once.
- Layout after the reorganization: productions in `productions/<film>/`, one launcher `productions/launch.sh <film> <prompt> <suffix> <id>`, docs in `docs/`, local finals in `videos/<film>/` (not in git).

## Sources

- Measured: `productions/stickman-demo/replies/*.json`, probe calls in this session.
- [Antigravity CLI `/usage` docs](https://antigravity.google/docs/cli/commands/usage?authuser=50): quota is "consumed proportionally to the cost of the tokens".
- [Forum: weekly quota burn, cache collapse, 5-min implicit cache](https://discuss.ai.google.dev/t/telemetry-bug-report-why-antigravity-weekly-quotas-burn-so-fast-gemini-4-carbon-high-mid-turn-cache-collapse-5-5x-cost-5-min-implicit-cache-cliff/202768) **[forum]**
- [Forum: headless `agy -p` quota consumption](https://discuss.ai.google.dev/t/headless-agy-p-quota-consumption-vs-interactive-cli-on-google-ai-ultra-krw-300-000-mo/198073) **[forum]**
