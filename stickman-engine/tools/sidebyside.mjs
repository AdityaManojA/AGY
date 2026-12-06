import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
function getOpt(flag, fallback = null) {
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : fallback;
}

const slug = getOpt('--film');
const frameArg = getOpt('--frame');
const refPath = getOpt('--ref');
const outPath = getOpt('--out');

if (!slug || frameArg === null || !refPath || !outPath) {
  console.error('Usage: node tools/sidebyside.mjs --film <slug> --frame <n> --ref <image> --out <out.jpg>');
  process.exit(1);
}

const frame = parseInt(frameArg, 10);
const absRef = path.resolve(refPath);
const absOut = path.resolve(outPath);
fs.mkdirSync(path.dirname(absOut), { recursive: true });

const tmpDir = path.join(ROOT, 'out', slug, `_sbs_tmp_${frame}`);
const capRes = spawnSync(
  process.execPath,
  [path.join(ROOT, 'tools', 'capture.mjs'), '--film', slug, '--frames', String(frame), '--out', tmpDir],
  { stdio: 'inherit' }
);

if (capRes.status !== 0) {
  console.error('sidebyside: capture failed');
  process.exit(1);
}

const ourPng = path.join(tmpDir, 'frames', `f${String(frame).padStart(5, '0')}.png`);
const refName = path.basename(absRef).replace(/[:']/g, '_');
const ourLabel = `OURS f${frame}`;
const refLabel = `REF ${refName}`;

const filter = [
  `[0:v]scale=540:960,drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='${ourLabel}':fontsize=20:fontcolor=white:box=1:boxcolor=black@0.7:x=12:y=12[left]`,
  `[1:v]scale=540:960,drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='${refLabel}':fontsize=20:fontcolor=white:box=1:boxcolor=black@0.7:x=12:y=12[right]`,
  `[left][right]hstack=inputs=2`,
].join(';');

const ffRes = spawnSync(
  'ffmpeg',
  ['-y', '-loglevel', 'error', '-i', ourPng, '-i', absRef, '-filter_complex', filter, '-q:v', '2', absOut],
  { stdio: 'inherit' }
);

fs.rmSync(tmpDir, { recursive: true, force: true });

if (ffRes.status !== 0) {
  console.error('sidebyside: ffmpeg failed');
  process.exit(1);
}

console.log(`sidebyside: ${absOut}`);
