import * as THREE from 'three';
import { clamp, ease, lerp, rng } from '../core/time.js';
import {
  OUTLINE_COLOR,
  LIMB_COLOR,
  HEAD_BASE_COLOR,
  makeInkMaterial,
  ensureCCW,
  shapeGeometryFromContour,
  createOutlineRibbon,
  updateOutlineRibbon,
  createContactShadowMesh,
} from './shapes.js';

const EMU_BODY_COL = '#4a3426';
const EMU_STREAK_LIGHT = '#6b4c35';
const EMU_STREAK_DARK = '#2e2119';
const EMU_SKIN_COL = 0x7d8fa6;
const EMU_BEAK_COL = 0x2b2522;

const BODY_LEN = 0.75;
const BODY_H = 0.55;
const BODY_CENTER_Y = 0.95;
const BODY_TILT_RAD = (10 * Math.PI) / 180;
const NECK_LEN = 0.55;
const HEAD_LEN = 0.16;
const HEAD_H = 0.12;
const EYE_DIAM = 0.05;
const FRAME_HEIGHT_PX = 1920;

let cachedBodyTex = null;
let cachedNeckTex = null;

function getEmuBodyTexture() {
  if (cachedBodyTex) return cachedBodyTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = EMU_BODY_COL;
  ctx.fillRect(0, 0, size, size);

  // 256 px = 0.80 m -> 1 px = 0.003125 m.
  // Short curved feather strokes: 0.04 to 0.08 m (13 to 25 px), pointing down (+y) and back (-x).
  const r = rng('emu:body-feathers');
  for (let i = 0; i < 180; i++) {
    ctx.strokeStyle = i % 2 === 0 ? EMU_STREAK_LIGHT : EMU_STREAK_DARK;
    ctx.lineWidth = 2.5 + r() * 2.5;
    ctx.lineCap = 'round';
    const u = Math.pow(r(), 1.45); // denser toward rear (-X, smaller u)
    const x0 = u * size;
    const y0 = r() * size;
    const len = 13 + r() * 12; // 0.0406 m to 0.0781 m (< 0.1 m)
    const ang = 1.72 + r() * 0.58; // down (+y) and back (-x) in canvas coords
    const x1 = x0 + Math.cos(ang) * len;
    const y1 = y0 + Math.sin(ang) * len;
    const bow = (r() - 0.3) * 5;
    const cx = (x0 + x1) * 0.5 - Math.sin(ang) * bow;
    const cy = (y0 + y1) * 0.5 + Math.cos(ang) * bow;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cachedBodyTex = tex;
  return tex;
}

function getEmuNeckTexture() {
  if (cachedNeckTex) return cachedNeckTex;
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  // Canvas y=0 is top (v=1, head end -> blue-grey), y=64 is bottom (v=0, body end -> brown)
  ctx.fillStyle = '#7d8fa6';
  ctx.fillRect(0, 0, 16, 32);
  ctx.fillStyle = EMU_BODY_COL;
  ctx.fillRect(0, 32, 16, 32);
  // Subtle jagged feather transition at midpoint
  ctx.fillStyle = EMU_BODY_COL;
  for (let x = 0; x < 16; x += 4) {
    ctx.beginPath();
    ctx.moveTo(x, 32);
    ctx.lineTo(x + 2, 26);
    ctx.lineTo(x + 4, 32);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cachedNeckTex = tex;
  return tex;
}

function normKey(s) {
  return String(s || '').trim().toLowerCase().replace(/[-_\s]+/g, '');
}

function projectedSizePx(worldPos, worldSize, camera, frameHeightPx) {
  const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const toObj = worldPos.clone().sub(camera.position);
  const depth = Math.max(0.1, toObj.dot(camForward));
  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const visibleHeight = 2 * depth * Math.tan(fovRad * 0.5);
  return (worldSize / visibleHeight) * frameHeightPx;
}

function worldUnitsPerPixelAt(worldPos, camera, frameHeightPx) {
  const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const toObj = worldPos.clone().sub(camera.position);
  const depth = Math.max(0.1, toObj.dot(camForward));
  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const visibleHeight = 2 * depth * Math.tan(fovRad * 0.5);
  return visibleHeight / frameHeightPx;
}

function buildEmuBodyContour() {
  const rx = BODY_LEN * 0.5;
  const ry = BODY_H * 0.5;
  const pts = [];
  const topSegs = 28;
  // Upper smooth egg arc from angle 0 to PI
  for (let i = 0; i <= topSegs; i++) {
    const a = (i / topSegs) * Math.PI;
    const eggMod = 1 + 0.06 * Math.cos(a);
    pts.push([Math.cos(a) * rx * eggMod, Math.sin(a) * ry]);
  }
  // Lower shaggy edge with 8 feather points from PI to 2*PI
  const featherPoints = 8;
  const botSteps = featherPoints * 2;
  for (let i = 1; i < botSteps; i++) {
    const a = Math.PI + (i / botSteps) * Math.PI;
    const isTip = i % 2 === 1;
    const jag = isTip ? 1.16 : 0.94;
    const eggMod = 1 + 0.06 * Math.cos(a);
    pts.push([Math.cos(a) * rx * eggMod, Math.sin(a) * ry * jag]);
  }
  return ensureCCW(pts);
}

function buildEmuHeadContour() {
  const rx = HEAD_LEN * 0.5;
  const ry = HEAD_H * 0.5;
  const pts = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    pts.push([Math.cos(a) * rx, Math.sin(a) * ry]);
  }
  return ensureCCW(pts);
}

function buildEmuWingContour() {
  return ensureCCW([
    [-0.18, 0.06],
    [0.14, 0.08],
    [0.20, 0.0],
    [0.10, -0.09],
    [-0.04, -0.06],
    [-0.14, -0.10],
    [-0.22, -0.02],
  ]);
}

function buildEmuNeckContour(p0, p1, p2, p3, segs = 14) {
  const left = [];
  const right = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const omt = 1 - t;
    const x = omt * omt * omt * p0[0] + 3 * omt * omt * t * p1[0] + 3 * omt * t * t * p2[0] + t * t * t * p3[0];
    const y = omt * omt * omt * p0[1] + 3 * omt * omt * t * p1[1] + 3 * omt * t * t * p2[1] + t * t * t * p3[1];
    const tx = 3 * omt * omt * (p1[0] - p0[0]) + 6 * omt * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
    const ty = 3 * omt * omt * (p1[1] - p0[1]) + 6 * omt * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
    const tl = Math.hypot(tx, ty) || 1;
    const nx = (-ty / tl) * lerp(0.06, 0.025, t);
    const ny = (tx / tl) * lerp(0.06, 0.025, t);
    left.push([x + nx, y + ny]);
    right.push([x - nx, y - ny]);
  }
  return ensureCCW([...left, ...right.reverse()]);
}

