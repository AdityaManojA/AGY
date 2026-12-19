// The Mirror (slug rb-mirror): 56 s blocky "In This Town" story reel.
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import { THREE, W_, H, FPS, clamp01, smooth, lerp, lerp3, rbox, gradientBg, resetPose, canvasTex } from '../party-town/lib.js';
import * as T from '../push-town/street.js';
import { avatar, hair as animeHair, toonify } from './anime.js';
import {
  makeStone, makeSkyCrack, makeSkyMonster, makeFlameHand, makeFrostHand, makeFrostArm, makeGoldFist,
  makeOpenPalm, makeSpeedLines, makePowerBlast, makeNoteTray, makeDoorProp, makeBookProp,
} from './models.js';
import {
  walkAlong, run, runAlong, panicRun, hitReact, idleBreath,
  wallRun, pointLaugh, hideHands, reachOut, handshake, flexPose, punchPose, sitPose,
} from './motion.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = './films/rb-mirror/';
const OFF = (c) => c.root.position.set(0, -200, 0);
const UX = 140; // Uncle's doorless house x-offset in square scene
const CX = 120, HX = 220, GX = 320; // School canteen, corridor, gym x-offsets in school scene

let CUES, F, HIT, SYS, DROP, M0, M1, BEAT, END;

function cueHelpers() {
  const norm = CUES.words.map((w) => w.w.replace(/[.,?!'"]/g, '').toLowerCase());
  F = (phrase) => {
    const p = phrase.split(' ');
    for (let i = 0; i + p.length <= norm.length; i++) if (p.every((w, k) => norm[i + k] === w)) return CUES.words[i].s;
    throw new Error('no cue ' + phrase);
  };
  HIT = CUES.hits;
  SYS = CUES.sys;
  DROP = CUES.drop;
  M0 = CUES.montage0;
  M1 = CUES.montage_end;
  BEAT = CUES.beat;
  END = CUES.end_card;
}

// ---------- custom expressions + cast ----------
const extraFaceCache = {};
function extraFaceTex(expr, iris) {
  const k = expr + iris;
  if (extraFaceCache[k]) return extraFaceCache[k];
  const tex = canvasTex(576, 512, (g, cw, ch) => {
    const cx = cw / 2, ey = ch * 0.44, dx = 92;
    const ell = (x, y, rx, ry, col) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); };
    const st = (w, fn) => { g.strokeStyle = '#151515'; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); fn(); g.stroke(); };

    if (expr === 'nervous' || expr === 'scared') {
      const wide = expr === 'scared';
      for (const s of [-1, 1]) {
        const x = cx + s * dx;
        ell(x, ey, 44, wide ? 64 : 56, '#fff');
        st(8, () => g.ellipse(x, ey, 44, wide ? 64 : 56, 0, 0, Math.PI * 2));
        ell(x, ey + 4, wide ? 15 : 22, wide ? 19 : 30, iris);
        ell(x, ey + 4, wide ? 7 : 10, wide ? 9 : 14, '#111');
        ell(x + 7, ey - 10, 6, 7, '#fff');
        // Worried raised inner brows
        st(9, () => { g.moveTo(x - s * 42, ey - 62); g.quadraticCurveTo(x, ey - 72, x + s * 40, ey - 84); });
      }
      // Sweat drop(s)
      const drop = (x, y, sc = 1) => {
        g.fillStyle = '#7ED0FF';
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 22 * sc, y + 36 * sc, x, y + 48 * sc);
        g.quadraticCurveTo(x - 22 * sc, y + 36 * sc, x, y);
        g.fill();
      };
      drop(cx + 168, ey - 78, 1.0);
      if (wide) drop(cx - 166, ey - 54, 0.85);
      // Wavy or trembling mouth
      const my = ch * 0.74;
      if (wide) {
        g.fillStyle = '#2A1418';
        g.beginPath();
        g.ellipse(cx, my + 4, 28, 22, 0, 0, Math.PI * 2);
        g.fill();
      } else {
        st(7, () => {
          g.moveTo(cx - 34, my);
          g.quadraticCurveTo(cx - 16, my - 12, cx, my);
          g.quadraticCurveTo(cx + 16, my + 12, cx + 34, my);
        });
      }
    } else if (expr === 'side_sweat') {
      for (const s of [-1, 1]) {
        const x = cx + s * dx;
        ell(x, ey, 44, 54, '#fff');
        st(8, () => g.ellipse(x, ey, 44, 54, 0, 0, Math.PI * 2));
        // Pupils shifted sideways toward +x (toward the smiling kid offering high-five)
        ell(x + 17, ey + 3, 21, 29, iris);
        ell(x + 17, ey + 3, 10, 14, '#111');
        ell(x + 23, ey - 11, 6, 7, '#fff');
        st(9, () => { g.moveTo(x - s * 42, ey - 60); g.quadraticCurveTo(x, ey - 70, x + s * 40, ey - 82); });
      }
      // Large sweat drop on outer temple
      const drop = (x, y, sc = 1) => {
        g.fillStyle = '#7ED0FF';
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 24 * sc, y + 40 * sc, x, y + 54 * sc);
        g.quadraticCurveTo(x - 24 * sc, y + 40 * sc, x, y);
        g.fill();
      };
      drop(cx - 168, ey - 76, 1.15);
      const my = ch * 0.74;
      st(7, () => {
        g.moveTo(cx - 34, my);
        g.quadraticCurveTo(cx - 16, my - 12, cx, my);
        g.quadraticCurveTo(cx + 16, my + 12, cx + 34, my);
      });
    } else if (expr === 'hurt') {
      for (const s of [-1, 1]) {
        const x = cx + s * dx;
        ell(x, ey + 6, 42, 46, '#fff');
        ell(x, ey + 10, 28, 36, iris);
        ell(x, ey + 12, 12, 16, '#16101a');
        ell(x + 8, ey - 4, 7, 8, '#fff');
        // Slanted sad/hurt upper lid & worried brow
        st(10, () => { g.moveTo(x - s * 46, ey - 18); g.lineTo(x + s * 44, ey - 38); });
        st(8, () => { g.moveTo(x - s * 38, ey - 54); g.lineTo(x + s * 36, ey - 74); });
      }
      const my = ch * 0.75;
      st(7, () => { g.moveTo(cx - 28, my + 10); g.quadraticCurveTo(cx, my - 12, cx + 28, my + 10); });
    }
  });
  extraFaceCache[k] = tex;
  return tex;
}

function person(shirt, pants, hcol, o = {}) {
  const iris = o.iris || '#5A341C';
  const c = avatar({ shirt, pants, shoe: o.shoe || '#1E2026', iris, ...o });
  if (!o.noHair) animeHair(c, hcol, o.hair || (o.spiky ? 'spiky' : o.long ? 'long' : 'short'));
  const faceMesh = c.head.children.find((m) => m.geometry && m.geometry.type === 'PlaneGeometry');
  const origSetFace = c.setFace;
  c.setFace = (e) => {
    if (e === 'nervous' || e === 'hurt' || e === 'scared' || e === 'side_sweat') {
      if (faceMesh) faceMesh.material.map = extraFaceTex(e, iris);
    } else {
      origSetFace(e);
    }
  };
  return c;
}

function makeRin() {
  const c = person('#2E6FD8', '#58606E', '#3B281E', { spiky: true, iris: '#3A2618' });
  // Hoodie collar/hood + front kangaroo pocket + small backpack
  const hood = rbox(1.16, 0.36, 0.48, '#2458B0', { radius: 0.1 });
  hood.position.set(0, 1.88, -0.36);
  c.torso.add(hood);
  const pocket = rbox(1.04, 0.5, 0.14, '#2458B0', { radius: 0.06 });
  pocket.position.set(0, 0.45, 0.44);
  c.torso.add(pocket);
  const pack = rbox(1.08, 1.18, 0.52, '#344058', { radius: 0.12 });
  pack.position.set(0, 1.05, -0.62);
  c.torso.add(pack);
  const packPocket = rbox(0.76, 0.52, 0.18, '#263044', { radius: 0.06 });
  packPocket.position.set(0, 0.85, -0.92);
  c.torso.add(packPocket);
  return c;
}

function makeBlaze() {
  const c = person('#C82228', '#1E222A', '#D82828', { spiky: true, iris: '#B83020' });
  const tee = rbox(0.46, 1.75, 0.88, '#1E222A', { radius: 0.06 });
  tee.position.set(0, 1.0, 0.02);
  c.torso.add(tee);
  return c;
}

function makeMrsRao() {
  const c = person('#8E44AD', '#2C2838', '#2A1E1A', { iris: '#3A2820' });
  // Hair bun on back of head
  const bun = rbox(0.62, 0.62, 0.54, '#2A1E1A', { radius: 0.24 });
  bun.position.set(0, 1.1, -0.66);
  c.head.add(bun);
  // Handbag attached to left hand
  const bag = rbox(0.24, 0.58, 0.68, '#8A522E', { radius: 0.08 });
  bag.position.set(0.18, -1.95, 0.08);
  c.armL.add(bag);
  return c;
}

