import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gloss } from '../materials/gloss.js';
import { clamp, ease, lerp, rng } from '../core/time.js';
import { makeSignTexture } from './sign.js';

// Glossy toy-diorama Black Clover set ("Zero Mana" + "Toilet Break").
// 11 zones spaced 80 m apart along +X; actors face +Z; every zone fits inside r <= 30 m.

const ZONE_BATTLE = [0, 0, 0];
const ZONE_CHURCH = [80, 0, 0];
const ZONE_TOWER = [160, 0, 0];
const ZONE_RUINS = [240, 0, 0];
const ZONE_ARENA = [320, 0, 0];
const ZONE_HIDEOUT = [400, 0, 0];
const ZONE_RITUAL = [480, 0, 0];
const ZONE_SKULLTOP = [560, 0, 0];
const ZONE_CORRIDOR = [640, 0, 0];
const ZONE_YARD = [720, 0, 0];
const ZONE_TOILETROOM = [800, 0, 0];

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

function lastNonHidden(raw, tRel) {
  let out = null;
  for (const a of raw) {
    if (a.do !== 'hidden' && (a.t ?? 0) <= tRel + 1e-6) out = a;
  }
  return out;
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
  if (typeof track === 'function') track(tex); else track.push(tex);
  return tex;
}

// ============================================================================
// Procedural Textures (organic mottling/stone/wood/bone — no road stripes)
// ============================================================================

function makeMottledGroundTex(seed, baseHex, patchHex, speckHex, rx, ry, track) {
  return canvasTex(512, 512, (g) => {
    const rr = rng(seed);
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = patchHex;
      g.globalAlpha = 0.14 + rr() * 0.22;
      g.beginPath();
      g.ellipse(rr() * 512, rr() * 512, 14 + rr() * 44, 10 + rr() * 34, rr() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 280; i++) {
      g.fillStyle = speckHex;
      g.globalAlpha = 0.22 + rr() * 0.34;
      g.beginPath();
      g.ellipse(rr() * 512, rr() * 512, 3 + rr() * 9, 2 + rr() * 5, rr() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }, track, [rx, ry]);
}

function makeStoneWallTex(seed, baseHex, mortarHex, rx, ry, track) {
  return canvasTex(512, 512, (g) => {
    const rr = rng(seed);
    g.fillStyle = mortarHex;
    g.fillRect(0, 0, 512, 512);
    const rows = 8;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4 + (r % 2);
      const cw = 512 / cols;
      const off = (r % 2) * (cw * 0.45);
      for (let c = -1; c <= cols; c++) {
        const shade = (rr() - 0.5) * 0.18;
        g.fillStyle = baseHex;
        g.fillRect(c * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
        g.fillStyle = shade > 0 ? `rgba(255,250,238,${shade.toFixed(2)})` : `rgba(14,12,20,${(-shade).toFixed(2)})`;
        g.fillRect(c * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
      }
    }
  }, track, [rx, ry]);
}

function makePlankTex(seed, baseHex, seamHex, rx, ry, track) {
  return canvasTex(256, 256, (g) => {
    const rr = rng(seed);
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 256, 256);
    const rows = 7;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      const shade = (rr() - 0.5) * 0.16;
      g.fillStyle = shade > 0 ? `rgba(255,235,205,${shade.toFixed(2)})` : `rgba(18,10,6,${(-shade).toFixed(2)})`;
      g.fillRect(0, r * rh + 2, 256, rh - 3);
      g.fillStyle = seamHex;
      g.fillRect(0, r * rh, 256, 3);
    }
  }, track, [rx, ry]);
}

function makeCrackedEarthTex(seed, track) {
  return canvasTex(512, 512, (g) => {
    const rr = rng(seed);
    g.fillStyle = '#2a1d22';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 120; i++) {
      g.fillStyle = rr() > 0.5 ? '#3b2429' : '#1b1216';
      g.globalAlpha = 0.25 + rr() * 0.25;
      g.beginPath();
      g.ellipse(rr() * 512, rr() * 512, 16 + rr() * 48, 12 + rr() * 34, rr() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 0.65;
    for (let c = 0; c < 26; c++) {
      let cx = rr() * 512;
      let cy = rr() * 512;
      g.strokeStyle = c % 3 === 0 ? '#7a1c22' : '#110a0d';
      g.lineWidth = c % 3 === 0 ? 2.6 : 2.0;
      g.beginPath();
      g.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rr() - 0.5) * 60;
        cy += (rr() - 0.5) * 60;
        g.lineTo(cx, cy);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }, track, [5, 5]);
}

function makeBoneTex(seed, track) {
  return canvasTex(512, 512, (g) => {
    const rr = rng(seed);
    g.fillStyle = '#ebe4d6';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 110; i++) {
      g.fillStyle = rr() > 0.45 ? '#d6ccb8' : '#f5f0e6';
      g.globalAlpha = 0.22;
      g.beginPath();
      g.ellipse(rr() * 512, rr() * 512, 14 + rr() * 40, 10 + rr() * 28, rr() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 0.32;
    g.strokeStyle = '#9c8f7a';
    g.lineWidth = 2;
    for (let c = 0; c < 18; c++) {
      let x = rr() * 512;
      let y = rr() * 512;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += (rr() - 0.5) * 52;
        y += (rr() - 0.5) * 52;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }, track, [3, 3]);
}

function makeRitualCircleTex(track) {
  return canvasTex(1024, 1024, (g) => {
    const cx = 512;
    const cy = 512;
    g.clearRect(0, 0, 1024, 1024);

    // Outer arcane rings
    g.strokeStyle = '#d438ff';
    g.lineWidth = 14;
    g.beginPath();
    g.arc(cx, cy, 468, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = '#ff3868';
    g.lineWidth = 8;
    g.beginPath();
    g.arc(cx, cy, 424, 0, Math.PI * 2);
    g.stroke();

    // Rune ticks around outer ring
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      g.strokeStyle = i % 2 === 0 ? '#e678ff' : '#ff4d6d';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 432, cy + Math.sin(a) * 432);
      g.lineTo(cx + Math.cos(a) * 460, cy + Math.sin(a) * 460);
      g.stroke();
    }

    // Five-pointed star polygon
    g.strokeStyle = '#b448ff';
    g.lineWidth = 10;
    g.beginPath();
    for (let i = 0; i <= 5; i++) {
      const a = -Math.PI / 2 + ((i * 2) % 5) * ((Math.PI * 2) / 5);
      const px = cx + Math.cos(a) * 390;
      const py = cy + Math.sin(a) * 390;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.stroke();

    // Inner five-leaf clover silhouette
    g.fillStyle = 'rgba(205, 42, 74, 0.42)';
    g.strokeStyle = '#ff3b58';
    g.lineWidth = 12;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      const lx = cx + Math.cos(a) * 142;
      const ly = cy + Math.sin(a) * 142;
      g.beginPath();
      g.arc(lx, ly, 96, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.fillStyle = '#ff6884';
    g.beginPath();
    g.arc(cx, cy, 48, 0, Math.PI * 2);
    g.fill();
  }, track);
}

// ============================================================================
// Shared Environment & Landmark Builders
// ============================================================================

function buildZoneSkyDome(parent, topHex, midHex, botHex, trackGeo, trackMat) {
  const mat = trackMat(new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(topHex) },
      uMid: { value: new THREE.Color(midHex) },
      uBot: { value: new THREE.Color(botHex) },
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
      varying vec3 vLocal;
      void main() {
        float y = normalize(vLocal).y;
        vec3 col = y >= 0.0
          ? mix(uMid, uTop, smoothstep(0.0, 0.55, y))
          : mix(uMid, uBot, smoothstep(0.0, 0.45, -y));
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

function buildHorizonRing(parent, count, minR, maxR, minH, maxH, mat, trackGeo, seed) {
  const rr = rng(seed);
  const geo = trackGeo(new THREE.SphereGeometry(1, 10, 8));
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rr() - 0.5) * 0.14;
    const dist = minR + rr() * (maxR - minR);
    const w = 4.2 + rr() * 3.2;
    const h = minH + rr() * (maxH - minH);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(Math.cos(a) * dist, h * 0.35 - 0.8, Math.sin(a) * dist);
    m.scale.set(w, h, w * 0.85);
    m.rotation.y = -a;
    parent.add(m);
  }
}

function buildRoundTree(height, radius, leafMats, barkMat, trackGeo, seed) {
  const rr = rng(seed);
  const g = new THREE.Group();
  const trunkH = height * 0.55;
  const trunk = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius * 0.6, radius, trunkH, 8)), barkMat));
  trunk.position.y = trunkH * 0.5;

  const crownGeo = trackGeo(new THREE.SphereGeometry(1, 10, 8));
  const puffs = [
    [0, height * 0.72, 0, radius * 3.8, radius * 2.8],
    [-radius * 1.5, height * 0.64, radius * 0.9, radius * 2.6, radius * 2.1],
    [radius * 1.6, height * 0.66, -radius * 0.8, radius * 2.7, radius * 2.2],
    [radius * 0.4, height * 0.84, radius * 1.1, radius * 2.3, radius * 1.9],
  ];
  puffs.forEach(([px, py, pz, rx, ry], idx) => {
    const c = addSolid(g, new THREE.Mesh(crownGeo, leafMats[(idx + Math.floor(rr() * 3)) % leafMats.length]));
    c.position.set(px, py, pz);
    c.scale.set(rx, ry, rx * 0.92);
  });
  return g;
}

function buildCloudCluster(scale, mat, trackGeo) {
  const g = new THREE.Group();
  const puffs = [
    [0, 0.2, 0, 1.5, 0.85, 1.05],
    [-1.3, -0.05, 0.1, 1.1, 0.7, 0.9],
    [1.3, -0.06, -0.1, 1.15, 0.72, 0.9],
    [-0.5, 0.55, 0.1, 0.95, 0.7, 0.85],
    [0.6, 0.52, -0.08, 0.95, 0.68, 0.85],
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

// First Wizard King stone statue (total height ~4.0 m at scale 1)
function buildWizardStatue(height, stoneMat, orbMat, trackGeo) {
  const g = new THREE.Group();
  const sc = height / 4.0;
  g.scale.setScalar(sc);

  // Flowing carved stone robe & cloak
  const robe = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.44, 0.96, 2.35, 12)), stoneMat));
  robe.position.y = 1.17;
  const cloak = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.42, 1.95, 0.52, 2, 0.14)), stoneMat));
  cloak.position.set(0, 1.45, -0.22);
  const mantle = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.58, 0.42, 0.94, 2, 0.14)), stoneMat));
  mantle.position.set(0, 2.38, -0.02);

  // Head + beard + sculpted crown
  const head = addSolid(g, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 12, 10)), stoneMat));
  head.position.set(0, 2.95, 0.04);
  const crown = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.36, 0.32, 8)), stoneMat));
  crown.position.set(0, 3.36, 0.04);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const sp = addSolid(g, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.24, 5)), stoneMat));
    sp.position.set(Math.cos(a) * 0.34, 3.60, 0.04 + Math.sin(a) * 0.34);
  }

  // Left arm at chest + Right arm raised holding tall staff
  const armL = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 0.95, 8)), stoneMat));
  armL.position.set(-0.62, 2.05, 0.24);
  armL.rotation.set(-0.4, 0, 0.45);
  const armR = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 1.15, 8)), stoneMat));
  armR.position.set(0.68, 2.75, 0.20);
  armR.rotation.z = -0.55;

  // Raised stone staff + glowing orb tip
  const staff = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 8)), stoneMat));
  staff.position.set(1.06, 2.55, 0.25);
  const orbRing = addSolid(g, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.05, 8, 16)), stoneMat));
  orbRing.position.set(1.06, 4.46, 0.25);
  const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), orbMat);
  orb.position.set(1.06, 4.46, 0.25);
  g.add(orb);

  return g;
}

// Colossal bleached-white demon skull with sweeping horns
function buildDemonSkull(boneMat, socketMat, hornMat, trackGeo) {
  const g = new THREE.Group();

  // Main cranium dome
  const craniumGeo = trackGeo(new THREE.SphereGeometry(4.2, 18, 14));
  craniumGeo.scale(1.12, 0.96, 1.0);
  const cranium = addSolid(g, new THREE.Mesh(craniumGeo, boneMat));
  cranium.position.set(0, 6.2, -0.8);

  // Cheekbones & upper snout/jaw
  const jawGeo = trackGeo(new RoundedBoxGeometry(5.6, 3.4, 4.4, 3, 0.85));
  const jaw = addSolid(g, new THREE.Mesh(jawGeo, boneMat));
  jaw.position.set(0, 3.1, 1.2);

  // Heavy brow ridge
  const brow = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7.2, 1.15, 2.2, 2, 0.42)), boneMat));
  brow.position.set(0, 6.35, 2.55);

  // Giant dark eye sockets + nasal cavity
  for (const sx of [-1.85, 1.85]) {
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.15, 12, 10)), socketMat);
    eye.scale.set(1.1, 0.95, 0.6);
    eye.position.set(sx, 5.05, 3.15);
    g.add(eye);
  }
  const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.75, 1.5, 4)), socketMat);
  nose.position.set(0, 3.55, 3.38);
  nose.rotation.y = Math.PI / 4;
  g.add(nose);

  // Big chunky skull teeth along the upper jaw
  for (let i = -3; i <= 3; i++) {
    const tooth = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.55, 0.95, 0.45, 1, 0.14)), boneMat));
    tooth.position.set(i * 0.72, 1.35, 3.22);
  }

  // Two colossal curved demon horns (3 segments each sweeping out & up)
  for (const sx of [-1, 1]) {
    const h1 = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.35, 4.2, 10)), hornMat));
    h1.position.set(sx * 4.6, 7.6, -0.4);
    h1.rotation.z = sx * -0.95;
    h1.rotation.x = 0.25;

    const h2 = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.95, 4.4, 10)), hornMat));
    h2.position.set(sx * 7.2, 10.6, 0.6);
    h2.rotation.z = sx * -0.42;
    h2.rotation.x = 0.35;

    const h3 = addSolid(g, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.62, 3.6, 10)), hornMat));
    h3.position.set(sx * 7.8, 14.0, 1.5);
    h3.rotation.z = sx * 0.12;
    h3.rotation.x = 0.25;
  }

  return g;
}

// ============================================================================
// Zone 1: Battle (`[0, 0, 0]`) — Ruined battlefield at dusk, embers, freeze
// ============================================================================

function buildBattleZone(group, anchors, trackGeo, trackMat, updaters, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_BATTLE);
  group.add(z);

  buildZoneSkyDome(z, '#16050b', '#6b1420', '#200a0e', trackGeo, trackMat);

  const groundMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeCrackedEarthTex('clover:battleGround', disposables),
    roughness: 0.72,
    clearcoat: 0.12,
  }));
  const ground = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(29.7, 48)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  z.add(ground);

  const wallMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeStoneWallTex('clover:battleWall', '#4d4652', '#1c1820', 2, 2, disposables),
    roughness: 0.68,
    clearcoat: 0.15,
  }));
  const rubbleMat = gloss({ base: '#423c48', roughness: 0.65, clearcoat: 0.18 });
  const darkMetal = gloss({ base: '#2c313a', metal: 0.85, roughness: 0.28 });
  const bannerMat = gloss({ base: '#6e1620', roughness: 0.7, clearcoat: 0.1 });
  const charredWood = gloss({ base: '#241a1c', roughness: 0.8, clearcoat: 0.08 });
  const cragMat = gloss({ base: '#1e1218', roughness: 0.85, clearcoat: 0.05 });

  // Perimeter crags inside r = 22..28.5 m (zero void at 28 mm in any direction)
  buildHorizonRing(z, 24, 22.5, 28.0, 5.5, 11.0, cragMat, trackGeo, 'clover:battleCrags');

  // Dark storm clouds ringing sky
  const cloudMat = gloss({ base: '#1a1118', roughness: 0.55, clearcoat: 0.15, emissive: '#380912', emissiveIntensity: 0.25 });
  const cloudEntries = [];
  const clRand = rng('clover:battleClouds');
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const dist = 16.0 + clRand() * 9.0;
    const cl = buildCloudCluster(1.2 + clRand() * 1.1, cloudMat, trackGeo);
    const basePos = [Math.cos(a) * dist, 7.5 + clRand() * 5.0, Math.sin(a) * dist];
    cl.position.set(...basePos);
    cl.rotation.y = clRand() * Math.PI * 2;
    z.add(cl);
    cloudEntries.push({ cl, basePos, ph: clRand() * Math.PI * 2 });
  }

  // Jagged glowing crimson fissures on the battlefield ground (organic segments, not straight stripes)
  const fissureMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe6242c, toneMapped: false }));
  for (const [fx, fz, rotY, len] of [[-2.2, -1.6, 0.5, 2.4], [2.4, -2.2, -0.7, 2.8], [-3.2, 2.1, 1.1, 2.0], [1.9, 1.4, -0.35, 1.9]]) {
    const fg = new THREE.Group();
    fg.position.set(fx, 0.015, fz);
    fg.rotation.y = rotY;
    for (let s = 0; s < 3; s++) {
      const seg = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(len / 3, 0.08)), fissureMat);
      seg.rotation.x = -Math.PI / 2;
      seg.rotation.z = (s % 2 === 0 ? 0.35 : -0.35);
      seg.position.set((s - 1) * (len / 3.4), 0, (s % 2) * 0.14);
      fg.add(seg);
    }
    z.add(fg);
  }

  // Broken stone fortress walls flanking Left and Right + shattered archway rear
  const wallLeft = new THREE.Group();
  wallLeft.position.set(-5.2, 0, -4.6);
  wallLeft.rotation.y = 0.28;
  addSolid(wallLeft, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.8, 3.2, 1.1, 2, 0.08)), wallMat)).position.set(0, 1.6, 0);
  addSolid(wallLeft, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.6, 1.4, 1.05, 2, 0.08)), wallMat)).position.set(-0.9, 3.7, 0);
  z.add(wallLeft);

  const wallRight = new THREE.Group();
  wallRight.position.set(5.4, 0, -4.8);
  wallRight.rotation.y = -0.32;
  addSolid(wallRight, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.0, 2.8, 1.1, 2, 0.08)), wallMat)).position.set(0, 1.4, 0);
  addSolid(wallRight, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.4, 1.6, 1.05, 2, 0.08)), wallMat)).position.set(1.1, 3.4, 0);
  z.add(wallRight);

  // Rear shattered archway behind battle.hero (z = -8.5)
  const arch = new THREE.Group();
  arch.position.set(-0.6, 0, -8.5);
  addSolid(arch, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.2, 4.4, 1.2, 2, 0.08)), wallMat)).position.set(-2.2, 2.2, 0);
  addSolid(arch, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.2, 3.6, 1.2, 2, 0.08)), wallMat)).position.set(2.2, 1.8, 0);
  addSolid(arch, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.4, 0.9, 1.15, 2, 0.08)), wallMat)).position.set(-0.7, 4.4, 0);
  z.add(arch);

  // Fallen column drums & jagged rubble clusters
  const col = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.48, 2.6, 10)), wallMat));
  col.rotation.z = Math.PI / 2;
  col.rotation.y = 0.42;
  col.position.set(2.8, 0.38, -2.6);

  const rbRand = rng('clover:battleRubble');
  for (let i = 0; i < 16; i++) {
    const a = rbRand() * Math.PI * 2;
    const dist = 2.6 + rbRand() * 9.0;
    const rx = Math.cos(a) * dist;
    const rz = Math.sin(a) * dist;
    if (Math.abs(rx) < 1.6 && rz > -1.2 && rz < 5.0) continue;
    const s = 0.35 + rbRand() * 0.75;
    const rk = addSolid(z, new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(s, 0)), rubbleMat));
    rk.position.set(rx, s * 0.42, rz);
    rk.rotation.set(rbRand() * 2, rbRand() * 3, rbRand() * 2);
    rk.scale.set(1.2, 0.75, 1.0);
  }

  // Embedded broken swords & spears in the battlefield
  for (const [sx, sz, rx, rz] of [[-2.4, -1.2, 0.25, -0.18], [2.5, 0.2, -0.15, 0.24], [-3.6, 1.5, 0.1, 0.32], [3.8, -3.2, -0.2, -0.18]]) {
    const sw = new THREE.Group();
    sw.position.set(sx, 0, sz);
    sw.rotation.set(rx, 0, rz);
    addSolid(sw, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 1.35, 0.03)), darkMetal)).position.y = 0.55;
    addSolid(sw, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.07, 0.07)), darkMetal)).position.y = 1.15;
    addSolid(sw, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.35, 6)), charredWood)).position.y = 1.34;
    z.add(sw);
  }

  // Tattered dark banner on snapped pole
  const banner = new THREE.Group();
  banner.position.set(-3.1, 0, -3.2);
  banner.rotation.z = -0.12;
  addSolid(banner, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 3.2, 8)), charredWood)).position.y = 1.6;
  addSolid(banner, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 1.4, 0.04)), bannerMat)).position.set(0.48, 2.4, 0);
  z.add(banner);

  // Charred dead trees flanking rear
  for (const [tx, tz, sc] of [[-7.2, -7.8, 1.1], [7.4, -7.2, 1.0]]) {
    const tr = new THREE.Group();
    tr.position.set(tx, 0, tz);
    tr.scale.setScalar(sc);
    addSolid(tr, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.45, 4.2, 7)), charredWood)).position.y = 2.1;
    const br1 = addSolid(tr, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.18, 2.2, 6)), charredWood));
    br1.position.set(-0.6, 3.4, 0);
    br1.rotation.z = 0.72;
    const br2 = addSolid(tr, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.16, 2.0, 6)), charredWood));
    br2.position.set(0.55, 3.1, 0.2);
    br2.rotation.z = -0.68;
    z.add(tr);
  }

  // Drifting glowing embers (pure function of time; freezes when `freeze` active)
  const emberCount = 72;
  const emberMesh = new THREE.InstancedMesh(
    trackGeo(new THREE.OctahedronGeometry(0.048, 0)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xff4422, toneMapped: false })),
    emberCount
  );
  emberMesh.frustumCulled = false;
  z.add(emberMesh);
  const emRand = rng('clover:battleEmbers');
  const embers = Array.from({ length: emberCount }, () => ({
    x: (emRand() - 0.5) * 14,
    y0: emRand() * 6.5,
    z: (emRand() - 0.5) * 14,
    sp: 0.7 + emRand() * 1.1,
    ph: emRand() * Math.PI * 2,
    s: 0.6 + emRand() * 0.9,
  }));
  const emDummy = new THREE.Object3D();

  function evalBattleTime(t) {
    for (let i = 0; i < emberCount; i++) {
      const e = embers[i];
      const py = (e.y0 + t * e.sp) % 6.5;
      emDummy.position.set(e.x + Math.sin(t * 1.4 + e.ph) * 0.35, py, e.z + Math.cos(t * 1.1 + e.ph) * 0.35);
      emDummy.rotation.set(t * 2 + e.ph, t * 1.5, 0);
      emDummy.scale.setScalar(e.s * (1 - py / 7.5));
      emDummy.updateMatrix();
      emberMesh.setMatrixAt(i, emDummy.matrix);
    }
    emberMesh.instanceMatrix.needsUpdate = true;

    for (const c of cloudEntries) {
      c.cl.position.set(c.basePos[0] + Math.sin(t * 0.35 + c.ph) * 0.8, c.basePos[1], c.basePos[2]);
    }
  }

  // Dedicated face fill light + crimson rim light
  const battleFill = new THREE.PointLight(0xffdec8, 18, 22, 1.0);
  battleFill.position.set(0.4, 2.3, 3.8);
  const battleCrimsonRim = new THREE.PointLight(0xff2838, 16, 18, 1.0);
  battleCrimsonRim.position.set(0, 2.1, -3.2);
  z.add(battleFill, battleCrimsonRim);

  let lastGlobalTSec = 0;
  updaters.push((tSec) => {
    lastGlobalTSec = tSec;
    evalBattleTime(tSec);
  });

  const freezeState = { active: false, tFreeze: Infinity };
  const battleProp = new THREE.Group();
  z.add(battleProp);
  battleProp.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      freezeState.active = false;
      freezeState.tFreeze = Infinity;
      return;
    }
    const fr = lastAnim(raw, 'freeze', tRel);
    if (fr) {
      const tFreeze = fr.t ?? 0;
      freezeState.active = true;
      freezeState.tFreeze = tFreeze;
      const tGlobalAtFreeze = lastGlobalTSec - (tRel - tFreeze);
      evalBattleTime(tGlobalAtFreeze);
    } else {
      freezeState.active = false;
      freezeState.tFreeze = Infinity;
    }
  };

  anchors['battle.hero'] = [ZONE_BATTLE[0], 0, 0];
  return { battleProp, freezeState };
}

