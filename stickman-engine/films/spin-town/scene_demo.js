// Spin Town demo (shots 8-16): blocky toy-world look from BLOCKY_STORY_REELS_PROMPT.md.
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1080, H = 1920, FPS = 30;
const BASE = './films/spin-town/';
const D2R = Math.PI / 180;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

const COL = {
  skin: '#D6C8B8', red: '#D93A2E', chant: '#FF7A5C', white: '#ECEBE6', pants: '#2A3446', shoe: '#D93A2E',
  navy: '#2F4A8A', bag: '#8A5A33', hair: '#2B2D30', dog: '#C98B4F',
};

// ---------- textures ----------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const knit = (() => { // fine vertical rib normal map: the knit weave seen in every close-up
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); const img = g.createImageData(256, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) {
    const nx = Math.sin((x / 256) * Math.PI * 2 * 30) * 0.8 + Math.sin(x * 12.9898 + y * 78.233) * 0.08;
    const i = (y * 256 + x) * 4; img.data[i] = 128 + 127 * nx; img.data[i + 1] = 128; img.data[i + 2] = 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();
const mats = new Map();
function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!mats.has(key)) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.85, metalness: 0 });
    if (o.knit) { m.normalMap = knit; m.normalScale.set(0.35, 0.35); }
    if (o.map) m.map = o.map;
    mats.set(key, m);
  }
  return mats.get(key);
}
function rbox(w, h, d, color, o = {}) {
  const r = o.radius ?? Math.min(w, h, d) * 0.08;
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), o.material || mat(color, o));
  m.castShadow = true; m.receiveShadow = true; return m;
}
function textTex(lines, o = {}) {
  const w = o.w || 512, h = o.h || 256;
  return canvasTex(w, h, (g) => {
    g.fillStyle = o.bg || '#ffffff'; g.fillRect(0, 0, w, h);
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach(([txt, size, col, y]) => { g.fillStyle = col; g.font = `900 ${size}px "Segoe UI Black", "Arial Black", sans-serif`; g.fillText(txt, w / 2, y); });
  });
}

