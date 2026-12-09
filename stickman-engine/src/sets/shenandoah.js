import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gloss } from '../materials/gloss.js';
import { clamp, ease, lerp, rng } from '../core/time.js';
import { makeSignTexture } from './sign.js';

const ZONE_TOWER = [0, 0, 0];
const ZONE_ROAD = [80, 0, 0];
const ZONE_YARD = [160, 0, 0];
const ZONE_STATION = [240, 0, 0];
const ZONE_POOL = [320, 0, 0];
const ZONE_HALL = [400, 0, 0];

const BOLT_FLICKER = [1.0, 0.48, 1.15, 0.55, 0.92, 0.35];

function addSolid(parent, mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function sortAnims(animList) {
  if (!Array.isArray(animList)) return [];
  return animList
    .filter((a) => a && a.do)
    .map((a, idx) => ({ a, idx, t: a.t ?? 0 }))
    .sort((x, y) => (x.t !== y.t ? x.t - y.t : x.idx - y.idx))
    .map((x) => x.a);
}

function resolvePos(val, anchors, fallback) {
  if (typeof val === 'string' && anchors?.[val]) return anchors[val];
  if (Array.isArray(val) && val.length >= 3) return val;
  return fallback;
}

// ============================================================================
// Procedural Canvas Textures (purely deterministic via rng)
// ============================================================================

function makeWetGroundTexture(seed, baseHex, patchHex, trackDisposables) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = patchHex;
    ctx.globalAlpha = 0.14 + rand() * 0.22;
    ctx.beginPath();
    ctx.ellipse(
      rand() * size,
      rand() * size,
      14 + rand() * 44,
      10 + rand() * 32,
      rand() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Glossy rain-puddle specular patches
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = 'rgba(130, 195, 225, 0.18)';
    ctx.beginPath();
    ctx.ellipse(
      rand() * size,
      rand() * size,
      18 + rand() * 36,
      10 + rand() * 22,
      rand() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makeWoodPlankTexture(seed, baseHex, seamHex, repeatX, repeatY, trackDisposables) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  const rows = 8;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const tone = (rand() - 0.5) * 0.14;
    ctx.fillStyle =
      tone > 0
        ? `rgba(255,240,210,${tone.toFixed(2)})`
        : `rgba(20,12,6,${(-tone).toFixed(2)})`;
    ctx.fillRect(0, r * rh + 2, size, rh - 4);
    ctx.strokeStyle = seamHex;
    ctx.lineWidth = 3;
    ctx.strokeRect(0, r * rh, size, rh);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makeAsphaltRoadTexture(trackDisposables) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const rand = rng('shenandoah:roadTex');

  ctx.fillStyle = '#2d3944';
  ctx.fillRect(0, 0, w, h);

  // Rain-slick tire tracks
  ctx.fillStyle = 'rgba(120, 175, 205, 0.14)';
  ctx.fillRect(0, 128, w, 58);
  ctx.fillRect(0, 326, w, 58);

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(10,16,24,0.12)';
    ctx.fillRect(rand() * w, rand() * h, 4 + rand() * 8, 2 + rand() * 4);
  }

  // White edge stripes
  ctx.fillStyle = '#e8eef2';
  ctx.fillRect(0, 26, w, 14);
  ctx.fillRect(0, h - 40, w, 14);

  // Dashed yellow centerline
  ctx.fillStyle = '#f2be38';
  for (let x = 20; x < w; x += 140) {
    ctx.fillRect(x, h * 0.5 - 8, 84, 16);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makeRangerShieldTexture(trackDisposables) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#4c6e45';
  ctx.fillRect(0, 0, size, size);

  // White park-service shield silhouette
  ctx.fillStyle = '#f6f2e6';
  ctx.beginPath();
  ctx.moveTo(46, 36);
  ctx.lineTo(210, 36);
  ctx.lineTo(210, 140);
  ctx.quadraticCurveTo(210, 205, 128, 226);
  ctx.quadraticCurveTo(46, 205, 46, 140);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#253822';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Pine tree emblem inside shield
  ctx.fillStyle = '#2e6b3e';
  ctx.beginPath();
  ctx.moveTo(128, 62);
  ctx.lineTo(168, 124);
  ctx.lineTo(146, 124);
  ctx.lineTo(174, 166);
  ctx.lineTo(82, 166);
  ctx.lineTo(110, 124);
  ctx.lineTo(88, 124);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(118, 166, 20, 26);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makeParkMapTexture(trackDisposables) {
  const w = 512;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f4ebd2';
  ctx.fillRect(0, 0, w, h);

  // Green park terrain & blue ridge contour lines
  ctx.fillStyle = '#8ec27e';
  ctx.beginPath();
  ctx.ellipse(256, 210, 195, 118, -0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#4e8a4a';
  ctx.lineWidth = 4;
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    ctx.ellipse(256, 210, 160 - r * 42, 95 - r * 26, -0.15, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Winding river
  ctx.strokeStyle = '#3898c8';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(64, 300);
  ctx.bezierCurveTo(170, 220, 310, 250, 446, 130);
  ctx.stroke();

  // Header & red marker pin
  ctx.fillStyle = '#243a28';
  ctx.fillRect(0, 0, w, 58);
  ctx.fillStyle = '#f8f0d8';
  ctx.font = '900 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHENANDOAH MAP', 256, 30);

  ctx.fillStyle = '#e03c2c';
  ctx.beginPath();
  ctx.arc(248, 200, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.strokeStyle = '#4f321e';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makeRainGlassTexture(trackDisposables) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng('shenandoah:rainGlass');

  ctx.fillStyle = 'rgba(72, 138, 178, 0.28)';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(215, 242, 255, 0.72)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 14 + rand() * 34;
    ctx.lineWidth = 1.5 + rand() * 2.0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - len * 0.14, y + len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

// ============================================================================
// Shared Outdoor Shenandoah Backdrop (Mountains, Conifers, Oaks, Clouds)
// Strictly inside r <= 36 m and y <= 19.2 m per zone!
// ============================================================================

function buildConiferMesh(height, foliageMat, trunkMat, trackGeo) {
  const g = new THREE.Group();
  const trunk = addSolid(
    g,
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.20, height * 0.26, 8)), trunkMat)
  );
  trunk.position.y = height * 0.13;

  const tiers = [
    [0.34, 0.42, 0.36],
    [0.54, 0.34, 0.34],
    [0.74, 0.25, 0.30],
    [0.90, 0.15, 0.24],
  ];
  for (const [yf, rf, hf] of tiers) {
    const cone = addSolid(
      g,
      new THREE.Mesh(trackGeo(new THREE.ConeGeometry(height * rf, height * hf, 9)), foliageMat)
    );
    cone.position.y = height * yf;
  }
  return g;
}

function buildOakMesh(height, canopyMat, trunkMat, trackGeo) {
  const g = new THREE.Group();
  const trunk = addSolid(
    g,
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.26, height * 0.48, 8)), trunkMat)
  );
  trunk.position.y = height * 0.24;

  const puffs = [
    [0, height * 0.68, 0, height * 0.34],
    [-height * 0.22, height * 0.58, 0.12, height * 0.24],
    [height * 0.22, height * 0.60, -0.10, height * 0.25],
    [0.06, height * 0.78, 0.14, height * 0.23],
  ];
  for (const [px, py, pz, pr] of puffs) {
    const c = addSolid(g, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(pr, 10, 8)), canopyMat));
    c.position.set(px, py, pz);
  }
  return g;
}

function buildGlossyCloudCluster(scale, mat, trackGeo) {
  const g = new THREE.Group();
  const puffs = [
    [0, 0.2, 0, 1.55, 0.92, 1.15],
    [-1.35, -0.05, 0.15, 1.15, 0.75, 0.95],
    [1.35, -0.08, -0.12, 1.18, 0.78, 0.95],
    [-0.55, 0.65, 0.10, 1.05, 0.80, 0.90],
    [0.65, 0.58, -0.08, 1.02, 0.78, 0.92],
  ];
  for (const [x, y, z, sx, sy, sz] of puffs) {
    const s = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1, 12, 9)), mat);
    s.position.set(x, y, z);
    s.scale.set(sx, sy, sz);
    g.add(s);
  }
  g.scale.setScalar(scale);
  return g;
}

function buildOutdoorZoneBackdrop(parent, zoneKey, opts, mats, trackGeo, trackMat, trackDisposables) {
  const rand = rng(`shenandoah:backdrop:${zoneKey}`);
  const isClear = opts.isClear || (() => true);

  // Wet glossy forest ground disc (radius 36 m -> >= 44 m clear of neighbor origins)
  const groundBase = opts.groundHex || '#325a3c';
  const groundPatch = opts.patchHex || '#274730';
  const groundTex = makeWetGroundTexture(`shenandoah:ground:${zoneKey}`, groundBase, groundPatch, trackDisposables);
  const groundMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: groundTex,
      roughness: 0.20,
      metalness: 0.02,
      clearcoat: 0.95,
      clearcoatRoughness: 0.10,
    })
  );
  const ground = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(36, 48)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = opts.groundY ?? 0;
  ground.receiveShadow = true;
  parent.add(ground);

  // 360-degree layered Blue Ridge mountains (inner + outer rings, r = 24..34 m, peak y <= 16.5 m)
  const mtnGeo = trackGeo(new THREE.ConeGeometry(1, 1, 7));
  const innerRidgeMat = gloss({ base: '#2c5378', roughness: 0.45, clearcoat: 0.25 });
  const outerRidgeMat = gloss({ base: '#466f9c', roughness: 0.55, clearcoat: 0.15 });

  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + (rand() - 0.5) * 0.12;
    const dist = 25.5 + rand() * 2.5;
    const h = 7.0 + rand() * 4.5;
    const r = 7.5 + rand() * 3.5;
    const m = new THREE.Mesh(mtnGeo, innerRidgeMat);
    m.scale.set(r, h, r * 0.85);
    m.position.set(Math.cos(a) * dist, h * 0.42 - 0.4, Math.sin(a) * dist);
    m.rotation.y = a + rand() * 0.6;
    parent.add(m);
  }

  for (let i = 0; i < 22; i++) {
    const a = ((i + 0.5) / 22) * Math.PI * 2 + (rand() - 0.5) * 0.10;
    const dist = 30.5 + rand() * 3.0;
    const h = 11.0 + rand() * 5.2;
    const r = 9.0 + rand() * 4.0;
    const m = new THREE.Mesh(mtnGeo, outerRidgeMat);
    m.scale.set(r, h, r * 0.85);
    m.position.set(Math.cos(a) * dist, h * 0.44 - 0.4, Math.sin(a) * dist);
    m.rotation.y = a + rand() * 0.6;
    parent.add(m);
  }

  // Upper storm-cloud ring (r = 18..31 m, y = 12..17.8 m)
  const cloudRingMat = gloss({ base: '#305272', roughness: 0.30, clearcoat: 0.72 });
  const cloudRingAlt = gloss({ base: '#426b91', roughness: 0.28, clearcoat: 0.78 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + (rand() - 0.5) * 0.18;
    const dist = 20 + rand() * 10;
    const cy = 11.2 + rand() * 3.5;
    const cl = buildGlossyCloudCluster(1.5 + rand() * 0.9, i % 2 === 0 ? cloudRingMat : cloudRingAlt, trackGeo);
    cl.position.set(Math.cos(a) * dist, cy, Math.sin(a) * dist);
    cl.rotation.y = -a + Math.PI * 0.5;
    parent.add(cl);
  }

  // Dense cartoon conifers & broadleaf oaks ringing the zone (r = 6.5..22.5 m)
  const pineMats = [mats.pineDark, mats.pineMid];
  const oakMats = [mats.oakGreen, mats.oakBright];
  let placed = 0;
  let tries = 0;
  const targetTrees = opts.treeCount ?? 46;
  while (placed < targetTrees && tries < targetTrees * 8) {
    tries++;
    const a = rand() * Math.PI * 2;
    const r = 6.8 + rand() * 15.5;
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    if (!isClear(tx, tz)) continue;

    const h = 4.2 + rand() * 3.8;
    const tree =
      placed % 3 === 0
        ? buildOakMesh(h * 0.9, oakMats[placed % 2], mats.bark, trackGeo)
        : buildConiferMesh(h, pineMats[placed % 2], mats.bark, trackGeo);
    tree.position.set(tx, opts.groundY ?? 0, tz);
    tree.rotation.y = rand() * Math.PI * 2;
    parent.add(tree);
    placed++;
  }
}

// ============================================================================
// Zone 1: Fire Lookout Tower ([0, 0, 0])
// ============================================================================