// ============================================================================
// Zone 2: Hage Church (`[80, 0, 0]`) — Church, farmland, colossal skull + statue
// ============================================================================

function buildChurchZone(group, anchors, trackGeo, trackMat, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_CHURCH);
  group.add(z);

  buildZoneSkyDome(z, '#3c86de', '#92ccf4', '#86b868', trackGeo, trackMat);

  const groundMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeMottledGroundTex('clover:churchGround', '#588c3a', '#44722c', '#8e7448', 7, 7, disposables),
    roughness: 0.56,
    clearcoat: 0.2,
  }));
  const ground = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(29.7, 48)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  z.add(ground);

  const stoneMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeStoneWallTex('clover:churchStone', '#aba294', '#6d6558', 2, 2, disposables),
    roughness: 0.55,
    clearcoat: 0.25,
  }));
  const roofMat = gloss({ base: '#6e4c44', roughness: 0.48, clearcoat: 0.35 });
  const woodMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makePlankTex('clover:churchWood', '#6a4224', 'rgba(22,12,6,0.45)', 2, 2, disposables),
    roughness: 0.5,
    clearcoat: 0.3,
  }));
  const plasterMat = gloss({ base: '#e4dac4', roughness: 0.55, clearcoat: 0.2 });
  const hillMat = gloss({ base: '#467a34', roughness: 0.62, clearcoat: 0.16 });
  const barkMat = gloss({ base: '#5a3a22', roughness: 0.6, clearcoat: 0.2 });
  const leafMats = [
    gloss({ base: '#3d8834', roughness: 0.42, clearcoat: 0.45 }),
    gloss({ base: '#54a242', roughness: 0.40, clearcoat: 0.48 }),
    gloss({ base: '#2c6b28', roughness: 0.46, clearcoat: 0.42 }),
  ];

  // 360° rolling hills around perimeter inside r = 22..28.5 m
  buildHorizonRing(z, 26, 22.5, 28.2, 4.0, 7.5, hillMat, trackGeo, 'clover:churchHills');

  // Big green hillside behind the church holding the half-buried demon skull
  const skullHill = addSolid(z, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1, 16, 12)), hillMat));
  skullHill.scale.set(14.5, 5.2, 8.0);
  skullHill.position.set(0, 1.2, -19.5);

  // Colossal bleached-white demon skull + horns + small Wizard King statue on top
  const boneMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeBoneTex('clover:skullBone', disposables),
    roughness: 0.52,
    clearcoat: 0.28,
  }));
  const socketMat = gloss({ base: '#16141a', roughness: 0.85, clearcoat: 0.05 });
  const hornMat = gloss({ base: '#cdc4b2', roughness: 0.48, clearcoat: 0.32 });
  const skull = buildDemonSkull(boneMat, socketMat, hornMat, trackGeo);
  skull.position.set(0, 2.2, -17.5);
  z.add(skull);

  const statueMat = gloss({ base: '#9e9c96', roughness: 0.52, clearcoat: 0.28 });
  const statueOrbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe47a, toneMapped: false }));
  const miniStatue = buildWizardStatue(2.0, statueMat, statueOrbMat, trackGeo);
  miniStatue.position.set(0, 12.35, -18.1);
  z.add(miniStatue);

  // Hage Church at [0, 0, -4.6] (front doorway at z = -2.5)
  const church = new THREE.Group();
  church.position.set(0, 0, -4.6);
  z.add(church);

  // Stone doorstep + porch step
  addSolid(church, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.4, 0.22, 1.35, 1, 0.03)), stoneMat), false, true).position.set(0, 0.11, 2.55);
  // Main church nave
  addSolid(church, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.6, 3.2, 4.1, 2, 0.06)), stoneMat)).position.set(0, 1.6, 0);
  // Arched wooden front door + iron ring
  addSolid(church, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.15, 1.85, 0.14, 2, 0.04)), woodMat)).position.set(0, 1.12, 2.04);
  // Pitched roof
  const cRoofShape = new THREE.Shape();
  cRoofShape.moveTo(-2.75, 0);
  cRoofShape.lineTo(2.75, 0);
  cRoofShape.lineTo(0, 1.9);
  cRoofShape.closePath();
  const cRoofGeo = trackGeo(new THREE.ExtrudeGeometry(cRoofShape, { depth: 4.5, bevelEnabled: false }));
  cRoofGeo.translate(0, 0, -2.25);
  addSolid(church, new THREE.Mesh(cRoofGeo, roofMat)).position.set(0, 3.12, 0);

  // Bell tower + spire + cross
  addSolid(church, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.45, 2.4, 1.45, 2, 0.05)), stoneMat)).position.set(0, 4.4, -0.6);
  const spire = addSolid(church, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.05, 1.8, 4)), roofMat));
  spire.rotation.y = Math.PI / 4;
  spire.position.set(0, 6.45, -0.6);
  const crossMat = gloss({ base: '#d4b86a', metal: 0.7, roughness: 0.3 });
  addSolid(church, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.10, 0.75, 0.10)), crossMat)).position.set(0, 7.55, -0.6);
  addSolid(church, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.10, 0.10)), crossMat)).position.set(0, 7.68, -0.6);

  // Warm glowing church windows
  const winGlow = trackMat(new THREE.MeshBasicMaterial({ color: 0xffdf88, toneMapped: false }));
  for (const wx of [-1.45, 1.45]) {
    const w = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.55, 0.95, 0.08, 1, 0.02)), winGlow);
    w.position.set(wx, 1.75, 2.06);
    church.add(w);
  }

  // Organic stepping stones in yard (irregular ovals, never a long straight stripe)
  const stepRand = rng('clover:churchSteps');
  for (let i = 0; i < 6; i++) {
    const st = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32 + stepRand() * 0.14, 0.36 + stepRand() * 0.14, 0.06, 7)), stoneMat), false, true);
    st.position.set((stepRand() - 0.5) * 0.65, 0.03, -0.9 + i * 0.95);
    st.rotation.y = stepRand() * Math.PI;
  }

  // Rustic cottages + golden farm patches + wooden fences flanking the yard
  for (const [cx, cz, ry] of [[-9.8, -4.5, 0.35], [10.2, -4.0, -0.4]]) {
    const cot = new THREE.Group();
    cot.position.set(cx, 0, cz);
    cot.rotation.y = ry;
    addSolid(cot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.4, 2.2, 2.8, 2, 0.06)), plasterMat)).position.y = 1.1;
    const cr = addSolid(cot, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.6, 1.5, 4)), roofMat));
    cr.rotation.y = Math.PI / 4;
    cr.position.y = 2.95;
    addSolid(cot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.7, 1.3, 0.1, 1, 0.02)), woodMat)).position.set(0, 0.65, 1.41);
    z.add(cot);
  }

  const fieldMat = gloss({ base: '#d4a644', roughness: 0.72, clearcoat: 0.12 });
  for (const fx of [-8.2, 8.4]) {
    const plot = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.8, 0.14, 6.2, 2, 0.04)), fieldMat), false, true);
    plot.position.set(fx, 0.07, 1.6);
    // Wooden rail fence along inner edge
    const fenceX = fx > 0 ? fx - 2.6 : fx + 2.6;
    for (let pz = -1.2; pz <= 4.4; pz += 1.4) {
      addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 0.85, 6)), woodMat)).position.set(fenceX, 0.42, pz);
    }
    addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 5.8)), woodMat)).position.set(fenceX, 0.68, 1.6);
    addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 5.8)), woodMat)).position.set(fenceX, 0.36, 1.6);
  }

  // Round glossy village trees around yard & perimeter
  const tRand = rng('clover:churchTrees');
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + (tRand() - 0.5) * 0.18;
    const r = 11.5 + tRand() * 9.5;
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    if (Math.abs(tx) < 5.5 && tz > -2.5) continue;
    if (Math.abs(tx) < 7.5 && tz < -10.5) continue; // keep demon skull clear!
    const tree = buildRoundTree(4.6 + tRand() * 2.2, 0.34 + tRand() * 0.12, leafMats, barkMat, trackGeo, `clover:chTr:${i}`);
    tree.position.set(tx, 0, tz);
    z.add(tree);
  }

  // Fluffy clouds in Hage sky
  const cloudMat = gloss({ base: '#faf8f2', roughness: 0.45, clearcoat: 0.25 });
  for (const [cx, cy, cz, sc] of [[-12, 14, -18, 1.3], [13, 15, -16, 1.2], [-15, 13, 6, 1.1], [15, 14, 4, 1.15]]) {
    const cl = buildCloudCluster(sc, cloudMat, trackGeo);
    cl.position.set(cx, cy, cz);
    z.add(cl);
  }

  // Prop `babybasket` on doorstep: wicker basket + two swaddled babies (ash-blond & black hair tufts)
  const babybasket = new THREE.Group();
  babybasket.position.set(ZONE_CHURCH[0] + 0.58, 0.22, -1.78);
  group.add(babybasket);
  const wickerMat = gloss({ base: '#b58442', roughness: 0.55, clearcoat: 0.25 });
  const clothMat = gloss({ base: '#f5efe2', roughness: 0.65, clearcoat: 0.1 });
  const babySkin = gloss({ base: '#fbf7ee', roughness: 0.45 });
  const babyEyeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x1a1a1a }));
  const astaTuftMat = gloss({ base: '#c9c7bd', roughness: 0.5 });
  const yunoTuftMat = gloss({ base: '#191a20', roughness: 0.5 });

  addSolid(babybasket, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.66, 0.26, 0.44, 2, 0.08)), wickerMat)).position.y = 0.13;
  addSolid(babybasket, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.58, 0.10, 0.36, 2, 0.04)), clothMat)).position.y = 0.22;
  for (const [bx, hairMat] of [[-0.14, astaTuftMat], [0.14, yunoTuftMat]]) {
    addSolid(babybasket, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 10, 8)), babySkin)).position.set(bx, 0.30, 0.02);
    const tuft = addSolid(babybasket, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.10, 6)), hairMat));
    tuft.position.set(bx, 0.40, 0.02);
    for (const ex of [-0.032, 0.032]) { // dot eyes so the babies read as babies, not cream
      addSolid(babybasket, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 6, 5)), babyEyeMat)).position.set(bx + ex, 0.315, 0.108);
    }
    const mouth = addSolid(babybasket, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.02, 0.006, 4, 8, Math.PI)), babyEyeMat));
    mouth.position.set(bx, 0.282, 0.11); mouth.rotation.z = Math.PI;
  }

  babybasket.userData.applyAnim = (list) => {
    babybasket.visible = !isHidden(sortAnims(list));
  };

  anchors['church.door'] = [ZONE_CHURCH[0], 0.22, -1.95]; // on the step in front of the door slab (front face z -2.49); -2.5 buried the actor in the door
  anchors['church.step'] = [ZONE_CHURCH[0] - 0.55, 0.22, -1.75];
  anchors['church.yard'] = [ZONE_CHURCH[0], 0.0, 1.5];
  return babybasket;
}

// ============================================================================
// Zone 3: Grimoire Tower (`[160, 0, 0]`) — Round stone hall, shelves, grimoires
// ============================================================================

function buildTowerZone(group, anchors, trackGeo, trackMat, updaters, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_TOWER);
  group.add(z);

  const stoneMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeStoneWallTex('clover:towerStone', '#6e6c78', '#3c3a44', 6, 4, disposables),
    roughness: 0.58,
    clearcoat: 0.22,
  }));
  const floorMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeMottledGroundTex('clover:towerFloor', '#565864', '#40424c', '#74727c', 5, 5, disposables),
    roughness: 0.42,
    clearcoat: 0.35,
  }));
  const shelfWood = trackMat(new THREE.MeshPhysicalMaterial({
    map: makePlankTex('clover:towerWood', '#5e3c22', 'rgba(20,10,4,0.45)', 3, 2, disposables),
    roughness: 0.48,
    clearcoat: 0.3,
  }));
  const trimStone = gloss({ base: '#8c8678', roughness: 0.52, clearcoat: 0.28 });
  const ironMat = gloss({ base: '#252830', metal: 0.8, roughness: 0.32 });
  const goldMat = gloss({ base: '#f0c43c', metal: 0.85, roughness: 0.22 });

  // Enclosed tall round stone hall (r = 12.2 m, height = 14.5 m, domed ceiling)
  const floor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(12.4, 40)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  z.add(floor);

  // Subtle raised central stone medallion (top y = 0.01 so standing feet stay clean)
  const dais = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.4, 4.6, 0.04, 32)), trimStone), false, true);
  dais.position.set(0, -0.01, 0.2);

  const wallMat = stoneMat.clone();
  wallMat.side = THREE.BackSide;
  trackMat(wallMat);
  const hallWall = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(12.2, 12.2, 14.5, 32, 1, true)), wallMat);
  hallWall.position.y = 7.25;
  z.add(hallWall);

  const domeMat = trimStone;
  const ceiling = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(12.3, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), trackMat(new THREE.MeshPhysicalMaterial({ color: 0x4b4854, roughness: 0.7, side: THREE.BackSide })));
  ceiling.position.y = 11.5;
  z.add(ceiling);

  // 8 Stone pilasters, upper arched windows, light shafts & 3 tiers of curved bookshelves
  const winGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe8a6, toneMapped: false }));
  const shaftMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xfff0be,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  }));

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * 11.8;
    const pz = Math.sin(a) * 11.8;
    const pil = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.9, 13.5, 0.9, 1, 0.06)), trimStone));
    pil.position.set(px, 6.75, pz);
    pil.rotation.y = -a;

    // High lancet windows on back/side bays (not directly behind camera)
    if (Math.sin(a) < 0.35) {
      const wa = a + Math.PI / 8;
      const wx = Math.cos(wa) * 11.95;
      const wz = Math.sin(wa) * 11.95;
      const win = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.4, 3.8, 0.14, 1, 0.04)), winGlowMat);
      win.position.set(wx, 8.8, wz);
      win.rotation.y = -wa + Math.PI / 2;
      z.add(win);

      if (i % 2 === 0) {
        const ray = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 1.65, 11.5, 14, 1, true)), shaftMat);
        ray.position.set(wx * 0.55, 5.2, wz * 0.55);
        ray.rotation.set(0.28 * Math.sin(wa), 0, -0.35 * Math.cos(wa));
        z.add(ray);
      }
    }
  }

  // Stone ledges & stacked wooden shelves with colorful books along back half (z < 5)
  const bookCols = ['#8a2e2e', '#2a5a8e', '#327646', '#6c3e82', '#9c6e2c', '#4a4c56'];
  const bookMats = bookCols.map((c) => gloss({ base: c, roughness: 0.45, clearcoat: 0.3 }));
  const bkRand = rng('clover:towerBooks');
  const shelfArc = new THREE.Group();
  z.add(shelfArc);
  for (const sy of [1.4, 3.2, 5.0]) {
    const ledge = addSolid(shelfArc, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(11.4, 0.32, 6, 36)), trimStone));
    ledge.rotation.x = Math.PI / 2;
    ledge.position.y = sy;

    for (let b = 0; b < 42; b++) {
      const ba = Math.PI * 0.12 + (b / 41) * Math.PI * 0.76 + Math.PI; // back semicircle
      const bx = Math.cos(ba) * 11.25;
      const bz = Math.sin(ba) * 11.25;
      const bh = 0.42 + bkRand() * 0.25;
      const bk = addSolid(shelfArc, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, bh, 0.34)), bookMats[b % bookMats.length]));
      bk.position.set(bx, sy + 0.28 + bh * 0.5, bz);
      bk.rotation.y = -ba + Math.PI / 2;
    }
  }

  // Central ornate pedestal / lectern + two hanging iron chandeliers
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.58, 1.35, 10)), trimStone)).position.set(0, 0.67, -4.6);
  for (const cx of [-3.4, 3.4]) {
    const ch = new THREE.Group();
    ch.position.set(cx, 8.8, -2.5);
    addSolid(ch, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 3.5, 6)), ironMat)).position.y = 1.75;
    addSolid(ch, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.95, 0.06, 6, 18)), ironMat)).rotation.x = Math.PI / 2;
    for (let c = 0; c < 6; c++) {
      const ca = (c / 6) * Math.PI * 2;
      const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), winGlowMat);
      orb.position.set(Math.cos(ca) * 0.95, 0.16, Math.sin(ca) * 0.95);
      ch.add(orb);
    }
    z.add(ch);
  }

  // Dedicated warm chamber lights so tower.a..d read cleanly
  const towerFill = new THREE.PointLight(0xffedd0, 22, 26, 0.9);
  towerFill.position.set(0, 3.2, 4.5);
  const towerHigh = new THREE.PointLight(0xffe09c, 18, 26, 0.9);
  towerHigh.position.set(0, 8.2, -1.5);
  z.add(towerFill, towerHigh);

  // Prop `grimoires`: cloud of floating books high up + glowing gold 4-leaf book
  const grimoires = new THREE.Group();
  grimoires.position.set(...ZONE_TOWER);
  group.add(grimoires);

  const gRand = rng('clover:grimoiresCloud');
  const floatingBooks = [];
  const bookTargets = [
    [-1.65, 1.15, 0.72], // tower.a
    [0.55, 1.15, 0.72],  // tower.c
    [-3.1, 1.4, -2.2],
    [3.2, 1.35, -2.0],
    [-2.4, 1.25, -0.8],
    [2.6, 1.25, -0.9],
  ];

  function makeBookMesh(coverMat, pageMat, emblemMat = null) {
    const bg = new THREE.Group();
    addSolid(bg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.36, 0.48, 0.10, 1, 0.015)), coverMat));
    addSolid(bg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.32, 0.44, 0.08, 1, 0.01)), pageMat)).position.x = 0.02;
    if (emblemMat) {
      const emb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.08, 0)), emblemMat);
      emb.scale.set(1, 1, 0.3);
      emb.position.set(0, 0.02, 0.06);
      bg.add(emb);
    }
    return bg;
  }

  const pageMat = gloss({ base: '#f6eedc', roughness: 0.55 });
  for (let i = 0; i < 20; i++) {
    const bm = makeBookMesh(bookMats[i % bookMats.length], pageMat, goldMat);
    const startPos = [
      (gRand() - 0.5) * 7.2,
      4.5 + gRand() * 2.5,
      -3.2 + gRand() * 4.8,
    ];
    const dest = i < bookTargets.length ? bookTargets[i] : [startPos[0] * 0.75, 2.1 + gRand() * 1.4, startPos[2]];
    bm.position.set(...startPos);
    grimoires.add(bm);
    floatingBooks.push({
      mesh: bm,
      startPos,
      dest,
      delayFrac: (i / 20) * 0.55,
      ph: gRand() * Math.PI * 2,
      rotSp: 0.8 + gRand() * 0.8,
    });
  }

  // Radiant glowing gold 4-leaf grimoire (sinks last toward `tower.b` [-0.55, 1.15, 0.72])
  const goldBookCover = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0xffd24a,
    emissive: 0xffb824,
    emissiveIntensity: 1.4,
    roughness: 0.25,
    metalness: 0.6,
  }));
  const emeraldClover = trackMat(new THREE.MeshBasicMaterial({ color: 0x52ff8c, toneMapped: false }));
  const fourLeafBook = makeBookMesh(goldBookCover, pageMat, emeraldClover);
  const goldHalo = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.45, 12, 10)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffe478, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }))
  );
  fourLeafBook.add(goldHalo);
  const goldLight = new THREE.PointLight(0xffd24a, 10, 7, 1.2);
  fourLeafBook.add(goldLight);
  grimoires.add(fourLeafBook);

  const goldStart = [-0.55, 6.2, -1.6];
  const goldEnd = [-0.55, 1.15, 0.72]; // right at tower.b raised hands!

  grimoires.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      grimoires.visible = false;
      return;
    }
    grimoires.visible = true;

    const dsc = lastAnim(raw, 'descend', tRel);
    const t0 = dsc ? (dsc.t ?? 0) : Infinity;
    const dur = dsc ? Math.max(0.2, dsc.dur ?? 1.6) : 1.6;
    const dt = dsc ? Math.max(0, tRel - t0) : 0;

    for (const b of floatingBooks) {
      const localU = dsc ? clamp((dt / dur - b.delayFrac) / 0.45, 0, 1) : 0;
      const k = ease.inOutSine(localU);
      const hover = Math.sin(tRel * 2.1 + b.ph) * (1 - k * 0.7) * 0.16;
      b.mesh.position.set(
        lerp(b.startPos[0], b.dest[0], k),
        lerp(b.startPos[1], b.dest[1], k) + hover,
        lerp(b.startPos[2], b.dest[2], k)
      );
      b.mesh.rotation.set(0.25 * (1 - k), Math.sin(tRel * b.rotSp + b.ph) * 0.4 * (1 - k * 0.6), 0);
    }

    // Four-leaf gold book sinks last
    const goldU = dsc ? clamp((dt / dur - 0.42) / 0.58, 0, 1) : 0;
    const gk = ease.inOutCubic(goldU);
    fourLeafBook.position.set(
      lerp(goldStart[0], goldEnd[0], gk),
      lerp(goldStart[1], goldEnd[1], gk) + Math.sin(tRel * 2.4) * 0.08 * (1 - gk * 0.5),
      lerp(goldStart[2], goldEnd[2], gk)
    );
    fourLeafBook.rotation.set(0.18 * (1 - gk), Math.sin(tRel * 1.4) * 0.25, 0);
    goldHalo.scale.setScalar(0.95 + 0.2 * Math.sin(tRel * 5.0));
  };

  anchors['tower.a'] = [ZONE_TOWER[0] - 1.65, 0, 0.5];
  anchors['tower.b'] = [ZONE_TOWER[0] - 0.55, 0, 0.5];
  anchors['tower.c'] = [ZONE_TOWER[0] + 0.55, 0, 0.5];
  anchors['tower.d'] = [ZONE_TOWER[0] + 1.65, 0, 0.5];
  return grimoires;
}

