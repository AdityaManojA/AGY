import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted, inkContour } from '../materials/painted.js';
import { makeSignTexture } from './sign.js';
import { clamp, rng } from '../core/time.js';

function createMuzzleStarTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.5;
  ctx.fillStyle = '#fff8c8';
  ctx.beginPath();
  const spikes = 7;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? size * 0.46 : size * 0.14;
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.14, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createLewisGun(seed = 'lewis1') {
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  const metalMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x3b3f45,
    roughness: 0.48,
    metalness: 0.45,
  }));
  const woodMat = painted({
    base: '#5c3822',
    variation: 0.45,
    pattern: 'planks',
    grime: 0.3,
    size: 512,
    seed: `lewis:wood:${seed}`,
    roughness: 0.75,
  });
  const brassMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xd9a520,
    roughness: 0.3,
    metalness: 0.72,
  }));

  // Bipod legs (ground at y = 0, pivot at y = 0.52)
  const bipod = new THREE.Group();
  bipod.position.set(0, 0.52, 0.35);
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.012, 0.58, 8));
  const legL = new THREE.Mesh(legGeo, metalMat);
  legL.position.set(0.14, -0.26, 0);
  legL.rotation.z = 0.48;
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, metalMat);
  legR.position.set(-0.14, -0.26, 0);
  legR.rotation.z = -0.48;
  legR.castShadow = true;
  bipod.add(legL, legR);
  group.add(bipod);

  // Upper gun assembly (recoils along -Z)
  const upper = new THREE.Group();
  upper.position.set(0, 0.55, 0);
  group.add(upper);

  // Receiver
  const recGeo = trackGeo(new RoundedBoxGeometry(0.09, 0.11, 0.44, 2, 0.015));
  const rec = new THREE.Mesh(recGeo, metalMat);
  rec.castShadow = true;
  upper.add(rec, inkContour(recGeo, 0.012));

  // Fat finned barrel shroud
  const shroudGeo = trackGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.66, 14));
  shroudGeo.rotateX(Math.PI / 2);
  const shroud = new THREE.Mesh(shroudGeo, metalMat);
  shroud.position.set(0, 0.01, 0.50);
  shroud.castShadow = true;
  upper.add(shroud, inkContour(shroudGeo, 0.012));

  // Cooling fins
  const finGeo = trackGeo(new THREE.CylinderGeometry(0.064, 0.064, 0.014, 12));
  finGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const fin = new THREE.Mesh(finGeo, metalMat);
    fin.position.set(0, 0.01, 0.25 + i * 0.09);
    upper.add(fin);
  }

  // Flat drum magazine on top
  const drumGeo = trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.055, 18));
  const drum = new THREE.Mesh(drumGeo, metalMat);
  drum.position.set(0, 0.09, 0.05);
  drum.castShadow = true;
  upper.add(drum, inkContour(drumGeo, 0.012));

  // Wooden stock
  const stockGeo = trackGeo(new RoundedBoxGeometry(0.065, 0.10, 0.34, 2, 0.015));
  const stock = new THREE.Mesh(stockGeo, woodMat);
  stock.position.set(0, -0.02, -0.36);
  stock.rotation.x = 0.12;
  stock.castShadow = true;
  upper.add(stock);

  // Muzzle flash star sprites
  const flashTex = trackMat(createMuzzleStarTexture());
  const flashMat = trackMat(new THREE.MeshBasicMaterial({
    map: flashTex,
    color: 0xffd266,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  }));
  const flashGeo = trackGeo(new THREE.PlaneGeometry(0.45, 0.45));
  const flashGroup = new THREE.Group();
  flashGroup.position.set(0, 0.01, 0.86);
  const f1 = new THREE.Mesh(flashGeo, flashMat);
  const f2 = new THREE.Mesh(flashGeo, flashMat);
  f2.rotation.y = Math.PI / 2;
  const f3 = new THREE.Mesh(flashGeo, flashMat);
  f3.rotation.x = Math.PI / 2;
  flashGroup.add(f1, f2, f3);
  flashGroup.visible = false;
  upper.add(flashGroup);

  // Arcing brass casings (InstancedMesh, 24 casings)
  const casingCount = 24;
  const casingGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.042, 6));
  const casingsMesh = new THREE.InstancedMesh(casingGeo, brassMat, casingCount);
  casingsMesh.frustumCulled = false;
  casingsMesh.visible = false;
  group.add(casingsMesh);

  // Jam smoke puff
  const smokeGeo = trackGeo(new THREE.IcosahedronGeometry(0.14, 1));
  const smokeMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xd8d4ce,
    roughness: 0.95,
    transparent: true,
    opacity: 0.75,
  }));
  const smokePuff = new THREE.Mesh(smokeGeo, smokeMat);
  smokePuff.position.set(0, 0.68, 0.15);
  smokePuff.visible = false;
  group.add(smokePuff);

  const dummy = new THREE.Object3D();

  group.userData.applyAnim = (animList, tRel) => {
    upper.position.set(0, 0.55, 0);
    upper.rotation.set(0, 0, 0);
    flashGroup.visible = false;
    casingsMesh.visible = false;
    smokePuff.visible = false;

    const anims = Array.isArray(animList) ? animList : [];
    const jamAnim = anims.find((a) => a.do === 'jam' && tRel >= (a.t ?? 0));
    const fireAnim = anims.find((a) => a.do === 'fire' && tRel >= (a.t ?? 0));

    if (jamAnim) {
      const jt = tRel - (jamAnim.t ?? 0);
      upper.rotation.z = Math.sin(jt * 45) * Math.exp(-jt * 9) * 0.14;
      if (jt < 1.1) {
        smokePuff.visible = true;
        const p = clamp(jt / 1.1, 0, 1);
        smokePuff.position.set(0.04 * p, 0.68 + p * 0.55, 0.15 - p * 0.1);
        smokePuff.scale.setScalar(0.5 + p * 1.9);
        smokeMat.opacity = 0.78 * (1 - p);
      }
      return;
    }

    if (fireAnim) {
      const ft = tRel - (fireAnim.t ?? 0);
      const dur = fireAnim.dur ?? 2.0;
      if (ft >= 0 && ft <= dur) {
        const shotIdx = Math.floor(ft * 10);
        const cycle = (ft * 10) % 1;

        // 0.03 m recoil per shot
        upper.position.z = -0.03 * Math.exp(-cycle * 9);

        // Muzzle flash for first 42% of each 0.1 s shot
        if (cycle < 0.42) {
          flashGroup.visible = true;
          flashGroup.rotation.z = shotIdx * 1.17;
          flashGroup.scale.setScalar(0.8 + (shotIdx % 3) * 0.18);
        }

        // Arcing brass casings
        casingsMesh.visible = true;
        for (let i = 0; i < casingCount; i++) {
          const s = shotIdx - i;
          if (s < 0) {
            dummy.position.set(0, -10, 0);
            dummy.scale.setScalar(0.001);
          } else {
            const dt = ft - s * 0.1;
            const vx = 1.5 + ((s * 37) % 10) * 0.06;
            const vy = 2.1 + ((s * 53) % 10) * 0.06;
            const vz = -0.35 + ((s * 19) % 10) * 0.05;
            const px = 0.08 + vx * dt;
            const py = Math.max(0.02, 0.58 + vy * dt - 4.9 * dt * dt);
            const pz = 0.04 + vz * dt;
            dummy.position.set(px, py, pz);
            dummy.rotation.set(dt * 14 + s, dt * 9, s * 0.7);
            dummy.scale.setScalar(1);
          }
          dummy.updateMatrix();
          casingsMesh.setMatrixAt(i, dummy.matrix);
        }
        casingsMesh.instanceMatrix.needsUpdate = true;
      }
    }
  };

  group.userData.dispose = () => {
    for (const d of disposables) d.dispose?.();
  };

  return group;
}

