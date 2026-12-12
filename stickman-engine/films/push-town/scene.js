// Push Town (episode 6): "In this town, everybody drives. Except me." Same blocky look and render as Stair Town.
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import { THREE, W_, H, FPS, COL, clamp01, smooth, lerp, lerp3, idle, buildBedroom } from '../party-town/lib.js';
import { aimArm, walkCycle } from '../party-town/sets/club.js';
import * as T from './street.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = './films/push-town/';
const { LANE, X, hillY, HOUSE_X } = T;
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
let S; const K = () => S.town, Hl = () => S.hill;
const stepsDone = (t, ons, dur = 0.2) => ons.reduce((a, o) => a + smooth(clamp01((t - o) / dur)), 0);
function place(c, x, y, z, yaw = 0) { c.root.position.set(x, y, z); c.root.rotation.y = yaw; }
function bent(h) { // hands on knees, catching breath
  h.torso.rotation.x = 0.55; h.head.rotation.x = -0.45;
  aimArm(h, 1, V(0.15, -1, 0.35).normalize(), V(0.05, -1, 0.1).normalize()); aimArm(h, -1, V(-0.15, -1, 0.35).normalize(), V(-0.05, -1, 0.1).normalize());
}
function standArms(h) { aimArm(h, 1, V(0.06, -1, 0.04).normalize(), V(0.02, -1, 0.15).normalize()); aimArm(h, -1, V(-0.06, -1, 0.04).normalize(), V(-0.02, -1, 0.15).normalize()); }
function breathe(c, t, fast = 0) { c.torso.scale.y = 1 + (0.012 + 0.03 * fast) * Math.sin(t * Math.PI * (1 + 5 * fast)); }
const hpos = (set) => set.hero.root.position;
// side tracking camera on the hero (camera on the +z side of the road)
const track = (set, dx = 2, dist = 17, up = 4.4, fov = 44, ly = 3.4, lx = 1.2) => (t) => { const p = hpos(set()); return [[p.x + dx, p.y + up, p.z + dist], [p.x + lx, p.y + ly, p.z], fov]; };

// pushing a vehicle on the flat street: the vehicle moves, the hero's hands stay on its back face
function pushV(v, x, lane, ph, still = false) { T.setV(v, x, 0, lane); T.pushBehind(K().hero, v, ph, undefined, still); }
function chantPush(v, x0, ons, t, gap = 1.7) {
  const n = stepsDone(t, ons); pushV(v, x0 + gap * n, LANE.near, Math.PI * (n + 0.5));
  const h = K().hero; h.setFace(ons.some((o) => t >= o && t < o + 0.18) ? 'shout' : 'determined'); T.huffs(K(), h, t, ons);
}
// the jam on the far lane, creeping
function jam(t, lt) { K().jam.forEach((v, i) => { const x = -52 + i * 11.6 + 0.5 * lt; T.setV(v, x, 0, LANE.far, 0, x); v.driver.setFace(i % 3 ? 'flat' : 'blink'); v.driver.head.rotation.y = 0.15 * Math.sin(t * 1.3 + i); }); }
const CAM1 = [[60, 6.6, 26], [58, 6.0, 23], [24, 3.2, -3], [24, 3.0, -3], 44];

// ---------- room ----------
function resetRoom() {
  const B = S.room; T.resetC(B.hero);
  for (const x of [B.sw, B.sw1, B.dust, ...B.rings]) if (x) x.visible = false;
  B.pup.root.position.set(0, -50, 0); B.chair.g.visible = false; B.clockSet.visible = false; B.counter.material.map = B.counterTex[198];
}

// ---------- the drive-in floors: a car pulls up, its driver walks in ----------
function driveIn(x, vi, wi, lt, t) {
  const set = K(), v = set.jam[vi], k = smooth(clamp01(lt / 0.4)); T.setV(v, x - 30 * (1 - k), 0, LANE.far, 0, x - 30 * (1 - k));
  const out = clamp01((lt - 0.4) / 0.75), w = set.walkers[wi];
  if (lt > 0.4) { v.driver.root.visible = false; place(w, x + 7, 0, lerp(-5.6, -13.8, smooth(out)), Math.PI); if (out < 1) T.walkSimple(w, lt * 14); w.setFace('smile'); }
}

