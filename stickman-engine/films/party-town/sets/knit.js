// Party Town knitting kit: needles, yarn, scarves, armchair, cat, animal sweaters, the mailman's turtleneck, speed rings.
// Every pose function sets all the state it owns from t, so frames render in any order.
import { THREE, rbox, mat, canvasTex, faceCache, knit as knitNormal, knitTube, setTubeProgress, COL, D2R, clamp01, smooth, lerp } from '../lib.js';

const Y = new THREE.Vector3(0, 1, 0);
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const YARN = COL.red, WOOD = '#E6C48F', BEAD = '#1D79D9', MUSTARD = '#E6B84A';
const SPARK = ['#FFE14D', '#FF7A5C', '#FFFFFF', '#FFB020'];
const NL = 2.1, NB = 0.7, NF = NL - NB; // needle length, part behind the grip (bead end), part in front (tip end)
const BALL_R = 0.45, SEAT = 1.6;

function mesh(geo, m) { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; return o; }
function aim(o, p, dir) { o.position.copy(p); o.quaternion.setFromUnitVectors(Y, dir.clone().normalize()); } // +Y-built object from p along dir
const ease = (a, b, x) => smooth(clamp01((x - a) / (b - a)));

// ---------- arms ----------
// pitch: degrees forward from hanging (90 = straight ahead); roll: degrees, + swings the hand away from the body
function armPose(h, side, pitch, roll) { (side > 0 ? h.armL : h.armR).rotation.set(-pitch * D2R, 0, roll * D2R * side); }
function handPt(arm, y = -1.5, z = 0) { arm.updateMatrix(); return v3(0, y, z).applyMatrix4(arm.matrix); } // torso-local
function toRoot(h, p) { h.torso.updateMatrix(); h.pelvis.updateMatrix(); return p.clone().applyMatrix4(h.torso.matrix).applyMatrix4(h.pelvis.matrix); }
function baseBody(h, t) { // whatever a pose does not set, reset (pelvis height respects sitIn)
  h.pelvis.position.set(0, h.root.userData.sitting ? SEAT + 1 : 2, 0); h.pelvis.rotation.set(0, 0, 0);
  h.torso.rotation.set(0, 0, 0); h.torso.scale.set(1, 1 + 0.012 * Math.sin(t * Math.PI), 1); h.head.rotation.set(0, 0, 0);
  if (!h.root.userData.sitting) { h.legL.rotation.set(0, 0, 0); h.legR.rotation.set(0, 0, 0); }
  h.armL.position.set(1.5, 2, 0); h.armR.position.set(-1.5, 2, 0);
}

// ---------- sparks / puffs ----------
function makeBurst(parent, n, colors, w = 0.06) {
  return Array.from({ length: n }, (_, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, w), new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, toneMapped: false, depthWrite: false }));
    m.visible = false; parent.add(m); return m;
  });
}
// k: seconds since the hit. Lines fly out of origin mostly in the picture plane and fade within `life`.
function burst(list, origin, k, o = {}) {
  const life = o.life ?? 0.25, spd = o.speed ?? 6, len = o.len ?? 0.5, on = k >= 0 && k < life;
  list.forEach((m, i) => {
    m.visible = on; if (!on) return;
    const a = (i / list.length) * Math.PI * 2 + 0.35 * Math.sin(i * 12.99) + (o.rot ?? 0);
    const dir = v3(Math.cos(a), Math.sin(a) * (o.squashY ?? 1), 0.3 * Math.sin(i * 3.7)).normalize();
    const f = k / life, r = (o.r0 ?? 0.2) + spd * k * (0.75 + 0.5 * ((i * 0.618) % 1));
    m.position.copy(origin).addScaledVector(dir, r); m.quaternion.setFromUnitVectors(Y, dir);
    m.scale.set(1 - 0.5 * f, len * (1 - 0.6 * f), 1 - 0.5 * f); m.material.opacity = 1 - f * f;
  });
}

