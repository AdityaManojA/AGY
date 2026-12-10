import * as THREE from 'three';
import { clamp, rng } from '../core/time.js';
import { createGroundMaterial } from '../materials/ground.js';

export const CLUTTER_KINDS = [
  'stones', 'clods', 'pebbles', 'grass', 'wheat',
  'flowers', 'planks', 'debris', 'leaves',
];

export const PROP_KINDS = [
  'pins', 'crates', 'barrels', 'sandbags', 'lanterns', 'rocks-big', 'turnip',
];

const _m4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scl = new THREE.Vector3();
const _col = new THREE.Color();

function mergeGeos(geoms, trackGeo) {
  let totalVerts = 0;
  const parts = geoms.map((g) => {
    const ni = g.index ? g.toNonIndexed() : g;
    ni.computeVertexNormals();
    totalVerts += ni.attributes.position.count;
    return ni;
  });

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  let off = 0;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i].attributes.position;
    const n = parts[i].attributes.normal;
    positions.set(p.array, off);
    normals.set(n.array, off);
    off += p.count * 3;
    if (parts[i] !== geoms[i]) parts[i].dispose();
    geoms[i].dispose();
  }

  const out = trackGeo(new THREE.BufferGeometry());
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return out;
}

function jitterGeo(geo, seedStr, amp, scaleY = 1, flatBottom = false) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  geo.dispose();
  const pos = g.attributes.position;
  const rand = rng(seedStr);
  const map = new Map();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    let off = map.get(k);
    if (!off) {
      off = [1 + (rand() - 0.5) * amp, 1 + (rand() - 0.5) * amp, 1 + (rand() - 0.5) * amp];
      map.set(k, off);
    }
    let ny = y * scaleY * off[1];
    if (flatBottom && ny < 0) ny *= 0.35;
    pos.setXYZ(i, x * off[0], ny, z * off[2]);
  }
  g.computeVertexNormals();
  return g;
}

function makeGroundDisc(cx, cz, radius, y, kind, seed, trackGeo, disposables) {
  const rand = rng(`dress:disc:${seed}`);
  const segs = 56;
  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;
  const shape = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const wobble = 0.94 + 0.06 * Math.sin(3 * a + p1) * Math.cos(5 * a + p2);
    const r = radius * wobble;
    const vx = Math.cos(a) * r;
    const vy = Math.sin(a) * r;
    if (i === 0) shape.moveTo(vx, vy);
    else shape.lineTo(vx, vy);
  }
  const geo = trackGeo(new THREE.ShapeGeometry(shape));
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  const tileM = kind === 'cobble' ? 2.8 : 5.5;
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) + cx) / tileM;
    uvs[i * 2 + 1] = (pos.getZ(i) + cz) / tileM;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  const mat = createGroundMaterial(kind, seed, disposables);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(cx, y, cz);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}

function makeGrassGeo(trackGeo) {
  const blades = [
    { x: 0.0, z: 0.0, rx: 0.08, rz: -0.06, h: 0.30, w: 0.022 },
    { x: 0.03, z: 0.02, rx: 0.24, rz: -0.22, h: 0.25, w: 0.020 },
    { x: -0.03, z: 0.02, rx: 0.20, rz: 0.26, h: 0.27, w: 0.021 },
    { x: 0.02, z: -0.03, rx: -0.25, rz: -0.18, h: 0.24, w: 0.019 },
    { x: -0.03, z: -0.02, rx: -0.22, rz: 0.24, h: 0.26, w: 0.020 },
    { x: 0.04, z: 0.0, rx: 0.05, rz: -0.34, h: 0.21, w: 0.018 },
    { x: -0.01, z: 0.04, rx: 0.32, rz: 0.06, h: 0.22, w: 0.018 },
  ];
  return mergeGeos(blades.map((b) => {
    const c = new THREE.ConeGeometry(b.w, b.h, 3, 1);
    c.translate(0, b.h * 0.5, 0);
    c.rotateX(b.rx);
    c.rotateZ(b.rz);
    c.translate(b.x, 0, b.z);
    return c;
  }), trackGeo);
}