function updateNeckGeometry(fillMesh, outlineMesh, p0, p1, p2, p3, segs = 14) {
  const contour = buildEmuNeckContour(p0, p1, p2, p3, segs);
  fillMesh.geometry.dispose();
  const geo = shapeGeometryFromContour(contour, false);
  const pos = geo.attributes.position;
  const dx = p3[0] - p0[0];
  const dy = p3[1] - p0[1];
  const lenSq = Math.max(1e-5, dx * dx + dy * dy);
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i) - p0[0];
    const vy = pos.getY(i) - p0[1];
    uv[i * 2] = 0.5;
    uv[i * 2 + 1] = clamp((vx * dx + vy * dy) / lenSq, 0, 1);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  fillMesh.geometry = geo;
  // Update outline contour in place
  const outlineGeo = outlineMesh.geometry;
  const n = contour.length;
  if (outlineGeo.userData.contour.length === n) {
    outlineGeo.userData.contour = contour;
    // Recompute normals quickly
    const normals = new Array(n);
    for (let i = 0; i < n; i++) {
      const prev = contour[(i - 1 + n) % n];
      const curr = contour[i];
      const next = contour[(i + 1) % n];
      let e1x = curr[0] - prev[0], e1y = curr[1] - prev[1];
      const l1 = Math.hypot(e1x, e1y) || 1; e1x /= l1; e1y /= l1;
      let e2x = next[0] - curr[0], e2y = next[1] - curr[1];
      const l2 = Math.hypot(e2x, e2y) || 1; e2x /= l2; e2y /= l2;
      let mx = e1y + e2y, my = -e1x - e2x;
      const ml = Math.hypot(mx, my) || 1;
      normals[i] = [mx / ml, my / ml];
    }
    outlineGeo.userData.normals = normals;
  }
}