// ============================================================================
// Zone 4: Ruins at Night (`[240, 0, 0]`) — Moon, crumbling walls, chains, fivebook
// ============================================================================

function buildRuinsZone(group, anchors, trackGeo, trackMat, updaters, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_RUINS);
  group.add(z);

  buildZoneSkyDome(z, '#0d0924', '#2d1c58', '#141932', trackGeo, trackMat);

  // Big luminous full moon high in the purple sky
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-4.2, 11.2, -21.5);
  z.add(moonGroup);
  const moonDisc = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.8, 18, 14)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xf4f0dc, toneMapped: false }))
  );
  const moonHalo = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(3.9, 18, 14)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x9c88e8, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }))
  );
  moonGroup.add(moonDisc, moonHalo);

  const groundMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeMottledGroundTex('clover:ruinsGround', '#263a30', '#1c2b24', '#4a4e5c', 6, 6, disposables),
    roughness: 0.62,
    clearcoat: 0.15,
  }));
  const ground = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(29.7, 48)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  z.add(ground);

  const wallMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeStoneWallTex('clover:ruinsWall', '#5c586e', '#262434', 2, 2, disposables),
    roughness: 0.65,
    clearcoat: 0.18,
  }));
  const hillMat = gloss({ base: '#1a192e', roughness: 0.8, clearcoat: 0.08 });
  const barkMat = gloss({ base: '#2c2224', roughness: 0.7, clearcoat: 0.1 });
  const pineMats = [
    gloss({ base: '#1c3b32', roughness: 0.55, clearcoat: 0.22 }),
    gloss({ base: '#264d40', roughness: 0.52, clearcoat: 0.24 }),
  ];

  // 360° perimeter hills & cypress trees inside r = 22..28.5 m
  buildHorizonRing(z, 26, 22.5, 28.2, 4.5, 8.0, hillMat, trackGeo, 'clover:ruinsHills');

  const trRand = rng('clover:ruinsTrees');
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + (trRand() - 0.5) * 0.16;
    const r = 10.5 + trRand() * 11.0;
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    if (Math.abs(tx) < 5.0 && tz > -2.5) continue;
    const tree = buildRoundTree(4.8 + trRand() * 2.6, 0.34, pineMats, barkMat, trackGeo, `clover:ruTr:${i}`);
    tree.position.set(tx, 0, tz);
    z.add(tree);
  }

  // Crumbling stone walls Left, Right & rear broken archway + tower silhouette
  const lw = new THREE.Group();
  lw.position.set(-5.2, 0, -3.6);
  lw.rotation.y = 0.24;
  addSolid(lw, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.6, 3.0, 0.9, 2, 0.06)), wallMat)).position.y = 1.5;
  addSolid(lw, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.5, 1.3, 0.85, 2, 0.06)), wallMat)).position.set(-0.9, 3.5, 0);
  z.add(lw);

  const rw = new THREE.Group();
  rw.position.set(5.3, 0, -3.4);
  rw.rotation.y = -0.26;
  addSolid(rw, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.8, 2.6, 0.9, 2, 0.06)), wallMat)).position.y = 1.3;
  addSolid(rw, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.3, 1.5, 0.85, 2, 0.06)), wallMat)).position.set(1.0, 3.2, 0);
  z.add(rw);

  // Rear crumbling arch + distant grimoire tower silhouette
  addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.1, 4.2, 1.1, 2, 0.06)), wallMat)).position.set(-2.4, 2.1, -6.8);
  addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.1, 3.8, 1.1, 2, 0.06)), wallMat)).position.set(2.4, 1.9, -6.8);
  addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.8, 0.8, 1.0, 2, 0.06)), wallMat)).position.set(0.2, 4.2, -6.8);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.9, 10.5, 14)), hillMat)).position.set(6.8, 5.2, -18.5);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.0, 3.5, 14)), hillMat)).position.set(6.8, 12.1, -18.5);

  // Fallen column & mossy rubble stones
  const fallen = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.45, 2.4, 10)), wallMat));
  fallen.rotation.z = Math.PI / 2;
  fallen.rotation.y = -0.35;
  fallen.position.set(-3.1, 0.36, -1.8);
  for (const [rx, rz, rs] of [[3.0, 1.2, 0.55], [-2.8, 2.0, 0.48], [2.4, -2.5, 0.65], [-1.2, -4.4, 0.52]]) {
    const rk = addSolid(z, new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(rs, 0)), wallMat));
    rk.position.set(rx, rs * 0.4, rz);
    rk.scale.set(1.2, 0.72, 1.0);
  }

  // Night fireflies / violet mana motes
  const moteCount = 30;
  const moteMesh = new THREE.InstancedMesh(
    trackGeo(new THREE.SphereGeometry(0.04, 6, 6)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xb88cff, toneMapped: false })),
    moteCount
  );
  moteMesh.frustumCulled = false;
  z.add(moteMesh);
  const mtRand = rng('clover:ruinsMotes');
  const motes = Array.from({ length: moteCount }, () => ({
    x: (mtRand() - 0.5) * 12,
    y: 0.5 + mtRand() * 3.0,
    z: -4 + mtRand() * 8,
    ph: mtRand() * Math.PI * 2,
  }));
  const mtDummy = new THREE.Object3D();
  updaters.push((tSec) => {
    for (let i = 0; i < moteCount; i++) {
      const m = motes[i];
      mtDummy.position.set(m.x + Math.sin(tSec * 1.2 + m.ph) * 0.4, m.y + Math.cos(tSec * 1.6 + m.ph) * 0.25, m.z);
      mtDummy.scale.setScalar(0.65 + 0.4 * Math.sin(tSec * 3.8 + m.ph));
      mtDummy.updateMatrix();
      moteMesh.setMatrixAt(i, mtDummy.matrix);
    }
    moteMesh.instanceMatrix.needsUpdate = true;
  });

  // Dedicated moonlight + front face fill light for dark ruins zone
  const ruinsFill = new THREE.PointLight(0xd8d0ff, 18, 24, 1.0);
  ruinsFill.position.set(0, 2.4, 4.6);
  const ruinsMoonLight = new THREE.PointLight(0x9a88ff, 14, 28, 1.0);
  ruinsMoonLight.position.set(-2.5, 6.5, -5.0);
  z.add(ruinsFill, ruinsMoonLight);

  // Prop `chains`: glowing purple magic chains (`bind { t, from, to }`, `shatter { t }`)
  const chains = new THREE.Group();
  chains.visible = false;
  group.add(chains);
  const chainMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x9032ff,
    emissive: 0xa848ff,
    emissiveIntensity: 1.8,
    roughness: 0.25,
    metalness: 0.4,
  }));
  const chainLinkGeo = trackGeo(new THREE.TorusGeometry(0.11, 0.032, 6, 12));
  const streamLinks = [];
  for (let i = 0; i < 18; i++) {
    const lk = new THREE.Mesh(chainLinkGeo, chainMat);
    chains.add(lk);
    streamLinks.push(lk);
  }
  const wrapRings = [];
  for (let i = 0; i < 4; i++) {
    const wr = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.38, 0.045, 8, 20)), chainMat);
    chains.add(wr);
    wrapRings.push(wr);
  }
  const shardCount = 24;
  const shardMesh = new THREE.InstancedMesh(trackGeo(new THREE.OctahedronGeometry(0.08, 0)), chainMat, shardCount);
  shardMesh.frustumCulled = false;
  shardMesh.visible = false;
  chains.add(shardMesh);
  const shRand = rng('clover:chainShards');
  const shards = Array.from({ length: shardCount }, () => ({
    vx: (shRand() - 0.5) * 4.2,
    vy: 1.0 + shRand() * 3.0,
    vz: (shRand() - 0.5) * 4.2,
    rx: 4 + shRand() * 6,
    s: 0.6 + shRand() * 0.8,
  }));
  const shDummy = new THREE.Object3D();

  anchors['ruins.thief'] = [ZONE_RUINS[0] - 1.8, 0, -0.8];
  anchors['ruins.yuno'] = [ZONE_RUINS[0] + 1.5, 0, -0.4];
  anchors['ruins.asta'] = [ZONE_RUINS[0] - 0.2, 0, 1.2];
  anchors['ruins.down'] = [ZONE_RUINS[0] - 0.4, 0, 0.9];

  chains.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      chains.visible = false;
      return;
    }
    const active = lastNonHidden(raw, tRel);
    if (!active) {
      chains.visible = false;
      return;
    }
    const bd = lastAnim(raw, 'bind', tRel);
    const sh = lastAnim(raw, 'shatter', tRel);
    const fromBase = resolvePos(bd?.from, anchors, anchors['ruins.thief']);
    const toBase = resolvePos(bd?.to, anchors, anchors['ruins.yuno']);
    const from = [fromBase[0], fromBase[1] + 0.9, fromBase[2]];
    const to = [toBase[0], toBase[1] + 0.85, toBase[2]];

    if (active.do === 'shatter' && sh) {
      const dt = Math.max(0, tRel - (sh.t ?? 0));
      if (dt > 0.8) {
        chains.visible = false;
        return;
      }
      chains.visible = true;
      for (const lk of streamLinks) lk.visible = false;
      for (const wr of wrapRings) wr.visible = false;
      shardMesh.visible = true;
      const fade = clamp(1 - dt / 0.8, 0, 1);
      for (let i = 0; i < shardCount; i++) {
        const p = shards[i];
        shDummy.position.set(to[0] + p.vx * dt, Math.max(0.05, to[1] + p.vy * dt - 4.5 * dt * dt), to[2] + p.vz * dt);
        shDummy.rotation.set(dt * p.rx, dt * p.rx * 0.7, i);
        shDummy.scale.setScalar(p.s * fade);
        shDummy.updateMatrix();
        shardMesh.setMatrixAt(i, shDummy.matrix);
      }
      shardMesh.instanceMatrix.needsUpdate = true;
    } else if (bd) {
      chains.visible = true;
      shardMesh.visible = false;
      const dt = Math.max(0, tRel - (bd.t ?? 0));
      const reach = ease.outCubic(clamp(dt / 0.35, 0, 1));
      streamLinks.forEach((lk, i) => {
        const u = (i / (streamLinks.length - 1)) * reach;
        lk.visible = true;
        lk.position.set(
          lerp(from[0], to[0], u),
          lerp(from[1], to[1], u) + Math.sin(u * Math.PI * 2 + tRel * 8) * 0.08,
          lerp(from[2], to[2], u)
        );
        lk.rotation.set(i * 0.5, tRel * 4, (i % 2) * Math.PI / 2);
      });
      const coil = clamp((dt - 0.2) / 0.25, 0, 1);
      wrapRings.forEach((wr, i) => {
        wr.visible = coil > 0.01;
        wr.position.set(to[0], to[1] - 0.3 + i * 0.22, to[2]);
        wr.rotation.set(Math.PI / 2 + (i % 2 === 0 ? 0.25 : -0.25), 0, tRel * 2 + i);
        wr.scale.setScalar(lerp(1.5, 1.0, coil));
      });
    } else {
      chains.visible = false;
    }
  };

  // Prop `fivebook`: tattered black grimoire (`drop { t, dur, to }`, `open { t }`)
  const fivebook = new THREE.Group();
  fivebook.visible = false;
  group.add(fivebook);

  const blackCoverMat = gloss({ base: '#1a1a20', roughness: 0.6, clearcoat: 0.25, emissive: '#6e0e18', emissiveIntensity: 0.45 });
  const darkPageMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0xc2b8aa, emissive: 0x991828, emissiveIntensity: 0.55, roughness: 0.6 }));
  const crimsonGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff2238, toneMapped: false }));

  const leftLeaf = new THREE.Group();
  const rightLeaf = new THREE.Group();
  fivebook.add(leftLeaf, rightLeaf);
  addSolid(leftLeaf, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.24, 0.44, 0.04, 1, 0.01)), blackCoverMat)).position.set(-0.12, 0, -0.02);
  addSolid(leftLeaf, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.21, 0.40, 0.03, 1, 0.01)), darkPageMat)).position.set(-0.11, 0, 0.015);
  addSolid(rightLeaf, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.24, 0.44, 0.04, 1, 0.01)), blackCoverMat)).position.set(0.12, 0, -0.02);
  addSolid(rightLeaf, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.21, 0.40, 0.03, 1, 0.01)), darkPageMat)).position.set(0.11, 0, 0.015);

  // Five-leaf emblem on front cover
  const cloverEmblem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.06, 0)), crimsonGlowMat);
  cloverEmblem.scale.set(1, 1, 0.35);
  cloverEmblem.position.set(0.12, 0.02, -0.05);
  rightLeaf.add(cloverEmblem);

  // Sword hilt rising out when `open`
  const risingHilt = new THREE.Group();
  risingHilt.visible = false;
  fivebook.add(risingHilt);
  const hiltBlack = gloss({ base: '#121216', roughness: 0.35, clearcoat: 0.5, emissive: '#a81422', emissiveIntensity: 0.5 });
  addSolid(risingHilt, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.14, 0.28, 0.04, 1, 0.01)), hiltBlack)).position.y = 0.06;
  addSolid(risingHilt, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.42, 0.07, 0.07, 1, 0.015)), hiltBlack)).position.y = 0.22;
  addSolid(risingHilt, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 8)), hiltBlack)).position.y = 0.40;
  addSolid(risingHilt, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 6)), crimsonGlowMat)).position.y = 0.58;

  const bookAura = new THREE.PointLight(0xd9182c, 8, 5, 1.2);
  fivebook.add(bookAura);

  fivebook.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      fivebook.visible = false;
      return;
    }
    const dr = lastAnim(raw, 'drop', tRel);
    const op = lastAnim(raw, 'open', tRel);
    if (!dr && !op) {
      fivebook.visible = false;
      return;
    }
    fivebook.visible = true;
    const defaultTo = [anchors['ruins.asta'][0] + 0.65, 0.95, anchors['ruins.asta'][2] + 0.25];
    const toPos = resolvePos((op?.to || dr?.to), anchors, defaultTo);
    const startY = toPos[1] + 7.5;

    let pos = [...toPos];
    let spinY = 0;
    if (dr) {
      const dur = Math.max(0.1, dr.dur ?? 0.6);
      const u = clamp((tRel - (dr.t ?? 0)) / dur, 0, 1);
      const k = ease.outCubic(u);
      pos = [toPos[0], lerp(startY, toPos[1], k), toPos[2]];
      spinY = (1 - k) * Math.PI * 2;
    }

    fivebook.position.set(pos[0], pos[1] + Math.sin(tRel * 3.0) * 0.04, pos[2]);
    fivebook.rotation.set(0.25, spinY, 0);

    if (op) {
      const dt = Math.max(0, tRel - (op.t ?? 0));
      const ok = ease.outBack(clamp(dt / 0.35, 0, 1));
      leftLeaf.rotation.y = lerp(Math.PI * 0.45, -0.35, ok);
      rightLeaf.rotation.y = lerp(-Math.PI * 0.45, 0.35, ok);
      risingHilt.visible = true;
      risingHilt.position.set(0, lerp(-0.15, 0.25, ok), 0.06);
      bookAura.intensity = 14;
    } else {
      leftLeaf.rotation.y = Math.PI * 0.46;
      rightLeaf.rotation.y = -Math.PI * 0.46;
      risingHilt.visible = false;
      bookAura.intensity = 7;
    }
  };

  return { chains, fivebook };
}

// ============================================================================
// Zone 5: Exam Arena (`[320, 0, 0]`) — Sand coliseum, crowd, 9 banners, balcony, broomprop
// ============================================================================

function buildArenaZone(group, anchors, trackGeo, trackMat, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_ARENA);
  group.add(z);

  buildZoneSkyDome(z, '#3e88de', '#8ecaf4', '#d8c298', trackGeo, trackMat);

  const sandMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeMottledGroundTex('clover:arenaSand', '#d6b67c', '#bf9b60', '#967642', 6, 6, disposables),
    roughness: 0.62,
    clearcoat: 0.12,
  }));
  const sandFloor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(29.7, 48)), sandMat);
  sandFloor.rotation.x = -Math.PI / 2;
  sandFloor.receiveShadow = true;
  z.add(sandFloor);

  const stoneMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeStoneWallTex('clover:arenaStone', '#c9beaa', '#847864', 4, 2, disposables),
    roughness: 0.55,
    clearcoat: 0.25,
  }));
  const trimStone = gloss({ base: '#dcd2be', roughness: 0.48, clearcoat: 0.3 });
  const darkWood = gloss({ base: '#5a3a22', roughness: 0.55, clearcoat: 0.25 });

  // Coliseum tiered stands (r = 12..19.5 m, open inside so camera at z=10.2 is clear)
  for (const [rIn, rOut, yPos, h] of [[11.8, 14.0, 0.8, 1.6], [14.0, 16.5, 2.2, 1.8], [16.5, 19.2, 3.8, 2.0]]) {
    const tier = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rOut, rOut, h, 36, 1, true)), stoneMat), false, true);
    tier.position.y = yPos;
    const lip = addSolid(z, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(rIn, 0.32, 6, 36)), trimStone), false, true);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = yPos + h * 0.5;
  }

  // Outer coliseum upper colonnade ring (r = 19.5..22.5 m)
  const colWall = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(20.5, 20.5, 8.0, 36, 1, true)), stoneMat), false, true);
  colWall.material = stoneMat.clone();
  colWall.material.side = THREE.BackSide;
  trackMat(colWall.material);
  colWall.position.y = 4.0;

  // Crowded stands: 140 instanced blocky spectators around the tiers
  const crowdCount = 140;
  const crowdGeo = trackGeo(new RoundedBoxGeometry(0.42, 0.72, 0.32, 1, 0.06));
  const crowdMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 }));
  const crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, crowdCount);
  const cDummy = new THREE.Object3D();
  const cCol = new THREE.Color();
  const cPal = [0x3b68a8, 0xb84038, 0xd8a83c, 0x488c4a, 0x7a4c94, 0xc97438, 0x5c6876];
  const crRand = rng('clover:arenaCrowd');
  for (let i = 0; i < crowdCount; i++) {
    const a = (i / crowdCount) * Math.PI * 2 + (crRand() - 0.5) * 0.05;
    const tier = i % 3;
    const r = 12.6 + tier * 2.4 + (crRand() - 0.5) * 0.5;
    const cy = 1.9 + tier * 1.45;
    cDummy.position.set(Math.cos(a) * r, cy, Math.sin(a) * r);
    cDummy.rotation.y = -a + Math.PI / 2;
    cDummy.scale.setScalar(0.85 + crRand() * 0.25);
    cDummy.updateMatrix();
    crowdMesh.setMatrixAt(i, cDummy.matrix);
    cCol.setHex(cPal[i % cPal.length]);
    crowdMesh.setColorAt(i, cCol);
  }
  crowdMesh.instanceMatrix.needsUpdate = true;
  if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
  z.add(crowdMesh);

  // Raised stone balcony at the back (`z = -7.2`, floor `y = 4.2`) for the captains
  const balcony = new THREE.Group();
  balcony.position.set(0, 0, -7.2);
  z.add(balcony);
  addSolid(balcony, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(6.6, 4.2, 2.8, 2, 0.08)), stoneMat), false, true).position.set(0, 2.1, -0.4);
  // Low front parapet (`y = 4.2..4.55`) so captains' faces & upper chests remain clear
  addSolid(balcony, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(6.6, 0.35, 0.24, 1, 0.04)), trimStone)).position.set(0, 4.37, 0.9);
  for (const px of [-3.0, -1.0, 1.0, 3.0]) {
    addSolid(balcony, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.28, 0.45, 0.28, 1, 0.03)), trimStone)).position.set(px, 4.42, 0.9);
  }

  // Nine squad banners in nine distinct colors (NO logos)
  const bannerColors = ['#e0b432', '#c8322e', '#2e68b8', '#2e8c48', '#7c3ea8', '#2ca0b8', '#d86c34', '#d8dce2', '#262830'];
  for (let i = 0; i < 9; i++) {
    const off = i - 4;
    const onBalcony = Math.abs(off) <= 2;
    const bx = onBalcony ? off * 1.35 : off * 1.55;
    const by = onBalcony ? 3.95 : 4.55;
    const bz = onBalcony ? -6.12 : -7.6 + Math.abs(off) * 0.8;
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    addSolid(bg, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 6)), darkWood)).rotation.z = Math.PI / 2;
    addSolid(bg, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 2.0, 0.06)), gloss({ base: bannerColors[i], roughness: 0.45, clearcoat: 0.3 }))).position.y = -1.0;
    z.add(bg);
  }

  // Arena side weapon racks & training dummies + distant city spires beyond coliseum
  for (const sx of [-5.2, 5.2]) {
    const rack = new THREE.Group();
    rack.position.set(sx, 0, -2.5);
    addSolid(rack, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.4, 0.14, 0.5, 1, 0.02)), darkWood)).position.y = 0.7;
    addSolid(rack, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.32, 1.3, 8)), gloss({ base: '#c49e58', roughness: 0.7 }))).position.set(sx > 0 ? -0.9 : 0.9, 0.65, 0.8);
    z.add(rack);
  }
  const spireMat = gloss({ base: '#7884a4', roughness: 0.6 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const sp = addSolid(z, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.2, 7.5, 6)), spireMat));
    sp.position.set(Math.cos(a) * 24.5, 7.5, Math.sin(a) * 24.5);
  }

  // Prop `broomprop`: straw broom at chest height (`wobble { t, dur }`, `drop { t }`)
  const broomprop = new THREE.Group();
  broomprop.position.set(ZONE_ARENA[0], 0.78, 0.78);
  group.add(broomprop);
  const strawMat = gloss({ base: '#d9b45a', roughness: 0.65, clearcoat: 0.15 });
  const shaft = addSolid(broomprop, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 1.85, 8)), darkWood));
  shaft.rotation.z = Math.PI / 2;
  const brush = addSolid(broomprop, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.58, 10)), strawMat));
  brush.rotation.z = Math.PI / 2;
  brush.position.set(-1.05, 0, 0);

  broomprop.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      broomprop.visible = false;
      return;
    }
    broomprop.visible = true;
    const dr = lastAnim(raw, 'drop', tRel);
    const wb = lastAnim(raw, 'wobble', tRel);

    if (dr) {
      const dt = Math.max(0, tRel - (dr.t ?? 0));
      const u = clamp(dt / 0.35, 0, 1);
      const y = lerp(0.78, 0.12, ease.outCubic(u));
      broomprop.position.set(ZONE_ARENA[0], y, 0.78);
      broomprop.rotation.set(0.15 * u, 0.35 * u, lerp(0, -0.18, u));
    } else if (wb) {
      const dt = Math.max(0, tRel - (wb.t ?? 0));
      const dur = Math.max(0.1, wb.dur ?? 1.0);
      const active = dt <= dur ? 1 : 0.25;
      broomprop.position.set(
        ZONE_ARENA[0] + Math.sin(tRel * 16) * 0.12 * active,
        0.78 + Math.cos(tRel * 12) * 0.08 * active,
        0.78
      );
      broomprop.rotation.set(Math.sin(tRel * 18) * 0.25 * active, 0.15 * Math.cos(tRel * 11), Math.cos(tRel * 15) * 0.32 * active);
    } else {
      broomprop.position.set(ZONE_ARENA[0], 0.78 + Math.sin(tRel * 2.5) * 0.04, 0.78);
      broomprop.rotation.set(0, 0, 0.04 * Math.sin(tRel * 2.0));
    }
  };

  anchors['arena.center'] = [ZONE_ARENA[0], 0, 0.5];
  anchors['arena.land'] = [ZONE_ARENA[0] + 1.6, 0, 0.8];
  anchors['arena.balcony1'] = [ZONE_ARENA[0] - 1.5, 4.2, -7.2];
  anchors['arena.balcony2'] = [ZONE_ARENA[0], 4.2, -7.2];
  anchors['arena.balcony3'] = [ZONE_ARENA[0] + 1.5, 4.2, -7.2];
  return broomprop;
}

