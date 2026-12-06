#!/usr/bin/env bash
# usage: [EFFORT=low] launch.sh <prompt-file> <model-suffix low|medium|high> <job-id> [timeout]
# The prompt is everything between the first and the last line that is exactly ``` (inner code fences survive).
set -u
RUN=/d/Projects/AGY/Inbounds/runs/emu-war
PF="$1"; M="$2"; ID="$3"; TO="${4:-1500s}"
P=$(awk '/^```$/{ if (!s) { s = NR; next } e = NR } { a[NR] = $0 } END { for (i = s + 1; i < e; i++) print a[i] }' "$PF")
[ -z "$P" ] && { echo "empty prompt"; exit 4; }
EFF=(); [ -n "${EFFORT:-}" ] && EFF=(--effort "$EFFORT")
cd /d/Projects/AGY/stickman-engine
"$LOCALAPPDATA/agy/bin/agy.exe" -p "$P" --disable-slash-commands "${EFF[@]}" --add-dir "D:\Projects\AGY\Inbounds" --model "gemini-4-hydrogen-$M" --mode accept-edits --output-format json --print-timeout "$TO" > "$RUN/replies/$ID.json" 2> "$RUN/replies/$ID.err"
echo "exit=$?"
