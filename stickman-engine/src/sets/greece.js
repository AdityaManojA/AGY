import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted } from '../materials/painted.js';
import { emitter } from '../fx/particles.js';
import { clamp, ease, rng } from '../core/time.js';
import { createCrowd } from './crowd.js';
import { createEagle, createTortoise } from './eagle.js';

const ZONE_THEATER = [90, 0, 0];
const ZONE_PLAIN = [-90, 0, 0];
const ZONE_TEMPLE = [0, 0, 90];
const ZONE_TOMB = [80, 0, 80];

const HILL_BED = [0, 0, 0.15];
const HILL_HOUSE = [-2.0, 0, -4.5];
const HILL_BOULDER = [2.8, 0.90, -7.35];
const HILL_CRAG = [-3.6, 6.0, -9.8];
const TORTOISE_DEFAULT = [1.8, 0, -7.35];

function addSolid(parent, mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function resolveAnchor(val, anchors, fallback) {
  if (typeof val === 'string' && anchors[val]) {
    return anchors[val];
  }
  if (Array.isArray(val) && val.length >= 3) {
    return val;
  }
  return fallback;
}

function createGrassGroundMaterial(trackMat, seed, baseHex = '#bda352', repeat = 16) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const patches = ['#d2b968', '#89964e', '#a9824a', '#c8ae5c', '#778544'];
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 20 + rand() * 76;
    const ry = rx * (0.35 + rand() * 0.45);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.globalAlpha = 0.18 + rand() * 0.24;
    ctx.fillStyle = patches[Math.floor(rand() * patches.length)];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Dry grass strokes & tiny limestone pebbles for crisp top-down detail
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 6 + rand() * 14;
    const ang = rand() * Math.PI * 2;
    ctx.globalAlpha = 0.22 + rand() * 0.30;
    ctx.strokeStyle = rand() > 0.45 ? '#dec87a' : '#6c7a3e';
    ctx.lineWidth = 1.4 + rand() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  for (let i = 0; i < 500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.5 + rand() * 3.5;
    ctx.globalAlpha = 0.25 + rand() * 0.3;
    ctx.fillStyle = rand() > 0.5 ? '#d8ceb8' : '#8e7450';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.needsUpdate = true;
  trackMat(tex);

  return trackMat(new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.90,
    metalness: 0.0,
  }));
}

function createMaterials(time, trackMat) {
  const isDusk = time === 'dusk';
  const isGolden = time === 'golden';

  const hillGrass = createGrassGroundMaterial(trackMat, 'greece:hillGrass', '#bfa554', 16);
  const plainDust = createGrassGroundMaterial(trackMat, 'greece:plainDust', '#c8a66e', 18);
  const tombGrass = createGrassGroundMaterial(trackMat, 'greece:tombGrass', '#98894e', 10);

  const limestone = painted({
    base: '#ded5c0',
    variation: 0.42,
    pattern: 'plaster',
    grime: 0.25,
    size: 1024,
    seed: 'greece:limestone',
    roughness: 0.84,
    repeat: [2, 2],
  });
  const warmStone = painted({
    base: '#cfc1a4',
    variation: 0.48,
    pattern: 'bricks',
    grime: 0.32,
    size: 1024,
    seed: 'greece:warmStone',
    roughness: 0.86,
    repeat: [2, 2],
  });
  const darkRock = painted({
    base: '#a69984',
    variation: 0.55,
    pattern: 'plaster',
    grime: 0.40,
    size: 512,
    seed: 'greece:darkRock',
    roughness: 0.90,
  });
  const whitewash = painted({
    base: '#ebe4d3',
    variation: 0.35,
    pattern: 'plaster',
    grime: 0.22,
    size: 1024,
    seed: 'greece:whitewash',
    roughness: 0.84,
    repeat: [2, 2],
  });
  const terracotta = painted({
    base: '#c7643b',
    variation: 0.52,
    pattern: 'bricks',
    grime: 0.28,
    size: 512,
    seed: 'greece:terracotta',
    roughness: 0.80,
    repeat: [3, 2],
  });
  const timber = painted({
    base: '#754c29',
    variation: 0.50,
    pattern: 'planks',
    grime: 0.35,
    size: 512,
    seed: 'greece:timber',
    roughness: 0.82,
  });
  const oliveBark = painted({
    base: '#685745',
    variation: 0.55,
    pattern: 'planks',
    grime: 0.45,
    size: 512,
    seed: 'greece:oliveBark',
    roughness: 0.88,
  });
  const seaMat = painted({
    base: isDusk ? '#264370' : (isGolden ? '#24588c' : '#1e5c9e'),
    variation: 0.60,
    pattern: 'water',
    grime: 0.08,
    size: 1024,
    seed: `greece:sea:${time}`,
    roughness: 0.36,
    metalness: 0.14,
    repeat: [12, 12],
  });
  const distantHill = painted({
    base: isDusk ? '#5a4e6e' : (isGolden ? '#7d7a8a' : '#738e9e'),
    variation: 0.45,
    pattern: 'none',
    grime: 0.25,
    size: 512,
    seed: `greece:distHill:${time}`,
    roughness: 0.90,
  });
  const templeFloor = painted({
    base: '#6e655a',
    variation: 0.40,
    pattern: 'plates',
    grime: 0.30,
    size: 1024,
    seed: 'greece:templeFloor',
    roughness: 0.72,
    repeat: [4, 4],
  });
  const templeWall = painted({
    base: '#4a433d',
    variation: 0.45,
    pattern: 'bricks',
    grime: 0.40,
    size: 1024,
    seed: 'greece:templeWall',
    roughness: 0.88,
    repeat: [3, 2],
  });

  const blanketMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xece6d6, roughness: 0.88 }));
  const stripeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa8482f, roughness: 0.82 }));
  const mattressMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6c39c, roughness: 0.88 }));
  const doorVoidMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e1814, roughness: 0.95 }));
  const bronzeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb8863c, roughness: 0.42, metalness: 0.55 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe0b248, roughness: 0.32, metalness: 0.65 }));
  const emberMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xff7020,
    emissive: 0xff5a12,
    emissiveIntensity: 1.4,
    roughness: 0.7,
  }));
  const flameMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffd278,
    emissive: 0xffa838,
    emissiveIntensity: 1.3,
    roughness: 0.4,
  }));
  const cypressMat = trackMat(new THREE.MeshStandardMaterial({
    color: isDusk ? 0x253828 : 0x2e4a30,
    roughness: 0.88,
  }));
  const shipWoodMat = painted({
    base: '#3b2619',
    variation: 0.45,
    pattern: 'planks',
    grime: 0.45,
    size: 512,
    seed: 'greece:shipWood',
    roughness: 0.82,
  });
  const sailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6d8bc, roughness: 0.85, side: THREE.DoubleSide }));

  return {
    hillGrass,
    plainDust,
    tombGrass,
    limestone,
    warmStone,
    darkRock,
    whitewash,
    terracotta,
    timber,
    oliveBark,
    seaMat,
    distantHill,
    templeFloor,
    templeWall,
    blanketMat,
    stripeMat,
    mattressMat,
    doorVoidMat,
    bronzeMat,
    goldMat,
    emberMat,
    flameMat,
    cypressMat,
    shipWoodMat,
    sailMat,
  };
}

function buildSkyDome(group, time, clouds, trackGeo, trackMat) {
  const isGolden = time === 'golden';
  const isDusk = time === 'dusk';

  const topHex = isDusk ? 0x2d295c : (isGolden ? 0x3462a6 : 0x2a6cb8);
  const midHex = isDusk ? 0x8f547c : (isGolden ? 0x8fa9d2 : 0x67a7e0);
  const horHex = isDusk ? 0xf2904d : (isGolden ? 0xf7b66e : 0xcbe4f5);
  const cloudHex = isDusk ? 0xeb9f7c : (isGolden ? 0xffe4bc : 0xf2f6fa);

  const skyGeo = trackGeo(new THREE.SphereGeometry(250, 32, 20));
  const skyMat = trackMat(new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(topHex) },
      uMid: { value: new THREE.Color(midHex) },
      uHorizon: { value: new THREE.Color(horHex) },
      uCloudColor: { value: new THREE.Color(cloudHex) },
      uClouds: { value: clamp(clouds, 0, 1) },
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
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uCloudColor;
      uniform float uClouds;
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
          p = p * 2.03 + vec2(17.1, 31.7);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldPos);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
        col = mix(col, uTop, smoothstep(0.22, 0.78, h));

        if (uClouds > 0.005) {
          // Plane projection avoids zenith pinch when camera looks straight up
          vec2 uv = (d.xz / (max(0.04, d.y) + 0.36)) * 1.45;
          uv += vec2(uTime * 0.014, uTime * 0.006);
          float n = fbm(uv);
          float thresh = mix(0.76, 0.38, uClouds);
          float mask = smoothstep(thresh, thresh + 0.24, n);
          float horizonFade = smoothstep(0.02, 0.16, h);
          col = mix(col, uCloudColor, mask * horizonFade * 0.78);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
    fog: false,
  }));

  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.renderOrder = 1;
  group.add(skyMesh);
  return skyMat.uniforms;
}