// ---------- the kit ----------
function needle(woodMat, beadMat) {
  const g = new THREE.Group();
  const shaft = mesh(new THREE.CylinderGeometry(0.075, 0.075, NL, 14), woodMat); shaft.position.y = NL / 2 - NB; g.add(shaft);
  const tip = mesh(new THREE.ConeGeometry(0.075, 0.22, 14), woodMat); tip.position.y = NF + 0.11; g.add(tip);
  const bead = mesh(new THREE.SphereGeometry(0.16, 18, 12), beadMat); bead.position.y = -NB - 0.1; g.add(bead);
  return g;
}
function yarnBall(r) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(r, 28, 18), mat(YARN, { knit: true })));
  const wrapM = mat('#B82C22', { r: 0.9 });
  [[0, 0, 0], [1.1, 0.3, 0], [0.4, 1.2, 0.6], [2.0, 0.8, 1.3], [0.9, 2.2, 0.2]].forEach(([x, y, z]) => {
    const w = mesh(new THREE.TorusGeometry(r * 0.985, 0.035, 6, 40), wrapM); w.rotation.set(x, y, z); g.add(w);
  });
  return g;
}
function finishedScarf() { // a short striped scarf, held across both fists (long axis = local x)
  const g = new THREE.Group();
  const body = rbox(3.7, 0.66, 0.13, YARN, { knit: true }); g.add(body);
  for (const x of [-1.05, -0.75, 0.75, 1.05]) { const s = rbox(0.16, 0.68, 0.15, '#F2EFE8', { knit: true }); s.position.x = x; g.add(s); }
  for (let i = 0; i < 4; i++) for (const sx of [1, -1]) { // fringe hanging under the ends, outside the fists
    const f = rbox(0.07, 0.42, 0.07, YARN); f.position.set(sx * (1.36 + i * 0.12), -0.5, 0); g.add(f);
  }
  return g;
}
export function addKnitKit(h) {
  const woodMat = new THREE.MeshStandardMaterial({ color: WOOD, roughness: 0.45, transparent: true }); // own materials: ghosting must not touch others
  const beadMat = new THREE.MeshStandardMaterial({ color: BEAD, roughness: 0.3, transparent: true });
  const needles = [needle(woodMat, beadMat), needle(woodMat, beadMat)]; h.torso.add(...needles);
  const stub = new THREE.Group(); const sm = rbox(0.38, 1, 0.12, YARN, { knit: true, radius: 0.04 }); sm.position.y = -0.5; stub.add(sm);
  const rib = rbox(0.42, 0.12, 0.15, '#B82C22', { knit: true, radius: 0.04 }); rib.position.y = -0.06; stub.add(rib); h.torso.add(stub);
  const ball = yarnBall(BALL_R); h.root.add(ball);
  const strandM = mat(YARN);
  const strand = Array.from({ length: 30 }, () => { const m = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), strandM); h.root.add(m); return m; });
  const loops = Array.from({ length: 7 }, () => { const m = mesh(new THREE.TorusGeometry(0.42, 0.028, 6, 32, Math.PI * 1.4), strandM); m.castShadow = false; h.torso.add(m); return m; });
  const sparks = makeBurst(h.torso, 10, SPARK, 0.09);
  const pops = makeBurst(h.torso, 7, ['#FFFFFF', '#FFF7B0'], 0.05);
  const fingers = [h.armL, h.armR].map((arm, ai) => {
    const g = new THREE.Group(); g.visible = false; arm.add(g);
    const nubs = [-0.33, -0.11, 0.11, 0.33].map((x) => { const p = new THREE.Group(); p.position.set(x, -1.95, 0.1); const n = rbox(0.19, 0.42, 0.26, COL.skin, { r: 0.6 }); n.position.y = -0.2; p.add(n); g.add(p); return p; });
    const th = rbox(0.24, 0.36, 0.26, COL.skin, { r: 0.6 }); th.position.set(ai ? 0.56 : -0.56, -1.55, 0.15); g.add(th);
    return { g, nubs };
  });
  const finished = finishedScarf(); finished.visible = false; h.torso.add(finished);
  return { hero: h, needles, woodMat, beadMat, stub, ball, ballHome: v3(1.8, BALL_R, 1.9), strand, loops, sparks, pops, fingers, finished, _start: v3(), _cross: v3(), _speed: 0, _t: 0, _whip: 0 };
}
function kitShow(kit, o) {
  kit.needles.forEach((n) => (n.visible = !!o.needles)); kit.stub.visible = !!o.stub; kit.ball.visible = o.ball !== false;
  kit.strand.forEach((s) => (s.visible = o.strand !== false)); kit.fingers.forEach((f) => (f.g.visible = !!o.fingers));
  kit.finished.visible = !!o.finished; kit.loops.forEach((l) => (l.visible = false));
  kit.sparks.forEach((s) => (s.visible = false)); kit.pops.forEach((s) => (s.visible = false));
  kit.woodMat.opacity = kit.beadMat.opacity = 1; kit.woodMat.depthWrite = kit.beadMat.depthWrite = true;
  kit.ball.position.copy(kit.ballHome); kit.ball.rotation.set(0, 0, 0); kit.ball.scale.setScalar(1);
}
// needles gripped in the fists (grip at hand-local y=-1.5), pointing along dL / dR (torso-local); depth-split so they pass, never pierce
function placeNeedles(h, kit, dL, dR, sep = 0.11) {
  dL.normalize(); dR.normalize();
  const gL = handPt(h.armL), gR = handPt(h.armR), zm = (gL.z + gR.z) / 2; gL.z = zm + sep; gR.z = zm - sep; // two fixed depth planes
  aim(kit.needles[0], gL, dL); aim(kit.needles[1], gR, dR);
  let best = 1e9, bu = 0, bv = 0; const a = v3(), b = v3();
  for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) {
    a.copy(gL).addScaledVector(dL, (i / 24) * NF); b.copy(gR).addScaledVector(dR, (j / 24) * NF);
    const d = a.distanceToSquared(b); if (d < best) { best = d; bu = (i / 24) * NF; bv = (j / 24) * NF; }
  }
  kit._cross.copy(gL).addScaledVector(dL, bu).add(b.copy(gR).addScaledVector(dR, bv)).multiplyScalar(0.5);
  return { gL, gR, dL, dR, uR: bv };
}
function hangStub(kit, P, len) { // stub threaded on the back (right-hand) needle midway between the fists, hanging straight down
  const mx = (P.gL.x + P.gR.x) / 2, u = clamp01((mx - P.gR.x) / P.dR.x / NF) * NF;
  kit.stub.position.copy(P.gR).addScaledVector(P.dR, u).add(v3(0, 0.02, 0)); kit.stub.scale.set(1, len, 1); kit.stub.rotation.set(0, 0, 0);
  kit.stub.visible = kit.stub.visible && len > 0.01;
  return kit.stub.position.clone().add(v3(0, -len + 0.05, 0));
}
// yarn strand: from start (root-local) down to the floor and along it to the ball; whip = lateral wave amplitude
function layStrand(h, kit) {
  const S = kit._start, B = kit.ball.position, r = BALL_R * kit.ball.scale.x, t = kit._t, A = kit._whip;
  const sit = !!h.root.userData.sitting;
  const F = v3(lerp(S.x, B.x, 0.45), 0.03, Math.max(lerp(S.z, B.z, 0.45), S.z + (sit ? 0.45 : 0.2)));
  const S2 = v3(S.x + (B.x - S.x) * 0.08, S.y - 0.55, S.z + (sit ? 0.3 : 0.12));
  const toB = v3(B.x - F.x, 0, B.z - F.z); const dist = toB.length(); toB.normalize();
  const E = v3(B.x - toB.x * r * 0.6, r * 0.35, B.z - toB.z * r * 0.6);
  const curve = new THREE.CatmullRomCurve3([S, S2, F, E]);
  const n = kit.strand.length, pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = curve.getPointAt(u);
    if (A > 0) { const w = Math.pow(1 - u, 1.6) * A; p.x += w * Math.sin(u * 17 - t * 38); p.z += w * 0.6 * Math.cos(u * 13 - t * 31); p.y += w * 0.5 * Math.sin(u * 11 - t * 29); }
    p.y = Math.max(p.y, 0.035); pts.push(p);
  }
  kit.strand.forEach((m, i) => { const a = pts[i], b = pts[i + 1], d = b.clone().sub(a); const l = d.length(); aim(m, a, d.lengthSq() > 1e-8 ? d : Y); m.scale.set(1, l + 0.02, 1); m.position.addScaledVector(d, 0.5); });
  return dist;
}

