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
  const skyGeo = trackGeo(new THREE.SphereGeometry(240, 32, 20));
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
  }

  function applyAnim(animList, tRel = 0) {
    const list = Array.isArray(animList) ? animList.filter((a) => a && a.do === 'peek') : [];
    list.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));

    let peekAmount = 0;
    let bobPhase = 0;
    for (const a of list) {
      const t0 = a.t ?? 0;
      if (tRel < t0) continue;
      const dur = Math.max(0.05, a.dur ?? 0.38);
      const u = clamp((tRel - t0) / dur, 0, 1);
      peekAmount = ease.outBack(u);
      bobPhase = Math.max(0, tRel - t0);
    }

    rig.position.set(0, peekAmount * 0.38, peekAmount * 0.07);
    rig.rotation.x = peekAmount > 0.2 ? Math.sin(bobPhase * 4.4) * 0.05 * peekAmount : 0;
    rig.rotation.z = peekAmount > 0.2 ? Math.cos(bobPhase * 3.1) * 0.04 * peekAmount : 0;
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
    const sway = Math.sin(f * 0.61) * 0.08;
    flameOuter.scale.set(0.95 + 0.1 * Math.cos(f * 0.7), flick, 0.95 + 0.1 * Math.sin(f * 0.5));
    flameOuter.rotation.z = sway;
    flameInner.scale.set(1, 0.9 + 0.2 * flick, 1);
    flameInner.rotation.z = -sway * 0.6;
    flameOuterMat.emissiveIntensity = 1.7 + 0.6 * flick;
    flameInnerMat.emissiveIntensity = 2.4 + 0.8 * flick;
    flameLight.intensity = 3.8 + 1.6 * flick;
    smokeFx.update(f);
  }

  applyAnim([], 0);
  balloonGroup.userData.applyAnim = applyAnim;

  return {
    balloonGroup,
    sheep,
    duck,
    rooster,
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
  };

  const skyUniforms = buildSkyDome(group, trackGeo, trackMat);
  buildGroundAndBalustrade(group, trackGeo, trackMat, disposables);
  buildPalaceFacade(group, trackGeo);
  buildLayeredHillsAndTrees(group, trackGeo, trackMat, disposables);

  const {
    balloonGroup,
    sheep,
    duck,
    rooster,
    updateFireAndSmoke,
  } = buildBalloonProp(anchors, trackGeo, trackMat, disposables);
  group.add(balloonGroup);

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
