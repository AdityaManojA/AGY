// Party crew tryouts: club door at night (and next day), the light-up dance floor, the speaker stack,
// the bouncer close-up and the hero close-up. Every act is a pure function of time.
import { THREE, avatar, rbox, mat, emis, canvasTex, gradientBg, COL, SHIRTS, clamp01, smooth, dance, D2R } from '../lib.js';

const BPS = 144 / 60; // beats per second of the party bed
const beatOf = (t) => t * BPS;
const pulse = (t) => Math.exp(-(beatOf(t) % 1) * 5); // 1 on the beat, decays
const NEON = ['#FF2E88', '#00E5FF', '#FFE600', '#7CFF4F', '#B04DFF', '#FF7A1A'];
const hash = (a, b, c) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DOWN = V(0, -1, 0);
const nlerp = (a, b, k) => a.clone().lerp(b, k).normalize();

// ---------- elbowed arms ----------
// lib arms are one rigid block; crossed arms and the knitting pose need an elbow. The lib meshes are hidden and each
// arm gets an upper segment, an elbow pivot, a forearm and a hand anchor (handL / handR: the centre of the end of the
// forearm, local -y points out of the hand). Arm directions are given in the torso frame (+z forward, +x his left).
function elbowArms(c, o) {
  for (const side of [1, -1]) {
    const arm = side > 0 ? c.armL : c.armR;
    arm.children.forEach((m) => (m.visible = false));
    arm.position.x = side * o.shoulderX;
    const ext = o.foreThick / 2; // the upper segment runs past the elbow so the bend reads as a solid joint
    const upLen = o.U + ext, skinUp = o.upperSkin || 0;
    const up = rbox(o.thick, upLen - skinUp, o.thick, o.sleeve, { knit: true }); up.position.y = -(upLen - skinUp) / 2; arm.add(up);
    if (skinUp) { const s = rbox(o.thick - 0.02, skinUp + 0.04, o.thick - 0.02, COL.skin, { r: 0.6 }); s.position.y = -(upLen - skinUp) - skinUp / 2 + 0.02; arm.add(s); }
    const elbow = new THREE.Group(); elbow.position.y = -o.U; arm.add(elbow);
    const fs = o.foreSleeve || 0;
    if (fs) { const s = rbox(o.foreThick, fs, o.foreThick, o.sleeve, { knit: true }); s.position.y = -fs / 2; elbow.add(s); }
    const skin = rbox(o.foreThick - 0.03, o.F - fs + (fs ? 0.04 : 0), o.foreThick - 0.03, COL.skin, { r: 0.6 }); skin.position.y = -fs - (o.F - fs) / 2 + (fs ? 0.02 : 0); elbow.add(skin);
    const hand = new THREE.Object3D(); hand.position.y = -o.F; elbow.add(hand);
    if (side > 0) { c.elbowL = elbow; c.handL = hand; } else { c.elbowR = elbow; c.handR = hand; }
  }
  c.armSpec = o;
}
// aim one arm: upper and fore are directions in the torso frame
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
// segment orientation with no roll: the box's flat face keeps facing forward (or up, when the segment points forward)
function aimQ(d, out) {
  const y = d.clone().normalize().negate(), dz = Math.abs(y.z);
  const z = V(0, dz, 1 - dz).normalize(); z.addScaledVector(y, -z.dot(y)).normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  return out.setFromRotationMatrix(_m.makeBasis(x, y, z));
}
function aimArm(c, side, upper, fore) {
  const arm = side > 0 ? c.armL : c.armR, elbow = side > 0 ? c.elbowL : c.elbowR;
  aimQ(upper, arm.quaternion);
  aimQ(fore, elbow.quaternion).premultiply(_q.copy(arm.quaternion).invert());
}
const mirror = (v) => V(-v.x, v.y, v.z);
function resetChar(c) {
  c.root.visible = true; c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0);
  c.pelvis.position.set(0, 2, 0); c.pelvis.rotation.set(0, 0, 0);
  c.torso.rotation.set(0, 0, 0); c.torso.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0);
  for (const l of [c.armL, c.armR, c.legL, c.legR]) l.rotation.set(0, 0, 0);
  if (c.elbowL) { c.elbowL.rotation.set(0, 0, 0); c.elbowR.rotation.set(0, 0, 0); }
}
function breathe(c, t, seed = 0) {
  c.torso.scale.y = 1 + 0.012 * Math.sin(t * Math.PI + seed);
  c.head.rotation.z = 0.035 * Math.sin(t * 1.7 + seed); c.head.rotation.y = 0.06 * Math.sin(t * 0.9 + seed);
}

