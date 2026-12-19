// Pure, deterministic character animation clips for rb-mirror (R6-style rig: root > pelvis > legs, torso > arms, head).
// Every clip starts from clearPose(c) and sets pelvis, torso, head, and all 4 limbs.
import { THREE, clamp01, smooth, lerp } from '../party-town/lib.js';

const LEG_LEN = 2.0;

function clearPose(c) {
  c.pelvis.position.set(0, 2, 0);
  c.pelvis.rotation.set(0, 0, 0);
  c.torso.rotation.set(0, 0, 0);
  c.torso.scale.set(1, 1, 1);
  c.head.rotation.set(0, 0, 0);
  for (const l of [c.armL, c.armR, c.legL, c.legR]) l.rotation.set(0, 0, 0);
}

function readPose(c) {
  return {
    py: c.pelvis.position.y,
    px: c.pelvis.position.x,
    pz: c.pelvis.position.z,
    pr: [c.pelvis.rotation.x, c.pelvis.rotation.y, c.pelvis.rotation.z],
    tr: [c.torso.rotation.x, c.torso.rotation.y, c.torso.rotation.z],
    tsy: c.torso.scale.y,
    hr: [c.head.rotation.x, c.head.rotation.y, c.head.rotation.z],
    al: [c.armL.rotation.x, c.armL.rotation.y, c.armL.rotation.z],
    ar: [c.armR.rotation.x, c.armR.rotation.y, c.armR.rotation.z],
    ll: [c.legL.rotation.x, c.legL.rotation.y, c.legL.rotation.z],
    lr: [c.legR.rotation.x, c.legR.rotation.y, c.legR.rotation.z],
  };
}

function writePose(c, p) {
  c.pelvis.position.set(p.px, p.py, p.pz);
  c.pelvis.rotation.set(...p.pr);
  c.torso.rotation.set(...p.tr);
  c.torso.scale.set(1, p.tsy, 1);
  c.head.rotation.set(...p.hr);
  c.armL.rotation.set(...p.al);
  c.armR.rotation.set(...p.ar);
  c.legL.rotation.set(...p.ll);
  c.legR.rotation.set(...p.lr);
}

export function blendPose(c, poseA, poseB, k) {
  const s = smooth(clamp01(k));
  clearPose(c);
  poseA(c);
  const a = readPose(c);
  clearPose(c);
  poseB(c);
  const b = readPose(c);
  const L3 = (u, v) => [lerp(u[0], v[0], s), lerp(u[1], v[1], s), lerp(u[2], v[2], s)];
  writePose(c, {
    px: lerp(a.px, b.px, s),
    py: lerp(a.py, b.py, s),
    pz: lerp(a.pz, b.pz, s),
    pr: L3(a.pr, b.pr),
    tr: L3(a.tr, b.tr),
    tsy: lerp(a.tsy, b.tsy, s),
    hr: L3(a.hr, b.hr),
    al: L3(a.al, b.al),
    ar: L3(a.ar, b.ar),
    ll: L3(a.ll, b.ll),
    lr: L3(a.lr, b.lr),
  });
}

// Distance per single step (half-cycle pi rad) so planted foot does not skate.
export const WALK_STEP = 2 * LEG_LEN * Math.sin(0.55); // ~2.09 units per step
export const RUN_STEP = 2 * LEG_LEN * Math.sin(1.0);   // ~3.37 units per step

export function walk(c, ph, speed = 1) {
  clearPose(c);
  const amp = 0.55;
  const s = Math.sin(ph);
  const sArm = Math.sin(ph - 0.1);
  const bob = Math.abs(Math.cos(ph));
  c.legL.rotation.x = s * amp;
  c.legR.rotation.x = -s * amp;
  c.armL.rotation.x = -sArm * 0.45 * clamp01(0.6 + 0.4 * speed);
  c.armR.rotation.x = sArm * 0.45 * clamp01(0.6 + 0.4 * speed);
  c.armL.rotation.z = 0.06;
  c.armR.rotation.z = -0.06;
  c.pelvis.position.y = LEG_LEN * Math.cos(amp) + LEG_LEN * (1 - Math.cos(amp)) * bob;
  c.pelvis.rotation.y = s * 0.08;
  c.torso.rotation.x = 0.06;
  c.torso.rotation.y = -s * 0.08;
  c.torso.rotation.z = Math.cos(ph) * 0.04;
  c.head.rotation.x = -0.04;
  c.head.rotation.z = -Math.cos(ph) * 0.04;
}