// for any shot of a kitted hero that uses no pose from this module: hide the kit, stand up, put the shoulders back
export function resetKnit(h, kit) {
  standUp(h); h.armL.position.set(1.5, 2, 0); h.armR.position.set(-1.5, 2, 0);
  if (kit) { kitShow(kit, { ball: false, strand: false }); kit.stub.visible = false; }
}

// ---------- 2. knitting ----------
// speed: clicks per second (2 calm, 8+ frantic). o.ghost 0..1 fades the needles out (speed blur), o.whip sets the yarn whip.
export function knitPose(h, kit, t, speed = 2, o = {}) {
  baseBody(h, t);
  const ph = t * speed * Math.PI, s = Math.sin(ph), fr = clamp01((speed - 3) / 6);
  kitShow(kit, { needles: true, stub: o.stub !== false, ball: o.yarn !== false, strand: o.yarn !== false });
  h.torso.rotation.x = 0.05 + 0.015 * Math.sin(t * 1.3);
  const jit = fr * 2.5;
  h.armL.position.z = h.armR.position.z = 0.2; // shoulders hunch forward over the work (keeps the upper arms out of the chest)
  armPose(h, 1, 66 + 2 * s + jit * Math.sin(t * 37), -18 + 1.2 * s);
  armPose(h, -1, 66 - 2 * s + jit * Math.sin(t * 41 + 1), -18 - 1.2 * s);
  h.head.rotation.set(0.26 + 0.05 * Math.abs(s) * (1 - 0.5 * fr), 0.05 * Math.sin(t * 0.8), 0.03 * Math.sin(t * 1.1));
  const tilt = 0.13 * s;
  const P = placeNeedles(h, kit, v3(-1, 0.55 + tilt, 0), v3(1, 0.55 - tilt, 0), 0.13);
  const start = hangStub(kit, P, o.stubLen ?? (h.root.userData.sitting ? 0.75 : 1.0));
  kit._t = t; kit._speed = speed; kit._whip = o.whip ?? fr * 0.22;
  const g = o.ghost ?? 0;
  if (g > 0) { kit.woodMat.opacity = kit.beadMat.opacity = 1 - g; kit.woodMat.depthWrite = kit.beadMat.depthWrite = g < 0.5; kit.needles.forEach((n) => (n.visible = g < 0.98)); }
  if (kit._whip > 0.3) kit.loops.forEach((l, i) => { // flicking loops of yarn around the work
    const a = t * (9 + i * 2.3) + i * 1.9; l.visible = true;
    l.position.copy(kit._cross).add(v3(Math.cos(a) * (0.35 + 0.08 * i), Math.sin(a * 1.3) * 0.4 - 0.1, 0.3 + 0.12 * Math.sin(a)));
    l.rotation.set(Math.sin(a) * 0.6, Math.cos(a * 0.7) * 0.8, a * 1.7); l.scale.setScalar(0.7 + 0.25 * Math.sin(a * 2.1));
  });
  kit._start.copy(toRoot(h, kit.stub.visible ? start : kit._cross));
  layStrand(h, kit);
  return kit;
}
// call after knitPose/chantKnit: the ball rolls from -> to ([x, z], hero-root-local) at progress k, unrolling (shrinks a little)
export function rollYarn(kit, from, to, k) {
  const h = kit.hero, d = v3(to[0] - from[0], 0, to[1] - from[1]), L = d.length() * k, sc = 1 - 0.25 * clamp01(k);
  kit.ball.scale.setScalar(sc); kit.ball.position.set(lerp(from[0], to[0], k), BALL_R * sc, lerp(from[1], to[1], k));
  if (L > 0) kit.ball.quaternion.setFromAxisAngle(v3(d.z, 0, -d.x).normalize(), L / (BALL_R * sc));
  layStrand(h, kit);
}