// ---------- characters ----------
function makeHero() {
  const h = avatar({ shirt: COL.white, short: true, pants: COL.pants, shoe: COL.shoe, cap: COL.red });
  elbowArms(h, { shoulderX: 1.5, U: 1.05, F: 1.25, thick: 1, foreThick: 0.9, sleeve: COL.white, upperSkin: 0.15 }); // long forearms: the hands meet in front of the chest
  return h;
}
// knitting: upper arms down and forward, forearms in front of the chest, hands nearly meeting; a small stitch rhythm
const KNIT_UP = V(0, -Math.cos(60 * D2R), Math.sin(60 * D2R)), KNIT_FORE = V(-Math.sin(70 * D2R) * Math.cos(15 * D2R), Math.sin(15 * D2R), Math.cos(70 * D2R) * Math.cos(15 * D2R));
function knitPose(h, t, seed = 0) {
  breathe(h, t, seed);
  const s = Math.sin(t * 2 * Math.PI * 2.4 + seed); // one stitch per beat
  const fl = KNIT_FORE.clone().add(V(0, 0.08 * s, 0)), fr = mirror(KNIT_FORE).add(V(0, -0.08 * s, 0));
  aimArm(h, 1, KNIT_UP, fl); aimArm(h, -1, mirror(KNIT_UP), fr);
  h.head.rotation.x = 0.14 + 0.02 * Math.sin(t * 1.3 + seed); // eyes on the work
}
function makeBouncer() {
  const b = avatar({ shirt: '#2E3038', pants: '#1B1D22', shoe: '#0E0F12', extra: 'shades' });
  b.torso.children[0].scale.z = 0.7; // a slimmer chest so folded forearms fit in front of it
  elbowArms(b, { shoulderX: 1.6, U: 1.2, F: 1.85, thick: 1, foreThick: 0.76, sleeve: '#2E3038', foreSleeve: 1.3 });
  b.root.scale.setScalar(1.3);
  const finger = rbox(0.28, 0.6, 0.28, COL.skin, { r: 0.6 }); finger.position.set(0, -0.26, 0); b.handR.add(finger); finger.visible = false; b.finger = finger;
  const ear = rbox(0.12, 0.3, 0.12, '#111'); ear.position.set(0.54, 0.6, 0.08); b.head.add(ear); // earpiece
  b.setFace('flat');
  return b;
}
// bouncer poses (torso frame directions)
const CROSS = { // folded: L forearm across the upper chest, R across the lower chest, a clear gap between, both in front
  upL: V(0, -Math.cos(43 * D2R), Math.sin(43 * D2R)), foL: V(-1, 0.26, 0.03),
  upR: V(0, -Math.cos(43 * D2R), Math.sin(43 * D2R)), foR: V(1, -0.26, 0.05),
};
function crossArms(b) { aimArm(b, 1, CROSS.upL, CROSS.foL); aimArm(b, -1, CROSS.upR, CROSS.foR); b.finger.visible = false; }
function walkCycle(c, ph, armsBent = 0.9) { // ph in radians; legs and arms swing opposite, feet stay on the floor
  const a = Math.sin(ph) * 0.5;
  c.legL.rotation.x = a; c.legR.rotation.x = -a;
  c.pelvis.position.y = 2 * Math.cos(a) + 0.47 * Math.abs(Math.sin(a)); // the lowest shoe corner stays on the floor
  for (const [side, s] of [[1, -1], [-1, 1]]) {
    const sw = s * a * 0.8;
    const up = V(0, -Math.cos(sw), Math.sin(sw)), fo = V(0, -Math.cos(sw + armsBent), Math.sin(sw + armsBent));
    aimArm(c, side, up, fo);
  }
  c.torso.rotation.y = a * 0.12;
}

// pink knitted sweater for the ending: torso shell, rib hem, collar, a white heart, sleeves over the elbowed arms
function heartTex() {
  return canvasTex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(64, 110);
    g.bezierCurveTo(10, 72, 8, 30, 38, 24); g.bezierCurveTo(52, 22, 60, 32, 64, 42); g.bezierCurveTo(68, 32, 76, 22, 90, 24);
    g.bezierCurveTo(120, 30, 118, 72, 64, 110); g.fill();
  });
}
export function pinkSweater(b) {
  const pink = '#F59AC0', parts = [];
  const add = (parent, m) => { parent.add(m); parts.push(m); return m; };
  const dz = b.torso.children[0].scale.z; // chest depth
  const shell = add(b.torso, rbox(2.1, 2.02, dz + 0.06, pink, { knit: true, radius: 0.12 })); shell.position.y = 1.0;
  const hem = add(b.torso, rbox(2.14, 0.24, dz + 0.1, '#E9879F', { knit: true })); hem.position.y = 0.12;
  const collar = add(b.torso, rbox(0.86, 0.14, 0.86, '#E9879F', { knit: true, radius: 0.05 })); collar.position.y = 2.04;
  const heart = add(b.torso, new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshStandardMaterial({ map: heartTex(), transparent: true, roughness: 0.9 })));
  heart.position.set(0, 1.25, dz / 2 + 0.045);
  const o = b.armSpec;
  if (o) {
    for (const [arm, elbow] of [[b.armL, b.elbowL], [b.armR, b.elbowR]]) {
      const len = o.U + o.foreThick / 2;
      const s1 = add(arm, rbox(o.thick + 0.06, len + 0.02, o.thick + 0.06, pink, { knit: true })); s1.position.y = -len / 2 + 0.01;
      const fl = (o.foreSleeve || o.F * 0.6) + 0.02;
      const s2 = add(elbow, rbox(o.foreThick + 0.04, fl, o.foreThick + 0.04, pink, { knit: true })); s2.position.y = -fl / 2;
      const cuff = add(elbow, rbox(o.foreThick + 0.06, 0.18, o.foreThick + 0.06, '#E9879F', { knit: true })); cuff.position.y = -fl + 0.09;
    }
  } else { // a plain lib avatar: one sleeve over each rigid arm
    for (const arm of [b.armL, b.armR]) { const s = add(arm, rbox(1.08, 1.5, 1.08, pink, { knit: true })); s.position.y = -0.75; }
  }
  return parts;
}

