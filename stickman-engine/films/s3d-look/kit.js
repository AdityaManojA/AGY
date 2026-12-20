// Procedural Stylized-3D (Style C-3D) character, prop, and environment builders.
// Smooth-shaded PBR materials with fabric normal maps and sheen; deterministic seeded PRNG only.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { SAOPass } from 'three/addons/postprocessing/SAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const W_ = 1080;
export const H = 1920;
export const FPS = 30;
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const smooth = (x) => x * x * (3 - 2 * x);
export const lerp = (a, b, k) => a + (b - a) * k;

/** Deterministic Mulberry32 PRNG. Never uses Math.random(). */
export function createRng(seed = 1337) {
  let a = (seed >>> 0) || 1;
  return function rand() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function canvasTex(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

// ---------- Cached Procedural Normal & Surface Textures ----------
const _texCache = new Map();

function cachedTex(key, fn) {
  if (!_texCache.has(key)) _texCache.set(key, fn());
  return _texCache.get(key);
}

/** Quilted puffer jacket normal map: puffy horizontal bands with soft stitch seams. */
export function getQuiltedNormalMap(rows = 7) {
  return cachedTex(`quiltN_v2_${rows}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const v = ((y / h) * rows) % 1;
        // Smooth pillowed slope with crisp seam crease at v=0 / v=1
        const seamCurve = Math.sin(v * Math.PI);
        const ny = Math.cos(v * Math.PI) * (0.65 + 0.30 * (1 - seamCurve));
        for (let x = 0; x < w; x++) {
          const weave = (hash2(x, y) - 0.5) * 0.08;
          const nx = Math.sin((x / w) * Math.PI * 2 * 48) * 0.03 + weave;
          const i = (y * w + x) * 4;
          img.data[i] = Math.round(128 + 127 * nx);
          img.data[i + 1] = Math.round(128 + 127 * ny);
          img.data[i + 2] = 240;
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat: [1, 1] })
  );
}

/** Quilted color texture: softer matte denim-blue #4a6fb0 with horizontal channels. */
export function getQuiltedColorMap(baseHex, rows = 7) {
  return cachedTex(`quiltC_v4_${baseHex}_${rows}`, () => {
    const base = new THREE.Color(baseHex);
    const r0 = Math.round(base.r * 255);
    const g0 = Math.round(base.g * 255);
    const b0 = Math.round(base.b * 255);
    return canvasTex(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const v = ((y / h) * rows) % 1;
        const seamDist = Math.min(v, 1 - v);
        const seamLine = seamDist < 0.065 ? (seamDist / 0.065) : 1.0;
        const pillow = 0.90 + 0.10 * Math.sin(v * Math.PI);
        const shade = pillow * (0.68 + 0.32 * seamLine);
        for (let x = 0; x < w; x++) {
          const n = 0.97 + 0.05 * hash2(x, y);
          const k = shade * n;
          const i = (y * w + x) * 4;
          img.data[i] = Math.min(255, Math.round(r0 * k));
          img.data[i + 1] = Math.min(255, Math.round(g0 * k));
          img.data[i + 2] = Math.min(255, Math.round(b0 * k));
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: true, repeat: [1, 1] });
  });
}

/** Fine ribbed knit normal map (plush dino, knit cuffs/beanie). */
export function getKnitNormalMap(ribs = 34, repeat = [2, 2]) {
  return cachedTex(`knitN_${ribs}_${repeat.join('x')}`, () =>
    canvasTex(256, 128, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const phase = (x / w) * Math.PI * 2 * ribs;
          const chevron = Math.sin((y / h) * Math.PI * 2 * 22 + Math.abs(Math.sin(phase * 0.5)) * 1.4) * 0.22;
          const nx = Math.sin(phase) * 0.75 + (hash2(x, y) - 0.5) * 0.08;
          const ny = chevron + (hash2(y, x) - 0.5) * 0.06;
          const i = (y * w + x) * 4;
          img.data[i] = Math.round(128 + 127 * nx);
          img.data[i + 1] = Math.round(128 + 127 * ny);
          img.data[i + 2] = 235;
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat })
  );
}

/** Fine vertical corduroy stripe normal map + subtle ridge color map. */
export function getCorduroyNormalMap(stripes = 44) {
  return cachedTex(`cordN_${stripes}`, () =>
    canvasTex(256, 128, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const nx = Math.cos(((x / w) * stripes) % 1 * Math.PI * 2) * 0.72;
          const ny = (hash2(x, y) - 0.5) * 0.14;
          const i = (y * w + x) * 4;
          img.data[i] = Math.round(128 + 127 * nx);
          img.data[i + 1] = Math.round(128 + 127 * ny);
          img.data[i + 2] = 238;
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat: [1.5, 2] })
  );
}

export function getCorduroyColorMap(baseHex, stripes = 44) {
  return cachedTex(`cordC_${baseHex}_${stripes}_v2`, () => {
    const base = new THREE.Color(baseHex);
    const r0 = Math.round(base.r * 255);
    const g0 = Math.round(base.g * 255);
    const b0 = Math.round(base.b * 255);
    return canvasTex(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const wale = 0.88 + 0.14 * (0.5 + 0.5 * Math.sin((x / w) * Math.PI * 2 * stripes));
          // Stylized concentric UV knee-ring weave pattern (per Style C-3D study)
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

function getGhostDressTexture() {
  return cachedTex('ghostDress_v2', () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(9041);
      g.fillStyle = '#b4b8a0';
      g.fillRect(0, 0, w, h);
      // Subtle weathered mottling
      for (let i = 0; i < 240; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(84,88,76,0.06)' : 'rgba(208,212,194,0.06)';
        g.beginPath();
        g.ellipse(rng() * w, rng() * h, 8 + rng() * 18, 4 + rng() * 10, rng() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
      // Characteristic scattered short dark horizontal dashes (softer sage-cloth look)
      g.fillStyle = 'rgba(38, 42, 38, 0.82)';
      for (let i = 0; i < 155; i++) {
        const dx = rng() * w;
        const dy = rng() * h;
        const len = 6 + rng() * 10;
        const th = 1.6 + rng() * 1.6;
        g.save();
        g.translate(dx, dy);
        g.rotate((rng() - 0.5) * 0.14);
        g.beginPath();
        g.roundRect(-len * 0.5, -th * 0.5, len, th, th * 0.45);
        g.fill();
        g.restore();
      }
    }, { srgb: true, repeat: [2, 2] })
  );
}

function getGhostScleraTexture() {
  return cachedTex('ghostSclera_v2', () =>
    canvasTex(128, 128, (g, w, h) => {
      // SphereGeometry rotated -PI/2 puts u=0.5, v=0.5 at +Z front center of eyeball
      g.fillStyle = '#686c66';
      g.fillRect(0, 0, w, h);
      const gr = g.createRadialGradient(w * 0.5, h * 0.5, w * 0.05, w * 0.5, h * 0.5, w * 0.42);
      gr.addColorStop(0.0, '#f0f2ec');
      gr.addColorStop(0.55, '#dfe2dc');
      gr.addColorStop(0.85, '#b2b6ae');
      gr.addColorStop(1.0, '#646862');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }, { srgb: true })
  );
}

function getGhostHeadTexture() {
  return cachedTex('ghostHead_v9', () =>
    canvasTex(512, 512, (g, w, h) => {
      // Smooth pale grey skin #b5b2ac with soft socket, cheek-hollow, and nose shading
      g.fillStyle = '#b5b2ac';
      g.fillRect(0, 0, w, h);
      const rng = createRng(613);
      for (let i = 0; i < 70; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(66,68,64,0.04)' : 'rgba(214,216,210,0.04)';
        g.beginPath();
        g.ellipse(rng() * w, rng() * h, 10 + rng() * 24, 6 + rng() * 16, rng() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
      const grad = (cx, cy, rx, ry, col0, col1) => {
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
      // Deep sunken eye socket shadows on front face (u=0.5 is +Z after -PI/2 Y rotation)
      grad(w * 0.435, h * 0.460, 38, 32, 'rgba(18,20,20,0.60)', 'rgba(18,20,20,0)');
      grad(w * 0.565, h * 0.460, 38, 32, 'rgba(18,20,20,0.60)', 'rgba(18,20,20,0)');
      // Gaunt sunken cheek hollows
      grad(w * 0.402, h * 0.595, 42, 48, 'rgba(28,30,30,0.50)', 'rgba(28,30,30,0)');
      grad(w * 0.598, h * 0.595, 42, 48, 'rgba(28,30,30,0.50)', 'rgba(28,30,30,0)');
      // Subtle cheekbone & nose bridge highlights
      grad(w * 0.405, h * 0.525, 22, 14, 'rgba(216,218,212,0.22)', 'rgba(216,218,212,0)');
      grad(w * 0.595, h * 0.525, 22, 14, 'rgba(216,218,212,0.22)', 'rgba(216,218,212,0)');
      grad(w * 0.50, h * 0.46, 18, 40, 'rgba(222,224,218,0.26)', 'rgba(222,224,218,0)');
      // Subtle under-nose & nostril shadow
      grad(w * 0.492, h * 0.565, 6, 4.5, 'rgba(26,28,28,0.48)', 'rgba(26,28,28,0)');
      grad(w * 0.508, h * 0.565, 6, 4.5, 'rgba(26,28,28,0.48)', 'rgba(26,28,28,0)');

      // Dark scalp hair roots & temple AO at crown (#141414)
      const crown = g.createLinearGradient(0, 0, 0, h * 0.28);
      crown.addColorStop(0, 'rgba(18,18,18,0.98)');
      crown.addColorStop(0.65, 'rgba(18,18,18,0.82)');
      crown.addColorStop(1, 'rgba(18,18,18,0)');
      g.fillStyle = crown;
      g.fillRect(0, 0, w, h * 0.28);

      // Under-chin / jawline AO
      const chin = g.createLinearGradient(0, h * 0.72, 0, h);
      chin.addColorStop(0, 'rgba(24,26,26,0)');
      chin.addColorStop(1, 'rgba(24,26,26,0.40)');
      g.fillStyle = chin;
      g.fillRect(0, h * 0.72, w, h * 0.28);
    }, { srgb: true })
  );
}

function getKidSkinMap(skinHex) {
  return cachedTex(`kidSkin_v3_${skinHex}`, () =>
    canvasTex(256, 256, (g, w, h) => {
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
      // Warm subsurface rosy-peach glow on cheeks, side cheeks near ears, and nose bridge
      blush(w * 0.37, h * 0.56, 30, 22, 'rgba(232, 108, 92, 0.44)', 'rgba(232, 108, 92, 0)');
      blush(w * 0.63, h * 0.56, 30, 22, 'rgba(232, 108, 92, 0.44)', 'rgba(232, 108, 92, 0)');
      blush(w * 0.28, h * 0.54, 18, 16, 'rgba(224, 104, 86, 0.26)', 'rgba(224, 104, 86, 0)');
      blush(w * 0.72, h * 0.54, 18, 16, 'rgba(224, 104, 86, 0.26)', 'rgba(224, 104, 86, 0)');
      blush(w * 0.50, h * 0.525, 16, 12, 'rgba(236, 130, 104, 0.26)', 'rgba(236, 130, 104, 0)');

      // Soft warm AO under the hair fringe across upper forehead & temples (stops softly above brows)
      const fringeAo = g.createLinearGradient(0, h * 0.22, 0, h * 0.42);
      fringeAo.addColorStop(0.0, 'rgba(92, 46, 26, 0.34)');
      fringeAo.addColorStop(0.62, 'rgba(98, 50, 28, 0.20)');
      fringeAo.addColorStop(1.0, 'rgba(98, 50, 28, 0)');
      g.fillStyle = fringeAo;
      g.fillRect(0, 0, w, h * 0.42);

      // Soft warm eye-socket occlusion around eye recesses
      blush(w * 0.432, h * 0.485, 15, 11, 'rgba(105, 56, 34, 0.16)', 'rgba(105, 56, 34, 0)');
      blush(w * 0.568, h * 0.485, 15, 11, 'rgba(105, 56, 34, 0.16)', 'rgba(105, 56, 34, 0)');

      // Subtle under-nose shadow & under-chin neck-crease AO
      blush(w * 0.50, h * 0.566, 9, 5, 'rgba(105, 56, 34, 0.16)', 'rgba(105, 56, 34, 0)');
      const chinAo = g.createLinearGradient(0, h * 0.74, 0, h);
      chinAo.addColorStop(0.0, 'rgba(88, 46, 28, 0)');
      chinAo.addColorStop(1.0, 'rgba(88, 46, 28, 0.26)');
      g.fillStyle = chinAo;
      g.fillRect(0, h * 0.74, w, h * 0.26);
    }, { srgb: true })
  );
}

function getKidIrisTexture() {
  return cachedTex('kidIrisTex_v2', () =>
    canvasTex(256, 256, (g, w, h) => {
      const cx = w * 0.5, cy = h * 0.5, r = w * 0.48;
      // Rich dark-brown iris (#3a2414) with subtle warm depth and dark limbal edge
      const gr = g.createRadialGradient(cx, cy, r * 0.18, cx, cy, r);
      gr.addColorStop(0.00, '#4d311d');
      gr.addColorStop(0.45, '#3a2414');
      gr.addColorStop(0.82, '#2d1b0e');
      gr.addColorStop(1.00, '#1e1108');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);

      // Subtle radial iris fibers
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        g.strokeStyle = i % 2 === 0 ? 'rgba(92,58,34,0.22)' : 'rgba(24,14,8,0.26)';
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * r * 0.26, cy + Math.sin(a) * r * 0.26);
        g.lineTo(cx + Math.cos(a) * r * 0.88, cy + Math.sin(a) * r * 0.88);
        g.stroke();
      }
    }, { srgb: true })
  );
}

export function getWoodTexture(baseHex = '#3c2e24') {
  return cachedTex(`wood_${baseHex}`, () =>
    canvasTex(128, 256, (g, w, h) => {
      const rng = createRng(411);
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 42; i++) {
        const x = rng() * w;
        g.strokeStyle = rng() > 0.5 ? 'rgba(15,10,6,0.28)' : 'rgba(120,95,72,0.16)';
        g.lineWidth = 1 + rng() * 2.5;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + (rng() - 0.5) * 12, h * 0.33, x + (rng() - 0.5) * 12, h * 0.66, x, h);
        g.stroke();
      }
    }, { srgb: true, repeat: [1, 2] })
  );
}

function getClapboardNormalMap() {
  return cachedTex('clapN', () =>
    canvasTex(128, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      const planks = 12;
      for (let y = 0; y < h; y++) {
        const v = ((y / h) * planks) % 1;
        // Sloped bevel plank + sharp lip at v ~ 0.92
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
    }, { srgb: false, repeat: [3, 3] })
  );
}

function getClapboardColorMap(baseHex) {
  return cachedTex(`clapC_${baseHex}`, () =>
    canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      const planks = 12;
      const ph = h / planks;
      for (let i = 0; i < planks; i++) {
        const y = i * ph;
        const grad = g.createLinearGradient(0, y, 0, y + ph);
        grad.addColorStop(0, 'rgba(0,0,0,0.16)');
        grad.addColorStop(0.16, 'rgba(255,255,255,0.06)');
        grad.addColorStop(0.88, 'rgba(0,0,0,0.04)');
        grad.addColorStop(1, 'rgba(0,0,0,0.28)');
        g.fillStyle = grad;
        g.fillRect(0, y, w, ph);
      }
    }, { srgb: true, repeat: [3, 3] })
  );
}

export function getContactShadowTex() {
  return cachedTex('contactShadow', () =>
    canvasTex(128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(10, 12, 12, 0.55)');
      gr.addColorStop(0.55, 'rgba(10, 12, 12, 0.22)');
      gr.addColorStop(1, 'rgba(10, 12, 12, 0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }, { srgb: true })
  );
}

export function addContactShadow(parent, x, y, z, rx, rz, opacity = 0.7) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTex(),
      transparent: true,
      opacity,
      depthWrite: false,
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.userData.skipAO = true;
  parent.add(m);
  return m;
}

/** Bakes a scalar AO multiplier [0..1] into vertex colors of a geometry. */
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

// ---------- Joint Helper ----------
function applyPoseToPart(part, rot, pos) {
  if (!part) return;
  if (rot) part.rotation.set(rot[0] ?? 0, rot[1] ?? 0, rot[2] ?? 0);
  if (pos) part.position.set(pos[0] ?? 0, pos[1] ?? 0, pos[2] ?? 0);
}

// ---------- 1. makeKid(opts) ----------
/**
 * Builds a ~4-head-tall stylized-3D kid (~1.36 m tall).
 * opts: { hairColor, skinColor, jacketColor, pantsColor, shoeColor, beanieColor, knitSweater, seed }
 */
export function makeKid(opts = {}) {
  const skinHex = opts.skinColor || '#f0b98f';
  const hairHex = opts.hairColor || '#5a3a24';
  const jacketHex = opts.jacketColor || '#4a6fb0';
  const pantsHex = opts.pantsColor || '#8c6f4b';
  const shoeHex = opts.shoeColor || '#263854';
  const cuffHex = opts.cuffColor || '#355388';

  const root = new THREE.Group();
  root.name = 'kid';

  // Skin #f0b98f, MeshStandardMaterial roughness 0.80, no metalness (no emissive washout)
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinHex,
    roughness: 0.80,
    metalness: 0.0,
  });
  const headSkinMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getKidSkinMap(skinHex),
    roughness: 0.80,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.0,
  });
  const hairCapMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hairHex).multiplyScalar(0.45),
    roughness: 0.72,
    metalness: 0.0,
  });

  // Optional striped knit sweater or smooth quilted puffer jacket (MeshStandardMaterial, roughness 0.84)
  let jacketMat;
  let sleeveJacketMat;
  let collarJacketMat;
  if (opts.knitSweater) {
    const swTex = canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = jacketHex;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#cfc2ae';
      for (let y = 16; y < h; y += 36) g.fillRect(0, y, w, 7);
    }, { srgb: true });
    jacketMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: swTex,
      normalMap: getKnitNormalMap(28, [2, 2]),
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.85,
      metalness: 0.0,
    });
    sleeveJacketMat = jacketMat;
    collarJacketMat = jacketMat;
  } else {
    jacketMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: getQuiltedColorMap(jacketHex, 7),
      normalMap: getQuiltedNormalMap(7),
      normalScale: new THREE.Vector2(0.64, 0.64),
      roughness: 0.84,
      metalness: 0.0,
    });
    sleeveJacketMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: getQuiltedColorMap(jacketHex, 3),
      normalMap: getQuiltedNormalMap(3),
      normalScale: new THREE.Vector2(0.60, 0.60),
      roughness: 0.84,
      metalness: 0.0,
    });
    collarJacketMat = new THREE.MeshStandardMaterial({
      color: jacketHex,
      roughness: 0.86,
      metalness: 0.0,
    });
  }
  const cuffMat = new THREE.MeshStandardMaterial({
    color: cuffHex,
    normalMap: getKnitNormalMap(26, [2, 1]),
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.86,
    metalness: 0.0,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getCorduroyColorMap(pantsHex, 42),
    normalMap: getCorduroyNormalMap(42),
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.86,
    metalness: 0.0,
  });
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoeHex, roughness: 0.72 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#dddad2', roughness: 0.68 });
  const drawstringMat = new THREE.MeshStandardMaterial({ color: '#dedbd2', roughness: 0.76 });

  // Skeleton hierarchy: hipY = 0.55 -> torso 0.42 -> neck 0.05 -> head 0.34 => ~1.36 m (4 heads)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.55, 0);
  root.add(pelvis);

  // Hips / seat block inside corduroy (with baked seat-crease AO)
  const hipGeo = new THREE.SphereGeometry(0.145, 24, 18);
  hipGeo.scale(1.12, 0.72, 0.88);
  bakeVertexAO(hipGeo, (x, y, z) => {
    const topShadow = y > 0.02 ? 0.82 : 1.0;
    const seatBottom = y < -0.02 ? 0.76 : 1.0;
    return topShadow * seatBottom;
  });
  const hipMat = pantsMat.clone();
  hipMat.vertexColors = true;
  const hipMesh = new THREE.Mesh(hipGeo, hipMat);
  hipMesh.position.set(0, 0.02, 0);
  hipMesh.castShadow = true;
  hipMesh.receiveShadow = true;
  pelvis.add(hipMesh);

  // Torso
  const torso = new THREE.Group();
  pelvis.add(torso);

  // Smooth slightly puffy capsule torso mesh (with baked collar/armpit/waist AO)
  const torsoProfile = [];
  const pH = 0.43;
  torsoProfile.push(new THREE.Vector2(0.01, 0.0));
  torsoProfile.push(new THREE.Vector2(0.142, 0.018));
  for (let s = 0; s <= 28; s++) {
    const f = s / 28;
    const y = 0.02 + f * (pH - 0.03);
    const env = 0.142 + 0.028 * Math.sin(f * Math.PI);
    torsoProfile.push(new THREE.Vector2(env, y));
  }
  torsoProfile.push(new THREE.Vector2(0.082, 0.432));
  torsoProfile.push(new THREE.Vector2(0.01, 0.436));
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 36);
  torsoGeo.scale(1.06, 1.0, 0.86);
  torsoGeo.computeVertexNormals();
  bakeVertexAO(torsoGeo, (x, y, z) => {
    const neckShadow = y > 0.36 ? lerp(1.0, 0.74, clamp01((y - 0.36) / 0.07)) : 1.0;
    const hemShadow = y < 0.05 ? lerp(0.78, 1.0, clamp01(y / 0.05)) : 1.0;
    const underArm = (Math.abs(x) > 0.12 && y > 0.24 && y < 0.38)
      ? 1.0 - 0.22 * clamp01((Math.abs(x) - 0.12) / 0.05) * Math.sin(clamp01((y - 0.24) / 0.14) * Math.PI)
      : 1.0;
    return neckShadow * hemShadow * underArm;
  });
  const torsoMat = jacketMat.clone();
  torsoMat.vertexColors = true;
  const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  if (!opts.knitSweater) {
    // Center zip line + small metallic zipper pull
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.37, 0.016), cuffMat);
    zip.position.set(0, 0.22, 0.139);
    torso.add(zip);
    const zipTab = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.030, 0.014),
      new THREE.MeshStandardMaterial({ color: '#c4ab76', roughness: 0.4, metalness: 0.35 })
    );
    zipTab.position.set(0.004, 0.34, 0.148);
    torso.add(zipTab);

    // Soft raised collar band (replaces torus ring) + soft bunched hood lump behind neck
    const collarBandPts = [
      new THREE.Vector2(0.118, 0.388),
      new THREE.Vector2(0.124, 0.410),
      new THREE.Vector2(0.118, 0.436),
      new THREE.Vector2(0.104, 0.452),
      new THREE.Vector2(0.086, 0.448),
      new THREE.Vector2(0.074, 0.422),
      new THREE.Vector2(0.068, 0.392),
    ];
    const collarBandGeo = new THREE.LatheGeometry(collarBandPts, 32, 0.24, Math.PI * 2 - 0.48);
    collarBandGeo.scale(1.10, 1.0, 0.96);
    collarBandGeo.computeVertexNormals();
    const collarBand = new THREE.Mesh(collarBandGeo, collarJacketMat);
    collarBand.position.set(0, 0.0, -0.008);
    collarBand.castShadow = true;
    torso.add(collarBand);

    // Soft bunched jacket hood draped behind the neck
    const hoodGroup = new THREE.Group();
    hoodGroup.position.set(0, 0.420, -0.088);
    const hoodMainGeo = new THREE.SphereGeometry(0.116, 22, 16);
    hoodMainGeo.scale(1.18, 0.50, 0.72);
    const hoodMain = new THREE.Mesh(hoodMainGeo, collarJacketMat);
    hoodMain.rotation.x = 0.26;
    hoodMain.castShadow = true;
    hoodGroup.add(hoodMain);

    for (const side of [-1, 1]) {
      const sideFoldGeo = new THREE.SphereGeometry(0.072, 16, 12);
      sideFoldGeo.scale(1.05, 0.62, 0.85);
      const sideFold = new THREE.Mesh(sideFoldGeo, collarJacketMat);
      sideFold.position.set(side * 0.076, 0.006, 0.036);
      sideFold.rotation.y = side * 0.55;
      sideFold.rotation.z = -side * 0.18;
      hoodGroup.add(sideFold);
    }
    torso.add(hoodGroup);

    // Two white drawstring cords hanging down chest from the collar
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.040, 0.398, 0.118),
        new THREE.Vector3(side * 0.056, 0.328, 0.146),
        new THREE.Vector3(side * 0.054, 0.245, 0.152),
        new THREE.Vector3(side * 0.044, 0.182, 0.146),
      ]);
      const stringMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.0048, 8, false), drawstringMat);
      stringMesh.castShadow = true;
      torso.add(stringMesh);
    }
  }

  // Smooth sleeve tubes with quilted texture + knit cuffs + simple rounded hands
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.168, 0.36, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.115, 12, 24), sleeveJacketMat);
    upper.position.set(0, -0.09, 0);
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.185, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.105, 12, 24), sleeveJacketMat);
    forearm.position.set(0, -0.08, 0);
    forearm.castShadow = true;
    elbow.add(forearm);

    // Ribbed knit cuff
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.040, 0.038, 20), cuffMat);
    cuff.position.set(0, -0.155, 0);
    cuff.castShadow = true;
    elbow.add(cuff);

    // Simple rounded cartoon hand (soft palm block + 4 short rounded fingers + thumb, no nails)
    const hand = new THREE.Group();
    hand.position.set(0, -0.180, 0);
    elbow.add(hand);

    // Soft rounded palm block (back of hand +Z, palm -Z, extending along -Y)
    const palmGeo = new THREE.SphereGeometry(0.035, 18, 14);
    palmGeo.scale(0.96, 1.02, 0.50);
    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.position.set(0, -0.028, 0);
    palm.castShadow = true;
    hand.add(palm);

    // 4 short rounded fingers curving gently toward palm (-Z) so hand rests cleanly on knees
    const fingerSpecs = [
      [-0.020, -0.056, -0.004, 0.017, 0.0085, -0.10],
      [-0.006, -0.060, -0.005, 0.020, 0.0090, -0.03],
      [0.008, -0.059, -0.005, 0.019, 0.0088, 0.04],
      [0.020, -0.054, -0.003, 0.015, 0.0080, 0.11],
    ];
    for (const [fx, fy, fz, len, rad, rz] of fingerSpecs) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 8, 12), skinMat);
      f.position.set(fx * side, fy, fz);
      f.rotation.set(-0.34, 0, rz * side);
      f.castShadow = true;
      hand.add(f);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.018, 8, 12), skinMat);
    thumb.position.set(-0.028 * side, -0.034, -0.010);
    thumb.rotation.set(-0.28, 0, -0.55 * side);
    thumb.castShadow = true;
    hand.add(thumb);

    return { shoulder, elbow, hand };
  }

  const armLParts = buildArm(1);
  const armRParts = buildArm(-1);
  torso.add(armLParts.shoulder, armRParts.shoulder);

  // Legs with knees + corduroy pants + chunky sneakers with white soles & laces
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.088, -0.02, 0);

    const thighGeo = new THREE.CapsuleGeometry(0.064, 0.16, 10, 18);
    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.position.set(0, -0.11, 0);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.23, 0);
    hip.add(knee);

    const shinGeo = new THREE.CapsuleGeometry(0.056, 0.15, 10, 18);
    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.position.set(0, -0.10, 0);
    shin.castShadow = true;
    shin.receiveShadow = true;
    knee.add(shin);

    // Chunky sneaker
    const foot = new THREE.Group();
    foot.position.set(0, -0.23, 0.025);
    knee.add(foot);

    const upperShoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.095, 10, 16), shoeMat);
    upperShoe.rotation.x = Math.PI / 2;
    upperShoe.scale.set(1.05, 1.0, 0.78);
    upperShoe.position.set(0, -0.02, 0.035);
    upperShoe.castShadow = true;
    foot.add(upperShoe);

    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.10, 10, 16), soleMat);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.08, 1.0, 0.36);
    sole.position.set(0, -0.055, 0.036);
    sole.castShadow = true;
    foot.add(sole);

    // White lace bars across tongue
    for (let li = 0; li < 3; li++) {
      const lace = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.036, 4, 8), soleMat);
      lace.rotation.z = Math.PI / 2;
      lace.position.set(0, 0.014 - li * 0.005, 0.035 + li * 0.022);
      foot.add(lace);
    }

    return { hip, knee, foot };
  }

  const legLParts = buildLeg(1);
  const legRParts = buildLeg(-1);
  pelvis.add(legLParts.hip, legRParts.hip);

  // Neck + Sculpted Rounded Head (64x48 sphere deformed by vertex function, nose pushed from head mesh)
  // Head sits low into the soft jacket collar (almost no bare neck visible)
  const head = new THREE.Group();
  head.position.set(0, 0.420, 0.012);
  torso.add(head);

  const neckGeo = new THREE.CylinderGeometry(0.045, 0.052, 0.055, 18, 4);
  bakeVertexAO(neckGeo, (_x, y) => {
    const f = clamp01((y + 0.0275) / 0.055);
    return 0.62 + 0.28 * Math.sin(f * Math.PI);
  });
  const neckMat = skinMat.clone();
  neckMat.vertexColors = true;
  const neck = new THREE.Mesh(neckGeo, neckMat);
  neck.position.set(0, 0.005, 0);
  head.add(neck);

  const headRadius = 0.164;
  const headGeo = new THREE.SphereGeometry(headRadius, 64, 48);
  headGeo.rotateY(-Math.PI / 2);
  const posAttr = headGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    let x = posAttr.getX(i) * 1.04;
    let y = posAttr.getY(i) * 0.96;
    let z = posAttr.getZ(i) * 1.00;

    // Fuller rounded cheeks (wider and softly puffed at cheek level)
    const cheekBand = Math.exp(-Math.pow((y + 0.028) / 0.068, 2));
    x *= 1.0 + 0.11 * cheekBand;
    if (z > 0.02) {
      const cheekPuff = Math.exp(-Math.pow((Math.abs(x) - 0.088) / 0.048, 2)) * cheekBand;
      z += cheekPuff * 0.012;
    }

    // Soft forehead gently rounded forward
    if (y > 0.03 && z > 0) {
      const fh = clamp01((y - 0.03) / 0.09) * Math.exp(-(x * x) / 0.014);
      z += fh * 0.006;
    }

    // Slightly flattened face front across eyes/nose/mouth area
    if (z > 0.05) {
      const frontMask = clamp01((z - 0.05) / 0.11) * Math.exp(-(x * x) / 0.018) * Math.exp(-Math.pow((y - 0.005) / 0.125, 2));
      z -= frontMask * 0.013;
    }

    // Small rounded chin + soft jaw taper
    if (y < -0.045) {
      const t = clamp01((-0.045 - y) / 0.115);
      x *= 1 - 0.13 * t;
      const chin = Math.exp(-(x * x) / 0.0018) * Math.exp(-Math.pow((y + 0.120) / 0.036, 2));
      z += chin * 0.014;
      y -= chin * 0.005;
    }

    // Nose: small soft bump pushed out of the head mesh itself (no separate nose cone)
    if (z > 0.06) {
      const nx = x / 0.024;
      const ny = (y + 0.022) / 0.018;
      const nd2 = nx * nx + ny * ny;
      if (nd2 < 4.0) {
        const nb = Math.exp(-nd2 * 1.25);
        z += nb * 0.022;
        y -= nb * 0.003;
      }
    }

    posAttr.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();

  const headMesh = new THREE.Mesh(headGeo, headSkinMat);
  headMesh.position.set(0, 0.168, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = false;
  head.add(headMesh);

  // Ears: soft C-shapes at eye level, clearing cheek contour, same skin color slightly pinker
  const earSkinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinHex).lerp(new THREE.Color('#e8947c'), 0.28),
    roughness: 0.78,
    metalness: 0.0,
  });
  const earBowlMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinHex).lerp(new THREE.Color('#c86e54'), 0.44),
    roughness: 0.84,
    metalness: 0.0,
  });
  for (const s of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(s * 0.190, 0.163, -0.008);
    earGroup.rotation.y = s * 0.34;
    earGroup.rotation.z = -s * 0.08;

    // Soft C-shaped outer helix rim
    const earRimGeo = new THREE.TorusGeometry(0.023, 0.011, 12, 22, Math.PI * 1.48);
    const earRim = new THREE.Mesh(earRimGeo, earSkinMat);
    earRim.rotation.z = s > 0 ? -Math.PI * 0.74 : Math.PI * 0.26;
    earRim.scale.set(0.86, 1.16, 0.72);
    earRim.castShadow = true;
    earGroup.add(earRim);

    // Soft rounded lower lobe & base
    const lobeGeo = new THREE.SphereGeometry(0.018, 14, 12);
    lobeGeo.scale(0.62, 1.10, 0.72);
    const lobe = new THREE.Mesh(lobeGeo, earSkinMat);
    lobe.position.set(-s * 0.003, -0.014, 0.001);
    earGroup.add(lobe);

    // Recessed pinker inner bowl
    const earBowl = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 10), earBowlMat);
    earBowl.scale.set(0.45, 0.92, 0.56);
    earBowl.position.set(s * 0.003, -0.002, 0.003);
    earGroup.add(earBowl);
    head.add(earGroup);
  }

  // Eyes: big and open (~18-20% of face width, ~as tall as wide); white sclera,
  // large dark-brown iris (#3a2414) filling ~70% of eye height with black pupil and
  // one white highlight dot at upper left; dark upper lid line covering only top 15-20%.
  const scleraMat = new THREE.MeshStandardMaterial({
    color: '#f2f0ea',
    roughness: 0.32,
    emissive: new THREE.Color('#dedcd6'),
    emissiveIntensity: 0.06,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getKidIrisTexture(),
    roughness: 0.25,
    emissive: new THREE.Color('#20130a'),
    emissiveIntensity: 0.06,
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#070709', roughness: 0.14 });
  const highlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const lidBandMat = new THREE.MeshStandardMaterial({ color: '#1b110c', roughness: 0.45 });

  function buildEye(side) {
    const eyeRoot = new THREE.Group();
    eyeRoot.position.set(side * 0.064, 0.172, 0.141);
    eyeRoot.rotation.y = side * 0.16;
    head.add(eyeRoot);

    const R = 0.0375;
    // Uniform ellipsoid container so gaze rotations track the exact eye curvature (~20-21% face width)
    const eyeShape = new THREE.Group();
    eyeShape.scale.set(1.02, 1.02, 0.64);
    eyeRoot.add(eyeShape);

    // White sclera (~20% face width, open and rounded)
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 22), scleraMat);
    eyeShape.add(sclera);

    const gaze = new THREE.Group();
    eyeShape.add(gaze);

    // Large dark-brown iris (#3a2414) filling ~67% of eye height (sin(0.74) = 0.674)
    const irisAng = 0.74;
    const irisR = R * 1.010;
    const irisGeo = new THREE.SphereGeometry(irisR, 28, 16, 0, Math.PI * 2, 0, irisAng);
    irisGeo.rotateX(Math.PI / 2);
    const irisUv = irisGeo.attributes.uv;
    const irisPos = irisGeo.attributes.position;
    const irisRim = irisR * Math.sin(irisAng);
    for (let i = 0; i < irisPos.count; i++) {
      irisUv.setXY(
        i,
        0.5 + (irisPos.getX(i) / irisRim) * 0.48,
        0.5 + (irisPos.getY(i) / irisRim) * 0.48
      );
    }
    irisUv.needsUpdate = true;
    const iris = new THREE.Mesh(irisGeo, irisMat);
    gaze.add(iris);

    // Black pupil inside iris
    const pupilGeo = new THREE.SphereGeometry(R * 1.018, 24, 14, 0, Math.PI * 2, 0, 0.37);
    pupilGeo.rotateX(Math.PI / 2);
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    gaze.add(pupil);

    // Crisp white highlight dot at upper left (viewer's upper-left: -X, +Y)
    const specMain = new THREE.Mesh(new THREE.SphereGeometry(0.0054, 12, 10), highlightMat);
    specMain.scale.set(1, 1, 0.45);
    specMain.position.set(-0.0098, 0.0090, R * 0.96);
    gaze.add(specMain);

    // Curved upper eyelid hood & crisp dark upper lid line following the eye's round contour
    const upperLidPivot = new THREE.Group();
    eyeShape.add(upperLidPivot);

    const lidCapR = R * 1.032;
    const lidMaxPolar = 1.34;
    const lidHoodGeo = new THREE.SphereGeometry(lidCapR, 28, 12, 0, Math.PI * 2, 0, lidMaxPolar);
    const lhPos = lidHoodGeo.attributes.position;
    for (let i = 0; i < lhPos.count; i++) {
      const vx = lhPos.getX(i);
      const vy = lhPos.getY(i);
      const vz = lhPos.getZ(i);
      const srcPolar = Math.acos(Math.max(-1, Math.min(1, vy / lidCapR)));
      const frac = clamp01(srcPolar / lidMaxPolar);
      const u = Math.max(-1, Math.min(1, vx / (lidCapR * 0.90)));
      const frontness = smooth(clamp01((vz / lidCapR + 0.15) / 0.55));
      const archY = 0.78 - 0.54 * u * u;
      const targetRimPolar = lerp(0.92, Math.acos(Math.max(-0.9, Math.min(0.95, archY))), frontness);
      const newPolar = frac * targetRimPolar;
      const azim = Math.atan2(vx, vz);
      const sp = Math.sin(newPolar);
      lhPos.setXYZ(
        i,
        lidCapR * sp * Math.sin(azim),
        lidCapR * Math.cos(newPolar),
        lidCapR * sp * Math.cos(azim)
      );
    }
    lidHoodGeo.computeVertexNormals();
    const lidHood = new THREE.Mesh(lidHoodGeo, skinMat);
    upperLidPivot.add(lidHood);

    const lidPts = [];
    const lidLineR = R * 1.036;
    for (let i = 0; i <= 16; i++) {
      const u = (i / 16) * 2 - 1;
      const lx = u * lidLineR * 0.90;
      const ly = lidLineR * (0.78 - 0.54 * u * u);
      const lz = Math.sqrt(Math.max(1e-5, lidLineR * lidLineR - lx * lx - ly * ly));
      lidPts.push(new THREE.Vector3(lx, ly, lz));
    }
    const lidBand = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lidPts), 24, 0.0028, 8, false),
      lidBandMat
    );
    upperLidPivot.add(lidBand);

    return { eyeRoot, gaze, upperLidPivot };
  }

  const eyeL = buildEye(1);
  const eyeR = buildEye(-1);

  // Optional round spectacles (for yellow-jacket kid in rear-view mirror)
  if (opts.glasses) {
    const frameMat = new THREE.MeshStandardMaterial({ color: '#1b1614', roughness: 0.42, metalness: 0.2 });
    for (const s of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.0046, 10, 28), frameMat);
      rim.position.set(s * 0.064, 0.172, 0.178);
      rim.rotation.y = s * 0.12;
      head.add(rim);
    }
    const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.0038, 0.024, 4, 8), frameMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.176, 0.182);
    head.add(bridge);
  }

  // Thick dark-brown brows above eyes, lower in the middle for worried look
  const browColor = new THREE.Color(hairHex).multiplyScalar(0.82);
  const browMat = new THREE.MeshStandardMaterial({ color: browColor, roughness: 0.58 });
  const browL = new THREE.Group();
  browL.position.set(0.062, 0.218, 0.152);
  const browLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.0092, 0.044, 6, 12), browMat);
  browLMesh.rotation.z = Math.PI / 2;
  browLMesh.scale.set(0.86, 1.0, 0.55);
  browL.add(browLMesh);
  head.add(browL);

  const browR = new THREE.Group();
  browR.position.set(-0.062, 0.218, 0.152);
  const browRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.0092, 0.044, 6, 12), browMat);
  browRMesh.rotation.z = Math.PI / 2;
  browRMesh.scale.set(0.86, 1.0, 0.55);
  browR.add(browRMesh);
  head.add(browR);

  // Mouth: dark inset shape following the face surface, upper-teeth strip ONLY when open (no chunky lips)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.090, 0.144);
  head.add(mouthGroup);

  const mouthShapePts = [];
  for (let i = 0; i <= 12; i++) {
    const u = (i / 12) * 2 - 1;
    const mx = u * 0.024;
    const my = -0.002 + (1 - u * u) * 0.003;
    const mz = -u * u * 0.004;
    mouthShapePts.push(new THREE.Vector3(mx, my, mz));
  }
  const closedMouthLine = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mouthShapePts), 16, 0.0028, 8, false),
    new THREE.MeshStandardMaterial({ color: '#2b1214', roughness: 0.85 })
  );
  mouthGroup.add(closedMouthLine);

  const innerMouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 18, 12),
    new THREE.MeshStandardMaterial({ color: '#240d0f', roughness: 0.90 })
  );
  innerMouth.scale.set(1.18, 0.42, 0.28);
  innerMouth.position.set(0, 0, -0.001);
  mouthGroup.add(innerMouth);

  const teethStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.0062, 0.004),
    new THREE.MeshStandardMaterial({ color: '#f0ede4', roughness: 0.35 })
  );
  teethStrip.position.set(0, 0.0036, 0.0035);
  mouthGroup.add(teethStrip);

  // Hair: thick, full mop covering the entire skull with crown volume, falling over forehead to the brows
  // and over the tops of the ears: chunky rounded tapered locks (3-4 cm wide), dark brown with lighter brown tips.
  const hairGroup = new THREE.Group();
  hairGroup.position.set(0, 0.168, 0);
  head.add(hairGroup);

  // Solid under-cap over crown, temples & back nape, stopping well above the brows in front
  const capRadius = 0.171;
  const maxSrcPolar = Math.PI * 0.72;
  const capGeo = new THREE.SphereGeometry(capRadius, 44, 32, 0, Math.PI * 2, 0, maxSrcPolar);
  const capPos = capGeo.attributes.position;
  for (let i = 0; i < capPos.count; i++) {
    const vx = capPos.getX(i);
    const vy = capPos.getY(i);
    const vz = capPos.getZ(i);
    const polar = Math.acos(Math.max(-1, Math.min(1, vy / capRadius)));
    const polarFrac = clamp01(polar / maxSrcPolar);
    const azim = Math.atan2(vx, vz);
    const nz = Math.cos(azim);
    // Keep front & temples high above brows (maxPolar ~1.04 rad); wrap deeper down the back nape (-Z)
    const backness = smooth(clamp01((-nz - 0.16) / 0.55));
    const newPolar = polarFrac * lerp(1.04, 2.16, backness);
    const sp = Math.sin(newPolar);
    const cp = Math.cos(newPolar);
    let x = capRadius * sp * Math.sin(azim) * 1.06;
    let y = capRadius * cp * 1.01;
    let z = capRadius * sp * Math.cos(azim) * 1.03;
    if (y > 0.04) y += (y - 0.04) * 0.07;
    capPos.setXYZ(i, x, y, z);
  }
  capGeo.computeVertexNormals();
  const hairCap = new THREE.Mesh(capGeo, hairCapMat);
  hairCap.position.set(0, 0.002, -0.004);
  hairGroup.add(hairCap);

  function headSurfacePos(theta, phi, lift = 0) {
    const rx = 0.179;
    const ry = 0.172;
    const rz = 0.175;
    const sp = Math.sin(phi);
    const cp = Math.cos(phi);
    const st = Math.sin(theta);
    const ct = Math.cos(theta);
    let x = rx * sp * st;
    let y = ry * cp;
    let z = rz * sp * ct;
    const cheekBand = Math.exp(-Math.pow((y + 0.026) / 0.068, 2));
    x *= 1.0 + 0.06 * cheekBand;
    const len = Math.hypot(x, y, z) || 1;
    return new THREE.Vector3(x + (x / len) * lift, y + (y / len) * lift, z + (z / len) * lift);
  }

  const midHairCol = new THREE.Color(hairHex);
  const rootHairCol = new THREE.Color(hairHex).multiplyScalar(0.84);
  const topHairCol = new THREE.Color(hairHex).lerp(new THREE.Color('#7a5236'), 0.65).multiplyScalar(1.12);

  function makeChunkyMopLock(theta, phiStart, phiEnd, width, thick, lift0, lift1, twistTip, mat) {
    const segU = 10;
    const pos = [];
    const cols = [];
    const idx = [];
    const tmpCol = new THREE.Color();
    // 6-point rounded cross-section: L, TL, T, TR, R, B
    const ringCount = 6;
    const ringAngles = [
      [-1.00, 0.00, 0.44], // L crevice
      [-0.58, 0.68, 0.92], // TL
      [0.00, 0.92, 1.06],  // T glossy top ridge
      [0.58, 0.68, 0.92],  // TR
      [1.00, 0.00, 0.44],  // R crevice
      [0.00, -0.42, 0.32], // B underside
    ];

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const phi = lerp(phiStart, phiEnd, u);
      const lift = lerp(lift0, lift1, u) + 0.007 * Math.sin(u * Math.PI);
      // Chunky 3.5-4.5 cm wide rounded lock with soft rounded U-tip
      const rootScale = 0.68 + 0.32 * smooth(clamp01(u / 0.22));
      const tipScale = u > 0.76 ? Math.max(0.32, Math.sqrt(Math.max(0.0, 1 - Math.pow((u - 0.76) / 0.26, 2)))) : 1.0;
      const wHalf = width * 0.5 * rootScale * tipScale;
      const th = thick * (0.76 + 0.24 * Math.sin(u * Math.PI)) * (u > 0.84 ? Math.max(0.36, 1 - (u - 0.84) / 0.19) : 1.0);

      const center = headSurfacePos(theta + twistTip * u * u, phi, lift);
      const nrm = center.clone().normalize();
      const tangentTheta = new THREE.Vector3(Math.cos(theta), 0, -Math.sin(theta)).normalize();

      // Crown & upper-ridge locks catch lighter, glossier tops (#7a5236)
      const topMix = smooth(clamp01(1.0 - phi / 1.25)) * 0.55 + clamp01(1.0 - Math.abs(u - 0.45) * 1.4) * 0.35;
      tmpCol.copy(u < 0.25 ? rootHairCol : midHairCol).lerp(topHairCol, clamp01(topMix));
      const rootAo = lerp(0.76, 1.0, smooth(clamp01(u / 0.22)));

      for (let v = 0; v < ringCount; v++) {
        const [rx, ry, ao] = ringAngles[v];
        const pt = center.clone()
          .addScaledVector(tangentTheta, rx * wHalf)
          .addScaledVector(nrm, ry * th);
        pos.push(pt.x, pt.y, pt.z);
        const k = rootAo * ao;
        cols.push(tmpCol.r * k, tmpCol.g * k, tmpCol.b * k);
      }
    }
    for (let iu = 0; iu < segU; iu++) {
      const r0 = iu * ringCount;
      const r1 = (iu + 1) * ringCount;
      for (let k = 0; k < ringCount; k++) {
        const kn = (k + 1) % ringCount;
        idx.push(r0 + k, r1 + k, r1 + kn);
        idx.push(r0 + k, r1 + kn, r0 + kn);
      }
    }
    // Cap rounded tip
    const last = segU * ringCount;
    idx.push(last + 0, last + 2, last + 1);
    idx.push(last + 0, last + 3, last + 2);
    idx.push(last + 0, last + 4, last + 3);
    idx.push(last + 0, last + 5, last + 4);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }

  const hairRng = createRng(opts.seed || 307);
  // 1) Heavy mop fringe: 13 chunky rounded locks (3.5-4.3 cm wide) falling across forehead right above brows
  for (let i = 0; i < 13; i++) {
    const u = (i / 12) * 2 - 1;
    const theta = u * 1.06;
    const phiStart = 0.20 + (hairRng() - 0.5) * 0.04;
    const centerLift = Math.exp(-(u * u) / 0.14) * 0.032;
    const phiEnd = 1.21 + Math.cos(u * 1.2) * 0.03 - centerLift + (hairRng() - 0.5) * 0.025;
    const w = 0.036 + hairRng() * 0.008;
    const lift0 = 0.022;
    const lift1 = (i % 2 === 0 ? 0.017 : 0.022);
    const twist = -u * 0.03 + (hairRng() - 0.5) * 0.02;
    hairGroup.add(makeChunkyMopLock(theta, phiStart, phiEnd, w, 0.020, lift0, lift1, twist, hairMat));
  }

  // 2) Top crown mop volume: 12 overlapping chunky rounded locks fanning forward & out from crown
  for (let i = 0; i < 12; i++) {
    const u = (i / 11) * 2 - 1;
    const theta = u * 1.48;
    const phiStart = 0.04 + hairRng() * 0.04;
    const phiEnd = 0.88 + (hairRng() - 0.5) * 0.10;
    const w = 0.040 + hairRng() * 0.008;
    const lift = 0.026 + (i % 2) * 0.005;
    hairGroup.add(makeChunkyMopLock(theta, phiStart, phiEnd, w, 0.022, 0.020, lift, u * 0.04, hairMat));
  }

  // 3) Side & temple locks: 12 chunky locks framing temples above/behind the ears so ears stay clearly visible
  for (let i = 0; i < 12; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const tier = Math.floor(i / 2);
    const theta = side * (1.10 + tier * 0.19);
    const phiStart = 0.18 + (tier % 2) * 0.06;
    const overEar = tier >= 1 && tier <= 3;
    const phiEnd = overEar ? (1.14 + (tier % 2) * 0.04) : (1.36 + (tier % 3) * 0.05);
    const w = 0.038 + hairRng() * 0.007;
    const twistForward = -side * (0.08 - tier * 0.02);
    hairGroup.add(makeChunkyMopLock(theta, phiStart, phiEnd, w, 0.020, 0.018, 0.020, twistForward, hairMat));
  }

  // 4) Back crown & nape locks: 14 chunky locks covering the back of the skull
  for (let i = 0; i < 14; i++) {
    const theta = Math.PI * 0.58 + (i / 13) * Math.PI * 0.84;
    const phiStart = 0.08 + (i % 2) * 0.08;
    const phiEnd = 1.88 + (i % 3) * 0.08;
    hairGroup.add(makeChunkyMopLock(theta, phiStart, phiEnd, 0.044, 0.020, 0.018, 0.020, 0, hairMat));
  }

  // Optional ribbed knit beanie (for background passenger in Shot 1)
  if (opts.beanieColor) {
    const beanieMat = new THREE.MeshStandardMaterial({
      color: opts.beanieColor,
      normalMap: getKnitNormalMap(38, [3, 2]),
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.86,
      metalness: 0.0,
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.194, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
      beanieMat
    );
    dome.scale.set(1.10, 1.04, 1.04);
    dome.position.set(0, 0.052, -0.015);
    dome.rotation.x = -0.20;
    hairGroup.add(dome);
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.192, 0.032, 12, 28), beanieMat);
    brim.rotation.x = Math.PI / 2 - 0.20;
    brim.scale.set(1.10, 1.04, 1.0);
    brim.position.set(0, 0.080, -0.010);
    hairGroup.add(brim);
  }

  function setFace({ eyes = 'normal', brows = 0, mouth = 'closed', look = [0, 0] } = {}) {
    // Open alert eyes with upper lid covering only top 15-20%
    let lidRot = 0.0;
    if (eyes === 'wide') lidRot = -0.10;
    else if (eyes === 'narrow') lidRot = 0.16;
    else if (eyes === 'closed') lidRot = 0.56;
    eyeL.upperLidPivot.rotation.x = lidRot;
    eyeR.upperLidPivot.rotation.x = lidRot;
    eyeL.upperLidPivot.rotation.z = 0.0;
    eyeR.upperLidPivot.rotation.z = 0.0;

    // Gaze look [x, y] in -1..1
    const lx = Math.max(-1, Math.min(1, look[0] ?? 0));
    const ly = Math.max(-1, Math.min(1, look[1] ?? 0));
    for (const eye of [eyeL, eyeR]) {
      eye.gaze.rotation.y = lx * 0.30;
      eye.gaze.rotation.x = -ly * 0.26;
    }

    // Eyebrows: brows < 0 (worried: inner ends rise higher toward the middle)
    const b = Math.max(-1, Math.min(1, brows));
    const lift = b < 0 ? -b * 0.006 : -b * 0.005;
    browL.position.y = 0.221 + lift;
    browR.position.y = 0.221 + lift;
    browL.rotation.z = b * 0.26;
    browR.rotation.z = -b * 0.26;

    // Mouth: dark inset shape, upper-teeth strip ONLY when open
    if (mouth === 'open') {
      closedMouthLine.visible = false;
      innerMouth.visible = true;
      innerMouth.scale.set(1.18, 0.48, 0.28);
      teethStrip.visible = true;
      teethStrip.position.set(0, 0.0036, 0.0035);
    } else if (mouth === 'smile') {
      closedMouthLine.visible = false;
      innerMouth.visible = true;
      innerMouth.scale.set(1.24, 0.40, 0.28);
      teethStrip.visible = true;
      teethStrip.position.set(0, 0.0032, 0.0035);
    } else if (mouth === 'o') {
      closedMouthLine.visible = false;
      innerMouth.visible = true;
      innerMouth.scale.set(0.60, 0.68, 0.30);
      teethStrip.visible = false;
    } else {
      // 'closed'
      closedMouthLine.visible = true;
      innerMouth.visible = false;
      teethStrip.visible = false;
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

// ---------- 2. makeGhost(opts) ----------
/**
 * Builds the uncanny adult ghost woman: ~6.5 heads tall (~1.78 m),
 * very thin long limbs & 5 long fingers, pale grey skin, sunken grey eyes,
 * huge toothy grin, 60+ stringy dark hair strands, loose dashed dress, bare feet.
 */
export function makeGhost(opts = {}) {
  const root = new THREE.Group();
  root.name = 'ghost';

  // Smooth pale grey skin #b5b2ac (MeshStandardMaterial, roughness ~0.70)
  const skinMat = new THREE.MeshStandardMaterial({
    color: '#b5b2ac',
    roughness: 0.70,
    metalness: 0.0,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getGhostHeadTexture(),
    vertexColors: true,
    roughness: 0.70,
    metalness: 0.0,
  });
  const dressMat = new THREE.MeshStandardMaterial({
    map: getGhostDressTexture(),
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const dressBodyMat = dressMat.clone();
  dressBodyMat.vertexColors = true;
  // Wet dark hair (#141414, roughness 0.44 per spec)
  const hairMat = new THREE.MeshStandardMaterial({
    color: '#141414',
    roughness: 0.44,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  // Helper for organic tapered lathe limb segments (built along -Y from 0 down to -len)
  function makeTaperedLimb(len, radiiPairs, segs = 16) {
    const pts = radiiPairs.map(([t, r]) => new THREE.Vector2(Math.max(0.002, r), -t * len));
    const geo = new THREE.LatheGeometry(pts, segs);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, skinMat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // 6.5 heads tall (~1.78 m; head ~0.27 m)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.86, 0);
  root.add(pelvis);

  const torso = new THREE.Group();
  pelvis.add(torso);

  // Thin loose sage-green-grey printed dress (#b4b8a0) hanging from narrow shoulders down past knees
  const dressPts = [
    new THREE.Vector2(0.054, 0.50),
    new THREE.Vector2(0.118, 0.46),
    new THREE.Vector2(0.114, 0.30),
    new THREE.Vector2(0.134, 0.12),
    new THREE.Vector2(0.202, -0.14),
    new THREE.Vector2(0.244, -0.44),
    new THREE.Vector2(0.258, -0.58),
  ];
  const dressGeo = new THREE.LatheGeometry(dressPts, 36);
  const dp = dressGeo.attributes.position;
  const dressCols = new Float32Array(dp.count * 3);
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i);
    const y = dp.getY(i);
    const z = dp.getZ(i);
    const ang = Math.atan2(z, x);
    const drape = clamp01((0.30 - y) / 0.88);
    const foldWave = 0.08 * Math.sin(ang * 7) + 0.05 * Math.cos(ang * 11 + 1.2);
    const fold = 1 + drape * foldWave;
    dp.setXYZ(i, x * 1.02 * fold, y, z * 0.76 * fold);

    // Baked AO in inward drapery troughs, under collar/armpits, and hem weathering
    const foldAo = 1.0 - drape * clamp01((-foldWave + 0.03) * 2.2) * 0.22;
    const collarAo = y > 0.34 ? lerp(1.0, 0.76, clamp01((y - 0.34) / 0.16)) : 1.0;
    const hemAo = y < -0.35 ? lerp(1.0, 0.82, clamp01((-0.35 - y) / 0.23)) : 1.0;
    const k = clamp01(foldAo * collarAo * hemAo);
    dressCols[i * 3] = k;
    dressCols[i * 3 + 1] = k;
    dressCols[i * 3 + 2] = k;
  }
  dressGeo.setAttribute('color', new THREE.BufferAttribute(dressCols, 3));
  dressGeo.computeVertexNormals();
  const dress = new THREE.Mesh(dressGeo, dressBodyMat);
  dress.castShadow = true;
  dress.receiveShadow = true;
  torso.add(dress);

  // Smooth continuous thin skin-covered arms with functional elbow bend & slender bony hands
  function buildGhostArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.122, 0.45, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.052, 0.14, 16, 1, true), dressMat);
    sleeve.position.set(0, -0.05, 0);
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const upperLen = 0.305;
    const upperArm = makeTaperedLimb(upperLen, [
      [0.0, 0.0245], [0.45, 0.0215], [0.90, 0.0190], [1.0, 0.0185],
    ], 14);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -upperLen, 0);
    shoulder.add(elbow);

    // Flush elbow cap matching exact limb radius (0.0185) so bending reveals no gap or protruding joint
    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.0185, 12, 10), skinMat);
    elbowCap.castShadow = true;
    elbow.add(elbowCap);

    const foreLen = 0.305;
    const forearm = makeTaperedLimb(foreLen, [
      [0.0, 0.0185], [0.45, 0.0162], [0.85, 0.0142], [1.0, 0.0135],
    ], 14);
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.position.set(0, -foreLen, 0);
    hand.scale.setScalar(1.06);
    elbow.add(hand);

    // Smooth gaunt palm
    const palmGeo = new THREE.SphereGeometry(0.030, 14, 12);
    palmGeo.scale(0.92, 1.32, 0.40);
    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.position.set(0, -0.040, 0);
    palm.castShadow = true;
    hand.add(palm);

    // 5 smooth slender fingers (no protruding ball joints)
    const fingers = [];
    const specs = [
      { bx: -0.024, by: -0.070, len: 0.092, rad: 0.0052, baseSpread: -0.18 },
      { bx: -0.008, by: -0.078, len: 0.104, rad: 0.0055, baseSpread: -0.06 },
      { bx: 0.008, by: -0.077, len: 0.099, rad: 0.0053, baseSpread: 0.06 },
      { bx: 0.023, by: -0.068, len: 0.086, rad: 0.0049, baseSpread: 0.18 },
    ];
    for (const sp of specs) {
      const pivot = new THREE.Group();
      pivot.position.set(sp.bx * side, sp.by, 0);

      const seg1 = makeTaperedLimb(sp.len * 0.50, [
        [0.0, sp.rad], [0.5, sp.rad * 0.88], [1.0, sp.rad * 0.80],
      ], 8);
      pivot.add(seg1);

      const seg2 = makeTaperedLimb(sp.len * 0.52, [
        [0.0, sp.rad * 0.80], [0.6, sp.rad * 0.65], [1.0, sp.rad * 0.42],
      ], 8);
      seg2.position.set(0, -sp.len * 0.50, 0);
      seg2.rotation.x = 0.24;
      pivot.add(seg2);

      hand.add(pivot);
      fingers.push({ pivot, baseSpread: sp.baseSpread * side, isThumb: false });
    }

    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(0.028 * side, -0.040, 0.010);
    const tSeg1 = makeTaperedLimb(0.040, [[0, 0.0062], [1, 0.0052]], 8);
    thumbPivot.add(tSeg1);
    const tSeg2 = makeTaperedLimb(0.036, [[0, 0.0052], [1, 0.0034]], 8);
    tSeg2.position.set(0, -0.040, 0);
    tSeg2.rotation.x = 0.22;
    thumbPivot.add(tSeg2);
    hand.add(thumbPivot);
    fingers.push({ pivot: thumbPivot, baseSpread: 0.42 * side, isThumb: true });

    return { shoulder, elbow, hand, fingers };
  }

  const armLParts = buildGhostArm(1);
  const armRParts = buildGhostArm(-1);
  torso.add(armLParts.shoulder, armRParts.shoulder);

  // Smooth thin tapered legs & bare feet (no protruding knee balls)
  function buildGhostLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.075, -0.05, 0);

    const thigh = makeTaperedLimb(0.40, [
      [0.0, 0.045], [0.40, 0.036], [0.85, 0.030], [1.0, 0.029],
    ]);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.40, 0);
    hip.add(knee);

    const shin = makeTaperedLimb(0.39, [
      [0.0, 0.029], [0.25, 0.027], [0.70, 0.021], [1.0, 0.019],
    ]);
    knee.add(shin);

    const foot = new THREE.Group();
    foot.position.set(0, -0.39, 0.02);
    knee.add(foot);

    const footMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.11, 8, 12), skinMat);
    footMesh.rotation.x = Math.PI / 2;
    footMesh.scale.set(1.0, 1.0, 0.45);
    footMesh.position.set(0, -0.01, 0.045);
    footMesh.castShadow = true;
    foot.add(footMesh);

    for (let ti = 0; ti < 5; ti++) {
      const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.016, 4, 6), skinMat);
      toe.rotation.x = Math.PI / 2;
      toe.position.set((-0.018 + ti * 0.009) * side, -0.014, 0.112);
      foot.add(toe);
    }

    return { hip, knee, foot };
  }

  const legLParts = buildGhostLeg(1);
  const legRParts = buildGhostLeg(-1);
  pelvis.add(legLParts.hip, legRParts.hip);

  // Shorter thin grey neck + head scaled to ~85% of S9 size for adult proportions
  const head = new THREE.Group();
  head.position.set(0, 0.478, 0.01);
  head.scale.setScalar(0.81);
  torso.add(head);

  const ghostNeckGeo = new THREE.CylinderGeometry(0.028, 0.034, 0.065, 20, 4);
  bakeVertexAO(ghostNeckGeo, (_x, y) => {
    const f = clamp01((y + 0.0325) / 0.065);
    return lerp(0.86, 0.66, f * f);
  });
  const ghostNeckMat = skinMat.clone();
  ghostNeckMat.vertexColors = true;
  const neck = new THREE.Mesh(ghostNeckGeo, ghostNeckMat);
  neck.position.set(0, 0.022, 0);
  neck.castShadow = true;
  head.add(neck);

  // SphereGeometry rotated -PI/2 on Y puts u=0.5 directly at +Z (front of face!)
  const headGeo = new THREE.SphereGeometry(0.118, 48, 36);
  headGeo.rotateY(-Math.PI / 2);
  const hp = headGeo.attributes.position;
  const hCols = new Float32Array(hp.count * 3);
  for (let i = 0; i < hp.count; i++) {
    let x = hp.getX(i) * 0.88;
    let y = hp.getY(i) * 1.24;
    let z = hp.getZ(i) * 0.92;
    if (y < -0.02) {
      const t = clamp01((-0.02 - y) / 0.13);
      x *= 1 - 0.26 * t;
      z += 0.010 * Math.exp(-(x * x) / 0.003) * t;
    }
    // Deep sunken eye sockets + gaunt sunken cheek hollows + baked vertex AO
    let ao = 1.0;
    const ed = Math.hypot((Math.abs(x) - 0.042) / 0.034, (y - 0.020) / 0.032);
    if (z > 0.04 && ed < 1.25) {
      const sock = Math.exp(-ed * ed * 1.7);
      z -= sock * 0.022;
      ao *= 1.0 - 0.38 * sock;
    }
    const cd = Math.hypot((Math.abs(x) - 0.050) / 0.028, (y + 0.040) / 0.038);
    if (z > 0.02 && cd < 1.3) {
      const hollow = Math.exp(-cd * cd * 1.8);
      x -= Math.sign(x || 1) * hollow * 0.018 * 0.65;
      z -= hollow * 0.018 * 0.65;
      ao *= 1.0 - 0.28 * hollow;
    }
    if (y < -0.08) {
      ao *= lerp(1.0, 0.78, clamp01((-0.08 - y) / 0.065));
    }
    // Small soft pinched nose pushed out of face
    if (z > 0.06) {
      const nxd = x / 0.015;
      const nyd = (y + 0.014) / 0.018;
      const nd2 = nxd * nxd + nyd * nyd;
      if (nd2 < 3.0) {
        z += Math.exp(-nd2 * 1.4) * 0.016;
      }
    }
    hp.setXYZ(i, x, y, z);
    const k = clamp01(ao);
    hCols[i * 3] = k;
    hCols[i * 3 + 1] = k;
    hCols[i * 3 + 2] = k;
  }
  headGeo.setAttribute('color', new THREE.BufferAttribute(hCols, 3));
  headGeo.computeVertexNormals();

  const headMesh = new THREE.Mesh(headGeo, headMat);
  headMesh.position.set(0, 0.175, 0.012);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  // Bulging shaded white eyes in dark sockets with a dark perimeter rim & small pupil
  const gScleraMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getGhostScleraTexture(),
    roughness: 0.40,
    metalness: 0.0,
  });
  const gIrisRingMat = new THREE.MeshStandardMaterial({ color: '#242826', roughness: 0.35 });
  const gPupilMat = new THREE.MeshStandardMaterial({ color: '#050607', roughness: 0.12 });
  const gSpecMat = new THREE.MeshBasicMaterial({ color: '#f4f6f0' });
  const gSocketRingMat = new THREE.MeshStandardMaterial({ color: '#141614', roughness: 0.88 });

  for (const s of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(s * 0.041, 0.193, 0.088);
    eg.rotation.y = s * 0.12;
    head.add(eg);

    // Dark socket rim wrapping cleanly around the bulging eye perimeter
    const socketRim = new THREE.Mesh(new THREE.TorusGeometry(0.0252, 0.0046, 10, 28), gSocketRingMat);
    socketRim.position.set(0, 0, 0.0105);
    socketRim.scale.set(1.04, 1.00, 0.90);
    eg.add(socketRim);

    const eyeBallGeo = new THREE.SphereGeometry(0.0255, 24, 20);
    eyeBallGeo.rotateY(-Math.PI / 2);
    const eyeBall = new THREE.Mesh(eyeBallGeo, gScleraMat);
    eyeBall.scale.set(1.0, 0.96, 0.88);
    eg.add(eyeBall);

    // Small dark iris & crisp black pupil positioned cleanly on front surface
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0064, 14, 10), gIrisRingMat);
    iris.scale.set(1, 1, 0.36);
    iris.position.set(0, 0, 0.0220);
    eg.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0044, 12, 10), gPupilMat);
    pupil.scale.set(1, 1, 0.36);
    pupil.position.set(0, 0, 0.0228);
    eg.add(pupil);

    const spec = new THREE.Mesh(new THREE.SphereGeometry(0.0018, 8, 6), gSpecMat);
    spec.position.set(-0.0018, 0.0022, 0.0242);
    eg.add(spec);
  }

  // Wide eerie toothy grin curving up into the cheeks (matching ghostface_big.jpg)
  const grinGroup = new THREE.Group();
  grinGroup.position.set(0, 0.175, 0.012);
  head.add(grinGroup);

  const smilePts = [];
  const smileUpperPts = [];
  const smileLowerPts = [];
  for (let i = 0; i <= 24; i++) {
    const u = (i / 24) * 2 - 1; // -1..1
    const y = -0.066 + Math.pow(Math.abs(u), 1.8) * 0.036;
    const tJaw = clamp01((-0.02 - y) / 0.13);
    const rx = 0.118 * 0.88 * (1 - 0.26 * tJaw);
    const ry = 0.118 * 1.24;
    const rz = 0.118 * 0.92;
    const horiz = Math.sqrt(Math.max(0.05, 1 - (y / ry) * (y / ry)));
    const x = u * rx * horiz * 0.78;
    const zBase = rz * Math.sqrt(Math.max(0.04, horiz * horiz - (x / rx) * (x / rx)));
    const chinBump = 0.010 * Math.exp(-(x * x) / 0.003) * tJaw;
    const zSurf = zBase + chinBump;
    const gap = 0.0068 * Math.pow(Math.max(0, 1 - u * u * 0.85), 0.55);
    smilePts.push(new THREE.Vector3(x, y, zSurf - 0.0005));
    smileUpperPts.push(new THREE.Vector3(x, y + gap, zSurf + 0.0024));
    smileLowerPts.push(new THREE.Vector3(x, y - gap, zSurf + 0.0020));
  }
  const smileCurve = new THREE.CatmullRomCurve3(smilePts);
  const upperLipCurve = new THREE.CatmullRomCurve3(smileUpperPts);
  const lowerLipCurve = new THREE.CatmullRomCurve3(smileLowerPts);

  const mouthCavity = new THREE.Mesh(
    new THREE.TubeGeometry(smileCurve, 32, 0.0066, 8, false),
    new THREE.MeshStandardMaterial({ color: '#141111', roughness: 0.95 })
  );
  mouthCavity.scale.set(1.0, 1.0, 0.45);
  grinGroup.add(mouthCavity);

  const lipDarkMat = new THREE.MeshStandardMaterial({ color: '#1d1b1b', roughness: 0.80 });
  grinGroup.add(new THREE.Mesh(new THREE.TubeGeometry(upperLipCurve, 32, 0.0018, 8, false), lipDarkMat));
  grinGroup.add(new THREE.Mesh(new THREE.TubeGeometry(lowerLipCurve, 32, 0.0016, 8, false), lipDarkMat));

  const toothMat = new THREE.MeshStandardMaterial({
    color: '#cccac0',
    roughness: 0.50,
  });
  for (let i = 1; i <= 13; i++) {
    const t = i / 14;
    const p = smileCurve.getPoint(t);
    const tan = smileCurve.getTangent(t);
    const nrm = new THREE.Vector3(p.x, 0, p.z).normalize();
    const ry = Math.atan2(tan.x, tan.z) - Math.PI / 2;
    const rz = Math.atan2(tan.y, Math.hypot(tan.x, tan.z));
    const centerFrac = Math.pow(Math.max(0.28, 1 - Math.pow(t * 2 - 1, 2)), 0.42);

    const upperTooth = new THREE.Mesh(new THREE.BoxGeometry(0.0054, 0.0058 * centerFrac, 0.0038), toothMat);
    upperTooth.position.copy(p).addScaledVector(nrm, 0.0026);
    upperTooth.position.y += 0.0026 * centerFrac;
    upperTooth.rotation.set(0, ry, rz);
    grinGroup.add(upperTooth);

    const lowerTooth = new THREE.Mesh(new THREE.BoxGeometry(0.0048, 0.0048 * centerFrac, 0.0036), toothMat);
    lowerTooth.position.copy(p).addScaledVector(nrm, 0.0024);
    lowerTooth.position.y -= 0.0024 * centerFrac;
    lowerTooth.rotation.set(0, ry, rz);
    grinGroup.add(lowerTooth);
  }

  // Wet, stringy, dark (#141414) hair parted in the middle, falling down the sides and back
  function makeHairRibbon(pts, rootW, tipW) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const segs = 16;
    const pos = [];
    const idx = [];
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const p = curve.getPoint(t);
      const tan = curve.getTangent(t);
      const twist = t * 1.4;
      const radial = new THREE.Vector3(p.x, 0, p.z);
      if (radial.lengthSq() < 1e-6) radial.set(0, 0, 1);
      else radial.normalize();
      const sideVec = new THREE.Vector3().crossVectors(tan, radial);
      if (sideVec.lengthSq() < 1e-6) sideVec.set(1, 0, 0);
      else sideVec.normalize();
      const w = lerp(rootW, tipW, Math.pow(t, 0.78));
      const off = sideVec.multiplyScalar(Math.cos(twist) * w).addScaledVector(radial, Math.sin(twist) * w * 0.35);
      pos.push(p.x - off.x, p.y - off.y, p.z - off.z);
      pos.push(p.x + off.x, p.y + off.y, p.z + off.z);
      if (s < segs) {
        const a = s * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, hairMat);
    m.castShadow = true;
    return m;
  }

  const hairRng = createRng(opts.seed || 719);
  const partX = 0.0;

  // 1) A few delicate wisps framing the temples/outer cheeks (leaving eyes & face clear)
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const tx = side * (0.068 + (i % 3) * 0.016 + (hairRng() - 0.5) * 0.008);
    const len = 0.24 + hairRng() * 0.22;
    const sy = 0.309 - hairRng() * 0.010;
    const sz = 0.044 + hairRng() * 0.025;
    const pts = [
      new THREE.Vector3(partX + side * 0.002, sy + 0.006, sz * 0.65),
      new THREE.Vector3(tx * 0.95, sy - 0.032, sz + 0.026),
      new THREE.Vector3(tx * 1.18 + (hairRng() - 0.5) * 0.010, sy - len * 0.35, sz + 0.032),
      new THREE.Vector3(tx * 1.24 + (hairRng() - 0.5) * 0.016, sy - len * 0.70, sz + 0.016),
      new THREE.Vector3(tx * 1.20 + (hairRng() - 0.5) * 0.022, sy - len, sz),
    ];
    head.add(makeHairRibbon(pts, 0.0028 + hairRng() * 0.0022, 0.0009));
  }

  // 2) 118 long wet stringy strands parted in middle, falling past shoulders on sides and back
  for (let i = 0; i < 118; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const isBack = i >= 72;
    const zPart = isBack
      ? (-0.015 - hairRng() * 0.088)
      : (0.072 - hairRng() * 0.110);
    const sy = 0.313 - Math.abs(zPart) * 0.18;
    const templeX = side * (0.088 + hairRng() * 0.022);
    const len = (isBack ? 0.54 : 0.44) + hairRng() * 0.28;
    const clumpJitter = Math.sin(i * 1.9) * 0.012;
    const fwdShoulder = isBack ? (-0.02 - hairRng() * 0.04) : (0.03 + hairRng() * 0.055);

    const pts = [
      new THREE.Vector3(partX + side * 0.003, sy + 0.006, zPart),
      new THREE.Vector3(templeX * 0.88, sy - 0.036, zPart * 0.92 + 0.012),
      new THREE.Vector3(templeX * 1.18 + clumpJitter, sy - len * 0.32, zPart * 0.95 + fwdShoulder * 0.45),
      new THREE.Vector3(templeX * 1.20 + clumpJitter * 1.2 + (hairRng() - 0.5) * 0.022, sy - len * 0.68, zPart * 0.85 + fwdShoulder * 0.9),
      new THREE.Vector3(templeX * 1.12 + (hairRng() - 0.5) * 0.036, sy - len, zPart * 0.78 + fwdShoulder),
    ];
    const rootW = 0.0040 + hairRng() * 0.0052;
    const tipW = 0.0012 + hairRng() * 0.0014;
    head.add(makeHairRibbon(pts, rootW, tipW));
  }

  // 3) 22 wet stringy strands hanging forward past shoulders and draping over the front of the dress
  for (let i = 0; i < 22; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const sy = 0.305 - hairRng() * 0.012;
    const zPart = 0.045 + hairRng() * 0.038;
    const templeX = side * (0.088 + hairRng() * 0.018);
    const chestX = side * (0.048 + hairRng() * 0.055);
    const len = 0.36 + hairRng() * 0.24;
    const pts = [
      new THREE.Vector3(partX + side * 0.003, sy + 0.005, zPart),
      new THREE.Vector3(templeX * 0.94, sy - 0.042, zPart + 0.024),
      new THREE.Vector3(templeX * 1.04, sy - len * 0.35, zPart + 0.058),
      new THREE.Vector3(chestX + (hairRng() - 0.5) * 0.014, sy - len * 0.68, zPart + 0.088),
      new THREE.Vector3(chestX * 0.92 + (hairRng() - 0.5) * 0.018, sy - len, zPart + 0.095),
    ];
    head.add(makeHairRibbon(pts, 0.0038 + hairRng() * 0.0042, 0.0012 + hairRng() * 0.0012));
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
    applyPoseToPart(legRParts.hip, pose.legR);
    applyPoseToPart(legRParts.knee, pose.shinR);

    for (const [arm, val] of [[armLParts, pose.spreadFingersL], [armRParts, pose.spreadFingersR]]) {
      if (val !== undefined) {
        const s = clamp01(val);
        for (const f of arm.fingers) {
          f.pivot.rotation.z = f.baseSpread * (0.35 + 1.15 * s);
          f.pivot.rotation.x = f.isThumb ? 0.25 * (1 - s) : 0.45 * (1 - s);
        }
      }
    }
  }

  return {
    root, pelvis, torso, head,
    armL: armLParts.shoulder, forearmL: armLParts.elbow, handL: armLParts.hand,
    armR: armRParts.shoulder, forearmR: armRParts.elbow, handR: armRParts.hand,
    legL: legLParts.hip, shinL: legLParts.knee,
    legR: legRParts.hip, shinR: legRParts.knee,
    setPose,
  };
}

// ---------- 3. makePlushDino() ----------
/** Knitted lime-green stegosaurus plush with 7 rounded orange spikes, dot eyes, stitched smile & stumpy legs. */
export function makePlushDino() {
  const root = new THREE.Group();
  root.name = 'plushDino';

  const dinoColorTex = cachedTex('dinoKnitColor_v1', () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(517);
      g.fillStyle = '#7ba64e';
      g.fillRect(0, 0, w, h);
      // Horizontal knit wales
      for (let y = 0; y < h; y += 6) {
        g.fillStyle = 'rgba(255,255,235,0.08)';
        g.fillRect(0, y, w, 2.5);
        g.fillStyle = 'rgba(35,55,22,0.08)';
        g.fillRect(0, y + 3, w, 2.5);
      }
      // Subtle scattered knit pilling flecks (like plush_big.jpg)
      g.fillStyle = 'rgba(232,240,210,0.48)';
      for (let i = 0; i < 48; i++) {
        g.beginPath();
        g.arc(rng() * w, rng() * h, 1.4 + rng() * 1.2, 0, Math.PI * 2);
        g.fill();
      }
    }, { srgb: true, repeat: [2, 2] })
  );

  const knitGreenMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: dinoColorTex,
    normalMap: getKnitNormalMap(34, [2.5, 2.5]),
    normalScale: new THREE.Vector2(0.70, 0.70),
    roughness: 0.88,
    metalness: 0.0,
  });
  const knitBodyMat = knitGreenMat.clone();
  knitBodyMat.vertexColors = true;
  const feltSoleMat = new THREE.MeshStandardMaterial({
    color: '#c4c6b8',
    roughness: 0.90,
  });
  const feltOrangeMat = new THREE.MeshStandardMaterial({
    color: '#c06834',
    normalMap: getKnitNormalMap(26, [1.5, 1.5]),
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.88,
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#141514', roughness: 0.24 });
  const specMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const stitchMat = new THREE.MeshStandardMaterial({ color: '#1d2219', roughness: 0.85 });

  // Long rounded body (~0.29 m long along Z) with baked belly-to-seat AO
  const bodyGeo = new THREE.SphereGeometry(0.106, 28, 20);
  bodyGeo.scale(0.84, 0.90, 1.38);
  bakeVertexAO(bodyGeo, (_x, y) => {
    return y < 0 ? lerp(0.60, 1.0, clamp01((y + 0.095) / 0.095)) : 1.0;
  });
  const body = new THREE.Mesh(bodyGeo, knitBodyMat);
  body.position.set(0, 0.132, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  // Short plush neck connecting body to head
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.055, 10, 16), knitGreenMat);
  neck.position.set(0, 0.175, 0.115);
  neck.rotation.x = 0.52;
  neck.castShadow = true;
  root.add(neck);

  // Small round head & rounded snout at the front end
  const head = new THREE.Group();
  head.position.set(0, 0.212, 0.152);
  root.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.058, 22, 18), knitGreenMat);
  cranium.scale.set(0.95, 0.94, 1.04);
  cranium.castShadow = true;
  head.add(cranium);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), knitGreenMat);
  snout.scale.set(0.92, 0.80, 1.10);
  snout.position.set(0, -0.015, 0.050);
  snout.castShadow = true;
  head.add(snout);

  // Small dot eyes, nostril dots & stitched smile curves on both sides (plush_big.jpg)
  for (const s of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 6), eyeMat);
    nostril.position.set(s * 0.013, -0.006, 0.086);
    head.add(nostril);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0088, 12, 10), eyeMat);
    eye.position.set(s * 0.048, 0.010, 0.034);
    head.add(eye);

    const spec = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 8, 6), specMat);
    spec.position.set(s * 0.051, 0.013, 0.040);
    head.add(spec);

    // Stitched smile arc under/beside the eye + snout smile
    const smilePts = [
      new THREE.Vector3(s * 0.048, 0.001, 0.025),
      new THREE.Vector3(s * 0.050, -0.006, 0.035),
      new THREE.Vector3(s * 0.046, -0.002, 0.046),
    ];
    head.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(smilePts), 10, 0.0022, 6, false), stitchMat));

    const mouthPts = [
      new THREE.Vector3(s * 0.028, -0.024, 0.048),
      new THREE.Vector3(s * 0.024, -0.028, 0.065),
      new THREE.Vector3(s * 0.014, -0.025, 0.080),
    ];
    head.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mouthPts), 10, 0.0020, 6, false), stitchMat));
  }

  // 4 short stumpy legs with felt foot pads
  for (const [lx, lz] of [[0.060, 0.072], [-0.060, 0.072], [0.062, -0.072], [-0.062, -0.072]]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.038, 8, 12), knitGreenMat);
    leg.position.set(lx, 0.045, lz);
    leg.castShadow = true;
    root.add(leg);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.030, 0.015, 14), feltSoleMat);
    pad.position.set(lx, 0.011, lz);
    root.add(pad);
  }

  // Plump rounded tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 16), knitGreenMat);
  tail.rotation.x = -Math.PI * 0.56;
  tail.position.set(0, 0.112, -0.175);
  tail.castShadow = true;
  root.add(tail);

  // Row of 7 rounded orange felt spikes along the back spine (thumb/dome shapes, NOT sharp cones)
  const spikeGeo = new THREE.CapsuleGeometry(0.022, 0.026, 8, 12);
  spikeGeo.scale(0.46, 1.15, 1.0);
  const spikeConfigs = [
    [0.242, 0.074, 0.34, 0.84],
    [0.248, 0.026, 0.18, 0.98],
    [0.246, -0.024, 0.04, 1.04],
    [0.236, -0.074, -0.12, 1.00],
    [0.218, -0.122, -0.28, 0.94],
    [0.194, -0.166, -0.44, 0.84],
    [0.165, -0.205, -0.60, 0.72],
  ];
  for (const [sy, sz, rx, sc] of spikeConfigs) {
    const sp = new THREE.Mesh(spikeGeo, feltOrangeMat);
    sp.position.set(0, sy, sz);
    sp.rotation.x = rx;
    sp.scale.setScalar(sc);
    sp.castShadow = true;
    root.add(sp);
  }

  return root;
}

// ---------- 4. makeAutumnTree(seed, opts) ----------
function drawMapleLeaf(g, cx, cy, size, rot, color) {
  g.save();
  g.translate(cx, cy);
  g.rotate(rot);
  g.scale(size, size);
  g.fillStyle = color;
  // Crisp 5-lobed sharp maple silhouette (flat colour, no soft gradients)
  g.beginPath();
  g.moveTo(0, -1.00);
  g.lineTo(0.22, -0.52);
  g.lineTo(0.68, -0.72);
  g.lineTo(0.54, -0.24);
  g.lineTo(0.98, -0.06);
  g.lineTo(0.56, 0.22);
  g.lineTo(0.72, 0.56);
  g.lineTo(0.22, 0.44);
  g.lineTo(0.06, 0.88);
  g.lineTo(-0.06, 0.88);
  g.lineTo(-0.22, 0.44);
  g.lineTo(-0.72, 0.56);
  g.lineTo(-0.56, 0.22);
  g.lineTo(-0.98, -0.06);
  g.lineTo(-0.54, -0.24);
  g.lineTo(-0.68, -0.72);
  g.lineTo(-0.22, -0.52);
  g.closePath();
  g.fill();
  g.restore();
}

function getLeafCardAtlasTiles() {
  return cachedTex('leafCardAtlas_v6', () => {
    // 2x2 canvas atlas (1024x1024) of maple-leaf clusters (~25% less saturated than S10):
    // dark red-brown insides #5e1f14, muted deep red, burnt orange, amber, and yellow-olive #a8a03a.
    const atlasCanvas = document.createElement('canvas');
    atlasCanvas.width = 1024;
    atlasCanvas.height = 1024;
    const g = atlasCanvas.getContext('2d');
    g.clearRect(0, 0, 1024, 1024);

    const tilePalettes = [
      ['#5e1f14', '#7a2c1e', '#903b27', '#a6502e', '#883a24'],
      ['#5e1f14', '#863822', '#ac582d', '#b86c36', '#9b502a'],
      ['#5e1f14', '#945228', '#b87836', '#c28d40', '#a66e32'],
      ['#5c5222', '#827c2e', '#a8a03a', '#b6ab46', '#968f34'],
    ];

    for (let t = 0; t < 4; t++) {
      const tx = (t % 2) * 512;
      const ty = Math.floor(t / 2) * 512;
      const rng = createRng(1001 + t * 137);
      const pal = tilePalettes[t];

      g.save();
      g.beginPath();
      g.rect(tx, ty, 512, 512);
      g.clip();

      // Dense overlapping cluster of ~68 maple leaves; deeper/darker tones inside, warmer/olive tones outside
      for (let i = 0; i < 68; i++) {
        const layer = i / 68;
        const ang = rng() * Math.PI * 2;
        const dist = (layer < 0.35 ? Math.pow(rng(), 0.85) * 105 : (55 + rng() * 135));
        const cx = tx + 256 + Math.cos(ang) * dist;
        const cy = ty + 256 + Math.sin(ang) * dist;
        const size = 40 + rng() * 44;
        const colIdx = layer < 0.28
          ? Math.floor(rng() * 2) // dark inner cluster shadow leaves
          : Math.floor(rng() * pal.length);
        drawMapleLeaf(g, cx, cy, size, rng() * Math.PI * 2, pal[colIdx]);
      }
      g.restore();
    }

    const tiles = [];
    for (let t = 0; t < 4; t++) {
      const sx = (t % 2) * 512;
      const sy = Math.floor(t / 2) * 512;
      const tex = canvasTex(512, 512, (tg) => {
        tg.drawImage(atlasCanvas, sx, sy, 512, 512, 0, 0, 512, 512);
      }, { srgb: true });
      tiles.push(tex);
    }
    return tiles;
  });
}

/**
 * Autumn tree rebuilt per Style C-3D shading spec:
 * - Faceted 8-segment tapered trunk (#2a2018) with baked base/crown AO and 2-3 main branches.
 * - 5-7 overlapping clumps of 58-83 ~0.6 m maple-cluster cards (alphaTest 0.5, DoubleSide).
 * - Mixes ~20% yellow & olive (#a8a03a) cards with desaturated red/burnt-orange/amber cards
 *   and dark red-brown (#5e1f14) inner/lower cards for soft light falloff.
 */
export function makeAutumnTree(seed = 1, opts = {}) {
  const rng = createRng(seed * 97 + 13);
  const root = new THREE.Group();
  root.name = 'autumnTree';

  const barkMat = new THREE.MeshStandardMaterial({
    map: getWoodTexture(opts.barkColor || '#261d16'),
    roughness: 0.92,
    vertexColors: true,
  });

  const height = opts.height ?? (7.2 + rng() * 2.2);
  const trunkR = opts.trunkR ?? (0.16 + rng() * 0.05);
  const trunkFrac = opts.trunkFrac ?? 0.62;
  const trunkH = height * trunkFrac;
  const leanX = opts.leanX ?? 0;

  const trunkGeo = new THREE.CylinderGeometry(trunkR * 0.44, trunkR, trunkH, 8, 8);
  const tPos = trunkGeo.attributes.position;
  const tCols = new Float32Array(tPos.count * 3);
  for (let i = 0; i < tPos.count; i++) {
    let vx = tPos.getX(i);
    const vy = tPos.getY(i);
    let vz = tPos.getZ(i);
    const f = clamp01((vy + trunkH * 0.5) / trunkH); // 0 at ground base, 1 at upper trunk
    if (f < 0.14) {
      const flare = 1.0 + 0.34 * Math.pow(1.0 - f / 0.14, 1.6);
      vx *= flare;
      vz *= flare;
    }
    tPos.setXYZ(i, vx, vy, vz);
    const baseAo = lerp(0.46, 1.0, smooth(clamp01(f / 0.24)));
    const crownAo = lerp(1.0, 0.58, smooth(clamp01((f - 0.58) / 0.42)));
    const k = baseAo * crownAo;
    tCols[i * 3] = k;
    tCols[i * 3 + 1] = k;
    tCols[i * 3 + 2] = k;
  }
  trunkGeo.setAttribute('color', new THREE.BufferAttribute(tCols, 3));
  trunkGeo.computeVertexNormals();

  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.position.set(leanX * 0.24, trunkH * 0.5, 0);
  trunk.rotation.z = -leanX * 0.06;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  root.add(trunk);

  // 2-3 main branches reaching into the canopy
  const branchCount = 2 + (seed % 2);
  for (let b = 0; b < branchCount; b++) {
    const bAng = (b / branchCount) * Math.PI * 2 + rng() * 0.7;
    const bStartY = height * (Math.max(0.24, trunkFrac - 0.18) + (b % 2) * 0.06);
    const bStart = new THREE.Vector3(leanX * 0.22, bStartY, 0);
    const bEnd = new THREE.Vector3(
      Math.cos(bAng) * (0.95 + rng() * 0.45) + leanX * 0.45,
      height * (Math.min(0.82, trunkFrac + 0.12) + rng() * 0.10),
      Math.sin(bAng) * (0.95 + rng() * 0.45)
    );
    const dir = new THREE.Vector3().subVectors(bEnd, bStart);
    const bLen = dir.length();
    const bGeo = new THREE.CylinderGeometry(0.036, 0.084, bLen, 8, 4);
    bakeVertexAO(bGeo, (_x, y) => {
      const f = clamp01((y + bLen * 0.5) / bLen);
      return lerp(0.56, 0.76, f);
    });
    const branch = new THREE.Mesh(bGeo, barkMat);
    branch.position.copy(bStart).addScaledVector(dir, 0.5);
    branch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    branch.castShadow = true;
    branch.receiveShadow = true;
    root.add(branch);
  }

  // Crown: 5-7 overlapping clumps, each 58-83 leaf cards (~0.62 m)
  const tiles = getLeafCardAtlasTiles();
  const toneTileIdx = {
    red: [0, 1],
    orange: [1, 2],
    amber: [2, 1],
    gold: [2, 0],
  };
  const tones = ['red', 'orange', 'amber', 'gold'];
  const toneKey = opts.tone || tones[Math.floor(rng() * tones.length)];
  const [idxA, idxB] = toneTileIdx[toneKey] || [1, 2];

  function applyLeafShading(mat) {
    if (!mat || mat.userData._leafShadingApplied) return mat;
    mat.userData._leafShadingApplied = true;
    const prevCompile = mat.onBeforeCompile;
    const prevKey = mat.customProgramCacheKey;
    mat.customProgramCacheKey = function () {
      const base = prevKey ? prevKey.call(this) : '';
      return base + '|leafTranslucency_v2';
    };
    mat.onBeforeCompile = function (shader, renderer) {
      if (prevCompile) prevCompile.call(this, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        // Gentle neutral-warm subsurface bounce so outer leaves stay soft without flattening into paper cut-outs.
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.11, 0.09, 0.07);`
      );
    };
    return mat;
  }

  const cardGeo = new THREE.PlaneGeometry(0.62, 0.62);
  const cardMat0 = applyLeafShading(new THREE.MeshStandardMaterial({
    map: tiles[idxA],
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.88,
  }));
  const cardMat1 = applyLeafShading(new THREE.MeshStandardMaterial({
    map: tiles[idxB],
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.88,
  }));
  const cardMatOlive = applyLeafShading(new THREE.MeshStandardMaterial({
    map: tiles[3],
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.88,
  }));

  // Dark red-brown (#5e1f14) inner/lower shadow tint, soft desaturated outer leaf tints
  const darkInner = new THREE.Color('#5e1f14').multiplyScalar(1.35);
  const toneMultipliers = {
    red: {
      inner: darkInner.clone(),
      outer: new THREE.Color().setRGB(0.94, 0.72, 0.68, THREE.LinearSRGBColorSpace),
    },
    orange: {
      inner: darkInner.clone(),
      outer: new THREE.Color().setRGB(0.98, 0.84, 0.74, THREE.LinearSRGBColorSpace),
    },
    amber: {
      inner: darkInner.clone(),
      outer: new THREE.Color().setRGB(0.98, 0.90, 0.78, THREE.LinearSRGBColorSpace),
    },
    gold: {
      inner: darkInner.clone(),
      outer: new THREE.Color().setRGB(0.98, 0.94, 0.82, THREE.LinearSRGBColorSpace),
    },
  };
  const olivePair = {
    inner: new THREE.Color('#5e1f14').multiplyScalar(1.30),
    outer: new THREE.Color().setRGB(0.94, 0.94, 0.84, THREE.LinearSRGBColorSpace),
  };
  const tonePair = toneMultipliers[toneKey] || toneMultipliers.orange;

  const clumpCount = 5 + Math.floor(rng() * 3); // 5..7 overlapping clumps
  const cards0 = [];
  const cards1 = [];
  const cardsOlive = [];
  const dummy = new THREE.Object3D();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const outDir = new THREE.Vector3();
  const sunApprox = new THREE.Vector3(0.45, 0.45, -0.75).normalize();

  const lowerCrownFrac = Math.max(0.44, trunkFrac - 0.04);
  for (let c = 0; c < clumpCount; c++) {
    const isTop = c === 0 || (clumpCount >= 6 && c === 1);
    const ringCount = clumpCount - (clumpCount >= 6 ? 2 : 1);
    const ringIdx = isTop ? 0 : c - (clumpCount >= 6 ? 2 : 1);
    const ang = (ringIdx / Math.max(1, ringCount)) * Math.PI * 2 + rng() * 0.45;
    const rad = isTop ? 0.30 + rng() * 0.40 : 1.05 + rng() * 0.65;
    const cx = Math.cos(ang) * rad + leanX * 0.50;
    const cz = Math.sin(ang) * rad;
    const cy = height * (isTop ? 0.84 : lowerCrownFrac) + (rng() - 0.3) * 0.85;
    const clumpRad = isTop ? (1.42 + rng() * 0.32) : (1.30 + rng() * 0.38);

    const cardsInClump = 58 + Math.floor(rng() * 26); // 58..83 cards (within 40-90)
    for (let li = 0; li < cardsInClump; li++) {
      const phi = Math.acos(1 - 2 * rng());
      const theta = rng() * Math.PI * 2;
      const rNorm = 0.24 + 0.76 * Math.pow(rng(), 0.45);
      const r = clumpRad * rNorm;
      const dx = Math.sin(phi) * Math.cos(theta) * r;
      const dy = Math.cos(phi) * r * 0.88;
      const dz = Math.sin(phi) * Math.sin(theta) * r;

      const px = cx + dx;
      const py = cy + dy;
      const pz = cz + dz;
      dummy.position.set(px, py, pz);

      // Orient outward from clump center with mild natural scatter
      outDir.set(dx + (rng() - 0.5) * 0.45, dy + (rng() - 0.5) * 0.45, dz + (rng() - 0.5) * 0.45);
      if (outDir.lengthSq() < 1e-5) outDir.set(0, 1, 0);
      outDir.normalize();
      dummy.quaternion.setFromUnitVectors(zAxis, outDir);
      dummy.rotateZ(rng() * Math.PI * 2);

      const sc = 0.90 + rng() * 0.38;
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();

      // Shade cards by position: outer & upper warmer/softer, inner & lower dark red-brown (#5e1f14)
      const crownHeightNorm = clamp01((py - height * (lowerCrownFrac - 0.16)) / (height * 0.58));
      const treeRadialNorm = clamp01(Math.hypot(px - leanX * 0.45, pz) / 2.4);
      const sunFace = clamp01(outDir.dot(sunApprox) * 0.5 + 0.5);
      const outerWarm = clamp01(0.40 * rNorm + 0.22 * treeRadialNorm + 0.24 * crownHeightNorm + 0.14 * sunFace);

      // ~20% yellow & olive (#a8a03a) cards (slightly higher for gold trees, ~18-25% overall)
      const isOlive = rng() < (toneKey === 'gold' ? 0.30 : 0.19);
      const pair = isOlive ? olivePair : tonePair;
      const tint = new THREE.Color().copy(pair.inner).lerp(pair.outer, Math.pow(outerWarm, 0.90));
      const jitter = 0.92 + rng() * 0.16;
      tint.multiplyScalar(jitter);

      const list = isOlive ? cardsOlive : ((li % 2 === 0) ? cards0 : cards1);
      list.push({ mat: dummy.matrix.clone(), color: tint });
    }
  }

  for (const [cards, mat] of [[cards0, cardMat0], [cards1, cardMat1], [cardsOlive, cardMatOlive]]) {
    if (cards.length === 0) continue;
    const inst = new THREE.InstancedMesh(cardGeo, mat, cards.length);
    for (let i = 0; i < cards.length; i++) {
      inst.setMatrixAt(i, cards[i].mat);
      inst.setColorAt(i, cards[i].color);
    }
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    root.add(inst);
  }

  return root;
}

