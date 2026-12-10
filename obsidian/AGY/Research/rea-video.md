---
tags: [agy, research, tool, video-analysis]
source: "https://github.com/JuneYaooo/rea-video"
up: "[[AGY]]"
reviewed: 2026-12-07
---

Part of [[AGY]] > Research. A deep read of the repo, plus what it did on a real reel: [[Reel breakdown - 07sketches shower drain]].

# rea-video: reverse-engineer any video

**What it is:** an open-source CLI and agent skill that takes one video and works out, shot by shot, how each picture was made (filmed, AI-generated, 3D, coded, screen capture and so on). It covers what was laid on top (captions, labels, stickers) and how the sound was made, then writes a remake plan. It is built to be driven by an agent (Claude Code, Codex, Antigravity), not used by hand.

| Fact | Value |
|---|---|
| Repo | JuneYaooo/rea-video, Apache-2.0 |
| Created / last push | 2026-10-29 / 2026-12-07 (very active, near-daily updates) |
| Popularity | ~16.9k stars, ~2.4k forks |
| Language | Python 3.10+ (~1.7 MB of source), needs ffmpeg |
| Site | reavideo.ai |
| Related | capsule-cinema (same author, does the generation), rea-toon (multi-episode dramas), VIDEO.md format (videomd.github.io) |
| Inspired by | REA (Reverse Engineer Anything): every claim backed by evidence, verified by measuring |

Installed here: `~/.local/bin/rea-video` (uv venv at `~/.venvs/rea-video`, with the OCR and speech-recognition extras) and the skill at `~/.claude/skills/rea-video` (a plain copy of `skills/rea-video`). **Upgraded 2026-12-07 to commit 9acdcd6**, which adds the agy reader. To upgrade again:

```
uv pip install --python ~/.venvs/rea-video/Scripts/python.exe --upgrade "rea-video[ocr,asr] @ git+https://github.com/JuneYaooo/rea-video"
uv pip uninstall --python ~/.venvs/rea-video/Scripts/python.exe opencv-python
uv pip install --python ~/.venvs/rea-video/Scripts/python.exe --reinstall --no-deps "opencv-python-headless>=4.8,<5"
```

The OCR extra pulls in the GUI build of OpenCV, which clashes with the headless build, hence the last two lines. The skill copies (`~/.claude/skills/rea-video` and the Antigravity copy in `~/.gemini/config/skills/rea-video`) are kept with the sponsor material removed: no `chatcut.md`, no `doubao.md`, no ChatCut lines. Commit 9acdcd6's only skill changes were sponsor additions, so the skill was left as it was. On a future upgrade, diff `skills/rea-video/` first and copy over only the non-sponsor changes.

Saved preferences (`rea-video memory`): `lang=en`, and `env_file=~/.rea-video/agy.env`, which sets the agy reader variables (see section 5).

---

## 1. The questions it answers

1. **How was each shot's picture made?** One of 11 labels: live action, AI video, digital avatar, 3D render, 2D animation, stop-motion, film footage, code/template render, screen recording, still with pan/zoom, held frame. Live shots also get "AI edits" (face swap, lip sync, restyle, background swap, beauty filter).
2. **What is laid on top?** Subtitles (timed to ~0.1 s, exported to SRT/ASS), styled text, titles, labels that follow an object, stickers/GIFs/picture-in-picture, persistent layers, and which sound effects land on which pop-in.
3. **What is real material?** Screenshots, recordings and photos embedded in the picture (you need the original files), as opposed to products and logos in AI shots (you need reference images).
4. **How was the sound made?** TTS or human voice, AI or library music (BPM, key, sections), each sound effect's time and type, and whether the cuts land on the beat. The source matters most: "AI or off the shelf".
5. **For live action:** shot size, camera rig, 12 named lighting setups with gear lists, colour grade, cutting style.
6. **How to remake it:** per-shot route and tools, batched to what the target video model can actually do.

The core rule throughout: **every conclusion needs evidence; if it can't be settled, say "to be confirmed" and what is missing.**

## 2. Pipeline

1. **Split:** cut into shots; separate the audio into voice / music / effects (UVR MDX-Net ~67 MB, BandIt v2 ~149 MB; downloaded on first use, run on onnxruntime).
2. **Gather evidence:**
   - Measure: frame cadence, sensor noise, whether the whole image moves as one plane, AIGC tags in metadata.
   - Look: hands, text, physics.
   - Listen: BPM, key, singing vs speech.
3. **Decide:** hard evidence (AIGC tags, frame cadence such as 24 to 30 fps duplicate frames) beats "looks like". Conflicts are flagged for a visual check.
4. **Plan the remake:** batch shots into "generation units" by the target model's limits (max clip length, multi-shot, number of reference images).

