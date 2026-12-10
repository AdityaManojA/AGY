import * as THREE from 'three';
import { rng, clamp, lerp } from '../core/time.js';

const MAX_BIRDS = 400;
const BLEND_FRAMES = 6;

function createBodyTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng('emu:bodyTex');

  ctx.fillStyle = '#4a3426';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 18 + rand() * 38;
    ctx.strokeStyle = rand() > 0.45 ? '#6b4c35' : '#2e2119';
    ctx.lineWidth = 2 + rand() * 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 14, y + len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createNeckTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0.0, '#4a3426');
  grad.addColorStop(0.45, '#4a3426');
  grad.addColorStop(0.62, '#7d8fa6');
  grad.addColorStop(1.0, '#7d8fa6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createEyeTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = '#fbfaf5';
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0a0204';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.fillStyle = '#0a0204';
  ctx.beginPath();
  ctx.arc(64, 64, 18, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBodyGeometry() {
  // Egg-shaped body: 0.75 m long (Z), 0.55 m tall (Y), 0.45 m wide (X), shaggy lower edge (8 points)
  const geo = new THREE.SphereGeometry(0.5, 16, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 0.45;
    let y = pos.getY(i) * 0.55;
    let z = pos.getZ(i) * 0.75;
    // Taper slightly toward tail (-Z) and chest (+Z)
    const zNorm = z / 0.375;
    if (zNorm < 0) {
      const taper = 1.0 - 0.18 * (-zNorm);
      x *= taper;
      y *= taper;
    }
    // Shaggy lower edge with 8 feather points
    if (y < -0.1) {
      const ang = Math.atan2(x, z);
      const spikes = Math.pow(Math.abs(Math.sin(ang * 4.0)), 1.6);
      y -= spikes * 0.09 * Math.min(1, (-y - 0.1) / 0.15);
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createNeckGeometry() {
  // 0.55 m S-curve from (0,0,0) up to (0,0.55,0.06), thick 0.12 m base to 0.05 m top
  const pts = [
    new THREE.Vector3(0, 0.0, 0.0),
    new THREE.Vector3(0, 0.18, -0.04),
    new THREE.Vector3(0, 0.38, 0.03),
    new THREE.Vector3(0, 0.55, 0.06),
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  const radialSegs = 8;
  const tubularSegs = 10;
  const geo = new THREE.TubeGeometry(curve, tubularSegs, 0.045, radialSegs, false);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const t = uv.getX(i); // 0 at base, 1 at top
    const c = curve.getPointAt(clamp(t, 0, 1));
    const targetR = lerp(0.06, 0.025, t);
    const dx = pos.getX(i) - c.x;
    const dy = pos.getY(i) - c.y;
    const dz = pos.getZ(i) - c.z;
    const curR = Math.hypot(dx, dy, dz) || 1;
    const s = targetR / 0.045;
    pos.setXYZ(i, c.x + dx * s, c.y + dy * s, c.z + dz * s);
    // Remap UV.y so 0 is bottom, 1 is top for vertical gradient texture
    uv.setY(i, t);
  }
  geo.computeVertexNormals();
  return geo;
}

function mergeSimpleGeos(parts) {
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
  for (const p of parts) {
    const pos = p.geo.attributes.position;
    const norm = p.geo.attributes.normal;
    const col = new THREE.Color(p.color);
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

function createHeadGeometry() {
  // Small head: 0.16 m long, 0.12 m tall, #7d8fa6; beak 0.07 m, #2b2522
  const cranium = new THREE.SphereGeometry(0.06, 10, 8);
  cranium.scale(0.95, 1.0, 1.32);
  cranium.translate(0, 0.04, 0.02);

  const beak = new THREE.ConeGeometry(0.028, 0.07, 6);
  beak.rotateX(Math.PI / 2);
  beak.scale(1.1, 0.55, 1.0);
  beak.translate(0, 0.03, 0.12);

  const merged = mergeSimpleGeos([
    { geo: cranium, color: '#7d8fa6' },
    { geo: beak, color: '#2b2522' },
  ]);
  cranium.dispose();
  beak.dispose();
  return merged;
}

function createLegGeometry() {
  // Hip at (0,0,0), knee bends backwards to (0,-0.34,-0.08), ankle at (0,-0.74,0.02), 3-toed foot 0.12 m
  const thigh = new THREE.CylinderGeometry(0.04, 0.025, 0.36, 6);
  thigh.rotateX(0.22);
  thigh.translate(0, -0.17, -0.04);

  const shin = new THREE.CylinderGeometry(0.02, 0.016, 0.42, 6);
  shin.rotateX(-0.24);
  shin.translate(0, -0.54, -0.03);

  const toeMid = new THREE.BoxGeometry(0.022, 0.018, 0.12);
  toeMid.translate(0, -0.74, 0.07);
  const toeL = new THREE.BoxGeometry(0.018, 0.016, 0.10);
  toeL.rotateY(0.42);
  toeL.translate(0.035, -0.74, 0.055);
  const toeR = new THREE.BoxGeometry(0.018, 0.016, 0.10);
  toeR.rotateY(-0.42);
  toeR.translate(-0.035, -0.74, 0.055);

  const merged = mergeSimpleGeos([
    { geo: thigh, color: '#231a17' },
    { geo: shin, color: '#231a17' },
    { geo: toeMid, color: '#231a17' },
    { geo: toeL, color: '#231a17' },
    { geo: toeR, color: '#231a17' },
  ]);
  thigh.dispose();
  shin.dispose();
  toeMid.dispose();
  toeL.dispose();
  toeR.dispose();
  return merged;
}

function createEyesGeometry() {
  // Two 0.05 m flat discs on left & right of head
  const left = new THREE.PlaneGeometry(0.05, 0.05);
  left.rotateY(Math.PI / 2);
  left.translate(0.059, 0.058, 0.045);

  const right = new THREE.PlaneGeometry(0.05, 0.05);
  right.rotateY(-Math.PI / 2);
  right.translate(-0.059, 0.058, 0.045);

  const posL = left.attributes.position;
  const uvL = left.attributes.uv;
  const posR = right.attributes.position;
  const uvR = right.attributes.uv;

  const positions = new Float32Array(24);
  const uvs = new Float32Array(16);
  for (let i = 0; i < 4; i++) {
    positions[i * 3] = posL.getX(i);
    positions[i * 3 + 1] = posL.getY(i);
    positions[i * 3 + 2] = posL.getZ(i);
    uvs[i * 2] = uvL.getX(i);
    uvs[i * 2 + 1] = uvL.getY(i);

    positions[(4 + i) * 3] = posR.getX(i);
    positions[(4 + i) * 3 + 1] = posR.getY(i);
    positions[(4 + i) * 3 + 2] = posR.getZ(i);
    uvs[(4 + i) * 2] = uvR.getX(i);
    uvs[(4 + i) * 2 + 1] = uvR.getY(i);
  }
  const indices = new Uint16Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  left.dispose();
  right.dispose();
  return geo;
}

function createOutlineMaterial() {
  // Inverted hull: 3 to 6 px by distance, #0a0204, toneMapped: false
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uResolution: { value: new THREE.Vector2(1080, 1920) },
      },
    ]),
    vertexShader: `
      uniform vec2 uResolution;
      #include <fog_pars_vertex>
      void main() {
        mat4 mv = modelViewMatrix * instanceMatrix;
        vec4 mvPosition = mv * vec4(position, 1.0);
        vec4 clipPos = projectionMatrix * mvPosition;
        vec3 instN = mat3(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz) * normal;
        vec3 vNorm = normalize(normalMatrix * instN);
        vec3 clipNorm = mat3(projectionMatrix) * vNorm;
        vec2 offsetDir = normalize(clipNorm.xy + vec2(1e-5));
        float dist = max(1.0, -mvPosition.z);
        float px = clamp(6.0 - 3.0 * smoothstep(5.0, 38.0, dist), 3.0, 6.0);
        clipPos.xy += offsetDir * (px * 2.0 / uResolution) * clipPos.w;
        gl_Position = clipPos;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      void main() {
        gl_FragColor = vec4(0.0392, 0.0078, 0.0157, 1.0);
        #include <fog_fragment>
      }
    `,
    side: THREE.BackSide,
    toneMapped: false,
    fog: true,
  });
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(a, b, k) {
  return a + wrapAngle(b - a) * k;
}

export function createFlock(opts = {}, context = {}) {
  const count = clamp(Math.round(opts.count ?? 100), 1, MAX_BIRDS);
  const seed = opts.seed || 'flock:default';
  const areaAnchor = opts.area || 'field.centre';
  const initialBehaviour = opts.behaviour || 'graze';
  const anchors = context.anchors || {};
  const roadCurve = context.roadCurve || null;

  const group = new THREE.Group();
  const disposables = [];

  const rand = rng(`flock:${seed}`);
  const numGroups = 4 + Math.floor(rand() * 4); // 4 to 7 groups

  let roadStartOffset = 0;
  let roadStartSpread = 18;
  if (areaAnchor === 'road.bend' && roadCurve && anchors[areaAnchor]) {
    const target = anchors[areaAnchor];
    let bestU = 0.5;
    let bestD2 = Infinity;
    for (let s = 0; s <= 50; s++) {
      const u = s / 50;
      const p = roadCurve.getPointAt(u);
      const dx = p.x - target[0];
      const dz = p.z - target[2];
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestU = u;
      }
    }
    roadStartOffset = Math.max(0, bestU * 98 - 20);
    roadStartSpread = 20;
  }

  const birds = [];
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt(rand()) * 13.5;
    const th = rand() * Math.PI * 2;
    birds.push({
      ox: Math.cos(th) * r,
      oz: Math.sin(th) * r * 0.85,
      heading: rand() * Math.PI * 2,
      phase: rand() * Math.PI * 2,
      peckPeriod: 1.0 + rand() * 1.0,
      peckOffset: rand() * 2.0,
      snapPeriod: 0.5 + rand() * 1.0,
      snapOffset: rand() * 1.5,
      groupId: i % numGroups,
      groupAngle: ((i % numGroups) / numGroups) * Math.PI * 2 + (rand() - 0.5) * 0.36,
      speedScale: 0.88 + rand() * 0.24,
      sizeScale: 0.92 + rand() * 0.16,
      laneOffset: (rand() < 0.5 ? -1 : 1) * (2.2 + rand() * 3.8),
      roadOffset: roadStartOffset + rand() * roadStartSpread,
      wallX: ((i / count) - 0.5) * 22 + (rand() - 0.5) * 1.5,
      wallZ: -20 - (i % 7) * 1.8 - rand() * 2.0,
    });
  }

  const bodyTex = createBodyTexture();
  const neckTex = createNeckTexture();
  const eyeTex = createEyeTexture();
  disposables.push(bodyTex, neckTex, eyeTex);

  const bodyGeo = createBodyGeometry();
  const neckGeo = createNeckGeometry();
  const headGeo = createHeadGeometry();
  const legGeo = createLegGeometry();
  const eyesGeo = createEyesGeometry();
  disposables.push(bodyGeo, neckGeo, headGeo, legGeo, eyesGeo);

  const bodyMat = new THREE.MeshStandardMaterial({ map: bodyTex, roughness: 0.88 });
  const neckMat = new THREE.MeshStandardMaterial({ map: neckTex, roughness: 0.85 });
  const headMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const legMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const eyesMat = new THREE.MeshBasicMaterial({
    map: eyeTex,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const outlineMat = createOutlineMaterial();
  disposables.push(bodyMat, neckMat, headMat, legMat, eyesMat, outlineMat);

  const bodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const bodyOutline = new THREE.InstancedMesh(bodyGeo, outlineMat, count);
  const neckMesh = new THREE.InstancedMesh(neckGeo, neckMat, count);
  const neckOutline = new THREE.InstancedMesh(neckGeo, outlineMat, count);
  const headMesh = new THREE.InstancedMesh(headGeo, headMat, count);
  const headOutline = new THREE.InstancedMesh(headGeo, outlineMat, count);
  const legLMesh = new THREE.InstancedMesh(legGeo, legMat, count);
  const legRMesh = new THREE.InstancedMesh(legGeo, legMat, count);
  const eyesMesh = new THREE.InstancedMesh(eyesGeo, eyesMat, count);

  const allMeshes = [
    bodyMesh, bodyOutline, neckMesh, neckOutline,
    headMesh, headOutline, legLMesh, legRMesh, eyesMesh,
  ];
  for (const m of allMeshes) {
    m.frustumCulled = false;
    group.add(m);
  }
  bodyMesh.castShadow = true;
  neckMesh.castShadow = true;
  headMesh.castShadow = true;

  const areaPos = anchors[areaAnchor] || [0, 0, 0];
  const damBank = anchors['dam.bank'] || [-26, 0.75, 10.5];

  function evalBehaviour(beh, seg, frame, idx, cameraPos) {
    const b = birds[idx];
    const t = frame / 30;
    const fStart = Math.round((seg.t ?? 0) * 30);
    const dt = Math.max(0, (frame - fStart) / 30);

    let x = areaPos[0] + b.ox;
    let y = 0;
    let z = areaPos[2] + b.oz;
    let heading = b.heading;
    let bodyBob = 0.01 * Math.sin(2 * Math.PI * 0.7 * t + b.phase);
    let bodyPitch = -10 * (Math.PI / 180); // 10 deg nose-up
    let neckPitch = 0;
    let headYaw = 0;
    let legPhase = 0;
    let tumble = 0;

    if (beh === 'graze' || beh === 'stand' || beh === 'peck') {
      // Peck cycle: 6 frames down, 4 hold, 8 return = 18 frames (0.6 s) every 1..2 s
      const cyc = (t + b.peckOffset) % b.peckPeriod;
      const peckF = cyc * 30;
      if (peckF < 6) {
        neckPitch = (peckF / 6) * 1.35;
      } else if (peckF < 10) {
        neckPitch = 1.35;
      } else if (peckF < 18) {
        neckPitch = (1 - (peckF - 10) / 8) * 1.35;
      }
      // Jerky 3-frame head snaps every 0.5..1.5 s
      const snapIdx = Math.floor((t + b.snapOffset) / b.snapPeriod);
      const snapRem = ((t + b.snapOffset) % b.snapPeriod) * 30;
      const snapBlend = clamp(snapRem / 3, 0, 1);
      const h0 = Math.sin(snapIdx * 12.9898 + idx) * 0.65;
      const h1 = Math.sin((snapIdx + 1) * 12.9898 + idx) * 0.65;
      headYaw = lerp(h0, h1, snapBlend);
    } else if (beh === 'walk') {
      const dist = 1.4 * b.speedScale * t;
      x += Math.sin(b.heading) * dist;
      z += Math.cos(b.heading) * dist;
      legPhase = (dist / 0.9) * Math.PI * 2;
      bodyBob = 0.025 * Math.abs(Math.sin(legPhase));
      neckPitch = 0.14 * Math.sin(legPhase);
    } else if (beh === 'run') {
      const speed = 12.4 * b.speedScale;
      if (roadCurve && areaAnchor.startsWith('road')) {
        const u = clamp((b.roadOffset + speed * dt) / 98, 0.02, 0.98);
        const pt = roadCurve.getPointAt(u);
        const tan = roadCurve.getTangentAt(u);
        const rx = -tan.z;
        const rz = tan.x;
        x = pt.x + rx * b.laneOffset;
        z = pt.z + rz * b.laneOffset;
        heading = Math.atan2(tan.x, tan.z);
      } else {
        const dist = speed * dt;
        x += Math.sin(b.heading) * dist;
        z += Math.cos(b.heading) * dist;
      }
      const dist = speed * dt;
      legPhase = (dist / 2.6) * Math.PI * 2;
      bodyBob = 0.06 * Math.abs(Math.sin(legPhase));
      neckPitch = 35 * (Math.PI / 180);
    } else if (beh === 'scatter') {
      const speed = 12.2 * b.speedScale;
      const dist = speed * dt;
      heading = b.groupAngle;
      x += Math.sin(heading) * dist;
      z += Math.cos(heading) * dist;
      legPhase = (dist / 2.6) * Math.PI * 2;
      bodyBob = 0.06 * Math.abs(Math.sin(legPhase));
      neckPitch = 35 * (Math.PI / 180);
    } else if (beh === 'charge') {
      const speed = 2.2 * b.speedScale;
      const dist = speed * dt;
      x = damBank[0] + b.wallX + Math.sin(t * 1.4 + b.phase) * 0.35;
      z = damBank[2] + b.wallZ + dist;
      heading = 0; // toward +Z (dam.bank)
      legPhase = (dist / 0.9) * Math.PI * 2;
      bodyBob = 0.025 * Math.abs(Math.sin(legPhase));
      neckPitch = 0.16 * Math.sin(legPhase);
    } else if (beh === 'stare') {
      if (cameraPos) {
        heading = Math.atan2(cameraPos[0] - x, cameraPos[2] - z);
      } else {
        heading = 0;
      }
    }

    return { x, y, z, heading, bodyBob, bodyPitch, neckPitch, headYaw, legPhase, tumble };
  }

  let currentAnims = [];
  let lastFrame = 0;
  let lastCamPos = null;

  const dummyRoot = new THREE.Object3D();
  const dummyPart = new THREE.Object3D();
  const mBody = new THREE.Matrix4();
  const mNeck = new THREE.Matrix4();
  const mHead = new THREE.Matrix4();

  function evalBirdState(idx, frame, cameraPos) {
    const tRel = frame / 30;
    // Build segment list from initial + anims
    const segs = [{ t: 0, do: initialBehaviour, n: 0 }];
    for (const a of currentAnims) {
      if ((a.t ?? 0) <= tRel) {
        segs.push(a);
      }
    }
    const curr = segs[segs.length - 1];
    const prev = segs.length >= 2 ? segs[segs.length - 2] : curr;
    const fStart = Math.round((curr.t ?? 0) * 30);

    if (curr.do === 'fall') {
      const nFall = curr.n ?? 5;
      const base = evalBehaviour(prev.do, prev, frame, idx, cameraPos);
      if (idx < nFall) {
        const freezeBase = evalBehaviour(prev.do, prev, fStart, idx, cameraPos);
        const p = clamp((frame - fStart) / 10, 0, 1);
        const fallEase = 1 - Math.pow(1 - p, 2);
        return {
          ...freezeBase,
          tumble: fallEase,
          y: lerp(freezeBase.y, 0.28, fallEase),
        };
      }
      return base;
    }

    const sCurr = evalBehaviour(curr.do, curr, frame, idx, cameraPos);
    if (segs.length >= 2 && frame - fStart < BLEND_FRAMES) {
      const sPrev = evalBehaviour(prev.do, prev, frame, idx, cameraPos);
      const k = clamp((frame - fStart) / BLEND_FRAMES, 0, 1);
      return {
        x: lerp(sPrev.x, sCurr.x, k),
        y: lerp(sPrev.y, sCurr.y, k),
        z: lerp(sPrev.z, sCurr.z, k),
        heading: lerpAngle(sPrev.heading, sCurr.heading, k),
        bodyBob: lerp(sPrev.bodyBob, sCurr.bodyBob, k),
        bodyPitch: lerp(sPrev.bodyPitch, sCurr.bodyPitch, k),
        neckPitch: lerp(sPrev.neckPitch, sCurr.neckPitch, k),
        headYaw: lerp(sPrev.headYaw, sCurr.headYaw, k),
        legPhase: lerp(sPrev.legPhase, sCurr.legPhase, k),
        tumble: lerp(sPrev.tumble, sCurr.tumble, k),
      };
    }
    return sCurr;
  }

  function update(frame, cameraPos = null) {
    lastFrame = frame;
    if (cameraPos) lastCamPos = cameraPos;

    for (let i = 0; i < count; i++) {
      const s = evalBirdState(i, frame, lastCamPos);
      const scale = birds[i].sizeScale;

      dummyRoot.position.set(s.x, s.y + s.bodyBob, s.z);
      dummyRoot.rotation.set(s.tumble * 1.45, s.heading, s.tumble * 0.9);
      dummyRoot.scale.setScalar(scale);
      dummyRoot.updateMatrix();

      // Body at y = 0.95 m
      dummyPart.position.set(0, 0.95, 0);
      dummyPart.rotation.set(s.bodyPitch, 0, 0);
      dummyPart.scale.setScalar(1);
      dummyPart.updateMatrix();
      mBody.multiplyMatrices(dummyRoot.matrix, dummyPart.matrix);
      bodyMesh.setMatrixAt(i, mBody);
      bodyOutline.setMatrixAt(i, mBody);

      // Neck attached at front-top of body
      dummyPart.position.set(0, 1.08, 0.25);
      dummyPart.rotation.set(s.neckPitch, 0, 0);
      dummyPart.updateMatrix();
      mNeck.multiplyMatrices(dummyRoot.matrix, dummyPart.matrix);
      neckMesh.setMatrixAt(i, mNeck);
      neckOutline.setMatrixAt(i, mNeck);

      // Head at top of neck (0, 0.55, 0.06)
      dummyPart.position.set(0, 0.55, 0.06);
      dummyPart.rotation.set(-s.neckPitch * 0.55, s.headYaw, 0);
      dummyPart.updateMatrix();
      mHead.multiplyMatrices(mNeck, dummyPart.matrix);
      headMesh.setMatrixAt(i, mHead);
      headOutline.setMatrixAt(i, mHead);
      eyesMesh.setMatrixAt(i, mHead);

      // Legs at hip (y = 0.74)
      const swing = Math.sin(s.legPhase) * 0.55;
      dummyPart.position.set(0.11, 0.74, 0);
      dummyPart.rotation.set(swing, 0, 0);
      dummyPart.updateMatrix();
      legLMesh.setMatrixAt(i, dummyPart.matrix.premultiply(dummyRoot.matrix));

      dummyPart.position.set(-0.11, 0.74, 0);
      dummyPart.rotation.set(-swing, 0, 0);
      dummyPart.updateMatrix();
      legRMesh.setMatrixAt(i, dummyPart.matrix.premultiply(dummyRoot.matrix));
    }

    for (const m of allMeshes) {
      m.instanceMatrix.needsUpdate = true;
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
