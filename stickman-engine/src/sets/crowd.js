import * as THREE from 'three';
import { rng, clamp, lerp } from '../core/time.js';

const MAX_CROWD = 1200;
const BLEND_FRAMES = 6;

const OUTFIT_PALETTE = [
  0x3b4a5e, // slate navy
  0x6b442a, // chestnut brown
  0x4d5645, // olive drab
  0x7a332b, // brick rust
  0x8c7654, // tan tweed
  0x2e323b, // charcoal
];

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

function createBeanBodyGeometry() {
  // Stickman bean body: ~0.52 m tall, 0.44 m wide, 0.24 m deep, origin at hip (y = 0..0.52)
  const geo = new THREE.SphereGeometry(0.26, 12, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const yNorm = y / 0.26;
    const pear = 1.0 - 0.1 * yNorm;
    pos.setXYZ(i, x * 0.85 * pear, y + 0.26, z * 0.48);
  }
  geo.computeVertexNormals();
  return geo;
}

function createHeadGeometry() {
  // Round white head: H = 0.5 m (rx = 0.24, ry = 0.23, rz = 0.18)
  const geo = new THREE.SphereGeometry(0.24, 14, 10);
  geo.scale(1.0, 0.94, 0.78);
  return geo;
}

function createEyesGeometry() {
  const left = new THREE.CircleGeometry(0.032, 8);
  left.translate(-0.075, 0.03, 0.19);
  const right = new THREE.CircleGeometry(0.032, 8);
  right.translate(0.075, 0.03, 0.19);
  const merged = mergeColoredGeos([
    { geo: left, color: 0x0a0204 },
    { geo: right, color: 0x0a0204 },
  ]);
  left.dispose();
  right.dispose();
  return merged;
}

function createLimbGeometry(length) {
  // Cylinder from y = 0 down to y = -length
  const geo = new THREE.CylinderGeometry(0.024, 0.02, length, 6);
  geo.translate(0, -length * 0.5, 0);
  return geo;
}

function createStrawHatGeometry() {
  // Matches hairHatsProps.js strawhat (#e8c872 / 0xe3c97b crown & brim, dark band)
  const crown = new THREE.CylinderGeometry(0.15, 0.16, 0.12, 14);
  crown.translate(0, 0.06, 0);
  const band = new THREE.CylinderGeometry(0.162, 0.162, 0.032, 14);
  band.translate(0, 0.026, 0);
  const brim = new THREE.CylinderGeometry(0.31, 0.31, 0.022, 16);
  brim.translate(0, 0.0, 0);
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

function createFlatCapGeometry() {
  // Matches hairHatsProps.js flatcap (0x5c768d crown, 0x465c70 visor)
  const dome = new THREE.SphereGeometry(0.21, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  dome.scale(1.0, 0.52, 1.12);
  dome.translate(0, -0.01, -0.02);
  const visor = new THREE.BoxGeometry(0.24, 0.024, 0.16);
  visor.rotateX(0.12);
  visor.translate(0, 0.0, 0.19);
  const merged = mergeColoredGeos([
    { geo: dome, color: 0x5c768d },
    { geo: visor, color: 0x465c70 },
  ]);
  dome.dispose();
  visor.dispose();
  return merged;
}

function createCopCapGeometry() {
  // Peaked police cap: navy crown, dark visor, brass badge dot
  const crown = new THREE.CylinderGeometry(0.19, 0.16, 0.12, 12);
  crown.translate(0, 0.06, -0.01);
  const visor = new THREE.BoxGeometry(0.24, 0.024, 0.15);
  visor.rotateX(0.15);
  visor.translate(0, 0.0, 0.17);
  const badge = new THREE.CylinderGeometry(0.026, 0.026, 0.02, 8);
  badge.rotateX(Math.PI / 2);
  badge.translate(0, 0.075, 0.165);
  const merged = mergeColoredGeos([
    { geo: crown, color: 0x1e2c4a },
    { geo: visor, color: 0x0f1626 },
    { geo: badge, color: 0xd9a83e },
  ]);
  crown.dispose();
  visor.dispose();
  badge.dispose();
  return merged;
}

function createOutlineMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uResolution: { value: new THREE.Vector2(1080, 1920) },
    },
    vertexShader: `
      uniform vec2 uResolution;
      void main() {
        mat4 mv = modelViewMatrix * instanceMatrix;
        vec4 mvPos = mv * vec4(position, 1.0);
        vec4 clipPos = projectionMatrix * mvPos;
        vec3 instN = mat3(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz) * normal;
        vec3 vNorm = normalize(normalMatrix * instN);
        vec3 clipNorm = mat3(projectionMatrix) * vNorm;
        vec2 offsetDir = normalize(clipNorm.xy + vec2(1e-5));
        float dist = max(1.0, -mvPos.z);
        float px = clamp(5.0 - 2.5 * smoothstep(5.0, 35.0, dist), 2.5, 5.0);
        clipPos.xy += offsetDir * (px * 2.0 / uResolution) * clipPos.w;
        gl_Position = clipPos;
      }
    `,
    fragmentShader: `
      void main() {
        gl_FragColor = vec4(0.0392, 0.0078, 0.0157, 1.0);
      }
    `,
    side: THREE.BackSide,
    toneMapped: false,
  });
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

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(a, b, k) {
  return a + wrapAngle(b - a) * k;
}

