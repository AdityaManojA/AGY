// The Blindfold v2 (slug: aw-blindfold): Gojo at the station. "Would you lose?" "Nah, I'd win." Eye reveal, domain, 0.2 s, dropped mochi.
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import {
  THREE, W_, H, FPS, clamp01, smooth, lerp, lerp3, idle, rbox, avatar, gradientBg, canvasTex, resetPose,
} from '../party-town/lib.js';
import * as T from '../push-town/street.js';
import { makeGojo } from './gojo.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = './films/aw-blindfold/';
const OFF = (c) => c.root.position.set(0, -200, 0);
const GZ = -6; // Gojo's spot in front of the station
const HEAD = 4.62 * 1.15; // Gojo's face centre height

let CUES, F;
function cueHelpers() {
  const norm = CUES.words.map((w) => w.w.replace(/[.,?!'"]/g, '').toLowerCase());
  F = (phrase) => {
    const p = phrase.split(' ');
    for (let i = 0; i + p.length <= norm.length; i++) if (p.every((w, k) => norm[i + k] === w)) return CUES.words[i].s;
    throw new Error('no cue ' + phrase);
  };
}

// ---------- builders ----------
function addBlockHair(c, col) {
  const hair = rbox(1.06, 0.28, 1.06, col, { radius: 0.05 }); hair.position.set(0, 1.16, 0); c.head.add(hair);
  const back = rbox(1.04, 0.52, 0.24, col, { radius: 0.04 }); back.position.set(0, 0.85, -0.42); c.head.add(back);
}
function makeStudent(i) {
  const c = avatar({ shirt: '#1E2742', pants: '#161C30', shoe: '#0E1018', stripe: '#F8C34A' });
  addBlockHair(c, ['#1a1c22', '#6B4423', '#C98B4F', '#8A2E3B', '#3E5C76', '#22262E', '#5B3A29', '#2C2C34'][i % 8]);
  return c;
}
function makeTeacher(i) { return avatar({ shirt: ['#4A505C', '#6B4A3A'][i], pants: '#2A2E36', shoe: '#141619', extra: i ? 'glasses' : 'stache' }); }
function makeCurse(scale) {
  const c = avatar({ shirt: '#5A5470', pants: '#4A4560', shoe: '#2E2A3C' });
  c.baseScale = scale; c.setFace('shout');
  for (const [x, y] of [[0, 0.95], [-0.27, 0.74], [0.27, 0.74]]) {
    const e = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color('#D35BFF').multiplyScalar(1.6), toneMapped: false }));
    e.position.set(x, y, 0.51); c.head.add(e);
  }
  for (const sx of [-1, 1]) { const h = rbox(0.18, 0.6, 0.18, '#2E2A3C'); h.position.set(sx * 0.38, 1.35, 0); h.rotation.z = -sx * 0.35; c.head.add(h); }
  return c;
}
const mochi = () => { const m = rbox(0.55, 0.42, 0.55, '#FBE7EE', { radius: 0.2 }); const d = rbox(0.2, 0.08, 0.2, '#7BC67E', { radius: 0.04 }); d.position.y = 0.24; m.add(d); return m; };

function walkCycle(c, ph) { // simple run: legs and straight arms swing opposite, small bounce
  const a = Math.sin(ph) * 0.7;
  c.legL.rotation.x = a; c.legR.rotation.x = -a; c.armL.rotation.x = -a * 1.1; c.armR.rotation.x = a * 1.1;
  c.pelvis.position.y = 2 + 0.25 * Math.abs(Math.cos(ph)); c.torso.rotation.x = 0.18;
}