function makeUncle() {
  const c = person('#3A8E48', '#343C48', '#4A3222', { short: true, iris: '#3A281E' });
  c.baseScaleX = 1.44;
  c.baseScale = 1.15;
  // Blocky beard on lower face
  const beard = rbox(0.96, 0.46, 0.34, '#4A3222', { radius: 0.08 });
  beard.position.set(0, 0.26, 0.46);
  c.head.add(beard);
  const door = makeDoorProp();
  door.position.set(-0.25, -1.95, 0.55);
  door.rotation.set(0.78, 0.2, 0);
  c.armR.add(door);
  return c;
}

function makeCoach() {
  const c = person('#1E6091', '#184E77', '#242428', { stripe: '#F4F6F8', cap: '#D62828', noHair: true, iris: '#2E2A24' });
  const cord = rbox(0.55, 0.42, 0.88, '#1E222A', { radius: 0.04 });
  cord.position.set(0, 1.78, 0.04);
  c.torso.add(cord);
  const whistle = rbox(0.18, 0.24, 0.28, '#D8E0E8', { radius: 0.04 });
  whistle.position.set(0, 1.48, 0.5);
  c.torso.add(whistle);
  return c;
}

function makeIceGirl() {
  return person('#F2F6FA', '#3E5470', '#7EC8F8', { long: true, iris: '#2E78D8' });
}

const KID_LOOKS = [
  ['#E67E22', '#2A3446', '#2A221E', false],
  ['#2ECC71', '#26303D', '#7A4E2A', true],
  ['#F1C40F', '#222834', '#3D2A1C', false],
  ['#E84393', '#2E3440', '#C89B4F', true],
  ['#3498DB', '#202630', '#1E2028', false],
  ['#9B59B6', '#2C323E', '#8A3E2A', true],
];
function makeKid(i) {
  const [shirt, pants, hcol, long] = KID_LOOKS[i % KID_LOOKS.length];
  return person(shirt, pants, hcol, { long });
}

// ---------- sets ----------
let S;
function wall(s, w, h, col, x, y, z, ry = 0) {
  const m = rbox(w, h, 0.4, col);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  s.add(m);
  return m;
}

function buildSquareSet() {
  const s = new THREE.Scene();
  s.background = gradientBg('#6AC0F2', '#DCF2FC');
  const hemi = new THREE.HemisphereLight('#E6F0FC', '#7E7464', 1.5);
  s.add(hemi);
  const key = new THREE.DirectionalLight('#FFF2DC', 2.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 120 });
  s.add(key, key.target);

  // Cobblestone plaza floor
  const cobTex = canvasTex(256, 256, (g) => {
    g.fillStyle = '#B8B4AC'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#928E86'; g.lineWidth = 5;
    for (let y = 0; y < 256; y += 64) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
      const off = (y / 64) % 2 ? 32 : 0;
      for (let x = off; x < 256; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); }
    }
  });
  cobTex.wrapS = cobTex.wrapT = THREE.RepeatWrapping;
  cobTex.repeat.set(16, 16);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), new THREE.MeshStandardMaterial({ map: cobTex, roughness: 0.92 }));
  plaza.rotation.x = -Math.PI / 2; plaza.receiveShadow = true; s.add(plaza);

  // Town buildings framing the square
  const bCols = ['#D8B89A', '#9AB4CC', '#E0C8A0', '#B0C8B4', '#D4A898'];
  for (let i = 0; i < 7; i++) {
    const bx = -36 + i * 12;
    const bh = 14 + (i % 3) * 5;
    const b = rbox(10.5, bh, 9, bCols[i % bCols.length]);
    b.position.set(bx, bh / 2, -24);
    s.add(b);
    const roof = rbox(11.2, 1.0, 9.6, '#6E4842');
    roof.position.set(bx, bh + 0.5, -24);
    s.add(roof);
  }
  for (const sx of [-1, 1]) {
    for (let z = -12; z <= 8; z += 10) {
      const trunk = rbox(1.1, 3.6, 1.1, '#6E4A30'); trunk.position.set(sx * 16, 1.8, z); s.add(trunk);
      const leaf = rbox(3.8, 3.4, 3.8, '#4BA652', { radius: 0.45 }); leaf.position.set(sx * 16, 4.8, z); s.add(leaf);
    }
  }

  // The Stone on pedestal in square center
  const stone = makeStone();
  stone.root.position.set(0, 0, -3);
  s.add(stone.root);

  // Uncle's doorless house stage at x = UX
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshStandardMaterial({ color: '#78BE5E', roughness: 0.95 }));
  lawn.rotation.x = -Math.PI / 2; lawn.position.set(UX, 0.01, 0); lawn.receiveShadow = true; s.add(lawn);
  const path = rbox(4.6, 0.12, 18, '#C8C2B8'); path.position.set(UX, 0.06, 0); s.add(path);
  const uHouse = new THREE.Group(); uHouse.position.set(UX, 0, -8); s.add(uHouse);
  // Side walls, back wall, and split front wall leaving an open doorless gap
  const uBack = rbox(15, 11, 0.6, '#E8DCC2'); uBack.position.set(0, 5.5, -5); uHouse.add(uBack);
  const uInFloor = rbox(14.5, 0.15, 10, '#A87C54'); uInFloor.position.set(0, 0.08, 0); uHouse.add(uInFloor);
  for (const sx of [-1, 1]) {
    const side = rbox(0.6, 11, 10, '#E8DCC2'); side.position.set(sx * 7.2, 5.5, 0); uHouse.add(side);
    const frontWing = rbox(5.0, 11, 0.7, '#F0E4CC'); frontWing.position.set(sx * 5.0, 5.5, 4.8); uHouse.add(frontWing);
    const win = rbox(2.4, 2.2, 0.85, '#4A6B88'); win.position.set(sx * 5.0, 5.8, 4.8); uHouse.add(win);
  }
  // Lintel above empty doorway gap (5.0 wide x 6.8 tall gap — Uncle clears cleanly)
  const lintel = rbox(5.2, 4.2, 0.7, '#F0E4CC'); lintel.position.set(0, 8.9, 4.8); uHouse.add(lintel);
  const roofL = rbox(9.6, 1.0, 12.4, '#9B3E34'); roofL.position.set(-4.0, 12.6, 0); roofL.rotation.z = 0.42; uHouse.add(roofL);
  const roofR = rbox(9.6, 1.0, 12.4, '#9B3E34'); roofR.position.set(4.0, 12.6, 0); roofR.rotation.z = -0.42; uHouse.add(roofR);
  // Second missing interior doorway visible inside
  const inWallL = rbox(2.8, 9.5, 0.5, '#D4C8B0'); inWallL.position.set(-3.5, 4.75, -1.5); uHouse.add(inWallL);
  const inWallR = rbox(2.8, 9.5, 0.5, '#D4C8B0'); inWallR.position.set(3.5, 4.75, -1.5); uHouse.add(inWallR);
  const inLint = rbox(4.4, 2.8, 0.5, '#D4C8B0'); inLint.position.set(0, 8.1, -1.5); uHouse.add(inLint);
  const uLight = new THREE.PointLight('#FFE2A8', 22, 18, 1.4); uLight.position.set(UX, 6.8, -7); s.add(uLight);

  const rin = makeRin(); s.add(rin.root);
  const blaze = makeBlaze(); s.add(blaze.root);
  const uncle = makeUncle(); s.add(uncle.root);
  const kids = Array.from({ length: 6 }, (_, i) => { const k = makeKid(i); s.add(k.root); return k; });

  const flameHand = makeFlameHand();
  flameHand.root.position.set(0, -2.0, 0.1);
  kids[0].armR.add(flameHand.root);
  const frostHand = makeFrostHand();
  frostHand.root.position.set(0, -1.9, 0.05);
  kids[1].armR.add(frostHand.root);

  return { scene: s, hemi, key, stone, rin, blaze, uncle, kids, flameHand, frostHand };
}

function buildTownSet() {
  const s = T.buildTown();
  // Bus stop shelter & sign on near sidewalk at x = 32, z = 7.4
  const post = rbox(0.28, 4.6, 0.28, '#3B414A'); post.position.set(34.5, 2.3, 7.2); s.scene.add(post);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.2, 0.22),
    new THREE.MeshBasicMaterial({
      map: canvasTex(256, 128, (g) => {
        g.fillStyle = '#1D5CA8'; g.fillRect(0, 0, 256, 128);
        g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 116);
        g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '900 44px "Segoe UI Black", sans-serif'; g.fillText('BUS STOP', 128, 66);
      }),
    })
  );
  sign.position.set(34.5, 4.2, 7.2);
  s.scene.add(sign);
  const bench = rbox(3.8, 0.85, 1.2, '#8E5A38'); bench.position.set(30.5, 0.45, 7.4); s.scene.add(bench);

  const mrsRao = makeMrsRao();
  s.scene.add(mrsRao.root);
  const speedLines = makeSpeedLines('#FFFFFF');
  mrsRao.root.add(speedLines.root);
  s.mrsRao = mrsRao;
  s.speedLines = speedLines;
  return s;
}

