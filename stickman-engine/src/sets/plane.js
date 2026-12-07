import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted, inkContour } from '../materials/painted.js';
import { rng, clamp, lerp, ease } from '../core/time.js';

const TAIL_SIT_RAD = (10 * Math.PI) / 180;
const MAIN_WHEEL_RADIUS = 0.26;
const MAIN_GEAR_Z = 0.92;
const PROP_OMEGA = 42.0;
const PROP_RAMP_SEC = 0.6;

function resolveAnchor(val, anchors, fallback) {
  if (typeof val === 'string' && anchors && anchors[val]) {
    const a = anchors[val];
    return [a[0] ?? 0, a[1] ?? 0, a[2] ?? 0];
  }
  if (Array.isArray(val)) {
    if (val.length === 2) return [val[0], 0, val[1]];
    if (val.length >= 3) return [val[0], val[1], val[2]];
  }
  return [fallback[0], fallback[1], fallback[2]];
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function evalTaxi(anim, tRel, baseState, anchors) {
  const t0 = anim.t ?? 0;
  const dur = Math.max(0.05, anim.dur ?? 2.0);
  if (tRel < t0) return null;

  const u = clamp((tRel - t0) / dur, 0, 1);
  const k = ease.inOutSine(u);
  const toPos = resolveAnchor(anim.to, anchors, baseState.pos);
  const dx = toPos[0] - baseState.pos[0];
  const dz = toPos[2] - baseState.pos[2];
  const dist = Math.hypot(dx, dz);

  const pos = [
    lerp(baseState.pos[0], toPos[0], k),
    lerp(baseState.pos[1], toPos[1], k) + (u > 0 && u < 1 ? Math.sin(u * Math.PI * 12) * 0.006 : 0),
    lerp(baseState.pos[2], toPos[2], k),
  ];

  return {
    pos,
    yaw: dist > 1e-4 ? Math.atan2(dx, dz) : baseState.yaw,
    pitch: 0,
    roll: 0,
    tailSit: 1,
    wheelSpin: baseState.wheelSpin + (dist * k) / MAIN_WHEEL_RADIUS,
    engineActive: u < 1,
    sparkState: null,
  };
}

export function evalFly(anim, tRel, baseState, anchors, curveCache) {
  const t0 = anim.t ?? 0;
  const dur = Math.max(0.05, anim.dur ?? 2.0);
  if (tRel < t0 && t0 > 0) return null;

  let curve = curveCache.get(anim);
  if (!curve) {
    const rawPts = Array.isArray(anim.path) && anim.path.length >= 2
      ? anim.path
      : [baseState.pos, [baseState.pos[0], baseState.pos[1] + 4, baseState.pos[2] + 20]];
    const vecs = rawPts.map((p) => {
      const rp = resolveAnchor(p, anchors, baseState.pos);
      return new THREE.Vector3(rp[0], rp[1], rp[2]);
    });
    curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.5);
    curveCache.set(anim, curve);
  }

  const u = clamp((tRel - t0) / dur, 0, 1);
  const pt = curve.getPointAt(u);
  const tan = curve.getTangentAt(u);
  const horiz = Math.hypot(tan.x, tan.z);
  const yaw = horiz > 1e-4 ? Math.atan2(tan.x, tan.z) : baseState.yaw;
  const pitch = -Math.atan2(tan.y, Math.max(1e-4, horiz));

  const uPrev = Math.max(0, u - 0.02);
  const uNext = Math.min(1, u + 0.02);
  const du = Math.max(1e-4, uNext - uPrev);
  const tanPrev = curve.getTangentAt(uPrev);
  const tanNext = curve.getTangentAt(uNext);
  const yawPrev = Math.atan2(tanPrev.x, tanPrev.z);
  const yawNext = Math.atan2(tanNext.x, tanNext.z);
  const dYaw = wrapAngle(yawNext - yawPrev) / du;
  const roll = clamp(-dYaw * 0.22, -0.55, 0.55);

  return {
    pos: [pt.x, pt.y, pt.z],
    yaw,
    pitch,
    roll,
    tailSit: 0,
    wheelSpin: baseState.wheelSpin,
    engineActive: true,
    sparkState: null,
  };
}

