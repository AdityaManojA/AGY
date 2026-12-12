// The Red Cap, Part 3/3: "Except Me". Same blocky look and render as Parts 1 and 2.
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import { THREE, W_, H, FPS, COL, SHIRTS, clamp01, smooth, lerp, lerp3, idle, rbox, emis, mat, sign, avatar, smallSet, gradientBg } from '../party-town/lib.js';
import * as T from '../push-town/street.js';
import * as TW from '../stair-town/tower.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = './films/red-cap-3/';
const GOLD = '#E8B530', OFF = (c) => c.root.position.set(0, -200, 0);
const { ROOF, TR, floorP } = TW;

// ---------- cues: F('phrase') is the start time of the first place the phrase is spoken ----------
let CUES, F;
function cueHelpers() {
  const norm = CUES.words.map((w) => w.w.replace(/[.,?!"]/g, '').toLowerCase());
  F = (phrase) => { const p = phrase.split(' ');
    for (let i = 0; i + p.length <= norm.length; i++) if (p.every((w, k) => norm[i + k] === w)) return CUES.words[i].s;
    throw new Error('no cue ' + phrase); };
}

// ---------- props ----------
function glowable(meshes, col, light) {
  meshes.forEach((m) => { m.material = m.material.clone(); m.material.emissive = new THREE.Color(col); m.material.emissiveIntensity = 0; });
  return (k) => { meshes.forEach((m) => (m.material.emissiveIntensity = 0.9 * k)); if (light) light.intensity = light.userData.max * k; };
}
function capGlow(h) { // also returns a toggle that takes the cap off the head
  const cap = h.head.children.filter((m) => m.isMesh && m.position.y > 1.0);
  const l = new THREE.PointLight('#FF2A20', 0, 12, 1.4); l.userData.max = 10; l.position.set(0, 1.5, 1.2); h.head.add(l);
  const g = glowable(cap, '#FF2A1A', l); g.off = (v) => cap.forEach((m) => (m.visible = !v)); return g;
}
function redCap() { const g = new THREE.Group(); const m = mat(COL.red, { r: 0.7 }); m.emissive = new THREE.Color('#FF2A1A'); m.emissiveIntensity = 0;
  const cr = rbox(1.08, 0.36, 1.08, COL.red, { material: m, radius: 0.12 }); g.add(cr); const br = rbox(1.0, 0.08, 0.55, COL.red, { material: m }); br.position.set(0, -0.13, 0.72); g.add(br); g.m = m; return g; }
function captain() {
  const c = avatar({ shirt: '#1E2A6E', pants: '#1E2A6E', shoe: GOLD, stripe: GOLD });
  const gm = new THREE.MeshStandardMaterial({ color: '#B8962E', metalness: 0.45, roughness: 0.35, emissive: '#E8A020', emissiveIntensity: 0 });
  for (const [w, h, d, x, y, z] of [[1.34, 0.5, 1.34, 0, 1.2, 0], [1.34, 1.1, 0.26, 0, 0.62, -0.56], [0.2, 1.0, 1.1, 0.62, 0.7, 0], [0.2, 1.0, 1.1, -0.62, 0.7, 0], [0.18, 0.55, 1.2, 0, 1.6, -0.05]]) {
    const p = rbox(w, h, d, GOLD, { material: gm }); p.position.set(x, y, z); c.head.add(p);
  }
  const cape = rbox(2.3, 3.6, 0.14, '#B3261E'); cape.position.set(0, 0.5, -0.62); c.torso.add(cape); c.cape = cape;
  c.root.scale.setScalar(1.1);
  c.helmet = (k) => { gm.color.set('#B8962E').lerp(new THREE.Color('#4A4844'), k); gm.metalness = 0.45 * (1 - k); }; // k: 0 dull gold .. 1 dead grey
  c.helmetGlow = (k) => (gm.emissiveIntensity = 0.9 * k);
  return c;
}
function hat(c, kind) {
  const g = new THREE.Group(); g.position.y = 1.2; c.head.add(g);
  const col = { fire: '#C2410C', fly: '#7EC8F0', jade: '#7B3FBF', plain: SHIRTS[(c.seed || 0) % 8] }[kind];
  const m = mat(col, { r: 0.7 }); m.emissive = new THREE.Color(col); m.emissiveIntensity = 0;
  const crown = rbox(1.12, 0.42, 1.12, col, { material: m, radius: 0.12 }); g.add(crown);
  const brim = rbox(1.02, 0.08, 0.55, col, { material: m }); brim.position.set(0, -0.14, 0.74); g.add(brim);
  if (kind === 'fire') { g.flames = [-0.3, 0, 0.3].map((x, i) => { const f = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.9, 6), emis(i === 1 ? '#FFD24A' : '#FF6A1F')); f.position.set(x, 0.6, 0); g.add(f); return f; });
    g.light = new THREE.PointLight('#FF8A2A', 0, 10, 1.5); g.light.position.y = 1; g.add(g.light); }
  if (kind === 'fly') for (const s of [1, -1]) { const w = rbox(0.9, 0.1, 0.45, '#ffffff'); w.position.set(s * 0.8, 0.1, -0.1); w.rotation.z = s * 0.4; g.add(w); }
  g.glow = (k) => (m.emissiveIntensity = 0.8 * k);
  return g;
}
function fireOn(g, t, k) { g.flames.forEach((m, i) => { m.visible = k > 0; m.scale.set(1, (0.6 + 0.4 * k) * (1 + 0.25 * Math.sin(t * 22 + i * 2)), 1); }); g.light.intensity = 30 * k; }
function fadeable(c) {
  const ms = []; c.root.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; ms.push(m.material); } });
  return (k) => ms.forEach((m) => { m.opacity = 1 - k; m.depthWrite = k < 0.5; });
}
const hand = (c, side, obj, y = -2.05) => { obj.position.set(0, y, 0.25); (side > 0 ? c.armL : c.armR).add(obj); return obj; };
const place = (c, x, y, z, yaw = 0) => { c.root.position.set(x, y, z); c.root.rotation.y = yaw; };
const hideTop = (c) => c.head.children.forEach((m) => { if (m.isMesh && m.position.y > 1.0) m.visible = false; }); // avatar caps, so our hats sit clean

