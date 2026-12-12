// Dream Kitchens EP6: sketch-section look (style pack sketch-section-explainer).
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const W = 1080, H = 1920, FPS = 30;
const BASE = './films/dream-kitchens-ep6/';
const D2R = Math.PI / 180;

// ---------- helpers ----------
function mulberry(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = mulberry(20261207);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);
const ramp = (t, a, b) => smooth(clamp01((t - a) / (b - a)));
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

const PAL = {
  line: 0x3a3434, page: 0xfefefe, wall: 0xd8d0c4, slab: 0xc9c3b8,
  red: 0xd98b7e, white: 0xf2efe8, teal: 0x8fbcb6, yellow: 0xe8cf7a, steel: 0xc3cad0,
  olive: 0x8f957c, walnut: 0xb98a6a, stone: 0x4f4c4a, floorAfter: 0x8a847e, dark: 0x515052,
  gold: 0xd6b04c, black: 0x2f2d2d, light: 0xf1e08d, lightEdge: 0xc9a945, plinth: 0x6b6560,
};

// ---------- textures ----------
function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  return t;
}
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
function hatchTex(base, rx, ry) {
  return canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = hex(base); g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(58,52,52,0.55)'; g.lineWidth = 2.2;
    for (let i = -w; i < w * 2; i += 16) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); }
  }, rx, ry);
}
const TEX = {
  tiles: (rx, ry) => canvasTex(128, 128, (g) => {
    const cols = ['#d98b7e', '#8fbcb6', '#e8cf7a', '#f2efe8', '#a7b6c9'];
    const r = mulberry(7);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x * 32, y * 32, 32, 32); }
    g.strokeStyle = '#f7f4ee'; g.lineWidth = 3;
    for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); }
  }, rx, ry),
  chequer: (rx, ry) => canvasTex(128, 128, (g) => {
    g.fillStyle = '#c1b9a6'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#98a8b6'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  }, rx, ry),
  marble: (rx, ry) => canvasTex(256, 256, (g) => {
    g.fillStyle = '#ebe8e1'; g.fillRect(0, 0, 256, 256);
    const r = mulberry(11); g.strokeStyle = 'rgba(120,118,112,0.45)'; g.lineWidth = 1.6;
    for (let k = 0; k < 6; k++) { g.beginPath(); let x = r() * 256, y = 0; g.moveTo(x, y); while (y < 256) { x += (r() - 0.5) * 40; y += 20; g.lineTo(x, y); } g.stroke(); }
  }, rx, ry),
  stone: (rx, ry) => canvasTex(256, 256, (g) => {
    g.fillStyle = hex(PAL.stone); g.fillRect(0, 0, 256, 256);
    const r = mulberry(13); g.strokeStyle = 'rgba(200,168,92,0.7)'; g.lineWidth = 1.2;
    for (let k = 0; k < 4; k++) { g.beginPath(); let x = r() * 256, y = 0; g.moveTo(x, y); while (y < 256) { x += (r() - 0.5) * 50; y += 24; g.lineTo(x, y); } g.stroke(); }
  }, rx, ry),
  walnut: (rx, ry) => canvasTex(64, 64, (g) => {
    g.fillStyle = hex(PAL.walnut); g.fillRect(0, 0, 64, 64);
    g.strokeStyle = 'rgba(110,72,48,0.45)'; g.lineWidth = 2;
    for (let x = 4; x < 64; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 64); g.stroke(); }
  }, rx, ry),
};

// ---------- scene ----------
const scene = new THREE.Scene();
scene.add(new THREE.AmbientLight(0xffffff, 0.76 * Math.PI));
const sun = new THREE.DirectionalLight(0xffffff, 0.34 * Math.PI);
sun.position.set(0.6, 1.0, 0.75);
scene.add(sun);

const lineMats = [];
function lineMat(color = PAL.line, w = 2.2) {
  const m = new LineMaterial({ color, linewidth: w, transparent: true });
  m.resolution.set(W, H);
  m.userData.base = 1;
  lineMats.push(m);
  return m;
}
function jitter(v, j) { v.x += (R() - 0.5) * 2 * j; v.y += (R() - 0.5) * 2 * j; v.z += (R() - 0.5) * 2 * j; }
// Sketchy edges: seeded per edge (never per frame), slight overshoot and a bowed midpoint.
function addEdges(mesh, color = PAL.line, w = 2.2, angle = 20) {
  const p = new THREE.EdgesGeometry(mesh.geometry, angle).attributes.position.array;
  const out = [];
  for (let i = 0; i < p.length; i += 6) {
    const a = new THREE.Vector3(p[i], p[i + 1], p[i + 2]);
    const b = new THREE.Vector3(p[i + 3], p[i + 4], p[i + 5]);
    const len = a.distanceTo(b);
    if (len < 1e-4) continue;
    const dir = b.clone().sub(a).normalize();
    const ov = Math.min(0.02, len * 0.05);
    const j = Math.min(0.004, len * 0.015);
    const a2 = a.clone().addScaledVector(dir, -ov * R());
    const b2 = b.clone().addScaledVector(dir, ov * R());
    jitter(a2, j * 0.5); jitter(b2, j * 0.5);
    const m = a2.clone().lerp(b2, 0.35 + R() * 0.3); jitter(m, j);
    out.push(a2.x, a2.y, a2.z, m.x, m.y, m.z, m.x, m.y, m.z, b2.x, b2.y, b2.z);
  }
  const g = new LineSegmentsGeometry();
  g.setPositions(out);
  const l = new LineSegments2(g, lineMat(color, w));
  mesh.add(l);
  return l;
}
function lam(color, map) {
  const m = new THREE.MeshLambertMaterial({ color: map ? 0xffffff : color, map: map || null, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  m.userData.base = 1;
  return m;
}
// faces: material, or {all, top, bottom, front, back, left, right}; strings 'hatch' get a hatch on the slab colour.
function boxAt(x0, y0, z0, x1, y1, z1, faces, parent, edge = true) {
  const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0;
  const f = faces instanceof THREE.Material || typeof faces === 'number' ? { all: faces } : faces;
  const pick = (k, u, v) => {
    let m = f[k] ?? f.all ?? PAL.white;
    if (m === 'hatch') m = lam(0, hatchTex(PAL.slab, Math.max(1, u / 0.12), Math.max(1, v / 0.12)));
    else if (typeof m === 'number') m = lam(m);
    else if (typeof m === 'function') m = lam(0, m(u, v));
    return m;
  };
  const mats = [pick('right', sz, sy), pick('left', sz, sy), pick('top', sx, sz), pick('bottom', sx, sz), pick('front', sx, sy), pick('back', sx, sy)];
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mats);
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  if (edge) addEdges(mesh);
  (parent || scene).add(mesh);
  return mesh;
}
function cyl(x, y0, z, r, h, color, parent, seg = 18) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), lam(color));
  mesh.position.set(x, y0 + h / 2, z);
  addEdges(mesh, PAL.line, 1.8, 30);
  parent.add(mesh);
  return mesh;
}
function setAlpha(obj, a) {
  obj.visible = a > 0.002;
  obj.traverse((o) => {
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) {
      const base = m.userData.base ?? 1;
      m.opacity = a * base;
      m.transparent = a < 0.999 || base < 1;
      m.depthWrite = a > 0.99 && base >= 1;
    }
  });
}
function setColor(obj, c) {
  obj.traverse((o) => {
    if (!o.isMesh || o.isLineSegments2) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) if (!m.map && m.isMeshLambertMaterial) m.color.copy(c);
  });
}
function group(parent = scene) { const g = new THREE.Group(); parent.add(g); return g; }