function buildSchoolSet() {
  const s = new THREE.Scene();
  s.background = gradientBg('#5A70A0', '#9FB4DA');
  const hemi = new THREE.HemisphereLight('#DCE8FF', '#44485A', 1.4);
  s.add(hemi);
  const key = new THREE.DirectionalLight('#FFF0DC', 2.0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 130 });
  s.add(key, key.target);

  // Strong rim light for monster & sky-crack shots (prevents dark-on-dark)
  const rimLight = new THREE.DirectionalLight('#D8C8FF', 0);
  rimLight.position.set(8, 26, -24);
  s.add(rimLight, rimLight.target);
  const monsterRim = new THREE.PointLight('#E2D0FF', 0, 80, 1.0);
  monsterRim.position.set(-4, 18, -16);
  s.add(monsterRim);

  // 1. School Courtyard at x = 0
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), new THREE.MeshStandardMaterial({ color: '#9EA4B0', roughness: 0.92 }));
  yard.rotation.x = -Math.PI / 2; yard.receiveShadow = true; s.add(yard);
  // School main facade at z = -18
  const schBody = rbox(42, 18, 12, '#D88A6C'); schBody.position.set(0, 9, -18); s.add(schBody);
  const schTrim = rbox(43, 1.2, 12.6, '#E8E4DC'); schTrim.position.set(0, 18, -18); s.add(schTrim);
  const schRoof = rbox(44, 0.8, 13, '#525866'); schRoof.position.set(0, 18.8, -18); s.add(schRoof);
  for (let row = 0; row < 2; row++) {
    for (let wx = -16; wx <= 16; wx += 6.4) {
      if (Math.abs(wx) < 4 && row === 0) continue;
      const win = rbox(3.2, 3.0, 0.35, '#86B8DC');
      win.position.set(wx, 6.2 + row * 6.2, -11.9);
      s.add(win);
    }
  }
  const schSign = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 2.2),
    new THREE.MeshBasicMaterial({
      map: canvasTex(512, 128, (g) => {
        g.fillStyle = '#1E2A40'; g.fillRect(0, 0, 512, 128);
        g.strokeStyle = '#F8F30C'; g.lineWidth = 8; g.strokeRect(6, 6, 500, 116);
        g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '900 70px "Segoe UI Black", sans-serif'; g.fillText('SCHOOL', 256, 68);
      }),
    })
  );
  schSign.position.set(0, 10.6, -11.8); s.add(schSign);
  const schDoors = rbox(5.6, 5.2, 0.4, '#3A4658'); schDoors.position.set(0, 2.6, -11.9); s.add(schDoors);

  const crashWall = rbox(9, 7.5, 2.2, '#A86E58');
  crashWall.position.set(12.2, 3.75, -2.5);
  crashWall.visible = false;
  s.add(crashWall);

  const skyCrack = makeSkyCrack();
  skyCrack.root.position.set(0, 22, -15);
  s.add(skyCrack.root);

  const monster = makeSkyMonster();
  s.add(monster.root);

  // 2. School Canteen at x = CX (120)
  const cFloor = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), new THREE.MeshStandardMaterial({ color: '#D8D4CA', roughness: 0.85 }));
  cFloor.rotation.x = -Math.PI / 2; cFloor.position.set(CX, 0, 0); cFloor.receiveShadow = true; s.add(cFloor);
  wall(s, 42, 14, '#E8DFCA', CX, 7, -9);
  wall(s, 36, 14, '#D6CEBA', CX - 16, 7, 4, Math.PI / 2);
  for (const wx of [CX - 6, CX + 6]) {
    const win = rbox(6.2, 4.4, 0.35, '#A8D8F8'); win.position.set(wx, 7.4, -8.7); s.add(win);
  }
  // Lunch table & benches
  const tableTop = rbox(7.5, 0.35, 3.4, '#C89864'); tableTop.position.set(CX, 2.15, 1.5); s.add(tableTop);
  for (const lx of [-3.0, 3.0]) { const leg = rbox(0.4, 2.0, 2.8, '#585E6A'); leg.position.set(CX + lx, 1.0, 1.5); s.add(leg); }
  const benchF = rbox(7.0, 0.3, 1.2, '#7A583A'); benchF.position.set(CX, 1.15, -0.8); s.add(benchF);
  const noteTray = makeNoteTray();
  noteTray.position.set(CX, 2.38, 1.6);
  s.add(noteTray);

  // 3. School Corridor at x = HX (220)
  const hFloor = new THREE.Mesh(new THREE.PlaneGeometry(60, 28), new THREE.MeshStandardMaterial({ color: '#C8CED6', roughness: 0.8 }));
  hFloor.rotation.x = -Math.PI / 2; hFloor.position.set(HX, 0, 0); hFloor.receiveShadow = true; s.add(hFloor);
  wall(s, 60, 14, '#EAE6DC', HX, 7, -6);
  wall(s, 28, 14, '#DAD6CC', HX - 22, 7, 2, Math.PI / 2);
  wall(s, 28, 14, '#DAD6CC', HX + 22, 7, 2, Math.PI / 2);
  // Lockers along back wall
  for (let lx = HX - 18; lx <= HX + 18; lx += 2.2) {
    const lkr = rbox(2.0, 6.2, 1.4, '#4B729E', { radius: 0.06 });
    lkr.position.set(lx, 3.1, -5.1);
    s.add(lkr);
  }

  // 4. School Gym at x = GX (320)
  const gFloor = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), new THREE.MeshStandardMaterial({ color: '#C89258', roughness: 0.72 }));
  gFloor.rotation.x = -Math.PI / 2; gFloor.position.set(GX, 0, 0); gFloor.receiveShadow = true; s.add(gFloor);
  wall(s, 42, 24, '#C86852', GX, 12, -11);
  wall(s, 42, 24, '#B85A46', GX - 10, 12, 0, Math.PI / 2); // Left climbing/running wall!
  // Gym wall padding + height stripes on left wall so upward speed reads clearly
  const pad = rbox(0.4, 4.2, 26, '#285288'); pad.position.set(GX - 9.75, 2.1, 0); s.add(pad);
  for (const sy of [6.5, 10.5, 14.5]) {
    const stripe = rbox(0.2, 0.35, 28, '#F2E8D8'); stripe.position.set(GX - 9.75, sy, 0); s.add(stripe);
  }
  // Basketball hoop on left wall
  const board = rbox(0.3, 3.0, 4.6, '#F4F6FA'); board.position.set(GX - 9.2, 12.2, -3.5); s.add(board);
  const rimH = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 8, 20), new THREE.MeshStandardMaterial({ color: '#E85820', roughness: 0.4 }));
  rimH.rotation.x = Math.PI / 2; rimH.position.set(GX - 8.2, 11.2, -3.5); s.add(rimH);

  // Cast & VFX in school
  const rin = makeRin(); s.add(rin.root);
  const blaze = makeBlaze(); s.add(blaze.root);
  const coach = makeCoach(); s.add(coach.root);
  const iceGirl = makeIceGirl(); s.add(iceGirl.root);
  const kids = Array.from({ length: 6 }, (_, i) => { const k = makeKid(i); s.add(k.root); return k; });

  const fireHero = person('#D9381E', '#22242C', '#FF6B2B', { spiky: true, iris: '#E8481C' }); s.add(fireHero.root);
  const iceHero = person('#2E90D8', '#1E2A3C', '#8CE0FF', { long: true, iris: '#38A8F0' }); s.add(iceHero.root);
  const strHero = person('#E6B830', '#2C2820', '#3A2818', { short: true, iris: '#C88020' });
  strHero.baseScaleX = 1.3; strHero.baseScale = 1.18; s.add(strHero.root);

  const flameHandR = makeFlameHand(); flameHandR.root.position.set(0, -2.0, 0.1); rin.armR.add(flameHandR.root);
  const flameHandL = makeFlameHand(); flameHandL.root.position.set(0, -2.0, 0.1); rin.armL.add(flameHandL.root);
  const frostHandR = makeFrostHand(); frostHandR.root.position.set(0, -1.9, 0.05); rin.armR.add(frostHandR.root);
  const frostHandL = makeFrostHand(); frostHandL.root.position.set(0, -1.9, 0.05); rin.armL.add(frostHandL.root);
  const frostArmL = makeFrostArm(); rin.armL.add(frostArmL.root);
  const goldFistR = makeGoldFist(); goldFistR.root.position.set(0, -2.0, 0.05); rin.armR.add(goldFistR.root);
  const goldFistL = makeGoldFist(); goldFistL.root.position.set(0, -2.0, 0.05); rin.armL.add(goldFistL.root);
  const hiFivePalm = makeOpenPalm(); hiFivePalm.position.set(0, -2.0, 0.05); kids[0].armR.add(hiFivePalm);

  const eyeGlow = new THREE.Group();
  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 1.25, 1.65), toneMapped: false });
  for (const sx of [-1, 1]) {
    const eg = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 8), eyeGlowMat);
    eg.scale.set(1.55, 0.62, 0.25);
    eg.position.set(sx * 0.16, 0.69, 0.556);
    eyeGlow.add(eg);
  }
  rin.head.add(eyeGlow);

  const heroFlame = makeFlameHand(); heroFlame.root.position.set(0, -2.0, 0.1); fireHero.armR.add(heroFlame.root);
  const heroFrost = makeFrostHand(); heroFrost.root.position.set(0, -1.9, 0.05); iceHero.armR.add(heroFrost.root);

  const speedLines = makeSpeedLines('#7EE8FF'); rin.root.add(speedLines.root);
  const bookProp = makeBookProp(); s.add(bookProp);
  const fireBlast = makePowerBlast([1.45, 0.55, 0.12]); s.add(fireBlast);
  const iceBlast = makePowerBlast([0.25, 0.95, 1.55]); s.add(iceBlast);
  const punchRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.28, 8, 28),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.85, 0.16), toneMapped: false, transparent: true, opacity: 0.82 })
  );
  s.add(punchRing);

  return {
    scene: s, hemi, key, rimLight, monsterRim, skyCrack, monster, crashWall, noteTray, bookProp,
    rin, blaze, coach, iceGirl, kids, fireHero, iceHero, strHero,
    flameHandR, flameHandL, frostHandR, frostHandL, frostArmL, goldFistR, goldFistL, hiFivePalm, eyeGlow,
    heroFlame, heroFrost,
    speedLines, fireBlast, iceBlast, punchRing,
  };
}

