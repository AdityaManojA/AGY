---
tags: [agy]
source: "D:\Projects\AGY\productions\stickman-demo\PLAN.md"
up: "[[AGY]]"
---

Part of [[AGY]] > Productions. Copied from `D:\Projects\AGY\productions\stickman-demo\PLAN.md`; the repo copy is the live one.

# PLAN: replicate the stickman-in-3D method with agy as the build sub agent

Status: **waiting for your go-ahead. Nothing has been sent to agy.**
Written 2026-12-06.

---

## 1. What we are replicating, and the deliverable

The tutorial segment (2:07 to 5:40) does this: collect reference videos of a style, have the model study them, produce a detailed style guide plus reference images, hand both to Antigravity, and get back a short code-rendered demo with audio. The author's result is a 10-second demo.

Our deliverable: **a 13-second original short, "The Line on the Funnel"**, 1080x1920, 30 fps, with voice, music and effects, rendered by a three.js engine that agy writes and Claude directs. Script and shot list: `SCRIPT.md`.

The engine is data-driven, so the second film is a new `film.json`, not new code.

---

## 2. How this is better than the video's method

| | The video | This plan |
|---|---|---|
| Study of the style | The model "watches" two videos once | Three videos decomposed shot by shot with rea-video and reviewed frame by frame; 21 stills measured to the pixel; a third-party study cross-checked. Result: `STYLE_SPEC.md` |
| The guide | One 33 KB prompt written by eye | The same guide corrected by measurement. It was wrong on the biggest things: it said 70 % hard cuts (real: 2 to 4 % in two of three videos), caption pop animations (real: none), 2.7 words/s (real: 3.3 to 3.9) |
| The prompt | One paste, one long run | Seven jobs. Each has a role, files to read, numbered spec, a worked example, hard file boundaries, a self-check and a fixed reply shape, built to Google's own Gemini prompting rules (`craft/PROMPTING_AGY.md`) |
| Use of references | "Make sure it looks at the references" | Each job names the 3 to 6 images that matter, says what to take from each and what to ignore, and gives the measured number beside the picture |
| Checking | The model says it matched | Every job ends at a gate Claude runs: a double render must be byte-identical, pixel measurements must be in range, and a side-by-side with the reference is looked at |
| Editorial craft | None | Hook, pacing, safe-zone, sound and pre-publish rules from `craft/REELS_CRAFT.md` applied to the script and checked on the export |
| Story | Whatever the model picks | Chosen, fact-checked against two sources, written to the format's measured beat shares |
| Failure handling | Re-prompt and hope | One fix job per failed gate with the exact error or picture; a second failure comes to you |

---

## 3. Who does what

| Actor | Does | Never does |
|---|---|---|
| You | Approve this plan, the script, the voice choice. Listen to the final mix once | |
| Claude (orchestrator) | Script, shot list, contract, prompts. Runs `npm install`, every render and ffmpeg. Measures, compares to references, decides pass or fail | Write the engine code |
| Claude sub agents | Research and frame review (done). A fact check for each new script | |
| agy workers (Gemini 4 Hydrogen) | Write the engine modules, `film.json`, the audio synth | Run commands; change the story; touch the library |

---

## 4. Phases and gates

Engine folder: `D:\Projects\AGY\stickman-engine` (new, inside the trusted `D:\Projects` workspace, outside the library).

| Phase | Job | Prompt | Model | Runs | Gate (summary) |
|---|---|---|---|---|---|
| 0 | Capability probe | `prompts/00_probe.md` | low | alone, ~1 min | It can see an image, write and edit a file, with nothing denied |
| 1 | Engine core and capture tools | `prompts/01_engine_core.md` | medium | alone | `npm install` works; a 3 s test film renders; two renders are byte-identical; a broken film file is rejected with every error listed |
| 2a | Characters | `prompts/02_characters.md` | high | in parallel | Outline 14 to 16 px in close-up and 5 to 7 px in wide; head sizes in range; faces swap in one frame; side-by-sides against 3 stills |
| 2b | Sets, materials, light, particles | `prompts/03_sets_light.md` | medium | in parallel | 25+ props in the harbour wide; four signs legible; saturation and brightness in range; hard shadows and god-ray present |
| 2c | Camera, transitions, captions | `prompts/04_camera_captions.md` | medium | in parallel | No two consecutive frames identical; both layers move through a dissolve; caption at 70 to 71 % and 78 to 88 px, hard swap |
| 2d | Music, effects, mix | `prompts/06_audio.md` | medium | after 2a to 2c (third slot) | -14 LUFS, music 15 to 20 dB under voice, no silence, repeatable |
| 3 | Voice and word timings | (Claude) | | after you choose a voice | `vo.wav` and `words.json` exist; pace 3.2 to 3.5 words/s |
| 4 | Film assembly | `prompts/05_film.md` | medium | alone | Loads, renders, word-timed actions within 2 frames, contact sheet matches the checklist |
| 5 | Review and export | (Claude, then you) | | | `craft/REELS_CRAFT.md` section 8 on the MP4; three side-by-sides; you listen once |
| 6 | Write-back | (Claude) | | | Failures and fixes logged into the stickman pack; the run folder holds prompts, replies and gate results |

