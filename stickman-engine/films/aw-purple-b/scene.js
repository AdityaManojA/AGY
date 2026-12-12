// Hollow Purple (slug: aw-purple-b, Style B cel-shaded anime): 13-beat meme short driven by cues.json.
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import { THREE, W_, H, FPS, clamp01, smooth, lerp, lerp3, idle, rbox, gradientBg, resetPose, sign, plankTex } from '../party-town/lib.js';
import * as T from '../push-town/street.js';
import { avatar, hair as animeHair, toonify } from '../aw-wheel/anime.js';
import { makeGojo, makeOrb, makeMosquito } from './gojo.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = './films/aw-purple-b/';
const HEAD = 4.74 * 1.15; // Gojo's eye-level height in world space (~5.45)
const OFF = (c) => c.root.position.set(0, -200, 0);
const rnd = (k) => { const x = Math.sin(k * 91.7) * 43758.5453; return x - Math.floor(x); };

let CUES, B;

// ---------- helpers ----------
function student(shirt, pants, hcol, hkind = 'short', stripe = '#F8C34A') {
  const c = avatar({ shirt, pants, shoe: '#161820', stripe });
  animeHair(c, hcol, hkind);
  return c;
}
function resetC(c, face = 'smile') {
  resetPose(c);
  c.root.visible = true;
  c.root.scale.setScalar(c.baseScale ?? 1);
  c.root.rotation.set(0, 0, 0);
  c.setFace(face);
  OFF(c);
}
const put = (c, x, z, yaw = 0, y = 0) => {
  c.root.position.set(x, y, z);
  c.root.rotation.set(0, yaw, 0);
};
function walk(c, ph, amp = 0.6) {
  const a = Math.sin(ph) * amp;
  c.legL.rotation.x = a;
  c.legR.rotation.x = -a;
  c.armL.rotation.x = -a * 0.7;
  c.armR.rotation.x = a * 0.7;
  c.pelvis.position.y = 2 + 0.16 * Math.abs(Math.cos(ph));
}

function makeTrashCan() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.58, 1.5, 16),
    new THREE.MeshStandardMaterial({ color: '#6F7785', roughness: 0.45 }),
  );
  body.position.y = 0.75;
  body.castShadow = true;
  g.add(body);
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7, 0.7, 0.16, 16),
    new THREE.MeshStandardMaterial({ color: '#8A93A2', roughness: 0.4 }),
  );
  lid.position.y = 1.56;
  g.add(lid);
  return g;
}

function makeBicycle() {
  const g = new THREE.Group();
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#1F232B', roughness: 0.8 });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#D9434E', roughness: 0.4 });
  for (const wx of [-0.95, 0.95]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 8, 24), wheelMat);
    w.position.set(wx, 0.6, 0);
    g.add(w);
  }
  const bar = rbox(1.5, 0.1, 0.1, '#D9434E');
  bar.position.set(0, 1.0, 0);
  g.add(bar);
  const stem = rbox(0.1, 0.9, 0.1, '#D9434E');
  stem.position.set(0.65, 1.1, 0);
  stem.rotation.z = 0.25;
  g.add(stem);
  const handle = rbox(0.12, 0.1, 0.8, '#22262E');
  handle.position.set(0.55, 1.55, 0);
  g.add(handle);
  const seat = rbox(0.35, 0.1, 0.22, '#22262E');
  seat.position.set(-0.35, 1.28, 0);
  g.add(seat);
  return g;
}

function makeBeam() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 1.0, 120, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.7, 0.65, 2.6),
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  core.rotation.x = Math.PI / 2;
  core.position.z = -60;
  g.add(core);

  const outer = new THREE.Mesh(
    new THREE.CylinderGeometry(1.35, 2.2, 120, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.95, 0.18, 1.85),
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  outer.rotation.x = Math.PI / 2;
  outer.position.z = -60;
  g.add(outer);

  const rings = Array.from({ length: 6 }, () => {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.2, 8, 36),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.4, 0.45, 2.4),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    g.add(r);
    return r;
  });

  g.set = (t, lt) => {
    const s = smooth(clamp01(lt / 0.22));
    g.visible = s > 0.001;
    core.scale.set(s, 1, s);
    outer.scale.set(s * (1 + 0.08 * Math.sin(t * 45)), 1, s * (1 + 0.08 * Math.cos(t * 45)));
    rings.forEach((r, i) => {
      const k = (lt * 2.8 + i * 0.16) % 1;
      r.position.z = -4 - k * 88;
      r.scale.setScalar((1.2 + k * 1.4) * s);
      r.material.opacity = 0.85 * (1 - k);
    });
  };
  g.visible = false;
  return g;
}

function makeCityBackdrop(s, ruined = false) {
  // Street at z = -24, buildings along z = -36, and big layered hill at z = -72
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 14),
    new THREE.MeshStandardMaterial({ color: '#384052', roughness: 0.95 }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, ruined ? 1.42 : 0.03, -24);
  s.add(road);

  // Side buildings left & right of centerline (center x = -7..7 is erased in ruins!)
  const bCols = ['#7A8DAE', '#98849C', '#6A809C', '#A68D7A', '#6D8D9C'];
  const centerBlds = [];
  for (let i = -5; i <= 5; i++) {
    const bx = i * 14;
    const isCenter = Math.abs(bx) < 8;
    if (ruined && isCenter) continue;
    const h = 14 + ((Math.abs(i) * 7) % 10);
    const b = rbox(11, h, 9, bCols[Math.abs(i) % bCols.length]);
    b.position.set(bx, h / 2 + (ruined ? 1.4 : 0), -36);
    s.add(b);
    if (isCenter) centerBlds.push(b);
    for (const wy of [4, 8, 12]) {
      if (wy > h - 2) continue;
      for (const wx of [-2.8, 2.8]) {
        const w = new THREE.Mesh(
          new THREE.PlaneGeometry(1.8, 2.0),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.1, 0.6), toneMapped: false }),
        );
        w.position.set(bx + wx, wy + (ruined ? 1.4 : 0), -31.4);
        s.add(w);
        if (isCenter) centerBlds.push(w);
      }
    }
  }

  // Big anime hill behind the street (z = -72)
  const hillParts = [];
  const hillCenter = [];
  const addHill = (x, y, z, r, sx, sy, sz, col, isCenter) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(r, 24, 16),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }),
    );
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    s.add(m);
    hillParts.push(m);
    if (isCenter) hillCenter.push(m);
  };
  addHill(-42, 0, -76, 28, 1.5, 0.9, 0.8, '#385D60', false);
  addHill(42, 0, -76, 28, 1.5, 0.9, 0.8, '#385D60', false);
  addHill(-18, 0, -72, 16, 1.1, 1.1, 0.8, '#497476', false);
  addHill(18, 0, -72, 16, 1.1, 1.1, 0.8, '#497476', false);
  if (!ruined) {
    addHill(0, 2, -70, 15, 1.2, 1.15, 0.85, '#58888A', true);
  }
  return { centerBlds, hillCenter };
}