function buildTowerZone(group, mats, trackGeo, trackMat, trackDisposables) {
  const zGroup = new THREE.Group();
  zGroup.position.set(...ZONE_TOWER);
  group.add(zGroup);

  buildOutdoorZoneBackdrop(
    zGroup,
    'tower',
    {
      treeCount: 48,
      isClear: (x, z) => !(Math.abs(x) < 5.8 && z > -6.5 && z < 17.5),
    },
    mats,
    trackGeo,
    trackMat,
    trackDisposables
  );

  // Rocky ridge plinth under the tower (sloping to y=0 before z=0.8 so tower.base [0,0,1.5] is flat)
  const ridgeMound = addSolid(
    zGroup,
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.6, 5.2, 0.45, 16)), mats.granite),
    false,
    true
  );
  ridgeMound.position.set(0, 0.22, -2.8);
  ridgeMound.scale.set(1.25, 1.0, 0.95);

  // Fire Lookout Tower at [0, 0, -2.8]
  const tower = new THREE.Group();
  tower.position.set(0, 0, -2.8);
  zGroup.add(tower);

  const deckY = 5.6;
  const stiltPositions = [
    [-1.25, -1.25],
    [1.25, -1.25],
    [-1.25, 1.25],
    [1.25, 1.25],
  ];
  const stiltGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, deckY + 0.3, 8));
  for (const [sx, sz] of stiltPositions) {
    const stilt = addSolid(tower, new THREE.Mesh(stiltGeo, mats.darkWood));
    stilt.position.set(sx, deckY * 0.5, sz);
    const footing = addSolid(tower, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.46, 0.48, 0.46, 1, 0.03)), mats.granite));
    footing.position.set(sx, 0.24, sz);
  }

  // Horizontal & X-bracing timber struts at y = 2.0 and y = 4.0
  for (const by of [1.85, 3.85]) {
    const railX = addSolid(tower, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.7, 0.13, 0.13, 1, 0.02)), mats.darkWood));
    railX.position.set(0, by, 1.25);
    const railBack = railX.clone();
    railBack.position.set(0, by, -1.25);
    tower.add(railBack);
    for (const sx of [-1.25, 1.25]) {
      const railZ = addSolid(tower, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.13, 0.13, 2.7, 1, 0.02)), mats.darkWood));
      railZ.position.set(sx, by, 0);
    }
  }

  // Catwalk platform & safety railings
  const deck = addSolid(tower, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.8, 0.22, 3.8, 2, 0.03)), mats.warmWood));
  deck.position.set(0, deckY, 0);
  const railBarGeo = trackGeo(new RoundedBoxGeometry(3.75, 0.08, 0.08, 1, 0.01));
  for (const sz of [-1.8, 1.8]) {
    const rb = addSolid(tower, new THREE.Mesh(railBarGeo, mats.warmWood));
    rb.position.set(0, deckY + 0.85, sz);
  }
  for (const sx of [-1.8, 1.8]) {
    const rb = addSolid(tower, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.08, 0.08, 3.75, 1, 0.01)), mats.warmWood));
    rb.position.set(sx, deckY + 0.85, 0);
  }

  // Cabin on stilts (y = 5.71..8.0) with warm glowing windows & gable roof
  const cabinWall = addSolid(tower, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.55, 2.15, 2.55, 2, 0.04)), mats.warmWood));
  cabinWall.position.set(0, deckY + 1.15, 0);

  const winGlowFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.9, 0.95)), mats.warmWindowGlow);
  winGlowFront.position.set(0, deckY + 1.38, 1.29);
  tower.add(winGlowFront);
  for (const sx of [-1, 1]) {
    const winSide = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.8, 0.95)), mats.warmWindowGlow);
    winSide.rotation.y = sx * (Math.PI / 2);
    winSide.position.set(sx * 1.29, deckY + 1.38, 0);
    tower.add(winSide);
  }

  const cabinRoof = addSolid(tower, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.35, 1.55, 4)), mats.shingleRed));
  cabinRoof.rotation.y = Math.PI / 4;
  cabinRoof.position.set(0, deckY + 2.95, 0);

  // Lightning rod spire atop the roof
  const spire = addSolid(tower, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.04, 1.1, 8)), mats.chrome));
  spire.position.set(0, deckY + 4.1, 0);

  // "LOOKOUT NO. 4" sign on front catwalk rail
  const towerSignTex = makeSignTexture({
    width: 512,
    height: 128,
    bg: '#4e331e',
    border: '#f0d8a0',
    borderWidth: 8,
    lines: [{ text: 'LOOKOUT NO. 4', px: 54, y: 64, color: '#fff3d4' }],
  });
  trackDisposables.push(towerSignTex);
  const towerSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.85, 0.46)),
    trackMat(new THREE.MeshStandardMaterial({ map: towerSignTex, roughness: 0.45 }))
  );
  towerSign.position.set(0, deckY + 0.52, 1.88);
  tower.add(towerSign);

  // Zig-zag wooden stairs descending from deck (y=5.6) to ground behind tower.base (z=+3.3 in tower local -> z=+0.5 world)
  const stairFlights = [
    { x0: -0.7, y0: deckY, z0: 1.4, x1: 0.7, y1: 2.8, z1: 2.5 },
    { x0: 0.7, y0: 2.8, z0: 2.5, x1: 0.0, y1: 0.0, z1: 3.6 },
  ];
  for (const fl of stairFlights) {
    const steps = 8;
    for (let s = 0; s < steps; s++) {
      const k = (s + 0.5) / steps;
      const tread = addSolid(tower, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.95, 0.10, 0.34, 1, 0.015)), mats.warmWood));
      tread.position.set(lerp(fl.x0, fl.x1, k), lerp(fl.y0, fl.y1, k), lerp(fl.z0, fl.z1, k));
    }
    const midX = (fl.x0 + fl.x1) * 0.5;
    const midY = (fl.y0 + fl.y1) * 0.5;
    const midZ = (fl.z0 + fl.z1) * 0.5;
    const len = Math.hypot(fl.x1 - fl.x0, fl.y1 - fl.y0, fl.z1 - fl.z0);
    const stringer = addSolid(tower, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.10, 0.14, len, 1, 0.01)), mats.darkWood));
    stringer.position.set(midX, midY, midZ);
    stringer.lookAt(fl.x1, fl.y1, fl.z1);
  }

  // Surrounding clearing props (>= 10 objects in WS)
  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.65, 1));
  for (const [rx, rz, sx, sy, sz] of [
    [-3.4, -1.2, 1.3, 0.85, 1.1],
    [3.3, -1.6, 1.1, 0.75, 1.0],
    [-4.1, 2.2, 1.0, 0.65, 0.9],
    [4.0, 3.8, 1.2, 0.75, 1.1],
  ]) {
    const rock = addSolid(zGroup, new THREE.Mesh(rockGeo, mats.granite));
    rock.position.set(rx, sy * 0.35, rz);
    rock.scale.set(sx, sy, sz);
  }

  // Trailhead sign at [-3.1, 0, 3.3]
  const trailSignGroup = new THREE.Group();
  trailSignGroup.position.set(-3.1, 0, 3.3);
  trailSignGroup.rotation.y = 0.32;
  addSolid(trailSignGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 1.75, 8)), mats.darkWood)).position.y = 0.875;
  addSolid(trailSignGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.45, 0.68, 0.10, 1, 0.02)), mats.darkWood)).position.y = 1.48;
  const trailTex = makeSignTexture({
    width: 512,
    height: 256,
    bg: '#f2e4c4',
    border: '#3b2416',
    borderWidth: 10,
    lines: [
      { text: 'FIRE LOOKOUT', px: 52, y: 86, color: '#2b1a10' },
      { text: 'ELEV 3,400 FT', px: 42, y: 168, color: '#8f2c1e' },
    ],
  });
  trackDisposables.push(trailTex);
  const trailFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.32, 0.56)),
    trackMat(new THREE.MeshStandardMaterial({ map: trailTex, roughness: 0.55 }))
  );
  trailFace.position.set(0, 1.48, 0.055);
  trailSignGroup.add(trailFace);
  zGroup.add(trailSignGroup);

  // Fire-bucket water barrel & stacked firewood at right edge
  const barrel = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.34, 0.92, 14)), mats.shingleRed));
  barrel.position.set(2.8, 0.46, 0.8);
  const stump = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 0.56, 10)), mats.darkWood));
  stump.position.set(3.4, 0.28, 2.5);
  for (let l = 0; l < 4; l++) {
    const log = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.85, 8)), mats.warmWood));
    log.rotation.z = Math.PI / 2;
    log.position.set(4.1, 0.10 + (l >= 2 ? 0.16 : 0), 2.3 + (l % 2) * 0.20);
  }

  // Split-rail wooden fence flanking the ridge clearing
  for (const sx of [-1, 1]) {
    for (const fz of [1.4, 3.6]) {
      addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.08, 1.05, 7)), mats.darkWood)).position.set(sx * 4.7, 0.52, fz);
    }
    for (const fy of [0.42, 0.82]) {
      const rail = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.08, 0.08, 2.4, 1, 0.01)), mats.warmWood));
      rail.position.set(sx * 4.7, fy, 2.5);
    }
  }

  // Weather anemometer mast at [-2.7, 0, -1.6]
  addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.055, 4.2, 8)), mats.chrome)).position.set(-2.7, 2.1, -1.6);
  const crossArm = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.95, 0.05, 0.05, 1, 0.01)), mats.chrome));
  crossArm.position.set(-2.7, 4.15, -1.6);

  // ---- Prop: towerfire (glossy flames & smoke on the cabin from t) ----
  const towerfireGroup = new THREE.Group();
  towerfireGroup.position.set(0, deckY + 1.4, -2.8);
  zGroup.add(towerfireGroup);

  const flameOuterMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff6218, toneMapped: false }));
  const flameInnerMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe44a, toneMapped: false }));
  const flameGeo = trackGeo(new THREE.ConeGeometry(0.42, 1.55, 10));
  flameGeo.translate(0, 0.72, 0);

  const flames = [];
  const fRand = rng('shenandoah:towerfire');
  for (let i = 0; i < 14; i++) {
    const isInner = i % 2 === 1;
    const mesh = new THREE.Mesh(flameGeo, isInner ? flameInnerMat : flameOuterMat);
    const ox = (fRand() - 0.5) * 2.3;
    const oy = (fRand() - 0.3) * 1.4;
    const oz = (fRand() - 0.5) * 2.3;
    mesh.position.set(ox, oy, oz);
    towerfireGroup.add(mesh);
    flames.push({
      mesh,
      ox,
      oy,
      oz,
      baseScale: isInner ? 0.65 + fRand() * 0.4 : 0.9 + fRand() * 0.55,
      phase: fRand() * Math.PI * 2,
      speed: 7.5 + fRand() * 5.0,
    });
  }

  const smokeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      transparent: true,
      opacity: 0.82,
    })
  );
  const smokeGeo = trackGeo(new THREE.IcosahedronGeometry(0.45, 1));
  const smokeCount = 26;
  const smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, smokeCount);
  smokeMesh.frustumCulled = false;
  const sCol = new THREE.Color();
  const smokePalette = [0x383e46, 0x4b525c, 0x2c3038];
  const smokeEntries = [];
  for (let i = 0; i < smokeCount; i++) {
    sCol.setHex(smokePalette[i % smokePalette.length]);
    smokeMesh.setColorAt(i, sCol);
    smokeEntries.push({
      phase: i / smokeCount,
      ox: (fRand() - 0.5) * 1.4,
      oz: (fRand() - 0.5) * 1.4,
      speed: 0.42 + fRand() * 0.25,
      scale: 0.75 + fRand() * 0.75,
    });
  }
  if (smokeMesh.instanceColor) smokeMesh.instanceColor.needsUpdate = true;
  towerfireGroup.add(smokeMesh);

  const fireLight = new THREE.PointLight(0xff7c24, 14, 18, 1.2);
  fireLight.position.set(0, 1.4, 1.6);
  towerfireGroup.add(fireLight);

  const smokeDummy = new THREE.Object3D();
  towerfireGroup.userData.applyAnim = (animList, tRel = 0) => {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      towerfireGroup.visible = false;
      return;
    }

    let burnAnim = null;
    for (const a of raw) {
      if (a.do === 'burn' && (a.t ?? 0) <= tRel + 1e-4) burnAnim = a;
    }
    if (!burnAnim) {
      towerfireGroup.visible = false;
      return;
    }

    towerfireGroup.visible = true;
    const dt = Math.max(0, tRel - (burnAnim.t ?? 0));
    const ramp = clamp(dt / 0.25, 0.35, 1.0);

    for (const fl of flames) {
      const flick = 0.8 + 0.32 * Math.sin(dt * fl.speed + fl.phase) + 0.14 * Math.cos(dt * fl.speed * 1.7 + fl.phase);
      fl.mesh.scale.set(fl.baseScale * (0.9 + 0.12 * flick), fl.baseScale * flick * ramp, fl.baseScale * (0.9 + 0.12 * flick));
      fl.mesh.rotation.z = Math.sin(dt * 6.5 + fl.phase) * 0.18;
      fl.mesh.rotation.x = Math.cos(dt * 5.2 + fl.phase) * 0.12;
    }

    fireLight.intensity = (12 + 4 * Math.sin(dt * 14)) * ramp;

    for (let i = 0; i < smokeCount; i++) {
      const s = smokeEntries[i];
      const prog = (s.phase + dt * s.speed) % 1;
      const py = 1.6 + prog * 5.2;
      const px = s.ox + prog * 1.8 + Math.sin(dt * 2.5 + i) * 0.25;
      const pz = s.oz - prog * 0.6;
      const sc = s.scale * (0.45 + prog * 1.65) * (1 - Math.pow(prog, 4)) * ramp;
      smokeDummy.position.set(px, py, pz);
      smokeDummy.rotation.set(dt * 0.8 + i, dt * 0.5, i);
      smokeDummy.scale.setScalar(Math.max(0.001, sc));
      smokeDummy.updateMatrix();
      smokeMesh.setMatrixAt(i, smokeDummy.matrix);
    }
    smokeMesh.instanceMatrix.needsUpdate = true;
  };

  return { towerfireGroup };
}

