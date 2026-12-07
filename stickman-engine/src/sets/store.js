import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted } from '../materials/painted.js';
import { emitter } from '../fx/particles.js';
import { clamp, ease, rng } from '../core/time.js';
import { makeSignTexture } from './sign.js';
import { createCrowd } from './crowd.js';

const AISLE_HALF_LEN = 7.0;
const AISLE_HALF_W = 1.20;
const SHELF_TIERS = [0.14, 0.55, 0.96, 1.37, 1.78];
const ROLL_RADIUS = 0.072;
const ROLL_HEIGHT = 0.135;
const LAST_ROLL_POS = [-1.32, 1.03, -0.4];
const CONVEYOR_LEN = 20.0;
const CONVEYOR_SPEED = 1.5;

const ROLL_WRAP_COLORS = [
  0xfaf7ef, // white
  0xf6bfd0, // pastel pink
  0xbfe8d2, // mint
  0xb8dcf4, // sky
  0xf7e7b4, // butter yellow
];

function addSolid(parent, mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function resolveAnchor(val, anchors, fallback) {
  if (typeof val === 'string' && anchors[val]) {
    return anchors[val];
  }
  if (Array.isArray(val) && val.length >= 3) {
    return val;
  }
  return fallback;
}

function makeRollTopTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d');
  const cx = size * 0.5;

  c.fillStyle = '#faf8f2';
  c.fillRect(0, 0, size, size);

  c.strokeStyle = 'rgba(190, 182, 168, 0.45)';
  c.lineWidth = 2;
  for (const r of [24, 38, 52]) {
    c.beginPath();
    c.arc(cx, cx, r, 0, Math.PI * 2);
    c.stroke();
  }

  // Cardboard core
  c.fillStyle = '#9c7852';
  c.beginPath();
  c.arc(cx, cx, 17, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = '#4a3522';
  c.beginPath();
  c.arc(cx, cx, 12, 0, Math.PI * 2);
  c.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makePriceTagTexture(label) {
  const width = 512;
  const height = 340;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d');

  c.fillStyle = '#f7d94c';
  c.fillRect(0, 0, width, height);

  c.strokeStyle = '#1c1410';
  c.lineWidth = 16;
  c.strokeRect(8, 8, width - 16, height - 16);

  // Red top header bar
  c.fillStyle = '#c8241e';
  c.fillRect(22, 22, width - 44, 68);
  c.fillStyle = '#fbfaf5';
  c.font = '900 42px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('PRICE', width * 0.5, 57);

  // Fit price text within 80% of canvas width (>= 10% margin each side)
  const text = String(label ?? '39¢');
  let px = 156;
  while (px > 48) {
    c.font = `900 ${px}px sans-serif`;
    if (c.measureText(text).width <= width * 0.80) break;
    px -= 6;
  }
  c.fillStyle = '#181210';
  c.fillText(text, width * 0.5, 212);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeLimitSignTexture() {
  const width = 1024;
  const height = 640;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d');

  c.fillStyle = '#fbf7ee';
  c.fillRect(0, 0, width, height);

  c.strokeStyle = '#c8241e';
  c.lineWidth = 30;
  c.strokeRect(15, 15, width - 30, height - 30);

  c.fillStyle = '#c8241e';
  c.fillRect(42, 42, width - 84, 118);

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#fbfaf5';
  c.font = '900 72px sans-serif';
  c.fillText('NOTICE', width * 0.5, 102);

  c.fillStyle = '#c8241e';
  c.font = '900 92px sans-serif';
  c.fillText('LIMIT 2 ROLLS', width * 0.5, 295);

  c.fillStyle = '#181210';
  c.font = '900 82px sans-serif';
  c.fillText('PER CUSTOMER', width * 0.5, 470);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMaterials(trackMat) {
  const tileFloor = painted({
    base: '#ede3cc',
    variation: 0.35,
    pattern: 'plates',
    grime: 0.18,
    ink: 0,
    size: 1024,
    seed: 'store:tileFloor',
    roughness: 0.62,
    repeat: [8, 10],
  });

  const plasterWall = painted({
    base: '#f2ead8',
    variation: 0.32,
    pattern: 'plaster',
    grime: 0.15,
    ink: 0,
    size: 1024,
    seed: 'store:plaster',
    roughness: 0.82,
    repeat: [3, 2],
  });

  const shelfSteel = painted({
    base: '#d8d4c8',
    variation: 0.3,
    pattern: 'plates',
    grime: 0.18,
    ink: 0,
    size: 512,
    seed: 'store:shelfSteel',
    roughness: 0.55,
    metalness: 0.18,
    repeat: [4, 1],
  });

  const shelfBack = painted({
    base: '#cfc7b4',
    variation: 0.35,
    pattern: 'plaster',
    grime: 0.22,
    ink: 0,
    size: 512,
    seed: 'store:shelfBack',
    roughness: 0.72,
    repeat: [4, 1],
  });

  const brickFacade = painted({
    base: '#9c4f38',
    variation: 0.55,
    pattern: 'bricks',
    grime: 0.35,
    ink: 0,
    size: 1024,
    seed: 'store:brick',
    roughness: 0.84,
    repeat: [4, 2],
  });

  const asphalt = painted({
    base: '#2b303a',
    variation: 0.45,
    pattern: 'cobbles',
    grime: 0.3,
    ink: 0,
    size: 1024,
    seed: 'store:asphalt',
    roughness: 0.85,
    repeat: [8, 8],
  });

  const concrete = painted({
    base: '#c9c2b2',
    variation: 0.35,
    pattern: 'plaster',
    grime: 0.25,
    ink: 0,
    size: 512,
    seed: 'store:concrete',
    roughness: 0.82,
    repeat: [4, 2],
  });

  const factoryFloor = painted({
    base: '#96b59d',
    variation: 0.4,
    pattern: 'plates',
    grime: 0.28,
    ink: 0,
    size: 1024,
    seed: 'store:factoryFloor',
    roughness: 0.74,
    repeat: [7, 5],
  });

  const factoryWall = painted({
    base: '#bfc6bc',
    variation: 0.38,
    pattern: 'plates',
    grime: 0.3,
    ink: 0,
    size: 1024,
    seed: 'store:factoryWall',
    roughness: 0.78,
    repeat: [4, 2],
  });

  const steelDark = painted({
    base: '#3b4854',
    variation: 0.35,
    pattern: 'plates',
    grime: 0.25,
    ink: 0,
    size: 512,
    seed: 'store:steelDark',
    roughness: 0.55,
    metalness: 0.28,
  });

  const woodPallet = painted({
    base: '#a67444',
    variation: 0.5,
    pattern: 'planks',
    grime: 0.35,
    ink: 0,
    size: 512,
    seed: 'store:pallet',
    roughness: 0.82,
  });

  const avocadoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c7a38, roughness: 0.52 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd99e26, roughness: 0.48 }));
  const orangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd95a26, roughness: 0.50 }));
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcfd6de, roughness: 0.25, metalness: 0.65 }));
  const rubberMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.88 }));
  const whiteTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.62 }));
  const fluorMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfdfcf5, toneMapped: false }));
  const tapeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xead8a4, roughness: 0.7 }));

  return {
    tileFloor,
    plasterWall,
    shelfSteel,
    shelfBack,
    brickFacade,
    asphalt,
    concrete,
    factoryFloor,
    factoryWall,
    steelDark,
    woodPallet,
    avocadoMat,
    goldMat,
    orangeMat,
    chromeMat,
    rubberMat,
    whiteTrimMat,
    fluorMat,
    tapeMat,
  };
}

