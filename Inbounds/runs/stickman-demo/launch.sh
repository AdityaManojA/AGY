#!/usr/bin/env bash
# usage: launch.sh <prompt-file> <model-suffix low|medium|high> <job-id> [timeout]
set -u
RUN=/d/Projects/AGY/Inbounds/runs/stickman-demo
PF="$1"; M="$2"; ID="$3"; TO="${4:-1500s}"
P=$(awk '/^```$/{n++; next} n==1' "$PF")
[ -z "$P" ] && { echo "empty prompt"; exit 4; }
cd /d/Projects/AGY/stickman-engine
"$LOCALAPPDATA/agy/bin/agy.exe" -p "$P" --disable-slash-commands --add-dir "D:\Projects\AGY\Inbounds" --model "gemini-4-hydrogen-$M" --mode accept-edits --output-format json --print-timeout "$TO" > "$RUN/replies/$ID.json" 2> "$RUN/replies/$ID.err"
echo "exit=$?"
