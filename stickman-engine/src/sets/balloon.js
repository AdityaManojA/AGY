import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gloss } from '../materials/gloss.js';
import { emitter } from '../fx/particles.js';
import { clamp, ease, lerp, rng } from '../core/time.js';
import { createCrowd } from './crowd.js';

const SUN_DIR = new THREE.Vector3(-0.5, 0.35, 0.45).normalize();

const ENVELOPE_CONTROL_POINTS = [
  [0.00, 1.15],
  [0.12, 1.48],
  [0.28, 2.28],
  [0.48, 3.14],
  [0.65, 3.35],
  [0.82, 2.68],
  [0.93, 1.45],
  [0.985, 0.45],
  [1.00, 0.00],
];

const ENVELOPE_BASE_Y = 2.60;
const ENVELOPE_HEIGHT = 9.00;
const GORE_COUNT = 16;

function addSolid(parent, mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function resolveAnchor(val, anchors, fallback) {
  if (typeof val === 'string' && anchors?.[val]) return anchors[val];
  if (Array.isArray(val) && val.length >= 3) return val;
  return fallback;
}

function sampleEnvelopeRadius(t) {
  const u = clamp(t, 0, 1);
  const pts = ENVELOPE_CONTROL_POINTS;
  for (let i = 0; i < pts.length - 1; i++) {
    const [t0, r0] = pts[i];
    const [t1, r1] = pts[i + 1];
    if (u <= t1 || i === pts.length - 2) {
      const local = clamp((u - t0) / Math.max(1e-6, t1 - t0), 0, 1);
      return lerp(r0, r1, ease.inOutSine(local));
    }
  }
  return 0;
}

function createWickerTexture(trackDisposables) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng('balloon:wicker');

  ctx.fillStyle = '#6b4223';
  ctx.fillRect(0, 0, size, size);

  const cols = 16;
  const rows = 16;
  const cw = size / cols;
  const rh = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const over = (r + c) % 2 === 0;
      const x = c * cw;
      const y = r * rh;
      const shade = (rand() - 0.5) * 18;
      const baseR = Math.round(clamp(138 + shade, 80, 185));
      const baseG = Math.round(clamp(88 + shade * 0.7, 50, 130));
      const baseB = Math.round(clamp(46 + shade * 0.4, 25, 80));

      ctx.fillStyle = over ? `rgb(${baseR},${baseG},${baseB})` : `rgb(${baseR - 22},${baseG - 16},${baseB - 10})`;
      ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);

      // Subtle reed highlight & weave shadow
      ctx.fillStyle = over ? 'rgba(255, 224, 175, 0.22)' : 'rgba(28, 14, 6, 0.30)';
      if (over) {
        ctx.fillRect(x + 2, y + rh * 0.25, cw - 4, rh * 0.45);
      } else {
        ctx.fillRect(x + cw * 0.25, y + 2, cw * 0.45, rh - 4);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 2);
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function createLawnTexture(trackDisposables) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng('balloon:lawn');

  const stripes = 8;
  const stripeW = size / stripes;
  for (let s = 0; s < stripes; s++) {
    ctx.fillStyle = s % 2 === 0 ? '#5c8a3a' : '#4d772f';
    ctx.fillRect(s * stripeW, 0, stripeW, size);
  }

  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 5 + rand() * 12;
    ctx.globalAlpha = 0.16 + rand() * 0.18;
    ctx.strokeStyle = rand() > 0.5 ? '#7aa84d' : '#3d6324';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 4, y + len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function createGravelTexture(trackDisposables) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng('balloon:gravel');

  ctx.fillStyle = '#d8c5a0';
  ctx.fillRect(0, 0, size, size);

  const tones = ['#efe2c6', '#c4af87', '#b59c74', '#e5d4b2'];
  for (let i = 0; i < 2400; i++) {
    ctx.globalAlpha = 0.35 + rand() * 0.45;
    ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 1.2 + rand() * 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 14);
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function createGoredEnvelopeGeometry(trackGeo) {
  const subSegs = 6;
  const ySegs = 48;
  const positions = [];
  const uvs = [];
  const indices = [];

  // Split vertices along gore seams so each of the 16 gores holds crisp pillowy specular highlights
  for (let g = 0; g < GORE_COUNT; g++) {
    const theta0 = (g / GORE_COUNT) * Math.PI * 2;
    const theta1 = ((g + 1) / GORE_COUNT) * Math.PI * 2;
    const baseVertex = positions.length / 3;

    for (let iy = 0; iy <= ySegs; iy++) {
      const t = iy / ySegs;
      const y = ENVELOPE_BASE_Y + t * ENVELOPE_HEIGHT;
      const rBase = sampleEnvelopeRadius(t);
      const puffAmp = rBase * 0.024 * (1 - Math.pow(t, 4));

      for (let is = 0; is <= subSegs; is++) {
        const phi = is / subSegs;
        const theta = lerp(theta0, theta1, phi);
        const r = rBase + Math.sin(phi * Math.PI) * puffAmp;
        positions.push(Math.sin(theta) * r, y, Math.cos(theta) * r);
        uvs.push((g + phi) / GORE_COUNT, t);
      }
    }

    const rowStride = subSegs + 1;
    for (let iy = 0; iy < ySegs; iy++) {
      for (let is = 0; is < subSegs; is++) {
        const a = baseVertex + iy * rowStride + is;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
  }

  const geo = trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildSkyDome(group, trackGeo, trackMat) {
  const skyGeo = trackGeo(new THREE.SphereGeometry(340, 32, 20));
  const skyMat = trackMat(new THREE.ShaderMaterial({
    uniforms: {
      uSun: { value: SUN_DIR.clone() },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSun;
      uniform float uTime;
      varying vec3 vWorldPos;

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash2(i + vec2(0.0, 0.0)), hash2(i + vec2(1.0, 0.0)), u.x),
          mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 4; i++) {
          v += a * noise2(p);
          p = p * 2.02 + vec2(13.7, 29.3);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldPos);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 zenith = vec3(0.30, 0.48, 0.85);
        vec3 horizon = vec3(0.96, 0.77, 0.55);
        vec3 col = mix(horizon, zenith, pow(h, 0.58));

        float s = max(dot(d, normalize(uSun)), 0.0);
        col += vec3(0.65, 0.42, 0.20) * pow(s, 10.0) + vec3(1.15, 0.90, 0.58) * pow(s, 180.0);

        vec2 cuv = (d.xz / (max(0.05, d.y) + 0.34)) * 1.35 + vec2(uTime * 0.012, uTime * 0.004);
        float n = fbm(cuv);
        float cloudMask = smoothstep(0.52, 0.78, n) * smoothstep(0.02, 0.16, h);
        vec3 cloudCol = mix(vec3(0.98, 0.86, 0.70), vec3(1.0, 0.94, 0.82), pow(s, 3.0));
        col = mix(col, cloudCol, cloudMask * 0.62);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  }));

  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.renderOrder = 1;
  group.add(skyMesh);
  return skyMat.uniforms;
}

function buildAnimalProp(species, basePos, trackGeo) {
  const root = new THREE.Group();
  root.position.set(basePos[0], basePos[1], basePos[2]);

  const rig = new THREE.Group();
  root.add(rig);

  const eyeDark = gloss({ base: '#141112', roughness: 0.15 });
  const eyeWhite = gloss({ base: '#faf8f2', roughness: 0.20 });

  let hindLegR = null;
  let wingR = null;
  const feathers = [];

  if (species === 'sheep') {
    const woolMat = gloss({ base: '#f6f1e6', roughness: 0.34 });
    const faceMat = gloss({ base: '#2c2422', roughness: 0.30 });

    // Fluffy cloud silhouette (~0.44 m wide, head tucked at y=0.72 until peek)
    for (const [ox, oy, oz, r] of [
      [0, 0.50, 0.0, 0.17],
      [-0.12, 0.52, 0.03, 0.13],
      [0.12, 0.52, 0.03, 0.13],
      [0, 0.62, -0.02, 0.14],
    ]) {
      const puff = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 12, 10)), woolMat));
      puff.position.set(ox, oy, oz);
    }

    // Hind legs tucked inside basket below rim until kick
    for (const sx of [-1, 1]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(sx * 0.10, 0.42, -0.04);
      const leg = addSolid(legPivot, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.022, 0.34, 8)), faceMat));
      leg.position.y = -0.17;
      const hoof = addSolid(legPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 8, 8)), eyeDark));
      hoof.position.y = -0.34;
      rig.add(legPivot);
      if (sx > 0) hindLegR = legPivot;
    }

    const head = new THREE.Group();
    head.position.set(0, 0.76, 0.09);
    const snout = addSolid(head, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 14, 12)), faceMat));
    snout.scale.set(0.95, 0.92, 1.15);
    const cap = addSolid(head, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 12, 10)), woolMat));
    cap.position.set(0, 0.085, -0.02);
    cap.scale.set(1.05, 0.72, 1.0);

    for (const sx of [-1, 1]) {
      const ear = addSolid(head, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 10, 8)), faceMat));
      ear.scale.set(1.55, 0.52, 0.62);
      ear.position.set(sx * 0.14, 0.02, -0.01);
      ear.rotation.z = -sx * 0.25;

      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 8, 8)), eyeWhite);
      eye.position.set(sx * 0.052, 0.03, 0.098);
      const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 8, 8)), eyeDark);
      pupil.position.set(sx * 0.055, 0.03, 0.116);
      head.add(eye, pupil);
    }
    rig.add(head);
  } else if (species === 'duck') {
    const bodyMat = gloss({ base: '#fbf7ec', roughness: 0.24 });
    const billMat = gloss({ base: '#f08924', roughness: 0.24 });

    const body = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.17, 14, 12)), bodyMat));
    body.scale.set(0.95, 0.95, 1.18);
    body.position.set(0, 0.48, 0);

    for (const sx of [-1, 1]) {
      const wing = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), bodyMat));
      wing.scale.set(0.45, 0.78, 1.15);
      wing.position.set(sx * 0.155, 0.50, -0.01);
    }

    const neck = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.062, 0.082, 0.24, 12)), bodyMat));
    neck.position.set(0, 0.66, 0.04);

    const head = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.112, 14, 12)), bodyMat));
    head.position.set(0, 0.79, 0.06);

    const bill = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 12, 10)), billMat));
    bill.scale.set(0.95, 0.45, 1.38);
    bill.position.set(0, 0.77, 0.18);

    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.020, 8, 8)), eyeDark);
      eye.position.set(sx * 0.062, 0.82, 0.145);
      rig.add(eye);
    }
  } else {
    // Rooster: russet body, green/red tail plume, red scalloped comb & wattle, gold beak
    const bodyMat = gloss({ base: '#d96e26', roughness: 0.28 });
    const combMat = gloss({ base: '#d62424', roughness: 0.26 });
    const tailMat = gloss({ base: '#1e5c4a', roughness: 0.28 });
    const beakMat = gloss({ base: '#f0b22e', roughness: 0.24 });

    const body = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.165, 14, 12)), bodyMat));
    body.scale.set(0.9, 1.0, 1.15);
    body.position.set(0, 0.49, 0);

    for (const sx of [-1, 1]) {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(sx * 0.135, 0.55, 0);
      const wing = addSolid(wingPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 10, 8)), bodyMat));
      wing.scale.set(0.42, 0.92, 1.15);
      wing.position.set(sx * 0.02, -0.06, -0.01);
      rig.add(wingPivot);
      if (sx > 0) wingR = wingPivot;
    }

    for (const [ang, mat] of [[-0.22, tailMat], [0.0, combMat], [0.22, tailMat]]) {
      const plume = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 10, 8)), mat));
      plume.scale.set(0.42, 1.65, 0.75);
      plume.position.set(Math.sin(ang) * 0.08, 0.64, -0.15);
      plume.rotation.x = -0.35;
      plume.rotation.z = -ang * 1.4;
    }

    const neck = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.095, 0.22, 12)), bodyMat));
    neck.position.set(0, 0.65, 0.05);

    const head = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 14, 12)), bodyMat));
    head.position.set(0, 0.78, 0.07);

    // 3-lobe red comb on top of head
    for (const [cz, cr] of [[0.01, 0.042], [0.06, 0.050], [0.11, 0.038]]) {
      const lobe = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(cr, 10, 8)), combMat));
      lobe.scale.set(0.55, 1.15, 0.9);
      lobe.position.set(0, 0.89, cz);
    }

    const beak = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.036, 0.11, 8)), beakMat));
    beak.rotation.x = Math.PI * 0.52;
    beak.position.set(0, 0.77, 0.20);

    const wattle = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 8, 8)), combMat));
    wattle.scale.set(0.7, 1.25, 0.8);
    wattle.position.set(0, 0.71, 0.155);

    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.020, 8, 8)), eyeDark);
      eye.position.set(sx * 0.060, 0.80, 0.145);
      rig.add(eye);
    }

    // 3 loose feathers for ouch pop
    const featherGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 6));
    featherGeo.scale(0.32, 1.5, 0.55);
    const featherSpecs = [
      { vx: -0.30, vy: 1.55, vz: 0.20, mat: bodyMat },
      { vx: 0.05, vy: 1.85, vz: 0.26, mat: beakMat },
      { vx: 0.34, vy: 1.40, vz: 0.16, mat: tailMat },
    ];
    for (const fs of featherSpecs) {
      const fm = new THREE.Mesh(featherGeo, fs.mat);
      fm.visible = false;
      root.add(fm);
      feathers.push({ mesh: fm, ...fs });
    }
  }

  function applyAnim(animList, tRel = 0) {
    const raw = Array.isArray(animList) ? animList.filter((a) => a && a.do) : [];
    if (raw.some((a) => a.do === 'hidden')) {
      root.visible = false;
      return;
    }
    root.visible = true;

    const sorted = raw
      .map((a, idx) => ({ a, idx, t: a.t ?? 0 }))
      .sort((x, y) => (x.t !== y.t ? x.t - y.t : x.idx - y.idx))
      .map((x) => x.a);

    const hasPeek = sorted.some((a) => a.do === 'peek');
    const hasAction = sorted.some((a) => a.do === 'kick' || a.do === 'ouch');

    let peekAmount = !hasPeek && hasAction ? 1 : 0;
    let bobPhase = 0;
    let kickAnim = null;
    let ouchAnim = null;

    for (const a of sorted) {
      const t0 = a.t ?? 0;
      if (a.do === 'peek') {
        if (tRel < t0) continue;
        const dur = Math.max(0.05, a.dur ?? 0.38);
        const u = clamp((tRel - t0) / dur, 0, 1);
        peekAmount = ease.outBack(u);
        bobPhase = Math.max(0, tRel - t0);
      } else if (a.do === 'kick' && tRel >= t0) {
        kickAnim = a;
      } else if (a.do === 'ouch' && tRel >= t0) {
        ouchAnim = a;
      }
    }

    let extraY = 0;
    let rotX = peekAmount > 0.2 ? Math.sin(bobPhase * 4.4) * 0.05 * peekAmount : 0;
    let rotY = 0;
    let rotZ = peekAmount > 0.2 ? Math.cos(bobPhase * 3.1) * 0.04 * peekAmount : 0;

    if (hindLegR) {
      hindLegR.rotation.set(0, 0, 0);
    }
    if (wingR) {
      wingR.rotation.set(0, 0, 0);
    }
    for (const f of feathers) {
      f.mesh.visible = false;
    }

    if (species === 'sheep' && kickAnim && hindLegR) {
      const dt = tRel - (kickAnim.t ?? 0);
      const dur = 0.35;
      if (dt >= 0 && dt <= dur) {
        const u = clamp(dt / dur, 0, 1);
        const k = Math.pow(Math.sin(u * Math.PI), 0.7);
        extraY += 0.26 * k;
        rotY = -0.68 * k;
        rotZ += 0.22 * k;
        hindLegR.rotation.z = 1.65 * k;
        hindLegR.rotation.x = -0.35 * k;
      }
    }

    if (species === 'rooster' && ouchAnim) {
      const dt = tRel - (ouchAnim.t ?? 0);
      const joltU = clamp(dt / 0.32, 0, 1);
      const jolt = dt < 0.32 ? Math.sin(joltU * Math.PI) : 0;
      extraY += 0.34 * jolt;
      rotZ -= 0.26 * jolt;
      rotX -= 0.18 * jolt;

      if (wingR) {
        const wingU = clamp(dt / 0.55, 0, 1);
        const flap = dt < 0.55 ? Math.sin(wingU * Math.PI) : 0;
        wingR.rotation.z = -1.45 * flap;
        wingR.rotation.y = 0.35 * flap;
      }

      for (let fi = 0; fi < feathers.length; fi++) {
        const f = feathers[fi];
        if (dt >= 0 && dt < 1.05) {
          const fx = f.vx * dt + Math.sin(dt * 11 + fi * 2.1) * 0.06 * dt;
          const fy = 0.96 + f.vy * dt - 2.35 * dt * dt;
          const fz = 0.06 + f.vz * dt;
          if (fy > 0.36) {
            f.mesh.visible = true;
            f.mesh.position.set(fx, fy, fz);
            f.mesh.rotation.set(dt * 4.5 + fi, dt * 3.1, dt * 6.0 - fi);
          }
        }
      }
    }

    rig.position.set(0, peekAmount * 0.38 + extraY, peekAmount * 0.07);
    rig.rotation.set(rotX, rotY, rotZ);
  }

  applyAnim([], 0);
  root.userData.applyAnim = applyAnim;
  return root;
}