function createGrassTuftGeometry(trackGeo) {
  const blades = [
    { rz: 0.26, rx: 0.10, h: 0.32, w: 0.032 },
    { rz: -0.28, rx: 0.12, h: 0.28, w: 0.028 },
    { rz: 0.05, rx: -0.26, h: 0.30, w: 0.030 },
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

function createOliveLeafClusterGeometry(trackGeo) {
  // 3 crossed olive leaf diamonds per cluster for dense silvery-green foliage
  const planes = [
    { rx: 0.25, ry: 0.0, rz: 0.2 },
    { rx: -0.2, ry: 1.05, rz: -0.25 },
    { rx: 0.15, ry: 2.10, rz: 0.18 },
  ];
  const positions = [];
  const normals = [];
  const indices = [];
  let vOff = 0;

  for (const p of planes) {
    const plane = new THREE.PlaneGeometry(0.28, 0.12);
    plane.rotateX(p.rx);
    plane.rotateY(p.ry);
    plane.rotateZ(p.rz);
    const g = plane.toNonIndexed();
    g.computeVertexNormals();
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      indices.push(vOff + i);
    }
    vOff += pos.count;
    plane.dispose();
    g.dispose();
  }

  const merged = trackGeo(new THREE.BufferGeometry());
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setIndex(indices);
  return merged;
}

function addOliveTreeTrunk(parent, x, y, z, scale, mats, trackGeo, rand) {
  const g = new THREE.Group();
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.26, 2.3, 8));
  const trunk = addSolid(g, new THREE.Mesh(trunkGeo, mats.oliveBark));
  trunk.position.y = 1.15;
  trunk.rotation.z = (rand() - 0.5) * 0.18;

  const branchGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.13, 1.5, 6));
  const branchOffsets = [
    [-0.42, 2.45, 0.15, 0.55, 0.2],
    [0.45, 2.50, -0.18, -0.52, -0.2],
    [0.08, 2.60, 0.42, -0.15, 0.48],
  ];
  for (const [bx, by, bz, rz, rx] of branchOffsets) {
    const br = addSolid(g, new THREE.Mesh(branchGeo, mats.oliveBark));
    br.position.set(bx, by, bz);
    br.rotation.set(rx, 0, rz);
  }

  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  g.rotation.y = rand() * Math.PI * 2;
  parent.add(g);

  // Return crown centers in world space for instanced olive leaves
  const crowns = [
    [x, y + 3.2 * scale, z, 1.35 * scale],
    [x - 0.85 * scale, y + 2.9 * scale, z + 0.3 * scale, 1.05 * scale],
    [x + 0.85 * scale, y + 2.95 * scale, z - 0.25 * scale, 1.05 * scale],
  ];
  return crowns;
}

function buildDoricColumn(height, radius, mat, trackGeo) {
  const g = new THREE.Group();
  const shaft = addSolid(g, new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(radius * 0.84, radius, height - 0.45, 12)),
    mat
  ));
  shaft.position.y = (height - 0.45) * 0.5 + 0.12;

  const base = addSolid(g, new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(radius * 2.4, 0.14, radius * 2.4, 1, 0.02)),
    mat
  ));
  base.position.y = 0.07;

  const ech = addSolid(g, new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(radius * 1.18, radius * 0.84, 0.18, 12)),
    mat
  ));
  ech.position.y = height - 0.24;

  const abacus = addSolid(g, new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(radius * 2.5, 0.16, radius * 2.5, 1, 0.02)),
    mat
  ));
  abacus.position.y = height - 0.08;

  return g;
}

function buildAmphora(scale, mat, trackGeo) {
  const g = new THREE.Group();
  const body = addSolid(g, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 10, 8)), mat));
  body.scale.set(1, 1.35, 1);
  body.position.y = 0.24;
  const neck = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.09, 0.18, 8)), mat));
  neck.position.y = 0.48;
  const rim = addSolid(g, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.075, 0.02, 6, 10)), mat));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.57;
  g.scale.setScalar(scale);
  return g;
}