// Bow handle (bulky, gold) and handleless groove, on a front whose face is at z = zf.
function bowHandle(cx, cy, zf, parent, horiz = true, color = PAL.gold) {
  const g = group(parent);
  const L = 0.2;
  if (horiz) {
    boxAt(cx - L / 2, cy - 0.012, zf + 0.04, cx + L / 2, cy + 0.012, zf + 0.065, color, g);
    boxAt(cx - L / 2 + 0.01, cy - 0.01, zf, cx - L / 2 + 0.03, cy + 0.01, zf + 0.045, color, g);
    boxAt(cx + L / 2 - 0.03, cy - 0.01, zf, cx + L / 2 - 0.01, cy + 0.01, zf + 0.045, color, g);
  } else {
    boxAt(cx - 0.012, cy - L / 2, zf + 0.04, cx + 0.012, cy + L / 2, zf + 0.065, color, g);
    boxAt(cx - 0.01, cy - L / 2 + 0.01, zf, cx + 0.01, cy - L / 2 + 0.03, zf + 0.045, color, g);
    boxAt(cx - 0.01, cy + L / 2 - 0.03, zf, cx + 0.01, cy + L / 2 - 0.01, zf + 0.045, color, g);
  }
  return g;
}

// ---------- kitchen ----------
const K = {};
const kitchen = group();
const recolour1 = []; // tip 1: {obj, from, to, x}

// floor slab, cut faces hatched; floor finish planes crossfade
boxAt(-0.15, -0.15, -0.15, 3.6, 0, 3.0, { top: PAL.slab, all: 'hatch' }, kitchen);
function floorPlane(map, y) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.0), lam(0, map));
  m.rotation.x = -Math.PI / 2; m.position.set(1.8, y, 1.5);
  kitchen.add(m);
  return m;
}
K.floorBefore = floorPlane(TEX.chequer(7.2, 6), 0.002);
K.floorAfter = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.0), lam(PAL.floorAfter));
K.floorAfter.rotation.x = -Math.PI / 2; K.floorAfter.position.set(1.8, 0.004, 1.5); kitchen.add(K.floorAfter);

// walls (cut at the top and at the open ends, hatched)
boxAt(-0.15, 0, -0.15, 3.6, 2.6, 0, { front: PAL.wall, top: 'hatch', right: 'hatch', all: PAL.wall }, kitchen);
boxAt(-0.15, 0, 0, 0, 2.6, 3.0, { right: PAL.wall, top: 'hatch', front: 'hatch', all: PAL.wall }, kitchen);

// tall unit: steel fridge (before) / walnut tower with built-in ovens (after)
K.tallBefore = group(kitchen);
boxAt(0, 0, 0, 0.65, 2.2, 0.6, PAL.steel, K.tallBefore);
boxAt(0.01, 1.32, 0.6, 0.64, 2.19, 0.62, PAL.steel, K.tallBefore);
boxAt(0.01, 0.02, 0.6, 0.64, 1.3, 0.62, PAL.steel, K.tallBefore);
bowHandle(0.55, 1.6, 0.62, K.tallBefore, false, 0xb8bec4);
bowHandle(0.55, 1.0, 0.62, K.tallBefore, false, 0xb8bec4);
K.tallAfter = group(kitchen);
boxAt(-0.003, -0.003, -0.003, 0.653, 2.203, 0.623, { all: PAL.walnut, front: (u, v) => TEX.walnut(u / 0.12, 1) }, K.tallAfter);
boxAt(0.08, 0.95, 0.623, 0.57, 1.45, 0.635, PAL.dark, K.tallAfter);
boxAt(0.12, 1.0, 0.635, 0.53, 1.36, 0.64, 0x3c4146, K.tallAfter);
boxAt(0.08, 1.52, 0.623, 0.57, 1.86, 0.635, PAL.dark, K.tallAfter);

