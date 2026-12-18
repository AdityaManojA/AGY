import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const CHROME_PATH = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const args = process.argv.slice(2);
function getOpt(flag) {
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : null;
}
const hasFlag = (flag) => args.includes(flag);

const slug = getOpt('--film');
if (!slug) {
  console.error('Usage: node tools/capture.mjs --film <slug> [--from 0 --to N] [--frames 0,15] [--scale 1] [--out out/<slug>] [--verify]');
  process.exit(1);
}

const scale = parseFloat(getOpt('--scale') || '1');
const framesArg = getOpt('--frames');
const onlyFrames = framesArg ? framesArg.split(',').map((s) => parseInt(s.trim(), 10)) : null;
const fromArg = getOpt('--from');
const toArg = getOpt('--to');
const verifyMode = hasFlag('--verify');
const outDir = getOpt('--out') ? path.resolve(getOpt('--out')) : path.join(ROOT, 'out', slug);
const framesDir = path.join(outDir, 'frames');
fs.mkdirSync(framesDir, { recursive: true });
if (!onlyFrames && fromArg === null && toArg === null) {
  for (const name of fs.readdirSync(framesDir)) {
    if (/^f.*\.png$/.test(name)) {
      fs.unlinkSync(path.join(framesDir, name));
    }
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.wav': 'audio/wav',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const server = http.createServer((req, res) => {
  const reqPath = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const filePath = path.resolve(ROOT, rel);
  if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}/${getOpt('--page') || 'index.html'}?film=${encodeURIComponent(slug)}`;

const W = Math.round(1080 * scale);
const H = Math.round(1920 * scale);

async function openReadyPage(browser, fatalErrors = true) {
  const page = await browser.newPage();
  if (fatalErrors) {
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (text.includes('Failed to load resource') && text.includes('404')) {
          return;
        }
        console.error('[console.error]', text);
        process.exit(1);
      }
    });
    page.on('pageerror', (err) => {
      console.error('[pageerror]', err.message);
      process.exit(1);
    });
  }
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__film && window.__film.ready), { timeout: 30000 });
  await page.evaluate(() => window.__film.ready);
  return page;
}

async function launchBrowser() {
  const paths = [
    { name: 'default-gpu', args: ['--enable-gpu', '--ignore-gpu-blocklist'] },
    { name: 'swiftshader', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  ];

  for (const candidate of paths) {
    let browser = null;
    try {
      browser = await puppeteer.launch({
        executablePath: CHROME_PATH,
        headless: true,
        args: candidate.args,
      });
      const probePage = await openReadyPage(browser, false);
      const hasWebGL = await probePage.evaluate(() => {
        const c = document.createElement('canvas'); // #c may be a 2D compositing canvas
        return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
      });
      await probePage.close();
      if (hasWebGL) {
        console.log(`[gl] ${candidate.name}`);
        return { browser, glPath: candidate.name };
      }
      await browser.close();
    } catch (err) {
      if (browser) await browser.close().catch(() => {});
      if (candidate.name === 'swiftshader') throw err;
    }
  }
  throw new Error('Failed to initialize headless Chrome WebGL context');
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

const tStart = Date.now();
const { browser, glPath } = await launchBrowser();

try {
  if (verifyMode) {
    const page1 = await openReadyPage(browser, true);
    const meta = await page1.evaluate(() => ({ frameCount: window.__film.frameCount }));
    const list = onlyFrames || [...Array(meta.frameCount).keys()];

    const pass1 = new Map();
    for (const i of list) {
      const dataUrl = await page1.evaluate((idx) => {
        window.__film.renderFrame(idx);
        return document.getElementById('c').toDataURL('image/png');
      }, i);
      const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
      pass1.set(i, buf);
      fs.writeFileSync(path.join(framesDir, `f${String(i).padStart(5, '0')}.png`), buf);
    }
    await page1.close();

    const page2 = await openReadyPage(browser, true);
    const mismatched = [];
    for (const i of list) {
      const dataUrl = await page2.evaluate((idx) => {
        window.__film.renderFrame(idx);
        return document.getElementById('c').toDataURL('image/png');
      }, i);
      const buf2 = Buffer.from(dataUrl.split(',')[1], 'base64');
      if (!buf2.equals(pass1.get(i))) {
        mismatched.push(i);
      }
    }
    await page2.close();

    if (mismatched.length > 0) {
      console.error(`verify failed: frames differ: ${mismatched.join(', ')}`);
      process.exit(1);
    }
    console.log(`verify passed: ${list.length} frame(s) identical across two fresh pages`);
  } else {
    const page = await openReadyPage(browser, true);
    const meta = await page.evaluate(() => ({
      frameCount: window.__film.frameCount,
      fps: window.__film.fps,
    }));

    let list;
    if (onlyFrames) {
      list = onlyFrames;
    } else {
      const start = fromArg !== null ? Math.max(0, parseInt(fromArg, 10)) : 0;
      const end = toArg !== null ? Math.min(meta.frameCount - 1, parseInt(toArg, 10)) : meta.frameCount - 1;
      list = [];
      for (let i = start; i <= end; i++) list.push(i);
    }

    let firstBuf = null;
    let lastBuf = null;
    for (let idx = 0; idx < list.length; idx++) {
      const i = list[idx];
      const dataUrl = await page.evaluate((frameIdx) => {
        window.__film.renderFrame(frameIdx);
        return document.getElementById('c').toDataURL('image/png');
      }, i);
      const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
      if (idx === 0) firstBuf = buf;
      lastBuf = buf;
      fs.writeFileSync(path.join(framesDir, `f${String(i).padStart(5, '0')}.png`), buf);
      if ((idx + 1) % 30 === 0 || idx === list.length - 1) {
        console.log(`frame ${i + 1}/${meta.frameCount} (${((Date.now() - tStart) / 1000).toFixed(1)}s)`);
      }
    }
    await page.close();

    if (!onlyFrames) {
      const mixWav = path.join(ROOT, 'films', slug, 'audio', 'mix.wav');
      const hasAudio = fs.existsSync(mixWav);
      const videoPath = path.join(outDir, 'video.mp4');
      const ffArgs = [
        '-y', '-loglevel', 'error',
        '-framerate', String(meta.fps),
        '-i', path.join(framesDir, 'f%05d.png'),
        ...(hasAudio ? ['-i', mixWav] : []),
        '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
        '-crf', '16', '-movflags', '+faststart',
        ...(hasAudio ? ['-c:a', 'aac', '-b:a', '192k', '-shortest'] : []),
        videoPath,
      ];
      const res = spawnSync('ffmpeg', ffArgs, { stdio: 'inherit' });
      if (res.status !== 0) {
        console.error('ffmpeg encode failed');
        process.exit(1);
      }
    }

    const totalMs = Date.now() - tStart;
    const report = {
      frameCount: list.length,
      hashFirst: firstBuf ? sha256(firstBuf) : null,
      hashLast: lastBuf ? sha256(lastBuf) : null,
      ms: totalMs,
      glPath,
    };
    fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
    console.log(`done: ${list.length} frames in ${totalMs}ms -> ${outDir}`);
  }
} finally {
  await browser.close().catch(() => {});
  server.close();
}
