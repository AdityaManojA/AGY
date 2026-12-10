---
tags: [agy]
source: "D:\Projects\AGY\Inbounds\AGY_setup.md"
up: "[[AGY]]"
---

Part of [[AGY]] > Setup. Copied from `D:\Projects\AGY\Inbounds\AGY_setup.md`; the repo copy is the live one.

# AGY setup: Antigravity CLI as a Claude Code sub agent

Claude Code (Opus) stays the lead. Heavy, well-defined jobs go to the Antigravity CLI (`agy`, Gemini 4 Hydrogen), so they use the Antigravity quota instead of Claude's.

Tested on this PC, 2026-12-06, agy v1.5.25.

## 1. The pieces

| Piece | Where | Status |
|---|---|---|
| agy CLI | `%LOCALAPPDATA%\agy\bin\agy.exe` (Google's install script) | installed, signed in |
| Sub agent | `~/.claude/agents/agy-worker.md` | installed, calls the runner |
| Runner script | `~/.claude/scripts/agy-run.sh` | installed, tested |
| agy-worker permissions | `~/.gemini/antigravity-cli/agy-worker-permissions.json` (template next to this guide) | installed; re-copy after the round 3 change |
| Your rules and skills | `~/.gemini/GEMINI.md`, `~/.gemini/config/skills` | imported from Claude |

Nothing else: no orchestrator, no MCP bridge, no scheduler. Claude Code's own Agent tool is the orchestrator.

## 2. Who does what

| Goes to agy-worker | Stays on Claude |
|---|---|
| Multi-file audits, bulk checks | Architecture and design decisions |
| Research and summaries | Client or sensitive communication |
| Large mechanical builds and edits | Final copy, anything user-facing |
| "Read these 40 files and report X" | Reviewing agy's output before it ships |

Rule of thumb: if the task can be written as one self-contained brief and its answer checked, send it to agy.

## 3. Permissions (installed 2026-12-06)

Headless agy can't ask for approval, so anything that needs approval is blocked. The run still reports `SUCCESS` with an empty answer; the runner turns that into exit 2.

**The design: agy gets no shell at all.** It reads files with its own file reader and fetches web pages through scrapling. Claude does any folder listing (it's cheap locally) and puts the file paths in the brief. The runner appends a line to every prompt telling agy this, so it doesn't waste a turn trying the shell.

The rules are in `agy-worker-permissions.json`, next to this file. To install or update them, copy the file to agy's folder:

```powershell
Copy-Item D:\Projects\AGY\Inbounds\agy-worker-permissions.json $HOME\.gemini\antigravity-cli\ -Force
```

The runner passes the file with `--settings` on agy-worker runs only. Your interactive agy and its `settings.json` stay as they are. Delete the copied file to switch the rules off.

- **Allow:** `mcp(scrapling/make_request)` and `mcp(scrapling/browser_fetch_once)`, for web research.
- **Deny:** deleting, writing, moving, downloads, `Start-Process`, git writes, and every levern and Firebase MCP tool. Deny beats allow. **Tested:** a chained `Get-ChildItem; Remove-Item ...` was refused with "Matches user-configured deny rule".

Why not allow read-only shell commands? Tested and dropped:
- agy writes the same request differently every run: `Get-ChildItem ... | Select-Object Name`, then `rtk proxy Get-ChildItem ...`, then `rtk proxy powershell -Command "Get-ChildItem | Where-Object { $_... }"`. A safe regex can't cover braces, `$_` or nested PowerShell, so allow rules miss most of the time.
- `--sandbox` with `"toolPermission": "proceed-in-sandbox"` does make listing work. But **on Windows the sandbox did not contain writes**: in edit mode a command created a file outside the working folder without asking. That is close to `--dangerously-skip-permissions`, so don't use it.

Never use `--dangerously-skip-permissions`.

## 4. The two limits

agy has two quotas, shared by every Gemini 4 Hydrogen model. Quota is spent by token cost, not by number of runs.

- **5-hour rolling window:** the one you actually hit. Six heavy workers at once trips it fast.
- **Weekly pool:** tied to your plan.

Check both any time:

```powershell
agy usage
```

The rules that follow from this:

1. **At most 2-3 agy-worker runs in parallel.** Never fan out more.
2. **Default model `gemini-4-hydrogen-medium`.** Use `-low` for quick checks, which stretches quota furthest. Use `-high` or `-xhigh` only when asked.
3. **Under 20% left in the 5-hour window:** the runner refuses non-`-low` jobs (exit 3) and says when the window resets. Do that work on Claude, use `-low`, or wait.
4. **Split anything over 9 minutes** into smaller briefs. The runner stops agy at 540 s, so it finishes inside the 600 s limit on a foreground Bash call.

## 5. Using it

From Claude Code, just ask: "send this audit to agy", or let Claude pick agy-worker for a matching job. A good brief:

```
Folder: D:\Projects\some-repo
Model: gemini-4-hydrogen-medium
Task for agy: <the whole instruction, with paths and what the answer should look like>
```

- **List the files in the brief.** Without the permissions file, agy can read a file it's told about but can't list a folder.
- Read-only by default (`--mode plan`). Add the words **"writes allowed"** to let it edit (`--mode accept-edits`).
- The answer comes back unchanged, followed by `[agy: model, seconds, tokens, conversation id]`. To continue that conversation by hand: `agy -r <id>`.

Direct call, without the sub agent. The prompt goes on stdin, and you get the same checks and output:

```bash
echo "your task" | bash ~/.claude/scripts/agy-run.sh -m gemini-4-hydrogen-low -d "D:/Projects/some-repo"
```

Runner exit codes: `0` ok, `1` agy error, `2` blocked or empty answer, `3` 5-hour quota low, `4` prompt over 30,000 characters, `64` bad usage or empty prompt.

## 6. When it goes wrong

| Symptom | Cause | Fix |
|---|---|---|
| Exit 2, "blocked or empty answer. Denied: command/Bash" | agy tried the shell (it has none, by design) | put the file paths in the brief; Claude does the listing |
| Exit 2, "Denied: mcp/McpTool" | agy wanted a web or MCP tool | the permissions file allows scrapling fetches; other MCP servers stay blocked on purpose |
| Exit 3 | 5-hour window under 20% | use `-low`, do it on Claude, or wait for the reset time it prints |
| Exit 4 | prompt over 30,000 characters (Windows command-line limit) | point agy at files instead of pasting them in |
| `model ... is not recognized` | model not on your plan (e.g. the video's `gemini-3.8-flash-low`) | run `agy models` and use one it lists |
| `agy` not found in Git Bash | Git Bash PATH lacks `%LOCALAPPDATA%\agy\bin` | the runner uses the full path; PowerShell finds it already |
| agy can't read a file outside the folder | agy asks before reading outside its folder, and headless can't ask | set the folder (`-d`) to one that contains every file the job needs |
| Research answer looks out of date | the page agy fetched is stale or loads its content with JavaScript | check the key facts; for JavaScript pages, ask for `browser_fetch_once` in the brief |

## 7. Test results (2026-12-06)

Three agy-worker runs launched in parallel from Claude Code, before any allow rules were added.

| Test | Brief | Result | agy time | agy tokens |
|---|---|---|---|---|
| A: folder, no file paths | "list the scripts in this folder" | **Blocked.** It tried a shell listing command, which was denied. Empty `response` but `status: SUCCESS`. | 36 s | 20.3k |
| B: folder, file paths given | "read these 6 files, summarise each and the pipeline" | **Worked.** Accurate summary; spot-checked `-16 LUFS`, ElevenLabs Flows and gradient correlation against the code. | 39 s | 34.0k |
| C: web research (medium model) | "what changed in the last 3 agy releases" | **Blocked.** It tried an MCP tool (scrapling is its only web-capable server), which was denied. Empty `response`. | 60 s | 24.9k |

agy-worker caught both blocked runs and reported the denied action instead of passing back an empty "success". It didn't retry or widen permissions.

### What this costs

- **Antigravity quota:** the 3 runs (79k tokens in total) used **0.9%** of the 5-hour window (79.29% to 78.39%) and **0.22%** of the weekly pool. So about 0.3% of the 5-hour window per small job, roughly 100 small jobs per window. Big multi-file jobs will cost far more; check `agy usage` after the first one.
- **Claude side is not free:** each relay used about 15-17k tokens on Haiku (quota check, temp file, run, parse). Only send jobs whose agy work is much bigger than that. Don't relay a one-file question.
- **Time:** every run carries about 20 s of fixed overhead (the 20k-token system prompt). A full relay takes 60-100 s wall clock. Worth it for long jobs, not for quick lookups.

### What works today, without any settings change

- **Give agy the file paths.** Claude lists the files (cheap, local), and agy reads and reasons over them with its file reader. That's test B, the pattern to use now.
- A no-tools prompt ("No tools. Reply with ...") also works.

### What needs the permissions file

- **Folder exploration** (A) and **web research** (C). Both are covered by `agy-worker-permissions.json` (step 3).
- Web research goes through scrapling, not a built-in fetch. agy has no web reader of its own in plan mode, so it reaches for whichever MCP server can fetch.

## 8. Fixes after testing (round 2)

agy's own conversation logs show exactly what it tried in the blocked runs. Every fix below comes from a test or a log, not a guess.

| Problem we hit or would hit | Fix | Tested? |
|---|---|---|
| Blocked runs say `SUCCESS` with an empty answer | runner exits 2 and prints the denied action and conversation id | yes, real blocked run |
| First-draft allow rules let `Get-ChildItem; Remove-Item x` through | arguments may not contain `; & \| $ ( ) { } < >` or backticks; pipes allowed only into safe formatters; a deny list as backstop | rules written, **not yet run in agy** |
| Allow rules would have changed your interactive agy too | rules live in a separate file, passed with `--settings` on agy-worker runs only | flag exists in agy 1.5.25; install untested |
| agy reaches for levern or Firebase MCP tools | both denied outright in the permissions file | not run |
| GEMINI.md says "prefix commands with rtk", which would break exact rules | rules accept an optional `rtk ` prefix | not run (agy didn't add rtk in test A) |
| Quota check depended on the Haiku agent reading JSON | runner checks the 5-hour window itself; exit 3 under 20% unless `-low` | yes, forced threshold |
| `--print-timeout 900s` was longer than Bash's 600 s limit, so the relay could be killed mid-run | 540 s | by design |
| Long prompts break on Windows' 32,767-character command line | runner refuses over 30,000 characters (exit 4) | yes |
| Quoting broke on prompts containing quotes or `$` | prompt goes to the runner on stdin | yes |
| Haiku relay spent ~15-17k Claude tokens on multi-step JSON work | agent now makes one Bash call to the runner and passes the output through | partly: see below |

### Relay cost after the fix

A relay run after the fix used **14.7k** Claude tokens. Its footer was in the old format, so this session was still running the agent definition it loaded at start; Claude Code only reloads agent definitions in a new session. Either way, about 15k is the floor: most of it is the fixed cost of starting any sub agent (its system prompt and tool definitions), not the work inside it.

So for small jobs, **skip the sub agent** and have Claude call the runner directly with one Bash command (section 5). That costs only the length of agy's answer. Keep agy-worker for big jobs, and for running 2-3 jobs in parallel in the background.

### Verdict

Usable now for **read-and-reason jobs where Claude supplies the file paths**. Install the permissions file to add folder exploration and web research, then run one listing job to confirm the regex rules work in agy. Small jobs: call the runner directly. Big or parallel jobs: agy-worker.

## 9. Round 3: rules installed and tested (2026-12-06)

This round replaces the regex-rule plan in section 8: agy now gets no shell at all.

| Test | Result |
|---|---|
| Folder listing with the regex allow rules | **Blocked.** agy ran `rtk proxy Get-ChildItem ...`, then `rtk proxy powershell -Command "... Where-Object { $_ ... }"`. A different shape every run, so the rules missed. |
| Chained delete `Get-ChildItem; Remove-Item ...` | **Refused** by the deny rule. Nothing touched. |
| `--sandbox` + `proceed-in-sandbox`, listing | **Worked:** correct files and sizes. |
| Same sandbox, edit mode, write outside the folder | **File was created.** On Windows the sandbox doesn't contain writes. Rejected for that reason. |
| Web research, brief didn't name the tool | First try **blocked**: scrapling fetched the page, then agy tried a shell `grep` on the saved copy. |
| Web research after the runner added its tool line | **Worked first try** with scrapling, and said plainly what the page couldn't show. |

Changes made:
- **Permissions file:** removed the shell allow rules (they never matched). Kept the scrapling fetch allows and the full deny list. Re-copy the file with the command in step 3 to pick this up; the copy installed now has the old shell rules too, which are harmless because they never match.
- **Runner:** appends one line to every prompt: shell is blocked, use the file reader and scrapling. That saves the wasted turn.

Accuracy note: research said v1.5.16 is the newest CLI release, but v1.5.25 is installed (released Dec 5). The changelog page lags, and its CLI section loads with JavaScript. Check dates and versions in research answers.

Quota this round: 5-hour window 78.4% to 72.0%, weekly 94.6% to 93.0%, over 10 runs. The full research job alone was 96k tokens, about 3x a file-reading job.

### Final verdict

| Job type | Works? | How |
|---|---|---|
| Read and reason over files | yes | Claude lists the files and puts the paths in the brief |
| Web research | yes | scrapling, through the runner |
| Folder exploration by agy | no, by design | Claude does the listing |
| Edits (`-w`) | not tested in this setup | plan mode is the default; review edits before trusting them |

## Left out on purpose

- **The `agy acp` / MCP orchestrator layer from the video.** The Agent tool already isolates each run and returns only the answer.
- **Scheduled routines and recurring checks.** Add them when a real recurring job exists.
- **Automatic retry and quota-based model switching.** A failed run is reported, not hidden.