// ---------- props ----------
const brass = new THREE.MeshStandardMaterial({ color: '#D4A93A', metalness: 0.55, roughness: 0.3 });
function post() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.16, 32), brass); base.position.y = 0.08;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.4, 16), brass); pole.position.y = 1.36;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), brass); ball.position.y = 2.66;
  for (const m of [base, pole, ball]) { m.castShadow = true; g.add(m); }
  return g;
}
const velvet = () => mat('#A50E2D', { knit: true, r: 0.6 });
function rope(pts) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.1, 10, false), velvet()); m.castShadow = true; return m;
}
// a rope hanging between two posts at (x0,z0) and (x1,z1); down = unhooked from the second post, lying on the floor
function ropePair(group, a, b, floorY = 0) {
  const pa = post(), pb = post(); pa.position.set(a[0], floorY, a[1]); pb.position.set(b[0], floorY, b[1]); group.add(pa, pb);
  const top = floorY + 2.55, mid = [(a[0] + b[0]) / 2, top - 0.75, (a[1] + b[1]) / 2];
  const up = rope([[a[0], top, a[1]], [a[0] + (b[0] - a[0]) * 0.25, top - 0.55, a[1] + (b[1] - a[1]) * 0.25], mid, [a[0] + (b[0] - a[0]) * 0.75, top - 0.55, a[1] + (b[1] - a[1]) * 0.75], [b[0], top, b[1]]]);
  const L = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const p1 = L(0.06), p2 = L(0.3), p3 = L(0.62), p4 = L(0.8);
  const nx = -(b[1] - a[1]), nz = b[0] - a[0], nl = Math.hypot(nx, nz) || 1; // a slight curl on the floor
  const down = rope([[a[0], top, a[1]], [p1[0], top - 1.2, p1[1]], [p2[0] + nx / nl * 0.2, floorY + 0.11, p2[1] + nz / nl * 0.2], [p3[0] - nx / nl * 0.15, floorY + 0.11, p3[1] - nz / nl * 0.15], [p4[0], floorY + 0.11, p4[1]]]);
  group.add(up, down); down.visible = false;
  return { pa, pb, up, down };
}
function partyHat(c, col) {
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.9, 24), mat(col, { r: 0.6 })); hat.position.y = 1.55; hat.rotation.z = 0.12; hat.castShadow = true; c.head.add(hat);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), mat('#ffffff')); pom.position.set(-0.05, 2.0, 0); c.head.add(pom);
}
function neonTex(lit) {
  return canvasTex(1024, 420, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    const line = (txt, size, col, y) => {
      g.font = `900 ${size}px "Segoe UI Black", "Arial Black", sans-serif`;
      if (lit) { g.shadowColor = col; g.shadowBlur = 34; g.fillStyle = col; g.fillText(txt, w / 2, y); g.shadowBlur = 14; g.fillText(txt, w / 2, y); }
      g.shadowBlur = 0; g.fillStyle = lit ? '#ffffff' : col; g.globalAlpha = lit ? 0.85 : 1; g.fillText(txt, w / 2, y); g.globalAlpha = 1;
      if (lit) { g.lineWidth = 3; g.strokeStyle = col; g.strokeText(txt, w / 2, y); }
    };
    line('PARTY CREW', 150, lit ? '#FF3FA4' : '#8A5A72', 125);
    line('TRYOUTS', 170, lit ? '#2FE6FF' : '#5A7F88', 305);
  });
}
function brickTex() {
  return canvasTex(512, 512, (g) => {
    g.fillStyle = '#2B2230'; g.fillRect(0, 0, 512, 512);
    const bh = 32, bw = 96;
    for (let r = 0; r < 16; r++) for (let i = -1; i < 7; i++) {
      const x = i * bw + (r % 2 ? bw / 2 : 0), y = r * bh, v = hash(r, i, 3);
      g.fillStyle = `rgb(${86 + v * 30},${52 + v * 16},${66 + v * 18})`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    }
  });
}
function speakerStack() {
  const g = new THREE.Group(), shake = new THREE.Group(); g.add(shake);
  const cones = [];
  const cab = (w, h, d, y) => { const m = rbox(w, h, d, '#111114', { r: 0.55, radius: 0.12 }); m.position.y = y; shake.add(m); return m; };
  const cone = (r, x, y, zFront) => {
    const c = new THREE.Group(); c.position.set(x, y, zFront); shake.add(c);
    const surround = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, r * 0.1, 10, 40), mat('#2A2A30', { r: 0.5 })); surround.position.z = 0.02; c.add(surround);
    const dish = new THREE.Group(); c.add(dish);
    const coneM = new THREE.Mesh(new THREE.ConeGeometry(r * 0.86, r * 0.5, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#3A3A42', roughness: 0.75, side: THREE.DoubleSide }));
    coneM.rotation.x = -Math.PI / 2; coneM.position.z = -r * 0.2; dish.add(coneM);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.26, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#55555E', { r: 0.35 })); cap.rotation.x = Math.PI / 2; cap.position.z = -0.08; dish.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.06, 0.045, 8, 48), emis('#00E5FF')); ring.position.z = 0.03; c.add(ring);
    cones.push({ dish, ring, surround, r }); return c;
  };
  cab(3.2, 3.4, 2.4, 1.7); cone(1.15, 0, 1.75, 1.2);
  // sound waves: rings that leave the woofer on each beat (only seen when it is loud)
  const waves = [0, 1].map(() => { const w = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.05, 8, 64), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); w.position.set(0, 1.75, 1.3); shake.add(w); return w; });
  cab(3.2, 2.7, 2.4, 4.75); cone(0.62, -0.75, 4.75, 1.2); cone(0.62, 0.75, 4.75, 1.2);
  cab(2.2, 1.2, 2.0, 6.7); cone(0.32, -0.5, 6.7, 1.0); cone(0.32, 0.5, 6.7, 1.0);
  return { g, shake, cones, waves };
}