function buildHillZone(parent, mats, trackGeo, rand, leafCrowns, grassAreas, stoneAreas) {
  const hGroup = new THREE.Group();

  // Hilltop plateau (x: -22..22, z: -11..24) + sloping coastal bluff down to sea
  const plateau = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(46, 36)), mats.hillGrass);
  plateau.rotation.x = -Math.PI / 2;
  plateau.position.set(0, 0, 6.5);
  plateau.receiveShadow = true;
  hGroup.add(plateau);

  const bluffGeo = trackGeo(new THREE.PlaneGeometry(66, 22, 18, 8));
  bluffGeo.rotateX(-Math.PI / 2);
  const bPos = bluffGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bz = bPos.getZ(i); // -11..+11
    const u = clamp((11 - bz) / 22, 0, 1);
    bPos.setY(i, -3.6 * ease.inOutSine(u));
  }
  bluffGeo.computeVertexNormals();
  const bluff = new THREE.Mesh(bluffGeo, mats.hillGrass);
  bluff.position.set(0, 0, -21.5);
  bluff.receiveShadow = true;
  hGroup.add(bluff);

  // Aegean Sea below the bluff + distant Greek islands
  const sea = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(180, 110)), mats.seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -3.2, -78);
  sea.receiveShadow = true;
  hGroup.add(sea);

  const islandGeo = trackGeo(new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
  for (const [ix, iz, sx, sy, sz] of [
    [-34, -84, 24, 6.5, 14],
    [28, -92, 28, 7.5, 16],
    [-8, -104, 20, 5.0, 12],
    [54, -88, 22, 6.0, 13],
  ]) {
    const isl = new THREE.Mesh(islandGeo, mats.distantHill);
    isl.position.set(ix, -3.5, iz);
    isl.scale.set(sx, sy, sz);
    hGroup.add(isl);
  }

  // --- Wooden Bed with white blanket at [0, 0, -0.25] (hill.bed = [0, 0, 0.15]) ---
  const bedGroup = new THREE.Group();
  bedGroup.position.set(0, 0, -0.25);

  const legGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.04, 0.24, 8));
  for (const [lx, lz] of [[-0.95, -0.46], [0.95, -0.46], [-0.95, 0.46], [0.95, 0.46]]) {
    const leg = addSolid(bedGroup, new THREE.Mesh(legGeo, mats.timber));
    leg.position.set(lx, 0.12, lz);
  }
  const frame = addSolid(bedGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.08, 0.09, 1.06, 2, 0.02)), mats.timber));
  frame.position.set(0, 0.22, 0);

  const headboard = addSolid(bedGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.10, 0.62, 1.08, 2, 0.02)), mats.timber));
  headboard.position.set(-1.02, 0.46, 0);

  const footboard = addSolid(bedGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.08, 0.42, 1.08, 2, 0.02)), mats.timber));
  footboard.position.set(1.02, 0.36, 0);

  const mattress = addSolid(bedGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.94, 0.14, 0.96, 2, 0.03)), mats.mattressMat));
  mattress.position.set(0, 0.30, 0);

  const blanket = addSolid(bedGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.46, 0.07, 1.00, 2, 0.03)), mats.blanketMat));
  blanket.position.set(0.24, 0.365, 0);

  const stripe = addSolid(bedGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.16, 0.074, 1.01, 1, 0.01)), mats.stripeMat));
  stripe.position.set(0.76, 0.365, 0);

  const pillow = addSolid(bedGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.38, 0.10, 0.64, 2, 0.04)), mats.blanketMat));
  pillow.position.set(-0.72, 0.40, 0);
  pillow.rotation.z = -0.10;
  hGroup.add(bedGroup);

  // --- Whitewashed House with terracotta roof at [-4.1, 0, -4.8] (doorway at hill.house [-2.0, 0, -4.5]) ---
  const houseGroup = new THREE.Group();
  houseGroup.position.set(-4.1, 0, -4.8);

  const hBody = addSolid(houseGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.8, 2.75, 3.4, 2, 0.04)), mats.whitewash));
  hBody.position.set(0, 1.375, 0);

  const plinth = addSolid(houseGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.96, 0.32, 3.56, 2, 0.02)), mats.warmStone));
  plinth.position.set(0, 0.16, 0);

  const roofMesh = addSolid(houseGroup, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.95, 1.35, 4)), mats.terracotta));
  roofMesh.rotation.y = Math.PI / 4;
  roofMesh.scale.set(1.06, 1.0, 0.94);
  roofMesh.position.set(0, 3.38, 0);

  // Open doorway facing +X toward the field/bed
  const doorVoid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.02, 1.05)), mats.doorVoidMat);
  doorVoid.position.set(1.91, 1.01, 0.3);
  houseGroup.add(doorVoid);

  const lintel = addSolid(houseGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.22, 0.18, 1.34, 1, 0.02)), mats.timber));
  lintel.position.set(1.92, 2.08, 0.3);

  const stepStone = addSolid(houseGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.65, 0.14, 1.35, 1, 0.02)), mats.limestone));
  stepStone.position.set(2.15, 0.07, 0.3);

  // Front shuttered window on +Z wall facing camera
  const winRecess = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.85, 0.08)), mats.doorVoidMat);
  winRecess.position.set(0.3, 1.55, 1.71);
  const winShutter = addSolid(houseGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.38, 0.85, 0.06, 1, 0.01)), mats.timber));
  winShutter.position.set(-0.25, 1.55, 1.73);
  houseGroup.add(winRecess);
  hGroup.add(houseGroup);

  // Terracotta amphorae, stool & wooden bucket outside the house
  for (const [ax, az, sc] of [[-2.0, -3.5, 1.05], [-1.75, -3.25, 0.82], [-2.55, -2.95, 0.95]]) {
    const pot = buildAmphora(sc, mats.terracotta, trackGeo);
    pot.position.set(ax, 0, az);
    hGroup.add(pot);
  }
  const stool = addSolid(hGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.55, 0.42, 0.38, 1, 0.02)), mats.timber));
  stool.position.set(-3.1, 0.21, -2.85);
  const bucket = addSolid(hGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.14, 0.32, 10)), mats.timber));
  bucket.position.set(-2.35, 0.16, -5.65);

  // Low rustic fence & dry-stone garden wall beside house
  const fPostGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.08, 0.92, 7));
  const fRailGeo = trackGeo(new RoundedBoxGeometry(2.1, 0.06, 0.05, 1, 0.01));
  for (let i = 0; i < 4; i++) {
    const fx = -5.4 + i * 1.9;
    const fz = -2.1 + i * 0.25;
    const post = addSolid(hGroup, new THREE.Mesh(fPostGeo, mats.timber));
    post.position.set(fx, 0.46, fz);
    if (i < 3) {
      for (const ry of [0.35, 0.68]) {
        const rail = addSolid(hGroup, new THREE.Mesh(fRailGeo, mats.timber));
        rail.position.set(fx + 0.95, ry, fz + 0.125);
        rail.rotation.y = -0.13;
      }
    }
  }

  // --- Big Flat-Topped Boulder at hill.boulder ([2.8, 0.90, -7.35], 8.0 m from bed) ---
  const boulderGroup = new THREE.Group();
  boulderGroup.position.set(HILL_BOULDER[0], 0, HILL_BOULDER[2]);
  const mainSlab = addSolid(boulderGroup, new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.78, 0.90, 0.90, 9)),
    mats.limestone
  ));
  mainSlab.position.y = 0.45;
  mainSlab.scale.set(1.0, 1, 0.92);
  const topCap = addSolid(boulderGroup, new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.74, 0.82, 0.14, 9)),
    mats.limestone
  ));
  topCap.position.y = 0.83;
  topCap.scale.set(1.0, 1, 0.90);
  for (const [sx, sy, sz, sr] of [[0.65, 0.24, 0.52, 0.36], [0.75, 0.20, -0.45, 0.34]]) {
    const skirt = addSolid(boulderGroup, new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(sr, 1)), mats.darkRock));
    skirt.position.set(sx, sy, sz);
    skirt.scale.set(1.15, 0.72, 1.0);
  }
  hGroup.add(boulderGroup);

  // --- 6 m Tall Rocky Crag at hill.crag ([-3.6, 6.0, -9.8]) ---
  const cragGroup = new THREE.Group();
  cragGroup.position.set(HILL_CRAG[0], 0, HILL_CRAG[2]);
  const cragTiers = [
    { rBot: 2.1, rTop: 1.55, h: 2.5, y: 0.95, ox: 0, oz: 0 },
    { rBot: 1.5, rTop: 1.15, h: 2.0, y: 3.1, ox: 0.1, oz: -0.08 },
    { rBot: 1.1, rTop: 0.72, h: 1.6, y: 4.8, ox: -0.05, oz: 0.04 },
    { rBot: 0.72, rTop: 0.62, h: 0.6, y: 5.7, ox: 0, oz: 0 },
  ];
  for (const t of cragTiers) {
    const tier = addSolid(cragGroup, new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(t.rTop, t.rBot, t.h, 8)),
      mats.darkRock
    ));
    tier.position.set(t.ox, t.y, t.oz);
    tier.rotation.y = rand() * 0.8;
  }
  const perchCap = addSolid(cragGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.72, 0.2, 8)), mats.limestone));
  perchCap.position.set(0, 5.90, 0);
  hGroup.add(cragGroup);

  // --- Scattered Limestone Boulders across the hillside ---
  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.55, 1));
  for (const [rx, rz, sx, sy, sz] of [
    [4.2, -2.5, 1.1, 0.7, 0.9],
    [-4.8, 1.8, 1.3, 0.75, 1.1],
    [5.0, -9.5, 1.4, 0.85, 1.2],
    [-1.4, -8.8, 0.9, 0.6, 0.85],
    [1.8, 3.6, 0.75, 0.5, 0.7],
    [-5.8, -8.2, 1.1, 0.8, 1.0],
    [4.6, 2.2, 1.0, 0.65, 0.9],
    [-2.4, 4.2, 0.7, 0.45, 0.65],
  ]) {
    const r = addSolid(hGroup, new THREE.Mesh(rockGeo, mats.limestone));
    r.position.set(rx, sy * 0.28, rz);
    r.scale.set(sx, sy, sz);
    r.rotation.y = rand() * Math.PI;
  }

  // --- Olive Trees around hillside ---
  for (const [tx, tz, ts] of [
    [4.8, -5.0, 1.05],
    [-6.6, -2.6, 1.15],
    [5.8, -0.5, 0.95],
    [-6.8, -7.8, 1.00],
    [1.5, -10.4, 0.90],
    [-7.5, 3.8, 1.10],
  ]) {
    leafCrowns.push(...addOliveTreeTrunk(hGroup, tx, 0, tz, ts, mats, trackGeo, rand));
  }

  grassAreas.push({
    cx: 0, cz: 1.5, rx: 16, rz: 14, count: 650,
    exclude: (x, z) => {
      if (Math.abs(x) < 1.55 && z > -1.1 && z < 0.7) return true; // bed footprint
      if (x > -6.4 && x < -1.8 && z > -6.8 && z < -2.8) return true; // house
      if (Math.hypot(x - HILL_BOULDER[0], z - HILL_BOULDER[2]) < 1.65) return true;
      if (Math.hypot(x - HILL_CRAG[0], z - HILL_CRAG[2]) < 2.3) return true;
      return false;
    },
  });
  stoneAreas.push({
    cx: 0, cz: 0, rx: 15, rz: 13, count: 420,
    exclude: (x, z) => Math.abs(x) < 1.4 && z > -1.0 && z < 0.6,
  });

  parent.add(hGroup);
}