// ---------- 5. makeRailFence(len) ----------
export function makeRailFence(len = 12) {
  const root = new THREE.Group();
  root.name = 'railFence';
  const rng = createRng(Math.round(len * 100) + 55);
  const mat = new THREE.MeshStandardMaterial({
    map: getWoodTexture('#3a2c22'),
    roughness: 0.90,
  });

  const step = 2.4;
  const count = Math.max(2, Math.round(len / step) + 1);
  const actualStep = len / (count - 1);

  for (let i = 0; i < count; i++) {
    const x = -len * 0.5 + i * actualStep;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.02, 0.11), mat);
    post.position.set(x, 0.51, 0);
    post.rotation.z = (rng() - 0.5) * 0.03;
    post.castShadow = true;
    post.receiveShadow = true;
    root.add(post);
  }

  for (const ry of [0.42, 0.78]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.15, 0.085, 0.055), mat);
    rail.position.set(0, ry, 0.045);
    rail.castShadow = true;
    rail.receiveShadow = true;
    root.add(rail);
  }

  return root;
}

// ---------- 6. makeHouse(seed) ----------
/** Clapboard suburban house with dark navy shutters, porch with railings, red-brown door, and warm lit windows. */
export function makeHouse(seed = 1) {
  const rng = createRng(seed * 211 + 7);
  const root = new THREE.Group();
  root.name = 'house';

  const palettes = ['#dcdbd4', '#cfd5d8', '#e2dfd6', '#c5ccd0'];
  const wallHex = palettes[Math.floor(rng() * palettes.length)];
  const wallMat = new THREE.MeshStandardMaterial({
    map: getClapboardColorMap(wallHex),
    normalMap: getClapboardNormalMap(),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.84,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#ecebe4', roughness: 0.72 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: '#1e2736', roughness: 0.76 });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#5c251a', roughness: 0.68 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#33363b', roughness: 0.88 });
  const litWinMat = new THREE.MeshStandardMaterial({
    color: '#ffe29a',
    emissive: '#ffb35a',
    emissiveIntensity: 1.95,
    roughness: 0.2,
  });
  const dimWinMat = new THREE.MeshStandardMaterial({ color: '#2b3238', roughness: 0.35 });

  const w = 6.2 + rng() * 1.4;
  const d = 5.4 + rng() * 1.0;
  const h = 4.7 + rng() * 0.8;

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  // Gable pitched roof
  const roofH = 2.0 + rng() * 0.4;
  const roofGeo = new THREE.BufferGeometry();
  const hw = w * 0.54;
  const hd = d * 0.54;
  const verts = new Float32Array([
    -hw, h, hd,  0, h + roofH, hd,  0, h + roofH, -hd,
    -hw, h, hd,  0, h + roofH, -hd, -hw, h, -hd,
    0, h + roofH, hd,  hw, h, hd,  hw, h, -hd,
    0, h + roofH, hd,  hw, h, -hd, 0, h + roofH, -hd,
    -hw, h, hd,  hw, h, hd,  0, h + roofH, hd,
    hw, h, -hd, -hw, h, -hd, 0, h + roofH, -hd,
  ]);
  roofGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  roofGeo.computeVertexNormals();
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.castShadow = true;
  root.add(roof);

  // Covered front porch (+Z front face) with railings & posts
  const porchW = w * 0.78;
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(porchW, 0.26, 1.55), trimMat);
  porchDeck.position.set(0, 0.13, d * 0.5 + 0.74);
  porchDeck.receiveShadow = true;
  root.add(porchDeck);

  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.22, 0.18, 1.70), roofMat);
  porchRoof.position.set(0, 2.48, d * 0.5 + 0.80);
  porchRoof.rotation.x = 0.12;
  porchRoof.castShadow = true;
  root.add(porchRoof);

  for (const px of [-porchW * 0.45, -porchW * 0.16, porchW * 0.16, porchW * 0.45]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 0.14), trimMat);
    col.position.set(px, 1.26, d * 0.5 + 1.40);
    col.castShadow = true;
    root.add(col);
  }

  // Porch railings on left and right of central steps
  for (const sx of [-1, 1]) {
    const railSpan = porchW * 0.29;
    const railX = sx * (porchW * 0.305);
    for (const ry of [0.36, 0.88]) {
      const rBar = new THREE.Mesh(new THREE.BoxGeometry(railSpan, 0.06, 0.06), trimMat);
      rBar.position.set(railX, ry, d * 0.5 + 1.40);
      root.add(rBar);
    }
    for (let bi = -2; bi <= 2; bi++) {
      const bal = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.50, 0.04), trimMat);
      bal.position.set(railX + bi * (railSpan * 0.20), 0.62, d * 0.5 + 1.40);
      root.add(bal);
    }
  }

  // Red-brown front door + warm porch sconce
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.15, 0.08), trimMat);
  doorFrame.position.set(0, 1.28, d * 0.5 + 0.02);
  root.add(doorFrame);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.02, 0.06), doorMat);
  doorLeaf.position.set(0, 1.24, d * 0.5 + 0.04);
  root.add(doorLeaf);
  const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.20, 0.10), litWinMat);
  sconce.position.set(0.68, 1.82, d * 0.5 + 0.06);
  root.add(sconce);

  // Warm lit windows with dark navy shutters
  function addWindow(wx, wy, wz, rotY, lit = true) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.26, 0.08), trimMat);
    wg.add(frame);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.06), lit ? litWinMat : dimWinMat);
    pane.position.z = 0.045;
    wg.add(pane);
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.06, 0.03), trimMat);
    barV.position.z = 0.052;
    const barH = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.03), trimMat);
    barH.position.z = 0.052;
    wg.add(barV, barH);
    for (const sx of [-1, 1]) {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.24, 0.05), shutterMat);
      shutter.position.set(sx * 0.66, 0, 0.02);
      wg.add(shutter);
    }
    root.add(wg);
  }

  addWindow(-w * 0.28, 1.5, d * 0.5 + 0.02, 0, true);
  addWindow(w * 0.28, 1.5, d * 0.5 + 0.02, 0, true);
  addWindow(-w * 0.24, 3.45, d * 0.5 + 0.02, 0, rng() > 0.35);
  addWindow(w * 0.24, 3.45, d * 0.5 + 0.02, 0, true);
  for (const s of [-1, 1]) {
    addWindow(s * (w * 0.5 + 0.02), 1.5, d * 0.18, s * Math.PI / 2, true);
    addWindow(s * (w * 0.5 + 0.02), 1.5, -d * 0.20, s * Math.PI / 2, rng() > 0.3);
    addWindow(s * (w * 0.5 + 0.02), 3.45, 0, s * Math.PI / 2, rng() > 0.4);
  }

  return root;
}

