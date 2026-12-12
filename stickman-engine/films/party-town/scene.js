// Party Town (episode 3): "In this town, everybody goes out partying. Except me." Blocky toy-world look, as Spin Town.
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import {
  THREE, W_, H, FPS, D2R, COL, clamp01, smooth, lerp3, rbox, mat, avatar, resetPose, idle, dance, tpose, blinkAt,
  buildTown, buildBedroom, buildPorch, townPower, crowdLayout, SHIRTS, stopwatch,
} from './lib.js';
import { buildOffice, actOffice, CAM_OFFICE, buildWeekend, actWeekend, CAM_WEEKEND, buildLibrary, actLibrary, CAM_LIBRARY } from './sets/day.js';
import { addKnitKit, resetKnit, knitPose, rollYarn, chantKnit, fingerStretch, holdUpScarf, armchair, sitIn, standUp, cat, catWalk, CAT_PACE, sweater, turtleneck, sweaterLand, wearTurtleneck, thumbsUp, speedRings, setSpeedRings, handsCenter, longScarf, growScarf } from './sets/knit.js';
import { buildClub, actTryoutsDoor, actDanceFloor, actLouder, actBouncerCU, actHeroCU, CAMS as CLUB } from './sets/club.js';
import * as L from './sets/lake.js';
import { makeBouncer, pinkSweater, crossArms, walkCycle } from './sets/club.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = './films/party-town/';
const CHANT_TXT = 'CLICK-CLACK!', CHANT_LEN = 0.84;

// ---------- cues ----------
let CUES, W, Wb;
function cueHelpers() {
  const norm = CUES.words.map((w) => w.w.replace(/[.,?!]/g, '').toLowerCase());
  const idx = (word, n) => { let c = -1; for (let i = 0; i < norm.length; i++) if (norm[i] === word && ++c === n) return i; throw new Error('no cue ' + word + ' ' + n); };
  W = (word, n = 0) => CUES.words[idx(word, n)].s;
  Wb = (word, n = 0) => CUES.words[idx(word, n) - 1].s; // start of the word before: cut on the phrase
}
const hide = (c) => c.root.position.set(0, -50, 0);

// ---------- town (frame 0 and the loop) ----------
function partyHat(c, col) {
  const h = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 20), mat(col, { r: 0.6 })); h.position.set(0.12, 1.62, 0); h.rotation.z = -0.12; h.castShadow = true; c.head.add(h);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), mat('#ffffff')); pom.position.y = 0.52; h.add(pom);
}
// four houses get a lit open doorway; one walker per door steps out and heads up the sidewalk to the party
const DOORS = [[1, -8.5], [1, -16], [1, -23.5], [1, -31]]; // [side, z] of houses built by buildTown (door faces the street)
function dressTown(T) {
  const n = T.crowd.length - DOORS.length;
  const pts = crowdLayout(n, -4.3, 4.3, -12, -46, 1.7, 7, 4.9); // spaced so raised arms never meet; sidewalks stay clear for walkers
  T.crowd.forEach((c, i) => { if (i < n) c.home = pts[i]; if (i % 4 === 2 || i % 4 === 1) partyHat(c, SHIRTS[(i + 2) % 8]); });
  T.walkers = T.crowd.slice(n); T.crowd = T.crowd.slice(0, n);
  T.walkers.forEach((c, i) => { const [side, z] = DOORS[i]; c.door = [side, z]; if (!(i % 4 === 2 || i % 4 === 1)) partyHat(c, SHIRTS[(i + 5) % 8]);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.4), new THREE.MeshBasicMaterial({ color: '#FFD9A0' })); glow.position.set(side * 9.36, 2.2, z); glow.rotation.y = -side * Math.PI / 2; T.scene.add(glow);
    const pl = new THREE.PointLight('#FFC36B', 12, 8, 1.6); pl.position.set(side * 8.4, 3.2, z); T.scene.add(pl); });
}
function walkersOut(t) { // step out of the lit door onto the sidewalk (0.9 s), then start dancing there
  T().walkers.forEach((c, i) => { const [side, z] = c.door; const tt = Math.max(0, t - i * 0.2); const a = clamp01(tt / 0.9);
    c.root.position.set(side * (8.9 - smooth(a) * 1.3), 0, z); c.root.rotation.y = -side * Math.PI / 2 + (0.5 + smooth(a) * 0.5) * side; // half-turned to camera so faces read from frame 0 // turn toward the street and the camera
    if (a < 1) { const w = Math.sin(tt * 11 + i); c.legL.rotation.x = w * 0.5; c.legR.rotation.x = -w * 0.5; c.armL.rotation.x = -w * 0.4; c.armR.rotation.x = -2.6; c.pelvis.position.y = 2 + Math.abs(w) * 0.08; }
    else dance(c, t, i * 1.3, 0.9);
    c.setFace('grin'); });
}
const T = () => S.town;
function crowdDance(t) { T().crowd.forEach((c) => { c.root.position.set(c.home[0], 0, c.home[1]); c.root.rotation.y = Math.sin(c.seed * 3) * 0.15; dance(c, t, c.seed); c.setFace((t + c.seed) % 3 < 0.1 ? 'blink' : 'grin'); }); }
function heroInWindow(t) { const h = T().hero; h.root.position.set(-8.95, 0, 8); h.root.rotation.y = Math.PI / 2; T().strap.visible = false; idle(h, t); h.setFace(blinkAt(t, 1.2) ? 'blinkDet' : 'flat'); }
const CAM1 = [[4.2, 4.3, 5], [0.6, 7.2, 13], [8.0, 3.2, -18], [0.8, 3.4, -18], 44]; // along the doors as people step out, crane up to the whole street // a door opening onto the party, crane back to the whole street

