import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted } from '../materials/painted.js';
import { rng, clamp, lerp } from '../core/time.js';
import { makeSignTexture } from './sign.js';
import { createCrowd } from './crowd.js';
import { createLooseHats } from './looseHats.js';

function addSolid(parent, mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function createStreetMaterials(time, trackMat) {
  const isNight = time === 'night';
  const isDusk = time === 'dusk';

  const cobble = painted({
    base: '#4f525c',
    variation: 0.65,
    pattern: 'cobbles',
    grime: 0.45,
    ink: 0,
    size: 1024,
    seed: 'street:cobble',
    roughness: 0.86,
    repeat: [6, 12],
  });

  const sidewalk = painted({
    base: '#c9c2b2',
    variation: 0.5,
    pattern: 'plaster',
    grime: 0.35,
    ink: 0,
    size: 512,
    seed: 'street:sidewalk',
    roughness: 0.84,
    repeat: [4, 10],
  });

  const brickRed = painted({
    base: '#9c4a35',
    variation: 0.65,
    pattern: 'bricks',
    grime: 0.45,
    ink: 0,
    size: 1024,
    seed: 'street:brickRed',
    roughness: 0.84,
    repeat: [2, 3],
  });

  const brickBrown = painted({
    base: '#7a4636',
    variation: 0.6,
    pattern: 'bricks',
    grime: 0.5,
    ink: 0,
    size: 1024,
    seed: 'street:brickBrown',
    roughness: 0.85,
    repeat: [2, 3],
  });

  const brickCream = painted({
    base: '#d8c5a0',
    variation: 0.45,
    pattern: 'plaster',
    grime: 0.3,
    ink: 0,
    size: 512,
    seed: 'street:brickCream',
    roughness: 0.8,
    repeat: [2, 2],
  });

  const limestone = painted({
    base: '#b8b0a0',
    variation: 0.45,
    pattern: 'plates',
    grime: 0.35,
    ink: 0,
    size: 512,
    seed: 'street:limestone',
    roughness: 0.82,
  });

  const iron = painted({
    base: '#1f232b',
    variation: 0.4,
    pattern: 'rust',
    grime: 0.4,
    ink: 0,
    size: 512,
    seed: 'street:iron',
    roughness: 0.62,
    metalness: 0.28,
  });

  const bridgeSteel = painted({
    base: '#4a5868',
    variation: 0.5,
    pattern: 'plates',
    grime: 0.35,
    ink: 0,
    size: 1024,
    seed: 'street:bridgeSteel',
    roughness: 0.65,
    metalness: 0.25,
  });

  const wood = painted({
    base: '#9e6838',
    variation: 0.6,
    pattern: 'planks',
    grime: 0.45,
    ink: 0,
    size: 512,
    seed: 'street:wood',
    roughness: 0.82,
  });

  const pierWood = painted({
    base: '#7c5334',
    variation: 0.6,
    pattern: 'planks',
    grime: 0.55,
    ink: 0,
    size: 1024,
    seed: 'street:pierWood',
    roughness: 0.85,
    repeat: [3, 4],
  });

  const water = painted({
    base: '#2b5280',
    variation: 0.6,
    pattern: 'water',
    grime: 0.1,
    ink: 0,
    size: 1024,
    seed: 'street:water',
    roughness: 0.55,
    metalness: 0.15,
    repeat: [8, 8],
  });

  const windowDark = trackMat(new THREE.MeshStandardMaterial({
    color: 0x263242,
    roughness: 0.45,
    metalness: 0.2,
  }));

  const windowLit = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: new THREE.Color(0xffc864),
    emissiveIntensity: isNight ? 1.15 : (isDusk ? 0.72 : 0.0),
    roughness: 0.4,
  }));

  const lampGlobe = trackMat(new THREE.MeshStandardMaterial({
    color: isNight || isDusk ? 0xffe8a8 : 0xeae6d8,
    emissive: new THREE.Color(0xffd270),
    emissiveIntensity: isNight ? 1.4 : (isDusk ? 0.85 : 0.0),
    roughness: 0.35,
  }));

  const greenGlobe = trackMat(new THREE.MeshStandardMaterial({
    color: isNight || isDusk ? 0x62f29c : 0x2e7d52,
    emissive: new THREE.Color(0x38e078),
    emissiveIntensity: isNight ? 1.35 : (isDusk ? 0.8 : 0.0),
    roughness: 0.35,
  }));

  const hydrantRed = painted({
    base: '#b83228',
    variation: 0.45,
    pattern: 'rust',
    grime: 0.35,
    ink: 0,
    size: 256,
    seed: 'street:hydrant',
    roughness: 0.65,
  });

  return {
    cobble,
    sidewalk,
    brickRed,
    brickBrown,
    brickCream,
    limestone,
    iron,
    bridgeSteel,
    wood,
    pierWood,
    water,
    windowDark,
    windowLit,
    lampGlobe,
    greenGlobe,
    hydrantRed,
    isNight,
    isDusk,
  };
}

