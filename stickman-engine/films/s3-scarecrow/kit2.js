// New stylized-3D (Style C-3D) builders for s3-scarecrow ("The Fourth Scarecrow • Part 1").
// Reuses shared shading, textures, and primitives from ../s3d-look/kit.js without modifying it.
import * as THREE from 'three';
import {
  clamp01, smooth, lerp, createRng, canvasTex,
  getKnitNormalMap, getCorduroyNormalMap, getCorduroyColorMap,
  getWoodTexture, makeKid,
} from '../s3d-look/kit.js';

const _cache = new Map();
function cached(key, fn) {
  if (!_cache.has(key)) _cache.set(key, fn());
  return _cache.get(key);
}

function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function bakeVertexAO(geo, aoFn) {
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const k = clamp01(aoFn(pos.getX(i), pos.getY(i), pos.getZ(i)));
    cols[i * 3] = k;
    cols[i * 3 + 1] = k;
    cols[i * 3 + 2] = k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geo;
}

function applyPoseToPart(part, rot, pos) {
  if (!part) return;
  if (rot) part.rotation.set(rot[0] ?? 0, rot[1] ?? 0, rot[2] ?? 0);
  if (pos) part.position.set(pos[0] ?? 0, pos[1] ?? 0, pos[2] ?? 0);
}

function getCorduroyColorMapFixed(baseHex, stripes = 44) {
  return cached(`cordCFixed_${baseHex}_${stripes}`, () => {
    const m = /^#?([0-9a-f]{6})$/i.exec(baseHex);
    const n = m ? parseInt(m[1], 16) : 0xc99a2e;
    const r0 = (n >> 16) & 255;
    const g0 = (n >> 8) & 255;
    const b0 = n & 255;
    return canvasTex(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const wale = 0.88 + 0.14 * (0.5 + 0.5 * Math.sin((x / w) * Math.PI * 2 * stripes));
          const dx = (x / w - 0.5) * 2;
          const dy = ((y / h) % 0.5 - 0.25) * 4;
          const dist = Math.hypot(dx, dy);
          const ring = 0.94 + 0.08 * Math.sin(dist * Math.PI * 10);
          const fuzz = 0.96 + 0.08 * hash2(x, y);
          const k = wale * ring * fuzz;
          const i = (y * w + x) * 4;
          img.data[i] = Math.min(255, Math.round(r0 * k));
          img.data[i + 1] = Math.min(255, Math.round(g0 * k));
          img.data[i + 2] = Math.min(255, Math.round(b0 * k));
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: true, repeat: [1.5, 2] });
  });
}

function applyFoliageTranslucency(mat, tintRgb = [0.16, 0.12, 0.06], rimRgb = [0.24, 0.17, 0.07]) {
  if (!mat || mat.userData._foliageTranslucency) return mat;
  mat.userData._foliageTranslucency = true;
  const prevCompile = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey;
  mat.customProgramCacheKey = function () {
    return (prevKey ? prevKey.call(this) : '') + `|foliageBounce_${tintRgb.join('_')}_${rimRgb.join('_')}`;
  };
  mat.onBeforeCompile = function (shader, renderer) {
    if (prevCompile) prevCompile.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
      float leafGrazing = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.0);
      reflectedLight.indirectDiffuse += diffuseColor.rgb * (vec3(${tintRgb[0].toFixed(3)}, ${tintRgb[1].toFixed(3)}, ${tintRgb[2].toFixed(3)}) + leafGrazing * vec3(${rimRgb[0].toFixed(3)}, ${rimRgb[1].toFixed(3)}, ${rimRgb[2].toFixed(3)}));`
    );
  };
  return mat;
}

// ---------- Shared Procedural Textures ----------
function getClapboardNormalMap(planks = 12, repeat = [3, 3]) {
  return cached(`clapN2_${planks}_${repeat.join('x')}`, () =>
    canvasTex(128, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const v = ((y / h) * planks) % 1;
        const ny = v > 0.88 ? -0.9 : 0.24;
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          img.data[i] = 128;
          img.data[i + 1] = Math.round(128 + 127 * ny);
          img.data[i + 2] = 236;
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat })
  );
}

function getClapboardColorMap(baseHex, planks = 12, repeat = [3, 3]) {
  return cached(`clapC2_${baseHex}_${planks}_${repeat.join('x')}`, () =>
    canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      const ph = h / planks;
      for (let i = 0; i < planks; i++) {
        const y = i * ph;
        const grad = g.createLinearGradient(0, y, 0, y + ph);
        grad.addColorStop(0, 'rgba(0,0,0,0.14)');
        grad.addColorStop(0.16, 'rgba(255,255,255,0.06)');
        grad.addColorStop(0.88, 'rgba(0,0,0,0.04)');
        grad.addColorStop(1, 'rgba(0,0,0,0.26)');
        g.fillStyle = grad;
        g.fillRect(0, y, w, ph);
      }
    }, { srgb: true, repeat })
  );
}

function getWeatheredBarnTex(baseHex = '#8e2f25') {
  return cached(`barnWood_${baseHex}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(1842);
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      const planks = 10;
      const pw = w / planks;
      for (let i = 0; i < planks; i++) {
        const x = i * pw;
        const shade = (rng() - 0.5) * 22;
        g.fillStyle = shade > 0 ? `rgba(255,225,200,${shade / 255})` : `rgba(20,8,6,${-shade / 255})`;
        g.fillRect(x, 0, pw, h);
        g.fillStyle = 'rgba(28,10,8,0.42)';
        g.fillRect(x, 0, 2.2, h);
        for (let s = 0; s < 14; s++) {
          g.fillStyle = rng() > 0.45 ? 'rgba(30,12,8,0.16)' : 'rgba(210,165,145,0.10)';
          g.fillRect(x + 3 + rng() * (pw - 6), rng() * h, 1.5, 18 + rng() * 55);
        }
      }
      // Subtle lower weathering / dust
      const baseWear = g.createLinearGradient(0, h * 0.72, 0, h);
      baseWear.addColorStop(0, 'rgba(42,26,18,0)');
      baseWear.addColorStop(1, 'rgba(42,26,18,0.28)');
      g.fillStyle = baseWear;
      g.fillRect(0, h * 0.72, w, h * 0.28);
    }, { srgb: true, repeat: [3, 2] })
  );
}

function getBarnNormalMap() {
  return cached('barnPlankN', () =>
    canvasTex(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      const planks = 10;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const u = ((x / w) * planks) % 1;
          const nx = u < 0.06 ? 0.78 : u > 0.94 ? -0.78 : (hash2(x, y * 0.25) - 0.5) * 0.14;
          const ny = (hash2(x * 0.5, y) - 0.5) * 0.08;
          const i = (y * w + x) * 4;
          img.data[i] = Math.round(128 + 127 * nx);
          img.data[i + 1] = Math.round(128 + 127 * ny);
          img.data[i + 2] = 236;
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat: [3, 2] })
  );
}

function getShingleTex(baseHex = '#3c3634') {
  return cached(`shingle_${baseHex}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(932);
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      const rows = 14;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        const cols = 8;
        const cw = w / cols;
        const off = (r % 2) * cw * 0.5;
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + off;
          const v = Math.floor((rng() - 0.5) * 18);
          g.fillStyle = v > 0 ? `rgba(255,245,235,${v / 255})` : `rgba(12,10,10,${-v / 255})`;
          g.fillRect(x, y, cw - 1.5, rh - 1.5);
          g.fillStyle = 'rgba(15,12,12,0.34)';
          g.fillRect(x, y + rh - 2, cw, 2);
        }
      }
    }, { srgb: true, repeat: [3, 2] })
  );
}

function getBurlapTex(baseHex = '#b29466', darkHex = '#7c623d') {
  return cached(`burlap_${baseHex}_${darkHex}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(321);
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      const step = 6;
      for (let y = 0; y < h; y += step) {
        g.fillStyle = (y / step) % 2 === 0 ? 'rgba(48,36,20,0.22)' : 'rgba(225,205,165,0.12)';
        g.fillRect(0, y, w, 2.4);
      }
      for (let x = 0; x < w; x += step) {
        g.fillStyle = (x / step) % 2 === 0 ? 'rgba(48,36,20,0.22)' : 'rgba(225,205,165,0.12)';
        g.fillRect(x, 0, 2.4, h);
      }
      for (let i = 0; i < 650; i++) {
        g.fillStyle = rng() > 0.5 ? darkHex : 'rgba(225,206,166,0.28)';
        g.globalAlpha = 0.16;
        g.fillRect(rng() * w, rng() * h, 2 + rng() * 5, 1.5);
      }
      g.globalAlpha = 1;
    }, { srgb: true, repeat: [2, 2] })
  );
}

function getBurlapNormalMap() {
  return cached('burlapN', () =>
    canvasTex(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const py = (y % 6) / 6;
        for (let x = 0; x < w; x++) {
          const px = (x % 6) / 6;
          const nx = Math.sin(px * Math.PI * 2) * 0.55;
          const ny = Math.sin(py * Math.PI * 2) * 0.55;
          const i = (y * w + x) * 4;
          img.data[i] = Math.round(128 + 127 * nx);
          img.data[i + 1] = Math.round(128 + 127 * ny);
          img.data[i + 2] = 232;
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat: [2, 2] })
  );
}

// ---------- 1. makeCornfield(opts) ----------
function getCornGroundTex() {
  return cached('cornSoilGround_v2', () =>
    canvasTex(512, 512, (g, w, h) => {
      const rng = createRng(701);
      g.fillStyle = '#6b5534';
      g.fillRect(0, 0, w, h);
      // Row furrow shading along X (corresponds to rows running parallel to Z or X)
      for (let x = 0; x < w; x += 32) {
        const gr = g.createLinearGradient(x, 0, x + 32, 0);
        gr.addColorStop(0.0, 'rgba(42,32,18,0.28)');
        gr.addColorStop(0.5, 'rgba(156,122,68,0.20)');
        gr.addColorStop(1.0, 'rgba(42,32,18,0.28)');
        g.fillStyle = gr;
        g.fillRect(x, 0, 32, h);
      }
      // Fallen dry golden-tan corn leaves & chaff on soil
      const strawCols = ['#a07c3e', '#b8944f', '#8a6b35', '#d4b16a'];
      for (let i = 0; i < 650; i++) {
        g.save();
        g.translate(rng() * w, rng() * h);
        g.rotate(rng() * Math.PI);
        g.fillStyle = strawCols[i % strawCols.length];
        g.globalAlpha = 0.52;
        g.fillRect(-7, -1.3, 14 + rng() * 10, 2.5);
        g.restore();
      }
      g.globalAlpha = 1;
    }, { srgb: true, repeat: [18, 28] })
  );
}

function getCornLeafTex() {
  return cached('cornLeafTex_v3', () =>
    canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      // Long tapering curved dry golden-tan corn leaf blade (#a07c3e shade -> #d4b16a sunlit)
      const gr = g.createLinearGradient(w * 0.12, h * 0.92, w * 0.94, h * 0.25);
      gr.addColorStop(0.0, '#a07c3e');
      gr.addColorStop(0.35, '#be9954');
      gr.addColorStop(0.75, '#d4b16a');
      gr.addColorStop(1.0, '#dfc07c');

      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(w * 0.04, h * 0.95);
      g.bezierCurveTo(w * 0.22, h * 0.34, w * 0.62, h * 0.14, w * 0.96, h * 0.42);
      g.bezierCurveTo(w * 0.64, h * 0.32, w * 0.30, h * 0.56, w * 0.08, h * 0.98);
      g.closePath();
      g.fill();

      // Secondary lower drooping companion blade on same card for full volume
      g.fillStyle = '#b48f4c';
      g.beginPath();
      g.moveTo(w * 0.04, h * 0.96);
      g.bezierCurveTo(w * 0.24, h * 0.58, w * 0.58, h * 0.54, w * 0.88, h * 0.78);
      g.bezierCurveTo(w * 0.56, h * 0.68, w * 0.28, h * 0.74, w * 0.07, h * 0.99);
      g.closePath();
      g.fill();

      // Central midrib & sunlit edge highlight
      g.strokeStyle = 'rgba(244, 222, 166, 0.70)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(w * 0.06, h * 0.95);
      g.bezierCurveTo(w * 0.26, h * 0.46, w * 0.60, h * 0.26, w * 0.92, h * 0.41);
      g.stroke();
    }, { srgb: true })
  );
}

function getCornTasselTex() {
  return cached('cornTasselTex_v3', () =>
    canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const rng = createRng(993);
      g.strokeStyle = '#b89450';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(w * 0.50, h * 0.98);
      g.lineTo(w * 0.50, h * 0.14);
      g.stroke();

      const branches = [
        [0.82, -0.34, 0.36], [0.76, 0.36, 0.38],
        [0.64, -0.30, 0.32], [0.58, 0.32, 0.34],
        [0.46, -0.22, 0.26], [0.42, 0.24, 0.26],
        [0.30, 0.02, 0.22],
      ];
      for (const [sy, dx, len] of branches) {
        const y0 = h * sy;
        const x1 = w * (0.50 + dx);
        const y1 = y0 - h * len * 0.72;
        g.strokeStyle = '#d4b16a';
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(w * 0.50, y0);
        g.quadraticCurveTo(w * (0.50 + dx * 0.45), y0 - h * len * 0.55, x1, y1 + 14);
        g.stroke();

        for (let k = 0; k < 14; k++) {
          const f = (k + 1) / 14;
          const bx = lerp(w * 0.50, x1, f);
          const by = lerp(y0, y1, f) - Math.sin(f * Math.PI) * 14;
          g.fillStyle = rng() > 0.4 ? '#dfc07c' : '#c09b56';
          g.beginPath();
          g.ellipse(bx + (rng() - 0.5) * 8, by + (rng() - 0.5) * 6, 4.5, 2.2, dx * 1.1, 0, Math.PI * 2);
          g.fill();
        }
      }
    }, { srgb: true })
  );
}

function getCornFarSilTex() {
  return cached('cornFarSilTex_v2', () =>
    canvasTex(256, 512, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      // Full-height distant stalk + drooping leaf cluster + tassel silhouette in dry golden tan
      const gr = g.createLinearGradient(0, h, 0, 0);
      gr.addColorStop(0.0, '#7e602f');
      gr.addColorStop(0.28, '#a07c3e');
      gr.addColorStop(0.68, '#c8a35a');
      gr.addColorStop(1.0, '#d4b16a');
      g.fillStyle = gr;

      // Central stalk
      g.fillRect(w * 0.46, h * 0.14, w * 0.08, h * 0.86);

      // 6 drooping left/right leaves
      for (let i = 0; i < 6; i++) {
        const s = i % 2 === 0 ? -1 : 1;
        const y = h * (0.28 + i * 0.10);
        g.beginPath();
        g.moveTo(w * 0.50, y);
        g.bezierCurveTo(
          w * (0.50 + s * 0.24), y - 26,
          w * (0.50 + s * 0.42), y - 10,
          w * (0.50 + s * 0.46), y + 48
        );
        g.bezierCurveTo(
          w * (0.50 + s * 0.34), y + 10,
          w * (0.50 + s * 0.20), y + 8,
          w * 0.50, y + 16
        );
        g.closePath();
        g.fill();
      }
      // Top tassel fan
      for (let b = -2; b <= 2; b++) {
        g.beginPath();
        g.moveTo(w * 0.50, h * 0.18);
        g.quadraticCurveTo(w * (0.50 + b * 0.09), h * 0.07, w * (0.50 + b * 0.14), h * (0.04 + Math.abs(b) * 0.02));
        g.lineTo(w * (0.50 + b * 0.10), h * (0.07 + Math.abs(b) * 0.02));
        g.closePath();
        g.fill();
      }
    }, { srgb: true })
  );
}

function mergeBufferGeos(geos) {
  let vertCount = 0;
  let idxCount = 0;
  for (const g of geos) {
    vertCount += g.attributes.position.count;
    idxCount += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(vertCount * 3);
  const norm = new Float32Array(vertCount * 3);
  const uv = new Float32Array(vertCount * 2);
  const col = new Float32Array(vertCount * 3);
  const idx = vertCount < 65535 ? new Uint16Array(idxCount) : new Uint32Array(idxCount);

  let vOff = 0;
  let iOff = 0;
  for (const g of geos) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const u = g.attributes.uv;
    const c = g.attributes.color;
    pos.set(p.array, vOff * 3);
    norm.set(n.array, vOff * 3);
    uv.set(u.array, vOff * 2);
    if (c) col.set(c.array, vOff * 3);
    else col.fill(1, vOff * 3, (vOff + p.count) * 3);

    if (g.index) {
      const gi = g.index.array;
      for (let k = 0; k < gi.length; k++) idx[iOff + k] = gi[k] + vOff;
      iOff += gi.length;
    } else {
      for (let k = 0; k < p.count; k++) idx[iOff + k] = vOff + k;
      iOff += p.count;
    }
    vOff += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

function makeDroopingLeafCardGeo(len, width, yAttach, angleY, droopAmt) {
  const g = new THREE.PlaneGeometry(len, width, 3, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i) + len * 0.5;
    const ly = pos.getY(i);
    const f = clamp01(lx / len);
    const archY = Math.sin(f * Math.PI * 0.72) * droopAmt * 0.35 - f * f * droopAmt;
    pos.setXYZ(i, lx, ly + archY, f * (Math.abs(ly) * 0.25));
  }
  g.translate(0, width * 0.42, 0);
  g.rotateY(angleY);
  g.translate(0, yAttach, 0);
  g.computeVertexNormals();
  const baseFactor = lerp(0.76, 1.0, clamp01(yAttach / 1.25));
  bakeVertexAO(g, (_x, y) => clamp01(baseFactor * lerp(0.92, 1.06, clamp01(y / 1.65))));
  return g;
}

function buildNearCornGeos() {
  const stalkH = 1.60;
  const stalkGeo = new THREE.CylinderGeometry(0.011, 0.024, stalkH, 5, 4);
  stalkGeo.translate(0, stalkH * 0.5, 0);
  bakeVertexAO(stalkGeo, (_x, y) => lerp(0.46, 1.02, smooth(clamp01(y / (stalkH * 0.42)))));

  const leafGeos = [];
  const leafSpecs = [
    [0.52, 0.34, 0.48, 0.3, 0.20],
    [0.56, 0.36, 0.68, 2.5, 0.22],
    [0.54, 0.36, 0.88, 4.3, 0.20],
    [0.52, 0.34, 1.08, 1.2, 0.18],
    [0.46, 0.32, 1.26, 3.6, 0.15],
    [0.40, 0.28, 1.42, 5.4, 0.12],
  ];
  for (const spec of leafSpecs) leafGeos.push(makeDroopingLeafCardGeo(...spec));

  const tasselGeos = [];
  for (const ry of [0.25, Math.PI * 0.5 + 0.25]) {
    const tg = new THREE.PlaneGeometry(0.34, 0.40);
    tg.translate(0, 1.68, 0);
    tg.rotateY(ry);
    bakeVertexAO(tg, () => 1.06);
    tasselGeos.push(tg);
  }
  return {
    stalkGeo,
    leafGeo: mergeBufferGeos(leafGeos),
    tasselGeo: mergeBufferGeos(tasselGeos),
  };
}

function buildMidCornGeos() {
  const stalkH = 1.60;
  const stalkGeo = new THREE.CylinderGeometry(0.011, 0.024, stalkH, 4, 2);
  stalkGeo.translate(0, stalkH * 0.5, 0);
  bakeVertexAO(stalkGeo, (_x, y) => lerp(0.48, 1.02, smooth(clamp01(y / (stalkH * 0.42)))));

  const leafGeos = [
    makeDroopingLeafCardGeo(0.54, 0.36, 0.58, 0.4, 0.20),
    makeDroopingLeafCardGeo(0.54, 0.36, 0.86, 2.6, 0.18),
    makeDroopingLeafCardGeo(0.48, 0.34, 1.14, 4.4, 0.16),
    makeDroopingLeafCardGeo(0.40, 0.30, 1.38, 1.5, 0.13),
  ];
  const tasselGeos = [];
  for (const ry of [0.3, Math.PI * 0.5 + 0.3]) {
    const tg = new THREE.PlaneGeometry(0.34, 0.40);
    tg.translate(0, 1.68, 0);
    tg.rotateY(ry);
    bakeVertexAO(tg, () => 1.06);
    tasselGeos.push(tg);
  }
  return {
    stalkGeo,
    leafGeo: mergeBufferGeos(leafGeos),
    tasselGeo: mergeBufferGeos(tasselGeos),
  };
}

function buildFarCornGeo() {
  const cards = [];
  for (const ry of [0.0, Math.PI * 0.5]) {
    const p = new THREE.PlaneGeometry(0.96, 1.84, 1, 2);
    p.translate(0, 0.92, 0);
    p.rotateY(ry);
    bakeVertexAO(p, (_x, y) => lerp(0.50, 1.06, smooth(clamp01(y / 0.85))));
    cards.push(p);
  }
  return mergeBufferGeos(cards);
}

function getCornSharedAssets() {
  return cached('cornSharedAssets_v1', () => {
    const stalkMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.88,
      vertexColors: true,
    });
    const leafMat = applyFoliageTranslucency(new THREE.MeshStandardMaterial({
      map: getCornLeafTex(),
      alphaTest: 0.44,
      side: THREE.DoubleSide,
      roughness: 0.86,
      vertexColors: true,
    }), [0.18, 0.14, 0.07], [0.28, 0.21, 0.09]);
    const tasselMat = applyFoliageTranslucency(new THREE.MeshStandardMaterial({
      map: getCornTasselTex(),
      alphaTest: 0.40,
      side: THREE.DoubleSide,
      roughness: 0.86,
      vertexColors: true,
    }), [0.20, 0.15, 0.075], [0.28, 0.21, 0.09]);
    const farMat = applyFoliageTranslucency(new THREE.MeshStandardMaterial({
      map: getCornFarSilTex(),
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.88,
      vertexColors: true,
    }), [0.18, 0.14, 0.07], [0.24, 0.18, 0.08]);
    return {
      stalkMat, leafMat, tasselMat, farMat,
      nearGeos: buildNearCornGeos(),
      midGeos: buildMidCornGeos(),
      farGeo: buildFarCornGeo(),
    };
  });
}

function distToSegment2D(px, pz, x0, z0, x1, z1) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len2 = dx * dx + dz * dz || 1;
  const proj = clamp01(((px - x0) * dx + (pz - z0) * dz) / len2);
  const cx = x0 + dx * proj;
  const cz = z0 + dz * proj;
  const side = (px - cx) * (-dz) + (pz - cz) * dx;
  return { dist: Math.hypot(px - cx, pz - cz), side: side >= 0 ? 1 : -1, proj };
}

/**
 * Large golden cornfield with dry tan-gold stalks (#d4b16a sunlit to #a07c3e shade, darker base),
 * arching leaf cards, feathery tassels, agricultural rows with randomness, and 3-tier LOD.
 * Supports clearings: [{ x, z, r, mode: 'remove'|'short', scale }] and corridor in local coordinates.
 */