// ============================================================================
// Zone 6: Black Bulls Hideout (`[400, 0, 0]`) — Crooked hall, bull skull, hearth
// ============================================================================

function buildHideoutZone(group, anchors, trackGeo, trackMat, updaters, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_HIDEOUT);
  group.add(z);

  const plankMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makePlankTex('clover:hidePlank', '#4a2e1d', 'rgba(14,8,4,0.5)', 4, 4, disposables),
    roughness: 0.52,
    clearcoat: 0.28,
  }));
  const darkTimber = gloss({ base: '#2c1c12', roughness: 0.58, clearcoat: 0.22 });
  const stoneMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeStoneWallTex('clover:hideStone', '#645c56', '#2e2a28', 2, 2, disposables),
    roughness: 0.65,
    clearcoat: 0.18,
  }));
  const rugMat = gloss({ base: '#7e2226', roughness: 0.72, clearcoat: 0.08 });
  const sofaMat = gloss({ base: '#6e2824', roughness: 0.58, clearcoat: 0.22 });
  const goldMat = gloss({ base: '#e2b23e', metal: 0.8, roughness: 0.25 });
  const boneMat = gloss({ base: '#e4dccb', roughness: 0.48, clearcoat: 0.3 });
  const flameMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff8c24, toneMapped: false }));
  const flameInner = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe46b, toneMapped: false }));

  // Enclosed crooked wooden hall (`13 m` wide, `14 m` deep `z=-4.8..+9.2`, `h=6.4`)
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14, 15)), plankMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 2.2);
  floor.receiveShadow = true;
  z.add(floor);

  const ceiling = addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 0.3, 15)), darkTimber), false, true);
  ceiling.position.set(0, 6.2, 2.2);

  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 6.5, 0.3)), plankMat), false, true).position.set(0, 3.2, -4.8);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 6.5, 0.3)), plankMat), false, true).position.set(0, 3.2, 9.2);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 6.5, 15)), plankMat), false, true).position.set(-6.5, 3.2, 2.2);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 6.5, 15)), plankMat), false, true).position.set(6.5, 3.2, 2.2);

  // Crooked exposed timber rafters & wall beams
  for (const bz of [-3.0, -0.5, 2.0, 4.5]) {
    const beam = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(13.2, 0.35, 0.35, 1, 0.04)), darkTimber));
    beam.position.set(0, 5.4, bz);
    beam.rotation.z = bz % 2 === 0 ? 0.035 : -0.035;
  }

  // Woven round rug
  const rug = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 0.025, 24)), rugMat), false, true);
  rug.position.set(0.6, 0.015, -1.2);

  // Stone fireplace at back center (`z = -4.2`) + dancing warm flames
  const hearth = new THREE.Group();
  hearth.position.set(0, 0, -4.1);
  z.add(hearth);
  addSolid(hearth, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.2, 2.4, 1.2, 2, 0.06)), stoneMat)).position.y = 1.2;
  addSolid(hearth, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.5, 3.8, 0.9, 2, 0.05)), stoneMat)).position.y = 4.2;
  addSolid(hearth, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.5, 0.22, 1.35, 1, 0.04)), darkTimber)).position.y = 2.45;
  addSolid(hearth, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.6, 1.2, 0.35, 1, 0.04)), gloss({ base: '#140c0a' }))).position.set(0, 0.65, 0.5);

  const flames = [];
  for (let i = 0; i < 5; i++) {
    const fl = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.62, 7)), i % 2 === 0 ? flameMat : flameInner);
    fl.position.set((i - 2) * 0.24, 0.48, 0.65);
    hearth.add(fl);
    flames.push({ fl, ph: i * 1.2 });
  }

  // Large carved bull skull with sweeping horns above the fireplace (`y = 3.2`)
  const bullSkull = new THREE.Group();
  bullSkull.position.set(0, 3.25, -3.45);
  z.add(bullSkull);
  addSolid(bullSkull, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.85, 0.95, 0.48, 2, 0.16)), boneMat));
  addSolid(bullSkull, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.42, 0.46, 0.38, 2, 0.1)), boneMat)).position.set(0, -0.45, 0.08);
  for (const sx of [-1, 1]) {
    const h1 = addSolid(bullSkull, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 0.85, 8)), boneMat));
    h1.position.set(sx * 0.68, 0.32, 0.05);
    h1.rotation.z = sx * -1.1;
    const h2 = addSolid(bullSkull, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.72, 8)), boneMat));
    h2.position.set(sx * 1.12, 0.72, 0.18);
    h2.rotation.z = sx * -0.25;
  }

  // Big round wooden table (`[1.4, 0, -1.5]`) with bottles, tankards, food & stools
  const table = new THREE.Group();
  table.position.set(1.4, 0, -1.5);
  z.add(table);
  addSolid(table, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.12, 1.12, 0.12, 20)), plankMat)).position.y = 0.76;
  addSolid(table, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.38, 0.74, 10)), darkTimber)).position.y = 0.37;
  const bottleMat = gloss({ base: '#2c7844', roughness: 0.2, clearcoat: 0.9 });
  for (const [bx, bz] of [[-0.45, 0.1], [-0.22, -0.35], [0.35, 0.22]]) {
    addSolid(table, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.075, 0.32, 8)), bottleMat)).position.set(bx, 0.98, bz);
  }
  addSolid(table, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 10)), goldMat)).position.set(0.15, 0.84, -0.1);
  addSolid(table, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 8, 6)), gloss({ base: '#b85c32' }))).position.set(0.15, 0.92, -0.1);

  for (const [sx, sz] of [[-1.3, 0.1], [1.3, -0.2], [0.2, 1.25]]) {
    addSolid(table, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.24, 0.44, 8)), darkTimber)).position.set(sx, 0.22, sz);
  }

  // Worn tufted sofa at `[-2.0, 0, -0.7]` (cushion top y = 0.42 -> anchor y = 0.09)
  const sofa = new THREE.Group();
  sofa.position.set(-2.0, 0, -0.7);
  z.add(sofa);
  addSolid(sofa, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.1, 0.42, 0.88, 2, 0.08)), sofaMat)).position.set(0, 0.21, 0);
  addSolid(sofa, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.1, 0.88, 0.28, 2, 0.08)), sofaMat)).position.set(0, 0.62, -0.36);
  for (const ax of [-0.95, 0.95]) {
    addSolid(sofa, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.24, 0.62, 0.88, 2, 0.06)), sofaMat)).position.set(ax, 0.42, 0);
  }

  // Candles, barrels, tattered Black Bulls banner & hanging iron chandelier
  const candleWax = gloss({ base: '#f4ecd8', roughness: 0.4 });
  const candleFlames = [];
  for (const [cx, cy, cz] of [[-1.2, 2.58, -3.6], [1.2, 2.58, -3.6], [1.0, 0.84, -1.2], [-3.8, 0.92, -2.5]]) {
    addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.24, 8)), candleWax)).position.set(cx, cy + 0.12, cz);
    const cf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 6, 6)), flameInner);
    cf.position.set(cx, cy + 0.28, cz);
    z.add(cf);
    candleFlames.push({ cf, ph: cx + cz });
  }
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.46, 0.9, 10)), darkTimber)).position.set(-3.8, 0.45, -2.5);
  addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.4, 2.0, 0.06, 1, 0.02)), gloss({ base: '#18181e' }))).position.set(3.6, 2.6, -4.55);
  const chand = addSolid(z, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.1, 0.06, 6, 18)), gloss({ base: '#22262e', metal: 0.7 })));
  chand.position.set(0, 4.6, -0.5);
  chand.rotation.x = Math.PI / 2;

  // Warm fireplace glow + front face fill light
  const fireLight = new THREE.PointLight(0xff9238, 24, 16, 1.0);
  fireLight.position.set(0, 1.4, -2.8);
  const hideoutFill = new THREE.PointLight(0xffe2be, 18, 20, 1.0);
  hideoutFill.position.set(0, 2.4, 3.6);
  z.add(fireLight, hideoutFill);

  updaters.push((tSec) => {
    for (const f of flames) {
      f.fl.scale.set(1, 0.8 + 0.3 * Math.sin(tSec * 11 + f.ph), 1);
    }
    for (const c of candleFlames) {
      c.cf.scale.setScalar(0.85 + 0.22 * Math.sin(tSec * 14 + c.ph));
    }
    fireLight.intensity = 22 + 3.5 * Math.sin(tSec * 9.5);
  });

  anchors['hideout.sofa'] = [ZONE_HIDEOUT[0] - 2.0, 0.09, -0.6];
  anchors['hideout.table'] = [ZONE_HIDEOUT[0] + 2.0, 0.0, -0.2];
  anchors['hideout.fire'] = [ZONE_HIDEOUT[0] + 0.1, 0.0, -1.6];
}

// ============================================================================
// Zone 7: Devil-Binding Ritual Chamber (`[480, 0, 0]`) — 5-leaf circle, mist, dust
// ============================================================================

function buildRitualZone(group, anchors, trackGeo, trackMat, updaters, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_RITUAL);
  group.add(z);

  const stoneMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeStoneWallTex('clover:ritualStone', '#343242', '#1a1824', 5, 4, disposables),
    roughness: 0.56,
    clearcoat: 0.25,
  }));
  const floorMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeMottledGroundTex('clover:ritualFloor', '#22202e', '#161420', '#38344a', 5, 5, disposables),
    roughness: 0.38,
    clearcoat: 0.45,
  }));
  const runeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xc04aff, toneMapped: false }));
  const crystalMat = gloss({ base: '#9e28ff', emissive: '#b448ff', emissiveIntensity: 1.4, roughness: 0.2 });

  // Enclosed dark circular stone chamber (r = 11.4 m, h = 10.5 m)
  const floor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(11.6, 40)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  z.add(floor);

  const cWallMat = stoneMat.clone();
  cWallMat.side = THREE.BackSide;
  trackMat(cWallMat);
  const cWall = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(11.4, 11.4, 10.5, 32, 1, true)), cWallMat);
  cWall.position.y = 5.25;
  z.add(cWall);

  const dome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(11.5, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    trackMat(new THREE.MeshPhysicalMaterial({ color: 0x1e1c28, roughness: 0.7, side: THREE.BackSide }))
  );
  dome.position.y = 8.2;
  z.add(dome);

  // 6 carved rune pillars & glowing crystal braziers around r = 6.8 m
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const px = Math.cos(a) * 6.8;
    const pz = Math.sin(a) * 6.8;
    const pil = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.95, 8.8, 0.95, 2, 0.08)), stoneMat));
    pil.position.set(px, 4.4, pz);
    pil.rotation.y = -a;
    const runeBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.16, 1.0)), runeMat);
    runeBand.position.set(px, 2.2, pz);
    runeBand.rotation.y = -a;
    z.add(runeBand);

    const brazier = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.22, 0.65, 8)), stoneMat));
    brazier.position.set(px * 0.78, 0.32, pz * 0.78);
    const crys = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), crystalMat);
    crys.position.set(px * 0.78, 0.85, pz * 0.78);
    z.add(crys);
  }

  // Broken iron ritual chains near circle edge
  const ironMat = gloss({ base: '#2a2a36', metal: 0.8, roughness: 0.35 });
  for (const [cx, cz, ry] of [[-2.6, 1.8, 0.4], [2.7, 1.5, -0.6]]) {
    const lk = addSolid(z, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.05, 6, 14)), ironMat));
    lk.rotation.x = Math.PI / 2;
    lk.rotation.z = ry;
    lk.position.set(cx, 0.05, cz);
  }

  // Black-purple ground mist rings + floating arcane dust
  const mistMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x3b125c, transparent: true, opacity: 0.36, depthWrite: false }));
  const mistRings = [];
  for (let i = 0; i < 4; i++) {
    const mr = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.2 + i * 0.8, 3.6 + i * 0.9, 28)), mistMat);
    mr.rotation.x = -Math.PI / 2;
    mr.position.set(0, 0.08 + i * 0.06, 0);
    z.add(mr);
    mistRings.push(mr);
  }

  const dustCount = 48;
  const dustMesh = new THREE.InstancedMesh(
    trackGeo(new THREE.OctahedronGeometry(0.038, 0)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xd88cff, toneMapped: false })),
    dustCount
  );
  dustMesh.frustumCulled = false;
  z.add(dustMesh);
  const dRand = rng('clover:ritualDust');
  const dusts = Array.from({ length: dustCount }, () => ({
    x: (dRand() - 0.5) * 8.5,
    y: 0.2 + dRand() * 4.2,
    z: (dRand() - 0.5) * 8.5,
    ph: dRand() * Math.PI * 2,
    sp: 0.35 + dRand() * 0.5,
  }));
  const dDummy = new THREE.Object3D();

  updaters.push((tSec) => {
    mistRings.forEach((mr, i) => {
      mr.position.y = 0.08 + i * 0.06 + Math.sin(tSec * 1.4 + i) * 0.03;
      mr.scale.setScalar(1 + 0.05 * Math.sin(tSec * 1.1 + i));
    });
    for (let i = 0; i < dustCount; i++) {
      const d = dusts[i];
      const py = (d.y + tSec * d.sp) % 4.5;
      dDummy.position.set(d.x + Math.sin(tSec + d.ph) * 0.25, py, d.z + Math.cos(tSec * 0.9 + d.ph) * 0.25);
      dDummy.rotation.set(tSec + d.ph, tSec * 0.8, 0);
      dDummy.scale.setScalar(0.65 + 0.4 * Math.sin(tSec * 3.0 + d.ph));
      dDummy.updateMatrix();
      dustMesh.setMatrixAt(i, dDummy.matrix);
    }
    dustMesh.instanceMatrix.needsUpdate = true;
  });

  // Glowing five-leaf clover ritual circle prop (`glow { t, dur }`)
  const ritualProp = new THREE.Group();
  ritualProp.position.set(...ZONE_RITUAL);
  group.add(ritualProp);
  const circleMat = trackMat(new THREE.MeshBasicMaterial({
    map: makeRitualCircleTex(disposables),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  }));
  const circlePlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.8, 6.8)), circleMat);
  circlePlane.rotation.x = -Math.PI / 2;
  circlePlane.position.y = 0.03;
  ritualProp.add(circlePlane);

  const circleLight = new THREE.PointLight(0xc444ff, 10, 14, 1.0);
  circleLight.position.set(0, 1.1, 0);
  ritualProp.add(circleLight);

  // Dedicated front face fill light for dark ritual chamber
  const ritualFill = new THREE.PointLight(0xe0d6ff, 18, 22, 1.0);
  ritualFill.position.set(0, 2.3, 4.2);
  z.add(ritualFill);

  ritualProp.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      ritualProp.visible = false;
      return;
    }
    ritualProp.visible = true;
    const gl = lastAnim(raw, 'glow', tRel);
    let boost = 0;
    if (gl) {
      const dt = Math.max(0, tRel - (gl.t ?? 0));
      const dur = Math.max(0.1, gl.dur ?? 1.2);
      boost = ease.inOutSine(clamp(dt / dur, 0, 1));
    }
    circleMat.opacity = 0.65 + 0.35 * boost;
    circleLight.intensity = 10 + 18 * boost;
    circlePlane.rotation.z = tRel * 0.12;
  };

  anchors['ritual.asta'] = [ZONE_RITUAL[0] - 0.85, 0, 0.3];
  anchors['ritual.liebe'] = [ZONE_RITUAL[0] + 0.85, 0.4, 0.3];
  return ritualProp;
}

// ============================================================================
// Zone 8: Skulltop at Sunrise (`[560, 0, 0]`) — Statue, kingdom below, castle
// ============================================================================

function buildSkulltopZone(group, anchors, trackGeo, trackMat, updaters, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_SKULLTOP);
  group.add(z);

  buildZoneSkyDome(z, '#2f4582', '#f28b5a', '#f7ce78', trackGeo, trackMat);

  // Rising golden sun disc + soft sunrise clouds
  const sunDisc = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.6, 18, 14)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffe48e, toneMapped: false }))
  );
  sunDisc.position.set(-7.5, 2.8, -25.0);
  z.add(sunDisc);

  const cloudMat = gloss({ base: '#ffd2a8', roughness: 0.45, clearcoat: 0.2, emissive: '#ff9668', emissiveIntensity: 0.2 });
  for (const [cx, cy, cz, sc] of [[10, 9.5, -20, 1.3], [-12, 10.5, -18, 1.2], [12, 11, 5, 1.1]]) {
    const cl = buildCloudCluster(sc, cloudMat, trackGeo);
    cl.position.set(cx, cy, cz);
    z.add(cl);
  }

  // Whole Clover Kingdom spread out below inside r <= 28.5 m (y = -11.5 m)
  const kingdomFloorMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeMottledGroundTex('clover:kingdomBelow', '#4e7c38', '#7ea448', '#c4a454', 8, 8, disposables),
    roughness: 0.65,
    clearcoat: 0.15,
  }));
  const kingdomDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(28.8, 48)), kingdomFloorMat);
  kingdomDisc.rotation.x = -Math.PI / 2;
  kingdomDisc.position.y = -11.5;
  z.add(kingdomDisc);

  // 360° distant mountain ridges ringing the horizon inside r = 23..28.5 m
  const distMtnMat = gloss({ base: '#5e5678', roughness: 0.78, clearcoat: 0.1 });
  buildHorizonRing(z, 28, 22.5, 28.2, 6.5, 11.5, distMtnMat, trackGeo, 'clover:skullMtn');
  // Raise the mountain ring up from the kingdom floor
  for (const ch of z.children) {
    if (ch.material === distMtnMat) ch.position.y -= 9.5;
  }

  // Tall Royal Capital Mountain + Clover Castle far away inside r <= 24 m (`z = -21.5`)
  const capGroup = new THREE.Group();
  capGroup.position.set(-3.2, -11.5, -21.0);
  z.add(capGroup);
  const capMtn = addSolid(capGroup, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(7.2, 12.0, 10)), distMtnMat), false, false);
  capMtn.position.y = 6.0;
  const castleWhite = gloss({ base: '#f0eadc', roughness: 0.42, clearcoat: 0.4 });
  const castleRoof = gloss({ base: '#2c5ca8', roughness: 0.38, clearcoat: 0.5 });
  const spireGold = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe074, toneMapped: false }));
  addSolid(capGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.4, 2.2, 3.4, 1, 0.08)), castleWhite), false, false).position.y = 11.4;
  addSolid(capGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.15, 3.2, 10)), castleWhite), false, false).position.y = 13.6;
  addSolid(capGroup, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.15, 2.2, 10)), castleRoof), false, false).position.y = 16.2;
  for (const [tx, tz] of [[-1.8, 1.0], [1.8, 1.0], [-1.6, -1.0], [1.6, -1.0]]) {
    addSolid(capGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.52, 2.4, 8)), castleWhite), false, false).position.set(tx, 12.6, tz);
    addSolid(capGroup, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.55, 1.2, 8)), castleRoof), false, false).position.set(tx, 14.3, tz);
  }
  { const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 8, 6)), spireGold); knob.position.set(0, 17.4, 0); capGroup.add(knob); } // Mesh.position is read-only

  // Tiny village cluster & tree clumps on the plain below
  const tinyRoof = gloss({ base: '#9e5442', roughness: 0.6 });
  const tinyTree = gloss({ base: '#346a30', roughness: 0.65 });
  const kRand = rng('clover:kingdomVillage');
  for (let i = 0; i < 18; i++) {
    const vx = (kRand() - 0.5) * 26;
    const vz = -15 + kRand() * 20;
    if (Math.hypot(vx, vz) < 8) continue;
    const m = new THREE.Mesh(trackGeo(i % 2 === 0 ? new THREE.BoxGeometry(0.9, 0.7, 0.9) : new THREE.SphereGeometry(0.8, 7, 6)), i % 2 === 0 ? tinyRoof : tinyTree);
    m.position.set(vx, -11.1, vz);
    z.add(m);
  }

  // Bone surface plateau of the colossal demon skull (`y = 0` at top surface, r = 6.8 m)
  const boneMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeBoneTex('clover:skulltopBone', disposables),
    roughness: 0.5,
    clearcoat: 0.3,
  }));
  const hornMat = gloss({ base: '#cfc6b4', roughness: 0.48, clearcoat: 0.32 });
  const plateau = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.2, 7.6, 11.5, 22)), boneMat), false, true);
  plateau.position.set(0, -5.75, -0.8);

  // Two colossal curved demon horns rising at sides of the skulltop
  for (const sx of [-1, 1]) {
    const hBase = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.35, 3.8, 10)), hornMat));
    hBase.position.set(sx * 4.8, 0.8, -0.5);
    hBase.rotation.z = sx * -0.75;
    const hTip = addSolid(z, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.95, 4.2, 10)), hornMat));
    hTip.position.set(sx * 6.0, 4.1, 0.2);
    hTip.rotation.z = sx * -0.08;
    hTip.rotation.x = 0.2;
  }

  // Towering 4 m tall stone First Wizard King statue behind (`[0.6, 0, -3.5]`)
  const statueMat = gloss({ base: '#9b978f', roughness: 0.5, clearcoat: 0.3 });
  const statueOrb = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe87a, toneMapped: false }));
  addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.4, 0.45, 2.2, 2, 0.08)), statueMat), false, true).position.set(0.6, 0.22, -3.5);
  const bigStatue = buildWizardStatue(4.0, statueMat, statueOrb, trackGeo);
  bigStatue.position.set(0.6, 0.44, -3.5);
  z.add(bigStatue);

  // Golden morning dust motes drifting across the skulltop
  const moteCount = 36;
  const moteMesh = new THREE.InstancedMesh(
    trackGeo(new THREE.OctahedronGeometry(0.04, 0)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffe48c, toneMapped: false })),
    moteCount
  );
  moteMesh.frustumCulled = false;
  z.add(moteMesh);
  const mRand = rng('clover:skullMotes');
  const motes = Array.from({ length: moteCount }, () => ({
    x: (mRand() - 0.5) * 9,
    y: 0.4 + mRand() * 3.8,
    z: -4 + mRand() * 7,
    ph: mRand() * Math.PI * 2,
  }));
  const mDummy = new THREE.Object3D();
  updaters.push((tSec) => {
    for (let i = 0; i < moteCount; i++) {
      const m = motes[i];
      mDummy.position.set(m.x + Math.sin(tSec * 0.9 + m.ph) * 0.4, m.y + Math.cos(tSec * 1.1 + m.ph) * 0.2, m.z);
      mDummy.scale.setScalar(0.65 + 0.35 * Math.sin(tSec * 2.8 + m.ph));
      mDummy.updateMatrix();
      moteMesh.setMatrixAt(i, mDummy.matrix);
    }
    moteMesh.instanceMatrix.needsUpdate = true;
  });

  anchors['skulltop.edge'] = [ZONE_SKULLTOP[0] - 0.6, 0, 1.2];
  anchors['skulltop.statue'] = [ZONE_SKULLTOP[0] + 0.6, 0, -2.1];
}

