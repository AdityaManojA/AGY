import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gloss } from '../materials/gloss.js';
import { clamp, ease, lerp, rng } from '../core/time.js';
import { makeSignTexture } from './sign.js';

// Glossy toy-diorama Peruvian rainforest set for "The Girl Who Fell".
// 8 zones spaced 80 m apart along +X; actors face +Z; every zone fits inside r <= 30 m.
// Ride seats:
//   - seatrow: "seat1", "seat2", "seat3" (aliases "1".."3", "pilot")
//   - wreckseat: "seat1", "seat2", "seat3" (or use anchor "floor.seat")
//   - canoe: "c1", "c2", "c3" (aliases "1".."3", "pilot")

const ZONE_SKY = [0, 0, 0];
const ZONE_STATION = [80, 0, 0];
const ZONE_CABIN = [160, 0, 0];
const ZONE_STORMAIR = [240, 0, 0];
const ZONE_FLOOR = [320, 0, 0];
const ZONE_STREAM = [400, 0, 0];
const ZONE_RIVER = [480, 0, 0];
const ZONE_HUT = [560, 0, 0];

const UP = new THREE.Vector3(0, 1, 0);

function sortAnims(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((a) => a && a.do)
    .map((a, i) => ({ a, i, t: a.t ?? 0 }))
    .sort((x, y) => (x.t !== y.t ? x.t - y.t : x.i - y.i))
    .map((x) => x.a);
}

const isHidden = (raw) => raw.some((a) => a.do === 'hidden');

function lastAnim(raw, name, tRel) {
  let out = null;
  for (const a of raw) {
    if (a.do === name && (a.t ?? 0) <= tRel + 1e-6) out = a;
  }
  return out;
}

function firstAnim(raw, name) {
  return raw.find((a) => a.do === name) || null;
}

function resolvePos(val, anchors, fallback) {
  if (typeof val === 'string' && anchors?.[val]) return anchors[val];
  if (Array.isArray(val) && val.length >= 3) return val;
  return fallback;
}

function addSolid(parent, mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function canvasTex(w, h, draw, track, repeat = null) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeat) tex.repeat.set(repeat[0], repeat[1]);
  tex.needsUpdate = true;
  if (typeof track === 'function') track(tex); else track.push(tex); // zones pass the disposables array
  return tex;
}

// ============================================================================
// Procedural Textures
// ============================================================================

function makeJungleGroundTex(seed, baseHex, patchHex, speckHex, track) {
  return canvasTex(512, 512, (g) => {
    const rr = rng(seed);
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 140; i++) {
      g.fillStyle = patchHex;
      g.globalAlpha = 0.16 + rr() * 0.22;
      g.beginPath();
      g.ellipse(rr() * 512, rr() * 512, 16 + rr() * 44, 10 + rr() * 32, rr() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 240; i++) {
      g.fillStyle = speckHex;
      g.globalAlpha = 0.25 + rr() * 0.35;
      g.beginPath();
      g.ellipse(rr() * 512, rr() * 512, 4 + rr() * 9, 2 + rr() * 5, rr() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }, track, [6, 6]);
}

function makeBarkTex(seed, track) {
  return canvasTex(256, 256, (g) => {
    const rr = rng(seed);
    g.fillStyle = '#5c3c24';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 36; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(32,18,10,0.32)' : 'rgba(130,92,56,0.22)';
      g.fillRect(rr() * 256, 0, 4 + rr() * 10, 256);
    }
  }, track, [2, 3]);
}

function makeThatchTex(seed, track) {
  return canvasTex(256, 256, (g) => {
    const rr = rng(seed);
    g.fillStyle = '#b48d44';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      g.fillStyle = 'rgba(72,48,16,0.35)';
      g.fillRect(0, y, 256, 3);
      for (let x = 0; x < 256; x += 10) {
        g.strokeStyle = rr() > 0.5 ? '#cfa85a' : '#8a662a';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (rr() - 0.5) * 6, y + 16);
        g.stroke();
      }
    }
  }, track, [4, 3]);
}

function makePlankTex(seed, baseHex, seamHex, rx, ry, track) {
  return canvasTex(256, 256, (g) => {
    const rr = rng(seed);
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 256, 256);
    const rows = 8;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      const shade = (rr() - 0.5) * 0.14;
      g.fillStyle = shade > 0 ? `rgba(255,244,220,${shade.toFixed(2)})` : `rgba(25,14,6,${(-shade).toFixed(2)})`;
      g.fillRect(0, r * rh + 2, 256, rh - 3);
      g.fillStyle = seamHex;
      g.fillRect(0, r * rh, 256, 3);
    }
  }, track, [rx, ry]);
}

function makeAirlinerLiveryTex(track) {
  return canvasTex(512, 128, (g) => {
    g.fillStyle = '#f7f5ee';
    g.fillRect(0, 0, 512, 128);
    // Single bold cobalt-blue cheat line (no airline name or logo)
    g.fillStyle = '#1b589c';
    g.fillRect(0, 52, 512, 24);
    g.fillStyle = '#e59c2e';
    g.fillRect(0, 48, 512, 4);
    // Row of 14 dark oval cabin windows
    for (let i = 0; i < 14; i++) {
      const wx = 44 + i * 31;
      g.fillStyle = '#16212e';
      g.beginPath();
      g.ellipse(wx, 64, 6.5, 9.0, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#6da6d4';
      g.beginPath();
      g.ellipse(wx - 1.5, 62, 2.5, 4.0, 0, 0, Math.PI * 2);
      g.fill();
    }
  }, track);
}

// ============================================================================
// Shared Sky Dome, Mist, Rainforest Trees, Ferns, Vines, Light Shafts
// Strictly inside r <= 29.8 m per zone
// ============================================================================

function buildZoneSkyDome(parent, topHex, midHex, botHex, trackGeo, trackMat) {
  const mat = trackMat(new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(topHex) },
      uMid: { value: new THREE.Color(midHex) },
      uBot: { value: new THREE.Color(botHex) },
      uFlash: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vLocal;
      void main() {
        vLocal = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uBot;
      uniform float uFlash;
      varying vec3 vLocal;
      void main() {
        float y = normalize(vLocal).y;
        vec3 col = y >= 0.0
          ? mix(uMid, uTop, smoothstep(0.0, 0.55, y))
          : mix(uMid, uBot, smoothstep(0.0, 0.45, -y));
        col = mix(col, vec3(0.84, 0.91, 1.0), clamp(uFlash, 0.0, 0.85));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  }));
  const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(29.6, 32, 18)), mat);
  parent.add(dome);
  return mat;
}

function buildCloudCluster(scale, mat, trackGeo) {
  const g = new THREE.Group();
  const puffs = [
    [0, 0.2, 0, 1.55, 0.88, 1.1],
    [-1.35, -0.05, 0.1, 1.15, 0.72, 0.9],
    [1.35, -0.06, -0.1, 1.2, 0.75, 0.92],
    [-0.55, 0.6, 0.1, 1.0, 0.74, 0.85],
    [0.65, 0.55, -0.08, 1.0, 0.72, 0.88],
  ];
  for (const [x, y, z, sx, sy, sz] of puffs) {
    const m = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1, 10, 8)), mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

function buildButtressTree(height, radius, leafMats, barkMat, trackGeo, seed) {
  const rr = rng(seed);
  const g = new THREE.Group();

  // Main trunk
  const trunkH = height * 0.68;
  const trunk = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius * 0.55, radius * 0.95, trunkH, 9)), barkMat));
  trunk.position.y = trunkH * 0.5;

  // 4-5 dramatic flared buttress roots
  const rootCount = 4 + (rr() > 0.5 ? 1 : 0);
  const rootGeo = trackGeo(new THREE.ConeGeometry(radius * 0.68, height * 0.34, 4));
  for (let i = 0; i < rootCount; i++) {
    const a = (i / rootCount) * Math.PI * 2 + rr() * 0.35;
    const rt = addSolid(g, new THREE.Mesh(rootGeo, barkMat));
    rt.position.set(Math.cos(a) * radius * 0.95, height * 0.13, Math.sin(a) * radius * 0.95);
    rt.rotation.y = -a;
    rt.rotation.z = -Math.cos(a) * 0.25;
    rt.rotation.x = Math.sin(a) * 0.25;
    rt.scale.set(0.65, 1.0, 1.45);
  }

  // Round glossy tropical leaf clusters
  const crownGeo = trackGeo(new THREE.SphereGeometry(1, 10, 8));
  const puffs = [
    [0, height * 0.78, 0, radius * 4.4, radius * 2.5],
    [-radius * 2.1, height * 0.72, radius * 1.1, radius * 3.1, radius * 2.0],
    [radius * 2.2, height * 0.70, -radius * 0.9, radius * 3.2, radius * 2.1],
    [radius * 0.6, height * 0.88, radius * 1.5, radius * 2.8, radius * 1.9],
    [-radius * 0.8, height * 0.86, -radius * 1.6, radius * 2.7, radius * 1.8],
  ];
  puffs.forEach(([px, py, pz, rx, ry], idx) => {
    const c = addSolid(g, new THREE.Mesh(crownGeo, leafMats[idx % leafMats.length]));
    c.position.set(px, py, pz);
    c.scale.set(rx, ry, rx * 0.92);
  });
  return g;
}

function buildFernCluster(scale, fernMat, trackGeo, seed) {
  const rr = rng(seed);
  const g = new THREE.Group();
  const frondGeo = trackGeo(new THREE.ConeGeometry(0.18, 1.05, 4));
  frondGeo.translate(0, 0.52, 0);
  const count = 6;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rr() - 0.5) * 0.25;
    const pivot = new THREE.Group();
    pivot.rotation.y = a;
    const frond = addSolid(pivot, new THREE.Mesh(frondGeo, fernMat), true, false);
    frond.rotation.x = 0.78 + rr() * 0.28;
    frond.scale.set(1.0, 0.85 + rr() * 0.35, 0.24);
    g.add(pivot);
  }
  g.scale.setScalar(scale);
  return g;
}

function buildRainforestWalls(parent, zoneKey, opts, mats, trackGeo, trackMat, trackDisposables) {
  const rr = rng(`jungle:env:${zoneKey}`);
  const isClear = opts.isClear || (() => true);
  const groundY = opts.groundY ?? 0;

  if (!opts.skipGround) {
    const groundTex = makeJungleGroundTex(
      `jungle:ground:${zoneKey}`,
      opts.groundHex || '#386832',
      opts.patchHex || '#274d24',
      opts.speckHex || '#6e5832',
      trackDisposables
    );
    const groundMat = trackMat(new THREE.MeshPhysicalMaterial({
      map: groundTex,
      roughness: 0.34,
      clearcoat: 0.45,
    }));
    const ground = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(29.7, 48)), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = groundY;
    ground.receiveShadow = true;
    parent.add(ground);
  }

  // Outer misty jungle wall mounds (r = 22..28.2 m) so 28 mm WS never sees a void
  const wallMat1 = gloss({ base: opts.wallHex1 || '#1f5436', roughness: 0.48, clearcoat: 0.22 });
  const wallMat2 = gloss({ base: opts.wallHex2 || '#2c6b45', roughness: 0.52, clearcoat: 0.18 });
  const moundGeo = trackGeo(new THREE.SphereGeometry(1, 10, 8));
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + (rr() - 0.5) * 0.12;
    const dist = 23.0 + rr() * 4.2;
    const wx = Math.cos(a) * dist;
    const wz = Math.sin(a) * dist;
    if (opts.skipWallAt && opts.skipWallAt(wx, wz)) continue;
    const r = 4.2 + rr() * 2.8;
    const h = 8.5 + rr() * 5.0;
    const m = new THREE.Mesh(moundGeo, i % 2 === 0 ? wallMat1 : wallMat2);
    m.scale.set(r, h, r * 0.9);
    m.position.set(wx, groundY + h * 0.35 - 1.0, wz);
    parent.add(m);
  }

  // Midground buttress trees (r = 7..21 m)
  const leafMats = [mats.leafDark, mats.leafMid, mats.leafBright];
  let placed = 0;
  let tries = 0;
  const targetTrees = opts.treeCount ?? 36;
  while (placed < targetTrees && tries < targetTrees * 10) {
    tries++;
    const a = rr() * Math.PI * 2;
    const r = (opts.minTreeR ?? 7.0) + rr() * 14.0;
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    if (!isClear(tx, tz)) continue;
    const h = 6.5 + rr() * 5.0;
    const tr = 0.36 + rr() * 0.22;
    const tree = buildButtressTree(h, tr, leafMats, mats.bark, trackGeo, `jungle:tr:${zoneKey}:${placed}`);
    tree.position.set(tx, groundY, tz);
    tree.rotation.y = rr() * Math.PI * 2;
    parent.add(tree);
    placed++;
  }

  // Layered ferns (foreground edges + midground)
  const fernMats = [mats.fernBright, mats.fernMid];
  let ferns = 0;
  let fTries = 0;
  const targetFerns = opts.fernCount ?? 38;
  while (ferns < targetFerns && fTries < targetFerns * 10) {
    fTries++;
    const a = rr() * Math.PI * 2;
    const r = 3.2 + rr() * 16.0;
    const fx = Math.cos(a) * r;
    const fz = Math.sin(a) * r;
    if (!isClear(fx, fz)) continue;
    const sc = 0.75 + rr() * 0.85;
    const fern = buildFernCluster(sc, fernMats[ferns % 2], trackGeo, `jungle:fn:${zoneKey}:${ferns}`);
    fern.position.set(fx, groundY, fz);
    fern.rotation.y = rr() * Math.PI * 2;
    parent.add(fern);
    ferns++;
  }

  // Hanging vines draped around the clearing perimeter
  const vineMat = mats.vine;
  const vineGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.018, 1, 5));
  let vines = 0;
  let vTries = 0;
  const targetVines = opts.vineCount ?? 22;
  while (vines < targetVines && vTries < targetVines * 8) {
    vTries++;
    const a = rr() * Math.PI * 2;
    const r = 5.5 + rr() * 12.0;
    const vx = Math.cos(a) * r;
    const vz = Math.sin(a) * r;
    if (!isClear(vx, vz)) continue;
    const len = 2.8 + rr() * 3.4;
    const topY = groundY + 6.5 + rr() * 2.5;
    const v = new THREE.Mesh(vineGeo, vineMat);
    v.scale.set(1, len, 1);
    v.position.set(vx, topY - len * 0.5, vz);
    v.rotation.z = (rr() - 0.5) * 0.14;
    parent.add(v);
    vines++;
  }
}