// ============================================================================
// Zone 2: Mountain Road & Park-Service Pickup Truck ([80, 0, 0])
// ============================================================================

function buildRoadZone(group, anchors, mats, trackGeo, trackMat, trackDisposables) {
  const zGroup = new THREE.Group();
  zGroup.position.set(...ZONE_ROAD);
  group.add(zGroup);

  buildOutdoorZoneBackdrop(
    zGroup,
    'road',
    {
      treeCount: 44,
      groundHex: '#355c3c',
      patchHex: '#2a4a30',
      isClear: (x, z) => {
        if (Math.abs(z + 1.0) < 4.5) return false;
        if (Math.abs(x) < 6.5 && z > 0 && z < 17) return false;
        return true;
      },
    },
    mats,
    trackGeo,
    trackMat,
    trackDisposables
  );

  // Paved wet mountain road along X at z = -1.0 (spanning x = -34..+34 in zone local -> [46..114] world, >= 46 m from neighbors)
  const roadTex = makeAsphaltRoadTexture(trackDisposables);
  const roadMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: roadTex,
      roughness: 0.16,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })
  );
  const roadPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(66, 5.6)), roadMat);
  roadPlane.rotation.x = -Math.PI / 2;
  roadPlane.position.set(0, 0.02, -1.0);
  roadPlane.receiveShadow = true;
  zGroup.add(roadPlane);

  // Gravel shoulder strip along +Z side (z = +1.8..+3.8)
  const shoulderMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(66, 2.2)), mats.gravel);
  shoulderMesh.rotation.x = -Math.PI / 2;
  shoulderMesh.position.set(0, 0.015, 2.8);
  shoulderMesh.receiveShadow = true;
  zGroup.add(shoulderMesh);

  // Guard rail & cliff edge along -Z side (z = -4.05)
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.92, 8));
  for (let rx = -24; rx <= 24; rx += 3.0) {
    const post = addSolid(zGroup, new THREE.Mesh(postGeo, mats.darkWood));
    post.position.set(rx, 0.46, -4.05);
  }
  const guardBeam = addSolid(
    zGroup,
    new THREE.Mesh(trackGeo(new RoundedBoxGeometry(52, 0.24, 0.10, 1, 0.02)), mats.chrome)
  );
  guardBeam.position.set(0, 0.68, -3.96);

  // Cliff drop-off rocky ledge behind guard rail (z = -4.2..-11)
  const cliffLedge = addSolid(
    zGroup,
    new THREE.Mesh(trackGeo(new RoundedBoxGeometry(58, 2.4, 4.2, 2, 0.25)), mats.granite),
    false,
    true
  );
  cliffLedge.position.set(0, -1.05, -6.2);
  cliffLedge.rotation.x = 0.28;

  // Roadside mile marker, Skyline Drive park sign, boulders, fallen pine log
  const roadSignGroup = new THREE.Group();
  roadSignGroup.position.set(-5.8, 0, -4.35);
  roadSignGroup.rotation.y = 0.22;
  addSolid(roadSignGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.08, 2.1, 8)), mats.darkWood)).position.y = 1.05;
  addSolid(roadSignGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.1, 0.85, 0.12, 1, 0.02)), mats.darkWood)).position.y = 1.82;
  const roadSignTex = makeSignTexture({
    width: 512,
    height: 224,
    bg: '#4b301c',
    border: '#f0d8a0',
    borderWidth: 10,
    lines: [
      { text: 'SHENANDOAH', px: 54, y: 74, color: '#fff3d4' },
      { text: 'SKYLINE DRIVE', px: 44, y: 150, color: '#f2c85b' },
    ],
  });
  trackDisposables.push(roadSignTex);
  const roadSignFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.92, 0.72)),
    trackMat(new THREE.MeshStandardMaterial({ map: roadSignTex, roughness: 0.45 }))
  );
  roadSignFace.position.set(0, 1.82, 0.065);
  roadSignGroup.add(roadSignFace);
  zGroup.add(roadSignGroup);

  const milePost = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.18, 0.95, 0.14, 1, 0.02)), mats.whitePaint));
  milePost.position.set(5.4, 0.475, 3.6);
  const fallenLog = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 3.2, 9)), mats.bark));
  fallenLog.rotation.z = Math.PI / 2;
  fallenLog.rotation.y = 0.22;
  fallenLog.position.set(-6.5, 0.22, 4.6);

  for (const [bx, bz, bs] of [[6.8, -4.4, 0.9], [-8.5, 4.2, 0.85], [7.2, 4.6, 0.75]]) {
    const r = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.65, 1)), mats.granite));
    r.position.set(bx, 0.32 * bs, bz);
    r.scale.set(bs * 1.4, bs * 0.75, bs * 1.1);
  }

  // ---- Prop: truck (1960s green park-service pickup, white door shield, open driver window, seat.pilot) ----
  const truckGroup = new THREE.Group();
  const defaultParkPos = [ZONE_ROAD[0] + 1.0, 0, -1.0];
  truckGroup.position.set(...defaultParkPos);
  truckGroup.rotation.y = -Math.PI / 2; // faces -X, so driver left side (+X local) faces +Z camera!
  group.add(truckGroup);

  const chassis = new THREE.Group();
  truckGroup.add(chassis);

  const truckGreen = gloss({ base: '#4a6e43', roughness: 0.22, clearcoat: 1.0 });
  const truckCream = gloss({ base: '#efe6cc', roughness: 0.26, clearcoat: 0.9 });
  const tireMat = gloss({ base: '#1e2228', roughness: 0.72, clearcoat: 0.15 });
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x9ed0eb,
      roughness: 0.12,
      transparent: true,
      opacity: 0.55,
      clearcoat: 1.0,
    })
  );
  const shieldTex = makeRangerShieldTexture(trackDisposables);
  const doorShieldMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: shieldTex,
      roughness: 0.25,
      clearcoat: 0.9,
    })
  );

  // Hood / bonnet (+Z local is front of truck)
  const hood = addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.56, 0.68, 1.35, 3, 0.12)), truckGreen));
  hood.position.set(0, 0.82, 1.45);
  const grille = addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.24, 0.44, 0.10, 2, 0.03)), mats.chrome));
  grille.position.set(0, 0.76, 2.13);
  const frontBumper = addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.68, 0.16, 0.18, 2, 0.03)), mats.chrome));
  frontBumper.position.set(0, 0.44, 2.18);

  // Headlights
  const headGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff2be, toneMapped: false }));
  for (const sx of [-0.56, 0.56]) {
    const hl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14)), headGlowMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(sx, 0.82, 2.14);
    chassis.add(hl);
  }

  // Cab lower body (doors up to y = 1.06, so window above y = 1.06 is OPEN!)
  const cabLower = addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.64, 0.68, 1.42, 3, 0.08)), truckGreen));
  cabLower.position.set(0, 0.72, 0.14);

  // Painted white door shields on both sides (+X driver door faces camera!)
  for (const sx of [-1, 1]) {
    const doorPanel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.56)), doorShieldMat);
    doorPanel.rotation.y = sx * (Math.PI / 2);
    doorPanel.position.set(sx * 0.83, 0.72, 0.22);
    chassis.add(doorPanel);
  }

  // Cab back wall, corner A/B pillars, and cream roof (leaving open side windows y = 1.06..1.74!)
  const cabBack = addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.60, 0.86, 0.14, 2, 0.03)), truckGreen));
  cabBack.position.set(0, 1.46, -0.50);
  const cabRoof = addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.62, 0.16, 1.44, 3, 0.06)), truckCream));
  cabRoof.position.set(0, 1.88, 0.14);

  for (const sx of [-0.75, 0.75]) {
    const aPillar = addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.10, 0.82, 0.12, 1, 0.02)), truckGreen));
    aPillar.position.set(sx, 1.44, 0.76);
    aPillar.rotation.x = -0.18;
    const bPillar = addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.10, 0.82, 0.16, 1, 0.02)), truckGreen));
    bPillar.position.set(sx, 1.44, -0.46);
  }

  // Front windshield
  const windshield = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.42, 0.66)), glassMat);
  windshield.position.set(0, 1.45, 0.82);
  windshield.rotation.x = -0.18;
  chassis.add(windshield);

  // Cab seat & steering wheel + ride seat (`seat.pilot`)
  const seatCushion = addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.32, 0.22, 0.56, 2, 0.04)), mats.darkWood));
  seatCushion.position.set(0, 0.62, 0.04);
  const steeringWheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.022, 8, 18)), mats.darkMetal);
  steeringWheel.position.set(0.28, 1.02, 0.52);
  steeringWheel.rotation.x = 0.55;
  chassis.add(steeringWheel);

  const seatPilot = new THREE.Object3D();
  seatPilot.name = 'seat.pilot';
  seatPilot.position.set(0.24, 0.38, 0.16);
  chassis.add(seatPilot);

  // Flatbed cargo box behind cab (z = -0.60..-2.35)
  const bedFloor = addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.66, 0.18, 1.78, 2, 0.03)), mats.warmWood));
  bedFloor.position.set(0, 0.56, -1.48);
  for (const sx of [-0.79, 0.79]) {
    const bedSide = addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.10, 0.48, 1.78, 2, 0.02)), truckGreen));
    bedSide.position.set(sx, 0.84, -1.48);
  }
  const tailgate = addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.62, 0.48, 0.10, 2, 0.02)), truckGreen));
  tailgate.position.set(0, 0.84, -2.34);

  // 4 glossy tires + chrome hubcaps
  const tireGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 18));
  tireGeo.rotateZ(Math.PI / 2);
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.20, 0.20, 0.26, 14));
  hubGeo.rotateZ(Math.PI / 2);
  const lugGeo = trackGeo(new THREE.BoxGeometry(0.27, 0.34, 0.05));
  const wheels = [];
  for (const [wx, wz] of [[-0.84, 1.38], [0.84, 1.38], [-0.84, -1.52], [0.84, -1.52]]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.36, wz);
    addSolid(wg, new THREE.Mesh(tireGeo, tireMat));
    addSolid(wg, new THREE.Mesh(hubGeo, mats.chrome));
    wg.add(new THREE.Mesh(lugGeo, truckCream));
    chassis.add(wg);
    wheels.push(wg);
  }

  function evalTruckPose(animList, tRel = 0) {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      return { visible: false, pos: defaultParkPos, yaw: -Math.PI / 2, bounceY: 0, wheelSpin: 0 };
    }

    let pos = [...defaultParkPos];
    let yaw = -Math.PI / 2;
    let wheelSpin = 0;
    let moving = false;

    for (let i = 0; i < raw.length; i++) {
      const a = raw[i];
      const t0 = a.t ?? 0;

      if (a.do === 'drive') {
        const from = resolvePos(a.from, anchors, [ZONE_ROAD[0] + 10, 0, -1.0]);
        const to = resolvePos(a.to, anchors, [ZONE_ROAD[0] - 10, 0, -1.0]);
        const dur = Math.max(0.05, a.dur ?? 2.0);
        const dx = to[0] - from[0];
        const dz = to[2] - from[2];
        const dist = Math.hypot(dx, dz);

        if (tRel < t0) {
          if (i === 0) {
            pos = [...from];
            if (dist > 1e-4) yaw = Math.atan2(dx, dz);
          }
          break;
        }
        const u = clamp((tRel - t0) / dur, 0, 1);
        pos = [lerp(from[0], to[0], u), lerp(from[1], to[1], u), lerp(from[2], to[2], u)];
        if (dist > 1e-4) yaw = Math.atan2(dx, dz);
        wheelSpin = (dist * u) / 0.36;
        moving = u < 1;
      } else if (a.do === 'stop') {
        if (tRel >= t0 || i === 0) {
          if (a.at) pos = resolvePos(a.at, anchors, pos);
          moving = false;
        }
      }
    }

    const bounceY = moving ? Math.abs(Math.sin(tRel * 16)) * 0.032 + Math.sin(tRel * 27) * 0.01 : 0;
    return { visible: true, pos, yaw, bounceY, wheelSpin };
  }

  let truckActiveAnims = [];
  let truckShotOffsetSec = 0;
  truckGroup.userData.setShotOffset = (sec) => {
    truckShotOffsetSec = sec || 0;
  };
  truckGroup.userData.applyAnim = (animList, tRel = 0) => {
    truckActiveAnims = Array.isArray(animList) ? animList : [];
    const s = evalTruckPose(truckActiveAnims, tRel);
    truckGroup.visible = s.visible;
    truckGroup.position.set(s.pos[0], s.pos[1], s.pos[2]);
    truckGroup.rotation.y = s.yaw;
    chassis.position.y = s.bounceY;
    for (const w of wheels) w.rotation.x = s.wheelSpin;
  };
  truckGroup.userData.evalAt = (globalFrame) => {
    return evalTruckPose(truckActiveAnims, globalFrame / 30 - truckShotOffsetSec).pos;
  };

  return { truckGroup };
}

// ============================================================================
// Zone 3: Ranger's Front Yard & Transformer Pole ([160, 0, 0])
// ============================================================================

