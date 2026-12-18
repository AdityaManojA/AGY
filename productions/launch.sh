#!/usr/bin/env bash
# usage: [EFFORT=low|medium|high, must match the suffix] launch.sh <production> <prompt-file> <model-suffix> <job-id> [timeout]
# Works on Windows (Git Bash) and macOS: paths come from this script's own folder.
set -u
ROOT=$(cd "$(dirname "$0")/.." && pwd)
RUN=$ROOT/productions/$1; PF="$2"; M="$3"; ID="$4"; TO="${5:-1500s}"
P=$(awk '/^```$/{ if (!s) { s = NR; next } e = NR } { a[NR] = $0 } END { for (i = s + 1; i < e; i++) print a[i] }' "$PF")
[ -z "$P" ] && { echo "empty prompt"; exit 4; }
AGY=$(command -v agy || ls "$HOME/.local/bin/agy" "${LOCALAPPDATA:-}/agy/bin/agy.exe" 2>/dev/null | head -1)
[ -z "$AGY" ] && { echo "agy not found"; exit 5; }
EFF=(); [ -n "${EFFORT:-}" ] && EFF=(--effort "$EFFORT")
mkdir -p "$RUN/replies"
cd "$ROOT/stickman-engine"
"$AGY" -p "$P" --disable-slash-commands ${EFF[@]+"${EFF[@]}"} --add-dir "$ROOT/Inbounds" --add-dir "$ROOT/productions" --add-dir "$ROOT/docs" --model "gemini-4-hydrogen-$M" --mode accept-edits --output-format json --print-timeout "$TO" > "$RUN/replies/$ID.json" 2> "$RUN/replies/$ID.err"
echo "exit=$?"
