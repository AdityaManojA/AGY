import fs from 'node:fs';
import path from 'node:path';
import {
  TOP_KEYS,
  AUDIO_KEYS,
  CAPTION_KEYS,
  CAST_KEYS,
  SHOT_KEYS,
  TRANSITION_TYPES,
  TRANSITION_KEYS,
  CAMERA_KEYS,
  ARRIVE_KEYS,
  CAM_POSE_KEYS,
  ACTOR_KEYS,
  POSE_KEYS,
  FACE_KEYS,
  PROP_KEYS,
  PROP_ANIM_KEYS,
  SFX_KEYS,
  DEFAULT_TRANSITION_FRAMES,
} from '../src/core/timeline.js';
import { BUILDERS as SET_BUILDERS } from '../src/sets/index.js';
import { PRESET_NAMES } from '../src/light/presets.js';
import { BUILDERS as POSE_BUILDERS } from '../src/characters/poses.js';
import { MOVE_DEFAULTS } from '../src/camera/rig.js';
import { TYPE_MAP } from '../src/camera/transitions.js';

const ROOT = path.resolve(import.meta.dirname, '..');

const args = process.argv.slice(2);
function getOpt(flag) {
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : null;
}

const outArg = getOpt('--out');
if (!outArg) {
  console.error('Usage: node tools/names.mjs --out <path>');
  process.exit(1);
}
const outPath = path.resolve(outArg);

function readLines(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8').split(/\r?\n/);
}

function findLine(lines, pattern) {
  for (let i = 0; i < lines.length; i++) {
    if (typeof pattern === 'string' ? lines[i].includes(pattern) : pattern.test(lines[i])) {
      return i + 1;
    }
  }
  return 1;
}

function findConstRange(lines, name) {
  const start = findLine(lines, new RegExp(`(?:export\\s+)?const\\s+${name}\\b`));
  let end = start;
  for (let i = start - 1; i < lines.length; i++) {
    if (/^[}\]]\s*;?\s*$/.test(lines[i]) || /\)\s*;?\s*$/.test(lines[i])) {
      end = i + 1;
      break;
    }
  }
  return `${start}-${end}`;
}

function collectMatches(lines, regex, groupIdx = 1) {
  const items = [];
  const seen = new Set();
  for (let i = 0; i < lines.length; i++) {
    const g = new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : `${regex.flags}g`);
    let m;
    while ((m = g.exec(lines[i])) !== null) {
      const val = m[groupIdx];
      if (!seen.has(val)) {
        seen.add(val);
        items.push({ val, line: i + 1 });
      }
    }
  }
  return items;
}