export function makeCornfield(opts = {}) {
  const width = opts.width ?? 64;
  const length = opts.length ?? 82; // stretches along -Z from z=0 to z=-length
  const rowStep = opts.rowStep ?? 0.92;
  const stalkStep = opts.stalkStep ?? 0.60;
  const clearings = opts.clearings ?? [];
  const corridor = opts.corridor ?? null;
  const nearDist = opts.nearDist ?? 26;
  const midDist = opts.midDist ?? 58;
  const lodOrigin = opts.lodOrigin ?? new THREE.Vector3(0, 0, 2);
  const seed = opts.seed ?? 4040;

  const root = new THREE.Group();
  root.name = 'cornfield';
  const rng = createRng(seed);

  // Soil & golden straw litter ground plane underneath the rows
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 4, length + 4),
    new THREE.MeshStandardMaterial({ map: getCornGroundTex(), roughness: 0.96 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0.004, -length * 0.5);
  ground.receiveShadow = true;
  root.add(ground);

  const { stalkMat, leafMat, tasselMat, farMat, nearGeos, midGeos, farGeo } = getCornSharedAssets();

  const nearList = [];
  const midList = [];
  const farList = [];

  const dummy = new THREE.Object3D();
  const baseToneA = new THREE.Color('#d4b16a');
  const baseToneB = new THREE.Color('#a07c3e');
  const baseToneC = new THREE.Color('#c6a056');
  const cardTintA = new THREE.Color('#ffffff');
  const cardTintB = new THREE.Color('#e2cba0');

  const cols = Math.floor(width / rowStep);
  const rows = Math.floor(length / stalkStep);

  for (let c = 0; c < cols; c++) {
    const rowX = -width * 0.5 + (c + 0.5) * rowStep;
    const rowPhase = rng() * Math.PI * 2;
    for (let r = 0; r < rows; r++) {
      const baseZ = -(r + 0.5) * stalkStep;
      const x = rowX + Math.sin(baseZ * 0.14 + rowPhase) * 0.16 + (rng() - 0.5) * 0.24;
      const z = baseZ + (rng() - 0.5) * 0.22;

      let hMult = 0.86 + rng() * 0.28;
      let skip = false;
      if (corridor) {
        const seg = distToSegment2D(x, z, corridor.x0, corridor.z0, corridor.x1, corridor.z1);
        if (seg.dist < corridor.halfW) skip = true;
      }
      if (!skip) {
        for (const cl of clearings) {
          const d = Math.hypot(x - cl.x, z - cl.z);
          if (d < cl.r) {
            if (cl.mode === 'short') {
              const blend = smooth(clamp01(d / cl.r));
              hMult *= lerp(cl.scale ?? 0.62, 1.0, blend);
            } else {
              skip = true;
              break;
            }
          }
        }
      }
      if (skip) continue;

      const dist = Math.hypot(x - lodOrigin.x, z - lodOrigin.z);
      // Slight density thinning at far distances so thousands of stalks cover huge acreage smoothly
      if (dist > midDist && rng() < 0.22) continue;

      // Slight organic taper near the far edge (-Z)
      const edgeTaper = z < -length + 3.0 ? lerp(0.78, 1.0, clamp01((z - (-length)) / 3.0)) : 1.0;

      dummy.position.set(x, 0, z);
      dummy.rotation.set(
        (rng() - 0.5) * 0.10,
        rng() * Math.PI * 2,
        (rng() - 0.5) * 0.10
      );
      const xzSc = 0.88 + rng() * 0.28;
      dummy.scale.set(xzSc, hMult * edgeTaper, xzSc);
      dummy.updateMatrix();

      const mixAmt = 0.30 + rng() * 0.70;
      const stalkCol = new THREE.Color().copy(baseToneB).lerp(
        rng() > 0.40 ? baseToneA : baseToneC,
        mixAmt
      );
      stalkCol.multiplyScalar(0.96 + rng() * 0.12);

      const cardCol = new THREE.Color().copy(cardTintB).lerp(cardTintA, mixAmt);

      const entry = { mat: dummy.matrix.clone(), stalkCol, cardCol };
      if (dist < nearDist) nearList.push(entry);
      else if (dist < midDist) midList.push(entry);
      else farList.push(entry);
    }
  }

  function addInstanced(geo, mat, entries, castShadow, useStalkCol = false) {
    if (!entries.length) return;
    const inst = new THREE.InstancedMesh(geo, mat, entries.length);
    for (let i = 0; i < entries.length; i++) {
      inst.setMatrixAt(i, entries[i].mat);
      inst.setColorAt(i, useStalkCol ? entries[i].stalkCol : entries[i].cardCol);
    }
    inst.castShadow = castShadow;
    inst.receiveShadow = true;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    root.add(inst);
  }

  addInstanced(nearGeos.stalkGeo, stalkMat, nearList, true, true);
  addInstanced(nearGeos.leafGeo, leafMat, nearList, true, false);
  addInstanced(nearGeos.tasselGeo, tasselMat, nearList, true, false);

  addInstanced(midGeos.stalkGeo, stalkMat, midList, true, true);
  addInstanced(midGeos.leafGeo, leafMat, midList, false, false);
  addInstanced(midGeos.tasselGeo, tasselMat, midList, false, false);

  addInstanced(farGeo, farMat, farList, false, false);

  return root;
}

/**
 * Swappable corn corridor strip (normal upright stalks vs parted, swaying path for Shot 14),
 * sharing geometry and materials with makeCornfield().
 */
export function makeCornCorridor(opts = {}) {
  const x0 = opts.x0 ?? 1.85;
  const z0 = opts.z0 ?? -13.8;
  const x1 = opts.x1 ?? 3.05;
  const z1 = opts.z1 ?? -37.0;
  const halfW = opts.halfW ?? 1.15;
  const seed = opts.seed ?? 9414;
  const rng = createRng(seed);

  const root = new THREE.Group();
  root.name = 'cornCorridor';
  const normalGroup = new THREE.Group();
  const partedGroup = new THREE.Group();
  partedGroup.visible = false;
  root.add(normalGroup, partedGroup);

  const { stalkMat, leafMat, tasselMat, nearGeos } = getCornSharedAssets();
  const partedStalkMat = new THREE.MeshStandardMaterial({
    color: '#c49d52',
    roughness: 0.88,
    vertexColors: true,
  });

  const dummy = new THREE.Object3D();
  const baseToneA = new THREE.Color('#d4b16a');
  const baseToneB = new THREE.Color('#a07c3e');
  const baseToneC = new THREE.Color('#c6a056');
  const cardTintA = new THREE.Color('#ffffff');
  const cardTintB = new THREE.Color('#e2cba0');
  const normalEntries = [];
  const rowStep = 0.88;
  const stalkStep = 0.62;
  const segLen = Math.hypot(x1 - x0, z1 - z0);
  const stepsZ = Math.floor(segLen / stalkStep);

  for (let iz = 0; iz <= stepsZ; iz++) {
    const f = iz / Math.max(1, stepsZ);
    const cx = lerp(x0, x1, f);
    const cz = lerp(z0, z1, f);
    const cols = Math.floor((halfW * 2) / rowStep);
    for (let ic = 0; ic <= cols; ic++) {
      const ox = -halfW + 0.24 + ic * rowStep + (rng() - 0.5) * 0.22;
      const oz = (rng() - 0.5) * 0.24;
      dummy.position.set(cx + ox, 0, cz + oz);
      dummy.rotation.set((rng() - 0.5) * 0.10, rng() * Math.PI * 2, (rng() - 0.5) * 0.10);
      const xz = 0.88 + rng() * 0.26;
      dummy.scale.set(xz, 0.86 + rng() * 0.28, xz);
      dummy.updateMatrix();
      const mixAmt = 0.30 + rng() * 0.70;
      const stalkCol = new THREE.Color().copy(baseToneB).lerp(rng() > 0.40 ? baseToneA : baseToneC, mixAmt);
      stalkCol.multiplyScalar(0.96 + rng() * 0.12);
      const cardCol = new THREE.Color().copy(cardTintB).lerp(cardTintA, mixAmt);
      normalEntries.push({ mat: dummy.matrix.clone(), stalkCol, cardCol });
    }
  }

  for (const [geo, mat, useStalkCol] of [
    [nearGeos.stalkGeo, stalkMat, true],
    [nearGeos.leafGeo, leafMat, false],
    [nearGeos.tasselGeo, tasselMat, false],
  ]) {
    const inst = new THREE.InstancedMesh(geo, mat, normalEntries.length);
    for (let i = 0; i < normalEntries.length; i++) {
      inst.setMatrixAt(i, normalEntries[i].mat);
      inst.setColorAt(i, useStalkCol ? normalEntries[i].stalkCol : normalEntries[i].cardCol);
    }
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    normalGroup.add(inst);
  }

  const swayItems = [];
  const dirX = (x1 - x0) / (segLen || 1);
  const dirZ = (z1 - z0) / (segLen || 1);
  const perpX = -dirZ;
  const perpZ = dirX;

  for (let iz = 0; iz <= stepsZ; iz++) {
    const f = iz / Math.max(1, stepsZ);
    const cx = lerp(x0, x1, f);
    const cz = lerp(z0, z1, f);

    for (const s of [-1, 1]) {
      const distOut = halfW * (0.58 + rng() * 0.44);
      const px = cx + perpX * s * distOut + (rng() - 0.5) * 0.16;
      const pz = cz + perpZ * s * distOut + (rng() - 0.5) * 0.20;

      const g = new THREE.Group();
      g.position.set(px, 0, pz);
      const sc = 0.92 + rng() * 0.24;
      g.scale.set(sc, 0.90 + rng() * 0.24, sc);

      const stalkMesh = new THREE.Mesh(nearGeos.stalkGeo, partedStalkMat);
      const leafMesh = new THREE.Mesh(nearGeos.leafGeo, leafMat);
      const tasselMesh = new THREE.Mesh(nearGeos.tasselGeo, tasselMat);
      stalkMesh.castShadow = true;
      leafMesh.castShadow = true;
      leafMesh.rotation.y = rng() * Math.PI * 2;
      tasselMesh.rotation.y = leafMesh.rotation.y;
      g.add(stalkMesh, leafMesh, tasselMesh);

      const baseRotZ = -s * (0.34 + rng() * 0.20);
      const baseRotX = (rng() - 0.5) * 0.12;
      g.rotation.set(baseRotX, 0, baseRotZ);
      partedGroup.add(g);
      swayItems.push({
        group: g,
        baseRotZ,
        baseRotX,
        phase: iz * 0.55 + (s > 0 ? 1.4 : 0.0) + rng() * 0.8,
        amp: 0.065 + rng() * 0.045,
      });
    }

    if (iz % 2 === 0) {
      const trample = new THREE.Group();
      trample.position.set(cx + (rng() - 0.5) * 0.35, 0, cz + (rng() - 0.5) * 0.25);
      trample.scale.set(0.85, 0.52 + rng() * 0.18, 0.85);
      const ts = new THREE.Mesh(nearGeos.stalkGeo, partedStalkMat);
      const tl = new THREE.Mesh(nearGeos.leafGeo, leafMat);
      trample.add(ts, tl);
      const tz = (rng() > 0.5 ? 1 : -1) * (0.85 + rng() * 0.25);
      trample.rotation.set(0.35, rng() * 0.6, tz);
      partedGroup.add(trample);
      swayItems.push({
        group: trample,
        baseRotZ: tz,
        baseRotX: 0.35,
        phase: iz * 0.8,
        amp: 0.025,
      });
    }
  }

  function setSway(t, parted = true) {
    normalGroup.visible = !parted;
    partedGroup.visible = parted;
    if (!parted) return;
    for (const item of swayItems) {
      const w = Math.sin(t * 4.4 + item.phase) + 0.35 * Math.sin(t * 7.8 + item.phase * 1.6);
      item.group.rotation.z = item.baseRotZ + w * item.amp;
      item.group.rotation.x = item.baseRotX + Math.cos(t * 3.6 + item.phase) * item.amp * 0.35;
    }
  }

  return { root, normalGroup, partedGroup, setSway };
}

// ---------- 2a. makeBarn(opts) ----------
/** Weathered red gambrel-roof barn (#8e2f25) with white trim and big X-braced doors. */
export function makeBarn(opts = {}) {
  const root = new THREE.Group();
  root.name = 'barn';

  const w = opts.width ?? 8.0;
  const d = opts.depth ?? 10.2;
  const wallH = opts.wallH ?? 4.3;

  const redMat = new THREE.MeshStandardMaterial({
    map: getWeatheredBarnTex('#8e2f25'),
    normalMap: getBarnNormalMap(),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.88,
    vertexColors: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#e4dfd4', roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ map: getShingleTex('#3b3634'), roughness: 0.90 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#2a2828', roughness: 0.65, metalness: 0.35 });

  // Main barn rectangular lower body with ground/eave AO
  const bodyGeo = new THREE.BoxGeometry(w, wallH, d, 4, 4, 4);
  bakeVertexAO(bodyGeo, (_x, y) => {
    const f = clamp01((y + wallH * 0.5) / wallH);
    const groundAo = lerp(0.68, 1.0, smooth(clamp01(f / 0.16)));
    const eaveAo = lerp(1.0, 0.78, smooth(clamp01((f - 0.84) / 0.16)));
    return groundAo * eaveAo;
  });
  const body = new THREE.Mesh(bodyGeo, redMat);
  body.position.y = wallH * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  // Gambrel roof + upper gable walls
  const hw = w * 0.5;
  const hd = d * 0.5;
  const eaveOut = 0.34;
  const midX = hw * 0.58;
  const midY = wallH + 2.15;
  const peakY = wallH + 3.45;

  // Gable end fill triangles/pentagons (red weathered wood)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-hw, wallH);
  gableShape.lineTo(-midX, midY);
  gableShape.lineTo(0, peakY);
  gableShape.lineTo(midX, midY);
  gableShape.lineTo(hw, wallH);
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: d, bevelEnabled: false });
  gableGeo.translate(0, 0, -hd);
  bakeVertexAO(gableGeo, () => 0.94);
  const gable = new THREE.Mesh(gableGeo, redMat);
  gable.castShadow = true;
  gable.receiveShadow = true;
  root.add(gable);

  // Sloped gambrel roof panels
  const roofPts = [
    [-hw - eaveOut, wallH - 0.18],
    [-midX, midY + 0.08],
    [0, peakY + 0.08],
    [midX, midY + 0.08],
    [hw + eaveOut, wallH - 0.18],
  ];
  for (let i = 0; i < roofPts.length - 1; i++) {
    const [x0, y0] = roofPts[i];
    const [x1, y1] = roofPts[i + 1];
    const segLen = Math.hypot(x1 - x0, y1 - y0);
    const ang = Math.atan2(y1 - y0, x1 - x0);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.06, 0.14, d + eaveOut * 2), roofMat);
    panel.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.04, 0);
    panel.rotation.z = ang;
    panel.castShadow = true;
    panel.receiveShadow = true;
    root.add(panel);
  }

  // White corner trim posts & horizontal eave fascia
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.18, wallH, 0.18), trimMat);
      corner.position.set(sx * (hw - 0.04), wallH * 0.5, sz * (hd - 0.04));
      corner.castShadow = true;
      root.add(corner);
    }
    const sideFascia = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, d + 0.16), trimMat);
    sideFascia.position.set(sx * (hw + 0.02), wallH - 0.06, 0);
    root.add(sideFascia);
  }

  // White gable bargeboard trim on front & back
  for (const sz of [-1, 1]) {
    for (let i = 0; i < roofPts.length - 1; i++) {
      const [x0, y0] = roofPts[i];
      const [x1, y1] = roofPts[i + 1];
      const segLen = Math.hypot(x1 - x0, y1 - y0);
      const ang = Math.atan2(y1 - y0, x1 - x0);
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.08, 0.16, 0.12), trimMat);
      fascia.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, sz * (hd + eaveOut - 0.05));
      fascia.rotation.z = ang;
      root.add(fascia);
    }
  }

  // Big sliding/hinged double barn doors on +Z front face with white cross-buck X trim
  const doorW = 3.2;
  const doorH = 3.35;
  const doorZ = hd + 0.05;
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.42, 0.20, 0.14), trimMat);
  doorHeader.position.set(0, doorH + 0.10, doorZ);
  root.add(doorHeader);
  for (const sx of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, doorH, 0.12), trimMat);
    jamb.position.set(sx * (doorW * 0.5 + 0.09), doorH * 0.5, doorZ);
    root.add(jamb);
  }

  for (const sx of [-1, 1]) {
    const leafW = doorW * 0.49;
    const leafX = sx * (leafW * 0.5 + 0.02);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, doorH, 0.08), redMat);
    leaf.position.set(leafX, doorH * 0.5, doorZ + 0.02);
    leaf.castShadow = true;
    root.add(leaf);

    // Outer white frame & center rail
    for (const fy of [0.09, doorH * 0.52, doorH - 0.09]) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.13, 0.10), trimMat);
      hBar.position.set(leafX, fy, doorZ + 0.035);
      root.add(hBar);
    }
    for (const ex of [-leafW * 0.46, leafW * 0.46]) {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, doorH, 0.10), trimMat);
      vBar.position.set(leafX + ex, doorH * 0.5, doorZ + 0.035);
      root.add(vBar);
    }
    // Diagonal X-brace on upper & lower door panels
    const diagLen = Math.hypot(leafW * 0.84, doorH * 0.44);
    const diagAng = Math.atan2(doorH * 0.44, leafW * 0.84);
    for (const [py, rotSign] of [[doorH * 0.27, 1], [doorH * 0.27, -1], [doorH * 0.75, 1], [doorH * 0.75, -1]]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(diagLen, 0.09, 0.09), trimMat);
      brace.position.set(leafX, py, doorZ + 0.032);
      brace.rotation.z = rotSign * diagAng;
      root.add(brace);
    }
  }

  // Iron latch bar + upper hayloft door with white trim
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 0.12), darkMetalMat);
  latch.position.set(0, 1.45, doorZ + 0.06);
  root.add(latch);

  const loftW = 1.45;
  const loftH = 1.50;
  const loftY = wallH + 1.15;
  const loftTrim = new THREE.Mesh(new THREE.BoxGeometry(loftW + 0.22, loftH + 0.22, 0.10), trimMat);
  loftTrim.position.set(0, loftY, hd + 0.02);
  root.add(loftTrim);
  const loftDoor = new THREE.Mesh(new THREE.BoxGeometry(loftW, loftH, 0.12), redMat);
  loftDoor.position.set(0, loftY, hd + 0.03);
  root.add(loftDoor);
  const loftDiag = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(loftW, loftH) * 0.86, 0.08, 0.13), trimMat);
  loftDiag.position.set(0, loftY, hd + 0.035);
  loftDiag.rotation.z = Math.atan2(loftH, loftW);
  root.add(loftDiag);

  // Small cupola / roof vent on top
  const cup = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 1.1), trimMat);
  cup.position.set(0, peakY + 0.30, 0);
  cup.castShadow = true;
  root.add(cup);
  const cupRoof = new THREE.Mesh(new THREE.ConeGeometry(0.92, 0.72, 4), roofMat);
  cupRoof.rotation.y = Math.PI * 0.25;
  cupRoof.position.set(0, peakY + 1.12, 0);
  cupRoof.castShadow = true;
  root.add(cupRoof);

  // Side windows with white cross muntins
  for (const sx of [-1, 1]) {
    for (const wz of [-2.4, 0.4, 3.0]) {
      const wg = new THREE.Group();
      wg.position.set(sx * (hw + 0.02), 2.35, wz);
      wg.rotation.y = sx * Math.PI * 0.5;
      wg.add(new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.06, 0.08), trimMat));
      const pane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.84, 0.84),
        new THREE.MeshStandardMaterial({ color: '#1d1e20', roughness: 0.45 })
      );
      pane.position.z = 0.045;
      wg.add(pane);
      const barH = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.04), trimMat);
      barH.position.z = 0.055;
      const barV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.86, 0.04), trimMat);
      barV.position.z = 0.055;
      wg.add(barH, barV);
      root.add(wg);
    }
  }

  return root;
}

// ---------- 2b. makeWindmill(opts) ----------
/** Steel farm windmill with lattice tower, 18-blade fan wheel, and tail vane. */
export function makeWindmill(opts = {}) {
  const root = new THREE.Group();
  root.name = 'windmill';

  const towerH = opts.height ?? 9.4;
  const baseHalf = opts.baseHalf ?? 1.05;
  const topHalf = 0.22;

  const ironTex = cached('galvIronTex', () =>
    canvasTex(128, 128, (g, w, h) => {
      const rng = createRng(552);
      g.fillStyle = '#62686e';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 180; i++) {
        g.fillStyle = rng() > 0.72 ? 'rgba(115,62,40,0.22)' : 'rgba(155,165,175,0.14)';
        g.fillRect(rng() * w, rng() * h, 4 + rng() * 14, 3 + rng() * 10);
      }
    }, { srgb: true })
  );
  const frameMat = new THREE.MeshStandardMaterial({
    map: ironTex,
    roughness: 0.68,
    metalness: 0.42,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: '#7c8288',
    roughness: 0.56,
    metalness: 0.48,
    side: THREE.DoubleSide,
  });
  const vaneMat = new THREE.MeshStandardMaterial({
    color: '#75797f',
    roughness: 0.60,
    metalness: 0.40,
  });
  const vaneTipMat = new THREE.MeshStandardMaterial({
    color: '#82342c',
    roughness: 0.72,
  });

  function addStrut(a, b, r) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 1e-4) return;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), frameMat);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true;
    root.add(m);
  }

  // 4 corner battered legs
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [cx, cz] of corners) {
    addStrut(
      new THREE.Vector3(cx * baseHalf, 0, cz * baseHalf),
      new THREE.Vector3(cx * topHalf, towerH, cz * topHalf),
      0.044
    );
  }

  // Horizontal girts & X cross-bracing across 6 tiers
  const tiers = 6;
  const tierPos = (t, cx, cz) => {
    const h = lerp(baseHalf, topHalf, t);
    return new THREE.Vector3(cx * h, t * towerH, cz * h);
  };
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers;
    const t1 = (i + 1) / tiers;
    for (let c = 0; c < 4; c++) {
      const [x0, z0] = corners[c];
      const [x1, z1] = corners[(c + 1) % 4];
      const a0 = tierPos(t0, x0, z0);
      const b0 = tierPos(t0, x1, z1);
      const a1 = tierPos(t1, x0, z0);
      const b1 = tierPos(t1, x1, z1);
      if (i > 0) addStrut(a0, b0, 0.025);
      addStrut(a0, b1, 0.017);
      addStrut(b0, a1, 0.017);
    }
  }

  // Central pump rod + masthead gearbox
  addStrut(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, towerH + 0.35, 0), 0.022);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, towerH + 0.35, 0);
  headPivot.rotation.y = opts.headYaw ?? 0.35;
  root.add(headPivot);

  const gearBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.56), frameMat);
  gearBox.castShadow = true;
  headPivot.add(gearBox);

  // Fan rotor wheel (+Z side of masthead)
  const rotor = new THREE.Group();
  rotor.position.set(0, 0.04, 0.42);
  headPivot.add(rotor);

  const wheelR = opts.wheelRadius ?? 1.48;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 14), frameMat);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  for (const rRing of [wheelR * 0.52, wheelR * 0.96]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rRing, 0.018, 8, 36), frameMat);
    ring.castShadow = true;
    rotor.add(ring);
  }
  for (let s = 0; s < 6; s++) {
    const ang = (s / 6) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, wheelR, 6), frameMat);
    spoke.position.set(Math.cos(ang) * wheelR * 0.5, Math.sin(ang) * wheelR * 0.5, 0);
    spoke.rotation.z = ang - Math.PI / 2;
    rotor.add(spoke);
  }

  const bladeCount = 18;
  const bladeLen = wheelR * 0.54;
  const bladeGeo = new THREE.PlaneGeometry(0.24, bladeLen);
  for (let b = 0; b < bladeCount; b++) {
    const ang = (b / bladeCount) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    const midR = wheelR * 0.72;
    blade.position.set(Math.cos(ang) * midR, Math.sin(ang) * midR, 0);
    blade.rotation.z = ang - Math.PI / 2;
    blade.rotateY(0.55);
    blade.castShadow = true;
    rotor.add(blade);
  }

  // Tail boom + tapered sheet-metal tail vane (-Z side of masthead)
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 2.05, 8), frameMat);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 0.02, -1.15);
  headPivot.add(boom);

  const vaneShape = new THREE.Shape();
  vaneShape.moveTo(0, -0.14);
  vaneShape.lineTo(1.15, -0.44);
  vaneShape.lineTo(1.15, 0.52);
  vaneShape.lineTo(0, 0.22);
  vaneShape.closePath();
  const vaneGeo = new THREE.ExtrudeGeometry(vaneShape, { depth: 0.022, bevelEnabled: false });
  vaneGeo.rotateY(Math.PI / 2);
  const vane = new THREE.Mesh(vaneGeo, vaneMat);
  vane.position.set(-0.011, 0.04, -1.05);
  vane.castShadow = true;
  headPivot.add(vane);

  const vaneStripe = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.94, 0.22), vaneTipMat);
  vaneStripe.position.set(0, 0.08, -2.09);
  headPivot.add(vaneStripe);

  return {
    root,
    rotor,
    headPivot,
    setRotorAngle(rad) { rotor.rotation.z = rad; },
  };
}

