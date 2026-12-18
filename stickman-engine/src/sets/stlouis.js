import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted } from '../materials/painted.js';
import { gloss } from '../materials/gloss.js';
import { emitter } from '../fx/particles.js';
import { createCrowd } from './crowd.js';
import { rng, clamp, lerp } from '../core/time.js';

const CAR_STATES = new Set(['none', 'driving', 'parked', 'broken']);
const BUCKET_STATES = new Set(['full', 'empty']);

const STADIUM_POS = [300, 0, 0];
const WELL_CENTER = [-2.0, 0, -4.1];
const ORCHARD_TREE_BASE = [16.5, 0, -8.3];
const BROKEN_CAR_POS = [7.2, 0.02, 2.1];
const BROKEN_CAR_YAW = 1.48;

function addSolid(parent, mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function canvasTex(w, h, draw, track, repeat = null) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repeat) tex.repeat.set(repeat[0], repeat[1]);
  tex.needsUpdate = true;
  track(tex);
  return tex;
}

function roadZAt(x) {
  // Matches the gentle S-curve of roadCurve across x in [-55, 55]
  return -0.155 * x + 0.18 * Math.sin(x * 0.045);
}

function createMissouriGroundMat(trackMat) {
  const tex = canvasTex(512, 512, (ctx) => {
    const rand = rng('stlouis:groundTex');
    ctx.fillStyle = '#b48d53';
    ctx.fillRect(0, 0, 512, 512);
    const patches = ['#9d7740', '#c49d62', '#8f7e43', '#a88149', '#b89458'];
    for (let i = 0; i < 280; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const rx = 18 + rand() * 56;
      const ry = rx * (0.4 + rand() * 0.45);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand() * Math.PI * 2);
      ctx.globalAlpha = 0.20 + rand() * 0.24;
      ctx.fillStyle = patches[Math.floor(rand() * patches.length)];
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (let i = 0; i < 800; i++) {
      ctx.globalAlpha = 0.22 + rand() * 0.25;
      ctx.fillStyle = rand() > 0.45 ? '#75562c' : '#d6b47a';
      ctx.fillRect(rand() * 512, rand() * 512, 2 + rand() * 4, 1.5 + rand() * 2.5);
    }
    ctx.globalAlpha = 1;
  }, trackMat, [26, 26]);

  return trackMat(new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.92,
    metalness: 0.0,
  }));
}

function createDryClumpGeometry(trackGeo) {
  const stalks = [
    { x: 0.0, z: 0.0, rx: 0.08, rz: -0.06, h: 0.72, w: 0.042 },
    { x: 0.08, z: 0.06, rx: 0.18, rz: -0.14, h: 0.65, w: 0.038 },
    { x: -0.07, z: 0.05, rx: -0.15, rz: 0.18, h: 0.68, w: 0.038 },
    { x: 0.02, z: -0.08, rx: -0.16, rz: -0.12, h: 0.62, w: 0.036 },
  ];
  const positions = [];
  const normals = [];
  const indices = [];
  let vOff = 0;
  for (const s of stalks) {
    const cone = new THREE.ConeGeometry(s.w, s.h, 3, 1);
    cone.translate(0, s.h * 0.5, 0);
    cone.rotateX(s.rx);
    cone.rotateZ(s.rz);
    cone.translate(s.x, 0, s.z);
    const g = cone.toNonIndexed();
    g.computeVertexNormals();
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      indices.push(vOff + i);
    }
    vOff += pos.count;
    cone.dispose();
    g.dispose();
  }
  const merged = trackGeo(new THREE.BufferGeometry());
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setIndex(indices);
  return merged;
}

function createHazeTexture(trackMat) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const gx = ctx.createLinearGradient(0, 0, 256, 0);
  gx.addColorStop(0.0, 'rgba(235, 198, 142, 0.0)');
  gx.addColorStop(0.25, 'rgba(235, 198, 142, 0.85)');
  gx.addColorStop(0.75, 'rgba(235, 198, 142, 0.85)');
  gx.addColorStop(1.0, 'rgba(235, 198, 142, 0.0)');
  ctx.fillStyle = gx;
  ctx.fillRect(0, 0, 256, 128);

  const gy = ctx.createLinearGradient(0, 0, 0, 128);
  gy.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
  gy.addColorStop(0.45, 'rgba(255, 255, 255, 1.0)');
  gy.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = gy;
  ctx.fillRect(0, 0, 256, 128);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  trackMat(tex);
  return tex;
}

function createSpokeClusterGeometry(radius, spokeCount, trackGeo) {
  const positions = [];
  const normals = [];
  const indices = [];
  let vOff = 0;
  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * Math.PI * 2;
    const sp = new THREE.CylinderGeometry(0.017, 0.022, radius, 5);
    sp.translate(0, radius * 0.5, 0);
    sp.rotateX(a);
    const g = sp.toNonIndexed();
    g.computeVertexNormals();
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    for (let j = 0; j < pos.count; j++) {
      positions.push(pos.getX(j), pos.getY(j), pos.getZ(j));
      normals.push(norm.getX(j), norm.getY(j), norm.getZ(j));
      indices.push(vOff + j);
    }
    vOff += pos.count;
    sp.dispose();
    g.dispose();
  }
  const merged = trackGeo(new THREE.BufferGeometry());
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setIndex(indices);
  return merged;
}

function createWaterSurfaceMaterial(trackMat) {
  const tex = canvasTex(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0.0, '#7ed0e8');
    g.addColorStop(0.6, '#489ec0');
    g.addColorStop(1.0, '#2a6d8c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(220, 248, 255, 0.45)';
    ctx.lineWidth = 3;
    for (const r of [34, 66, 98]) {
      ctx.beginPath();
      ctx.arc(128, 128, r, 0.2, Math.PI * 1.45);
      ctx.stroke();
    }
  }, trackMat);

  return trackMat(new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.14,
    metalness: 0.15,
  }));
}

function createBuntingMaterial(trackMat) {
  const tex = canvasTex(256, 128, (ctx) => {
    ctx.fillStyle = '#f4efe2';
    ctx.fillRect(0, 0, 256, 128);
    // Concentric red / white / blue bunting bands mapped by radial UVs
    const bands = [
      { y: 0, h: 42, col: '#c62824' },
      { y: 42, h: 44, col: '#f5f0e2' },
      { y: 86, h: 42, col: '#1f427d' },
    ];
    for (const b of bands) {
      ctx.fillStyle = b.col;
      ctx.fillRect(0, b.y, 256, b.h);
    }
    ctx.strokeStyle = 'rgba(20, 14, 12, 0.22)';
    ctx.lineWidth = 3;
    for (let x = 16; x < 256; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
  }, trackMat);
  return trackMat(new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.78,
    side: THREE.DoubleSide,
  }));
}

function createFlagMaterial(trackMat) {
  const tex = canvasTex(256, 160, (ctx) => {
    const stripeH = 160 / 13;
    for (let i = 0; i < 13; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#c42b26' : '#f5f0e2';
      ctx.fillRect(0, i * stripeH, 256, stripeH + 1);
    }
    ctx.fillStyle = '#1f417c';
    ctx.fillRect(0, 0, 108, stripeH * 7);
    ctx.fillStyle = '#f5f0e2';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5; c++) {
        ctx.beginPath();
        ctx.arc(14 + c * 20, 12 + r * 18, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, trackMat);
  return trackMat(new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.72,
    side: THREE.DoubleSide,
  }));
}