// ---------- sets ----------
let S;
function buildStreetSet() {
  const s = T.buildTown();
  s.scene.background = gradientBg('#050816', '#1B2448');
  s.hemi.intensity = 0.55;
  s.key.intensity = 0.72;
  s.key.color.set('#8FA8FF');

  // Add extra warm streetlamps along the front sidewalks so night reflections pop
  for (const x of [-20, -6, 8, 22]) {
    for (const sz of [-7.8, 7.8]) {
      const pole = rbox(0.28, 7.5, 0.28, '#252A36');
      pole.position.set(x, 3.75, sz);
      s.scene.add(pole);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 12, 8),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.98, 0.65), toneMapped: false }),
      );
      bulb.position.set(x, 7.6, sz);
      s.scene.add(bulb);
    }
    const pl = new THREE.PointLight('#FFC97A', 3.0, 22, 1.4);
    pl.position.set(x, 8.2, 0);
    s.scene.add(pl);
  }

  // Opposite-side buildings (+z) placed far enough back (+z=30) so cameras never clip inside them
  const oCols = ['#7C95B4', '#A68E7E', '#839E8C'];
  for (let i = -3; i <= 3; i++) {
    const b = rbox(16, 14 + (Math.abs(i) % 3) * 4, 10, oCols[Math.abs(i) % 3]);
    b.position.set(i * 22, 7, 30);
    s.scene.add(b);
  }

  const gojo = makeGojo();
  s.scene.add(gojo.root);

  const STU = [
    ['#1E2742', '#151B30', '#1E1A22', 'short'],
    ['#1E2742', '#151B30', '#8A3E46', 'long'],
    ['#1E2742', '#151B30', '#4A3828', 'spiky'],
    ['#1E2742', '#151B30', '#D4A85C', 'long'],
    ['#1E2742', '#151B30', '#2D3A4A', 'short'],
    ['#1E2742', '#151B30', '#6A4C82', 'long'],
  ];
  const students = STU.map(([sh, pa, hc, hk]) => {
    const c = student(sh, pa, hc, hk);
    s.scene.add(c.root);
    return c;
  });

  // Props for Beat 3 (Blue): 4 trash cans + trash bags + bicycle
  const cans = Array.from({ length: 4 }, () => {
    const m = makeTrashCan();
    s.scene.add(m);
    return m;
  });
  const bags = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#1A1C22', roughness: 0.7 }),
    );
    m.scale.set(1.1, 0.85, 1.0);
    s.scene.add(m);
    return m;
  });
  const bike = makeBicycle();
  s.scene.add(bike);

  // Orbs + lights + shockwave ring + dust for Beats 3-5
  const blue = makeOrb('blue');
  const red = makeOrb('red');
  const purple = makeOrb('purple');
  s.scene.add(blue, red, purple);

  const orbLight = new THREE.PointLight('#3FC8FF', 0, 28, 1.2);
  s.scene.add(orbLight);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.032, 8, 48),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 0.4, 0.35), transparent: true, toneMapped: false }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.visible = false;
  s.scene.add(ring);

  const dust = Array.from({ length: 14 }, () => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#B0A5A0', transparent: true, opacity: 0.6, depthWrite: false }),
    );
    m.visible = false;
    s.scene.add(m);
    return m;
  });

  s.gojo = gojo;
  s.students = students;
  s.cans = cans;
  s.bags = bags;
  s.bike = bike;
  s.blue = blue;
  s.red = red;
  s.purple = purple;
  s.orbLight = orbLight;
  s.ring = ring;
  s.dust = dust;
  return s;
}

function buildDormSet() {
  const s = new THREE.Scene();
  s.background = gradientBg('#040714', '#162040');
  const hemi = new THREE.HemisphereLight('#88A2E8', '#1C1B28', 0.65);
  s.add(hemi);
  const key = new THREE.DirectionalLight('#FFE4CC', 0.85);
  key.position.set(6, 12, 10);
  key.castShadow = true;
  s.add(key, key.target);

  const lamp = new THREE.PointLight('#FFC078', 8, 20, 1.4);
  lamp.position.set(-4.5, 5.5, 2.5);
  s.add(lamp);

  const auraLight = new THREE.PointLight('#55D0FF', 0, 20, 1.4);
  auraLight.position.set(0, 6.2, -1.5);
  s.add(auraLight);

  const orbLightL = new THREE.PointLight('#3FC8FF', 0, 16, 1.4);
  const orbLightR = new THREE.PointLight('#FF3B30', 0, 16, 1.4);
  s.add(orbLightL, orbLightR);

  // Exterior moon/city fill so street & hill read clearly when dorm wall shatters in Beat 10
  const extMoon = new THREE.DirectionalLight('#9EB6FF', 0.95);
  extMoon.position.set(-18, 26, -12);
  s.add(extMoon, extMoon.target);
  extMoon.target.position.set(0, 4, -50);

  // Exterior ground + city + hill along -z (visible through window & when wall is erased in Beat 10)
  const extGround = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 140),
    new THREE.MeshStandardMaterial({ color: '#223036', roughness: 0.95 }),
  );
  extGround.rotation.x = -Math.PI / 2;
  extGround.position.set(0, -0.02, -60);
  s.add(extGround);
  const backdrop = makeCityBackdrop(s, false);

  // Dorm floor
  const ft = plankTex('#7A5638', 'rgba(30,15,5,0.45)', 10);
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
  ft.repeat.set(2, 2);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshStandardMaterial({ map: ft, roughness: 0.8 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 3);
  floor.receiveShadow = true;
  s.add(floor);

  const rug = rbox(8.5, 0.08, 7.0, '#3C4660', { radius: 0.02 });
  rug.position.set(0.5, 0.04, 2.5);
  s.add(rug);

  // Side walls
  const wallL = rbox(0.5, 11, 18, '#2C344A');
  wallL.position.set(-9, 5.5, 3);
  s.add(wallL);
  const wallR = rbox(0.5, 11, 18, '#2C344A');
  wallR.position.set(9, 5.5, 3);
  s.add(wallR);

  // Back wall (z = -6): side pillars stay; center wall blocks shatter in Beat 10!
  const backL = rbox(4.5, 11, 0.5, '#343D54');
  backL.position.set(-6.75, 5.5, -6);
  s.add(backL);
  const backR = rbox(4.5, 11, 0.5, '#343D54');
  backR.position.set(6.75, 5.5, -6);
  s.add(backR);

  const breakWall = new THREE.Group();
  const bwBot = rbox(9.0, 3.6, 0.5, '#343D54');
  bwBot.position.set(0, 1.8, -6);
  breakWall.add(bwBot);
  const bwTop = rbox(9.0, 2.6, 0.5, '#343D54');
  bwTop.position.set(0, 9.7, -6);
  breakWall.add(bwTop);
  for (const wx of [-3.3, 3.3]) {
    const p = rbox(2.4, 4.8, 0.5, '#343D54');
    p.position.set(wx, 6.0, -6);
    breakWall.add(p);
  }
  const winFrame = [
    [4.6, 0.25, 0, 8.4],
    [4.6, 0.25, 0, 3.6],
    [0.25, 4.8, -2.2, 6.0],
    [0.25, 4.8, 2.2, 6.0],
    [0.15, 4.8, 0, 6.0],
  ];
  for (const [w, h, x, y] of winFrame) {
    const wf = rbox(w, h, 0.56, '#7C879E');
    wf.position.set(x, y, -6);
    breakWall.add(wf);
  }
  s.add(breakWall);

  // Bed at x = -5.2, z = 1.5 (pillow at z = -0.7)
  const bedFrame = rbox(4.6, 1.2, 7.6, '#4A3628');
  bedFrame.position.set(-5.2, 0.6, 1.6);
  s.add(bedFrame);
  const mattress = rbox(4.2, 0.7, 7.2, '#E8EDF5');
  mattress.position.set(-5.2, 1.5, 1.6);
  s.add(mattress);
  const blanket = rbox(4.35, 0.45, 4.8, '#233252');
  blanket.position.set(-5.2, 1.95, 2.8);
  s.add(blanket);
  const pillow = rbox(3.0, 0.55, 1.5, '#FFFFFF', { radius: 0.2 });
  pillow.position.set(-5.2, 2.05, -1.0);
  s.add(pillow);

  // Nightstand + desk on right
  const stand = rbox(1.6, 2.0, 1.6, '#5A4232');
  stand.position.set(-2.0, 1.0, -1.0);
  s.add(stand);
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.6, 0.8, 12),
    new THREE.MeshStandardMaterial({ color: '#FFE09E', emissive: '#FFAA44', emissiveIntensity: 0.5 }),
  );
  shade.position.set(-2.0, 2.6, -1.0);
  s.add(shade);

  const desk = rbox(2.4, 0.3, 5.2, '#6B4F3B');
  desk.position.set(7.4, 2.8, 1.0);
  s.add(desk);
  const poster = sign([['JUJUTSU', 64, '#F8F30C', 64], ['HIGH', 56, '#FCFFFF', 150]], 2.6, 2.2, {
    w: 320,
    h: 240,
    bg: '#161B2E',
    border: '#7C4DFF',
  });
  poster.rotation.y = -Math.PI / 2;
  poster.position.set(8.7, 6.4, 1.0);
  s.add(poster);

  const gojo = makeGojo();
  s.add(gojo.root);

  const mosq = makeMosquito();
  s.add(mosq);

  const blue = makeOrb('blue');
  const red = makeOrb('red');
  const purple = makeOrb('purple');
  s.add(blue, red, purple);

  const beam = makeBeam();
  s.add(beam);

  // Slap burst ring + rising spirit motes (Beat 8) + flying debris chunks (Beat 10)
  const slapRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.54, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.95, 1.0), side: THREE.DoubleSide, transparent: true, toneMapped: false }),
  );
  slapRing.visible = false;
  s.add(slapRing);

  const motes = Array.from({ length: 24 }, () => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 2.2, 2.8), transparent: true, toneMapped: false }),
    );
    m.visible = false;
    s.add(m);
    return m;
  });

  const chunks = Array.from({ length: 28 }, (_, i) => {
    const m = rbox(1.1 + (i % 3) * 0.4, 0.9, 0.9, i % 2 ? '#343D54' : '#5D708A');
    m.visible = false;
    s.add(m);
    return m;
  });

  return {
    scene: s,
    hemi,
    key,
    lamp,
    auraLight,
    orbLightL,
    orbLightR,
    gojo,
    mosq,
    blue,
    red,
    purple,
    beam,
    slapRing,
    motes,
    chunks,
    breakWall,
    backdrop,
  };
}

