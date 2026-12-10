import * as THREE from 'three';
import { clamp, lerp } from '../core/time.js';
import {
  OUTLINE_COLOR,
  LIMB_COLOR,
  HEAD_BASE_COLOR,
  makeInkMaterial,
  buildHeadContour,
  buildBodyContour,
  buildHalfCapsuleFootContour,
  shapeGeometryFromContour,
  createVerticalGradientTexture,
  createOutlineRibbon,
  updateOutlineRibbon,
  createRimRibbon,
  updateRimRibbon,
  createLimbRibbon,
  updateLimbRibbon,
  createContactShadowMesh,
} from './shapes.js';
import { createHairOrHat, createBodyDetails, createPropsSet } from './hairHatsProps.js';
import { createFaceLayer, resolveFaceSpec, talkMouthAt } from './faces.js';
import {
  evaluatePoseSchedule,
  createIdleSampler,
  impactSquashAt,
  leapHeadScaleAt,
} from './poses.js';
import { createEmu } from './Emu.js';

const HEAD_DIAMETER_M = 0.5;
const FRAME_HEIGHT_PX = 1920;

function projectedDiameterPx(headWorldPos, worldDiam, camera, frameHeightPx) {
  const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const toHead = headWorldPos.clone().sub(camera.position);
  const depth = Math.max(0.1, toHead.dot(camForward));
  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const visibleHeight = 2 * depth * Math.tan(fovRad * 0.5);
  return (worldDiam / visibleHeight) * frameHeightPx;
}

function worldUnitsPerPixelAt(headWorldPos, camera, frameHeightPx) {
  const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const toHead = headWorldPos.clone().sub(camera.position);
  const depth = Math.max(0.1, toHead.dot(camForward));
  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const visibleHeight = 2 * depth * Math.tan(fovRad * 0.5);
  return visibleHeight / frameHeightPx;
}

function appendShapeTris(out, idxOffset, geo, tx, ty, rot, sx, sy) {
  const pos = geo.attributes.position;
  const idx = geo.index;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const count = idx ? idx.count : pos.count;
  for (let i = 0; i < count; i++) {
    const vi = idx ? idx.getX(i) : i;
    const lx = pos.getX(vi) * sx;
    const ly = pos.getY(vi) * sy;
    const rx = lx * c - ly * s + tx;
    const ry = lx * s + ly * c + ty;
    const p = (idxOffset + i) * 3;
    if (p + 2 < out.length) {
      out[p] = rx;
      out[p + 1] = ry;
      out[p + 2] = 0;
    }
  }
  return idxOffset + count;
}

function appendLimbTris(out, idxOffset, mesh) {
  const pos = mesh.geometry.attributes.position;
  const idx = mesh.geometry.index;
  const count = idx ? idx.count : pos.count;
  for (let i = 0; i < count; i++) {
    const vi = idx ? idx.getX(i) : i;
    const p = (idxOffset + i) * 3;
    if (p + 2 < out.length) {
      out[p] = pos.getX(vi);
      out[p + 1] = pos.getY(vi);
      out[p + 2] = 0;
    }
  }
  return idxOffset + count;
}