function buildYardZone(group, mats, trackGeo, trackMat, trackDisposables) {
  const zGroup = new THREE.Group();
  zGroup.position.set(...ZONE_YARD);
  group.add(zGroup);

  buildOutdoorZoneBackdrop(
    zGroup,
    'yard',
    {
      treeCount: 44,
      groundHex: '#43743b',
      patchHex: '#345d2f',
      isClear: (x, z) => !(Math.abs(x) < 7.5 && z > -7.5 && z < 16.5),
    },
    mats,
    trackGeo,
    trackMat,
    trackDisposables
  );

  // Small white wooden house + covered porch at [-1.8, 0, -4.8]
  const house = new THREE.Group();
  house.position.set(-1.8, 0, -4.8);
  zGroup.add(house);

  const clapboard = gloss({ base: '#f4f0e4', roughness: 0.34, clearcoat: 0.55 });
  const houseBody = addSolid(house, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(6.2, 3.3, 4.4, 2, 0.04)), clapboard));
  houseBody.position.set(0, 1.85, 0);
  const plinth = addSolid(house, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(6.4, 0.32, 4.6, 1, 0.02)), mats.granite));
  plinth.position.set(0, 0.16, 0);

  // Pitched roof + brick chimney
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-3.4, 0);
  roofShape.lineTo(3.4, 0);
  roofShape.lineTo(0, 1.85);
  roofShape.closePath();
  const roofGeo = trackGeo(new THREE.ExtrudeGeometry(roofShape, { depth: 4.9, bevelEnabled: false }));
  roofGeo.translate(0, 0, -2.45);
  const houseRoof = addSolid(house, new THREE.Mesh(roofGeo, mats.shingleSlate));
  houseRoof.position.set(0, 3.45, 0);

  const chimney = addSolid(house, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.68, 2.1, 0.68, 1, 0.02)), mats.brick));
  chimney.position.set(-1.8, 4.55, -0.6);

  // Porch deck, steps, roof, posts
  const porchDeck = addSolid(house, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(5.6, 0.28, 1.9, 1, 0.02)), mats.warmWood));
  porchDeck.position.set(0, 0.14, 3.1);
  const porchRoof = addSolid(house, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(5.8, 0.14, 2.1, 1, 0.02)), mats.shingleSlate));
  porchRoof.position.set(0, 2.65, 3.15);
  porchRoof.rotation.x = 0.18;
  for (const px of [-2.45, -0.8, 0.8, 2.45]) {
    addSolid(house, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.14, 2.45, 0.14, 1, 0.01)), clapboard)).position.set(px, 1.45, 3.92);
  }

  // Front door & glowing warm windows
  addSolid(house, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.0, 2.1, 0.10, 1, 0.02)), mats.shingleRed)).position.set(0, 1.32, 2.22);
  for (const wx of [-1.85, 1.85]) {
    const winFrame = addSolid(house, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.12, 1.18, 0.10, 1, 0.02)), mats.darkWood));
    winFrame.position.set(wx, 1.82, 2.22);
    const winPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.92, 0.98)), mats.warmWindowGlow);
    winPane.position.set(wx, 1.82, 2.28);
    house.add(winPane);
  }

  // White picket fence framing left, right, and rear-right yard (leaving yard.lawn [160, 0, 1.2] wide open!)
  function addPicketSegment(x0, z0, x1, z1) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const seg = new THREE.Group();
    seg.position.set((x0 + x1) * 0.5, 0, (z0 + z1) * 0.5);
    seg.rotation.y = Math.atan2(dx, dz) - Math.PI / 2;
    const railGeo = trackGeo(new RoundedBoxGeometry(len, 0.06, 0.05, 1, 0.01));
    for (const ry of [0.28, 0.68]) {
      const rl = addSolid(seg, new THREE.Mesh(railGeo, clapboard));
      rl.position.y = ry;
    }
    const count = Math.max(2, Math.floor(len / 0.24));
    const picketGeo = trackGeo(new RoundedBoxGeometry(0.11, 0.88, 0.04, 1, 0.01));
    for (let i = 0; i <= count; i++) {
      const px = lerp(-len * 0.5, len * 0.5, i / count);
      const pk = addSolid(seg, new THREE.Mesh(picketGeo, clapboard));
      pk.position.set(px, 0.44, 0);
    }
    zGroup.add(seg);
  }
  addPicketSegment(-6.2, -2.5, -6.2, 4.2);
  addPicketSegment(6.2, -2.5, 6.2, 4.2);
  addPicketSegment(-6.2, 4.2, -2.5, 4.2);
  addPicketSegment(2.5, 4.2, 6.2, 4.2);
  addPicketSegment(1.6, -2.4, 6.2, -2.4);

  // Stepping stone path from porch to lawn
  for (let s = 0; s < 5; s++) {
    const st = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.34, 0.05, 10)), mats.granite), false, true);
    st.position.set(-1.3 + s * 0.30, 0.025, -0.4 + s * 0.65);
  }

  // Clothesline with swaying cartoon laundry ([-4.6, 0, 0.5] to [-1.8, 0, -0.2])
  const clGroup = new THREE.Group();
  zGroup.add(clGroup);
  for (const [cx, cz] of [[-4.6, 0.6], [-1.9, -0.1]]) {
    addSolid(clGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 2.2, 8)), mats.darkWood)).position.set(cx, 1.1, cz);
    addSolid(clGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.45, 0.06, 0.06, 1, 0.01)), mats.darkWood)).position.set(cx, 2.18, cz);
  }
  const lineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.6, 2.15, 0.6),
    new THREE.Vector3(-3.25, 1.96, 0.25),
    new THREE.Vector3(-1.9, 2.15, -0.1),
  ]);
  clGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(lineCurve, 12, 0.015, 6, false)), mats.chrome));

  const laundryItems = [];
  const clothColors = ['#e84a3c', '#f5d648', '#4298e8', '#ffffff'];
  for (let i = 0; i < 4; i++) {
    const pt = lineCurve.getPointAt(0.18 + i * 0.21);
    const pivot = new THREE.Group();
    pivot.position.copy(pt);
    const cloth = addSolid(
      pivot,
      new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.42, 0.54, 0.04, 1, 0.01)),
        gloss({ base: clothColors[i], roughness: 0.45, clearcoat: 0.2 })
      )
    );
    cloth.position.y = -0.28;
    clGroup.add(pivot);
    laundryItems.push({ pivot, phase: i * 1.3 });
  }

  // Mailbox & flower bushes
  const mailbox = new THREE.Group();
  mailbox.position.set(2.9, 0, 3.8);
  addSolid(mailbox, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 1.05, 8)), mats.darkWood)).position.y = 0.525;
  addSolid(mailbox, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.24, 0.24, 0.46, 2, 0.06)), mats.shingleRed)).position.y = 1.12;
  zGroup.add(mailbox);

  for (const [fx, fz] of [[-4.8, 3.4], [4.8, 3.4], [-4.8, -2.0]]) {
    const bush = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.55, 10, 8)), mats.oakBright));
    bush.scale.set(1.2, 0.78, 1.1);
    bush.position.set(fx, 0.36, fz);
  }

  // ---- Power Pole & Prop: transformer ([163.2, 0, -1.2]) ----
  const poleX = 3.2;
  const poleZ = -1.2;
  const transformerGroup = new THREE.Group();
  transformerGroup.position.set(poleX, 0, poleZ);
  zGroup.add(transformerGroup);

  const pole = addSolid(transformerGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.17, 6.8, 10)), mats.darkWood));
  pole.position.y = 3.4;
  const xArm = addSolid(transformerGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.75, 0.12, 0.14, 1, 0.02)), mats.darkWood));
  xArm.position.set(0, 5.95, 0);
  for (const ix of [-0.65, 0, 0.65]) {
    addSolid(transformerGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.18, 8)), mats.chrome)).position.set(ix, 6.10, 0);
  }

  // Grey cylindrical transformer can at y = 4.6 m
  const canMat = gloss({ base: '#8c96a2', roughness: 0.32, clearcoat: 0.75 });
  const canBody = addSolid(transformerGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 16)), canMat));
  canBody.position.set(-0.26, 4.65, 0.12);
  const canLid = addSolid(transformerGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16)), mats.darkMetal));
  canLid.position.set(-0.26, 5.14, 0.12);

  // Power drop wire to house roof
  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 6.1, 0),
    new THREE.Vector3(-2.5, 4.9, -1.5),
    new THREE.Vector3(-4.8, 4.2, -2.9),
  ]);
  transformerGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(wireCurve, 14, 0.022, 6, false)), mats.darkMetal));

  // Spark FX + jagged blue electric arc on the transformer can
  const arcMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x6ef0ff, toneMapped: false }));
  const arcCoreMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const arcSegs = [];
  const sRand = rng('shenandoah:transformerArc');
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.026, 0.75, 6)), i % 2 === 0 ? arcMat : arcCoreMat);
    seg.visible = false;
    transformerGroup.add(seg);
    arcSegs.push({ mesh: seg, baseAng: (i / 6) * Math.PI * 2, phase: sRand() * Math.PI * 2 });
  }

  const sparkGeo = trackGeo(new THREE.OctahedronGeometry(0.09, 0));
  const sparkMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const sparkCount = 24;
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
  sparkMesh.frustumCulled = false;
  const sparkEntries = [];
  const spCol = new THREE.Color();
  for (let i = 0; i < sparkCount; i++) {
    spCol.setHex(i % 2 === 0 ? 0xffe45e : 0x6ef0ff);
    sparkMesh.setColorAt(i, spCol);
    const a = sRand() * Math.PI * 2;
    const spd = 1.6 + sRand() * 2.4;
    sparkEntries.push({
      vx: Math.cos(a) * spd,
      vy: 0.8 + sRand() * 2.4,
      vz: Math.sin(a) * spd,
      delay: (i / sparkCount) * 0.45,
      scale: 0.7 + sRand() * 0.8,
    });
  }
  if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
  sparkMesh.visible = false;
  transformerGroup.add(sparkMesh);

  const sparkLight = new THREE.PointLight(0x70e8ff, 0, 14, 1.3);
  sparkLight.position.set(-0.26, 4.9, 0.6);
  transformerGroup.add(sparkLight);

  const spDummy = new THREE.Object3D();
  transformerGroup.userData.applyAnim = (animList, tRel = 0) => {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      transformerGroup.visible = false;
      return;
    }
    transformerGroup.visible = true;

    let sparkAnim = null;
    for (const a of raw) {
      if (a.do === 'spark' && (a.t ?? 0) <= tRel + 1e-4) sparkAnim = a;
    }

    if (!sparkAnim) {
      for (const s of arcSegs) s.mesh.visible = false;
      sparkMesh.visible = false;
      sparkLight.intensity = 0;
      return;
    }

    const dt = Math.max(0, tRel - (sparkAnim.t ?? 0));
    const activeWindow = dt < 1.8;
    sparkMesh.visible = activeWindow;
    if (!activeWindow) {
      for (const s of arcSegs) s.mesh.visible = false;
      sparkLight.intensity = 0;
      return;
    }

    const pulse = 0.55 + 0.45 * Math.sin(dt * 42);
    sparkLight.intensity = 14 * pulse;

    for (let i = 0; i < arcSegs.length; i++) {
      const a = arcSegs[i];
      const on = Math.sin(dt * 38 + a.phase) > -0.25;
      a.mesh.visible = on;
      if (on) {
        const ang = a.baseAng + Math.sin(dt * 24 + i) * 0.6;
        a.mesh.position.set(-0.26 + Math.cos(ang) * 0.36, 4.95 + Math.sin(dt * 31 + i) * 0.25, 0.12 + Math.sin(ang) * 0.36);
        a.mesh.rotation.set(Math.sin(dt * 28 + i) * 1.1, ang, Math.cos(dt * 22 + i) * 0.9);
        a.mesh.scale.set(1, 0.6 + 0.7 * pulse, 1);
      }
    }

    for (let i = 0; i < sparkCount; i++) {
      const sp = sparkEntries[i];
      const cyc = ((dt + sp.delay) % 0.65) / 0.65;
      const st = cyc * 0.65;
      const px = -0.26 + sp.vx * st;
      const py = 4.95 + sp.vy * st - 4.9 * st * st;
      const pz = 0.12 + sp.vz * st;
      spDummy.position.set(px, py, pz);
      spDummy.rotation.set(st * 12, st * 9, i);
      spDummy.scale.setScalar(sp.scale * (1 - cyc));
      spDummy.updateMatrix();
      sparkMesh.setMatrixAt(i, spDummy.matrix);
    }
    sparkMesh.instanceMatrix.needsUpdate = true;
  };

  function updateYard(tSec) {
    for (const item of laundryItems) {
      item.pivot.rotation.x = 0.22 + Math.sin(tSec * 5.2 + item.phase) * 0.26;
      item.pivot.rotation.z = Math.cos(tSec * 3.8 + item.phase) * 0.08;
    }
  }

  return { transformerGroup, updateYard };
}

// ============================================================================
// Zone 4: Ranger Station (Interior + Porch, [240, 0, 0])
// ============================================================================

