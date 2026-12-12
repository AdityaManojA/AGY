import * as THREE from 'three';
import { rng } from '../core/time.js';
import { gloss } from '../materials/gloss.js';
import { OUTLINE_COLOR, HEAD_BASE_COLOR, makeInkMaterial, buildHeadContour, shapeGeometryFromContour } from './shapes.js';

/**
 * Face expressions, features & presets (`src/characters/faces.js`).
 *
 * Expression presets (`"expr": "<name>"` in film.json face keys; explicit
 * `eyes`, `brows`, `mouth`, or `extras` in the same key override the preset):
 *
 *   preset      | eyes       | brows   | mouth    | extras
 *   ------------|------------|---------|----------|---------------------
 *   shocked     | shock      | raised  | gasp     | []
 *   scared      | wide       | worried | wobble   | ["sweatdrop"]
 *   pale        | wide       | worried | wobble   | ["pale", "sweatbig"]
 *   angry       | angry      | angryv  | frown    | []
 *   furious     | angry      | furious | clench   | ["redface", "anger"]
 *   smug        | smug       | oneup   | smirk    | []
 *   proud       | happy      | raised  | smirk    | ["sparkle"]
 *   sad         | sad        | sad     | frown    | []
 *   crying      | tears      | sad     | wobble   | []
 *   determined  | determined | angryv  | clench   | []
 *   laughing    | happy      | raised  | bigsmile | ["blush"]
 *   asleep      | sleep      | none    | closed   | ["zzz"]
 *   dizzy       | dizzy      | worried | wobble   | []
 *   confused    | side       | oneup   | o        | []
 *   relieved    | happy      | worried | smirk    | ["sweatdrop"]
 */

const TALK_SHAPES = ['talkA', 'talkE', 'talkO', 'closed'];

export const EXPRESSION_PRESETS = {
  shocked:    { eyes: 'shock',      brows: 'raised',  mouth: 'gasp',     extras: [] },
  scared:     { eyes: 'wide',       brows: 'worried', mouth: 'wobble',   extras: ['sweatdrop'] },
  pale:       { eyes: 'wide',       brows: 'worried', mouth: 'wobble',   extras: ['pale', 'sweatbig'] },
  angry:      { eyes: 'angry',      brows: 'angryv',  mouth: 'frown',    extras: [] },
  furious:    { eyes: 'angry',      brows: 'furious', mouth: 'clench',   extras: ['redface', 'anger'] },
  smug:       { eyes: 'smug',       brows: 'oneup',   mouth: 'smirk',    extras: [] },
  proud:      { eyes: 'happy',      brows: 'raised',  mouth: 'smirk',    extras: ['sparkle'] },
  sad:        { eyes: 'sad',        brows: 'sad',     mouth: 'frown',    extras: [] },
  crying:     { eyes: 'tears',      brows: 'sad',     mouth: 'wobble',   extras: [] },
  determined: { eyes: 'determined', brows: 'angryv',  mouth: 'clench',   extras: [] },
  laughing:   { eyes: 'happy',      brows: 'raised',  mouth: 'bigsmile', extras: ['blush'] },
  asleep:     { eyes: 'sleep',      brows: 'none',    mouth: 'closed',   extras: ['zzz'] },
  dizzy:      { eyes: 'dizzy',      brows: 'worried', mouth: 'wobble',   extras: [] },
  confused:   { eyes: 'side',       brows: 'oneup',   mouth: 'o',        extras: [] },
  relieved:   { eyes: 'happy',      brows: 'worried', mouth: 'smirk',    extras: ['sweatdrop'] },
};

function normKey(s) {
  return String(s || '').trim().toLowerCase().replace(/[-_\s]+/g, '');
}

export function resolveFaceSpec(faceSpec = {}) {
  if (!faceSpec || typeof faceSpec !== 'object') {
    return { eyes: 'dot', brows: 'flat', mouth: 'line', extras: [] };
  }
  const exprKey = normKey(faceSpec.expr);
  const preset = exprKey ? EXPRESSION_PRESETS[exprKey] : null;
  const baseExtras = preset?.extras ? [...preset.extras] : [];
  const hasExplicitExtras = Array.isArray(faceSpec.extras);
  return {
    eyes: faceSpec.eyes ?? preset?.eyes ?? 'dot',
    brows: faceSpec.brows ?? preset?.brows ?? 'flat',
    mouth: faceSpec.mouth ?? preset?.mouth ?? 'line',
    extras: hasExplicitExtras ? [...faceSpec.extras] : baseExtras,
  };
}

function makeCircleMesh(r, color, z = 0, offset = -2, segs = 56) {
  const geo = new THREE.CircleGeometry(r, segs);
  const mesh = new THREE.Mesh(geo, makeInkMaterial(color, { offsetFactor: offset, offsetUnits: offset }));
  mesh.position.z = z;
  return mesh;
}