function createTaperedLegMesh(mat, segs = 10) {
  const vertCount = (segs + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const indices = [];
  for (let i = 0; i < segs; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.userData.segs = segs;
  return new THREE.Mesh(geo, mat);
}

function updateTaperedLegMesh(mesh, root, knee, ankle, wTop = 0.08, wBot = 0.04) {
  const geo = mesh.geometry;
  const segs = geo.userData.segs;
  const pos = geo.attributes.position;
  const halfSegs = Math.floor(segs / 2);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    let px, py, tx, ty;
    if (i <= halfSegs) {
      const lt = i / halfSegs;
      px = lerp(root[0], knee[0], lt);
      py = lerp(root[1], knee[1], lt);
      tx = knee[0] - root[0];
      ty = knee[1] - root[1];
    } else {
      const lt = (i - halfSegs) / (segs - halfSegs);
      px = lerp(knee[0], ankle[0], lt);
      py = lerp(knee[1], ankle[1], lt);
      tx = ankle[0] - knee[0];
      ty = ankle[1] - knee[1];
    }
    const tl = Math.hypot(tx, ty) || 1;
    const half = lerp(wTop, wBot, t) * 0.5;
    const nx = (-ty / tl) * half;
    const ny = (tx / tl) * half;
    pos.setXYZ(i * 2, px + nx, py + ny, 0);
    pos.setXYZ(i * 2 + 1, px - nx, py - ny, 0);
  }
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
}

function createThreeToedFoot(mat) {
  const g = new THREE.Group();
  const toeLens = [0.12, 0.10, 0.08];
  const toeAngles = [0.0, 0.25, -0.25];
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.PlaneGeometry(toeLens[i], 0.022);
    const toe = new THREE.Mesh(geo, mat);
    toe.position.set(toeLens[i] * 0.42, 0.011, 0);
    toe.rotation.z = toeAngles[i];
    g.add(toe);
  }
  return g;
}

export function evalEmuRunCycle(frame, seed) {
  const r = rng(`emu-run:${seed}`);
  const phaseOffset = r() * Math.PI * 2;
  const t = frame / 30;
  // 13 m/s, stride 2.6 m -> 5.0 strides/s (2.5 full L+R cycles/s)
  const omega = 2 * Math.PI * 2.5;
  const phL = t * omega + phaseOffset;
  const phR = phL + Math.PI;
  const bobY = 0.06 * Math.abs(Math.sin(phL));
  const neckLeanRad = (35 * Math.PI) / 180;

  function legForPhase(ph) {
    const strideX = 0.34 * Math.sin(ph);
    const liftY = Math.max(0, Math.cos(ph)) * 0.22;
    const kneeX = -0.14 + strideX * 0.45;
    const kneeY = 0.42 + liftY * 0.5;
    const ankleX = strideX;
    const ankleY = 0.02 + liftY;
    return { knee: [kneeX, kneeY], ankle: [ankleX, ankleY] };
  }

  return {
    bobY,
    bodyTilt: 0.05,
    neckLeanRad,
    headForward: 0.24,
    headDrop: -0.16,
    legL: legForPhase(phL),
    legR: legForPhase(phR),
  };
}

