---
tags: [agy]
source: "D:\Projects\AGY\docs\research\token_reduction_round2.md"
up: "[[AGY]]"
---

Part of [[AGY]] > Token saving. Copied from `D:\Projects\AGY\docs\research\token_reduction_round2.md`; the repo copy is the live one.

# Token reduction, round 2 (new levers only)

Written 2026-12-07. Scope: levers not already in `docs/TOKEN_SAVING.md`. Evidence tags: **docs** = vendor documentation, **vendor/blog** = a claim by a party selling something, **[forum]** = forum or blog anecdote, **inference** = my reasoning, not sourced. Nothing here was measured on your pipeline.

Access note: Reddit refused automated fetch (old.reddit.com blocked) and WebSearch with `site:reddit.com` returned no Reddit hits. No Reddit evidence is used. Forum evidence is from discuss.ai.google.dev, DEV and company blogs. The primary Antigravity CLI docs page for stream-json was not opened first-hand; those figures come via a third-party summary.

## 1. Ranked levers (new relative to TOKEN_SAVING.md)

| # | Lever | How to apply to agy + Claude | Expected saving | Evidence | Source |
|---|---|---|---|---|---|
| 1 | Run related follow-up jobs as ONE agy process using `--output-format stream-json`, one prompt per turn, instead of separate `agy -p` calls | For a fix chain (F1..F4) or follow-ups to the parallel halves, keep one process alive and send turns back to back. The docs example (as summarised) shows turn 2 sending 278 new input tokens and reading 30,214 from cache. This differs from your measured cold resume (68k): the gain holds only while the cache is warm (minutes) | Avoids re-paying the 22k fixed prefix as uncached input on each follow-up. Fix rounds were 582k of 1.70M, so plausibly 100-250k per run (inference) | docs via third-party summary; untested on your setup | https://leanopstech.com/blog/reduce-antigravity-token-usage/ |
| 2 | Compute the gate yourself and paste only the failing lines into the fix prompt, never logs or full gate output | You already pre-check syntax. Extend: Claude (or a Haiku subagent) runs render and gate, then gives agy a 5-line "expected vs measured" plus the file and function name from NAMES.md | 10-40k per fix job (inference). Docs example of the same idea: a 10,000-line log reduced to error lines, "tens of thousands to hundreds" of tokens | docs | https://code.claude.com/docs/en/costs.md |
| 3 | PreToolUse hook that trims Claude's own render/test command output (tail 100 lines, grep ERROR/WARN, JSON summary) | Claude side. Hook rewrites `node tools/capture.mjs`, `npm test`, puppeteer runs. Docs give a paste-ready hook | Large on every render loop on the Claude side | docs | https://code.claude.com/docs/en/costs.md |
| 4 | Do not use `agy --agent <name>` or custom agents for workers; use the default agent | One vendor post measured custom agents at 4.00x quota per token versus 1x for the default agent with rules and skills. A Google staff reply reportedly says headless and interactive share the same buckets (that is a different question). Settle with one A/B probe: same prompt, default vs `--agent`, compare usage | Avoids a possible 4x multiplier if you use custom agents anywhere; zero if you do not | vendor blog, unverified; [forum] for the staff reply | https://apidog.com/blog/antigravity-acp-custom-agent-quota/ , https://discuss.ai.google.dev/t/headless-agy-p-quota-consumption-vs-interactive-cli-on-google-ai-ultra-krw-300-000-mo/198073 |
| 5 | Keep always-on rules under the shared 20k budget and move big topic rules to `model_decision` | Your learned-rules file and `_COMMON.md` section 7 load every call. Over 20k, agy turns the largest files into on-demand pointers (a behaviour change, not only cost). Check size with `/context`, split by topic | Up to the rules file size per call; unmeasured for you | docs | https://antigravity.google/docs/learn/context-and-tokens.md , https://leanopstech.com/blog/reduce-antigravity-token-usage/ |
| 6 | Run `/context` once in interactive agy and log the `usage` block of each JSON reply | Gives the real split of the 22k fixed cost (messages, tools, rules, skills, MCP, checkpoints) so the open GEMINI.md decision rests on numbers | Diagnostic; enables lever 5 | docs | https://antigravity.google/docs/learn/context-and-tokens.md |
| 7 | Let Claude patch tiny known-location fixes itself (under ~10 lines) instead of calling agy | Your measured floor for a low-tier agy fix is 27-38k. A Claude Edit of a known line is a few k. Trade-off: it moves cost to Claude quota, so only do it if Claude quota is the cheaper one for you | 27-38k Antigravity per tiny fix (your numbers); Claude cost is an estimate | inference | n/a (your own measurements in TOKEN_SAVING.md) |
| 8 | Bound loops: `--print-timeout` (default is unlimited) and a max of 2 fix attempts, then re-brief from the original spec with only the measured failure | Stops stacked failed attempts poisoning context in any in-process session (lever 1). Google's guide says undo and restart rather than stack corrections | Prevents runaway rounds; unmeasured | docs | https://leanopstech.com/blog/reduce-antigravity-token-usage/ , https://cloud.google.com/blog/topics/developers-practitioners/guide-to-ai-tokenomics-eleven-principles-for-token-efficient-software-engineering |
| 9 | Order verification cheap to expensive: syntax, headless numeric asserts, then one downsized image last | You do syntax pre-checks. Add numeric asserts (bounds, luma, overlap) before any image goes to a model | Fewer image tokens and fewer visual fix rounds | docs/blog | https://cloud.google.com/blog/topics/developers-practitioners/guide-to-ai-tokenomics-eleven-principles-for-token-efficient-software-engineering |
| 10 | Plan once on a high tier, execute in clean low-token sessions | Claude writes the numeric plan; workers run medium or low from a short brief | Targets the 20-30k thinking on medium jobs; unmeasured | docs/blog | same Google tokenomics URL |
| 11 | Terse-reply rule in `_COMMON.md` (STATUS/CHECKS/NEEDS only, no prose) | One prompt line. Affects output, not thinking | Output is 15-30% of a job, so single-digit percent at best; a vendor claims 65% output cut on 10 prompts | vendor claim, low value | https://www.firecrawl.dev/blog/claude-code-token-efficiency |
| 12 | Generate NAMES.md by script after every job (Aider-style symbol map, tree-sitter or an export scanner, hard token cap) | Keeps your existing name index current so agy never falls back to reading source | Protects the existing saving; no new saving by itself | docs (Aider) | https://aider.chat/docs/repomap.html |