// ---------- sets ----------
let S; const K = () => S.tower, D = () => S.day, A = () => S.attic;
const HERO = [2, 14.5], CPT = [2, 20.8]; // on the roof: hero faces the Captain (+z), the sun rises behind him
function buildTowerSet() {
  const s = TW.buildTower();
  s.cap = capGlow(s.hero); s.handCap = hand(s.hero, -1, redCap(), -2.2);
  s.cpt = captain(); s.scene.add(s.cpt.root);
  // the sun, low behind the Captain
  const sun = new THREE.Mesh(new THREE.CircleGeometry(16, 40), new THREE.MeshBasicMaterial({ color: '#FFE2A0', fog: false })); sun.position.set(-10, ROOF - 2, 230); sun.rotation.y = Math.PI; s.scene.add(sun);
  // the town on the roof: 16 crowd + the mailman; every one gets a hat that can glow
  s.people = [...s.crowd, s.mail];
  s.crowd.forEach((c, i) => { hideTop(c); c.seed = i; c.hatG = hat(c, 'plain'); });
  s.jade = avatar({ shirt: '#7B3FBF', short: true, pants: '#22262E', shoe: '#222' }); s.jadeHat = hat(s.jade, 'jade'); s.scene.add(s.jade.root); s.jadeFade = fadeable(s.jade);
  // a hundred lights out of the helmet
  s.lights = Array.from({ length: 60 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), emis(SHIRTS[i % 8])); s.scene.add(m); return m; });
  return s;
}
function buildDay() {
  const s = T.buildTown();
  s.fire = avatar({ shirt: SHIRTS[1], short: true, pants: '#2A3446', shoe: '#222' }); s.fireHat = hat(s.fire, 'fire');
  s.fly = avatar({ shirt: SHIRTS[4], pants: '#4A3426', shoe: '#222' }); hat(s.fly, 'fly');
  s.bro = avatar({ shirt: SHIRTS[6], short: true, pants: '#22262E', shoe: '#222' }); s.broCap = redCap(); s.broCap.position.y = 1.2; s.bro.head.add(s.broCap);
  [s.fire, s.fly, s.bro].forEach((c) => s.scene.add(c.root));
  s.cap = capGlow(s.hero); s.handCap = hand(s.hero, -1, redCap(), -2.2);
  const candle = new THREE.Group(); const wax = rbox(0.3, 0.8, 0.3, '#F7F0DC'); candle.add(wax); s.flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 6), emis('#FFC24A')); s.flame.position.y = 0.6; candle.add(s.flame);
  s.candle = hand(s.fire, 1, candle, -2.3);
  s.letters = Array.from({ length: 10 }, () => { const l = rbox(0.6, 0.38, 0.05, '#ffffff', { material: emis('#F7F4EA') }); s.scene.add(l); return l; });
  return s;
}
function buildAttic() {
  const s = smallSet(gradientBg('#140F0B', '#2A2018'), '#7A5A3C', { hemi: 0.45, keyI: 0.9, sky: '#E8C89A', ground: '#3A2A1C' });
  for (const sx of [1, -1]) { const r = rbox(16, 0.4, 22, '#5C4330'); r.position.set(sx * 6, 7, -2); r.rotation.z = -sx * 0.75; s.add(r); }
  for (const z of [-10, -4, 2]) { const b = rbox(0.5, 0.5, 0.5, '#4A3424'); b.scale.x = 26; b.position.set(0, 9.6, z); s.add(b); }
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), emis('#FFE0A0')); bulb.position.set(0.5, 8.2, 0); s.add(bulb);
  const pl = new THREE.PointLight('#FFC97A', 40, 18, 1.5); pl.position.set(0.5, 7.8, 0); pl.castShadow = true; s.add(pl);
  const box = rbox(3.2, 1.8, 2.2, '#A8875E'); box.position.set(0, 0.9, 1); s.add(box);
  const lid = new THREE.Group(); lid.position.set(0, 1.8, -0.1); s.add(lid);
  const lp = rbox(3.3, 0.22, 2.3, '#B8966A'); lp.position.set(0, 0.11, 1.15); lid.add(lp);
  const tag = sign([['DAD', 150, '#141619', 74]], 1.4, 0.7, { w: 256, h: 128, bg: '#F2E6C8' }); tag.position.set(0, 0.9, 2.12); s.add(tag);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.0), emis('#FF3A22')); inner.rotation.x = -Math.PI / 2; inner.position.set(0, 1.7, 1); s.add(inner);
  const red = new THREE.PointLight('#FF2A1A', 0, 14, 1.3); red.position.set(0, 2.6, 1.4); s.add(red);
  for (const [x, z, c] of [[-5, -3, '#8E6A47'], [4.6, -4, '#6B5240'], [-4, 3.5, '#9A7A55']]) { const b = rbox(2.4, 2, 2.4, c); b.position.set(x, 1, z); s.add(b); }
  const hero = avatar({ shirt: COL.white, short: true, pants: COL.pants, shoe: COL.shoe }); s.add(hero.root);
  return { scene: s, hero, lid, inner, red };
}