// ---------- bedroom + porch (knitting kit) ----------
function buildRoomKit() {
  const B = buildBedroom({ counterWord: 'ROWS', poster: [['PARTY', 92, COL.red, 70], ['CREW', 92, '#1D79D9', 165], ['TRYOUTS', 62, '#222', 240]] });
  const h = B.hero; const kit = addKnitKit(h);
  const ch = armchair(); ch.g.position.set(0.8, 0, -3); ch.g.rotation.y = -0.2; B.scene.add(ch.g);
  sitIn(h, ch); knitPose(h, kit, 0, 2); const scarf = longScarf(h, kit); growScarf(scarf, 0); standUp(h); // scarf is laid out from the seated pose, once
  const sw3 = stopwatch('3:00', 'MIN'), sw10 = stopwatch('0:10', 'SEC'); B.scene.add(sw3, sw10);
  const rings = speedRings(B.scene);
  sweater(B.pup, COL.red, '#F2EFE8'); const kitty = cat(); sweater(kitty, '#3FB06B', '#F8C34A'); B.scene.add(kitty.root);
  return Object.assign(B, { kit, chairK: ch, scarf, sw3, sw10, krings: rings, kitty });
}
const off = (o) => o.position.set(0, -50, 0);
function resetRoom() { // clean bedroom + porch state every frame; shots turn on only what they use
  const B = S.room, h = B.hero; B.chairK.g.rotation.y = -0.2; resetKnit(h, B.kit); h.root.position.set(0, 0, 0);
  for (const x of [B.sw, B.sw1, B.dust, ...B.rings]) x.visible = false; off(B.pup.root); off(B.kitty.root); B.pup.root.rotation.set(0, 0, 0);
  B.chairK.g.visible = false; B.clockSet.visible = false; B.sw3.visible = B.sw10.visible = false; B.chair.g.visible = false;
  setSpeedRings(B.krings, false, 0); growScarf(B.scarf, 0); B.counter.material.map = B.counterTex[198];
  const P = S.porch; P.letters.forEach((l) => (l.visible = false)); P.tn.flyer.visible = false; wearTurtleneck(P.tn, false); if (P.mail.root.userData.thumb) P.mail.root.userData.thumb.visible = false;
}
const R = () => S.room;
const chantShot = (c0, end) => ({ t: [c0 - 0.15, end], set: 'room', chant: true, shake: true, cam: [[0, 3.6, 11.2], [0, 3.7, 10.4], [0, 5.3, 0], [0, 5.3, 0], 44],
  act(S, lt, t) { chantKnit(R().hero, R().kit, t, c0); } });

