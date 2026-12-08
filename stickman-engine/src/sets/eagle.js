import * as THREE from 'three';
import { painted, inkContour } from '../materials/painted.js';
import { clamp, ease, lerp } from '../core/time.js';

function resolvePos(val, anchors, fallback) {
  if (Array.isArray(val)) {
    if (val.length === 2) return [Number(val[0]) || 0, 0, Number(val[1]) || 0];
    if (val.length >= 3) return [Number(val[0]) || 0, Number(val[1]) || 0, Number(val[2]) || 0];
  }
  if (typeof val === 'string') {
    const s = val.trim();
    const expr = s.match(/^([^\s+\-]+)\s*([+-])\s*\[\s*([^,\]]+)\s*,\s*([^,\]]+)\s*,\s*([^\]]+)\s*\]$/);
    if (expr) {
      const base = resolvePos(expr[1], anchors, fallback);
      const sign = expr[2] === '-' ? -1 : 1;
      return [
        base[0] + sign * (parseFloat(expr[3]) || 0),
        base[1] + sign * (parseFloat(expr[4]) || 0),
        base[2] + sign * (parseFloat(expr[5]) || 0),
      ];
    }
    if (anchors && Array.isArray(anchors[s])) {
      const a = anchors[s];
      return [a[0] ?? 0, a[1] ?? 0, a[2] ?? 0];
    }
  }
  return [fallback[0], fallback[1], fallback[2]];
}

function lerp3(a, b, k) {
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

function ensureCCW2D(pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  return area >= 0 ? pts : [...pts].reverse();
}

function addOutlinedMesh(parent, geo, mat, contourDist, trackDisposables, castShadow = true) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = false;
  parent.add(mesh);
  if (contourDist > 0) {
    const outline = inkContour(geo, contourDist);
    outline.material.toneMapped = false;
    trackDisposables.push(outline.geometry, outline.material);
    parent.add(outline);
  }
  return mesh;
}

function createTortoiseVisuals(trackGeo, trackMat, disposables) {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.set(0, 0.10, 0);
  root.add(pivot);

  const shellMat = painted({
    base: '#4e5e32',
    variation: 0.55,
    pattern: 'cobbles',
    grime: 0.38,
    ink: 0.35,
    size: 256,
    seed: 'tortoise:shell',
    roughness: 0.72,
  });
  const bellyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb6a16c, roughness: 0.8 }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x62733e, roughness: 0.78 }));
  const eyeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbfaf5, toneMapped: false }));
  const pupilMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0a0204, toneMapped: false }));

  // Green-brown domed shell (~0.30 m wide, ~0.34 m long)
  const domeGeo = trackGeo(new THREE.SphereGeometry(0.155, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52));
  domeGeo.scale(0.92, 0.78, 1.12);
  const dome = addOutlinedMesh(pivot, domeGeo, shellMat, 0.011, disposables);
  dome.position.set(0, -0.02, 0);

  // Plastron (belly plate)
  const bellyGeo = trackGeo(new THREE.CylinderGeometry(0.135, 0.125, 0.032, 12));
  bellyGeo.scale(0.92, 1.0, 1.12);
  const belly = addOutlinedMesh(pivot, bellyGeo, bellyMat, 0.009, disposables);
  belly.position.set(0, -0.035, 0);

  // Head (+Z)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, -0.015, 0.17);
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.034, 0.08, 8));
  neckGeo.rotateX(Math.PI / 2);
  const neck = addOutlinedMesh(headGroup, neckGeo, skinMat, 0.008, disposables);
  neck.position.set(0, 0, 0.02);

  const headGeo = trackGeo(new THREE.SphereGeometry(0.042, 10, 8));
  headGeo.scale(0.9, 0.85, 1.15);
  const head = addOutlinedMesh(headGroup, headGeo, skinMat, 0.009, disposables);
  head.position.set(0, 0.008, 0.062);

  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.012, 8, 8));
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.006, 6, 6));
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(sx * 0.028, 0.020, 0.082);
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(sx * 0.033, 0.021, 0.090);
    headGroup.add(eye, pupil);
  }
  pivot.add(headGroup);

  // Tail (-Z)
  const tailGeo = trackGeo(new THREE.ConeGeometry(0.018, 0.06, 6));
  tailGeo.rotateX(-Math.PI / 2);
  const tail = addOutlinedMesh(pivot, tailGeo, skinMat, 0.006, disposables);
  tail.position.set(0, -0.03, -0.18);

  // 4 stubby legs (bottom reaches y = -0.10 -> y = 0 in root space)
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.020, 0.075, 8));
  legGeo.translate(0, -0.037, 0);
  const legDefs = [
    { x: 0.095, y: -0.028, z: 0.095, phase: 0 },
    { x: -0.095, y: -0.028, z: 0.095, phase: Math.PI },
    { x: 0.095, y: -0.028, z: -0.095, phase: Math.PI },
    { x: -0.095, y: -0.028, z: -0.095, phase: 0 },
  ];
  const legs = legDefs.map((d) => {
    const lg = new THREE.Group();
    lg.position.set(d.x, d.y, d.z);
    addOutlinedMesh(lg, legGeo, skinMat, 0.008, disposables);
    lg.userData.phase = d.phase;
    pivot.add(lg);
    return lg;
  });

  return { root, pivot, headGroup, legs };
}

