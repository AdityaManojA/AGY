import * as THREE from 'three';
import { gloss } from '../materials/gloss.js';
import { clamp, ease, lerp, rng } from '../core/time.js';

// Glossy toy-diorama Pisa: Piazza dei Miracoli, 18 m 8-storey Leaning Tower,
// Cathedral (Duomo), round Baptistery, Camposanto, crenellated city walls,
// Tuscan houses, cypresses & hills, plus cutaway soil strata, war banners,
// overgrown 100-year grass, closure barriers, and high-side lead weights.
// setOpts: { era: '1200' | 'today' }. Pure functions of shot-relative tRel.

const TOWER_R = 2.40;
const FLOOR0_H = 3.40;
const GALLERY_H = 2.00;
const BELL_H = 2.60;
const LEAN_EXAGGERATION = 2.2; // toy-scale visual tilt = real leanDeg * 2.2
const CURVE_STEP_DEG = 1.15; // +4.6 deg total counter-tilt across storeys 4..7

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

export function buildPisa(opts = {}, ctx = {}) {
  const isToday = opts.era === 'today';
  const group = new THREE.Group();
  const disposables = [];
  const T = (x) => { disposables.push(x); return x; };
  const updaters = [];
  const props = {};

  // ---------------- Shared Toy-Diorama Materials ----------------
  const marbleWhiteMat = gloss({ base: '#f4efe2', roughness: 0.34, clearcoat: 0.75 });
  const marbleCreamMat = gloss({ base: '#e5dac3', roughness: 0.38, clearcoat: 0.65 });
  const marbleDarkStripeMat = gloss({ base: '#8e968e', roughness: 0.40, clearcoat: 0.6 });
  const recessMat = gloss({ base: '#383d46', roughness: 0.55, clearcoat: 0.25 });
  const terraMat = gloss({ base: '#c85a38', roughness: 0.42, clearcoat: 0.55 });
  const leadRoofMat = gloss({ base: '#6f7d8a', roughness: 0.35, clearcoat: 0.7 });
  const bronzeMat = gloss({ base: '#b88636', metal: 0.85, roughness: 0.28 });
  const goldMat = gloss({ base: '#e8b84a', metal: 1 });
  const woodMat = gloss({ base: '#8a582e', roughness: 0.48, clearcoat: 0.4 });
  const woodDarkMat = gloss({ base: '#5a381e', roughness: 0.52, clearcoat: 0.35 });
  const ironMat = gloss({ base: '#282d33', roughness: 0.36, clearcoat: 0.7 });
  const redMat = gloss({ base: '#d4332d', roughness: 0.3 });
  const blueMat = gloss({ base: '#2c68b2', roughness: 0.32 });
  const yellowMat = gloss({ base: '#f0be35', roughness: 0.32 });
  const greenMat = gloss({ base: '#3d8f34', roughness: 0.42, clearcoat: 0.45 });
  const grassBrightMat = gloss({ base: '#54aa38', roughness: 0.45, clearcoat: 0.4 });
  const inkLineMat = T(new THREE.MeshBasicMaterial({ color: 0x0a0204, toneMapped: false }));

  const stripedMarbleTex = canvasTex(256, 256, (g) => {
    g.fillStyle = '#f3ede0';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      g.fillStyle = y % 64 === 0 ? '#dad2c0' : '#b7beb8';
      g.fillRect(0, y, 256, 6);
    }
  }, T, [2, 2]);
  const stripedMarbleMat = T(new THREE.MeshPhysicalMaterial({
    map: stripedMarbleTex, roughness: 0.36, clearcoat: 0.65,
  }));

  // ---------------- Sky Dome & Rolling Tuscan Hills ----------------
  const skyTex = canvasTex(4, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0.0, '#4f96de');
    gr.addColorStop(0.55, '#9ed0f5');
    gr.addColorStop(1.0, '#f0f5e8');
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 256);
  }, T);
  group.add(new THREE.Mesh(
    T(new THREE.SphereGeometry(185, 24, 16)),
    T(new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }))
  ));

  const hillGreenMat = T(new THREE.MeshPhysicalMaterial({ color: 0x76a662, roughness: 0.68, clearcoat: 0.2, fog: false }));
  const hillGoldMat = T(new THREE.MeshPhysicalMaterial({ color: 0x9eb878, roughness: 0.68, clearcoat: 0.2, fog: false }));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 82 + (i % 3) * 8;
    const w = 24 + (i % 4) * 5;
    const h = 7.5 + (i % 5) * 2.2;
    const m = new THREE.Mesh(T(new THREE.SphereGeometry(1, 14, 10)), i % 2 === 0 ? hillGreenMat : hillGoldMat);
    m.position.set(Math.cos(a) * r, -1.2, Math.sin(a) * r);
    m.scale.set(w, h, w * 0.68);
    m.rotation.y = -a;
    group.add(m);
  }

  // ---------------- Piazza dei Miracoli Lawn & Marble Paths ----------------
  const lawnTex = canvasTex(512, 512, (g) => {
    g.fillStyle = '#4da436';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++) {
      if (i % 2) {
        g.fillStyle = 'rgba(135, 215, 85, 0.20)';
        g.fillRect(i * 64, 0, 64, 512);
      }
    }
    const rr = rng('pisa:lawn');
    for (let i = 0; i < 900; i++) {
      g.fillStyle = rr() > 0.5 ? 'rgba(225,250,155,0.18)' : 'rgba(32,88,24,0.16)';
      g.fillRect(rr() * 512, rr() * 512, 2 + rr() * 3, 4 + rr() * 5);
    }
  }, T, [14, 14]);
  const lawnMat = T(new THREE.MeshPhysicalMaterial({ map: lawnTex, roughness: 0.50, clearcoat: 0.35 }));

  const marbleFloorTex = canvasTex(256, 256, (g) => {
    g.fillStyle = '#ede5d2';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#d2c7b0';
    g.lineWidth = 3;
    for (let i = 0; i <= 256; i += 32) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
    }
  }, T, [6, 8]);
  const marblePathMat = T(new THREE.MeshPhysicalMaterial({ map: marbleFloorTex, roughness: 0.42, clearcoat: 0.55 }));

  // Modular ground around trench slot (x in [-8, 8], z in [0, 10.5]) so soil cutaway opens cleanly
  const groundParts = [
    [0, -0.7, -37.5, 160, 1.4, 75],   // north of z=0 (z = -75..0)
    [0, -0.7, 45.25, 160, 1.4, 69.5], // south of z=10.5 (z = 10.5..80)
    [-44, -0.7, 5.25, 72, 1.4, 10.5], // west of x=-8
    [44, -0.7, 5.25, 72, 1.4, 10.5],  // east of x=+8
  ];
  for (const [gx, gy, gz, gw, gh, gd] of groundParts) {
    const gMesh = new THREE.Mesh(T(new THREE.BoxGeometry(gw, gh, gd)), lawnMat);
    gMesh.position.set(gx, gy, gz);
    gMesh.receiveShadow = true;
    group.add(gMesh);
  }

  // White marble paths across the Piazza (outside trench footprint; trenchLid holds the center patch)
  const mainSouthPath = new THREE.Mesh(T(new THREE.BoxGeometry(4.8, 0.04, 34)), marblePathMat);
  mainSouthPath.position.set(0, 0.01, 27.5);
  mainSouthPath.receiveShadow = true;
  group.add(mainSouthPath);

  const westWalk = new THREE.Mesh(T(new THREE.BoxGeometry(28, 0.04, 3.6)), marblePathMat);
  westWalk.position.set(-22, 0.01, -14);
  westWalk.receiveShadow = true;
  group.add(westWalk);

  const duomoWalk = new THREE.Mesh(T(new THREE.BoxGeometry(3.8, 0.04, 24)), marblePathMat);
  duomoWalk.position.set(-12, 0.01, -12);
  duomoWalk.receiveShadow = true;
  group.add(duomoWalk);

  const backCircle = new THREE.Mesh(T(new THREE.CylinderGeometry(5.6, 5.6, 0.04, 32, 1, false, Math.PI * 0.5, Math.PI)), marblePathMat);
  backCircle.position.set(0, 0.01, 0);
  backCircle.receiveShadow = true;
  group.add(backCircle);

  // ---------------- Cathedral (Duomo di Pisa) at [-12, 0, -22] ----------------
  const duomo = new THREE.Group();
  duomo.position.set(-12, 0, -22);
  duomo.rotation.y = 0.24;
  group.add(duomo);
  // Nave + side aisles + transept
  addSolid(duomo, new THREE.Mesh(T(new THREE.BoxGeometry(7.6, 6.2, 15.0)), stripedMarbleMat)).position.set(0, 3.1, 0);
  addSolid(duomo, new THREE.Mesh(T(new THREE.BoxGeometry(11.4, 3.6, 13.4)), stripedMarbleMat)).position.set(0, 1.8, -0.4);
  addSolid(duomo, new THREE.Mesh(T(new THREE.BoxGeometry(15.6, 5.6, 5.2)), stripedMarbleMat)).position.set(0, 2.8, -2.5);
  // Pitched terracotta roofs
  const naveRoof = addSolid(duomo, new THREE.Mesh(T(new THREE.CylinderGeometry(4.4, 4.4, 15.2, 3)), terraMat));
  naveRoof.rotation.x = Math.PI / 2;
  naveRoof.scale.set(1.0, 1.0, 0.48);
  naveRoof.position.set(0, 6.95, 0);
  const transRoof = addSolid(duomo, new THREE.Mesh(T(new THREE.CylinderGeometry(3.1, 3.1, 15.8, 3)), terraMat));
  transRoof.rotation.z = Math.PI / 2;
  transRoof.scale.set(0.48, 1.0, 1.0);
  transRoof.position.set(0, 6.3, -2.5);
  // Crossing drum + oval dome + lantern
  addSolid(duomo, new THREE.Mesh(T(new THREE.CylinderGeometry(2.1, 2.2, 2.2, 16)), marbleWhiteMat)).position.set(0, 7.6, -2.5);
  const duomoDome = addSolid(duomo, new THREE.Mesh(T(new THREE.SphereGeometry(2.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)), terraMat));
  duomoDome.scale.set(1, 1.35, 1.15);
  duomoDome.position.set(0, 8.65, -2.5);
  addSolid(duomo, new THREE.Mesh(T(new THREE.CylinderGeometry(0.32, 0.38, 1.3, 10)), marbleWhiteMat)).position.set(0, 11.7, -2.5);
  // Iconic 4-tier blind arcade west facade facing +z
  for (let tier = 0; tier < 4; tier++) {
    const fw = 7.4 - tier * 0.55;
    const fy = 1.4 + tier * 1.45;
    addSolid(duomo, new THREE.Mesh(T(new THREE.BoxGeometry(fw, 0.22, 0.35)), marbleWhiteMat)).position.set(0, fy + 0.55, 7.6);
    const cols = 7 - tier;
    for (let c = 0; c < cols; c++) {
      const cx = lerp(-fw * 0.42, fw * 0.42, cols > 1 ? c / (cols - 1) : 0.5);
      const col = new THREE.Mesh(T(new THREE.CylinderGeometry(0.09, 0.10, 1.1, 8)), marbleWhiteMat);
      col.position.set(cx, fy, 7.68);
      duomo.add(col);
    }
  }
  // Facade gable
  const gable = addSolid(duomo, new THREE.Mesh(T(new THREE.CylinderGeometry(3.2, 3.2, 0.4, 3)), marbleWhiteMat));
  gable.rotation.x = Math.PI / 2;
  gable.scale.set(1.0, 1.0, 0.45);
  gable.position.set(0, 7.3, 7.55);

  // ---------------- Round Baptistery at [-26, 0, -28] ----------------
  const bap = new THREE.Group();
  bap.position.set(-26, 0, -28);
  group.add(bap);
  addSolid(bap, new THREE.Mesh(T(new THREE.CylinderGeometry(5.2, 5.4, 5.2, 24)), stripedMarbleMat)).position.y = 2.6;
  addSolid(bap, new THREE.Mesh(T(new THREE.CylinderGeometry(4.6, 4.9, 3.2, 24)), marbleWhiteMat)).position.y = 6.8;
  // Blind arcade ring around Baptistery
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const pil = new THREE.Mesh(T(new THREE.CylinderGeometry(0.11, 0.12, 4.4, 8)), marbleWhiteMat);
    pil.position.set(Math.cos(a) * 5.35, 2.4, Math.sin(a) * 5.35);
    bap.add(pil);
    const gableTip = new THREE.Mesh(T(new THREE.ConeGeometry(0.45, 0.9, 4)), marbleWhiteMat);
    gableTip.position.set(Math.cos(a) * 4.8, 8.6, Math.sin(a) * 4.8);
    bap.add(gableTip);
  }
  const bapDome = addSolid(bap, new THREE.Mesh(T(new THREE.SphereGeometry(4.55, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)), terraMat));
  bapDome.scale.y = 1.15;
  bapDome.position.y = 8.35;
  const bapLeadCap = addSolid(bap, new THREE.Mesh(T(new THREE.ConeGeometry(2.3, 3.4, 16)), leadRoofMat));
  bapLeadCap.position.y = 12.8;

  // ---------------- Camposanto Marble Cloister Wall at [13, 0, -26] ----------------
  const campo = new THREE.Group();
  campo.position.set(13, 0, -26);
  campo.rotation.y = -0.14;
  group.add(campo);
  addSolid(campo, new THREE.Mesh(T(new THREE.BoxGeometry(19, 3.6, 3.2)), marbleWhiteMat)).position.y = 1.8;
  addSolid(campo, new THREE.Mesh(T(new THREE.BoxGeometry(19.4, 0.7, 3.6)), terraMat)).position.y = 3.9;
  for (let i = -8; i <= 8; i += 2) {
    const archPanel = new THREE.Mesh(T(new THREE.BoxGeometry(1.2, 2.5, 0.16)), marbleCreamMat);
    archPanel.position.set(i, 1.6, 1.62);
    campo.add(archPanel);
  }

  // ---------------- Medieval Crenellated City Wall & Gate Towers ----------------
  const wallMat = gloss({ base: '#ccb796', roughness: 0.52, clearcoat: 0.35 });
  const wallCount = 24;
  const wallR = 42.0;
  for (let i = 0; i < wallCount; i++) {
    const a = (i / wallCount) * Math.PI * 2;
    const wx = Math.cos(a) * wallR;
    const wz = Math.sin(a) * wallR;
    const seg = new THREE.Group();
    seg.position.set(wx, 0, wz);
    seg.rotation.y = Math.atan2(-wx, -wz);
    addSolid(seg, new THREE.Mesh(T(new THREE.BoxGeometry(11.4, 3.8, 1.3)), wallMat)).position.y = 1.9;
    // Crenellations (merlons)
    for (let m = -4.6; m <= 4.6; m += 1.53) {
      const merlon = new THREE.Mesh(T(new THREE.BoxGeometry(0.85, 0.75, 1.38)), wallMat);
      merlon.position.set(m, 4.15, 0);
      seg.add(merlon);
    }
    // Watchtower every 4th segment
    if (i % 4 === 0) {
      addSolid(seg, new THREE.Mesh(T(new THREE.BoxGeometry(3.4, 6.2, 3.4)), wallMat)).position.y = 3.1;
      addSolid(seg, new THREE.Mesh(T(new THREE.ConeGeometry(2.6, 1.8, 4)), terraMat)).position.y = 7.0;
      seg.children[seg.children.length - 1].rotation.y = Math.PI / 4;
    }
    group.add(seg);
  }

  // ---------------- Red-Roofed Tuscan Houses & Cypress Trees ----------------
  const stuccoMats = [
    gloss({ base: '#f2dfb8', roughness: 0.48, clearcoat: 0.3 }),
    gloss({ base: '#ebd09e', roughness: 0.48, clearcoat: 0.3 }),
    gloss({ base: '#e5b88a', roughness: 0.48, clearcoat: 0.3 }),
  ];
  const shutterMat = gloss({ base: '#346b3c', roughness: 0.45 });
  const houseRand = rng('pisa:houses');
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + 0.11;
    const r = 49 + (i % 3) * 4.5;
    const hx = Math.cos(a) * r;
    const hz = Math.sin(a) * r;
    const hw = 4.6 + houseRand() * 2.6;
    const hh = 3.6 + houseRand() * 2.4;
    const hd = 4.0 + houseRand() * 1.8;
    const hg = new THREE.Group();
    hg.position.set(hx, 0, hz);
    hg.rotation.y = Math.atan2(-hx, -hz);
    const body = new THREE.Mesh(T(new THREE.BoxGeometry(hw, hh, hd)), stuccoMats[i % stuccoMats.length]);
    body.position.y = hh * 0.5;
    hg.add(body);
    const roof = new THREE.Mesh(T(new THREE.ConeGeometry(Math.max(hw, hd) * 0.78, 1.9, 4)), terraMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = hh + 0.95;
    hg.add(roof);
    for (const sx of [-hw * 0.25, hw * 0.25]) {
      const win = new THREE.Mesh(T(new THREE.BoxGeometry(0.75, 0.95, 0.12)), shutterMat);
      win.position.set(sx, hh * 0.62, hd * 0.5 + 0.04);
      hg.add(win);
    }
    group.add(hg);
  }

  // Tuscan Cypresses (slender dark green cones) & Umbrella Pines around Piazza & beyond walls
  const cypressDarkMat = gloss({ base: '#275924', roughness: 0.48, clearcoat: 0.35 });
  const cypressMidMat = gloss({ base: '#33702b', roughness: 0.46, clearcoat: 0.35 });
  function makeCypress(x, z, scale = 1.0) {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    cg.scale.setScalar(scale);
    addSolid(cg, new THREE.Mesh(T(new THREE.CylinderGeometry(0.14, 0.20, 1.1, 8)), woodDarkMat)).position.y = 0.55;
    addSolid(cg, new THREE.Mesh(T(new THREE.ConeGeometry(0.68, 3.6, 10)), cypressDarkMat)).position.y = 2.6;
    addSolid(cg, new THREE.Mesh(T(new THREE.ConeGeometry(0.50, 2.8, 10)), cypressMidMat)).position.y = 3.9;
    group.add(cg);
  }
  function makeUmbrellaPine(x, z, scale = 1.0) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.scale.setScalar(scale);
    addSolid(pg, new THREE.Mesh(T(new THREE.CylinderGeometry(0.18, 0.28, 3.2, 8)), woodMat)).position.y = 1.6;
    const cap = addSolid(pg, new THREE.Mesh(T(new THREE.SphereGeometry(1.7, 14, 10)), greenMat));
    cap.scale.set(1.25, 0.52, 1.25);
    cap.position.y = 3.45;
    group.add(pg);
  }
  const treeSpots = [
    [-16, 14, 1.1], [-18, 4, 1.0], [-19, -8, 1.15], [-21, -18, 1.05],
    [15, 14, 1.1], [17, 4, 1.0], [18, -8, 1.15], [22, -16, 1.1],
    [-10, 26, 1.0], [10, 26, 1.0], [-14, 34, 1.1], [14, 34, 1.1],
    [-28, 16, 1.25], [28, 16, 1.25], [-30, -10, 1.2], [30, -10, 1.2],
  ];
  treeSpots.forEach(([x, z, s], idx) => {
    if (idx % 3 === 0) makeUmbrellaPine(x, z, s);
    else makeCypress(x, z, s);
  });

  // Marble benches & wrought-iron lamps flanking outer plaza (|x| >= 7.2 so central ray stays clear)
  const bulbMat = T(new THREE.MeshBasicMaterial({ color: 0xffe6a3, toneMapped: false }));
  for (const sx of [-1, 1]) {
    for (const pz of [14, 22]) {
      const bench = new THREE.Group();
      bench.position.set(sx * 7.6, 0, pz);
      bench.rotation.y = sx * Math.PI / 2;
      addSolid(bench, new THREE.Mesh(T(new THREE.BoxGeometry(1.8, 0.14, 0.56)), marbleCreamMat)).position.y = 0.45;
      for (const lx of [-0.65, 0.65]) {
        addSolid(bench, new THREE.Mesh(T(new THREE.BoxGeometry(0.24, 0.45, 0.48)), marbleCreamMat)).position.set(lx, 0.225, 0);
      }
      group.add(bench);
    }
    for (const lz of [11.5, 19.5, 27.5]) {
      const lamp = new THREE.Group();
      lamp.position.set(sx * 7.8, 0, lz);
      addSolid(lamp, new THREE.Mesh(T(new THREE.CylinderGeometry(0.06, 0.14, 2.7, 8)), ironMat)).position.y = 1.35;
      const g = new THREE.Mesh(T(new THREE.SphereGeometry(0.2, 10, 8)), bulbMat);
      g.position.y = 2.82;
      lamp.add(g);
      group.add(lamp);
    }
  }

  // ---------------- Era-Specific Piazza Dressing ----------------
  let midPlazaTourists = null;
  if (!isToday) {
    // 1200 era: Mason's timber workshop hut at [-8.8, 0, 4.8] (open on +z and +x)
    const hut = new THREE.Group();
    hut.position.set(-8.8, 0, 4.8);
    group.add(hut);
    addSolid(hut, new THREE.Mesh(T(new THREE.BoxGeometry(3.4, 0.16, 2.8)), woodDarkMat), false, true).position.y = 0.08;
    addSolid(hut, new THREE.Mesh(T(new THREE.BoxGeometry(3.4, 2.25, 0.16)), woodMat), false, true).position.set(0, 1.2, -1.32);
    addSolid(hut, new THREE.Mesh(T(new THREE.BoxGeometry(0.16, 2.25, 2.8)), woodMat), false, true).position.set(-1.62, 1.2, 0);
    addSolid(hut, new THREE.Mesh(T(new THREE.BoxGeometry(0.18, 2.25, 0.18)), woodDarkMat), false, true).position.set(1.62, 1.2, 1.32);
    const hutRoof = addSolid(hut, new THREE.Mesh(T(new THREE.BoxGeometry(3.8, 0.22, 3.2)), terraMat), false, true);
    hutRoof.position.set(0, 2.42, 0.05);
    hutRoof.rotation.x = 0.08;
    // Workbench, stone slab, wooden mallet
    addSolid(hut, new THREE.Mesh(T(new THREE.BoxGeometry(1.7, 0.72, 0.75)), woodDarkMat)).position.set(-0.2, 0.44, -0.5);
    addSolid(hut, new THREE.Mesh(T(new THREE.BoxGeometry(0.55, 0.26, 0.4)), marbleWhiteMat)).position.set(0.1, 0.93, -0.5);
    addSolid(hut, new THREE.Mesh(T(new THREE.BoxGeometry(0.12, 0.08, 0.32)), woodMat)).position.set(-0.45, 0.86, -0.45);
    const hutGlow = new THREE.PointLight(0xffd288, 3.8, 7.0, 1.4);
    hutGlow.position.set(0.2, 2.0, 0.3);
    hut.add(hutGlow);

    // Cut stone block stacks & wooden cart at +x
    const blockSpots = [[6.8, 5.2], [7.6, 5.8], [-5.8, -4.5]];
    for (const [bx, bz] of blockSpots) {
      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);
      addSolid(bg, new THREE.Mesh(T(new THREE.BoxGeometry(1.1, 0.55, 0.8)), marbleWhiteMat)).position.set(-0.3, 0.275, 0);
      addSolid(bg, new THREE.Mesh(T(new THREE.BoxGeometry(0.95, 0.55, 0.75)), marbleCreamMat)).position.set(0.75, 0.275, 0.15);
      addSolid(bg, new THREE.Mesh(T(new THREE.BoxGeometry(0.9, 0.52, 0.72)), marbleWhiteMat)).position.set(0.2, 0.81, 0.06);
      group.add(bg);
    }
    const cart = new THREE.Group();
    cart.position.set(5.8, 0, 8.2);
    cart.rotation.y = -0.35;
    group.add(cart);
    addSolid(cart, new THREE.Mesh(T(new THREE.BoxGeometry(2.1, 0.35, 1.25)), woodMat)).position.y = 0.55;
    addSolid(cart, new THREE.Mesh(T(new THREE.BoxGeometry(0.85, 0.45, 0.75)), marbleWhiteMat)).position.set(0.25, 0.92, 0);
    for (const [wx, wz] of [[-0.65, -0.68], [-0.65, 0.68], [0.65, -0.68], [0.65, 0.68]]) {
      const wheel = addSolid(cart, new THREE.Mesh(T(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 12)), woodDarkMat));
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.36, wz);
    }
  } else {
    // Today era: Souvenir stalls & bright tourist umbrellas
    const stallSpecs = [[-9.5, 7.5, 0.35, redMat], [9.2, 7.2, -0.35, blueMat]];
    for (const [sx, sz, rot, colMat] of stallSpecs) {
      const sg = new THREE.Group();
      sg.position.set(sx, 0, sz);
      sg.rotation.y = rot;
      group.add(sg);
      addSolid(sg, new THREE.Mesh(T(new THREE.BoxGeometry(2.6, 0.95, 1.2)), woodMat)).position.y = 0.475;
      for (const px of [-1.15, 1.15]) {
        addSolid(sg, new THREE.Mesh(T(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 6)), ironMat)).position.set(px, 1.15, -0.45);
      }
      const awning = addSolid(sg, new THREE.Mesh(T(new THREE.BoxGeometry(2.85, 0.14, 1.55)), colMat));
      awning.position.set(0, 2.32, 0.05);
      awning.rotation.x = 0.22;
      // Miniature souvenir towers on counter
      for (const mx of [-0.65, 0.0, 0.65]) {
        const mini = new THREE.Mesh(T(new THREE.CylinderGeometry(0.08, 0.11, 0.42, 10)), marbleWhiteMat);
        mini.position.set(mx, 1.15, 0.15);
        mini.rotation.z = -0.1;
        sg.add(mini);
      }
    }
    const umbSpecs = [
      [-4.4, -2.2, redMat], [5.2, -1.8, yellowMat],
      [4.1, 11.4, blueMat], [-6.8, 11.2, redMat],
      [-11.0, 2.0, blueMat], [11.0, 2.0, redMat],
      [-8.5, 16.5, yellowMat], [8.5, 16.5, blueMat],
    ];
    for (const [ux, uz, mat] of umbSpecs) {
      const ug = new THREE.Group();
      ug.position.set(ux, 0, uz);
      const pole = new THREE.Mesh(T(new THREE.CylinderGeometry(0.03, 0.03, 2.0, 6)), ironMat);
      pole.position.y = 1.0;
      ug.add(pole);
      const cone = addSolid(ug, new THREE.Mesh(T(new THREE.ConeGeometry(1.15, 0.42, 12)), mat), false, true);
      cone.position.y = 2.02;
      group.add(ug);
    }

    // Background toy tourists (plain Meshes) so Piazza feels lively in today shots
    const headWhiteMat = T(new THREE.MeshBasicMaterial({ color: 0xfbfaf5, toneMapped: false }));
    function makeBgTourist(parent, x, z, rotY, shirtMat, poseKind) {
      const tg = new THREE.Group();
      tg.position.set(x, 0.03, z);
      tg.rotation.y = rotY;
      const body = addSolid(tg, new THREE.Mesh(T(new THREE.CapsuleGeometry(0.16, 0.36, 4, 8)), shirtMat));
      body.position.y = 0.68;
      const head = new THREE.Mesh(T(new THREE.SphereGeometry(0.21, 12, 10)), headWhiteMat);
      head.position.y = 1.14;
      tg.add(head);
      const brim = new THREE.Mesh(T(new THREE.CylinderGeometry(0.32, 0.34, 0.04, 12)), yellowMat);
      brim.position.y = 1.32;
      tg.add(brim);
      const crown = new THREE.Mesh(T(new THREE.CylinderGeometry(0.18, 0.21, 0.14, 10)), yellowMat);
      crown.position.y = 1.40;
      tg.add(crown);
      for (const lx of [-0.10, 0.10]) {
        const leg = new THREE.Mesh(T(new THREE.CylinderGeometry(0.035, 0.035, 0.48, 6)), inkLineMat);
        leg.position.set(lx, 0.24, 0);
        tg.add(leg);
      }
      for (const sx of [-1, 1]) {
        const arm = new THREE.Mesh(T(new THREE.CylinderGeometry(0.032, 0.032, 0.44, 6)), inkLineMat);
        if (poseKind === 'push') {
          arm.position.set(sx * 0.24, 0.96, 0.06);
          arm.rotation.z = sx * 0.55;
        } else {
          arm.position.set(sx * 0.22, 0.80, 0.10);
          arm.rotation.z = sx * 0.35;
          arm.rotation.x = -0.6;
        }
        tg.add(arm);
      }
      parent.add(tg);
    }
    makeBgTourist(group, -4.2, -2.8, 0.2, redMat, 'push');
    makeBgTourist(group, 5.0, -2.4, -0.3, yellowMat, 'photo');
    makeBgTourist(group, 4.2, 11.8, -0.35, blueMat, 'push');
    makeBgTourist(group, -5.6, 11.6, 0.3, greenMat, 'push');

    midPlazaTourists = new THREE.Group();
    group.add(midPlazaTourists);
    makeBgTourist(midPlazaTourists, -0.8, 11.8, 0.15, yellowMat, 'push');
    makeBgTourist(midPlazaTourists, 0.6, 10.8, -0.15, redMat, 'photo');
  }

  // ---------------- PROPS ----------------

  // 1. TOWER (build {t,dur,from,to}, lean {t,dur,from,to}, curve {t}, ghostfall {t,dur}, hidden)
  const towerRoot = new THREE.Group();
  group.add(towerRoot);

  // Pivot at the +x (low) ground edge so the tower pivots cleanly and sinks into ground on +x
  const towerLeanPivot = new THREE.Group();
  towerLeanPivot.position.set(TOWER_R, 0, 0);
  towerRoot.add(towerLeanPivot);

  const towerLocal = new THREE.Group();
  towerLocal.position.set(-TOWER_R, 0, 0);
  towerLeanPivot.add(towerLocal);

  const storeyGroups = [];
  const curvePivots = []; // hierarchical pivots for storeys 4..7 (indices 0..3 correspond to storeys 4..7)

  // Helper: build one arcaded gallery (for storeys 1..6)
  function makeGalleryStorey(floorIdx) {
    const sg = new THREE.Group();
    const core = addSolid(sg, new THREE.Mesh(T(new THREE.CylinderGeometry(1.92, 1.94, GALLERY_H - 0.14, 24)), stripedMarbleMat));
    core.position.y = (GALLERY_H - 0.14) * 0.5;
    // Recessed dark arch windows on inner core
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + floorIdx * 0.2;
      const win = new THREE.Mesh(T(new THREE.BoxGeometry(0.28, 0.72, 0.12)), recessMat);
      win.position.set(Math.sin(a) * 1.92, GALLERY_H * 0.48, Math.cos(a) * 1.92);
      win.rotation.y = a;
      sg.add(win);
    }
    // 16 outer marble columns (plain Meshes, not InstancedMesh)
    for (let c = 0; c < 16; c++) {
      const a = (c / 16) * Math.PI * 2;
      const col = addSolid(sg, new THREE.Mesh(T(new THREE.CylinderGeometry(0.072, 0.085, GALLERY_H - 0.34, 8)), marbleWhiteMat));
      col.position.set(Math.cos(a) * 2.26, (GALLERY_H - 0.34) * 0.5 + 0.08, Math.sin(a) * 2.26);
    }
    // Top gallery cornice ring + inner wedge skirt so banana tilt never opens a gap
    const cornice = addSolid(sg, new THREE.Mesh(T(new THREE.CylinderGeometry(2.38, 2.34, 0.28, 24)), marbleCreamMat));
    cornice.position.y = GALLERY_H - 0.14;
    const baseSkirt = addSolid(sg, new THREE.Mesh(T(new THREE.CylinderGeometry(2.32, 2.32, 0.22, 24)), marbleCreamMat));
    baseSkirt.position.y = 0.06;
    return sg;
  }

  // Storey 0: Ground floor with deep buried stone footing + 15 blind arches + doorway
  const s0 = new THREE.Group();
  towerLocal.add(s0);
  // Buried foundation skirt (y = -1.76 .. 0) so high side never floats even at 12 deg and cutaway shows footing
  const footing = addSolid(s0, new THREE.Mesh(T(new THREE.CylinderGeometry(2.44, 2.54, 1.76, 24)), marbleDarkStripeMat));
  footing.position.y = -0.88;
  const gCore = addSolid(s0, new THREE.Mesh(T(new THREE.CylinderGeometry(2.36, 2.40, FLOOR0_H, 24)), stripedMarbleMat));
  gCore.position.y = FLOOR0_H * 0.5;
  for (let c = 0; c < 15; c++) {
    const a = (c / 15) * Math.PI * 2;
    const pil = addSolid(s0, new THREE.Mesh(T(new THREE.CylinderGeometry(0.095, 0.105, FLOOR0_H - 0.45, 8)), marbleWhiteMat));
    pil.position.set(Math.cos(a) * 2.38, (FLOOR0_H - 0.45) * 0.5, Math.sin(a) * 2.38);
    const archBlock = new THREE.Mesh(T(new THREE.TorusGeometry(0.24, 0.06, 6, 10, Math.PI)), marbleCreamMat);
    const am = a + Math.PI / 15;
    archBlock.position.set(Math.cos(am) * 2.35, FLOOR0_H - 0.65, Math.sin(am) * 2.35);
    archBlock.rotation.y = Math.atan2(Math.cos(am), Math.sin(am));
    s0.add(archBlock);
  }
  const doorway = new THREE.Mesh(T(new THREE.BoxGeometry(0.85, 1.65, 0.22)), recessMat);
  doorway.position.set(0, 0.85, 2.34);
  s0.add(doorway);
  const gCornice = addSolid(s0, new THREE.Mesh(T(new THREE.CylinderGeometry(2.46, 2.42, 0.30, 24)), marbleCreamMat));
  gCornice.position.y = FLOOR0_H - 0.15;
  storeyGroups.push(s0);

  // Storeys 1..3: Lower open arcaded galleries (straight axis)
  for (let i = 1; i <= 3; i++) {
    const g = makeGalleryStorey(i);
    g.position.y = FLOOR0_H + (i - 1) * GALLERY_H;
    towerLocal.add(g);
    storeyGroups.push(g);
  }

  // Storeys 4..7: Nested curve pivots so storeys 4..8 smoothly counter-angle back toward vertical
  let parentNode = towerLocal;
  let attachY = FLOOR0_H + 3 * GALLERY_H; // y = 9.4
  for (let i = 4; i <= 6; i++) {
    const cp = new THREE.Group();
    cp.position.set(0, attachY, 0);
    parentNode.add(cp);
    curvePivots.push(cp);
    const g = makeGalleryStorey(i);
    cp.add(g);
    storeyGroups.push(g);
    parentNode = cp;
    attachY = GALLERY_H;
  }

  // Storey 7: Smaller Bell Chamber (y = 15.4 .. 18.0) with 8 piers and 3 bronze bells
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, attachY, 0);
  parentNode.add(bellPivot);
  curvePivots.push(bellPivot);

  const s7 = new THREE.Group();
  bellPivot.add(s7);
  addSolid(s7, new THREE.Mesh(T(new THREE.CylinderGeometry(1.78, 2.15, 0.36, 20)), marbleCreamMat)).position.y = 0.18;
  addSolid(s7, new THREE.Mesh(T(new THREE.CylinderGeometry(1.42, 1.45, 1.75, 16)), recessMat)).position.y = 1.2;
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const pier = addSolid(s7, new THREE.Mesh(T(new THREE.BoxGeometry(0.32, 1.85, 0.32)), marbleWhiteMat));
    pier.position.set(Math.cos(a) * 1.56, 1.25, Math.sin(a) * 1.56);
    pier.rotation.y = -a;
  }
  // 3 visible bronze bells inside arches
  for (const bx of [-0.95, 0.0, 0.95]) {
    const bell = addSolid(s7, new THREE.Mesh(T(new THREE.CylinderGeometry(0.14, 0.28, 0.42, 10)), bronzeMat));
    bell.position.set(bx, 1.45, bx === 0 ? 1.50 : 1.15);
  }
  addSolid(s7, new THREE.Mesh(T(new THREE.CylinderGeometry(1.76, 1.72, 0.32, 20)), marbleWhiteMat)).position.y = 2.24;
  // Battlement cap + flagpole to exact 18.0 m
  for (let m = 0; m < 12; m++) {
    const a = (m / 12) * Math.PI * 2;
    const mer = new THREE.Mesh(T(new THREE.BoxGeometry(0.28, 0.24, 0.18)), marbleCreamMat);
    mer.position.set(Math.cos(a) * 1.62, 2.48, Math.sin(a) * 1.62);
    mer.rotation.y = -a;
    s7.add(mer);
  }
  const spirePole = new THREE.Mesh(T(new THREE.CylinderGeometry(0.03, 0.04, 1.15, 8)), goldMat);
  spirePole.position.y = 2.025; // top reaches 2.60 above bell chamber base -> 18.0 m total
  s7.add(spirePole);
  storeyGroups.push(s7);

  // Thin glowing guide line along the curved axis (placed just proud on +z face + spire top so bend reads)
  const curveGuideGroup = new THREE.Group();
  curveGuideGroup.visible = false;
  towerLocal.add(curveGuideGroup);
  const guideMat = T(new THREE.MeshBasicMaterial({ color: 0x3ee8ff, toneMapped: false }));
  const refLineMat = T(new THREE.MeshBasicMaterial({
    color: 0xffd85c, transparent: true, opacity: 0.72, toneMapped: false,
  }));
  // Straight reference axis along un-curved line (y = 0 .. 19.0)
  const straightRef = new THREE.Mesh(T(new THREE.CylinderGeometry(0.045, 0.045, 19.0, 8)), refLineMat);
  straightRef.position.set(0, 9.5, 2.62);
  curveGuideGroup.add(straightRef);
  // Curved axis segments tracking the banana bend from y = 0 .. 19.0
  const curveGuideSegs = [];
  const segPtsY = [0, 3.4, 5.4, 7.4, 9.4, 11.4, 13.4, 15.4, 19.0];
  for (let i = 0; i < segPtsY.length - 1; i++) {
    const segLen = segPtsY[i + 1] - segPtsY[i];
    const segMesh = new THREE.Mesh(T(new THREE.CylinderGeometry(0.075, 0.075, segLen, 8)), guideMat);
    curveGuideGroup.add(segMesh);
    curveGuideSegs.push(segMesh);
  }
  const bendNode = new THREE.Mesh(T(new THREE.SphereGeometry(0.22, 12, 10)), guideMat);
  bendNode.position.set(0, 9.4, 2.66);
  curveGuideGroup.add(bendNode);

  // Wooden scaffold ring around the current top storey while building
  const scaffoldRing = new THREE.Group();
  scaffoldRing.visible = false;
  towerLocal.add(scaffoldRing);
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const pole = addSolid(scaffoldRing, new THREE.Mesh(T(new THREE.CylinderGeometry(0.055, 0.06, 2.45, 6)), woodMat));
    pole.position.set(Math.cos(a) * 2.68, 0, Math.sin(a) * 2.68);
  }
  const plankRing = addSolid(scaffoldRing, new THREE.Mesh(T(new THREE.TorusGeometry(2.68, 0.14, 6, 24)), woodDarkMat));
  plankRing.rotation.x = Math.PI / 2;
  plankRing.position.y = -0.35;
  const upperLedger = addSolid(scaffoldRing, new THREE.Mesh(T(new THREE.TorusGeometry(2.68, 0.06, 6, 24)), woodMat));
  upperLedger.rotation.x = Math.PI / 2;
  upperLedger.position.y = 0.65;
  // Medieval wooden crane jib on scaffold
  const cranePost = addSolid(scaffoldRing, new THREE.Mesh(T(new THREE.BoxGeometry(0.16, 1.9, 0.16)), woodDarkMat));
  cranePost.position.set(2.4, 1.2, 0);
  const craneJib = addSolid(scaffoldRing, new THREE.Mesh(T(new THREE.BoxGeometry(2.2, 0.14, 0.14)), woodMat));
  craneJib.position.set(2.9, 2.05, 0);
  craneJib.rotation.z = 0.35;

  // Translucent Ghost Tower for `ghostfall` ("would have fallen over")
  const ghostPivot = new THREE.Group();
  ghostPivot.position.set(TOWER_R, 0, 0);
  ghostPivot.visible = false;
  towerRoot.add(ghostPivot);
  const ghostLocal = new THREE.Group();
  ghostLocal.position.set(-TOWER_R, 0, 0);
  ghostPivot.add(ghostLocal);
  const ghostMat = T(new THREE.MeshBasicMaterial({
    color: 0x62e2ff, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false,
  }));
  const ghostWarnMat = T(new THREE.MeshBasicMaterial({
    color: 0xff5247, transparent: true, opacity: 0.65, depthWrite: false, toneMapped: false,
  }));
  const ghostBase = new THREE.Mesh(T(new THREE.CylinderGeometry(2.38, 2.40, FLOOR0_H, 16)), ghostMat);
  ghostBase.position.y = FLOOR0_H * 0.5;
  ghostLocal.add(ghostBase);
  for (let f = 1; f <= 6; f++) {
    const gy = FLOOR0_H + (f - 0.5) * GALLERY_H;
    const fc = new THREE.Mesh(T(new THREE.CylinderGeometry(2.25, 2.25, GALLERY_H - 0.16, 16)), ghostMat);
    fc.position.y = gy;
    ghostLocal.add(fc);
    const fr = new THREE.Mesh(T(new THREE.TorusGeometry(2.34, 0.08, 6, 20)), ghostWarnMat);
    fr.rotation.x = Math.PI / 2;
    fr.position.y = gy + GALLERY_H * 0.42;
    ghostLocal.add(fr);
  }
  const gBell = new THREE.Mesh(T(new THREE.CylinderGeometry(1.65, 1.65, BELL_H, 14)), ghostMat);
  gBell.position.y = FLOOR0_H + 6 * GALLERY_H + BELL_H * 0.5;
  ghostLocal.add(gBell);

  function storeyBaseY(idx) {
    if (idx === 0) return 0;
    return FLOOR0_H + (idx - 1) * GALLERY_H;
  }

  towerRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) { towerRoot.visible = false; return; }
    towerRoot.visible = true;

    // 1. Storey count (`build`: 0..8)
    const b = last(raw, 'build', tRel) || first(raw, 'build');
    const storeyCount = b
      ? lerp(b.from ?? 0, b.to ?? 8, clamp((tRel - (b.t ?? 0)) / Math.max(0.05, b.dur ?? 1), 0, 1))
      : 8;

    for (let i = 0; i < 8; i++) {
      const sg = storeyGroups[i];
      const u = clamp(storeyCount - i, 0, 1);
      sg.visible = u > 0;
      if (u > 0 && u < 1) {
        const k = ease.outCubic(u);
        sg.scale.set(0.86 + 0.14 * k, Math.max(0.05, k), 0.86 + 0.14 * k);
      } else {
        sg.scale.set(1, 1, 1);
      }
    }

    // Scaffold ring tracks the top built storey whenever < 7.98 storeys
    const activeScaff = storeyCount > 0.15 && storeyCount < 7.98;
    scaffoldRing.visible = activeScaff;
    if (activeScaff) {
      const topIdx = Math.min(6, Math.max(0, Math.floor(storeyCount - 0.05)));
      const sy = storeyBaseY(topIdx) + (topIdx === 0 ? FLOOR0_H * 0.72 : GALLERY_H * 0.6);
      scaffoldRing.position.y = sy;
      craneJib.rotation.y = Math.sin(tRel * 1.3) * 0.25;
    }

    // 2. Lean angle (`lean`: real deg in film.json -> displayed angle = leanDeg * 2.2 toward +x)
    const ln = last(raw, 'lean', tRel) || first(raw, 'lean');
    const leanDeg = ln
      ? lerp(ln.from ?? 0, ln.to ?? 0, clamp((tRel - (ln.t ?? 0)) / Math.max(0.05, ln.dur ?? 1), 0, 1))
      : 0;
    const displayLeanDeg = leanDeg * LEAN_EXAGGERATION;
    const leanRad = (displayLeanDeg * Math.PI) / 180;
    towerLeanPivot.rotation.z = -leanRad;
    // Slight sink on the +x pivot so the low edge presses visibly into the ground/soil and never lifts
    towerLeanPivot.position.y = -0.35 * TOWER_R * Math.sin(leanRad);

    // 3. Banana curve (`curve {t, on}`): storeys 4..7 progressively re-angle back toward vertical;
    // glowing guide line hides when `on: false` or `noguide` so banana shape stays without the line
    const cv = last(raw, 'curve', tRel);
    const curveK = cv ? clamp((tRel - (cv.t ?? 0)) / 0.45, 0, 1) : 0;
    const stepRad = (CURVE_STEP_DEG * curveK * Math.PI) / 180;
    for (let j = 0; j < curvePivots.length; j++) {
      curvePivots[j].rotation.z = stepRad;
    }
    const showGuide = curveK > 0.05 && cv.on !== false && !last(raw, 'noguide', tRel);
    curveGuideGroup.visible = showGuide;
    if (curveGuideGroup.visible) {
      let cx = 0;
      let cy = 0;
      let ang = 0;
      for (let i = 0; i < curveGuideSegs.length; i++) {
        const y0 = segPtsY[i];
        const y1 = segPtsY[i + 1];
        const len = y1 - y0;
        if (i >= 4 && i <= 7) ang += stepRad;
        const dx = -Math.sin(ang) * len;
        const dy = Math.cos(ang) * len;
        const seg = curveGuideSegs[i];
        seg.position.set(cx + dx * 0.5, cy + dy * 0.5, 2.66);
        seg.rotation.z = ang;
        cx += dx;
        cy += dy;
      }
    }

    // 4. Ghostfall (`ghostfall {t, dur}`)
    const gf = last(raw, 'ghostfall', tRel);
    if (gf && tRel >= (gf.t ?? 0)) {
      ghostPivot.visible = true;
      const u = clamp((tRel - (gf.t ?? 0)) / Math.max(0.1, gf.dur ?? 1.5), 0, 1);
      const fallDeg = lerp(Math.max(displayLeanDeg, 1.5 * LEAN_EXAGGERATION), 82, u * u);
      ghostPivot.rotation.z = -(fallDeg * Math.PI) / 180;
      ghostMat.opacity = 0.45 * (1 - 0.35 * u);
      ghostWarnMat.opacity = 0.65 + 0.25 * Math.sin(tRel * 14);
    } else {
      ghostPivot.visible = false;
    }
  };
  props.tower = towerRoot;

  // 2. SOIL (show {t}, squash {t,dur}, dig {t,dur}, hidden)
  const soilRoot = new THREE.Group();
  group.add(soilRoot);

  // Seamless lawn + marble lid that fills [x in -8..8, z in 0..10.5] when cutaway is hidden
  const trenchLid = new THREE.Group();
  soilRoot.add(trenchLid);
  const lidLawn = new THREE.Mesh(T(new THREE.BoxGeometry(16.02, 1.4, 10.52)), lawnMat);
  lidLawn.position.set(0, -0.7, 5.25);
  lidLawn.receiveShadow = true;
  trenchLid.add(lidLawn);
  const lidCircle = new THREE.Mesh(T(new THREE.CylinderGeometry(5.6, 5.6, 0.04, 32, 1, false, -Math.PI * 0.5, Math.PI)), marblePathMat);
  lidCircle.position.set(0, 0.01, 0);
  lidCircle.receiveShadow = true;
  trenchLid.add(lidCircle);
  const lidWalk = new THREE.Mesh(T(new THREE.BoxGeometry(4.8, 0.04, 10.52)), marblePathMat);
  lidWalk.position.set(0, 0.01, 5.25);
  lidWalk.receiveShadow = true;
  trenchLid.add(lidWalk);

  // Cutaway pit & strata face (visible when `soil` is shown)
  const cutawayGroup = new THREE.Group();
  cutawayGroup.visible = false;
  soilRoot.add(cutawayGroup);

  const sandTex = canvasTex(256, 128, (g) => {
    g.fillStyle = '#e7c15a';
    g.fillRect(0, 0, 256, 128);
    const rr = rng('pisa:sand');
    for (let i = 0; i < 650; i++) {
      g.fillStyle = rr() > 0.5 ? 'rgba(255,244,195,0.45)' : 'rgba(170,122,42,0.35)';
      g.fillRect(rr() * 256, rr() * 128, 3, 2);
    }
  }, T, [2, 1]);
  const clayTex = canvasTex(256, 128, (g) => {
    g.fillStyle = '#7494b4';
    g.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 16) {
      g.fillStyle = y % 32 === 0 ? 'rgba(155,186,216,0.38)' : 'rgba(68,94,122,0.34)';
      g.fillRect(0, y, 256, 6);
    }
  }, T, [2, 1]);
  const sandMat = T(new THREE.MeshPhysicalMaterial({ map: sandTex, roughness: 0.55, clearcoat: 0.2 }));
  const clayLeftMat = T(new THREE.MeshPhysicalMaterial({ map: clayTex, roughness: 0.45, clearcoat: 0.35 }));
  const clayRightMat = T(new THREE.MeshPhysicalMaterial({ map: clayTex, roughness: 0.45, clearcoat: 0.35 }));
  const gravelBedMat = gloss({ base: '#9e6f3d', roughness: 0.6, clearcoat: 0.15 });
  const pitWallMat = gloss({ base: '#4a3524', roughness: 0.7, clearcoat: 0.1 });

  // Pit floor and side earth walls so cutaway looks like a solid diorama slice
  addSolid(cutawayGroup, new THREE.Mesh(T(new THREE.BoxGeometry(16.2, 0.4, 10.8)), pitWallMat), false, true).position.set(0, -5.3, 5.25);
  addSolid(cutawayGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.3, 5.2, 10.6)), pitWallMat), false, true).position.set(-8.05, -2.6, 5.25);
  addSolid(cutawayGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.3, 5.2, 10.6)), pitWallMat), false, true).position.set(8.05, -2.6, 5.25);
  addSolid(cutawayGroup, new THREE.Mesh(T(new THREE.BoxGeometry(16.2, 5.2, 0.3)), pitWallMat), false, true).position.set(0, -2.6, -1.6);

  // Left (-x, stable high side) strata: turf (-0.35..0), yellow sand (-1.85..-0.35), grey-blue clay (-3.85..-1.85)
  addSolid(cutawayGroup, new THREE.Mesh(T(new THREE.BoxGeometry(8.0, 0.35, 1.6)), grassBrightMat), false, true).position.set(-4.0, -0.175, -0.75);
  addSolid(cutawayGroup, new THREE.Mesh(T(new THREE.BoxGeometry(8.0, 1.5, 1.6)), sandMat), false, true).position.set(-4.0, -1.1, -0.75);
  const clayLeft = addSolid(cutawayGroup, new THREE.Mesh(T(new THREE.BoxGeometry(8.0, 2.0, 1.6)), clayLeftMat), false, true);
  clayLeft.position.set(-4.0, -2.85, -0.75);

  // Right (+x, sinking low side) clay + sand + turf riding on top of clay so no gap ever opens
  const clayRightPivot = new THREE.Group();
  clayRightPivot.position.set(4.0, -3.85, -0.75);
  cutawayGroup.add(clayRightPivot);
  const clayRight = addSolid(clayRightPivot, new THREE.Mesh(T(new THREE.BoxGeometry(8.0, 2.0, 1.65)), clayRightMat), false, true);
  clayRight.position.y = 1.0;

  const rightStrataTop = new THREE.Group();
  rightStrataTop.position.set(4.0, -1.85, -0.75);
  cutawayGroup.add(rightStrataTop);
  const sandRight = addSolid(rightStrataTop, new THREE.Mesh(T(new THREE.BoxGeometry(8.0, 1.5, 1.65)), sandMat), false, true);
  sandRight.position.y = 0.75;
  const turfRight = addSolid(rightStrataTop, new THREE.Mesh(T(new THREE.BoxGeometry(8.0, 0.35, 1.65)), grassBrightMat), false, true);
  turfRight.position.y = 1.675;
  for (const ry of [0.0, 1.5, 1.85]) {
    const rBar = new THREE.Mesh(T(new THREE.BoxGeometry(8.0, 0.06, 0.06)), inkLineMat);
    rBar.position.set(0, ry, 0.855);
    rightStrataTop.add(rBar);
  }

  // Lower gravel/bedrock bed (y = -5.1 .. -3.85)
  addSolid(cutawayGroup, new THREE.Mesh(T(new THREE.BoxGeometry(16.0, 1.25, 1.6)), gravelBedMat), false, true).position.set(0, -4.475, -0.75);

  // Selective ink cross-section borders on cutaway face (per _COMMON.md section 4)
  for (const iy of [-0.35, -1.85]) {
    const lBar = new THREE.Mesh(T(new THREE.BoxGeometry(8.0, 0.06, 0.05)), inkLineMat);
    lBar.position.set(-4.0, iy, 0.08);
    cutawayGroup.add(lBar);
  }
  for (const iy of [-3.85, -5.10]) {
    const bar = new THREE.Mesh(T(new THREE.BoxGeometry(16.0, 0.06, 0.05)), inkLineMat);
    bar.position.set(0, iy, 0.08);
    cutawayGroup.add(bar);
  }
  for (const ix of [-8.0, 8.0]) {
    const vbar = new THREE.Mesh(T(new THREE.BoxGeometry(0.06, 5.1, 0.05)), inkLineMat);
    vbar.position.set(ix, -2.55, 0.08);
    cutawayGroup.add(vbar);
  }
  // Compression indicator chevrons over +x sinking clay/sand during `squash`
  const squashArrows = new THREE.Group();
  squashArrows.visible = false;
  cutawayGroup.add(squashArrows);
  const arrowMat = T(new THREE.MeshBasicMaterial({ color: 0xffd147, toneMapped: false }));
  for (const ax of [1.4, 3.0, 4.6]) {
    const stem = new THREE.Mesh(T(new THREE.BoxGeometry(0.12, 0.65, 0.08)), arrowMat);
    stem.position.set(ax, 0.35, 0.16);
    squashArrows.add(stem);
    const tip = new THREE.Mesh(T(new THREE.ConeGeometry(0.24, 0.32, 4)), arrowMat);
    tip.rotation.z = Math.PI;
    tip.position.set(ax, -0.05, 0.16);
    squashArrows.add(tip);
  }

  // Inclined drill pipes, ground-edge rig deck & rising soil buckets on -x (high) side for `dig`
  const drillGroup = new THREE.Group();
  drillGroup.visible = false;
  cutawayGroup.add(drillGroup);
  const rigDeck = addSolid(drillGroup, new THREE.Mesh(T(new THREE.BoxGeometry(3.2, 0.16, 1.5)), woodDarkMat));
  rigDeck.position.set(-6.0, -0.02, 0.25);
  const drillEntries = [
    { top: [-5.4, 0.16, 0.25], bot: [-1.1, -2.35, 0.15], phase: 0.0 },
    { top: [-6.0, 0.16, 0.55], bot: [-1.7, -2.15, 0.40], phase: 0.33 },
    { top: [-4.8, 0.16, 0.85], bot: [-0.8, -2.45, 0.65], phase: 0.66 },
  ].map(({ top, bot, phase }) => {
    const pTop = new THREE.Vector3(...top);
    const pBot = new THREE.Vector3(...bot);
    const dir = pTop.clone().sub(pBot);
    const len = dir.length();
    const pipe = addSolid(drillGroup, new THREE.Mesh(T(new THREE.CylinderGeometry(0.11, 0.11, len, 10)), ironMat));
    pipe.position.copy(pBot).addScaledVector(dir, 0.5);
    pipe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    // Drill rig collar housing on platform
    const collar = addSolid(drillGroup, new THREE.Mesh(T(new THREE.BoxGeometry(0.42, 0.36, 0.42)), yellowMat));
    collar.position.set(top[0], 0.22, top[2]);
    // Bucket + soil clod riding along pipe
    const bucket = new THREE.Group();
    addSolid(bucket, new THREE.Mesh(T(new THREE.CylinderGeometry(0.24, 0.19, 0.36, 10)), redMat));
    const clod = new THREE.Mesh(T(new THREE.SphereGeometry(0.20, 8, 6)), sandMat);
    clod.position.y = 0.20;
    bucket.add(clod);
    drillGroup.add(bucket);
    return { pBot, pTop, phase, bucket };
  });
  // Spoil pile on turf next to drill rig on -x (pivoted at ground y=0)
  const spoilPile = new THREE.Group();
  spoilPile.position.set(-5.5, 0.0, -0.55);
  drillGroup.add(spoilPile);
  const spoilCone = addSolid(spoilPile, new THREE.Mesh(T(new THREE.ConeGeometry(0.85, 0.65, 12)), sandMat));
  spoilCone.position.y = 0.325;

  soilRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const sh = last(raw, 'show', tRel);
    const sq = last(raw, 'squash', tRel);
    const dg = last(raw, 'dig', tRel);
    const active = !isHidden(raw) && Boolean(sh || sq || dg);
    trenchLid.visible = !active;
    cutawayGroup.visible = active;
    if (midPlazaTourists) midPlazaTourists.visible = !active;
    if (!active) return;

    // Squash (+x clay packs down and darkens; sand & turf ride cleanly on top so sinking side is lower)
    if (sq) {
      const k = ease.inOutCubic(clamp((tRel - (sq.t ?? 0)) / Math.max(0.1, sq.dur ?? 2.0), 0, 1));
      const u = lerp(sq.from ?? 0, sq.to ?? 1, k);
      const clayScaleY = lerp(1.0, 0.55, u);
      const clayTopY = -3.85 + 2.0 * clayScaleY;
      clayRightPivot.scale.set(1 + 0.04 * u, clayScaleY, 1);
      clayRightMat.color.setHex(0xffffff).lerp(new THREE.Color(0x526b85), u);
      rightStrataTop.position.y = clayTopY;
      squashArrows.visible = k > 0.05 && k < 0.96 && (sq.to ?? 1) > (sq.from ?? 0);
      squashArrows.position.y = clayTopY + 0.8 - 0.18 * Math.sin(tRel * 8);
    } else {
      clayRightPivot.scale.set(1, 1, 1);
      clayRightMat.color.setHex(0xffffff);
      rightStrataTop.position.y = -1.85;
      squashArrows.visible = false;
    }

    // Dig (inclined pipes & rising soil buckets on -x)
    if (dg) {
      drillGroup.visible = true;
      const u = clamp((tRel - (dg.t ?? 0)) / Math.max(0.1, dg.dur ?? 2.2), 0, 1);
      drillEntries.forEach((d) => {
        const cyc = ((u * 2.5 + d.phase) % 1 + 1) % 1;
        d.bucket.position.lerpVectors(d.pBot, d.pTop, cyc);
        d.bucket.position.y += 0.25;
      });
      spoilPile.scale.setScalar(0.45 + 0.65 * u);
    } else {
      drillGroup.visible = false;
    }
  };
  props.soil = soilRoot;

  // 3. WAR (on {t, count, period}, off {t}, hidden)
  const warRoot = new THREE.Group();
  warRoot.visible = false;
  group.add(warRoot);

  function makeShieldTexture(kind) {
    return canvasTex(128, 160, (g) => {
      g.fillStyle = '#f8f4ea';
      g.fillRect(0, 0, 128, 160);
      if (kind === 'genoa') {
        g.fillStyle = '#d62828';
        g.fillRect(50, 0, 28, 160);
        g.fillRect(0, 62, 128, 28);
      } else if (kind === 'lucca') {
        g.fillStyle = '#f8f4ea';
        g.fillRect(0, 0, 128, 80);
        g.fillStyle = '#c92a2a';
        g.fillRect(0, 80, 128, 80);
        g.fillStyle = '#e8b84a';
        g.fillRect(56, 56, 16, 48);
        g.fillRect(40, 72, 48, 16);
      } else {
        // Florence: red Florentine lily (fleur-de-lis) on white
        g.fillStyle = '#c9242b';
        g.beginPath();
        g.moveTo(64, 20);
        g.quadraticCurveTo(84, 52, 68, 92);
        g.lineTo(60, 92);
        g.quadraticCurveTo(44, 52, 64, 20);
        g.fill();
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(64 + s * 8, 90);
          g.quadraticCurveTo(64 + s * 46, 54, 64 + s * 36, 98);
          g.quadraticCurveTo(64 + s * 22, 108, 64 + s * 8, 98);
          g.fill();
        }
        g.fillRect(36, 94, 56, 12);
        g.fillRect(56, 104, 16, 32);
      }
      g.strokeStyle = '#1b1612';
      g.lineWidth = 8;
      g.strokeRect(4, 4, 120, 152);
    }, T);
  }

  const bannerSpecs = [
    { kind: 'genoa', pos: [-3.6, 0, 5.2] },
    { kind: 'lucca', pos: [0.0, 0, 5.6] },
    { kind: 'florence', pos: [3.6, 0, 5.2] },
  ];
  const banners = bannerSpecs.map(({ kind, pos }) => {
    const bg = new THREE.Group();
    bg.position.set(...pos);
    addSolid(bg, new THREE.Mesh(T(new THREE.CylinderGeometry(0.06, 0.07, 4.2, 8)), woodDarkMat)).position.y = 2.1;
    addSolid(bg, new THREE.Mesh(T(new THREE.ConeGeometry(0.14, 0.36, 6)), goldMat)).position.y = 4.35;
    addSolid(bg, new THREE.Mesh(T(new THREE.BoxGeometry(1.75, 0.09, 0.09)), woodDarkMat)).position.set(0, 3.85, 0.08);
    const tex = makeShieldTexture(kind);
    const cloth = addSolid(bg, new THREE.Mesh(
      T(new THREE.BoxGeometry(1.55, 2.05, 0.08)),
      T(new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.4, clearcoat: 0.4 }))
    ));
    cloth.position.set(0, 2.75, 0.1);
    warRoot.add(bg);
    return bg;
  });

  // Toy catapults in midground
  const catapultSpots = [[-11, 0, -11, 0.3], [11, 0, -10, -0.35], [14, 0, 2, -1.2]];
  catapultSpots.forEach(([cx, cy, cz, rot]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.rotation.y = rot;
    addSolid(cg, new THREE.Mesh(T(new THREE.BoxGeometry(1.8, 0.32, 2.4)), woodDarkMat)).position.y = 0.16;
    addSolid(cg, new THREE.Mesh(T(new THREE.BoxGeometry(0.24, 1.5, 0.24)), woodMat)).position.set(-0.65, 0.9, 0);
    addSolid(cg, new THREE.Mesh(T(new THREE.BoxGeometry(0.24, 1.5, 0.24)), woodMat)).position.set(0.65, 0.9, 0);
    const arm = addSolid(cg, new THREE.Mesh(T(new THREE.BoxGeometry(0.22, 2.2, 0.22)), woodMat));
    arm.position.set(0, 1.35, -0.2);
    arm.rotation.x = 0.55;
    warRoot.add(cg);
  });

  // Horizon stone/fire flashes & plain-mesh smoke plumes
  const flashMat = T(new THREE.MeshBasicMaterial({ color: 0xffaa3b, transparent: true, opacity: 0.9, toneMapped: false }));
  const warFlashes = [[-14, 3.5, -24], [16, 4.0, -22], [0, 4.5, -34], [-22, 3.2, -16]].map(([fx, fy, fz]) => {
    const m = new THREE.Mesh(T(new THREE.SphereGeometry(1.5, 10, 8)), flashMat);
    m.position.set(fx, fy, fz);
    warRoot.add(m);
    return m;
  });
  const smokeMat = T(new THREE.MeshPhysicalMaterial({ color: 0x625f5c, roughness: 0.85, transparent: true, opacity: 0.72 }));
  const warSmokes = [];
  for (let i = 0; i < 8; i++) {
    const sx = (i - 3.5) * 4.5;
    const sz = -18 - (i % 3) * 6;
    const sm = new THREE.Mesh(T(new THREE.SphereGeometry(1.1, 10, 8)), smokeMat);
    sm.position.set(sx, 2.0, sz);
    warRoot.add(sm);
    warSmokes.push({ m: sm, sx, sz, phase: i * 0.23 });
  }

  warRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const on = last(raw, 'on', tRel);
    const off = last(raw, 'off', tRel);
    const active = !isHidden(raw) && Boolean(on) && (!off || (on.t ?? 0) >= (off.t ?? 0));
    warRoot.visible = active;
    if (!active) return;

    const dt = Math.max(0, tRel - (on.t ?? 0));
    const count = on.count ?? 3;
    const period = on.period ?? 0;
    banners.forEach((b, i) => {
      if (i >= count) {
        b.visible = false;
        return;
      }
      const bdt = dt - i * period;
      if (bdt < 0) {
        b.visible = false;
      } else {
        b.visible = true;
        const k = ease.outBack(clamp(bdt / 0.28, 0, 1));
        b.scale.set(k, k, k);
        b.rotation.z = 0.04 * Math.sin(tRel * 4.5 + i * 1.4);
      }
    });
    warFlashes.forEach((f, i) => {
      const cyc = ((dt * 1.3 + i * 0.31) % 1 + 1) % 1;
      const pulse = cyc < 0.22 ? Math.sin((cyc / 0.22) * Math.PI) : 0;
      f.visible = pulse > 0.05;
      f.scale.setScalar(0.5 + 1.1 * pulse);
    });
    warSmokes.forEach((s) => {
      const u = ((dt * 0.38 + s.phase) % 1 + 1) % 1;
      s.m.position.set(s.sx + Math.sin(tRel * 1.5 + s.phase * 6) * 0.6, 1.5 + u * 7.5, s.sz);
      s.m.scale.setScalar(0.7 + u * 1.5);
    });
  };
  props.war = warRoot;

  // 4. GRASS (grow {t, dur}, hidden) - weeds & vines over 3-storey stub & scaffold + 2 pigeons
  const grassRoot = new THREE.Group();
  grassRoot.visible = false;
  group.add(grassRoot);
  const grassItems = [];
  const gRand = rng('pisa:grass');
  // Base tufts around tower foot (radius 2.45..3.6)
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + gRand() * 0.2;
    const r = 2.45 + gRand() * 1.1;
    const tuft = new THREE.Group();
    tuft.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(T(new THREE.ConeGeometry(0.14, 0.65 + gRand() * 0.45, 5)), b % 2 ? greenMat : grassBrightMat);
      blade.position.set((b - 1) * 0.12, 0.3, 0);
      blade.rotation.z = (b - 1) * 0.28;
      tuft.add(blade);
    }
    grassRoot.add(tuft);
    grassItems.push({ obj: tuft, order: (i / 26) * 0.45 });
  }
  // Climbing vines & moss clumps on lower 3 storeys + scaffold
  for (let v = 0; v < 22; v++) {
    const a = (v / 22) * Math.PI * 2 + 0.15;
    const vy = 0.6 + gRand() * 6.8;
    const vr = vy < FLOOR0_H ? 2.42 : 2.34;
    const clump = new THREE.Mesh(T(new THREE.DodecahedronGeometry(0.32 + gRand() * 0.22, 0)), v % 2 ? grassBrightMat : greenMat);
    clump.position.set(Math.cos(a) * vr, vy, Math.sin(a) * vr);
    clump.scale.set(1.2, 0.75, 1.2);
    grassRoot.add(clump);
    grassItems.push({ obj: clump, order: 0.25 + (vy / 7.4) * 0.55 });
  }
  // 2 toy pigeons perched on the 3rd-storey cornice & scaffold
  const pigeonMat = gloss({ base: '#96a6b8', roughness: 0.4 });
  const beakMat = yellowMat;
  const pigeons = [
    { pos: [1.65, 7.55, 1.65], rot: -0.4 },
    { pos: [-1.45, 7.55, 1.85], rot: 0.5 },
  ].map(({ pos, rot }) => {
    const pg = new THREE.Group();
    pg.position.set(...pos);
    pg.rotation.y = rot;
    addSolid(pg, new THREE.Mesh(T(new THREE.SphereGeometry(0.22, 10, 8)), pigeonMat)).scale.set(0.9, 0.85, 1.35);
    const head = addSolid(pg, new THREE.Mesh(T(new THREE.SphereGeometry(0.12, 8, 8)), pigeonMat));
    head.position.set(0, 0.2, 0.18);
    const beak = new THREE.Mesh(T(new THREE.ConeGeometry(0.04, 0.12, 6)), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.19, 0.30);
    pg.add(beak);
    grassRoot.add(pg);
    grassItems.push({ obj: pg, order: 0.72 });
    return { pg, head };
  });

  grassRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const g = last(raw, 'grow', tRel);
    if (isHidden(raw) || !g) { grassRoot.visible = false; return; }
    grassRoot.visible = true;
    const u = clamp((tRel - (g.t ?? 0)) / Math.max(0.1, g.dur ?? 1.5), 0, 1);
    grassItems.forEach((item) => {
      const k = ease.outBack(clamp((u - item.order * 0.65) / 0.35, 0, 1));
      item.obj.visible = k > 0.01;
      item.obj.scale.setScalar(Math.max(0.01, k));
    });
    pigeons.forEach((p, idx) => {
      p.head.position.z = 0.18 + 0.04 * Math.sin(tRel * 6.5 + idx * 2.1);
    });
  };
  props.grass = grassRoot;

  // 5. FENCE (show {t}, hidden) - red-white barriers & closed barrier gate (no text)
  const fenceRoot = new THREE.Group();
  fenceRoot.visible = false;
  group.add(fenceRoot);
  const stripeBarrierTex = canvasTex(128, 32, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#f6f3eb' : '#d62828';
      g.fillRect(i * 16, 0, 16, 32);
    }
  }, T);
  const barrierMat = T(new THREE.MeshPhysicalMaterial({ map: stripeBarrierTex, roughness: 0.35, clearcoat: 0.5 }));
  const beaconMat = T(new THREE.MeshBasicMaterial({ color: 0xff3b2f, toneMapped: false }));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.16;
    const bx = Math.cos(a) * 4.25;
    const bz = Math.sin(a) * 4.25;
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = Math.atan2(bx, bz);
    addSolid(bg, new THREE.Mesh(T(new THREE.BoxGeometry(2.15, 0.34, 0.12)), barrierMat)).position.y = 0.72;
    for (const lx of [-0.85, 0.85]) {
      addSolid(bg, new THREE.Mesh(T(new THREE.BoxGeometry(0.12, 0.92, 0.14)), ironMat)).position.set(lx, 0.46, 0);
    }
    fenceRoot.add(bg);
  }
  // Front closed barrier gate at z = +4.45
  const gate = new THREE.Group();
  gate.position.set(0, 0, 4.45);
  fenceRoot.add(gate);
  addSolid(gate, new THREE.Mesh(T(new THREE.BoxGeometry(3.8, 0.24, 0.14)), barrierMat)).position.y = 0.92;
  for (const gx of [-1.75, 1.75]) {
    addSolid(gate, new THREE.Mesh(T(new THREE.CylinderGeometry(0.1, 0.13, 1.05, 8)), redMat)).position.set(gx, 0.525, 0);
    const cap = new THREE.Mesh(T(new THREE.SphereGeometry(0.12, 8, 8)), beaconMat);
    cap.position.set(gx, 1.12, 0);
    gate.add(cap);
  }

  fenceRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const s = last(raw, 'show', tRel);
    if (isHidden(raw) || !s) { fenceRoot.visible = false; return; }
    fenceRoot.visible = true;
    const k = ease.outBack(clamp((tRel - (s.t ?? 0)) / 0.3, 0, 1));
    fenceRoot.scale.set(1, Math.max(0.01, k), 1);
  };
  props.fence = fenceRoot;

  // 6. WEIGHTS (show {t}, hidden) - lead ingots stacked on high-side (-x) foot
  const weightsRoot = new THREE.Group();
  weightsRoot.position.set(-2.95, 0, 0);
  weightsRoot.visible = false;
  group.add(weightsRoot);
  const leadMat = gloss({ base: '#4e5864', metal: 0.75, roughness: 0.35 });
  addSolid(weightsRoot, new THREE.Mesh(T(new THREE.BoxGeometry(1.4, 0.16, 2.2)), marbleCreamMat)).position.y = 0.08;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      for (let tier = 0; tier < 2; tier++) {
        const ingot = addSolid(weightsRoot, new THREE.Mesh(T(new THREE.BoxGeometry(0.36, 0.20, 0.58)), leadMat));
        ingot.position.set((row - 1) * 0.40, 0.26 + tier * 0.22, (col - 1) * 0.64);
      }
    }
  }
  weightsRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const s = last(raw, 'show', tRel);
    if (isHidden(raw) || !s) { weightsRoot.visible = false; return; }
    weightsRoot.visible = true;
    const k = ease.outBack(clamp((tRel - (s.t ?? 0)) / 0.3, 0, 1));
    weightsRoot.scale.setScalar(Math.max(0.01, k));
  };
  props.weights = weightsRoot;

  // ---------------- Anchors ----------------
  const anchors = {
    'tower.base': [0, 0.03, 0],
    'mason.hut': [-6.8, 0.03, 6.2],
    'plaza.front': [-1.8, 0.03, 7.2],
    'plaza.left': [-4.8, 0.03, 6.0],
    'plaza.right': [4.5, 0.03, 6.2],
    'plaza.high': [-7.0, 0.03, -0.35],
    'plaza.tourist': [2.16, 0.03, 17.2],
    'plaza.wide': [3.5, 0.03, 11.5],
  };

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
