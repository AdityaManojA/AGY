import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted } from '../materials/painted.js';
import { emitter } from '../fx/particles.js';
import { clamp, ease, lerp, rng } from '../core/time.js';

const VALID_ITEMS = new Set(['newspaper', 'tally', 'letter', 'calendar']);

function formatWithCommas(n) {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function wrapTextLines(ctx, text, maxWidth) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function addNewsprintGrain(ctx, width, height, rand) {
  ctx.fillStyle = '#cbb994';
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 650; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 0.8 + rand() * 2.2;
    const dark = rand() > 0.45;
    ctx.fillStyle = dark ? 'rgba(62, 48, 32, 0.06)' : 'rgba(235, 224, 198, 0.08)';
    ctx.fillRect(x, y, r * 1.8, r);
  }
}

function drawWoodcutEmu(ctx, x, y, w, h, rand) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Woodcut frame background
  ctx.fillStyle = '#bfa97e';
  ctx.fillRect(x, y, w, h);

  // Horizontal engraving sky lines
  ctx.strokeStyle = 'rgba(30, 22, 16, 0.25)';
  ctx.lineWidth = 2;
  for (let ly = y + 8; ly < y + h * 0.72; ly += 9) {
    ctx.beginPath();
    ctx.moveTo(x + 6, ly);
    ctx.lineTo(x + w - 6, ly + (rand() - 0.5) * 2);
    ctx.stroke();
  }

  // Ground & wheat stalks
  const groundY = y + h * 0.85;
  ctx.fillStyle = '#241c15';
  ctx.fillRect(x, groundY, w, h - (groundY - y));
  ctx.strokeStyle = '#cbb994';
  ctx.lineWidth = 2.5;
  for (let wx = x + 16; wx < x + w - 16; wx += 24) {
    const sh = 18 + rand() * 26;
    ctx.beginPath();
    ctx.moveTo(wx, groundY + 4);
    ctx.lineTo(wx + (rand() - 0.5) * 14, groundY - sh);
    ctx.stroke();
  }

  // Emu silhouette in bold woodcut ink (shaggy oval body, long slender neck, small head, long legs)
  const cx = x + w * 0.45;
  const cy = y + h * 0.46;
  ctx.fillStyle = '#18120e';
  ctx.strokeStyle = '#18120e';

  // Shaggy oval body (tilted slightly upward toward chest)
  ctx.beginPath();
  ctx.ellipse(cx - 8, cy, w * 0.19, h * 0.14, -0.22, 0, Math.PI * 2);
  ctx.fill();

  // Drooping shaggy tail & lower-belly feather tufts
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const tx = cx - w * 0.16 - t * w * 0.08;
    const ty = cy + h * 0.02 + t * h * 0.08;
    ctx.beginPath();
    ctx.moveTo(tx + 12, ty - 10);
    ctx.lineTo(tx - 18 - rand() * 14, ty + 18 + rand() * 10);
    ctx.lineTo(tx + 14, ty + 14);
    ctx.fill();
  }

  // Long slender S-curved emu neck rising high
  const neckBaseX = cx + w * 0.11;
  const neckBaseY = cy - h * 0.04;
  const hx = cx + w * 0.16;
  const hy = y + h * 0.13;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(neckBaseX, neckBaseY);
  ctx.bezierCurveTo(
    neckBaseX + w * 0.07, cy - h * 0.14,
    hx - w * 0.04, hy + h * 0.10,
    hx, hy
  );
  ctx.stroke();

  // Small sleek head + tiny spiky crown
  ctx.beginPath();
  ctx.ellipse(hx + 2, hy, 12, 10, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Short pointed emu beak (NOT a duck bill)
  ctx.beginPath();
  ctx.moveTo(hx + 10, hy - 3);
  ctx.lineTo(hx + 28, hy + 1);
  ctx.lineTo(hx + 10, hy + 5);
  ctx.closePath();
  ctx.fill();

  // Eye
  ctx.fillStyle = '#cbb994';
  ctx.beginPath();
  ctx.arc(hx + 4, hy - 2, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Two long ratite legs with backward ankle joint & 3-toed feet
  ctx.strokeStyle = '#18120e';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Back leg (striding behind)
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy + h * 0.09);
  ctx.lineTo(cx - 26, cy + h * 0.21);
  ctx.lineTo(cx - 46, groundY - 4);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 46, groundY - 4);
  ctx.lineTo(cx - 32, groundY);
  ctx.moveTo(cx - 46, groundY - 4);
  ctx.lineTo(cx - 56, groundY);
  ctx.stroke();

  // Front leg (striding forward)
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(cx + 8, cy + h * 0.10);
  ctx.lineTo(cx + 12, cy + h * 0.22);
  ctx.lineTo(cx + 34, groundY - 2);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx + 34, groundY - 2);
  ctx.lineTo(cx + 50, groundY + 1);
  ctx.moveTo(cx + 34, groundY - 2);
  ctx.lineTo(cx + 22, groundY + 1);
  ctx.stroke();

  // White woodcut feather hatch strokes on shaggy body
  ctx.strokeStyle = '#cbb994';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 18; i++) {
    const fx = cx - w * 0.14 + rand() * w * 0.24;
    const fy = cy + (rand() - 0.5) * h * 0.18;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx - 18, fy + 7);
    ctx.stroke();
  }

  ctx.restore();
  ctx.strokeStyle = '#18120e';
  ctx.lineWidth = 5;
  ctx.strokeRect(x, y, w, h);
}