function evalBalloonState(animList, tRel, anchors) {
  const list = Array.isArray(animList) ? animList.filter((a) => a && a.do) : [];
  const timed = list
    .map((a, idx) => ({ a, idx, t: a.t ?? 0 }))
    .sort((x, y) => (x.t !== y.t ? x.t - y.t : x.idx - y.idx))
    .map((x) => x.a);

  let pos = [0, 0, 0];
  let ropeSlack = 1.0;
  let swayAmp = 1.0;

  for (let i = 0; i < timed.length; i++) {
    const a = timed[i];
    const t0 = a.t ?? 0;
    if (t0 > tRel) break;

    // If a later anim exists and starts before tRel, clamp this anim at the next start time
    const nextT = i + 1 < timed.length && (timed[i + 1].t ?? 0) <= tRel
      ? timed[i + 1].t
      : tRel;
    const evalT = Math.min(tRel, nextT);

    if (a.do === 'tethered') {
      pos = [0, 0, 0];
      ropeSlack = 1.0;
      swayAmp = 1.0;
    } else if (a.do === 'rise') {
      const dur = Math.max(0.05, a.dur ?? 1.4);
      const height = a.height ?? 3.0;
      const u = clamp((evalT - t0) / dur, 0, 1);
      pos = [pos[0], pos[1] + height * ease.inOutCubic(u), pos[2]];
      ropeSlack = lerp(1.0, 0.0, clamp(u * 2.5, 0, 1));
      swayAmp = 0.75;
    } else if (a.do === 'drift') {
      const dur = Math.max(0.05, a.dur ?? 2.0);
      const toPos = resolveAnchor(a.to, anchors, pos);
      const u = clamp((evalT - t0) / dur, 0, 1);
      const k = ease.inOutSine(u);
      pos = [lerp(pos[0], toPos[0], k), lerp(pos[1], toPos[1], k), lerp(pos[2], toPos[2], k)];
      ropeSlack = 0.0;
      swayAmp = 0.65;
    }
  }

  const maxRad = (2.0 * Math.PI) / 180;
  const roll = Math.sin(tRel * 1.35) * maxRad * swayAmp;
  const pitch = Math.cos(tRel * 1.05 + 0.6) * maxRad * 0.7 * swayAmp;
  const bobY = Math.sin(tRel * 1.6) * 0.035 * swayAmp;

  return {
    pos: [pos[0], pos[1] + bobY, pos[2]],
    pitch,
    roll,
    ropeSlack,
  };
}

