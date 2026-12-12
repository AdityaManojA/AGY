// The Blindfold (slug: aw-blindfold) — 86 s story reel.
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import {
  THREE, W_, H, FPS, COL, D2R, clamp01, smooth, lerp, lerp3,
  idle, blinkAt, rbox, emis, mat, sign, avatar, smallSet,
  gradientBg, canvasTex, resetPose,
} from '../party-town/lib.js';
import * as T from '../push-town/street.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = './films/aw-blindfold/';
const OFF = (c) => c.root.position.set(0, -200, 0);

// ---------- cues ----------
let CUES, F;
function cueHelpers() {
  const norm = CUES.words.map((w) => w.w.replace(/[.,?!'"]/g, '').toLowerCase());
  F = (phrase) => {
    const p = phrase.split(' ');
    for (let i = 0; i + p.length <= norm.length; i++) {
      if (p.every((w, k) => norm[i + k] === w)) return CUES.words[i].s;
    }
    throw new Error('no cue ' + phrase);
  };
}

// ---------- character & prop builders ----------
function makeHaru() {
  const c = avatar({ shirt: '#1b1d24', pants: '#1b1d24', shoe: '#111318' });
  c.baseScale = 1.12;
  c.root.scale.setScalar(c.baseScale);

  // Coat tail
  const coat = rbox(2.08, 1.0, 1.08, '#1b1d24', { knit: true });
  coat.position.set(0, -0.15, 0);
  c.torso.add(coat);

  // Spiky white hair (6 small white blocks at jaunty angles)
  const spikes = [
    [0, 1.24, 0, 0.12, 0.2, 0.15],
    [-0.28, 1.22, 0.14, 0.28, 0.3, 0.35],
    [0.28, 1.22, 0.14, -0.25, -0.2, -0.35],
    [-0.24, 1.2, -0.22, -0.3, 0.1, 0.25],
    [0.24, 1.2, -0.22, -0.28, -0.15, -0.28],
    [0, 1.28, -0.15, -0.35, 0, 0.1],
  ];
  spikes.forEach(([x, y, z, rx, ry, rz]) => {
    const sp = rbox(0.42, 0.48, 0.42, '#F4F6FA', { radius: 0.05 });
    sp.position.set(x, y, z);
    sp.rotation.set(rx, ry, rz);
    c.head.add(sp);
  });

  // Black blindfold strip across eyes
  const blindfold = rbox(1.06, 0.4, 1.06, '#0c0c0f', { radius: 0.04 });
  blindfold.position.set(0, 0.69, 0);
  c.head.add(blindfold);
  c.blindfold = blindfold;

  // Bright blue emissive eye squares (revealed when blindfold is off)
  const blueEyes = new THREE.Group();
  for (const sx of [-0.22, 0.22]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.06), new THREE.MeshBasicMaterial({ color: '#5EC8FF', toneMapped: false }));
    eye.position.set(sx, 0.7, 0.53);
    blueEyes.add(eye);
  }
  blueEyes.visible = false;
  c.head.add(blueEyes);
  c.blueEyes = blueEyes;

  return c;
}

function addBlockHair(c, col) {
  const hair = rbox(1.06, 0.28, 1.06, col, { radius: 0.05 });
  hair.position.set(0, 1.16, 0);
  c.head.add(hair);
  const back = rbox(1.04, 0.52, 0.24, col, { radius: 0.04 });
  back.position.set(0, 0.85, -0.42);
  c.head.add(back);
}

function makeKenji() {
  const c = avatar({ shirt: '#24304a', pants: '#1f283d', shoe: '#141619', stripe: '#F8C34A' });
  addBlockHair(c, '#1a1c22');
  c.baseScale = 1.0;
  return c;
}

function makeClassmate(i) {
  const hairCols = ['#6B4423', '#C98B4F', '#8A2E3B', '#3E5C76'];
  const c = avatar({ shirt: '#24304a', pants: '#1f283d', shoe: '#141619', stripe: '#F8C34A' });
  addBlockHair(c, hairCols[i % hairCols.length]);
  c.baseScale = 1.0;
  return c;
}

function makeCurse(scale = 2.5) {
  const c = avatar({ shirt: '#7d8088', pants: '#7d8088', shoe: '#585b62' });
  c.baseScale = scale;
  c.root.scale.setScalar(scale);
  c.setFace('shout');
  for (const [x, y] of [[0, 0.92], [-0.26, 0.72], [0.26, 0.72]]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.12), emis('#B04DFF'));
    eye.position.set(x, y, 0.48);
    c.head.add(eye);
  }
  return c;
}

