// Flat Pete (slug: shadow-chores) — 94 s story reel.
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import { THREE, W_, H, FPS, COL, SHIRTS, D2R, clamp01, smooth, lerp, lerp3, idle, blinkAt, rbox, emis, mat, sign, avatar, smallSet, gradientBg, canvasTex, buildBedroom } from '../party-town/lib.js';
import * as T from '../push-town/street.js';
import * as TW from '../stair-town/tower.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = './films/shadow-chores/';
const OFF = (c) => c.root.position.set(0, -200, 0);
const { ROOF, TR, floorP } = TW;

// ---------- cues ----------
let CUES, F;
function cueHelpers() {
  const norm = CUES.words.map((w) => w.w.replace(/[.,?!"]/g, '').toLowerCase());
  F = (phrase) => {
    const p = phrase.split(' ');
    for (let i = 0; i + p.length <= norm.length; i++) {
      if (p.every((w, k) => norm[i + k] === w)) return CUES.words[i].s;
    }
    throw new Error('no cue ' + phrase);
  };
}

// ---------- character & prop builders ----------
function makeOzzie() {
  // Capless avatar: teal shirt, short sleeves
  return avatar({ shirt: '#2EC4B6', short: true, pants: COL.pants, shoe: '#222' });
}

function setCastShadow(c, on) {
  c.root.traverse((m) => { if (m.isMesh && m.geometry?.type !== 'PlaneGeometry') m.castShadow = on; });
}

function shadowAvatar(opacity = 0.85) {
  const c = avatar({ shirt: '#09090c', short: true, pants: '#09090c', shoe: '#09090c' });
  const m = new THREE.MeshBasicMaterial({ color: '#09090c', transparent: true, opacity, depthWrite: false });
  c.root.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.geometry && obj.geometry.type === 'PlaneGeometry') {
      obj.visible = false;
    } else {
      obj.material = m;
      obj.castShadow = false;
      obj.receiveShadow = false;
    }
  });
  c.mat = m;
  return c;
}

function shadowBroom() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: '#09090c', transparent: true, opacity: 0.85, depthWrite: false });
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, 0.14), m);
  stick.position.y = -1.3;
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 0.25), m);
  head.position.y = -2.9;
  g.add(stick, head);
  return g;
}

function propBroom() {
  const g = new THREE.Group();
  const stick = rbox(0.14, 3.4, 0.14, '#A88254');
  stick.position.y = -1.3;
  const head = rbox(1.1, 0.42, 0.3, '#E8C568');
  head.position.y = -3.0;
  g.add(stick, head);
  return g;
}

function shadowSuitcase() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: '#09090c', transparent: true, opacity: 0.9, depthWrite: false });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.3), m);
  body.position.y = -0.5;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.14), m);
  handle.position.y = 0.0;
  g.add(body, handle);
  return g;
}

function dishStack() {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55 - (i % 2) * 0.04, 0.42, 0.14, 18),
      mat(i % 2 ? '#ECEBE6' : '#D9E2E8', { r: 0.4 })
    );
    p.position.set(((i * 7) % 3 - 1) * 0.06, 0.08 + i * 0.16, ((i * 5) % 3 - 1) * 0.05);
    p.castShadow = true;
    g.add(p);
  }
  return g;
}

function chalkArrowTex() {
  return canvasTex(256, 128, (g) => {
    g.clearRect(0, 0, 256, 128);
    g.strokeStyle = 'rgba(218, 222, 230, 0.88)';
    g.lineWidth = 14;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(28, 64);
    g.lineTo(196, 64);
    g.moveTo(146, 26);
    g.lineTo(208, 64);
    g.lineTo(146, 102);
    g.stroke();
  });
}

function chalkNoteTex() {
  return canvasTex(512, 256, (g) => {
    g.fillStyle = '#363A42';
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = '#6A707C';
    g.lineWidth = 6;
    g.strokeRect(8, 8, 496, 240);
    g.fillStyle = '#D5DAE2';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 48px "Segoe UI", sans-serif';
    g.fillText('Gone out.', 256, 92);
    g.fillText("Don't wait up.", 256, 166);
  });
}

function worksheetTex() {
  return canvasTex(512, 600, (g) => {
    g.fillStyle = '#FAF8F0';
    g.fillRect(0, 0, 512, 600);
    g.strokeStyle = '#C8D6E5';
    g.lineWidth = 2;
    for (let y = 70; y < 560; y += 54) {
      g.beginPath(); g.moveTo(36, y); g.lineTo(476, y); g.stroke();
    }
    for (let x = 36; x <= 476; x += 88) {
      g.beginPath(); g.moveTo(x, 70); g.lineTo(x, 556); g.stroke();
    }
    g.fillStyle = '#343840';
    g.font = '700 28px "Segoe UI", sans-serif';
    const rows = [
      ['2+2=5', '3+4=7', '1+6=8', '5+1=6', '4+4=9'],
      ['7-2=5', '9-3=4', '6-1=5', '8-4=3', '5-2=3'],
      ['3x2=6', '4x2=7', '2x5=10', '3x3=8', '1x9=9'],
      ['A B C', 'D E F', 'G H I', 'J K L', 'M N O'],
    ];
    rows.forEach((r, ry) => {
      r.forEach((cell, rx) => {
        g.save();
        g.translate(80 + rx * 88, 102 + ry * 108);
        g.rotate(((rx + ry) % 3 - 1) * 0.06);
        g.fillText(cell, -32, 0);
        g.restore();
      });
    });
  });
}

