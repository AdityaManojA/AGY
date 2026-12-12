#!/usr/bin/env bash
# Capture 3D story (0..31.100 s), concat with manga.mp4 + end.png (1.3 s) + audio/mix.wav,
# and write master, IG (<10 MB), and contact sheet to D:/Projects/AGY/productions/anime-worlds/.
set -euo pipefail
cd "$(dirname "$0")/../.."

OUT_DIR="D:/Projects/AGY/productions/anime-worlds"
mkdir -p "$OUT_DIR" out/bc-b

# 1. Capture 3D story frames
node tools/capture.mjs --film bc-b --page sketch.html --out out/bc-b > out/bc-b/capture.log 2>&1

# 2-4. Concat 0..31.100 s + manga.mp4 (22 beats = 11.750 s) + end.png (1.3 s) + mix.wav -> master (CRF 18, AAC 192k)
MASTER="$OUT_DIR/bc-b_master.mp4"
IG="$OUT_DIR/bc-b_ig.mp4"
CONTACT="$OUT_DIR/bc-b_contact.jpg"

ffmpeg -v error -y \
  -i out/bc-b/video.mp4 \
  -i films/bc-toilet/manga/manga.mp4 \
  -loop 1 -t 1.3 -framerate 30 -i films/bc-toilet/manga/end.png \
  -i films/bc-b/audio/mix.wav \
  -filter_complex "\
[0:v]trim=0:31.100,setpts=PTS-STARTPTS,scale=1080:1920,fps=30,setsar=1[v0];\
[1:v]trim=0:11.750,setpts=PTS-STARTPTS,scale=1080:1920,fps=30,setsar=1[v1];\
[2:v]scale=1080:1920,fps=30,setsar=1[v2];\
[v0][v1][v2]concat=n=3:v=1:a=0,format=yuv420p[vout]" \
  -map "[vout]" -map "3:a" \
  -c:v libx264 -profile:v high -crf 18 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart \
  "$MASTER"

# 5. Two-pass IG encode: 1000k -preset slow, AAC 96k, under 10 MB
PASSLOG="out/bc-b/ffmpeg2pass"
ffmpeg -v error -y -i "$MASTER" -c:v libx264 -b:v 1000k -preset slow -pass 1 -passlogfile "$PASSLOG" -an -f mp4 /dev/null
ffmpeg -v error -y -i "$MASTER" -c:v libx264 -b:v 1000k -preset slow -pass 2 -passlogfile "$PASSLOG" -c:a aac -b:a 96k -movflags +faststart "$IG"

# 6. Contact sheet: fps 1/2, 216x384, tile 6x4
ffmpeg -v error -y -i "$MASTER" -vf "fps=0.5,scale=216:384,tile=6x4:padding=6:color=gray" -frames:v 1 "$CONTACT"

ls -lh "$MASTER" "$IG" "$CONTACT"
