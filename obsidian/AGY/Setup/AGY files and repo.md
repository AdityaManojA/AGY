---
tags: [agy]
up: "[[AGY]]"
---

Part of [[AGY]] > Setup. Snapshot taken 2026-12-10; the files on disk are the live copies. How they fit together is in [[AGY setup]].

## GitHub repo

- Repo: AdityaManojA/AGY (private), branch `main`. The local clone is `D:\Projects\AGY`.
- The first push on 2026-12-07 had 1,288 files, 361 MB in total. The largest file was 11 MB.
- Left out by the root `.gitignore`:
  - Videos: `*.mp4`, `*.mov`, `*.webm`, `*.mkv`, `*.avi`.
  - Render output: `out/` (about 12 GB), plus the PNG and JPG frames under `stickman-engine/test/`.
  - `node_modules/`, `__pycache__/` and `.env*`.
- Can the videos go in? The 3D Styles Pack videos would fit (358 MB, every file under GitHub's 100 MB limit). `out/` would not fit as plain git; it needs Git LFS, releases or Drive.
- Commits use the GitHub noreply email and never carry Claude attribution.
- The agy subagent skill was published separately by another session, to github.com/AdityaManojA/claude-agy-subagent.

## Files that live outside the repo

| File | What it is |
|---|---|
| `C:\Users\adity\.claude\scripts\agy-run.sh` | The runner: one headless agy job, with a quota check and exit codes |
| `C:\Users\adity\.claude\agents\agy-worker.md` | The Claude Code sub agent that relays a job to the runner |
| `C:\Users\adity\.gemini\antigravity-cli\agy-worker-permissions.json` | The permissions agy runs with. A template copy is in the repo at `Inbounds\agy-worker-permissions.json` |

## agy-run.sh

```bash
#!/usr/bin/env bash
# Run one headless agy job and fail loudly. Prompt comes on stdin.
# Usage: agy-run.sh [-m model] [-d dir] [-w]   (-w = writes allowed)
# Exit: 0 ok, 1 agy error, 2 permission denied / empty answer, 3 quota low, 4 prompt too long
set -u
AGY="${LOCALAPPDATA:-$HOME/AppData/Local}/agy/bin/agy.exe"  # full path: Git Bash PATH lacks it
PERMS="$HOME/.gemini/antigravity-cli/agy-worker-permissions.json"  # per-run rules, only if you created it
model=gemini-4-hydrogen-medium; dir=.; mode=plan
while getopts "m:d:w" o; do case $o in m) model=$OPTARG;; d) dir=$OPTARG;; w) mode=accept-edits;; *) exit 64;; esac; done

prompt=$(cat)
[ -n "$prompt" ] || { echo "agy-run: empty prompt on stdin" >&2; exit 64; }
# Headless agy can't get shell approval and writes each command differently, so steer it to tools that work.
prompt+=$'\n\n(Shell commands are blocked in this run. Read files with your file reader; fetch web pages with the scrapling make_request MCP tool. If you need a file list you cannot get, say so.)'
# Windows caps a command line at 32767 chars and agy takes the prompt as an argument.
[ ${#prompt} -le 30000 ] || { echo "agy-run: prompt is ${#prompt} chars, over 30000. Split the job or point agy at files instead of pasting them." >&2; exit 4; }

# 5-hour window gate: quick (-low) jobs may run on a low window, others may not.
q=$("$AGY" usage --json 2>/dev/null | python -I -c "import json,sys
d=json.load(sys.stdin)
b=[b for g in d['command']['data']['groups'] for b in g['buckets'] if b['window']=='5h'][0]
print(b['remaining_fraction'], b['reset_time'])" 2>/dev/null)
if [ -n "$q" ]; then
  set -- $q
  if [[ $model != *-low ]] && python -I -c "import sys; sys.exit(0 if float(sys.argv[1]) < float(sys.argv[2]) else 1)" "$1" "${AGY_MIN_5H:-0.2}"; then
    echo "agy-run: 5-hour window at $(python -I -c "print(round(float('$1')*100))")%, resets $2. Use -m gemini-4-hydrogen-low, do it on Claude, or wait." >&2; exit 3
  fi
else
  echo "agy-run: could not read quota, running anyway" >&2
fi

settings=(); [ -f "$PERMS" ] && settings=(--settings "$PERMS")
err=$(mktemp); trap 'rm -f "$err"' EXIT
# 540s keeps agy under the 600s ceiling of a foreground Bash call.
out=$(cd "$dir" && "$AGY" -p "$prompt" --disable-slash-commands --model "$model" --mode "$mode" "${settings[@]}" \
      --output-format json --print-timeout 540s 2>"$err")
rc=$?

printf '%s' "$out" | python -I -c "import json,sys
raw=sys.stdin.read(); err=open(sys.argv[1],encoding='utf-8',errors='replace').read().strip()
try: d=json.loads(raw)
except Exception:
    print('agy-run: agy gave no JSON (exit %s).' % sys.argv[2]); print(err or raw[:2000]); sys.exit(1)
den=d.get('denied_actions') or []
if den or not (d.get('response') or '').strip():
    print('agy-run: blocked or empty answer. Denied: %s' % ', '.join('%s/%s'%(x.get('action'),x.get('display_name')) for x in den) or 'none listed')
    if err: print(err)
    print('conversation %s' % d.get('conversation_id')); sys.exit(2)
if d.get('status')!='SUCCESS':
    print('agy-run: status %s' % d.get('status')); print(err or raw[:2000]); sys.exit(1)
u=d.get('usage',{})
print(d['response'].rstrip())
print('\n[agy: %s, %.0fs, %s tokens, conversation %s]' % (sys.argv[3], d.get('duration_seconds',0), u.get('total_tokens','?'), d.get('conversation_id')))
" "$err" "$rc" "$model"
```

## agy-worker.md

````markdown
---
name: agy-worker
description: Hands a self-contained task to the Antigravity CLI (agy, Gemini 4 Hydrogen) so it runs on the Antigravity quota instead of Claude's. Use for heavy, well-defined work like multi-file audits, bulk checks, research summaries and large builds; not for one-file questions, since each relay costs about 15k Claude tokens and a minute. Give it the file paths to read: agy can't list folders unless the permissions file is installed. Read-only by default; it edits files only when the prompt says "writes allowed". Keep complex architecture, sensitive client communication and final copy on Claude. Never run more than 3 of these at once: agy's 5-hour quota window trips fast.
tools: Bash
model: haiku
---

You are a thin relay to the Antigravity CLI. Do not do the task yourself. Run it through the script and return what the script prints.

1. From the prompt, take:
   - **task**: the full instruction for agy, with every path, constraint and answer format the caller gave.
   - **dir**: the caller's folder, otherwise the current directory.
   - **model**: `gemini-4-hydrogen-medium` unless the caller names one. `-low` for quick checks, `-high`/`-xhigh` only if asked.
   - **writes**: add `-w` only if the prompt literally says "writes allowed".
2. Run, with a Bash timeout of 600000 ms:

```bash
bash ~/.claude/scripts/agy-run.sh -m <model> -d "<dir>" <-w if writes allowed> <<'TASK'
<task>
TASK
```

3. Reply with the script's output unchanged, plus its exit code if it was not 0:
   - 2: agy was blocked (permissions) or answered empty. Do not retry.
   - 3: the 5-hour quota is low. Do not retry.
   - 4: the prompt is too long. Tell the caller to split it.
   - 1: agy error. You may retry once if the message looks transient (timeout, network).

Never pass `--dangerously-skip-permissions`, never add `-w` on your own judgement, never answer the task yourself.
````

## agy-worker-permissions.json

```json
{
  "permissions": {
    "allow": [
      "mcp(scrapling/make_request)",
      "mcp(scrapling/browser_fetch_once)",
      "read_file(D:\\Projects\\AGY\\**)",
      "read_file(D:/Projects/AGY/**)"
    ],
    "deny": [
      "command(regex:.*\\b(Remove-Item|rm|del|erase|rd|rmdir|Set-Content|Add-Content|Out-File|Move-Item|mv|Rename-Item|Invoke-WebRequest|iwr|Invoke-RestMethod|irm|curl|wget|Start-Process)\\b.*)",
      "command(regex:.*\\bgit (push|reset|clean|checkout|commit|rebase)\\b.*)",
      "mcp(levern/*)",
      "mcp(firebase-mcp-server/*)"
    ]
  }
}
```
