// The Red Cap, Part 1/3: "In this world, powers live in hats." Same blocky look and render as Push Town.
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import { THREE, W_, H, FPS, COL, SHIRTS, clamp01, smooth, lerp, lerp3, idle, rbox, emis, mat, sign, avatar, buildBedroom, buildTown as nightTown, townPower, smallSet, gradientBg } from '../party-town/lib.js';
import { aimArm } from '../party-town/sets/club.js';
import * as T from '../push-town/street.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = './films/red-cap-1/';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const GOLD = '#E8B530', OFF = (c) => c.root.position.set(0, -200, 0);

// ---------- cues ----------
let CUES, W;
function cueHelpers() {
  const norm = CUES.words.map((w) => w.w.replace(/[.,?!"]/g, '').toLowerCase());
  const idx = (word, n) => { let c = -1; for (let i = 0; i < norm.length; i++) if (norm[i] === word && ++c === n) return i; throw new Error('no cue ' + word + ' ' + n); };
  W = (word, n = 0) => CUES.words[idx(word, n)].s;
}

// ---------- props ----------
function glowable(meshes, col, light) { // clone the shared material so only these meshes glow
  meshes.forEach((m) => { m.material = m.material.clone(); m.material.emissive = new THREE.Color(col); m.material.emissiveIntensity = 0; });
  return (k) => { meshes.forEach((m) => (m.material.emissiveIntensity = 1.6 * k)); if (light) light.intensity = light.userData.max * k; };
}
function capGlow(h) { // the hero's red cap: crown and brim sit above the hair line
  const cap = h.head.children.filter((m) => m.isMesh && m.position.y > 1.0);
  const l = new THREE.PointLight('#FF2A20', 0, 12, 1.4); l.userData.max = 40; l.position.set(0, 1.5, 1.2); h.head.add(l);
  return glowable(cap, '#FF2A1A', l);
}
function captain() {
  const c = avatar({ shirt: '#1E2A6E', pants: '#1E2A6E', shoe: GOLD, stripe: GOLD });
  const gm = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.55, roughness: 0.3, emissive: '#E8A020', emissiveIntensity: 0.7 });
  for (const [w, h, d, x, y, z] of [[1.34, 0.5, 1.34, 0, 1.2, 0], [1.34, 1.1, 0.26, 0, 0.62, -0.56], [0.2, 1.0, 1.1, 0.62, 0.7, 0], [0.2, 1.0, 1.1, -0.62, 0.7, 0], [0.18, 0.55, 1.2, 0, 1.6, -0.05]]) {
    const p = rbox(w, h, d, GOLD, { material: gm }); p.position.set(x, y, z); c.head.add(p);
  }
  const star = new THREE.Mesh(new THREE.CircleGeometry(0.36, 5), emis('#FFE27A')); star.position.set(0, 1.25, 0.53); c.torso.add(star);
  const cape = rbox(2.3, 3.6, 0.14, '#B3261E'); cape.position.set(0, 0.5, -0.62); c.torso.add(cape); c.cape = cape;
  const glow = new THREE.PointLight('#FFC24A', 0, 22, 1.3); glow.userData.max = 90; glow.position.set(0, 3, 2.4); c.root.add(glow);
  const orbs = SHIRTS.slice(0, 6).map((col) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), emis(col)); c.root.add(o); return o; });
  c.root.scale.setScalar(1.1); c.gm = gm; c.glow = glow; c.orbs = orbs;
  c.setGlow = (k, t = 0) => { gm.emissiveIntensity = 0.7 * k; gm.color.set(k > 0.2 ? GOLD : '#6E5A2A'); glow.intensity = 90 * k; star.visible = k > 0.2;
    orbs.forEach((o, i) => { const a = t * 1.6 + (i / 6) * Math.PI * 2; o.position.set(Math.cos(a) * 1.6, 5.2 + 0.35 * Math.sin(a * 2), Math.sin(a) * 1.6); o.visible = k > 0.2; }); };
  return c;
}
function float(c, x, y, z, yaw, t) { // hover: legs hang, cape sways
  c.root.position.set(x, y + 0.15 * Math.sin(t * 2.2), z); c.root.rotation.y = yaw;
  c.legL.rotation.x = 0.18; c.legR.rotation.x = -0.08; c.armL.rotation.z = 0.25; c.armR.rotation.z = -0.25; c.cape.rotation.x = -0.15 - 0.08 * Math.sin(t * 3.1);
}
function hat(c, kind) { // a hat sits on top of the head; returns the group
  const g = new THREE.Group(); g.position.y = 1.2; c.head.add(g);
  const col = { fire: '#C2410C', fly: '#7EC8F0', jade: '#7B3FBF', plain: SHIRTS[(c.seed || 0) % 8] }[kind];
  const crown = rbox(1.12, 0.42, 1.12, col, { r: 0.7, radius: 0.12 }); g.add(crown);
  const brim = rbox(1.02, 0.08, 0.55, col, { r: 0.7 }); brim.position.set(0, -0.14, 0.74); g.add(brim);
  if (kind === 'fire') { g.flames = [-0.3, 0, 0.3].map((x, i) => { const f = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.9, 6), emis(i === 1 ? '#FFD24A' : '#FF6A1F')); f.position.set(x, 0.6, 0); g.add(f); return f; });
    g.light = new THREE.PointLight('#FF8A2A', 0, 10, 1.5); g.light.position.y = 1; g.add(g.light); }
  if (kind === 'fly') for (const s of [1, -1]) { const w = rbox(0.9, 0.1, 0.45, '#ffffff'); w.position.set(s * 0.8, 0.1, -0.1); w.rotation.z = s * 0.4; g.add(w); }
  return g;
}
function fadeable(c) { // clones every material on this avatar so it can fade alone
  const ms = []; c.root.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; ms.push(m.material); } });
  return (k) => ms.forEach((m) => { m.opacity = 1 - k; m.depthWrite = k < 0.5; });
}

