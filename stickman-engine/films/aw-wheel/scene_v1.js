// The Wheel (slug: aw-wheel): a joke power, a floating ship's wheel, turns out to be Mahoraga's adaptation. Click.
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import { THREE, W_, H, FPS, clamp01, smooth, lerp, lerp3, idle, rbox, avatar, gradientBg, resetPose, sign } from '../party-town/lib.js';
import * as T from '../push-town/street.js';
import { makeWheel, clickState, makeMahoraga, makeSpider, makeBolt } from './models.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = './films/aw-wheel/';
const OFF = (c) => c.root.position.set(0, -200, 0);
const HEAD = 4.62, KX = 100, BX = 200; // face height; kitchen and bath x offsets in the rooms scene
const HZ = 4; // hero's spot on the dock, facing the sea (-z)

let CUES, F;
function cueHelpers() {
  const norm = CUES.words.map((w) => w.w.replace(/[.,?!'"]/g, '').toLowerCase());
  F = (phrase) => {
    const p = phrase.split(' ');
    for (let i = 0; i + p.length <= norm.length; i++) if (p.every((w, k) => norm[i + k] === w)) return CUES.words[i].s;
    throw new Error('no cue ' + phrase);
  };
}

// ---------- people ----------
function hair(c, col, spiky = false) {
  const h = rbox(1.06, 0.28, 1.06, col, { radius: 0.05 }); h.position.set(0, 1.16, 0); c.head.add(h);
  const b = rbox(1.04, 0.52, 0.24, col, { radius: 0.04 }); b.position.set(0, 0.85, -0.42); c.head.add(b);
  if (spiky) for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 5), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })); s.position.set(-0.42 + (i % 4) * 0.28, 1.45, i < 4 ? 0.2 : -0.2); s.rotation.z = (i % 4 - 1.5) * -0.25; c.head.add(s); }
}
function person(shirt, pants, hcol, o = {}) { const c = avatar({ shirt, pants, shoe: '#222', ...o }); hair(c, hcol, o.spiky); return c; }
function makeHero() {
  const c = person('#F2F2F2', '#2A3446', '#2B1D14', { stripe: '#E1335D' });
  c.wheel = makeWheel(0.9); c.wheel.position.set(0, 2.1, 0); c.head.add(c.wheel); return c;
}
const MATE = [['#3E7CB1', '#1E2742', '#6B4423'], ['#F7A8C4', '#3A3F4B', '#C98B4F'], ['#7BC67E', '#22262E', '#1a1c22'], ['#F8C34A', '#2A2E36', '#8A2E3B'], ['#9B7BD8', '#1E2742', '#3E5C76'], ['#E8764B', '#2A2E36', '#22262E']];
const SPOTS = [[-5, -2], [0, -2], [5, -2], [-5, 3], [5, 3]]; // classroom desks the mates stand behind (hero at 0, 3)