function evalEmuWalkCycle(frame, seed) {
  const r = rng(`emu-walk:${seed}`);
  const phaseOffset = r() * Math.PI * 2;
  const t = frame / 30;
  // 1.4 m/s, stride 0.9 m -> 1.555 strides/s
  const omega = 2 * Math.PI * 0.85;
  const phL = t * omega + phaseOffset;
  const phR = phL + Math.PI;
  const bobY = 0.02 * Math.abs(Math.sin(phL));
  const headPump = 0.05 * Math.sin(phL * 2);

  function legForPhase(ph) {
    const strideX = 0.20 * Math.sin(ph);
    const liftY = Math.max(0, Math.cos(ph)) * 0.12;
    return {
      knee: [-0.14 + strideX * 0.4, 0.42 + liftY * 0.4],
      ankle: [-0.02 + strideX, 0.02 + liftY],
    };
  }

  return {
    bobY,
    bodyTilt: BODY_TILT_RAD,
    headForward: headPump,
    headDrop: 0,
    legL: legForPhase(phL),
    legR: legForPhase(phR),
  };
}

export function createEmu(def = {}) {
  const id = String(def.id || 'emu');
  const group = new THREE.Group();
  const rigGroup = new THREE.Group();
  group.add(rigGroup);

  const outlineMat = makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -0.5, offsetUnits: -0.5 });
  const limbMat = makeInkMaterial(LIMB_COLOR, { offsetFactor: -1, offsetUnits: -1 });
  const contactShadow = createContactShadowMesh(0.75);
  group.add(contactShadow);

  // Body (planar 2D UVs over 0.80 m x 0.80 m so feather strokes map isotropically)
  const bodyGroup = new THREE.Group();
  rigGroup.add(bodyGroup);
  const bodyContour = buildEmuBodyContour();
  const bodyGeo = shapeGeometryFromContour(bodyContour, false);
  const bPos = bodyGeo.attributes.position;
  const bUv = new Float32Array(bPos.count * 2);
  for (let i = 0; i < bPos.count; i++) {
    bUv[i * 2] = (bPos.getX(i) + 0.40) / 0.80;
    bUv[i * 2 + 1] = (bPos.getY(i) + 0.34) / 0.80;
  }
  bodyGeo.setAttribute('uv', new THREE.BufferAttribute(bUv, 2));
  const bodyMat = new THREE.MeshBasicMaterial({
    map: getEmuBodyTexture(),
    toneMapped: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const bodyFill = new THREE.Mesh(bodyGeo, bodyMat);
  bodyFill.castShadow = true;
  bodyGroup.add(bodyFill);
  const bodyOutline = createOutlineRibbon(bodyContour, outlineMat, -0.003);
  bodyGroup.add(bodyOutline);

  // Wing (hidden unless flap)
  const wingContour = buildEmuWingContour();
  const wingGeo = shapeGeometryFromContour(wingContour, false);
  const wingFill = new THREE.Mesh(wingGeo, makeInkMaterial(0x4a3426, { offsetFactor: -1.5, offsetUnits: -1.5 }));
  wingFill.position.z = 0.008;
  const wingOutline = createOutlineRibbon(wingContour, outlineMat, 0.006);
  const wingGroup = new THREE.Group();
  wingGroup.add(wingFill, wingOutline);
  wingGroup.visible = false;
  bodyGroup.add(wingGroup);

  // Neck
  const neckGroup = new THREE.Group();
  rigGroup.add(neckGroup);
  const initNeckContour = buildEmuNeckContour([0.24, 1.12], [0.22, 1.32], [0.34, 1.48], [0.30, 1.66]);
  const neckMat = new THREE.MeshBasicMaterial({
    map: getEmuNeckTexture(),
    toneMapped: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -0.8,
    polygonOffsetUnits: -0.8,
  });
  const neckFill = new THREE.Mesh(shapeGeometryFromContour(initNeckContour, true), neckMat);
  neckFill.position.z = 0.002;
  neckFill.castShadow = true;
  const neckOutline = createOutlineRibbon(initNeckContour, outlineMat, 0.001);
  neckGroup.add(neckFill, neckOutline);

  // Head + Beak + Eyes + Brows
  const headGroup = new THREE.Group();
  rigGroup.add(headGroup);
  const headContour = buildEmuHeadContour();
  const headFill = new THREE.Mesh(
    shapeGeometryFromContour(headContour, false),
    makeInkMaterial(EMU_SKIN_COL, { offsetFactor: -1.2, offsetUnits: -1.2 })
  );
  headFill.position.z = 0.008;
  headFill.castShadow = true;
  const headOutline = createOutlineRibbon(headContour, outlineMat, 0.006);
  headGroup.add(headFill, headOutline);

  const beakContour = ensureCCW([[0.06, 0.015], [0.135, 0.005], [0.135, -0.015], [0.06, -0.025]]);
  const beakFill = new THREE.Mesh(
    shapeGeometryFromContour(beakContour, false),
    makeInkMaterial(EMU_BEAK_COL, { offsetFactor: -1.3, offsetUnits: -1.3 })
  );
  beakFill.position.z = 0.009;
  const beakOutline = createOutlineRibbon(beakContour, outlineMat, 0.007);
  headGroup.add(beakFill, beakOutline);

  // Eye discs (two 0.05 m wide discs)
  const eyePositions = [[-0.012, 0.012], [0.042, 0.012]];
  const eyesMap = {};
  const browsMap = {};
  const faceRoot = new THREE.Group();
  faceRoot.position.z = 0.014;
  headGroup.add(faceRoot);

  function regFace(map, key, builder) {
    const g = new THREE.Group();
    builder(g);
    g.visible = false;
    faceRoot.add(g);
    map[key] = g;
  }

  const eyeR = EYE_DIAM * 0.5;
  for (const mode of ['dot', 'wide', 'narrow', 'side']) {
    regFace(eyesMap, mode, (g) => {
      for (const [ex, ey] of eyePositions) {
        const ring = new THREE.Mesh(
          new THREE.CircleGeometry(eyeR + 0.004, 18),
          makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2, offsetUnits: -2 })
        );
        ring.position.set(ex, ey, 0);
        g.add(ring);

        const disc = new THREE.Mesh(
          new THREE.CircleGeometry(eyeR, 18),
          makeInkMaterial(HEAD_BASE_COLOR, { offsetFactor: -2.2, offsetUnits: -2.2 })
        );
        disc.position.set(ex, ey, 0.0004);
        g.add(disc);

        const pRad = mode === 'wide' ? 0.0055 : 0.0095;
        const pxOff = mode === 'side' ? 0.011 : 0;
        const pupil = new THREE.Mesh(
          new THREE.CircleGeometry(pRad, 14),
          makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2.5, offsetUnits: -2.5 })
        );
        pupil.position.set(ex + pxOff, ey, 0.0008);
        g.add(pupil);

        if (mode === 'narrow') {
          const lid = new THREE.Mesh(
            new THREE.CircleGeometry(eyeR + 0.002, 16, 0, Math.PI),
            makeInkMaterial(EMU_SKIN_COL, { offsetFactor: -2.6, offsetUnits: -2.6 })
          );
          lid.position.set(ex, ey + 0.002, 0.0012);
          g.add(lid);
          const lidLine = new THREE.Mesh(
            new THREE.PlaneGeometry(EYE_DIAM + 0.006, 0.006),
            makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2.8, offsetUnits: -2.8 })
          );
          lidLine.position.set(ex, ey + 0.002, 0.0014);
          g.add(lidLine);
        }
      }
    });
  }

  regFace(browsMap, 'none', () => {});
  regFace(browsMap, 'angry', (g) => {
    for (let i = 0; i < eyePositions.length; i++) {
      const [ex, ey] = eyePositions[i];
      const bar = new THREE.Mesh(
        new THREE.PlaneGeometry(0.044, 0.007),
        makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2.8, offsetUnits: -2.8 })
      );
      bar.position.set(ex, ey + 0.032, 0.0015);
      bar.rotation.z = i === 0 ? -0.32 : 0.32;
      g.add(bar);
    }
  });
  regFace(browsMap, 'raised', (g) => {
    for (const [ex, ey] of eyePositions) {
      const bar = new THREE.Mesh(
        new THREE.PlaneGeometry(0.04, 0.006),
        makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2.8, offsetUnits: -2.8 })
      );
      bar.position.set(ex, ey + 0.038, 0.0015);
      g.add(bar);
    }
  });

  // Legs + Three-toed feet
  const legL = createTaperedLegMesh(limbMat);
  legL.position.z = -0.012;
  const legR = createTaperedLegMesh(limbMat);
  legR.position.z = 0.006;
  const footL = createThreeToedFoot(limbMat);
  footL.position.z = -0.012;
  const footR = createThreeToedFoot(limbMat);
  footR.position.z = 0.006;
  rigGroup.add(legL, legR, footL, footR);

  // Schedules
  const poseSchedule = [];
  const holds = [];
  let currentFace = { eyes: 'dot', brows: 'none' };

  function setPose(name, opts = {}) {
    const at = typeof opts.at === 'number' ? Math.round(opts.at) : 0;
    const existing = poseSchedule.find((p) => p.at === at);
    if (existing) {
      existing.name = name;
      return;
    }
    poseSchedule.push({ at, name });
    poseSchedule.sort((a, b) => a.at - b.at);
  }

  function setFace(faceSpec = {}) {
    currentFace = {
      eyes: faceSpec.eyes || 'dot',
      brows: faceSpec.brows || 'none',
    };
  }

  function talk() {}
  function impact() {}
  function leap() {}

  function holdFrom(frame, n) {
    const start = Math.round(frame);
    holds.push({ start, end: start + Math.round(n) });
  }

  const rStand = rng(`emu-stand:${id}`);
  const bobPhase = rStand() * Math.PI * 2;
  const peckPeriod = Math.round((1.2 + rStand() * 0.8) * 30);

  function update(frame, camera) {
    group.updateWorldMatrix(true, false);
    if (camera) {
      const wp = new THREE.Vector3();
      group.getWorldPosition(wp);
      group.rotation.y = Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z);
      group.updateWorldMatrix(true, false);
    }

    let evalFrame = frame;
    for (let i = 0; i < holds.length; i++) {
      const h = holds[i];
      if (frame >= h.start && frame < h.end) {
        evalFrame = h.start;
        break;
      }
    }

    let activePose = 'stand';
    let poseAt = 0;
    for (let i = 0; i < poseSchedule.length; i++) {
      if (poseSchedule[i].at <= evalFrame) {
        activePose = normKey(poseSchedule[i].name);
        poseAt = poseSchedule[i].at;
      } else break;
    }

    const bodyWorldPos = new THREE.Vector3(0, BODY_CENTER_Y, 0);
    group.localToWorld(bodyWorldPos);
    const charScale = Math.max(1e-4, group.scale.x);
    const bodyPx = camera ? projectedSizePx(bodyWorldPos, BODY_H * charScale, camera, FRAME_HEIGHT_PX) : 240;
    const worldPerPx = camera ? worldUnitsPerPixelAt(bodyWorldPos, camera, FRAME_HEIGHT_PX) : BODY_H / 240;
    const outlinePx = clamp(0.047 * bodyPx, 5, 16);
    const outlineLocal = (outlinePx * worldPerPx) / charScale;

    let bodyY = BODY_CENTER_Y + 0.01 * Math.sin(2 * Math.PI * 0.7 * (evalFrame / 30) + bobPhase);
    let bodyTilt = BODY_TILT_RAD;
    let rigRotZ = 0;
    let rigOffY = 0;
    let headPos = [0.30, 1.69];
    let headRotZ = 0;
    let neckCtrl1 = [0.22, 1.32];
    let neckCtrl2 = [0.34, 1.48];
    let legLKnee = [-0.14, 0.42];
    let legLAnkle = [-0.04, 0.02];
    let legRKnee = [-0.12, 0.42];
    let legRAnkle = [0.04, 0.02];
    let legFootRotL = 0;
    let legFootRotR = 0;
    wingGroup.visible = false;

    if (activePose === 'walk') {
      const cyc = evalEmuWalkCycle(evalFrame, id);
      bodyY = BODY_CENTER_Y + cyc.bobY;
      bodyTilt = cyc.bodyTilt;
      headPos = [0.30 + cyc.headForward, 1.69];
      legLKnee = cyc.legL.knee;
      legLAnkle = cyc.legL.ankle;
      legRKnee = cyc.legR.knee;
      legRAnkle = cyc.legR.ankle;
    } else if (activePose === 'run') {
      const cyc = evalEmuRunCycle(evalFrame, id);
      bodyY = BODY_CENTER_Y + cyc.bobY;
      bodyTilt = cyc.bodyTilt;
      headPos = [0.30 + cyc.headForward, 1.69 + cyc.headDrop];
      headRotZ = -0.15;
      neckCtrl1 = [0.30, 1.25];
      neckCtrl2 = [0.46, 1.40];
      legLKnee = cyc.legL.knee;
      legLAnkle = cyc.legL.ankle;
      legRKnee = cyc.legR.knee;
      legRAnkle = cyc.legR.ankle;
    } else if (activePose === 'peck') {
      const pf = (evalFrame - poseAt) % peckPeriod;
      let dip = 0;
      if (pf < 6) dip = ease.inOutCubic(pf / 6);
      else if (pf < 10) dip = 1;
      else if (pf < 18) dip = 1 - ease.inOutCubic((pf - 10) / 8);
      bodyTilt = lerp(BODY_TILT_RAD, -0.45, dip);
      headPos = [lerp(0.30, 0.56, dip), lerp(1.69, 0.08, dip)];
      headRotZ = lerp(0, -1.1, dip);
      neckCtrl1 = [lerp(0.22, 0.36, dip), lerp(1.32, 0.68, dip)];
      neckCtrl2 = [lerp(0.34, 0.50, dip), lerp(1.48, 0.32, dip)];
    } else if (activePose === 'flap') {
      const hopPhase = ((evalFrame - poseAt) % 18) / 18;
      const hopY = Math.sin(hopPhase * Math.PI) * 0.25;
      rigOffY = hopY;
      wingGroup.visible = true;
      wingGroup.position.set(0.02, 0.06, 0);
      wingGroup.rotation.z = Math.sin(evalFrame * 0.9) * 0.6 + 0.4;
      headPos = [0.28, 1.69];
      headRotZ = 0.15;
    } else if (activePose === 'tumble') {
      const k = clamp((evalFrame - poseAt) / 12, 0, 1);
      const t = ease.outCubic(k);
      const scissor = Math.sin(k * Math.PI * 4) * 0.18 * (1 - 0.25 * k);
      bodyY = lerp(BODY_CENTER_Y, 0.30, t);
      bodyTilt = lerp(BODY_TILT_RAD, 1.85, t);
      headPos = [lerp(0.30, -0.56, t), lerp(1.69, 0.10, t)];
      headRotZ = lerp(0, 1.65, t);
      neckCtrl1 = [lerp(0.22, -0.34, t), lerp(1.32, 0.34, t)];
      neckCtrl2 = [lerp(0.34, -0.46, t), lerp(1.48, 0.18, t)];
      legLKnee = [lerp(-0.14, 0.18 + scissor * 0.5, t), lerp(0.42, 0.62, t)];
      legLAnkle = [lerp(-0.04, 0.14 + scissor, t), lerp(0.02, 0.96, t)];
      legRKnee = [lerp(-0.12, 0.24 - scissor * 0.5, t), lerp(0.42, 0.64, t)];
      legRAnkle = [lerp(0.04, 0.28 - scissor, t), lerp(0.02, 0.98, t)];
      legFootRotL = lerp(0, Math.PI * 0.5 + scissor * 0.6, t);
      legFootRotR = lerp(0, Math.PI * 0.5 - scissor * 0.6, t);
    } else if (activePose === 'stand') {
      // Jerky 3-frame head snap every 0.5-1.5 s
      const snapPeriod = 27;
      const sf = evalFrame % snapPeriod;
      if (sf < 3) headRotZ = 0.18;
      else if (sf < 15) headRotZ = 0.0;
      else if (sf < 18) headRotZ = -0.14;
    }

    rigGroup.rotation.z = rigRotZ;
    rigGroup.position.y = rigOffY;
    bodyGroup.position.set(0, bodyY, 0);
    bodyGroup.rotation.z = bodyTilt;

    const cosB = Math.cos(bodyTilt);
    const sinB = Math.sin(bodyTilt);
    const bodyLocalToRig = (lx, ly) => [lx * cosB - ly * sinB, bodyY + lx * sinB + ly * cosB];

    const neckBase = bodyLocalToRig(0.22, 0.16);
    const neckTop = [headPos[0], headPos[1] - 0.03];
    updateNeckGeometry(neckFill, neckOutline, neckBase, neckCtrl1, neckCtrl2, neckTop);
    headGroup.position.set(headPos[0], headPos[1], 0);
    headGroup.rotation.z = headRotZ;

    const legLRoot = bodyLocalToRig(-0.06, -0.18);
    const legRRoot = bodyLocalToRig(0.06, -0.18);
    updateTaperedLegMesh(legL, legLRoot, legLKnee, legLAnkle);
    updateTaperedLegMesh(legR, legRRoot, legRKnee, legRAnkle);
    footL.position.set(legLAnkle[0], legLAnkle[1], -0.012);
    footR.position.set(legRAnkle[0], legRAnkle[1], 0.006);
    footL.rotation.z = legFootRotL;
    footR.rotation.z = legFootRotR;

    // Face expressions
    const eyeName = activePose === 'tumble' ? 'wide' : normKey(currentFace.eyes);
    const eyeKey = eyesMap[eyeName] ? eyeName : 'dot';
    for (const k of Object.keys(eyesMap)) eyesMap[k].visible = k === eyeKey;
    const browKey = browsMap[normKey(currentFace.brows)] ? normKey(currentFace.brows) : 'none';
    for (const k of Object.keys(browsMap)) browsMap[k].visible = k === browKey;

    updateOutlineRibbon(bodyOutline, outlineLocal);
    updateOutlineRibbon(neckOutline, outlineLocal);
    updateOutlineRibbon(headOutline, outlineLocal * 0.7);
    updateOutlineRibbon(beakOutline, outlineLocal * 0.6);
    if (wingGroup.visible) updateOutlineRibbon(wingOutline, outlineLocal * 0.8);
  }

  function dispose() {
    contactShadow.userData.texture?.dispose?.();
    group.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose?.();
        if (obj.material && obj.material !== bodyMat && obj.material !== neckMat) {
          obj.material.dispose?.();
        }
      }
    });
  }

  return { group, setPose, setFace, talk, impact, leap, holdFrom, update, dispose };
}