function buildStationZone(group, mats, trackGeo, trackMat, trackDisposables) {
  const zGroup = new THREE.Group();
  zGroup.position.set(...ZONE_STATION);
  group.add(zGroup);

  // Exterior Shenandoah backdrop around the station (for both big back window & exterior porch!)
  buildOutdoorZoneBackdrop(
    zGroup,
    'station',
    {
      treeCount: 44,
      isClear: (x, z) => !(Math.abs(x) < 6.2 && z > -15.5 && z < 17.5),
    },
    mats,
    trackGeo,
    trackMat,
    trackDisposables
  );

  const logMat = gloss({ base: '#7a4b29', roughness: 0.42, clearcoat: 0.45 });
  const plankTex = makeWoodPlankTexture('shenandoah:stationFloor', '#8c5c38', 'rgba(35,18,8,0.48)', 4, 4, trackDisposables);
  const floorMat = trackMat(new THREE.MeshPhysicalMaterial({ map: plankTex, roughness: 0.35, clearcoat: 0.55 }));

  // Interior Cabin Room: x in [-3.4, +3.4], z in [-3.2, +4.8], y in [0, 3.8]
  const cabinFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.0, 8.2)), floorMat);
  cabinFloor.rotation.x = -Math.PI / 2;
  cabinFloor.position.set(0, 0.01, 0.8);
  cabinFloor.receiveShadow = true;
  zGroup.add(cabinFloor);

  const rug = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.4, 0.02, 2.4, 1, 0.01)), mats.pineMid);
  rug.position.set(0, 0.02, 0.2);
  zGroup.add(rug);

  const ceiling = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.16, 8.4)), mats.darkWood));
  ceiling.position.set(0, 3.88, 0.8);

  // Gable exterior roof over cabin (y = 3.9..5.6)
  const cabRoofShape = new THREE.Shape();
  cabRoofShape.moveTo(-4.1, 0);
  cabRoofShape.lineTo(4.1, 0);
  cabRoofShape.lineTo(0, 1.85);
  cabRoofShape.closePath();
  const cabRoofGeo = trackGeo(new THREE.ExtrudeGeometry(cabRoofShape, { depth: 8.8, bevelEnabled: false }));
  cabRoofGeo.translate(0, 0, -4.4);
  const cabRoof = addSolid(zGroup, new THREE.Mesh(cabRoofGeo, mats.shingleSlate));
  cabRoof.position.set(0, 3.92, 0.8);

  // Side log walls (x = ±3.45)
  for (const sx of [-1, 1]) {
    for (let ly = 0.25; ly < 3.8; ly += 0.38) {
      const log = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 8.2, 10)), logMat));
      log.rotation.x = Math.PI / 2;
      log.position.set(sx * 3.45, ly, 0.8);
    }
  }

  // Front exterior wall (z = +4.8) with doorway & porch windows
  for (const [fx, fy, fw, fh] of [
    [-2.1, 1.9, 2.8, 3.8],
    [2.1, 1.9, 2.8, 3.8],
    [0, 3.05, 1.6, 1.5],
  ]) {
    const wall = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw, fh, 0.28)), logMat));
    wall.position.set(fx, fy, 4.8);
  }
  const frontDoor = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.18, 2.25, 0.14, 1, 0.02)), mats.darkWood));
  frontDoor.position.set(0, 1.25, 4.82);

  // Back wall (z = -3.2) built around big window (x = [-1.5..+1.5], y = [1.05..2.85])
  for (const [bx, by, bw, bh] of [
    [0, 0.525, 7.0, 1.05],
    [0, 3.35, 7.0, 1.0],
    [-2.5, 1.95, 2.0, 1.85],
    [2.5, 1.95, 2.0, 1.85],
  ]) {
    const bwMesh = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, bh, 0.26)), logMat));
    bwMesh.position.set(bx, by, -3.2);
  }

  // Big Window Frame + Mullions + Rain-streaked Glass
  const winGroup = new THREE.Group();
  winGroup.position.set(0, 1.95, -3.2);
  zGroup.add(winGroup);
  addSolid(winGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.15, 0.10, 0.34, 1, 0.02)), mats.darkWood)).position.y = -0.90;
  addSolid(winGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.15, 0.10, 0.34, 1, 0.02)), mats.darkWood)).position.y = 0.90;
  addSolid(winGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.80, 0.14)), mats.darkWood));
  addSolid(winGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 0.06, 0.14)), mats.darkWood));

  const rainGlassTex = makeRainGlassTexture(trackDisposables);
  const glassPaneMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: rainGlassTex,
      color: 0xbce6ff,
      transparent: true,
      opacity: 0.42,
      roughness: 0.1,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );
  const windowGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.96, 1.76)), glassPaneMat);
  winGroup.add(windowGlass);

  // Desk with 2-way radio + rotary phone + brass lamp at [1.05, 0, -1.15] (beside station.desk [-0.4, 0, -0.7])
  const desk = new THREE.Group();
  desk.position.set(1.05, 0, -1.15);
  desk.rotation.y = -0.24;
  zGroup.add(desk);
  const deskTop = addSolid(desk, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.55, 0.09, 0.78, 2, 0.02)), mats.warmWood));
  deskTop.position.y = 0.74;
  for (const lx of [-0.66, 0.66]) {
    for (const lz of [-0.30, 0.30]) {
      addSolid(desk, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.09, 0.72, 0.09, 1, 0.01)), mats.darkWood)).position.set(lx, 0.36, lz);
    }
  }
  // Radio with glowing dial & whip antenna
  const radio = addSolid(desk, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.42, 0.24, 0.26, 2, 0.02)), mats.darkMetal));
  radio.position.set(-0.36, 0.90, 0.02);
  const radioDial = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.18, 0.08)), trackMat(new THREE.MeshBasicMaterial({ color: 0x7cff96, toneMapped: false })));
  radioDial.position.set(-0.36, 0.92, 0.155);
  desk.add(radioDial);
  addSolid(desk, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.014, 0.56, 6)), mats.chrome)).position.set(-0.50, 1.26, -0.05);

  // Rotary desk phone
  const phoneBase = addSolid(desk, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.22, 0.12, 0.22, 2, 0.02)), mats.darkMetal));
  phoneBase.position.set(0.18, 0.84, 0.06);
  const handset = addSolid(desk, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.28, 0.06, 0.08, 2, 0.02)), mats.darkMetal));
  handset.position.set(0.18, 0.93, 0.06);

  // Warm desk lamp
  addSolid(desk, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.26, 10)), mats.gold)).position.set(0.55, 0.91, -0.14);
  const lampShade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.18, 12)), trackMat(new THREE.MeshBasicMaterial({ color: 0xffe49a, toneMapped: false })));
  lampShade.position.set(0.55, 1.12, -0.14);
  desk.add(lampShade);

  // Hat rack at [-2.15, 0, -2.55]
  const hatRack = new THREE.Group();
  hatRack.position.set(-2.15, 0, -2.55);
  addSolid(hatRack, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 12)), mats.darkWood)).position.y = 0.04;
  addSolid(hatRack, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.06, 1.72, 10)), mats.darkWood)).position.y = 0.88;
  for (let p = 0; p < 4; p++) {
    const peg = addSolid(hatRack, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 6)), mats.darkWood));
    const a = (p / 4) * Math.PI * 2;
    peg.position.set(Math.cos(a) * 0.08, 1.62, Math.sin(a) * 0.08);
    peg.rotation.z = -Math.cos(a) * 0.8;
    peg.rotation.x = Math.sin(a) * 0.8;
  }
  const spareHat = gloss({ base: '#b08a52', roughness: 0.45, clearcoat: 0.2 });
  addSolid(hatRack, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.025, 14)), spareHat)).position.set(0.14, 1.68, 0.04);
  addSolid(hatRack, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.12, 12)), spareHat)).position.set(0.14, 1.74, 0.04);
  zGroup.add(hatRack);

  // Park map on the back-right wall ([2.25, 1.95, -3.04])
  const mapTex = makeParkMapTexture(trackDisposables);
  const mapFrame = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.36, 1.04, 0.06, 1, 0.01)), mats.darkWood));
  mapFrame.position.set(2.25, 1.95, -3.05);
  const mapFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.24, 0.92)),
    trackMat(new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.5 }))
  );
  mapFace.position.set(2.25, 1.95, -3.01);
  zGroup.add(mapFace);

  // Interior side door on left wall at [-3.30, 0, -1.5] (anchor station.door at [237.6, 0, -1.5])
  const sideDoor = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.12, 2.22, 1.05, 1, 0.02)), mats.darkWood));
  sideDoor.position.set(-3.26, 1.11, -1.5);

  // Station interior warm fill light (keeps interior bright & saturated in storm preset)
  const interiorLight = new THREE.PointLight(0xffdca0, 12, 14, 1.0);
  interiorLight.position.set(0, 3.2, 0.8);
  zGroup.add(interiorLight);

  // Exterior Porch on +Z facade (z = 4.8..7.2, deck y = 0.35)
  const porchDeck = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7.4, 0.35, 2.4, 2, 0.03)), mats.warmWood));
  porchDeck.position.set(0, 0.175, 6.0);
  const porchSteps = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.2, 0.18, 0.65, 1, 0.02)), mats.warmWood));
  porchSteps.position.set(0, 0.09, 7.45);

  const porchRoof = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7.6, 0.16, 2.7, 1, 0.02)), mats.shingleSlate));
  porchRoof.position.set(0, 3.15, 6.1);
  porchRoof.rotation.x = 0.16;

  for (const px of [-3.4, -1.35, 1.35, 3.4]) {
    addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.16, 2.75, 0.16, 1, 0.02)), mats.warmWood)).position.set(px, 1.72, 7.05);
  }
  for (const rx of [-2.38, 2.38]) {
    addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.05, 0.10, 0.10, 1, 0.01)), mats.warmWood)).position.set(rx, 1.18, 7.05);
  }

  // Porch warm windows + bench + sign + porch light
  for (const wx of [-2.2, 2.2]) {
    const pWin = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.1, 1.1)), mats.warmWindowGlow);
    pWin.position.set(wx, 1.78, 4.96);
    zGroup.add(pWin);
  }
  const porchBench = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.45, 0.44, 0.48, 1, 0.02)), mats.darkWood));
  porchBench.position.set(-2.2, 0.57, 5.45);

  const stSignTex = makeSignTexture({
    width: 640,
    height: 140,
    bg: '#4b301c',
    border: '#f0d8a0',
    borderWidth: 10,
    lines: [{ text: 'RANGER STATION', px: 58, y: 70, color: '#fff3d4' }],
  });
  trackDisposables.push(stSignTex);
  const stSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.4, 0.52)),
    trackMat(new THREE.MeshStandardMaterial({ map: stSignTex, roughness: 0.45 }))
  );
  stSign.position.set(0, 3.45, 7.35);
  zGroup.add(stSign);

  const porchLight = new THREE.PointLight(0xffd48a, 9, 14, 1.1);
  porchLight.position.set(0, 2.7, 6.4);
  zGroup.add(porchLight);

  function updateStation(tSec) {
    rainGlassTex.offset.y = (tSec * 0.45) % 1;
    rainGlassTex.offset.x = (tSec * 0.06) % 1;
  }

  return { updateStation };
}

// ============================================================================
// Zone 5: Freshwater Mountain Pool & Cartoon Black Bear ([320, 0, 0])
// ============================================================================