// ---------- 2c. makeFarmPorch(opts) ----------
/**
 * Farmhouse porch stage: white clapboard wall, wooden porch boards, porch rail,
 * wooden screen door with dark interior, porch roof overhang, and steps.
 */
export function makeFarmPorch(opts = {}) {
  const root = new THREE.Group();
  root.name = 'farmPorch';

  const deckY = opts.deckY ?? 0.80;
  const wallX = opts.wallX ?? -1.25;
  const rightX = opts.rightX ?? 1.65;
  const frontZ = opts.frontZ ?? -2.65;
  const backZ = opts.backZ ?? 2.35;
  const roofY = opts.roofY ?? (deckY + 2.65);
  const railH = opts.railH ?? 0.78;

  const clapMat = new THREE.MeshStandardMaterial({
    map: getClapboardColorMap('#e4e1d8', 14, [3.2, 2.8]),
    normalMap: getClapboardNormalMap(14, [3.2, 2.8]),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.84,
    vertexColors: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#ebe8df',
    roughness: 0.76,
    vertexColors: true,
  });
  const deckTex = cached('porchPlanksTex', () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(331);
      g.fillStyle = '#6f5d4e';
      g.fillRect(0, 0, w, h);
      const boards = 9;
      const bh = h / boards;
      for (let i = 0; i < boards; i++) {
        const y = i * bh;
        g.fillStyle = rng() > 0.5 ? 'rgba(255,240,220,0.06)' : 'rgba(20,14,10,0.09)';
        g.fillRect(0, y, w, bh);
        g.fillStyle = 'rgba(24,18,12,0.48)';
        g.fillRect(0, y, w, 2.2);
        for (let s = 0; s < 16; s++) {
          g.fillStyle = 'rgba(30,22,16,0.12)';
          g.fillRect(rng() * w, y + 3 + rng() * (bh - 5), 24 + rng() * 55, 1.5);
        }
      }
    }, { srgb: true, repeat: [2.2, 3.0] })
  );
  const deckMat = new THREE.MeshStandardMaterial({
    map: deckTex,
    roughness: 0.88,
    vertexColors: true,
  });
  const darkInsideMat = new THREE.MeshStandardMaterial({
    color: '#191412',
    roughness: 0.96,
    side: THREE.BackSide,
  });
  const screenMeshTex = cached('screenWireTex', () =>
    canvasTex(128, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = 'rgba(32, 36, 40, 0.42)';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(130, 134, 138, 0.48)';
      g.lineWidth = 1;
      for (let x = 0; x < w; x += 6) {
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
      }
      for (let y = 0; y < h; y += 6) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      }
    }, { srgb: true, repeat: [4, 7] })
  );
  const screenWireMat = new THREE.MeshStandardMaterial({
    map: screenMeshTex,
    transparent: true,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  // 1) Porch deck & foundation skirt
  const deckW = rightX - wallX;
  const deckD = backZ - frontZ;
  const deckCenterX = (wallX + rightX) * 0.5;
  const deckCenterZ = (frontZ + backZ) * 0.5;

  const deckGeo = new THREE.BoxGeometry(deckW, 0.10, deckD, 4, 1, 6);
  bakeVertexAO(deckGeo, (x, _y, z) => {
    const nearWall = clamp01((x + deckW * 0.5) / 0.65);
    const nearEdge = clamp01((deckD * 0.5 - Math.abs(z)) / 0.45);
    return lerp(0.74, 1.0, nearWall) * lerp(0.84, 1.0, nearEdge);
  });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.set(deckCenterX, deckY - 0.05, deckCenterZ);
  deck.receiveShadow = true;
  deck.castShadow = true;
  root.add(deck);

  const skirtMat = new THREE.MeshStandardMaterial({ color: '#453b32', roughness: 0.92 });
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(deckW - 0.14, deckY - 0.08, deckD - 0.14), skirtMat);
  skirt.position.set(deckCenterX, (deckY - 0.08) * 0.5, deckCenterZ);
  skirt.receiveShadow = true;
  root.add(skirt);

  // 2) Farmhouse white clapboard wall along wallX (x = wallX), with screen door opening at z = doorZ
  const wallThick = 0.24;
  const wallH = Math.max(3.55, roofY + 0.72);
  const wallBackZ = backZ + 1.1;
  const doorZ = opts.doorZ ?? -1.35;
  const doorW = 0.94;
  const doorH = 2.08;
  const doorMinZ = doorZ - doorW * 0.5;
  const doorMaxZ = doorZ + doorW * 0.5;

  function addClapSeg(z0, z1, y0, y1) {
    const len = z1 - z0;
    const h = y1 - y0;
    if (len <= 0.01 || h <= 0.01) return;
    const g = new THREE.BoxGeometry(wallThick, h, len, 1, 3, 2);
    bakeVertexAO(g, (_x, y) => {
      const fy = clamp01((y + h * 0.5) / h);
      return lerp(0.76, 1.0, smooth(clamp01(fy / 0.20)));
    });
    const m = new THREE.Mesh(g, clapMat);
    m.position.set(wallX - wallThick * 0.5, y0 + h * 0.5, (z0 + z1) * 0.5);
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
  }
  addClapSeg(frontZ, doorMinZ, 0, wallH);
  addClapSeg(doorMaxZ, wallBackZ, 0, wallH);
  addClapSeg(doorMinZ, doorMaxZ, deckY + doorH, wallH);

  // House corner trim board + roof gable return behind wallX
  const cornerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, wallH, 0.14), trimMat);
  cornerTrim.position.set(wallX - 0.05, wallH * 0.5, frontZ + 0.05);
  bakeVertexAO(cornerTrim.geometry, () => 0.94);
  root.add(cornerTrim);

  // Dark hollow interior room behind the screen door + faint warm lamp deep inside
  const roomDepth = 3.8;
  const interiorBox = new THREE.Mesh(
    new THREE.BoxGeometry(roomDepth, doorH + 0.50, doorW + 1.60),
    darkInsideMat
  );
  interiorBox.position.set(wallX - roomDepth * 0.5 - 0.02, deckY + (doorH + 0.50) * 0.5 - 0.02, doorZ);
  root.add(interiorBox);

  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, doorW + 0.08), deckMat);
  sill.position.set(wallX - 0.12, deckY - 0.015, doorZ);
  sill.receiveShadow = true;
  root.add(sill);

  const lampGlowTex = cached('interiorLampGlowTex', () =>
    canvasTex(128, 128, (g, w, h) => {
      const cx = w * 0.5, cy = h * 0.5;
      const gr = g.createRadialGradient(cx, cy, 2, cx, cy, w * 0.48);
      gr.addColorStop(0.0, 'rgba(255, 224, 164, 0.95)');
      gr.addColorStop(0.22, 'rgba(255, 172, 92, 0.55)');
      gr.addColorStop(0.55, 'rgba(220, 122, 54, 0.18)');
      gr.addColorStop(1.0, 'rgba(180, 90, 40, 0.0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }, { srgb: true })
  );
  const lampGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.70, 0.70),
    new THREE.MeshBasicMaterial({
      map: lampGlowTex,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      fog: false,
    })
  );
  lampGlow.rotation.y = Math.PI * 0.5;
  lampGlow.position.set(wallX - 3.45, deckY + 1.26, doorZ - 0.40);
  lampGlow.userData.skipAO = true;
  lampGlow.visible = false;
  root.add(lampGlow);

  const lampLight = new THREE.PointLight('#ff9b42', 0.0, 5.2, 1.4);
  lampLight.castShadow = false;
  lampLight.position.set(wallX - 2.95, deckY + 1.30, doorZ - 0.36);
  root.add(lampLight);

  // Screen door outer casing + hinged white painted screen door with wire mesh & brass handle
  const frameX = wallX + 0.015;
  for (const sz of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.08, doorH + 0.06, 0.08), trimMat);
    jamb.position.set(frameX, deckY + doorH * 0.5, doorZ + sz * (doorW * 0.5 + 0.02));
    bakeVertexAO(jamb.geometry, () => 0.92);
    root.add(jamb);
  }
  const headTrim = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.11, doorW + 0.16), trimMat);
  headTrim.position.set(frameX + 0.01, deckY + doorH + 0.04, doorZ);
  bakeVertexAO(headTrim.geometry, () => 0.90);
  root.add(headTrim);

  const doorHinge = new THREE.Group();
  doorHinge.position.set(wallX - 0.02, deckY, doorZ - doorW * 0.5);
  root.add(doorHinge);

  const screenDoor = new THREE.Group();
  screenDoor.position.set(0, 0, doorW * 0.5);
  doorHinge.add(screenDoor);

  // Top, middle, bottom rails + left/right stiles of screen door
  for (const sz of [-1, 1]) {
    const stileGeo = new THREE.BoxGeometry(0.04, doorH, 0.09);
    bakeVertexAO(stileGeo, (_x, y) => lerp(0.80, 0.96, clamp01((y + doorH * 0.5) / doorH)));
    const stile = new THREE.Mesh(stileGeo, trimMat);
    stile.position.set(0, doorH * 0.5, sz * (doorW * 0.5 - 0.045));
    screenDoor.add(stile);
  }
  for (const [ry, rh] of [[0.14, 0.28], [0.96, 0.10], [doorH - 0.05, 0.10]]) {
    const railGeo = new THREE.BoxGeometry(0.04, rh, doorW - 0.04);
    bakeVertexAO(railGeo, () => 0.92);
    const rail = new THREE.Mesh(railGeo, trimMat);
    rail.position.set(0, ry, 0);
    screenDoor.add(rail);
  }
  // Fine wire mesh screen upper & lower panels
  const screenPane = new THREE.Mesh(new THREE.PlaneGeometry(doorW - 0.18, doorH - 0.36), screenWireMat);
  screenPane.rotation.y = Math.PI * 0.5;
  screenPane.position.set(0.005, doorH * 0.54, 0);
  screenDoor.add(screenPane);

  // Small brass screen door handle
  const doorHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.12, 0.03),
    new THREE.MeshStandardMaterial({ color: '#b89442', roughness: 0.35, metalness: 0.7 })
  );
  doorHandle.position.set(0.035, 0.98, doorW * 0.5 - 0.09);
  screenDoor.add(doorHandle);

  // 3) Porch railings (front edge along frontZ, and right edge with entry opening at back-right)
  function addRailRun(ax, az, bx, bz, balStep = 0.14) {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    const ang = Math.atan2(dx, dz);
    const g = new THREE.Group();
    g.position.set((ax + bx) * 0.5, deckY, (az + bz) * 0.5);
    g.rotation.y = ang;

    const topGeo = new THREE.BoxGeometry(0.09, 0.06, len);
    bakeVertexAO(topGeo, (_x, y) => (y < 0 ? 0.78 : 1.0));
    const topRail = new THREE.Mesh(topGeo, trimMat);
    topRail.position.y = railH;
    topRail.castShadow = true;
    topRail.receiveShadow = true;
    g.add(topRail);

    const botGeo = new THREE.BoxGeometry(0.07, 0.05, len);
    bakeVertexAO(botGeo, () => 0.85);
    const botRail = new THREE.Mesh(botGeo, trimMat);
    botRail.position.y = 0.10;
    botRail.castShadow = true;
    g.add(botRail);

    const count = Math.max(2, Math.floor(len / balStep));
    const balGeo = new THREE.BoxGeometry(0.034, railH - 0.12, 0.034);
    bakeVertexAO(balGeo, (_x, y) => {
      const f = clamp01((y + (railH - 0.12) * 0.5) / (railH - 0.12));
      return lerp(0.76, 0.98, Math.sin(f * Math.PI) * 0.4 + 0.6);
    });
    for (let i = 1; i < count; i++) {
      const z = -len * 0.5 + (i / count) * len;
      const bal = new THREE.Mesh(balGeo, trimMat);
      bal.position.set(0, 0.10 + (railH - 0.12) * 0.5, z);
      bal.castShadow = true;
      g.add(bal);
    }
    root.add(g);
  }

  function addPost(px, pz, fullCol = true) {
    const postH = fullCol ? (roofY - deckY) : (railH + 0.12);
    const postGeo = new THREE.BoxGeometry(0.12, postH, 0.12);
    bakeVertexAO(postGeo, (_x, y) => {
      const f = clamp01((y + postH * 0.5) / postH);
      return lerp(0.72, 1.0, smooth(clamp01(f / 0.16))) * lerp(1.0, 0.78, smooth(clamp01((f - 0.85) / 0.15)));
    });
    const post = new THREE.Mesh(postGeo, trimMat);
    post.position.set(px, deckY + postH * 0.5, pz);
    post.castShadow = true;
    post.receiveShadow = true;
    root.add(post);
  }

  const cornerPostX = rightX - 0.08;
  const cornerPostZ = frontZ + 0.08;
  const stepOpenZ = backZ - 1.15;

  addRailRun(wallX, cornerPostZ, cornerPostX, cornerPostZ);
  addRailRun(cornerPostX, cornerPostZ, cornerPostX, stepOpenZ);

  addPost(wallX + 0.08, cornerPostZ, true);
  addPost(cornerPostX, cornerPostZ, true);
  addPost(cornerPostX, stepOpenZ, false);
  addPost(cornerPostX, backZ - 0.08, true);

  // 4) Porch entry steps at back-right (+Z end, from z = backZ down to backZ + stepDepth * stepCount)
  const stepCount = opts.stepCount ?? (deckY > 0.65 ? 4 : 3);
  const stepW = 1.35;
  const stepDepth = 0.28;
  const stepRise = deckY / stepCount;
  const stepsCenterX = cornerPostX - 0.65;
  for (let s = 0; s < stepCount; s++) {
    const sy = deckY - (s + 1) * stepRise;
    const sz = backZ + (s + 0.5) * stepDepth;
    const treadGeo = new THREE.BoxGeometry(stepW, 0.055, stepDepth + 0.03);
    bakeVertexAO(treadGeo, () => lerp(0.78, 0.96, 1 - s / stepCount));
    const tread = new THREE.Mesh(treadGeo, deckMat);
    tread.position.set(stepsCenterX, sy + stepRise - 0.025, sz);
    tread.castShadow = true;
    tread.receiveShadow = true;
    root.add(tread);

    const riser = new THREE.Mesh(new THREE.BoxGeometry(stepW - 0.04, stepRise, 0.03), trimMat);
    riser.position.set(stepsCenterX, sy + stepRise * 0.5 - 0.02, sz - stepDepth * 0.5 + 0.02);
    bakeVertexAO(riser.geometry, () => 0.78);
    root.add(riser);
  }
  // Stringers flanking the steps
  for (const sx of [-1, 1]) {
    const strLen = Math.hypot(deckY, stepDepth * stepCount) + 0.08;
    const str = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, strLen), trimMat);
    str.position.set(stepsCenterX + sx * (stepW * 0.5), deckY * 0.45, backZ + stepDepth * stepCount * 0.5);
    str.rotation.x = Math.atan2(deckY, stepDepth * stepCount);
    bakeVertexAO(str.geometry, () => 0.85);
    root.add(str);
  }

  // 5) Porch roof overhang (shingles on top, white-painted tongue-and-groove ceiling boards underneath) & beams
  const roofDepth = deckD + 0.36;
  const roofGeo = new THREE.BoxGeometry(deckW + 0.36, 0.14, roofDepth);
  bakeVertexAO(roofGeo, (_x, y) => (y < 0 ? 0.86 : 0.96));
  const porchRoof = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({
    map: getShingleTex('#363332'),
    roughness: 0.90,
    vertexColors: true,
  }));
  porchRoof.position.set(deckCenterX + 0.06, roofY + 0.12, deckCenterZ);
  porchRoof.rotation.z = -0.10;
  porchRoof.castShadow = true;
  root.add(porchRoof);

  const ceilingTex = cached('porchCeilingBoardsTex', () =>
    canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#ddd7cc';
      g.fillRect(0, 0, w, h);
      const planks = 12;
      const pw = w / planks;
      for (let i = 0; i < planks; i++) {
        g.fillStyle = i % 2 === 0 ? 'rgba(255,252,246,0.06)' : 'rgba(90,82,72,0.05)';
        g.fillRect(i * pw, 0, pw, h);
        g.fillStyle = 'rgba(72,64,54,0.22)';
        g.fillRect(i * pw, 0, 1.5, h);
      }
    }, { srgb: true, repeat: [2.5, 4] })
  );
  const ceilingMat = new THREE.MeshStandardMaterial({
    map: ceilingTex,
    roughness: 0.82,
    emissive: '#3e362e',
    emissiveIntensity: 0.16,
  });
  const porchCeiling = new THREE.Mesh(new THREE.PlaneGeometry(deckW + 0.30, roofDepth - 0.04), ceilingMat);
  porchCeiling.position.set(0, -0.072, 0);
  porchCeiling.rotation.x = Math.PI * 0.5;
  porchCeiling.receiveShadow = true;
  porchRoof.add(porchCeiling);

  const beamGeo = new THREE.BoxGeometry(0.16, 0.22, roofDepth);
  bakeVertexAO(beamGeo, () => 0.90);
  const beam = new THREE.Mesh(beamGeo, trimMat);
  beam.position.set(cornerPostX, roofY - 0.02, deckCenterZ);
  beam.castShadow = true;
  root.add(beam);

  const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.22, 0.16), trimMat);
  frontBeam.position.set(deckCenterX, roofY - 0.02, cornerPostZ);
  bakeVertexAO(frontBeam.geometry, () => 0.90);
  frontBeam.castShadow = true;
  root.add(frontBeam);

  return {
    root, deckY, roofY, frontZ, wallX, cornerPostX,
    setDoorOpen(angleRad = 0) { doorHinge.rotation.y = angleRad; },
    setInteriorLamp(intensity = 0) {
      lampLight.intensity = intensity;
      lampGlow.visible = intensity > 0.01;
      if (lampGlow.visible) lampGlow.material.opacity = clamp01(intensity) * 0.38;
    },
  };
}

// ---------- 2d. makeRockingChair(opts) ----------
/** Classic warm dark-oak porch rocking chair with curved runners, saddle seat & spindle back. */
export function makeRockingChair(opts = {}) {
  const root = new THREE.Group();
  root.name = 'rockingChair';

  // Pivot sits slightly forward/back at y=0 so rocking tilts naturally on the porch deck
  const rockPivot = new THREE.Group();
  root.add(rockPivot);

  const woodMat = new THREE.MeshStandardMaterial({
    map: getWoodTexture(opts.woodColor || '#4d3221'),
    roughness: 0.78,
    vertexColors: true,
  });

  // Two curved rocker runners resting on y = 0
  const runnerPts = [];
  for (let i = 0; i <= 14; i++) {
    const f = i / 14;
    const z = lerp(-0.44, 0.44, f);
    const y = 0.024 + (z * z) * 0.24;
    runnerPts.push(new THREE.Vector3(0, y, z));
  }
  const runnerGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(runnerPts), 20, 0.020, 8, false);
  runnerGeo.scale(0.85, 1.35, 1.0);
  bakeVertexAO(runnerGeo, () => 0.78);

  for (const sx of [-1, 1]) {
    const r = new THREE.Mesh(runnerGeo, woodMat);
    r.position.x = sx * 0.245;
    r.castShadow = true;
    r.receiveShadow = true;
    rockPivot.add(r);
  }

  // Front & rear turned legs + stretchers
  const seatY = 0.42;
  function addTurnedPost(ax, ay, az, bx, by, bz, rBot, rTop) {
    const a = new THREE.Vector3(ax, ay, az);
    const b = new THREE.Vector3(bx, by, bz);
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const g = new THREE.CylinderGeometry(rTop, rBot, len, 10);
    bakeVertexAO(g, (_x, y) => lerp(0.75, 0.96, clamp01((y + len * 0.5) / len)));
    const m = new THREE.Mesh(g, woodMat);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true;
    rockPivot.add(m);
  }

  for (const sx of [-1, 1]) {
    addTurnedPost(sx * 0.245, 0.04, 0.23, sx * 0.235, seatY, 0.20, 0.018, 0.020);
    addTurnedPost(sx * 0.245, 0.05, -0.25, sx * 0.230, seatY, -0.20, 0.018, 0.020);
    addTurnedPost(sx * 0.238, 0.16, 0.22, sx * 0.235, 0.16, -0.22, 0.012, 0.012);
    // Armrest upright + curved armrest (centered around local origin before scaling so it stays at seatY + 0.23)
    addTurnedPost(sx * 0.240, seatY, 0.19, sx * 0.250, seatY + 0.22, 0.21, 0.016, 0.018);
    // Tall angled backrest stiles
    addTurnedPost(sx * 0.230, seatY, -0.20, sx * 0.240, seatY + 0.615, -0.32, 0.019, 0.017);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-sx * 0.014, 0.0, -0.23),
      new THREE.Vector3(sx * 0.008, 0.0, 0.02),
      new THREE.Vector3(sx * 0.006, -0.005, 0.27),
    ]);
    const armGeo = new THREE.TubeGeometry(armCurve, 12, 0.022, 8, false);
    armGeo.scale(1.25, 0.55, 1.0);
    bakeVertexAO(armGeo, () => 0.94);
    const arm = new THREE.Mesh(armGeo, woodMat);
    arm.position.set(sx * 0.248, seatY + 0.23, 0);
    arm.castShadow = true;
    rockPivot.add(arm);
  }
  addTurnedPost(-0.23, 0.18, 0.21, 0.23, 0.18, 0.21, 0.012, 0.012);
  addTurnedPost(-0.23, 0.18, -0.22, 0.23, 0.18, -0.22, 0.012, 0.012);

  // Saddle seat
  const seatGeo = new THREE.BoxGeometry(0.52, 0.048, 0.46, 6, 1, 6);
  const sp = seatGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i);
    const y = sp.getY(i);
    const z = sp.getZ(i);
    const scoop = -0.012 * Math.cos((x / 0.26) * Math.PI * 0.5) * Math.cos((z / 0.23) * Math.PI * 0.5);
    sp.setY(i, y + scoop);
  }
  seatGeo.computeVertexNormals();
  bakeVertexAO(seatGeo, (x, y, z) => (z < -0.10 ? 0.78 : 0.95) * (y < 0 ? 0.76 : 1.0));
  const seat = new THREE.Mesh(seatGeo, woodMat);
  seat.position.set(0, seatY, 0.0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  rockPivot.add(seat);

  // Curved crest rail (centered around local origin before scaling so it joins the back posts behind his shoulders)
  const crestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.255, -0.018, 0.012),
    new THREE.Vector3(0, 0.016, -0.018),
    new THREE.Vector3(0.255, -0.018, 0.012),
  ]);
  const crestGeo = new THREE.TubeGeometry(crestCurve, 14, 0.028, 8, false);
  crestGeo.scale(1.0, 1.45, 0.65);
  bakeVertexAO(crestGeo, () => 0.92);
  const crest = new THREE.Mesh(crestGeo, woodMat);
  crest.position.set(0, seatY + 0.618, -0.326);
  crest.castShadow = true;
  rockPivot.add(crest);

  for (let i = -2; i <= 2; i++) {
    const x = i * 0.088;
    const zOff = -0.018 * (1 - (i * i) / 5);
    addTurnedPost(x, seatY + 0.02, -0.20 + zOff, x, seatY + 0.605, -0.32 + zOff, 0.011, 0.010);
  }

  return {
    root,
    rockPivot,
    seatY,
    setRock(angleRad) { rockPivot.rotation.x = angleRad; },
  };
}