// ---------- faces (printed decals; expressions snap) ----------
const faceCache = new Map();
function faceTex(expr, extra = '') {
  const key = expr + extra;
  if (faceCache.has(key)) return faceCache.get(key);
  const t = canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    const ex = [80, 176], ey = 112;
    const eyes = () => ex.forEach((x) => {
      g.fillStyle = '#111'; g.beginPath(); g.ellipse(x, ey, 16, 23, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 6, ey - 9, 5, 0, Math.PI * 2); g.fill();
    });
    const brows = (tilt) => { // tilt > 0: angry (down toward centre), < 0: worried
      g.strokeStyle = '#111'; g.lineWidth = 11; g.lineCap = 'round';
      // outer end at 70 - tilt, inner end at 70 + tilt: angry brows slope down toward the nose
      [[ex[0], 1], [ex[1], -1]].forEach(([x, s]) => { g.beginPath(); g.moveTo(x - 22 * s, 70 - tilt); g.lineTo(x + 22 * s, 70 + tilt); g.stroke(); });
    };
    const mouth = (kind) => {
      g.lineWidth = 8; g.strokeStyle = '#111'; g.lineCap = 'round';
      if (kind === 'smile') { g.beginPath(); g.arc(128, 150, 34, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
      if (kind === 'flat') { g.beginPath(); g.moveTo(104, 182); g.lineTo(152, 182); g.stroke(); }
      if (kind === 'o') { g.fillStyle = '#6b1414'; g.beginPath(); g.ellipse(128, 186, 14, 18, 0, 0, Math.PI * 2); g.fill(); }
      if (kind === 'wobble') { g.beginPath(); g.moveTo(96, 184); for (let x = 96; x <= 160; x += 4) g.lineTo(x, 184 + Math.sin((x - 96) / 8) * 6); g.stroke(); }
      if (kind === 'grin' || kind === 'shout') {
        const top = kind === 'shout' ? 150 : 160, bot = kind === 'shout' ? 222 : 200, hw = kind === 'shout' ? 46 : 40;
        g.fillStyle = '#6b1414'; g.beginPath();
        if (kind === 'shout') { g.moveTo(128 - hw, top); g.lineTo(128 + hw, top); g.lineTo(128 + hw * 0.6, bot); g.lineTo(128 - hw * 0.6, bot); }
        else { g.moveTo(128 - hw, top); g.lineTo(128 + hw, top); g.quadraticCurveTo(128 + hw, bot, 128, bot); g.quadraticCurveTo(128 - hw, bot, 128 - hw, top); }
        g.closePath(); g.fill();
        g.fillStyle = '#fff'; g.fillRect(128 - hw + 4, top, hw * 2 - 8, 12);
        g.fillStyle = '#e07a8a'; g.beginPath(); g.ellipse(128, bot - 10, hw * 0.45, 10, 0, 0, Math.PI * 2); g.fill();
      }
    };
    const shockEyes = () => ex.forEach((x) => {
      g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 7; g.beginPath(); g.arc(x, ey, 24, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#111'; g.beginPath(); g.arc(x, ey, 7, 0, Math.PI * 2); g.fill();
    });
    const swirlEyes = () => ex.forEach((x) => {
      g.strokeStyle = '#111'; g.lineWidth = 5; g.beginPath();
      for (let a = 0; a < Math.PI * 6; a += 0.2) { const r = 2 + a * 1.2; g.lineTo(x + Math.cos(a) * r, ey + Math.sin(a) * r); }
      g.stroke();
    });
    const closedEyes = () => ex.forEach((x) => { g.strokeStyle = '#111'; g.lineWidth = 8; g.beginPath(); g.moveTo(x - 16, ey); g.lineTo(x + 16, ey); g.stroke(); });
    switch (expr) {
      case 'smile': eyes(); brows(0); mouth('smile'); break;
      case 'grin': eyes(); brows(-3); mouth('grin'); break;
      case 'determined': eyes(); brows(10); mouth('flat'); break;
      case 'shout': eyes(); brows(14); mouth('shout'); break;
      case 'shock': shockEyes(); brows(-10); mouth('o');
        g.fillStyle = '#9fd3f5'; g.beginPath(); g.moveTo(214, 40); g.quadraticCurveTo(232, 76, 214, 82); g.quadraticCurveTo(196, 76, 214, 40); g.fill(); break;
      case 'dizzy': swirlEyes(); mouth('wobble'); break;
      case 'blink': closedEyes(); brows(0); mouth('smile'); break;
      case 'blinkDet': closedEyes(); brows(10); mouth('flat'); break;
      default: eyes(); brows(0); mouth('flat');
    }
    if (extra === 'stache') { g.fillStyle = '#3a2a1e'; g.beginPath(); g.ellipse(106, 160, 26, 11, 0.15, 0, Math.PI * 2); g.ellipse(150, 160, 26, 11, -0.15, 0, Math.PI * 2); g.fill(); }
  });
  faceCache.set(key, t); return t;
}

// ---------- blocky avatar ----------
function avatar(o) {
  const root = new THREE.Group();
  const pelvis = new THREE.Group(); pelvis.position.y = 2; root.add(pelvis);
  const limb = (topCol, botCol, split, o2 = {}) => { // a 1x2x1 limb hanging from its pivot, two-tone
    const g = new THREE.Group();
    const a = rbox(1, 2 * split, 1, topCol, { knit: o2.knit }); a.position.y = -split; g.add(a);
    const b = rbox(0.98, 2 * (1 - split) + 0.04, 0.98, botCol, { r: 0.6 }); b.position.y = -2 * split - (1 - split) + 0.02; g.add(b);
    return g;
  };
  const legL = limb(o.pants, o.shoe, 0.85, { knit: true }); legL.position.x = 0.5;
  const legR = limb(o.pants, o.shoe, 0.85, { knit: true }); legR.position.x = -0.5;
  pelvis.add(legL, legR);
  const torso = new THREE.Group(); pelvis.add(torso);
  const tm = rbox(2, 2, 1, o.shirt, { knit: true }); tm.position.y = 1; torso.add(tm);
  if (o.stripe) { const s = rbox(2.02, 0.28, 1.02, o.stripe, { knit: true }); s.position.y = 1.35; torso.add(s); }
  if (o.bag) { const strap = rbox(0.25, 2.6, 1.06, o.bag); strap.position.set(0, 1, 0); strap.rotation.z = 0.75; torso.add(strap); const bag = rbox(0.9, 0.8, 0.5, o.bag); bag.position.set(-1.3, 0.2, 0.3); torso.add(bag); }
  const armL = limb(o.sleeve || o.shirt, COL.skin, o.short ? 0.45 : 0.7, { knit: true }); armL.position.set(1.5, 2, 0);
  const armR = limb(o.sleeve || o.shirt, COL.skin, o.short ? 0.45 : 0.7, { knit: true }); armR.position.set(-1.5, 2, 0);
  torso.add(armL, armR);
  const head = new THREE.Group(); head.position.y = 2; torso.add(head);
  const neck = rbox(0.5, 0.14, 0.5, COL.skin, { r: 0.6 }); neck.position.y = 0.05; head.add(neck);
  const hm = rbox(1, 1, 1, COL.skin, { r: 0.6, radius: 0.1 }); hm.position.y = 0.62; head.add(hm);
  const faceMat = new THREE.MeshBasicMaterial({ transparent: true, map: faceTex('smile'), toneMapped: true });
  faceMat.color.set(0xd8d8d8);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), faceMat); face.position.set(0, 0.62, 0.503); head.add(face);
  if (o.cap) {
    const crown = rbox(1.08, 0.36, 1.08, o.cap, { r: 0.7, radius: 0.12 }); crown.position.y = 1.2; head.add(crown);
    const brim = rbox(1.0, 0.08, 0.55, o.cap, { r: 0.7, radius: 0.03 }); brim.position.set(0, 1.07, 0.72); head.add(brim);
    const hair = rbox(1.06, 0.3, 0.3, COL.hair, { r: 0.5 }); hair.position.set(0, 0.95, -0.42); head.add(hair);
  }
  const extra = o.extra || '';
  return {
    root, pelvis, torso, head, armL, armR, legL, legR,
    setFace(e) { faceMat.map = faceTex(e, extra); },
  };
}
function resetPose(c) {
  c.root.rotation.set(0, 0, 0); c.pelvis.position.set(0, 2, 0); c.pelvis.rotation.set(0, 0, 0);
  c.torso.rotation.set(0, 0, 0); c.torso.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0);
  for (const l of [c.armL, c.armR, c.legL, c.legR]) l.rotation.set(0, 0, 0);
}
function idle(c, t, seed = 0) { // never fully still: breathing, small sways
  c.torso.scale.y = 1 + 0.012 * Math.sin(t * Math.PI * 1.0 + seed);
  c.head.rotation.z = 0.04 * Math.sin(t * 1.7 + seed); c.head.rotation.y = 0.06 * Math.sin(t * 0.9 + seed);
  c.armL.rotation.z = 0.06 + 0.03 * Math.sin(t * 2 + seed); c.armR.rotation.z = -0.06 - 0.03 * Math.sin(t * 2 + seed);
}
const blinkAt = (t, seed) => ((t + seed) % 2.9) < 0.1;
function tpose(c) { c.armL.rotation.z = 88 * D2R; c.armR.rotation.z = -88 * D2R; }