function parseAnchors(lines, startLine = 1, endLine = lines.length) {
  const anchors = [];
  let inBlock = false;
  for (let i = startLine - 1; i < Math.min(endLine, lines.length); i++) {
    const line = lines[i];
    if (!inBlock) {
      if (/\banchors\s*[:=]\s*\{/.test(line)) {
        inBlock = true;
      }
      continue;
    }
    if (/^\s*\}/.test(line)) break;
    const m = line.match(/^\s*['"]?([A-Za-z0-9_.]+)['"]?\s*:\s*(\[[^\]]+\])/);
    if (m) {
      anchors.push({ name: m[1], pos: m[2], line: i + 1 });
    }
  }
  return anchors;
}

function backtickList(iter) {
  return [...iter].map((s) => `\`${s}\``).join(', ');
}

const timelineLines = readLines('src/core/timeline.js');
const rigLines = readLines('src/camera/rig.js');
const transLines = readLines('src/camera/transitions.js');
const presetsLines = readLines('src/light/presets.js');
const posesLines = readLines('src/characters/poses.js');
const facesLines = readLines('src/characters/faces.js');
const hairLines = readLines('src/characters/hairHatsProps.js');
const emuLines = readLines('src/characters/Emu.js');
const charLines = readLines('src/characters/Character.js');
const mainLines = readLines('src/main.js');
const outbackLines = readLines('src/sets/outback.js');
const deskPropsLines = readLines('src/sets/deskProps.js');
const insertsLines = readLines('src/sets/inserts.js');
const flockLines = readLines('src/sets/flock.js');
const warPropsLines = readLines('src/sets/warProps.js');
const synthLines = readLines('tools/audio/synth.py');

const out = [];

// 1. film.json Keys
out.push('# stickman-engine Reference Card', '');
out.push('## 1. film.json Keys (timeline.js)');
out.push('| Level | Allowed Keys | Source |');
out.push('|---|---|---|');
const keyRows = [
  ['root', TOP_KEYS, 'TOP_KEYS'],
  ['root.audio', AUDIO_KEYS, 'AUDIO_KEYS'],
  ['root.captions', CAPTION_KEYS, 'CAPTION_KEYS'],
  ['cast.\\<id\\>', CAST_KEYS, 'CAST_KEYS'],
  ['shot', SHOT_KEYS, 'SHOT_KEYS'],
  ['transitionIn', TRANSITION_KEYS, 'TRANSITION_KEYS'],
  ['camera', CAMERA_KEYS, 'CAMERA_KEYS'],
  ['camera.arrive', ARRIVE_KEYS, 'ARRIVE_KEYS'],
  ['camera.to / arrive.from', CAM_POSE_KEYS, 'CAM_POSE_KEYS'],
  ['actor', ACTOR_KEYS, 'ACTOR_KEYS'],
  ['actor.poses[]', POSE_KEYS, 'POSE_KEYS'],
  ['actor.faces[]', FACE_KEYS, 'FACE_KEYS'],
  ['prop', PROP_KEYS, 'PROP_KEYS'],
  ['prop.anim[]', PROP_ANIM_KEYS, 'PROP_ANIM_KEYS'],
  ['sfx[]', SFX_KEYS, 'SFX_KEYS'],
];
for (const [level, setObj, constName] of keyRows) {
  out.push(`| ${level} | ${backtickList(setObj)} | timeline.js:${findConstRange(timelineLines, constName)} |`);
}
const driftKeys = ['push', 'orbitDeg', 'rollDeg', 'pedestal', 'truck', 'follow', 'targetId', 'snapAt', 'snapMm', 'revealFrom', 'shake'];
out.push(`| camera.drift | ${backtickList(driftKeys)} | rig.js:${findLine(rigLines, 'resolveDrift')} |`);
out.push('');

// 2. Sets: setOpts & Anchors
out.push(`## 2. Sets: setOpts & Anchors (${backtickList(Object.keys(SET_BUILDERS))})`);

function emitSetSection(title, relFile, lines, setOptsRows, startLine = 1, endLine = lines.length) {
  out.push(`### ${title}`);
  if (setOptsRows.length > 0) {
    out.push('| setOpts Key | Default / Type | Source |');
    out.push('|---|---|---|');
    for (const [k, def, ln] of setOptsRows) {
      out.push(`| \`${k}\` | ${def} | ${relFile}:${ln} |`);
    }
    out.push('');
  }
  const anchors = parseAnchors(lines, startLine, endLine);
  if (anchors.length > 0) {
    out.push('| Anchor | [x, y, z] | Source |');
    out.push('|---|---|---|');
    for (const a of anchors) {
      out.push(`| \`${a.name}\` | \`${a.pos}\` | ${relFile}:${a.line} |`);
    }
    out.push('');
  }
}

emitSetSection('outback', 'outback.js', outbackLines, [
  ['board', "string or `'none'` (def `'DAY 1'`)", findLine(outbackLines, 'opts.board')],
  ['posters', 'array of `{ at, text, kind }`', findLine(outbackLines, 'opts.posters')],
  ['flock', '`{ count, area, behaviour, seed }`', findLine(outbackLines, 'opts.flock')],
]);

const validItemsLine = findLine(deskPropsLines, 'VALID_ITEMS');
emitSetSection('desk-props', 'deskProps.js', deskPropsLines, [
  ['item', "`'newspaper'`, `'tally'`, `'letter'` (def `'newspaper'`)", validItemsLine],
  ['headline', 'string (newspaper)', findLine(deskPropsLines, 'opts.headline')],
  ['birds', 'number (tally, def `986`)', findLine(deskPropsLines, 'opts.birds')],
  ['bullets', 'number (tally, def `9860`)', findLine(deskPropsLines, 'opts.bullets')],
]);

const buildHallStart = findLine(insertsLines, 'export function buildHall');
emitSetSection('office-desk', 'inserts.js', insertsLines, [
  ['paperTitle', 'string', findLine(insertsLines, 'opts.paperTitle')],
  ['paperLines', 'array of string or `{ text, px, y, color }`', findLine(insertsLines, 'opts.paperLines')],
  ['stampText', "string (def `'INSURED'`)", findLine(insertsLines, 'opts.stampText')],
], 1, buildHallStart - 1);

emitSetSection('hall', 'inserts.js', insertsLines, [
  ['scrollText', 'string (`\\n` splits lines)', findLine(insertsLines, 'opts.scrollText')],
  ['bannerText', 'string (optional)', findLine(insertsLines, 'opts.bannerText')],
], buildHallStart, insertsLines.length);

// 3. Props & Animations
out.push('## 3. Props & Animations');
out.push('| Set | Prop ID | Anim `do` | Source |');
out.push('|---|---|---|---|');
const lewisAnims = collectMatches(warPropsLines, /a\.do\s*===\s*'([^']+)'/);
out.push(`| outback | \`flock\` | (see Flock) | outback.js:${findLine(outbackLines, "ps.id === 'flock'")} |`);
out.push(`| outback | \`lewisGun\`, \`lewisGun2\` | ${backtickList(lewisAnims.slice(0, 2).map((x) => x.val))} | warProps.js:${lewisAnims[0]?.line || 1} |`);
const truckAnims = collectMatches(warPropsLines, /a\.do\s*===\s*'([^']+)'/).slice(2, 5);
out.push(`| outback | \`truck\` | ${backtickList(truckAnims.map((x) => x.val))} | warProps.js:${truckAnims[0]?.line || 1} |`);
out.push(`| outback | \`casings\` | \`pile\` | warProps.js:${findLine(warPropsLines, "a.do === 'pile'")} |`);
out.push(`| outback | \`ammo\`, \`wrench\` | — | outback.js:${findLine(outbackLines, 'propMap')} |`);
const deskAnims = collectMatches(deskPropsLines, /a\.do\s*===\s*'([^']+)'/);
out.push(`| desk-props | \`newspaper\`, \`tally\`, \`letter\`, \`lamp\` | ${backtickList(deskAnims.map((x) => x.val))} | deskProps.js:${deskAnims[0]?.line || 1} |`);
const insertAnims = collectMatches(insertsLines, /a\.do\s*===\s*'([^']+)'/);
out.push(`| office-desk / hall | \`policy\`, \`stamp\`, \`wipeCrate\`, \`scroll\`, \`lectern\`, \`banner\` | ${backtickList(insertAnims.map((x) => x.val))} | inserts.js:${insertAnims[0]?.line || 1} |`);
out.push('');