// ---------- reset ----------
function resetC(c, face = 'smile') {
  c.root.rotation.order = 'XYZ';
  resetPose(c);
  c.root.visible = true;
  c.root.scale.set(c.baseScaleX ?? c.baseScale ?? 1, c.baseScale ?? 1, c.baseScale ?? 1);
  c.root.rotation.set(0, 0, 0);
  c.setFace(face);
  OFF(c);
}

function resetAll() {
  const sq = S.square;
  [sq.rin, sq.blaze, sq.uncle, ...sq.kids].forEach((c) => resetC(c));
  sq.stone.setGlow(null);
  sq.stone.setMirror(0);
  sq.flameHand.update(0, 0);
  sq.frostHand.root.visible = false;
  sq.frostHand.root.scale.setScalar(1);

  const tw = S.town;
  T.resetTown(tw);
  tw.gymmers.forEach(OFF);
  resetC(tw.mrsRao);
  tw.speedLines.root.visible = false;

  const sc = S.school;
  [sc.rin, sc.blaze, sc.coach, sc.iceGirl, sc.fireHero, sc.iceHero, sc.strHero, ...sc.kids].forEach((c) => resetC(c));
  resetC(sc.monster);
  sc.monster.setRinFace(false);
  sc.skyCrack.root.visible = false;
  sc.crashWall.visible = false;
  sc.noteTray.visible = false;
  sc.bookProp.visible = false;
  sc.fireBlast.visible = false;
  sc.iceBlast.visible = false;
  sc.punchRing.visible = false;
  sc.punchRing.rotation.set(0, 0, 0);
  sc.flameHandR.update(0, 0);
  sc.flameHandL.update(0, 0);
  sc.frostHandR.root.visible = false;
  sc.frostHandL.root.visible = false;
  sc.frostArmL.root.visible = false;
  sc.goldFistR.update(0, 0);
  sc.goldFistL.update(0, 0);
  sc.hiFivePalm.visible = false;
  sc.eyeGlow.visible = false;
  sc.heroFlame.update(0, 0);
  sc.heroFrost.root.visible = false;
  sc.speedLines.root.visible = false;
  sc.rimLight.intensity = 0;
  sc.monsterRim.intensity = 0;
  sc.hemi.intensity = 1.4;
  sc.key.intensity = 2.0;
  sc.scene.background = gradientBg('#5A70A0', '#9FB4DA');
}

const put = (c, x, z, yaw = 0, y = 0) => { c.root.position.set(x, y, z); c.root.rotation.set(0, yaw, 0); };