function dog() {
  const root = new THREE.Group();
  const body = rbox(1.0, 1.0, 1.9, COL.dog, { knit: true }); body.position.y = 1.2; root.add(body);
  const legs = [[0.32, 0.6], [-0.32, 0.6], [0.32, -0.6], [-0.32, -0.6]].map(([x, z]) => { const l = rbox(0.34, 0.75, 0.34, COL.dog); l.position.set(x, 0.38, z); root.add(l); return l; });
  const head = new THREE.Group(); head.position.set(0, 1.9, 1.05); root.add(head);
  head.add(rbox(1.0, 0.9, 0.9, COL.dog, { radius: 0.1 }));
  const snout = rbox(0.5, 0.35, 0.3, '#E8C9A0'); snout.position.set(0, -0.22, 0.55); head.add(snout);
  const nose = rbox(0.2, 0.14, 0.1, '#222'); nose.position.set(0, -0.12, 0.72); head.add(nose);
  for (const s of [1, -1]) { const ear = rbox(0.22, 0.5, 0.3, '#7A4E2A'); ear.position.set(0.5 * s, 0.1, 0); ear.rotation.z = 0.25 * s; head.add(ear); }
  const fm = new THREE.MeshBasicMaterial({ transparent: true, map: faceTex('dogeyes') }); fm.color.set(0xd8d8d8);
  const eyes = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), fm); eyes.position.set(0, 0.15, 0.457); head.add(eyes);
  const tail = rbox(0.18, 0.18, 0.7, COL.dog); tail.position.set(0, 1.6, -1.15); tail.rotation.x = -0.6; root.add(tail);
  return { root, head, tail, legs };
}
faceCache.set('dogeyes', canvasTex(256, 256, (g) => { // calm, unbothered dog
  g.clearRect(0, 0, 256, 256); g.fillStyle = '#111';
  [84, 172].forEach((x) => { g.beginPath(); g.ellipse(x, 120, 15, 20, 0, 0, Math.PI * 2); g.fill(); });
  g.strokeStyle = '#111'; g.lineWidth = 8; [84, 172].forEach((x) => { g.beginPath(); g.moveTo(x - 20, 96); g.lineTo(x + 20, 96); g.stroke(); });
}));

// ---------- props ----------
function sign(lines, w, h, o = {}) {
  const tex = textTex(lines, o);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
  m.receiveShadow = true; return m;
}
function stopwatch() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.35, 48), mat('#C9CED6', { r: 0.35 })); body.castShadow = true; g.add(body);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.95, 48), new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTex(256, 256, (c) => {
    c.fillStyle = '#fdfcf6'; c.fillRect(0, 0, 256, 256); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#E1335D'; c.font = '900 108px "Segoe UI Black", sans-serif'; c.fillText('3.0', 128, 118);
    c.fillStyle = '#333'; c.font = '900 34px "Segoe UI Black", sans-serif'; c.fillText('SEC', 128, 192);
  }) }));
  face.rotation.x = -Math.PI / 2; face.position.y = 0.18; g.add(face);
  const knob = rbox(0.3, 0.3, 0.3, '#C9CED6', { r: 0.35 }); knob.position.set(0, 0, -1.2); g.add(knob);
  return g;
}
function chair() {
  const g = new THREE.Group(); const spin = new THREE.Group(); g.add(spin);
  const seat = rbox(2.2, 0.4, 2.2, '#3E6FB8', { knit: true }); seat.position.y = 2.1; spin.add(seat);
  const back = rbox(2.2, 2.2, 0.4, '#3E6FB8', { knit: true }); back.position.set(0, 3.3, -0.95); spin.add(back);
  const pole = rbox(0.3, 1.6, 0.3, '#8a8f98', { r: 0.4 }); pole.position.y = 1.1; g.add(pole);
  for (let i = 0; i < 5; i++) { const leg = rbox(1.3, 0.2, 0.3, '#5c6068'); const a = (i / 5) * Math.PI * 2; leg.position.set(Math.cos(a) * 0.6, 0.3, Math.sin(a) * 0.6); leg.rotation.y = -a; g.add(leg); }
  return { g, spin };
}