function addLightShafts(parent, shafts, colorHex, trackGeo, trackMat) {
  const mat = trackMat(new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.11,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  }));
  for (const [sx, sy, sz, rz, rx, rTop, rBot, h] of shafts) {
    const ray = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rTop, rBot, h, 14, 1, true)), mat);
    ray.position.set(sx, sy, sz);
    ray.rotation.set(rx, 0, rz);
    parent.add(ray);
  }
}

// ============================================================================
// Shared Airline Seat Row Builder (`seatrow` and `wreckseat`)
// ============================================================================

function buildSeatRowProp(seedPrefix, trackGeo, trackMat) {
  const g = new THREE.Group();
  const blueMat = gloss({ base: '#255c9c', roughness: 0.34, clearcoat: 0.65 });
  const trimBlue = gloss({ base: '#193f6e', roughness: 0.4, clearcoat: 0.5 });
  const metalMat = gloss({ base: '#d6dde6', metal: 0.85, roughness: 0.25 });
  const beltMat = gloss({ base: '#1c2026', roughness: 0.55 });
  const coverMat = gloss({ base: '#f7f4ec', roughness: 0.45, clearcoat: 0.2 });

  // Under-frame crossbar & 4 stub legs
  addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.76, 0.08, 0.36, 1, 0.02)), metalMat)).position.set(0, 0.28, -0.02);
  for (const lx of [-0.68, 0.68]) {
    for (const lz of [-0.14, 0.14]) {
      const leg = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.28, 8)), metalMat));
      leg.position.set(lx, 0.14, lz);
    }
  }

  // 3 seats (seat1, seat2, seat3) facing +Z
  const seatXs = [-0.56, 0.0, 0.56];
  seatXs.forEach((sx, idx) => {
    const seatPan = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.50, 0.12, 0.50, 2, 0.04)), blueMat));
    seatPan.position.set(sx, 0.36, 0.02);

    const seatBack = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.48, 0.62, 0.11, 2, 0.04)), blueMat));
    seatBack.position.set(sx, 0.68, -0.22);
    seatBack.rotation.x = -0.10;

    // White antimacassar headrest cover
    const cover = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.42, 0.22, 0.125, 2, 0.02)), coverMat));
    cover.position.set(sx, 0.88, -0.23);
    cover.rotation.x = -0.10;

    // Lap belt strap + chrome buckle across seat pan
    const strap = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.46, 0.035, 0.08, 1, 0.01)), beltMat));
    strap.position.set(sx, 0.43, 0.06);
    const buckle = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.09, 0.045, 0.09, 1, 0.01)), metalMat));
    buckle.position.set(sx, 0.435, 0.07);

    // Seat anchors: seated `pilot`/`sit` pose has hip at +0.33 m, cushion top is 0.42 -> y = 0.09
    const num = idx + 1;
    for (const alias of [`seat${num}`, `seat.seat${num}`, `seat.${num}`, ...(num === 1 ? ['seat.pilot'] : [])]) {
      const sObj = new THREE.Object3D();
      sObj.name = alias;
      sObj.position.set(sx, 0.09, 0.06);
      g.add(sObj);
    }
  });

  // 4 armrests dividing the 3 seats
  for (const ax of [-0.83, -0.28, 0.28, 0.83]) {
    const arm = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.06, 0.07, 0.42, 1, 0.02)), trimBlue));
    arm.position.set(ax, 0.56, -0.02);
  }

  return g;
}

// ============================================================================
// Zone 1: Sky (`[0, 0, 0]`) — Falling seat row, streaming clouds, canopy below
// ============================================================================

function buildSkyZone(group, anchors, trackGeo, trackMat, updaters) {
  const z = new THREE.Group();
  z.position.set(...ZONE_SKY);
  group.add(z);

  const skyMat = buildZoneSkyDome(z, '#102038', '#274468', '#15342a', trackGeo, trackMat);

  // Green rainforest canopy far below (inside r <= 27.5 m)
  const canopyGroup = new THREE.Group();
  canopyGroup.position.set(0, -22, 0);
  z.add(canopyGroup);

  const canopyBaseMat = gloss({ base: '#1a5630', roughness: 0.55, clearcoat: 0.25 });
  const canopyDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(27.5, 40)), canopyBaseMat);
  canopyDisc.rotation.x = -Math.PI / 2;
  canopyGroup.add(canopyDisc);

  // Winding river ribbon visible in the canopy below
  const riverRibbon = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.2, 46)),
    gloss({ base: '#5a5a34', roughness: 0.25, clearcoat: 0.8 })
  );
  riverRibbon.rotation.x = -Math.PI / 2;
  riverRibbon.rotation.z = 0.35;
  riverRibbon.position.set(2.0, 0.12, -2.0);
  canopyGroup.add(riverRibbon);

  // 64 instanced chunky canopy treetop mounds below
  const cRand = rng('jungle:skyCanopy');
  const treeTopGeo = trackGeo(new THREE.SphereGeometry(1, 10, 8));
  const treeTopMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 }));
  const canopyMesh = new THREE.InstancedMesh(treeTopGeo, treeTopMat, 64);
  const cDummy = new THREE.Object3D();
  const cCol = new THREE.Color();
  const cPalette = [0x1b6334, 0x267c40, 0x33944b, 0x154d29];
  for (let i = 0; i < 64; i++) {
    const a = cRand() * Math.PI * 2;
    const r = Math.sqrt(cRand()) * 24.5;
    const sx = 2.0 + cRand() * 2.4;
    const sy = 1.2 + cRand() * 1.4;
    cDummy.position.set(Math.cos(a) * r, sy * 0.4, Math.sin(a) * r);
    cDummy.scale.set(sx, sy, sx * 0.9);
    cDummy.updateMatrix();
    canopyMesh.setMatrixAt(i, cDummy.matrix);
    cCol.setHex(cPalette[i % cPalette.length]);
    canopyMesh.setColorAt(i, cCol);
  }
  canopyMesh.instanceMatrix.needsUpdate = true;
  if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
  canopyGroup.add(canopyMesh);

  // Streaming storm clouds (keep central camera corridor |x|<3.5 && z>0 && z<10 clear!)
  const cloudMat = gloss({ base: '#2c476b', roughness: 0.35, clearcoat: 0.4, emissive: '#1e3a60', emissiveIntensity: 0.15 });
  const cloudEntries = [];
  const clRand = rng('jungle:skyClouds');
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + (clRand() - 0.5) * 0.2;
    const dist = 6.2 + clRand() * 16.5;
    let cx = Math.cos(a) * dist;
    let cz = Math.sin(a) * dist;
    if (Math.abs(cx) < 3.6 && cz > -0.5) {
      cx = cx >= 0 ? 4.2 + clRand() * 3.0 : -4.2 - clRand() * 3.0;
    }
    const cl = buildCloudCluster(0.85 + clRand() * 1.15, cloudMat, trackGeo);
    const y0 = clRand() * 32;
    const speed = 7.5 + clRand() * 5.0;
    cl.position.set(cx, -16 + y0, cz);
    cl.rotation.y = clRand() * Math.PI * 2;
    z.add(cl);
    cloudEntries.push({ cl, cx, cz, y0, speed });
  }

  // Upward-streaking rain in storm sky
  const rainCount = 160;
  const rainGeo = trackGeo(new THREE.PlaneGeometry(0.025, 1.15));
  const rainMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xd4ecff,
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  }));
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
  rainMesh.frustumCulled = false;
  z.add(rainMesh);
  const rRand = rng('jungle:skyRain');
  const rainEntries = Array.from({ length: rainCount }, () => {
    let rx = (rRand() - 0.5) * 18;
    let rz = (rRand() - 0.5) * 16;
    if (Math.hypot(rx, rz - 2.0) < 2.2) rz = -3.0 - rRand() * 5.0;
    return { x: rx, z: rz, y0: rRand() * 18, speed: 18 + rRand() * 7, s: 0.7 + rRand() * 0.6 };
  });
  const rDummy = new THREE.Object3D();

  // Dedicated actor fill light so Juliane on seat1 always reads crisply
  const actorFill = new THREE.PointLight(0xfff0dc, 18, 22, 0.9);
  actorFill.position.set(0.4, 2.5, 4.4);
  const lightningLight = new THREE.PointLight(0xd2e8ff, 0, 42, 0.8);
  lightningLight.position.set(-8, 8, -10);
  z.add(actorFill, lightningLight);

  // Prop `seatrow` (stays near zone origin [0, 0.8, 0])
  const seatrow = buildSeatRowProp('sky:seatrow', trackGeo, trackMat);
  seatrow.position.set(0, 0.80, 0);
  z.add(seatrow);

  function updateSkyEnv(tAnim, fallProgress) {
    // Pure function of time: clouds stream upward, rain streaks upward, canopy grows closer
    for (const c of cloudEntries) {
      const py = -16 + ((c.y0 + tAnim * c.speed) % 32);
      c.cl.position.set(c.cx, py, c.cz);
    }
    for (let i = 0; i < rainCount; i++) {
      const r = rainEntries[i];
      const py = -9 + ((r.y0 + tAnim * r.speed) % 18);
      rDummy.position.set(r.x, py, r.z);
      rDummy.rotation.set(0, 0, 0.06);
      rDummy.scale.setScalar(r.s);
      rDummy.updateMatrix();
      rainMesh.setMatrixAt(i, rDummy.matrix);
    }
    rainMesh.instanceMatrix.needsUpdate = true;

    canopyGroup.position.y = lerp(-22.5, -10.5, fallProgress);

    // Periodic lightning glow in clouds (pure function of tAnim)
    const cyc = (tAnim + 0.35) % 1.15;
    const pulse = cyc < 0.22 ? Math.pow(1 - cyc / 0.22, 2.0) * (0.65 + 0.35 * Math.sin(cyc * 70)) : 0;
    skyMat.uniforms.uFlash.value = pulse * 0.55;
    cloudMat.emissiveIntensity = 0.15 + pulse * 1.1;
    lightningLight.intensity = 32 * pulse;
  }

  updaters.push((tSec) => {
    updateSkyEnv(tSec, 0.15 + 0.15 * Math.sin(tSec * 0.5));
  });

  seatrow.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      seatrow.visible = false;
      return;
    }
    seatrow.visible = true;

    const fl = lastAnim(raw, 'fall', tRel) || firstAnim(raw, 'fall');
    if (fl) {
      const dur = Math.max(0.1, fl.dur ?? 2.0);
      const dt = Math.max(0, tRel - (fl.t ?? 0));
      const u = clamp(dt / dur, 0, 1);

      // Slow wobble + roll capped <= 18 deg (0.314 rad < 20 deg) so face stays readable
      const roll = 0.22 * Math.sin(tRel * 1.9) + 0.09 * Math.sin(tRel * 3.7);
      const pitch = 0.10 * Math.sin(tRel * 1.5 + 0.8);
      const yaw = 0.14 * Math.sin(tRel * 1.2 + 0.4);
      const bobY = 0.10 * Math.sin(tRel * 2.4);
      const driftX = 0.08 * Math.cos(tRel * 1.6);

      seatrow.position.set(driftX, 0.80 + bobY, 0);
      seatrow.rotation.set(pitch, yaw, roll);
      updateSkyEnv(tRel, ease.inOutSine(u));
    } else {
      seatrow.position.set(0, 0.80 + 0.04 * Math.sin(tRel * 1.8), 0);
      seatrow.rotation.set(0.04 * Math.sin(tRel * 1.5), 0.05 * Math.cos(tRel * 1.2), 0.08 * Math.sin(tRel * 1.6));
    }
  };

  anchors['sky.row'] = [ZONE_SKY[0], 0.80, 0];
  return seatrow;
}