// ============================================================================
// Helpers for Zones 9-11 (`corridor`, `yard`, `toiletroom`)
// ============================================================================

function makeTileTex(seed, baseHex, altHex, groutHex, cells, rx, ry, track) {
  return canvasTex(512, 512, (g) => {
    const rr = rng(seed);
    g.fillStyle = groutHex;
    g.fillRect(0, 0, 512, 512);
    const sz = 512 / cells;
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        g.fillStyle = (r + c) % 2 === 0 ? baseHex : altHex;
        g.fillRect(c * sz + 3, r * sz + 3, sz - 6, sz - 6);
        const shade = (rr() - 0.5) * 0.08;
        g.fillStyle = shade > 0 ? `rgba(255,255,255,${shade.toFixed(2)})` : `rgba(18,22,30,${(-shade).toFixed(2)})`;
        g.fillRect(c * sz + 3, r * sz + 3, sz - 6, sz - 6);
      }
    }
  }, track, [rx, ry]);
}

function makePortraitTex(seed, bgHex, coatHex, track) {
  return canvasTex(256, 320, (g) => {
    const rr = rng(seed);
    g.fillStyle = bgHex;
    g.fillRect(0, 0, 256, 320);
    g.strokeStyle = '#d4a644';
    g.lineWidth = 10;
    g.strokeRect(12, 12, 232, 296);
    // Stylized silhouette portrait
    g.fillStyle = coatHex;
    g.beginPath();
    g.ellipse(128, 255, 68, 72, 0, Math.PI, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e8dfd0';
    g.beginPath();
    g.arc(128, 134, 44, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1d1c24';
    g.beginPath();
    g.arc(128, 118, 46, Math.PI * 0.9, Math.PI * 2.1);
    g.fill();
    if (rr() > 0.5) {
      g.fillRect(94, 90, 68, 20);
    }
    g.fillStyle = '#181820';
    g.beginPath();
    g.arc(114, 136, 4.5, 0, Math.PI * 2);
    g.arc(142, 136, 4.5, 0, Math.PI * 2);
    g.fill();
  }, track);
}

// Clips a convex BufferGeometry (transformed by meshMatrix) against plane dot(n, p) = planeD.
// Returns non-indexed upper (>=0), lower (<0), and convex cap geometries for both halves.
function clipConvexGeoByPlane(srcGeo, meshMatrix, planeN, planeD) {
  const work = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
  if (meshMatrix) work.applyMatrix4(meshMatrix);
  work.computeVertexNormals();

  const posAttr = work.getAttribute('position');
  const normAttr = work.getAttribute('normal');
  const uvAttr = work.getAttribute('uv');
  const [nx, ny, nz] = planeN;

  const posP = [];
  const normP = [];
  const uvP = [];
  const posN = [];
  const normN = [];
  const uvN = [];
  const cutSegs = [];

  function pushTri(pArr, nArr, uArr, v0, n0, u0, v1, n1, u1, v2, n2, u2) {
    pArr.push(v0[0], v0[1], v0[2], v1[0], v1[1], v1[2], v2[0], v2[1], v2[2]);
    nArr.push(n0[0], n0[1], n0[2], n1[0], n1[1], n1[2], n2[0], n2[1], n2[2]);
    uArr.push(u0[0], u0[1], u1[0], u1[1], u2[0], u2[1]);
  }

  function lerpV(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  }
  function lerpN(a, b, t) {
    const x = lerp(a[0], b[0], t);
    const y = lerp(a[1], b[1], t);
    const z = lerp(a[2], b[2], t);
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  }
  function lerpU(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  }

  for (let i = 0; i < posAttr.count; i += 3) {
    const vs = [];
    const ns = [];
    const us = [];
    const ss = [];
    const posIdx = [];
    const negIdx = [];
    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      const v = [posAttr.getX(idx), posAttr.getY(idx), posAttr.getZ(idx)];
      const n = [normAttr.getX(idx), normAttr.getY(idx), normAttr.getZ(idx)];
      const u = uvAttr ? [uvAttr.getX(idx), uvAttr.getY(idx)] : [0, 0];
      const s = nx * v[0] + ny * v[1] + nz * v[2] - planeD;
      vs.push(v);
      ns.push(n);
      us.push(u);
      ss.push(s);
      if (s >= 0) posIdx.push(k);
      else negIdx.push(k);
    }

    if (posIdx.length === 3) {
      pushTri(posP, normP, uvP, vs[0], ns[0], us[0], vs[1], ns[1], us[1], vs[2], ns[2], us[2]);
    } else if (posIdx.length === 0) {
      pushTri(posN, normN, uvN, vs[0], ns[0], us[0], vs[1], ns[1], us[1], vs[2], ns[2], us[2]);
    } else {
      const loneIsPos = posIdx.length === 1;
      const i0 = loneIsPos ? posIdx[0] : negIdx[0];
      const i1 = (i0 + 1) % 3;
      const i2 = (i0 + 2) % 3;

      const s0 = ss[i0];
      const s1 = ss[i1];
      const s2 = ss[i2];
      const t01 = Math.abs(s0 - s1) < 1e-7 ? 0 : clamp(s0 / (s0 - s1), 0, 1);
      const t02 = Math.abs(s0 - s2) < 1e-7 ? 0 : clamp(s0 / (s0 - s2), 0, 1);

      const v01 = lerpV(vs[i0], vs[i1], t01);
      const n01 = lerpN(ns[i0], ns[i1], t01);
      const u01 = lerpU(us[i0], us[i1], t01);

      const v02 = lerpV(vs[i0], vs[i2], t02);
      const n02 = lerpN(ns[i0], ns[i2], t02);
      const u02 = lerpU(us[i0], us[i2], t02);

      if (loneIsPos) {
        pushTri(posP, normP, uvP, vs[i0], ns[i0], us[i0], v01, n01, u01, v02, n02, u02);
        pushTri(posN, normN, uvN, v01, n01, u01, vs[i1], ns[i1], us[i1], vs[i2], ns[i2], us[i2]);
        pushTri(posN, normN, uvN, v01, n01, u01, vs[i2], ns[i2], us[i2], v02, n02, u02);
      } else {
        pushTri(posN, normN, uvN, vs[i0], ns[i0], us[i0], v01, n01, u01, v02, n02, u02);
        pushTri(posP, normP, uvP, v01, n01, u01, vs[i1], ns[i1], us[i1], vs[i2], ns[i2], us[i2]);
        pushTri(posP, normP, uvP, v01, n01, u01, vs[i2], ns[i2], us[i2], v02, n02, u02);
      }

      if (Math.hypot(v02[0] - v01[0], v02[1] - v01[1], v02[2] - v01[2]) > 1e-5) {
        cutSegs.push([v01, v02]);
      }
    }
  }

  work.dispose();

  function makeGeo(pArr, nArr, uArr) {
    if (pArr.length === 0) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pArr, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nArr, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uArr, 2));
    return g;
  }

  let upperCapGeo = null;
  let lowerCapGeo = null;
  if (cutSegs.length >= 3) {
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (const [a, b] of cutSegs) {
      cx += a[0] + b[0];
      cy += a[1] + b[1];
      cz += a[2] + b[2];
    }
    const inv = 1 / (cutSegs.length * 2);
    cx *= inv;
    cy *= inv;
    cz *= inv;
    const cen = [cx, cy, cz];

    const uCapP = [];
    const uCapN = [];
    const uCapU = [];
    const lCapP = [];
    const lCapN = [];
    const lCapU = [];
    const nDown = [-nx, -ny, -nz];
    const nUp = [nx, ny, nz];

    for (const [pA, pB] of cutSegs) {
      const ax = pA[0] - cx;
      const ay = pA[1] - cy;
      const az = pA[2] - cz;
      const bx = pB[0] - cx;
      const by = pB[1] - cy;
      const bz = pB[2] - cz;
      const crx = ay * bz - az * by;
      const cry = az * bx - ax * bz;
      const crz = ax * by - ay * bx;
      const dotDown = crx * nDown[0] + cry * nDown[1] + crz * nDown[2];
      if (dotDown >= 0) {
        pushTri(uCapP, uCapN, uCapU, cen, nDown, [0.5, 0.5], pA, nDown, [0, 0], pB, nDown, [1, 0]);
        pushTri(lCapP, lCapN, lCapU, cen, nUp, [0.5, 0.5], pB, nUp, [1, 0], pA, nUp, [0, 0]);
      } else {
        pushTri(uCapP, uCapN, uCapU, cen, nDown, [0.5, 0.5], pB, nDown, [1, 0], pA, nDown, [0, 0]);
        pushTri(lCapP, lCapN, lCapU, cen, nUp, [0.5, 0.5], pA, nUp, [0, 0], pB, nUp, [1, 0]);
      }
    }
    upperCapGeo = makeGeo(uCapP, uCapN, uCapU);
    lowerCapGeo = makeGeo(lCapP, lCapN, lCapU);
  }

  return {
    upperGeo: makeGeo(posP, normP, uvP),
    lowerGeo: makeGeo(posN, normN, uvN),
    upperCapGeo,
    lowerCapGeo,
  };
}

// ============================================================================
// Zone 9: Hideout Corridor (`[640, 0, 0]`) — Crooked hall, portraits, bathdoor
// ============================================================================

function buildCorridorZone(group, anchors, trackGeo, trackMat, updaters, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_CORRIDOR);
  group.add(z);

  const plankMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makePlankTex('clover:corrPlank', '#4c2e1c', 'rgba(14,8,4,0.48)', 4, 4, disposables),
    roughness: 0.54,
    clearcoat: 0.25,
  }));
  const wallWoodMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makePlankTex('clover:corrWall', '#3d2518', 'rgba(12,6,3,0.52)', 3, 3, disposables),
    roughness: 0.58,
    clearcoat: 0.2,
  }));
  const darkTimber = gloss({ base: '#27170f', roughness: 0.62, clearcoat: 0.18 });
  const rugMat = gloss({ base: '#7d2024', roughness: 0.82, clearcoat: 0.04 });
  const rugTrimMat = gloss({ base: '#b68c3a', roughness: 0.65, clearcoat: 0.12 });
  const brassMat = gloss({ base: '#d4a644', metal: 0.85, roughness: 0.24 });
  const ironMat = gloss({ base: '#24272f', metal: 0.8, roughness: 0.34 });
  const waxMat = gloss({ base: '#f3ead4', roughness: 0.45 });
  const flameMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffc858, toneMapped: false }));
  const boneMat = gloss({ base: '#eae3d2', roughness: 0.45, clearcoat: 0.3 });

  // Enclosed corridor shell (x = -4.5..+4.5, z = -5.5..+10.5, y = 0..5.4) — zero void at 28 mm
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(9.2, 16.4)), plankMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 2.5);
  floor.receiveShadow = true;
  z.add(floor);

  const ceiling = addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.4, 0.3, 16.6)), darkTimber), false, true);
  ceiling.position.set(0, 5.55, 2.5);

  // Side walls & front closure wall behind camera
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 5.6, 16.6)), wallWoodMat), false, true).position.set(-4.65, 2.8, 2.5);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 5.6, 16.6)), wallWoodMat), false, true).position.set(4.65, 2.8, 2.5);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.4, 5.6, 0.3)), wallWoodMat), false, true).position.set(0, 2.8, 10.65);

  // Back wall around the bathroom doorway opening (leaving central hole x = -1.45..+1.45, y = 0..2.85)
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.15, 5.6, 0.24)), wallWoodMat), false, true).position.set(-3.025, 2.8, -5.62);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.15, 5.6, 0.24)), wallWoodMat), false, true).position.set(3.025, 2.8, -5.62);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 2.75, 0.24)), wallWoodMat), false, true).position.set(0, 4.225, -5.62);

  // Inner tiled bathroom alcove behind the doorway (z = -5.74..-8.8) so blast/wreck never reveals a void
  const alcoveTileMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeTileTex('clover:alcoveTile', '#e8eef2', '#d2e2ec', '#7c8b96', 6, 3, 3, disposables),
    roughness: 0.42,
    clearcoat: 0.35,
  }));
  const alcoveFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.8, 3.2)), alcoveTileMat);
  alcoveFloor.rotation.x = -Math.PI / 2;
  alcoveFloor.position.set(0, 0.005, -7.25);
  z.add(alcoveFloor);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 4.2, 0.2)), alcoveTileMat), false, true).position.set(0, 2.1, -8.8);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 4.2, 3.2)), alcoveTileMat), false, true).position.set(-2.3, 2.1, -7.25);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 4.2, 3.2)), alcoveTileMat), false, true).position.set(2.3, 2.1, -7.25);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.2, 3.2)), alcoveTileMat), false, true).position.set(0, 4.1, -7.25);

  // Crooked wooden wall pillars & overhead rafters
  for (let i = 0; i < 6; i++) {
    const bz = -4.2 + i * 2.5;
    const tilt = (i % 2 === 0 ? 1 : -1) * 0.032;
    for (const sx of [-1, 1]) {
      const post = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.32, 5.4, 0.32, 1, 0.03)), darkTimber));
      post.position.set(sx * 4.38, 2.7, bz);
      post.rotation.z = sx * tilt;
    }
    const rafter = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(9.0, 0.3, 0.3, 1, 0.03)), darkTimber));
    rafter.position.set(0, 4.9, bz);
    rafter.rotation.z = tilt * 0.8;
  }

  // Corridor runner rug (matte crimson + gold border, no light stripes)
  const rug = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.55, 0.02, 11.4, 1, 0.008)), rugMat), false, true);
  rug.position.set(0, 0.01, 1.0);
  for (const rx of [-1.22, 1.22]) {
    const trim = addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.022, 11.2)), rugTrimMat), false, true);
    trim.position.set(rx, 0.011, 1.0);
  }

  // Crooked framed portraits along walls + wall candle sconces
  const portraitColors = [
    ['#2a354d', '#1b1d28'],
    ['#4a232a', '#261418'],
    ['#263f34', '#16241f'],
    ['#3d304c', '#20182a'],
  ];
  const candleFlames = [];
  for (let i = 0; i < 4; i++) {
    const pz = -3.4 + i * 2.4;
    const side = i % 2 === 0 ? -1 : 1;
    const pg = new THREE.Group();
    pg.position.set(side * 4.44, 2.15 + (i % 2) * 0.12, pz);
    pg.rotation.y = side * -Math.PI / 2;
    pg.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.07;
    addSolid(pg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.06, 1.32, 0.08, 1, 0.02)), darkTimber));
    const pMat = trackMat(new THREE.MeshPhysicalMaterial({
      map: makePortraitTex(`clover:port:${i}`, portraitColors[i][0], portraitColors[i][1], disposables),
      roughness: 0.55,
    }));
    addSolid(pg, new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.86, 1.12)), pMat)).position.z = 0.045;
    z.add(pg);

    // Opposite-wall iron sconce with candle
    const scX = -side * 4.25;
    const sc = new THREE.Group();
    sc.position.set(scX, 2.2, pz);
    addSolid(sc, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.06, 0.14)), ironMat));
    addSolid(sc, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.24, 8)), waxMat)).position.set(-side * 0.1, 0.15, 0);
    const fl = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.04, 0.12, 6)), flameMat);
    fl.position.set(-side * 0.1, 0.33, 0);
    sc.add(fl);
    candleFlames.push({ fl, ph: i * 1.4 });
    z.add(sc);
  }

  // Distinct corridor furniture along side walls (|x| >= 3.0, clear of queue & camera)
  // 1. Coat stand with dark cloak (back left)
  const coatStand = new THREE.Group();
  coatStand.position.set(-3.45, 0, -4.3);
  addSolid(coatStand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.36, 0.08, 10)), darkTimber)).position.y = 0.04;
  addSolid(coatStand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 1.85, 8)), darkTimber)).position.y = 0.94;
  addSolid(coatStand, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 1.1, 8)), gloss({ base: '#1e1f28', roughness: 0.72 }))).position.set(0.05, 1.25, 0);
  z.add(coatStand);

  // 2. Stacked wooden barrel & crate (back right)
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.45, 0.95, 12)), plankMat)).position.set(3.45, 0.475, -4.3);
  addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.75, 0.65, 0.75, 1, 0.03)), darkTimber)).position.set(3.55, 0.325, -3.2);

  // 3. Side table with candelabra & scroll (left wall)
  const sideTable = new THREE.Group();
  sideTable.position.set(-3.55, 0, -1.6);
  addSolid(sideTable, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.95, 0.08, 1.35, 1, 0.02)), darkTimber)).position.y = 0.82;
  addSolid(sideTable, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 0.80, 8)), darkTimber)).position.y = 0.40;
  addSolid(sideTable, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.26, 8)), brassMat)).position.set(0, 0.99, 0);
  const tblFlame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.045, 0.13, 6)), flameMat);
  tblFlame.position.set(0, 1.18, 0);
  sideTable.add(tblFlame);
  candleFlames.push({ fl: tblFlame, ph: 4.2 });
  z.add(sideTable);

  // 4. Tattered Black Bulls banner & decorative crossed swords/shield (walls)
  addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.06, 2.2, 1.35, 1, 0.02)), gloss({ base: '#181820', roughness: 0.7 }))).position.set(4.42, 2.8, -1.6);
  const shield = new THREE.Group();
  shield.position.set(-4.42, 2.4, 1.4);
  addSolid(shield, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 10)), ironMat)).rotation.z = Math.PI / 2;
  z.add(shield);

  // 5. Wooden bench (right wall)
  const bench = new THREE.Group();
  bench.position.set(3.65, 0, 1.6);
  addSolid(bench, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.75, 0.1, 1.85, 1, 0.02)), darkTimber)).position.y = 0.46;
  for (const bz of [-0.7, 0.7]) {
    addSolid(bench, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.44, 0.14)), darkTimber)).position.set(0, 0.22, bz);
  }
  z.add(bench);

  // 6. Hanging wrought-iron chandelier (high at y = 4.75 m so never blocks WS sightlines)
  const chand = new THREE.Group();
  chand.position.set(0, 4.75, -1.5);
  addSolid(chand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 6)), ironMat)).position.y = 0.42;
  const ring = addSolid(chand, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.92, 0.05, 6, 18)), ironMat));
  ring.rotation.x = Math.PI / 2;
  for (let c = 0; c < 6; c++) {
    const a = (c / 6) * Math.PI * 2;
    const fl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 6, 6)), flameMat);
    fl.position.set(Math.cos(a) * 0.92, 0.12, Math.sin(a) * 0.92);
    chand.add(fl);
    candleFlames.push({ fl, ph: c * 1.1 });
  }
  z.add(chand);

  updaters.push((tSec) => {
    for (const c of candleFlames) {
      c.fl.scale.set(1, 0.82 + 0.28 * Math.sin(tSec * 12.5 + c.ph), 1);
    }
  });

  // Interior fill lights so faces read crisply in the dark-wood corridor
  const corrFrontFill = new THREE.PointLight(0xffe1be, 22, 24, 0.9);
  corrFrontFill.position.set(0, 2.6, 4.4);
  const corrMidFill = new THREE.PointLight(0xffcf9a, 8, 18, 0.9);
  corrMidFill.position.set(0, 2.9, -1.5);
  const corrDoorFill = new THREE.PointLight(0xffe9c8, 5, 14, 1.0); // 15 blew the DO NOT DISTURB sign to white
  corrDoorFill.position.set(0, 2.3, -3.8);
  const alcoveLight = new THREE.PointLight(0xd8f0ff, 3, 10, 1.0); // 12 blew the open doorway to pure white
  alcoveLight.position.set(0, 3.0, -7.2);
  z.add(corrFrontFill, corrMidFill, corrDoorFill, alcoveLight);

  // Prop `bathdoor` (`blast { t }`, `wreck { t }`) at local [0, 0, -5.55]
  const bathdoor = new THREE.Group();
  bathdoor.position.set(ZONE_CORRIDOR[0], 0, -5.55);
  group.add(bathdoor);

  // Intact doorway surround & jambs (fills x=-1.45..-0.85, +0.85..+1.45, y=2.45..2.85 cleanly)
  const intactFrame = new THREE.Group();
  bathdoor.add(intactFrame);
  addSolid(intactFrame, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 2.86, 0.22)), wallWoodMat)).position.set(-1.16, 1.43, -0.07);
  addSolid(intactFrame, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 2.86, 0.22)), wallWoodMat)).position.set(1.16, 1.43, -0.07);
  addSolid(intactFrame, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.74, 0.42, 0.22)), wallWoodMat)).position.set(0, 2.66, -0.07);
  // Heavy dark timber doorframe moldings around [x=-0.85..+0.85, y=0..2.45]
  addSolid(intactFrame, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.18, 2.52, 0.26, 1, 0.03)), darkTimber)).position.set(-0.92, 1.26, -0.04);
  addSolid(intactFrame, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.18, 2.52, 0.26, 1, 0.03)), darkTimber)).position.set(0.92, 1.26, -0.04);
  addSolid(intactFrame, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.04, 0.20, 0.28, 1, 0.03)), darkTimber)).position.set(0, 2.50, -0.04);

  // Wrecked doorway surround (jagged broken planks + side debris, visible when `wreck` active)
  const wreckedFrame = new THREE.Group();
  wreckedFrame.visible = false;
  bathdoor.add(wreckedFrame);
  const brokenPlankMat = gloss({ base: '#5a3620', roughness: 0.72, clearcoat: 0.1 });
  const splinters = [
    [-1.42, 0.75, -0.04, 0.36, 1.5, 0.14, 0.14],
    [-1.36, 2.05, -0.04, 0.42, 1.2, 0.14, -0.22],
    [1.40, 0.85, -0.04, 0.38, 1.6, 0.14, -0.18],
    [1.35, 2.15, -0.04, 0.44, 1.1, 0.14, 0.24],
    [-0.75, 2.74, -0.04, 0.95, 0.32, 0.14, -0.16],
    [0.72, 2.76, -0.04, 0.98, 0.30, 0.14, 0.19],
    [0.05, 2.82, -0.04, 0.72, 0.26, 0.14, -0.08],
  ];
  for (const [sx, sy, sz, sw, sh, sd, rz] of splinters) {
    const sp = addSolid(wreckedFrame, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw, sh, sd)), brokenPlankMat));
    sp.position.set(sx, sy, sz);
    sp.rotation.z = rz;
  }
  // Splintered wood chunks on floor to the sides (leaving |x| < 1.15 completely open for corridor.door)
  for (const [dx, dz, ry, len] of [[-1.55, 0.55, 0.4, 0.95], [1.45, 0.45, -0.5, 1.05], [-1.75, 1.15, 0.85, 0.72], [1.65, 1.10, -0.75, 0.80]]) {
    const deb = addSolid(wreckedFrame, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.08, 0.22)), brokenPlankMat));
    deb.position.set(dx, 0.04, dz);
    deb.rotation.y = ry;
  }

  // Door leaf (slab + iron bands + brass handle + DO NOT DISTURB sign + small bull skull)
  const doorLeaf = new THREE.Group();
  doorLeaf.position.set(0, 1.22, 0);
  bathdoor.add(doorLeaf);

  const doorWoodMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makePlankTex('clover:bathDoorWood', '#683f23', 'rgba(20,10,4,0.5)', 2, 3, disposables),
    roughness: 0.48,
    clearcoat: 0.28,
  }));
  addSolid(doorLeaf, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.66, 2.42, 0.12, 2, 0.03)), doorWoodMat));
  // Horizontal iron straps + brass knob
  for (const sy of [-0.72, 0.72]) {
    addSolid(doorLeaf, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.58, 0.10, 0.14, 1, 0.02)), ironMat)).position.y = sy;
  }
  addSolid(doorLeaf, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 10, 8)), brassMat)).position.set(0.62, -0.18, 0.09);

  // Hand-painted "DO NOT DISTURB" sign mounted at y = 1.76 (above standing actor's head y = 1.46)
  const signTex = makeSignTexture({
    width: 768,
    height: 288,
    bg: '#efe3c6',
    border: '#3a2214',
    borderWidth: 16,
    lines: [
      { text: 'DO NOT', px: 82, y: 92, color: '#8a1c1c' },
      { text: 'DISTURB', px: 88, y: 196, color: '#24140e' },
    ],
  });
  disposables.push(signTex);
  const signMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: signTex,
    color: 0x8a8278, // darkened: sign blew out under the corridor fills in close-up
    roughness: 0.56,
    clearcoat: 0.15,
  }));
  const signBoard = addSolid(doorLeaf, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.35, 0.03)), signMat));
  signBoard.position.set(0, 0.54, 0.072);
  signBoard.userData.readable = 'DO NOT DISTURB';

  // Small bull skull mounted above the sign (local y = 0.94 -> world y = 2.16)
  const miniSkull = new THREE.Group();
  miniSkull.position.set(0, 0.94, 0.085);
  addSolid(miniSkull, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.26, 0.28, 0.14, 1, 0.05)), boneMat));
  addSolid(miniSkull, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.14, 0.14, 0.12, 1, 0.03)), boneMat)).position.set(0, -0.13, 0.02);
  for (const sx of [-1, 1]) {
    const h = addSolid(miniSkull, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.055, 0.28, 7)), boneMat));
    h.position.set(sx * 0.22, 0.10, 0.02);
    h.rotation.z = sx * -0.95;
  }
  doorLeaf.add(miniSkull);

  // Steam wisps pouring from the open doorway after `blast` or `wreck` (pure function of tRel)
  const steamCount = 18;
  const steamMesh = new THREE.InstancedMesh(
    trackGeo(new THREE.SphereGeometry(0.22, 9, 7)),
    trackMat(new THREE.MeshPhysicalMaterial({
      color: 0xcfd6dd, // was near-white at 0.58 and blew out the whole doorway
      roughness: 0.9,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    })),
    steamCount
  );
  steamMesh.frustumCulled = false;
  steamMesh.visible = false;
  bathdoor.add(steamMesh);
  // Dim bathroom interior behind the doorway: without it the open door showed the bright sky dome
  const bathBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 3.0, 1.6)), gloss({ base: '#3f5a58', roughness: 0.7 }));
  bathBack.material.side = THREE.BackSide;
  bathBack.position.set(0, 1.5, -0.95);
  bathdoor.add(bathBack);
  const stRand = rng('clover:bathSteam');
  const steamParticles = Array.from({ length: steamCount }, () => ({
    x0: (stRand() - 0.5) * 1.35,
    y0: 0.25 + stRand() * 1.95,
    sp: 0.9 + stRand() * 1.1,
    ph: stRand() * Math.PI * 2,
    s: 0.65 + stRand() * 0.75,
  }));
  const stDummy = new THREE.Object3D();

  bathdoor.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      bathdoor.visible = false;
      return;
    }
    bathdoor.visible = true;

    const wr = lastAnim(raw, 'wreck', tRel);
    const bl = lastAnim(raw, 'blast', tRel);

    let steamT = null;
    if (wr) {
      intactFrame.visible = false;
      wreckedFrame.visible = true;
      doorLeaf.visible = false;
      steamT = null; // wrecked doorway stays clear so Yami's face reads
    } else if (bl) {
      intactFrame.visible = true;
      wreckedFrame.visible = false;
      const dt = Math.max(0, tRel - (bl.t ?? 0));
      const flyDur = 0.65;
      if (dt < flyDur) {
        const u = clamp(dt / flyDur, 0, 1);
        const k = ease.outCubic(u);
        doorLeaf.visible = true;
        // Flies toward camera (+Z) and up-right so it clears the lens by > 2.5 m
        doorLeaf.position.set(lerp(0, 4.4, k), lerp(1.22, 3.8, k), lerp(0, 10.5, u));
        doorLeaf.rotation.set(-u * 6.5, u * 4.2, -u * 5.0);
      } else {
        doorLeaf.visible = false;
      }
      steamT = dt;
    } else {
      intactFrame.visible = true;
      wreckedFrame.visible = false;
      doorLeaf.visible = true;
      doorLeaf.position.set(0, 1.22, 0);
      doorLeaf.rotation.set(0, 0, 0);
    }

    if (steamT !== null && steamT >= 0) {
      steamMesh.visible = true;
      const ramp = clamp(steamT / 0.35, 0, 1);
      for (let i = 0; i < steamCount; i++) {
        const p = steamParticles[i];
        const age = ((steamT * p.sp + i * 0.13) % 1.8) / 1.8;
        stDummy.position.set(
          p.x0 * (1 + age * 0.6) + Math.sin(steamT * 2.2 + p.ph) * 0.18,
          p.y0 + age * 0.95,
          -0.25 + age * 1.3 // shorter travel: steam reaching the lens hid faces
        );
        const settle = clamp(1 - (steamT - 2.0) / 2.5, 0.3, 1); // thins out after the burst
        const sc = p.s * ramp * settle * (0.45 + age * 1.15) * (1 - Math.pow(age, 3));
        stDummy.scale.setScalar(Math.max(0.001, sc));
        stDummy.updateMatrix();
        steamMesh.setMatrixAt(i, stDummy.matrix);
      }
      steamMesh.instanceMatrix.needsUpdate = true;
    } else {
      steamMesh.visible = false;
    }
  };

  // Standing anchors in open floor (corridor.door is 0.59 m clear ahead of door slab at z=-5.49)
  anchors['corridor.q1'] = [ZONE_CORRIDOR[0] - 1.15, 0, -3.50];
  anchors['corridor.q2'] = [ZONE_CORRIDOR[0] - 0.55, 0, -2.30];
  anchors['corridor.q3'] = [ZONE_CORRIDOR[0] + 0.05, 0, -1.10];
  anchors['corridor.q4'] = [ZONE_CORRIDOR[0] + 0.65, 0, 0.10];
  anchors['corridor.q5'] = [ZONE_CORRIDOR[0] + 1.25, 0, 1.30];
  anchors['corridor.door'] = [ZONE_CORRIDOR[0], 0, -4.90];
  anchors['corridor.front'] = [ZONE_CORRIDOR[0], 0, 2.80];

  return bathdoor;
}