export function evalLand(anim, tRel, baseState, anchors) {
  const t0 = anim.t ?? 0;
  const dur = Math.max(0.1, anim.dur ?? 3.0);
  if (tRel < t0 && t0 > 0) return null;

  const fromPos = resolveAnchor(anim.from, anchors, [0, 12, -60]);
  const atPos = resolveAnchor(anim.at, anchors, baseState.pos);
  const dx = atPos[0] - fromPos[0];
  const dz = atPos[2] - fromPos[2];
  const horizDist = Math.hypot(dx, dz);
  const yaw = horizDist > 1e-4 ? Math.atan2(dx, dz) : baseState.yaw;

  const u = clamp((tRel - t0) / dur, 0, 1);
  const touchU = 0.55;
  const bounceEndU = 0.73;
  const touchFrac = 0.71;

  // Horizontal progress: ~C1-continuous across touchdown, braking smoothly to atPos
  let hProg;
  if (u <= touchU) {
    hProg = touchFrac * (u / touchU);
  } else {
    const r = (u - touchU) / (1 - touchU);
    hProg = touchFrac + (1 - touchFrac) * (1 - Math.pow(1 - r, 2));
  }

  // Height: glideslope + flare to 0 at 55%, one bounce (55%-73%), then rollout on ground
  const yStart = fromPos[1];
  const yGround = atPos[1];
  let y;
  if (u <= touchU) {
    const s = u / touchU;
    y = yGround + (yStart - yGround) * Math.pow(1 - s, 1.8);
  } else if (u <= bounceEndU) {
    const b = (u - touchU) / (bounceEndU - touchU);
    y = yGround + 0.55 * Math.sin(b * Math.PI);
  } else {
    y = yGround;
  }

  // Pitch: gentle nose-down descent -> flare nose-up at touch -> level rollout -> brake nod
  let pitch;
  if (u < 0.38) {
    pitch = 0.08;
  } else if (u <= touchU) {
    const f = ease.inOutSine((u - 0.38) / (touchU - 0.38));
    pitch = lerp(0.08, -0.10, f);
  } else if (u <= bounceEndU) {
    const b = (u - touchU) / (bounceEndU - touchU);
    pitch = lerp(-0.10, 0.0, ease.outCubic(b));
  } else {
    const brakeNod = Math.sin(clamp((u - 0.85) / 0.15, 0, 1) * Math.PI) * 0.03;
    pitch = brakeNod;
  }

  // Tail settles last (78% to 96% of dur)
  const tailSit = u <= 0.78 ? 0 : ease.inOutSine(clamp((u - 0.78) / 0.18, 0, 1));

  // Three white spark puffs at touchdown (55% of dur)
  let sparkState = null;
  const touchTime = t0 + touchU * dur;
  const dtTouch = tRel - touchTime;
  if (dtTouch >= 0 && dtTouch <= 0.45) {
    const touchX = lerp(fromPos[0], atPos[0], touchFrac);
    const touchZ = lerp(fromPos[2], atPos[2], touchFrac);
    sparkState = {
      p: clamp(dtTouch / 0.45, 0, 1),
      worldPos: [touchX, yGround, touchZ],
      yaw,
    };
  }

  const rollDist = Math.max(0, hProg - touchFrac) * horizDist;
  return {
    pos: [lerp(fromPos[0], atPos[0], hProg), y, lerp(fromPos[2], atPos[2], hProg)],
    yaw,
    pitch,
    roll: 0,
    tailSit,
    wheelSpin: baseState.wheelSpin + rollDist / MAIN_WHEEL_RADIUS,
    engineActive: u < 0.92,
    sparkState,
  };
}