// ---------- sets ----------
function gradientBg(top, bot) { return canvasTex(4, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); }); }
function lights(scene, o) {
  scene.add(new THREE.HemisphereLight(o.sky, o.ground, o.hemi));
  const key = new THREE.DirectionalLight(o.key, o.keyI); key.position.set(...o.keyPos); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 4; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80 });
  scene.add(key, key.target);
}
function plankTex(base, line, n) {
  return canvasTex(512, 512, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < n; i++) { const y = (i * 512) / n; g.fillStyle = i % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.04)'; g.fillRect(0, y, 512, 512 / n); g.fillStyle = line; g.fillRect(0, y, 512, 3); }
  });
}
function buildBedroom() {
  const s = new THREE.Scene(); s.background = new THREE.Color('#1d2433');
  lights(s, { sky: '#d9e6f5', ground: '#7a6048', hemi: 1.0, key: '#FFF1DE', keyI: 2.4, keyPos: [-9, 16, 12] });
  const lamp = new THREE.PointLight('#ffcf8f', 18, 18, 1.6); lamp.position.set(7, 6.5, -4); s.add(lamp);
  const floorT = plankTex('#B98A5E', 'rgba(70,40,20,0.35)', 10); floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(2, 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.75 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  const wallM = mat('#9DC3D9', { r: 0.9 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), wallM); back.position.set(0, 8, -8); back.receiveShadow = true; s.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), wallM); left.rotation.y = Math.PI / 2; left.position.set(-11, 8, 4); left.receiveShadow = true; s.add(left);
  const right = left.clone(); right.rotation.y = -Math.PI / 2; right.position.x = 12; s.add(right);
  const trim = rbox(40, 1.2, 0.3, '#F2EFE8'); trim.position.set(0, 0.6, -7.9); s.add(trim);
  // window with pre-dawn sky (5 a.m.)
  const win = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.6), new THREE.MeshBasicMaterial({ map: gradientBg('#1f2a5c', '#f0a46b') })); win.position.set(-5, 7, -7.95); s.add(win);
  for (const [w, h, x, y] of [[4.8, 0.35, -5, 9.4], [4.8, 0.35, -5, 4.6], [0.35, 5, -7.3, 7], [0.35, 5, -2.7, 7], [0.25, 4.6, -5, 7]]) { const f = rbox(w, h, 0.35, '#F2EFE8'); f.position.set(x, y, -7.8); s.add(f); }
  // bed
  const bed = rbox(5, 1.6, 7.5, '#F2EFE8'); bed.position.set(-7.5, 0.8, -3.8); s.add(bed);
  const blanket = rbox(5.1, 0.5, 5.2, COL.red, { knit: true }); blanket.position.set(-7.5, 1.8, -2.6); s.add(blanket);
  const pillow = rbox(3.6, 0.7, 1.6, '#ffffff'); pillow.position.set(-7.5, 2.0, -6.6); s.add(pillow);
  // poster + spin counter on the back wall
  const poster = sign([['TOWN', 92, COL.red, 70], ['AUDITION', 92, '#1D79D9', 165], ['SAT', 70, '#222', 240]], 3.4, 2.6, { w: 512, h: 300, bg: '#FFF6D6' }); poster.position.set(-0.6, 8.6, -7.95); s.add(poster);
  const counter = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.2), new THREE.MeshStandardMaterial({ roughness: 0.6 })); counter.position.set(3.6, 8.2, -7.85); s.add(counter);
  const counterFrame = rbox(3.9, 2.5, 0.2, '#2B2D30'); counterFrame.position.set(3.6, 8.2, -8.0); s.add(counterFrame);
  const counterTex = Object.fromEntries([198, 199, 200].map((n) => [n, textTex([['SPINS', 64, '#ffffff', 60], [String(n), 150, n === 200 ? '#F8F30C' : '#ffffff', 175]], { w: 400, h: 245, bg: '#1b1e24' })]));
  // nightstand + alarm clock
  const clockSet = new THREE.Group(); s.add(clockSet); // only shown in the 5 a.m. shot
  const stand = rbox(1.8, 2.4, 1.6, '#E9E3D6'); stand.position.set(-1.3, 1.2, 4.6); clockSet.add(stand);
  const clock = rbox(1.5, 0.9, 0.7, '#E1335D', { r: 0.5 }); clock.position.set(-1.3, 2.9, 4.7); clockSet.add(clock);
  const clockFace = sign([['5:00', 150, '#ff3b3b', 128]], 1.2, 0.6, { w: 512, h: 256, bg: '#14161a' }); clockFace.position.set(-1.3, 2.9, 5.06); clockFace.material = new THREE.MeshBasicMaterial({ map: clockFace.material.map }); clockSet.add(clockFace);
  const bells = [-0.45, 0.45].map((x) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#C9CED6', { r: 0.3 })); b.position.set(-1.3 + x, 3.35, 4.7); b.castShadow = true; clockSet.add(b); return b; });
  // desk + chair
  const desk = rbox(5, 0.4, 3, '#C79A6B'); desk.position.set(8.5, 3.6, -5.5); s.add(desk);
  for (const [x, z] of [[6.3, -4.3], [10.7, -4.3], [6.3, -6.7], [10.7, -6.7]]) { const l = rbox(0.35, 3.4, 0.35, '#8E6A47'); l.position.set(x, 1.7, z); s.add(l); }
  const deskLamp = rbox(0.6, 2, 0.6, '#F8C34A'); deskLamp.position.set(9.8, 4.8, -6.2); s.add(deskLamp);
  const ch = chair(); ch.g.position.set(6.5, 0, -1.8); s.add(ch.g);
  // rug
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.08, 64), new THREE.MeshStandardMaterial({ roughness: 0.95, map: canvasTex(256, 256, (g) => {
    g.fillStyle = '#E6B84A'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#D93A2E'; g.lineWidth = 14;
    for (const r of [110, 70, 30]) { g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.stroke(); }
  }) })); rug.position.y = 0.04; rug.receiveShadow = true; s.add(rug);
  const hero = avatar({ shirt: COL.white, short: true, pants: COL.pants, shoe: COL.shoe, cap: COL.red }); s.add(hero.root);
  const pup = dog(); s.add(pup.root);
  const sw = stopwatch(); s.add(sw);
  counter.material.map = counterTex[198];
  return { scene: s, hero, pup, chair: ch, sw, counter, counterTex, clock, bells, clockSet };
}
function buildPorch() {
  const s = new THREE.Scene(); s.background = gradientBg('#4C8CB2', '#8FAFBD');
  lights(s, { sky: '#BFD9EA', ground: '#5E7A4C', hemi: 0.95, key: '#FFF4E5', keyI: 2.3, keyPos: [-10, 16, 14] });
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat('#49BA4D', { r: 0.95 })); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; s.add(grass);
  const deckT = plankTex('#B4835A', 'rgba(60,35,15,0.4)', 8); deckT.wrapS = deckT.wrapT = THREE.RepeatWrapping; deckT.repeat.set(1, 3);
  const deck = new THREE.Mesh(new RoundedBoxGeometry(26, 0.6, 7, 3, 0.1), new THREE.MeshStandardMaterial({ map: deckT, roughness: 0.8 })); deck.position.set(0, 0.3, 0); deck.receiveShadow = true; deck.castShadow = true; s.add(deck);
  const wall = rbox(30, 12, 0.6, '#CFDAD3'); wall.position.set(0, 6, -3.6); s.add(wall);
  const roof = rbox(32, 1.2, 4, '#C2453A'); roof.position.set(0, 12.2, -2.5); s.add(roof);
  const door = rbox(3.2, 6, 0.3, '#9EC6E6'); door.position.set(-5, 3.6, -3.2); s.add(door);
  const knob = rbox(0.3, 0.3, 0.3, '#F8C34A'); knob.position.set(-3.9, 3.6, -3.0); s.add(knob);
  const win = rbox(4, 3.4, 0.3, '#2E4A66'); win.position.set(5, 6, -3.2); s.add(win);
  for (const [w, h, x, y] of [[4.6, 0.35, 5, 7.85], [4.6, 0.35, 5, 4.15], [0.35, 4, 7.15, 6], [0.35, 4, 2.85, 6]]) { const f = rbox(w, h, 0.4, '#F2EFE8'); f.position.set(x, y, -3.0); s.add(f); }
  const mailbox = rbox(1.2, 0.9, 0.6, '#1D79D9'); mailbox.position.set(-1.8, 4.6, -3.1); s.add(mailbox);
  for (let x = -12; x <= 12; x += 3) { const p = rbox(0.4, 2.4, 0.4, '#F2EFE8'); p.position.set(x, 1.8, 3.2); if (Math.abs(x) > 2) s.add(p); }
  for (const sx of [1, -1]) { const rail = rbox(10, 0.3, 0.3, '#F2EFE8'); rail.position.set(sx * 7.5, 2.9, 3.2); s.add(rail); }
  const path = rbox(4, 0.1, 30, '#C3CED7'); path.position.set(0, 0.05, 18); s.add(path);
  for (let x = -24; x <= 24; x += 1.4) { if (Math.abs(x) < 2.5) continue; const pk = rbox(0.6, 2.2, 0.25, '#ffffff'); pk.position.set(x, 1.1, 14); s.add(pk); }
  const bush = (x, z, r) => { const g = new THREE.Group(); for (const [dx, dy, rr] of [[0, 0, 1], [0.8, -0.2, 0.75], [-0.8, -0.25, 0.7]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r * rr, 24, 16), mat('#3E9B44', { r: 0.9 })); m.position.set(dx * r, r * 0.8 + dy * r, 0); m.castShadow = true; g.add(m); } g.position.set(x, 0, z); s.add(g); };
  bush(-10, 4.8, 1.4); bush(10, 4.8, 1.5); bush(-14, 1, 1.8);
  const mail = avatar({ shirt: COL.navy, short: true, pants: '#22262E', shoe: '#222', cap: COL.navy, bag: COL.bag, stripe: '#F8C34A', extra: 'stache' }); s.add(mail.root);
  const letterGeo = new THREE.PlaneGeometry(0.7, 0.45);
  const letterMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, map: canvasTex(64, 40, (g) => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, 64, 40); g.strokeStyle = '#E1335D'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(32, 22); g.lineTo(64, 0); g.stroke(); }) });
  const letters = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(letterGeo, letterMat); m.castShadow = true; s.add(m); return m; });
  return { scene: s, mail, letters };
}