function createMotorCar1904(carState, trackGeo, trackMat) {
  const carGroup = new THREE.Group();
  carGroup.name = 'car';

  const bodyMat = gloss({ base: '#7d201c', roughness: 0.28, clearcoat: 0.9 });
  const trimMat = gloss({ base: '#ebdcb6', roughness: 0.35, clearcoat: 0.65 });
  const brassMat = gloss({ base: '#e2b33d', metal: 0.92, roughness: 0.20 });
  const leatherMat = painted({
    base: '#4a2b18',
    variation: 0.4,
    pattern: 'plaster',
    grime: 0.35,
    size: 256,
    seed: 'stlouis:leather',
    roughness: 0.72,
  });
  const chassisMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x1e2024,
    roughness: 0.65,
    metalness: 0.3,
  }));
  const tireMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x1f1d1b,
    roughness: 0.88,
  }));
  const lensMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xf7eed4,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.22,
    roughness: 0.25,
  }));

  const chassis = new THREE.Group();
  carGroup.add(chassis);

  // Under-frame rails & running boards
  addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.18, 0.14, 3.15, 2, 0.02)), chassisMat)).position.set(0, 0.44, 0.10);
  for (const sx of [-0.74, 0.74]) {
    addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.24, 0.06, 1.85, 2, 0.015)), chassisMat)).position.set(sx, 0.36, 0.02);
  }
  // Axles
  for (const az of [1.35, -1.25]) {
    const ax = addSolid(chassis, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 1.72, 8)), chassisMat));
    ax.rotation.z = Math.PI / 2;
    ax.position.set(0, 0.48, az);
  }

  // Open passenger body tub (maroon with cream sill trim, low side openings so stickmen show clearly)
  addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.42, 0.16, 2.25, 2, 0.03)), bodyMat)).position.set(0, 0.56, -0.35);
  // Side panels
  for (const sx of [-0.66, 0.66]) {
    addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.10, 0.34, 2.15, 2, 0.02)), bodyMat)).position.set(sx, 0.76, -0.38);
    addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.12, 0.05, 2.18, 1, 0.01)), trimMat)).position.set(sx, 0.93, -0.38);
  }
  // Rear panel
  addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.42, 0.42, 0.12, 2, 0.03)), bodyMat)).position.set(0, 0.78, -1.44);
  // Front firewall / cowl
  addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.38, 0.44, 0.12, 2, 0.03)), bodyMat)).position.set(0, 0.80, 0.68);
  addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.40, 0.07, 0.16, 2, 0.02)), trimMat)).position.set(0, 1.03, 0.68);

  // Two open leather bench seats (sized for 2-3 stickmen)
  // Front bench
  addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.24, 0.16, 0.48, 2, 0.05)), leatherMat)).position.set(0, 0.66, 0.22);
  addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.26, 0.40, 0.14, 2, 0.05)), leatherMat)).position.set(0, 0.90, -0.02);
  // Back bench
  addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.26, 0.18, 0.50, 2, 0.05)), leatherMat)).position.set(0, 0.70, -0.92);
  addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.28, 0.44, 0.16, 2, 0.05)), leatherMat)).position.set(0, 0.96, -1.18);

  // Brass steering column & wheel (front right driver side in car local space)
  const colMesh = addSolid(chassis, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.028, 0.58, 8)), brassMat));
  colMesh.position.set(-0.32, 0.95, 0.50);
  colMesh.rotation.x = -0.58;
  const stWheel = addSolid(chassis, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.022, 8, 18)), brassMat));
  stWheel.position.set(-0.32, 1.17, 0.35);
  stWheel.rotation.x = Math.PI * 0.5 - 0.58;

  // Cast-iron engine block inside bonnet (visible when bonnet opens in 'broken' state)
  const engineBlock = addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.56, 0.44, 0.68, 2, 0.04)), chassisMat));
  engineBlock.position.set(0, 0.74, 1.18);
  const enginePipe = addSolid(chassis, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.52, 8)), brassMat));
  enginePipe.rotation.x = Math.PI / 2;
  enginePipe.position.set(0.18, 0.92, 1.18);

  // Hinged twin bonnet flaps
  const isBroken = carState === 'broken';
  const bonnetFlapGeo = trackGeo(new RoundedBoxGeometry(0.48, 0.06, 0.88, 2, 0.02));
  const bonnetSideGeo = trackGeo(new RoundedBoxGeometry(0.06, 0.34, 0.88, 2, 0.02));
  for (const side of [-1, 1]) {
    const flapPivot = new THREE.Group();
    flapPivot.position.set(side * 0.02, 1.04, 1.16);
    const topPanel = addSolid(flapPivot, new THREE.Mesh(bonnetFlapGeo, bodyMat));
    topPanel.position.set(side * 0.24, 0, 0);
    const sidePanel = addSolid(flapPivot, new THREE.Mesh(bonnetSideGeo, bodyMat));
    sidePanel.position.set(side * 0.47, -0.17, 0);
    if (isBroken) {
      flapPivot.rotation.z = side * 1.08;
    }
    chassis.add(flapPivot);
  }

  // Brass radiator grille & starting crank at front (+Z)
  addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.84, 0.56, 0.14, 2, 0.04)), brassMat)).position.set(0, 0.78, 1.66);
  addSolid(chassis, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.68, 0.44, 0.04, 1, 0.01)), chassisMat)).position.set(0, 0.78, 1.72);
  addSolid(chassis, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 10)), brassMat)).position.set(0, 1.09, 1.66);
  const crank = addSolid(chassis, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 6)), brassMat));
  crank.rotation.x = Math.PI / 2;
  crank.position.set(0, 0.46, 1.78);

  // Brass carriage lamps (2 headlamps + 2 side cowl lamps)
  const lampHousingGeo = trackGeo(new THREE.CylinderGeometry(0.10, 0.08, 0.16, 12));
  lampHousingGeo.rotateX(Math.PI / 2);
  const lampLensGeo = trackGeo(new THREE.CircleGeometry(0.085, 12));
  for (const [lx, ly, lz, sc] of [
    [-0.52, 0.88, 1.62, 1.0],
    [0.52, 0.88, 1.62, 1.0],
    [-0.74, 1.04, 0.64, 0.75],
    [0.74, 1.04, 0.64, 0.75],
  ]) {
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    lg.scale.setScalar(sc);
    addSolid(lg, new THREE.Mesh(lampHousingGeo, brassMat));
    const lens = new THREE.Mesh(lampLensGeo, lensMat);
    lens.position.z = 0.082;
    lg.add(lens);
    chassis.add(lg);
  }

  // Curved mudguards / fenders over wheels
  const fenderGeo = trackGeo(new THREE.CylinderGeometry(0.56, 0.56, 0.24, 14, 1, true, -Math.PI * 0.38, Math.PI * 0.76));
  fenderGeo.rotateZ(Math.PI / 2);
  for (const [fx, fz] of [[-0.84, 1.35], [0.84, 1.35], [-0.84, -1.25], [0.84, -1.25]]) {
    const f = new THREE.Mesh(fenderGeo, chassisMat);
    f.position.set(fx, 0.50, fz);
    f.castShadow = true;
    chassis.add(f);
  }

  // 4 High spoked carriage wheels (radius 0.48 m)
  const tireGeo = trackGeo(new THREE.TorusGeometry(0.43, 0.052, 10, 24));
  tireGeo.rotateY(Math.PI / 2);
  const rimGeo = trackGeo(new THREE.TorusGeometry(0.375, 0.026, 8, 24));
  rimGeo.rotateY(Math.PI / 2);
  const spokeGeo = createSpokeClusterGeometry(0.37, 10, trackGeo);
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.14, 10));
  hubGeo.rotateZ(Math.PI / 2);

  const wheels = [];
  const wheelConfigs = [
    { pos: [-0.84, 0.48, 1.35], frontLeftCameraSide: true },
    { pos: [0.84, 0.48, 1.35], frontLeftCameraSide: false },
    { pos: [-0.84, 0.48, -1.25], frontLeftCameraSide: false },
    { pos: [0.84, 0.48, -1.25], frontLeftCameraSide: false },
  ];
  for (const wc of wheelConfigs) {
    const w = new THREE.Group();
    w.position.set(wc.pos[0], wc.pos[1], wc.pos[2]);
    addSolid(w, new THREE.Mesh(tireGeo, tireMat));
    addSolid(w, new THREE.Mesh(rimGeo, trimMat));
    addSolid(w, new THREE.Mesh(spokeGeo, trimMat));
    addSolid(w, new THREE.Mesh(hubGeo, brassMat));
    if (isBroken && wc.frontLeftCameraSide) {
      w.position.y = 0.44;
      w.rotation.z = -0.44;
      w.rotation.y = 0.34;
    }
    carGroup.add(w);
    wheels.push(w);
  }
  if (isBroken) {
    chassis.rotation.z = 0.05;
    chassis.position.y = -0.04;
  }

  // Seat Object3Ds for `ride` and world anchor calculation
  const seatFront = new THREE.Object3D();
  seatFront.name = 'seat.front';
  seatFront.position.set(0, 0.42, 0.22);
  carGroup.add(seatFront);

  const seatPilot = new THREE.Object3D();
  seatPilot.name = 'seat.pilot';
  seatPilot.position.set(0, 0.42, 0.22);
  carGroup.add(seatPilot);

  const seatBack = new THREE.Object3D();
  seatBack.name = 'seat.back';
  seatBack.position.set(0, 0.46, -0.92);
  carGroup.add(seatBack);

  const sideObj = new THREE.Object3D();
  sideObj.name = 'car.side.marker';
  sideObj.position.set(-1.42, 0, 0.20);
  carGroup.add(sideObj);

  // Driving dust cloud emitter trailing behind car
  const trailPivot = new THREE.Group();
  trailPivot.position.set(0, 0.28, -1.95);
  trailPivot.rotation.set(-1.12, Math.PI / 2, 0);
  carGroup.add(trailPivot);

  const trailSmoke = emitter('smoke', {
    count: 24,
    size: 0.36,
    color: 0xd9bc8c,
    origin: [0, 0, 0],
    spread: [1.0, 2.5, 1.0],
    seed: 'stlouis:carTrailSmoke',
  });
  trailSmoke.object.visible = carState === 'driving';
  trailPivot.add(trailSmoke.object);

  const trailDust = emitter('dust', {
    count: 45,
    size: 0.048,
    color: 0xf4d6a2,
    origin: [0, 0.25, -2.2],
    spread: [1.6, 1.2, 2.8],
    seed: 'stlouis:carTrailDust',
  });
  trailDust.object.visible = carState === 'driving';
  carGroup.add(trailDust.object);

  // Engine steam puff emitter when broken
  const steamFx = emitter('smoke', {
    count: 16,
    size: 0.17,
    color: 0xeef2f5,
    origin: [0, 1.02, 1.18],
    spread: [0.35, 1.65, 0.35],
    seed: 'stlouis:carSteam',
  });
  steamFx.object.visible = carState === 'broken';
  carGroup.add(steamFx.object);

  function dispose() {
    trailSmoke.dispose();
    trailDust.dispose();
    steamFx.dispose();
  }

  return {
    carGroup,
    wheels,
    seatFront,
    seatBack,
    sideObj,
    trailSmoke,
    trailDust,
    steamFx,
    dispose,
  };
}

