// Spin Town demo (shots 8-16): blocky toy-world look from BLOCKY_STORY_REELS_PROMPT.md.
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W_ = 1080, H = 1920, FPS = 30;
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
    if (extra === 'glasses') { g.strokeStyle = '#111'; g.lineWidth = 7; [80, 176].forEach((x) => { g.beginPath(); g.arc(x, 112, 34, 0, Math.PI * 2); g.stroke(); }); g.beginPath(); g.moveTo(114, 108); g.lineTo(142, 108); g.stroke(); }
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
function stopwatch(label = '3.0') {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.35, 48), mat('#C9CED6', { r: 0.35 })); body.castShadow = true; g.add(body);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.95, 48), new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTex(256, 256, (c) => {
    c.fillStyle = '#fdfcf6'; c.fillRect(0, 0, 256, 256); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#E1335D'; c.font = '900 108px "Segoe UI Black", sans-serif'; c.fillText(label, 128, 118);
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
  const sw1 = stopwatch('1.0'); sw1.position.set(3.2, 0.2, 3.0); sw1.rotation.x = 0.5; s.add(sw1);
  const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.05, 6, 64, Math.PI * 1.3), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 })); s.add(r); return r; });
  const dust = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.2, 48), new THREE.MeshBasicMaterial({ color: '#E8D8B8', transparent: true, opacity: 0.5, depthWrite: false })); dust.rotation.x = -Math.PI / 2; dust.position.y = 0.1; s.add(dust);
  counter.material.map = counterTex[198];
  return { scene: s, hero, pup, chair: ch, sw, sw1, rings, dust, counter, counterTex, clock, bells, clockSet };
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