function buildPoolZone(group, anchors, mats, trackGeo, trackMat, trackDisposables) {
  const zGroup = new THREE.Group();
  zGroup.position.set(...ZONE_POOL);
  group.add(zGroup);

  buildOutdoorZoneBackdrop(
    zGroup,
    'pool',
    {
      treeCount: 44,
      groundHex: '#355f3b',
      patchHex: '#2a4d30',
      isClear: (x, z) => !(Math.abs(x) < 7.0 && z > -5.5 && z < 16.5),
    },
    mats,
    trackGeo,
    trackMat,
    trackDisposables
  );

  // Mossy fishing bank at pool.bank ([320, 0.16, -0.8]) — water sits IN FRONT (+z) of Roy!
  const bankMound = addSolid(
    zGroup,
    new THREE.Mesh(trackGeo(new RoundedBoxGeometry(8.2, 0.34, 3.6, 2, 0.12)), mats.moss),
    false,
    true
  );
  bankMound.position.set(0, 0.0, -1.4);

  // Freshwater Pool at [0, 0.05, 3.8] (z = 0.2..7.4)
  const poolGeo = trackGeo(new THREE.CircleGeometry(4.4, 36));
  poolGeo.rotateX(-Math.PI / 2);
  poolGeo.scale(1.25, 1, 0.88);
  const waterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1b7c96,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.86,
    })
  );
  const poolWater = new THREE.Mesh(poolGeo, waterMat);
  poolWater.position.set(0, 0.05, 3.7);
  poolWater.receiveShadow = true;
  zGroup.add(poolWater);

  // Dark pebble bed under pool
  const bedGeo = trackGeo(new THREE.CircleGeometry(4.5, 32));
  bedGeo.rotateX(-Math.PI / 2);
  bedGeo.scale(1.25, 1, 0.88);
  const poolBed = new THREE.Mesh(bedGeo, mats.granite);
  poolBed.position.set(0, 0.015, 3.7);
  zGroup.add(poolBed);

  // Small Waterfall on left rocky ledge ([-4.2, 0, 1.4]) cascading into pool
  const wfRocks = [
    [-4.6, 1.1, 1.2, 1.8, 2.2, 1.6],
    [-4.1, 0.7, 2.4, 1.2, 1.4, 1.3],
    [-4.9, 1.4, 0.1, 1.6, 2.7, 1.5],
  ];
  for (const [rx, ry, rz, sx, sy, sz] of wfRocks) {
    const r = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.85, 1)), mats.granite));
    r.position.set(rx, ry, rz);
    r.scale.set(sx, sy, sz);
  }
  const wfMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xbef2ff,
      transparent: true,
      opacity: 0.82,
      toneMapped: false,
    })
  );
  const wfSheet = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.1, 2.15, 0.32, 1, 0.08)), wfMat);
  wfSheet.position.set(-3.75, 1.05, 1.55);
  wfSheet.rotation.z = -0.22;
  wfSheet.rotation.y = 0.45;
  zGroup.add(wfSheet);

  // Waterfall splash ring
  const wfFoamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xecfbff,
      transparent: true,
      opacity: 0.78,
      toneMapped: false,
    })
  );
  const wfFoam = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.55, 0.95, 20)), wfFoamMat);
  wfFoam.rotation.x = -Math.PI / 2;
  wfFoam.position.set(-3.3, 0.07, 1.7);
  zGroup.add(wfFoam);

  // Shoreline boulders & cattail reeds (keeping center sightline clear!)
  for (const [bx, bz, bs] of [
    [4.4, 1.2, 0.9],
    [4.9, 2.6, 0.75],
    [-3.8, 4.4, 0.85],
    [3.9, 5.2, 0.7],
    [-2.5, -1.6, 0.65],
    [2.8, -1.5, 0.72],
  ]) {
    const br = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.58, 1)), mats.granite));
    br.position.set(bx, bs * 0.30, bz);
    br.scale.set(bs * 1.3, bs * 0.75, bs);
  }

  const reedGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.025, 0.92, 6));
  reedGeo.translate(0, 0.46, 0);
  const reedHeadGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 8));
  for (const [rx, rz] of [
    [-4.2, 3.4], [-4.5, 3.7], [-3.9, 3.8],
    [4.2, 0.6], [4.5, 0.9], [4.6, 3.8], [4.3, 4.1],
    [-2.8, 0.3], [3.1, 0.2],
  ]) {
    addSolid(zGroup, new THREE.Mesh(reedGeo, mats.pineMid)).position.set(rx, 0.02, rz);
    addSolid(zGroup, new THREE.Mesh(reedHeadGeo, mats.darkWood)).position.set(rx, 0.86, rz);
  }

  // Animated water ripple rings
  const rippleMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xd8f6ff,
      transparent: true,
      opacity: 0.5,
      toneMapped: false,
      depthWrite: false,
    })
  );
  const ripples = [];
  for (let i = 0; i < 4; i++) {
    const rm = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.32, 0.44, 24)), rippleMat);
    rm.rotation.x = -Math.PI / 2;
    rm.position.set((i - 1.5) * 1.1, 0.07, 2.4 + (i % 2) * 1.2);
    zGroup.add(rm);
    ripples.push({ mesh: rm, phase: i * 0.25 });
  }

  // ---- Prop: bear (glossy cartoon black bear ~1.6 m long on all fours) ----
  const bearGroup = new THREE.Group();
  const defaultBearPos = [ZONE_POOL[0] + 2.6, 0.16, -0.5];
  bearGroup.position.set(...defaultBearPos);
  bearGroup.rotation.y = -Math.PI / 2;
  group.add(bearGroup);

  const bearFur = gloss({ base: '#1e2128', roughness: 0.24, clearcoat: 0.95 });
  const bearMuzzleMat = gloss({ base: '#a8845c', roughness: 0.32, clearcoat: 0.45 });
  const bearPadMat = gloss({ base: '#5a4538', roughness: 0.45 });
  const eyeWhiteMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbfaf5, toneMapped: false }));
  const eyePupilMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0a0204 }));
  const noseMat = gloss({ base: '#121012', roughness: 0.12, clearcoat: 1.0 });

  // Rig pivot at hind hip so bear can rear up smoothly on hind legs!
  const bearRearPivot = new THREE.Group();
  bearRearPivot.position.set(0, 0.42, -0.45);
  bearGroup.add(bearRearPivot);

  const bearTorso = addSolid(bearRearPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.46, 16, 12)), bearFur));
  bearTorso.scale.set(0.95, 0.92, 1.52); // ~1.4 m long torso
  bearTorso.position.set(0, 0.18, 0.45);

  const bearBelly = addSolid(bearRearPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 12, 10)), bearPadMat));
  bearBelly.scale.set(0.88, 0.72, 1.28);
  bearBelly.position.set(0, 0.08, 0.45);

  const bearTail = addSolid(bearRearPivot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), bearFur));
  bearTail.position.set(0, 0.26, -0.22);

  // Cute round head + tan snout + button nose + cartoon eyes + round ears
  const bearHead = new THREE.Group();
  bearHead.position.set(0, 0.38, 1.15);
  bearRearPivot.add(bearHead);

  const skull = addSolid(bearHead, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 16, 12)), bearFur));
  skull.scale.set(1.06, 0.96, 1.0);
  const snout = addSolid(bearHead, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 12, 10)), bearMuzzleMat));
  snout.scale.set(1.05, 0.85, 1.15);
  snout.position.set(0, -0.05, 0.24);
  const nose = addSolid(bearHead, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 10, 8)), noseMat));
  nose.scale.set(1.2, 0.85, 0.9);
  nose.position.set(0, -0.01, 0.39);
  const jaw = addSolid(bearHead, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.10, 10, 8)), bearMuzzleMat));
  jaw.scale.set(0.95, 0.55, 1.0);
  jaw.position.set(0, -0.14, 0.22);

  for (const sx of [-1, 1]) {
    const ear = addSolid(bearHead, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 10, 8)), bearFur));
    ear.scale.set(1.0, 1.0, 0.55);
    ear.position.set(sx * 0.21, 0.22, -0.02);
    const earIn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 6)), bearMuzzleMat);
    earIn.scale.set(1, 1, 0.5);
    earIn.position.set(sx * 0.21, 0.22, 0.015);
    bearHead.add(earIn);

    const eyeW = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 10, 8)), eyeWhiteMat);
    eyeW.position.set(sx * 0.11, 0.08, 0.23);
    const eyeP = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 8, 6)), eyePupilMat);
    eyeP.position.set(sx * 0.115, 0.08, 0.268);
    bearHead.add(eyeW, eyeP);
  }

  // 4 articulated cartoon legs
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.095, 0.42, 10));
  legGeo.translate(0, -0.21, 0);
  const pawGeo = trackGeo(new THREE.SphereGeometry(0.115, 10, 8));
  pawGeo.scale(1.0, 0.65, 1.25);

  function makeBearLeg(parent, x, y, z) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    addSolid(pivot, new THREE.Mesh(legGeo, bearFur));
    const paw = addSolid(pivot, new THREE.Mesh(pawGeo, bearFur));
    paw.position.set(0, -0.40, 0.04);
    parent.add(pivot);
    return pivot;
  }

  const frontLegL = makeBearLeg(bearRearPivot, -0.24, 0.02, 0.88);
  const frontLegR = makeBearLeg(bearRearPivot, 0.24, 0.02, 0.88);
  const hindLegL = makeBearLeg(bearGroup, -0.24, 0.44, -0.42);
  const hindLegR = makeBearLeg(bearGroup, 0.24, 0.44, -0.42);

  // Spinning gold dizzy stars for `bonk`
  const starsGroup = new THREE.Group();
  starsGroup.position.set(0, 1.25, 0.55);
  starsGroup.visible = false;
  bearGroup.add(starsGroup);
  const starMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffdf42, toneMapped: false }));
  const starGeo = trackGeo(new THREE.OctahedronGeometry(0.09, 0));
  const dizzyStars = [];
  for (let i = 0; i < 4; i++) {
    const sm = new THREE.Mesh(starGeo, starMat);
    starsGroup.add(sm);
    dizzyStars.push(sm);
  }

  bearGroup.userData.applyAnim = (animList, tRel = 0) => {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      bearGroup.visible = false;
      return;
    }
    bearGroup.visible = true;

    let pos = [...defaultBearPos];
    let yaw = -Math.PI / 2;
    let walkPhase = 0;
    let rearAmt = 0;
    let snapAmt = 0;
    let dizzyDt = -1;
    let bodySquash = 1.0;

    for (let i = 0; i < raw.length; i++) {
      const a = raw[i];
      const t0 = a.t ?? 0;

      if (a.do === 'walk') {
        const from = resolvePos(a.from, anchors, pos);
        const to = resolvePos(a.to, anchors, pos);
        const dur = Math.max(0.05, a.dur ?? 0.9);
        const dx = to[0] - from[0];
        const dz = to[2] - from[2];
        const dist = Math.hypot(dx, dz);
        if (tRel < t0) {
          if (i === 0) {
            pos = [...from];
            if (dist > 1e-4) yaw = Math.atan2(dx, dz);
          }
          break;
        }
        const u = clamp((tRel - t0) / dur, 0, 1);
        pos = [lerp(from[0], to[0], u), lerp(from[1], to[1], u), lerp(from[2], to[2], u)];
        if (dist > 1e-4) yaw = Math.atan2(dx, dz);
        walkPhase = u < 1 ? (tRel - t0) * 9.0 : 0;
        rearAmt = 0;
        dizzyDt = -1;
      } else if (a.do === 'steal' && tRel >= t0) {
        const dt = tRel - t0;
        rearAmt = ease.outBack(clamp(dt / 0.25, 0, 1));
        snapAmt = Math.max(0, Math.sin(dt * 11.5));
        dizzyDt = -1;
      } else if (a.do === 'bonk' && tRel >= t0) {
        const dt = tRel - t0;
        rearAmt = 0;
        snapAmt = 0;
        dizzyDt = dt;
        bodySquash = dt < 0.22 ? 1.0 - 0.22 * Math.sin((dt / 0.22) * Math.PI) : 1.0;
      } else if (a.do === 'flee' && tRel >= t0) {
        const from = [...pos];
        const to = resolvePos(a.to, anchors, [from[0] + 5.0, from[1], from[2] - 1.5]);
        const dur = Math.max(0.05, a.dur ?? 0.8);
        const dx = to[0] - from[0];
        const dz = to[2] - from[2];
        const dist = Math.hypot(dx, dz);
        const u = clamp((tRel - t0) / dur, 0, 1);
        pos = [lerp(from[0], to[0], u), lerp(from[1], to[1], u), lerp(from[2], to[2], u)];
        if (dist > 1e-4) yaw = Math.atan2(dx, dz);
        walkPhase = (tRel - t0) * 18.0;
        rearAmt = 0;
        dizzyDt = -1;
      }
    }

    bearGroup.position.set(pos[0], pos[1] + Math.abs(Math.sin(walkPhase)) * 0.04, pos[2]);
    bearGroup.rotation.y = yaw;
    bearGroup.scale.set(1 / Math.sqrt(bodySquash), bodySquash, 1 / Math.sqrt(bodySquash));

    bearRearPivot.rotation.x = -rearAmt * 1.05;
    bearRearPivot.rotation.z = dizzyDt >= 0 ? Math.sin(dizzyDt * 8.5) * 0.14 : 0;

    bearHead.rotation.x = rearAmt * 0.72 + snapAmt * 0.28;
    bearHead.rotation.y = dizzyDt >= 0 ? Math.sin(dizzyDt * 7.2) * 0.35 : 0;
    jaw.position.y = -0.14 - snapAmt * 0.07;

    const legSw = Math.sin(walkPhase) * 0.45;
    frontLegL.rotation.x = rearAmt > 0.1 ? -0.65 - snapAmt * 0.55 : legSw;
    frontLegR.rotation.x = rearAmt > 0.1 ? -0.65 + snapAmt * 0.55 : -legSw;
    hindLegL.rotation.x = -legSw;
    hindLegR.rotation.x = legSw;

    if (dizzyDt >= 0) {
      starsGroup.visible = true;
      starsGroup.position.set(0, 1.15, 0.72);
      for (let i = 0; i < dizzyStars.length; i++) {
        const ang = dizzyDt * 5.5 + (i / dizzyStars.length) * Math.PI * 2;
        dizzyStars[i].position.set(Math.cos(ang) * 0.36, Math.sin(ang * 2) * 0.05, Math.sin(ang) * 0.36);
        dizzyStars[i].rotation.y = dizzyDt * 6 + i;
      }
    } else {
      starsGroup.visible = false;
    }
  };

  function updatePool(tSec) {
    wfMat.opacity = 0.76 + 0.12 * Math.sin(tSec * 8.5);
    wfSheet.scale.x = 1 + 0.05 * Math.sin(tSec * 11);
    wfFoam.scale.setScalar(0.9 + 0.18 * Math.sin(tSec * 7.5));
    for (const r of ripples) {
      const cyc = (tSec * 0.65 + r.phase) % 1;
      r.mesh.scale.setScalar(0.4 + cyc * 1.8);
      r.mesh.material.opacity = 0.55 * (1 - cyc);
    }
  }

  return { bearGroup, updatePool };
}

// ============================================================================
// Zone 6: Exhibit Hall ([400, 0, 0])
// ============================================================================

