import * as THREE from 'three';
import { rng, clamp } from '../core/time.js';

const materialCache = new Map();

function hexToRgb(hex) {
  const clean = String(hex || '#c9783a').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h /= 6;
  }
  return { h, s, l };
}

function hsla(h, s, l, a) {
  const hh = ((h % 1) + 1) % 1;
  const ss = clamp(s, 0, 1);
  const ll = clamp(l, 0, 1);
  return `hsla(${(hh * 360).toFixed(1)}, ${(ss * 100).toFixed(1)}%, ${(ll * 100).toFixed(1)}%, ${a.toFixed(3)})`;
}

function drawBrushDabs(ctx, size, baseHsl, variation, count, rand) {
  const v = clamp(variation, 0, 1);
  for (let i = 0; i < count; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = (0.025 + rand() * 0.085) * size;
    const ry = rx * (0.3 + rand() * 0.45);
    const angle = rand() * Math.PI * 2;
    const hueShift = (rand() * 2 - 1) * 0.06 * v;
    const valShift = (rand() * 2 - 1) * 0.06 * (0.4 + 0.6 * v);
    const alpha = 0.02 + rand() * 0.06;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = hsla(baseHsl.h + hueShift, baseHsl.s, baseHsl.l + valShift, alpha);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawWobblyLine(ctx, x0, y0, x1, y1, steps, jitter, rand) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const px = x0 + (x1 - x0) * t + (i < steps ? (rand() * 2 - 1) * jitter : 0);
    const py = y0 + (y1 - y0) * t + (i < steps ? (rand() * 2 - 1) * jitter : 0);
    ctx.lineTo(px, py);
  }
  ctx.stroke();
}