export function walkAlong(c, x0, z0, x1, z1, t0, t1, t, yaw) {
  const k = clamp01((t - t0) / Math.max(0.001, t1 - t0));
  const x = lerp(x0, x1, k);
  const z = lerp(z0, z1, k);
  const dist = Math.hypot(x - x0, z - z0);
  const scale = c.baseScale ?? 1;
  const ph = (dist / (WALK_STEP * scale)) * Math.PI;
  c.root.position.set(x, 0, z);
  c.root.rotation.set(0, yaw, 0);
  const speed = Math.hypot(x1 - x0, z1 - z0) / Math.max(0.001, t1 - t0) / 4;
  walk(c, ph, speed);
}

export function run(c, ph) {
  clearPose(c);
  const amp = 1.0;
  const s = Math.sin(ph);
  const sArm = Math.sin(ph - 0.1);
  const bob = Math.abs(Math.cos(ph));
  c.legL.rotation.x = s * amp;
  c.legR.rotation.x = -s * amp;
  c.armL.rotation.x = -0.6 - sArm * 0.9;
  c.armR.rotation.x = -0.6 + sArm * 0.9;
  c.armL.rotation.z = 0.1;
  c.armR.rotation.z = -0.1;
  c.pelvis.position.y = LEG_LEN * Math.cos(amp) + (LEG_LEN - LEG_LEN * Math.cos(amp)) * bob + 0.12 * bob;
  c.pelvis.rotation.y = s * 0.12;
  c.torso.rotation.x = 0.3;
  c.torso.rotation.y = -s * 0.14;
  c.torso.rotation.z = Math.cos(ph) * 0.06;
  c.head.rotation.x = -0.2 + 0.07 * Math.sin(ph * 2);
  c.head.rotation.z = -Math.cos(ph) * 0.05;
}

export function runAlong(c, x0, z0, x1, z1, t0, t1, t, yaw, fn = run, extra = 0) {
  const k = clamp01((t - t0) / Math.max(0.001, t1 - t0));
  const x = lerp(x0, x1, k);
  const z = lerp(z0, z1, k);
  const dist = Math.hypot(x - x0, z - z0);
  const scale = c.baseScale ?? 1;
  const ph = (dist / (RUN_STEP * scale)) * Math.PI;
  c.root.position.set(x, 0, z);
  c.root.rotation.set(0, yaw, 0);
  fn(c, ph, t, extra);
}

export function panicRun(c, ph, t = 0, seed = 0) {
  run(c, ph);
  c.armL.rotation.x = -2.35 + 0.55 * Math.sin(ph * 1.5 + seed);
  c.armR.rotation.x = -2.35 - 0.55 * Math.sin(ph * 1.5 + seed);
  c.armL.rotation.z = 0.35 + 0.2 * Math.cos(ph + seed);
  c.armR.rotation.z = -0.35 - 0.2 * Math.cos(ph + seed);
  const lookCycle = ((t + seed * 0.37) % 1.0);
  const lookPulse = Math.sin(Math.PI * clamp01(lookCycle / 0.55));
  c.head.rotation.y = 0.9 * smooth(lookPulse) * (seed % 2 ? 1 : -1);
}

