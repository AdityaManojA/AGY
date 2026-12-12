#!/usr/bin/env bash
# No capture: reuse existing out/aw-purple-b/video.mp4 (0 -> 40.662 s) + manga/manga.mp4 (13.281 s) + manga/end.png (1.3 s),
# add audio/mix_phonk2.wav, and overwrite master, IG (<10 MB), and contact sheet in D:/Projects/AGY/productions/anime-worlds/.
set -euo pipefail
cd "$(dirname "$0")/../.."

OUT_DIR="D:/Projects/AGY/productions/anime-worlds"
mkdir -p "$OUT_DIR" out/aw-purple-b

MASTER="$OUT_DIR/aw-purple_phonk_master.mp4"
IG="$OUT_DIR/aw-purple_phonk_ig.mp4"
CONTACT="$OUT_DIR/aw-purple_phonk_contact.jpg"

echo "ENCODE_START=$(date -Iseconds)"

# 1. Concat 0 -> manga0 (40.662 s) + manga/manga.mp4 (22 beats = 13.281 s) + manga/end.png (1.3 s) + mix_phonk2.wav
ffmpeg -v error -y \
  -i out/aw-purple-b/video.mp4 \
  -i films/aw-purple-b/manga/manga.mp4 \
  -loop 1 -t 1.3 -framerate 30 -i films/aw-purple-b/manga/end.png \
  -i films/aw-purple-b/audio/mix_phonk2.wav \
  -filter_complex "\
[0:v]trim=0:40.662,setpts=PTS-STARTPTS,scale=1080:1920,fps=30,setsar=1[v0];\
[1:v]trim=0:13.281,setpts=PTS-STARTPTS,scale=1080:1920,fps=30,setsar=1[v1];\
[2:v]scale=1080:1920,fps=30,setsar=1[v2];\
[v0][v1][v2]concat=n=3:v=1:a=0,format=yuv420p[vout]" \
  -map "[vout]" -map "3:a" \
  -c:v libx264 -profile:v high -crf 18 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart \
  "$MASTER"
echo "MASTER_DONE=$(date -Iseconds)"

# 2. Two-pass IG encode: 1000k -preset slow, AAC 96k, under 10 MB
PASSLOG="out/aw-purple-b/ffmpeg2pass_phonk2"
ffmpeg -v error -y -i "$MASTER" -c:v libx264 -b:v 1000k -preset slow -pass 1 -passlogfile "$PASSLOG" -an -f mp4 /dev/null
ffmpeg -v error -y -i "$MASTER" -c:v libx264 -b:v 1000k -preset slow -pass 2 -passlogfile "$PASSLOG" -c:a aac -b:a 96k -movflags +faststart "$IG"
echo "IG_DONE=$(date -Iseconds)"

# 3. Contact sheet: fps 1/2, 216x384, tile 6x4
ffmpeg -v error -y -i "$MASTER" -vf "fps=1/2,scale=216:384,tile=6x4" -frames:v 1 "$CONTACT"
echo "CONTACT_DONE=$(date -Iseconds)"

ls -lh "$MASTER" "$IG" "$CONTACT"
echo "FINISH_PHONK2_DONE=1"
