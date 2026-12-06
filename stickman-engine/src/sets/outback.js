import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted } from '../materials/painted.js';
import { emitter } from '../fx/particles.js';
import { rng } from '../core/time.js';
import { makeSignTexture } from './sign.js';
import { createFlock } from './flock.js';
import {
  createLewisGun,
  createTruck,
  createAmmoCrates,
  createCasingsPile,
  createWrench,
} from './warProps.js';

function addSolid(group, mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  group.add(mesh);
  return mesh;
}

function createPosterTexture(text, kind) {
  const isWanted = kind === 'wanted';
  return makeSignTexture({
    width: 512,
    height: 640,
    bg: isWanted ? '#f2e3c2' : '#efe6cc',
    border: isWanted ? '#7a1c14' : '#2b241d',
    borderWidth: 16,
    lines: [
      {
        text: isWanted ? 'WANTED' : 'BOUNTY',
        px: 88,
        y: 110,
        color: isWanted ? '#b5241b' : '#1b1410',
      },
      {
        text: isWanted ? 'DEAD OR ALIVE' : 'PAID PER EMU',
        px: 44,
        y: 205,
        color: '#2b2018',
      },
      {
        text: text || (isWanted ? 'EMU: 1/-' : '57,034'),
        px: 64,
        y: 420,
        color: isWanted ? '#1b1410' : '#9c321e',
      },
    ],
  });
}

function createEarthMaterial(trackMat) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng('outback:earthTex');

  ctx.fillStyle = '#b5532d';
  ctx.fillRect(0, 0, size, size);

  const palette = ['#9c4526', '#c8714a', '#b5532d', '#b87d56', '#8f4024'];
  // Large painterly earth patches
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 24 + rand() * 88;
    const ry = rx * (0.35 + rand() * 0.45);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.globalAlpha = 0.22 + rand() * 0.28;
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Fine painted grit, pebbles, and dry soil strokes
  for (let i = 0; i < 1400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.5 + rand() * 4.5;
    ctx.globalAlpha = 0.25 + rand() * 0.35;
    ctx.fillStyle = rand() > 0.45 ? '#7a331c' : '#d69468';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.4, r, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.needsUpdate = true;

  return trackMat(new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.92,
    metalness: 0.0,
  }));
}

function createWheatTexture(trackMat) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 128, 0, 0);
  grad.addColorStop(0.0, '#b89f68');
  grad.addColorStop(0.55, '#e8dcb8');
  grad.addColorStop(1.0, '#ffffff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWheatClumpGeometry(trackGeo) {
  // 4-stalk splayed clump (~24 triangles) so 10,800 instances render fast and cover >=60% of ground
  const stalks = [
    { x: 0.0, z: 0.0, rx: 0.04, rz: -0.05, h: 1.08, w: 0.068 },
    { x: 0.11, z: 0.08, rx: 0.14, rz: -0.10, h: 1.02, w: 0.062 },
    { x: -0.10, z: 0.07, rx: -0.12, rz: 0.12, h: 1.04, w: 0.062 },
    { x: 0.02, z: -0.11, rx: -0.13, rz: -0.08, h: 0.99, w: 0.060 },
  ];
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let vOff = 0;

  for (const s of stalks) {
    const base = new THREE.ConeGeometry(s.w, s.h, 3, 1);
    base.translate(0, s.h * 0.5, 0);
    base.rotateX(s.rx);
    base.rotateZ(s.rz);
    base.translate(s.x, 0, s.z);

    const g = base.index ? base.toNonIndexed() : base;
    g.computeVertexNormals();
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      positions.push(pos.getX(i), py, pos.getZ(i));
      normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      uvs.push(0.5, Math.min(1, Math.max(0, py / 1.05)));
      indices.push(vOff + i);
    }
    vOff += pos.count;
    base.dispose();
    if (g !== base) g.dispose();
  }

  const merged = trackGeo(new THREE.BufferGeometry());
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  return merged;
}

function createGrassTuftGeometry(trackGeo) {
  const blades = [
    { rz: 0.25, rx: 0.1, h: 0.34, w: 0.032 },
    { rz: -0.28, rx: 0.12, h: 0.30, w: 0.030 },
    { rz: 0.05, rx: -0.26, h: 0.32, w: 0.030 },
  ];
  const positions = [];
  const normals = [];
  const indices = [];
  let vOff = 0;
  for (const b of blades) {
    const cone = new THREE.ConeGeometry(b.w, b.h, 3, 1);
    cone.translate(0, b.h * 0.5, 0);
    cone.rotateX(b.rx);
    cone.rotateZ(b.rz);
    const g = cone.toNonIndexed();
    g.computeVertexNormals();
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      indices.push(vOff + i);
    }
    vOff += pos.count;
    cone.dispose();
    g.dispose();
  }
  const merged = trackGeo(new THREE.BufferGeometry());
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setIndex(indices);
  return merged;
}