### The agent loop (what the skill makes the agent do)

```
rea-video memory                       # saved preferences and past corrections
rea-video survey ref.mp4 -o out/ref    # agent looks at small tiles, answers JSON, reruns until status=done
rea-video decompose ref.mp4 -o out/ref --lang en [--vlm] [--ocr-lang en]
rea-video summary out/ref/breakdown.json
rea-video review out/ref               # writes review_tasks.json + review_answers.json template
#   agent looks at each shot's contact sheet, fills label_probs / evidence / narrative / cast / story
rea-video apply-review out/ref --by <name>   # merges with the measurements (fused, not overwritten)
```

- **Survey is a clever token trick.** The tool shows the agent a strip of tiny frames that are *not evenly spaced* (dense where the picture changes). The agent answers in a compact "JEV" format such as `{"g05": "cut", "g08": "unsure"}`. Only "unsure" gaps get zoomed into on the next round, frame by frame. A third round picks keyframes per shot ("first", "extreme", "enter", "transition_mid"...).
- **Review answers are fused, not trusted blindly.** Strong measured evidence (frame cadence, AIGC tags) still counts against the agent's opinion.
- **Memory:** `rea-video correct` records wrong calls, and `rea-video prefs` stores language, default engine and VLM use, so the tool learns per user.

## 3. Output

Two products per video:

- **`report.html` / PDF**, for people: verdict, content and narrative line, cast, sound, shooting/editing, packaging, remake plan, shot list, open questions.
- **`VIDEO.md` + `video/`**, for agents: an open, layered format (pip `videomd`) read top-down so a model spends as few tokens as possible.

| Layer | File | Size (on the reel I tested) |
|---|---|---|
| Card | `VIDEO.md` front matter | a few hundred tokens |
| Overview + map | `VIDEO.md` body | ~1–2k tokens |
| Timeline | `video/timeline.md`, one line per shot | ~450 tokens |
| Topic files | `content`, `cast`, `sound`, `rhythm`, `packaging`, `remake`, `look`, `moments` | 30 to 3,700 tokens each |
| Shot files | `video/shots/<id>.md` + frames | ~550 tokens each |
| Raw data | `breakdown.json` | ~57k tokens (never read it) |

Keys ending in `~` are inferences; keys without it are seen on screen or measured. The map lists every file as `path | ~tokens | what it holds`. **This is the same idea as our own reference-card approach: read the index, open only what the question needs.**

Also produced: `storyboard.jpg`, `audio.png` (waveform and beats), `shots/` (contact sheet, first and last frames, element crops), `stems/` (voice / music / original), `sfx/` (one clip per effect), `packaging/subtitles.srt`, `overlays.ass`, `timeline.json`, and `survey/`.

## 4. Accuracy (from eval/RESULTS.md)

The "how was it made" call, weighted by shot duration:

| | Tuning (15) | Holdout (16) | Re-encoded WeChat (10) |
|---|---|---|---|
| Tools only (offline, free) | 98.3% | 99.6% / 98.9% | 88.6% |
| + vision model (Gemini) | – | 99.6% / 99.8% | 99.6% |
| + agent visual review | – | 99.6% / 99.8% | 100% |

- On original files the tools alone are fine. **Platform downloads (Instagram, TikTok) are re-encoded, which wipes the noise evidence, so a visual check is needed to get back above 99%.** Reels we download are exactly this case.
- Real-asset detection is 97–99%. Shot-boundary recall is 95% and precision 94% (on 9 hand-labelled clips).
- The eval set is small (about 40 videos), with zero 2D-animation and zero avatar samples. Treat those labels as untested.

## 5. Vision model options