// ---------- shots ----------
function buildShots() {
  const sq = () => S.square, tw = () => S.town, sc = () => S.school;
  const B = (k) => M0 + k * BEAT;
  const setupCourtyard = (s, skyTop = '#4E6396', skyBot = '#9BB0D8', montage = false) => {
    s.scene.background = gradientBg(skyTop, skyBot);
    s.rimLight.intensity = montage ? 1.1 : 2.4;
    s.monsterRim.intensity = montage ? 45 : 140;
    s.skyCrack.setOpen(1, 0);
  };

  return [
    { // 1. Town square, the Stone on pedestal, kids queueing, front kid touches it -> red glow.
      t: [0, F('mrs rao')], set: 'square', cover: true,
      cam: [[7.8, 5.8, 17.5], [6.4, 5.4, 15.0], [-0.5, 4.2, 1.0], [-0.4, 4.2, 0.8], 54],
      act(lt, t) {
        const s = sq();
        const touch = smooth(clamp01((lt - 1.1) / 0.6));
        s.stone.setGlow(lt > 1.3 ? 'red' : null);
        // Front kid touches Stone
        put(s.kids[0], -0.4, 0.6, Math.PI);
        reachOut(s.kids[0], touch, t);
        s.kids[0].setFace(lt > 1.4 ? 'grin' : 'determined');
        // Queue behind + Rin nervously waiting
        put(s.rin, -1.6, 5.8, Math.PI - 0.5);
        idleBreath(s.rin, t, 1);
        s.rin.setFace('nervous');
        [1, 2, 3].forEach((idx, i) => {
          put(s.kids[idx], -1.8 + (i % 2) * 0.8, 9.2 + i * 3.2, Math.PI - 0.3);
          idleBreath(s.kids[idx], t, i + 2);
          s.kids[idx].setFace('smile');
        });
      },
    },
    { // 2. Mrs. Rao zooms with speed lines to the bus stop just as the bus pulls away.
      t: [F('mrs rao'), F('my uncle')], set: 'town',
      cam: [[20, 4.7, 22.5], [34, 4.8, 22.0], [25, 3.6, 3.8], [38, 3.6, 2.8], 54],
      act(lt, t) {
        const s = tw();
        const busX = lerp(24, 64, smooth(clamp01(lt / 2.8)));
        T.setV(s.bus, busX, 0, 0, 0, busX);
        if (lt < 1.55) {
          runAlong(s.mrsRao, 11, 8.2, 31.5, 8.2, 0, 1.55, lt, Math.PI / 2, run);
          s.mrsRao.root.position.y = 0.3;
          s.mrsRao.setFace('determined');
          s.speedLines.root.visible = true;
          s.speedLines.update(t, 24);
        } else {
          put(s.mrsRao, 31.5, 8.2, Math.PI / 2 + 0.35, 0.3);
          idleBreath(s.mrsRao, t);
          s.mrsRao.setFace('shock');
        }
      },
    },
    { // 3. My uncle got super strength. Walks out through doorless house wall-gap holding a door.
      t: [F('my uncle'), F('im rin')], set: 'square',
      cam: [[UX + 3.2, 4.6, 11.5], [UX + 2.2, 4.4, 9.4], [UX, 3.5, -4.5], [UX, 3.5, -3.5], 52],
      act(lt, t) {
        const s = sq();
        walkAlong(s.uncle, UX, -9.8, UX, -2.0, 0, 2.7, lt, 0);
        // Keep right arm raised forward holding the ripped-off door
        s.uncle.armR.rotation.set(-0.78, 0, -0.15);
        s.uncle.setFace('grin');
      },
    },
    { // 4. I'm Rin. Today was my turn. Rin nervously at front of queue, clear front-3/4 view.
      t: [F('im rin'), F('red means')], set: 'square',
      cam: [[3.2, 4.3, 8.4], [2.5, 4.2, 7.2], [0, 3.8, 1.8], [0, 3.9, 1.8], 48],
      act(lt, t) {
        const s = sq();
        put(s.rin, 0, 2.0, 0.32);
        idleBreath(s.rin, t);
        s.rin.head.rotation.y = -0.12;
        s.rin.setFace('nervous');
      },
    },
    { // 5a. Red means fire. (3/4 side-front view of Stone + touching kid + Rin small at edge)
      t: [F('red means'), F('blue means')], set: 'square',
      cam: [[6.6, 5.2, 7.6], [6.2, 5.0, 7.0], [-0.8, 4.8, -1.6], [-0.8, 4.8, -1.6], 60],
      act(lt, t) {
        const s = sq();
        const touch = smooth(clamp01(lt / 0.25));
        const on = lt >= 0.18;
        s.stone.setGlow(on ? 'red' : null);
        put(s.kids[0], -1.5, -0.3, Math.PI - 0.45);
        reachOut(s.kids[0], touch, t);
        s.kids[0].setFace(on ? 'grin' : 'determined');
        if (on) {
          const fk = smooth(clamp01((lt - 0.18) / 0.2));
          s.flameHand.update(t, 1.35 * fk);
        }
        put(s.rin, -4.5, -1.2, Math.PI / 2 + 0.35);
        idleBreath(s.rin, t);
        s.rin.setFace('nervous');
      },
    },
    { // 5b. Blue means ice. (3/4 side-front view of Stone + touching kid + frost hand + Rin at edge)
      t: [F('blue means'), F('gold means')], set: 'square',
      cam: [[6.8, 4.9, 7.8], [6.4, 5.1, 7.1], [-0.8, 4.8, -1.6], [-0.8, 4.8, -1.6], 60],
      act(lt, t) {
        const s = sq();
        const touch = smooth(clamp01(lt / 0.25));
        const on = lt >= 0.18;
        s.stone.setGlow(on ? 'blue' : null);
        put(s.kids[1], -1.5, -0.3, Math.PI - 0.45);
        reachOut(s.kids[1], touch, t);
        s.kids[1].setFace(on ? 'smile' : 'determined');
        if (on) {
          s.frostHand.root.scale.setScalar(1.35);
          s.frostHand.setProgress(clamp01((lt - 0.18) / 0.4));
        }
        put(s.rin, -4.5, -1.2, Math.PI / 2 + 0.35);
        idleBreath(s.rin, t);
        s.rin.setFace('nervous');
      },
    },
    { // 5c. Gold means strength. (3/4 side-front view of Stone + touching kid flexing + Rin at edge)
      t: [F('gold means'), F('mine showed')], set: 'square',
      cam: [[6.4, 4.8, 7.6], [6.0, 5.0, 6.8], [-0.8, 4.8, -1.6], [-0.8, 4.8, -1.6], 60],
      act(lt, t) {
        const s = sq();
        const on = lt >= 0.25;
        s.stone.setGlow(on ? 'gold' : null);
        if (on) {
          put(s.kids[2], -1.5, -0.3, 0.55);
          flexPose(s.kids[2], t);
          s.kids[2].setFace('shout');
        } else {
          put(s.kids[2], -1.5, -0.3, Math.PI - 0.45);
          reachOut(s.kids[2], smooth(clamp01(lt / 0.2)), t);
          s.kids[2].setFace('determined');
        }
        put(s.rin, -4.5, -1.2, Math.PI / 2 + 0.35);
        idleBreath(s.rin, t);
        s.rin.setFace('nervous');
      },
    },
    { // 6a. Mine showed... (silence beat, Rin steps forward and reaches for Stone)
      t: [F('mine showed'), F('a mirror')], set: 'square',
      cam: [[5.4, 4.3, 6.8], [4.6, 4.3, 5.8], [0, 3.6, -1.2], [0, 3.8, -1.4], 50],
      act(lt, t) {
        const s = sq();
        walkAlong(s.rin, -0.4, 2.6, -0.4, 0.2, 0, 0.75, lt, Math.PI - 0.48);
        if (lt >= 0.75) reachOut(s.rin, clamp01((lt - 0.75) / 0.4), t);
        s.rin.setFace('nervous');
      },
    },
    { // 6b. ...a mirror. Just my own face. (Mirror morph + Rin reflection exactly on sys[3])
      t: [F('a mirror'), F('blaze laughed')], set: 'square',
      cam: [[3.6, 4.8, 8.6], [2.1, 5.2, 6.5], [-0.3, 4.8, -2.0], [-0.1, 5.0, -2.4], 48],
      act(lt, t) {
        const s = sq();
        put(s.rin, -1.45, 0.3, Math.PI - 0.55);
        reachOut(s.rin, 1, t);
        const rev = t >= SYS[3];
        s.stone.setGlow(rev ? 'silver' : null);
        s.stone.setMirror(rev ? clamp01((t - SYS[3]) / 0.25) : 0);
        s.rin.setFace(rev ? 'shock' : 'nervous');
      },
    },
    { // 7. Blaze laughed first. "Your power is looking at yourself?"
      t: [F('blaze laughed'), F('by lunch')], set: 'square',
      cam: [[0.2, 4.3, 12.2], [0.6, 4.3, 10.6], [0.2, 3.2, 1.2], [0.3, 3.3, 1.2], 52],
      act(lt, t) {
        const s = sq();
        s.stone.setMirror(1);
        s.stone.setGlow('silver');
        put(s.blaze, 1.6, 1.8, -0.45);
        pointLaugh(s.blaze, t, 0);
        s.blaze.setFace(lt < 1.1 ? 'grin' : 'smug');
        put(s.rin, -2.3, 2.0, 0.35);
        idleBreath(s.rin, t);
        s.rin.head.rotation.x = 0.22;
        s.rin.setFace('hurt');
        s.kids.slice(0, 4).forEach((k, i) => {
          put(k, -4.6 + i * 3.1, -0.6 - (i % 2) * 1.4, (i - 1.5) * -0.18);
          pointLaugh(k, t, i + 1);
          k.setFace('grin');
        });
      },
    },
    { // 8. By lunch, the whole school called me Mirror Boy. (Canteen + MIRROR BOY note on tray)
      t: [F('by lunch'), F('then blaze')], set: 'school',
      cam: [[CX + 1.2, 5.2, 8.6], [CX + 0.5, 4.4, 6.6], [CX + 0.1, 3.0, 0.6], [CX + 0.1, 2.9, 1.1], 50],
      act(lt, t) {
        const s = sc();
        s.noteTray.visible = true;
        put(s.rin, CX, -0.6, 0);
        sitPose(s.rin, 1.15);
        s.rin.head.rotation.x = 0.18;
        s.rin.setFace('hurt');
        s.kids.slice(0, 3).forEach((k, i) => {
          put(k, CX + [-4.4, 4.4, -2.4][i], [-2.5, -2.2, -5.2][i], [0.5, -0.5, 0.2][i]);
          pointLaugh(k, t, i);
          k.setFace(i % 2 ? 'grin' : 'smug');
        });
      },
    },
    { // 9a. Then Blaze shoved me. I grabbed his arm. (Shove on hits[0])
      t: [F('then blaze'), F('my hand')], set: 'school',
      cam: [[HX + 0.8, 4.4, 12.2], [HX + 0.5, 4.2, 10.2], [HX + 0.8, 3.2, 1.0], [HX + 0.6, 3.2, 1.0], 52],
      act(lt, t) {
        const s = sc();
        const shoveT = HIT[0];
        if (t < shoveT) {
          const k = clamp01(lt / (shoveT - F('then blaze')));
          put(s.blaze, HX + lerp(-1.8, -0.8, k), 1.2, Math.PI / 2);
          idleBreath(s.blaze, t);
          s.blaze.armR.rotation.x = -1.3 * k;
          s.blaze.armL.rotation.x = -1.3 * k;
          s.blaze.setFace('smug');
          put(s.rin, HX + 0.8, 1.2, -Math.PI / 2);
          idleBreath(s.rin, t);
          s.rin.setFace('hurt');
        } else if (t < F('i grabbed')) {
          const k = clamp01((t - shoveT) / Math.max(0.1, F('i grabbed') - shoveT));
          put(s.blaze, HX - 0.8, 1.2, Math.PI / 2);
          s.blaze.armR.rotation.x = -1.5; s.blaze.armL.rotation.x = -1.5;
          s.blaze.setFace('smug');
          put(s.rin, HX + lerp(0.8, 2.7, smooth(k)), 1.2, -Math.PI / 2);
          s.rin.torso.rotation.x = -0.32 * Math.sin(k * Math.PI);
          s.rin.setFace('shock');
        } else {
          // Rin lunges forward and grabs Blaze's arm
          const k = clamp01((t - F('i grabbed')) / 0.55);
          put(s.blaze, HX - 0.9, 1.2, Math.PI / 2);
          idleBreath(s.blaze, t);
          s.blaze.armL.rotation.x = -0.6;
          s.blaze.setFace('shock');
          put(s.rin, HX + lerp(2.7, 0.95, smooth(k)), 1.2, -Math.PI / 2);
          reachOut(s.rin, 1, t);
          s.rin.setFace('determined');
        }
      },
    },
    { // 9b. My hand caught fire. (Close-up: Rin's right hand holding Blaze's forearm bursts into bright flames; both shocked faces above)
      t: [F('my hand'), F('blaze hasnt')], set: 'school',
      cam: [[HX, 4.05, 9.6], [HX, 4.05, 8.6], [HX, 3.85, 1.8], [HX, 3.9, 1.8], 58],
      act(lt, t) {
        const s = sc();
        s.hemi.intensity = 0.85;
        s.key.intensity = 1.05;
        put(s.blaze, HX - 1.40, 1.50, 0.45);
        idleBreath(s.blaze, t);
        s.blaze.armL.rotation.set(-0.85, 0, 0);
        s.blaze.setFace('shock');

        put(s.rin, HX + 1.40, 1.20, -0.35);
        idleBreath(s.rin, t);
        s.rin.armR.rotation.set(-0.78, 0, 0);
        s.rin.setFace('shock');

        const fk = smooth(clamp01(lt / 0.18));
        const flicker = 0.85 + 0.12 * Math.sin(t * 28);
        if (fk > 0.02) s.flameHandR.update(t, flicker * fk);
      },
    },
    { // 10. Blaze hasn't high-fived anyone since. (Medium-wide: kid offers open palm at shoulder height, Blaze hides hands deep in pockets, leaning away, eyes sideways, sweating)
      t: [F('blaze hasnt'), F('i touched the')], set: 'school',
      cam: [[HX, 4.0, 11.4], [HX, 4.0, 10.6], [HX, 3.4, 1.2], [HX, 3.4, 1.2], 54],
      act(lt, t) {
        const s = sc();
        put(s.blaze, HX - 1.65, 1.2, 0.38);
        hideHands(s.blaze, t);
        s.blaze.torso.rotation.z = 0.18;
        s.blaze.head.rotation.y = -0.1;
        s.blaze.setFace('side_sweat');

        put(s.kids[0], HX + 1.55, 1.2, -0.65);
        idleBreath(s.kids[0], t, 2);
        s.kids[0].armR.rotation.set(-1.38, 0, -0.08);
        s.hiFivePalm.visible = true;
        s.kids[0].setFace('smile');
      },
    },
    { // 11a. I touched the coach.
      t: [F('i touched the'), F('i could')], set: 'school',
      cam: [[GX, 4.2, 9.2], [GX, 4.2, 8.2], [GX, 3.2, 0], [GX, 3.2, 0], 50],
      act(lt, t) {
        const s = sc();
        const k = clamp01(lt / 0.9);
        put(s.coach, GX - 1.25, 0, Math.PI / 2 - 0.2);
        handshake(s.coach, k);
        s.coach.setFace('grin');
        put(s.rin, GX + 1.25, 0, -Math.PI / 2 + 0.2);
        handshake(s.rin, k);
        s.rin.setFace('smile');
      },
    },
    { // 11b. I could run up walls. (Wide full-body view running straight up gym wall)
      t: [F('i could'), F('i touched a')], set: 'school',
      cam: [[GX + 5.2, 7.2, 16.5], [GX + 4.0, 10.6, 16.0], [GX - 6.8, 5.5, 0], [GX - 6.8, 10.2, 0], 56],
      act(lt, t) {
        const s = sc();
        const y = lerp(2.0, 14.0, clamp01(lt / 1.02));
        wallRun(s.rin, GX - 9.6, y, 0, lt * 18, 'left');
        s.rin.setFace('determined');
        put(s.coach, GX - 1.5, 2.2, -Math.PI / 2);
        idleBreath(s.coach, t);
        s.coach.head.rotation.x = -0.65;
        s.coach.setFace('shock');
      },
    },
    { // 12. I touched a girl from the ice club. Frost on my fingers.
      t: [F('i touched a'), F('i didnt')], set: 'school',
      camf(t) {
        const k = smooth(clamp01((t - F('frost') + 0.2) / 0.8));
        return [[lerp(HX + 0.2, HX + 0.7, k), 4.2, lerp(9.2, 7.0, k)], [lerp(HX + 0.1, HX + 0.4, k), lerp(3.2, 3.5, k), 1.0], 50];
      },
      act(lt, t) {
        const s = sc();
        put(s.iceGirl, HX - 1.25, 1.2, Math.PI / 2 - 0.35);
        idleBreath(s.iceGirl, t, 1);
        s.iceGirl.armR.rotation.x = -1.15;
        s.iceGirl.setFace('smile');

        put(s.rin, HX + 1.25, 1.2, -Math.PI / 2 + 0.35);
        idleBreath(s.rin, t, 2);
        s.rin.armR.rotation.x = -1.15;
        const fk = clamp01((t - F('frost') + 0.15) / 0.7);
        s.rin.setFace(fk > 0.35 ? 'smug' : 'smile');

        s.bookProp.visible = true;
        s.bookProp.position.set(HX, 2.95, 1.35);
        s.bookProp.rotation.set(-0.2, 0.2, 0.1);
        if (fk > 0.02) s.frostHandR.setProgress(fk);
      },
    },
    { // 13. I didn't tell anyone. I just... kept shaking hands. (Corridor handshake montage + smirk)
      t: [F('i didnt'), F('then the sky')], set: 'school',
      camf(t) {
        const lt = t - F('i didnt');
        if (lt < 1.08) return [[HX - 3.0, 4.2, 8.8], [HX - 3.2, 3.3, 1.0], 50];
        if (lt < 2.15) return [[HX + 3.2, 4.2, 8.8], [HX + 3.0, 3.3, 1.0], 50];
        return [[HX + 1.2, 4.3, 7.6], [HX + 0.2, 3.5, 1.0], 48];
      },
      act(lt, t) {
        const s = sc();
        if (lt < 1.08) {
          put(s.rin, HX - 4.4, 1.2, Math.PI / 2 - 0.3);
          handshake(s.rin, lt / 1.08);
          s.rin.setFace('smug');
          put(s.kids[1], HX - 2.0, 1.2, -Math.PI / 2 + 0.3);
          handshake(s.kids[1], lt / 1.08);
          s.kids[1].setFace('smile');
        } else if (lt < 2.15) {
          const u = (lt - 1.08) / 1.07;
          put(s.rin, HX + 1.8, 1.2, Math.PI / 2 - 0.3);
          handshake(s.rin, u);
          s.rin.setFace('smug');
          put(s.kids[2], HX + 4.2, 1.2, -Math.PI / 2 + 0.3);
          handshake(s.kids[2], u);
          s.kids[2].setFace('grin');
        } else {
          const u = (lt - 2.15) / Math.max(0.1, F('then the sky') - F('i didnt') - 2.15);
          put(s.rin, HX + 0.2, 1.2, 0.2);
          idleBreath(s.rin, t);
          s.rin.armR.rotation.x = -0.9 * (1 - u * 0.5);
          s.rin.setFace('smug');
          put(s.kids[3], HX + 2.4, 0.8, -0.5);
          handshake(s.kids[3], u);
          s.kids[3].setFace('smile');
        }
      },
    },
    { // 14. Then the sky cracked open over the school. (Monster pushes through, students flee)
      t: [F('then the sky'), F('fire ice')], set: 'school',
      cam: [[3.0, 5.8, 25.0], [0.0, 7.6, 27.0], [0, 10.5, -10], [0, 11.5, -10], 58],
      act(lt, t) {
        const s = sc();
        setupCourtyard(s);
        s.skyCrack.setOpen(clamp01(lt / 0.55), t);
        const dropK = smooth(clamp01((lt - 0.25) / 1.15));
        put(s.monster, 0, -8.5, 0, lerp(16, 0, dropK));
        s.monster.armL.rotation.z = 0.45;
        s.monster.armR.rotation.z = -0.45;
        s.kids.slice(0, 5).forEach((k, i) => {
          const kx = -7.5 + i * 3.8;
          runAlong(k, kx, -1, kx * 1.15, 19, F('then the sky'), F('fire ice'), t, 0, panicRun, i);
          k.setFace('scared');
        });
      },
    },
    { // 15. Fire, ice, strength. Nothing even scratched it. (3 heroes blast -> one thrown into wall on hits[1])
      t: [F('fire ice'), F('so i')], set: 'school',
      cam: [[2.5, 6.2, 23.0], [5.8, 5.8, 22.0], [2.0, 5.5, -4], [4.5, 5.2, -3.5], 56],
      act(lt, t) {
        const s = sc();
        setupCourtyard(s);
        s.crashWall.visible = true;
        put(s.monster, -2.5, -7.5, 0.2);

        // Fire Hero & Ice Hero blast beams
        put(s.fireHero, -6.2, 2.0, Math.PI - 0.4);
        s.fireHero.armR.rotation.x = -1.45;
        s.fireHero.setFace(t > HIT[1] ? 'shock' : 'determined');
        s.heroFlame.update(t, 1.2);
        if (lt < 1.6) {
          s.fireBlast.visible = true;
          s.fireBlast.position.set(-4.5, 3.8, lerp(0, -5.5, clamp01(lt / 0.7)));
          s.fireBlast.rotation.y = -0.3;
        }

        put(s.iceHero, -1.5, 3.5, Math.PI + 0.1);
        s.iceHero.armR.rotation.x = -1.45;
        s.iceHero.setFace(t > HIT[1] ? 'shock' : 'determined');
        s.heroFrost.setProgress(1);
        if (lt > 0.5 && lt < 2.2) {
          s.iceBlast.visible = true;
          s.iceBlast.position.set(-1.8, 3.8, lerp(1, -5.5, clamp01((lt - 0.5) / 0.7)));
        }

        // Monster swats Strength Hero into the crash wall on HIT[1]
        const swatStart = HIT[1] - 0.25;
        if (t < swatStart) {
          put(s.strHero, 3.2, -2.5, Math.PI + 0.6);
          punchPose(s.strHero, clamp01((lt - 0.9) / 0.5));
          s.strHero.setFace('shout');
          s.monster.armR.rotation.x = lerp(0, -1.6, clamp01((lt - 1.6) / 0.5));
        } else {
          const fly = clamp01((t - swatStart) / 0.85);
          s.monster.armR.rotation.set(-1.2, 0, -1.2);
          put(s.strHero, lerp(3.2, 9.8, smooth(clamp01(fly / 0.55))), -2.5, -Math.PI / 2);
          hitReact(s.strHero, fly);
          s.strHero.setFace(fly > 0.25 ? 'dizzy' : 'shock');
        }
      },
    },
    { // 16a. So I walked up... (Rin walks steadily against fleeing crowd)
      t: [F('so i'), F('and touched')], set: 'school',
      cam: [[2.4, 4.4, 18.0], [2.0, 4.6, 15.5], [0, 4.6, -2], [0, 5.2, -4], 54],
      act(lt, t) {
        const s = sc();
        setupCourtyard(s);
        put(s.monster, 0, -8.0, 0);
        walkAlong(s.rin, 0, 10.5, 0, 2.5, F('so i'), F('and touched'), t, Math.PI);
        s.rin.setFace('determined');
        s.kids.slice(0, 5).forEach((k, i) => {
          const kx = (i % 2 ? 1 : -1) * (3.8 + i * 1.1);
          runAlong(k, kx, -1, kx, 16, F('so i'), F('and touched'), t, 0, panicRun, i);
          k.setFace('scared');
        });
      },
    },
    { // 16b. ...and touched it. (Palm on monster exactly on cues.drop with white flash)
      t: [F('and touched'), M0], set: 'school',
      cam: [[5.8, 4.8, 9.2], [4.8, 5.2, 8.2], [0, 5.0, -2.5], [0, 5.4, -3.0], 52],
      act(lt, t) {
        const s = sc();
        setupCourtyard(s);
        put(s.monster, 0, -4.6, 0);
        const reachK = smooth(clamp01((t - F('and touched')) / Math.max(0.05, DROP - F('and touched'))));
        put(s.rin, 0, lerp(1.5, 0.2, reachK), Math.PI);
        reachOut(s.rin, reachK, t);
        s.rin.setFace('determined');
      },
    },
    // 17a-17h: Phonk power montage (8 beats of 0.5092 s from M0 to M1)
    { // 17a (beat 0, HIT[3]): Rin's fist on fire, face determined, low angle
      t: [B(0), B(1)], set: 'school',
      cam: [[-1.6, 2.0, 7.6], [-1.4, 2.2, 6.8], [-0.1, 4.0, 1.8], [-0.1, 4.1, 1.8], 48],
      act(lt, t) {
        const s = sc(); setupCourtyard(s, '#4E6396', '#9BB0D8', true);
        put(s.rin, 0, 2.0, 0.28);
        idleBreath(s.rin, t);
        s.rin.torso.rotation.x = 0.1;
        s.rin.armR.rotation.set(-0.85, 0, -0.35);
        s.rin.armL.rotation.set(0.35, 0, 0.2);
        s.rin.setFace('determined');
        s.flameHandR.update(t, 0.95);
      },
    },
    { // 17b (beat 1): Frost spreading up his arm, ice crystals flying
      t: [B(1), B(2)], set: 'school',
      cam: [[2.2, 4.0, 6.8], [1.8, 4.2, 6.0], [0.4, 3.8, 0.4], [0.4, 3.9, 0.4], 48],
      act(lt, t) {
        const s = sc(); setupCourtyard(s, '#4E6396', '#9BB0D8', true);
        put(s.rin, 0, 0, -0.45);
        idleBreath(s.rin, t);
        s.rin.armL.rotation.set(-0.9, 0, 0.4);
        s.rin.armR.rotation.set(0.25, 0, -0.2);
        s.rin.setFace('determined');
        const k = smooth(clamp01(lt / (BEAT * 0.85)));
        s.frostHandL.setProgress(1);
        s.frostArmL.setProgress(k, t);
      },
    },
    { // 17c (beat 2, HIT[4]): Rin running straight up the monster's leg / school wall, full body, side shot
      t: [B(2), B(3)], set: 'school',
      camf(t) {
        const k = clamp01((t - B(2)) / BEAT);
        const y = lerp(2.6, 9.6, k);
        return [[14.0, y + 0.4, -3.2], [1.5, y + 0.4, -4.2], 52];
      },
      act(lt, t) {
        const s = sc(); setupCourtyard(s, '#4E6396', '#9BB0D8', true);
        put(s.monster, 0, -5.0, 0);
        const y = lerp(2.6, 9.6, clamp01(lt / BEAT));
        wallRun(s.rin, 1.75, y, -3.5, lt * 24, 'back');
        s.rin.root.rotation.x = -Math.PI / 2 + 0.38;
        s.rin.setFace('determined');
      },
    },
    { // 17d (beat 3, ending on HIT[5] impact frame): Huge golden strength punch into the monster's chest
      t: [B(3), B(4) + 2 / FPS], set: 'school',
      cam: [[7.2, 7.6, 4.2], [6.6, 7.8, 3.6], [-0.2, 9.2, -3.5], [-0.2, 9.3, -3.5], 52],
      act(lt, t) {
        const s = sc(); setupCourtyard(s, '#4E6396', '#9BB0D8', true);
        const k = smooth(clamp01(lt / BEAT));
        put(s.monster, 1.2, -5.5, -0.35);
        s.monster.torso.rotation.x = -0.45 * k;
        s.monster.torso.rotation.z = -0.25 * k;
        put(s.rin, lerp(-1.8, -0.6, k), -2.6, Math.PI / 2 + 0.25, 6.8);
        punchPose(s.rin, clamp01(lt / (BEAT * 0.75)));
        s.rin.setFace('shout');
        s.goldFistR.update(t, 0.95);
        s.punchRing.visible = true;
        s.punchRing.position.set(-0.1, 9.4, -3.2);
        s.punchRing.rotation.set(0, Math.PI / 2 + 0.25, 0);
        s.punchRing.scale.setScalar(0.45 + 1.25 * k);
      },
    },
    { // 17e (beat 4): Fire and frost on both hands at once, front-facing hero shot
      t: [B(4) + 2 / FPS, B(5)], set: 'school',
      cam: [[0.0, 4.1, 8.4], [0.0, 4.2, 7.4], [0.0, 3.8, 0.8], [0.0, 3.9, 0.8], 52],
      act(lt, t) {
        const s = sc(); setupCourtyard(s, '#4E6396', '#9BB0D8', true);
        put(s.rin, 0, 0, 0.12);
        idleBreath(s.rin, t);
        s.rin.torso.rotation.x = 0.1;
        s.rin.armR.rotation.set(-0.9, 0, -0.42);
        s.rin.armL.rotation.set(-0.9, 0, 0.42);
        s.rin.setFace('determined');
        s.flameHandR.update(t, 0.9);
        s.frostHandL.setProgress(1);
        s.frostArmL.setProgress(0.85, t);
      },
    },
    { // 17f (beat 5): The monster staggering back, Rin small in front
      t: [B(5), B(6)], set: 'school',
      cam: [[-5.2, 4.8, 18.0], [-4.6, 5.2, 19.2], [0, 7.2, -6.5], [0, 7.4, -7.5], 56],
      act(lt, t) {
        const s = sc(); setupCourtyard(s, '#4E6396', '#9BB0D8', true);
        const k = smooth(clamp01(lt / BEAT));
        put(s.monster, 0, lerp(-5.5, -9.8, k), 0.2 + 0.12 * Math.sin(k * 6));
        s.monster.torso.rotation.x = -0.45;
        s.monster.torso.rotation.z = 0.14 * Math.sin(k * 8);
        s.monster.armL.rotation.set(-1.3, 0, 0.8);
        s.monster.armR.rotation.set(-1.1, 0, -0.8);
        put(s.rin, -2.6, 1.5, Math.PI - 0.65);
        idleBreath(s.rin, t);
        s.rin.armR.rotation.set(-0.6, 0, -0.35);
        s.rin.armL.rotation.set(-0.6, 0, 0.35);
        s.rin.setFace('determined');
        s.flameHandR.update(t, 0.85);
        s.frostHandL.setProgress(1);
      },
    },
    { // 17g (beat 6, HIT[6]): Rin mid-air, both fists glowing
      t: [B(6), B(7)], set: 'school',
      cam: [[1.4, 2.8, 9.2], [1.0, 3.4, 8.0], [0.0, 5.6, 0.0], [0.0, 6.2, 0.0], 54],
      act(lt, t) {
        const s = sc(); setupCourtyard(s, '#4E6396', '#9BB0D8', true);
        const k = clamp01(lt / BEAT);
        put(s.rin, 0, 0, 0.2, lerp(3.6, 5.0, k));
        s.rin.pelvis.rotation.x = 0.15;
        s.rin.legL.rotation.x = 0.65;
        s.rin.legR.rotation.x = -0.35;
        s.rin.armR.rotation.set(-1.05, 0, -0.45);
        s.rin.armL.rotation.set(-1.05, 0, 0.45);
        s.rin.setFace('shout');
        s.goldFistR.update(t, 0.95);
        s.goldFistL.update(t, 0.95);
      },
    },
    { // 17h (beat 7): Close-up of Rin's face, smirk, eyes glowing
      t: [B(7), M1], set: 'school',
      cam: [[0.2, 4.8, 4.2], [0.1, 4.75, 3.5], [0.0, 4.65, 0.4], [0.0, 4.68, 0.4], 44],
      act(lt, t) {
        const s = sc(); setupCourtyard(s, '#4E6396', '#9BB0D8', true);
        put(s.rin, 0, 0, 0.15);
        idleBreath(s.rin, t);
        s.rin.head.rotation.set(0.05, 0, -0.05);
        s.rin.setFace('smug');
        s.eyeGlow.visible = true;
      },
    },
    { // 18. Then it smiled. (Everything stops dead still, slow push-in on monster)
      t: [M1, F('with my')], set: 'school',
      cam: [[2.4, 7.6, 16.0], [1.4, 11.4, 11.5], [0, 11.2, -6.0], [0, 12.6, -6.0], 48],
      act(lt, t) {
        const s = sc();
        setupCourtyard(s, '#445582', '#8296BE');
        put(s.monster, 0, -6.0, 0);
        s.monster.setRinFace(false);
        put(s.rin, -3.2, 3.2, Math.PI - 0.5);
        // Frozen still
        s.rin.setFace(lt < 0.7 ? 'shock' : 'scared');
      },
    },
    { // 19. With my face. (Monster head swaps to giant grinning Rin face)
      t: [F('with my'), END], set: 'school',
      cam: [[0.8, 12.4, 10.6], [0.2, 13.0, 7.4], [0, 13.2, -5.5], [0, 13.5, -5.5], 46],
      act() {
        const s = sc();
        setupCourtyard(s, '#3E4D78', '#7488B2');
        put(s.monster, 0, -6.0, 0);
        s.monster.setRinFace(true);
        put(s.rin, -3.5, 2.8, Math.PI - 0.5);
        s.rin.setFace('scared');
      },
    },
  ];
}