// base run along the back wall
const XS = [0.65, 1.25, 1.85, 2.45, 3.05, 3.6];
K.handles = group(kitchen);
K.grooves = group(kitchen);
const fronts = [];
for (let i = 0; i < 5; i++) {
  const x0 = XS[i], x1 = XS[i + 1];
  boxAt(x0, 0, 0.04, x1, 0.1, 0.54, PAL.plinth, kitchen);
  // the drawer module is a hollow shell, so the open drawer's contents are never hidden inside a solid box
  const shell = i === 3
    ? [[x0, 0.1, 0, x0 + 0.018, 0.86, 0.58], [x1 - 0.018, 0.1, 0, x1, 0.86, 0.58], [x0, 0.1, 0, x1, 0.118, 0.58], [x0, 0.842, 0, x1, 0.86, 0.58], [x0, 0.1, 0, x1, 0.86, 0.018], [x0, 0.6, 0, x1, 0.62, 0.58]]
    : [[x0, 0.1, 0, x1, 0.86, 0.58]];
  for (const b of shell) { const carc = boxAt(...b, PAL.teal, kitchen); recolour1.push({ obj: carc, from: PAL.teal, to: PAL.olive, x: x0 }); }
  const mk = (y0, y1, parent) => {
    const fr = boxAt(x0 + 0.004, y0, 0.58, x1 - 0.004, y1, 0.6, PAL.teal, parent || kitchen);
    recolour1.push({ obj: fr, from: PAL.teal, to: PAL.olive, x: x0 });
    bowHandle((x0 + x1) / 2, y1 - 0.06, 0.6, K.handles);
    boxAt(x0 + 0.004, y1 - 0.022, 0.6, x1 - 0.004, y1 - 0.004, 0.604, PAL.black, K.grooves, false);
    return fr;
  };
  if (i === 3) {
    mk(0.62, 0.84);
    K.drawer = group(kitchen);
    mk(0.12, 0.6, K.drawer);
    // drawer box with plates and bowls (seen when it slides open)
    boxAt(x0 + 0.03, 0.14, 0.06, x1 - 0.03, 0.16, 0.58, 0xe9e4da, K.drawer);
    boxAt(x0 + 0.03, 0.14, 0.06, x0 + 0.045, 0.5, 0.58, 0xe9e4da, K.drawer);
    boxAt(x1 - 0.045, 0.14, 0.06, x1 - 0.03, 0.5, 0.58, 0xe9e4da, K.drawer);
    boxAt(x0 + 0.03, 0.14, 0.06, x1 - 0.03, 0.5, 0.075, 0xe9e4da, K.drawer);
    for (let p = 0; p < 7; p++) cyl(x0 + 0.37, 0.16 + p * 0.018, 0.4, 0.12, 0.012, 0xf6f4ef, K.drawer);
    cyl(x0 + 0.12, 0.16, 0.44, 0.075, 0.07, 0xf6f4ef, K.drawer);
    cyl(x0 + 0.12, 0.16, 0.27, 0.065, 0.06, PAL.black, K.drawer);
  } else {
    mk(0.12, 0.84);
  }
}
// counter (marble before / stone after), sink, hob, tap
K.counterBefore = boxAt(0.65, 0.86, 0, 3.6, 0.9, 0.64, { all: (u, v) => TEX.marble(u / 0.8, v / 0.8) }, kitchen);
K.counterAfter = boxAt(0.648, 0.858, -0.002, 3.602, 0.902, 0.642, { all: (u, v) => TEX.stone(u / 0.8, v / 0.8) }, kitchen);
boxAt(1.35, 0.9, 0.12, 1.75, 0.906, 0.5, 0x9a9da0, kitchen);
cyl(1.55, 0.9, 0.06, 0.015, 0.28, PAL.black, kitchen);
boxAt(1.535, 1.16, 0.05, 1.565, 1.18, 0.2, PAL.black, kitchen);
boxAt(1.95, 0.9, 0.08, 2.35, 0.906, 0.52, 0x262424, kitchen);
// backsplash
K.splashBefore = boxAt(0.65, 0.9, 0, 3.6, 1.45, 0.015, { all: 0xe0dad0, front: (u, v) => TEX.tiles(u / 0.4, v / 0.4) }, kitchen);
K.splashAfter = boxAt(0.65, 0.902, 0, 3.6, 1.45, 0.019, { all: PAL.walnut, front: (u) => TEX.walnut(u / 0.12, 1) }, kitchen);
// uppers on the back wall
for (let i = 0; i < 5; i++) {
  const x0 = XS[i], x1 = XS[i + 1];
  const c = i % 2 ? PAL.white : PAL.red;
  const carc = boxAt(x0, 1.45, 0, x1, 2.15, 0.33, c, kitchen);
  const fr = boxAt(x0 + 0.004, 1.46, 0.33, x1 - 0.004, 2.14, 0.35, c, kitchen);
  recolour1.push({ obj: carc, from: c, to: PAL.olive, x: x0 }, { obj: fr, from: c, to: PAL.olive, x: x0 });
  bowHandle((x0 + x1) / 2, 1.52, 0.35, K.handles);
  boxAt(x0 + 0.004, 1.466, 0.35, x1 - 0.004, 1.484, 0.354, PAL.black, K.grooves, false);
}
// uppers on the left wall (removed in tip 3)
K.leftUppers = group(kitchen);
for (let i = 0; i < 3; i++) {
  const z0 = 0.62 + i * 0.6, z1 = z0 + 0.6;
  const c = i % 2 ? PAL.red : PAL.white;
  const carc = boxAt(0, 1.45, z0, 0.33, 2.15, z1, c, K.leftUppers);
  const fr = boxAt(0.33, 1.46, z0 + 0.004, 0.35, 2.14, z1 - 0.004, c, K.leftUppers);
  recolour1.push({ obj: carc, from: c, to: PAL.olive, x: 0 }, { obj: fr, from: c, to: PAL.olive, x: 0 });
  const h = bowHandle(0, 0, 0, K.leftUppers);
  h.rotation.y = Math.PI / 2; h.position.set(0.35, 1.52, (z0 + z1) / 2);
  K.handlesLeft = K.handlesLeft || [];
  K.handlesLeft.push(h);
}
// island
const isl = boxAt(1.2, 0, 1.5, 3.0, 0.86, 2.4, PAL.yellow, kitchen);
recolour1.push({ obj: isl, from: PAL.yellow, to: PAL.olive, x: 1.2 });
K.islandBefore = boxAt(1.15, 0.86, 1.45, 3.05, 0.9, 2.45, { all: (u, v) => TEX.marble(u / 0.8, v / 0.8) }, kitchen);
K.islandAfter = boxAt(1.148, 0.858, 1.448, 3.052, 0.902, 2.452, { all: (u, v) => TEX.stone(u / 0.8, v / 0.8) }, kitchen);
// tip 3: floating shelves with jars, track lights
K.shelves = group(kitchen);
for (const y of [1.55, 1.95]) {
  boxAt(0, y, 0.85, 0.26, y + 0.04, 2.3, PAL.walnut, K.shelves);
  const r = mulberry(Math.round(y * 100));
  for (let z = 1.0; z < 2.2; z += 0.18 + r() * 0.1) cyl(0.13, y + 0.04, z, 0.035 + r() * 0.02, 0.08 + r() * 0.08, [0xefe9de, PAL.walnut, 0xe7d9a8, PAL.dark][Math.floor(r() * 4)], K.shelves);
}
K.track = group(kitchen);
boxAt(0.5, 2.44, 1.12, 3.4, 2.47, 1.17, PAL.black, K.track);
for (let x = 0.8; x < 3.3; x += 0.5) cyl(x, 2.33, 1.145, 0.035, 0.11, PAL.black, K.track);
// lighting: dome (ceiling light only) -> linear pendant
K.dome = group(kitchen);
cyl(2.1, 2.3, 1.95, 0.006, 0.3, PAL.black, K.dome, 6);
{
  const d = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam(PAL.white));
  d.position.set(2.1, 2.16, 1.95); addEdges(d, PAL.line, 1.8, 40); K.dome.add(d);
}
K.pendant = group(kitchen);
boxAt(1.45, 1.72, 1.92, 2.75, 1.76, 1.98, PAL.black, K.pendant);
cyl(1.55, 1.76, 1.95, 0.004, 0.84, PAL.black, K.pendant, 6);
cyl(2.65, 1.76, 1.95, 0.004, 0.84, PAL.black, K.pendant, 6);