function buildBalloonProp(anchors, trackGeo, trackMat, trackDisposables) {
  const balloonGroup = new THREE.Group();
  const swayPivot = new THREE.Group();
  balloonGroup.add(swayPivot);

  const blueLacquer = gloss({ base: '#1b3f8f' });
  const goldMat = gloss({ base: '#e2b04a', metal: 1, roughness: 0.25 });
  const brassMat = gloss({ base: '#d9a441', metal: 1, roughness: 0.22 });
  const ropeMat = gloss({ base: '#c9a66b', roughness: 0.55, clearcoat: 0.2 });
  const ironMat = gloss({ base: '#2c2f36', metal: 0.7, roughness: 0.42 });

  const wickerTex = createWickerTexture(trackDisposables);
  const wickerMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: wickerTex,
    roughness: 0.52,
    metalness: 0.0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.16,
    side: THREE.DoubleSide,
  }));

  // 1. Envelope: 16-gore royal blue lacquer pear (~9 m tall, y=2.60..11.60)
  const envGeo = createGoredEnvelopeGeometry(trackGeo);
  addSolid(swayPivot, new THREE.Mesh(envGeo, blueLacquer));
  // inside of the open throat, seen from below: dark cloth, so the single-sided lacquer never reads as glass
  swayPivot.add(new THREE.Mesh(envGeo, trackMat(new THREE.MeshStandardMaterial({ color: '#141a33', roughness: 0.9, side: THREE.BackSide }))));

  // 16 raised gold gore seams running from throat to crown
  const seamPts = [];
  for (let iy = 0; iy <= 28; iy++) {
    const t = iy / 28;
    seamPts.push(new THREE.Vector3(0, ENVELOPE_BASE_Y + t * ENVELOPE_HEIGHT, sampleEnvelopeRadius(t) + 0.015));
  }
  const seamCurve = new THREE.CatmullRomCurve3(seamPts);
  const seamGeo = trackGeo(new THREE.TubeGeometry(seamCurve, 32, 0.028, 6, false));
  for (let g = 0; g < GORE_COUNT; g++) {
    const seam = addSolid(swayPivot, new THREE.Mesh(seamGeo, goldMat));
    seam.rotation.y = (g / GORE_COUNT) * Math.PI * 2;
  }

  // 5 raised gold trim rings (clear of gore puff peaks)
  const trimRings = [
    { t: 0.005, tube: 0.068 },
    { t: 0.165, tube: 0.055 },
    { t: 0.42, tube: 0.068 },
    { t: 0.54, tube: 0.068 },
    { t: 0.80, tube: 0.056 },
  ];
  for (const ring of trimRings) {
    const y = ENVELOPE_BASE_Y + ring.t * ENVELOPE_HEIGHT;
    const r = sampleEnvelopeRadius(ring.t) * 1.024 + 0.020;
    const torus = addSolid(swayPivot, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r, ring.tube, 10, 64)), goldMat));
    torus.rotation.x = Math.PI / 2;
    torus.position.y = y;
  }

  // Gold equator belt band (t = 0.42..0.54) + 16 embossed medallions on lower swell & equator
  const beltPts = [];
  for (let i = 0; i <= 8; i++) {
    const t = lerp(0.425, 0.535, i / 8);
    beltPts.push(new THREE.Vector2(sampleEnvelopeRadius(t) * 1.025 + 0.025, ENVELOPE_BASE_Y + t * ENVELOPE_HEIGHT));
  }
  addSolid(swayPivot, new THREE.Mesh(trackGeo(new THREE.LatheGeometry(beltPts, 48)), goldMat));

  const medGeo = trackGeo(new THREE.SphereGeometry(0.22, 12, 10));
  medGeo.scale(1, 1, 0.35);
  for (const [mt, mMat] of [[0.48, blueLacquer], [0.27, goldMat]]) {
    const my = ENVELOPE_BASE_Y + mt * ENVELOPE_HEIGHT;
    const mr = sampleEnvelopeRadius(mt) * 1.025 + 0.038;
    for (let g = 0; g < GORE_COUNT; g++) {
      const ang = ((g + 0.5) / GORE_COUNT) * Math.PI * 2;
      const med = addSolid(swayPivot, new THREE.Mesh(medGeo, mMat));
      med.position.set(Math.sin(ang) * mr, my, Math.cos(ang) * mr);
      med.rotation.y = ang;
    }
  }

  // 16 gold catenary swags below equator & 16 upper swags below crown ring (tracking gore puff)
  for (const [tTop, tDip, hasTassel] of [[0.42, 0.315, true], [0.80, 0.725, false]]) {
    const swagPts = [];
    const halfAng = Math.PI / GORE_COUNT;
    for (let s = 0; s <= 10; s++) {
      const u = s / 10;
      const ang = lerp(-halfAng, halfAng, u);
      const dip = Math.sin(u * Math.PI);
      const t = lerp(tTop, tDip, dip);
      const rBase = sampleEnvelopeRadius(t);
      const puff = rBase * 0.024 * (1 - Math.pow(t, 4)) * dip;
      const r = rBase + puff + 0.032;
      swagPts.push(new THREE.Vector3(Math.sin(ang) * r, ENVELOPE_BASE_Y + t * ENVELOPE_HEIGHT, Math.cos(ang) * r));
    }
    const swagGeo = trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(swagPts), 14, 0.032, 6, false));
    const tasselGeo = trackGeo(new THREE.SphereGeometry(0.085, 10, 8));
    tasselGeo.scale(0.85, 1.35, 0.85);
    const dipR = sampleEnvelopeRadius(tDip) * 1.024 + 0.055;
    const dipY = ENVELOPE_BASE_Y + tDip * ENVELOPE_HEIGHT - 0.12;

    for (let g = 0; g < GORE_COUNT; g++) {
      const rotY = ((g + 0.5) / GORE_COUNT) * Math.PI * 2;
      const sw = addSolid(swayPivot, new THREE.Mesh(swagGeo, goldMat));
      sw.rotation.y = rotY;
      if (hasTassel) {
        const tas = addSolid(swayPivot, new THREE.Mesh(tasselGeo, goldMat));
        tas.position.set(Math.sin(rotY) * dipR, dipY, Math.cos(rotY) * dipR);
      }
    }
  }

  // Gold crown band + finial peaking at y = 11.85 (balloon.top)
  const crownPts = [];
  for (let i = 0; i <= 10; i++) {
    const t = lerp(0.89, 1.0, i / 10);
    crownPts.push(new THREE.Vector2(sampleEnvelopeRadius(t) * 1.025 + 0.025, ENVELOPE_BASE_Y + t * ENVELOPE_HEIGHT));
  }
  addSolid(swayPivot, new THREE.Mesh(trackGeo(new THREE.LatheGeometry(crownPts, 48)), goldMat));

  const finialBase = addSolid(swayPivot, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.22, 0.28, 14)), goldMat));
  finialBase.position.y = 11.62;
  const finialOrb = addSolid(swayPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 14, 10)), goldMat));
  finialOrb.position.y = 11.79;

  // 2. Round wicker gallery/basket (floor y = 0.30, wall y = 0.24..1.14, brass rail y = 1.30)
  const basketGroup = new THREE.Group();
  swayPivot.add(basketGroup);

  const floorMesh = addSolid(basketGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.22, 1.18, 0.10, 32)), wickerMat));
  floorMesh.position.y = 0.25;

  const baseTrim = addSolid(basketGroup, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.22, 0.045, 10, 48)), brassMat));
  baseTrim.rotation.x = Math.PI / 2;
  baseTrim.position.y = 0.25;

  const wallGeo = trackGeo(new THREE.CylinderGeometry(1.25, 1.18, 0.90, 36, 1, true));
  const wallMesh = addSolid(basketGroup, new THREE.Mesh(wallGeo, wickerMat));
  wallMesh.position.y = 0.69;

  const rimMesh = addSolid(basketGroup, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.23, 0.055, 10, 48)), wickerMat));
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = 1.14;

  // Inner platform so seated/standing animal heads wait cleanly just below rim before peek
  const innerBench = addSolid(basketGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.06, 1.06, 0.06, 24)), wickerMat));
  innerBench.position.y = 0.33;

  // Brass handrail + 8 vertical stanchions + 8 suspension ropes (rotated PI/8 so front view frames duck)
  const railMesh = addSolid(basketGroup, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.19, 0.032, 10, 48)), brassMat));
  railMesh.rotation.x = Math.PI / 2;
  railMesh.position.y = 1.30;

  const stanchionGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.22, 8));
  const ropeAnchors = [];
  for (let i = 0; i < 8; i++) {
    const ang = ((i + 0.5) / 8) * Math.PI * 2;
    const sx = Math.sin(ang);
    const sz = Math.cos(ang);
    const st = addSolid(basketGroup, new THREE.Mesh(stanchionGeo, brassMat));
    st.position.set(sx * 1.19, 1.21, sz * 1.19);
    ropeAnchors.push({ sx, sz });
  }

  // 8 suspension ropes (built as 2-segment elbows so tether slack visibly bows them)
  const suspSegGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 1.0, 6));
  const suspensionRopes = ropeAnchors.map(({ sx, sz }) => {
    const pBot = new THREE.Vector3(sx * 1.19, 1.30, sz * 1.19);
    const pTop = new THREE.Vector3(sx * 1.16, ENVELOPE_BASE_Y, sz * 1.16);
    const upper = addSolid(basketGroup, new THREE.Mesh(suspSegGeo, ropeMat));
    const lower = addSolid(basketGroup, new THREE.Mesh(suspSegGeo, ropeMat));
    return { sx, sz, pBot, pTop, upper, lower };
  });

  // 4 ground mooring ropes to brass-topped lawn stakes (visible slack while tethered)
  const stakesGroup = new THREE.Group();
  balloonGroup.add(stakesGroup);
  const stakeGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.035, 0.42, 8));
  const stakeCapGeo = trackGeo(new THREE.SphereGeometry(0.055, 10, 8));
  const tetherSegGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 1.0, 6));
  const tetherRopes = [];
  for (let i = 0; i < 4; i++) {
    const ang = ((i + 0.5) / 4) * Math.PI * 2;
    const sx = Math.sin(ang);
    const sz = Math.cos(ang);
    const stakeX = sx * 2.65;
    const stakeZ = sz * 2.65;

    const stake = addSolid(stakesGroup, new THREE.Mesh(stakeGeo, wickerMat));
    stake.position.set(stakeX, 0.16, stakeZ);
    const cap = addSolid(stakesGroup, new THREE.Mesh(stakeCapGeo, brassMat));
    cap.position.set(stakeX, 0.37, stakeZ);

    const segA = addSolid(balloonGroup, new THREE.Mesh(tetherSegGeo, ropeMat));
    const segB = addSolid(balloonGroup, new THREE.Mesh(tetherSegGeo, ropeMat));
    tetherRopes.push({
      basketLocal: new THREE.Vector3(sx * 1.24, 0.45, sz * 1.24),
      groundWorld: new THREE.Vector3(stakeX, 0.35, stakeZ),
      segA,
      segB,
    });
  }

  // 3. Brazier + flickering fire + smoke emitter at center-back [0, 0.30, -0.18]
  const brazierGroup = new THREE.Group();
  brazierGroup.position.set(0, 0.30, -0.18);
  basketGroup.add(brazierGroup);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = addSolid(brazierGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 1.12, 8)), brassMat));
    leg.position.set(Math.sin(a) * 0.18, 0.54, Math.cos(a) * 0.18);
    leg.rotation.z = -Math.sin(a) * 0.10;
    leg.rotation.x = Math.cos(a) * 0.10;
  }

  const bowl = addSolid(brazierGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.16, 0.22, 16)), ironMat));
  bowl.position.y = 1.12;
  const bowlRim = addSolid(brazierGroup, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.025, 8, 24)), brassMat));
  bowlRim.rotation.x = Math.PI / 2;
  bowlRim.position.y = 1.22;

  const flameOuterMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0xff8c1a,
    emissive: 0xff6208,
    emissiveIntensity: 2.0,
    roughness: 0.35,
  }));
  const flameInnerMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0xffe478,
    emissive: 0xffcc40,
    emissiveIntensity: 2.8,
    roughness: 0.25,
    toneMapped: false,
  }));

  const flameOuter = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.48, 12)), flameOuterMat);
  flameOuter.position.y = 1.38;
  const flameInner = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.32, 10)), flameInnerMat);
  flameInner.position.y = 1.33;
  const flameLight = new THREE.PointLight(0xff8e2c, 4.5, 9.5, 1.5);
  flameLight.position.set(0, 1.48, 0);
  brazierGroup.add(flameOuter, flameInner, flameLight);

  const smokeFx = emitter('smoke', {
    count: 26,
    origin: [0, 1.72, -0.18],
    spread: [0.32, 1.35, 0.32],
    size: 0.13,
    color: 0xeae0d2,
    seed: 'balloon:burnerSmoke',
  });
  basketGroup.add(smokeFx.object);
  trackDisposables.push(smokeFx);

  // 3b. Basket ride seats (children of swaying, rising basketGroup, at floor y = 0.36, facing +z)
  const seatA = new THREE.Object3D();
  seatA.name = 'seat.a';
  seatA.position.set(-0.28, 0.36, 0.62);
  const seatB = new THREE.Object3D();
  seatB.name = 'seat.b';
  seatB.position.set(0.28, 0.36, 0.62);
  basketGroup.add(seatA, seatB);

  // 3c. Fuel prop (straw, wool, shoes) arcing into brazier + flare boost
  const fuelGroup = new THREE.Group();
  brazierGroup.add(fuelGroup);

  const strawMat = gloss({ base: '#e6be44', roughness: 0.58, clearcoat: 0.15 });
  const twineMat = gloss({ base: '#5c3a1e', roughness: 0.65, clearcoat: 0.1 });
  const woolFuelMat = gloss({ base: '#a6a29a', roughness: 0.72, clearcoat: 0.1 });
  const woolLightMat = gloss({ base: '#c2bdb4', roughness: 0.68, clearcoat: 0.1 });
  const leatherMat = gloss({ base: '#4a2a16', roughness: 0.42, clearcoat: 0.3 });
  const soleMat = gloss({ base: '#241812', roughness: 0.65, clearcoat: 0.1 });

  const strawMesh = new THREE.Group();
  const stalkGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.020, 0.34, 6));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const r = i === 0 ? 0 : 0.036;
    const st = addSolid(strawMesh, new THREE.Mesh(stalkGeo, strawMat));
    st.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    st.rotation.set((i % 3 - 1) * 0.14, 0, Math.cos(a) * 0.16);
  }
  const tie = addSolid(strawMesh, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.056, 0.012, 6, 14)), twineMat));
  tie.rotation.x = Math.PI / 2;
  strawMesh.rotation.z = Math.PI * 0.42;

  const woolMesh = new THREE.Group();
  for (const [wx, wy, wz, wr, wm] of [
    [0, 0, 0, 0.095, woolFuelMat],
    [-0.07, 0.02, 0.03, 0.072, woolLightMat],
    [0.075, 0.01, -0.02, 0.075, woolFuelMat],
    [0.01, 0.05, 0.05, 0.068, woolLightMat],
    [-0.04, -0.02, -0.05, 0.065, woolFuelMat],
    [0.04, 0.04, -0.04, 0.062, woolLightMat],
  ]) {
    const puff = addSolid(woolMesh, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(wr, 10, 8)), wm));
    puff.position.set(wx, wy, wz);
  }

  const shoesMesh = new THREE.Group();
  const shoeBodyGeo = trackGeo(new RoundedBoxGeometry(0.085, 0.055, 0.19, 2, 0.015));
  const shoeSoleGeo = trackGeo(new THREE.BoxGeometry(0.090, 0.018, 0.195));
  const shoeHeelGeo = trackGeo(new THREE.BoxGeometry(0.080, 0.024, 0.055));
  const buckleGeo = trackGeo(new THREE.TorusGeometry(0.018, 0.005, 6, 12));
  for (const [sx, sy, sz, ry] of [[-0.055, 0, 0.01, 0.22], [0.055, 0.02, -0.015, -0.32]]) {
    const shoe = new THREE.Group();
    const sBody = addSolid(shoe, new THREE.Mesh(shoeBodyGeo, leatherMat));
    sBody.position.y = 0.035;
    const sSole = addSolid(shoe, new THREE.Mesh(shoeSoleGeo, soleMat));
    sSole.position.y = 0.009;
    const sHeel = addSolid(shoe, new THREE.Mesh(shoeHeelGeo, soleMat));
    sHeel.position.set(0, -0.005, -0.062);
    const sBuckle = addSolid(shoe, new THREE.Mesh(buckleGeo, brassMat));
    sBuckle.rotation.x = Math.PI / 2;
    sBuckle.position.set(0, 0.065, 0.025);
    shoe.position.set(sx, sy, sz);
    shoe.rotation.y = ry;
    shoesMesh.add(shoe);
  }

  fuelGroup.add(strawMesh, woolMesh, shoesMesh);

  const FUEL_SPECS = {
    straw: {
      mesh: strawMesh,
      start: [-0.78, 1.56, 0.22],
      end: [-0.08, 1.23, 0.04],
      restRot: [0.25, 0.4, 1.28],
    },
    wool: {
      mesh: woolMesh,
      start: [0.78, 1.56, 0.22],
      end: [0.08, 1.24, -0.02],
      restRot: [0.15, -0.5, 0.2],
    },
    shoes: {
      mesh: shoesMesh,
      start: [-0.72, 1.60, 0.30],
      end: [0.0, 1.25, 0.05],
      restRot: [-0.35, 0.6, 0.18],
    },
  };

  let fireFlareBoost = 0;

  function applyFuelAnim(animList, tRel = 0) {
    const raw = Array.isArray(animList) ? animList.filter((a) => a && a.do) : [];
    if (raw.some((a) => a.do === 'hidden')) {
      fuelGroup.visible = false;
      fireFlareBoost = 0;
      return;
    }
    fuelGroup.visible = true;

    const feeds = raw
      .filter((a) => a.do === 'feed')
      .map((a, idx) => ({ a, idx, t: a.t ?? 0 }))
      .sort((x, y) => (x.t !== y.t ? x.t - y.t : x.idx - y.idx))
      .map((x) => x.a);

    const activeByItem = {};
    let flare = 0;
    for (const f of feeds) {
      const t0 = f.t ?? 0;
      if (tRel < t0) continue;
      const itemKey = String(f.item || f.on || f.target || 'straw').toLowerCase();
      if (FUEL_SPECS[itemKey]) {
        activeByItem[itemKey] = f;
      }
      const dt = tRel - t0;
      if (dt >= 0.4 && dt < 0.7) {
        flare += Math.sin(((dt - 0.4) / 0.3) * Math.PI);
      }
    }
    fireFlareBoost = clamp(flare, 0, 1.6);

    for (const [key, spec] of Object.entries(FUEL_SPECS)) {
      const f = activeByItem[key];
      if (!f) {
        spec.mesh.visible = false;
        continue;
      }
      spec.mesh.visible = true;
      const dt = tRel - (f.t ?? 0);
      if (dt < 0.4) {
        const u = clamp(dt / 0.4, 0, 1);
        const arcY = Math.sin(u * Math.PI) * 0.40;
        spec.mesh.position.set(
          lerp(spec.start[0], spec.end[0], u),
          lerp(spec.start[1], spec.end[1], u) + arcY,
          lerp(spec.start[2], spec.end[2], u)
        );
        const spin = (1 - u) * Math.PI * 1.3;
        spec.mesh.rotation.set(spec.restRot[0] + spin, spec.restRot[1] + spin * 0.7, spec.restRot[2] - spin * 0.5);
      } else {
        spec.mesh.position.set(spec.end[0], spec.end[1], spec.end[2]);
        spec.mesh.rotation.set(spec.restRot[0], spec.restRot[1], spec.restRot[2]);
      }
    }
  }
  applyFuelAnim([], 0);
  fuelGroup.userData.applyAnim = applyFuelAnim;

  // 3d. Smoke prop (thick grey-brown column rising from brazier into envelope throat)
  const BILLOW_COUNT = 64;
  const billowGroup = new THREE.Group();
  billowGroup.position.set(0, 1.52, -0.18);
  basketGroup.add(billowGroup);

  const billowGeo = trackGeo(new THREE.IcosahedronGeometry(0.24, 1));
  const billowMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.94,
    metalness: 0.0,
    transparent: true,
    opacity: 0.86,
  }));
  const billowMesh = new THREE.InstancedMesh(billowGeo, billowMat, BILLOW_COUNT);
  billowMesh.frustumCulled = false;
  billowMesh.castShadow = false;
  billowMesh.receiveShadow = false;
  billowGroup.add(billowMesh);
  trackDisposables.push(billowMesh);

  const billowRand = rng('balloon:billowSmoke');
  const billowPalette = [0x5b4e45, 0x6e5f53, 0x7d6e60, 0x4b4038];
  const billowParticles = [];
  const tmpBillowCol = new THREE.Color();
  for (let i = 0; i < BILLOW_COUNT; i++) {
    billowParticles.push({
      phase01: i / BILLOW_COUNT + billowRand() * 0.04,
      speed: 0.42 + billowRand() * 0.28,
      ox: (billowRand() - 0.5) * 0.42,
      oz: (billowRand() - 0.5) * 0.42,
      scale: 0.72 + billowRand() * 0.65,
      wobblePhase: billowRand() * Math.PI * 2,
    });
    tmpBillowCol.setHex(billowPalette[Math.floor(billowRand() * billowPalette.length)]);
    billowMesh.setColorAt(i, tmpBillowCol);
  }
  if (billowMesh.instanceColor) billowMesh.instanceColor.needsUpdate = true;

  const billowDummy = new THREE.Object3D();
  function applySmokeAnim(animList, tRel = 0) {
    const raw = Array.isArray(animList) ? animList.filter((a) => a && a.do) : [];
    if (raw.some((a) => a.do === 'hidden')) {
      billowGroup.visible = false;
      return;
    }

    const billows = raw
      .filter((a) => a.do === 'billow')
      .map((a, idx) => ({ a, idx, t: a.t ?? 0 }))
      .sort((x, y) => (x.t !== y.t ? x.t - y.t : x.idx - y.idx))
      .map((x) => x.a);

    let active = null;
    for (const b of billows) {
      if ((b.t ?? 0) <= tRel) active = b;
    }
    if (!active) {
      billowGroup.visible = false;
      return;
    }

    const t0 = active.t ?? 0;
    const dur = Math.max(0.1, active.dur ?? 1.5);
    const dt = tRel - t0;
    if (dt < 0 || dt > dur) {
      billowGroup.visible = false;
      return;
    }

    billowGroup.visible = true;
    const columnH = 2.35;
    const reachFrac = 1 - (1 - clamp(dt / 0.35, 0, 1)) ** 2;
    const fadeIn = clamp(dt / 0.15, 0, 1);
    const fadeOut = dur > 0.5 ? clamp((dur - dt) / 0.25, 0, 1) : 1;
    const envAlpha = fadeIn * fadeOut;

    for (let i = 0; i < BILLOW_COUNT; i++) {
      const p = billowParticles[i];
      const prog = (p.phase01 + dt * p.speed) % 1;
      if (prog > reachFrac) {
        billowDummy.position.set(0, -10, 0);
        billowDummy.scale.setScalar(0.0001);
      } else {
        const py = prog * columnH;
        const spreadR = 0.25 + prog * 1.15;
        const px = p.ox * spreadR + Math.sin(dt * 2.2 + p.wobblePhase) * 0.10;
        const pz = p.oz * spreadR + prog * 0.18 + Math.cos(dt * 1.9 + p.wobblePhase) * 0.10;
        const s = p.scale * (0.55 + prog * 1.15) * (1 - Math.pow(prog, 4)) * envAlpha;
        billowDummy.position.set(px, py, pz);
        billowDummy.rotation.set(dt * 0.7 + p.wobblePhase, dt * 0.5, p.wobblePhase);
        billowDummy.scale.setScalar(Math.max(0.001, s));
      }
      billowDummy.updateMatrix();
      billowMesh.setMatrixAt(i, billowDummy.matrix);
    }
    billowMesh.instanceMatrix.needsUpdate = true;
  }
  applySmokeAnim([], 0);
  billowGroup.userData.applyAnim = applySmokeAnim;

  // 4. 3 Animal passengers inside the basket
  const sheep = buildAnimalProp('sheep', anchors['basket.sheep'], trackGeo);
  const duck = buildAnimalProp('duck', anchors['basket.duck'], trackGeo);
  const rooster = buildAnimalProp('rooster', anchors['basket.rooster'], trackGeo);
  basketGroup.add(sheep, duck, rooster);

  // Helper to orient a cylinder between two Vector3 points
  const _dir = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _mid = new THREE.Vector3();

  function placeSegment(mesh, p0, p1) {
    _dir.subVectors(p1, p0);
    const len = Math.max(1e-4, _dir.length());
    mesh.position.copy(p0).addScaledVector(_dir, 0.5);
    mesh.scale.set(1, len, 1);
    mesh.quaternion.setFromUnitVectors(_up, _dir.divideScalar(len));
  }

  function applyAnim(animList, tRel = 0) {
    const st = evalBalloonState(animList, tRel, anchors);
    balloonGroup.position.set(st.pos[0], st.pos[1], st.pos[2]);
    swayPivot.rotation.set(st.pitch, 0, st.roll);
    // Keep mooring stakes planted on the lawn even when balloonGroup lifts
    stakesGroup.position.set(-st.pos[0], -st.pos[1], -st.pos[2]);

    for (const r of suspensionRopes) {
      const bow = 0.055 * st.ropeSlack;
      _mid.addVectors(r.pBot, r.pTop).multiplyScalar(0.5);
      _mid.x += r.sx * bow;
      _mid.z += r.sz * bow;
      placeSegment(r.lower, r.pBot, _mid);
      placeSegment(r.upper, _mid, r.pTop);
    }

    swayPivot.updateMatrixWorld(true);
    for (const tr of tetherRopes) {
      const pBasket = tr.basketLocal.clone().applyMatrix4(swayPivot.matrixWorld);
      pBasket.sub(balloonGroup.position);
      const pGround = tr.groundWorld.clone().sub(balloonGroup.position);
      const dist = pBasket.distanceTo(pGround);
      const visible = dist < 4.5;
      tr.segA.visible = visible;
      tr.segB.visible = visible;
      if (visible) {
        _mid.addVectors(pBasket, pGround).multiplyScalar(0.5);
        _mid.y -= 0.24 * st.ropeSlack;
        placeSegment(tr.segA, pBasket, _mid);
        placeSegment(tr.segB, _mid, pGround);
      }
    }
  }

  function updateFireAndSmoke(frame) {
    const f = typeof frame === 'number' ? frame : 0;
    const flick = 0.86 + 0.14 * Math.sin(f * 0.47) + 0.09 * Math.sin(f * 1.13);
    const flare = fireFlareBoost;
    const sway = Math.sin(f * 0.61) * 0.08;
    const wScale = 1 + 0.35 * flare;
    const hScale = 1 + 0.72 * flare;
    flameOuter.scale.set((0.95 + 0.1 * Math.cos(f * 0.7)) * wScale, flick * hScale, (0.95 + 0.1 * Math.sin(f * 0.5)) * wScale);
    flameOuter.rotation.z = sway;
    flameInner.scale.set(wScale, (0.9 + 0.2 * flick) * hScale, wScale);
    flameInner.rotation.z = -sway * 0.6;
    flameOuterMat.emissiveIntensity = (1.7 + 0.6 * flick) * (1 + 0.9 * flare);
    flameInnerMat.emissiveIntensity = (2.4 + 0.8 * flick) * (1 + 0.9 * flare);
    flameLight.intensity = (3.8 + 1.6 * flick) * (1 + 1.1 * flare);
    smokeFx.update(f);
  }

  applyAnim([], 0);
  balloonGroup.userData.applyAnim = applyAnim;

  return {
    balloonGroup,
    sheep,
    duck,
    rooster,
    fuel: fuelGroup,
    smoke: billowGroup,
    updateFireAndSmoke,
  };
}