// ---------- sets ----------
let S; const N = () => S.night, D = () => S.day;
function buildNight() {
  const s = nightTown(); s.strap.visible = false; s.gap.visible = false; s.gapLight.intensity = 0;
  s.inside = s.scene.children.find((m) => m.isMesh && m.geometry.type === 'PlaneGeometry' && Math.abs(m.position.x + 9.47) < 0.01);
  s.cap = capGlow(s.hero);
  s.cpt = captain(); s.scene.add(s.cpt.root);
  s.trail = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.32 - i * 0.018, 10, 8), emis('#FFC24A')); s.scene.add(m); return m; });
  s.candle = emis('#C77A2A');
  s.candles = s.windows.filter((w, i) => i % 3 === 1);
  return s;
}
function buildDay() {
  const s = T.buildTown();
  s.kids = Array.from({ length: 7 }, (_, i) => { const c = avatar({ shirt: SHIRTS[(i * 3 + 1) % 8], short: i % 2 === 0, pants: ['#2A3446', '#4A3426', '#22262E'][i % 3], shoe: '#222' }); c.seed = i; s.scene.add(c.root); return c; });
  s.fire = hat(s.kids[0], 'fire'); s.fly = hat(s.kids[1], 'fly'); s.jadeHat = hat(s.kids[2], 'jade');
  s.kids.slice(3).forEach((c) => (c.hatG = hat(c, 'plain')));
  s.jade = s.kids[2]; s.jadeFade = fadeable(s.jade);
  s.bag = rbox(1.5, 1.7, 0.8, '#E1335D'); s.scene.add(s.bag);
  const badge = rbox(0.55, 0.34, 0.08, '#FFF6C0', { material: emis('#FFF3B0') }); badge.position.set(0, 1.22, 0.56); s.mail.head.add(badge);
  s.letters = Array.from({ length: 8 }, () => { const l = rbox(0.6, 0.38, 0.05, '#ffffff', { material: emis('#F7F4EA') }); s.scene.add(l); return l; });
  return s;
}
function buildAttic() {
  const s = smallSet(gradientBg('#140F0B', '#2A2018'), '#7A5A3C', { hemi: 0.45, keyI: 0.9, sky: '#E8C89A', ground: '#3A2A1C' });
  for (const sx of [1, -1]) { const r = rbox(16, 0.4, 22, '#5C4330'); r.position.set(sx * 6, 7, -2); r.rotation.z = -sx * 0.75; s.add(r); }
  for (const z of [-10, -4, 2]) { const b = rbox(0.5, 0.5, 0.5, '#4A3424'); b.scale.x = 26; b.position.set(0, 9.6, z); s.add(b); }
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), emis('#FFE0A0')); bulb.position.set(0.5, 8.2, 0); s.add(bulb);
  const cord = rbox(0.06, 1.6, 0.06, '#222'); cord.position.set(0.5, 9.1, 0); s.add(cord);
  const pl = new THREE.PointLight('#FFC97A', 60, 18, 1.5); pl.position.set(0.5, 7.8, 0); pl.castShadow = true; s.add(pl);
  const box = rbox(3.2, 1.8, 2.2, '#A8875E'); box.position.set(0, 0.9, 1); s.add(box);
  const lid = new THREE.Group(); lid.position.set(0, 1.8, -0.1); s.add(lid);
  const lp = rbox(3.3, 0.22, 2.3, '#B8966A'); lp.position.set(0, 0.11, 1.15); lid.add(lp);
  const tag = sign([['DAD', 150, '#141619', 74]], 1.4, 0.7, { w: 256, h: 128, bg: '#F2E6C8' }); tag.position.set(0, 0.9, 2.12); s.add(tag);
  for (const [x, z, c] of [[-5, -3, '#8E6A47'], [4.6, -4, '#6B5240'], [-4, 3.5, '#9A7A55']]) { const b = rbox(2.4, 2, 2.4, c); b.position.set(x, 1, z); s.add(b); }
  const hero = avatar({ shirt: COL.white, short: true, pants: COL.pants, shoe: COL.shoe }); s.add(hero.root);
  const cap = new THREE.Group(); const cr = rbox(1.08, 0.36, 1.08, COL.red, { r: 0.7, radius: 0.12 }); cap.add(cr); const br = rbox(1.0, 0.08, 0.55, COL.red, { r: 0.7 }); br.position.set(0, -0.13, 0.72); cap.add(br); s.add(cap);
  return { scene: s, hero, cap, lid };
}