export function createCharacter(def = {}) {
  if (def.species === 'emu') {
    return createEmu(def);
  }
  const H = HEAD_DIAMETER_M;
  const id = String(def.id || 'char');
  const bodyH = typeof def.bodyH === 'number' ? def.bodyH : 1.0;
  const bodyType = def.body || 'bean';
  const bodyColor = def.color || '#d9a520';
  const hairKey = String(def.hair || '').trim().toLowerCase().replace(/[-_\s]+/g, '');
  const isBald = hairKey === 'bald' || hairKey === 'baldshine';
  const isAlwaysShiny = hairKey === 'baldshine';
  let isShiny = (isAlwaysShiny || Boolean(def.shiny)) && isBald;
  const hipBaseY = 1.0 * H;

  const group = new THREE.Group();
  const rigGroup = new THREE.Group();
  group.add(rigGroup);

  const outlineMat = makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -0.5, offsetUnits: -0.5 });
  const limbMat = makeInkMaterial(LIMB_COLOR, { offsetFactor: -1, offsetUnits: -1 });

  // Contact shadow ellipse on ground under feet
  const contactShadow = createContactShadowMesh(H);
  group.add(contactShadow);

  // Body assembly
  const bodyGroup = new THREE.Group();
  rigGroup.add(bodyGroup);
  const bodyContour = buildBodyContour(bodyType, bodyH, H, 72);
  const bodyGeo = shapeGeometryFromContour(bodyContour, true);
  const bodyTex = createVerticalGradientTexture(bodyColor);
  const bodyMat = new THREE.MeshBasicMaterial({
    map: bodyTex,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const bodyFill = new THREE.Mesh(bodyGeo, bodyMat);
  bodyFill.position.z = 0.0;
  bodyGroup.add(bodyFill);

  const bodyOutline = createOutlineRibbon(bodyContour, outlineMat, -0.003);
  bodyGroup.add(bodyOutline);
  const bodyRim = createRimRibbon(bodyContour, -0.0025);
  bodyGroup.add(bodyRim);

  const bodyDetails = createBodyDetails(def, bodyH, H);
  bodyDetails.position.z = 0.002;
  bodyGroup.add(bodyDetails);

  // Head assembly
  const headGroup = new THREE.Group();
  rigGroup.add(headGroup);
  const headContour = buildHeadContour(H, 96);
  const headGeo = shapeGeometryFromContour(headContour, false);
  const headMat = makeInkMaterial(HEAD_BASE_COLOR, { offsetFactor: -1.2, offsetUnits: -1.2 });
  const headFill = new THREE.Mesh(headGeo, headMat);
  headFill.position.z = 0.008;
  headGroup.add(headFill);

  const headOutline = createOutlineRibbon(headContour, outlineMat, 0.006);
  headGroup.add(headOutline);
  const headRim = createRimRibbon(headContour, 0.0065);
  headGroup.add(headRim);

  const hairHat = createHairOrHat(def, H, outlineMat);
  hairHat.group.position.z = 0.010;
  headGroup.add(hairHat.group);
  if (hairHat.hasHat) {
    rigGroup.add(hairHat.hatGroup);
  }

  const faceLayer = createFaceLayer(H);
  faceLayer.group.position.z = 0.015;
  headGroup.add(faceLayer.group);

  // Optional specular sheen for bald heads (opt-in via shiny: true)
  const sheenCanvas = document.createElement('canvas');
  sheenCanvas.width = 128;
  sheenCanvas.height = 128;
  const sCtx = sheenCanvas.getContext('2d');
  const domeGrad = sCtx.createRadialGradient(64, 64, 24, 64, 64, 62);
  domeGrad.addColorStop(0.0, 'rgba(215, 210, 198, 0.0)');
  domeGrad.addColorStop(0.65, 'rgba(215, 210, 198, 0.12)');
  domeGrad.addColorStop(1.0, 'rgba(195, 188, 174, 0.34)');
  sCtx.fillStyle = domeGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const specGrad = sCtx.createRadialGradient(82, 42, 2, 82, 42, 26);
  specGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
  specGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.45)');
  specGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  sCtx.fillStyle = specGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const sheenTex = new THREE.CanvasTexture(sheenCanvas);
  sheenTex.colorSpace = THREE.SRGBColorSpace;
  const sheenMat = new THREE.MeshBasicMaterial({
    map: sheenTex,
    transparent: true,
    toneMapped: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1.5,
    polygonOffsetUnits: -1.5,
  });
  const sheenMesh = new THREE.Mesh(new THREE.CircleGeometry(0.49 * H, 48), sheenMat);
  sheenMesh.scale.set(1.0, 0.92, 1.0);
  sheenMesh.position.z = 0.011;
  sheenMesh.visible = false;
  headGroup.add(sheenMesh);

  // Crisp cartoon painted gleam for hair: "baldshine" (flat unlit, shows under every light preset)
  const baldGleamGroup = new THREE.Group();
  baldGleamGroup.position.z = 0.0114;
  baldGleamGroup.visible = isAlwaysShiny;

  function buildCrescentShape(rx, ry, a0, a1, maxHalfW, segs = 28) {
    const left = [];
    const right = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const a = lerp(a0, a1, u);
      const cx = Math.cos(a) * rx;
      const cy = Math.sin(a) * ry;
      let tx = -rx * Math.sin(a);
      let ty = ry * Math.cos(a);
      const tLen = Math.hypot(tx, ty) || 1;
      tx /= tLen;
      ty /= tLen;
      const nx = ty;
      const ny = -tx;
      const hw = maxHalfW * Math.pow(Math.sin(u * Math.PI), 0.65);
      left.push([cx + nx * hw, cy + ny * hw]);
      right.push([cx - nx * hw, cy - ny * hw]);
    }
    const shape = new THREE.Shape();
    shape.moveTo(left[0][0], left[0][1]);
    for (let i = 1; i < left.length; i++) shape.lineTo(left[i][0], left[i][1]);
    for (let i = right.length - 1; i >= 1; i--) shape.lineTo(right[i][0], right[i][1]);
    shape.closePath();
    return shape;
  }

  const gleamRx = 0.40 * H;
  const gleamRy = 0.368 * H;
  const gleamA0 = 1.99;
  const gleamA1 = 2.58;
  const dotAngle = 2.74;
  const dotX = Math.cos(dotAngle) * gleamRx;
  const dotY = Math.sin(dotAngle) * gleamRy;

  const gleamHaloMat = makeInkMaterial(0x9e978a, {
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    offsetFactor: -1.5,
    offsetUnits: -1.5,
  });
  const gleamWhiteMat = makeInkMaterial(0xffffff, {
    offsetFactor: -1.8,
    offsetUnits: -1.8,
  });

  const gleamCrescentHalo = new THREE.Mesh(
    new THREE.ShapeGeometry(buildCrescentShape(gleamRx, gleamRy, gleamA0 - 0.03, gleamA1 + 0.03, 0.029 * H)),
    gleamHaloMat
  );
  const gleamCrescent = new THREE.Mesh(
    new THREE.ShapeGeometry(buildCrescentShape(gleamRx, gleamRy, gleamA0, gleamA1, 0.021 * H)),
    gleamWhiteMat
  );
  gleamCrescent.position.z = 0.0004;

  const gleamDotHalo = new THREE.Mesh(new THREE.CircleGeometry(0.028 * H, 18), gleamHaloMat);
  gleamDotHalo.position.set(dotX, dotY, 0);
  const gleamDot = new THREE.Mesh(new THREE.CircleGeometry(0.020 * H, 18), gleamWhiteMat);
  gleamDot.position.set(dotX, dotY, 0.0004);

  baldGleamGroup.add(gleamCrescentHalo, gleamCrescent, gleamDotHalo, gleamDot);
  headGroup.add(baldGleamGroup);

  // Limbs (draw order: far arm -0.016, far leg -0.012, near leg +0.004, near arm +0.018)
  const armL = createLimbRibbon(limbMat);
  armL.position.z = -0.016;
  const armR = createLimbRibbon(limbMat);
  armR.position.z = 0.018;
  const legL = createLimbRibbon(limbMat);
  legL.position.z = -0.012;
  const legR = createLimbRibbon(limbMat);
  legR.position.z = 0.004;
  rigGroup.add(armL, legL, legR, armR);

  // Hands (0.12 H diameter = 0.06 H radius) & Feet (0.18 H half-capsule nubs)
  const handGeo = new THREE.CircleGeometry(0.06 * H, 16);
  const handL = new THREE.Mesh(handGeo, limbMat);
  handL.position.z = -0.0155;
  const handR = new THREE.Mesh(handGeo, limbMat);
  handR.position.z = 0.0185;

  const footLGeo = shapeGeometryFromContour(buildHalfCapsuleFootContour(H, -1), false);
  const footRGeo = shapeGeometryFromContour(buildHalfCapsuleFootContour(H, 1), false);
  const footL = new THREE.Mesh(footLGeo, limbMat);
  footL.position.z = -0.0115;
  const footR = new THREE.Mesh(footRGeo, limbMat);
  footR.position.z = 0.0045;
  rigGroup.add(handL, handR, footL, footR);

  // Held props (z = +0.022)
  const props = createPropsSet(H, outlineMat, def);
  props.group.position.z = 0.022;
  rigGroup.add(props.group);

  // Hidden merged silhouette mesh for crisp cast shadows (stick legs included)
  const MAX_SHADOW_VERTS = 2400;
  const shadowPositions = new Float32Array(MAX_SHADOW_VERTS * 3);
  const shadowGeo = new THREE.BufferGeometry();
  shadowGeo.setAttribute('position', new THREE.BufferAttribute(shadowPositions, 3));
  const shadowMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.castShadow = true;
  shadowMesh.receiveShadow = false;
  shadowMesh.frustumCulled = false;
  shadowMesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  rigGroup.add(shadowMesh);

  // Deterministic schedules (pure functions of frame)
  const poseSchedule = [];
  const talkRanges = [];
  const impacts = [];
  const leaps = [];
  const holds = [];
  const hatKnocks = [];
  let currentFace = { eyes: 'dot', brows: 'flat', mouth: 'line', extras: [] };
  const sampleIdle = createIdleSampler(id);

  function setShiny(val) {
    isShiny = (isAlwaysShiny || Boolean(val)) && isBald;
  }

  function setPose(name, opts = {}) {
    const at = typeof opts.at === 'number' ? Math.round(opts.at) : 0;
    const existing = poseSchedule.find((p) => p.at === at);
    if (existing) {
      if (existing.name === name) return;
      existing.name = name;
      return;
    }
    poseSchedule.push({ at, name });
    poseSchedule.sort((a, b) => a.at - b.at);
  }

  function setFace(faceSpec = {}) {
    currentFace = resolveFaceSpec(faceSpec);
  }

  function talk(startFrame, endFrame) {
    const s = Math.round(startFrame);
    const e = Math.round(endFrame);
    if (!talkRanges.some((r) => r.startFrame === s && r.endFrame === e)) {
      talkRanges.push({ startFrame: s, endFrame: e });
    }
  }

  function impact(frame) {
    const f = Math.round(frame);
    if (!impacts.includes(f)) impacts.push(f);
  }

  function leap(frame) {
    const f = Math.round(frame);
    if (!leaps.includes(f)) leaps.push(f);
  }

  function holdFrom(frame, n) {
    const start = Math.round(frame);
    const end = start + Math.round(n);
    if (!holds.some((h) => h.start === start && h.end === end)) {
      holds.push({ start, end });
    }
  }

  function hatKnock(spec = {}) {
    const at = Math.round(spec.at ?? 0);
    const endFrame = typeof spec.endFrame === 'number' ? Math.round(spec.endFrame) : Infinity;
    const dir = Array.isArray(spec.dir) ? spec.dir : [1, 1, 0];
    const stomp = Boolean(spec.stomp);
    const fps = typeof spec.fps === 'number' && spec.fps > 0 ? spec.fps : 30;
    if (!hatKnocks.some((k) => k.at === at && k.endFrame === endFrame)) {
      hatKnocks.push({ at, endFrame, dir, stomp, fps });
      hatKnocks.sort((a, b) => a.at - b.at);
    }
  }

  function evalHatKnockAt(frame, headWorldY, groundY, charScale, originWorld) {
    let active = null;
    for (let i = 0; i < hatKnocks.length; i++) {
      const k = hatKnocks[i];
      if (frame >= k.at && frame < k.endFrame) active = k;
    }
    if (!active) return null;

    const dt = (frame - active.at) / active.fps;
    const brimOffset = 0.3864 * H * charScale;
    const y0 = headWorldY + brimOffset;
    const yLand = groundY + 0.03 * H * charScale;
    const vx = (active.dir[0] ?? 1) * 1.4;
    const vy = Math.max(0.8, active.dir[1] ?? 1) * 2.6;
    const vz = (active.dir[2] ?? 0) * 1.4;
    const g = 9.8;
    const disc = vy * vy + 2 * g * (y0 - yLand);
    const tLand = (vy + Math.sqrt(Math.max(0, disc))) / g;
    const tAir = Math.min(dt, tLand);

    const wx = originWorld.x + vx * tAir;
    const wz = originWorld.z + vz * tAir;
    const wy = dt < tLand ? (y0 + vy * dt - 0.5 * g * dt * dt) : yLand;
    const spinZ = dt < tLand ? -Math.sign(vx || 1) * dt * 8.5 : 0;

    let scaleX = 1;
    let scaleY = 1;
    if (active.stomp && dt >= tLand + 0.5) {
      const s = clamp((dt - (tLand + 0.5)) / 0.1, 0, 1);
      scaleX = lerp(1, 1.35, s);
      scaleY = lerp(1, 0.15, s);
    }
    return { wx, wy, wz, spinZ, scaleX, scaleY };
  }

  function hasExtra(targetNorm) {
    const norm = (s) => String(s || '').trim().toLowerCase().replace(/[-_\s]+/g, '');
    if (Array.isArray(currentFace.extras) && currentFace.extras.some((e) => norm(e) === targetNorm)) return true;
    if (Array.isArray(def.extras) && def.extras.some((e) => norm(e) === targetNorm)) return true;
    return false;
  }

  function applyHeadTint(light) {
    if (hasExtra('rage')) {
      headMat.color.setHex(0x7a3fb0);
      return;
    }
    if (hasExtra('pale')) {
      headMat.color.setHex(0xbfd8e6);
      return;
    }
    const col = new THREE.Color(HEAD_BASE_COLOR);
    if (light?.ambient) {
      const amb = light.ambient.isColor ? light.ambient : new THREE.Color(light.ambient);
      col.lerp(amb, 0.15);
    }
    const lum = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b;
    if (lum < 0.84 && lum > 1e-5) {
      col.multiplyScalar(0.84 / lum);
      const maxC = Math.max(col.r, col.g, col.b);
      if (maxC > 1) {
        const excess = maxC - 1;
        col.r = clamp(col.r, 0, 1);
        col.g = clamp(col.g, 0, 1);
        col.b = clamp(col.b, 0, 1);
        const lum2 = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b;
        if (lum2 < 0.84) {
          col.lerp(new THREE.Color(1, 1, 1), clamp((0.84 - lum2) / Math.max(1e-4, 1 - lum2) + excess * 0.01, 0, 1));
        }
      }
    }
    headMat.color.copy(col);
  }

  function update(frame, camera, light) {
    group.updateWorldMatrix(true, false);
    contactShadow.visible = !group.userData.riding;

    // 1. Billboard toward camera (preserving seat up-axis when riding a vehicle)
    if (camera) {
      const wp = new THREE.Vector3();
      group.getWorldPosition(wp);
      if (group.userData.riding) {
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(group.quaternion).normalize();
        const fwd = camera.position.clone().sub(wp).normalize();
        const right = new THREE.Vector3().crossVectors(up, fwd);
        if (right.lengthSq() < 1e-6) {
          right.set(1, 0, 0).applyQuaternion(group.quaternion);
        }
        right.normalize();
        const fwdOrtho = new THREE.Vector3().crossVectors(right, up).normalize();
        group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, fwdOrtho));
      } else {
        group.rotation.y = Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z);
      }
      group.updateWorldMatrix(true, false);
    }

    // 2. Check hold-and-hit freeze
    let activeHold = null;
    for (let i = 0; i < holds.length; i++) {
      const h = holds[i];
      if (frame >= h.start && frame < h.end) {
        activeHold = h;
        break;
      }
    }
    const poseFrame = activeHold ? activeHold.start : frame;
    const faceFrame = activeHold ? activeHold.start : frame;
    const idleAmp = activeHold ? 0.3 : 1.0;

    // 3. Evaluate pose + squash/leap
    const { pose, activeName } = evaluatePoseSchedule(poseSchedule, poseFrame, bodyH, id);
    const headRestLocalY = (bodyH - 0.092 + 0.46) * H; // 10% head overlap over body top

    // Compute worldPerPx at head position
    const headWorldPos = new THREE.Vector3(0, hipBaseY + headRestLocalY, 0);
    group.localToWorld(headWorldPos);
    const charScale = Math.max(1e-4, group.scale.x);
    const worldHeadDiam = H * charScale;
    const headPx = camera ? projectedDiameterPx(headWorldPos, worldHeadDiam, camera, FRAME_HEIGHT_PX) : 220;
    const worldPerPx = camera ? worldUnitsPerPixelAt(headWorldPos, camera, FRAME_HEIGHT_PX) : H / 220;

    const outlinePx = clamp(0.047 * headPx, 5, 16);
    const limbPx = clamp(0.03 * headPx, 3.5, 11);
    const outlineLocal = (outlinePx * worldPerPx) / charScale;
    const limbLocal = (limbPx * worldPerPx) / charScale;

    // 4. Idle life + impact/leap
    const idle = sampleIdle(frame, H, worldPerPx / charScale, idleAmp);
    const squashTotal = pose.squash * idle.breathSquash * impactSquashAt(impacts, frame);
    const scaleY = squashTotal;
    const scaleX = 1 / Math.sqrt(Math.max(0.25, squashTotal));
    const leapScale = leapHeadScaleAt(leaps, frame);

    const hipX = (pose.bodyOffset[0] * H + idle.weightShiftX) * scaleX;
    const hipY = (hipBaseY + pose.bodyOffset[1] * H) * scaleY;

    bodyGroup.position.set(hipX, hipY, 0);
    bodyGroup.rotation.z = pose.bodyTilt;
    bodyGroup.scale.set(scaleX, scaleY, 1);

    const cosB = Math.cos(pose.bodyTilt);
    const sinB = Math.sin(pose.bodyTilt);
    function bodyPtToChar(ptH, applyTilt = true) {
      let px = ptH[0] * H;
      let py = ptH[1] * H;
      if (applyTilt) {
        const rx = px * cosB - py * sinB;
        const ry = px * sinB + py * cosB;
        px = rx;
        py = ry;
      }
      return [hipX + px * scaleX, hipY + py * scaleY];
    }

    // Head placement (anchored at top of body, overlapping 10%)
    const headBase = bodyPtToChar([pose.headOffset[0], bodyH + 0.368 + pose.headOffset[1]], true);
    headGroup.position.set(headBase[0], headBase[1] + idle.headBobY, 0);
    headGroup.rotation.z = pose.bodyTilt * 0.5 + pose.headTilt;
    headGroup.scale.setScalar(leapScale);

    // Top-down bald dome pitch + specular sheen (only when hair === 'bald' and shiny === true)
    let elev = 0;
    if (camera) {
      const dx = camera.position.x - headWorldPos.x;
      const dy = camera.position.y - headWorldPos.y;
      const dz = camera.position.z - headWorldPos.z;
      elev = Math.atan2(dy, Math.hypot(dx, dz));
    }
    const isLookup = String(activeName || '').trim().toLowerCase().replace(/[-_\s]+/g, '') === 'lookup';
    if (isShiny && elev > 0.61) {
      const pk = clamp((elev - 0.61) / (1.31 - 0.61), 0, 1);
      const sp = pk * pk * (3 - 2 * pk);
      headGroup.rotation.x = -elev * sp;
    } else {
      headGroup.rotation.x = 0;
    }
    sheenMesh.visible = isShiny && !isAlwaysShiny;
    baldGleamGroup.visible = isAlwaysShiny && !hasExtra('rage');
    faceLayer.group.visible = !(isShiny && elev > 0.96 && !isLookup);

    // Hat placement (on head before knock, or world-space ballistic arc after knock)
    let hatKnocked = false;
    if (hairHat.hasHat) {
      const originWorld = group.position;
      const knock = evalHatKnockAt(frame, originWorld.y + (hipBaseY + headRestLocalY) * charScale, originWorld.y, charScale, originWorld);
      if (knock) {
        hatKnocked = true;
        const localPos = group.worldToLocal(new THREE.Vector3(knock.wx, knock.wy, knock.wz));
        hairHat.hatGroup.position.set(localPos.x, localPos.y - 0.3864 * H * knock.scaleY, localPos.z + 0.010);
        hairHat.hatGroup.rotation.set(0, 0, knock.spinZ);
        hairHat.hatGroup.scale.set(knock.scaleX, knock.scaleY, 1);
      } else {
        hairHat.hatGroup.position.set(headGroup.position.x, headGroup.position.y, 0.010);
        hairHat.hatGroup.rotation.set(0, 0, headGroup.rotation.z);
        hairHat.hatGroup.scale.setScalar(leapScale);
      }
    }

    // 5. Face + talk mouth cycling
    let faceToShow = currentFace;
    for (let i = 0; i < talkRanges.length; i++) {
      const tr = talkRanges[i];
      if (faceFrame >= tr.startFrame && faceFrame <= tr.endFrame) {
        const m = talkMouthAt(id, tr.startFrame, tr.endFrame, faceFrame);
        if (m) faceToShow = { ...currentFace, mouth: m };
        break;
      }
    }
    faceLayer.apply(faceToShow, def.extras, faceFrame, { hasHat: hairHat.hasHat && !hatKnocked });

    // 6. Limbs, hands, feet, props
    const normActive = String(activeName || '').trim().toLowerCase().replace(/[-_\s]+/g, '');
    const isBinoc = normActive === 'binocularsup';
    const isGrabHead = normActive === 'grabhead';
    const shY = bodyH * 0.72;
    const headCenterY = bodyH + 0.368 + pose.headOffset[1];
    const armLPose = isGrabHead
      ? { root: [-0.38, shY], ctrl: [-0.84, shY + 0.18], end: [-0.50, headCenterY] }
      : pose.armL;
    const armRPose = isGrabHead
      ? { root: [0.38, shY], ctrl: [0.84, shY + 0.18], end: [0.50, headCenterY] }
      : pose.armR;

    const frontArmL = isBinoc || isGrabHead;
    armL.position.z = frontArmL ? 0.018 : -0.016;
    const armLRoot = bodyPtToChar(armLPose.root, true);
    const armLCtrl = bodyPtToChar(armLPose.ctrl, true);
    const armLEnd = bodyPtToChar(armLPose.end, true);
    updateLimbRibbon(armL, armLRoot, armLCtrl, armLEnd, limbLocal);
    handL.position.set(armLEnd[0], armLEnd[1], frontArmL ? 0.0185 : -0.0155);

    const armRRoot = bodyPtToChar(armRPose.root, true);
    const armRCtrl = bodyPtToChar(armRPose.ctrl, true);
    const armREnd = bodyPtToChar(armRPose.end, true);
    updateLimbRibbon(armR, armRRoot, armRCtrl, armREnd, limbLocal);
    handR.position.set(armREnd[0], armREnd[1], 0.0185);

    const legLRoot = bodyPtToChar(pose.legL.root, false);
    const legLCtrl = bodyPtToChar(pose.legL.ctrl, false);
    const legLEnd = bodyPtToChar(pose.legL.end, false);
    updateLimbRibbon(legL, legLRoot, legLCtrl, legLEnd, limbLocal);
    footL.position.set(legLEnd[0], legLEnd[1], -0.0115);

    const legRRoot = bodyPtToChar(pose.legR.root, false);
    const legRCtrl = bodyPtToChar(pose.legR.ctrl, false);
    const legREnd = bodyPtToChar(pose.legR.end, false);
    updateLimbRibbon(legR, legRRoot, legRCtrl, legREnd, limbLocal);
    footR.position.set(legREnd[0], legREnd[1], 0.0045);

    const hasGown = Boolean(bodyDetails.userData.hasGown);
    legL.visible = !hasGown;
    legR.visible = !hasGown;
    bodyDetails.userData.updateForPose?.(pose);
    bodyDetails.userData.updateSmoke?.(hasExtra('smoke'), faceFrame);

    props.updateForPose(activeName, armLEnd, armREnd, frame, currentFace.extras);

    // 7. Update screen-space outline widths
    updateOutlineRibbon(bodyOutline, outlineLocal);
    updateOutlineRibbon(headOutline, outlineLocal / leapScale);
    for (let i = 0; i < hairHat.outlineMeshes.length; i++) {
      updateOutlineRibbon(hairHat.outlineMeshes[i], outlineLocal / leapScale);
    }
    const hatOutlineW = hatKnocked ? outlineLocal : outlineLocal / leapScale;
    for (let i = 0; i < hairHat.hatOutlineMeshes.length; i++) {
      updateOutlineRibbon(hairHat.hatOutlineMeshes[i], hatOutlineW);
    }
    for (let i = 0; i < props.outlineMeshes.length; i++) {
      updateOutlineRibbon(props.outlineMeshes[i], outlineLocal);
    }

    // 8. Head tint + optional rim light
    applyHeadTint(light);
    if (light?.rim && light.rim.dir) {
      const d = light.rim.dir;
      const dirWorld = d.isVector3 ? d.clone() : new THREE.Vector3(d[0] || 0, d[1] || 0, d[2] || 0);
      const invQ = group.quaternion.clone().invert();
      dirWorld.applyQuaternion(invQ);
      const strength = typeof light.rim.strength === 'number' ? light.rim.strength : 1.0;
      const rimPx = clamp(2 + 2 * strength, 2, 4);
      const rimLocal = (rimPx * worldPerPx) / charScale;
      updateRimRibbon(bodyRim, dirWorld.x, dirWorld.y, light.rim.color, strength, outlineLocal, rimLocal);
      updateRimRibbon(headRim, dirWorld.x, dirWorld.y, light.rim.color, strength, outlineLocal / leapScale, rimLocal / leapScale);
      for (let i = 0; i < hairHat.rimMeshes.length; i++) {
        updateRimRibbon(hairHat.rimMeshes[i], dirWorld.x, dirWorld.y, light.rim.color, strength, outlineLocal / leapScale, rimLocal / leapScale);
      }
      const hatRimW = hatKnocked ? rimLocal : rimLocal / leapScale;
      for (let i = 0; i < hairHat.hatRimMeshes.length; i++) {
        updateRimRibbon(hairHat.hatRimMeshes[i], dirWorld.x, dirWorld.y, light.rim.color, strength, hatOutlineW, hatRimW);
      }
    } else {
      bodyRim.visible = false;
      headRim.visible = false;
      for (let i = 0; i < hairHat.rimMeshes.length; i++) {
        hairHat.rimMeshes[i].visible = false;
      }
      for (let i = 0; i < hairHat.hatRimMeshes.length; i++) {
        hairHat.hatRimMeshes[i].visible = false;
      }
    }

    // 9. Update merged silhouette mesh for shadow casting
    let vCount = 0;
    vCount = appendShapeTris(shadowPositions, vCount, bodyGeo, hipX, hipY, pose.bodyTilt, scaleX, scaleY);
    vCount = appendShapeTris(shadowPositions, vCount, headGeo, headGroup.position.x, headGroup.position.y, headGroup.rotation.z, leapScale, leapScale);
    for (let i = 0; i < hairHat.group.children.length; i++) {
      const child = hairHat.group.children[i];
      if (child.isMesh && child.geometry?.type === 'ShapeGeometry') {
        vCount = appendShapeTris(shadowPositions, vCount, child.geometry, headGroup.position.x, headGroup.position.y, headGroup.rotation.z, leapScale, leapScale);
      }
    }
    vCount = appendLimbTris(shadowPositions, vCount, armL);
    vCount = appendLimbTris(shadowPositions, vCount, armR);
    if (!hasGown) {
      vCount = appendLimbTris(shadowPositions, vCount, legL);
      vCount = appendLimbTris(shadowPositions, vCount, legR);
    }
    vCount = appendShapeTris(shadowPositions, vCount, handGeo, handL.position.x, handL.position.y, 0, 1, 1);
    vCount = appendShapeTris(shadowPositions, vCount, handGeo, handR.position.x, handR.position.y, 0, 1, 1);
    vCount = appendShapeTris(shadowPositions, vCount, footLGeo, footL.position.x, footL.position.y, 0, 1, 1);
    vCount = appendShapeTris(shadowPositions, vCount, footRGeo, footR.position.x, footR.position.y, 0, 1, 1);
    shadowGeo.attributes.position.needsUpdate = true;
    shadowGeo.setDrawRange(0, Math.min(vCount, MAX_SHADOW_VERTS));
    shadowGeo.computeBoundingSphere();
  }

  function dispose() {
    bodyTex.dispose();
    sheenTex.dispose();
    contactShadow.userData.texture?.dispose?.();
    faceLayer.dispose();
    group.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose?.();
        obj.material?.dispose?.();
        obj.customDepthMaterial?.dispose?.();
      }
    });
  }

  return {
    group,
    setPose,
    setFace,
    setShiny,
    talk,
    impact,
    leap,
    holdFrom,
    hatKnock,
    update,
    dispose,
  };
}