function createDamWaterMaterial(trackMat) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng('outback:damWaterTex');

  const grad = ctx.createRadialGradient(size * 0.5, size * 0.45, size * 0.06, size * 0.5, size * 0.5, size * 0.5);
  grad.addColorStop(0.0, '#8ea4b0');
  grad.addColorStop(0.45, '#6b7a6e');
  grad.addColorStop(0.85, '#5b675b');
  grad.addColorStop(1.0, '#6e5c47');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 140; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 18 + rand() * 64;
    ctx.strokeStyle = rand() > 0.35 ? 'rgba(182, 208, 224, 0.28)' : 'rgba(68, 76, 66, 0.25)';
    ctx.lineWidth = 1.5 + rand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * 6);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  return trackMat(new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.22,
    metalness: 0.25,
  }));
}

function createCrackedMudMaterial(trackMat) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng('outback:crackedMud');

  ctx.fillStyle = '#8b4d30';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(156, 69, 38, 0.3)' : 'rgba(190, 128, 86, 0.22)';
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 16 + rand() * 44, 10 + rand() * 28, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cracked mud network
  ctx.strokeStyle = 'rgba(42, 22, 14, 0.55)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 95; i++) {
    let cx = rand() * size;
    let cy = rand() * size;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 4; s++) {
      cx += (rand() - 0.5) * 48;
      cy += (rand() - 0.5) * 48;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  tex.needsUpdate = true;

  return trackMat(new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.92,
    metalness: 0.0,
  }));
}