function buildTheaterZone(parent, mats, trackGeo, rand, leafCrowns, trackMat) {
  const [cx, , cz] = ZONE_THEATER;
  const tGroup = new THREE.Group();

  // Hillside ground + coastal bluff + Aegean Sea beyond
  const ground = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(54, 42)), mats.hillGrass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(cx, 0, cz + 6);
  ground.receiveShadow = true;
  tGroup.add(ground);

  const thBluffGeo = trackGeo(new THREE.PlaneGeometry(68, 20, 14, 6));
  thBluffGeo.rotateX(-Math.PI / 2);
  const thBPos = thBluffGeo.attributes.position;
  for (let i = 0; i < thBPos.count; i++) {
    const u = clamp((10 - thBPos.getZ(i)) / 20, 0, 1);
    thBPos.setY(i, -3.5 * ease.inOutSine(u));
  }
  thBluffGeo.computeVertexNormals();
  const thBluff = new THREE.Mesh(thBluffGeo, mats.hillGrass);
  thBluff.position.set(cx, 0, cz - 24);
  thBluff.receiveShadow = true;
  tGroup.add(thBluff);

  const sea = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(140, 100)), mats.seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(cx, -3.2, cz - 72);
  sea.receiveShadow = true;
  tGroup.add(sea);

  const islandGeo = trackGeo(new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
  for (const [ix, iz, sx, sy, sz] of [
    [cx - 26, cz - 82, 22, 6, 13],
    [cx + 22, cz - 88, 25, 7, 14],
    [cx + 2, cz - 98, 18, 4.5, 11],
  ]) {
    const isl = new THREE.Mesh(islandGeo, mats.distantHill);
    isl.position.set(ix, -3.5, iz);
    isl.scale.set(sx, sy, sz);
    tGroup.add(isl);
  }

  // Round limestone orchestra stage floor (top at y = 0.10)
  const stage = addSolid(tGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.8, 6.0, 0.10, 32)), mats.limestone), false, true);
  stage.position.set(cx, 0.05, cz);

  const stageCurb = addSolid(tGroup, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(5.82, 0.11, 8, 36)), mats.warmStone), false, true);
  stageCurb.rotation.x = Math.PI / 2;
  stageCurb.position.set(cx, 0.09, cz);

  // riser walls only (a solid wedge would bury the stage)
  const riserMat = trackMat(mats.darkRock.clone()); riserMat.side = THREE.DoubleSide;
  // 8 concentric semicircular stone seat tiers on +Z side (leaving central aisle open near x=cx, z=11.5)
  const segCount = 14;
  for (let row = 0; row < 8; row++) {
    const r = 6.7 + row * 1.15;
    const h = 0.42 + row * 0.40;
    const arcSpan = Math.PI * 1.06;
    const segLen = (r * arcSpan) / segCount + 0.14;
    const tierGeo = trackGeo(new RoundedBoxGeometry(segLen, 0.44, 0.98, 1, 0.03));

    for (let s = 0; s < segCount; s++) {
      const ang = -arcSpan * 0.5 + ((s + 0.5) / segCount) * arcSpan;
      const sx = cx + Math.sin(ang) * r;
      const sz = cz + Math.cos(ang) * r;
      const block = addSolid(tGroup, new THREE.Mesh(tierGeo, mats.warmStone));
      block.position.set(sx, h - 0.22, sz);
      block.rotation.y = ang;
    }

    // Solid earth/stone backing step under the row
    const backStep = addSolid(tGroup, new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r + 0.55, r + 0.55, Math.max(0.2, h - 0.42), 28, 1, true, -arcSpan * 0.52, arcSpan * 1.04)),
      riserMat
    ), false, true);
    backStep.position.set(cx, (h - 0.42) * 0.5, cz);
  }

  // Low stage building (skene) at z = -7.2 with 3 doorways & 4 Doric columns
  const skeneGroup = new THREE.Group();
  skeneGroup.position.set(cx, 0.10, cz - 7.3);

  const skBase = addSolid(skeneGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(11.4, 0.35, 3.0, 1, 0.03)), mats.warmStone));
  skBase.position.y = 0.175;
  const skBody = addSolid(skeneGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(10.8, 3.2, 2.5, 2, 0.04)), mats.limestone));
  skBody.position.y = 1.95;

  const skCornice = addSolid(skeneGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(11.4, 0.32, 2.9, 1, 0.03)), mats.warmStone));
  skCornice.position.y = 3.68;

  const skRoof = addSolid(skeneGroup, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(7.2, 1.45, 4)), mats.terracotta));
  skRoof.rotation.y = Math.PI / 4;
  skRoof.scale.set(1.22, 1.0, 0.46);
  skRoof.position.y = 4.55;

  // 3 theatrical doorways on front (+Z) face of skene
  for (const dx of [-3.2, 0, 3.2]) {
    const dw = dx === 0 ? 1.35 : 1.05;
    const dh = dx === 0 ? 2.45 : 2.15;
    const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(dw, dh, 0.12)), mats.doorVoidMat);
    door.position.set(dx, 0.35 + dh * 0.5, 1.24);
    const lintel = addSolid(skeneGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(dw + 0.35, 0.22, 0.24, 1, 0.02)), mats.warmStone));
    lintel.position.set(dx, 0.35 + dh + 0.11, 1.28);
    skeneGroup.add(door);
  }

  for (const colX of [-4.6, -1.6, 1.6, 4.6]) {
    const col = buildDoricColumn(3.2, 0.22, mats.limestone, trackGeo);
    col.position.set(colX, 0.35, 1.55);
    skeneGroup.add(col);
  }
  tGroup.add(skeneGroup);

  // Carved stone bench at theater.masks ([93.2, 0.55, -3.6]) with tragic & comic masks
  const benchGroup = new THREE.Group();
  benchGroup.position.set(cx + 3.2, 0.10, cz - 3.6);
  const benchTop = addSolid(benchGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.75, 0.12, 0.56, 1, 0.02)), mats.limestone));
  benchTop.position.y = 0.40;
  for (const bx of [-0.65, 0.65]) {
    const leg = addSolid(benchGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.18, 0.36, 0.48, 1, 0.02)), mats.warmStone));
    leg.position.set(bx, 0.18, 0);
  }

  // Two painted theater masks (tragic & comic) resting upright on the bench
  const maskMat1 = trackMat(new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 0.65 }));
  const maskMat2 = trackMat(new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.65 }));
  for (const [mx, isTragic, mMat] of [[-0.36, true, maskMat1], [0.36, false, maskMat2]]) {
    const mGroup = new THREE.Group();
    const face = addSolid(mGroup, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 12, 10)), mMat));
    face.scale.set(0.88, 1.15, 0.42);
    for (const ex of [-0.055, 0.055]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.026, 8)), mats.doorVoidMat);
      eye.position.set(ex, 0.04, 0.068);
      mGroup.add(eye);
    }
    const mouth = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.045, 0.014, 6, 10, Math.PI)),
      mats.doorVoidMat
    );
    mouth.position.set(0, isTragic ? -0.08 : -0.04, 0.066);
    mouth.rotation.z = isTragic ? 0 : Math.PI;
    mGroup.add(mouth);
    mGroup.position.set(mx, 0.62, 0);
    mGroup.rotation.y = -0.25;
    benchGroup.add(mGroup);
  }
  tGroup.add(benchGroup);

  // Side altar pedestal & 4 bronze tripod braziers flanking stage/skene
  const altar = addSolid(tGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.52, 0.85, 12)), mats.warmStone));
  altar.position.set(cx - 3.8, 0.525, cz - 3.8);

  for (const [ux, uz] of [[cx - 5.4, cz - 5.2], [cx + 5.4, cz - 5.2], [cx - 5.9, cz + 1.2], [cx + 5.9, cz + 1.2]]) {
    const ped = addSolid(tGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.30, 0.72, 10)), mats.warmStone));
    ped.position.set(ux, 0.36, uz);
    const urn = addSolid(tGroup, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.26, 10, 8)), mats.bronzeMat));
    urn.scale.set(1, 0.75, 1);
    urn.position.set(ux, 0.84, uz);
  }

  // Olive & cypress trees flanking theater wings
  for (const [ox, oz, os] of [[cx - 12.0, cz - 4.0, 1.05], [cx + 12.0, cz - 4.0, 1.05]]) {
    leafCrowns.push(...addOliveTreeTrunk(tGroup, ox, 0, oz, os, mats, trackGeo, rand));
  }
  for (const [cyx, cyz] of [[cx - 10.8, cz - 9.5], [cx + 10.8, cz - 9.5]]) {
    const cy = buildCypressTree(mats, trackGeo, 5.4);
    cy.position.set(cyx, 0, cyz);
    tGroup.add(cy);
  }

  parent.add(tGroup);
}

function buildCypressTree(mats, trackGeo, height = 5.6) {
  const g = new THREE.Group();
  const trunk = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.18, 1.4, 8)), mats.oliveBark));
  trunk.position.y = 0.7;
  const tiers = [
    { rBot: 0.72, rTop: 0.52, h: height * 0.35, y: 1.4 + height * 0.15 },
    { rBot: 0.56, rTop: 0.34, h: height * 0.34, y: 1.4 + height * 0.42 },
    { rBot: 0.36, rTop: 0.04, h: height * 0.32, y: 1.4 + height * 0.70 },
  ];
  for (const t of tiers) {
    const cone = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(t.rTop, t.rBot, t.h, 10)), mats.cypressMat));
    cone.position.y = t.y;
  }
  return g;
}

