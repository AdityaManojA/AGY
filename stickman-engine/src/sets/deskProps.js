import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted } from '../materials/painted.js';
import { emitter } from '../fx/particles.js';
import { clamp, ease, lerp, rng } from '../core/time.js';

const VALID_ITEMS = new Set([
  'newspaper', 'tally', 'letter', 'calendar', 'map', 'clock', 'release', 'scrolls', 'epitaph',
]);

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

function buildNewspaperTexture(headlineText, paperName, isCustomPaper, hasCustomHeadline = false, dateText = null) {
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
  ctx.fillText(dateText ?? (isCustomPaper ? 'SEPTEMBER 1922' : 'NOVEMBER 1932'), width * 0.5, 164);

  // Headline: 2 lines max, sized to fill >= 60% of item width (8% margin each side for custom headlines)
  const headlineMaxW = hasCustomHeadline ? Math.round(width * 0.84) : width - 112;
  const headlineMinPx = hasCustomHeadline ? 28 : 56;
  const { px: headPx, lines: headlineLines } = fitTwoLineHeadline(
    ctx,
    headlineText,
    headlineMaxW,
    118,
    headlineMinPx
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

function buildReleaseAssets() {
  const width = 1024;
  const height = 1288;
  const sheetW = 0.62;
  const sheetH = 0.78;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rand = rng('deskProps:release');

  // Cream bond paper with subtle grain
  ctx.fillStyle = '#f4edd8';
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(62, 48, 32, 0.035)' : 'rgba(255, 253, 245, 0.08)';
    ctx.fillRect(rand() * width, rand() * height, 2 + rand() * 5, 1.5);
  }

  // Outer letterhead border (inside 8% margin: 48px border, text >= 96px)
  ctx.strokeStyle = '#2a2018';
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  // Red letterhead accent bar
  ctx.fillStyle = '#8c241c';
  ctx.fillRect(88, 108, width - 176, 10);

  // Title: PRESS RELEASE
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8c241c';
  ctx.font = '900 62px Georgia, "Times New Roman", serif';
  ctx.fillText('PRESS RELEASE', width * 0.5, 185);

  // Line 1: REP. HAROLD V. FROEHLICH
  const line1 = 'REP. HAROLD V. FROEHLICH';
  const line1Px = fitTextPx(
    ctx,
    line1,
    width - 192,
    42,
    24,
    (p) => `800 ${p}px Georgia, "Times New Roman", serif`
  );
  ctx.fillStyle = '#18120e';
  ctx.font = `800 ${line1Px}px Georgia, "Times New Roman", serif`;
  ctx.fillText(line1, width * 0.5, 275);

  // Line 2: DEC 11, 1973
  ctx.fillStyle = '#4a3b2c';
  ctx.font = '700 34px Georgia, "Times New Roman", serif';
  ctx.fillText('DEC 11, 1973', width * 0.5, 338);

  // Divider rule
  ctx.strokeStyle = '#2a2018';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(88, 390);
  ctx.lineTo(width - 88, 390);
  ctx.stroke();

  // Typed body text (all inside 96px margin >= 8% on 1024px)
  const bodyX = 110;
  const line1Y = 490;
  const lineStep = 86;
  const prefix = 'THE U.S. ';
  const mayWord = 'MAY';
  const suffix = ' FACE A';

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#18120e';
  ctx.font = '700 46px "Courier New", Courier, monospace';
  const prefixW = ctx.measureText(prefix).width;
  ctx.fillText(prefix, bodyX, line1Y);

  ctx.font = '900 48px "Courier New", Courier, monospace';
  const mayW = ctx.measureText(mayWord).width;
  ctx.fillText(mayWord, bodyX + prefixW, line1Y);

  ctx.font = '700 46px "Courier New", Courier, monospace';
  ctx.fillText(suffix, bodyX + prefixW + mayW, line1Y);

  ctx.fillText('SHORTAGE OF TOILET', bodyX, line1Y + lineStep);
  ctx.fillText('PAPER WITHIN A FEW', bodyX, line1Y + lineStep * 2);
  ctx.fillText('MONTHS.', bodyX, line1Y + lineStep * 3);

  // Exact MAY coordinates in canvas & sheet local space
  const mayCx = bodyX + prefixW + mayW * 0.5;
  const mayCy = line1Y;
  const mayLocalX = (mayCx / width - 0.5) * sheetW;
  const mayLocalZ = (mayCy / height - 0.5) * sheetH;

  const mainTex = new THREE.CanvasTexture(canvas);
  mainTex.colorSpace = THREE.SRGBColorSpace;
  mainTex.needsUpdate = true;

  // Patch texture (cropped torn scrap around MAY)
  const patchCanW = 240;
  const patchCanH = 140;
  const patchCanvas = document.createElement('canvas');
  patchCanvas.width = patchCanW;
  patchCanvas.height = patchCanH;
  const pCtx = patchCanvas.getContext('2d');
  pCtx.drawImage(
    canvas,
    mayCx - patchCanW * 0.5,
    mayCy - patchCanH * 0.5,
    patchCanW,
    patchCanH,
    0,
    0,
    patchCanW,
    patchCanH
  );
  const patchTex = new THREE.CanvasTexture(patchCanvas);
  patchTex.colorSpace = THREE.SRGBColorSpace;
  patchTex.needsUpdate = true;

  // Red marker circle texture (hand-drawn felt-tip oval around MAY)
  const circCanvas = document.createElement('canvas');
  circCanvas.width = 256;
  circCanvas.height = 160;
  const cCtx = circCanvas.getContext('2d');
  cCtx.clearRect(0, 0, 256, 160);
  cCtx.strokeStyle = '#c82018';
  cCtx.lineWidth = 11;
  cCtx.lineCap = 'round';
  cCtx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const rx = 86 + Math.sin(a * 3) * 3;
    const ry = 48 + Math.cos(a * 2) * 3;
    const px = 128 + Math.cos(a) * rx;
    const py = 80 + Math.sin(a) * ry;
    if (i === 0) cCtx.moveTo(px, py);
    else cCtx.lineTo(px, py);
  }
  cCtx.stroke();
  const circleTex = new THREE.CanvasTexture(circCanvas);
  circleTex.colorSpace = THREE.SRGBColorSpace;
  circleTex.needsUpdate = true;

  const patchW = (patchCanW / width) * sheetW;
  const patchH = (patchCanH / height) * sheetH;

  return {
    mainTex,
    patchTex,
    circleTex,
    sheetW,
    sheetH,
    patchW,
    patchH,
    mayLocalX,
    mayLocalZ,
  };
}