function buildRuinsSet() {
  const s = new THREE.Scene();
  s.background = gradientBg('#1E2440', '#443C66');
  const hemi = new THREE.HemisphereLight('#C2CEF4', '#383046', 1.25);
  s.add(hemi);
  const key = new THREE.DirectionalLight('#FFEAD8', 1.45);
  key.position.set(12, 20, 14);
  key.castShadow = true;
  s.add(key, key.target);
  const fill = new THREE.DirectionalLight('#9EB8FF', 0.55);
  fill.position.set(-6, 8, 12);
  s.add(fill);

  // Left & right high ground slabs leaving a deep central scorched trench (x = -5.5..5.5, 2.8 units deep)
  const trenchFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 150),
    new THREE.MeshStandardMaterial({ color: '#211A2E', roughness: 0.95 }),
  );
  trenchFloor.rotation.x = -Math.PI / 2;
  trenchFloor.position.set(0, -1.4, -45);
  s.add(trenchFloor);

  const scorch = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 130),
    new THREE.MeshBasicMaterial({ color: '#6D44A8', transparent: true, opacity: 0.65 }),
  );
  scorch.rotation.x = -Math.PI / 2;
  scorch.position.set(0, -1.36, -45);
  s.add(scorch);

  const coreScar = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 125),
    new THREE.MeshBasicMaterial({ color: '#A56EFF', transparent: true, opacity: 0.55 }),
  );
  coreScar.rotation.x = -Math.PI / 2;
  coreScar.position.set(0, -1.34, -45);
  s.add(coreScar);

  for (const sx of [-1, 1]) {
    const slab = rbox(50, 2.8, 150, '#3C4357');
    slab.position.set(sx * 30.5, 0.0, -45);
    s.add(slab);
    const rim = rbox(1.1, 2.85, 150, '#272338');
    rim.position.set(sx * 5.6, 0.02, -45);
    s.add(rim);
  }

  // Dorm ruins on the left/right edges of the crater
  const brokenWallL = rbox(3.5, 7.5, 0.6, '#38415A');
  brokenWallL.position.set(-7.5, 5.1, -6);
  brokenWallL.rotation.z = 0.08;
  s.add(brokenWallL);
  const brokenWallR = rbox(3.5, 6.0, 0.6, '#38415A');
  brokenWallR.position.set(7.5, 4.3, -6);
  brokenWallR.rotation.z = -0.1;
  s.add(brokenWallR);
  const brokenBed = rbox(4.0, 1.1, 6.0, '#4A3628');
  brokenBed.position.set(-7.2, 2.0, 2.0);
  brokenBed.rotation.y = 0.25;
  s.add(brokenBed);

  // Sliced street & blasted hill in background
  makeCityBackdrop(s, true);

  // Rubble along the trench edges & crater floor
  for (let i = 0; i < 20; i++) {
    const sx = i % 2 ? 1 : -1;
    const rb = rbox(1.2 + (i % 3) * 0.5, 0.85, 1.1, i % 3 ? '#3E465B' : '#262934');
    rb.position.set(sx * (5.1 + rnd(i) * 2.5), i % 3 === 0 ? -0.9 : 1.7, 4 - i * 3.8);
    rb.rotation.set(rnd(i + 1) * 0.6, rnd(i + 2) * 2, rnd(i + 3) * 0.6);
    s.add(rb);
  }

  // Rising smoke plumes along the trench
  const smoke = Array.from({ length: 24 }, (_, i) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(1.25 + (i % 3) * 0.45, 12, 10),
      new THREE.MeshStandardMaterial({ color: i % 2 ? '#6B6482' : '#8A83A6', transparent: true, opacity: 0.55, depthWrite: false }),
    );
    s.add(m);
    return m;
  });

  const gojo = makeGojo();
  s.add(gojo.root);
  const mosq = makeMosquito();
  s.add(mosq);

  return { scene: s, hemi, key, smoke, gojo, mosq };
}