// ---------- v2 sets: town at night, wedding, funeral, dentist, theatre ----------
const SHIRTS = ['#E1335D', '#1D79D9', '#F8C34A', '#3FB06B', '#9B5DE5', '#FF8C42', '#2EC4B6', '#F15BB5'];
function emis(color) { return new THREE.MeshBasicMaterial({ color }); }
function dance(c, t, seed = 0, amp = 1) { // bounce on the 144 BPM bed, arms alternate
  const b = t * 2.4 * Math.PI + seed; const up = Math.abs(Math.sin(b));
  c.pelvis.position.y = 2 + up * 0.35 * amp; c.torso.rotation.z = Math.sin(b) * 0.12 * amp; c.head.rotation.z = -Math.sin(b) * 0.15 * amp;
  c.armL.rotation.z = (60 + 90 * up) * D2R * amp; c.armR.rotation.z = -(60 + 90 * Math.abs(Math.cos(b))) * D2R * amp;
  c.legL.rotation.x = Math.sin(b) * 0.35 * amp; c.legR.rotation.x = -Math.sin(b) * 0.35 * amp;
}
function veil(c) { const v = rbox(1.15, 1.4, 0.12, '#ffffff', { radius: 0.05 }); v.position.set(0, 0.55, -0.6); c.head.add(v); const t = rbox(1.1, 0.25, 1.1, '#ffffff'); t.position.y = 1.18; c.head.add(t); }
function tophat(c, col) { const b = rbox(1.3, 0.1, 1.3, col); b.position.y = 1.15; c.head.add(b); const t = rbox(0.9, 0.8, 0.9, col); t.position.y = 1.6; c.head.add(t); }
function confettiSet(s, n) {
  const geo = new THREE.PlaneGeometry(0.3, 0.18);
  return Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: SHIRTS[i % SHIRTS.length], side: THREE.DoubleSide })); s.add(m); return m; });
}
function confettiFall(list, t, cx, cy, cz, spread) {
  list.forEach((m, i) => { const f = ((t * 0.35 + i * 0.0731) % 1); const a = i * 2.39;
    m.position.set(cx + Math.cos(a) * spread * ((i % 7) / 7 + 0.2) + Math.sin(t * 2 + i) * 0.3, cy - f * cy, cz + Math.sin(a) * spread * 0.6);
    m.rotation.set(t * 3 + i, t * 2 + i * 0.5, i); });
}
function buildTown() {
  const s = new THREE.Scene(); s.background = gradientBg('#0B1230', '#2A2F5C');
  const hemi = new THREE.HemisphereLight('#8FA3E8', '#2a2030', 1.1); s.add(hemi);
  const key = new THREE.DirectionalLight('#AFC2FF', 1.3); key.position.set(-10, 20, 10); key.target.position.set(0, 0, -6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 4; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 }); s.add(key, key.target);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 120), mat('#3A3F4B', { r: 0.95 })); road.rotation.x = -Math.PI / 2; road.position.z = -20; road.receiveShadow = true; s.add(road);
  for (const sx of [1, -1]) { const walk = rbox(5, 0.3, 120, '#8D93A0'); walk.position.set(sx * 9.5, 0.15, -20); walk.receiveShadow = true; s.add(walk); }
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat('#2E6B3A', { r: 0.95 })); grass.rotation.x = -Math.PI / 2; grass.position.y = -0.02; s.add(grass);
  const windows = []; const bulbs = []; const warm = [];
  const winOn = emis('#FFD27A'), winOff = emis('#1A1F33'), bulbOff = emis('#3a3a44');
  const house = (x, z, col, side) => { // side +1: house on +x, faces -x
    const g = new THREE.Group(); g.position.set(x, 0, z); s.add(g);
    const body = rbox(7, 7, 6, col, { knit: true }); body.position.y = 3.5; g.add(body);
    const roof = rbox(8, 1.2, 7, '#7A3B3B'); roof.position.y = 7.4; g.add(roof);
    for (const dz of [-1.6, 1.6]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.8), winOn); w.position.set(-side * 3.52, 4.2, dz); w.rotation.y = -side * Math.PI / 2; g.add(w); windows.push({ m: w, z }); }
    const door = rbox(0.2, 3.2, 1.6, '#4A3426'); door.position.set(-side * 3.5, 1.6, 0); g.add(door);
  };
  const cols = ['#E8A4A4', '#A4C8E8', '#E8D9A4', '#B8E0B0', '#D4B8E8', '#F2C29B'];
  let k = 0; for (let z = -46; z <= -4; z += 7.5) { house(13, z, cols[k % 6], 1); house(-13, z + 3, cols[(k + 3) % 6], -1); k++; }
  house(13, 3.5, cols[2], 1);
  // hero's house: a facade with a window hole, the hero stands in the gap behind it
  const hcol = '#9DC3D9';
  const hb = rbox(7, 7, 7, hcol, { knit: true }); hb.position.set(-13, 3.5, 8); s.add(hb);
  const hr = rbox(8, 1.2, 8.4, '#7A3B3B'); hr.position.set(-12.4, 7.4, 8); s.add(hr);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), mat('#1d2433')); inside.position.set(-9.47, 3.5, 8); inside.rotation.y = Math.PI / 2; s.add(inside);
  for (const [zc, zw, yc, yh] of [[5.5, 2.4, 3.5, 7], [10.5, 2.4, 3.5, 7], [8, 2.8, 1.45, 2.9], [8, 2.8, 6.3, 1.4]]) { const p = rbox(0.3, yh, zw, hcol, { knit: true }); p.position.set(-8.2, yc, zc); s.add(p); }
  for (const [h, w, y, z] of [[2.9, 0.3, 4.3, 6.5], [2.9, 0.3, 4.3, 9.5], [0.3, 3.3, 5.75, 8], [0.3, 3.3, 2.85, 8]]) { const f = rbox(0.45, h, w, '#F2EFE8'); f.position.set(-8.0, y, z); s.add(f); }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.6), new THREE.MeshBasicMaterial({ color: '#8FA8E0', transparent: true, opacity: 0.12, depthWrite: false })); glass.position.set(-8.0, 4.3, 8); glass.rotation.y = Math.PI / 2; s.add(glass);
  // garage with the generator turntable
  const garage = new THREE.Group(); garage.position.set(-12, 0, 0.5); garage.scale.y = 1.3; s.add(garage); // tall enough for the cap
  for (const [w, h, d, x, y, z] of [[6, 6, 0.4, 0, 3, -3.6], [6, 6, 0.4, 0, 3, 3.6], [0.4, 6, 7.6, -3, 3, 0], [6.6, 0.6, 8, 0, 6.1, 0]]) { const p = rbox(w, h, d, '#C9B79C'); p.position.set(x, y, z); garage.add(p); }
  const gfloor = rbox(6, 0.1, 7, '#55565c'); gfloor.position.set(0, 0.05, 0); garage.add(gfloor);
  const door = rbox(0.25, 5.4, 6.8, '#E9E3D6'); door.position.set(3.1, 2.75, 0); garage.add(door);
  for (let i = 0; i < 5; i++) { const ln = rbox(0.28, 0.08, 6.8, '#BDB6A8'); ln.position.set(0, -2 + i, 0); door.add(ln); }
  const gapLight = new THREE.PointLight('#FFD27A', 0, 7, 1.5); gapLight.position.set(-8.3, 0.4, 0.5); s.add(gapLight);
  const gap = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 0.3), emis('#FFE08A')); gap.position.set(3.25, 0.11, 0); gap.rotation.y = Math.PI / 2; garage.add(gap);
  const glight = new THREE.PointLight('#FFD27A', 0, 16, 1.3); glight.position.set(1.2, 4.8, 0); garage.add(glight);
  const table = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 0.5, 40), mat('#2B2D30', { r: 0.5 })); table.position.set(0, 0.3, 0); table.castShadow = true; garage.add(table);
  const tstripe = rbox(3.4, 0.54, 0.3, '#F8C34A'); tstripe.position.set(0, 0, 0); table.add(tstripe);
  const gen = new THREE.Group(); gen.position.set(-1.4, 0, -2.3); garage.add(gen);
  const gb = rbox(2.4, 3.6, 1.6, '#F8C34A'); gb.position.y = 1.8; gen.add(gb);
  const gsign = sign([['GENERATOR', 78, '#141619', 128]], 2.3, 0.62, { w: 512, h: 160, bg: '#F8C34A' }); gsign.material.map = textTex([['GENERATOR', 78, '#141619', 80]], { w: 512, h: 160, bg: '#F8C34A' }); gsign.position.set(0, 2.9, 0.82); gen.add(gsign);
  const meter = sign([['POWER', 40, '#ffffff', 40], ['MAX', 70, '#3FB06B', 110]], 1.2, 0.8, { w: 256, h: 160, bg: '#141619' }); meter.position.set(0, 1.6, 0.82); gen.add(meter);
  const strap = rbox(2.15, 0.35, 1.15, '#3A3F4B');
  const cables = [];
  for (const [x, z] of [[13, 3.5], [13, -8.5], [-13, -16], [13, -23.5], [-13, -31], [13, -38.5]]) {
    const a = new THREE.Vector3(-12, 5.9, -1.2), b = new THREE.Vector3(x - Math.sign(x) * 3.5, 6.6, z);
    const len = a.distanceTo(b); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, len, 8), emis('#2a2a30'));
    c.position.copy(a).lerp(b, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); s.add(c); cables.push(c);
  }
  // bunting + string lights across the street
  for (let z = -34; z <= 2; z += 6) {
    const y0 = 7.6; for (let i = 0; i <= 12; i++) { const x = -9 + i * 1.5; const y = y0 - Math.sin((i / 12) * Math.PI) * 1.2;
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 3), mat(SHIRTS[(i + 8 + z) & 7], { r: 0.8 })); fl.rotation.x = Math.PI; fl.position.set(x, y - 0.4, z); s.add(fl);
      if (i < 12) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), winOn); b.position.set(x + 0.75, y - 0.1, z); s.add(b); bulbs.push(b); } }
    const pl = new THREE.PointLight('#FFC36B', 30, 16, 1.5); pl.position.set(0, 6, z); s.add(pl); warm.push(pl);
  }
  const crowd = []; for (let i = 0; i < 22; i++) {
    const c = avatar({ shirt: SHIRTS[i % 8], short: i % 3 > 0, pants: ['#2A3446', '#4A3426', '#22262E'][i % 3], shoe: '#222', cap: i % 4 === 0 ? SHIRTS[(i + 3) % 8] : null });
    const x = ((i * 37) % 11) - 5.5 + ((i % 2) ? 0.4 : -0.4), z = -3 - ((i * 53) % 22) - (i % 3) * 0.7;
    c.home = [x, z]; c.seed = i * 0.7; s.add(c.root); crowd.push(c);
  }
  const hero = avatar({ shirt: COL.white, short: true, pants: COL.pants, shoe: COL.shoe, cap: COL.red }); s.add(hero.root); hero.torso.add(strap); strap.position.y = 1.0;
  const judge = avatar({ shirt: '#5B6470', pants: '#3B414A', shoe: '#222', extra: 'glasses' }); s.add(judge.root);
  return { scene: s, hemi, key, windows, bulbs, warm, winOn, winOff, bulbOff, crowd, hero, strap, judge, door, gap, gapLight, glight, table, cables, garage };
}
// on: 0 = blackout, 1 = full; between 0 and 1 the street comes back house by house (near first)
function townPower(T, on, hot) {
  T.windows.forEach((w) => { w.m.material = on >= 1 || (on > 0 && (4 - w.z) / 52 < on) ? T.winOn : T.winOff; });
  T.bulbs.forEach((b) => (b.material = on >= 0.6 ? T.winOn : T.bulbOff));
  T.warm.forEach((p) => (p.intensity = on >= 0.6 ? 30 : 0));
  T.hemi.intensity = 0.8 + 0.3 * on; T.key.intensity = 0.8 + 0.5 * on;
  T.cables.forEach((c) => c.material.color.set(hot ? '#FFD27A' : '#2a2a30'));
}
function smallSet(bg, floorCol, o = {}) {
  const s = new THREE.Scene(); s.background = bg;
  lights(s, { sky: o.sky || '#d9e6f5', ground: o.ground || '#7a6048', hemi: o.hemi ?? 1.0, key: '#FFF1DE', keyI: o.keyI ?? 2.3, keyPos: [-9, 16, 12] });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat(floorCol, { r: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  return s;
}
function buildWedding() {
  const s = smallSet(gradientBg('#6FB6E8', '#CFE8F5'), '#58C25E');
  for (const sx of [1, -1]) { const p = rbox(0.6, 7, 0.6, '#ffffff'); p.position.set(sx * 3.4, 3.5, -2); s.add(p); }
  const top = rbox(7.6, 0.6, 0.8, '#ffffff'); top.position.set(0, 7.2, -2); s.add(top);
  for (let i = 0; i < 26; i++) { const a = (i / 25) * Math.PI; const f = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), mat(['#F7A8C4', '#ffffff', '#F25C8A'][i % 3])); f.position.set(-Math.cos(a) * 3.4, 3 + Math.sin(a) * 4.4, -1.9); f.castShadow = true; s.add(f); }
  for (let r = 0; r < 3; r++) for (const sx of [1, -1]) { const ch = rbox(1.6, 1.4, 1.2, '#F2EFE8'); ch.position.set(sx * (4.5 + r * 0.2), 0.7, 4 + r * 2.4); s.add(ch); }
  const bride = avatar({ shirt: '#ffffff', short: true, pants: '#ffffff', shoe: '#ffffff' }); veil(bride); s.add(bride.root);
  const groom = avatar({ shirt: '#22262E', pants: '#22262E', shoe: '#111', stripe: '#ffffff' }); tophat(groom, '#111'); s.add(groom.root);
  return { scene: s, bride, groom, confetti: confettiSet(s, 70) };
}
function buildFuneral() {
  const s = smallSet(gradientBg('#7C8794', '#B9C1C9'), '#4E8A55', { hemi: 0.9, keyI: 1.8 });
  const stand = rbox(0.4, 4, 0.4, '#6B4A2E'); stand.position.set(0, 2, -1); s.add(stand);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.35, 12, 32), mat('#2F6B3A')); wreath.position.set(0, 4.6, -1); wreath.castShadow = true; s.add(wreath);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const f = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), mat(i % 2 ? '#ffffff' : '#F2D45C')); f.position.set(Math.cos(a) * 1.4, 4.6 + Math.sin(a) * 1.4, -0.7); s.add(f); }
  const banner = sign([['IN LOVING MEMORY', 46, '#ffffff', 64]], 2.8, 0.7, { w: 512, h: 128, bg: '#2B2D30' }); banner.position.set(0, 2.6, -0.75); s.add(banner);
  const mourners = Array.from({ length: 4 }, (_, i) => { const c = avatar({ shirt: '#1B1D22', pants: '#1B1D22', shoe: '#111', stripe: i % 2 ? '#ffffff' : null }); if (i === 1) tophat(c, '#111'); s.add(c.root); return c; });
  return { scene: s, mourners };
}
function buildDentist() {
  const s = smallSet(new THREE.Color('#CDEBE4'), '#E9EEF1', { hemi: 1.05 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), mat('#A8DDD0', { r: 0.9 })); back.position.set(0, 8, -5); back.receiveShadow = true; s.add(back);
  const smile = sign([['SMILE!', 96, '#1D79D9', 128]], 3.4, 1.7, { w: 512, h: 256, bg: '#ffffff', border: '#1D79D9' }); smile.position.set(4, 7.5, -4.95); s.add(smile);
  const seat = rbox(2.6, 0.8, 5, '#2EC4B6', { knit: true }); seat.position.set(-3.5, 2.2, -0.5); seat.rotation.x = -0.2; s.add(seat);
  const base = rbox(1, 2, 1, '#C9D2D6'); base.position.set(-3.5, 1, -0.5); s.add(base);
  const lampArm = rbox(0.25, 4, 0.25, '#C9D2D6'); lampArm.position.set(-3.5, 6, -3); s.add(lampArm);
  const lamp = rbox(1.6, 0.5, 1, '#F8F30C'); lamp.position.set(-3.5, 8, -2.2); s.add(lamp);
  const dentist = avatar({ shirt: '#ffffff', pants: '#5FA8D3', shoe: '#ffffff', stripe: '#5FA8D3' }); s.add(dentist.root);
  const patient = avatar({ shirt: '#F15BB5', short: true, pants: '#2A3446', shoe: '#222' }); s.add(patient.root);
  const bib = rbox(1.4, 0.8, 0.1, '#7FD0F5'); bib.position.set(0, 1.4, 0.55); patient.torso.add(bib);
  const drill = new THREE.Group(); const dh = rbox(0.4, 1.4, 0.4, '#C9CED6', { r: 0.3 }); drill.add(dh); const tip = rbox(0.12, 0.7, 0.12, '#777'); tip.position.y = 1.0; drill.add(tip);
  dentist.armR.add(drill); drill.position.set(0, -2.2, 0.2); drill.rotation.x = Math.PI;
  return { scene: s, dentist, patient };
}
function buildTheatre() {
  const s = new THREE.Scene(); s.background = new THREE.Color('#0E0B12');
  s.add(new THREE.HemisphereLight('#8a7aa0', '#2a1818', 0.9));
  const stage = rbox(26, 1.6, 12, '#7B5A3E'); stage.position.set(0, 0.8, -6); stage.receiveShadow = true; s.add(stage);
  for (let i = 0; i < 14; i++) { const c = rbox(1.9, 14, 0.6, i % 2 ? '#8E1B24' : '#A52630', { knit: true }); c.position.set(-13 + i * 2, 7, -12 + (i % 2) * 0.3); s.add(c); }
  const valance = rbox(28, 2, 0.8, '#8E1B24', { knit: true }); valance.position.set(0, 13, -11); s.add(valance);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), mat('#2A1E24')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  for (let r = 0; r < 5; r++) for (let i = -6; i <= 6; i++) { const seat = rbox(1.3, 1.4, 1.1, '#6E1A22'); seat.position.set(i * 1.6, 0.7, 12 + r * 2.2); s.add(seat); }
  const spot = new THREE.SpotLight('#FFF1D0', 900, 45, 0.26, 0.4, 1.2); spot.position.set(0, 22, 0); spot.target.position.set(0, 1.6, -4); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); s.add(spot, spot.target);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(4.0, 20, 40, 1, true), new THREE.MeshBasicMaterial({ color: '#FFF1D0', transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide })); cone.position.set(0, 11.6, -2); cone.rotation.x = 0.1; s.add(cone);
  const fill = new THREE.DirectionalLight('#B0B8FF', 1.0); fill.position.set(6, 10, 20); s.add(fill);
  const table = rbox(6, 0.3, 2.4, '#3B2A20'); table.position.set(0, 2.6, 7); s.add(table);
  for (const [x, z] of [[-2.7, 6.1], [2.7, 6.1], [-2.7, 7.9], [2.7, 7.9]]) { const l = rbox(0.3, 2.5, 0.3, '#2A1E16'); l.position.set(x, 1.25, z); s.add(l); }
  const lampT = new THREE.PointLight('#FFD9A0', 14, 8, 1.5); lampT.position.set(1.5, 5, 5.5); s.add(lampT);
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.3, 32), mat('#E1335D', { r: 0.3 })); button.position.set(-1.4, 2.9, 6.6); s.add(button);
  const chairJ = rbox(1.8, 3.4, 0.4, '#1B1D22'); chairJ.position.set(0, 1.7, 9.4); s.add(chairJ);
  const judge = avatar({ shirt: '#5B6470', pants: '#3B414A', shoe: '#222', extra: 'glasses' }); s.add(judge.root);
  const pen = rbox(0.12, 0.9, 0.12, '#1D79D9'); judge.armR.add(pen); pen.position.set(0, -2.3, 0.25);
  const hero = avatar({ shirt: COL.white, short: true, pants: COL.pants, shoe: COL.shoe, cap: COL.red }); s.add(hero.root);
  return { scene: s, judge, hero, button };
}