// ---------- reset ----------
function resetAll(t) {
  const k = K(); TW.resetTower(k); TW.sky(k, 'sunset'); k.cap(0.25); k.cap.off(false); k.handCap.visible = false; k.handCap.m.emissiveIntensity = 0;
  T.resetC(k.cpt); OFF(k.cpt); k.cpt.root.scale.setScalar(1.1); k.cpt.helmet(0); k.cpt.helmetGlow(0);
  k.crowd.forEach((c) => c.hatG.glow(0)); k.jadeFade(0); T.resetC(k.jade); OFF(k.jade); k.lights.forEach((m) => (m.visible = false));
  const d = D(); T.resetTown(d); [d.fire, d.fly, d.bro].forEach((c) => { T.resetC(c); OFF(c); }); d.cap(0.25); d.cap.off(false); d.handCap.visible = false;
  fireOn(d.fireHat, t, 0); d.candle.visible = false; d.letters.forEach((l) => l.position.set(0, -200, 0));
  const a = A(); T.resetC(a.hero); OFF(a.hero); a.lid.rotation.x = 0; a.red.intensity = 0; a.inner.visible = false;
}

// ---------- shorthands ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function onStairs(c, P, run = 1) { const { pos, yaw } = TW.stairAt(P); c.root.position.set(...pos); c.root.rotation.y = yaw; TW.walkSimple(c, P / TR * Math.PI, 0.55 * run); c.torso.rotation.x = 0.2 * run; }
function river(t, P0, speed = 2.4, n = 22) { // the town climbing the spiral, one every 2.3 m of stair
  const ppl = [...K().riders, ...K().crowd].slice(0, n);
  ppl.forEach((c, i) => { onStairs(c, P0 - i * 2.3 + speed * t, 1); c.setFace(i % 3 ? 'determined' : 'shout'); });
}
const ROW = (i) => { const r = i < 8 ? 0 : 1, j = i % 8; return [-14 + j * 4.6 + (r ? 2.3 : 0), r ? 8.2 : 10.8]; }; // two rows between the hut and the hero
function townOnRoof(t, t0 = -99, face = 'flat') { // they spill out of the stair door to their spots
  K().people.forEach((c, i) => { const [x, z] = ROW(i), k = smooth(clamp01((t - t0 - i * 0.09) / 0.9));
    place(c, lerp(0, x, k), ROOF, lerp(6.6, z, k), k < 1 ? Math.atan2(x, z - 6.6) : Math.atan2(HERO[0] - x, HERO[1] - z) * 0.5);
    if (k < 1) T.walkSimple(c, t * 10 + i, 0.55); else { idle(c, t, i); c.torso.scale.y = 1 + 0.035 * Math.sin(t * 14 + i); }
    c.setFace(face); });
}
function heroRoof(t, face = 'determined', yaw = 0) { const h = K().hero; place(h, HERO[0], ROOF, HERO[1], yaw); idle(h, t); h.setFace(face); return h; }
function cptRoof(t, face = 'smug', x = CPT[0], z = CPT[1]) { const c = K().cpt; place(c, x, ROOF, z, Math.PI); idle(c, t); c.setFace(face); return c; }
const OVER_HERO = [[HERO[0] - 2.2, ROOF + 5.6, HERO[1] - 4.6], [HERO[0] - 2.0, ROOF + 5.5, HERO[1] - 4.0], [CPT[0], ROOF + 5.0, CPT[1]], [CPT[0], ROOF + 5.0, CPT[1]], 38];
const OVER_CPT = [[CPT[0] + 2.4, ROOF + 6.4, CPT[1] + 5.2], [CPT[0] + 2.2, ROOF + 6.3, CPT[1] + 4.4], [HERO[0], ROOF + 3.8, HERO[1] - 2], [HERO[0], ROOF + 3.8, HERO[1] - 2], 44];

