#!/usr/bin/env bash
# Gate for the tools chain: syntax everywhere, timeline test, and each new tool runs without crashing.
cd /d/Projects/AGY/stickman-engine || exit 9
for f in $(find src tools -name "*.js" -o -name "*.mjs"); do node --check "$f" || exit 1; done
node tools/test_timeline.mjs || exit 1
if [ -f tools/framecheck.mjs ]; then
  node tools/framecheck.mjs --film emu-war --frames 0,1100,1805 --report-only --out test/fc_gate.json || { echo "framecheck crashed"; exit 1; }
  python -I -c "import json,sys; d=json.load(open('test/fc_gate.json')); assert len(d['frames'])==3, 'expected 3 frames'; assert any(t for f in d['frames'] for t in f['texts']), 'no readable texts reported'" || exit 1
fi
if [ -f tools/names.mjs ]; then
  node tools/names.mjs --out test/names_gate.md || { echo "names.mjs crashed"; exit 1; }
  for w in outback flock lewisGun countBirds dissolve exterior-sunny emu; do grep -q "$w" test/names_gate.md || { echo "names.md missing $w"; exit 1; }; done
fi
echo GATE OK