// ---------- 3. makeGrandpa(opts) ----------
function getBuffaloCheckTex(redHex = '#9c2520', darkHex = '#191616') {
  return cached(`buffaloFlannel_${redHex}_${darkHex}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(824);
      const cell = 32;
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          const rx = (x / cell) % 2 === 0;
          const ry = (y / cell) % 2 === 0;
          if (rx && ry) g.fillStyle = redHex;
          else if (!rx && !ry) g.fillStyle = darkHex;
          else g.fillStyle = '#5a1b19'; // classic diagonal red/black twill mix
          g.fillRect(x, y, cell, cell);
        }
      }
      // Subtle twill diagonal weave & brushed flannel softness
      g.strokeStyle = 'rgba(20, 10, 10, 0.16)';
      g.lineWidth = 1.5;
      for (let i = -h; i < w + h; i += 6) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i + h, h);
        g.stroke();
      }
      for (let i = 0; i < 1600; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(255,225,210,0.06)' : 'rgba(15,10,10,0.08)';
        g.fillRect(rng() * w, rng() * h, 2, 2);
      }
    }, { srgb: true, repeat: [2.2, 2.2] })
  );
}

function getDenimTex(baseHex = '#4b617a') {
  return cached(`fadedDenim_${baseHex}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(314);
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      // Faded knee/thigh wear highlight
      const gr = g.createRadialGradient(w * 0.5, h * 0.48, 12, w * 0.5, h * 0.48, w * 0.42);
      gr.addColorStop(0, 'rgba(128,150,174,0.34)');
      gr.addColorStop(1, 'rgba(42,58,76,0.12)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      for (let i = -h; i < w + h; i += 4) {
        g.strokeStyle = 'rgba(24,34,48,0.11)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i + h * 0.5, h);
        g.stroke();
      }
      for (let i = 0; i < 1800; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(180,198,216,0.08)' : 'rgba(20,30,44,0.08)';
        g.fillRect(rng() * w, rng() * h, 1.5, 1.5);
      }
    }, { srgb: true, repeat: [1.5, 2] })
  );
}

function getGrandpaSkinMap(skinHex = '#dda47d') {
  return cached(`grandpaSkin_${skinHex}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = skinHex;
      g.fillRect(0, 0, w, h);
      const blush = (cx, cy, rx, ry, col0, col1) => {
        g.save();
        g.translate(cx, cy);
        g.scale(1, ry / rx);
        const gr = g.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
        gr.addColorStop(0, col0);
        gr.addColorStop(1, col1);
        g.fillStyle = gr;
        g.beginPath();
        g.arc(0, 0, rx, 0, Math.PI * 2);
        g.fill();
        g.restore();
      };
      // Weathered warmth on cheeks & nose bridge
      blush(w * 0.37, h * 0.55, 28, 20, 'rgba(208, 98, 78, 0.30)', 'rgba(208, 98, 78, 0)');
      blush(w * 0.63, h * 0.55, 28, 20, 'rgba(208, 98, 78, 0.30)', 'rgba(208, 98, 78, 0)');
      blush(w * 0.50, h * 0.52, 16, 14, 'rgba(216, 112, 88, 0.25)', 'rgba(216, 112, 88, 0)');

      // Soft AO under olive cap visor across forehead (kept gentle so crinkled eyes read clearly)
      const capAo = g.createLinearGradient(0, h * 0.24, 0, h * 0.41);
      capAo.addColorStop(0.0, 'rgba(66, 38, 24, 0.28)');
      capAo.addColorStop(0.65, 'rgba(66, 38, 24, 0.12)');
      capAo.addColorStop(1.0, 'rgba(66, 38, 24, 0)');
      g.fillStyle = capAo;
      g.fillRect(0, 0, w, h * 0.41);

      // Soft AO in the eye sockets & under lower lids
      blush(w * 0.435, h * 0.475, 19, 14, 'rgba(84, 46, 28, 0.24)', 'rgba(84, 46, 28, 0)');
      blush(w * 0.565, h * 0.475, 19, 14, 'rgba(84, 46, 28, 0.24)', 'rgba(84, 46, 28, 0)');

      // Gentle smile/crow's-feet crinkles at outer eye corners + brow lines
      g.strokeStyle = 'rgba(104, 58, 36, 0.34)';
      g.lineWidth = 1.6;
      g.lineCap = 'round';
      for (const s of [-1, 1]) {
        const ex = w * (0.5 + s * 0.102);
        const ey = h * 0.476;
        for (const dy of [-4, 0, 4.5]) {
          g.beginPath();
          g.moveTo(ex, ey + dy * 0.5);
          g.lineTo(ex + s * 10, ey + dy);
          g.stroke();
        }
      }
      // Subtle under-nose & jawline AO
      blush(w * 0.50, h * 0.57, 10, 6, 'rgba(88, 46, 26, 0.22)', 'rgba(88, 46, 26, 0)');
      const chinAo = g.createLinearGradient(0, h * 0.72, 0, h);
      chinAo.addColorStop(0.0, 'rgba(72, 38, 22, 0)');
      chinAo.addColorStop(1.0, 'rgba(72, 38, 22, 0.32)');
      g.fillStyle = chinAo;
      g.fillRect(0, h * 0.72, w, h * 0.28);
    }, { srgb: true })
  );
}

function getAdultIrisTexture(irisHex = '#526870') {
  return cached(`adultIris_${irisHex}`, () =>
    canvasTex(128, 128, (g, w, h) => {
      const cx = w * 0.5, cy = h * 0.5, r = w * 0.48;
      const base = new THREE.Color(irisHex);
      const dark = base.clone().multiplyScalar(0.45);
      const light = base.clone().lerp(new THREE.Color('#b8c4c8'), 0.25);
      const gr = g.createRadialGradient(cx, cy, r * 0.18, cx, cy, r);
      gr.addColorStop(0.0, `#${light.getHexString()}`);
      gr.addColorStop(0.55, `#${base.getHexString()}`);
      gr.addColorStop(1.0, `#${dark.getHexString()}`);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }, { srgb: true })
  );
}

