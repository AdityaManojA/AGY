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
  if (kind === 'mud') {
    const segs = 80;
    const rings = [0.52, 0.74, 0.84, 0.92, 1.0];
    const vertCount = 1 + rings.length * segs;
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const mudLocal = new Float32Array(vertCount * 2);
    const tileM = 5.5;

    normals[1] = 1;
    uvs[0] = cx / tileM;
    uvs[1] = cz / tileM;

    let vi = 1;
    for (let rIdx = 0; rIdx < rings.length; rIdx++) {
      const frac = rings[rIdx];
      const rr = radius * frac;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const vx = ca * rr;
        const vz = sa * rr;
        positions[vi * 3] = vx;
        positions[vi * 3 + 2] = vz;
        normals[vi * 3 + 1] = 1;
        uvs[vi * 2] = (vx + cx) / tileM;
        uvs[vi * 2 + 1] = (vz + cz) / tileM;
        mudLocal[vi * 2] = ca * frac;
        mudLocal[vi * 2 + 1] = sa * frac;
        vi++;
      }
    }

    const indices = [];
    for (let i = 0; i < segs; i++) {
      const next = (i + 1) % segs;
      indices.push(0, 1 + next, 1 + i);
    }
    for (let rIdx = 0; rIdx < rings.length - 1; rIdx++) {
      const r0 = 1 + rIdx * segs;
      const r1 = 1 + (rIdx + 1) * segs;
      for (let i = 0; i < segs; i++) {
        const next = (i + 1) % segs;
        indices.push(r0 + i, r1 + next, r1 + i);
        indices.push(r0 + i, r0 + next, r1 + next);
      }
    }

    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('mudLocal', new THREE.BufferAttribute(mudLocal, 2));
    geo.setIndex(indices);

    const mat = createGroundMaterial(kind, seed, disposables);
    if (mat.userData?.mudUniforms?.uMudFeatherFrac) {
      mat.userData.mudUniforms.uMudFeatherFrac.value = clamp(0.85 / radius, 0.06, 0.42);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, y, cz);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.renderOrder = 1;
    return mesh;
  }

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