export function pushup(c, t, rate = 1.1, tiredStart = 2.0) {
  clearPose(c);
  const u = (t % rate) / rate;
  let rep;
  if (u < 0.15) rep = 1;
  else if (u < 0.55) rep = 1 - smooth((u - 0.15) / 0.4);
  else rep = smooth((u - 0.55) / 0.45);
  const theta = lerp(0.10, 0.42, rep);
  const rx = Math.PI / 2 - theta;
  const sinT = Math.sin(theta), cosT = Math.cos(theta);
  const toeZ = 0.25;
  c.pelvis.position.set(0, LEG_LEN * sinT + toeZ * cosT, LEG_LEN * cosT - toeZ * sinT);
  c.pelvis.rotation.set(rx, 0, 0);
  const yShoulder = 4.0 * sinT + toeZ * cosT;
  const alpha = Math.acos(clamp01(yShoulder / LEG_LEN));
  const armRx = alpha - rx;
  const flare = 0.22 * (1 - rep);
  c.armL.rotation.set(armRx, 0, flare);
  c.armR.rotation.set(armRx, 0, -flare);
  c.head.rotation.x = -rx + 0.32;
  if (t > tiredStart) {
    const shake = 0.025 * Math.sin(t * 48);
    c.torso.rotation.z = shake;
    c.pelvis.position.x += shake * 0.4;
  }
}

export function situp(c, t, rate = 1.1) {
  clearPose(c);
  const u = (t % rate) / rate;
  const k = u < 0.5 ? smooth(u / 0.5) : 1 - smooth((u - 0.5) / 0.5);
  c.pelvis.position.set(0, 0.45, 0);
  c.pelvis.rotation.set(-Math.PI / 2, 0, 0);
  c.legL.rotation.x = -0.5;
  c.legR.rotation.x = -0.5;
  c.torso.rotation.x = lerp(0.05, 1.0, k);
  c.armL.rotation.x = lerp(-1.2, -1.75, k);
  c.armR.rotation.x = lerp(-1.2, -1.75, k);
  c.head.rotation.x = lerp(0.2, 0.4, k);
}

export function lyingDown(c) {
  clearPose(c);
  c.pelvis.position.set(0, 0.44, 0);
  c.pelvis.rotation.set(Math.PI / 2, 0, 0);
  c.head.rotation.set(-0.2, 0.35, 0.2);
  c.armL.rotation.set(-0.25, 0, 0.45);
  c.armR.rotation.set(-0.15, 0, -0.5);
  c.legL.rotation.set(0, 0, 0.08);
  c.legR.rotation.set(0, 0, -0.08);
}

export function collapse(c, k) {
  const kk = clamp01(k);
  if (kk < 0.35) {
    const s = kk / 0.35;
    const ph = s * Math.PI * 2;
    clearPose(c);
    c.pelvis.position.set(0, lerp(2.0, 1.35, smooth(s)), -s * 1.4);
    c.legL.rotation.x = -0.45 * Math.sin(ph) - 0.25 * s;
    c.legR.rotation.x = 0.45 * Math.sin(ph) - 0.25 * s;
    c.torso.rotation.x = lerp(-0.15, 0.45, smooth(s));
    c.armL.rotation.set(-0.8 - 0.3 * Math.sin(ph), 0, 0.35);
    c.armR.rotation.set(-0.8 + 0.3 * Math.sin(ph), 0, -0.35);
    c.head.rotation.x = 0.25 * s;
    return;
  }
  if (kk < 0.80) {
    const f = smooth((kk - 0.35) / 0.45);
    clearPose(c);
    c.pelvis.position.set(0, lerp(1.35, 0.44, f), lerp(-1.4, -0.2, f));
    c.pelvis.rotation.set(lerp(0, Math.PI / 2, f), 0, 0);
    c.torso.rotation.x = lerp(0.45, 0, f);
    c.head.rotation.set(lerp(0.25, -0.2, f), lerp(0, 0.35, f), lerp(0, 0.2, f));
    c.armL.rotation.set(lerp(-0.8, -0.25, f), 0, lerp(0.35, 0.45, f));
    c.armR.rotation.set(lerp(-0.8, -0.15, f), 0, lerp(-0.35, -0.5, f));
    c.legL.rotation.set(lerp(-0.25, 0, f), 0, lerp(0, 0.08, f));
    c.legR.rotation.set(lerp(-0.25, 0, f), 0, lerp(0, -0.08, f));
    return;
  }
  const b = (kk - 0.80) / 0.20;
  lyingDown(c);
  c.pelvis.position.z = -0.2;
  c.pelvis.position.y = 0.44 + 0.16 * Math.sin(Math.PI * b) * (1 - b);
}