// ---------- poses ----------
const place = (c, x, y, z, yaw = 0) => { c.root.position.set(x, y, z); c.root.rotation.y = yaw; };
const layFloor = (c, x, y, z, yaw = 0) => {
  c.root.position.set(x, y, z);
  c.root.rotation.set(-Math.PI / 2, 0, yaw);
  c.root.scale.set(1, 1, 0.04);
};
const wallShadow = (c, x, y, z, yaw = 0, sc = 1) => {
  c.root.position.set(x, y, z);
  c.root.rotation.set(0, yaw, 0);
  c.root.scale.set(sc, sc, 0.04);
};

function sweepAnim(sh, t, seed = 0) {
  const sw = Math.sin(t * 5.5 + seed) * 0.45; // floor shadows are flat: swing only in their own plane (z)
  sh.armR.rotation.set(0, 0, 0.5 + sw);
  sh.armL.rotation.set(0, 0, 0.25 + sw * 0.6);
  sh.torso.rotation.z = sw * 0.14;
}

function flatWalk(c, ph) { const a = Math.sin(ph) * 0.45; c.legL.rotation.set(0, 0, a); c.legR.rotation.set(0, 0, -a); c.armL.rotation.set(0, 0, -a * 0.8); c.armR.rotation.set(0, 0, a * 0.8); }
function clubDance(c, t, seed = 0) {
  const b = t * 2.4 * Math.PI + seed;
  const up = Math.abs(Math.sin(b));
  c.pelvis.position.y = 2 + up * 0.3;
  c.torso.rotation.z = Math.sin(b) * 0.1;
  c.head.rotation.z = -Math.sin(b) * 0.12;
  c.armL.rotation.z = (35 + 45 * up) * D2R;
  c.armR.rotation.z = -(35 + 45 * Math.abs(Math.cos(b))) * D2R;
  c.legL.rotation.x = Math.sin(b) * 0.25;
  c.legR.rotation.x = -Math.sin(b) * 0.25;
}

// ---------- sets ----------
let S;
const B = () => S.bed, D = () => S.day, K = () => S.tower, C = () => S.club;

function buildBedSet() {
  const b = buildBedroom({ poster: [['CHORES', 82, '#2EC4B6', 85], ['LIST', 82, '#1D79D9', 190]] });
  b.scene.traverse((obj) => {
    if (obj.isHemisphereLight) b.hemi = obj;
    if (obj.isDirectionalLight) b.key = obj;
    if (obj.isPointLight) b.lamp = obj;
    if (obj.isMesh && Math.abs(obj.position.x + 7.5) < 0.1 && Math.abs(obj.position.y - 1.8) < 0.1) {
      b.blanket = obj;
    }
  });

  // Bedroom door on the back wall (with a bottom gap for Flat Pete to slip under)
  const doorFrame = rbox(3.4, 6.4, 0.28, '#E6E1D6');
  doorFrame.position.set(2.5, 3.25, -7.9);
  b.scene.add(doorFrame);
  const door = rbox(3.0, 6.0, 0.22, '#6A7B8E');
  door.position.set(2.5, 3.22, -7.84);
  b.scene.add(door);

  // Chalk note on pillow
  const note = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 1.1),
    new THREE.MeshStandardMaterial({ map: chalkNoteTex(), roughness: 0.9 })
  );
  note.position.set(-7.5, 2.38, -6.6);
  note.rotation.x = -Math.PI / 2;
  note.rotation.z = 0.08;
  b.scene.add(note);
  b.note = note;

  // Worksheet on desk
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 2.4),
    new THREE.MeshStandardMaterial({ map: worksheetTex(), roughness: 0.85 })
  );
  sheet.position.set(8.0, 3.82, -5.3);
  sheet.rotation.x = -Math.PI / 2;
  b.scene.add(sheet);
  b.sheet = sheet;

  // Ozzie & Flat Pete
  b.ozzie = makeOzzie();
  b.scene.add(b.ozzie.root);
  b.pete = shadowAvatar(0.88);
  b.peteBag = shadowSuitcase();
  b.pete.armR.add(b.peteBag);
  b.peteBag.position.set(0, -2.0, 0.1);
  b.scene.add(b.pete.root);

  return b;
}