// ---------- shots (times land on word starts from cues.json) ----------
// cam: [from, to, lookFrom, lookTo, fov]
const SHOTS = [
  { t: [0, 1.41], set: 'room', cam: [[0, 3.6, 12.5], [0, 3.5, 11.6], [0, 3.4, 0], [0, 3.4, 0], 42], dof: true, focusOn: 'clock',
    act(S, lt, t) { const h = S.room.hero; h.root.position.set(0.6, 0, -1); h.setFace(blinkAt(t, 0.4) ? 'blinkDet' : 'determined');
      const a = lt * Math.PI * 2 * 1.4; h.pelvis.position.x = Math.sin(a) * 0.35; h.pelvis.position.z = Math.cos(a) * 0.2; h.torso.rotation.z = -Math.sin(a) * 0.14; h.legL.rotation.x = Math.cos(a) * 0.1; h.legR.rotation.x = -Math.cos(a) * 0.1;
      h.armL.rotation.set(0, 0, 0.55); h.armR.rotation.set(0, 0, -0.55); h.head.rotation.z = Math.sin(a) * 0.1;
      const ring = Math.sin(t * 90) * 0.06; S.room.clock.rotation.z = ring; S.room.bells.forEach((b) => (b.rotation.z = ring * 2)); } },
  { t: [1.41, 3.07], set: 'room', cam: [[1.4, 4.6, 14.5], [1.6, 4.7, 13.2], [1.6, 5.0, -3], [1.8, 5.2, -3], 44],
    act(S, lt, t) { const h = S.room.hero; h.root.position.set(0, 0, 0); tpose(h); h.root.rotation.y = lt * Math.PI * 2 * 2.2; h.setFace('grin');
      h.torso.rotation.z = Math.sin(lt * 9) * 0.05; h.head.rotation.x = -0.12;
      S.room.counter.material.map = S.room.counterTex[t < 1.92 ? 198 : t < 2.48 ? 199 : 200]; } },
  { t: [3.07, 3.82], set: 'room', chant: true, cam: [[0, 3.6, 11.2], [0, 3.7, 10.4], [0, 5.3, 0], [0, 5.3, 0], 44], shake: true, dof: true, focusOn: 'heroHead',
    act: chantAct },
  { t: [3.82, 5.88], set: 'room', cam: [[0.5, 3.8, 15], [0.3, 3.7, 13.6], [0, 3.1, 0], [0, 3.1, 0], 42],
    act(S, lt, t) { const h = S.room.hero; h.root.position.set(0, 0, 0); const stopT = 5.26;
      if (t < stopT) { tpose(h); h.root.rotation.y = (t - 3.82) * Math.PI * 2 * 2.4; h.setFace('grin'); }
      else { const k = t - stopT; h.root.rotation.y = (stopT - 3.82) * Math.PI * 2 * 2.4 + (1 - Math.exp(-k * 9)) * 1.2;
        const wob = Math.exp(-k * 1.6) * Math.sin(k * 14); h.torso.rotation.z = wob * 0.3; h.pelvis.rotation.z = -wob * 0.12; h.head.rotation.z = wob * 0.35;
        h.armL.rotation.z = (88 - k * 60) * D2R + wob * 0.4; h.armR.rotation.z = -(88 - k * 60) * D2R + wob * 0.4; h.setFace('dizzy'); } } },
  { t: [5.88, 7.88], set: 'room', cam: [[0.6, 19, 1.0], [0.6, 17, 1.0], [0.6, 0, 1.0], [0.6, 0, 1.0], 42], top: true,
    act(S, lt, t) { const h = S.room.hero; h.root.position.set(-0.6, 0.5, 0.9); h.root.rotation.x = -Math.PI / 2; h.setFace(t > 6.95 ? 'shock' : 'dizzy');
      h.armL.rotation.z = 1.2; h.armR.rotation.z = -1.2; h.legL.rotation.z = 0.25 + Math.sin(t * 13) * 0.08; h.legR.rotation.z = -0.25 - Math.sin(t * 11) * 0.08; h.head.rotation.y = Math.sin(t * 3) * 0.15;
      S.room.sw.visible = true; S.room.sw.position.set(3.0, 0.2, -3.2); S.room.sw.rotation.y = 0; } },
  { t: [7.88, 9.05], set: 'room', cam: [[6.0, 4.8, 10.5], [6.0, 4.7, 9.6], [5.6, 2.9, -1.5], [5.6, 2.9, -1.5], 44],
    act(S, lt, t) { const h = S.room.hero; h.root.position.set(3.4, 0, 1.0); h.root.rotation.y = 60 * D2R; h.setFace('determined'); idle(h, t);
      h.armL.rotation.x = -Math.PI / 2 + Math.sin(t * 25) * 0.25; S.room.chair.spin.rotation.y = lt * Math.PI * 2 * 3.2; } },
  { t: [9.05, 10.15], set: 'room', cam: [[0, 2.0, 7.2], [0, 1.9, 6.4], [0, 1.6, 0], [0, 1.6, 0], 42], dog: true,
    act(S, lt, t) { const d = S.room.pup; d.root.position.set(0, 0.08, 0); d.root.rotation.y = lt * Math.PI * 2 * 2.0; d.tail.rotation.y = Math.sin(t * 20) * 0.6;
      S.room.hero.root.position.set(0, -50, 0); } },
  { t: [10.15, 11.02], set: 'porch', cam: [[0, 4.4, 18], [0, 4.2, 16.5], [0, 3.6, 0], [0, 3.6, 0], 44],
    act(S, lt, t) { const m = S.porch.mail; m.root.position.set(0, 0.6, 0.5); tpose(m); m.root.rotation.y = lt * Math.PI * 2 * 2.6; m.setFace('shock'); letterFly(S, lt, true); } },
  { t: [11.02, 12.26], set: 'porch', cam: [[0.4, 5.6, 4.6], [0.3, 5.5, 4.0], [0, 5.3, 0.5], [0, 5.3, 0.5], 40], dof: true, focusOn: 'mailHead',
    act(S, lt, t) { const m = S.porch.mail; m.root.position.set(0, 0.6, 0.5); m.setFace(t > 11.75 ? 'grin' : 'smile'); idle(m, t, 1);
      m.armR.rotation.x = -0.4; m.armR.rotation.z = -0.25; m.torso.rotation.z = Math.sin(t * 4) * 0.05; letterFly(S, 0, false); } },
  { t: [12.26, 13.45], set: 'porch', cam: [[3.5, 4.0, 17], [3.2, 3.9, 16], [0, 2.8, 3], [-0.5, 2.8, 4], 44],
    act(S, lt, t) { const m = S.porch.mail; const z = 1 + lt * 2.4; m.root.position.set(Math.sin(lt * 7) * 1.6, 0.6 - Math.max(0, z - 3.3) * 0, Math.min(z, 3.2));
      if (z > 3.2) m.root.position.y = 0.6; m.root.rotation.z = Math.sin(lt * 7) * 0.22; m.root.rotation.y = Math.cos(lt * 7) * 0.5; m.setFace('dizzy');
      const w = Math.sin(lt * 12); m.legL.rotation.x = w * 0.5; m.legR.rotation.x = -w * 0.5; m.armL.rotation.x = -w * 0.5; m.armR.rotation.x = w * 0.5; m.armL.rotation.z = 0.5; m.armR.rotation.z = -0.5;
      letterFly(S, 0, false); } },
  { t: [13.45, 99], set: 'room', chant: true, cam: [[0, 3.6, 11.2], [0, 3.7, 10.4], [0, 5.3, 0], [0, 5.3, 0], 44], shake: true, dof: true, focusOn: 'heroHead',
    act: chantAct },
];
function chantAct(S, lt, t) { // arms pump on BOOM and on CHA, head tilts back, shout face
  const h = S.room.hero; h.root.position.set(0, 0, 0); h.setFace('shout');
  const c0 = CUES.chants.find((c) => t >= c - 0.1) !== undefined ? Math.max(...CUES.chants.filter((c) => t >= c - 0.1)) : CUES.chants[0];
  const k = t - c0; const beat = (x) => Math.exp(-Math.max(0, x) * 7) * (x >= 0 ? 1 : 0);
  const pump = Math.max(beat(k), beat(k - 0.32));
  const up = (120 + 45 * pump) * D2R; h.armL.rotation.x = -up; h.armR.rotation.x = -up; h.armL.rotation.z = 0.1; h.armR.rotation.z = -0.1;
  h.head.rotation.x = -0.12 - pump * 0.1; h.torso.rotation.x = -0.05 - pump * 0.05; h.pelvis.position.y = 2 + pump * 0.12;
}
function letterFly(S, lt, on) {
  S.porch.letters.forEach((m, i) => {
    m.visible = on; if (!on) return;
    const f = (lt * 1.4 + i * 0.137) % 1; const a = lt * 9 + i * 2.4; const r = 1.6 + f * 6;
    m.position.set(Math.cos(a) * r, 3.4 + Math.sin(i * 3.1) * 1.5 + f * 1.5, 0.5 + Math.sin(a) * r);
    m.rotation.set(a * 1.3 + i, a * 0.7, i);
  });
}