// ---------- 7. makeRoad(len, width) ----------
/** Asphalt road with tar stains, worn streaks, double yellow centre lines, white edge lines, gravel shoulders, and scattered red leaves. */
export function makeRoad(len = 110, width = 7.2) {
  const root = new THREE.Group();
  root.name = 'road';

  const roadTex = cachedTex('asphaltTex_v4', () =>
    canvasTex(512, 512, (g, w, h) => {
      const rng = createRng(808);
      // Mid warm grey asphalt base (#645f58 -> ~#5a5650 in frame)
      g.fillStyle = '#645f58';
      g.fillRect(0, 0, w, h);

      // Soft darker asphalt patches / mottling
      for (let i = 0; i < 22; i++) {
        const px = rng() * w;
        const py = rng() * h;
        const rx = 28 + rng() * 68;
        const ry = 36 + rng() * 90;
        g.save();
        g.translate(px, py);
        g.scale(1, ry / rx);
        const gr = g.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
        gr.addColorStop(0, 'rgba(54, 50, 46, 0.24)');
        gr.addColorStop(0.65, 'rgba(58, 54, 50, 0.12)');
        gr.addColorStop(1, 'rgba(58, 54, 50, 0)');
        g.fillStyle = gr;
        g.beginPath();
        g.arc(0, 0, rx, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }

      // Lighter warm-grey worn tire streaks in the lanes
      const track = (cx) => {
        const gr = g.createLinearGradient(cx - 58, 0, cx + 58, 0);
        gr.addColorStop(0, 'rgba(0,0,0,0)');
        gr.addColorStop(0.5, 'rgba(154,148,138,0.28)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(cx - 58, 0, 116, h);
      };
      track(w * 0.29);
      track(w * 0.71);

      // Warm neutral aggregate speckle
      for (let i = 0; i < 3600; i++) {
        const v = 78 + Math.floor(rng() * 44);
        g.fillStyle = `rgb(${v + 3},${v},${v - 4})`;
        g.fillRect(rng() * w, rng() * h, 2, 2);
      }

      // Crisp off-white edge lines (slightly muted)
      g.fillStyle = '#d4d2c8';
      g.fillRect(14, 0, 9, h);
      g.fillRect(w - 23, 0, 9, h);

      // Muted double yellow centre lines
      g.fillStyle = '#c99c2a';
      g.fillRect(w * 0.5 - 12, 0, 7, h);
      g.fillRect(w * 0.5 + 5, 0, 7, h);

      // Scattered fallen red & orange leaves baked subtly near road shoulders
      const leafCols = ['#b0301c', '#c9651f', '#9c3a1c', '#d9a033'];
      for (let i = 0; i < 48; i++) {
        const onLeft = i % 2 === 0;
        const lx = onLeft ? (18 + rng() * 115) : (w - 18 - rng() * 115);
        const ly = rng() * h;
        g.save();
        g.translate(lx, ly);
        g.rotate(rng() * Math.PI);
        g.fillStyle = leafCols[i % leafCols.length];
        g.fillRect(-3.5, -2, 7, 4);
        g.restore();
      }
    }, { srgb: true, repeat: [1, Math.max(1, Math.round(len / 8))] })
  );

  const asphalt = new THREE.Mesh(
    new THREE.PlaneGeometry(width, len),
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.84 })
  );
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.position.y = 0.01;
  asphalt.receiveShadow = true;
  root.add(asphalt);

  const gravelTex = cachedTex('gravelTex_v2', () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(912);
      g.fillStyle = '#8b8378';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2400; i++) {
        const v = 96 + Math.floor(rng() * 72);
        g.fillStyle = `rgb(${v},${v - 5},${v - 11})`;
        g.fillRect(rng() * w, rng() * h, 2 + rng() * 2, 2 + rng() * 2);
      }
      const leafCols = ['#b0301c', '#c9651f', '#9c3a1c'];
      for (let i = 0; i < 36; i++) {
        g.fillStyle = leafCols[i % leafCols.length];
        g.fillRect(rng() * w, rng() * h, 5, 3);
      }
    }, { srgb: true, repeat: [1, Math.max(2, Math.round(len / 4))] })
  );
  const gravelMat = new THREE.MeshStandardMaterial({ map: gravelTex, roughness: 0.94 });
  const shW = 1.05;
  for (const s of [-1, 1]) {
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(shW, len), gravelMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(s * (width * 0.5 + shW * 0.5), 0.006, 0);
    sh.receiveShadow = true;
    root.add(sh);
  }

  return root;
}

