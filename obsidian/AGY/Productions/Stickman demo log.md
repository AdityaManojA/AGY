---
tags: [agy]
source: "D:\Projects\AGY\productions\stickman-demo\LOG.md"
up: "[[AGY]]"
---

Part of [[AGY]] > Productions. Copied from `D:\Projects\AGY\productions\stickman-demo\LOG.md`; the repo copy is the live one.

# Run log: stickman-demo

All code is written by agy (Gemini 4 Hydrogen). Claude orchestrates, runs commands and gates.
Launcher: `launch.sh <prompt> <low|medium|high> <id>`, replies in `replies/<id>.json`.

## P0 probe (low) 2026-12-06
- Try 1: FAIL. `read_file` auto-denied: the library is outside the workspace when cwd is stickman-engine.
- Fix: `--add-dir D:\Projects\AGY\Inbounds` on every job (no permission file change).
- Try 2: PASS. IMAGE orange|prison|shovel, READ 1080x1920|30, WRITE ok, EDIT ok, no denials. 21 s, 27,243 agy tokens.
- agy reports tools incl. run_command, swarm, invoke_subagent. Headless shell is still blocked by permissions, as planned.

## Phase 3 voice (Claude, run early while J1 builds)
- edge-tts via uvx, en-US-AndrewNeural, rate +8%. Candidates: Ryan GB and Guy US both 2.76 w/s at the same rate, too slow.
- Result: 42 words, 0.10 to 12.689 s, 3.34 w/s (target 3.2 to 3.5): PASS.
- `films/plimsoll-demo/audio/vo.wav` (48 kHz mono, 13.03 s) and `words.json` with punctuation restored from the script.

## J1 engine core (medium): PASS first try
- agy: 206 s, 124,453 tokens, no denials, library untouched. 23 files.
- G1 npm install exit 0. G2 --verify 4 frames identical (GPU path "default-gpu").
- G3 1080x1920, 30/1, 90 frames, 31 s render.
- G4 report.json hash differed only by its "ms" timing field; stricter check: all 90 frame PNG hashes identical across two full renders.
- G5 no time sources. G6 sheet: two shots, 8-frame dissolve at f37-44, camera moving every tile.
- G7 broken film: one error, 5 issues listed (unknown field, bad fps, missing camera, overlap, bad transition).
- Note for prompts: capture report should not be the determinism hash target (contains ms).

## J4 camera/transitions/captions (medium): written, gate blocked
- agy: 210 s, 154,535 tokens, no denials. Self-check 7 of 8 pass, 1 not verifiable.
- NEEDS 1 (font): Poppins-ExtraBold.ttf copied from the library (ink-story-shorts renderer), .woff2 made with fonttools. capture.mjs treats a font 404 as fatal, so the woff2 is required.
- NEEDS 2/3 (CAMERA_KEYS, subframes): for the main.js integration step.
- BLOCKED: J3 (still running) replaced src/sets/index.js without the "placeholder" set that films j1 and j4 use.
  Cause: my J3 prompt said "replace the placeholder" without "keep it registered". Prompt-writing lesson.
  Fix: small agy job after J3 returns: register "placeholder" again. Do not hand-edit.
- J6 audio launched in J4's slot.

## Phase 2 results (agy jobs J2, J3, J4, J6 + fix F1)
| Job | agy time | agy tokens | Result |
|---|---|---|---|
| J2 characters (high) | 484 s | 304,896 | Determinism PASS. Look FAIL: actors at y=0 under the 1.12 m deck; top hat ~1.4x head height hides the face; heads bloom (MeshBasic + bloom threshold 0.85) |
| J3 sets/light (medium) | 327 s | 204,192 | Determinism PASS, prop count PASS, signs legible in hall. FAIL: office desk blown out (luma >230), bubbles 30-45 px balls, orange 7-8 % / blue 66-75 % / sat 0.62, magenta horizon band, wide shot misses the ship, no god-ray |
| J4 camera/transitions/captions (medium) | 210 s | 154,535 | PASS: verify 6 frames, 270-frame render, caption centre 69.8-70.6 %, hard swap, Poppins, wipe reads as object, whip blurs |
| J6 audio (medium) | 134 s | 104,559 | Smoke test on j4 PASS: repeatable, -13.95 LUFS, -2.18 dBTP, music -18.0 dB under voice, no silence. Full gate after J5 |
| F1 placeholder set (low) | 34 s | 39,258 | PASS: j1/j4 films load again |