// ---------- shots ----------
function finaleCuts() { // five quick cuts, two husses each: house numbers 1, 10, 20, 30, 40; a present drops down a chimney per cut
  const c = C(3), ons = ONSETS[3], starts = [c - 0.15, ons[2] - 0.05, ons[4] - 0.05, ons[6] - 0.05, ons[8] - 0.05], ends = [...starts.slice(1), W('forty')];
  return [1, 10, 20, 30, 40].map((num, k) => ({
    t: [starts[k], ends[k]], set: 'hill', chant: true, shake: true,
    camf: (t) => { const p = hpos(Hl()); const s = k % 2 ? -1 : 1; return [[p.x + 3 + 3 * s, p.y + 7.5, 27], [p.x + 3.5, p.y + 4.4, 0], 46]; },
    act(S, lt, t) {
      const set = Hl(), n = stepsDone(t, ons.slice(2 * k, 2 * k + 2)), x = 6 + k * 34 + 2.6 * n; T.truckAt(set, x);
      T.pushBehind(set.hero, set.truck, Math.PI * (n + 0.5), hillY); set.hero.setFace(ons.some((o) => t >= o && t < o + 0.18) ? 'shout' : 'determined'); T.huffs(set, set.hero, t, ons);
      set.houses.forEach((h) => { h.plate.material.map = set.num(num); if (h.x < x - 4) h.glow.color.set('#FF9A3C'); });
      const j = set.houses.findIndex((h) => h.x > x - 2); if (j < 0) return; const hs = set.houses[j];
      const a = clamp01((t - ons[2 * k] - 0.05) / 0.45); if (a <= 0) return;
      const from = set.truck.g.localToWorld(V(-3, 6, 0)), to = hs.g.localToWorld(hs.chimTop.clone());
      if (a < 1) { set.gift.position.set(lerp(from.x, to.x, a), lerp(from.y, to.y, a) + 9 * a * (1 - a) + 0.6 * (1 - a), lerp(from.z, to.z, a)); set.gift.rotation.set(a * 4, a * 3, 0); }
      else hs.glow.color.set('#FF9A3C');
    },
  }));
}
function buildShots() {
  const tw = () => K();
  return [
    // hook: the jam; "except me": the hero behind his red car
    { t: [0, W('except')], set: 'town', cam: CAM1, act(S, lt, t) { jam(t, lt); } },
    { t: [W('except'), C(0) - 0.15], set: 'town', cam: [[-40, 5.2, 16], [-39, 5.0, 14.6], [-31, 3.6, 2.6], [-31, 3.6, 2.6], 42], dof: true, focusOn: () => K().hero.head,
      act(S, lt, t) { jam(t, lt + 2.3); pushV(K().heroCar, -24, LANE.near, 0, true); breathe(K().hero, t); K().hero.setFace(lt > 0.25 ? 'determined' : 'flat'); } },
    { t: [C(0) - 0.15, W('they')], set: 'town', chant: true, shake: true, camf: track(tw),
      act(S, lt, t) { jam(t, lt + 3); chantPush(K().heroCar, -24, ONSETS[0], t); } },
    // rule of three
    { t: [W('they'), W('they', 1)], set: 'town', cam: [[X.office + 11, 7.0, 25], [X.office + 10, 6.6, 23], [X.office, 4.4, -7], [X.office, 4.4, -7], 46], act(S, lt, t) { driveIn(X.office, 1, 0, lt, t); } },
    { t: [W('they', 1), W('they', 2)], set: 'town', cam: [[X.gym + 11, 7.0, 25], [X.gym + 10, 6.6, 23], [X.gym, 4.0, -8], [X.gym, 4.0, -8], 46],
      act(S, lt, t) { driveIn(X.gym, 3, 1, lt, t); K().gymmers.forEach((c, i) => { T.walkSimple(c, t * 14 + i, 0.6); c.root.rotation.y = Math.PI / 2; c.setFace('determined'); }); } },
    { t: [W('they', 2), W('me', 1)], set: 'town', cam: [[X.nb + 13, 7.4, 12], [X.nb + 12, 7.0, 10.5], [X.nb + 1.5, 2.4, -12], [X.nb + 1.5, 2.4, -12], 46],
      act(S, lt, t) { const v = K().nbCar, out = smooth(clamp01(lt / 0.4)) * (1 - smooth(clamp01((lt - 0.7) / 0.4))), z = -17 + 5.2 * out; T.setV(v, X.nb, 0, z, Math.PI / 2, -z);
        K().flag.rotation.z = lt > 0.5 ? -1.4 : 0; v.driver.setFace(lt > 0.5 ? 'smug' : 'flat'); } },
    // "Me? I push." in his garage
    { t: [W('me', 1), W('and')], set: 'town', cam: [[X.home + 9, 5.4, 0], [X.home + 8, 5.2, -2], [X.home, 3.2, -15], [X.home, 3.2, -15], 42],
      act(S, lt, t) { const h = K().hero; T.setV(K().heroCar, X.home, 0, -21, Math.PI / 2); T.pushBehind(h, K().heroCar, 0, undefined, true); h.head.rotation.x = 0.15; breathe(h, t); h.setFace('determined'); } },
    // flash-forward: Snow Hill at midnight
    { t: [W('and'), W('five')], set: 'hill', cam: [[150, hillY(150) + 14, 46], [153, hillY(153) + 13, 43], [176, hillY(176) + 6, -8], [177, hillY(177) + 6, -8], 46],
      act(S, lt, t) { const set = Hl(); T.truckAt(set, 180); set.houses.forEach((h) => h.glow.color.set('#FF9A3C')); T.setHillClock(set, '12:00'); } },
    // training
    { t: [W('five'), W('two')], set: 'room', cam: [[-0.2, 4.0, 14.5], [-0.2, 3.9, 13.4], [-0.1, 3.5, 0], [-0.1, 3.5, 0], 42],
      act(S, lt, t) { const B = S.room, h = B.hero; B.clockSet.visible = true; h.root.position.set(0.6, 0.35 * Math.abs(Math.sin(t * Math.PI * 1.6)), -1); idle(h, t); h.setFace(lt < 0.4 ? 'blinkDet' : 'determined');
        const ring = Math.sin(t * 90) * 0.06; B.clock.rotation.z = ring; B.bells.forEach((b) => (b.rotation.z = ring * 2)); } },
    { t: [W('two'), C(1) - 0.15], set: 'room', cam: [[-9.5, 5.4, -3.6], [-9.2, 5.2, -3.9], [2, 3.8, -5.6], [2, 3.8, -5.6], 46],
      act(S, lt, t) { const B = S.room, h = B.hero; const push = 0.5 + 0.5 * Math.sin(t * Math.PI * 2.2); // wall push-ups at the back wall
        h.root.rotation.set(-0.42, Math.PI, 0); h.armL.rotation.x = h.armR.rotation.x = -(1.25 + 0.35 * push); h.armL.rotation.z = 0.15; h.armR.rotation.z = -0.15;
        h.root.position.set(1.6, 0, -8 + 3.6 + 0.7 * push); h.setFace('determined'); B.counter.material.map = B.counterTex[t < W('pushes') ? 198 : t < W('before') ? 199 : 200]; } },
    { t: [C(1) - 0.15, W('push', 1)], set: 'town', chant: true, shake: true, camf: (t) => { const p = hpos(K()); return [[p.x - 8, p.y + 5.4, p.z + 11], [p.x + 3, p.y + 3.2, p.z], 44]; },
      act(S, lt, t) { chantPush(K().heroCar, 300, ONSETS[1], t); } },
    // push, push, stop. Ten minutes. Too slow.
    { t: [W('push', 1), W('i', 1)], set: 'town', cam: [[331, 6.4, 23], [330, 6.2, 21.5], [328, 4.6, 1], [328, 4.6, 1], 44],
      act(S, lt, t) { const set = K(), h = set.hero, n = stepsDone(t, [W('push', 1), W('push', 2)]), stop = t > W('stop');
        if (!stop) pushV(set.heroCar, 320 + 1.7 * n, LANE.near, Math.PI * (n + 0.5)); else { pushV(set.heroCar, 323.4, LANE.near, 0, true); h.root.position.x -= 0.9; h.root.rotation.y = Math.PI / 2; bent(h); h.root.rotation.y = 1.1; }
        breathe(h, t, stop ? 1 : 0); h.setFace(t > W('too') ? 'flat' : 'determined'); T.huffs(set, h, t, [1, 2, 3].map((i) => W('stop') + i * 0.45));
        const sw = set.sw; sw.visible = t > W('ten'); sw.position.set(331, 8.6, 3); sw.scale.setScalar(0.9); sw.rotation.set(Math.PI / 2, 0, 0.12 * Math.sin(t * 3)); } },
    // escalation
    { t: [W('i', 1), W('then')], set: 'town', camf: track(tw, 3, 19, 4.6, 44, 3.4, 2), act(S, lt, t) { pushV(K().heroCar, 40 + lt * 6, LANE.near, lt * 7); K().hero.setFace('determined'); } },
    { t: [W('then'), W('then', 1)], set: 'town', camf: track(tw, 7, 30, 6.4, 44, 5.0, 6),
      act(S, lt, t) { const b = K().bus; pushV(b, 70 + lt * 5, LANE.near, lt * 7); b.pax.forEach((c, i) => T.seat(b, c, [[-6, -2, 2, 6][i], 1.6, 3.6], 1, t + i)); b.pax.forEach((c) => c.setFace('grin')); K().hero.setFace('determined'); } },
    { t: [W('then', 1), W('the', 5)], set: 'town', camf: track(tw, 5, 24, 5.4, 44, 4.4, 4),
      act(S, lt, t) { const v = K().van, m = K().mail; pushV(v, 120 + lt * 5, LANE.near, lt * 7); T.seat(v, m, v.seat, t > W('mailman', 0) ? 1 : 0, t); m.setFace('smile'); K().hero.setFace('determined'); } },
    { t: [W('the', 5), C(2) - 0.15], set: 'town', camf: () => { const x = K().van.g.position.x; return [[x - 1.6, 6.6, 12.5], [x - 2.2, 5.6, 0], 40]; },
      act(S, lt, t) { const set = K(), v = set.van, m = set.mail; pushV(v, 200 + lt * 4, LANE.near, lt * 6); v.near.visible = false; v.inside.visible = true;
        T.seat(v, m, [-2.4, -0.4, 4.9]); m.root.rotation.y = 0.25; m.legL.rotation.x = m.legR.rotation.x = -1.45;
        const sip = smooth(clamp01((Math.sin(t * 2.2) + 0.2) * 1.2)); m.armR.rotation.x = -1.2 - 1.1 * sip; m.armR.rotation.z = 0.35 * sip; m.armL.rotation.x = -1.0; m.head.rotation.x = -0.1 * sip;
        m.setFace(sip > 0.6 ? 'blink' : 'smile'); m.root.updateMatrixWorld(true); const cp = m.armR.localToWorld(V(0, -2.05, 0.05)); set.cup.position.copy(cp); set.cup.rotation.set(0, 0, 0); } },
    { t: [C(2) - 0.15, W('push', 3)], set: 'town', chant: true, shake: true, camf: track(tw, 2.0, 15, 3.8, 42),
      act(S, lt, t) { chantPush(K().heroCar, 140, ONSETS[2], t); } },
    // speed: ten streets, one minute
    { t: [W('push', 3), W('my', 2)], set: 'town', blur: 4, cam: [[-34, 44, 64], [-34, 44, 61], [70, 0, -4], [74, 0, -4], 50],
      act(S, lt, t) { const zip = smooth(clamp01((t - W('ten', 1)) / 1.3)), n = stepsDone(t, [W('push', 3), W('push', 4)]); pushV(K().heroCar, -10 + 1.7 * n + 320 * zip, LANE.near, Math.PI * (n + 0.5) + 60 * zip); } },
    { t: [W('my', 2), W('then', 2)], set: 'town', cam: [[X.home + 8.5, 5.4, 0], [X.home + 8, 5.2, -1.4], [X.home, 2.4, -15], [X.home, 2.4, -15], 42],
      act(S, lt, t) { const set = K(), on = Math.floor(t * 4) % 2 === 0;
        set.blink.forEach((b, i) => { b.position.set(X.home + (i ? 1.6 : -1.6), on ? 2.1 : -50, -15.1); });
        set.rings.forEach((r, i) => { const a = ((t * 0.9 + i / 3) % 1); r.position.set(X.home, 2.4, -16); r.scale.setScalar(0.5 + 2.6 * a); r.material.opacity = 0.7 * (1 - a); }); } },
    // tryouts (sunset)
    { t: [W('then', 2), W('the', 8)], set: 'town', sky: 'sunset', cam: [[X.start - 16, 8, 32], [X.start - 15, 8.4, 30], [X.start + 3, 7.4, 0], [X.start + 3, 7.6, 0], 46],
      act(S, lt, t) { const set = K(); T.setV(set.judgeCar, X.start - 3, 0, LANE.far); T.seat(set.judgeCar, set.judge); set.judge.setFace('flat'); pushV(set.heroCar, X.start - 3, LANE.near, 0, true); breathe(set.hero, t); set.hero.setFace('determined'); } },
    { t: [W('the', 8), W('i', 2)], set: 'town', sky: 'sunset', camf: () => { const x = K().judgeCar.g.position.x; return [[x + 3, 5.5, 24], [x + 1, 3, 0], 44]; },
      act(S, lt, t) { const set = K(), x = X.start - 3 + 9 * lt * lt / (lt + 0.4); T.setV(set.judgeCar, x, 0, LANE.far); lightsOn(set.judgeCar); T.seat(set.judgeCar, set.judge); set.judge.setFace('smug'); } },
    { t: [W('i', 2), W('when')], set: 'town', sky: 'sunset', blur: 4, cam: [[X.start + 56, 16, 74], [X.start + 56, 16, 71], [X.start + 56, 2, 0], [X.start + 58, 2, 0], 50],
      act(S, lt, t) { const set = K(); const jx = X.start - 3 + 9 * (t - W('the', 8)); T.setV(set.judgeCar, jx, 0, LANE.far); T.seat(set.judgeCar, set.judge);
        const k = smooth(clamp01(lt / 0.7)); pushV(set.heroCar, lerp(X.start - 3, X.finish, k), LANE.near, lt * 40); } },
    { t: [W('when'), W('the', 10)], set: 'town', sky: 'sunset', cam: [[X.finish + 6, 6.8, 30], [X.finish + 5.4, 6.4, 28], [X.finish + 2, 3.4, 0], [X.finish + 2, 3.4, 0], 44],
      act(S, lt, t) { const set = K(); const k = smooth(clamp01(lt / 0.5)); T.setV(set.judgeCar, lerp(X.finish - 16, X.finish, k), 0, LANE.far); T.seat(set.judgeCar, set.judge); set.judge.setFace(t > W('already') ? 'shock' : 'smug');
        T.setV(set.heroCar, X.finish, 0, LANE.near); const h = set.hero; place(h, X.finish + 6.8, 0.3, 8.2, -0.6); bent(h); breathe(h, t, 1); h.setFace(t > W('there') ? 'smile' : 'determined'); T.huffs(set, h, t, [0, 1, 2, 3].map((i) => W('when') + 0.15 + i * 0.45)); } },
    { t: [W('the', 10), W('next')], set: 'town', sky: 'sunset', cam: [[X.finish + 4, 6.4, 28], [X.finish + 5, 6.2, 27], [X.finish + 6, 3.0, 2], [X.finish + 8, 3.0, 2], 44],
      act(S, lt, t) { const set = K(); T.setV(set.judgeCar, X.finish + 1.4 * lt, 0, LANE.far); T.seat(set.judgeCar, set.judge); set.judge.setFace('flat');
        T.setV(set.heroCar, X.finish, 0, LANE.near); const h = set.hero; place(h, X.finish + 7, 0.3, 8.2, 1.4 - 0.5 * smooth(clamp01(lt / 1.5))); standArms(h); breathe(h, t); h.setFace('flat'); } },
    { t: [W('next'), W('i', 4)], set: 'town', sky: 'sunset', cam: [[X.finish + 0.6, 5.2, 15.4], [X.finish + 0.4, 5.1, 14.7], [X.finish, 4.8, 8.2], [X.finish, 4.8, 8.2], 38], dof: true, focusOn: () => K().judge.head,
      act(S, lt, t) { const j = K().judge; place(j, X.finish, 0.3, 8.2, 0); idle(j, t); j.setFace(t > W('can') - 0.1 ? 'determined' : 'flat'); } },
    { t: [W('i', 4), W('but')], set: 'town', sky: 'sunset', cam: [[X.finish - 0.5, 5.2, 15.2], [X.finish - 0.4, 5.1, 14.6], [X.finish, 4.8, 8.2], [X.finish, 4.8, 8.2], 38], dof: true, focusOn: () => K().hero.head, stamp: W('rejected'),
      act(S, lt, t) { const h = K().hero; place(h, X.finish, 0.3, 8.2, 0); standArms(h); breathe(h, t); h.setFace(t > W('rejected') ? 'shock' : 'flat'); } },
    // Christmas Eve on Snow Hill
    { t: [W('but'), W('the', 11)], set: 'hill', cam: [[-44, 13, 42], [-40, 12.4, 39], [6, 7, -6], [8, 7.4, -6], 46], act(S, lt, t) { T.truckAt(Hl(), -8); } },
    { t: [W('the', 11), W('one', 4)], set: 'hill', cam: [[-12, 14, 46], [56, 30, 52], [6, 6, -6], [118, 30, -12], 46], act(S, lt, t) { T.truckAt(Hl(), -8); } },
    { t: [W('one', 4), W('the', 12)], set: 'hill', cam: [[-13.6, 11.4, 2.6], [-13.8, 11.3, 1.8], [-16, 11, -7.6], [-16, 11, -7.6], 38], act(S, lt, t) { T.truckAt(Hl(), -8); } },
    { t: [W('the', 12), CUES.mute[0]], set: 'hill', cam: [[9, 6.6, 4.2], [8.4, 6.5, 3.9], [-1.7, 5.9, 1.2], [-1.7, 5.9, 1.2], 38],
      act(S, lt, t) { const set = Hl(); T.truckAt(set, -8); const dead = t > W('dies'); T.lightsOn(set.truck, !dead); set.santa.setFace(dead ? 'shock' : 'smile'); } },
    { t: [CUES.mute[0], W('then', 3)], set: 'hill', cam: [[-2, 8.6, 21], [-2.4, 8.2, 19.4], [-3, 5.2, 0], [-3, 5.2, 0], 44],
      act(S, lt, t) { const set = Hl(); T.truckAt(set, -8); T.lightsOn(set.truck, false); const s = set.santa; s.setFace('flat');
        const tw2 = [0.05, 0.6].some((k) => t > CUES.mute[0] + k && t < CUES.mute[0] + k + 0.15); s.armL.rotation.z = tw2 ? 0.6 : 0.2;
        set.elves.forEach((c, i) => { c.setFace('shock'); c.head.rotation.y = i ? -0.5 : 0.5; }); } },
    { t: [W('then', 3), C(3) - 0.15], set: 'hill', cam: [[-34, 3.8, 15], [-32, 3.8, 14], [-20, 3.6, 0], [-19, 3.6, 0], 44],
      act(S, lt, t) { const set = Hl(), h = set.hero; T.truckAt(set, -8); T.lightsOn(set.truck, false); set.prints.forEach((p) => (p.visible = true)); const k = clamp01(lt / 1.2);
        if (k < 1) { place(h, lerp(-40, -20.5, smooth(k)), 0, 1.2, Math.PI / 2); walkCycle(h, lt * 12, 1.2); } else T.pushBehind(h, set.truck, 0, hillY, true); breathe(h, t); h.setFace('determined'); } },
    ...finaleCuts(),
    { t: [W('forty'), W('midnight', 1)], set: 'hill', cam: [[162, hillY(162) + 8, 27], [163, hillY(163) + 7.6, 25.5], [166, hillY(166) + 3.6, 0], [166, hillY(166) + 3.6, 0], 44],
      act(S, lt, t) { const set = Hl(); const x = 170 + 6 * smooth(clamp01(lt / 0.5)); T.truckAt(set, x); set.houses.forEach((h) => h.glow.color.set('#FF9A3C'));
        const h = set.hero; T.pushBehind(h, set.truck, lt * 8, hillY, lt > 0.5); if (lt > 0.5) { h.root.position.x -= 1.2; h.root.position.y = hillY(h.root.position.x); bent(h); breathe(h, t, 1); }
        h.setFace(lt > 0.9 ? 'smile' : 'determined'); T.huffs(set, h, t, [0, 1, 2, 3].map((i) => W('forty') + 0.5 + i * 0.45)); } },
    { t: [W('midnight', 1), W('santa', 1)], set: 'hill', cam: [[-32, 15, 30], [-30, 16, 28], [40, 20, -12], [44, 22, -12], 50],
      act(S, lt, t) { const set = Hl(); T.truckAt(set, 176); set.houses.forEach((h) => h.glow.color.set('#FF9A3C')); T.setHillClock(set, '12:00'); } },
    { t: [W('santa', 1), W('i', 5)], set: 'hill', cam: [[179.4, hillY(179) + 6.2, 30], [179.4, hillY(179) + 6.0, 29], [179.4, hillY(179) + 4.2, 11], [179.4, hillY(179) + 4.2, 11], 42],
      act(S, lt, t) { const set = Hl(); T.truckAt(set, 176); const yS = hillY(184), yH = hillY(177), s = set.santaW, h = set.hero;
        place(s, 181.4, hillY(181.4), 11, -Math.PI / 2); idle(s, t); s.armR.rotation.x = -1.4 * smooth(clamp01(lt / 0.4)); s.setFace('smile');
        place(h, 177.4, hillY(177.4), 11, Math.PI / 2); standArms(h); breathe(h, t); h.setFace('flat'); s.root.updateMatrixWorld(true);
        set.keys.position.copy(s.armR.localToWorld(V(0, -2.1, 0.1))); set.keys.rotation.set(0, 0, 0.2 * Math.sin(t * 6)); } },
    { t: [W('i', 5), W('which')], set: 'hill', cam: [[178.4, hillY(177) + 4.6, 19.6], [178.2, hillY(177) + 4.5, 19], [177, hillY(177) + 4.3, 11], [177, hillY(177) + 4.3, 11], 40], dof: true, focusOn: () => Hl().hero.head,
      act(S, lt, t) { const set = Hl(), h = set.hero; place(h, 177, hillY(177), 11, Math.PI / 2 - 0.7); standArms(h); breathe(h, t);
        const k = smooth(clamp01((lt - 0.1) / 0.4)); aimArm(h, 1, V(0.15, -0.7, 0.7 - 0.9 * k).normalize(), V(0.1, -0.2 - 0.6 * k, 0.9 - 0.9 * k).normalize());
        h.root.updateMatrixWorld(true); const hp = V(); h.handL.getWorldPosition(hp); set.keys.position.copy(hp); set.keys.visible = k < 0.95; h.setFace(lt > 0.45 ? 'smile' : 'flat'); } },
    { t: [W('which'), 999], set: 'town', cam: [CAM1[1], CAM1[0], CAM1[3], CAM1[2], 44], act(S, lt, t) { jam(t, 0); } }, // ends on frame 0's camera: the loop
  ];
}
const lightsOn = (v) => T.lightsOn(v, true);