// ---------- 8. makeGrassField() ----------
/** Soft autumn green lawn canvas texture with subtle organic variation. */
export function getGrassGroundTex(repeat = [14, 24], baseHex = '#5f7a3a') {
  return cachedTex(`grassGround_v5_${baseHex}_${repeat.join('x')}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(601);
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 240; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(116,142,68,0.08)' : 'rgba(42,58,26,0.09)';
        g.beginPath();
        g.arc(rng() * w, rng() * h, 10 + rng() * 24, 0, Math.PI * 2);
        g.fill();
      }
    }, { srgb: true, repeat })
  );
}

function getGrassTuftTexture() {
  return cachedTex('grassTuftTex_v2', () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(629);
      g.clearRect(0, 0, w, h);
      const bladeCols = ['#4d6630', '#5f7a3a', '#6e8842', '#7d9048', '#425828'];
      // Draw 18 overlapping tapered grass blades fanning upward from bottom root cluster
      for (let i = 0; i < 18; i++) {
        const bx = w * (0.24 + (i / 17) * 0.52) + (rng() - 0.5) * 14;
        const by = h - 4;
        const bh = h * (0.48 + rng() * 0.44);
        const lean = (bx / w - 0.5) * 110 + (rng() - 0.5) * 44;
        const bw = 6 + rng() * 6;
        g.fillStyle = bladeCols[i % bladeCols.length];
        g.beginPath();
        g.moveTo(bx - bw, by);
        g.quadraticCurveTo(bx + lean * 0.4, by - bh * 0.55, bx + lean, by - bh);
        g.quadraticCurveTo(bx + lean * 0.4 + bw * 0.55, by - bh * 0.52, bx + bw, by);
        g.closePath();
        g.fill();
      }
      // Dark root shadow at bottom edge
      const rootAo = g.createLinearGradient(0, h * 0.72, 0, h);
      rootAo.addColorStop(0, 'rgba(20,24,14,0)');
      rootAo.addColorStop(1, 'rgba(20,24,14,0.45)');
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = rootAo;
      g.fillRect(0, h * 0.72, w, h * 0.28);
      g.globalCompositeOperation = 'source-over';
    }, { srgb: true })
  );
}

function makeCrossedGrassTuftGeo(width = 0.44, height = 0.34) {
  const planes = [0, Math.PI / 3];
  const pos = [];
  const norm = [];
  const uv = [];
  const cols = [];
  const idx = [];
  let vOff = 0;
  for (const ang of planes) {
    const p = new THREE.PlaneGeometry(width, height, 1, 2);
    p.translate(0, height * 0.5, 0);
    p.rotateY(ang);
    const pPos = p.attributes.position;
    const pNorm = p.attributes.normal;
    const pUv = p.attributes.uv;
    for (let i = 0; i < pPos.count; i++) {
      const y = pPos.getY(i);
      const ao = lerp(0.55, 1.0, clamp01(y / height));
      pos.push(pPos.getX(i), y, pPos.getZ(i));
      norm.push(pNorm.getX(i), pNorm.getY(i), pNorm.getZ(i));
      uv.push(pUv.getX(i), pUv.getY(i));
      cols.push(ao, ao, ao);
    }
    const pIdx = p.getIndex();
    for (let i = 0; i < pIdx.count; i++) {
      idx.push(pIdx.getX(i) + vOff);
    }
    vOff += pPos.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.setIndex(idx);
  return geo;
}

/** Ground meadow plane + instanced alpha grass-tuft cards along fences and verges. */
export function makeGrassField(opts = {}) {
  const width = opts.width || 90;
  const length = opts.length || 120;
  const count = opts.count || 2200;
  const groundColor = opts.groundColor || '#5f7a3a';
  const tuftLightness = opts.tuftLightness ?? 0.64;
  const tuftSat = opts.tuftSat ?? 0.32;
  const root = new THREE.Group();
  root.name = 'grassField';

  const groundTex = getGrassGroundTex(
    [Math.max(4, Math.round(width / 6.5)), Math.max(4, Math.round(length / 5))],
    groundColor
  );
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.94 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  const tuftGeo = makeCrossedGrassTuftGeo(0.44, 0.34);
  const tuftMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getGrassTuftTexture(),
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.88,
    vertexColors: true,
  });

  const fenceXs = opts.fenceXs || [];
  const fenceZs = opts.fenceZs || [];
  const excludeZBand = opts.excludeZBand || null; // [zMin, zMax] in local coords
  const roadHalfW = opts.roadHalfWidth ?? 3.85;
  const vergeCount = opts.includeCenter ? 0 : Math.round(count * 0.55);
  const fenceCount = (fenceXs.length + fenceZs.length) > 0 ? Math.round(count * 0.45) : 0;
  const totalInst = count + vergeCount + fenceCount;

  const inst = new THREE.InstancedMesh(tuftGeo, tuftMat, totalInst);
  inst.receiveShadow = true;
  inst.userData.skipAO = true;

  const rng = createRng(opts.seed || 777);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  const inExcludedZ = (z) => excludeZBand && z >= excludeZBand[0] && z <= excludeZBand[1];
  const pushTuft = (x, z, scaleMin, scaleMax, isDryVerge) => {
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    const s = scaleMin + rng() * (scaleMax - scaleMin);
    dummy.scale.set(s, s * (0.85 + rng() * 0.35), s);
    dummy.updateMatrix();
    inst.setMatrixAt(placed, dummy.matrix);
    if (isDryVerge) {
      col.setHSL(0.21 + (rng() - 0.5) * 0.04, tuftSat - 0.02 + rng() * 0.10, tuftLightness - 0.04 + rng() * 0.14);
    } else {
      col.setHSL(0.24 + (rng() - 0.5) * 0.04, tuftSat + rng() * 0.10, tuftLightness + rng() * 0.14);
    }
    inst.setColorAt(placed, col);
    placed++;
  };

  let placed = 0;

  // 1) Dense band of grass-tuft cards along road verges (parallel to Z)
  for (let vi = 0; vi < vergeCount; vi++) {
    const side = vi % 2 === 0 ? -1 : 1;
    const x = side * (roadHalfW + 0.08 + rng() * 0.95);
    const z = (rng() - 0.5) * length * 0.96;
    if (inExcludedZ(z)) continue;
    pushTuft(x, z, 0.95, 1.45, true);
  }

  // 2) Dense tufts along fence lines (fenceXs / fenceZs)
  if (fenceCount > 0) {
    const lines = fenceXs.length + fenceZs.length;
    for (let fi = 0; fi < fenceCount; fi++) {
      const li = fi % lines;
      if (li < fenceXs.length) {
        const fx = fenceXs[li] + (rng() - 0.5) * 0.85;
        const fz = (rng() - 0.5) * length * 0.92;
        if (!inExcludedZ(fz)) pushTuft(fx, fz, 0.90, 1.40, true);
      } else {
        const fz = fenceZs[li - fenceXs.length] + (rng() - 0.5) * 0.75;
        const fx = (rng() - 0.5) * width * 0.62;
        if (!inExcludedZ(fz)) pushTuft(fx, fz, 0.88, 1.35, true);
      }
    }
  }

  // 3) Sparse lawn tufts outside road/shoulder
  let attempts = 0;
  while (placed < totalInst && attempts < count * 3) {
    attempts++;
    const x = (rng() - 0.5) * width * 0.88;
    if (!opts.includeCenter && Math.abs(x) < roadHalfW + 0.25) continue;
    const z = (rng() - 0.5) * length * 0.94;
    if (inExcludedZ(z)) continue;
    pushTuft(x, z, 0.70, 1.15, false);
  }

  inst.count = placed;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  root.add(inst);

  return root;
}

/** Rural mailbox on a wooden post at the road edge. */
export function makeMailbox(seed = 1) {
  const root = new THREE.Group();
  root.name = 'mailbox';
  const woodMat = new THREE.MeshStandardMaterial({ map: getWoodTexture('#3a2a1e'), roughness: 0.9 });
  const boxMat = new THREE.MeshStandardMaterial({
    color: seed % 2 === 0 ? '#5b281c' : '#3e4246',
    roughness: 0.58,
    metalness: 0.25,
  });
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.08, 0.11), woodMat);
  post.position.y = 0.54;
  post.castShadow = true;
  root.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.10), woodMat);
  arm.position.set(-0.10, 1.04, 0);
  root.add(arm);

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.20), boxMat);
  base.position.set(-0.12, 1.16, 0);
  base.castShadow = true;
  root.add(base);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.42, 12, 1, false, 0, Math.PI), boxMat);
  top.rotation.z = Math.PI / 2;
  top.rotation.x = Math.PI / 2;
  top.position.set(-0.12, 1.24, 0);
  top.castShadow = true;
  root.add(top);

  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.02), new THREE.MeshStandardMaterial({ color: '#c43424', roughness: 0.5 }));
  flag.position.set(-0.08, 1.26, 0.11);
  root.add(flag);

  return root;
}

/** White "SPEED LIMIT 40" roadside sign on a dark metal post. */
export function makeSpeedLimitSign() {
  const root = new THREE.Group();
  root.name = 'speedLimitSign';

  const post = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 2.35, 0.08),
    new THREE.MeshStandardMaterial({ color: '#45484c', roughness: 0.65, metalness: 0.4 })
  );
  post.position.y = 1.175;
  post.castShadow = true;
  root.add(post);

  const signTex = cachedTex('speedLimit40Tex', () =>
    canvasTex(256, 320, (g, w, h) => {
      g.fillStyle = '#e8e5dc';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#18191b';
      g.lineWidth = 10;
      g.strokeRect(12, 12, w - 24, h - 24);
      g.fillStyle = '#18191b';
      g.textAlign = 'center';
      g.font = 'bold 42px sans-serif';
      g.fillText('SPEED', w * 0.5, 68);
      g.fillText('LIMIT', w * 0.5, 114);
      g.font = 'bold 132px sans-serif';
      g.fillText('40', w * 0.5, 254);
    }, { srgb: true })
  );

  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 1.08, 0.03),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.42 })
  );
  plate.position.set(0, 2.02, 0.045);
  plate.castShadow = true;
  root.add(plate);

  return root;
}

// ---------- 9. makePole() ----------
/** Wooden telephone pole with crossarm, braces, and insulators. */
export function makePole() {
  const root = new THREE.Group();
  root.name = 'pole';

  const woodMat = new THREE.MeshStandardMaterial({
    map: getWoodTexture('#3a2f27'),
    roughness: 0.90,
  });
  const insMat = new THREE.MeshStandardMaterial({ color: '#455558', roughness: 0.35 });

  const h = 8.4;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.145, h, 10), woodMat);
  post.position.y = h * 0.5;
  post.castShadow = true;
  root.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.11, 0.11), woodMat);
  arm.position.set(0, h - 0.48, 0);
  arm.castShadow = true;
  root.add(arm);

  for (const sx of [-1, 1]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.04), woodMat);
    brace.position.set(sx * 0.32, h - 0.72, 0.06);
    brace.rotation.z = sx * 0.68;
    root.add(brace);
  }

  for (const ix of [-0.82, 0, 0.82]) {
    const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.085, 10), insMat);
    ins.position.set(ix, h - 0.39, 0);
    root.add(ins);
  }

  return root;
}

/** Hangs sagging dark utility wires between pole positions. */
export function makePowerWires(polePositions, poleH = 8.4) {
  const g = new THREE.Group();
  const wireMat = new THREE.MeshBasicMaterial({ color: '#1b1c1f' });
  const offsets = [-0.82, 0, 0.82];
  for (let i = 0; i < polePositions.length - 1; i++) {
    const a = polePositions[i];
    const b = polePositions[i + 1];
    for (const ox of offsets) {
      const p0 = new THREE.Vector3(a[0] + ox, poleH - 0.36, a[2]);
      const p2 = new THREE.Vector3(b[0] + ox, poleH - 0.36, b[2]);
      const mid = new THREE.Vector3().addVectors(p0, p2).multiplyScalar(0.5);
      mid.y -= 0.62;
      const curve = new THREE.CatmullRomCurve3([p0, mid, p2]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.023, 5, false), wireMat));
    }
  }
  return g;
}

// ---------- 10. makeSky() ----------
/**
 * Style C-3D dusk sky: rose-brown (#9a6e64) to apricot (#c98f6e) gradient with bright
 * peach-orange glow (#f0b48a) at the horizon vanishing point, plus a flat cloud plane
 * in perspective carrying thin broken dark slate-blue streaks (#3e4a60 / #5c6a80, ~40% coverage).
 */
export function makeSky() {
  const skyGroup = new THREE.Group();
  skyGroup.name = 'skyGroup';

  const skyTex = cachedTex('skyDome_v6', () =>
    canvasTex(2048, 1024, (g, w, h) => {
      // Warm rose-apricot sky above the trees (0.34..0.50 on equirectangular dome)
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0.00, '#8c5448');
      grad.addColorStop(0.28, '#b46b54');
      grad.addColorStop(0.39, '#cf8462');
      grad.addColorStop(0.46, '#de976c');
      grad.addColorStop(0.495, '#e4a476');
      grad.addColorStop(0.515, '#7a7478');
      grad.addColorStop(0.60, '#5f6a78');
      grad.addColorStop(1.00, '#4f5864');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);

      // Warm peach-orange horizon glow (#f0b48a to #e09a6a) localized at road vanishing point (-Z is u=0.75)
      const outerGlow = g.createRadialGradient(w * 0.75, h * 0.495, 10, w * 0.75, h * 0.495, w * 0.24);
      outerGlow.addColorStop(0.0, 'rgba(244, 182, 134, 0.96)');
      outerGlow.addColorStop(0.38, 'rgba(232, 158, 108, 0.68)');
      outerGlow.addColorStop(0.75, 'rgba(208, 136, 94, 0.26)');
      outerGlow.addColorStop(1.0, 'rgba(180, 120, 90, 0)');
      g.fillStyle = outerGlow;
      g.fillRect(0, 0, w, h);
    }, { srgb: true })
  );

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2000, 44, 28),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  dome.name = 'skyDome';
  dome.userData.skipAO = true;
  skyGroup.add(dome);

  // Horizontal cloud plane with torn, ragged, layered dark slate wisps & broken gaps (~40% sky coverage)
  const cloudTex = cachedTex('cloudPlane_v9', () =>
    canvasTex(1024, 1024, (g, w, h) => {
      const rng = createRng(2047);
      g.clearRect(0, 0, w, h);

      // Step 1: Many small overlapping ragged, torn horizontal streaks & jagged wisps on canvas
      const strokeCols = ['52, 62, 84', '64, 74, 96', '80, 88, 108', '44, 54, 74'];
      const drawWrappedRaggedCluster = (cx, cy, sx, sy, rgb, alpha) => {
        for (const ox of [-w, 0, w]) {
          if (cx + ox + sx * 2.4 < 0 || cx + ox - sx * 2.4 > w) continue;
          for (const oy of [-h, 0, h]) {
            if (cy + oy + sy * 2.4 < 0 || cy + oy - sy * 2.4 > h) continue;
            g.save();
            g.translate(cx + ox, cy + oy);
            g.rotate((rng() - 0.5) * 0.24);
            g.fillStyle = `rgba(${rgb}, ${alpha})`;
            g.beginPath();
            const pts = 14 + Math.floor(rng() * 6);
            for (let k = 0; k < pts; k++) {
              const a = (k / pts) * Math.PI * 2;
              const jag = 0.32 + rng() * 1.05;
              const px = Math.cos(a) * sx * jag;
              const py = Math.sin(a) * sy * jag;
              if (k === 0) g.moveTo(px, py);
              else g.lineTo(px, py);
            }
            g.closePath();
            g.fill();
            g.restore();
          }
        }
      };

      // Build ~125 layered cloud bands/wisps out of overlapping torn strokes
      for (let b = 0; b < 125; b++) {
        const bx = rng() * w;
        const by = rng() * h;
        const strokes = 10 + Math.floor(rng() * 10);
        const col = strokeCols[b % strokeCols.length];
        for (let s = 0; s < strokes; s++) {
          const sx = 12 + rng() * 26;
          const sy = 9 + rng() * 24;
          const dx = (rng() - 0.5) * 100;
          const dy = (rng() - 0.5) * 70;
          drawWrappedRaggedCluster(
            (bx + dx + w) % w,
            (by + dy + h) % h,
            sx,
            sy,
            col,
            0.22 + rng() * 0.28
          );
        }
      }

      // Step 2: Erode & fray edges with fine multi-octave tileable FBM noise & high-freq edge tear
      const makeGrid = (n) => {
        const arr = new Float32Array(n * n);
        for (let i = 0; i < arr.length; i++) arr[i] = rng();
        return arr;
      };
      const octaves = [
        { n: 8, wt: 0.40, g: makeGrid(8) },
        { n: 16, wt: 0.24, g: makeGrid(16) },
        { n: 32, wt: 0.16, g: makeGrid(32) },
        { n: 64, wt: 0.10, g: makeGrid(64) },
        { n: 128, wt: 0.06, g: makeGrid(128) },
        { n: 256, wt: 0.04, g: makeGrid(256) },
      ];
      const warpGridA = makeGrid(24);
      const warpGridB = makeGrid(24);
      const fineTearGrid = makeGrid(384);

      const sampleGrid = (grid, n, u, v) => {
        const fx = u * n;
        const fy = v * n;
        const x0 = Math.floor(fx) % n;
        const y0 = Math.floor(fy) % n;
        const x1 = (x0 + 1) % n;
        const y1 = (y0 + 1) % n;
        const tx = fx - Math.floor(fx);
        const ty = fy - Math.floor(fy);
        const sx = tx * tx * (3 - 2 * tx);
        const sy = ty * ty * (3 - 2 * ty);
        const v00 = grid[y0 * n + x0];
        const v10 = grid[y0 * n + x1];
        const v01 = grid[y1 * n + x0];
        const v11 = grid[y1 * n + x1];
        return lerp(lerp(v00, v10, sx), lerp(v01, v11, sx), sy);
      };

      const img = g.getImageData(0, 0, w, h);
      const data = img.data;
      for (let y = 0; y < h; y++) {
        const v = y / h;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const wx = (sampleGrid(warpGridA, 24, u, v) - 0.5) * 0.13;
          const wy = (sampleGrid(warpGridB, 24, u, v) - 0.5) * 0.11;
          const uw = (u + wx + 1) % 1;
          const vw = (v + wy + 1) % 1;

          let fbm = 0;
          for (let o = 0; o < octaves.length; o++) {
            const oct = octaves[o];
            fbm += oct.wt * sampleGrid(oct.g, oct.n, uw, vw);
          }
          // Fine broken noise + high-freq edge tear for ragged, frayed wisp edges
          const fine = sampleGrid(octaves[3].g, 64, u, v) * 0.45
            + sampleGrid(octaves[4].g, 128, u, v) * 0.35
            + sampleGrid(fineTearGrid, 384, uw, vw) * 0.20;

          const idx = (y * w + x) * 4;
          const strokeAlpha = data[idx + 3] / 255;
          const density = strokeAlpha * 0.52 + fbm * 0.74 - (1.0 - fine) * 0.30;
          const alpha = smooth(clamp01((density - 0.50) / 0.11));

          if (alpha <= 0.005) {
            data[idx + 3] = 0;
            continue;
          }
          // Keep existing slate color: dark slate core (#343f52) to dusky slate edge (#645d66)
          const core = clamp01((density - 0.52) / 0.24);
          data[idx] = Math.round(lerp(100, 52, core));
          data[idx + 1] = Math.round(lerp(93, 63, core));
          data[idx + 2] = Math.round(lerp(102, 82, core));
          data[idx + 3] = Math.round(alpha * 224);
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: true, repeat: [1, 1] })
  );
  cloudTex.wrapS = THREE.RepeatWrapping;
  cloudTex.wrapT = THREE.RepeatWrapping;

  const cloudMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: cloudTex },
      uRepeat: { value: new THREE.Vector2(1.75, 1.35) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec2 uRepeat;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vec4 tex = texture2D(uMap, vUv * uRepeat);
        vec3 dir = normalize(vWorldPos - cameraPosition);
        // Keep torn clouds crisp across open sky, softly fading near horizon glow
        float horizonFade = smoothstep(0.014, 0.044, dir.y);
        float distFade = 1.0 - smoothstep(2300.0, 2580.0, -vWorldPos.z);
        float alpha = tex.a * horizonFade * distFade;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(tex.rgb, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const cloudPlane = new THREE.Mesh(new THREE.PlaneGeometry(3600, 2600), cloudMat);
  cloudPlane.rotation.x = -Math.PI / 2;
  cloudPlane.position.set(0, 100, -1300);
  cloudPlane.name = 'cloudPlane';
  cloudPlane.userData.skipAO = true;
  skyGroup.add(cloudPlane);

  return skyGroup;
}

// ---------- 11. Custom Directional Fog, Scene Lighting & Post-Processing ----------
const _customFogUniforms = {
  uFogCoolColor: { value: new THREE.Color('#7a828e') },
  uFogWarmColor: { value: new THREE.Color('#e8a57a') },
  uFogGlowDir: { value: new THREE.Vector3(0.10, 0.03, -1.0).normalize() },
  uFogNear: { value: 25.0 },
  uFogFar: { value: 300.0 },
  uFogGlowPower: { value: 1.3 },
  uFogWarmStrength: { value: 1.0 },
};

/**
 * Patches a fog-enabled Three.js material via onBeforeCompile so distance fog turns warm
 * peach-orange (#e8a57a) toward the road's end and blue-grey only weakly in shaded side areas.
 * Distance curve starts at ~25 m: ~25% at 80 m, ~55% at 160 m, ~90% at 300 m.
 */
export function applyCustomFog(mat) {
  if (!mat || !mat.fog || mat.userData._customFogApplied) return mat;
  mat.userData._customFogApplied = true;
  const prevCompile = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey;
  mat.customProgramCacheKey = function () {
    const base = prevKey ? prevKey.call(this) : '';
    return base + '|dirHorizonFog_v3';
  };
  mat.onBeforeCompile = function (shader, renderer) {
    if (prevCompile) prevCompile.call(this, shader, renderer);
    shader.uniforms.uFogCoolColor = _customFogUniforms.uFogCoolColor;
    shader.uniforms.uFogWarmColor = _customFogUniforms.uFogWarmColor;
    shader.uniforms.uFogGlowDir = _customFogUniforms.uFogGlowDir;
    shader.uniforms.uFogNear = _customFogUniforms.uFogNear;
    shader.uniforms.uFogFar = _customFogUniforms.uFogFar;
    shader.uniforms.uFogGlowPower = _customFogUniforms.uFogGlowPower;
    shader.uniforms.uFogWarmStrength = _customFogUniforms.uFogWarmStrength;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <fog_pars_vertex>',
        `#include <fog_pars_vertex>
        #ifdef USE_FOG
          varying vec3 vCustomFogViewPos;
        #endif`
      )
      .replace(
        '#include <fog_vertex>',
        `#include <fog_vertex>
        #ifdef USE_FOG
          vCustomFogViewPos = mvPosition.xyz;
        #endif`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <fog_pars_fragment>',
        `#include <fog_pars_fragment>
        #ifdef USE_FOG
          uniform vec3 uFogCoolColor;
          uniform vec3 uFogWarmColor;
          uniform vec3 uFogGlowDir;
          uniform float uFogNear;
          uniform float uFogFar;
          uniform float uFogGlowPower;
          uniform float uFogWarmStrength;
          varying vec3 vCustomFogViewPos;
        #endif`
      )
      .replace(
        '#include <fog_fragment>',
        `#ifdef USE_FOG
          float dist = length(vCustomFogViewPos);
          vec3 fogViewDir = vCustomFogViewPos / max(dist, 0.0001);
          vec3 fogWorldDir = normalize(fogViewDir * mat3(viewMatrix));
          float gDot = max(dot(fogWorldDir, normalize(uFogGlowDir)), 0.0);
          float glowCurve = gDot > 0.0001 ? pow(gDot, uFogGlowPower) : 0.0;
          float horizonMask = smoothstep(-0.45, -0.05, fogWorldDir.y);
          float glowBlend = clamp(mix(0.30, 1.0, glowCurve * horizonMask) * uFogWarmStrength, 0.0, 1.0);
          vec3 dirFogCol = mix(uFogCoolColor, uFogWarmColor, glowBlend);

          float dNorm = max(0.0, dist - uFogNear) / max(1.0, uFogFar - uFogNear);
          float fogFactor = 1.0 - exp(-1.15 * dNorm - 1.15 * dNorm * dNorm);
          float roadMelt = smoothstep(0.55, 0.96, glowBlend) * smoothstep(uFogNear + 0.50 * (uFogFar - uFogNear), uFogNear + 0.72 * (uFogFar - uFogNear), dist);
          fogFactor = clamp(mix(fogFactor, 0.90, roadMelt * 0.65), 0.0, 1.0);

          gl_FragColor.rgb = mix(gl_FragColor.rgb, dirFogCol, fogFactor);
        #endif`
      );
  };
  mat.needsUpdate = true;
  return mat;
}