export function buildOutback(opts = {}) {
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };
  const rand = rng('outback:world');

  // --- ANCHORS ---
  const anchors = {
    'field.centre': [0, 0, 0],
    'field.gunPos': [0, 0, 12],
    'field.edge': [14, 0, 4],
    'fence.post1': [-10.5, 0, -12],
    'fence.post2': [-3.5, 0, -12],
    'fence.post3': [3.5, 0, -12],
    'fence.post4': [10.5, 0, -12],
    'farmhouse.door': [6, 0, -29.5],
    'dam.bank': [-26, 0.75, 10.5],
    'dam.water': [-26, -0.35, 4],
    'road.start': [-48, 0, 22],
    'road.bend': [0, 0, 16],
    'road.end': [48, 0, 4],
    'board.pos': [3.5, 0, 8.5],
    'truck.park': [18, 0, 11.5],
  };

  // --- 1. GROUND (400 m x 400 m painted red earth with variation) ---
  const earthMat = createEarthMaterial(trackMat);
  const groundGeo = trackGeo(new THREE.PlaneGeometry(400, 400, 1, 1));
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, earthMat);
  ground.receiveShadow = true;
  group.add(ground);

  // --- 2. DISTANT LOW HILLS ---
  const hillMat = painted({
    base: '#96492b',
    variation: 0.5,
    pattern: 'none',
    grime: 0.4,
    size: 512,
    seed: 'outback:hills',
    roughness: 0.9,
  });
  const hillGeo = trackGeo(new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + (rand() - 0.5) * 0.15;
    const dist = 135 + rand() * 45;
    const h = new THREE.Mesh(hillGeo, hillMat);
    h.position.set(Math.cos(a) * dist, -0.4, Math.sin(a) * dist);
    h.scale.set(28 + rand() * 24, 5 + rand() * 9, 22 + rand() * 18);
    h.rotation.y = rand() * Math.PI;
    group.add(h);
  }

  // --- 3. ROAD (named curve "road" + red dirt ribbon with ruts) ---
  const roadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-48, 0.02, 22),
    new THREE.Vector3(-18, 0.02, 18),
    new THREE.Vector3(0, 0.02, 16),
    new THREE.Vector3(20, 0.02, 11),
    new THREE.Vector3(48, 0.02, 4),
  ]);

  const roadMat = painted({
    base: '#9b4122',
    variation: 0.65,
    pattern: 'none',
    grime: 0.5,
    size: 512,
    seed: 'outback:road',
    roughness: 0.9,
    repeat: [16, 1],
  });
  const rutMat = painted({
    base: '#7a3118',
    variation: 0.5,
    pattern: 'none',
    grime: 0.6,
    size: 256,
    seed: 'outback:ruts',
    roughness: 0.9,
  });

  const roadSegs = 48;
  const roadWidth = 4.6;
  const roadPts = roadCurve.getPoints(roadSegs);
  const roadVerts = [];
  const roadUvs = [];
  const roadIdx = [];
  for (let i = 0; i <= roadSegs; i++) {
    const p = roadPts[i];
    const t = roadCurve.getTangentAt(i / roadSegs);
    const nx = -t.z;
    const nz = t.x;
    roadVerts.push(p.x - nx * roadWidth * 0.5, 0.025, p.z - nz * roadWidth * 0.5);
    roadVerts.push(p.x + nx * roadWidth * 0.5, 0.025, p.z + nz * roadWidth * 0.5);
    roadUvs.push(i / roadSegs, 0, i / roadSegs, 1);
    if (i < roadSegs) {
      const b = i * 2;
      roadIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const roadGeo = trackGeo(new THREE.BufferGeometry());
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadVerts, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
  roadGeo.setIndex(roadIdx);
  roadGeo.computeVertexNormals();
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // Two wheel ruts along the road
  for (const offset of [-0.9, 0.9]) {
    const rutPts = roadPts.map((p, i) => {
      const t = roadCurve.getTangentAt(i / roadSegs);
      return new THREE.Vector3(p.x - t.z * offset, 0.035, p.z + t.x * offset);
    });
    const rutCurve = new THREE.CatmullRomCurve3(rutPts);
    const rutGeo = trackGeo(new THREE.TubeGeometry(rutCurve, 40, 0.24, 5, false));
    rutGeo.scale(1, 0.15, 1);
    const rut = new THREE.Mesh(rutGeo, rutMat);
    rut.receiveShadow = true;
    group.add(rut);
  }

  // --- 4. WHEAT FIELD (dense instanced golden clumps #c38f35..#e8c070 swaying in closed form) ---
  const wheatCount = 10800;
  const stalkGeo = createWheatClumpGeometry(trackGeo);
  const wheatTex = trackMat(createWheatTexture(trackMat));
  const wheatUniforms = { uTime: { value: 0 } };
  const wheatMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: wheatTex,
    roughness: 0.85,
    metalness: 0.0,
  }));
  wheatMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = wheatUniforms.uTime;
    shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec4 instOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float hFactor = clamp(position.y / 1.05, 0.0, 1.0);
      float sway = sin(uTime * 2.1 + instOrigin.x * 0.35 + instOrigin.z * 0.28) * 0.13 * hFactor * hFactor;
      transformed.x += sway;
      transformed.z += sway * 0.4;
      `
    );
  };
  const wheatMesh = new THREE.InstancedMesh(stalkGeo, wheatMat, wheatCount);
  wheatMesh.frustumCulled = false;
  wheatMesh.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const wCol = new THREE.Color();
  const wheatPalette = [0xc38f35, 0xd9a441, 0xe8c070];
  let placed = 0;
  let attempts = 0;
  while (placed < wheatCount && attempts < wheatCount * 4) {
    attempts++;
    const wx = -17 + rand() * 39; // x in [-17, 22]
    const wz = -10.5 + rand() * 21; // z in [-10.5, 10.5]
    if (Math.hypot(wx - 0, wz - 12) < 3.2) continue;
    if (Math.hypot(wx - 3.5, wz - 8.5) < 1.8) continue;

    dummy.position.set(wx, 0, wz);
    dummy.rotation.set((rand() - 0.5) * 0.1, rand() * Math.PI * 2, (rand() - 0.5) * 0.1);
    dummy.scale.set(0.85 + rand() * 0.45, 0.92 + rand() * 0.19, 0.85 + rand() * 0.45);
    dummy.updateMatrix();
    wheatMesh.setMatrixAt(placed, dummy.matrix);

    const c0 = wheatPalette[Math.floor(rand() * wheatPalette.length)];
    wCol.setHex(c0).offsetHSL((rand() - 0.5) * 0.015, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.04);
    wheatMesh.setColorAt(placed, wCol);
    placed++;
  }
  wheatMesh.count = placed;
  wheatMesh.instanceMatrix.needsUpdate = true;
  if (wheatMesh.instanceColor) wheatMesh.instanceColor.needsUpdate = true;
  group.add(wheatMesh);

  // --- 4b. DRY YELLOW GRASS TUFTS & SCATTERED STONES OUTSIDE WHEAT ---
  const tuftCount = 900;
  const tuftGeo = createGrassTuftGeometry(trackGeo);
  const tuftMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.0,
  }));
  const tuftMesh = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  tuftMesh.frustumCulled = false;
  tuftMesh.receiveShadow = true;
  const tuftPalette = [0xc9a64b, 0xb8923a, 0xd8be6e];
  let tPlaced = 0;
  let tAtt = 0;
  while (tPlaced < tuftCount && tAtt < tuftCount * 4) {
    tAtt++;
    const gx = (rand() - 0.5) * 86;
    const gz = -36 + rand() * 64;
    if (gx >= -17 && gx <= 22 && gz >= -10.5 && gz <= 10.5) continue;
    if (Math.hypot((gx + 26) / 8.5, (gz - 4) / 6.5) < 1.05) continue;
    const bankDist = Math.abs(gz - 10.5);
    const onBank = Math.abs(gx + 26) < 6.5 && bankDist < 1.6;
    const gy = onBank ? 0.72 * Math.cos(((gx + 26) / 7) * Math.PI * 0.5) * Math.pow(Math.cos((bankDist / 1.8) * Math.PI * 0.5), 2) : 0;
    dummy.position.set(gx, gy, gz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(0.75 + rand() * 0.75);
    dummy.updateMatrix();
    tuftMesh.setMatrixAt(tPlaced, dummy.matrix);
    wCol.setHex(tuftPalette[Math.floor(rand() * tuftPalette.length)]);
    tuftMesh.setColorAt(tPlaced, wCol);
    tPlaced++;
  }
  tuftMesh.count = tPlaced;
  tuftMesh.instanceMatrix.needsUpdate = true;
  if (tuftMesh.instanceColor) tuftMesh.instanceColor.needsUpdate = true;
  group.add(tuftMesh);

  const stoneCount = 700;
  const stoneGeo = trackGeo(new THREE.DodecahedronGeometry(0.11, 0));
  stoneGeo.scale(1.3, 0.55, 1.0);
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
  }));
  const stoneMesh = new THREE.InstancedMesh(stoneGeo, stoneMat, stoneCount);
  stoneMesh.frustumCulled = false;
  stoneMesh.receiveShadow = true;
  const stonePalette = [0x8c4a2e, 0x7a6252, 0xa66848, 0x6e5a4f];
  let sPlaced = 0;
  let sAtt = 0;
  while (sPlaced < stoneCount && sAtt < stoneCount * 4) {
    sAtt++;
    const sx = (rand() - 0.5) * 86;
    const sz = -34 + rand() * 62;
    if (sx >= -17 && sx <= 22 && sz >= -10.5 && sz <= 10.5) continue;
    if (Math.hypot((sx + 26) / 8.2, (sz - 4) / 6.3) < 1.0) continue;
    dummy.position.set(sx, 0.02, sz);
    dummy.rotation.set(rand() * 0.3, rand() * Math.PI * 2, rand() * 0.3);
    dummy.scale.setScalar(0.6 + rand() * 1.4);
    dummy.updateMatrix();
    stoneMesh.setMatrixAt(sPlaced, dummy.matrix);
    wCol.setHex(stonePalette[Math.floor(rand() * stonePalette.length)]);
    stoneMesh.setColorAt(sPlaced, wCol);
    sPlaced++;
  }
  stoneMesh.count = sPlaced;
  stoneMesh.instanceMatrix.needsUpdate = true;
  if (stoneMesh.instanceColor) stoneMesh.instanceColor.needsUpdate = true;
  group.add(stoneMesh);

  // --- 5. POST-AND-WIRE FENCE (z = -12, x = -42 to 42) ---
  const postMat = painted({
    base: '#6b4a30',
    variation: 0.55,
    pattern: 'planks',
    grime: 0.5,
    size: 512,
    seed: 'outback:fencepost',
    roughness: 0.88,
  });
  const wireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x454a50, roughness: 0.5, metalness: 0.5 }));
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.35, 7));
  for (let x = -42; x <= 42; x += 3.5) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(x, 0.675, -12);
    post.rotation.z = (rand() - 0.5) * 0.04;
    addSolid(group, post);
  }
  const wireGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 84, 5));
  wireGeo.rotateZ(Math.PI / 2);
  for (const wy of [0.42, 0.78, 1.12]) {
    const wire = new THREE.Mesh(wireGeo, wireMat);
    wire.position.set(0, wy, -12);
    group.add(wire);
  }

  // --- 6. FARMHOUSE, SHED, WATER TANK, WINDMILL ---
  const ironWallMat = painted({
    base: '#b8a996',
    variation: 0.5,
    pattern: 'plates',
    grime: 0.45,
    size: 1024,
    seed: 'outback:ironwall',
    roughness: 0.72,
    repeat: [3, 2],
  });
  const rustRoofMat = painted({
    base: '#9e442a',
    variation: 0.6,
    pattern: 'rust',
    grime: 0.45,
    size: 512,
    seed: 'outback:rustroof',
    roughness: 0.8,
  });
  const timberMat = painted({
    base: '#5c3c24',
    variation: 0.5,
    pattern: 'planks',
    grime: 0.45,
    size: 512,
    seed: 'outback:timber',
    roughness: 0.85,
  });

  const houseGroup = new THREE.Group();
  houseGroup.position.set(6, 0, -34);

  const houseBodyGeo = trackGeo(new RoundedBoxGeometry(9.6, 3.8, 7.2, 2, 0.04));
  const houseBody = new THREE.Mesh(houseBodyGeo, ironWallMat);
  houseBody.position.set(0, 1.9, 0);
  addSolid(houseGroup, houseBody);

  const houseRoofGeo = trackGeo(new THREE.ConeGeometry(7.2, 2.2, 4));
  houseRoofGeo.rotateY(Math.PI / 4);
  const houseRoof = new THREE.Mesh(houseRoofGeo, rustRoofMat);
  houseRoof.scale.set(1.05, 1.0, 0.82);
  houseRoof.position.set(0, 4.85, 0);
  addSolid(houseGroup, houseRoof);

  // Verandah roof + 4 posts + deck
  const verDeckGeo = trackGeo(new RoundedBoxGeometry(9.8, 0.22, 2.4, 2, 0.03));
  const verDeck = new THREE.Mesh(verDeckGeo, timberMat);
  verDeck.position.set(0, 0.11, 4.7);
  addSolid(houseGroup, verDeck);

  const verRoofGeo = trackGeo(new RoundedBoxGeometry(10.0, 0.14, 2.6, 2, 0.02));
  const verRoof = new THREE.Mesh(verRoofGeo, rustRoofMat);
  verRoof.position.set(0, 2.85, 4.7);
  verRoof.rotation.x = 0.16;
  addSolid(houseGroup, verRoof);

  const verPostGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.75, 8));
  for (const px of [-4.4, -1.5, 1.5, 4.4]) {
    const vp = new THREE.Mesh(verPostGeo, timberMat);
    vp.position.set(px, 1.45, 5.75);
    addSolid(houseGroup, vp);
  }

  // Door & Chimney
  const doorGeo = trackGeo(new RoundedBoxGeometry(1.1, 2.2, 0.14, 2, 0.02));
  const doorMesh = new THREE.Mesh(doorGeo, timberMat);
  doorMesh.position.set(0, 1.3, 3.62);
  addSolid(houseGroup, doorMesh);

  const chimGeo = trackGeo(new RoundedBoxGeometry(0.85, 2.4, 0.85, 2, 0.03));
  const chim = new THREE.Mesh(chimGeo, rustRoofMat);
  chim.position.set(3.1, 5.2, -1.2);
  addSolid(houseGroup, chim);

  group.add(houseGroup);

  // Water tank on timber stand at [13.5, 0, -32]
  const tankGroup = new THREE.Group();
  tankGroup.position.set(13.5, 0, -32);
  const standLegGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 2.6, 8));
  for (const [lx, lz] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) {
    const leg = new THREE.Mesh(standLegGeo, timberMat);
    leg.position.set(lx, 1.3, lz);
    addSolid(tankGroup, leg);
  }
  const tankGeo = trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 2.1, 16));
  const tank = new THREE.Mesh(tankGeo, ironWallMat);
  tank.position.set(0, 3.65, 0);
  addSolid(tankGroup, tank);
  group.add(tankGroup);

  // Windmill with turning blades at [-2.5, 0, -35]
  const millGroup = new THREE.Group();
  millGroup.position.set(-2.5, 0, -35);
  const towerGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.95, 7.2, 4, 1, true));
  const towerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c636b, roughness: 0.65, wireframe: true }));
  const tower = new THREE.Mesh(towerGeo, towerMat);
  tower.position.set(0, 3.6, 0);
  millGroup.add(tower);

  const millWheel = new THREE.Group();
  millWheel.position.set(0, 7.2, 0.55);
  const bladeGeo = trackGeo(new THREE.BoxGeometry(0.24, 1.45, 0.03));
  for (let i = 0; i < 8; i++) {
    const blade = new THREE.Mesh(bladeGeo, ironWallMat);
    const a = (i / 8) * Math.PI * 2;
    blade.position.set(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0);
    blade.rotation.z = a + Math.PI * 0.5;
    blade.rotation.y = 0.25;
    millWheel.add(blade);
  }
  millGroup.add(millWheel);
  group.add(millGroup);

  // Corrugated Shed at [-10, 0, -33]
  const shedGeo = trackGeo(new RoundedBoxGeometry(5.6, 2.9, 4.4, 2, 0.04));
  const shed = new THREE.Mesh(shedGeo, ironWallMat);
  shed.position.set(-10, 1.45, -33);
  addSolid(group, shed);
  const shedRoofGeo = trackGeo(new RoundedBoxGeometry(6.0, 0.2, 4.8, 2, 0.02));
  const shedRoof = new THREE.Mesh(shedRoofGeo, rustRoofMat);
  shedRoof.position.set(-10, 3.0, -33);
  shedRoof.rotation.x = 0.14;
  addSolid(group, shedRoof);

  // --- 7. FARM / FIELD PROPS (dense set dressing: 40+ distinct objects) ---
  const hayMat = painted({
    base: '#d9a441',
    variation: 0.6,
    pattern: 'planks',
    grime: 0.35,
    size: 512,
    seed: 'outback:hay',
    roughness: 0.9,
  });
  const hayGeo = trackGeo(new THREE.CylinderGeometry(0.75, 0.75, 1.2, 12));
  hayGeo.rotateZ(Math.PI / 2);
  for (const [hx, hy, hz, ry] of [
    [-7.5, 0.75, -24, 0.2],
    [-6.2, 0.75, -25.1, -0.3],
    [-6.9, 1.9, -24.5, 0.1],
    [12.5, 0.75, -22, 0.6],
    [14.1, 0.75, -22.8, 0.4],
  ]) {
    const bale = new THREE.Mesh(hayGeo, hayMat);
    bale.position.set(hx, hy, hz);
    bale.rotation.y = ry;
    addSolid(group, bale);
  }

  // Fuel drums & wooden crates near shed/verandah
  const drumGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 12));
  for (const [dx, dz] of [[-7.2, -30.5], [-6.5, -30.8], [10.8, -28.5]]) {
    const drum = new THREE.Mesh(drumGeo, rustRoofMat);
    drum.position.set(dx, 0.46, dz);
    addSolid(group, drum);
  }
  const crateGeo = trackGeo(new RoundedBoxGeometry(0.85, 0.65, 0.65, 2, 0.03));
  for (const [cx, cz] of [[1.8, -28.8], [2.7, -28.6], [-12.5, -28.2], [-11.5, -27.9]]) {
    const cr = new THREE.Mesh(crateGeo, timberMat);
    cr.position.set(cx, 0.325, cz);
    addSolid(group, cr);
  }

  // Wooden water trough near fence [8.5, 0, -16]
  const troughGeo = trackGeo(new RoundedBoxGeometry(2.6, 0.55, 0.8, 2, 0.03));
  const trough = new THREE.Mesh(troughGeo, timberMat);
  trough.position.set(8.5, 0.28, -16);
  addSolid(group, trough);

  // Telegraph poles along the road
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 5.4, 8));
  const crossGeo = trackGeo(new RoundedBoxGeometry(1.3, 0.1, 0.1, 1, 0.01));
  for (const [px, pz] of [[-26, 21.5], [-8, 19.2], [11, 15.2], [29, 10.5]]) {
    const pg = new THREE.Group();
    const p = new THREE.Mesh(poleGeo, timberMat);
    p.position.y = 2.7;
    const c = new THREE.Mesh(crossGeo, timberMat);
    c.position.y = 5.0;
    pg.add(p, c);
    pg.position.set(px, 0, pz);
    addSolid(group, pg);
  }

  // Red boulders & fallen logs
  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.55, 1));
  for (const [rx, rz, rs] of [[-14, -7, 1.1], [15, -5, 0.9], [-21, 11, 1.3], [19, -15, 1.0], [-4, -20, 0.8]]) {
    const rock = new THREE.Mesh(rockGeo, hillMat);
    rock.position.set(rx, 0.22 * rs, rz);
    rock.scale.set(rs * 1.4, rs * 0.7, rs * 1.1);
    rock.rotation.y = rand() * Math.PI;
    addSolid(group, rock);
  }

  // --- 8. GUM TREES (clumps) ---
  const trunkMat = painted({
    base: '#c7bca8',
    variation: 0.45,
    pattern: 'planks',
    grime: 0.3,
    size: 512,
    seed: 'outback:gumtrunk',
    roughness: 0.85,
  });
  const leafMat = painted({
    base: '#637544',
    variation: 0.6,
    pattern: 'none',
    grime: 0.25,
    size: 512,
    seed: 'outback:gumleaf',
    roughness: 0.88,
  });
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 4.2, 8));
  const branchGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.14, 2.4, 6));
  const canopyGeo = trackGeo(new THREE.DodecahedronGeometry(1.5, 1));

  const gumPositions = [
    [-18, -18, 1.1], [-20, -21, 0.9], [-16, -22, 1.0],
    [19, -17, 1.15], [22, -20, 0.95], [17, -23, 1.05],
    [-33, -4, 1.1], [-35, -8, 0.95],
    [-2, -41, 1.2], [14, -40, 1.1],
  ];
  for (const [gx, gz, gs] of gumPositions) {
    const tree = new THREE.Group();
    const tr = new THREE.Mesh(trunkGeo, trunkMat);
    tr.position.y = 2.1;
    tr.rotation.z = (rand() - 0.5) * 0.12;
    tree.add(tr);

    const br = new THREE.Mesh(branchGeo, trunkMat);
    br.position.set(0.5, 3.6, 0);
    br.rotation.z = -0.65;
    tree.add(br);

    for (const [cx, cy, cz, cs] of [[0, 4.8, 0, 1.15], [1.1, 4.3, 0.3, 0.85], [-0.9, 4.5, -0.4, 0.9]]) {
      const can = new THREE.Mesh(canopyGeo, leafMat);
      can.position.set(cx, cy, cz);
      can.scale.set(cs * 1.2, cs * 0.72, cs * 1.1);
      tree.add(can);
    }
    tree.position.set(gx, 0, gz);
    tree.scale.setScalar(gs);
    tree.rotation.y = rand() * Math.PI * 2;
    addSolid(group, tree);
  }

  // --- 9. DAM (muddy reflective water >= 12 m across + rounded mound bank <= 1.2 m high, <= 4 m deep) ---
  const damWaterGeo = trackGeo(new THREE.CircleGeometry(7.2, 32));
  damWaterGeo.rotateX(-Math.PI / 2);
  const damWaterMat = createDamWaterMaterial(trackMat);
  const damWater = new THREE.Mesh(damWaterGeo, damWaterMat);
  damWater.position.set(-26, 0.04, 4);
  damWater.scale.set(1.15, 1, 0.9);
  damWater.receiveShadow = true;
  group.add(damWater);

  // Cracked mud shoreline around water
  const mudMat = createCrackedMudMaterial(trackMat);
  const shoreGeo = trackGeo(new THREE.RingGeometry(6.8, 7.9, 32));
  shoreGeo.rotateX(-Math.PI / 2);
  const shore = new THREE.Mesh(shoreGeo, mudMat);
  shore.position.set(-26, 0.025, 4);
  shore.scale.set(1.15, 1, 0.9);
  shore.receiveShadow = true;
  group.add(shore);

  // Rounded earth bank mound at dam.bank ([-26, 0.75, 10.5]): 14 m wide, 3.6 m deep, 0.75 m high
  const bankGeo = trackGeo(new THREE.PlaneGeometry(14, 3.6, 28, 12));
  bankGeo.rotateX(-Math.PI / 2);
  const bPos = bankGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const ux = bPos.getX(i) / 7.0;
    const uz = bPos.getZ(i) / 1.8;
    const h = 0.75 * Math.max(0, Math.cos(ux * Math.PI * 0.5)) * Math.pow(Math.max(0, Math.cos(uz * Math.PI * 0.5)), 2);
    bPos.setY(i, h);
  }
  bankGeo.computeVertexNormals();
  const bank = new THREE.Mesh(bankGeo, mudMat);
  bank.position.set(-26, 0, 10.5);
  addSolid(group, bank, false, true);

  // --- 10. BOARD AT board.pos ([3.5, 0, 8.5]) ---
  const boardText = opts.board === undefined ? 'DAY 1' : opts.board;
  if (boardText && boardText !== 'none') {
    const boardGroup = new THREE.Group();
    const bPostGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 1.5, 8));
    const bPost = new THREE.Mesh(bPostGeo, timberMat);
    bPost.position.set(0, 0.75, 0);
    addSolid(boardGroup, bPost);

    const bFrameGeo = trackGeo(new RoundedBoxGeometry(1.65, 0.75, 0.1, 2, 0.02));
    const bFrame = new THREE.Mesh(bFrameGeo, timberMat);
    bFrame.position.set(0, 1.35, 0.02);
    addSolid(boardGroup, bFrame);

    const bTex = trackMat(makeSignTexture({
      width: 512,
      height: 256,
      bg: '#f2e6c9',
      border: '#3b2416',
      borderWidth: 12,
      lines: [{ text: String(boardText), px: 108, y: 128, color: '#1b1410' }],
    }));
    const bFaceGeo = trackGeo(new THREE.PlaneGeometry(1.52, 0.64));
    const bFaceMat = trackMat(new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.65 }));
    const bFace = new THREE.Mesh(bFaceGeo, bFaceMat);
    bFace.userData.readable = 'board';
    bFace.position.set(0, 1.35, 0.075);
    boardGroup.add(bFace);

    boardGroup.position.set(anchors['board.pos'][0], 0, anchors['board.pos'][2]);
    boardGroup.rotation.y = -0.22;
    group.add(boardGroup);
  }

  // --- 11. POSTERS FROM setOpts.posters ---
  if (Array.isArray(opts.posters)) {
    const pBoardGeo = trackGeo(new RoundedBoxGeometry(0.74, 0.92, 0.06, 2, 0.015));
    const pFaceGeo = trackGeo(new THREE.PlaneGeometry(0.68, 0.85));
    for (const p of opts.posters) {
      const aPos = anchors[p.at] || [0, 0, -12];
      const pGroup = new THREE.Group();
      const back = new THREE.Mesh(pBoardGeo, timberMat);
      const tex = trackMat(createPosterTexture(p.text, p.kind));
      const pMat = trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 }));
      const face = new THREE.Mesh(pFaceGeo, pMat);
      face.userData.readable = `poster:${p.text || (p.kind === 'wanted' ? 'EMU: 1/-' : '57,034')}`;
      face.position.z = 0.035;
      pGroup.add(back, face);
      pGroup.position.set(aPos[0], aPos[1] + 0.92, aPos[2] + 0.14);
      addSolid(group, pGroup);
    }
  }

  // --- 12. WAR PROPS (lewisGun, lewisGun2, truck, ammo, casings, wrench) ---
  const lewisGun = createLewisGun('lg1');
  lewisGun.position.set(anchors['field.gunPos'][0], 0, anchors['field.gunPos'][2]);
  lewisGun.rotation.y = Math.PI; // aim toward -Z (the field)
  group.add(lewisGun);

  const lewisGun2 = createLewisGun('lg2');
  lewisGun2.position.set(anchors['field.gunPos'][0] - 1.8, 0, anchors['field.gunPos'][2] + 0.3);
  lewisGun2.rotation.y = Math.PI;
  group.add(lewisGun2);

  const truck = createTruck(roadCurve, anchors['truck.park']);
  truck.position.set(anchors['truck.park'][0], 0, anchors['truck.park'][2]);
  truck.rotation.y = Math.PI * 0.45;
  group.add(truck);

  const ammo = createAmmoCrates();
  ammo.position.set(anchors['field.gunPos'][0] + 1.8, 0, anchors['field.gunPos'][2] + 0.4);
  group.add(ammo);

  const casings = createCasingsPile();
  casings.position.set(anchors['field.gunPos'][0] + 0.45, 0, anchors['field.gunPos'][2] - 0.3);
  group.add(casings);

  const wrench = createWrench();
  wrench.position.set(anchors['field.gunPos'][0] + 1.8, 1.46, anchors['field.gunPos'][2] + 0.4);
  wrench.rotation.y = 0.5;
  group.add(wrench);

  // --- 13. FLOCK ---
  const flockOpts = opts.flock || { count: 80, area: 'field.centre', behaviour: 'graze', seed: 'outback:flock' };
  const flock = createFlock(flockOpts, { anchors, roadCurve });
  group.add(flock.group);

  // --- 14. PARTICLES (subtle outback dust) ---
  const dustFx = emitter('dust', {
    count: 55,
    origin: [0, 0.4, 4],
    spread: [28, 3.5, 28],
    seed: 'outback:dust',
    color: 0xf5d6a7,
  });
  group.add(dustFx.object);
  disposables.push(dustFx);

  const propMap = {
    flock: flock.group,
    lewisGun,
    lewisGun2,
    truck,
    ammo,
    casings,
    wrench,
  };

  let lastGlobalFrame = 0;
  let shotOffsetFrames = 0;

  function applyProps(propSpecs, tRel, fps = 30) {
    const fRate = fps || 30;
    const shotOffsetSec = lastGlobalFrame / fRate - tRel;
    shotOffsetFrames = Math.round(shotOffsetSec * fRate);
    truck.userData.setShotOffset?.(shotOffsetSec);
    let flockAnimated = false;
    for (const ps of propSpecs || []) {
      if (ps.id === 'flock') {
        flock.applyAnim(ps.anim, tRel);
        flockAnimated = true;
      } else if (propMap[ps.id]?.userData?.applyAnim) {
        propMap[ps.id].userData.applyAnim(ps.anim, tRel);
      }
    }
    if (!flockAnimated) {
      flock.applyAnim([], tRel);
    }
  }

  function update(tSec, frame) {
    const f = typeof frame === 'number' ? frame : Math.round(tSec * 30);
    lastGlobalFrame = f;
    wheatUniforms.uTime.value = f / 30;
    millWheel.rotation.z = f * 0.04;
    dustFx.update(f);
    flock.update(Math.max(0, f - shotOffsetFrames));
  }

  function dispose() {
    flock.dispose();
    lewisGun.userData.dispose?.();
    lewisGun2.userData.dispose?.();
    truck.userData.dispose?.();
    ammo.userData.dispose?.();
    casings.userData.dispose?.();
    wrench.userData.dispose?.();
    for (const d of disposables) d.dispose?.();
  }

  return {
    group,
    anchors,
    props: propMap,
    applyProps,
    update,
    dispose,
  };
}
