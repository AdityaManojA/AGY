import * as THREE from 'three';
import { rng } from '../core/time.js';
import { gloss } from '../materials/gloss.js';
import { OUTLINE_COLOR, HEAD_BASE_COLOR, makeInkMaterial } from './shapes.js';

const TALK_SHAPES = ['talkA', 'talkE', 'talkO', 'closed'];

function normKey(s) {
  return String(s || '').trim().toLowerCase().replace(/[-_\s]+/g, '');
}

function makeCircleMesh(r, color, z = 0) {
  const geo = new THREE.CircleGeometry(r, 20);
  const mesh = new THREE.Mesh(geo, makeInkMaterial(color, { offsetFactor: -2, offsetUnits: -2 }));
  mesh.position.z = z;
  return mesh;
}

function makeArcStroke(pts, width, color, z = 0) {
  const shape = new THREE.Shape();
  const left = [];
  const right = [];
  const half = width * 0.5;
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    let tx = next[0] - prev[0];
    let ty = next[1] - prev[1];
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    const nx = -ty * half;
    const ny = tx * half;
    left.push([pts[i][0] + nx, pts[i][1] + ny]);
    right.push([pts[i][0] - nx, pts[i][1] - ny]);
  }
  shape.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < left.length; i++) shape.lineTo(left[i][0], left[i][1]);
  for (let i = right.length - 1; i >= 0; i--) shape.lineTo(right[i][0], right[i][1]);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  const mesh = new THREE.Mesh(geo, makeInkMaterial(color, { offsetFactor: -2, offsetUnits: -2 }));
  mesh.position.z = z;
  return mesh;
}

function makeFilledShape(pts, color, z = 0) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    makeInkMaterial(color, { offsetFactor: -2, offsetUnits: -2 })
  );
  mesh.position.z = z;
  return mesh;
}

function buildSunsetTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0.0, '#f59e2e');
  g.addColorStop(0.45, '#ffd470');
  g.addColorStop(0.55, '#6ec5f5');
  g.addColorStop(1.0, '#2a6bb8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(251, 250, 245, 0.35)';
  ctx.fillRect(10, 6, 12, 52);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFaceLayer(H) {
  const root = new THREE.Group();
  const ink = OUTLINE_COLOR;
  const white = HEAD_BASE_COLOR;
  const tongueColor = 0xd94a4a;
  const eyeX = 0.165 * H;
  const eyeY = 0.03 * H;
  const browY = 0.145 * H;
  const mouthY = -0.155 * H;
  const strokeW = 0.028 * H;

  const eyesMap = {};
  const browsMap = {};
  const mouthsMap = {};
  const extrasMap = {};

  function reg(map, key, builder) {
    const g = new THREE.Group();
    builder(g);
    g.visible = false;
    root.add(g);
    map[key] = g;
  }

  // --- EYES ---
  reg(eyesMap, 'dot', (g) => {
    for (const s of [-1, 1]) {
      const m = makeCircleMesh(0.044 * H, ink);
      m.position.set(s * eyeX, eyeY, 0);
      m.scale.set(0.88, 1.12, 1);
      g.add(m);
    }
  });

  reg(eyesMap, 'smug', (g) => {
    for (const s of [-1, 1]) {
      const semiGeo = new THREE.CircleGeometry(0.044 * H, 16, Math.PI, Math.PI);
      const d = new THREE.Mesh(semiGeo, makeInkMaterial(ink, { offsetFactor: -2, offsetUnits: -2 }));
      d.position.set(s * eyeX, eyeY + 0.004 * H, 0);
      g.add(d);
      const lid = makeArcStroke(
        [[s * eyeX - 0.06 * H, eyeY + 0.006 * H], [s * eyeX + 0.06 * H, eyeY + 0.006 * H]],
        strokeW, ink, 0.0006
      );
      g.add(lid);
    }
  });

  reg(eyesMap, 'wide', (g) => {
    for (const s of [-1, 1]) {
      const ringOut = makeCircleMesh(0.11 * H, ink, 0);
      ringOut.position.set(s * eyeX, eyeY + 0.01 * H, 0);
      g.add(ringOut);
      const sclera = makeCircleMesh(0.088 * H, white, 0.0004);
      sclera.position.set(s * eyeX, eyeY + 0.01 * H, 0.0004);
      g.add(sclera);
      const pupil = makeCircleMesh(0.024 * H, ink, 0.0008);
      pupil.position.set(s * eyeX, eyeY + 0.01 * H, 0.0008);
      g.add(pupil);
    }
  });

  reg(eyesMap, 'happy', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const x = cx + (t - 0.5) * 0.11 * H;
        const y = eyeY + Math.sin(t * Math.PI) * 0.055 * H - 0.01 * H;
        pts.push([x, y]);
      }
      g.add(makeArcStroke(pts, strokeW * 0.95, ink));
    }
  });

  reg(eyesMap, 'squint', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const dir = s < 0 ? 1 : -1;
      g.add(makeArcStroke([
        [cx - 0.045 * H * dir, eyeY + 0.04 * H],
        [cx + 0.045 * H * dir, eyeY],
        [cx - 0.045 * H * dir, eyeY - 0.04 * H],
      ], strokeW * 0.9, ink));
    }
  });

  reg(eyesMap, 'side', (g) => {
    for (const s of [-1, 1]) {
      const d = makeCircleMesh(0.04 * H, ink);
      d.position.set(s * eyeX + 0.045 * H, eyeY - 0.005 * H, 0);
      g.add(d);
      g.add(makeArcStroke(
        [[s * eyeX - 0.055 * H, eyeY + 0.02 * H], [s * eyeX + 0.065 * H, eyeY + 0.02 * H]],
        strokeW * 0.8, ink, 0.0005
      ));
    }
  });

  reg(eyesMap, 'sleep', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const x = cx + (t - 0.5) * 0.11 * H;
        const y = eyeY - Math.sin(t * Math.PI) * 0.04 * H + 0.01 * H;
        pts.push([x, y]);
      }
      g.add(makeArcStroke(pts, strokeW * 0.9, ink));
    }
  });

  // --- BROWS ---
  reg(browsMap, 'flat', (g) => {
    for (const s of [-1, 1]) {
      g.add(makeArcStroke(
        [[s * eyeX - 0.065 * H, browY], [s * eyeX + 0.065 * H, browY]],
        strokeW * 1.1, ink
      ));
    }
  });

  reg(browsMap, 'raised', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      g.add(makeArcStroke([
        [cx - 0.065 * H, browY + 0.03 * H],
        [cx, browY + 0.065 * H],
        [cx + 0.065 * H, browY + 0.03 * H],
      ], strokeW * 1.05, ink));
    }
  });

  reg(browsMap, 'angryv', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      g.add(makeArcStroke(
        [[cx - 0.07 * H, browY + (s < 0 ? 0.045 : -0.02) * H], [cx + 0.07 * H, browY + (s < 0 ? -0.02 : 0.045) * H]],
        strokeW * 1.25, ink
      ));
    }
  });

  reg(browsMap, 'worried', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      g.add(makeArcStroke(
        [[cx - 0.065 * H, browY + (s < 0 ? -0.02 : 0.04) * H], [cx + 0.065 * H, browY + (s < 0 ? 0.04 : -0.02) * H]],
        strokeW * 1.05, ink
      ));
    }
  });

  reg(browsMap, 'oneup', (g) => {
    g.add(makeArcStroke(
      [[-eyeX - 0.065 * H, browY - 0.015 * H], [-eyeX + 0.065 * H, browY - 0.015 * H]],
      strokeW * 1.1, ink
    ));
    g.add(makeArcStroke([
      [eyeX - 0.065 * H, browY + 0.035 * H],
      [eyeX, browY + 0.075 * H],
      [eyeX + 0.065 * H, browY + 0.035 * H],
    ], strokeW * 1.1, ink));
  });

  // Brows "none" in film.json (eyebrows, gone):
  //   "faces": [{ "t": 0.0, "eyes": "squint", "brows": "none", "mouth": "line" }]
  reg(browsMap, 'none', () => {});

  // --- MOUTHS ---
  reg(mouthsMap, 'line', (g) => {
    g.add(makeArcStroke([[-0.07 * H, mouthY], [0.07 * H, mouthY]], strokeW * 0.95, ink));
  });

  reg(mouthsMap, 'closed', (g) => {
    g.add(makeArcStroke([[-0.055 * H, mouthY], [0.055 * H, mouthY]], strokeW * 0.9, ink));
  });

  reg(mouthsMap, 'smirk', (g) => {
    g.add(makeArcStroke([
      [-0.075 * H, mouthY - 0.01 * H],
      [0.01 * H, mouthY - 0.015 * H],
      [0.09 * H, mouthY + 0.032 * H],
    ], strokeW * 0.95, ink));
  });

  reg(mouthsMap, 'o', (g) => {
    const outer = makeCircleMesh(0.05 * H, ink);
    outer.position.set(0, mouthY, 0);
    outer.scale.set(0.85, 1.15, 1);
    g.add(outer);
  });

  reg(mouthsMap, 'openshout', (g) => {
    const dPts = [];
    const w = 0.14 * H;
    const h = 0.13 * H;
    dPts.push([-w, mouthY + 0.045 * H]);
    dPts.push([w, mouthY + 0.045 * H]);
    for (let i = 0; i <= 10; i++) {
      const a = -(i / 10) * Math.PI;
      dPts.push([Math.cos(a) * w, mouthY + 0.045 * H + Math.sin(a) * h]);
    }
    g.add(makeFilledShape(dPts, ink, 0));
    const tonguePts = [];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      tonguePts.push([Math.cos(a) * 0.075 * H, mouthY - 0.065 * H + Math.sin(a) * 0.045 * H]);
    }
    g.add(makeFilledShape(tonguePts, tongueColor, 0.0005));
  });

  reg(mouthsMap, 'grinteeth', (g) => {
    const w = 0.145 * H;
    const topY = mouthY + 0.04 * H;
    const botY = mouthY - 0.055 * H;
    const outlinePts = [
      [-w - 0.018 * H, topY + 0.018 * H],
      [w + 0.018 * H, topY + 0.018 * H],
      [w + 0.01 * H, botY - 0.018 * H],
      [-w - 0.01 * H, botY - 0.018 * H],
    ];
    g.add(makeFilledShape(outlinePts, ink, 0));
    const teethPts = [
      [-w, topY],
      [w, topY],
      [w * 0.92, botY],
      [-w * 0.92, botY],
    ];
    g.add(makeFilledShape(teethPts, white, 0.0004));
    for (const tx of [-0.075 * H, 0, 0.075 * H]) {
      g.add(makeArcStroke([[tx, topY], [tx, botY]], strokeW * 0.55, ink, 0.0008));
    }
  });

  reg(mouthsMap, 'grimace', (g) => {
    const w = 0.15 * H;
    const topY = mouthY + 0.032 * H;
    const botY = mouthY - 0.038 * H;
    const outPts = [
      [-w - 0.02 * H, botY - 0.025 * H],
      [-w * 0.5, topY + 0.02 * H],
      [w * 0.5, topY + 0.02 * H],
      [w + 0.02 * H, botY - 0.025 * H],
      [w * 0.6, botY - 0.018 * H],
      [-w * 0.6, botY - 0.018 * H],
    ];
    g.add(makeFilledShape(outPts, ink, 0));
    const inPts = [
      [-w * 0.92, botY],
      [-w * 0.45, topY],
      [w * 0.45, topY],
      [w * 0.92, botY],
    ];
    g.add(makeFilledShape(inPts, white, 0.0004));
    for (const tx of [-0.065 * H, 0, 0.065 * H]) {
      g.add(makeArcStroke([[tx, topY], [tx, botY]], strokeW * 0.55, ink, 0.0008));
    }
  });

  reg(mouthsMap, 'talka', (g) => {
    const dPts = [[-0.10 * H, mouthY + 0.035 * H], [0.10 * H, mouthY + 0.035 * H]];
    for (let i = 0; i <= 8; i++) {
      const a = -(i / 8) * Math.PI;
      dPts.push([Math.cos(a) * 0.10 * H, mouthY + 0.035 * H + Math.sin(a) * 0.095 * H]);
    }
    g.add(makeFilledShape(dPts, ink, 0));
    const tPts = [];
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI;
      tPts.push([Math.cos(a) * 0.055 * H, mouthY - 0.05 * H + Math.sin(a) * 0.03 * H]);
    }
    g.add(makeFilledShape(tPts, tongueColor, 0.0005));
  });

  reg(mouthsMap, 'talke', (g) => {
    const oPts = [
      [-0.11 * H, mouthY + 0.03 * H],
      [0.11 * H, mouthY + 0.03 * H],
      [0.10 * H, mouthY - 0.04 * H],
      [-0.10 * H, mouthY - 0.04 * H],
    ];
    g.add(makeFilledShape(oPts, ink, 0));
    g.add(makeFilledShape([
      [-0.085 * H, mouthY + 0.025 * H],
      [0.085 * H, mouthY + 0.025 * H],
      [0.085 * H, mouthY + 0.003 * H],
      [-0.085 * H, mouthY + 0.003 * H],
    ], white, 0.0005));
  });

  reg(mouthsMap, 'talko', (g) => {
    const m = makeCircleMesh(0.062 * H, ink);
    m.position.set(0, mouthY - 0.005 * H, 0);
    m.scale.set(0.85, 1.15, 1);
    g.add(m);
  });

  // --- EXTRAS ---
  reg(extrasMap, 'blush', (g) => {
    for (const s of [-1, 1]) {
      const m = makeCircleMesh(0.055 * H, 0xf29aa4, -0.0005);
      m.position.set(s * 0.27 * H, -0.05 * H, -0.0005);
      m.scale.set(1.3, 0.72, 1);
      g.add(m);
    }
  });

  const sweatGroup = new THREE.Group();
  sweatGroup.visible = false;
  const dropOut = makeFilledShape([
    [0, 0.075 * H],
    [0.045 * H, 0],
    [0.032 * H, -0.048 * H],
    [0, -0.06 * H],
    [-0.032 * H, -0.048 * H],
    [-0.045 * H, 0],
  ], ink, 0.001);
  const dropFill = makeFilledShape([
    [0, 0.055 * H],
    [0.03 * H, 0],
    [0.02 * H, -0.034 * H],
    [0, -0.043 * H],
    [-0.02 * H, -0.034 * H],
    [-0.03 * H, 0],
  ], 0x7ec8f2, 0.0014);
  sweatGroup.add(dropOut, dropFill);
  root.add(sweatGroup);
  extrasMap.sweatdrop = sweatGroup;

  reg(extrasMap, 'moustachecurl', (g) => {
    const my = mouthY + 0.075 * H;
    const ptsOut = [
      [-0.24 * H, my + 0.02 * H],
      [-0.14 * H, my - 0.045 * H],
      [0, my + 0.038 * H],
      [0.14 * H, my - 0.045 * H],
      [0.24 * H, my + 0.02 * H],
      [0.21 * H, my + 0.06 * H],
      [0.13 * H, my + 0.015 * H],
      [0, my + 0.068 * H],
      [-0.13 * H, my + 0.015 * H],
      [-0.21 * H, my + 0.06 * H],
    ];
    g.add(makeFilledShape(ptsOut, ink, 0.0012));
    const ptsIn = [
      [-0.21 * H, my + 0.025 * H],
      [-0.13 * H, my - 0.025 * H],
      [0, my + 0.046 * H],
      [0.13 * H, my - 0.025 * H],
      [0.21 * H, my + 0.025 * H],
      [0.13 * H, my + 0.02 * H],
      [0, my + 0.054 * H],
      [-0.13 * H, my + 0.02 * H],
    ];
    g.add(makeFilledShape(ptsIn, 0x8a6230, 0.0016));
  });

  const sunsetTex = buildSunsetTexture();
  reg(extrasMap, 'sunglasses', (g) => {
    const lensMat = new THREE.MeshBasicMaterial({
      map: sunsetTex,
      toneMapped: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2.5,
      polygonOffsetUnits: -2.5,
    });
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const frame = makeFilledShape([
        [cx - 0.115 * H, eyeY + 0.065 * H],
        [cx + 0.115 * H, eyeY + 0.065 * H],
        [cx + 0.095 * H, eyeY - 0.065 * H],
        [cx - 0.095 * H, eyeY - 0.065 * H],
      ], ink, 0.0015);
      g.add(frame);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.16 * H, 0.095 * H), lensMat);
      lens.position.set(cx, eyeY, 0.0019);
      g.add(lens);
    }
    g.add(makeArcStroke([[-0.06 * H, eyeY + 0.045 * H], [0.06 * H, eyeY + 0.045 * H]], strokeW * 0.9, ink, 0.0018));
  });

  reg(extrasMap, 'walrusmoustache', (g) => {
    const my = mouthY + 0.055 * H;
    const ptsOut = [
      [-0.25 * H, my - 0.075 * H],
      [-0.20 * H, my - 0.105 * H],
      [-0.08 * H, my - 0.065 * H],
      [0, my - 0.045 * H],
      [0.08 * H, my - 0.065 * H],
      [0.20 * H, my - 0.105 * H],
      [0.25 * H, my - 0.075 * H],
      [0.21 * H, my + 0.035 * H],
      [0.09 * H, my + 0.075 * H],
      [0, my + 0.055 * H],
      [-0.09 * H, my + 0.075 * H],
      [-0.21 * H, my + 0.035 * H],
    ];
    g.add(makeFilledShape(ptsOut, ink, 0.0012));
    const ptsIn = [
      [-0.22 * H, my - 0.065 * H],
      [-0.18 * H, my - 0.085 * H],
      [-0.07 * H, my - 0.05 * H],
      [0, my - 0.03 * H],
      [0.07 * H, my - 0.05 * H],
      [0.18 * H, my - 0.085 * H],
      [0.22 * H, my - 0.065 * H],
      [0.18 * H, my + 0.025 * H],
      [0.08 * H, my + 0.055 * H],
      [0, my + 0.04 * H],
      [-0.08 * H, my + 0.055 * H],
      [-0.18 * H, my + 0.025 * H],
    ];
    g.add(makeFilledShape(ptsIn, 0x7a5c3a, 0.0016));
  });

  reg(extrasMap, 'roundglasses', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const ringGeo = new THREE.RingGeometry(0.074 * H, 0.092 * H, 24);
      const ring = new THREE.Mesh(ringGeo, makeInkMaterial(ink, { offsetFactor: -2.5, offsetUnits: -2.5 }));
      ring.position.set(cx, eyeY, 0.0016);
      g.add(ring);
    }
    g.add(makeArcStroke(
      [[-eyeX + 0.082 * H, eyeY + 0.01 * H], [0, eyeY + 0.025 * H], [eyeX - 0.082 * H, eyeY + 0.01 * H]],
      strokeW * 0.65, ink, 0.0017
    ));
    g.add(makeArcStroke([[-0.46 * H, eyeY + 0.01 * H], [-eyeX - 0.082 * H, eyeY + 0.01 * H]], strokeW * 0.55, ink, 0.0016));
    g.add(makeArcStroke([[eyeX + 0.082 * H, eyeY + 0.01 * H], [0.46 * H, eyeY + 0.01 * H]], strokeW * 0.55, ink, 0.0016));
  });

  reg(extrasMap, 'beard', (g) => {
    // Full white beard from chin to ears (behind mouth z=0, in front of head)
    const beardOut = [
      [-0.47 * H, 0.02 * H],
      [-0.46 * H, -0.18 * H],
      [-0.36 * H, -0.38 * H],
      [-0.18 * H, -0.51 * H],
      [0, -0.55 * H],
      [0.18 * H, -0.51 * H],
      [0.36 * H, -0.38 * H],
      [0.46 * H, -0.18 * H],
      [0.47 * H, 0.02 * H],
      [0.40 * H, 0.01 * H],
      [0.34 * H, -0.10 * H],
      [0.18 * H, -0.15 * H],
      [0, -0.12 * H],
      [-0.18 * H, -0.15 * H],
      [-0.34 * H, -0.10 * H],
      [-0.40 * H, 0.01 * H],
    ];
    g.add(makeFilledShape(beardOut.map(([x, y], i) => [x * 1.12, (i >= 10 && i <= 14 ? y - 0.13 * H : y) * 1.08]), ink, 0.0006));
    const beardIn = [
      [-0.44 * H, 0.005 * H],
      [-0.43 * H, -0.17 * H],
      [-0.33 * H, -0.35 * H],
      [-0.16 * H, -0.48 * H],
      [0, -0.52 * H],
      [0.16 * H, -0.48 * H],
      [0.33 * H, -0.35 * H],
      [0.43 * H, -0.17 * H],
      [0.44 * H, 0.005 * H],
      [0.39 * H, -0.01 * H],
      [0.32 * H, -0.12 * H],
      [0.17 * H, -0.165 * H],
      [0, -0.135 * H],
      [-0.17 * H, -0.165 * H],
      [-0.32 * H, -0.12 * H],
      [-0.39 * H, -0.01 * H],
    ];
    g.add(makeFilledShape(beardIn.map(([x, y], i) => [x * 1.12, (i >= 10 && i <= 14 ? y - 0.13 * H : y) * 1.08]), 0xd6d2c8, 0.0009));

    // White moustache above the mouth
    const my = mouthY + 0.055 * H;
    const mustOut = [
      [-0.24 * H, my - 0.065 * H],
      [-0.18 * H, my - 0.095 * H],
      [-0.07 * H, my - 0.055 * H],
      [0, my - 0.038 * H],
      [0.07 * H, my - 0.055 * H],
      [0.18 * H, my - 0.095 * H],
      [0.24 * H, my - 0.065 * H],
      [0.20 * H, my + 0.035 * H],
      [0.08 * H, my + 0.070 * H],
      [0, my + 0.050 * H],
      [-0.08 * H, my + 0.070 * H],
      [-0.20 * H, my + 0.035 * H],
    ];
    g.add(makeFilledShape(mustOut, ink, 0.0012));
    const mustIn = [
      [-0.21 * H, my - 0.055 * H],
      [-0.16 * H, my - 0.078 * H],
      [-0.06 * H, my - 0.042 * H],
      [0, my - 0.025 * H],
      [0.06 * H, my - 0.042 * H],
      [0.16 * H, my - 0.078 * H],
      [0.21 * H, my - 0.055 * H],
      [0.17 * H, my + 0.025 * H],
      [0.07 * H, my + 0.052 * H],
      [0, my + 0.038 * H],
      [-0.07 * H, my + 0.052 * H],
      [-0.17 * H, my + 0.025 * H],
    ];
    g.add(makeFilledShape(mustIn, white, 0.0016));
  });

  reg(extrasMap, 'toothbrush', (g) => {
    const my = mouthY + 0.058 * H;
    const pts = [
      [-0.056 * H, my],
      [0.056 * H, my],
      [0.050 * H, my + 0.060 * H],
      [-0.050 * H, my + 0.060 * H],
    ];
    g.add(makeFilledShape(pts, ink, 0.0014));
  });

  // Timed rage in film.json: include "rage" in an actor's face key extras array (off by default when omitted):
  //   "faces": [
  //     { "t": 0.0, "eyes": "wide", "brows": "angryv", "mouth": "openshout", "extras": ["toothbrush"] },
  //     { "t": 1.0, "eyes": "wide", "brows": "angryv", "mouth": "openshout", "extras": ["toothbrush", "rage"] }
  //   ]
  // When active, Character.js sets the whole head fill to #7a3fb0 and faces.js shows two red anger veins at the upper temples.
  reg(extrasMap, 'rage', (g) => {
    const veinColor = 0xe03030;
    const veinW = strokeW * 0.72;
    for (const s of [-1, 1]) {
      const cx = s * 0.31 * H;
      const cy = 0.19 * H;
      g.add(makeArcStroke([[cx - 0.038 * H, cy + 0.012 * H], [cx - 0.014 * H, cy + 0.014 * H], [cx - 0.012 * H, cy + 0.038 * H]], veinW, veinColor, 0.0016));
      g.add(makeArcStroke([[cx + 0.012 * H, cy + 0.038 * H], [cx + 0.014 * H, cy + 0.014 * H], [cx + 0.038 * H, cy + 0.012 * H]], veinW, veinColor, 0.0016));
      g.add(makeArcStroke([[cx + 0.038 * H, cy - 0.012 * H], [cx + 0.014 * H, cy - 0.014 * H], [cx + 0.012 * H, cy - 0.038 * H]], veinW, veinColor, 0.0016));
      g.add(makeArcStroke([[cx - 0.012 * H, cy - 0.038 * H], [cx - 0.014 * H, cy - 0.014 * H], [cx - 0.038 * H, cy - 0.012 * H]], veinW, veinColor, 0.0016));
    }
  });

  // Timed singed in film.json: include "singed" in an actor's face key extras array (off by default when omitted):
  //   "faces": [
  //     { "t": 0.0, "eyes": "wide", "brows": "none", "mouth": "openshout", "extras": ["singed"] }
  //   ]
  reg(extrasMap, 'singed', (g) => {
    const sootMat = makeInkMaterial(0x2b2523, {
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
      offsetFactor: -1.6,
      offsetUnits: -1.6,
    });
    const sootPts = [
      // Left cheek smudge
      [[-0.33 * H, -0.09 * H], [-0.24 * H, -0.12 * H], [-0.18 * H, -0.07 * H], [-0.22 * H, -0.02 * H], [-0.31 * H, -0.04 * H]],
      // Right cheek smudge
      [[0.19 * H, -0.07 * H], [0.27 * H, -0.12 * H], [0.35 * H, -0.08 * H], [0.32 * H, -0.02 * H], [0.22 * H, -0.03 * H]],
      // Forehead smudges (above brows, below hat brim)
      [[-0.18 * H, 0.20 * H], [-0.05 * H, 0.18 * H], [-0.03 * H, 0.26 * H], [-0.15 * H, 0.28 * H]],
      [[0.06 * H, 0.22 * H], [0.21 * H, 0.20 * H], [0.23 * H, 0.27 * H], [0.09 * H, 0.29 * H]],
    ];
    for (const pts of sootPts) {
      const shape = new THREE.Shape();
      shape.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
      shape.closePath();
      const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), sootMat);
      m.position.z = -0.0004;
      g.add(m);
    }
    const speckCoords = [
      [-0.30 * H, -0.14 * H, 0.015 * H],
      [0.29 * H, -0.14 * H, 0.014 * H],
      [-0.08 * H, 0.29 * H, 0.016 * H],
      [0.14 * H, 0.30 * H, 0.013 * H],
    ];
    for (const [sx, sy, sr] of speckCoords) {
      const sp = new THREE.Mesh(new THREE.CircleGeometry(sr, 10), sootMat);
      sp.position.set(sx, sy, -0.0003);
      g.add(sp);
    }
    // Frazzled hair spikes around temples & upper sides (visible with or without rangerhat)
    const spikeColor = 0x1e1815;
    const spikes = [
      [[-0.46 * H, 0.14 * H], [-0.59 * H, 0.19 * H], [-0.47 * H, 0.21 * H]],
      [[-0.44 * H, 0.24 * H], [-0.58 * H, 0.32 * H], [-0.42 * H, 0.31 * H]],
      [[-0.36 * H, 0.35 * H], [-0.46 * H, 0.48 * H], [-0.30 * H, 0.40 * H]],
      [[0.46 * H, 0.14 * H], [0.59 * H, 0.19 * H], [0.47 * H, 0.21 * H]],
      [[0.44 * H, 0.24 * H], [0.58 * H, 0.32 * H], [0.42 * H, 0.31 * H]],
      [[0.36 * H, 0.35 * H], [0.46 * H, 0.48 * H], [0.30 * H, 0.40 * H]],
    ];
    for (const pts of spikes) {
      g.add(makeFilledShape(pts, spikeColor, 0.0005));
    }
  });

  // Timed onfire in film.json: include "onfire" in an actor's face key extras array (off by default when omitted):
  //   "faces": [
  //     { "t": 0.0, "eyes": "dot", "brows": "flat", "mouth": "line" },
  //     { "t": 1.0, "eyes": "wide", "brows": "worried", "mouth": "o", "extras": ["onfire"] }
  //   ]
  // Without a hat, 5 flickering flames sit on top of the head (~1/3 head height, readable at WS).
  // With a hat (e.g. rangerhat), flames rise around the crown and from under the brim, keeping eyes clear at CU.
  const onfireGroup = new THREE.Group();
  onfireGroup.visible = false;
  const bareFlamesGroup = new THREE.Group();
  const hatFlamesGroup = new THREE.Group();
  const onfireSmokeGroup = new THREE.Group();
  onfireGroup.add(bareFlamesGroup, hatFlamesGroup, onfireSmokeGroup);
  root.add(onfireGroup);
  extrasMap.onfire = onfireGroup;

  // flat unlit fills: lit gloss on these flat shapes rendered dark brown
  const flameOuterMat = makeInkMaterial(0xff6a1a, { offsetFactor: -2.1, offsetUnits: -2.1 });
  const flameInnerMat = makeInkMaterial(0xffe14a, { offsetFactor: -2.3, offsetUnits: -2.3 });
  const flameInkMat = makeInkMaterial(ink, { offsetFactor: -2, offsetUnits: -2 });

  function buildFlameTongue(w, h) {
    const fg = new THREE.Group();
    const makeTeardrop = (sw, sh) => {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.bezierCurveTo(-sw * 0.65, sh * 0.06, -sw * 0.55, sh * 0.52, 0, sh);
      s.bezierCurveTo(sw * 0.55, sh * 0.52, sw * 0.65, sh * 0.06, 0, 0);
      return new THREE.ShapeGeometry(s, 10);
    };
    const outMesh = new THREE.Mesh(makeTeardrop(w * 1.24, h * 1.08), flameInkMat);
    outMesh.position.set(0, -h * 0.03, -0.0002);
    const outerMesh = new THREE.Mesh(makeTeardrop(w, h), flameOuterMat);
    outerMesh.position.z = 0;
    const innerMesh = new THREE.Mesh(makeTeardrop(w * 0.54, h * 0.62), flameInnerMat);
    innerMesh.position.set(0, h * 0.06, 0.0003);
    fg.add(outMesh, outerMesh, innerMesh);
    return fg;
  }

  const bareFlameSpecs = [
    [-0.25, 0.37, 0.16, 0.31, 0.28],
    [-0.12, 0.41, 0.18, 0.37, 0.12],
    [0.00, 0.42, 0.21, 0.42, 0.00],
    [0.12, 0.41, 0.18, 0.36, -0.12],
    [0.25, 0.37, 0.16, 0.30, -0.28],
  ];
  const bareFlames = bareFlameSpecs.map(([fx, fy, fw, fh, tilt]) => {
    const mesh = buildFlameTongue(fw * 1.3 * H, fh * 1.3 * H);
    mesh.position.set(fx * H, fy * H, 0.001);
    mesh.rotation.z = tilt;
    bareFlamesGroup.add(mesh);
    return { mesh, baseTilt: tilt };
  });

  // Hat layout: 2 tongues curling out from under the brim edges (>= 0.31 H, well clear of eyes/brows)
  // plus 3 tongues rising around/above the Montana-peak crown
  const hatFlameSpecs = [
    [-0.52, 0.30, 0.24, 0.46, 0.55],
    [0.52, 0.30, 0.24, 0.46, -0.55],
    [-0.30, 0.86, 0.28, 0.58, 0.32],
    [0.00, 0.96, 0.32, 0.66, 0.00],
    [0.30, 0.86, 0.28, 0.58, -0.32],
  ];
  const hatFlames = hatFlameSpecs.map(([fx, fy, fw, fh, tilt]) => {
    const mesh = buildFlameTongue(fw * H, fh * H);
    mesh.position.set(fx * H, fy * H, 0.0012);
    mesh.rotation.z = tilt;
    hatFlamesGroup.add(mesh);
    return { mesh, baseTilt: tilt };
  });

  const onfireSmoke = [];
  for (let i = 0; i < 4; i++) {
    const puffMat = makeInkMaterial(0xa4abb3, {
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      offsetFactor: -1.5,
      offsetUnits: -1.5,
    });
    const puff = new THREE.Mesh(new THREE.CircleGeometry(0.068 * H, 12), puffMat);
    onfireSmokeGroup.add(puff);
    onfireSmoke.push({ mesh: puff, baseX: (i % 2 === 0 ? -0.06 : 0.06) * H });
  }

  // Timed sick in film.json: include "sick" in an actor's face key extras array (off by default when omitted):
  //   "faces": [{ "t": 0.0, "eyes": "dot", "brows": "worried", "mouth": "line", "extras": ["sick"] }]
  const sickGroup = new THREE.Group();
  sickGroup.visible = false;
  for (const s of [-1, 1]) {
    const cheek = makeCircleMesh(0.060 * H, 0x9cd482, -0.0005);
    cheek.position.set(s * 0.27 * H, -0.055 * H, -0.0005);
    cheek.scale.set(1.35, 0.76, 1);
    sickGroup.add(cheek);

    const cx = s * eyeX;
    const innerX = cx - s * 0.072 * H;
    const outerX = cx + s * 0.072 * H;
    const lidMask = makeFilledShape([
      [innerX, eyeY + 0.022 * H],
      [outerX, eyeY - 0.004 * H],
      [outerX, eyeY + 0.095 * H],
      [innerX, eyeY + 0.095 * H],
    ], white, 0.0009);
    sickGroup.add(lidMask);
    sickGroup.add(makeArcStroke([
      [innerX, eyeY + 0.022 * H],
      [outerX, eyeY - 0.004 * H],
    ], strokeW * 0.95, ink, 0.0012));
  }
  const sickSweat = new THREE.Group();
  const sickDropOut = makeFilledShape([
    [0, 0.068 * H],
    [0.040 * H, 0],
    [0.028 * H, -0.044 * H],
    [0, -0.055 * H],
    [-0.028 * H, -0.044 * H],
    [-0.040 * H, 0],
  ], ink, 0.0012);
  const sickDropFill = makeFilledShape([
    [0, 0.050 * H],
    [0.027 * H, 0],
    [0.018 * H, -0.030 * H],
    [0, -0.039 * H],
    [-0.018 * H, -0.030 * H],
    [-0.027 * H, 0],
  ], 0x7ec8f2, 0.0016);
  sickSweat.add(sickDropOut, sickDropFill);
  sickGroup.add(sickSweat);
  root.add(sickGroup);
  extrasMap.sick = sickGroup;

  // Timed wet in film.json: include "wet" in an actor's face key extras array (off by default when omitted):
  //   "faces": [{ "t": 0.0, "eyes": "wide", "brows": "worried", "mouth": "o", "extras": ["wet"] }]
  const wetGroup = new THREE.Group();
  wetGroup.visible = false;
  const shineColor = 0xe6f4ff;
  wetGroup.add(makeArcStroke([
    [-0.36 * H, 0.30 * H],
    [-0.24 * H, 0.38 * H],
    [-0.10 * H, 0.41 * H],
  ], strokeW * 1.15, shineColor, 0.0012));
  wetGroup.add(makeArcStroke([
    [0.14 * H, 0.40 * H],
    [0.27 * H, 0.36 * H],
    [0.37 * H, 0.28 * H],
  ], strokeW * 0.95, shineColor, 0.0012));
  const wetStreams = [
    { x: -0.49 * H, y0: 0.12 * H, dist: 0.56 * H, speed: 1.05, phase: 0.0 },
    { x: 0.49 * H, y0: 0.08 * H, dist: 0.56 * H, speed: 1.15, phase: 0.35 },
    { x: -0.26 * H, y0: -0.40 * H, dist: 0.46 * H, speed: 0.95, phase: 0.62 },
    { x: 0.24 * H, y0: -0.42 * H, dist: 0.46 * H, speed: 1.10, phase: 0.18 },
    { x: 0.00 * H, y0: -0.45 * H, dist: 0.44 * H, speed: 1.25, phase: 0.78 },
  ];
  const wetDrops = [];
  for (let i = 0; i < wetStreams.length; i++) {
    const dg = new THREE.Group();
    const dOut = makeFilledShape([
      [0, 0.056 * H],
      [0.032 * H, 0],
      [0.022 * H, -0.036 * H],
      [0, -0.045 * H],
      [-0.022 * H, -0.036 * H],
      [-0.032 * H, 0],
    ], ink, 0.0012);
    const dFill = makeFilledShape([
      [0, 0.040 * H],
      [0.020 * H, 0],
      [0.014 * H, -0.024 * H],
      [0, -0.031 * H],
      [-0.014 * H, -0.024 * H],
      [-0.020 * H, 0],
    ], i % 2 === 0 ? 0x64c8f5 : 0x9ce2ff, 0.0016);
    dg.add(dOut, dFill);
    wetGroup.add(dg);
    wetDrops.push({ group: dg, stream: wetStreams[i] });
  }
  root.add(wetGroup);
  extrasMap.wet = wetGroup;

  function setGroup(map, key, fallback) {
    const k = normKey(key);
    const chosen = map[k] ? k : fallback;
    for (const name of Object.keys(map)) {
      map[name].visible = name === chosen;
    }
  }

  function apply(faceSpec = {}, persistentExtras = [], frame = 0, ctx = {}) {
    setGroup(eyesMap, faceSpec.eyes, 'dot');
    setGroup(browsMap, faceSpec.brows, 'flat');
    setGroup(mouthsMap, faceSpec.mouth, 'line');

    const activeExtras = new Set([
      ...(Array.isArray(persistentExtras) ? persistentExtras.map(normKey) : []),
      ...(Array.isArray(faceSpec.extras) ? faceSpec.extras.map(normKey) : []),
    ]);
    for (const name of Object.keys(extrasMap)) {
      // Alias mustache -> moustachecurl
      const match = activeExtras.has(name) || (name === 'moustachecurl' && activeExtras.has('mustache'));
      extrasMap[name].visible = match;
    }
    if (extrasMap.sweatdrop.visible) {
      const slide = (frame % 15) * 0.006 * H;
      extrasMap.sweatdrop.position.set(0.35 * H, 0.22 * H - slide, 0);
    }
    if (extrasMap.sick.visible) {
      const slide = (frame % 18) * 0.0045 * H;
      sickSweat.position.set(0.35 * H, 0.21 * H - slide, 0);
    }
    if (extrasMap.wet.visible) {
      const t = frame / 30;
      for (let i = 0; i < wetDrops.length; i++) {
        const { group: dg, stream } = wetDrops[i];
        const u = ((t * stream.speed + stream.phase) % 1 + 1) % 1;
        dg.position.set(stream.x, stream.y0 - (u * u * 0.65 + u * 0.35) * stream.dist, 0);
        const sc = 0.55 + Math.sin(u * Math.PI) * 0.55;
        dg.scale.set(sc, sc * (1.0 + u * 0.25), 1);
      }
    }
    if (extrasMap.onfire.visible) {
      const hasHat = Boolean(ctx.hasHat);
      bareFlamesGroup.visible = !hasHat;
      hatFlamesGroup.visible = hasHat;
      const t = frame / 30;
      const activeFlames = hasHat ? hatFlames : bareFlames;
      for (let i = 0; i < activeFlames.length; i++) {
        const f = activeFlames[i];
        const p = t * 14.0 + i * 1.73;
        const sx = 0.90 + 0.14 * Math.cos(p * 1.27);
        const sy = 0.84 + 0.24 * Math.sin(p) + 0.10 * Math.cos(p * 1.81);
        f.mesh.scale.set(sx, sy, 1);
        f.mesh.rotation.z = f.baseTilt + 0.11 * Math.sin(p * 0.93 + i);
      }
      const smokeBaseY = hasHat ? 1.05 * H : 0.72 * H;
      for (let i = 0; i < onfireSmoke.length; i++) {
        const sp = onfireSmoke[i];
        const u = ((t * 0.9 + i * 0.25) % 1 + 1) % 1;
        sp.mesh.position.set(
          sp.baseX + Math.sin(u * Math.PI * 2 + t * 2.4 + i * 1.3) * 0.07 * H,
          smokeBaseY + u * 0.48 * H,
          0.0005
        );
        const sc = 0.55 + u * 0.75;
        sp.mesh.scale.set(sc, sc * 1.15, 1);
        sp.mesh.material.opacity = Math.sin(u * Math.PI) * 0.52;
      }
    }
  }

  function dispose() {
    sunsetTex.dispose();
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose?.();
        obj.material?.dispose?.();
      }
    });
  }

  return { group: root, apply, dispose };
}

export function talkMouthAt(id, startFrame, endFrame, frame) {
  if (frame < startFrame || frame > endFrame) return null;
  const r = rng(`talk:${id}`);
  let curFrame = startFrame;
  let prevIdx = -1;
  let chosen = TALK_SHAPES[0];

  while (curFrame <= frame) {
    const hold = 1 + Math.floor(r() * 3); // 1 to 3 frames
    let idx = Math.floor(r() * TALK_SHAPES.length);
    if (idx === prevIdx) {
      idx = (idx + 1) % TALK_SHAPES.length;
    }
    prevIdx = idx;
    chosen = TALK_SHAPES[idx];
    if (frame < curFrame + hold) {
      return chosen;
    }
    curFrame += hold;
  }
  return chosen;
}