function buildTriremeShip(mats, trackGeo) {
  const g = new THREE.Group();
  const hull = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(9.0, 1.35, 2.3, 2, 0.35)), mats.shipWoodMat));
  hull.position.y = 0.55;
  const prow = addSolid(g, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.65, 2.2, 6)), mats.bronzeMat));
  prow.rotation.z = -Math.PI / 2;
  prow.position.set(5.1, 0.45, 0);
  const stern = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.28, 2.5, 8)), mats.shipWoodMat));
  stern.position.set(-4.3, 1.65, 0);
  stern.rotation.z = 0.35;
  const mast = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.10, 0.14, 6.2, 8)), mats.shipWoodMat));
  mast.position.set(0.2, 3.6, 0);
  const yard = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 4.8, 6)), mats.shipWoodMat));
  yard.rotation.x = Math.PI / 2;
  yard.position.set(0.2, 5.6, 0);
  const sail = addSolid(g, new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, 3.4, 6, 4)), mats.sailMat));
  sail.rotation.y = Math.PI / 2;
  sail.position.set(0.45, 3.9, 0);
  return g;
}

function buildPlainZone(parent, showDust, mats, trackGeo, rand, grassAreas, stoneAreas, disposables) {
  const [cx, , cz] = ZONE_PLAIN;
  const pGroup = new THREE.Group();

  // Flat Marathon dusty plain
  const ground = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(64, 56)), mats.plainDust);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(cx, 0, cz + 4);
  ground.receiveShadow = true;
  pGroup.add(ground);

  // Shoreline & Aegean Sea with dark Greek ships
  const sea = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(140, 100)), mats.seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(cx, -0.35, cz - 72);
  sea.receiveShadow = true;
  pGroup.add(sea);

  for (const [sx, sz, sry] of [
    [cx - 10, cz - 30, 0.25],
    [cx + 2, cz - 34, -0.18],
    [cx + 15, cz - 31, 0.12],
  ]) {
    const ship = buildTriremeShip(mats, trackGeo);
    ship.position.set(sx, -0.35, sz);
    ship.rotation.y = sry;
    pGroup.add(ship);
  }

  // Low surrounding hills
  const hillGeo = trackGeo(new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
  for (const [hx, hz, sx, sy, sz] of [
    [cx - 32, cz - 14, 18, 5.5, 16],
    [cx + 30, cz - 16, 20, 6.0, 16],
    [cx - 16, cz - 86, 26, 7.5, 14],
    [cx + 18, cz - 92, 28, 8.0, 14],
  ]) {
    const h = new THREE.Mesh(hillGeo, mats.distantHill);
    h.position.set(hx, -0.4, hz);
    h.scale.set(sx, sy, sz);
    pGroup.add(h);
  }

  // Battlefield camp dressing: wooden supply cart, spear/shield rack, amphorae, boulders
  const cartBed = addSolid(pGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.1, 0.22, 1.2, 1, 0.02)), mats.timber));
  cartBed.position.set(cx - 5.5, 0.62, cz - 5.5);
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.10, 12));
  wheelGeo.rotateX(Math.PI / 2);
  for (const wz of [-0.66, 0.66]) {
    const w = addSolid(pGroup, new THREE.Mesh(wheelGeo, mats.timber));
    w.position.set(cx - 5.5, 0.42, cz - 5.5 + wz);
  }

  // Spear & bronze shield rack
  const rack = addSolid(pGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.2, 0.10, 0.12, 1, 0.02)), mats.timber));
  rack.position.set(cx + 3.5, 1.15, cz - 5.8);
  for (const rx of [-0.95, 0.95]) {
    const post = addSolid(pGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 1.25, 6)), mats.timber));
    post.position.set(cx + 3.5 + rx, 0.625, cz - 5.8);
  }
  const shieldGeo = trackGeo(new THREE.CylinderGeometry(0.44, 0.44, 0.05, 16));
  shieldGeo.rotateX(Math.PI / 2);
  for (const sx of [-0.5, 0.3]) {
    const sh = addSolid(pGroup, new THREE.Mesh(shieldGeo, mats.bronzeMat));
    sh.position.set(cx + 3.5 + sx, 0.48, cz - 5.55);
    sh.rotation.x = -0.25;
  }

  for (const [ax, az, sc] of [[cx - 3.8, cz - 5.2, 0.95], [cx + 5.4, cz - 4.8, 1.1]]) {
    const pot = buildAmphora(sc, mats.terracotta, trackGeo);
    pot.position.set(ax, 0, az);
    pGroup.add(pot);
  }

  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.48, 1));
  for (const [rx, rz, rs] of [[cx - 7.5, cz - 3.2, 1.1], [cx + 6.5, cz - 3.5, 0.9], [cx - 1.5, cz - 7.5, 1.2]]) {
    const rock = addSolid(pGroup, new THREE.Mesh(rockGeo, mats.darkRock));
    rock.position.set(rx, 0.25 * rs, rz);
    rock.scale.set(rs * 1.3, rs * 0.7, rs);
    rock.rotation.y = rand() * Math.PI;
  }

  grassAreas.push({
    cx, cz, rx: 14, rz: 12, count: 360,
    exclude: (x, z) => Math.abs(z - cz) < 1.6 && x > cx - 7 && x < cx + 7, // keep run track clear
  });
  stoneAreas.push({
    cx, cz, rx: 14, rz: 12, count: 260,
    exclude: () => false,
  });

  let plainDustFx = null;
  let plainPuffFx = null;
  if (showDust) {
    plainDustFx = emitter('dust', {
      count: 90,
      origin: [cx, 0.25, cz],
      spread: [9.5, 1.4, 2.6],
      size: 0.045,
      color: 0xf5dcb0,
      seed: 'greece:plainDust',
    });
    pGroup.add(plainDustFx.object);
    disposables.push(plainDustFx);

    plainPuffFx = emitter('smoke', {
      count: 22,
      origin: [cx - 2.5, 0.16, cz - 0.3],
      spread: [5.5, 1.0, 1.6],
      size: 0.22,
      color: 0xd9be8c,
      seed: 'greece:plainPuffs',
    });
    pGroup.add(plainPuffFx.object);
    disposables.push(plainPuffFx);
  }

  parent.add(pGroup);
  return { plainDustFx, plainPuffFx };
}