function buildGroundAndBalustrade(group, trackGeo, trackMat, trackDisposables) {
  const lawnTex = createLawnTexture(trackDisposables);
  const lawnMat = trackMat(new THREE.MeshStandardMaterial({
    map: lawnTex,
    roughness: 0.88,
    metalness: 0.0,
  }));
  const outerGround = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(640, 640)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x527c34, roughness: 0.92, metalness: 0.0 }))
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.set(0, -0.06, -60);
  outerGround.receiveShadow = true;
  group.add(outerGround);

  const ground = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(260, 260)), lawnMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const gravelTex = createGravelTexture(trackDisposables);
  const gravelMat = trackMat(new THREE.MeshStandardMaterial({
    map: gravelTex,
    roughness: 0.92,
    metalness: 0.0,
  }));
  const stoneMat = gloss({ base: '#ede5d4', roughness: 0.45, clearcoat: 0.35 });
  const urnGoldMat = gloss({ base: '#e2b04a', metal: 1, roughness: 0.25 });

  // Gravel launch apron + promenade path
  const apron = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(3.4, 36)), gravelMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = 0.016;
  apron.receiveShadow = true;
  group.add(apron);

  const path = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, 62)), gravelMat);
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.011, -7);
  path.receiveShadow = true;
  group.add(path);

  // Grass tufts (InstancedMesh, 1400 instances)
  const bladeGeo = trackGeo(new THREE.ConeGeometry(0.035, 0.28, 3));
  bladeGeo.translate(0, 0.14, 0);
  const tuftMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }));
  const grassRand = rng('balloon:grassTufts');
  const tuftCount = 1400;
  const tufts = new THREE.InstancedMesh(bladeGeo, tuftMat, tuftCount);
  tufts.frustumCulled = false;
  tufts.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const grassCols = [0x588536, 0x6b9a42, 0x4c742d, 0x7ca94e];
  let placed = 0;
  let tries = 0;
  while (placed < tuftCount && tries < tuftCount * 5) {
    tries++;
    const gx = (grassRand() * 2 - 1) * 24;
    const gz = -22 + grassRand() * 44;
    if (Math.hypot(gx, gz) < 3.6 || Math.abs(gx) < 2.4) continue;
    dummy.position.set(gx, 0, gz);
    dummy.rotation.set((grassRand() - 0.5) * 0.2, grassRand() * Math.PI * 2, (grassRand() - 0.5) * 0.2);
    dummy.scale.setScalar(0.7 + grassRand() * 0.8);
    dummy.updateMatrix();
    tufts.setMatrixAt(placed, dummy.matrix);
    col.setHex(grassCols[Math.floor(grassRand() * grassCols.length)]);
    tufts.setColorAt(placed, col);
    placed++;
  }
  tufts.count = placed;
  tufts.instanceMatrix.needsUpdate = true;
  if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
  group.add(tufts);
  trackDisposables.push(tufts);

  // Low stone balustrade with piers & glossy urns at z = -13.5 (with central opening) + flanking wings
  const plinthGeo = trackGeo(new RoundedBoxGeometry(1, 0.20, 0.44, 1, 0.02));
  const railGeo = trackGeo(new RoundedBoxGeometry(1, 0.12, 0.40, 1, 0.02));
  const balusterGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.085, 0.62, 10));
  const pierGeo = trackGeo(new RoundedBoxGeometry(0.56, 1.02, 0.56, 2, 0.03));
  const urnBowlGeo = trackGeo(new THREE.SphereGeometry(0.24, 14, 10));
  const urnFootGeo = trackGeo(new THREE.CylinderGeometry(0.10, 0.16, 0.22, 12));
  const urnRimGeo = trackGeo(new THREE.TorusGeometry(0.20, 0.032, 8, 20));

  function addBalustradeSpan(x0, z0, x1, z1, hasEndUrns = true) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz) - Math.PI / 2;
    const span = new THREE.Group();
    span.position.set((x0 + x1) * 0.5, 0, (z0 + z1) * 0.5);
    span.rotation.y = yaw;

    const plinth = addSolid(span, new THREE.Mesh(plinthGeo, stoneMat));
    plinth.scale.set(len, 1, 1);
    plinth.position.y = 0.10;

    const rail = addSolid(span, new THREE.Mesh(railGeo, stoneMat));
    rail.scale.set(len, 1, 1);
    rail.position.y = 0.88;

    const nBal = Math.max(2, Math.floor(len / 0.58));
    for (let i = 1; i < nBal; i++) {
      const bx = -len * 0.5 + (i / nBal) * len;
      const b = addSolid(span, new THREE.Mesh(balusterGeo, stoneMat));
      b.position.set(bx, 0.51, 0);
    }

    const pierPositions = hasEndUrns ? [-len * 0.5, len * 0.5] : [-len * 0.5];
    for (const px of pierPositions) {
      const pier = addSolid(span, new THREE.Mesh(pierGeo, stoneMat));
      pier.position.set(px, 0.51, 0);

      const foot = addSolid(span, new THREE.Mesh(urnFootGeo, stoneMat));
      foot.position.set(px, 1.13, 0);
      const bowl = addSolid(span, new THREE.Mesh(urnBowlGeo, stoneMat));
      bowl.scale.set(1.0, 1.15, 1.0);
      bowl.position.set(px, 1.38, 0);
      const rim = addSolid(span, new THREE.Mesh(urnRimGeo, urnGoldMat));
      rim.rotation.x = Math.PI / 2;
      rim.position.set(px, 1.56, 0);
    }

    group.add(span);
  }

  addBalustradeSpan(-21, -13.5, -15, -13.5, true);
  addBalustradeSpan(-15, -13.5, -3.5, -13.5, true);
  addBalustradeSpan(3.5, -13.5, 15, -13.5, true);
  addBalustradeSpan(15, -13.5, 21, -13.5, true);
  addBalustradeSpan(-15, -13.5, -15, 5.5, true);
  addBalustradeSpan(15, -13.5, 15, 5.5, true);

  // Flanking Versailles garden parterres & clipped hedges (|x| >= 25) for aerial depth
  const hedgeMat = gloss({ base: '#3d6b29', roughness: 0.62, clearcoat: 0.15 });
  const waterMat = gloss({ base: '#2c6f8e', roughness: 0.12, clearcoat: 0.95 });
  const hedgeGeo = trackGeo(new RoundedBoxGeometry(1, 0.85, 1, 2, 0.08));
  for (const sx of [-1, 1]) {
    const cx = sx * 30;
    const poolFrame = addSolid(group, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(10.5, 0.28, 16.5, 2, 0.04)), stoneMat));
    poolFrame.position.set(cx, 0.14, -2);
    const poolWater = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(9.2, 15.2)), waterMat);
    poolWater.rotation.x = -Math.PI / 2;
    poolWater.position.set(cx, 0.29, -2);
    group.add(poolWater);

    for (const hz of [-12, 8]) {
      const h = addSolid(group, new THREE.Mesh(hedgeGeo, hedgeMat));
      h.scale.set(11, 1, 1.1);
      h.position.set(cx, 0.42, hz);
    }
    for (const hx of [cx - 6.8, cx + 6.8]) {
      const h = addSolid(group, new THREE.Mesh(hedgeGeo, hedgeMat));
      h.scale.set(1.1, 1, 21);
      h.position.set(hx, 0.42, -2);
    }
  }
}