function makeSword() {
  const g = new THREE.Group();
  const blade = rbox(0.14, 2.4, 0.06, '#DCE4EE', { r: 0.2 });
  blade.position.y = -1.5;
  const guard = rbox(0.48, 0.12, 0.18, '#F8C34A');
  guard.position.y = -0.35;
  const grip = rbox(0.14, 0.55, 0.14, '#22262E');
  grip.position.y = -0.05;
  g.add(blade, guard, grip);
  return g;
}

function makeCake() {
  const g = new THREE.Group();
  const base = rbox(1.1, 0.55, 1.1, '#F7A8C4', { radius: 0.08 });
  base.position.y = 0.28;
  const top = rbox(0.35, 0.3, 0.35, '#E1335D', { radius: 0.05 });
  top.position.y = 0.7;
  g.add(base, top);
  return g;
}

function boardTex(title, lines, accent = '#7FD0F5') {
  return canvasTex(512, 256, (g) => {
    g.fillStyle = '#233B2E';
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 4;
    g.strokeRect(10, 10, 492, 236);
    g.fillStyle = accent;
    g.font = '900 44px "Segoe UI", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(title, 256, 56);
    g.fillStyle = '#F2F5F0';
    g.font = '700 28px "Segoe UI", sans-serif';
    lines.forEach((ln, i) => g.fillText(ln, 256, 118 + i * 44));
  });
}

function diagramTex(step) {
  return canvasTex(512, 256, (g) => {
    g.fillStyle = '#233B2E';
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 4;
    // Draw progressively denser chalk math & diagrams
    g.beginPath();
    g.arc(110, 130, 55, 0, Math.PI * 2);
    g.moveTo(165, 130); g.lineTo(280, 130);
    g.stroke();
    g.fillStyle = '#F8F30C';
    g.font = '700 24px "Segoe UI", sans-serif';
    const labels = [
      ['E = mc^2', 'CURSE = -1', 'LIMIT -> INF'],
      ['d/dx (VOID) = 0', 'PHASE = PI/2', 'X = 1 / 0'],
      ['DOMAIN = {BLUE}', 'SUM(K) = INFINITY', 'Q.E.D.'],
      ['INTEGRAL(F) dt', 'NORM ||v|| -> 0', 'STOP!'],
      ['WAIT...', '11 MINUTES', '???'],
    ][step % 5];
    labels.forEach((txt, i) => g.fillText(txt, 360, 68 + i * 56));
    if (step >= 1) {
      g.strokeStyle = '#7FD0F5';
      g.beginPath();
      for (let x = 40; x < 240; x += 10) {
        const y = 205 + Math.sin(x * 0.08 + step) * 20;
        if (x === 40) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
  });
}

// ---------- poses ----------
const place = (c, x, y, z, yaw = 0) => {
  c.root.position.set(x, y, z);
  c.root.rotation.set(0, yaw, 0);
};

// ---------- sets ----------
let S;
const SC = () => S.school, CT = () => S.city, SK = () => S.sky;

function buildSchoolSet() {
  const s = smallSet(new THREE.Color('#DCE8F2'), '#D8B98A', { hemi: 1.05, keyI: 2.2 });

  // Classroom walls (open box: +Z camera side missing)
  const wallM = mat('#ECEAE0', { r: 0.9 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(34, 14), wallM);
  back.position.set(0, 7, -10);
  back.receiveShadow = true;
  s.add(back);

  const left = new THREE.Mesh(new THREE.PlaneGeometry(26, 14), wallM);
  left.rotation.y = Math.PI / 2;
  left.position.set(-16, 7, 3);
  left.receiveShadow = true;
  s.add(left);

  const right = new THREE.Mesh(new THREE.PlaneGeometry(26, 14), wallM);
  right.rotation.y = -Math.PI / 2;
  right.position.set(16, 7, 3);
  right.receiveShadow = true;
  s.add(right);

  // Window strip on left wall
  const win = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 4.2),
    new THREE.MeshBasicMaterial({ map: gradientBg('#7EC8F0', '#E3F4FC') })
  );
  win.rotation.y = Math.PI / 2;
  win.position.set(-15.9, 6.4, -2);
  s.add(win);

  // Blackboard on back wall
  const boardFrame = rbox(10.8, 5.0, 0.28, '#8A5A3A');
  boardFrame.position.set(0, 5.4, -9.92);
  s.add(boardFrame);

  const boardDefault = boardTex('CURSES 101', ['1. DO NOT PANIC', '2. DO YOUR HOMEWORK']);
  const boardDiagrams = Array.from({ length: 5 }, (_, i) => diagramTex(i));
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(10.2, 4.4),
    new THREE.MeshStandardMaterial({ map: boardDefault, roughness: 0.8 })
  );
  board.position.set(0, 5.4, -9.76);
  s.add(board);

  // Wall clock (for Shot 4)
  const clock = new THREE.Mesh(
    new THREE.CylinderGeometry(1.0, 1.0, 0.2, 32),
    mat('#F4F6FA', { r: 0.4 })
  );
  clock.rotation.x = Math.PI / 2;
  clock.position.set(7.2, 7.2, -9.86);
  s.add(clock);
  const clockFace = sign([['10:45', 80, '#E1335D', 128]], 1.7, 1.7, { w: 256, h: 256, bg: '#ffffff' });
  clockFace.position.set(7.2, 7.2, -9.74);
  s.add(clockFace);

  // Haru's teacher desk + cake
  const teacherDesk = rbox(4.6, 1.8, 2.2, '#A87C52');
  teacherDesk.position.set(0, 0.9, -5.5);
  s.add(teacherDesk);
  const cake = makeCake();
  cake.position.set(1.1, 1.8, -5.3);
  s.add(cake);

  // 6 student desks (2 rows of 3)
  const deskPos = [[-5, 0.5], [0, 0.5], [5, 0.5], [-5, 4.5], [0, 4.5], [5, 4.5]];
  deskPos.forEach(([x, z]) => {
    const d = rbox(2.2, 1.6, 1.4, '#C79A6B');
    d.position.set(x, 0.8, z);
    s.add(d);
  });

  // Characters
  const haru = makeHaru();
  s.add(haru.root);
  const kenji = makeKenji();
  s.add(kenji.root);
  const mates = Array.from({ length: 4 }, (_, i) => {
    const m = makeClassmate(i);
    s.add(m.root);
    return m;
  });
  const principal = avatar({ shirt: '#4A505C', pants: '#2A2E36', shoe: '#141619', extra: 'stache' });
  addBlockHair(principal, '#9AA2AE');
  principal.baseScale = 1.0;
  s.add(principal.root);

  const cakeLady = avatar({ shirt: '#F7A8C4', pants: '#3A3F4B', shoe: '#222', stripe: '#ffffff' });
  addBlockHair(cakeLady, '#7A4E2A');
  cakeLady.baseScale = 1.0;
  s.add(cakeLady.root);

  const curse = makeCurse(1.15);
  s.add(curse.root);

  return {
    scene: s, board, boardDefault, boardDiagrams, cake,
    haru, kenji, mates, principal, cakeLady, curse,
  };
}