function buildCalendarPageTexture(text, headerText = '1922') {
  const width = 768;
  const height = 960;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rand = rng(`deskProps:cal:${text}:${headerText}`);

  // Cream tear-off sheet
  ctx.fillStyle = '#f5ebd2';
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(62, 48, 32, 0.04)' : 'rgba(255, 252, 240, 0.08)';
    ctx.fillRect(rand() * width, rand() * height, 4 + rand() * 8, 2);
  }

  const trimmed = String(text || 'SEPT 15').trim();
  const isYearOnly = /^\d{4}$/.test(trimmed);
  const bandLabel = isYearOnly ? (headerText === '1922' ? 'NEW YORK' : headerText) : headerText;

  // Top header band
  ctx.fillStyle = '#8c241c';
  ctx.fillRect(0, 0, width, 130);
  ctx.fillStyle = '#f5ebd2';
  const maxW = Math.floor(width * 0.84);
  const headPx = fitTextPx(
    ctx,
    bandLabel,
    maxW,
    54,
    24,
    (p) => `800 ${p}px Georgia, "Times New Roman", serif`
  );
  ctx.font = `800 ${headPx}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(bandLabel, width * 0.5, 68);

  // Outer border
  ctx.strokeStyle = '#2a2018';
  ctx.lineWidth = 12;
  ctx.strokeRect(18, 18, width - 36, height - 36);

  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (isYearOnly) {
    const yearPx = fitTextPx(
      ctx,
      trimmed,
      maxW,
      280,
      120,
      (p) => `900 ${p}px Georgia, "Times New Roman", serif`
    );
    ctx.fillStyle = '#18120e';
    ctx.font = `900 ${yearPx}px Georgia, "Times New Roman", serif`;
    ctx.fillText(trimmed, width * 0.5, 530);
  } else if (parts.length === 2) {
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

function buildMapTexture() {
  const width = 1024;
  const height = 756;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rand = rng('deskProps:map');

  addNewsprintGrain(ctx, width, height, rand);

  // New Jersey (left), Hudson River (center band), Manhattan (right)
  ctx.fillStyle = '#dfd0a8';
  ctx.fillRect(28, 28, 336, height - 56);

  ctx.fillStyle = '#3f73a8';
  ctx.fillRect(364, 28, 246, height - 56);

  ctx.fillStyle = '#e6d5ad';
  ctx.fillRect(610, 28, width - 638, height - 56);

  // Subtle river ripples
  ctx.strokeStyle = 'rgba(235, 244, 252, 0.32)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const rx = 385 + rand() * 170;
    const ry = 60 + rand() * (height - 120);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 28 + rand() * 24, ry + (rand() - 0.5) * 6);
    ctx.stroke();
  }

  // River bank lines
  ctx.strokeStyle = '#241c15';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(364, 28);
  ctx.lineTo(364, height - 28);
  ctx.moveTo(610, 28);
  ctx.lineTo(610, height - 28);
  ctx.stroke();

  // Manhattan street grid lines
  ctx.strokeStyle = 'rgba(62, 48, 32, 0.22)';
  ctx.lineWidth = 2;
  for (let gx = 650; gx < width - 48; gx += 46) {
    ctx.beginPath();
    ctx.moveTo(gx, 48);
    ctx.lineTo(gx, height - 48);
    ctx.stroke();
  }
  for (let gy = 80; gy < height - 48; gy += 54) {
    ctx.beginPath();
    ctx.moveTo(624, gy);
    ctx.lineTo(width - 42, gy);
    ctx.stroke();
  }

  // Outer border
  ctx.strokeStyle = '#2a2018';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Region labels (all well inside 8% margin)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1b1410';
  ctx.font = '900 42px Georgia, "Times New Roman", serif';
  ctx.fillText('NEW JERSEY', 196, 130);
  ctx.fillText('MANHATTAN', 803, 130);

  ctx.fillStyle = '#f5ebd2';
  ctx.font = '900 42px Georgia, "Times New Roman", serif';
  ctx.fillText('HUDSON', 487, 390);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildGreeceMapTexture() {
  const width = 1024;
  const height = 756;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rand = rng('deskProps:mapGreece');

  // Warm parchment border & Mediterranean/Aegean sea interior
  addNewsprintGrain(ctx, width, height, rand);
  ctx.fillStyle = '#4a7da8';
  ctx.fillRect(28, 28, width - 56, height - 56);

  // Subtle sea wave strokes
  ctx.strokeStyle = 'rgba(235, 244, 252, 0.28)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 42; i++) {
    const rx = 50 + rand() * (width - 140);
    const ry = 55 + rand() * (height - 110);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + 18, ry - 5, rx + 36, ry);
    ctx.stroke();
  }

  function drawLand(pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = '#e5d4ab';
    ctx.fill();
    ctx.strokeStyle = '#241c15';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // Italy toe (top-left edge near Sicily)
  drawLand([
    [220, 28], [330, 28], [312, 125], [278, 175], [248, 195], [218, 145],
  ]);

  // Sicily (left landmass)
  drawLand([
    [138, 240], [295, 225], [322, 265], [308, 365], [285, 455], [218, 462], [148, 388], [126, 295],
  ]);

  // Greece mainland + Attica + Peloponnese (right landmass)
  drawLand([
    [545, 28], [895, 28], [912, 145], [848, 215], [842, 295], [805, 360], [755, 422],
    [705, 405], [668, 438], [692, 535], [642, 595], [588, 565], [562, 472], [582, 385],
    [542, 315], [528, 210],
  ]);

  // Aegean islands + Crete
  drawLand([[840, 445], [875, 438], [882, 472], [845, 478]]);
  drawLand([[765, 495], [798, 488], [806, 520], [770, 525]]);
  drawLand([[648, 638], [855, 632], [862, 668], [642, 675]]);

  // Compass rose (bottom-left sea)
  const cx = 148;
  const cy = 615;
  ctx.strokeStyle = '#f5ebd2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy - 52);
  ctx.lineTo(cx, cy + 52);
  ctx.moveTo(cx - 52, cy);
  ctx.lineTo(cx + 52, cy);
  ctx.stroke();
  ctx.fillStyle = '#f5ebd2';
  ctx.font = '800 22px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', cx, cy - 66);

  // Outer double border
  ctx.strokeStyle = '#2a2018';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, width - 48, height - 48);
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // City / region markers & labels (all >= 8% margin inside [85, 939])
  const markers = [
    { x: 245, y: 418, label: 'GELA', ly: 458, px: 34 },
    { x: 720, y: 378, label: 'ATHENS', ly: 414, px: 34 },
    { x: 800, y: 275, label: 'MARATHON', ly: 310, px: 28 },
  ];
  for (const m of markers) {
    ctx.fillStyle = '#8c241c';
    ctx.beginPath();
    ctx.arc(m.x, m.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1410';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#1b1410';
    ctx.font = `900 ${m.px}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(m.label, m.x, m.ly);
  }

  ctx.fillStyle = '#1b1410';
  ctx.font = '900 38px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SICILY', 228, 308);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildEpitaphAssets() {
  const width = 1024;
  const height = 732;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rand = rng('deskProps:epitaph');

  // Sun-bleached carved limestone slab
  ctx.fillStyle = '#ddd2ba';
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(92, 82, 64, 0.06)' : 'rgba(255, 252, 244, 0.08)';
    ctx.fillRect(rand() * width, rand() * height, 2 + rand() * 6, 2 + rand() * 4);
  }

  // Carved stone border groove
  ctx.strokeStyle = '#8d816a';
  ctx.lineWidth = 10;
  ctx.strokeRect(30, 30, width - 60, height - 60);
  ctx.strokeStyle = '#5a503e';
  ctx.lineWidth = 4;
  ctx.strokeRect(46, 46, width - 92, height - 92);

  const lines = [
    'AESCHYLUS, SON OF EUPHORION,',
    'LIES HERE AT GELA.',
    'THE GROVE OF MARATHON',
    'CAN TELL OF HIS COURAGE.',
  ];
  const maxW = Math.floor(width * 0.81); // > 9% margin each side
  const fontPx = fitTextPx(
    ctx,
    lines[0],
    maxW,
    46,
    24,
    (p) => `900 ${p}px Georgia, "Times New Roman", serif`
  );
  ctx.font = `900 ${fontPx}px Georgia, "Times New Roman", serif`;
  ctx.textBaseline = 'middle';

  const lineYs = [175, 290, 405, 520];
  let marathonSpan = { x: width * 0.65, y: lineYs[2], w: 220, h: fontPx * 1.4 };

  for (let i = 0; i < lines.length; i++) {
    const y = lineYs[i];
    if (i === 2) {
      const prefix = 'THE GROVE OF ';
      const word = 'MARATHON';
      const totalW = ctx.measureText(lines[i]).width;
      const prefixW = ctx.measureText(prefix).width;
      const wordW = ctx.measureText(word).width;
      const startX = (width - totalW) * 0.5;

      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255, 250, 238, 0.55)';
      ctx.fillText(prefix, startX - 1.5, y - 1.5);
      ctx.fillText(word, startX + prefixW - 1.5, y - 1.5);

      ctx.fillStyle = '#221b14';
      ctx.fillText(prefix, startX, y);
      ctx.fillText(word, startX + prefixW, y);

      marathonSpan = {
        x: startX + prefixW + wordW * 0.5,
        y,
        w: wordW,
        h: fontPx,
      };
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 250, 238, 0.55)';
      ctx.fillText(lines[i], width * 0.5 - 1.5, y - 1.5);
      ctx.fillStyle = '#221b14';
      ctx.fillText(lines[i], width * 0.5, y);
    }
  }

  const steleTex = new THREE.CanvasTexture(canvas);
  steleTex.colorSpace = THREE.SRGBColorSpace;
  steleTex.needsUpdate = true;

  // Separate gold-glow texture for the MARATHON span
  const gPadX = 36;
  const gPadY = 24;
  const gCanW = Math.ceil(marathonSpan.w + gPadX * 2);
  const gCanH = Math.ceil(marathonSpan.h + gPadY * 2);
  const gCanvas = document.createElement('canvas');
  gCanvas.width = gCanW;
  gCanvas.height = gCanH;
  const gCtx = gCanvas.getContext('2d');
  gCtx.clearRect(0, 0, gCanW, gCanH);
  gCtx.font = `900 ${fontPx}px Georgia, "Times New Roman", serif`;
  gCtx.textAlign = 'center';
  gCtx.textBaseline = 'middle';
  // halo first, then dark-gold letters so the word stays legible under bloom
  gCtx.shadowColor = 'rgba(255, 196, 64, 0.9)';
  gCtx.shadowBlur = 22;
  gCtx.strokeStyle = '#ffd25a';
  gCtx.lineWidth = 6;
  gCtx.lineJoin = 'round';
  gCtx.strokeText('MARATHON', gCanW * 0.5, gCanH * 0.5);
  gCtx.shadowBlur = 0;
  gCtx.fillStyle = '#8a5a00';
  gCtx.fillText('MARATHON', gCanW * 0.5, gCanH * 0.5);

  const glowTex = new THREE.CanvasTexture(gCanvas);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  glowTex.needsUpdate = true;

  return {
    steleTex,
    glowTex,
    width,
    height,
    marathonNormX: marathonSpan.x / width - 0.5,
    marathonNormZ: marathonSpan.y / height - 0.5,
    glowPlaneWFrac: gCanW / width,
    glowPlaneHFrac: gCanH / height,
  };
}