function buildShoppingCart(fill, mats, rollBodyGeo, rollTopGeo, rollBodyMat, rollTopMat, trackGeo, seed, disposables) {
  const g = new THREE.Group();
  const rand = rng(seed);

  // Wireframe-style basket shell + chrome frame
  const baseFrame = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.56, 0.06, 0.84, 1, 0.02)), mats.chromeMat));
  baseFrame.position.set(0, 0.16, 0);

  for (const [wx, wz] of [[-0.24, -0.36], [0.24, -0.36], [-0.24, 0.36], [0.24, 0.36]]) {
    const leg = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.36, 8)), mats.chromeMat));
    leg.position.set(wx, 0.32, wz);
    const wheel = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.035, 10)), mats.rubberMat));
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.065, wz);
  }

  // Basket floor + wire slats
  const bFloor = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.54, 0.04, 0.80, 1, 0.01)), mats.chromeMat));
  bFloor.position.set(0, 0.50, 0);

  const railGeoLong = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.82, 6));
  railGeoLong.rotateX(Math.PI / 2);
  const railGeoWide = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.56, 6));
  railGeoWide.rotateZ(Math.PI / 2);

  for (const ry of [0.62, 0.78, 0.94]) {
    for (const sx of [-0.27, 0.27]) {
      const r = new THREE.Mesh(railGeoLong, mats.chromeMat);
      r.position.set(sx, ry, 0);
      g.add(r);
    }
    for (const sz of [-0.40, 0.40]) {
      const r = new THREE.Mesh(railGeoWide, mats.chromeMat);
      r.position.set(0, ry, sz);
      g.add(r);
    }
  }
  for (const sx of [-0.27, 0, 0.27]) {
    for (const sz of [-0.40, 0.40]) {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 6)), mats.chromeMat);
      post.position.set(sx, 0.72, sz);
      g.add(post);
    }
  }

  // Red/orange handle grip & baby seat flap
  for (const sx of [-0.25, 0.25]) {
    const arm = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 6)), mats.chromeMat));
    arm.position.set(sx, 0.98, 0.45);
    arm.rotation.x = 0.55;
  }
  const handle = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8)), mats.orangeMat));
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0, 1.05, 0.51);

  const seatFlap = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.48, 0.26, 0.03, 1, 0.008)), mats.orangeMat));
  seatFlap.position.set(0, 0.79, 0.34);

  // Stacked rolls inside cart: fill 0..1; fill=1 stacks above 1.65 m (higher than a person)
  const clampedFill = clamp(fill ?? 0, 0, 1);
  if (clampedFill > 0.02) {
    const layers = Math.max(1, Math.round(clampedFill * 9));
    const positions = [];
    for (let ly = 0; ly < layers; ly++) {
      const shrink = Math.max(0, ly - 3) * 0.08;
      const nx = ly >= 6 ? 2 : 3;
      const nz = ly >= 7 ? 2 : (ly >= 4 ? 3 : 4);
      const spanX = Math.max(0.16, 0.34 - shrink);
      const spanZ = Math.max(0.18, 0.56 - shrink);
      for (let ix = 0; ix < nx; ix++) {
        for (let iz = 0; iz < nz; iz++) {
          const px = (nx === 1 ? 0 : (ix / (nx - 1) - 0.5) * spanX) + (rand() - 0.5) * 0.03;
          const pz = (nz === 1 ? 0 : (iz / (nz - 1) - 0.5) * spanZ) + (rand() - 0.5) * 0.03;
          const py = 0.59 + ly * 0.132;
          positions.push([px, py, pz, rand() * Math.PI]);
        }
      }
    }
    const rBody = new THREE.InstancedMesh(rollBodyGeo, rollBodyMat, positions.length);
    const rTop = new THREE.InstancedMesh(rollTopGeo, rollTopMat, positions.length);
    if (disposables) disposables.push(rBody, rTop);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < positions.length; i++) {
      const [px, py, pz, ry] = positions[i];
      dummy.position.set(px, py, pz);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      rBody.setMatrixAt(i, dummy.matrix);
      rTop.setMatrixAt(i, dummy.matrix);
      col.setHex(ROLL_WRAP_COLORS[Math.floor(rand() * ROLL_WRAP_COLORS.length)]);
      rBody.setColorAt(i, col);
    }
    rBody.instanceMatrix.needsUpdate = true;
    rTop.instanceMatrix.needsUpdate = true;
    if (rBody.instanceColor) rBody.instanceColor.needsUpdate = true;
    rBody.castShadow = true;
    g.add(rBody, rTop);
  }

  return g;
}

function buildProductBlockShelf(parent, xPos, zMin, zMax, facingSign, mats, trackGeo, trackMat, seed) {
  const rand = rng(seed);
  const blockColors = [0xd94832, 0xe8a828, 0x3874b8, 0x568c3e, 0xe86c2c, 0xf0df9c];
  const blockMats = blockColors.map((c) => trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 })));
  const boxGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.28, 0.22));
  const canGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.16, 10));

  for (let ti = 0; ti < 4; ti++) {
    const sy = SHELF_TIERS[ti];
    for (let z = zMin + 0.3; z < zMax - 0.3; z += 0.36) {
      const isCan = (ti % 2 === 1);
      const m = blockMats[Math.floor(rand() * blockMats.length)];
      if (isCan) {
        const can = new THREE.Mesh(canGeo, m);
        can.position.set(xPos + facingSign * 0.15, sy + 0.08, z);
        parent.add(can);
      } else {
        const box = new THREE.Mesh(boxGeo, m);
        box.position.set(xPos + facingSign * 0.14, sy + 0.14, z);
        box.rotation.y = (rand() - 0.5) * 0.08;
        parent.add(box);
      }
    }
  }
}

