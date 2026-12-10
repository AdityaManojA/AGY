import * as THREE from 'three';
import { rng } from '../core/time.js';

export const GROUND_KINDS = ['dirt', 'grass', 'mud', 'sand', 'cobble'];

const GROUND_PALETTES = {
  dirt: {
    base: '#8e633d',
    mottle: ['#a87a4e', '#744e2d', '#b88e5e', '#624124', '#9a6b42'],
    dark: ['#4f331c', '#5e3d23'],
    strokes: ['#c7a472', '#4a2f1a', '#7c5331'],
    roughness: 0.9,
    metalness: 0.0,
  },
  grass: {
    base: '#4c7d32',
    mottle: ['#5f943c', '#3c6826', '#759c42', '#325820', '#678a36'],
    dark: ['#264518', '#2e521e'],
    strokes: ['#7db348', '#8eb54e', '#2c4f1c', '#406b29'],
    roughness: 0.88,
    metalness: 0.0,
    bladeStrokes: true,
  },
  mud: {
    base: '#4e3826',
    mottle: ['#614732', '#3c2a1b', '#6d5139', '#312115'],
    dark: ['#24180f', '#2d1e13'],
    strokes: ['#78593f', '#24180f', '#543c29', '#38281c'],
    roughness: 0.92,
    metalness: 0.0,
  },
  sand: {
    base: '#d6b67a',
    mottle: ['#e6cc96', '#c29c5c', '#edd7a6', '#b58d4d'],
    dark: ['#a67f44', '#b58e52'],
    strokes: ['#f2e2bc', '#9c7840', '#cca868'],
    roughness: 0.9,
    metalness: 0.0,
    ripples: true,
  },
  cobble: {
    base: '#4c4740',
    mottle: ['#423e38', '#575148', '#4b5040'],
    dark: ['#38342e', '#403b34'],
    stones: ['#706b63', '#7d7569', '#67635c', '#857c6f', '#6e665c', '#5e5a53', '#787269', '#807464'],
    sunken: ['#524e47', '#4a4640', '#5a544b'],
    strokes: ['#8f8678', '#3c3832', '#525b44'],
    roughness: 0.82,
    metalness: 0.02,
  },
};

function forWrapped(x, y, margin, size, fn) {
  const oxList = x < margin ? [0, size] : x > size - margin ? [0, -size] : [0];
  const oyList = y < margin ? [0, size] : y > size - margin ? [0, -size] : [0];
  for (let i = 0; i < oxList.length; i++) {
    for (let j = 0; j < oyList.length; j++) {
      fn(x + oxList[i], y + oyList[j]);
    }
  }
}