function buildPalaceFacade(group, trackGeo) {
  const palace = new THREE.Group();
  palace.position.set(0, 0, -38);

  const whiteGloss = gloss({ base: '#f7f3ea', roughness: 0.28 });
  const goldMat = gloss({ base: '#e2b04a', metal: 1, roughness: 0.25 });
  const roofMat = gloss({ base: '#2c3d59', roughness: 0.34 });
  const glassMat = gloss({ base: '#1e3358', roughness: 0.14, metal: 0.2 });

  // Main long facade & central pavilion
  const mainBody = addSolid(palace, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(52, 8.2, 6.0, 2, 0.05)), whiteGloss));
  mainBody.position.set(0, 4.1, 0);

  const centerPav = addSolid(palace, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(12, 9.6, 7.2, 2, 0.05)), whiteGloss));
  centerPav.position.set(0, 4.8, 0.4);

  const cornice = addSolid(palace, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(52.8, 0.45, 6.6, 1, 0.02)), whiteGloss));
  cornice.position.set(0, 8.25, 0);

  const goldCornice = addSolid(palace, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(53.0, 0.22, 6.7, 1, 0.02)), goldMat));
  goldCornice.position.set(0, 8.55, 0);

  // Mansard roof + gold cresting trim
  const roof = addSolid(palace, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 3.2, 52.2, 4)), roofMat));
  roof.rotation.z = Math.PI / 2;
  roof.rotation.x = Math.PI / 4;
  roof.scale.set(1.0, 1.0, 0.68);
  roof.position.set(0, 9.6, 0);

  const roofTrim = addSolid(palace, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(50.0, 0.26, 0.24, 1, 0.02)), goldMat));
  roofTrim.position.set(0, 10.65, 0);

  // Rear chateau depth & side pavilions so aerial views show full 3D roofs
  const rearBlock = addSolid(palace, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(44, 7.6, 8.0, 2, 0.05)), whiteGloss));
  rearBlock.position.set(0, 3.8, -6.5);
  const rearRoof = addSolid(palace, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 3.8, 44.2, 4)), roofMat));
  rearRoof.rotation.z = Math.PI / 2;
  rearRoof.rotation.x = Math.PI / 4;
  rearRoof.scale.set(1.0, 1.0, 0.9);
  rearRoof.position.set(0, 8.9, -6.5);
  for (const sx of [-1, 1]) {
    const wing = addSolid(palace, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(10, 8.4, 11.0, 2, 0.05)), whiteGloss));
    wing.position.set(sx * 29, 4.2, -1.5);
    const wingRoof = addSolid(palace, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(7.2, 2.8, 4)), roofMat));
    wingRoof.rotation.y = Math.PI / 4;
    wingRoof.position.set(sx * 29, 9.8, -1.5);
  }

  // Central triangular pediment with gold trim
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-5.8, 0);
  pedShape.lineTo(5.8, 0);
  pedShape.lineTo(0, 2.3);
  pedShape.closePath();
  const pedGeo = trackGeo(new THREE.ExtrudeGeometry(pedShape, { depth: 0.5, bevelEnabled: false }));
  const pediment = addSolid(palace, new THREE.Mesh(pedGeo, whiteGloss));
  pediment.position.set(0, 9.5, 3.55);

  const pedTrim = addSolid(palace, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(12.2, 0.22, 0.65, 1, 0.02)), goldMat));
  pedTrim.position.set(0, 9.55, 3.85);

  // Row of 13 windows (upper & lower stories)
  const winGlassGeo = trackGeo(new THREE.BoxGeometry(1.4, 2.4, 0.14));
  const winTrimGeo = trackGeo(new THREE.BoxGeometry(1.68, 0.14, 0.24));
  for (let i = -6; i <= 6; i++) {
    const wx = i * 3.6;
    const wz = Math.abs(i) <= 1 ? 4.02 : 3.02;
    for (const wy of [2.4, 6.0]) {
      const win = new THREE.Mesh(winGlassGeo, glassMat);
      win.position.set(wx, wy, wz);
      const sill = addSolid(palace, new THREE.Mesh(winTrimGeo, goldMat));
      sill.position.set(wx, wy - 1.25, wz + 0.04);
      const lintel = addSolid(palace, new THREE.Mesh(winTrimGeo, goldMat));
      lintel.position.set(wx, wy + 1.25, wz + 0.04);
      palace.add(win);
    }
  }

  group.add(palace);
}

function buildLayeredHillsAndTrees(group, trackGeo, trackMat, trackDisposables) {
  const hillLayers = [
    { z: -50, xSpan: 118, baseH: 10.5, amp: 3.5, hillColor: 0x5c8940, creamMix: 0.00, crowns: 216, cypresses: 16 },
    { z: -68, xSpan: 138, baseH: 17.0, amp: 4.8, hillColor: 0x779b59, creamMix: 0.26, crowns: 200, cypresses: 14 },
    { z: -88, xSpan: 162, baseH: 24.0, amp: 5.5, hillColor: 0x9ab07c, creamMix: 0.50, crowns: 184, cypresses: 10 },
    { z: -110, xSpan: 190, baseH: 31.5, amp: 6.5, hillColor: 0xc5c19c, creamMix: 0.72, crowns: 168, cypresses: 8 },
  ];

  const ridgeY = (x, layer, idx) =>
    layer.baseH + Math.sin(x * 0.045 + idx * 1.3) * layer.amp + Math.cos(x * 0.09 - idx) * (layer.amp * 0.45);

  // Build 4 stepped hill ridges
  for (let li = 0; li < hillLayers.length; li++) {
    const layer = hillLayers[li];
    const geo = trackGeo(new THREE.PlaneGeometry(layer.xSpan, 24, 36, 6));
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i); // -12..+12
      const u = clamp((12 - pz) / 24, 0, 1);
      pos.setY(i, ridgeY(px, layer, li) * ease.inOutSine(u) - 0.5);
    }
    geo.computeVertexNormals();
    const hMat = trackMat(new THREE.MeshStandardMaterial({ color: layer.hillColor, roughness: 0.92 }));
    const mesh = new THREE.Mesh(geo, hMat);
    mesh.position.set(0, 0, layer.z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Round low-poly tree crowns (768 instances >= 600) + cypresses (48 instances)
  const totalCrowns = hillLayers.reduce((s, l) => s + l.crowns, 0);
  const totalCypress = hillLayers.reduce((s, l) => s + l.cypresses, 0);

  const crownGeo = trackGeo(new THREE.IcosahedronGeometry(1.0, 1));
  const crownMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.76 }));
  const crownMesh = new THREE.InstancedMesh(crownGeo, crownMat, totalCrowns);
  crownMesh.frustumCulled = false;
  crownMesh.castShadow = true;
  crownMesh.receiveShadow = true;

  const cypressGeo = trackGeo(new THREE.ConeGeometry(0.95, 6.2, 8));
  cypressGeo.translate(0, 3.1, 0);
  const cypressMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.80 }));
  const cypressMesh = new THREE.InstancedMesh(cypressGeo, cypressMat, totalCypress);
  cypressMesh.frustumCulled = false;

  const rand = rng('balloon:forest');
  const greens = [0x3d6d2b, 0x4e7f35, 0x60923f, 0x709d46, 0x345e25];
  const warmCream = new THREE.Color(0xf0d6ae);
  const tmpCol = new THREE.Color();
  const dummy = new THREE.Object3D();

  let ci = 0;
  let cyi = 0;
  for (let li = 0; li < hillLayers.length; li++) {
    const layer = hillLayers[li];

    for (let k = 0; k < layer.crowns; k++) {
      const tx = (rand() * 2 - 1) * (layer.xSpan * 0.46);
      const tzOff = (rand() * 2 - 1) * 9.5;
      const u = clamp((12 - tzOff) / 24, 0, 1);
      const groundY = ridgeY(tx, layer, li) * ease.inOutSine(u) - 0.5;
      const rad = (1.6 + rand() * 1.45) * (1 + li * 0.18);

      dummy.position.set(tx, groundY + rad * 0.72, layer.z + tzOff);
      dummy.rotation.set(rand() * 0.3, rand() * Math.PI * 2, rand() * 0.3);
      dummy.scale.set(rad * (0.95 + rand() * 0.25), rad * (0.85 + rand() * 0.25), rad * (0.95 + rand() * 0.25));
      dummy.updateMatrix();
      crownMesh.setMatrixAt(ci, dummy.matrix);

      tmpCol.setHex(greens[Math.floor(rand() * greens.length)]).lerp(warmCream, layer.creamMix);
      crownMesh.setColorAt(ci, tmpCol);
      ci++;
    }

    for (let k = 0; k < layer.cypresses; k++) {
      const tx = (rand() * 2 - 1) * (layer.xSpan * 0.44);
      const tzOff = (rand() * 2 - 1) * 8.0;
      const u = clamp((12 - tzOff) / 24, 0, 1);
      const groundY = ridgeY(tx, layer, li) * ease.inOutSine(u) - 0.5;
      const sc = (0.85 + rand() * 0.5) * (1 + li * 0.15);

      dummy.position.set(tx, groundY, layer.z + tzOff);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      cypressMesh.setMatrixAt(cyi, dummy.matrix);

      tmpCol.setHex(0x284b2c).lerp(warmCream, layer.creamMix);
      cypressMesh.setColorAt(cyi, tmpCol);
      cyi++;
    }
  }

  crownMesh.instanceMatrix.needsUpdate = true;
  if (crownMesh.instanceColor) crownMesh.instanceColor.needsUpdate = true;
  cypressMesh.instanceMatrix.needsUpdate = true;
  if (cypressMesh.instanceColor) cypressMesh.instanceColor.needsUpdate = true;

  group.add(crownMesh, cypressMesh);
  trackDisposables.push(crownMesh, cypressMesh);

  // Lateral forest wings (x outside +-52) for 28 mm aerial shots with zero edge gaps
  const wingRand = rng('balloon:forestWings');
  const wingCrownCount = 220;
  const wingCrowns = new THREE.InstancedMesh(crownGeo, crownMat, wingCrownCount);
  wingCrowns.frustumCulled = false;
  let wci = 0;
  for (let li = 0; li < hillLayers.length; li++) {
    const layer = hillLayers[li];
    const ridgeGeo = trackGeo(new THREE.PlaneGeometry(160, 24, 24, 6));
    ridgeGeo.rotateX(-Math.PI / 2);
    const pos = ridgeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      const u = clamp((12 - pz) / 24, 0, 1);
      pos.setY(i, ridgeY(px, layer, li) * ease.inOutSine(u) - 0.5);
    }
    ridgeGeo.computeVertexNormals();
    const hMat = trackMat(new THREE.MeshStandardMaterial({ color: layer.hillColor, roughness: 0.92 }));
    for (const sx of [-1, 1]) {
      const wingHill = new THREE.Mesh(ridgeGeo, hMat);
      wingHill.position.set(sx * (layer.xSpan * 0.5 + 75), 0, layer.z);
      wingHill.receiveShadow = true;
      group.add(wingHill);
    }

    const perLayer = Math.floor(wingCrownCount / hillLayers.length);
    for (let k = 0; k < perLayer && wci < wingCrownCount; k++) {
      const sx = k % 2 === 0 ? -1 : 1;
      const tx = sx * (layer.xSpan * 0.44 + wingRand() * 75);
      const tzOff = (wingRand() * 2 - 1) * 9.5;
      const u = clamp((12 - tzOff) / 24, 0, 1);
      const groundY = ridgeY(tx, layer, li) * ease.inOutSine(u) - 0.5;
      const rad = (2.0 + wingRand() * 1.5) * (1 + li * 0.18);
      dummy.position.set(tx, groundY + rad * 0.72, layer.z + tzOff);
      dummy.rotation.set(wingRand() * 0.3, wingRand() * Math.PI * 2, wingRand() * 0.3);
      dummy.scale.set(rad, rad * 0.9, rad);
      dummy.updateMatrix();
      wingCrowns.setMatrixAt(wci, dummy.matrix);
      tmpCol.setHex(greens[Math.floor(wingRand() * greens.length)]).lerp(warmCream, layer.creamMix);
      wingCrowns.setColorAt(wci, tmpCol);
      wci++;
    }
  }
  wingCrowns.count = wci;
  wingCrowns.instanceMatrix.needsUpdate = true;
  if (wingCrowns.instanceColor) wingCrowns.instanceColor.needsUpdate = true;
  group.add(wingCrowns);
  trackDisposables.push(wingCrowns);
}