export function evalWobble(anim, tRel, phases) {
  const t0 = anim.t ?? 0;
  const dur = anim.dur ?? Infinity;
  const dt = tRel - t0;
  if (dt < 0 || dt > dur) {
    return { dPitch: 0, dRoll: 0, dY: 0 };
  }
  const fadeIn = clamp(dt / 0.25, 0, 1);
  const fadeOut = Number.isFinite(dur) ? clamp((dur - dt) / 0.25, 0, 1) : 1;
  const env = Math.min(fadeIn, fadeOut);

  const dRoll = env * (0.14 * Math.sin(2.3 * dt + phases[0]) + 0.08 * Math.sin(4.1 * dt + phases[1]));
  const dPitch = env * (0.06 * Math.sin(1.9 * dt + phases[2]) + 0.035 * Math.sin(3.7 * dt + phases[3]));
  const dY = env * (0.12 * Math.sin(2.1 * dt + phases[2]));
  return { dPitch, dRoll, dY };
}

export function evalEngine(engineAnims, tRel, defaultActive) {
  let latest = null;
  for (let i = 0; i < engineAnims.length; i++) {
    const a = engineAnims[i];
    if ((a.t ?? 0) <= tRel) latest = a;
  }

  if (!latest) {
    return defaultActive ? PROP_OMEGA * Math.max(0, tRel) : 0;
  }

  const te = latest.t ?? 0;
  const dt = Math.max(0, tRel - te);
  const ramp = Math.min(dt, PROP_RAMP_SEC);
  const steady = Math.max(0, dt - PROP_RAMP_SEC);

  if (latest.on) {
    return 0.5 * (PROP_OMEGA / PROP_RAMP_SEC) * ramp * ramp + PROP_OMEGA * steady;
  }
  return PROP_OMEGA * te + PROP_OMEGA * ramp - 0.5 * (PROP_OMEGA / PROP_RAMP_SEC) * ramp * ramp;
}

export function evalPlaneState(animList, tRel, initialState, anchors, wobblePhases, curveCache) {
  const list = Array.isArray(animList) ? animList : [];
  const primaryAnims = [];
  const wobbleAnims = [];
  const engineAnims = [];

  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (!a || !a.do) continue;
    if (a.do === 'wobble') wobbleAnims.push(a);
    else if (a.do === 'engine') engineAnims.push(a);
    else if (a.do === 'taxi' || a.do === 'fly' || a.do === 'land') primaryAnims.push(a);
  }

  primaryAnims.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
  engineAnims.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));

  let state = {
    pos: [...initialState.pos],
    yaw: initialState.yaw,
    pitch: 0,
    roll: 0,
    tailSit: 1,
    wheelSpin: 0,
    engineActive: false,
    sparkState: null,
  };

  for (let i = 0; i < primaryAnims.length; i++) {
    const a = primaryAnims[i];
    const tEnd = (a.t ?? 0) + (a.dur ?? 2.0);
    const sampleT = i < primaryAnims.length - 1 && tRel >= (primaryAnims[i + 1].t ?? 0)
      ? Math.min(tRel, tEnd)
      : tRel;

    let res = null;
    if (a.do === 'taxi') res = evalTaxi(a, sampleT, state, anchors);
    else if (a.do === 'fly') res = evalFly(a, sampleT, state, anchors, curveCache);
    else if (a.do === 'land') res = evalLand(a, sampleT, state, anchors);

    if (res) {
      state = res;
    }
  }

  for (let i = 0; i < wobbleAnims.length; i++) {
    const w = evalWobble(wobbleAnims[i], tRel, wobblePhases);
    state.pitch += w.dPitch;
    state.roll += w.dRoll;
    if (state.pos[1] > 0.25) {
      state.pos[1] += w.dY;
    }
  }

  const propAngle = evalEngine(engineAnims, tRel, state.engineActive);
  return { ...state, propAngle };
}

