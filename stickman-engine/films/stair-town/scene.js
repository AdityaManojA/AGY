// Stair Town (episode 5): "In this town, everybody takes the elevator. Except me." Same blocky look as Party Town.
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import { THREE, W_, H, FPS, COL, clamp01, smooth, lerp, lerp3, idle, buildBedroom } from '../party-town/lib.js';
import { aimArm } from '../party-town/sets/club.js';
import * as T from './tower.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = './films/stair-town/';
const { FH, TR, ROOF, SHAFT, floorP } = T;
const NORMAL = [0, 0.215, 0.4, 0.97, 1.18, 1.37], FINALE = [...NORMAL, 1.765, 1.89, 2.035, 2.155];
const PRE = 0.03; // the chant clip starts 30 ms before its first huss
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- cues ----------
let CUES, W, ONSETS;
function cueHelpers() {
  const norm = CUES.words.map((w) => w.w.replace(/[.,?!"]/g, '').toLowerCase());
  const idx = (word, n) => { let c = -1; for (let i = 0; i < norm.length; i++) if (norm[i] === word && ++c === n) return i; throw new Error('no cue ' + word + ' ' + n); };
  W = (word, n = 0) => CUES.words[idx(word, n)].s;
  ONSETS = CUES.chants.map((c, i) => (i === 3 ? FINALE : NORMAL).map((o) => c + PRE + o));
}
const C = (i) => CUES.chants[i];

// ---------- shorthands ----------
let S; const K = () => S.tower;
const hero = () => K().hero;
function place(c, x, y, z, yaw = 0) { c.root.position.set(x, y, z); c.root.rotation.y = yaw; }
const stepsDone = (t, ons, dur = 0.16) => ons.reduce((a, o) => a + smooth(clamp01((t - o) / dur)), 0);
function bent(h) { // hands on knees, catching breath
  h.torso.rotation.x = 0.55; h.head.rotation.x = -0.45;
  aimArm(h, 1, V(0.15, -1, 0.35).normalize(), V(0.05, -1, 0.1).normalize()); aimArm(h, -1, V(-0.15, -1, 0.35).normalize(), V(-0.05, -1, 0.1).normalize());
}
function standArms(h) { aimArm(h, 1, V(0.06, -1, 0.04).normalize(), V(0.02, -1, 0.15).normalize()); aimArm(h, -1, V(-0.06, -1, 0.04).normalize(), V(-0.02, -1, 0.15).normalize()); }
function breathe(c, t, fast = 0) { c.torso.scale.y = 1 + (0.012 + 0.03 * fast) * Math.sin(t * Math.PI * (1 + 5 * fast)); }
// side-on tracking camera on the hero (dx: camera offset along x, side: -1 shoots from the left)
const track = (dx = 1.6, dist = 16, up = 4.0, fov = 44, ly = 3.4) => function (t) { const p = hero().root.position; return [[p.x + dx, p.y + up, p.z + dist], [p.x + dx * 0.3, p.y + ly, p.z], fov]; };

// hero runs up the stairs one tread per huss
function chantRun(P0, ons, carry, t) {
  const n = stepsDone(t, ons); T.heroStairs(K(), P0 + TR * n, Math.PI * (n + 0.5), { carry });
  hero().setFace(ons.some((o) => t >= o && t < o + 0.18) ? 'shout' : 'determined'); T.huffs(K(), hero(), t, ons);
}

// ---------- the lobby queue (frame 0 and the loop) ----------
const QX = SHAFT.x;
function lobbyQueue(t, lt) {
  const set = K(), car = set.car; const close = smooth(clamp01((lt - 1.55) / 0.45)); T.setCar(car, 0, 1 - close);
  T.CAR_SPOTS.slice(2).forEach(([x, z], i) => { const c = set.riders[2 + i]; place(c, QX + x, 0.3, z); breathe(c, t + i); c.setFace(close > 0.6 ? 'shock' : 'flat'); c.head.rotation.z = 0.08 * Math.sin(t * 2 + i); });
  [0, 1].forEach((i) => { // the last two squeeze in, walking backwards' worth of turn at the end
    const c = set.riders[i], [x, z] = T.CAR_SPOTS[i], k = clamp01(lt / 1.2), kk = smooth(k);
    const sx = QX + (i ? 2.6 : -2.6), sz = 8 + i * 3.4; place(c, lerp(sx, QX + x, kk), lerp(0, 0.3, smooth(clamp01((k - 0.6) / 0.3))), lerp(sz, z, kk), Math.PI * (1 - smooth(clamp01((lt - 1.0) / 0.4))));
    if (k < 1) T.walkSimple(c, lt * 10 + i * 2); c.setFace(close > 0.6 ? 'shock' : 'smile');
  });
  set.riders.slice(6).forEach((c, i) => { // the queue shuffles up behind them
    const z = 11 + i * 3.4 - 3.4 * smooth(clamp01((lt - 0.2 - i * 0.08) / 1.0)), x = QX + (i % 2 ? 1.2 : -1.2);
    place(c, x, 0, z, Math.PI); if (lt > 0.2 + i * 0.08 && lt < 1.2 + i * 0.08) T.walkSimple(c, lt * 9 + i, 0.35); else breathe(c, t + i); c.setFace('flat');
  });
}
const CAM1 = [[9.0, 6.0, 40], [11.0, 7.6, 36], [13.5, 4.6, 2], [13.0, 5.4, 2], 44];

// ---------- room ----------
function resetRoom() {
  const B = S.room; B.hero.root.position.set(0, 0, 0);
  for (const x of [B.sw, B.sw1, B.dust, ...B.rings]) if (x) x.visible = false;
  B.pup.root.position.set(0, -50, 0); B.chair.g.visible = false; B.clockSet.visible = false; B.counter.material.map = B.counterTex[198];
}

// ---------- shots ----------
function chantCuts() { // the finale: five quick cuts, two husses each, floor signs 1, 25, 50, 75, 100
  const c = C(3), ons = ONSETS[3], starts = [c - 0.15, ons[2] - 0.05, ons[4] - 0.05, ons[6] - 0.05, ons[8] - 0.05], ends = [...starts.slice(1), W('one', 5)];
  return [1, 25, 50, 75, 100].map((num, k) => ({
    t: [starts[k], ends[k]], set: 'tower', chant: true, shake: true, camf: track(k % 2 ? -2.2 : 2.2, 18, 5.5, 46, 4.6),
    act(S, lt, t) { T.sky(K(), 'night'); K().floorSigns.forEach((m) => (m.material.map = K().num(num))); chantRun(floorP(k) + 0.6 - TR * 2 * k, ons, 'crate', t); },
  }));
}
function buildShots() {
  const P1 = floorP(1) + 0.6, P2 = floorP(2) + 0.6, P3 = floorP(3) + 0.6;
  return [
    { t: [0, W('except')], set: 'tower', cam: CAM1, act(S, lt, t) { lobbyQueue(t, lt); } },
    { t: [W('except'), C(0) - 0.15], set: 'tower', cam: [[-3.0, 5.2, 21], [-3.3, 5.0, 19.8], [-4.6, 3.8, 5.1], [-4.6, 3.8, 5.1], 40], dof: true, focusOn: () => hero().head,
      act(S, lt, t) { lobbyQueue(t, lt + 2.27); T.heroStairs(K(), 0.2, 0, { run: 0 }); hero().root.rotation.y = 0.35; breathe(hero(), t); hero().setFace(lt > 0.25 ? 'determined' : 'flat'); } },
    { t: [C(0) - 0.15, W('they')], set: 'tower', chant: true, shake: true, camf: track(),
      act(S, lt, t) { chantRun(0.6, ONSETS[0], null, t); } },
    { t: [W('they'), W('they', 1)], set: 'office', cam: T.CAM_FLOOR, act(S, lt, t) { T.actFloor(S.office, lt, t); } },
    { t: [W('they', 1), W('they', 2)], set: 'gym', cam: T.CAM_FLOOR, act(S, lt, t) { T.actFloor(S.gym, lt, t); } },
    { t: [W('they', 2), W('me', 1)], set: 'tower', cam: [[QX, 7.2, 27], [QX, 6.0, 25], [QX, 6.4, 0], [QX, 4.4, 0], 44],
      act(S, lt, t) { const y = FH * (1 - smooth(clamp01(lt / 0.75))); const open = smooth(clamp01((lt - 0.85) / 0.25)); T.setCar(K().car, y, open);
        const c = K().riders[0], k = smooth(clamp01((lt - 1.0) / 0.5)); place(c, QX, y + 0.3 * (1 - k), lerp(0.5, 6.5, k)); if (k > 0 && k < 1) T.walkSimple(c, lt * 10); c.setFace(k > 0.95 ? 'smug' : 'flat'); } },
    { t: [W('me', 1), W('and')], set: 'tower', cam: [[-3.0, 4.0, 30], [-2.6, 4.4, 29], [-4.0, 4.0, 5.1], [-0.5, 22, 0], 46],
      act(S, lt, t) { T.heroStairs(K(), 0.2, 0, { run: 0 }); hero().head.rotation.x = -0.25 - 0.25 * smooth(clamp01(lt / 1.2)); breathe(hero(), t); hero().setFace('determined'); } },
    { t: [W('and'), W('five')], set: 'tower', cam: [[4, ROOF + 13, 56], [4, ROOF + 12, 52], [4, ROOF + 9, 0], [4, ROOF + 10, 0], 44],
      act(S, lt, t) { T.sky(K(), 'night'); T.crowdRoof(K(), t, 1); T.fireworks(K(), t + 1); T.setClock(K(), 'HAPPY NEW YEAR'); T.setCar(K().car, ROOF, 0); } },
    { t: [W('five'), W('two')], set: 'room', cam: [[-0.2, 4.0, 14.5], [-0.2, 3.9, 13.4], [-0.1, 3.5, 0], [-0.1, 3.5, 0], 42],
      act(S, lt, t) { const B = S.room, h = B.hero; B.clockSet.visible = true; h.root.position.set(0.6, 0.35 * Math.abs(Math.sin(t * Math.PI * 1.6)), -1); idle(h, t); h.setFace(lt < 0.4 ? 'blinkDet' : 'determined');
        const ring = Math.sin(t * 90) * 0.06; B.clock.rotation.z = ring; B.bells.forEach((b) => (b.rotation.z = ring * 2)); } },
    { t: [W('two'), C(1) - 0.15], set: 'room', cam: [[-4.5, 5.0, 10.5], [-4.1, 4.9, 9.6], [2.1, 4.0, -2.6], [2.1, 4.0, -2.6], 44],
      act(S, lt, t) { const B = S.room, h = B.hero; h.root.position.set(0.6, 0, -1); T.walkSimple(h, t * 16, 0.8); h.armL.rotation.z = 0.1; h.armR.rotation.z = -0.1; h.setFace('determined');
        B.counter.material.map = B.counterTex[t < W('floors') ? 198 : t < W('before') ? 199 : 200]; } },
    { t: [C(1) - 0.15, W('step')], set: 'tower', chant: true, shake: true, camf: track(-2.4, 16, 4.8),
      act(S, lt, t) { chantRun(P1, ONSETS[1], null, t); } },
    { t: [W('step'), W('i', 1)], set: 'tower', cam: [[2.6, ROOF + 5.4, 25], [2.2, ROOF + 5.0, 23.5], [0.6, ROOF + 3.4, 8], [0.6, ROOF + 3.2, 8], 44],
      act(S, lt, t) { const h = hero(); K().roof.hinge.rotation.y = -1.7 * smooth(clamp01(lt / 0.3)); const k = smooth(clamp01((lt - 0.1) / 0.6)); place(h, 0, ROOF, lerp(5.2, 10.2, k));
        if (k < 1) { const { walkCycle } = S.club; walkCycle(h, lt * 12, 1.4); } else bent(h); breathe(h, t, 1);
        h.setFace(t > W('too') ? 'determined' : 'flat'); T.huffs(K(), h, t, [1, 2, 3].map((i) => W('step') + 0.7 + i * 0.4));
        const sw = K().sw; sw.visible = t > W('ten'); sw.position.set(2.8, ROOF + 6.4, 11); sw.scale.setScalar(0.75); sw.rotation.set(Math.PI / 2, 0, 0.12 * Math.sin(t * 3)); } },
    { t: [W('i', 1), W('the', 5)], set: 'tower', camf: track(1.8, 17, 4.6, 44, 4.0), act(S, lt, t) { T.heroStairs(K(), P1 + 0.5 + lt * 5.5, (P1 + lt * 5.5) / TR * Math.PI, { carry: 'bags' }); hero().setFace('determined'); } },
    { t: [W('the', 5), W('the', 6)], set: 'tower', camf: track(1.8, 19, 6.0, 44, 5.0), act(S, lt, t) { T.heroStairs(K(), P2 + 0.5 + lt * 5.5, (P2 + lt * 5.5) / TR * Math.PI, { carry: 'dog' }); hero().setFace('determined'); K().pup.head.rotation.z = 0.1 * Math.sin(t * 3); } },
    { t: [W('the', 6), W('the', 7)], set: 'tower', camf: track(1.8, 18, 11, 44, 6.0), act(S, lt, t) { T.heroStairs(K(), P3 + 0.5 + lt * 5.5, (P3 + lt * 5.5) / TR * Math.PI, { carry: 'mail' }); hero().setFace('determined'); } },
    { t: [W('the', 7), C(2) - 0.15], set: 'mail40', cam: T.CAM_MAIL40, act(S, lt, t) { T.actMail40(S.mail40, lt, t); } },
    { t: [C(2) - 0.15, W('step', 2)], set: 'tower', chant: true, shake: true, camf: track(2.0, 15, 3.6, 42),
      act(S, lt, t) { chantRun(floorP(4) + 0.6, ONSETS[2], null, t); } },
    { t: [W('step', 2), W('my', 1)], set: 'tower', blur: 4, cam: [[4, ROOF / 2 + 4, 98], [4, ROOF / 2 + 4, 94], [4, ROOF / 2 + 2, 0], [4, ROOF / 2 + 2, 0], 40],
      act(S, lt, t) { const zip = clamp01((t - W('ten', 1)) / 1.2); const P = 0.6 + TR * stepsDone(t, [W('step', 2), W('step', 3)]) + smooth(zip) * (floorP(5) + 2 * T.SIDE - 4); T.heroStairs(K(), P, P / TR * Math.PI, {}); hero().setFace('determined'); } },
    { t: [W('my', 1), W('then')], set: 'tower', cam: [[0.4, 4.2, 22], [0.2, 4.0, 20.5], [-0.6, 3.6, 3], [-0.6, 3.6, 3], 42],
      act(S, lt, t) { const sh = K().shadow, k = clamp01((t - W('downstairs') - 0.35) / 0.5); place(sh, -1.6 + 9 * k * k, 1.2 + 3 * k * k, 3.06); sh.root.scale.set(1, 1, 0.04); if (k > 0) T.walkSimple(sh, lt * 14, 0.7); } },
    // tryouts
    { t: [W('then'), W('the', 12)], set: 'tower', cam: [[8.0, 6.8, 36], [8.6, 6.4, 33.5], [11.0, 5.6, 2], [10.6, 5.0, 4], 44],
      act(S, lt, t) { const set = K(); T.sky(set, 'sunset'); set.banner.visible = true; const j = set.judge; place(j, 8.6, 0, 7.2, 2.6); idle(j, t); j.setFace('flat');
        const press = smooth(clamp01((t - W('pressed') + 0.1) / 0.25)) * (1 - smooth(clamp01((t - W('button') - 0.3) / 0.3))); j.armL.rotation.x = -1.5 * press;
        T.setCar(set.car, 0, smooth(clamp01((t - W('button') - 0.1) / 0.4))); place(hero(), 7.0, 0, 12.0, 0.3); standArms(hero()); breathe(hero(), t); hero().setFace('determined'); } },
    { t: [W('the', 12), W('i', 2)], set: 'tower', cam: [[11.0, 5.8, 31], [11.4, 5.6, 29.5], [12.6, 4.4, 2.5], [12.6, 4.4, 2.5], 42],
      act(S, lt, t) { const set = K(); T.sky(set, 'sunset'); set.banner.visible = true; const j = set.judge, k = smooth(clamp01(lt / 0.6));
        place(j, lerp(11.0, QX, k), lerp(0, 0.3, k), lerp(6.5, 0.5, k), lerp(Math.PI, 0, smooth(clamp01((lt - 0.45) / 0.35)))); if (k < 1) T.walkSimple(j, lt * 10); j.setFace('smug');
        T.setCar(set.car, 0, 1 - smooth(clamp01((t - W('doors')) / 0.35))); place(hero(), 9.4, 0, 10.0, 0); standArms(hero()); breathe(hero(), t); hero().setFace('determined'); } },
    { t: [W('i', 2), W('the', 13)], set: 'tower', blur: 4, cam: [[4, ROOF / 2 + 4, 98], [4, ROOF / 2 + 4, 95], [4, ROOF / 2 + 2, 0], [4, ROOF / 2 + 2, 0], 40],
      act(S, lt, t) { const set = K(); T.sky(set, 'sunset'); const P = smooth(clamp01(lt / 0.75)) * (floorP(5) + 3 * T.SIDE); T.heroStairs(set, P, P / TR * Math.PI, {}); T.setCar(set.car, ROOF * 0.12 * lt, 0); place(set.judge, QX, ROOF * 0.12 * lt + 0.3, 0.5); } },
    { t: [W('the', 13), W('the', 14)], set: 'tower', cam: [[7.5, ROOF + 5.6, 27], [8.2, ROOF + 5.4, 25.5], [13.5, ROOF + 3.6, 3], [13.5, ROOF + 3.6, 3], 44],
      act(S, lt, t) { const set = K(); T.sky(set, 'sunset'); T.setCar(set.car, ROOF, smooth(clamp01((t - W('doors', 1)) / 0.35))); place(set.judge, QX, ROOF + 0.3, 0.5); idle(set.judge, t); set.judge.setFace(t > W('opened') ? 'shock' : 'flat');
        const h = hero(); place(h, 9.6, ROOF, 10.4, 2.6 - 0.9 * smooth(clamp01((t - W('there')) / 0.3))); bent(h); breathe(h, t, 1); h.setFace(t > W('there') ? 'smile' : 'determined'); T.huffs(set, h, t, [0, 1, 2, 3, 4].map((i) => W('the', 13) + 0.2 + i * 0.45)); } },
    { t: [W('the', 14), W('next')], set: 'tower', cam: [[7.0, ROOF + 4.6, 30], [7.0, ROOF + 4.0, 31], [13.5, ROOF + 3.0, 3], [14.0, ROOF + 1.0, 3], 44],
      act(S, lt, t) { const set = K(); T.sky(set, 'sunset'); const y = ROOF - 16 * smooth(clamp01((lt - 0.8) / 1.0)); T.setCar(set.car, y, 1 - smooth(clamp01((lt - 0.2) / 0.4))); place(set.judge, QX, y + 0.3, 0.5); set.judge.setFace('flat');
        const h = hero(); place(h, 9.6, ROOF, 10.4, 1.7); standArms(h); breathe(h, t); h.head.rotation.x = 0.35 * smooth(clamp01((lt - 0.9) / 0.5)); h.setFace('flat'); } },
    { t: [W('next'), W('i', 4)], set: 'tower', cam: [[QX + 0.6, 4.9, 15.2], [QX + 0.4, 4.8, 14.5], [QX, 4.5, 8], [QX, 4.5, 8], 38], dof: true, focusOn: () => K().judge.head,
      act(S, lt, t) { const j = K().judge; place(j, QX, 0, 8, 0); idle(j, t); j.setFace(t > W('can') - 0.1 ? 'determined' : 'flat'); j.head.rotation.x = 0.05 * Math.sin(t * 2); } },
    { t: [W('i', 4), W('but')], set: 'tower', cam: [[QX - 0.5, 4.9, 15.0], [QX - 0.4, 4.8, 14.4], [QX, 4.5, 8], [QX, 4.5, 8], 38], dof: true, focusOn: () => hero().head, stamp: W('rejected'),
      act(S, lt, t) { const h = hero(); place(h, QX, 0, 8, 0); standArms(h); breathe(h, t); h.setFace(t > W('rejected') ? 'shock' : 'flat'); } },
    // New Year's Eve
    { t: [W('but'), W('the', 18)], set: 'tower', cam: [[2, ROOF + 15, 60], [3, ROOF + 13, 54], [4, ROOF + 8, 0], [4, ROOF + 8, 0], 44],
      act(S, lt, t) { T.sky(K(), 'night'); T.crowdRoof(K(), t); T.setCar(K().car, ROOF, 0); } },
    { t: [W('the', 18), W('one', 4)], set: 'tower', cam: [[-11, 3.8, 9.5], [-11.6, 3.4, 7.6], [-13, 1.6, -2], [-13, 1.6, -2], 42],
      act(S, lt, t) { T.sky(K(), 'night'); } },
    { t: [W('one', 4), W('the', 20)], set: 'tower', cam: [[0.6, ROOF + 14, 31], [0.4, ROOF + 13.6, 28], [0, ROOF + 9.6, 6.6], [0, ROOF + 10, 6.6], 42],
      act(S, lt, t) { T.sky(K(), 'night'); T.crowdRoof(K(), t); } },
    { t: [W('the', 20), CUES.mute[0]], set: 'tower', cam: [[QX + 0.5, ROOF + 6.0, 21], [QX + 0.4, ROOF + 6.2, 19], [QX, ROOF + 5.4, 4], [QX, ROOF + 5.8, 4], 42],
      act(S, lt, t) { const set = K(); T.sky(set, 'night'); T.setCar(set.car, ROOF, 0); const dt = t - W('breaks'); set.roof.disp.material.map = dt < 0 || (dt < 0.4 && Math.floor(dt * 20) % 2) ? set.roof.dispTex.on : set.roof.dispTex.off; } },
    { t: [CUES.mute[0], W('then', 1)], set: 'tower', cam: [[7.2, ROOF + 6.4, 36], [7.6, ROOF + 6.2, 34.5], [13.5, ROOF + 3.6, 2], [13.5, ROOF + 3.6, 2], 44],
      act(S, lt, t) { const set = K(); T.sky(set, 'night'); set.roof.disp.material.map = set.roof.dispTex.off; const d = t - W('ding'); T.setCar(set.car, ROOF, d < 0 ? 0 : 0.45 * smooth(clamp01(d / 0.25)) + 0.03 * Math.sin(d * 40) * Math.exp(-d * 4)); T.crowdStare(set, t); } },
    { t: [W('then', 1), C(3) - 0.15], set: 'tower', cam: [[-3.0, 1.6, 17], [-3.4, 1.8, 15.5], [-4.6, 5.8, 5.1], [-4.6, 6.4, 5.1], 44],
      act(S, lt, t) { T.sky(K(), 'night'); T.heroStairs(K(), 0.4, 0, { run: 0, carry: 'crate' }); breathe(hero(), t); hero().setFace('determined'); } },
    ...chantCuts(),
    { t: [W('one', 5), W('midnight', 1)], set: 'tower', cam: [[-6, ROOF + 8.5, 33], [-11, ROOF + 8, 31], [-3, ROOF + 3.4, 7], [-11, ROOF + 3.4, 8.5], 50],
      act(S, lt, t) { const set = K(); T.sky(set, 'night'); T.setClock(set, '0:00:01'); T.crowdRoof(set, t, 0, [2, 5, 10]); set.roof.hinge.rotation.y = -1.8 * smooth(clamp01(lt / 0.15)); const h = hero();
        const k = smooth(clamp01((lt - 0.1) / 0.9)), drop = clamp01((t - W('fifty-nine')) / 0.3);
        let x = 0, z = lerp(5.4, 9.3, smooth(clamp01(lt / 0.4))); x = lerp(0, -12.4, k); place(h, x, ROOF, z, -Math.PI / 2 * smooth(clamp01((lt - 0.1) / 0.3)));
        if (k < 1) { S.club.walkCycle(h, lt * 13, 1.4); T.carry(set, 'crate'); } else if (drop < 1) { standArms(h); T.carry(set, 'crate'); }
        if (drop > 0) { standArms(h); const b = set.box; b.quaternion.identity(); b.rotation.set(0, 0, 0); b.position.set(lerp(-12.4, -15, smooth(drop)), lerp(ROOF + 6.2, ROOF + 0.5, drop * drop), 9.3); }
        h.root.rotation.y += drop >= 1 ? Math.PI * smooth(clamp01((t - W('fifty-nine') - 0.35) / 0.35)) : 0; breathe(h, t, 1); h.setFace('determined'); } },
    { t: [W('midnight', 1), W('can', 1)], set: 'tower', cam: [[-22, ROOF + 8, 30], [-23, ROOF + 10, 33], [-9, ROOF + 6, 5], [-6, ROOF + 12, 0], 46],
      act(S, lt, t) { const set = K(); T.sky(set, 'night'); T.setClock(set, 'HAPPY NEW YEAR'); T.crowdRoof(set, t, 1, [5, 10]); T.fireworks(set, lt + 1.5); set.box.position.set(-15, ROOF + 0.5, 9.3);
        const h = hero(); place(h, -12.4, ROOF, 9.3, Math.PI / 2 * smooth(clamp01((t - W('judge', 2)) / 0.4))); standArms(h); breathe(h, t, 0.5); h.setFace('grin');
        const j = set.judge, k = smooth(clamp01((t - W('judge', 2)) / 1.2)); place(j, lerp(4, -8, k), ROOF, 9.3, -Math.PI / 2); if (k > 0 && k < 1) T.walkSimple(j, (t - W('judge', 2)) * 10); j.setFace('flat'); } },
    { t: [W('can', 1), W('no')], set: 'tower', cam: [[-14.2, ROOF + 5.3, 12.0], [-13.8, ROOF + 5.2, 11.6], [-8, ROOF + 4.4, 9.3], [-8, ROOF + 4.4, 9.3], 40], dof: true, focusOn: () => K().judge.head,
      act(S, lt, t) { const set = K(); T.sky(set, 'night'); T.fireworks(set, t - W('midnight', 1) + 1.5); const j = set.judge; place(j, -8, ROOF, 9.3, -Math.PI / 2); idle(j, t); j.setFace('determined'); } },
    { t: [W('no'), W('which')], set: 'tower', cam: [[-6.4, ROOF + 5.3, 11.8], [-6.8, ROOF + 5.2, 11.5], [-12.4, ROOF + 4.4, 9.3], [-12.4, ROOF + 4.4, 9.3], 40], dof: true, focusOn: () => hero().head,
      act(S, lt, t) { const set = K(); T.sky(set, 'night'); T.fireworks(set, t - W('midnight', 1) + 1.5); const h = hero(); place(h, -12.4, ROOF, 9.3, Math.PI / 2); standArms(h); breathe(h, t); h.setFace(lt > 0.25 ? 'smile' : 'flat'); } },
    { t: [W('which'), 999], set: 'tower', cam: [CAM1[1], CAM1[0], CAM1[3], CAM1[2], 44], act(S, lt, t) { lobbyQueue(t, 0); } }, // ends on frame 0's camera: the loop
  ];
}

// ---------- render ----------
let glr, ctx, composer, renderPass, bokeh, camera, SHOTS;
function shotAt(t) { return SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) || SHOTS[SHOTS.length - 1]; }
function noise(t, s) { return Math.sin(t * 6.1 * 2 * Math.PI + s) * 0.6 + Math.sin(t * 9.7 * 2 * Math.PI + s * 2) * 0.4; }
function setState(t, sh) {
  const lt = t - sh.t[0]; const dur = Math.min(sh.t[1], CUES.duration) - sh.t[0]; const k = smooth(clamp01(lt / dur));
  T.resetTower(K()); T.resetC(S.room.hero); resetRoom();
  sh.act(S, lt, t);
  let p, look, fov;
  if (sh.camf) [p, look, fov] = sh.camf(t); else { const [from, to, lf, lt2, f] = sh.cam; p = lerp3(from, to, k); look = lerp3(lf, lt2, k); fov = f; }
  if (sh.shake) { p = [p[0] + noise(t, 1) * 0.05, p[1] + noise(t, 2) * 0.05, p[2]]; look = [look[0] + noise(t, 3) * 0.04, look[1], look[2]]; }
  if (sh.set === 'tower') { T.sunAt(K(), look); clearSight(p, look); }
  camera.fov = fov; camera.position.set(...p); camera.lookAt(...look); camera.updateProjectionMatrix();
  const scene = S[sh.set].scene; renderPass.scene = scene; renderPass.camera = camera;
  bokeh.enabled = !!sh.dof;
  if (sh.dof) {
    const target = new THREE.Vector3(); sh.focusOn().getWorldPosition(target); target.y += 0.6;
    bokeh.uniforms.focus.value = camera.position.distanceTo(target); bokeh.uniforms.aperture.value = 0.0025; bokeh.uniforms.maxblur.value = 0.008;
    bokeh.scene = scene; bokeh.camera = camera;
  }
}
// hide roof dancers standing between the camera and what it looks at, so nobody walls the lens
function clearSight(p, l) {
  const dx = l[0] - p[0], dz = l[2] - p[2], L2 = dx * dx + dz * dz;
  K().crowd.forEach((c) => { if (c.root.position.y < 0) return; const [x, z] = c.home, k = clamp01(((x - p[0]) * dx + (z - p[2]) * dz) / L2);
    if (k < 1 && Math.hypot(x - p[0] - k * dx, z - p[2] - k * dz) < 4.2 && Math.abs(c.root.position.y + 3 - lerp(p[1], l[1], k)) < 6) c.root.visible = false; });
}
function renderFrame(i) {
  const t = i / FPS; const sh = shotAt(t); const n = sh.blur || 1;
  for (let j = 0; j < n; j++) { setState(t + (j / n) / FPS, sh); composer.render(); ctx.globalAlpha = 1 / (j + 1); ctx.drawImage(glr.domElement, 0, 0); }
  ctx.globalAlpha = 1;
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(228,228,228)'; ctx.fillRect(0, 0, W_, H); ctx.restore();
  if (sh.stamp && t >= sh.stamp) drawStamp(t - sh.stamp);
  drawCaption(t);
}
function drawStamp(k) {
  const sc = 1 + 1.2 * Math.exp(-k * 14); ctx.save(); ctx.translate(540, 1080); ctx.rotate(-0.18); ctx.scale(sc, sc);
  ctx.font = '900 150px "Segoe UI Black", "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText('REJECTED').width + 60; ctx.lineWidth = 16; ctx.strokeStyle = '#E1335D'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.roundRect(-w / 2, -105, w, 210, 18); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#E1335D'; ctx.fillText('REJECTED', 0, 8); ctx.restore();
}

// captions: 1-3 word chunks, current word yellow, solid box at 69 % height; during a chant "HUSS!" punches in on every huss
let CHUNKS = [];
function buildChunks(words) {
  const out = []; let cur = [];
  words.forEach((w, i) => { cur.push(w); const end = w.brk || i === words.length - 1; if (cur.length === 3 || end) { out.push(cur); cur = []; } });
  return out.map((ws, i) => ({ ws, s: ws[0].s, e: Math.min(ws[ws.length - 1].e + 0.35, out[i + 1] ? out[i + 1][0].s : 1e9) }));
}
function box(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function drawCaption(t) {
  ctx.textBaseline = 'middle';
  const ci = CUES.chants.findIndex((c, i) => t >= c && t < ONSETS[i][ONSETS[i].length - 1] + 0.2);
  if (ci >= 0) {
    const last = ONSETS[ci].filter((o) => o <= t).pop(); if (last === undefined) return;
    const sc = 1 + 0.35 * Math.exp(-(t - last) * 18), txt = 'HUSS!';
    ctx.save(); ctx.translate(540, 1324); ctx.scale(sc, sc);
    ctx.font = '900 76px "Segoe UI Black", "Segoe UI", sans-serif'; const w = ctx.measureText(txt).width;
    ctx.fillStyle = '#141619'; box(-w / 2 - 26, -54, w + 52, 108, 16);
    ctx.lineWidth = 6; ctx.strokeStyle = '#141619'; ctx.fillStyle = COL.chant; ctx.textAlign = 'center'; ctx.strokeText(txt, 0, 2); ctx.fillText(txt, 0, 2); ctx.restore(); return;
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
  camera = new THREE.PerspectiveCamera(42, W_ / H, 0.1, 400);
  const room = buildBedroom({ counterWord: 'FLOORS', poster: [['ROOFTOP', 80, COL.red, 70], ['PARTY', 92, '#1D79D9', 165], ['TRYOUTS', 62, '#222', 240]] });
  const club = await import('../party-town/sets/club.js');
  S = { tower: T.buildTower(), room, office: T.buildFloor('office'), gym: T.buildFloor('gym'), mail40: T.buildMail40(), club };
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