function buildTempleZone(parent, showSmoke, mats, trackGeo, disposables) {
  const [cx, , cz] = ZONE_TEMPLE;
  const sGroup = new THREE.Group();

  // Shrine floor + circular mosaic ring
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14, 14)), mats.templeFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0, cz);
  floor.receiveShadow = true;
  sGroup.add(floor);

  const inlay = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.4, 1.75, 28)), mats.goldMat);
  inlay.rotation.x = -Math.PI / 2;
  inlay.position.set(cx, 0.008, cz);
  sGroup.add(inlay);

  // Enclosed dark limestone shrine walls & ceiling (blocks harsh exterior sun)
  const backWall = addSolid(sGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.6, 5.6, 0.4)), mats.templeWall));
  backWall.position.set(cx, 2.8, cz - 6.2);
  const frontWall = addSolid(sGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.6, 5.6, 0.4)), mats.templeWall));
  frontWall.position.set(cx, 2.8, cz + 6.2);
  for (const sx of [-6.6, 6.6]) {
    const sideW = addSolid(sGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 5.6, 12.8)), mats.templeWall));
    sideW.position.set(cx + sx, 2.8, cz);
  }
  const ceiling = addSolid(sGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.6, 0.35, 12.8)), mats.templeWall));
  ceiling.position.set(cx, 5.6, cz);

  // Decorative carved frieze band along back & front walls
  const frieze = addSolid(sGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(11.6, 0.48, 0.16, 1, 0.02)), mats.limestone));
  frieze.position.set(cx, 3.6, cz - 5.95);
  const frontDoorVoid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 3.6, 0.14)), mats.doorVoidMat);
  frontDoorVoid.position.set(cx, 1.8, cz + 5.95);
  sGroup.add(frontDoorVoid);
  for (const fx of [cx - 1.5, cx + 1.5]) {
    const pil = buildDoricColumn(4.2, 0.24, mats.limestone, trackGeo);
    pil.position.set(fx, 0, cz + 5.6);
    sGroup.add(pil);
  }

  // Pale fluted Doric columns flanking the shrine & back wall (visible in temple MCU)
  for (const [colX, colZ] of [
    [cx - 1.65, cz - 4.4],
    [cx + 1.65, cz - 4.4],
    [cx - 3.3, cz - 2.6],
    [cx + 3.3, cz - 2.6],
    [cx - 3.3, cz + 1.4],
    [cx + 3.3, cz + 1.4],
  ]) {
    const col = buildDoricColumn(5.2, 0.28, mats.limestone, trackGeo);
    col.position.set(colX, 0, colZ);
    sGroup.add(col);
  }

  // Carved stone offerings ledge along back wall with 6 distinct offerings
  const ledge = addSolid(sGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(5.6, 0.92, 0.78, 1, 0.03)), mats.limestone));
  ledge.position.set(cx, 0.46, cz - 5.3);

  const offAmp1 = buildAmphora(0.82, mats.terracotta, trackGeo);
  offAmp1.position.set(cx - 1.9, 0.92, cz - 5.25);
  const offAmp2 = buildAmphora(0.68, mats.terracotta, trackGeo);
  offAmp2.position.set(cx + 1.85, 0.92, cz - 5.25);
  sGroup.add(offAmp1, offAmp2);

  const phiale = addSolid(sGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.10, 0.12, 14)), mats.goldMat));
  phiale.position.set(cx - 0.85, 0.98, cz - 5.22);

  const censer = addSolid(sGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.34, 10)), mats.bronzeMat));
  censer.position.set(cx + 0.85, 1.09, cz - 5.22);

  const votive = addSolid(sGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.24, 0.44, 0.20, 2, 0.04)), mats.limestone));
  votive.position.set(cx, 1.14, cz - 5.28);

  const scrollTube = addSolid(sGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 8)), mats.mattressMat));
  scrollTube.rotation.z = Math.PI / 2;
  scrollTube.position.set(cx - 0.35, 0.975, cz - 5.10);

  // Two hanging bronze oil lamps with warm flame glow
  for (const lx of [cx - 1.65, cx + 1.65]) {
    const chain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 2.6, 6)), mats.bronzeMat);
    chain.position.set(lx, 4.1, cz - 3.6);
    const dish = addSolid(sGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.10, 0.12, 10)), mats.bronzeMat));
    dish.position.set(lx, 2.75, cz - 3.6);
    const fl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 8, 6)), mats.flameMat);
    fl.scale.set(0.8, 1.4, 0.8);
    fl.position.set(lx, 2.86, cz - 3.6);
    sGroup.add(chain, fl);
  }

  // Bronze tripod bowl at temple.bowl ([0, 1.05, 90])
  const hearth = addSolid(sGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.64, 0.14, 18)), mats.warmStone));
  hearth.position.set(cx, 0.07, cz);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const leg = addSolid(sGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.042, 0.88, 8)), mats.bronzeMat));
    leg.position.set(cx + Math.cos(a) * 0.28, 0.56, cz + Math.sin(a) * 0.28);
    leg.rotation.z = Math.cos(a) * 0.16;
    leg.rotation.x = -Math.sin(a) * 0.16;
  }

  const bowlOuter = addSolid(sGroup, new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.44, 0.24, 0.24, 18)),
    mats.bronzeMat
  ));
  bowlOuter.position.set(cx, 0.94, cz);

  const bowlRim = addSolid(sGroup, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.43, 0.035, 8, 22)), mats.bronzeMat));
  bowlRim.rotation.x = Math.PI / 2;
  bowlRim.position.set(cx, 1.05, cz);

  const embers = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.32, 0.06, 14)), mats.emberMat);
  embers.position.set(cx, 0.98, cz);
  sGroup.add(embers);

  // Warm firelight from the tripod bowl + cool shrine shadow fill
  const fireLight = new THREE.PointLight(0xff8a30, 14, 14, 1.4);
  fireLight.position.set(cx, 1.42, cz);
  const shrineFill = new THREE.PointLight(0x6d84c0, 3.2, 14, 1.4);
  shrineFill.position.set(cx, 3.8, cz + 2.2);
  sGroup.add(fireLight, shrineFill);

  let templeSmokeFx = null;
  if (showSmoke) {
    templeSmokeFx = emitter('smoke', {
      count: 44,
      origin: [cx + 0.42, 1.12, cz + 0.02],
      spread: [0.16, 1.6, 0.16],
      size: 0.065,
      color: 0x7d746a,
      seed: 'greece:templeSmoke',
    });
    sGroup.add(templeSmokeFx.object);
    disposables.push(templeSmokeFx);
  }

  parent.add(sGroup);
  return { templeSmokeFx };
}

function buildTombZone(parent, mats, trackGeo, rand, grassAreas, stoneAreas) {
  const [cx, , cz] = ZONE_TOMB;
  const bGroup = new THREE.Group();

  // Hilltop plateau + slope + sea below in +Z
  const ground = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(34, 24)), mats.tombGrass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(cx, 0, cz - 2);
  ground.receiveShadow = true;
  bGroup.add(ground);

  const slopeGeo = trackGeo(new THREE.PlaneGeometry(52, 18, 12, 6));
  slopeGeo.rotateX(-Math.PI / 2);
  const sPos = slopeGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const u = clamp((sPos.getZ(i) + 9) / 18, 0, 1);
    sPos.setY(i, -4.2 * ease.inOutSine(u));
  }
  slopeGeo.computeVertexNormals();
  const slope = new THREE.Mesh(slopeGeo, mats.tombGrass);
  slope.position.set(cx, 0, cz + 18);
  slope.receiveShadow = true;
  bGroup.add(slope);

  const sea = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(140, 100)), mats.seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(cx, -3.8, cz + 70);
  sea.receiveShadow = true;
  bGroup.add(sea);

  const islandGeo = trackGeo(new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
  for (const [ix, iz, sx, sy, sz] of [
    [cx - 24, cz + 80, 22, 6, 13],
    [cx + 26, cz + 86, 25, 7, 14],
  ]) {
    const isl = new THREE.Mesh(islandGeo, mats.distantHill);
    isl.position.set(ix, -4.0, iz);
    isl.scale.set(sx, sy, sz);
    bGroup.add(isl);
  }

  // Carved stone stele at [80, 0, 82] (tomb.stone = [80, 1.30, 81.84])
  const steleGroup = new THREE.Group();
  steleGroup.position.set(cx, 0, cz + 2.0);

  const step1 = addSolid(steleGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.55, 0.18, 1.05, 1, 0.02)), mats.warmStone));
  step1.position.y = 0.09;
  const step2 = addSolid(steleGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.22, 0.18, 0.72, 1, 0.02)), mats.warmStone));
  step2.position.y = 0.27;

  const shaft = addSolid(steleGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.96, 1.92, 0.32, 2, 0.03)), mats.limestone));
  shaft.position.y = 1.32;

  const cap = addSolid(steleGroup, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.76, 0.42, 4)), mats.warmStone));
  cap.rotation.y = Math.PI / 4;
  cap.scale.set(1.0, 1.0, 0.48);
  cap.position.y = 2.48;

  // Recessed inscription face on -Z front
  const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 1.15, 0.03)), mats.warmStone);
  panel.position.set(0, 1.32, -0.155);
  steleGroup.add(panel);

  const barGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.035, 0.02));
  for (const ly of [1.62, 1.46, 1.30, 1.14, 0.98]) {
    const line = new THREE.Mesh(barGeo, mats.templeWall);
    line.position.set(0, ly, -0.172);
    steleGroup.add(line);
  }
  bGroup.add(steleGroup);

  // Offerings at stele base + tall cypress tree beside it
  const pot = buildAmphora(0.9, mats.terracotta, trackGeo);
  pot.position.set(cx - 0.95, 0, cz + 1.55);
  bGroup.add(pot);

  const wreath = addSolid(bGroup, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.05, 6, 14)), mats.cypressMat));
  wreath.position.set(cx + 0.15, 0.39, cz + 1.68);
  wreath.rotation.x = -0.35;

  const cypress = buildCypressTree(mats, trackGeo, 6.2);
  cypress.position.set(cx + 2.3, 0, cz + 3.2);
  bGroup.add(cypress);

  const cypress2 = buildCypressTree(mats, trackGeo, 4.8);
  cypress2.position.set(cx - 4.8, 0, cz + 5.8);
  bGroup.add(cypress2);

  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.45, 1));
  for (const [rx, rz, rs] of [[cx - 2.6, cz + 2.8, 1.0], [cx + 3.4, cz + 0.8, 0.85], [cx - 1.8, cz + 6.5, 1.1]]) {
    const r = addSolid(bGroup, new THREE.Mesh(rockGeo, mats.darkRock));
    r.position.set(rx, 0.2 * rs, rz);
    r.scale.set(rs * 1.2, rs * 0.7, rs);
    r.rotation.y = rand() * Math.PI;
  }

  grassAreas.push({
    cx, cz, rx: 10, rz: 10, count: 240,
    exclude: (x, z) => Math.abs(x - cx) < 1.1 && Math.abs(z - (cz + 2.0)) < 0.8,
  });
  stoneAreas.push({
    cx, cz, rx: 10, rz: 10, count: 160,
    exclude: () => false,
  });

  parent.add(bGroup);
}