export const VignetteGrainShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.22 },
    uGrain: { value: 0.006 },
    uSaturation: { value: 0.92 },
    uSlope: { value: 0.96 },
    uBlackLift: { value: new THREE.Vector3(0.020, 0.020, 0.022) },
    uShadowCool: { value: new THREE.Vector3(-0.004, -0.001, 0.006) },
    uHighlightWarm: { value: new THREE.Vector3(0.020, 0.008, -0.016) },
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
    uniform float uTime;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uSaturation;
    uniform float uSlope;
    uniform vec3 uBlackLift;
    uniform vec3 uShadowCool;
    uniform vec3 uHighlightWarm;
    varying vec2 vUv;
    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7)) + uTime * 19.37) * 43758.5453123);
    }
    void main() {
      vec4 col = texture2D(tDiffuse, vUv);
      // Muted grade on cool/neutral tones while preserving warm autumn reds, oranges, ambers & peach skin
      float luma = dot(col.rgb, vec3(0.2126, 0.7152, 0.0722));
      float warmMask = smoothstep(0.04, 0.24, col.r - col.b);
      float sat = mix(uSaturation, min(1.06, uSaturation + 0.14), warmMask);
      col.rgb = mix(vec3(luma), col.rgb, sat);
      // Split-tone: cool shadows, warm highlights
      float lum = dot(col.rgb, vec3(0.2126, 0.7152, 0.0722));
      float shadowW = 1.0 - smoothstep(0.02, 0.46, lum);
      float highW = smoothstep(0.42, 0.94, lum);
      col.rgb += shadowW * uShadowCool + highW * uHighlightWarm;
      // Slight matte lift in the blacks
      col.rgb = clamp(col.rgb * uSlope + uBlackLift, 0.0, 1.0);
      // Gentle vignette
      vec2 d = vUv - vec2(0.5);
      float vig = 1.0 - dot(d, d) * uVignette * 2.0;
      col.rgb *= clamp(vig, 0.68, 1.0);
      // Minimal subtle grain (no heavy grain)
      float n = (hash(vUv * vec2(1080.0, 1920.0)) - 0.5) * uGrain;
      col.rgb = clamp(col.rgb + n, 0.0, 1.0);
      gl_FragColor = col;
    }
  `,
};

/**
 * Sets up warm low directional sun + cool hemisphere fill, custom directional fog,
 * GTAO contact ambient occlusion, minimal selective bloom, ACES tonemapping, and muted film grade.
 */
export function setupSceneLook(glr, scene, camera) {
  glr.toneMapping = THREE.ACESFilmicToneMapping;
  glr.toneMappingExposure = 1.00;
  glr.outputColorSpace = THREE.SRGBColorSpace;
  glr.shadowMap.enabled = true;
  glr.shadowMap.type = THREE.PCFSoftShadowMap;

  scene.background = new THREE.Color('#66707c');
  const fog = new THREE.Fog('#66707c', 40, 300);
  scene.fog = fog;

  // Apply directional blue-grey / horizon-warm fog shader patch to all fog-enabled materials in the scene
  scene.traverse((obj) => {
    if (!obj.material) return;
    if (Array.isArray(obj.material)) obj.material.forEach(applyCustomFog);
    else applyCustomFog(obj.material);
  });

  function setFog(color, near, far) {
    fog.color.set(color);
    scene.background.set(color);
    fog.near = near;
    fog.far = far;
    _customFogUniforms.uFogCoolColor.value.set(color);
    _customFogUniforms.uFogNear.value = near;
    _customFogUniforms.uFogFar.value = far;
  }

  function setDirectionalFog({
    coolColor = '#7a828e',
    warmColor = '#e8a57a',
    glowDir = [0.10, 0.03, -1],
    near = 25,
    far = 300,
    glowPower = 1.3,
    warmStrength = 1.0,
  } = {}) {
    fog.color.set(coolColor);
    scene.background.set(coolColor);
    fog.near = near;
    fog.far = far;
    _customFogUniforms.uFogCoolColor.value.set(coolColor);
    _customFogUniforms.uFogWarmColor.value.set(warmColor);
    _customFogUniforms.uFogGlowDir.value.set(glowDir[0], glowDir[1], glowDir[2]).normalize();
    _customFogUniforms.uFogNear.value = near;
    _customFogUniforms.uFogFar.value = far;
    _customFogUniforms.uFogGlowPower.value = glowPower;
    _customFogUniforms.uFogWarmStrength.value = warmStrength;
  }

  // Cool sky (#8fa2bf) and dark warm ground (#3a3026) hemisphere fill so shaded sides go cool
  const hemi = new THREE.HemisphereLight('#8fa2bf', '#3a3026', 0.72);
  scene.add(hemi);

  // Soft interior cool-grey ambient fill (kept at 0 outdoors, ~0.26 inside bus)
  const ambient = new THREE.AmbientLight('#8a98aa', 0.0);
  scene.add(ambient);

  // Warm low sun (#ffd8a8) casting long 4096x4096 PCFSoft shadows across lawn & road
  const key = new THREE.DirectionalLight('#ffd8a8', 1.90);
  key.position.set(25, 16, -42);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.radius = 2.5;
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.025;
  Object.assign(key.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 2, far: 140 });
  scene.add(key, key.target);

  function fitSun(sunDir, target, halfW = 18, halfH = 18, near = 2, far = 140) {
    const dir = sunDir.clone().normalize();
    key.target.position.copy(target);
    key.position.copy(target).addScaledVector(dir, 65);
    key.target.updateMatrixWorld();
    Object.assign(key.shadow.camera, {
      left: -halfW,
      right: halfW,
      top: halfH,
      bottom: -halfH,
      near,
      far,
    });
    key.shadow.camera.updateProjectionMatrix();
  }

  // Soft window-side / face key fill (no shadows, zero inverse-square blowout)
  const faceFill = new THREE.PointLight('#ffecd6', 0.90, 0, 0);
  faceFill.castShadow = false;
  faceFill.position.set(2.2, 1.50, 1.40);
  scene.add(faceFill);

  const composer = new EffectComposer(glr);
  composer.setSize(W_, H);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // GTAO contact ambient occlusion (radius ~0.35 m at character scale, creases 30-45% darker)
  let aoPass;
  try {
    const gtaoPass = new GTAOPass(scene, camera, W_, H);
    gtaoPass.output = GTAOPass.OUTPUT.Default;
    gtaoPass.blendIntensity = 0.72;
    gtaoPass.updateGtaoMaterial({
      radius: 0.35,
      distanceExponent: 1.25,
      thickness: 1.15,
      scale: 1.15,
      samples: 16,
      distanceFallOff: 1.0,
      screenSpaceRadius: false,
    });
    gtaoPass.updatePdMaterial({
      lumaPhi: 10,
      depthPhi: 2.5,
      normalPhi: 3.0,
      radius: 5,
      radiusExponent: 1.2,
      rings: 2,
      samples: 16,
    });
    const origGtaoRender = gtaoPass.render.bind(gtaoPass);
    gtaoPass.render = function (renderer, writeBuffer, readBuffer, deltaTime, maskActive) {
      for (const mat of [gtaoPass.gtaoMaterial, gtaoPass.pdMaterial]) {
        const u = mat?.uniforms;
        if (!u) continue;
        if (u.cameraNear) u.cameraNear.value = camera.near;
        if (u.cameraFar) u.cameraFar.value = camera.far;
        if (u.cameraProjectionMatrix) u.cameraProjectionMatrix.value.copy(camera.projectionMatrix);
        if (u.cameraProjectionMatrixInverse) u.cameraProjectionMatrixInverse.value.copy(camera.projectionMatrixInverse);
        if (u.cameraInverseProjectionMatrix) u.cameraInverseProjectionMatrix.value.copy(camera.projectionMatrixInverse);
      }
      const hidden = [];
      scene.traverse((obj) => {
        if (obj.visible && obj.userData && obj.userData.skipAO) {
          obj.visible = false;
          hidden.push(obj);
        }
      });
      try {
        origGtaoRender(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
      } finally {
        for (const obj of hidden) obj.visible = true;
      }
    };
    aoPass = gtaoPass;
  } catch (_err) {
    const saoPass = new SAOPass(scene, camera);
    saoPass.params.saoBias = 0.5;
    saoPass.params.saoIntensity = 0.14;
    saoPass.params.saoScale = 6.0;
    saoPass.params.saoKernelRadius = 40;
    saoPass.params.saoBlur = true;
    aoPass = saoPass;
  }
  composer.addPass(aoPass);

  // Subtle selective bloom (kept minimal; tuned per shot so only horizon glow gets a touch)
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(W_, H), 0.06, 0.28, 0.88);
  composer.addPass(bloomPass);

  // OutputPass applies ACESFilmicToneMapping + SRGB before final sRGB grading pass
  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  const gradePass = new ShaderPass(VignetteGrainShader);
  composer.addPass(gradePass);

  return {
    fog, setFog, setDirectionalFog,
    hemi, ambient, key, faceFill, fitSun,
    composer, renderPass, aoPass, bloomPass, outputPass, gradePass,
  };
}