// ---------- shorthands ----------
const breathe = (c, t) => { c.torso.scale.y = 1 + 0.012 * Math.sin(t * Math.PI); };
const WIN = { x: -8.95, z: 8 }; // the hero stands in his window gap, facing the street (+x)
function heroWin(t, face = 'flat') { const h = N().hero; h.root.position.set(WIN.x, 0, WIN.z); h.root.rotation.y = Math.PI / 2; idle(h, t); h.setFace(face); }
const CPT = [-6.4, 4.8], CYAW = Math.atan2(-1.8, 3.2);
function cptWin(t, x = CPT[0], face = 'smile', k = 1, z = CPT[1]) { const c = N().cpt; float(c, x, 0.9, z, CYAW, t); c.setGlow(k, t); c.setFace(face); }
const OTS = (dx = 0) => [[-7.5 + dx, 6.2, 11.6], [-7.4 + dx, 6.1, 10.8], [-6.4, 5.9, 4.8], [-6.4, 5.9, 4.8], 34]; // Captain close-up, from the street side // from inside the room, over Milo's shoulder
const HERO_CU = [[-3.2, 5.2, 10.2], [-3.8, 5.1, 9.8], [-8.95, 4.9, 8], [-8.95, 4.9, 8], 38];
const TWO = [[3.4, 5.6, 22.5], [2.6, 5.5, 21], [-7.4, 4.9, 6.6], [-7.4, 4.9, 6.6], 40];
const WIDE = [[-1, 24, 40], [-1, 26, 44], [-3, 2, -14], [-3, 2, -14], 50];
function kidsLine(t, cheer = 0) { // the ceremony line-up on the road
  const pos = [[27, 4.5], [29.4, 4.5], [31.8, 4.5], [34.2, 4.5], [28.2, 1.4], [30.6, 1.4], [33, 1.4]];
  D().kids.forEach((c, i) => { c.root.position.set(pos[i][0], 0, pos[i][1]); idle(c, t, i); c.setFace('grin'); if (cheer) { c.armL.rotation.z = c.armR.rotation.z = 0; c.armL.rotation.x = c.armR.rotation.x = -2.6 - 0.3 * Math.sin(t * 8 + i); } });
}
function hatsDrop(t, t0) { const all = [D().fire, D().fly, D().jadeHat, ...D().kids.slice(3).map((c) => c.hatG)]; all.forEach((g, i) => { const k = smooth(clamp01((t - t0 - i * 0.18) / 0.35)); g.position.y = 1.2 + 7 * (1 - k); g.visible = k > 0; }); }
function fireOn(t, k) { const f = D().fire; f.flames.forEach((m, i) => { m.visible = k > 0; m.scale.set(1, (0.6 + 0.4 * k) * (1 + 0.25 * Math.sin(t * 22 + i * 2)), 1); }); f.light.intensity = 30 * k; }
function laugh(c, t, i) { c.setFace((t * 3 + i) % 2 < 0.15 ? 'blink' : 'grin'); c.torso.rotation.x = -0.15 - 0.12 * Math.abs(Math.sin(t * 9 + i)); c.pelvis.position.y = 2 + 0.12 * Math.abs(Math.sin(t * 9 + i)); }