function buildRoadZone(group, roadCurve, bucketState, dustAmt, trackGeo, trackMat) {
  const rand = rng('stlouis:roadZone');

  // 1. Base Missouri summer ground (260 m x 260 m at [0,0,0], ends at x = +130, 80 m clear of stadium)
  const groundMat = createMissouriGroundMat(trackMat);
  const groundGeo = trackGeo(new THREE.PlaneGeometry(260, 260, 1, 1));
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  group.add(ground);

  // 2. Low rolling Missouri hills around horizon
  const hillMat = painted({
    base: '#8a7a44',
    variation: 0.5,
    pattern: 'none',
    grime: 0.35,
    size: 512,
    seed: 'stlouis:hills',
    roughness: 0.9,
  });
  const hillGeo = trackGeo(new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    const dist = 88 + rand() * 20;
    const h = new THREE.Mesh(hillGeo, hillMat);
    h.position.set(Math.cos(a) * dist, -0.4, Math.sin(a) * dist);
    h.scale.set(24 + rand() * 20, 5.5 + rand() * 7.5, 20 + rand() * 14);
    h.rotation.y = rand() * Math.PI;
    group.add(h);
  }

  // Distant hedgerow foliage line (instanced, 1 draw call)
  const hedgeGeo = trackGeo(new THREE.DodecahedronGeometry(1.7, 1));
  const hedgeMat = painted({
    base: '#4e6f30',
    variation: 0.55,
    pattern: 'none',
    grime: 0.25,
    size: 256,
    seed: 'stlouis:hedge',
    roughness: 0.88,
  });
  const hedgeCount = 42;
  const hedgeInst = new THREE.InstancedMesh(hedgeGeo, hedgeMat, hedgeCount);
  hedgeInst.frustumCulled = false;
  const hd = new THREE.Object3D();
  for (let i = 0; i < hedgeCount; i++) {
    const hx = -56 + (i / (hedgeCount - 1)) * 112;
    const hz = -48 + (rand() - 0.5) * 8;
    hd.position.set(hx, 1.1, hz);
    hd.scale.set(1.2 + rand() * 0.9, 0.9 + rand() * 0.6, 1.0 + rand() * 0.6);
    hd.rotation.y = rand() * Math.PI * 2;
    hd.updateMatrix();
    hedgeInst.setMatrixAt(i, hd.matrix);
  }
  hedgeInst.instanceMatrix.needsUpdate = true;
  group.add(hedgeInst);

  // 3. Dusty Dirt Road Ribbon + Wheel Ruts
  const roadMat = painted({
    base: '#b88b52',
    variation: 0.6,
    pattern: 'none',
    grime: 0.45,
    size: 512,
    seed: 'stlouis:roadDirt',
    roughness: 0.92,
    repeat: [18, 1],
  });
  const rutMat = painted({
    base: '#8c6236',
    variation: 0.5,
    pattern: 'none',
    grime: 0.5,
    size: 256,
    seed: 'stlouis:roadRuts',
    roughness: 0.9,
  });

  const roadSegs = 56;
  const roadW = 4.6;
  const roadPts = roadCurve.getPoints(roadSegs);
  const rVerts = [];
  const rUvs = [];
  const rIdx = [];
  for (let i = 0; i <= roadSegs; i++) {
    const p = roadPts[i];
    const t = roadCurve.getTangentAt(i / roadSegs);
    const nx = -t.z;
    const nz = t.x;
    rVerts.push(p.x - nx * roadW * 0.5, 0.028, p.z - nz * roadW * 0.5);
    rVerts.push(p.x + nx * roadW * 0.5, 0.028, p.z + nz * roadW * 0.5);
    rUvs.push(i / roadSegs, 0, i / roadSegs, 1);
    if (i < roadSegs) {
      const b = i * 2;
      rIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const roadGeo = trackGeo(new THREE.BufferGeometry());
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(rVerts, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUvs, 2));
  roadGeo.setIndex(rIdx);
  roadGeo.computeVertexNormals();
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  for (const off of [-0.92, 0.92]) {
    const rutPts = roadPts.map((p, i) => {
      const t = roadCurve.getTangentAt(i / roadSegs);
      return new THREE.Vector3(p.x - t.z * off, 0.036, p.z + t.x * off);
    });
    const rutGeo = trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rutPts), 44, 0.22, 5, false));
    rutGeo.scale(1, 0.14, 1);
    const rut = new THREE.Mesh(rutGeo, rutMat);
    rut.receiveShadow = true;
    group.add(rut);
  }

  // 4. Dry Summer Fields (instanced golden grass clumps)
  const clumpGeo = createDryClumpGeometry(trackGeo);
  const clumpMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.0,
  }));
  const clumpMax = 3600;
  const clumpMesh = new THREE.InstancedMesh(clumpGeo, clumpMat, clumpMax);
  clumpMesh.frustumCulled = false;
  clumpMesh.receiveShadow = true;
  const clumpPalette = [0xc89d42, 0xd9b35c, 0xb38a3b, 0xa89246];
  const col = new THREE.Color();
  let cPlaced = 0;
  let cAtt = 0;
  while (cPlaced < clumpMax && cAtt < clumpMax * 5) {
    cAtt++;
    const gx = -46 + rand() * 92;
    const gz = -40 + rand() * 68;
    const rz = roadZAt(gx);
    if (Math.abs(gz - rz) < 3.4) continue;
    if (Math.hypot(gx - WELL_CENTER[0], gz - WELL_CENTER[2]) < 3.5) continue;
    if (gx > 10 && gx < 27 && gz > -17 && gz < -4.5) continue;
    if (Math.hypot(gx + 18, gz + 28) < 8.5) continue;
    if (Math.hypot(gx - 10, gz + 33) < 8.0) continue;
    if (Math.hypot(gx - BROKEN_CAR_POS[0], gz - BROKEN_CAR_POS[2]) < 2.8) continue;
    if (Math.hypot(gx - 1.5, gz - 17.5) < 3.0) continue;

    hd.position.set(gx, 0, gz);
    hd.rotation.set((rand() - 0.5) * 0.1, rand() * Math.PI * 2, (rand() - 0.5) * 0.1);
    hd.scale.set(0.8 + rand() * 0.65, 0.75 + rand() * 0.55, 0.8 + rand() * 0.65);
    hd.updateMatrix();
    clumpMesh.setMatrixAt(cPlaced, hd.matrix);
    col.setHex(clumpPalette[Math.floor(rand() * clumpPalette.length)]);
    clumpMesh.setColorAt(cPlaced, col);
    cPlaced++;
  }
  clumpMesh.count = cPlaced;
  clumpMesh.instanceMatrix.needsUpdate = true;
  if (clumpMesh.instanceColor) clumpMesh.instanceColor.needsUpdate = true;
  group.add(clumpMesh);

  // 5. Split-Rail Fences (2 InstancedMeshes: posts & rails)
  const fenceWoodMat = painted({
    base: '#7a593b',
    variation: 0.55,
    pattern: 'planks',
    grime: 0.45,
    size: 512,
    seed: 'stlouis:fenceWood',
    roughness: 0.88,
  });

  const postCoords = [];
  const railSegs = [];
  const pushFenceRun = (pts) => {
    for (let i = 0; i < pts.length; i++) {
      postCoords.push(pts[i]);
      if (i < pts.length - 1) {
        railSegs.push([pts[i], pts[i + 1]]);
      }
    }
  };

  // North roadside fences (leaving gaps for well & orchard entrance)
  const buildRunsFromX = (xs, zOff) => xs.map((x) => [x, roadZAt(x) + zOff]);
  pushFenceRun(buildRunsFromX([-44, -40, -36, -32, -28, -24, -20, -16, -12, -8.5, -5.2], -3.3));
  pushFenceRun(buildRunsFromX([1.8, 4.8, 8.0, 11.4], -3.3));
  pushFenceRun(buildRunsFromX([26.2, 29.8, 33.4, 37.0, 40.6, 44.2], -3.3));

  // South roadside fences (kept out of x in [-14.5, +24.5] so no camera line of sight is ever blocked)
  pushFenceRun(buildRunsFromX([-44, -40, -36, -32, -28, -24, -20, -15.0], 4.2));
  pushFenceRun(buildRunsFromX([25.0, 29.0, 33.0, 37.0, 41.0, 45.0], 4.2));

  // Far pasture fence
  pushFenceRun([-38, -34, -30, -26, -22].map((x) => [x, -19.5]));
  pushFenceRun([-12, -8, -4, 0, 4, 8, 12, 16, 20, 24, 28, 32, 36].map((x) => [x, -19.5]));

  const fPostGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.08, 1.18, 6));
  const fPostInst = new THREE.InstancedMesh(fPostGeo, fenceWoodMat, postCoords.length);
  fPostInst.castShadow = true;
  fPostInst.receiveShadow = true;
  postCoords.forEach(([px, pz], idx) => {
    hd.position.set(px, 0.58, pz);
    hd.rotation.set((rand() - 0.5) * 0.06, rand() * Math.PI, (rand() - 0.5) * 0.06);
    hd.scale.setScalar(1);
    hd.updateMatrix();
    fPostInst.setMatrixAt(idx, hd.matrix);
  });
  fPostInst.instanceMatrix.needsUpdate = true;
  group.add(fPostInst);

  const fRailGeo = trackGeo(new THREE.BoxGeometry(1.0, 0.075, 0.075));
  const fRailInst = new THREE.InstancedMesh(fRailGeo, fenceWoodMat, railSegs.length * 2);
  fRailInst.castShadow = true;
  fRailInst.receiveShadow = true;
  let rIdxMesh = 0;
  for (const [p0, p1] of railSegs) {
    const dx = p1[0] - p0[0];
    const dz = p1[1] - p0[1];
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(-dz, dx);
    for (const ry of [0.42, 0.84]) {
      hd.position.set((p0[0] + p1[0]) * 0.5, ry + (rand() - 0.5) * 0.03, (p0[1] + p1[1]) * 0.5);
      hd.rotation.set(0, yaw, (rand() - 0.5) * 0.03);
      hd.scale.set(len + 0.14, 1, 1);
      hd.updateMatrix();
      fRailInst.setMatrixAt(rIdxMesh++, hd.matrix);
    }
  }
  fRailInst.instanceMatrix.needsUpdate = true;
  group.add(fRailInst);

  // 6. Telegraph Poles & Wires along north shoulder
  const poleTimberMat = painted({
    base: '#614127',
    variation: 0.45,
    pattern: 'planks',
    grime: 0.45,
    size: 512,
    seed: 'stlouis:poleTimber',
    roughness: 0.86,
  });
  const wireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.55, metalness: 0.45 }));
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.13, 5.4, 8));
  const crossGeo = trackGeo(new RoundedBoxGeometry(1.35, 0.09, 0.09, 1, 0.01));
  const poleXs = [-34, -18, 6.2, 29, 46];
  const polePts = poleXs.map((px) => [px, roadZAt(px) - 4.8]);
  for (const [px, pz] of polePts) {
    const pg = new THREE.Group();
    pg.position.set(px, 0, pz);
    addSolid(pg, new THREE.Mesh(poleGeo, poleTimberMat)).position.y = 2.7;
    addSolid(pg, new THREE.Mesh(crossGeo, poleTimberMat)).position.y = 4.95;
    group.add(pg);
  }
  for (let i = 0; i < polePts.length - 1; i++) {
    const [x0, z0] = polePts[i];
    const [x1, z1] = polePts[i + 1];
    for (const off of [-0.48, 0.48]) {
      const midX = (x0 + x1) * 0.5;
      const midZ = (z0 + z1) * 0.5 + off;
      const wCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x0, 4.95, z0 + off),
        new THREE.Vector3(midX, 4.35, midZ),
        new THREE.Vector3(x1, 4.95, z1 + off),
      ]);
      group.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(wCurve, 12, 0.014, 4, false)), wireMat));
    }
  }

  // 7. Distant Barn, Silo & Farmhouse
  const barnRedMat = painted({
    base: '#963829',
    variation: 0.55,
    pattern: 'planks',
    grime: 0.45,
    size: 512,
    seed: 'stlouis:barnRed',
    roughness: 0.85,
  });
  const creamWallMat = painted({
    base: '#dfd5be',
    variation: 0.4,
    pattern: 'planks',
    grime: 0.35,
    size: 512,
    seed: 'stlouis:houseCream',
    roughness: 0.82,
  });
  const shingleMat = painted({
    base: '#4e3c2e',
    variation: 0.5,
    pattern: 'planks',
    grime: 0.4,
    size: 512,
    seed: 'stlouis:shingles',
    roughness: 0.88,
  });

  // Barn at [-18, 0, -28]
  const barn = new THREE.Group();
  barn.position.set(-18, 0, -28);
  barn.rotation.y = 0.18;
  group.add(barn);
  addSolid(barn, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(8.6, 4.4, 7.2, 2, 0.04)), barnRedMat)).position.y = 2.2;
  const barnRoof = addSolid(barn, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(6.8, 2.8, 4)), shingleMat));
  barnRoof.rotation.y = Math.PI / 4;
  barnRoof.scale.set(1.06, 1.0, 0.88);
  barnRoof.position.y = 5.75;
  addSolid(barn, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.8, 3.0, 0.14, 1, 0.02)), creamWallMat)).position.set(0, 1.55, 3.62);
  addSolid(barn, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.3, 1.2, 0.12, 1, 0.02)), creamWallMat)).position.set(0, 3.65, 3.62);

  // Silo beside barn
  const silo = new THREE.Group();
  silo.position.set(-23.6, 0, -29.2);
  addSolid(silo, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 1.55, 6.8, 16)), creamWallMat)).position.y = 3.4;
  addSolid(silo, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.75, 1.5, 16)), shingleMat)).position.y = 7.5;
  group.add(silo);

  // Hay bales near barn
  const hayMat = painted({ base: '#d4a242', variation: 0.5, pattern: 'planks', grime: 0.3, size: 256, seed: 'stlouis:hay', roughness: 0.9 });
  const hayGeo = trackGeo(new THREE.CylinderGeometry(0.65, 0.65, 1.1, 10));
  hayGeo.rotateZ(Math.PI / 2);
  for (const [hx, hy, hz] of [[-12.2, 0.65, -24.5], [-10.9, 0.65, -25.1], [-11.5, 1.65, -24.8]]) {
    const b = addSolid(group, new THREE.Mesh(hayGeo, hayMat));
    b.position.set(hx, hy, hz);
  }

  // Farmhouse at [10, 0, -33]
  const house = new THREE.Group();
  house.position.set(10, 0, -33);
  house.rotation.y = -0.14;
  group.add(house);
  addSolid(house, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7.8, 3.8, 5.8, 2, 0.04)), creamWallMat)).position.y = 1.9;
  const hRoof = addSolid(house, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(6.2, 2.3, 4)), shingleMat));
  hRoof.rotation.y = Math.PI / 4;
  hRoof.scale.set(1.06, 1.0, 0.82);
  hRoof.position.y = 4.9;
  addSolid(house, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.75, 2.0, 0.75, 1, 0.02)), barnRedMat)).position.set(2.4, 5.0, -0.8);
  addSolid(house, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7.9, 0.22, 2.0, 1, 0.02)), poleTimberMat)).position.set(0, 0.11, 3.85);
  const pRoof = addSolid(house, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(8.1, 0.14, 2.2, 1, 0.02)), shingleMat));
  pRoof.position.set(0, 2.65, 3.85);
  pRoof.rotation.x = 0.16;
  const pPostGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 2.5, 6));
  for (const px of [-3.5, -1.1, 1.1, 3.5]) {
    addSolid(house, new THREE.Mesh(pPostGeo, creamWallMat)).position.set(px, 1.35, 4.75);
  }
  addSolid(house, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.0, 2.0, 0.12, 1, 0.02)), poleTimberMat)).position.set(0, 1.2, 2.92);

  // 8. Stone Farm Well at [-2.0, 0, -4.1] with Roof, Windlass Crank, Rope & Otto's Bucket
  const wellGroup = new THREE.Group();
  wellGroup.position.set(WELL_CENTER[0], WELL_CENTER[1], WELL_CENTER[2]);
  group.add(wellGroup);

  const stoneMat = painted({
    base: '#8c8378',
    variation: 0.55,
    pattern: 'cobbles',
    grime: 0.45,
    size: 512,
    seed: 'stlouis:wellStone',
    roughness: 0.88,
    repeat: [3, 1.5],
  });
  const copingMat = painted({
    base: '#9c9284',
    variation: 0.45,
    pattern: 'plaster',
    grime: 0.4,
    size: 256,
    seed: 'stlouis:wellCoping',
    roughness: 0.86,
  });
  const bucketWoodMat = painted({
    base: '#8b572d',
    variation: 0.45,
    pattern: 'planks',
    grime: 0.35,
    size: 256,
    seed: 'stlouis:bucketWood',
    roughness: 0.80,
  });
  const ironMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.5, metalness: 0.55 }));
  const ropeMat = painted({ base: '#c9b07c', variation: 0.35, pattern: 'planks', grime: 0.2, size: 256, seed: 'stlouis:rope', roughness: 0.9 });

  // Flagstone apron
  const apron = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.48, 1.55, 0.04, 18)), copingMat);
  apron.position.y = 0.02;
  apron.receiveShadow = true;
  wellGroup.add(apron);

  // Well masonry wall (outer + dark interior shaft)
  const wellWall = addSolid(wellGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.76, 0.80, 0.84, 18)), stoneMat));
  wellWall.position.y = 0.42;
  const wellHole = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.56, 16)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x101820 }))
  );
  wellHole.rotation.x = -Math.PI / 2;
  wellHole.position.y = 0.855;
  wellGroup.add(wellHole);

  // Ring of 14 chunky coping stones around the well rim
  const copingGeo = trackGeo(new RoundedBoxGeometry(0.32, 0.12, 0.26, 2, 0.03));
  const copingInst = new THREE.InstancedMesh(copingGeo, copingMat, 14);
  copingInst.castShadow = true;
  copingInst.receiveShadow = true;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    hd.position.set(Math.sin(a) * 0.67, 0.84, Math.cos(a) * 0.67);
    hd.rotation.set(0, a, 0);
    hd.scale.setScalar(1);
    hd.updateMatrix();
    copingInst.setMatrixAt(i, hd.matrix);
  }
  copingInst.instanceMatrix.needsUpdate = true;
  wellGroup.add(copingInst);

  // Two roof support posts + pitched wooden shingle roof
  for (const sx of [-0.74, 0.74]) {
    addSolid(wellGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.12, 2.08, 0.12, 1, 0.015)), poleTimberMat)).position.set(sx, 1.04, 0);
  }
  addSolid(wellGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.76, 0.10, 0.12, 1, 0.015)), poleTimberMat)).position.set(0, 2.04, 0);
  for (const [sz, rx] of [[-0.46, -0.56], [0.46, 0.56]]) {
    const rf = addSolid(wellGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.94, 0.08, 1.06, 1, 0.02)), shingleMat));
    rf.position.set(0, 2.34, sz);
    rf.rotation.x = rx;
  }

  // Windlass roller + coiled rope + iron crank + hanging rope
  const axle = addSolid(wellGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 1.48, 10)), bucketWoodMat));
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, 1.62, 0);
  const ropeCoil = addSolid(wellGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.38, 12)), ropeMat));
  ropeCoil.rotation.z = Math.PI / 2;
  ropeCoil.position.set(0, 1.62, 0);
  const hangRope = addSolid(wellGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 6)), ropeMat));
  hangRope.position.set(0, 1.18, 0.08);
  // Iron crank on +X post
  addSolid(wellGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.26, 0.04)), ironMat)).position.set(0.84, 1.52, 0);
  const crankHandle = addSolid(wellGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.20, 6)), ironMat));
  crankHandle.rotation.z = Math.PI / 2;
  crankHandle.position.set(0.94, 1.40, 0);

  // Wooden Bucket (Otto's) resting on front (+Z) stone rim: world [-2.0, 0.86, -3.40]
  const bucketGroup = new THREE.Group();
  bucketGroup.position.set(0, 0.88, 0.70);
  wellGroup.add(bucketGroup);

  const bProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.165, 0.0),
    new THREE.Vector2(0.215, 0.30),
    new THREE.Vector2(0.195, 0.30),
    new THREE.Vector2(0.148, 0.028),
    new THREE.Vector2(0.0, 0.028),
  ];
  addSolid(bucketGroup, new THREE.Mesh(trackGeo(new THREE.LatheGeometry(bProfile, 16)), bucketWoodMat));
  for (const [hy, hr] of [[0.075, 0.182], [0.23, 0.208]]) {
    const hoop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(hr, hr * 0.98, 0.032, 16, 1, true)), ironMat);
    hoop.position.y = hy;
    bucketGroup.add(hoop);
  }
  const bail = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.21, 0.011, 6, 18, Math.PI)), ironMat);
  bail.position.set(0, 0.27, 0);
  bail.rotation.x = 1.05; // tilted resting forward so water inside stays clearly visible
  bucketGroup.add(bail);

  // Water disc + sparkle glint when setOpts.bucket === "full"
  const waterDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.192, 18)),
    createWaterSurfaceMaterial(trackMat)
  );
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.y = 0.282;
  waterDisc.visible = bucketState === 'full';
  bucketGroup.add(waterDisc);

  const glintMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xf6fcff,
    toneMapped: false,
    side: THREE.DoubleSide,
  }));
  const waterGlint = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.042, 0)), glintMat);
  waterGlint.scale.set(1.2, 0.25, 1.2);
  waterGlint.position.set(0.05, 0.292, 0.04);
  waterGlint.visible = bucketState === 'full';
  bucketGroup.add(waterGlint);

  // Small wooden stool & milk can beside well for lived-in clutter
  const stoolTop = addSolid(wellGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 10)), bucketWoodMat));
  stoolTop.position.set(-0.98, 0.38, -0.35);
  for (const [lx, lz] of [[-0.1, -0.1], [0.1, -0.1], [0, 0.12]]) {
    const leg = addSolid(wellGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.02, 0.38, 6)), poleTimberMat));
    leg.position.set(-0.98 + lx, 0.19, -0.35 + lz);
  }
  const milkCanMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa4adb5, roughness: 0.38, metalness: 0.5 }));
  addSolid(wellGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 0.52, 12)), milkCanMat)).position.set(1.05, 0.26, -0.25);

  // 9. Small Apple Orchard (7 short trees with red apples + fallen apples)
  const trunkMat = painted({ base: '#69452a', variation: 0.45, pattern: 'planks', grime: 0.35, size: 256, seed: 'stlouis:appleTrunk', roughness: 0.86 });
  const leafPaletteMats = [
    painted({ base: '#4c7a2d', variation: 0.5, pattern: 'none', grime: 0.2, size: 256, seed: 'stlouis:leafA', roughness: 0.85 }),
    painted({ base: '#5d8f38', variation: 0.5, pattern: 'none', grime: 0.2, size: 256, seed: 'stlouis:leafB', roughness: 0.85 }),
  ];
  const appleMat = gloss({ base: '#d6241c', roughness: 0.22, clearcoat: 0.85 });

  const treeSpecs = [
    { x: ORCHARD_TREE_BASE[0], z: ORCHARD_TREE_BASE[2], sc: 1.0, hero: true },
    { x: 13.0, z: -9.3, sc: 0.92 },
    { x: 20.1, z: -8.9, sc: 0.96 },
    { x: 23.6, z: -9.9, sc: 0.90 },
    { x: 14.8, z: -13.1, sc: 1.04 },
    { x: 18.6, z: -13.5, sc: 0.98 },
    { x: 22.3, z: -13.2, sc: 0.94 },
  ];

  const aTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.22, 1.35, 8));
  const aBranchGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.11, 0.95, 6));
  const aCanopyGeo = trackGeo(new THREE.DodecahedronGeometry(0.82, 1));
  const applePositions = [];

  treeSpecs.forEach((ts, tIdx) => {
    const tg = new THREE.Group();
    tg.position.set(ts.x, 0, ts.z);
    tg.scale.setScalar(ts.sc);
    group.add(tg);

    const tr = addSolid(tg, new THREE.Mesh(aTrunkGeo, trunkMat));
    tr.position.y = 0.675;

    for (const [bx, by, bz, rz, rx] of [[-0.28, 1.42, 0.08, 0.55, 0.15], [0.28, 1.45, -0.06, -0.52, -0.18], [0.02, 1.48, 0.24, 0.08, 0.48]]) {
      const br = addSolid(tg, new THREE.Mesh(aBranchGeo, trunkMat));
      br.position.set(bx, by, bz);
      br.rotation.set(rx, 0, rz);
    }

    const puffs = [
      [0, 2.35, 0, 1.18, 0.88, 1.12],
      [-0.78, 2.02, 0.22, 0.92, 0.78, 0.90],
      [0.78, 2.05, -0.18, 0.94, 0.76, 0.92],
      [0.12, 2.12, 0.68, 0.88, 0.76, 0.82],
      [-0.18, 2.15, -0.68, 0.90, 0.78, 0.84],
    ];
    puffs.forEach(([px, py, pz, sx, sy, sz], pIdx) => {
      const cMesh = addSolid(tg, new THREE.Mesh(aCanopyGeo, leafPaletteMats[(tIdx + pIdx) % 2]));
      cMesh.position.set(px, py, pz);
      cMesh.scale.set(sx, sy, sz);
    });

    // Place 11 red apples around outer visible faces of canopy
    for (let k = 0; k < 11; k++) {
      const ang = (k / 11) * Math.PI * 2 + tIdx * 0.4;
      const rad = 0.85 + rand() * 0.35;
      const ay = (1.72 + rand() * 0.85) * ts.sc;
      applePositions.push([
        ts.x + Math.cos(ang) * rad * ts.sc,
        ay,
        ts.z + Math.sin(ang) * rad * ts.sc,
      ]);
    }
  });

  // Fallen apples on ground under orchard trees (keep clear of [16.5, -7.65] stickman feet)
  const groundAppleOffsets = [
    [15.4, -7.8], [15.7, -8.3], [17.4, -7.7], [17.7, -8.6],
    [13.6, -8.5], [19.6, -8.2], [20.5, -8.5], [22.9, -9.1],
    [14.2, -12.2], [18.9, -12.5],
  ];
  for (const [ax, az] of groundAppleOffsets) {
    applePositions.push([ax, 0.075, az]);
  }

  // Bushel basket with apples near hero tree
  const basket = new THREE.Group();
  basket.position.set(15.35, 0, -8.45);
  addSolid(basket, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.21, 0.36, 12)), bucketWoodMat)).position.y = 0.18;
  group.add(basket);
  for (const [ax, ay, az] of [[0, 0.37, 0], [-0.09, 0.36, 0.07], [0.09, 0.36, 0.05], [0.02, 0.37, -0.09], [-0.05, 0.41, -0.02]]) {
    applePositions.push([15.35 + ax, ay, -8.45 + az]);
  }

  const appleGeo = trackGeo(new THREE.SphereGeometry(0.082, 8, 6));
  const appleInst = new THREE.InstancedMesh(appleGeo, appleMat, applePositions.length);
  appleInst.castShadow = true;
  applePositions.forEach(([ax, ay, az], idx) => {
    hd.position.set(ax, ay, az);
    hd.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
    hd.scale.setScalar(0.9 + rand() * 0.25);
    hd.updateMatrix();
    appleInst.setMatrixAt(idx, hd.matrix);
  });
  appleInst.instanceMatrix.needsUpdate = true;
  group.add(appleInst);

  // 10. Global Road Dust Haze & Drifting Dust Motes (`setOpts.dust`)
  const roadDustFx = emitter('dust', {
    count: 160,
    size: 0.042,
    color: 0xf6ddb0,
    origin: [0, 0.25, 0],
    spread: [44, 4.5, 36],
    seed: 'stlouis:roadDust',
  });
  roadDustFx.object.visible = dustAmt > 0.005;
  roadDustFx.object.count = Math.max(1, Math.round(160 * dustAmt));
  roadDustFx.object.material.opacity = 0.22 + 0.50 * dustAmt;
  group.add(roadDustFx.object);

  const hazeTex = createHazeTexture(trackMat);
  const hazeMat = trackMat(new THREE.MeshBasicMaterial({
    map: hazeTex,
    transparent: true,
    opacity: 0.26 * dustAmt,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const hazeGeo = trackGeo(new THREE.PlaneGeometry(52, 7.5));
  const hazePlanes = [];
  for (const [hx, hy, hz, phase] of [
    [-2, 3.0, -10, 0.0],
    [6, 3.4, -22, 1.7],
    [-8, 3.8, -36, 3.1],
  ]) {
    const hm = new THREE.Mesh(hazeGeo, hazeMat);
    hm.position.set(hx, hy, hz);
    hm.visible = dustAmt > 0.01;
    group.add(hm);
    hazePlanes.push({ mesh: hm, x0: hx, y0: hy, phase });
  }

  return {
    waterGlint,
    roadDustFx,
    hazePlanes,
  };
}

function buildStadiumZone(group, trackGeo, trackMat) {
  const sg = new THREE.Group();
  sg.position.set(STADIUM_POS[0], STADIUM_POS[1], STADIUM_POS[2]);
  group.add(sg);

  // 1. Ground plane (180 m x 180 m, never overlaps road zone at x <= 130)
  const stGroundGeo = trackGeo(new THREE.PlaneGeometry(180, 180));
  stGroundGeo.rotateX(-Math.PI / 2);
  const stGround = new THREE.Mesh(stGroundGeo, createMissouriGroundMat(trackMat));
  stGround.receiveShadow = true;
  sg.add(stGround);

  // Outer perimeter tree/berm ring (r = 52..68 m)
  const bermMat = painted({ base: '#6f7e44', variation: 0.45, pattern: 'none', grime: 0.3, size: 256, seed: 'stlouis:stBerm', roughness: 0.9 });
  const treeMat = painted({ base: '#4c7530', variation: 0.5, pattern: 'none', grime: 0.25, size: 256, seed: 'stlouis:stTrees', roughness: 0.86 });
  const treeGeo = trackGeo(new THREE.DodecahedronGeometry(2.2, 1));
  const treeRing = new THREE.InstancedMesh(treeGeo, treeMat, 28);
  treeRing.frustumCulled = false;
  const td = new THREE.Object3D();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const rad = 52 + (i % 3) * 4;
    td.position.set(Math.cos(a) * rad, 1.5, Math.sin(a) * rad + 16);
    td.scale.set(1.3, 1.1 + (i % 2) * 0.4, 1.2);
    td.rotation.y = a;
    td.updateMatrix();
    treeRing.setMatrixAt(i, td.matrix);
  }
  treeRing.instanceMatrix.needsUpdate = true;
  sg.add(treeRing);

  const hillGeo = trackGeo(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const h = new THREE.Mesh(hillGeo, bermMat);
    h.position.set(Math.cos(a) * 68, -0.4, Math.sin(a) * 68 + 16);
    h.scale.set(22, 6, 18);
    sg.add(h);
  }

  // 2. Curving Cinder Track Oval (finish straight along x in [-20, +20] at z = 0, turn radius 22 m centered at z = +22)
  const trackCurvePts = [];
  const straightHalf = 20;
  const turnR = 22;
  const centerZ = 22;
  for (let i = 0; i <= 12; i++) trackCurvePts.push(new THREE.Vector3(lerp(-straightHalf, straightHalf, i / 12), 0, 0));
  for (let i = 1; i <= 18; i++) {
    const a = -Math.PI / 2 + (i / 18) * Math.PI;
    trackCurvePts.push(new THREE.Vector3(straightHalf + Math.cos(a) * turnR, 0, centerZ + Math.sin(a) * turnR));
  }
  for (let i = 1; i <= 12; i++) trackCurvePts.push(new THREE.Vector3(lerp(straightHalf, -straightHalf, i / 12), 0, centerZ * 2));
  for (let i = 1; i < 18; i++) {
    const a = Math.PI / 2 + (i / 18) * Math.PI;
    trackCurvePts.push(new THREE.Vector3(-straightHalf + Math.cos(a) * turnR, 0, centerZ + Math.sin(a) * turnR));
  }
  const trackCurve = new THREE.CatmullRomCurve3(trackCurvePts, true);
  const segs = 96;
  const trackW = 7.6;
  const tVerts = [];
  const tUvs = [];
  const tIdx = [];
  for (let i = 0; i <= segs; i++) {
    const u = (i % segs) / segs;
    const p = trackCurve.getPointAt(u);
    const tan = trackCurve.getTangentAt(u);
    const nx = -tan.z;
    const nz = tan.x;
    tVerts.push(p.x - nx * trackW * 0.5, 0.035, p.z - nz * trackW * 0.5);
    tVerts.push(p.x + nx * trackW * 0.5, 0.035, p.z + nz * trackW * 0.5);
    tUvs.push(i / segs, 0, i / segs, 1);
    if (i < segs) {
      const b = i * 2;
      tIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const cinderMat = painted({
    base: '#3b3531',
    variation: 0.55,
    pattern: 'none',
    grime: 0.45,
    size: 512,
    seed: 'stlouis:cinderTrack',
    roughness: 0.92,
    repeat: [28, 1],
  });
  const trackGeoBuf = trackGeo(new THREE.BufferGeometry());
  trackGeoBuf.setAttribute('position', new THREE.Float32BufferAttribute(tVerts, 3));
  trackGeoBuf.setAttribute('uv', new THREE.Float32BufferAttribute(tUvs, 2));
  trackGeoBuf.setIndex(tIdx);
  trackGeoBuf.computeVertexNormals();
  const trackMesh = new THREE.Mesh(trackGeoBuf, cinderMat);
  trackMesh.receiveShadow = true;
  sg.add(trackMesh);

  // White lane chalk lines along straight & curves
  const chalkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xebe6da, roughness: 0.85 }));
  for (const laneOff of [-2.4, -0.8, 0.8, 2.4]) {
    const lPts = [];
    for (let i = 0; i < segs; i++) {
      const u = i / segs;
      const p = trackCurve.getPointAt(u);
      const tan = trackCurve.getTangentAt(u);
      lPts.push(new THREE.Vector3(p.x - tan.z * laneOff, 0.038, p.z + tan.x * laneOff));
    }
    const lGeo = trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lPts, true), 96, 0.035, 4, true));
    lGeo.scale(1, 0.15, 1);
    sg.add(new THREE.Mesh(lGeo, chalkMat));
  }

  // Green stadium infield oval + whitewashed curb
  const infieldShape = new THREE.Shape();
  const inR = turnR - trackW * 0.5 - 0.1;
  infieldShape.absarc(straightHalf, centerZ, inR, -Math.PI / 2, Math.PI / 2, false);
  infieldShape.absarc(-straightHalf, centerZ, inR, Math.PI / 2, Math.PI * 1.5, false);
  infieldShape.closePath();
  const infieldGeo = trackGeo(new THREE.ShapeGeometry(infieldShape, 24));
  infieldGeo.rotateX(Math.PI / 2);
  const infieldMat = painted({ base: '#597b38', variation: 0.5, pattern: 'none', grime: 0.25, size: 512, seed: 'stlouis:infield', roughness: 0.88, repeat: [12, 8] });
  const infield = new THREE.Mesh(infieldGeo, infieldMat);
  infield.position.y = 0.024;
  infield.receiveShadow = true;
  sg.add(infield);

  const whiteWoodMat = painted({ base: '#ede6d6', variation: 0.3, pattern: 'planks', grime: 0.25, size: 256, seed: 'stlouis:whiteWood', roughness: 0.78 });
  const standWoodMat = painted({ base: '#7d5332', variation: 0.55, pattern: 'planks', grime: 0.45, size: 512, seed: 'stlouis:standWood', roughness: 0.85, repeat: [4, 2] });
  const roofWoodMat = painted({ base: '#4a382c', variation: 0.45, pattern: 'planks', grime: 0.4, size: 512, seed: 'stlouis:standRoof', roughness: 0.88 });

  // 3. Finish Line, Two Posts & Breakable White Finish Tape (at local [0, 0, 0] -> world [300, 0, 0])
  const finishLine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.01, 7.4)), chalkMat);
  finishLine.position.set(0, 0.04, 0);
  sg.add(finishLine);

  const postGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 1.65, 10));
  const finialGeo = trackGeo(new THREE.SphereGeometry(0.095, 10, 8));
  for (const pz of [-3.55, 3.55]) {
    addSolid(sg, new THREE.Mesh(postGeo, whiteWoodMat)).position.set(0, 0.825, pz);
    addSolid(sg, new THREE.Mesh(finialGeo, whiteWoodMat)).position.set(0, 1.68, pz);
  }

  // Two-piece breakable white ribbon tape at y = 0.94
  const tapeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.65, side: THREE.DoubleSide }));
  const tapeHalfGeo = trackGeo(new THREE.BoxGeometry(0.02, 0.065, 3.55));
  const tapePivotL = new THREE.Group();
  tapePivotL.position.set(0, 0.94, -3.55);
  const tapeMeshL = addSolid(tapePivotL, new THREE.Mesh(tapeHalfGeo, tapeMat));
  tapeMeshL.position.set(0, 0, 1.775);
  sg.add(tapePivotL);

  const tapePivotR = new THREE.Group();
  tapePivotR.position.set(0, 0.94, 3.55);
  const tapeMeshR = addSolid(tapePivotR, new THREE.Mesh(tapeHalfGeo, tapeMat));
  tapeMeshR.position.set(0, 0, -1.775);
  sg.add(tapePivotR);

  // 4. Wooden Grandstands with Red/White/Blue Bunting (z in [-5.8, -15.6], x in [-13.5, +13.5])
  const standGroup = new THREE.Group();
  sg.add(standGroup);

  const tiers = [
    { y: 0.70, z: -7.5, d: 3.4 },
    { y: 1.45, z: -10.7, d: 3.2 },
    { y: 2.20, z: -13.9, d: 3.2 },
  ];
  for (const tr of tiers) {
    const deck = addSolid(standGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(27.0, tr.y, tr.d, 1, 0.03)), standWoodMat));
    deck.position.set(0, tr.y * 0.5, tr.z);
  }
  // Front parapet wall & side railings
  addSolid(standGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(27.2, 1.28, 0.18, 1, 0.02)), standWoodMat)).position.set(0, 0.64, -5.75);
  addSolid(standGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(27.4, 0.12, 0.24, 1, 0.02)), whiteWoodMat)).position.set(0, 1.30, -5.75);
  addSolid(standGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(27.2, 5.2, 0.24, 1, 0.03)), standWoodMat)).position.set(0, 2.6, -15.55);

  // Stair aisles
  for (const ax of [-6.4, 0, 6.4]) {
    for (let s = 0; s < 6; s++) {
      const step = addSolid(standGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.25, 0.55)), whiteWoodMat));
      step.position.set(ax, 0.68 + s * 0.28, -6.2 - s * 1.45);
    }
  }

  // Grandstand roof & white columns
  const colGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 5.4, 8));
  for (const cx of [-13.0, -6.4, 0, 6.4, 13.0]) {
    addSolid(standGroup, new THREE.Mesh(colGeo, whiteWoodMat)).position.set(cx, 2.7, -5.95);
    addSolid(standGroup, new THREE.Mesh(colGeo, whiteWoodMat)).position.set(cx, 2.7, -15.3);
  }
  const roof = addSolid(standGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(28.0, 0.26, 10.6, 2, 0.03)), roofWoodMat));
  roof.position.set(0, 5.55, -10.6);
  roof.rotation.x = 0.08;
  // Front roof fascia beam
  addSolid(standGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(28.0, 0.44, 0.20, 1, 0.02)), whiteWoodMat)).position.set(0, 5.20, -5.65);

  // Red/White/Blue Bunting swags along front parapet and roof fascia
  const buntingMat = createBuntingMaterial(trackMat);
  const swagGeo = trackGeo(new THREE.CircleGeometry(1.18, 18, Math.PI, Math.PI));
  // Remap UVs so concentric bands follow radius (0 at top chord -> 1 at outer arc)
  const bPos = swagGeo.attributes.position;
  const bUv = new Float32Array(bPos.count * 2);
  for (let i = 0; i < bPos.count; i++) {
    const px = bPos.getX(i);
    const py = bPos.getY(i);
    const rNorm = clamp(Math.hypot(px, py) / 1.18, 0, 1);
    bUv[i * 2] = (px / 2.36) + 0.5;
    bUv[i * 2 + 1] = 1.0 - rNorm;
  }
  swagGeo.setAttribute('uv', new THREE.BufferAttribute(bUv, 2));

  for (let i = 0; i < 10; i++) {
    const bx = -11.7 + i * 2.6;
    const swagFront = new THREE.Mesh(swagGeo, buntingMat);
    swagFront.position.set(bx, 1.24, -5.62);
    standGroup.add(swagFront);

    const swagTop = new THREE.Mesh(swagGeo, buntingMat);
    swagTop.position.set(bx, 5.02, -5.52);
    swagTop.scale.setScalar(0.88);
    standGroup.add(swagTop);
  }

  // 5. Small Judges' Stand with Flag (beside finish line at local [2.6, 0, -4.6])
  const judges = new THREE.Group();
  judges.position.set(2.6, 0, -4.6);
  sg.add(judges);
  for (const [jx, jz] of [[-0.82, -0.62], [0.82, -0.62], [-0.82, 0.62], [0.82, 0.62]]) {
    addSolid(judges, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 1.12, 6)), whiteWoodMat)).position.set(jx, 0.56, jz);
  }
  addSolid(judges, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.9, 0.14, 1.45, 1, 0.02)), standWoodMat)).position.set(0, 1.12, 0);
  addSolid(judges, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.9, 0.72, 0.08, 1, 0.01)), whiteWoodMat)).position.set(0, 1.54, 0.68);
  const jBunting = new THREE.Mesh(swagGeo, buntingMat);
  jBunting.position.set(0, 1.85, 0.75);
  jBunting.scale.setScalar(0.65);
  judges.add(jBunting);
  addSolid(judges, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.95, 0.68, 0.45, 1, 0.02)), standWoodMat)).position.set(0, 1.52, 0.18);
  addSolid(judges, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.12, 0.18, 10)), gloss({ base: '#e2b33d', metal: 0.9 }))).position.set(0, 1.94, 0.18);

  // Flagpole + waving flag
  addSolid(judges, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.05, 3.8, 8)), whiteWoodMat)).position.set(0.86, 1.90, -0.58);
  const flagGeo = trackGeo(new THREE.PlaneGeometry(1.25, 0.78, 8, 4));
  flagGeo.translate(0.625, 0, 0);
  const flagBase = Float32Array.from(flagGeo.attributes.position.array);
  const flagMesh = new THREE.Mesh(flagGeo, createFlagMaterial(trackMat));
  flagMesh.position.set(0.86, 3.35, -0.58);
  flagMesh.castShadow = true;
  judges.add(flagMesh);

  // 6. Crowd in the Grandstands (12 tiered createCrowd bays = 264 cheering stickmen)
  const crowds = [];
  const bayXs = [-9.6, -3.2, 3.2, 9.6];
  const crowdTiers = [
    { y: 0.70, z: -7.7 },
    { y: 1.45, z: -10.7 },
    { y: 2.20, z: -13.7 },
  ];
  crowdTiers.forEach((tier, tIdx) => {
    bayXs.forEach((bx, bIdx) => {
      const c = createCrowd({
        count: 22,
        radius: 1.32,
        area: [STADIUM_POS[0] + bx, tier.y, tier.z],
        target: [STADIUM_POS[0], 0, 0],
        faceTarget: true,
        behaviour: 'cheer',
        mix: { strawhat: 0.55, flatcap: 0.30, bare: 0.15, copcap: 0 },
        seed: `stlouis:crowd:t${tIdx}b${bIdx}`,
      });
      group.add(c.group);
      crowds.push(c);
    });
  });

  return {
    tapePivotL,
    tapePivotR,
    flagMesh,
    flagGeo,
    flagBase,
    crowds,
  };
}