function buildHallZone(group, mats, trackGeo, trackMat, trackDisposables) {
  const zGroup = new THREE.Group();
  zGroup.position.set(...ZONE_HALL);
  group.add(zGroup);

  const floorTex = makeWoodPlankTexture('shenandoah:hallFloor', '#6e3922', 'rgba(26,10,4,0.48)', 5, 5, trackDisposables);
  const floorMat = trackMat(new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: 0.16, clearcoat: 0.95 }));
  const crimsonWall = gloss({ base: '#6e1c28', roughness: 0.45, clearcoat: 0.25 });
  const creamTrim = gloss({ base: '#f0e4cc', roughness: 0.35, clearcoat: 0.35 });
  const marbleMat = gloss({ base: '#efeae0', roughness: 0.20, clearcoat: 0.85 });
  const velvetRed = gloss({ base: '#b81d2c', roughness: 0.5, clearcoat: 0.2 });
  const glassCaseMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdaf2ff,
      roughness: 0.06,
      transparent: true,
      opacity: 0.24,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );

  // Enclosed museum gallery room (12 m x 11 m x 5.2 m)
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(12.2, 11.2)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 1.0);
  floor.receiveShadow = true;
  zGroup.add(floor);

  const ceiling = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(12.2, 11.2)), creamTrim));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 5.2, 1.0);

  const backWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(12.2, 5.2)), crimsonWall);
  backWall.position.set(0, 2.6, -4.5);
  const leftWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.2, 5.2)), crimsonWall);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-6.0, 2.6, 1.0);
  const rightWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.2, 5.2)), crimsonWall);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(6.0, 2.6, 1.0);
  const frontWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(12.2, 5.2)), crimsonWall);
  frontWall.rotation.y = Math.PI;
  frontWall.position.set(0, 2.6, 6.5);
  zGroup.add(backWall, leftWall, rightWall, frontWall);

  // Cream wainscoting & gold moulding
  const wainscot = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.0, 1.0, 0.10)), creamTrim));
  wainscot.position.set(0, 0.5, -4.44);
  const goldRail = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.0, 0.10, 0.14)), mats.gold));
  goldRail.position.set(0, 1.02, -4.42);

  // Generic exhibit banner on back wall (no logos!)
  const hallBannerTex = makeSignTexture({
    width: 768,
    height: 160,
    bg: '#16284a',
    border: '#e8c254',
    borderWidth: 10,
    lines: [{ text: 'WORLD RECORD EXHIBIT', px: 54, y: 80, color: '#fff3d4' }],
  });
  trackDisposables.push(hallBannerTex);
  const banner = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.2, 0.88)),
    trackMat(new THREE.MeshStandardMaterial({ map: hallBannerTex, roughness: 0.35 }))
  );
  banner.position.set(0, 3.65, -4.42);
  zGroup.add(banner);

  // Two framed museum wall paintings flanking the cases
  for (const [fx, title] of [[-3.8, 'STRIKE 1969'], [3.8, 'STRIKE 1977']]) {
    addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.5, 1.8, 0.08, 1, 0.02)), mats.gold)).position.set(fx, 2.45, -4.44);
    const pTex = makeSignTexture({
      width: 256,
      height: 320,
      bg: '#1c3e66',
      border: '#e8c254',
      borderWidth: 10,
      lines: [
        { text: 'EXHIBIT', px: 34, y: 86, color: '#ffe48a' },
        { text: title, px: 30, y: 184, color: '#ffffff' },
      ],
    });
    trackDisposables.push(pTex);
    const pFace = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.3, 1.6)),
      trackMat(new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.4 }))
    );
    pFace.position.set(fx, 2.45, -4.39);
    zGroup.add(pFace);
  }

  // Two Glass Display Cases on Plinths at x = -1.2 and +1.2, z = -0.4
  const hatFelt = gloss({ base: '#b08a52', roughness: 0.45, clearcoat: 0.15 });
  const hatBand = gloss({ base: '#241a12', roughness: 0.45 });
  const charMat = gloss({ base: '#120e0e', roughness: 0.85 });

  for (const [cx, yr] of [[-1.2, '1969'], [1.2, '1977']]) {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, -0.4);
    zGroup.add(cg);

    // Plinth + gold trim + brass museum plaque
    addSolid(cg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.18, 1.10, 1.18, 2, 0.03)), marbleMat)).position.y = 0.55;
    addSolid(cg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.24, 0.08, 1.24, 1, 0.02)), mats.gold)).position.y = 1.12;
    const plaqueTex = makeSignTexture({
      width: 256,
      height: 96,
      bg: '#e5b94c',
      border: '#5e4214',
      borderWidth: 8,
      lines: [{ text: `HAT · ${yr}`, px: 36, y: 48, color: '#1e1408' }],
    });
    trackDisposables.push(plaqueTex);
    const plaque = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.62, 0.23)),
      trackMat(new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.35, metalness: 0.4 }))
    );
    plaque.position.set(0, 0.82, 0.60);
    cg.add(plaque);

    // Brass stand + ranger campaign hat with dark charred burn hole
    addSolid(cg, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.08, 0.28, 10)), mats.gold)).position.y = 1.28;
    const hatGroup = new THREE.Group();
    hatGroup.position.set(0, 1.46, 0);
    hatGroup.rotation.y = cx < 0 ? 0.24 : -0.24;
    addSolid(hatGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 20)), hatFelt));
    addSolid(hatGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.19, 0.20, 16)), hatFelt)).position.y = 0.11;
    addSolid(hatGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.186, 0.186, 0.04, 16)), hatBand)).position.y = 0.04;
    // Charred burn hole patch on the crown + brim edge
    const burnRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.078, 0.04, 12)), charMat);
    burnRing.position.set(cx < 0 ? 0.06 : -0.06, 0.21, 0.06);
    hatGroup.add(burnRing);
    cg.add(hatGroup);

    // Clear glass display hood + gold corner frame posts
    const hood = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.06, 0.84, 1.06, 1, 0.01)), glassCaseMat);
    hood.position.y = 1.56;
    cg.add(hood);
    for (const px of [-0.52, 0.52]) {
      for (const pz of [-0.52, 0.52]) {
        addSolid(cg, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.84, 8)), mats.gold)).position.set(px, 1.56, pz);
      }
    }
    addSolid(cg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.10, 0.04, 1.10, 1, 0.01)), mats.gold)).position.y = 1.99;

    // Gold overhead spotlight cone & light pool
    const spotBeam = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.85, 2.55, 20, 1, true)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffe48c,
          transparent: true,
          opacity: 0.11,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
          toneMapped: false,
        })
      )
    );
    spotBeam.position.set(0, 3.25, 0);
    cg.add(spotBeam);

    const spotCan = addSolid(cg, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 0.30, 12)), mats.gold));
    spotCan.position.set(0, 4.55, 0);

    const caseSpotLight = new THREE.PointLight(0xffdf78, 10, 8, 1.2);
    caseSpotLight.position.set(0, 3.0, 0.5);
    cg.add(caseSpotLight);
  }

  // Velvet rope & brass stanchions in front of the cases (z = +0.85, y = 0.78)
  for (let i = 0; i < 4; i++) {
    const sx = -2.4 + i * 1.6;
    addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 12)), mats.gold)).position.set(sx, 0.03, 0.85);
    addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.82, 10)), mats.gold)).position.set(sx, 0.44, 0.85);
    addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 10, 8)), mats.gold)).position.set(sx, 0.87, 0.85);
    if (i < 3) {
      const ropeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.78, 0.85),
        new THREE.Vector3(sx + 0.8, 0.64, 0.85),
        new THREE.Vector3(sx + 1.6, 0.78, 0.85),
      ]);
      addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.TubeGeometry(ropeCurve, 12, 0.028, 8, false)), velvetRed));
    }
  }

  // Hall warm gallery fill lights
  const hallFill = new THREE.PointLight(0xffe9ba, 12, 18, 1.0);
  hallFill.position.set(0, 4.2, 2.5);
  zGroup.add(hallFill);
}

// ============================================================================
// Global Props: bolt, flash, rain, cloud
// ============================================================================