// ============================================================================
// Zone 2: Panguana Station (`[80, 0, 0]`)
// ============================================================================

function buildStationZone(group, anchors, mats, trackGeo, trackMat, updaters, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_STATION);
  group.add(z);

  buildZoneSkyDome(z, '#4896e3', '#8fd0f5', '#cce8dc', trackGeo, trackMat);

  buildRainforestWalls(z, 'station', {
    treeCount: 38,
    fernCount: 40,
    vineCount: 24,
    isClear: (x, zp) => {
      if (Math.abs(x) < 6.4 && zp > -6.5 && zp < 14.5) return false;
      if (x > 4.2 && x < 10.2 && Math.abs(zp) < 16) return false;
      return true;
    },
  }, mats, trackGeo, trackMat, disposables);

  const plankMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makePlankTex('jungle:stPlank', '#946138', 'rgba(32,16,6,0.45)', 4, 4, disposables),
    roughness: 0.42,
    clearcoat: 0.4,
  }));
  const thatchMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeThatchTex('jungle:stThatch', disposables),
    roughness: 0.72,
    clearcoat: 0.12,
  }));

  // Wooden stilt hut + porch at [-1.8, 0, -4.2] (porch deck at y = 0.65)
  const hut = new THREE.Group();
  hut.position.set(-1.8, 0, -4.2);
  z.add(hut);

  const deckY = 0.65;
  for (const [sx, sz] of [[-2.1, -1.6], [2.1, -1.6], [-2.1, 2.2], [2.1, 2.2], [0, -1.6], [0, 2.2]]) {
    const stilt = addSolid(hut, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.10, 0.12, deckY + 0.1, 8)), mats.darkWood));
    stilt.position.set(sx, deckY * 0.5, sz);
  }
  const deck = addSolid(hut, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.8, 0.16, 4.3, 2, 0.03)), plankMat), false, true);
  deck.position.set(0, deckY - 0.08, 0.35);

  // Porch steps leading down at front (+Z)
  for (let s = 0; s < 3; s++) {
    const step = addSolid(hut, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.4, 0.14, 0.36, 1, 0.02)), plankMat));
    step.position.set(0, 0.12 + s * 0.18, 2.85 - s * 0.32);
  }

  // Cabin walls & open window
  addSolid(hut, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.2, 2.15, 2.4, 2, 0.04)), plankMat)).position.set(0, deckY + 1.07, -0.55);
  addSolid(hut, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.95, 1.85, 0.10, 1, 0.02)), mats.darkWood)).position.set(-0.9, deckY + 0.92, 0.66);
  const winGlow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.15, 0.85)), mats.warmWindowGlow);
  winGlow.position.set(0.85, deckY + 1.25, 0.67);
  hut.add(winGlow);

  // Porch posts & safety railings (leaving center steps clear)
  for (const px of [-2.15, 2.15]) {
    addSolid(hut, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 2.25, 8)), mats.darkWood)).position.set(px, deckY + 1.12, 2.25);
  }
  for (const rx of [-1.45, 1.45]) {
    addSolid(hut, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.35, 0.08, 0.08, 1, 0.01)), mats.darkWood)).position.set(rx, deckY + 0.78, 2.25);
  }

  // Palm-thatch pitched roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-2.95, 0);
  roofShape.lineTo(2.95, 0);
  roofShape.lineTo(0, 1.65);
  roofShape.closePath();
  const roofGeo = trackGeo(new THREE.ExtrudeGeometry(roofShape, { depth: 5.1, bevelEnabled: false }));
  roofGeo.translate(0, 0, -2.55);
  const roof = addSolid(hut, new THREE.Mesh(roofGeo, thatchMat));
  roof.position.set(0, deckY + 2.12, 0.35);

  // Hand-painted sign "PANGUANA"
  const signTex = makeSignTexture({
    width: 512,
    height: 128,
    bg: '#f2e4c2',
    border: '#3b2416',
    borderWidth: 10,
    lines: [{ text: 'PANGUANA', px: 64, y: 66, color: '#24180e' }],
  });
  disposables.push(signTex);
  const signBoard = addSolid(hut, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.1, 0.56, 0.08, 1, 0.01)), mats.darkWood));
  signBoard.position.set(0, deckY + 2.02, 2.46);
  const signFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.94, 0.46)),
    trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.48 }))
  );
  signFace.position.set(0, deckY + 2.02, 2.51);
  signFace.userData.readable = 'PANGUANA';
  hut.add(signFace);

  // Lab table with specimen jars & butterfly net at [2.7, 0, -2.1]
  const table = new THREE.Group();
  table.position.set(2.7, 0, -2.1);
  z.add(table);
  addSolid(table, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.65, 0.09, 0.85, 2, 0.02)), plankMat)).position.y = 0.78;
  for (const [lx, lz] of [[-0.70, -0.32], [0.70, -0.32], [-0.70, 0.32], [0.70, 0.32]]) {
    addSolid(table, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.08, 0.76, 0.08, 1, 0.01)), mats.darkWood)).position.set(lx, 0.38, lz);
  }
  const glassMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0xc8f0ff, roughness: 0.08, transparent: true, opacity: 0.65, clearcoat: 1.0 }));
  for (const [jx, jz, col] of [[-0.45, 0.08, '#46a85c'], [-0.15, -0.10, '#e0a038'], [0.22, 0.12, '#3d9094']]) {
    addSolid(table, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 12)), glassMat)).position.set(jx, 0.94, jz);
    addSolid(table, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 6)), gloss({ base: col }))).position.set(jx, 0.91, jz);
    addSolid(table, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 10)), mats.darkWood)).position.set(jx, 1.07, jz);
  }
  // Open field notebook & butterfly net leaning on table
  addSolid(table, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.36, 0.03, 0.26, 1, 0.01)), gloss({ base: '#f7f1de' }))).position.set(0.50, 0.84, 0.08);
  const netGroup = new THREE.Group();
  netGroup.position.set(0.92, 0, 0.25);
  netGroup.rotation.z = 0.16;
  addSolid(netGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.026, 1.45, 8)), mats.bamboo)).position.y = 0.72;
  const hoop = addSolid(netGroup, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.018, 6, 18)), mats.chrome));
  hoop.position.y = 1.52;
  const netMesh = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.21, 0.46, 12)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xf4f8fa, transparent: true, opacity: 0.72, side: THREE.DoubleSide }))
  );
  netMesh.rotation.z = -0.35;
  netMesh.position.set(0.16, 1.46, 0);
  netGroup.add(netMesh);
  table.add(netGroup);

  // Clear stream beside station at x = +5.4..+9.0
  const streamGeo = trackGeo(new THREE.PlaneGeometry(3.6, 36));
  streamGeo.rotateX(-Math.PI / 2);
  const clearStreamMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x268ca8,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  }));
  const streamBed = new THREE.Mesh(streamGeo, mats.sand);
  streamBed.position.set(6.8, -0.14, 0);
  const streamWater = new THREE.Mesh(streamGeo, clearStreamMat);
  streamWater.position.set(6.8, -0.02, 0);
  streamWater.receiveShadow = true;
  z.add(streamBed, streamWater);

  // Rocks & boulders along stream bank
  for (const [rx, rz, rs] of [[5.1, -2.5, 0.55], [5.3, 1.8, 0.48], [8.3, -1.0, 0.72], [4.9, 4.2, 0.52]]) {
    const rk = addSolid(z, new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.5, 1)), mats.rock));
    rk.position.set(rx, rs * 0.28, rz);
    rk.scale.set(rs * 1.3, rs * 0.7, rs);
  }

  // Scarlet & cobalt macaw parrots flying in figure-8 arcs overhead + butterflies
  const parrotBodyGeo = trackGeo(new THREE.SphereGeometry(0.16, 8, 6));
  const parrotWingGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.03, 0.16));
  const pRed = gloss({ base: '#e03428' });
  const pBlue = gloss({ base: '#2478d4' });
  const pGold = gloss({ base: '#f0c430' });
  const parrots = [];
  for (let i = 0; i < 6; i++) {
    const pg = new THREE.Group();
    const body = new THREE.Mesh(parrotBodyGeo, i % 2 === 0 ? pRed : pBlue);
    body.scale.set(0.75, 0.75, 1.5);
    const wingL = new THREE.Mesh(parrotWingGeo, i % 2 === 0 ? pBlue : pGold);
    wingL.position.x = 0.22;
    const wingR = new THREE.Mesh(parrotWingGeo, i % 2 === 0 ? pBlue : pGold);
    wingR.position.x = -0.22;
    pg.add(body, wingL, wingR);
    z.add(pg);
    parrots.push({ pg, wingL, wingR, ph: i * 1.1, r: 3.5 + (i % 3) * 1.8, y: 4.4 + (i % 3) * 0.9 });
  }

  const bflyWingGeo = trackGeo(new THREE.PlaneGeometry(0.13, 0.10));
  const bflyMats = [
    trackMat(new THREE.MeshBasicMaterial({ color: 0x30c4ff, side: THREE.DoubleSide, toneMapped: false })),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffd842, side: THREE.DoubleSide, toneMapped: false })),
  ];
  const butterflies = [];
  const bfRand = rng('jungle:butterflies');
  for (let i = 0; i < 14; i++) {
    const bg = new THREE.Group();
    const wl = new THREE.Mesh(bflyWingGeo, bflyMats[i % 2]);
    wl.position.x = -0.065;
    const wr = new THREE.Mesh(bflyWingGeo, bflyMats[i % 2]);
    wr.position.x = 0.065;
    bg.add(wl, wr);
    z.add(bg);
    butterflies.push({
      bg, wl, wr,
      cx: -1.5 + bfRand() * 7.5,
      cy: 0.7 + bfRand() * 1.5,
      cz: -2.0 + bfRand() * 6.5,
      ph: bfRand() * Math.PI * 2,
    });
  }

  updaters.push((tSec) => {
    for (const p of parrots) {
      const a = tSec * 1.1 + p.ph;
      const px = Math.sin(a) * p.r;
      const pz = -1.5 + Math.sin(a * 2) * 2.4;
      const py = p.y + Math.sin(tSec * 2.4 + p.ph) * 0.28;
      p.pg.position.set(px, py, pz);
      p.pg.rotation.y = Math.atan2(Math.cos(a) * p.r, Math.cos(a * 2) * 4.8);
      const flap = Math.sin(tSec * 11 + p.ph) * 0.55;
      p.wingL.rotation.z = flap;
      p.wingR.rotation.z = -flap;
    }
    for (const b of butterflies) {
      const a = tSec * 2.3 + b.ph;
      b.bg.position.set(b.cx + Math.sin(a) * 0.55, b.cy + Math.sin(a * 2.1) * 0.22, b.cz + Math.cos(a * 1.4) * 0.45);
      const flap = Math.sin(tSec * 18 + b.ph) * 0.85;
      b.wl.rotation.y = flap;
      b.wr.rotation.y = -flap;
    }
  });

  anchors['station.porch'] = [ZONE_STATION[0] - 1.8, deckY, -2.1];
  anchors['station.table'] = [ZONE_STATION[0] + 2.1, 0, -1.3];
  anchors['station.bank'] = [ZONE_STATION[0] + 4.2, 0, 0.5];
}

// ============================================================================
// Zone 3: Propliner Cabin (`[160, 0, 0]`)
// ============================================================================

