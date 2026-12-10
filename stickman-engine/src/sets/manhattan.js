import * as THREE from 'three';
import { gloss } from '../materials/gloss.js';
import { clamp, ease, lerp, rng } from '../core/time.js';

// Glossy toy-diorama 1978 Midtown Manhattan: 40 m Citicorp Center on 4 middle-of-side stilts,
// St Peter's Church, sunken plaza, Lexington Ave with taxis/subway/newsstand, Midtown ring,
// Chrysler Building, plus office [200,0,0], joint [-200,0,0], and sea [0,0,400] zones.
// setOpts: { time: 'day' | 'night' | 'storm' }. All anims are pure functions of shot-relative tRel.

const TOWER_W = 8.0;
const TOWER_HALF = TOWER_W * 0.5; // 4.0
const STILT_H = 9.0;
const SHAFT_TOP_Y = 36.0;
const TOWER_H = 40.0;
const STILT_SIZE = 1.8;
const STILT_OFFSET = 3.1; // centered at middle of each side (outer face flush at ±4.0)

const OFFICE_POS = [200, 0, 0];
const JOINT_POS = [-200, 0, 0];
const SEA_POS = [0, 0, 400];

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

function makeBeam(parent, p1, p2, w, d, mat, track, cast = false) {
  const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const v2 = new THREE.Vector3(p2[0], p2[1], p2[2]);
  const dir = v2.clone().sub(v1);
  const len = dir.length();
  if (len < 1e-4) return null;
  const mid = v1.addScaledVector(dir, 0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, len, d)), mat);
  m.position.copy(mid);
  m.quaternion.copy(q);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function makeIBeam(parent, p1, p2, flangeW, depth, thick, mat, track) {
  const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const v2 = new THREE.Vector3(p2[0], p2[1], p2[2]);
  const dir = v2.clone().sub(v1);
  const len = dir.length();
  const g = new THREE.Group();
  g.position.copy(v1.addScaledVector(dir, 0.5));
  g.quaternion.setFromUnitVectors(UP, dir.clone().normalize());

  const web = new THREE.Mesh(track(new THREE.BoxGeometry(depth - thick * 2, len, thick)), mat);
  web.castShadow = web.receiveShadow = true;
  g.add(web);
  for (const s of [-1, 1]) {
    const fl = new THREE.Mesh(track(new THREE.BoxGeometry(thick, len, flangeW)), mat);
    fl.position.x = s * (depth * 0.5 - thick * 0.5);
    fl.castShadow = fl.receiveShadow = true;
    g.add(fl);
  }
  parent.add(g);
  return g;
}

function makeArrow(len, radius, mat, track) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(radius, radius, len * 0.68, 12)), mat);
  shaft.position.y = len * 0.34;
  const head = new THREE.Mesh(track(new THREE.ConeGeometry(radius * 2.5, len * 0.34, 16)), mat);
  head.position.y = len * 0.84;
  g.add(shaft, head);
  return g; // points along +y from origin
}