function buildCitySet() {
  const s = T.buildTown();
  s.nightBg = gradientBg('#0B1430', '#2A3A6A');
  s.blueBg = new THREE.Color('#1E7BFF');

  // Warm street-light PointLights so characters read against the dark night
  const streetLights = [-24, -12, 0, 12].map((z) => {
    const pl = new THREE.PointLight('#FFD27A', 36, 30, 1.3);
    pl.position.set(0, 8.5, z);
    s.scene.add(pl);
    return pl;
  });

  // Train station on the street front (z = -21, front face z = -15); hide the town blocks it replaces
  s.scene.children.forEach((o) => { if (o.position.z < -12 && Math.abs(o.position.x) < 20) o.visible = false; });
  const station = rbox(30, 8, 12, '#6f7788');
  station.position.set(0, 4, -21);
  s.scene.add(station);

  const stDoor = rbox(7, 4.6, 0.4, '#1b2234');
  stDoor.position.set(0, 2.3, -14.9);
  s.scene.add(stDoor);

  const stSign = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 2.4),
    new THREE.MeshBasicMaterial({
      map: canvasTex(512, 160, (g) => {
        g.fillStyle = '#141619';
        g.fillRect(0, 0, 512, 160);
        g.strokeStyle = '#FFE066';
        g.lineWidth = 8;
        g.strokeRect(6, 6, 500, 148);
        g.fillStyle = '#FFE066';
        g.font = '900 84px "Segoe UI Black", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('STATION', 256, 84);
      }),
    })
  );
  stSign.position.set(0, 6.4, -14.75);
  s.scene.add(stSign);

  // Characters
  const haru = makeHaru();
  s.scene.add(haru.root);
  const kenji = makeKenji();
  s.scene.add(kenji.root);
  const mates = Array.from({ length: 4 }, (_, i) => {
    const m = makeClassmate(i);
    s.scene.add(m.root);
    return m;
  });

  // Swords for Kenji & classmates, plus a standalone dropped sword for Shot 11
  const kenjiSword = makeSword();
  kenji.armR.add(kenjiSword);
  kenjiSword.position.set(0, -1.9, 0.15);

  const mateSwords = mates.map((m) => {
    const sw = makeSword();
    m.armR.add(sw);
    sw.position.set(0, -1.9, 0.15);
    return sw;
  });

  const droppedSword = makeSword();
  s.scene.add(droppedSword);

  // Loose blindfold strip for Shot 13 (pulled off)
  const looseBlindfold = rbox(1.1, 0.24, 0.24, '#0c0c0f', { radius: 0.03 });
  s.scene.add(looseBlindfold);

  // 3 small curses (scale 2.5) + 1 big curse (scale 8)
  const smallCurses = Array.from({ length: 3 }, () => {
    const c = makeCurse(2.5);
    s.scene.add(c.root);
    return c;
  });
  const bigCurse = makeCurse(8);
  s.scene.add(bigCurse.root);

  s.streetLights = streetLights;
  s.haru = haru;
  s.kenji = kenji;
  s.mates = mates;
  s.kenjiSword = kenjiSword;
  s.mateSwords = mateSwords;
  s.droppedSword = droppedSword;
  s.looseBlindfold = looseBlindfold;
  s.smallCurses = smallCurses;
  s.bigCurse = bigCurse;

  return s;
}