// ---------- render ----------
let CUES, glr, ctx, composer, renderPass, bokeh, S, camera;
function shotAt(t) { return SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) || SHOTS[SHOTS.length - 1]; }
function noise(t, s) { return Math.sin(t * 6.1 * 2 * Math.PI + s) * 0.6 + Math.sin(t * 9.7 * 2 * Math.PI + s * 2) * 0.4; }
function renderFrame(i) {
  const t = i / FPS; const sh = shotAt(t); const lt = t - sh.t[0]; const dur = Math.min(sh.t[1], CUES.duration) - sh.t[0];
  const k = smooth(clamp01(lt / dur));
  for (const c of [S.room.hero, S.porch.mail]) { resetPose(c); c.root.position.set(0, 0, 0); }
  S.room.hero.setFace('smile'); S.room.sw.visible = false; S.room.pup.root.position.set(-50, 0, 0); S.room.pup.root.rotation.set(0, 0, 0);
  S.room.chair.spin.rotation.y = 0.4; S.room.clockSet.visible = sh === SHOTS[0]; S.room.clock.rotation.z = 0; S.room.bells.forEach((b) => (b.rotation.z = 0));
  S.room.counter.material.map = S.room.counterTex[SHOTS.indexOf(sh) < 1 ? 198 : 200];
  sh.act(S, lt, t);
  const [from, to, lf, lt2, fov] = sh.cam; const p = lerp3(from, to, k); const look = lerp3(lf, lt2, k);
  if (sh.shake) { p[0] += noise(t, 1) * 0.05; p[1] += noise(t, 2) * 0.05; look[0] += noise(t, 3) * 0.04; }
  camera.fov = fov; camera.up.set(0, sh.top ? 0 : 1, sh.top ? -1 : 0); camera.position.set(...p); camera.lookAt(...look); camera.updateProjectionMatrix();
  const scene = sh.set === 'room' ? S.room.scene : S.porch.scene;
  renderPass.scene = scene; renderPass.camera = camera;
  bokeh.enabled = !!sh.dof;
  if (sh.dof) {
    const target = new THREE.Vector3();
    if (sh.focusOn === 'clock') S.room.clock.getWorldPosition(target);
    else (sh.focusOn === 'mailHead' ? S.porch.mail.head : S.room.hero.head).getWorldPosition(target), target.y += 0.6;
    bokeh.uniforms.focus.value = camera.position.distanceTo(target); bokeh.uniforms.aperture.value = 0.0025; bokeh.uniforms.maxblur.value = 0.008;
    bokeh.scene = scene; bokeh.camera = camera;
  }
  composer.render();
  ctx.drawImage(glr.domElement, 0, 0);
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(228,228,228)'; ctx.fillRect(0, 0, W, H); ctx.restore(); // grade the 3D only
  drawCaption(t);
}