// ---------- render ----------
let glr, ctx, composer, renderPass, bloomPass, camera, SHOTS;
function shotAt(t) { return SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) || SHOTS[SHOTS.length - 1]; }

function setState(t, sh) {
  const lt = t - sh.t[0];
  const dur = Math.max(0.01, Math.min(sh.t[1], END) - sh.t[0]);
  const k = smooth(clamp01(lt / dur));
  resetAll();
  sh.act(lt, t);
  const lowBloom = (t >= F('my hand') && t < F('blaze hasnt')) || (t >= M0 && t < M1);
  bloomPass.strength = lowBloom ? 0.55 : 0.6;
  bloomPass.threshold = lowBloom ? 1.05 : 1.3;
  let p, look, fov;
  if (sh.camf) [p, look, fov] = sh.camf(t);
  else { const [from, to, lf, lt2, f] = sh.cam; p = lerp3(from, to, k); look = lerp3(lf, lt2, k); fov = f; }
  const setKey = sh.setFor ? sh.setFor(t) : sh.set;
  T.sunAt(S[setKey], look);

  if (t < M1) {
    let a = 0;
    for (const x of HIT) if (t > x) a += 0.45 * Math.exp(-(t - x) * 9);
    if (a > 0.005) {
      const d = [a * Math.sin(t * 97), a * Math.sin(t * 71 + 1), a * Math.sin(t * 83 + 2)];
      p = p.map((v, i) => v + d[i]);
      look = look.map((v, i) => v + d[i]);
    }
  }
  camera.fov = fov; camera.position.set(...p); camera.lookAt(...look); camera.updateProjectionMatrix();
  renderPass.scene = S[setKey].scene; renderPass.camera = camera;
}