function buildSkySet() {
  const s = smallSet(new THREE.Color('#0B1430'), '#1E7BFF', { hemi: 1.4, keyI: 2.0 });
  const nightCol = new THREE.Color('#0B1430');
  const blueCol = new THREE.Color('#1E7BFF');
  const haru = makeHaru();
  s.add(haru.root);
  const rim = new THREE.PointLight('#9FE2FF', 30, 20, 1.2);
  rim.position.set(0, 6, 4);
  s.add(rim);
  return { scene: s, haru, nightCol, blueCol };
}

// ---------- reset ----------
function resetAvatar(c, face = 'smile') {
  resetPose(c);
  c.root.visible = true;
  c.root.scale.setScalar(c.baseScale ?? 1);
  c.setFace(face);
  OFF(c);
}

function resetAll() {
  const sc = SC();
  resetAvatar(sc.haru, 'smug');
  sc.haru.blindfold.visible = true;
  sc.haru.blueEyes.visible = false;
  resetAvatar(sc.kenji, 'shock');
  sc.mates.forEach((m) => resetAvatar(m, 'smile'));
  resetAvatar(sc.principal, 'determined');
  resetAvatar(sc.cakeLady, 'smile');
  resetAvatar(sc.curse, 'shout');
  sc.board.material.map = sc.boardDefault;
  sc.cake.visible = true;

  const ct = CT();
  T.resetTown(ct);
  ct.gymmers.forEach(OFF); // resetTown leaves the gym extras at the origin, in the middle of our shots
  ct.scene.background = ct.nightBg;
  ct.hemi.intensity = 0.6;
  ct.key.intensity = 0.8;
  ct.key.color.set('#AFC2FF');
  resetAvatar(ct.haru, 'smug');
  ct.haru.blindfold.visible = true;
  ct.haru.blueEyes.visible = false;
  resetAvatar(ct.kenji, 'shock');
  ct.mates.forEach((m) => resetAvatar(m, 'determined'));
  ct.kenjiSword.visible = false;
  ct.mateSwords.forEach((sw) => (sw.visible = false));
  ct.droppedSword.position.set(0, -200, 0);
  ct.droppedSword.rotation.set(0, 0, 0);
  ct.looseBlindfold.position.set(0, -200, 0);
  ct.looseBlindfold.rotation.set(0, 0, 0);
  ct.smallCurses.forEach((c) => resetAvatar(c, 'shout'));
  resetAvatar(ct.bigCurse, 'shout');

  const sk = SK();
  resetAvatar(sk.haru, 'smug');
  sk.haru.blindfold.visible = false;
  sk.haru.blueEyes.visible = true;
  sk.scene.background.copy(sk.nightCol);
}