// ---------- render ----------
let glr, ctx, composer, renderPass, bokeh, camera, SHOTS;
function shotAt(t) { return SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) || SHOTS[SHOTS.length - 1]; }
function noise(t, s) { return Math.sin(t * 6.1 * 2 * Math.PI + s) * 0.6 + Math.sin(t * 9.7 * 2 * Math.PI + s * 2) * 0.4; }
function setState(t, sh) {
  const lt = t - sh.t[0]; const dur = Math.min(sh.t[1], CUES.duration) - sh.t[0]; const k = smooth(clamp01(lt / dur));
  T.resetTown(K()); T.resetHill(Hl(), t); resetRoom(); Hl().keys.visible = true;
  if (sh.sky) T.townSky(K(), sh.sky);
  sh.act(S, lt, t);
  let p, look, fov;
  if (sh.camf) [p, look, fov] = sh.camf(t); else { const [from, to, lf, lt2, f] = sh.cam; p = lerp3(from, to, k); look = lerp3(lf, lt2, k); fov = f; }
  if (sh.shake) { p = [p[0] + noise(t, 1) * 0.05, p[1] + noise(t, 2) * 0.05, p[2]]; look = [look[0] + noise(t, 3) * 0.04, look[1], look[2]]; }
  if (sh.set === 'town') T.sunAt(K(), look); if (sh.set === 'hill') T.hillSunAt(Hl(), look);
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
  camera = new THREE.PerspectiveCamera(42, W_ / H, 0.1, 600);
  const room = buildBedroom({ counterWord: 'PUSHES', poster: [['SANTA', 84, COL.red, 70], ['DELIVERY', 70, '#1D79D9', 160], ['TRYOUTS', 60, '#222', 240]] });
  S = { town: T.buildTown(), hill: T.buildHill(), room };
  cueHelpers(); SHOTS = buildShots();
  composer = new EffectComposer(glr); composer.setSize(W_, H);
  renderPass = new RenderPass(S.town.scene, camera); composer.addPass(renderPass);
  bokeh = new BokehPass(S.town.scene, camera, { focus: 6, aperture: 0.0025, maxblur: 0.008 }); composer.addPass(bokeh);
  composer.addPass(new OutputPass());
  window.__film.frameCount = Math.round(CUES.duration * FPS);
  window.__film.renderFrame = renderFrame;
}
window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