function buildRoyalChair(cx, cz, trackGeo, goldMat, blueVelvet) {
  const chair = new THREE.Group();
  chair.position.set(cx, 0.60, cz);

  const legGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.020, 0.30, 8));
  for (const lx of [-0.24, 0.24]) {
    for (const lz of [-0.20, 0.20]) {
      const leg = addSolid(chair, new THREE.Mesh(legGeo, goldMat));
      leg.position.set(lx, 0.15, lz);
    }
  }

  const frame = addSolid(chair, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.56, 0.06, 0.48, 2, 0.015)), goldMat));
  frame.position.set(0, 0.26, 0);

  // Cushion top at y = 0.28 + 0.04 = 0.32 above platform (0.92 world), matching sit hip height 0.33
  const cushion = addSolid(chair, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.50, 0.08, 0.44, 2, 0.025)), blueVelvet));
  cushion.position.set(0, 0.28, 0.01);

  for (const sx of [-0.26, 0.26]) {
    const arm = addSolid(chair, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.06, 0.05, 0.44, 1, 0.01)), goldMat));
    arm.position.set(sx, 0.48, -0.02);
    const armPost = addSolid(chair, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.020, 0.022, 0.20, 8)), goldMat));
    armPost.position.set(sx, 0.38, 0.16);
  }

  const backFrame = addSolid(chair, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.56, 0.86, 0.06, 2, 0.015)), goldMat));
  backFrame.position.set(0, 0.72, -0.25);
  const backPad = addSolid(chair, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.46, 0.74, 0.07, 2, 0.02)), blueVelvet));
  backPad.position.set(0, 0.72, -0.24);
  const crest = addSolid(chair, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 10, 8)), goldMat));
  crest.scale.set(1.2, 0.9, 0.5);
  crest.position.set(0, 1.20, -0.25);

  return chair;
}

function buildRoyalStand(group, trackGeo) {
  const stand = new THREE.Group();
  stand.position.set(-8.0, 0, 7.0);

  const woodMat = gloss({ base: '#6b4223', roughness: 0.42, clearcoat: 0.42 });
  const blueVelvet = gloss({ base: '#1b3f8f', roughness: 0.32, clearcoat: 0.65 });
  const goldMat = gloss({ base: '#e2b04a', metal: 1, roughness: 0.24 });
  const foliageMat = gloss({ base: '#3d6d2b', roughness: 0.58, clearcoat: 0.15 });
  const whiteTrim = gloss({ base: '#f7f3ea', roughness: 0.30 });

  // Raised wooden platform 0.60 m high
  const deck = addSolid(stand, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.8, 0.60, 2.7, 2, 0.03)), woodMat));
  deck.position.set(0, 0.30, 0);

  const goldEdge = addSolid(stand, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.88, 0.08, 2.78, 1, 0.02)), goldMat));
  goldEdge.position.set(0, 0.57, 0);

  const carpetTrim = addSolid(stand, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.48, 0.015, 2.38, 1, 0.005)), goldMat));
  carpetTrim.position.set(0, 0.605, 0);
  const carpet = addSolid(stand, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.36, 0.02, 2.26, 1, 0.005)), blueVelvet));
  carpet.position.set(0, 0.612, 0);

  // Front draped royal-blue bunting & central gold crest
  for (let i = 0; i < 4; i++) {
    const bx = -1.32 + i * 0.88;
    const swag = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 14, 1, false, 0, Math.PI)), blueVelvet));
    swag.rotation.x = Math.PI / 2;
    swag.scale.set(1.05, 1.0, 0.65);
    swag.position.set(bx, 0.52, 1.37);
  }
  const crestRing = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.20, 0.035, 8, 20)), goldMat));
  crestRing.position.set(0, 0.34, 1.39);
  const crestBoss = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 12, 10)), blueVelvet));
  crestBoss.scale.set(1, 1, 0.4);
  crestBoss.position.set(0, 0.34, 1.39);

  // Side access steps (+x side, clear of front MS view)
  for (let s = 0; s < 3; s++) {
    const step = addSolid(stand, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.32, 0.20 * (3 - s), 1.30, 1, 0.02)), woodMat));
    step.position.set(2.04 + s * 0.28, 0.10 * (3 - s), 0);
    const tread = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.30, 0.02, 0.96)), blueVelvet));
    tread.position.set(2.04 + s * 0.28, 0.20 * (3 - s) + 0.01, 0);
  }

  // Four gilded posts
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.062, 2.42, 12));
  const plinthGeo = trackGeo(new RoundedBoxGeometry(0.18, 0.16, 0.18, 1, 0.02));
  const capGeo = trackGeo(new THREE.SphereGeometry(0.085, 10, 8));
  for (const px of [-1.62, 1.62]) {
    for (const pz of [-1.06, 1.06]) {
      const pl = addSolid(stand, new THREE.Mesh(plinthGeo, goldMat));
      pl.position.set(px, 0.68, pz);
      const post = addSolid(stand, new THREE.Mesh(postGeo, goldMat));
      post.position.set(px, 1.82, pz);
      const cap = addSolid(stand, new THREE.Mesh(capGeo, goldMat));
      cap.position.set(px, 3.08, pz);
    }
  }

  // Royal-blue canopy with gold ridge ribs, scalloped valances, and crown finial
  const canopyRoof = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.58, 0.95, 4)), blueVelvet));
  canopyRoof.rotation.y = Math.PI / 4;
  canopyRoof.scale.set(1.08, 1.0, 0.76);
  canopyRoof.position.set(0, 3.44, 0);

  const canopyRim = addSolid(stand, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.68, 0.12, 2.58, 1, 0.02)), goldMat));
  canopyRim.position.set(0, 2.98, 0);

  // Scalloped front valance + gold tassels
  const tasselGeo = trackGeo(new THREE.SphereGeometry(0.055, 8, 8));
  tasselGeo.scale(0.8, 1.5, 0.8);
  for (let i = 0; i < 6; i++) {
    const vx = -1.42 + i * 0.568;
    const val = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 12, 1, false, 0, Math.PI)), blueVelvet));
    val.rotation.x = Math.PI / 2;
    val.scale.set(1.0, 1.0, 0.55);
    val.position.set(vx, 2.93, 1.28);
    const tas = addSolid(stand, new THREE.Mesh(tasselGeo, goldMat));
    tas.position.set(vx + 0.28, 2.81, 1.29);
  }

  const apexBase = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.10, 0.18, 0.20, 12)), goldMat));
  apexBase.position.set(0, 3.96, 0);
  const apexOrb = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 12, 10)), goldMat));
  apexOrb.position.set(0, 4.12, 0);

  // Rear royal tapestry backdrop with gold crest
  const drape = addSolid(stand, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.04, 2.26, 0.08, 2, 0.02)), blueVelvet));
  drape.position.set(0, 1.78, -1.04);
  const drapeBorder = addSolid(stand, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.12, 2.34, 0.05, 1, 0.01)), goldMat));
  drapeBorder.position.set(0, 1.78, -1.05);
  const sunDisc = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 16)), goldMat));
  sunDisc.rotation.x = Math.PI / 2;
  sunDisc.position.set(0, 2.24, -0.99);

  // Two gilded thrones side by side facing +z
  stand.add(buildRoyalChair(-0.62, -0.15, trackGeo, goldMat, blueVelvet));
  stand.add(buildRoyalChair(0.62, -0.15, trackGeo, goldMat, blueVelvet));

  // Side tables, goblets, scroll, royal standards, topiary urns & rope stanchions
  for (const sx of [-1.28, 1.28]) {
    const tblTop = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.20, 0.04, 14)), goldMat));
    tblTop.position.set(sx, 1.14, -0.12);
    const tblLeg = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.06, 0.54, 10)), goldMat));
    tblLeg.position.set(sx, 0.87, -0.12);
  }
  const goblet = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.025, 0.14, 10)), goldMat));
  goblet.position.set(-1.28, 1.23, -0.12);
  const scroll = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 10)), whiteTrim));
  scroll.rotation.z = Math.PI / 2;
  scroll.rotation.y = 0.4;
  scroll.position.set(1.28, 1.19, -0.12);

  for (const sx of [-1, 1]) {
    const pole = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.03, 2.95, 8)), goldMat));
    pole.position.set(sx * 2.15, 1.47, 1.05);
    const banner = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.92, 0.03)), blueVelvet));
    banner.position.set(sx * 2.15, 2.40, 1.05);
    const bTrim = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.08, 0.04)), goldMat));
    bTrim.position.set(sx * 2.15, 2.84, 1.05);

    const urn = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.15, 0.45, 12)), whiteTrim));
    urn.position.set(sx * 2.38, 0.225, 0.15);
    const shrub = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 12, 10)), foliageMat));
    shrub.position.set(sx * 2.38, 0.68, 0.15);
  }

  for (const sx of [-1.72, -1.08, 1.08, 1.72]) {
    const stPost = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.72, 8)), goldMat));
    stPost.position.set(sx, 0.36, 1.78);
    const stKnob = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 8, 8)), goldMat));
    stKnob.position.set(sx, 0.74, 1.78);
  }

  group.add(stand);
}

function createMeadowTexture(trackDisposables) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng('balloon:meadow');

  ctx.fillStyle = '#5a8a3b';
  ctx.fillRect(0, 0, size, size);

  const patches = ['#6c9d46', '#4d7a31', '#78a84e', '#466f2b'];
  for (let i = 0; i < 180; i++) {
    ctx.globalAlpha = 0.2 + rand() * 0.25;
    ctx.fillStyle = patches[Math.floor(rand() * patches.length)];
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 18 + rand() * 44, 14 + rand() * 34, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 1200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const a = rand() * Math.PI * 2;
    const l = 5 + rand() * 10;
    ctx.globalAlpha = 0.22 + rand() * 0.22;
    ctx.strokeStyle = rand() > 0.5 ? '#84b558' : '#3d6324';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function createCrumpledEnvelopeGeometry(trackGeo) {
  const subSegs = 6;
  const ySegs = 40;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let g = 0; g < GORE_COUNT; g++) {
    const theta0 = (g / GORE_COUNT) * Math.PI * 2;
    const theta1 = ((g + 1) / GORE_COUNT) * Math.PI * 2;
    const baseVertex = positions.length / 3;

    for (let iy = 0; iy <= ySegs; iy++) {
      const t = iy / ySegs;
      const axisPos = (t - 0.5) * 6.8;
      const rBase = sampleEnvelopeRadius(t) * 0.72;
      const puffAmp = rBase * 0.03 * (1 - Math.pow(t, 3));

      for (let is = 0; is <= subSegs; is++) {
        const phi = is / subSegs;
        const theta = lerp(theta0, theta1, phi);
        const fold = 1.0 + 0.14 * Math.sin(t * 16.0 + theta * 3.0) + 0.08 * Math.cos(t * 25.0 - theta * 2.0);
        const r = (rBase + Math.sin(phi * Math.PI) * puffAmp) * fold;
        const lx = axisPos;
        const ly = Math.sin(theta) * r * 0.42;
        const lz = Math.cos(theta) * r * 0.92;
        const flatY = Math.max(0.06, ly + r * 0.42 * 0.55);
        positions.push(lx, flatY, lz);
        uvs.push((g + phi) / GORE_COUNT, t);
      }
    }

    const rowStride = subSegs + 1;
    for (let iy = 0; iy < ySegs; iy++) {
      for (let is = 0; is < subSegs; is++) {
        const a = baseVertex + iy * rowStride + is;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
  }

  const geo = trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildLandedBalloon(meadowGroup, trackGeo, trackMat, trackDisposables) {
  const landed = new THREE.Group();
  landed.position.set(0, 0.015, -3.2);

  const blueLacquer = gloss({ base: '#1b3f8f' });
  const goldMat = gloss({ base: '#e2b04a', metal: 1, roughness: 0.25 });
  const brassMat = gloss({ base: '#d9a441', metal: 1, roughness: 0.22 });
  const ropeMat = gloss({ base: '#c9a66b', roughness: 0.55, clearcoat: 0.2 });
  const wickerTex = createWickerTexture(trackDisposables);
  const wickerMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: wickerTex,
    roughness: 0.52,
    clearcoat: 0.45,
    clearcoatRoughness: 0.16,
    side: THREE.DoubleSide,
  }));

  // Upright wicker basket beside the deflated envelope
  const basket = new THREE.Group();
  basket.position.set(-1.75, 0, 0.15);
  basket.rotation.z = 0.05;
  const bFloor = addSolid(basket, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.12, 1.08, 0.10, 28)), wickerMat));
  bFloor.position.y = 0.15;
  const bWall = addSolid(basket, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.14, 1.08, 0.85, 32, 1, true)), wickerMat));
  bWall.position.y = 0.58;
  const bRim = addSolid(basket, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.13, 0.05, 8, 36)), wickerMat));
  bRim.rotation.x = Math.PI / 2;
  bRim.position.y = 1.00;
  const bRail = addSolid(basket, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.10, 0.03, 8, 36)), brassMat));
  bRail.rotation.x = Math.PI / 2;
  bRail.position.y = 1.16;
  const stGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.022, 0.20, 8));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = addSolid(basket, new THREE.Mesh(stGeo, brassMat));
    st.position.set(Math.sin(a) * 1.10, 1.08, Math.cos(a) * 1.10);
  }
  landed.add(basket);

  // Crumpled half-deflated glossy blue-and-gold envelope on the grass
  const envGroup = new THREE.Group();
  envGroup.position.set(1.55, 0, -0.35);
  envGroup.rotation.y = -0.22;
  const crumpGeo = createCrumpledEnvelopeGeometry(trackGeo);
  addSolid(envGroup, new THREE.Mesh(crumpGeo, blueLacquer));

  // Gold equator belt, throat ring & finial hugging the crumpled envelope
  const belt = addSolid(envGroup, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.16, 0.10, 10, 36)), goldMat));
  belt.rotation.y = Math.PI / 2;
  belt.scale.set(0.98, 0.42, 1.0);
  belt.position.set(-0.14, 0.62, 0);

  const ring1 = addSolid(envGroup, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.16, 0.06, 8, 28)), goldMat));
  ring1.rotation.y = Math.PI / 2;
  ring1.scale.set(0.96, 0.42, 1.0);
  ring1.position.set(-2.28, 0.34, 0);

  const finial = addSolid(envGroup, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 12, 10)), goldMat));
  finial.position.set(3.45, 0.14, 0);

  // Medallions on the deflated side
  const medGeo = trackGeo(new THREE.SphereGeometry(0.19, 10, 8));
  medGeo.scale(1, 1, 0.35);
  for (const mt of [0.33, 0.50, 0.68]) {
    const r = sampleEnvelopeRadius(mt) * 0.72;
    const med = addSolid(envGroup, new THREE.Mesh(medGeo, goldMat));
    med.position.set((mt - 0.5) * 6.8, r * 0.42 * 0.75, r * 0.92);
  }
  landed.add(envGroup);

  // Slack ropes connecting basket to deflated throat
  for (let i = 0; i < 4; i++) {
    const rz = -0.55 + i * 0.36;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.75, 1.10, 0.15 + rz * 0.6),
      new THREE.Vector3(-0.35, 0.32, rz),
      new THREE.Vector3(0.05, 0.40, -0.30 + rz * 0.5),
    ]);
    addSolid(landed, new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 12, 0.022, 6, false)), ropeMat));
  }

  meadowGroup.add(landed);
}