function drawGreyTextColumn(ctx, x, y, w, h, rand) {
  let cy = y;
  // Small column subhead bar
  ctx.fillStyle = '#332b24';
  ctx.fillRect(x, cy, w * 0.78, 12);
  cy += 26;

  let lineIdx = 0;
  while (cy < y + h - 10) {
    const isParaEnd = lineIdx % 6 === 5;
    const lineW = isParaEnd ? w * (0.45 + rand() * 0.3) : w * (0.92 + rand() * 0.08);
    ctx.fillStyle = lineIdx % 2 === 0 ? 'rgba(48, 42, 36, 0.68)' : 'rgba(65, 58, 50, 0.58)';
    ctx.fillRect(x, cy, lineW, 8);
    cy += isParaEnd ? 24 : 16;
    lineIdx++;
  }
}

function fitTextPx(ctx, text, targetWidth, startPx, minPx, fontTemplate) {
  let px = startPx;
  while (px > minPx) {
    ctx.font = fontTemplate(px);
    if (ctx.measureText(text).width <= targetWidth) break;
    px -= 4;
  }
  return px;
}

function fitTwoLineHeadline(ctx, text, maxWidth, startPx, minPx) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return { px: startPx, lines: [''] };
  let px = startPx;
  while (px > minPx) {
    ctx.font = `900 ${px}px Georgia, "Times New Roman", serif`;
    const lines = wrapTextLines(ctx, text, maxWidth);
    if (lines.length <= 2) {
      let widest = 0;
      for (const l of lines) widest = Math.max(widest, ctx.measureText(l).width);
      if (widest <= maxWidth) return { px, lines };
    }
    px -= 4;
  }
  ctx.font = `900 ${minPx}px Georgia, "Times New Roman", serif`;
  const lines = wrapTextLines(ctx, text, maxWidth);
  if (lines.length > 2) {
    return { px: minPx, lines: [lines[0], lines.slice(1).join(' ')] };
  }
  return { px: minPx, lines };
}