Parallel cap: three agy workers at once, as your setup guide requires. Phase 2 uses exactly three; audio takes the next free slot.

Every prompt reads `prompts/_COMMON.md` first (shared rules and the fixed reply shape) and `CONTRACT.md` (file paths, function signatures, the `film.json` schema), which is what lets three workers write different modules at the same time without colliding.

---

## 5. How a job is launched

Each prompt file holds the prompt in one fenced block. Claude extracts it and calls agy directly in the background:

```
agy -p "<prompt>" --model <model> --mode accept-edits --output-format json --print-timeout 1500s
```

run from `D:\Projects\AGY\stickman-engine`. Then Claude reads the JSON: a `denied_actions` entry or an empty answer counts as a failure, never a success.

Two differences from `agy-run.sh`, both deliberate:
- **25-minute limit instead of 9.** A module job will not fit in 9 minutes. Short jobs (the probe, fix jobs) still go through `agy-run.sh`.
- **Direct call, no Haiku relay.** The relay costs about 15,000 Claude tokens per job and adds nothing when Claude is already the orchestrator.

Never `--dangerously-skip-permissions`.

---

## 6. Decisions I need from you

| # | Decision | My recommendation | Alternative |
|---|---|---|---|
| 1 | **The story and script** (`SCRIPT.md`) | Approve "The Line on the Funnel": true, visual, has a real twist, fact-checked | Give me a different topic; I rewrite and re-check before anything runs |
| 2 | **The voice** | A free neural voice through `edge-tts` (run with `uvx`, nothing installed permanently). It returns word timings directly, which captions and cuts depend on. It sends the 42-word script to Microsoft's speech service | ElevenLabs with your own key (closest to the channel's sound; needs a separate word-alignment step), or you record it |
| 3 | **What agy may do** | Write files only. Claude runs everything. Safer, and it keeps every gate independent of the worker's own claims | Also let agy run `node`, `npm` and `ffmpeg` in the engine folder so it can test its own work: fewer round trips, needs a permission profile you add |
| 4 | **Caption height** | 70.5 %, matching the references | 60 %, inside the safe zone for every app, if this will also go to TikTok |

If the probe shows agy cannot write files headless, one more step lands on you: adding a `write_file` rule for the engine folder to agy's settings. I was blocked from editing that file myself earlier, correctly.

---

## 7. Cost and time

| Item | Estimate |
|---|---|
| agy calls | 8 planned (probe, 6 jobs, assembly) plus 2 to 5 fix jobs |
| agy quota | 5-hour window is at about 72 % (reported by the main AGY session), weekly at about 95 %. One `high` job, the rest `medium` or `low`. Claude checks `agy usage` before each phase and stops under 20 % |
| Claude | Orchestration, renders and reviews only; no engine code |
| Wall time | Roughly 1.5 to 2.5 hours end to end if gates pass within one fix each. Unverified: no job this size has run on this setup yet |
| Disk | `node_modules` about 60 MB; frames about 400 PNGs per render |

---

## 8. Risks, stated plainly

| Risk | Likelihood | What happens then |
|---|---|---|
| A worker cannot finish a module in one call | Medium | The job is split in two along its file list and rerun |
| Workers cannot run code, so first renders fail on small errors | High, expected | That is what the fix loop is for; each error goes back verbatim |
| The first assembled look reads as "generic 3D" | Medium | The side-by-side gates catch it per module, before assembly, where it is cheap to fix |
| Gemini 4 Hydrogen is weaker at this than the video's Gemini 4 Neon | Unknown | The probe and J1 show it early. If J1 fails twice, we stop and you decide |
| Headless Chrome renders differently between runs (GPU) | Low to medium | Capture falls back to software rendering, which is slower and fully repeatable |
| The free voice sounds flat | Medium | Swap the voice file; nothing else changes because timings are re-read |
| My style spec is wrong somewhere | Low to medium | It rests on three videos from one channel, judged partly by eye. Section 4 of `STYLE_SPEC.md` lists the limits |

---

## 9. Done means

- `D:\Projects\AGY\stickman-engine\out\plimsoll-demo\final.mp4`: 1080x1920, 30 fps, about 13 s, -14 LUFS.
- A contact sheet and three side-by-sides against references, in the same folder.
- Every gate result recorded in `runs/stickman-demo/LOG.md`, including the ones that failed first.
- The pre-publish checklist in `craft/REELS_CRAFT.md` section 8 ticked or annotated.
- Lessons written back into `3D-Styles-Pack/stickman-3d-style/` as a failure log.

Not in scope for this run: the full 60-second version (outlined in `SCRIPT.md` section 5), a second story, uploading anywhere.

---

## 10. Files in this run

```
runs/stickman-demo/
  PLAN.md            this file
  SCRIPT.md          narration, cast, 9-row shot list, fact check
  CONTRACT.md        engine interfaces and film.json schema
  prompts/
    _COMMON.md       shared rules and reply shape
    00_probe.md      P0
    01_engine_core.md      J1
    02_characters.md       J2
    03_sets_light.md       J3
    04_camera_captions.md  J4
    05_film.md             J5
    06_audio.md            J6
```