function createTenement({
  w,
  h,
  d,
  wallMat,
  mats,
  rand,
  trackGeo,
  fireEscape = false,
  signText = null,
  signKey = null,
  awningColor = null,
  trackMat,
}) {
  const g = new THREE.Group();

  // Main brick mass
  const bodyGeo = trackGeo(new RoundedBoxGeometry(w, h, d, 2, 0.04));
  const body = addSolid(g, new THREE.Mesh(bodyGeo, wallMat));
  body.position.y = h * 0.5;

  // Stone base plinth
  const baseGeo = trackGeo(new RoundedBoxGeometry(w + 0.14, 0.9, d + 0.14, 2, 0.03));
  const base = addSolid(g, new THREE.Mesh(baseGeo, mats.limestone));
  base.position.y = 0.45;

  // Roof cornice
  const corniceGeo = trackGeo(new RoundedBoxGeometry(w + 0.32, 0.42, d + 0.32, 2, 0.03));
  const cornice = addSolid(g, new THREE.Mesh(corniceGeo, mats.limestone));
  cornice.position.y = h - 0.15;

  // Windows on front face (+Z in local coords)
  const floors = Math.max(2, Math.floor((h - 2.2) / 3.0));
  const cols = Math.max(2, Math.floor((w - 1.2) / 2.2));
  const winGeo = trackGeo(new THREE.BoxGeometry(0.95, 1.55, 0.08));
  const sillGeo = trackGeo(new THREE.BoxGeometry(1.12, 0.14, 0.16));

  for (let fl = 0; fl < floors; fl++) {
    const wy = 3.2 + fl * 2.9;
    if (wy > h - 1.2) break;
    for (let c = 0; c < cols; c++) {
      const wx = ((c + 0.5) / cols - 0.5) * (w - 1.4);
      const litChance = mats.isNight ? 0.55 : (mats.isDusk ? 0.3 : 0);
      const isLit = rand() < litChance;
      const win = new THREE.Mesh(winGeo, isLit ? mats.windowLit : mats.windowDark);
      win.position.set(wx, wy, d * 0.5 + 0.02);
      g.add(win);

      const sill = new THREE.Mesh(sillGeo, mats.limestone);
      sill.position.set(wx, wy - 0.84, d * 0.5 + 0.06);
      g.add(sill);
    }
  }

  // Shopfront ground-floor windows + door
  const shopWinGeo = trackGeo(new THREE.BoxGeometry(w * 0.32, 2.0, 0.1));
  const shopL = new THREE.Mesh(shopWinGeo, mats.isNight ? mats.windowLit : mats.windowDark);
  shopL.position.set(-w * 0.28, 1.5, d * 0.5 + 0.03);
  const shopR = new THREE.Mesh(shopWinGeo, mats.isNight ? mats.windowLit : mats.windowDark);
  shopR.position.set(w * 0.28, 1.5, d * 0.5 + 0.03);
  g.add(shopL, shopR);

  const doorGeo = trackGeo(new THREE.BoxGeometry(1.25, 2.3, 0.12));
  const door = new THREE.Mesh(doorGeo, mats.wood);
  door.position.set(0, 1.15, d * 0.5 + 0.04);
  g.add(door);

  // Fire escape
  if (fireEscape && h >= 8) {
    const feGroup = new THREE.Group();
    const balGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.08, 0.85));
    const railGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.05, 0.05));
    const postGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.75, 0.05));
    const ladderGeo = trackGeo(new THREE.BoxGeometry(0.08, 3.2, 0.08));

    for (let fl = 0; fl < Math.min(floors, 3); fl++) {
      const fy = 3.0 + fl * 2.9;
      const bal = addSolid(feGroup, new THREE.Mesh(balGeo, mats.iron));
      bal.position.set(0, fy, d * 0.5 + 0.44);

      const rail = new THREE.Mesh(railGeo, mats.iron);
      rail.position.set(0, fy + 0.72, d * 0.5 + 0.84);
      feGroup.add(rail);

      for (const px of [-1.25, 0, 1.25]) {
        const post = new THREE.Mesh(postGeo, mats.iron);
        post.position.set(px, fy + 0.36, d * 0.5 + 0.84);
        feGroup.add(post);
      }

      const lad = new THREE.Mesh(ladderGeo, mats.iron);
      lad.position.set(fl % 2 === 0 ? 0.5 : -0.5, fy + 1.45, d * 0.5 + 0.58);
      lad.rotation.z = fl % 2 === 0 ? -0.35 : 0.35;
      feGroup.add(lad);
    }
    g.add(feGroup);
  }

  // Painted shop sign
  if (signText) {
    const sTex = trackMat(makeSignTexture({
      width: 1024,
      height: 256,
      bg: '#f0e2c4',
      border: '#2c1c12',
      borderWidth: 14,
      lines: [{ text: signText, px: 88, y: 128, color: '#1a120d' }],
    }));
    const sMat = trackMat(new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.65 }));
    const sBackGeo = trackGeo(new RoundedBoxGeometry(Math.min(w - 0.6, 4.4), 0.85, 0.1, 2, 0.02));
    const sFaceGeo = trackGeo(new THREE.PlaneGeometry(Math.min(w - 0.75, 4.25), 0.72));
    const sBack = addSolid(g, new THREE.Mesh(sBackGeo, mats.wood));
    sBack.position.set(0, 3.0, d * 0.5 + 0.08);
    const sFace = new THREE.Mesh(sFaceGeo, sMat);
    sFace.position.set(0, 3.0, d * 0.5 + 0.14);
    if (signKey) sFace.userData.readable = `sign:${signKey}:${signText}`;
    g.add(sFace);
  }

  // Cloth awning
  if (awningColor) {
    const awnMat = painted({
      base: awningColor,
      variation: 0.45,
      pattern: 'planks',
      grime: 0.25,
      size: 256,
      seed: `street:awning:${awningColor}`,
      roughness: 0.82,
    });
    const awnGeo = trackGeo(new THREE.BoxGeometry(w * 0.72, 0.12, 1.3));
    const awn = addSolid(g, new THREE.Mesh(awnGeo, awnMat));
    awn.position.set(0, 2.45, d * 0.5 + 0.58);
    awn.rotation.x = 0.28;
  }

  return g;
}

function createLamppost(mats, trackGeo, isGreen = false) {
  const g = new THREE.Group();
  const baseGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.2, 0.65, 10));
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.085, 3.4, 10));
  const neckGeo = trackGeo(new THREE.TorusGeometry(0.28, 0.035, 8, 14, Math.PI));
  const globeGeo = trackGeo(new THREE.SphereGeometry(0.2, 12, 10));
  const capGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.16, 10));

  const base = addSolid(g, new THREE.Mesh(baseGeo, mats.iron));
  base.position.y = 0.325;
  const pole = addSolid(g, new THREE.Mesh(poleGeo, mats.iron));
  pole.position.y = 2.05;

  if (isGreen) {
    const globe = new THREE.Mesh(globeGeo, mats.greenGlobe);
    globe.position.y = 3.85;
    g.add(globe);
  } else {
    const neck = addSolid(g, new THREE.Mesh(neckGeo, mats.iron));
    neck.position.set(0.28, 3.75, 0);
    const globe = new THREE.Mesh(globeGeo, mats.lampGlobe);
    globe.position.set(0.56, 3.65, 0);
    const cap = new THREE.Mesh(capGeo, mats.iron);
    cap.position.set(0.56, 3.86, 0);
    g.add(globe, cap);
  }

  return g;
}

