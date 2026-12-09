import * as THREE from 'three';
import { gloss } from '../materials/gloss.js';
import { clamp, ease, lerp, rng } from '../core/time.js';

// Six-zone glossy toy diorama of London (1858 Great Stink -> Bazalgette's sewers -> Embankment today).
// All anims are pure functions of shot-relative time; no Math.random, Date, or THREE.Clock.

const RIVER_ORIGIN = [0, 0, 0];
const CHAMBER_ORIGIN = [0, 0, -68];
const STREET_ORIGIN = [68, 0, 0];
const EMBANKMENT_ORIGIN = [68, 0, -68];
const MAP_ORIGIN = [-40, 0, -110];
const TUNNEL_ORIGIN = [0, 0, 72];

const WATER_Y = -0.8;
const riverCurveZ = (x) => 1.6 * Math.sin(x * 0.085);

function sortAnims(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((a) => a && a.do)
    .map((a, i) => ({ a, i, t: a.t ?? 0 }))
    .sort((x, y) => (x.t !== y.t ? x.t - y.t : x.i - y.i))
    .map((x) => x.a);
}

const isHidden = (raw) => raw.some((a) => a.do === 'hidden');
const lastAnim = (raw, name, tRel) => {
  let r = null;
  for (const a of raw) if (a.do === name && (a.t ?? 0) <= tRel + 1e-6) r = a;
  return r;
};
const firstAnim = (raw, name) => raw.find((a) => a.do === name) || null;

function canvasTex(w, h, draw, track, repeat = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  track(tex);
  return tex;
}

function makeBrickTex(seed, baseHex, mortarHex, track) {
  return canvasTex(256, 256, (g) => {
    const rr = rng(seed);
    g.fillStyle = mortarHex;
    g.fillRect(0, 0, 256, 256);
    const rows = 8;
    const cols = 4;
    const rh = 256 / rows;
    const cw = 256 / cols;
    const base = new THREE.Color(baseHex);
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const shade = 0.88 + rr() * 0.24;
        const col = base.clone().multiplyScalar(shade);
        g.fillStyle = `#${col.getHexString()}`;
        g.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
  }, track);
}

function makeCobbleTex(seed, baseHex, track) {
  return canvasTex(256, 256, (g) => {
    const rr = rng(seed);
    g.fillStyle = '#383430';
    g.fillRect(0, 0, 256, 256);
    const base = new THREE.Color(baseHex);
    for (let r = 0; r < 10; r++) {
      const y = r * 25.6;
      const off = (r % 2) * 14;
      for (let c = -1; c < 9; c++) {
        const col = base.clone().multiplyScalar(0.84 + rr() * 0.3);
        g.fillStyle = `#${col.getHexString()}`;
        g.beginPath();
        g.roundRect(c * 30 + off + 2, y + 2, 26, 21, 6);
        g.fill();
      }
    }
  }, track);
}

function buildTerraceHouse(w, h, d, bodyColor, roofColor, track, addChimney = true) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), gloss({ base: bodyColor, roughness: 0.42 }));
  body.position.y = h * 0.5;
  body.castShadow = body.receiveShadow = true;
  g.add(body);

  const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.08, 0.35, d + 0.08)), gloss({ base: '#5e564e' }));
  plinth.position.y = 0.175;
  g.add(plinth);

  // Pitched slate roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-w * 0.52, 0);
  roofShape.lineTo(w * 0.52, 0);
  roofShape.lineTo(0, h * 0.28);
  roofShape.closePath();
  const roofGeo = track(new THREE.ExtrudeGeometry(roofShape, { depth: d * 1.04, bevelEnabled: false }));
  roofGeo.translate(0, 0, -d * 0.52);
  const roof = new THREE.Mesh(roofGeo, gloss({ base: roofColor, roughness: 0.48 }));
  roof.position.y = h;
  roof.castShadow = true;
  g.add(roof);

  // Sash windows on front and back
  const frameMat = gloss({ base: '#f0eadb' });
  const paneMat = gloss({ base: '#3d5166', roughness: 0.12 });
  const floors = Math.max(2, Math.round(h / 1.45));
  const cols = Math.max(2, Math.round(w / 1.2));
  for (const side of [-1, 1]) {
    for (let fl = 0; fl < floors; fl++) {
      const wy = 0.85 + fl * ((h - 1.1) / Math.max(1, floors - 1));
      for (let cl = 0; cl < cols; cl++) {
        const wx = ((cl + 0.5) / cols - 0.5) * (w * 0.78);
        const frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.66, 0.06)), frameMat);
        frame.position.set(wx, wy, side * (d * 0.5 + 0.02));
        const pane = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.54, 0.07)), paneMat);
        pane.position.copy(frame.position);
        g.add(frame, pane);
      }
    }
  }

  // Front door
  const door = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.96, 0.08)), gloss({ base: '#2c3d2d' }));
  door.position.set(0, 0.48, d * 0.5 + 0.03);
  g.add(door);

  if (addChimney) {
    const stack = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.95, 0.44)), gloss({ base: '#8c4432' }));
    stack.position.set(w * 0.24, h + h * 0.16 + 0.38, 0);
    stack.castShadow = true;
    g.add(stack);
    for (const px of [-0.1, 0.1]) {
      const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.065, 0.08, 0.34, 8)), gloss({ base: '#b8623e' }));
      pot.position.set(w * 0.24 + px, h + h * 0.16 + 0.98, 0);
      g.add(pot);
    }
  }
  return g;
}

function buildStoneBridge(spanW, zDepth, track) {
  const g = new THREE.Group();
  const stoneMat = gloss({ base: '#aba294', roughness: 0.45 });
  const trimMat = gloss({ base: '#d6cebe', roughness: 0.4 });
  const deck = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.55, spanW)), stoneMat);
  deck.position.y = 0.75;
  deck.castShadow = deck.receiveShadow = true;
  g.add(deck);
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.58, spanW)), trimMat);
    wall.position.set(s * 1.46, 1.28, 0);
    wall.castShadow = true;
    g.add(wall);
  }
  const piers = 4;
  for (let i = 0; i < piers; i++) {
    const pz = ((i + 0.5) / piers - 0.5) * (spanW * 0.84);
    const pier = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 1.9, 0.95)), stoneMat);
    pier.position.set(0, -0.35, pz);
    pier.castShadow = pier.receiveShadow = true;
    g.add(pier);
  }
  for (let k = -2; k <= 2; k++) {
    const pz = k * (spanW * 0.2);
    const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.07, 0.9, 8)), gloss({ base: '#1e2226' }));
    post.position.set(1.46, 1.95, pz);
    const globe = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 10, 8)), track(new THREE.MeshBasicMaterial({ color: 0xffe69c, toneMapped: false })));
    globe.position.set(1.46, 2.48, pz);
    g.add(post, globe);
  }
  g.position.z = zDepth;
  return g;
}

function buildLampPost(height, track, bright = true) {
  const g = new THREE.Group();
  const ironMat = gloss({ base: '#1b2024', metal: 0.35, roughness: 0.35 });
  const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.2, 0.55, 10)), ironMat);
  base.position.y = 0.275;
  const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.085, height - 0.55, 10)), ironMat);
  shaft.position.y = 0.55 + (height - 0.55) * 0.5;
  const cap = new THREE.Mesh(track(new THREE.ConeGeometry(0.2, 0.18, 10)), ironMat);
  cap.position.y = height + 0.25;
  const globe = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.17, 12, 10)),
    track(new THREE.MeshBasicMaterial({ color: bright ? 0xfff0b8 : 0xffcf70, toneMapped: false }))
  );
  globe.position.y = height + 0.06;
  g.add(base, shaft, cap, globe);
  return g;
}

function buildPlaneTree(scale, track) {
  const g = new THREE.Group();
  const barkMat = gloss({ base: '#6e5640', roughness: 0.65 });
  const leafMats = [
    gloss({ base: '#4f9c3d', roughness: 0.5 }),
    gloss({ base: '#6ab446', roughness: 0.48 }),
    gloss({ base: '#3d8335', roughness: 0.52 }),
  ];
  const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16 * scale, 0.24 * scale, 1.8 * scale, 8)), barkMat);
  trunk.position.y = 0.9 * scale;
  trunk.castShadow = true;
  g.add(trunk);
  const puffs = [
    [0, 2.3, 0, 0.95],
    [-0.55, 1.95, 0.35, 0.72],
    [0.58, 2.0, -0.3, 0.74],
    [0.15, 2.75, 0.25, 0.65],
    [-0.3, 2.2, -0.45, 0.62],
  ];
  puffs.forEach(([x, y, z, r], i) => {
    const crown = new THREE.Mesh(track(new THREE.IcosahedronGeometry(r * scale, 1)), leafMats[i % leafMats.length]);
    crown.position.set(x * scale, y * scale, z * scale);
    crown.castShadow = crown.receiveShadow = true;
    g.add(crown);
  });
  return g;
}