export function createCrowd(opts = {}, context = {}) {
  const count = clamp(Math.round(opts.count ?? 100), 0, MAX_CROWD);
  const seed = opts.seed || 'crowd:default';
  const initialBehaviour = opts.behaviour || 'mill';
  const radius = Math.max(0.5, opts.radius ?? 6.0);
  const anchors = context.anchors || {};

  const group = new THREE.Group();
  const disposables = [];

  if (count === 0) {
    return {
      group,
      applyAnim() {},
      update() {},
      dispose() {},
    };
  }

  const areaPos = resolveAnchorInto(opts.area, anchors, [0, 0, 0], [0, 0, 0]);
  const defaultTarget = resolveAnchorInto(opts.target, anchors, [areaPos[0], areaPos[1], areaPos[2] + 8], [0, 0, 0]);

  const mix = opts.mix || {};
  const wStraw = Math.max(0, mix.strawhat ?? 0.5);
  const wFlat = Math.max(0, mix.flatcap ?? 0.3);
  const wCop = Math.max(0, mix.copcap ?? 0.05);
  const wBare = Math.max(0, mix.bare ?? 0.15);
  const wSum = wStraw + wFlat + wCop + wBare || 1;
  const cStraw = wStraw / wSum;
  const cFlat = cStraw + wFlat / wSum;
  const cCop = cFlat + wCop / wSum;

  const rand = rng(`crowd:${seed}`);

  const people = [];
  const strawIndices = [];
  const flatIndices = [];
  const copIndices = [];
  const hattedIndices = [];
  const hatSlot = new Int32Array(count);

  for (let i = 0; i < count; i++) {
    const r = Math.sqrt(rand()) * radius;
    const th = rand() * Math.PI * 2;
    const hr = rand();
    let hatType = 3; // 0: strawhat, 1: flatcap, 2: copcap, 3: bare
    if (hr < cStraw) {
      hatType = 0;
      hatSlot[i] = strawIndices.length;
      strawIndices.push(i);
      hattedIndices.push(i);
    } else if (hr < cFlat) {
      hatType = 1;
      hatSlot[i] = flatIndices.length;
      flatIndices.push(i);
      hattedIndices.push(i);
    } else if (hr < cCop) {
      hatType = 2;
      hatSlot[i] = copIndices.length;
      copIndices.push(i);
      hattedIndices.push(i);
    } else {
      hatSlot[i] = -1;
    }

    people.push({
      ox: Math.cos(th) * r,
      oz: Math.sin(th) * r,
      heading: rand() * Math.PI * 2,
      phase: rand() * Math.PI * 2,
      speedScale: 0.85 + rand() * 0.3,
      sizeScale: 0.92 + rand() * 0.16,
      millRadius: 0.35 + rand() * 0.65,
      millSpeed: 0.7 + rand() * 0.6,
      colorIdx: Math.floor(rand() * OUTFIT_PALETTE.length),
      hatType,
      hatDirX: (rand() - 0.5) * 1.4,
      hatDirZ: (rand() - 0.5) * 1.4,
      hatSpin: (rand() > 0.5 ? 1 : -1) * (6.0 + rand() * 5.0),
    });
  }

  // Deterministic brawl pop order permutation over hatted people
  const brawlPopSlot = new Int32Array(count);
  brawlPopSlot.fill(-1);
  for (let i = hattedIndices.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = hattedIndices[i];
    hattedIndices[i] = hattedIndices[j];
    hattedIndices[j] = tmp;
  }
  for (let slot = 0; slot < hattedIndices.length; slot++) {
    brawlPopSlot[hattedIndices[slot]] = slot;
  }

  const bodyGeo = createBeanBodyGeometry();
  const headGeo = createHeadGeometry();
  const eyesGeo = createEyesGeometry();
  const legGeo = createLimbGeometry(0.52);
  const armGeo = createLimbGeometry(0.42);
  disposables.push(bodyGeo, headGeo, eyesGeo, legGeo, armGeo);

  const bodyMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfbfaf5, toneMapped: false });
  const eyesMat = new THREE.MeshBasicMaterial({ color: 0x0a0204, toneMapped: false });
  const limbMat = new THREE.MeshBasicMaterial({ color: 0x231a17, toneMapped: false });
  const outlineMat = createOutlineMaterial();
  const hatMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  disposables.push(bodyMat, headMat, eyesMat, limbMat, outlineMat, hatMat);

  const bodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const bodyOutline = new THREE.InstancedMesh(bodyGeo, outlineMat, count);
  const headMesh = new THREE.InstancedMesh(headGeo, headMat, count);
  const headOutline = new THREE.InstancedMesh(headGeo, outlineMat, count);
  const eyesMesh = new THREE.InstancedMesh(eyesGeo, eyesMat, count);
  const legLMesh = new THREE.InstancedMesh(legGeo, limbMat, count);
  const legRMesh = new THREE.InstancedMesh(legGeo, limbMat, count);
  const armLMesh = new THREE.InstancedMesh(armGeo, limbMat, count);
  const armRMesh = new THREE.InstancedMesh(armGeo, limbMat, count);

  const tmpCol = new THREE.Color();
  for (let i = 0; i < count; i++) {
    tmpCol.setHex(OUTFIT_PALETTE[people[i].colorIdx]);
    bodyMesh.setColorAt(i, tmpCol);
  }
  if (bodyMesh.instanceColor) bodyMesh.instanceColor.needsUpdate = true;

  const allMeshes = [
    bodyMesh, bodyOutline,
    headMesh, headOutline, eyesMesh,
    legLMesh, legRMesh, armLMesh, armRMesh,
  ];

  let strawMesh = null;
  if (strawIndices.length > 0) {
    const strawGeo = createStrawHatGeometry();
    disposables.push(strawGeo);
    strawMesh = new THREE.InstancedMesh(strawGeo, hatMat, strawIndices.length);
    allMeshes.push(strawMesh);
  }

  let flatMesh = null;
  if (flatIndices.length > 0) {
    const flatGeo = createFlatCapGeometry();
    disposables.push(flatGeo);
    flatMesh = new THREE.InstancedMesh(flatGeo, hatMat, flatIndices.length);
    allMeshes.push(flatMesh);
  }

  let copMesh = null;
  if (copIndices.length > 0) {
    const copGeo = createCopCapGeometry();
    disposables.push(copGeo);
    copMesh = new THREE.InstancedMesh(copGeo, hatMat, copIndices.length);
    allMeshes.push(copMesh);
  }

  for (const m of allMeshes) {
    m.frustumCulled = false;
    group.add(m);
  }
  bodyMesh.castShadow = true;
  headMesh.castShadow = true;

  let currentAnims = [];
  let lastCamPos = null;

  const dummyRoot = new THREE.Object3D();
  const dummyPart = new THREE.Object3D();
  const mBody = new THREE.Matrix4();
  const mHead = new THREE.Matrix4();
  const mHat = new THREE.Matrix4();
  const mLimb = new THREE.Matrix4();

  const stateCurr = {
    x: 0, y: 0, z: 0, heading: 0, bodyPitch: 0,
    legSwing: 0, armLPitch: 0, armRPitch: 0, armLRoll: 0, armRRoll: 0,
    hatFlyT: -1,
  };
  const statePrev = {
    x: 0, y: 0, z: 0, heading: 0, bodyPitch: 0,
    legSwing: 0, armLPitch: 0, armRPitch: 0, armLRoll: 0, armRRoll: 0,
    hatFlyT: -1,
  };
  const stateOut = {
    x: 0, y: 0, z: 0, heading: 0, bodyPitch: 0,
    legSwing: 0, armLPitch: 0, armRPitch: 0, armLRoll: 0, armRRoll: 0,
    hatFlyT: -1,
  };

  const tmpTarget = [0, 0, 0];

  function evalBehaviour(beh, seg, frame, idx, cameraPos, out) {
    const p = people[idx];
    const t = frame / 30;
    const fStart = Math.round((seg.t ?? 0) * 30);
    const dt = Math.max(0, (frame - fStart) / 30);
    const tgt = seg.target !== undefined ? resolveAnchorInto(seg.target, anchors, defaultTarget, tmpTarget) : defaultTarget;

    let x = areaPos[0] + p.ox;
    let y = areaPos[1];
    let z = areaPos[2] + p.oz;
    let heading = p.heading;
    let bodyPitch = 0;
    let legSwing = 0;
    let armLPitch = 0;
    let armRPitch = 0;
    let armLRoll = 0.14;
    let armRRoll = -0.14;
    let hatFlyT = -1;

    if (beh === 'mill') {
      const ang = p.phase + t * p.millSpeed;
      x += Math.cos(ang) * p.millRadius;
      z += Math.sin(ang) * p.millRadius;
      heading = Math.atan2(-Math.sin(ang), Math.cos(ang));
      const walkCyc = t * 4.5 * p.speedScale + p.phase;
      legSwing = Math.sin(walkCyc) * 0.35;
      armLPitch = -legSwing * 0.7;
      armRPitch = legSwing * 0.7;
      y += Math.abs(Math.sin(walkCyc)) * 0.025;
    } else if (beh === 'surge' || beh === 'charge') {
      const isCharge = beh === 'charge';
      const speed = (isCharge ? 4.2 : 1.7) * p.speedScale;
      const dx = tgt[0] - x;
      const dz = tgt[2] - z;
      const distToTgt = Math.hypot(dx, dz) || 1;
      const nx = dx / distToTgt;
      const nz = dz / distToTgt;
      const travel = Math.min(distToTgt * 0.95, speed * dt);
      x += nx * travel + Math.sin(t * 2.5 + p.phase) * 0.18;
      z += nz * travel + Math.cos(t * 2.2 + p.phase) * 0.18;
      heading = Math.atan2(nx, nz);
      bodyPitch = isCharge ? 0.22 : 0.06;
      const cyc = (travel / (isCharge ? 1.4 : 0.85)) * Math.PI * 2;
      legSwing = Math.sin(cyc) * (isCharge ? 0.85 : 0.52);
      armLPitch = isCharge ? -1.1 - legSwing * 0.7 : -legSwing * 0.8;
      armRPitch = isCharge ? -1.1 + legSwing * 0.7 : legSwing * 0.8;
      y += Math.abs(Math.sin(cyc)) * (isCharge ? 0.08 : 0.03);
    } else if (beh === 'brawl') {
      // Pair adjacent people (2k, 2k+1) to face and swing at each other
      const partnerIdx = (idx % 2 === 0) ? Math.min(count - 1, idx + 1) : idx - 1;
      const q = people[partnerIdx];
      const midX = areaPos[0] + (p.ox + q.ox) * 0.5;
      const midZ = areaPos[2] + (p.oz + q.oz) * 0.5;
      const side = idx % 2 === 0 ? -1 : 1;
      const pairAng = p.phase;
      x = midX + Math.cos(pairAng) * 0.36 * side + Math.sin(t * 7 + p.phase) * 0.08;
      z = midZ + Math.sin(pairAng) * 0.36 * side + Math.cos(t * 6 + p.phase) * 0.08;
      heading = Math.atan2(-Math.cos(pairAng) * side, -Math.sin(pairAng) * side);
      const punchCyc = t * 9.5 * p.speedScale + p.phase;
      legSwing = Math.sin(punchCyc * 0.5) * 0.32;
      armLPitch = -1.45 + Math.sin(punchCyc) * 0.75;
      armRPitch = -1.45 - Math.sin(punchCyc) * 0.75;
      armLRoll = 0.28;
      armRRoll = -0.28;
      bodyPitch = 0.14;
      y += Math.abs(Math.sin(punchCyc)) * 0.05;

      // Pop a hat off about every 0.3 s somewhere in the crowd
      if (p.hatType !== 3) {
        const tPop = brawlPopSlot[idx] * 0.3 + 0.05;
        if (dt >= tPop) {
          hatFlyT = dt - tPop;
        }
      }
    } else if (beh === 'flee') {
      const dx = x - tgt[0];
      const dz = z - tgt[2];
      const len = Math.hypot(dx, dz) || 1;
      const nx = dx / len;
      const nz = dz / len;
      const speed = 4.4 * p.speedScale;
      const travel = speed * dt;
      x += nx * travel;
      z += nz * travel;
      heading = Math.atan2(nx, nz);
      bodyPitch = 0.24;
      const cyc = (travel / 1.35) * Math.PI * 2;
      legSwing = Math.sin(cyc) * 0.85;
      armLPitch = -2.3 + Math.sin(cyc) * 0.4;
      armRPitch = -2.3 - Math.sin(cyc) * 0.4;
      armLRoll = 0.45;
      armRRoll = -0.45;
      y += Math.abs(Math.sin(cyc)) * 0.08;
    } else if (beh === 'cheer') {
      heading = opts.faceTarget ? Math.atan2(tgt[0] - x, tgt[2] - z) : cameraPos ? Math.atan2(cameraPos[0] - x, cameraPos[2] - z) : 0;
      const jumpCyc = t * 8.0 * p.speedScale + p.phase;
      y += Math.abs(Math.sin(jumpCyc)) * 0.14;
      armLPitch = -2.65 + Math.sin(jumpCyc * 2) * 0.25;
      armRPitch = -2.65 - Math.sin(jumpCyc * 2) * 0.25;
      armLRoll = 0.35;
      armRRoll = -0.35;
    } else if (beh === 'stare') {
      heading = opts.faceTarget ? Math.atan2(tgt[0] - x, tgt[2] - z) : cameraPos ? Math.atan2(cameraPos[0] - x, cameraPos[2] - z) : 0;
      y += Math.sin(t * 2.0 + p.phase) * 0.01;
    }

    out.x = x;
    out.y = y;
    out.z = z;
    out.heading = heading;
    out.bodyPitch = bodyPitch;
    out.legSwing = legSwing;
    out.armLPitch = armLPitch;
    out.armRPitch = armRPitch;
    out.armLRoll = armLRoll;
    out.armRRoll = armRRoll;
    out.hatFlyT = hatFlyT;
  }

  // Pre-allocated active segment pair (max 2 needed for blend)
  const defaultSeg = { t: 0, do: initialBehaviour, _target: defaultTarget };

  function evalPersonState(idx, frame, cameraPos) {
    const tRel = frame / 30;
    let prevSeg = defaultSeg;
    let currSeg = defaultSeg;

    for (let s = 0; s < currentAnims.length; s++) {
      const a = currentAnims[s];
      if ((a.t ?? 0) <= tRel) {
        prevSeg = currSeg;
        currSeg = a;
      }
    }

    const fStart = Math.round((currSeg.t ?? 0) * 30);
    evalBehaviour(currSeg.do || initialBehaviour, currSeg, frame, idx, cameraPos, stateCurr);

    if (currSeg !== prevSeg && frame - fStart < BLEND_FRAMES) {
      evalBehaviour(prevSeg.do || initialBehaviour, prevSeg, frame, idx, cameraPos, statePrev);
      const k = clamp((frame - fStart) / BLEND_FRAMES, 0, 1);
      stateOut.x = lerp(statePrev.x, stateCurr.x, k);
      stateOut.y = lerp(statePrev.y, stateCurr.y, k);
      stateOut.z = lerp(statePrev.z, stateCurr.z, k);
      stateOut.heading = lerpAngle(statePrev.heading, stateCurr.heading, k);
      stateOut.bodyPitch = lerp(statePrev.bodyPitch, stateCurr.bodyPitch, k);
      stateOut.legSwing = lerp(statePrev.legSwing, stateCurr.legSwing, k);
      stateOut.armLPitch = lerp(statePrev.armLPitch, stateCurr.armLPitch, k);
      stateOut.armRPitch = lerp(statePrev.armRPitch, stateCurr.armRPitch, k);
      stateOut.armLRoll = lerp(statePrev.armLRoll, stateCurr.armLRoll, k);
      stateOut.armRRoll = lerp(statePrev.armRRoll, stateCurr.armRRoll, k);
      stateOut.hatFlyT = stateCurr.hatFlyT;
      return stateOut;
    }
    return stateCurr;
  }

  function update(frame, cameraPos = null) {
    if (cameraPos) lastCamPos = cameraPos;

    for (let i = 0; i < count; i++) {
      const p = people[i];
      const s = evalPersonState(i, frame, lastCamPos);
      const sc = p.sizeScale;

      dummyRoot.position.set(s.x, s.y, s.z);
      dummyRoot.rotation.set(s.bodyPitch, s.heading, 0);
      dummyRoot.scale.setScalar(sc);
      dummyRoot.updateMatrix();

      // Bean body (hip at y = 0.52)
      dummyPart.position.set(0, 0.52, 0);
      dummyPart.rotation.set(0, 0, 0);
      dummyPart.scale.setScalar(1);
      dummyPart.updateMatrix();
      mBody.multiplyMatrices(dummyRoot.matrix, dummyPart.matrix);
      bodyMesh.setMatrixAt(i, mBody);
      bodyOutline.setMatrixAt(i, mBody);

      // Head (center at y = 1.25)
      dummyPart.position.set(0, 1.25, 0);
      dummyPart.rotation.set(-s.bodyPitch * 0.5, 0, 0);
      dummyPart.updateMatrix();
      mHead.multiplyMatrices(dummyRoot.matrix, dummyPart.matrix);
      headMesh.setMatrixAt(i, mHead);
      headOutline.setMatrixAt(i, mHead);
      eyesMesh.setMatrixAt(i, mHead);

      // Legs (hip at y = 0.52)
      dummyPart.position.set(-0.1, 0.52, 0);
      dummyPart.rotation.set(s.legSwing, 0, 0);
      dummyPart.updateMatrix();
      mLimb.multiplyMatrices(dummyRoot.matrix, dummyPart.matrix);
      legLMesh.setMatrixAt(i, mLimb);

      dummyPart.position.set(0.1, 0.52, 0);
      dummyPart.rotation.set(-s.legSwing, 0, 0);
      dummyPart.updateMatrix();
      mLimb.multiplyMatrices(dummyRoot.matrix, dummyPart.matrix);
      legRMesh.setMatrixAt(i, mLimb);

      // Arms (shoulder at y = 0.94)
      dummyPart.position.set(-0.22, 0.94, 0);
      dummyPart.rotation.set(s.armLPitch, 0, s.armLRoll);
      dummyPart.updateMatrix();
      mLimb.multiplyMatrices(dummyRoot.matrix, dummyPart.matrix);
      armLMesh.setMatrixAt(i, mLimb);

      dummyPart.position.set(0.22, 0.94, 0);
      dummyPart.rotation.set(s.armRPitch, 0, s.armRRoll);
      dummyPart.updateMatrix();
      mLimb.multiplyMatrices(dummyRoot.matrix, dummyPart.matrix);
      armRMesh.setMatrixAt(i, mLimb);

      // Hat (attached to head or flying off in brawl)
      const slot = hatSlot[i];
      if (slot >= 0) {
        if (s.hatFlyT < 0) {
          dummyPart.position.set(0, 0.19, 0);
          dummyPart.rotation.set(0, 0, 0);
          dummyPart.scale.setScalar(1);
          dummyPart.updateMatrix();
          mHat.multiplyMatrices(mHead, dummyPart.matrix);
        } else {
          const ht = s.hatFlyT;
          const flyDur = 0.72;
          const u = clamp(ht / flyDur, 0, 1);
          const arcY = (1.45 * sc) * (1 - u) + 0.025 * u + Math.sin(u * Math.PI) * 0.65;
          const hx = s.x + p.hatDirX * u;
          const hz = s.z + p.hatDirZ * u;
          const rx = u < 1 ? p.hatSpin * ht : 0;
          const rz = u < 1 ? p.hatSpin * 0.7 * ht : 0;
          dummyPart.position.set(hx, arcY, hz);
          dummyPart.rotation.set(rx, s.heading + ht * 2.0, rz);
          dummyPart.scale.setScalar(sc);
          dummyPart.updateMatrix();
          mHat.copy(dummyPart.matrix);
        }

        if (p.hatType === 0 && strawMesh) strawMesh.setMatrixAt(slot, mHat);
        else if (p.hatType === 1 && flatMesh) flatMesh.setMatrixAt(slot, mHat);
        else if (p.hatType === 2 && copMesh) copMesh.setMatrixAt(slot, mHat);
      }
    }

    for (let m = 0; m < allMeshes.length; m++) {
      allMeshes[m].instanceMatrix.needsUpdate = true;
    }
  }

  function applyAnim(animList, tRel) {
    currentAnims = Array.isArray(animList) ? animList : [];
    const f = Math.round(tRel * 30);
    update(f, lastCamPos);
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