// ---------- 3. CLICK-CLACK chant ----------
export const CLACK = 0.327;
export function chantKnit(h, kit, t, c0) {
  baseBody(h, t); kitShow(kit, { needles: true, ball: false, strand: false });
  const k1 = t - c0, k2 = k1 - CLACK;
  const hit = (x) => (x < -0.13 ? 0 : x < 0 ? smooth(1 + x / 0.13) : Math.exp(-x * 11));
  let s = Math.max(hit(k1), hit(k2));
  if (k2 > 0) s = Math.max(s, 0.82 + 0.03 * Math.sin(t * 31) * Math.exp(-k2 * 3)); // then holds the cross, trembling
  const wind = k1 < -0.13 ? 0.5 + 0.5 * Math.sin(t * 5) : 0; // before the chant: small ready bob
  armPose(h, 1, lerp(118, 136, s) - wind * 3, lerp(4, -9, s));
  armPose(h, -1, lerp(118, 136, s) - wind * 3, lerp(4, -9, s));
  h.head.rotation.set(-0.06 - 0.16 * s, 0, 0.02 * Math.sin(t * 3));
  h.torso.rotation.x = -0.03 - 0.05 * s; h.pelvis.position.y += 0.1 * s;
  h.setFace('shout');
  const P = placeNeedles(h, kit, v3(lerp(-0.35, -0.95, s), 1, 0.06), v3(lerp(0.35, 0.95, s), 1, 0.06), 0.1);
  kit.stub.visible = false;
  const kh = k2 >= 0 ? k2 : k1;
  burst(kit.sparks, kit._cross, kh, { life: 0.25, speed: 7, len: 0.55, rot: k2 >= 0 ? 0.3 : 0 });
  kit._t = t; kit._speed = 0; kit._whip = 0;
  return s;
}

// ---------- finger stretches (5 a.m.) ----------
// 2.4 s loop: fists pressed together pushing out (knuckle pops), then arms out wide wiggling blocky fingers
export function fingerStretch(h, kit, t) {
  baseBody(h, t); kitShow(kit, { fingers: true, ball: false, strand: false });
  const c = ((t % 2.4) + 2.4) % 2.4;
  const m = c < 1.15 ? 0 : c < 1.45 ? ease(1.15, 1.45, c) : c < 2.15 ? 1 : 1 - ease(2.15, 2.4, c);
  const push = c < 1.15 ? Math.sin((c / 1.15) * Math.PI) : 0;
  h.armL.position.z = h.armR.position.z = 0.2 * (1 - m);
  armPose(h, 1, lerp(72 + 6 * push, 84, m), lerp(-26.5, 34, m));
  armPose(h, -1, lerp(72 + 6 * push, 84, m), lerp(-26.5, 34, m));
  h.torso.rotation.x = -0.05 * push; h.head.rotation.set(-0.08 * push + 0.05 * m, 0, 0.06 * Math.sin(t * 2));
  kit.fingers.forEach((f, fi) => f.nubs.forEach((n, i) => { n.rotation.x = m > 0.5 ? 0.55 * Math.sin(t * 15 + i * 1.4 + fi) : 1.25; }));
  const pop = [0.35, 0.6, 0.85].map((x) => c - x).filter((k) => k >= 0).pop() ?? -1;
  const mid = handPt(h.armL, -2.1).add(handPt(h.armR, -2.1)).multiplyScalar(0.5).add(v3(0, 0.3, 0.3));
  burst(kit.pops, mid, pop, { life: 0.2, speed: 5, len: 0.35, r0: 0.35 });
  h.setFace(m > 0.5 ? 'grin' : pop >= 0 && pop < 0.12 ? 'blinkDet' : 'determined');
}