function makeWheatGeo(trackGeo) {
  const stalks = [
    { x: 0.0, z: 0.0, rx: 0.06, rz: -0.05, h: 0.88 },
    { x: 0.07, z: 0.05, rx: 0.14, rz: -0.12, h: 0.80 },
    { x: -0.07, z: 0.05, rx: 0.11, rz: 0.15, h: 0.84 },
    { x: 0.05, z: -0.07, rx: -0.15, rz: -0.10, h: 0.76 },
    { x: -0.06, z: -0.06, rx: -0.12, rz: 0.14, h: 0.82 },
  ];
  const parts = [];
  for (const s of stalks) {
    const stem = new THREE.ConeGeometry(0.018, s.h, 3, 1);
    stem.translate(0, s.h * 0.5, 0);
    stem.rotateX(s.rx);
    stem.rotateZ(s.rz);
    stem.translate(s.x, 0, s.z);
    parts.push(stem);

    const ear = new THREE.CylinderGeometry(0.018, 0.028, 0.18, 4);
    ear.translate(0, s.h * 0.88, 0);
    ear.rotateX(s.rx);
    ear.rotateZ(s.rz);
    ear.translate(s.x, 0, s.z);
    parts.push(ear);
  }
  return mergeGeos(parts, trackGeo);
}

function makeFlowerGeos(trackGeo) {
  const stems = [
    { x: 0.0, z: 0.0, rx: 0.08, rz: -0.08, h: 0.28 },
    { x: 0.04, z: 0.03, rx: 0.22, rz: -0.18, h: 0.24 },
    { x: -0.04, z: -0.02, rx: -0.18, rz: 0.22, h: 0.25 },
  ];
  const stemParts = [];
  const headParts = [];
  for (const s of stems) {
    const st = new THREE.CylinderGeometry(0.008, 0.012, s.h, 4);
    st.translate(0, s.h * 0.5, 0);
    st.rotateX(s.rx);
    st.rotateZ(s.rz);
    st.translate(s.x, 0, s.z);
    stemParts.push(st);

    const hd = new THREE.CylinderGeometry(0.048, 0.016, 0.032, 6);
    hd.translate(0, s.h, 0);
    hd.rotateX(s.rx);
    hd.rotateZ(s.rz);
    hd.translate(s.x, 0, s.z);
    headParts.push(hd);
  }
  return {
    stemGeo: mergeGeos(stemParts, trackGeo),
    headGeo: mergeGeos(headParts, trackGeo),
  };
}

function makeLeafGeo(trackGeo) {
  const pos = new Float32Array([
    0, 0.01, -0.06, -0.035, 0.018, 0, 0, 0.008, 0.06,
    0, 0.01, -0.06, 0, 0.008, 0.06, 0.035, 0.018, 0,
  ]);
  const geo = trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

function makePinMaterial(trackMat) {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#f3eee2';
  g.fillRect(0, 0, 8, 64);
  g.fillStyle = '#c82828';
  g.fillRect(0, 15, 8, 4);
  g.fillRect(0, 22, 8, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  trackMat(tex);
  return trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.38, metalness: 0.02 }));
}

function makePinGeo(trackGeo) {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.070, 0.12),
    new THREE.Vector2(0.066, 0.19),
    new THREE.Vector2(0.028, 0.29),
    new THREE.Vector2(0.042, 0.36),
    new THREE.Vector2(0.036, 0.405),
    new THREE.Vector2(0.0, 0.42),
  ];
  return trackGeo(new THREE.LatheGeometry(pts, 10));
}

function makeSandbagGeo(trackGeo) {
  const g = new THREE.BoxGeometry(0.56, 0.17, 0.32, 3, 2, 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = Math.abs(x) / 0.28;
    const nz = Math.abs(z) / 0.16;
    const pinch = 1 - 0.35 * nx * nx;
    y = y * pinch + (y > 0 ? 0.025 * (1 - nx * nx) * (1 - nz * nz) : 0);
    z *= 1 - 0.18 * nx * nx;
    pos.setXYZ(i, x, y + 0.085, z);
  }
  const ni = g.toNonIndexed();
  g.dispose();
  ni.computeVertexNormals();
  return trackGeo(ni);
}

function makeLanternGeos(trackGeo) {
  const frameParts = [];
  const base = new THREE.CylinderGeometry(0.095, 0.11, 0.035, 6);
  base.translate(0, 0.0175, 0);
  frameParts.push(base);
  const cap = new THREE.ConeGeometry(0.115, 0.08, 6);
  cap.translate(0, 0.30, 0);
  frameParts.push(cap);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const post = new THREE.CylinderGeometry(0.01, 0.01, 0.23, 4);
    post.translate(Math.cos(a) * 0.075, 0.15, Math.sin(a) * 0.075);
    frameParts.push(post);
  }
  const core = trackGeo(new THREE.CylinderGeometry(0.055, 0.048, 0.17, 6));
  core.translate(0, 0.15, 0);
  return { frameGeo: mergeGeos(frameParts, trackGeo), coreGeo: core };
}