- **None:** the free, offline mode. If the agent can see images (Claude can), it does the visual review itself. This is what I used.
- **Gemini:** set `GEMINI_API_KEY`, add `--vlm`.
- **Any OpenAI-compatible multimodal model:** `REA_VLM_BASE_URL`, `REA_VLM_API_KEY`, `REA_VLM_MODEL`.
- **agy as the video reader (new in the repo, not in our installed copy).** `rea_video/agy.py` drives Antigravity's `agy` CLI through the user's own Google sign-in.
  - Turned on with `REA_VLM_VIDEO_READER=agy`.
  - Options: `REA_AGY_MODEL` (default `gemini-4-neon-low`), `REA_AGY_BIN`, `REA_AGY_CONCURRENCY` (default 3), `REA_AGY_TIMEOUT`.
  - Why it exists: OpenAI-compatible gateways often pass the model a still frame instead of the clip, so camera moves come back as "fixed". agy's `read_file` hands the model the video as frames (one per second), so it really watches.
  - It does not hear audio; sound answers stay with the measured audio.
  - **It runs on the agy quota, not Claude's, and its concurrency default of 3 matches our 3-job agy limit.**
  - **Tested 2026-12-07:**
    - The default model name `gemini-4-neon-low` does not exist in our agy (1.5.25), so every call failed. `agy models` lists only `gemini-4-hydrogen-{low,medium,high,xhigh}`.
    - With `REA_AGY_MODEL=gemini-4-hydrogen-low` it works. A 4 s clip took 18 s and was described correctly (exploded drain view, labels, dimensions). It called a near-still camera "static".
  - **Scope is narrow.** In `pipeline.py` the agy reader only (a) double-checks the survey's cut points and (b) reads each shot's camera path. The per-shot "how was it made" labels, prompts and whole-video read still need a main VLM (`GEMINI_API_KEY` or `REA_VLM_*`). With agy alone, `--vlm` reports `not_configured` for the main pass, and Claude still does the visual review.
  - **Set up:** `~/.rea-video/agy.env` holds `REA_VLM_VIDEO_READER=agy`, `REA_AGY_MODEL=gemini-4-hydrogen-low` and `REA_AGY_CONCURRENCY=3`. It is loaded automatically through `rea-video prefs env_file`, and only takes effect when you pass `--vlm`.

## 6. Remake side

- **Capability map** (`rea_video/capabilities/`): a data-driven "instruction set" with signals, then 43 vendor-neutral primitives, then models (video, image, audio, character/avatar, 3D, analysis, render-post). Routing rules R01–R16 (visual), A01–A05 (audio). Every entry has a verified-on date and a source, and they are expected to go stale.
- `prompting.yaml` (~80 KB) holds the per-model prompt-writing rules. `rea-video models <id>` shows them.
- **Default model is MiniMax H3**, or you name one in `remake/intent.yaml` (`model`, `generate: all|ai`, `swaps`, and `adapt` for actions the new subject can't physically do, such as an unzipped jacket that can't be pulled open).
- `rea-video plan` packs shots into the fewest calls and erases subtitles from the reference frames.
- Code-rendered shots: hand them to a strong coding model (Opus 5.5+ or Gemini 4), optionally on HyperFrames or Remotion. `code-remake` only drafts particle / data-vis pictures.
- Dance and action: `rea-video drive` makes driving videos split at motion pauses.
- Paid generation goes through capsule-cinema (`remake-run --dry-run` first). ChatCut is a paid hosted alternative and a sponsor.

## 7. Extras

- **Moments:** for magic, plot twists, climaxes and goofs, it finds the frame where the thing actually changes. It exports a numbered diagram, a 0.2 s/frame slow-motion clip and a reveal short.
- **Languages:** reports in Chinese or English (`--lang`). OCR for en/ja/ko, ASR (SenseVoice via sherpa-onnx) for zh/en/ja/ko/yue, plus Bengali.
- **Ethics line in the README:** it is for learning structure and technique; don't reuse other people's footage, music, characters or likeness.

## 8. What I found running it (strengths and faults)

Strengths:
- The survey loop got the cut points right in 2 rounds and ~3 images.
- The audio stems, SFX list and subtitle timeline are genuinely useful for reverse-engineering pacing.
- The output layout is very token-efficient.

Faults seen on a re-encoded Instagram reel:
- **OCR on hand-lettered fonts is poor:** "BATHROOM DESIGN" was read as "BAThR0Om tESIg", and "914 MM (36")" as "9I4 MM C36")". Labels are only usable as timings; the words need a human or VLM pass.
- **False "real material":** it flagged the whole 17.8 s 3D opening as a "UI screenshot". The persistent header card fooled it. The agent review did not clear this flag; it has to be corrected by hand (`rea-video correct`).
- **"Voice true (0.65)" and "TTS 64%"** are waveform guesses. The ASR also misheard words ("10 mime lower", "linear grain").
- **The remake plan defaults to AI video generation for 3D shots.** For a SketchUp explainer that is the wrong route; re-rendering from a 3D model, or our own three.js engine, would be cheaper and exact.

## 9. How it could serve AGY

- **Reference intake for the style library:** run it on reels we want to learn from, and keep the `VIDEO.md`, `rhythm.md` and `packaging.md` as measured references for [[Reels craft]] (cuts/min, shot lengths, caption timing, SFX on pop-ins).
- **QA our own renders:** run it on `final.mp4` to check that cut timing, caption timing and SFX hits match the script. It is an outside measurement, independent of our engine's own gates.
- **Cheap vision:** done. Run with `--vlm` and agy checks cuts and camera moves on its own quota. For full shot labelling without Claude looking, a main VLM key is still needed (Gemini, or an OpenAI-compatible endpoint).
- **Don't use** its remake generator for our films: we render in [[Stickman engine reference card|the stickman engine]], so AI regeneration adds cost and loses control.
