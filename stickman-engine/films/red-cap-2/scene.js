// The Red Cap, Part 2/3: "The Hat Thief". Same blocky look and render as Part 1.
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import { THREE, W_, H, FPS, COL, SHIRTS, clamp01, smooth, lerp, lerp3, idle, rbox, emis, mat, sign, avatar, canvasTex, smallSet, gradientBg } from '../party-town/lib.js';
import { makeHero } from '../party-town/sets/club.js';
import * as T from '../push-town/street.js';
import * as TW from '../stair-town/tower.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = './films/red-cap-2/';
const GOLD = '#E8B530', OFF = (c) => c.root.position.set(0, -200, 0);

// ---------- cues: F('phrase') is the start time of the first place the phrase is spoken ----------
let CUES, F;
function cueHelpers() {
  const norm = CUES.words.map((w) => w.w.replace(/[.,?!"]/g, '').toLowerCase());
  F = (phrase) => { const p = phrase.split(' ');
    for (let i = 0; i + p.length <= norm.length; i++) if (p.every((w, k) => norm[i + k] === w)) return CUES.words[i].s;
    throw new Error('no cue ' + phrase); };
}

// ---------- props (as Part 1) ----------
function glowable(meshes, col, light) {
  meshes.forEach((m) => { m.material = m.material.clone(); m.material.emissive = new THREE.Color(col); m.material.emissiveIntensity = 0; });
  return (k) => { meshes.forEach((m) => (m.material.emissiveIntensity = 0.9 * k)); if (light) light.intensity = light.userData.max * k; };
}
function capGlow(h) {
  const cap = h.head.children.filter((m) => m.isMesh && m.position.y > 1.0);
  const l = new THREE.PointLight('#FF2A20', 0, 12, 1.4); l.userData.max = 10; l.position.set(0, 1.5, 1.2); h.head.add(l);
  return glowable(cap, '#FF2A1A', l);
}
function captain() {
  const c = avatar({ shirt: '#1E2A6E', pants: '#1E2A6E', shoe: GOLD, stripe: GOLD });
  const gm = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.55, roughness: 0.3, emissive: '#E8A020', emissiveIntensity: 0.7 });
  for (const [w, h, d, x, y, z] of [[1.34, 0.5, 1.34, 0, 1.2, 0], [1.34, 1.1, 0.26, 0, 0.62, -0.56], [0.2, 1.0, 1.1, 0.62, 0.7, 0], [0.2, 1.0, 1.1, -0.62, 0.7, 0], [0.18, 0.55, 1.2, 0, 1.6, -0.05]]) {
    const p = rbox(w, h, d, GOLD, { material: gm }); p.position.set(x, y, z); c.head.add(p);
  }
  const cape = rbox(2.3, 3.6, 0.14, '#B3261E'); cape.position.set(0, 0.5, -0.62); c.torso.add(cape); c.cape = cape;
  c.root.scale.setScalar(1.1);
  c.dark = () => { gm.color.set('#6E5A2A'); gm.emissiveIntensity = 0; gm.metalness = 0.2; };
  return c;
}
function float(c, x, y, z, yaw, t) {
  c.root.position.set(x, y + 0.15 * Math.sin(t * 2.2), z); c.root.rotation.y = yaw;
  c.legL.rotation.x = 0.18; c.legR.rotation.x = -0.08; c.armL.rotation.z = 0.25; c.armR.rotation.z = -0.25; c.cape.rotation.x = -0.15 - 0.08 * Math.sin(t * 3.1);
}
function hat(c, kind) {
  const g = new THREE.Group(); g.position.y = 1.2; c.head.add(g);
  const col = { fire: '#C2410C', fly: '#7EC8F0', plain: SHIRTS[(c.seed || 0) % 8] }[kind];
  const crown = rbox(1.12, 0.42, 1.12, col, { r: 0.7, radius: 0.12 }); g.add(crown);
  const brim = rbox(1.02, 0.08, 0.55, col, { r: 0.7 }); brim.position.set(0, -0.14, 0.74); g.add(brim);
  if (kind === 'fly') for (const s of [1, -1]) { const w = rbox(0.9, 0.1, 0.45, '#ffffff'); w.position.set(s * 0.8, 0.1, -0.1); w.rotation.z = s * 0.4; g.add(w); }
  return g;
}
const hand = (c, side, obj, y = -2.05) => { obj.position.set(0, y, 0.25); (side > 0 ? c.armL : c.armR).add(obj); return obj; };

// ---------- paper: posters, clippings, the note ----------
function paperTex(w, h, draw, bg = '#EFE8D6') { return canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); draw(g, w, h); }); }
const BLACK = '"Segoe UI Black", "Arial Black", sans-serif', HAND = '"Segoe Print", "Comic Sans MS", cursive';
function wrap(g, txt, x, y, maxW, lh) { const ws = txt.split(' '); let line = '';
  for (const w of ws) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; }
  g.fillText(line, x, y); return y; }