function drawPattern(ctx, size, pattern, baseHsl, rand) {
  if (!pattern || pattern === 'none') return;

  if (pattern === 'planks') {
    const rows = 8;
    const rowH = size / rows;
    ctx.lineCap = 'round';
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const tone = (rand() * 2 - 1) * 0.05;
      ctx.fillStyle = hsla(baseHsl.h, baseHsl.s, baseHsl.l + tone, 0.14);
      ctx.fillRect(0, y, size, rowH);

      for (let g = 0; g < 18; g++) {
        const gy = y + rand() * rowH;
        ctx.strokeStyle = hsla(baseHsl.h, baseHsl.s * 0.9, baseHsl.l - 0.12, 0.08 + rand() * 0.06);
        ctx.lineWidth = Math.max(1, size * 0.0025);
        drawWobblyLine(ctx, 0, gy, size, gy + (rand() - 0.5) * 4, 10, 2, rand);
      }

      ctx.strokeStyle = hsla(baseHsl.h, baseHsl.s * 0.7, baseHsl.l - 0.24, 0.42);
      ctx.lineWidth = Math.max(2, size * 0.004);
      drawWobblyLine(ctx, 0, y, size, y, 16, size * 0.002, rand);

      const jointX = ((r * 0.37 + rand() * 0.25) % 1) * size;
      drawWobblyLine(ctx, jointX, y, jointX, y + rowH, 6, size * 0.002, rand);
    }
  } else if (pattern === 'bricks') {
    const rows = 10;
    const cols = 5;
    const rowH = size / rows;
    const colW = size / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (colW * 0.5);
      const y = r * rowH;
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        const tone = (rand() * 2 - 1) * 0.06;
        ctx.fillStyle = hsla(baseHsl.h + (rand() - 0.5) * 0.03, baseHsl.s, baseHsl.l + tone, 0.2);
        ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      }
      ctx.strokeStyle = hsla(baseHsl.h, baseHsl.s * 0.35, Math.min(0.85, baseHsl.l + 0.15), 0.32);
      ctx.lineWidth = Math.max(2, size * 0.0045);
      drawWobblyLine(ctx, 0, y, size, y, 14, size * 0.0018, rand);
      for (let c = 0; c <= cols; c++) {
        const vx = (c * colW + offset) % size;
        drawWobblyLine(ctx, vx, y, vx, y + rowH, 4, size * 0.0015, rand);
      }
    }
  } else if (pattern === 'plates') {
    const rows = 5;
    const cols = 4;
    const rowH = size / rows;
    const colW = size / cols;
    const rivetR = Math.max(2, size * 0.0045);
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        const tone = (rand() * 2 - 1) * 0.045;
        ctx.fillStyle = hsla(baseHsl.h, baseHsl.s, baseHsl.l + tone, 0.16);
        ctx.fillRect(x, y, colW, rowH);
      }
      ctx.strokeStyle = hsla(baseHsl.h, baseHsl.s * 0.5, baseHsl.l - 0.22, 0.45);
      ctx.lineWidth = Math.max(2, size * 0.0035);
      drawWobblyLine(ctx, 0, y, size, y, 14, size * 0.0015, rand);
      for (let c = 0; c <= cols; c++) {
        const vx = (c * colW + offset) % size;
        drawWobblyLine(ctx, vx, y, vx, y + rowH, 5, size * 0.0015, rand);
      }
      ctx.fillStyle = hsla(baseHsl.h, baseHsl.s * 0.4, baseHsl.l - 0.26, 0.55);
      for (let rx = rivetR * 3; rx < size; rx += size / 24) {
        ctx.beginPath();
        ctx.arc(rx, y + rivetR * 2.2, rivetR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'cobbles') {
    const rows = 9;
    const cols = 8;
    const rowH = size / rows;
    const colW = size / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const cx = c * colW + off + colW * 0.5 + (rand() - 0.5) * 4;
        const cy = r * rowH + rowH * 0.5 + (rand() - 0.5) * 4;
        ctx.fillStyle = hsla(baseHsl.h + (rand() - 0.5) * 0.04, baseHsl.s, baseHsl.l + (rand() - 0.5) * 0.08, 0.28);
        ctx.strokeStyle = hsla(baseHsl.h, baseHsl.s * 0.4, baseHsl.l - 0.22, 0.4);
        ctx.lineWidth = Math.max(2, size * 0.004);
        ctx.beginPath();
        ctx.ellipse(cx, cy, colW * 0.42, rowH * 0.38, (rand() - 0.5) * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (pattern === 'plaster') {
    for (let i = 0; i < 65; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const rad = (0.05 + rand() * 0.14) * size;
      ctx.strokeStyle = hsla(baseHsl.h, baseHsl.s * 0.8, baseHsl.l + (rand() > 0.5 ? 0.05 : -0.05), 0.08);
      ctx.lineWidth = Math.max(2, size * 0.008);
      ctx.beginPath();
      ctx.arc(cx, cy, rad, rand() * Math.PI, rand() * Math.PI * 2);
      ctx.stroke();
    }
  } else if (pattern === 'water') {
    for (let i = 0; i < 90; i++) {
      const y = rand() * size;
      const x = rand() * size;
      const len = (0.06 + rand() * 0.18) * size;
      const isFoam = rand() > 0.78;
      ctx.strokeStyle = isFoam
        ? `rgba(225, 240, 250, ${(0.14 + rand() * 0.18).toFixed(3)})`
        : hsla(baseHsl.h + (rand() - 0.5) * 0.04, baseHsl.s * 0.92, baseHsl.l + (rand() - 0.5) * 0.14, 0.24);
      ctx.lineWidth = isFoam ? Math.max(2, size * 0.0045) : Math.max(3, size * 0.01);
      ctx.lineCap = 'round';
      drawWobblyLine(ctx, x, y, x + len, y + (rand() - 0.5) * size * 0.015, 6, size * 0.004, rand);
    }
  } else if (pattern === 'rust') {
    for (let i = 0; i < 85; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const rx = (0.02 + rand() * 0.09) * size;
      const ry = (0.02 + rand() * 0.12) * size;
      ctx.fillStyle = hsla(0.05 + (rand() - 0.5) * 0.03, 0.72, 0.28 + rand() * 0.16, 0.18 + rand() * 0.16);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGrime(ctx, size, grime, baseHsl, rand) {
  const g = clamp(grime, 0, 1);
  if (g <= 0.01) return;

  const grad = ctx.createLinearGradient(0, size * 0.55, 0, size);
  grad.addColorStop(0, 'rgba(18, 10, 8, 0)');
  grad.addColorStop(1, `rgba(18, 10, 8, ${(0.28 * g).toFixed(3)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const count = Math.round(140 * g);
  for (let i = 0; i < count; i++) {
    const edgePick = rand();
    let x = rand() * size;
    let y = rand() * size;
    if (edgePick < 0.6) {
      y = size * (0.72 + rand() * 0.28);
    } else if (edgePick < 0.8) {
      x = rand() < 0.5 ? rand() * size * 0.12 : size * (0.88 + rand() * 0.12);
    }
    const rx = (0.02 + rand() * 0.07) * size;
    const ry = rx * (0.35 + rand() * 0.5);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI);
    ctx.fillStyle = hsla(baseHsl.h, baseHsl.s * 0.5, Math.max(0.05, baseHsl.l - 0.28), (0.04 + rand() * 0.08) * g);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawInkLines(ctx, size, ink, rand) {
  const k = clamp(ink, 0, 1);
  if (k <= 0.01) return;
  const count = Math.round(10 + 28 * k);
  ctx.strokeStyle = `rgba(10, 2, 4, ${(0.28 + 0.35 * k).toFixed(3)})`;
  ctx.lineWidth = Math.max(1.2, size * 0.0022);
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x0 = rand() * size;
    const y0 = rand() * size;
    const angle = rand() * Math.PI * 2;
    const len = (0.05 + rand() * 0.18) * size;
    const x1 = x0 + Math.cos(angle) * len;
    const y1 = y0 + Math.sin(angle) * len;
    drawWobblyLine(ctx, x0, y0, x1, y1, 7, size * 0.004, rand);
  }
}

export function painted(opts = {}) {
  const normalized = {
    base: opts.base || '#c9783a',
    variation: opts.variation ?? 0.55,
    pattern: opts.pattern || 'none',
    grime: opts.grime ?? 0.4,
    ink: opts.ink ?? 0,
    size: opts.size || 1024,
    seed: opts.seed || 'painted',
    roughness: clamp(opts.roughness ?? 0.78, 0.55, 0.9),
    metalness: clamp(opts.metalness ?? 0.05, 0, 0.3),
    repeat: opts.repeat || null,
    emissive: opts.emissive || null,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  };

  const cacheKey = JSON.stringify(normalized);
  if (materialCache.has(cacheKey)) {
    return materialCache.get(cacheKey);
  }

  const size = [512, 1024, 2048].includes(normalized.size) ? normalized.size : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const rand = rng(`painted:${normalized.seed}`);
  const rgb = hexToRgb(normalized.base);
  const baseHsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

  // 1. Base fill
  ctx.fillStyle = normalized.base;
  ctx.fillRect(0, 0, size, size);

  // 2. Brush dabs (300 to 1500)
  const dabCount = Math.round(300 + 1200 * clamp(normalized.variation, 0, 1));
  drawBrushDabs(ctx, size, baseHsl, normalized.variation, dabCount, rand);

  // 3. Pattern layer
  drawPattern(ctx, size, normalized.pattern, baseHsl, rand);

  // 4. Grime dabs gathered at edges and bottom
  drawGrime(ctx, size, normalized.grime, baseHsl, rand);

  // 5. Optional thin wobbly ink lines
  drawInkLines(ctx, size, normalized.ink, rand);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  if (Array.isArray(normalized.repeat)) {
    texture.repeat.set(normalized.repeat[0], normalized.repeat[1]);
  }
  texture.needsUpdate = true;

  const matOpts = {
    map: texture,
    roughness: normalized.roughness,
    metalness: normalized.metalness,
  };
  if (normalized.emissive) {
    matOpts.emissive = new THREE.Color(normalized.emissive);
    matOpts.emissiveIntensity = normalized.emissiveIntensity;
  }

  const mat = new THREE.MeshStandardMaterial(matOpts);
  materialCache.set(cacheKey, mat);
  return mat;
}

export function inkContour(geometry, px = 0.02) {
  const dist = px > 0.25 ? px * 0.004 : Math.max(0.005, px);
  const outlineGeo = geometry.clone();
  const pos = outlineGeo.attributes.position;
  let norm = outlineGeo.attributes.normal;
  if (!norm) {
    outlineGeo.computeVertexNormals();
    norm = outlineGeo.attributes.normal;
  }

  if (pos && norm) {
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(
        i,
        pos.getX(i) + norm.getX(i) * dist,
        pos.getY(i) + norm.getY(i) * dist,
        pos.getZ(i) + norm.getZ(i) * dist
      );
    }
    pos.needsUpdate = true;
  }

  const mat = new THREE.MeshBasicMaterial({
    color: 0x0a0204,
    side: THREE.BackSide,
  });
  const mesh = new THREE.Mesh(outlineGeo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}
