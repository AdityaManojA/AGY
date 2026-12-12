#!/usr/bin/env bash
# Final mix: voice (films/bc-roblox/audio/vo.wav) + Black Catcher (film 0-33.9 s, ducked) + sfx;
# the SHAKISOFF Yami phonk enters in its pre-drop dip and drops at film 34.382 (song 17.486),
# plays loud under the manga ending (from 41.86) and fades on the THE END card. Total 54.91 s.
set -euo pipefail
cd "$(dirname "$0")/audio"
SRC="../../bc-toilet/audio"
DUR=54.91; P0=33.8; PSONG=16.904
ffmpeg -v error -y -ss 26.0 -t 34.2 -i "$SRC/black_catcher.mp3" -af "afade=t=in:d=0.25,volume=enable='between(t,18.6,20.3)':volume=0.03,afade=t=out:st=33.6:d=0.4" -ar 48000 -ac 2 bc.wav
ffmpeg -v error -y -ss $PSONG -t $(awk -v d=$DUR -v p=$P0 'BEGIN{print d-p}') -i "$SRC/yami_phonk.wav" -af "afade=t=in:d=0.1,afade=t=out:st=$(awk -v d=$DUR -v p=$P0 'BEGIN{print d-p-1.2}'):d=1.2,adelay=$(awk -v p=$P0 'BEGIN{print int(p*1000)}')|$(awk -v p=$P0 'BEGIN{print int(p*1000)}')" -ar 48000 -ac 2 phonk.wav
rms() { ffmpeg -hide_banner -nostats -i "$1" -af volumedetect -f null - 2>&1 | awk '/mean_volume:/ {print $(NF-1); exit}'; }
VO=$(rms vo.wav); BC=$(rms bc.wav)
G=$(awk -v v="$VO" -v m="$BC" 'BEGIN{printf "%.2f",(v-9)-m}')
ffmpeg -v error -y -i vo.wav -i bc.wav -i "$SRC/sfx.wav" -i phonk.wav -filter_complex "\
[0:a]highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=5:release=80:makeup=3,aformat=sample_rates=48000:channel_layouts=stereo,apad,asplit=2[vo][key];\
[1:a]volume=${G}dB,aformat=sample_rates=48000:channel_layouts=stereo[bc];\
[3:a]volume=-10dB,volume=enable='gte(t,41.86)':volume=2.0,aformat=sample_rates=48000:channel_layouts=stereo[ph];\
[bc][ph]amix=inputs=2:duration=longest:normalize=0[mu0];\
[mu0][key]sidechaincompress=threshold=0.04:ratio=3:attack=20:release=300[mu];\
[2:a]volume=-6dB,aformat=sample_rates=48000:channel_layouts=stereo[fx];\
[vo][mu][fx]amix=inputs=3:duration=first:normalize=0,atrim=0:$DUR,loudnorm=I=-14:TP=-1.5:LRA=9" -ar 48000 mix_final.wav
echo "bc gain $G dB"