// club hero has his own elbowed arms: give his hand anchors a pair of needles (local -y points out of the hand) and a red stub
function clubNeedles(h) {
  const wood = mat('#E2C28E', { r: 0.5 });
  [[h.handL, 1], [h.handR, -1]].forEach(([a, s]) => {
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 10), wood); n.position.set(-s * 0.18, -0.55, 0.22); n.rotation.set(0.5, 0, s * 0.55); n.castShadow = true; a.add(n);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), mat('#1D79D9', { r: 0.4 })); bead.position.y = 0.85; n.add(bead);
  });
  const stub = rbox(0.62, 0.7, 0.14, COL.red, { knit: true }); stub.position.set(-0.18, -0.55, 0.15); h.handL.add(stub);
}

// ---------- frozen lake ----------
const K = () => S.lake;
function lakeBase(o) { // every lake shot sets the whole set state from these, so frames render alone
  const set = K();
  L.setPartyLights(set, o.lights); L.setThermo(set, o.thermo ?? 0); L.setIcicles(set, o.ice ?? 0); L.setScarf(set, o.scarf ?? 0);
  L.setHeaters(set, o.ht ?? 0, o.off ?? 1e9); L.fireworks(set, o.fwT ?? 0, o.fw ?? 0, o.fwA); L.heroKnit(set, o.ht ?? 0, 0);
  resetKnit(set.hero, set.kit); set.bouncer.root.visible = false; set.crowd.forEach((c) => (c.root.visible = true));
}
const COLD = { lights: 0, thermo: 1, ice: 1, ht: 9, off: 0 };
// hide dancers standing on the camera's sight line (start and end of the move), so nothing walls the lens
function clearView(cam, r, kMax = 1) {
  const seg = (a, b, x, z) => { const dx = b[0] - a[0], dz = b[2] - a[2], k = clamp01(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz)); return k > kMax ? 1e9 : Math.hypot(x - a[0] - k * dx, z - a[2] - k * dz); };
  K().crowd.forEach((c) => { const [x, z] = c.home; if (Math.min(seg(cam[0], cam[2], x, z), seg(cam[1], cam[3], x, z)) < r) { c.root.visible = false; c.puffs.forEach((m) => (m.visible = false)); } });
}
function porchKnit(t, speed) { const h = K().hero; L.heroKnit(K(), t, 1); knitPose(h, K().kit, t, speed, { yarn: false }); h.setFace(speed > 6 ? 'determined' : 'flat'); }
function lakeBouncer(t, walkIn) { // walks in along the bank to his spot by the porch steps, then folds his arms and asks
  const b = K().bouncer, [x, y, z] = L.bouncerSpot.pos; b.root.visible = true; b.pelvis.position.set(0, 2, 0); b.torso.rotation.set(0, 0, 0); b.head.rotation.set(0, 0, 0);
  const k = walkIn ? clamp01((t - walkIn) / 0.9) : 1;
  b.root.position.set(x + (1 - smooth(k)) * 6, y, z + (1 - smooth(k)) * 1.5); b.root.rotation.set(0, L.bouncerSpot.yaw - (1 - k) * 0.9, 0);
  if (k < 1) walkCycle(b, t * 11); else { crossArms(b); b.head.rotation.x = 0.05 * Math.sin(t * 2); }
  b.setFace(t > W('can', 1) - 0.1 ? 'determined' : 'flat');
}

