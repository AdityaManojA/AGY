// Walk every frame and report text boxes that overlap each other or leave the safe frame (20 px margin).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.otf': 'font/otf', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const f = path.resolve(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, ''));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920 });
page.on('pageerror', (e) => { console.error(e.message); process.exit(1); });
await page.goto(`http://127.0.0.1:${server.address().port}/sketch.html?film=dream-kitchens-ep6`);
await page.waitForFunction(() => Boolean(window.__film && window.__film.ready));
await page.evaluate(() => window.__film.ready);
if (process.argv[2]) { console.log(JSON.stringify(await page.evaluate((f) => { window.__film.renderFrame(f); return window.__film.boxes().map((b) => [b.name, Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h)]); }, +process.argv[2]))); }
const problems = await page.evaluate(() => {
  const out = {};
  const M = 20, W = 1080, H = 1920;
  for (let i = 0; i < window.__film.frameCount; i++) {
    window.__film.renderFrame(i);
    const b = window.__film.boxes().filter((x) => x.full);
    const add = (k) => { (out[k] = out[k] || []).push(i); };
    for (const x of b) if (x.x < M || x.y < M || x.x + x.w > W - M || x.y + x.h > H - M) add(`CUT OFF: ${x.name}`);
    for (let a = 0; a < b.length; a++) for (let c = a + 1; c < b.length; c++) {
      const p = b[a], q = b[c];
      if (p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h) add(`OVERLAP: ${p.name} / ${q.name}`);
    }
  }
  return out;
});
await browser.close(); server.close();
const keys = Object.keys(problems);
for (const k of keys) { const f = problems[k]; console.log(`${k}  (${f.length} frames, ${(f[0] / 30).toFixed(2)}-${(f.at(-1) / 30).toFixed(2)} s)`); }
console.log(keys.length ? `${keys.length} problem(s)` : 'PASS: no text overlaps or cut-offs in any frame');
process.exit(keys.length ? 1 : 0);