// captions: 1-3 word chunks, current word yellow, solid box at 69 % height; chant in caps in team colour
let CHUNKS = [];
function buildChunks(words) {
  const out = []; let cur = [];
  words.forEach((w, i) => { cur.push(w); const end = w.brk || i === words.length - 1; if (cur.length === 3 || end) { out.push(cur); cur = []; } }); // a pause = sentence or comma break
  return out.map((ws, i) => ({ ws, s: ws[0].s, e: Math.min(ws[ws.length - 1].e + 0.35, out[i + 1] ? out[i + 1][0].s : 1e9) }));
}
function box(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function drawCaption(t) {
  const chant = CUES.chants.find((c) => t >= c && t < c + 0.78);
  ctx.textBaseline = 'middle';
  if (chant !== undefined) {
    ctx.font = '900 64px "Segoe UI Black", "Segoe UI", sans-serif'; const txt = 'BOOM-CHA!'; const w = ctx.measureText(txt).width;
    ctx.fillStyle = '#141619'; box(540 - w / 2 - 22, 1322 - 46, w + 44, 92, 14);
    ctx.lineWidth = 6; ctx.strokeStyle = '#141619'; ctx.fillStyle = COL.chant; ctx.textAlign = 'center'; ctx.strokeText(txt, 540, 1324); ctx.fillText(txt, 540, 1324); return;
  }
  const ch = CHUNKS.find((c) => t >= c.s && t < c.e); if (!ch) return;
  ctx.font = '700 54px "Segoe UI", sans-serif'; ctx.textAlign = 'left';
  const gap = 14; const widths = ch.ws.map((w) => ctx.measureText(w.w).width); const total = widths.reduce((a, b) => a + b, 0) + gap * (ch.ws.length - 1);
  ctx.fillStyle = '#141619'; box(540 - total / 2 - 20, 1322 - 40, total + 40, 80, 12);
  let x = 540 - total / 2;
  ch.ws.forEach((w, i) => { const active = t >= w.s && (i === ch.ws.length - 1 || t < ch.ws[i + 1].s); ctx.fillStyle = active ? '#F8F30C' : '#FCFFFF'; ctx.fillText(w.w, x, 1324); x += widths[i] + gap; });
}

async function init() {
  CUES = await (await fetch(BASE + 'cues.json')).json();
  CHUNKS = buildChunks(CUES.words);
  await document.fonts.load('700 54px "Segoe UI"'); await document.fonts.load('900 64px "Segoe UI Black"');
  const out = document.getElementById('c'); ctx = out.getContext('2d');
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W, H, false); glr.toneMapping = THREE.ACESFilmicToneMapping; glr.toneMappingExposure = 1.2; glr.outputColorSpace = THREE.SRGBColorSpace;
  glr.shadowMap.enabled = true; glr.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 300);
  S = { room: buildBedroom(), porch: buildPorch() };
  composer = new EffectComposer(glr); composer.setSize(W, H);
  renderPass = new RenderPass(S.room.scene, camera); composer.addPass(renderPass);
  bokeh = new BokehPass(S.room.scene, camera, { focus: 6, aperture: 0.0025, maxblur: 0.008 }); composer.addPass(bokeh);
  composer.addPass(new OutputPass());
  window.__film.frameCount = Math.round(CUES.duration * FPS);
  window.__film.renderFrame = renderFrame;
}
window.__film = { fps: FPS, width: W, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