// 4. Flock
out.push('## 4. Flock (flock.js)');
out.push('| Behaviour | Source |');
out.push('|---|---|');
const flockBehs = collectMatches(flockLines, /(?:beh|curr\.do)\s*===\s*'([^']+)'/);
for (const b of flockBehs) {
  out.push(`| \`${b.val}\` | flock.js:${b.line} |`);
}
out.push('');

// 5. Light Presets
out.push('## 5. Light Presets (light/presets.js)');
out.push(`${backtickList(PRESET_NAMES)} (presets.js:${findConstRange(presetsLines, 'PRESET_NAMES')})`);
out.push('');

// 6. Characters
out.push('## 6. Characters (Character.js, Emu.js, poses.js, faces.js, hairHatsProps.js)');
out.push('| Category | Values | Source |');
out.push('|---|---|---|');
out.push(`| \`species\` | \`human\` (default), \`emu\` | Character.js:${findLine(charLines, "species === 'emu'")} |`);
const hats = collectMatches(hairLines, /hatKey\s*===\s*'([^']+)'/);
out.push(`| \`hat\` | ${backtickList(hats.map((x) => x.val))} | hairHatsProps.js:${hats[0]?.line || 1}-${hats[hats.length - 1]?.line || 1} |`);
const hairs = collectMatches(hairLines, /hairKey\s*===\s*'([^']+)'/);
out.push(`| \`hair\` | ${backtickList(hairs.map((x) => x.val))} | hairHatsProps.js:${hairs[0]?.line || 1}-${hairs[hairs.length - 1]?.line || 1} |`);
const bodyExtras = collectMatches(hairLines, /has\('([^']+)'\)/);
out.push(`| \`extras\` (body) | ${backtickList(bodyExtras.map((x) => x.val))} | hairHatsProps.js:${bodyExtras[0]?.line || 1}-${bodyExtras[bodyExtras.length - 1]?.line || 1} |`);
out.push(`| Human \`poses\` | ${backtickList(Object.keys(POSE_BUILDERS))} | poses.js:${findConstRange(posesLines, 'BUILDERS')} |`);
const emuPoses = ['stand', ...collectMatches(emuLines, /activePose\s*===\s*'([^']+)'/).map((x) => x.val)];
out.push(`| Emu \`poses\` | ${backtickList(emuPoses)} | Emu.js:${findLine(emuLines, "activePose === 'walk'")} |`);
for (const [mapName, label] of [
  ['eyesMap', 'Human `faces.eyes`'],
  ['browsMap', 'Human `faces.brows`'],
  ['mouthMap', 'Human `faces.mouth`'],
  ['extrasMap', 'Human `faces.extras`'],
]) {
  const vals = collectMatches(facesLines, new RegExp(`reg\\(${mapName},\\s*'([^']+)'`));
  out.push(`| ${label} | ${backtickList(vals.map((x) => x.val))} | faces.js:${vals[0]?.line || 1}-${vals[vals.length - 1]?.line || 1} |`);
}
const emuBrows = collectMatches(emuLines, /regFace\(browsMap,\s*'([^']+)'/);
out.push(`| Emu \`faces.eyes\` | \`dot\`, \`wide\`, \`narrow\`, \`side\` | Emu.js:${findLine(emuLines, "['dot', 'wide', 'narrow', 'side']")} |`);
out.push(`| Emu \`faces.brows\` | ${backtickList(emuBrows.map((x) => x.val))} | Emu.js:${emuBrows[0]?.line || 1}-${emuBrows[emuBrows.length - 1]?.line || 1} |`);
out.push(`| \`talk\`, \`impacts\`, \`leaps\`, \`holds\` | shot-relative arrays | main.js:${findLine(mainLines, 'actorSpec.talk')}-${findLine(mainLines, 'char.holdFrom')} |`);
out.push('');