function buildDaySet() {
  const s = T.buildTown();
  s.ozzie = makeOzzie();
  s.scene.add(s.ozzie.root);

  // Kids on the sidewalk + their sweeping floor shadows
  s.kids = Array.from({ length: 5 }, (_, i) => {
    const k = avatar({ shirt: SHIRTS[(i * 2 + 1) % 8], short: i % 2 === 0, pants: '#2A3446', shoe: '#222' });
    s.scene.add(k.root);
    const sh = shadowAvatar(0.85);
    const br = shadowBroom();
    sh.armR.add(br);
    br.position.set(0, -2.0, 0.1);
    s.scene.add(sh.root);
    return { k, sh };
  });

  // Mailman with bag + decoupled shadow
  s.mailman = avatar({ shirt: COL.navy, short: true, pants: '#22262E', shoe: '#222', cap: COL.navy, bag: COL.bag, stripe: '#F8C34A', extra: 'stache' });
  s.scene.add(s.mailman.root);
  s.mailShadow = shadowAvatar(0.85);
  s.scene.add(s.mailShadow.root);

  // Chalk arrows on the road leading toward the tower entrance at x = -64
  const arrowTex = chalkArrowTex();
  const arrowMat = new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, depthWrite: false });
  s.arrows = Array.from({ length: 8 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.4), arrowMat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.y = 0;
    m.rotation.z = Math.PI; // pointing toward -x
    m.position.set(16 - i * 9.5, 0.05, 0);
    s.scene.add(m);
    return m;
  });

  // Simple tower exterior landmark at x = -66, z = -12
  const twBase = rbox(14, 48, 14, '#CFC8B8');
  twBase.position.set(-66, 24, -14);
  s.scene.add(twBase);
  const twDoor = rbox(3.8, 6.2, 0.5, '#2F6FB8');
  twDoor.position.set(-66, 3.1, -6.9);
  s.scene.add(twDoor);
  // Curve last arrow toward the tower door
  s.arrows[7].position.set(-58, 0.05, -2.5);
  s.arrows[7].rotation.z = Math.PI * 0.72;

  // Dawn roaming shadows (shot 16c)
  s.dawnShadows = Array.from({ length: 14 }, () => {
    const sh = shadowAvatar(0.85);
    s.scene.add(sh.root);
    return sh;
  });

  // Messy montage props (shot 17): brooms for neighbours, dish stacks, dropped mailbag
  s.nbBrooms = s.kids.map(({ k }) => {
    const br = propBroom();
    k.armR.add(br);
    br.position.set(0, -2.0, 0.25);
    br.visible = false;
    return br;
  });
  s.dishes = Array.from({ length: 4 }, () => {
    const ds = dishStack();
    s.scene.add(ds);
    return ds;
  });
  s.droppedBag = rbox(1.3, 0.7, 0.9, COL.bag);
  s.scene.add(s.droppedBag);

  return s;
}

function buildTowerSet() {
  const s = TW.buildTower();
  s.ozzie = makeOzzie();
  s.scene.add(s.ozzie.root);

  // Light spill under the roof door
  const spillM = new THREE.MeshBasicMaterial({ color: '#B04DFF', transparent: true, opacity: 0.7, depthWrite: false });
  s.spill = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), spillM);
  s.spill.rotation.x = -Math.PI / 2;
  s.spill.position.set(0, ROOF + 0.04, 8.2);
  s.scene.add(s.spill);
  s.doorLight = new THREE.PointLight('#B04DFF', 0, 12, 1.5);
  s.doorLight.position.set(0, ROOF + 1.2, 6.4);
  s.scene.add(s.doorLight);

  // Shadows streaming down the stairs (shot 16b)
  s.shadows = Array.from({ length: 14 }, () => {
    const sh = shadowAvatar(0.85);
    s.scene.add(sh.root);
    return sh;
  });

  return s;
}

function buildClubSet() {
  const s = smallSet(new THREE.Color('#08090F'), '#14151C', { hemi: 0.25, keyI: 0.25, sky: '#2a2044', ground: '#0b0c12' });
  const wallM = new THREE.MeshBasicMaterial({ map: gradientBg('#B04DFF', '#FF5BB8') }), sideM = new THREE.MeshBasicMaterial({ map: gradientBg('#4A2A9C', '#00B8D4') });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), wallM);
  back.position.set(0, 7, -10);
  back.receiveShadow = true;
  s.add(back);

  const left = new THREE.Mesh(new THREE.PlaneGeometry(26, 14), sideM);
  left.rotation.y = Math.PI / 2;
  left.position.set(-12, 7, 3);
  s.add(left);

  const right = new THREE.Mesh(new THREE.PlaneGeometry(26, 14), sideM);
  right.rotation.y = -Math.PI / 2;
  right.position.set(12, 7, 3);
  s.add(right);

  // DJ table
  const djTable = rbox(5.6, 2.2, 2.0, '#222633');
  djTable.position.set(0, 1.1, -7.2);
  s.add(djTable);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(5.65, 0.14, 2.05), emis('#00E5FF'));
  trim.position.set(0, 2.15, -7.2);
  s.add(trim);
  for (const dx of [-1.4, 1.4]) {
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.12, 24), mat('#11131A', { r: 0.4 }));
    deck.position.set(dx, 2.26, -7.2);
    s.add(deck);
  }

  // Coloured point lights
  const cols = ['#FF2E88', '#00E5FF', '#B04DFF', '#FFE600'];
  const lPos = [[-6, 8, -4], [6, 8, -4], [-6, 8, 4], [6, 8, 4]];
  const lights = cols.map((col, i) => {
    const pl = new THREE.PointLight(col, 45, 24, 1.4);
    pl.position.set(...lPos[i]);
    s.add(pl);
    return pl;
  });

  // 38 wall shadow dancers (back wall left/right of DJ, plus left and right walls)
  const dancers = [];
  const addDancer = (x, y, z, yaw, seed) => {
    const d = shadowAvatar(0.85);
    d.home = [x, y, z, yaw];
    d.seed = seed;
    s.add(d.root);
    dancers.push(d);
  };
  let seed = 0;
  for (const x of [-10.2, -7.4, -4.6, 4.6, 7.4, 10.2]) {
    addDancer(x, 0, -9.85, 0, seed++ * 0.7);
    addDancer(x, 4.8, -9.85, 0, seed++ * 0.7);
  }
  for (const z of [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5]) {
    addDancer(-11.85, 0, z, Math.PI / 2, seed++ * 0.7);
    addDancer(-11.85, 4.8, z, Math.PI / 2, seed++ * 0.7);
    addDancer(11.85, 0, z, -Math.PI / 2, seed++ * 0.7);
    addDancer(11.85, 4.8, z, -Math.PI / 2, seed++ * 0.7);
  }

  const pete = shadowAvatar(0.9);
  s.add(pete.root);
  const ozzie = makeOzzie();
  s.add(ozzie.root);

  return { scene: s, lights, trim, dancers, pete, ozzie };
}