export function createTruck(roadCurve, parkPos = [18, 0, 11.5]) {
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  const greenMat = painted({
    base: '#2f4a3a',
    variation: 0.45,
    pattern: 'plates',
    grime: 0.45,
    size: 512,
    seed: 'truck:green',
    roughness: 0.65,
  });
  const creamMat = painted({
    base: '#e8dcc0',
    variation: 0.4,
    pattern: 'none',
    grime: 0.35,
    size: 512,
    seed: 'truck:cream',
    roughness: 0.68,
  });
  const trayWoodMat = painted({
    base: '#7a4d2c',
    variation: 0.55,
    pattern: 'planks',
    grime: 0.5,
    size: 512,
    seed: 'truck:wood',
    roughness: 0.82,
  });
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.88 }));
  const glassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ab8c9, roughness: 0.25, metalness: 0.2 }));

  const chassis = new THREE.Group();
  group.add(chassis);

  // Bonnet (+Z front)
  const bonnetGeo = trackGeo(new RoundedBoxGeometry(1.38, 0.72, 1.25, 3, 0.14));
  const bonnet = new THREE.Mesh(bonnetGeo, greenMat);
  bonnet.position.set(0, 0.82, 1.45);
  bonnet.castShadow = true;
  bonnet.receiveShadow = true;
  chassis.add(bonnet);

  // Cream grille
  const grilleGeo = trackGeo(new RoundedBoxGeometry(0.95, 0.62, 0.12, 2, 0.04));
  const grille = new THREE.Mesh(grilleGeo, creamMat);
  grille.position.set(0, 0.80, 2.08);
  chassis.add(grille);

  // Rounded cab
  const cabGeo = trackGeo(new RoundedBoxGeometry(1.56, 1.28, 1.32, 3, 0.16));
  const cab = new THREE.Mesh(cabGeo, greenMat);
  cab.position.set(0, 1.12, 0.32);
  cab.castShadow = true;
  cab.receiveShadow = true;
  chassis.add(cab);

  // Cream cab roof
  const roofGeo = trackGeo(new RoundedBoxGeometry(1.52, 0.18, 1.28, 3, 0.08));
  const roof = new THREE.Mesh(roofGeo, creamMat);
  roof.position.set(0, 1.76, 0.32);
  roof.castShadow = true;
  chassis.add(roof);

  // Windshield
  const windGeo = trackGeo(new THREE.PlaneGeometry(1.25, 0.52));
  const wind = new THREE.Mesh(windGeo, glassMat);
  wind.position.set(0, 1.36, 0.99);
  chassis.add(wind);

  // Flatbed tray
  const trayGeo = trackGeo(new RoundedBoxGeometry(1.72, 0.18, 2.25, 2, 0.03));
  const tray = new THREE.Mesh(trayGeo, trayWoodMat);
  tray.position.set(0, 0.72, -1.45);
  tray.castShadow = true;
  tray.receiveShadow = true;
  chassis.add(tray);

  const sideGeo = trackGeo(new RoundedBoxGeometry(0.08, 0.36, 2.25, 2, 0.02));
  for (const sx of [-0.82, 0.82]) {
    const side = new THREE.Mesh(sideGeo, greenMat);
    side.position.set(sx, 0.96, -1.45);
    side.castShadow = true;
    chassis.add(side);
  }

  // 4 Spoked wheels
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 16));
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.24, 12));
  hubGeo.rotateZ(Math.PI / 2);
  const spokeGeo = trackGeo(new THREE.BoxGeometry(0.25, 0.42, 0.04));

  const wheels = [];
  for (const [wx, wz] of [[-0.86, 1.48], [0.86, 1.48], [-0.86, -1.65], [0.86, -1.65]]) {
    const w = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, creamMat);
    w.add(tire, hub);
    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Mesh(spokeGeo, creamMat);
      sp.rotation.x = (s / 3) * Math.PI;
      w.add(sp);
    }
    w.position.set(wx, 0.38, wz);
    chassis.add(w);
    wheels.push(w);
  }

  // Pintle mount + Lewis gun on the tray
  const pintleGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.65, 8));
  const pintleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b3f45, roughness: 0.5 }));
  const pintle = new THREE.Mesh(pintleGeo, pintleMat);
  pintle.position.set(0, 1.05, -1.35);
  chassis.add(pintle);

  const trayGunPivot = new THREE.Group();
  trayGunPivot.position.set(0, 0.85, -1.35);
  const trayGun = createLewisGun('truckGun');
  trayGunPivot.add(trayGun);
  chassis.add(trayGunPivot);

  function evalPose(animList, tRel) {
    let pos = [...parkPos];
    let yaw = Math.PI * 0.45;
    let bounceY = 0;
    let roll = 0;
    let pitch = 0;
    let gunYaw = 0;
    let gunPitch = 0;
    let wheelSpin = 0;

    const anims = Array.isArray(animList) ? animList : [];
    const driveAnim = anims.find((a) => a.do === 'drive');
    const bounceAnim = anims.find((a) => a.do === 'bounce');
    const parkAnim = anims.find((a) => a.do === 'park');

    if (driveAnim && roadCurve) {
      const t0 = driveAnim.t ?? 0;
      const dur = Math.max(0.01, driveAnim.dur ?? 2.5);
      const p = clamp((tRel - t0) / dur, 0, 1);
      const u = 0.08 + p * 0.82;
      const pt = roadCurve.getPointAt(u);
      const tan = roadCurve.getTangentAt(u);
      pos = [pt.x, pt.y, pt.z];
      yaw = Math.atan2(tan.x, tan.z);
      wheelSpin = p * 90 / 0.38;
    } else if (parkAnim) {
      pos = [...parkPos];
    }

    if (bounceAnim) {
      const bt = Math.max(0, tRel - (bounceAnim.t ?? 0));
      bounceY = Math.abs(Math.sin(bt * 16)) * 0.22 + Math.sin(bt * 27) * 0.07;
      roll = Math.sin(bt * 15) * 0.14;
      pitch = Math.cos(bt * 21) * 0.09;
      gunYaw = Math.sin(bt * 12) * 0.65;
      gunPitch = Math.cos(bt * 17) * 0.35;
    }

    return { pos, yaw, bounceY, roll, pitch, gunYaw, gunPitch, wheelSpin };
  }

  let activeAnims = [];
  let shotOffsetSec = 0;
  group.userData.setShotOffset = (sec) => {
    shotOffsetSec = sec || 0;
  };
  group.userData.applyAnim = (animList, tRel) => {
    activeAnims = Array.isArray(animList) ? animList : [];
    const s = evalPose(activeAnims, tRel);
    group.position.set(s.pos[0], s.pos[1], s.pos[2]);
    group.rotation.y = s.yaw;
    chassis.position.y = s.bounceY;
    chassis.rotation.set(s.pitch, 0, s.roll);
    trayGunPivot.rotation.set(s.gunPitch, s.gunYaw, 0);
    for (const w of wheels) {
      w.rotation.x = s.wheelSpin;
    }
  };

  group.userData.evalAt = (globalFrame) => {
    const s = evalPose(activeAnims, globalFrame / 30 - shotOffsetSec);
    return s.pos;
  };

  group.userData.dispose = () => {
    trayGun.userData.dispose?.();
    for (const d of disposables) d.dispose?.();
  };

  return group;
}