function getBeardStrandTex(baseHex = '#dedbd2') {
  return cached(`beardStrands_${baseHex}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(529);
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        const x = rng() * w;
        const y = rng() * h;
        const len = 14 + rng() * 34;
        g.strokeStyle = rng() > 0.45 ? 'rgba(248,246,240,0.34)' : 'rgba(154,148,136,0.26)';
        g.lineWidth = 1.2 + rng() * 1.8;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + (rng() - 0.5) * 4, y + len * 0.5, x + (rng() - 0.5) * 5, y + len);
        g.stroke();
      }
      for (let i = 0; i < 1200; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(255,253,248,0.12)' : 'rgba(130,124,114,0.12)';
        g.fillRect(rng() * w, rng() * h, 1.5, 2.5);
      }
    }, { srgb: true, repeat: [2, 2] })
  );
}

function getBeardNormalMap() {
  return cached('beardStrandN', () =>
    canvasTex(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const wave = Math.sin((x / w) * Math.PI * 2 * 38 + Math.sin((y / h) * Math.PI * 4) * 1.2);
          const nx = wave * 0.34 + (hash2(x, y * 0.2) - 0.5) * 0.16;
          const ny = (hash2(x * 0.4, y) - 0.5) * 0.12;
          const i = (y * w + x) * 4;
          img.data[i] = Math.round(128 + 127 * nx);
          img.data[i + 1] = Math.round(128 + 127 * ny);
          img.data[i + 2] = 242;
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat: [2, 2] })
  );
}

/**
 * Older adult character (~1.80 m tall, slightly stooped) in red-and-black buffalo-check flannel,
 * faded denim, work boots, sun-faded olive cap, short white beard, kind crinkled eyes, big hands.
 */
export function makeGrandpa(opts = {}) {
  const skinHex = opts.skinColor || '#dda47d';
  const beardHex = opts.beardColor || '#dedbd2';

  const root = new THREE.Group();
  root.name = 'grandpa';

  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.80, metalness: 0.0 });
  const headSkinMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getGrandpaSkinMap(skinHex),
    roughness: 0.80,
    metalness: 0.0,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    map: getBuffaloCheckTex('#9c2520', '#181515'),
    normalMap: getKnitNormalMap(20, [2, 2]),
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 0.88,
    vertexColors: true,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    map: getBuffaloCheckTex('#9c2520', '#181515'),
    normalMap: getKnitNormalMap(18, [1.5, 2]),
    normalScale: new THREE.Vector2(0.26, 0.26),
    roughness: 0.88,
  });
  const denimMat = new THREE.MeshStandardMaterial({
    map: getDenimTex('#4c627b'),
    roughness: 0.88,
    vertexColors: true,
  });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#5b3c25', roughness: 0.78 });
  const bootSoleMat = new THREE.MeshStandardMaterial({ color: '#241f1c', roughness: 0.86 });
  const capTex = cached('oliveBaseballCapTex', () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(408);
      g.fillStyle = '#787c5d';
      g.fillRect(0, 0, w, h);
      // Sun-faded top highlight & subtle panel stitching lines
      const fade = g.createLinearGradient(0, 0, 0, h);
      fade.addColorStop(0, '#8d9170');
      fade.addColorStop(0.55, '#767a5c');
      fade.addColorStop(1, '#63674c');
      g.fillStyle = fade;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(54, 58, 40, 0.36)';
      g.lineWidth = 2;
      for (let i = 1; i < 6; i++) {
        const x = (i / 6) * w;
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
      }
      for (let i = 0; i < 900; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(220,224,195,0.06)' : 'rgba(35,38,24,0.06)';
        g.fillRect(rng() * w, rng() * h, 2, 2);
      }
    }, { srgb: true })
  );
  const capMat = new THREE.MeshStandardMaterial({
    map: capTex,
    roughness: 0.88,
    vertexColors: true,
  });
  const beardMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getBeardStrandTex(beardHex),
    normalMap: getBeardNormalMap(),
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughness: 0.78,
    vertexColors: true,
  });

  // Standing proportions: pelvis y=0.90, torso 0.56, neck/head 0.34 => ~1.80 m tall
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.90, 0);
  root.add(pelvis);

  const hipGeo = new THREE.SphereGeometry(0.165, 24, 18);
  hipGeo.scale(1.14, 0.76, 0.88);
  bakeVertexAO(hipGeo, (_x, y) => (y < -0.02 ? 0.78 : y > 0.02 ? 0.84 : 1.0));
  const hipMesh = new THREE.Mesh(hipGeo, denimMat);
  hipMesh.position.set(0, 0.02, 0);
  hipMesh.castShadow = true;
  hipMesh.receiveShadow = true;
  pelvis.add(hipMesh);

  const torso = new THREE.Group();
  pelvis.add(torso);

  // Softly barrel-chested flannel torso with subtle slight stoop & baked crease AO
  const torsoPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.164, 0.02),
    new THREE.Vector2(0.178, 0.14),
    new THREE.Vector2(0.186, 0.30),
    new THREE.Vector2(0.194, 0.44),
    new THREE.Vector2(0.156, 0.53),
    new THREE.Vector2(0.090, 0.565),
    new THREE.Vector2(0.01, 0.57),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 32);
  torsoGeo.scale(1.12, 1.0, 0.84);
  const tp = torsoGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const y = tp.getY(i);
    if (y > 0.25) tp.setZ(i, tp.getZ(i) + (y - 0.25) * 0.09); // natural slight older-adult upper-back stoop
  }
  torsoGeo.computeVertexNormals();
  bakeVertexAO(torsoGeo, (x, y) => {
    const collarAo = y > 0.48 ? lerp(1.0, 0.74, clamp01((y - 0.48) / 0.09)) : 1.0;
    const beltAo = y < 0.06 ? lerp(0.76, 1.0, clamp01(y / 0.06)) : 1.0;
    const armAo = Math.abs(x) > 0.15 && y > 0.32 && y < 0.50 ? 0.82 : 1.0;
    return collarAo * beltAo * armAo;
  });
  const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  // Flannel shirt collar flaps, front placket & worn leather belt
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.182, 0.182, 0.044, 24),
    new THREE.MeshStandardMaterial({ color: '#3b281c', roughness: 0.72 })
  );
  belt.scale.set(1.06, 1.0, 0.82);
  belt.position.set(0, 0.032, 0.0);
  torso.add(belt);

  const collarGeo = new THREE.TorusGeometry(0.092, 0.022, 10, 22, Math.PI * 1.65);
  const collar = new THREE.Mesh(collarGeo, sleeveMat);
  collar.rotation.x = Math.PI * 0.5 + 0.18;
  collar.rotation.z = -Math.PI * 0.32;
  collar.position.set(0, 0.545, 0.026);
  torso.add(collar);

  const buttonMat = new THREE.MeshStandardMaterial({ color: '#2b241e', roughness: 0.55 });
  for (let bi = 0; bi < 4; bi++) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 10), buttonMat);
    btn.rotation.x = Math.PI * 0.5;
    btn.position.set(0, 0.14 + bi * 0.105, 0.165);
    torso.add(btn);
  }

  // Arms + Big sturdy farmer hands
  function buildGrandpaArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.215, 0.47, 0.02);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.20, 10, 20), sleeveMat);
    upper.position.set(0, -0.125, 0);
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.265, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.18, 10, 20), sleeveMat);
    forearm.position.set(0, -0.115, 0);
    forearm.castShadow = true;
    elbow.add(forearm);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.046, 0.042, 16), sleeveMat);
    cuff.position.set(0, -0.225, 0);
    elbow.add(cuff);

    // Big hands: wide sturdy palm + 2-segment fingers curling down over chair armrest end (palm = -Z, back = +Z)
    const hand = new THREE.Group();
    hand.position.set(0, -0.250, 0);
    hand.scale.setScalar(1.14);
    elbow.add(hand);

    const palmGeo = new THREE.SphereGeometry(0.042, 16, 12);
    palmGeo.scale(1.02, 1.06, 0.54);
    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.position.set(0, -0.034, 0.002);
    palm.castShadow = true;
    hand.add(palm);

    const fSpecs = [
      [-0.025, -0.060, 0.000, 0.017, 0.015, 0.0102, -0.05],
      [-0.009, -0.064, 0.000, 0.020, 0.017, 0.0108, -0.01],
      [0.008, -0.063, 0.000, 0.018, 0.016, 0.0104, 0.03],
      [0.023, -0.058, 0.001, 0.015, 0.013, 0.0094, 0.07],
    ];
    for (const [fx, fy, fz, len1, len2, rad, rz] of fSpecs) {
      const fBase = new THREE.Group();
      fBase.position.set(fx * side, fy, fz);
      fBase.rotation.set(0.38, 0, rz * side);
      const prox = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len1, 8, 12), skinMat);
      prox.position.y = -len1 * 0.5;
      prox.castShadow = true;
      fBase.add(prox);

      const fTip = new THREE.Group();
      fTip.position.y = -len1;
      fTip.rotation.x = 0.88;
      const dist = new THREE.Mesh(new THREE.CapsuleGeometry(rad * 0.90, len2, 8, 12), skinMat);
      dist.position.y = -len2 * 0.5;
      dist.castShadow = true;
      fTip.add(dist);
      fBase.add(fTip);
      hand.add(fBase);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, 0.026, 8, 12), skinMat);
    thumb.position.set(-0.035 * side, -0.038, -0.012);
    thumb.rotation.set(0.34, 0, -0.45 * side);
    thumb.castShadow = true;
    hand.add(thumb);

    return { shoulder, elbow, hand };
  }

  const armLParts = buildGrandpaArm(1);
  const armRParts = buildGrandpaArm(-1);
  torso.add(armLParts.shoulder, armRParts.shoulder);

  // Legs (faded blue denim) + chunky leather work boots
  function buildGrandpaLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.104, -0.02, 0);

    const thighGeo = new THREE.CapsuleGeometry(0.076, 0.28, 10, 18);
    bakeVertexAO(thighGeo, (_x, y) => lerp(0.84, 1.0, clamp01((y + 0.18) / 0.36)));
    const thigh = new THREE.Mesh(thighGeo, denimMat);
    thigh.position.set(0, -0.19, 0);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.40, 0);
    hip.add(knee);

    const shinGeo = new THREE.CapsuleGeometry(0.068, 0.28, 10, 18);
    bakeVertexAO(shinGeo, (_x, y) => (y < -0.10 ? 0.80 : 0.96));
    const shin = new THREE.Mesh(shinGeo, denimMat);
    shin.position.set(0, -0.18, 0);
    shin.castShadow = true;
    shin.receiveShadow = true;
    knee.add(shin);

    const foot = new THREE.Group();
    foot.position.set(0, -0.41, 0.03);
    knee.add(foot);

    const bootUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.13, 10, 16), bootMat);
    bootUpper.rotation.x = Math.PI * 0.5;
    bootUpper.scale.set(1.06, 1.0, 0.82);
    bootUpper.position.set(0, -0.02, 0.042);
    bootUpper.castShadow = true;
    foot.add(bootUpper);

    const bootAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.064, 0.095, 16), bootMat);
    bootAnkle.position.set(0, 0.032, -0.008);
    bootAnkle.castShadow = true;
    foot.add(bootAnkle);

    const bootSole = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.136, 8, 14), bootSoleMat);
    bootSole.rotation.x = Math.PI * 0.5;
    bootSole.scale.set(1.10, 1.0, 0.34);
    bootSole.position.set(0, -0.064, 0.044);
    bootSole.castShadow = true;
    foot.add(bootSole);

    return { hip, knee, foot };
  }

  const legLParts = buildGrandpaLeg(1);
  const legRParts = buildGrandpaLeg(-1);
  pelvis.add(legLParts.hip, legRParts.hip);

  // Neck + Sculpted Older Adult Head + Kind Crinkled Eyes + Short White Beard + Olive Cap
  const head = new THREE.Group();
  head.position.set(0, 0.555, 0.045);
  torso.add(head);

  const neckGeo = new THREE.CylinderGeometry(0.056, 0.066, 0.08, 18, 4);
  bakeVertexAO(neckGeo, (_x, y) => lerp(0.76, 0.64, clamp01((y + 0.04) / 0.08)));
  const neckMat = skinMat.clone();
  neckMat.vertexColors = true;
  const neck = new THREE.Mesh(neckGeo, neckMat);
  neck.position.set(0, 0.02, 0);
  head.add(neck);

  const headR = 0.146;
  const headGeo = new THREE.SphereGeometry(headR, 64, 48);
  headGeo.rotateY(-Math.PI * 0.5);
  const hp = headGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    let x = hp.getX(i) * 0.96;
    let y = hp.getY(i) * 1.12;
    let z = hp.getZ(i) * 0.98;

    // Brow ridge & slightly squared older jaw
    if (y > 0.02 && y < 0.075 && z > 0.04) {
      const brow = Math.exp(-Math.pow((y - 0.045) / 0.024, 2)) * Math.exp(-(x * x) / 0.008);
      z += brow * 0.014;
    }
    // Gentle eye socket recess
    if (z > 0.04) {
      const ed = Math.hypot((Math.abs(x) - 0.048) / 0.032, (y - 0.018) / 0.026);
      if (ed < 1.3) z -= Math.exp(-ed * ed * 1.6) * 0.012;
    }
    // Cheekbone warmth
    const cheek = Math.exp(-Math.pow((y + 0.018) / 0.042, 2)) * Math.exp(-Math.pow((Math.abs(x) - 0.068) / 0.036, 2));
    if (z > 0.02) z += cheek * 0.010;
    // Lower jaw & chin taper
    if (y < -0.04) {
      const t = clamp01((-0.04 - y) / 0.11);
      x *= 1 - 0.12 * t;
      z += 0.012 * Math.exp(-(x * x) / 0.0025) * t;
    }
    // Soft fuller adult nose pushed out from head mesh
    if (z > 0.06) {
      const nxd = x / 0.020;
      const nyd = (y + 0.012) / 0.026;
      const nd2 = nxd * nxd + nyd * nyd;
      if (nd2 < 3.6) {
        const nb = Math.exp(-nd2 * 1.15);
        z += nb * 0.028;
        y -= nb * 0.005;
      }
    }
    hp.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();

  const headMesh = new THREE.Mesh(headGeo, headSkinMat);
  headMesh.position.set(0, 0.168, 0.010);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Adult ears
  const earMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinHex).lerp(new THREE.Color('#c8765c'), 0.25),
    roughness: 0.78,
  });
  for (const s of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(s * 0.146, 0.164, -0.005);
    eg.rotation.y = s * 0.30;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.010, 10, 20, Math.PI * 1.48), earMat);
    rim.rotation.z = s > 0 ? -Math.PI * 0.74 : Math.PI * 0.26;
    rim.scale.set(0.84, 1.24, 0.72);
    eg.add(rim);
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), earMat);
    lobe.scale.set(0.58, 1.18, 0.68);
    lobe.position.set(-s * 0.003, -0.016, 0.001);
    eg.add(lobe);
    head.add(eg);
  }

  // Same eye construction quality as makeKid, slightly smaller/narrower with kind lower crinkle lid
  const scleraMat = new THREE.MeshStandardMaterial({ color: '#edeae2', roughness: 0.34 });
  const irisMat = new THREE.MeshStandardMaterial({ map: getAdultIrisTexture('#546b73'), roughness: 0.26 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#070809', roughness: 0.14 });
  const highlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const lidLineMat = new THREE.MeshStandardMaterial({ color: '#422c1e', roughness: 0.55 });

  function buildAdultEye(side) {
    const eyeRoot = new THREE.Group();
    eyeRoot.position.set(side * 0.050, 0.184, 0.125);
    eyeRoot.rotation.y = side * 0.14;
    head.add(eyeRoot);

    const R = 0.027;
    const eyeShape = new THREE.Group();
    eyeShape.scale.set(1.04, 0.90, 0.66);
    eyeRoot.add(eyeShape);

    eyeShape.add(new THREE.Mesh(new THREE.SphereGeometry(R, 24, 18), scleraMat));
    const gaze = new THREE.Group();
    eyeShape.add(gaze);

    const irisAng = 0.68;
    const irisR = R * 1.012;
    const irisGeo = new THREE.SphereGeometry(irisR, 24, 14, 0, Math.PI * 2, 0, irisAng);
    irisGeo.rotateX(Math.PI * 0.5);
    const irisUv = irisGeo.attributes.uv;
    const irisPos = irisGeo.attributes.position;
    const irisRim = irisR * Math.sin(irisAng);
    for (let i = 0; i < irisPos.count; i++) {
      irisUv.setXY(i, 0.5 + (irisPos.getX(i) / irisRim) * 0.48, 0.5 + (irisPos.getY(i) / irisRim) * 0.48);
    }
    irisUv.needsUpdate = true;
    gaze.add(new THREE.Mesh(irisGeo, irisMat));

    const pupilGeo = new THREE.SphereGeometry(R * 1.02, 20, 12, 0, Math.PI * 2, 0, 0.34);
    pupilGeo.rotateX(Math.PI * 0.5);
    gaze.add(new THREE.Mesh(pupilGeo, pupilMat));

    const spec = new THREE.Mesh(new THREE.SphereGeometry(0.0040, 10, 8), highlightMat);
    spec.scale.set(1, 1, 0.45);
    spec.position.set(-0.007, 0.0065, R * 0.96);
    gaze.add(spec);

    // Upper eyelid + soft lower crinkled eye pouch for a warm kind expression
    const upperLidPivot = new THREE.Group();
    eyeShape.add(upperLidPivot);
    const lidGeo = new THREE.SphereGeometry(R * 1.036, 22, 10, 0, Math.PI * 2, 0, 1.24);
    const lidHood = new THREE.Mesh(lidGeo, skinMat);
    lidHood.rotation.x = -0.35;
    upperLidPivot.add(lidHood);

    const lidLinePts = [];
    for (let i = 0; i <= 12; i++) {
      const u = (i / 12) * 2 - 1;
      const lx = u * R * 0.92;
      const ly = R * (0.42 - 0.38 * u * u);
      const lz = Math.sqrt(Math.max(1e-5, (R * 1.04) ** 2 - lx * lx - ly * ly));
      lidLinePts.push(new THREE.Vector3(lx, ly, lz));
    }
    upperLidPivot.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lidLinePts), 16, 0.0020, 6, false),
      lidLineMat
    ));

    // Gentle lower cheek crinkle pad pushing up slightly under the eye
    const lowerCrinkle = new THREE.Mesh(new THREE.CapsuleGeometry(0.0065, 0.026, 6, 10), skinMat);
    lowerCrinkle.rotation.z = Math.PI * 0.5;
    lowerCrinkle.rotation.y = side * 0.12;
    lowerCrinkle.position.set(0, -R * 0.72, R * 0.74);
    eyeShape.add(lowerCrinkle);

    return { eyeRoot, gaze, upperLidPivot };
  }

  const eyeL = buildAdultEye(1);
  const eyeR = buildAdultEye(-1);

  // Bushy white eyebrows
  const browMat = new THREE.MeshStandardMaterial({ color: beardHex, roughness: 0.65 });
  const browL = new THREE.Group();
  browL.position.set(0.050, 0.220, 0.136);
  const browLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.036, 6, 10), browMat);
  browLMesh.rotation.z = Math.PI * 0.5;
  browLMesh.scale.set(0.9, 1.0, 0.65);
  browL.add(browLMesh);
  head.add(browL);

  const browR = new THREE.Group();
  browR.position.set(-0.050, 0.220, 0.136);
  const browRMesh = browLMesh.clone();
  browR.add(browRMesh);
  head.add(browR);

  // Soft, full, short white beard: single rounded mass from cheek to cheek covering jaw and chin, plus soft moustache
  const beardGroup = new THREE.Group();
  beardGroup.position.set(0, 0.168, 0.010);
  head.add(beardGroup);

  const beardBodyGeo = new THREE.SphereGeometry(0.140, 48, 36);
  const bp = beardBodyGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    let x = bp.getX(i);
    let y = bp.getY(i);
    let z = bp.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len, ny = y / len, nz = z / len;

    // Upper boundary stays cleanly below nose & cheekbones in front (-0.23) and sweeps smoothly up toward sideburns at the sides (-0.02)
    const frontness = clamp01(nz);
    const sideMask = smooth(clamp01((Math.abs(nx) - 0.38) / 0.52));
    const upperLimitY = lerp(-0.22, -0.02, sideMask) - 0.02 * frontness * (1 - sideMask);

    if (ny > upperLimitY || nz < -0.18) {
      // Tuck upper & back vertices smoothly inside the face/head so only a soft rounded cheek-to-cheek beard emerges
      const tuck = Math.max(
        clamp01((ny - upperLimitY) / 0.25),
        clamp01((-nz - 0.18) / 0.45)
      );
      const rScale = lerp(1.0, 0.66, smooth(tuck));
      x *= rScale;
      y *= rScale;
      z *= rScale;
    }

    // Shape full, soft, short rounded jaw & chin mass
    x *= 1.01;
    y *= 1.18;
    z *= 0.98;
    if (y < -0.04 && z > 0.0) {
      const chinRound = Math.exp(-(x * x) / 0.0075);
      y -= 0.022 * chinRound * clamp01((-0.04 - y) / 0.11);
      z += 0.016 * chinRound * clamp01((-0.04 - y) / 0.11);
    }
    // Gentle organic softness across lower beard contour (no teeth-like lumps)
    const softFlow = 0.0022 * Math.sin(nx * 9.0) * clamp01(-ny);
    x += nx * softFlow;
    y += ny * softFlow;
    z += nz * softFlow;
    bp.setXYZ(i, x, y, z);
  }
  beardBodyGeo.computeVertexNormals();
  bakeVertexAO(beardBodyGeo, (_x, y, z) => {
    const chinDark = y < -0.115 ? lerp(1.0, 0.72, clamp01((-0.115 - y) / 0.06)) : 1.0;
    const lipDark = y > -0.058 && y < -0.028 && z > 0.08 ? 0.84 : 1.0;
    return chinDark * lipDark;
  });
  const beardBase = new THREE.Mesh(beardBodyGeo, beardMat);
  beardBase.position.set(0, -0.016, 0.008);
  beardBase.castShadow = true;
  beardGroup.add(beardBase);

  // Soft, full continuous moustache arching over the mouth and blending into the beard at the corners
  const stacheCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.064, -0.072, 0.114),
    new THREE.Vector3(-0.036, -0.052, 0.134),
    new THREE.Vector3(0.0, -0.048, 0.141),
    new THREE.Vector3(0.036, -0.052, 0.134),
    new THREE.Vector3(0.064, -0.072, 0.114),
  ]);
  const stacheGeo = new THREE.TubeGeometry(stacheCurve, 28, 0.020, 12, false);
  const stp = stacheGeo.attributes.position;
  for (let i = 0; i < stp.count; i++) {
    const sx = stp.getX(i);
    const sy = stp.getY(i);
    const sz = stp.getZ(i);
    const endTaper = clamp01(1.0 - Math.pow(Math.abs(sx) / 0.070, 2) * 0.45);
    // Softly flatten Z slightly and plump downward slightly so it reads as a soft bushy moustache
    stp.setXYZ(i, sx, sy - (1 - endTaper) * 0.004, sz);
  }
  stacheGeo.computeVertexNormals();
  bakeVertexAO(stacheGeo, (_x, y) => (y < -0.056 ? 0.82 : 1.0));
  const stache = new THREE.Mesh(stacheGeo, beardMat);
  stache.castShadow = true;
  beardGroup.add(stache);

  // Subtle mouth gap peeking under moustache
  const mouthHole = new THREE.Mesh(
    new THREE.SphereGeometry(0.020, 14, 10),
    new THREE.MeshStandardMaterial({ color: '#3b1c1a', roughness: 0.88 })
  );
  mouthHole.scale.set(1.25, 0.40, 0.42);
  mouthHole.position.set(0, -0.070, 0.138);
  beardGroup.add(mouthHole);

  // Side/nape white hair wisps under cap
  for (const s of [-1, 1]) {
    for (let wi = 0; wi < 3; wi++) {
      const wispGeo = new THREE.CapsuleGeometry(0.016, 0.038, 6, 10);
      bakeVertexAO(wispGeo, () => 0.86);
      const wisp = new THREE.Mesh(wispGeo, beardMat);
      wisp.position.set(s * 0.132, 0.195 - wi * 0.022, -0.035 - wi * 0.028);
      wisp.rotation.set(0.25, s * 0.2, s * 0.18);
      head.add(wisp);
    }
  }

  // Sun-faded olive baseball cap with 6-panel crown and curved brim pointing forward (+Z)
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.228, -0.004);
  capGroup.rotation.x = -0.10;
  head.add(capGroup);

  const crownGeo = new THREE.SphereGeometry(0.148, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.51);
  crownGeo.scale(1.01, 0.85, 1.05);
  bakeVertexAO(crownGeo, (_x, y) => lerp(0.84, 1.06, clamp01(y / 0.12)));
  const crown = new THREE.Mesh(crownGeo, capMat);
  crown.castShadow = true;
  capGroup.add(crown);

  const capButtonGeo = new THREE.SphereGeometry(0.011, 10, 8);
  bakeVertexAO(capButtonGeo, () => 0.90);
  const capButton = new THREE.Mesh(capButtonGeo, capMat);
  capButton.position.set(0, 0.126, 0);
  capGroup.add(capButton);

  // Curved baseball-cap visor brim pointing forward (+Z)
  const brimShape = new THREE.Shape();
  brimShape.moveTo(-0.140, 0.0);
  brimShape.bezierCurveTo(-0.145, 0.115, -0.075, 0.180, 0.0, 0.180);
  brimShape.bezierCurveTo(0.075, 0.180, 0.145, 0.115, 0.140, 0.0);
  brimShape.quadraticCurveTo(0.0, 0.056, -0.140, 0.0);
  const brimGeo = new THREE.ExtrudeGeometry(brimShape, {
    depth: 0.011,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  brimGeo.rotateX(Math.PI * 0.5);
  const bPos = brimGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i);
    const bz = bPos.getZ(i);
    const arch = -(bx * bx) * 1.45 - Math.max(0, bz - 0.05) * 0.15;
    bPos.setY(i, bPos.getY(i) + arch);
  }
  brimGeo.computeVertexNormals();
  bakeVertexAO(brimGeo, (_x, y, z) => (y < 0 ? 0.72 : lerp(0.90, 1.04, clamp01(z / 0.18))));
  const brim = new THREE.Mesh(brimGeo, capMat);
  brim.position.set(0, 0.008, 0.088);
  brim.castShadow = true;
  capGroup.add(brim);

  function setFace({ eyes = 'normal', brows = 0, mouth = 'closed', look = [0, 0] } = {}) {
    let lidRot = 0.06;
    if (eyes === 'wide') lidRot = -0.12;
    else if (eyes === 'narrow') lidRot = 0.20;
    else if (eyes === 'closed') lidRot = 0.56;
    eyeL.upperLidPivot.rotation.x = lidRot;
    eyeR.upperLidPivot.rotation.x = lidRot;

    const lx = Math.max(-1, Math.min(1, look[0] ?? 0));
    const ly = Math.max(-1, Math.min(1, look[1] ?? 0));
    for (const eye of [eyeL, eyeR]) {
      eye.gaze.rotation.y = lx * 0.28;
      eye.gaze.rotation.x = -ly * 0.22;
    }

    const b = Math.max(-1, Math.min(1, brows));
    browL.position.y = 0.220 + (b < 0 ? -b * 0.005 : b * 0.004);
    browR.position.y = browL.position.y;
    browL.rotation.z = b * 0.20;
    browR.rotation.z = -b * 0.20;

    if (mouth === 'open') {
      mouthHole.visible = true;
      mouthHole.scale.set(1.25, 0.56, 0.42);
    } else if (mouth === 'smile') {
      mouthHole.visible = true;
      mouthHole.scale.set(1.45, 0.40, 0.42);
    } else {
      mouthHole.visible = false;
    }
  }

  function setPose(pose = {}) {
    applyPoseToPart(pelvis, pose.pelvisRot, pose.pelvisPos);
    applyPoseToPart(torso, pose.torso);
    applyPoseToPart(head, pose.head);
    applyPoseToPart(armLParts.shoulder, pose.armL);
    applyPoseToPart(armLParts.elbow, pose.forearmL);
    applyPoseToPart(armLParts.hand, pose.handL);
    applyPoseToPart(armRParts.shoulder, pose.armR);
    applyPoseToPart(armRParts.elbow, pose.forearmR);
    applyPoseToPart(armRParts.hand, pose.handR);
    applyPoseToPart(legLParts.hip, pose.legL);
    applyPoseToPart(legLParts.knee, pose.shinL);
    applyPoseToPart(legLParts.foot, pose.footL);
    applyPoseToPart(legRParts.hip, pose.legR);
    applyPoseToPart(legRParts.knee, pose.shinR);
    applyPoseToPart(legRParts.foot, pose.footR);
  }

  setFace();
  return {
    root, pelvis, torso, head,
    armL: armLParts.shoulder, forearmL: armLParts.elbow, handL: armLParts.hand,
    armR: armRParts.shoulder, forearmR: armRParts.elbow, handR: armRParts.hand,
    legL: legLParts.hip, shinL: legLParts.knee, footL: legLParts.foot,
    legR: legRParts.hip, shinR: legRParts.knee, footR: legRParts.foot,
    setFace, setPose,
  };
}

// ---------- 4. makeJune(opts) — wrapper around makeKid ----------
function getJuneSkinWithFrecklesMap(skinHex = '#f2be96') {
  return cached(`juneSkinFreckles_v2_${skinHex}`, () =>
    canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = skinHex;
      g.fillRect(0, 0, w, h);
      const blush = (cx, cy, rx, ry, col0, col1) => {
        g.save();
        g.translate(cx, cy);
        g.scale(1, ry / rx);
        const gr = g.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
        gr.addColorStop(0, col0);
        gr.addColorStop(1, col1);
        g.fillStyle = gr;
        g.beginPath();
        g.arc(0, 0, rx, 0, Math.PI * 2);
        g.fill();
        g.restore();
      };
      // Soft rosy full cheeks & subtle warm tip on small soft nose
      blush(w * 0.37, h * 0.56, 56, 42, 'rgba(232, 108, 92, 0.32)', 'rgba(232, 108, 92, 0)');
      blush(w * 0.63, h * 0.56, 56, 42, 'rgba(232, 108, 92, 0.32)', 'rgba(232, 108, 92, 0)');
      blush(w * 0.50, h * 0.542, 18, 13, 'rgba(226, 118, 96, 0.22)', 'rgba(226, 118, 96, 0)');

      // Soft warm AO under hair bangs & knit hat rim
      const fringeAo = g.createLinearGradient(0, h * 0.20, 0, h * 0.38);
      fringeAo.addColorStop(0.0, 'rgba(92, 46, 26, 0.30)');
      fringeAo.addColorStop(0.65, 'rgba(98, 50, 28, 0.14)');
      fringeAo.addColorStop(1.0, 'rgba(98, 50, 28, 0)');
      g.fillStyle = fringeAo;
      g.fillRect(0, 0, w, h * 0.38);

      // Soft eye socket, under-nose & subtle nostril dots, and chin AO
      blush(w * 0.432, h * 0.485, 28, 20, 'rgba(105, 56, 34, 0.14)', 'rgba(105, 56, 34, 0)');
      blush(w * 0.568, h * 0.485, 28, 20, 'rgba(105, 56, 34, 0.14)', 'rgba(105, 56, 34, 0)');
      blush(w * 0.491, h * 0.568, 5, 3.5, 'rgba(112, 60, 36, 0.22)', 'rgba(112, 60, 36, 0)');
      blush(w * 0.509, h * 0.568, 5, 3.5, 'rgba(112, 60, 36, 0.22)', 'rgba(112, 60, 36, 0)');
      const chinAo = g.createLinearGradient(0, h * 0.74, 0, h);
      chinAo.addColorStop(0.0, 'rgba(88, 46, 28, 0)');
      chinAo.addColorStop(1.0, 'rgba(88, 46, 28, 0.24)');
      g.fillStyle = chinAo;
      g.fillRect(0, h * 0.74, w, h * 0.26);

      // A few small soft light-brown freckle dots, low opacity, on the cheeks ONLY (not on nose)
      const cheekDots = [
        [0.402, 0.542, 1.8, 0.28], [0.418, 0.534, 1.5, 0.24], [0.432, 0.546, 1.7, 0.26],
        [0.394, 0.556, 1.5, 0.22], [0.412, 0.562, 1.9, 0.27], [0.428, 0.560, 1.4, 0.22],
        [0.598, 0.542, 1.8, 0.28], [0.582, 0.534, 1.5, 0.24], [0.568, 0.546, 1.7, 0.26],
        [0.606, 0.556, 1.5, 0.22], [0.588, 0.562, 1.9, 0.27], [0.572, 0.560, 1.4, 0.22],
      ];
      for (const [ux, vy, r, alpha] of cheekDots) {
        const fx = ux * w;
        const fy = vy * h;
        const fg = g.createRadialGradient(fx, fy, 0, fx, fy, r * 1.4);
        fg.addColorStop(0.0, `rgba(162, 98, 60, ${alpha})`);
        fg.addColorStop(0.6, `rgba(162, 98, 60, ${alpha * 0.55})`);
        fg.addColorStop(1.0, 'rgba(162, 98, 60, 0)');
        g.fillStyle = fg;
        g.beginPath();
        g.arc(fx, fy, r * 1.4, 0, Math.PI * 2);
        g.fill();
      }
    }, { srgb: true })
  );
}

function getStripedLongSleeveTex(creamHex = '#ebe0cd', brownHex = '#5e3c28') {
  return cached(`juneStripes_${creamHex}_${brownHex}`, () =>
    canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = creamHex;
      g.fillRect(0, 0, w, h);
      g.fillStyle = brownHex;
      for (let y = 0; y < h; y += 26) {
        g.fillRect(0, y, w, 9);
      }
    }, { srgb: true, repeat: [1, 1.5] })
  );
}

function getBraidPlaitTex(hairHex = '#3a2416') {
  return cached(`braidPlaitTex_${hairHex}`, () =>
    canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = hairHex;
      g.fillRect(0, 0, w, h);
      // Alternating diagonal herringbone plait strands & dark weave crevices
      const step = 28;
      for (let y = -step; y < h + step; y += step) {
        g.strokeStyle = 'rgba(84, 54, 36, 0.55)';
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w * 0.55, y + step * 0.65);
        g.moveTo(w, y + step * 0.5);
        g.lineTo(w * 0.45, y + step * 1.15);
        g.stroke();

        g.strokeStyle = 'rgba(22, 12, 6, 0.65)';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, y + 6);
        g.lineTo(w * 0.52, y + step * 0.65 + 6);
        g.moveTo(w, y + step * 0.5 + 6);
        g.lineTo(w * 0.48, y + step * 1.15 + 6);
        g.stroke();
      }
    }, { srgb: true, repeat: [1, 2] })
  );
}

function makeCornHuskDoll() {
  const root = new THREE.Group();
  root.name = 'cornHuskDoll';

  const huskTex = cached('cornHuskDollTex_v2', () =>
    canvasTex(128, 128, (g, w, h) => {
      const rng = createRng(612);
      g.fillStyle = '#e6d8ad';
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 3) {
        g.fillStyle = rng() > 0.45 ? 'rgba(176,148,92,0.24)' : 'rgba(252,244,218,0.26)';
        g.fillRect(x, 0, 1.8, h);
      }
    }, { srgb: true })
  );
  const huskMat = new THREE.MeshStandardMaterial({
    map: huskTex,
    roughness: 0.90,
    side: THREE.DoubleSide,
    vertexColors: true,
  });
  const twineMat = new THREE.MeshStandardMaterial({ color: '#943526', roughness: 0.85 });

  // Pale straw knotted head + twisted top-knot gather above head
  const headGeo = new THREE.SphereGeometry(0.028, 16, 12);
  headGeo.scale(0.92, 1.05, 0.90);
  bakeVertexAO(headGeo, (_x, y) => (y < -0.01 ? 0.78 : 1.0));
  const head = new THREE.Mesh(headGeo, huskMat);
  head.position.set(0, 0.146, 0);
  head.castShadow = true;
  root.add(head);

  const knotGeo = new THREE.ConeGeometry(0.016, 0.028, 8);
  bakeVertexAO(knotGeo, (_x, y) => lerp(0.76, 1.0, clamp01((y + 0.014) / 0.028)));
  const topKnot = new THREE.Mesh(knotGeo, huskMat);
  topKnot.position.set(0, 0.180, 0);
  topKnot.rotation.z = 0.12;
  root.add(topKnot);

  const crownTie = new THREE.Mesh(new THREE.TorusGeometry(0.010, 0.0032, 6, 12), twineMat);
  crownTie.rotation.x = Math.PI * 0.5;
  crownTie.position.set(0, 0.168, 0);
  root.add(crownTie);

  // Twine neck tie + folded husk bodice wrap
  const neckTie = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0045, 6, 14), twineMat);
  neckTie.rotation.x = Math.PI * 0.5;
  neckTie.position.set(0, 0.118, 0);
  root.add(neckTie);

  const bodiceGeo = new THREE.CylinderGeometry(0.016, 0.024, 0.045, 12, 2);
  bakeVertexAO(bodiceGeo, () => 0.94);
  const bodice = new THREE.Mesh(bodiceGeo, huskMat);
  bodice.position.set(0, 0.100, 0);
  root.add(bodice);

  // Tied waist
  const waistTie = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0048, 6, 16), twineMat);
  waistTie.rotation.x = Math.PI * 0.5;
  waistTie.position.set(0, 0.080, 0);
  root.add(waistTie);

  // Layered flared corn-husk skirt: inner core + 9 overlapping flared curved husk strips
  const innerSkirtGeo = new THREE.CylinderGeometry(0.018, 0.044, 0.085, 12, 2);
  bakeVertexAO(innerSkirtGeo, (_x, y) => lerp(0.72, 0.94, clamp01((y + 0.042) / 0.085)));
  const innerSkirt = new THREE.Mesh(innerSkirtGeo, huskMat);
  innerSkirt.position.set(0, 0.042, 0);
  root.add(innerSkirt);

  const stripCount = 9;
  const huskRng = createRng(409);
  for (let i = 0; i < stripCount; i++) {
    const ang = (i / stripCount) * Math.PI * 2 + (huskRng() - 0.5) * 0.18;
    const len = 0.088 + (i % 2) * 0.014;
    const wStrip = 0.028;
    const leafGeo = new THREE.PlaneGeometry(wStrip, len, 2, 4);
    const lp = leafGeo.attributes.position;
    for (let k = 0; k < lp.count; k++) {
      const lx = lp.getX(k);
      const ly = lp.getY(k); // -len/2 .. +len/2
      const f = clamp01((len * 0.5 - ly) / len); // 0 at waist, 1 at skirt hem
      const flareZ = f * f * 0.036 + (i % 2 === 0 ? 0.004 * f : 0);
      const taperX = lerp(0.65, 1.15 - f * 0.25, f);
      lp.setXYZ(k, lx * taperX, ly, flareZ - Math.abs(lx) * 0.18);
    }
    leafGeo.computeVertexNormals();
    bakeVertexAO(leafGeo, (_x, y) => lerp(0.84, 1.04, clamp01((len * 0.5 - y) / len)));

    const petal = new THREE.Mesh(leafGeo, huskMat);
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.080, 0);
    pivot.rotation.y = ang;
    petal.position.set(0, -len * 0.5, 0.019 + (i % 2) * 0.003);
    petal.castShadow = true;
    pivot.add(petal);
    root.add(pivot);
  }

  // Braided husk arms tied at the wrists with twine
  for (const s of [-1, 1]) {
    const armGeo = new THREE.CapsuleGeometry(0.009, 0.044, 6, 10);
    bakeVertexAO(armGeo, () => 0.94);
    const arm = new THREE.Mesh(armGeo, huskMat);
    arm.position.set(s * 0.034, 0.098, 0);
    arm.rotation.z = s * 1.18;
    arm.castShadow = true;
    root.add(arm);

    const wristTie = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0028, 5, 10), twineMat);
    wristTie.position.set(s * 0.054, 0.090, 0);
    wristTie.rotation.y = Math.PI * 0.5;
    root.add(wristTie);
  }

  return root;
}

/**
 * June (7 years old): wraps makeKid() with orange knit hat (#d9672a) + cream pompom,
 * dark-brown fringe (#3a2416) under hat, two short dark-brown braided plaits with orange ties,
 * subtle cheek freckles, small soft nose, soft worried "o" mouth,
 * mustard corduroy overalls (#c99a2e) over cream-and-brown striped long-sleeve, red rubber boots,
 * and a layered corn-husk doll.
 */
export function makeJune(opts = {}) {
  const hairHex = opts.hairColor || '#3a2416';
  const mustardHex = opts.overallsColor || '#c99a2e';
  const hatHex = opts.hatColor || '#d9672a';

  const kid = makeKid({
    hairColor: hairHex,
    skinColor: opts.skinColor || '#f2be96',
    jacketColor: '#ebe0cd',
    cuffColor: '#d9cbb4',
    pantsColor: mustardHex,
    shoeColor: '#9e2620',
    knitSweater: true,
    seed: opts.seed || 707,
  });

  // Scale slightly younger (~0.94 => ~1.28 m + pompom)
  kid.root.scale.setScalar(opts.scale ?? 0.94);

  // 1) Replace torso & sleeve materials with cream-and-brown striped long-sleeve
  const stripedMat = new THREE.MeshStandardMaterial({
    map: getStripedLongSleeveTex('#ebe0cd', '#5e3c28'),
    normalMap: getKnitNormalMap(26, [2, 2]),
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughness: 0.85,
  });
  const stripedTorsoMat = stripedMat.clone();
  stripedTorsoMat.vertexColors = true;

  for (const child of kid.torso.children) {
    if (child.isMesh) child.material = stripedTorsoMat;
  }
  for (const arm of [kid.armL, kid.armR]) {
    for (const c of arm.children) {
      if (c.isMesh) c.material = stripedMat;
    }
    const elbow = arm.children.find((c) => c.isGroup);
    if (elbow) {
      for (const c of elbow.children) {
        if (c.isMesh) c.material = stripedMat;
      }
    }
  }

  // Striped collar band at neck base
  const collarRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.018, 8, 20),
    stripedMat
  );
  collarRing.rotation.x = Math.PI * 0.5;
  collarRing.position.set(0, 0.422, 0.008);
  kid.torso.add(collarRing);

  // 2) Mustard corduroy overalls (#c99a2e, fixed sRGB map + corduroy normal map): pants + bib + straps
  const cordMat = new THREE.MeshStandardMaterial({
    map: getCorduroyColorMapFixed(mustardHex, 42),
    normalMap: getCorduroyNormalMap(42),
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.86,
    vertexColors: true,
  });
  const cordLegMat = new THREE.MeshStandardMaterial({
    map: getCorduroyColorMapFixed(mustardHex, 42),
    normalMap: getCorduroyNormalMap(42),
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.86,
  });
  for (const c of kid.pelvis.children) {
    if (c.isMesh) c.material = cordMat;
  }
  for (const legPart of [kid.legL, kid.shinL, kid.legR, kid.shinR]) {
    for (const c of legPart.children) {
      if (c.isMesh) c.material = cordLegMat;
    }
  }

  // Softly contoured mustard corduroy overall waistband, chest-hugging fabric bib, pocket, straps & buttons
  function makeCurvedTorsoPatchGeo({
    y0, y1, halfSpan0, halfSpan1, centerTheta = 0, thick = 0.012, baseOffset = 0.002,
    nu = 16, nv = 12, edgeRound = 0.16,
  }) {
    const torsoRadius = (y) => {
      const f = clamp01((y - 0.02) / 0.40);
      const env = 0.142 + 0.028 * Math.sin(f * Math.PI);
      return [env * 1.06, env * 0.86];
    };
    const pos = [];
    const uv = [];
    const cols = [];
    const idx = [];

    // 2 layers: outer fabric face (layer 0) and inner face (layer 1) stitched cleanly at perimeter
    for (let layer = 0; layer < 2; layer++) {
      for (let iv = 0; iv <= nv; iv++) {
        const v = iv / nv;
        const y = lerp(y0, y1, v);
        const [rx, rz] = torsoRadius(y);
        const span = lerp(halfSpan0, halfSpan1, v);
        for (let iu = 0; iu <= nu; iu++) {
          const u = (iu / nu) * 2 - 1;
          const theta = centerTheta + u * span;
          const st = Math.sin(theta);
          const ct = Math.cos(theta);
          const bx = rx * st;
          const bz = rz * ct;
          const nx = st / rx;
          const nz = ct / rz;
          const nLen = Math.hypot(nx, nz) || 1;
          const ux = nx / nLen;
          const uz = nz / nLen;

          const edgeU = smooth(clamp01((1.0 - Math.abs(u)) / edgeRound));
          const edgeV = smooth(clamp01(Math.min(v, 1.0 - v) / edgeRound));
          const cushion = edgeU * edgeV;
          const off = layer === 0
            ? baseOffset + thick * (0.25 + 0.75 * cushion)
            : baseOffset * 0.5;

          pos.push(bx + ux * off, y, bz + uz * off);
          uv.push(iu / nu, v);
          const ao = lerp(0.84, 1.0, 0.35 + 0.65 * v) * lerp(0.88, 1.0, cushion);
          cols.push(ao, ao, ao);
        }
      }
    }

    const stride = nu + 1;
    const layerVerts = (nv + 1) * stride;
    // Outer face
    for (let iv = 0; iv < nv; iv++) {
      for (let iu = 0; iu < nu; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, b, d, a, d, c);
      }
    }
    // Inner face (reversed winding)
    for (let iv = 0; iv < nv; iv++) {
      for (let iu = 0; iu < nu; iu++) {
        const a = layerVerts + iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, d, b, a, c, d);
      }
    }
    // Perimeter stitch quads (bottom, top, left, right)
    for (let iu = 0; iu < nu; iu++) {
      const o0 = iu, o1 = iu + 1, i0 = layerVerts + iu, i1 = layerVerts + iu + 1;
      idx.push(o0, i1, o1, o0, i0, i1);
      const top = nv * stride;
      const to0 = top + iu, to1 = top + iu + 1, ti0 = layerVerts + top + iu, ti1 = layerVerts + top + iu + 1;
      idx.push(to0, to1, ti1, to0, ti1, ti0);
    }
    for (let iv = 0; iv < nv; iv++) {
      const lo0 = iv * stride, lo1 = (iv + 1) * stride;
      const li0 = layerVerts + lo0, li1 = layerVerts + lo1;
      idx.push(lo0, lo1, li1, lo0, li1, li0);
      const ro0 = iv * stride + nu, ro1 = (iv + 1) * stride + nu;
      const ri0 = layerVerts + ro0, ri1 = layerVerts + ro1;
      idx.push(ro0, ri1, ro1, ro0, ri0, ri1);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  const waistBand = new THREE.Mesh(
    makeCurvedTorsoPatchGeo({
      y0: 0.015, y1: 0.145, halfSpan0: Math.PI, halfSpan1: Math.PI,
      centerTheta: 0, thick: 0.014, baseOffset: 0.002, nu: 32, nv: 6, edgeRound: 0.08,
    }),
    cordMat
  );
  waistBand.castShadow = true;
  waistBand.receiveShadow = true;
  kid.torso.add(waistBand);

  // Soft curved front & back overall bibs following the torso contour closely
  const frontBib = new THREE.Mesh(
    makeCurvedTorsoPatchGeo({
      y0: 0.120, y1: 0.352, halfSpan0: 0.72, halfSpan1: 0.56,
      centerTheta: 0, thick: 0.013, baseOffset: 0.002, nu: 16, nv: 12, edgeRound: 0.16,
    }),
    cordMat
  );
  frontBib.castShadow = true;
  frontBib.receiveShadow = true;
  kid.torso.add(frontBib);

  const bibPocket = new THREE.Mesh(
    makeCurvedTorsoPatchGeo({
      y0: 0.175, y1: 0.278, halfSpan0: 0.34, halfSpan1: 0.34,
      centerTheta: 0, thick: 0.009, baseOffset: 0.014, nu: 10, nv: 8, edgeRound: 0.18,
    }),
    cordMat
  );
  bibPocket.castShadow = true;
  kid.torso.add(bibPocket);

  const backBib = new THREE.Mesh(
    makeCurvedTorsoPatchGeo({
      y0: 0.120, y1: 0.338, halfSpan0: 0.72, halfSpan1: 0.56,
      centerTheta: Math.PI, thick: 0.012, baseOffset: 0.002, nu: 16, nv: 10, edgeRound: 0.16,
    }),
    cordMat
  );
  backBib.castShadow = true;
  kid.torso.add(backBib);

  // Overalls shoulder straps hugging shoulders + brass overall buttons seated flush on upper bib corners
  const brassBtnMat = new THREE.MeshStandardMaterial({ color: '#c89b3c', roughness: 0.32, metalness: 0.68 });
  const topF = clamp01((0.334 - 0.02) / 0.40);
  const topEnv = 0.142 + 0.028 * Math.sin(topF * Math.PI);
  const topRx = topEnv * 1.06;
  const topRz = topEnv * 0.86;
  for (const s of [-1, 1]) {
    const btnTheta = s * 0.45;
    const bx = topRx * Math.sin(btnTheta);
    const bz = topRz * Math.cos(btnTheta);
    const nVec = new THREE.Vector3(Math.sin(btnTheta) / topRx, 0, Math.cos(btnTheta) / topRz).normalize();

    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx + nVec.x * 0.008, 0.336, bz + nVec.z * 0.008),
      new THREE.Vector3(s * 0.095, 0.422, 0.055),
      new THREE.Vector3(s * 0.092, 0.424, -0.048),
      new THREE.Vector3(bx * 0.96, 0.324, -(bz + 0.008)),
    ]);
    const strapGeo = new THREE.TubeGeometry(strapCurve, 18, 0.016, 8, false);
    const sp = strapGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      // Slightly widen laterally without shifting center
      const px = sp.getX(i);
      const dx = px - s * 0.088;
      sp.setX(i, s * 0.088 + dx * 1.35);
    }
    strapGeo.computeVertexNormals();
    bakeVertexAO(strapGeo, () => 0.96);
    const strap = new THREE.Mesh(strapGeo, cordMat);
    strap.castShadow = true;
    kid.torso.add(strap);

    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.008, 14), brassBtnMat);
    btn.position.set(bx + nVec.x * 0.017, 0.334, bz + nVec.z * 0.017);
    btn.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nVec);
    kid.torso.add(btn);
  }

  // 3) Red rubber boots (hide sneakers, attach sculpted glossy-matte red boots)
  const bootRedMat = new THREE.MeshStandardMaterial({ color: '#a82820', roughness: 0.42, vertexColors: true });
  const bootSoleMat = new THREE.MeshStandardMaterial({ color: '#5c1814', roughness: 0.72 });
  const bootRimMat = new THREE.MeshStandardMaterial({ color: '#e6dfd0', roughness: 0.68 });

  for (const [shin, foot] of [[kid.shinL, kid.footL], [kid.shinR, kid.footR]]) {
    for (const c of foot.children) c.visible = false;

    const bootUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.095, 10, 16), bootRedMat);
    bootUpper.rotation.x = Math.PI * 0.5;
    bootUpper.scale.set(1.06, 1.0, 0.80);
    bootUpper.position.set(0, -0.018, 0.035);
    bakeVertexAO(bootUpper.geometry, () => 0.96);
    bootUpper.castShadow = true;
    foot.add(bootUpper);

    const bootSole = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.102, 8, 14), bootSoleMat);
    bootSole.rotation.x = Math.PI * 0.5;
    bootSole.scale.set(1.10, 1.0, 0.35);
    bootSole.position.set(0, -0.056, 0.036);
    foot.add(bootSole);

    const shaftGeo = new THREE.CylinderGeometry(0.064, 0.058, 0.17, 18, 3);
    bakeVertexAO(shaftGeo, (_x, y) => lerp(0.84, 1.0, clamp01((y + 0.085) / 0.17)));
    const shaft = new THREE.Mesh(shaftGeo, bootRedMat);
    shaft.position.set(0, -0.165, 0);
    shaft.castShadow = true;
    shin.add(shaft);

    const cuffRim = new THREE.Mesh(new THREE.TorusGeometry(0.063, 0.009, 8, 20), bootRimMat);
    cuffRim.rotation.x = Math.PI * 0.5;
    cuffRim.position.set(0, -0.082, 0);
    shin.add(cuffRim);
  }

  // 4) Soft cheek freckles texture + sculpted small soft nose + soft worried "o" mouth
  for (const child of kid.head.children) {
    if (child.isMesh && child.position.y > 0.10 && child.geometry.attributes.position.count > 1000) {
      child.material = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        map: getJuneSkinWithFrecklesMap(opts.skinColor || '#f2be96'),
        roughness: 0.80,
      });
      // Gently sculpt a cute small soft button nose tip on June's face mesh
      const hp = child.geometry.attributes.position;
      for (let i = 0; i < hp.count; i++) {
        const vx = hp.getX(i);
        const vy = hp.getY(i);
        const vz = hp.getZ(i);
        if (vz > 0.08) {
          const nxd = vx / 0.015;
          const nyd = (vy + 0.025) / 0.012;
          const nd2 = nxd * nxd + nyd * nyd;
          if (nd2 < 3.4) {
            const nb = Math.exp(-nd2 * 1.25);
            hp.setZ(i, vz + nb * 0.011);
            hp.setY(i, vy - nb * 0.002);
          }
        }
      }
      hp.needsUpdate = true;
      child.geometry.computeVertexNormals();
    }
  }

  // Replace default rectangular mouth with a soft worried "o" (rounded lips, dark-red inside, hint of teeth)
  const oldMouth = kid.head.children.find(
    (c) => c.isGroup && Math.abs(c.position.y - 0.090) < 0.01 && Math.abs(c.position.z - 0.144) < 0.01
  );
  if (oldMouth) oldMouth.visible = false;

  const juneMouth = new THREE.Group();
  juneMouth.position.set(0, 0.091, 0.145);
  kid.head.add(juneMouth);

  const lipMat = new THREE.MeshStandardMaterial({ color: '#d48270', roughness: 0.64, vertexColors: true });
  const lipGeo = new THREE.TorusGeometry(0.0125, 0.0042, 12, 24);
  lipGeo.scale(1.06, 0.90, 0.66);
  bakeVertexAO(lipGeo, (_x, _y, z) => (z < 0 ? 0.84 : 1.0));
  const lipRing = new THREE.Mesh(lipGeo, lipMat);
  juneMouth.add(lipRing);

  const innerMouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.0125, 16, 12),
    new THREE.MeshStandardMaterial({ color: '#5c181e', roughness: 0.88 })
  );
  innerMouth.scale.set(1.02, 0.88, 0.36);
  innerMouth.position.set(0, 0, -0.0012);
  juneMouth.add(innerMouth);

  const teethHint = new THREE.Mesh(
    new THREE.SphereGeometry(0.0068, 12, 8),
    new THREE.MeshStandardMaterial({ color: '#f2ede2', roughness: 0.36 })
  );
  teethHint.scale.set(1.38, 0.42, 0.35);
  teethHint.position.set(0, 0.0052, 0.0008);
  juneMouth.add(teethHint);

  const closedSmileLine = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0024, 0.022, 6, 10),
    new THREE.MeshStandardMaterial({ color: '#6e2824', roughness: 0.78 })
  );
  closedSmileLine.rotation.z = Math.PI * 0.5;
  closedSmileLine.position.set(0, 0, 0.001);
  closedSmileLine.visible = false;
  juneMouth.add(closedSmileLine);

  const origSetFace = kid.setFace;
  kid.setFace = function (faceOpts = {}) {
    origSetFace(faceOpts);
    if (oldMouth) oldMouth.visible = false;
    const m = faceOpts.mouth ?? 'closed';
    if (m === 'open') {
      juneMouth.scale.set(1.06, 1.04, 1.0);
      lipRing.visible = true;
      innerMouth.visible = true;
      teethHint.visible = true;
      closedSmileLine.visible = false;
    } else if (m === 'o') {
      juneMouth.scale.set(0.84, 0.80, 1.0);
      lipRing.visible = true;
      innerMouth.visible = true;
      teethHint.visible = true;
      closedSmileLine.visible = false;
    } else {
      juneMouth.scale.set(1.0, 1.0, 1.0);
      lipRing.visible = false;
      innerMouth.visible = false;
      teethHint.visible = false;
      closedSmileLine.visible = true;
    }
  };

  // 5) Dark-brown (#3a2416) fringe under a smaller orange (#d9672a) knit hat + two tapered braided plaits
  const oldHairGroup = kid.head.children.find((c) => c.isGroup && Math.abs(c.position.y - 0.168) < 0.01);
  if (oldHairGroup) oldHairGroup.visible = false;

  const juneHairMat = new THREE.MeshStandardMaterial({
    color: hairHex,
    roughness: 0.48,
    vertexColors: true,
  });
  const juneHairGroup = new THREE.Group();
  juneHairGroup.position.set(0, 0.168, 0);
  kid.head.add(juneHairGroup);

  // Inner scalp cap hugging crown/back/sides inside the hat, stopping above forehead bangs
  const jCapGeo = new THREE.SphereGeometry(0.169, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.68);
  const jcPos = jCapGeo.attributes.position;
  for (let i = 0; i < jcPos.count; i++) {
    const vx = jcPos.getX(i);
    const vy = jcPos.getY(i);
    const vz = jcPos.getZ(i);
    const polar = Math.acos(Math.max(-1, Math.min(1, vy / 0.169)));
    const azim = Math.atan2(vx, vz);
    const nz = Math.cos(azim);
    const backness = smooth(clamp01((-nz - 0.10) / 0.55));
    const maxP = lerp(0.92, 2.05, backness);
    const newP = clamp01(polar / (Math.PI * 0.68)) * maxP;
    const sp = Math.sin(newP);
    jcPos.setXYZ(
      i,
      0.169 * sp * Math.sin(azim) * 1.04,
      0.169 * Math.cos(newP) * 0.98,
      0.169 * sp * Math.cos(azim) * 1.02
    );
  }
  jCapGeo.computeVertexNormals();
  bakeVertexAO(jCapGeo, (_x, y) => lerp(0.84, 1.02, clamp01((y + 0.12) / 0.28)));
  juneHairGroup.add(new THREE.Mesh(jCapGeo, juneHairMat));

  // Sculpted dark-brown fringe locks emerging from under the hat brim onto upper forehead
  const fringeSpecs = [
    [-0.125, 0.088, -0.05], [-0.098, 0.076, -0.04], [-0.070, 0.070, -0.03],
    [-0.042, 0.068, -0.02], [-0.015, 0.072, -0.01], [0.014, 0.076, 0.01],
    [0.042, 0.070, 0.02], [0.070, 0.070, 0.03], [0.098, 0.076, 0.04],
    [0.125, 0.088, 0.05],
  ];
  for (const [fx, endY, twist] of fringeSpecs) {
    const zBase = Math.sqrt(Math.max(0.01, 0.166 * 0.166 - fx * fx * 0.85));
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(fx * 0.88, 0.125, zBase * 0.84),
      new THREE.Vector3(fx * 0.96, 0.104, zBase + 0.012),
      new THREE.Vector3(fx + twist * 0.16, endY, zBase + 0.008),
    ]);
    const lockGeo = new THREE.TubeGeometry(curve, 10, 0.0145, 8, false);
    const lp = lockGeo.attributes.position;
    for (let k = 0; k < lp.count; k++) {
      // Taper slightly toward forehead tip
      const py = lp.getY(k);
      if (py < 0.095) {
        const taper = clamp01((py - endY) / (0.095 - endY));
        lp.setZ(k, lp.getZ(k) - (1 - taper) * 0.004);
      }
    }
    lockGeo.computeVertexNormals();
    bakeVertexAO(lockGeo, (_x, y) => lerp(0.84, 1.06, clamp01((y - 0.065) / 0.06)));
    const lock = new THREE.Mesh(lockGeo, juneHairMat);
    lock.castShadow = true;
    juneHairGroup.add(lock);
  }

  // Side temple sweeps tucking behind ears toward braids
  for (const s of [-1, 1]) {
    const sideCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.145, 0.092, 0.072),
      new THREE.Vector3(s * 0.168, 0.036, 0.042),
      new THREE.Vector3(s * 0.160, -0.025, 0.016),
    ]);
    const sideGeo = new THREE.TubeGeometry(sideCurve, 10, 0.016, 8, false);
    bakeVertexAO(sideGeo, () => 0.94);
    juneHairGroup.add(new THREE.Mesh(sideGeo, juneHairMat));
  }

  // Smaller orange ribbed knit hat (#d9672a) sitting neatly on crown so fringe & forehead read clearly
  const hatMat = new THREE.MeshStandardMaterial({
    color: hatHex,
    normalMap: getKnitNormalMap(34, [3, 2]),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.84,
    vertexColors: true,
  });
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.248, -0.026);
  hatGroup.rotation.x = -0.30;
  kid.head.add(hatGroup);

  const hatDomeGeo = new THREE.SphereGeometry(0.178, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.54);
  hatDomeGeo.scale(1.06, 0.96, 1.04);
  bakeVertexAO(hatDomeGeo, (_x, y) => lerp(0.86, 1.05, clamp01(y / 0.16)));
  const hatDome = new THREE.Mesh(hatDomeGeo, hatMat);
  hatDome.castShadow = true;
  hatGroup.add(hatDome);

  const hatBrimGeo = new THREE.TorusGeometry(0.176, 0.026, 12, 32);
  hatBrimGeo.scale(1.06, 1.04, 1.0);
  bakeVertexAO(hatBrimGeo, (_x, _y, z) => (z < 0 ? 0.88 : 1.0));
  const hatBrim = new THREE.Mesh(hatBrimGeo, hatMat);
  hatBrim.rotation.x = Math.PI * 0.5;
  hatBrim.position.set(0, 0.014, 0.002);
  hatBrim.castShadow = true;
  hatGroup.add(hatBrim);

  // Cream pompom proportional to the smaller hat
  const pomGroup = new THREE.Group();
  pomGroup.position.set(0, 0.196, -0.012);
  pomGroup.scale.setScalar(0.86);
  hatGroup.add(pomGroup);
  const pomMat = new THREE.MeshStandardMaterial({
    color: '#efe6d2',
    normalMap: getKnitNormalMap(20, [2, 2]),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.90,
    vertexColors: true,
  });
  const pomRng = createRng(509);
  const pomCoreGeo = new THREE.SphereGeometry(0.058, 18, 14);
  bakeVertexAO(pomCoreGeo, (_x, y) => lerp(0.76, 1.04, clamp01((y + 0.058) / 0.116)));
  const pomCore = new THREE.Mesh(pomCoreGeo, pomMat);
  pomCore.castShadow = true;
  pomGroup.add(pomCore);
  for (let pi = 0; pi < 14; pi++) {
    const phi = Math.acos(1 - 2 * ((pi + 0.5) / 14));
    const theta = pi * 2.39996;
    const tuftGeo = new THREE.SphereGeometry(0.024 + pomRng() * 0.007, 10, 8);
    bakeVertexAO(tuftGeo, () => lerp(0.86, 1.04, phi < 1.5 ? 1 : 0.3));
    const tuft = new THREE.Mesh(tuftGeo, pomMat);
    tuft.position.set(
      Math.sin(phi) * Math.cos(theta) * 0.042,
      Math.cos(phi) * 0.042,
      Math.sin(phi) * Math.sin(theta) * 0.042
    );
    pomGroup.add(tuft);
  }

  // Two short dark-brown (#3a2416) tapered braided plaits with interlocking herringbone weave & small orange ties
  const braidMat = new THREE.MeshStandardMaterial({
    map: getBraidPlaitTex(hairHex),
    roughness: 0.48,
    vertexColors: true,
  });
  const bandMat = new THREE.MeshStandardMaterial({ color: hatHex, roughness: 0.72 });
  for (const s of [-1, 1]) {
    const braid = new THREE.Group();
    braid.position.set(s * 0.158, 0.132, 0.018);
    braid.rotation.set(-0.14, s * 0.08, s * 0.10);
    kid.head.add(braid);

    const segCount = 11;
    for (let k = 0; k < segCount; k++) {
      const f = k / (segCount - 1);
      const isLeftStrand = k % 2 === 0;
      const sideSign = isLeftStrand ? -1 : 1;
      const sc = lerp(1.0, 0.46, f);
      const podGeo = new THREE.CapsuleGeometry(0.0115 * sc, 0.020 * sc, 6, 10);
      podGeo.scale(1.12, 1.0, 0.78);
      bakeVertexAO(podGeo, (_x, y) => lerp(0.86, 1.06, clamp01((y + 0.015) / 0.03)));
      const pod = new THREE.Mesh(podGeo, braidMat);
      pod.position.set(sideSign * 0.0065 * sc, -k * 0.013, k * 0.0018);
      pod.rotation.set(0.08, 0, sideSign * 0.62);
      pod.castShadow = true;
      braid.add(pod);
    }
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0038, 8, 16), bandMat);
    tie.rotation.x = Math.PI * 0.5;
    tie.position.set(0, -0.138, 0.019);
    braid.add(tie);

    const tipGeo = new THREE.ConeGeometry(0.011, 0.036, 10);
    tipGeo.rotateX(Math.PI);
    bakeVertexAO(tipGeo, () => 0.90);
    const tip = new THREE.Mesh(tipGeo, braidMat);
    tip.position.set(0, -0.158, 0.022);
    tip.castShadow = true;
    braid.add(tip);
  }

  // 5) Small corn-husk doll held in one hand (default: handL)
  const doll = makeCornHuskDoll();
  const dollHand = opts.dollHand === 'R' ? kid.handR : kid.handL;
  doll.position.set(0, -0.042, -0.022);
  doll.rotation.set(0.32, 0.15, 0);
  dollHand.add(doll);

  // Helper to shape June's pointing hand cleanly (straight extended index finger, others curled into palm -Z)
  function setPointingHand(hand = kid.handR, enabled = true) {
    if (!hand || hand.children.length < 6) return;
    hand.children[1].rotation.x = enabled ? 0.04 : -0.34;
    hand.children[1].position.y = enabled ? -0.068 : -0.056;
    hand.children[1].position.z = enabled ? 0.002 : -0.004;
    hand.children[1].scale.set(1.0, enabled ? 1.32 : 1.0, 1.0);
    for (let i = 2; i <= 4; i++) {
      hand.children[i].rotation.x = enabled ? 1.12 : -0.34;
      hand.children[i].position.z = enabled ? -0.014 : -0.005;
    }
    hand.children[5].rotation.x = enabled ? 0.55 : -0.28;
  }

  return { ...kid, doll, setPointingHand };
}

// ---------- 5. makeScarecrow(opts) ----------
function getPlaidFlannelTex(baseHex = '#8c4e28', stripeHex = '#2a221c', accentHex = '#c29248') {
  return cached(`scarecrowPlaid_v2_${baseHex}_${stripeHex}_${accentHex}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(418);
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < w; i += 32) {
        g.fillStyle = stripeHex;
        g.globalAlpha = 0.44;
        g.fillRect(i, 0, 8, h);
        g.fillRect(0, i, w, 8);
        g.fillStyle = accentHex;
        g.globalAlpha = 0.36;
        g.fillRect(i + 16, 0, 3.5, h);
        g.fillRect(0, i + 16, w, 3.5);
      }
      g.globalAlpha = 1;
      // Contrasting sewn-on denim/canvas patches with stitched borders
      const patches = [[28, 46, 56, 52, '#6c7c8e'], [146, 132, 58, 52, '#bda478']];
      for (const [px, py, pw, ph, col] of patches) {
        g.fillStyle = col;
        g.fillRect(px, py, pw, ph);
        g.strokeStyle = '#201610';
        g.lineWidth = 2.4;
        g.setLineDash([5, 4]);
        g.strokeRect(px + 2, py + 2, pw - 4, ph - 4);
        g.setLineDash([]);
      }
      for (let i = 0; i < 600; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(255,245,220,0.06)' : 'rgba(20,16,12,0.08)';
        g.fillRect(rng() * w, rng() * h, 2, 2);
      }
    }, { srgb: true, repeat: [1.6, 1.6] })
  );
}