function makeArcStroke(pts, width, color, z = 0, offset = -2, capEnds = true) {
  const shape = new THREE.Shape();
  const left = [];
  const right = [];
  const normals = [];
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
    normals.push([nx, ny]);
    left.push([pts[i][0] + nx, pts[i][1] + ny]);
    right.push([pts[i][0] - nx, pts[i][1] - ny]);
  }
  shape.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < left.length; i++) shape.lineTo(left[i][0], left[i][1]);

  if (capEnds && pts.length >= 2) {
    const last = pts[pts.length - 1];
    const [nxEnd, nyEnd] = normals[pts.length - 1];
    const aEnd = Math.atan2(nyEnd, nxEnd);
    const capSegs = 6;
    for (let c = 1; c < capSegs; c++) {
      const a = aEnd - (c / capSegs) * Math.PI;
      shape.lineTo(last[0] + Math.cos(a) * half, last[1] + Math.sin(a) * half);
    }
  }

  for (let i = right.length - 1; i >= 0; i--) shape.lineTo(right[i][0], right[i][1]);

  if (capEnds && pts.length >= 2) {
    const first = pts[0];
    const [nxStart, nyStart] = normals[0];
    const aStart = Math.atan2(nyStart, nxStart);
    const capSegs = 6;
    for (let c = 1; c < capSegs; c++) {
      const a = aStart + Math.PI - (c / capSegs) * Math.PI;
      shape.lineTo(first[0] + Math.cos(a) * half, first[1] + Math.sin(a) * half);
    }
  }

  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  const mesh = new THREE.Mesh(geo, makeInkMaterial(color, { offsetFactor: offset, offsetUnits: offset }));
  mesh.position.z = z;
  return mesh;
}

function makeFilledShape(pts, color, z = 0, offset = -2) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    makeInkMaterial(color, { offsetFactor: offset, offsetUnits: offset })
  );
  mesh.position.z = z;
  return mesh;
}