function createPushcart(mats, trackGeo, seed) {
  const g = new THREE.Group();
  const rand = rng(seed);
  const bedGeo = trackGeo(new RoundedBoxGeometry(1.7, 0.22, 1.0, 2, 0.03));
  const bed = addSolid(g, new THREE.Mesh(bedGeo, mats.wood));
  bed.position.y = 0.68;

  const sideGeo = trackGeo(new THREE.BoxGeometry(1.66, 0.28, 0.06));
  for (const sz of [-0.47, 0.47]) {
    const s = addSolid(g, new THREE.Mesh(sideGeo, mats.wood));
    s.position.set(0, 0.88, sz);
  }

  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 14));
  wheelGeo.rotateX(Math.PI / 2);
  for (const wz of [-0.54, 0.54]) {
    const w = addSolid(g, new THREE.Mesh(wheelGeo, mats.iron));
    w.position.set(-0.1, 0.36, wz);
  }

  const legGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.62, 0.08));
  for (const lz of [-0.38, 0.38]) {
    const leg = addSolid(g, new THREE.Mesh(legGeo, mats.wood));
    leg.position.set(0.65, 0.31, lz);
  }

  const handleGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.06, 0.06));
  for (const hz of [-0.36, 0.36]) {
    const h = addSolid(g, new THREE.Mesh(handleGeo, mats.wood));
    h.position.set(1.05, 0.72, hz);
  }

  // Goods piled in cart
  const boxGeo = trackGeo(new RoundedBoxGeometry(0.42, 0.32, 0.38, 2, 0.02));
  const appleMat = painted({
    base: rand() > 0.5 ? '#c44536' : '#d99a38',
    variation: 0.4,
    size: 256,
    seed: `${seed}:goods`,
    roughness: 0.75,
  });
  for (let i = 0; i < 3; i++) {
    const b = addSolid(g, new THREE.Mesh(boxGeo, i === 1 ? appleMat : mats.wood));
    b.position.set(-0.42 + i * 0.44, 0.96, (rand() - 0.5) * 0.18);
    b.rotation.y = (rand() - 0.5) * 0.25;
  }

  return g;
}

function createBarrel(mats, trackGeo) {
  const g = new THREE.Group();
  const bodyGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.26, 0.86, 12));
  const hoopGeo = trackGeo(new THREE.CylinderGeometry(0.295, 0.295, 0.05, 12));
  const body = addSolid(g, new THREE.Mesh(bodyGeo, mats.wood));
  body.position.y = 0.43;
  for (const hy of [0.18, 0.68]) {
    const hoop = new THREE.Mesh(hoopGeo, mats.iron);
    hoop.position.y = hy;
    g.add(hoop);
  }
  return g;
}

function createCrateStack(mats, trackGeo, seed) {
  const g = new THREE.Group();
  const rand = rng(seed);
  const c1Geo = trackGeo(new RoundedBoxGeometry(0.85, 0.72, 0.85, 2, 0.03));
  const c2Geo = trackGeo(new RoundedBoxGeometry(0.65, 0.58, 0.65, 2, 0.03));
  const b1 = addSolid(g, new THREE.Mesh(c1Geo, mats.wood));
  b1.position.set(0, 0.36, 0);
  const b2 = addSolid(g, new THREE.Mesh(c1Geo, mats.wood));
  b2.position.set(0.92, 0.36, 0.12);
  b2.rotation.y = 0.18;
  const top = addSolid(g, new THREE.Mesh(c2Geo, mats.wood));
  top.position.set(0.4, 0.98, 0.05);
  top.rotation.y = (rand() - 0.5) * 0.5;
  return g;
}

function createHydrant(mats, trackGeo) {
  const g = new THREE.Group();
  const bodyGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.68, 10));
  const capGeo = trackGeo(new THREE.SphereGeometry(0.15, 10, 8));
  const nozGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.36, 8));
  nozGeo.rotateZ(Math.PI / 2);
  const b = addSolid(g, new THREE.Mesh(bodyGeo, mats.hydrantRed));
  b.position.y = 0.34;
  const c = addSolid(g, new THREE.Mesh(capGeo, mats.hydrantRed));
  c.position.y = 0.68;
  const n = addSolid(g, new THREE.Mesh(nozGeo, mats.limestone));
  n.position.y = 0.48;
  return g;
}

function createBollard(mats, trackGeo) {
  const geo = trackGeo(new THREE.CylinderGeometry(0.13, 0.16, 0.75, 10));
  const m = new THREE.Mesh(geo, mats.iron);
  m.position.y = 0.375;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function createLaundryLine(xA, xB, y, z, trackGeo, trackMat, seed) {
  const g = new THREE.Group();
  const rand = rng(seed);
  const len = Math.abs(xB - xA);
  const ropeGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, len, 6));
  ropeGeo.rotateZ(Math.PI / 2);
  const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b322a, roughness: 0.9 }));
  const rope = new THREE.Mesh(ropeGeo, ropeMat);
  rope.position.set((xA + xB) * 0.5, y, z);
  g.add(rope);

  const colors = ['#e8e2d4', '#c85a48', '#56789a', '#e8c872', '#d48c58'];
  const clothGeo = trackGeo(new THREE.BoxGeometry(0.7, 0.95, 0.04));
  const count = 5;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.6) / (count + 0.2);
    const cx = lerp(xA, xB, t);
    const cMat = trackMat(new THREE.MeshStandardMaterial({
      color: colors[Math.floor(rand() * colors.length)],
      roughness: 0.85,
    }));
    const cloth = addSolid(g, new THREE.Mesh(clothGeo, cMat));
    cloth.position.set(cx, y - 0.5, z);
    cloth.rotation.y = (rand() - 0.5) * 0.2;
    cloth.rotation.z = (rand() - 0.5) * 0.08;
  }
  return g;
}