function getStrawHatTex() {
  return cached('strawHatTex_v1', () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(634);
      g.fillStyle = '#c4a664';
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 7) {
        g.fillStyle = rng() > 0.5 ? 'rgba(130,98,46,0.28)' : 'rgba(232,208,144,0.22)';
        g.fillRect(0, y, w, 3.5);
      }
      for (let x = 0; x < w; x += 12) {
        g.fillStyle = 'rgba(110,82,36,0.16)';
        g.fillRect(x, 0, 2, h);
      }
    }, { srgb: true, repeat: [2, 2] })
  );
}

function addStrawTufts(parent, count, radius, len, dirVec, seed = 1, colorHex = '#d8b462') {
  const rng = createRng(seed);
  const strawMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  const baseQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirVec.clone().normalize());
  const g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rng() * 0.4;
    const r = radius * (0.28 + rng() * 0.72);
    const bladeLen = len * (0.78 + rng() * 0.52);
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.013, bladeLen, 4), strawMat);
    blade.position.set(Math.cos(a) * r, bladeLen * 0.45, Math.sin(a) * r);
    blade.rotation.set((rng() - 0.5) * 0.65, a, (rng() - 0.5) * 0.65);
    blade.castShadow = true;
    g.add(blade);
  }
  g.quaternion.copy(baseQuat);
  parent.add(g);
}