// ---------- reset ----------
function resetAll() {
  const st = S.street;
  T.resetTown(st);
  st.jam.forEach((v) => v.g.scale.setScalar(1));
  st.gymmers.forEach(OFF);
  st.scene.background = gradientBg('#050816', '#1B2448');
  st.hemi.intensity = 0.55;
  st.key.intensity = 0.72;
  st.key.color.set('#96B0FF');
  resetC(st.gojo, 'smirk');
  st.gojo.mode('shades');
  st.students.forEach((c) => resetC(c, 'smile'));
  st.cans.forEach((m, i) => { m.visible = true; m.position.set(6.5, 0, -4 + i * 2.5); m.rotation.set(0, 0, 0); m.scale.setScalar(1); });
  st.bags.forEach((m, i) => { m.visible = true; m.position.set(5.4, 0.42, -3.2 + i * 2.3); m.scale.set(1.1, 0.85, 1.0); });
  st.bike.visible = true;
  st.bike.position.set(-6.5, 0, -2.5);
  st.bike.rotation.set(0, 0.3, 0);
  st.bike.scale.setScalar(1);
  st.blue.set(0, 0);
  st.red.set(0, 0);
  st.purple.set(0, 0);
  st.orbLight.intensity = 0;
  st.ring.visible = false;
  st.dust.forEach((m) => (m.visible = false));

  const dm = S.dorm;
  resetC(dm.gojo, 'flat');
  dm.gojo.mode('shades');
  dm.mosq.visible = false;
  dm.blue.set(0, 0);
  dm.red.set(0, 0);
  dm.purple.set(0, 0);
  dm.beam.visible = false;
  dm.slapRing.visible = false;
  dm.motes.forEach((m) => (m.visible = false));
  dm.chunks.forEach((m) => (m.visible = false));
  dm.breakWall.visible = true;
  dm.backdrop.centerBlds.forEach((m) => (m.visible = true));
  dm.backdrop.hillCenter.forEach((m) => (m.visible = true));
  dm.hemi.intensity = 0.65;
  dm.key.intensity = 0.85;
  dm.lamp.intensity = 8;
  dm.auraLight.intensity = 0;
  dm.orbLightL.intensity = 0;
  dm.orbLightR.intensity = 0;

  const rn = S.ruins;
  resetC(rn.gojo, 'smirk');
  rn.gojo.mode('eyes', { glow: 0.9 });
  rn.mosq.visible = false;
  rn.smoke.forEach((m) => (m.visible = false));
}

