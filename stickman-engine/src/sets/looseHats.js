import * as THREE from 'three';
import { rng, clamp, lerp } from '../core/time.js';

const DEFAULT_MAX_HATS = 120;

function mergeColoredGeos(parts) {
  let totalVerts = 0;
  let totalIdx = 0;
  for (const p of parts) {
    totalVerts += p.geo.attributes.position.count;
    totalIdx += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const indices = new Uint32Array(totalIdx);

  let vOff = 0;
  let iOff = 0;
  const col = new THREE.Color();
  for (const p of parts) {
    const pos = p.geo.attributes.position;
    const norm = p.geo.attributes.normal;
    col.setHex(p.color);
    for (let i = 0; i < pos.count; i++) {
      const k = (vOff + i) * 3;
      positions[k] = pos.getX(i);
      positions[k + 1] = pos.getY(i);
      positions[k + 2] = pos.getZ(i);
      normals[k] = norm.getX(i);
      normals[k + 1] = norm.getY(i);
      normals[k + 2] = norm.getZ(i);
      colors[k] = col.r;
      colors[k + 1] = col.g;
      colors[k + 2] = col.b;
    }
    if (p.geo.index) {
      const idx = p.geo.index;
      for (let i = 0; i < idx.count; i++) {
        indices[iOff + i] = idx.getX(i) + vOff;
      }
      iOff += idx.count;
    } else {
      for (let i = 0; i < pos.count; i++) {
        indices[iOff + i] = vOff + i;
      }
      iOff += pos.count;
    }
    vOff += pos.count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

function createStrawHatGeometry() {
  // Matches hairHatsProps.js strawhat (#e8c872 crown & brim, dark band)
  const crown = new THREE.CylinderGeometry(0.15, 0.16, 0.12, 14);
  crown.translate(0, 0.06, 0);
  const band = new THREE.CylinderGeometry(0.162, 0.162, 0.032, 14);
  band.translate(0, 0.026, 0);
  const brim = new THREE.CylinderGeometry(0.31, 0.31, 0.022, 16);
  brim.translate(0, 0.011, 0);
  const merged = mergeColoredGeos([
    { geo: crown, color: 0xe8c872 },
    { geo: band, color: 0x231a17 },
    { geo: brim, color: 0xe8c872 },
  ]);
  crown.dispose();
  band.dispose();
  brim.dispose();
  return merged;
}

function resolveAnchorInto(val, anchors, fallback, out) {
  if (typeof val === 'string' && anchors[val]) {
    const a = anchors[val];
    out[0] = a[0] ?? 0;
    out[1] = a[1] ?? 0;
    out[2] = a[2] ?? 0;
    return out;
  }
  if (Array.isArray(val)) {
    if (val.length === 2) {
      out[0] = val[0];
      out[1] = 0;
      out[2] = val[1];
      return out;
    }
    if (val.length >= 3) {
      out[0] = val[0];
      out[1] = val[1];
      out[2] = val[2];
      return out;
    }
  }
  out[0] = fallback[0];
  out[1] = fallback[1];
  out[2] = fallback[2];
  return out;
}

export function createLooseHats(opts = {}, context = {}) {
  const maxCount = clamp(Math.round(opts.maxCount ?? DEFAULT_MAX_HATS), 1, 500);
  const seed = opts.seed || 'looseHats:default';
  const anchors = context.anchors || {};

  const group = new THREE.Group();
  const disposables = [];

  const hatGeo = createStrawHatGeometry();
  const hatMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  disposables.push(hatGeo, hatMat);

  const hatMesh = new THREE.InstancedMesh(hatGeo, hatMat, maxCount);
  hatMesh.frustumCulled = false;
  hatMesh.castShadow = true;
  group.add(hatMesh);

  const rand = rng(`looseHats:${seed}`);
  const hatParams = [];
  for (let i = 0; i < maxCount; i++) {
    const ang = rand() * Math.PI * 2;
    const r = Math.sqrt(rand());
    hatParams.push({
      dirX: Math.cos(ang),
      dirZ: Math.sin(ang),
      radial: r,
      speed: 0.6 + rand() * 0.9,
      arcBoost: rand() * 1.1,
      phase01: rand(),
      phase: rand() * Math.PI * 2,
      spinX: (rand() > 0.5 ? 1 : -1) * (5 + rand() * 6),
      spinY: (rand() > 0.5 ? 1 : -1) * (6 + rand() * 7),
      spinZ: (rand() > 0.5 ? 1 : -1) * (4 + rand() * 6),
      landRotY: rand() * Math.PI * 2,
    });
  }

  let currentAnims = [];
  const dummy = new THREE.Object3D();

  function hideHat(idx) {
    dummy.position.set(0, -10, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    hatMesh.setMatrixAt(idx, dummy.matrix);
  }

  const defaultFlyPos = [0, 1.2, 0];
  const defaultAreaPos = [0, 0, 0];
  const tmpPos = [0, 0, 0];

  function evalFly(a, j, idx, tRel) {
    const h = hatParams[idx];
    const n = Math.max(1, a.n ?? 12);
    const dur = Math.max(0.1, a.dur ?? 1.2);
    const fromPos = resolveAnchorInto(a.from, anchors, defaultFlyPos, tmpPos);
    const t0 = (a.t ?? 0) + (j / n) * Math.min(0.25, dur * 0.25);
    const dt = tRel - t0;
    if (dt < 0) {
      hideHat(idx);
      return;
    }

    const flightDur = dur * (0.72 + 0.28 * h.phase01);
    const p = clamp(dt / flightDur, 0, 1);
    const spread = 1.4 + h.speed * 2.2;
    const x = fromPos[0] + h.dirX * spread * p;
    const z = fromPos[2] + h.dirZ * spread * p;
    const yStart = fromPos[1] > 0.25 ? fromPos[1] : 1.25;
    const y = lerp(yStart, 0.0, p) + Math.sin(p * Math.PI) * (1.5 + h.arcBoost);

    dummy.position.set(x, y, z);
    if (p < 1) {
      dummy.rotation.set(h.spinX * dt, h.spinY * dt, h.spinZ * dt);
    } else {
      dummy.rotation.set(0, h.landRotY, 0);
    }
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    hatMesh.setMatrixAt(idx, dummy.matrix);
  }

  function evalRain(a, j, idx, tRel) {
    const h = hatParams[idx];
    const n = Math.max(1, a.n ?? 24);
    const dur = Math.max(0.2, a.dur ?? 2.0);
    const areaPos = resolveAnchorInto(a.area, anchors, defaultAreaPos, tmpPos);
    const radius = a.radius ?? 4.0;
    const t0 = (a.t ?? 0) + (j / n) * dur * 0.6;
    const dt = tRel - t0;
    if (dt < 0) {
      hideHat(idx);
      return;
    }

    const fallDur = 0.85 + h.phase01 * 0.45;
    const p = clamp(dt / fallDur, 0, 1);
    const x0 = areaPos[0] + h.dirX * h.radial * radius;
    const z0 = areaPos[2] + h.dirZ * h.radial * radius;
    const flutter = (1 - p) * Math.sin(dt * 4.5 + h.phase) * 0.25;
    const y = areaPos[1] + lerp(6.8 + h.phase01 * 2.0, 0.0, p); // lands on the anchor's height (a lectern top)

    dummy.position.set(x0 + flutter, y, z0 + flutter * 0.7);
    if (p < 1) {
      dummy.rotation.set(h.spinX * dt * 0.8, h.spinY * dt, h.spinZ * dt * 0.8);
    } else {
      dummy.rotation.set(0, h.landRotY, 0);
    }
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    hatMesh.setMatrixAt(idx, dummy.matrix);
  }

  function evalPile(a, j, idx, tRel) {
    const h = hatParams[idx];
    const n = Math.max(1, a.n ?? 20);
    const dur = Math.max(0.1, a.dur ?? 1.5);
    const atPos = resolveAnchorInto(a.at, anchors, defaultAreaPos, tmpPos);
    const t0 = (a.t ?? 0) + (j / n) * dur;
    if (tRel < t0) {
      hideHat(idx);
      return;
    }

    const r = Math.sqrt((j + 0.5) / n) * (a.radius ?? 1.15);
    const x = atPos[0] + h.dirX * r;
    const z = atPos[2] + h.dirZ * r;
    const y = atPos[1] + (j % 4) * 0.008;

    dummy.position.set(x, y, z);
    dummy.rotation.set(0, h.landRotY, 0);
    // Crushed flat: y scale 0.15, ovalised X vs Z
    dummy.scale.set(1.28, 0.15, 0.78);
    dummy.updateMatrix();
    hatMesh.setMatrixAt(idx, dummy.matrix);
  }

  function update(frame) {
    const tRel = (typeof frame === 'number' ? frame : 0) / 30;
    let cursor = 0;

    for (let s = 0; s < currentAnims.length && cursor < maxCount; s++) {
      const a = currentAnims[s];
      if (!a) continue;
      const n = Math.min(maxCount - cursor, Math.max(0, Math.round(a.n ?? 12)));
      for (let j = 0; j < n; j++) {
        const idx = cursor + j;
        if (a.do === 'fly') evalFly(a, j, idx, tRel);
        else if (a.do === 'rain') evalRain(a, j, idx, tRel);
        else if (a.do === 'pile') evalPile(a, j, idx, tRel);
        else hideHat(idx);
      }
      cursor += n;
    }

    for (let i = cursor; i < maxCount; i++) {
      hideHat(i);
    }
    hatMesh.instanceMatrix.needsUpdate = true;
  }

  function applyAnim(animList, tRel) {
    currentAnims = Array.isArray(animList) ? animList : [];
    update(Math.round(tRel * 30));
  }

  update(0);

  return {
    group,
    applyAnim,
    update,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