function drawMottleAndPatches(ctx, size, spec, rand) {
  for (let i = 0; i < 110; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 18 + rand() * 48;
    const ry = rx * (0.4 + rand() * 0.45);
    const ang = rand() * Math.PI;
    ctx.globalAlpha = 0.16 + rand() * 0.16;
    ctx.fillStyle = spec.mottle[Math.floor(rand() * spec.mottle.length)];
    forWrapped(x, y, rx + 2, size, (wx, wy) => {
      ctx.beginPath();
      ctx.ellipse(wx, wy, rx, ry, ang, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  for (let i = 0; i < 40; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 24 + rand() * 52;
    const ry = rx * (0.45 + rand() * 0.4);
    const ang = rand() * Math.PI;
    ctx.globalAlpha = 0.14 + rand() * 0.12;
    ctx.fillStyle = spec.dark[Math.floor(rand() * spec.dark.length)];
    forWrapped(x, y, rx + 2, size, (wx, wy) => {
      ctx.beginPath();
      ctx.ellipse(wx, wy, rx, ry, ang, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function drawSandRipples(ctx, size, rand) {
  ctx.lineCap = 'round';
  for (let i = 0; i < 28; i++) {
    const y = rand() * size;
    const x = rand() * size;
    const len = 45 + rand() * 90;
    const dy = (rand() - 0.5) * 14;
    ctx.globalAlpha = 0.15 + rand() * 0.12;
    ctx.strokeStyle = rand() > 0.45 ? '#eed9a8' : '#b28a4c';
    ctx.lineWidth = 4 + rand() * 5;
    forWrapped(x, y, len + 8, size, (wx, wy) => {
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + len * 0.5, wy + dy, wx + len, wy);
      ctx.stroke();
    });
  }
}

function traceRoundedQuad(ctx, pts, rFrac) {
  for (let i = 0; i < 4; i++) {
    const prev = pts[(i + 3) % 4];
    const curr = pts[i];
    const next = pts[(i + 1) % 4];
    const pInX = curr.x + (prev.x - curr.x) * rFrac;
    const pInY = curr.y + (prev.y - curr.y) * rFrac;
    const pOutX = curr.x + (next.x - curr.x) * rFrac;
    const pOutY = curr.y + (next.y - curr.y) * rFrac;
    if (i === 0) ctx.moveTo(pInX, pInY);
    else ctx.lineTo(pInX, pInY);
    ctx.quadraticCurveTo(curr.x, curr.y, pOutX, pOutY);
  }
  ctx.closePath();
}

function buildCobbleStone(rawPts, rand, size, spec) {
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < 4; i++) {
    cx += rawPts[i].x;
    cy += rawPts[i].y;
  }
  cx *= 0.25;
  cy *= 0.25;
  const wcx = ((cx % size) + size) % size;
  const wcy = ((cy % size) + size) % size;
  const sx = wcx - cx;
  const sy = wcy - cy;

  const roll = rand();
  const isMissing = roll < 0.04;
  const isSunken = !isMissing && roll < 0.12;
  const gap = isSunken ? 3.2 : 1.7 + rand() * 0.6;

  let maxR = 0;
  const pts = [];
  for (let i = 0; i < 4; i++) {
    const px = rawPts[i].x + sx;
    const py = rawPts[i].y + sy;
    const dx = px - wcx;
    const dy = py - wcy;
    const dist = Math.hypot(dx, dy) || 1;
    const inset = Math.min(dist * 0.42, gap + (rand() - 0.5) * 0.9);
    const nx = px - (dx / dist) * inset;
    const ny = py - (dy / dist) * inset;
    maxR = Math.max(maxR, Math.hypot(nx - wcx, ny - wcy));
    pts.push({ x: nx, y: ny });
  }

  const fill = isMissing
    ? '#3a3630'
    : isSunken
      ? spec.sunken[Math.floor(rand() * spec.sunken.length)]
      : spec.stones[Math.floor(rand() * spec.stones.length)];

  return {
    cx: wcx,
    cy: wcy,
    maxR,
    pts,
    rFrac: 0.22 + rand() * 0.08,
    isMissing,
    isSunken,
    fill,
  };
}

function drawCobbles(ctx, size, spec, rand) {
  const rows = 12;
  const rowHeights = [];
  let hSum = 0;
  for (let r = 0; r < rows; r++) {
    const h = 0.85 + rand() * 0.30;
    rowHeights.push(h);
    hSum += h;
  }
  const rowTop = [0];
  for (let r = 0; r < rows; r++) {
    rowTop.push(rowTop[r] + (rowHeights[r] / hSum) * size);
  }
  rowTop[rows] = size;

  const waves = [];
  for (let r = 0; r < rows; r++) {
    waves.push({
      a1: (rand() - 0.5) * 4.5,
      a2: (rand() - 0.5) * 2.5,
      k1: 1 + Math.floor(rand() * 2),
      k2: 2 + Math.floor(rand() * 3),
      p1: rand() * Math.PI * 2,
      p2: rand() * Math.PI * 2,
    });
  }
  const waveY = (r, x) => {
    const ri = r % rows;
    const w = waves[ri];
    const t = (x / size) * Math.PI * 2;
    return rowTop[r] + w.a1 * Math.sin(w.k1 * t + w.p1) + w.a2 * Math.sin(w.k2 * t + w.p2);
  };

  const stones = [];
  for (let r = 0; r < rows; r++) {
    const cols = 11 + Math.floor(rand() * 3);
    const widths = [];
    let wSum = 0;
    for (let c = 0; c < cols; c++) {
      const w = 0.68 + rand() * 0.67;
      widths.push(w);
      wSum += w;
    }
    const startX = rand() * size;
    const tilts = [];
    for (let c = 0; c < cols; c++) tilts.push((rand() - 0.5) * 6.5);
    tilts.push(tilts[0]);

    let curX = startX;
    for (let c = 0; c < cols; c++) {
      const sw = (widths[c] / wSum) * size;
      const x0 = curX;
      const x1 = curX + sw;
      curX = x1;

      const tl = { x: x0 + tilts[c], y: waveY(r, x0 + tilts[c]) };
      const tr = { x: x1 + tilts[c + 1], y: waveY(r, x1 + tilts[c + 1]) };
      const br = { x: x1 - tilts[c + 1], y: waveY(r + 1, x1 - tilts[c + 1]) };
      const bl = { x: x0 - tilts[c], y: waveY(r + 1, x0 - tilts[c]) };

      if (sw > 30 && rand() < 0.16) {
        const fL = 0.44 + rand() * 0.12;
        const fR = 0.44 + rand() * 0.12;
        const ml = { x: tl.x + (bl.x - tl.x) * fL, y: tl.y + (bl.y - tl.y) * fL };
        const mr = { x: tr.x + (br.x - tr.x) * fR, y: tr.y + (br.y - tr.y) * fR };
        stones.push(buildCobbleStone([tl, tr, mr, ml], rand, size, spec));
        stones.push(buildCobbleStone([ml, mr, br, bl], rand, size, spec));
      } else {
        stones.push(buildCobbleStone([tl, tr, br, bl], rand, size, spec));
      }
    }
  }

  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    forWrapped(s.cx, s.cy, s.maxR + 4, size, (wx, wy) => {
      const ox = wx - s.cx;
      const oy = wy - s.cy;
      const shifted = s.pts.map((p) => ({ x: p.x + ox, y: p.y + oy }));

      ctx.beginPath();
      traceRoundedQuad(ctx, shifted, s.rFrac);

      if (s.isMissing) {
        ctx.globalAlpha = 0.52;
        ctx.fillStyle = s.fill;
        ctx.fill();
        ctx.globalAlpha = 0.48;
        ctx.strokeStyle = '#2e2a25';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else {
        ctx.globalAlpha = s.isSunken ? 0.88 : 0.96;
        ctx.fillStyle = s.fill;
        ctx.fill();
        ctx.globalAlpha = s.isSunken ? 0.65 : 0.60;
        ctx.strokeStyle = s.isSunken ? '#332f29' : '#3a362f';
        ctx.lineWidth = s.isSunken ? 1.8 : 1.5;
        ctx.stroke();

        if (!s.isSunken) {
          const inner = shifted.map((p) => ({
            x: wx + (p.x - wx) * 0.72 - 1.1,
            y: wy + (p.y - wy) * 0.72 - 1.1,
          }));
          ctx.globalAlpha = 0.09;
          ctx.fillStyle = '#c9c0b0';
          ctx.beginPath();
          traceRoundedQuad(ctx, inner, s.rFrac);
          ctx.fill();
        }
      }
    });
  }

  for (let i = 0; i < 14; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 28 + rand() * 44;
    const ry = rx * (0.5 + rand() * 0.4);
    const ang = rand() * Math.PI;
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = spec.mottle[Math.floor(rand() * spec.mottle.length)];
    forWrapped(x, y, rx + 2, size, (wx, wy) => {
      ctx.beginPath();
      ctx.ellipse(wx, wy, rx, ry, ang, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function drawMudDetails(ctx, roughCtx, size, rSize, spec, rand) {
  const rScale = rSize / size;

  // Organic damp mud patches (non-grid subtle moisture variation; ruts & puddles are world decals in dress.js)
  for (let i = 0; i < 10; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const lobes = 3 + Math.floor(rand() * 3);
    const pool = [];
    let maxExtent = 0;
    for (let l = 0; l < lobes; l++) {
      const ox = (rand() - 0.5) * 32;
      const oy = (rand() - 0.5) * 26;
      const rx = 18 + rand() * 28;
      const ry = rx * (0.45 + rand() * 0.35);
      const ang = rand() * Math.PI;
      maxExtent = Math.max(maxExtent, Math.hypot(ox, oy) + rx + 8);
      pool.push({ ox, oy, rx, ry, ang });
    }

    forWrapped(cx, cy, maxExtent, size, (wx, wy) => {
      for (const lb of pool) {
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = '#3c2b1d';
        ctx.beginPath();
        ctx.ellipse(wx + lb.ox, wy + lb.oy, lb.rx + 6, lb.ry + 5, lb.ang, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.22;
        ctx.fillStyle = '#2a1c11';
        ctx.beginPath();
        ctx.ellipse(wx + lb.ox, wy + lb.oy, lb.rx, lb.ry, lb.ang, 0, Math.PI * 2);
        ctx.fill();

        roughCtx.globalAlpha = 0.60;
        roughCtx.fillStyle = '#9c9c9c';
        roughCtx.beginPath();
        roughCtx.ellipse((wx + lb.ox) * rScale, (wy + lb.oy) * rScale, lb.rx * rScale, lb.ry * rScale, lb.ang, 0, Math.PI * 2);
        roughCtx.fill();
      }
    });
  }

  // Small, subtle boot print trails
  for (let t = 0; t < 3; t++) {
    let x = rand() * size;
    let y = rand() * size;
    const dir = rand() * Math.PI * 2;
    const steps = 3 + Math.floor(rand() * 3);
    for (let s = 0; s < steps; s++) {
      const side = (s % 2 === 0 ? 1 : -1) * 6.5;
      const sx = ((x + Math.cos(dir + Math.PI * 0.5) * side) % size + size) % size;
      const sy = ((y + Math.sin(dir + Math.PI * 0.5) * side) % size + size) % size;
      const ang = dir + (rand() - 0.5) * 0.22;
      forWrapped(sx, sy, 14, size, (wx, wy) => {
        ctx.globalAlpha = 0.15;
        ctx.fillStyle = '#5e442f';
        ctx.beginPath();
        ctx.ellipse(wx, wy, 7.0, 4.1, ang, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.36;
        ctx.fillStyle = '#1b120b';
        ctx.beginPath();
        ctx.ellipse(wx, wy, 5.4, 2.9, ang, 0, Math.PI * 2);
        ctx.fill();

        roughCtx.globalAlpha = 0.55;
        roughCtx.fillStyle = '#949494';
        roughCtx.beginPath();
        roughCtx.ellipse(wx * rScale, wy * rScale, 5.4 * rScale, 2.9 * rScale, ang, 0, Math.PI * 2);
        roughCtx.fill();
      });
      const stepDist = 19 + rand() * 7;
      x += Math.cos(dir) * stepDist;
      y += Math.sin(dir) * stepDist;
    }
  }

  roughCtx.globalAlpha = 1.0;
}

function drawFineStrokes(ctx, size, spec, rand) {
  ctx.lineCap = 'round';
  const count = spec.bladeStrokes ? 300 : 220;
  for (let i = 0; i < count; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const col = spec.strokes[Math.floor(rand() * spec.strokes.length)];
    ctx.globalAlpha = 0.22 + rand() * 0.22;

    if (spec.bladeStrokes) {
      const len = 7 + rand() * 11;
      const ang = rand() * Math.PI * 2;
      const dx = Math.cos(ang) * len;
      const dy = Math.sin(ang) * len;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.5 + rand() * 1.4;
      forWrapped(x, y, len + 2, size, (wx, wy) => {
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + dx, wy + dy);
        ctx.stroke();
      });
    } else {
      const rx = 1.6 + rand() * 4.5;
      const ry = rx * (0.4 + rand() * 0.5);
      const ang = rand() * Math.PI;
      ctx.fillStyle = col;
      forWrapped(x, y, rx + 2, size, (wx, wy) => {
        ctx.beginPath();
        ctx.ellipse(wx, wy, rx, ry, ang, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }
}

export function createGroundMaterial(kind, seed = 'ground', disposables = null) {
  const spec = GROUND_PALETTES[kind];
  if (!spec) {
    throw new Error(
      `src/materials/ground.js: unknown ground kind "${kind}". Expected one of: ${GROUND_KINDS.join(', ')}`
    );
  }

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng(`ground:${kind}:${seed}`);

  ctx.fillStyle = spec.base;
  ctx.fillRect(0, 0, size, size);

  drawMottleAndPatches(ctx, size, spec, rand);
  if (spec.ripples) drawSandRipples(ctx, size, rand);
  if (kind === 'cobble') drawCobbles(ctx, size, spec, rand);
  let roughTex = null;
  let edgeNoiseTex = null;
  if (kind === 'mud') {
    const rSize = size;
    const rCanvas = document.createElement('canvas');
    rCanvas.width = rSize;
    rCanvas.height = rSize;
    const rCtx = rCanvas.getContext('2d');
    rCtx.fillStyle = '#e2e2e2';
    rCtx.fillRect(0, 0, rSize, rSize);
    drawMudDetails(ctx, rCtx, size, rSize, spec, rand);
    roughTex = new THREE.CanvasTexture(rCanvas);
    roughTex.wrapS = THREE.RepeatWrapping;
    roughTex.wrapT = THREE.RepeatWrapping;
    roughTex.anisotropy = 4;
    roughTex.needsUpdate = true;

    const eSize = 256;
    const eCanvas = document.createElement('canvas');
    eCanvas.width = eSize;
    eCanvas.height = eSize;
    const eCtx = eCanvas.getContext('2d');
    const edgeRand = rng(`ground:mud:edge:${seed}`);
    eCtx.fillStyle = '#808080';
    eCtx.fillRect(0, 0, eSize, eSize);
    for (let i = 0; i < 90; i++) {
      const x = edgeRand() * eSize;
      const y = edgeRand() * eSize;
      const r = 14 + edgeRand() * 24;
      const v = edgeRand() > 0.5 ? 255 : 0;
      const a = 0.22 + edgeRand() * 0.20;
      forWrapped(x, y, r + 2, eSize, (wx, wy) => {
        const g = eCtx.createRadialGradient(wx, wy, 0, wx, wy, r);
        g.addColorStop(0, `rgba(${v},${v},${v},${a.toFixed(3)})`);
        g.addColorStop(1, `rgba(${v},${v},${v},0)`);
        eCtx.fillStyle = g;
        eCtx.beginPath();
        eCtx.arc(wx, wy, r, 0, Math.PI * 2);
        eCtx.fill();
      });
    }
    for (let i = 0; i < 240; i++) {
      const x = edgeRand() * eSize;
      const y = edgeRand() * eSize;
      const rx = 3 + edgeRand() * 8;
      const ry = rx * (0.45 + edgeRand() * 0.5);
      const ang = edgeRand() * Math.PI;
      const v = edgeRand() > 0.48 ? 245 : 10;
      eCtx.globalAlpha = 0.22 + edgeRand() * 0.22;
      eCtx.fillStyle = `rgb(${v},${v},${v})`;
      forWrapped(x, y, rx + 2, eSize, (wx, wy) => {
        eCtx.beginPath();
        eCtx.ellipse(wx, wy, rx, ry, ang, 0, Math.PI * 2);
        eCtx.fill();
      });
    }
    eCtx.globalAlpha = 1.0;
    edgeNoiseTex = new THREE.CanvasTexture(eCanvas);
    edgeNoiseTex.wrapS = THREE.RepeatWrapping;
    edgeNoiseTex.wrapT = THREE.RepeatWrapping;
    edgeNoiseTex.needsUpdate = true;
  }

  drawFineStrokes(ctx, size, spec, rand);
  ctx.globalAlpha = 1.0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  const matOpts = {
    map: tex,
    roughness: spec.roughness,
    metalness: spec.metalness,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  };
  if (roughTex) {
    matOpts.roughnessMap = roughTex;
    matOpts.envMapIntensity = 0.42;
  }
  if (kind === 'mud') {
    matOpts.transparent = true;
    matOpts.depthWrite = false;
  }

  const mat = new THREE.MeshStandardMaterial(matOpts);
  if (kind === 'mud') {
    const mudUniforms = {
      uMudEdgeMap: { value: edgeNoiseTex },
      uMudFeatherFrac: { value: 0.11 },
    };
    mat.userData.mudUniforms = mudUniforms;
    mat.customProgramCacheKey = () => 'ground-mud-v3';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uMudEdgeMap = mudUniforms.uMudEdgeMap;
      shader.uniforms.uMudFeatherFrac = mudUniforms.uMudFeatherFrac;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `
          #include <common>
          attribute vec2 mudLocal;
          varying vec2 vMudLocal;
          `
        )
        .replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vMudLocal = mudLocal;
          `
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `
          #include <common>
          uniform sampler2D uMudEdgeMap;
          uniform float uMudFeatherFrac;
          varying vec2 vMudLocal;
          `
        )
        .replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          {
            float rNorm = length(vMudLocal);
            if (rNorm > 0.001) {
              vec2 edgeUv = vMudLocal * 0.5 + 0.5;
              float n1 = texture2D(uMudEdgeMap, edgeUv).r;
              float n2 = texture2D(uMudEdgeMap, edgeUv * 2.7 + vec2(0.17, 0.31)).r;
              float edgeNoise = (n1 - 0.5) * 0.72 + (n2 - 0.5) * 0.38;
              float outerLimit = clamp(0.95 + edgeNoise * uMudFeatherFrac * 1.15, 0.65, 0.995);
              float featherW = uMudFeatherFrac * (0.78 + 0.45 * n2);
              float innerLimit = max(0.0, outerLimit - featherW);
              float edgeAlpha = 1.0 - smoothstep(innerLimit, outerLimit, rNorm);
              float breakup = smoothstep(0.28, 0.72, n2);
              edgeAlpha *= mix(1.0, 0.55 + 0.45 * breakup, smoothstep(innerLimit, outerLimit, rNorm));
              diffuseColor.a *= edgeAlpha;
            }
          }
          `
        )
        .replace(
          '#include <lights_fragment_end>',
          `
          #include <lights_fragment_end>
          {
            vec3 mudDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
            float mudLuma = max(dot(mudDiffuse, vec3(0.2126, 0.7152, 0.0722)), 0.002);
            float indSpecLuma = dot(reflectedLight.indirectSpecular, vec3(0.2126, 0.7152, 0.0722));
            float maxIndSpec = mudLuma * 0.24;
            if (indSpecLuma > maxIndSpec && indSpecLuma > 1e-6) {
              reflectedLight.indirectSpecular *= maxIndSpec / indSpecLuma;
            }
            reflectedLight.indirectSpecular *= vec3(0.86, 0.72, 0.62);
            float dirSpecLuma = dot(reflectedLight.directSpecular, vec3(0.2126, 0.7152, 0.0722));
            float maxDirSpec = mudLuma * 0.45;
            if (dirSpecLuma > maxDirSpec && dirSpecLuma > 1e-6) {
              reflectedLight.directSpecular *= maxDirSpec / dirSpecLuma;
            }
          }
          `
        );
    };
  }

  if (Array.isArray(disposables)) {
    disposables.push(tex, mat);
    if (roughTex) disposables.push(roughTex);
    if (edgeNoiseTex) disposables.push(edgeNoiseTex);
  }

  return mat;
}