// ============================================================================
// Zone 10: Hideout Yard (`[720, 0, 0]`) — Gothic hideout, forest, golem, hill
// ============================================================================

function buildYardZone(group, anchors, trackGeo, trackMat, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_YARD);
  group.add(z);

  buildZoneSkyDome(z, '#3b82d8', '#96ccf2', '#7ab45e', trackGeo, trackMat);

  const grassMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeMottledGroundTex('clover:yardGrass', '#508a38', '#3c6e29', '#786640', 8, 8, disposables),
    roughness: 0.62,
    clearcoat: 0.14,
  }));
  const ground = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(29.7, 48)), grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  z.add(ground);

  const hillMat = gloss({ base: '#448232', roughness: 0.62, clearcoat: 0.15 });
  const barkMat = gloss({ base: '#5a3a22', roughness: 0.65, clearcoat: 0.18 });
  const leafMats = [
    gloss({ base: '#388230', roughness: 0.44, clearcoat: 0.42 }),
    gloss({ base: '#4c9c3d', roughness: 0.42, clearcoat: 0.44 }),
    gloss({ base: '#2b6624', roughness: 0.48, clearcoat: 0.38 }),
  ];
  const stoneMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeStoneWallTex('clover:yardStone', '#6c6872', '#34323b', 2, 2, disposables),
    roughness: 0.64,
    clearcoat: 0.18,
  }));
  const darkWood = trackMat(new THREE.MeshPhysicalMaterial({
    map: makePlankTex('clover:yardWood', '#42291c', 'rgba(12,6,4,0.48)', 2, 2, disposables),
    roughness: 0.56,
    clearcoat: 0.22,
  }));
  const roofSlateMat = gloss({ base: '#2d3144', roughness: 0.48, clearcoat: 0.32 });
  const winGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffd272, toneMapped: false }));
  const boneMat = gloss({ base: '#e8e0cf', roughness: 0.48, clearcoat: 0.28 });

  // 360° perimeter hills inside r = 23..28.4 m (zero edge/void from WS at 28 mm in any direction)
  buildHorizonRing(z, 26, 23.0, 28.2, 4.2, 7.6, hillMat, trackGeo, 'clover:yardHills');

  // Fluffy clouds in the yard sky
  const cloudMat = gloss({ base: '#faf8f2', roughness: 0.48, clearcoat: 0.22 });
  for (const [cx, cy, cz, sc] of [[-12, 14, -18, 1.3], [13, 15, -16, 1.2], [-14, 13, 6, 1.1], [15, 14, 5, 1.15]]) {
    const cl = buildCloudCluster(sc, cloudMat, trackGeo);
    cl.position.set(cx, cy, cz);
    z.add(cl);
  }

  // Irregular stone stepping pads toward hideout door (no straight light stripes)
  const padRand = rng('clover:yardPads');
  for (let i = 0; i < 6; i++) {
    const st = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35 + padRand() * 0.12, 0.38 + padRand() * 0.12, 0.05, 7)), stoneMat), false, true);
    st.position.set(6.4 + (padRand() - 0.5) * 0.5, 0.025, 2.4 + i * 0.9);
    st.rotation.y = padRand() * Math.PI;
  }

  // Crooked multi-storey gothic Black Bulls hideout building (`[+6.4, 0, +0.2]`, front door at `[6.4, 0, +2.0]`)
  const hideoutBldg = new THREE.Group();
  hideoutBldg.position.set(6.4, 0, 0.2);
  z.add(hideoutBldg);
  // Ground hall
  addSolid(hideoutBldg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.6, 3.2, 3.6, 2, 0.08)), stoneMat)).position.set(0, 1.6, 0);
  addSolid(hideoutBldg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.45, 2.2, 0.16, 1, 0.04)), darkWood)).position.set(0, 1.1, 1.82);
  // Bull skull emblem over front door
  addSolid(hideoutBldg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.55, 0.55, 0.25, 1, 0.08)), boneMat)).position.set(0, 2.55, 1.88);
  for (const sx of [-1, 1]) {
    const bh = addSolid(hideoutBldg, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.55, 7)), boneMat));
    bh.position.set(sx * 0.44, 2.75, 1.9);
    bh.rotation.z = sx * -0.95;
  }
  // Crooked cantilevered 2nd storey
  const s2 = new THREE.Group();
  s2.position.set(-0.2, 3.2, 0);
  s2.rotation.z = -0.055;
  addSolid(s2, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.9, 2.5, 3.8, 2, 0.08)), darkWood)).position.y = 1.25;
  const r2 = addSolid(s2, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.4, 2.2, 4)), roofSlateMat));
  r2.rotation.y = Math.PI / 4;
  r2.position.y = 3.5;
  hideoutBldg.add(s2);
  // Leaning gothic side turret + spire
  const turret = new THREE.Group();
  turret.position.set(2.35, 0, -0.4);
  turret.rotation.z = 0.065;
  addSolid(turret, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.05, 1.25, 7.6, 10)), stoneMat)).position.y = 3.8;
  addSolid(turret, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.35, 2.6, 10)), roofSlateMat)).position.y = 8.9;
  hideoutBldg.add(turret);
  // Glowing amber gothic windows
  for (const [wx, wy, wz] of [[-1.35, 1.8, 1.82], [1.35, 1.8, 1.82], [-1.0, 4.4, 1.92], [1.0, 4.4, 1.92], [2.35, 6.2, 0.72]]) {
    const win = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.5, 0.85, 0.08, 1, 0.02)), winGlowMat);
    win.position.set(wx, wy, wz);
    hideoutBldg.add(win);
  }

  // Forest edge trees surrounding left, rear-sides & right (keeping central yard x=-4.8..+4.8, z=-9..+14 clear)
  const trRand = rng('clover:yardTrees');
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + (trRand() - 0.5) * 0.14;
    const r = 13.0 + trRand() * 8.5;
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    if (Math.abs(tx) < 5.6 && tz > -3.0) continue; // keep camera & yard clearing open
    if (tx > 2.5 && tx < 10.5 && tz > -3.5 && tz < 5.5) continue; // keep hideout clear
    if (Math.abs(tx - 0.8) < 11.5 && tz < -10.5) continue; // keep big round hill clear
    const tree = buildRoundTree(4.6 + trRand() * 2.4, 0.34 + trRand() * 0.12, leafMats, barkMat, trackGeo, `clover:ydTr:${i}`);
    tree.position.set(tx, 0, tz);
    z.add(tree);
  }
  // Extra dense forest trees on left edge for Asta/golem forest entrance
  for (const [tx, tz, h] of [[-6.8, -6.5, 5.4], [-8.4, -3.5, 5.8], [-7.2, 0.5, 5.0], [-9.2, -9.0, 6.2]]) {
    const tree = buildRoundTree(h, 0.38, leafMats, barkMat, trackGeo, `clover:ydForest:${tx}:${tz}`);
    tree.position.set(tx, 0, tz);
    z.add(tree);
  }

  // Additional distinct yard props: stone well, wooden barrels, fence segments, boulders, training dummy
  const well = new THREE.Group();
  well.position.set(3.2, 0, -4.6);
  addSolid(well, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.74, 0.82, 12)), stoneMat)).position.y = 0.41;
  addSolid(well, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.10, 0.10, 1.5, 6)), darkWood)).position.set(-0.55, 1.15, 0);
  addSolid(well, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.10, 0.10, 1.5, 6)), darkWood)).position.set(0.55, 1.15, 0);
  addSolid(well, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.95, 0.7, 4)), roofSlateMat)).position.y = 2.05;
  z.add(well);

  addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.42, 0.86, 10)), darkWood)).position.set(4.1, 0.43, 1.2);
  addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.7, 0.6, 0.7, 1, 0.03)), darkWood)).position.set(3.9, 0.3, 2.05);

  // Wooden fence on left yard edge
  for (let fz = -2.0; fz <= 4.0; fz += 1.5) {
    addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.08, 0.9, 6)), darkWood)).position.set(-5.2, 0.45, fz);
  }
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 6.2)), darkWood)).position.set(-5.2, 0.68, 1.0);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 6.2)), darkWood)).position.set(-5.2, 0.36, 1.0);

  // Mossy boulders & straw training dummy
  const rockMat = gloss({ base: '#5f6468', roughness: 0.72, clearcoat: 0.1 });
  for (const [rx, rz, rs] of [[-5.6, -5.0, 0.75], [-6.2, 3.2, 0.65], [9.8, -5.2, 0.85]]) {
    const rk = addSolid(z, new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(rs, 0)), rockMat));
    rk.position.set(rx, rs * 0.45, rz);
    rk.scale.set(1.25, 0.8, 1.0);
  }
  const dummy = new THREE.Group();
  dummy.position.set(-4.4, 0, -0.5);
  addSolid(dummy, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.5, 6)), darkWood)).position.y = 0.75;
  addSolid(dummy, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.26, 0.75, 8)), gloss({ base: '#c9a452', roughness: 0.75 }))).position.y = 1.05;
  addSolid(dummy, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.1, 0.1)), darkWood)).position.y = 1.25;
  z.add(dummy);

  // ==========================================================================
  // Diagonal Cut Helper for `golem` and `hill`
  // ==========================================================================
  const cutNLen = Math.hypot(0.45, 0.893);
  const CUT_N = [0.45 / cutNLen, 0.893 / cutNLen, 0]; // slopes down-right (-26.7 deg) matching rift
  const CUT_SLIDE_DIR = [CUT_N[1], -CUT_N[0], 0]; // [+0.893, -0.45, 0]

  const cutCapInkMat = gloss({ base: '#19141d', roughness: 0.75, clearcoat: 0.08 });
  const hillCapMat = gloss({ base: '#2c1e18', roughness: 0.82, clearcoat: 0.05 });
  const cutFlashMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xb678ff, toneMapped: false, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  const dustMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0xc9beae, roughness: 0.92, transparent: true, opacity: 0.75, depthWrite: false }));

  // ==========================================================================
  // Prop `golem`: ~6 m chunky mossy stone golem (`walk`, `punch`, `split`)
  // ==========================================================================
  anchors['yard.yami'] = [ZONE_YARD[0] + 6.4, 0, 2.85];
  anchors['yard.asta'] = [ZONE_YARD[0] - 2.3, 0, 3.80];
  anchors['yard.noelle'] = [ZONE_YARD[0] - 0.4, 0, 4.20];
  anchors['yard.magna'] = [ZONE_YARD[0] + 1.5, 0, 3.80];
  anchors['yard.golem'] = [ZONE_YARD[0] - 0.8, 0, -2.20];

  const golem = new THREE.Group();
  golem.position.set(...anchors['yard.golem']);
  group.add(golem);

  const golemLowerPivot = new THREE.Group();
  golemLowerPivot.position.set(0, 1.2, 0);
  const golemLower = new THREE.Group();
  golemLower.position.set(0, -1.2, 0);
  golemLowerPivot.add(golemLower);

  const golemUpperPivot = new THREE.Group();
  golemUpperPivot.position.set(0, 3.6, 0);
  const golemUpper = new THREE.Group();
  golemUpper.position.set(0, -3.6, 0);
  golemUpperPivot.add(golemUpper);

  golem.add(golemLowerPivot, golemUpperPivot);

  const gStoneMat = gloss({ base: '#6e7278', roughness: 0.72, clearcoat: 0.12 });
  const gDarkStone = gloss({ base: '#4d5158', roughness: 0.76, clearcoat: 0.1 });
  const gMossMat = gloss({ base: '#447d2f', roughness: 0.68, clearcoat: 0.14 });
  const gEyeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff5a1e, toneMapped: false }));

  const GOLEM_CUT_D = 2.83;
  const _m = new THREE.Matrix4();
  const _p = new THREE.Vector3();
  const _q = new THREE.Quaternion();
  const _e = new THREE.Euler();
  const _s = new THREE.Vector3();

  function addSlicedGolemPart(geo, pos, rot, scale, mat) {
    _e.set(rot[0], rot[1], rot[2]);
    _q.setFromEuler(_e);
    _p.set(pos[0], pos[1], pos[2]);
    _s.set(scale[0], scale[1], scale[2]);
    _m.compose(_p, _q, _s);
    const { upperGeo, lowerGeo, upperCapGeo, lowerCapGeo } = clipConvexGeoByPlane(geo, _m, CUT_N, GOLEM_CUT_D);
    if (upperGeo) addSolid(golemUpper, new THREE.Mesh(trackGeo(upperGeo), mat));
    if (lowerGeo) addSolid(golemLower, new THREE.Mesh(trackGeo(lowerGeo), mat));
    if (upperCapGeo) addSolid(golemUpper, new THREE.Mesh(trackGeo(upperCapGeo), cutCapInkMat));
    if (lowerCapGeo) addSolid(golemLower, new THREE.Mesh(trackGeo(lowerCapGeo), cutCapInkMat));
  }

  const gBox = new RoundedBoxGeometry(1, 1, 1, 2, 0.14);
  const gRock = new THREE.DodecahedronGeometry(1, 0);
  // Legs & giant feet
  addSlicedGolemPart(gBox, [-0.95, 0.35, 0.15], [0, 0, 0], [1.15, 0.7, 1.45], gDarkStone);
  addSlicedGolemPart(gBox, [0.95, 0.35, 0.15], [0, 0, 0], [1.15, 0.7, 1.45], gDarkStone);
  addSlicedGolemPart(gBox, [-0.95, 1.35, 0], [0, 0, 0.04], [1.05, 1.45, 1.05], gStoneMat);
  addSlicedGolemPart(gBox, [0.95, 1.35, 0], [0, 0, -0.04], [1.05, 1.45, 1.05], gStoneMat);
  // Pelvis & chunky barrel torso
  addSlicedGolemPart(gBox, [0, 2.35, 0], [0, 0, 0], [2.65, 1.0, 1.65], gDarkStone);
  addSlicedGolemPart(gBox, [0, 3.75, 0], [0, 0, 0], [3.3, 2.05, 1.95], gStoneMat);
  // Broad boulder shoulders
  addSlicedGolemPart(gRock, [-2.05, 4.35, 0], [0.2, 0.4, 0], [1.05, 0.95, 0.95], gStoneMat);
  addSlicedGolemPart(gRock, [2.05, 4.35, 0], [-0.2, -0.3, 0], [1.05, 0.95, 0.95], gStoneMat);
  // Left hanging arm (crossed by the diagonal cut!)
  addSlicedGolemPart(gBox, [-2.25, 3.25, 0.1], [0, 0, 0.08], [0.95, 1.55, 0.95], gStoneMat);
  addSlicedGolemPart(gBox, [-2.35, 1.95, 0.2], [0, 0, 0.04], [1.1, 1.35, 1.1], gDarkStone);
  // Chunky head + heavy brow + jaw (y = 4.8..6.0)
  addSlicedGolemPart(gBox, [0, 5.32, 0.12], [0, 0, 0], [1.55, 1.28, 1.38], gStoneMat);
  addSlicedGolemPart(gBox, [0, 5.72, 0.72], [0, 0, 0], [1.45, 0.36, 0.42], gDarkStone);
  // Mossy clusters on shoulders, head, leg, torso
  addSlicedGolemPart(gRock, [-1.95, 5.05, 0.25], [0, 0.5, 0], [0.75, 0.42, 0.65], gMossMat);
  addSlicedGolemPart(gRock, [1.85, 5.0, -0.2], [0.2, 0, 0.3], [0.72, 0.4, 0.62], gMossMat);
  addSlicedGolemPart(gRock, [-0.35, 5.95, 0.1], [0, 0, 0.2], [0.85, 0.3, 0.68], gMossMat);
  addSlicedGolemPart(gRock, [-1.1, 1.75, 0.48], [0.3, 0, 0], [0.55, 0.42, 0.35], gMossMat);
  addSlicedGolemPart(gRock, [0.95, 3.25, 0.95], [0, 0.2, 0], [0.75, 0.55, 0.35], gMossMat);
  gBox.dispose();
  gRock.dispose();

  // Glowing angry eyes on golemUpper head
  const golemEyes = [];
  for (const ex of [-0.36, 0.36]) {
    const eye = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.32, 0.18, 0.14, 1, 0.04)), gEyeMat);
    eye.position.set(ex, 5.42, 0.84);
    eye.rotation.z = ex < 0 ? -0.18 : 0.18;
    golemUpper.add(eye);
    golemEyes.push(eye);
  }

  // Right arm pivot on golemUpper (above the diagonal cut so `punch` swings cleanly!)
  const golemArmR = new THREE.Group();
  golemArmR.position.set(2.25, 4.15, 0);
  golemUpper.add(golemArmR);
  addSolid(golemArmR, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.95, 1.25, 0.95, 2, 0.12)), gStoneMat)).position.set(0, -0.55, 0.05);
  addSolid(golemArmR, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.18, 1.25, 1.18, 2, 0.14)), gDarkStone)).position.set(0.08, -1.65, 0.15);

  // Diagonal slash flash along cut plane
  const golemCutFlash = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.6, 0.18)), cutFlashMat);
  golemCutFlash.position.set(0, GOLEM_CUT_D / CUT_N[1], 0.95);
  golemCutFlash.rotation.z = -Math.atan2(CUT_N[0], CUT_N[1]);
  golemCutFlash.visible = false;
  golem.add(golemCutFlash);

  // Golem split/punch dust puffs (InstancedMesh)
  const gDustCount = 18;
  const gDustMesh = new THREE.InstancedMesh(trackGeo(new THREE.SphereGeometry(0.45, 8, 7)), dustMat, gDustCount);
  gDustMesh.frustumCulled = false;
  gDustMesh.visible = false;
  golem.add(gDustMesh);
  const gdRand = rng('clover:golemDust');
  const gDustEntries = Array.from({ length: gDustCount }, () => ({
    vx: (gdRand() - 0.5) * 4.8,
    vy: 0.6 + gdRand() * 2.8,
    vz: (gdRand() - 0.3) * 3.2,
    s: 0.55 + gdRand() * 0.95,
  }));
  const gdDummy = new THREE.Object3D();

  golem.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      golem.visible = false;
      return;
    }
    golem.visible = true;

    const wk = lastAnim(raw, 'walk', tRel);
    const pn = lastAnim(raw, 'punch', tRel);
    const sp = lastAnim(raw, 'split', tRel);

    // Base position from walk or default anchor
    let basePos = [...anchors['yard.golem']];
    let walkBob = 0;
    let walkWaddle = 0;
    if (wk) {
      const fromPos = resolvePos(wk.from, anchors, anchors['yard.golem']);
      const toPos = resolvePos(wk.to, anchors, anchors['yard.golem']);
      const dur = Math.max(0.2, wk.dur ?? 1.6);
      const dt = clamp(tRel - (wk.t ?? 0), 0, dur);
      const u = clamp(dt / dur, 0, 1);
      const k = ease.linear(u);
      basePos = [lerp(fromPos[0], toPos[0], k), lerp(fromPos[1], toPos[1], k), lerp(fromPos[2], toPos[2], k)];
      if (u > 0 && u < 1) {
        const step = Math.sin(dt * 8.5);
        walkBob = Math.abs(step) * 0.24;
        walkWaddle = step * 0.065;
      }
    }

    golem.position.set(basePos[0], basePos[1] + walkBob, basePos[2]);
    golem.rotation.set(0, 0, walkWaddle);

    // Punch animation (pure function of tRel)
    let armRotX = 0;
    let armRotZ = -0.08;
    let bodyLeanX = 0;
    if (pn && !sp) {
      const dt = Math.max(0, tRel - (pn.t ?? 0));
      if (dt < 0.22) {
        const u = ease.outCubic(clamp(dt / 0.22, 0, 1));
        armRotX = lerp(0, 0.55, u);
        bodyLeanX = lerp(0, -0.08, u);
      } else if (dt < 0.45) {
        const u = ease.outExpo(clamp((dt - 0.22) / 0.23, 0, 1));
        armRotX = lerp(0.55, -1.48, u);
        armRotZ = lerp(-0.08, 0.14, u);
        bodyLeanX = lerp(-0.08, 0.14, u);
      } else {
        const u = ease.inOutSine(clamp((dt - 0.45) / 0.45, 0, 1));
        armRotX = lerp(-1.48, 0, u);
        armRotZ = lerp(0.14, -0.08, u);
        bodyLeanX = lerp(0.14, 0, u);
      }
    } else if (wk && tRel - (wk.t ?? 0) < (wk.dur ?? 1.6)) {
      armRotX = Math.sin((tRel - (wk.t ?? 0)) * 8.5) * 0.35;
    }

    golemArmR.rotation.set(armRotX, 0, armRotZ);

    // Split animation (pure function of tRel)
    if (sp && tRel >= (sp.t ?? 0)) {
      const dt = tRel - (sp.t ?? 0);
      golemCutFlash.visible = dt < 0.26;
      golemCutFlash.scale.set(1, dt < 0.12 ? 1.5 : 0.7, 1);

      // Phase 1 (0.08..0.55s): upper half slides cleanly down-right along the diagonal cut
      const slideU = ease.outCubic(clamp((dt - 0.08) / 0.45, 0, 1));
      // Phase 2 (0.48..1.35s): both halves fall apart & tip
      const fallU = ease.inOutCubic(clamp((dt - 0.48) / 0.85, 0, 1));

      const upX = CUT_SLIDE_DIR[0] * (1.25 * slideU + 1.55 * fallU);
      const upY = CUT_SLIDE_DIR[1] * (1.25 * slideU) - 1.95 * fallU * fallU;
      const upZ = 0.45 * fallU;
      golemUpperPivot.position.set(upX, 3.6 + upY, upZ);
      golemUpperPivot.rotation.set(0.20 * fallU, 0, -0.82 * fallU);

      golemLowerPivot.position.set(-0.28 * fallU, 1.2 - 0.10 * fallU, -0.22 * fallU);
      golemLowerPivot.rotation.set(-0.12 * fallU, 0, 0.30 * fallU);

      for (const eye of golemEyes) eye.visible = dt < 0.55;

      // Dust puffs from cut & impact
      if (dt >= 0.08 && dt < 1.75) {
        gDustMesh.visible = true;
        const dAge = (dt - 0.08) / 1.67;
        for (let i = 0; i < gDustCount; i++) {
          const p = gDustEntries[i];
          gdDummy.position.set(p.vx * dAge, 2.5 + p.vy * dAge - 1.2 * dAge * dAge, p.vz * dAge);
          const sc = p.s * Math.sin(clamp(dAge, 0, 1) * Math.PI) * 1.4;
          gdDummy.scale.setScalar(Math.max(0.001, sc));
          gdDummy.updateMatrix();
          gDustMesh.setMatrixAt(i, gdDummy.matrix);
        }
        gDustMesh.instanceMatrix.needsUpdate = true;
      } else {
        gDustMesh.visible = false;
      }
    } else {
      golemCutFlash.visible = false;
      gDustMesh.visible = false;
      golemUpperPivot.position.set(0, 3.6, 0);
      golemUpperPivot.rotation.set(bodyLeanX, 0, 0);
      golemLowerPivot.position.set(0, 1.2, 0);
      golemLowerPivot.rotation.set(0, 0, 0);
      for (const eye of golemEyes) eye.visible = true;
    }
  };

  // ==========================================================================
  // Prop `hill`: Big round green hill behind golem & hideout (`split { t }`)
  // ==========================================================================
  const hill = new THREE.Group();
  hill.position.set(ZONE_YARD[0] + 0.8, 0, -16.5);
  group.add(hill);

  const hillLower = new THREE.Group();
  const hillUpper = new THREE.Group();
  hill.add(hillLower, hillUpper);

  const HILL_CUT_D = 4.65;
  const hSphere = new THREE.SphereGeometry(1, 24, 18);
  _e.set(0, 0, 0);
  _q.setFromEuler(_e);
  _p.set(0, 0, 0);
  _s.set(11.8, 8.6, 6.4);
  _m.compose(_p, _q, _s);
  const hSliced = clipConvexGeoByPlane(hSphere, _m, CUT_N, HILL_CUT_D);
  hSphere.dispose();
  if (hSliced.upperGeo) addSolid(hillUpper, new THREE.Mesh(trackGeo(hSliced.upperGeo), hillMat), false, true);
  if (hSliced.lowerGeo) addSolid(hillLower, new THREE.Mesh(trackGeo(hSliced.lowerGeo), hillMat), false, true);
  if (hSliced.upperCapGeo) addSolid(hillUpper, new THREE.Mesh(trackGeo(hSliced.upperCapGeo), hillCapMat), false, true);
  if (hSliced.lowerCapGeo) addSolid(hillLower, new THREE.Mesh(trackGeo(hSliced.lowerCapGeo), hillCapMat), false, true);

  const hillCutFlash = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(18.5, 0.35)), cutFlashMat);
  hillCutFlash.position.set(0, HILL_CUT_D / CUT_N[1], 5.6);
  hillCutFlash.rotation.z = -Math.atan2(CUT_N[0], CUT_N[1]);
  hillCutFlash.visible = false;
  hill.add(hillCutFlash);

  const hDustCount = 22;
  const hDustMesh = new THREE.InstancedMesh(trackGeo(new THREE.SphereGeometry(0.75, 8, 7)), dustMat, hDustCount);
  hDustMesh.frustumCulled = false;
  hDustMesh.visible = false;
  hill.add(hDustMesh);
  const hdRand = rng('clover:hillDust');
  const hDustEntries = Array.from({ length: hDustCount }, (_, idx) => {
    const u = (idx / (hDustCount - 1)) * 2 - 1;
    const xBase = u * 7.5;
    const yBase = (HILL_CUT_D - CUT_N[0] * xBase) / CUT_N[1];
    return {
      x: xBase,
      y: yBase,
      z: 3.5 + hdRand() * 2.2,
      vy: 0.8 + hdRand() * 1.4,
      s: 0.65 + hdRand() * 0.9,
    };
  });

  hill.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      hill.visible = false;
      return;
    }
    hill.visible = true;

    const sp = lastAnim(raw, 'split', tRel);
    if (sp && tRel >= (sp.t ?? 0)) {
      const dt = tRel - (sp.t ?? 0);
      hillCutFlash.visible = dt < 0.25;
      const slideU = ease.outCubic(clamp((dt - 0.06) / 0.65, 0, 1));
      hillUpper.position.set(CUT_SLIDE_DIR[0] * 2.5 * slideU, CUT_SLIDE_DIR[1] * 2.5 * slideU, 0);
      hillUpper.rotation.set(0, 0, -0.09 * slideU);

      if (dt >= 0.06 && dt < 1.8) {
        hDustMesh.visible = true;
        const dAge = (dt - 0.06) / 1.74;
        for (let i = 0; i < hDustCount; i++) {
          const p = hDustEntries[i];
          gdDummy.position.set(p.x + slideU * 0.8, p.y + p.vy * dAge, p.z);
          const sc = p.s * Math.sin(clamp(dAge, 0, 1) * Math.PI) * 1.6;
          gdDummy.scale.setScalar(Math.max(0.001, sc));
          gdDummy.updateMatrix();
          hDustMesh.setMatrixAt(i, gdDummy.matrix);
        }
        hDustMesh.instanceMatrix.needsUpdate = true;
      } else {
        hDustMesh.visible = false;
      }
    } else {
      hillCutFlash.visible = false;
      hDustMesh.visible = false;
      hillUpper.position.set(0, 0, 0);
      hillUpper.rotation.set(0, 0, 0);
    }
  };

  return { golem, hill };
}