function buildWashTexture(topRgba, midRgba, botRgba, midStop = 0.52) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0.0, topRgba);
  g.addColorStop(midStop, midRgba);
  g.addColorStop(1.0, botRgba);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
      const semiGeo = new THREE.CircleGeometry(0.044 * H, 36, Math.PI, Math.PI);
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
      const ringOut = makeCircleMesh(0.11 * H, ink, 0, -2.0);
      ringOut.position.set(s * eyeX, eyeY + 0.01 * H, 0);
      g.add(ringOut);
      const sclera = makeCircleMesh(0.088 * H, white, 0.0012, -2.8);
      sclera.position.set(s * eyeX, eyeY + 0.01 * H, 0.0012);
      g.add(sclera);
      const pupil = makeCircleMesh(0.024 * H, ink, 0.0022, -3.5);
      pupil.position.set(s * eyeX, eyeY + 0.01 * H, 0.0022);
      g.add(pupil);
    }
  });

  reg(eyesMap, 'happy', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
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
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        const x = cx + (t - 0.5) * 0.11 * H;
        const y = eyeY - Math.sin(t * Math.PI) * 0.04 * H + 0.01 * H;
        pts.push([x, y]);
      }
      g.add(makeArcStroke(pts, strokeW * 0.9, ink));
    }
  });

  reg(eyesMap, 'shock', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const cy = eyeY + 0.014 * H;
      const ringOut = makeCircleMesh(0.122 * H, ink, 0, -2.0);
      ringOut.scale.set(1.0, 1.08, 1);
      ringOut.position.set(cx, cy, 0);
      g.add(ringOut);
      const sclera = makeCircleMesh(0.099 * H, white, 0.0012, -2.8);
      sclera.scale.set(1.0, 1.08, 1);
      sclera.position.set(cx, cy, 0.0012);
      g.add(sclera);
      const pupil = makeCircleMesh(0.016 * H, ink, 0.0022, -3.5);
      pupil.position.set(cx, cy, 0.0022);
      g.add(pupil);
    }
  });

  reg(eyesMap, 'angry', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const cy = eyeY - 0.002 * H;
      const tilt = -s * 0.25;
      const semiGeo = new THREE.CircleGeometry(0.056 * H, 36, Math.PI, Math.PI);
      const eye = new THREE.Mesh(semiGeo, makeInkMaterial(ink, { offsetFactor: -2.0, offsetUnits: -2.0 }));
      eye.position.set(cx, cy, 0);
      eye.rotation.z = tilt;
      g.add(eye);
      const dx = Math.cos(tilt) * 0.068 * H;
      const dy = Math.sin(tilt) * 0.068 * H;
      g.add(makeArcStroke([[cx - dx, cy - dy], [cx + dx, cy + dy]], strokeW * 1.05, ink, 0.0008, -2.4));
    }
  });

  function addSadEyeCore(g) {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const cy = eyeY;
      const tilt = s * 0.30;
      const semiGeo = new THREE.CircleGeometry(0.052 * H, 36, Math.PI, Math.PI);
      const eye = new THREE.Mesh(semiGeo, makeInkMaterial(ink, { offsetFactor: -2.0, offsetUnits: -2.0 }));
      eye.position.set(cx, cy, 0);
      eye.rotation.z = tilt;
      g.add(eye);
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const lidPts = [];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const lx = (u - 0.5) * 0.135 * H;
        const ly = Math.sin(u * Math.PI) * 0.012 * H;
        lidPts.push([cx + lx * cosT - ly * sinT, cy + lx * sinT + ly * cosT]);
      }
      g.add(makeArcStroke(lidPts, strokeW * 0.95, ink, 0.0008, -2.4));
    }
  }

  reg(eyesMap, 'sad', (g) => {
    addSadEyeCore(g);
  });

  reg(eyesMap, 'tears', (g) => {
    addSadEyeCore(g);
    const tearBlue = 0x6ec5f5;
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const tilt = s * 0.30;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const wetPts = [];
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI + (i / 10) * Math.PI;
        const lx = Math.cos(a) * 0.058 * H;
        const ly = Math.sin(a) * 0.058 * H - 0.006 * H;
        wetPts.push([cx + lx * cosT - ly * sinT, eyeY + lx * sinT + ly * cosT]);
      }
      g.add(makeArcStroke(wetPts, strokeW * 0.72, tearBlue, 0.0012, -2.6));
      const glint = makeCircleMesh(0.010 * H, white, 0.0018, -3.0);
      glint.position.set(cx + s * 0.025 * H, eyeY - 0.044 * H, 0.0018);
      g.add(glint);
    }
    const tx = eyeX + 0.052 * H;
    const ty = eyeY - 0.088 * H;
    const dropOut = makeFilledShape([
      [tx, ty + 0.054 * H],
      [tx + 0.032 * H, ty],
      [tx + 0.022 * H, ty - 0.034 * H],
      [tx, ty - 0.044 * H],
      [tx - 0.022 * H, ty - 0.034 * H],
      [tx - 0.032 * H, ty],
    ], ink, 0.0010, -2.5);
    const dropIn = makeFilledShape([
      [tx, ty + 0.036 * H],
      [tx + 0.020 * H, ty],
      [tx + 0.014 * H, ty - 0.022 * H],
      [tx, ty - 0.028 * H],
      [tx - 0.014 * H, ty - 0.022 * H],
      [tx - 0.020 * H, ty],
    ], tearBlue, 0.0016, -2.9);
    const dropHi = makeCircleMesh(0.007 * H, white, 0.0020, -3.2);
    dropHi.position.set(tx - 0.006 * H, ty - 0.004 * H, 0.0020);
    g.add(dropOut, dropIn, dropHi);
  });

  reg(eyesMap, 'dizzy', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const cy = eyeY + 0.006 * H;
      const pts = [];
      const steps = 56;
      const turns = 2.25;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const theta = u * turns * Math.PI * 2;
        const r = (0.015 + u * 0.075) * H;
        pts.push([cx + s * Math.cos(theta) * r, cy + Math.sin(theta) * r]);
      }
      g.add(makeArcStroke(pts, strokeW * 0.52, ink, 0.0012, -2.6));
      const dot = makeCircleMesh(0.014 * H, ink, 0.0012, -2.6, 20);
      dot.position.set(cx + s * 0.014 * H, cy, 0.0012);
      g.add(dot);
    }
  });

  reg(eyesMap, 'determined', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const cy = eyeY;
      const tilt = -s * 0.08;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const rotPt = (lx, ly) => [cx + lx * cosT - ly * sinT, cy + lx * sinT + ly * cosT];
      const makeEyeContour = (pad) => {
        const pts = [];
        const hw = 0.082 * H + pad;
        const topY = 0.024 * H + pad;
        const botY = -0.052 * H - pad;
        pts.push(rotPt(-hw, topY));
        pts.push(rotPt(0, topY + 0.006 * H));
        pts.push(rotPt(hw, topY));
        for (let i = 1; i < 18; i++) {
          const a = (i / 18) * Math.PI;
          pts.push(rotPt(Math.cos(a) * hw, topY - Math.sin(a) * (topY - botY)));
        }
        return pts;
      };
      g.add(makeFilledShape(makeEyeContour(0.017 * H), ink, 0, -2.0));
      g.add(makeFilledShape(makeEyeContour(0), white, 0.0012, -2.8));
      const pupil = makeCircleMesh(0.026 * H, ink, 0.0022, -3.5);
      pupil.position.set(cx, cy - 0.010 * H, 0.0022);
      g.add(pupil);
      g.add(makeArcStroke([rotPt(-0.088 * H, 0.026 * H), rotPt(0, 0.032 * H), rotPt(0.088 * H, 0.026 * H)], strokeW * 0.95, ink, 0.0026, -3.8));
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

  reg(browsMap, 'sad', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        const lx = (u - 0.5) * 0.145 * H * -s;
        const ly = -0.026 * H + Math.pow(u, 0.85) * 0.090 * H + Math.sin(u * Math.PI) * 0.016 * H;
        pts.push([cx + lx, browY + ly]);
      }
      g.add(makeArcStroke(pts, strokeW * 1.15, ink, 0.0024, -3.5));
    }
  });

  reg(browsMap, 'furious', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      g.add(makeArcStroke(
        [
          [cx + s * 0.075 * H, browY + 0.072 * H],
          [cx - s * 0.088 * H, browY - 0.054 * H],
        ],
        strokeW * 1.78, ink, 0.0024, -3.5
      ));
    }
    for (const s of [-1, 1]) {
      g.add(makeArcStroke(
        [[s * 0.026 * H, browY - 0.012 * H], [s * 0.032 * H, browY + 0.042 * H]],
        strokeW * 0.62, ink, 0.0024, -3.5
      ));
    }
  });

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

  reg(mouthsMap, 'frown', (g) => {
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const u = i / 20;
      const x = (u - 0.5) * 0.17 * H;
      const y = mouthY - 0.028 * H + Math.sin(u * Math.PI) * 0.052 * H;
      pts.push([x, y]);
    }
    g.add(makeArcStroke(pts, strokeW * 1.05, ink, 0, -2.0));
  });

  reg(mouthsMap, 'bigsmile', (g) => {
    const w = 0.168 * H;
    const topY = mouthY + 0.056 * H;
    const h = 0.145 * H;
    const dPts = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const x = -w + u * 2 * w;
      const cornerLift = Math.pow(Math.abs(u - 0.5) * 2, 2) * 0.020 * H;
      dPts.push([x, topY - 0.006 * H + cornerLift]);
    }
    for (let i = 1; i <= 16; i++) {
      const a = -(i / 16) * Math.PI;
      dPts.push([Math.cos(a) * w, topY + Math.sin(a) * h]);
    }
    g.add(makeFilledShape(dPts, ink, 0, -2.0));

    const teethPts = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const x = -(w * 0.86) + u * (w * 1.72);
      const cornerLift = Math.pow(Math.abs(u - 0.5) * 2, 2) * 0.014 * H;
      teethPts.push([x, topY - 0.012 * H + cornerLift]);
    }
    for (let i = 10; i >= 0; i--) {
      const u = i / 10;
      const x = -(w * 0.80) + u * (w * 1.60);
      teethPts.push([x, topY - 0.036 * H]);
    }
    g.add(makeFilledShape(teethPts, white, 0.0010, -2.5));

    const tonguePts = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI;
      tonguePts.push([Math.cos(a) * 0.092 * H, topY - h * 0.84 + Math.sin(a) * 0.056 * H]);
    }
    g.add(makeFilledShape(tonguePts, tongueColor, 0.0016, -2.9));
  });

  reg(mouthsMap, 'clench', (g) => {
    const w = 0.155 * H;
    const topY = mouthY + 0.040 * H;
    const botY = mouthY - 0.042 * H;
    const outPts = [
      [-w - 0.020 * H, topY + 0.014 * H],
      [0, topY + 0.022 * H],
      [w + 0.020 * H, topY + 0.014 * H],
      [w + 0.024 * H, mouthY],
      [w + 0.016 * H, botY - 0.018 * H],
      [0, botY - 0.022 * H],
      [-w - 0.016 * H, botY - 0.018 * H],
      [-w - 0.024 * H, mouthY],
    ];
    g.add(makeFilledShape(outPts, ink, 0, -2.0));
    const teethPts = [
      [-w, topY],
      [w, topY],
      [w * 0.96, botY],
      [-w * 0.96, botY],
    ];
    g.add(makeFilledShape(teethPts, white, 0.0010, -2.5));
    g.add(makeArcStroke([[-w, mouthY], [w, mouthY]], strokeW * 0.65, ink, 0.0018, -3.0, false));
    for (const tx of [-0.088 * H, -0.029 * H, 0.029 * H, 0.088 * H]) {
      g.add(makeArcStroke([[tx, topY], [tx, botY]], strokeW * 0.50, ink, 0.0018, -3.0, false));
    }
  });

  reg(mouthsMap, 'wobble', (g) => {
    const pts = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = (u - 0.5) * 0.23 * H;
      const y = mouthY + Math.sin(u * Math.PI * 3.5 - Math.PI * 0.25) * 0.020 * H;
      pts.push([x, y]);
    }
    g.add(makeArcStroke(pts, strokeW * 0.95, ink, 0, -2.0));
  });

  reg(mouthsMap, 'gasp', (g) => {
    const cy = mouthY - 0.012 * H;
    const outer = makeCircleMesh(0.080 * H, ink, 0, -2.0);
    outer.position.set(0, cy, 0);
    outer.scale.set(0.86, 1.32, 1);
    g.add(outer);
    const inner = makeCircleMesh(0.058 * H, 0x4a1620, 0.0010, -2.5);
    inner.position.set(0, cy, 0.0010);
    inner.scale.set(0.84, 1.30, 1);
    g.add(inner);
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

  // --- NEW EXTRAS: pale, redface, anger, sweatbig, zzz, sparkle, freckles, stubble ---
  const washContour = buildHeadContour(H * 0.985, 72);

  function buildPaleWashTexture() {
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    for (let iy = 0; iy < size; iy++) {
      const yH = (iy / (size - 1) - 0.5) * 0.92;
      for (let ix = 0; ix < size; ix++) {
        const xH = ix / (size - 1) - 0.5;
        const ax = Math.abs(xH);
        const dCheek = Math.pow((ax - 0.20) / 0.185, 2) + Math.pow((yH + 0.075) / 0.105, 2);
        const aCheek = dCheek < 1 ? Math.pow(1 - dCheek, 2) * 0.56 : 0;
        const dEye = Math.pow((ax - 0.165) / 0.125, 2) + Math.pow((yH + 0.065) / 0.060, 2);
        const aEye = dEye < 1 ? Math.pow(1 - dEye, 2) * 0.42 : 0;
        const topT = Math.max(0, Math.min(1, (yH - 0.16) / 0.28));
        const aTop = topT * topT * 0.24;
        const alpha = Math.min(0.72, aCheek + aEye * (1 - aCheek) + aTop * 0.6);
        const idx = (iy * size + ix) * 4;
        data[idx] = 78;
        data[idx + 1] = 104;
        data[idx + 2] = 138;
        data[idx + 3] = Math.round(alpha * 255);
      }
    }
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  function buildStubbleWashTexture() {
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    for (let iy = 0; iy < size; iy++) {
      const yH = (iy / (size - 1) - 0.5) * 0.92;
      for (let ix = 0; ix < size; ix++) {
        const xH = ix / (size - 1) - 0.5;
        const jawRatio = Math.min(1, Math.abs(xH) / 0.40);
        const topY = -0.185 + 0.020 * jawRatio * jawRatio;
        const t = Math.max(0, Math.min(1, (topY - yH) / 0.060));
        const s = t * t * (3 - 2 * t);
        const alpha = s * 0.36;
        const idx = (iy * size + ix) * 4;
        data[idx] = 114;
        data[idx + 1] = 134;
        data[idx + 2] = 158;
        data[idx + 3] = Math.round(alpha * 255);
      }
    }
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  const paleWashTex = buildPaleWashTexture();
  const redfaceWashTex = buildWashTexture(
    'rgba(220, 56, 48, 0.0)',
    'rgba(224, 62, 52, 0.36)',
    'rgba(212, 36, 32, 0.74)',
    0.38
  );
  const stubbleWashTex = buildStubbleWashTexture();

  function makeWashMesh(tex, z, offset, planar = false) {
    const geo = shapeGeometryFromContour(washContour, !planar);
    if (planar) {
      const pos = geo.attributes.position;
      const uv = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        uv[i * 2] = 0.5 + pos.getX(i) / H;
        uv[i * 2 + 1] = 0.5 + pos.getY(i) / (0.92 * H);
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      toneMapped: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: offset,
      polygonOffsetUnits: offset,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.z = z;
    return m;
  }

  // Placed behind hair/hats (z = -0.0055 -> 0.0095 in headGroup) and ahead of headFill (0.008)
  reg(extrasMap, 'pale', (g) => {
    g.add(makeWashMesh(paleWashTex, -0.0055, -1.4, true));
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        const dx = (u - 0.5) * 0.17 * H;
        const dy = -Math.sin(u * Math.PI) * 0.022 * H;
        pts.push([cx + dx, eyeY - 0.082 * H + dy]);
      }
      const bag = makeArcStroke(pts, strokeW * 0.65, 0x627ea3, -0.001, -1.6);
      bag.material.transparent = true;
      bag.material.opacity = 0.52;
      bag.material.depthWrite = false;
      g.add(bag);
    }
  });

  reg(extrasMap, 'redface', (g) => {
    g.add(makeWashMesh(redfaceWashTex, -0.0053, -1.45));
  });

  // Cartoon cross-vein mark at the right temple, clear of hat brims (y <= 0.223 H)
  reg(extrasMap, 'anger', (g) => {
    const cx = 0.315 * H;
    const cy = 0.185 * H;
    const arms = [
      [[cx - 0.038 * H, cy + 0.012 * H], [cx - 0.013 * H, cy + 0.013 * H], [cx - 0.012 * H, cy + 0.038 * H]],
      [[cx + 0.012 * H, cy + 0.038 * H], [cx + 0.013 * H, cy + 0.013 * H], [cx + 0.038 * H, cy + 0.012 * H]],
      [[cx + 0.038 * H, cy - 0.012 * H], [cx + 0.013 * H, cy - 0.013 * H], [cx + 0.012 * H, cy - 0.038 * H]],
      [[cx - 0.012 * H, cy - 0.038 * H], [cx - 0.013 * H, cy - 0.013 * H], [cx - 0.038 * H, cy - 0.012 * H]],
    ];
    for (const pts of arms) {
      g.add(makeArcStroke(pts, strokeW * 1.12, ink, 0.0018, -3.0));
      g.add(makeArcStroke(pts, strokeW * 0.56, 0xe83232, 0.0022, -3.4));
    }
  });

  // Two large sweat drops at temples/cheeks, well below hat brims
  const sweatBigGroup = new THREE.Group();
  sweatBigGroup.visible = false;
  function buildBigDrop(scale) {
    const dg = new THREE.Group();
    const out = makeFilledShape([
      [0, 0.088 * H],
      [0.052 * H, 0],
      [0.038 * H, -0.056 * H],
      [0, -0.072 * H],
      [-0.038 * H, -0.056 * H],
      [-0.052 * H, 0],
    ], ink, 0.0014, -2.6);
    const fill = makeFilledShape([
      [0, 0.064 * H],
      [0.036 * H, 0],
      [0.025 * H, -0.040 * H],
      [0, -0.052 * H],
      [-0.025 * H, -0.040 * H],
      [-0.036 * H, 0],
    ], 0x6ec7f5, 0.0018, -3.0);
    const glint = makeCircleMesh(0.010 * H, white, 0.0022, -3.4, 16);
    glint.position.set(-0.012 * H, -0.012 * H, 0.0022);
    dg.add(out, fill, glint);
    dg.scale.setScalar(scale);
    return dg;
  }
  const bigDropR = buildBigDrop(1.08);
  const bigDropL = buildBigDrop(0.86);
  sweatBigGroup.add(bigDropR, bigDropL);
  root.add(sweatBigGroup);
  extrasMap.sweatbig = sweatBigGroup;

  // Three small Zs floating up and drifting deterministically from frame time
  const zzzGroup = new THREE.Group();
  zzzGroup.visible = false;
  const zMeshes = [];
  for (let i = 0; i < 3; i++) {
    const zg = new THREE.Group();
    const zw = 0.038 * H;
    const zh = 0.046 * H;
    const zSegs = [
      [[-zw, zh], [zw, zh]],
      [[zw, zh], [-zw, -zh]],
      [[-zw, -zh], [zw, -zh]],
    ];
    for (const seg of zSegs) {
      zg.add(makeArcStroke(seg, strokeW * 1.15, ink, 0.0014, -2.6));
      zg.add(makeArcStroke(seg, strokeW * 0.56, 0xf2f7ff, 0.0020, -3.2));
    }
    zzzGroup.add(zg);
    zMeshes.push(zg);
  }
  root.add(zzzGroup);
  extrasMap.zzz = zzzGroup;

  // Two small 4-point stars beside the head for pride/smugness, clear of hats and frame edges
  const sparkleGroup = new THREE.Group();
  sparkleGroup.visible = false;
  function buildStar(outerR, innerR) {
    const sg = new THREE.Group();
    const makeStarPts = (rOut, rIn) => {
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
        const r = i % 2 === 0 ? rOut : rIn;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      return pts;
    };
    sg.add(makeFilledShape(makeStarPts(outerR, innerR), ink, 0.0012, -2.4));
    sg.add(makeFilledShape(makeStarPts(outerR * 0.78, innerR * 0.72), 0xffd94a, 0.0018, -3.0));
    return sg;
  }
  const sparkleStars = [
    { mesh: buildStar(0.082 * H, 0.022 * H), x: 0.58 * H, y: 0.15 * H },
    { mesh: buildStar(0.064 * H, 0.017 * H), x: -0.57 * H, y: 0.05 * H },
  ];
  for (const s of sparkleStars) {
    s.mesh.position.set(s.x, s.y, 0);
    sparkleGroup.add(s.mesh);
  }
  root.add(sparkleGroup);
  extrasMap.sparkle = sparkleGroup;

  // Freckles across both cheeks
  reg(extrasMap, 'freckles', (g) => {
    const freckleColor = 0xc06830;
    const cluster = [
      [0, 0, 0.013],
      [0.048, 0.017, 0.011],
      [-0.044, 0.012, 0.010],
      [0.025, -0.024, 0.012],
      [-0.030, -0.020, 0.010],
    ];
    for (const s of [-1, 1]) {
      const cx = s * 0.255 * H;
      const cy = -0.068 * H;
      for (const [ox, oy, r] of cluster) {
        const dot = makeCircleMesh(r * H, freckleColor, -0.0002, -2.1, 16);
        dot.position.set(cx + s * ox * H, cy + oy * H, -0.0002);
        g.add(dot);
      }
    }
  });

  // Lower-third jaw & chin blue-grey stubble shadow + closely packed fine dark-grey dashes
  reg(extrasMap, 'stubble', (g) => {
    g.add(makeWashMesh(stubbleWashTex, -0.0006, -1.7, true));

    const r = rng('stubble');
    const positions = [];
    const indices = [];
    let vertOffset = 0;

    const dx = 0.038;
    const dy = 0.030;
    let row = 0;
    for (let y = -0.415; y <= -0.175; y += dy) {
      const xShift = (row % 2) * (dx * 0.5);
      row++;
      for (let x = -0.43 + xShift; x <= 0.43; x += dx) {
        const px = x + (r() - 0.5) * 0.015;
        const py = y + (r() - 0.5) * 0.011;
        if ((px / 0.445) * (px / 0.445) + (py / 0.415) * (py / 0.415) > 1.0) continue;
        const jawRatio = Math.min(1, Math.abs(px) / 0.38);
        const topLimit = -0.192 + 0.020 * jawRatio * jawRatio;
        if (py > topLimit) continue;
        if (Math.abs(px) < 0.095 && py > -0.215) continue;

        const halfLen = (0.0055 + r() * 0.0025) * H;
        const halfWid = 0.0018 * H;
        const ang = Math.PI * 0.5 - px * 0.55 + (r() - 0.5) * 0.24;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const cx = px * H;
        const cy = py * H;

        const corners = [
          [-halfLen, -halfWid],
          [halfLen, -halfWid],
          [halfLen, halfWid],
          [-halfLen, halfWid],
        ];
        for (const [lx, ly] of corners) {
          positions.push(cx + lx * ca - ly * sa, cy + lx * sa + ly * ca, 0);
        }
        indices.push(vertOffset, vertOffset + 1, vertOffset + 2, vertOffset, vertOffset + 2, vertOffset + 3);
        vertOffset += 4;
      }
    }

    const dashGeo = new THREE.BufferGeometry();
    dashGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    dashGeo.setIndex(indices);
    const dashMat = makeInkMaterial(0x4b5768, {
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      offsetFactor: -1.9,
      offsetUnits: -1.9,
    });
    const dashMesh = new THREE.Mesh(dashGeo, dashMat);
    dashMesh.position.z = -0.0003;
    g.add(dashMesh);
  });

  // Timed bruised in film.json: include "bruised" in an actor's face key extras array (off by default when omitted):
  //   "faces": [{ "t": 0.0, "eyes": "wide", "brows": "worried", "mouth": "wobble", "extras": ["bruised"] }]
  // One swollen purple eye half closed + small beige plaster on the forehead.
  reg(extrasMap, 'bruised', (g) => {
    const cx = -eyeX;
    const cy = eyeY;

    // Swollen purple bruise halo around left eye (behind eye/lid)
    const bruiseOuter = makeCircleMesh(0.135 * H, 0x8d5ca6, -0.0004, -1.6);
    bruiseOuter.position.set(cx, cy - 0.006 * H, -0.0004);
    bruiseOuter.scale.set(1.06, 0.80, 1);
    g.add(bruiseOuter);

    const bruiseDeep = makeCircleMesh(0.098 * H, 0x6b3e82, -0.0002, -1.8);
    bruiseDeep.position.set(cx, cy - 0.036 * H, -0.0002);
    bruiseDeep.scale.set(1.08, 0.56, 1);
    g.add(bruiseDeep);

    // Half-closed swollen upper eyelid masking upper half of the bruised eye
    const lidMask = makeFilledShape([
      [cx - 0.120 * H, cy + 0.005 * H],
      [cx + 0.120 * H, cy - 0.006 * H],
      [cx + 0.120 * H, cy + 0.130 * H],
      [cx - 0.120 * H, cy + 0.130 * H],
    ], 0xdfd0eb, 0.0019, -3.1);
    g.add(lidMask);

    g.add(makeArcStroke([
      [cx - 0.118 * H, cy + 0.005 * H],
      [cx, cy - 0.002 * H],
      [cx + 0.118 * H, cy - 0.006 * H],
    ], strokeW * 1.0, ink, 0.0021, -3.2));

    g.add(makeArcStroke([
      [cx - 0.085 * H, cy - 0.055 * H],
      [cx, cy - 0.078 * H],
      [cx + 0.085 * H, cy - 0.055 * H],
    ], strokeW * 0.55, 0x542e69, 0.0012, -2.5));

    // Small beige plaster on forehead (clear of brows and blondebob side fringe)
    const plaster = new THREE.Group();
    plaster.position.set(-0.11 * H, 0.245 * H, 0.0014);
    plaster.rotation.z = 0.18;
    const pOut = new THREE.Mesh(
      new THREE.PlaneGeometry(0.176 * H, 0.082 * H),
      makeInkMaterial(ink, { offsetFactor: -2.2, offsetUnits: -2.2 })
    );
    const pBase = new THREE.Mesh(
      new THREE.PlaneGeometry(0.156 * H, 0.064 * H),
      makeInkMaterial(0xe6c89c, { offsetFactor: -2.4, offsetUnits: -2.4 })
    );
    pBase.position.z = 0.0002;
    const pPad = new THREE.Mesh(
      new THREE.PlaneGeometry(0.068 * H, 0.050 * H),
      makeInkMaterial(0xf3e5ce, { offsetFactor: -2.6, offsetUnits: -2.6 })
    );
    pPad.position.z = 0.0004;
    plaster.add(pOut, pBase, pPad);
    for (const px of [-0.055 * H, 0.055 * H]) {
      for (const py of [-0.015 * H, 0.015 * H]) {
        const dot = makeCircleMesh(0.007 * H, 0xb59568, 0.0005, -2.7);
        dot.position.set(px, py, 0.0005);
        plaster.add(dot);
      }
    }
    g.add(plaster);
  });

  // Black Bulls headband across forehead with gold oval emblem (persistent via cast.extras or timed via face.extras)
  reg(extrasMap, 'headband', (g) => {
    const pad = 0.018 * H;
    const makeBandPts = (extraPad) => {
      const pts = [];
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = (-0.43 - extraPad * 0.6) * H + u * (0.86 + extraPad * 1.2) * H;
        const arch = (1 - Math.pow((u - 0.5) * 2, 2)) * 0.018 * H;
        pts.push([x, 0.236 * H + arch - extraPad]);
      }
      for (let i = steps; i >= 0; i--) {
        const u = i / steps;
        const x = (-0.41 - extraPad * 0.6) * H + u * (0.82 + extraPad * 1.2) * H;
        const arch = (1 - Math.pow((u - 0.5) * 2, 2)) * 0.018 * H;
        pts.push([x, 0.326 * H + arch + extraPad]);
      }
      return pts;
    };
    g.add(makeFilledShape(makeBandPts(pad), ink, 0.0002, -2.0));
    g.add(makeFilledShape(makeBandPts(0), 0x1a1a1d, 0.0005, -2.2));

    const embY = 0.298 * H;
    const embOut = makeCircleMesh(0.056 * H, ink, 0.0008, -2.4, 24);
    embOut.position.set(0, embY, 0.0008);
    embOut.scale.set(1.25, 0.78, 1);
    const embGold = makeCircleMesh(0.043 * H, 0xd4af37, 0.0010, -2.6, 24);
    embGold.position.set(0, embY, 0.0010);
    embGold.scale.set(1.25, 0.78, 1);
    const embMark = makeFilledShape([
      [-0.022 * H, embY + 0.014 * H],
      [-0.010 * H, embY + 0.002 * H],
      [0.010 * H, embY + 0.002 * H],
      [0.022 * H, embY + 0.014 * H],
      [0.014 * H, embY - 0.010 * H],
      [0, embY - 0.016 * H],
      [-0.014 * H, embY - 0.010 * H],
    ], 0x1a1a1d, 0.0012, -2.8);
    g.add(embOut, embGold, embMark);
  });

  // Black Form (timed via face.extras): one curved black horn on left (-X), cheek markings on left (-X), left eye glowing red
  reg(extrasMap, 'blackform', (g) => {
    // 1. Curved black horn on the left (-X) side of the head
    const hornPts = [
      [-0.22 * H, 0.31 * H],
      [-0.31 * H, 0.44 * H],
      [-0.41 * H, 0.59 * H],
      [-0.47 * H, 0.75 * H],
      [-0.37 * H, 0.65 * H],
      [-0.26 * H, 0.50 * H],
      [-0.14 * H, 0.34 * H],
    ];
    const hornOutPts = [
      [-0.235 * H, 0.30 * H],
      [-0.33 * H, 0.44 * H],
      [-0.43 * H, 0.59 * H],
      [-0.49 * H, 0.78 * H],
      [-0.355 * H, 0.66 * H],
      [-0.24 * H, 0.50 * H],
      [-0.125 * H, 0.34 * H],
    ];
    g.add(makeFilledShape(hornOutPts, ink, 0.0010, -2.4));
    g.add(makeFilledShape(hornPts, 0x141418, 0.0013, -2.6));
    g.add(makeArcStroke([
      [-0.20 * H, 0.37 * H],
      [-0.32 * H, 0.54 * H],
      [-0.42 * H, 0.68 * H],
    ], strokeW * 0.42, 0xc92424, 0.0015, -2.8));

    // 2. Jagged black anti-magic markings over the left (-X) cheek & temple (behind eyes)
    const markPts = [
      [-0.47 * H, -0.02 * H],
      [-0.44 * H, 0.16 * H],
      [-0.34 * H, 0.24 * H],
      [-0.27 * H, 0.14 * H],
      [-0.32 * H, 0.02 * H],
      [-0.24 * H, -0.05 * H],
      [-0.16 * H, -0.10 * H],
      [-0.25 * H, -0.14 * H],
      [-0.20 * H, -0.22 * H],
      [-0.33 * H, -0.20 * H],
      [-0.42 * H, -0.14 * H],
    ];
    g.add(makeFilledShape(markPts, 0x141418, -0.0008, -1.6));
    g.add(makeArcStroke([
      [-0.27 * H, 0.14 * H],
      [-0.32 * H, 0.02 * H],
      [-0.16 * H, -0.10 * H],
      [-0.25 * H, -0.14 * H],
      [-0.20 * H, -0.22 * H],
    ], strokeW * 0.35, 0xa81c24, -0.0006, -1.7));

    // 3. Left eye (-eyeX) glowing crimson red
    const cx = -eyeX;
    const cy = eyeY;
    const glowMat = makeInkMaterial(0xff2828, {
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      offsetFactor: -3.0,
      offsetUnits: -3.0,
    });
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.115 * H, 24), glowMat);
    glow.position.set(cx, cy, 0.0028);
    const eyeRing = makeCircleMesh(0.068 * H, ink, 0.0030, -3.6, 24);
    eyeRing.position.set(cx, cy, 0.0030);
    eyeRing.scale.set(1.06, 0.90, 1);
    const redIris = makeCircleMesh(0.052 * H, 0xff2e2e, 0.0032, -3.8, 24);
    redIris.position.set(cx, cy, 0.0032);
    redIris.scale.set(1.02, 0.86, 1);
    const slit = makeCircleMesh(0.022 * H, 0x160204, 0.0034, -4.0, 16);
    slit.position.set(cx, cy, 0.0034);
    slit.scale.set(0.52, 1.32, 1);
    const glint = makeCircleMesh(0.010 * H, white, 0.0036, -4.2, 12);
    glint.position.set(cx - 0.018 * H, cy + 0.016 * H, 0.0036);
    g.add(glow, eyeRing, redIris, slit, glint);
  });

  // Devil eyes (timed via face.extras or cast.liebe.extras): red pupils on black sclera
  reg(extrasMap, 'devileyes', (g) => {
    for (const s of [-1, 1]) {
      const cx = s * eyeX;
      const cy = eyeY;
      const tilt = -s * 0.14;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const rotPt = (lx, ly) => [cx + lx * cosT - ly * sinT, cy + lx * sinT + ly * cosT];
      const scleraPts = [
        rotPt(-0.095 * H, 0.008 * H),
        rotPt(-0.045 * H, 0.058 * H),
        rotPt(0.045 * H, 0.058 * H),
        rotPt(0.095 * H, -0.008 * H),
        rotPt(0.045 * H, -0.055 * H),
        rotPt(-0.045 * H, -0.055 * H),
      ];
      g.add(makeFilledShape(scleraPts, 0x0e0e10, 0.0029, -3.5));
      const redPupil = makeCircleMesh(0.036 * H, 0xd92b2b, 0.0032, -3.8, 20);
      redPupil.position.set(cx, cy, 0.0032);
      const slit = makeCircleMesh(0.016 * H, 0x140204, 0.0034, -4.0, 14);
      slit.position.set(cx, cy, 0.0034);
      slit.scale.set(0.54, 1.35, 1);
      const glint = makeCircleMesh(0.009 * H, white, 0.0036, -4.2, 12);
      glint.position.set(cx - 0.014 * H, cy + 0.014 * H, 0.0036);
      g.add(redPupil, slit, glint);
    }
  });

  function setGroup(map, key, fallback) {
    const k = normKey(key);
    const chosen = map[k] ? k : fallback;
    for (const name of Object.keys(map)) {
      map[name].visible = name === chosen;
    }
  }

  function apply(faceSpec = {}, persistentExtras = [], frame = 0, ctx = {}) {
    const resolved = resolveFaceSpec(faceSpec);
    setGroup(eyesMap, resolved.eyes, 'dot');
    setGroup(browsMap, resolved.brows, 'flat');
    setGroup(mouthsMap, resolved.mouth, 'line');

    const activeExtras = new Set([
      ...(Array.isArray(persistentExtras) ? persistentExtras.map(normKey) : []),
      ...(Array.isArray(resolved.extras) ? resolved.extras.map(normKey) : []),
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
    if (extrasMap.sweatbig.visible) {
      const sR = (frame % 18) * 0.0038 * H;
      const sL = ((frame + 9) % 18) * 0.0034 * H;
      bigDropR.position.set(0.40 * H, 0.11 * H - sR, 0);
      bigDropL.position.set(-0.41 * H, 0.05 * H - sL, 0);
    }
    if (extrasMap.zzz.visible) {
      const t = frame / 30;
      const hasHat = Boolean(ctx.hasHat);
      const baseX = hasHat ? 0.45 * H : 0.36 * H;
      const baseY = hasHat ? 0.49 * H : 0.33 * H;
      for (let i = 0; i < zMeshes.length; i++) {
        const u = ((t * 0.45 + i / zMeshes.length) % 1 + 1) % 1;
        const sway = Math.sin(u * Math.PI * 2 + i * 2.1) * 0.035 * H;
        const sc = 0.45 + 0.65 * Math.sin(u * Math.PI);
        zMeshes[i].position.set(baseX + u * 0.22 * H + sway, baseY + u * 0.42 * H, 0);
        zMeshes[i].scale.setScalar(sc);
        zMeshes[i].rotation.z = -0.14 + Math.sin(u * Math.PI * 2 + i) * 0.10;
        zMeshes[i].visible = sc > 0.12;
      }
    }
    if (extrasMap.sparkle.visible) {
      const t = frame / 30;
      for (let i = 0; i < sparkleStars.length; i++) {
        const sc = 0.88 + 0.18 * Math.sin(t * 5.2 + i * 2.1);
        sparkleStars[i].mesh.scale.setScalar(sc);
      }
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
    paleWashTex.dispose();
    redfaceWashTex.dispose();
    stubbleWashTex.dispose();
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