function create1920sCar(mats, trackGeo, trackMat) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const carPaint = painted({
    base: '#2c4f40', // bottle green: black read as a hole at dusk
    variation: 0.35,
    pattern: 'plates',
    grime: 0.2,
    size: 512,
    seed: 'street:car',
    roughness: 0.55,
    metalness: 0.25,
  });

  const brassMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xc8a85c,
    roughness: 0.45,
    metalness: 0.6,
  }));

  const headLightMat = trackMat(new THREE.MeshStandardMaterial({
    color: mats.isNight || mats.isDusk ? 0xfff2c0 : 0xdde2e8,
    emissive: new THREE.Color(0xffe89c),
    emissiveIntensity: mats.isNight ? 1.35 : (mats.isDusk ? 0.8 : 0.0),
    roughness: 0.3,
  }));

  // Chassis & hood (+Z is forward)
  const chassisGeo = trackGeo(new RoundedBoxGeometry(1.52, 0.22, 3.7, 2, 0.04));
  const chassis = addSolid(bodyGroup, new THREE.Mesh(chassisGeo, mats.iron));
  chassis.position.set(0, 0.45, 0);

  const hoodGeo = trackGeo(new RoundedBoxGeometry(1.16, 0.68, 1.35, 2, 0.06));
  const hood = addSolid(bodyGroup, new THREE.Mesh(hoodGeo, carPaint));
  hood.position.set(0, 0.88, 1.05);

  const cabinGeo = trackGeo(new RoundedBoxGeometry(1.44, 1.12, 1.85, 2, 0.06));
  const cabin = addSolid(bodyGroup, new THREE.Mesh(cabinGeo, carPaint));
  cabin.position.set(0, 1.14, -0.52);

  // Cabin glass
  const glassGeo = trackGeo(new THREE.BoxGeometry(1.46, 0.48, 1.48));
  const glass = new THREE.Mesh(glassGeo, mats.windowDark);
  glass.position.set(0, 1.32, -0.52);
  bodyGroup.add(glass);

  // Radiator grille & headlights
  const grilleGeo = trackGeo(new RoundedBoxGeometry(0.9, 0.66, 0.14, 2, 0.03));
  const grille = addSolid(bodyGroup, new THREE.Mesh(grilleGeo, brassMat));
  grille.position.set(0, 0.88, 1.72);

  const lampGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 12));
  lampGeo.rotateX(Math.PI / 2);
  for (const lx of [-0.46, 0.46]) {
    const lamp = new THREE.Mesh(lampGeo, headLightMat);
    lamp.position.set(lx, 0.82, 1.74);
    bodyGroup.add(lamp);
  }

  // Wheels
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 16));
  wheelGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  for (const [wx, wz] of [[-0.8, 1.2], [0.8, 1.2], [-0.8, -1.2], [0.8, -1.2]]) {
    const w = addSolid(root, new THREE.Mesh(wheelGeo, mats.iron));
    w.position.set(wx, 0.36, wz);
    wheels.push(w);
  }

  // Horn puff comic spheres (hidden unless honk active)
  const puffGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 8));
  const puffMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbfaf5, toneMapped: false }));
  const puffs = [];
  for (const px of [-0.28, 0.28]) {
    const p = new THREE.Mesh(puffGeo, puffMat);
    p.position.set(px, 1.0, 2.05);
    p.visible = false;
    bodyGroup.add(p);
    puffs.push(p);
  }

  let basePos = [0, 0, 0];
  let baseRotY = 0;

  function setParking(pos, rotY) {
    basePos = pos;
    baseRotY = rotY;
    root.position.set(pos[0], pos[1], pos[2]);
    root.rotation.set(0, rotY, 0);
  }

  function applyAnim(animList, tRel) {
    const list = Array.isArray(animList) ? animList : [];
    let forwardOffset = 0;
    let pitch = 0;
    let bounceY = 0;
    let wheelSpin = 0;
    let puffScale = 0;

    for (const a of list) {
      if (!a) continue;
      if (a.do === 'brake') {
        const tBrake = a.t ?? 0.5;
        const dur = Math.max(0.15, a.dur ?? 0.65);
        const approachDist = 11.0;
        const speed = 7.5;
        if (tRel < tBrake) {
          const distBefore = Math.min(approachDist, (tBrake - tRel) * speed);
          forwardOffset = -distBefore - (dur * speed * 0.35);
          wheelSpin = tRel * 16;
        } else {
          const u = clamp((tRel - tBrake) / dur, 0, 1);
          const easeStop = 1 - Math.pow(1 - u, 3);
          const remDist = dur * speed * 0.35;
          forwardOffset = lerp(-remDist, 0, easeStop);
          pitch = Math.sin(u * Math.PI) * 0.065 + Math.exp(-6 * u) * Math.sin(14 * u) * 0.025 * (u > 0.2 ? 1 : 0);
          wheelSpin = tBrake * 16 + easeStop * 4.5;
        }
      } else if (a.do === 'honk') {
        const tHonk = a.t ?? 0.0;
        const dur = Math.max(0.1, a.dur ?? 0.5);
        const dt = tRel - tHonk;
        if (dt >= 0 && dt <= dur) {
          const u = dt / dur;
          bounceY = Math.sin(u * Math.PI * 4) * (1 - u) * 0.045;
          puffScale = Math.sin(u * Math.PI) * 1.1;
        }
      }
    }

    const dirX = Math.sin(baseRotY);
    const dirZ = Math.cos(baseRotY);
    root.position.set(
      basePos[0] + dirX * forwardOffset,
      basePos[1],
      basePos[2] + dirZ * forwardOffset
    );
    root.rotation.set(0, baseRotY, 0);
    bodyGroup.position.y = bounceY;
    bodyGroup.rotation.x = pitch;

    for (const w of wheels) {
      w.rotation.x = wheelSpin;
    }
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      if (puffScale > 0.02) {
        p.visible = true;
        p.scale.setScalar(puffScale);
        p.position.set(i === 0 ? -0.32 : 0.32, 1.05 + puffScale * 0.15, 2.0 + puffScale * 0.4);
      } else {
        p.visible = false;
      }
    }
  }

  root.userData.setParking = setParking;
  root.userData.applyAnim = applyAnim;
  return root;
}

function buildManhattanBridge(parent, mats, trackGeo) {
  const g = new THREE.Group();
  const zBridge = -38;
  const towerXs = [84, 124];
  const deckY = 11.5;
  const towerH = 28.0;

  // Two steel towers
  const legGeo = trackGeo(new RoundedBoxGeometry(1.6, towerH, 1.8, 2, 0.04));
  const braceGeo = trackGeo(new RoundedBoxGeometry(5.6, 1.4, 1.4, 2, 0.03));
  const finialGeo = trackGeo(new THREE.ConeGeometry(0.65, 2.2, 8));

  for (const tx of towerXs) {
    for (const lz of [-2.4, 2.4]) {
      const leg = addSolid(g, new THREE.Mesh(legGeo, mats.bridgeSteel));
      leg.position.set(tx, towerH * 0.5 - 0.9, zBridge + lz);
      const fin = addSolid(g, new THREE.Mesh(finialGeo, mats.bridgeSteel));
      fin.position.set(tx, towerH + 0.2, zBridge + lz);
    }
    for (const by of [8.5, 17.5, 24.5]) {
      const brace = addSolid(g, new THREE.Mesh(braceGeo, mats.bridgeSteel));
      brace.rotation.y = Math.PI / 2;
      brace.position.set(tx, by, zBridge);
    }
  }

  // Steel truss deck
  const deckGeo = trackGeo(new RoundedBoxGeometry(104, 1.6, 6.2, 2, 0.04));
  const deck = addSolid(g, new THREE.Mesh(deckGeo, mats.bridgeSteel));
  deck.position.set(104, deckY, zBridge);

  // Suspension main cables + vertical suspenders
  const cableMat = mats.iron;
  const spans = [
    [54, 84, 6.0, 26.5],
    [84, 124, 26.5, 26.5],
    [124, 154, 26.5, 6.0],
  ];
  for (const cz of [zBridge - 2.4, zBridge + 2.4]) {
    for (let sIdx = 0; sIdx < spans.length; sIdx++) {
      const [x0, x1, y0, y1] = spans[sIdx];
      const segs = 12;
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs;
        const t1 = (i + 1) / segs;
        const ax = lerp(x0, x1, t0);
        const bx = lerp(x0, x1, t1);
        const sag0 = sIdx === 1 ? -Math.sin(t0 * Math.PI) * 13.0 : -Math.sin(t0 * Math.PI) * 2.5;
        const sag1 = sIdx === 1 ? -Math.sin(t1 * Math.PI) * 13.0 : -Math.sin(t1 * Math.PI) * 2.5;
        const ay = lerp(y0, y1, t0) + sag0;
        const by = lerp(y0, y1, t1) + sag1;
        const dx = bx - ax;
        const dy = by - ay;
        const len = Math.hypot(dx, dy);
        const segGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, len, 6));
        const seg = new THREE.Mesh(segGeo, cableMat);
        seg.position.set((ax + bx) * 0.5, (ay + by) * 0.5, cz);
        seg.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
        g.add(seg);

        if (i % 2 === 1 && ay > deckY + 1.0) {
          const suspH = ay - deckY;
          const suspGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, suspH, 4));
          const susp = new THREE.Mesh(suspGeo, cableMat);
          susp.position.set(ax, deckY + suspH * 0.5, cz);
          g.add(susp);
        }
      }
    }
  }

  parent.add(g);
}