// ---------- shots ----------
function buildShots() {
  const st = () => S.street;
  const dm = () => S.dorm;
  const rn = () => S.ruins;

  return [
    { // 1. Gojo walks down night street in round shades; students part. Cover tag HOLLOW PURPLE.
      t: [0, B['2']],
      set: 'street',
      cover: true,
      camf(t) {
        const x = lerp(-12, -1, clamp01(t / B['2']));
        return [[x + 13.0, 5.4, 0.4], [x, 4.2, 0], 48];
      },
      act(lt, t) {
        const c = st();
        const x = lerp(-12, -1, clamp01(t / B['2']));
        put(c.gojo, x, 0, Math.PI / 2);
        walk(c.gojo, t * 7.5, 0.55);
        c.gojo.mode('shades', { shadesDrop: 0 });
        c.gojo.setFace('smirk');
        c.students.forEach((m, i) => {
          const sx = -7.5 + Math.floor(i / 2) * 4.2;
          const side = i % 2 ? 1 : -1;
          const pass = smooth(clamp01((x - (sx - 3.5)) / 3.0));
          put(m, sx, side * (1.35 + 1.85 * pass), side > 0 ? Math.PI : 0);
          idle(m, t, i);
          m.setFace(pass > 0.2 ? 'shock' : 'smile');
        });
      },
    },
    { // 2. Close: lowers shades a little, eyes glow over the rims
      t: [B['2'], B['3']],
      set: 'street',
      cam: [[1.1, HEAD + 0.04, 6.2], [0.75, HEAD + 0.02, 5.4], [0, HEAD + 0.06, 0], [0, HEAD + 0.06, 0], 33],
      act(lt, t) {
        const c = st();
        put(c.gojo, 0, 0, 0);
        idle(c.gojo, t);
        const drop = smooth(clamp01((lt - 0.12) / 0.5));
        const glint = Math.exp(-Math.max(0, lt - 0.52) * 5) * smooth(clamp01((lt - 0.45) / 0.1));
        c.gojo.mode('shades', { glow: 0.9, glint, t, shadesDrop: drop });
        c.gojo.setFace('smirk');
        c.gojo.armR.rotation.x = lerp(0, -1.6, Math.sin(clamp01(lt / 0.85) * Math.PI));
        c.gojo.armR.rotation.z = 0.25 * Math.sin(clamp01(lt / 0.85) * Math.PI);
      },
    },
    { // 3. Blue pulls everything in: trash cans + bike sucked in and crushed
      t: [B['3'], B['4']],
      set: 'street',
      lines(t) { return t >= CUES.blue_hit - 0.1 && t < CUES.blue_hit + 0.45; },
      camf(t) {
        const k = smooth(clamp01((t - B['3']) / (B['4'] - B['3'])));
        const hit = smooth(clamp01((t - CUES.blue_hit) / 0.35));
        return [[lerp(4.4, 3.2, k), lerp(5.5, 4.9, k), lerp(15.2, 12.6 - hit * 0.8, k)], [0.5, 4.3, 0], 45];
      },
      act(lt, t) {
        const c = st();
        put(c.gojo, 0, 0, 0);
        idle(c.gojo, t);
        c.gojo.mode('eyes', { glow: 0.9, t });
        c.gojo.setFace(t > CUES.blue_hit ? 'grin' : 'smirk');
        c.gojo.armL.rotation.set(-1.45, 0, 0.35);

        const ox = 2.0, oy = 4.7, oz = 3.0;
        c.blue.position.set(ox, oy, oz);
        const charge = smooth(clamp01(lt / (CUES.blue_hit - B['3'])));
        const pulse = t > CUES.blue_hit ? 0.98 + 0.1 * Math.sin((t - CUES.blue_hit) * 35) : 0.25 + 0.68 * charge;
        c.blue.set(pulse, t * 2.2);
        c.orbLight.color.set('#3FC8FF');
        c.orbLight.position.set(ox, oy, oz);
        c.orbLight.intensity = 6.5 * pulse;

        const pull = smooth(clamp01((t - (CUES.blue_hit - 0.65)) / 0.75));
        const crush = smooth(clamp01((t - CUES.blue_hit) / 0.35));
        // Spiral debris slightly behind/around the orb (z <= oz - 1.1) so the Blue orb stays unobstructed
        c.cans.forEach((m, i) => {
          const sx = 5.2 + (i % 2) * 2.4, sz = -3.2 + i * 2.1;
          const ang = t * 9 * pull + i * 1.6;
          const r = lerp(Math.hypot(sx - ox, sz - oz), 1.35, pull);
          m.position.set(
            pull > 0 ? ox + Math.cos(ang) * r : sx,
            lerp(0, oy - 0.6 + Math.sin(i + t * 8) * 0.4, pull),
            pull > 0 ? oz - 1.25 - Math.abs(Math.sin(ang)) * r * 0.6 : sz,
          );
          m.rotation.set(pull * (3 + i), pull * 4, pull * 2);
          m.scale.setScalar(1 - 0.52 * crush);
        });
        c.bags.forEach((m, i) => {
          const sx = 4.5 + i * 0.8, sz = -2.2 + i * 1.8;
          const ang = t * 11 * pull + i * 2.1;
          m.position.set(lerp(sx, ox + Math.cos(ang) * 1.1, pull), lerp(0.42, oy - 0.3, pull), lerp(sz, oz - 1.1 - Math.abs(Math.sin(ang)) * 0.6, pull));
          m.scale.setScalar(1 - 0.55 * crush);
        });
        const bk = smooth(clamp01((t - (CUES.blue_hit - 0.55)) / 0.7));
        c.bike.position.set(lerp(-5.4, ox - 0.8, bk), lerp(0, oy - 0.9, bk) + Math.sin(bk * Math.PI) * 1.4, lerp(-1.5, oz - 1.2, bk));
        c.bike.rotation.set(bk * 4.5, 0.3 + bk * 5, bk * 3);
        c.bike.scale.setScalar(1 - 0.58 * crush);
      },
    },
    { // 4. Red pushes everything out: parked cars blast away
      t: [B['4'], B['5']],
      set: 'street',
      lines(t) { return t >= CUES.red_hit - 0.08 && t < CUES.red_hit + 0.5; },
      camf(t) {
        const k = smooth(clamp01((t - B['4']) / (B['5'] - B['4'])));
        return [[lerp(2.0, 1.4, k), lerp(5.8, 5.4, k), lerp(16.6, 15.2, k)], [-0.4, 3.9, -3.0], 56];
      },
      act(lt, t) {
        const c = st();
        put(c.gojo, 0, 0, 0);
        idle(c.gojo, t);
        c.gojo.mode('eyes', { glow: 0.9, t });
        c.gojo.setFace(t > CUES.red_hit ? 'shout' : 'smirk');
        c.gojo.armR.rotation.set(-1.5, 0, -0.25);

        const ox = -1.9, oy = 4.6, oz = 2.8;
        c.red.position.set(ox, oy, oz);
        const charge = smooth(clamp01(lt / (CUES.red_hit - B['4'])));
        const blast = t > CUES.red_hit;
        c.red.set(blast ? 0.98 * Math.exp(-(t - CUES.red_hit) * 1.4) + 0.35 : 0.25 + 0.72 * charge, t * 2.5);
        c.orbLight.color.set('#FF3B30');
        c.orbLight.position.set(ox, oy, oz);
        c.orbLight.intensity = blast ? 9 * Math.exp(-(t - CUES.red_hit) * 2.5) + 3.5 : 5.5 * charge;

        const k = Math.max(0, t - CUES.red_hit);
        const spots = [[-5.0, -3.5, 0.25], [5.0, -3.5, Math.PI - 0.25], [-5.6, -10.5, -0.15], [5.6, -10.5, Math.PI + 0.15]];
        spots.forEach(([bx, bz, yaw], i) => {
          const car = c.jam[i];
          car.g.scale.setScalar(0.72);
          T.lightsOn(car, true);
          const dirX = Math.sign(bx) * (6.0 + i * 1.4);
          const dirZ = -10 - i * 2.5;
          const fy = k > 0 ? Math.max(0, 15 * k - 12 * k * k) : 0;
          T.setV(car, bx + dirX * k, fy, bz + dirZ * k, yaw + k * (i % 2 ? 2.2 : -2.0), bx, k * (i % 2 ? 0.7 : -0.6));
          car.g.rotation.x = k * (i % 2 ? 1.5 : -1.3);
        });

        if (k > 0 && k < 0.7) {
          c.ring.visible = true;
          c.ring.position.set(ox, 0.6, oz);
          c.ring.scale.setScalar(1 + k * 20);
          c.ring.material.opacity = 0.85 * (1 - k / 0.7);
        }
        if (k > 0 && k < 1.1) {
          c.dust.forEach((m, i) => {
            const a = i * 2.3;
            m.visible = true;
            m.position.set(Math.cos(a) * (2 + k * 14), 0.8 + k * 2.5, -3 + Math.sin(a) * (2 + k * 10));
            m.scale.setScalar(0.8 + k * 2.0);
            m.material.opacity = 0.5 * (1 - k / 1.1);
          });
        }
      },
    },
    { // 5. Put them together -> 6-frame flash of purple sphere, then black
      t: [B['5'], B['6']],
      set: 'street',
      lines(t) { return t >= CUES.flash5 && t < CUES.black5; },
      camf(t) {
        if (t >= CUES.flash5) return [[0, 4.6, 11.2], [0, 4.6, 2.8], 42];
        const k = smooth(clamp01((t - B['5']) / (CUES.flash5 - B['5'])));
        return [[0, 5.2, lerp(11.5, 8.6, k)], [0, 4.6, 1.5], 40];
      },
      act(lt, t) {
        const c = st();
        c.scene.background = new THREE.Color('#04050C');
        c.hemi.intensity = 0.25;
        c.key.intensity = 0.35;
        put(c.gojo, 0, 0, 0);
        idle(c.gojo, t);
        c.gojo.mode('eyes', { glow: 1.0, t });
        c.gojo.setFace('smirk');
        c.gojo.armL.rotation.set(-1.35, 0, -0.2);
        c.gojo.armR.rotation.set(-1.35, 0, 0.2);

        if (t < CUES.flash5) {
          const k = clamp01((t - B['5']) / (CUES.flash5 - B['5']));
          const r = lerp(2.2, 0.1, smooth(k));
          const ang = k * Math.PI * 6;
          c.blue.position.set(Math.cos(ang) * r, 4.6 + Math.sin(ang) * r * 0.4, 2.8);
          c.red.position.set(-Math.cos(ang) * r, 4.6 - Math.sin(ang) * r * 0.4, 2.8);
          c.blue.set(0.5, t * 3);
          c.red.set(0.5, t * 3);
          c.orbLight.color.set('#A855FF');
          c.orbLight.position.set(0, 4.6, 2.8);
          c.orbLight.intensity = 6 * k;
        } else if (t < CUES.black5) {
          c.purple.position.set(0, 4.6, 3.2);
          c.purple.set(0.95, t * 4);
          c.orbLight.color.set('#B44CFF');
          c.orbLight.position.set(0, 4.6, 3.2);
          c.orbLight.intensity = 7;
        }
      },
    },
    { // 6. Dorm room at night, Gojo in bed, shades still on, mosquito orbits his head
      t: [B['6'], B['7']],
      set: 'dorm',
      cam: [[-0.6, 6.1, 4.9], [-1.5, 5.5, 3.8], [-4.9, 3.1, -0.2], [-4.9, 3.1, -0.2], 44],
      act(lt, t) {
        const d = dm();
        d.gojo.root.position.set(-5.2, 2.1, 4.5);
        d.gojo.root.rotation.set(-Math.PI / 2, 0, 0);
        d.gojo.mode('shades', { shadesDrop: 0 });
        d.gojo.setFace('flat');
        d.gojo.head.rotation.z = t > CUES.buzz1 ? 0.14 * Math.sin((t - CUES.buzz1) * 14) : 0;

        // Mosquito orbits clearly above his head/pillow in 3/4 profile
        const ph = lt * 3.8;
        const mx = -4.65 + Math.sin(ph) * 0.42;
        const my = 3.92 + Math.sin(ph * 2) * 0.16;
        const mz = -0.35 + Math.cos(ph) * 0.42;
        d.mosq.position.set(mx, my, mz);
        d.mosq.rotation.y = Math.atan2(Math.cos(ph) * 0.42, -Math.sin(ph) * 0.42) + 0.7;
        d.mosq.set(t, 0.85);
      },
    },
    { // 7. Three quick slaps, all miss
      t: [B['7'], B['8']],
      set: 'dorm',
      cam: [[1.4, 5.3, 10.2], [0.8, 5.1, 9.2], [0, 4.8, 1.8], [0, 4.8, 1.8], 42],
      act(lt, t) {
        const d = dm();
        const g = d.gojo;
        put(g, 0, 1.5, 0);
        g.mode('shades', { shadesDrop: 0 });
        g.setFace('shout');

        const slaps = CUES.slaps;
        let active = -1;
        for (let i = 0; i < slaps.length; i++) {
          if (Math.abs(t - slaps[i]) < 0.15) active = i;
        }

        if (active >= 0) {
          const k = smooth(clamp01(1 - Math.abs(t - slaps[active]) / 0.15));
          const yaw = active === 0 ? 0.35 : active === 1 ? -0.35 : 0;
          const hY = active === 0 ? 5.6 : active === 1 ? 4.8 : 5.2;
          const hX = active === 0 ? 1.35 : active === 1 ? -1.35 : 1.0;
          g.torso.rotation.y = yaw * k;
          g.torso.rotation.x = active === 2 ? 0.2 * k : 0;
          g.armL.rotation.set(-1.3, 0.55 * k, 0.45);
          g.armR.rotation.set(-1.3, -0.55 * k, -0.45);
          d.slapRing.visible = true;
          d.slapRing.position.set(hX, hY, 3.0);
          d.slapRing.scale.setScalar(0.5 + 1.4 * (1 - k));
          d.slapRing.material.opacity = 0.75 * k;
        } else {
          g.armL.rotation.set(-1.1, 0, 0.4 + 0.15 * Math.sin(t * 16));
          g.armR.rotation.set(-1.1, 0, -0.4 - 0.15 * Math.sin(t * 16));
          g.head.rotation.y = 0.25 * Math.sin(t * 10);
        }

        // Mosquito dodges in a high arc opposite each slap so it never blocks Gojo's shades
        const dodge = slaps.filter((s) => t >= s - 0.04).length;
        const mSpots = [[1.7, 5.4, 4.0], [-1.75, 5.7, 4.0], [1.75, 4.8, 4.0], [1.1, 6.2, 4.1]];
        const prev = mSpots[Math.max(0, dodge - 1)];
        const curr = mSpots[dodge];
        const hop = dodge > 0 ? smooth(clamp01((t - (slaps[dodge - 1] - 0.04)) / 0.16)) : 1;
        const hopArc = dodge > 0 ? Math.sin(hop * Math.PI) * 1.45 : 0;
        d.mosq.position.set(
          lerp(prev[0], curr[0], hop) + Math.sin(t * 14) * 0.1,
          lerp(prev[1], curr[1], hop) + hopArc + Math.cos(t * 18) * 0.08,
          lerp(prev[2], curr[2], hop),
        );
        d.mosq.rotation.y = (dodge % 2 ? 1.15 : -1.15) + Math.sin(t * 10) * 0.2;
        d.mosq.set(t, 0.8);
      },
    },
    { // 8. "Throughout heaven and earth, I alone am the honored one." Shades slide down, eyes glow, push in
      t: [B['8'], B['9']],
      set: 'dorm',
      lines(t) { return t >= CUES.honored_drop && t < CUES.honored_drop + 0.8; },
      camf(t) {
        const k = smooth(clamp01((t - B['8']) / (CUES.honored_drop - B['8'])));
        const dropBoost = smooth(clamp01((t - CUES.honored_drop) / 0.4));
        const z = lerp(10.2, 7.2, k) - dropBoost * 0.3;
        const y = lerp(4.0, HEAD + 0.08, k);
        return [[lerp(0.5, 0.0, k), y, z], [0, lerp(4.6, HEAD + 0.08, k), 2.0], lerp(42, 36, k)];
      },
      act(lt, t) {
        const d = dm();
        const g = d.gojo;
        put(g, 0, 2.0, 0);
        idle(g, t);
        g.head.rotation.x = lerp(-0.08, -0.02, smooth(clamp01(lt / 2.0)));

        // Room dims while cyan aura rises
        const dark = smooth(clamp01(lt / 2.2));
        d.lamp.intensity = lerp(8, 1.5, dark);
        d.hemi.intensity = lerp(0.65, 0.38, dark);
        d.auraLight.intensity = 6 * dark + (t >= CUES.honored_drop ? 4 : 0);

        // Shades slide down over 19.6..21.1 then vanish as eyes open fully
        const shadesDrop = smooth(clamp01((lt - 0.5) / 1.2));
        const eyesOut = lt > 1.8;
        const dropHit = t >= CUES.honored_drop;
        const glint = dropHit ? Math.exp(-(t - CUES.honored_drop) * 2.5) : 0;
        g.mode(eyesOut ? 'eyes' : 'shades', {
          glow: eyesOut ? (dropHit ? 1.05 : 0.85) : 0.7 * shadesDrop,
          glint,
          t,
          shadesDrop,
        });
        g.setFace(dropHit ? 'smirk' : 'flat');

        // Floating energy motes (kept behind z=1.9 so they never photobomb next to his face)
        d.motes.forEach((m, i) => {
          m.visible = dark > 0.15;
          const k = (lt * 0.45 + rnd(i)) % 1;
          const a = i * 1.7 + lt * 0.4;
          m.position.set(Math.cos(a) * (2.1 + (i % 3) * 0.8), 1.5 + k * 6.5, 0.8 + Math.sin(a) * 1.1);
          m.material.opacity = dark * Math.sin(k * Math.PI) * 0.85;
        });

        // Tiny mosquito casually hovers in foreground corner
        d.mosq.position.set(0.85 + Math.sin(t * 4) * 0.18, HEAD - 0.35 + Math.cos(t * 5) * 0.12, 4.1);
        d.mosq.rotation.y = -0.8;
        d.mosq.set(t, 0.38);
      },
    },
    { // 9. "to create imaginary mass... Imaginary technique: Hollow Purple."
      t: [B['9'], B['10']],
      set: 'dorm',
      lines(t) { return t >= B['9'] + 4.16; },
      camf(t) {
        const k = smooth(clamp01((t - B['9']) / (B['10'] - B['9'])));
        return [[lerp(0.5, -1.8, k), lerp(5.1, 5.3, k), lerp(14.2, 11.4, k)], [0.1, 4.6, 2.8], lerp(52, 44, k)];
      },
      act(lt, t) {
        const d = dm();
        const g = d.gojo;
        put(g, 0, 2.0, 0);
        idle(g, t);
        g.mode('eyes', { glow: 0.95, t });
        g.setFace(lt > 4.16 ? 'grin' : 'smirk');
        d.lamp.intensity = 2.0;
        d.hemi.intensity = 0.45;
        d.key.intensity = 0.65;
        d.auraLight.intensity = 5;

        // 0..2.4s: orbs out wide; 2.4..4.16s: merge inward; 4.16s+: Hollow Purple!
        const merge = smooth(clamp01((lt - 2.3) / 1.8));
        const purpleOn = lt >= 4.16;
        g.armL.rotation.set(-1.35, 0, lerp(0.42, -0.15, merge));
        g.armR.rotation.set(-1.35, 0, lerp(-0.42, 0.15, merge));

        if (!purpleOn) {
          const rad = lerp(1.52, 0.15, merge);
          const spin = merge * Math.PI * 3.5;
          const bx = Math.cos(spin) * rad;
          const by = 4.6 + Math.sin(spin) * rad * 0.45;
          const rx = -Math.cos(spin) * rad;
          const ry = 4.6 - Math.sin(spin) * rad * 0.45;
          const z = lerp(3.4, 4.6, merge);
          d.blue.position.set(bx, by, z);
          d.red.position.set(rx, ry, z);
          d.blue.set(0.65, t * 2.5);
          d.red.set(0.65, t * 2.5);
          d.orbLightL.color.set('#3FC8FF');
          d.orbLightL.position.set(bx, by, z);
          d.orbLightL.intensity = 5.5;
          d.orbLightR.color.set('#FF3B30');
          d.orbLightR.position.set(rx, ry, z);
          d.orbLightR.intensity = 5.5;
        } else {
          const pk = smooth(clamp01((lt - 4.16) / 1.2));
          d.purple.position.set(0.95, 4.35, 4.4);
          d.purple.set(lerp(0.65, 0.88, pk), t * 3.5);
          d.orbLightL.color.set('#B44CFF');
          d.orbLightL.position.set(0.95, 4.35, 4.4);
          d.orbLightL.intensity = 6;
          d.orbLightR.intensity = 0;
        }
      },
    },
    { // 10. Nuke beam erases the dorm wall, the street, the hill behind it. White flash.
      t: [B['10'], B['11']],
      set: 'dorm',
      lines: true,
      camf(t) {
        const k = smooth(clamp01((t - B['10']) / (B['11'] - B['10'])));
        return [[lerp(4.4, 4.8, k), lerp(6.4, 7.0, k), lerp(13.2, 14.0, k)], [lerp(-3.2, -3.6, k), 4.5, lerp(-18, -24, k)], 58];
      },
      act(lt, t) {
        const d = dm();
        const g = d.gojo;
        put(g, 0, 2.0, Math.PI);
        g.mode('eyes', { glow: 1.0, t });
        g.setFace('shout');
        g.armR.rotation.set(-1.55, 0, 0.08);
        d.lamp.intensity = 2.0;
        d.hemi.intensity = 0.65;
        d.auraLight.intensity = 5;
        d.orbLightL.color.set('#B44CFF');
        d.orbLightL.position.set(0, 4.8, -14);
        d.orbLightL.intensity = 8;

        d.purple.position.set(0.95, 4.6, -0.4);
        d.purple.set(0.8, t * 5);
        d.beam.position.set(0.95, 4.6, -0.4);
        d.beam.rotation.y = 0.016;
        d.beam.set(t, lt);

        // Erase dorm wall, center street buildings, and center hill peak as beam tears past!
        if (lt > 0.08) d.breakWall.visible = false;
        if (lt > 0.25) d.backdrop.centerBlds.forEach((m) => (m.visible = false));
        if (lt > 0.45) d.backdrop.hillCenter.forEach((m) => (m.visible = false));

        // Flying wall/building chunks
        d.chunks.forEach((m, i) => {
          m.visible = true;
          const a = i * 2.39;
          const z0 = -6 - (i % 4) * 16;
          const k = Math.max(0, lt - (i % 4) * 0.08);
          m.position.set(Math.cos(a) * (2.5 + k * 16), Math.max(0.5, 4 + Math.sin(a * 1.7) * 8 * k), z0 - k * 14);
          m.rotation.set(k * 6, i, k * 4);
        });
      },
    },
    { // 11. Wide: smoking trench through the city, Gojo standing in the hole, satisfied
      t: [B['11'], B['12']],
      set: 'ruins',
      cam: [[1.0, 9.2, 21.5], [0.5, 8.4, 19.5], [0, 1.8, -16], [0, 2.0, -16], 60],
      act(lt, t) {
        const r = rn();
        put(r.gojo, 0.6, 2.5, 0, -1.35);
        idle(r.gojo, t);
        r.gojo.mode('eyes', { glow: 0.8, t });
        r.gojo.setFace('smirk');
        r.gojo.armL.rotation.z = 0.22;
        r.gojo.armR.rotation.z = -0.22;
        smokeOn(r, t);
      },
    },
    { // 12. Buzz. Mosquito lands on his nose. Eyes cross looking at it.
      t: [B['12'], B['13']],
      set: 'ruins',
      camf(t) {
        const k = smooth(clamp01((t - B['12']) / (B['13'] - B['12'])));
        const RH = HEAD - 1.35;
        return [[lerp(1.15, 0.9, k), RH + 0.08, lerp(7.5, 6.6, k)], [0, RH + 0.02, 2.1], 35];
      },
      act(lt, t) {
        const r = rn();
        const RH = HEAD - 1.35;
        put(r.gojo, 0, 2.0, 0, -1.35);
        idle(r.gojo, t);
        smokeOn(r, t);

        const landAt = 0.62;
        const landed = lt >= landAt;
        const fly = smooth(clamp01(lt / landAt));
        // Loops in from right and lands sideways on tip of nose below eye-line
        const nx = 0.0, ny = RH - 0.19, nz = 2.98;
        if (!landed) {
          const arc = Math.sin(fly * Math.PI);
          r.mosq.position.set(lerp(1.4, nx, fly) + Math.sin(fly * 9) * 0.22, ny + arc * 0.45, lerp(3.4, nz, fly));
          r.mosq.rotation.y = -Math.PI * 0.55;
          r.mosq.set(t, 0.38);
        } else {
          r.mosq.position.set(nx, ny, nz);
          r.mosq.rotation.set(0.1, -Math.PI * 0.58, 0);
          r.mosq.set(0.1, 0.38);
        }

        const cross = smooth(clamp01((lt - landAt) / 0.12));
        r.gojo.mode('eyes', { glow: 0.5, t, crossEyes: cross });
        r.gojo.setFace(landed ? 'flat' : 'smirk');
      },
    },
    { // 13. Close on Gojo, defeated face. THE END.
      t: [B['13'], CUES.duration + 1],
      set: 'ruins',
      cam: [[0.45, HEAD - 1.29, 7.6], [0.65, HEAD - 1.29, 8.2], [0, HEAD - 1.35, 2.1], [0, HEAD - 1.35, 2.1], 36],
      act(lt, t) {
        const r = rn();
        const RH = HEAD - 1.35;
        put(r.gojo, 0, 2.0, 0, -1.35);
        idle(r.gojo, t);
        r.gojo.torso.rotation.x = 0.08;
        r.gojo.head.rotation.x = 0.05;
        r.gojo.mode('eyes', { glow: 0.35, t, crossEyes: 0.25, lidDrop: 0.45 });
        r.gojo.setFace('defeated');
        smokeOn(r, t);

        r.mosq.position.set(0.62, RH - 0.16, 3.25);
        r.mosq.rotation.set(0.08, -Math.PI * 0.58, 0);
        r.mosq.set(t, 0.42);
      },
    },
  ];
}

