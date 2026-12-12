#!/usr/bin/env bash
# Render chosen seconds and tile them: bash films/aw-wheel/testsheet.sh 0.7 2.5 3.4 ...
set -e
cd "$(dirname "$0")/../.."
fr=$(for s in "$@"; do awk -v s=$s 'BEGIN{printf "%d,", s*30}'; done)
rm -rf out/aww-test/frames
node tools/capture.mjs --film aw-wheel --page sketch.html --frames ${fr%,} --out out/aww-test | tail -1
cd out/aww-test/frames; i=0; for f in f*.png; do cp $f s$(printf %02d $i).png; i=$((i+1)); done
ffmpeg -v error -y -i s%02d.png -vf "scale=360:640,tile=6x$(( ($# + 5) / 6 )):padding=6:color=gray" -frames:v 1 ../sheet.jpg; rm s*.png
