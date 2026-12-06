import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
function getOpt(flag, fallback = null) {
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : fallback;
}

const dir = getOpt('--dir');
const every = Math.max(1, parseInt(getOpt('--every', '15'), 10));
const cols = Math.max(1, parseInt(getOpt('--cols', '6'), 10));
const fps = parseFloat(getOpt('--fps', '30'));
const outPath = getOpt('--out');

if (!dir || !outPath) {
  console.error('Usage: node tools/sheet.mjs --dir <framesDir> --every 15 --cols 6 --out <sheet.jpg>');
  process.exit(1);
}

const absDir = path.resolve(dir);
const absOut = path.resolve(outPath);
fs.mkdirSync(path.dirname(absOut), { recursive: true });

const files = fs.readdirSync(absDir)
  .filter((f) => /^f\d+\.png$/i.test(f))
  .sort();

if (files.length === 0) {
  console.error(`No f*.png frames found in ${absDir}`);
  process.exit(1);
}

const selected = files.filter((_, idx) => idx % every === 0);
const rows = Math.ceil(selected.length / cols);

const inputs = [];
const filters = [];
const labels = [];

selected.forEach((file, k) => {
  const match = file.match(/(\d+)/);
  const fNum = match ? parseInt(match[1], 10) : k * every;
  const tSec = (fNum / fps).toFixed(2);
  const label = `f${fNum} ${tSec}s`;
  inputs.push('-i', path.join(absDir, file));
  filters.push(
    `[${k}:v]scale=216:-1,drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='${label}':fontsize=14:fontcolor=white:box=1:boxcolor=black@0.65:x=6:y=6[t${k}]`
  );
  labels.push(`[t${k}]`);
});

filters.push(`${labels.join('')}concat=n=${selected.length}:v=1:a=0,tile=${cols}x${rows}`);

const res = spawnSync(
  'ffmpeg',
  ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filters.join(';'), '-q:v', '2', absOut],
  { stdio: 'inherit' }
);

if (res.status !== 0) {
  console.error('ffmpeg contact sheet failed');
  process.exit(1);
}

console.log(`sheet: ${selected.length} tiles (${cols}x${rows}) -> ${absOut}`);