// ---------- "Three minutes. Too slow." ----------
export function holdUpScarf(h, kit, t) {
  baseBody(h, t); kitShow(kit, { finished: true, ball: false, strand: false });
  armPose(h, 1, 80 + 2 * Math.sin(t * 2.2), 5); armPose(h, -1, 80 + 2 * Math.sin(t * 2.2), 5);
  h.torso.rotation.z = 0.025 * Math.sin(t * 7); h.head.rotation.set(0.12, 0.1 * Math.sin(t * 5.5), 0);
  const a = handPt(h.armL), b = handPt(h.armR);
  kit.finished.position.copy(a).add(b).multiplyScalar(0.5);
  kit.finished.quaternion.setFromUnitVectors(v3(1, 0, 0), a.clone().sub(b).normalize());
  h.setFace('determined');
}

// ---------- 4. armchair + sitting ----------
export function armchair(body = YARN, cushion = MUSTARD) {
  const g = new THREE.Group();
  const add = (w, hh, d, x, y, z, col, o = { knit: true }) => { const m = rbox(w, hh, d, col, o); m.position.set(x, y, z); g.add(m); return m; };
  add(6.2, 0.95, 1.92, 0, 0.775, -0.54, body);            // base, front face z=0.42 (shins hang just in front)
  add(4.5, 0.42, 1.32, 0, 1.39, -0.24, cushion);           // seat cushion, top y=1.6
  add(6.2, 4.7, 0.6, 0, 3.05, -1.2, body);                  // back
  add(4.5, 3.3, 0.3, 0, 3.25, -0.75, cushion);             // back cushion, front z=-0.6
  for (const sx of [1, -1]) {
    add(0.8, 2.3, 1.95, sx * 2.7, 1.85, -0.525, body);     // armrest
    const roll = mesh(new THREE.CylinderGeometry(0.47, 0.47, 2.05, 28), mat(body, { knit: true })); roll.rotation.x = Math.PI / 2; roll.position.set(sx * 2.7, 3.0, -0.5); g.add(roll);
    for (const z of [0.25, -1.3]) add(0.45, 0.32, 0.45, sx * 2.6, 0.16, z, '#6B4A2E', {});
  }
  for (const x of [-1.2, 0, 1.2]) { const b = mesh(new THREE.SphereGeometry(0.09, 12, 8), mat('#B8902E')); b.position.set(x, 3.9, -0.6); g.add(b); }
  return { g, seatY: SEAT };
}
function sitLegs(h) {
  if (h.root.userData.sitLegs) return h.root.userData.sitLegs;
  const pants = h.legL.children[0].material, shoe = h.legL.children[1].material;
  const g = new THREE.Group(); h.pelvis.add(g);
  for (const x of [0.5, -0.5]) {
    const th = rbox(1, 1, 2, null, { material: pants }); th.position.set(x, -0.5, 0.5); g.add(th);           // thigh: y -1..0, z -0.5..1.5
    const sh = rbox(0.99, 1.33, 0.99, null, { material: pants }); sh.position.set(x, -1.62, 1.0); g.add(sh); // shin
    const ft = rbox(1.0, 0.32, 1.12, null, { material: shoe, radius: 0.1 }); ft.position.set(x, -SEAT - 1 + 0.16, 1.06); g.add(ft); // shoe on the floor
  }
  h.root.userData.sitLegs = g; return g;
}
// call every frame the hero sits (sets root to the chair, pelvis height, bent legs); standUp() undoes it
export function sitIn(h, ch) {
  const L = sitLegs(h); L.visible = true; h.legL.visible = h.legR.visible = false; h.root.userData.sitting = true;
  h.root.position.copy(ch.g.position); h.root.rotation.set(0, ch.g.rotation.y, 0); h.pelvis.position.set(0, SEAT + 1, 0);
}
export function standUp(h) { if (h.root.userData.sitLegs) h.root.userData.sitLegs.visible = false; h.legL.visible = h.legR.visible = true; h.root.userData.sitting = false; h.pelvis.position.y = 2; }

