#!/usr/bin/env bash
# usage: [EFFORT=low|medium|high, must match the suffix] launch.sh <production> <prompt-file> <model-suffix> <job-id> [timeout]
set -u
RUN=/d/Projects/AGY/productions/$1; PF="$2"; M="$3"; ID="$4"; TO="${5:-1500s}"
P=$(awk '/^```$/{ if (!s) { s = NR; next } e = NR } { a[NR] = $0 } END { for (i = s + 1; i < e; i++) print a[i] }' "$PF")
[ -z "$P" ] && { echo "empty prompt"; exit 4; }
EFF=(); [ -n "${EFFORT:-}" ] && EFF=(--effort "$EFFORT")
mkdir -p "$RUN/replies"
cd /d/Projects/AGY/stickman-engine
"$LOCALAPPDATA/agy/bin/agy.exe" -p "$P" --disable-slash-commands "${EFF[@]}" --add-dir "D:\Projects\AGY\Inbounds" --add-dir "D:\Projects\AGY\productions" --model "gemini-4-hydrogen-$M" --mode accept-edits --output-format json --print-timeout "$TO" > "$RUN/replies/$ID.json" 2> "$RUN/replies/$ID.err"
echo "exit=$?"