// light shapes: flat warm fills with a darker edge, grown like the reference's water
function lightMat(a) {
  const m = new THREE.MeshBasicMaterial({ color: PAL.light, transparent: true, opacity: a, depthWrite: false, side: THREE.DoubleSide });
  m.userData.base = a;
  return m;
}
function quad(pts, a, parent) {
  const g = new THREE.BufferGeometry();
  const v = pts.flat();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const m = new THREE.Mesh(g, lightMat(a));
  addEdges(m, PAL.lightEdge, 1.8, 1);
  m.children[0].material.userData.base = 0.9;
  parent.add(m);
  return m;
}
K.lightWarm = group(kitchen);
for (const y of [1.55, 1.95]) {
  const s = group(K.lightWarm); s.position.set(0, y, 0);
  quad([[0.004, 0, 0.88], [0.004, 0, 2.27], [0.004, -0.36, 2.35], [0.004, -0.36, 0.8]], 0.55, s);
}
K.lightTask = group(kitchen);
K.lightTask.position.set(0, 1.72, 0);
{
  const t0 = [[1.45, 0, 1.92], [2.75, 0, 1.92], [2.75, 0, 1.98], [1.45, 0, 1.98]];
  const b = [[1.3, -0.815, 1.6], [2.9, -0.815, 1.6], [2.9, -0.815, 2.3], [1.3, -0.815, 2.3]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad([t0[i], t0[j], b[j], b[i]], 0.2, K.lightTask); }
  quad(b.map(([x, y, z]) => [x, y + 0.004, z]), 0.55, K.lightTask);
}
K.lightUnder = group(kitchen);
K.lightUnder.position.set(0, 1.45, 0);
quad([[0.7, -0.03, 0.022], [3.55, -0.03, 0.022], [3.55, -0.54, 0.022], [0.7, -0.54, 0.022]], 0.5, K.lightUnder);
quad([[0.7, -0.545, 0.03], [3.55, -0.545, 0.03], [3.55, -0.545, 0.42], [0.7, -0.545, 0.42]], 0.55, K.lightUnder);

// billboard figure (flat, face-me, red shirt, scale only)
function figureTex() {
  return canvasTex(240, 720, (g) => {
    g.lineWidth = 5; g.strokeStyle = '#3a3434'; g.lineJoin = 'round';
    const shape = (fill, fn) => { g.fillStyle = fill; g.beginPath(); fn(); g.fill(); g.stroke(); };
    shape('#3b3f4a', () => { g.moveTo(78, 400); g.lineTo(162, 400); g.lineTo(158, 690); g.lineTo(126, 690); g.lineTo(120, 470); g.lineTo(114, 690); g.lineTo(82, 690); g.closePath(); });
    shape('#2b2523', () => { g.ellipse(98, 700, 22, 10, 0, 0, 7); });
    shape('#2b2523', () => { g.ellipse(142, 700, 22, 10, 0, 0, 7); });
    shape('#c98f6b', () => { g.roundRect(46, 200, 26, 190, 12); });
    shape('#c98f6b', () => { g.roundRect(168, 200, 26, 190, 12); });
    shape('#d84739', () => { g.moveTo(70, 180); g.lineTo(170, 180); g.lineTo(198, 300); g.lineTo(170, 306); g.lineTo(166, 410); g.lineTo(74, 410); g.lineTo(70, 306); g.lineTo(42, 300); g.closePath(); });
    shape('#c98f6b', () => { g.roundRect(108, 150, 24, 34, 6); });
    shape('#c98f6b', () => { g.ellipse(120, 112, 40, 48, 0, 0, 7); });
    shape('#2b2523', () => { g.moveTo(80, 104); g.quadraticCurveTo(84, 54, 122, 60); g.quadraticCurveTo(162, 58, 160, 104); g.quadraticCurveTo(138, 80, 80, 104); });
  });
}
K.figure = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.68).translate(0, 0.84, 0), new THREE.MeshBasicMaterial({ map: figureTex(), transparent: true, alphaTest: 0.5 }));
K.figure.position.set(0.95, 0, 2.15);
kitchen.add(K.figure);

// ---------- exploded set (tip 4), at x = 20 ----------
const EX = group(); EX.position.set(20, 0, 0);
const parts = {};
function part(name) { const g = group(EX); parts[name] = g; return g; }
function swapPair(parent, build) { const b = group(parent), a = group(parent); build(b, false); build(a, true); return { b, a }; }
const exSwaps = [];
{
  const cab = part('cab');
  boxAt(0.04, 0, 0.04, 0.56, 0.1, 0.52, PAL.plinth, cab);
  exSwaps.push(swapPair(cab, (g, after) => {
    const c = after ? PAL.olive : PAL.teal, d = after ? 0.003 : 0;
    boxAt(0 - d, 0.1 - d, 0 - d, 0.6 + d, 0.86 + d, 0.56 + d, c, g);
    boxAt(0.004 - d, 0.12 - d, 0.56, 0.596 + d, 0.84 + d, 0.58 + d, c, g);
  }));
  const counter = part('counter');
  exSwaps.push(swapPair(counter, (g, after) => {
    const d = after ? 0.003 : 0;
    boxAt(-0.02 - d, 0.86 - d, 0 - d, 1.22 + d, 0.9 + d, 0.62 + d, { all: (u, v) => (after ? TEX.stone : TEX.marble)(u / 0.8, v / 0.8) }, g);
  }));
  const splash = part('splash');
  exSwaps.push(swapPair(splash, (g, after) => {
    const d = after ? 0.003 : 0;
    boxAt(-0.02 - d, 0.9 - d, 0 - d, 1.22 + d, 1.4 + d, 0.015 + d, { all: after ? PAL.walnut : 0xe0dad0, front: (u, v) => (after ? TEX.walnut(u / 0.12, 1) : TEX.tiles(u / 0.4, v / 0.4)) }, g);
  }));
  const handle = part('handle');
  exSwaps.push(swapPair(handle, (g, after) => {
    if (after) boxAt(0.04, 0.8, 0.58, 0.56, 0.815, 0.6, PAL.black, g);
    else bowHandle(0.3, 0.78, 0.58, g);
  }));
  const oven = part('oven');
  exSwaps.push(swapPair(oven, (g, after) => {
    const d = after ? 0.003 : 0;
    boxAt(0.6 - d, 0.1 - d, 0 - d, 1.2 + d, 0.86 + d, 0.58 + d, after ? PAL.dark : PAL.steel, g);
    boxAt(0.66, 0.25, 0.58 + d, 1.14, 0.7, 0.595 + d, after ? 0x2b2b2b : 0x8d969d, g);
    boxAt(0.66, 0.74, 0.58 + d, 1.14, 0.82, 0.59 + d, after ? 0x2b2b2b : PAL.steel, g);
  }));
}
const EXPLODE = { cab: [0, 0, 0], counter: [0, 0.32, 0.05], splash: [0, 0.66, -0.12], handle: [0, 0.06, 0.32], oven: [0.38, 0, 0.14] };