// ---------- sets ----------
let S;
function buildCitySet() {
  const s = T.buildTown();
  s.nightBg = gradientBg('#03050C', '#16213F');
  for (const x of [-14, -4, 6]) { const pl = new THREE.PointLight('#9EC9FF', 40, 34, 1.3); pl.position.set(x, 9, -4); s.scene.add(pl); }
  const rim = new THREE.PointLight('#4FC3FF', 30, 30, 1.2); rim.position.set(-6, 7, -14); s.scene.add(rim);
  s.scene.children.forEach((o) => { if (o.position.z < -12 && Math.abs(o.position.x) < 20) o.visible = false; });
  const station = rbox(30, 8, 12, '#2B3242'); station.position.set(0, 4, -21); s.scene.add(station);
  const door = rbox(7, 4.6, 0.4, '#0D111C'); door.position.set(0, 2.3, -14.9); s.scene.add(door);
  for (const x of [-11, -6, 6, 11]) { const p = rbox(1.0, 8, 1.0, '#1D2331'); p.position.set(x, 4, -14.6); s.scene.add(p); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.4), new THREE.MeshBasicMaterial({ map: canvasTex(512, 160, (g) => {
    g.fillStyle = '#0B0D12'; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#7FD8FF'; g.lineWidth = 8; g.strokeRect(6, 6, 500, 148);
    g.fillStyle = '#BDEBFF'; g.font = '900 84px "Segoe UI Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STATION', 256, 84);
  }) }));
  sign.position.set(0, 6.4, -14.75); s.scene.add(sign);
  s.gojo = makeGojo(); s.scene.add(s.gojo.root);
  s.hand = mochi(); s.gojo.armR.add(s.hand); s.hand.position.set(0, -2.05, 0.35);
  s.floorMochi = mochi(); s.scene.add(s.floorMochi);
  s.kenji = makeStudent(0); s.scene.add(s.kenji.root);
  s.crowd = Array.from({ length: 7 }, (_, i) => { const c = makeStudent(i + 1); s.scene.add(c.root); return c; });
  s.teachers = [0, 1].map((i) => { const c = makeTeacher(i); s.scene.add(c.root); return c; });
  s.curse = makeCurse(7); s.scene.add(s.curse.root);
  return s;
}
function buildVoidSet() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#000004');
  scene.add(new THREE.HemisphereLight('#B9D9FF', '#05060C', 1.4));
  const key = new THREE.DirectionalLight('#FFFFFF', 2.2); key.position.set(4, 8, 10); scene.add(key);
  const N = 2400, pos = new Float32Array(N * 3), rnd = (k) => { const x = Math.sin(k * 127.1) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < N; i++) { const a = rnd(i) * Math.PI * 2, r = 6 + rnd(i + 0.5) * 60; pos.set([Math.cos(a) * r, Math.sin(a) * r + 6, -rnd(i + 0.7) * 160], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color('#CFEFFF').multiplyScalar(1.3), size: 0.35, toneMapped: false }));
  scene.add(stars);
  const ring = new THREE.Mesh(new THREE.RingGeometry(10, 10.4, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color('#7FE0FF').multiplyScalar(1.5), transparent: true, toneMapped: false, side: THREE.DoubleSide }));
  ring.position.set(0, 6, -20); scene.add(ring);
  const gojo = makeGojo(); scene.add(gojo.root);
  const curse = makeCurse(1.8); scene.add(curse.root);
  const bits = Array.from({ length: 26 }, (_, i) => { const b = rbox(0.7, 0.7, 0.7, i % 2 ? '#5A5470' : '#4A4560'); scene.add(b); return b; });
  return { scene, stars, ring, gojo, curse, bits };
}

// ---------- reset ----------
function resetC(c, face) { resetPose(c); c.root.visible = true; c.root.scale.setScalar(c.baseScale ?? 1); c.setFace(face); OFF(c); }
function resetAll() {
  const ct = S.city;
  T.resetTown(ct); ct.gymmers.forEach(OFF);
  ct.scene.background = ct.nightBg; ct.hemi.intensity = 0.45; ct.key.intensity = 0.7; ct.key.color.set('#9FB4FF');
  resetC(ct.gojo, 'smirk'); ct.gojo.mode('fold'); ct.hand.visible = false;
  ct.floorMochi.position.set(0, -200, 0); ct.floorMochi.rotation.set(0, 0, 0);
  resetC(ct.kenji, 'shock'); ct.crowd.forEach((c) => resetC(c, 'shock')); ct.teachers.forEach((c) => resetC(c, 'shout'));
  resetC(ct.curse, 'shout');
  const v = S.void; resetC(v.gojo, 'eyesFlat'); v.gojo.mode('eyes', 1); resetC(v.curse, 'shock'); v.bits.forEach((b) => b.position.set(0, -200, 0));
}
const put = (c, x, z, yaw = 0) => { c.root.position.set(x, 0, z); c.root.rotation.set(0, yaw, 0); };

