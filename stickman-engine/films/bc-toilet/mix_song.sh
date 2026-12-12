#!/usr/bin/env bash
# Mix with the real opening song: chorus lift at song ~51 s lands on "Dimension Slash" (film 25 s); music drops out after the door punch (18.6-20.3 s) for the silence gag.
# music about 9 dB under the voice and ducked by it (the house mix.sh puts music 18 dB under, too quiet for a known song).
set -euo pipefail
cd "$(dirname "$0")/audio"
OFF=${OFF:-26.0}; DUR=42.0
ffmpeg -v error -y -ss "$OFF" -t "$DUR" -i black_catcher.mp3 -af "afade=t=in:d=0.25,volume=enable='between(t,18.6,20.3)':volume=0.03,afade=t=out:st=$(awk -v d=$DUR 'BEGIN{print d-1.6}'):d=1.6" -ar 48000 -ac 2 music.wav
rms() { ffmpeg -hide_banner -nostats -i "$1" -af volumedetect -f null - 2>&1 | awk '/mean_volume:/ {print $(NF-1); exit}'; }
VO=$(rms vo.wav); MU=$(rms music.wav)
G=$(awk -v v="$VO" -v m="$MU" 'BEGIN{printf "%.2f",(v-9)-m}')
ffmpeg -v error -y -i vo.wav -i music.wav -i sfx.wav -filter_complex "\
[0:a]highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=5:release=80:makeup=3,aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[vo][key];\
[1:a]volume=${G}dB,aformat=sample_rates=48000:channel_layouts=stereo[mu0];\
[mu0][key]sidechaincompress=threshold=0.04:ratio=3:attack=20:release=300[mu];\
[2:a]volume=-6dB,aformat=sample_rates=48000:channel_layouts=stereo[fx];\
[vo][mu][fx]amix=inputs=3:duration=longest:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9" -ar 48000 mix.wav
echo "music gain ${G} dB (voice ${VO}, music ${MU})"