// ---------- the set ----------
export function buildClub() {
  const scene = new THREE.Scene();
  const ext = new THREE.Group(), int = new THREE.Group(); scene.add(ext, int);
  const nightSky = gradientBg('#0A0B24', '#3A1F4F'), daySky = gradientBg('#5C9FD0', '#CFE3EE'), clubDark = new THREE.Color('#07060C');

  // ===== exterior: club door on a night street =====
  const eHemi = new THREE.HemisphereLight('#7F86D8', '#2A1C2C', 0.75); ext.add(eHemi);
  const eKey = new THREE.DirectionalLight('#AFC0FF', 0.9); eKey.position.set(-8, 18, 14); eKey.castShadow = true;
  eKey.shadow.mapSize.set(2048, 2048); eKey.shadow.bias = -0.0004; eKey.shadow.normalBias = 0.03;
  Object.assign(eKey.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 70 }); ext.add(eKey, eKey.target);
  const eFill = new THREE.DirectionalLight('#FFD9E8', 0.55); eFill.position.set(10, 6, 18); ext.add(eFill);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), mat('#34323D', { r: 0.9 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ext.add(ground);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(120, 30), mat('#1F2027', { r: 0.95 })); street.rotation.x = -Math.PI / 2; street.position.set(0, 0.01, 24.9); street.receiveShadow = true; ext.add(street);
  const curb = rbox(120, 0.3, 0.6, '#5A5966'); curb.position.set(0, 0.15, 9.6); ext.add(curb);
  const bt = brickTex(); bt.wrapS = bt.wrapT = THREE.RepeatWrapping;
  const wallMat = (rx, ry) => { const t = bt.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); };
  const wallPiece = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1), wallMat(w / 5, h / 5)); m.position.set(x, y, -5); m.receiveShadow = true; m.castShadow = true; ext.add(m); };
  wallPiece(16, 18, -10.2, 9); wallPiece(16, 18, 10.2, 9); wallPiece(4.4, 10.6, 0, 12.7); // door hole 4.4 x 7.4
  // a short lit corridor behind the door hole, with dancers in silhouette (arms up, staggered so they never touch)
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 7.6), new THREE.MeshBasicMaterial({ map: gradientBg('#FF5BB8', '#5B1E8C') })); inside.position.set(0, 3.7, -8.4); ext.add(inside);
  const insideSide = (x) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 7.6), new THREE.MeshBasicMaterial({ color: '#3A1250' })); m.position.set(x, 3.7, -6.6); m.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2; ext.add(m); };
  insideSide(-2.2); insideSide(2.2);
  const insideTop = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.6), new THREE.MeshBasicMaterial({ color: '#2A0C3A' })); insideTop.rotation.x = Math.PI / 2; insideTop.position.set(0, 7.45, -6.6); ext.add(insideTop);
  const sil = [[-0.95, -7.6], [0.95, -6.3]].map(([x, z], i) => { const s = avatar({ shirt: '#2A0F3A', pants: '#2A0F3A', shoe: '#2A0F3A' }); s.root.position.set(x, 0, z); s.root.scale.setScalar(0.62); ext.add(s.root); s.seed = i * 1.9; s.home = [x, z]; return s; });
  for (const [w, h, x, y] of [[0.6, 7.8, -2.5, 3.9], [0.6, 7.8, 2.5, 3.9], [5.6, 0.6, 0, 7.7]]) { const f = rbox(w, h, 1.3, '#C9A23A', { r: 0.4 }); f.position.set(x, y, -4.65); ext.add(f); }
  const mat_ = rbox(4.2, 0.06, 1.3, '#5A0F2A', { knit: true }); mat_.position.set(0, 0.03, -3.6); ext.add(mat_);
  // sign: dark backing box, neon text, chasing bulbs
  const back = rbox(10.4, 3.9, 0.4, '#141019', { r: 0.6 }); back.position.set(0, 10.6, -4.3); ext.add(back);
  const neonLit = neonTex(true), neonOff = neonTex(false);
  const neonMat = new THREE.MeshBasicMaterial({ map: neonLit, transparent: true, depthWrite: false });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 3.94), neonMat); neon.position.set(0, 10.6, -4.07); ext.add(neon);
  const bulbOn = emis('#FFE7A0'), bulbOff = emis('#5A4A3A');
  const bulbs = [];
  for (let i = 0; i < 26; i++) { // around the backing
    const per = i / 26, P = 2 * (10.0 + 3.5); let d = per * P, x, y;
    if (d < 10) { x = -5 + d; y = 12.35; } else if (d < 13.5) { x = 5; y = 12.35 - (d - 10); } else if (d < 23.5) { x = 5 - (d - 13.5); y = 8.85; } else { x = -5; y = 8.85 + (d - 23.5); }
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), bulbOn); b.position.set(x, y, -4.05); ext.add(b); bulbs.push(b);
  }
  const doorLight = new THREE.PointLight('#FF4FB0', 40, 16, 1.5); doorLight.position.set(0, 4, -3.2); ext.add(doorLight);
  const spill = new THREE.SpotLight('#FF6FC0', 260, 26, 0.62, 0.6, 1.4); spill.position.set(0, 7, -6.5); spill.target.position.set(0, 0, 3); ext.add(spill, spill.target);
  const signGlow = new THREE.PointLight('#FF3FA4', 18, 10, 1.6); signGlow.position.set(0, 10.4, -2.6); ext.add(signGlow);
  const sun = new THREE.DirectionalLight('#FFF1DC', 0); sun.position.set(-10, 16, 14); ext.add(sun);
  const extRope = ropePair(ext, [-2.4, -0.6], [2.4, -0.6]);
  // the queue: party people facing the door, and the hero last in line
  const queue = [
    avatar({ shirt: SHIRTS[0], short: true, pants: '#2A3446', shoe: '#222', extra: 'shades' }),
    avatar({ shirt: SHIRTS[2], short: true, pants: '#4A3426', shoe: '#222' }),
    avatar({ shirt: SHIRTS[6], short: true, pants: '#22262E', shoe: '#222' }),
  ];
  partyHat(queue[1], SHIRTS[4]); partyHat(queue[2], SHIRTS[0]);
  queue.forEach((q, i) => { q.seed = i * 1.3; q.setFace(['smug', 'grin', 'smile'][i]); ext.add(q.root); });

  // ===== interior: dance floor, speakers, lights =====
  const iHemi = new THREE.HemisphereLight('#6A5AA8', '#1A1022', 0.6); int.add(iHemi);
  const iKey = new THREE.DirectionalLight('#E8DCFF', 1.0); iKey.position.set(-6, 16, 16); iKey.target.position.set(0, 0, -2); iKey.castShadow = true;
  iKey.shadow.mapSize.set(2048, 2048); iKey.shadow.bias = -0.0004; iKey.shadow.normalBias = 0.03;
  Object.assign(iKey.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 }); int.add(iKey, iKey.target);
  const iFill = new THREE.DirectionalLight('#FFC8E6', 0.5); iFill.position.set(12, 5, 14); int.add(iFill);
  const iFloor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), mat('#16121C', { r: 0.6 })); iFloor.rotation.x = -Math.PI / 2; iFloor.position.y = 0.155; iFloor.receiveShadow = true; // flush with the tile tops, so walking on and off the floor is level int.add(iFloor);
  const iBack = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), mat('#211830', { r: 0.9 })); iBack.position.set(0, 15, -13); iBack.receiveShadow = true; int.add(iBack);
  const N = 7, TS = 1.6, F0 = -2, FLOOR_TOP = 0.16; // floor: 7 x 7 tiles, centre (0, F0)
  const tiles = [];
  const half = (N * TS) / 2;
  for (const [w, d, x, z] of [[2 * half + 0.6, 0.3, 0, F0 - half - 0.15], [2 * half + 0.6, 0.3, 0, F0 + half + 0.15], [0.3, 2 * half, -half - 0.15, F0], [0.3, 2 * half, half + 0.15, F0]]) {
    const e = rbox(w, 0.1, d, '#C9CED6', { r: 0.3, radius: 0.03 }); e.position.set(x, 0.112, z); int.add(e); // chrome edge, top at 0.162
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const m = new THREE.MeshStandardMaterial({ color: '#0E0E12', emissive: '#ffffff', emissiveIntensity: 1, roughness: 0.35 });
    const tile = new THREE.Mesh(new THREE.BoxGeometry(TS - 0.1, 0.06, TS - 0.1), m);
    tile.position.set((i - 3) * TS, 0.13, F0 + (j - 3) * TS); tile.receiveShadow = true; int.add(tile); tiles.push({ m, i, j });
  }
  const stackL = speakerStack(), stackR = speakerStack();
  stackL.g.position.set(-9, 0, -8); stackL.g.rotation.y = 0.5; stackR.g.position.set(10.2, 0, -9.6); stackR.g.rotation.y = -0.5; int.add(stackL.g, stackR.g);
  const backNeon = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.9), new THREE.MeshBasicMaterial({ map: neonLit, transparent: true, depthWrite: false })); backNeon.position.set(1.6, 9.6, -12.9); int.add(backNeon);
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 2), new THREE.MeshStandardMaterial({ color: '#D8D8E0', metalness: 0.3, roughness: 0.2, flatShading: true })); ball.position.set(0, 12.5, -4); int.add(ball);
  const ballRod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 8), mat('#666')); ballRod.position.set(0, 15.4, -4); int.add(ballRod);
  const flash = new THREE.PointLight('#ffffff', 0, 14, 1.3); flash.position.set(-5.5, 5, -3.5); int.add(flash); // strobe on the speakers when it gets loud
  const uplight = new THREE.PointLight('#FF2E88', 30, 14, 1.4); uplight.position.set(0, 1.2, F0); int.add(uplight);
  const beams = [], spots = [];
  [['#FF2E88', -6], ['#00E5FF', 0], ['#FFE600', 6]].forEach(([col, x], k) => {
    const s = new THREE.SpotLight(col, 0, 40, 0.28, 0.5, 1.2); s.position.set(x, 16, -6); int.add(s, s.target); spots.push(s);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(2.2, 16, 32, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    beam.geometry.translate(0, -8, 0); beam.position.set(x, 16, -6); int.add(beam); beams.push(beam);
  });
  const intRope = ropePair(int, [7.4, 0.9], [7.4, 4.3], FLOOR_TOP);

  const hero = makeHero(); scene.add(hero.root);
  const bouncer = makeBouncer(); scene.add(bouncer.root);

  return {
    scene, ext, int, flash, nightSky, daySky, clubDark, hero, bouncer, queue, sil, tiles, stackL, stackR, beams, spots, uplight, ball,
    neonMat, neonLit, neonOff, bulbs, bulbOn, bulbOff, doorLight, spill, signGlow, eHemi, eKey, eFill, sun, extRope, intRope, inside, FLOOR_TOP,
  };
}