// crowd standing in a loose arc behind Gojo, facing the camera (+z)
const SPOTS = [[-5, -9], [-2.6, -10.5], [2.4, -10], [5, -8.6], [-7.5, -11.5], [7.2, -11.2], [0.2, -12.4]];
function crowdIdle(ct, t, face = 'smile') { ct.crowd.forEach((c, i) => { put(c, SPOTS[i][0], SPOTS[i][1]); idle(c, t, i); c.setFace(face); }); }
function curseAt(ct, rise, lean, t) { // giant curse behind the station
  const c = ct.curse; c.root.position.set(0, lerp(-60, 0, rise), -25); c.root.rotation.set(lean, 0, 0);
  idle(c, t, 3); c.armL.rotation.z = 0.5 + 0.1 * Math.sin(t * 2); c.armR.rotation.z = -0.5 - 0.1 * Math.sin(t * 2);
}
// Gojo's right hand up at the blindfold: 0 = down, 1 = fingers on the band
function handToFace(g, k) { g.armR.rotation.x = lerp(0, -2.75, k); g.armR.rotation.z = lerp(-0.06, 0.55, k); }

// ---------- shots ----------
function buildShots() {
  const ct = () => S.city, vd = () => S.void;
  const lose = CUES.lose, nah = CUES.nah, glint = CUES.glint, dom = CUES.domain, flash = CUES.flash;
  const last = CUES.words[CUES.words.length - 1].e;
  const SEC2 = CUES.words.find((w) => w.s > flash && w.w.startsWith('seconds')).s; // the second "seconds"
  return [
    { // 1. hook: Gojo in the middle of the dark station, crowd behind; slow push
      t: [0, F('he wears')], cover: true,
      cam: [[0, 6.2, 18], [0, 5.8, 10.5], [0, 4.8, GZ], [0, 5.2, GZ], 44],
      act(lt, t) { const g = ct().gojo; put(g, 0, GZ); idle(g, t); crowdIdle(ct(), t, 'smile'); },
    },
    { // 2. close on the blindfold; a student waves a hand in front of it; Gojo catches it on "see"
      t: [F('he wears'), F('because when')],
      cam: [[-3.6, HEAD + 0.6, GZ + 8.4], [-3.0, HEAD + 0.4, GZ + 7.4], [0.8, HEAD - 0.9, GZ], [0.8, HEAD - 0.9, GZ], 40],
      act(lt, t) {
        const c = ct(), g = c.gojo; put(g, 0, GZ); idle(g, t);
        put(c.kenji, 2.6, GZ + 2.2, -2.3); c.kenji.setFace('grin');
        const caught = t > F('see');
        c.kenji.armR.rotation.x = -1.55; c.kenji.armR.rotation.z = caught ? 0.05 : 0.35 * Math.sin(t * 14);
        g.armL.rotation.x = caught ? lerp(0, -1.5, clamp01((t - F('see')) / 0.12)) : 0; g.armL.rotation.z = caught ? -0.45 : 0.06;
        if (caught) c.kenji.setFace('shock');
      },
    },
    { // 3. "fights end in point two seconds": medium, with a 6-frame flash of the eyes on "off"
      t: [F('because when'), F('yesterday')],
      camf(t) {
        const k = t - F('off');
        if (k > 0 && k < 0.22) return [[0, HEAD + 0.05, GZ + 4.6], [0, HEAD, GZ], 30];
        return [[lerp(-2.5, -1.6, smooth(clamp01((t - F('because when')) / 3))), 6.0, GZ + 9], [0, 4.6, GZ], 38];
      },
      act(lt, t) {
        const g = ct().gojo; put(g, 0, GZ); idle(g, t); crowdIdle(ct(), t, 'smile');
        const k = t - F('off'); if (k > 0 && k < 0.22) { g.mode('eyes', 1, 1); g.setFace('eyesSmirk'); }
      },
    },
    { // 4. the giant curse rises behind the station
      t: [F('yesterday'), F('everyone ran')],
      cam: [[0, 9, 32], [0, 10, 27], [0, 12, -18], [0, 20, -22], 62],
      act(lt, t) {
        const c = ct(), rise = smooth(clamp01((t - F('biggest')) / 2.4)); curseAt(c, rise, 0, t);
        put(c.gojo, 0, GZ); idle(c.gojo, t); crowdIdle(c, t, rise > 0.3 ? 'shock' : 'smile');
        c.crowd.forEach((m, i) => { if (rise > 0.3) { m.armL.rotation.x = -2.6; m.armR.rotation.x = -2.6 + 0.2 * Math.sin(t * 9 + i); } });
      },
    },
    { // 5. everyone runs past the camera; Gojo eats a mochi, unbothered
      t: [F('everyone ran'), lose - 0.25],
      cam: [[9, 9.5, GZ + 11], [8, 9, GZ + 10], [0, 4.4, GZ], [0, 4.6, GZ], 44],
      act(lt, t) {
        const c = ct(), g = c.gojo; curseAt(c, 1, 0, t); put(g, 0, GZ); idle(g, t);
        c.hand.visible = true; const bite = 0.5 + 0.5 * Math.sin(t * 3.2); g.armR.rotation.x = lerp(-1.7, -2.2, bite); g.armR.rotation.z = 0.25;
        c.crowd.forEach((m, i) => {
          const k = t - (F('everyone ran') - 0.4 + (i % 4) * 0.25);
          if (k < 0) { put(m, SPOTS[i][0], SPOTS[i][1]); return; }
          put(m, SPOTS[i][0] * 0.9, SPOTS[i][1] + k * 9); walkCycle(m, k * 18, 1.2); m.setFace('shock');
        });
        c.teachers.forEach((m, j) => {
          const k = t - (F('even') - 0.2); if (k < 0) return;
          put(m, [-3.2, 3.4][j], -12 + k * 9); walkCycle(m, k * 18, 1.2); m.setFace('shout');
        });
      },
    },
    { // 6. the curse leans down over him: "But would you lose?"
      t: [lose - 0.25, nah - 0.1],
      cam: [[2.4, 2.2, GZ + 5.5], [2.0, 2.0, GZ + 4.8], [0, 18, -20], [0, 22, -20], 64],
      act(lt, t) { const c = ct(); curseAt(c, 1, lerp(0.05, 0.42, smooth(clamp01(lt / 1.0))), t); put(c.gojo, 0, GZ); idle(c.gojo, t); },
    },
    { // 7. "Nah, I'd win.": smirk under the blindfold
      t: [nah - 0.1, F('then he pulled')],
      cam: [[1.1, HEAD + 0.1, GZ + 5.6], [0.8, HEAD + 0.05, GZ + 4.8], [0, HEAD - 0.1, GZ], [0, HEAD - 0.1, GZ], 32],
      act(lt, t) { const c = ct(), g = c.gojo; curseAt(c, 1, 0.42, t); put(g, 0, GZ); idle(g, t); g.setFace(t > nah + 0.9 ? 'grin' : 'smirk'); },
    },
    { // 8. he pulls it down: fingers hook the band, it drops, the hair falls into bangs (eyes dim)
      t: [F('then he pulled'), glint],
      cam: [[0, HEAD + 0.2, GZ + 6.2], [0, HEAD + 0.1, GZ + 5.0], [0, HEAD - 0.3, GZ], [0, HEAD - 0.1, GZ], 34],
      act(lt, t) {
        const c = ct(), g = c.gojo; curseAt(c, 1, 0.42, t); put(g, 0, GZ); idle(g, t); g.head.rotation.x = 0.18;
        const off = F('down') + 0.15;
        handToFace(g, t < off ? smooth(clamp01(lt / 0.6)) : 1 - smooth(clamp01((t - off) / 0.5)));
        if (t > off) { g.mode('eyes', 0.05, 0); g.setFace('eyesFlat'); }
      },
    },
    { // 9. extreme close-up: the eyes open, glow and glint (in silence)
      t: [glint, dom + 0.9],
      camf(t) { const k = smooth(clamp01((t - glint) / 1.6)); return [[0, HEAD + 0.08, GZ + lerp(4.6, 3.9, k)], [0, HEAD + 0.08, GZ], 30]; },
      act(lt, t) {
        const c = ct(), g = c.gojo; put(g, 0, GZ); idle(g, t); g.head.rotation.set(0, 0, 0);
        g.mode('eyes', smooth(clamp01(lt / 0.35)), Math.exp(-Math.max(0, lt - 0.15) * 2.2) * smooth(clamp01(lt / 0.15))); g.setFace('eyesFlat');
      },
    },
    { // 10. "Domain expansion": hand sign, slow orbit, white flash on the impact
      t: [dom + 0.9, flash],
      camf(t) { const a = lerp(-0.5, 0.4, smooth(clamp01((t - dom - 0.9) / (flash - dom - 0.9)))); return [[Math.sin(a) * 12, 6.2, GZ + Math.cos(a) * 12], [0, 4.6, GZ], 40]; },
      act(lt, t) {
        const c = ct(), g = c.gojo; curseAt(c, 1, 0.3, t); put(g, 0, GZ); idle(g, t); g.mode('eyes', 1, 0); g.setFace('eyesSmirk');
        const k = smooth(clamp01(lt / 0.4)); g.armR.rotation.x = -1.35 * k; g.armR.rotation.z = 0.55 * k; // fingers crossed in front of the chest
        c.scene.background = new THREE.Color().lerpColors(new THREE.Color('#03050C'), new THREE.Color('#0B2A55'), clamp01(lt / 3));
      },
    },
    { // 11. inside the void: stars stream, the curse freezes, then crumbles on "seconds"
      t: [flash, F('when the dust')], set: 'void',
      camf(t) { const k = smooth(clamp01((t - flash) / 3)); return [[lerp(6, 4, k), 5.5, lerp(12, 10, k)], [-1, 4.5, -2], 46]; },
      act(lt, t) {
        const v = vd(); v.stars.position.z = (lt * 40) % 80; v.ring.scale.setScalar(1 + lt * 0.4); v.ring.material.opacity = Math.max(0, 1 - lt * 0.5);
        put(v.gojo, 2.5, 2, -0.5); idle(v.gojo, t);
        const crumble = clamp01((t - SEC2) / 1.2);
        put(v.curse, -3.5, -3, 0.5); v.curse.root.rotation.z = 0.12 * Math.sin(t * 40) * (1 - crumble); v.curse.root.scale.setScalar(1.8 * (1 - smooth(crumble)) + 0.001);
        v.bits.forEach((b, i) => {
          if (crumble <= 0) return; const a = i * 2.39;
          b.position.set(-4 + Math.cos(a) * crumble * (4 + i % 5), 8 + Math.sin(a * 1.3) * 3 * crumble - crumble * crumble * 6, -4 + Math.sin(a) * crumble * 4);
          b.rotation.set(crumble * i, crumble * 2, 0);
        });
      },
    },
    { // 12. the dust cleared: blindfold back on, he stares at the floor
      t: [F('when the dust'), F('he dropped')],
      cam: [[3.2, 6.4, GZ + 10], [2.6, 6.0, GZ + 8.4], [0, 4.4, GZ], [0, 4.2, GZ], 40],
      act(lt, t) {
        const c = ct(), g = c.gojo; put(g, 0, GZ); idle(g, t); g.head.rotation.x = 0.45; g.setFace('flat');
        c.floorMochi.position.set(0.9, 0.21, GZ + 1.6); c.floorMochi.rotation.y = 0.4;
        crowdIdle(c, t, 'shock'); c.crowd.forEach((m, i) => { m.root.position.z = SPOTS[i][1] - 6 + 4 * smooth(clamp01((t - F('when the dust') - 0.4 - i * 0.15) / 1.5)); });
      },
    },
    { // 13. close on the dropped mochi; THE END after the last word
      t: [F('he dropped'), last + 5],
      cam: [[1.6, 1.3, GZ + 4.6], [1.3, 1.1, GZ + 3.9], [0.9, 0.5, GZ + 1.6], [0.9, 0.4, GZ + 1.6], 40],
      act(lt, t) {
        const c = ct(), g = c.gojo; put(g, 0, GZ); idle(g, t); g.head.rotation.x = 0.45; g.setFace('flat');
        c.floorMochi.position.set(0.9, 0.21, GZ + 1.6); c.floorMochi.rotation.y = 0.4;
      },
    },
  ];
}

