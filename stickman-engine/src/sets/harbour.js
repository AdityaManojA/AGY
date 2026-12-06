import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted, inkContour } from '../materials/painted.js';
import { emitter } from '../fx/particles.js';
import { clamp, ease } from '../core/time.js';
import { makeSignTexture, makePlimsollTexture } from './sign.js';

function addProp(group, mesh, track) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  track.push(mesh);
  return mesh;
}

export function buildHarbour(opts = {}, ctx = {}) {
  const shipState = opts.ship || 'afloat';
  const markMode = opts.mark || 'none';
  const group = new THREE.Group();
  const disposables = [];
  const propsList = [];

  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  // --- 1. SEA (mid blue #3d6fae with painted variation, deterministic 3-sine wave) ---
  const seaMat = painted({
    base: '#3d6fae',
    variation: 0.65,
    pattern: 'water',
    grime: 0.08,
    ink: 0,
    size: 1024,
    seed: 'harbour:sea',
    roughness: 0.58,
    metalness: 0.12,
    repeat: [8, 8],
  });
  const seaGeo = trackGeo(new THREE.PlaneGeometry(160, 160, 80, 80));
  seaGeo.rotateX(-Math.PI / 2);
  const seaBasePos = Float32Array.from(seaGeo.attributes.position.array);
  const seaMesh = new THREE.Mesh(seaGeo, seaMat);
  seaMesh.position.set(5, 0, -25);
  seaMesh.receiveShadow = true;
  group.add(seaMesh);

  // --- 2. DOCK (14 m long, orange-brown #b9652e to #d98a45, beveled) ---
  const dockMat = painted({
    base: '#c9783a',
    variation: 0.6,
    pattern: 'planks',
    grime: 0.5,
    ink: 0.12,
    size: 1024,
    seed: 'harbour:dock',
    roughness: 0.78,
    repeat: [4, 2],
  });
  const dockEdgeMat = painted({
    base: '#a85a26',
    variation: 0.5,
    pattern: 'planks',
    grime: 0.65,
    ink: 0.1,
    size: 512,
    seed: 'harbour:dockEdge',
    roughness: 0.85,
  });
  const dockStoneMat = painted({
    base: '#7a6f68',
    variation: 0.5,
    pattern: 'cobbles',
    grime: 0.55,
    ink: 0,
    size: 512,
    seed: 'harbour:stone',
    roughness: 0.88,
  });

  const dockGroup = new THREE.Group();
  const dockDeckGeo = trackGeo(new RoundedBoxGeometry(14.2, 0.36, 5.6, 3, 0.05));
  const dockDeck = new THREE.Mesh(dockDeckGeo, dockMat);
  dockDeck.position.set(0, 0.94, 3.3);
  dockDeck.receiveShadow = true;
  dockDeck.castShadow = true;
  dockGroup.add(dockDeck);

  // Quay wall under dock
  const quayGeo = trackGeo(new RoundedBoxGeometry(14.0, 2.0, 5.2, 2, 0.04));
  const quay = new THREE.Mesh(quayGeo, dockStoneMat);
  quay.position.set(0, -0.1, 3.4);
  quay.receiveShadow = true;
  quay.castShadow = true;
  dockGroup.add(quay);

  // Timber pilings along the dock front
  const pilingGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 2.7, 10));
  for (let i = 0; i < 8; i++) {
    const px = -6.3 + i * 1.8;
    const piling = new THREE.Mesh(pilingGeo, dockEdgeMat);
    piling.position.set(px, 0.05, 0.45);
    piling.castShadow = true;
    piling.receiveShadow = true;
    dockGroup.add(piling);
  }
  group.add(dockGroup);

  // --- 3. HARBOUR OFFICE FACADE + SIGN ---
  const brickMat = painted({
    base: '#c86234',
    variation: 0.6,
    pattern: 'bricks',
    grime: 0.45,
    ink: 0,
    size: 1024,
    seed: 'harbour:brick',
    roughness: 0.82,
    repeat: [3, 2],
  });
  const plasterMat = painted({
    base: '#ead8b8',
    variation: 0.5,
    pattern: 'plaster',
    grime: 0.35,
    ink: 0,
    size: 512,
    seed: 'harbour:plaster',
    roughness: 0.85,
  });
  const slateMat = painted({
    base: '#33415c',
    variation: 0.45,
    pattern: 'plates',
    grime: 0.3,
    ink: 0,
    size: 512,
    seed: 'harbour:slate',
    roughness: 0.72,
  });
  const darkWoodMat = painted({
    base: '#472c1d',
    variation: 0.4,
    pattern: 'planks',
    grime: 0.4,
    ink: 0,
    size: 512,
    seed: 'harbour:darkwood',
    roughness: 0.75,
  });

  const officeGroup = new THREE.Group();
  const officeBodyGeo = trackGeo(new RoundedBoxGeometry(13.6, 5.2, 4.2, 2, 0.05));
  const officeBody = new THREE.Mesh(officeBodyGeo, brickMat);
  officeBody.position.set(0, 3.6, 8.2);
  officeBody.castShadow = true;
  officeBody.receiveShadow = true;
  officeGroup.add(officeBody);

  // Upper plaster frieze
  const friezeGeo = trackGeo(new RoundedBoxGeometry(13.8, 1.3, 4.35, 2, 0.04));
  const frieze = new THREE.Mesh(friezeGeo, plasterMat);
  frieze.position.set(0, 5.7, 8.2);
  frieze.castShadow = true;
  frieze.receiveShadow = true;
  officeGroup.add(frieze);

  // Slate pitched roof
  const roofGeo = trackGeo(new THREE.ConeGeometry(9.8, 2.4, 4));
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, slateMat);
  roof.scale.set(1.15, 1, 0.55);
  roof.position.set(0, 7.5, 8.2);
  roof.castShadow = true;
  officeGroup.add(roof);

  // Office door & arched windows (emissive warm glow inside)
  const doorGeo = trackGeo(new RoundedBoxGeometry(1.3, 2.4, 0.16, 2, 0.03));
  const door = new THREE.Mesh(doorGeo, darkWoodMat);
  door.position.set(-2.6, 2.3, 6.08);
  officeGroup.add(door);

  const winGlowMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffdca0,
    emissive: 0xffb85c,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  }));
  const winGeo = trackGeo(new RoundedBoxGeometry(1.1, 1.5, 0.14, 2, 0.03));
  for (const wx of [0.2, 2.6, 4.8]) {
    const win = new THREE.Mesh(winGeo, winGlowMat);
    win.position.set(wx, 2.75, 6.08);
    officeGroup.add(win);
  }

  // Readable Sign: "HARBOUR MUTUAL" / "CLAIMS PAID DAILY"
  const signTex = trackMat(makeSignTexture({
    width: 1024,
    height: 256,
    bg: '#f4e8c1',
    border: '#3b2416',
    borderWidth: 14,
    lines: [
      { text: 'HARBOUR MUTUAL', px: 84, y: 82, color: '#1b1410' },
      { text: 'CLAIMS PAID DAILY', px: 64, y: 176, color: '#b53424' },
    ],
  }));
  const signFrameGeo = trackGeo(new RoundedBoxGeometry(5.5, 1.45, 0.16, 2, 0.03));
  const signFrame = new THREE.Mesh(signFrameGeo, darkWoodMat);
  signFrame.position.set(0.5, 4.55, 6.05);
  officeGroup.add(signFrame);

  const signFaceGeo = trackGeo(new THREE.PlaneGeometry(5.2, 1.28));
  const signFaceMat = trackMat(new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.65,
  }));
  const signFace = new THREE.Mesh(signFaceGeo, signFaceMat);
  signFace.position.set(0.5, 4.55, 5.96);
  signFace.rotation.y = Math.PI;
  officeGroup.add(signFace);

  group.add(officeGroup);

  // --- 4. DOCK PROPS (36+ distinct props) ---
  const ironMat = painted({
    base: '#2e3440',
    variation: 0.4,
    pattern: 'plates',
    grime: 0.5,
    ink: 0,
    size: 512,
    seed: 'harbour:iron',
    roughness: 0.6,
    metalness: 0.28,
  });
  const ropeMat = painted({
    base: '#d9b578',
    variation: 0.5,
    pattern: 'planks',
    grime: 0.4,
    ink: 0,
    size: 512,
    seed: 'harbour:rope',
    roughness: 0.88,
  });
  const barrelMat = painted({
    base: '#9c562b',
    variation: 0.55,
    pattern: 'planks',
    grime: 0.5,
    ink: 0.1,
    size: 512,
    seed: 'harbour:barrel',
    roughness: 0.78,
  });
  const crateMat = painted({
    base: '#d9934e',
    variation: 0.6,
    pattern: 'planks',
    grime: 0.45,
    ink: 0.2,
    size: 512,
    seed: 'harbour:crate',
    roughness: 0.76,
  });
  const buoyMat = painted({
    base: '#d93c28',
    variation: 0.4,
    pattern: 'none',
    grime: 0.2,
    ink: 0,
    size: 512,
    seed: 'harbour:buoy',
    roughness: 0.6,
  });

  // 5 Mooring bollards
  const bollardGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.52, 10));
  const bollardCapGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 10));
  for (const bx of [-5.8, -2.9, 0.0, 2.9, 5.8]) {
    const bGroup = new THREE.Group();
    const stem = new THREE.Mesh(bollardGeo, ironMat);
    stem.position.y = 0.26;
    const cap = new THREE.Mesh(bollardCapGeo, ironMat);
    cap.position.y = 0.52;
    bGroup.add(stem, cap);
    bGroup.position.set(bx, 1.12, 0.85);
    addProp(group, bGroup, propsList);
  }

  // 4 Coiled ropes
  const ropeGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.06, 8, 18));
  ropeGeo.rotateX(Math.PI / 2);
  for (const [rx, rz] of [[-5.3, 1.35], [-2.4, 1.2], [2.4, 1.3], [5.3, 1.15]]) {
    const rGroup = new THREE.Group();
    for (let layer = 0; layer < 2; layer++) {
      const coil = new THREE.Mesh(ropeGeo, ropeMat);
      coil.position.y = 0.06 + layer * 0.09;
      coil.scale.setScalar(1 - layer * 0.18);
      rGroup.add(coil);
    }
    rGroup.position.set(rx, 1.12, rz);
    addProp(group, rGroup, propsList);
  }

  // 5 Wooden barrels
  const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.24, 0.72, 12));
  for (const [bx, bz] of [[-4.4, 2.8], [-4.0, 3.4], [-3.6, 2.9], [4.2, 2.6], [4.7, 3.1]]) {
    const barrel = new THREE.Mesh(barrelGeo, barrelMat);
    barrel.position.set(bx, 1.48, bz);
    addProp(group, barrel, propsList);
  }

  // 6 Dock crates (hero crates with inkContour)
  const dockCrateGeo = trackGeo(new RoundedBoxGeometry(0.68, 0.68, 0.68, 2, 0.04));
  const cratePositions = [
    [-3.1, 1.46, 3.8],
    [-2.35, 1.46, 3.9],
    [-2.72, 2.14, 3.85],
    [3.3, 1.46, 3.9],
    [4.05, 1.46, 4.0],
    [3.65, 2.14, 3.95],
  ];
  for (const [cx, cy, cz] of cratePositions) {
    const cGroup = new THREE.Group();
    const crate = new THREE.Mesh(dockCrateGeo, crateMat);
    crate.castShadow = true;
    crate.receiveShadow = true;
    const outline = inkContour(dockCrateGeo, 0.018);
    cGroup.add(crate, outline);
    cGroup.position.set(cx, cy, cz);
    group.add(cGroup);
    propsList.push(cGroup);
  }

  // 1 Harbour crane arm
  const craneGroup = new THREE.Group();
  const craneBaseGeo = trackGeo(new RoundedBoxGeometry(0.9, 0.6, 0.9, 2, 0.04));
  const craneMastGeo = trackGeo(new RoundedBoxGeometry(0.32, 3.6, 0.32, 2, 0.03));
  const craneJibGeo = trackGeo(new RoundedBoxGeometry(0.22, 3.4, 0.22, 2, 0.03));
  const craneBase = new THREE.Mesh(craneBaseGeo, ironMat);
  craneBase.position.y = 0.3;
  const craneMast = new THREE.Mesh(craneMastGeo, darkWoodMat);
  craneMast.position.y = 2.1;
  const craneJib = new THREE.Mesh(craneJibGeo, darkWoodMat);
  craneJib.position.set(0.9, 3.8, -0.7);
  craneJib.rotation.set(-0.65, 0, -0.45);
  craneGroup.add(craneBase, craneMast, craneJib);
  craneGroup.position.set(-5.2, 1.12, 2.1);
  addProp(group, craneGroup, propsList);

  // 3 Victorian lamp posts (emissive lanterns for bloom)
  const lampPostGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 2.9, 8));
  const lanternGeo = trackGeo(new RoundedBoxGeometry(0.32, 0.42, 0.32, 2, 0.04));
  const lanternMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffe9a3,
    emissive: 0xffc857,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  }));
  for (const lx of [-5.6, 0.0, 5.6]) {
    const lGroup = new THREE.Group();
    const post = new THREE.Mesh(lampPostGeo, ironMat);
    post.position.y = 1.45;
    const lantern = new THREE.Mesh(lanternGeo, lanternMat);
    lantern.position.y = 3.05;
    lGroup.add(post, lantern);
    lGroup.position.set(lx, 1.12, 4.9);
    addProp(group, lGroup, propsList);
  }

  // 1 Gangway plank
  const gangwayGeo = trackGeo(new RoundedBoxGeometry(1.1, 0.1, 2.8, 2, 0.02));
  const gangway = new THREE.Mesh(gangwayGeo, dockEdgeMat);
  gangway.position.set(1.5, 1.18, -0.6);
  gangway.rotation.x = 0.08;
  addProp(group, gangway, propsList);

  // 3 Water puddles on the dock
  const puddleGeo = trackGeo(new THREE.CircleGeometry(0.55, 16));
  puddleGeo.rotateX(-Math.PI / 2);
  const puddleMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x4a7ab5,
    roughness: 0.14,
    metalness: 0.25,
  }));
  for (const [px, pz, s] of [[-1.2, 2.2, 1.0], [1.9, 3.2, 0.85], [4.6, 1.7, 0.75]]) {
    const p = new THREE.Mesh(puddleGeo, puddleMat);
    p.position.set(px, 1.125, pz);
    p.scale.set(s * 1.3, 1, s * 0.9);
    group.add(p);
    propsList.push(p);
  }

  // 4 Perched gulls on bollards
  const gullBodyGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 8));
  const gullBeakGeo = trackGeo(new THREE.ConeGeometry(0.03, 0.1, 6));
  gullBeakGeo.rotateX(Math.PI / 2);
  const gullMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf6f7f9, roughness: 0.7 }));
  const beakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4b942, roughness: 0.5 }));
  for (const gx of [-5.8, -2.9, 2.9, 5.8]) {
    const gGroup = new THREE.Group();
    const body = new THREE.Mesh(gullBodyGeo, gullMat);
    body.scale.set(0.85, 0.9, 1.35);
    const beak = new THREE.Mesh(gullBeakGeo, beakMat);
    beak.position.set(0, 0.02, 0.16);
    gGroup.add(body, beak);
    gGroup.position.set(gx, 1.76, 0.85);
    addProp(group, gGroup, propsList);
  }

  // 2 Life buoys
  const buoyGeo = trackGeo(new THREE.TorusGeometry(0.26, 0.075, 8, 16));
  for (const bx of [-1.4, 1.8]) {
    const buoy = new THREE.Mesh(buoyGeo, buoyMat);
    buoy.position.set(bx, 1.85, 5.95);
    addProp(group, buoy, propsList);
  }

  // 2 Wooden benches / handcart
  const benchGeo = trackGeo(new RoundedBoxGeometry(1.4, 0.12, 0.45, 2, 0.02));
  for (const bx of [-1.2, 2.8]) {
    const bench = new THREE.Mesh(benchGeo, darkWoodMat);
    bench.position.set(bx, 1.5, 5.4);
    addProp(group, bench, propsList);
  }

  // --- 5. S.S. MARIGOLD (prop id: "ship") ---
  const hullMat = painted({
    base: '#d45c2a',
    variation: 0.65,
    pattern: 'plates',
    grime: 0.55,
    ink: 0,
    size: 1024,
    seed: 'harbour:hull',
    roughness: 0.68,
    metalness: 0.18,
    repeat: [3, 1],
  });
  const upperHullMat = painted({
    base: '#1b2b26',
    variation: 0.5,
    pattern: 'plates',
    grime: 0.5,
    ink: 0,
    size: 512,
    seed: 'harbour:upperhull',
    roughness: 0.65,
    metalness: 0.2,
    repeat: [3, 1],
  });
  const rustMat = painted({
    base: '#9c4322',
    variation: 0.7,
    pattern: 'rust',
    grime: 0.6,
    ink: 0,
    size: 512,
    seed: 'harbour:rust',
    roughness: 0.88,
  });
  const funnelCreamMat = painted({
    base: '#efe6cf',
    variation: 0.45,
    pattern: 'plates',
    grime: 0.4,
    ink: 0,
    size: 512,
    seed: 'harbour:funnel',
    roughness: 0.7,
  });
  const funnelBandMat = painted({
    base: '#c83728',
    variation: 0.4,
    pattern: 'none',
    grime: 0.25,
    ink: 0,
    size: 512,
    seed: 'harbour:funnelband',
    roughness: 0.68,
  });

  // Pivot at bow (+8 in local ship space -> world x = 9.5, z = -3.8)
  const shipPivot = new THREE.Group();
  shipPivot.position.set(9.5, 0, -3.8);
  const shipBody = new THREE.Group();
  shipBody.position.set(-8.0, 0, 0); // ship center at world x = 1.5
  shipPivot.add(shipBody);

  // Lower hull (orange-red #c8502a)
  const lowerHullGeo = trackGeo(new RoundedBoxGeometry(15.6, 1.7, 3.4, 3, 0.18));
  const lowerHull = new THREE.Mesh(lowerHullGeo, hullMat);
  lowerHull.position.set(0, 0.35, 0);
  lowerHull.castShadow = true;
  lowerHull.receiveShadow = true;
  shipBody.add(lowerHull);

  // Upper hull band (black-green #1b2b26)
  const upperHullGeo = trackGeo(new RoundedBoxGeometry(15.8, 0.65, 3.5, 3, 0.1));
  const upperHull = new THREE.Mesh(upperHullGeo, upperHullMat);
  upperHull.position.set(0, 1.35, 0);
  upperHull.castShadow = true;
  upperHull.receiveShadow = true;
  shipBody.add(upperHull);

  // Bow prow wedge
  const bowGeo = trackGeo(new THREE.ConeGeometry(1.75, 2.8, 4));
  bowGeo.rotateZ(-Math.PI / 2);
  bowGeo.rotateX(Math.PI / 4);
  const bow = new THREE.Mesh(bowGeo, upperHullMat);
  bow.scale.set(1, 0.85, 0.95);
  bow.position.set(8.3, 0.85, 0);
  bow.castShadow = true;
  shipBody.add(bow);

  // Rust patches on hull side
  const rustGeo = trackGeo(new RoundedBoxGeometry(1.8, 0.65, 0.08, 2, 0.02));
  for (const [rx, ry] of [[-3.5, 0.6], [1.2, 0.5], [4.2, 0.8]]) {
    const rPatch = new THREE.Mesh(rustGeo, rustMat);
    rPatch.position.set(rx, ry, 1.72);
    shipBody.add(rPatch);
  }

  // Planked deck
  const shipDeckGeo = trackGeo(new RoundedBoxGeometry(14.8, 0.18, 3.1, 2, 0.03));
  const shipDeck = new THREE.Mesh(shipDeckGeo, dockMat);
  shipDeck.position.set(0, 1.65, 0);
  shipDeck.receiveShadow = true;
  shipBody.add(shipDeck);

  // Deckhouse / bridge
  const cabinGeo = trackGeo(new RoundedBoxGeometry(3.8, 1.5, 2.3, 2, 0.06));
  const cabin = new THREE.Mesh(cabinGeo, plasterMat);
  cabin.position.set(-1.2, 2.45, 0);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  shipBody.add(cabin);

  // Tall 5 m funnel (cream with red band)
  const funnelGroup = new THREE.Group();
  const funnelGeo = trackGeo(new THREE.CylinderGeometry(0.55, 0.68, 5.0, 18));
  const funnel = new THREE.Mesh(funnelGeo, funnelCreamMat);
  funnel.position.y = 2.5;
  funnel.castShadow = true;
  const bandGeo = trackGeo(new THREE.CylinderGeometry(0.58, 0.60, 0.9, 18));
  const band = new THREE.Mesh(bandGeo, funnelBandMat);
  band.position.y = 4.25;
  funnelGroup.add(funnel, band);
  funnelGroup.position.set(0.0, 2.4, 0);
  shipBody.add(funnelGroup);

  // Mast + cross-yard
  const mastGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.14, 6.2, 10));
  const mast = new THREE.Mesh(mastGeo, darkWoodMat);
  mast.position.set(4.2, 4.6, 0);
  mast.castShadow = true;
  const yardGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 8));
  yardGeo.rotateX(Math.PI / 2);
  const yard = new THREE.Mesh(yardGeo, darkWoodMat);
  yard.position.set(4.2, 6.1, 0);
  shipBody.add(mast, yard);

  // Railings along dock-facing side
  const railPostGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6));
  for (let rx = -6.5; rx <= 6.5; rx += 1.3) {
    const post = new THREE.Mesh(railPostGeo, ironMat);
    post.position.set(rx, 1.95, 1.52);
    shipBody.add(post);
  }
  const topRailGeo = trackGeo(new RoundedBoxGeometry(13.2, 0.05, 0.05, 1, 0.01));
  const topRail = new THREE.Mesh(topRailGeo, ironMat);
  topRail.position.set(0, 2.22, 1.52);
  shipBody.add(topRail);

  // Name plate "S.S. MARIGOLD" (hull side + stern for wide/sinking readability)
  const nameTex = trackMat(makeSignTexture({
    width: 1024,
    height: 192,
    bg: '#182622',
    border: '#d9a520',
    borderWidth: 10,
    lines: [{ text: 'S.S. MARIGOLD', px: 92, y: 98, color: '#fdfcfb' }],
  }));
  const nameGeo = trackGeo(new THREE.PlaneGeometry(4.2, 0.85));
  const nameMat = trackMat(new THREE.MeshStandardMaterial({ map: nameTex, roughness: 0.5 }));
  const namePlate = new THREE.Mesh(nameGeo, nameMat);
  namePlate.position.set(2.0, 1.35, 1.78);
  shipBody.add(namePlate);

  const sternNameGeo = trackGeo(new THREE.PlaneGeometry(2.6, 0.55));
  const sternNamePlate = new THREE.Mesh(sternNameGeo, nameMat);
  sternNamePlate.position.set(-7.92, 1.35, 0);
  sternNamePlate.rotation.y = -Math.PI / 2;
  shipBody.add(sternNamePlate);

  // Overloaded crate tower (6 high)
  const shipCratesGroup = new THREE.Group();
  const sCrateGeo = trackGeo(new RoundedBoxGeometry(0.72, 0.62, 0.72, 2, 0.04));
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 2; col++) {
      const scGroup = new THREE.Group();
      const sc = new THREE.Mesh(sCrateGeo, crateMat);
      sc.castShadow = true;
      scGroup.add(sc, inkContour(sCrateGeo, 0.018));
      scGroup.position.set(2.2 + col * 0.85, 2.04 + row * 0.62, (row % 2 - 0.5) * 0.12);
      shipCratesGroup.add(scGroup);
    }
  }
  shipCratesGroup.visible = shipState === 'overloaded';
  shipBody.add(shipCratesGroup);

  // Bow wave mesh (for leaving / steamOut)
  const bowWaveGeo = trackGeo(new THREE.ConeGeometry(1.4, 3.2, 8, 1, true));
  bowWaveGeo.rotateZ(Math.PI / 2);
  const bowWaveMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xeef7ff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  }));
  const bowWave = new THREE.Mesh(bowWaveGeo, bowWaveMat);
  bowWave.position.set(8.6, 0.15, 0);
  bowWave.visible = shipState === 'leaving';
  shipBody.add(bowWave);

  // Floating top hat when ship is gone
  const hatGroup = new THREE.Group();
  const brimGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16));
  const crownGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.22, 0.36, 16));
  const hatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16141a, roughness: 0.6 }));
  const brim = new THREE.Mesh(brimGeo, hatMat);
  const crown = new THREE.Mesh(crownGeo, hatMat);
  crown.position.y = 0.18;
  hatGroup.add(brim, crown);
  hatGroup.position.set(-1.5, 0.12, -3.5);
  hatGroup.visible = shipState === 'gone';
  group.add(hatGroup);

  // --- 6. LOAD-LINE MARK (prop id: "mark") ---
  const markTex = trackMat(makePlimsollTexture(512));
  const markGeo = trackGeo(new THREE.PlaneGeometry(0.68, 0.52));
  const markMat = trackMat(new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: markTex },
      uReveal: { value: 1.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uReveal;
      varying vec2 vUv;
      void main() {
        if (vUv.x > uReveal) discard;
        vec4 tex = texture2D(uMap, vUv);
        if (tex.a < 0.08) discard;
        gl_FragColor = tex;
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
  }));
  const markMesh = new THREE.Mesh(markGeo, markMat);
  const markGroup = new THREE.Group();
  markGroup.add(markMesh);

  // Ink contour ring around the mark
  const markRingGeo = trackGeo(new THREE.TorusGeometry(0.225, 0.025, 6, 20));
  markGroup.add(inkContour(markRingGeo, 0.012));

  if (markMode === 'funnel') {
    markGroup.position.set(0.0, 6.7, 0.62);
    markGroup.visible = true;
  } else if (markMode === 'hull') {
    markGroup.position.set(0.0, 0.72, 1.78);
    markGroup.visible = true;
  } else {
    markGroup.visible = false;
  }
  shipBody.add(markGroup);

  // Initial ship state
  let baseShipY = -0.35;
  let baseShipRotZ = 0;
  let baseShipX = 9.5;
  if (shipState === 'sinking') {
    baseShipY = 0.15;
    baseShipRotZ = 0.06;
  } else if (shipState === 'overloaded') {
    baseShipY = -1.40; // deck at 0.25 m above water
  } else if (shipState === 'gone') {
    baseShipY = -7.0;
  } else if (shipState === 'leaving') {
    baseShipX = 12.0;
  }
  shipPivot.position.set(baseShipX, baseShipY, -3.8);
  shipPivot.rotation.z = baseShipRotZ;
  group.add(shipPivot);

  // --- 7. PARTICLES ---
  const bubblesFx = emitter('bubbles', {
    count: 65,
    origin: [-3.5, -0.6, -3.8],
    spread: [4.5, 2.2, 2.6],
    seed: 'harbour:bubbles',
  });
  bubblesFx.object.visible = shipState === 'sinking' || shipState === 'gone';
  group.add(bubblesFx.object);
  disposables.push(bubblesFx);

  const smokeFx = emitter('smoke', {
    count: 28,
    origin: [1.5, 7.6, -3.8],
    spread: [0.6, 4.2, 0.6],
    seed: 'harbour:smoke',
  });
  smokeFx.object.visible = shipState === 'afloat' || shipState === 'overloaded' || shipState === 'leaving';
  group.add(smokeFx.object);
  disposables.push(smokeFx);

  const glintsFx = emitter('glints', {
    count: 45,
    origin: [2.0, 0.02, -9.0],
    spread: [24, 0.05, 14],
    seed: 'harbour:glints',
  });
  group.add(glintsFx.object);
  disposables.push(glintsFx);

  const leavesFx = emitter('leaves', {
    count: 24,
    origin: [0, 1.2, 3.0],
    spread: [14, 4.5, 5],
    seed: 'harbour:leaves',
  });
  group.add(leavesFx.object);
  disposables.push(leavesFx);

  // Distant drifting gulls
  const farGulls = [];
  for (let i = 0; i < 4; i++) {
    const fg = new THREE.Mesh(gullBodyGeo, gullMat);
    fg.scale.set(0.25, 0.15, 0.6);
    fg.position.set(-10 + i * 6, 8 + i * 1.2, -24 - i * 4);
    group.add(fg);
    farGulls.push(fg);
  }

  // --- 8. PROP ANIMATIONS ---
  shipPivot.userData.applyAnim = (animList, tRel) => {
    let curY = baseShipY;
    let curX = baseShipX;
    let curRotZ = baseShipRotZ;
    let waveOn = shipState === 'leaving';

    for (const a of animList || []) {
      const dur = Math.max(0.001, a.dur ?? 1.5);
      const p = clamp((tRel - (a.t ?? 0)) / dur, 0, 1);
      if (a.do === 'sink') {
        const e = p * p; // easeInQuad
        curRotZ = baseShipRotZ + e * 0.26;
        curY = baseShipY - e * 2.2;
        bubblesFx.object.visible = true;
      } else if (a.do === 'load') {
        const crates = a.n ?? 6;
        curY -= Math.min(crates, Math.floor(p * crates)) * 0.12;
      } else if (a.do === 'steamOut') {
        curX = baseShipX + ease.inOutSine(p) * 8.0;
        waveOn = true;
      }
    }

    shipPivot.position.set(curX, curY, -3.8);
    shipPivot.rotation.z = curRotZ;
    bowWave.visible = waveOn;
  };

  markGroup.userData.applyAnim = (animList, tRel) => {
    let reveal = 1.0;
    for (const a of animList || []) {
      if (a.do === 'paintOn') {
        const dur = Math.max(0.001, a.dur ?? 1.4);
        reveal = clamp((tRel - (a.t ?? 0)) / dur, 0, 1);
        markGroup.visible = true;
      }
    }
    markMat.uniforms.uReveal.value = reveal;
  };

  function applyProps(propSpecs, tRel) {
    for (const ps of propSpecs || []) {
      if (ps.id === 'ship') shipPivot.userData.applyAnim(ps.anim, tRel);
      if (ps.id === 'mark') markGroup.userData.applyAnim(ps.anim, tRel);
    }
  }

  function update(tSec, frame) {
    const f = typeof frame === 'number' ? frame : Math.round(tSec * 30);

    // Deterministic 3-sine sea wave
    const pos = seaGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const bx = seaBasePos[i * 3];
      const bz = seaBasePos[i * 3 + 2];
      const wy =
        0.07 * Math.sin(bx * 0.45 + f * 0.08) +
        0.045 * Math.sin(bz * 0.6 - f * 0.06) +
        0.03 * Math.sin((bx + bz) * 0.3 + f * 0.11);
      pos.setY(i, wy);
    }
    pos.needsUpdate = true;

    // Gentle deterministic bob when afloat/overloaded
    if (shipState === 'afloat' || shipState === 'overloaded') {
      shipBody.position.y = Math.sin(f * 0.06) * 0.035;
      shipBody.rotation.x = Math.cos(f * 0.05) * 0.012;
    }

    // Distant gulls
    for (let i = 0; i < farGulls.length; i++) {
      farGulls[i].position.x = -12 + ((f * 0.08 + i * 7) % 28);
      farGulls[i].position.y = 7.5 + i * 1.1 + Math.sin(f * 0.15 + i) * 0.35;
    }

    bubblesFx.update(f);
    smokeFx.update(f);
    glintsFx.update(f);
    leavesFx.update(f);
  }

  const anchors = {
    'dock.front': [0.0, 1.12, 1.4],
    'dock.mid': [0.0, 1.12, 3.2],
    'dock.back': [0.0, 1.12, 5.0],
    'dock.crates': [-2.7, 1.12, 3.85],
    'office.door': [-2.6, 1.12, 5.7],
    'office.window': [0.2, 2.75, 5.9],
    'ship.deck': [1.5, 1.74, -3.8],
    'ship.stern': [-5.5, 0.8, -3.8],
    'ship.hullMid': [1.5, 0.8, -2.0],
    'ship.funnelTop': [1.5, 7.6, -3.8],
    'ship.ladder': [1.5, 4.5, -2.9],
    'sea.far': [0.0, 0.0, -35.0],
    'sky.high': [0.0, 14.0, -30.0],
  };

  function dispose() {
    for (const d of disposables) d.dispose?.();
  }

  return {
    group,
    anchors,
    props: {
      ship: shipPivot,
      mark: markGroup,
    },
    applyProps,
    update,
    dispose,
  };
}