// 7. Camera & Transitions
out.push('## 7. Camera & Transitions (rig.js, timeline.js, transitions.js)');
out.push('| Move Preset | arriveFrames | Default drift | Source |');
out.push('|---|---|---|---|');
const moveStart = findLine(rigLines, 'MOVE_DEFAULTS');
for (const [name, cfg] of Object.entries(MOVE_DEFAULTS)) {
  const ln = findLine(rigLines.slice(moveStart - 1), new RegExp(`^\\s*${name}:`)) + moveStart - 1;
  out.push(`| \`${name}\` | ${cfg.arriveFrames} | \`${JSON.stringify(cfg.drift)}\` | rig.js:${ln} |`);
}
out.push('');
out.push('| Transition `type` | Default `frames` | Source |');
out.push('|---|---|---|');
for (const t of TRANSITION_TYPES) {
  const defFrames = DEFAULT_TRANSITION_FRAMES[t] ?? 0;
  const src = t in TYPE_MAP ? `timeline.js:${findLine(timelineLines, `'${t}'`)} / transitions.js:${findConstRange(transLines, 'TYPE_MAP')}` : `timeline.js:${findLine(timelineLines, `'${t}'`)}`;
  out.push(`| \`${t}\` | ${defFrames} | ${src} |`);
}
out.push('');

// 8. Sound Effect Names
const soundsStart = findLine(synthLines, /^SOUNDS\s*=/);
const soundItems = [];
let soundsEnd = soundsStart;
for (let i = soundsStart; i < synthLines.length; i++) {
  if (/^\}/.test(synthLines[i])) {
    soundsEnd = i + 1;
    break;
  }
  const m = synthLines[i].match(/^\s*"([^"]+)"\s*:/);
  if (m) soundItems.push(m[1]);
}
out.push(`## 8. Sound Effect Names (tools/audio/synth.py:${soundsStart}-${soundsEnd})`);
out.push(backtickList(soundItems));
out.push('');

// 9. Framing Heights
out.push('## 9. Framing Heights');
out.push('| Subject | Metric | Value (m) | Source |');
out.push('|---|---|---|---|');
out.push(`| Human | Head diameter | \`0.50\` | Character.js:${findLine(charLines, 'HEAD_DIAMETER_M')} |`);
out.push(`| Emu | Head centre above feet (stand) | \`1.69\` | Emu.js:${findLine(emuLines, 'let headPos =')} |`);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, `${out.join('\n')}\n`);
console.log(`wrote ${out.length} lines -> ${outPath}`);