// ---------- drawer section model (tip 2), at x = 40; profile in x-y, cut face toward +z ----------
const SEC = group(); SEC.position.set(40, 0, 0);
function sbox(x0, y0, x1, y1, color, parent, hatch = false) {
  return boxAt(x0, y0, 0, x1, y1, 0.5, { all: color, front: hatch ? (u, v) => hatchTex(color, Math.max(1, u / 0.08), Math.max(1, v / 0.08)) : color }, parent || SEC);
}
sbox(-0.12, -0.1, 0.8, 0, PAL.slab, SEC, true);
sbox(-0.12, 0, 0, 1.05, PAL.slab, SEC, true);
sbox(0.04, 0, 0.53, 0.1, PAL.plinth);
sbox(0, 0.1, 0.018, 0.86, PAL.olive);
boxAt(0.018, 0.118, 0, 0.56, 0.86, 0.015, 0xe6e1d8, SEC);
boxAt(0.055, 0.155, 0.03, 0.525, 0.5, 0.045, 0xd6d0c4, SEC);
sbox(0, 0.1, 0.56, 0.118, PAL.olive);
sbox(-0.01, 0.86, 0.64, 0.9, 0xe2ded6, SEC, true);
sbox(0.04, 0.14, 0.54, 0.155, 0xe9e4da);
sbox(0.04, 0.14, 0.055, 0.5, 0xe9e4da);
sbox(0.525, 0.14, 0.54, 0.5, 0xe9e4da);
for (let p = 0; p < 6; p++) sbox(0.08, 0.155 + p * 0.013, 0.36, 0.162 + p * 0.013, 0xf6f4ef);
sbox(0.39, 0.155, 0.5, 0.21, 0xf6f4ef);
K.secFrontTall = group(SEC); sbox(0.56, 0.12, 0.58, 0.84, PAL.olive, K.secFrontTall, true);
K.secFrontShort = group(SEC); sbox(0.56, 0.12, 0.58, 0.785, PAL.olive, K.secFrontShort, true);
sbox(0.5, 0.79, 0.565, 0.8, 0xb7bcc0, K.secFrontShort);
sbox(0.5, 0.79, 0.51, 0.86, 0xb7bcc0, K.secFrontShort);
K.secHandle = group(SEC);
sbox(0.58, 0.69, 0.62, 0.71, PAL.gold, K.secHandle);
sbox(0.615, 0.6, 0.66, 0.8, PAL.gold, K.secHandle);

// ---------- camera ----------
const camera = new THREE.PerspectiveCamera(35, W / H, 0.05, 200);
const V = {
  ISO_A: { tx: 1.6, ty: 1.0, tz: 1.4, az: 40, el: 28, h: 8.6, fov: 30 },
  ISO_B: { tx: 1.6, ty: 1.0, tz: 1.4, az: 40, el: 28, h: 8.0, fov: 30 },
  ELEV: { tx: 1.72, ty: 1.15, tz: 0.3, az: 0, el: 3, h: 7.2, fov: 5 },
  SEC_POP: { tx: 40.34, ty: 0.45, tz: 0.25, az: 36, el: 22, h: 2.5, fov: 26 },
  SEC: { tx: 40.34, ty: 0.42, tz: 0.5, az: 0, el: 0, h: 2.25, fov: 3 },
  SEC2: { tx: 40.36, ty: 0.44, tz: 0.5, az: 0, el: 0, h: 2.1, fov: 3 },
  DETAIL: { tx: 2.78, ty: 0.4, tz: 0.82, az: 18, el: 66, h: 1.7, fov: 30 },
  ISO_C: { tx: 1.5, ty: 1.0, tz: 1.4, az: 42, el: 28, h: 8.2, fov: 30 },
  ISO_D: { tx: 1.5, ty: 1.0, tz: 1.4, az: 52, el: 27, h: 8.0, fov: 30 },
  EX_A: { tx: 20.62, ty: 1.3, tz: 0.3, az: 32, el: 22, h: 4.8, fov: 28 },
  EX_B: { tx: 20.62, ty: 1.15, tz: 0.3, az: 46, el: 22, h: 4.4, fov: 28 },
  LIGHT: { tx: 1.7, ty: 1.15, tz: 1.1, az: 34, el: 18, h: 6.6, fov: 30 },
  LIGHT2: { tx: 1.7, ty: 1.15, tz: 1.1, az: 30, el: 18, h: 6.3, fov: 30 },
  FRONT: { tx: 1.72, ty: 1.15, tz: 1.3, az: 10, el: 9, h: 7.6, fov: 10 },
  FRONT2: { tx: 1.72, ty: 1.15, tz: 1.3, az: 10, el: 9, h: 7.2, fov: 10 },
  PLAN: { tx: 1.72, ty: 0, tz: 1.45, az: 0, el: 89.5, h: 5.6, fov: 8 },
};
// [time, view, cut?, dissolve seconds]
const KEYS = [
  [0, V.ISO_A], [8.4, V.ISO_B], [9.6, V.ELEV], [16.2, V.ELEV],
  [16.2, V.SEC, 'cut', 0.5], [22.8, V.SEC2],
  [22.8, V.DETAIL, 'cut', 0.4], [25.4, V.DETAIL], [26.6, V.ISO_C], [29.0, V.ISO_C], [33.6, V.ISO_D],
  [33.75, V.EX_A, 'cut'], [44.2, V.EX_B],
  [44.2, V.LIGHT, 'cut', 0.4], [51.6, V.LIGHT2], [52.8, V.FRONT], [55.6, V.FRONT2],
];
function lerpView(a, b, k) {
  const o = {};
  for (const key of Object.keys(a)) o[key] = key === 'fov' ? Math.exp(Math.log(a.fov) + (Math.log(b.fov) - Math.log(a.fov)) * k) : a[key] + (b[key] - a[key]) * k;
  return o;
}
function viewAt(t) {
  let i = 0;
  while (i + 1 < KEYS.length && KEYS[i + 1][0] <= t) i++;
  const [t0, v0] = KEYS[i];
  const nx = KEYS[i + 1];
  if (!nx || nx[2] === 'cut') return v0;
  return lerpView(v0, nx[1], smooth(clamp01((t - t0) / (nx[0] - t0))));
}
function applyView(v) {
  const f = v.fov * D2R;
  const d = v.h / 2 / Math.tan(f / 2);
  const az = v.az * D2R, el = v.el * D2R;
  camera.fov = v.fov;
  camera.position.set(v.tx + d * Math.sin(az) * Math.cos(el), v.ty + d * Math.sin(el), v.tz + d * Math.cos(az) * Math.cos(el));
  camera.near = Math.max(0.05, d - 15);
  camera.far = d + 40;
  camera.up.set(0, 1, 0);
  if (v.el > 80) camera.up.set(0, 0, -1);
  camera.lookAt(v.tx, v.ty, v.tz);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  K.figure.rotation.y = Math.atan2(camera.position.x - K.figure.position.x, camera.position.z - K.figure.position.z);
}