function buildMapBadgeTexture(label = '15 MIN') {
  const width = 384;
  const height = 192;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fdf8ea';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#18120e';
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  ctx.fillStyle = '#b5241c';
  ctx.font = '900 76px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, width * 0.5, height * 0.52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildClockDialTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size * 0.5;

  ctx.fillStyle = '#f6eed8';
  ctx.fillRect(0, 0, size, size);

  // Chapter ring
  ctx.strokeStyle = '#1b1410';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  // Minute ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const r0 = size * (isHour ? 0.39 : 0.415);
    const r1 = size * 0.435;
    ctx.lineWidth = isHour ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
    ctx.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Numerals 1..12
  ctx.fillStyle = '#18120e';
  ctx.font = '900 44px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let h = 1; h <= 12; h++) {
    const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
    const r = size * 0.315;
    ctx.fillText(String(h), c + Math.cos(a) * r, c + Math.sin(a) * r);
  }

  ctx.font = '700 22px sans-serif';
  ctx.fillStyle = '#7a2018';
  ctx.fillText('ALARM', c, c + size * 0.14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createCalendarProp(opts = {}, helpers = {}) {
  const disposables = [];
  const trackGeo = helpers.trackGeo || ((g) => { disposables.push(g); return g; });
  const trackMat = helpers.trackMat || ((m) => { disposables.push(m); return m; });

  const woodMat = helpers.woodMat || painted({
    base: '#61301c',
    variation: 0.55,
    pattern: 'planks',
    grime: 0.4,
    ink: 0,
    size: 512,
    seed: 'deskProps:calWood',
    roughness: 0.65,
  });
  const brassMat = helpers.brassMat || trackMat(new THREE.MeshStandardMaterial({
    color: 0xd9a83e,
    roughness: 0.32,
    metalness: 0.3,
  }));

  const startLabel = String(opts.calendar ?? 'SEPT 15');
  const headerText = opts.calendarHeader !== undefined ? String(opts.calendarHeader) : '1922';
  const texCache = new Map();
  const getCalTex = (label) => {
    const key = String(label || '');
    if (!texCache.has(key)) {
      texCache.set(key, trackMat(buildCalendarPageTexture(key, headerText)));
    }
    return texCache.get(key);
  };

  const startTex = getCalTex(startLabel);
  const calendarGroup = new THREE.Group();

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

  const backMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xf1e8d6,
    roughness: 0.9,
    side: THREE.BackSide,
  }));
  const backPage = new THREE.Mesh(pageGeo, backMat);
  backPage.position.copy(topPage.position);
  topPivot.add(backPage);

  calendarGroup.add(backing, clampBar, underPage, topPivot);

  let lastUnderLabel = startLabel;
  let lastTopLabel = startLabel;
  const defaultToLabel = opts.calendarTo !== undefined ? String(opts.calendarTo) : startLabel;
  const applyAnim = (animList, tRel) => {
    let rotX = 0;
    let liftY = 0.022;
    let showTop = true;
    // flips run in time order: the page on top is the previous flip's label, under it the active flip's
    const flips = (animList || []).filter((a) => a.do === 'flip').sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
    let topLabel = startLabel;
    let underLabel = startLabel;
    for (let i = 0; i < flips.length; i++) {
      const a = flips[i];
      const t0 = a.t ?? 0;
      const to = a.to !== undefined ? String(a.to) : defaultToLabel;
      if (i > 0 && tRel < t0) break;
      topLabel = i === 0 ? startLabel : underLabel;
      underLabel = to;
      const dur = Math.max(0.05, a.dur ?? 0.45);
      if (tRel >= t0) {
        const p = clamp((tRel - t0) / dur, 0, 1);
        rotX = -ease.outCubic(p) * Math.PI * 0.92;
        liftY = 0.022 + Math.sin(p * Math.PI) * 0.04;
        showTop = p < 1;
      }
    }

    if (underLabel !== lastUnderLabel) {
      lastUnderLabel = underLabel;
      underMat.map = getCalTex(underLabel);
      underMat.needsUpdate = true;
    }
    if (topLabel !== lastTopLabel) {
      lastTopLabel = topLabel;
      topMat.map = getCalTex(topLabel);
      topMat.needsUpdate = true;
    }
    topPivot.visible = showTop;
    topPivot.rotation.x = rotX;
    topPivot.position.y = liftY;
  };

  calendarGroup.userData.applyAnim = applyAnim;
  return {
    group: calendarGroup,
    applyAnim,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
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

  let extraAnchors = {};
  if (item === 'newspaper') {
    const headline = opts.headline ?? 'THE EMU WAR: ROUND ONE TO THE BIRDS';
    const isCustomPaper = opts.paper !== undefined;
    const newsTex = trackMat(buildNewspaperTexture(headline, opts.paper, isCustomPaper, opts.headline !== undefined, opts.paperDate));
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
    const cal = createCalendarProp(opts, { woodMat, brassMat, trackGeo, trackMat });
    const calendarGroup = cal.group;
    calendarGroup.position.set(0, 0.024, 0.04);
    calendarGroup.rotation.x = 0.08;
    group.add(calendarGroup);

    props.calendar = calendarGroup;
    props.item = calendarGroup;
  } else if (item === 'map' && opts.mapKind === 'greece') {
    const mapTex = trackMat(buildGreeceMapTexture());
    const mapGroup = new THREE.Group();

    const sheetW = 0.76;
    const sheetH = 0.56;
    const sheetGeo = trackGeo(new THREE.PlaneGeometry(sheetW, sheetH));
    sheetGeo.rotateX(-Math.PI / 2);
    const sheetMat = trackMat(new THREE.MeshStandardMaterial({
      map: mapTex,
      roughness: 0.88,
      metalness: 0.0,
    }));
    const sheet = new THREE.Mesh(sheetGeo, sheetMat);
    sheet.userData.readable = 'map';
    sheet.receiveShadow = true;

    const backingMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x9e8e6e,
      roughness: 0.92,
    }));
    const backing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.764, 0.004, 0.564)),
      backingMat
    );
    backing.position.y = -0.003;
    backing.castShadow = true;
    mapGroup.add(backing, sheet);

    const greeceCoords = {
      GELA: [(245 / 1024 - 0.5) * sheetW, (418 / 756 - 0.5) * sheetH],
      ATHENS: [(720 / 1024 - 0.5) * sheetW, (378 / 756 - 0.5) * sheetH],
      MARATHON: [(800 / 1024 - 0.5) * sheetW, (275 / 756 - 0.5) * sheetH],
      SICILY: [(228 / 1024 - 0.5) * sheetW, (308 / 756 - 0.5) * sheetH],
    };

    const pinGroup = new THREE.Group();
    const needleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd0d4dc, roughness: 0.25, metalness: 0.5 }));
    const pinRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc82820, roughness: 0.35 }));
    const needle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.003, 0.001, 0.055, 8)), needleMat);
    needle.position.y = 0.027;
    const pinHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 12, 12)), pinRedMat);
    pinHead.position.y = 0.058;
    pinHead.castShadow = true;
    pinGroup.add(needle, pinHead);
    pinGroup.position.set(greeceCoords.GELA[0], 0.002, greeceCoords.GELA[1]);
    mapGroup.add(pinGroup);

    mapGroup.position.set(0, 0.024, 0.04);
    group.add(mapGroup);

    extraAnchors['desk.pin'] = [
      greeceCoords.GELA[0],
      0.026,
      0.04 + greeceCoords.GELA[1],
    ];

    mapGroup.userData.applyAnim = (animList, tRel) => {
      let pinAnim = null;
      for (const a of animList || []) {
        if (a && a.do === 'pin') {
          if (!pinAnim || (a.t ?? 0) >= (pinAnim.t ?? 0)) {
            if ((a.t ?? 0) <= tRel || !pinAnim) pinAnim = a;
          }
        }
      }
      if (!pinAnim) {
        pinGroup.visible = true;
        pinGroup.position.set(greeceCoords.GELA[0], 0.002, greeceCoords.GELA[1]);
        return;
      }

      let px = greeceCoords.GELA[0];
      let pz = greeceCoords.GELA[1];
      if (typeof pinAnim.at === 'string') {
        const key = pinAnim.at.trim().toUpperCase();
        if (greeceCoords[key]) {
          [px, pz] = greeceCoords[key];
        }
      } else if (Array.isArray(pinAnim.at) && pinAnim.at.length >= 3) {
        px = pinAnim.at[0];
        pz = pinAnim.at[2] - 0.04;
      }

      const t0 = pinAnim.t ?? 0;
      const dt = tRel - t0;
      if (dt < 0) {
        pinGroup.visible = false;
        return;
      }
      pinGroup.visible = true;
      let y = 0.002;
      if (dt < 0.22) {
        const p = dt / 0.22;
        y = lerp(0.28, 0.002, p * p);
      } else if (dt < 0.38) {
        const p = (dt - 0.22) / 0.16;
        y = 0.002 + Math.sin(p * Math.PI) * 0.036;
      }
      pinGroup.position.set(px, y, pz);
    };

    props.map = mapGroup;
    props.item = mapGroup;
  } else if (item === 'map') {
    const mapTex = trackMat(buildMapTexture());
    const mapGroup = new THREE.Group();

    const sheetGeo = trackGeo(new THREE.PlaneGeometry(0.76, 0.56));
    sheetGeo.rotateX(-Math.PI / 2);
    const sheetMat = trackMat(new THREE.MeshStandardMaterial({
      map: mapTex,
      roughness: 0.88,
      metalness: 0.0,
    }));
    const sheet = new THREE.Mesh(sheetGeo, sheetMat);
    sheet.userData.readable = 'map';
    sheet.receiveShadow = true;

    const backingMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x9e8e6e,
      roughness: 0.92,
    }));
    const backing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.764, 0.004, 0.564)),
      backingMat
    );
    backing.position.y = -0.003;
    backing.castShadow = true;
    mapGroup.add(backing, sheet);

    // Red pin marked BAR on Manhattan side
    const pinGroup = new THREE.Group();
    const needleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd0d4dc, roughness: 0.25, metalness: 0.5 }));
    const pinRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc82820, roughness: 0.35 }));
    const needle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.003, 0.001, 0.055, 8)), needleMat);
    needle.position.y = 0.027;
    const pinHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 12, 12)), pinRedMat);
    pinHead.position.y = 0.058;
    pinHead.castShadow = true;
    pinGroup.add(needle, pinHead);
    pinGroup.position.set(0.21, 0.002, -0.01);
    mapGroup.add(pinGroup);

    const barTagTex = trackMat(buildMapBadgeTexture('BAR'));
    const barTagGeo = trackGeo(new THREE.PlaneGeometry(0.11, 0.055));
    barTagGeo.rotateX(-Math.PI / 2);
    const barTag = new THREE.Mesh(
      barTagGeo,
      trackMat(new THREE.MeshStandardMaterial({ map: barTagTex, roughness: 0.7 }))
    );
    barTag.userData.readable = 'map-pin';
    barTag.position.set(0.21, 0.003, -0.055);
    mapGroup.add(barTag);

    // Red dashed path from New Jersey across Hudson to BAR pin
    const dashCount = 14;
    const dashes = [];
    const dashGeo = trackGeo(new RoundedBoxGeometry(0.022, 0.004, 0.009, 1, 0.002));
    for (let i = 0; i < dashCount; i++) {
      const u = (i + 0.5) / dashCount;
      const dx = lerp(-0.22, 0.20, u);
      const dz = lerp(0.07, -0.01, u) - Math.sin(u * Math.PI) * 0.045;
      const dxNext = lerp(-0.22, 0.20, u + 0.02);
      const dzNext = lerp(0.07, -0.01, u + 0.02) - Math.sin((u + 0.02) * Math.PI) * 0.045;
      const dash = new THREE.Mesh(dashGeo, pinRedMat);
      dash.position.set(dx, 0.004, dz);
      dash.rotation.y = -Math.atan2(dzNext - dz, dxNext - dx);
      mapGroup.add(dash);
      dashes.push(dash);
    }

    // Stopwatch badge "15 MIN" near the pin
    const badgeGroup = new THREE.Group();
    const badgeRing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.012, 24)),
      brassMat
    );
    const badgeFaceGeo = trackGeo(new THREE.PlaneGeometry(0.155, 0.078));
    badgeFaceGeo.rotateX(-Math.PI / 2);
    const badgeTex = trackMat(buildMapBadgeTexture('15 MIN'));
    const badgeFace = new THREE.Mesh(
      badgeFaceGeo,
      trackMat(new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.72 }))
    );
    badgeFace.userData.readable = 'stopwatch';
    badgeFace.position.y = 0.008;
    const badgeCrown = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.022, 10)),
      brassMat
    );
    badgeCrown.rotation.x = Math.PI / 2;
    badgeCrown.position.set(0, 0.002, -0.095);
    badgeGroup.add(badgeRing, badgeFace, badgeCrown);
    badgeGroup.position.set(0.21, 0.008, 0.11);
    mapGroup.add(badgeGroup);

    mapGroup.position.set(0, 0.024, 0.04);
    group.add(mapGroup);

    mapGroup.userData.applyAnim = (animList, tRel) => {
      let drawProgress = 1;
      let hasDraw = false;
      for (const a of animList || []) {
        if (a.do === 'draw') {
          hasDraw = true;
          const dur = Math.max(0.001, a.dur ?? 1.4);
          drawProgress = clamp((tRel - (a.t ?? 0)) / dur, 0, 1);
        }
      }
      if (!hasDraw) drawProgress = 1;

      const lineP = clamp(drawProgress / 0.75, 0, 1);
      for (let i = 0; i < dashCount; i++) {
        dashes[i].visible = (i + 0.5) / dashCount <= lineP;
      }

      const badgeP = clamp((drawProgress - 0.75) / 0.25, 0, 1);
      badgeGroup.visible = badgeP > 0.01;
      badgeGroup.scale.setScalar(Math.max(0.001, ease.outBack(badgeP)));
    };

    props.map = mapGroup;
    props.item = mapGroup;
  } else if (item === 'clock') {
    const clockGroup = new THREE.Group();
    const clockBody = new THREE.Group();
    clockGroup.add(clockBody);

    const caseGeo = trackGeo(new THREE.CylinderGeometry(0.165, 0.165, 0.088, 28));
    caseGeo.rotateX(Math.PI / 2);
    const caseMesh = new THREE.Mesh(caseGeo, brassMat);
    caseMesh.position.y = 0.19;
    caseMesh.castShadow = true;
    caseMesh.receiveShadow = true;
    clockBody.add(caseMesh);

    const dialTex = trackMat(buildClockDialTexture());
    const dialGeo = trackGeo(new THREE.CircleGeometry(0.15, 28));
    const dialMat = trackMat(new THREE.MeshStandardMaterial({
      map: dialTex,
      emissiveMap: dialTex, // dial reads even when the key light is behind the clock
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.55,
      roughness: 0.65,
      metalness: 0.0,
    }));
    const dialMesh = new THREE.Mesh(dialGeo, dialMat);
    dialMesh.userData.readable = 'clock';
    dialMesh.position.set(0, 0.19, 0.045);
    clockBody.add(dialMesh);

    // Two brass feet
    const footGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.022, 0.045, 10));
    for (const sx of [-1, 1]) {
      const foot = new THREE.Mesh(footGeo, brassMat);
      foot.position.set(sx * 0.095, 0.022, 0);
      foot.rotation.z = sx * 0.45;
      foot.castShadow = true;
      clockBody.add(foot);
    }

    // Two twin bells + blur halos + central hammer
    const bellGeo = trackGeo(new THREE.SphereGeometry(0.056, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55));
    const blurMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0xf2ca6b,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }));
    const bells = [];
    const bellBlurs = [];
    for (const sx of [-1, 1]) {
      const bellGroup = new THREE.Group();
      bellGroup.position.set(sx * 0.115, 0.345, 0);
      bellGroup.rotation.z = -sx * 0.55;
      const bell = new THREE.Mesh(bellGeo, brassMat);
      bell.castShadow = true;
      const bellBlur = new THREE.Mesh(bellGeo, blurMat);
      bellBlur.scale.setScalar(1.18);
      bellBlur.visible = false;
      bellGroup.add(bell, bellBlur);
      clockBody.add(bellGroup);
      bells.push(bellGroup);
      bellBlurs.push(bellBlur);
    }

    const hammerPivot = new THREE.Group();
    hammerPivot.position.set(0, 0.32, 0);
    const hammerStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 8)), brassMat);
    hammerStem.position.y = 0.03;
    const hammerHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.015, 10, 10)), brassMat);
    hammerHead.position.y = 0.06;
    hammerPivot.add(hammerStem, hammerHead);
    clockBody.add(hammerPivot);

    // Hands from opts.clock (default "3:00")
    const timeStr = String(opts.clock ?? '3:00').trim();
    const parts = timeStr.split(':');
    const hh = parseInt(parts[0], 10) || 3;
    const mm = parseInt(parts[1], 10) || 0;
    const handMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16120e, roughness: 0.5 }));

    const hourPivot = new THREE.Group();
    hourPivot.position.set(0, 0.19, 0.049);
    const hourHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.014, 0.075, 0.004)), handMat);
    hourHand.position.y = 0.032;
    hourPivot.add(hourHand);
    hourPivot.rotation.z = -(((hh % 12) + mm / 60) / 12) * Math.PI * 2;

    const minPivot = new THREE.Group();
    minPivot.position.set(0, 0.19, 0.052);
    const minHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.01, 0.112, 0.004)), handMat);
    minHand.position.y = 0.05;
    minPivot.add(minHand);
    minPivot.rotation.z = -(mm / 60) * Math.PI * 2;

    const centerCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 12)), brassMat);
    centerCap.rotation.x = Math.PI / 2;
    centerCap.position.set(0, 0.19, 0.054);
    clockBody.add(hourPivot, minPivot, centerCap);

    clockGroup.position.set(0, 0.015, 0.04);
    group.add(clockGroup);

    clockGroup.userData.applyAnim = (animList, tRel) => {
      let ringing = false;
      for (const a of animList || []) {
        if (a.do === 'ring') {
          const t0 = a.t ?? 0;
          const dur = Math.max(0.05, a.dur ?? 0.8);
          if (tRel >= t0 && tRel <= t0 + dur) {
            ringing = true;
          }
        }
      }
      if (ringing) {
        clockBody.rotation.z = Math.sin(tRel * 65) * 0.07;
        clockBody.position.y = Math.abs(Math.sin(tRel * 45)) * 0.014;
        hammerPivot.rotation.z = Math.sin(tRel * 90) * 0.48;
        for (let i = 0; i < bells.length; i++) {
          const sx = i === 0 ? -1 : 1;
          bells[i].position.x = sx * 0.115 + Math.sin(tRel * 80 + i) * 0.008;
          bellBlurs[i].visible = true;
        }
      } else {
        clockBody.rotation.z = 0;
        clockBody.position.y = 0;
        hammerPivot.rotation.z = 0;
        bells[0].position.x = -0.115;
        bells[1].position.x = 0.115;
        bellBlurs[0].visible = false;
        bellBlurs[1].visible = false;
      }
    };

    props.clock = clockGroup;
    props.item = clockGroup;
  } else if (item === 'release') {
    const rel = buildReleaseAssets();
    trackMat(rel.mainTex);
    trackMat(rel.patchTex);
    trackMat(rel.circleTex);

    const releaseGroup = new THREE.Group();
    const sheetGeo = trackGeo(new THREE.PlaneGeometry(rel.sheetW, rel.sheetH));
    sheetGeo.rotateX(-Math.PI / 2);
    const sheetMat = trackMat(new THREE.MeshStandardMaterial({
      map: rel.mainTex,
      roughness: 0.88,
      metalness: 0.0,
    }));
    const sheetMesh = new THREE.Mesh(sheetGeo, sheetMat);
    sheetMesh.userData.readable = 'release';
    sheetMesh.receiveShadow = true;

    const backingMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x9e8e6e,
      roughness: 0.92,
    }));
    const backing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(rel.sheetW + 0.002, 0.004, rel.sheetH + 0.002)),
      backingMat
    );
    backing.position.y = -0.003;
    backing.castShadow = true;
    releaseGroup.add(backing, sheetMesh);

    // Jagged torn-paper shape shared by hole and patch
    const tearPts = [];
    const tearSteps = 20;
    const tearRand = rng('deskProps:releaseTear');
    for (let i = 0; i < tearSteps; i++) {
      const a = (i / tearSteps) * Math.PI * 2;
      const j = 0.88 + tearRand() * 0.22;
      tearPts.push(new THREE.Vector2(
        Math.cos(a) * rel.patchW * 0.48 * j,
        Math.sin(a) * rel.patchH * 0.48 * j
      ));
    }
    const tearShape = new THREE.Shape(tearPts);
    const holeGeo = trackGeo(new THREE.ShapeGeometry(tearShape, 12));
    holeGeo.rotateX(-Math.PI / 2);
    const holeMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x17442d,
      roughness: 0.86,
    }));
    const holeMesh = new THREE.Mesh(holeGeo, holeMat);
    holeMesh.position.set(rel.mayLocalX, 0.0015, rel.mayLocalZ);
    holeMesh.visible = false;
    releaseGroup.add(holeMesh);

    // Red marker circle shader (sweeps around MAY)
    const circleW = rel.patchW * 1.05;
    const circleH = rel.patchH * 1.15;
    const circleGeo = trackGeo(new THREE.PlaneGeometry(circleW, circleH));
    circleGeo.rotateX(-Math.PI / 2);
    const makeCircleMat = () => trackMat(new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: rel.circleTex },
        uProgress: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uProgress;
        varying vec2 vUv;
        void main() {
          vec4 tex = texture2D(uMap, vUv);
          if (tex.a < 0.05) discard;
          vec2 d = vUv - vec2(0.5);
          float ang = atan(d.y, d.x);
          float normA = mod(ang + 6.2831853, 6.2831853) / 6.2831853;
          if (normA > uProgress) discard;
          gl_FragColor = tex;
        }
      `,
      transparent: true,
      depthWrite: false,
    }));

    const pageCircleMat = makeCircleMat();
    const pageCircleMesh = new THREE.Mesh(circleGeo, pageCircleMat);
    pageCircleMesh.position.set(rel.mayLocalX, 0.0025, rel.mayLocalZ);
    pageCircleMesh.visible = false;
    releaseGroup.add(pageCircleMesh);

    // Torn MAY patch group (scrap + red circle)
    const patchGroup = new THREE.Group();
    const patchGeo = trackGeo(new THREE.PlaneGeometry(rel.patchW, rel.patchH));
    patchGeo.rotateX(-Math.PI / 2);
    const patchMat = trackMat(new THREE.MeshStandardMaterial({
      map: rel.patchTex,
      roughness: 0.88,
      side: THREE.DoubleSide,
    }));
    const patchMesh = new THREE.Mesh(patchGeo, patchMat);
    patchMesh.castShadow = true;

    const patchCircleMat = makeCircleMat();
    const patchCircleMesh = new THREE.Mesh(circleGeo, patchCircleMat);
    patchCircleMesh.position.y = 0.0015;
    patchGroup.add(patchMesh, patchCircleMesh);
    patchGroup.position.set(rel.mayLocalX, 0.003, rel.mayLocalZ);
    patchGroup.visible = false;
    releaseGroup.add(patchGroup);

    releaseGroup.position.set(0, 0.022, 0.04);
    group.add(releaseGroup);

    extraAnchors['desk.may'] = [rel.mayLocalX, 0.024, 0.04 + rel.mayLocalZ];

    releaseGroup.userData.applyAnim = (animList, tRel) => {
      let circleP = 0;
      let hasCircle = false;
      let tearP = 0;
      let hasTear = false;

      for (const a of animList || []) {
        if (a.do === 'circle') {
          hasCircle = true;
          const dur = Math.max(0.05, a.dur ?? 0.6);
          circleP = clamp((tRel - (a.t ?? 0)) / dur, 0, 1);
        } else if (a.do === 'tear') {
          hasTear = true;
          const dur = Math.max(0.05, a.dur ?? 0.6);
          tearP = clamp((tRel - (a.t ?? 0)) / dur, 0, 1);
        }
      }

      const showTear = hasTear && tearP > 0;
      holeMesh.visible = showTear;

      if (showTear) {
        pageCircleMesh.visible = false;
        patchGroup.visible = tearP < 1;
        patchCircleMesh.visible = hasCircle && circleP > 0;
        patchCircleMat.uniforms.uProgress.value = circleP;
        const lift = ease.outCubic(tearP);
        patchGroup.position.set(
          rel.mayLocalX + ease.inOutSine(tearP) * 0.7,
          0.003 + lift * 0.12, // stay low: a high lift crosses a close camera as a dark blob
          rel.mayLocalZ - tearP * 0.22
        );
        patchGroup.rotation.set(
          Math.sin(tearP * Math.PI * 3.5) * 0.55 - tearP * 0.35,
          tearP * 1.1,
          Math.cos(tearP * Math.PI * 2.5) * 0.45 + tearP * 0.3
        );
      } else {
        patchGroup.visible = false;
        pageCircleMesh.visible = hasCircle && circleP > 0;
        pageCircleMat.uniforms.uProgress.value = circleP;
      }
    };

    props.release = releaseGroup;
    props.item = releaseGroup;
  } else if (item === 'scrolls') {
    const scrollsGroup = new THREE.Group();
    const maxScrolls = 120;
    const perLayer = 3;
    const layerStep = 0.042;
    const scrollLen = 0.34;
    const scrollRad = 0.021;

    const papyrusMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xe8d7af,
      roughness: 0.88,
      metalness: 0.0,
    }));
    const ribbonMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x9c2e24,
      roughness: 0.55,
      metalness: 0.05,
    }));

    const bodyGeo = trackGeo(new THREE.CylinderGeometry(scrollRad, scrollRad, scrollLen, 14));
    bodyGeo.rotateZ(Math.PI / 2); // default along X
    const ribGeo = trackGeo(new THREE.CylinderGeometry(scrollRad + 0.0018, scrollRad + 0.0018, 0.026, 14));
    ribGeo.rotateZ(Math.PI / 2);

    const bodyInst = new THREE.InstancedMesh(bodyGeo, papyrusMat, maxScrolls);
    bodyInst.castShadow = true;
    bodyInst.receiveShadow = true;
    bodyInst.frustumCulled = false;

    const ribInst = new THREE.InstancedMesh(ribGeo, ribbonMat, maxScrolls);
    ribInst.castShadow = true;
    ribInst.frustumCulled = false;

    scrollsGroup.add(bodyInst, ribInst);
    scrollsGroup.position.set(0, 0.015, 0.04);
    group.add(scrollsGroup);

    const sRand = rng('deskProps:scrolls');
    const scrollSlots = [];
    for (let i = 0; i < maxScrolls; i++) {
      const layer = Math.floor(i / perLayer);
      const slot = i % perLayer;
      // all scrolls face the camera; odd layers sit in the gaps like stacked logs (crossed layers read as a ladder)
      const rotated = false;
      const offset = (slot - 1) * 0.095 + (layer % 2 === 1 ? 0.0475 : 0) + (sRand() - 0.5) * 0.008;
      scrollSlots.push({
        x: rotated ? (sRand() - 0.5) * 0.006 : offset,
        y: scrollRad + layer * layerStep,
        z: rotated ? offset : (sRand() - 0.5) * 0.006,
        ry: (rotated ? Math.PI / 2 : 0) + (sRand() - 0.5) * 0.04,
      });
    }

    const defaultLayers = Math.ceil(90 / perLayer);
    extraAnchors['desk.scrolltop'] = [0, 0.015 + defaultLayers * layerStep, 0.04];

    const dummy = new THREE.Object3D();
    const applyScrollCount = (shownFloat, targetCount) => {
      for (let i = 0; i < maxScrolls; i++) {
        if (i >= targetCount || shownFloat <= i) {
          dummy.position.set(0, -10, 0);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(0.0001);
        } else {
          const sl = scrollSlots[i];
          const dropP = ease.outCubic(clamp(shownFloat - i, 0, 1));
          dummy.position.set(sl.x, sl.y + (1 - dropP) * 0.10, sl.z);
          dummy.rotation.set(0, sl.ry, 0);
          dummy.scale.setScalar(1);
        }
        dummy.updateMatrix();
        bodyInst.setMatrixAt(i, dummy.matrix);
        ribInst.setMatrixAt(i, dummy.matrix);
      }
      bodyInst.instanceMatrix.needsUpdate = true;
      ribInst.instanceMatrix.needsUpdate = true;
    };

    applyScrollCount(90, 90);

    scrollsGroup.userData.applyAnim = (animList, tRel) => {
      let growAnim = null;
      for (const a of animList || []) {
        if (a && a.do === 'grow') growAnim = a;
      }
      if (!growAnim) {
        applyScrollCount(90, 90);
        return;
      }
      const t0 = growAnim.t ?? 0;
      const dur = Math.max(0.05, growAnim.dur ?? 1.0);
      const count = clamp(Math.round(growAnim.count ?? growAnim.n ?? 90), 0, maxScrolls);
      const p = clamp((tRel - t0) / dur, 0, 1);
      applyScrollCount(p * count, count);
    };

    props.scrolls = scrollsGroup;
    props.item = scrollsGroup;
  } else if (item === 'epitaph') {
    const ep = buildEpitaphAssets();
    trackMat(ep.steleTex);
    trackMat(ep.glowTex);

    const epitaphGroup = new THREE.Group();
    const slabW = 0.76;
    const slabH = 0.055;
    const slabD = 0.54;
    const stoneMat = painted({
      base: '#cfc3aa',
      variation: 0.45,
      pattern: 'plaster',
      grime: 0.35,
      size: 512,
      seed: 'deskProps:epitaphStone',
      roughness: 0.88,
    });
    const slab = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(slabW, slabH, slabD, 2, 0.012)),
      stoneMat
    );
    slab.castShadow = true;
    slab.receiveShadow = true;
    epitaphGroup.add(slab);

    const faceW = 0.72;
    const faceD = 0.51;
    const faceGeo = trackGeo(new THREE.PlaneGeometry(faceW, faceD));
    faceGeo.rotateX(-Math.PI / 2);
    const faceMat = trackMat(new THREE.MeshStandardMaterial({
      map: ep.steleTex,
      roughness: 0.9,
      metalness: 0.0,
    }));
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.userData.readable = 'epitaph';
    faceMesh.position.y = slabH * 0.5 + 0.001;
    faceMesh.receiveShadow = true;
    epitaphGroup.add(faceMesh);

    // MARATHON glow span overlay
    const glowW = ep.glowPlaneWFrac * faceW;
    const glowD = ep.glowPlaneHFrac * faceD;
    const glowGeo = trackGeo(new THREE.PlaneGeometry(glowW, glowD));
    glowGeo.rotateX(-Math.PI / 2);
    const glowMat = trackMat(new THREE.MeshBasicMaterial({
      map: ep.glowTex,
      transparent: true,
      opacity: 0,
      toneMapped: true,
      depthWrite: false,
    }));
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    const mLocalX = ep.marathonNormX * faceW;
    const mLocalZ = ep.marathonNormZ * faceD;
    glowMesh.position.set(mLocalX, slabH * 0.5 + 0.003, mLocalZ);
    glowMesh.visible = false;
    epitaphGroup.add(glowMesh);

    // Small papyrus scroll lying at the stele's foot
    const footScrollGroup = new THREE.Group();
    const scrollBodyMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xe8d7af,
      roughness: 0.86,
      transparent: true,
      opacity: 1,
    }));
    const scrollRibMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x9c2e24,
      roughness: 0.55,
      transparent: true,
      opacity: 1,
    }));
    const fScrollGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 14));
    fScrollGeo.rotateZ(Math.PI / 2);
    const fScrollMesh = new THREE.Mesh(fScrollGeo, scrollBodyMat);
    fScrollMesh.castShadow = true;
    const fRibGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.024, 14));
    fRibGeo.rotateZ(Math.PI / 2);
    const fRibMesh = new THREE.Mesh(fRibGeo, scrollRibMat);
    footScrollGroup.add(fScrollMesh, fRibMesh);
    footScrollGroup.position.set(0, slabH * 0.5 + 0.022, 0.22);
    footScrollGroup.rotation.y = 0.08;
    epitaphGroup.add(footScrollGroup);

    epitaphGroup.position.set(0, 0.044, 0.04);
    epitaphGroup.rotation.x = 0.08;
    group.add(epitaphGroup);

    const tiltCos = Math.cos(0.08);
    const tiltSin = Math.sin(0.08);
    const mYLocal = slabH * 0.5 + 0.003;
    extraAnchors['desk.marathon'] = [
      mLocalX,
      0.044 + mYLocal * tiltCos - mLocalZ * tiltSin,
      0.04 + mYLocal * tiltSin + mLocalZ * tiltCos,
    ];

    epitaphGroup.userData.applyAnim = (animList, tRel) => {
      let glowP = 0;
      let fadeP = 0;
      for (const a of animList || []) {
        if (!a) continue;
        if (a.do === 'glow') {
          const t0 = a.t ?? 0;
          const dur = Math.max(0.05, a.dur ?? 0.6);
          glowP = ease.outCubic(clamp((tRel - t0) / dur, 0, 1));
        } else if (a.do === 'fadescroll') {
          const t0 = a.t ?? 0;
          const dur = Math.max(0.05, a.dur ?? 0.5);
          fadeP = ease.inOutSine(clamp((tRel - t0) / dur, 0, 1));
        }
      }

      glowMesh.visible = glowP > 0.01;
      glowMat.opacity = glowP;

      const sAlpha = 1 - fadeP;
      footScrollGroup.visible = sAlpha > 0.01;
      scrollBodyMat.opacity = sAlpha;
      scrollRibMat.opacity = sAlpha;
    };

    props.epitaph = epitaphGroup;
    props.item = epitaphGroup;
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
      ...extraAnchors,
    },
    props,
    applyProps,
    update,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
