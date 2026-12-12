#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/../.."
mkdir -p out/aw-purple-b
P=/d/Projects/AGY/productions/anime-worlds
node tools/capture.mjs --film aw-purple-b --page sketch.html --out out/aw-purple-b
echo "CAPTURE_EXIT=$?"
ffmpeg -v error -y -i out/aw-purple-b/video.mp4 -i films/aw-purple-b/audio/mix.wav -map 0:v -map 1:a -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest "$P/aw-purple_master.mp4"
ffmpeg -v error -y -i "$P/aw-purple_master.mp4" -c:v libx264 -b:v 1000k -preset slow -pass 1 -an -f null NUL
ffmpeg -v error -y -i "$P/aw-purple_master.mp4" -c:v libx264 -b:v 1000k -preset slow -pass 2 -c:a aac -b:a 96k -movflags +faststart "$P/aw-purple_ig.mp4"
ffmpeg -v error -y -i "$P/aw-purple_master.mp4" -vf "fps=1/2,scale=216:384,tile=6x4" -frames:v 1 "$P/aw-purple_contact.jpg"
echo "FINISH_DONE=1"