function buildCabinZone(group, anchors, trackGeo, trackMat) {
  const z = new THREE.Group();
  z.position.set(...ZONE_CABIN);
  group.add(z);

  const cabinPivot = new THREE.Group();
  z.add(cabinPivot);

  const wallMat = gloss({ base: '#ebe3ce', roughness: 0.42, clearcoat: 0.28 });
  const trimMat = gloss({ base: '#7a4a2a', roughness: 0.4, clearcoat: 0.45 });
  const carpetMat = gloss({ base: '#305466', roughness: 0.72, clearcoat: 0.08 });
  const seatMat = gloss({ base: '#275b96', roughness: 0.36, clearcoat: 0.55 });
  const coverMat = gloss({ base: '#f7f4ec', roughness: 0.45 });
  const rackMat = gloss({ base: '#c9c2b2', roughness: 0.35, clearcoat: 0.5 });

  // Fuselage interior floor, ceiling, walls, rear bulkhead, and behind-camera bulkhead (no void)
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.6, 9.6)), carpetMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0.8);
  floor.receiveShadow = true;
  cabinPivot.add(floor);

  const aisle = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.95, 9.6)), gloss({ base: '#9e382e', roughness: 0.75 }));
  aisle.rotation.x = -Math.PI / 2;
  aisle.position.set(0, 0.01, 0.8);
  cabinPivot.add(aisle);

  const ceiling = addSolid(cabinPivot, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.18, 9.6)), wallMat), false, true);
  ceiling.position.set(0, 2.95, 0.8);

  // Back & behind-camera bulkheads
  addSolid(cabinPivot, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 3.0, 0.18)), wallMat), false, true).position.set(0, 1.5, -3.9);
  addSolid(cabinPivot, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 3.0, 0.18)), wallMat), false, true).position.set(0, 1.5, 5.5);

  // Side walls + oval window cutouts + exterior storm flash panes
  const winGlowMeshes = [];
  const winGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x223858, toneMapped: false }));
  const frameMat = gloss({ base: '#cfd6de', roughness: 0.3, clearcoat: 0.6 });

  for (const sx of [-1, 1]) {
    addSolid(cabinPivot, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 3.0, 9.6)), wallMat), false, true).position.set(sx * 2.28, 1.5, 0.8);
    addSolid(cabinPivot, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.72, 9.6)), trimMat), false, true).position.set(sx * 2.24, 0.36, 0.8);

    // 3 oval cabin windows per side
    for (const wz of [-2.4, -1.0, 0.4]) {
      const wg = new THREE.Group();
      wg.position.set(sx * 2.16, 1.38, wz);
      wg.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
      const frame = addSolid(wg, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.035, 8, 20)), frameMat));
      frame.scale.set(0.78, 1.15, 1);
      const pane = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.23, 18)), winGlowMat);
      pane.scale.set(0.78, 1.15, 1);
      pane.position.z = 0.01;
      wg.add(pane);
      winGlowMeshes.push(pane);
      cabinPivot.add(wg);
    }

    // Overhead luggage racks with safety rail
    const rack = addSolid(cabinPivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.85, 0.08, 7.8, 1, 0.02)), rackMat));
    rack.position.set(sx * 1.65, 2.02, -0.2);
    const rail = addSolid(cabinPivot, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 7.8, 6)), frameMat));
    rail.rotation.x = Math.PI / 2;
    rail.position.set(sx * 1.24, 2.16, -0.2);
  }

  // Wrapped Christmas parcels on overhead racks (rattle during `shake`)
  const parcels = [];
  const pCols = ['#c83028', '#268440', '#e5b032', '#2c68a8'];
  const ribbonMat = gloss({ base: '#f7e694', roughness: 0.3, clearcoat: 0.7 });
  for (let i = 0; i < 8; i++) {
    const sx = i % 2 === 0 ? -1.62 : 1.62;
    const pz = -2.2 + Math.floor(i / 2) * 1.1;
    const pg = new THREE.Group();
    pg.position.set(sx, 2.19, pz);
    const box = addSolid(pg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.46, 0.24, 0.38, 1, 0.02)), gloss({ base: pCols[i % pCols.length] })));
    const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.25, 0.06)), ribbonMat);
    pg.add(box, rib);
    cabinPivot.add(pg);
    parcels.push({ pg, baseX: sx, baseY: 2.19, ph: i * 1.3 });
  }

  // Seat rows helper (cushion top y = 0.45, seat anchor y = 0.12)
  function addCabinPair(cx, cz) {
    for (const offX of [-0.34, 0.34]) {
      const px = cx + offX;
      addSolid(cabinPivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.56, 0.14, 0.52, 2, 0.04)), seatMat)).position.set(px, 0.38, cz);
      addSolid(cabinPivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.54, 0.64, 0.12, 2, 0.04)), seatMat)).position.set(px, 0.72, cz - 0.24);
      addSolid(cabinPivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.46, 0.22, 0.13, 2, 0.02)), coverMat)).position.set(px, 0.94, cz - 0.245);
      addSolid(cabinPivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.06, 0.07, 0.44, 1, 0.01)), trimMat)).position.set(px - 0.29, 0.58, cz - 0.02);
    }
  }
  addCabinPair(-1.05, -2.5); // rear left row
  addCabinPair(-1.05, -1.0); // hero row (`seatA` at -1.39, `seatB` at -0.71)
  addCabinPair(1.05, -2.5);  // rear right row
  addCabinPair(1.05, 0.4);   // front right row (`rowFront`)

  // Cabin ceiling lights + lightning flash light
  const cabLight = new THREE.PointLight(0xffe0ad, 16, 14, 1.0);
  cabLight.position.set(0, 2.55, 0.2);
  const flashLight = new THREE.PointLight(0xcbe8ff, 0, 16, 1.0);
  flashLight.position.set(-1.6, 1.6, -0.6);
  cabinPivot.add(cabLight, flashLight);

  cabinPivot.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      cabinPivot.visible = false;
      return;
    }
    cabinPivot.visible = true;

    // `flash { t }` lights the oval windows
    let flashPulse = 0;
    for (const a of raw) {
      if (a.do === 'flash') {
        const dt = tRel - (a.t ?? 0);
        const dur = a.dur ?? 0.35;
        if (dt >= 0 && dt < dur) {
          const u = dt / dur;
          flashPulse = Math.max(flashPulse, Math.pow(1 - u, 1.6) * (0.65 + 0.35 * Math.sin(dt * 48)));
        }
      }
    }
    winGlowMat.color.setHex(0x223858).lerp(new THREE.Color(0xeef6ff), flashPulse);
    flashLight.intensity = 28 * flashPulse;

    // `shake { t, dur }` jolts the whole cabin
    let shakeAmt = 0;
    for (const a of raw) {
      if (a.do === 'shake') {
        const dt = tRel - (a.t ?? 0);
        const dur = Math.max(0.05, a.dur ?? 0.9);
        if (dt >= 0 && dt <= dur) {
          const env = Math.sin((dt / dur) * Math.PI);
          shakeAmt = Math.max(shakeAmt, env);
        }
      }
    }
    const jx = shakeAmt * (0.06 * Math.sin(tRel * 37) + 0.03 * Math.cos(tRel * 53));
    const jy = shakeAmt * (0.07 * Math.sin(tRel * 43 + 1.1));
    const jRoll = shakeAmt * 0.055 * Math.sin(tRel * 31);
    cabinPivot.position.set(jx, jy, 0);
    cabinPivot.rotation.set(shakeAmt * 0.02 * Math.cos(tRel * 29), 0, jRoll);

    for (const p of parcels) {
      p.pg.position.set(p.baseX + shakeAmt * 0.06 * Math.sin(tRel * 28 + p.ph), p.baseY + shakeAmt * 0.05 * Math.abs(Math.sin(tRel * 32 + p.ph)), p.pg.position.z);
      p.pg.rotation.z = shakeAmt * 0.14 * Math.sin(tRel * 24 + p.ph);
    }
  };

  anchors['cabin.seatA'] = [ZONE_CABIN[0] - 1.39, 0.12, -1.0];
  anchors['cabin.seatB'] = [ZONE_CABIN[0] - 0.71, 0.12, -1.0];
  anchors['cabin.rowFront'] = [ZONE_CABIN[0] + 0.71, 0.12, 0.4];
  return cabinPivot;
}

// ============================================================================
// Zone 4: Storm Air (`[240, 0, 0]`) — 1960s 4-engine turboprop airliner
// ============================================================================

