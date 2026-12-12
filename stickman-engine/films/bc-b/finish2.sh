#!/usr/bin/env bash
# Reuse 3D story (out/bc-b/video.mp4, 0..31.100 s), concat with manga2.mp4 (23 beats = 11.7484 s, trimmed to 11.750 s)
# + end.png (1.3 s) + audio/mix2.wav, and write master, IG (<10 MB), and contact sheet to D:/Projects/AGY/productions/anime-worlds/.
set -euo pipefail
cd "$(dirname "$0")/../.."

OUT_DIR="D:/Projects/AGY/productions/anime-worlds"
mkdir -p "$OUT_DIR" out/bc-b

MASTER="$OUT_DIR/bc-b2_master.mp4"
IG="$OUT_DIR/bc-b2_ig.mp4"
CONTACT="$OUT_DIR/bc-b2_contact.jpg"

ffmpeg -v error -y \
  -i out/bc-b/video.mp4 \
  -i films/bc-b/manga/manga2.mp4 \
  -loop 1 -t 1.3 -framerate 30 -i films/bc-toilet/manga/end.png \
  -i films/bc-b/audio/mix2.wav \
  -filter_complex "\
[0:v]trim=0:31.100,setpts=PTS-STARTPTS,scale=1080:1920,fps=30,setsar=1[v0];\
[1:v]trim=0:11.750,setpts=PTS-STARTPTS,scale=1080:1920,fps=30,setsar=1[v1];\
[2:v]scale=1080:1920,fps=30,setsar=1[v2];\
[v0][v1][v2]concat=n=3:v=1:a=0,format=yuv420p[vout]" \
  -map "[vout]" -map "3:a" \
  -c:v libx264 -profile:v high -crf 18 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart \
  "$MASTER"

PASSLOG="out/bc-b/ffmpeg2pass2"
ffmpeg -v error -y -i "$MASTER" -c:v libx264 -b:v 1000k -preset slow -pass 1 -passlogfile "$PASSLOG" -an -f mp4 /dev/null
ffmpeg -v error -y -i "$MASTER" -c:v libx264 -b:v 1000k -preset slow -pass 2 -passlogfile "$PASSLOG" -c:a aac -b:a 96k -movflags +faststart "$IG"

ffmpeg -v error -y -i "$MASTER" -vf "fps=0.5,scale=216:384,tile=6x4:padding=6:color=gray" -frames:v 1 "$CONTACT"

ls -lh "$MASTER" "$IG" "$CONTACT"