// ---------- shared state ----------
function setMode(S, mode, day = false) {
  S.ext.visible = mode === 'ext'; S.int.visible = mode === 'int';
  S.scene.background = mode === 'int' ? S.clubDark : day ? S.daySky : S.nightSky;
  resetChar(S.hero); resetChar(S.bouncer); S.queue.forEach(resetChar);
  S.bouncer.root.scale.setScalar(1.3); S.bouncer.finger.visible = false;
  S.hero.setFace('flat'); S.bouncer.setFace('flat');
  S.extRope.up.visible = true; S.extRope.down.visible = false; S.intRope.up.visible = true; S.intRope.down.visible = false;
}
function extLights(S, t, day) {
  const p = pulse(t);
  S.neonMat.map = day ? S.neonOff : S.neonLit; S.neonMat.color.setScalar(day ? 1 : 0.86 + 0.14 * p);
  const step = Math.floor(t * 8);
  S.bulbs.forEach((b, i) => (b.material = !day && (i + step) % 3 ? S.bulbOn : S.bulbOff));
  S.doorLight.intensity = day ? 6 : 26 + 40 * p; S.spill.intensity = day ? 40 : 160 + 220 * p; S.signGlow.intensity = day ? 0 : 14 + 8 * p;
  S.eHemi.intensity = day ? 1.5 : 0.75; S.eHemi.color.set(day ? '#D6E6F5' : '#7F86D8'); S.eHemi.groundColor.set(day ? '#6A6058' : '#2A1C2C');
  S.eKey.intensity = day ? 0 : 0.9; S.sun.intensity = day ? 2.4 : 0; S.sun.castShadow = day; S.eKey.castShadow = !day;
  S.eFill.intensity = day ? 0.3 : 0.55;
  S.sil.forEach((s) => { resetChar(s); s.root.position.set(s.home[0], 0, s.home[1]); s.root.scale.setScalar(0.62); s.root.visible = !day; dance(s, t, s.seed, 0.9); const u = Math.abs(Math.sin(beatOf(t) * Math.PI + s.seed)); s.armL.rotation.z = 2.9 + 0.08 * u; s.armR.rotation.z = -2.9 - 0.08 * u; });
}
function intLights(S, t, loud = 0) {
  const b = beatOf(t), bi = Math.floor(b), p = pulse(t);
  S.tiles.forEach(({ m, i, j }) => {
    const pat = Math.floor(bi / 8) % 3; // the pattern changes every bar pair: random, diagonals, rings
    const k = pat === 0 ? Math.floor(hash(i, j, bi) * NEON.length) : pat === 1 ? (i + j + bi) % NEON.length : (Math.max(Math.abs(i - 3), Math.abs(j - 3)) + bi) % NEON.length;
    m.emissive.set(NEON[k]); m.emissiveIntensity = 0.55 + 0.75 * p * (0.6 + 0.4 * hash(i, j, bi + 7));
  });
  S.uplight.color.set(NEON[bi % NEON.length]); S.uplight.intensity = 18 + 30 * p * (1 + loud);
  S.spots.forEach((s, k) => {
    s.intensity = (120 + 300 * p) * (k === bi % 3 || loud ? 1 : 0.3) * (1 + loud * 0.5);
    s.target.position.set(Math.sin(t * 1.3 + k * 2) * 6, 0, -2 + Math.cos(t * 1.1 + k) * 4);
  });
  S.beams.forEach((m, k) => { m.quaternion.setFromUnitVectors(DOWN, S.spots[k].target.position.clone().sub(m.position).normalize()); m.material.opacity = (0.04 + 0.05 * p) * (1 + 0.4 * loud); });
  S.ball.rotation.y = t * 0.8;
  S.flash.color.set(NEON[(bi + 2) % NEON.length]); S.flash.intensity = loud * (8 + 70 * p);
  for (const st of [S.stackL, S.stackR]) {
    st.cones.forEach((c, k) => { const pp = Math.exp(-((b + k * 0.02) % 1) * 6); c.dish.position.z = (0.05 + 0.1 * loud) * pp; c.dish.scale.setScalar(1 + (0.04 + 0.08 * loud) * pp); c.ring.material.color.set(NEON[(bi + k) % NEON.length]); });
    st.waves.forEach((w, k) => { const ph = (b + k * 0.5) % 1; w.scale.setScalar(1 + ph * 1.6); w.position.z = 1.3 + ph * 1.2; w.material.opacity = loud * 0.5 * (1 - ph); w.visible = loud > 0; });
    const sh = (0.015 + 0.06 * loud) * p; st.shake.position.set(Math.sin(t * 91) * sh, Math.abs(Math.sin(t * 67)) * sh, Math.sin(t * 73) * sh * 0.5);
  }
}