// ---------- sets ----------
let S;
function wall(s, w, h, col, x, y, z, ry = 0) { const m = rbox(w, h, 0.4, col); m.position.set(x, y, z); m.rotation.y = ry; s.add(m); return m; }
function buildRooms() {
  const s = new THREE.Scene(); s.background = new THREE.Color('#BFD9EA');
  const hemi = new THREE.HemisphereLight('#EAF2FA', '#8A7A60', 1.3); s.add(hemi);
  const key = new THREE.DirectionalLight('#FFF1DE', 2.0); key.position.set(-6, 14, 12); s.add(key, key.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 60), new THREE.MeshStandardMaterial({ color: '#B98E62', roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.position.x = 100; s.add(floor);
  // classroom
  wall(s, 30, 12, '#DCE6E8', 0, 6, -8); wall(s, 30, 12, '#DCE6E8', -12, 6, 4, Math.PI / 2);
  const board = sign([['TODAY: NAME YOUR POWER', 46, '#F2F2F2', 64]], 12, 4, { w: 768, h: 256, bg: '#2F5A46' }); board.position.set(0, 6.4, -7.75); s.add(board);
  for (const z of [-2, 6]) { const win = rbox(0.2, 3.4, 4, '#9FD2F2'); win.position.set(-11.75, 6.5, z); s.add(win); }
  for (const [x, z] of [...SPOTS, [0, 3]]) { const d = rbox(2.6, 1.7, 1.5, '#C79A6B'); d.position.set(x, 0.85, z + 1.4); s.add(d); }
  // kitchen
  wall(s, 20, 12, '#F0E2C8', KX, 6, -6); const tiles = rbox(12, 3, 0.1, '#E8EEF2'); tiles.position.set(KX, 4.2, -5.75); s.add(tiles);
  const stove = rbox(4, 2.6, 2.4, '#3A3F4B'); stove.position.set(KX, 1.3, 1.8); s.add(stove);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.75, 1.1, 24), new THREE.MeshStandardMaterial({ color: '#A9B0B8', metalness: 0.7, roughness: 0.3 })); pot.position.set(KX + 0.6, 3.15, 1.8); s.add(pot);
  const kwin = rbox(4, 3, 0.2, '#9FD2F2'); kwin.position.set(KX - 5, 7, -5.7); s.add(kwin);
  const steam = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), new THREE.MeshStandardMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.5 })); s.add(m); return m; });
  const lamp = new THREE.PointLight('#FFC27A', 0, 30, 1.2); lamp.position.set(KX, 9, 3); s.add(lamp);
  // bathroom: tub of water, the neighbour under it
  wall(s, 16, 12, '#CFE7EC', BX, 6, -5);
  for (const [w, d, x, z] of [[4.4, 0.3, 0, 3.65], [4.4, 0.3, 0, -3.65], [0.3, 7.6, 2.05, 0], [0.3, 7.6, -2.05, 0]]) { const p = rbox(w, 2.2, d, '#F7F9FA', { radius: 0.1 }); p.position.set(BX + x, 1.1, z); s.add(p); } // hollow tub
  const water = rbox(3.8, 0.2, 7.0, '#5DB8E8'); water.material = new THREE.MeshStandardMaterial({ color: '#5DB8E8', transparent: true, opacity: 0.45, roughness: 0.1 }); water.position.set(BX, 2.0, 0); s.add(water);
  const bubbles = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: '#E8F8FF', transparent: true, opacity: 0.8 })); s.add(m); return m; });
  const hero = makeHero(); s.add(hero.root);
  const mates = MATE.slice(0, 5).map(([a, b, h]) => { const c = person(a, b, h); s.add(c.root); return c; });
  const ryo = person('#2B2D30', '#1E2742', '#F8D23A', { spiky: true }); s.add(ryo.root);
  const nb = person('#6FA8DC', '#22262E', '#5B3A29'); s.add(nb.root);
  return { scene: s, hemi, key, lamp, pot, steam, bubbles, hero, mates, ryo, nb };
}
function buildTownSet() {
  const s = T.buildTown();
  s.hero2 = makeHero(); s.scene.add(s.hero2.root);
  s.folk = MATE.map(([a, b, h]) => { const c = person(a, b, h); s.scene.add(c.root); return c; });
  s.gran = person('#B57BB0', '#4A3F5A', '#D9D9DE', { extra: 'glasses' }); s.scene.add(s.gran.root);
  return s;
}
function buildHarbour() {
  const s = new THREE.Scene(); s.background = gradientBg('#2A1438', '#F08A5D');
  s.add(new THREE.HemisphereLight('#FFC7A0', '#2A1838', 1.1));
  const key = new THREE.DirectionalLight('#FFB070', 1.7); key.position.set(-20, 18, -30); s.add(key, key.target);
  const fill = new THREE.DirectionalLight('#A8B8FF', 0.7); fill.position.set(10, 10, 30); s.add(fill, fill.target);
  const back = new THREE.PointLight('#FFC27A', 0, 120, 1.0); back.position.set(0, 30, 40); s.add(back);
  const dock = new THREE.Mesh(new THREE.PlaneGeometry(120, 44), new THREE.MeshStandardMaterial({ color: '#76625C', roughness: 0.95 })); dock.rotation.x = -Math.PI / 2; dock.position.z = 10; s.add(dock);
  const edge = rbox(120, 1.2, 1.2, '#4A3C3A'); edge.position.set(0, -0.3, -12); s.add(edge);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(800, 400), new THREE.MeshStandardMaterial({ color: '#3B2C52', roughness: 0.25, metalness: 0.4 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.8, -212); s.add(sea);
  // lighthouse on a rock
  const rock = rbox(10, 4, 10, '#3A3038', { radius: 1 }); rock.position.set(-30, 1, -40); s.add(rock);
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(2.4 - i * 0.2, 2.6 - i * 0.2, 4, 20), new THREE.MeshStandardMaterial({ color: i % 2 ? '#E1335D' : '#F4F1EA', roughness: 0.6 })); r.position.set(-30, 5 + i * 4, -40); s.add(r); }
  const lampL = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.1, 1.2), toneMapped: false })); lampL.position.set(-30, 28.5, -40); s.add(lampL);
  // colourful houses behind the dock and on both sides
  const HC = ['#E8764B', '#3E7CB1', '#F8C34A', '#7BC67E', '#E1335D', '#9B7BD8', '#F2E6D0'];
  for (let i = 0; i < 9; i++) { const h = 9 + (i * 37) % 6; const b = rbox(9, h, 8, HC[i % 7]); b.position.set(-40 + i * 10, h / 2, 30); s.add(b);
    for (const wx of [-2.2, 2.2]) { const w = rbox(1.6, 2, 0.2, '#FFD98A'); w.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.3, 0.7), toneMapped: false }); w.position.set(-40 + i * 10 + wx, h - 3, 25.9); s.add(w); } }
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const b = rbox(8, 11, 9, HC[(i + (sx > 0 ? 3 : 0)) % 7]); b.position.set(sx * 34, 5.5, 14 - i * 10); s.add(b); }
  const wallHit = rbox(8, 7, 2, '#8C7A70'); wallHit.position.set(-20, 3.5, 4); s.add(wallHit);
  const hero = makeHero(); s.add(hero.root);
  const sis = person('#F7A8C4', '#3A3F4B', '#2B1D14'); sis.baseScale = 0.7; s.add(sis.root);
  const ryo = person('#2B2D30', '#1E2742', '#F8D23A', { spiky: true }); s.add(ryo.root);
  const folk = MATE.map(([a, b, h]) => { const c = person(a, b, h); s.add(c.root); return c; });
  const sp = makeSpider(); s.add(sp.root);
  const bolt = makeBolt(); s.add(bolt);
  const mh = makeMahoraga(); s.add(mh.root);
  const ripples = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), new THREE.MeshStandardMaterial({ color: '#8E7FB0', transparent: true, opacity: 0.8 })); s.add(m); return m; });
  return { scene: s, key, back, hero, sis, ryo, folk, sp, bolt, mh, ripples };
}