function buildGlintProp(anchors, trackMat, disposables) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;

  ctx.clearRect(0, 0, size, size);
  const radGrad = ctx.createRadialGradient(cx, cx, 2, cx, cx, cx * 0.65);
  radGrad.addColorStop(0.0, 'rgba(255, 255, 240, 1.0)');
  radGrad.addColorStop(0.22, 'rgba(255, 232, 150, 0.75)');
  radGrad.addColorStop(0.65, 'rgba(255, 200, 90, 0.15)');
  radGrad.addColorStop(1.0, 'rgba(255, 200, 90, 0.0)');
  ctx.fillStyle = radGrad;
  ctx.fillRect(0, 0, size, size);

  // Crisp 4-point primary + 4-point diagonal star rays
  ctx.fillStyle = '#fffef2';
  for (const [rot, rx, ry] of [
    [0, cx * 0.94, cx * 0.075],
    [Math.PI / 2, cx * 0.94, cx * 0.075],
    [Math.PI / 4, cx * 0.48, cx * 0.04],
    [-Math.PI / 4, cx * 0.48, cx * 0.04],
  ]) {
    ctx.save();
    ctx.translate(cx, cx);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  disposables.push(tex);

  const mat = trackMat(new THREE.SpriteMaterial({
    map: tex,
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  }));

  const group = new THREE.Group();
  const sprite = new THREE.Sprite(mat);
  group.add(sprite);
  group.visible = false;

  group.userData.applyAnim = (animList, tRel) => {
    let active = null;
    for (const a of animList || []) {
      if (a?.do === 'flash') {
        const t0 = a.t ?? 0;
        const dur = Math.max(0.05, a.dur ?? 0.35);
        if (tRel >= t0 && tRel <= t0 + dur) {
          active = { a, t0, dur };
        }
      }
    }
    if (!active) {
      group.visible = false;
      mat.opacity = 0;
      return;
    }
    const { a, t0, dur } = active;
    const u = clamp((tRel - t0) / dur, 0, 1);
    const env = u < 0.28
      ? ease.outCubic(u / 0.28)
      : 1 - ease.inOutSine((u - 0.28) / 0.72);
    const pos = resolveAnchor(a.at, anchors, anchors['hill.bed']);
    group.position.set(pos[0], pos[1], pos[2]);
    const span = 0.14 + 0.76 * env;
    sprite.scale.set(span, span, 1);
    mat.rotation = u * 0.55;
    mat.opacity = clamp(env * 1.15, 0, 1);
    group.visible = true;
  };

  return group;
}

function buildInstancedFoliageAndStones(group, leafCrowns, grassAreas, stoneAreas, trackGeo, trackMat, disposables) {
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  // 1. Grass tufts (InstancedMesh with deterministic breeze shader)
  const grassGeo = createGrassTuftGeometry(trackGeo);
  const grassUniforms = { uTime: { value: 0 } };
  const grassMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.0,
  }));
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec4 instOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float hf = clamp(position.y / 0.32, 0.0, 1.0);
      transformed.x += sin(uTime * 1.9 + instOrigin.x * 0.4 + instOrigin.z * 0.3) * 0.045 * hf * hf;
      `
    );
  };

  const grassRand = rng('greece:grassTufts');
  const grassMatrices = [];
  const grassColors = [];
  const grassPalette = [0xc9ab52, 0xb89640, 0x8a994a, 0xd4bd68];

  for (const area of grassAreas) {
    let placed = 0;
    let attempts = 0;
    while (placed < area.count && attempts < area.count * 4) {
      attempts++;
      const gx = area.cx + (grassRand() * 2 - 1) * area.rx;
      const gz = area.cz + (grassRand() * 2 - 1) * area.rz;
      if (area.exclude(gx, gz)) continue;
      dummy.position.set(gx, 0, gz);
      dummy.rotation.set(0, grassRand() * Math.PI * 2, 0);
      dummy.scale.setScalar(0.65 + grassRand() * 0.75);
      dummy.updateMatrix();
      grassMatrices.push(dummy.matrix.clone());
      grassColors.push(grassPalette[Math.floor(grassRand() * grassPalette.length)]);
      placed++;
    }
  }

  const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, grassMatrices.length);
  grassMesh.frustumCulled = false;
  grassMesh.receiveShadow = true;
  for (let i = 0; i < grassMatrices.length; i++) {
    grassMesh.setMatrixAt(i, grassMatrices[i]);
    col.setHex(grassColors[i]);
    grassMesh.setColorAt(i, col);
  }
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  group.add(grassMesh);
  disposables.push(grassMesh);

  // 2. Scattered limestone pebbles / stones (InstancedMesh)
  const stoneGeo = trackGeo(new THREE.DodecahedronGeometry(0.10, 0));
  stoneGeo.scale(1.3, 0.55, 1.0);
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }));
  const stoneRand = rng('greece:stones');
  const stoneMatrices = [];
  const stoneColors = [];
  const stonePalette = [0xd8ceb8, 0xc4b89c, 0xafa187, 0x998b74];

  for (const area of stoneAreas) {
    let placed = 0;
    let attempts = 0;
    while (placed < area.count && attempts < area.count * 4) {
      attempts++;
      const sx = area.cx + (stoneRand() * 2 - 1) * area.rx;
      const sz = area.cz + (stoneRand() * 2 - 1) * area.rz;
      if (area.exclude(sx, sz)) continue;
      dummy.position.set(sx, 0.02, sz);
      dummy.rotation.set(stoneRand() * 0.3, stoneRand() * Math.PI * 2, stoneRand() * 0.3);
      dummy.scale.setScalar(0.55 + stoneRand() * 1.35);
      dummy.updateMatrix();
      stoneMatrices.push(dummy.matrix.clone());
      stoneColors.push(stonePalette[Math.floor(stoneRand() * stonePalette.length)]);
      placed++;
    }
  }

  const stoneMesh = new THREE.InstancedMesh(stoneGeo, stoneMat, stoneMatrices.length);
  stoneMesh.frustumCulled = false;
  stoneMesh.receiveShadow = true;
  for (let i = 0; i < stoneMatrices.length; i++) {
    stoneMesh.setMatrixAt(i, stoneMatrices[i]);
    col.setHex(stoneColors[i]);
    stoneMesh.setColorAt(i, col);
  }
  stoneMesh.instanceMatrix.needsUpdate = true;
  if (stoneMesh.instanceColor) stoneMesh.instanceColor.needsUpdate = true;
  group.add(stoneMesh);
  disposables.push(stoneMesh);

  // 3. Silvery-green olive leaves across all olive tree crowns (InstancedMesh)
  const leafGeo = createOliveLeafClusterGeometry(trackGeo);
  const leafUniforms = { uTime: { value: 0 } };
  const leafMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.82,
    side: THREE.DoubleSide,
  }));
  leafMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = leafUniforms.uTime;
    shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec4 instOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      transformed.y += sin(uTime * 2.2 + instOrigin.x * 1.3 + instOrigin.z * 1.1) * 0.022;
      `
    );
  };

  const leafRand = rng('greece:oliveLeaves');
  const leavesPerCrown = 72;
  const totalLeaves = leafCrowns.length * leavesPerCrown;
  const leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, totalLeaves);
  leafMesh.frustumCulled = false;
  leafMesh.castShadow = true;
  leafMesh.receiveShadow = true;

  const leafPalette = [0x6f824e, 0x869866, 0x5c7040, 0x9aa87a];
  let idx = 0;
  for (const [cx, cy, cz, rad] of leafCrowns) {
    for (let j = 0; j < leavesPerCrown; j++) {
      const u = leafRand() * 2 - 1;
      const th = leafRand() * Math.PI * 2;
      const r = Math.cbrt(leafRand()) * rad;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      dummy.position.set(
        cx + s * Math.cos(th) * r * 1.15,
        cy + u * r * 0.62,
        cz + s * Math.sin(th) * r * 1.15
      );
      dummy.rotation.set(leafRand() * Math.PI, leafRand() * Math.PI * 2, leafRand() * Math.PI);
      dummy.scale.setScalar(0.85 + leafRand() * 0.75);
      dummy.updateMatrix();
      leafMesh.setMatrixAt(idx, dummy.matrix);
      col.setHex(leafPalette[Math.floor(leafRand() * leafPalette.length)]);
      leafMesh.setColorAt(idx, col);
      idx++;
    }
  }
  leafMesh.instanceMatrix.needsUpdate = true;
  if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
  group.add(leafMesh);
  disposables.push(leafMesh);

  return { grassUniforms, leafUniforms };
}

