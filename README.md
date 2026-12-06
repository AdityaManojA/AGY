# AGY

Short comic-history films made by Antigravity (agy) workers, planned and checked by Claude.

| Folder | What is in it |
|---|---|
| `stickman-engine/` | The three.js renderer: `capture.mjs` renders frames, `tools/` holds the checks (framecheck, names, timeline test) and the audio synth. Each film lives in `films/<slug>/`. |
| `productions/<film>/` | One folder per film: script, design docs, agy prompts, agy replies, fix scripts. |
| `productions/launch.sh` | Runs one agy job: `launch.sh <film> <prompt.md> <low\|medium\|high> <job-id>`. |
| `docs/` | `TOKEN_SAVING.md` (what each job cost and how we cut it) and research notes. |
| `Inbounds/` | The reference library: 3D styles pack, craft notes, agy setup. |
| `videos/<film>/` | Finished videos. Local only: videos and renders are not in git. |

Films so far: `plimsoll-demo`, `emu-war`, `straw-hat` (in progress).

The agy worker skill and its chain script live in their own repo, `claude-agy-subagent`.