// ---------- reset ----------
function resetAll(t) {
  const b = B();
  T.resetC(b.ozzie); OFF(b.ozzie); setCastShadow(b.ozzie, true);
  T.resetC(b.pete); OFF(b.pete); b.peteBag.visible = false;
  OFF(b.hero); OFF(b.pup); for (const x of [b.sw, b.sw1, b.dust, ...b.rings]) x.visible = false; b.clockSet.visible = false;
  b.note.visible = false; b.sheet.visible = false;
  if (b.blanket) { b.blanket.position.set(-7.5, 1.8, -2.6); b.blanket.rotation.set(0, 0, 0); }
  // Morning bedroom lighting default
  b.scene.background.set('#1d2433');
  if (b.hemi) b.hemi.intensity = 1.0;
  if (b.key) { b.key.intensity = 2.4; b.key.color.set('#FFF1DE'); }
  if (b.lamp) b.lamp.intensity = 18;

  const d = D();
  T.resetTown(d);
  T.resetC(d.ozzie); OFF(d.ozzie);
  T.resetC(d.mailman); OFF(d.mailman);
  T.resetC(d.mailShadow); OFF(d.mailShadow);
  d.kids.forEach(({ k, sh }) => { T.resetC(k); OFF(k); T.resetC(sh); OFF(sh); });
  d.nbBrooms.forEach((br) => (br.visible = false));
  d.arrows.forEach((a) => (a.visible = false));
  d.dawnShadows.forEach((sh) => { T.resetC(sh); OFF(sh); });
  d.dishes.forEach((ds) => ds.position.set(0, -200, 0));
  d.droppedBag.position.set(0, -200, 0);

  const k = K();
  TW.resetTower(k);
  TW.sky(k, 'sunset');
  T.resetC(k.ozzie); OFF(k.ozzie);
  k.spill.visible = false;
  k.doorLight.intensity = 0;
  k.shadows.forEach((sh) => { T.resetC(sh); OFF(sh); });

  const c = C();
  T.resetC(c.ozzie); OFF(c.ozzie);
  T.resetC(c.pete); OFF(c.pete);
  c.dancers.forEach((dn) => {
    T.resetC(dn);
    wallShadow(dn, dn.home[0], dn.home[1], dn.home[2], dn.home[3]);
  });
  const frozen = t >= CUES.mute[0];
  c.lights.forEach((pl, i) => {
    pl.intensity = frozen ? 16 : 36 + 22 * Math.sin(t * 9 + i * 1.4);
  });
  c.trim.material.color.set(frozen ? '#1C3B47' : '#00E5FF');
}

// ---------- helpers ----------
function onStairs(c, P, run = 1, down = false) {
  const { pos, yaw } = TW.stairAt(P);
  c.root.position.set(...pos);
  c.root.rotation.y = yaw + (down ? Math.PI : 0);
  TW.walkSimple(c, P / TR * Math.PI, 0.55 * run);
  c.torso.rotation.x = 0.2 * run;
}