/**
 * Scarecrow on wooden cross post: burlap-sack head with weave, stitched X eyes & line mouth,
 * floppy straw hat, patched plaid shirt with draped sleeves, straw tufts at cuffs/collar/hem.
 */
export function makeScarecrow(opts = {}) {
  const seed = opts.seed ?? 101;
  const rng = createRng(seed);
  const root = new THREE.Group();
  root.name = 'scarecrow';

  const woodMat = new THREE.MeshStandardMaterial({ map: getWoodTexture('#453324'), roughness: 0.92 });
  const burlapMat = new THREE.MeshStandardMaterial({
    map: getBurlapTex('#b39566', '#7b613c'),
    normalMap: getBurlapNormalMap(),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.92,
    vertexColors: true,
  });
  const stitchMat = new THREE.MeshStandardMaterial({ color: '#1b1512', roughness: 0.88 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#8c744c', roughness: 0.92 });

  const palettes = [
    ['#9c542c', '#261e1a', '#d4a656'],
    ['#546244', '#22241c', '#b48a46'],
    ['#7c322a', '#201818', '#be8e44'],
  ];
  const [pA, pB, pC] = opts.shirtPalette ?? palettes[seed % palettes.length];
  const shirtMat = new THREE.MeshStandardMaterial({
    map: getPlaidFlannelTex(pA, pB, pC),
    normalMap: getKnitNormalMap(18, [2, 2]),
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughness: 0.86,
    vertexColors: true,
    side: THREE.DoubleSide,
  });

  // Wooden cross post (~2.32 m tall so scarecrow rises cleanly above the corn, subtle organic lean)
  const postGroup = new THREE.Group();
  postGroup.rotation.z = (rng() - 0.5) * 0.05;
  postGroup.rotation.x = (rng() - 0.5) * 0.04;
  root.add(postGroup);

  const postLift = opts.postLift ?? 0;
  const postH = 2.30 + postLift;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, postH, 8), woodMat);
  post.position.y = postH * 0.5;
  post.castShadow = true;
  post.receiveShadow = true;
  postGroup.add(post);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = postLift;
  postGroup.add(bodyGroup);

  const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 1.44, 8), woodMat);
  crossBar.rotation.z = Math.PI * 0.5;
  crossBar.position.set(0, 1.76, 0);
  crossBar.castShadow = true;
  bodyGroup.add(crossBar);

  // Draped patched plaid shirt hanging loosely from crossbeam
  const torsoGeo = new THREE.CylinderGeometry(0.18, 0.27, 0.86, 20, 6, true);
  const tp = torsoGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    let x = tp.getX(i);
    let y = tp.getY(i);
    let z = tp.getZ(i);
    const waistCinched = Math.exp(-Math.pow((y + 0.14) / 0.12, 2));
    const fold = 1.0 + 0.08 * Math.sin(Math.atan2(z, x) * 6);
    x *= (1.0 - 0.26 * waistCinched) * fold * 1.12;
    z *= (1.0 - 0.26 * waistCinched) * fold * 0.72;
    tp.setXYZ(i, x, y, z);
  }
  torsoGeo.computeVertexNormals();
  bakeVertexAO(torsoGeo, (_x, y) => {
    const f = clamp01((y + 0.43) / 0.86);
    return lerp(0.70, 0.96, smooth(f)) * (Math.abs(y + 0.14) < 0.08 ? 0.78 : 1.0);
  });
  const shirtBody = new THREE.Mesh(torsoGeo, shirtMat);
  shirtBody.position.set(0, 1.44, 0);
  shirtBody.castShadow = true;
  shirtBody.receiveShadow = true;
  bodyGroup.add(shirtBody);

  // Waist rope cinching the shirt + straw tufts out the collar & hem
  const waistRope = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.016, 8, 20), ropeMat);
  waistRope.rotation.x = Math.PI * 0.5;
  waistRope.scale.set(1.06, 0.74, 1.0);
  waistRope.position.set(0, 1.30, 0);
  bodyGroup.add(waistRope);

  // Softly draped patched plaid shirt sleeves along the crossbeam (sagging underneath, gathered at rope cuffs, bushy straw tufts)
  for (const s of [-1, 1]) {
    const sleeveLen = 0.62;
    const sleeveGeo = new THREE.CylinderGeometry(0.064, 0.118, sleeveLen, 18, 12, true);
    // Orient cylinder along +X * s directly so gravity sag (-Y) and gather folds work symmetrically on both arms
    sleeveGeo.rotateZ(-s * Math.PI * 0.5);
    const sp = sleeveGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const px = sp.getX(i); // -sleeveLen/2 (shoulder) .. +sleeveLen/2 (cuff) when s=+1
      let py = sp.getY(i);
      let pz = sp.getZ(i);
      const u = clamp01((px * s + sleeveLen * 0.5) / sleeveLen); // 0 = shoulder, 1 = cuff end
      const ang = Math.atan2(py, pz);
      const cinch = Math.exp(-Math.pow((u - 0.90) / 0.07, 2));
      const sag = Math.sin(u * Math.PI * 0.88) * 0.055;
      const drapeFold = 1.0 + 0.11 * Math.sin(ang * 5 + u * 4.5) + 0.06 * Math.sin(u * Math.PI * 6);
      const rScale = (1.0 - 0.28 * cinch) * drapeFold;
      py *= rScale;
      pz *= rScale * 0.88;
      // Hang downward under the crossbeam on both sides (top hugs crossbar, underside drapes softly)
      if (py < 0) py -= sag * 1.15;
      else py -= sag * 0.25;
      sp.setXYZ(i, px, py, pz);
    }
    sleeveGeo.computeVertexNormals();
    bakeVertexAO(sleeveGeo, (px, py) => {
      const u = clamp01((px * s + sleeveLen * 0.5) / sleeveLen);
      const cinchAo = Math.abs(u - 0.90) < 0.06 ? 0.74 : 1.0;
      const underAo = py < -0.02 ? 0.78 : 1.0;
      return cinchAo * underAo * 0.95;
    });
    const sleeve = new THREE.Mesh(sleeveGeo, shirtMat);
    sleeve.position.set(s * 0.42, 1.75, 0);
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    bodyGroup.add(sleeve);

    const cuffTie = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.013, 6, 14), ropeMat);
    cuffTie.rotation.y = Math.PI * 0.5;
    cuffTie.position.set(s * 0.68, 1.73, 0);
    bodyGroup.add(cuffTie);

    const cuffHolder = new THREE.Group();
    cuffHolder.position.set(s * 0.71, 1.73, 0);
    addStrawTufts(cuffHolder, 18, 0.048, 0.25, new THREE.Vector3(s, -0.22, 0), seed + s * 17, '#dec072');
    bodyGroup.add(cuffHolder);
  }

  const collarHolder = new THREE.Group();
  collarHolder.position.set(0, 1.85, 0);
  addStrawTufts(collarHolder, 14, 0.075, 0.15, new THREE.Vector3(0, 1, 0.15), seed + 31);
  bodyGroup.add(collarHolder);

  const hemHolder = new THREE.Group();
  hemHolder.position.set(0, 1.04, 0);
  addStrawTufts(hemHolder, 16, 0.17, 0.18, new THREE.Vector3(0, -1, 0.08), seed + 47);
  bodyGroup.add(hemHolder);

  // Burlap-sack head tied at neck + stitched X eyes + stitched line mouth + floppy straw hat
  const head = new THREE.Group();
  head.position.set(0, 2.05, 0.01);
  head.rotation.set(0.04, (rng() - 0.5) * 0.16, (rng() - 0.5) * 0.14);
  bodyGroup.add(head);

  const sackGeo = new THREE.SphereGeometry(0.165, 28, 22);
  const sPos = sackGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    let x = sPos.getX(i) * 0.94;
    let y = sPos.getY(i) * 1.10;
    let z = sPos.getZ(i) * 0.94;
    // Slight crumpled burlap sack ears/corners at upper sides
    if (y > 0.08) {
      const bump = Math.exp(-Math.pow((Math.abs(x) - 0.09) / 0.05, 2));
      y += bump * 0.018;
    }
    if (y < -0.10) {
      x *= 0.65;
      z *= 0.65;
    }
    sPos.setXYZ(i, x, y, z);
  }
  sackGeo.computeVertexNormals();
  bakeVertexAO(sackGeo, (_x, y) => lerp(0.68, 1.0, smooth(clamp01((y + 0.18) / 0.34))));
  const sackMesh = new THREE.Mesh(sackGeo, burlapMat);
  sackMesh.castShadow = true;
  head.add(sackMesh);

  const neckRope = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 8, 16), ropeMat);
  neckRope.rotation.x = Math.PI * 0.5;
  neckRope.position.set(0, -0.155, 0);
  head.add(neckRope);

  // Stitched X eyes
  for (const s of [-1, 1]) {
    const ex = s * 0.054;
    const ey = 0.032;
    const ez = 0.144;
    for (const d of [-1, 1]) {
      const xCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ex - 0.022, ey - d * 0.022, ez - 0.008),
        new THREE.Vector3(ex, ey, ez + 0.006),
        new THREE.Vector3(ex + 0.022, ey + d * 0.022, ez - 0.008),
      ]);
      head.add(new THREE.Mesh(new THREE.TubeGeometry(xCurve, 8, 0.0055, 6, false), stitchMat));
    }
  }

  // Stitched line mouth with vertical cross-stitches
  const mPts = [];
  for (let i = 0; i <= 8; i++) {
    const u = (i / 8) * 2 - 1;
    mPts.push(new THREE.Vector3(u * 0.068, -0.048 + Math.sin(u * 2.2) * 0.005, 0.148 - u * u * 0.018));
  }
  const mCurve = new THREE.CatmullRomCurve3(mPts);
  head.add(new THREE.Mesh(new THREE.TubeGeometry(mCurve, 14, 0.0048, 6, false), stitchMat));
  for (let i = 1; i <= 5; i++) {
    const p = mCurve.getPoint(i / 6);
    const tick = new THREE.Mesh(new THREE.CapsuleGeometry(0.0036, 0.018, 4, 6), stitchMat);
    tick.position.copy(p);
    tick.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.16;
    head.add(tick);
  }

  // Floppy straw hat
  const hatMat = new THREE.MeshStandardMaterial({
    map: getStrawHatTex(),
    roughness: 0.90,
    side: THREE.DoubleSide,
    vertexColors: true,
  });
  const hat = new THREE.Group();
  hat.position.set(0, 0.125, -0.005);
  hat.rotation.set(-0.10, 0, (rng() - 0.5) * 0.16);
  head.add(hat);

  const hatCrownGeo = new THREE.CylinderGeometry(0.125, 0.155, 0.14, 20, 3);
  bakeVertexAO(hatCrownGeo, (_x, y) => lerp(0.76, 1.0, clamp01((y + 0.07) / 0.14)));
  const hatCrown = new THREE.Mesh(hatCrownGeo, hatMat);
  hatCrown.position.y = 0.07;
  hatCrown.castShadow = true;
  hat.add(hatCrown);

  const hatBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.152, 0.156, 0.032, 20),
    new THREE.MeshStandardMaterial({ color: '#3b2920', roughness: 0.88 })
  );
  hatBand.position.y = 0.020;
  hat.add(hatBand);

  const brimGeo = new THREE.RingGeometry(0.142, 0.34, 28, 3);
  brimGeo.rotateX(-Math.PI * 0.5);
  const brPos = brimGeo.attributes.position;
  for (let i = 0; i < brPos.count; i++) {
    const bx = brPos.getX(i);
    const bz = brPos.getZ(i);
    const r = Math.hypot(bx, bz);
    const ang = Math.atan2(bz, bx);
    const floppy = clamp01((r - 0.15) / 0.19);
    brPos.setY(i, Math.sin(ang * 3 + seed) * 0.042 * floppy - 0.032 * floppy * floppy);
  }
  brimGeo.computeVertexNormals();
  bakeVertexAO(brimGeo, (x, _y, z) => lerp(0.76, 1.02, clamp01((Math.hypot(x, z) - 0.14) / 0.18)));
  const brim = new THREE.Mesh(brimGeo, hatMat);
  brim.castShadow = true;
  hat.add(brim);

  return { root, head, postGroup };
}

// ---------- 6. makeFourth(opts) ----------
function applyLowFog(mat, fogScale = 0.12) {
  if (!mat || mat.userData._customFogApplied) return mat;
  mat.userData._customFogApplied = true;
  const prevCompile = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey;
  mat.customProgramCacheKey = function () {
    return (prevKey ? prevKey.call(this) : '') + `|fourthLowFog_${fogScale.toFixed(2)}`;
  };
  mat.onBeforeCompile = function (shader, renderer) {
    if (prevCompile) prevCompile.call(this, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <fog_pars_vertex>',
        `#include <fog_pars_vertex>
        #ifdef USE_FOG
          varying vec3 vFourthFogViewPos;
        #endif`
      )
      .replace(
        '#include <fog_vertex>',
        `#include <fog_vertex>
        #ifdef USE_FOG
          vFourthFogViewPos = mvPosition.xyz;
        #endif`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <fog_pars_fragment>',
        `#include <fog_pars_fragment>
        #ifdef USE_FOG
          varying vec3 vFourthFogViewPos;
        #endif`
      )
      .replace(
        '#include <fog_fragment>',
        `#ifdef USE_FOG
          float dist = length(vFourthFogViewPos);
          float dNorm = max(0.0, dist - 20.0) / 165.0;
          float rawFog = 1.0 - exp(-1.15 * dNorm - 1.15 * dNorm * dNorm);
          vec3 warmHaze = vec3(0.81, 0.38, 0.20);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, warmHaze, rawFog * ${fogScale.toFixed(3)});
        #endif`
      );
  };
  mat.needsUpdate = true;
  return mat;
}

/**
 * The Fourth (~30% taller than scarecrow 3: ~3.02 m tall, thin, NO post, standing on its own legs):
 * long near-black coat to below the knees, black wide-brim hat, black gloves, pale burlap face
 * with wide stitched grin & button eyes readable at phone size, long arms hanging to the knees,
 * head tilted ~20 degrees, low fog influence so it stays a dark silhouette against bright haze.
 */
