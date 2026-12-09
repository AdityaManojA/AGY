import * as THREE from 'three';
import { gloss } from '../materials/gloss.js';
import { clamp, ease, lerp, rng } from '../core/time.js';
import { makeSignTexture } from './sign.js';

// Glossy toy-diorama Paris: 30 m Eiffel Tower, Seine & Pont d'Iena, Champ de Mars,
// cafe terrace, newspaper kiosk, army radio hut, Haussmann ring, Sacre-Coeur, and study zone.
// setOpts: { era: '1889' | 'today' }. All anims are pure functions of shot-relative tRel.

const TOWER_H = 30.0;
const PLAT1_Y = 7.0;
const PLAT2_Y = 15.0;
const TOP_DECK_Y = 27.5;
const TOWER_SEGS = 18;

const SEINE_Z = 14.0;
const WATER_Y = -0.65;
const HUT_POS = [-4.5, 0, -6.6];
const CAFE_POS = [12.5, 0, -9.5];
const KIOSK_POS = [-11.2, 0, -10.2];
const STUDY_POS = [200, 0, 0];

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
const last = (raw, name, tRel) => {
  let r = null;
  for (const a of raw) if (a.do === name && (a.t ?? 0) <= tRel + 1e-6) r = a;
  return r;
};
const first = (raw, name) => raw.find((a) => a.do === name) || null;

function resolvePos(val, anchors, fallback) {
  if (typeof val === 'string' && anchors?.[val]) return anchors[val];
  if (Array.isArray(val) && val.length >= 3) return val;
  return fallback;
}

function canvasTex(w, h, draw, track, repeat = null) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  if (repeat) tex.repeat.set(repeat[0], repeat[1]);
  tex.needsUpdate = true;
  track(tex);
  return tex;
}

// Object3D.add returns the parent, so chaining .position on it moved whole groups.
function put(parent, obj) {
  parent.add(obj);
  return obj;
}

