import * as THREE from 'three';
import { clamp, lerp, ease } from './core/time.js';

// Explainer overlay cards (film.cards), drawn over the frame before the captions.
// { t0, t1, kind: 'panel'|'counter'|'badge'|'hpbar'|'stat'|'float', x, y, w (0..1 of the frame), ... }
//   panel:   title, lines[] typed in one by one every `gap` s (default 0.45), or at times[] (film seconds)
//   counter: label, from, to, dur (default 1.2), prefix, suffix
//   badge:   text
//   hpbar:   label, max (100), keys[{ t, v, label? }] in film seconds
//   stat:    header, title, tier ('common'|'cursed'|'legendary'|'debuff'), lines[], times[]?
//   float:   text, color, x, y, size (default 84)
//   title:   text (optional {word} highlight in yellow), y (default 0.20), w (default 0.86), size (default 66)
export const CARD_KINDS = ['panel', 'counter', 'badge', 'hpbar', 'stat', 'float', 'title'];

const TIER_COLORS = {
  common: '#5ad16a',
  cursed: '#a36bff',
  legendary: '#e7c35a',
  debuff: '#e05a4a',
};

const MONO = `'Consolas', 'Courier New', monospace`;
const BOLD = `'Poppins-ExtraBold', 'Poppins', 'Arial Black', sans-serif`;