Orchestrator-side fixes (assets and test data only, no engine code): Poppins-ExtraBold .ttf from library + .woff2 via fonttools; films/j3/words.json and films/j2/words.json = empty word list (capture treats the optional-file 404 as fatal).

Lessons for prompts:
- Say "keep X registered" when a job replaces a placeholder other tests use.
- Test films must name a set whose floor matches y=0, or use anchors.
- capture.mjs should not fail on a 404 for an optional file (fix in integration).

Fix jobs F2 (characters, medium) and F3 (sets/palette, medium) launched in parallel with measured faults and gate images.

## F2 characters fix (medium): PASS
- agy: 136 s, 119,865 tokens, no denials.
- Head CU 347 px (340-370), MS 225 px (210-240); CU outline 16 px (14-16); no bloom halo; hat clear of the face; 4 distinct silhouettes; body pixels change in holds (41k px over 5 frames).

## F3 sets fix (medium): PASS with two notes
- agy: 235 s, 161,125 tokens, no denials. Verify PASS, render PASS.
- Exterior f15/f30: sat 0.39-0.40, luma 125, blue 33-34 %, orange 17 % (target 20 %+: short by 3 points, accepted).
- Office f141: luma 111, corners 77 (target under 60: close), policy legible. Hall god-ray visible. Horizon stripe gone.
- Note: the j3 "sinking" shot frames the deck, not the hull; J5 must frame the stern itself.
- Rule kept: no third fix round on the same gate.

## I1 integration (medium): PASS
- Workers' NEEDS (actor keys/talk/impacts, prop and light dispatch, vignette, camera keys, continuity check, whip/snap subframes, 404 tolerance) applied by agy, not Claude. 89 s, 100,536 tokens.
- Regression: j1, j2, j3, j4 all verify identical; j3 now runs without a words.json.
- Quota before I1: 5-hour 43 %, weekly 86 %.

## J5 film assembly (medium): launched

## J5 film (medium): renders, editorial FAIL
- agy: 162 s, 202,415 tokens. Loads, verify identical, 390 frames in 143 s.
- Working: captions on every word, continuous joins, stamp insert, "waved goodbye", Plimsoll disc on hull, funnel reveal at f372.
- Faults: s01 hook has no sinking ship; s03 dockers/crates out of frame; s06 mp never on screen; s08 2 s of beige wall; s09 ends on a brick wall; no caption at frame 0.
- Root cause: agy aims cameras without seeing renders. Fix F4 forces computed framing with line-of-sight checks against set geometry.
- Quota before F4: 5-hour 38 %, weekly 84 %.

## F4 film framing fix (medium): PASS
- agy: 186 s, 161,269 tokens. Hook now shows owner + sinking funnel + caption at frame 0; dockers and crates in frame; mp at lectern; owner reads the law in s08; final wide shows funnel mark, docker, mp shock.
- Weak, accepted (no third round): s06 hall is dark; caption overlaps the lectern sign for ~0.4 s; INSURED imprint partly covered by ink splats.

## Phase 5 export: DONE
- out/plimsoll-demo/final.mp4: h264 1080x1920 30 fps, 13.0 s, AAC 48 kHz; -14.2 LUFS, -1.6 dBTP (measured on the file).
- Never static: 0 identical consecutive frames. Shot lengths min 0.68 / median 1.31 / max 2.68 s.
- Mix: music -18.0 dB under voice, no silence. MISS: 21 sfx hits in 13 s (~16 per 10 s, target 3 to 8): busy; user's ears decide.
- Side-by-side vs ref 21: same character/outline/caption family; our environment is simpler and more toy-like than the reference's dense textured sets. Biggest remaining style gap.

## Totals
- 12 agy calls (P0, J1-J6, F1-F4, I1): 1,704,346 agy tokens, 37 min of agy time. Input tokens are 75 to 98 % of every job.
- Quota: 5-hour 72 % -> 34 %, weekly 93 % -> 84 %.
- Claude wrote no engine code. Claude-side: prompts, launcher, voice (edge-tts), font asset, empty test word lists, all renders, measurements and gates.