function addSolid(parent, mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

// Eiffel Tower leg centerline & cross-section half-width vs height y
function legCenter(y) {
  return 3.89 * Math.pow(1 - clamp(y / 28.0, 0, 1), 1.85) + 0.34;
}
function legHalfW(y) {
  return lerp(0.62, 0.20, clamp(y / TOP_DECK_Y, 0, 1));
}

function pushStrutMatrix(arr, p1, p2, radius) {
  const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const v2 = new THREE.Vector3(p2[0], p2[1], p2[2]);
  const dir = v2.clone().sub(v1);
  const len = dir.length();
  if (len < 1e-5) return;
  const mid = v1.addScaledVector(dir, 0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(radius, len, radius));
  arr.push(m);
}

function makeStrutInstanced(matrices, geo, mat, cast = false) {
  // One merged mesh, not an InstancedMesh: the instanced version rendered the lattice at half height.
  const src = geo.index ? geo.toNonIndexed() : geo;
  const sp = src.attributes.position.array, sn = src.attributes.normal.array, n = sp.length;
  const pos = new Float32Array(n * matrices.length), nor = new Float32Array(n * matrices.length);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  matrices.forEach((m, k) => {
    nm.getNormalMatrix(m);
    for (let i = 0; i < n; i += 3) {
      v.set(sp[i], sp[i + 1], sp[i + 2]).applyMatrix4(m); pos.set([v.x, v.y, v.z], k * n + i);
      v.set(sn[i], sn[i + 1], sn[i + 2]).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], k * n + i);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const mesh = new THREE.Mesh(g, mat);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  return mesh;
}

function buildTowerLatticeSlice(y0, y1, radius, includeCross = true) {
  const mats = [];
  const c0 = legCenter(y0), c1 = legCenter(y1);
  const r0 = legHalfW(y0), r1 = legHalfW(y1);
  const merged = y0 >= PLAT2_Y - 0.01;

  if (!merged) {
    const signs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [sx, sz] of signs) {
      const b = [[-r0, -r0], [r0, -r0], [r0, r0], [-r0, r0]].map(([ox, oz]) => [sx * c0 + ox, y0, sz * c0 + oz]);
      const t = [[-r1, -r1], [r1, -r1], [r1, r1], [-r1, r1]].map(([ox, oz]) => [sx * c1 + ox, y1, sz * c1 + oz]);
      for (let k = 0; k < 4; k++) {
        const kn = (k + 1) % 4;
        pushStrutMatrix(mats, b[k], t[k], radius * 1.35); // main corner chord
        pushStrutMatrix(mats, t[k], t[kn], radius * 0.95); // horizontal collar
        if (includeCross) {
          pushStrutMatrix(mats, b[k], t[kn], radius * 0.72); // X brace A
          pushStrutMatrix(mats, b[kn], t[k], radius * 0.72); // X brace B
        }
      }
    }
  } else {
    const subSteps = includeCross ? 2 : 1;
    for (let s = 0; s < subSteps; s++) {
      const sy0 = lerp(y0, y1, s / subSteps);
      const sy1 = lerp(y0, y1, (s + 1) / subSteps);
      const w0 = legCenter(sy0) + legHalfW(sy0);
      const w1 = legCenter(sy1) + legHalfW(sy1);
      const b = [[-w0, -w0], [w0, -w0], [w0, w0], [-w0, w0]].map(([x, z]) => [x, sy0, z]);
      const t = [[-w1, -w1], [w1, -w1], [w1, w1], [-w1, w1]].map(([x, z]) => [x, sy1, z]);
      for (let k = 0; k < 4; k++) {
        const kn = (k + 1) % 4;
        pushStrutMatrix(mats, b[k], t[k], radius * 1.35);
        pushStrutMatrix(mats, t[k], t[kn], radius * 1.05);
        if (includeCross) {
          pushStrutMatrix(mats, b[k], t[kn], radius * 0.85);
          pushStrutMatrix(mats, b[kn], t[k], radius * 0.85);
        }
      }
    }
  }
  return mats;
}

export function buildParis(opts = {}, ctx = {}) {
  const isToday = opts.era === 'today';
  const group = new THREE.Group();
  const disposables = [];
  const T = (x) => { disposables.push(x); return x; };
  const rand = rng('paris');
  const props = {};
  const updaters = [];

  // Shared materials (glossy toy-diorama palette)
  const bronzeMat = gloss({ base: '#7c573c', roughness: 0.34, clearcoat: 0.85 });
  const bronzeDarkMat = gloss({ base: '#543927', roughness: 0.38, clearcoat: 0.8 });
  const pierMat = gloss({ base: '#cbbba2', roughness: 0.48, clearcoat: 0.45 });
  const stoneMat = gloss({ base: '#dfd2b8', roughness: 0.45, clearcoat: 0.5 });
  const slateMat = gloss({ base: '#4a5566', roughness: 0.36, clearcoat: 0.85 });
  const goldMat = gloss({ base: '#e8b84a', metal: 1 });
  const ironMat = gloss({ base: '#21272b', roughness: 0.34, clearcoat: 0.8 });
  const redMat = gloss({ base: '#cc332d', roughness: 0.3 });
  const whiteMat = gloss({ base: '#f3efe6', roughness: 0.4 });
  const blueMat = gloss({ base: '#2d62a8', roughness: 0.34 });
  const kioskGreenMat = gloss({ base: '#1d563c', roughness: 0.34, clearcoat: 0.9 });
  const trunkMat = gloss({ base: '#6b472b', roughness: 0.55, clearcoat: 0.4 });
  const leafMats = [
    gloss({ base: '#4f9c38', roughness: 0.42, clearcoat: 0.5 }),
    gloss({ base: '#62b042', roughness: 0.42, clearcoat: 0.5 }),
    gloss({ base: '#3d822d', roughness: 0.45, clearcoat: 0.5 }),
  ];

  // ---------------- Sky backdrop & distant hills ----------------
  const skyTex = canvasTex(4, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0.0, '#6aa9e2');
    gr.addColorStop(0.55, '#a8d3f2');
    gr.addColorStop(1.0, '#e6f2fa');
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 256);
  }, T);
  const skyDome = new THREE.Mesh(
    T(new THREE.SphereGeometry(185, 24, 16)),
    T(new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }))
  );
  group.add(skyDome);

  // Rolling distant horizon hills (fog: false so horizon never shows an empty void)
  const hillMat = T(new THREE.MeshPhysicalMaterial({ color: 0x85ab96, roughness: 0.7, clearcoat: 0.2, fog: false }));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 82 + (i % 3) * 6;
    const w = 22 + (i % 4) * 5;
    const h = 7 + (i % 5) * 2.1;
    const m = new THREE.Mesh(T(new THREE.SphereGeometry(1, 14, 10)), hillMat);
    m.position.set(Math.cos(a) * r, -1.5, Math.sin(a) * r);
    m.scale.set(w, h, w * 0.65);
    m.rotation.y = -a;
    group.add(m);
  }

  // Sacre-Coeur on Montmartre hill far away to the north (+z)
  const sacreGroup = new THREE.Group();
  sacreGroup.position.set(14, 0, 76);
  group.add(sacreGroup);
  const montHillMat = T(new THREE.MeshPhysicalMaterial({ color: 0x629258, roughness: 0.6, clearcoat: 0.3, fog: false }));
  const montHill = new THREE.Mesh(T(new THREE.SphereGeometry(1, 18, 12)), montHillMat);
  montHill.scale.set(18, 10.5, 13);
  montHill.position.y = 0;
  sacreGroup.add(montHill);
  const sacreWhite = T(new THREE.MeshPhysicalMaterial({ color: 0xf4f0e8, roughness: 0.38, clearcoat: 0.6, fog: false }));
  const sacreRoof = T(new THREE.MeshPhysicalMaterial({ color: 0xbec9cc, roughness: 0.35, clearcoat: 0.7, fog: false }));
  const basilicaBase = new THREE.Mesh(T(new THREE.BoxGeometry(9.6, 4.2, 6.4)), sacreWhite);
  basilicaBase.position.y = 11.2;
  sacreGroup.add(basilicaBase);
  const mainDrum = new THREE.Mesh(T(new THREE.CylinderGeometry(1.75, 1.85, 2.5, 16)), sacreWhite);
  mainDrum.position.set(0, 14.4, 0);
  sacreGroup.add(mainDrum);
  const mainDome = new THREE.Mesh(T(new THREE.SphereGeometry(1.82, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)), sacreRoof);
  mainDome.scale.set(1, 1.45, 1);
  mainDome.position.set(0, 15.6, 0);
  sacreGroup.add(mainDome);
  const cupola = new THREE.Mesh(T(new THREE.CylinderGeometry(0.28, 0.34, 1.4, 10)), sacreWhite);
  cupola.position.set(0, 18.4, 0);
  sacreGroup.add(cupola);
  for (const [dx, dz, s] of [[-2.7, 0.8, 0.62], [2.7, 0.8, 0.62], [-2.1, -1.6, 0.52], [2.1, -1.6, 0.52]]) {
    const dr = new THREE.Mesh(T(new THREE.CylinderGeometry(1.3 * s, 1.4 * s, 2.2 * s, 12)), sacreWhite);
    dr.position.set(dx, 13.7, dz);
    sacreGroup.add(dr);
    const dm = new THREE.Mesh(T(new THREE.SphereGeometry(1.35 * s, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6)), sacreRoof);
    dm.scale.set(1, 1.4, 1);
    dm.position.set(dx, 14.7, dz);
    sacreGroup.add(dm);
  }
  const bellTower = new THREE.Mesh(T(new THREE.BoxGeometry(1.4, 7.2, 1.4)), sacreWhite);
  bellTower.position.set(0, 14.8, 3.6);
  sacreGroup.add(bellTower);

  // ---------------- Ground, Champ de Mars, Seine & Pont d'Iena ----------------
  const lawnTex = canvasTex(512, 512, (g) => {
    g.fillStyle = '#539c37';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++) {
      if (i % 2) {
        g.fillStyle = 'rgba(130, 200, 80, 0.22)';
        g.fillRect(i * 64, 0, 64, 512);
      }
    }
    const rr = rng('paris:lawn');
    for (let i = 0; i < 900; i++) {
      g.fillStyle = rr() > 0.5 ? 'rgba(220,245,160,0.18)' : 'rgba(35,85,25,0.18)';
      g.fillRect(rr() * 512, rr() * 512, 2 + rr() * 3, 4 + rr() * 5);
    }
  }, T, [14, 14]);
  const lawnMat = T(new THREE.MeshPhysicalMaterial({ map: lawnTex, roughness: 0.52, clearcoat: 0.35 }));

  const gravelTex = canvasTex(256, 256, (g) => {
    g.fillStyle = '#dfd0b4';
    g.fillRect(0, 0, 256, 256);
    const rr = rng('paris:gravel');
    for (let i = 0; i < 600; i++) {
      g.fillStyle = rr() > 0.5 ? 'rgba(255,250,235,0.35)' : 'rgba(120,100,75,0.22)';
      g.fillRect(rr() * 256, rr() * 256, 2, 2);
    }
  }, T, [6, 12]);
  const gravelMat = T(new THREE.MeshPhysicalMaterial({ map: gravelTex, roughness: 0.55, clearcoat: 0.3 }));

  const cobbleTex = canvasTex(256, 256, (g) => {
    g.fillStyle = '#c8bca6';
    g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 16; r++) {
      const off = (r % 2) * 8;
      for (let c = 0; c < 16; c++) {
        g.fillStyle = (r + c) % 3 === 0 ? '#d8ccb6' : '#bfb39d';
        g.fillRect(c * 16 + off + 1, r * 16 + 1, 14, 14);
      }
    }
  }, T, [6, 10]);
  const cobbleMat = T(new THREE.MeshPhysicalMaterial({ map: cobbleTex, roughness: 0.45, clearcoat: 0.5 }));

  // South bank (-z up to z = +7.5) and North bank (z = +20.5 outward)
  const southGround = new THREE.Mesh(T(new THREE.BoxGeometry(160, 1.4, 88)), lawnMat);
  southGround.position.set(0, -0.7, -36.5);
  southGround.receiveShadow = true;
  group.add(southGround);

  const northGround = new THREE.Mesh(T(new THREE.BoxGeometry(160, 1.4, 70)), lawnMat);
  northGround.position.set(0, -0.7, 55.5);
  northGround.receiveShadow = true;
  group.add(northGround);

  // Central gravel esplanade & cross paths on Champ de Mars
  // lawn with a narrow gravel path: a wide flat gravel strip read as a beige wall from eye height
  const esplanadeLawn = new THREE.Mesh(T(new THREE.BoxGeometry(14.5, 0.04, 52)), lawnMat);
  esplanadeLawn.position.set(0, 0.004, -18.5);
  esplanadeLawn.receiveShadow = true;
  group.add(esplanadeLawn);
  const esplanade = new THREE.Mesh(T(new THREE.BoxGeometry(3.6, 0.05, 52)), gravelMat);
  esplanade.position.set(0, 0.006, -18.5);
  esplanade.receiveShadow = true;
  group.add(esplanade);

  const crossPath = new THREE.Mesh(T(new THREE.BoxGeometry(72, 0.045, 2.6)), gravelMat);
  crossPath.position.set(0, 0.006, -15.5);
  crossPath.receiveShadow = true;
  group.add(crossPath);

  const quaiRoad = new THREE.Mesh(T(new THREE.BoxGeometry(140, 0.05, 4.4)), cobbleMat);
  quaiRoad.position.set(0, 0.01, 5.3);
  quaiRoad.receiveShadow = true;
  group.add(quaiRoad);

  const northQuai = new THREE.Mesh(T(new THREE.BoxGeometry(140, 0.05, 5.0)), cobbleMat);
  northQuai.position.set(0, 0.01, 23.0);
  northQuai.receiveShadow = true;
  group.add(northQuai);

  const plazaRing = new THREE.Mesh(T(new THREE.CylinderGeometry(7.6, 7.6, 0.05, 36)), cobbleMat);
  plazaRing.position.set(0, 0.008, 0);
  plazaRing.receiveShadow = true;
  group.add(plazaRing);

  // Seine River (running along x at z = +14, z = 7.5 .. 20.5)
  const seineGeo = T(new THREE.PlaneGeometry(160, 13.5, 80, 16));
  seineGeo.rotateX(-Math.PI / 2);
  const seineBase = Float32Array.from(seineGeo.attributes.position.array);
  const seineMat = T(new THREE.MeshPhysicalMaterial({
    color: 0x2284ad, roughness: 0.1, metalness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.05,
  }));
  const seine = new THREE.Mesh(seineGeo, seineMat);
  seine.position.set(0, WATER_Y, SEINE_Z);
  seine.receiveShadow = true;
  group.add(seine);
  updaters.push((t) => {
    const p = seineGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = seineBase[i * 3], z = seineBase[i * 3 + 2];
      p.setY(i, 0.045 * (Math.sin(x * 0.45 - t * 1.8 + z * 0.3) + 0.5 * Math.cos(z * 0.7 + t * 1.4)));
    }
    p.needsUpdate = true;
    seineGeo.computeVertexNormals();
  });

  // Quay stone walls & riverside iron railings
  for (const [qz, rz] of [[7.5, 7.3], [20.5, 20.7]]) {
    const wall = addSolid(group, new THREE.Mesh(T(new THREE.BoxGeometry(150, 1.6, 0.7)), stoneMat), false, true);
    wall.position.set(0, -0.65, qz);
    for (let x = -44; x <= 44; x += 2.4) {
      if (Math.abs(x) < 3.6) continue;
      const post = new THREE.Mesh(T(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 6)), ironMat);
      post.position.set(x, 0.4, rz);
      group.add(post);
    }
    for (const [rx0, rx1] of [[-44, -3.6], [3.6, 44]]) {
      const rail = new THREE.Mesh(T(new THREE.BoxGeometry(rx1 - rx0, 0.06, 0.06)), ironMat);
      rail.position.set((rx0 + rx1) / 2, 0.76, rz);
      group.add(rail);
    }
  }

  // Toy river barge on the Seine
  const barge = new THREE.Group();
  barge.position.set(-14, WATER_Y + 0.05, SEINE_Z + 1.5);
  group.add(barge);
  addSolid(barge, new THREE.Mesh(T(new THREE.BoxGeometry(5.6, 0.65, 1.8)), gloss({ base: '#5a3220' }))).position.y = 0.25;
  addSolid(barge, new THREE.Mesh(T(new THREE.BoxGeometry(4.0, 0.45, 1.4)), gloss({ base: '#d99e38' }))).position.set(0.3, 0.72, 0);
  addSolid(barge, new THREE.Mesh(T(new THREE.BoxGeometry(1.1, 0.85, 1.2)), whiteMat)).position.set(-1.6, 0.88, 0);
  updaters.push((t) => {
    barge.position.y = WATER_Y + 0.06 + 0.04 * Math.sin(t * 2.0);
    barge.rotation.z = 0.025 * Math.sin(t * 1.5);
  });

  // Pont d'Iena (stone bridge at x = 0 spanning z = 6.5 .. 21.5, middle deck y = 0.85)
  const bridgeGroup = new THREE.Group();
  group.add(bridgeGroup);
  const deckMid = addSolid(bridgeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(6.6, 0.55, 6.2)), cobbleMat));
  deckMid.position.set(0, 0.575, SEINE_Z);
  for (const s of [-1, 1]) {
    const ramp = addSolid(bridgeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(6.6, 0.5, 4.9)), cobbleMat));
    ramp.position.set(0, 0.16, SEINE_Z + s * 5.25);
    ramp.rotation.x = s * 0.17;
    const parapet = addSolid(bridgeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.4, 0.8, 15.2)), stoneMat));
    parapet.position.set(s * 3.1, 0.88, SEINE_Z);
  }
  for (const az of [10.4, 14.0, 17.6]) {
    const archPier = addSolid(bridgeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(6.8, 1.9, 1.2)), pierMat));
    archPier.position.set(0, -0.35, az);
  }
  // Ornate Parisian bridge lamps
  const bulbMat = T(new THREE.MeshBasicMaterial({ color: 0xffe49e, toneMapped: false }));
  for (const s of [-1, 1]) {
    for (const lz of [8.6, 14.0, 19.4]) {
      const ly = lz === 14.0 ? 1.28 : 0.95;
      const post = new THREE.Mesh(T(new THREE.CylinderGeometry(0.05, 0.09, 2.2, 8)), ironMat);
      post.position.set(s * 3.1, ly + 1.1, lz);
      bridgeGroup.add(post);
      const globe = new THREE.Mesh(T(new THREE.SphereGeometry(0.18, 10, 8)), bulbMat);
      globe.position.set(s * 3.1, ly + 2.28, lz);
      bridgeGroup.add(globe);
    }
  }

  // ---------------- Champ de Mars dressing: hedges, flowerbeds, benches, lamps, trees ----------------
  const hedgeMat = gloss({ base: '#34742a', roughness: 0.55, clearcoat: 0.3 });
  for (const sx of [-1, 1]) {
    for (const hz of [-29, -22, -9]) {
      const h = addSolid(group, new THREE.Mesh(T(new THREE.BoxGeometry(1.1, 0.35, 4.4)), hedgeMat));
      h.position.set(sx * 7.8, 0.175, hz);
    }
    for (const fz of [-25.5, -19.5, -12.0]) {
      const bed = new THREE.Mesh(T(new THREE.BoxGeometry(1.8, 0.14, 2.6)), gloss({ base: '#5a3d28' }));
      bed.position.set(sx * 9.3, 0.07, fz);
      group.add(bed);
      const fColors = [redMat, goldMat, gloss({ base: '#e46ca6' }), whiteMat];
      for (let k = 0; k < 6; k++) {
        const fl = new THREE.Mesh(T(new THREE.SphereGeometry(0.16, 8, 6)), fColors[(k + Math.abs(fz)) % fColors.length]);
        fl.position.set(sx * 9.3 + ((k % 2) - 0.5) * 0.7, 0.22, fz + (Math.floor(k / 2) - 1) * 0.75);
        group.add(fl);
      }
    }
  }

  // Parisian benches & streetlamps along esplanade
  for (const sx of [-1, 1]) {
    for (const bz of [-26, -20, -8]) {
      const bench = new THREE.Group();
      bench.position.set(sx * 6.4, 0, bz);
      bench.rotation.y = sx * Math.PI / 2;
      addSolid(bench, new THREE.Mesh(T(new THREE.BoxGeometry(1.7, 0.1, 0.52)), kioskGreenMat)).position.y = 0.44;
      addSolid(bench, new THREE.Mesh(T(new THREE.BoxGeometry(1.7, 0.42, 0.08)), kioskGreenMat)).position.set(0, 0.7, -0.22);
      for (const lx of [-0.68, 0.68]) {
        addSolid(bench, new THREE.Mesh(T(new THREE.BoxGeometry(0.08, 0.44, 0.46)), ironMat)).position.set(lx, 0.22, 0);
      }
      group.add(bench);
    }
    for (const lz of [-28, -17, -6, 3.2]) {
      const lamp = new THREE.Group();
      lamp.position.set(sx * 7.6, 0, lz);
      addSolid(lamp, new THREE.Mesh(T(new THREE.CylinderGeometry(0.14, 0.22, 0.65, 8)), ironMat)).position.y = 0.325;
      addSolid(lamp, new THREE.Mesh(T(new THREE.CylinderGeometry(0.05, 0.08, 2.5, 8)), ironMat)).position.y = 1.9;
      const g1 = new THREE.Mesh(T(new THREE.SphereGeometry(0.22, 10, 8)), bulbMat);
      g1.position.y = 3.3;
      lamp.add(g1);
      group.add(lamp);
    }
  }

  // Trees (1889 smaller saplings vs today lush grown trees)
  const treeScale = isToday ? 1.45 : 0.74;
  function makeTree(x, z, seed) {
    const tr = rng(seed);
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    tg.scale.setScalar(treeScale * (0.88 + tr() * 0.24));
    addSolid(tg, new THREE.Mesh(T(new THREE.CylinderGeometry(0.14, 0.22, 1.9, 8)), trunkMat)).position.y = 0.95;
    for (let i = 0; i < 3; i++) {
      const puff = addSolid(tg, new THREE.Mesh(T(new THREE.SphereGeometry(0.95 - i * 0.14, 12, 10)), leafMats[i % leafMats.length]));
      puff.position.set((tr() - 0.5) * 0.55, 2.2 + i * 0.55, (tr() - 0.5) * 0.55);
      puff.scale.y = 0.85;
    }
    group.add(tg);
  }
  const treeSpots = [
    [-12.5, -28], [-13.5, -21], [-15.5, -6], [-18.0, 2.5],
    [12.5, -28], [13.5, -21], [15.5, -2], [18.5, 2.5],
    [-22, -16], [22, -16], [-16, 25], [-7, 25], [7, 25], [16, 25],
  ];
  treeSpots.forEach(([x, z], idx) => makeTree(x, z, `tree:${idx}`));

  // Today era: colourful tourists' umbrellas on lawn paths & bridge
  if (isToday) {
    const umbMats = [redMat, blueMat, goldMat, gloss({ base: '#38a66a' }), gloss({ base: '#d95aa4' })];
    const umbSpots = [[-2.4, 0, -14.2], [3.1, 0, -19.5], [-1.8, 0.85, 12.2], [1.9, 0.85, 16.0]];
    umbSpots.forEach(([ux, uy, uz], idx) => {
      const ug = new THREE.Group();
      ug.position.set(ux, uy, uz);
      put(ug, new THREE.Mesh(T(new THREE.CylinderGeometry(0.02, 0.02, 1.65, 6)), ironMat)).position.y = 0.9;
      const cap = addSolid(ug, new THREE.Mesh(T(new THREE.ConeGeometry(0.65, 0.28, 12)), umbMats[idx % umbMats.length]));
      cap.position.y = 1.68;
      group.add(ug);
    });
  }

  // ---------------- Cafe terrace near [12, 0, -10] ----------------
  const cafeGroup = new THREE.Group();
  cafeGroup.position.set(CAFE_POS[0], 0, CAFE_POS[2]);
  group.add(cafeGroup);
  const patio = addSolid(cafeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(7.6, 0.06, 6.0)), cobbleMat), false, true);
  patio.position.set(0, 0.03, 0);
  const cafeFacade = addSolid(cafeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(2.6, 4.2, 6.2)), gloss({ base: '#7d2027' })), false, true);
  cafeFacade.position.set(3.2, 2.1, 0);
  const cafeWinMat = gloss({ base: '#ffd98e', emissive: '#ffbb55', emissiveIntensity: 0.7 });
  for (const wz of [-1.6, 1.6]) {
    const win = new THREE.Mesh(T(new THREE.BoxGeometry(0.12, 1.8, 1.8)), cafeWinMat);
    win.position.set(1.88, 1.5, wz);
    cafeGroup.add(win);
  }
  const awningTex = canvasTex(256, 64, (g) => {
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 ? '#c8322e' : '#f6efe0';
      g.fillRect(i * 16, 0, 16, 64);
    }
  }, T);
  const awningMat = T(new THREE.MeshPhysicalMaterial({ map: awningTex, roughness: 0.45, clearcoat: 0.4 }));
  const awning = addSolid(cafeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(2.2, 0.14, 6.0)), awningMat), false, true);
  awning.position.set(1.0, 2.65, 0);
  awning.rotation.z = 0.25;
  const cafeSignTex = makeSignTexture({
    width: 512, height: 128, bg: '#201815', border: '#e8b84a', borderWidth: 10,
    lines: [{ text: 'CAFÉ DE PARIS', px: 54, color: '#f8e6b8' }],
  });
  T(cafeSignTex);
  const cafeSign = new THREE.Mesh(T(new THREE.BoxGeometry(0.12, 0.65, 3.0)), T(new THREE.MeshBasicMaterial({ map: cafeSignTex })));
  cafeSign.position.set(1.85, 3.25, 0);
  cafeGroup.add(cafeSign);
  const cafeFill = new THREE.PointLight(0xffcb78, 3.2, 10, 1.4);
  cafeFill.position.set(-0.6, 2.8, 0);
  cafeGroup.add(cafeFill);

  // Bistro tables & chairs (one table at [12.0, 0.06, -10.5] beside 'cafe' anchor [11.2, 0.06, -10.5])
  const tableOffsets = [[-0.5, -1.0], [-0.5, 1.4], [-2.4, -0.2], [-2.4, 2.0]];
  tableOffsets.forEach(([tx, tz], idx) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0.06, tz);
    addSolid(tg, new THREE.Mesh(T(new THREE.CylinderGeometry(0.05, 0.18, 0.72, 10)), ironMat)).position.y = 0.36;
    addSolid(tg, new THREE.Mesh(T(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 16)), whiteMat)).position.y = 0.73;
    // Espresso cup & croissant
    const cup = new THREE.Mesh(T(new THREE.CylinderGeometry(0.06, 0.04, 0.08, 10)), whiteMat);
    cup.position.set(0.14, 0.8, 0.1);
    tg.add(cup);
    const croissant = new THREE.Mesh(T(new THREE.TorusGeometry(0.08, 0.035, 6, 12, Math.PI * 1.2)), gloss({ base: '#d99838' }));
    croissant.rotation.x = Math.PI / 2;
    croissant.position.set(-0.12, 0.79, -0.08);
    tg.add(croissant);
    // Chairs
    for (const [cx, cz] of [[0, -0.68], [0, 0.68]]) {
      const ch = new THREE.Group();
      ch.position.set(cx, 0, cz);
      addSolid(ch, new THREE.Mesh(T(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 10)), gloss({ base: '#6e3d20' }))).position.y = 0.44;
      addSolid(ch, new THREE.Mesh(T(new THREE.CylinderGeometry(0.04, 0.04, 0.44, 6)), ironMat)).position.y = 0.22;
      addSolid(ch, new THREE.Mesh(T(new THREE.BoxGeometry(0.36, 0.36, 0.05)), gloss({ base: '#6e3d20' }))).position.set(0, 0.68, cz > 0 ? 0.2 : -0.2);
      tg.add(ch);
    }
    if (isToday && idx < 2) {
      const uCol = idx === 0 ? redMat : blueMat;
      put(tg, new THREE.Mesh(T(new THREE.CylinderGeometry(0.03, 0.03, 2.0, 6)), ironMat)).position.y = 1.7;
      const umb = addSolid(tg, new THREE.Mesh(T(new THREE.ConeGeometry(1.15, 0.42, 12)), uCol), false, true);
      umb.position.y = 2.65;
    }
    cafeGroup.add(tg);
  });

  // ---------------- Newspaper Kiosk near [-10, 0, -12] ----------------
  const kioskGroup = new THREE.Group();
  kioskGroup.position.set(KIOSK_POS[0], 0, KIOSK_POS[2]);
  kioskGroup.rotation.y = Math.PI - 0.55;
  group.add(kioskGroup);
  addSolid(kioskGroup, new THREE.Mesh(T(new THREE.CylinderGeometry(1.45, 1.5, 0.14, 8)), stoneMat), false, true).position.y = 0.07;
  addSolid(kioskGroup, new THREE.Mesh(T(new THREE.CylinderGeometry(1.22, 1.25, 2.35, 8)), kioskGreenMat)).position.y = 1.28;
  addSolid(kioskGroup, new THREE.Mesh(T(new THREE.CylinderGeometry(1.52, 1.48, 0.28, 8)), kioskGreenMat)).position.y = 2.55;
  addSolid(kioskGroup, new THREE.Mesh(T(new THREE.SphereGeometry(1.38, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), kioskGreenMat)).position.y = 2.65;
  addSolid(kioskGroup, new THREE.Mesh(T(new THREE.ConeGeometry(0.22, 0.65, 10)), goldMat)).position.y = 4.25;
  // Counter & displayed newspapers
  addSolid(kioskGroup, new THREE.Mesh(T(new THREE.BoxGeometry(1.6, 0.1, 0.55)), gloss({ base: '#7d4a26' }))).position.set(0, 1.05, 1.32);
  const paperTex = canvasTex(128, 128, (g) => {
    g.fillStyle = '#f2e8cf';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#24201c';
    g.fillRect(10, 10, 108, 16);
    g.fillStyle = '#8b8374';
    for (let y = 38; y < 114; y += 12) g.fillRect(10, y, 48, 6);
    for (let y = 38; y < 114; y += 12) g.fillRect(68, y, 50, 6);
  }, T);
  const paperMat = T(new THREE.MeshPhysicalMaterial({ map: paperTex, roughness: 0.55 }));
  for (const px of [-0.45, 0.0, 0.45]) {
    const p = new THREE.Mesh(T(new THREE.BoxGeometry(0.38, 0.48, 0.03)), paperMat);
    p.position.set(px, 1.34, 1.3);
    p.rotation.x = -0.2;
    kioskGroup.add(p);
  }
  const kioskSignTex = makeSignTexture({
    width: 512, height: 128, bg: '#153e2b', border: '#e8b84a', borderWidth: 8,
    lines: [{ text: 'JOURNAUX', px: 58, color: '#f8e6b8' }],
  });
  T(kioskSignTex);
  const kioskSign = new THREE.Mesh(T(new THREE.BoxGeometry(1.6, 0.42, 0.08)), T(new THREE.MeshBasicMaterial({ map: kioskSignTex })));
  kioskSign.position.set(0, 2.55, 1.54);
  kioskGroup.add(kioskSign);

  // ---------------- Army Radio Hut (office) at foot of south-west pillar ----------------
  const hutGroup = new THREE.Group();
  hutGroup.position.set(HUT_POS[0], 0, HUT_POS[2]);
  group.add(hutGroup);
  const hutWoodMat = gloss({ base: '#5f6842', roughness: 0.45, clearcoat: 0.55 });
  const hutTrimMat = gloss({ base: '#3d452a', roughness: 0.5 });
  addSolid(hutGroup, new THREE.Mesh(T(new THREE.BoxGeometry(3.2, 0.16, 2.5)), gloss({ base: '#6e5034' })), false, true).position.y = 0.08;
  // Back (+z) and left (-x) walls; -z and +x sides are open for camera views from lawn/plaza!
  addSolid(hutGroup, new THREE.Mesh(T(new THREE.BoxGeometry(3.2, 2.25, 0.14)), hutWoodMat), false, true).position.set(0, 1.2, 1.18);
  addSolid(hutGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.14, 2.25, 2.5)), hutWoodMat), false, true).position.set(-1.53, 1.2, 0);
  addSolid(hutGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.14, 2.25, 0.14)), hutTrimMat), false, true).position.set(1.53, 1.2, 1.18);
  // Roof (castShadow: false so interior & actor stay bright!)
  const hutRoof = addSolid(hutGroup, new THREE.Mesh(T(new THREE.BoxGeometry(3.5, 0.22, 2.8)), hutTrimMat), false, true);
  hutRoof.position.set(0, 2.42, 0);
  // Radio desk + equipment inside hut
  addSolid(hutGroup, new THREE.Mesh(T(new THREE.BoxGeometry(1.8, 0.72, 0.75)), gloss({ base: '#784c28' })), false, true).position.set(0.3, 0.44, 0.62);
  addSolid(hutGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.95, 0.52, 0.45)), gloss({ base: '#2c3336' })), false, true).position.set(0.3, 1.06, 0.65);
  const radioDialMat = T(new THREE.MeshBasicMaterial({ color: 0xffd36b, toneMapped: false }));
  const radioDial = new THREE.Mesh(T(new THREE.CircleGeometry(0.13, 14)), radioDialMat);
  radioDial.position.set(0.15, 1.08, 0.42);
  radioDial.rotation.y = Math.PI;
  hutGroup.add(radioDial);
  const radioSideDial = new THREE.Mesh(T(new THREE.CircleGeometry(0.1, 12)), radioDialMat);
  radioSideDial.position.set(0.785, 1.08, 0.65);
  radioSideDial.rotation.y = Math.PI / 2;
  hutGroup.add(radioSideDial);
  const morseKey = new THREE.Mesh(T(new THREE.BoxGeometry(0.16, 0.06, 0.24)), goldMat);
  morseKey.position.set(-0.35, 0.83, 0.5);
  hutGroup.add(morseKey);
  const hutMast = new THREE.Mesh(T(new THREE.CylinderGeometry(0.05, 0.07, 0.75, 8)), goldMat);
  hutMast.position.set(0, 2.8, 0);
  hutGroup.add(hutMast);
  const hutLight = new THREE.PointLight(0xffd288, 4.5, 6.5, 1.4);
  hutLight.position.set(0, 2.0, -0.2);
  hutGroup.add(hutLight);

  // ---------------- Haussmann Building Ring (radius >= 40) ----------------
  const haussFacadeTex = canvasTex(256, 256, (g) => {
    g.fillStyle = '#efe4ce';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#dfd0b4';
    g.fillRect(0, 195, 256, 61);
    g.fillStyle = '#c8b89b';
    g.fillRect(0, 190, 256, 6);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const x = 16 + c * 60;
        const y = 18 + r * 56;
        g.fillStyle = '#33465c';
        g.fillRect(x, y, 30, 38);
        g.fillStyle = '#f8d688';
        if ((r + c) % 3 === 0) g.fillRect(x + 4, y + 4, 22, 30);
        g.fillStyle = '#1e2428';
        g.fillRect(x - 4, y + 32, 38, 6); // wrought-iron balcony bar
      }
    }
  }, T, [2, 1]);
  const haussMat = T(new THREE.MeshPhysicalMaterial({ map: haussFacadeTex, roughness: 0.45, clearcoat: 0.4 }));
  const chimMat = gloss({ base: '#c46a44', roughness: 0.5 });

  for (let ring = 0; ring < 2; ring++) {
    const count = ring === 0 ? 24 : 28;
    const baseR = ring === 0 ? 44 : 57;
    for (let i = 0; i < count; i++) {
      const a = ((i + ring * 0.5) / count) * Math.PI * 2;
      const r = baseR + (i % 3) * 1.8;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      // Leave a gap directly over the Seine water channel (z = 7.5..20.5) at inner ring, keep outer ring continuous
      if (ring === 0 && bz > 7 && bz < 21) continue;
      const bw = 9.5 + (i % 3) * 1.6;
      const bh = 8.5 + (i % 4) * 1.6 + ring * 2.2;
      const bd = 7.2;
      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);
      bg.rotation.y = Math.atan2(-bx, -bz);
      const body = new THREE.Mesh(T(new THREE.BoxGeometry(bw, bh, bd)), haussMat);
      body.position.y = bh * 0.5;
      body.receiveShadow = true;
      bg.add(body);
      const mansard = new THREE.Mesh(T(new THREE.CylinderGeometry(bw * 0.52, bw * 0.68, 2.8, 4)), slateMat);
      mansard.rotation.y = Math.PI / 4;
      mansard.scale.set(1, 1, bd / bw);
      mansard.position.y = bh + 1.4;
      bg.add(mansard);
      for (const cx of [-bw * 0.25, bw * 0.25]) {
        const ch = new THREE.Mesh(T(new THREE.CylinderGeometry(0.24, 0.28, 1.3, 6)), chimMat);
        ch.position.set(cx, bh + 3.1, 0);
        bg.add(ch);
      }
      group.add(bg);
    }
  }

  // ---------------- Study Interior Zone at [200, 0, 0] ----------------
  const studyGroup = new THREE.Group();
  studyGroup.position.set(...STUDY_POS);
  group.add(studyGroup);
  const studyFloor = new THREE.Mesh(T(new THREE.BoxGeometry(8.5, 0.2, 7.0)), gloss({ base: '#8c5a32', roughness: 0.4 }));
  studyFloor.position.y = -0.1;
  studyFloor.receiveShadow = true;
  studyGroup.add(studyFloor);
  const wallMat = gloss({ base: '#e5dcc5', roughness: 0.55 });
  const trimWood = gloss({ base: '#593922', roughness: 0.42 });
  // Back wall with window cutout (left wall + right wall + back piers)
  put(studyGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.25, 4.4, 7.0)), wallMat)).position.set(-4.1, 2.2, 0);
  put(studyGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.25, 4.4, 7.0)), wallMat)).position.set(4.1, 2.2, 0);
  put(studyGroup, new THREE.Mesh(T(new THREE.BoxGeometry(3.8, 4.4, 0.25)), wallMat)).position.set(-2.2, 2.2, -3.3);
  put(studyGroup, new THREE.Mesh(T(new THREE.BoxGeometry(1.9, 4.4, 0.25)), wallMat)).position.set(3.2, 2.2, -3.3);
  put(studyGroup, new THREE.Mesh(T(new THREE.BoxGeometry(2.8, 1.1, 0.25)), wallMat)).position.set(1.0, 0.55, -3.3);
  put(studyGroup, new THREE.Mesh(T(new THREE.BoxGeometry(2.8, 1.0, 0.25)), wallMat)).position.set(1.0, 3.9, -3.3);
  // Window mullions + distant tower view outside window
  put(studyGroup, new THREE.Mesh(T(new THREE.BoxGeometry(2.6, 0.07, 0.1)), trimWood)).position.set(1.0, 2.25, -3.25);
  put(studyGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.07, 2.3, 0.1)), trimWood)).position.set(1.0, 2.25, -3.25);
  const miniTower = new THREE.Mesh(T(new THREE.ConeGeometry(1.5, 11.5, 4)), bronzeMat);
  miniTower.rotation.y = Math.PI / 4;
  miniTower.position.set(1.2, 2.5, -14.0);
  studyGroup.add(miniTower);
  const miniCity = new THREE.Mesh(T(new THREE.BoxGeometry(18, 2.5, 3)), gloss({ base: '#dfd2b8' }));
  miniCity.position.set(1.0, -0.5, -15.5);
  studyGroup.add(miniCity);
  const studySky = new THREE.Mesh(
    T(new THREE.PlaneGeometry(36, 22)),
    T(new THREE.MeshBasicMaterial({ map: skyTex, fog: false }))
  );
  studySky.position.set(1.0, 4.5, -22.0);
  studyGroup.add(studySky);
  // Wall Calendar ("1909")
  const calTex = canvasTex(128, 160, (g) => {
    g.fillStyle = '#f8f2e4';
    g.fillRect(0, 0, 128, 160);
    g.fillStyle = '#c4322c';
    g.fillRect(0, 0, 128, 42);
    g.fillStyle = '#ffffff';
    g.font = 'bold 24px sans-serif';
    g.textAlign = 'center';
    g.fillText('DEC', 64, 30);
    g.fillStyle = '#1d1b18';
    g.font = 'bold 44px sans-serif';
    g.fillText('1909', 64, 108);
  }, T);
  const calMesh = new THREE.Mesh(T(new THREE.BoxGeometry(0.75, 0.95, 0.05)), T(new THREE.MeshPhysicalMaterial({ map: calTex, roughness: 0.4 })));
  calMesh.position.set(-1.6, 2.05, -3.14);
  studyGroup.add(calMesh);
  // Oak desk, green banker's lamp, papers & warm study light
  addSolid(studyGroup, new THREE.Mesh(T(new THREE.BoxGeometry(2.3, 0.1, 1.15)), trimWood)).position.set(0.4, 0.78, -0.5);
  for (const [lx, lz] of [[-0.65, -0.95], [1.45, -0.95], [-0.65, -0.05], [1.45, -0.05]]) {
    put(studyGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.1, 0.74, 0.1)), trimWood)).position.set(lx, 0.37, lz);
  }
  const lampBase = new THREE.Mesh(T(new THREE.CylinderGeometry(0.14, 0.18, 0.42, 10)), goldMat);
  lampBase.position.set(1.15, 1.04, -0.7);
  studyGroup.add(lampBase);
  const lampShade = new THREE.Mesh(T(new THREE.CylinderGeometry(0.12, 0.18, 0.26, 12)), gloss({ base: '#2c8a48', emissive: '#64d87a', emissiveIntensity: 0.45 }));
  lampShade.rotation.z = Math.PI / 2;
  lampShade.position.set(1.15, 1.28, -0.7);
  studyGroup.add(lampShade);
  put(studyGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.48, 0.02, 0.36)), whiteMat)).position.set(0.25, 0.84, -0.45);
  const studyLight = new THREE.PointLight(0xffcb78, 5.5, 12, 1.4);
  studyLight.position.set(0.5, 2.4, 0.4);
  studyGroup.add(studyLight);

  // ---------------- PROPS ----------------

  // 1. TOWER (build {t,dur,from,to}, hidden)
  const towerRoot = new THREE.Group();
  group.add(towerRoot);
  const unitCylGeo = T(new THREE.CylinderGeometry(1, 1, 1, 6));

  // 4 stone piers at corners
  const pierGroup = new THREE.Group();
  towerRoot.add(pierGroup);
  const pC = legCenter(0);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const p1 = addSolid(pierGroup, new THREE.Mesh(T(new THREE.BoxGeometry(1.65, 0.5, 1.65)), pierMat));
    p1.position.set(sx * pC, 0.25, sz * pC);
    const p2 = addSolid(pierGroup, new THREE.Mesh(T(new THREE.BoxGeometry(1.42, 0.22, 1.42)), stoneMat));
    p2.position.set(sx * pC, 0.61, sz * pC);
  }

  // 18 height segments for progressive `build`
  const towerSegments = [];
  const segSpecs = [
    [0.5, 2.1], [2.1, 3.7], [3.7, 5.3], [5.3, PLAT1_Y], // 0..3
    'PLAT1',                                              // 4
    [PLAT1_Y, 8.6], [8.6, 10.2], [10.2, 11.8], [11.8, 13.4], [13.4, PLAT2_Y], // 5..9
    'PLAT2',                                              // 10
    [PLAT2_Y, 17.1], [17.1, 19.2], [19.2, 21.3], [21.3, 23.4], [23.4, 25.5], [25.5, TOP_DECK_Y], // 11..16
    'TOP',                                                // 17
  ];

  segSpecs.forEach((spec, idx) => {
    const sg = new THREE.Group();
    towerRoot.add(sg);
    if (Array.isArray(spec)) {
      const [y0, y1] = spec;
      const rad = lerp(0.095, 0.068, y0 / TOP_DECK_Y);
      const mats = buildTowerLatticeSlice(y0, y1, rad, true);
      sg.add(makeStrutInstanced(mats, unitCylGeo, bronzeMat, y0 < PLAT1_Y));
    } else if (spec === 'PLAT1') {
      const deck = addSolid(sg, new THREE.Mesh(T(new THREE.BoxGeometry(6.8, 0.36, 6.8)), bronzeMat), false, true);
      deck.position.y = PLAT1_Y - 0.18;
      const frieze = new THREE.Mesh(T(new THREE.BoxGeometry(7.05, 0.18, 7.05)), bronzeDarkMat);
      frieze.position.y = PLAT1_Y - 0.12;
      sg.add(frieze);
      // Iron lace arches spanning between the 4 legs below 1st floor
      const archMats = [];
      for (const side of [0, 1, 2, 3]) {
        const steps = 10;
        for (let k = 0; k < steps; k++) {
          const u0 = k / steps, u1 = (k + 1) / steps;
          const a0 = u0 * Math.PI, a1 = u1 * Math.PI;
          const span0 = lerp(-3.1, 3.1, u0), span1 = lerp(-3.1, 3.1, u1);
          const ay0 = 3.2 + Math.sin(a0) * 3.1, ay1 = 3.2 + Math.sin(a1) * 3.1;
          const p0 = side < 2 ? [span0, ay0, (side === 0 ? -1 : 1) * 3.2] : [(side === 2 ? -1 : 1) * 3.2, ay0, span0];
          const p1 = side < 2 ? [span1, ay1, (side === 0 ? -1 : 1) * 3.2] : [(side === 2 ? -1 : 1) * 3.2, ay1, span1];
          const pt0 = side < 2 ? [span0, PLAT1_Y - 0.3, (side === 0 ? -1 : 1) * 3.2] : [(side === 2 ? -1 : 1) * 3.2, PLAT1_Y - 0.3, span0];
          pushStrutMatrix(archMats, p0, p1, 0.08);
          pushStrutMatrix(archMats, p0, pt0, 0.045);
        }
      }
      sg.add(makeStrutInstanced(archMats, unitCylGeo, bronzeDarkMat, false));
      // Perimeter railing
      for (const s of [-1, 1]) {
        put(sg, new THREE.Mesh(T(new THREE.BoxGeometry(6.7, 0.06, 0.06)), ironMat)).position.set(0, PLAT1_Y + 0.55, s * 3.32);
        put(sg, new THREE.Mesh(T(new THREE.BoxGeometry(0.06, 0.06, 6.7)), ironMat)).position.set(s * 3.32, PLAT1_Y + 0.55, 0);
      }
      // 1st-floor restaurant with warm windows
      const restBody = addSolid(sg, new THREE.Mesh(T(new THREE.BoxGeometry(3.8, 1.15, 3.8)), bronzeDarkMat), false, true);
      restBody.position.y = PLAT1_Y + 0.575;
      const winGlow = gloss({ base: '#ffd98a', emissive: '#ffb648', emissiveIntensity: 0.85 });
      for (const s of [-1, 1]) {
        put(sg, new THREE.Mesh(T(new THREE.BoxGeometry(3.1, 0.72, 0.08)), winGlow)).position.set(0, PLAT1_Y + 0.6, s * 1.91);
        put(sg, new THREE.Mesh(T(new THREE.BoxGeometry(0.08, 0.72, 3.1)), winGlow)).position.set(s * 1.91, PLAT1_Y + 0.6, 0);
      }
      const restRoof = new THREE.Mesh(T(new THREE.BoxGeometry(4.15, 0.2, 4.15)), slateMat);
      restRoof.position.y = PLAT1_Y + 1.24;
      sg.add(restRoof);
      const restLight = new THREE.PointLight(0xffcb78, 3.2, 7.5, 1.4);
      restLight.position.set(0, PLAT1_Y + 1.1, -2.5);
      sg.add(restLight);
    } else if (spec === 'PLAT2') {
      const deck2 = addSolid(sg, new THREE.Mesh(T(new THREE.BoxGeometry(4.2, 0.32, 4.2)), bronzeMat), false, true);
      deck2.position.y = PLAT2_Y - 0.16;
      for (const s of [-1, 1]) {
        put(sg, new THREE.Mesh(T(new THREE.BoxGeometry(4.1, 0.05, 0.05)), ironMat)).position.set(0, PLAT2_Y + 0.5, s * 2.02);
        put(sg, new THREE.Mesh(T(new THREE.BoxGeometry(0.05, 0.05, 4.1)), ironMat)).position.set(s * 2.02, PLAT2_Y + 0.5, 0);
      }
      const obs = new THREE.Mesh(T(new THREE.BoxGeometry(1.9, 0.9, 1.9)), gloss({ base: '#ffd98a', emissive: '#ffbe55', emissiveIntensity: 0.55 }));
      obs.position.y = PLAT2_Y + 0.45;
      sg.add(obs);
    } else if (spec === 'TOP') {
      const corbel = new THREE.Mesh(T(new THREE.BoxGeometry(1.26, 0.16, 1.26)), bronzeDarkMat);
      corbel.position.y = TOP_DECK_Y - 0.24;
      sg.add(corbel);
      const deck3 = new THREE.Mesh(T(new THREE.BoxGeometry(1.48, 0.24, 1.48)), bronzeMat);
      deck3.position.y = TOP_DECK_Y - 0.12;
      sg.add(deck3);
      for (const s of [-1, 1]) {
        put(sg, new THREE.Mesh(T(new THREE.BoxGeometry(1.44, 0.04, 0.04)), ironMat)).position.set(0, TOP_DECK_Y + 0.42, s * 0.71);
        put(sg, new THREE.Mesh(T(new THREE.BoxGeometry(0.04, 0.04, 1.44)), ironMat)).position.set(s * 0.71, TOP_DECK_Y + 0.42, 0);
        for (const sz of [-1, 1]) {
          put(sg, new THREE.Mesh(T(new THREE.BoxGeometry(0.04, 0.42, 0.04)), ironMat)).position.set(s * 0.71, TOP_DECK_Y + 0.21, sz * 0.71);
        }
      }
      // Small lantern (y = 27.5 .. 29.0) + flagpole to exact y = 30.0
      const lantGlass = new THREE.Mesh(
        T(new THREE.CylinderGeometry(0.28, 0.30, 0.88, 12)),
        gloss({ base: '#ffe49e', emissive: '#ffc954', emissiveIntensity: 0.95 })
      );
      lantGlass.position.y = TOP_DECK_Y + 0.44;
      sg.add(lantGlass);
      const lantDome = new THREE.Mesh(T(new THREE.SphereGeometry(0.33, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), bronzeDarkMat);
      lantDome.scale.y = 1.3;
      lantDome.position.y = TOP_DECK_Y + 0.88;
      sg.add(lantDome);
      const flagpole = new THREE.Mesh(T(new THREE.CylinderGeometry(0.025, 0.038, 1.25, 8)), goldMat);
      flagpole.position.y = 29.375; // reaches exact y = 30.0
      sg.add(flagpole);
      const flagBaseX = 0.03;
      put(sg, new THREE.Mesh(T(new THREE.BoxGeometry(0.18, 0.26, 0.03)), blueMat)).position.set(flagBaseX + 0.09, 29.78, 0);
      put(sg, new THREE.Mesh(T(new THREE.BoxGeometry(0.18, 0.26, 0.03)), whiteMat)).position.set(flagBaseX + 0.27, 29.78, 0);
      put(sg, new THREE.Mesh(T(new THREE.BoxGeometry(0.18, 0.26, 0.03)), redMat)).position.set(flagBaseX + 0.45, 29.78, 0);
    }
    towerSegments.push(sg);
  });

  // Scaffolding cranes visible while building (when era !== 'today' and k < 0.995)
  const buildCranes = new THREE.Group();
  buildCranes.visible = false;
  towerRoot.add(buildCranes);
  const craneYellowMat = gloss({ base: '#e5a428', roughness: 0.32 });
  const buildCraneArms = [];
  for (const sx of [-1, 1]) {
    const cg = new THREE.Group();
    cg.position.set(sx * 1.4, 0, 0);
    put(cg, new THREE.Mesh(T(new THREE.BoxGeometry(0.45, 1.4, 0.45)), craneYellowMat)).position.y = 0.7;
    const arm = new THREE.Group();
    arm.position.y = 1.4;
    const jib = new THREE.Mesh(T(new THREE.BoxGeometry(3.2, 0.18, 0.22)), craneYellowMat);
    jib.position.set(sx * 1.1, 0.55, 0);
    jib.rotation.z = sx * 0.32;
    arm.add(jib);
    cg.add(arm);
    buildCraneArms.push(arm);
    buildCranes.add(cg);
  }
  const scaffCollar = new THREE.Mesh(T(new THREE.BoxGeometry(4.4, 0.22, 4.4)), gloss({ base: '#b57b42' }));
  buildCranes.add(scaffCollar);

  towerRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) { towerRoot.visible = false; return; }
    towerRoot.visible = true;
    const b = last(raw, 'build', tRel) || first(raw, 'build');
    const k = b ? lerp(b.from ?? 0, b.to ?? 1, clamp((tRel - (b.t ?? 0)) / Math.max(0.05, b.dur ?? 1), 0, 1)) : 1;
    towerSegments.forEach((sg, i) => {
      const u = clamp(k * TOWER_SEGS - i, 0, 1);
      sg.visible = u > 0;
      if (u > 0 && u < 1) {
        const s = 0.85 + 0.15 * ease.outCubic(u);
        sg.scale.set(s, 1, s);
      } else {
        sg.scale.set(1, 1, 1);
      }
    });
    pierGroup.visible = true;
    const activeBuilding = Boolean(b) && k > 0.02 && k < 0.995 && !isToday;
    buildCranes.visible = activeBuilding;
    if (activeBuilding) {
      const topH = clamp(k, 0.05, 0.96) * TOP_DECK_Y;
      buildCranes.position.y = topH;
      const wScale = clamp(legCenter(topH) / 2.2, 0.35, 1.35);
      scaffCollar.scale.set(wScale, 1, wScale);
      buildCraneArms.forEach((arm, i) => { arm.rotation.y = Math.sin(tRel * 1.4 + i * 2) * 0.6; });
    }
  };
  props.tower = towerRoot;

  // 2. ANTENNA (show {t}, pulse {t}, hidden)
  const antennaRoot = new THREE.Group();
  antennaRoot.visible = false;
  group.add(antennaRoot);
  const wiresGroup = new THREE.Group();
  antennaRoot.add(wiresGroup);
  const antGlowMat = T(new THREE.MeshBasicMaterial({ color: 0xffe680, toneMapped: false }));
  const antMast = new THREE.Mesh(T(new THREE.CylinderGeometry(0.04, 0.06, 2.1, 8)), goldMat);
  antMast.position.set(0, 29.4, 0);
  wiresGroup.add(antMast);
  const antTip = new THREE.Mesh(T(new THREE.SphereGeometry(0.18, 12, 10)), antGlowMat);
  antTip.position.set(0, 30.5, 0);
  wiresGroup.add(antTip);
  const wireMat = T(new THREE.MeshBasicMaterial({ color: 0x7ae2ff, toneMapped: false }));
  for (let w = 0; w < 3; w++) {
    const pts = [];
    const start = new THREE.Vector3((w - 1) * 0.16, 29.2, 0);
    const end = new THREE.Vector3(HUT_POS[0] + (w - 1) * 0.14, 2.85, HUT_POS[2]);
    for (let s = 0; s <= 16; s++) {
      const u = s / 16;
      const p = start.clone().lerp(end, u);
      p.y -= Math.sin(u * Math.PI) * (0.9 + w * 0.2);
      pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    wiresGroup.add(new THREE.Mesh(T(new THREE.TubeGeometry(curve, 20, 0.032, 6, false)), wireMat));
  }
  const pulseGroup = new THREE.Group();
  antennaRoot.add(pulseGroup);
  const pulseWaves = Array.from({ length: 3 }, () => {
    const mat = T(new THREE.MeshBasicMaterial({
      color: 0x6ce5ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, toneMapped: false, depthWrite: false,
    }));
    const ring = new THREE.Mesh(T(new THREE.TorusGeometry(1, 0.045, 8, 40)), mat);
    ring.position.set(0, 29.4, 0);
    pulseGroup.add(ring);
    return { ring, mat };
  });

  antennaRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) { antennaRoot.visible = false; return; }
    const s = last(raw, 'show', tRel);
    const p = last(raw, 'pulse', tRel);
    antennaRoot.visible = Boolean(s || p);
    wiresGroup.visible = Boolean(s);
    if (s) {
      const dt = tRel - s.t;
      const k = ease.outBack(clamp(dt / 0.3, 0, 1));
      wiresGroup.scale.setScalar(Math.max(0.01, k));
      const glow = 0.65 + 0.35 * Math.sin(dt * 8.0);
      antTip.scale.setScalar(0.85 + 0.35 * glow);
      wireMat.color.setHex(0x6ce5ff).lerp(new THREE.Color(0xffe680), glow * 0.55);
    }
    pulseGroup.visible = Boolean(p);
    if (p) {
      const dt = tRel - p.t;
      const dur = p.dur ?? 2.5;
      pulseWaves.forEach((w, i) => {
        const local = dt - i * 0.45;
        if (local < 0 || local > dur) {
          w.ring.visible = false;
        } else {
          w.ring.visible = true;
          const u = local / dur;
          const rad = lerp(0.8, 22.0, ease.outCubic(u));
          w.ring.scale.set(rad, rad, Math.max(0.25, 1.2 - u * 0.8));
          w.mat.opacity = 0.9 * (1 - u * u);
        }
      });
    }
  };
  props.antenna = antennaRoot;

  // 3. WEATHER (show {t}, hidden)
  const weatherRoot = new THREE.Group();
  weatherRoot.position.set(-0.50, TOP_DECK_Y, -0.50);
  weatherRoot.visible = false;
  group.add(weatherRoot);
  put(weatherRoot, new THREE.Mesh(T(new THREE.CylinderGeometry(0.04, 0.05, 0.95, 8)), goldMat)).position.y = 0.475;
  const instBox = new THREE.Mesh(T(new THREE.BoxGeometry(0.34, 0.30, 0.30)), whiteMat);
  instBox.position.set(0.20, 0.40, 0);
  weatherRoot.add(instBox);
  const anemoSpin = new THREE.Group();
  anemoSpin.position.y = 0.96;
  weatherRoot.add(anemoSpin);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const arm = new THREE.Mesh(T(new THREE.BoxGeometry(0.38, 0.03, 0.03)), ironMat);
    arm.position.set(Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19);
    arm.rotation.y = -a;
    anemoSpin.add(arm);
    const cup = new THREE.Mesh(T(new THREE.SphereGeometry(0.09, 10, 8)), goldMat);
    cup.position.set(Math.cos(a) * 0.38, 0, Math.sin(a) * 0.38);
    anemoSpin.add(cup);
  }
  weatherRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const s = last(raw, 'show', tRel);
    if (isHidden(raw) || !s) { weatherRoot.visible = false; return; }
    weatherRoot.visible = true;
    const dt = tRel - s.t;
    weatherRoot.scale.setScalar(Math.max(0.01, ease.outBack(clamp(dt / 0.25, 0, 1))));
    anemoSpin.rotation.y = dt * 9.5;
  };
  props.weather = weatherRoot;

  // 4. DROP (fall {t, dur}, hidden)
  const dropRoot = new THREE.Group();
  dropRoot.visible = false;
  group.add(dropRoot);
  const dropBall = addSolid(dropRoot, new THREE.Mesh(T(new THREE.SphereGeometry(0.24, 16, 12)), redMat));
  const dropDots = Array.from({ length: 14 }, () => {
    const d = new THREE.Mesh(T(new THREE.SphereGeometry(0.075, 8, 6)), T(new THREE.MeshBasicMaterial({ color: 0xffe48a, toneMapped: false })));
    dropRoot.add(d);
    return d;
  });
  dropRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const f = last(raw, 'fall', tRel);
    if (isHidden(raw) || !f) { dropRoot.visible = false; return; }
    dropRoot.visible = true;
    const dur = Math.max(0.1, f.dur ?? 1.4);
    const u = clamp((tRel - f.t) / dur, 0, 1);
    const x = 0.6;
    const z = -1.75;
    const curY = lerp(PLAT2_Y, 0.24, u * u);
    dropBall.position.set(x, curY, z);
    dropDots.forEach((dot, i) => {
      const du = (i + 1) / (dropDots.length + 1);
      const dy = lerp(PLAT2_Y, 0.24, du * du);
      dot.visible = dy > curY + 0.35;
      dot.position.set(x, dy, z);
    });
  };
  props.drop = dropRoot;

  // 5. LETTER (show {t}, hidden) - giant newspaper page on the lawn (blank headline area)
  const letterRoot = new THREE.Group();
  letterRoot.position.set(-5.6, 0, -12.2);
  letterRoot.rotation.y = 0.22;
  letterRoot.visible = false;
  group.add(letterRoot);
  const newsTex = canvasTex(512, 640, (g) => {
    g.fillStyle = '#efe6cf';
    g.fillRect(0, 0, 512, 640);
    g.strokeStyle = '#383028';
    g.lineWidth = 6;
    g.strokeRect(14, 14, 484, 612);
    // Decorative thin masthead rule (headline area below stays clean & blank!)
    g.fillStyle = '#2a221c';
    g.fillRect(30, 34, 452, 16);
    g.fillRect(30, 58, 452, 4);
    // Blank headline zone y = 68..220 intentionally empty for film cards
    // Engraved tower vignette + columns in lower half
    g.fillStyle = '#d8ccb2';
    g.fillRect(32, 232, 200, 180);
    g.strokeStyle = '#5a4e42';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(132, 248); g.lineTo(106, 396);
    g.moveTo(132, 248); g.lineTo(158, 396);
    g.moveTo(102, 340); g.lineTo(162, 340);
    g.stroke();
    g.fillStyle = '#6e6456';
    for (let y = 236; y < 590; y += 18) {
      if (y < 424) g.fillRect(250, y, 230, 8);
      else { g.fillRect(32, y, 210, 8); g.fillRect(262, y, 218, 8); }
    }
  }, T);
  const newsGeo = T(new THREE.PlaneGeometry(2.1, 2.8, 8, 12));
  const newsBasePos = Float32Array.from(newsGeo.attributes.position.array);
  const newsMat = T(new THREE.MeshPhysicalMaterial({ map: newsTex, roughness: 0.55, clearcoat: 0.2, side: THREE.DoubleSide }));
  const newsMesh = addSolid(letterRoot, new THREE.Mesh(newsGeo, newsMat));
  newsMesh.position.y = 1.45;
  letterRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const s = last(raw, 'show', tRel);
    if (isHidden(raw) || !s) { letterRoot.visible = false; return; }
    letterRoot.visible = true;
    const dt = tRel - s.t;
    const k = ease.outBack(clamp(dt / 0.35, 0, 1));
    letterRoot.scale.setScalar(Math.max(0.01, k));
    const p = newsGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const bx = newsBasePos[i * 3], by = newsBasePos[i * 3 + 1];
      const topFrac = clamp((by + 1.4) / 2.8, 0, 1);
      p.setZ(i, 0.08 * topFrac * Math.sin(dt * 3.8 + bx * 1.9 + by * 1.4));
    }
    p.needsUpdate = true;
    newsGeo.computeVertexNormals();
  };
  props.letter = letterRoot;

  // 6. PERMIT (show {t}, stamp {t}, hidden)
  const permitRoot = new THREE.Group();
  permitRoot.position.set(4.4, 0, -9.8);
  permitRoot.rotation.y = -0.35;
  permitRoot.visible = false;
  group.add(permitRoot);
  for (const [lx, rx] of [[-0.65, -0.1], [0.65, 0.1]]) {
    const leg = addSolid(permitRoot, new THREE.Mesh(T(new THREE.BoxGeometry(0.1, 2.45, 0.1)), gloss({ base: '#784824' })));
    leg.position.set(lx, 1.18, 0);
    leg.rotation.z = rx;
  }
  addSolid(permitRoot, new THREE.Mesh(T(new THREE.BoxGeometry(0.1, 2.35, 0.1)), gloss({ base: '#784824' }))).position.set(0, 1.12, 0.65);
  const easelBoard = new THREE.Group();
  easelBoard.position.set(0, 1.45, -0.08);
  easelBoard.rotation.x = -0.14;
  permitRoot.add(easelBoard);
  const permitTex = canvasTex(256, 320, (g) => {
    g.fillStyle = '#f4e6c2';
    g.fillRect(0, 0, 256, 320);
    g.strokeStyle = '#9c7840';
    g.lineWidth = 8;
    g.strokeRect(12, 12, 232, 296);
    g.fillStyle = '#382a1c';
    g.font = 'bold 26px sans-serif';
    g.textAlign = 'center';
    g.fillText('PERMIS', 128, 56);
    g.font = 'bold 34px sans-serif';
    g.fillText('1889 - 1909', 128, 102);
    g.fillStyle = '#6c5a44';
    for (let y = 132; y < 220; y += 20) g.fillRect(32, y, 192, 6);
    g.fillStyle = '#c4322c';
    g.beginPath(); g.arc(180, 260, 22, 0, Math.PI * 2); g.fill();
  }, T);
  easelBoard.add(new THREE.Mesh(T(new THREE.BoxGeometry(1.55, 2.05, 0.06)), T(new THREE.MeshPhysicalMaterial({ map: permitTex, roughness: 0.45 }))));
  const stampMark = new THREE.Mesh(
    T(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 20)),
    T(new THREE.MeshBasicMaterial({ color: 0xd92626, toneMapped: false }))
  );
  stampMark.rotation.x = Math.PI / 2;
  stampMark.position.set(0, -0.1, -0.045);
  stampMark.visible = false;
  easelBoard.add(stampMark);
  const stampTool = new THREE.Group();
  stampTool.position.set(0, -0.1, -0.18);
  put(stampTool, new THREE.Mesh(T(new THREE.CylinderGeometry(0.38, 0.38, 0.18, 16)), redMat)).rotation.x = Math.PI / 2;
  const stampHandle = new THREE.Mesh(T(new THREE.CylinderGeometry(0.12, 0.08, 0.55, 10)), gloss({ base: '#6e3f20' }));
  stampHandle.rotation.x = Math.PI / 2;
  stampHandle.position.z = -0.34;
  stampTool.add(stampHandle);
  stampTool.visible = false;
  easelBoard.add(stampTool);

  permitRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const s = last(raw, 'show', tRel);
    if (isHidden(raw) || !s) { permitRoot.visible = false; return; }
    permitRoot.visible = true;
    permitRoot.scale.setScalar(Math.max(0.01, ease.outBack(clamp((tRel - s.t) / 0.3, 0, 1))));
    const st = last(raw, 'stamp', tRel);
    if (!st) {
      stampMark.visible = false;
      stampTool.visible = false;
      easelBoard.scale.setScalar(1);
    } else {
      const dt = tRel - st.t;
      const hitU = clamp(dt / 0.14, 0, 1);
      stampMark.visible = dt >= 0.12;
      stampTool.visible = dt < 0.7;
      if (dt < 0.14) {
        stampTool.position.z = lerp(-1.4, -0.14, hitU * hitU);
      } else {
        const pull = clamp((dt - 0.14) / 0.45, 0, 1);
        stampTool.position.z = lerp(-0.14, -1.1, ease.outCubic(pull));
      }
      const bounce = dt >= 0.12 && dt < 0.45 ? 1 + 0.08 * Math.sin((dt - 0.12) * 28) * Math.exp(-(dt - 0.12) * 8) : 1;
      easelBoard.scale.setScalar(bounce);
    }
  };
  props.permit = permitRoot;

  // 7. SCRAP (show {t}, hidden) - ghost tower + red cut lines at legs + scrap pile
  const scrapRoot = new THREE.Group();
  scrapRoot.visible = false;
  group.add(scrapRoot);
  const ghostMat = T(new THREE.MeshBasicMaterial({
    color: 0x5ee0ff, transparent: true, opacity: 0.36, wireframe: true, toneMapped: false,
  }));
  const ghostMats = [];
  for (let i = 0; i < 12; i++) {
    const y0 = (i / 12) * TOP_DECK_Y;
    const y1 = ((i + 1) / 12) * TOP_DECK_Y;
    ghostMats.push(...buildTowerLatticeSlice(y0, y1, 0.085, false));
  }
  scrapRoot.add(makeStrutInstanced(ghostMats, unitCylGeo, ghostMat, false));
  const cutMat = T(new THREE.MeshBasicMaterial({ color: 0xff2c2c, toneMapped: false }));
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    for (const cy of [1.8, 6.2]) {
      const c = legCenter(cy);
      const cut = new THREE.Mesh(T(new THREE.BoxGeometry(1.75, 0.16, 1.75)), cutMat);
      cut.position.set(sx * c, cy, sz * c);
      scrapRoot.add(cut);
    }
  }
  const scrapPile = new THREE.Group();
  scrapPile.position.set(6.2, 0, -5.5);
  scrapRoot.add(scrapPile);
  const sRand = rng('paris:scrap');
  for (let i = 0; i < 16; i++) {
    const beam = addSolid(scrapPile, new THREE.Mesh(T(new THREE.BoxGeometry(1.6 + sRand() * 1.4, 0.18, 0.22)), i % 2 ? bronzeDarkMat : ironMat));
    beam.position.set((sRand() - 0.5) * 2.2, 0.12 + (i / 16) * 0.9, (sRand() - 0.5) * 1.8);
    beam.rotation.set((sRand() - 0.5) * 0.6, sRand() * Math.PI, (sRand() - 0.5) * 0.6);
  }
  scrapRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const s = last(raw, 'show', tRel);
    if (isHidden(raw) || !s) { scrapRoot.visible = false; return; }
    scrapRoot.visible = true;
    const dt = tRel - s.t;
    ghostMat.opacity = 0.34 + 0.12 * Math.sin(dt * 5.0);
    scrapPile.scale.setScalar(Math.max(0.01, ease.outBack(clamp(dt / 0.35, 0, 1))));
  };
  props.scrap = scrapRoot;

  // 8. CRANE (on {t}, hidden) - two demolition cranes approaching from -x
  const craneRoot = new THREE.Group();
  craneRoot.visible = false;
  group.add(craneRoot);
  const demoCranes = [-3.6, 3.6].map((cz) => {
    const cg = new THREE.Group();
    cg.position.set(-22, 0, cz);
    addSolid(cg, new THREE.Mesh(T(new THREE.BoxGeometry(3.2, 0.55, 1.9)), ironMat)).position.y = 0.275;
    addSolid(cg, new THREE.Mesh(T(new THREE.BoxGeometry(2.4, 1.4, 1.7)), craneYellowMat)).position.set(-0.2, 1.25, 0);
    const boom = addSolid(cg, new THREE.Mesh(T(new THREE.BoxGeometry(0.32, 8.8, 0.32)), craneYellowMat));
    boom.position.set(2.4, 5.1, 0);
    boom.rotation.z = -0.45;
    const ballPivot = new THREE.Group();
    ballPivot.position.set(4.3, 8.9, 0);
    cg.add(ballPivot);
    put(ballPivot, new THREE.Mesh(T(new THREE.CylinderGeometry(0.03, 0.03, 3.6, 6)), ironMat)).position.y = -1.8;
    addSolid(ballPivot, new THREE.Mesh(T(new THREE.SphereGeometry(0.55, 14, 12)), ironMat)).position.y = -3.7;
    craneRoot.add(cg);
    return { cg, ballPivot, cz };
  });
  craneRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const on = last(raw, 'on', tRel);
    if (isHidden(raw) || !on) { craneRoot.visible = false; return; }
    craneRoot.visible = true;
    const dt = tRel - on.t;
    const u = ease.outCubic(clamp(dt / Math.max(0.2, on.dur ?? 2.0), 0, 1));
    demoCranes.forEach((dc, idx) => {
      dc.cg.position.x = lerp(-24 - idx * 2, -10.5, u);
      dc.ballPivot.rotation.z = 0.25 * Math.sin(dt * 3.4 + idx * 1.3);
    });
  };
  props.crane = craneRoot;

  // 9. WAR (on {t}, hidden) - darker mood via lightPreset + sweeping searchlights + horizon flashes
  const lp = ctx.lightPreset;
  const baseLight = lp ? {
    lift: lp.grade?.lift ? [...lp.grade.lift] : null,
    gain: lp.grade?.gain ? [...lp.grade.gain] : null,
    bloom: lp.bloom ?? 0.35,
    amb: lp.ambient?.isColor ? lp.ambient.getHex() : null,
  } : null;

  const warRoot = new THREE.Group();
  warRoot.visible = false;
  group.add(warRoot);
  const warDimDome = new THREE.Mesh(
    T(new THREE.SphereGeometry(180, 20, 12)),
    T(new THREE.MeshBasicMaterial({ color: 0x0b162a, transparent: true, opacity: 0.45, side: THREE.BackSide, fog: false, depthWrite: false }))
  );
  warRoot.add(warDimDome);
  const searchBeamMat = T(new THREE.MeshBasicMaterial({
    color: 0xdff2ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  }));
  const searchLights = [
    [-6.5, 0.2, -5.5], [6.5, 0.2, -5.5], [-2.8, PLAT1_Y, -2.8], [2.8, PLAT1_Y, 2.8],
  ].map(([bx, by, bz]) => {
    const sg = new THREE.Group();
    sg.position.set(bx, by, bz);
    const cone = new THREE.Mesh(T(new THREE.ConeGeometry(2.4, 34, 16, 1, true)), searchBeamMat);
    cone.position.y = 17;
    cone.rotation.x = Math.PI;
    sg.add(cone);
    warRoot.add(sg);
    return sg;
  });
  const horizonFlashes = [
    [-38, 2.5, 32], [28, 3.0, 38], [-18, 2.0, 46], [42, 2.5, 22],
  ].map(([fx, fy, fz]) => {
    const mat = T(new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
    const m = new THREE.Mesh(T(new THREE.SphereGeometry(2.4, 10, 8)), mat);
    m.position.set(fx, fy, fz);
    warRoot.add(m);
    return { m, mat };
  });

  warRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const on = last(raw, 'on', tRel);
    const active = !isHidden(raw) && Boolean(on);
    warRoot.visible = active;
    if (lp && baseLight) {
      if (active) {
        const k = clamp((tRel - on.t) / 0.35, 0, 1);
        if (baseLight.lift) lp.grade.lift = baseLight.lift.map((v, i) => lerp(v, [-0.025, -0.015, 0.015][i], k));
        if (baseLight.gain) lp.grade.gain = baseLight.gain.map((v, i) => lerp(v, [0.46, 0.52, 0.74][i], k));
        lp.bloom = baseLight.bloom + 0.12 * k;
        if (baseLight.amb !== null) lp.ambient.setHex(baseLight.amb).lerp(new THREE.Color(0x283e66), k * 0.8);
      } else {
        if (baseLight.lift) lp.grade.lift = [...baseLight.lift];
        if (baseLight.gain) lp.grade.gain = [...baseLight.gain];
        lp.bloom = baseLight.bloom;
        if (baseLight.amb !== null) lp.ambient.setHex(baseLight.amb);
      }
    }
    if (!active) return;
    const dt = tRel - on.t;
    searchLights.forEach((sg, i) => {
      sg.rotation.z = 0.48 * Math.sin(dt * (1.2 + i * 0.23) + i * 1.5);
      sg.rotation.x = 0.35 * Math.cos(dt * (0.95 + i * 0.17) + i);
    });
    horizonFlashes.forEach((hf, i) => {
      const cyc = ((dt * 1.45 + i * 0.37) % 1 + 1) % 1;
      const flash = cyc < 0.18 ? Math.sin((cyc / 0.18) * Math.PI) : 0;
      hf.m.visible = flash > 0.02;
      hf.mat.opacity = 0.9 * flash;
      hf.m.scale.setScalar(0.6 + 1.2 * flash);
    });
  };
  props.war = warRoot;

  // 10. MESSAGE (send {t, from, to}, hidden) - glowing envelope flying in an arc
  const msgRoot = new THREE.Group();
  msgRoot.visible = false;
  group.add(msgRoot);
  const envGroup = new THREE.Group();
  msgRoot.add(envGroup);
  const envBody = new THREE.Mesh(
    T(new THREE.BoxGeometry(0.75, 0.08, 0.52)),
    gloss({ base: '#fff3d1', emissive: '#ffd36b', emissiveIntensity: 0.75 })
  );
  envGroup.add(envBody);
  const envSeal = new THREE.Mesh(T(new THREE.CylinderGeometry(0.1, 0.1, 0.095, 12)), redMat);
  envGroup.add(envSeal);
  const msgTrail = Array.from({ length: 10 }, () => {
    const dot = new THREE.Mesh(T(new THREE.SphereGeometry(0.11, 8, 6)), T(new THREE.MeshBasicMaterial({ color: 0xffe48a, toneMapped: false })));
    msgRoot.add(dot);
    return dot;
  });

  // 11. FIREWORKS (on {t}, hidden)
  const fwRoot = new THREE.Group();
  fwRoot.visible = false;
  group.add(fwRoot);
  const fwColors = [0xffd85a, 0xff5a6a, 0x62d8ff, 0xf8f4ec];
  const fwBursts = [
    [-7, 32, 2], [7, 33.5, -2], [0, 35.5, 0], [5, 29, 4],
  ].map(([bx, by, bz], bIdx) => {
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    const mat = T(new THREE.MeshBasicMaterial({ color: fwColors[bIdx % fwColors.length], transparent: true, opacity: 1, toneMapped: false }));
    const sparks = [];
    const fr = rng(`fw:${bIdx}`);
    for (let s = 0; s < 22; s++) {
      const th = fr() * Math.PI * 2;
      const ph = Math.acos(2 * fr() - 1);
      const sp = 2.5 + fr() * 2.5;
      const m = new THREE.Mesh(T(new THREE.SphereGeometry(0.16, 8, 6)), mat);
      bg.add(m);
      sparks.push({ m, vx: Math.sin(ph) * Math.cos(th) * sp, vy: Math.cos(ph) * sp, vz: Math.sin(ph) * Math.sin(th) * sp });
    }
    fwRoot.add(bg);
    return { bg, mat, sparks, delay: bIdx * 0.45 };
  });
  fwRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const on = last(raw, 'on', tRel);
    if (isHidden(raw) || !on) { fwRoot.visible = false; return; }
    fwRoot.visible = true;
    const dt = tRel - on.t;
    fwBursts.forEach((b) => {
      const local = dt - b.delay;
      if (local < 0) { b.bg.visible = false; return; }
      const u = (local % 2.2) / 2.2;
      b.bg.visible = true;
      b.mat.opacity = 1 - u * u;
      const t = u * 1.6;
      b.sparks.forEach((sp) => {
        sp.m.position.set(sp.vx * t, sp.vy * t - 1.8 * t * t, sp.vz * t);
        sp.m.scale.setScalar(Math.max(0.1, 1 - u * 0.7));
      });
    });
  };
  props.fireworks = fwRoot;

  // ---------------- Anchors ----------------
  const anchors = {
    'tower.base': [0, 0, 0],
    'tower.first': [0, PLAT1_Y, -2.5],
    'tower.top': [0.75, TOP_DECK_Y, -0.75],
    lawn: [0, 0, -18],
    cafe: [11.2, 0.06, -10.5],
    kiosk: [-9.6, 0, -12.0],
    bridge: [0, 0.85, SEINE_Z],
    office: [HUT_POS[0], 0.08, HUT_POS[2] - 0.1],
    study: [STUDY_POS[0] - 0.9, 0, 0.2],
  };

  // Wire message.applyAnim after anchors exist
  msgRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const s = last(raw, 'send', tRel);
    if (isHidden(raw) || !s) { msgRoot.visible = false; return; }
    msgRoot.visible = true;
    const fromP = resolvePos(s.from, anchors, anchors['tower.top']);
    const toP = resolvePos(s.to, anchors, anchors.office);
    const dur = Math.max(0.1, s.dur ?? 1.2);
    const u = clamp((tRel - s.t) / dur, 0, 1);
    const evalArc = (uu) => [
      lerp(fromP[0], toP[0], uu),
      lerp(fromP[1], toP[1], uu) + Math.sin(uu * Math.PI) * 3.8 + 0.4,
      lerp(fromP[2], toP[2], uu),
    ];
    const cur = evalArc(u);
    const nxt = evalArc(Math.min(1, u + 0.02));
    envGroup.position.set(cur[0], cur[1], cur[2]);
    envGroup.lookAt(nxt[0], nxt[1], nxt[2]);
    envGroup.scale.setScalar(1.0 + 0.15 * Math.sin(tRel * 12));
    msgTrail.forEach((dot, i) => {
      const tu = u - (i + 1) * 0.04;
      dot.visible = tu >= 0;
      if (tu >= 0) {
        const tp = evalArc(tu);
        dot.position.set(tp[0], tp[1], tp[2]);
        dot.scale.setScalar(Math.max(0.2, 1 - i * 0.09));
      }
    });
  };
  props.message = msgRoot;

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