// ---------- positions ----------
const DOOR_BOUNCER = [0.9, 1.9], HERO_FLOOR = [0, -1.6], FLOOR_BOUNCER = [4.6, -4.4];
const FB_YAW = Math.atan2(HERO_FLOOR[0] - FLOOR_BOUNCER[0], HERO_FLOOR[1] - FLOOR_BOUNCER[1]); // bouncer faces the hero

// ---------- acts (lt: time in shot, t: film time) ----------
// 1. "Then came the party crew tryouts." night exterior, bouncer with crossed arms, queue, the hero last in line knitting
export function actTryoutsDoor(S, lt, t) {
  setMode(S, 'ext'); extLights(S, t, false);
  const b = S.bouncer; b.root.position.set(DOOR_BOUNCER[0], 0, DOOR_BOUNCER[1]); b.root.rotation.y = -0.08; breathe(b, t, 2); crossArms(b);
  b.head.rotation.x = -0.05 + 0.03 * pulse(t); b.setFace('flat');
  [[-3.8, 1.6, 0.05], [-6.2, 1.9, 0.35], [-8.5, 2.2, 0.35]].forEach(([x, z, a], i) => { const q = S.queue[i]; q.root.position.set(x, 0, z); q.root.rotation.y = Math.PI / 2 - a; dance(q, t, q.seed, 0.3); const sw = Math.sin(beatOf(t) * Math.PI + q.seed); q.armL.rotation.set(0.25 * sw, 0, 0.1); q.armR.rotation.set(-0.25 * sw, 0, -0.1); q.head.rotation.y = i === 1 ? -0.5 : 0; }); // bopping in line, arms close
  const h = S.hero; h.root.position.set(-11.7, 0, 2.7); h.root.rotation.y = Math.PI / 2 - 0.35; knitPose(h, t);
}
// 2. "The bouncer said, show me your moves. I knitted." bouncer at the floor edge points at the floor; the hero knits
export function actDanceFloor(S, lt, t) {
  setMode(S, 'int'); intLights(S, t, 0);
  const h = S.hero; h.root.position.set(HERO_FLOOR[0], S.FLOOR_TOP, HERO_FLOOR[1]); h.root.rotation.y = 0.12; knitPose(h, t);
  const b = S.bouncer; b.root.position.set(FLOOR_BOUNCER[0], S.FLOOR_TOP, FLOOR_BOUNCER[1]); b.root.rotation.y = FB_YAW; breathe(b, t, 2);
  const flick = Math.sin(clamp01(lt / 0.9) * Math.PI * 3) * (1 - clamp01((lt - 0.9) / 0.3)); // "go on" flicks, then he holds
  aimArm(b, 1, V(0.32, -0.62, 0.72), V(0.2, -0.1 + 0.25 * flick, 1));
  aimArm(b, -1, V(-0.06, -0.97, 0.22), V(-0.04, -0.75, 0.65));
  b.head.rotation.y = 0.25; b.setFace(lt < 1.1 ? 'smug' : 'flat');
}
// 3. "The music got louder. I knitted. The bouncer went home. I knitted." louder: speakers pump and shake, lights flash;
// the rope is down; at homeT the bouncer uncrosses, turns and walks off to the right
export function actLouder(S, lt, t, homeT) {
  setMode(S, 'int'); intLights(S, t, 1);
  S.intRope.up.visible = false; S.intRope.down.visible = true;
  const h = S.hero; h.root.position.set(HERO_FLOOR[0], S.FLOOR_TOP, HERO_FLOOR[1]); h.root.rotation.y = 0.12; knitPose(h, t);
  const b = S.bouncer; const dt = t - homeT;
  b.root.position.set(FLOOR_BOUNCER[0], S.FLOOR_TOP, FLOOR_BOUNCER[1]); b.root.rotation.y = FB_YAW; breathe(b, t, 2);
  if (dt < 0) { crossArms(b); b.head.rotation.y = 0.12 * Math.sin(t * 5); b.setFace('flat'); return; } // slow head shake
  const kU = smooth(clamp01(dt / 0.15)), kD = smooth(clamp01((dt - 0.12) / 0.15)); // forearms swing out first, then drop
  const turn = smooth(clamp01((dt - 0.1) / 0.3));
  b.root.rotation.y = FB_YAW + turn * (Math.PI / 2 - FB_YAW);
  b.setFace('flat');
  if (dt < 0.3) {
    // each forearm swings out at its own height, so they never pass through each other
    aimArm(b, 1, nlerp(CROSS.upL, V(0, -1, 0.1), kD), nlerp(nlerp(CROSS.foL, V(0, 0.17, 1), kU), V(0, -0.6, 0.8), kD));
    aimArm(b, -1, nlerp(CROSS.upR, V(0, -1, 0.1), kD), nlerp(nlerp(CROSS.foR, V(0, -0.17, 1), kU), V(0, -0.6, 0.8), kD));
    return;
  }
  const w = dt - 0.3, speed = 4.2;
  b.root.position.x = FLOOR_BOUNCER[0] + w * speed * (1 - Math.exp(-w * 6)) ;
  walkCycle(b, w * 9, 0.75);
}
// 4. "Next day, one question. Can you dance?" daylight, bouncer close-up at the door; at canT he points down the lens
export function actBouncerCU(S, lt, t, canT) {
  setMode(S, 'ext', true); extLights(S, t, true);
  S.queue.forEach((q) => (q.root.visible = false)); S.hero.root.visible = false;
  const b = S.bouncer; b.root.position.set(0, 0, -1.9); breathe(b, t, 2);
  const k = clamp01((t - (canT - 0.25)) / 0.25), k1 = smooth(clamp01(k * 2)), k2 = smooth(clamp01(k * 2 - 1));
  aimArm(b, 1, CROSS.upL, CROSS.foL);
  const pointU = V(0.06, 0.02, 1), pointF = V(0.35, 0.1, 1); // straight from the shoulder, the forearm turns in to the lens
  aimArm(b, -1, nlerp(CROSS.upR, pointU, k2), nlerp(nlerp(CROSS.foR, V(0.05, -0.25, 1), k1), pointF, k2));
  b.finger.visible = k >= 1;
  b.head.rotation.x = k >= 1 ? 0.06 : -0.04; b.setFace(k >= 1 ? 'determined' : 'flat');
}
// 5. "I have never danced. Rejected." hero close-up on the floor, calm, flat face, knitting (REJECTED stamp added in 2D)
export function actHeroCU(S, lt, t) {
  setMode(S, 'int'); intLights(S, t, 0.3);
  S.bouncer.root.visible = false;
  const h = S.hero; h.root.position.set(HERO_FLOOR[0], S.FLOOR_TOP, HERO_FLOOR[1]); h.root.rotation.y = 0.05; knitPose(h, t); h.setFace('flat');
}

// recommended cameras: [from, to, lookFrom, lookTo, fov]
export const CAMS = {
  door: [[0.3, 4.7, 19.4], [0.2, 4.6, 18.5], [0.2, 6.0, -3], [0.15, 5.9, -3], 50],
  floor: [[3.2, 7.0, 17.5], [2.9, 6.8, 16.0], [2.4, 3.8, -2.6], [2.2, 3.7, -2.6], 44],
  louderSpeaker: [[-2.6, 2.6, 0.2], [-3.4, 2.7, -0.9], [-8.9, 4.4, -7.9], [-8.9, 4.4, -7.9], 44],
  louderWide: [[4.0, 10.0, 25.5], [3.4, 9.6, 24.0], [3.4, 3.4, -2.6], [1.4, 3.4, -2.6], 44],
  bouncerCU: [[-0.7, 5.95, 10.4], [-0.55, 5.85, 9.4], [-0.4, 5.3, -1.9], [-0.4, 5.3, -1.9], 40],
  heroCU: [[0.4, 5.2, 7.4], [0.3, 5.1, 6.4], [0, 4.0, -1.6], [0, 4.0, -1.6], 40],
};
export { makeHero, makeBouncer, knitPose, crossArms, aimArm, walkCycle, elbowArms };