function makeCrateGeos(trackGeo) {
  const body = trackGeo(new THREE.BoxGeometry(0.52, 0.44, 0.52));
  body.translate(0, 0.22, 0);
  const trimParts = [];
  for (const sx of [-0.24, 0.24]) {
    for (const sz of [-0.24, 0.24]) {
      const p = new THREE.BoxGeometry(0.07, 0.46, 0.07);
      p.translate(sx, 0.23, sz);
      trimParts.push(p);
    }
  }
  for (const ty of [0.04, 0.42]) {
    for (const sz of [-0.24, 0.24]) {
      const b = new THREE.BoxGeometry(0.56, 0.06, 0.07);
      b.translate(0, ty, sz);
      trimParts.push(b);
    }
    for (const sx of [-0.24, 0.24]) {
      const b = new THREE.BoxGeometry(0.07, 0.06, 0.56);
      b.translate(sx, ty, 0);
      trimParts.push(b);
    }
  }
  return { bodyGeo: body, trimGeo: mergeGeos(trimParts, trackGeo) };
}

function makeBarrelGeos(trackGeo) {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.21, 0.0),
    new THREE.Vector2(0.255, 0.22),
    new THREE.Vector2(0.265, 0.36),
    new THREE.Vector2(0.255, 0.50),
    new THREE.Vector2(0.21, 0.72),
    new THREE.Vector2(0.0, 0.72),
  ];
  const body = trackGeo(new THREE.LatheGeometry(pts, 10));
  const hoopParts = [];
  for (const hy of [0.16, 0.56]) {
    const hoop = new THREE.CylinderGeometry(0.256, 0.256, 0.045, 10, 1, true);
    hoop.translate(0, hy, 0);
    hoopParts.push(hoop);
  }
  return { bodyGeo: body, hoopGeo: mergeGeos(hoopParts, trackGeo) };
}

function makeTurnipGeos(trackGeo) {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.011, 0.024),
    new THREE.Vector2(0.025, 0.046),
    new THREE.Vector2(0.062, 0.072),
    new THREE.Vector2(0.084, 0.108),
    new THREE.Vector2(0.078, 0.134),
    new THREE.Vector2(0.052, 0.158),
    new THREE.Vector2(0.018, 0.172),
    new THREE.Vector2(0.0, 0.175),
  ];
  const raw = new THREE.LatheGeometry(pts, 10);
  const bodyGeo = trackGeo(raw.toNonIndexed());
  raw.dispose();
  bodyGeo.computeVertexNormals();

  const pos = bodyGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cRoot = new THREE.Color(0xe8dec2);
  const cWhite = new THREE.Color(0xf6f1e4);
  const cMid = new THREE.Color(0xb364a8);
  const cPurple = new THREE.Color(0x7d297a);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const col = y < 0.048 ? cRoot : y < 0.125 ? cWhite : y < 0.138 ? cMid : cPurple;
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  bodyGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const leafSpecs = [
    { yaw: 0.2, tilt: 0.16, len: 1.0 },
    { yaw: 0.38, tilt: 0.48, len: 0.88 },
    { yaw: 0.38 + Math.PI * 0.5, tilt: 0.58, len: 0.94 },
    { yaw: 0.38 + Math.PI, tilt: 0.46, len: 0.86 },
    { yaw: 0.38 + Math.PI * 1.5, tilt: 0.56, len: 0.92 },
  ];
  const leafParts = [];
  for (const lf of leafSpecs) {
    const stem = new THREE.CylinderGeometry(0.004, 0.006, 0.028 * lf.len, 4);
    stem.translate(0, 0.014 * lf.len, 0);
    stem.rotateZ(lf.tilt);
    stem.rotateY(lf.yaw);
    stem.translate(0, 0.165, 0);
    leafParts.push(stem);

    const blade = new THREE.OctahedronGeometry(1, 0);
    blade.scale(0.022 * lf.len, 0.038 * lf.len, 0.007);
    blade.translate(0, 0.056 * lf.len, 0);
    blade.rotateZ(lf.tilt);
    blade.rotateY(lf.yaw);
    blade.translate(0, 0.165, 0);
    leafParts.push(blade);
  }
  return { bodyGeo, leavesGeo: mergeGeos(leafParts, trackGeo) };
}