function buildStormAirZone(group, anchors, trackGeo, trackMat, updaters) {
  const z = new THREE.Group();
  z.position.set(...ZONE_STORMAIR);
  group.add(z);

  const skyMat = buildZoneSkyDome(z, '#102138', '#2c4c70', '#162f28', trackGeo, trackMat);

  // Subtle green-dark canopy floor far below inside r <= 27 m
  const canopy = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(27.0, 32)),
    gloss({ base: '#1a4a2e', roughness: 0.75 })
  );
  canopy.rotation.x = -Math.PI / 2;
  canopy.position.y = -18.5;
  z.add(canopy);

  // Storm rain streaks in stormair zone
  const rainCount = 140;
  const rainGeo = trackGeo(new THREE.PlaneGeometry(0.028, 1.1));
  const rainMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xd4ecff,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  }));
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
  rainMesh.frustumCulled = false;
  z.add(rainMesh);
  const srRand = rng('jungle:stormAirRain');
  const sRain = Array.from({ length: rainCount }, () => ({
    x: (srRand() - 0.5) * 20,
    z: -10 + srRand() * 20,
    y0: srRand() * 18,
    sp: 15 + srRand() * 6,
    s: 0.7 + srRand() * 0.6,
  }));
  const srDummy = new THREE.Object3D();
  updaters.push((tSec) => {
    for (let i = 0; i < rainCount; i++) {
      const r = sRain[i];
      const py = 9 - ((r.y0 + tSec * r.sp) % 18);
      srDummy.position.set(r.x + (9 - py) * 0.08, py, r.z);
      srDummy.rotation.set(0, 0, -0.08);
      srDummy.scale.setScalar(r.s);
      srDummy.updateMatrix();
      rainMesh.setMatrixAt(i, srDummy.matrix);
    }
    rainMesh.instanceMatrix.needsUpdate = true;
  });

  // Storm cloud backdrop ring (kept clear of camera flight corridor |z| < 10 or z > 10)
  const cloudMat = gloss({ base: '#2c476b', roughness: 0.35, clearcoat: 0.4, emissive: '#1e3a60', emissiveIntensity: 0.15 });
  const clRand = rng('jungle:stormAirClouds');
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const dist = 19.5 + clRand() * 6.0;
    const cx = Math.cos(a) * dist;
    const cz = Math.sin(a) * dist;
    if (Math.abs(cx) < 10 && cz > 5) continue;
    const cy = -4 + clRand() * 14;
    const cl = buildCloudCluster(1.2 + clRand() * 1.1, cloudMat, trackGeo);
    cl.position.set(cx, cy, cz);
    cl.rotation.y = clRand() * Math.PI * 2;
    z.add(cl);
  }

  // ---- Prop `airliner` (Lockheed Electra-like 4-engine turboprop) ----
  const airliner = new THREE.Group();
  group.add(airliner);

  const airframe = new THREE.Group();
  airframe.rotation.order = 'YXZ';
  airliner.add(airframe);

  const whiteMat = gloss({ base: '#f7f5ee', roughness: 0.25, clearcoat: 0.85 });
  const accentMat = gloss({ base: '#1b589c', roughness: 0.30, clearcoat: 0.75 });
  const wingMat = gloss({ base: '#eef1f5', roughness: 0.28, clearcoat: 0.8 });
  const darkMat = gloss({ base: '#1e2630', roughness: 0.4 });
  const chromeMat = gloss({ base: '#dce4ec', metal: 0.85, roughness: 0.22 });
  const liveryMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeAirlinerLiveryTex(trackMat),
    roughness: 0.25,
    clearcoat: 0.85,
  }));

  // Main cylindrical fuselage along Z (-1.8..+3.0, length 4.8 m, r = 0.56 m)
  const fuseGeo = trackGeo(new THREE.CylinderGeometry(0.56, 0.56, 4.8, 22));
  fuseGeo.rotateX(Math.PI / 2);
  const fuse = addSolid(airframe, new THREE.Mesh(fuseGeo, whiteMat));
  fuse.position.set(0, 0, 0.6);

  // Livery window + cheat-line bands on both fuselage sides
  const livGeo = trackGeo(new THREE.PlaneGeometry(4.6, 0.58));
  for (const sx of [-1, 1]) {
    const liv = new THREE.Mesh(livGeo, liveryMat);
    liv.position.set(sx * 0.565, 0.04, 0.6);
    liv.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    airframe.add(liv);
  }

  // Round nose cone (+Z from +3.0 to +4.2) + dark wrap cockpit windshield
  const noseGeo = trackGeo(new THREE.SphereGeometry(0.56, 18, 12));
  noseGeo.scale(1.0, 0.96, 2.15);
  const nose = addSolid(airframe, new THREE.Mesh(noseGeo, whiteMat));
  nose.position.set(0, -0.02, 3.0);
  const windBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.52, 0.22, 16, 1, false, -0.95, 1.9)), darkMat);
  windBand.position.set(0, 0.22, 3.22);
  airframe.add(windBand);

  // Tapered rear tail cone (-Z from -1.8 to -4.3)
  const tailGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.56, 2.5, 20));
  tailGeo.rotateX(-Math.PI / 2);
  const tailCone = addSolid(airframe, new THREE.Mesh(tailGeo, whiteMat));
  tailCone.position.set(0, 0.04, -3.05);

  // Tall swept vertical tail fin (white with single accent cap, no airline name/logo)
  const finShape = new THREE.Shape();
  finShape.moveTo(-0.7, 0);
  finShape.lineTo(0.85, 0);
  finShape.lineTo(0.12, 1.82);
  finShape.lineTo(-0.62, 1.82);
  finShape.closePath();
  const finGeo = trackGeo(new THREE.ExtrudeGeometry(finShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }));
  finGeo.translate(0, 0, -0.04);
  finGeo.rotateY(Math.PI / 2);
  const fin = addSolid(airframe, new THREE.Mesh(finGeo, whiteMat));
  fin.position.set(0, 0.22, -3.35);
  addSolid(airframe, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.11, 0.24, 0.72, 1, 0.01)), accentMat)).position.set(0, 1.90, -3.56);

  // Horizontal tailplane stabilizers
  const hStab = addSolid(airframe, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.2, 0.08, 0.85, 2, 0.03)), wingMat));
  hStab.position.set(0, 0.14, -3.65);

  // Helper to build one low straight wing half + 2 turboprop engine nacelles + spinning props
  const propRotors = [];
  const blurMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe6f0fa, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));

  function buildWingSide(sideSign) {
    // sideSign: +1 = left (+X), -1 = right (-X)
    const wg = new THREE.Group();
    wg.position.set(sideSign * 0.45, -0.22, 0.55);
    wg.rotation.z = sideSign * 0.035; // gentle dihedral

    const wShape = new THREE.Shape();
    wShape.moveTo(0, -0.78);
    wShape.lineTo(sideSign * 4.25, -0.44);
    wShape.lineTo(sideSign * 4.25, 0.42);
    wShape.lineTo(0, 0.78);
    wShape.closePath();
    const wGeo = trackGeo(new THREE.ExtrudeGeometry(wShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }));
    wGeo.rotateX(Math.PI / 2);
    addSolid(wg, new THREE.Mesh(wGeo, wingMat));

    // Wingtip accent cap
    addSolid(wg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.32, 0.14, 0.84, 2, 0.04)), accentMat)).position.set(sideSign * 4.25, -0.06, 0);

    // 2 Turboprop engines on this wing
    for (const spanX of [1.55, 3.15]) {
      const eng = new THREE.Group();
      eng.position.set(sideSign * spanX, 0.02, 0.52);
      wg.add(eng);

      const nacGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 1.35, 12));
      nacGeo.rotateX(Math.PI / 2);
      addSolid(eng, new THREE.Mesh(nacGeo, whiteMat));
      addSolid(eng, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.15, 0.16, 10)).rotateX(Math.PI / 2), darkMat)).position.z = 0.68;

      const rotor = new THREE.Group();
      rotor.position.z = 0.82;
      eng.add(rotor);
      const spinnerGeo = trackGeo(new THREE.ConeGeometry(0.12, 0.28, 12));
      spinnerGeo.rotateX(Math.PI / 2);
      addSolid(rotor, new THREE.Mesh(spinnerGeo, accentMat)).position.z = 0.10;
      const bladeGeo = trackGeo(new RoundedBoxGeometry(0.09, 1.08, 0.022, 1, 0.008));
      addSolid(rotor, new THREE.Mesh(bladeGeo, chromeMat));
      const blade2 = addSolid(rotor, new THREE.Mesh(bladeGeo, chromeMat));
      blade2.rotation.z = Math.PI / 2;
      const blur = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.56, 18)), blurMat);
      blur.position.z = 0.02;
      rotor.add(blur);
      propRotors.push(rotor);
    }
    return wg;
  }

  const leftWing = buildWingSide(1);
  const rightWing = buildWingSide(-1);
  airframe.add(leftWing, rightWing);

  // Lightning strike bolt + flash + wing fire on rightWing (`strike { t }`)
  const boltGroup = new THREE.Group();
  boltGroup.visible = false;
  z.add(boltGroup);
  const boltCoreMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const boltGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x98bcff, transparent: true, opacity: 0.72, toneMapped: false }));
  const boltCyl = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 7));
  const boltPts = [
    new THREE.Vector3(0.4, 13.0, -0.2),
    new THREE.Vector3(-0.7, 9.8, 0.2),
    new THREE.Vector3(0.6, 6.4, -0.2),
    new THREE.Vector3(-0.4, 3.1, 0.15),
    new THREE.Vector3(0.0, 0.0, 0.0),
  ];
  const _bDir = new THREE.Vector3();
  for (let i = 0; i < boltPts.length - 1; i++) {
    const p0 = boltPts[i];
    const p1 = boltPts[i + 1];
    _bDir.subVectors(p1, p0);
    const len = _bDir.length();
    const seg = new THREE.Group();
    seg.position.copy(p0).addScaledVector(_bDir, 0.5);
    seg.quaternion.setFromUnitVectors(UP, _bDir.clone().divideScalar(len));
    const core = new THREE.Mesh(boltCyl, boltCoreMat);
    core.scale.set(0.08, len, 0.08);
    const glow = new THREE.Mesh(boltCyl, boltGlowMat);
    glow.scale.set(0.18, len, 0.18);
    seg.add(glow, core);
    boltGroup.add(seg);
  }
  const strikeFlashLight = new THREE.PointLight(0xdaf0ff, 0, 40, 0.9);
  strikeFlashLight.position.set(0, 1.5, 2.0);
  boltGroup.add(strikeFlashLight);

  // Stylized toy-like wing fire attached to `rightWing`
  const fireGroup = new THREE.Group();
  fireGroup.position.set(-2.9, 0.12, 0.45);
  fireGroup.visible = false;
  rightWing.add(fireGroup);
  const fOuterMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff6218, toneMapped: false }));
  const fInnerMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe64a, toneMapped: false }));
  const flameGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.85, 8));
  flameGeo.translate(0, 0.4, 0);
  const flames = [];
  for (let i = 0; i < 6; i++) {
    const fm = new THREE.Mesh(flameGeo, i % 2 === 0 ? fOuterMat : fInnerMat);
    fm.position.set((i - 2.5) * 0.14, 0, (i % 2) * 0.12);
    fireGroup.add(fm);
    flames.push({ fm, ph: i * 1.1 });
  }

  // Toy-like breakup structural pieces (panels/fragments, no people)
  const debCount = 16;
  const debGeo = trackGeo(new RoundedBoxGeometry(0.32, 0.06, 0.22, 1, 0.01));
  const debMesh = new THREE.InstancedMesh(debGeo, wingMat, debCount);
  debMesh.frustumCulled = false;
  debMesh.visible = false;
  airframe.add(debMesh);
  const dRand = rng('jungle:airDebris');
  const debEntries = Array.from({ length: debCount }, () => ({
    vx: -1.2 - dRand() * 3.0,
    vy: 0.4 + dRand() * 2.2,
    vz: (dRand() - 0.5) * 2.8,
    rx: 4 + dRand() * 6,
    ry: 3 + dRand() * 5,
    s: 0.6 + dRand() * 0.9,
  }));
  const debDummy = new THREE.Object3D();

  airliner.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      airliner.visible = false;
      boltGroup.visible = false;
      return;
    }
    airliner.visible = true;

    // 1. Flight path (`fly { t, dur, from, to }`)
    const fl = lastAnim(raw, 'fly', tRel) || firstAnim(raw, 'fly');
    let px = ZONE_STORMAIR[0];
    let py = 2.4;
    let pz = -2.5;
    let yaw = Math.PI / 2;
    if (fl) {
      const dur = Math.max(0.05, fl.dur ?? 2.0);
      const u = clamp((tRel - (fl.t ?? 0)) / dur, 0, 1);
      const from = resolvePos(fl.from, anchors, [ZONE_STORMAIR[0] - 5.0, 2.6, -2.5]);
      const to = resolvePos(fl.to, anchors, [ZONE_STORMAIR[0] + 5.0, 2.2, -2.5]);
      px = lerp(from[0], to[0], u);
      py = lerp(from[1], to[1], u);
      pz = lerp(from[2], to[2], u);
      if (Math.hypot(to[0] - from[0], to[2] - from[2]) > 0.01) {
        yaw = Math.atan2(to[0] - from[0], to[2] - from[2]);
      }
    }

    // 2. Lightning strike (`strike { t }`)
    const st = lastAnim(raw, 'strike', tRel);
    const stDt = st ? tRel - (st.t ?? 0) : -1;
    const isBolt = stDt >= 0 && stDt < 0.28;
    const isBurning = stDt >= 0.04;
    const flashK = stDt >= 0 && stDt < 0.25 ? Math.pow(1 - stDt / 0.25, 1.8) : 0;

    boltGroup.visible = isBolt;
    strikeFlashLight.intensity = 38 * flashK;
    skyMat.uniforms.uFlash.value = flashK * 0.72;
    cloudMat.emissiveIntensity = 0.15 + flashK * 1.4;

    fireGroup.visible = isBurning;
    if (isBurning) {
      for (const f of flames) {
        const sc = 0.75 + 0.35 * Math.sin(tRel * 16 + f.ph);
        f.fm.scale.set(1, sc, 1);
        f.fm.rotation.z = 0.18 * Math.sin(tRel * 14 + f.ph);
      }
    }

    // 3. Breakup (`breakup { t }`)
    const br = lastAnim(raw, 'breakup', tRel);
    const brDt = br ? Math.max(0, tRel - (br.t ?? 0)) : -1;
    let fusePitch = 0.02 * Math.sin(tRel * 2.0);
    let fuseRoll = 0.04 * Math.sin(tRel * 1.7);
    let dropY = 0.10 * Math.sin(tRel * 2.2);

    if (brDt >= 0) {
      const k = clamp(brDt / 0.9, 0, 1);
      fusePitch = 0.52 * ease.inOutSine(k); // nose pitches down (+X rotation)
      fuseRoll = 0.36 * ease.inOutSine(k);
      dropY -= 1.65 * brDt * brDt;

      // Right wing separates & drifts away + tumbles
      rightWing.position.set(-0.45 - brDt * 2.6, -0.22 - brDt * 0.9 - 1.2 * brDt * brDt, 0.55 - brDt * 1.6);
      rightWing.rotation.set(brDt * 1.3, brDt * 0.8, -0.035 - brDt * 1.8);

      // Small structural pieces scatter
      debMesh.visible = true;
      for (let i = 0; i < debCount; i++) {
        const d = debEntries[i];
        debDummy.position.set(
          -0.5 + d.vx * brDt,
          -0.2 + d.vy * brDt - 2.6 * brDt * brDt,
          0.4 + d.vz * brDt
        );
        debDummy.rotation.set(brDt * d.rx, brDt * d.ry, i);
        debDummy.scale.setScalar(d.s);
        debDummy.updateMatrix();
        debMesh.setMatrixAt(i, debDummy.matrix);
      }
      debMesh.instanceMatrix.needsUpdate = true;
    } else {
      rightWing.position.set(-0.45, -0.22, 0.55);
      rightWing.rotation.set(0, 0, -0.035);
      debMesh.visible = false;
    }

    airliner.position.set(px, py + dropY, pz);
    airframe.rotation.set(fusePitch, yaw, fuseRoll);
    airliner.updateMatrixWorld(true);

    // Position lightning bolt directly on the right wing outer engine in zone local space
    if (isBolt) {
      const wingTipWorld = new THREE.Vector3(-2.9, 0.1, 0.5);
      rightWing.localToWorld(wingTipWorld);
      boltGroup.position.set(wingTipWorld.x - ZONE_STORMAIR[0], wingTipWorld.y, wingTipWorld.z);
    }

    // Spin all 4 turboprop propellers deterministically
    propRotors.forEach((r, idx) => {
      r.rotation.z = tRel * 44 + idx * 0.7;
    });
  };

  return airliner;
}

// ============================================================================
// Zone 5: Jungle Floor (`[320, 0, 0]`) — Wreck seat, parcels, candy bag, light shafts
// ============================================================================

