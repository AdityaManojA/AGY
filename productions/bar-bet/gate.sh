#!/usr/bin/env bash
# usage: gate.sh <test-film-slug> <file-or-dir>...   syntax on the job's files, timeline test, emu-war and straw-hat still validate, 3 test frames render.
cd /d/Projects/AGY/stickman-engine || exit 9
SLUG=$1; shift
for f in $(find "$@" -name "*.js" -o -name "*.mjs" 2>/dev/null); do node --check "$f" || exit 1; done
node tools/test_timeline.mjs || exit 1
node -e "const fs=require('fs');import('./src/core/timeline.js').then(m=>{for(const s of ['straw-hat','emu-war'])m.validateFilm(JSON.parse(fs.readFileSync('films/'+s+'/film.json','utf8')));console.log('old films valid')})" || exit 1
[ -f films/$SLUG/film.json ] || { echo "films/$SLUG/film.json missing"; exit 1; }
timeout 600 node tools/capture.mjs --film $SLUG --frames 0,60,150 --scale 0.5 --out out/gate-$SLUG 2>&1 | tail -15
ls out/gate-$SLUG/frames/*.png >/dev/null 2>&1 || { echo "no frames rendered for $SLUG"; exit 1; }
[ "$(ls out/gate-$SLUG/frames/*.png | wc -l)" -ge 3 ] || { echo "fewer than 3 frames rendered"; exit 1; }
echo GATE OK