// ---------- shots (19-shot list) ----------
function buildShots() {
  const PH_TOP = floorP(5) + 0.8;
  const [TX, TY, TZ] = TW.stairAt(PH_TOP).pos;

  return [
    // 1. Morning street, shadows sweeping while kids stand idle (cover tag: FLAT PETE)
    {
      t: [0, F('and last night')], set: 'day', cover: true,
      cam: [[22, 10, 6], [24, 9.6, 5.4], [22, 0.5, -5.4], [24, 0.5, -5.4], 50],
      act(lt, t) {
        D().kids.forEach(({ k, sh }, i) => {
          const x = 12 + i * 6;
          place(k, x, 0.3, -8.2, 0);
          idle(k, t, i);
          k.setFace(blinkAt(t, i) ? 'blink' : 'smile');
          layFloor(sh, x + 0.6, 0.55, -7.6, Math.PI + 0.25);
          sweepAnim(sh, t, i * 1.1);
        });
      },
    },

    // 2. Bedroom at night: shadow with tiny suitcase slides along the wall and out under the door
    {
      t: [F('and last night'), F('my name is ozzie')], set: 'bed',
      cam: [[-1.5, 4.2, 5.5], [0.5, 3.8, 4.2], [-0.5, 2.8, -7.8], [1.8, 2.5, -7.8], 44],
      act(lt, t) {
        const b = B();
        b.scene.background.set('#0B0F1C');
        if (b.hemi) b.hemi.intensity = 0.35;
        if (b.key) { b.key.intensity = 0.7; b.key.color.set('#7A92CC'); }
        if (b.lamp) b.lamp.intensity = 6;
        const k = clamp01(lt / 2.6);
        const x = lerp(-4.5, 2.5, smooth(k));
        const duck = k > 0.72 ? smooth((k - 0.72) / 0.28) : 0;
        wallShadow(b.pete, x, -duck * 2.2, -7.78, 0, 1);
        b.pete.root.scale.y = 1 - 0.7 * duck;
        T.walkSimple(b.pete, lt * 10, 0.45);
        b.peteBag.visible = true;
        b.pete.armR.rotation.x = 0.1;
      },
    },

    // 3. INTRO_CU: Ozzie in bed, smile, blink
    {
      t: [F('my name is ozzie'), F('my shadow')], set: 'bed',
      cam: [[-3.8, 4.8, -0.4], [-4.2, 4.6, -1.0], [-7.5, 4.0, -4.6], [-7.5, 4.0, -4.6], 38],
      act(lt, t) {
        const h = B().ozzie;
        place(h, -7.5, 1.5, -4.6, 0.55);
        h.pelvis.position.y = 1.1;
        h.legL.rotation.x = h.legR.rotation.x = -Math.PI / 2;
        idle(h, t);
        h.setFace(blinkAt(t, 0.4) ? 'blink' : (t > F('and i have') ? 'grin' : 'smile'));
      },
    },

    // 4. Desk: Flat Pete's shadow hand writes on worksheet in a neat grid
    {
      t: [F('my shadow'), F('then this morning')], set: 'bed',
      cam: [[6.2, 6.2, -2.0], [6.6, 5.8, -2.6], [8.0, 3.9, -5.3], [8.0, 3.85, -5.3], 36],
      act(lt, t) {
        const b = B();
        b.sheet.visible = true;
        const p = b.pete;
        wallShadow(p, 9.8, 1.2, -7.75, -0.35, 1);
        p.torso.rotation.x = 0.35;
        p.armR.rotation.x = -1.25 + 0.15 * Math.sin(t * 14);
        p.armR.rotation.z = -0.35 + 0.25 * Math.sin(t * 4);
      },
    },

    // 5. Messy bed & close-up of grey chalk note on the pillow
    {
      t: [F('then this morning'), F('i looked down')], set: 'bed',
      camf(t) {
        const k = smooth(clamp01((t - F('and on my pillow')) / 1.4));
        return [
          lerp3([-3.6, 4.8, -0.8], [-7.4, 4.3, -4.8], k),
          lerp3([-7.5, 2.2, -4.4], [-7.5, 2.38, -6.6], k),
          lerp(42, 34, k),
        ];
      },
      act(lt, t) {
        const b = B();
        b.note.visible = true;
        if (b.blanket) { b.blanket.rotation.y = 0.28; b.blanket.rotation.z = -0.1; b.blanket.position.set(-7.1, 1.85, -2.3); }
      },
    },

    // 6. Low angle on Ozzie's feet: NO shadow under him or on the wall
    {
      t: [F('i looked down'), F('out on the street')], set: 'bed',
      cam: [[2.0, 1.2, 0.8], [1.4, 1.3, 0.0], [0, 1.4, -4.6], [0, 1.6, -4.6], 40],
      act(lt, t) {
        const h = B().ozzie;
        place(h, 0, 0, -4.5, 0.15);
        setCastShadow(h, false);
        idle(h, t);
        h.head.rotation.x = 0.35;
        h.setFace('shock');
      },
    },

    // 7. Street: kids with sweeping shadows, then mailman holding bag while shadow walks ahead
    {
      t: [F('out on the street'), F('so i followed')], set: 'day',
      camf(t) {
        const k = smooth(clamp01((t - F('even the mailman')) / 1.4));
        return [
          lerp3([246, 9, 4.5], [266, 8.4, 5.5], k),
          lerp3([246, 0.8, -5.6], [266.5, 0.8, -6.6], k),
          46,
        ];
      },
      act(lt, t) {
        D().kids.slice(0, 3).forEach(({ k, sh }, i) => {
          const x = 240 + i * 6;
          place(k, x, 0.3, -8.2, 0);
          idle(k, t, i);
          layFloor(sh, x + 0.6, 0.55, -7.6, Math.PI + 0.25);
          sweepAnim(sh, t, i * 1.3);
        });
        const m = D().mailman;
        place(m, 261.5, 0.3, -8.2, Math.PI / 2);
        idle(m, t, 3);
        m.setFace('flat');
        const walk = clamp01((t - F('his shadow does')) / 3.2);
        layFloor(D().mailShadow, lerp(263.2, 270, walk), 0.55, -7.6, Math.PI + 0.25);
        flatWalk(D().mailShadow, t * 8);
      },
    },

    // 8. Chalk arrows on the asphalt leading toward the old tower
    {
      t: [F('so i followed'), F('up two hundred')], set: 'day',
      camf(t) {
        const k = smooth(clamp01((t - F('so i followed')) / 3.6));
        const x = lerp(12, -52, k);
        return [[x + 12, 5.8, 8.5], [x - 6, 1.4, -1.5], 48];
      },
      act(lt, t) {
        D().arrows.forEach((a) => (a.visible = true));
        const k = clamp01(lt / 3.6);
        const h = D().ozzie;
        place(h, lerp(10, -56, k), 0.04, lerp(0, -3.0, Math.max(0, k - 0.7) / 0.3), -Math.PI / 2);
        T.walkSimple(h, lt * 10, 0.5);
        h.setFace('determined');
      },
    },

    // 9. Stairwell from below, hero climbing, then slumped at the top
    {
      t: [F('up two hundred'), F('there was a door')], set: 'tower',
      camf(t) {
        if (t < F('by the top')) {
          const P = floorP(4) + 2 + (t - F('up two hundred')) * 7;
          const { pos } = TW.stairAt(P);
          return [[pos[0] + 2, pos[1] - 3.5, pos[2] + 12], [pos[0], pos[1] + 2.5, pos[2]], 50];
        }
        return [[TX + 2, TY + 5.4, TZ + 13], [TX, TY + 2.4, TZ], 46];
      },
      act(lt, t) {
        const h = K().ozzie;
        if (t < F('by the top')) {
          onStairs(h, floorP(4) + 2 + lt * 7, 1);
          h.setFace('determined');
        } else {
          onStairs(h, PH_TOP, 0);
          h.pelvis.position.y = 1.5;
          h.torso.rotation.x = 0.55;
          h.head.rotation.x = 0.42;
          h.armL.rotation.x = h.armR.rotation.x = 0.2;
          h.setFace('dizzy');
        }
      },
    },

    // 10. Roof door with faint coloured light under the gap
    {
      t: [F('there was a door'), F('inside a club')], set: 'tower',
      cam: [[4, ROOF + 5.2, 21], [3.6, ROOF + 5.0, 19.8], [0, ROOF + 2.8, 7.2], [0, ROOF + 2.8, 7.2], 46],
      act(lt, t) {
        const k = K();
        k.spill.visible = true;
        k.doorLight.intensity = 18 + 6 * Math.sin(t * 10);
        if (t > CUES.door) {
          k.roof.hinge.rotation.y = -0.55 * smooth(clamp01((t - CUES.door) / 0.65));
        }
        const h = k.ozzie;
        place(h, 3.4, ROOF, 10.4, Math.PI - 0.35);
        idle(h, t);
        h.setFace('flat');
      },
    },

    // 11. Inside the club: wide, empty dance floor, dozens of shadows dancing across the walls
    {
      t: [F('inside a club'), F('and in the middle')], set: 'club',
      cam: [[0, 8.6, 14], [0, 8.2, 12.6], [0, 4.0, -9.0], [0, 4.2, -9.0], 60],
      act(lt, t) {
        const c = C();
        c.dancers.forEach((dn) => clubDance(dn, t, dn.seed));
        wallShadow(c.pete, 0, 1.4, -9.85, 0, 1.15);
        clubDance(c.pete, t, 0.5);
        place(c.ozzie, 3.2, 0, 6.4, Math.PI + 0.3);
        idle(c.ozzie, t);
        c.ozzie.setFace('shock');
      },
    },

    // 12. Slow push-in on Flat Pete behind the DJ table
    {
      t: [F('and in the middle'), F('the music stopped')], set: 'club',
      cam: [[0.4, 4.6, 1.0], [0.2, 4.4, -2.5], [0, 4.2, -9.5], [0, 4.4, -9.5], 40],
      act(lt, t) {
        const c = C();
        c.dancers.forEach((dn) => clubDance(dn, t, dn.seed));
        wallShadow(c.pete, 0, 1.4, -9.85, 0, 1.15);
        clubDance(c.pete, t, 0.5);
        c.pete.armL.rotation.x = c.pete.armR.rotation.x = -0.8;
      },
    },

    // 13. The music stopped: lights freeze, Ozzie in doorway, worried face
    {
      t: [F('the music stopped'), F('ozzie he said')], set: 'club',
      cam: [[-1.4, 4.4, 1.2], [-1.2, 4.3, 1.8], [0, 4.0, 7.5], [0, 4.0, 7.5], 40],
      act(lt, t) {
        const c = C();
        c.dancers.forEach((dn) => { dn.armL.rotation.z = 0.15; dn.armR.rotation.z = -0.15; });
        wallShadow(c.pete, 0, 1.4, -9.85, 0, 1.15);
        place(c.ozzie, 0, 0, 7.5, Math.PI);
        idle(c.ozzie, t);
        c.ozzie.setFace('shiver');
      },
    },

    // 14. Dialogue shot/reverse: Flat Pete vs Ozzie
    {
      t: [F('ozzie he said'), F('every shadow in')], set: 'club',
      camf(t) {
        const tOz = F('come home');
        const tPt2 = F('exactly');
        if (t < tOz) return [[0.6, 4.6, -1.6], [0, 4.2, -9.8], 38];
        if (t < tPt2) return [[-1.3, 4.2, 1.4], [0, 4.0, 7.5], 38];
        const k = smooth(clamp01((t - tPt2) / 3.8));
        return [[-0.4, 4.7, lerp(-1.8, -3.8, k)], [0, 4.3, -9.8], 36];
      },
      act(lt, t) {
        const c = C();
        wallShadow(c.pete, 0, 1.4, -9.85, 0, 1.15);
        c.pete.head.rotation.z = 0.06 * Math.sin(t * 2.5);
        place(c.ozzie, 0, 0, 7.5, Math.PI);
        idle(c.ozzie, t);
        c.ozzie.setFace(t > F('come home') && t < F('exactly') ? 'shout' : 'shiver');
      },
    },

    // 15. Every shadow in the room turned to look at me
    {
      t: [F('every shadow in'), F('then one by one')], set: 'club',
      cam: [[0, 4.8, 9.8], [0, 4.7, 9.0], [0, 4.0, -9.0], [0, 4.0, -9.0], 56],
      act(lt, t) {
        const c = C();
        const turn = smooth(clamp01((t - F('turned to look')) / 0.25));
        c.dancers.forEach((dn, i) => {
          const baseYaw = dn.home[3];
          const lookYaw = Math.atan2(0 - dn.home[0], 7.5 - dn.home[2]);
          wallShadow(dn, dn.home[0], dn.home[1], dn.home[2], lerp(baseYaw, lookYaw * 0.25 + baseYaw * 0.75, turn));
          dn.head.rotation.y = lerp(i % 2 ? 0.5 : -0.5, 0, turn);
          dn.head.rotation.z = turn * (dn.home[0] > 0 ? 0.18 : -0.18);
        });
        wallShadow(c.pete, 0, 1.4, -9.85, 0, 1.15);
      },
    },

    // 16a. They slid off the walls
    {
      t: [F('then one by one'), F('down the stairs')], set: 'club',
      cam: [[0, 4.8, 10.5], [0, 4.5, 9.8], [0, 3.2, -4.0], [0, 2.4, -2.0], 56],
      act(lt, t) {
        const c = C();
        c.dancers.forEach((dn, i) => {
          const s = smooth(clamp01((t - CUES.slide - (i % 8) * 0.12) / 0.8));
          const x = lerp(dn.home[0], dn.home[0] * 0.5, s);
          const y = lerp(dn.home[1], 0.08, s);
          const z = lerp(dn.home[2], dn.home[2] + s * 6.5, s);
          if (s < 0.65) {
            wallShadow(dn, x, y, z, dn.home[3]);
          } else {
            layFloor(dn, x, 0.08, z, Math.atan2(-x, 12 - z));
            flatWalk(dn, t * 10 + i);
          }
        });
        wallShadow(c.pete, 0, 1.4, -9.85, 0, 1.15);
      },
    },

    // 16b. Down the stairs
    {
      t: [F('down the stairs'), F('out into the town')], set: 'tower',
      cam: [[2.5, 3.0, 22], [2.2, 2.8, 21], [0, 18, 0], [0, 16, 0], 56],
      act(lt, t) {
        K().shadows.forEach((sh, i) => {
          const P = Math.max(0.5, floorP(2) + 10 - i * 2.6 - lt * 6);
          onStairs(sh, P, 1, true);
          sh.root.scale.set(1, 1, 0.3);
        });
      },
    },

    // 16c. Out into the town at dawn
    {
      t: [F('out into the town'), F('and by sunrise')], set: 'day',
      cam: [[52, 7.0, 14], [48, 6.5, 13], [22, 1.5, 0], [22, 1.5, 0], 50],
      act(lt, t) {
        const d = D();
        T.townSky(d, 'sunset');
        d.dawnShadows.forEach((sh, i) => {
          const x = lerp(8, 56, clamp01((lt + i * 0.08) / 1.5));
          const z = -6 + (i % 5) * 3;
          layFloor(sh, x, 0.08, z, Math.PI / 2);
          flatWalk(sh, t * 12 + i);
        });
      },
    },

    // 17. Sunrise montage: nobody had a clean house (neighbours with brooms, dish stacks, dropped mailbag)
    {
      t: [F('and by sunrise'), F('except me')], set: 'day',
      cam: [[246, 5.2, 5.0], [262, 5.2, 5.0], [250, 2.6, -7.8], [262, 2.6, -7.8], 48],
      act(lt, t) {
        const d = D();
        T.townSky(d, 'sunset');
        d.kids.slice(0, 4).forEach(({ k }, i) => {
          const x = 240 + i * 6;
          place(k, x, 0.3, -8.2, 0.2);
          d.nbBrooms[i].visible = true;
          k.armR.rotation.x = -0.8;
          k.armR.rotation.z = -0.3 + 0.15 * Math.sin(t * 4 + i);
          k.setFace('shiver');
          d.dishes[i].position.set(x - 1.8, 0.3, -9.2);
        });
        place(d.mailman, 264.5, 0.3, -8.2, -0.2);
        d.mailman.setFace('shock');
        d.droppedBag.position.set(266.2, 0.65, -7.4);
      },
    },

    // 18. Except me: tidy bedroom, bed made, floor swept, Ozzie smiling
    {
      t: [F('except me'), F('and flat pete')], set: 'bed',
      cam: [[-0.5, 4.8, 7.6], [-0.5, 4.4, 6.2], [-2.5, 2.8, -3.5], [-2.5, 2.8, -3.5], 44],
      act(lt, t) {
        const h = B().ozzie;
        place(h, -1.5, 0, -2.5, 0.2);
        idle(h, t);
        h.setFace(blinkAt(t, 0.3) ? 'blink' : 'grin');
      },
    },

    // 19. Flat Pete stretched out on the carpet, turning his head to camera
    {
      t: [F('and flat pete'), 999], set: 'bed',
      cam: [[0.6, 7.6, 5.5], [0.5, 7.0, 4.8], [0, 0, -1.6], [0, 0, -1.8], 46],
      act(lt, t) {
        const p = B().pete;
        layFloor(p, 0, 0.12, 0.4, 0.28);
        const turn = smooth(clamp01((t - CUES.cut) / 0.55));
        p.head.rotation.z = -0.45 * turn;
        p.head.rotation.x = 0.35 * turn;
      },
    },
  ];
}