function buildFloorZone(group, anchors, mats, trackGeo, trackMat, updaters, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_FLOOR);
  group.add(z);

  buildZoneSkyDome(z, '#3b7f52', '#70a878', '#224424', trackGeo, trackMat);

  buildRainforestWalls(z, 'floor', {
    groundHex: '#33592b',
    patchHex: '#25421f',
    speckHex: '#7d562d',
    treeCount: 40,
    fernCount: 44,
    vineCount: 28,
    minTreeR: 5.2,
    isClear: (x, zp) => !(Math.abs(x) < 2.9 && zp > -1.8 && zp < 10.0),
  }, mats, trackGeo, trackMat, disposables);

  // Giant foreground-flanking buttress trees & mossy logs
  for (const [tx, tz, h, r] of [[-4.4, -2.8, 10.5, 0.58], [4.6, -2.5, 11.0, 0.62], [-3.8, 3.2, 9.5, 0.50]]) {
    const bt = buildButtressTree(h, r, [mats.leafDark, mats.leafMid, mats.leafBright], mats.bark, trackGeo, `jungle:floorHero:${tx}`);
    bt.position.set(tx, 0, tz);
    z.add(bt);
  }
  const fallenLog = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 3.6, 10)), mats.bark));
  fallenLog.rotation.z = Math.PI / 2;
  fallenLog.rotation.y = -0.35;
  fallenLog.position.set(2.8, 0.22, -2.4);

  // Green-gold volumetric light shafts slanting through canopy
  addLightShafts(z, [
    [-0.9, 4.2, -0.5, -0.24, 0.12, 0.55, 1.35, 8.8],
    [0.8, 4.5, 0.6, -0.22, 0.10, 0.50, 1.25, 9.0],
    [-2.4, 4.3, -2.0, -0.20, 0.08, 0.45, 1.15, 8.6],
    [2.6, 4.4, -1.8, -0.25, 0.12, 0.48, 1.20, 8.8],
  ], 0xd8f594, trackGeo, trackMat);

  // Soft forest mist wisps + drifting leaves (pure function of tSec)
  const mistMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xdcf0d4, transparent: true, opacity: 0.18, depthWrite: false }));
  const mistRings = [];
  for (let i = 0; i < 4; i++) {
    const mr = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2.8 + i * 0.6, 20)), mistMat);
    mr.rotation.x = -Math.PI / 2;
    mr.position.set((i - 1.5) * 2.2, 0.10 + i * 0.03, -2.8 + (i % 2) * 1.4);
    z.add(mr);
    mistRings.push(mr);
  }

  // Scattered wrapped Christmas parcels in the ferns
  const parcelCols = ['#c83228', '#22823c', '#e6b234', '#2a68a6', '#d85888'];
  const ribMat = gloss({ base: '#f7e694', roughness: 0.3, clearcoat: 0.7 });
  for (const [px, pz, ry, ci] of [
    [-2.1, 0.8, 0.4, 0],
    [1.8, -0.6, -0.5, 1],
    [-1.7, -1.7, 0.8, 2],
    [0.1, -1.6, -0.2, 3],
    [2.1, 1.4, 0.3, 4],
  ]) {
    const pg = new THREE.Group();
    pg.position.set(px, 0.12, pz);
    pg.rotation.set(0.08, ry, -0.06);
    addSolid(pg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.42, 0.22, 0.34, 1, 0.02)), gloss({ base: parcelCols[ci] })));
    pg.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.23, 0.05)), ribMat));
    pg.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.23, 0.36)), ribMat));
    z.add(pg);
  }

  // Prop `wreckseat`: seat row lying tipped in the ferns (supports both `floor.seat` anchor & `seat1..3` ride)
  const wreckseat = buildSeatRowProp('floor:wreckseat', trackGeo, trackMat);
  wreckseat.position.set(-0.34, 0.08, -0.5);
  wreckseat.rotation.set(0.05, 0.18, -0.14);
  z.add(wreckseat);
  wreckseat.userData.applyAnim = (list) => {
    wreckseat.visible = !isHidden(sortAnims(list));
  };

  // Prop `candy`: striped white-and-red paper bag on the ground (`pick { t }` hides it)
  const candy = new THREE.Group();
  candy.position.set(0.65, 0.02, 0.85);
  z.add(candy);
  const bagTex = canvasTex(128, 128, (g) => {
    g.fillStyle = '#faf7f0';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#d4302c';
    for (let x = 8; x < 128; x += 28) g.fillRect(x, 0, 12, 128);
  }, disposables);
  const bagMat = trackMat(new THREE.MeshPhysicalMaterial({ map: bagTex, roughness: 0.45, clearcoat: 0.35 }));
  const bag = addSolid(candy, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.24, 0.32, 0.12, 1, 0.02)), bagMat));
  bag.position.y = 0.16;
  bag.rotation.z = 0.12;
  // Two colorful wrapped candies peeking out the top
  for (const [cx, col] of [[-0.05, '#e8483c'], [0.05, '#3aa8e8']]) {
    const cBall = addSolid(candy, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 6)), gloss({ base: col })));
    cBall.position.set(cx, 0.34, 0);
  }
  candy.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      candy.visible = false;
      return;
    }
    const pk = lastAnim(raw, 'pick', tRel);
    candy.visible = !pk;
  };

  // Local fill light under canopy
  const floorFill = new THREE.PointLight(0xeef5d8, 12, 18, 1.0);
  floorFill.position.set(0, 3.2, 4.0);
  z.add(floorFill);

  updaters.push((tSec) => {
    mistRings.forEach((mr, i) => {
      mr.position.x = (i - 1.5) * 2.2 + Math.sin(tSec * 0.6 + i) * 0.35;
    });
  });

  // Compute exact world position of seat1 on wreckseat for `floor.seat` anchor
  wreckseat.updateMatrixWorld(true);
  const s1 = wreckseat.getObjectByName('seat1');
  const s1Pos = new THREE.Vector3();
  s1.getWorldPosition(s1Pos);
  anchors['floor.seat'] = [ZONE_FLOOR[0] + s1Pos.x, s1Pos.y, s1Pos.z];
  anchors['floor.stand'] = [ZONE_FLOOR[0] + 1.15, 0, 0.55];

  return { wreckseat, candy };
}

// ============================================================================
// Zone 6: Stream (`[400, 0, 0]`) — Knee/thigh cut water, rocks, dragonflies
// ============================================================================

function buildStreamZone(group, anchors, mats, trackGeo, trackMat, updaters, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_STREAM);
  group.add(z);

  buildZoneSkyDome(z, '#4492dc', '#88c8ec', '#2a5634', trackGeo, trackMat);

  buildRainforestWalls(z, 'stream', {
    skipGround: true,
    treeCount: 38,
    fernCount: 44,
    vineCount: 24,
    minTreeR: 4.5,
    isClear: (x, zp) => !(Math.abs(x) < 2.6 && zp > -12 && zp < 14),
  }, mats, trackGeo, trackMat, disposables);

  // Raised mossy earthen banks flanking a 3.6 m wide stream bed (kept inside r <= 29 m)
  const bankMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeJungleGroundTex('jungle:stBank', '#3b6a30', '#2b4f22', '#6b522c', disposables),
    roughness: 0.35,
    clearcoat: 0.4,
  }));
  for (const sx of [-1, 1]) {
    const bank = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(18, 0.72, 42, 2, 0.18)), bankMat), false, true);
    bank.position.set(sx * 10.8, -0.18, 0);
  }
  const bed = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.0, 44)), mats.sand);
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = -0.36;
  z.add(bed);

  // Brown-green opaque glossy stream water at y = 0.0 (cuts actor at knee-to-thigh!)
  const waterGeo = trackGeo(new THREE.PlaneGeometry(4.4, 44, 16, 48));
  waterGeo.rotateX(-Math.PI / 2);
  const wBase = Float32Array.from(waterGeo.attributes.position.array);
  const waterMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x24452c,
    roughness: 0.22,
    metalness: 0.0,
    clearcoat: 0.4,
    clearcoatRoughness: 0.2,
    envMapIntensity: 0.25, // full sky reflection read as grey asphalt
  }));
  const streamWater = new THREE.Mesh(waterGeo, waterMat);
  streamWater.position.y = 0.0;
  streamWater.receiveShadow = true;
  z.add(streamWater);

  // Moving foam lines downstream (+Z)
  const foamCount = 26;
  const foamGeo = trackGeo(new RoundedBoxGeometry(0.42, 0.02, 0.10, 1, 0.01));
  const foamMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xd6e0b8, transparent: true, opacity: 0.3, depthWrite: false }));
  const foamMesh = new THREE.InstancedMesh(foamGeo, foamMat, foamCount);
  foamMesh.frustumCulled = false;
  z.add(foamMesh);
  const fRand = rng('jungle:streamFoam');
  const foams = Array.from({ length: foamCount }, () => ({
    x: (fRand() - 0.5) * 3.0,
    z0: fRand() * 28,
    sp: 1.4 + fRand() * 1.1,
    len: 0.65 + fRand() * 0.95,
  }));
  const fDummy = new THREE.Object3D();

  // Stream rocks & mossy boulders along edges + background fallen log
  for (const [rx, rz, rs] of [
    [-1.7, -1.6, 0.55], [1.7, -2.4, 0.62], [-1.85, 1.8, 0.48], [1.8, 2.2, 0.58],
    [-1.5, -5.2, 0.65], [1.6, -6.0, 0.72], [-2.2, 4.0, 0.60], [2.1, 3.8, 0.52],
  ]) {
    const rk = addSolid(z, new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.5, 1)), mats.rock));
    rk.position.set(rx, 0.08, rz);
    rk.scale.set(rs * 1.2, rs * 0.7, rs);
  }
  const bridgeLog = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.25, 4.4, 9)), mats.bark));
  bridgeLog.rotation.z = Math.PI / 2;
  bridgeLog.rotation.y = 0.14;
  bridgeLog.position.set(0.2, 0.32, -6.8);

  // Iridescent dragonflies darting above stream
  const dfBodyGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.012, 0.24, 6));
  dfBodyGeo.rotateX(Math.PI / 2);
  const dfWingGeo = trackGeo(new THREE.PlaneGeometry(0.18, 0.045));
  const dfMat = gloss({ base: '#24b8d8', metal: 0.5, roughness: 0.2 });
  const dfWingMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide }));
  const dragonflies = [];
  for (let i = 0; i < 10; i++) {
    const dg = new THREE.Group();
    const bd = new THREE.Mesh(dfBodyGeo, dfMat);
    const wl = new THREE.Mesh(dfWingGeo, dfWingMat);
    wl.position.x = -0.09;
    const wr = new THREE.Mesh(dfWingGeo, dfWingMat);
    wr.position.x = 0.09;
    dg.add(bd, wl, wr);
    z.add(dg);
    dragonflies.push({ dg, wl, wr, cx: (i % 2 === 0 ? -1.4 : 1.4), cy: 0.55 + (i % 4) * 0.22, cz: -3.5 + i * 0.9, ph: i * 0.85 });
  }

  addLightShafts(z, [
    [0.0, 4.4, -1.5, -0.22, 0.1, 0.5, 1.3, 9.0],
    [-1.2, 4.4, 1.5, -0.20, 0.1, 0.45, 1.15, 9.0],
  ], 0xdff59a, trackGeo, trackMat);

  const streamFill = new THREE.PointLight(0xfff4d8, 8, 18, 1.0);
  streamFill.position.set(0, 3.5, 4.0);
  z.add(streamFill);

  updaters.push((tSec) => {
    const p = waterGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const wx = wBase[i * 3];
      const wz = wBase[i * 3 + 2];
      p.setY(i, 0.02 * Math.sin(wz * 1.4 - tSec * 3.8 + wx * 1.2));
    }
    p.needsUpdate = true;
    waterGeo.computeVertexNormals();

    for (let i = 0; i < foamCount; i++) {
      const f = foams[i];
      const fz = -14 + ((f.z0 + tSec * f.sp) % 28);
      fDummy.position.set(f.x, 0.025, fz);
      fDummy.scale.set(1, 1, f.len);
      fDummy.updateMatrix();
      foamMesh.setMatrixAt(i, fDummy.matrix);
    }
    foamMesh.instanceMatrix.needsUpdate = true;

    for (const d of dragonflies) {
      const a = tSec * 3.0 + d.ph;
      d.dg.position.set(d.cx + Math.sin(a) * 0.45, d.cy + Math.sin(a * 2.2) * 0.12, d.cz + Math.cos(a * 1.3) * 0.4);
      const fl = Math.sin(tSec * 28 + d.ph) * 0.4;
      d.wl.rotation.z = fl;
      d.wr.rotation.z = -fl;
    }
  });

  // Water is at y = 0.0 -> anchor at y = -0.34 cuts standing actor at knee-to-thigh!
  anchors['stream.wade'] = [ZONE_STREAM[0], -0.34, 0.0];
}

// ============================================================================
// Zone 7: Wide River (`[480, 0, 0]`) — Waist cut, sandbanks, caiman, dugout canoe
// ============================================================================