function buildOvalTunnelProfile(rx, ry, thick) {
  const shape = new THREE.Shape();
  const segs = 32;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = Math.cos(a) * (rx + thick);
    const y = Math.sin(a) * (ry + thick);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const hole = new THREE.Path();
  for (let i = segs; i >= 0; i--) {
    const a = (i / segs) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    if (i === segs) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  shape.holes.push(hole);
  return shape;
}

export function buildThames(opts = {}, ctx = {}) {
  const group = new THREE.Group();
  const disposables = [];
  const T = (x) => {
    disposables.push(x);
    return x;
  };
  const rand = rng('thames');
  const props = {};
  const updaters = [];

  const brickTex = makeBrickTex('thames:brick', '#9a4a38', '#523c33', T);
  brickTex.repeat.set(3, 1.5);
  const brickMat = T(new THREE.MeshPhysicalMaterial({ map: brickTex, roughness: 0.45, clearcoat: 0.5 }));

  const wetBrickTex = makeBrickTex('thames:wetbrick', '#8c3b2a', '#3b2822', T);
  wetBrickTex.repeat.set(4, 2);
  const wetBrickMat = T(new THREE.MeshPhysicalMaterial({ map: wetBrickTex, roughness: 0.16, clearcoat: 1.0, clearcoatRoughness: 0.04 }));

  const cobbleTex = makeCobbleTex('thames:cobble', '#76726b', T);
  cobbleTex.repeat.set(8, 5);
  const cobbleMat = T(new THREE.MeshPhysicalMaterial({ map: cobbleTex, roughness: 0.52, clearcoat: 0.35 }));

  // ============================================================================
  // ZONE 1: RIVER (1858 polluted Thames, banks, terraces, outfalls, boat, Parliament ext, sun)
  // ============================================================================
  const riverZone = new THREE.Group();
  riverZone.position.set(...RIVER_ORIGIN);
  group.add(riverZone);

  // Curving murky brown-green Thames
  const riverGeo = T(new THREE.PlaneGeometry(92, 14, 72, 16));
  riverGeo.rotateX(-Math.PI / 2);
  const rPos = riverGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    rPos.setZ(i, rPos.getZ(i) + riverCurveZ(x));
  }
  const riverBase = Float32Array.from(rPos.array);
  const riverMat = T(new THREE.MeshPhysicalMaterial({
    color: 0x4b5c2b,
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  }));
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.position.y = WATER_Y;
  riverMesh.receiveShadow = true;
  riverZone.add(riverMesh);

  // Floating brown-green scum/bubbles drifting east
  const scumCount = 45;
  const scumMesh = new THREE.InstancedMesh(
    T(new THREE.SphereGeometry(0.18, 8, 6)),
    gloss({ base: '#6e7a34', roughness: 0.25 }),
    scumCount
  );
  scumMesh.frustumCulled = false;
  riverZone.add(scumMesh);
  const scumData = Array.from({ length: scumCount }, () => ({
    x0: (rand() - 0.5) * 60,
    zOff: (rand() - 0.5) * 11,
    s: 0.6 + rand() * 1.3,
    sp: 0.6 + rand() * 0.7,
    ph: rand() * 6.28,
  }));
  const scumDummy = new THREE.Object3D();

  updaters.push((t) => {
    const p = riverGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = riverBase[i * 3];
      const z = riverBase[i * 3 + 2];
      p.setY(i, 0.05 * Math.sin(x * 0.45 - t * 1.9 + z * 0.3) + 0.03 * Math.cos(z * 0.9 + t * 1.4));
    }
    p.needsUpdate = true;
    riverGeo.computeVertexNormals();

    for (let i = 0; i < scumCount; i++) {
      const d = scumData[i];
      const wx = ((d.x0 + t * d.sp + 30) % 60) - 30;
      const wz = riverCurveZ(wx) + d.zOff;
      scumDummy.position.set(wx, WATER_Y + 0.02, wz);
      scumDummy.scale.set(d.s * 1.4, 0.25, d.s);
      scumDummy.updateMatrix();
      scumMesh.setMatrixAt(i, scumDummy.matrix);
    }
    scumMesh.instanceMatrix.needsUpdate = true;
  });

  // Curving brick embankment walls + stone coping + south/north paved quays
  const copingMat = gloss({ base: '#cfc6b4', roughness: 0.42 });
  const quayGeoN = T(new THREE.PlaneGeometry(92, 34, 48, 4));
  quayGeoN.rotateX(-Math.PI / 2);
  const qnPos = quayGeoN.attributes.position;
  for (let i = 0; i < qnPos.count; i++) {
    const x = qnPos.getX(i);
    qnPos.setZ(i, qnPos.getZ(i) - 23.8 + riverCurveZ(x));
  }
  const quayN = new THREE.Mesh(quayGeoN, cobbleMat);
  quayN.receiveShadow = true;
  riverZone.add(quayN);

  const quayGeoS = T(new THREE.PlaneGeometry(92, 26, 48, 4));
  quayGeoS.rotateX(-Math.PI / 2);
  const qsPos = quayGeoS.attributes.position;
  for (let i = 0; i < qsPos.count; i++) {
    const x = qsPos.getX(i);
    qsPos.setZ(i, qsPos.getZ(i) + 19.8 + riverCurveZ(x));
  }
  const quayS = new THREE.Mesh(quayGeoS, cobbleMat);
  quayS.receiveShadow = true;
  riverZone.add(quayS);

  // Segmented brick embankment walls following the river curve
  const wallSegs = 28;
  for (let i = 0; i < wallSegs; i++) {
    const x0 = lerp(-42, 42, i / wallSegs);
    const x1 = lerp(-42, 42, (i + 1) / wallSegs);
    const xm = (x0 + x1) * 0.5;
    const dx = x1 - x0;
    const dz = riverCurveZ(x1) - riverCurveZ(x0);
    const len = Math.hypot(dx, dz) + 0.12;
    const yaw = -Math.atan2(dz, dx);
    for (const side of [-1, 1]) {
      const zm = riverCurveZ(xm) + side * 6.8;
      const wall = new THREE.Mesh(T(new THREE.BoxGeometry(len, 1.45, 0.7)), brickMat);
      wall.position.set(xm, -0.68, zm);
      wall.rotation.y = yaw;
      wall.castShadow = wall.receiveShadow = true;
      const cope = new THREE.Mesh(T(new THREE.BoxGeometry(len, 0.22, 0.92)), copingMat);
      cope.position.set(xm, 0.08, zm);
      cope.rotation.y = yaw;
      cope.castShadow = cope.receiveShadow = true;
      riverZone.add(wall, cope);
      if (i % 3 === 0) {
        const bollard = new THREE.Mesh(T(new THREE.CylinderGeometry(0.11, 0.14, 0.42, 10)), gloss({ base: '#25282c' }));
        bollard.position.set(xm, 0.35, zm + side * 0.35);
        riverZone.add(bollard);
      }
    }
  }

  // Stone bridges framing river west & east
  const westBridge = buildStoneBridge(16.5, riverCurveZ(-16), T);
  westBridge.position.x = -16;
  const eastBridge = buildStoneBridge(16.5, riverCurveZ(24), T);
  eastBridge.position.x = 24;
  riverZone.add(westBridge, eastBridge);

  // Quay barrels, crates & gas lamps along south quay (open line of sight in center x in [-11, 11])
  for (const bx of [-7.5, -5.8, -2.2, 2.1, 6.2, 10.2]) {
    const lamp = buildLampPost(2.5, T, false);
    lamp.position.set(bx, 0, riverCurveZ(bx) + 7.5);
    riverZone.add(lamp);
  }
  for (const [cx, cz] of [[-5.6, 8.2], [-5.1, 8.6], [2.6, 7.9], [6.8, 8.1]]) {
    const barrel = new THREE.Mesh(T(new THREE.CylinderGeometry(0.24, 0.24, 0.56, 12)), gloss({ base: '#784e2a' }));
    barrel.position.set(cx, 0.28, cz);
    barrel.castShadow = true;
    riverZone.add(barrel);
  }

  // Outfall pipes pouring sludge into the river (prop "outfalls")
  const outfallsGroup = new THREE.Group();
  riverZone.add(outfallsGroup);
  const ironPipeMat = gloss({ base: '#2d3136', metal: 0.4, roughness: 0.38 });
  const sludgeMat = gloss({ base: '#575e25', roughness: 0.18, clearcoat: 0.9 });
  const outfallSpecs = [
    { x: -4.2, side: -1 },
    { x: -0.6, side: -1 },
    { x: 2.8, side: -1 },
    { x: 6.4, side: -1 },
    { x: -2.6, side: 1 },
    { x: 3.6, side: 1 },
  ];
  const sludgeStreams = [];
  const splashParts = [];
  outfallSpecs.forEach((o, idx) => {
    const wz = riverCurveZ(o.x) + o.side * 6.45;
    const pipe = new THREE.Mesh(T(new THREE.CylinderGeometry(0.32, 0.32, 0.95, 16)), ironPipeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(o.x, -0.24, wz);
    pipe.castShadow = true;
    const collar = new THREE.Mesh(T(new THREE.TorusGeometry(0.34, 0.065, 8, 20)), ironPipeMat);
    collar.position.set(o.x, -0.24, wz - o.side * 0.45);
    const hole = new THREE.Mesh(T(new THREE.CircleGeometry(0.27, 14)), T(new THREE.MeshBasicMaterial({ color: 0x1a1e10 })));
    hole.position.set(o.x, -0.24, wz - o.side * 0.47);
    if (o.side === 1) hole.rotation.y = Math.PI;
    outfallsGroup.add(pipe, collar, hole);

    const streamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(o.x, -0.25, wz - o.side * 0.4),
      new THREE.Vector3(o.x, -0.42, wz - o.side * 0.95),
      new THREE.Vector3(o.x, WATER_Y + 0.02, wz - o.side * 1.45),
    ]);
    const stream = new THREE.Mesh(T(new THREE.TubeGeometry(streamCurve, 16, 0.17, 10, false)), sludgeMat);
    outfallsGroup.add(stream);
    sludgeStreams.push({ mesh: stream, baseScale: 1, idx });

    const ring = new THREE.Mesh(
      T(new THREE.RingGeometry(0.22, 0.46, 20)),
      T(new THREE.MeshBasicMaterial({ color: 0x7a8a38, transparent: true, opacity: 0.7, depthWrite: false }))
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(o.x, WATER_Y + 0.04, wz - o.side * 1.48);
    outfallsGroup.add(ring);
    splashParts.push({ ring, idx });
  });

  outfallsGroup.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      outfallsGroup.visible = false;
      return;
    }
    outfallsGroup.visible = true;
    const p = lastAnim(raw, 'pour', tRel);
    const surge = p ? (p.height ?? 1.25) : 1.0;
    sludgeStreams.forEach((s) => {
      const pulse = 0.88 + 0.18 * Math.sin(tRel * 7.5 + s.idx * 1.4);
      s.mesh.scale.set(pulse * surge, pulse, 1);
    });
    splashParts.forEach((sp) => {
      const u = ((tRel * 1.6 + sp.idx * 0.27) % 1 + 1) % 1;
      sp.ring.scale.setScalar((0.7 + u * 1.4) * surge);
      sp.ring.material.opacity = 0.65 * (1 - u);
    });
  };
  props.outfalls = outfallsGroup;

  // Rowing boat on the Thames (prop "boat")
  const boatGroup = new THREE.Group();
  riverZone.add(boatGroup);
  const boatHullShape = new THREE.Shape();
  boatHullShape.moveTo(-1.45, 0.55);
  boatHullShape.lineTo(-1.15, 0);
  boatHullShape.lineTo(1.15, 0);
  boatHullShape.lineTo(1.55, 0.58);
  const boatGeo = T(new THREE.ExtrudeGeometry(boatHullShape, { depth: 0.9, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 2 }));
  boatGeo.translate(0, 0, -0.45);
  const boatHull = new THREE.Mesh(boatGeo, gloss({ base: '#6e3f20' }));
  boatHull.castShadow = true;
  const trim = new THREE.Mesh(T(new THREE.BoxGeometry(2.7, 0.09, 1.04)), gloss({ base: '#d9a520' }));
  trim.position.set(0.05, 0.5, 0);
  const thwart = new THREE.Mesh(T(new THREE.BoxGeometry(0.32, 0.07, 0.96)), gloss({ base: '#9e6836' }));
  thwart.position.set(0, 0.36, 0);
  const boatLamp = new THREE.Mesh(T(new THREE.SphereGeometry(0.1, 10, 8)), T(new THREE.MeshBasicMaterial({ color: 0xffe28a, toneMapped: false })));
  boatLamp.position.set(1.4, 0.72, 0);
  const oars = [];
  for (const s of [-1, 1]) {
    const oarPivot = new THREE.Group();
    oarPivot.position.set(-0.1, 0.54, s * 0.48);
    const shaft = new THREE.Mesh(T(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 8)), gloss({ base: '#b07b42' }));
    shaft.rotation.x = s * Math.PI * 0.38;
    shaft.position.set(0, -0.22, s * 0.52);
    const blade = new THREE.Mesh(T(new THREE.BoxGeometry(0.16, 0.04, 0.42)), gloss({ base: '#c93e32' }));
    blade.position.set(0, -0.42, s * 1.08);
    oarPivot.add(shaft, blade);
    boatGroup.add(oarPivot);
    oars.push({ oarPivot, s });
  }
  boatGroup.add(boatHull, trim, thwart, boatLamp);
  boatGroup.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      boatGroup.visible = false;
      return;
    }
    boatGroup.visible = true;
    const s = raw.filter((a) => a.do === 'sail' || a.do === 'row').pop();
    let bx = -1.8;
    let bz = riverCurveZ(bx) + 0.6;
    let yaw = 0.08;
    if (s) {
      const u = clamp((tRel - (s.t ?? 0)) / Math.max(0.05, s.dur ?? 2.5), 0, 1);
      const from = s.from || [-4, 0, 0.5];
      const to = s.to || [2, 0, 0.5];
      bx = lerp(from[0], to[0], u);
      bz = lerp(from[2], to[2], u) + riverCurveZ(bx) * 0.4;
      yaw = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
    } else {
      bx = -1.8 + 0.35 * Math.sin(tRel * 0.7);
      bz = riverCurveZ(bx) + 0.6;
    }
    boatGroup.position.set(bx, WATER_Y - 0.05 + 0.05 * Math.sin(tRel * 2.4), bz);
    boatGroup.rotation.set(0.03 * Math.sin(tRel * 1.9), yaw, 0.03 * Math.cos(tRel * 2.2));
    oars.forEach(({ oarPivot, s: side }) => {
      oarPivot.rotation.y = side * 0.36 * Math.sin(tRel * 3.4);
      oarPivot.rotation.x = side * 0.14 * Math.cos(tRel * 3.4);
    });
  };
  props.boat = boatGroup;

  // Victorian terraced houses + smoking chimneys along north bank (flanking Parliament) and south flanks
  const housePalette = ['#c9874c', '#b45a42', '#52708a', '#d6c69e', '#8e4d42', '#708468', '#c49d5e'];
  const chimneySmokes = [];
  function placeTerraceRow(xs, zBase, rotY, seedPrefix) {
    const hr = rng(seedPrefix);
    xs.forEach((hx, i) => {
      const w = 3.2 + hr() * 0.7;
      const h = 3.4 + hr() * 1.5;
      const d = 3.6;
      const col = housePalette[(i + Math.floor(hr() * 3)) % housePalette.length];
      const house = buildTerraceHouse(w, h, d, col, i % 2 ? '#363c46' : '#4a3d38', T, true);
      house.position.set(hx, 0, zBase + riverCurveZ(hx));
      house.rotation.y = rotY;
      riverZone.add(house);
      if (i % 2 === 0) {
        for (let k = 0; k < 3; k++) {
          const puff = new THREE.Mesh(
            T(new THREE.IcosahedronGeometry(0.28, 1)),
            T(new THREE.MeshBasicMaterial({ color: 0x5c5852, transparent: true, opacity: 0.45, depthWrite: false }))
          );
          riverZone.add(puff);
          chimneySmokes.push({ mesh: puff, ox: hx + w * 0.24, oy: h + 1.4, oz: zBase + riverCurveZ(hx), ph: k / 3 + i * 0.19 });
        }
      }
    });
  }
  placeTerraceRow([-27, -23.4, -19.8, -16.2, -12.6, -9.0], -12.2, 0, 'terr:nw');
  placeTerraceRow([15.2, 18.8, 22.4, 26.0, 29.6], -12.2, 0, 'terr:ne');
  placeTerraceRow([-25, -21.2, -17.4, -13.6], 13.8, Math.PI, 'terr:sw');
  placeTerraceRow([14.4, 18.2, 22.0, 25.8], 13.8, Math.PI, 'terr:se');

  updaters.push((t) => {
    chimneySmokes.forEach((s) => {
      const u = ((t * 0.38 + s.ph) % 1 + 1) % 1;
      s.mesh.position.set(s.ox + u * 1.8 + Math.sin(t * 2 + s.ph * 6) * 0.15, s.oy + u * 2.8, s.oz - u * 0.4);
      const sc = 0.6 + u * 1.4;
      s.mesh.scale.setScalar(sc);
      s.mesh.material.opacity = 0.45 * Math.sin(u * Math.PI);
    });
  });

  // Toy Houses of Parliament on the north bank ([2, 0, -11.8])
  const parlExt = new THREE.Group();
  parlExt.position.set(2.0, 0, -11.8);
  riverZone.add(parlExt);
  const parlStone = gloss({ base: '#d9b56c', roughness: 0.42 });
  const parlDark = gloss({ base: '#7d6237', roughness: 0.48 });
  const parlRoof = gloss({ base: '#3d4854', roughness: 0.42 });
  const parlWin = gloss({ base: '#314459', roughness: 0.12 });

  const parlBody = new THREE.Mesh(T(new THREE.BoxGeometry(16.0, 3.6, 4.2)), parlStone);
  parlBody.position.y = 1.8;
  parlBody.castShadow = parlBody.receiveShadow = true;
  parlExt.add(parlBody);
  const parlRoofMesh = new THREE.Mesh(T(new THREE.BoxGeometry(15.6, 0.7, 3.8)), parlRoof);
  parlRoofMesh.position.y = 3.95;
  parlExt.add(parlRoofMesh);

  // Gothic buttresses, lancet windows & spirelets along the facade
  for (let x = -7.2; x <= 7.2; x += 1.2) {
    const pier = new THREE.Mesh(T(new THREE.BoxGeometry(0.28, 3.85, 0.36)), parlDark);
    pier.position.set(x, 1.925, 2.15);
    const pinnacle = new THREE.Mesh(T(new THREE.ConeGeometry(0.18, 0.75, 4)), parlStone);
    pinnacle.position.set(x, 4.22, 2.15);
    pinnacle.rotation.y = Math.PI / 4;
    parlExt.add(pier, pinnacle);
    if (x < 7.0) {
      for (const wy of [1.2, 2.6]) {
        const win = new THREE.Mesh(T(new THREE.BoxGeometry(0.54, 0.92, 0.1)), parlWin);
        win.position.set(x + 0.6, wy, 2.12);
        parlExt.add(win);
      }
    }
  }
  // Central octagon spirelet
  const centralSpire = new THREE.Mesh(T(new THREE.ConeGeometry(0.55, 2.4, 8)), parlRoof);
  centralSpire.position.set(0, 5.2, 0);
  parlExt.add(centralSpire);
  // Victoria Tower (west end)
  const vicTower = new THREE.Mesh(T(new THREE.BoxGeometry(2.6, 6.4, 2.6)), parlStone);
  vicTower.position.set(-7.6, 3.2, 0);
  vicTower.castShadow = true;
  const vicCap = new THREE.Mesh(T(new THREE.ConeGeometry(1.75, 1.8, 4)), parlRoof);
  vicCap.position.set(-7.6, 7.3, 0);
  vicCap.rotation.y = Math.PI / 4;
  parlExt.add(vicTower, vicCap);

  // Big Ben Clock Tower (east end: local x = +8.5 -> world x = +10.5, z = -11.8)
  const bigBen = new THREE.Group();
  bigBen.position.set(8.5, 0, 0.3);
  parlExt.add(bigBen);
  const bbShaft = new THREE.Mesh(T(new THREE.BoxGeometry(2.1, 6.6, 2.1)), parlStone);
  bbShaft.position.y = 3.3;
  bbShaft.castShadow = bbShaft.receiveShadow = true;
  const bbBelfry = new THREE.Mesh(T(new THREE.BoxGeometry(2.35, 2.0, 2.35)), parlStone);
  bbBelfry.position.y = 7.4;
  const bbSpire = new THREE.Mesh(T(new THREE.ConeGeometry(1.55, 2.6, 4)), parlRoof);
  bbSpire.position.y = 9.7;
  bbSpire.rotation.y = Math.PI / 4;
  const bbKnob = new THREE.Mesh(T(new THREE.SphereGeometry(0.18, 12, 8)), gloss({ base: '#e8b84a', metal: 1 }));
  bbKnob.position.y = 11.05;
  bigBen.add(bbShaft, bbBelfry, bbSpire, bbKnob);

  // Clock faces + animated spinning hands (prop "clock")
  const clockGroup = new THREE.Group();
  clockGroup.position.set(0, 7.4, 0);
  bigBen.add(clockGroup);
  const clockFaceMat = T(new THREE.MeshBasicMaterial({ color: 0xffecc2, toneMapped: false }));
  const clockRimMat = gloss({ base: '#2c2720' });
  const clockHands = [];
  for (const [fx, fz, rotY] of [[0, 1.2, 0], [0, -1.2, Math.PI], [1.2, 0, Math.PI / 2], [-1.2, 0, -Math.PI / 2]]) {
    const holder = new THREE.Group();
    holder.position.set(fx, 0, fz);
    holder.rotation.y = rotY;
    const rim = new THREE.Mesh(T(new THREE.CylinderGeometry(0.86, 0.86, 0.08, 24)), clockRimMat);
    rim.rotation.x = Math.PI / 2;
    const face = new THREE.Mesh(T(new THREE.CircleGeometry(0.76, 24)), clockFaceMat);
    face.position.z = 0.05;
    const minPivot = new THREE.Group();
    minPivot.position.z = 0.07;
    const minHand = new THREE.Mesh(T(new THREE.BoxGeometry(0.06, 0.62, 0.03)), clockRimMat);
    minHand.position.y = 0.26;
    minPivot.add(minHand);
    const hrPivot = new THREE.Group();
    hrPivot.position.z = 0.06;
    const hrHand = new THREE.Mesh(T(new THREE.BoxGeometry(0.08, 0.42, 0.03)), clockRimMat);
    hrHand.position.y = 0.16;
    hrPivot.add(hrHand);
    holder.add(rim, face, minPivot, hrPivot);
    clockGroup.add(holder);
    clockHands.push({ minPivot, hrPivot });
  }
  clockGroup.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const sp = lastAnim(raw, 'spin', tRel);
    let ang = 0;
    if (sp) {
      const u = clamp((tRel - (sp.t ?? 0)) / Math.max(0.05, sp.dur ?? 1.2), 0, 1);
      ang = -ease.inOutCubic(u) * Math.PI * 2 * (sp.count ?? 18);
    }
    clockHands.forEach(({ minPivot, hrPivot }) => {
      minPivot.rotation.z = ang * 4.0;
      hrPivot.rotation.z = ang * 0.5 - 0.6;
    });
  };
  props.clock = clockGroup;

  // Heat shimmer sun in sky above river (prop "sun")
  const sunGroup = new THREE.Group();
  sunGroup.position.set(-10, 13.5, -36);
  riverZone.add(sunGroup);
  const sunCore = new THREE.Mesh(
    T(new THREE.SphereGeometry(2.2, 24, 16)),
    T(new THREE.MeshBasicMaterial({ color: 0xffe484, toneMapped: false, fog: false }))
  );
  const sunHaloMat = T(new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false, fog: false }));
  const sunHalo = new THREE.Mesh(T(new THREE.CircleGeometry(3.8, 32)), sunHaloMat);
  sunHalo.position.z = -0.2;
  const sunRings = [0, 1, 2].map((i) => {
    const r = new THREE.Mesh(
      T(new THREE.RingGeometry(2.6 + i * 1.1, 2.95 + i * 1.1, 32)),
      T(new THREE.MeshBasicMaterial({ color: 0xffd068, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, fog: false }))
    );
    sunGroup.add(r);
    return r;
  });
  sunGroup.add(sunCore, sunHalo);
  sunGroup.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw) || lastAnim(raw, 'off', tRel)) {
      sunGroup.visible = false;
      return;
    }
    sunGroup.visible = true;
    const pulse = 1 + 0.06 * Math.sin(tRel * 6.0);
    sunHalo.scale.setScalar(pulse);
    sunRings.forEach((r, i) => {
      const s = 1 + 0.09 * Math.sin(tRel * 4.5 - i * 1.4);
      r.scale.set(s * (1 + 0.04 * Math.cos(tRel * 9 + i)), s, 1);
      r.material.opacity = 0.22 + 0.1 * Math.sin(tRel * 5 - i);
    });
  };
  props.sun = sunGroup;

  // ============================================================================
  // ZONE 2: PARLIAMENT DEBATING CHAMBER INTERIOR ([0, 0, -68])
  // ============================================================================
  const chamberZone = new THREE.Group();
  chamberZone.position.set(...CHAMBER_ORIGIN);
  group.add(chamberZone);

  const floorTex = canvasTex(256, 256, (g) => {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        g.fillStyle = (x + y) % 2 ? '#594230' : '#7a5c44';
        g.fillRect(x * 64, y * 64, 64, 64);
      }
    }
  }, T);
  floorTex.repeat.set(4, 5);
  const chamberFloor = new THREE.Mesh(
    T(new THREE.BoxGeometry(13.0, 0.2, 15.0)),
    T(new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: 0.35, clearcoat: 0.7 }))
  );
  chamberFloor.position.y = -0.1;
  chamberFloor.receiveShadow = true;
  chamberZone.add(chamberFloor);

  const oakMat = gloss({ base: '#4f3320', roughness: 0.38 });
  const goldTrim = gloss({ base: '#d9a520', metal: 0.85, roughness: 0.25 });
  const greenLeather = gloss({ base: '#1e6e3e', roughness: 0.36 });

  // Walls (back, left, right, front behind camera) + roof beams
  const backWall = new THREE.Mesh(T(new THREE.BoxGeometry(13.0, 7.6, 0.4)), oakMat);
  backWall.position.set(0, 3.8, -6.4);
  backWall.receiveShadow = true;
  const frontWall = new THREE.Mesh(T(new THREE.BoxGeometry(13.0, 7.6, 0.4)), oakMat);
  frontWall.position.set(0, 3.8, 7.6);
  const leftWall = new THREE.Mesh(T(new THREE.BoxGeometry(0.4, 7.6, 14.4)), oakMat);
  leftWall.position.set(-6.3, 3.8, 0.6);
  const rightWall = new THREE.Mesh(T(new THREE.BoxGeometry(0.4, 7.6, 14.4)), oakMat);
  rightWall.position.set(6.3, 3.8, 0.6);
  const ceiling = new THREE.Mesh(T(new THREE.BoxGeometry(13.0, 0.3, 14.4)), oakMat);
  ceiling.position.set(0, 7.6, 0.6);
  chamberZone.add(backWall, frontWall, leftWall, rightWall, ceiling);

  for (let bz = -4.5; bz <= 4.5; bz += 3.0) {
    const beam = new THREE.Mesh(T(new THREE.BoxGeometry(12.2, 0.42, 0.35)), oakMat);
    beam.position.set(0, 7.2, bz);
    const chanChain = new THREE.Mesh(T(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6)), goldTrim);
    chanChain.position.set(0, 6.4, bz);
    const chanRing = new THREE.Mesh(T(new THREE.TorusGeometry(0.7, 0.05, 8, 20)), goldTrim);
    chanRing.rotation.x = Math.PI / 2;
    chanRing.position.set(0, 5.7, bz);
    chamberZone.add(beam, chanChain, chanRing);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const bulb = new THREE.Mesh(T(new THREE.SphereGeometry(0.09, 8, 8)), T(new THREE.MeshBasicMaterial({ color: 0xffe69c, toneMapped: false })));
      bulb.position.set(Math.cos(a) * 0.7, 5.82, bz + Math.sin(a) * 0.7);
      chamberZone.add(bulb);
    }
  }

  // Dedicated chamber lights so interior reads brightly regardless of world zone coordinates
  const chLight1 = new THREE.PointLight(0xffcf88, 16, 18, 1.3);
  chLight1.position.set(0, 5.2, -1.5);
  const chLight2 = new THREE.PointLight(0xd9e8ff, 10, 16, 1.4);
  chLight2.position.set(0, 3.8, 3.2);
  chamberZone.add(chLight1, chLight2);

  // Speaker's Gothic Canopy Chair (back center)
  const speakerChair = new THREE.Group();
  speakerChair.position.set(0, 0, -4.4);
  const dais = new THREE.Mesh(T(new THREE.BoxGeometry(2.4, 0.32, 1.8)), oakMat);
  dais.position.y = 0.16;
  const chairBack = new THREE.Mesh(T(new THREE.BoxGeometry(1.5, 2.6, 0.32)), oakMat);
  chairBack.position.set(0, 1.5, -0.45);
  const chairCanopy = new THREE.Mesh(T(new THREE.ConeGeometry(1.05, 1.2, 4)), goldTrim);
  chairCanopy.position.set(0, 3.35, -0.2);
  chairCanopy.rotation.y = Math.PI / 4;
  const chairCushion = new THREE.Mesh(T(new THREE.BoxGeometry(1.1, 0.25, 0.8)), greenLeather);
  chairCushion.position.set(0, 0.56, 0);
  speakerChair.add(dais, chairBack, chairCanopy, chairCushion);
  chamberZone.add(speakerChair);

  // Clerk's Table of the House + brass Mace + Dispatch boxes
  const clerkTable = new THREE.Group();
  clerkTable.position.set(0, 0, -1.2);
  const tblTop = new THREE.Mesh(T(new THREE.BoxGeometry(2.2, 0.16, 1.4)), oakMat);
  tblTop.position.y = 0.84;
  tblTop.castShadow = tblTop.receiveShadow = true;
  const tblBase = new THREE.Mesh(T(new THREE.BoxGeometry(1.9, 0.76, 1.1)), oakMat);
  tblBase.position.y = 0.38;
  const mace = new THREE.Mesh(T(new THREE.CylinderGeometry(0.05, 0.04, 1.15, 10)), goldTrim);
  mace.rotation.z = Math.PI / 2;
  mace.position.set(0, 0.98, 0.35);
  const maceHead = new THREE.Mesh(T(new THREE.SphereGeometry(0.11, 12, 10)), goldTrim);
  maceHead.position.set(0.6, 0.98, 0.35);
  for (const dx of [-0.55, 0.55]) {
    const box = new THREE.Mesh(T(new THREE.BoxGeometry(0.42, 0.22, 0.32)), gloss({ base: '#9e2b2b' }));
    box.position.set(dx, 1.02, -0.22);
    clerkTable.add(box);
  }
  clerkTable.add(tblTop, tblBase, mace, maceHead);
  chamberZone.add(clerkTable);

  // Green MP benches on left & right (2 tiers each side)
  for (const side of [-1, 1]) {
    for (let tier = 0; tier < 2; tier++) {
      const bx = side * (3.2 + tier * 1.35);
      const by = tier * 0.42;
      const bench = new THREE.Mesh(T(new THREE.BoxGeometry(1.05, 0.48, 7.6)), greenLeather);
      bench.position.set(bx, by + 0.24, 0.2);
      bench.castShadow = bench.receiveShadow = true;
      const back = new THREE.Mesh(T(new THREE.BoxGeometry(0.22, 0.65, 7.6)), greenLeather);
      back.position.set(bx + side * 0.46, by + 0.65, 0.2);
      chamberZone.add(bench, back);
    }
  }

  // Tall Gothic Windows + soaking blinds (prop "blinds", anim soak {t})
  const blindsGroup = new THREE.Group();
  chamberZone.add(blindsGroup);
  const blindMats = [];
  const blindMeshes = [];
  const dropCount = 36;
  const dropMesh = new THREE.InstancedMesh(
    T(new THREE.SphereGeometry(0.048, 8, 6)),
    T(new THREE.MeshPhysicalMaterial({ color: 0xb8e8ff, roughness: 0.06, clearcoat: 1.0, transparent: true, opacity: 0.85 })),
    dropCount
  );
  dropMesh.frustumCulled = false;
  dropMesh.visible = false;
  blindsGroup.add(dropMesh);

  const windowXs = [-3.6, 0, 3.6];
  const dropSeeds = Array.from({ length: dropCount }, (_, i) => ({
    wx: windowXs[i % 3] + (rand() - 0.5) * 1.4,
    ph: rand(),
    sp: 0.8 + rand() * 0.6,
  }));
  const dropDummy = new THREE.Object3D();

  windowXs.forEach((wx) => {
    const frame = new THREE.Mesh(T(new THREE.BoxGeometry(2.05, 3.9, 0.28)), gloss({ base: '#c4b89e' }));
    frame.position.set(wx, 4.1, -6.12);
    const pane = new THREE.Mesh(
      T(new THREE.PlaneGeometry(1.75, 3.55)),
      T(new THREE.MeshBasicMaterial({ color: 0xffeeb8, toneMapped: false }))
    );
    pane.position.set(wx, 4.1, -5.96);
    chamberZone.add(frame, pane);

    const bMat = T(new THREE.MeshPhysicalMaterial({ color: 0xf0e4c8, roughness: 0.65, clearcoat: 0.1 }));
    blindMats.push(bMat);
    const blindPanel = new THREE.Mesh(T(new THREE.BoxGeometry(1.74, 3.35, 0.08)), bMat);
    blindPanel.position.set(wx, 4.15, -5.85);
    blindsGroup.add(blindPanel);
    blindMeshes.push(blindPanel);
    // Slats texture lines
    for (let s = 0; s < 10; s++) {
      const slat = new THREE.Mesh(T(new THREE.BoxGeometry(1.7, 0.04, 0.1)), gloss({ base: '#8c7e64' }));
      slat.position.set(wx, 2.75 + s * 0.31, -5.82);
      blindsGroup.add(slat);
    }
  });

  blindsGroup.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      blindsGroup.visible = false;
      return;
    }
    blindsGroup.visible = true;
    const sk = lastAnim(raw, 'soak', tRel);
    const wet = sk ? clamp((tRel - (sk.t ?? 0)) / Math.max(0.1, sk.dur ?? 0.45), 0, 1) : 0;
    const dryCol = new THREE.Color(0xf0e4c8);
    const wetCol = new THREE.Color(0x6e8c78);
    blindMats.forEach((m) => {
      m.color.copy(dryCol).lerp(wetCol, wet);
      m.roughness = lerp(0.65, 0.12, wet);
      m.clearcoat = lerp(0.1, 1.0, wet);
    });
    blindMeshes.forEach((m, i) => {
      m.rotation.z = wet * (i % 2 ? 0.025 : -0.02);
      m.position.y = 4.15 - wet * 0.08;
    });
    dropMesh.visible = wet > 0.15;
    if (dropMesh.visible) {
      dropSeeds.forEach((d, i) => {
        const u = ((tRel * d.sp + d.ph) % 1 + 1) % 1;
        dropDummy.position.set(d.wx, lerp(5.7, 1.8, u), -5.72);
        dropDummy.scale.set(0.8, 1.6, 0.8);
        dropDummy.updateMatrix();
        dropMesh.setMatrixAt(i, dropDummy.matrix);
      });
      dropMesh.instanceMatrix.needsUpdate = true;
    }
  };
  props.blinds = blindsGroup;

  // Bouncing rolled sewer plan (prop "plan", anim bounce {t})
  const planGroup = new THREE.Group();
  chamberZone.add(planGroup);
  const planRoll = new THREE.Mesh(T(new THREE.CylinderGeometry(0.11, 0.11, 0.85, 16)), gloss({ base: '#f4efe2' }));
  planRoll.rotation.z = Math.PI / 2;
  const planBand = new THREE.Mesh(T(new THREE.CylinderGeometry(0.118, 0.118, 0.12, 16)), gloss({ base: '#c9302c' }));
  planBand.rotation.z = Math.PI / 2;
  planGroup.add(planRoll, planBand);
  planGroup.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const b = lastAnim(raw, 'bounce', tRel);
    if (isHidden(raw) || !b) {
      planGroup.visible = false;
      return;
    }
    planGroup.visible = true;
    const u = clamp((tRel - (b.t ?? 0)) / Math.max(0.1, b.dur ?? 0.65), 0, 1);
    const arc = Math.sin(u * Math.PI);
    const z = u < 0.45 ? lerp(2.0, -0.4, u / 0.45) : lerp(-0.4, 2.3, (u - 0.45) / 0.55);
    planGroup.position.set(lerp(0.3, -0.5, u), 1.05 + arc * 0.95, z);
    planGroup.rotation.set(u * 12, u * 4, u * 6);
  };
  props.plan = planGroup;

  // ============================================================================
  // ZONE 3: STREET CUTAWAY ([68, 0, 0])
  // ============================================================================
  const streetZone = new THREE.Group();
  streetZone.position.set(...STREET_ORIGIN);
  group.add(streetZone);

  // Sidewalks & surrounding cobble street
  const pavementMat = gloss({ base: '#b5afa2', roughness: 0.5 });
  const sideN = new THREE.Mesh(T(new THREE.BoxGeometry(36, 0.25, 10)), pavementMat);
  sideN.position.set(0, -0.05, -7.8);
  sideN.receiveShadow = true;
  const sideS = new THREE.Mesh(T(new THREE.BoxGeometry(36, 0.25, 11)), pavementMat);
  sideS.position.set(0, -0.05, 8.3);
  sideS.receiveShadow = true;
  const cobbleW = new THREE.Mesh(T(new THREE.BoxGeometry(12, 0.2, 5.6)), cobbleMat);
  cobbleW.position.set(-12, -0.1, 0);
  cobbleW.receiveShadow = true;
  const cobbleE = new THREE.Mesh(T(new THREE.BoxGeometry(12, 0.2, 5.6)), cobbleMat);
  cobbleE.position.set(12, -0.1, 0);
  cobbleE.receiveShadow = true;
  streetZone.add(sideN, sideS, cobbleW, cobbleE);

  // Victorian houses + apothecary on north side of street
  [-11, -7.2, -3.4, 0.4, 4.2, 8.0, 11.8].forEach((hx, i) => {
    const col = ['#b85c44', '#d4b886', '#4a6b82', '#9e4c3f', '#c9a66b', '#627858', '#8a5c44'][i];
    const h = buildTerraceHouse(3.5, 4.2 + (i % 3) * 0.6, 4.0, col, '#363b42', T, true);
    h.position.set(hx, 0, -6.5);
    streetZone.add(h);
  });

  // Water pump, street lamps, barrels, cart, and doctor's Gladstone bag
  const pump = new THREE.Group();
  pump.position.set(-2.6, 0, -3.2);
  const pumpBody = new THREE.Mesh(T(new THREE.CylinderGeometry(0.14, 0.18, 1.35, 10)), gloss({ base: '#2c3035' }));
  pumpBody.position.y = 0.675;
  const pumpSpout = new THREE.Mesh(T(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 8)), gloss({ base: '#2c3035' }));
  pumpSpout.rotation.x = Math.PI / 2;
  pumpSpout.position.set(0, 0.85, 0.24);
  const pumpHandle = new THREE.Mesh(T(new THREE.BoxGeometry(0.06, 0.65, 0.06)), gloss({ base: '#2c3035' }));
  pumpHandle.rotation.z = 0.45;
  pumpHandle.position.set(0.24, 1.0, 0);
  const bucket = new THREE.Mesh(T(new THREE.CylinderGeometry(0.22, 0.18, 0.36, 12)), gloss({ base: '#8c6239' }));
  bucket.position.set(0, 0.18, 0.42);
  pump.add(pumpBody, pumpSpout, pumpHandle, bucket);
  streetZone.add(pump);

  for (const lx of [-5.5, 1.8, 7.5]) {
    const lp = buildLampPost(2.6, T, false);
    lp.position.set(lx, 0, -3.2);
    streetZone.add(lp);
  }
  const docBag = new THREE.Group();
  docBag.position.set(0.18, 0, 2.35);
  const bagBody = new THREE.Mesh(T(new THREE.BoxGeometry(0.46, 0.3, 0.22)), gloss({ base: '#1e1b18' }));
  bagBody.position.y = 0.16;
  bagBody.castShadow = true;
  const bagClasp = new THREE.Mesh(T(new THREE.BoxGeometry(0.08, 0.06, 0.24)), gloss({ base: '#e8b84a', metal: 1 }));
  bagClasp.position.y = 0.29;
  const bagHandle = new THREE.Mesh(T(new THREE.TorusGeometry(0.09, 0.022, 6, 12, Math.PI)), gloss({ base: '#1e1b18' }));
  bagHandle.position.y = 0.32;
  docBag.add(bagBody, bagClasp, bagHandle);
  streetZone.add(docBag);

  const handcart = new THREE.Group();
  handcart.position.set(4.5, 0, -2.5);
  const cartBed = new THREE.Mesh(T(new THREE.BoxGeometry(1.4, 0.35, 0.85)), gloss({ base: '#8c5a2b' }));
  cartBed.position.y = 0.55;
  for (const s of [-1, 1]) {
    const wheel = new THREE.Mesh(T(new THREE.TorusGeometry(0.32, 0.05, 8, 16)), gloss({ base: '#3d2a18' }));
    wheel.position.set(0, 0.32, s * 0.46);
    handcart.add(wheel);
  }
  handcart.add(cartBed);
  streetZone.add(handcart);

  // Underground cutaway pit + sliding street slabs (prop "streetcut", anim cutaway {t, dur})
  const streetCut = new THREE.Group();
  streetZone.add(streetCut);

  const earthMat = gloss({ base: '#5e432e', roughness: 0.65 });
  const clayMat = gloss({ base: '#453020', roughness: 0.7 });
  const inkEdgeMat = T(new THREE.LineBasicMaterial({ color: 0x0a0204 }));

  // Pit walls + floor
  const pitBack = new THREE.Mesh(T(new THREE.BoxGeometry(12.2, 5.2, 0.4)), earthMat);
  pitBack.position.set(0, -2.6, -2.9);
  const pitLeft = new THREE.Mesh(T(new THREE.BoxGeometry(0.4, 5.2, 6.2)), clayMat);
  pitLeft.position.set(-6.1, -2.6, 0);
  const pitRight = new THREE.Mesh(T(new THREE.BoxGeometry(0.4, 5.2, 6.2)), clayMat);
  pitRight.position.set(6.1, -2.6, 0);
  const pitFloor = new THREE.Mesh(T(new THREE.BoxGeometry(12.4, 0.4, 6.2)), clayMat);
  pitFloor.position.set(0, -5.2, 0);
  streetCut.add(pitBack, pitLeft, pitRight, pitFloor);

  // Inked cross-section cut faces along the pit edge (allowed by _COMMON rule 4)
  const rimFrame = new THREE.Mesh(T(new THREE.BoxGeometry(12.2, 0.14, 0.14)), gloss({ base: '#2c221b' }));
  rimFrame.position.set(0, -0.05, 2.8);
  rimFrame.add(new THREE.LineSegments(T(new THREE.EdgesGeometry(rimFrame.geometry, 30)), inkEdgeMat));
  streetCut.add(rimFrame);

  // Small brick street sewer pipe descending from upper left into the giant oval brick tunnel
  const smallCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.5, -1.1, -1.9),
    new THREE.Vector3(-2.0, -1.4, -0.8),
    new THREE.Vector3(-0.6, -2.1, 0.0),
  ]);
  const smallSewer = new THREE.Mesh(T(new THREE.TubeGeometry(smallCurve, 20, 0.42, 16, false)), brickMat);
  streetCut.add(smallSewer);

  // Giant oval brick tunnel cross-section below (centered at y = -3.3, z = 0)
  const cutTunnelProf = buildOvalTunnelProfile(1.45, 1.75, 0.34);
  const cutTunnelGeo = T(new THREE.ExtrudeGeometry(cutTunnelProf, { depth: 11.4, bevelEnabled: false }));
  cutTunnelGeo.translate(0, 0, -5.7);
  cutTunnelGeo.rotateY(Math.PI / 2);
  const cutTunnelMesh = new THREE.Mesh(cutTunnelGeo, wetBrickMat);
  cutTunnelMesh.position.set(0, -3.25, 0);
  cutTunnelMesh.add(new THREE.LineSegments(T(new THREE.EdgesGeometry(cutTunnelGeo, 35)), inkEdgeMat));
  streetCut.add(cutTunnelMesh);

  const cutWater = new THREE.Mesh(
    T(new THREE.BoxGeometry(11.4, 0.38, 2.2)),
    T(new THREE.MeshPhysicalMaterial({ color: 0x2b758a, roughness: 0.1, clearcoat: 1 }))
  );
  cutWater.position.set(0, -4.35, 0);
  streetCut.add(cutWater);

  // Two parting cobbled street cover slabs
  const slabF = new THREE.Mesh(T(new THREE.BoxGeometry(12.0, 0.24, 2.85)), cobbleMat);
  slabF.receiveShadow = true;
  const slabB = new THREE.Mesh(T(new THREE.BoxGeometry(12.0, 0.24, 2.85)), cobbleMat);
  slabB.receiveShadow = true;
  streetCut.add(slabF, slabB);

  streetCut.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      streetCut.visible = false;
      return;
    }
    streetCut.visible = true;
    const c = lastAnim(raw, 'cutaway', tRel) || firstAnim(raw, 'cutaway');
    let k = 0;
    if (c) {
      k = lerp(c.from ?? 0, c.to ?? 1, ease.inOutCubic(clamp((tRel - (c.t ?? 0)) / Math.max(0.05, c.dur ?? 1.0), 0, 1)));
    }
    slabF.position.set(0, -0.08 - k * 0.35, 1.42 + k * 2.9);
    slabB.position.set(0, -0.08 - k * 0.35, -1.42 - k * 2.9);
    slabF.visible = k < 0.96;
    slabB.visible = k < 0.96;
  };
  props.streetcut = streetCut;

  // ============================================================================
  // ZONE 4: TOP-DOWN TOY MAP OF LONDON ([-40, 0, -110])
  // ============================================================================
  const mapZone = new THREE.Group();
  mapZone.position.set(...MAP_ORIGIN);
  group.add(mapZone);

  const mapTex = canvasTex(512, 320, (g) => {
    const rr = rng('map:grid');
    g.fillStyle = '#dcd2ac';
    g.fillRect(0, 0, 512, 320);
    // Green park patches
    g.fillStyle = '#89b36b';
    g.fillRect(42, 60, 72, 48);
    g.fillRect(110, 22, 64, 42);
    g.fillRect(180, 210, 68, 44);
    // Street grid
    g.strokeStyle = 'rgba(130,115,85,0.45)';
    g.lineWidth = 2;
    for (let x = 16; x < 512; x += 22) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + (rr() - 0.5) * 14, 320);
      g.stroke();
    }
    for (let y = 16; y < 320; y += 22) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(512, y + (rr() - 0.5) * 10);
      g.stroke();
    }
  }, T, false);

  const mapBoard = new THREE.Mesh(
    T(new THREE.BoxGeometry(26, 0.5, 15)),
    T(new THREE.MeshPhysicalMaterial({ map: mapTex, roughness: 0.45, clearcoat: 0.4 }))
  );
  mapBoard.position.y = -0.25;
  mapBoard.receiveShadow = true;
  mapZone.add(mapBoard);

  // Raised wooden frame around map
  const frameWood = gloss({ base: '#52341e', roughness: 0.35 });
  for (const [fx, fz, fw, fd] of [[0, -7.75, 27, 0.5], [0, 7.75, 27, 0.5], [-13.25, 0, 0.5, 16], [13.25, 0, 0.5, 16]]) {
    const rim = new THREE.Mesh(T(new THREE.BoxGeometry(fw, 0.85, fd)), frameWood);
    rim.position.set(fx, -0.05, fz);
    rim.castShadow = true;
    mapZone.add(rim);
  }

  // Winding Thames on the map widening eastward into the sea
  const mapRiverPts = [
    new THREE.Vector3(-12.5, 0.05, 1.4),
    new THREE.Vector3(-8.0, 0.05, -0.4),
    new THREE.Vector3(-3.5, 0.05, 1.2),
    new THREE.Vector3(1.5, 0.05, -0.8),
    new THREE.Vector3(6.5, 0.05, 0.4),
    new THREE.Vector3(12.5, 0.05, 0.0),
  ];
  const mapRiverCurve = new THREE.CatmullRomCurve3(mapRiverPts);
  const mapRiverGeo = T(new THREE.TubeGeometry(mapRiverCurve, 48, 0.72, 10, false));
  mapRiverGeo.scale(1, 0.14, 1);
  const mapRiverMesh = new THREE.Mesh(mapRiverGeo, gloss({ base: '#2c829e', roughness: 0.12, clearcoat: 1.0 }));
  mapZone.add(mapRiverMesh);

  // Sea estuary wedge on the far east (+X)
  const estuary = new THREE.Mesh(T(new THREE.BoxGeometry(4.2, 0.08, 6.2)), gloss({ base: '#1e6e96', roughness: 0.1 }));
  estuary.position.set(11.2, 0.03, 0.0);
  mapZone.add(estuary);

  // Mini 3D toy landmarks & city blocks on map
  const miniBlockMat = gloss({ base: '#c99b68', roughness: 0.45 });
  const miniBlockMat2 = gloss({ base: '#a65c4a', roughness: 0.45 });
  const mapRng = rng('map:blocks');
  for (let i = 0; i < 36; i++) {
    const bx = -10.5 + (i % 9) * 2.4 + (mapRng() - 0.5) * 0.6;
    const bz = (i < 18 ? -4.2 : 3.8) + (mapRng() - 0.5) * 3.0;
    const h = 0.25 + mapRng() * 0.45;
    const b = new THREE.Mesh(T(new THREE.BoxGeometry(0.95 + mapRng() * 0.6, h, 0.8 + mapRng() * 0.5)), i % 3 ? miniBlockMat : miniBlockMat2);
    b.position.set(bx, h * 0.5, bz);
    b.castShadow = true;
    mapZone.add(b);
  }
  // Mini Parliament + Big Ben, St Paul's dome, Tower of London
  const miniParl = new THREE.Mesh(T(new THREE.BoxGeometry(1.4, 0.55, 0.65)), gloss({ base: '#e0b96c' }));
  miniParl.position.set(-4.2, 0.28, -1.6);
  const miniBen = new THREE.Mesh(T(new THREE.BoxGeometry(0.32, 1.35, 0.32)), gloss({ base: '#e0b96c' }));
  miniBen.position.set(-3.4, 0.68, -1.6);
  const miniPauls = new THREE.Mesh(T(new THREE.SphereGeometry(0.55, 14, 10)), gloss({ base: '#e8e2d5' }));
  miniPauls.position.set(0.4, 0.45, -2.2);
  const miniTower = new THREE.Mesh(T(new THREE.BoxGeometry(0.95, 0.72, 0.95)), gloss({ base: '#b0a696' }));
  miniTower.position.set(4.5, 0.36, -1.7);
  mapZone.add(miniParl, miniBen, miniPauls, miniTower);

  // Sewer network lines on map (prop "map", anim draw {t, dur, from, to})
  const mapProp = new THREE.Group();
  mapZone.add(mapProp);
  const streetLineMat = gloss({ base: '#38b6ff', emissive: '#38b6ff', emissiveIntensity: 0.45 });
  const interceptorMat = gloss({ base: '#ff9f1c', emissive: '#ff9f1c', emissiveIntensity: 0.5 });

  const streetLines = [];
  for (let i = 0; i < 18; i++) {
    const sx = -9.6 + (i % 9) * 2.0;
    const isNorth = i < 9;
    const zStart = isNorth ? -6.2 : 6.2;
    const zEnd = isNorth ? -1.4 : 1.4;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.14, zStart),
      new THREE.Vector3(sx + (isNorth ? 0.35 : -0.35), 0.15, lerp(zStart, zEnd, 0.5)),
      new THREE.Vector3(sx + 0.5, 0.16, zEnd),
    ]);
    const geo = T(new THREE.TubeGeometry(curve, 20, 0.055, 6, false));
    const idxCount = geo.index.count;
    const mesh = new THREE.Mesh(geo, streetLineMat);
    mapProp.add(mesh);
    streetLines.push({ mesh, geo, idxCount });
  }

  // 3 thick interceptors running along the river and out east to the sea
  const interceptorCurves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-10.5, 0.22, -3.4),
      new THREE.Vector3(-4.5, 0.22, -2.6),
      new THREE.Vector3(1.5, 0.22, -1.9),
      new THREE.Vector3(7.0, 0.22, -0.9),
      new THREE.Vector3(11.6, 0.22, -0.3),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-9.5, 0.24, -1.1),
      new THREE.Vector3(-3.5, 0.24, -0.1),
      new THREE.Vector3(1.5, 0.24, -1.3),
      new THREE.Vector3(6.8, 0.24, -0.4),
      new THREE.Vector3(11.6, 0.24, -0.1),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-10.0, 0.22, 2.4),
      new THREE.Vector3(-3.5, 0.22, 2.3),
      new THREE.Vector3(2.0, 0.22, 1.5),
      new THREE.Vector3(7.5, 0.22, 1.2),
      new THREE.Vector3(11.6, 0.22, 0.4),
    ]),
  ];
  const interceptors = interceptorCurves.map((curve) => {
    const geo = T(new THREE.TubeGeometry(curve, 40, 0.15, 8, false));
    const idxCount = geo.index.count;
    const mesh = new THREE.Mesh(geo, interceptorMat);
    mapProp.add(mesh);
    return { curve, mesh, geo, idxCount };
  });

  // Animated flow beads moving east toward the sea along the 3 interceptors
  const beadCount = 24;
  const beadMesh = new THREE.InstancedMesh(
    T(new THREE.SphereGeometry(0.18, 10, 8)),
    T(new THREE.MeshBasicMaterial({ color: 0xffe484, toneMapped: false })),
    beadCount
  );
  beadMesh.frustumCulled = false;
  mapProp.add(beadMesh);
  const beadDummy = new THREE.Object3D();

  mapProp.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      mapProp.visible = false;
      return;
    }
    mapProp.visible = true;
    const d = lastAnim(raw, 'draw', tRel) || firstAnim(raw, 'draw');
    let k = 1;
    if (d) {
      k = lerp(d.from ?? 0, d.to ?? 1, clamp((tRel - (d.t ?? 0)) / Math.max(0.05, d.dur ?? 2.0), 0, 1));
    }
    const streetU = clamp(k / 0.45, 0, 1);
    streetLines.forEach((sl, i) => {
      const localU = clamp(streetU * 1.3 - (i % 9) * 0.035, 0, 1);
      sl.mesh.visible = localU > 0.005;
      sl.geo.setDrawRange(0, Math.floor(localU * sl.idxCount));
    });
    const interU = clamp((k - 0.42) / 0.58, 0, 1);
    interceptors.forEach((ic) => {
      ic.mesh.visible = interU > 0.005;
      ic.geo.setDrawRange(0, Math.floor(interU * ic.idxCount));
    });
    beadMesh.visible = interU > 0.12;
    if (beadMesh.visible) {
      for (let i = 0; i < beadCount; i++) {
        const ic = interceptors[i % 3];
        const u = ((tRel * 0.55 + (i / beadCount)) % 1 + 1) % 1;
        if (u <= interU) {
          const pt = ic.curve.getPointAt(u);
          beadDummy.position.copy(pt).add(new THREE.Vector3(0, 0.1, 0));
          beadDummy.scale.setScalar(1.0);
        } else {
          beadDummy.position.set(0, -10, 0);
          beadDummy.scale.setScalar(0.001);
        }
        beadDummy.updateMatrix();
        beadMesh.setMatrixAt(i, beadDummy.matrix);
      }
      beadMesh.instanceMatrix.needsUpdate = true;
    }
  };
  props.map = mapProp;

  // ============================================================================
  // ZONE 5: GIANT OVAL BRICK TUNNEL ([0, 0, 72])
  // ============================================================================
  const tunnelZone = new THREE.Group();
  tunnelZone.position.set(...TUNNEL_ORIGIN);
  group.add(tunnelZone);

  const tunnelProp = new THREE.Group();
  tunnelZone.add(tunnelProp);

  const RINGS = 20;
  const ringProfile = buildOvalTunnelProfile(1.85, 2.25, 0.45);
  const ringGeo = T(new THREE.ExtrudeGeometry(ringProfile, { depth: 0.96, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }));
  ringGeo.translate(0, 0, -0.48);
  const rings = [];
  for (let i = 0; i < RINGS; i++) {
    const z = -14 + i * 1.0;
    const rg = new THREE.Group();
    rg.position.set(0, 2.2, z);
    const brickRing = new THREE.Mesh(ringGeo, wetBrickMat);
    brickRing.receiveShadow = true;
    rg.add(brickRing);

    // Every 3rd ring has a worker's glowing brass lantern & iron hook
    if (i % 3 === 1) {
      const side = (Math.floor(i / 3) % 2) ? 1 : -1;
      const hook = new THREE.Mesh(T(new THREE.BoxGeometry(0.32, 0.06, 0.06)), ironPipeMat);
      hook.position.set(side * 1.55, 0.55, 0);
      const lanternBody = new THREE.Mesh(
        T(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 10)),
        T(new THREE.MeshBasicMaterial({ color: 0xffdf80, toneMapped: false }))
      );
      lanternBody.position.set(side * 1.42, 0.32, 0);
      const cap = new THREE.Mesh(T(new THREE.ConeGeometry(0.19, 0.14, 10)), ironPipeMat);
      cap.position.set(side * 1.42, 0.54, 0);
      rg.add(hook, lanternBody, cap);
    }
    tunnelProp.add(rg);
    rings.push(rg);
  }

  // Tunnel warm illumination + back-end glow + flowing water channel
  const tLight1 = new THREE.PointLight(0xffbe66, 22, 22, 1.2);
  tLight1.position.set(0, 2.8, -4.0);
  const tLight2 = new THREE.PointLight(0xffb355, 20, 22, 1.2);
  tLight2.position.set(0, 2.8, 4.0);
  const tLightFill = new THREE.PointLight(0x88b4d8, 12, 24, 1.3);
  tLightFill.position.set(0, 2.2, 8.0);
  tunnelZone.add(tLight1, tLight2, tLightFill);

  const tunnelWaterGeo = T(new THREE.PlaneGeometry(2.6, 22, 10, 44));
  tunnelWaterGeo.rotateX(-Math.PI / 2);
  const tunnelWaterBase = Float32Array.from(tunnelWaterGeo.attributes.position.array);
  const tunnelWaterMat = T(new THREE.MeshPhysicalMaterial({ color: 0x2a6d82, roughness: 0.08, clearcoat: 1.0 }));
  const tunnelWater = new THREE.Mesh(tunnelWaterGeo, tunnelWaterMat);
  tunnelWater.position.set(0, 0.52, -4);
  tunnelZone.add(tunnelWater);

  // Workers' wooden centring arch + brick stack + wheelbarrow inside tunnel
  const centring = new THREE.Mesh(T(new THREE.TorusGeometry(1.7, 0.1, 8, 24, Math.PI)), gloss({ base: '#9e6b36' }));
  centring.position.set(0, 2.2, 0.5);
  const brickStack = new THREE.Mesh(T(new THREE.BoxGeometry(0.75, 0.55, 0.7)), brickMat);
  brickStack.position.set(-1.1, 0.8, 2.2);
  const wheelBarrow = new THREE.Mesh(T(new THREE.BoxGeometry(0.65, 0.38, 0.85)), gloss({ base: '#6e4724' }));
  wheelBarrow.position.set(1.05, 0.85, 1.5);
  tunnelZone.add(centring, brickStack, wheelBarrow);

  updaters.push((t) => {
    const p = tunnelWaterGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = tunnelWaterBase[i * 3];
      const z = tunnelWaterBase[i * 3 + 2];
      p.setY(i, 0.045 * Math.sin(z * 1.4 - t * 6.5 + x * 1.1));
    }
    p.needsUpdate = true;
    tunnelWaterGeo.computeVertexNormals();
  });

  tunnelProp.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      tunnelProp.visible = false;
      return;
    }
    tunnelProp.visible = true;
    const b = lastAnim(raw, 'build', tRel) || firstAnim(raw, 'build');
    let k = 1;
    if (b) {
      k = lerp(b.from ?? 0, b.to ?? 1, clamp((tRel - (b.t ?? 0)) / Math.max(0.05, b.dur ?? 1.8), 0, 1));
    }
    rings.forEach((rg, i) => {
      const u = clamp(k * RINGS - i, 0, 1);
      rg.visible = u > 0.01;
      rg.scale.setScalar(u > 0 ? ease.outBack(u) : 1);
    });
  };
  props.tunnel = tunnelProp;

  // ============================================================================
  // ZONE 6: VICTORIA EMBANKMENT TODAY ([68, 0, -68])
  // ============================================================================
  const embZone = new THREE.Group();
  embZone.position.set(...EMBANKMENT_ORIGIN);
  group.add(embZone);

  // Clean sparkling blue Thames
  const cleanRiverGeo = T(new THREE.PlaneGeometry(92, 22, 60, 18));
  cleanRiverGeo.rotateX(-Math.PI / 2);
  const cleanRiverBase = Float32Array.from(cleanRiverGeo.attributes.position.array);
  const cleanRiverMat = T(new THREE.MeshPhysicalMaterial({ color: 0x1e84c4, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.04 }));
  const cleanRiver = new THREE.Mesh(cleanRiverGeo, cleanRiverMat);
  cleanRiver.position.set(0, WATER_Y, -16);
  cleanRiver.receiveShadow = true;
  embZone.add(cleanRiver);

  // Sleek white pleasure cruiser gliding along the clean blue river
  const cruiser = new THREE.Group();
  const cHull = new THREE.Mesh(T(new THREE.BoxGeometry(4.2, 0.7, 1.4)), gloss({ base: '#f4f2eb' }));
  cHull.position.y = 0.25;
  const cStripe = new THREE.Mesh(T(new THREE.BoxGeometry(4.24, 0.16, 1.44)), gloss({ base: '#2165a6' }));
  cStripe.position.y = 0.45;
  const cCabin = new THREE.Mesh(T(new THREE.BoxGeometry(2.2, 0.55, 1.1)), gloss({ base: '#f4f2eb' }));
  cCabin.position.set(-0.2, 0.85, 0);
  const cGlass = new THREE.Mesh(T(new THREE.BoxGeometry(2.24, 0.24, 1.14)), gloss({ base: '#2c4c69', roughness: 0.1 }));
  cGlass.position.set(-0.2, 0.9, 0);
  cruiser.add(cHull, cStripe, cCabin, cGlass);
  embZone.add(cruiser);

  updaters.push((t) => {
    const p = cleanRiverGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = cleanRiverBase[i * 3];
      const z = cleanRiverBase[i * 3 + 2];
      p.setY(i, 0.045 * Math.sin(x * 0.4 - t * 2.1 + z * 0.25));
    }
    p.needsUpdate = true;
    cleanRiverGeo.computeVertexNormals();
    cruiser.position.set(((t * 1.8 + 20) % 44) - 22, WATER_Y + 0.04 * Math.sin(t * 2.2), -11.5);
  });

  // Opposite bank skyline + stone bridge
  const oppBank = new THREE.Mesh(T(new THREE.BoxGeometry(92, 1.2, 12)), gloss({ base: '#708c54' }));
  oppBank.position.set(0, -0.5, -31);
  embZone.add(oppBank);
  for (let i = -5; i <= 5; i++) {
    const bh = 2.6 + ((i * 7 + 19) % 5) * 0.7;
    const bCol = ['#d6d0c4', '#b8c4cc', '#c9a679', '#8a9ea8', '#dfd7c8'][Math.abs(i) % 5];
    const bld = new THREE.Mesh(T(new THREE.BoxGeometry(4.2, bh, 3.6)), gloss({ base: bCol, roughness: 0.4 }));
    bld.position.set(i * 6.2, bh * 0.5, -28.5);
    embZone.add(bld);
  }
  const embBridge = buildStoneBridge(22, -16, T);
  embBridge.position.x = -17;
  embZone.add(embBridge);

  // Wide stone promenade deck (leaving cutaway opening at [0, -2..+4, z = +1.5] handled by cutaway prop)
  const promMat = gloss({ base: '#ded8ca', roughness: 0.46 });
  const promNorth = new THREE.Mesh(T(new THREE.BoxGeometry(84, 0.4, 5.2)), promMat);
  promNorth.position.set(0, -0.2, -2.5);
  promNorth.receiveShadow = true;
  const promLeft = new THREE.Mesh(T(new THREE.BoxGeometry(35, 0.4, 10)), promMat);
  promLeft.position.set(-24.5, -0.2, 5.0);
  promLeft.receiveShadow = true;
  const promRight = new THREE.Mesh(T(new THREE.BoxGeometry(35, 0.4, 10)), promMat);
  promRight.position.set(24.5, -0.2, 5.0);
  promRight.receiveShadow = true;
  const embWall = new THREE.Mesh(T(new THREE.BoxGeometry(84, 1.5, 0.75)), copingMat);
  embWall.position.set(0, -0.7, -5.2);
  embWall.castShadow = embWall.receiveShadow = true;
  const parapet = new THREE.Mesh(T(new THREE.BoxGeometry(84, 0.65, 0.45)), copingMat);
  parapet.position.set(0, 0.32, -5.2);
  embZone.add(promNorth, promLeft, promRight, embWall, parapet);

  // Trees, dolphin lamp posts, flowerbeds & green park benches along Embankment
  for (let x = -18; x <= 18; x += 6) {
    const lp = buildLampPost(2.8, T, true);
    lp.position.set(x, 0, -4.6);
    embZone.add(lp);
  }
  for (const tx of [-15, -9.5, -4.5, 3.8, 9.2, 15.0]) {
    const tr = buildPlaneTree(0.92 + (Math.abs(tx) % 3) * 0.1, T);
    tr.position.set(tx, 0, -3.9);
    embZone.add(tr);
  }
  for (const bx of [-7.0, -1.8, 6.2, 12.0]) {
    const bench = new THREE.Mesh(T(new THREE.BoxGeometry(1.65, 0.46, 0.55)), greenLeather);
    bench.position.set(bx, 0.23, -4.2);
    bench.castShadow = true;
    const fbed = new THREE.Mesh(T(new THREE.BoxGeometry(2.1, 0.28, 0.95)), gloss({ base: '#5c422c' }));
    fbed.position.set(bx + 2.2, 0.14, -4.3);
    const blooms = new THREE.Mesh(T(new THREE.BoxGeometry(1.9, 0.22, 0.75)), gloss({ base: '#e05a6e' }));
    blooms.position.set(bx + 2.2, 0.34, -4.3);
    embZone.add(bench, fbed, blooms);
  }

  // Embankment cutaway under the promenade (prop "cutaway", anim show {t, dur})
  const embCutaway = new THREE.Group();
  embZone.add(embCutaway);

  const ePitBack = new THREE.Mesh(T(new THREE.BoxGeometry(14.0, 4.6, 0.4)), earthMat);
  ePitBack.position.set(0, -2.3, -0.2);
  const ePitLeft = new THREE.Mesh(T(new THREE.BoxGeometry(0.4, 4.6, 5.2)), clayMat);
  ePitLeft.position.set(-7.0, -2.3, 2.2);
  const ePitRight = new THREE.Mesh(T(new THREE.BoxGeometry(0.4, 4.6, 5.2)), clayMat);
  ePitRight.position.set(7.0, -2.3, 2.2);
  const ePitFloor = new THREE.Mesh(T(new THREE.BoxGeometry(14.0, 0.4, 5.2)), clayMat);
  ePitFloor.position.set(0, -4.5, 2.2);
  const embTunnelGeo = T(new THREE.ExtrudeGeometry(buildOvalTunnelProfile(1.35, 1.6, 0.32), { depth: 13.6, bevelEnabled: false }));
  embTunnelGeo.translate(0, 0, -6.8);
  embTunnelGeo.rotateY(Math.PI / 2);
  const embTunnelMesh = new THREE.Mesh(embTunnelGeo, wetBrickMat);
  embTunnelMesh.position.set(0, -2.55, 1.8);
  embTunnelMesh.add(new THREE.LineSegments(T(new THREE.EdgesGeometry(embTunnelGeo, 35)), inkEdgeMat));
  const embTunnelWater = new THREE.Mesh(
    T(new THREE.BoxGeometry(13.6, 0.35, 2.0)),
    T(new THREE.MeshPhysicalMaterial({ color: 0x26829e, roughness: 0.08, clearcoat: 1 }))
  );
  embTunnelWater.position.set(0, -3.55, 1.8);
  const eLantern = new THREE.Mesh(T(new THREE.SphereGeometry(0.16, 10, 8)), T(new THREE.MeshBasicMaterial({ color: 0xffe48a, toneMapped: false })));
  eLantern.position.set(-1.5, -1.45, 1.8);
  const eLantern2 = eLantern.clone();
  eLantern2.position.set(2.0, -1.45, 1.8);
  const eLight = new THREE.PointLight(0xffcf78, 12, 12, 1.4);
  eLight.position.set(0, -1.6, 2.8);
  embCutaway.add(ePitBack, ePitLeft, ePitRight, ePitFloor, embTunnelMesh, embTunnelWater, eLantern, eLantern2, eLight);

  // Promenade lid covering the cutaway until `show` triggers
  const embCover = new THREE.Mesh(T(new THREE.BoxGeometry(14.0, 0.4, 10.0)), promMat);
  embCover.position.set(0, -0.2, 5.0);
  embCover.receiveShadow = true;
  const embFrontWall = new THREE.Mesh(T(new THREE.BoxGeometry(14.0, 4.4, 0.4)), copingMat);
  embFrontWall.position.set(0, -2.2, 4.6);
  embCutaway.add(embCover, embFrontWall);

  embCutaway.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      embCutaway.visible = false;
      return;
    }
    embCutaway.visible = true;
    const sh = lastAnim(raw, 'show', tRel);
    const hd = lastAnim(raw, 'hide', tRel);
    let k = 0;
    if (sh && (!hd || sh.t >= hd.t)) {
      k = ease.inOutCubic(clamp((tRel - (sh.t ?? 0)) / Math.max(0.05, sh.dur ?? 0.55), 0, 1));
    }
    embCover.position.set(0, -0.2 - k * 4.6, 5.0);
    embCover.visible = k < 0.78;
    embFrontWall.position.y = -2.2 - k * 4.2;
    embFrontWall.visible = k < 0.78;
    eLight.intensity = 14 * k;
  };
  props.cutaway = embCutaway;

  // ============================================================================
  // GLOBAL PROPS USABLE EVERYWHERE: "haze" and "flies"
  // ============================================================================
  const ZONE_CENTRES = {
    river: [0, 0.2, 0],
    parliament: [2.0, 0.8, -10.5],
    chamber: [0, 1.0, -68],
    street: [68, 0.4, 0],
    map: [-40, 0.8, -110],
    tunnel: [0, 1.6, 72],
    embankment: [68, 0.4, -68],
  };

  const anchors = {
    'river.mid': [0, WATER_Y, 0],
    'river.bank': [0, 0, 7.6],
    'river.quay': [-4.5, 0, 8.2],
    'river.baz': [4.0, 0, 7.4],
    'parliament.ext': [8.2, 0, 7.2],
    'chamber.mp1': [-1.6, 0, -68 + 0.5],
    'chamber.mp2': [1.6, 0, -68 + 0.5],
    'chamber.baz': [0.0, 0, -68 + 2.4],
    'chamber.lectern': [-1.4, 0, -68 - 0.9],
    'street.doc': [68 - 0.5, 0, 2.5],
    'street.edge': [68 + 3.5, 0, 3.6],
    'map.center': [...MAP_ORIGIN],
    'tunnel.center': [0, 0.7, 72],
    'embankment.walk1': [68 - 2.2, 0, -68 - 3.2],
    'embankment.walk2': [68 + 2.0, 0, -68 - 3.5],
    'embankment.walk3': [68 - 1.0, 0, -68 - 2.5],
    'embankment.baz': [68 + 0.5, 0, -68 - 2.8],
    'embankment.cut': [68, 0, -68 + 2.0],
  };

  function resolveWorldPos(spec, fallback) {
    if (Array.isArray(spec?.pos) && spec.pos.length === 3) return spec.pos;
    if (Array.isArray(spec?.at) && spec.at.length === 3) return spec.at;
    if (typeof spec?.at === 'string') {
      if (anchors[spec.at]) return anchors[spec.at];
      if (ZONE_CENTRES[spec.at]) return ZONE_CENTRES[spec.at];
    }
    return fallback;
  }

  // Green stink haze (soft translucent wisps rising and drifting)
  const hazeTex = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0.0, 'rgba(166, 212, 68, 0.85)');
    gr.addColorStop(0.45, 'rgba(130, 178, 52, 0.45)');
    gr.addColorStop(1.0, 'rgba(100, 145, 38, 0.0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  }, T, false);

  const HAZE_N = 56;
  const hazeMat = T(new THREE.MeshBasicMaterial({
    map: hazeTex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const hazeMesh = new THREE.InstancedMesh(T(new THREE.PlaneGeometry(2.6, 1.8)), hazeMat, HAZE_N);
  hazeMesh.frustumCulled = false;
  hazeMesh.visible = false;
  group.add(hazeMesh);

  const hazeRand = rng('thames:haze');
  const hazeParts = Array.from({ length: HAZE_N }, () => ({
    u: hazeRand() - 0.5,
    v: hazeRand(),
    w: hazeRand() - 0.5,
    sp: 0.32 + hazeRand() * 0.45,
    ph: hazeRand() * Math.PI * 2,
    sc: 0.75 + hazeRand() * 1.15,
  }));
  const hazeDummy = new THREE.Object3D();

  hazeMesh.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      hazeMesh.visible = false;
      return;
    }
    let level = 0;
    let activeSpec = null;
    for (const a of raw) {
      const dt = tRel - (a.t ?? 0);
      if (dt < 0) continue;
      const dur = Math.max(0.05, a.dur ?? 0.55);
      const u = clamp(dt / dur, 0, 1);
      if (a.do === 'on') {
        level = lerp(level, a.to ?? 1, u);
        activeSpec = a;
      } else if (a.do === 'off') {
        level = lerp(level, 0, u);
      } else if (a.do === 'fade') {
        level = lerp(level, a.to ?? 0.3, u);
        if (!activeSpec) activeSpec = a;
      }
    }
    if (level <= 0.01 || !activeSpec) {
      hazeMesh.visible = false;
      return;
    }
    hazeMesh.visible = true;
    hazeMat.opacity = 0.44 * level;
    const center = resolveWorldPos(activeSpec, [0, 0.3, 0]);
    const area = activeSpec.area || [activeSpec.radius ? activeSpec.radius * 2 : 14, activeSpec.height ?? 4.2, activeSpec.radius ? activeSpec.radius * 2 : 7];
    hazeParts.forEach((p, i) => {
      const lift = ((p.v + tRel * p.sp * 0.32) % 1 + 1) % 1;
      const x = center[0] + p.u * area[0] + Math.sin(tRel * 1.2 + p.ph) * 0.65;
      const y = center[1] + lift * area[1];
      const z = center[2] + p.w * area[2] + Math.cos(tRel * 0.9 + p.ph) * 0.45;
      const fadeScale = Math.sin(lift * Math.PI);
      hazeDummy.position.set(x, y, z);
      hazeDummy.rotation.set(0, Math.sin(tRel * 0.3 + p.ph) * 0.2, 0);
      hazeDummy.scale.setScalar(p.sc * (0.65 + 0.65 * fadeScale));
      hazeDummy.updateMatrix();
      hazeMesh.setMatrixAt(i, hazeDummy.matrix);
    });
    hazeMesh.instanceMatrix.needsUpdate = true;
  };
  props.haze = hazeMesh;

  // Flies swarm (small dark particle swarm)
  const FLIES_N = 64;
  const fliesMat = gloss({ base: '#12130f', roughness: 0.25 });
  const fliesMesh = new THREE.InstancedMesh(T(new THREE.SphereGeometry(0.036, 6, 5)), fliesMat, FLIES_N);
  fliesMesh.frustumCulled = false;
  fliesMesh.visible = false;
  group.add(fliesMesh);

  const flyRand = rng('thames:flies');
  const flyParts = Array.from({ length: FLIES_N }, () => ({
    ox: (flyRand() - 0.5) * 2,
    oy: flyRand(),
    oz: (flyRand() - 0.5) * 2,
    fx: 3.5 + flyRand() * 4.5,
    fy: 4.0 + flyRand() * 5.0,
    fz: 3.2 + flyRand() * 4.2,
    ph: flyRand() * Math.PI * 2,
    s: 0.75 + flyRand() * 0.65,
  }));
  const flyDummy = new THREE.Object3D();

  fliesMesh.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      fliesMesh.visible = false;
      return;
    }
    let level = 0;
    let activeSpec = null;
    for (const a of raw) {
      const dt = tRel - (a.t ?? 0);
      if (dt < 0) continue;
      const dur = Math.max(0.05, a.dur ?? 0.25);
      const u = clamp(dt / dur, 0, 1);
      if (a.do === 'on') {
        level = lerp(level, 1, u);
        activeSpec = a;
      } else if (a.do === 'off') {
        level = lerp(level, 0, u);
      }
    }
    if (level <= 0.01 || !activeSpec) {
      fliesMesh.visible = false;
      return;
    }
    fliesMesh.visible = true;
    const center = resolveWorldPos(activeSpec, [0, 1.0, 0]);
    const rad = activeSpec.radius ?? 3.0;
    const count = clamp(activeSpec.count ?? FLIES_N, 1, FLIES_N);
    for (let i = 0; i < FLIES_N; i++) {
      if (i >= count) {
        flyDummy.position.set(0, -20, 0);
        flyDummy.scale.setScalar(0.001);
      } else {
        const f = flyParts[i];
        flyDummy.position.set(
          center[0] + f.ox * rad * 0.6 + Math.sin(tRel * f.fx + f.ph) * 0.35,
          center[1] + f.oy * (rad * 0.7) + Math.cos(tRel * f.fy + f.ph) * 0.24,
          center[2] + f.oz * rad * 0.6 + Math.sin(tRel * f.fz - f.ph) * 0.35
        );
        flyDummy.scale.setScalar(f.s * level);
      }
      flyDummy.updateMatrix();
      fliesMesh.setMatrixAt(i, flyDummy.matrix);
    }
    fliesMesh.instanceMatrix.needsUpdate = true;
  };
  props.flies = fliesMesh;

  function applyProps(specs, tRel = 0, fps = 30) {
    const done = new Set();
    for (const s of specs || []) {
      const p = props[s.id];
      if (p?.userData?.applyAnim) {
        p.userData.applyAnim(s.anim, tRel, fps);
        done.add(s.id);
      }
    }
    for (const [id, p] of Object.entries(props)) {
      if (!done.has(id)) p.userData.applyAnim?.([], tRel, fps);
    }
  }

  function update(tSec, frame) {
    const t = (typeof frame === 'number' ? frame : Math.round(tSec * 30)) / 30;
    for (const u of updaters) u(t);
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