// ============================================================================
// Zone 11: Toilet Room (`[800, 0, 0]`) — Tiled bath, ~40-toilet mountain, mop
// ============================================================================

function buildToiletroomZone(group, anchors, trackGeo, trackMat, updaters, disposables) {
  const z = new THREE.Group();
  z.position.set(...ZONE_TOILETROOM);
  group.add(z);

  const floorTileMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeTileTex('clover:trFloor', '#7fa8a6', '#6f9896', '#3e5a5c', 6, 5, 8, disposables),
    roughness: 0.42,
    clearcoat: 0.35,
  }));
  const wallTileMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: makeTileTex('clover:trWall', '#9cc9c3', '#8bbab4', '#4f7470', 6, 4, 3, disposables),
    roughness: 0.45,
    clearcoat: 0.32,
  }));
  const ceilingMat = gloss({ base: '#8fa6ad', roughness: 0.65, clearcoat: 0.1 });
  const trimMat = gloss({ base: '#6f8594', roughness: 0.5, clearcoat: 0.25 });
  const woodMat = gloss({ base: '#70492a', roughness: 0.52, clearcoat: 0.25 });
  const chromeMat = gloss({ base: '#d2d8e0', metal: 0.9, roughness: 0.18 });
  const porcelainA = gloss({ base: '#dfe4ea', roughness: 0.4, clearcoat: 0.3 }); // high gloss turned the pile into white mush
  const porcelainB = gloss({ base: '#cfd6de', roughness: 0.42, clearcoat: 0.28 });
  const bowlHoleMat = gloss({ base: '#2c343e', roughness: 0.45, clearcoat: 0.2 });

  // Enclosed long bathroom (x = -5..+5, z = -8.5..+9.5, y = 0..6.2) — zero void at 28 mm
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(10.2, 18.2)), floorTileMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0.5);
  floor.receiveShadow = true;
  z.add(floor);

  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.4, 0.3, 18.4)), ceilingMat), false, true).position.set(0, 6.35, 0.5);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.4, 6.4, 0.3)), wallTileMat), false, true).position.set(0, 3.2, -8.65);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.4, 6.4, 0.3)), wallTileMat), false, true).position.set(0, 3.2, 9.65);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 6.4, 18.4)), wallTileMat), false, true).position.set(-5.15, 3.2, 0.5);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 6.4, 18.4)), wallTileMat), false, true).position.set(5.15, 3.2, 0.5);

  // Baseboard trim along walls
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.1, 0.18, 0.08)), trimMat)).position.set(0, 0.09, -8.48);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.18, 18.1)), trimMat)).position.set(-4.98, 0.09, 0.5);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.18, 18.1)), trimMat)).position.set(4.98, 0.09, 0.5);

  // Shared porcelain toilet builder (~42 toilets stacked into a comic mountain!)
  const tBaseGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.21, 0.24, 12));
  const tBowlGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.15, 0.24, 14));
  const tHoleGeo = trackGeo(new THREE.CylinderGeometry(0.17, 0.13, 0.03, 12));
  const tSeatGeo = trackGeo(new THREE.TorusGeometry(0.20, 0.036, 8, 16));
  const tTankGeo = trackGeo(new RoundedBoxGeometry(0.48, 0.42, 0.22, 2, 0.04));
  const tLidGeo = trackGeo(new RoundedBoxGeometry(0.51, 0.06, 0.25, 1, 0.02));
  const tLeverGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.025, 0.025));

  function makeToiletMesh(porcelainMat, openLid = false) {
    const tg = new THREE.Group();
    addSolid(tg, new THREE.Mesh(tBaseGeo, porcelainMat)).position.set(0, 0.12, 0.04);
    const bowl = addSolid(tg, new THREE.Mesh(tBowlGeo, porcelainMat));
    bowl.position.set(0, 0.34, 0.08);
    bowl.scale.set(0.92, 1, 1.15);
    const hole = new THREE.Mesh(tHoleGeo, bowlHoleMat);
    hole.position.set(0, 0.455, 0.08);
    hole.scale.set(0.88, 1, 1.12);
    tg.add(hole);
    const seat = addSolid(tg, new THREE.Mesh(tSeatGeo, porcelainMat));
    seat.rotation.x = Math.PI / 2;
    seat.scale.set(0.92, 1.15, 0.72);
    seat.position.set(0, 0.475, 0.08);
    addSolid(tg, new THREE.Mesh(tTankGeo, porcelainMat)).position.set(0, 0.62, -0.22);
    const lid = addSolid(tg, new THREE.Mesh(tLidGeo, porcelainMat));
    lid.position.set(0, 0.84, -0.22);
    if (openLid) {
      const seatUp = addSolid(tg, new THREE.Mesh(tSeatGeo, porcelainMat));
      seatUp.position.set(0, 0.67, -0.08);
      seatUp.scale.set(0.88, 1.05, 0.5);
      seatUp.rotation.x = -0.18;
    }
    addSolid(tg, new THREE.Mesh(tLeverGeo, chromeMat)).position.set(-0.25, 0.74, -0.14);
    return tg;
  }

  // Comic mountain of 42 white porcelain toilets centered around [-0.7, 0, -4.2]
  const toiletPile = new THREE.Group();
  toiletPile.position.set(-0.7, 0, -4.2);
  z.add(toiletPile);
  const tmRand = rng('clover:toiletMountain');
  const layers = [
    { count: 15, y: 0.0, rMax: 2.05, tilt: 0.12 },
    { count: 12, y: 0.84, rMax: 1.55, tilt: 0.24 },
    { count: 8, y: 1.68, rMax: 1.08, tilt: 0.30 },
    { count: 5, y: 2.52, rMax: 0.62, tilt: 0.34 },
    { count: 2, y: 3.36, rMax: 0.24, tilt: 0.38 },
  ];
  let toiletIdx = 0;
  for (let li = 0; li < layers.length; li++) {
    const lay = layers[li];
    for (let i = 0; i < lay.count; i++) {
      const a = (i / lay.count) * Math.PI * 2 + li * 0.45 + (tmRand() - 0.5) * 0.28;
      const rad = lay.count <= 2 ? (i === 0 ? 0.18 : 0.05) : (0.35 + (i % 3) * 0.28) * lay.rMax;
      const tm = makeToiletMesh(toiletIdx % 3 === 0 ? porcelainB : porcelainA, toiletIdx % 4 === 0);
      tm.position.set(Math.cos(a) * rad, lay.y + (tmRand() - 0.5) * 0.08, Math.sin(a) * (rad * 0.85));
      tm.rotation.set(
        (tmRand() - 0.5) * lay.tilt,
        (tmRand() - 0.5) * Math.PI * 1.4,
        (tmRand() - 0.5) * lay.tilt
      );
      toiletPile.add(tm);
      toiletIdx++;
    }
  }

  // Mop bucket on wheels + upright wooden mop (`[+1.35, 0, +1.0]`)
  const mopBucket = new THREE.Group();
  mopBucket.position.set(1.35, 0, 1.0);
  const bucketMat = gloss({ base: '#d99e28', roughness: 0.38, clearcoat: 0.55 });
  const waterMat = gloss({ base: '#6bc4d8', roughness: 0.18, clearcoat: 0.9 });
  addSolid(mopBucket, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.56, 0.44, 0.42, 2, 0.04)), bucketMat)).position.y = 0.28;
  addSolid(mopBucket, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.04, 0.34)), waterMat)).position.y = 0.42;
  addSolid(mopBucket, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.24, 0.26, 0.36, 1, 0.02)), gloss({ base: '#343b44', roughness: 0.5 }))).position.set(0.18, 0.56, 0);
  for (const [wx, wz] of [[-0.22, -0.15], [0.22, -0.15], [-0.22, 0.15], [0.22, 0.15]]) {
    addSolid(mopBucket, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 6)), bowlHoleMat)).position.set(wx, 0.055, wz);
  }
  const mopStick = addSolid(mopBucket, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 1.45, 8)), woodMat));
  mopStick.position.set(-0.08, 0.92, 0.04);
  mopStick.rotation.z = 0.22;
  addSolid(mopBucket, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 8, 6)), gloss({ base: '#e8e0cf', roughness: 0.8 }))).position.set(0.08, 0.28, 0.04);
  z.add(mopBucket);

  // Single dangling ceiling lamp (`[0.0, 4.95, -1.8]`) with gentle deterministic sway
  const lampPivot = new THREE.Group();
  lampPivot.position.set(0.0, 6.2, -1.8);
  z.add(lampPivot);
  addSolid(lampPivot, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 1.35, 6)), bowlHoleMat)).position.y = -0.68;
  const shade = addSolid(lampPivot, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.46, 0.34, 16, 1, true)), gloss({ base: '#3d4c58', roughness: 0.42, clearcoat: 0.5 })));
  shade.position.y = -1.42;
  const bulbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff0b2, toneMapped: false }));
  const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 10, 8)), bulbMat);
  bulb.position.y = -1.52;
  lampPivot.add(bulb);
  const lampPool = new THREE.PointLight(0xffe9b5, 6, 18, 0.9);
  lampPool.position.y = -1.65;
  lampPivot.add(lampPool);

  updaters.push((tSec) => {
    lampPivot.rotation.z = Math.sin(tSec * 1.4) * 0.04;
    lampPivot.rotation.x = Math.cos(tSec * 1.1) * 0.02;
  });

  // Additional distinct bathroom objects (>= 10 objects in WS):
  // 1. Row of 3 porcelain sinks + chrome faucets + mirrors along left wall
  const mirrorMat = gloss({ base: '#a6c4d8', metal: 0.88, roughness: 0.12 });
  for (let i = 0; i < 3; i++) {
    const sz = -2.2 + i * 2.2;
    const sk = new THREE.Group();
    sk.position.set(-4.52, 0, sz);
    addSolid(sk, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.82, 10)), porcelainA)).position.y = 0.41;
    addSolid(sk, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.65, 0.20, 0.85, 2, 0.04)), porcelainA)).position.y = 0.88;
    addSolid(sk, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 8)), chromeMat)).position.set(-0.22, 1.06, 0);
    addSolid(sk, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.06, 1.05, 0.82, 1, 0.02)), mirrorMat)).position.set(-0.44, 1.72, 0);
    z.add(sk);
  }

  // 2. Stacked pyramid of spare white TP rolls (`[-3.8, 0, +2.8]`)
  const tpGroup = new THREE.Group();
  tpGroup.position.set(-3.8, 0, 2.8);
  const tpGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 10));
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3 - row; col++) {
      const tp = addSolid(tpGroup, new THREE.Mesh(tpGeo, porcelainA));
      tp.position.set(0, 0.11 + row * 0.22, (col - (2 - row) * 0.5) * 0.24);
    }
  }
  z.add(tpGroup);

  // 3. Bathroom stall partitions along left-back wall
  const stallMat = gloss({ base: '#789cb0', roughness: 0.45, clearcoat: 0.35 });
  for (const pz of [-6.4, -4.6]) {
    addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.85, 2.2, 0.08, 1, 0.02)), stallMat)).position.set(-4.05, 1.25, pz);
  }

  // 4. Wooden bathroom entrance door & frame on right wall (`x = +4.92, z = -1.4`)
  const doorFrame = new THREE.Group();
  doorFrame.position.set(4.92, 0, -1.4);
  addSolid(doorFrame, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.14, 2.52, 1.38, 1, 0.02)), woodMat)).position.set(0.02, 1.26, 0);
  addSolid(doorFrame, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.22, 2.55, 0.14, 1, 0.02)), trimMat)).position.set(-0.04, 1.275, -0.76);
  addSolid(doorFrame, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.22, 2.55, 0.14, 1, 0.02)), trimMat)).position.set(-0.04, 1.275, 0.76);
  addSolid(doorFrame, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.22, 0.18, 1.66, 1, 0.02)), trimMat)).position.set(-0.04, 2.60, 0);
  addSolid(doorFrame, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 6)), chromeMat)).position.set(-0.07, 1.08, 0.48);
  z.add(doorFrame);

  // 5. Cleaning supply rack (`[+4.25, 0, +1.8]`) + towel rack (`[+4.8, 1.3, +0.2]`) + yellow wet-floor sign (`[+2.4, 0, +2.3]`)
  const rack = new THREE.Group();
  rack.position.set(4.35, 0, 1.9);
  for (const ry of [0.55, 1.15, 1.75]) {
    addSolid(rack, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.65, 0.06, 1.35, 1, 0.01)), woodMat)).position.y = ry;
  }
  addSolid(rack, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.34, 8)), gloss({ base: '#3ca2e0' }))).position.set(0, 1.35, -0.25);
  addSolid(rack, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.34, 8)), gloss({ base: '#e05a3c' }))).position.set(0, 1.35, 0.25);
  z.add(rack);

  const wetSign = new THREE.Group();
  wetSign.position.set(2.4, 0, 2.3);
  wetSign.rotation.y = -0.35;
  const wetYellow = gloss({ base: '#f0c428', roughness: 0.42, clearcoat: 0.4 });
  const legA = addSolid(wetSign, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.72, 0.04)), wetYellow));
  legA.position.set(0, 0.34, 0.14);
  legA.rotation.x = -0.28;
  const legB = addSolid(wetSign, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.72, 0.04)), wetYellow));
  legB.position.set(0, 0.34, -0.14);
  legB.rotation.x = 0.28;
  z.add(wetSign);

  // Towel rack + floor drain grate + frosted high transom windows
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 8)), chromeMat)).position.set(4.85, 1.45, 0.25);
  addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.08, 0.55, 0.65, 1, 0.02)), gloss({ base: '#e8c47a', roughness: 0.75 }))).position.set(4.82, 1.18, 0.25);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.015, 12)), chromeMat), false, true).position.set(0.6, 0.008, -0.6);
  const frostedWinMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x8fb4c8 }));
  for (const wz of [-3.5, 0.5, 4.5]) {
    const fw = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.08, 0.9, 1.8, 1, 0.02)), frostedWinMat);
    fw.position.set(-4.95, 4.5, wz);
    z.add(fw);
  }

  // Interior fill lights for toiletroom
  const trFillFront = new THREE.PointLight(0xfff4e0, 5, 24, 0.9);
  trFillFront.position.set(0.2, 2.8, 4.8);
  const trFillBack = new THREE.PointLight(0xeef6ff, 3, 18, 0.9);
  trFillBack.position.set(0.5, 3.2, -3.5);
  z.add(trFillFront, trFillBack);

  anchors['toiletroom.scrub'] = [ZONE_TOILETROOM[0] - 0.65, 0, 0.40];
  anchors['toiletroom.door'] = [ZONE_TOILETROOM[0] + 2.15, 0, -1.10];
}