export function createAmmoCrates() {
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  const crateMat = painted({
    base: '#c98b4b',
    variation: 0.55,
    pattern: 'planks',
    grime: 0.45,
    size: 512,
    seed: 'ammo:crate',
    roughness: 0.8,
  });
  const stencilTex = trackMat(makeSignTexture({
    width: 512,
    height: 256,
    bg: '#c98b4b',
    border: '#3b2416',
    borderWidth: 10,
    lines: [
      { text: '10,000', px: 76, y: 92, color: '#1c120d' },
      { text: 'ROUNDS', px: 68, y: 174, color: '#1c120d' },
    ],
  }));
  const stencilMat = trackMat(new THREE.MeshStandardMaterial({ map: stencilTex, roughness: 0.78 }));

  const crateGeo = trackGeo(new RoundedBoxGeometry(0.75, 0.48, 0.52, 2, 0.03));
  const labelGeo = trackGeo(new THREE.PlaneGeometry(0.62, 0.34));

  const positions = [
    [-0.40, 0.24, 0],
    [0.40, 0.24, 0.04],
    [-0.38, 0.72, -0.02],
    [0.38, 0.72, 0.02],
    [0.0, 1.20, 0.0],
  ];

  for (const [x, y, z] of positions) {
    const cg = new THREE.Group();
    const m = new THREE.Mesh(crateGeo, crateMat);
    m.castShadow = true;
    m.receiveShadow = true;
    const lbl = new THREE.Mesh(labelGeo, stencilMat);
    lbl.position.set(0, 0, 0.265);
    cg.add(m, inkContour(crateGeo, 0.015), lbl);
    cg.position.set(x, y, z);
    group.add(cg);
  }

  group.userData.dispose = () => {
    for (const d of disposables) d.dispose?.();
  };
  return group;
}