function renderFrame(i) {
  const t = i / FPS;
  if (t >= END) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W_, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fitFont = (text, targetPx) => {
      let px = targetPx;
      ctx.font = `900 ${px}px "Segoe UI Black", "Segoe UI", sans-serif`;
      const w = ctx.measureText(text).width;
      if (w > 980) {
        px = Math.floor(px * (980 / w));
        ctx.font = `900 ${px}px "Segoe UI Black", "Segoe UI", sans-serif`;
      }
      return px;
    };
    const mainPx = Math.min(fitFont('WHAT WOULD YOU', 120), fitFont('COPY?', 120));
    const subPx = fitFont('Comment it.', 90);
    const lineGap = Math.round(mainPx * 1.18);
    const subGap = Math.round(mainPx * 0.65 + subPx * 0.95);
    const totalH = lineGap + subGap;
    const topY = H / 2 - totalH / 2;

    ctx.font = `900 ${mainPx}px "Segoe UI Black", "Segoe UI", sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('WHAT WOULD YOU', W_ / 2, topY);
    ctx.fillText('COPY?', W_ / 2, topY + lineGap);

    ctx.font = `900 ${subPx}px "Segoe UI Black", "Segoe UI", sans-serif`;
    ctx.fillStyle = '#F8F30C';
    ctx.fillText('Comment it.', W_ / 2, topY + lineGap + subGap);
    return;
  }

  const sh = shotAt(t);
  setState(t, sh);
  composer.render();

  const imp = HIT.some((x) => t >= x && t < x + 2 / FPS);
  ctx.filter = imp ? 'grayscale(1) contrast(4) invert(1)' : 'none';
  ctx.drawImage(glr.domElement, 0, 0);
  ctx.filter = 'none';

  // White flash right on the touch / phonk drop (2-3 frames)
  const flashStart = DROP + 2 / FPS;
  const flashDur = 3 / FPS;
  if (t >= flashStart && t < flashStart + flashDur) {
    const fk = 1 - (t - flashStart) / flashDur;
    ctx.fillStyle = `rgba(255,255,255,${(0.92 * fk).toFixed(3)})`;
    ctx.fillRect(0, 0, W_, H);
  }

  if (sh.cover && t < 2.0) tag('THE MIRROR', 300, '#F8F30C');
  drawCaption(t);
}

function box(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function tag(txt, y, col, size = 96) {
  ctx.font = `900 ${size}px "Segoe UI Black", "Segoe UI", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width; ctx.fillStyle = '#141619'; box(540 - w / 2 - 34, y - size * 0.7, w + 68, size * 1.4, 18); ctx.fillStyle = col; ctx.fillText(txt, 540, y + 4);
}