// ---------- reset ----------
function resetC(c, face = 'smile') { resetPose(c); c.root.visible = true; c.root.scale.setScalar(c.baseScale ?? 1); c.root.rotation.set(0, 0, 0); c.setFace(face); OFF(c); }
function resetAll(t) {
  const r = S.rooms; [r.hero, ...r.mates, r.ryo, r.nb].forEach((c) => resetC(c));
  r.scene.background = new THREE.Color('#BFD9EA'); r.hemi.intensity = 1.3; r.key.intensity = 2.0; r.lamp.intensity = 0;
  r.steam.forEach((m) => (m.visible = false)); r.bubbles.forEach((m) => (m.visible = false));
  const tw = S.town; T.resetTown(tw); tw.gymmers.forEach(OFF); [tw.hero2, ...tw.folk, tw.gran].forEach((c) => resetC(c));
  const h = S.harbour; [h.hero, h.sis, h.ryo, ...h.folk].forEach((c) => resetC(c)); resetC(h.mh); h.mh.root.scale.setScalar(5);
  h.sp.root.position.set(0, -200, 0); h.sp.root.rotation.set(0, 0, 0); h.sp.claw.rotation.set(0, 0, 0); h.bolt.visible = false; h.back.intensity = 0;
  h.ripples.forEach((m) => (m.visible = false));
  // every hero's wheel shows the adaptations so far
  const [n, fl] = clickState(t, CUES.clicks);
  for (const c of [r.hero, tw.hero2, h.hero]) { c.wheel.visible = true; c.wheel.scale.setScalar(1); c.wheel.set(n, fl); }
  h.mh.wheel.set(n, 0.6);
}
const put = (c, x, z, yaw = 0) => { c.root.position.set(x, 0, z); c.root.rotation.set(0, yaw, 0); };
function walk(c, ph, amp = 0.6) { const a = Math.sin(ph) * amp; c.legL.rotation.x = a; c.legR.rotation.x = -a; c.armL.rotation.x = -a; c.armR.rotation.x = a; c.pelvis.position.y = 2 + 0.2 * Math.abs(Math.cos(ph)); }
function laugh(c, t, i) { c.setFace('grin'); c.torso.rotation.x = 0.12 + 0.1 * Math.sin(t * 16 + i); c.head.rotation.x = -0.15 + 0.08 * Math.sin(t * 16 + i); }
function spiderAt(h, x, z, y, t, yaw = 0) {
  const sp = h.sp; sp.root.position.set(x, y, z); sp.root.rotation.y = yaw;
  sp.body.position.y = 0.4 * Math.sin(t * 2); sp.legs.forEach((l) => { l.rotation.z = 0.05 * Math.sin(t * 3 + l.userData.k) * l.userData.sx; });
}
// claw swing: 0 = raised to the side, 1 = swept through the hero
function clawSwing(h, k) { h.sp.claw.rotation.set(lerp(-0.9, 0.15, k), lerp(0.9, -0.5, k), 0); }
function hitK(t, at) { return smooth(clamp01((t - (at - 0.3)) / 0.3)); }