export function makeFourth(opts = {}) {
  const root = new THREE.Group();
  root.name = 'fourth';

  const coatMat = applyLowFog(new THREE.MeshStandardMaterial({
    color: '#08080a',
    normalMap: getKnitNormalMap(18, [2, 2]),
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughness: 0.86,
    vertexColors: true,
    side: THREE.DoubleSide,
  }), 0.10);
  const trouserMat = applyLowFog(new THREE.MeshStandardMaterial({ color: '#070709', roughness: 0.88 }), 0.10);
  const bootMat = applyLowFog(new THREE.MeshStandardMaterial({ color: '#060608', roughness: 0.76 }), 0.10);
  const gloveMat = applyLowFog(new THREE.MeshStandardMaterial({ color: '#070709', roughness: 0.80 }), 0.10);
  const burlapMat = applyLowFog(new THREE.MeshStandardMaterial({
    map: getBurlapTex('#d4c2a0', '#948060'),
    normalMap: getBurlapNormalMap(),
    normalScale: new THREE.Vector2(0.45, 0.45),
    emissive: '#30281e',
    emissiveIntensity: 0.24,
    roughness: 0.88,
    vertexColors: true,
  }), 0.08);
  const buttonMat = applyLowFog(new THREE.MeshStandardMaterial({ color: '#040406', roughness: 0.22, metalness: 0.15 }), 0.05);
  const stitchMat = applyLowFog(new THREE.MeshStandardMaterial({ color: '#050404', roughness: 0.90 }), 0.05);
  const hatMat = applyLowFog(new THREE.MeshStandardMaterial({ color: '#070709', roughness: 0.85, vertexColors: true, side: THREE.DoubleSide }), 0.10);

  // Tall thin legs standing on ground (pelvis y = 1.44 m -> ~3.02 m total height, ~30% taller than scarecrow 3)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 1.44, 0);
  root.add(pelvis);

  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 1.42, 12), trouserMat);
    leg.position.set(s * 0.095, -0.71, 0);
    leg.castShadow = true;
    leg.receiveShadow = true;
    pelvis.add(leg);

    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.14, 8, 12), bootMat);
    boot.rotation.x = Math.PI * 0.5;
    boot.scale.set(0.95, 1.0, 0.65);
    boot.position.set(s * 0.095, -1.41, 0.05);
    boot.castShadow = true;
    pelvis.add(boot);
  }

  // Tall narrow torso + long flaring black coat reaching below knees (y = 0.56..2.42 m)
  const torso = new THREE.Group();
  pelvis.add(torso);

  const coatPts = [
    new THREE.Vector2(0.064, 0.98),
    new THREE.Vector2(0.148, 0.90),
    new THREE.Vector2(0.130, 0.58),
    new THREE.Vector2(0.120, 0.24),
    new THREE.Vector2(0.162, -0.16),
    new THREE.Vector2(0.214, -0.58),
    new THREE.Vector2(0.248, -0.88),
  ];
  const coatGeo = new THREE.LatheGeometry(coatPts, 30);
  const cp = coatGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i);
    const y = cp.getY(i);
    const z = cp.getZ(i);
    const drape = clamp01((0.30 - y) / 1.18);
    const ang = Math.atan2(z, x);
    const fold = 1.0 + drape * (0.09 * Math.sin(ang * 7) + 0.05 * Math.cos(ang * 11));
    cp.setXYZ(i, x * 0.98 * fold, y, z * 0.68 * fold);
  }
  coatGeo.computeVertexNormals();
  bakeVertexAO(coatGeo, (_x, y) => {
    const collarAo = y > 0.80 ? lerp(1.0, 0.72, clamp01((y - 0.80) / 0.16)) : 1.0;
    const hemAo = y < -0.55 ? lerp(1.0, 0.78, clamp01((-0.55 - y) / 0.30)) : 1.0;
    return collarAo * hemAo;
  });
  const coatMesh = new THREE.Mesh(coatGeo, coatMat);
  coatMesh.castShadow = true;
  coatMesh.receiveShadow = true;
  torso.add(coatMesh);

  // Turned-up high black coat collar
  const collarGeo = new THREE.CylinderGeometry(0.098, 0.084, 0.12, 20, 1, true, 0.35, Math.PI * 2 - 0.70);
  bakeVertexAO(collarGeo, () => 0.82);
  const coatCollar = new THREE.Mesh(collarGeo, coatMat);
  coatCollar.position.set(0, 0.98, -0.006);
  torso.add(coatCollar);

  // Long thin arms hanging straight & stiffly down to the knees (y_local ~ -0.72) + long black gloved fingers
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.164, 0.88, 0);
    arm.rotation.z = s * 0.065;
    torso.add(arm);

    const sleeveLen = 1.34;
    const sleeveGeo = new THREE.CylinderGeometry(0.038, 0.030, sleeveLen, 12, 3);
    bakeVertexAO(sleeveGeo, (_x, y) => lerp(0.78, 1.0, clamp01((y + sleeveLen * 0.5) / sleeveLen)));
    const sleeve = new THREE.Mesh(sleeveGeo, coatMat);
    sleeve.position.y = -sleeveLen * 0.5;
    sleeve.castShadow = true;
    arm.add(sleeve);

    // Black gloved wrist + 5 gaunt long thin splayed black fingers reaching knee level
    const hand = new THREE.Group();
    hand.position.set(0, -sleeveLen, 0);
    arm.add(hand);

    const wrist = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.052, 6, 10), gloveMat);
    wrist.position.y = -0.026;
    hand.add(wrist);

    const fSpecs = [
      [-0.022, 0.185, -0.20],
      [-0.008, 0.215, -0.07],
      [0.007, 0.210, 0.06],
      [0.020, 0.175, 0.18],
      [-0.032, 0.135, -0.42],
    ];
    for (const [fx, fLen, spread] of fSpecs) {
      const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.0048, 0.0022, fLen, 6), gloveMat);
      finger.position.set(fx * s, -0.048 - fLen * 0.45, 0.006);
      finger.rotation.set(0.14, 0, spread * s);
      finger.castShadow = true;
      hand.add(finger);
    }
  }

  // Long thin burlap neck + head tilted ~20 degrees (0.35 rad)
  const head = new THREE.Group();
  head.position.set(0, 1.00, 0.01);
  head.rotation.z = opts.headTilt ?? 0.35; // ~20 degrees eerie tilt
  torso.add(head);

  const neckGeo = new THREE.CylinderGeometry(0.034, 0.042, 0.15, 14);
  bakeVertexAO(neckGeo, (_x, y) => lerp(0.68, 0.88, clamp01((y + 0.075) / 0.15)));
  const neck = new THREE.Mesh(neckGeo, burlapMat);
  neck.position.y = 0.075;
  neck.castShadow = true;
  head.add(neck);

  // Elongated burlap head sack (~0.38 m tall => total height ~3.02 m)
  const sackGeo = new THREE.SphereGeometry(0.162, 28, 22);
  sackGeo.scale(0.86, 1.24, 0.88);
  bakeVertexAO(sackGeo, (_x, y) => {
    const chinAo = lerp(0.74, 1.0, smooth(clamp01((y + 0.19) / 0.36)));
    const browAo = y > 0.08 ? lerp(1.0, 0.80, clamp01((y - 0.08) / 0.10)) : 1.0;
    return chinAo * browAo;
  });
  const sackHead = new THREE.Mesh(sackGeo, burlapMat);
  sackHead.position.set(0, 0.280, 0);
  sackHead.castShadow = true;
  head.add(sackHead);

  // Two crisp black button eyes readable at phone size
  for (const s of [-1, 1]) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 16), buttonMat);
    btn.rotation.x = Math.PI * 0.5;
    btn.rotation.z = s * 0.12;
    btn.position.set(s * 0.050, 0.318, 0.136);
    head.add(btn);
  }

  // Very wide bold stitched grin curving high into the burlap cheeks, readable at phone size
  const grinPts = [];
  for (let i = 0; i <= 18; i++) {
    const u = (i / 18) * 2 - 1;
    const gx = u * 0.118;
    const gy = 0.214 + Math.pow(Math.abs(u), 1.60) * 0.076;
    const gz = 0.140 - (u * u) * 0.054;
    grinPts.push(new THREE.Vector3(gx, gy, gz));
  }
  const grinCurve = new THREE.CatmullRomCurve3(grinPts);
  head.add(new THREE.Mesh(new THREE.TubeGeometry(grinCurve, 26, 0.0095, 8, false), stitchMat));
  for (let i = 1; i <= 9; i++) {
    const p = grinCurve.getPoint(i / 10);
    const tick = new THREE.Mesh(new THREE.CapsuleGeometry(0.0060, 0.036, 5, 8), stitchMat);
    tick.position.copy(p);
    tick.rotation.y = Math.atan2(p.x, p.z) * 0.4;
    tick.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
    head.add(tick);
  }

  // Near-black wide-brim hat tipped slightly back so the burlap face & button eyes read clearly
  const hat = new THREE.Group();
  hat.position.set(0, 0.405, 0);
  hat.rotation.x = -0.05;
  head.add(hat);

  const hatCrownGeo = new THREE.CylinderGeometry(0.118, 0.144, 0.185, 22, 3);
  bakeVertexAO(hatCrownGeo, (_x, y) => lerp(0.76, 1.0, clamp01((y + 0.09) / 0.185)));
  const hatCrown = new THREE.Mesh(hatCrownGeo, hatMat);
  hatCrown.position.y = 0.09;
  hatCrown.castShadow = true;
  hat.add(hatCrown);

  const hatBrimGeo = new THREE.RingGeometry(0.132, 0.36, 32, 2);
  hatBrimGeo.rotateX(-Math.PI * 0.5);
  const hbp = hatBrimGeo.attributes.position;
  for (let i = 0; i < hbp.count; i++) {
    const r = Math.hypot(hbp.getX(i), hbp.getZ(i));
    const droop = clamp01((r - 0.14) / 0.22);
    hbp.setY(i, -0.022 * droop * droop + Math.cos(Math.atan2(hbp.getZ(i), hbp.getX(i)) * 2) * 0.012 * droop);
  }
  hatBrimGeo.computeVertexNormals();
  bakeVertexAO(hatBrimGeo, () => 0.88);
  const hatBrim = new THREE.Mesh(hatBrimGeo, hatMat);
  hatBrim.castShadow = true;
  hat.add(hatBrim);

  return { root, pelvis, torso, head };
}

// ---------- 7. makePovBinocularsHands(opts) ----------
function getWornLeatherTex() {
  return cached('wornBlackLeatherTex', () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(582);
      g.fillStyle = '#1e1d1e';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2200; i++) {
        const v = 22 + Math.floor(rng() * 26);
        g.fillStyle = `rgb(${v},${v},${v + 2})`;
        g.beginPath();
        g.arc(rng() * w, rng() * h, 1 + rng() * 2.2, 0, Math.PI * 2);
        g.fill();
      }
      // Subtle edge scuffing
      g.strokeStyle = 'rgba(84, 78, 72, 0.26)';
      g.lineWidth = 2;
      for (let i = 0; i < 28; i++) {
        const x = rng() * w;
        const y = rng() * h;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (rng() - 0.5) * 18, y + (rng() - 0.5) * 12);
        g.stroke();
      }
    }, { srgb: true, repeat: [2, 2] })
  );
}

/**
 * POV hands: dark green knit mittens (knit normal map) and rust-orange corduroy jacket cuffs,
 * holding vintage brass binoculars with worn black leather barrels.
 */
export function makePovBinocularsHands(opts = {}) {
  const root = new THREE.Group();
  root.name = 'povBinoculars';

  const cordHex = opts.cuffColor || '#c45e28';
  const mittenHex = opts.mittenColor || '#2f5a38';

  const sleeveMat = new THREE.MeshStandardMaterial({
    map: getCorduroyColorMapFixed(cordHex, 42),
    normalMap: getCorduroyNormalMap(42),
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.84,
    vertexColors: true,
  });
  const cuffRibMat = new THREE.MeshStandardMaterial({
    color: '#a8481e',
    normalMap: getKnitNormalMap(28, [2, 1]),
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughness: 0.84,
  });
  const mittenMat = new THREE.MeshStandardMaterial({
    color: mittenHex,
    normalMap: getKnitNormalMap(34, [2.5, 2.5]),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.84,
    vertexColors: true,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#b8923e',
    roughness: 0.34,
    metalness: 0.78,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    map: getWornLeatherTex(),
    roughness: 0.64,
    metalness: 0.08,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: '#111a20',
    roughness: 0.12,
    metalness: 0.25,
  });

  // Rigged carrier group moved from porch rail up toward eyes
  const rig = new THREE.Group();
  root.add(rig);

  // Brass & worn black leather binoculars centered in local rig space (pointing toward -Z)
  const bino = new THREE.Group();
  rig.add(bino);

  for (const s of [-1, 1]) {
    const bx = s * 0.056;
    // Front objective bell (black leather + brass front rim + lens)
    const objBody = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.072, 22), leatherMat);
    objBody.rotation.x = Math.PI * 0.5;
    objBody.position.set(bx, 0, -0.044);
    objBody.castShadow = true;
    bino.add(objBody);

    const brassFront = new THREE.Mesh(new THREE.CylinderGeometry(0.0335, 0.0335, 0.012, 22), brassMat);
    brassFront.rotation.x = Math.PI * 0.5;
    brassFront.position.set(bx, 0, -0.082);
    bino.add(brassFront);

    const objLens = new THREE.Mesh(new THREE.CircleGeometry(0.028, 20), lensMat);
    objLens.rotation.y = Math.PI;
    objLens.position.set(bx, 0, -0.089);
    bino.add(objLens);

    // Prism housing shoulder
    const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.026, 0.036, 20), leatherMat);
    prism.rotation.x = Math.PI * 0.5;
    prism.position.set(bx * 0.88, 0.002, 0.008);
    prism.castShadow = true;
    bino.add(prism);

    const brassMid = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.009, 20), brassMat);
    brassMid.rotation.x = Math.PI * 0.5;
    brassMid.position.set(bx * 0.88, 0.002, 0.028);
    bino.add(brassMid);

    // Rear eyepiece tube (+Z towards viewer)
    const eyeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.021, 0.042, 18), brassMat);
    eyeTube.rotation.x = Math.PI * 0.5;
    eyeTube.position.set(bx * 0.72, 0.004, 0.052);
    eyeTube.castShadow = true;
    bino.add(eyeTube);

    const eyeCup = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0045, 8, 18), leatherMat);
    eyeCup.position.set(bx * 0.72, 0.004, 0.073);
    bino.add(eyeCup);

    const eyeLens = new THREE.Mesh(new THREE.CircleGeometry(0.015, 16), lensMat);
    eyeLens.position.set(bx * 0.72, 0.004, 0.072);
    bino.add(eyeLens);
  }

  // Central brass hinge axle, focus wheel & twin bridge arms
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.088, 14), brassMat);
  hinge.rotation.x = Math.PI * 0.5;
  hinge.position.set(0, 0.002, -0.012);
  bino.add(hinge);

  const focusWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.020, 18), brassMat);
  focusWheel.rotation.x = Math.PI * 0.5;
  focusWheel.position.set(0, 0.004, 0.016);
  bino.add(focusWheel);

  for (const bz of [-0.032, 0.022]) {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.011, 0.015), brassMat);
    bridge.position.set(0, 0.002, bz);
    bino.add(bridge);
  }

  // Dark green knit mittens gripping the left & right barrels + rust-orange corduroy sleeves & cuffs
  for (const s of [-1, 1]) {
    const handGroup = new THREE.Group();
    handGroup.position.set(s * 0.068, -0.004, 0.002);
    rig.add(handGroup);

    // Mitten palm wrapping outer/lower barrel
    const mittBodyGeo = new THREE.SphereGeometry(0.042, 20, 16);
    mittBodyGeo.scale(0.86, 0.90, 1.24);
    bakeVertexAO(mittBodyGeo, (x, y) => {
      const innerShadow = x * s < 0 ? 0.82 : 1.0;
      const underShadow = y < -0.01 ? 0.84 : 1.0;
      return innerShadow * underShadow;
    });
    const mittBody = new THREE.Mesh(mittBodyGeo, mittenMat);
    mittBody.position.set(s * 0.016, -0.006, -0.016);
    mittBody.rotation.set(0.14, s * 0.22, -s * 0.24);
    mittBody.castShadow = true;
    handGroup.add(mittBody);

    // Curved mitten finger-cap gripping over the top & outer side of each barrel
    const mittGripGeo = new THREE.CapsuleGeometry(0.024, 0.036, 8, 14);
    mittGripGeo.scale(1.15, 1.0, 0.88);
    bakeVertexAO(mittGripGeo, () => 0.98);
    const mittGrip = new THREE.Mesh(mittGripGeo, mittenMat);
    mittGrip.position.set(-s * 0.004, 0.024, -0.028);
    mittGrip.rotation.set(0.15, 0, s * 0.92);
    mittGrip.castShadow = true;
    handGroup.add(mittGrip);

    // Knit mitten thumb clasping the upper-rear inner edge toward the viewer
    const thumbGeo = new THREE.CapsuleGeometry(0.016, 0.032, 8, 12);
    bakeVertexAO(thumbGeo, () => 1.0);
    const thumb = new THREE.Mesh(thumbGeo, mittenMat);
    thumb.position.set(-s * 0.014, 0.024, 0.012);
    thumb.rotation.set(0.68, -s * 0.22, s * 0.62);
    thumb.castShadow = true;
    handGroup.add(thumb);

    // Ribbed knit mitten wrist cuff clearly visible behind the hand
    const wristGeo = new THREE.CylinderGeometry(0.033, 0.035, 0.044, 18);
    bakeVertexAO(wristGeo, () => 0.92);
    const wrist = new THREE.Mesh(wristGeo, mittenMat);
    wrist.position.set(s * 0.026, -0.022, 0.038);
    wrist.rotation.set(Math.PI * 0.5 - 0.38, 0, s * 0.34);
    handGroup.add(wrist);

    // Rust-orange corduroy cuff + sleeve angled inward/downward so both cuffs read clearly in 9:16 Shot 2
    const sleeveDir = new THREE.Vector3(s * 0.14, -0.20, 0.30).normalize();
    const cuffRim = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.046, 20), cuffRibMat);
    cuffRim.position.set(s * 0.036, -0.038, 0.062);
    cuffRim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), sleeveDir);
    cuffRim.castShadow = true;
    handGroup.add(cuffRim);

    const armSleeveGeo = new THREE.CylinderGeometry(0.048, 0.062, 0.28, 22, 4);
    bakeVertexAO(armSleeveGeo, (_x, y) => lerp(0.84, 1.0, clamp01((0.14 - y) / 0.28)));
    const armSleeve = new THREE.Mesh(armSleeveGeo, sleeveMat);
    armSleeve.position.copy(cuffRim.position).addScaledVector(sleeveDir, 0.15);
    armSleeve.quaternion.copy(cuffRim.quaternion);
    armSleeve.castShadow = true;
    handGroup.add(armSleeve);
  }

  return { root, rig, bino };
}

// ---------- 8. Binocular View Overlay Post Pass ----------
export const BinocularOverlayShader = {
  uniforms: {
    tDiffuse: { value: null },
    uEnabled: { value: 0.0 },
    uAspect: { value: 1080 / 1920 },
    uDrift: { value: new THREE.Vector2(0, 0) },
    uSep: { value: 0.104 },
    uRadius: { value: 0.172 },
    uFringe: { value: 0.0075 },
    uWhipBlur: { value: new THREE.Vector2(0, 0) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uEnabled;
    uniform float uAspect;
    uniform vec2 uDrift;
    uniform float uSep;
    uniform float uRadius;
    uniform float uFringe;
    uniform vec2 uWhipBlur;
    varying vec2 vUv;

    void main() {
      if (uEnabled < 0.5) {
        gl_FragColor = texture2D(tDiffuse, vUv);
        return;
      }

      vec2 p = vUv - 0.5;
      p.x *= uAspect;
      p -= uDrift;

      vec2 cL = vec2(-uSep, 0.0);
      vec2 cR = vec2(uSep, 0.0);

      vec2 vL = p - cL;
      vec2 vR = p - cR;
      float dL = length(vL);
      float dR = length(vR);

      float dMin = min(dL, dR) / uRadius;
      if (dMin >= 1.02) {
        gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
      }

      // Direction from nearest optical center for slight barrel edge chromatic fringe
      vec2 dir = dL < dR ? vL : vR;
      float dLen = max(length(dir), 0.0001);
      vec2 unitDir = dir / dLen;

      float rimFactor = smoothstep(0.62, 0.99, dMin);
      vec2 fringeOff = unitDir * (uFringe * rimFactor);
      fringeOff.x /= uAspect;

      vec3 col;
      if (dot(uWhipBlur, uWhipBlur) > 1e-8) {
        vec3 acc = vec3(0.0);
        for (int i = -3; i <= 3; i++) {
          float fi = float(i) / 3.0;
          vec2 bUv = vUv + uWhipBlur * fi;
          float r = texture2D(tDiffuse, clamp(bUv + fringeOff, 0.001, 0.999)).r;
          float g = texture2D(tDiffuse, clamp(bUv, 0.001, 0.999)).g;
          float b = texture2D(tDiffuse, clamp(bUv - fringeOff, 0.001, 0.999)).b;
          acc += vec3(r, g, b);
        }
        col = acc / 7.0;
      } else {
        float r = texture2D(tDiffuse, clamp(vUv + fringeOff, 0.001, 0.999)).r;
        float g = texture2D(tDiffuse, clamp(vUv, 0.001, 0.999)).g;
        float b = texture2D(tDiffuse, clamp(vUv - fringeOff, 0.001, 0.999)).b;
        col = vec3(r, g, b);
      }

      // Soft dark optical rim + black outside
      float edgeMask = 1.0 - smoothstep(0.84, 1.00, dMin);
      float innerFalloff = 1.0 - 0.08 * dMin * dMin;
      col *= edgeMask * innerFalloff;

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

// ---------- Environment Props (Dirt Track + Subtle Low Setting Sun Orb) ----------
export function makeDirtTrack(len = 86, width = 2.6) {
  const trackTex = cached(`dirtTrack_${len}`, () =>
    canvasTex(256, 512, (g, w, h) => {
      const rng = createRng(491);
      g.fillStyle = '#735f48';
      g.fillRect(0, 0, w, h);
      // Worn wheel ruts
      for (const rx of [w * 0.28, w * 0.72]) {
        const gr = g.createLinearGradient(rx - 26, 0, rx + 26, 0);
        gr.addColorStop(0, 'rgba(0,0,0,0)');
        gr.addColorStop(0.5, 'rgba(46,35,24,0.34)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(rx - 26, 0, 52, h);
      }
      for (let i = 0; i < 2400; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(165,142,108,0.16)' : 'rgba(44,34,22,0.18)';
        g.fillRect(rng() * w, rng() * h, 2 + rng() * 2, 2 + rng() * 2);
      }
    }, { srgb: true, repeat: [1, Math.max(2, Math.round(len / 6))] })
  );
  const track = new THREE.Mesh(
    new THREE.PlaneGeometry(width, len),
    new THREE.MeshStandardMaterial({ map: trackTex, roughness: 0.94 })
  );
  track.rotation.x = -Math.PI * 0.5;
  track.position.y = 0.008;
  track.receiveShadow = true;
  return track;
}

export function makeSunsetGlow(opts = {}) {
  const tex = cached('sunsetOrbTex', () =>
    canvasTex(256, 256, (g, w, h) => {
      const cx = w * 0.5, cy = h * 0.5;
      const halo = g.createRadialGradient(cx, cy, 4, cx, cy, w * 0.48);
      halo.addColorStop(0.0, 'rgba(255, 236, 198, 0.98)');
      halo.addColorStop(0.14, 'rgba(255, 214, 158, 0.86)');
      halo.addColorStop(0.32, 'rgba(244, 174, 118, 0.42)');
      halo.addColorStop(0.70, 'rgba(224, 142, 98, 0.10)');
      halo.addColorStop(1.0, 'rgba(210, 125, 90, 0.0)');
      g.fillStyle = halo;
      g.fillRect(0, 0, w, h);
    }, { srgb: true })
  );
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const orb = new THREE.Mesh(new THREE.PlaneGeometry(opts.size ?? 240, opts.size ?? 240), mat);
  orb.position.set(opts.x ?? -30, opts.y ?? 110, opts.z ?? -1650);
  orb.userData.skipAO = true;
  return orb;
}