function createWingGeometry(side, trackGeo) {
  // Broad eagle wing in X-Z plane (+X for side=1, -X for side=-1) with 5 distinct finger feathers
  const pts2D = [
    [0.0, 0.16],
    [0.24, 0.21],
    [0.52, 0.19],
    [0.74, 0.12],
    // 5 splayed primary finger feathers at the wingtip
    [0.95, 0.13],
    [0.96, 0.09],
    [0.80, 0.05],
    [0.97, 0.03],
    [0.97, -0.01],
    [0.79, -0.03],
    [0.95, -0.07],
    [0.94, -0.11],
    [0.76, -0.11],
    [0.89, -0.17],
    [0.86, -0.21],
    [0.71, -0.18],
    [0.80, -0.25],
    [0.75, -0.28],
    // Broad scalloped trailing edge back to root
    [0.56, -0.26],
    [0.42, -0.29],
    [0.26, -0.27],
    [0.10, -0.25],
    [0.0, -0.20],
  ];
  const mapped = ensureCCW2D(pts2D.map(([x, z]) => [x * side, z]));
  const shape = new THREE.Shape();
  shape.moveTo(mapped[0][0], mapped[0][1]);
  for (let i = 1; i < mapped.length; i++) {
    shape.lineTo(mapped[i][0], mapped[i][1]);
  }
  shape.closePath();

  const geo = trackGeo(new THREE.ExtrudeGeometry(shape, {
    depth: 0.026,
    bevelEnabled: false,
    curveSegments: 1,
  }));
  geo.translate(0, 0, -0.013);
  geo.rotateX(Math.PI / 2); // map shape Y -> +Z
  geo.computeVertexNormals();
  return geo;
}

function createTailGeometry(trackGeo) {
  const pts2D = ensureCCW2D([
    [-0.08, 0.0],
    [0.08, 0.0],
    [0.22, -0.38],
    [0.14, -0.44],
    [0.05, -0.41],
    [0.0, -0.45],
    [-0.05, -0.41],
    [-0.14, -0.44],
    [-0.22, -0.38],
  ]);
  const shape = new THREE.Shape();
  shape.moveTo(pts2D[0][0], pts2D[0][1]);
  for (let i = 1; i < pts2D.length; i++) {
    shape.lineTo(pts2D[i][0], pts2D[i][1]);
  }
  shape.closePath();
  const geo = trackGeo(new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: false,
    curveSegments: 1,
  }));
  geo.translate(0, 0, -0.012);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createHookedBeakGeometry(trackGeo) {
  // Side profile in Z-Y: base at z=0, strong downward hook at z=0.14
  const profile = ensureCCW2D([
    [0.0, 0.036],
    [0.085, 0.034],
    [0.135, 0.012],
    [0.150, -0.036], // hooked tip
    [0.125, -0.008],
    [0.075, -0.004],
    [0.0, -0.024],
  ]);
  const shape = new THREE.Shape();
  shape.moveTo(profile[0][0], profile[0][1]);
  for (let i = 1; i < profile.length; i++) {
    shape.lineTo(profile[i][0], profile[i][1]);
  }
  shape.closePath();
  const geo = trackGeo(new THREE.ExtrudeGeometry(shape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 1,
  }));
  geo.translate(0, 0, -0.024);
  geo.rotateY(-Math.PI / 2); // profile X -> +Z forward
  geo.computeVertexNormals();
  return geo;
}