export function buildStreet(opts = {}, ctx = {}) {
  const time = opts.time || 'day';
  const signs = opts.signs || {};
  const group = new THREE.Group();
  const disposables = [];
  const rand = rng('street:world');

  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };
  const mats = createStreetMaterials(time, trackMat);

  const anchors = {
    'bend.centre': [0, 0, 0],
    'bend.door': [5.8, 0.16, -4.0],
    'bend.corner': [-4.6, 0.16, -12.0],
    'bend.cart': [-3.2, 0, 4.5],
    'docks.centre': [100, 0, 0],
    'docks.pier': [100, 0.35, -10],
    'bridge.road': [108, 0, 8],
    'bridge.car': [105, 0, 5],
    'avenue.centre': [0, 0, -100],
    'avenue.far': [0, 0, -124],
    'avenue.sign': [9.4, 0.16, -92],
    'avenue.lamp': [-9.3, 0.16, -96],
    'station.door': [100, 0.90, -98.0],
    'station.steps': [100, 0.45, -96],
    'board.pos': [4.4, 0.16, 2.5],
  };

  // --- ZONE 1: BEND (Mulberry Bend, around 0,0,0) ---
  {
    const zGroup = new THREE.Group();
    const roadGeo = trackGeo(new THREE.PlaneGeometry(8.4, 46));
    roadGeo.rotateX(-Math.PI / 2);
    const road = new THREE.Mesh(roadGeo, mats.cobble);
    road.position.set(0, 0, -5);
    road.receiveShadow = true;
    zGroup.add(road);

    const swGeo = trackGeo(new RoundedBoxGeometry(3.2, 0.16, 46, 2, 0.02));
    for (const sx of [-5.8, 5.8]) {
      const sw = addSolid(zGroup, new THREE.Mesh(swGeo, mats.sidewalk), false, true);
      sw.position.set(sx, 0.08, -5);
    }

    // Tenements along both sides
    const leftSpecs = [
      { z: 8, w: 6.4, h: 12.5, wall: mats.brickRed, fe: true, sign: 'TAILOR', awn: '#8c3228' },
      { z: 0, w: 6.4, h: 14.0, wall: mats.brickBrown, fe: true, sign: 'BAKERY', awn: '#2f5a7a' },
      { z: -8, w: 6.4, h: 11.5, wall: mats.brickRed, fe: true, sign: null, awn: null },
      { z: -20, w: 6.4, h: 13.0, wall: mats.brickCream, fe: false, sign: 'HARDWARE', awn: '#3d6346' },
    ];
    for (const b of leftSpecs) {
      const t = createTenement({
        w: b.w, h: b.h, d: 5.5, wallMat: b.wall, mats, rand, trackGeo, trackMat,
        fireEscape: b.fe, signText: b.sign, awningColor: b.awn,
      });
      t.rotation.y = Math.PI / 2;
      t.position.set(-9.5, 0, b.z);
      zGroup.add(t);
    }

    const rightSpecs = [
      { z: 8, w: 6.4, h: 13.0, wall: mats.brickBrown, fe: true, sign: null, awn: null },
      { z: 0, w: 6.4, h: 11.8, wall: mats.brickRed, fe: false, sign: null, awn: '#a84a2a' },
      { z: -4, w: 5.8, h: 13.5, wall: mats.brickRed, fe: true, sign: signs.factory || 'SHIRT FACTORY', signKey: 'factory', awn: '#2b4560' },
      { z: -13, w: 6.4, h: 12.2, wall: mats.brickBrown, fe: true, sign: null, awn: null },
    ];
    for (const b of rightSpecs) {
      const t = createTenement({
        w: b.w, h: b.h, d: 5.5, wallMat: b.wall, mats, rand, trackGeo, trackMat,
        fireEscape: b.fe, signText: b.sign, signKey: b.signKey, awningColor: b.awn,
      });
      t.rotation.y = -Math.PI / 2;
      t.position.set(9.5, 0, b.z);
      zGroup.add(t);
    }

    // Laundry lines overhead
    for (const [ly, lz, lseed] of [[6.2, 3, 'l1'], [7.4, -2, 'l2'], [6.6, -7, 'l3'], [7.8, -12, 'l4']]) {
      zGroup.add(createLaundryLine(-6.8, 6.8, ly, lz, trackGeo, trackMat, `street:${lseed}`));
    }

    // Pushcarts, barrels, crates, lamps, hydrants, bollards
    const cart1 = createPushcart(mats, trackGeo, 'street:cart1');
    cart1.position.set(-3.2, 0, 4.5);
    cart1.rotation.y = 0.12;
    zGroup.add(cart1);

    const cart2 = createPushcart(mats, trackGeo, 'street:cart2');
    cart2.position.set(3.0, 0, -7.5);
    cart2.rotation.y = -0.25;
    zGroup.add(cart2);

    const cart3 = createPushcart(mats, trackGeo, 'street:cart3');
    cart3.position.set(-2.9, 0, -9.5);
    cart3.rotation.y = 0.08;
    zGroup.add(cart3);

    for (const [bx, by, bz] of [[-4.8, 0.16, 1.5], [-4.8, 0.16, 2.2], [4.9, 0.16, -1.8], [4.9, 0.16, -6.4], [-5.0, 0.16, -11.0]]) {
      const bar = createBarrel(mats, trackGeo);
      bar.position.set(bx, by, bz);
      zGroup.add(bar);
    }

    for (const [cx, cy, cz, cs] of [[5.1, 0.16, 5.2, 'bc1'], [-5.1, 0.16, -3.5, 'bc2'], [5.0, 0.16, -9.5, 'bc3']]) {
      const csMesh = createCrateStack(mats, trackGeo, `street:${cs}`);
      csMesh.position.set(cx, cy, cz);
      zGroup.add(csMesh);
    }

    for (const [lx, lz, lry] of [[4.4, 0, Math.PI], [-4.4, -5, 0], [4.4, -10, Math.PI], [-4.4, 7, 0]]) {
      const lp = createLamppost(mats, trackGeo);
      lp.position.set(lx, 0.16, lz);
      lp.rotation.y = lry;
      zGroup.add(lp);
    }

    for (const [hx, hz] of [[-4.4, 3.2], [4.4, -7.0]]) {
      const hy = createHydrant(mats, trackGeo);
      hy.position.set(hx, 0.16, hz);
      zGroup.add(hy);
    }

    for (const [bx, bz] of [[-4.3, -1.2], [-4.3, -11.5], [4.3, -2.5], [4.3, 4.0]]) {
      const bol = createBollard(mats, trackGeo);
      bol.position.set(bx, 0.16 + 0.375, bz);
      zGroup.add(bol);
    }

    group.add(zGroup);
  }

  // --- ZONE 2: DOCKS + MANHATTAN BRIDGE (around 100,0,0) ---
  {
    const dGroup = new THREE.Group();

    // East River water
    const waterGeo = trackGeo(new THREE.PlaneGeometry(110, 80));
    waterGeo.rotateX(-Math.PI / 2);
    const waterMesh = new THREE.Mesh(waterGeo, mats.water);
    waterMesh.position.set(104, -0.9, -46);
    waterMesh.receiveShadow = true;
    dGroup.add(waterMesh);

    // Cobble waterfront quay & bridge approach road
    const quayGeo = trackGeo(new RoundedBoxGeometry(60, 1.2, 34, 2, 0.04));
    const quay = addSolid(dGroup, new THREE.Mesh(quayGeo, mats.cobble), false, true);
    quay.position.set(104, -0.6, 11);

    // Timber pier jutting out over water
    const pierGeo = trackGeo(new RoundedBoxGeometry(10.5, 0.36, 14, 2, 0.04));
    const pier = addSolid(dGroup, new THREE.Mesh(pierGeo, mats.pierWood), true, true);
    pier.position.set(100, 0.17, -12);

    const pilingGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.22, 2.4, 10));
    for (const px of [95.2, 100, 104.8]) {
      for (const pz of [-8, -13, -18]) {
        const pil = addSolid(dGroup, new THREE.Mesh(pilingGeo, mats.pierWood));
        pil.position.set(px, -0.3, pz);
      }
    }

    // Manhattan Bridge in background
    buildManhattanBridge(dGroup, mats, trackGeo);

    // Waterfront warehouse on left
    const wh = createTenement({
      w: 14, h: 9.5, d: 6, wallMat: mats.brickBrown, mats, rand, trackGeo, trackMat,
      fireEscape: false, signText: signs.pier || 'PIER 14', signKey: 'pier', awningColor: '#2c485e',
    });
    wh.rotation.y = Math.PI / 2;
    wh.position.set(84, 0, 8);
    dGroup.add(wh);

    // Mooring bollards, crates, barrels, lamps, hydrants
    for (const [bx, by, bz] of [
      [95.4, 0.35, -7.5], [104.6, 0.35, -7.5], [95.4, 0.35, -16.5],
      [104.6, 0.35, -16.5], [94, 0, -5], [112, 0, -5],
    ]) {
      const bol = createBollard(mats, trackGeo);
      bol.position.set(bx, by + 0.375, bz);
      dGroup.add(bol);
    }

    for (const [cx, cy, cz, cs] of [
      [96.8, 0.35, -9.5, 'dc1'], [102.5, 0.35, -13.5, 'dc2'],
      [92.5, 0, 2.5, 'dc3'], [114.5, 0, 4.0, 'dc4'],
    ]) {
      const csMesh = createCrateStack(mats, trackGeo, `street:${cs}`);
      csMesh.position.set(cx, cy, cz);
      dGroup.add(csMesh);
    }

    for (const [bx, by, bz] of [[97.2, 0.35, -12], [103.2, 0.35, -8.5], [93.5, 0, -1.5], [113.5, 0, 1.0]]) {
      const bar = createBarrel(mats, trackGeo);
      bar.position.set(bx, by, bz);
      dGroup.add(bar);
    }

    for (const [lx, lz, lry] of [[94, -3, 0], [112, -3, Math.PI], [94, 9, 0], [112, 9, Math.PI]]) {
      const lp = createLamppost(mats, trackGeo);
      lp.position.set(lx, 0, lz);
      lp.rotation.y = lry;
      dGroup.add(lp);
    }

    const dHy = createHydrant(mats, trackGeo);
    dHy.position.set(92.5, 0, 6);
    dGroup.add(dHy);

    group.add(dGroup);
  }

  // --- ZONE 3: AVENUE (Amsterdam Avenue, around 0,0,-100) ---
  {
    const aGroup = new THREE.Group();
    const roadGeo = trackGeo(new THREE.PlaneGeometry(18.0, 66));
    roadGeo.rotateX(-Math.PI / 2);
    const road = new THREE.Mesh(roadGeo, mats.cobble);
    road.position.set(0, 0, -104);
    road.receiveShadow = true;
    aGroup.add(road);

    // Twin tramway rails
    const railGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.04, 66));
    for (const rx of [-1.2, 1.2]) {
      const rail = new THREE.Mesh(railGeo, mats.iron);
      rail.position.set(rx, 0.02, -104);
      aGroup.add(rail);
    }

    // Sidewalks
    const swGeo = trackGeo(new RoundedBoxGeometry(4.0, 0.16, 66, 2, 0.02));
    for (const sx of [-11.0, 11.0]) {
      const sw = addSolid(aGroup, new THREE.Mesh(swGeo, mats.sidewalk), false, true);
      sw.position.set(sx, 0.08, -104);
    }

    // Shopfronts & brownstones
    const avLeft = [
      { z: -80, wall: mats.brickBrown, sign: 'DRUGS', awn: '#2b5876' },
      { z: -92, wall: mats.brickRed, sign: 'HABERDASHERY', awn: '#8c3228' },
      { z: -104, wall: mats.brickCream, sign: 'BARBER', awn: '#3a5a40' },
      { z: -116, wall: mats.brickRed, sign: 'CAFE', awn: '#a84a2a' },
      { z: -128, wall: mats.brickBrown, sign: null, awn: null },
    ];
    for (const b of avLeft) {
      const t = createTenement({
        w: 11.2, h: 15.0, d: 6.0, wallMat: b.wall, mats, rand, trackGeo, trackMat,
        fireEscape: true, signText: b.sign, awningColor: b.awn,
      });
      t.rotation.y = Math.PI / 2;
      t.position.set(-16.0, 0, b.z);
      aGroup.add(t);
    }

    const avRight = [
      { z: -80, wall: mats.brickRed, sign: 'TOBACCO', awn: '#7a4636' },
      { z: -92, wall: mats.brickCream, sign: 'TAILOR', awn: '#2b4560' },
      { z: -104, wall: mats.brickBrown, sign: 'GROCER', awn: '#3d6346' },
      { z: -116, wall: mats.brickRed, sign: null, awn: '#8c3228' },
      { z: -128, wall: mats.brickBrown, sign: null, awn: null },
    ];
    for (const b of avRight) {
      const t = createTenement({
        w: 11.2, h: 15.0, d: 6.0, wallMat: b.wall, mats, rand, trackGeo, trackMat,
        fireEscape: true, signText: b.sign, awningColor: b.awn,
      });
      t.rotation.y = -Math.PI / 2;
      t.position.set(16.0, 0, b.z);
      aGroup.add(t);
    }

    // "AMSTERDAM AV" street sign at avenue.sign [9.4, 0.16, -92]
    const signPostGroup = new THREE.Group();
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 10));
    const post = addSolid(signPostGroup, new THREE.Mesh(postGeo, mats.iron));
    post.position.y = 1.6;
    const avText = signs.avenue || 'AMSTERDAM AV';
    const avTex = trackMat(makeSignTexture({
      width: 512,
      height: 128,
      bg: '#1c3b68',
      border: '#f2ead4',
      borderWidth: 8,
      lines: [{ text: avText, px: 50, y: 64, color: '#f6f2e8' }],
    }));
    const avMat = trackMat(new THREE.MeshStandardMaterial({ map: avTex, roughness: 0.6 }));
    const bladeGeo = trackGeo(new THREE.BoxGeometry(1.6, 0.38, 0.06));
    const blade = addSolid(signPostGroup, new THREE.Mesh(bladeGeo, avMat));
    blade.position.y = 3.05;
    blade.userData.readable = `sign:avenue:${avText}`;
    signPostGroup.position.set(9.4, 0.16, -92);
    signPostGroup.rotation.y = -0.35;
    aGroup.add(signPostGroup);

    // Lampposts along both curbs
    for (const lz of [-84, -96, -108, -120]) {
      const lpL = createLamppost(mats, trackGeo);
      lpL.position.set(-9.3, 0.16, lz);
      aGroup.add(lpL);

      const lpR = createLamppost(mats, trackGeo);
      lpR.position.set(9.3, 0.16, lz);
      lpR.rotation.y = Math.PI;
      aGroup.add(lpR);
    }

    // Hydrants, crates, barrels, pushcarts, bollards
    for (const [hx, hz] of [[-9.4, -90], [9.4, -102]]) {
      const hy = createHydrant(mats, trackGeo);
      hy.position.set(hx, 0.16, hz);
      aGroup.add(hy);
    }
    for (const [cx, cz, cs] of [[-10.4, -99, 'ac1'], [10.4, -95, 'ac2'], [-10.4, -112, 'ac3']]) {
      const csMesh = createCrateStack(mats, trackGeo, `street:${cs}`);
      csMesh.position.set(cx, 0.16, cz);
      aGroup.add(csMesh);
    }
    for (const [bx, bz] of [[10.2, -88], [-10.2, -105], [10.2, -114]]) {
      const bar = createBarrel(mats, trackGeo);
      bar.position.set(bx, 0.16, bz);
      aGroup.add(bar);
    }
    const aCart = createPushcart(mats, trackGeo, 'street:avcart');
    aCart.position.set(-7.6, 0, -101);
    aGroup.add(aCart);

    group.add(aGroup);
  }

  // --- ZONE 4: POLICE STATION (around 100,0,-100) ---
  {
    const sGroup = new THREE.Group();
    const roadGeo = trackGeo(new THREE.PlaneGeometry(40, 22));
    roadGeo.rotateX(-Math.PI / 2);
    const road = new THREE.Mesh(roadGeo, mats.cobble);
    road.position.set(100, 0, -84);
    road.receiveShadow = true;
    sGroup.add(road);

    const swGeo = trackGeo(new RoundedBoxGeometry(40, 0.16, 5.0, 2, 0.02));
    const sw = addSolid(sGroup, new THREE.Mesh(swGeo, mats.sidewalk), false, true);
    sw.position.set(100, 0.08, -94.5);

    // Precinct main building
    const prec = createTenement({
      w: 16.0, h: 13.0, d: 8.0, wallMat: mats.limestone, mats, rand, trackGeo, trackMat,
      fireEscape: false, signText: signs.police || 'POLICE', signKey: 'police', awningColor: null,
    });
    prec.position.set(100, 0.74, -102.5);
    sGroup.add(prec);

    // 5 wide granite steps up to station.door
    for (let i = 0; i < 5; i++) {
      const stepW = 6.4;
      const stepD = 0.65;
      const stepH = 0.15;
      const stepGeo = trackGeo(new RoundedBoxGeometry(stepW, stepH, stepD, 2, 0.02));
      const step = addSolid(sGroup, new THREE.Mesh(stepGeo, mats.limestone));
      step.position.set(100, 0.16 + stepH * (i + 0.5), -95.2 - i * 0.6);
    }
    const landingGeo = trackGeo(new RoundedBoxGeometry(7.0, 0.9, 1.8, 2, 0.03));
    const landing = addSolid(sGroup, new THREE.Mesh(landingGeo, mats.limestone));
    landing.position.set(100, 0.45, -98.2);

    // Two iconic green precinct lamps flanking the steps
    for (const gx of [96.5, 103.5]) {
      const pedGeo = trackGeo(new RoundedBoxGeometry(0.75, 0.9, 0.75, 2, 0.03));
      const ped = addSolid(sGroup, new THREE.Mesh(pedGeo, mats.limestone));
      ped.position.set(gx, 0.45, -95.5);

      const gl = createLamppost(mats, trackGeo, true);
      gl.position.set(gx, 0.9, -95.5);
      sGroup.add(gl);
    }

    // Flanking brownstones
    const flL = createTenement({
      w: 10.0, h: 13.5, d: 7.5, wallMat: mats.brickRed, mats, rand, trackGeo, trackMat,
      fireEscape: true, signText: 'BAIL BONDS', awningColor: '#2c485e',
    });
    flL.position.set(86.5, 0, -102.0);
    sGroup.add(flL);

    const flR = createTenement({
      w: 10.0, h: 12.8, d: 7.5, wallMat: mats.brickBrown, mats, rand, trackGeo, trackMat,
      fireEscape: true, signText: 'COFFEE', awningColor: '#8c3228',
    });
    flR.position.set(113.5, 0, -102.0);
    sGroup.add(flR);

    // Station street dressing
    for (const [lx, lry] of [[91.5, 0], [108.5, Math.PI], [83, 0], [117, Math.PI]]) {
      const lp = createLamppost(mats, trackGeo);
      lp.position.set(lx, 0.16, -92.5);
      lp.rotation.y = lry;
      sGroup.add(lp);
    }

    for (const [hx, hz] of [[93.5, -92.5], [107.0, -92.5]]) {
      const hy = createHydrant(mats, trackGeo);
      hy.position.set(hx, 0.16, hz);
      sGroup.add(hy);
    }

    for (const [cx, cz, cs] of [[90.5, -95.0, 'sc1'], [110.0, -95.0, 'sc2']]) {
      const csMesh = createCrateStack(mats, trackGeo, `street:${cs}`);
      csMesh.position.set(cx, 0.16, cz);
      sGroup.add(csMesh);
    }

    for (const [bx, bz] of [[94.5, -95.0], [105.5, -95.0], [111.5, -93.5]]) {
      const bar = createBarrel(mats, trackGeo);
      bar.position.set(bx, 0.16, bz);
      sGroup.add(bar);
    }

    for (const bx of [95.8, 104.2]) {
      const bol = createBollard(mats, trackGeo);
      bol.position.set(bx, 0.16 + 0.375, -92.6);
      sGroup.add(bol);
    }

    group.add(sGroup);
  }

  // --- OPTIONAL TEXT BOARD AT board.pos ---
  if (opts.board && opts.board !== 'none') {
    const boardGroup = new THREE.Group();
    const postGeo = trackGeo(new RoundedBoxGeometry(0.11, 1.5, 0.11, 2, 0.02));
    const panelGeo = trackGeo(new RoundedBoxGeometry(1.6, 0.72, 0.1, 2, 0.02));
    const faceGeo = trackGeo(new THREE.PlaneGeometry(1.5, 0.62));
    for (const px of [-0.62, 0.62]) {
      const p = addSolid(boardGroup, new THREE.Mesh(postGeo, mats.wood));
      p.position.set(px, 0.75, 0);
    }
    const panel = addSolid(boardGroup, new THREE.Mesh(panelGeo, mats.wood));
    panel.position.set(0, 1.35, 0);

    const bTex = trackMat(makeSignTexture({
      width: 1024,
      height: 440,
      bg: '#efe4c8',
      border: '#3b2416',
      borderWidth: 16,
      lines: [{ text: String(opts.board), px: 76, y: 220, color: '#1b1410' }],
    }));
    const bMat = trackMat(new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.65 }));
    const bFace = new THREE.Mesh(faceGeo, bMat);
    bFace.userData.readable = 'board';
    bFace.position.set(0, 1.35, 0.06);
    boardGroup.add(bFace);

    boardGroup.position.set(anchors['board.pos'][0], anchors['board.pos'][1], anchors['board.pos'][2]);
    boardGroup.rotation.y = -0.25;
    group.add(boardGroup);
  }

  // --- PROPS: car, crowd, hats ---
  const car = create1920sCar(mats, trackGeo, trackMat);
  car.userData.setParking(anchors['bridge.car'], -Math.PI * 0.5);
  group.add(car);

  const crowd = opts.crowd ? createCrowd(opts.crowd, { anchors }) : null;
  if (crowd) {
    group.add(crowd.group);
    disposables.push(crowd);
  }

  const hats = opts.hats ? createLooseHats(opts.hats, { anchors }) : null;
  if (hats) {
    group.add(hats.group);
    disposables.push(hats);
  }

  const propMap = { car };
  if (crowd) propMap.crowd = crowd.group;
  if (hats) propMap.hats = hats.group;

  let lastGlobalFrame = 0;
  let shotOffsetFrames = 0;

  function applyProps(propSpecs, tRel, fps = 30) {
    const fRate = fps || 30;
    const shotOffsetSec = lastGlobalFrame / fRate - tRel;
    shotOffsetFrames = Math.round(shotOffsetSec * fRate);

    let crowdAnimated = false;
    let hatsAnimated = false;
    let carAnimated = false;

    for (const ps of propSpecs || []) {
      if (ps.id === 'crowd' && crowd) {
        crowd.applyAnim(ps.anim, tRel);
        crowdAnimated = true;
      } else if (ps.id === 'hats' && hats) {
        const defArea = opts.hats?.area || opts.crowd?.area;
        const defRadius = opts.hats?.radius;
        const anims = (ps.anim || []).map((a) => ({
          ...a,
          ...(defArea && !a.from ? { from: defArea } : {}),
          ...(defArea && !a.area ? { area: defArea } : {}),
          ...(defRadius && a.radius === undefined ? { radius: defRadius } : {}),
        }));
        hats.applyAnim(anims, tRel);
        hatsAnimated = true;
      } else if (ps.id === 'car') {
        car.userData.applyAnim(ps.anim, tRel);
        carAnimated = true;
      }
    }
    if (crowd && !crowdAnimated) crowd.applyAnim([], tRel);
    if (hats && !hatsAnimated) hats.applyAnim([], tRel);
    if (!carAnimated) car.userData.applyAnim([], tRel);
  }

  function update(tSec, frame) {
    const f = typeof frame === 'number' ? frame : Math.round(tSec * 30);
    lastGlobalFrame = f;
    if (crowd) crowd.update(Math.max(0, f - shotOffsetFrames));
    if (hats) hats.update(Math.max(0, f - shotOffsetFrames));
  }

  function dispose() {
    for (const d of disposables) d.dispose?.();
  }

  return {
    group,
    anchors,
    props: propMap,
    applyProps,
    update,
    dispose,
  };
}