function smokeOn(r, t) {
  r.smoke.forEach((m, i) => {
    const k = (t * 0.25 + rnd(i + 7)) % 1;
    m.visible = true;
    m.position.set((rnd(i) - 0.5) * 9, -0.8 + k * 8.5, -2.5 - (i % 12) * 6.5);
    m.scale.setScalar(0.9 + k * 2.3);
    m.material.opacity = 0.45 * (1 - k);
  });
}

// ---------- render ----------
let glr, ctx, composer, renderPass, camera, SHOTS;
function shotAt(t) {
  return SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) || SHOTS[SHOTS.length - 1];
}
function setState(t, sh) {
  const lt = t - sh.t[0];
  const dur = Math.max(0.01, Math.min(sh.t[1], CUES.duration) - sh.t[0]);
  const k = smooth(clamp01(lt / dur));
  resetAll();
  sh.act(lt, t);
  let p, look, fov;
  if (sh.camf) [p, look, fov] = sh.camf(t);
  else {
    const [from, to, lf, lt2, f] = sh.cam;
    p = lerp3(from, to, k);
    look = lerp3(lf, lt2, k);
    fov = f;
  }
  if (sh.set === 'street') T.sunAt(S.street, look);
  // Camera shake on Blue hit, Red hit, Beat 5 purple flash, and Nuke
  let a = 0;
  for (const [at, amp, decay] of [
    [CUES.blue_hit, 0.42, 9],
    [CUES.red_hit, 0.65, 8],
    [CUES.flash5, 0.75, 10],
    [CUES.nuke, 0.9, 5],
  ]) {
    if (t >= at && t < at + 1.2) a += amp * Math.exp(-(t - at) * decay);
  }
  if (a > 0.005) {
    const d = [a * Math.sin(t * 97), a * Math.sin(t * 71 + 1), a * Math.sin(t * 83 + 2)];
    p = p.map((v, i) => v + d[i]);
    look = look.map((v, i) => v + d[i]);
  }
  camera.fov = fov;
  camera.position.set(...p);
  camera.lookAt(...look);
  camera.updateProjectionMatrix();
  renderPass.scene = S[sh.set].scene;
  renderPass.camera = camera;
}