function buildCanoeProp(trackGeo, trackMat) {
  const g = new THREE.Group();
  const hullMat = gloss({ base: '#7d4924', roughness: 0.38, clearcoat: 0.55 });
  const innerMat = gloss({ base: '#4a2912', roughness: 0.55 });
  const benchMat = gloss({ base: '#a66b38', roughness: 0.42, clearcoat: 0.4 });
  const motorMat = gloss({ base: '#34414f', metal: 0.55, roughness: 0.32 });
  const propMat = gloss({ base: '#d6dde6', metal: 0.85, roughness: 0.2 });

  // Tapered dugout canoe hull (length 4.5 m along X, width 1.05 m along Z)
  const shape = new THREE.Shape();
  shape.moveTo(-2.25, 0);
  shape.quadraticCurveTo(-1.8, 0.46, -0.9, 0.52);
  shape.lineTo(0.9, 0.52);
  shape.quadraticCurveTo(1.8, 0.46, 2.25, 0);
  shape.quadraticCurveTo(1.8, -0.46, 0.9, -0.52);
  shape.lineTo(-0.9, -0.52);
  shape.quadraticCurveTo(-1.8, -0.46, -2.25, 0);

  const hullGeo = trackGeo(new THREE.ExtrudeGeometry(shape, { depth: 0.48, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 }));
  hullGeo.rotateX(-Math.PI / 2);
  addSolid(g, new THREE.Mesh(hullGeo, hullMat)).position.y = -0.14;

  const innerGeo = trackGeo(new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false }));
  innerGeo.rotateX(-Math.PI / 2);
  const inner = new THREE.Mesh(innerGeo, innerMat);
  inner.scale.set(0.86, 1, 0.78);
  inner.position.y = 0.20;
  g.add(inner);

  // 3 thwart seats (`c1`, `c2`, `c3`)
  const benchGeo = trackGeo(new RoundedBoxGeometry(0.28, 0.06, 0.82, 1, 0.015));
  const seatXs = [-0.95, 0.0, 0.95];
  seatXs.forEach((sx, idx) => {
    addSolid(g, new THREE.Mesh(benchGeo, benchMat)).position.set(sx, 0.24, 0);
    const num = idx + 1;
    // Cushion top at 0.27 -> seat anchor at y = 0.27 - 0.33 = -0.06
    for (const alias of [`c${num}`, `seat.c${num}`, `seat.${num}`, ...(num === 1 ? ['seat.pilot'] : [])]) {
      const sObj = new THREE.Object3D();
      sObj.name = alias;
      sObj.position.set(sx, -0.06, 0);
      g.add(sObj);
    }
  });

  // Wooden paddle stowed along gunwale
  addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 6)), benchMat)).position.set(0.2, 0.36, 0.38);
  g.children[g.children.length - 1].rotation.z = Math.PI / 2;

  // Small outboard motor at stern (-X = -2.25)
  const motor = new THREE.Group();
  motor.position.set(-2.32, 0.32, 0);
  addSolid(motor, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.32, 0.28, 0.24, 2, 0.05)), motorMat)).position.y = 0.24;
  addSolid(motor, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.035, 0.56, 8)), propMat)).position.y = -0.10;
  const tiller = addSolid(motor, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6)), motorMat));
  tiller.rotation.z = -Math.PI / 2 + 0.3;
  tiller.position.set(0.28, 0.26, 0);
  g.add(motor);

  return g;
}

function buildRiverZone(group, anchors, mats, trackGeo, trackMat, updaters, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_RIVER);
  group.add(z);

  buildZoneSkyDome(z, '#4a98e6', '#94d0f2', '#3a623c', trackGeo, trackMat);

  buildRainforestWalls(z, 'river', {
    skipGround: true,
    treeCount: 36,
    fernCount: 34,
    vineCount: 18,
    minTreeR: 9.0,
    isClear: (x, zp) => !(Math.abs(x) < 7.5 && Math.abs(zp) < 28),
  }, mats, trackGeo, trackMat, disposables);

  // Wide brown-green opaque glossy river disc (r = 29.6 m, cuts actor at waist!)
  const riverGeo = trackGeo(new THREE.CircleGeometry(29.6, 48));
  riverGeo.rotateX(-Math.PI / 2);
  const riverMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x4a3c20,
    roughness: 0.22,
    metalness: 0.0,
    clearcoat: 0.4,
    clearcoatRoughness: 0.2,
    envMapIntensity: 0.25,
  }));
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.position.y = 0.0;
  riverMesh.receiveShadow = true;
  z.add(riverMesh);

  // Moving foam streaks downstream (+Z)
  const foamCount = 34;
  const foamGeo = trackGeo(new RoundedBoxGeometry(0.55, 0.02, 0.12, 1, 0.01));
  const foamMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe2d8b4, transparent: true, opacity: 0.3, depthWrite: false }));
  const foamMesh = new THREE.InstancedMesh(foamGeo, foamMat, foamCount);
  foamMesh.frustumCulled = false;
  z.add(foamMesh);
  const fRand = rng('jungle:riverFoam');
  const foams = Array.from({ length: foamCount }, () => ({
    x: (fRand() - 0.5) * 11.0,
    z0: fRand() * 34,
    sp: 1.1 + fRand() * 0.9,
    len: 0.75 + fRand() * 1.15,
  }));
  const fDummy = new THREE.Object3D();

  // Sandbanks on left and right rising to y = +0.24 m (kept inside r <= 27 m)
  const bankMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeJungleGroundTex('jungle:riverSand', '#c4a46a', '#9c7d48', '#826438', disposables),
    roughness: 0.55,
    clearcoat: 0.18,
  }));
  for (const [bx, bw] of [[-11.5, 13.0], [11.5, 13.0]]) {
    const sb = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(bw, 0.65, 38, 2, 0.25)), bankMat), false, true);
    sb.position.set(bx, -0.08, 0);
  }

  // Floating mossy logs
  for (const [lx, lz, ry] of [[-4.2, -3.5, 0.3], [3.6, -6.2, -0.4], [-3.4, 4.4, 0.15]]) {
    const lg = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 2.2, 8)), mats.bark));
    lg.rotation.z = Math.PI / 2;
    lg.rotation.y = ry;
    lg.position.set(lx, 0.04, lz);
  }

  // Cute toy-like caiman eyes + snout poking out far off ([-3.8, -0.02, -9.5])
  const caiman = new THREE.Group();
  caiman.position.set(-3.6, -0.02, -9.5);
  caiman.rotation.y = 0.45;
  z.add(caiman);
  const caiMat = gloss({ base: '#466832', roughness: 0.3, clearcoat: 0.8 });
  const eyeWMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbfaf5, toneMapped: false }));
  const eyePMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0a0204 }));
  const snoutGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 8));
  snoutGeo.scale(0.85, 0.45, 2.1);
  const snout = addSolid(caiman, new THREE.Mesh(snoutGeo, caiMat));
  snout.position.set(0, 0.02, 0.35);
  for (const ex of [-0.14, 0.14]) {
    addSolid(caiman, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 8, 6)), caiMat)).position.set(ex, 0.10, -0.05);
    const ew = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 8, 6)), eyeWMat);
    ew.position.set(ex, 0.12, 0.02);
    const ep = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 6, 6)), eyePMat);
    ep.position.set(ex, 0.12, 0.058);
    caiman.add(ew, ep);
  }
  for (const sz of [-0.45, -0.75, -1.05]) {
    addSolid(caiman, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), caiMat)).position.set(0, 0.03, sz);
  }

  // Prop `canoe` (long wooden dugout with outboard motor, seats c1..c3)
  const canoe = buildCanoeProp(trackGeo, trackMat);
  group.add(canoe);

  canoe.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      canoe.visible = false;
      return;
    }
    canoe.visible = true;

    let pos = [ZONE_RIVER[0] + 2.0, 0, -0.4];
    let yaw = Math.PI; // facing -X by default
    let bobAmp = 0.75;

    for (let i = 0; i < raw.length; i++) {
      const a = raw[i];
      const t0 = a.t ?? 0;
      if (a.do === 'arrive' || a.do === 'leave') {
        const defaultFrom = a.do === 'arrive'
          ? [ZONE_RIVER[0] + 10.5, 0, -1.4]
          : pos;
        const defaultTo = a.do === 'arrive'
          ? [ZONE_RIVER[0] + 1.8, 0, -0.4]
          : [ZONE_RIVER[0] - 10.5, 0, -1.4];
        const from = resolvePos(a.from, anchors, defaultFrom);
        const to = resolvePos(a.to, anchors, defaultTo);
        const dur = Math.max(0.05, a.dur ?? 1.6);

        if (tRel < t0) {
          if (i === 0) {
            pos = [...from];
            const dx = to[0] - from[0];
            const dz = to[2] - from[2];
            if (Math.hypot(dx, dz) > 0.01) yaw = Math.atan2(-dz, dx);
          }
          continue;
        }
        const uRaw = clamp((tRel - t0) / dur, 0, 1);
        const u = a.do === 'arrive' ? ease.outCubic(uRaw) : ease.inOutSine(uRaw);
        pos = [lerp(from[0], to[0], u), lerp(from[1], to[1], u), lerp(from[2], to[2], u)];
        const dx = to[0] - from[0];
        const dz = to[2] - from[2];
        if (Math.hypot(dx, dz) > 0.01) yaw = Math.atan2(-dz, dx);
      } else if (a.do === 'bob' && tRel >= t0) {
        bobAmp = a.height ?? 1.0;
      }
    }

    canoe.position.set(pos[0], pos[1] + 0.055 * bobAmp * Math.sin(tRel * 2.2), pos[2]);
    canoe.rotation.set(0.035 * bobAmp * Math.sin(tRel * 1.9), yaw, 0.025 * bobAmp * Math.cos(tRel * 1.6));
  };

  updaters.push((tSec) => {
    for (let i = 0; i < foamCount; i++) {
      const f = foams[i];
      const fz = -17 + ((f.z0 + tSec * f.sp) % 34);
      fDummy.position.set(f.x, 0.02, fz);
      fDummy.scale.set(1, 1, f.len);
      fDummy.updateMatrix();
      foamMesh.setMatrixAt(i, fDummy.matrix);
    }
    foamMesh.instanceMatrix.needsUpdate = true;
    caiman.position.y = -0.02 + 0.02 * Math.sin(tSec * 1.6);
  });

  // River water at y = 0.0 -> `river.swim` at y = -0.75 cuts actor at the waist!
  const riverFill = new THREE.PointLight(0xfff4d8, 8, 22, 1.0);
  riverFill.position.set(0, 4.0, 5.0);
  z.add(riverFill);

  anchors['river.swim'] = [ZONE_RIVER[0] - 1.4, -0.75, 0.6];
  anchors['river.bank'] = [ZONE_RIVER[0] + 6.2, 0.18, 0.8];
  return canoe;
}

// ============================================================================
// Zone 8: Riverbank Hut at Dusk (`[560, 0, 0]`) — Stilt shelter, dugout, fuelcan
// ============================================================================