// ---------- render ----------
let glr, ctx, composer, renderPass, bokeh, camera, SHOTS;
function shotAt(t) { return SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) || SHOTS[SHOTS.length - 1]; }

function setState(t, sh) {
  const lt = t - sh.t[0];
  const dur = Math.max(0.01, Math.min(sh.t[1], CUES.duration) - sh.t[0]);
  const k = smooth(clamp01(lt / dur));
  resetAll(t);
  sh.act(lt, t);
  let p, look, fov;
  if (sh.camf) [p, look, fov] = sh.camf(t);
  else { const [from, to, lf, lt2, f] = sh.cam; p = lerp3(from, to, k); look = lerp3(lf, lt2, k); fov = f; }
  if (sh.set === 'day') T.sunAt(D(), look);
  if (sh.set === 'tower') TW.sunAt(K(), look);
  camera.fov = fov;
  camera.position.set(...p);
  camera.lookAt(...look);
  camera.updateProjectionMatrix();
  const scene = S[sh.set].scene;
  renderPass.scene = scene;
  renderPass.camera = camera;
  bokeh.enabled = !!sh.dof;
  if (sh.dof) {
    const target = new THREE.Vector3();
    sh.focusOn().getWorldPosition(target);
    target.y += 0.6;
    bokeh.uniforms.focus.value = camera.position.distanceTo(target);
    bokeh.uniforms.aperture.value = 0.0025;
    bokeh.uniforms.maxblur.value = 0.008;
    bokeh.scene = scene;
    bokeh.camera = camera;
  }
}