function renderFrame(i) {
  const t = i / FPS;
  const lastW = CUES.words[CUES.words.length - 1].e;
  if (t >= lastW + 0.58) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W_, H);
    tag('THE END', 900, '#F8F30C');
    return;
  }
  if (t >= CUES.black5 && t < B['6']) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W_, H);
    drawCaption(t);
    return;
  }

  const sh = shotAt(t);
  setState(t, sh);
  composer.render();

  const imp = [CUES.blue_hit, CUES.red_hit, CUES.nuke].some((x) => t >= x && t < x + 2 / FPS);
  ctx.filter = imp ? 'grayscale(1) contrast(4) invert(1)' : 'none';
  ctx.drawImage(glr.domElement, 0, 0);
  ctx.filter = 'none';

  const showLines = typeof sh.lines === 'function' ? sh.lines(t) : sh.lines;
  if (showLines) speedLines(t, 'rgba(230,220,255,0.34)');

  // Beat 5 purple flash pulse (~0.15s pop, no full-frame washout)
  if (t >= CUES.flash5 && t < CUES.black5) {
    const fk = Math.exp(-Math.abs(t - CUES.flash5) * 14);
    if (fk > 0.05) {
      ctx.fillStyle = `rgba(200,130,255,${Math.min(0.28, fk * 0.3).toFixed(3)})`;
      ctx.fillRect(0, 0, W_, H);
    }
  }

  // Beat 10 nuke -> ~0.15s white flash pop at the cut into Beat 11 reveal
  if (Math.abs(t - B['11']) < 0.08) {
    const fk = 1 - Math.abs(t - B['11']) / 0.08;
    if (fk > 0.02) {
      ctx.fillStyle = `rgba(255,255,255,${(0.88 * fk).toFixed(3)})`;
      ctx.fillRect(0, 0, W_, H);
    }
  }

  if (sh.cover) tag('HOLLOW PURPLE', 300, '#F8F30C');
  drawCaption(t);
}