export function createPlane(opts = {}, ctx = {}) {
  const anchors = ctx.anchors || {};
  const seed = String(opts.seed || 'plane:default');
  const variant = String(opts.variant || '140');
  const startPos = resolveAnchor(opts.at, anchors, [0, 0, 0]);
  const startYaw = ((typeof opts.heading === 'number' ? opts.heading : 0) * Math.PI) / 180;

  const rand = rng(`plane:wobble:${seed}`);
  const wobblePhases = [
    rand() * Math.PI * 2,
    rand() * Math.PI * 2,
    rand() * Math.PI * 2,
    rand() * Math.PI * 2,
  ];

  const group = new THREE.Group();
  const airframe = new THREE.Group();
  airframe.rotation.order = 'YXZ';
  group.add(airframe);

  const gearPivot = new THREE.Group();
  gearPivot.position.set(0, 0, MAIN_GEAR_Z);
  airframe.add(gearPivot);

  const bodyOrigin = new THREE.Group();
  bodyOrigin.position.set(0, 0, -MAIN_GEAR_Z);
  gearPivot.add(bodyOrigin);

  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };
  const addOutlined = (parent, geo, mat, contourPx = 0.022) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (contourPx > 0) {
      const outline = inkContour(geo, contourPx);
      disposables.push(outline.geometry, outline.material);
      parent.add(outline);
    }
    return mesh;
  };

  const accentHex = variant === '120' ? '#2d5b8f' : '#bd2f2e';
  const creamPaint = painted({
    base: '#f0e4c8',
    variation: 0.32,
    pattern: 'plates',
    grime: 0.18,
    size: 512,
    seed: `plane:cream:${seed}`,
    roughness: 0.56,
    metalness: 0.15,
  });
  const accentPaint = painted({
    base: accentHex,
    variation: 0.3,
    pattern: 'none',
    grime: 0.14,
    size: 256,
    seed: `plane:accent:${variant}:${seed}`,
    roughness: 0.55,
    metalness: 0.18,
  });
  const metalMat = painted({
    base: '#6f7782',
    variation: 0.35,
    pattern: 'plates',
    grime: 0.2,
    size: 256,
    seed: `plane:metal:${seed}`,
    roughness: 0.55,
    metalness: 0.3,
  });
  const tireMat = painted({
    base: '#25262b',
    variation: 0.3,
    pattern: 'none',
    grime: 0.3,
    size: 256,
    seed: `plane:tire:${seed}`,
    roughness: 0.85,
    metalness: 0.05,
  });
  const seatMat = painted({
    base: '#6e472b',
    variation: 0.4,
    pattern: 'none',
    grime: 0.25,
    size: 256,
    seed: `plane:seat:${seed}`,
    roughness: 0.8,
  });
  const dashMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.7 }));
  const glassMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x9ab8cc,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const sparkMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbfaf5, toneMapped: false }));

  // 1. Engine cowling (+Z nose)
  const cowlGeo = trackGeo(new RoundedBoxGeometry(0.92, 0.72, 1.50, 3, 0.16));
  const cowl = addOutlined(bodyOrigin, cowlGeo, creamPaint, 0.024);
  cowl.position.set(0, 1.08, 2.20);

  const grilleGeo = trackGeo(new RoundedBoxGeometry(0.56, 0.38, 0.10, 2, 0.04));
  const grille = new THREE.Mesh(grilleGeo, dashMat);
  grille.position.set(0, 1.06, 2.94);
  bodyOrigin.add(grille);

  // 2. Cabin lower hull (sill at y = 1.14)
  const hullGeo = trackGeo(new RoundedBoxGeometry(1.08, 0.52, 1.80, 3, 0.08));
  const hull = addOutlined(bodyOrigin, hullGeo, creamPaint, 0.024);
  hull.position.set(0, 0.88, 0.55);

  // Cabin roof / wing saddle (y = 1.84..2.00)
  const roofGeo = trackGeo(new RoundedBoxGeometry(1.08, 0.16, 1.45, 2, 0.04));
  const roof = addOutlined(bodyOrigin, roofGeo, creamPaint, 0.02);
  roof.position.set(0, 1.92, 0.30);

  // Cabin pillars (front angled windshield posts + rear cabin posts)
  const pillarGeo = trackGeo(new RoundedBoxGeometry(0.08, 0.78, 0.08, 2, 0.02));
  for (const sx of [-0.49, 0.49]) {
    const rearPost = addOutlined(bodyOrigin, pillarGeo, creamPaint, 0.012);
    rearPost.position.set(sx, 1.50, -0.34);

    const frontPost = addOutlined(bodyOrigin, pillarGeo, creamPaint, 0.012);
    frontPost.position.set(sx, 1.50, 1.22);
    frontPost.rotation.x = -0.52;
  }

  // Windshield & side windows (transparent + depthWrite:false so rayOccluded never blocks face)
  const windGeo = trackGeo(new THREE.PlaneGeometry(0.92, 0.78));
  const wind = new THREE.Mesh(windGeo, glassMat);
  wind.position.set(0, 1.50, 1.22);
  wind.rotation.x = -0.52;
  bodyOrigin.add(wind);

  const sideWinGeo = trackGeo(new THREE.PlaneGeometry(1.28, 0.66));
  for (const sx of [-0.52, 0.52]) {
    const sw = new THREE.Mesh(sideWinGeo, glassMat);
    sw.position.set(sx, 1.48, 0.36);
    sw.rotation.y = Math.PI / 2;
    bodyOrigin.add(sw);
  }

  // 3. Cabin interior + named pilot seat ("seat.pilot")
  const cushionGeo = trackGeo(new RoundedBoxGeometry(0.74, 0.12, 0.52, 2, 0.03));
  const cushion = new THREE.Mesh(cushionGeo, seatMat);
  cushion.position.set(0, 0.74, 0.38);
  bodyOrigin.add(cushion);

  const seatBackGeo = trackGeo(new RoundedBoxGeometry(0.72, 0.44, 0.10, 2, 0.03));
  const seatBack = new THREE.Mesh(seatBackGeo, seatMat);
  seatBack.position.set(0, 0.96, 0.12);
  seatBack.rotation.x = -0.14;
  bodyOrigin.add(seatBack);

  const dashGeo = trackGeo(new RoundedBoxGeometry(0.88, 0.24, 0.28, 2, 0.03));
  const dash = new THREE.Mesh(dashGeo, dashMat);
  dash.position.set(0, 1.12, 1.18);
  bodyOrigin.add(dash);

  const yokeStemGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 8));
  yokeStemGeo.rotateX(Math.PI / 2);
  const yokeStem = new THREE.Mesh(yokeStemGeo, metalMat);
  yokeStem.position.set(0, 1.06, 0.95);
  const yokeBarGeo = trackGeo(new RoundedBoxGeometry(0.26, 0.06, 0.04, 2, 0.01));
  const yokeBar = new THREE.Mesh(yokeBarGeo, dashMat);
  yokeBar.position.set(0, 1.06, 0.80);
  bodyOrigin.add(yokeStem, yokeBar);

  const pilotSeat = new THREE.Object3D();
  pilotSeat.name = 'seat.pilot';
  pilotSeat.position.set(0, 0.45, 0.40);
  bodyOrigin.add(pilotSeat);

  // 4. Rear fuselage tapered cone (z = -0.35 to -3.35)
  const tailBoomGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.50, 3.05, 14));
  tailBoomGeo.rotateX(-Math.PI / 2);
  tailBoomGeo.scale(0.95, 1.05, 1.0);
  const tailBoom = addOutlined(bodyOrigin, tailBoomGeo, creamPaint, 0.024);
  tailBoom.position.set(0, 1.14, -1.86);

  // Side accent stripe (red for 140, blue for 120)
  const fwdStripeGeo = trackGeo(new THREE.BoxGeometry(1.10, 0.14, 2.95));
  const fwdStripe = new THREE.Mesh(fwdStripeGeo, accentPaint);
  fwdStripe.position.set(0, 1.02, 1.25);
  bodyOrigin.add(fwdStripe);

  const aftStripeGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.11, 2.75));
  const aftStripe = new THREE.Mesh(aftStripeGeo, accentPaint);
  aftStripe.position.set(0, 1.14, -1.70);
  bodyOrigin.add(aftStripe);

  // 5. High straight wing (~10 m span) + wing tips + rear-spar struts
  const wingGeo = trackGeo(new RoundedBoxGeometry(8.8, 0.15, 1.45, 2, 0.05));
  const wing = addOutlined(bodyOrigin, wingGeo, creamPaint, 0.024);
  wing.position.set(0, 1.94, 0.28);

  const tipGeo = trackGeo(new RoundedBoxGeometry(0.62, 0.14, 1.38, 2, 0.05));
  for (const sx of [-4.70, 4.70]) {
    const tip = addOutlined(bodyOrigin, tipGeo, accentPaint, 0.022);
    tip.position.set(sx, 1.94, 0.28);
  }

  for (const s of [-1, 1]) {
    const p0 = new THREE.Vector3(s * 0.52, 0.72, -0.45);
    const p1 = new THREE.Vector3(s * 2.45, 1.88, -0.10);
    const dir = p1.clone().sub(p0);
    const len = dir.length();
    const strutGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, len, 8));
    const strut = addOutlined(bodyOrigin, strutGeo, metalMat, 0.012);
    strut.position.copy(p0).addScaledVector(dir, 0.5);
    strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  }

  // 6. Tail: vertical fin + horizontal tailplane
  const finShape = new THREE.Shape();
  finShape.moveTo(-0.55, 0);
  finShape.lineTo(0.45, 0);
  finShape.lineTo(0.05, 1.12);
  finShape.lineTo(-0.42, 1.12);
  finShape.closePath();
  const finGeo = trackGeo(new THREE.ExtrudeGeometry(finShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  }));
  finGeo.translate(0, 0, -0.04);
  finGeo.rotateY(Math.PI / 2);
  const fin = addOutlined(bodyOrigin, finGeo, creamPaint, 0.022);
  fin.position.set(0, 1.24, -2.90);

  const finStripeGeo = trackGeo(new RoundedBoxGeometry(0.11, 0.22, 0.62, 2, 0.02));
  const finStripe = new THREE.Mesh(finStripeGeo, accentPaint);
  finStripe.position.set(0, 2.24, -3.08);
  bodyOrigin.add(finStripe);

  const stabGeo = trackGeo(new RoundedBoxGeometry(3.10, 0.08, 0.85, 2, 0.03));
  const stab = addOutlined(bodyOrigin, stabGeo, creamPaint, 0.02);
  stab.position.set(0, 1.26, -3.00);

  // 7. Taildragger landing gear (main gear at z = 0.92, tailwheel at z = -3.05)
  const mainWheels = [];
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(MAIN_WHEEL_RADIUS, MAIN_WHEEL_RADIUS, 0.16, 18));
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.18, 12));
  hubGeo.rotateZ(Math.PI / 2);

  for (const s of [-1, 1]) {
    const lp0 = new THREE.Vector3(s * 0.36, 0.72, MAIN_GEAR_Z);
    const lp1 = new THREE.Vector3(s * 0.84, MAIN_WHEEL_RADIUS, MAIN_GEAR_Z);
    const ldir = lp1.clone().sub(lp0);
    const llen = ldir.length();
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.032, llen, 8));
    const leg = addOutlined(bodyOrigin, legGeo, metalMat, 0.012);
    leg.position.copy(lp0).addScaledVector(ldir, 0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ldir.normalize());

    const wGroup = new THREE.Group();
    wGroup.position.set(s * 0.88, MAIN_WHEEL_RADIUS, MAIN_GEAR_Z);
    addOutlined(wGroup, wheelGeo, tireMat, 0.016);
    const hub = new THREE.Mesh(hubGeo, creamPaint);
    wGroup.add(hub);
    bodyOrigin.add(wGroup);
    mainWheels.push(wGroup);
  }

  const tailStrutGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.018, 0.24, 8));
  const tailStrut = new THREE.Mesh(tailStrutGeo, metalMat);
  tailStrut.position.set(0, 0.92, -3.03);
  tailStrut.rotation.x = 0.25;
  bodyOrigin.add(tailStrut);

  const tailWheelGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 14));
  tailWheelGeo.rotateZ(Math.PI / 2);
  const tailWheel = addOutlined(bodyOrigin, tailWheelGeo, tireMat, 0.012);
  tailWheel.position.set(0, 0.81, -3.05);

  // 8. Two-blade propeller + spinner at nose
  const propGroup = new THREE.Group();
  propGroup.position.set(0, 1.08, 3.00);
  bodyOrigin.add(propGroup);

  const spinnerGeo = trackGeo(new THREE.ConeGeometry(0.15, 0.28, 14));
  spinnerGeo.rotateX(Math.PI / 2);
  const spinner = addOutlined(propGroup, spinnerGeo, accentPaint, 0.012);
  spinner.position.z = 0.08;

  const bladeGeo = trackGeo(new RoundedBoxGeometry(0.13, 1.72, 0.028, 2, 0.01));
  addOutlined(propGroup, bladeGeo, metalMat, 0.012);

  // 9. Three white touchdown spark puffs (in outer group, placed at world touchdown point)
  const sparksGroup = new THREE.Group();
  sparksGroup.visible = false;
  group.add(sparksGroup);
  const sparkGeo = trackGeo(new THREE.IcosahedronGeometry(0.24, 1));
  const sparkOffsets = [
    [-0.90, 0.14, 0.0],
    [0.90, 0.14, 0.0],
    [0.0, 0.22, -0.35],
  ];
  const sparkMeshes = sparkOffsets.map(([sx, sy, sz]) => {
    const m = new THREE.Mesh(sparkGeo, sparkMat);
    m.userData.baseOffset = [sx, sy, sz];
    sparksGroup.add(m);
    return m;
  });

  const initialState = { pos: startPos, yaw: startYaw };
  const curveCache = new WeakMap();

  function applyAnim(animList, tRel = 0) {
    const s = evalPlaneState(animList, tRel, initialState, anchors, wobblePhases, curveCache);

    group.position.set(s.pos[0], s.pos[1], s.pos[2]);
    airframe.position.set(0, 0, 0);
    airframe.rotation.set(s.pitch, s.yaw, s.roll);
    gearPivot.rotation.x = -s.tailSit * TAIL_SIT_RAD;
    propGroup.rotation.z = s.propAngle;

    for (let i = 0; i < mainWheels.length; i++) {
      mainWheels[i].rotation.x = s.wheelSpin;
    }

    if (s.sparkState) {
      const { p, worldPos, yaw } = s.sparkState;
      sparksGroup.visible = true;
      sparksGroup.position.set(
        worldPos[0] - s.pos[0],
        worldPos[1] - s.pos[1],
        worldPos[2] - s.pos[2]
      );
      sparksGroup.rotation.y = yaw;
      const sc = Math.sin(p * Math.PI) * 1.45;
      for (let i = 0; i < sparkMeshes.length; i++) {
        const m = sparkMeshes[i];
        const [bx, by, bz] = m.userData.baseOffset;
        const spread = 1 + p * 0.9;
        m.position.set(bx * spread, by + p * 0.55, bz - p * 0.45);
        m.scale.setScalar(Math.max(0.01, sc * (i === 2 ? 0.85 : 1.0)));
      }
    } else {
      sparksGroup.visible = false;
    }
  }

  function update(tSec, frame) {}

  applyAnim([], 0);
  group.userData.applyAnim = applyAnim;

  return {
    group,
    applyAnim,
    update,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