// ---------- render ----------
let glr, ctx, composer, renderPass, camera, SHOTS;
function shotAt(t) { return SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) || SHOTS[SHOTS.length - 1]; }
function setState(t, sh) {
  const lt = t - sh.t[0], dur = Math.max(0.01, Math.min(sh.t[1], CUES.duration) - sh.t[0]), k = smooth(clamp01(lt / dur));
  resetAll(); sh.act(lt, t);
  let p, look, fov;
  if (sh.camf) [p, look, fov] = sh.camf(t);
  else { const [from, to, lf, lt2, f] = sh.cam; p = lerp3(from, to, k); look = lerp3(lf, lt2, k); fov = f; }
  if ((sh.set || 'city') === 'city') T.sunAt(S.city, look);
  camera.fov = fov; camera.position.set(...p); camera.lookAt(...look); camera.updateProjectionMatrix();
  renderPass.scene = S[sh.set || 'city'].scene; renderPass.camera = camera;
}
function renderFrame(i) {
  const t = i / FPS, last = CUES.words[CUES.words.length - 1].e;
  if (t > last + 0.6) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W_, H); tag('THE END', 900, '#F8F30C'); return; }
  const sh = shotAt(t); setState(t, sh); composer.render(); ctx.drawImage(glr.domElement, 0, 0);
  if (t > CUES.domain + 0.9 && t < CUES.flash) speedLines(t);
  const fk = Math.exp(-Math.abs(t - CUES.flash) * 9); // white flash on the domain impact
  if (fk > 0.02) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, fk * 1.2).toFixed(3)})`; ctx.fillRect(0, 0, W_, H); }
  if (sh.cover) tag('THE BLINDFOLD', 300, '#F8F30C');
  drawCaption(t);
}
function speedLines(t) { // anime radial lines while the domain charges
  ctx.save(); ctx.strokeStyle = 'rgba(200,240,255,0.35)'; ctx.lineWidth = 4;
  for (let i = 0; i < 48; i++) { const a = i * 0.7 + Math.floor(t * 24) * 1.3, r0 = 420 + (i * 37) % 200; ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * r0, 960 + Math.sin(a) * r0); ctx.lineTo(540 + Math.cos(a) * 1400, 960 + Math.sin(a) * 1400); ctx.stroke(); }
  ctx.restore();
}
function box(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function tag(txt, y, col, size = 96) {
  ctx.font = `900 ${size}px "Segoe UI Black", "Segoe UI", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width; ctx.fillStyle = '#141619'; box(540 - w / 2 - 34, y - size * 0.7, w + 68, size * 1.4, 18); ctx.fillStyle = col; ctx.fillText(txt, 540, y + 4);
}
const KEY = new Set(['gojo', 'blindfold', 'curse', 'lose', 'nah', 'win', 'domain', 'expansion', 'point', 'two', 'seconds', 'mochi']);
function drawCaption(t) {
  const ws = CUES.words; let i = -1;
  for (let j = 0; j < ws.length; j++) if (ws[j].s <= t) i = j;
  if (i < 0 || t > ws[i].e + 0.5) return;
  const w = ws[i].w.replace(/[.,?!"]/g, ''), key = KEY.has(w.toLowerCase().replace(/'.*/, '')), sc = 1 + 0.12 * Math.exp(-(t - ws[i].s) * 22);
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
  glr.setSize(W_, H, false); glr.toneMapping = THREE.ACESFilmicToneMapping; glr.toneMappingExposure = 1.2; glr.outputColorSpace = THREE.SRGBColorSpace;
  glr.shadowMap.enabled = true; glr.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(42, W_ / H, 0.1, 600);
  S = { city: buildCitySet(), void: buildVoidSet() };
  cueHelpers(); SHOTS = buildShots();
  composer = new EffectComposer(glr); composer.setSize(W_, H);
  renderPass = new RenderPass(S.city.scene, camera); composer.addPass(renderPass);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W_, H), 0.6, 0.3, 1.35)); // threshold > 1: only HDR glows (eyes, stars, curse eyes) bloom
  composer.addPass(new OutputPass());
  window.__film.frameCount = Math.round(CUES.duration * FPS); window.__film.renderFrame = renderFrame;
}
window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