function speedLines(t, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 5;
  for (let i = 0; i < 48; i++) {
    const a = i * 0.7 + Math.floor(t * 24) * 1.3;
    const r0 = 440 + ((i * 37) % 220);
    ctx.beginPath();
    ctx.moveTo(540 + Math.cos(a) * r0, 960 + Math.sin(a) * r0);
    ctx.lineTo(540 + Math.cos(a) * 1500, 960 + Math.sin(a) * 1500);
    ctx.stroke();
  }
  ctx.restore();
}

function box(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function tag(txt, y, col, size = 96) {
  ctx.font = `900 ${size}px "Segoe UI Black", "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width;
  ctx.fillStyle = '#141619';
  box(540 - w / 2 - 34, y - size * 0.7, w + 68, size * 1.4, 18);
  ctx.fillStyle = col;
  ctx.fillText(txt, 540, y + 4);
}

const KEY = new Set([
  'world', 'teacher', 'erase', 'anything', 'three', 'moves',
  'blue', 'lapse', 'red', 'reversal', 'together', 'nothing', 'survives',
  'mosquito', 'dorm', 'missed', 'eleven', 'heaven', 'earth', 'alone',
  'honored', 'one', 'imaginary', 'mass', 'technique', 'hollow', 'purple',
  'gone', 'street', 'fine', 'gojo', 'strongest',
]);

function drawCaption(t) {
  const ws = CUES.words;
  let i = -1;
  for (let j = 0; j < ws.length; j++) if (ws[j].s <= t) i = j;
  if (i < 0 || t > ws[i].e + 0.5) return;
  const w = ws[i].w.replace(/[.,!":]/g, '');
  const key = KEY.has(w.toLowerCase().replace(/[?'].*/, ''));
  const sc = 1 + 0.12 * Math.exp(-(t - ws[i].s) * 22);
  ctx.save();
  ctx.translate(540, 1324);
  ctx.scale(sc, sc);
  ctx.font = '900 70px "Segoe UI Black", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(w.toUpperCase()).width;
  ctx.fillStyle = '#141619';
  box(-tw / 2 - 26, -50, tw + 52, 100, 14);
  ctx.fillStyle = key ? '#F8F30C' : '#FCFFFF';
  ctx.fillText(w.toUpperCase(), 0, 3);
  ctx.restore();
}

async function init() {
  CUES = await (await fetch(BASE + 'cues.json')).json();
  B = CUES.beats;
  await document.fonts.load('900 64px "Segoe UI Black"');
  ctx = document.getElementById('c').getContext('2d');
  const glc = document.createElement('canvas');
  glc.width = W_;
  glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false);
  glr.toneMapping = THREE.ACESFilmicToneMapping;
  glr.toneMappingExposure = 1.15;
  glr.outputColorSpace = THREE.SRGBColorSpace;
  glr.shadowMap.enabled = true;
  glr.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(42, W_ / H, 0.1, 900);

  S = { street: buildStreetSet(), dorm: buildDormSet(), ruins: buildRuinsSet() };
  for (const k in S) toonify(S[k].scene);
  SHOTS = buildShots();

  composer = new EffectComposer(glr);
  composer.setSize(W_, H);
  renderPass = new RenderPass(S.street.scene, camera);
  composer.addPass(renderPass);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W_, H), 0.6, 0.35, 1.3));
  composer.addPass(new OutputPass());

  window.__film.frameCount = Math.round(CUES.duration * FPS);
  window.__film.renderFrame = (i) => {
    try {
      renderFrame(i);
    } catch (e) {
      console.error('FRAME ' + e.stack);
      throw e;
    }
  };
}

window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init().catch((e) => {
  console.error('INIT ' + e.stack);
  throw e;
});