export function buildManhattan(opts = {}, ctx = {}) {
  const timeMode = opts.time === 'night' || opts.time === 'storm' ? opts.time : 'day';
  const isNight = timeMode === 'night';
  const isStorm = timeMode === 'storm';

  const group = new THREE.Group();
  const disposables = [];
  const T = (x) => { disposables.push(x); return x; };
  const props = {};
  const updaters = [];

  // ---------------- Shared glossy palette ----------------
  const alumMat = gloss({ base: isStorm ? '#cfd8e0' : '#e6ecf2', metal: 0.25, roughness: 0.26, clearcoat: 0.9 });
  const darkMetalMat = gloss({ base: '#262d36', metal: 0.4, roughness: 0.32, clearcoat: 0.8 });
  const steelMat = gloss({ base: '#4a5562', metal: 0.55, roughness: 0.3, clearcoat: 0.85 });
  const whiteMat = gloss({ base: '#f5f2eb', roughness: 0.36 });
  const creamMat = gloss({ base: '#dfd2b8', roughness: 0.42 });
  const taxiYellowMat = gloss({ base: '#f5be18', roughness: 0.24, clearcoat: 1.0 });
  const redMat = gloss({ base: '#d42e28', roughness: 0.28, clearcoat: 0.95 });
  const blueMat = gloss({ base: '#215ba6', roughness: 0.3, clearcoat: 0.9 });
  const subwayGreenMat = gloss({ base: '#1a5a3a', roughness: 0.32, clearcoat: 0.88 });
  const goldMat = gloss({ base: '#e8b84a', metal: 1 });
  const trunkMat = gloss({ base: '#6b472b', roughness: 0.55, clearcoat: 0.35 });
  const leafMats = [
    gloss({ base: isStorm ? '#3c7a38' : '#4fa33a', roughness: 0.42, clearcoat: 0.5 }),
    gloss({ base: isStorm ? '#4a8a44' : '#65b846', roughness: 0.42, clearcoat: 0.5 }),
    gloss({ base: isStorm ? '#2f632c' : '#3d822d', roughness: 0.46, clearcoat: 0.5 }),
  ];

  // ---------------- Sky Dome ----------------
  const skyTex = canvasTex(64, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    if (isNight) {
      gr.addColorStop(0.0, '#060c1f');
      gr.addColorStop(0.55, '#0f1e42');
      gr.addColorStop(1.0, '#1c3366');
    } else if (isStorm) {
      gr.addColorStop(0.0, '#222d38');
      gr.addColorStop(0.55, '#465866');
      gr.addColorStop(1.0, '#72828f');
    } else {
      gr.addColorStop(0.0, '#5a9be3');
      gr.addColorStop(0.55, '#9ed0f5');
      gr.addColorStop(1.0, '#e3f1fc');
    }
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 256);
    if (isNight) {
      const sr = rng('manhattan:stars');
      for (let i = 0; i < 65; i++) {
        const sy = sr() * 145;
        g.fillStyle = `rgba(255,248,220,${0.45 + sr() * 0.55})`;
        g.fillRect(sr() * 64, sy, 1.5, 1.5);
      }
    }
  }, T);
  const skyDome = new THREE.Mesh(
    T(new THREE.SphereGeometry(180, 24, 16)),
    T(new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }))
  );
  group.add(skyDome);

  // ---------------- Ground, Lexington Avenue & Sidewalks ----------------
  const asphaltTex = canvasTex(512, 256, (g) => {
    g.fillStyle = isStorm ? '#2e343c' : '#353a42';
    g.fillRect(0, 0, 512, 256);
    const rr = rng('manhattan:asphalt');
    for (let i = 0; i < 600; i++) {
      g.fillStyle = rr() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
      g.fillRect(rr() * 512, rr() * 256, 3, 2);
    }
  }, T, [14, 1]);
  const asphaltMat = T(new THREE.MeshPhysicalMaterial({
    map: asphaltTex, roughness: isStorm ? 0.16 : 0.42, clearcoat: isStorm ? 0.95 : 0.35,
  }));
  const cityBase = new THREE.Mesh(T(new THREE.BoxGeometry(180, 1.2, 180)), asphaltMat);
  cityBase.position.set(0, -0.74, 0);
  cityBase.receiveShadow = true;
  group.add(cityBase);

  // Lexington Avenue lane markings along x (z in [-25.2, -18.2], center z = -21.7)
  const yellowLineMat = T(new THREE.MeshBasicMaterial({ color: 0xf5be20, toneMapped: false }));
  const whiteLineMat = T(new THREE.MeshBasicMaterial({ color: 0xf2f0ea, toneMapped: false }));
  for (const dz of [-0.14, 0.14]) {
    put(group, new THREE.Mesh(T(new THREE.BoxGeometry(140, 0.015, 0.1)), yellowLineMat)).position.set(0, -0.132, -21.7 + dz);
  }
  for (const cx of [-13.5, 13.5]) {
    for (let k = 0; k < 6; k++) {
      put(group, new THREE.Mesh(T(new THREE.BoxGeometry(1.4, 0.015, 0.45)), whiteLineMat)).position.set(cx, -0.132, -24.4 + k * 1.08);
    }
  }

  // Sidewalk & granite plaza textures
  const sidewalkTex = canvasTex(256, 256, (g) => {
    g.fillStyle = isStorm ? '#7d858e' : '#b8b2a6';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = isStorm ? '#5b626a' : '#8f897d';
    g.lineWidth = 3;
    for (let i = 0; i <= 256; i += 64) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
    }
  }, T, [14, 3]);
  const sidewalkMat = T(new THREE.MeshPhysicalMaterial({
    map: sidewalkTex, roughness: isStorm ? 0.25 : 0.48, clearcoat: isStorm ? 0.75 : 0.3,
  }));

  const plazaTex = canvasTex(256, 256, (g) => {
    g.fillStyle = isStorm ? '#899098' : '#cfc2b8';
    g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        g.fillStyle = (r + c) % 2 ? 'rgba(255,250,245,0.12)' : 'rgba(80,70,65,0.08)';
        g.fillRect(c * 32 + 1, r * 32 + 1, 30, 30);
      }
    }
  }, T, [10, 10]);
  const plazaMat = T(new THREE.MeshPhysicalMaterial({
    map: plazaTex, roughness: isStorm ? 0.24 : 0.42, clearcoat: isStorm ? 0.8 : 0.4,
  }));

  // North sidewalk (z in [-18.2, -10.5], top at y = 0)
  const northSidewalk = addSolid(group, new THREE.Mesh(T(new THREE.BoxGeometry(64, 0.28, 7.7)), sidewalkMat), false, true);
  northSidewalk.position.set(0, -0.14, -14.35);

  // South sidewalk across Lexington Ave (z in [-33.0, -25.2], top at y = 0)
  const southSidewalk = addSolid(group, new THREE.Mesh(T(new THREE.BoxGeometry(64, 0.28, 7.8)), sidewalkMat), false, true);
  southSidewalk.position.set(0, -0.14, -29.1);

  // Citicorp Plaza deck split around the sunken plaza pit (pit: x in [5.6, 12.2], z in [-9.6, -2.0])
  const plazaSlabs = [
    [-4.2, 19.6, 0.0, 21.0],   // west + center x in [-14.0, 5.6], z in [-10.5, +10.5]
    [13.6, 2.8, 0.0, 21.0],    // far east x in [12.2, 15.0]
    [8.9, 6.6, -10.05, 0.9],   // south lip of pit z in [-10.5, -9.6]
    [8.9, 6.6, 4.25, 12.5],    // north of pit z in [-2.0, +10.5]
  ];
  for (const [px, pw, pz, pd] of plazaSlabs) {
    const slab = addSolid(group, new THREE.Mesh(T(new THREE.BoxGeometry(pw, 0.28, pd)), plazaMat), false, true);
    slab.position.set(px, -0.14, pz);
  }
  // Sunken plaza floor (y = -0.65) + steps + seating + sculpture
  const sunkenFloor = addSolid(group, new THREE.Mesh(T(new THREE.BoxGeometry(6.8, 0.2, 7.8)), plazaMat), false, true);
  sunkenFloor.position.set(8.9, -0.75, -5.8);
  for (let st = 0; st < 3; st++) {
    const step = addSolid(group, new THREE.Mesh(T(new THREE.BoxGeometry(0.45, 0.22, 4.2)), creamMat), true, true);
    step.position.set(5.8 + st * 0.42, -0.11 - st * 0.21, -5.8);
  }
  for (const [tx, tz, uCol] of [[8.4, -7.8, redMat], [10.4, -4.0, taxiYellowMat]]) {
    const tg = new THREE.Group();
    tg.position.set(tx, -0.65, tz);
    addSolid(tg, new THREE.Mesh(T(new THREE.CylinderGeometry(0.05, 0.16, 0.68, 8)), darkMetalMat)).position.y = 0.34;
    addSolid(tg, new THREE.Mesh(T(new THREE.CylinderGeometry(0.48, 0.48, 0.06, 12)), whiteMat)).position.y = 0.7;
    put(tg, new THREE.Mesh(T(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 6)), darkMetalMat)).position.y = 1.6;
    addSolid(tg, new THREE.Mesh(T(new THREE.ConeGeometry(0.95, 0.35, 12)), uCol)).position.y = 2.45;
    group.add(tg);
  }
  const plazaSculpture = addSolid(group, new THREE.Mesh(T(new THREE.TorusGeometry(0.65, 0.16, 10, 18)), redMat));
  plazaSculpture.position.set(10.2, 0.15, -7.4);
  plazaSculpture.rotation.set(0.3, 0.6, 0.4);

  // ---------------- St Peter's Church under SW cantilevered corner ----------------
  const church = new THREE.Group();
  church.position.set(-2.85, 0, -2.75);
  group.add(church);
  const chBody = addSolid(church, new THREE.Mesh(T(new THREE.BoxGeometry(2.1, 2.5, 2.2)), whiteMat));
  chBody.position.y = 1.25;
  // Slanted skylight roof on church
  const chRoofShape = new THREE.Shape();
  chRoofShape.moveTo(-1.1, 0); chRoofShape.lineTo(1.1, 0); chRoofShape.lineTo(1.1, 1.15); chRoofShape.closePath();
  const chRoofGeo = T(new THREE.ExtrudeGeometry(chRoofShape, { depth: 2.26, bevelEnabled: false }));
  chRoofGeo.translate(0, 0, -1.13);
  const chRoof = addSolid(church, new THREE.Mesh(chRoofGeo, whiteMat));
  chRoof.position.y = 2.5;
  const chGlassMat = gloss({
    base: '#3b82b8', emissive: isNight ? '#ffca66' : '#3b82b8', emissiveIntensity: isNight ? 0.9 : 0.15, roughness: 0.1,
  });
  put(church, new THREE.Mesh(T(new THREE.BoxGeometry(1.5, 1.1, 0.08)), chGlassMat)).position.set(0, 1.5, -1.11);
  put(church, new THREE.Mesh(T(new THREE.BoxGeometry(0.65, 1.1, 0.08)), darkMetalMat)).position.set(0, 0.55, -1.11);
  put(church, new THREE.Mesh(T(new THREE.BoxGeometry(0.08, 0.65, 0.08)), goldMat)).position.set(0.85, 3.9, 0);
  put(church, new THREE.Mesh(T(new THREE.BoxGeometry(0.42, 0.08, 0.08)), goldMat)).position.set(0.85, 4.02, 0);

  // ---------------- Lexington Ave Street Dressing (taxis, cars, subway, newsstand, hydrants, lamps, trees) ----------------
  function buildCar(bodyMat, isTaxi = false, isPolice = false) {
    const cg = new THREE.Group();
    const chassis = addSolid(cg, new THREE.Mesh(T(new THREE.BoxGeometry(3.5, 0.65, 1.42)), bodyMat));
    chassis.position.y = 0.52;
    const cabin = addSolid(cg, new THREE.Mesh(T(new THREE.BoxGeometry(1.85, 0.56, 1.26)), isPolice ? whiteMat : bodyMat));
    cabin.position.set(-0.15, 1.08, 0);
    const glassM = gloss({ base: '#1e2c3d', roughness: 0.1 });
    put(cg, new THREE.Mesh(T(new THREE.BoxGeometry(1.9, 0.38, 1.18)), glassM)).position.set(-0.15, 1.08, 0);
    // Chrome bumpers
    for (const bx of [-1.78, 1.78]) {
      put(cg, new THREE.Mesh(T(new THREE.BoxGeometry(0.1, 0.16, 1.46)), alumMat)).position.set(bx, 0.36, 0);
    }
    // Wheels
    for (const [wx, wz] of [[-1.05, -0.72], [-1.05, 0.72], [1.05, -0.72], [1.05, 0.72]]) {
      const tire = addSolid(cg, new THREE.Mesh(T(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12)), darkMetalMat));
      tire.rotation.x = Math.PI / 2;
      tire.position.set(wx, 0.28, wz);
      const hub = new THREE.Mesh(T(new THREE.CylinderGeometry(0.14, 0.14, 0.2, 10)), alumMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(wx, 0.28, wz);
      cg.add(hub);
    }
    // Headlights & taillights
    const headMat = T(new THREE.MeshBasicMaterial({ color: isNight ? 0xfff3b8 : 0xe8e4d4, toneMapped: false }));
    const tailMat = T(new THREE.MeshBasicMaterial({ color: 0xff2b22, toneMapped: false }));
    for (const lz of [-0.48, 0.48]) {
      put(cg, new THREE.Mesh(T(new THREE.BoxGeometry(0.08, 0.16, 0.22)), headMat)).position.set(1.76, 0.56, lz);
      put(cg, new THREE.Mesh(T(new THREE.BoxGeometry(0.08, 0.16, 0.22)), tailMat)).position.set(-1.76, 0.56, lz);
    }
    if (isTaxi) {
      const sign = new THREE.Mesh(T(new THREE.BoxGeometry(0.28, 0.18, 0.56)), T(new THREE.MeshBasicMaterial({ color: 0xffe478, toneMapped: false })));
      sign.position.set(-0.1, 1.44, 0);
      cg.add(sign);
      for (const sz of [-0.72, 0.72]) {
        for (let k = 0; k < 6; k++) {
          put(cg, new THREE.Mesh(T(new THREE.BoxGeometry(0.22, 0.12, 0.03)), k % 2 ? darkMetalMat : whiteMat)).position.set(-0.8 + k * 0.3, 0.68, sz);
        }
      }
    }
    return cg;
  }

  // City car parked at the kerb right beside `mayor` [-6, 0, -18]
  const mayorCar = buildCar(gloss({ base: '#1b273b', roughness: 0.22, clearcoat: 1.0 }));
  mayorCar.position.set(-5.0, -0.14, -19.15);
  group.add(mayorCar);

  // Other parked 1970s cars along kerb
  for (const [cx, cz, col, dir] of [
    [-16.5, -19.15, '#c9542b', 0],
    [13.5, -19.15, '#4b7840', 0],
    [16.5, -24.2, '#d49a2a', Math.PI],
  ]) {
    const car = buildCar(gloss({ base: col, roughness: 0.26, clearcoat: 0.95 }));
    car.position.set(cx, -0.14, cz);
    car.rotation.y = dir;
    group.add(car);
  }

  // Animated yellow Checker Taxis driving along Lexington Ave (staying clear of x in [-3.5, +1.5] at t=0..2 and t=6..8)
  const movingTaxis = [
    { x0: -11.5, z: -20.2, speed: 3.4, dir: 1 },
    { x0: 8.5, z: -20.2, speed: 3.4, dir: 1 },
    { x0: 11.5, z: -23.3, speed: -3.8, dir: -1 },
    { x0: -9.5, z: -23.3, speed: -3.8, dir: -1 },
  ].map((cfg) => {
    const m = buildCar(taxiYellowMat, true);
    m.position.set(cfg.x0, -0.14, cfg.z);
    m.rotation.y = cfg.dir > 0 ? 0 : Math.PI;
    group.add(m);
    return { m, ...cfg };
  });
  updaters.push((t) => {
    movingTaxis.forEach((tc) => {
      const span = 64;
      const x = (((tc.x0 + t * tc.speed + span * 0.5) % span) + span) % span - span * 0.5;
      tc.m.position.x = x;
    });
  });

  // Subway entrance at [8.4, 0, -13.0]
  const subway = new THREE.Group();
  subway.position.set(8.4, 0, -13.0);
  group.add(subway);
  addSolid(subway, new THREE.Mesh(T(new THREE.BoxGeometry(2.6, 0.18, 3.6)), darkMetalMat), false, true).position.y = 0.02;
  for (const sx of [-1.2, 1.2]) {
    put(subway, new THREE.Mesh(T(new THREE.BoxGeometry(0.1, 0.95, 3.4)), subwayGreenMat)).position.set(sx, 0.48, 0);
  }
  put(subway, new THREE.Mesh(T(new THREE.BoxGeometry(2.5, 0.95, 0.1)), subwayGreenMat)).position.set(0, 0.48, 1.65);
  for (const sx of [-1.2, 1.2]) {
    put(subway, new THREE.Mesh(T(new THREE.CylinderGeometry(0.08, 0.1, 2.7, 8)), subwayGreenMat)).position.set(sx, 1.35, -1.65);
    const globe = new THREE.Mesh(
      T(new THREE.SphereGeometry(0.24, 12, 10)),
      T(new THREE.MeshBasicMaterial({ color: 0x52eb88, toneMapped: false }))
    );
    globe.position.set(sx, 2.78, -1.65);
    subway.add(globe);
  }
  put(subway, new THREE.Mesh(T(new THREE.BoxGeometry(2.5, 0.42, 0.14)), subwayGreenMat)).position.set(0, 2.55, -1.65);
  put(subway, new THREE.Mesh(T(new THREE.BoxGeometry(2.2, 0.08, 0.16)), whiteMat)).position.set(0, 2.55, -1.65);
  if (isNight) {
    const subPt = new THREE.PointLight(0x52eb88, 6.5, 10, 1.4);
    subPt.position.set(0, 2.4, -1.8);
    subway.add(subPt);
  }

  // Newsstand booth at [-8.6, 0, -12.8]
  const newsstand = new THREE.Group();
  newsstand.position.set(-8.6, 0, -12.8);
  group.add(newsstand);
  addSolid(newsstand, new THREE.Mesh(T(new THREE.BoxGeometry(2.6, 2.25, 1.8)), subwayGreenMat)).position.y = 1.125;
  addSolid(newsstand, new THREE.Mesh(T(new THREE.BoxGeometry(2.8, 0.24, 2.0)), darkMetalMat)).position.y = 2.35;
  const awningTex = canvasTex(128, 32, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#d42e28' : '#f5be18';
      g.fillRect(i * 16, 0, 16, 32);
    }
  }, T);
  const nsAwning = new THREE.Mesh(T(new THREE.BoxGeometry(2.7, 0.12, 0.9)), T(new THREE.MeshPhysicalMaterial({ map: awningTex, roughness: 0.4 })));
  nsAwning.position.set(0, 2.05, -1.25);
  nsAwning.rotation.x = 0.35;
  newsstand.add(nsAwning);
  const magColors = [redMat, blueMat, taxiYellowMat, whiteMat];
  for (let i = 0; i < 6; i++) {
    const mag = new THREE.Mesh(T(new THREE.BoxGeometry(0.32, 0.42, 0.05)), magColors[i % magColors.length]);
    mag.position.set(-0.95 + i * 0.38, 1.25, -0.94);
    mag.rotation.x = -0.25;
    newsstand.add(mag);
  }
  addSolid(newsstand, new THREE.Mesh(T(new THREE.BoxGeometry(2.4, 0.12, 0.55)), gloss({ base: '#7d4a26' }))).position.set(0, 0.85, -1.05);

  // Fire hydrants
  for (const [hx, hz] of [[-3.4, -17.6], [6.2, -17.6], [-12.0, -25.8]]) {
    const hy = new THREE.Group();
    hy.position.set(hx, 0, hz);
    addSolid(hy, new THREE.Mesh(T(new THREE.CylinderGeometry(0.14, 0.18, 0.58, 10)), redMat)).position.y = 0.29;
    addSolid(hy, new THREE.Mesh(T(new THREE.SphereGeometry(0.15, 10, 8)), alumMat)).position.y = 0.6;
    put(hy, new THREE.Mesh(T(new THREE.BoxGeometry(0.38, 0.1, 0.1)), alumMat)).position.y = 0.42;
    group.add(hy);
  }

  // Hot dog cart & USPS mailbox & trash baskets
  const cart = new THREE.Group();
  cart.position.set(6.8, 0, -11.2);
  group.add(cart);
  addSolid(cart, new THREE.Mesh(T(new THREE.BoxGeometry(1.5, 0.85, 0.85)), alumMat)).position.y = 0.52;
  for (const wx of [-0.45, 0.45]) {
    const wh = new THREE.Mesh(T(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10)), darkMetalMat);
    wh.rotation.x = Math.PI / 2;
    wh.position.set(wx, 0.22, -0.46);
    cart.add(wh);
  }
  put(cart, new THREE.Mesh(T(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 6)), alumMat)).position.y = 1.45;
  addSolid(cart, new THREE.Mesh(T(new THREE.ConeGeometry(1.0, 0.38, 8)), redMat)).position.y = 2.35;

  const mailbox = new THREE.Group();
  mailbox.position.set(3.4, 0, -12.2);
  group.add(mailbox);
  addSolid(mailbox, new THREE.Mesh(T(new THREE.BoxGeometry(0.55, 0.72, 0.55)), blueMat)).position.y = 0.42;
  const mbTop = addSolid(mailbox, new THREE.Mesh(T(new THREE.CylinderGeometry(0.275, 0.275, 0.55, 10, 1, false, 0, Math.PI)), blueMat));
  mbTop.position.y = 0.78;
  mbTop.rotation.z = Math.PI / 2;

  for (const [bx, bz] of [[-5.0, -16.8], [4.8, -16.8]]) {
    const bin = addSolid(group, new THREE.Mesh(T(new THREE.CylinderGeometry(0.25, 0.21, 0.72, 10)), subwayGreenMat));
    bin.position.set(bx, 0.36, bz);
  }

  // NYC Street lamps & Traffic lights
  const lampBulbMat = T(new THREE.MeshBasicMaterial({ color: isNight ? 0xffe08a : 0xf4f0dc, toneMapped: false }));
  for (const [lx, lz, armDir] of [
    [-18, -17.7, -1], [-9, -17.7, -1], [-4.5, -17.7, -1], [4.5, -17.7, -1], [11, -17.7, -1], [19, -17.7, -1],
    [-16, -25.6, 1], [-4.5, -25.6, 1], [6, -25.6, 1], [17, -25.6, 1],
  ]) {
    const lpGroup = new THREE.Group();
    lpGroup.position.set(lx, 0, lz);
    addSolid(lpGroup, new THREE.Mesh(T(new THREE.CylinderGeometry(0.08, 0.14, 4.4, 8)), darkMetalMat)).position.y = 2.2;
    const arm = new THREE.Mesh(T(new THREE.BoxGeometry(0.1, 0.1, 1.3)), darkMetalMat);
    arm.position.set(0, 4.35, armDir * 0.6);
    lpGroup.add(arm);
    const bulb = new THREE.Mesh(T(new THREE.SphereGeometry(0.19, 10, 8)), lampBulbMat);
    bulb.position.set(0, 4.22, armDir * 1.15);
    lpGroup.add(bulb);
    group.add(lpGroup);
  }
  if (isNight) {
    for (const [px, pz] of [[-12, -18.5], [0, -18.5], [12, -18.5], [-10, -24.5], [10, -24.5]]) {
      const pt = new THREE.PointLight(0xffb454, 14, 18, 1.4);
      pt.position.set(px, 4.2, pz);
      group.add(pt);
    }
    for (const [px, pz] of [[-3, -3], [3, -3]]) {
      const pt = new THREE.PointLight(0xffcf88, 11, 14, 1.4);
      pt.position.set(px, 5.2, pz);
      group.add(pt);
    }
  }

  for (const [tx, tz, dir] of [[-13.8, -17.5, 1], [13.8, -25.8, -1]]) {
    const tl = new THREE.Group();
    tl.position.set(tx, 0, tz);
    addSolid(tl, new THREE.Mesh(T(new THREE.CylinderGeometry(0.09, 0.12, 3.8, 8)), darkMetalMat)).position.y = 1.9;
    put(tl, new THREE.Mesh(T(new THREE.BoxGeometry(0.32, 0.85, 0.32)), taxiYellowMat)).position.set(0, 3.4, dir * 0.25);
    const sigCols = [0xff3322, 0xffb822, 0x28e066];
    sigCols.forEach((sc, si) => {
      const lens = new THREE.Mesh(T(new THREE.SphereGeometry(0.09, 8, 6)), T(new THREE.MeshBasicMaterial({ color: sc, toneMapped: false })));
      lens.position.set(0, 3.65 - si * 0.24, dir * 0.42);
      tl.add(lens);
    });
    group.add(tl);
  }

  // Sidewalk & plaza trees (wind-bent in storm!)
  const animatedTrees = [];
  const treeSpots = [
    [-11.5, -16.2], [-6.8, -11.4], [5.8, -11.4], [11.8, -16.2],
    [-11.5, -4.5], [-11.5, 4.5], [12.8, 3.5],
    [-10.5, -26.8], [0.5, -26.8], [11.5, -26.8],
  ];
  treeSpots.forEach(([x, z], idx) => {
    const tr = rng(`manhattan:tree:${idx}`);
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    tg.scale.setScalar(0.88 + tr() * 0.22);
    put(tg, new THREE.Mesh(T(new THREE.BoxGeometry(1.1, 0.14, 1.1)), darkMetalMat)).position.y = 0.07;
    const pivot = new THREE.Group();
    tg.add(pivot);
    addSolid(pivot, new THREE.Mesh(T(new THREE.CylinderGeometry(0.12, 0.18, 1.75, 8)), trunkMat)).position.y = 0.9;
    for (let i = 0; i < 3; i++) {
      const puff = addSolid(pivot, new THREE.Mesh(T(new THREE.SphereGeometry(0.85 - i * 0.14, 10, 8)), leafMats[i % leafMats.length]));
      puff.position.set((tr() - 0.5) * 0.45, 2.0 + i * 0.45, (tr() - 0.5) * 0.45);
      puff.scale.y = 0.85;
    }
    group.add(tg);
    animatedTrees.push({ pivot, phase: idx * 0.9 });
  });
  updaters.push((t) => {
    animatedTrees.forEach((tr) => {
      const baseLean = isStorm ? -0.28 : 0.0;
      const amp = isStorm ? 0.08 : 0.015;
      tr.pivot.rotation.z = baseLean + amp * Math.sin(t * (isStorm ? 4.8 : 1.6) + tr.phase);
    });
  });

  // ---------------- Midtown Ring (r >= 35) & Chrysler Building ----------------
  const bldgTexPalette = [
    { base: '#8c4b37', win: '#2a3848', lit: '#ffd67a' }, // brownstone
    { base: '#6e4a38', win: '#24303c', lit: '#ffe08a' }, // dark brownstone
    { base: '#b59f84', win: '#2d3f54', lit: '#ffd87e' }, // limestone
    { base: '#546070', win: '#1f3246', lit: '#9ed8ff' }, // grey Midtown tower
    { base: '#9e6b4f', win: '#283645', lit: '#ffd070' }, // Art Deco brick
  ];
  const bldgMats = bldgTexPalette.map((pal, idx) => {
    const tex = canvasTex(256, 256, (g) => {
      g.fillStyle = pal.base;
      g.fillRect(0, 0, 256, 256);
      const rr = rng(`manhattan:bldg:${idx}`);
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 6; c++) {
          const lit = isNight && rr() > 0.35;
          g.fillStyle = lit ? pal.lit : pal.win;
          g.fillRect(10 + c * 40, 8 + r * 30, 22, 18);
        }
      }
    }, T, [1, 2]);
    return T(new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.46,
      clearcoat: 0.35,
      ...(isNight ? { emissive: new THREE.Color('#3a2c18'), emissiveIntensity: 0.35 } : {}),
    }));
  });

  const waterTowerMat = gloss({ base: '#784e2c', roughness: 0.55 });
  for (let ring = 0; ring < 2; ring++) {
    const count = ring === 0 ? 24 : 30;
    const baseR = ring === 0 ? 37 : 54;
    for (let i = 0; i < count; i++) {
      const a = ((i + ring * 0.5) / count) * Math.PI * 2;
      const r = baseR + (i % 3) * 2.5;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      // Keep Lexington Ave open along x at z in [-26.5, -17.5]
      if (bz > -26.8 && bz < -17.2) continue;
      // Leave sight corridor for Chrysler Building at [17, 0, 56]
      if (ring === 1 && Math.hypot(bx - 17, bz - 56) < 12) continue;
      const bw = 9.0 + (i % 3) * 2.2;
      const isSwBack = ring === 0 && bx > 6 && bz > 6;
      const bh = isSwBack ? (9.5 + (i % 3) * 1.8) : ((ring === 0 ? 12.0 : 20.0) + (i % 5) * 3.4);
      const bd = 8.5 + (i % 2) * 1.8;
      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);
      bg.rotation.y = Math.atan2(-bx, -bz);
      const body = new THREE.Mesh(T(new THREE.BoxGeometry(bw, bh, bd)), bldgMats[(i + ring) % bldgMats.length]);
      body.position.y = bh * 0.5;
      body.receiveShadow = true;
      bg.add(body);
      const roofCap = new THREE.Mesh(T(new THREE.BoxGeometry(bw * 0.65, 2.2, bd * 0.65)), darkMetalMat);
      roofCap.position.y = bh + 1.1;
      bg.add(roofCap);
      if (i % 3 === 0) {
        const wt = new THREE.Mesh(T(new THREE.CylinderGeometry(0.75, 0.75, 1.8, 10)), waterTowerMat);
        wt.position.set(bw * 0.25, bh + 2.4, 0);
        bg.add(wt);
      }
      group.add(bg);
    }
  }

  // Far horizon city ring (fog: false so no empty void in any direction)
  const farCityMat = T(new THREE.MeshPhysicalMaterial({
    color: isNight ? 0x182542 : isStorm ? 0x4e5c68 : 0x7f93a8,
    roughness: 0.6,
    fog: false,
  }));
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = 88 + (i % 3) * 7;
    const w = 16 + (i % 4) * 3;
    const h = 24 + (i % 5) * 5;
    const m = new THREE.Mesh(T(new THREE.BoxGeometry(w, h, 14)), farCityMat);
    m.position.set(Math.cos(a) * r, h * 0.5 - 1, Math.sin(a) * r);
    m.rotation.y = -a;
    group.add(m);
  }

  // Chrysler Building visible in the distance at [17, 0, 56]
  const chrysler = new THREE.Group();
  chrysler.position.set(17, 0, 56);
  group.add(chrysler);
  const chryslerShaftMat = T(new THREE.MeshPhysicalMaterial({
    color: isNight ? 0x3b4860 : 0xcbd0d6, roughness: 0.35, clearcoat: 0.6, fog: false,
  }));
  const chryslerCrownMat = T(new THREE.MeshPhysicalMaterial({
    color: 0xe6edf5, metalness: 0.75, roughness: 0.2, fog: false,
    ...(isNight ? { emissive: new THREE.Color('#ffd37a'), emissiveIntensity: 0.45 } : {}),
  }));
  put(chrysler, new THREE.Mesh(T(new THREE.BoxGeometry(8.2, 24, 8.2)), chryslerShaftMat)).position.y = 12;
  put(chrysler, new THREE.Mesh(T(new THREE.BoxGeometry(6.0, 8, 6.0)), chryslerShaftMat)).position.y = 28;
  for (let tier = 0; tier < 6; tier++) {
    const w = 5.4 - tier * 0.75;
    const dome = new THREE.Mesh(T(new THREE.CylinderGeometry(w * 0.44, w * 0.56, 1.9, 8)), chryslerCrownMat);
    dome.position.y = 32.8 + tier * 1.65;
    chrysler.add(dome);
  }
  put(chrysler, new THREE.Mesh(T(new THREE.ConeGeometry(0.32, 6.4, 8)), chryslerCrownMat)).position.y = 44.8;

  // ---------------- Storm Rain Streaks (plain Meshes, no InstancedMesh) ----------------
  const rainGroup = new THREE.Group();
  rainGroup.visible = isStorm;
  group.add(rainGroup);
  if (isStorm) {
    const rGeo = T(new THREE.PlaneGeometry(0.032, 1.15));
    const rMat = T(new THREE.MeshBasicMaterial({
      color: 0xd4ecfa, transparent: true, opacity: 0.46, side: THREE.DoubleSide, depthWrite: false, toneMapped: false,
    }));
    const rr = rng('manhattan:rain');
    const drops = [];
    for (let i = 0; i < 140; i++) {
      const m = new THREE.Mesh(rGeo, rMat);
      m.rotation.z = -0.22;
      rainGroup.add(m);
      drops.push({
        m,
        x: (rr() - 0.5) * 48,
        z: -28 + rr() * 44,
        y0: rr() * 24,
        sp: 15 + rr() * 6,
      });
    }
    updaters.push((t) => {
      drops.forEach((d) => {
        const y = 24 - ((d.y0 + t * d.sp) % 24);
        d.m.position.set(d.x + (24 - y) * 0.14, y, d.z);
      });
    });
  }

  // ---------------- Interior Zone 1: Office [200, 0, 0] ----------------
  const officeGroup = new THREE.Group();
  officeGroup.position.set(...OFFICE_POS);
  group.add(officeGroup);

  const woodFloorMat = gloss({ base: '#7d4e2a', roughness: 0.4 });
  const offWallMat = gloss({ base: '#dfd6c2', roughness: 0.55 });
  const mahogMat = gloss({ base: '#5c2c18', roughness: 0.34, clearcoat: 0.75 });
  const rugMat = gloss({ base: '#8c2c28', roughness: 0.7, clearcoat: 0.1 });

  addSolid(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(8.6, 0.2, 8.2)), woodFloorMat), false, true).position.set(0, -0.1, 0.4);
  put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(8.6, 0.2, 8.2)), offWallMat)).position.set(0, 4.3, 0.4);
  put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(4.4, 0.02, 3.2)), rugMat)).position.set(0, 0.01, -0.8);
  // Left, right, front (+z behind camera), and back (-z with window cutout) walls
  put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.24, 4.3, 8.2)), offWallMat)).position.set(-4.2, 2.15, 0.4);
  put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.24, 4.3, 8.2)), offWallMat)).position.set(4.2, 2.15, 0.4);
  put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(8.6, 4.3, 0.24)), offWallMat)).position.set(0, 2.15, 4.5);
  put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(1.9, 4.3, 0.24)), offWallMat)).position.set(-3.25, 2.15, -3.6);
  put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(1.9, 4.3, 0.24)), offWallMat)).position.set(3.25, 2.15, -3.6);
  put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(4.8, 1.1, 0.24)), offWallMat)).position.set(0, 0.55, -3.6);
  put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(4.8, 0.95, 0.24)), offWallMat)).position.set(0, 3.75, -3.6);
  // Window mullions & curtains
  put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(4.7, 0.08, 0.14)), mahogMat)).position.set(0, 2.2, -3.55);
  put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.08, 2.2, 0.14)), mahogMat)).position.set(0, 2.2, -3.55);
  for (const cx of [-2.15, 2.15]) {
    put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.55, 2.45, 0.18)), gloss({ base: '#3d5870' }))).position.set(cx, 2.2, -3.38);
  }

  // Night city skyline outside office window (fog: false)
  const nightWinSky = new THREE.Mesh(
    T(new THREE.PlaneGeometry(34, 20)),
    T(new THREE.MeshBasicMaterial({ color: 0x09132c, fog: false }))
  );
  nightWinSky.position.set(0, 4.0, -20.0);
  officeGroup.add(nightWinSky);
  const miniCityMat = T(new THREE.MeshBasicMaterial({ color: 0x1c2b48, fog: false }));
  const miniGlowMat = T(new THREE.MeshBasicMaterial({ color: 0xffd878, toneMapped: false, fog: false }));
  for (let i = -3; i <= 3; i++) {
    const bh = 3.5 + (Math.abs(i) % 3) * 1.4;
    const mb = new THREE.Mesh(T(new THREE.BoxGeometry(1.8, bh, 1.4)), miniCityMat);
    mb.position.set(i * 2.2, bh * 0.5 - 0.5, -14.0 - (Math.abs(i) % 2) * 1.6);
    officeGroup.add(mb);
    for (let wy = 0.6; wy < bh - 0.5; wy += 0.65) {
      const strip = new THREE.Mesh(T(new THREE.BoxGeometry(1.2, 0.22, 0.1)), miniGlowMat);
      strip.position.set(mb.position.x, wy - 0.3, mb.position.z + 0.72);
      officeGroup.add(strip);
    }
  }
  // Mini Citicorp silhouette outside window
  put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(1.3, 4.4, 1.3)), T(new THREE.MeshBasicMaterial({ color: 0x8ca2bd, fog: false })))).position.set(0.5, 2.6, -12.0);

  // Executive Desk & Swivel Chair (`office` anchor at [200, 0, -2.15])
  addSolid(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(2.2, 0.08, 1.05)), mahogMat)).position.set(0, 0.74, -1.2);
  for (const dx of [-0.82, 0.82]) {
    addSolid(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.46, 0.7, 0.94)), mahogMat)).position.set(dx, 0.35, -1.2);
    for (const hy of [0.22, 0.48]) {
      put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.18, 0.04, 0.05)), goldMat)).position.set(dx, hy, -0.72);
    }
  }
  const chairGroup = new THREE.Group();
  chairGroup.position.set(0, 0, -2.15);
  officeGroup.add(chairGroup);
  put(chairGroup, new THREE.Mesh(T(new THREE.CylinderGeometry(0.04, 0.22, 0.42, 8)), alumMat)).position.y = 0.21;
  addSolid(chairGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.54, 0.08, 0.52)), gloss({ base: '#38251a' }))).position.y = 0.44;
  addSolid(chairGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.52, 0.46, 0.08)), gloss({ base: '#38251a' }))).position.set(0, 0.68, -0.24);

  // Desk lamp, blueprints, pencil cup
  put(officeGroup, new THREE.Mesh(T(new THREE.CylinderGeometry(0.12, 0.16, 0.4, 10)), goldMat)).position.set(-0.78, 0.98, -1.45);
  const offLampShade = new THREE.Mesh(
    T(new THREE.CylinderGeometry(0.11, 0.17, 0.26, 12)),
    gloss({ base: '#287a42', emissive: '#6ce082', emissiveIntensity: 0.5 })
  );
  offLampShade.rotation.z = Math.PI / 2;
  offLampShade.position.set(-0.78, 1.22, -1.45);
  officeGroup.add(offLampShade);

  const bpTex = canvasTex(128, 96, (g) => {
    g.fillStyle = '#1b4f8c';
    g.fillRect(0, 0, 128, 96);
    g.strokeStyle = '#e6f4ff';
    g.lineWidth = 2;
    g.strokeRect(8, 8, 112, 80);
    g.beginPath();
    g.moveTo(42, 82); g.lineTo(42, 16); g.lineTo(86, 16); g.lineTo(86, 82);
    g.moveTo(42, 62); g.lineTo(64, 42); g.lineTo(86, 62);
    g.moveTo(42, 42); g.lineTo(64, 22); g.lineTo(86, 42);
    g.stroke();
  }, T);
  const bpMat = T(new THREE.MeshPhysicalMaterial({ map: bpTex, roughness: 0.45 }));
  put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.75, 0.015, 0.54)), bpMat)).position.set(-0.08, 0.79, -1.12);
  put(officeGroup, new THREE.Mesh(T(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 8)), redMat)).position.set(-0.52, 0.9, -0.95);
  const bpScroll = new THREE.Mesh(T(new THREE.CylinderGeometry(0.04, 0.04, 0.58, 8)), whiteMat);
  bpScroll.position.set(0.32, 0.82, -1.52);
  bpScroll.rotation.z = Math.PI / 2;
  officeGroup.add(bpScroll);

  // Drafting table, stool, bookcase, filing cabinet, plant, corkboard
  const draftGroup = new THREE.Group();
  draftGroup.position.set(-2.65, 0, -0.6);
  draftGroup.rotation.y = 0.35;
  officeGroup.add(draftGroup);
  for (const [lx, lz] of [[-0.55, -0.32], [0.55, -0.32], [-0.55, 0.32], [0.55, 0.32]]) {
    put(draftGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.08, 0.85, 0.08)), mahogMat)).position.set(lx, 0.425, lz);
  }
  const draftBoard = addSolid(draftGroup, new THREE.Mesh(T(new THREE.BoxGeometry(1.4, 0.06, 0.92)), creamMat));
  draftBoard.position.y = 0.92;
  draftBoard.rotation.x = 0.28;
  const draftBp = new THREE.Mesh(T(new THREE.BoxGeometry(0.95, 0.02, 0.65)), bpMat);
  draftBp.position.set(0, 0.95, 0);
  draftBp.rotation.x = 0.28;
  draftGroup.add(draftBp);

  const stool = new THREE.Group();
  stool.position.set(-2.35, 0, 0.4);
  officeGroup.add(stool);
  put(stool, new THREE.Mesh(T(new THREE.CylinderGeometry(0.04, 0.18, 0.56, 8)), darkMetalMat)).position.y = 0.28;
  put(stool, new THREE.Mesh(T(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12)), redMat)).position.y = 0.58;

  const bookcase = new THREE.Group();
  bookcase.position.set(-3.55, 0, -2.55);
  officeGroup.add(bookcase);
  addSolid(bookcase, new THREE.Mesh(T(new THREE.BoxGeometry(0.55, 2.3, 1.6)), mahogMat)).position.y = 1.15;
  const bookCols = [redMat, blueMat, taxiYellowMat, subwayGreenMat];
  for (let sh = 0; sh < 3; sh++) {
    for (let b = 0; b < 6; b++) {
      put(bookcase, new THREE.Mesh(T(new THREE.BoxGeometry(0.32, 0.34, 0.14)), bookCols[(sh + b) % bookCols.length])).position.set(0.14, 0.45 + sh * 0.65, -0.5 + b * 0.2);
    }
  }

  const fileCab = new THREE.Group();
  fileCab.position.set(3.2, 0, -2.5);
  officeGroup.add(fileCab);
  addSolid(fileCab, new THREE.Mesh(T(new THREE.BoxGeometry(0.75, 1.45, 0.72)), gloss({ base: '#485947' }))).position.y = 0.725;
  put(fileCab, new THREE.Mesh(T(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 10)), redMat)).position.set(-0.1, 1.51, 0.1);

  const offPlant = new THREE.Group();
  offPlant.position.set(3.3, 0, -0.2);
  officeGroup.add(offPlant);
  addSolid(offPlant, new THREE.Mesh(T(new THREE.CylinderGeometry(0.26, 0.18, 0.42, 10)), gloss({ base: '#b55635' }))).position.y = 0.21;
  for (let k = 0; k < 5; k++) {
    const lf = addSolid(offPlant, new THREE.Mesh(T(new THREE.SphereGeometry(0.24, 8, 6)), leafMats[k % leafMats.length]));
    const a = (k / 5) * Math.PI * 2;
    lf.position.set(Math.cos(a) * 0.2, 0.56 + (k % 2) * 0.18, Math.sin(a) * 0.2);
    lf.scale.set(1.2, 0.6, 0.8);
  }

  put(officeGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.06, 1.1, 1.6)), gloss({ base: '#b8844c' }))).position.set(4.05, 2.0, -1.0);
  put(officeGroup, new THREE.Mesh(T(new THREE.CylinderGeometry(0.24, 0.32, 0.22, 12)), goldMat)).position.set(0, 3.7, -0.5);

  const officeDeskLight = new THREE.PointLight(0xffcb78, 6.5, 14, 1.3);
  officeDeskLight.position.set(-0.6, 2.2, -0.4);
  officeGroup.add(officeDeskLight);
  const officeWinLight = new THREE.PointLight(0x7ca6e8, 3.2, 12, 1.3);
  officeWinLight.position.set(0.4, 2.5, -2.5);
  officeGroup.add(officeWinLight);

  // ---------------- Interior Zone 2: Joint [-200, 0, 0] ----------------
  const jointGroup = new THREE.Group();
  jointGroup.position.set(...JOINT_POS);
  group.add(jointGroup);

  const bayWallMat = gloss({ base: '#252c36', roughness: 0.48, clearcoat: 0.3 });
  const bayFloorMat = gloss({ base: '#343b45', roughness: 0.36, clearcoat: 0.55 });
  const iBeamMat = gloss({ base: '#a63b24', roughness: 0.3, clearcoat: 0.85 });

  addSolid(jointGroup, new THREE.Mesh(T(new THREE.BoxGeometry(9.4, 0.2, 8.8)), bayFloorMat), false, true).position.set(0, -0.1, 0.4);
  put(jointGroup, new THREE.Mesh(T(new THREE.BoxGeometry(9.4, 0.2, 8.8)), bayWallMat)).position.set(0, 5.1, 0.4);
  put(jointGroup, new THREE.Mesh(T(new THREE.BoxGeometry(9.4, 5.2, 0.24)), bayWallMat)).position.set(0, 2.6, -3.8);
  put(jointGroup, new THREE.Mesh(T(new THREE.BoxGeometry(9.4, 5.2, 0.24)), bayWallMat)).position.set(0, 2.6, 4.6);
  put(jointGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.24, 5.2, 8.8)), bayWallMat)).position.set(-4.6, 2.6, 0.4);
  put(jointGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.24, 5.2, 8.8)), bayWallMat)).position.set(4.6, 2.6, 0.4);
  // Structural backdrop ribs & yellow safety floor stripe
  for (const gx of [-3.2, 0, 3.2]) {
    put(jointGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.28, 5.0, 0.28)), steelMat)).position.set(gx, 2.5, -3.55);
  }
  put(jointGroup, new THREE.Mesh(T(new THREE.BoxGeometry(9.0, 0.04, 0.22)), taxiYellowMat)).position.set(0, 0.02, -0.8);

  // Two diagonal steel I-beams + horizontal chord meeting at joint center [0.4, 1.85, -1.2] (world [-199.6, 1.85, -1.2])
  const JC = [0.4, 1.85, -1.2];
  makeIBeam(jointGroup, [-2.3, -0.05, -1.2], JC, 0.46, 0.56, 0.08, iBeamMat, T);
  makeIBeam(jointGroup, [3.1, -0.05, -1.2], JC, 0.46, 0.56, 0.08, iBeamMat, T);
  makeIBeam(jointGroup, [-3.6, 1.85, -1.2], [4.2, 1.85, -1.2], 0.44, 0.50, 0.07, steelMat, T);
  // Fixed back flange plate behind the joint
  put(jointGroup, new THREE.Mesh(T(new THREE.BoxGeometry(1.3, 0.9, 0.08)), darkMetalMat)).position.set(JC[0], JC[1], JC[2] - 0.22);

  // Tripod work lights in joint bay
  for (const [wx, wz, rot] of [[-2.2, 0.8, 0.55], [2.8, 0.6, -0.65]]) {
    const wl = new THREE.Group();
    wl.position.set(wx, 0, wz);
    wl.rotation.y = rot;
    put(wl, new THREE.Mesh(T(new THREE.CylinderGeometry(0.04, 0.28, 1.35, 6)), taxiYellowMat)).position.y = 0.675;
    put(wl, new THREE.Mesh(T(new THREE.BoxGeometry(0.36, 0.26, 0.18)), taxiYellowMat)).position.y = 1.48;
    const face = new THREE.Mesh(T(new THREE.BoxGeometry(0.28, 0.18, 0.04)), T(new THREE.MeshBasicMaterial({ color: 0xfff4c8, toneMapped: false })));
    face.position.set(0, 1.48, -0.09);
    wl.add(face);
    jointGroup.add(wl);
  }
  const jLight1 = new THREE.PointLight(0xffe2a8, 9.5, 14, 1.3);
  jLight1.position.set(-2.0, 2.2, 1.0);
  jointGroup.add(jLight1);
  const jLight2 = new THREE.PointLight(0x9ac2ff, 5.5, 14, 1.2);
  jLight2.position.set(2.2, 2.4, 1.2);
  jointGroup.add(jLight2);

  // ---------------- Zone 3: Sea [0, 0, 400] (Toy US East Coast Map) ----------------
  const seaGroup = new THREE.Group();
  seaGroup.position.set(...SEA_POS);
  group.add(seaGroup);

  const seaSkyDome = new THREE.Mesh(
    T(new THREE.SphereGeometry(110, 24, 14)),
    T(new THREE.MeshBasicMaterial({ color: isStorm ? 0x1e2e3d : 0x5c96c8, side: THREE.BackSide, fog: false, depthWrite: false }))
  );
  seaGroup.add(seaSkyDome);

  const oceanTex = canvasTex(512, 512, (g) => {
    g.fillStyle = isStorm ? '#0c2b47' : '#124a78';
    g.fillRect(0, 0, 512, 512);
    const rr = rng('manhattan:ocean');
    for (let i = 0; i < 160; i++) {
      const wx = rr() * 512;
      const wy = rr() * 512;
      const len = 26 + rr() * 44;
      g.strokeStyle = rr() > 0.3 ? 'rgba(95, 168, 214, 0.22)' : 'rgba(6, 20, 36, 0.32)';
      g.lineWidth = 3 + rr() * 3;
      g.beginPath();
      g.moveTo(wx, wy);
      g.quadraticCurveTo(wx + len * 0.5, wy - 7, wx + len, wy);
      g.stroke();
    }
  }, T, [5, 5]);
  const oceanMat = T(new THREE.MeshPhysicalMaterial({
    map: oceanTex, color: isStorm ? 0xb8d8f0 : 0xffffff, roughness: 0.22, clearcoat: 0.9, fog: false,
  }));
  const ocean = new THREE.Mesh(T(new THREE.PlaneGeometry(210, 210)), oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = 0;
  ocean.receiveShadow = true;
  seaGroup.add(ocean);

  // 3D glossy wave-ripple crests scattered across the stormy sea
  const waveMat = T(new THREE.MeshPhysicalMaterial({
    color: 0x3b7ea8, roughness: 0.18, clearcoat: 0.95, transparent: true, opacity: 0.8, fog: false,
  }));
  const seaWaves = [];
  const wvRng = rng('manhattan:seawaves');
  for (let i = 0; i < 24; i++) {
    const wx = -2 + wvRng() * 34;
    const wz = -22 + wvRng() * 42;
    const wg = new THREE.Mesh(T(new THREE.BoxGeometry(1.8 + wvRng() * 1.6, 0.16, 0.36)), waveMat);
    wg.position.set(wx, 0.08, wz);
    wg.rotation.y = (wvRng() - 0.5) * 0.45;
    seaGroup.add(wg);
    seaWaves.push({ m: wg, x0: wx, z0: wz, ph: wvRng() * Math.PI * 2 });
  }
  updaters.push((t) => {
    seaWaves.forEach((w) => {
      w.m.position.y = 0.07 + 0.06 * Math.sin(t * 3.0 + w.ph);
      w.m.position.x = w.x0 - Math.sin(t * 1.8 + w.ph) * 0.35;
    });
  });

  // US East Coast landmass + sandy beaches (2D coords: +x=East, +y=North -> world -z after rotateX(-PI/2))
  const landMat = T(new THREE.MeshPhysicalMaterial({ color: 0x458b3c, roughness: 0.48, clearcoat: 0.3, fog: false }));
  const hillMat = T(new THREE.MeshPhysicalMaterial({ color: 0x387832, roughness: 0.52, clearcoat: 0.25, fog: false }));
  const sandMat = T(new THREE.MeshPhysicalMaterial({ color: 0xe6cf92, roughness: 0.5, clearcoat: 0.2, fog: false }));

  const coastPts = [
    [-58, -32], [-58, 32], [1.0, 32], [0.5, 24], [-1.5, 18], [-3.0, 14],
    [-1.2, 11.5], [1.6, 11.2], [2.2, 12.5], [1.1, 12.8], [0.6, 10.2],
    [-2.5, 8.5], [-6.0, 5.2], [-7.8, 4.2], [-8.5, 2.0], [-6.8, 1.0],
    [-6.4, -3.5], [-7.6, -6.5], [-9.5, -5.0], [-9.2, -7.8], [-7.5, -8.5],
    [-7.2, -13.0], [-10.5, -10.5], [-11.2, -14.5], [-8.6, -15.5],
    [-6.5, -19.5], [-6.2, -24.5], [-9.5, -32.0],
  ];
  function makeExtrudedMapPoly(pts, depth, mat, expandX = 0) {
    const sh = new THREE.Shape();
    pts.forEach(([px, py], i) => {
      const ex = i >= 2 ? px + expandX : px;
      if (i === 0) sh.moveTo(ex, py);
      else sh.lineTo(ex, py);
    });
    sh.closePath();
    const geo = T(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }));
    geo.rotateX(-Math.PI / 2);
    return new THREE.Mesh(geo, mat);
  }
  seaGroup.add(makeExtrudedMapPoly(coastPts, 0.28, sandMat, 0.85));
  seaGroup.add(makeExtrudedMapPoly(coastPts, 0.62, landMat, 0.0));

  // Inland rolling toy relief hills on the western side
  for (const [hx, hz, rx, ry, rz] of [
    [-19, 8, 5.5, 1.3, 8.5], [-21, -8, 6.0, 1.5, 9.0], [-16, -18, 4.8, 1.1, 6.5], [-14, 18, 5.0, 1.2, 7.0],
  ]) {
    const hill = new THREE.Mesh(T(new THREE.SphereGeometry(1, 12, 8)), hillMat);
    hill.position.set(hx, 0.5, hz);
    hill.scale.set(rx, ry, rz);
    seaGroup.add(hill);
  }

  // Islands (each with beach base + green top): Manhattan, Long Island, Staten Island, Vineyard, Nantucket, Outer Banks
  function addMapIsland(pts, xOff = 0, zOff = 0, h = 0.56) {
    const shSand = new THREE.Shape();
    const shLand = new THREE.Shape();
    pts.forEach(([px, py], i) => {
      const sx = px * 1.12;
      const sy = py * 1.12;
      if (i === 0) { shSand.moveTo(sx, sy); shLand.moveTo(px, py); }
      else { shSand.lineTo(sx, sy); shLand.lineTo(px, py); }
    });
    shSand.closePath();
    shLand.closePath();
    const gSand = T(new THREE.ExtrudeGeometry(shSand, { depth: 0.24, bevelEnabled: false }));
    gSand.rotateX(-Math.PI / 2);
    const mSand = new THREE.Mesh(gSand, sandMat);
    mSand.position.set(xOff, 0, zOff);
    const gLand = T(new THREE.ExtrudeGeometry(shLand, { depth: h, bevelEnabled: false }));
    gLand.rotateX(-Math.PI / 2);
    const mLand = new THREE.Mesh(gLand, landMat);
    mLand.position.set(xOff, 0, zOff);
    seaGroup.add(mSand, mLand);
  }
  // Manhattan Island (centered around [-7.3, 0, -3.6])
  addMapIsland([[-0.85, -1.6], [0.85, -1.4], [0.95, 1.5], [-0.75, 1.7]], -7.3, -3.6, 0.68);
  // Long Island (stretching ENE from NY Harbor)
  addMapIsland([[-3.8, -0.8], [3.8, 0.4], [4.2, 1.4], [-3.2, 1.2]], -1.8, -4.4, 0.54);
  // Staten Island
  addMapIsland([[-0.9, -0.7], [0.8, -0.6], [0.7, 0.7], [-0.8, 0.6]], -8.6, -1.2, 0.52);
  // Martha's Vineyard & Nantucket south of Cape Cod
  addMapIsland([[-0.8, -0.4], [0.8, -0.3], [0.6, 0.4], [-0.7, 0.4]], 0.8, -8.8, 0.46);
  addMapIsland([[-0.6, -0.3], [0.7, -0.2], [0.5, 0.3], [-0.5, 0.3]], 2.6, -9.2, 0.44);
  // Outer Banks barrier islands
  addMapIsland([[-0.4, -2.2], [0.3, -2.0], [0.4, 2.2], [-0.3, 2.0]], -4.6, 13.5, 0.38);
  addMapIsland([[-0.35, -1.8], [0.3, -1.6], [0.35, 1.8], [-0.25, 1.6]], -5.0, 19.0, 0.36);

  // Small cluster of toy skyscrapers on Manhattan with Citicorp's silver slanted roof glinting
  const miniTowerMat = T(new THREE.MeshPhysicalMaterial({ color: 0x8694a4, roughness: 0.36, clearcoat: 0.5, fog: false }));
  const miniBrickMat = T(new THREE.MeshPhysicalMaterial({ color: 0xb39a82, roughness: 0.42, fog: false }));
  const miniCitiMat = T(new THREE.MeshPhysicalMaterial({ color: 0xf4f8fc, roughness: 0.22, clearcoat: 0.9, fog: false }));
  const miniGlintRoofMat = T(new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0.82, roughness: 0.12, clearcoat: 1.0,
    emissive: 0xcbe4fa, emissiveIntensity: 0.32, fog: false,
  }));

  for (const [mx, mz, mw, mh, useBrick] of [
    [-8.0, -4.4, 0.52, 1.75, false],
    [-6.6, -4.4, 0.48, 1.45, true],
    [-8.1, -2.7, 0.54, 1.95, true],
    [-6.5, -2.6, 0.46, 1.35, false],
    [-7.3, -2.2, 0.50, 1.55, false],
    [-7.9, -3.5, 0.46, 1.30, false],
    [-6.7, -3.8, 0.42, 2.10, false], // mini Chrysler-style spire base
  ]) {
    const mt = new THREE.Mesh(T(new THREE.BoxGeometry(mw, mh, mw)), useBrick ? miniBrickMat : miniTowerMat);
    mt.position.set(mx, 0.68 + mh * 0.5, mz);
    seaGroup.add(mt);
  }
  put(seaGroup, new THREE.Mesh(T(new THREE.ConeGeometry(0.18, 0.65, 6)), miniGlintRoofMat)).position.set(-6.7, 0.68 + 2.1 + 0.32, -3.8);

  // Mini Citicorp tower at [-7.3, 0.68, -3.5] with stilts + glinting 45-deg silver slanted wedge facing south (+z)
  const miniCiti = new THREE.Group();
  miniCiti.position.set(-7.3, 0.68, -3.5);
  seaGroup.add(miniCiti);
  for (const [sx, sz] of [[0, -0.24], [0, 0.24], [-0.24, 0], [0.24, 0]]) {
    put(miniCiti, new THREE.Mesh(T(new THREE.BoxGeometry(0.14, 0.42, 0.14)), miniCitiMat)).position.set(sx, 0.21, sz);
  }
  put(miniCiti, new THREE.Mesh(T(new THREE.BoxGeometry(0.68, 1.65, 0.68)), miniCitiMat)).position.set(0, 0.42 + 0.825, 0);
  const miniRoofShape = new THREE.Shape();
  miniRoofShape.moveTo(-0.34, 0);
  miniRoofShape.lineTo(0.34, 0.68);
  miniRoofShape.lineTo(0.34, 0);
  miniRoofShape.closePath();
  const miniRoofGeo = T(new THREE.ExtrudeGeometry(miniRoofShape, { depth: 0.68, bevelEnabled: false }));
  miniRoofGeo.rotateY(Math.PI / 2); // faces +z (south, toward aerial camera)
  miniRoofGeo.translate(-0.34, 2.07, 0);
  put(miniCiti, new THREE.Mesh(miniRoofGeo, miniGlintRoofMat));

  const seaLight1 = new THREE.PointLight(0xeef6ff, 18, 120, 0.6);
  seaLight1.position.set(2, 34, 12);
  seaGroup.add(seaLight1);
  const seaLight2 = new THREE.PointLight(0xffe6b8, 10, 80, 0.8);
  seaLight2.position.set(-10, 14, 10);
  seaGroup.add(seaLight2);

  // ---------------- PROPS ----------------

  // 1. TOWER (always visible; sway {t,dur,n}, xray {t}, hidden)
  const towerRoot = new THREE.Group();
  group.add(towerRoot);

  // Four massive square stilts at the MIDDLE of each side (corners cantilevered!)
  for (const [sx, sz] of [[0, -STILT_OFFSET], [0, STILT_OFFSET], [-STILT_OFFSET, 0], [STILT_OFFSET, 0]]) {
    const stilt = addSolid(towerRoot, new THREE.Mesh(T(new THREE.BoxGeometry(STILT_SIZE, STILT_H, STILT_SIZE)), alumMat));
    stilt.position.set(sx, STILT_H * 0.5, sz);
  }
  // Slender recessed central lobby core
  const lobbyCore = addSolid(towerRoot, new THREE.Mesh(T(new THREE.BoxGeometry(1.5, STILT_H, 1.5)), darkMetalMat));
  lobbyCore.position.set(0, STILT_H * 0.5, 0);

  // Tower outer skin texture (silver-white aluminium + horizontal ribbon windows)
  const skinTex = canvasTex(512, 1024, (g) => {
    g.fillStyle = isStorm ? '#cdd6de' : '#e8eef5';
    g.fillRect(0, 0, 512, 1024);
    const floors = 24;
    const fh = 1024 / floors;
    const wr = rng('manhattan:towerwin');
    for (let f = 0; f < floors; f++) {
      const y = f * fh;
      // Ribbon window band
      g.fillStyle = isNight ? '#21344d' : (isStorm ? '#293e52' : '#24466b');
      g.fillRect(0, y + fh * 0.42, 512, fh * 0.46);
      if (isNight) {
        for (let c = 0; c < 12; c++) {
          if (wr() > 0.35) {
            g.fillStyle = wr() > 0.25 ? '#ffe07a' : '#8fd8ff';
            g.fillRect(c * 42 + 4, y + fh * 0.46, 34, fh * 0.38);
          }
        }
      } else {
        g.fillStyle = 'rgba(180,225,255,0.28)';
        g.fillRect(0, y + fh * 0.44, 512, fh * 0.14);
      }
      // Vertical mullion ticks
      g.fillStyle = '#bcc6d2';
      for (let c = 0; c < 12; c++) {
        g.fillRect(c * 42.6, y + fh * 0.42, 3, fh * 0.46);
      }
    }
  }, T);
  const skinMat = T(new THREE.MeshPhysicalMaterial({
    map: skinTex,
    metalness: 0.2,
    roughness: 0.28,
    clearcoat: 0.9,
    ...(isNight ? { emissive: new THREE.Color('#3b2c12'), emissiveMap: skinTex, emissiveIntensity: 0.65 } : {}),
  }));
  const roofMat = T(new THREE.MeshPhysicalMaterial({
    color: isStorm ? '#ccd5de' : '#eef3f8', metalness: 0.3, roughness: 0.24, clearcoat: 0.95,
  }));

  // Lower shaft y = 9.0 .. 32.0 (height 23.0)
  const lowerShaft = addSolid(towerRoot, new THREE.Mesh(T(new THREE.BoxGeometry(TOWER_W, 23.0, TOWER_W)), skinMat));
  lowerShaft.position.set(0, 9.0 + 11.5, 0);

  // Closed, solid 45-degree silver slanted roof wedge facing south (-z): y = 32.0 at z = -4.0 up to y = 40.0 at z = +4.0
  const crownSolid = new THREE.Group();
  towerRoot.add(crownSolid);
  const crownShape = new THREE.Shape();
  crownShape.moveTo(-TOWER_HALF, 32.0);
  crownShape.lineTo(TOWER_HALF, TOWER_H);
  crownShape.lineTo(TOWER_HALF, 32.0);
  crownShape.closePath();
  const crownGeo = T(new THREE.ExtrudeGeometry(crownShape, { depth: TOWER_W, bevelEnabled: false }));
  crownGeo.rotateY(-Math.PI / 2);
  crownGeo.translate(TOWER_HALF, 0, 0);
  addSolid(crownSolid, new THREE.Mesh(crownGeo, roofMat));

  // Sleek louver bands across the 45-degree slanted south face
  const louverMat = T(new THREE.MeshPhysicalMaterial({ color: '#405d7a', roughness: 0.25, clearcoat: 0.9 }));
  for (let k = 0; k < 7; k++) {
    const u = (k + 0.5) / 7;
    const ly = lerp(32.0, TOWER_H, u);
    const lz = lerp(-TOWER_HALF, TOWER_HALF, u);
    const lv = new THREE.Mesh(T(new THREE.BoxGeometry(7.2, 0.22, 0.12)), louverMat);
    lv.position.set(0, ly + 0.03, lz - 0.03);
    lv.rotation.x = Math.PI / 4;
    crownSolid.add(lv);
  }
  // Rooftop antenna mast on back ridge
  put(towerRoot, new THREE.Mesh(T(new THREE.CylinderGeometry(0.06, 0.1, 2.0, 8)), alumMat)).position.set(2.2, 40.8, 3.6);

  // Hidden bronze-red 8-storey diagonal chevron skeleton (`xray`)
  const chevronGroup = new THREE.Group();
  chevronGroup.visible = false;
  towerRoot.add(chevronGroup);
  const skelMat = gloss({
    base: '#d14526', emissive: '#8f220c', emissiveIntensity: 0.5, roughness: 0.28, clearcoat: 0.9,
  });
  const SK = 3.68; // inside outer 4.0m skin
  // Corner columns + transfer truss into the 4 middle stilts
  for (const [sx, sz] of [[-SK, -SK], [SK, -SK], [SK, SK], [-SK, SK]]) {
    makeBeam(chevronGroup, [sx, 9.0, sz], [sx, 32.0, sz], 0.24, 0.24, skelMat, T);
  }
  // Transfer struts at y = 9.0..10.2 tying into the 4 middle stilts
  for (const [tx, tz] of [[0, -STILT_OFFSET], [0, STILT_OFFSET], [-STILT_OFFSET, 0], [STILT_OFFSET, 0]]) {
    makeBeam(chevronGroup, [tx, 9.0, tz], [tx, 10.2, tz], 0.5, 0.5, skelMat, T);
  }
  // Four stacked 8-storey chevron tiers (each 5.75m tall) on all 4 faces
  const TIERS = 4;
  for (let tier = 0; tier < TIERS; tier++) {
    const y0 = lerp(9.0, 32.0, tier / TIERS);
    const y1 = lerp(9.0, 32.0, (tier + 1) / TIERS);
    // Horizontal belt beam at top of tier
    for (const s of [-1, 1]) {
      makeBeam(chevronGroup, [-SK, y1, s * SK], [SK, y1, s * SK], 0.18, 0.18, skelMat, T);
      makeBeam(chevronGroup, [s * SK, y1, -SK], [s * SK, y1, SK], 0.18, 0.18, skelMat, T);
      // Chevron V meeting at center apex (y1) from bottom corners (y0)
      makeBeam(chevronGroup, [-SK, y0, s * SK], [0, y1, s * SK], 0.22, 0.22, skelMat, T);
      makeBeam(chevronGroup, [SK, y0, s * SK], [0, y1, s * SK], 0.22, 0.22, skelMat, T);
      makeBeam(chevronGroup, [s * SK, y0, -SK], [s * SK, y1, 0], 0.22, 0.22, skelMat, T);
      makeBeam(chevronGroup, [s * SK, y0, SK], [s * SK, y1, 0], 0.22, 0.22, skelMat, T);
      // Center vertical collector down to stilt
      makeBeam(chevronGroup, [0, y0, s * SK], [0, y1, s * SK], 0.16, 0.16, skelMat, T);
      makeBeam(chevronGroup, [s * SK, y0, 0], [s * SK, y1, 0], 0.16, 0.16, skelMat, T);
    }
  }

  function evalTowerSway(raw, tRel) {
    const sw = last(raw, 'sway', tRel);
    if (!sw) return 0;
    const dur = Math.max(0.1, sw.dur ?? 2.0);
    const n = sw.n ?? 2;
    const u = clamp((tRel - sw.t) / dur, 0, 1);
    const env = Math.min(1, u * 6, (1 - u) * 6);
    const maxRad = (1.5 * Math.PI) / 180;
    return maxRad * env * Math.sin(u * n * Math.PI * 2);
  }

  let currentSwayRad = 0;
  towerRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) { towerRoot.visible = false; currentSwayRad = 0; return; }
    towerRoot.visible = true;
    currentSwayRad = evalTowerSway(raw, tRel);
    towerRoot.rotation.z = currentSwayRad;

    const xr = last(raw, 'xray', tRel);
    const xActive = Boolean(xr);
    chevronGroup.visible = xActive;
    const op = xActive ? lerp(1.0, 0.20, ease.outCubic(clamp((tRel - xr.t) / 0.25, 0, 1))) : 1.0;
    [skinMat, roofMat, louverMat].forEach((m) => {
      m.transparent = op < 0.99;
      m.opacity = op;
      m.depthWrite = op >= 0.99;
    });
  };
  props.tower = towerRoot;

  // 2. DAMPER (show {t}, hidden) - cut-open window inside the 45-degree silver roof wedge with concrete block on rails
  const damperRoot = new THREE.Group();
  damperRoot.visible = false;
  towerRoot.add(damperRoot); // moves with tower sway

  // West solid silver wedge wing (x in [-4.0, -2.4])
  const westWingGeo = T(new THREE.ExtrudeGeometry(crownShape, { depth: 1.6, bevelEnabled: false }));
  westWingGeo.rotateY(-Math.PI / 2);
  westWingGeo.translate(-2.4, 0, 0);
  addSolid(damperRoot, new THREE.Mesh(westWingGeo, roofMat));

  // Upper solid silver wedge ridge cap (z in [+2.0, +4.0], x in [-2.4, +4.0])
  const topCapShape = new THREE.Shape();
  topCapShape.moveTo(2.0, 32.0);
  topCapShape.lineTo(2.0, 38.0);
  topCapShape.lineTo(TOWER_HALF, TOWER_H);
  topCapShape.lineTo(TOWER_HALF, 32.0);
  topCapShape.closePath();
  const topCapGeo = T(new THREE.ExtrudeGeometry(topCapShape, { depth: 6.4, bevelEnabled: false }));
  topCapGeo.rotateY(-Math.PI / 2);
  topCapGeo.translate(TOWER_HALF, 0, 0);
  addSolid(damperRoot, new THREE.Mesh(topCapGeo, roofMat));

  // Matching louver bands on the upper wedge cap + west wing
  for (let k = 0; k < 7; k++) {
    const u = (k + 0.5) / 7;
    const ly = lerp(32.0, TOWER_H, u);
    const lz = lerp(-TOWER_HALF, TOWER_HALF, u);
    if (lz >= 2.15) {
      const lv = new THREE.Mesh(T(new THREE.BoxGeometry(7.2, 0.22, 0.12)), louverMat);
      lv.position.set(0, ly + 0.03, lz - 0.03);
      lv.rotation.x = Math.PI / 4;
      damperRoot.add(lv);
    } else {
      const lv = new THREE.Mesh(T(new THREE.BoxGeometry(1.0, 0.22, 0.12)), louverMat);
      lv.position.set(-3.2, ly + 0.03, lz - 0.03);
      lv.rotation.x = Math.PI / 4;
      damperRoot.add(lv);
    }
  }

  // East 45-degree slanted silver corner rib (x in [+3.55, +4.0], z in [-4.0, +2.0])
  const eastRibShape = new THREE.Shape();
  eastRibShape.moveTo(-TOWER_HALF, 32.0);
  eastRibShape.lineTo(2.0, 38.0);
  eastRibShape.lineTo(2.0, 37.45);
  eastRibShape.lineTo(-3.45, 32.0);
  eastRibShape.closePath();
  const eastRibGeo = T(new THREE.ExtrudeGeometry(eastRibShape, { depth: 0.45, bevelEnabled: false }));
  eastRibGeo.rotateY(-Math.PI / 2);
  eastRibGeo.translate(TOWER_HALF, 0, 0);
  addSolid(damperRoot, new THREE.Mesh(eastRibGeo, roofMat));

  // Thin silver sill across cutaway base (y in [32.0, 32.08])
  addSolid(damperRoot, new THREE.Mesh(T(new THREE.BoxGeometry(6.4, 0.08, 6.0)), roofMat)).position.set(0.8, 32.04, -1.0);

  // Light interior walls + floor inside the cutaway window
  const cutWallMat = gloss({ base: '#cdd6e0', roughness: 0.45, clearcoat: 0.25 });
  const cutFloorMat = gloss({ base: '#8c96a2', roughness: 0.45, clearcoat: 0.3 });
  put(damperRoot, new THREE.Mesh(T(new THREE.BoxGeometry(6.2, 0.06, 5.8)), cutFloorMat)).position.set(0.75, 32.11, -0.95);
  put(damperRoot, new THREE.Mesh(T(new THREE.BoxGeometry(6.3, 5.7, 0.12)), cutWallMat)).position.set(0.75, 35.0, 1.94);
  const westLinerShape = new THREE.Shape();
  westLinerShape.moveTo(-3.7, 32.08);
  westLinerShape.lineTo(1.94, 37.78);
  westLinerShape.lineTo(1.94, 32.08);
  westLinerShape.closePath();
  const westLinerGeo = T(new THREE.ExtrudeGeometry(westLinerShape, { depth: 0.08, bevelEnabled: false }));
  westLinerGeo.rotateY(-Math.PI / 2);
  westLinerGeo.translate(-2.32, 0, 0);
  put(damperRoot, new THREE.Mesh(westLinerGeo, cutWallMat));

  // Crisp dark-ink outline framing the cut-open window perimeter
  const cutInkMat = T(new THREE.MeshBasicMaterial({ color: 0x0a0204 }));
  makeBeam(damperRoot, [-2.4, 32.08, -3.92], [-2.4, 38.0, 2.0], 0.09, 0.09, cutInkMat, T);
  makeBeam(damperRoot, [-2.4, 38.0, 2.0], [4.0, 38.0, 2.0], 0.09, 0.09, cutInkMat, T);
  makeBeam(damperRoot, [-2.4, 32.08, -3.92], [3.86, 32.08, -3.92], 0.09, 0.09, cutInkMat, T);
  makeBeam(damperRoot, [3.55, 32.08, -3.92], [3.55, 38.0, 2.0], 0.08, 0.08, cutInkMat, T);
  makeBeam(damperRoot, [3.95, 32.08, -3.92], [3.95, 32.08, 2.0], 0.09, 0.09, cutInkMat, T);
  makeBeam(damperRoot, [3.95, 32.08, 2.0], [3.95, 38.0, 2.0], 0.09, 0.09, cutInkMat, T);

  // Steel piers & parallel guide rails (y = 33.62 so rails + concrete block clear y=32.08 sill from s21)
  for (const px of [-1.8, 0.6, 3.0]) {
    put(damperRoot, new THREE.Mesh(T(new THREE.BoxGeometry(0.28, 1.45, 2.0)), steelMat)).position.set(px, 32.85, 0.05);
  }
  for (const rz of [-0.75, 0.85]) {
    put(damperRoot, new THREE.Mesh(T(new THREE.BoxGeometry(5.6, 0.18, 0.22)), alumMat)).position.set(0.6, 33.62, rz);
  }
  // Hydraulic side damper cylinders
  for (const hx of [-1.8, 3.1]) {
    const cyl = new THREE.Mesh(T(new THREE.CylinderGeometry(0.11, 0.11, 1.2, 8)), steelMat);
    cyl.rotation.z = Math.PI / 2;
    cyl.position.set(hx, 34.35, 0.05);
    damperRoot.add(cyl);
  }

  // Grey 400-ton concrete tuned mass damper block sliding on the rails
  const damperBlockMat = gloss({ base: '#9fa6ae', roughness: 0.55, clearcoat: 0.22 });
  const damperBlock = addSolid(damperRoot, new THREE.Mesh(T(new THREE.BoxGeometry(2.3, 1.32, 1.65)), damperBlockMat));
  damperBlock.position.set(0.4, 34.38, 0.05);
  const blockEdgeMat = T(new THREE.LineBasicMaterial({ color: 0x161b22 }));
  damperBlock.add(new THREE.LineSegments(T(new THREE.EdgesGeometry(damperBlock.geometry, 25)), blockEdgeMat));

  const damperLight = new THREE.PointLight(0xfff0d0, 14, 13, 1.1);
  damperLight.position.set(0.8, 36.2, -0.8);
  damperRoot.add(damperLight);

  damperRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const s = last(raw, 'show', tRel);
    const active = !isHidden(raw) && Boolean(s);
    damperRoot.visible = active;
    crownSolid.visible = !active;
    if (active) {
      // Slide along the rails inside the roof wedge opposite to tower sway
      const slideX = clamp(currentSwayRad * 55, -1.2, 1.2);
      damperBlock.position.x = 0.5 + slideX;
    }
  };
  props.damper = damperRoot;

  // 3. WIND (on {t}, off {t}, hidden) - diagonal quartering wind arrow ribbons + streaks hitting SW corner [-4,y,-4]
  const windRoot = new THREE.Group();
  windRoot.visible = false;
  group.add(windRoot);

  const windMat = T(new THREE.MeshBasicMaterial({
    color: 0x6ce5ff, transparent: true, opacity: 0.72, toneMapped: false, depthWrite: false,
  }));
  const windRibbons = [];
  for (let i = 0; i < 4; i++) {
    const wy = 13 + i * 5.8;
    const wg = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-14, wy, -14),
      new THREE.Vector3(-8.5, wy + 0.6, -8.5),
      new THREE.Vector3(-4.6, wy, -4.6),
    ]);
    const tube = new THREE.Mesh(T(new THREE.TubeGeometry(curve, 18, 0.22, 8, false)), windMat);
    wg.add(tube);
    const cone = new THREE.Mesh(T(new THREE.ConeGeometry(0.62, 1.45, 12)), windMat);
    cone.position.set(-4.3, wy, -4.3);
    cone.quaternion.setFromUnitVectors(UP, new THREE.Vector3(1, 0, 1).normalize());
    wg.add(cone);
    windRoot.add(wg);
    windRibbons.push({ wg, phase: i * 0.45 });
  }
  const windStreaks = [];
  const wr = rng('manhattan:wind');
  for (let i = 0; i < 18; i++) {
    const st = new THREE.Mesh(T(new THREE.BoxGeometry(0.12, 0.12, 3.6)), windMat);
    st.rotation.y = Math.PI / 4; // diagonal SW -> NE
    windRoot.add(st);
    windStreaks.push({
      st,
      off: (wr() - 0.5) * 14,
      y: 10 + wr() * 26,
      ph: wr(),
      sp: 0.85 + wr() * 0.6,
    });
  }
  windRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) { windRoot.visible = false; return; }
    let active = false;
    let lastOnT = 0;
    for (const a of raw) {
      if ((a.t ?? 0) <= tRel + 1e-6) {
        if (a.do === 'on') { active = true; lastOnT = a.t ?? 0; }
        if (a.do === 'off') active = false;
      }
    }
    windRoot.visible = active;
    if (!active) return;
    const dt = tRel - lastOnT;
    windRibbons.forEach((r) => {
      const pulse = 0.55 * Math.sin(dt * 4.5 + r.phase);
      r.wg.position.set(pulse, 0, pulse);
    });
    windStreaks.forEach((s) => {
      const u = ((dt * s.sp + s.ph) % 1 + 1) % 1;
      const d = lerp(-16, 12, u);
      s.st.position.set(d - s.off * 0.7, s.y, d + s.off * 0.7);
    });
  };
  props.wind = windRoot;

  // 4. BOLTS (show {t}; snap {t,dur} at joint [-200,0,0])
  const boltsRoot = new THREE.Group();
  boltsRoot.position.set(...JOINT_POS);
  boltsRoot.visible = false;
  group.add(boltsRoot);

  const gussetGroup = new THREE.Group();
  gussetGroup.position.set(JC[0], JC[1], JC[2] + 0.30);
  boltsRoot.add(gussetGroup);
  const gussetMat = gloss({ base: '#8f301e', roughness: 0.32, clearcoat: 0.85 });
  const gussetPlate = addSolid(gussetGroup, new THREE.Mesh(T(new THREE.BoxGeometry(1.38, 0.88, 0.08)), gussetMat));
  gussetPlate.castShadow = true;

  const boltMat = gloss({ base: '#c8d2dc', metal: 0.85, roughness: 0.22 });
  const sparkMat = T(new THREE.MeshBasicMaterial({ color: 0xffd25a, toneMapped: false }));
  const boltNodes = [];
  const boltCoords = [
    [-0.46, 0.22], [-0.18, 0.22], [0.18, 0.22], [0.46, 0.22],
    [-0.46, -0.22], [-0.18, -0.22], [0.18, -0.22], [0.46, -0.22],
  ];
  boltCoords.forEach(([bx, by], i) => {
    const bg = new THREE.Group();
    bg.position.set(JC[0] + bx, JC[1] + by, JC[2] + 0.36);
    const head = addSolid(bg, new THREE.Mesh(T(new THREE.CylinderGeometry(0.065, 0.065, 0.14, 6)), boltMat));
    head.rotation.x = Math.PI / 2;
    boltsRoot.add(bg);
    const sparks = Array.from({ length: 4 }, (_, si) => {
      const sp = new THREE.Mesh(T(new THREE.OctahedronGeometry(0.045, 0)), sparkMat);
      sp.visible = false;
      boltsRoot.add(sp);
      return { sp, ang: (si / 4) * Math.PI * 2 + i * 0.7 };
    });
    boltNodes.push({ bg, bx, by, sparks });
  });

  boltsRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const sh = last(raw, 'show', tRel);
    const snAny = first(raw, 'snap');
    if (isHidden(raw) || (!sh && !snAny)) { boltsRoot.visible = false; return; }
    boltsRoot.visible = true;
    const sn = last(raw, 'snap', tRel);
    if (!sn) {
      gussetGroup.position.set(JC[0], JC[1], JC[2] + 0.30);
      gussetGroup.rotation.z = 0;
      boltNodes.forEach((bn) => {
        bn.bg.position.set(JC[0] + bn.bx, JC[1] + bn.by, JC[2] + 0.36);
        bn.bg.rotation.set(0, 0, 0);
        bn.sparks.forEach((sp) => { sp.sp.visible = false; });
      });
      return;
    }
    const dur = Math.max(0.2, sn.dur ?? 1.2);
    const dt = tRel - sn.t;
    const uAll = clamp(dt / dur, 0, 1);
    // Gusset plate slides slightly and stops before anything falls apart
    const slideU = ease.outCubic(clamp((uAll - 0.35) / 0.55, 0, 1));
    gussetGroup.position.set(JC[0] + slideU * 0.16, JC[1] - slideU * 0.11, JC[2] + 0.30);
    gussetGroup.rotation.z = -slideU * 0.09;

    boltNodes.forEach((bn, i) => {
      const bt = dt - (i / boltNodes.length) * (dur * 0.65);
      if (bt <= 0) {
        bn.bg.position.set(JC[0] + bn.bx, JC[1] + bn.by, JC[2] + 0.36);
        bn.bg.rotation.set(0, 0, 0);
        bn.sparks.forEach((sp) => { sp.sp.visible = false; });
      } else {
        const bu = clamp(bt / 0.45, 0, 1);
        bn.bg.position.set(
          JC[0] + bn.bx + bu * (bn.bx * 0.6),
          JC[1] + bn.by + bu * 0.25 - bu * bu * 0.85,
          JC[2] + 0.36 + bu * 1.15
        );
        bn.bg.rotation.set(bu * 6.0, bu * 4.0, 0);
        bn.sparks.forEach((sp) => {
          const su = bt / 0.35;
          sp.sp.visible = su >= 0 && su < 1;
          if (sp.sp.visible) {
            sp.sp.position.set(
              JC[0] + bn.bx + Math.cos(sp.ang) * su * 0.55,
              JC[1] + bn.by + Math.sin(sp.ang) * su * 0.55 - su * su * 0.3,
              JC[2] + 0.42 + su * 0.4
            );
            sp.sp.scale.setScalar(1.2 - su * 0.9);
          }
        });
      }
    });
  };
  props.bolts = boltsRoot;

  // 5. WELD (weld {t,dur} at joint [-200,0,0])
  const weldRoot = new THREE.Group();
  weldRoot.position.set(...JOINT_POS);
  weldRoot.visible = false;
  group.add(weldRoot);

  const spliceMat = gloss({ base: '#3e4a58', metal: 0.72, roughness: 0.24 });
  const splicePlate = addSolid(weldRoot, new THREE.Mesh(T(new THREE.BoxGeometry(1.48, 0.98, 0.14)), spliceMat));
  splicePlate.position.set(JC[0], JC[1], JC[2] + 0.40);

  // Seam beads along edges of splicePlate (top, right, bottom, left)
  const seamSegs = [];
  const SEAM_N = 24;
  for (let i = 0; i < SEAM_N; i++) {
    const mat = T(new THREE.MeshBasicMaterial({ color: 0xffaa38 }));
    const seg = new THREE.Mesh(T(new THREE.SphereGeometry(0.048, 8, 6)), mat);
    let sx = 0, sy = 0;
    const u = i / SEAM_N;
    if (u < 0.25) { sx = lerp(-0.74, 0.74, u / 0.25); sy = 0.49; }
    else if (u < 0.5) { sx = 0.74; sy = lerp(0.49, -0.49, (u - 0.25) / 0.25); }
    else if (u < 0.75) { sx = lerp(0.74, -0.74, (u - 0.5) / 0.25); sy = -0.49; }
    else { sx = -0.74; sy = lerp(-0.49, 0.49, (u - 0.75) / 0.25); }
    seg.position.set(JC[0] + sx, JC[1] + sy, JC[2] + 0.44);
    seg.visible = false;
    weldRoot.add(seg);
    seamSegs.push({ seg, mat, u, sx, sy });
  }

  // Welding torch + flame + sparks
  const torchGroup = new THREE.Group();
  weldRoot.add(torchGroup);
  const torchNozzle = put(torchGroup, new THREE.Mesh(T(new THREE.CylinderGeometry(0.03, 0.05, 0.55, 8)), darkMetalMat));
  torchNozzle.position.set(0, 0.2, 0.35);
  torchNozzle.rotation.x = Math.PI / 3;
  const arcFlame = new THREE.Mesh(T(new THREE.SphereGeometry(0.11, 10, 8)), T(new THREE.MeshBasicMaterial({ color: 0xd8f6ff, toneMapped: false })));
  torchGroup.add(arcFlame);
  const weldPt = new THREE.PointLight(0xffd27a, 0, 8, 1.5);
  torchGroup.add(weldPt);
  const weldSparks = Array.from({ length: 12 }, (_, i) => {
    const m = new THREE.Mesh(T(new THREE.OctahedronGeometry(0.038, 0)), sparkMat);
    torchGroup.add(m);
    return { m, a: (i / 12) * Math.PI * 2, sp: 0.4 + (i % 3) * 0.25 };
  });

  weldRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const w = last(raw, 'weld', tRel) || first(raw, 'weld');
    if (isHidden(raw) || !w || tRel < (w.t ?? 0) - 1e-4) { weldRoot.visible = false; return; }
    weldRoot.visible = true;
    const dur = Math.max(0.3, w.dur ?? 1.8);
    const u = clamp((tRel - (w.t ?? 0)) / dur, 0, 1);

    // Phase 1 (0..0.25): thick steel plate slides over joint
    const slideU = ease.outCubic(clamp(u / 0.25, 0, 1));
    splicePlate.position.set(JC[0] + lerp(-1.8, 0, slideU), JC[1], JC[2] + lerp(0.62, 0.40, slideU));

    // Phase 2 (0.25..0.95): torch runs along perimeter, leaving glowing seam that cools from orange to grey
    const weldU = clamp((u - 0.25) / 0.70, 0, 1);
    const isWelding = u >= 0.25 && u < 0.96;
    torchGroup.visible = isWelding;
    weldPt.intensity = isWelding ? 10 + 4 * Math.sin(tRel * 45) : 0;

    if (isWelding) {
      let tx = 0, ty = 0;
      if (weldU < 0.25) { tx = lerp(-0.74, 0.74, weldU / 0.25); ty = 0.49; }
      else if (weldU < 0.5) { tx = 0.74; ty = lerp(0.49, -0.49, (weldU - 0.25) / 0.25); }
      else if (weldU < 0.75) { tx = lerp(0.74, -0.74, (weldU - 0.5) / 0.25); ty = -0.49; }
      else { tx = -0.74; ty = lerp(-0.49, 0.49, (weldU - 0.75) / 0.25); }
      torchGroup.position.set(JC[0] + tx, JC[1] + ty, JC[2] + 0.48);
      arcFlame.scale.setScalar(0.8 + 0.45 * Math.sin(tRel * 60));
      weldSparks.forEach((sp, si) => {
        const su = ((tRel * 3.5 + si / weldSparks.length) % 1 + 1) % 1;
        sp.m.position.set(Math.cos(sp.a) * su * sp.sp, Math.sin(sp.a) * su * sp.sp - su * su * 0.35, su * 0.3);
        sp.m.scale.setScalar(1.0 - su * 0.8);
      });
    }

    seamSegs.forEach((s) => {
      s.seg.visible = u >= 0.25 && s.u <= weldU;
      if (s.seg.visible) {
        const age = clamp((weldU - s.u) / 0.35, 0, 1);
        const hot = new THREE.Color(0xff9228);
        const cool = new THREE.Color(0x6c737c);
        s.mat.color.copy(hot).lerp(cool, age);
      }
    });
  };
  props.weld = weldRoot;

  // 6. NIGHTWORK (on {t}, off {t}, hidden) - welding flicker behind tower windows at night
  const nightworkRoot = new THREE.Group();
  nightworkRoot.visible = false;
  group.add(nightworkRoot);
  const nwFloors = [14.5, 20.5, 26.5];
  const nwPanels = [];
  nwFloors.forEach((fy, idx) => {
    const mat = T(new THREE.MeshBasicMaterial({ color: 0x9cf0ff, transparent: true, opacity: 0.9, toneMapped: false }));
    for (const [px, pz, rx, rz] of [[0, -4.03, 0, 0], [0, 4.03, 0, 0], [-4.03, 0, 0, Math.PI / 2], [4.03, 0, 0, Math.PI / 2]]) {
      const m = new THREE.Mesh(T(new THREE.BoxGeometry(px === 0 ? 6.8 : 0.08, 0.56, pz === 0 ? 6.8 : 0.08)), mat);
      m.position.set(px, fy, pz);
      nightworkRoot.add(m);
    }
    const pt = new THREE.PointLight(0x8ee6ff, 8, 12, 1.5);
    pt.position.set(0, fy, -5.2);
    nightworkRoot.add(pt);
    nwPanels.push({ mat, pt, phase: idx * 2.1 });
  });
  nightworkRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) { nightworkRoot.visible = false; return; }
    let active = false;
    for (const a of raw) {
      if ((a.t ?? 0) <= tRel + 1e-6) {
        if (a.do === 'on') active = true;
        if (a.do === 'off') active = false;
      }
    }
    nightworkRoot.visible = active;
    if (!active) return;
    nwPanels.forEach((p) => {
      const flk = 0.45 + 0.55 * Math.max(0, Math.sin(tRel * 31 + p.phase) * Math.cos(tRel * 19 + p.phase * 0.5));
      p.mat.color.setHex(0x8ee6ff).lerp(new THREE.Color(0xffbe54), flk * 0.5);
      p.mat.opacity = 0.35 + 0.65 * flk;
      p.pt.intensity = 3 + 12 * flk;
    });
  };
  props.nightwork = nightworkRoot;

  // 7. HURRICANE (on {t}, off {t}, turn {t,dur} at sea [0,0,400])
  const hurrRoot = new THREE.Group();
  hurrRoot.position.set(...SEA_POS);
  hurrRoot.visible = false;
  group.add(hurrRoot);

  const spiralGroup = new THREE.Group();
  spiralGroup.position.set(7.5, 0, 3.2);
  hurrRoot.add(spiralGroup);

  // Dark storm shadow & slanted rain bands underneath the cloud deck
  const stormShadowMat = T(new THREE.MeshBasicMaterial({
    color: 0x091926, transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false, fog: false,
  }));
  const stormShadow = new THREE.Mesh(T(new THREE.RingGeometry(1.75, 7.8, 32)), stormShadowMat);
  stormShadow.rotation.x = -Math.PI / 2;
  stormShadow.position.y = 0.22;
  spiralGroup.add(stormShadow);

  const rainBandMat = T(new THREE.MeshBasicMaterial({
    color: 0x162f45, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false, fog: false,
  }));
  for (let b = 0; b < 18; b++) {
    const a = (b / 18) * Math.PI * 2;
    const rad = 2.4 + (b % 3) * 1.8;
    const curtain = new THREE.Mesh(T(new THREE.BoxGeometry(0.14, 1.75, 1.4)), rainBandMat);
    curtain.position.set(Math.cos(a) * rad, 1.05, Math.sin(a) * rad);
    curtain.rotation.y = -a + 0.35;
    curtain.rotation.z = 0.24;
    spiralGroup.add(curtain);
  }

  // Stacked 3D swirling cloud puffs with height and a clear open eye (r >= 1.75)
  const cloudLowMat = T(new THREE.MeshPhysicalMaterial({ color: 0x7f91a3, roughness: 0.52, clearcoat: 0.2, fog: false }));
  const cloudMidMat = T(new THREE.MeshPhysicalMaterial({ color: 0xd0dce8, roughness: 0.44, clearcoat: 0.25, fog: false }));
  const cloudTopMat = T(new THREE.MeshPhysicalMaterial({ color: 0xf4f8fc, roughness: 0.38, clearcoat: 0.3, fog: false }));

  for (let arm = 0; arm < 4; arm++) {
    // Base wide spiral deck (y = 1.85..2.5)
    for (let step = 0; step < 11; step++) {
      const u = step / 10;
      const a = (arm / 4) * Math.PI * 2 + u * 2.55;
      const rad = 1.9 + u * 6.0;
      const puff = new THREE.Mesh(T(new THREE.SphereGeometry(1.25 - u * 0.42, 10, 8)), cloudLowMat);
      puff.position.set(Math.cos(a) * rad, 2.25 - u * 0.4, Math.sin(a) * rad);
      puff.scale.set(1.25, 0.78, 1.05);
      spiralGroup.add(puff);
    }
    // Mid stacked spiral puffs (y = 2.6..3.6)
    for (let step = 0; step < 8; step++) {
      const u = step / 7;
      const a = (arm / 4) * Math.PI * 2 + u * 2.1 + 0.15;
      const rad = 1.85 + u * 4.4;
      const puff = new THREE.Mesh(T(new THREE.SphereGeometry(1.12 - u * 0.36, 10, 8)), cloudMidMat);
      puff.position.set(Math.cos(a) * rad, 3.25 - u * 0.65, Math.sin(a) * rad);
      puff.scale.set(1.15, 0.85, 1.0);
      spiralGroup.add(puff);
    }
    // Upper tall eyewall cloud crown around the clear central eye (y = 3.7..4.55)
    for (let step = 0; step < 5; step++) {
      const u = step / 4;
      const a = (arm / 4) * Math.PI * 2 + u * 1.45 + 0.28;
      const rad = 1.95 + u * 2.3;
      const puff = new THREE.Mesh(T(new THREE.SphereGeometry(0.95 - u * 0.24, 10, 8)), cloudTopMat);
      puff.position.set(Math.cos(a) * rad, 4.15 - u * 0.45, Math.sin(a) * rad);
      puff.scale.set(1.05, 0.92, 1.0);
      spiralGroup.add(puff);
    }
  }

  // Bold red arrow pointing from storm to Manhattan
  const arrowPivot = new THREE.Group();
  hurrRoot.add(arrowPivot);
  const hurrArrowMat = T(new THREE.MeshBasicMaterial({
    color: 0xff2b22, transparent: true, opacity: 1.0, toneMapped: false, fog: false,
  }));
  const hurrArrow = makeArrow(6.4, 0.46, hurrArrowMat, T);
  hurrArrow.rotation.z = -Math.PI / 2; // points along +x initially, rotated by arrowPivot.rotation.y
  arrowPivot.add(hurrArrow);

  hurrRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) { hurrRoot.visible = false; return; }
    let active = false;
    let onT = 0;
    for (const a of raw) {
      if ((a.t ?? 0) <= tRel + 1e-6) {
        if (a.do === 'on') { active = true; onT = a.t ?? 0; }
        if (a.do === 'off') active = false;
      }
    }
    hurrRoot.visible = active;
    if (!active) return;
    const dt = tRel - onT;
    spiralGroup.rotation.y = dt * 1.75;

    const tr = last(raw, 'turn', tRel);
    if (!tr) {
      const appU = clamp(dt / 3.2, 0, 1);
      const sx = lerp(8.2, 4.2, appU);
      const sz = lerp(3.6, 1.0, appU);
      spiralGroup.position.set(sx, 0, sz);
      // Point bold red arrow from storm western edge straight toward Manhattan [-7.3, 2.8, -3.5]
      const ax = sx - 3.6;
      const az = sz - 1.2;
      arrowPivot.position.set(ax, 3.1, az);
      arrowPivot.rotation.y = Math.atan2(-(-3.5 - az), -7.3 - ax);
      const showArrow = clamp((dt - 1.65) / 0.35, 0, 1);
      arrowPivot.visible = showArrow > 0.02;
      hurrArrowMat.opacity = showArrow;
      hurrArrowMat.color.setHex(0xff2b22);
    } else {
      const dur = Math.max(0.2, tr.dur ?? 2.1);
      const tu = ease.inOutCubic(clamp((tRel - tr.t) / dur, 0, 1));
      const sx = lerp(4.2, 17.5, tu);
      const sz = lerp(1.0, 4.5, tu) + Math.sin(tu * Math.PI) * 1.8;
      spiralGroup.position.set(sx, 0, sz);
      const ax = sx - 3.6;
      const az = sz - 1.2;
      arrowPivot.position.set(ax, 3.1, az);
      arrowPivot.rotation.y = Math.atan2(-(-3.5 - az), -7.3 - ax);
      const fadeOp = clamp(1.0 - tu * 1.45, 0, 1);
      arrowPivot.visible = fadeOp > 0.02;
      hurrArrowMat.opacity = fadeOp;
      hurrArrowMat.color.setHex(0xff2b22);
    }
  };
  props.hurricane = hurrRoot;

  // 8. EVAC (show {t}, hidden) - red cordon lines, barriers (no text), flashing police lights around 10 blocks
  const evacRoot = new THREE.Group();
  evacRoot.visible = false;
  group.add(evacRoot);

  const cordonMat = T(new THREE.MeshBasicMaterial({ color: 0xff2828, toneMapped: false }));
  // Inner + outer 10-block cordon rectangles
  for (const [r, y] of [[13.5, 0.72], [28.0, 0.85]]) {
    for (const s of [-1, 1]) {
      put(evacRoot, new THREE.Mesh(T(new THREE.BoxGeometry(r * 2, 0.12, 0.12)), cordonMat)).position.set(0, y, s * r);
      put(evacRoot, new THREE.Mesh(T(new THREE.BoxGeometry(0.12, 0.12, r * 2)), cordonMat)).position.set(s * r, y, 0);
    }
  }
  // Striped sawhorse barriers (no text)
  for (const [bx, bz, ry] of [[-5, -13.5, 0], [5, -13.5, 0], [-13.5, -5, Math.PI / 2], [13.5, -5, Math.PI / 2]]) {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = ry;
    for (let k = 0; k < 5; k++) {
      put(bg, new THREE.Mesh(T(new THREE.BoxGeometry(0.45, 0.34, 0.1)), k % 2 ? redMat : whiteMat)).position.set(-0.9 + k * 0.45, 0.72, 0);
    }
    for (const lx of [-0.9, 0.9]) {
      put(bg, new THREE.Mesh(T(new THREE.BoxGeometry(0.08, 0.72, 0.08)), darkMetalMat)).position.set(lx, 0.36, 0);
    }
    evacRoot.add(bg);
  }
  const policeLights = [];
  for (const [px, pz] of [[-12.5, -19.0], [12.5, -19.0], [-14.0, 12.0], [14.0, 12.0]]) {
    const pc = buildCar(gloss({ base: '#2158a8', roughness: 0.25, clearcoat: 0.95 }), false, true);
    pc.position.set(px, -0.14, pz);
    evacRoot.add(pc);
    const rMat = T(new THREE.MeshBasicMaterial({ color: 0xff2222, toneMapped: false }));
    const bMat = T(new THREE.MeshBasicMaterial({ color: 0x2288ff, toneMapped: false }));
    const rBar = new THREE.Mesh(T(new THREE.BoxGeometry(0.24, 0.16, 0.36)), rMat);
    rBar.position.set(-0.15, 1.44, -0.2);
    pc.add(rBar);
    const bBar = new THREE.Mesh(T(new THREE.BoxGeometry(0.24, 0.16, 0.36)), bMat);
    bBar.position.set(-0.15, 1.44, 0.2);
    pc.add(bBar);
    policeLights.push({ rMat, bMat });
  }
  evacRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const s = last(raw, 'show', tRel);
    if (isHidden(raw) || !s) { evacRoot.visible = false; return; }
    evacRoot.visible = true;
    const alt = Math.sin(tRel * 16) > 0;
    policeLights.forEach((pl) => {
      pl.rMat.color.setHex(alt ? 0xff2222 : 0x440a0a);
      pl.bMat.color.setHex(alt ? 0x0a1c44 : 0x3399ff);
    });
  };
  props.evac = evacRoot;

  // 9. PHONE (ring {t} on office desk [200,0,0]) - visible on desk unless hidden
  const phoneRoot = new THREE.Group();
  phoneRoot.position.set(OFFICE_POS[0] + 0.65, 0.78, OFFICE_POS[2] - 1.05);
  group.add(phoneRoot);

  const phoneBodyGroup = new THREE.Group();
  phoneRoot.add(phoneBodyGroup);
  const phoneMat = gloss({ base: '#1a1f26', roughness: 0.25, clearcoat: 0.95 });
  addSolid(phoneBodyGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.28, 0.14, 0.26)), phoneMat)).position.y = 0.07;
  put(phoneBodyGroup, new THREE.Mesh(T(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 12)), creamMat)).position.set(0, 0.12, 0.09);
  const handset = addSolid(phoneBodyGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.34, 0.07, 0.08)), phoneMat));
  handset.position.set(0, 0.17, -0.04);
  // Coiled cord curving to desk
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, 0.16, -0.04),
    new THREE.Vector3(-0.26, 0.04, 0.02),
    new THREE.Vector3(-0.18, 0.02, 0.12),
    new THREE.Vector3(-0.1, 0.06, 0.04),
  ]);
  put(phoneRoot, new THREE.Mesh(T(new THREE.TubeGeometry(cordCurve, 14, 0.015, 6, false)), phoneMat));

  const ringMat = T(new THREE.MeshBasicMaterial({ color: 0xffe468, toneMapped: false }));
  const ringArcs = [0, 1, 2].map((i) => {
    const arc = new THREE.Mesh(T(new THREE.TorusGeometry(0.18 + i * 0.1, 0.018, 6, 16, Math.PI * 0.65)), ringMat);
    arc.position.set(0, 0.28, 0);
    arc.rotation.z = Math.PI * 0.18;
    arc.visible = false;
    phoneRoot.add(arc);
    return arc;
  });
  phoneRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) { phoneRoot.visible = false; return; }
    phoneRoot.visible = true;
    const rg = last(raw, 'ring', tRel);
    const ringing = Boolean(rg) && (tRel - rg.t) <= (rg.dur ?? 2.2);
    if (!ringing) {
      phoneBodyGroup.position.set(0, 0, 0);
      phoneBodyGroup.rotation.set(0, 0, 0);
      ringArcs.forEach((a) => { a.visible = false; });
      return;
    }
    const dt = tRel - rg.t;
    const burst = ((dt * 1.4) % 1) < 0.65;
    phoneBodyGroup.position.y = burst ? Math.abs(Math.sin(dt * 48)) * 0.04 : 0;
    phoneBodyGroup.rotation.z = burst ? Math.sin(dt * 54) * 0.14 : 0;
    ringArcs.forEach((a, i) => {
      a.visible = burst && (((dt * 4 + i * 0.25) % 1) < 0.7);
      a.scale.setScalar(1 + 0.15 * Math.sin(dt * 24 + i));
    });
  };
  props.phone = phoneRoot;

  // 10. NEWSPAPER (show {t}, hidden) - stack on newsstand with blank headlines + flutter
  const newsRoot = new THREE.Group();
  newsRoot.position.set(-7.3, 0, -13.6);
  newsRoot.visible = false;
  group.add(newsRoot);

  const newsPaperTex = canvasTex(256, 320, (g) => {
    g.fillStyle = '#f2ead4';
    g.fillRect(0, 0, 256, 320);
    g.strokeStyle = '#2d2721';
    g.lineWidth = 4;
    g.strokeRect(8, 8, 240, 304);
    g.fillStyle = '#241f1a';
    g.fillRect(20, 20, 216, 14);
    // Blank headline zone y = 44 .. 124 intentionally empty for cards
    g.fillStyle = '#cfc4ac';
    g.fillRect(20, 136, 96, 86);
    g.fillStyle = '#756c5d';
    for (let y = 140; y < 296; y += 14) {
      if (y < 230) g.fillRect(128, y, 106, 6);
      else { g.fillRect(20, y, 100, 6); g.fillRect(132, y, 102, 6); }
    }
  }, T);
  const newsPaperMat = T(new THREE.MeshPhysicalMaterial({ map: newsPaperTex, roughness: 0.5, side: THREE.DoubleSide }));
  addSolid(newsRoot, new THREE.Mesh(T(new THREE.BoxGeometry(0.95, 0.52, 0.72)), newsPaperMat)).position.y = 0.26;
  const flutterGeo = T(new THREE.PlaneGeometry(0.92, 1.15, 6, 8));
  const flutterBase = Float32Array.from(flutterGeo.attributes.position.array);
  const flutterSheet = addSolid(newsRoot, new THREE.Mesh(flutterGeo, newsPaperMat));
  flutterSheet.position.set(0, 1.08, 0);
  flutterSheet.rotation.y = 0.2;

  newsRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const s = last(raw, 'show', tRel);
    if (isHidden(raw) || !s) { newsRoot.visible = false; return; }
    newsRoot.visible = true;
    const dt = tRel - s.t;
    newsRoot.scale.setScalar(Math.max(0.01, ease.outBack(clamp(dt / 0.3, 0, 1))));
    const p = flutterGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const bx = flutterBase[i * 3], by = flutterBase[i * 3 + 1];
      const top = clamp((by + 0.575) / 1.15, 0, 1);
      p.setZ(i, 0.09 * top * Math.sin(dt * 6.5 + bx * 3.0 + by * 2.2));
    }
    p.needsUpdate = true;
    flutterGeo.computeVertexNormals();
  };
  props.newspaper = newsRoot;

  // ---------------- Anchors ----------------
  const anchors = {
    street: [0, 0, -14],
    plaza: [4, 0, -4],
    roof: [0, 40, 0],
    office: [OFFICE_POS[0], 0, OFFICE_POS[2] - 2.15],
    desk: [OFFICE_POS[0] + 0.9, 0, OFFICE_POS[2] - 0.2],
    joint: [JOINT_POS[0] - 0.9, 0, JOINT_POS[2] + 0.4],
    mayor: [-6, 0, -18],
  };

  function applyProps(specs, tRel = 0, fps = 30) {
    const byId = new Map();
    for (const s of specs || []) byId.set(s.id, s.anim);
    // Evaluate tower first so damper reads exact currentSwayRad regardless of prop order
    towerRoot.userData.applyAnim(byId.get('tower') || [], tRel, fps);
    for (const [id, p] of Object.entries(props)) {
      if (id === 'tower') continue;
      p.userData.applyAnim?.(byId.get(id) || [], tRel, fps);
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