function renderFrame(i) {
  const t = i / FPS;
  const sh = shotAt(t);
  setState(t, sh);
  composer.render();
  ctx.drawImage(glr.domElement, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = 'rgb(228,228,228)';
  ctx.fillRect(0, 0, W_, H);
  ctx.restore();
  if (sh.cover) tag('FLAT PETE', 300, '#F8F30C');
  const last = CUES.words[CUES.words.length - 1].e;
  if (t > last + 0.3) tag('THE END', 900, '#F8F30C');
  else drawCaption(t);
}

function box(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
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

// captions: one word at a time, solid box at 69 % height; key nouns in yellow
const KEY = new Set(['shadow', 'shadows', 'chores', 'chalk', 'pete', 'flat', 'ozzie', 'club', 'except', 'me']);
function drawCaption(t) {
  const ws = CUES.words;
  let i = -1;
  for (let j = 0; j < ws.length; j++) if (ws[j].s <= t) i = j;
  if (i < 0 || t > ws[i].e + 0.5) return;
  const w = ws[i].w.replace(/[.,?!"]/g, '');
  const key = KEY.has(w.toLowerCase()) && !(w.toLowerCase() === 'me' && i < ws.length - 30);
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
  await document.fonts.load('700 54px "Segoe UI"');
  await document.fonts.load('900 64px "Segoe UI Black"');
  const out = document.getElementById('c');
  ctx = out.getContext('2d');
  const glc = document.createElement('canvas');
  glc.width = W_; glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false);
  glr.toneMapping = THREE.ACESFilmicToneMapping;
  glr.toneMappingExposure = 1.2;
  glr.outputColorSpace = THREE.SRGBColorSpace;
  glr.shadowMap.enabled = true;
  glr.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(42, W_ / H, 0.1, 600);
  S = { bed: buildBedSet(), day: buildDaySet(), tower: buildTowerSet(), club: buildClubSet() };
  cueHelpers();
  SHOTS = buildShots();
  composer = new EffectComposer(glr);
  composer.setSize(W_, H);
  renderPass = new RenderPass(S.day.scene, camera);
  composer.addPass(renderPass);
  bokeh = new BokehPass(S.day.scene, camera, { focus: 6, aperture: 0.0025, maxblur: 0.008 });
  composer.addPass(bokeh);
  composer.addPass(new OutputPass());
  window.__film.frameCount = Math.round(CUES.duration * FPS);
  window.__film.renderFrame = renderFrame;
}

window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