export function hitReact(c, k) {
  const kk = clamp01(k);
  if (kk < 0.65) {
    const f = kk / 0.65;
    clearPose(c);
    c.pelvis.position.set(0, 2.0 + 3.0 * Math.sin(Math.PI * f), 0);
    c.pelvis.rotation.set(-0.35 * f, f * Math.PI * 1.4, 0.25 * Math.sin(Math.PI * f));
    c.torso.rotation.x = -0.55;
    c.head.rotation.x = -0.35;
    c.armL.rotation.set(-1.3, 0, 0.6);
    c.armR.rotation.set(-1.1, 0, -0.6);
    c.legL.rotation.x = 0.5;
    c.legR.rotation.x = 0.35;
    return;
  }
  collapse(c, 0.35 + ((kk - 0.65) / 0.35) * 0.65);
}

export function idleBreath(c, t, seed = 0) {
  clearPose(c);
  const shift = Math.sin(t * 0.8 + seed);
  c.pelvis.position.x = 0.08 * shift;
  c.pelvis.rotation.z = 0.025 * shift;
  c.torso.scale.y = 1 + 0.014 * Math.sin(t * Math.PI * 1.0 + seed);
  c.head.rotation.z = 0.04 * Math.sin(t * 1.7 + seed);
  c.head.rotation.y = 0.06 * Math.sin(t * 0.9 + seed);
  c.armL.rotation.z = 0.06 + 0.03 * Math.sin(t * 2 + seed);
  c.armR.rotation.z = -0.06 - 0.03 * Math.sin(t * 2 + seed);
}

// ---------- rb-mirror additions ----------

/** Run vertically straight up a wall (side: 'left' at wallX facing +x, or 'back' at wallZ facing +z). */
export function wallRun(c, x, y, z, ph, side = 'left') {
  c.root.position.set(x, y, z);
  c.root.rotation.order = 'YXZ';
  c.root.rotation.set(-Math.PI / 2 + 0.14, side === 'left' ? -Math.PI / 2 : Math.PI, 0);
  run(c, ph);
  c.head.rotation.x = -0.25;
}

/** Point with right arm and bob laughing. */
export function pointLaugh(c, t, seed = 0) {
  clearPose(c);
  const b = Math.sin(t * 15 + seed);
  c.torso.rotation.x = -0.1 + 0.12 * b;
  c.head.rotation.x = -0.18 + 0.1 * b;
  c.armR.rotation.set(-1.35 + 0.08 * b, 0, -0.12);
  c.armL.rotation.set(-0.75, 0, 0.35);
}

/** Deadpan posture hiding both hands deep in the hip pockets. */
export function hideHands(c, t, seed = 0) {
  idleBreath(c, t, seed);
  c.torso.rotation.x = 0.08;
  c.armL.rotation.set(0.06, 0, -0.32);
  c.armR.rotation.set(0.06, 0, 0.32);
}

/** Reach right arm forward to touch something. */
export function reachOut(c, k = 1, t = 0) {
  idleBreath(c, t);
  const s = smooth(clamp01(k));
  c.torso.rotation.x = 0.12 * s;
  c.armR.rotation.set(-1.42 * s, 0, -0.06);
  c.armL.rotation.z = 0.1;
}

/** Handshake pose between two facing characters. */
export function handshake(c, k = 0.5, leftHand = false) {
  clearPose(c);
  const bob = 0.16 * Math.sin(clamp01(k) * Math.PI * 3);
  c.torso.rotation.x = 0.08;
  const arm = leftHand ? c.armL : c.armR;
  arm.rotation.set(-1.12 + bob, 0, leftHand ? 0.15 : -0.15);
}

/** Double-bicep flex pose. */
export function flexPose(c, t = 0) {
  clearPose(c);
  const p = 0.05 * Math.sin(t * 10);
  c.torso.scale.y = 1.04 + 0.02 * Math.sin(t * 8);
  c.armL.rotation.set(-0.35, 0, 2.05 + p);
  c.armR.rotation.set(-0.35, 0, -2.05 - p);
  c.legL.rotation.z = 0.08;
  c.legR.rotation.z = -0.08;
}