// ---------- shots ----------
function buildShots() {
  const rm = () => S.rooms, tw = () => S.town, hb = () => S.harbour;
  const C = CUES.clicks, HIT = CUES.hits, clip = CUES.clip, maho = CUES.maho;
  const appear = F('mine showed') + 0.9;
  return [
    { // 1. hook: walking down the street with a ship's wheel floating over his head; people stare
      t: [0, F('my neighbour')], set: 'town', cover: true,
      camf(t) { const x = lerp(-3, 3, t / 2.5); return [[x + 2, 6.2, 17], [x, 5.4, 4], 44]; },
      act(lt, t) {
        const c = tw(); put(c.hero2, lerp(-3, 3, lt / 2.5), 4, Math.PI / 2); walk(c.hero2, t * 9);
        c.folk.forEach((m, i) => { put(m, -11 + i * 4.4, i % 2 ? -8 : -6, 0.3 * (i % 3 - 1)); idle(m, t, i); m.setFace(i % 2 ? 'shock' : 'grin'); });
      },
    },
    { // 2. the neighbour lives in his bathtub
      t: [F('my neighbour'), F('my grandma')], set: 'rooms',
      cam: [[BX + 0.6, 11.5, 3.5], [BX + 0.4, 10.5, 3], [BX, 1.6, -0.6], [BX, 1.6, -0.6], 42],
      act(lt, t) {
        const r = rm(), n = r.nb; put(n, BX, 0); n.root.position.set(BX, 1.0, 2.9); n.root.rotation.set(-Math.PI / 2, 0, 0); n.setFace('smile'); // on his back under the water
        r.bubbles.forEach((b, i) => { const k = (lt * 0.9 + i * 0.13) % 1; b.visible = true; b.position.set(BX + Math.sin(i * 3) * 0.3, 1.6 + k * 1.0, -1.9 + Math.cos(i * 5) * 0.3); });
      },
    },
    { // 3. grandma passes the bus
      t: [F('my grandma'), F('mine showed')], set: 'town',
      cam: [[12, 6, 32], [18, 6, 32], [10, 3, 4], [22, 3, 4], 46],
      act(lt, t) {
        const c = tw(); T.setV(c.bus, 2 + lt * 9, 0, T.LANE.near); const g = c.gran; put(g, 6 + lt * 13, 8, Math.PI / 2); walk(g, t * 22, 1.0); g.torso.rotation.x = 0.35; g.setFace('grin');
      },
    },
    { // 4. class; the wheel fades in over his head; the room goes quiet
      t: [F('mine showed'), F('a wheel')], set: 'rooms',
      cam: [[0, 6.5, 14], [0, 6.3, 12.5], [0, 4.6, 3], [0, 5.2, 3], 44],
      act(lt, t) {
        const r = rm(); put(r.hero, 0, 3); idle(r.hero, t); r.mates.forEach((m, i) => { put(m, SPOTS[i][0], SPOTS[i][1]); idle(m, t, i); }); put(r.ryo, -5, 7, Math.PI * 0.85); idle(r.ryo, t);
        const k = smooth(clamp01((t - appear) / 0.6)); r.hero.wheel.scale.setScalar(Math.max(0.001, k)); r.hero.wheel.set(0, k > 0 && k < 1 ? 1 : 0.3 * (1 - k));
        if (k > 0.3) { r.hero.setFace('shock'); r.mates.forEach((m) => { m.setFace('shock'); m.head.rotation.y = 0; }); }
      },
    },
    { // 5. close: "A wheel. Just floating over my head."
      t: [F('a wheel'), F('everyone laughed')], set: 'rooms',
      cam: [[1.4, 4.6, 11.5], [1.1, 4.8, 10.5], [0, 5.6, 3], [0, 5.8, 3], 40],
      act(lt, t) { const r = rm(); put(r.hero, 0, 3); idle(r.hero, t); r.hero.setFace('shock'); r.hero.head.rotation.x = -0.35; },
    },
    { // 6. everyone laughs; Ryo points
      t: [F('everyone laughed'), F('i pushed')], set: 'rooms',
      cam: [[-7, 5.5, 12], [-6.5, 5.5, 11], [-1, 3.6, 1], [-1, 3.6, 1], 50],
      act(lt, t) {
        const r = rm(); put(r.hero, 0, 3); idle(r.hero, t); r.hero.setFace('shock');
        r.mates.forEach((m, i) => { put(m, SPOTS[i][0], SPOTS[i][1], i > 2 ? Math.PI : 0); laugh(m, t, i); });
        put(r.ryo, -6, -1, 0.98); laugh(r.ryo, t, 9); r.ryo.armR.rotation.x = -1.6;
      },
    },
    { // 7. pushed it, spun it, yelled at it
      t: [F('i pushed'), F('then i burned')], set: 'rooms',
      camf(t) { const g = t < F('i spun') ? 0 : t < F('i yelled') ? 1 : 2; return [[[3, 5, 10], [-3, 6, 9], [0, 3.5, 9]][g], [0, 5.6, 3], 44]; },
      act(lt, t) {
        const r = rm(), h = r.hero; put(h, 0, 3); h.setFace('determined');
        if (t < F('i spun')) { h.armL.rotation.x = -3.0; h.armR.rotation.x = -3.0; h.pelvis.position.y = 2 + 0.15 * Math.abs(Math.sin(t * 12)); }
        else if (t < F('i yelled')) { h.armR.rotation.x = -2.9; h.armR.rotation.z = 0.4 * Math.sin(t * 18); }
        else if (t < F('nothing')) { h.setFace('shout'); h.head.rotation.x = -0.5; h.armL.rotation.z = -0.6; h.armR.rotation.z = 0.6; }
        else { h.setFace('flat'); h.torso.rotation.x = 0.25; }
      },
    },
    { // 8. the noodle pot: touch, burn, and above his head... click
      t: [F('then i burned'), F('the next night')], set: 'rooms',
      camf(t) { return t < C[0] - 0.15 ? [[KX + 4.5, 5.5, 9], [KX + 0.3, 3.6, 1.6], 44] : [[KX + 1.4, 9.2, 7.4], [KX, 6.2, 0], 42]; },
      act(lt, t) {
        const r = rm(), h = r.hero; put(h, KX, 0); r.scene.background = new THREE.Color('#F7E7CF');
        steamOn(r, t);
        const touch = F('pot') - 0.25, k = clamp01((t - (F('then i burned') + 0.3)) / 0.6);
        if (t < touch) { h.armR.rotation.x = lerp(0, -1.0, smooth(k)); h.setFace('smile'); }
        else { h.armR.rotation.x = lerp(-1.0, -2.4, smooth(clamp01((t - touch) / 0.15))); h.setFace('shock'); h.head.rotation.x = t > C[0] - 0.3 ? -0.45 : 0; }
      },
    },
    { // 9. next night: holds the boiling pot, calm
      t: [F('the next night'), F('then on')], set: 'rooms',
      cam: [[KX + 3.5, 5.2, 9], [KX + 3, 5.2, 8.2], [KX + 0.3, 3.8, 1.4], [KX + 0.3, 3.8, 1.4], 42],
      act(lt, t) {
        const r = rm(), h = r.hero; put(h, KX, 0); r.scene.background = new THREE.Color('#1A2238'); r.hemi.intensity = 0.5; r.key.intensity = 0.4; r.lamp.intensity = 25;
        steamOn(r, t); const k = smooth(clamp01((lt - 0.4) / 0.6)); h.armR.rotation.x = lerp(0, -1.0, k); h.armL.rotation.x = lerp(0, -1.0, k);
        h.setFace(t > F('it didnt hurt') ? 'smug' : 'determined'); r.pot.position.y = 3.15 + 0.3 * smooth(clamp01((lt - 1.0) / 0.5));
      },
    },
    { // 10. last night of summer: the sea bubbles, the calamity crawls out past the lighthouse
      t: [F('then on'), F('ryo hit')], set: 'harbour',
      cam: [[8, 4, 26], [6, 5, 24], [0, 6, -20], [0, 14, -22], 56],
      act(lt, t) {
        const h = hb(), rise = smooth(clamp01((t - F('something') + 0.2) / 1.6));
        h.ripples.forEach((m, i) => { m.visible = rise < 0.9; const k = (lt * 1.4 + i * 0.1) % 1; m.position.set(Math.sin(i * 2.3) * 7, -0.8 + k * 1.2, -30 + Math.cos(i * 1.7) * 5); m.scale.setScalar(1 - k * 0.6); });
        spiderAt(h, 0, lerp(-46, -30, rise), lerp(-34, 0, rise), t);
        h.folk.forEach((m, i) => { put(m, (i % 2 ? 1 : -1) * (9 + i * 1.5), 10 + (i % 3) * 2, Math.PI); idle(m, t, i); m.setFace(rise > 0.3 ? 'shock' : 'smile'); });
      },
    },
    { // 11. Ryo throws all his lightning at it
      t: [F('ryo hit'), F('it didnt even')], set: 'harbour',
      cam: [[-14, 5, 14], [-13, 5.5, 12], [-2, 9, -16], [-2, 11, -18], 52],
      act(lt, t) {
        const h = hb(); spiderAt(h, 0, -30, 0, t); put(h.ryo, -6, 6, Math.PI * 0.95); h.ryo.setFace('shout'); h.ryo.armR.rotation.x = -1.7;
        if (lt > 0.25) h.bolt.set(new THREE.Vector3(-5.3, 4.4, 4.4), new THREE.Vector3(0, 15, -24), t);
      },
    },
    { // 12. it doesn't blink; the claw swats Ryo into a wall
      t: [F('it didnt even'), F('everyone ran')], set: 'harbour',
      cam: [[10, 7, 20], [10, 7, 19], [-6, 6, -6], [-10, 5, 0], 50],
      act(lt, t) {
        const h = hb(); spiderAt(h, 0, -30, 0, t, -0.3); const k = hitK(t, F('blink') + 0.2); clawSwing(h, k);
        const fly = clamp01((t - F('blink') - 0.2) / 0.4); put(h.ryo, lerp(-6, -19, smooth(fly)), lerp(6, 2.8, smooth(fly)), Math.PI * 0.95);
        h.ryo.root.position.y = 4 * Math.sin(Math.PI * fly) * (fly < 1 ? 1 : 0); h.ryo.setFace(fly > 0 ? 'dizzy' : 'shout');
      },
    },
    { // 13. everyone runs; he steps in front of his little sister
      t: [F('everyone ran'), F('it hit me')], set: 'harbour',
      cam: [[3, 4.2, -7], [2.6, 4.4, -6], [0, 4, HZ + 1], [0, 4.4, HZ + 1], 50],
      act(lt, t) {
        const h = hb(); spiderAt(h, 0, -26, 0, t);
        h.folk.forEach((m, i) => { const k = Math.max(0, lt - i * 0.12); put(m, (-12 + i * 4.8) * (1 + k * 0.6), 6 + k * 10, 0); walk(m, k * 18, 1.1); m.setFace('shock'); });
        put(h.hero, 0, HZ, Math.PI); idle(h.hero, t); h.hero.setFace('determined'); put(h.sis, 0.4, HZ + 2.4, Math.PI); h.sis.setFace('shock');
        if (t > F('except')) { h.hero.armL.rotation.z = -0.9; h.hero.armR.rotation.z = 0.9; }
      },
    },
    { // 14. first hit: he flies across the street, gets up. Click.
      t: [F('it hit me'), F('it hit me again')], set: 'harbour',
      camf(t) { return t < C[1] - 0.2 ? [[26, 9, -2], [0, 6, -4], 62] : [[1.6, 6.2, HZ + 9 - 6.2], [0, 5.6, HZ + 9], 44]; },
      act(lt, t) {
        const h = hb(); spiderAt(h, 0, -24, 0, t); clawSwing(h, hitK(t, HIT[0]) * (t < HIT[0] + 0.6 ? 1 : 0));
        const f = clamp01((t - HIT[0]) / 0.5); put(h.hero, 0, HZ + 9 * smooth(f), Math.PI); h.hero.root.position.y = 3 * Math.sin(Math.PI * f) * (f < 1 ? 1 : 0);
        h.hero.root.rotation.x = f > 0 && f < 1 ? -f * 6 : 0; h.hero.setFace(f > 0 ? 'shock' : 'determined');
        if (t > C[1] - 0.2) { h.hero.setFace('determined'); idle(h.hero, t); }
        put(h.sis, 3, HZ + 3, Math.PI); h.sis.setFace('shock');
      },
    },
    { // 15. second hit: slides back one step. Click.
      t: [F('it hit me again'), F('third time')], set: 'harbour',
      camf(t) { return t < C[2] - 0.2 ? [[-20, 7, HZ + 2], [0, 6, -6], 60] : [[-1.6, 6.2, HZ + 1.6 - 6.2], [0, 5.6, HZ + 1.6], 44]; },
      act(lt, t) {
        const h = hb(); spiderAt(h, 0, -22, 0, t); clawSwing(h, hitK(t, HIT[1]) * (t < HIT[1] + 0.6 ? 1 : 0));
        const f = smooth(clamp01((t - HIT[1]) / 0.35)); put(h.hero, 0, HZ + 1.6 * f, Math.PI); h.hero.torso.rotation.x = f > 0 && f < 1 ? -0.3 : 0; h.hero.setFace('determined');
        put(h.sis, 1.2, HZ + 4, Math.PI); h.sis.setFace('shock');
      },
    },
    { // 16. third hit with everything: he doesn't move. Click. The crowd stares.
      t: [F('third time'), F('whatever')], set: 'harbour',
      camf(t) { return t < HIT[2] + 0.5 ? [[12, 3, HZ + 10], [0, 6, HZ - 4], 58] : t < C[3] - 0.15 ? [[-6, 4, HZ + 14], [0, 4, HZ], 44] : [[1.6, 6.2, HZ - 6.2], [0, 5.6, HZ], 44]; },
      act(lt, t) {
        const h = hb(); spiderAt(h, 0, -22, 0, t); const k = hitK(t, HIT[2]); clawSwing(h, t < HIT[2] ? lerp(-0.6, 1, k) : 1);
        put(h.hero, 0, HZ, Math.PI); h.hero.setFace('determined'); h.hero.root.position.x = t > HIT[2] && t < HIT[2] + 0.15 ? 0.08 * Math.sin(t * 90) : 0;
        put(h.sis, 1.0, HZ + 3, Math.PI); h.sis.setFace('shock');
        h.folk.forEach((m, i) => { put(m, -14 + i * 5.6, 16 + (i % 2) * 2, Math.PI); idle(m, t, i); m.setFace('shock'); });
      },
    },
    { // 17. "whatever hurts me once never hurts me the same way again": slow push on his face, wheel glowing
      t: [F('whatever'), F('the calamity')], set: 'harbour',
      camf(t) { const k = smooth(clamp01((t - F('whatever')) / 3)); return [[0.6, 5.6, HZ - lerp(7, 5, k)], [0, 5.6, HZ], 38]; },
      act(lt, t) { const h = hb(); spiderAt(h, 0, -22, 0, t); put(h.hero, 0, HZ, Math.PI); h.hero.setFace('determined'); h.hero.wheel.set(clickState(t, C)[0], 0.5); },
    },
    { // 18. the calamity takes a step back
      t: [F('the calamity'), F('and the wheel')], set: 'harbour',
      cam: [[7, 2.5, HZ + 7], [7, 2.5, HZ + 7], [0, 12, -20], [0, 14, -24], 60],
      act(lt, t) { const h = hb(); spiderAt(h, 0, lerp(-22, -27, smooth(clamp01(lt / 1))), 0, t); put(h.hero, 0, HZ, Math.PI); },
    },
    { // 19. the wheel turns one more time (big click, then silence)
      t: [F('and the wheel'), maho - 0.05], set: 'harbour',
      camf(t) { return [[0.8, 4.6, HZ - 6], [0, 6.0, HZ], 46]; },
      act(lt, t) { const h = hb(); spiderAt(h, 0, -27, 0, t); put(h.hero, 0, HZ, Math.PI); h.hero.setFace('determined'); },
    },
    { // 20. "You can see it, Mahoraga!": the general rises behind him, backlit, wheel blazing
      t: [maho - 0.05, CUES.duration + 1], set: 'harbour', reveal: true,
      camf(t) { const k = smooth(clamp01((t - maho) / 3.5)); return [[lerp(4, 8, k), 2.5, HZ - 24], [0, lerp(12, 20, k), HZ + 10], 66]; },
      act(lt, t) {
        const h = hb(); h.back.intensity = 900; put(h.hero, 0, HZ, Math.PI); h.hero.setFace('determined');
        const k = smooth(clamp01(lt / 1.4)); h.mh.root.position.set(0, lerp(-36, 0, k), HZ + 12); h.mh.root.rotation.y = Math.PI; idle(h.mh, t);
        h.mh.wheel.set(clickState(t, C)[0] + lt * 0.4, 1);
      },
    },
  ];
}
function steamOn(r, t) { r.steam.forEach((m, i) => { const k = (t * 0.6 + i * 0.2) % 1; m.visible = true; m.position.set(KX + 0.6 + Math.sin(i * 4 + t) * 0.3, 3.8 + k * 3, 1.8); m.material.opacity = 0.5 * (1 - k); m.scale.setScalar(0.6 + k); }); }