function buildSeaGlints(group, time, trackGeo, trackMat, disposables) {
  const glintColor = time === 'dusk' ? 0xffb878 : (time === 'golden' ? 0xffe4a8 : 0xdcf0ff);
  const glintGeo = trackGeo(new THREE.PlaneGeometry(2.2, 0.36));
  glintGeo.rotateX(-Math.PI / 2);
  const glintMat = trackMat(new THREE.MeshBasicMaterial({
    color: glintColor,
    toneMapped: false,
  }));

  const rand = rng('greece:seaGlints');
  const entries = [];
  const zones = [
    { cx: 0, y: -3.14, z0: -32, z1: -76, w: 54, n: 32 },
    { cx: ZONE_THEATER[0], y: -3.14, z0: -32, z1: -76, w: 54, n: 28 },
    { cx: ZONE_PLAIN[0], y: -0.29, z0: -32, z1: -76, w: 54, n: 28 },
    { cx: ZONE_TOMB[0], y: -3.74, z0: ZONE_TOMB[2] + 30, z1: ZONE_TOMB[2] + 74, w: 54, n: 28 },
  ];

  for (const z of zones) {
    for (let i = 0; i < z.n; i++) {
      entries.push({
        x: z.cx + (rand() - 0.5) * z.w,
        y: z.y,
        z: z.z0 + rand() * (z.z1 - z.z0),
        baseScale: 0.55 + rand() * 0.95,
        phase: rand() * Math.PI * 2,
      });
    }
  }

  const mesh = new THREE.InstancedMesh(glintGeo, glintMat, entries.length);
  mesh.frustumCulled = false;
  group.add(mesh);
  disposables.push(mesh);

  const dummy = new THREE.Object3D();
  function updateGlints(tSec) {
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const pulse = Math.max(0, Math.sin(tSec * 2.5 + e.phase));
      const sx = e.baseScale * (0.4 + 0.9 * pulse);
      dummy.position.set(e.x, e.y, e.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sx, 1, 0.6 + 0.6 * pulse);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  updateGlints(0);
  return updateGlints;
}

export function buildGreece(opts = {}, ctx = {}) {
  const time = opts.time || 'day';
  const clouds = typeof opts.clouds === 'number' ? opts.clouds : 0.3;
  const showDust = Boolean(opts.dust);
  const showSmoke = opts.smoke !== false;

  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };
  const rand = rng('greece:world');

  const anchors = {
    'hill.centre': [0, 0, 0],
    'hill.bed': [...HILL_BED],
    'hill.house': [...HILL_HOUSE],
    'hill.boulder': [...HILL_BOULDER],
    'hill.crag': [...HILL_CRAG],
    'hill.sky': [HILL_BED[0], 30, HILL_BED[2]],
    'hill.ground': [HILL_BED[0], 0.25, HILL_BED[2] + 6.0],

    'theater.centre': [...ZONE_THEATER],
    'theater.stage': [ZONE_THEATER[0], 0.10, ZONE_THEATER[2]],
    'theater.seats': [ZONE_THEATER[0], 2.20, ZONE_THEATER[2] + 11.5],
    'theater.masks': [ZONE_THEATER[0] + 3.2, 0.55, ZONE_THEATER[2] - 3.6],

    'plain.centre': [...ZONE_PLAIN],
    'plain.run0': [ZONE_PLAIN[0] - 4, 0, ZONE_PLAIN[2]],
    'plain.run1': [ZONE_PLAIN[0] + 4, 0, ZONE_PLAIN[2]],

    'temple.centre': [...ZONE_TEMPLE],
    'temple.bowl': [ZONE_TEMPLE[0], 1.05, ZONE_TEMPLE[2]],
    'temple.seer': [ZONE_TEMPLE[0], 0, ZONE_TEMPLE[2] - 1.1],
    'temple.visitor': [ZONE_TEMPLE[0], 0, ZONE_TEMPLE[2] + 1.6],

    'tomb.centre': [...ZONE_TOMB],
    'tomb.stone': [ZONE_TOMB[0], 1.30, ZONE_TOMB[2] + 1.84],
  };

  const mats = createMaterials(time, trackMat);
  const skyUniforms = buildSkyDome(group, time, clouds, trackGeo, trackMat);

  if (time === 'golden') {
    const goldenWarm = new THREE.DirectionalLight(0xffb45a, 0.75);
    goldenWarm.target.position.set(90, 0, 0);
    goldenWarm.position.set(112, 10, -24);
    group.add(goldenWarm, goldenWarm.target);
  }

  const leafCrowns = [];
  const grassAreas = [];
  const stoneAreas = [];

  buildHillZone(group, mats, trackGeo, rand, leafCrowns, grassAreas, stoneAreas);
  buildTheaterZone(group, mats, trackGeo, rand, leafCrowns, trackMat);
  const { plainDustFx, plainPuffFx } = buildPlainZone(group, showDust, mats, trackGeo, rand, grassAreas, stoneAreas, disposables);
  const { templeSmokeFx } = buildTempleZone(group, showSmoke, mats, trackGeo, disposables);
  buildTombZone(group, mats, trackGeo, rand, grassAreas, stoneAreas);

  const { grassUniforms, leafUniforms } = buildInstancedFoliageAndStones(
    group, leafCrowns, grassAreas, stoneAreas, trackGeo, trackMat, disposables
  );
  const updateSeaGlints = buildSeaGlints(group, time, trackGeo, trackMat, disposables);

  // Props: eagle, tortoise, glint, optional crowd
  const eagle = createEagle({ anchors });
  group.add(eagle);
  disposables.push({ dispose: () => eagle.userData?.dispose?.() });

  const tortoise = createTortoise({ anchors });
  group.add(tortoise);
  disposables.push({ dispose: () => tortoise.userData?.dispose?.() });

  const glint = buildGlintProp(anchors, trackMat, disposables);
  group.add(glint);

  const crowd = opts.crowd ? createCrowd(opts.crowd, { anchors }) : null;
  if (crowd) {
    group.add(crowd.group);
    disposables.push(crowd);
  }

  const props = {
    eagle,
    tortoise,
    glint,
  };
  if (crowd) props.crowd = crowd.group;

  const defaultEagleAnim = [{ do: 'perch', at: 'hill.crag' }];
  const defaultTortoiseAnim = [{ do: 'at', pos: TORTOISE_DEFAULT }];

  let lastGlobalFrame = 0;
  let shotOffsetFrames = 0;

  function normalizeCrowdAnims(animList) {
    const list = Array.isArray(animList) ? animList : [];
    const baseBeh = opts.crowd?.behaviour || 'stare';
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a) continue;
      out.push(a);
      if (a.do === 'cheer' && typeof a.dur === 'number' && a.dur > 0) {
        const endT = (a.t ?? 0) + a.dur;
        const hasLaterBeforeEnd = list.some((b, j) => j !== i && (b?.t ?? 0) > (a.t ?? 0) && (b?.t ?? 0) <= endT);
        if (!hasLaterBeforeEnd) {
          out.push({ t: endT, do: baseBeh });
        }
      }
    }
    return out;
  }

  function applyProps(propSpecs, tRel, fps = 30) {
    const fRate = fps || 30;
    const shotOffsetSec = lastGlobalFrame / fRate - tRel;
    shotOffsetFrames = Math.round(shotOffsetSec * fRate);

    const animated = new Set();
    for (const ps of propSpecs || []) {
      if (ps.id === 'crowd' && crowd) {
        crowd.applyAnim(normalizeCrowdAnims(ps.anim), tRel);
        animated.add('crowd');
      } else {
        const target = props[ps.id];
        if (target?.userData?.applyAnim) {
          target.userData.applyAnim(ps.anim, tRel, fRate);
          animated.add(ps.id);
        }
      }
    }

    if (!animated.has('eagle')) eagle.userData.applyAnim?.(defaultEagleAnim, tRel, fRate);
    if (!animated.has('tortoise')) tortoise.userData.applyAnim?.(defaultTortoiseAnim, tRel, fRate);
    if (!animated.has('glint')) glint.userData.applyAnim([], tRel, fRate);
    if (crowd && !animated.has('crowd')) crowd.applyAnim([], tRel);
  }

  function update(tSec, frame) {
    const f = typeof frame === 'number' ? frame : Math.round(tSec * 30);
    const t = f / 30;
    lastGlobalFrame = f;

    skyUniforms.uTime.value = t;
    grassUniforms.uTime.value = t;
    leafUniforms.uTime.value = t;
    updateSeaGlints(t);

    if (plainDustFx) plainDustFx.update(f);
    if (plainPuffFx) plainPuffFx.update(f);
    if (templeSmokeFx) templeSmokeFx.update(f);
    if (crowd) crowd.update(Math.max(0, f - shotOffsetFrames));
  }

  applyProps([], 0, 30);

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