// ---------- 5. cat ----------
faceCache.set('cateyes', canvasTex(256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  [84, 172].forEach((x) => {
    g.fillStyle = '#9BD14B'; g.beginPath(); g.ellipse(x, 112, 26, 20, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.ellipse(x, 112, 6, 18, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = 6; g.beginPath(); g.ellipse(x, 112, 26, 20, 0, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 9; g.beginPath(); g.moveTo(x - 28, 92 - (x < 128 ? -4 : 4)); g.lineTo(x + 28, 92 + (x < 128 ? -4 : 4)); g.stroke(); // smug lids
  });
  g.strokeStyle = '#3a2a1e'; g.lineWidth = 4;
  for (const sx of [1, -1]) for (const dy of [-8, 6]) { g.beginPath(); g.moveTo(128 + sx * 40, 190 + dy * 0.4); g.lineTo(128 + sx * 110, 186 + dy); g.stroke(); }
}));
export function cat(color = '#E8923A', dark = '#B9621F') {
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig);
  const body = rbox(0.8, 0.78, 1.6, color, { knit: true }); body.position.y = 1.04; rig.add(body);
  const legs = [[0.24, 0.56], [-0.24, 0.56], [0.24, -0.56], [-0.24, -0.56]].map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, 0.72, z); rig.add(p);
    const l = rbox(0.26, 0.62, 0.26, color); l.position.y = -0.31; p.add(l);
    const paw = rbox(0.28, 0.14, 0.3, '#F4EDE2', { radius: 0.05 }); paw.position.set(0, -0.65, 0.02); p.add(paw);
    return p;
  });
  const head = new THREE.Group(); head.position.set(0, 1.62, 0.92); rig.add(head);
  head.add(rbox(0.84, 0.72, 0.7, color, { radius: 0.1 }));
  const muzzle = rbox(0.4, 0.22, 0.12, '#F4EDE2', { radius: 0.05 }); muzzle.position.set(0, -0.2, 0.38); head.add(muzzle);
  const nose = rbox(0.12, 0.08, 0.06, '#E86A8A', { radius: 0.03 }); nose.position.set(0, -0.12, 0.45); head.add(nose);
  for (const sx of [1, -1]) {
    const ear = mesh(new THREE.ConeGeometry(0.2, 0.36, 4), mat(color)); ear.rotation.y = Math.PI / 4; ear.position.set(sx * 0.26, 0.5, -0.05); head.add(ear);
    const inner = mesh(new THREE.ConeGeometry(0.11, 0.24, 4), mat('#F2A0B0')); inner.rotation.y = Math.PI / 4; inner.position.set(sx * 0.26, 0.46, 0.04); head.add(inner);
  }
  for (const x of [-0.18, 0, 0.18]) { const st = rbox(0.1, 0.05, 0.3, dark, { radius: 0.02 }); st.position.set(x, 0.37, -0.12); head.add(st); }
  const fm = new THREE.MeshBasicMaterial({ transparent: true, map: faceCache.get('cateyes') }); fm.color.set(0xd8d8d8);
  const eyes = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), fm); eyes.position.set(0, 0.02, 0.352); head.add(eyes);
  const tail = new THREE.Group(); tail.position.set(0, 1.2, -0.72); rig.add(tail);
  const t1 = rbox(0.16, 0.8, 0.16, color); t1.position.y = 0.4; tail.add(t1);
  const tip = new THREE.Group(); tip.position.y = 0.78; tail.add(tip);
  const t2 = rbox(0.16, 0.5, 0.16, dark); t2.position.y = 0.23; tip.add(t2);
  for (const y of [0.25, 0.55]) { const r = rbox(0.18, 0.08, 0.18, dark, { radius: 0.03 }); r.position.y = y; t1.add(r); }
  return { root, rig, body, legs, head, tail, tip };
}
// strut in place (caller moves root along +z at about CAT_PACE units per second)
export const CAT_PACE = 1.5;
export function catWalk(c, t) {
  const ph = t * Math.PI * 2 * 1.5, s = Math.sin(ph);
  const sw = [s, -s, -s, s];
  c.legs.forEach((l, i) => { l.rotation.x = sw[i] * 0.42; });
  c.rig.position.y = 0.03 + 0.03 * Math.abs(Math.cos(ph)); // swing keeps the paw corners above the floor
  c.rig.rotation.z = 0.05 * s; c.rig.rotation.y = 0.04 * s;
  c.head.rotation.set(-0.12 + 0.05 * Math.sin(ph * 2), -0.06 * s, 0.05 * s); // chin up
  c.tail.rotation.set(-0.3, 0, 0.22 * Math.sin(ph * 0.5)); c.tip.rotation.x = 0.25 + 0.1 * Math.sin(ph);
}