// ---------- shots ----------
function buildShots() {
  const stairCam = (h, dist = 15, up = 3.6, fov = 46) => (t) => { const p = h().root.position; return [[p.x + 1.4, p.y + up, p.z + dist], [p.x + 0.4, p.y + 3.2, p.z], fov]; };
  const PH = floorP(3) + 0.8, [SX, SY, SZ] = TW.stairAt(PH).pos; // the hero's flight on the way up
  return [
    // hook (cover): the stairwell from below, a river of people climbing
    { t: [0, F('right now')], set: 'tower', cover: true, cam: [[3, 1.6, 21], [3, 1.6, 20], [0, 16, 0], [0, 18, 0], 58], act(lt, t) { river(t, floorP(2) + 6, 2.4, 28); } },
    { t: [F('right now'), F('and the whole town')], set: 'tower', cam: [[SX + 1.2, SY + 5.2, SZ + 6.2], [SX + 1.0, SY + 5.0, SZ + 5.2], [SX, SY + 4.8, SZ], [SX, SY + 4.8, SZ], 34], dof: true, focusOn: () => K().hero.head,
      act(lt, t) { onStairs(K().hero, PH, 0); idle(K().hero, t); K().hero.setFace('determined'); K().hero.head.rotation.x = 0.3; K().cap(1.3 + 0.3 * Math.sin(t * 5)); } },
    { t: [F('and the whole town'), F('my name is milo')], set: 'tower', cam: [[1, 6, 26], [1, 7, 25], [0, 10, 0], [0, 16, 0], 52], act(lt, t) { river(t, floorP(1) - 4, 2.8, 22); } },
    { t: [F('my name is milo'), F('i ran up')], set: 'tower', cam: [[SX + 1.6, SY + 4.8, SZ + 9], [SX + 1.4, SY + 4.8, SZ + 8], [SX, SY + 4.2, SZ], [SX, SY + 4.2, SZ], 40],
      act(lt, t) { const h = K().hero; onStairs(h, PH, 0); idle(h, t); h.setFace(t > F('and i have') ? 'determined' : 'flat'); h.head.rotation.x = t > F('two hundred') ? -0.4 : 0; } },
    { t: [F('i ran up'), F('they ran up')], set: 'tower', camf: stairCam(() => K().hero), act(lt, t) { onStairs(K().hero, PH + 1 + lt * 5.5); K().hero.setFace('determined'); } },
    { t: [F('they ran up'), F('the mailman was')], set: 'tower', camf: (t) => { const P = floorP(2) + 2 + (t - F('they ran up')) * 3, { pos } = TW.stairAt(P); return [[pos[0] + 1, pos[1] + 4, pos[2] + 16], [pos[0], pos[1] + 3, pos[2]], 48]; },
      act(lt, t) { river(t - F('they ran up'), floorP(2) + 2 + 4.6, 3, 10); } },
    { t: [F('the mailman was'), F('on the roof')], set: 'tower', camf: (t) => { const P = floorP(4) + 0.5 + (t - F('the mailman was')) * 1.2, { pos } = TW.stairAt(P); return [[pos[0] + 1.6, pos[1] + 4.2, pos[2] + 17], [pos[0] + 1, pos[1] + 3.2, pos[2]], 46]; },
      act(lt, t) { const P0 = floorP(4) + 0.5; river(lt, P0 + 4.6, 1.2, 8); const m = K().mail; onStairs(m, P0 - 4 + lt * 3.4); m.setFace('determined'); m.torso.rotation.x = 0.35; TW.walkSimple(m, lt * 16, 0.8); } },
    // the roof at sunrise
    { t: [F('on the roof'), F('no glow')], set: 'tower', cam: [[-3, ROOF + 9.4, 8.6], [-2.6, ROOF + 9.0, 9.6], [2, ROOF + 3, 18], [2, ROOF + 3, 18], 52],
      act(lt, t) { cptRoof(t, 'flat'); const h = K().hero, k = smooth(clamp01(lt / 1.2)); K().roof.hinge.rotation.y = -1.6 * smooth(clamp01(lt / 0.3)); place(h, HERO[0], ROOF, lerp(7, HERO[1], k)); if (k < 1) T.walkSimple(h, lt * 9, 0.45); else idle(h, t); h.setFace('determined'); } },
    { t: [F('no glow'), F('take off the cap')], set: 'tower', camf: (t) => { const k = smooth(clamp01((t - F('no glow')) / 2)); return [[CPT[0] + 0.4, ROOF + 6.0, CPT[1] - lerp(8, 6.4, k)], [CPT[0], ROOF + 5.4, CPT[1]], 36]; },
      act(lt, t) { cptRoof(t, 'flat'); K().roof.hinge.rotation.y = -1.6; } },
    { t: [F('take off the cap'), F('the door burst')], set: 'tower', cam: OVER_HERO,
      act(lt, t) { heroRoof(t); K().roof.hinge.rotation.y = -1.6; const c = cptRoof(t, t > F('easy') ? 'smug' : 'smile'); c.armR.rotation.x = -1.3 * smooth(clamp01(lt / 0.5)); } },
    // the town bursts out
    { t: [F('the door burst'), F('so i told')], set: 'tower', cam: [[CPT[0] + 3, ROOF + 7.4, CPT[1] + 3.6], [CPT[0] + 2.6, ROOF + 7.2, CPT[1] + 2.6], [0, ROOF + 3.4, 8], [0, ROOF + 3.4, 8], 50],
      act(lt, t) { K().roof.hinge.rotation.y = -1.6 - 0.25 * smooth(clamp01((t - CUES.door) / 0.15)); heroRoof(t, 'shock', Math.PI * smooth(clamp01((t - CUES.door) / 0.4))); townOnRoof(t, CUES.door, 'shout'); } },
    { t: [F('so i told'), F('nobody believed')], set: 'tower', cam: [[HERO[0] + 12, ROOF + 5.6, HERO[1] + 1], [HERO[0] + 11, ROOF + 5.5, HERO[1] + 0.6], [HERO[0] - 0.5, ROOF + 3.8, HERO[1] - 1.5], [HERO[0] - 0.5, ROOF + 3.8, HERO[1] - 1.5], 50],
      act(lt, t) { K().roof.hinge.rotation.y = -1.85; townOnRoof(t, -99, 'flat'); const h = heroRoof(t, 'shout', Math.PI); h.armL.rotation.x = -0.9 - 0.3 * Math.sin(t * 4); h.armR.rotation.x = -0.6 - 0.3 * Math.sin(t * 4 + 1); } },
    { t: [F('nobody believed'), F('then the air')], set: 'tower', cam: [[8, ROOF + 10, 21], [7.6, ROOF + 9.6, 20.4], [0, ROOF + 2.5, 10], [0, ROOF + 2.5, 10], 54],
      act(lt, t) { K().roof.hinge.rotation.y = -1.85; cptRoof(t, 'smug'); townOnRoof(t, -99, 'flat'); K().people.forEach((c, i) => { c.armL.rotation.x = c.armR.rotation.x = -1.2; c.armL.rotation.z = -0.9; c.armR.rotation.z = 0.9; c.head.rotation.y = 0.25 * Math.sin(t * 6 + i); }); heroRoof(t, 'flat', Math.PI); } },
    // Jade appears and points
    { t: [F('then the air'), F('captain comet lunged')], set: 'tower', cam: [[-1, ROOF + 8.5, 30], [-0.9, ROOF + 8.3, 29.2], [-0.3, ROOF + 3.6, 14.7], [-0.3, ROOF + 3.6, 14.7], 46],
      act(lt, t) { K().roof.hinge.rotation.y = -1.85; cptRoof(t, t > F("that's my") ? 'shock' : 'smug'); heroRoof(t, t > F('jade appeared') ? 'shock' : 'flat', 0); const j = K().jade; place(j, HERO[0] - 4.6, ROOF, HERO[1] + 0.4, 0.2); idle(j, t);
        K().jadeFade(1 - smooth(clamp01((t - F('shimmered')) / 1.2)) + (t < F('shimmered') ? 0 : 0.25 * Math.sin(t * 30) * (1 - smooth(clamp01((t - F('shimmered')) / 1.2)))));
        if (t < F('shimmered')) K().jadeFade(1);
        const p = smooth(clamp01((t - F('she pointed')) / 0.4)); j.armL.rotation.x = -1.55 * p; j.armL.rotation.z = -0.3 * p; j.setFace(t > F("that's my") ? 'shout' : 'determined'); } },
    { t: [F('captain comet lunged'), F('so i took')], set: 'tower', cam: [[HERO[0] + 13, ROOF + 5, 16.8], [HERO[0] + 12, ROOF + 5, 16.8], [HERO[0], ROOF + 4.2, 16.8], [HERO[0], ROOF + 4.2, 16.8], 58],
      act(lt, t) { heroRoof(t, 'shock'); const k = smooth(clamp01(lt / 0.7)), c = cptRoof(t, 'shout', CPT[0], lerp(CPT[1], HERO[1] + 3.2, k)); c.torso.rotation.x = 0.4 * k; c.armL.rotation.x = c.armR.rotation.x = -1.6 * k; T.walkSimple(c, lt * 14, 0.6 * (k < 1)); c.armL.rotation.x = c.armR.rotation.x = -1.6 * k; } },
    // the cap comes off
    { t: [F('so i took'), F('every power in town came')], set: 'tower', flash: true, cam: [[HERO[0] + 5, ROOF + 5.0, HERO[1] + 3.6], [HERO[0] + 4.4, ROOF + 4.9, HERO[1] + 3.2], [HERO[0], ROOF + 4.4, HERO[1] + 0.4], [HERO[0], ROOF + 4.4, HERO[1] + 0.4], 42],
      act(lt, t) { const h = heroRoof(t, 'determined'), off = t > CUES.flash; const pull = smooth(clamp01((t - F('took') + 0.1) / 0.45)); h.armR.rotation.x = -2.9 * (off ? 1 - 0.6 * smooth(clamp01((t - CUES.flash) / 0.5)) : pull);
        K().cap(off ? 0 : 1 + 2 * pull); K().cap.off(off); K().handCap.visible = off; K().handCap.m.emissiveIntensity = off ? 3 * Math.exp(-(t - CUES.flash) * 2) : 0;
        const c = cptRoof(t, 'shock', CPT[0], HERO[1] + 3.6); c.torso.rotation.x = -0.25; } },
    { t: [F('every power in town came'), F('a hundred lights')], set: 'tower', cam: [[3, ROOF + 9, HERO[1] + 9], [3, ROOF + 9.2, HERO[1] + 8.2], [2, ROOF + 3, 9.5], [2, ROOF + 3.4, 9.5], 52],
      act(lt, t) { K().roof.hinge.rotation.y = -1.85; townOnRoof(t, -99, t > F('to whoever it') ? 'grin' : 'shock'); K().crowd.forEach((c, i) => c.hatG.glow(smooth(clamp01((t - F('every power in town came') - i * 0.12) / 0.5)) * (1 + 0.3 * Math.sin(t * 5 + i))));
        const h = heroRoof(t, 'smile', Math.PI); K().cap.off(true); K().handCap.visible = true; } },
    { t: [F('a hundred lights'), F('the helmet went')], set: 'tower', cam: [[CPT[0] + 6, ROOF + 22, CPT[1] + 26], [CPT[0] + 6, ROOF + 24, CPT[1] + 30], [-10, ROOF - 6, -60], [-10, ROOF - 4, -60], 52],
      act(lt, t) { const c = cptRoof(t, 'shock', CPT[0], HERO[1] + 3.6); c.helmetGlow(1); c.helmet(0); K().roof.hinge.rotation.y = -1.85; townOnRoof(t, -99, 'grin'); heroRoof(t, 'smile', Math.PI); K().cap.off(true); K().handCap.visible = true;
        const hp = new THREE.Vector3(); c.head.getWorldPosition(hp);
        K().lights.forEach((m, i) => { const r = (n) => { const x = Math.sin((i + 1) * n * 91.7) * 43758.5; return x - Math.floor(x); };
          const k = clamp01((lt - i * 0.04) / 2.6); m.visible = k > 0 && k < 1; const e = smooth(k), tx = -130 + 260 * r(1), tz = -100 - 30 * r(2), ty = 8 + 40 * r(3);
          m.position.set(lerp(hp.x, tx, e), lerp(hp.y, ty, e) + 30 * Math.sin(Math.PI * e), lerp(hp.z, tz, e)); }); } },
    { t: [F('the helmet went'), F('now everyone')], set: 'tower', cam: [[CPT[0] - 0.8, ROOF + 6.0, HERO[1] - 2.2], [CPT[0] - 0.6, ROOF + 5.9, HERO[1] - 1.4], [CPT[0], ROOF + 5.8, HERO[1] + 3.6], [CPT[0], ROOF + 5.4, HERO[1] + 3.6], 38],
      act(lt, t) { const c = cptRoof(t, 'shock', CPT[0], HERO[1] + 3.6), k = smooth(clamp01(lt / 0.8)); c.helmet(k); c.helmetGlow(1 - k); c.head.rotation.x = 0.35 * smooth(clamp01((t - F('forever')) / 0.6)); if (t > F('forever')) c.setFace('flat'); } },
    // powers back, all over town
    { t: [F('now everyone'), F('the flying kids')], set: 'day', cam: [[28, 5.0, 15], [27.8, 4.9, 14], [27, 4.0, 4.5], [27, 4.0, 4.5], 38],
      act(lt, t) { const c = D().fire; place(c, 27, 0, 4.5); idle(c, t); fireOn(D().fireHat, t, 1); D().candle.visible = true; c.armL.rotation.x = -1.2; c.setFace('grin'); D().flame.visible = t > F('the fire kids') + 0.4; D().flame.scale.setScalar(1 + 0.2 * Math.sin(t * 25)); } },
    { t: [F('the flying kids'), F('the mailman sorts')], set: 'day', cam: [[34.6, 5.2, 18], [34.4, 6.2, 17], [34, 4, 4.5], [34, 9, 4.5], 44],
      act(lt, t) { const c = D().fly, y = 5 * smooth(clamp01((lt - 0.2) / 1.4)); place(c, 34, y, 4.5); idle(c, t); c.armL.rotation.z = -1.2; c.armR.rotation.z = 1.2; c.legL.rotation.x = 0.2; c.setFace('grin'); } },
    { t: [F('the mailman sorts'), F('everyone in this town')], set: 'day', cam: [[T.X.nb + 4.6, 5.6, 9.5], [T.X.nb + 4.4, 5.5, 8.6], [T.X.nb + 3.6, 4.4, 0], [T.X.nb + 3.6, 4.4, 0], 44],
      act(lt, t) { const m = D().mail; place(m, T.X.nb + 3.6, 0.3, 0); idle(m, t); m.setFace('grin'); m.armL.rotation.x = m.armR.rotation.x = -1.1;
        D().letters.forEach((l, i) => { const a = t * 6 + i * 0.63; l.position.set(T.X.nb + 3.6 + 2.4 * Math.cos(a), 4.2 + 0.7 * Math.sin(a * 2 + i), 2.4 * Math.sin(a)); l.rotation.set(0.3, -a, 0); }); } },
    { t: [F('everyone in this town'), F('except me')], set: 'tower', cam: [[2, ROOF + 13, 34], [2, ROOF + 12.5, 32], [2, ROOF + 2, 9], [2, ROOF + 2.6, 9], 50],
      act(lt, t) { K().roof.hinge.rotation.y = -1.85; townOnRoof(t, -99, 'grin'); K().crowd.forEach((c, i) => { c.hatG.glow(1 + 0.3 * Math.sin(t * 5 + i)); c.armL.rotation.x = c.armR.rotation.x = -2.6 - 0.3 * Math.sin(t * 8 + i); });
        K().hero.root.position.set(0, -200, 0); } },
    // "Except me."
    { t: [F('except me'), F('i gave')], set: 'tower', cam: [[HERO[0] - 1.2, ROOF + 3.2, HERO[1] - 7], [HERO[0] - 1.0, ROOF + 3.3, HERO[1] - 6.2], [HERO[0], ROOF + 4.4, HERO[1] + 4], [HERO[0], ROOF + 4.6, HERO[1] + 4], 44],
      act(lt, t) { const h = heroRoof(t, lt > 0.6 ? 'smile' : 'flat', Math.PI * 0.92); K().cap.off(true); } },
    { t: [F('i gave'), F('but this morning')], set: 'day', cam: [[42.6, 5.2, 20], [42.6, 5.1, 19], [42.6, 4.0, 6], [42.6, 4.0, 6], 48],
      act(lt, t) { const h = D().hero, b = D().bro; place(h, 40.4, 0.3, 6, Math.PI / 2 - 0.3); idle(h, t); D().cap.off(true); h.setFace('smile');
        place(b, 44.8, 0, 6, -Math.PI / 2 + 0.3); idle(b, t, 2); const k = smooth(clamp01((t - F('my cap to')) / 0.7)), on = t > F('he needed');
        D().broCap.visible = on; D().handCap.visible = !on; h.armL.rotation.x = -1.5 * (on ? 1 - smooth(clamp01((t - F('he needed')) / 0.5)) : k); b.setFace(on ? 'grin' : 'smile'); } },
    // the attic: something at the bottom is glowing
    { t: [F('but this morning'), 999], set: 'attic', camf: (t) => { const k = smooth(clamp01((t - F('something at')) / 2.2)); return [[lerp(1.2, 0.3, k), lerp(6.4, 3.2, k), lerp(11.5, 6.4, k)], [0, lerp(3, 1.6, k), 0.6], 40]; },
      act(lt, t) { const a = A(), h = a.hero; place(h, 0, 0, -1.6); idle(h, t); h.setFace(t > F('something at') ? 'shock' : 'flat');
        const o = smooth(clamp01((t - F('when i opened')) / 0.6)); a.lid.rotation.x = -0.45 * o; a.inner.visible = o > 0; a.red.intensity = 30 * o * smooth(clamp01((t - F('something at')) / 0.8)) * (1 + 0.15 * Math.sin(t * 4)); } },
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
  if (sh.set === 'day') T.sunAt(D(), look);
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
function renderFrame(i) {
  const t = i / FPS; const sh = shotAt(t);
  setState(t, sh); composer.render(); ctx.drawImage(glr.domElement, 0, 0);
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(228,228,228)'; ctx.fillRect(0, 0, W_, H); ctx.restore();
  if (sh.flash) { const d = t - CUES.flash, a = d < 0 ? clamp01(1 + d / 0.25) * 0.5 : Math.exp(-d * 2.2); ctx.fillStyle = `rgba(255,250,240,${a.toFixed(3)})`; ctx.fillRect(0, 0, W_, H); }
  if (sh.cover) tag('PART 3/3', 300, '#F8F30C');
  const last = CUES.words[CUES.words.length - 1].e;
  if (t > last + 0.3) tag('THE END?', 900, '#F8F30C');
  else drawCaption(t);
}
function box(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function tag(txt, y, col, size = 96) {
  ctx.font = `900 ${size}px "Segoe UI Black", "Segoe UI", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width; ctx.fillStyle = '#141619'; box(540 - w / 2 - 34, y - size * 0.7, w + 68, size * 1.4, 18);
  ctx.fillStyle = col; ctx.fillText(txt, 540, y + 4);
}
// captions: one word at a time, solid box at 69 % height; key nouns in yellow
const KEY = new Set(['hat', 'hats', 'cap', 'power', 'powers', 'comet', 'captain', 'helmet', 'red', 'milo', 'dad', "dad's", 'jade', 'fire', 'lights', 'except', 'me', 'glowing', 'box']);
function drawCaption(t) {
  const ws = CUES.words; let i = -1; for (let j = 0; j < ws.length; j++) if (ws[j].s <= t) i = j;
  if (i < 0 || t > ws[i].e + 0.5) return;
  const w = ws[i].w.replace(/[.,?!]/g, ''), key = KEY.has(w.toLowerCase()) && !(w.toLowerCase() === 'me' && i < ws.length - 30);
  const sc = 1 + 0.12 * Math.exp(-(t - ws[i].s) * 22);
  ctx.save(); ctx.translate(540, 1324); ctx.scale(sc, sc);
  ctx.font = '900 70px "Segoe UI Black", "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(w.toUpperCase()).width; ctx.fillStyle = '#141619'; box(-tw / 2 - 26, -50, tw + 52, 100, 14);
  ctx.fillStyle = key ? '#F8F30C' : '#FCFFFF'; ctx.fillText(w.toUpperCase(), 0, 3); ctx.restore();
}

async function init() {
  CUES = await (await fetch(BASE + 'cues.json')).json();
  await document.fonts.load('700 54px "Segoe UI"'); await document.fonts.load('900 64px "Segoe UI Black"');
  const out = document.getElementById('c'); ctx = out.getContext('2d');
  const glc = document.createElement('canvas'); glc.width = W_; glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false); glr.toneMapping = THREE.ACESFilmicToneMapping; glr.toneMappingExposure = 1.2; glr.outputColorSpace = THREE.SRGBColorSpace;
  glr.shadowMap.enabled = true; glr.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(42, W_ / H, 0.1, 600);
  S = { tower: buildTowerSet(), day: buildDay(), attic: buildAttic() };
  cueHelpers(); SHOTS = buildShots();
  composer = new EffectComposer(glr); composer.setSize(W_, H);
  renderPass = new RenderPass(S.tower.scene, camera); composer.addPass(renderPass);
  bokeh = new BokehPass(S.tower.scene, camera, { focus: 6, aperture: 0.0025, maxblur: 0.008 }); composer.addPass(bokeh);
  composer.addPass(new OutputPass());
  window.__film.frameCount = Math.round(CUES.duration * FPS);
  window.__film.renderFrame = renderFrame;
}
window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