// ---------- shots (times land on word starts from cues.json) ----------
// cam: [from, to, lookFrom, lookTo, fov]
const DEMO_FIVE = -0.003; // where "Five" started in the demo mix
const DEMO_SHOTS = [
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

// ---------- v2 shot list: demo shots 8-16 reused, shifted to where "Five" lands in the full mix ----------
let W, Wb;
function cueHelpers() {
  const norm = CUES.words.map((w) => w.w.replace(/[.,?!]/g, '').toLowerCase());
  const idx = (word, n) => { let c = -1; for (let i = 0; i < norm.length; i++) if (norm[i] === word && ++c === n) return i; throw new Error('no cue ' + word + ' ' + n); };
  W = (word, n = 0) => CUES.words[idx(word, n)].s;
  Wb = (word, n = 0) => CUES.words[idx(word, n) - 1].s; // start of the word before: cut on the phrase
}
const hide = (c) => c.root.position.set(0, -50, 0);
const T = () => S.town;
function crowdDance(t, freezeAt) { T().crowd.forEach((c) => { c.root.position.set(c.home[0], 0, c.home[1]); c.root.rotation.y = Math.sin(c.seed * 3) * 0.5; dance(c, freezeAt ?? t, c.seed); c.setFace(freezeAt != null ? 'shock' : ((t + c.seed) % 3 < 0.1 ? 'blink' : 'grin')); }); }
function heroInWindow(t) { const h = T().hero; h.root.position.set(-8.95, 0, 8); h.root.rotation.y = Math.PI / 2; T().strap.visible = false; idle(h, t); h.setFace(blinkAt(t, 1.2) ? 'blinkDet' : 'flat'); }
function heroOnTable(t, rate) { const h = T().hero; h.root.position.set(-12, 0.72, 0.5); tpose(h); h.root.rotation.y = t * Math.PI * 2 * rate; T().strap.visible = true; h.armL.rotation.z = 70 * D2R; h.armR.rotation.z = -70 * D2R; }
function garageOpen(k, glow) { const d = T().door; d.scale.y = Math.max(0.02, 1 - k); d.position.y = 5.45 - (5.4 * d.scale.y) / 2; T().glight.intensity = glow; }
function spinRings(on, t) { S.room.rings.forEach((r, i) => { r.visible = on; r.rotation.set(Math.PI / 2 + Math.sin(t * 5 + i) * 0.15, 0, t * (12 + i * 3)); r.scale.setScalar(1 + i * 0.25); r.position.y = 1.2 + i * 1.6; }); }
const CAM1 = [[0, 6.2, 15], [0, 5.4, 10.5], [0, 3.8, -12], [0, 3.6, -12], 44];
function buildShots() {
  const OFF = W('five') - DEMO_FIVE;
  const demo = DEMO_SHOTS.map((s, i) => ({ ...s, t: [s.t[0] + OFF, i === DEMO_SHOTS.length - 1 ? W('spin', 3) : s.t[1] + OFF],
    act: s.act === chantAct ? chantAct : (S2, lt, t) => s.act(S2, lt, t - OFF) }));
  const out = W('out'), lights = Wb('lights');
  return [
    { t: [0, W('except')], set: 'town', cam: CAM1, act(S, lt, t) { crowdDance(t); townPower(T(), 1); } },
    { t: [W('except'), W('they')], set: 'town', cam: [[-2.6, 4.7, 8.3], [-3.4, 4.6, 8.1], [-8.9, 4.5, 8], [-8.9, 4.5, 8], 40], dof: true, focusOn: () => T().hero.head,
      act(S, lt, t) { crowdDance(t); townPower(T(), 1); heroInWindow(t); } },
    { t: [W('they'), W('at', 1)], set: 'wedding', cam: [[0, 5.2, 20], [0, 5.0, 17.5], [0, 3.8, -1], [0, 3.6, -1], 44],
      act(S, lt, t) { const { bride, groom, confetti } = S.wedding; const a = lt * Math.PI * 2 * 0.8;
        [[bride, 0], [groom, Math.PI]].forEach(([c, ph]) => { c.root.position.set(Math.cos(a + ph) * 1.5, 0, 0.5 + Math.sin(a + ph) * 1.5); c.root.rotation.y = -(a + ph) - Math.PI / 2; dance(c, t, ph, 0.5); c.armL.rotation.z = 1.2; c.armR.rotation.z = -1.2; c.setFace('grin'); });
        confettiFall(confetti, t, 0, 9, 0.5, 6); } },
    { t: [W('at', 1), W('at', 2)], set: 'funeral', cam: [[0, 6, 19], [0.6, 5.8, 17], [0, 3.4, -1], [0, 3.4, -1], 44],
      act(S, lt, t) { S.funeral.mourners.forEach((c, i) => { const a = i * Math.PI / 2 + lt * 0.9 + 0.5; c.root.position.set(Math.cos(a) * 3.4, 0, -1 + Math.sin(a) * 2.6 + 1.2); c.root.rotation.y = 0.2 * Math.sin(i); dance(c, t, i * 0.8, 0.9); c.setFace('determined'); }); } },
    { t: [W('at', 2), W('me', 1)], set: 'dentist', cam: [[1, 4.8, 13.5], [0.6, 4.6, 11.5], [0, 3.8, 0], [0, 3.8, 0], 44],
      act(S, lt, t) { const { dentist: d, patient: p } = S.dentist; d.root.position.set(1.6, 0, 0.5); p.root.position.set(-1.6, 0, 1); p.root.rotation.y = 0.3; d.root.rotation.y = -0.3;
        dance(d, t, 0, 0.8); dance(p, t, 1, 0.9); d.armR.rotation.set(-2.5, 0, 0.35); d.head.rotation.x = -0.15; d.setFace('shout'); p.setFace('grin'); } },
    { t: [W('me', 1), W('and')], set: 'room', cam: [[1.4, 4.6, 14.5], [1.2, 4.5, 12.8], [1.2, 4.6, -3], [1.2, 4.6, -3], 44],
      act(S, lt, t) { const h = S.room.hero; tpose(h); h.root.rotation.y = lt * lt * Math.PI * 1.6; h.setFace(lt < 0.6 ? 'flat' : 'determined'); } },
    { t: [W('and'), W('five')], set: 'town', cam: [[0, 7, 18], [0, 6.2, 13], [0, 3.6, -12], [0, 3.6, -12], 44],
      act(S, lt, t) { const on = clamp01((t - W('saves')) / 0.5); townPower(T(), on, on > 0); crowdDance(t, on < 0.6 ? W('and') : null); garageOpen(0, 25); T().gap.visible = true; hide(T().hero); } },
    ...demo,
    { t: [W('spin', 3), Wb("can't")], set: 'room', blur: 6, cam: [[0, 4.2, 12.5], [0, 4.0, 10.8], [0, 3.3, 0], [0, 3.3, 0], 44],
      act(S, lt, t) { const h = S.room.hero; tpose(h); h.root.rotation.y = t * Math.PI * 2 * 4.5; h.setFace('determined'); spinRings(true, t); S.room.sw1.visible = true; } },
    { t: [Wb("can't"), W('then')], set: 'room', blur: 6, cam: [[0.4, 0.9, 6.2], [0.2, 0.8, 5.2], [0, 1.0, 0], [0, 1.0, 0], 46],
      act(S, lt, t) { const h = S.room.hero; tpose(h); h.root.rotation.y = t * Math.PI * 2 * 5; h.legL.rotation.x = Math.sin(t * 40) * 0.5; h.legR.rotation.x = -Math.sin(t * 40) * 0.5;
        const d = S.room.dust; d.visible = true; d.scale.setScalar(1 + (lt % 0.6) * 2.5); d.material.opacity = 0.5 * (1 - (lt % 0.6) / 0.6); } },
    { t: [W('then'), Wb('judge')], set: 'theatre', cam: [[9, 8.5, 25], [7.5, 7.8, 21.5], [0, 3.2, -1], [0, 3.2, -1], 44],
      act(S, lt, t) { const { hero: h, judge: j } = S.theatre; h.root.position.set(0, 1.6, -4); idle(h, t); h.setFace('determined'); j.root.position.set(0, 0, 8.2); j.root.rotation.y = Math.PI; idle(j, t, 2); j.setFace('flat'); } },
    { t: [Wb('judge'), Wb('judge', 1)], set: 'theatre', cam: [[3.2, 6.6, 13.5], [2.6, 6.3, 12.2], [0, 3.6, -3], [0, 3.6, -3], 44],
      act(S, lt, t) { const { hero: h, judge: j, button } = S.theatre; h.root.position.set(0, 1.6, -4); const sp = Math.max(0, t - W('play')); tpose(h); h.root.rotation.y = sp * sp * 4 + sp * 6; h.setFace('grin');
        j.root.position.set(0, 0, 8.2); j.root.rotation.y = Math.PI; idle(j, t, 2); j.setFace('flat');
        const press = t < W('play') + 0.25; j.armL.rotation.x = press ? -0.9 : 0; button.position.y = press && t > W('play') - 0.05 ? 2.82 : 2.9;
        if (t > W('ended')) { j.armR.rotation.x = -1.6; j.armR.rotation.z = 0.6; j.head.rotation.x = 0.35; j.head.rotation.y = -0.3; } } },
    { t: [Wb('judge', 1), W('next')], set: 'theatre', cam: [[0, 9, 27], [0, 8.5, 24.5], [0, 3, -2], [0, 3, -2], 44],
      act(S, lt, t) { const { hero: h, judge: j } = S.theatre; h.root.position.set(0, 1.6, -4); tpose(h); h.root.rotation.y = t * Math.PI * 2 * 1.6; h.setFace('grin');
        if (t < W('home')) { j.root.position.set(lt * 5, 0, 8.2 + lt * 2); j.root.rotation.y = Math.PI / 2; const w = Math.sin(t * 14); j.legL.rotation.x = w * 0.5; j.legR.rotation.x = -w * 0.5; } else hide(j); } },
    { t: [W('next'), Wb('have')], set: 'theatre', cam: [[0.4, 4.95, 4.4], [0.3, 4.9, 4.9], [0, 4.75, 8.2], [0, 4.75, 8.2], 40], dof: true, focusOn: () => S.theatre.judge.head,
      act(S, lt, t) { const j = S.theatre.judge; j.root.position.set(0, 0, 8.2); j.root.rotation.y = Math.PI; idle(j, t, 2); j.setFace(t > W('can') ? 'determined' : 'flat'); if (t > W('can') - 0.2) { j.armR.rotation.x = -1.45; j.armR.rotation.z = 0.15; } hide(S.theatre.hero); } },
    { t: [Wb('have'), W('but')], set: 'theatre', cam: [[0.2, 5.5, 3.6], [0.1, 5.5, 3.0], [0, 5.3, -4], [0, 5.3, -4], 40], dof: true, focusOn: () => S.theatre.hero.head, stamp: W('rejected'),
      act(S, lt, t) { const h = S.theatre.hero; h.root.position.set(0, 1.6, -4); h.root.rotation.y = Math.sin(lt * 4) * 0.55; idle(h, t); h.armL.rotation.z = 1.2; h.armR.rotation.z = -1.2; h.setFace('shock'); hide(S.theatre.judge); } },
    { t: [W('but'), W('four', 1)], set: 'town', cam: [[0, 7.2, 19], [0, 6.6, 15.5], [0, 3.2, -12], [0, 3.2, -12], 44],
      act(S, lt, t) { const off = t >= out; townPower(T(), off ? 0 : 1); crowdDance(t, off ? out : null); hide(T().hero); T().gap.visible = false; } },
    { t: [W('four', 1), CUES.mute[0]], set: 'town', cam: [[3.2, 5.2, 3], [2.4, 5.0, 0.8], [0, 3.6, -11], [0, 3.6, -11], 44],
      act(S, lt, t) { townPower(T(), 0); crowdDance(t, out); hide(T().hero); T().gap.visible = false; } },
    { t: [CUES.mute[0], CUES.chants[2]], set: 'town', cam: [[7, 4.6, 9], [0.5, 3.4, 3.2], [-9, 2.2, 0.5], [-9, 1.6, 0.5], 44],
      act(S, lt, t) { townPower(T(), 0); crowdDance(t, out); hide(T().hero); T().gap.visible = t > W('sound') ? Math.sin(t * 37) + Math.sin(t * 23) > -0.3 : false; T().gapLight.intensity = T().gap.visible ? 8 : 0; garageOpen(0, 0); } },
    { t: [CUES.chants[2], W("i'm")], set: 'town', shake: true, cam: [[3.2, 4.8, 6.2], [1.8, 4.9, 5.2], [-12, 3.6, 0.5], [-12, 3.8, 0.5], 44],
      act(S, lt, t) { townPower(T(), 0, true); crowdDance(t, out); garageOpen(smooth(clamp01(lt / 0.45)), 40); T().gap.visible = false; heroOnTable(t, 1.8); T().hero.setFace('shout'); } },
    { t: [W("i'm"), lights], set: 'town', cam: [[6, 6, 9], [4.8, 5.8, 8], [-12, 4.2, 0.3], [-12, 4.2, 0.3], 44],
      act(S, lt, t) { townPower(T(), 0, true); crowdDance(t, out); garageOpen(1, 40); heroOnTable(t, 1.8); T().hero.setFace('determined'); } },
    { t: [lights, Wb('judge', 2)], set: 'town', cam: [[0, 9.5, 21], [0, 8.5, 17.5], [0, 3.4, -12], [0, 3.6, -12], 44],
      act(S, lt, t) { const on = clamp01((t - lights) / 1.3); townPower(T(), on, true); crowdDance(t, on < 0.6 ? out : null); garageOpen(1, 40); heroOnTable(t, 1.8); T().hero.setFace('grin'); } },
    { t: [Wb('judge', 2), W('never', 1)], set: 'town', cam: [[4, 7, 12], [3, 6.6, 11], [-10, 3.6, 0.8], [-10, 3.6, 0.6], 40],
      act(S, lt, t) { townPower(T(), 1, true); crowdDance(t); garageOpen(1, 40); heroOnTable(t, 1.8); T().hero.setFace('grin');
        const j = T().judge; const walk = clamp01(lt / 0.8); j.root.position.set(-3.5 - walk * 4, 0, 6.4 - walk * 0.8); j.root.rotation.y = -Math.PI / 2 - 0.45; const w = walk < 1 ? Math.sin(t * 14) : 0;
        j.legL.rotation.x = w * 0.5; j.legR.rotation.x = -w * 0.5; idle(j, t, 2); j.setFace('shock'); if (t > W('can', 1) - 0.2) { j.armR.rotation.x = -1.45; } } },
    { t: [W('never', 1), W('which')], set: 'town', cam: [[-7.6, 5.0, 0.7], [-8.1, 5.0, 0.6], [-12, 4.9, 0.5], [-12, 4.9, 0.5], 38], dof: true, focusOn: () => T().hero.head,
      act(S, lt, t) { townPower(T(), 1, true); crowdDance(t); garageOpen(1, 40); const h = T().hero; heroOnTable(t, 0); h.root.rotation.y = Math.PI / 2 + Math.sin(lt * 5) * 0.4; h.armL.rotation.z = 1.2; h.armR.rotation.z = -1.2; h.setFace('grin'); hide(T().judge); } },
    { t: [W('which'), 999], set: 'town', cam: [CAM1[1], CAM1[0], CAM1[3], CAM1[2], 44], // ends on frame 0's camera: the loop
      act(S, lt, t) { crowdDance(t); townPower(T(), 1, true); garageOpen(1, 40); heroOnTable(t, 1.8); } },
  ];
}

// ---------- render ----------
let CUES, glr, ctx, composer, renderPass, bokeh, S, camera, SHOTS, CHARS;
function shotAt(t) { return SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) || SHOTS[SHOTS.length - 1]; }
function noise(t, s) { return Math.sin(t * 6.1 * 2 * Math.PI + s) * 0.6 + Math.sin(t * 9.7 * 2 * Math.PI + s * 2) * 0.4; }
function setState(t, sh) { // every piece of state from t, so any frame renders alone
  const lt = t - sh.t[0]; const dur = Math.min(sh.t[1], CUES.duration) - sh.t[0]; const k = smooth(clamp01(lt / dur));
  for (const c of CHARS) { resetPose(c); c.root.position.set(0, 0, 0); c.setFace('smile'); }
  S.room.sw.visible = false; S.room.sw1.visible = false; S.room.dust.visible = false; spinRings(false, t); S.room.pup.root.position.set(-50, 0, 0); S.room.pup.root.rotation.set(0, 0, 0);
  S.room.chair.spin.rotation.y = 0.4; S.room.clockSet.visible = sh === SHOTS.find((x) => x.focusOn === 'clock'); S.room.clock.rotation.z = 0; S.room.bells.forEach((b) => (b.rotation.z = 0));
  S.room.counter.material.map = S.room.counterTex[sh.t[0] < W('two') ? 198 : 200];
  hide(T().hero); hide(T().judge); T().strap.visible = false; T().gap.visible = false; T().gapLight.intensity = 0; garageOpen(0, 0); townPower(T(), 1, false);
  sh.act(S, lt, t);
  const [from, to, lf, lt2, fov] = sh.cam; const p = lerp3(from, to, k); const look = lerp3(lf, lt2, k);
  if (sh.shake) { p[0] += noise(t, 1) * 0.05; p[1] += noise(t, 2) * 0.05; look[0] += noise(t, 3) * 0.04; }
  camera.fov = fov; camera.up.set(0, sh.top ? 0 : 1, sh.top ? -1 : 0); camera.position.set(...p); camera.lookAt(...look); camera.updateProjectionMatrix();
  const scene = S[sh.set].scene; renderPass.scene = scene; renderPass.camera = camera;
  bokeh.enabled = !!sh.dof;
  if (sh.dof) {
    const target = new THREE.Vector3();
    if (sh.focusOn === 'clock') S.room.clock.getWorldPosition(target);
    else if (typeof sh.focusOn === 'function') sh.focusOn().getWorldPosition(target), target.y += 0.6;
    else (sh.focusOn === 'mailHead' ? S.porch.mail.head : S.room.hero.head).getWorldPosition(target), target.y += 0.6;
    bokeh.uniforms.focus.value = camera.position.distanceTo(target); bokeh.uniforms.aperture.value = 0.0025; bokeh.uniforms.maxblur.value = 0.008;
    bokeh.scene = scene; bokeh.camera = camera;
  }
}
function renderFrame(i) {
  const t = i / FPS; const sh = shotAt(t); const n = sh.blur || 1;
  for (let j = 0; j < n; j++) { // shutter: average n sub-frames across one frame for real motion blur
    setState(t + (j / n) / FPS, sh); composer.render();
    ctx.globalAlpha = 1 / (j + 1); ctx.drawImage(glr.domElement, 0, 0);
  }
  ctx.globalAlpha = 1;
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(228,228,228)'; ctx.fillRect(0, 0, W_, H); ctx.restore(); // grade the 3D only
  if (sh.stamp && t >= sh.stamp) drawStamp(t - sh.stamp);
  drawCaption(t);
}
function drawStamp(k) {
  const sc = 1 + 1.2 * Math.exp(-k * 14); ctx.save(); ctx.translate(540, 760); ctx.rotate(-0.18); ctx.scale(sc, sc);
  ctx.font = '900 150px "Segoe UI Black", "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText('REJECTED').width + 60; ctx.lineWidth = 16; ctx.strokeStyle = '#E1335D'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.roundRect(-w / 2, -105, w, 210, 18); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#E1335D'; ctx.fillText('REJECTED', 0, 8); ctx.restore();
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
  const glc = document.createElement('canvas'); glc.width = W_; glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false); glr.toneMapping = THREE.ACESFilmicToneMapping; glr.toneMappingExposure = 1.2; glr.outputColorSpace = THREE.SRGBColorSpace;
  glr.shadowMap.enabled = true; glr.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(42, W_ / H, 0.1, 300);
  S = { room: buildBedroom(), porch: buildPorch(), town: buildTown(), wedding: buildWedding(), funeral: buildFuneral(), dentist: buildDentist(), theatre: buildTheatre() };
  CHARS = [S.room.hero, S.porch.mail, S.town.hero, S.town.judge, ...S.town.crowd, S.wedding.bride, S.wedding.groom, ...S.funeral.mourners, S.dentist.dentist, S.dentist.patient, S.theatre.judge, S.theatre.hero];
  cueHelpers(); SHOTS = buildShots();
  composer = new EffectComposer(glr); composer.setSize(W_, H);
  renderPass = new RenderPass(S.room.scene, camera); composer.addPass(renderPass);
  bokeh = new BokehPass(S.room.scene, camera, { focus: 6, aperture: 0.0025, maxblur: 0.008 }); composer.addPass(bokeh);
  composer.addPass(new OutputPass());
  window.__film.frameCount = Math.round(CUES.duration * FPS);
  window.__film.renderFrame = renderFrame;
}
window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