// ---------- 6. animal sweaters ----------
function bboxOf(m) { m.geometry.computeBoundingBox(); return m.geometry.boundingBox.getSize(v3()); }
export function sweater(an, color = YARN, stripe = '#F2EFE8') {
  const body = an.body || an.root.children[0], sz = bboxOf(body);
  const hm = an.head.children[0], hz = an.head.position.z + hm.position.z - bboxOf(hm).z / 2; // back face of the head
  const front = Math.min(body.position.z + sz.z / 2, hz - 0.06), back = body.position.z - sz.z / 2 + sz.z * 0.2;
  const g = new THREE.Group(); g.position.set(body.position.x, body.position.y, 0); body.parent.add(g);
  const w = sz.x + 0.14, hh = sz.y + 0.14, d = front - back, zc = (front + back) / 2;
  const main = rbox(w, hh, d, color, { knit: true }); main.position.z = zc; g.add(main);
  for (const z of [front - 0.09, back + 0.09]) { const band = rbox(w + 0.07, hh + 0.07, 0.18, color, { knit: true }); band.position.z = z; g.add(band); }
  if (stripe) { const st = rbox(w + 0.035, hh + 0.035, Math.min(0.24, d * 0.2), stripe, { knit: true }); st.position.z = zc; g.add(st); }
  const bodyBottom = body.position.y - sz.y / 2;
  [...an.legs].sort((a, b) => b.position.z - a.position.z).slice(0, 2).forEach((leg) => { // short sleeves on the front legs
    const lm = leg.isMesh ? leg : leg.children[0], ls = bboxOf(lm);
    const top = bodyBottom - leg.position.y + 0.04; // leg-local y of the sweater hem
    const sl = rbox(ls.x + 0.12, 0.3, ls.z + 0.12, color, { knit: true }); sl.position.set(0, top - 0.15, 0); leg.add(sl);
  });
  return g;
}

// ---------- 7. the mailman's turtleneck ----------
export function turtleneck(m, color = MUSTARD, stripe = YARN) {
  const worn = [];
  const part = (parent, w, hh, d, x, y, z, col) => { const p = rbox(w, hh, d, col, { knit: true }); p.position.set(x, y, z); p.userData.home = p.position.clone(); parent.add(p); worn.push(p); return p; };
  part(m.torso, 2.26, 2.25, 1.38, 0, 0.98, 0, color);         // body, encloses torso, strap and stripe
  part(m.torso, 2.32, 0.32, 1.44, 0, 0.0, 0, color);          // hem rib
  part(m.torso, 2.29, 0.32, 1.41, 0, 1.3, 0, stripe);
  part(m.head, 1.38, 0.95, 1.38, 0, 0.075, 0, color);         // the neck, up over mouth and moustache
  part(m.head, 1.48, 0.3, 1.48, 0, 0.42, 0, color);           // rolled top, stops just under the eyes
  for (const arm of [m.armL, m.armR]) { part(arm, 1.26, 1.6, 1.26, 0, -0.78, 0, color); part(arm, 1.32, 0.28, 1.32, 0, -1.42, 0, color); }
  const hide = m.torso.children.filter((c) => c.isMesh && !worn.includes(c) && Math.abs(bboxOf(c).y - 2) > 0.01); // bag + strap (not the torso box)
  const flyer = new THREE.Group(); m.root.add(flyer); flyer.visible = false;
  const fb = rbox(2.3, 2.2, 0.3, color, { knit: true }); flyer.add(fb);
  const fs = rbox(2.34, 0.3, 0.34, stripe, { knit: true }); fs.position.y = 0.32; flyer.add(fs);
  const fc = rbox(1.3, 0.6, 0.4, color, { knit: true }); fc.position.y = 1.3; flyer.add(fc);
  for (const sx of [1, -1]) { const sl = rbox(0.9, 1.7, 0.3, color, { knit: true }); sl.position.set(sx * 1.55, 0.25, 0); sl.rotation.z = sx * 0.75; flyer.add(sl); }
  const puff = makeBurst(m.root, 10, [color, '#FFFFFF'], 0.09);
  return { worn, hide, flyer, puff, mail: m };
}
// pure: t, tLand = the moment it lands. Flies in from `from` (mailman-root-local) during the 0.6 s before, then snaps on with a squash.
export function sweaterLand(tn, t, tLand, from = [-8, 8, 4]) {
  const m = tn.mail, k = t - tLand, fly = 0.6;
  tn.flyer.visible = k < 0 && k > -fly;
  if (tn.flyer.visible) {
    const u = 1 + k / fly, e = 1 - (1 - u) * (1 - u);
    tn.flyer.position.set(lerp(from[0], 0, e), lerp(from[1], 3.1, e) + Math.sin(u * Math.PI) * 1.5, lerp(from[2], 1.0, e));
    tn.flyer.rotation.set(0.3 * (1 - u), (1 - u) * 2.5, (1 - u) * 5.5);
  }
  wearTurtleneck(tn, k >= 0, k);
  burst(tn.puff, v3(0, 3.0, 0.9), k, { life: 0.35, speed: 5, len: 0.35, r0: 1.0, squashY: 0.35 });
}
export function wearTurtleneck(tn, on = true, since = 9) {
  const sq = 1 + 0.3 * Math.exp(-since * 7) * Math.abs(Math.cos(since * 16)); // always >= 1: it never shrinks into him
  tn.worn.forEach((p) => { p.visible = on; p.scale.setScalar(sq); });
  tn.hide.forEach((c) => (c.visible = !on));
  tn.flyer.visible = tn.flyer.visible && !on; tn.puff.forEach((p) => (p.visible = false));
}
export function thumbsUp(m, t = 0) {
  if (!m.root.userData.thumb) { const th = rbox(0.3, 0.3, 0.44, COL.skin, { r: 0.6 }); th.position.set(0, -1.72, 0.68); m.armR.add(th); m.root.userData.thumb = th; }
  m.root.userData.thumb.visible = true;
  m.armR.rotation.set(-(98 + 4 * Math.sin(t * 3)) * D2R, 0, -22 * D2R);
}