const KEY = new Set([
  'stone', 'power', 'super', 'speed', 'bus', 'strength', 'doors', 'rin',
  'red', 'fire', 'blue', 'ice', 'gold', 'mirror', 'face', 'blaze', 'laughed',
  'boy', 'shoved', 'high-fived', 'coach', 'walls', 'frost', 'shaking', 'hands',
  'sky', 'cracked', 'scratched', 'touched', 'smiled',
]);

function drawCaption(t) {
  const ws = CUES.words; let i = -1;
  for (let j = 0; j < ws.length; j++) if (ws[j].s <= t) i = j;
  if (i < 0 || t > ws[i].e + 0.5) return;
  const raw = ws[i].w;
  if (raw === '...') return;
  const w = raw.replace(/[.,?!"]/g, '');
  const key = KEY.has(w.toLowerCase().replace(/'s$/, ''));
  const sc = 1 + 0.12 * Math.exp(-(t - ws[i].s) * 22);
  ctx.save(); ctx.translate(540, 1324); ctx.scale(sc, sc);
  ctx.font = '900 70px "Segoe UI Black", "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(w.toUpperCase()).width; ctx.fillStyle = '#141619'; box(-tw / 2 - 26, -50, tw + 52, 100, 14);
  ctx.fillStyle = key ? '#F8F30C' : '#FCFFFF'; ctx.fillText(w.toUpperCase(), 0, 3); ctx.restore();
}

async function init() {
  CUES = await (await fetch(BASE + 'cues.json')).json();
  await document.fonts.load('900 64px "Segoe UI Black"');
  ctx = document.getElementById('c').getContext('2d');
  const glc = document.createElement('canvas'); glc.width = W_; glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false); glr.toneMapping = THREE.ACESFilmicToneMapping; glr.toneMappingExposure = 1.15; glr.outputColorSpace = THREE.SRGBColorSpace;
  glr.shadowMap.enabled = true; glr.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(42, W_ / H, 0.1, 900);
  S = { square: buildSquareSet(), town: buildTownSet(), school: buildSchoolSet() };
  for (const k in S) toonify(S[k].scene);
  cueHelpers(); SHOTS = buildShots();
  composer = new EffectComposer(glr); composer.setSize(W_, H);
  renderPass = new RenderPass(S.square.scene, camera); composer.addPass(renderPass);
  bloomPass = new UnrealBloomPass(new THREE.Vector2(W_, H), 0.6, 0.35, 1.3);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  window.__film.frameCount = Math.round(CUES.duration * FPS);
  window.__film.renderFrame = (i) => { try { renderFrame(i); } catch (e) { console.error('FRAME ' + e.stack); throw e; } };
}
window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init().catch((e) => { console.error('INIT ' + e.stack); throw e; });
