---
tags: [agy]
source: "D:\Projects\AGY\Inbounds\craft\PROMPTING_AGY.md"
up: "[[AGY]]"
---

Part of [[AGY]] > Setup. Copied from `D:\Projects\AGY\Inbounds\craft\PROMPTING_AGY.md`; the repo copy is the live one.

# PROMPTING AGY: how to brief the Antigravity CLI as a build sub agent

> For whoever writes prompts for `agy` (Gemini 4 Hydrogen) in headless mode: Claude as orchestrator, or you by hand. The style packs in this library are each one giant prompt. That works in the interactive app, where the model can ask, look and retry for an hour. It does not work headless. This file is the method that does.

---

## 0. Why one giant prompt fails headless

Facts measured on this PC on 2026-12-06 with agy 1.5.25, plus Google's docs:

| Constraint | Value | Consequence |
|---|---|---|
| Prompt is a command-line argument | 30,000 characters max through `agy-run.sh` | A 33 KB style guide cannot be pasted. Point at files instead |
| One call's time limit | 540 s | A whole engine cannot be built in one call |
| No approval prompts | Any command not on the allow list is denied; the run still says `SUCCESS` with an empty answer | Every job needs its permissions decided before it runs |
| Plan mode tools | Single-file read only; no folder listing | Give exact file paths |
| Quota | Shared 5-hour window and weekly pool, spent by token cost | At most 2 to 3 jobs in parallel; default to `-medium` |
| Fixed overhead | About 20,000 input tokens per call before your prompt | Many tiny jobs are wasteful; aim for one module set per call |
| Memory | Each call starts cold, unless you resume with `agy -r <conversation id>` | Each prompt must stand alone, or resume the same conversation |

So: **one job = one deliverable that can be checked**, 3 to 8 files, with its own acceptance test.

---

## 1. Google's rules for Gemini prompts, applied

From Google's prompting strategies guide (https://aistudio.google.com/docs/prompting-strategies) and the Gemini 3.6 notes.

| Google's rule | How we apply it |
|---|---|
| Put long context first and the instruction last | Order every prompt: files to read, then spec, then the task and output contract at the very end |
| Choose one format and use it consistently | XML-style tags for sections, Markdown only inside them. Same tag names in every job |
| Be precise and direct; avoid persuasive language | No "world-class", no "please make it amazing". Numbers and file names |
| State constraints as explicit do and do not | A `<constraints>` block; each line testable |
| Always include examples; keep their format identical | One worked example of the output (a filled `film.json` shot, a function signature) per job |
| Specify the output format or the model picks one | An `<output_contract>` block listing every file to write and the exact final report shape |
| Reference each modality explicitly | Name each image by path and say what to take from it and what to ignore |
| Planning happens in thinking, not in the answer | Ask for the plan as a short checklist file, not as prose in the reply |
| Agents: separate reads from writes; do not repeat a failing call unchanged | "Read everything in `<read_first>` before writing. If a command fails, change it; never rerun it unchanged." |
| Leave temperature and sampling alone on Gemini 4 | We never pass them |

---

## 2. The job prompt skeleton

Copy this. Fill every block. Delete nothing.

```
<role>
One sentence: the specialist this job needs. No adjectives.
</role>

<read_first>
Read these files completely before writing anything. Paths are absolute.
1. <path> : what to take from it
2. <path> : what to take from it
Reference images (look at each one):
- <path> : copy <these properties>. Ignore <these>.
</read_first>

<context>
What already exists (files, function signatures, data shapes), stated as facts.
What this job is one part of, in two sentences.
</context>

<spec>
The requirements, numbered. Every number is a requirement.
Units on everything: px at 1080 wide, frames at 30 fps, hex colours, degrees.
</spec>

<example>
One correct, complete example of the main output.
</example>

<constraints>
DO: ...
DO NOT: ...
Files you may create or change: <explicit list or folder>
Files you must not touch: <explicit list>
</constraints>

<self_check>
Numbered checks the model must run or reason through before finishing,
each with the pass condition.
</self_check>

<task>
The instruction, in imperative sentences, last in the prompt.
</task>

<output_contract>
Write these files: ...
Then reply with exactly this and nothing else:
STATUS: done | blocked
FILES: <path> (<lines>) per file
CHECKS: <n>: pass|fail, one line each
DEVIATIONS: anything in <spec> you did not meet, and why
NEEDS: anything you need from the orchestrator
</output_contract>
```

The fixed reply shape is what lets the orchestrator parse the result and decide the next job without reading prose.

---

**Cut briefs, don't cite sections.** agy reads whole files even when the prompt names a section. Build one brief per job with `craft/make_brief.py OUT.md "DOC.md#2.5" ...` and list only the brief in `<read_first>`. Measured costs and other levers: `TOKEN_SAVING.md`.

## 3. Anchoring on references

The video this library came from says it plainly: everything hinges on the prompt *and the model looking at the references while it builds*. Text alone produced the wrong style for hours (see `3D-Styles-Pack/ink-story-shorts/ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md`, section 13).