function smoothstep(edge0, edge1, x) {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function minCircleClearance(circles, x, z, extra = 0) {
  let minDist = Infinity;
  for (let i = 0; i < circles.length; i++) {
    const k = circles[i];
    const d = Math.hypot(x - k.x, z - k.z) - (k.r + extra);
    if (d < minDist) minDist = d;
  }
  return minDist;
}

function pushRgbaTri(
  positions,
  normals,
  colors,
  ax, ay, az,
  bx, by, bz,
  cx, cy, cz,
  ca, aa,
  cb, ab,
  cc, ac,
  uvs = null,
  ua = null,
  ub = null,
  uc = null
) {
  let rx = bx, ry = by, rz = bz, rCol = cb, rA = ab, rUv = ub;
  let sx = cx, sy = cy, sz = cz, sCol = cc, sA = ac, sUv = uc;

  const abx = rx - ax, aby = ry - ay, abz = rz - az;
  const acx = sx - ax, acy = sy - ay, acz = sz - az;
  let cpx = aby * acz - abz * acy;
  let cpy = abz * acx - abx * acz;
  let cpz = abx * acy - aby * acx;
  if (cpy < 0) {
    rx = cx; ry = cy; rz = cz; rCol = cc; rA = ac; rUv = uc;
    sx = bx; sy = by; sz = bz; sCol = cb; sA = ab; sUv = ub;
    cpx = -cpx; cpy = -cpy; cpz = -cpz;
  }
  const len = Math.hypot(cpx, cpy, cpz) || 1;
  const nx = cpx / len;
  const ny = cpy / len;
  const nz = cpz / len;

  positions.push(ax, ay, az, rx, ry, rz, sx, sy, sz);
  normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  colors.push(
    ca.r, ca.g, ca.b, aa,
    rCol.r, rCol.g, rCol.b, rA,
    sCol.r, sCol.g, sCol.b, sA
  );
  if (uvs && ua && rUv && sUv) {
    uvs.push(ua[0], ua[1], rUv[0], rUv[1], sUv[0], sUv[1]);
  }
}

function emitStripSegment(positions, normals, colors, rowA, rowB, yA, yB, uvs = null) {
  for (let k = 0; k < rowA.length - 1; k++) {
    const a0 = rowA[k];
    const a1 = rowA[k + 1];
    const b0 = rowB[k];
    const b1 = rowB[k + 1];
    if (a0.a <= 0.001 && a1.a <= 0.001 && b0.a <= 0.001 && b1.a <= 0.001) continue;
    const ya0 = yA[k] ?? yA[0];
    const ya1 = yA[k + 1] ?? yA[0];
    const yb0 = yB[k] ?? yB[0];
    const yb1 = yB[k + 1] ?? yB[0];
    pushRgbaTri(
      positions, normals, colors,
      a0.x, ya0, a0.z,
      a1.x, ya1, a1.z,
      b0.x, yb0, b0.z,
      a0.col, a0.a, a1.col, a1.a, b0.col, b0.a,
      uvs, a0.uv, a1.uv, b0.uv
    );
    pushRgbaTri(
      positions, normals, colors,
      a1.x, ya1, a1.z,
      b1.x, yb1, b1.z,
      b0.x, yb0, b0.z,
      a1.col, a1.a, b1.col, b1.a, b0.col, b0.a,
      uvs, a1.uv, b1.uv, b0.uv
    );
  }
}

function buildRgbaGeo(positions, normals, colors, trackGeo, extraUv = null, extraUvName = 'puddleUv') {
  if (positions.length === 0) return null;
  const geo = trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  if (extraUv && extraUv.length > 0) {
    geo.setAttribute(extraUvName, new THREE.Float32BufferAttribute(extraUv, 2));
  }
  return geo;
}

function applyMudGrazingClamp(mat, key, indMult, dirMult, specTint = null) {
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (shader) => {
    const tintLine = specTint
      ? `reflectedLight.indirectSpecular *= vec3(${specTint[0]}, ${specTint[1]}, ${specTint[2]});`
      : '';
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
      #include <lights_fragment_end>
      {
        vec3 decalDiff = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
        float decalLuma = max(dot(decalDiff, vec3(0.2126, 0.7152, 0.0722)), 0.0004);
        float indSpecLuma = dot(reflectedLight.indirectSpecular, vec3(0.2126, 0.7152, 0.0722));
        float maxIndSpec = decalLuma * ${indMult.toFixed(3)};
        if (indSpecLuma > maxIndSpec && indSpecLuma > 1e-6) {
          reflectedLight.indirectSpecular *= maxIndSpec / indSpecLuma;
        }
        ${tintLine}
        float dirSpecLuma = dot(reflectedLight.directSpecular, vec3(0.2126, 0.7152, 0.0722));
        float maxDirSpec = decalLuma * ${dirMult.toFixed(3)};
        if (dirSpecLuma > maxDirSpec && dirSpecLuma > 1e-6) {
          reflectedLight.directSpecular *= maxDirSpec / dirSpecLuma;
        }
      }
      `
    );
  };
}

function sampleTrackCenterline(cx, cz, maxR, mudRand) {
  const ang = mudRand() * Math.PI * 2;
  const lat = (mudRand() - 0.5) * maxR * 0.85;
  const dirX = Math.cos(ang);
  const dirZ = Math.sin(ang);
  const perpX = -dirZ;
  const perpZ = dirX;
  const halfChord = Math.sqrt(Math.max(0.25, maxR * maxR - lat * lat));

  const bowSign = mudRand() < 0.5 ? -1 : 1;
  const bowAmp = (0.35 + mudRand() * 0.65) * Math.min(1.8, maxR * 0.22) * bowSign;
  const sAmp = (mudRand() - 0.5) * Math.min(1.1, maxR * 0.14);

  const ctrlPts = [];
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const s = (t * 2 - 1) * halfChord;
    const bend = bowAmp * Math.sin(t * Math.PI)
      + sAmp * Math.sin(t * Math.PI * 2)
      + (i > 0 && i < 4 ? (mudRand() - 0.5) * 0.18 : 0);
    let px = dirX * s + perpX * (lat + bend);
    let pz = dirZ * s + perpZ * (lat + bend);
    const d = Math.hypot(px, pz);
    if (d > maxR) {
      const k = maxR / d;
      px *= k;
      pz *= k;
    }
    ctrlPts.push(new THREE.Vector3(cx + px, 0, cz + pz));
  }

  const curve = new THREE.CatmullRomCurve3(ctrlPts, false, 'centripetal', 0.5);
  const segs = 48;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const tLen = Math.hypot(tan.x, tan.z) || 1;
    pts.push({
      x: p.x,
      z: p.z,
      tx: tan.x / tLen,
      tz: tan.z / tLen,
      t,
    });
  }
  return pts;
}

function addMudRuts(group, cx, cz, radius, surfaceY, hitsCircles, keepClear, cameraClear, mudRand, trackGeo, trackMat) {
  const trackCount = mudRand() < 0.45 ? 1 : 2;
  const mudCoreLimit = Math.max(0.4, radius - Math.min(1.15, radius * 0.26));
  const maxR = Math.max(0.5, Math.min(radius * 0.78, mudCoreLimit - 0.15));
  const rutPositions = [];
  const rutNormals = [];
  const rutColors = [];
  const ridgePositions = [];
  const ridgeNormals = [];
  const ridgeColors = [];
  const rutSamples = [];
  const chosenTracks = [];

  for (let ti = 0; ti < trackCount; ti++) {
    const halfGauge = (1.36 + mudRand() * 0.10) * 0.5;
    let bestPts = null;
    let bestScore = Infinity;

    for (let att = 0; att < 28; att++) {
      const pts = sampleTrackCenterline(cx, cz, maxR, mudRand);
      let hits = 0;
      let overlap = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const nx = -p.tz;
        const nz = p.tx;
        for (const side of [-1, 1]) {
          const wx = p.x + nx * halfGauge * side;
          const wz = p.z + nz * halfGauge * side;
          if (hitsCircles(keepClear, wx, wz, 0.28) || hitsCircles(cameraClear, wx, wz, 0.28)) {
            hits++;
          }
        }
        for (const prev of chosenTracks) {
          for (let j = 0; j < prev.length; j += 4) {
            if (Math.hypot(p.x - prev[j].x, p.z - prev[j].z) < 0.75) overlap++;
          }
        }
      }
      const score = hits * 100 + overlap;
      if (score < bestScore) {
        bestScore = score;
        bestPts = pts;
        if (hits === 0 && overlap === 0) break;
      }
    }

    if (!bestPts) continue;
    chosenTracks.push(bestPts);

    const rutY = surfaceY + 0.0034;
    const ridgeY = surfaceY + 0.0022;
    const cRutCenterA = new THREE.Color(0x332113);
    const cRutCenterB = new THREE.Color(0x3c2717);
    const cRutSideA = new THREE.Color(0x3d2818);
    const cRutSideB = new THREE.Color(0x462f1e);
    const cRutEdge = new THREE.Color(0x4b3423);
    const cRidgeA = new THREE.Color(0x694d36);
    const cRidgeB = new THREE.Color(0x76583e);

    const rutYs = [rutY, rutY, rutY, rutY, rutY];
    const ridgeYs = [ridgeY, surfaceY + 0.0030, ridgeY];

    for (const side of [-1, 1]) {
      const baseHalfW = 0.120 + mudRand() * 0.022;
      const baseOuterRidgeW = 0.088 + mudRand() * 0.026;
      const ph1 = mudRand() * Math.PI * 2;
      const ph2 = mudRand() * Math.PI * 2;
      const ph3 = mudRand() * Math.PI * 2;

      const rutRows = [];
      const ridgeRows = [];
      const fades = [];
      for (let i = 0; i < bestPts.length; i++) {
        const p = bestPts[i];
        const nx = -p.tz;
        const nz = p.tx;
        const ox = nx * side;
        const oz = nz * side;
        const wobble = 0.014 * Math.sin(p.t * 11.7 + ph3);
        const cxW = p.x + ox * halfGauge + nx * wobble;
        const czW = p.z + oz * halfGauge + nz * wobble;

        const wMod = 1 + 0.10 * Math.sin(p.t * 17.3 + ph1) + 0.05 * Math.sin(p.t * 29.1 + ph2);
        const hwBase = baseHalfW * wMod;
        const roWBase = baseOuterRidgeW * (1 + 0.16 * Math.sin(p.t * 21.3 + ph1));

        const outerCheckX = cxW + ox * (hwBase * 1.12 + roWBase);
        const outerCheckZ = czW + oz * (hwBase * 1.12 + roWBase);
        const edgeDist = Math.max(
          Math.hypot(cxW - cx, czW - cz),
          Math.hypot(outerCheckX - cx, outerCheckZ - cz)
        );
        const fadeLen = Math.min(0.5, mudCoreLimit * 0.45);
        const edgeFade = smoothstep(mudCoreLimit, mudCoreLimit - fadeLen, edgeDist);

        const endT = Math.min(0.18, 0.5 / Math.max(0.5, maxR * 1.6));
        const endFade = smoothstep(0, endT, Math.min(p.t, 1 - p.t));

        const clearMargin = hwBase + roWBase + 0.04;
        const clearDist = Math.min(
          minCircleClearance(keepClear, cxW, czW, clearMargin),
          minCircleClearance(cameraClear, cxW, czW, clearMargin)
        );
        const clearFade = clearDist === Infinity ? 1.0 : smoothstep(0, 0.35, clearDist);

        const fade = edgeFade * endFade * clearFade;
        const hw = Math.max(0.01, hwBase * (0.72 + 0.28 * fade));
        const roW = Math.max(0.01, roWBase * (0.60 + 0.40 * fade));

        const mix = 0.5 + 0.5 * Math.sin(p.t * 13.5 + ph1);
        const rCenterCol = cRutCenterA.clone().lerp(cRutCenterB, mix);
        const rSideCol = cRutSideA.clone().lerp(cRutSideB, mix);
        const gCol = cRidgeA.clone().lerp(cRidgeB, mix);

        rutRows.push([
          { x: cxW - nx * hw * 1.12, z: czW - nz * hw * 1.12, col: cRutEdge, a: 0 },
          { x: cxW - nx * hw * 0.68, z: czW - nz * hw * 0.68, col: rSideCol, a: 0.88 * fade },
          { x: cxW, z: czW, col: rCenterCol, a: 0.94 * fade },
          { x: cxW + nx * hw * 0.68, z: czW + nz * hw * 0.68, col: rSideCol, a: 0.88 * fade },
          { x: cxW + nx * hw * 1.12, z: czW + nz * hw * 1.12, col: cRutEdge, a: 0 },
        ]);

        const ridgePeakA = (0.28 + 0.10 * Math.sin(p.t * 19.1 + ph2)) * fade;
        const d0 = hw * 0.88;
        const d1 = hw * 1.12 + roW * 0.36;
        const d2 = hw * 1.12 + roW;
        ridgeRows.push([
          { x: cxW + ox * d0, z: czW + oz * d0, col: gCol, a: 0 },
          { x: cxW + ox * d1, z: czW + oz * d1, col: gCol, a: ridgePeakA },
          { x: cxW + ox * d2, z: czW + oz * d2, col: gCol, a: 0 },
        ]);

        fades.push(fade);
        if (fade > 0.35 && i % 2 === 0) {
          rutSamples.push({ x: cxW, z: czW });
        }
      }

      for (let i = 0; i < rutRows.length - 1; i++) {
        if (fades[i] <= 0.002 && fades[i + 1] <= 0.002) continue;
        emitStripSegment(rutPositions, rutNormals, rutColors, rutRows[i], rutRows[i + 1], rutYs, rutYs);
        emitStripSegment(ridgePositions, ridgeNormals, ridgeColors, ridgeRows[i], ridgeRows[i + 1], ridgeYs, ridgeYs);
      }
    }
  }

  const ridgeGeo = buildRgbaGeo(ridgePositions, ridgeNormals, ridgeColors, trackGeo);
  if (ridgeGeo) {
    const ridgeMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      roughness: 0.90,
      metalness: 0.0,
      envMapIntensity: 0.30,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const ridgeMesh = new THREE.Mesh(ridgeGeo, ridgeMat);
    ridgeMesh.castShadow = false;
    ridgeMesh.receiveShadow = true;
    ridgeMesh.renderOrder = 2;
    group.add(ridgeMesh);
  }

  const rutGeo = buildRgbaGeo(rutPositions, rutNormals, rutColors, trackGeo);
  if (rutGeo) {
    const rutMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      roughness: 0.34,
      metalness: 0.0,
      envMapIntensity: 0.28,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
    applyMudGrazingClamp(rutMat, 'dress-mud-rut-v2', 1.10, 1.45, [0.88, 0.72, 0.60]);
    const rutMesh = new THREE.Mesh(rutGeo, rutMat);
    rutMesh.castShadow = false;
    rutMesh.receiveShadow = true;
    rutMesh.renderOrder = 3;
    group.add(rutMesh);
  }

  return rutSamples;
}

function addMudPuddles(group, cx, cz, radius, surfaceY, hitsCircles, keepClear, cameraClear, rutSamples, mudRand, trackGeo, trackMat) {
  const puddleCount = 3 + Math.floor(mudRand() * 4);
  const puddlePositions = [];
  const puddleNormals = [];
  const puddleColors = [];
  const puddleUvs = [];
  const rimPositions = [];
  const rimNormals = [];
  const rimColors = [];
  const placed = [];

  const puddleTints = [0xf0e4ea, 0xf4e6e0, 0xe8deee, 0xeee2dc];
  const rimPalette = [0x3c2b1e, 0x433022, 0x38281c, 0x473324];
  const mudCoreLimit = Math.max(0.4, radius - Math.min(1.15, radius * 0.26));

  for (let pi = 0; pi < puddleCount; pi++) {
    const diam = 0.40 + mudRand() * 1.10;
    const baseR = diam * 0.5;
    const aspect = 0.62 + mudRand() * 0.56;
    const rot = mudRand() * Math.PI * 2;
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);
    const nPts = 10 + Math.floor(mudRand() * 7);
    const ph1 = mudRand() * Math.PI * 2;
    const ph2 = mudRand() * Math.PI * 2;

    const ctrlPts = [];
    let maxR = 0;
    for (let i = 0; i < nPts; i++) {
      const a = (i / nPts) * Math.PI * 2 + (mudRand() - 0.5) * (Math.PI * 0.85 / nPts);
      const lobe = 1 + 0.16 * Math.sin(2 * a + ph1) + 0.10 * Math.cos(3 * a + ph2);
      const r = baseR * lobe * (0.76 + mudRand() * 0.42);
      const lx = Math.cos(a) * r;
      const lz = Math.sin(a) * r * aspect;
      const rx = lx * cosR - lz * sinR;
      const rz = lx * sinR + lz * cosR;
      maxR = Math.max(maxR, Math.hypot(rx, rz));
      ctrlPts.push(new THREE.Vector3(rx, 0, rz));
    }

    const rimW = 0.055 + mudRand() * 0.025;
    const maxSafeDist = mudCoreLimit - maxR - rimW;
    if (maxSafeDist <= 0.1) continue;

    let px = 0;
    let pz = 0;
    let found = false;
    for (let att = 0; att < 48; att++) {
      const ang = mudRand() * Math.PI * 2;
      const radialBias = pi < 2 && att < 24 ? 0.58 : 0.94;
      const dist = Math.sqrt(mudRand()) * maxSafeDist * radialBias;
      const cxCand = cx + Math.cos(ang) * dist;
      const czCand = cz + Math.sin(ang) * dist;
      const clearR = maxR + rimW + 0.08;
      if (hitsCircles(keepClear, cxCand, czCand, clearR)) continue;
      if (hitsCircles(cameraClear, cxCand, czCand, clearR)) continue;
      if (placed.some((o) => Math.hypot(cxCand - o.x, czCand - o.z) < maxR + o.maxR + 0.25)) continue;
      if (att < 32 && rutSamples.some((r) => Math.hypot(cxCand - r.x, czCand - r.z) < maxR + 0.22)) continue;
      px = cxCand;
      pz = czCand;
      found = true;
      break;
    }
    if (!found) continue;
    placed.push({ x: px, z: pz, maxR });

    const curve = new THREE.CatmullRomCurve3(ctrlPts, true, 'centripetal', 0.5);
    const segs = 32;
    const ring = [];
    for (let i = 0; i < segs; i++) {
      const pt = curve.getPoint(i / segs);
      ring.push({ x: pt.x, z: pt.z });
    }

    const puddleY = surfaceY + 0.0044;
    const rimY = surfaceY + 0.0028;
    const pCol = new THREE.Color(puddleTints[pi % puddleTints.length]);
    const rCol = new THREE.Color(rimPalette[pi % rimPalette.length]);

    const streakAngle = 0.38 + (mudRand() - 0.5) * 0.75;
    const cosS = Math.cos(streakAngle);
    const sinS = Math.sin(streakAngle);
    const invMaxR = 1 / Math.max(0.1, maxR);
    const toPuddleUv = (lx, lz) => {
      const nx = lx * invMaxR;
      const nz = lz * invMaxR;
      return [nx * cosS - nz * sinS, nx * sinS + nz * cosS];
    };

    const ringFracs = [0.55, 0.82, 1.0];
    const ringAlphas = [0.88, 0.60, 0.0];
    const rings = ringFracs.map((f, rIdx) => ring.map((pt) => ({
      x: px + pt.x * f,
      z: pz + pt.z * f,
      col: pCol,
      a: ringAlphas[rIdx],
      uv: toPuddleUv(pt.x * f, pt.z * f),
    })));
    const centerUv = [0, 0];

    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      const a = rings[0][i];
      const b = rings[0][j];
      pushRgbaTri(
        puddlePositions, puddleNormals, puddleColors,
        px, puddleY, pz,
        b.x, puddleY, b.z,
        a.x, puddleY, a.z,
        pCol, 0.90, b.col, b.a, a.col, a.a,
        puddleUvs, centerUv, b.uv, a.uv
      );
    }

    const pYs = [puddleY, puddleY];
    for (let rIdx = 0; rIdx < rings.length - 1; rIdx++) {
      const rIn = rings[rIdx];
      const rOut = rings[rIdx + 1];
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        emitStripSegment(
          puddlePositions, puddleNormals, puddleColors,
          [rIn[i], rIn[j]],
          [rOut[i], rOut[j]],
          pYs, pYs,
          puddleUvs
        );
      }
    }

    const outerRing = [];
    for (let i = 0; i < segs; i++) {
      const prev = ring[(i + segs - 1) % segs];
      const curr = ring[i];
      const next = ring[(i + 1) % segs];
      const tx = next.x - prev.x;
      const tz = next.z - prev.z;
      let ex = -tz;
      let ez = tx;
      const eLen = Math.hypot(ex, ez) || 1;
      ex /= eLen;
      ez /= eLen;
      const rLen = Math.hypot(curr.x, curr.z) || 1;
      const rx = curr.x / rLen;
      const rz = curr.z / rLen;
      if (ex * rx + ez * rz < 0) {
        ex = -ex;
        ez = -ez;
      }
      let ox = ex * 0.65 + rx * 0.35;
      let oz = ez * 0.65 + rz * 0.35;
      const oLen = Math.hypot(ox, oz) || 1;
      ox /= oLen;
      oz /= oLen;
      outerRing.push({ x: curr.x + ox * rimW, z: curr.z + oz * rimW });
    }

    const rYs = [rimY, rimY];
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      const inA = ring[i];
      const inB = ring[j];
      const outA = outerRing[i];
      const outB = outerRing[j];
      emitStripSegment(
        rimPositions, rimNormals, rimColors,
        [{ x: px + inA.x * 0.84, z: pz + inA.z * 0.84, col: rCol, a: 0 }, { x: px + inB.x * 0.84, z: pz + inB.z * 0.84, col: rCol, a: 0 }],
        [{ x: px + inA.x, z: pz + inA.z, col: rCol, a: 0.38 }, { x: px + inB.x, z: pz + inB.z, col: rCol, a: 0.38 }],
        rYs, rYs
      );
      emitStripSegment(
        rimPositions, rimNormals, rimColors,
        [{ x: px + inA.x, z: pz + inA.z, col: rCol, a: 0.38 }, { x: px + inB.x, z: pz + inB.z, col: rCol, a: 0.38 }],
        [{ x: px + outA.x, z: pz + outA.z, col: rCol, a: 0 }, { x: px + outB.x, z: pz + outB.z, col: rCol, a: 0 }],
        rYs, rYs
      );
    }
  }

  const rimGeo = buildRgbaGeo(rimPositions, rimNormals, rimColors, trackGeo);
  if (rimGeo) {
    const rimMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.30,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.castShadow = false;
    rimMesh.receiveShadow = true;
    rimMesh.renderOrder = 2;
    group.add(rimMesh);
  }

  const puddleGeo = buildRgbaGeo(puddlePositions, puddleNormals, puddleColors, trackGeo, puddleUvs, 'puddleUv');
  if (puddleGeo) {
    const puddleMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      roughness: 0.10,
      metalness: 0.0,
      envMapIntensity: 0.80,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }));
    puddleMat.customProgramCacheKey = () => 'dress-mud-puddle-v2';
    puddleMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `
          #include <common>
          attribute vec2 puddleUv;
          varying vec2 vPuddleUv;
          `
        )
        .replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vPuddleUv = puddleUv;
          `
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `
          #include <common>
          varying vec2 vPuddleUv;
          `
        )
        .replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          {
            vec3 baseCol = vec3(0.025, 0.015, 0.023);
            vec3 skyColA = vec3(0.052, 0.029, 0.042);
            vec3 skyColB = vec3(0.078, 0.041, 0.033);
            float skyGrad = clamp(0.5 + 0.5 * (vPuddleUv.y * 0.8 + vPuddleUv.x * 0.3), 0.0, 1.0);
            vec3 skyTint = mix(skyColA, skyColB, skyGrad);
            vec3 waterCol = mix(baseCol, skyTint, 0.42 + 0.28 * skyGrad);
            float ux = vPuddleUv.x * 1.15;
            float vy = (vPuddleUv.y - 0.22) * 3.0;
            float along = exp(-(ux * ux));
            float across = exp(-(vy * vy));
            float streak = along * across * smoothstep(0.15, 0.72, diffuseColor.a);
            vec3 streakCol = vec3(0.140, 0.074, 0.058);
            waterCol = mix(waterCol, streakCol, streak * 0.52);
            diffuseColor.rgb *= waterCol;
          }
          `
        )
        .replace(
          '#include <lights_fragment_end>',
          `
          #include <lights_fragment_end>
          {
            vec3 decalDiff = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
            float decalLuma = max(dot(decalDiff, vec3(0.2126, 0.7152, 0.0722)), 0.002);
            vec3 viewN = normalize(normal);
            vec3 viewV = normalize(vViewPosition);
            float om = 1.0 - clamp(dot(viewN, viewV), 0.0, 1.0);
            float fresnel = om * om * om;
            float skyPick = 0.08 + 0.55 * fresnel;
            reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, reflectedLight.indirectSpecular * vec3(1.08, 0.86, 0.92), 0.5);
            float indSpecLuma = dot(reflectedLight.indirectSpecular, vec3(0.2126, 0.7152, 0.0722));
            float maxIndSpec = decalLuma * 3.400;
            if (indSpecLuma > maxIndSpec && indSpecLuma > 1e-6) {
              reflectedLight.indirectSpecular *= maxIndSpec / indSpecLuma;
            }
            reflectedLight.indirectSpecular += decalLuma * skyPick * vec3(0.55, 0.34, 0.36);
            float dirSpecLuma = dot(reflectedLight.directSpecular, vec3(0.2126, 0.7152, 0.0722));
            float maxDirSpec = decalLuma * 2.000;
            if (dirSpecLuma > maxDirSpec && dirSpecLuma > 1e-6) {
              reflectedLight.directSpecular *= maxDirSpec / dirSpecLuma;
            }
          }
          `
        );
    };
    const puddleMesh = new THREE.Mesh(puddleGeo, puddleMat);
    puddleMesh.castShadow = false;
    puddleMesh.receiveShadow = true;
    puddleMesh.renderOrder = 4;
    group.add(puddleMesh);
  }
}

function addMudDecals(group, cx, cz, radius, surfaceY, hitsCircles, keepClear, cameraClear, seed, trackGeo, trackMat) {
  const mudRand = rng(`dress:mud:${seed}`);
  const rutSamples = addMudRuts(
    group, cx, cz, radius, surfaceY, hitsCircles, keepClear, cameraClear, mudRand, trackGeo, trackMat
  );
  addMudPuddles(
    group, cx, cz, radius, surfaceY, hitsCircles, keepClear, cameraClear, rutSamples, mudRand, trackGeo, trackMat
  );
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
  if (spec.ground === 'mud') {
    addMudDecals(group, cx, cz, radius, surfaceY, hitsCircles, keepClear, cameraClear, String(seed), trackGeo, trackMat);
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