function buildMeadowZone(group, trackGeo, trackMat, trackDisposables) {
  const meadowGroup = new THREE.Group();
  meadowGroup.position.set(120, 0, 0);

  const meadowTex = createMeadowTexture(trackDisposables);
  const meadowMat = trackMat(new THREE.MeshStandardMaterial({
    map: meadowTex,
    roughness: 0.90,
    metalness: 0.0,
  }));
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(110, 110)), meadowMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.015;
  floor.receiveShadow = true;
  meadowGroup.add(floor);

  const woodMat = gloss({ base: '#754e2c', roughness: 0.65, clearcoat: 0.12 });
  const rockMat = gloss({ base: '#7c7b74', roughness: 0.75, clearcoat: 0.08 });
  const hayMat = gloss({ base: '#d9b44a', roughness: 0.68, clearcoat: 0.1 });

  // Wooden post-and-rail fence along back edge z = -7.5
  const postGeo = trackGeo(new RoundedBoxGeometry(0.14, 1.05, 0.14, 1, 0.02));
  const railGeo = trackGeo(new RoundedBoxGeometry(2.68, 0.09, 0.07, 1, 0.015));
  for (let i = 0; i <= 12; i++) {
    const fx = -15.6 + i * 2.6;
    const post = addSolid(meadowGroup, new THREE.Mesh(postGeo, woodMat));
    post.position.set(fx, 0.52, -7.5);
    if (i < 12) {
      for (const ry of [0.42, 0.82]) {
        const rail = addSolid(meadowGroup, new THREE.Mesh(railGeo, woodMat));
        rail.position.set(fx + 1.3, ry, -7.5);
      }
    }
  }

  // Mossy rocks, stacked logs & hay bale near fence for rich MS dressing
  const rockGeo = trackGeo(new THREE.IcosahedronGeometry(0.45, 1));
  for (const [rx, rz, sx, sy, sz] of [
    [-3.1, -6.1, 1.1, 0.7, 0.9],
    [-2.5, -6.5, 0.7, 0.5, 0.7],
    [2.8, -5.9, 1.2, 0.75, 0.95],
    [3.6, -6.3, 0.65, 0.55, 0.65],
    [0.4, -6.8, 0.9, 0.6, 0.8],
  ]) {
    const rock = addSolid(meadowGroup, new THREE.Mesh(rockGeo, rockMat));
    rock.position.set(rx, 0.015 + sy * 0.25, rz);
    rock.scale.set(sx, sy, sz);
  }
  const hayBale = addSolid(meadowGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.90, 14)), hayMat));
  hayBale.rotation.z = Math.PI / 2;
  hayBale.position.set(-4.3, 0.52, -6.3);
  const logGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 1.1, 8));
  logGeo.rotateZ(Math.PI / 2);
  for (const [lx, ly, lz] of [[4.2, 0.12, -6.4], [4.2, 0.12, -6.15], [4.2, 0.30, -6.28]]) {
    const log = addSolid(meadowGroup, new THREE.Mesh(logGeo, woodMat));
    log.position.set(lx, ly, lz);
  }

  // Dense round-crown forest edge, bushes & conifers behind and flanking the clearing
  const rand = rng('balloon:meadowForest');
  const treeCount = 72;
  const bushCount = 44;
  const pineCount = 24;

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 2.4, 8));
  trunkGeo.translate(0, 1.2, 0);
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.88 }));
  const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const crownGeo = trackGeo(new THREE.IcosahedronGeometry(1.0, 1));
  const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }));
  const crownMesh = new THREE.InstancedMesh(crownGeo, foliageMat, treeCount * 2);
  const bushMesh = new THREE.InstancedMesh(crownGeo, foliageMat, bushCount);
  const pineGeo = trackGeo(new THREE.ConeGeometry(1.0, 5.8, 8));
  pineGeo.translate(0, 2.9, 0);
  const pineMesh = new THREE.InstancedMesh(pineGeo, foliageMat, pineCount);

  const greens = [0x3d6d2b, 0x4e7f35, 0x60923f, 0x709d46];
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();

  for (let i = 0; i < treeCount; i++) {
    let tx;
    let tz;
    if (i < 48) {
      tx = (rand() * 2 - 1) * 32;
      tz = -9.2 - rand() * 17.0;
    } else {
      const side = i % 2 === 0 ? -1 : 1;
      tx = side * (13.5 + rand() * 18.0);
      tz = -10.0 + rand() * 24.0;
    }
    const sc = 0.85 + rand() * 0.75;
    dummy.position.set(tx, 0.015, tz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);

    for (let p = 0; p < 2; p++) {
      const r = (1.55 + rand() * 0.75) * sc;
      dummy.position.set(tx + (p === 1 ? (rand() - 0.5) * 1.1 : 0), 2.3 * sc + p * 0.8 * sc, tz + (p === 1 ? (rand() - 0.5) * 0.8 : 0));
      dummy.rotation.set(rand() * 0.3, rand() * Math.PI * 2, rand() * 0.3);
      dummy.scale.set(r, r * 0.88, r);
      dummy.updateMatrix();
      crownMesh.setMatrixAt(i * 2 + p, dummy.matrix);
      tmpCol.setHex(greens[Math.floor(rand() * greens.length)]);
      crownMesh.setColorAt(i * 2 + p, tmpCol);
    }
  }

  for (let i = 0; i < bushCount; i++) {
    const bx = (rand() * 2 - 1) * 18.0;
    const bz = -7.6 - rand() * 2.2;
    const r = 0.55 + rand() * 0.55;
    dummy.position.set(bx, r * 0.52, bz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(r * 1.2, r * 0.82, r);
    dummy.updateMatrix();
    bushMesh.setMatrixAt(i, dummy.matrix);
    tmpCol.setHex(greens[Math.floor(rand() * greens.length)]);
    bushMesh.setColorAt(i, tmpCol);
  }

  for (let i = 0; i < pineCount; i++) {
    const px = (rand() * 2 - 1) * 34.0;
    const pz = -14.0 - rand() * 14.0;
    const sc = 0.9 + rand() * 0.7;
    dummy.position.set(px, 0.015, pz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc * 1.1, sc, sc * 1.1);
    dummy.updateMatrix();
    pineMesh.setMatrixAt(i, dummy.matrix);
    tmpCol.setHex(0x284b2c);
    pineMesh.setColorAt(i, tmpCol);
  }

  for (const im of [trunkMesh, crownMesh, bushMesh, pineMesh]) {
    im.frustumCulled = false;
    im.castShadow = true;
    im.receiveShadow = true;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    meadowGroup.add(im);
    trackDisposables.push(im);
  }

  // Wildflower clusters & grass tufts in the meadow clearing
  const flowerCount = 220;
  const stemGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.014, 0.22, 5));
  stemGeo.translate(0, 0.11, 0);
  const stemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b7a2e, roughness: 0.85 }));
  const stemMesh = new THREE.InstancedMesh(stemGeo, stemMat, flowerCount);
  const blossomGeo = trackGeo(new THREE.SphereGeometry(0.055, 7, 6));
  blossomGeo.scale(1.1, 0.55, 1.1);
  const blossomMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }));
  const blossomMesh = new THREE.InstancedMesh(blossomGeo, blossomMat, flowerCount);
  const flowerCols = [0xf5cc38, 0xfbf8ee, 0x628ee6, 0xe87a96];

  for (let i = 0; i < flowerCount; i++) {
    const fx = (rand() * 2 - 1) * 10.5;
    const fz = -7.0 + rand() * 12.5;
    const sc = 0.8 + rand() * 0.7;
    dummy.position.set(fx, 0.015, fz);
    dummy.rotation.set((rand() - 0.5) * 0.2, rand() * Math.PI * 2, (rand() - 0.5) * 0.2);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    stemMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(fx, 0.015 + 0.22 * sc, fz);
    dummy.updateMatrix();
    blossomMesh.setMatrixAt(i, dummy.matrix);
    tmpCol.setHex(flowerCols[Math.floor(rand() * flowerCols.length)]);
    blossomMesh.setColorAt(i, tmpCol);
  }
  for (const im of [stemMesh, blossomMesh]) {
    im.frustumCulled = false;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    meadowGroup.add(im);
    trackDisposables.push(im);
  }

  buildLandedBalloon(meadowGroup, trackGeo, trackMat, trackDisposables);
  group.add(meadowGroup);
}