1. **Name the image, the property, and the exclusion.** "From `refs/11_v2_cell_godrays.jpg` take: the god-ray opacity, the wall colour split, the outline weight on the hole. Ignore: the character, the caption word."
2. **Give measured numbers next to the image.** A hex value beside the picture beats either alone. Use the style pack's `REF_INDEX.md`.
3. **One reference per decision.** Do not attach 21 images to a job about lighting. Attach the 3 that show lighting.
4. **Demand a comparison artefact.** The job renders a still, places it beside the reference in one image, and saves it. The orchestrator looks at that image. A model's own claim that "it matches" is not evidence.
5. **Say what copying means.** Copy craft (proportion, line weight, light, camera height). Never copy content (characters, signs, story).

---

## 4. Gates, not hope

Each phase ends in something the orchestrator can verify without trusting the worker.

| Gate type | Example | Who checks |
|---|---|---|
| Deterministic | Two exports of frame 37 are byte-identical | Script |
| Numeric | Outline width in a rendered medium shot is 6 to 8 px | Script or orchestrator measuring pixels |
| Structural | `film.json` validates against the schema; every shot is 1.2 to 3.5 s | Script |
| Visual | Side-by-side with the reference still | Orchestrator, by eye |
| Editorial | Checklist in `craft/REELS_CRAFT.md` section 8 | Orchestrator |

Rules:
- A job that fails its gate gets **one** fix job with the exact failure and the artefact. A second failure goes to the human.
- Fix jobs resume the same conversation (`agy -r <id>`) so the worker keeps its context.
- Never accept "done" without the artefact.

---

## 5. Splitting work for parallel workers

- At most 3 workers at once. Check `agy usage` first.
- Workers in parallel must own **disjoint files**. Agree the interfaces (function names, argument shapes, the `film.json` schema) in a contract file before fanning out, and give every worker that file.
- Good parallel split: characters / sets and materials / camera and captions. Bad split: two workers on one module.
- The worker that integrates runs alone, after the others.

---

## 6. Permissions per job type

| Job | Mode | Needs |
|---|---|---|
| Read, audit, research | `--mode plan` | Read-only allow rules (see `agy-worker-permissions.json`) |
| Write code in a project folder | `--mode accept-edits` (`-w`) | Folder inside a trusted workspace |
| Run node, npm or ffmpeg itself | `accept-edits` plus command allow rules | A build profile that allows only those commands; decide deliberately |

Safer default: the worker writes code, the orchestrator runs it and sends back the error text or the rendered frame. The worker then never needs command rights. The cost is one extra round trip per fix.

Never use `--dangerously-skip-permissions`.

---

## 7. Failure modes and the counter

| Failure | Cause | Counter in the prompt |
|---|---|---|
| `SUCCESS` with empty answer | A tool was denied | Tell the worker which tools exist; give file paths; check `denied_actions` |
| Generic look, "AI default" style | Worked from text, not references | Section 3; require the side-by-side |
| Ignores half the spec | Spec too long for one job | One module set per job; numbered spec; `DEVIATIONS` line in the contract |
| Invents an API or file | No contract | Paste real signatures in `<context>` |
| Rewrites files it should not | No write boundary | Explicit allowed and forbidden file lists |
| Stops after planning | Thinking budget too low for a multi-step job | Use `-medium` or higher for build jobs; `-low` only for checks |
| Claims a check passed | Self-report | Gate with an artefact (section 4) |
| Format drift between jobs | Inconsistent prompt shape | Same skeleton, same tags, every time |
| Non-deterministic renders | `Math.random()`, wall-clock time | State the ban; gate with a double export |

---

## 8. Model choice

| Model | Use for |
|---|---|
| `gemini-4-hydrogen-low` | Probes, single-file checks, format conversions |
| `gemini-4-hydrogen-medium` | Default for build jobs |
| `gemini-4-hydrogen-high` | The hardest module (character rig, post chain) or a second attempt after a failed gate |
| `gemini-4-hydrogen-xhigh` | Only when a high attempt failed and the failure is reasoning, not missing information |

The video uses "Gemini 4 Neon". This account lists only Hydrogen models (`agy models`). Whether Hydrogen can generate images from the CLI is untested here; this library's renderer styles do not need it, because every asset is drawn in code.

---

## 9. Headless limits seen on 2026-12-10

- **Shell commands end the job.** In headless mode `run_command` (even `ls` or `node`) is auto-denied, and agy then stops with no reply and no files ("DENIED 1" in the log). Every brief needs a `<tools>` block: no shell commands, exact file paths only, the orchestrator validates and renders. Do not ask agy to run `node` checks in `<done_when>`.
- **Three high jobs at once burn the 5-hour quota fast.** Three engine jobs used about 330k to 440k tokens each and all hit 429 "RESOURCE_EXHAUSTED" together, with about 70 minutes to reset. Partial files stay on disk. Relaunch with a `<resume>` block: read what is written, keep what is right, finish only what is missing.
- Example briefs: `productions/engine-v2/prompts/` (see [[Engine v2 upgrade]]).