// ---------- shots (20-shot list) ----------
function buildShots() {
  const seatPos = [[-5, 0.5], [5, 0.5], [-5, 4.5], [5, 4.5]];

  return [
    // 1. Cover: slow push on Haru from the front, blindfold on, smug. Cover tag: THE BLINDFOLD
    {
      t: [0, F('my name is kenji')], set: 'school', cover: true,
      cam: [[0, 4.5, 2.5], [0, 4.5, 0.2], [0, 4.3, -5.5], [0, 4.3, -5.5], 40],
      act(lt, t) {
        const h = SC().haru;
        place(h, 0, 0, -5.5, 0);
        idle(h, t);
        h.setFace('smug');
      },
    },

    // 2. Kenji at his desk, mid shot, nervous
    {
      t: [F('my name is kenji'), F('hes called sensei haru')], set: 'school',
      cam: [[1.6, 4.2, 6.2], [1.2, 4.1, 5.4], [0, 3.6, 0.5], [0, 3.6, 0.5], 40],
      act(lt, t) {
        const k = SC().kenji;
        place(k, 0, 0, 0.5, 0);
        idle(k, t, 1.2);
        k.setFace('shiver');
      },
    },

    // 3. Haru close-up, spiky white hair reads against the lit blackboard
    {
      t: [F('hes called sensei haru'), F('he eats cake')], set: 'school',
      cam: [[-1.0, 4.7, -0.5], [-0.4, 4.7, -1.0], [0, 4.6, -5.5], [0, 4.6, -5.5], 28],
      act(lt, t) {
        const h = SC().haru;
        place(h, 0, 0, -5.5, 0.15);
        idle(h, t);
        h.setFace('smug');
      },
    },

    // 4. Haru at his desk eating cake (arm to mouth loop), clock on wall
    {
      t: [F('he eats cake'), F('our city is full')], set: 'school',
      cam: [[-2.4, 5.2, 2.5], [-1.8, 5.0, 1.8], [1.6, 4.6, -6.5], [1.8, 4.8, -6.5], 46],
      act(lt, t) {
        const h = SC().haru;
        place(h, 0, 0, -5.5, 0);
        idle(h, t);
        const bite = 0.5 + 0.5 * Math.sin(t * 6.5);
        h.armR.rotation.x = lerp(-0.8, -1.9, bite);
        h.armR.rotation.z = lerp(-0.2, 0.35, bite);
        h.head.rotation.x = lerp(0.1, -0.1, bite);
        h.setFace('grin');
      },
    },

    // 5. Wide night street, the station, small grey curses lurking at the entrance
    {
      t: [F('our city is full'), F('we fight them')], set: 'city',
      cam: [[0, 7.5, 12.0], [0, 7.0, 9.0], [0, 4.5, -13.0], [0, 4.5, -13.0], 56],
      act(lt, t) {
        CT().smallCurses.forEach((c, i) => {
          const x = -5.5 + i * 5.5;
          place(c, x, 0.3, -11 + (i % 2) * 1.5, (i - 1) * 0.25);
          idle(c, t, i * 1.3);
          c.setFace('shout');
        });
      },
    },

    // 6. Classmates swing swords badly; Haru raises ONE finger, a curse pops (scale to 0)
    {
      t: [F('we fight them'), F('once he explained')], set: 'city',
      camf(t) {
        if (t < F('haru fights them')) {
          return [[0, 5.5, 6.5], [0, 3.8, -6.0], 48];
        }
        return [[7.5, 5.6, 6.0], [3.2, 5.0, -2.5], 44];
      },
      act(lt, t) {
        const ct = CT();
        ct.kenjiSword.visible = true;
        ct.mateSwords.forEach((sw) => (sw.visible = true));

        // Classmates swinging wildly
        ct.mates.forEach((m, i) => {
          place(m, -4.5 + i * 3.0, 0, -2.0, Math.PI);
          m.armR.rotation.x = -1.2 + Math.sin(t * 9 + i * 1.7) * 0.9;
          m.armR.rotation.z = Math.cos(t * 7 + i) * 0.4;
          m.setFace('shout');
        });
        place(ct.kenji, -1.5, 0, 0.5, Math.PI);
        ct.kenji.armR.rotation.x = -1.0 + Math.sin(t * 10) * 0.8;
        ct.kenji.setFace('shock');

        // Haru raises one finger
        place(ct.haru, 3.2, 0, -2.5, Math.PI - 0.25);
        idle(ct.haru, t);
        const popStart = F('one finger');
        if (t >= F('haru fights them')) {
          ct.haru.armR.rotation.x = -2.6;
          ct.haru.armR.rotation.z = -0.15;
        }
        const popK = clamp01((t - popStart) / 0.35);
        const c = ct.smallCurses[0];
        place(c, 0.5, 0, -9.0, 0);
        c.root.scale.setScalar(2.5 * (1 - smooth(popK)));
      },
    },

    // 7. THE EXPLANATION MEME: blackboard fills with chalk diagrams; students & curse go dizzy
    {
      t: [F('once he explained'), F('why the blindfold')], set: 'school',
      camf(t) {
        if (t < F('nobody understood')) {
          return [[-1.5, 4.8, 1.5], [0, 4.8, -8.0], 46];
        }
        return [[0, 5.2, 10.5], [0, 3.6, 0.5], 50];
      },
      act(lt, t) {
        const sc = SC();
        const step = Math.floor(lt / 1.2) % sc.boardDiagrams.length;
        sc.board.material.map = sc.boardDiagrams[step];

        place(sc.haru, -3.5, 0, -7.2, 0.4);
        sc.haru.armR.rotation.x = -1.5 + 0.35 * Math.sin(t * 7);
        sc.haru.setFace('grin');

        const dizzyStart = F('eleven minutes');
        sc.kenji.setFace(t > dizzyStart ? 'dizzy' : 'shock');
        place(sc.kenji, 0, 0, 0.5, Math.PI);

        sc.mates.forEach((m, i) => {
          place(m, seatPos[i][0], 0, seatPos[i][1], Math.PI);
          m.setFace(t > dizzyStart + i * 0.25 ? 'dizzy' : 'determined');
        });

        place(sc.curse, 0, 0, 4.5, Math.PI);
        sc.curse.setFace(t > F('not even the curse') ? 'dizzy' : 'shout');
      },
    },

    // 8. Kenji asks, Haru answers (two-shot, then Haru close-up on "i like the fight")
    {
      t: [F('why the blindfold'), F('nobodys seen his eyes')], set: 'school',
      camf(t) {
        if (t < F('i like the fight')) {
          return [[-4.8, 4.4, 2.2], [0, 4.2, -3.5], 42];
        }
        return [[0.6, 4.7, -0.5], [0, 4.6, -5.5], 28];
      },
      act(lt, t) {
        const sc = SC();
        place(sc.kenji, -1.6, 0, -1.5, Math.PI - 0.3);
        idle(sc.kenji, t);
        sc.kenji.setFace('shock');

        place(sc.haru, 0.8, 0, -5.5, -0.2);
        idle(sc.haru, t);
        sc.haru.setFace('smug');
      },
    },

    // 9. Quick cuts: principal (stache), a curse, cake shop lady, each squinting at Haru
    {
      t: [F('nobodys seen his eyes'), F('then one night')], set: 'school',
      camf(t) {
        if (t < F('not the principal')) return [[0.8, 4.6, -0.4], [0, 4.6, -5.5], 30];
        if (t < F('not the curses')) return [[-3.2, 4.2, 1.5], [-3.2, 4.1, -3.5], 34];
        if (t < F('not even the cake shop lady')) return [[0, 4.3, 1.5], [0, 4.2, -3.5], 34];
        return [[3.2, 4.2, 1.5], [3.2, 4.1, -3.5], 34];
      },
      act(lt, t) {
        const sc = SC();
        place(sc.haru, 0, 0, -5.5, 0);
        sc.haru.setFace('smug');

        place(sc.principal, -3.2, 0, -3.5, 0);
        sc.principal.head.rotation.y = 0.25;
        sc.principal.setFace('determined');

        place(sc.curse, 0, 0, -3.5, 0);
        sc.curse.head.rotation.y = -0.2;
        sc.curse.setFace('determined');

        place(sc.cakeLady, 3.2, 0, -3.5, 0);
        sc.cakeLady.head.rotation.y = -0.25;
        sc.cakeLady.setFace('determined');
      },
    },

    // 10. Big Curse rises behind the station, lands on the roof (camera shake at CUES.rumble)
    {
      t: [F('then one night'), F('the whole class froze')], set: 'city',
      camf(t) {
        const rk = clamp01((t - CUES.rumble) / 0.6);
        const shake = rk > 0 && rk < 1 ? Math.sin(t * 58) * 0.7 * (1 - rk) : 0;
        return [[shake, 10.0 + shake * 0.5, 34.0], [0, 26.0, -21.0], 70];
      },
      act(lt, t) {
        const rise = smooth(clamp01(lt / 2.2));
        const c = CT().bigCurse;
        place(c, 0, lerp(-30, 8, rise), -21, 0);
        c.setFace('shout');
      },
    },

    // 11. Whole class froze; Kenji drops his sword twice
    {
      t: [F('the whole class froze'), F('haru just yawned')], set: 'city',
      cam: [[-1.5, 4.2, 6.5], [-1.5, 4.2, 5.8], [0, 3.2, -2.0], [0, 3.2, -2.0], 46],
      act(lt, t) {
        const ct = CT();
        place(ct.bigCurse, 0, 8, -21, 0);

        ct.mateSwords.forEach((sw) => (sw.visible = true));
        ct.mates.forEach((m, i) => {
          place(m, -5.0 + i * 3.3, 0, -3.0, Math.PI);
          m.setFace('shock');
        });

        place(ct.kenji, 0, 0, -0.5, Math.PI);
        ct.kenji.setFace('shiver');

        const d1 = F('i dropped');
        const d2 = F('twice');
        if (t < d1) {
          ct.kenjiSword.visible = true;
        } else if (t < d2) {
          const k = clamp01((t - d1) / 0.45);
          if (k < 0.7) {
            ct.kenjiSword.visible = false;
            ct.droppedSword.position.set(1.5, lerp(2.2, 0.12, k / 0.7), -0.5);
            ct.droppedSword.rotation.set(Math.PI / 2, 0, 0.4);
          } else {
            ct.kenjiSword.visible = true;
            ct.kenji.torso.rotation.x = 0.45 * (1 - (k - 0.7) / 0.3);
          }
        } else {
          const k = clamp01((t - d2) / 0.45);
          ct.kenjiSword.visible = false;
          ct.droppedSword.position.set(1.5, lerp(2.2, 0.12, k), -0.5);
          ct.droppedSword.rotation.set(Math.PI / 2, 0, 0.4);
        }
      },
    },

    // 12. Haru yawns (head tilt back), turns to Kenji, offers the blindfold end
    {
      t: [F('haru just yawned'), F('pull')], set: 'city',
      cam: [[-0.5, 5.6, 9.5], [-0.3, 5.5, 8.5], [-0.2, 4.6, -2.2], [-0.2, 4.6, -2.2], 46],
      act(lt, t) {
        const ct = CT();
        place(ct.haru, 1.2, 0, -2.2, -Math.PI / 2);
        place(ct.kenji, -1.6, 0, -2.2, Math.PI / 2);
        ct.kenji.setFace('shock');

        if (t < F('kenji he said')) {
          ct.haru.head.rotation.x = -0.35 * Math.sin(clamp01(lt / 0.9) * Math.PI);
          ct.haru.armR.rotation.x = -1.2;
          ct.haru.setFace('shout');
        } else {
          ct.haru.setFace('smug');
          const offer = smooth(clamp01((t - F('he handed me')) / 0.8));
          ct.haru.armL.rotation.x = -1.3 * offer;
          ct.kenji.armR.rotation.x = -1.1 * offer;
        }
      },
    },

    // 13. Close on Kenji's hand pulling the blindfold strip; it slides off Haru's head
    {
      t: [F('pull'), F('domain expansion')], set: 'city',
      cam: [[-0.5, 5.6, 8.5], [-0.3, 5.5, 7.5], [-0.2, 4.8, -2.2], [-0.2, 4.8, -2.2], 44],
      act(lt, t) {
        const ct = CT();
        const k = smooth(clamp01(lt / 1.4));
        place(ct.haru, 1.2, 0, -2.2, -Math.PI / 2);
        place(ct.kenji, -1.6, 0, -2.2, Math.PI / 2);
        ct.haru.blindfold.visible = false;
        ct.haru.blueEyes.visible = true;
        ct.haru.setFace('smug');
        ct.kenji.setFace('shock');
        ct.kenji.armR.rotation.x = lerp(-1.2, -0.6, k);
        ct.looseBlindfold.position.set(lerp(1.0, -0.5, k), lerp(4.8, 3.8, k), -2.2);
        ct.looseBlindfold.rotation.z = k * 0.4;
      },
    },

    // 14. Domain expansion: Haru does hand sign (both arms forward, crossed at wrists), close-up, smug
    {
      t: [F('domain expansion'), F('and for one second')], set: 'city',
      cam: [[0, 5.4, 8.0], [0, 5.3, 6.0], [0, 4.4, -2.2], [0, 4.8, -2.2], 46],
      act(lt, t) {
        const h = CT().haru;
        place(h, 0, 0, -2.2, 0);
        h.blindfold.visible = false;
        h.blueEyes.visible = true;
        h.armL.rotation.set(-1.35, 0, -0.32);
        h.armR.rotation.set(-1.35, 0, 0.32);
        h.setFace('smug');
        if (t > CUES.flash) CT().scene.background = CT().blueBg;
      },
    },

    // 15. Everything goes ocean blue, flash at CUES.flash, slow 360 orbit around Haru
    {
      t: [F('and for one second'), F('the curse didnt fight')], set: 'sky',
      camf(t) {
        const lt = t - F('and for one second');
        const ang = (lt / 4.5) * Math.PI * 2;
        const r = 6.5;
        return [[Math.sin(ang) * r, 4.8, Math.cos(ang) * r], [0, 4.2, 0], 42];
      },
      act(lt, t) {
        const sk = SK();
        const k = 1; // already blue: the sky turned on the domain clip's impact
        sk.scene.background.copy(sk.nightCol).lerp(sk.blueCol, k);
        place(sk.haru, 0, 0, 0, 0);
        sk.haru.armL.rotation.set(-1.35, 0, -0.32);
        sk.haru.armR.rotation.set(-1.35, 0, 0.32);
        sk.haru.setFace('smug');
      },
    },

    // 16. City (blue): The Curse bows (torso.rotation.x to 1.0) then shrinks to 0 by "gone"
    {
      t: [F('the curse didnt fight'), F('everybody in this city')], set: 'city',
      cam: [[0, 10.0, 36.0], [0, 10.0, 32.0], [0, 28.0, -21.0], [0, 22.0, -21.0], 70],
      act(lt, t) {
        const ct = CT();
        ct.scene.background = ct.blueBg;
        const c = ct.bigCurse;
        place(c, 0, 8, -21, 0);
        const bowK = smooth(clamp01((t - F('bowed')) / 0.7));
        c.torso.rotation.x = 1.0 * bowK;
        const goneStart = F('then it was gone');
        const shrinkK = smooth(clamp01((t - goneStart) / 0.65));
        c.root.scale.setScalar(8 * (1 - shrinkK));
      },
    },

    // 17. Wide, the class cheering (arms up)
    {
      t: [F('everybody in this city'), F('except me')], set: 'city',
      cam: [[0, 6.0, 11.0], [0, 5.8, 9.5], [0, 3.6, -2.0], [0, 3.6, -2.0], 52],
      act(lt, t) {
        const ct = CT();
        ct.mates.forEach((m, i) => {
          place(m, -4.5 + i * 3.0, 0, -2.0, 0);
          m.armL.rotation.z = 2.6 + 0.2 * Math.sin(t * 10 + i);
          m.armR.rotation.z = -2.6 - 0.2 * Math.sin(t * 10 + i);
          m.pelvis.position.y = 2 + Math.abs(Math.sin(t * 7 + i)) * 0.4;
          m.setFace('grin');
        });
      },
    },

    // 18. Kenji alone, looking up, not at the curse
    {
      t: [F('except me'), F('because the whole time')], set: 'city',
      cam: [[2.0, 3.6, 6.5], [1.8, 3.6, 5.8], [0, 4.6, -1.5], [0, 4.8, -1.5], 42],
      act(lt, t) {
        const k = CT().kenji;
        place(k, 0, 0, -1.5, 0.25);
        idle(k, t);
        k.head.rotation.x = -0.35;
        k.setFace('shock');
      },
    },

    // 19. Extreme close-up: Haru's bright blue eye squares. Slow push
    {
      t: [F('because the whole time'), F('now haru whispered')], set: 'city',
      cam: [[0, 5.25, 4.4], [0, 5.25, 3.4], [0, 5.2, -2.2], [0, 5.2, -2.2], 30],
      act(lt, t) {
        const h = CT().haru;
        place(h, 0, 0, -2.2, 0);
        h.blindfold.visible = false;
        h.blueEyes.visible = true;
        h.setFace('smug');
      },
    },

    // 20. Haru smiles at camera, blindfold back on; hard cut to black & "THE END" after
    {
      t: [F('now haru whispered'), 999], set: 'city',
      cam: [[0, 5.4, 7.0], [0, 5.3, 6.0], [0, 4.9, -2.2], [0, 4.9, -2.2], 40],
      act(lt, t) {
        const h = CT().haru;
        place(h, 0, 0, -2.2, 0);
        idle(h, t);
        h.blindfold.visible = true;
        h.blueEyes.visible = false;
        h.setFace(blinkAt(t, 0.2) ? 'blink' : 'smile');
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
  if (sh.set === 'city') T.sunAt(CT(), look);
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
  const last = CUES.words[CUES.words.length - 1].e;
  if (t > last + 0.3) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W_, H);
    tag('THE END', 900, '#F8F30C');
    return;
  }
  const sh = shotAt(t);
  setState(t, sh);
  composer.render();
  ctx.drawImage(glr.domElement, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = 'rgb(228,228,228)';
  ctx.fillRect(0, 0, W_, H);
  ctx.restore();

  // White flash overlay at CUES.flash
  const fk = Math.exp(-Math.abs(t - CUES.flash) * 14);
  if (fk > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.95, fk).toFixed(3)})`;
    ctx.fillRect(0, 0, W_, H);
    ctx.restore();
  }

  if (sh.cover) tag('THE BLINDFOLD', 300, '#F8F30C');
  drawCaption(t);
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
const KEY = new Set(['haru', 'kenji', 'blindfold', 'curse', 'curses', 'domain', 'expansion', 'blue', 'eyes', 'except', 'me']);
function drawCaption(t) {
  const ws = CUES.words;
  let i = -1;
  for (let j = 0; j < ws.length; j++) if (ws[j].s <= t) i = j;
  if (i < 0 || t > ws[i].e + 0.5) return;
  const w = ws[i].w.replace(/[.,?!"]/g, '');
  const key = KEY.has(w.toLowerCase()) && !(w.toLowerCase() === 'me' && i < ws.length - 50);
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
  S = { school: buildSchoolSet(), city: buildCitySet(), sky: buildSkySet() };
  cueHelpers();
  SHOTS = buildShots();
  composer = new EffectComposer(glr);
  composer.setSize(W_, H);
  renderPass = new RenderPass(S.school.scene, camera);
  composer.addPass(renderPass);
  bokeh = new BokehPass(S.school.scene, camera, { focus: 6, aperture: 0.0025, maxblur: 0.008 });
  composer.addPass(bokeh);
  composer.addPass(new OutputPass());
  window.__film.frameCount = Math.round(CUES.duration * FPS);
  window.__film.renderFrame = renderFrame;
}

window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