// ---------- 8. speed rings ----------
export function speedRings(scene) {
  return [0, 1, 2].map((i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(1.25 + i * 0.32, 0.045, 6, 64, Math.PI * (1.1 + 0.15 * i)), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false })); scene.add(r); return r; });
}
// at: world point (e.g. handsCenter(hero)); rings face +z (the camera side)
export function setSpeedRings(rings, on, t, at = [0, 3.7, 1.6]) {
  const p = at.isVector3 ? at : v3(...at);
  rings.forEach((r, i) => { r.visible = on; r.position.copy(p); r.rotation.set(Math.sin(t * 4 + i) * 0.25, Math.cos(t * 3 + i) * 0.2, t * (14 + i * 4) + i * 2); });
}
export function handsCenter(h) { h.root.updateMatrixWorld(true); return h.torso.localToWorld(handPt(h.armL, -1.6).add(handPt(h.armR, -1.6)).multiplyScalar(0.5)); }

// ---------- long scarf that grows off the needles and piles on the floor (ROWS shot) ----------
// built for the sitting knitPose; path in hero-root-local space. growScarf(sc, k) reveals 0..1 of it from the needles out.
export function longScarf(h, kit, o = {}) {
  const S = toRoot(h, kit._cross).add(v3(0, 0.08, 0)); // call after sitIn + knitPose so _cross is the sitting pose
  const C = o.center || [0.3, 3.9], R0 = o.r0 ?? 1.5, turns = o.turns ?? 3.2, r = o.radius ?? 0.2;
  const pts = [[S.x, S.y, S.z], [S.x, S.y - 0.4, S.z + 0.3], [0.08, 2.95, Math.max(1.8, S.z + 0.45)], [0.14, 1.7, 2.1], [0.2, 0.45, C[1] - R0 + 0.05]]; // over the knees, down the shins
  const n = Math.round(turns * 14);
  for (let i = 0; i <= n; i++) { const u = i / 14, a = -Math.PI / 2 - u * Math.PI * 2, R = R0 - 0.3 * u; pts.push([C[0] + Math.cos(a) * R, r + 0.02 + 0.36 * u, C[1] + Math.sin(a) * R]); }
  const tube = knitTube(pts, r, o.color || YARN); h.root.add(tube);
  const stripes = canvasTex(64, 4, (g) => { g.fillStyle = o.color || YARN; g.fillRect(0, 0, 64, 4); g.fillStyle = o.stripe || '#F2EFE8'; g.fillRect(40, 0, 14, 4); });
  stripes.wrapS = THREE.RepeatWrapping; stripes.repeat.set(tube.geometry.parameters.path.getLength() / 1.3, 1);
  tube.material = new THREE.MeshStandardMaterial({ map: stripes, normalMap: knitNormal, roughness: 0.85 }); tube.material.normalScale.set(0.35, 0.35);
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => v3(...p)));
  const caps = [0, 1].map(() => { const c = mesh(new THREE.SphereGeometry(r, 16, 10), mat(o.color || YARN, { knit: true })); h.root.add(c); return c; });
  return { tube, curve, caps };
}
export function growScarf(sc, k) {
  setTubeProgress(sc.tube, k); const on = sc.tube.visible;
  sc.caps[0].visible = on; sc.caps[0].position.copy(sc.curve.getPointAt(0));
  sc.caps[1].visible = on; sc.caps[1].position.copy(sc.curve.getPointAt(clamp01(sc.tube.geometry.drawRange.count / sc.tube.userData.count)));
}