// ---------- shots ----------
function buildShots() {
  return [
    { t: [0, W('except')], set: 'town', cam: CAM1, act(S, lt, t) { crowdDance(t); walkersOut(t); townPower(T(), 1); } },
    { t: [W('except'), CUES.chants[0] - 0.15], set: 'town', cam: [[-2.6, 4.7, 8.3], [-3.4, 4.6, 8.1], [-8.9, 4.5, 8], [-8.9, 4.5, 8], 40], dof: true, focusOn: () => T().hero.head,
      act(S, lt, t) { crowdDance(t); walkersOut(t); townPower(T(), 1); heroInWindow(t); } },
    chantShot(CUES.chants[0], W('they')),
    { t: [W('they'), W('they', 1)], set: 'office', cam: CAM_OFFICE, act(S, lt, t) { actOffice(S.office, lt, t); } },
    { t: [W('they', 1), W('they', 2)], set: 'weekend', cam: CAM_WEEKEND, act(S, lt, t) { actWeekend(S.weekend, lt, t); } },
    { t: [W('they', 2), W('me', 1)], set: 'library', cam: CAM_LIBRARY, act(S, lt, t) { actLibrary(S.library, lt, t); } },
    { t: [W('me', 1), W('and')], set: 'room', cam: [[-1.2, 4.0, 11.5], [-0.9, 3.9, 10.6], [1.0, 2.9, -1.5], [1.0, 2.9, -1.5], 44],
      act(S, lt, t) { const h = R().hero; R().chairK.g.visible = true; sitIn(h, R().chairK); knitPose(h, R().kit, t, 2); rollYarn(R().kit, [1.9, 2.6], [1.4, 4.8], Math.min(1, lt / 1.6)); h.setFace(lt < 0.5 ? 'flat' : 'smile'); } },
    { t: [W('and'), W('five')], set: 'lake', cam: L.LAKE_SHOTS.flashForward,
      act(S, lt, t) { lakeBase({ lights: 1, scarf: 1, ht: t, off: -9, fw: 1, fwT: t, fwA: L.FW_AREA.shore }); L.crowdWarm(K(), t); } },
    { t: [W('five'), W('two')], set: 'room', cam: [[-0.2, 4.0, 14.5], [-0.2, 3.9, 13.4], [-0.1, 3.5, 0], [-0.1, 3.5, 0], 42],
      act(S, lt, t) { R().clockSet.visible = true; const h = R().hero; h.root.position.set(0.6, 0, -1); fingerStretch(h, R().kit, lt);
        const ring = Math.sin(t * 90) * 0.06; R().clock.rotation.z = ring; R().bells.forEach((b) => (b.rotation.z = ring * 2)); } },
    { t: [W('two'), CUES.chants[1] - 0.15], set: 'room', cam: [[-4.5, 5.0, 10.5], [-4.1, 4.9, 9.6], [2.1, 4.0, -2.6], [2.1, 4.0, -2.6], 44],
      act(S, lt, t) { const h = R().hero; R().chairK.g.visible = true; R().chairK.g.rotation.y = 0.5; sitIn(h, R().chairK); knitPose(h, R().kit, t, 9, { stub: false, yarn: false });
        growScarf(R().scarf, 0.08 + 0.92 * clamp01(lt / 1.5)); R().counter.material.map = R().counterTex[t < W('hundred', 1) + 0.25 ? 198 : t < W('before') ? 199 : 200]; h.setFace('determined'); } },
    chantShot(CUES.chants[1], W('knit', 1)),
    { t: [W('knit', 1), W('i', 1)], set: 'room', cam: [[0.6, 4.5, 14.2], [0.6, 4.4, 13.2], [0.5, 3.6, 0], [0.5, 3.6, 0], 44],
      act(S, lt, t) { holdUpScarf(R().hero, R().kit, lt); R().hero.setFace(t > W('too') ? 'determined' : 'smile'); const sw = R().sw3; sw.visible = true; sw.position.set(1.75, 0.8, 3.0); sw.scale.setScalar(0.7); sw.rotation.set(Math.PI / 2, 0, 0.12 * Math.sin(t * 3)); } },
    { t: [W('i', 1), W('the', 2)], set: 'room', cam: [[2.0, 2.6, 8.2], [1.6, 2.4, 7.4], [0.2, 1.5, 0], [0.2, 1.5, 0], 42],
      act(S, lt, t) { off(R().hero.root); const d = R().pup; d.root.position.set(0, 0.08, 0); d.root.rotation.y = 1.2; d.tail.rotation.set(-0.6, Math.sin(t * 18) * 0.5, 0); d.head.rotation.z = 0.1 * Math.sin(t * 3); } },
    { t: [W('the', 2), W('the', 3)], set: 'room', cam: [[-0.6, 1.9, 9.5], [0.2, 1.9, 9.0], [-0.6, 1.3, 0], [0.4, 1.3, 0], 42],
      act(S, lt, t) { off(R().hero.root); const c = R().kitty; c.root.position.set(-1.5 + lt * CAT_PACE, 0, 0); c.root.rotation.y = Math.PI / 2; catWalk(c, lt); } },
    { t: [W('the', 3), W('the', 4)], set: 'porch', cam: [[0, 4.4, 16], [0, 4.3, 15], [0, 3.8, 0], [0, 3.8, 0], 44],
      act(S, lt, t) { const m = S.porch.mail; m.root.position.set(0, 0.6, 0.5); idle(m, t, 1); m.setFace(t < W('sweater', 2) + 0.05 ? 'shock' : 'smile'); sweaterLand(S.porch.tn, t, W('sweater', 2) + 0.05); } },
    { t: [W('the', 4), W('the', 5)], set: 'porch', cam: [[0, 4.4, 14], [0, 4.4, 13.2], [0, 3.9, 0], [0, 3.9, 0], 44],
      act(S, lt, t) { const m = S.porch.mail; m.root.position.set(0, 0.6, 0.5); idle(m, t, 1); wearTurtleneck(S.porch.tn, true); thumbsUp(m, t); m.setFace('smile'); } },
    { t: [W('the', 5), CUES.chants[2] - 0.15], set: 'porch', cam: [[-0.3, 5.6, 12.5], [-0.4, 5.6, 11.6], [-0.5, 5.1, 0.5], [-0.5, 5.1, 0.5], 40], dof: true, focusOn: () => S.porch.mail.head,
      act(S, lt, t) { const m = S.porch.mail; m.root.position.set(0, 0.6, 0.5); idle(m, t, 1); wearTurtleneck(S.porch.tn, true); thumbsUp(m, t); m.setFace(t > W('cosy') ? 'blink' : 'smile'); } },
    chantShot(CUES.chants[2], W('knit', 3)),
    { t: [W('knit', 3), W('i', 2)], set: 'room', blur: 4, cam: [[0, 4.2, 11.5], [0, 4.1, 10.4], [0, 3.7, 0], [0, 3.7, 0], 44],
      act(S, lt, t) { const h = R().hero; knitPose(h, R().kit, t, 12); h.setFace('determined'); setSpeedRings(R().krings, true, t, handsCenter(h));
        const sw = R().sw10; sw.visible = true; sw.position.set(1.35, 0.8, 3.0); sw.scale.setScalar(0.7); sw.rotation.set(Math.PI / 2, 0, 0); } },
    { t: [W('i', 2), W('then')], set: 'room', blur: 4, cam: [[1.1, 3.0, 5.2], [1.0, 3.0, 4.7], [0, 3.4, 1.7], [0, 3.4, 1.7], 44],
      act(S, lt, t) { knitPose(R().hero, R().kit, t, 16, { ghost: 1, whip: 0.45, stubLen: 0.6 }); R().hero.setFace('determined'); } },
    { t: [W('then'), W('the', 7)], set: 'club', cam: CLUB.door, act(S, lt, t) { actTryoutsDoor(S.club, lt, t); } },
    { t: [W('the', 7), W('the', 8)], set: 'club', cam: CLUB.floor, act(S, lt, t) { actDanceFloor(S.club, lt, t); } },
    { t: [W('the', 8), W('the', 9)], set: 'club', cam: CLUB.louderSpeaker, act(S, lt, t) { actLouder(S.club, lt, t, W('home')); } },
    { t: [W('the', 9), W('next')], set: 'club', cam: CLUB.louderWide, act(S, lt, t) { actLouder(S.club, lt, t, W('home')); } },
    { t: [W('next'), W('i', 6)], set: 'club', cam: CLUB.bouncerCU, dof: true, focusOn: () => S.club.bouncer.head, act(S, lt, t) { actBouncerCU(S.club, lt, t, W('can')); } },
    { t: [W('i', 6), W('but')], set: 'club', cam: CLUB.heroCU, dof: true, focusOn: () => S.club.hero.head, stamp: W('rejected'), act(S, lt, t) { actHeroCU(S.club, lt, t); } },
    { t: [W('but'), W('the', 13)], set: 'lake', cam: L.LAKE_SHOTS.party,
      act(S, lt, t) { lakeBase({ lights: 1, fw: 1, fwT: t, ht: t }); L.crowdParty(K(), t); } },
    { t: [W('the', 13), W('four', 1)], set: 'lake', cam: S_HEAT,
      act(S, lt, t) { lakeBase({ lights: 1, ht: t, off: W('heaters') + 0.15 }); L.crowdParty(K(), t); clearView(this.cam, 4.5); } },
    { t: [W('four', 1), CUES.mute[0]], set: 'lake', cam: [[1.5, 21, 9], [1.8, 20.2, 6.5], [4.2, 3.6, -26], [4.2, 3.6, -26], 44],
      act(S, lt, t) { const k = clamp01(lt / 2.6); lakeBase({ lights: 0, thermo: 0.35 + 0.65 * k, ice: 0.3 + 0.7 * k, ht: 9, off: 0 }); L.crowdFreeze(K(), t); clearView(this.cam, 4, 0.3); } },
    { t: [CUES.mute[0], W('then', 1)], set: 'lake', cam: L.LAKE_SHOTS.shivering,
      act(S, lt, t) { lakeBase(COLD); L.crowdFreeze(K(), t); } },
    { t: [W('then', 1), CUES.chants[3] - 0.15], set: 'lake', cam: L.LAKE_SHOTS.porchPush,
      act(S, lt, t) { lakeBase(COLD); L.crowdFreeze(K(), t); porchKnit(t, 0.8); } },
    { t: [CUES.chants[3] - 0.15, W('one', 2)], set: 'lake', chant: true, shake: true, blur: 3, cam: L.LAKE_SHOTS.clickClack,
      act(S, lt, t) { const k = L.scarfMarks(K()).crowdStart * clamp01((t - CUES.chants[3]) / (W('one', 2) - CUES.chants[3])); lakeBase({ ...COLD, scarf: k }); porchKnit(t, 14); L.crowdFreeze(K(), t); } },
    { t: [W('one', 2), W('the', 14)], set: 'lake', top: false, cam: L.LAKE_SHOTS.scarfTopDown,
      act(S, lt, t) { const m = L.scarfMarks(K()).crowdStart, k = m + (1 - m) * clamp01(lt / 1.6); lakeBase({ ...COLD, scarf: k }); L.crowdByScarf(K(), t, k); } },
    { t: [W('the', 14), W('the', 16)], set: 'lake', cam: L.LAKE_SHOTS.warm,
      act(S, lt, t) { lakeBase({ lights: 1, scarf: 1, ht: 9, off: 0, fw: 1, fwT: t, ice: 0.5, fwA: L.FW_AREA.shore }); L.crowdWarm(K(), t); } },
    { t: [W('the', 16), W('no')], set: 'lake', cam: [[-18, 7.4, 18.6], [-17.2, 7.3, 19.3], [3.0, 4.6, 35.1], [3.0, 4.6, 35.1], 40],
      act(S, lt, t) { lakeBase({ lights: 1, scarf: 1, ht: 9, off: 0, ice: 0.5 }); L.crowdWarm(K(), t); porchKnit(t, 2); lakeBouncer(t, W('the', 16)); } },
    { t: [W('no'), W('which')], set: 'lake', cam: [[1.4, 8.4, 29.6], [1.2, 8.3, 30.4], [0, 7.2, 38.6], [0, 7.2, 38.6], 38], dof: true, focusOn: () => K().hero.head,
      act(S, lt, t) { lakeBase({ lights: 1, scarf: 1, ht: 9, off: 0, ice: 0.5 }); L.crowdWarm(K(), t); porchKnit(t, 2); lakeBouncer(t, 0); } },
    { t: [W('which'), 999], set: 'town', cam: [CAM1[1], CAM1[0], CAM1[3], CAM1[2], 44], // ends on frame 0's camera: the loop
      act(S, lt, t) { crowdDance(t); walkersOut(0); townPower(T(), 1); } }, // walkers back at their doors: the cut to frame 0 matches
  ];
}