// ---------- reset ----------
function resetAll(t) {
  const n = N(); [n.hero, n.judge, ...n.crowd].forEach((c) => { T.resetC(c); OFF(c); }); T.resetC(n.cpt); OFF(n.cpt); n.cpt.root.scale.setScalar(1.1);
  n.inside.visible = true; n.cap(0); n.cpt.setGlow(1, t); n.trail.forEach((m) => (m.visible = false)); townPower(n, 1, false);
  n.windows.forEach((w) => { if (w.m.material === n.candle) w.m.material = n.winOn; });
  const d = D(); T.resetTown(d); d.kids.forEach((c) => { T.resetC(c); OFF(c); }); d.jadeFade(0); fireOn(t, 0); d.bag.position.set(0, -200, 0);
  [d.fire, d.fly, d.jadeHat, ...d.kids.slice(3).map((c) => c.hatG)].forEach((g) => { g.position.y = 1.2; g.visible = true; }); d.letters.forEach((l) => l.position.set(0, -200, 0));
  const a = S.attic; T.resetC(a.hero); OFF(a.hero); a.cap.position.set(0, -200, 0); a.lid.rotation.x = 0;
  const r = S.room; T.resetC(r.hero); r.hero.root.position.set(0, -200, 0); r.clockSet.visible = false; r.pup.root.position.set(0, -50, 0); r.chair.g.visible = false;
  for (const x of [r.sw, r.sw1, r.dust, ...r.rings]) x.visible = false;
}