function buildAisleZone(parent, opts, anchors, mats, rollAssets, trackGeo, trackMat, disposables) {
  const zGroup = new THREE.Group();
  const stockOpt = opts.stock || 'full';
  const initialPrice = String(opts.price ?? '39¢');

  // Room shell: 19 m wide x 21 m deep x 4.2 m high
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(19.0, 22.0)), mats.tileFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -1.5);
  floor.receiveShadow = true;
  zGroup.add(floor);

  // Ceiling FrontSide pointing -Y so aisle.top (y=12) looks cleanly down into the store
  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(19.0, 22.0)), mats.plasterWall);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.2, -1.5);
  zGroup.add(ceiling);

  // Perimeter walls (back z=-12.5, front z=+9.5, sides x=±9.5)
  const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.2, 4.3, 0.25)), mats.plasterWall);
  backWall.position.set(0, 2.15, -12.5);
  backWall.receiveShadow = true;
  const frontWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.2, 4.3, 0.25)), mats.plasterWall);
  frontWall.position.set(0, 2.15, 9.5);
  zGroup.add(backWall, frontWall);

  for (const sx of [-9.5, 9.5]) {
    const sw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.25, 4.3, 22.0)), mats.plasterWall);
    sw.position.set(sx, 2.15, -1.5);
    zGroup.add(sw);
  }

  // Retro 1973 burnt-orange & avocado wall stripes on back wall
  const stripeO = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18.8, 0.24, 0.04)), mats.orangeMat);
  stripeO.position.set(0, 3.35, -12.35);
  const stripeG = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18.8, 0.16, 0.04)), mats.avocadoMat);
  stripeG.position.set(0, 3.12, -12.35);
  zGroup.add(stripeO, stripeG);

  // Department signs on back wall (visible past end caps)
  for (const [dx, label, bg] of [[-4.8, 'DAIRY', '#5c7a38'], [0, 'PRODUCE', '#d95a26'], [4.8, 'BAKERY', '#c99228']]) {
    const dTex = trackMat(makeSignTexture({
      width: 512,
      height: 160,
      bg,
      border: '#fbf7ee',
      borderWidth: 10,
      lines: [{ text: label, px: 76, y: 82, color: '#fbf7ee' }],
    }));
    const dMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.4, 0.72)),
      trackMat(new THREE.MeshStandardMaterial({ map: dTex, roughness: 0.65 }))
    );
    dMesh.position.set(dx, 3.55, -12.32);
    zGroup.add(dMesh);
  }

  // Fluorescent ceiling fixtures (avoid x=0, z=0 so aisle.top has clear LoS)
  const housingGeo = trackGeo(new RoundedBoxGeometry(2.2, 0.09, 0.34, 1, 0.02));
  const tubeGeo = trackGeo(new THREE.BoxGeometry(2.05, 0.04, 0.24));
  for (const fz of [-5.8, -2.6, 2.6, 5.8]) {
    for (const fx of [0, -4.4, 4.4]) {
      const h = new THREE.Mesh(housingGeo, mats.chromeMat);
      h.position.set(fx, 4.14, fz);
      const t = new THREE.Mesh(tubeGeo, mats.fluorMat);
      t.position.set(fx, 4.08, fz);
      zGroup.add(h, t);
    }
  }

  // Two facing 5-tier gondola shelf runs (14 m long, 2 m tall, 2.4 m apart)
  const shelfLen = AISLE_HALF_LEN * 2;
  const spineGeo = trackGeo(new RoundedBoxGeometry(0.08, 2.02, shelfLen, 1, 0.01));
  const deckGeo = trackGeo(new RoundedBoxGeometry(0.56, 0.036, shelfLen, 1, 0.008));
  const baseGeo = trackGeo(new RoundedBoxGeometry(1.16, 0.14, shelfLen, 1, 0.01));
  const stripGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.045, shelfLen));
  const uprightGeo = trackGeo(new THREE.BoxGeometry(0.05, 2.02, 0.05));

  for (const side of [-1, 1]) {
    const gx = side * 1.78;
    const spine = addSolid(zGroup, new THREE.Mesh(spineGeo, mats.shelfBack));
    spine.position.set(gx, 1.01, 0);

    const base = addSolid(zGroup, new THREE.Mesh(baseGeo, mats.avocadoMat));
    base.position.set(gx, 0.07, 0);

    for (let ti = 0; ti < SHELF_TIERS.length; ti++) {
      const sy = SHELF_TIERS[ti];
      // Inner (toilet-paper) shelf deck + outer (adjacent aisle) shelf deck
      const innerDeck = addSolid(zGroup, new THREE.Mesh(deckGeo, mats.shelfSteel));
      innerDeck.position.set(side * 1.48, sy - 0.018, 0);

      const outerDeck = addSolid(zGroup, new THREE.Mesh(deckGeo, mats.shelfSteel));
      outerDeck.position.set(side * 2.08, sy - 0.018, 0);

      // Colored price-molding strips along every inner shelf edge
      const stripMat = ti % 2 === 0 ? mats.avocadoMat : mats.orangeMat;
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.position.set(side * 1.20, sy - 0.018, 0);
      zGroup.add(strip);
    }

    // Vertical gondola bay uprights every 2.0 m
    for (let uz = -7.0; uz <= 7.0; uz += 2.0) {
      const up = new THREE.Mesh(uprightGeo, mats.shelfSteel);
      up.position.set(side * 1.22, 1.01, uz);
      zGroup.add(up);
    }

    // End caps at both ends of each gondola (4 end caps total)
    for (const ez of [-7.35, 7.35]) {
      const cap = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.16, 1.85, 0.62, 2, 0.02)), mats.shelfBack));
      cap.position.set(gx, 0.925, ez);
      const promoMat = ez < 0 ? mats.orangeMat : mats.goldMat;
      for (const py of [0.38, 0.88, 1.38]) {
        const promoBox = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.92, 0.34, 0.42, 1, 0.02)), promoMat));
        promoBox.position.set(gx, py, ez + (ez < 0 ? -0.18 : 0.18));
      }
      const capSignTex = trackMat(makeSignTexture({
        width: 512,
        height: 192,
        bg: '#d95a26',
        border: '#fbf7ee',
        borderWidth: 10,
        lines: [{ text: 'SPECIAL', px: 82, y: 98, color: '#fbf7ee' }],
      }));
      const capSign = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(0.95, 0.34)),
        trackMat(new THREE.MeshStandardMaterial({ map: capSignTex, roughness: 0.6 }))
      );
      capSign.position.set(gx, 1.72, ez + (ez < 0 ? -0.32 : 0.32));
      if (ez < 0) capSign.rotation.y = Math.PI;
      zGroup.add(capSign);
    }

    // Outer-facing cereal/cans on back of gondola
    buildProductBlockShelf(zGroup, side * 1.86, -6.8, 6.8, side, mats, trackGeo, trackMat, `store:outer:${side}`);
  }

  // Other aisles beyond: back cross-aisle shelves (z = -11.4) + outer side shelves (x = ±4.8)
  const crossBack = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(14.5, 2.0, 0.65, 2, 0.02)), mats.shelfBack));
  crossBack.position.set(0, 1.0, -11.4);
  for (const sy of SHELF_TIERS) {
    const d = addSolid(zGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.4, 0.04, 0.56)), mats.shelfSteel));
    d.position.set(0, sy, -11.15);
  }
  const crossRand = rng('store:crossBlocks');
  const crossColors = [0xd94832, 0xe8a828, 0x3874b8, 0x568c3e, 0xe86c2c, 0xf2e4b0];
  const crossMats = crossColors.map((c) => trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 })));
  const cBoxGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.32, 0.24));
  for (let ti = 0; ti < 4; ti++) {
    const sy = SHELF_TIERS[ti];
    for (let cx = -6.8; cx <= 6.8; cx += 0.45) {
      const m = crossMats[Math.floor(crossRand() * crossMats.length)];
      const box = new THREE.Mesh(cBoxGeo, m);
      box.position.set(cx, sy + 0.16, -11.08);
      zGroup.add(box);
    }
  }

  for (const ox of [-5.1, 5.1]) {
    const sideRun = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.6, 2.0, 14.0, 2, 0.02)), mats.shelfBack));
    sideRun.position.set(ox, 1.0, 0);
    buildProductBlockShelf(zGroup, ox - Math.sign(ox) * 0.32, -6.8, 6.8, -Math.sign(ox), mats, trackGeo, trackMat, `store:sideAisle:${ox}`);
  }

  // Hanging aisle sign "PAPER GOODS"
  const aisleSignGroup = new THREE.Group();
  const signBack = addSolid(aisleSignGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.62, 0.62, 0.06, 2, 0.02)), mats.avocadoMat));
  const aisleSignTex = trackMat(makeSignTexture({
    width: 1024,
    height: 384,
    bg: '#3f6b34',
    border: '#fbf7ee',
    borderWidth: 16,
    lines: [
      { text: 'AISLE 4', px: 50, y: 98, color: '#f7d94c' },
      { text: 'PAPER GOODS', px: 94, y: 242, color: '#fbf7ee' },
    ],
  }));
  const aisleSignMat = trackMat(new THREE.MeshStandardMaterial({ map: aisleSignTex, roughness: 0.55 }));
  const signFaceF = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.56, 0.56)), aisleSignMat);
  signFaceF.position.z = 0.035;
  signFaceF.userData.readable = 'sign:aisle:PAPER GOODS';
  const signFaceB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.56, 0.56)), aisleSignMat);
  signFaceB.position.z = -0.035;
  signFaceB.rotation.y = Math.PI;
  aisleSignGroup.add(signFaceF, signFaceB);

  for (const rx of [-0.58, 0.58]) {
    const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 1.15, 8)), mats.chromeMat);
    rod.position.set(rx, 0.88, 0);
    aisleSignGroup.add(rod);
  }
  aisleSignGroup.position.set(0, 2.75, 1.8);
  zGroup.add(aisleSignGroup);

  // Floor restock box / pallet displays inside aisle (clear of center LoS)
  for (const [bx, bz] of [[-0.88, -4.6], [0.88, 4.4]]) {
    const carton = addSolid(zGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.46, 0.42, 0.46, 2, 0.02)), mats.woodPallet));
    carton.position.set(bx, 0.21, bz);
  }

  // Secondary static price tags along shelf edges
  const smallTagMat = trackMat(new THREE.MeshStandardMaterial({ map: trackMat(makePriceTagTexture(initialPrice)), roughness: 0.6 }));
  const smallTagGeo = trackGeo(new THREE.PlaneGeometry(0.18, 0.12));
  for (const [tx, ty, tz, ry] of [
    [-1.18, 1.34, -2.6, Math.PI / 2],
    [-1.18, 0.93, 2.8, Math.PI / 2],
    [1.18, 1.34, -1.8, -Math.PI / 2],
    [1.18, 0.93, 2.2, -Math.PI / 2],
  ]) {
    const st = new THREE.Mesh(smallTagGeo, smallTagMat);
    st.position.set(tx, ty, tz);
    st.rotation.y = ry;
    zGroup.add(st);
  }

  // --- Toilet Paper Rolls (InstancedMesh, pure function of shot time) ---
  const { rollBodyGeo, rollTopGeo, rollBodyMat, rollTopMat } = rollAssets;
  const rollRand = rng('store:aisleRolls');
  const rollEntries = [];
  const cols = 52;
  const zStart = -6.5;
  const zEnd = 6.5;
  const lastX = LAST_ROLL_POS[0];
  const lastY = LAST_ROLL_POS[1];
  const lastZ = LAST_ROLL_POS[2];

  for (const side of [-1, 1]) {
    for (let ti = 0; ti < SHELF_TIERS.length; ti++) {
      const sy = SHELF_TIERS[ti];
      for (let ci = 0; ci < cols; ci++) {
        const rz = zStart + (ci / (cols - 1)) * (zEnd - zStart);
        const colColor = ROLL_WRAP_COLORS[Math.floor(ci / 5 + ti + (side > 0 ? 2 : 0)) % ROLL_WRAP_COLORS.length];

        for (let row = 0; row < 2; row++) {
          const rx = side * (row === 0 ? 1.32 : 1.50);
          const ry = sy + ROLL_HEIGHT * 0.5 + 0.002;
          // Skip exact slot reserved for hero lastRoll
          if (side === -1 && ti === 2 && row === 0 && Math.abs(rz - lastZ) < 0.16) {
            continue;
          }
          const dz = Math.abs(rz - lastZ);
          const dy = Math.abs(ry - lastY);
          const sideBias = side > 0 ? 0.25 : 0.0;
          const jitter = (rollRand() - 0.5) * 0.06;
          const distNorm = clamp((dz + 0.35 * dy + sideBias) / 7.5 + jitter, 0.02, 0.98);
          const vanishAt = clamp(1.0 - distNorm, 0.01, 0.985);
          rollEntries.push({
            x: rx,
            y: ry,
            z: rz,
            rotY: (rollRand() - 0.5) * 0.3,
            color: colColor,
            vanishAt,
          });
        }
      }
    }
  }

  const rollCount = rollEntries.length;
  const aisleRollBody = new THREE.InstancedMesh(rollBodyGeo, rollBodyMat, rollCount);
  const aisleRollTop = new THREE.InstancedMesh(rollTopGeo, rollTopMat, rollCount);
  disposables.push(aisleRollBody, aisleRollTop);
  aisleRollBody.castShadow = true;
  aisleRollBody.receiveShadow = true;
  aisleRollBody.frustumCulled = false;
  aisleRollTop.frustumCulled = false;

  const tmpCol = new THREE.Color();
  for (let i = 0; i < rollCount; i++) {
    tmpCol.setHex(rollEntries[i].color);
    aisleRollBody.setColorAt(i, tmpCol);
  }
  if (aisleRollBody.instanceColor) aisleRollBody.instanceColor.needsUpdate = true;
  zGroup.add(aisleRollBody, aisleRollTop);

  // Dedicated hero Last Roll at aisle.lastroll [-1.32, 1.03, -0.4]
  const lastRollGroup = new THREE.Group();
  // hero roll must read pink inside the shelf shadow
  const lastBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf6bfd0, roughness: 0.65, emissive: 0xf6bfd0, emissiveIntensity: 0.45 }));
  const lastBody = addSolid(lastRollGroup, new THREE.Mesh(rollBodyGeo, lastBodyMat));
  const lastTop = new THREE.Mesh(rollTopGeo, rollTopMat);
  lastRollGroup.add(lastTop);
  lastRollGroup.position.set(lastX, lastY, lastZ);
  zGroup.add(lastRollGroup);

  const rollDummy = new THREE.Object3D();
  const shelfProp = new THREE.Group();
  zGroup.add(shelfProp);

  function applyShelfAnim(animList, tRel) {
    let emptySpec = null;
    let takeSpec = null;
    for (const a of animList || []) {
      if (a?.do === 'empty') emptySpec = a;
      if (a?.do === 'take') takeSpec = a;
    }

    const baseFull = stockOpt === 'full';
    const emptyT0 = emptySpec ? (emptySpec.t ?? 0) : 0;
    const emptyDur = emptySpec ? Math.max(0.05, emptySpec.dur ?? 2.0) : 1.0;
    const emptyProg = emptySpec ? clamp((tRel - emptyT0) / emptyDur, 0, 1) : 0;

    for (let i = 0; i < rollCount; i++) {
      const r = rollEntries[i];
      const vis = baseFull && (!emptySpec || emptyProg < r.vanishAt);
      if (vis) {
        rollDummy.position.set(r.x, r.y, r.z);
        rollDummy.rotation.set(0, r.rotY, 0);
        rollDummy.scale.setScalar(1);
      } else {
        rollDummy.position.set(0, -100, 0);
        rollDummy.rotation.set(0, 0, 0);
        rollDummy.scale.setScalar(0);
      }
      rollDummy.updateMatrix();
      aisleRollBody.setMatrixAt(i, rollDummy.matrix);
      aisleRollTop.setMatrixAt(i, rollDummy.matrix);
    }
    aisleRollBody.instanceMatrix.needsUpdate = true;
    aisleRollTop.instanceMatrix.needsUpdate = true;

    const hasLastBase = stockOpt === 'full' || stockOpt === 'last';
    const taken = takeSpec ? tRel >= (takeSpec.t ?? 0) : false;
    lastRollGroup.visible = hasLastBase && !taken;
  }

  shelfProp.userData.applyAnim = applyShelfAnim;
  applyShelfAnim([], 0);

  // --- Limit Sign ("LIMIT 2 ROLLS PER CUSTOMER", prop: "sign", anim: "slap") ---
  const signGroup = new THREE.Group();
  const limitTex = trackMat(makeLimitSignTexture());
  const limitBack = addSolid(signGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.014, 0.34, 0.54, 1, 0.004)), mats.whiteTrimMat));
  const limitFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.54, 0.34)),
    trackMat(new THREE.MeshStandardMaterial({ map: limitTex, roughness: 0.55 }))
  );
  limitFace.rotation.y = Math.PI / 2;
  limitFace.position.x = 0.009;
  limitFace.userData.readable = 'sign:limit:LIMIT 2 ROLLS PER CUSTOMER';
  signGroup.add(limitFace);

  for (const tz of [-0.21, 0.21]) {
    const tape = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.016, 0.055, 0.075)), mats.tapeMat);
    tape.position.set(0.008, 0.165, tz);
    tape.rotation.x = tz < 0 ? 0.3 : -0.3;
    signGroup.add(tape);
  }
  const SIGN_REST = [-1.16, 1.48, -0.15];
  signGroup.position.set(SIGN_REST[0], SIGN_REST[1], SIGN_REST[2]);
  signGroup.visible = opts.limitSign === true;
  zGroup.add(signGroup);

  signGroup.userData.applyAnim = (animList, tRel) => {
    let slapSpec = null;
    for (const a of animList || []) {
      if (a?.do === 'slap') slapSpec = a;
    }
    if (!slapSpec) {
      signGroup.visible = opts.limitSign === true;
      signGroup.position.set(SIGN_REST[0], SIGN_REST[1], SIGN_REST[2]);
      signGroup.scale.set(1, 1, 1);
      signGroup.rotation.set(0, 0, 0);
      return;
    }
    const t0 = slapSpec.t ?? 0;
    const dt = tRel - t0;
    if (dt < 0) {
      signGroup.visible = false;
      return;
    }
    signGroup.visible = true;
    if (dt < 0.14) {
      const p = ease.outCubic(dt / 0.14);
      signGroup.position.set(SIGN_REST[0], SIGN_REST[1] + (1 - p) * 0.52, SIGN_REST[2]);
      signGroup.scale.set(1, 1.12 - 0.12 * p, 0.92 + 0.08 * p);
      signGroup.rotation.set(0.14 * (1 - p), 0, 0);
    } else if (dt < 0.36) {
      const u = (dt - 0.14) / 0.22;
      const damp = Math.exp(-9 * u);
      const sy = 1 - 0.22 * damp * Math.cos(u * Math.PI * 2.5);
      const sz = 1 + 0.16 * damp * Math.cos(u * Math.PI * 2.5);
      signGroup.position.set(SIGN_REST[0], SIGN_REST[1], SIGN_REST[2]);
      signGroup.scale.set(1, sy, sz);
      signGroup.rotation.set(damp * Math.sin(u * Math.PI * 4) * 0.08, 0, 0);
    } else {
      signGroup.position.set(SIGN_REST[0], SIGN_REST[1], SIGN_REST[2]);
      signGroup.scale.set(1, 1, 1);
      signGroup.rotation.set(0, 0, 0);
    }
  };

  // --- Repriceable Shelf Price Tag (prop: "tag", anim: "reprice" { t, to }) ---
  const tagGroup = new THREE.Group();
  const tagCardPivot = new THREE.Group();
  tagGroup.add(tagCardPivot);

  const tagTexCache = new Map();
  const getTagMat = (txt) => {
    const key = String(txt ?? '39¢');
    if (!tagTexCache.has(key)) {
      const tex = trackMat(makePriceTagTexture(key));
      tagTexCache.set(key, trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })));
    }
    return tagTexCache.get(key);
  };

  const tagBackMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.17, 0.26)), mats.whiteTrimMat);
  const tagFrontFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.26, 0.17)), getTagMat(initialPrice));
  tagFrontFace.rotation.y = Math.PI / 2;
  tagFrontFace.position.x = 0.008;
  tagFrontFace.userData.readable = `tag:price:${initialPrice}`;

  const tagFlipFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.26, 0.17)), getTagMat(initialPrice));
  tagFlipFace.rotation.y = -Math.PI / 2;
  tagFlipFace.position.x = -0.008;
  tagFlipFace.visible = false;

  tagCardPivot.add(tagBackMesh, tagFrontFace, tagFlipFace);
  tagGroup.position.set(-1.17, 1.32, 0.34);
  zGroup.add(tagGroup);

  tagGroup.userData.applyAnim = (animList, tRel) => {
    let repriceSpec = null;
    for (const a of animList || []) {
      if (a?.do === 'reprice') repriceSpec = a;
    }
    if (!repriceSpec || tRel < (repriceSpec.t ?? 0)) {
      tagCardPivot.rotation.set(0, 0, 0);
      tagFrontFace.visible = true;
      tagFlipFace.visible = false;
      return;
    }
    const newLabel = String(repriceSpec.to ?? '69¢');
    tagFlipFace.material = getTagMat(newLabel);
    tagFlipFace.userData.readable = `tag:price:${newLabel}`;

    const dt = tRel - (repriceSpec.t ?? 0);
    const dur = 0.22;
    const p = clamp(dt / dur, 0, 1);
    const angle = ease.outBack(p) * Math.PI;
    tagCardPivot.rotation.set(0, angle, 0);
    const flipped = Math.cos(angle) <= 0;
    tagFrontFace.visible = !flipped;
    tagFlipFace.visible = flipped;
  };

  // --- Shopping Carts (opts.carts or 2 defaults) ---
  const cartSpecs = Array.isArray(opts.carts)
    ? opts.carts
    : [{ at: 'aisle.cart1', fill: 0.45 }, { at: 'aisle.cart2', fill: 0.85 }];
  cartSpecs.forEach((cs, idx) => {
    const pos = resolveAnchor(cs.at, anchors, [0, 0, 0]);
    const cart = buildShoppingCart(
      cs.fill ?? 0,
      mats,
      rollBodyGeo,
      rollTopGeo,
      rollBodyMat,
      rollTopMat,
      trackGeo,
      `store:cart:${idx}`,
      disposables
    );
    cart.position.set(pos[0], pos[1], pos[2]);
    cart.rotation.y = cs.rotY ?? (idx % 2 === 0 ? 0.18 : -0.22);
    zGroup.add(cart);
  });

  // Subtle interior aisle dust
  const dustFx = emitter('dust', {
    count: 40,
    origin: [0, 1.8, 0],
    spread: [2.2, 2.2, 12.0],
    size: 0.012,
    color: 0xfff8e4,
    seed: 'store:aisleDust',
  });
  zGroup.add(dustFx.object);
  disposables.push(dustFx);

  parent.add(zGroup);
  return { shelfProp, signGroup, tagGroup, dustFx };
}