function buildNewspaperTexture(headlineText, paperName, isCustomPaper) {
  const width = 1024;
  const height = 1376;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rand = rng('deskProps:newspaper');

  addNewsprintGrain(ctx, width, height, rand);

  // Outer border rule
  ctx.strokeStyle = '#18120e';
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  // Masthead
  const masthead = isCustomPaper ? (paperName || 'THE NEW YORK DAILY') : 'THE WEST';
  ctx.fillStyle = '#14100d';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const mastPx = fitTextPx(
    ctx,
    masthead,
    width - 112,
    84,
    36,
    (px) => `900 ${px}px Georgia, "Times New Roman", serif`
  );
  ctx.font = `900 ${mastPx}px Georgia, "Times New Roman", serif`;
  ctx.fillText(masthead, width * 0.5, 92);

  // Date line rules
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(52, 140);
  ctx.lineTo(width - 52, 140);
  ctx.moveTo(52, 186);
  ctx.lineTo(width - 52, 186);
  ctx.stroke();

  ctx.font = '700 30px Georgia, "Times New Roman", serif';
  ctx.fillText(isCustomPaper ? 'SEPTEMBER 1922' : 'NOVEMBER 1932', width * 0.5, 164);

  // Headline: 2 lines max, sized to fill >= 60% of item width
  const { px: headPx, lines: headlineLines } = fitTwoLineHeadline(
    ctx,
    headlineText,
    width - 112,
    118,
    56
  );
  ctx.font = `900 ${headPx}px Georgia, "Times New Roman", serif`;
  let hy = headlineLines.length === 1 ? 285 : 254;
  for (const line of headlineLines.slice(0, 2)) {
    ctx.fillText(line, width * 0.5, hy);
    hy += headPx * 1.12;
  }

  // Divider below headline
  const picTop = Math.max(hy + 18, 460);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(52, picTop - 16);
  ctx.lineTo(width - 52, picTop - 16);
  ctx.stroke();

  if (isCustomPaper) {
    drawGreyTextColumn(ctx, 54, picTop + 4, 440, 440, rand);
    drawGreyTextColumn(ctx, 530, picTop + 4, 440, 440, rand);
  } else {
    // Woodcut emu picture (left 52%) + right grey text column
    const picW = 480;
    const picH = 440;
    drawWoodcutEmu(ctx, 54, picTop, picW, picH, rand);
    ctx.font = '700 22px Georgia, "Times New Roman", serif';
    ctx.fillStyle = '#241c15';
    ctx.fillText('THE UNDEFEATED EMU', 54 + picW * 0.5, picTop + picH + 22);

    drawGreyTextColumn(ctx, 566, picTop + 4, 404, picH + 26, rand);
  }

  // Bottom 3 columns of grey text lines
  const botTop = picTop + 440 + 54;
  const botH = height - botTop - 48;
  if (botH > 60) {
    const colW = 286;
    drawGreyTextColumn(ctx, 54, botTop, colW, botH, rand);
    drawGreyTextColumn(ctx, 369, botTop, colW, botH, rand);
    drawGreyTextColumn(ctx, 684, botTop, colW, botH, rand);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildCalendarPageTexture(text) {
  const width = 768;
  const height = 960;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rand = rng(`deskProps:cal:${text}`);

  // Cream tear-off sheet
  ctx.fillStyle = '#f5ebd2';
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(62, 48, 32, 0.04)' : 'rgba(255, 252, 240, 0.08)';
    ctx.fillRect(rand() * width, rand() * height, 4 + rand() * 8, 2);
  }

  // Top header band
  ctx.fillStyle = '#8c241c';
  ctx.fillRect(0, 0, width, 130);
  ctx.fillStyle = '#f5ebd2';
  ctx.font = '800 54px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('1922', width * 0.5, 68);

  // Outer border
  ctx.strokeStyle = '#2a2018';
  ctx.lineWidth = 12;
  ctx.strokeRect(18, 18, width - 36, height - 36);

  const parts = String(text || 'SEPT 15').trim().split(/\s+/).filter(Boolean);
  const maxW = width - 110;
  if (parts.length === 2) {
    const monthPx = fitTextPx(
      ctx,
      parts[0],
      maxW,
      175,
      72,
      (px) => `900 ${px}px Georgia, "Times New Roman", serif`
    );
    ctx.fillStyle = '#8c241c';
    ctx.font = `900 ${monthPx}px Georgia, "Times New Roman", serif`;
    ctx.fillText(parts[0], width * 0.5, 320);

    const dayPx = fitTextPx(
      ctx,
      parts[1],
      maxW,
      390,
      120,
      (px) => `900 ${px}px Georgia, "Times New Roman", serif`
    );
    ctx.fillStyle = '#18120e';
    ctx.font = `900 ${dayPx}px Georgia, "Times New Roman", serif`;
    ctx.fillText(parts[1], width * 0.5, 650);
  } else {
    const str = parts.join(' ') || 'SEPT 15';
    const px = fitTextPx(
      ctx,
      str,
      maxW,
      190,
      64,
      (p) => `900 ${p}px Georgia, "Times New Roman", serif`
    );
    ctx.fillStyle = '#18120e';
    ctx.font = `900 ${px}px Georgia, "Times New Roman", serif`;
    ctx.fillText(str, width * 0.5, 520);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createChalkboardBg(width, height) {
  const bg = document.createElement('canvas');
  bg.width = width;
  bg.height = height;
  const ctx = bg.getContext('2d');
  const rand = rng('deskProps:chalkBg');

  ctx.fillStyle = '#1c2420';
  ctx.fillRect(0, 0, width, height);

  // Subtle dusty chalk smudges
  for (let i = 0; i < 45; i++) {
    const cx = rand() * width;
    const cy = rand() * height;
    const rx = 40 + rand() * 110;
    const ry = 20 + rand() * 55;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rand() - 0.5) * 0.6);
    ctx.fillStyle = `rgba(220, 224, 214, ${(0.015 + rand() * 0.03).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Chalk border & divider rule
  ctx.strokeStyle = 'rgba(232, 228, 216, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  ctx.strokeStyle = 'rgba(232, 228, 216, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, height * 0.5);
  ctx.lineTo(width - 64, height * 0.5);
  ctx.stroke();

  return bg;
}

function drawChalkText(ctx, text, x, y, px, align, color) {
  ctx.font = `800 ${px}px "Trebuchet MS", "Comic Sans MS", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';

  // Soft chalk dust halo
  ctx.fillStyle = 'rgba(232, 228, 216, 0.22)';
  ctx.fillText(text, x + 2, y + 2);
  ctx.fillText(text, x - 2, y - 1);

  // Main chalk stroke
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawThumbprint(ctx, cx, cy, rand) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.35);

  // Soft soil/grease smudge base
  const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 92);
  grad.addColorStop(0, 'rgba(92, 58, 34, 0.48)');
  grad.addColorStop(0.65, 'rgba(110, 74, 46, 0.28)');
  grad.addColorStop(1, 'rgba(110, 74, 46, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 72, 94, 0, 0, Math.PI * 2);
  ctx.fill();

  // Clip ridge lines to thumb oval
  ctx.beginPath();
  ctx.ellipse(0, 0, 62, 84, 0, 0, Math.PI * 2);
  ctx.clip();

  ctx.strokeStyle = 'rgba(68, 40, 22, 0.52)';
  ctx.lineWidth = 2.4;
  for (let r = 8; r <= 78; r += 6.5) {
    const startA = rand() * 0.6;
    const endA = Math.PI * 1.7 + rand() * 0.5;
    ctx.beginPath();
    ctx.ellipse(0, 6, r * 0.72, r, 0, startA, endA);
    ctx.stroke();
  }
  ctx.restore();
}

function buildLetterTexture() {
  const width = 1024;
  const height = 1288;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rand = rng('deskProps:letter');

  addNewsprintGrain(ctx, width, height, rand);

  // Faint ruled stationery lines
  ctx.strokeStyle = 'rgba(82, 102, 126, 0.28)';
  ctx.lineWidth = 2.5;
  for (let ly = 220; ly < height - 110; ly += 84) {
    ctx.beginPath();
    ctx.moveTo(64, ly);
    ctx.lineTo(width - 64, ly);
    ctx.stroke();
  }

  // Subtle vertical fold crease
  ctx.fillStyle = 'rgba(40, 28, 16, 0.08)';
  ctx.fillRect(0, height * 0.5 - 3, width, 6);

  // Date & salutation
  ctx.fillStyle = '#1b1622';
  ctx.font = 'italic 700 36px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('NOV. 1932', width - 84, 130);

  ctx.textAlign = 'left';
  ctx.font = 'italic 700 48px Georgia, "Times New Roman", serif';
  ctx.fillText('DEAR MINISTER,', 84, 260);

  // Main plea (>= 84 px on 1024 canvas -> >= 70 px on screen at 80% frame width)
  ctx.textAlign = 'center';
  ctx.font = 'italic 900 86px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#16121c';
  ctx.fillText('PLEASE SEND', width * 0.5, 470);
  ctx.fillText('MACHINE GUNS', width * 0.5, 610);

  // Hand-drawn underline
  ctx.strokeStyle = '#16121c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(155, 668);
  ctx.quadraticCurveTo(width * 0.5, 680, width - 155, 664);
  ctx.stroke();

  // Sign-off
  ctx.textAlign = 'left';
  ctx.font = 'italic 700 42px Georgia, "Times New Roman", serif';
  ctx.fillText('- A. FARMER, W.A.', 96, 860);

  // Farmer's thumbprint smudge
  drawThumbprint(ctx, 810, 1040, rand);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildDeskProps(opts = {}, ctx = {}) {
  const item = opts.item ?? 'newspaper';
  if (!VALID_ITEMS.has(item)) {
    throw new Error(
      `src/sets/deskProps.js: unknown item "${item}". Expected one of: ${[...VALID_ITEMS].join(', ')}`
    );
  }

  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  // 1930s Mahogany desk base (same family as office-desk)
  const woodMat = painted({
    base: '#61301c',
    variation: 0.55,
    pattern: 'planks',
    grime: 0.4,
    ink: 0,
    size: 1024,
    seed: 'deskProps:wood',
    roughness: 0.65,
  });
  const leatherMat = painted({
    base: '#1f5c3d',
    variation: 0.5,
    pattern: 'plaster',
    grime: 0.35,
    ink: 0.08,
    size: 1024,
    seed: 'deskProps:leather',
    roughness: 0.72,
  });
  const brassMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xd9a83e,
    roughness: 0.32,
    metalness: 0.3,
  }));

  const desk = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(3.2, 0.16, 2.2, 3, 0.03)),
    woodMat
  );
  desk.position.set(0, -0.08, 0);
  desk.receiveShadow = true;
  group.add(desk);

  const inlay = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(2.2, 0.02, 1.45, 2, 0.01)),
    leatherMat
  );
  inlay.position.set(0, 0.005, 0);
  inlay.receiveShadow = true;
  group.add(inlay);

  // Brass lamp (upper left corner of desk, glowing bulb)
  const lampGroup = new THREE.Group();
  const lampBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 0.05, 16)),
    brassMat
  );
  lampBase.position.y = 0.025;
  const lampStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.026, 0.48, 10)),
    brassMat
  );
  lampStem.position.y = 0.26;
  const lampShade = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.18, 0.16, 16, 1, true)),
    brassMat
  );
  lampShade.position.set(0.08, 0.48, 0.05);
  lampShade.rotation.z = -0.35;
  const bulbMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfff0b8,
    emissive: 0xffd278,
    emissiveIntensity: 1.1,
  }));
  const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 10, 10)), bulbMat);
  bulb.position.set(0.08, 0.44, 0.05);
  lampGroup.add(lampBase, lampStem, lampShade, bulb);
  lampGroup.position.set(-0.58, 0.015, -0.38);
  group.add(lampGroup);

  // Inkwell dressing on upper right (kept clear of center item)
  const inkwellGroup = new THREE.Group();
  const inkBodyMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x12151f,
    roughness: 0.2,
    metalness: 0.2,
  }));
  const inkBody = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.11, 0.1, 0.11, 2, 0.02)),
    inkBodyMat
  );
  inkBody.position.y = 0.05;
  inkBody.castShadow = true;
  const inkCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.038, 0.042, 0.03, 12)),
    brassMat
  );
  inkCollar.position.y = 0.11;
  inkwellGroup.add(inkBody, inkCollar);
  inkwellGroup.position.set(0.56, 0.015, -0.36);
  group.add(inkwellGroup);

  const props = { lamp: lampGroup };
  const updaters = [];

  if (item === 'newspaper') {
    const headline = opts.headline ?? 'THE EMU WAR: ROUND ONE TO THE BIRDS';
    const isCustomPaper = opts.paper !== undefined;
    const newsTex = trackMat(buildNewspaperTexture(headline, opts.paper, isCustomPaper));
    const newsGroup = new THREE.Group();

    const sheetGeo = trackGeo(new THREE.PlaneGeometry(0.64, 0.86));
    sheetGeo.rotateX(-Math.PI / 2);
    const sheetMat = trackMat(new THREE.MeshStandardMaterial({
      map: newsTex,
      roughness: 0.9,
      metalness: 0.0,
    }));
    const sheet = new THREE.Mesh(sheetGeo, sheetMat);
    sheet.userData.readable = 'newspaper';
    sheet.receiveShadow = true;

    const backingMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x9e8e6e,
      roughness: 0.92,
    }));
    const backing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.642, 0.004, 0.862)),
      backingMat
    );
    backing.position.y = -0.003;
    backing.castShadow = true;

    newsGroup.add(backing, sheet);
    newsGroup.position.set(0, 0.024, 0.04);
    group.add(newsGroup);

    newsGroup.userData.applyAnim = (animList, tRel) => {
      let y = 0.024;
      let rotY = 0;
      let sc = 1;
      for (const a of animList || []) {
        if (a.do === 'spin') {
          const dur = Math.max(0.001, a.dur ?? 0.75);
          const k = ease.outCubic(clamp((tRel - (a.t ?? 0)) / dur, 0, 1));
          rotY = (1 - k) * Math.PI * 2;
          sc = lerp(0.2, 1.0, k);
          y = lerp(0.18, 0.024, k);
        }
      }
      newsGroup.position.y = y;
      newsGroup.rotation.y = rotY;
      newsGroup.scale.setScalar(sc);
    };

    props.newspaper = newsGroup;
    props.item = newsGroup;
  } else if (item === 'tally') {
    const targetBirds = typeof opts.birds === 'number' ? opts.birds : 986;
    const targetBullets = typeof opts.bullets === 'number' ? opts.bullets : 9860;

    const tallyGroup = new THREE.Group();
    const frameMat = painted({
      base: '#734222',
      variation: 0.45,
      pattern: 'planks',
      grime: 0.3,
      size: 512,
      seed: 'deskProps:chalkFrame',
      roughness: 0.72,
    });
    const frameMesh = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.74, 0.036, 0.54, 2, 0.01)),
      frameMat
    );
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;

    // Chalk ledge + 2 chalk sticks
    const ledge = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.72, 0.024, 0.036, 2, 0.006)),
      frameMat
    );
    ledge.position.set(0, 0.024, 0.25);
    const chalkMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xe8e4d8,
      roughness: 0.95,
    }));
    const chalkStickGeo = trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.065, 8));
    chalkStickGeo.rotateZ(Math.PI / 2);
    const stick1 = new THREE.Mesh(chalkStickGeo, chalkMat);
    stick1.position.set(-0.18, 0.038, 0.245);
    stick1.rotation.y = 0.08;
    const stick2 = new THREE.Mesh(chalkStickGeo, chalkMat);
    stick2.position.set(0.14, 0.038, 0.245);
    stick2.rotation.y = -0.14;

    const texW = 1024;
    const texH = 720;
    const bgCanvas = createChalkboardBg(texW, texH);
    const dynCanvas = document.createElement('canvas');
    dynCanvas.width = texW;
    dynCanvas.height = texH;
    const dynCtx = dynCanvas.getContext('2d');
    const chalkTex = trackMat(new THREE.CanvasTexture(dynCanvas));
    chalkTex.colorSpace = THREE.SRGBColorSpace;

    let lastBirds = -1;
    let lastBullets = -1;
    function renderChalk(birdsVal, bulletsVal) {
      if (birdsVal === lastBirds && bulletsVal === lastBullets) return;
      lastBirds = birdsVal;
      lastBullets = bulletsVal;
      dynCtx.drawImage(bgCanvas, 0, 0);
      drawChalkText(dynCtx, 'BIRDS:', 76, 235, 82, 'left', '#e8e4d8');
      drawChalkText(dynCtx, formatWithCommas(birdsVal), 948, 235, 96, 'right', '#f0d888');
      drawChalkText(dynCtx, 'BULLETS:', 76, 485, 82, 'left', '#e8e4d8');
      drawChalkText(dynCtx, formatWithCommas(bulletsVal), 948, 485, 96, 'right', '#f0d888');
      chalkTex.needsUpdate = true;
    }
    renderChalk(targetBirds, targetBullets);

    const boardGeo = trackGeo(new THREE.PlaneGeometry(0.68, 0.48));
    boardGeo.rotateX(-Math.PI / 2);
    const boardMat = trackMat(new THREE.MeshStandardMaterial({
      map: chalkTex,
      roughness: 0.94,
      metalness: 0.0,
    }));
    const boardMesh = new THREE.Mesh(boardGeo, boardMat);
    boardMesh.userData.readable = 'tally';
    boardMesh.position.y = 0.019;
    boardMesh.receiveShadow = true;

    tallyGroup.add(frameMesh, ledge, stick1, stick2, boardMesh);
    tallyGroup.position.set(0, 0.038, 0.04);
    tallyGroup.rotation.x = 0.1;
    group.add(tallyGroup);

    // Chalk dust specks
    const chalkDust = emitter('dust', {
      count: 45,
      origin: [0, 0.08, 0.04],
      spread: [0.75, 0.28, 0.55],
      size: 0.007,
      color: 0xeeeae0,
      seed: 'deskProps:chalkDust',
    });
    group.add(chalkDust.object);
    disposables.push(chalkDust);
    updaters.push((f) => chalkDust.update(f));

    tallyGroup.userData.applyAnim = (animList, tRel) => {
      let hasBirdsAnim = false;
      let hasBulletsAnim = false;
      let birdsVal = targetBirds;
      let bulletsVal = targetBullets;

      for (const a of animList || []) {
        if (a.do === 'countBirds') {
          hasBirdsAnim = true;
          const dur = Math.max(0.001, a.dur ?? 0.8);
          const k = ease.outCubic(clamp((tRel - (a.t ?? 0)) / dur, 0, 1));
          birdsVal = Math.round(targetBirds * k);
        } else if (a.do === 'countBullets') {
          hasBulletsAnim = true;
          const dur = Math.max(0.001, a.dur ?? 0.9);
          const k = ease.outCubic(clamp((tRel - (a.t ?? 0)) / dur, 0, 1));
          bulletsVal = Math.round(targetBullets * k);
        }
      }

      if (!hasBirdsAnim) birdsVal = targetBirds;
      if (!hasBulletsAnim) bulletsVal = targetBullets;
      renderChalk(birdsVal, bulletsVal);
    };

    props.tally = tallyGroup;
    props.item = tallyGroup;
  } else if (item === 'letter') {
    const letterTex = trackMat(buildLetterTexture());
    const letterGroup = new THREE.Group();

    const letterGeo = trackGeo(new THREE.PlaneGeometry(0.62, 0.78));
    letterGeo.rotateX(-Math.PI / 2);
    const letterMat = trackMat(new THREE.MeshStandardMaterial({
      map: letterTex,
      roughness: 0.9,
      metalness: 0.0,
    }));
    const letterMesh = new THREE.Mesh(letterGeo, letterMat);
    letterMesh.userData.readable = 'letter';
    letterMesh.receiveShadow = true;

    const backingMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x9e8e6e,
      roughness: 0.92,
    }));
    const backing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.622, 0.004, 0.782)),
      backingMat
    );
    backing.position.y = -0.003;
    backing.castShadow = true;

    letterGroup.add(backing, letterMesh);
    letterGroup.position.set(0, 0.022, 0.04);
    group.add(letterGroup);

    letterGroup.userData.applyAnim = () => {};
    props.letter = letterGroup;
    props.item = letterGroup;
  } else if (item === 'calendar') {
    const startLabel = String(opts.calendar ?? 'SEPT 15');
    const texCache = new Map();
    const getCalTex = (label) => {
      const key = String(label || '');
      if (!texCache.has(key)) {
        texCache.set(key, trackMat(buildCalendarPageTexture(key)));
      }
      return texCache.get(key);
    };

    const startTex = getCalTex(startLabel);
    const calendarGroup = new THREE.Group();

    // Wooden desk pad backing + top clamp bar
    const backing = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.58, 0.032, 0.72, 2, 0.01)),
      woodMat
    );
    backing.castShadow = true;
    backing.receiveShadow = true;

    const clampMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x7a1f18,
      roughness: 0.55,
    }));
    const clampBar = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.56, 0.026, 0.06, 2, 0.008)),
      clampMat
    );
    clampBar.position.set(0, 0.024, -0.32);

    const ringGeo = trackGeo(new THREE.TorusGeometry(0.022, 0.005, 8, 16));
    for (const rx of [-0.16, 0.16]) {
      const ring = new THREE.Mesh(ringGeo, brassMat);
      ring.position.set(rx, 0.032, -0.32);
      ring.rotation.y = Math.PI / 2;
      calendarGroup.add(ring);
    }

    // Under page (revealed when top page flips off)
    const pageGeo = trackGeo(new THREE.PlaneGeometry(0.54, 0.66));
    pageGeo.rotateX(-Math.PI / 2);
    const underMat = trackMat(new THREE.MeshStandardMaterial({
      map: startTex,
      roughness: 0.88,
      metalness: 0.0,
    }));
    const underPage = new THREE.Mesh(pageGeo, underMat);
    underPage.userData.readable = 'calendar';
    underPage.position.set(0, 0.018, 0.01);
    underPage.receiveShadow = true;

    // Top tear-off page hinged at top edge (z = -0.32)
    const topPivot = new THREE.Group();
    topPivot.position.set(0, 0.022, -0.32);
    const topMat = trackMat(new THREE.MeshStandardMaterial({
      map: startTex,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.FrontSide,
    }));
    const topPage = new THREE.Mesh(pageGeo, topMat);
    topPage.position.set(0, 0, 0.33);
    topPage.castShadow = true;
    topPivot.add(topPage);
    // blank paper back, so a flipped page never shows mirrored text
    const backMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1e8d6, roughness: 0.9, side: THREE.BackSide }));
    const backPage = new THREE.Mesh(pageGeo, backMat);
    backPage.position.copy(topPage.position);
    topPivot.add(backPage);

    calendarGroup.add(backing, clampBar, underPage, topPivot);
    calendarGroup.position.set(0, 0.024, 0.04);
    calendarGroup.rotation.x = 0.08;
    group.add(calendarGroup);

    let lastUnderLabel = startLabel;
    const defaultToLabel = opts.calendarTo !== undefined ? String(opts.calendarTo) : startLabel;
    calendarGroup.userData.applyAnim = (animList, tRel) => {
      let rotX = 0;
      let liftY = 0.022;
      let showTop = true;
      let underLabel = startLabel;

      for (const a of animList || []) {
        if (a.do === 'flip') {
          const t0 = a.t ?? 0;
          const dur = Math.max(0.05, a.dur ?? 0.45);
          underLabel = a.to !== undefined ? String(a.to) : defaultToLabel;
          if (tRel >= t0) {
            const p = clamp((tRel - t0) / dur, 0, 1);
            rotX = -ease.outCubic(p) * Math.PI * 0.92;
            liftY = 0.022 + Math.sin(p * Math.PI) * 0.04;
            showTop = p < 1;
          }
        }
      }

      if (underLabel !== lastUnderLabel) {
        lastUnderLabel = underLabel;
        underMat.map = getCalTex(underLabel);
        underMat.needsUpdate = true;
      }
      topPivot.visible = showTop;
      topPivot.rotation.x = rotX;
      topPivot.position.y = liftY;
    };

    props.calendar = calendarGroup;
    props.item = calendarGroup;
  }

  function applyProps(propSpecs, tRel, fps = 30) {
    for (const ps of propSpecs || []) {
      const target = props[ps.id];
      if (target?.userData?.applyAnim) {
        target.userData.applyAnim(ps.anim, tRel, fps);
      }
    }
  }

  function update(tSec, frame) {
    const f = typeof frame === 'number' ? frame : Math.round(tSec * 30);
    for (const fn of updaters) fn(f);
  }

  return {
    group,
    anchors: {
      'item.centre': [0, 0.03, 0.04],
      'item.top': [0, 0.03, -0.36],
      lamp: [-0.58, 0.45, -0.38],
    },
    props,
    applyProps,
    update,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