let titleFontRegistered = false;
function ensureTitleFont() {
  if (titleFontRegistered || typeof FontFace === 'undefined' || typeof document === 'undefined') return;
  titleFontRegistered = true;
  for (const url of ['./assets/fonts/Poppins-ExtraBold.woff2', './assets/fonts/Poppins-ExtraBold.ttf']) {
    try {
      const face = new FontFace('Poppins-ExtraBold', `url('${url}')`, { weight: '800', style: 'normal' });
      document.fonts.add(face);
      face.load().catch(() => {});
      break;
    } catch {
      // Ignore if FontFace construction fails
    }
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const outCubic = (t) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
const outBack = (t) => {
  const c = 1.7;
  const u = Math.min(Math.max(t, 0), 1) - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};

function drawPanel(ctx, c, W, tIn, accent) {
  const x = c.x * W;
  const y = c.y * (W * 16 / 9);
  const w = c.w * W;
  const lines = c.lines || [];
  const lineH = 54;
  const h = 96 + Math.max(1, lines.length) * lineH;
  ctx.fillStyle = 'rgba(12, 22, 52, 0.92)';
  roundRect(ctx, x, y, w, h, 24);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#dfe6ff';
  ctx.font = `700 34px ${MONO}`;
  ctx.fillText(String(c.title || '').toUpperCase(), x + 30, y + 46);

  const gap = c.gap ?? 0.45;
  // line i starts at times[i] (film seconds) when given, else every `gap` s after 0.3 s
  const start = (i) => (c.times ? c.times[i] - c.t0 : 0.3 + i * gap);
  ctx.font = `600 36px ${MONO}`;
  lines.forEach((line, i) => {
    const lt = tIn - start(i);
    if (lt <= 0) {
      if (i === 0 || tIn - start(i - 1) > 0) {
        // placeholder bar until the line types in
        ctx.fillStyle = 'rgba(223, 230, 255, 0.18)';
        roundRect(ctx, x + 30, y + 96 + i * lineH - 8, Math.min(w - 60, 220), 16, 8);
        ctx.fill();
      }
      return;
    }
    const text = String(line);
    const shown = text.slice(0, Math.ceil(text.length * Math.min(1, lt / 0.35)));
    ctx.fillStyle = accent;
    ctx.fillText('>', x + 30, y + 96 + i * lineH);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(shown, x + 66, y + 96 + i * lineH);
  });
}

function drawCounter(ctx, c, W, tIn, accent) {
  const x = c.x * W;
  const y = c.y * (W * 16 / 9);
  const w = c.w * W;
  const h = 190;
  ctx.fillStyle = 'rgba(12, 22, 52, 0.92)';
  roundRect(ctx, x, y, w, h, 24);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#dfe6ff';
  ctx.font = `700 30px ${MONO}`;
  ctx.fillText(String(c.label || '').toUpperCase(), x + 30, y + 42);

  const from = c.from ?? 0;
  const to = c.to ?? 0;
  const v = from + (to - from) * outCubic(tIn / (c.dur ?? 1.2));
  const num = Math.round(v).toLocaleString('en-US');
  let size = 92;
  ctx.font = `800 ${size}px ${BOLD}`;
  const text = `${c.prefix || ''}${num}${c.suffix || ''}`;
  const maxW = w - 60;
  const m = ctx.measureText(text).width;
  if (m > maxW) {
    size = Math.floor(size * maxW / m);
    ctx.font = `800 ${size}px ${BOLD}`;
  }
  ctx.fillStyle = accent;
  ctx.fillText(text, x + 30, y + 122);
}

function drawBadge(ctx, c, W, accent) {
  const H = W * 16 / 9;
  ctx.font = `800 44px ${BOLD}`;
  const text = String(c.text || '');
  const tw = ctx.measureText(text).width;
  const w = tw + 64;
  const h = 84;
  const x = c.x * W;
  const y = c.y * H;
  ctx.fillStyle = accent;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0a0204';
  ctx.stroke();
  ctx.fillStyle = '#0a0204';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 32, y + h / 2 + 2);
}

function fitFontText(ctx, text, fontWeight, startSize, fontFamily, maxW) {
  let size = startSize;
  ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
  const m = ctx.measureText(text).width;
  if (m > maxW && m > 0) {
    size = Math.max(14, Math.floor(size * (maxW / m)));
    ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
  }
  return size;
}

function drawHpBar(ctx, c, W, H, t) {
  const x = (c.x ?? 0.05) * W;
  const y = clamp((c.y ?? 0.04) * H, 0.03 * H, 0.54 * H);
  const w = (c.w ?? 0.62) * W;
  const h = 112;
  const max = typeof c.max === 'number' && c.max > 0 ? c.max : 100;
  const keys = Array.isArray(c.keys) ? [...c.keys].sort((a, b) => a.t - b.t) : [];

  function evalHpAt(time) {
    if (!keys.length) return max;
    if (time < keys[0].t) return keys[0].v;
    let v = keys[0].v;
    for (let i = 1; i < keys.length; i++) {
      const k = keys[i];
      if (time < k.t) break;
      const u = clamp((time - k.t) / 0.35, 0, 1);
      v = lerp(v, k.v, ease.outCubic(u));
    }
    return v;
  }

  let label = String(c.label || '');
  for (let i = 0; i < keys.length; i++) {
    if (t >= keys[i].t && keys[i].label !== undefined) {
      label = String(keys[i].label);
    }
  }

  const val = clamp(evalHpAt(t), 0, max);
  const ghostVal = clamp(evalHpAt(t - 0.3), 0, max);
  const pct = val / max;
  const ghostPct = ghostVal / max;

  const barColor = pct > 0.5 ? '#5ad16a' : pct >= 0.2 ? '#e7a83a' : '#e05a4a';
  const isLow = pct < 0.05;
  const blinkAlpha = isLow ? (Math.sin(t * Math.PI * 6) >= 0 ? 1.0 : 0.28) : 1.0;

  ctx.fillStyle = 'rgba(12, 22, 52, 0.92)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.save();
  ctx.globalAlpha *= blinkAlpha;
  ctx.lineWidth = 3;
  ctx.strokeStyle = barColor;
  ctx.stroke();
  ctx.restore();

  ctx.textBaseline = 'middle';
  const hpText = `HP ${Math.round(val)}/${max}`;
  ctx.font = `700 24px ${MONO}`;
  const hpW = ctx.measureText(hpText).width;
  const labelMaxW = Math.max(80, w - 56 - hpW);
  fitFontText(ctx, label.toUpperCase(), 700, 24, MONO, labelMaxW);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dfe6ff';
  ctx.fillText(label.toUpperCase(), x + 22, y + 32);

  ctx.font = `700 24px ${MONO}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = isLow && blinkAlpha > 0.5 ? '#ff9d8e' : '#ffffff';
  ctx.fillText(hpText, x + w - 22, y + 32);
  ctx.textAlign = 'left';

  const trackX = x + 22;
  const trackY = y + 54;
  const trackW = w - 44;
  const trackH = 36;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  roundRect(ctx, trackX, trackY, trackW, trackH, 10);
  ctx.fill();

  ctx.save();
  roundRect(ctx, trackX, trackY, trackW, trackH, 10);
  ctx.clip();
  if (ghostPct > pct) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillRect(trackX, trackY, trackW * ghostPct, trackH);
  }
  if (pct > 0) {
    ctx.globalAlpha *= blinkAlpha;
    ctx.fillStyle = barColor;
    ctx.fillRect(trackX, trackY, trackW * pct, trackH);
  }
  ctx.restore();

  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#0a0204';
  roundRect(ctx, trackX, trackY, trackW, trackH, 10);
  ctx.stroke();
}

function drawStat(ctx, c, W, H, tIn) {
  const tier = String(c.tier || 'common').toLowerCase();
  const accent = c.accent || TIER_COLORS[tier] || '#e7c35a';
  const x = (c.x ?? 0.06) * W;
  const y = (c.y ?? 0.13) * H;
  const w = (c.w ?? 0.88) * W;
  const lines = c.lines || [];
  const lineH = 48;
  const h = 152 + Math.max(1, lines.length) * lineH;

  ctx.fillStyle = 'rgba(12, 22, 52, 0.92)';
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();

  ctx.save();
  roundRect(ctx, x, y, w, h, 20);
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.fillRect(x, y, 12, h);
  ctx.restore();

  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  roundRect(ctx, x, y, w, h, 20);
  ctx.stroke();

  ctx.textBaseline = 'middle';

  const chipText = tier.toUpperCase();
  ctx.font = `700 22px ${MONO}`;
  const chipW = ctx.measureText(chipText).width + 28;
  const chipH = 36;
  const chipX = x + w - 24 - chipW;
  const chipY = y + 20;
  ctx.fillStyle = accent;
  roundRect(ctx, chipX, chipY, chipW, chipH, chipH / 2);
  ctx.fill();
  ctx.fillStyle = '#0a0204';
  ctx.textAlign = 'center';
  ctx.fillText(chipText, chipX + chipW / 2, chipY + chipH / 2 + 1);
  ctx.textAlign = 'left';

  const headerText = String(c.header || '').toUpperCase();
  fitFontText(ctx, headerText, 700, 24, MONO, Math.max(100, chipX - (x + 34) - 16));
  ctx.fillStyle = '#b8c6ef';
  ctx.fillText(headerText, x + 34, y + 38);

  const titleText = String(c.title || '');
  fitFontText(ctx, titleText, 800, 46, BOLD, w - 64);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(titleText, x + 34, y + 92);

  const gap = c.gap ?? 0.45;
  const start = (i) => (c.times ? c.times[i] - c.t0 : 0.3 + i * gap);
  lines.forEach((line, i) => {
    const lt = tIn - start(i);
    const ly = y + 150 + i * lineH;
    if (lt <= 0) {
      if (i === 0 || tIn - start(i - 1) > 0) {
        ctx.fillStyle = 'rgba(223, 230, 255, 0.18)';
        roundRect(ctx, x + 34, ly - 8, Math.min(w - 68, 220), 16, 8);
        ctx.fill();
      }
      return;
    }
    const text = String(line);
    fitFontText(ctx, text, 600, 32, MONO, w - 104);
    const shown = text.slice(0, Math.ceil(text.length * Math.min(1, lt / 0.35)));
    ctx.fillStyle = accent;
    ctx.fillText('>', x + 34, ly);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(shown, x + 68, ly);
  });
}

function drawFloat(ctx, c, W, H, tIn, tOut) {
  const dur = Math.max(0.05, c.t1 - c.t0);
  const riseU = clamp(tIn / dur, 0, 1);
  const py = (c.y ?? 0.42) * H - riseU * 0.07 * H;

  let s = 1;
  if (tIn < 0.25) {
    const p = clamp(tIn / 0.25, 0, 1);
    if (p < 0.55) {
      s = lerp(0.6, 1.15, ease.outCubic(p / 0.55));
    } else {
      s = lerp(1.15, 1.0, ease.inOutSine((p - 0.55) / 0.45));
    }
  }

  const text = String(c.text || '');
  const size = fitFontText(ctx, text, 800, c.size ?? 84, BOLD, (W * 0.84 - 36) / 1.15);
  const strokeW = Math.max(10, Math.round(size * 0.18));
  const halfW = ctx.measureText(text).width * 0.5 + strokeW;
  const minX = Math.min(W * 0.5, W * 0.08 + halfW);
  const maxX = Math.max(W * 0.5, W * 0.92 - halfW);
  const px = clamp((c.x ?? 0.5) * W, minX, maxX);

  ctx.save();
  ctx.globalAlpha = Math.min(1, tIn / 0.08, tOut / 0.35);
  ctx.translate(px, py);
  ctx.scale(s, s);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = strokeW;
  ctx.strokeStyle = '#0a0204';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = c.color || '#ffe14a';
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function parseTitleWords(rawText) {
  const s = String(rawText || '').trim();
  const words = [];
  let inBrace = false;
  let currentRuns = [];
  let buf = '';
  let bufHighlight = false;

  const flushRun = () => {
    if (buf.length > 0) {
      currentRuns.push({ str: buf, highlight: bufHighlight });
      buf = '';
    }
  };
  const flushWord = () => {
    flushRun();
    if (currentRuns.length > 0) {
      words.push(currentRuns);
      currentRuns = [];
    }
  };

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '{') {
      flushRun();
      inBrace = true;
      bufHighlight = true;
    } else if (ch === '}') {
      flushRun();
      inBrace = false;
      bufHighlight = false;
    } else if (/\s/.test(ch)) {
      flushWord();
      bufHighlight = inBrace;
    } else {
      if (buf.length === 0) bufHighlight = inBrace;
      buf += ch;
    }
  }
  flushWord();
  return words;
}

function measureWordRunsWidth(ctx, runs) {
  let w = 0;
  for (let i = 0; i < runs.length; i++) {
    w += ctx.measureText(runs[i].str).width;
  }
  return w;
}

function measureLineWordsWidth(ctx, lineWords, spaceW) {
  if (lineWords.length === 0) return 0;
  let w = 0;
  for (let i = 0; i < lineWords.length; i++) {
    if (i > 0) w += spaceW;
    w += measureWordRunsWidth(ctx, lineWords[i]);
  }
  return w;
}

function layoutTitleLines(ctx, words, startSize, maxW) {
  let size = startSize;
  ctx.font = `800 ${size}px ${BOLD}`;
  if (words.length === 0) return { lines: [], size, spaceW: 0, lineWidths: [] };

  let spaceW = ctx.measureText(' ').width;
  const fullW = measureLineWordsWidth(ctx, words, spaceW);

  let lines;
  if (words.length === 1) {
    lines = [words];
  } else if (fullW <= maxW * 0.72 && words.length <= 3) {
    lines = [words];
  } else {
    // Choose split into 2 balanced lines minimizing width difference and peak width.
    let bestSplit = 1;
    let bestScore = Infinity;
    for (let k = 1; k < words.length; k++) {
      const w1 = measureLineWordsWidth(ctx, words.slice(0, k), spaceW);
      const w2 = measureLineWordsWidth(ctx, words.slice(k), spaceW);
      const score = Math.max(w1, w2) * 1.2 + Math.abs(w1 - w2);
      if (score < bestScore) {
        bestScore = score;
        bestSplit = k;
      }
    }
    lines = [words.slice(0, bestSplit), words.slice(bestSplit)];
  }

  let lineWidths = lines.map((lw) => measureLineWordsWidth(ctx, lw, spaceW));
  let widest = Math.max(...lineWidths);
  if (widest > maxW && widest > 0) {
    size = Math.max(28, Math.floor(size * (maxW / widest)));
    ctx.font = `800 ${size}px ${BOLD}`;
    spaceW = ctx.measureText(' ').width;
    lineWidths = lines.map((lw) => measureLineWordsWidth(ctx, lw, spaceW));
  }

  return { lines, size, spaceW, lineWidths };
}

function drawTitle(ctx, c, W, H, fps, tIn, tOut) {
  const words = parseTitleWords(c.text);
  if (words.length === 0) return;

  const fadeOutSec = 6 / fps;
  const fadeOut = clamp(tOut / fadeOutSec, 0, 1);
  const fadeIn = c.t0 <= 0 ? 1 : clamp(tIn / (3 / fps), 0, 1);
  const alpha = Math.min(fadeIn, fadeOut);
  if (alpha <= 0) return;

  const maxW = Math.min(0.86, c.w ?? 0.86) * W;
  const { lines, size, spaceW, lineWidths } = layoutTitleLines(ctx, words, c.size ?? 66, maxW);
  const lineH = Math.round(size * 1.22);
  const strokeW = Math.max(8, Math.round(size * 0.19));
  const totalH = lines.length * lineH;

  // Keep top edge clear of IG top bar (>= 14% H) and bottom well above 70.5% captions.
  const minCy = 0.14 * H + totalH * 0.5;
  const maxCy = 0.56 * H - totalH * 0.5;
  const cy = clamp((c.y ?? 0.20) * H, minCy, Math.max(minCy, maxCy));
  const cx = (c.x ?? 0.5) * W;
  const startY = cy - ((lines.length - 1) * lineH) * 0.5;

  const highlightColor = c.highlightColor || '#ffe14a';
  const baseColor = c.color || '#FDFCFB';

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `800 ${size}px ${BOLD}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = strokeW;
  ctx.strokeStyle = '#0a0204';

  for (let li = 0; li < lines.length; li++) {
    const lineWords = lines[li];
    const lw = lineWidths[li];
    const lineY = startY + li * lineH;
    const lineStartX = clamp(cx - lw * 0.5, W * 0.07, Math.max(W * 0.07, W * 0.93 - lw));

    // Pass 1: stroke + soft drop shadow behind all fills
    ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
    ctx.shadowBlur = Math.round(size * 0.24);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.round(size * 0.08);
    let x = lineStartX;
    for (let wi = 0; wi < lineWords.length; wi++) {
      if (wi > 0) x += spaceW;
      const runs = lineWords[wi];
      for (let ri = 0; ri < runs.length; ri++) {
        ctx.strokeText(runs[ri].str, x, lineY);
        x += ctx.measureText(runs[ri].str).width;
      }
    }

    // Pass 2: crisp fills with shadow cleared
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    x = lineStartX;
    for (let wi = 0; wi < lineWords.length; wi++) {
      if (wi > 0) x += spaceW;
      const runs = lineWords[wi];
      for (let ri = 0; ri < runs.length; ri++) {
        ctx.fillStyle = runs[ri].highlight ? highlightColor : baseColor;
        ctx.fillText(runs[ri].str, x, lineY);
        x += ctx.measureText(runs[ri].str).width;
      }
    }
  }
  ctx.restore();
}

export function createCards(cards = [], { fps = 30, width = 1080, height = 1920 } = {}) {
  if (!cards.length) return { draw() {} };
  if (cards.some((c) => c.kind === 'title')) ensureTitleFont();
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(0, width, height, 0, -1, 1);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })
  );
  mesh.position.set(width / 2, height / 2, 0);
  scene.add(mesh);

  function draw(renderer, frame) {
    const t = frame / fps;
    const live = cards.filter((c) => t >= c.t0 && t < c.t1);
    if (!live.length) return;
    ctx.clearRect(0, 0, width, height);
    for (const c of live) {
      const tIn = t - c.t0;
      const tOut = c.t1 - t;
      const accent = c.accent || '#e7c35a';
      if (c.kind === 'float') {
        drawFloat(ctx, c, width, height, tIn, tOut);
        continue;
      }
      if (c.kind === 'title') {
        drawTitle(ctx, c, width, height, fps, tIn, tOut);
        continue;
      }
      if (c.kind === 'hpbar') {
        ctx.save();
        ctx.globalAlpha = c.t0 <= 0 && tIn < 0.15 ? 1 : Math.min(1, tIn / 0.15, tOut / 0.17);
        drawHpBar(ctx, c, width, height, t);
        ctx.restore();
        continue;
      }
      const cx = c.x ?? 0.06;
      const cy = c.y ?? 0.13;
      const cw = c.w ?? (c.kind === 'stat' ? 0.88 : 0.3);
      const s = 0.85 + 0.15 * outBack(tIn / 0.22);
      ctx.save();
      ctx.globalAlpha = Math.min(1, tIn / 0.15, tOut / 0.17);
      const ox = (cx + cw / 2) * width;
      const oy = cy * height;
      ctx.translate(ox, oy);
      ctx.scale(s, s);
      ctx.translate(-ox, -oy);
      if (c.kind === 'counter') drawCounter(ctx, c, width, tIn, accent);
      else if (c.kind === 'badge') drawBadge(ctx, c, width, accent);
      else if (c.kind === 'stat') drawStat(ctx, c, width, height, tIn);
      else drawPanel(ctx, c, width, tIn, accent);
      ctx.restore();
    }
    tex.needsUpdate = true;

    const prevAutoClear = renderer.autoClear;
    const prevToneMapping = renderer.toneMapping;
    renderer.setRenderTarget(null);
    renderer.autoClear = false;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.render(scene, cam);
    renderer.toneMapping = prevToneMapping;
    renderer.autoClear = prevAutoClear;
  }

  return { draw };
}