export function buildStlouis(opts = {}, ctx = {}) {
  void ctx;
  const carState = opts.car === undefined ? 'none' : String(opts.car);
  if (!CAR_STATES.has(carState)) {
    throw new Error(
      `src/sets/stlouis.js: unknown setOpts.car "${opts.car}". Expected one of: ${[...CAR_STATES].join(', ')}`
    );
  }
  const bucketState = opts.bucket === undefined ? 'full' : String(opts.bucket);
  if (!BUCKET_STATES.has(bucketState)) {
    throw new Error(
      `src/sets/stlouis.js: unknown setOpts.bucket "${opts.bucket}". Expected one of: ${[...BUCKET_STATES].join(', ')}`
    );
  }
  const dustRaw = opts.dust === undefined ? 0.35 : Number(opts.dust);
  if (!Number.isFinite(dustRaw)) {
    throw new Error(`src/sets/stlouis.js: invalid setOpts.dust "${opts.dust}". Expected number 0..1`);
  }
  const dustAmt = clamp(dustRaw, 0, 1);

  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  const roadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-55, 0.025, roadZAt(-55)),
    new THREE.Vector3(-26, 0.025, roadZAt(-26)),
    new THREE.Vector3(0, 0.025, roadZAt(0)),
    new THREE.Vector3(22, 0.025, roadZAt(22)),
    new THREE.Vector3(55, 0.025, roadZAt(55)),
  ]);

  const roadZone = buildRoadZone(group, roadCurve, bucketState, dustAmt, trackGeo, trackMat);
  const stadiumZone = buildStadiumZone(group, trackGeo, trackMat);
  const car = createMotorCar1904(carState, trackGeo, trackMat);
  car.carGroup.visible = carState !== 'none';
  group.add(car.carGroup);

  const anchors = {
    'road.wide': [0, 0, 0],
    'road.close': [-2.0, 0, -0.5],
    well: [-3.25, 0, -3.75],
    'well.bucket': [-2.0, 0.88, -3.40],
    orchard: [18.0, 0, -6.2],
    'orchard.tree': [ORCHARD_TREE_BASE[0], 0, ORCHARD_TREE_BASE[2] + 0.65],
    'car.seat.front': [0, 0.42, 0.22],
    'car.seat.back': [0, 0.46, -0.92],
    'car.side': [0, 0, 1.42],
    'stadium.wide': [STADIUM_POS[0] - 6.0, 0, 2.0],
    'stadium.finish': [STADIUM_POS[0], 0.035, 0.0],
    'stadium.stands': [STADIUM_POS[0], 0.70, -6.2],
  };

  const _v3 = new THREE.Vector3();
  function syncCarAnchors() {
    car.carGroup.updateMatrixWorld(true);
    car.seatFront.getWorldPosition(_v3);
    anchors['car.seat.front'][0] = _v3.x;
    anchors['car.seat.front'][1] = _v3.y;
    anchors['car.seat.front'][2] = _v3.z;

    car.seatBack.getWorldPosition(_v3);
    anchors['car.seat.back'][0] = _v3.x;
    anchors['car.seat.back'][1] = _v3.y;
    anchors['car.seat.back'][2] = _v3.z;

    car.sideObj.getWorldPosition(_v3);
    anchors['car.side'][0] = _v3.x;
    anchors['car.side'][1] = 0;
    anchors['car.side'][2] = _v3.z;
  }

  function evalDrivingPose(driveAnim, tRel) {
    let u;
    if (driveAnim) {
      const t0 = driveAnim.t ?? 0;
      const dur = Math.max(0.05, driveAnim.dur ?? 1.8);
      const fromU = driveAnim.from ?? 0.42;
      const toU = driveAnim.to ?? 0.62;
      const p = clamp((tRel - t0) / dur, 0, 1);
      u = lerp(fromU, toU, p);
    } else {
      u = clamp(0.43 + tRel * 0.08, 0.43, 0.85);
    }
    const pt = roadCurve.getPointAt(u);
    const tan = roadCurve.getTangentAt(u);
    const yaw = Math.atan2(tan.x, tan.z);
    const dist = (u - 0.43) * 111.5;
    return { x: pt.x, y: pt.y, z: pt.z, yaw, spin: dist / 0.48 };
  }

  function placeCarStaticOrDriving(driveAnim, tRel) {
    if (carState === 'driving') {
      const s = evalDrivingPose(driveAnim, tRel);
      car.carGroup.position.set(s.x, s.y, s.z);
      car.carGroup.rotation.set(0, s.yaw, 0);
      for (const w of car.wheels) w.rotation.x = s.spin;
    } else if (carState === 'broken') {
      car.carGroup.position.set(BROKEN_CAR_POS[0], BROKEN_CAR_POS[1], BROKEN_CAR_POS[2]);
      car.carGroup.rotation.set(0, BROKEN_CAR_YAW, 0);
    } else {
      // 'parked' or 'none' (anchors fall back to parked position)
      const pt = roadCurve.getPointAt(0.50);
      const tan = roadCurve.getTangentAt(0.50);
      car.carGroup.position.set(pt.x, pt.y, pt.z);
      car.carGroup.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
    }
    syncCarAnchors();
  }

  let lastFrame = 0;
  let shotOffsetSec = 0;
  let activeCarAnims = [];

  car.carGroup.userData.evalAt = (globalFrame) => {
    const tRelApprox = (globalFrame / 30) - shotOffsetSec;
    if (carState === 'driving') {
      const driveAnim = activeCarAnims.find((a) => a && a.do === 'drive') || null;
      const s = evalDrivingPose(driveAnim, tRelApprox);
      return [s.x, s.y, s.z];
    }
    return [car.carGroup.position.x, car.carGroup.position.y, car.carGroup.position.z];
  };

  function applyTapeAnims(propSpecs, tRel) {
    let breakAt = null;
    for (const ps of propSpecs || []) {
      if (ps.id === 'tape' && Array.isArray(ps.anim)) {
        for (const a of ps.anim) {
          if (a && a.do === 'break') {
            breakAt = a.t ?? 0;
          }
        }
      }
    }
    if (breakAt !== null && tRel >= breakAt) {
      const dt = tRel - breakAt;
      const swing = clamp(dt / 0.22, 0, 1);
      const flutter = Math.sin(dt * 18) * 0.14;
      stadiumZone.tapePivotL.rotation.set(0.18 * swing, 0.95 * swing + flutter, -0.15 * swing);
      stadiumZone.tapePivotR.rotation.set(-0.18 * swing, -0.95 * swing - flutter, -0.15 * swing);
    } else {
      stadiumZone.tapePivotL.rotation.set(0, 0, 0);
      stadiumZone.tapePivotR.rotation.set(0, 0, 0);
    }
  }

  function applyProps(propSpecs, tRel = 0, fps = 30) {
    const fRate = fps || 30;
    shotOffsetSec = lastFrame / fRate - tRel;
    const carSpec = (propSpecs || []).find((ps) => ps.id === 'car');
    activeCarAnims = Array.isArray(carSpec?.anim) ? carSpec.anim : [];
    const driveAnim = activeCarAnims.find((a) => a && a.do === 'drive') || null;
    placeCarStaticOrDriving(driveAnim, tRel);
    applyTapeAnims(propSpecs, tRel);

    const crowdSpec = (propSpecs || []).find((ps) => ps.id === 'crowd');
    if (crowdSpec) {
      for (const c of stadiumZone.crowds) {
        c.applyAnim(crowdSpec.anim, tRel);
      }
    }
  }

  function update(tSec, frame) {
    const f = typeof frame === 'number' ? frame : Math.round(tSec * 30);
    const t = typeof tSec === 'number' ? tSec : f / 30;
    lastFrame = f;

    if (dustAmt > 0.005) {
      roadZone.roadDustFx.update(f);
      roadZone.roadDustFx.object.count = Math.max(1, Math.round(160 * dustAmt));
      for (const hp of roadZone.hazePlanes) {
        hp.mesh.position.x = hp.x0 + Math.sin(t * 0.35 + hp.phase) * 2.2;
        hp.mesh.position.y = hp.y0 + Math.cos(t * 0.45 + hp.phase) * 0.25;
      }
    }

    if (bucketState === 'full') {
      const pulse = 0.55 + 0.45 * Math.pow(Math.max(0, Math.sin(t * 3.4)), 2);
      roadZone.waterGlint.scale.set(1.2 * pulse, 0.25 * pulse, 1.2 * pulse);
      roadZone.waterGlint.rotation.y = t * 1.4;
    }

    if (carState === 'driving') {
      car.trailSmoke.update(f);
      car.trailDust.update(f);
    } else if (carState === 'broken') {
      car.steamFx.update(f);
    }

    // Gentle breeze ripple on judges' stand flag
    const fPos = stadiumZone.flagGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const bx = stadiumZone.flagBase[i * 3];
      const by = stadiumZone.flagBase[i * 3 + 1];
      const wave = clamp(bx / 1.25, 0, 1) * 0.14 * Math.sin(t * 5.2 - bx * 4.5 + by * 1.8);
      fPos.setZ(i, wave);
    }
    fPos.needsUpdate = true;
    stadiumZone.flagGeo.computeVertexNormals();

    for (const c of stadiumZone.crowds) {
      c.update(f, null);
    }
  }

  placeCarStaticOrDriving(null, 0);
  update(0, 0);

  function dispose() {
    car.dispose();
    roadZone.roadDustFx.dispose();
    for (const c of stadiumZone.crowds) c.dispose();
    for (const d of disposables) d.dispose?.();
  }

  return {
    group,
    anchors,
    props: {
      car: car.carGroup,
      tape: stadiumZone.tapePivotL,
    },
    applyProps,
    update,
    dispose,
  };
}