// ---------- render ----------
let glr, ctx, composer, renderPass, camera, SHOTS;
function shotAt(t) { return SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) || SHOTS[SHOTS.length - 1]; }
function setState(t, sh) {
  const lt = t - sh.t[0], dur = Math.max(0.01, Math.min(sh.t[1], CUES.duration) - sh.t[0]), k = smooth(clamp01(lt / dur));
  resetAll(t); sh.act(lt, t);
  let p, look, fov;
  if (sh.camf) [p, look, fov] = sh.camf(t);
  else { const [from, to, lf, lt2, f] = sh.cam; p = lerp3(from, to, k); look = lerp3(lf, lt2, k); fov = f; }
  if (sh.set === 'town') T.sunAt(S.town, look);
  camera.fov = fov; camera.position.set(...p); camera.lookAt(...look); camera.updateProjectionMatrix();
  renderPass.scene = S[sh.set].scene; renderPass.camera = camera;
}
function renderFrame(i) {
  const t = i / FPS;
  if (t > CUES.duration - 1.3) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W_, H); tag('THE END', 900, '#F8F30C'); return; }
  const sh = shotAt(t); setState(t, sh); composer.render(); ctx.drawImage(glr.domElement, 0, 0);
  const fk = Math.exp(-Math.abs(t - CUES.maho) * 7) * (t > CUES.maho - 0.1 ? 1 : 0); // white flash on the reveal
  if (fk > 0.02) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, fk).toFixed(3)})`; ctx.fillRect(0, 0, W_, H); }
  const c = CUES.clicks.filter((x) => t >= x && t < x + 0.7).length;
  if (c) { const s = 1 + 0.25 * Math.exp(-(t - CUES.clicks.filter((x) => t >= x).pop()) * 14); ctx.save(); ctx.translate(540, 560); ctx.scale(s, s); ctx.translate(-540, -560); tag('CLICK.', 560, '#F2B632', 110); ctx.restore(); }
  if (sh.cover) tag('THE WHEEL', 300, '#F8F30C');
  drawCaption(t);
}
function box(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function tag(txt, y, col, size = 96) {
  ctx.font = `900 ${size}px "Segoe UI Black", "Segoe UI", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width; ctx.fillStyle = '#141619'; box(540 - w / 2 - 34, y - size * 0.7, w + 68, size * 1.4, 18); ctx.fillStyle = col; ctx.fillText(txt, 540, y + 4);
}
const KEY = new Set(['power', 'wheel', 'laughed', 'nothing', 'pot', 'hurt', 'calamity', 'sea', 'lightning', 'blink', 'sister', 'move', 'once', 'again', 'back', 'mahoraga', 'technique']);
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
  glr.setSize(W_, H, false); glr.toneMapping = THREE.ACESFilmicToneMapping; glr.toneMappingExposure = 1.15; glr.outputColorSpace = THREE.SRGBColorSpace;
  glr.shadowMap.enabled = true; glr.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(42, W_ / H, 0.1, 900);
  S = { rooms: buildRooms(), town: buildTownSet(), harbour: buildHarbour() };
  cueHelpers(); SHOTS = buildShots();
  composer = new EffectComposer(glr); composer.setSize(W_, H);
  renderPass = new RenderPass(S.rooms.scene, camera); composer.addPass(renderPass);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W_, H), 0.6, 0.35, 1.3));
  composer.addPass(new OutputPass());
  window.__film.frameCount = Math.round(CUES.duration * FPS); window.__film.renderFrame = (i) => { try { renderFrame(i); } catch (e) { console.error("FRAME " + e.stack); throw e; } };
}
window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init().catch((e) => { console.error("INIT " + e.stack); throw e; });