function miloFace(g, cx, cy, s) { // blocky head with the red cap, drawn flat
  g.fillStyle = '#F5C542'; g.fillRect(cx - s / 2, cy - s / 2, s, s);
  g.fillStyle = '#D42A22'; g.fillRect(cx - s * 0.56, cy - s * 0.72, s * 1.12, s * 0.34); g.fillRect(cx - s * 0.1, cy - s * 0.44, s * 0.72, s * 0.1);
  g.fillStyle = '#141619'; for (const dx of [-0.2, 0.2]) { g.beginPath(); g.ellipse(cx + dx * s, cy - 0.02 * s, s * 0.06, s * 0.09, 0, 0, 7); g.fill(); }
  g.lineWidth = s * 0.04; g.strokeStyle = '#141619'; g.beginPath(); g.arc(cx, cy + s * 0.12, s * 0.16, 0.2, Math.PI - 0.2); g.stroke();
}
function helmetPic(g, cx, cy, s) {
  g.fillStyle = '#8A8378'; g.fillRect(cx - s * 0.75, cy - s * 0.75, s * 1.5, s * 1.5);
  g.fillStyle = '#C9A030'; g.fillRect(cx - s * 0.45, cy - s * 0.5, s * 0.9, s * 0.95); g.fillRect(cx - s * 0.08, cy - s * 0.75, s * 0.16, s * 0.3);
  g.fillStyle = '#E8C9A0'; g.fillRect(cx - s * 0.3, cy - s * 0.15, s * 0.6, s * 0.55);
}
const POSTER = paperTex(512, 700, (g) => {
  g.strokeStyle = '#141619'; g.lineWidth = 12; g.strokeRect(14, 14, 484, 672);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#141619'; g.font = `900 112px ${BLACK}`; g.fillText('WANTED', 256, 100);
  g.fillStyle = '#DDD3BA'; g.fillRect(96, 170, 320, 320); miloFace(g, 256, 350, 190);
  g.fillStyle = '#B3261E'; g.font = `900 40px ${BLACK}`; g.fillText('THE BOY IN', 256, 545); g.fillText('THE RED CAP', 256, 595);
  g.fillStyle = '#141619'; g.font = `900 30px ${BLACK}`; g.fillText('STOLE YOUR POWER', 256, 648);
}, '#F2E6C8');
function clipTex(head, pic) { return paperTex(512, 640, (g) => {
  g.fillStyle = '#141619'; g.font = `900 24px ${BLACK}`; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText('THE DAILY HAT', 256, 22); g.fillRect(30, 56, 452, 4);
  g.font = `900 52px ${BLACK}`; const y = wrap(g, head, 256, 76, 450, 56) + 70;
  if (pic === 'helmet') helmetPic(g, 256, y + 120, 130); else if (pic === 'kid') { g.fillStyle = '#8A8378'; g.fillRect(156, y + 10, 200, 200); miloFace(g, 256, y + 125, 110); }
  g.fillStyle = '#9C9586'; for (let k = 0; k < 6; k++) g.fillRect(40, 560 - k * 0 + k * 12 - 40, 432 - (k % 3) * 60, 6);
}); }
const STOLEN = canvasTex(512, 160, (g) => { g.clearRect(0, 0, 512, 160); g.fillStyle = '#D11F1F'; g.font = `700 104px ${HAND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOLEN', 256, 84);
  g.strokeStyle = '#D11F1F'; g.lineWidth = 7; g.beginPath(); g.moveTo(60, 140); g.lineTo(460, 128); g.stroke(); });
const NOTE = paperTex(768, 1024, (g) => {
  g.strokeStyle = '#B9CBE0'; g.lineWidth = 2; for (let y = 120; y < 1000; y += 78) { g.beginPath(); g.moveTo(30, y); g.lineTo(738, y); g.stroke(); }
  g.fillStyle = '#1E2A6E'; g.font = `700 50px ${HAND}`; g.textBaseline = 'alphabetic';
  ['Milo,', 'The red cap has no', 'power of its own.', 'It holds them. Every', 'power in town, safe,', 'until you take it off.', "He can't steal what", "you're holding.", "Don't give it to him."].forEach((l, i) => g.fillText(l, 52, 108 + i * 78));
  g.font = `700 58px ${HAND}`; g.fillText('Love, Dad', 380, 930);
}, '#F6F0DE');

// ---------- sets ----------
let S; const D = () => S.day, K = () => S.tower, Wk = () => S.work;
function buildDay() {
  const s = T.buildTown();
  s.kids = Array.from({ length: 7 }, (_, i) => { const c = avatar({ shirt: SHIRTS[(i * 3 + 1) % 8], short: i % 2 === 0, pants: ['#2A3446', '#4A3426', '#22262E'][i % 3], shoe: '#222' }); c.seed = i; s.scene.add(c.root); return c; });
  s.fire = hat(s.kids[0], 'fire'); hat(s.kids[1], 'fly'); s.kids.slice(2).forEach((c) => hat(c, 'plain'));
  s.adults = Array.from({ length: 13 }, (_, i) => { const c = avatar({ shirt: SHIRTS[(i * 5 + 2) % 8], short: i % 3 === 0, pants: ['#2A3446', '#4A3426', '#22262E', '#5B6470'][i % 4], shoe: '#222', extra: i % 4 === 1 ? 'glasses' : i % 5 === 2 ? 'stache' : undefined }); c.seed = i + 3; hat(c, 'plain'); s.scene.add(c.root); return c; });
  s.cap = capGlow(s.hero);
  s.cpt = captain(); s.cpt.dark(); s.scene.add(s.cpt.root);
  // lamp posts down the near pavement, each with a WANTED poster
  s.pgeo = new THREE.PlaneGeometry(2.2, 3, 8, 10); s.pbase = s.pgeo.attributes.position.array.slice();
  const pm = new THREE.MeshStandardMaterial({ map: POSTER, roughness: 0.8, side: THREE.DoubleSide });
  s.posts = [40, 48, 56, 64, 72, 80, 88, 96].map((x) => {
    const p = rbox(0.36, 9, 0.36, '#3B414A'); p.position.set(x, 4.5, 9.6); s.scene.add(p);
    const head = rbox(1.6, 0.4, 0.7, '#3B414A'); head.castShadow = false; head.position.set(x + 0.6, 9, 9.6); s.scene.add(head);
    const pos = new THREE.Mesh(s.pgeo, pm); pos.position.set(x, 4.4, 10.1); pos.castShadow = true; s.scene.add(pos); return pos;
  });
  // fire kid's match and box; the mailman's letter stack and tear
  const stick = new THREE.Group(); const st = rbox(0.09, 0.7, 0.09, '#E8D2A0'); stick.add(st); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat('#B3261E')); tip.position.y = 0.38; stick.add(tip);
  s.match = hand(s.kids[0], -1, stick); s.mbox = hand(s.kids[0], 1, rbox(0.55, 0.16, 0.4, '#E1335D'));
  s.stack = hand(s.mail, 1, rbox(0.9, 0.7, 0.6, '#F7F4EA')); s.letter = hand(s.mail, -1, rbox(0.6, 0.06, 0.38, '#ffffff'));
  s.tear = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshStandardMaterial({ color: '#7EC8F0', emissive: '#5AB0F0', emissiveIntensity: 0.5, roughness: 0.1 })); s.mail.head.add(s.tear);
  return s;
}
function flap(t) { // the posters move in the wind, more at the bottom
  const a = D().pgeo.attributes.position, b = D().pbase;
  for (let i = 0; i < a.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], k = Math.pow((1.5 - y) / 3, 1.6); a.array[i * 3 + 2] = k * (0.22 * Math.sin(t * 7 + x * 2.2) + 0.12 * Math.sin(t * 13 + y * 3)); }
  a.needsUpdate = true; D().pgeo.computeVertexNormals();
}
function buildTowerSet() {
  const s = TW.buildTower();
  s.flyKid = s.riders[0]; hat(s.flyKid, 'fly'); s.cap = capGlow(s.hero);
  const hinge = new THREE.Group(); hinge.position.set(-14.3, 0, -3.7); s.scene.add(hinge);
  const door = rbox(2.6, 4.8, 0.2, '#6B4A2E'); door.position.set(1.3, 2.4, 0.05); hinge.add(door);
  const plate = sign([['DAD', 120, '#141619', 74]], 1.2, 0.55, { w: 256, h: 120, bg: '#E8C96A' }); plate.position.set(1.3, 3.6, 0.17); hinge.add(plate);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mat(GOLD)); knob.position.set(2.2, 2.3, 0.2); hinge.add(knob);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.8), new THREE.MeshBasicMaterial({ color: '#0C0A08' })); hole.position.set(-13, 2.4, -3.73); s.scene.add(hole);
  s.doorHinge = hinge; return s;
}
function buildWork() {
  const s = smallSet(gradientBg('#120E0B', '#241B14'), '#4A4038', { hemi: 0.55, keyI: 0.7, sky: '#E8C89A', ground: '#3A2A1C' });
  const wall = rbox(36, 17, 0.4, '#5A4A3C'); wall.position.set(0, 8.5, -6.4); s.add(wall);
  const lw = rbox(0.4, 17, 22, '#4E4034'); lw.position.set(-13, 8.5, 4); s.add(lw);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), emis('#FFE0A0')); bulb.position.set(1, 14, 2); s.add(bulb);
  const pl = new THREE.PointLight('#FFC97A', 120, 34, 1.4); pl.position.set(1, 13.4, 2); pl.castShadow = true; s.add(pl);
  // the basement window, high on the back wall
  const win = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), emis('#D6EAF8')); win.position.set(-8, 14, -6.15); s.add(win);
  for (const [w, h, x, y] of [[4.8, 0.25, 0, 1.2], [4.8, 0.25, 0, -1.2], [0.25, 2.6, 2.3, 0], [0.25, 2.6, -2.3, 0], [0.18, 2.2, 0, 0]]) { const b = rbox(w, h, 0.3, '#2A2420'); b.position.set(-8 + x, 14 + y, -6.0); s.add(b); }
  const wl = new THREE.SpotLight('#CFE2FF', 220, 40, 0.5, 0.6, 1.2); wl.position.set(-8, 14, -5.4); wl.target.position.set(-4, 0, 4); s.add(wl, wl.target);
  // clippings: the hero headlines with STOLEN under each
  const clip = (x, y, w, h, tex) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); m.position.set(x, y, -6.17); m.rotation.z = (Math.sin(x * 3 + y) * 0.04); s.add(m); return m; };
  const heads = ['CAPTAIN COMET SAVES THE CITY', 'CAPTAIN COMET SAVES THE CITY AGAIN', 'COMET STOPS A TRAIN WITH ONE HAND'];
  s.HX = [-6.4, -2.2, 2.0]; s.HX.forEach((x, i) => { clip(x, 9.6, 3.6, 4.5, clipTex(heads[i], 'helmet'));
    const st = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), new THREE.MeshBasicMaterial({ map: STOLEN, transparent: true })); st.position.set(x, 6.7, -6.16); s.add(st); });
  // missing kids: a grid round one big helmet photo, red string to it
  const kinds = ['FIRE', 'FLYING', 'ICE', 'SPEED', 'GLOW', 'SHRINK', 'MAGNET', 'BOUNCE', 'SPARK', 'LUCKY'];
  s.MX = [6.2, 8.0, 9.8, 11.6, 13.4]; s.MY = [11.6, 9.4, 7.2, 5.0]; s.HC = [9.8, 8.3];
  const red = mat('#C0392B'); let n = 0;
  for (const y of s.MY) for (const x of s.MX) { if (Math.abs(x - s.HC[0]) < 1 && (y === 9.4 || y === 7.2)) continue;
    clip(x, y, 1.6, 2.0, clipTex(kinds[n++ % kinds.length] + ' KID GOES MISSING', 'kid'));
    const dx = s.HC[0] - x, dy = s.HC[1] - y, len = Math.hypot(dx, dy); const str = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.03), red); str.position.set(x + dx / 2, y + dy / 2, -6.1); str.rotation.z = Math.atan2(dy, dx); s.add(str); }
  clip(s.HC[0], s.HC[1], 2.6, 3.3, clipTex('ONE HELMET', 'helmet')).position.z = -6.08;
  // hats everywhere: shelves on the left wall
  for (const y of [3, 6, 9, 12]) { const sh = rbox(2.2, 0.25, 12, '#6B5240'); sh.position.set(-11.8, y, 1); s.add(sh);
    for (let k = 0; k < 5; k++) { const h = rbox(1.0, 0.42, 1.0, SHIRTS[(k * 3 + y) % 8], { r: 0.7, radius: 0.12 }); h.position.set(-11.6, y + 0.34, -3.4 + k * 2.2); h.rotation.y = k * 0.4; s.add(h); } }
  // the workbench and the note
  const top = rbox(7, 0.4, 3.2, '#8E6A47'); top.position.set(6, 3.2, 2); s.add(top);
  for (const [x, z] of [[3, 0.8], [9, 0.8], [3, 3.2], [9, 3.2]]) { const l = rbox(0.4, 3.0, 0.4, '#6B5240'); l.position.set(x, 1.5, z); s.add(l); }
  const note = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.93), new THREE.MeshStandardMaterial({ map: NOTE, roughness: 0.9 })); note.rotation.x = -Math.PI / 2; note.position.set(6, 3.42, 2); note.rotation.z = 0.05; s.add(note);
  for (const [x, c] of [[3.6, '#7EC8F0'], [8.6, '#3FB06B']]) { const h = rbox(1.0, 0.42, 1.0, c, { r: 0.7, radius: 0.12 }); h.position.set(x, 3.62, 1.6); s.add(h); }
  const hero = makeHero(); s.add(hero.root);
  return { scene: s, hero, cap: capGlow(hero), HX: s.HX, MX: s.MX, MY: s.MY, HC: s.HC };
}

// ---------- reset ----------
function resetAll(t) {
  const d = D(); T.resetTown(d); [...d.kids, ...d.adults, d.cpt].forEach((c) => { T.resetC(c); OFF(c); }); d.cpt.root.scale.setScalar(1.1); d.cap(0.25);
  d.match.visible = d.mbox.visible = d.stack.visible = d.letter.visible = d.tear.visible = false;
  const k = K(); TW.resetTower(k); k.cap(0.25); k.doorHinge.rotation.y = 0;
  const w = Wk(); T.resetC(w.hero); OFF(w.hero); w.cap(0.7);
}

// ---------- shorthands ----------
const KIDS = [[26, 4.5], [31, 4.5], [36, 4.5]]; // one row, 5 m apart: avatars with arms are ~4.4 m wide, so no overlap
const CROWD_X = 140;
function crowd(t, t0, walk = 0) { // the town gathers on the road, facing the tower (-z); walk: metres walked toward it
  const all = [...D().kids, ...D().adults, D().mail];
  all.forEach((c, i) => { const col = i % 5, row = Math.floor(i / 5), side = col < 2 ? -1 : 1; // 4.6 m apart in a row: no arms through neighbours
    const hx = CROWD_X + (col - 2) * 4.6 + (row % 2 ? 0 : 2.3), hz = -1.5 + row * 3.2;
    const a = smooth(clamp01((t - t0 - i * 0.12) / 1.6)), x = hx + side * 14 * (1 - a), z = hz - walk;
    c.root.position.set(x, 0, z); c.root.rotation.y = a < 1 ? Math.PI - side * 1.1 * (1 - a) : Math.PI;
    if (a < 1 || walk > 0) T.walkSimple(c, t * 8 + i, 0.55); else idle(c, t, i);
    c.setFace(i % 3 ? 'flat' : 'determined'); c.head.rotation.x = -0.15; });
}
function cptOver(t, x = CROWD_X, y = 7.5, z = 2, face = 'determined') { const c = D().cpt; float(c, x, y, z, Math.PI, t); c.setFace(face); return c; }

// ---------- shots ----------
function buildShots() {
  const P = (x, d = 7) => [[x + 0.4, 4.9, 9.8 + d], [x + 0.3, 4.8, 9.8 + d - 0.9], [x, 4.3, 9.6], [x, 4.3, 9.6], 36];
  return [
    // hook (cover): the WANTED poster flapping on a lamp post
    { t: [0, F('last night')], set: 'day', cover: true, cam: P(40, 7.2), act() {} },
    { t: [F('last night'), F('and by breakfast')], set: 'day', cam: [[31, 6.6, 33], [31, 6.4, 31.5], [31, 4.6, 4.5], [31, 4.6, 4.5], 42],
      act(lt, t) { D().kids.slice(0, 3).forEach((c, i) => { c.root.position.set(KIDS[i][0], 0, KIDS[i][1]); idle(c, t, i); c.setFace(t > F('went dark') ? 'flat' : 'smile'); c.head.rotation.x = t > F('went dark') ? -0.45 : 0; }); } },
    { t: [F('and by breakfast'), F('wanted')], set: 'day', camf: (t) => { const x = lerp(34, 52, smooth(clamp01((t - F('and by breakfast')) / 3.4))); return [[x, 5.0, 14.5], [x + 6, 4.4, 9.6], 46]; }, act() {} },
    { t: [F('wanted'), F('my name is milo')], set: 'day', cam: [[56.3, 4.7, 17], [56.1, 4.5, 14.2], [56, 4.4, 9.6], [56, 4.4, 9.6], 36], act() {} },
    // "My name is Milo... I think."
    { t: [F('my name is milo'), F("i couldn't")], set: 'day', cam: [[47.6, 5.0, 20], [47.6, 4.9, 19], [47.4, 4.3, 9], [47.4, 4.3, 9], 42],
      act(lt, t) { const h = D().hero; h.root.position.set(46, 0.3, 8.2); idle(h, t); const th = t > F('i think');
        h.setFace(th ? 'shock' : t > F('and i didn\'t') ? 'determined' : 'smile'); h.head.rotation.y = th ? 0.35 * Math.sin((t - F('i think')) * 7) * Math.exp(-(t - F('i think')) * 1.5) : 0.25; } },
    // the cap won't come off
    { t: [F("i couldn't"), F('the fire kids')], set: 'day', cam: [[60.4, 5.6, 16.5], [60.4, 5.5, 15.6], [60, 5.0, 8], [60, 5.0, 8], 36], dof: true, focusOn: () => D().hero.head,
      act(lt, t) { const h = D().hero; h.root.position.set(60, 0.3, 8.4); idle(h, t); D().cap(1 + 0.2 * Math.sin(t * 5));
        const tug = t < F('it just glowed') ? 1 : 1 - smooth(clamp01((t - F('it just glowed')) / 0.4)), j = Math.sin(t * 16) * 0.12 * tug;
        h.armL.rotation.x = h.armR.rotation.x = (-2.75 + j) * tug; h.armL.rotation.z = -0.45 * tug; h.armR.rotation.z = 0.45 * tug; h.pelvis.position.y = 2 + Math.abs(j) * 0.8;
        h.setFace(tug > 0.5 ? 'shout' : t > F('warm') ? 'smile' : 'flat'); } },
    // no powers
    { t: [F('the fire kids'), F('the flying kids')], set: 'day', cam: [[28.8, 5.6, 16.5], [28.6, 5.5, 15.5], [27, 4.6, 4.5], [27, 4.6, 4.5], 34],
      act(lt, t) { const c = D().kids[0]; c.root.position.set(27, 0, 4.5); idle(c, t, 0); D().match.visible = D().mbox.visible = true;
        c.armL.rotation.x = -1.2; c.armL.rotation.z = -0.35; c.armR.rotation.x = -1.15 + 0.3 * Math.sin(t * 20); c.armR.rotation.z = 0.25; c.head.rotation.x = 0.25; c.setFace(lt > 1.0 ? 'flat' : 'determined'); } },
    { t: [F('the flying kids'), F('the mailman sorted')], set: 'tower', cam: [[0.4, 4.6, 20], [0.2, 4.6, 19], [-0.6, 3.6, 3], [0.4, 4.2, 3], 42],
      act(lt, t) { const c = K().flyKid, P = 2.6 + 1.6 * lt, { pos, yaw } = TW.stairAt(P); c.root.position.set(...pos); c.root.rotation.y = yaw; TW.walkSimple(c, P / TW.TR * Math.PI, 0.45); c.setFace('flat'); c.torso.rotation.x = 0.15; } },
    { t: [F('the mailman sorted'), F('i hid')], set: 'day', cam: [[T.X.nb + 7.2, 5.4, -3.0], [T.X.nb + 6.8, 5.3, -3.6], [T.X.nb + 3.6, 4.7, -7.6], [T.X.nb + 3.6, 4.7, -7.6], 34],
      act(lt, t) { const m = D().mail; m.root.position.set(T.X.nb + 2.6, 0.3, -7.6); m.root.rotation.y = Math.PI / 2 - 0.7; idle(m, t); D().stack.visible = D().letter.visible = true;
        m.armL.rotation.x = -1.1; m.armR.rotation.x = -1.0 - 0.45 * smooth(Math.abs(Math.sin(lt * 1.4))); m.armR.rotation.z = -0.2; m.setFace(t > F('he cried') ? 'blink' : 'flat');
        const k = clamp01((t - F('he cried')) / 1.2); D().tear.visible = k > 0; D().tear.position.set(0.32, 0.55 - 0.5 * k, 0.62); } },
    // the tower
    { t: [F('i hid'), F('nobody takes')], set: 'tower', cam: [[4, TW.ROOF / 2 + 4, 98], [4, TW.ROOF / 2 + 6, 92], [4, TW.ROOF / 2 + 2, 0], [4, TW.ROOF / 2 + 6, 0], 40], act() {} },
    { t: [F('nobody takes'), F('in the basement')], set: 'tower', cam: [[0.4, 4.2, 22], [0.4, 4.4, 21], [-0.6, 3.6, 3], [-0.6, 16, 3], 44],
      act(lt, t) { const h = K().hero; h.root.position.set(lerp(6, 2, lt / 1.8), 0, 9); h.root.rotation.y = -Math.PI / 2; TW.walkSimple(h, lt * 9, 0.45); h.setFace('determined'); } },
    { t: [F('in the basement'), F('inside a workshop')], set: 'tower', cam: [[-9.4, 5.0, 10.5], [-9.9, 4.7, 9.3], [-12.6, 2.8, -3], [-13, 2.8, -3], 42],
      act(lt, t) { const h = K().hero, k = smooth(clamp01((t - F('behind a crate')) / 1.4)), b = K().box; b.position.set(-13 + 3.6 * k, 0, -1.6);
        if (t < F('there was')) { h.root.position.set(-14.9 + 3.6 * k, 0, -1.6); h.root.rotation.y = Math.PI / 2; h.armL.rotation.x = h.armR.rotation.x = -1.45; TW.walkSimple(h, lt * 7, 0.3 * (k > 0 && k < 1)); h.armL.rotation.x = h.armR.rotation.x = -1.45; h.setFace('determined'); }
        else { h.root.position.set(-15.6, 0, 0.6); h.root.rotation.y = 2.6; h.setFace('shock'); idle(h, t); }
        K().doorHinge.rotation.y = -1.7 * smooth(clamp01((t - CUES.door) / 0.9)); } },
    // the workshop
    { t: [F('inside a workshop'), F('and on the wall')], set: 'work', cam: [[6, 8.0, 19], [3.5, 7.4, 17.5], [-3, 5.8, -3], [-3.5, 5.8, -3], 46],
      act(lt, t) { const h = Wk().hero; h.root.position.set(lerp(7, 3, smooth(clamp01(lt / 2))), 0, 6); h.root.rotation.y = -Math.PI / 2 - 0.4; TW.walkSimple(h, lt * 8, 0.4 * (lt < 2)); h.head.rotation.y = 0.6 * Math.sin(lt * 1.3); h.setFace('shock'); } },
    { t: [F('and on the wall'), F('captain comet saves')], set: 'work', cam: [[2.6, 5.8, 10], [1.6, 6.2, 8.4], [-2, 8.6, -6], [-2, 8.8, -6], 44],
      act(lt, t) { const h = Wk().hero; h.root.position.set(0.5, 0, 3.6); h.root.rotation.y = Math.PI; idle(h, t); h.head.rotation.x = -0.2; } },
    { t: [F('captain comet saves'), F('and under every')], set: 'work', camf: (t) => { const k = smooth(clamp01((t - F('captain comet saves')) / 3.9)), x = lerp(-6.4, 2.0, k); return [[x, 9.4, 1.0], [x, 9.4, -6], 50]; }, act() {} },
    { t: [F('and under every'), F('stolen')], set: 'work', cam: [[-2.2, 8.0, 4.4], [-2.2, 7.8, 3.2], [-2.2, 7.8, -6], [-2.2, 7.4, -6], 50], act() {} },
    { t: [F('stolen'), F('next to them')], set: 'work', cam: [[-2.2, 6.7, 3.6], [-2.2, 6.7, 2.4], [-2.2, 6.7, -6], [-2.2, 6.7, -6], 36], act() {} },
    { t: [F('next to them'), F('a hundred kids')], set: 'work', camf: (t) => { const k = smooth(clamp01((t - F('next to them')) / 5)); return [[lerp(6.2, 13.2, k), lerp(11.2, 5.4, k), 0.4], [lerp(6.2, 13.2, k), lerp(11.2, 5.4, k), -6], 46]; }, act() {} },
    { t: [F('a hundred kids'), F('captain comet never')], set: 'work', camf: (t) => { const z = t < F('one helmet') ? lerp(8, 6.5, (t - F('a hundred kids')) / 2.5) : lerp(2.2, 1.0, smooth(clamp01((t - F('one helmet')) / 1))); return [[9.8, 8.3, z], [9.8, 8.3, -6], t < F('one helmet') ? 50 : 40]; }, act() {} },
    { t: [F('captain comet never'), F('on the workbench')], set: 'work', cam: [[0.6, 5.0, 10.5], [0.4, 4.9, 9.2], [0.2, 4.6, 3], [0.2, 4.6, 3], 38], dof: true, focusOn: () => Wk().hero.head,
      act(lt, t) { const h = Wk().hero; h.root.position.set(0.2, 0, 3); idle(h, t); h.setFace(t > F('he took') ? 'determined' : 'shock'); Wk().cap(1.2 + 0.2 * Math.sin(t * 5)); } },
    { t: [F('on the workbench'), F('milo the red')], set: 'work', cam: [[11, 7.6, 10], [10.4, 7.2, 9.2], [6, 3.6, 1.6], [6, 3.6, 1.8], 42],
      act(lt, t) { const h = Wk().hero; h.root.position.set(6, 0, -0.4); idle(h, t); h.head.rotation.x = 0.55; h.setFace('flat'); } },
    { t: [F('milo the red'), F('love dad')], set: 'work', camf: (t) => { const k = smooth(clamp01((t - F('milo the red')) / (F('love dad') - F('milo the red')))), z = lerp(0.95, 2.55, k); return [[6.15, 7.6, z + 0.7], [6.15, 3.42, z], 40]; },
      act() {} },
    { t: [F('love dad'), F('through the basement')], set: 'work', cam: [[6.2, 4.8, 6.4], [6.1, 4.8, 5.6], [6, 4.8, -0.4], [6, 4.8, -0.4], 36], dof: true, focusOn: () => Wk().hero.head,
      act(lt, t) { const h = Wk().hero; h.root.position.set(6, 0, -0.4); idle(h, t); h.head.rotation.x = 0.4 * (1 - smooth(clamp01(lt / 0.8))); h.setFace(lt > 0.8 ? 'determined' : 'flat'); Wk().cap(1.2 + 0.25 * Math.sin(t * 4)); } },
    // the town at the door
    { t: [F('through the basement'), F('every kid')], set: 'work', cam: [[-2.6, 4.2, 9.5], [-3.0, 4.2, 8.8], [-7, 9.6, -6], [-7.6, 11.6, -6], 46],
      act(lt, t) { const h = Wk().hero; h.root.position.set(-5.4, 0, 1.4); h.root.rotation.y = Math.PI + 0.3; idle(h, t); h.head.rotation.x = -0.55; h.setFace('shock'); } },
    { t: [F('every kid'), F('and floating')], set: 'day', win: true, cam: [[CROWD_X + 0.6, 1.4, -12.5], [CROWD_X + 0.3, 1.4, -12], [CROWD_X, 4.6, 2], [CROWD_X, 4.8, 2], 50], act(lt, t) { crowd(t, F('every kid') - 1.6); } },
    { t: [F('and floating'), F('give me the boy')], set: 'day', win: true, cam: [[CROWD_X + 0.8, 1.2, -12.5], [CROWD_X + 0.6, 1.2, -12], [CROWD_X, 6.0, 2], [CROWD_X, 10.8, 2], 54],
      act(lt, t) { crowd(t, -99); const k = smooth(clamp01(lt / 1.6)); cptOver(t, CROWD_X, lerp(14, 7.5, k)); } },
    { t: [F('give me the boy'), F('and the whole town started')], set: 'day', cam: [[CROWD_X + 1.6, 10.2, -6.0], [CROWD_X + 1.4, 10.3, -5.2], [CROWD_X, 12.4, 2], [CROWD_X, 12.4, 2], 40],
      act(lt, t) { crowd(t, -99); const c = cptOver(t, CROWD_X, 7.5, 2, t > F('and i\'ll') ? 'smug' : 'determined'); c.armR.rotation.x = -1.5 * smooth(clamp01(lt / 0.4)); } },
    { t: [F('and the whole town started'), 999], set: 'day', win: true, cam: [[CROWD_X + 0.4, 0.9, -12.5], [CROWD_X + 0.4, 0.9, -12.3], [CROWD_X, 1.6, 2], [CROWD_X, 2.4, 2], 48],
      act(lt, t) { const w = Math.min(7.5, 1.7 * lt); crowd(t, -99, w); cptOver(t, CROWD_X, 7.5, 2 - w, 'determined'); } },
  ];
}

// ---------- render ----------
let glr, ctx, composer, renderPass, bokeh, camera, SHOTS;
function shotAt(t) { return SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) || SHOTS[SHOTS.length - 1]; }
function setState(t, sh) {
  const lt = t - sh.t[0]; const dur = Math.min(sh.t[1], CUES.duration) - sh.t[0]; const k = smooth(clamp01(lt / dur));
  resetAll(t);
  sh.act(lt, t);
  let p, look, fov;
  if (sh.camf) [p, look, fov] = sh.camf(t); else { const [from, to, lf, lt2, f] = sh.cam; p = lerp3(from, to, k); look = lerp3(lf, lt2, k); fov = f; }
  if (sh.set === 'day') { T.sunAt(D(), look); flap(t); }
  if (sh.set === 'tower') TW.sunAt(K(), look);
  camera.fov = fov; camera.position.set(...p); camera.lookAt(...look); camera.updateProjectionMatrix();
  const scene = S[sh.set].scene; renderPass.scene = scene; renderPass.camera = camera;
  bokeh.enabled = !!sh.dof;
  if (sh.dof) {
    const target = new THREE.Vector3(); sh.focusOn().getWorldPosition(target); target.y += 0.6;
    bokeh.uniforms.focus.value = camera.position.distanceTo(target); bokeh.uniforms.aperture.value = 0.0025; bokeh.uniforms.maxblur.value = 0.008;
    bokeh.scene = scene; bokeh.camera = camera;
  }
}
function windowFrame() { // looking out through the dusty basement window
  ctx.save(); ctx.fillStyle = 'rgba(40,52,62,0.18)'; ctx.fillRect(0, 0, W_, H);
  ctx.fillStyle = '#1F1A16'; const b = 64; ctx.fillRect(0, 0, W_, b * 2.2); ctx.fillRect(0, H - b * 1.4, W_, b * 1.4); ctx.fillRect(0, 0, b, H); ctx.fillRect(W_ - b, 0, b, H);
  ctx.fillRect(W_ / 2 - 14, 0, 28, H); ctx.fillRect(0, H * 0.44, W_, 26); ctx.restore();
}
function renderFrame(i) {
  const t = i / FPS; const sh = shotAt(t);
  setState(t, sh); composer.render(); ctx.drawImage(glr.domElement, 0, 0);
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(228,228,228)'; ctx.fillRect(0, 0, W_, H); ctx.restore();
  if (sh.win) windowFrame();
  if (sh.cover) tag('PART 2/3', 300, '#F8F30C');
  const last = CUES.words[CUES.words.length - 1].e;
  if (t > last + 0.3) { tag('PART 3/3', 860, '#F8F30C'); tag('COMING NEXT', 990, '#FCFFFF', 64); }
  else drawCaption(t);
}
function box(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function tag(txt, y, col, size = 96) {
  ctx.font = `900 ${size}px "Segoe UI Black", "Segoe UI", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width; ctx.fillStyle = '#141619'; box(540 - w / 2 - 34, y - size * 0.7, w + 68, size * 1.4, 18);
  ctx.fillStyle = col; ctx.fillText(txt, 540, y + 4);
}
// captions: one word at a time, solid box at 69 % height; key nouns in yellow
const KEY = new Set(['hat', 'hats', 'cap', 'power', 'powers', 'comet', 'captain', 'helmet', 'red', 'milo', 'dad', "dad's", 'wanted', 'stolen', 'note', 'workshop', 'missing']);
function drawCaption(t) {
  const ws = CUES.words; let i = -1; for (let j = 0; j < ws.length; j++) if (ws[j].s <= t) i = j;
  if (i < 0 || t > ws[i].e + 0.5) return;
  const w = ws[i].w.replace(/[.,?!]/g, ''), key = KEY.has(w.toLowerCase());
  const sc = 1 + 0.12 * Math.exp(-(t - ws[i].s) * 22);
  ctx.save(); ctx.translate(540, 1324); ctx.scale(sc, sc);
  ctx.font = '900 70px "Segoe UI Black", "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(w.toUpperCase()).width; ctx.fillStyle = '#141619'; box(-tw / 2 - 26, -50, tw + 52, 100, 14);
  ctx.fillStyle = key ? '#F8F30C' : '#FCFFFF'; ctx.fillText(w.toUpperCase(), 0, 3); ctx.restore();
}

async function init() {
  CUES = await (await fetch(BASE + 'cues.json')).json();
  await document.fonts.load('700 54px "Segoe UI"'); await document.fonts.load('900 64px "Segoe UI Black"'); await document.fonts.load('700 50px "Segoe Print"');
  const out = document.getElementById('c'); ctx = out.getContext('2d');
  const glc = document.createElement('canvas'); glc.width = W_; glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false); glr.toneMapping = THREE.ACESFilmicToneMapping; glr.toneMappingExposure = 1.2; glr.outputColorSpace = THREE.SRGBColorSpace;
  glr.shadowMap.enabled = true; glr.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(42, W_ / H, 0.1, 600);
  S = { day: buildDay(), tower: buildTowerSet(), work: buildWork() };
  cueHelpers(); SHOTS = buildShots();
  composer = new EffectComposer(glr); composer.setSize(W_, H);
  renderPass = new RenderPass(S.day.scene, camera); composer.addPass(renderPass);
  bokeh = new BokehPass(S.day.scene, camera, { focus: 6, aperture: 0.0025, maxblur: 0.008 }); composer.addPass(bokeh);
  composer.addPass(new OutputPass());
  window.__film.frameCount = Math.round(CUES.duration * FPS);
  window.__film.renderFrame = renderFrame;
}
window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