// ---------- state from time ----------
function applyState(t) {
  const k1 = (x) => ramp(t, 12.4 + (x / 3.6) * 0.9, 13.0 + (x / 3.6) * 0.9);
  const ca = new THREE.Color(), cb = new THREE.Color();
  for (const r of recolour1) setColor(r.obj, ca.set(r.from).lerp(cb.set(r.to), k1(r.x)));
  setAlpha(K.floorAfter, ramp(t, 12.8, 13.8));
  setAlpha(K.floorBefore, 1 - ramp(t, 13.6, 13.8));
  const hOff = ramp(t, 20.9, 21.0);
  setAlpha(K.handles, 1 - hOff); setAlpha(K.grooves, hOff);
  for (const h of K.handlesLeft) setAlpha(h, 1 - hOff);
  K.drawer.position.z = 0.46 * (easeOut(clamp01((t - 23.8) / 0.8)) - smooth(clamp01((t - 25.4) / 0.6)));
  setAlpha(K.leftUppers, 1 - ramp(t, 29.0, 29.8));
  if (t < 21) for (const h of K.handlesLeft) setAlpha(h, 1 - ramp(t, 29.0, 29.8));
  setAlpha(K.shelves, ramp(t, 29.8, 30.3));
  setAlpha(K.track, ramp(t, 30.0, 30.5));
  const fin = t >= 42.4 ? 1 : 0; // tip 4 swaps on the kitchen happen while it is off screen
  setAlpha(K.tallBefore, 1 - fin); setAlpha(K.tallAfter, fin);
  // tiles, counter and island top join the 2-3 colour palette in tip 1 (L04), with the cabinets and floor
  for (const [b, a] of [[K.counterBefore, K.counterAfter], [K.splashBefore, K.splashAfter], [K.islandBefore, K.islandAfter]]) { setAlpha(a, ramp(t, 13.0, 13.8)); setAlpha(b, 1 - ramp(t, 13.6, 13.8)); }
  // exploded set
  const e = easeOut(clamp01((t - 34.0) / 0.8)) * (1 - smooth(clamp01((t - 41.6) / 0.8)));
  for (const [n, o] of Object.entries(EXPLODE)) parts[n].position.set(o[0] * e, o[1] * e, o[2] * e);
  exSwaps.forEach((s, i) => { const k = ramp(t, 40.6 + i * 0.1, 41.2 + i * 0.1); setAlpha(s.a, k); setAlpha(s.b, k > 0.999 ? 0 : 1); });
  // section model
  const hs = ramp(t, 20.4, 20.8);
  setAlpha(K.secHandle, 1 - hs);
  const fs = ramp(t, 20.6, 21.0);
  setAlpha(K.secFrontShort, fs); setAlpha(K.secFrontTall, fs > 0.999 ? 0 : 1);
  // lighting
  const sw = ramp(t, 46.5, 46.9);
  setAlpha(K.dome, 1 - sw); setAlpha(K.pendant, sw);
  const tog = 1 - ramp(t, 49.2, 49.6) + ramp(t, 50.0, 50.4);
  const grow = (g, a, b, axis) => { const k = easeOut(clamp01((t - a) / (b - a))); g.scale.set(1, axis === 'y' ? Math.max(k, 1e-3) : 1, 1); setAlpha(g, k > 0 ? Math.min(1, k * 1.5) * tog : 0); };
  grow(K.lightWarm, 45.6, 46.6, 'n');
  for (const s of K.lightWarm.children) s.scale.y = Math.max(1e-3, easeOut(clamp01((t - 45.6) / 1.0)));
  grow(K.lightTask, 46.6, 47.6, 'y');
  grow(K.lightUnder, 47.6, 48.6, 'n');
  K.lightUnder.scale.y = Math.max(1e-3, easeOut(clamp01((t - 47.6) / 1.0)));
}