Ordering logic: 1 and 2 hit your biggest bucket (fix rounds, uncached input). 4 is a possible silent 4x and costs one probe. 5 and 6 are the only routes to the 22k fixed cost without editing GEMINI.md.

## 2. Animation-pipeline specific

- Parameterize rather than regenerate. Remotion guidance: one composition whose name, color and duration are props, so later variants cost few tokens; fold hand fixes back into the template. For you: scenes as data, agy edits data or one module, not engine code. https://motionbox.io/blog/remotion-for-coding-agents [blog; the token link is the article's logic, not a measurement]
- One unit per prompt (one composition, one animation, one caption track). Same source. Matches your split-jobs lever.
- Give the agent current API docs so it does not guess and retry. Remotion ships modular skills loaded per task plus a docs skill. For you: a pinned cheat sheet of the three.js and puppeteer calls inside the brief. https://www.remotion.dev/docs/ai/skills , https://alphasignal.ai/news/remotion-ships-skills-2-0-so-ai-agents-write-video-code-smarter [blog; token claim not confirmed by Remotion docs]
- Keep a live preview running and render the full video only at the end. For you: render a few still frames at key times per fix round, not the film. https://blog.openreplay.com/making-videos-claude-code-remotion/ [blog]
- Remotion can output still frames, a cheap visual check before a full render. https://motionbox.io/blog/remotion-for-coding-agents
- Manim agents: published systems run a bounded render-error repair loop (one Hugging Face renderer defaults to 3 refine attempts) feeding error plus prior code back. A paper finds code that runs can still show overlap and occlusion, so it adds a render-based visual check and localized repair. Take-away: cap rounds at 2-3 and make the gate measure overlap and bounds numerically. https://huggingface.co/spaces/MathFrames/manim-render-api/commit/6b4cd19c1e28e5e9107f69cb6ff66e889c2ec108 , https://arxiv.org/pdf/2605.15585
- three.js agents: img2threejs scores screenshots against a reference with a vision model and sends failures to a scoped refine step rather than regenerating the model. Scoped refinement matches your NAMES.md approach. https://raw.githubusercontent.com/hoainho/img2threejs/master/docs/ARCHITECTURE.md [project docs; no token figures]
- Structured state beats screenshots: one write-up argues for feeding a coding agent JSON rather than images. For a deterministic renderer, dump node positions, bounding boxes, camera hits and per-frame luma as JSON, and view an image only on failure. https://dev.to/bickov/why-i-feed-my-coding-agent-json-instead-of-screenshots [forum; search snippet only, not read in full]
- Vision-token cost on Claude: about 1,296 tokens for 1000x1000, 1,560 for 1920x1080 (auto-downsized on standard tier), and up to 4,784 for 3840x2160 on high-resolution models, which can cost about 3x more per image. Resize before sending, and for tool_result images the API rejects oversized ones instead of resizing. https://platform.claude.com/docs/en/build-with-claude/vision
- Image pile-up: Claude Code drops the oldest images in batches at its limits, and each drop forces a re-read of the conversation from that point. Keep one contact sheet per check. https://code.claude.com/docs/en/prompt-caching.md

## 3. Claude-side (orchestrator) savings