export function createEagle(opts = {}, ctx = {}) {
  const anchors = opts?.anchors || ctx?.anchors || {};
  const defaultCrag = resolvePos('hill.crag', anchors, [0, 6, -4]);
  const defaultCentre = resolvePos('hill.centre', anchors, [0, 0, 0]);

  const group = new THREE.Group();
  const rigGroup = new THREE.Group();
  rigGroup.rotation.order = 'YXZ';
  group.add(rigGroup);

  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  const bodyMat = painted({
    base: '#4c2c18',
    variation: 0.55,
    pattern: 'planks',
    grime: 0.35,
    ink: 0.25,
    size: 512,
    seed: 'eagle:feathers',
    roughness: 0.78,
  });
  const wingMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x452614, toneMapped: false }));
  const whiteHeadMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbfaf5, toneMapped: false }));
  const beakMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf2b824, toneMapped: false }));
  const talonMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe6a820, toneMapped: false }));
  const darkMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0a0204, toneMapped: false }));
  const irisMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf5c832, toneMapped: false }));

  // Body pivot (so perched tilts upright while feet stay at y=0)
  const bodyPivot = new THREE.Group();
  rigGroup.add(bodyPivot);

  // Torso
  const torsoGeo = trackGeo(new THREE.SphereGeometry(0.18, 16, 12));
  torsoGeo.scale(0.95, 0.92, 1.85);
  addOutlinedMesh(bodyPivot, torsoGeo, bodyMat, 0.014, disposables);

  // Fan tail
  const tailGeo = createTailGeometry(trackGeo);
  const tailMesh = addOutlinedMesh(bodyPivot, tailGeo, wingMat, 0.012, disposables);
  tailMesh.position.set(0, 0.02, -0.26);

  // White head & feathered collar
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.09, 0.24);
  bodyPivot.add(headPivot);

  const collarGeo = trackGeo(new THREE.ConeGeometry(0.145, 0.16, 12));
  collarGeo.rotateX(Math.PI / 2);
  const collar = addOutlinedMesh(headPivot, collarGeo, whiteHeadMat, 0.012, disposables);
  collar.position.set(0, -0.01, -0.02);

  const craniumGeo = trackGeo(new THREE.SphereGeometry(0.105, 14, 12));
  craniumGeo.scale(0.9, 0.92, 1.18);
  const cranium = addOutlinedMesh(headPivot, craniumGeo, whiteHeadMat, 0.013, disposables);
  cranium.position.set(0, 0.03, 0.06);

  // Yellow hooked beak
  const beakGeo = createHookedBeakGeometry(trackGeo);
  const beak = addOutlinedMesh(headPivot, beakGeo, beakMat, 0.010, disposables);
  beak.position.set(0, 0.024, 0.145);

  // Fierce eyes & dark brow ridges
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.020, 8, 8));
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.011, 8, 8));
  const browGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.012, 0.055));
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, irisMat);
    eye.position.set(sx * 0.078, 0.048, 0.095);
    const pupil = new THREE.Mesh(pupilGeo, darkMat);
    pupil.position.set(sx * 0.089, 0.048, 0.102);
    const brow = new THREE.Mesh(browGeo, darkMat);
    brow.position.set(sx * 0.076, 0.068, 0.096);
    brow.rotation.x = 0.22;
    brow.rotation.z = -sx * 0.18;
    headPivot.add(eye, pupil, brow);
  }

  // Broad wings with 5 finger feathers (~2.1 m total span)
  const wingPlusX = new THREE.Group();
  wingPlusX.position.set(0.12, 0.05, 0.06);
  addOutlinedMesh(wingPlusX, createWingGeometry(1, trackGeo), wingMat, 0.014, disposables);
  bodyPivot.add(wingPlusX);

  const wingMinusX = new THREE.Group();
  wingMinusX.position.set(-0.12, 0.05, 0.06);
  addOutlinedMesh(wingMinusX, createWingGeometry(-1, trackGeo), wingMat, 0.014, disposables);
  bodyPivot.add(wingMinusX);

  // Legs + talons + carried tortoise child copy
  const talonsGroup = new THREE.Group();
  talonsGroup.position.set(0, -0.14, 0.02);
  bodyPivot.add(talonsGroup);

  const legGeo = trackGeo(new THREE.CylinderGeometry(0.020, 0.014, 0.22, 8));
  const clawGeo = trackGeo(new THREE.ConeGeometry(0.010, 0.055, 6));
  for (const sx of [-1, 1]) {
    const leg = addOutlinedMesh(talonsGroup, legGeo, talonMat, 0.008, disposables);
    leg.position.set(sx * 0.065, -0.08, 0);
    for (const ang of [-0.35, 0, 0.35]) {
      const claw = new THREE.Mesh(clawGeo, darkMat);
      claw.position.set(sx * 0.065 + Math.sin(ang) * 0.02, -0.19, 0.02 + Math.cos(ang) * 0.018);
      claw.rotation.x = Math.PI * 0.72;
      talonsGroup.add(claw);
    }
  }

  // Carried tortoise (hidden unless carrying)
  const carried = createTortoiseVisuals(trackGeo, trackMat, disposables);
  carried.root.scale.setScalar(0.85);
  carried.root.position.set(0, -0.27, 0.03);
  carried.root.visible = false;
  talonsGroup.add(carried.root);

  function applyAnim(animList, tRel = 0) {
    const list = Array.isArray(animList) ? animList.filter((a) => a && a.do) : [];
    const primary = [];
    const tilts = [];
    const carries = [];

    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.do === 'tilt') tilts.push(a);
      else if (a.do === 'grab' || a.do === 'release') carries.push(a);
      else if (a.do === 'perch' || a.do === 'fly' || a.do === 'circle') primary.push(a);
    }
    primary.sort((a, b) => (a.t ?? -Infinity) - (b.t ?? -Infinity));
    tilts.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
    carries.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));

    // Latest active locomotion anim (later by t wins; default perch before any timed anim)
    let active = null;
    for (let i = 0; i < primary.length; i++) {
      const a = primary[i];
      const t0 = a.t ?? -Infinity;
      if (t0 <= tRel) active = a;
    }
    if (!active) {
      const perchFallback = primary.find((a) => a.do === 'perch');
      active = perchFallback || { do: 'perch', at: defaultCrag };
    }

    let pos = defaultCrag;
    let yaw = 0;
    let pitch = 0;
    let roll = 0;
    let bodyLocalY = 0;
    let bodyPitch = 0;
    let headBobX = 0;
    let headBobY = 0;
    let wingMode = 'glide';
    let flapAngle = 0;

    if (active.do === 'perch') {
      pos = resolvePos(active.at, anchors, defaultCrag);
      bodyLocalY = 0.36 + 0.012 * Math.sin(tRel * 2.4);
      bodyPitch = -0.64; // upright perched posture
      headBobX = 0.04 * Math.sin(tRel * 2.4) + 0.64 * 0.72; // keep head level while torso tilts up
      headBobY = 0.20 * Math.sin(tRel * 1.15);
      wingMode = 'folded';
      yaw = active.heading ?? 0.35;
    } else if (active.do === 'fly') {
      const t0 = active.t ?? 0;
      const dur = Math.max(0.05, active.dur ?? 1.5);
      const u = clamp((tRel - t0) / dur, 0, 1);
      const fromPos = resolvePos(active.from, anchors, defaultCrag);
      const toPos = resolvePos(active.to, anchors, [fromPos[0], fromPos[1] + 6, fromPos[2] - 8]);
      const arc = active.arc ?? 0;

      pos = [
        lerp(fromPos[0], toPos[0], u),
        lerp(fromPos[1], toPos[1], u) + arc * 4 * u * (1 - u),
        lerp(fromPos[2], toPos[2], u),
      ];
      const dx = toPos[0] - fromPos[0];
      const dz = toPos[2] - fromPos[2];
      const dy = (toPos[1] - fromPos[1]) + arc * 4 * (1 - 2 * u);
      const horiz = Math.hypot(dx, dz);
      yaw = horiz > 1e-4 ? Math.atan2(dx, dz) : 0;
      pitch = -Math.atan2(dy, Math.max(1e-4, horiz));
      wingMode = 'flap';
      const flapCycle = tRel * Math.PI * 2 * 2.8;
      flapAngle = Math.sin(flapCycle) * 0.56;
      bodyLocalY = -0.05 * Math.sin(flapCycle);
    } else if (active.do === 'circle') {
      const t0 = active.t ?? 0;
      const centre = resolvePos(active.centre ?? active.at, anchors, defaultCentre);
      const radius = active.radius ?? 4.5;
      const height = active.height ?? 7.5;
      const period = Math.max(0.5, active.period ?? 6.0);
      const theta = ((tRel - t0) / period) * Math.PI * 2;

      pos = [
        centre[0] + Math.cos(theta) * radius,
        centre[1] + height,
        centre[2] + Math.sin(theta) * radius,
      ];
      const dx = -Math.sin(theta);
      const dz = Math.cos(theta);
      yaw = Math.atan2(dx, dz);
      roll = 0.34; // bank inward toward circle centre
      wingMode = 'glide';
      flapAngle = 0.12 + 0.04 * Math.sin(tRel * 1.8);
    }

    // Head tilt modifier (curious 0.4 s tilt)
    let tiltRoll = 0;
    let tiltPitch = 0;
    let tiltYaw = 0;
    for (let i = 0; i < tilts.length; i++) {
      const tl = tilts[i];
      const dt = tRel - (tl.t ?? 0);
      if (dt >= 0) {
        const dur = Math.max(0.1, tl.dur ?? 0.4);
        const env = dt < 0.12
          ? ease.outCubic(dt / 0.12)
          : dt < dur
            ? 1
            : 1 - ease.inOutSine(clamp((dt - dur) / 0.35, 0, 1));
        tiltRoll = 0.48 * env;
        tiltPitch = -0.12 * env;
        tiltYaw = 0.25 * env;
      }
    }

    // Carrying state (grab / release)
    let carrying = false;
    for (let i = 0; i < carries.length; i++) {
      const c = carries[i];
      if ((c.t ?? 0) <= tRel) {
        carrying = c.do === 'grab';
      }
    }
    carried.root.visible = carrying;
    if (carrying) {
      const paddle = Math.sin(tRel * 16.0) * 0.42;
      for (const lg of carried.legs) {
        lg.rotation.x = Math.sin(tRel * 16.0 + lg.userData.phase) * 0.45;
      }
      carried.headGroup.rotation.y = paddle * 0.15;
    }

    group.position.set(pos[0], pos[1], pos[2]);
    rigGroup.rotation.set(pitch, yaw, roll);
    bodyPivot.position.set(0, bodyLocalY, 0);
    bodyPivot.rotation.set(bodyPitch, 0, 0);
    headPivot.rotation.set(headBobX + tiltPitch, headBobY + tiltYaw, tiltRoll);

    if (wingMode === 'folded') {
      wingPlusX.rotation.set(0.32, -1.18, -0.92);
      wingPlusX.scale.set(0.55, 1, 0.72);
      wingMinusX.rotation.set(0.32, 1.18, 0.92);
      wingMinusX.scale.set(0.55, 1, 0.72);
      talonsGroup.position.set(0, -0.14, 0.04);
      talonsGroup.rotation.x = 0.62;
    } else {
      wingPlusX.rotation.set(0, 0, flapAngle);
      wingPlusX.scale.set(1, 1, 1);
      wingMinusX.rotation.set(0, 0, -flapAngle);
      wingMinusX.scale.set(1, 1, 1);
      talonsGroup.position.set(0, -0.10, -0.08);
      talonsGroup.rotation.x = -0.75; // tucked back in flight
    }
  }

  applyAnim([], 0);
  group.userData.applyAnim = applyAnim;
  group.userData.dispose = () => {
    for (const d of disposables) d.dispose?.();
    group.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose?.();
        obj.material?.dispose?.();
      }
    });
  };

  return group;
}