/** Heavy lunging punch with right fist. */
export function punchPose(c, k = 1) {
  clearPose(c);
  const s = smooth(clamp01(k));
  c.torso.rotation.x = 0.22 * s;
  c.torso.rotation.y = lerp(-0.4, 0.55, s);
  c.legL.rotation.x = 0.45 * s;
  c.legR.rotation.x = -0.45 * s;
  c.armR.rotation.set(lerp(-0.4, -1.58, s), 0, -0.1);
  c.armL.rotation.set(0.45 * s, 0, 0.25);
  c.head.rotation.y = -0.35 * s;
}

/** Seated at a canteen table. */
export function sitPose(c, y = 1.2) {
  clearPose(c);
  c.pelvis.position.y = y;
  c.legL.rotation.x = -1.45;
  c.legR.rotation.x = -1.45;
  c.torso.rotation.x = 0.08;
  c.armL.rotation.set(-0.55, 0, 0.15);
  c.armR.rotation.set(-0.55, 0, -0.15);
}

// ---------- rb-floor13 additions ----------

const _v = new THREE.Vector3();
const _down = new THREE.Vector3(0, -1, 0);

/**
 * Aim a character's arm ('armL' or 'armR') so its hand/fingertip points directly at targetWorld,
 * accounting for character root transform (including non-uniform scale).
 */
export function reachArmToWorld(c, armKey, targetWorld) {
  c.root.updateMatrixWorld(true);
  const arm = c[armKey];
  _v.copy(targetWorld);
  c.torso.worldToLocal(_v);
  _v.sub(arm.position).normalize();
  arm.quaternion.setFromUnitVectors(_down, _v);
}

/**
 * Kid pointing at the glowing 13 button while glancing up at the operator.
 */
export function pointAtTarget(c, targetWorld, t = 0) {
  idleBreath(c, t, 1);
  c.torso.rotation.x = 0.08;
  c.armL.rotation.set(0.05, 0, 0.12); // suitcase arm steady at side
  reachArmToWorld(c, 'armR', targetWorld);
}

/**
 * Kid tugging Grandma's green coat hem/sleeve anxiously.
 */
export function tugCoatPose(c, targetWorld, t = 0) {
  idleBreath(c, t, 2);
  const tug = 0.14 * Math.sin(t * 7.5);
  c.torso.rotation.x = 0.12 + tug * 0.25;
  c.head.rotation.x = -0.32; // looking up at Grandma
  reachArmToWorld(c, 'armR', targetWorld);
  c.armR.rotation.x += tug;
}

/**
 * Frozen scared stance with a tiny tremor.
 */
export function frozenStare(c, t = 0) {
  clearPose(c);
  const shiver = 0.008 * Math.sin(t * 32);
  c.torso.rotation.z = shiver;
  c.armL.rotation.z = 0.08;
  c.armR.rotation.z = -0.08;
}

/**
 * Copy a real character's world position, yaw, and pose onto their mirror duplicate across z = mirrorZ.
 */
export function mirrorFrom(real, mirror, mirrorZ = 1.2) {
  const p = real.root.position;
  mirror.root.position.set(p.x, p.y, 2 * mirrorZ - p.z);
  mirror.root.rotation.set(0, Math.PI - real.root.rotation.y, 0);
  mirror.root.visible = real.root.visible;

  mirror.pelvis.position.set(real.pelvis.position.x, real.pelvis.position.y, -real.pelvis.position.z);
  mirror.pelvis.rotation.set(real.pelvis.rotation.x, -real.pelvis.rotation.y, -real.pelvis.rotation.z);
  mirror.torso.rotation.set(real.torso.rotation.x, -real.torso.rotation.y, -real.torso.rotation.z);
  mirror.torso.scale.copy(real.torso.scale);
  mirror.head.rotation.set(real.head.rotation.x, -real.head.rotation.y, -real.head.rotation.z);

  const mirrorLimb = (src, dst) => {
    dst.rotation.set(src.rotation.x, -src.rotation.y, -src.rotation.z);
  };
  mirrorLimb(real.armR, mirror.armL);
  mirrorLimb(real.armL, mirror.armR);
  mirrorLimb(real.legR, mirror.legL);
  mirrorLimb(real.legL, mirror.legR);
}
