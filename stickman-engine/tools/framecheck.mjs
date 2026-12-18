import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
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
  console.error('Usage: node tools/framecheck.mjs --film <slug> [--frames 0,15] [--every N] [--out file.json] [--report-only]');
  process.exit(1);
}

const framesArg = getOpt('--frames');
const everyArg = getOpt('--every');
const onlyFrames = framesArg
  ? framesArg.split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => Number.isFinite(n))
  : null;
const everyN = everyArg !== null ? Math.max(1, parseInt(everyArg, 10) || 1) : 1;
const reportOnly = hasFlag('--report-only');
const outPath = getOpt('--out')
  ? path.resolve(getOpt('--out'))
  : path.join(ROOT, 'out', slug, 'framecheck.json');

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
const baseUrl = `http://127.0.0.1:${port}/index.html?film=${encodeURIComponent(slug)}`;

const W = 1080;
const H = 1920;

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
        const c = document.getElementById('c');
        return Boolean(c && (c.getContext('webgl2') || c.getContext('webgl')));
      });
      await probePage.close();
      if (hasWebGL) {
        return browser;
      }
      await browser.close();
    } catch (err) {
      if (browser) await browser.close().catch(() => {});
      if (candidate.name === 'swiftshader') throw err;
    }
  }
  throw new Error('Failed to initialize headless Chrome WebGL context');
}

function checkShot(frameIdx, frameWidth, shot, fails) {
  const minRequiredMargin = 0.04 * frameWidth;

  for (const t of shot.texts || []) {
    if (t.insideFraction < 1) {
      fails.push(`FAIL frame ${frameIdx} shot=${shot.shotId} text="${t.label}" insideFraction=${t.insideFraction.toFixed(3)} (< 1)`);
    }
    if (t.minMarginPx < minRequiredMargin) {
      fails.push(`FAIL frame ${frameIdx} shot=${shot.shotId} text="${t.label}" minMarginPx=${t.minMarginPx.toFixed(1)} (< ${minRequiredMargin.toFixed(1)})`);
    }
    if (t.captionOverlapPx > 0) {
      fails.push(`FAIL frame ${frameIdx} shot=${shot.shotId} text="${t.label}" captionOverlapPx=${t.captionOverlapPx.toFixed(1)} (> 0)`);
    }
    if (t.occluded > 0.1) {
      fails.push(`FAIL frame ${frameIdx} shot=${shot.shotId} text="${t.label}" occluded=${t.occluded.toFixed(3)} (> 0.1)`);
    }
  }

  for (const face of shot.faces || []) {
    if (!face.insideFrame) {
      fails.push(`FAIL frame ${frameIdx} shot=${shot.shotId} face="${face.id}" outsideFrame (${face.headCenter.x.toFixed(1)}, ${face.headCenter.y.toFixed(1)})`);
    }
    if (face.insideCaptionBand) {
      fails.push(`FAIL frame ${frameIdx} shot=${shot.shotId} face="${face.id}" inCaptionBand y=${face.headCenter.y.toFixed(1)}`);
    }
    if (face.occluded) {
      fails.push(`FAIL frame ${frameIdx} shot=${shot.shotId} face="${face.id}" occluded`);
    }
  }

  if (shot.flock && shot.flock.moving && shot.flock.inFrustumFraction < 0.7) {
    fails.push(`FAIL frame ${frameIdx} shot=${shot.shotId} flock inFrustum=${shot.flock.inFrustumFraction.toFixed(3)} (< 0.7, count=${shot.flock.count})`);
  }
}

const browser = await launchBrowser();
let failCount = 0;

try {
  const page = await openReadyPage(browser, true);
  const meta = await page.evaluate(() => ({
    frameCount: window.__film.frameCount,
    width: window.__film.width,
  }));

  let list;
  if (onlyFrames) {
    list = onlyFrames.filter((i) => i >= 0 && i < meta.frameCount);
  } else {
    list = [];
    for (let i = 0; i < meta.frameCount; i += everyN) {
      list.push(i);
    }
  }

  const frames = [];
  const fails = [];

  for (const i of list) {
    const m = await page.evaluate((idx) => window.__measure(idx), i);
    frames.push(m);
    checkShot(i, m.width || meta.width, m, fails);
  }

  await page.close();

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify({ film: slug, frames }, null, 2));

  for (const line of fails) {
    console.log(line);
  }
  failCount = fails.length;
  console.log(`framecheck: ${list.length} frame(s), ${failCount} FAIL(s) -> ${outPath}`);
} finally {
  await browser.close().catch(() => {});
  server.close();
}

if (failCount > 0 && !reportOnly) {
  process.exit(1);
}