export function createTortoise(opts = {}, ctx = {}) {
  const anchors = opts?.anchors || ctx?.anchors || {};
  const boulder = resolvePos('hill.boulder', anchors, [0, 0, 0]);
  const bedY = anchors?.['hill.bed']?.[1] ?? 0;
  const defaultPos = anchors?.['hill.boulder'] ? [boulder[0] + 1, bedY, boulder[2]] : [1, 0, 0];

  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  const vis = createTortoiseVisuals(trackGeo, trackMat, disposables);
  const group = vis.root;

  function applyAnim(animList, tRel = 0) {
    const list = Array.isArray(animList) ? animList.filter((a) => a && a.do) : [];

    // Untimed defaults (at / hidden without t) and timed anims sorted by t
    const untimedHidden = list.some((a) => a.do === 'hidden' && a.t === undefined);
    const atDefault = list.find((a) => a.do === 'at' && a.t === undefined);
    const timed = list
      .filter((a) => !(a.t === undefined && (a.do === 'at' || a.do === 'hidden')))
      .sort((a, b) => (a.t ?? -Infinity) - (b.t ?? -Infinity));

    let pos = resolvePos(atDefault?.pos ?? atDefault?.at, anchors, defaultPos);
    let rot = [0, 0, 0];
    let visible = !untimedHidden;
    let legMode = 'walk';
    let legTime = tRel;

    // Step deterministically through sorted timed anims up to tRel
    let frozenAt = null;
    for (let i = 0; i < timed.length; i++) {
      const a = timed[i];
      const t0 = a.t ?? -Infinity;
      if (t0 > tRel) break;

      if (a.do === 'hidden') {
        visible = false;
        continue;
      }

      if (a.do === 'freeze') {
        if (frozenAt === null || t0 > frozenAt) {
          frozenAt = t0;
        }
        continue;
      }

      visible = true;
      // A new motion anim starting at t0 after an earlier freeze unfreezes from t0
      if (frozenAt !== null && t0 > frozenAt) {
        frozenAt = null;
      }

      // Effective sample time: clamped by any freeze before the next unfreezing event
      let evalT = tRel;
      for (let j = i + 1; j < timed.length; j++) {
        const nt = timed[j].t ?? -Infinity;
        if (timed[j].do === 'freeze' && nt <= evalT) {
          evalT = Math.min(evalT, nt);
          break;
        }
        if (nt <= tRel && timed[j].do !== 'freeze') {
          evalT = Math.min(evalT, nt);
          break;
        }
      }

      if (a.do === 'at') {
        pos = resolvePos(a.pos ?? a.at, anchors, defaultPos);
        rot = [0, 0, 0];
        legMode = 'walk';
        legTime = evalT;
      } else if (a.do === 'fall') {
        const dur = Math.max(0.05, a.dur ?? 0.8);
        const u = clamp((evalT - t0) / dur, 0, 1);
        const fromPos = resolvePos(a.from, anchors, pos);
        const toPos = resolvePos(a.to, anchors, defaultPos);
        const spin = a.spin ?? 1.0;
        pos = lerp3(fromPos, toPos, u * u);
        rot = [u * spin * Math.PI * 2, 0, u * spin * Math.PI * 0.5];
        legMode = 'paddle';
        legTime = evalT;
      } else if (a.do === 'bounce') {
        const dur = Math.max(0.05, a.dur ?? 0.5);
        const u = clamp((evalT - t0) / dur, 0, 1);
        const startPos = [...pos];
        const startRot = [...rot];
        const toPos = resolvePos(a.to, anchors, defaultPos);
        pos = [
          lerp(startPos[0], toPos[0], u),
          lerp(startPos[1], toPos[1], u) + Math.sin(u * Math.PI) * 0.42,
          lerp(startPos[2], toPos[2], u),
        ];
        // Snap target rotation to nearest full turns so it lands upright smoothly
        const targetRx = Math.round(startRot[0] / (Math.PI * 2)) * Math.PI * 2;
        const targetRz = Math.round(startRot[2] / (Math.PI * 2)) * Math.PI * 2;
        const rk = ease.outCubic(u);
        rot = [lerp(startRot[0], targetRx, rk), 0, lerp(startRot[2], targetRz, rk)];
        legMode = u < 0.85 ? 'paddle' : 'walk';
        legTime = evalT;
      } else if (a.do === 'rewind') {
        const dur = Math.max(0.05, a.dur ?? 0.6);
        const u = clamp((evalT - t0) / dur, 0, 1);
        const startPos = [...pos];
        const startRot = [...rot];
        const toPos = resolvePos(a.to, anchors, defaultPos);
        pos = lerp3(startPos, toPos, u * u); // ease-in back up
        const targetRx = Math.round(startRot[0] / (Math.PI * 2)) * Math.PI * 2;
        const targetRz = Math.round(startRot[2] / (Math.PI * 2)) * Math.PI * 2;
        rot = [lerp(startRot[0], targetRx, u * 0.6), 0, lerp(startRot[2], targetRz, u * 0.6)];
        legMode = 'paddle';
        legTime = evalT;
      }
    }

    if (frozenAt !== null) {
      legTime = frozenAt;
    }

    group.visible = visible;
    group.position.set(pos[0], pos[1], pos[2]);
    vis.pivot.rotation.set(rot[0], rot[1], rot[2]);

    const amp = legMode === 'paddle' ? 0.55 : 0.20;
    const freq = legMode === 'paddle' ? 18.0 : 3.2;
    for (const lg of vis.legs) {
      lg.rotation.x = Math.sin(legTime * freq + lg.userData.phase) * amp;
    }
    vis.headGroup.rotation.y = Math.sin(legTime * 2.4) * 0.08;
  }

  applyAnim([], 0);
  group.userData.applyAnim = applyAnim;
  group.userData.dispose = () => {
    for (const d of disposables) d.dispose?.();
    group.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose?.();
        obj.material?.dispose?.();
      }
    });
  };

  return group;
}