function create1970sCar(colorHex, mats, trackGeo, trackMat, seed, isDawn) {
  const g = new THREE.Group();
  const bodyPaint = painted({
    base: colorHex,
    variation: 0.35,
    pattern: 'plates',
    grime: 0.18,
    ink: 0,
    size: 512,
    seed,
    roughness: 0.45,
    metalness: 0.22,
  });
  const vinylMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c2622, roughness: 0.78 }));
  const glassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x263442, roughness: 0.25, metalness: 0.3 }));
  const headMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfff0be,
    emissive: 0xffd880,
    emissiveIntensity: isDawn ? 0.8 : 0.0,
    roughness: 0.3,
  }));

  // Long boxy 1973 American sedan body
  const lower = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.92, 0.66, 4.75, 2, 0.08)), bodyPaint));
  lower.position.set(0, 0.62, 0);

  const cabin = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.66, 0.56, 2.15, 2, 0.06)), vinylMat));
  cabin.position.set(0, 1.20, -0.22);

  const glass = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.68, 0.38, 1.88, 1, 0.04)), glassMat);
  glass.position.set(0, 1.18, -0.22);
  g.add(glass);

  for (const bz of [2.38, -2.38]) {
    const bumper = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.96, 0.16, 0.16, 1, 0.03)), mats.chromeMat));
    bumper.position.set(0, 0.40, bz);
  }
  const grille = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.28, 0.08)), mats.chromeMat);
  grille.position.set(0, 0.68, 2.36);
  g.add(grille);

  for (const lx of [-0.72, -0.54, 0.54, 0.72]) {
    const hl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 10)), headMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(lx, 0.68, 2.36);
    g.add(hl);
  }

  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14));
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-0.92, 1.45], [0.92, 1.45], [-0.92, -1.45], [0.92, -1.45]]) {
    const w = addSolid(g, new THREE.Mesh(wheelGeo, mats.rubberMat));
    w.position.set(wx, 0.34, wz);
  }
  return g;
}