// ---------- shots ----------
function buildShots() {
  const blackout = (t) => 1 - smooth(clamp01((t - W('light')) / (W('out') - W('light') + 0.05)));
  return [
    // hook (cover frame): Captain Comet at Milo's window
    { t: [0, W('whoever')], set: 'night', cover: true, cam: [[4.0, 5.8, 23.5], [3.2, 5.6, 22], [-7.4, 5.0, 6.6], [-7.4, 5.0, 6.6], 40],
      act(lt, t) { heroWin(t, 'shock'); cptWin(t); } },
    { t: [W('whoever'), W('and')], set: 'day', cam: [[28.4, 5.6, 12], [28.0, 5.4, 11], [27, 4.6, 4.5], [27, 4.8, 4.5], 38],
      act(lt, t) { kidsLine(t); hatsDrop(t, W('whoever') - 0.3); fireOn(t, smooth(clamp01((t - W('has')) / 0.3))); D().kids[0].setFace(t > W('has') ? 'grin' : 'smile'); } },
    { t: [W('and'), W('asked')], set: 'night', cam: [[14, 20, 34], [10, 18, 30], [-11, 7, 6], [-12, 8, 8], 44],
      act(lt, t) { const k = smooth(clamp01(lt / 2.4)), c = N().cpt; float(c, lerp(8, -12, k), lerp(30, 8.4, k), lerp(-12, 8, k), -Math.PI / 2, t); c.setGlow(1, t); c.setFace('smile');
        N().trail.forEach((m, i) => { const kk = smooth(clamp01((lt - i * 0.05) / 2.4)); m.visible = kk < 0.999; m.position.set(lerp(8, -12, kk), lerp(30, 8.4, kk) + 3, lerp(-12, 8, kk)); }); } },
    { t: [W('asked'), W('my', 1)], set: 'night', cam: TWO, act(lt, t) { heroWin(t, 'shock'); cptWin(t); const c = N().cpt; c.armR.rotation.x = -1.6 * smooth(clamp01(lt / 0.4)); } },
    // "My name is Milo."
    { t: [W('my', 1), W('on', 1)], set: 'room', cam: [[-0.2, 4.6, 13], [-0.2, 4.5, 10.8], [0, 4.3, 0], [0, 4.4, 0], 40], dof: true, focusOn: () => S.room.hero.head,
      act(lt, t) { const h = S.room.hero; h.root.position.set(0, 0, 0); idle(h, t); h.setFace(t > W('doesn\'t') ? 'flat' : 'smile');
        const tap = smooth(clamp01((t - W('hat', 1)) / 0.3)) * (1 - smooth(clamp01((t - W('anything') - 0.4) / 0.3))); h.armR.rotation.x = -2.9 * tap; h.armR.rotation.z = 0.5 * tap; } },
    // the hats
    { t: [W('on', 1), W('fire')], set: 'day', cam: [[31, 6.2, 25], [31, 6.0, 22.5], [31, 3.6, 2], [31, 3.8, 2], 42],
      act(lt, t) { kidsLine(t); hatsDrop(t, W('you', 0)); fireOn(t, 0); } },
    { t: [W('fire'), W('flying')], set: 'day', cam: [[27.6, 5.4, 10.4], [27.4, 5.3, 9.6], [27, 5.2, 4.5], [27, 5.2, 4.5], 36],
      act(lt, t) { kidsLine(t); fireOn(t, smooth(clamp01(lt / 0.2))); D().kids[0].setFace('grin'); } },
    { t: [W('flying'), W('my', 3)], set: 'day', cam: [[29.6, 5.6, 15], [29.6, 7.4, 14], [29.4, 4.5, 4.5], [29.4, 7.5, 4.5], 40],
      act(lt, t) { kidsLine(t); fireOn(t, 1); const c = D().kids[1]; c.root.position.y = 4 * smooth(clamp01(lt / 0.8)); c.armL.rotation.z = 2.6; c.armR.rotation.z = -2.6; c.legL.rotation.x = 0.2; } },
    { t: [W('my', 3), W('she\'s')], set: 'day', cam: [[31.9, 5.4, 12.5], [31.9, 5.3, 11.4], [31.8, 4.7, 4.5], [31.8, 4.7, 4.5], 38],
      act(lt, t) { kidsLine(t); fireOn(t, 1); D().jade.setFace('smile'); D().jadeFade(smooth(clamp01((t - W('invisible')) / 0.6))); } },
    { t: [W('she\'s'), W('i', 0)], set: 'day', camf: () => { const x = D().bag.position.x; return [[x + 3, 4.6, 19], [x + 1.5, 3.2, 8], 40]; },
      act(lt, t) { D().bag.position.set(X0 + 5 * lt, 3.2 + 0.18 * Math.abs(Math.sin(lt * 8)), 8.4); D().bag.rotation.z = 0.06 * Math.sin(lt * 8); const j = D().jade; j.root.position.set(D().bag.position.x, -0.2 + 0.18 * Math.abs(Math.sin(lt * 8)), 8.0); j.root.rotation.y = Math.PI / 2; D().jadeFade(1); D().jadeHat.children.forEach((m) => (m.material.opacity = 1)); } },
    // the attic
    { t: [W('i', 0), W('with')], set: 'attic', cam: [[1.2, 6.4, 11.5], [0.8, 6.0, 10], [0, 3.2, 0], [0, 3.6, 0], 40],
      act(lt, t) { const a = S.attic, h = a.hero; h.root.position.set(0, 0, -1.6); h.setFace(lt > 0.6 ? 'shock' : 'flat'); a.lid.rotation.x = -1.9 * smooth(clamp01(lt / 0.5));
        const k = smooth(clamp01((lt - 0.4) / 0.8)); h.armL.rotation.x = h.armR.rotation.x = -0.6 - 0.7 * k; h.armL.rotation.z = -0.25; h.armR.rotation.z = 0.25; h.head.rotation.x = 0.2;
        a.cap.position.set(0, lerp(1.3, 4.0, k), lerp(0.9, 0.4, k)); a.cap.rotation.y = 0.3 * Math.sin(lt); } },
    { t: [W('with'), W('no')], set: 'attic', cam: [[0.3, 2.4, 7.6], [0.1, 2.2, 6.8], [0, 1.2, 2.1], [0, 1.2, 2.1], 36],
      act(lt, t) { const a = S.attic; a.lid.rotation.x = -1.9; a.hero.root.position.set(0, 0, -1.6); a.cap.position.set(0, 4.0, 0.4); } },
    // nothing happens
    { t: [W('no'), W('the', 5)], set: 'day', cam: [[60.4, 5.6, 16.5], [60.4, 5.5, 15.6], [60, 5.0, 8], [60, 5.0, 8], 36], dof: true, focusOn: () => D().hero.head,
      act(lt, t) { const h = D().hero; h.root.position.set(60, 0.3, 8.4); idle(h, t); h.setFace(t > W('nothing') ? 'flat' : 'determined');
        const tap = [W('no'), W('no', 1)].some((s) => t > s && t < s + 0.45) ? 1 : 0; if (tap) aimArm(h, -1, V(-0.4, 0.75, 0.4).normalize(), V(0.5, 0.6, 0.2).normalize()); } },
    { t: [W('the', 5), W('and', 3)], set: 'day', cam: [[31, 6.2, 27], [31, 6.0, 25], [31, 3.6, 3], [31, 3.8, 3], 42],
      act(lt, t) { kidsLine(t); fireOn(t, 1); D().jadeFade(0.75); D().kids.forEach((c, i) => laugh(c, t, i));
        const h = D().hero; h.root.position.set(31, 0.3, 8.6); h.root.rotation.y = Math.PI; h.setFace('flat'); idle(h, t);
        const m = D().mail; m.root.position.set(36.5, 0.3, 7.4); m.root.rotation.y = -0.5; laugh(m, t, 9); } },
    { t: [W('and', 3), W('then', 0)], set: 'day', cam: [[T.X.nb + 6, 5.2, 5], [T.X.nb + 5.6, 5.0, 4.2], [T.X.nb + 4.2, 3.6, -8], [T.X.nb + 4.2, 3.6, -8], 40],
      act(lt, t) { const m = D().mail; m.root.position.set(T.X.nb + 2.4, 0.3, -7.4); m.root.rotation.y = Math.PI / 2 - 0.4; m.setFace('determined'); idle(m, t);
        m.armL.rotation.x = -1.3 + 0.3 * Math.sin(t * 14); m.armR.rotation.x = -1.3 - 0.3 * Math.sin(t * 14);
        D().letters.forEach((l, i) => { const a = ((lt * 1.6 + i / 8) % 1); l.position.set(lerp(T.X.nb + 3.2, T.X.nb + 4.8, a), 4 + 2.2 * Math.sin(a * Math.PI), lerp(-7.0, -8.6, a)); l.rotation.set(a * 6, a * 4, 0); }); } },
    // midnight: the knock
    { t: [W('then', 0), W('gold')], set: 'night', cam: HERO_CU, act(lt, t) { const k = t > CUES.knock ? 'shock' : 'blinkDet'; heroWin(t, k); const c = N().cpt; c.glow.intensity = 0; OFF(c);
        N().hero.head.rotation.y = t > CUES.knock ? -0.35 : 0; } },
    { t: [W('gold'), W('captain')], set: 'night', cam: TWO, act(lt, t) { heroWin(t, 'shock'); const k = smooth(clamp01(lt / 1.2)); cptWin(t, CPT[0], 'smile', k); N().cpt.root.position.y += 4 * (1 - k); } },
    { t: [W('captain'), W('nice')], set: 'night', cam: [[-3.4, 1.4, 13.5], [-3.8, 1.2, 12.6], [-6.4, 6.0, 4.8], [-6.4, 6.6, 4.8], 40],
      act(lt, t) { heroWin(t, 'shock'); cptWin(t); } },
    // the offer
    { t: [W('nice'), W('my', 6)], set: 'night', cam: OTS(), act(lt, t) { heroWin(t, 'flat'); cptWin(t); N().cpt.root.rotation.y = -0.2; } },
    { t: [W('my', 6), W('he', 1)], set: 'night', cam: HERO_CU, act(lt, t) { heroWin(t, 'flat'); N().hero.head.rotation.x = t > W('he\'s') ? 0.25 : 0; } },
    { t: [W('he', 1), W('every')], set: 'night', cam: OTS(0.3), act(lt, t) { heroWin(t, 'flat'); cptWin(t, CPT[0], 'smug'); N().cpt.armR.rotation.x = -1.4 * smooth(clamp01((t - W('trade')) / 0.4)); N().cpt.root.rotation.y = -0.2; } },
    { t: [W('every'), W('i', 2)], set: 'night', cam: [[-2, 22, 36], [-2, 21, 33], [-3, 3, -14], [-3, 3, -16], 48], act(lt, t) { heroWin(t); cptWin(t); } },
    { t: [W('i', 2), W('he', 2)], set: 'night', cam: HERO_CU, act(lt, t) { heroWin(t, t > W('no', 2) ? 'determined' : 'flat'); } },
    // the grab
    { t: [W('he', 2), W('he', 3)], set: 'night', cam: OTS(), act(lt, t) { heroWin(t, 'flat'); cptWin(t, CPT[0], t > W('smiling') ? 'determined' : 'smug'); N().cpt.root.rotation.y = -0.2; } },
    { t: [W('he', 3), W('every', 1)], set: 'night', cam: [[-1.2, 5.8, 17], [-1.8, 5.7, 15.8], [-7.8, 5.0, 7], [-8.0, 5.0, 7], 36],
      act(lt, t) { heroWin(t, t > W('touched') ? 'shock' : 'determined'); const k = smooth(clamp01(lt / 1.2)); cptWin(t, lerp(CPT[0], -7.4, k), 'determined', 1, lerp(CPT[1], 6.0, k)); const c = N().cpt; c.armR.rotation.x = -1.85 * k; c.armR.rotation.z = 0.25 * k; } },
    // the blackout
    { t: [W('every', 1), W('every', 5)], set: 'night', cam: WIDE, act(lt, t) { const on = blackout(t); townPower(N(), on); heroWin(t, 'shock'); cptWin(t, -7.4, 'shock', t > W('out') ? 0 : 1, 6.0);
        if (t > W('out')) { N().hemi.intensity = 0.35; N().key.intensity = 0.25; } } },
    { t: [W('every', 5), W('my', 10)], set: 'night', cam: [[-1, 26, 44], [-1, 30, 52], [-3, 2, -14], [-3, 2, -14], 50],
      act(lt, t) { townPower(N(), 0); N().hemi.intensity = 0.3; N().key.intensity = 0.2; heroWin(t, 'shock'); cptWin(t, -7.4, 'shock', 0, 6.0); N().cap(t > W('one', 1) ? 1 : 0); } },
    { t: [W('my', 10), W('captain', 1)], set: 'night', cam: [[-4.6, 5.1, 9.3], [-5.0, 5.0, 9.0], [-8.95, 5.0, 8], [-8.95, 5.0, 8], 32],
      act(lt, t) { townPower(N(), 0); N().hemi.intensity = 0.3; N().key.intensity = 0.2; heroWin(t, 'shock'); OFF(N().cpt); N().cap(1 + 0.15 * Math.sin(t * 6)); } },
    { t: [W('captain', 1), W('your', 3)], set: 'night', cam: [[-1.2, 5.8, 17], [-1.4, 5.8, 16], [-7.6, 5.0, 6.8], [-7.2, 5.0, 6.4], 38],
      act(lt, t) { townPower(N(), 0); N().hemi.intensity = 0.3; N().key.intensity = 0.2; heroWin(t, 'determined'); N().cap(1);
        const k = smooth(clamp01(lt / 0.35)); cptWin(t, lerp(-7.4, -5.8, k), 'shock', 0, lerp(6.0, 4.0, k)); const c = N().cpt; c.armR.rotation.x = lerp(-1.85, -0.4, k); c.armL.rotation.x = -0.9 * k; } },
    { t: [W('your', 3), W('then', 1)], set: 'night', cam: [[-6.9, 6.2, 10.6], [-6.8, 6.1, 9.9], [-5.8, 6.0, 4.0], [-5.8, 6.0, 4.0], 30],
      act(lt, t) { townPower(N(), 0); N().hemi.intensity = 0.3; N().key.intensity = 0.2; heroWin(t, 'determined'); N().cap(1); cptWin(t, -5.8, 'determined', 0, 4.0); N().cpt.root.rotation.y = -0.2; } },
    { t: [W('then', 1), W('and', 5)], set: 'night', cam: [[4, 4, 20], [4, 5, 19], [-6, 8, 6], [-5, 14, 4], 44],
      act(lt, t) { townPower(N(), 0); N().hemi.intensity = 0.3; N().key.intensity = 0.2; heroWin(t, 'determined'); N().cap(1);
        const k = smooth(clamp01(lt / 1.1)), c = N().cpt; float(c, lerp(-5.8, 30, k * k), lerp(0.9, 40, k), lerp(4, -30, k * k), -Math.PI / 2 + 2.2 * k, t); c.setGlow(0.15, t);
        N().trail.forEach((m, i) => { const kk = Math.max(0, k - i * 0.03); m.visible = kk > 0.02; m.position.set(lerp(-5.8, 30, kk * kk), lerp(0.9, 40, kk) + 3, lerp(4, -30, kk * kk)); m.material = N().candle; }); } },
    // the town wakes up powerless
    { t: [W('and', 5), 999], set: 'night', cam: [[-2, 9, 30], [-1, 14, 38], [-2, 3.6, -8], [-2, 3.0, -10], 46],
      act(lt, t) { townPower(N(), 0); N().hemi.intensity = 0.4; N().key.intensity = 0.3; heroWin(t, 'flat'); N().cap(1);
        N().candles.forEach((w, i) => { if (t > W('and', 5) + 0.3 + i * 0.25) w.m.material = N().candle; });
        N().crowd.slice(0, 12).forEach((c, i) => { const side = i % 2 ? 1 : -1, z = -8.5 - 7.5 * Math.floor(i / 2) + (side < 0 ? 3 : 0), out = smooth(clamp01((t - W('and', 5) - 0.6 - i * 0.2) / 0.8));
          c.root.position.set(side * lerp(9.6, 7.6, out), 0, z); c.root.rotation.y = -side * Math.PI / 2; c.setFace(i % 3 ? 'shock' : 'flat'); c.head.rotation.x = -0.35; idle(c, t, i); }); } },
  ];
}
const X0 = 88; // the backpack's walk, past the office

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
  if (sh.cover) tag('PART 1/3', 300, '#F8F30C');
  const last = CUES.words[CUES.words.length - 1].e;
  if (t > last + 0.3) { tag('PART 2/3', 860, '#F8F30C'); tag('COMING NEXT', 990, '#FCFFFF', 64); }
  else drawCaption(t);
}
function box(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function tag(txt, y, col, size = 96) {
  ctx.font = `900 ${size}px "Segoe UI Black", "Segoe UI", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width; ctx.fillStyle = '#141619'; box(540 - w / 2 - 34, y - size * 0.7, w + 68, size * 1.4, 18);
  ctx.fillStyle = col; ctx.fillText(txt, 540, y + 4);
}
// captions: one word at a time, solid box at 69 % height; key nouns in yellow
const KEY = new Set(['hat', 'hats', 'cap', 'power', 'powers', 'comet', 'captain', 'gold', 'helmet', 'red', 'glowing', 'invisible', 'milo', 'dad', 'father']);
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
  await document.fonts.load('700 54px "Segoe UI"'); await document.fonts.load('900 64px "Segoe UI Black"');
  const out = document.getElementById('c'); ctx = out.getContext('2d');
  const glc = document.createElement('canvas'); glc.width = W_; glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false); glr.toneMapping = THREE.ACESFilmicToneMapping; glr.toneMappingExposure = 1.2; glr.outputColorSpace = THREE.SRGBColorSpace;
  glr.shadowMap.enabled = true; glr.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(42, W_ / H, 0.1, 600);
  const room = buildBedroom({ counterWord: 'HATS', poster: [['CAPTAIN', 80, COL.red, 70], ['COMET', 100, '#1D79D9', 170], ['FAN CLUB', 52, '#222', 245]] });
  S = { night: buildNight(), day: buildDay(), attic: buildAttic(), room };
  cueHelpers(); SHOTS = buildShots();
  composer = new EffectComposer(glr); composer.setSize(W_, H);
  renderPass = new RenderPass(S.night.scene, camera); composer.addPass(renderPass);
  bokeh = new BokehPass(S.night.scene, camera, { focus: 6, aperture: 0.0025, maxblur: 0.008 }); composer.addPass(bokeh);
  composer.addPass(new OutputPass());
  window.__film.frameCount = Math.round(CUES.duration * FPS);
  window.__film.renderFrame = renderFrame;
}
window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