// ---------- 2D overlay ----------
let ctx, glr, paper;
const cues = { labels: [], sfx: [] };
const FONT = 'Season';
// Season is a thin display face: a same-colour round-join outline makes it bold.
function boldText(g, text, x, y, w) { g.save(); g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = g.fillStyle; g.strokeText(text, x, y); g.fillText(text, x, y); g.restore(); }
let BOXES = [];
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function project(anchor) {
  let p;
  if (Array.isArray(anchor)) p = new THREE.Vector3(...anchor);
  else p = parts[anchor.part].localToWorld(new THREE.Vector3(...anchor.p));
  p.project(camera);
  if (p.z > 1) return null;
  return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H];
}
function drawMark(g, kind, x, y, k) {
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'x') {
    g.strokeStyle = '#d84739'; g.lineWidth = 11;
    const s = 22;
    const k1 = clamp01(k * 2), k2 = clamp01(k * 2 - 1);
    g.beginPath(); g.moveTo(x - s, y - s); g.lineTo(x - s + 2 * s * k1, y - s + 2 * s * k1); g.stroke();
    if (k2 > 0) { g.beginPath(); g.moveTo(x + s, y - s); g.lineTo(x + s - 2 * s * k2, y - s + 2 * s * k2); g.stroke(); }
  } else {
    g.strokeStyle = '#3fae49'; g.lineWidth = 11;
    const a = [x - 22, y + 2], b = [x - 6, y + 20], c = [x + 26, y - 24];
    const k1 = clamp01(k * 2.5), k2 = clamp01((k - 0.4) / 0.6);
    g.beginPath(); g.moveTo(...a); g.lineTo(a[0] + (b[0] - a[0]) * k1, a[1] + (b[1] - a[1]) * k1);
    if (k2 > 0) g.lineTo(b[0] + (c[0] - b[0]) * k2, b[1] + (c[1] - b[1]) * k2);
    g.stroke();
  }
  g.restore();
}
function drawLabel(g, L, t) {
  if (t < L.t || t >= L.until) return; // hard exit: no see-through fades
  const out = 1;
  const size = L.title ? 50 : 42;
  g.save();
  g.globalAlpha = out;
  g.font = `${size}px ${FONT}`;
  const w = g.measureText(L.text).width;
  const padX = 24, ch = size * 1.45;
  let cx, cy, anc = null;
  if (L.anchor) { anc = project(L.anchor); if (!anc) { g.restore(); return; } }
  if (L.pos) [cx, cy] = L.pos; else { cx = anc[0] + L.off[0]; cy = anc[1] + L.off[1]; }
  const markW = L.mark ? 70 : 0;
  const bw = w + padX * 2 + 4;
  const bx = Math.max(40, Math.min(W - 40 - bw - markW, cx - (bw + markW) / 2)), by = cy - ch / 2;
  const pop = 0.85 + 0.15 * easeOut(clamp01((t - L.t) / 0.12));
  g.translate(bx + bw / 2, cy); g.scale(pop, pop); g.translate(-(bx + bw / 2), -cy);
  if (anc) {
    const ex = Math.max(bx + 10, Math.min(bx + bw - 10, anc[0])), ey = anc[1] > cy ? by + ch : by;
    const lk = easeOut(clamp01((t - L.t) / 0.25));
    const tx = ex + (anc[0] - ex) * lk, ty = ey + (anc[1] - ey) * lk;
    g.strokeStyle = '#1f1b1b'; g.lineWidth = 2.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(ex, ey); g.quadraticCurveTo(ex + (tx - ex) * 0.1 + 30, ey + (ty - ey) * 0.6, tx, ty); g.stroke();
    if (lk > 0.98) { g.fillStyle = '#1f1b1b'; g.beginPath(); g.arc(anc[0], anc[1], 5, 0, 7); g.fill(); }
  }
  g.fillStyle = '#ffffff'; g.strokeStyle = '#1f1b1b'; g.lineWidth = 3;
  roundRect(g, bx, by, bw, ch, 10); g.fill(); g.stroke();
  BOXES.push({ name: L.text, x: bx, y: by, w: bw + markW, h: ch, full: t >= L.t + 0.12 });
  const typeDur = Math.max(0.3, Math.min(0.5, L.text.length * 0.03));
  const n = Math.ceil(L.text.length * clamp01((t - L.t - 0.06) / typeDur));
  g.fillStyle = L.dim ? '#d84739' : '#1f1b1b'; g.strokeStyle = g.fillStyle; g.lineWidth = 1.2;
  g.textBaseline = 'middle'; g.textAlign = 'left';
  const s = L.text.slice(0, n);
  boldText(g, s, bx + padX, cy + 3, L.title ? 3.2 : 2.6);
  if (L.mark) {
    const mk = clamp01((t - L.t - 0.06 - typeDur - 0.1) / 0.18);
    if (mk > 0) drawMark(g, L.mark, bx + bw + 42, cy, mk);
  }
  g.restore();
}
function drawHeader(g, t) {
  if (t >= 55.6) return;
  g.save();
  g.fillStyle = '#ffffff';
  roundRect(g, 300, 200, 480, 140, 22); g.fill();
  g.fillStyle = '#1f1b1b'; g.strokeStyle = '#1f1b1b'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = `58px ${FONT}`; boldText(g, 'KITCHEN DESIGN', 540, 282, 3.4);
  BOXES.push({ name: 'HEADER', x: 300, y: 200, w: 480, h: 140, full: true });
  // Season has no lowercase (small caps), so the name uses Ink Free; Ink Free's @ reads badly, so the @ stays in Season
  g.font = '34px InkFree'; const nw = g.measureText('dreamkitchens.in').width;
  g.font = `30px ${FONT}`; const aw = g.measureText('@').width;
  g.textAlign = 'left'; const x0 = 540 - (aw + nw) / 2;
  boldText(g, '@', x0, 325, 1.2);
  g.font = '34px InkFree'; boldText(g, 'dreamkitchens.in', x0 + aw, 326, 1.2);
  g.restore();
}
function drawSwatches(g, t) {
  if (t < 9.6 || t >= 16.2) return; // hard cut out, never see-through
  const before = ['#d98b7e', '#f2efe8', '#8fbcb6', '#e8cf7a', '#98a8b6'];
  const after = ['#8f957c', '#b98a6a', '#4f4c4a'];
  const map = [0, 0, 1, 2, 2];
  const k = ramp(t, 12.4, 13.0);
  const out = 1;
  const y = 1420;
  g.save(); g.globalAlpha = out; g.lineWidth = 4; g.strokeStyle = '#1f1b1b';
  for (let i = 0; i < 5; i++) {
    const pop = easeOut(clamp01((t - 9.6 - i * 0.15) / 0.18));
    if (pop <= 0) continue;
    const x0 = 540 + (i - 2) * 120, x1 = 540 + (map[i] - 1) * 140;
    const x = x0 + (x1 - x0) * k;
    const c = new THREE.Color(before[i]).lerp(new THREE.Color(after[map[i]]), k);
    g.fillStyle = '#' + c.getHexString();
    g.beginPath(); g.arc(x, y, 44 * pop, 0, 7); g.fill(); g.stroke();
  }
  g.restore();
}
// CTA sheets: thumbnails of this film's kitchen, rendered once in the final state.
const thumbs = {};
function thumb(name, v) {
  if (thumbs[name]) return thumbs[name];
  applyState(59); applyView(v);
  glr.render(scene, camera);
  const c = document.createElement('canvas'); c.width = 600; c.height = 640;
  const g = c.getContext('2d');
  g.drawImage(glr.domElement, 0, 380, 1080, 1152, 0, 0, 600, 640);
  thumbs[name] = c;
  return c;
}
function drawCTA(g, t) {
  g.fillStyle = '#fefefe'; g.fillRect(0, 0, W, H);
  const sheets = [['PLAN', V.PLAN, -4], ['ELEVATION', { ...V.FRONT, az: 0, el: 2 }, 1], ['3D VIEW', V.ISO_B, 4]];
  const st = clamp01((t - 58.2) / 0.5);
  const zoom = 1 + 0.07 * easeOut(st);
  const shake = t > 58.2 && t < 58.6 ? Math.sin((t - 58.2) * 90) * 10 * (1 - (t - 58.2) / 0.4) : 0;
  g.save();
  g.translate(540 + shake, 960); g.scale(zoom, zoom); g.translate(-540, -960);
  sheets.forEach(([cap, v, rot], i) => {
    const s = easeOut(clamp01((t - 55.6 - i * 0.18) / 0.5));
    const cx0 = 540 + (i - 1) * 322, cx1 = 540 + (i - 1) * 70;
    const cx = cx0 + (cx1 - cx0) * easeOut(st);
    const cy = 760 + (1 - s) * 1300;
    const r = (rot + (i - 1) * 4 * st) * D2R;
    g.save(); g.translate(cx, cy); g.rotate(r);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#1f1b1b'; g.lineWidth = 4;
    g.shadowColor = 'rgba(0,0,0,0.12)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
    roundRect(g, -165, -235, 330, 470, 8); g.fill(); g.shadowColor = 'transparent'; g.stroke();
    g.drawImage(thumb(cap, v), -148, -218, 296, 316);
    g.strokeStyle = '#1f1b1b'; g.lineWidth = 2; g.strokeRect(-148, -218, 296, 316);
    g.fillStyle = '#1f1b1b'; g.font = `38px ${FONT}`; g.textAlign = 'center'; boldText(g, cap, 0, 150, 2.4);
    g.fillRect(-90, 176, 180, 3);
    g.restore();
  });
  // COMMENT / KITCHEN / FOR DESIGNS & DETAILS
  const k = clamp01((t - 56.4) / 0.25);
  const bounce = t > 58.2 ? 1 + 0.12 * Math.sin(clamp01((t - 58.2) / 0.35) * Math.PI) : 1;
  if (k > 0) {
    g.save(); g.translate(540, 1330); g.scale(bounce * (0.8 + 0.2 * easeOut(k)), bounce * (0.8 + 0.2 * easeOut(k))); 
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1f1b1b'; g.strokeStyle = '#1f1b1b';
    g.font = `118px ${FONT}`; boldText(g, 'COMMENT', 0, -110, 6);
    g.font = `130px ${FONT}`;
    const w = g.measureText('KITCHEN').width;
    g.fillStyle = '#f1e08d'; roundRect(g, -w / 2 - 30, 20, w + 60, 150, 10); g.fill();
    g.fillStyle = '#1f1b1b'; boldText(g, 'KITCHEN', 0, 102, 6);
    g.font = `50px ${FONT}`; boldText(g, 'FOR DESIGNS & DETAILS', 0, 240, 3);
    g.restore();
  }
  g.restore();
}