function buildGlobalProps(group, anchors, lightPreset, trackGeo, trackMat) {
  // ---- 1. bolt (jagged multi-segment bolt with 3 branches from ~14 m up down to `at`) ----
  const boltGroup = new THREE.Group();
  boltGroup.visible = false;
  group.add(boltGroup);

  const boltCoreMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const boltGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xb096ff,
      transparent: true,
      opacity: 0.72,
      toneMapped: false,
    })
  );

  // Helper to place a unit cylinder between two local points
  const unitCyl = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 7));
  const _bUp = new THREE.Vector3(0, 1, 0);
  const _bDir = new THREE.Vector3();

  function makeBoltSegment(p0, p1, radius) {
    const seg = new THREE.Group();
    _bDir.subVectors(p1, p0);
    const len = Math.max(0.01, _bDir.length());
    seg.position.copy(p0).addScaledVector(_bDir, 0.5);
    seg.quaternion.setFromUnitVectors(_bUp, _bDir.clone().divideScalar(len));

    const core = new THREE.Mesh(unitCyl, boltCoreMat);
    core.scale.set(radius, len, radius);
    const glow = new THREE.Mesh(unitCyl, boltGlowMat);
    glow.scale.set(radius * 2.2, len, radius * 2.2);
    seg.add(glow, core);
    return seg;
  }

  // Build bolt in local space from y = 14 down to y = 0 (at [0, 0, 0])
  const trunkPts = [
    new THREE.Vector3(0.4, 14.0, -0.3),
    new THREE.Vector3(-0.9, 11.6, 0.2),
    new THREE.Vector3(0.8, 9.2, -0.2),
    new THREE.Vector3(-0.7, 6.8, 0.25),
    new THREE.Vector3(0.65, 4.4, -0.15),
    new THREE.Vector3(-0.45, 2.2, 0.1),
    new THREE.Vector3(0.0, 0.0, 0.0),
  ];
  const trunkSegs = [];
  for (let i = 0; i < trunkPts.length - 1; i++) {
    const s = makeBoltSegment(trunkPts[i], trunkPts[i + 1], lerp(0.11, 0.06, i / (trunkPts.length - 1)));
    boltGroup.add(s);
    trunkSegs.push(s);
  }

  // 3 jagged branches splitting off the main trunk
  const branchChains = [
    [trunkPts[1], new THREE.Vector3(-2.1, 9.7, 0.4), new THREE.Vector3(-2.9, 7.8, 0.1)],
    [trunkPts[2], new THREE.Vector3(2.2, 7.4, -0.3), new THREE.Vector3(2.8, 5.5, 0.2)],
    [trunkPts[4], new THREE.Vector3(1.6, 2.9, 0.3), new THREE.Vector3(2.1, 1.5, 0.4)],
  ];
  for (const chain of branchChains) {
    for (let i = 0; i < chain.length - 1; i++) {
      const s = makeBoltSegment(chain[i], chain[i + 1], 0.045);
      boltGroup.add(s);
      trunkSegs.push(s);
    }
  }

  const boltLight = new THREE.PointLight(0xdce4ff, 0, 34, 1.1);
  boltLight.position.set(0, 3.2, 1.2);
  boltGroup.add(boltLight);

  // ---- 2. flash (scene-wide light pulse, sharp attack, fast decay) ----
  const flashGroup = new THREE.Group();
  group.add(flashGroup);
  const flashDirLight = new THREE.DirectionalLight(0xeef2ff, 0);
  flashDirLight.position.set(200, 35, 30);
  flashDirLight.target.position.set(200, 0, 0);
  flashGroup.add(flashDirLight, flashDirLight.target);

  // Capture base preset values once so flash modulates cleanly without drift
  const baseGradeLift = lightPreset?.grade?.lift ? [...lightPreset.grade.lift] : [0, 0, 0];
  const baseGradeGain = lightPreset?.grade?.gain ? [...lightPreset.grade.gain] : [1, 1, 1];
  const baseBloom = typeof lightPreset?.bloom === 'number' ? lightPreset.bloom : 0.35;
  const baseAmbientHex = lightPreset?.ambient ? lightPreset.ambient.getHex() : 0x62b2d8;
  const baseRimStrength = typeof lightPreset?.rim?.strength === 'number' ? lightPreset.rim.strength : 0;

  let currentBoltPulse = 0;
  let currentFlashPulse = 0;

  function syncFlashOutput() {
    const total = clamp(Math.max(currentFlashPulse, currentBoltPulse), 0, 1);
    flashDirLight.intensity = 6.2 * total;
    if (lightPreset) {
      if (lightPreset.grade) {
        lightPreset.grade.lift = [
          baseGradeLift[0] + 0.42 * total,
          baseGradeLift[1] + 0.44 * total,
          baseGradeLift[2] + 0.52 * total,
        ];
        lightPreset.grade.gain = [
          baseGradeGain[0] + 0.45 * total,
          baseGradeGain[1] + 0.47 * total,
          baseGradeGain[2] + 0.55 * total,
        ];
      }
      lightPreset.bloom = baseBloom + 0.45 * total;
      if (lightPreset.ambient?.isColor) {
        lightPreset.ambient.setHex(baseAmbientHex).lerp(new THREE.Color(0xeef6ff), total * 0.85);
      }
      if (lightPreset.rim) {
        lightPreset.rim.strength = baseRimStrength + 1.8 * total;
      }
    }
  }

  boltGroup.userData.applyAnim = (animList, tRel = 0, fps = 30) => {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      boltGroup.visible = false;
      boltLight.intensity = 0;
      currentBoltPulse = 0;
      syncFlashOutput();
      return;
    }

    const fRate = fps || 30;
    let activeStrike = null;
    let activeFrameOffset = -1;
    for (const a of raw) {
      if (a.do === 'strike') {
        const dt = tRel - (a.t ?? 0);
        if (dt >= -1e-4) {
          const fo = Math.floor(dt * fRate + 1e-4);
          if (fo >= 0 && fo < 6) {
            activeStrike = a;
            activeFrameOffset = fo;
          }
        }
      }
    }

    if (!activeStrike) {
      boltGroup.visible = false;
      boltLight.intensity = 0;
      currentBoltPulse = 0;
      syncFlashOutput();
      return;
    }

    const at = resolvePos(activeStrike.at, anchors, [0, 0, 0]);
    const fAmp = BOLT_FLICKER[activeFrameOffset];
    boltGroup.visible = true;
    boltGroup.position.set(at[0], at[1], at[2]);
    boltGroup.rotation.y = activeFrameOffset % 2 === 0 ? 0.0 : 0.28;
    boltGroup.scale.set(0.75 + 0.4 * fAmp, 1, 0.75 + 0.4 * fAmp);
    boltLight.intensity = 22 * fAmp;
    currentBoltPulse = 0.42 * fAmp;
    syncFlashOutput();
  };

  flashGroup.userData.applyAnim = (animList, tRel = 0) => {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      currentFlashPulse = 0;
      syncFlashOutput();
      return;
    }

    let pulse = 0;
    for (const a of raw) {
      if (a.do === 'on') {
        const dt = tRel - (a.t ?? 0);
        const dur = Math.max(0.05, a.dur ?? 0.2);
        if (dt >= -1e-4 && dt < dur) {
          const u = clamp(dt / dur, 0, 1);
          pulse = Math.max(pulse, Math.pow(1 - u, 2.2));
        }
      }
    }
    currentFlashPulse = pulse;
    syncFlashOutput();
  };

  // ---- 3. rain (streaks on by default in all outdoor zones, `hidden` turns it off) ----
  const rainGroup = new THREE.Group();
  group.add(rainGroup);

  const rainZones = [ZONE_TOWER[0], ZONE_ROAD[0], ZONE_YARD[0], ZONE_STATION[0], ZONE_POOL[0]];
  const streaksPerZone = 160;
  const totalStreaks = rainZones.length * streaksPerZone;
  const rainGeo = trackGeo(new THREE.PlaneGeometry(0.032, 0.85));
  const rainMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xdaf2ff,
      transparent: true,
      opacity: 0.46,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    })
  );
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, totalStreaks);
  rainMesh.frustumCulled = false;
  rainGroup.add(rainMesh);

  const rainRand = rng('shenandoah:rain');
  const rainEntries = [];
  for (const zx of rainZones) {
    for (let i = 0; i < streaksPerZone; i++) {
      let rx = (rainRand() - 0.5) * 28;
      let rz = (rainRand() - 0.5) * 26;
      // Keep rain strictly outside the ranger station interior cabin box
      if (zx === ZONE_STATION[0] && Math.abs(rx) < 3.9 && rz > -3.5 && rz < 5.0) {
        rz = rz < 0.75 ? -4.2 - rainRand() * 8.0 : 5.6 + rainRand() * 7.5;
      }
      rainEntries.push({
        x: zx + rx,
        z: rz,
        y0: rainRand() * 14,
        speed: 14.5 + rainRand() * 5.0,
        scale: 0.75 + rainRand() * 0.55,
      });
    }
  }

  const rainDummy = new THREE.Object3D();
  function updateRain(tSec) {
    if (!rainGroup.visible) return;
    for (let i = 0; i < totalStreaks; i++) {
      const r = rainEntries[i];
      const py = 14.0 - ((r.y0 + tSec * r.speed) % 14.0);
      rainDummy.position.set(r.x + (14.0 - py) * 0.06, py, r.z);
      rainDummy.rotation.set(0, 0, -0.08);
      rainDummy.scale.setScalar(r.scale);
      rainDummy.updateMatrix();
      rainMesh.setMatrixAt(i, rainDummy.matrix);
    }
    rainMesh.instanceMatrix.needsUpdate = true;
  }

  rainGroup.userData.applyAnim = (animList) => {
    const raw = sortAnims(animList);
    rainGroup.visible = !raw.some((a) => a.do === 'hidden');
  };

  // ---- 4. cloud (dark glossy storm cloud hovering or following, raining under itself) ----
  const cloudGroup = new THREE.Group();
  cloudGroup.visible = false;
  group.add(cloudGroup);

  const darkCloudMat = gloss({ base: '#243c58', roughness: 0.25, clearcoat: 0.85 });
  const cloudCluster = buildGlossyCloudCluster(1.25, darkCloudMat, trackGeo);
  cloudGroup.add(cloudCluster);

  const cloudRainCount = 42;
  const cloudRainMesh = new THREE.InstancedMesh(rainGeo, rainMat, cloudRainCount);
  cloudRainMesh.frustumCulled = false;
  cloudGroup.add(cloudRainMesh);

  const cRainRand = rng('shenandoah:cloudRain');
  const cRainEntries = [];
  for (let i = 0; i < cloudRainCount; i++) {
    cRainEntries.push({
      ox: (cRainRand() - 0.5) * 3.4,
      oz: (cRainRand() - 0.5) * 2.2,
      y0: cRainRand() * 4.5,
      speed: 11.0 + cRainRand() * 4.0,
    });
  }

  function resolveCloudPos(val, fallback) {
    if (typeof val === 'string' && anchors?.[val]) {
      const a = anchors[val];
      return [a[0], a[1] + 4.4, a[2]];
    }
    if (Array.isArray(val) && val.length >= 3) return val;
    return fallback;
  }

  const cDummy = new THREE.Object3D();
  cloudGroup.userData.applyAnim = (animList, tRel = 0) => {
    const raw = sortAnims(animList);
    if (raw.length === 0 || raw.some((a) => a.do === 'hidden')) {
      cloudGroup.visible = false;
      return;
    }

    let pos = null;
    for (let i = 0; i < raw.length; i++) {
      const a = raw[i];
      const t0 = a.t ?? 0;
      if (a.do === 'hover') {
        if (tRel >= t0 || i === 0) {
          pos = resolveCloudPos(a.at, pos || [0, 4.4, 0]);
        }
      } else if (a.do === 'follow') {
        const from = resolveCloudPos(a.from, pos || [0, 4.4, 0]);
        const to = resolveCloudPos(a.to, from);
        const dur = Math.max(0.05, a.dur ?? 1.5);
        if (tRel < t0) {
          if (i === 0) pos = [...from];
          break;
        }
        const u = ease.inOutSine(clamp((tRel - t0) / dur, 0, 1));
        pos = [lerp(from[0], to[0], u), lerp(from[1], to[1], u), lerp(from[2], to[2], u)];
      }
    }

    if (!pos) {
      cloudGroup.visible = false;
      return;
    }

    cloudGroup.visible = true;
    const bob = Math.sin(tRel * 2.1) * 0.11;
    cloudGroup.position.set(pos[0], pos[1] + bob, pos[2]);

    const dropH = Math.max(1.5, pos[1] + 0.4);
    for (let i = 0; i < cloudRainCount; i++) {
      const r = cRainEntries[i];
      const dy = -((r.y0 + tRel * r.speed) % dropH);
      cDummy.position.set(r.ox - dy * 0.06, dy, r.oz);
      cDummy.rotation.set(0, 0, -0.08);
      cDummy.scale.setScalar(0.85);
      cDummy.updateMatrix();
      cloudRainMesh.setMatrixAt(i, cDummy.matrix);
    }
    cloudRainMesh.instanceMatrix.needsUpdate = true;
  };

  return {
    boltGroup,
    flashGroup,
    rainGroup,
    cloudGroup,
    updateRain,
    resetFlash() {
      currentBoltPulse = 0;
      currentFlashPulse = 0;
      syncFlashOutput();
    },
  };
}

// ============================================================================
// Set Entry Point
// ============================================================================

export function buildShenandoah(opts = {}, ctx = {}) {
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => {
    disposables.push(g);
    return g;
  };
  const trackMat = (m) => {
    disposables.push(m);
    return m;
  };

  const anchors = {
    'tower.base': [ZONE_TOWER[0], 0, 1.5],
    'tower.run': [ZONE_TOWER[0], 0, 5.5],
    'road.truckside': [ZONE_ROAD[0] + 0.8, 0, 0.8],
    'road.shoulder': [ZONE_ROAD[0] - 2.2, 0, 2.0],
    'yard.lawn': [ZONE_YARD[0], 0, 1.2],
    'station.desk': [ZONE_STATION[0] - 0.4, 0, -0.7],
    'station.door': [ZONE_STATION[0] - 2.4, 0, -1.5],
    'station.porch': [ZONE_STATION[0], 0.35, 6.0],
    'pool.bank': [ZONE_POOL[0], 0.16, -0.8],
    'hall.cases': [ZONE_HALL[0], 0, -0.4],
  };

  const mats = {
    warmWood: gloss({ base: '#9e6638', roughness: 0.36, clearcoat: 0.55 }),
    darkWood: gloss({ base: '#5e391e', roughness: 0.42, clearcoat: 0.45 }),
    bark: gloss({ base: '#4f3320', roughness: 0.55, clearcoat: 0.25 }),
    pineDark: gloss({ base: '#1c563c', roughness: 0.38, clearcoat: 0.45 }),
    pineMid: gloss({ base: '#276d49', roughness: 0.36, clearcoat: 0.48 }),
    oakGreen: gloss({ base: '#2f7543', roughness: 0.35, clearcoat: 0.52 }),
    oakBright: gloss({ base: '#3e864c', roughness: 0.34, clearcoat: 0.55 }),
    moss: gloss({ base: '#396839', roughness: 0.32, clearcoat: 0.65 }),
    granite: gloss({ base: '#6f7882', roughness: 0.42, clearcoat: 0.45 }),
    gravel: gloss({ base: '#6b7076', roughness: 0.48, clearcoat: 0.35 }),
    chrome: gloss({ base: '#d8e0e8', metal: 0.92, roughness: 0.18 }),
    gold: gloss({ base: '#e8bc4a', metal: 0.92, roughness: 0.20 }),
    darkMetal: gloss({ base: '#252932', metal: 0.65, roughness: 0.35 }),
    shingleRed: gloss({ base: '#a83428', roughness: 0.32, clearcoat: 0.65 }),
    shingleSlate: gloss({ base: '#2c3d4f', roughness: 0.35, clearcoat: 0.60 }),
    brick: gloss({ base: '#9c3e2c', roughness: 0.45, clearcoat: 0.35 }),
    whitePaint: gloss({ base: '#f5f2e8', roughness: 0.30, clearcoat: 0.70 }),
    warmWindowGlow: trackMat(new THREE.MeshBasicMaterial({ color: 0xffe494, toneMapped: false })),
  };

  const { towerfireGroup } = buildTowerZone(group, mats, trackGeo, trackMat, disposables);
  const { truckGroup } = buildRoadZone(group, anchors, mats, trackGeo, trackMat, disposables);
  const { transformerGroup, updateYard } = buildYardZone(group, mats, trackGeo, trackMat, disposables);
  const { updateStation } = buildStationZone(group, mats, trackGeo, trackMat, disposables);
  const { bearGroup, updatePool } = buildPoolZone(group, anchors, mats, trackGeo, trackMat, disposables);
  buildHallZone(group, mats, trackGeo, trackMat, disposables);

  const { boltGroup, flashGroup, rainGroup, cloudGroup, updateRain, resetFlash } = buildGlobalProps(
    group,
    anchors,
    ctx.lightPreset,
    trackGeo,
    trackMat
  );

  const props = {
    towerfire: towerfireGroup,
    truck: truckGroup,
    transformer: transformerGroup,
    bear: bearGroup,
    bolt: boltGroup,
    flash: flashGroup,
    rain: rainGroup,
    cloud: cloudGroup,
  };

  let lastGlobalFrame = 0;

  function applyProps(propSpecs, tRel = 0, fps = 30) {
    const fRate = fps || 30;
    const shotOffsetSec = lastGlobalFrame / fRate - tRel;
    truckGroup.userData.setShotOffset?.(shotOffsetSec);

    resetFlash();
    const animated = new Set();
    for (const ps of propSpecs || []) {
      const target = props[ps.id];
      if (target?.userData?.applyAnim) {
        target.userData.applyAnim(ps.anim, tRel, fRate);
        animated.add(ps.id);
      }
    }

    for (const [id, target] of Object.entries(props)) {
      if (!animated.has(id)) {
        target.userData?.applyAnim?.([], tRel, fRate);
      }
    }
  }

  function update(tSec, frame) {
    const f = typeof frame === 'number' ? frame : Math.round(tSec * 30);
    const t = f / 30;
    lastGlobalFrame = f;
    updateYard(t);
    updateStation(t);
    updatePool(t);
    updateRain(t);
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
