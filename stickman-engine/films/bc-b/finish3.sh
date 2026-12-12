#!/usr/bin/env bash
# Capture full 3D story + payoff ending (0..33.400 s), mux with audio/mix3.wav,
# and write master, IG (<10 MB), and contact sheet to D:/Projects/AGY/productions/anime-worlds/.
set -euo pipefail
cd "$(dirname "$0")/../.."

OUT_DIR="D:/Projects/AGY/productions/anime-worlds"
mkdir -p "$OUT_DIR" out/bc-b3

# 1. Capture full 3D frames (1002 frames @ 30 fps = 33.400 s)
node tools/capture.mjs --film bc-b --page sketch.html --out out/bc-b3 > out/bc-b3/capture.log 2>&1

# 2. Master encode: CRF 18, AAC 192k
MASTER="$OUT_DIR/bc-b3_master.mp4"
IG="$OUT_DIR/bc-b3_ig.mp4"
CONTACT="$OUT_DIR/bc-b3_contact.jpg"

ffmpeg -v error -y \
  -i out/bc-b3/video.mp4 \
  -i films/bc-b/audio/mix3.wav \
  -filter_complex "[0:v]trim=0:33.400,setpts=PTS-STARTPTS,scale=1080:1920,fps=30,setsar=1,format=yuv420p[vout]" \
  -map "[vout]" -map "1:a" \
  -c:v libx264 -profile:v high -crf 18 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart \
  "$MASTER"

# 3. Two-pass IG encode: 1000k -preset slow, AAC 96k, under 10 MB
PASSLOG="out/bc-b3/ffmpeg2pass3"
ffmpeg -v error -y -i "$MASTER" -c:v libx264 -b:v 1000k -preset slow -pass 1 -passlogfile "$PASSLOG" -an -f mp4 /dev/null
ffmpeg -v error -y -i "$MASTER" -c:v libx264 -b:v 1000k -preset slow -pass 2 -passlogfile "$PASSLOG" -c:a aac -b:a 96k -movflags +faststart "$IG"

# 4. Contact sheet: fps 1/2, 216x384, tile 6x4
ffmpeg -v error -y -i "$MASTER" -vf "fps=0.5,scale=216:384,tile=6x4:padding=6:color=gray" -frames:v 1 "$CONTACT"

ls -lh "$MASTER" "$IG" "$CONTACT"