function buildHutZone(group, anchors, mats, trackGeo, trackMat, updaters, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_HUT);
  group.add(z);

  buildZoneSkyDome(z, '#2d2d62', '#e89056', '#3d2824', trackGeo, trackMat);

  buildRainforestWalls(z, 'hut', {
    groundHex: '#465e2d',
    patchHex: '#334820',
    speckHex: '#73512a',
    wallHex1: '#234a34',
    wallHex2: '#2e5d40',
    treeCount: 34,
    fernCount: 38,
    vineCount: 20,
    minTreeR: 6.0,
    isClear: (x, zp) => {
      if (x > -6.5 && x < 4.5 && zp > -6.0 && zp < 13.0) return false;
      if (x > 2.8 && Math.abs(zp) < 16) return false;
      return true;
    },
  }, mats, trackGeo, trackMat, disposables);

  // Dusk river on the right bank (`x > 3.0`, kept inside r <= 27 m)
  const riverEdge = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(16, 36)),
    trackMat(new THREE.MeshPhysicalMaterial({ color: 0x5c4f38, roughness: 0.12, clearcoat: 1.0 }))
  );
  riverEdge.rotation.x = -Math.PI / 2;
  riverEdge.position.set(11.0, -0.35, 0);
  riverEdge.receiveShadow = true;
  z.add(riverEdge);

  const plankMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makePlankTex('jungle:hutPlank', '#86532c', 'rgba(28,14,6,0.48)', 4, 4, disposables),
    roughness: 0.44,
    clearcoat: 0.35,
  }));
  const thatchMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeThatchTex('jungle:hutThatch', disposables),
    roughness: 0.75,
    clearcoat: 0.1,
  }));

  // Small open-front palm-thatch shelter on stilts at [-0.8, 0, -2.0]
  const shelter = new THREE.Group();
  shelter.position.set(-0.8, 0, -2.0);
  z.add(shelter);

  const floorY = 0.45;
  for (const [sx, sz] of [[-1.65, -1.35], [1.65, -1.35], [-1.65, 1.35], [1.65, 1.35]]) {
    addSolid(shelter, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 2.55, 8)), mats.darkWood)).position.set(sx, 1.27, sz);
  }
  const sFloor = addSolid(shelter, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.7, 0.14, 3.1, 2, 0.03)), plankMat), false, true);
  sFloor.position.set(0, floorY - 0.07, 0);

  // Open timber rails on back & sides
  addSolid(shelter, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.4, 0.8, 0.10, 1, 0.02)), plankMat)).position.set(0, floorY + 0.5, -1.38);

  // Pitched palm-thatch roof
  const rShape = new THREE.Shape();
  rShape.moveTo(-2.3, 0);
  rShape.lineTo(2.3, 0);
  rShape.lineTo(0, 1.35);
  rShape.closePath();
  const rGeo = trackGeo(new THREE.ExtrudeGeometry(rShape, { depth: 3.8, bevelEnabled: false }));
  rGeo.translate(0, 0, -1.9);
  addSolid(shelter, new THREE.Mesh(rGeo, thatchMat)).position.set(0, 2.42, 0);

  // Hanging glowing hurricane lantern + warm dusk fill light
  const lantern = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.14, 10, 8)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffe48c, toneMapped: false }))
  );
  lantern.position.set(1.2, 2.22, 1.15);
  const hutWarm = new THREE.PointLight(0xffb858, 16, 16, 1.0);
  hutWarm.position.set(0.2, 2.0, 1.4);
  const duskFaceFill = new THREE.PointLight(0xffdcb8, 10, 18, 1.0);
  duskFaceFill.position.set(0, 2.2, 4.2);
  shelter.add(lantern, hutWarm, duskFaceFill);

  // Wooden crate & coiled rope on shelter floor
  addSolid(shelter, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.68, 0.46, 0.56, 2, 0.02)), plankMat)).position.set(-1.1, floorY + 0.23, -0.5);
  const rope = addSolid(shelter, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.20, 0.05, 8, 14)), gloss({ base: '#c9a66b' })));
  rope.rotation.x = Math.PI / 2;
  rope.position.set(0.95, floorY + 0.05, -0.4);

  // Tied-up dugout canoe at river edge + mooring post & rope
  const tiedCanoe = buildCanoeProp(trackGeo, trackMat);
  tiedCanoe.position.set(5.2, -0.35, -1.8);
  tiedCanoe.rotation.y = 0.65;
  z.add(tiedCanoe);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.10, 0.95, 8)), mats.darkWood)).position.set(3.0, 0.47, -1.0);
  const tieLine = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 2.4, 5)), gloss({ base: '#c9a66b' }));
  tieLine.rotation.z = Math.PI / 2;
  tieLine.rotation.y = 0.35;
  tieLine.position.set(4.1, 0.22, -1.4);
  z.add(tieLine);

  // Prop `fuelcan` on shelter floor (`take { t }` hides it)
  const fuelcan = new THREE.Group();
  fuelcan.position.set(ZONE_HUT[0] - 0.05, floorY, -1.5);
  group.add(fuelcan);
  const redCanMat = gloss({ base: '#d92824', roughness: 0.25, clearcoat: 0.9 });
  addSolid(fuelcan, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.32, 0.40, 0.20, 2, 0.03)), redCanMat)).position.y = 0.20;
  addSolid(fuelcan, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.18, 0.07, 0.06, 1, 0.01)), redCanMat)).position.set(0, 0.42, 0);
  addSolid(fuelcan, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 0.08, 8)), mats.chrome)).position.set(0.10, 0.43, 0);

  fuelcan.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      fuelcan.visible = false;
      return;
    }
    const tk = lastAnim(raw, 'take', tRel);
    fuelcan.visible = !tk;
  };

  // Warm dusk fireflies drifting gently near shelter & bank
  const ffCount = 24;
  const ffMesh = new THREE.InstancedMesh(
    trackGeo(new THREE.SphereGeometry(0.04, 6, 6)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffe878, toneMapped: false })),
    ffCount
  );
  ffMesh.frustumCulled = false;
  z.add(ffMesh);
  const ffRand = rng('jungle:fireflies');
  const ffs = Array.from({ length: ffCount }, () => ({
    x: -4.5 + ffRand() * 9.0,
    y: 0.6 + ffRand() * 2.2,
    z: -3.0 + ffRand() * 6.0,
    ph: ffRand() * Math.PI * 2,
  }));
  const ffDummy = new THREE.Object3D();
  updaters.push((tSec) => {
    for (let i = 0; i < ffCount; i++) {
      const f = ffs[i];
      ffDummy.position.set(f.x + Math.sin(tSec * 1.4 + f.ph) * 0.4, f.y + Math.cos(tSec * 1.8 + f.ph) * 0.25, f.z);
      ffDummy.scale.setScalar(0.6 + 0.5 * Math.sin(tSec * 4.5 + f.ph));
      ffDummy.updateMatrix();
      ffMesh.setMatrixAt(i, ffDummy.matrix);
    }
    ffMesh.instanceMatrix.needsUpdate = true;
  });

  anchors['hut.floor'] = [ZONE_HUT[0] - 0.9, floorY, -1.7];
  anchors['hut.bank'] = [ZONE_HUT[0] + 2.2, 0.0, 0.6];
  anchors['hut.path'] = [ZONE_HUT[0] - 5.2, 0.0, 0.8];
  return fuelcan;
}

// ============================================================================
// Global Props: `splash { t, at }` and `flash { t }`
// ============================================================================

function buildGlobalProps(group, anchors, lightPreset, trackGeo, trackMat) {
  // 1. `splash { t, at }`
  const splashGroup = new THREE.Group();
  splashGroup.visible = false;
  group.add(splashGroup);

  const spCount = 56;
  const spMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf4f8ee, roughness: 0.22, clearcoat: 0.75, transparent: true, opacity: 0.9 }));
  const spMesh = new THREE.InstancedMesh(trackGeo(new THREE.SphereGeometry(0.14, 8, 6)), spMat, spCount);
  spMesh.frustumCulled = false;
  const ringMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xecf4dc, transparent: true, opacity: 0.75, depthWrite: false }));
  const spRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.35, 0.85, 24)), ringMat);
  spRing.rotation.x = -Math.PI / 2;
  splashGroup.add(spMesh, spRing);

  const sr = rng('jungle:globalSplash');
  const spParts = Array.from({ length: spCount }, () => ({
    a: sr() * Math.PI * 2,
    sp: 1.8 + sr() * 3.8,
    vy: 3.8 + sr() * 4.5,
    s: 0.5 + sr() * 0.9,
    d: sr() * 0.12,
  }));
  const spDummy = new THREE.Object3D();

  splashGroup.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      splashGroup.visible = false;
      return;
    }
    const a = raw.filter((x) => x.do !== 'hidden' && (x.t ?? 0) <= tRel + 1e-6).pop();
    if (!a) {
      splashGroup.visible = false;
      return;
    }
    const dt = tRel - (a.t ?? 0);
    if (dt < 0 || dt > 1.5) {
      splashGroup.visible = false;
      return;
    }
    splashGroup.visible = true;
    const at = resolvePos(a.at || a.pos, anchors, [ZONE_STREAM[0], 0, 0]);
    splashGroup.position.set(at[0], 0.02, at[2]);
    const fade = clamp(1 - (dt - 0.45) / 1.05, 0, 1);
    spMat.opacity = 0.9 * fade;
    ringMat.opacity = 0.75 * fade;
    spRing.scale.setScalar(1 + dt * 2.5);
    for (let i = 0; i < spCount; i++) {
      const p = spParts[i];
      const pt = Math.max(0, dt - p.d);
      const py = Math.max(0, p.vy * pt - 4.9 * pt * pt);
      spDummy.position.set(Math.cos(p.a) * p.sp * 0.55 * pt, py, Math.sin(p.a) * p.sp * 0.55 * pt);
      spDummy.scale.setScalar(p.s * (0.7 + pt * 0.35) * fade);
      spDummy.updateMatrix();
      spMesh.setMatrixAt(i, spDummy.matrix);
    }
    spMesh.instanceMatrix.needsUpdate = true;
  };

  // 2. Global `flash { t }` (full-zone lightning flash)
  const flashGroup = new THREE.Group();
  group.add(flashGroup);
  const flashDir = new THREE.DirectionalLight(0xeef4ff, 0);
  flashDir.position.set(200, 40, 35);
  flashDir.target.position.set(200, 0, 0);
  flashGroup.add(flashDir, flashDir.target);

  const baseLift = lightPreset?.grade?.lift ? [...lightPreset.grade.lift] : [0, 0, 0];
  const baseGain = lightPreset?.grade?.gain ? [...lightPreset.grade.gain] : [1, 1, 1];
  const baseBloom = typeof lightPreset?.bloom === 'number' ? lightPreset.bloom : 0.35;
  const baseAmbHex = lightPreset?.ambient ? lightPreset.ambient.getHex() : 0x62b2d8;
  const baseRim = typeof lightPreset?.rim?.strength === 'number' ? lightPreset.rim.strength : 0;

  function setFlashPulse(total) {
    const p = clamp(total, 0, 1);
    flashDir.intensity = 6.5 * p;
    if (lightPreset) {
      if (lightPreset.grade) {
        lightPreset.grade.lift = [baseLift[0] + 0.38 * p, baseLift[1] + 0.42 * p, baseLift[2] + 0.50 * p];
        lightPreset.grade.gain = [baseGain[0] + 0.42 * p, baseGain[1] + 0.45 * p, baseGain[2] + 0.52 * p];
      }
      lightPreset.bloom = baseBloom + 0.42 * p;
      if (lightPreset.ambient?.isColor) {
        lightPreset.ambient.setHex(baseAmbHex).lerp(new THREE.Color(0xeef6ff), p * 0.85);
      }
      if (lightPreset.rim) {
        lightPreset.rim.strength = baseRim + 1.6 * p;
      }
    }
  }

  flashGroup.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      setFlashPulse(0);
      return;
    }
    let pulse = 0;
    for (const a of raw) {
      if (a.do === 'flash' || a.do === 'on') {
        const dt = tRel - (a.t ?? 0);
        const dur = Math.max(0.05, a.dur ?? 0.28);
        if (dt >= -1e-4 && dt < dur) {
          const u = clamp(dt / dur, 0, 1);
          pulse = Math.max(pulse, Math.pow(1 - u, 2.0));
        }
      }
    }
    setFlashPulse(pulse);
  };

  return { splashGroup, flashGroup, resetFlash: () => setFlashPulse(0) };
}

// ============================================================================
// Set Entry Point (`jungle`)
// ============================================================================

export function buildJungle(opts = {}, ctx = {}) {
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };
  const updaters = [];
  const anchors = {};

  const barkTex = makeBarkTex('jungle:bark', disposables);
  const mats = {
    bark: trackMat(new THREE.MeshPhysicalMaterial({ map: barkTex, roughness: 0.55, clearcoat: 0.25 })),
    darkWood: gloss({ base: '#5a361c', roughness: 0.46, clearcoat: 0.35 }),
    bamboo: gloss({ base: '#b59a4a', roughness: 0.38, clearcoat: 0.45 }),
    leafDark: gloss({ base: '#1e6832', roughness: 0.38, clearcoat: 0.5 }),
    leafMid: gloss({ base: '#2c8640', roughness: 0.36, clearcoat: 0.55 }),
    leafBright: gloss({ base: '#42a44c', roughness: 0.34, clearcoat: 0.58 }),
    fernBright: gloss({ base: '#4eb849', roughness: 0.35, clearcoat: 0.52 }),
    fernMid: gloss({ base: '#348e3c', roughness: 0.38, clearcoat: 0.48 }),
    vine: gloss({ base: '#306d2e', roughness: 0.42, clearcoat: 0.35 }),
    rock: gloss({ base: '#62686e', roughness: 0.48, clearcoat: 0.35 }),
    sand: gloss({ base: '#8c7248', roughness: 0.65, clearcoat: 0.1 }),
    chrome: gloss({ base: '#d8e0e8', metal: 0.88, roughness: 0.2 }),
    warmWindowGlow: trackMat(new THREE.MeshBasicMaterial({ color: 0xffe494, toneMapped: false })),
  };

  const seatrowProp = buildSkyZone(group, anchors, trackGeo, trackMat, updaters);
  buildStationZone(group, anchors, mats, trackGeo, trackMat, updaters, disposables);
  const cabinProp = buildCabinZone(group, anchors, trackGeo, trackMat);
  const airlinerProp = buildStormAirZone(group, anchors, trackGeo, trackMat, updaters);
  const floorProps = buildFloorZone(group, anchors, mats, trackGeo, trackMat, updaters, disposables);
  buildStreamZone(group, anchors, mats, trackGeo, trackMat, updaters, disposables);
  const canoeProp = buildRiverZone(group, anchors, mats, trackGeo, trackMat, updaters, disposables);
  const fuelcanProp = buildHutZone(group, anchors, mats, trackGeo, trackMat, updaters, disposables);
  const fxProps = buildGlobalProps(group, anchors, ctx.lightPreset, trackGeo, trackMat);

  const props = {
    seatrow: seatrowProp,
    cabin: cabinProp,
    airliner: airlinerProp,
    wreckseat: floorProps.wreckseat,
    candy: floorProps.candy,
    canoe: canoeProp,
    fuelcan: fuelcanProp,
    splash: fxProps.splashGroup,
    flash: fxProps.flashGroup,
  };

  function applyProps(propSpecs, tRel = 0, fps = 30) {
    fxProps.resetFlash();
    const animated = new Set();
    for (const ps of propSpecs || []) {
      const target = props[ps.id];
      if (target?.userData?.applyAnim) {
        target.userData.applyAnim(ps.anim, tRel, fps);
        animated.add(ps.id);
      }
    }
    for (const [id, target] of Object.entries(props)) {
      if (!animated.has(id)) {
        target.userData?.applyAnim?.([], tRel, fps);
      }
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