- Subagent model: `model: haiku` in the subagent file or `CLAUDE_CODE_SUBAGENT_MODEL`. Docs recommend Haiku for simple subagent tasks. Mixed field report: one blog saw Haiku subagents scanning wrong files and switched to a repo map file, so give Haiku exact paths and a numeric pass criterion. https://code.claude.com/docs/en/costs.md , https://composio.dev/blog/ways-to-cut-token-consumption-in-claude-code [blog]
- Subagent cache lifetime is 5 minutes by default; only the main conversation gets 1 hour on a subscription. A render subagent called every 6-10 minutes pays a cold prefix each time. Batch its calls or set `subagentPromptCacheTtl` / `CLAUDE_CODE_SUBAGENT_PROMPT_CACHE_TTL` to 1h (v2.1.242+; 1h writes cost more). https://code.claude.com/docs/en/prompt-caching.md [docs]
- Do not switch model mid-session: each model has its own cache and a switch re-reads the history uncached. Effort changes keep the cache on Sonnet 5.5 and newer. Same page. [docs]
- A fork inherits the parent cache; an ordinary subagent starts cold. Same page. [docs]
- Enforce "read only the tail of agy replies" with the hook in lever 3 so it does not depend on memory. https://code.claude.com/docs/en/costs.md [docs]
- Keep CLAUDE.md under 200 lines per docs. One vendor benchmark cut a 3,847-token file to 312 with no reported quality loss, and `paths:` frontmatter cut always-loaded rule lines by 41%. Imports do not save tokens. https://www.firecrawl.dev/blog/claude-code-token-efficiency [vendor blog], https://code.claude.com/docs/en/costs.md
- Routing delegated work to cheaper models: one forum post reports a 54% lower price on a single run, and an Arize write-up warns a cheaper worker can cost more when it retries or needs heavy repair. Your 27-38k low-tier floor is that trap. https://community.openai.com/t/routing-delegated-work-to-cheaper-models-cut-this-runs-price-by-54/1398071 , https://arize.com/blog/how-i-cut-coding-agent-costs-with-model-harness-routing/ [forum / blog]
- After a run, `/usage` attributes plan usage to skills, subagents and MCP servers and flags oversized CLAUDE.md. https://code.claude.com/docs/en/costs.md [docs]
- Agent teams cost about 7x a normal session in plan mode; skip them for this pipeline. Same page. [docs]

## 4. Rejected / doubtful

- pxpipe (render text context as images; claims 59-70% lower bill). Its own README says dense-ID recall fails on several Claude 5.x models, misreads are silent, PNG encoding adds delay, and routing Antigravity through a proxy likely breaks Google's terms. Code identifiers are exactly the content that breaks. https://github.com/teamchong/pxpipe
- Gemini CLI context-cache tuning. Not applicable: the Gemini CLI doc says caching needs an API key or Vertex and does not work with OAuth sign-in. agy is a separate product. https://www.geminicli.com/docs/cli/token-caching
- Tokless (CodeGraph, Context-Mode, Caveman bundle) for Antigravity. No numbers in the post, and it adds always-on tooling to your 22k fixed cost. Test with `/context` first. https://discuss.ai.google.dev/t/a-unified-tool-to-minimize-token-usage-and-preserve-context-in-antigravity/171797 [forum]
- "Reduced token usage by over 75%" skill post. No method or benchmark, and the author did not answer the question asking how. https://discuss.ai.google.dev/t/i-reduced-token-usage-by-over-75/190118 [forum]
- RTK 60-90%, Firecrawl 94% per scrape, "5-10x with subagents": self-reported by the projects or unmeasured. RTK is already in your hook chain. https://arize.com/blog/how-i-cut-coding-agent-costs-with-model-harness-routing/ [vendor claims]
- Aider's map budget as a guarantee: one issue shows `--map-tokens 1024` with a map over 16,000 tokens. Use the idea (lever 12), not the cap. https://github.com/Aider-AI/aider/issues/752 [forum]
- "Codex or Gemini as worker uses 3-4x fewer tokens than Claude": a single anecdote with no method; you already use agy as the worker. https://dev.to/lars_winstand/codex-vs-claude-stopped-being-the-wrong-question-once-i-split-my-coding-agent-into-a-worker-and-an-35bg [forum; search snippet only]
- More `--effort` tuning for agy: you measured no effect, and no source here contradicts it.
- Letting agy run the capture script (open item in TOKEN_SAVING.md): no evidence found either way. One benchmark found screenshot-driven vision agents used about 45x the input tokens of API-driven ones, but that was browser automation, so indicative only. Keep it a single-job test. https://www.theregister.com/ai-and-ml/2026/05/07/ai-vision-agents-use-45x-more-tokens-than-apis-in-benchmark/5231346

## 5. Not verified in this pass

- Lever 1: confirm with one 3-turn `stream-json` session and compare per-turn `usage`.
- Lever 4: two sources conflict; the A/B probe settles it for roughly 50k tokens.
- No Reddit data. No first-hand read of the primary Antigravity CLI page on stream-json.