export function createCasingsPile() {
  const group = new THREE.Group();
  const count = 160;
  const geo = new THREE.CylinderGeometry(0.012, 0.012, 0.05, 6);
  const mat = new THREE.MeshStandardMaterial({ color: 0xd9a520, roughness: 0.3, metalness: 0.72 });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  group.add(mesh);

  const rand = rng('casings:pile');
  const items = [];
  for (let i = 0; i < count; i++) {
    const frac = i / count;
    const r = (1 - frac * 0.75) * (0.12 + rand() * 0.55);
    const a = rand() * Math.PI * 2;
    items.push({
      x: Math.cos(a) * r,
      y: 0.025 + frac * 0.36,
      z: Math.sin(a) * r,
      rx: rand() * Math.PI,
      ry: rand() * Math.PI,
      rz: rand() * Math.PI,
    });
  }

  const dummy = new THREE.Object3D();
  function setAmount(amount) {
    const visibleN = Math.round(clamp(amount, 0, 1) * count);
    for (let i = 0; i < count; i++) {
      if (i < visibleN) {
        const it = items[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(it.rx, it.ry, it.rz);
        dummy.scale.setScalar(1);
      } else {
        dummy.position.set(0, -10, 0);
        dummy.scale.setScalar(0.001);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  setAmount(0.15);

  group.userData.applyAnim = (animList, tRel) => {
    let amount = 0.15;
    for (const a of animList || []) {
      if (a.do === 'pile') {
        const dur = Math.max(0.01, a.dur ?? 1.5);
        amount = clamp((tRel - (a.t ?? 0)) / dur, 0, 1);
      }
    }
    setAmount(amount);
  };

  group.userData.dispose = () => {
    geo.dispose();
    mat.dispose();
  };
  return group;
}

export function createWrench() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x5c636e, roughness: 0.42, metalness: 0.6 });
  const shaftGeo = new RoundedBoxGeometry(0.035, 0.016, 0.34, 2, 0.004);
  const headGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.02, 12);
  const shaft = new THREE.Mesh(shaftGeo, mat);
  const head = new THREE.Mesh(headGeo, mat);
  head.position.set(0, 0, 0.17);
  group.add(shaft, head, inkContour(shaftGeo, 0.008), inkContour(headGeo, 0.008));
  group.userData.dispose = () => {
    shaftGeo.dispose();
    headGeo.dispose();
    mat.dispose();
  };
  return group;
}
