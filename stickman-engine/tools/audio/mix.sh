#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 1 ]; then
  echo "Usage: $0 films/<slug>" >&2
  exit 1
fi

AUDIO_DIR="${1%/}/audio"
VO="$AUDIO_DIR/vo.wav"
MUSIC="$AUDIO_DIR/music.wav"
SFX="$AUDIO_DIR/sfx.wav"
MIX="$AUDIO_DIR/mix.wav"
VO_PROC="$AUDIO_DIR/.vo_proc.wav"

for f in "$VO" "$MUSIC" "$SFX"; do
  if [ ! -f "$f" ]; then
    echo "Missing input file: $f" >&2
    exit 1
  fi
done

cleanup() {
  rm -f "$VO_PROC"
}
trap cleanup EXIT

json_val() {
  printf '%s\n' "$1" | tr -d '\r' | awk -v k="\"$2\"" '$0 ~ k { gsub(/[",]/, "", $NF); print $NF; exit }'
}

# 1. Process voice (no silence removal; word timings already match)
ffmpeg -hide_banner -nostats -y -i "$VO" \
  -af "highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=5:release=80:makeup=3,aformat=channel_layouts=stereo" \
  -ar 48000 -ac 2 -c:a pcm_s16le "$VO_PROC" 2>/dev/null

# 2. Measure voice RMS, music RMS, and SFX peak
VO_RMS=$(ffmpeg -hide_banner -nostats -i "$VO_PROC" -af volumedetect -f null - 2>&1 \
  | awk '/mean_volume:/ {print $(NF-1); exit}')
MUSIC_RMS=$(ffmpeg -hide_banner -nostats -i "$MUSIC" -af volumedetect -f null - 2>&1 \
  | awk '/mean_volume:/ {print $(NF-1); exit}')
SFX_PEAK=$(ffmpeg -hide_banner -nostats -i "$SFX" -af volumedetect -f null - 2>&1 \
  | awk '/max_volume:/ {print $(NF-1); exit}')

# Music RMS 18 dB under processed voice RMS; SFX peaks ~15 dB under voice RMS
MUSIC_GAIN_DB=$(awk -v vo="$VO_RMS" -v mu="$MUSIC_RMS" 'BEGIN { printf "%.3f", (vo - 18.0) - mu }')
SFX_GAIN_DB=$(awk -v vo="$VO_RMS" -v pk="$SFX_PEAK" 'BEGIN {
  if (pk == "-inf" || pk + 0 < -80) printf "0.000";
  else printf "%.3f", (vo - 15.0) - pk;
}')
MUSIC_VO_DIFF_DB=$(awk -v mu="$MUSIC_RMS" -v g="$MUSIC_GAIN_DB" -v vo="$VO_RMS" \
  'BEGIN { printf "%.2f", (mu + g) - vo }')

FILTER_MIX="[0:a]aformat=sample_rates=48000:channel_layouts=stereo[vo];\
[1:a]volume=${MUSIC_GAIN_DB}dB,aformat=sample_rates=48000:channel_layouts=stereo[mu];\
[2:a]volume=${SFX_GAIN_DB}dB,aformat=sample_rates=48000:channel_layouts=stereo[fx];\
[vo][mu][fx]amix=inputs=3:duration=longest:dropout_transition=0:normalize=0"

# 3. Loudnorm pass 1 (measure)
PASS1_LOG=$(ffmpeg -hide_banner -nostats -i "$VO_PROC" -i "$MUSIC" -i "$SFX" \
  -filter_complex "${FILTER_MIX},loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json" \
  -f null - 2>&1)

M_I=$(json_val "$PASS1_LOG" "input_i")
M_TP=$(json_val "$PASS1_LOG" "input_tp")
M_LRA=$(json_val "$PASS1_LOG" "input_lra")
M_THRESH=$(json_val "$PASS1_LOG" "input_thresh")
M_OFFSET=$(json_val "$PASS1_LOG" "target_offset")

# 4. Loudnorm pass 2 (apply measured values)
PASS2_LOG=$(ffmpeg -hide_banner -nostats -y -i "$VO_PROC" -i "$MUSIC" -i "$SFX" \
  -filter_complex "${FILTER_MIX},loudnorm=I=-14:TP=-1.5:LRA=7:measured_I=${M_I}:measured_TP=${M_TP}:measured_LRA=${M_LRA}:measured_thresh=${M_THRESH}:offset=${M_OFFSET}:linear=true:print_format=json" \
  -ar 48000 -ac 2 -c:a pcm_s16le "$MIX" 2>&1)

OUT_I=$(json_val "$PASS2_LOG" "output_i")
OUT_TP=$(json_val "$PASS2_LOG" "output_tp")
OUT_LRA=$(json_val "$PASS2_LOG" "output_lra")

printf "Integrated loudness: %s LUFS\n" "$OUT_I"
printf "True peak: %s dBTP\n" "$OUT_TP"
printf "Loudness range: %s LU\n" "$OUT_LRA"
printf "Music-to-voice RMS diff: %s dB\n" "$MUSIC_VO_DIFF_DB"