function renderAt(v, t) {
  applyView(v);
  glr.render(scene, camera);
}
function renderFrame(i) {
  const t = i / FPS;
  BOXES = [];
  if (t >= 55.6) {
    drawCTA(ctx, t);
    return;
  }
  applyState(t);
  // dissolves at cut keys that carry a duration
  let blend = null;
  for (let k = 0; k < KEYS.length; k++) {
    const [tk, , cut, d] = KEYS[k];
    if (cut && d && t >= tk - d / 2 && t < tk + d / 2) blend = { from: KEYS[k - 1][1], to: KEYS[k][1], a: (t - (tk - d / 2)) / d, tk };
  }
  ctx.fillStyle = '#fefefe'; ctx.fillRect(0, 0, W, H);
  if (blend) {
    renderAt(viewAt(blend.tk - 0.001), t); ctx.drawImage(glr.domElement, 0, 0);
    renderAt(blend.to, t); ctx.globalAlpha = smooth(clamp01(blend.a)); ctx.drawImage(glr.domElement, 0, 0); ctx.globalAlpha = 1;
  } else {
    renderAt(viewAt(t), t); ctx.drawImage(glr.domElement, 0, 0);
  }
  // paper grain
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.07; ctx.drawImage(paper, 0, 0, W, H); ctx.restore();
  drawSwatches(ctx, t);
  for (const L of cues.labels) drawLabel(ctx, L, t);
  drawHeader(ctx, t);
  // wipe into shot 3 (16.45-16.75) and fade through white into the payoff (33.6-33.9)
  const fw = t >= 33.6 && t < 33.9 ? 1 - Math.abs((t - 33.75) / 0.15) : 0;
  if (fw > 0) { ctx.fillStyle = `rgba(254,254,254,${fw})`; ctx.fillRect(0, 0, W, H); }
}

async function init() {
  const font = new FontFace(FONT, `url(${BASE}fonts/Season.otf)`);
  await font.load(); document.fonts.add(font);
  const ink = new FontFace('InkFree', `url(${BASE}fonts/Inkfree.ttf)`);
  await ink.load(); document.fonts.add(ink);
  Object.assign(cues, await (await fetch(BASE + 'cues.json')).json());
  const out = document.getElementById('c');
  ctx = out.getContext('2d');
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setPixelRatio(1); glr.setSize(W, H, false); glr.setClearColor(PAL.page, 1);
  paper = document.createElement('canvas'); paper.width = 540; paper.height = 960;
  {
    const g = paper.getContext('2d'); const img = g.createImageData(540, 960); const r = mulberry(99);
    for (let i = 0; i < img.data.length; i += 4) { const v = 200 + r() * 55; img.data[i] = v; img.data[i + 1] = v - 2; img.data[i + 2] = v - 6; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0);
  }
  window.__film.frameCount = Math.round(cues.duration * FPS);
  window.__film.renderFrame = renderFrame;
  window.__film.boxes = () => BOXES;
}

window.__film = { fps: FPS, width: W, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