// ---------- render ----------
let S_HEAT; // heater close-up camera, found from the set layout at init
let glr, ctx, composer, renderPass, bokeh, S, camera, SHOTS, CHARS;
function shotAt(t) { return SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) || SHOTS[SHOTS.length - 1]; }
function noise(t, s) { return Math.sin(t * 6.1 * 2 * Math.PI + s) * 0.6 + Math.sin(t * 9.7 * 2 * Math.PI + s * 2) * 0.4; }
function setState(t, sh) {
  const lt = t - sh.t[0]; const dur = Math.min(sh.t[1], CUES.duration) - sh.t[0]; const k = smooth(clamp01(lt / dur));
  for (const c of CHARS) { resetPose(c); c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.setFace('smile'); }
  resetRoom(); hide(T().hero); hide(T().judge); T().strap.visible = false; T().gap.visible = false; T().gapLight.intensity = 0; townPower(T(), 1, false);
  sh.act(S, lt, t);
  const [from, to, lf, lt2, fov] = sh.cam; const p = lerp3(from, to, k); const look = lerp3(lf, lt2, k);
  if (sh.shake) { p[0] += noise(t, 1) * 0.05; p[1] += noise(t, 2) * 0.05; look[0] += noise(t, 3) * 0.04; }
  camera.fov = fov; camera.up.set(0, sh.top ? 0 : 1, sh.top ? -1 : 0); camera.position.set(...p); camera.lookAt(...look); camera.updateProjectionMatrix();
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

// captions: 1-3 word chunks, current word yellow, solid box at 69 % height; chant in caps in the hero colour
let CHUNKS = [];
function buildChunks(words) {
  const out = []; let cur = [];
  words.forEach((w, i) => { cur.push(w); const end = w.brk || i === words.length - 1; if (cur.length === 3 || end) { out.push(cur); cur = []; } });
  return out.map((ws, i) => ({ ws, s: ws[0].s, e: Math.min(ws[ws.length - 1].e + 0.35, out[i + 1] ? out[i + 1][0].s : 1e9) }));
}
function box(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function drawCaption(t) {
  const chant = CUES.chants.find((c) => t >= c && t < c + CHANT_LEN);
  ctx.textBaseline = 'middle';
  if (chant !== undefined) {
    ctx.font = '900 64px "Segoe UI Black", "Segoe UI", sans-serif'; const w = ctx.measureText(CHANT_TXT).width;
    ctx.fillStyle = '#141619'; box(540 - w / 2 - 22, 1322 - 46, w + 44, 92, 14);
    ctx.lineWidth = 6; ctx.strokeStyle = '#141619'; ctx.fillStyle = COL.chant; ctx.textAlign = 'center'; ctx.strokeText(CHANT_TXT, 540, 1324); ctx.fillText(CHANT_TXT, 540, 1324); return;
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
  S = { room: buildRoomKit(), porch: buildPorch(), town: buildTown(), office: buildOffice(), weekend: buildWeekend(), library: buildLibrary(), club: buildClub(), lake: L.buildLake() };
  { const set = S.lake; set.kit = addKnitKit(set.hero); const b = makeBouncer(); pinkSweater(b); set.scene.add(b.root); set.bouncer = b; const hp = set.heaters[0].g.position; S_HEAT = [[hp.x + 7, 8, hp.z + 8], [hp.x + 6.2, 7.6, hp.z + 7], [hp.x, 4.4, hp.z - 0.5], [hp.x, 4.4, hp.z - 0.5], 42]; }
  clubNeedles(S.club.hero);
  dressTown(S.town); S.porch.tn = turtleneck(S.porch.mail);
  CHARS = [S.room.hero, S.porch.mail, S.town.hero, S.town.judge, ...S.town.crowd, ...S.town.walkers];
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