function buildGroundAnimalProp(species, basePos, trackGeo) {
  const root = new THREE.Group();
  root.position.set(basePos[0], basePos[1], basePos[2]);
  const rig = new THREE.Group();
  root.add(rig);

  const eyeDark = gloss({ base: '#141112', roughness: 0.15 });
  const eyeWhite = gloss({ base: '#faf8f2', roughness: 0.20 });

  let headPivot = null;
  let tailPivot = null;
  let wingL = null;
  let wingR = null;
  let slingGroup = null;

  if (species === 'gsheep') {
    const woolMat = gloss({ base: '#f6f1e6', roughness: 0.34 });
    const faceMat = gloss({ base: '#2c2422', roughness: 0.30 });

    const legGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.026, 0.26, 8));
    for (const [lx, lz] of [[-0.11, -0.14], [0.11, -0.14], [-0.11, 0.14], [0.11, 0.14]]) {
      const leg = addSolid(rig, new THREE.Mesh(legGeo, faceMat));
      leg.position.set(lx, 0.13, lz);
    }
    for (const [ox, oy, oz, r] of [
      [0, 0.37, 0.0, 0.22],
      [-0.14, 0.38, 0.04, 0.16],
      [0.14, 0.38, 0.04, 0.16],
      [0, 0.41, -0.14, 0.17],
      [0, 0.48, 0.04, 0.16],
    ]) {
      const puff = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 12, 10)), woolMat));
      puff.position.set(ox, oy, oz);
    }

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.40, -0.28);
    const tail = addSolid(tailPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 8, 8)), woolMat));
    tail.scale.set(0.8, 1.3, 0.8);
    tail.position.set(0, -0.04, -0.03);
    rig.add(tailPivot);

    headPivot = new THREE.Group();
    headPivot.position.set(0, 0.54, 0.20);
    const snout = addSolid(headPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 14, 12)), faceMat));
    snout.scale.set(0.95, 0.90, 1.18);
    snout.position.set(0, 0.04, 0.06);
    const cap = addSolid(headPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 12, 10)), woolMat));
    cap.scale.set(1.05, 0.72, 1.0);
    cap.position.set(0, 0.14, 0.04);
    for (const sx of [-1, 1]) {
      const ear = addSolid(headPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 10, 8)), faceMat));
      ear.scale.set(1.55, 0.52, 0.62);
      ear.position.set(sx * 0.15, 0.07, 0.04);
      ear.rotation.z = -sx * 0.25;
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.026, 8, 8)), eyeWhite);
      eye.position.set(sx * 0.058, 0.08, 0.17);
      const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.015, 8, 8)), eyeDark);
      pupil.position.set(sx * 0.060, 0.08, 0.19);
      headPivot.add(eye, pupil);
    }
    rig.add(headPivot);
  } else if (species === 'gduck') {
    const bodyMat = gloss({ base: '#fbf7ec', roughness: 0.24 });
    const billMat = gloss({ base: '#f08924', roughness: 0.24 });

    for (const sx of [-0.08, 0.08]) {
      const leg = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.020, 0.018, 0.18, 8)), billMat));
      leg.position.set(sx, 0.09, 0.0);
      const foot = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 6)), billMat));
      foot.scale.set(1.1, 0.30, 1.45);
      foot.position.set(sx, 0.015, 0.04);
    }

    const body = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.185, 14, 12)), bodyMat));
    body.scale.set(0.95, 0.92, 1.22);
    body.position.set(0, 0.28, 0);

    for (const sx of [-1, 1]) {
      const wp = new THREE.Group();
      wp.position.set(sx * 0.16, 0.31, 0);
      const w = addSolid(wp, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 10, 8)), bodyMat));
      w.scale.set(0.42, 0.78, 1.15);
      w.position.set(sx * 0.02, -0.04, -0.01);
      rig.add(wp);
      if (sx < 0) wingL = wp;
      else wingR = wp;
    }

    const neck = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.085, 0.20, 12)), bodyMat));
    neck.position.set(0, 0.45, 0.06);

    headPivot = new THREE.Group();
    headPivot.position.set(0, 0.56, 0.08);
    const head = addSolid(headPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 14, 12)), bodyMat));
    const bill = addSolid(headPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.078, 12, 10)), billMat));
    bill.scale.set(0.95, 0.45, 1.38);
    bill.position.set(0, -0.02, 0.125);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 8, 8)), eyeDark);
      eye.position.set(sx * 0.065, 0.03, 0.088);
      headPivot.add(eye);
    }
    rig.add(headPivot);
  } else {
    const bodyMat = gloss({ base: '#d96e26', roughness: 0.28 });
    const combMat = gloss({ base: '#d62424', roughness: 0.26 });
    const tailMat = gloss({ base: '#1e5c4a', roughness: 0.28 });
    const beakMat = gloss({ base: '#f0b22e', roughness: 0.24 });
    const slingMat = gloss({ base: '#f5f2eb', roughness: 0.52, clearcoat: 0.1 });

    for (const sx of [-0.08, 0.08]) {
      const leg = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.016, 0.24, 8)), beakMat));
      leg.position.set(sx, 0.12, 0);
      const foot = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 8, 6)), beakMat));
      foot.scale.set(1.0, 0.30, 1.5);
      foot.position.set(sx, 0.015, 0.03);
    }

    const body = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 14, 12)), bodyMat));
    body.scale.set(0.92, 0.98, 1.18);
    body.position.set(0, 0.38, 0);

    for (const sx of [-1, 1]) {
      const wp = new THREE.Group();
      wp.position.set(sx * 0.15, 0.44, 0);
      const w = addSolid(wp, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 10, 8)), bodyMat));
      w.scale.set(0.42, 0.92, 1.15);
      w.position.set(sx * 0.02, -0.06, -0.01);
      rig.add(wp);
      if (sx < 0) wingL = wp;
      else wingR = wp;
    }

    // White wing sling (visible during hurt anim)
    slingGroup = new THREE.Group();
    const cradle = addSolid(slingGroup, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 12, 10)), slingMat));
    cradle.scale.set(0.65, 0.88, 1.18);
    cradle.position.set(-0.175, 0.36, 0.01);
    const strap = addSolid(slingGroup, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.175, 0.022, 8, 22)), slingMat));
    strap.rotation.set(0.25, 0.72, 0.65);
    strap.position.set(-0.04, 0.46, 0.04);
    slingGroup.visible = false;
    rig.add(slingGroup);

    for (const [ang, mat] of [[-0.22, tailMat], [0.0, combMat], [0.22, tailMat]]) {
      const plume = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 10, 8)), mat));
      plume.scale.set(0.42, 1.65, 0.75);
      plume.position.set(Math.sin(ang) * 0.09, 0.55, -0.18);
      plume.rotation.x = -0.35;
      plume.rotation.z = -ang * 1.4;
    }

    const neck = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.098, 0.22, 12)), bodyMat));
    neck.position.set(0, 0.56, 0.05);

    headPivot = new THREE.Group();
    headPivot.position.set(0, 0.70, 0.07);
    const head = addSolid(headPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 14, 12)), bodyMat));
    for (const [cz, cr] of [[-0.06, 0.044], [-0.01, 0.052], [0.04, 0.040]]) {
      const lobe = addSolid(headPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(cr, 10, 8)), combMat));
      lobe.scale.set(0.55, 1.15, 0.9);
      lobe.position.set(0, 0.115, cz);
    }
    const beak = addSolid(headPivot, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.038, 0.11, 8)), beakMat));
    beak.rotation.x = Math.PI * 0.52;
    beak.position.set(0, -0.01, 0.13);
    const wattle = addSolid(headPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.034, 8, 8)), combMat));
    wattle.scale.set(0.7, 1.25, 0.8);
    wattle.position.set(0, -0.07, 0.09);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 8, 8)), eyeDark);
      eye.position.set(sx * 0.062, 0.02, 0.085);
      headPivot.add(eye);
    }
    rig.add(headPivot);
  }

  function applyAnim(animList, tRel = 0) {
    const raw = Array.isArray(animList) ? animList.filter((a) => a && a.do) : [];
    if (raw.some((a) => a.do === 'hidden')) {
      root.visible = false;
      return;
    }
    root.visible = true;

    const sorted = raw
      .map((a, idx) => ({ a, idx, t: a.t ?? 0 }))
      .sort((x, y) => (x.t !== y.t ? x.t - y.t : x.idx - y.idx))
      .map((x) => x.a);

    let active = null;
    for (const a of sorted) {
      if ((a.t ?? 0) <= tRel) active = a;
    }

    rig.position.set(0, 0, 0);
    rig.rotation.set(0, 0, 0);
    if (wingL) wingL.rotation.set(0, 0, 0);
    if (wingR) wingR.rotation.set(0, 0, 0);
    if (tailPivot) tailPivot.rotation.set(0, 0, 0);
    if (slingGroup) slingGroup.visible = false;

    if (species === 'gsheep' && headPivot) {
      headPivot.position.set(0, 0.54, 0.20);
      headPivot.rotation.set(0, 0, 0);
      if (active && active.do === 'graze') {
        const dt = tRel - (active.t ?? 0);
        const down = ease.inOutSine(clamp(dt / 0.25, 0, 1));
        headPivot.position.set(0, 0.54 - 0.25 * down, 0.20 + 0.04 * down);
        headPivot.rotation.x = 0.78 * down + Math.sin(dt * 12.0) * 0.09 * down;
        if (tailPivot) {
          const cyc = (dt * 0.9) % 1;
          tailPivot.rotation.z = cyc < 0.28 ? Math.sin((cyc / 0.28) * Math.PI * 3) * 0.55 : 0;
        }
      }
    } else if (species === 'gduck' && headPivot) {
      headPivot.rotation.set(0, 0, 0);
      if (active && active.do === 'happy') {
        const dt = tRel - (active.t ?? 0);
        if (dt < 0.55) {
          const hop = Math.sin((dt / 0.55) * Math.PI) * 0.24;
          const flap = 0.35 + 0.65 * Math.abs(Math.sin(dt * 18.0));
          rig.position.y = hop;
          if (wingL) wingL.rotation.z = flap;
          if (wingR) wingR.rotation.z = -flap;
          headPivot.rotation.x = -0.15 * Math.sin((dt / 0.55) * Math.PI);
        } else {
          const idt = dt - 0.55;
          rig.position.y = Math.abs(Math.sin(idt * 4.6)) * 0.045;
          const flap = 0.10 + 0.22 * Math.abs(Math.sin(idt * 6.5));
          if (wingL) wingL.rotation.z = flap;
          if (wingR) wingR.rotation.z = -flap;
          headPivot.rotation.x = Math.sin(idt * 6.5) * 0.12;
        }
      }
    } else if (species === 'grooster' && headPivot) {
      headPivot.rotation.set(0, 0, 0);
      if (active && active.do === 'hurt') {
        const dt = tRel - (active.t ?? 0);
        if (slingGroup) slingGroup.visible = true;
        if (wingL) wingL.rotation.z = 0.08;
        if (wingR) wingR.rotation.z = -0.25 - 0.36 * (0.5 + 0.5 * Math.sin(dt * 4.8));
        rig.rotation.z = Math.sin(dt * 2.5) * 0.08;
        rig.rotation.x = 0.05 + Math.cos(dt * 3.6) * 0.04;
        headPivot.rotation.z = Math.sin(dt * 2.5 + 0.6) * 0.12;
      }
    }
  }

  applyAnim([], 0);
  root.userData.applyAnim = applyAnim;
  return root;
}

export function buildBalloon(opts = {}) {
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  const anchors = {
    'balloon.basket': [0, 0.30, 0],
    'balloon.top': [0, 11.85, 0],
    'basket.sheep': [-0.58, 0.30, 0.78],
    'basket.duck': [0.0, 0.30, 0.88],
    'basket.rooster': [0.58, 0.30, 0.78],
    'field.ground': [0, 0, 4],
    'field.wide': [0, 1.6, 16],
    'field.crowd': [0, 0, 8],
    'field.brazier': [0, 1.80, -0.18],
    'royal.centre': [-8.0, 0.60, 7.0],
    'royal.king': [-8.62, 0.60, 6.85],
    'royal.queen': [-7.38, 0.60, 6.85],
    'meadow.centre': [120, 0.015, 0],
    'meadow.balloon': [120, 0.015, -3.2],
    'meadow.sheep': [119.0, 0.015, -0.5],
    'meadow.duck': [120.0, 0.015, -0.4],
    'meadow.rooster': [121.0, 0.015, -0.5],
  };

  const skyUniforms = buildSkyDome(group, trackGeo, trackMat);
  buildGroundAndBalustrade(group, trackGeo, trackMat, disposables);
  buildPalaceFacade(group, trackGeo);
  buildLayeredHillsAndTrees(group, trackGeo, trackMat, disposables);
  buildRoyalStand(group, trackGeo);
  buildMeadowZone(group, trackGeo, trackMat, disposables);

  const {
    balloonGroup,
    sheep,
    duck,
    rooster,
    fuel,
    smoke,
    updateFireAndSmoke,
  } = buildBalloonProp(anchors, trackGeo, trackMat, disposables);
  group.add(balloonGroup);

  const gsheep = buildGroundAnimalProp('gsheep', anchors['meadow.sheep'], trackGeo);
  const gduck = buildGroundAnimalProp('gduck', anchors['meadow.duck'], trackGeo);
  const grooster = buildGroundAnimalProp('grooster', anchors['meadow.rooster'], trackGeo);
  group.add(gsheep, gduck, grooster);

  const crowd = opts.crowd ? createCrowd(opts.crowd, { anchors }) : null;
  if (crowd) {
    group.add(crowd.group);
    disposables.push(crowd);
  }

  const props = {
    balloon: balloonGroup,
    sheep,
    duck,
    rooster,
    fuel,
    smoke,
    gsheep,
    gduck,
    grooster,
  };
  if (crowd) props.crowd = crowd.group;

  let lastGlobalFrame = 0;
  let shotOffsetFrames = 0;

  function applyProps(propSpecs, tRel = 0, fps = 30) {
    const fRate = fps || 30;
    shotOffsetFrames = Math.round((lastGlobalFrame / fRate - tRel) * fRate);

    const animated = new Set();
    for (const ps of propSpecs || []) {
      if (ps.id === 'crowd' && crowd) {
        crowd.applyAnim(ps.anim, tRel);
        animated.add('crowd');
      } else {
        const target = props[ps.id];
        if (target?.userData?.applyAnim) {
          target.userData.applyAnim(ps.anim, tRel, fRate);
          animated.add(ps.id);
        }
      }
    }

    if (!animated.has('balloon')) balloonGroup.userData.applyAnim([], tRel);
    if (!animated.has('sheep')) sheep.userData.applyAnim([], tRel);
    if (!animated.has('duck')) duck.userData.applyAnim([], tRel);
    if (!animated.has('rooster')) rooster.userData.applyAnim([], tRel);
    if (!animated.has('fuel')) fuel.userData.applyAnim([], tRel);
    if (!animated.has('smoke')) smoke.userData.applyAnim([], tRel);
    if (!animated.has('gsheep')) gsheep.userData.applyAnim([], tRel);
    if (!animated.has('gduck')) gduck.userData.applyAnim([], tRel);
    if (!animated.has('grooster')) grooster.userData.applyAnim([], tRel);
    if (crowd && !animated.has('crowd')) crowd.applyAnim([], tRel);
  }

  function update(tSec, frame) {
    const f = typeof frame === 'number' ? frame : Math.round(tSec * 30);
    lastGlobalFrame = f;
    skyUniforms.uTime.value = f / 30;
    updateFireAndSmoke(f);
    if (crowd) crowd.update(Math.max(0, f - shotOffsetFrames));
  }

  applyProps([], 0, 30);
  update(0, 0);

  return {
    group,
    anchors,
    props,
    applyProps,
    update,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