// ============================================================================
// Global Props: `slash { t, at }`, `flash { t }`, `wisps { t, dur, at }`
// ============================================================================

function buildGlobalProps(group, anchors, lightPreset, freezeState, trackGeo, trackMat) {
  // 1. Global `slash { t, at }`: huge black crescent with crimson rim sweeping across air
  const slashGroup = new THREE.Group();
  slashGroup.visible = false;
  group.add(slashGroup);

  const crescentShape = new THREE.Shape();
  crescentShape.moveTo(0, 1.8);
  crescentShape.quadraticCurveTo(1.55, 0.9, 1.55, 0);
  crescentShape.quadraticCurveTo(1.55, -0.9, 0, -1.8);
  crescentShape.quadraticCurveTo(0.95, -0.7, 0.95, 0);
  crescentShape.quadraticCurveTo(0.95, 0.7, 0, 1.8);
  crescentShape.closePath();

  const bladeGeo = trackGeo(new THREE.ExtrudeGeometry(crescentShape, { depth: 0.08, bevelEnabled: false }));
  bladeGeo.translate(-0.65, 0, -0.04);
  const rimMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff1e2d, toneMapped: false }));
  const coreMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x070408 }));

  const rimMesh = new THREE.Mesh(bladeGeo, rimMat);
  rimMesh.scale.set(1.16, 1.06, 1.3);
  const coreMesh = new THREE.Mesh(bladeGeo, coreMat);
  coreMesh.position.z = 0.03;

  const slashPivot = new THREE.Group();
  slashPivot.add(rimMesh, coreMesh);
  slashGroup.add(slashPivot);

  const slashLight = new THREE.PointLight(0xff1e2d, 18, 9, 1.2);
  slashLight.position.set(0, 0, 0.6);
  slashGroup.add(slashLight);

  slashGroup.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      slashGroup.visible = false;
      return;
    }
    const evalT = freezeState.active ? Math.min(tRel, freezeState.tFreeze) : tRel;
    const sl = lastAnim(raw, 'slash', evalT);
    if (!sl) {
      slashGroup.visible = false;
      return;
    }
    const dur = Math.max(0.15, sl.dur ?? 0.75);
    const dt = evalT - (sl.t ?? 0);
    if (dt < 0 || dt > dur + 0.35) {
      slashGroup.visible = false;
      return;
    }
    slashGroup.visible = true;
    const at = resolvePos(sl.at || sl.pos, anchors, anchors['battle.hero']);
    const u = clamp(dt / dur, 0, 1);
    const k = ease.outCubic(u);
    const sweepX = lerp(-0.85, 0.65, k);
    const sweepY = lerp(1.55, 0.75, k);
    slashGroup.position.set(at[0] + sweepX, at[1] + sweepY, at[2] + 0.72);
    slashPivot.rotation.set(0.18, -0.35, lerp(0.85, -0.50, k));
    const fade = dt <= dur ? 1.0 : clamp(1 - (dt - dur) / 0.35, 0, 1);
    slashPivot.scale.setScalar((0.82 + 0.32 * Math.sin(u * Math.PI)) * fade);
    slashLight.intensity = 18 * fade;
  };

  // 2. Global `flash { t }`: full-zone white flash
  const flashGroup = new THREE.Group();
  group.add(flashGroup);
  const flashDir = new THREE.DirectionalLight(0xffffff, 0);
  flashDir.position.set(200, 40, 35);
  flashDir.target.position.set(200, 0, 0);
  flashGroup.add(flashDir, flashDir.target);

  const baseLift = lightPreset?.grade?.lift ? [...lightPreset.grade.lift] : [0, 0, 0];
  const baseGain = lightPreset?.grade?.gain ? [...lightPreset.grade.gain] : [1, 1, 1];
  const baseBloom = typeof lightPreset?.bloom === 'number' ? lightPreset.bloom : 0.35;
  const baseAmbHex = lightPreset?.ambient ? lightPreset.ambient.getHex() : 0x62b2d8;

  function setFlashPulse(total) {
    const p = clamp(total, 0, 1);
    flashDir.intensity = 6.5 * p;
    if (lightPreset) {
      if (lightPreset.grade) {
        lightPreset.grade.lift = [baseLift[0] + 0.45 * p, baseLift[1] + 0.45 * p, baseLift[2] + 0.45 * p];
        lightPreset.grade.gain = [baseGain[0] + 0.45 * p, baseGain[1] + 0.45 * p, baseGain[2] + 0.45 * p];
      }
      lightPreset.bloom = baseBloom + 0.45 * p;
      if (lightPreset.ambient?.isColor) {
        lightPreset.ambient.setHex(baseAmbHex).lerp(new THREE.Color(0xffffff), p * 0.85);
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

  // 3. Global `wisps { t, dur, at }`: black-red anti-magic wisps rising around a point
  const wispsGroup = new THREE.Group();
  wispsGroup.visible = false;
  group.add(wispsGroup);

  const wCount = 28;
  const wBlackMesh = new THREE.InstancedMesh(
    trackGeo(new THREE.OctahedronGeometry(0.11, 0)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x0a0508 })),
    wCount
  );
  const wRedMesh = new THREE.InstancedMesh(
    trackGeo(new THREE.OctahedronGeometry(0.075, 0)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xf01c2c, toneMapped: false })),
    wCount
  );
  wBlackMesh.frustumCulled = false;
  wRedMesh.frustumCulled = false;
  wispsGroup.add(wBlackMesh, wRedMesh);

  const wRand = rng('clover:globalWisps');
  const wEntries = Array.from({ length: wCount }, () => ({
    a0: wRand() * Math.PI * 2,
    r: 0.35 + wRand() * 0.75,
    sp: 1.4 + wRand() * 1.4,
    y0: wRand() * 0.4,
    s: 0.6 + wRand() * 0.8,
  }));
  const wDummy = new THREE.Object3D();

  wispsGroup.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      wispsGroup.visible = false;
      return;
    }
    const evalT = freezeState.active ? Math.min(tRel, freezeState.tFreeze) : tRel;
    const wp = lastAnim(raw, 'wisps', evalT) || lastAnim(raw, 'on', evalT);
    if (!wp) {
      wispsGroup.visible = false;
      return;
    }
    const dur = Math.max(0.2, wp.dur ?? 1.4);
    const dt = evalT - (wp.t ?? 0);
    if (dt < 0 || dt > dur) {
      wispsGroup.visible = false;
      return;
    }
    wispsGroup.visible = true;
    const at = resolvePos(wp.at || wp.pos, anchors, anchors['battle.hero']);
    wispsGroup.position.set(at[0], at[1], at[2]);
    const fade = Math.sin(clamp(dt / dur, 0, 1) * Math.PI);
    for (let i = 0; i < wCount; i++) {
      const w = wEntries[i];
      const ang = w.a0 + evalT * 3.4;
      const py = w.y0 + ((dt * w.sp) % 2.1);
      wDummy.position.set(Math.cos(ang) * w.r, py, Math.sin(ang) * w.r);
      wDummy.rotation.set(evalT * 3 + i, ang, 0);
      wDummy.scale.set(w.s * fade, w.s * 1.6 * fade, w.s * fade);
      wDummy.updateMatrix();
      wBlackMesh.setMatrixAt(i, wDummy.matrix);

      wDummy.position.set(Math.cos(ang + 0.25) * w.r * 0.9, py + 0.08, Math.sin(ang + 0.25) * w.r * 0.9);
      wDummy.scale.set(w.s * 0.85 * fade, w.s * 1.3 * fade, w.s * 0.85 * fade);
      wDummy.updateMatrix();
      wRedMesh.setMatrixAt(i, wDummy.matrix);
    }
    wBlackMesh.instanceMatrix.needsUpdate = true;
    wRedMesh.instanceMatrix.needsUpdate = true;
  };

  // 4. Global `rift { t, at, from, to }`: thin pitch-black crack with faint violet rim (Dimension Slash)
  const riftGroup = new THREE.Group();
  riftGroup.visible = false;
  group.add(riftGroup);

  const riftSegCount = 8;
  const riftRimMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x9b4dff,
    transparent: true,
    opacity: 0.68,
    toneMapped: false,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const riftCoreMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x050308,
    transparent: true,
    opacity: 1.0,
    side: THREE.DoubleSide,
  }));
  const riftRimGeo = trackGeo(new THREE.BoxGeometry(0.068, 1.0, 0.068));
  const riftCoreGeo = trackGeo(new THREE.BoxGeometry(0.032, 1.0, 0.088));
  const riftSegments = [];
  const rfRand = rng('clover:globalRift');
  for (let i = 0; i < riftSegCount; i++) {
    const segGroup = new THREE.Group();
    const rim = new THREE.Mesh(riftRimGeo, riftRimMat);
    const core = new THREE.Mesh(riftCoreGeo, riftCoreMat);
    segGroup.add(rim, core);
    riftGroup.add(segGroup);
    riftSegments.push({
      group: segGroup,
      jitter: (i === 0 || i === riftSegCount - 1) ? 0 : (rfRand() - 0.5) * 0.14,
      jitterZ: (i === 0 || i === riftSegCount - 1) ? 0 : (rfRand() - 0.5) * 0.06,
    });
  }
  const riftLight = new THREE.PointLight(0x9b4dff, 8, 7, 1.2);
  riftGroup.add(riftLight);

  const _rfA = new THREE.Vector3();
  const _rfB = new THREE.Vector3();
  const _rfDir = new THREE.Vector3();
  const _rfMid = new THREE.Vector3();
  const _rfPerp = new THREE.Vector3();

  riftGroup.userData.applyAnim = (list, tRel = 0, fps = 30) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      riftGroup.visible = false;
      return;
    }
    const evalT = freezeState.active ? Math.min(tRel, freezeState.tFreeze) : tRel;
    const rf = lastAnim(raw, 'rift', evalT);
    if (!rf) {
      riftGroup.visible = false;
      return;
    }
    const drawDur = 4 / Math.max(1, fps);
    const fadeDur = Math.max(0.2, rf.dur ?? 1.0);
    const dt = evalT - (rf.t ?? 0);
    if (dt < 0 || dt > drawDur + fadeDur) {
      riftGroup.visible = false;
      return;
    }
    riftGroup.visible = true;

    const at = resolvePos(rf.at, anchors, anchors['battle.hero']);
    const fromOff = Array.isArray(rf.from) && rf.from.length >= 3 ? rf.from : [-1.4, 2.0, 0.5];
    const toOff = Array.isArray(rf.to) && rf.to.length >= 3 ? rf.to : [1.4, 0.7, 0.5];

    const pStart = [at[0] + fromOff[0], at[1] + fromOff[1], at[2] + fromOff[2]];
    const pEnd = [at[0] + toOff[0], at[1] + toOff[1], at[2] + toOff[2]];

    _rfDir.set(pEnd[0] - pStart[0], pEnd[1] - pStart[1], pEnd[2] - pStart[2]).normalize();
    _rfPerp.set(-_rfDir.y, _rfDir.x, 0);
    if (_rfPerp.lengthSq() < 1e-4) _rfPerp.set(1, 0, 0);
    _rfPerp.normalize();

    const drawU = clamp(dt / drawDur, 0, 1);
    const fadeU = clamp((dt - drawDur) / fadeDur, 0, 1);
    const widen = 1.0 + 0.85 * ease.outCubic(clamp(fadeU * 2.2, 0, 1));
    const alpha = 1.0 - ease.inOutSine(fadeU);

    riftRimMat.opacity = 0.65 * alpha;
    riftCoreMat.opacity = alpha;
    riftLight.intensity = 8 * alpha;
    riftLight.position.set(
      (pStart[0] + pEnd[0]) * 0.5,
      (pStart[1] + pEnd[1]) * 0.5,
      (pStart[2] + pEnd[2]) * 0.5 + 0.4
    );

    let prevJitter = 0;
    let prevJitterZ = 0;
    for (let i = 0; i < riftSegCount; i++) {
      const seg = riftSegments[i];
      const segU0 = i / riftSegCount;
      const segU1 = (i + 1) / riftSegCount;
      const segFrac = clamp((drawU - segU0) / (segU1 - segU0), 0, 1);

      const j1 = seg.jitter;
      const jz1 = seg.jitterZ;

      if (segFrac <= 0.001) {
        seg.group.visible = false;
        prevJitter = j1;
        prevJitterZ = jz1;
        continue;
      }
      seg.group.visible = true;

      _rfA.set(
        lerp(pStart[0], pEnd[0], segU0) + _rfPerp.x * prevJitter,
        lerp(pStart[1], pEnd[1], segU0) + _rfPerp.y * prevJitter,
        lerp(pStart[2], pEnd[2], segU0) + prevJitterZ
      );
      const uTip = lerp(segU0, segU1, segFrac);
      const tipJ = lerp(prevJitter, j1, segFrac);
      const tipJZ = lerp(prevJitterZ, jz1, segFrac);
      _rfB.set(
        lerp(pStart[0], pEnd[0], uTip) + _rfPerp.x * tipJ,
        lerp(pStart[1], pEnd[1], uTip) + _rfPerp.y * tipJ,
        lerp(pStart[2], pEnd[2], uTip) + tipJZ
      );

      _rfMid.addVectors(_rfA, _rfB).multiplyScalar(0.5);
      _rfDir.subVectors(_rfB, _rfA);
      const segLen = Math.max(0.01, _rfDir.length());
      _rfDir.divideScalar(segLen);

      seg.group.position.copy(_rfMid);
      seg.group.quaternion.setFromUnitVectors(UP, _rfDir);
      const taper = Math.sin(((segU0 + uTip) * 0.5) * Math.PI) * 0.75 + 0.35;
      seg.group.scale.set(widen * taper, segLen * 1.04, widen * taper);

      prevJitter = j1;
      prevJitterZ = jz1;
    }
  };

  return { slashGroup, flashGroup, wispsGroup, riftGroup, resetFlash: () => setFlashPulse(0) };
}

// ============================================================================
// Set Entry Point (`clover`)
// ============================================================================

export function buildClover(opts = {}, ctx = {}) {
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };
  const updaters = [];
  const anchors = {};

  const { battleProp, freezeState } = buildBattleZone(group, anchors, trackGeo, trackMat, updaters, disposables);
  const babybasketProp = buildChurchZone(group, anchors, trackGeo, trackMat, disposables);
  const grimoiresProp = buildTowerZone(group, anchors, trackGeo, trackMat, updaters, disposables);
  const ruinsProps = buildRuinsZone(group, anchors, trackGeo, trackMat, updaters, disposables);
  const broomProp = buildArenaZone(group, anchors, trackGeo, trackMat, disposables);
  buildHideoutZone(group, anchors, trackGeo, trackMat, updaters, disposables);
  const ritualProp = buildRitualZone(group, anchors, trackGeo, trackMat, updaters, disposables);
  buildSkulltopZone(group, anchors, trackGeo, trackMat, updaters, disposables);
  const bathdoorProp = buildCorridorZone(group, anchors, trackGeo, trackMat, updaters, disposables);
  const yardProps = buildYardZone(group, anchors, trackGeo, trackMat, disposables);
  buildToiletroomZone(group, anchors, trackGeo, trackMat, updaters, disposables);
  const fxProps = buildGlobalProps(group, anchors, ctx.lightPreset, freezeState, trackGeo, trackMat);

  const props = {
    battle: battleProp,
    freeze: battleProp,
    babybasket: babybasketProp,
    grimoires: grimoiresProp,
    chains: ruinsProps.chains,
    fivebook: ruinsProps.fivebook,
    broomprop: broomProp,
    ritual: ritualProp,
    circle: ritualProp,
    bathdoor: bathdoorProp,
    golem: yardProps.golem,
    hill: yardProps.hill,
    slash: fxProps.slashGroup,
    flash: fxProps.flashGroup,
    wisps: fxProps.wispsGroup,
    rift: fxProps.riftGroup,
  };

  function applyProps(propSpecs, tRel = 0, fps = 30) {
    fxProps.resetFlash();
    const animatedTargets = new Set();
    // Apply zone freeze/battle first so global `slash` and `wisps` see active freezeState
    const ordered = [...(propSpecs || [])].sort((a, b) => {
      const aPri = (a?.id === 'battle' || a?.id === 'freeze') ? 0 : 1;
      const bPri = (b?.id === 'battle' || b?.id === 'freeze') ? 0 : 1;
      return aPri - bPri;
    });
    for (const ps of ordered) {
      const target = props[ps.id];
      if (target?.userData?.applyAnim) {
        target.userData.applyAnim(ps.anim, tRel, fps);
        animatedTargets.add(target);
      }
    }
    for (const target of Object.values(props)) {
      if (!animatedTargets.has(target)) {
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