function buildClutterMesh(geo, mat, placements, rand, palette, castShadow, side = THREE.FrontSide) {
  if (side === THREE.DoubleSide) mat.side = THREE.DoubleSide;
  const inst = new THREE.InstancedMesh(geo, mat, placements.length);
  inst.frustumCulled = false;
  inst.castShadow = castShadow;
  inst.receiveShadow = true;
  for (let i = 0; i < placements.length; i++) {
    const p = placements[i];
    _pos.set(p.x, p.y, p.z);
    _euler.set(p.rx, p.ry, p.rz);
    _quat.setFromEuler(_euler);
    _scl.set(p.sx, p.sy, p.sz);
    _m4.compose(_pos, _quat, _scl);
    inst.setMatrixAt(i, _m4);
    _col.setHex(palette[Math.floor(rand() * palette.length)]);
    _col.offsetHSL((rand() - 0.5) * 0.02, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.05);
    inst.setColorAt(i, _col);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return inst;
}

const CLUTTER_SPECS = {
  stones: {
    baseCount: 225,
    height: 0.08,
    palette: [0xd6cbb8, 0x8c8a84, 0x6b6e72, 0xb89974],
    cast: true,
    yOff: 0.02,
    tilt: 0.3,
    sMin: 0.65,
    sMax: 1.65,
  },
  clods: {
    baseCount: 255,
    height: 0.075,
    palette: [0x6b4428, 0x825534, 0x54341e, 0x9a6c44, 0xb88a58],
    cast: true,
    yOff: 0.015,
    tilt: 0.35,
    sMin: 0.6,
    sMax: 1.55,
  },
  pebbles: {
    baseCount: 390,
    height: 0.03,
    palette: [0xe0d8c8, 0xbfa686, 0x4f4c48, 0x9e6b4a],
    cast: false,
    yOff: 0.008,
    tilt: 0.2,
    sMin: 0.6,
    sMax: 1.5,
  },
  grass: {
    baseCount: 255,
    height: 0.30,
    palette: [0x4f7d32, 0x6ba13b, 0x8fa342, 0x3b6326],
    cast: true,
    yOff: 0.0,
    tilt: 0.08,
    sMin: 0.75,
    sMax: 1.4,
  },
  wheat: {
    baseCount: 195,
    height: 0.90,
    palette: [0xd9a841, 0xe6c367, 0xc28d32, 0xedd082],
    cast: true,
    yOff: 0.0,
    tilt: 0.08,
    sMin: 0.85,
    sMax: 1.25,
  },
  flowers: {
    baseCount: 150,
    height: 0.30,
    palette: [0xd92b28, 0xe83d2e, 0x2e6be6, 0x4082f0, 0xf0c430],
    stemPalette: [0x487830, 0x5c8c38, 0x3a6326],
    cast: false,
    yOff: 0.0,
    tilt: 0.1,
    sMin: 0.8,
    sMax: 1.25,
  },
  planks: {
    baseCount: 36,
    height: 0.045,
    palette: [0x8f643c, 0x6e4a2b, 0xa88762, 0x4f3622],
    cast: true,
    yOff: 0.02,
    tilt: 0.06,
    sMin: 0.8,
    sMax: 1.35,
  },
  debris: {
    baseCount: 85,
    height: 0.04,
    palette: [0x9e7348, 0x785232, 0xb89468, 0x593d26],
    cast: false,
    yOff: 0.015,
    tilt: 0.12,
    sMin: 0.7,
    sMax: 1.35,
  },
  leaves: {
    baseCount: 240,
    height: 0.025,
    palette: [0xc9842e, 0xa64b28, 0x7a8738, 0xd9ad3b],
    cast: false,
    yOff: 0.005,
    tilt: 0.18,
    sMin: 0.75,
    sMax: 1.4,
    doubleSide: true,
  },
};

function makeClutterGeos(trackGeo) {
  const plank = trackGeo(new THREE.BoxGeometry(0.82, 0.042, 0.17));
  const debris = mergeGeos([
    new THREE.BoxGeometry(0.32, 0.03, 0.085),
    new THREE.BoxGeometry(0.24, 0.018, 0.032).rotateY(0.5).translate(0.1, 0.015, 0.04),
  ], trackGeo);
  const { stemGeo, headGeo } = makeFlowerGeos(trackGeo);
  return {
    stones: trackGeo(jitterGeo(new THREE.IcosahedronGeometry(0.105, 0), 'dress:stone', 0.36, 0.65, true)),
    clods: trackGeo(jitterGeo(new THREE.DodecahedronGeometry(0.085, 0), 'dress:clod', 0.42, 0.72, true)),
    pebbles: trackGeo(jitterGeo(new THREE.DodecahedronGeometry(0.044, 0), 'dress:peb', 0.28, 0.48, true)),
    grass: makeGrassGeo(trackGeo),
    wheat: makeWheatGeo(trackGeo),
    flowersStem: stemGeo,
    flowersHead: headGeo,
    planks: plank,
    debris,
    leaves: makeLeafGeo(trackGeo),
  };
}

function scatterProps(group, propSpecs, surfaceY, defaultArea, isClear, rand, trackGeo, trackMat) {
  const occupied = [];
  const lanternLights = [];
  const flatMat = (rough = 0.85, metal = 0.0) => trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: rough,
    metalness: metal,
    flatShading: true,
  }));

  for (let pi = 0; pi < propSpecs.length; pi++) {
    const pSpec = propSpecs[pi];
    if (!pSpec || !PROP_KINDS.includes(pSpec.kind)) {
      throw new Error(`src/sets/dress.js: unknown prop kind "${pSpec?.kind}". Expected one of: ${PROP_KINDS.join(', ')}`);
    }
    if (pSpec.count !== undefined && Number(pSpec.count) <= 0) continue;
    const hasPos = Array.isArray(pSpec.pos) && pSpec.pos.length >= 3;
    const explicitScale = typeof pSpec.scale === 'number' && Number.isFinite(pSpec.scale)
      ? Math.max(0.05, pSpec.scale)
      : null;
    const minSpace = pSpec.kind === 'pins' ? 0.24
      : pSpec.kind === 'rocks-big' ? 0.95
        : pSpec.kind === 'turnip' ? 0.5
          : 0.65;

    const pts = [];
    if (hasPos) {
      const px = Number(pSpec.pos[0]) || 0;
      const py = Number.isFinite(Number(pSpec.pos[1])) ? Number(pSpec.pos[1]) : surfaceY;
      const pz = Number(pSpec.pos[2]) || 0;
      const pt = { x: px, y: py, z: pz, r: minSpace * (explicitScale ?? 1), explicit: true };
      occupied.push(pt);
      pts.push(pt);
    } else {
      const count = Math.max(1, Math.round(pSpec.count ?? 5));
      const pArea = Array.isArray(pSpec.area) && pSpec.area.length >= 3 ? pSpec.area : defaultArea;
      const [ax, az, ar] = [Number(pArea[0]) || 0, Number(pArea[1]) || 0, Math.max(0.4, Number(pArea[2]) || 2)];
      for (let i = 0; i < count; i++) {
        let chosen = null;
        for (let att = 0; att < 24; att++) {
          const ang = rand() * Math.PI * 2;
          const rad = Math.sqrt(rand()) * ar;
          const x = ax + Math.cos(ang) * rad;
          const z = az + Math.sin(ang) * rad;
          if (!isClear(x, z, minSpace * 0.6)) continue;
          const hitsOther = occupied.some((o) => Math.hypot(x - o.x, z - o.z) < Math.max(minSpace, o.r));
          if (!hitsOther) {
            chosen = { x, y: surfaceY, z, r: minSpace, explicit: false };
            break;
          }
        }
        if (chosen) {
          occupied.push(chosen);
          pts.push(chosen);
        }
      }
    }
    if (pts.length === 0) continue;

    if (pSpec.kind === 'pins') {
      const inst = new THREE.InstancedMesh(makePinGeo(trackGeo), makePinMaterial(trackMat), pts.length);
      inst.frustumCulled = false;
      inst.castShadow = inst.receiveShadow = true;
      pts.forEach((p, idx) => {
        const tipped = pts.length >= 3 && idx === pts.length - 1;
        _pos.set(p.x, p.y + (tipped ? 0.065 : 0), p.z);
        _euler.set(
          tipped ? 0 : (p.explicit ? 0 : (rand() - 0.5) * 0.1),
          p.explicit ? (Number(pSpec.rotY) || 0) : rand() * Math.PI * 2,
          tipped ? Math.PI * 0.48 : (p.explicit ? 0 : (rand() - 0.5) * 0.1)
        );
        _quat.setFromEuler(_euler);
        _scl.setScalar(explicitScale ?? (0.92 + rand() * 0.18));
        _m4.compose(_pos, _quat, _scl);
        inst.setMatrixAt(idx, _m4);
      });
      inst.instanceMatrix.needsUpdate = true;
      group.add(inst);
    } else if (pSpec.kind === 'crates') {
      const { bodyGeo, trimGeo } = makeCrateGeos(trackGeo);
      const mats = [flatMat(0.84), flatMat(0.88)];
      const bodyInst = new THREE.InstancedMesh(bodyGeo, mats[0], pts.length);
      const trimInst = new THREE.InstancedMesh(trimGeo, mats[1], pts.length);
      bodyInst.frustumCulled = trimInst.frustumCulled = false;
      bodyInst.castShadow = bodyInst.receiveShadow = trimInst.castShadow = trimInst.receiveShadow = true;
      pts.forEach((p, idx) => {
        _pos.set(p.x, p.y, p.z);
        _euler.set(0, p.explicit ? (Number(pSpec.rotY) || 0) : rand() * Math.PI * 2, 0);
        _quat.setFromEuler(_euler);
        _scl.setScalar(explicitScale ?? (0.85 + rand() * 0.35));
        _m4.compose(_pos, _quat, _scl);
        bodyInst.setMatrixAt(idx, _m4);
        trimInst.setMatrixAt(idx, _m4);
        bodyInst.setColorAt(idx, _col.setHex(p.explicit ? 0x99663a : (rand() > 0.5 ? 0x99663a : 0x84552f)));
        trimInst.setColorAt(idx, _col.setHex(0x57371d));
      });
      bodyInst.instanceMatrix.needsUpdate = trimInst.instanceMatrix.needsUpdate = true;
      if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
      if (trimInst.instanceColor) trimInst.instanceColor.needsUpdate = true;
      group.add(bodyInst, trimInst);
    } else if (pSpec.kind === 'barrels') {
      const { bodyGeo, hoopGeo } = makeBarrelGeos(trackGeo);
      const bodyInst = new THREE.InstancedMesh(bodyGeo, flatMat(0.84), pts.length);
      const hoopInst = new THREE.InstancedMesh(hoopGeo, flatMat(0.42, 0.55), pts.length);
      bodyInst.frustumCulled = hoopInst.frustumCulled = false;
      bodyInst.castShadow = bodyInst.receiveShadow = hoopInst.castShadow = hoopInst.receiveShadow = true;
      pts.forEach((p, idx) => {
        _pos.set(p.x, p.y, p.z);
        _euler.set(
          p.explicit ? 0 : (rand() - 0.5) * 0.06,
          p.explicit ? (Number(pSpec.rotY) || 0) : rand() * Math.PI * 2,
          p.explicit ? 0 : (rand() - 0.5) * 0.06
        );
        _quat.setFromEuler(_euler);
        _scl.setScalar(explicitScale ?? (0.9 + rand() * 0.22));
        _m4.compose(_pos, _quat, _scl);
        bodyInst.setMatrixAt(idx, _m4);
        hoopInst.setMatrixAt(idx, _m4);
        bodyInst.setColorAt(idx, _col.setHex(p.explicit ? 0x7a4e28 : (rand() > 0.5 ? 0x7a4e28 : 0x663f1e)));
        hoopInst.setColorAt(idx, _col.setHex(0x2b2f36));
      });
      bodyInst.instanceMatrix.needsUpdate = hoopInst.instanceMatrix.needsUpdate = true;
      if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
      if (hoopInst.instanceColor) hoopInst.instanceColor.needsUpdate = true;
      group.add(bodyInst, hoopInst);
    } else if (pSpec.kind === 'sandbags') {
      const inst = new THREE.InstancedMesh(makeSandbagGeo(trackGeo), flatMat(0.92), pts.length);
      inst.frustumCulled = false;
      inst.castShadow = inst.receiveShadow = true;
      const bagPal = [0xb8a47c, 0xa39069, 0xc2b088, 0x94825e];
      pts.forEach((p, idx) => {
        _pos.set(p.x, p.y, p.z);
        _euler.set(
          p.explicit ? 0 : (rand() - 0.5) * 0.08,
          p.explicit ? (Number(pSpec.rotY) || 0) : rand() * Math.PI * 2,
          p.explicit ? 0 : (rand() - 0.5) * 0.08
        );
        _quat.setFromEuler(_euler);
        _scl.setScalar(explicitScale ?? (0.9 + rand() * 0.25));
        _m4.compose(_pos, _quat, _scl);
        inst.setMatrixAt(idx, _m4);
        inst.setColorAt(idx, _col.setHex(p.explicit ? bagPal[0] : bagPal[Math.floor(rand() * bagPal.length)]));
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      group.add(inst);
    } else if (pSpec.kind === 'lanterns') {
      const { frameGeo, coreGeo } = makeLanternGeos(trackGeo);
      const frameInst = new THREE.InstancedMesh(frameGeo, flatMat(0.45, 0.5), pts.length);
      const glowMat = trackMat(new THREE.MeshStandardMaterial({
        color: 0xffd278,
        emissive: 0xff9d2e,
        emissiveIntensity: 1.5,
        roughness: 0.3,
        toneMapped: false,
      }));
      const coreInst = new THREE.InstancedMesh(coreGeo, glowMat, pts.length);
      frameInst.frustumCulled = coreInst.frustumCulled = false;
      frameInst.castShadow = frameInst.receiveShadow = true;
      pts.forEach((p, idx) => {
        const sc = explicitScale ?? (p.explicit ? 1.0 : (0.95 + rand() * 0.15));
        _pos.set(p.x, p.y, p.z);
        _euler.set(0, p.explicit ? (Number(pSpec.rotY) || 0.25) : rand() * Math.PI * 2, 0);
        _quat.setFromEuler(_euler);
        _scl.setScalar(sc);
        _m4.compose(_pos, _quat, _scl);
        frameInst.setMatrixAt(idx, _m4);
        coreInst.setMatrixAt(idx, _m4);
        frameInst.setColorAt(idx, _col.setHex(0x23272e));
        if (lanternLights.length < 2) {
          const pt = new THREE.PointLight(0xffa83c, 1.4, 3.2, 1.6);
          pt.position.set(p.x, p.y + 0.24 * sc, p.z);
          group.add(pt);
          lanternLights.push(pt);
        }
      });
      frameInst.instanceMatrix.needsUpdate = coreInst.instanceMatrix.needsUpdate = true;
      if (frameInst.instanceColor) frameInst.instanceColor.needsUpdate = true;
      group.add(frameInst, coreInst);
    } else if (pSpec.kind === 'rocks-big') {
      const geo = trackGeo(jitterGeo(new THREE.DodecahedronGeometry(0.48, 1), 'dress:rockbig', 0.32, 0.68, true));
      const inst = new THREE.InstancedMesh(geo, flatMat(0.9), pts.length);
      inst.frustumCulled = false;
      inst.castShadow = inst.receiveShadow = true;
      const pal = [0x7d756b, 0x948877, 0x665f57, 0x8c6d56];
      pts.forEach((p, idx) => {
        const sc = explicitScale ?? (0.72 + rand() * 0.68);
        _pos.set(p.x, p.y + 0.14 * sc, p.z);
        _euler.set(
          p.explicit ? 0 : (rand() - 0.5) * 0.25,
          p.explicit ? (Number(pSpec.rotY) || 0) : rand() * Math.PI * 2,
          p.explicit ? 0 : (rand() - 0.5) * 0.25
        );
        _quat.setFromEuler(_euler);
        _scl.set(
          p.explicit ? sc : sc * (0.9 + rand() * 0.3),
          p.explicit ? sc : sc * (0.75 + rand() * 0.35),
          p.explicit ? sc : sc * (0.9 + rand() * 0.3)
        );
        _m4.compose(_pos, _quat, _scl);
        inst.setMatrixAt(idx, _m4);
        inst.setColorAt(idx, _col.setHex(p.explicit ? pal[0] : pal[Math.floor(rand() * pal.length)]));
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      group.add(inst);
    } else if (pSpec.kind === 'turnip') {
      const { bodyGeo, leavesGeo } = makeTurnipGeos(trackGeo);
      const bodyMat = trackMat(new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: 0.72,
        metalness: 0.0,
        flatShading: true,
      }));
      const leavesMat = trackMat(new THREE.MeshStandardMaterial({
        color: 0x3c9433,
        roughness: 0.76,
        metalness: 0.0,
        flatShading: true,
      }));
      const bodyInst = new THREE.InstancedMesh(bodyGeo, bodyMat, pts.length);
      const leavesInst = new THREE.InstancedMesh(leavesGeo, leavesMat, pts.length);
      bodyInst.frustumCulled = leavesInst.frustumCulled = false;
      bodyInst.castShadow = bodyInst.receiveShadow = leavesInst.castShadow = leavesInst.receiveShadow = true;
      pts.forEach((p, idx) => {
        const sc = explicitScale ?? 1.0;
        const ry = p.explicit ? (Number(pSpec.rotY) || 0.35) : rand() * Math.PI * 2;
        _pos.set(p.x, p.y, p.z);
        _euler.set(0, ry, 0);
        _quat.setFromEuler(_euler);
        _scl.setScalar(sc);
        _m4.compose(_pos, _quat, _scl);
        bodyInst.setMatrixAt(idx, _m4);
        leavesInst.setMatrixAt(idx, _m4);
      });
      bodyInst.instanceMatrix.needsUpdate = leavesInst.instanceMatrix.needsUpdate = true;
      group.add(bodyInst, leavesInst);
    }
  }
}

export function dressSet(root, spec, seed = 'dress') {
  if (!root || typeof root.add !== 'function') {
    throw new Error('src/sets/dress.js: root must be a THREE.Object3D');
  }
  if (!spec || typeof spec !== 'object') {
    return { group: null, dispose() {} };
  }

  const group = new THREE.Group();
  group.name = 'setDressing';
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };
  const rand = rng(String(seed ?? 'dress'));

  const area = Array.isArray(spec.area) && spec.area.length >= 3 ? spec.area : [0, 0, 12];
  const cx = Number(area[0]) || 0;
  const cz = Number(area[1]) || 0;
  const radius = Math.max(0.5, Number(area[2]) || 12);
  const density = typeof spec.density === 'number' && Number.isFinite(spec.density)
    ? clamp(spec.density, 0, 5)
    : 1.0;
  const baseY = typeof spec.groundY === 'number' && Number.isFinite(spec.groundY) ? spec.groundY : 0;
  const surfaceY = spec.ground ? baseY + 0.012 : baseY;

  const parseCircles = (arr, defaultR) => (Array.isArray(arr)
    ? arr
      .filter((k) => Array.isArray(k) && k.length >= 2)
      .map((k) => ({ x: Number(k[0]) || 0, z: Number(k[1]) || 0, r: Math.max(0.2, Number(k[2]) || defaultR) }))
    : []);

  const keepClear = parseCircles(spec.keepClear, 0.9);
  const cameraClear = parseCircles(spec.cameraClear, 1.6);

  const hitsCircles = (circles, x, z, extra = 0) => {
    for (let i = 0; i < circles.length; i++) {
      const k = circles[i];
      const dx = x - k.x;
      const dz = z - k.z;
      const minR = k.r + extra;
      if (dx * dx + dz * dz < minR * minR) return true;
    }
    return false;
  };

  const isClear = (x, z, extra = 0) =>
    !hitsCircles(keepClear, x, z, extra) && !hitsCircles(cameraClear, x, z, extra);

  if (spec.ground) {
    group.add(makeGroundDisc(cx, cz, radius, surfaceY, spec.ground, String(seed), trackGeo, disposables));
  }

  const rawClutter = Array.isArray(spec.clutter) ? spec.clutter : [];
  const clutterList = spec.ground === 'mud' && !rawClutter.includes('clods')
    ? [...rawClutter, 'clods']
    : rawClutter;

  if (clutterList.length > 0 && density > 0) {
    const geos = makeClutterGeos(trackGeo);
    const areaFactor = clamp((radius * radius) / 100, 0.25, 4.0) * density;

    for (const kind of clutterList) {
      const cfg = CLUTTER_SPECS[kind];
      if (!cfg) {
        throw new Error(`src/sets/dress.js: unknown clutter kind "${kind}". Expected one of: ${CLUTTER_KINDS.join(', ')}`);
      }
      const mudBoost = spec.ground === 'mud' && kind === 'clods' ? 1.4 : 1.0;
      const target = clamp(Math.round(cfg.baseCount * areaFactor * mudBoost), 1, 1200);
      const minPossibleH = cfg.yOff * cfg.sMin + cfg.height * cfg.sMin * 0.85;
      const placements = [];
      let att = 0;
      while (placements.length < target && att < target * 6) {
        att++;
        const a = rand() * Math.PI * 2;
        const r = rand() < 0.55
          ? Math.sqrt(rand()) * radius * 0.52
          : Math.sqrt(rand()) * radius;
        const x = cx + Math.cos(a) * r;
        const z = cz + Math.sin(a) * r;
        const clearExtra = kind === 'planks' ? 0.45 : kind === 'debris' ? 0.22 : kind === 'wheat' ? 0.14 : 0.08;
        if (hitsCircles(keepClear, x, z, clearExtra)) continue;
        if (minPossibleH > 0.12 && hitsCircles(cameraClear, x, z, clearExtra)) continue;
        const sc = cfg.sMin + rand() * (cfg.sMax - cfg.sMin);
        const sx = sc * (0.85 + rand() * 0.3);
        const sy = sc * (0.85 + rand() * 0.3);
        const sz = sc * (0.85 + rand() * 0.3);
        const itemH = cfg.yOff * sc + cfg.height * sy;
        if (itemH > 0.12 && hitsCircles(cameraClear, x, z, clearExtra)) continue;
        placements.push({
          x,
          y: surfaceY + cfg.yOff * sc,
          z,
          rx: (rand() - 0.5) * cfg.tilt * 2,
          ry: rand() * Math.PI * 2,
          rz: (rand() - 0.5) * cfg.tilt * 2,
          sx,
          sy,
          sz,
        });
      }
      if (placements.length === 0) continue;

      const mat = () => trackMat(new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.88,
        metalness: 0.0,
        flatShading: true,
      }));

      if (kind === 'flowers') {
        group.add(buildClutterMesh(geos.flowersStem, mat(), placements, rand, cfg.stemPalette, false));
        group.add(buildClutterMesh(geos.flowersHead, mat(), placements, rand, cfg.palette, false));
      } else {
        group.add(buildClutterMesh(
          geos[kind],
          mat(),
          placements,
          rand,
          cfg.palette,
          cfg.cast,
          cfg.doubleSide ? THREE.DoubleSide : THREE.FrontSide
        ));
      }
    }
  }

  if (Array.isArray(spec.props) && spec.props.length > 0) {
    scatterProps(group, spec.props, surfaceY, [cx, cz, radius * 0.7], isClear, rand, trackGeo, trackMat);
  }

  root.add(group);
  return {
    group,
    dispose() {
      root.remove(group);
      for (const d of disposables) d.dispose?.();
    },
  };
}