function buildFrontZone(parent, time, mats, trackGeo, trackMat, disposables) {
  const fGroup = new THREE.Group();
  const cx = 80;
  const isDawn = time === 'dawn';

  // Parking lot asphalt (x: 56..104, z: -2..28)
  const lot = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(52, 34)), mats.asphalt);
  lot.rotation.x = -Math.PI / 2;
  lot.position.set(cx, 0, 12);
  lot.receiveShadow = true;
  fGroup.add(lot);

  // Flush concrete apron in front of store (y = 0.012 so running crowd feet don't clip)
  const apron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(26, 0.024, 3.6)), mats.concrete);
  apron.position.set(cx, 0.012, 0.5);
  apron.receiveShadow = true;
  fGroup.add(apron);

  // Painted parking stall lines & wheel stops
  const lineMat = mats.whiteTrimMat;
  const lineGeo = trackGeo(new THREE.BoxGeometry(0.10, 0.01, 4.8));
  for (const sx of [69.5, 72.2, 74.9, 85.1, 87.8, 90.5]) {
    for (const sz of [6.5, 14.5]) {
      const ln = new THREE.Mesh(lineGeo, lineMat);
      ln.position.set(sx, 0.006, sz);
      fGroup.add(ln);
    }
  }

  // Supermarket brick facade + interior window display room
  const backInterior = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22.0, 4.0, 0.2)), mats.plasterWall);
  backInterior.position.set(cx, 2.0, -5.2);
  const floorInterior = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(22.0, 4.4)), mats.tileFloor);
  floorInterior.rotation.x = -Math.PI / 2;
  floorInterior.position.set(cx, 0.02, -3.1);
  fGroup.add(backInterior, floorInterior);

  // Visible interior shelves behind the big storefront windows
  for (const ix of [cx - 6.0, cx + 6.0]) {
    const sh = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(5.2, 1.85, 0.55, 1, 0.02)), mats.shelfSteel);
    sh.position.set(ix, 0.925, -2.6);
    fGroup.add(sh);
    buildProductBlockShelf(fGroup, ix - 2.3, -2.8, -2.4, 1, mats, trackGeo, trackMat, `store:winShelf:${ix}`);
    for (const bx of [-1.8, -0.6, 0.6, 1.8]) {
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.34, 0.34)), bx % 1.2 === 0 ? mats.orangeMat : mats.goldMat);
      box.position.set(ix + bx, 1.55, -2.35);
      fGroup.add(box);
    }
  }
  const winFluor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16.0, 0.08, 0.3)), mats.fluorMat);
  winFluor.position.set(cx, 3.2, -2.4);
  fGroup.add(winFluor);

  // Brick facade piers, lower bulkhead & upper parapet wall
  for (const px of [cx - 10.8, cx - 2.3, cx + 2.3, cx + 10.8]) {
    const pw = Math.abs(px - cx) > 5 ? 2.4 : 1.0;
    const pier = addSolid(fGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(pw, 6.0, 0.5, 2, 0.02)), mats.brickFacade));
    pier.position.set(px, 3.0, -1.0);
  }
  const upperFacade = addSolid(fGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(24.0, 2.7, 0.6, 2, 0.02)), mats.brickFacade));
  upperFacade.position.set(cx, 4.65, -1.0);

  for (const bx of [cx - 6.2, cx + 6.2]) {
    const bulkhead = addSolid(fGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(6.8, 0.65, 0.45, 1, 0.02)), mats.brickFacade));
    bulkhead.position.set(bx, 0.325, -1.0);
  }

  // Storefront glass windows & double glass doors
  const glassMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xa8cce0,
    transparent: true,
    opacity: 0.24,
    roughness: 0.12,
    metalness: 0.2,
  }));
  for (const wx of [cx - 6.2, cx + 6.2]) {
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.6, 2.55)), glassMat);
    pane.position.set(wx, 1.92, -0.95);
    fGroup.add(pane);
  }
  // Double glass entrance doors at front.doors [80, 0, 0]
  const doorFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.5, 2.65, 0.14)), mats.chromeMat);
  doorFrame.position.set(cx, 1.325, -0.96);
  const doorGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.2, 2.45)), glassMat);
  doorGlass.position.set(cx, 1.26, -0.88);
  const doorMullion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.5, 0.18)), mats.chromeMat);
  doorMullion.position.set(cx, 1.26, -0.92);
  fGroup.add(doorFrame, doorGlass, doorMullion);

  for (const hx of [cx - 0.55, cx + 0.55]) {
    const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.9, 8)), mats.chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(hx, 1.05, -0.84);
    fGroup.add(bar);
  }

  // Canopy above doors
  const canopy = addSolid(fGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(18.5, 0.24, 1.6, 2, 0.02)), mats.whiteTrimMat));
  canopy.position.set(cx, 3.40, -0.2);

  // Orange "SUPER MARKET" sign
  const smTex = trackMat(makeSignTexture({
    width: 1024,
    height: 192,
    bg: '#e8621c',
    border: '#fbf0d8',
    borderWidth: 14,
    lines: [{ text: 'SUPER MARKET', px: 102, y: 98, color: '#fbf7ee', stroke: '#4a1d08', strokePx: 6 }],
  }));
  const smMat = trackMat(new THREE.MeshStandardMaterial({
    map: smTex,
    emissive: 0xd95414,
    emissiveMap: smTex,
    emissiveIntensity: isDawn ? 0.35 : 0.1,
    roughness: 0.45,
  }));
  const smBack = addSolid(fGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(9.4, 1.65, 0.24, 2, 0.02)), mats.steelDark));
  smBack.position.set(cx, 4.65, -0.68);
  const smFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(9.2, 1.55)), smMat);
  smFace.position.set(cx, 4.65, -0.55);
  smFace.userData.readable = 'sign:supermarket:SUPER MARKET';
  fGroup.add(smFace);

  // Side building wings / lot perimeter walls so other zones never show
  const roofCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24.4, 0.3, 9.0)), mats.concrete);
  roofCap.position.set(cx, 6.05, -5.0);
  fGroup.add(roofCap);
  for (const sx of [cx - 12.0, cx + 12.0]) {
    const sideWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 5.8, 8.6)), mats.brickFacade);
    sideWall.position.set(sx, 2.9, -5.0);
    fGroup.add(sideWall);
  }
  for (const hx of [cx - 23.0, cx + 23.0]) {
    const hedge = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.9, 2.2, 34, 2, 0.1)), mats.avocadoMat);
    hedge.position.set(hx, 1.1, 12);
    fGroup.add(hedge);
  }

  // 3 parked 70s cars (clear of central crowd corridor x=75..85)
  const carSpecs = [
    { pos: [72.2, 0, 6.5], rotY: -0.35, color: '#c9962c', seed: 'store:car1' },
    { pos: [87.8, 0, 7.0], rotY: 0.35, color: '#5f7236', seed: 'store:car2' },
    { pos: [72.5, 0, 14.5], rotY: -0.35, color: '#b84a27', seed: 'store:car3' },
  ];
  for (const c of carSpecs) {
    const car = create1970sCar(c.color, mats, trackGeo, trackMat, c.seed, isDawn);
    car.position.set(c.pos[0], c.pos[1], c.pos[2]);
    car.rotation.y = c.rotY;
    fGroup.add(car);
  }

  // Parking lot light poles
  const lampBulbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe4a0, toneMapped: false }));
  for (const [lx, lz] of [[74.8, 2.5], [85.2, 11.0]]) {
    const pole = addSolid(fGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 10)), mats.steelDark));
    pole.position.set(lx, 3.1, lz);
    const arm = addSolid(fGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.10, 0.14)), mats.steelDark));
    arm.position.set(lx + (lx < cx ? 0.65 : -0.65), 6.15, lz);
    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.14, 0.28)), mats.steelDark);
    head.position.set(lx + (lx < cx ? 1.2 : -1.2), 6.12, lz);
    const lens = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.45, 0.22)), lampBulbMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(lx + (lx < cx ? 1.2 : -1.2), 6.04, lz);
    fGroup.add(head, lens);

    if (isDawn) {
      const pt = new THREE.PointLight(0xffb868, 18, 24, 1.5);
      pt.position.set(lx + (lx < cx ? 1.2 : -1.2), 5.6, lz);
      fGroup.add(pt);
    }
  }

  // Dawn sky backdrop dome around front zone when time === 'dawn'
  if (isDawn) {
    const dawnSkyGeo = trackGeo(new THREE.SphereGeometry(56, 24, 14));
    const dawnSkyMat = trackMat(new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0x3a3868) },
        uMid: { value: new THREE.Color(0xc9646e) },
        uHorizon: { value: new THREE.Color(0xff9c5a) },
      },
      vertexShader: `
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        varying vec3 vLocalPos;
        void main() {
          float h = clamp(normalize(vLocalPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.18, h));
          col = mix(col, uTop, smoothstep(0.18, 0.55, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }));
    const dawnSky = new THREE.Mesh(dawnSkyGeo, dawnSkyMat);
    dawnSky.position.set(cx, 0, 4);
    fGroup.add(dawnSky);
  }

  parent.add(fGroup);
}

function buildFactoryZone(parent, mats, rollAssets, trackGeo, trackMat, disposables) {
  const mGroup = new THREE.Group();
  const cx = -80;

  // Pale green concrete floor (28 m x 18 m)
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(28.0, 18.0)), mats.factoryFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0, 0);
  floor.receiveShadow = true;
  mGroup.add(floor);

  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(28.0, 18.0)), mats.factoryWall);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(cx, 7.2, 0);
  mGroup.add(ceiling);

  // Factory walls
  const backW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(28.0, 7.2, 0.3)), mats.factoryWall);
  backW.position.set(cx, 3.6, -9.0);
  const frontW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(28.0, 7.2, 0.3)), mats.factoryWall);
  frontW.position.set(cx, 3.6, 9.0);
  const leftW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 7.2, 18.0)), mats.factoryWall);
  leftW.position.set(cx - 14.0, 3.6, 0);
  const rightW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 7.2, 18.0)), mats.factoryWall);
  rightW.position.set(cx + 14.0, 3.6, 0);
  mGroup.add(backW, frontW, leftW, rightW);

  // Steel I-beam columns & roof trusses
  const colGeo = trackGeo(new THREE.BoxGeometry(0.28, 7.2, 0.32));
  for (let kx = cx - 12; kx <= cx + 12; kx += 4.8) {
    const col = new THREE.Mesh(colGeo, mats.steelDark);
    col.position.set(kx, 3.6, -8.75);
    mGroup.add(col);
    const truss = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.42, 18.0)), mats.steelDark);
    truss.position.set(kx, 6.75, 0);
    mGroup.add(truss);
  }

  // High clerestory windows along back wall (y = 4.4..6.2)
  const winPaneMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xdcf0ff, toneMapped: false }));
  for (let wx = cx - 10; wx <= cx + 10; wx += 4.0) {
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 1.85, 0.08)), mats.steelDark);
    frame.position.set(wx, 5.25, -8.82);
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.96, 1.62)), winPaneMat);
    pane.position.set(wx, 5.25, -8.76);
    mGroup.add(frame, pane);
  }

  // 20 m long Conveyor ("line") at z = -0.8, y = 0.95
  const beltZ = -0.8;
  const lineGroup = new THREE.Group();
  const bed = addSolid(lineGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(CONVEYOR_LEN, 0.16, 0.96, 1, 0.02)), mats.steelDark));
  bed.position.set(cx, 0.87, beltZ);

  const beltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.78 }));
  const beltTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(CONVEYOR_LEN - 0.1, 0.03, 0.80)), beltMat);
  beltTop.position.set(cx, 0.955, beltZ);
  beltTop.receiveShadow = true;
  lineGroup.add(beltTop);

  for (const rz of [beltZ - 0.44, beltZ + 0.44]) {
    const guard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(CONVEYOR_LEN, 0.08, 0.03)), mats.goldMat);
    guard.position.set(cx, 1.00, rz);
    lineGroup.add(guard);
  }

  const legGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.82, 8));
  for (let lx = cx - 9.5; lx <= cx + 9.5; lx += 2.375) {
    for (const lz of [beltZ - 0.38, beltZ + 0.38]) {
      const leg = addSolid(lineGroup, new THREE.Mesh(legGeo, mats.steelDark));
      leg.position.set(lx, 0.41, lz);
    }
  }

  // Converting/cutter machine arch over the left half of the line
  const arch = addSolid(lineGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.6, 2.1, 1.6, 2, 0.04)), mats.avocadoMat));
  arch.position.set(cx - 5.5, 1.85, beltZ);
  const archControl = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.55, 0.7, 0.35, 1, 0.02)), mats.orangeMat);
  archControl.position.set(cx - 5.5, 1.55, beltZ + 0.92);
  lineGroup.add(archControl);

  // Overhead gantry + "MILL NO. 2" sign
  for (const gx of [cx - 2.0, cx + 2.0]) {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 8)), mats.steelDark);
    post.position.set(gx, 1.8, beltZ - 0.55);
    lineGroup.add(post);
  }
  const millTex = trackMat(makeSignTexture({
    width: 1024,
    height: 256,
    bg: '#f2ead6',
    border: '#24384a',
    borderWidth: 18,
    lines: [{ text: 'MILL NO. 2', px: 112, y: 130, color: '#24384a' }],
  }));
  const millBack = addSolid(lineGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.55, 0.98, 0.14, 2, 0.02)), mats.steelDark));
  millBack.position.set(cx, 3.3, beltZ - 0.55);
  const millFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.40, 0.88)),
    trackMat(new THREE.MeshStandardMaterial({ map: millTex, roughness: 0.55 }))
  );
  millFace.position.set(cx, 3.3, beltZ - 0.47);
  millFace.userData.readable = 'sign:mill:MILL NO. 2';
  lineGroup.add(millFace);

  // Streaming white toilet paper rolls on the 20 m belt (2 rows x 46 = 92 rolls)
  const { rollBodyGeo, rollTopGeo, rollBodyMat, rollTopMat } = rollAssets;
  const lineRollCount = 92;
  const lineRollBody = new THREE.InstancedMesh(rollBodyGeo, rollBodyMat, lineRollCount);
  const lineRollTop = new THREE.InstancedMesh(rollTopGeo, rollTopMat, lineRollCount);
  disposables.push(lineRollBody, lineRollTop);
  lineRollBody.castShadow = true;
  lineRollBody.frustumCulled = false;
  lineRollTop.frustumCulled = false;

  const whiteCol = new THREE.Color(0xfaf7ef);
  for (let i = 0; i < lineRollCount; i++) {
    lineRollBody.setColorAt(i, whiteCol);
  }
  if (lineRollBody.instanceColor) lineRollBody.instanceColor.needsUpdate = true;
  lineGroup.add(lineRollBody, lineRollTop);

  const lineDummy = new THREE.Object3D();
  function updateConveyor(tSec) {
    const halfCount = lineRollCount / 2;
    const travel = tSec * CONVEYOR_SPEED;
    for (let i = 0; i < lineRollCount; i++) {
      const row = i % 2;
      const idxInRow = Math.floor(i / 2);
      const u = ((idxInRow / halfCount) + (travel / CONVEYOR_LEN)) % 1.0;
      const rx = (cx - CONVEYOR_LEN * 0.5) + u * CONVEYOR_LEN;
      const rz = beltZ + (row === 0 ? -0.18 : 0.18);
      lineDummy.position.set(rx, 0.97 + ROLL_HEIGHT * 0.5, rz);
      lineDummy.rotation.set(0, 0, 0);
      lineDummy.scale.setScalar(1);
      lineDummy.updateMatrix();
      lineRollBody.setMatrixAt(i, lineDummy.matrix);
      lineRollTop.setMatrixAt(i, lineDummy.matrix);
    }
    lineRollBody.instanceMatrix.needsUpdate = true;
    lineRollTop.instanceMatrix.needsUpdate = true;
  }
  updateConveyor(0);

  // Pallets of wrapped rolls (clear of camera-to-line LoS)
  const packMatCream = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.62 }));
  const packMatMint = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2e6d0, roughness: 0.62 }));
  const packMatPink = trackMat(new THREE.MeshStandardMaterial({ color: 0xf2c8d4, roughness: 0.62 }));
  const packMats = [packMatCream, packMatMint, packMatPink];
  const palletGeo = trackGeo(new RoundedBoxGeometry(1.4, 0.14, 1.1, 1, 0.02));
  const bundleGeo = trackGeo(new RoundedBoxGeometry(0.62, 0.42, 0.48, 2, 0.03));

  for (const [px, pz, tiers, pIdx] of [
    [cx - 7.0, 3.6, 3, 0],
    [cx + 8.5, 3.8, 3, 1],
    [cx - 6.5, -5.2, 4, 2],
    [cx - 0.5, -5.4, 3, 0],
    [cx + 6.0, -5.2, 4, 1],
  ]) {
    const pal = addSolid(mGroup, new THREE.Mesh(palletGeo, mats.woodPallet));
    pal.position.set(px, 0.07, pz);
    for (let ty = 0; ty < tiers; ty++) {
      for (const ox of [-0.33, 0.33]) {
        for (const oz of [-0.26, 0.26]) {
          const b = addSolid(mGroup, new THREE.Mesh(bundleGeo, packMats[(pIdx + ty) % packMats.length]));
          b.position.set(px + ox, 0.35 + ty * 0.43, pz + oz);
        }
      }
    }
  }

  // Subtle factory dust motes
  const factoryDust = emitter('dust', {
    count: 45,
    origin: [cx, 2.4, -2.0],
    spread: [16.0, 3.6, 8.0],
    size: 0.015,
    color: 0xeaf4ff,
    seed: 'store:factoryDust',
  });
  mGroup.add(factoryDust.object);
  disposables.push(factoryDust);

  mGroup.add(lineGroup);
  parent.add(mGroup);
  return { lineGroup, updateConveyor, factoryDust };
}

export function buildStore(opts = {}, ctx = {}) {
  const time = opts.time || 'day';
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  const anchors = {
    'aisle.centre': [0, 0, 0],
    'aisle.end': [0, 0, 6.5],
    'aisle.shelfL': [-1.20, 1.00, 0],
    'aisle.shelfR': [1.20, 1.00, 0],
    'aisle.lastroll': [...LAST_ROLL_POS],
    'aisle.cart1': [-0.55, 0, 1.8],
    'aisle.cart2': [0.55, 0, -2.2],
    'aisle.top': [0, 12, 0],
    'front.doors': [80, 0, 0],
    'front.lot': [80, 0, 12],
    'front.centre': [80, 0, 6],
    'factory.line': [-80, 0.95, -0.8],
    'factory.centre': [-80, 0, 3.0],
  };

  const mats = createMaterials(trackMat);

  // Shared instanced toilet-paper roll geometry & materials
  const rollBodyGeo = trackGeo(new THREE.CylinderGeometry(ROLL_RADIUS, ROLL_RADIUS, ROLL_HEIGHT, 12, 1, true));
  const rollTopGeo = trackGeo(new THREE.CylinderGeometry(ROLL_RADIUS * 0.99, ROLL_RADIUS * 0.99, 0.004, 12));
  rollTopGeo.translate(0, ROLL_HEIGHT * 0.5, 0);
  const rollTopTex = trackMat(makeRollTopTexture());
  const rollBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68 }));
  const rollTopMat = trackMat(new THREE.MeshStandardMaterial({ map: rollTopTex, roughness: 0.75 }));
  const rollAssets = { rollBodyGeo, rollTopGeo, rollBodyMat, rollTopMat };

  const { shelfProp, signGroup, tagGroup, dustFx } = buildAisleZone(
    group,
    opts,
    anchors,
    mats,
    rollAssets,
    trackGeo,
    trackMat,
    disposables
  );
  buildFrontZone(group, time, mats, trackGeo, trackMat, disposables);
  const { lineGroup, updateConveyor, factoryDust } = buildFactoryZone(
    group,
    mats,
    rollAssets,
    trackGeo,
    trackMat,
    disposables
  );

  const crowd = opts.crowd ? createCrowd(opts.crowd, { anchors }) : null;
  if (crowd) {
    group.add(crowd.group);
    disposables.push(crowd);
  }

  const props = {
    shelf: shelfProp,
    sign: signGroup,
    tag: tagGroup,
    line: lineGroup,
  };
  if (crowd) props.crowd = crowd.group;

  let lastGlobalFrame = 0;
  let shotOffsetFrames = 0;

  function applyProps(propSpecs, tRel, fps = 30) {
    const fRate = fps || 30;
    const shotOffsetSec = lastGlobalFrame / fRate - tRel;
    shotOffsetFrames = Math.round(shotOffsetSec * fRate);

    const animated = new Set();
    for (const ps of propSpecs || []) {
      if (ps.id === 'crowd' && crowd) {
        crowd.applyAnim(ps.anim, tRel);
        animated.add('crowd');
      } else {
        const target = props[ps.id];
        if (target?.userData?.applyAnim) {
          target.userData.applyAnim(ps.anim, tRel, fRate);
          animated.add(ps.id);
        }
      }
    }

    if (!animated.has('shelf')) shelfProp.userData.applyAnim([], tRel, fRate);
    if (!animated.has('sign')) signGroup.userData.applyAnim([], tRel, fRate);
    if (!animated.has('tag')) tagGroup.userData.applyAnim([], tRel, fRate);
    if (crowd && !animated.has('crowd')) crowd.applyAnim([], tRel);
  }

  function update(tSec, frame) {
    const f = typeof frame === 'number' ? frame : Math.round(tSec * 30);
    lastGlobalFrame = f;
    updateConveyor(tSec);
    dustFx.update(f);
    factoryDust.update(f);
    if (crowd) crowd.update(Math.max(0, f - shotOffsetFrames));
  }

  return {
    group,
    anchors,
    props,
    applyProps,
    update,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
