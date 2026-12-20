// Look-test film (4 s @ 30 fps = frames 0..119, 1080x1920) recreating four Style C-3D reference stills.
// Pure function of time t = i / FPS; deterministic seeded randomness only.
import * as THREE from 'three';
import {
  W_, H, FPS, clamp01, createRng, addContactShadow, getGrassGroundTex,
  makeKid, makeGhost, makePlushDino, makeAutumnTree,
  makeRailFence, makeHouse, makeRoad, makeGrassField,
  makePole, makePowerWires, makeSky, makeMailbox, makeSpeedLimitSign,
  setupSceneLook,
} from './kit.js';
import { makeBusInterior, makeBusWindowFrame, makeBusDriverCab } from './bus.js';

let glr, ctx, camera, lookRig, S;

function buildWorld() {
  const scene = new THREE.Scene();

  // ---- Group 1: Bus Interior + Kid + Beanie Kid + Dino + Exterior Autumn Backdrop (Shots 1 & 4) ----
  const busGroup = new THREE.Group();
  scene.add(busGroup);

  busGroup.add(makeSky());

  const busInterior = makeBusInterior();
  busGroup.add(busInterior);

  const kid = makeKid({
    hairColor: '#5a3a24',
    skinColor: '#f0b98f',
    jacketColor: '#4a6fb0',
    cuffColor: '#355388',
    pantsColor: '#967a58',
    shoeColor: '#253752',
    seed: 307,
  });
  kid.root.position.set(0.54, 0.0, 0.25);
  busGroup.add(kid.root);
  addContactShadow(busGroup, 0.54, 0.458, 0.25, 0.22, 0.20, 0.24);

  // Second passenger in red knit beanie & striped sweater seated behind on the left (Shot 1 & rear-view mirror)
  const kidBack = makeKid({
    hairColor: '#24160e',
    skinColor: '#b97b56',
    jacketColor: '#6f2228',
    cuffColor: '#54181e',
    pantsColor: '#2e3e58',
    beanieColor: '#8e2b2b',
    knitSweater: true,
    seed: 412,
  });
  kidBack.root.position.set(0.28, 0.0, -0.70);
  kidBack.setPose({
    pelvisPos: [0, 0.495, 0.03],
    torso: [0.06, 0.14, 0.06],
    head: [-0.04, 0.20, 0.0],
    armL: [-0.22, 0.06, -0.14],
    forearmL: [-0.85, -0.12, -0.08],
    armR: [-0.22, -0.06, 0.14],
    forearmR: [-0.85, 0.12, 0.08],
    legL: [-1.45, 0.04, 0],
    shinL: [1.42, 0, 0],
    legR: [-1.45, -0.04, 0],
    shinR: [1.42, 0, 0],
  });
  kidBack.setFace({ eyes: 'normal', brows: -0.45, mouth: 'closed', look: [0.15, -0.15] });
  busGroup.add(kidBack.root);

  // Kid in yellow puffer jacket with round glasses on opposite bench (for Shot 3 3D rear-view mirror)
  const kidYellow = makeKid({
    hairColor: '#6b4426',
    skinColor: '#f0b98f',
    jacketColor: '#c9a02a',
    cuffColor: '#a6821c',
    pantsColor: '#364d7a',
    shoeColor: '#202838',
    glasses: true,
    seed: 518,
  });
  kidYellow.root.position.set(-0.56, 0.0, 0.25);
  kidYellow.setPose({
    pelvisPos: [0, 0.495, 0.03],
    torso: [0.04, 0.04, 0.0],
    head: [0.0, 0.04, 0.0],
    armL: [-0.26, 0.14, -0.16],
    forearmL: [-0.90, -0.16, -0.10],
    armR: [-0.26, -0.14, 0.16],
    forearmR: [-0.90, 0.16, 0.10],
    legL: [-1.45, 0.05, 0],
    shinL: [1.42, 0, 0],
    legR: [-1.45, -0.05, 0],
    shinR: [1.42, 0, 0],
  });
  kidYellow.setFace({ eyes: 'normal', brows: -0.55, mouth: 'closed', look: [0.0, 0.0] });
  busGroup.add(kidYellow.root);

  // Small teal backpack next to yellow-jacket kid for the mirror reflection
  const backpack = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.34, 0.18),
    new THREE.MeshStandardMaterial({ color: '#2b6a6c', roughness: 0.78 })
  );
  backpack.position.set(-0.40, 0.62, -0.03);
  kidYellow.root.add(backpack);

  const dino = makePlushDino();
  dino.position.set(0.89, 0.455, 0.25);
  dino.rotation.y = -Math.PI * 0.36;
  dino.scale.setScalar(1.20);
  busGroup.add(dino);
  addContactShadow(busGroup, 0.89, 0.458, 0.25, 0.16, 0.18, 0.24);

  // Exterior ground, road shoulder, rail fence & autumn trees visible through bus right windows (Shots 1 & 4)
  const busExtGround = new THREE.Mesh(
    new THREE.PlaneGeometry(56, 56),
    new THREE.MeshStandardMaterial({ map: getGrassGroundTex([10, 10]), roughness: 0.94 })
  );
  busExtGround.rotation.x = -Math.PI / 2;
  busExtGround.position.set(10, -0.45, -6);
  busExtGround.receiveShadow = true;
  busGroup.add(busExtGround);

  const busExtRoad = makeRoad(34, 3.8);
  busExtRoad.position.set(2.4, -0.44, -4);
  busGroup.add(busExtRoad);

  const busFence = makeRailFence(26);
  busFence.rotation.y = Math.PI / 2;
  busFence.position.set(3.55, -0.45, -2.5);
  busGroup.add(busFence);

  const busTreeConfigs = [
    [5.6, -0.50, 2.8, 11, 0.90, 'red'],
    [6.1, -0.52, 0.5, 12, 0.88, 'orange'],
    [5.7, -0.55, -1.8, 13, 0.92, 'red'],
    [6.3, -0.52, -4.0, 14, 0.90, 'amber'],
    [5.8, -0.50, -6.2, 15, 0.95, 'orange'],
    [6.4, -0.52, -8.5, 16, 0.92, 'red'],
    [5.9, -0.50, -10.8, 17, 0.98, 'amber'],
    [6.7, -0.50, -13.2, 18, 1.04, 'orange'],
    [6.1, -0.48, -15.6, 19, 1.02, 'gold'],
    [7.0, -0.50, -18.0, 20, 1.08, 'red'],
    [9.2, -0.45, -0.5, 21, 1.12, 'amber'],
    [9.7, -0.45, -3.5, 22, 1.08, 'orange'],
    [9.3, -0.45, -6.8, 23, 1.15, 'gold'],
    [9.9, -0.45, -9.8, 24, 1.10, 'orange'],
    [9.4, -0.45, -13.2, 25, 1.18, 'amber'],
  ];
  for (const [tx, ty, tz, seed, sc, tone] of busTreeConfigs) {
    const tr = makeAutumnTree(seed, { tone, leanX: -0.4 });
    tr.position.set(tx, ty, tz);
    tr.scale.setScalar(sc);
    busGroup.add(tr);
  }

  // ---- Group 2: Ghost Woman on Road Shoulder Seen Through Bus Window (Shot 2) ----
  const ghostGroup = new THREE.Group();
  scene.add(ghostGroup);

  const ghostSky = makeSky();
  ghostSky.rotation.y = Math.PI / 2; // Align road glow along X road axis so -Z tree backdrop stays cool slate
  ghostGroup.add(ghostSky);

  const ghostGrass = makeGrassField({
    width: 52,
    length: 52,
    count: 420,
    includeCenter: true,
    groundColor: '#4f6234',
    tuftLightness: 0.42,
    tuftSat: 0.24,
    fenceZs: [11.35, 10.65],
    excludeZBand: [11.70, 15.40],
    seed: 404,
  });
  ghostGrass.position.set(0, 0, -15);
  ghostGroup.add(ghostGrass);

  const ghostRoad = makeRoad(30, 3.6);
  ghostRoad.rotation.y = Math.PI / 2;
  ghostRoad.position.set(0, 0.01, -1.45);
  ghostGroup.add(ghostRoad);

  const leafRng = createRng(991);
  const leafColors = ['#b0301c', '#c9651f', '#9c3a1c', '#d9a033'];
  for (let li = 0; li < 32; li++) {
    const leaf = new THREE.Mesh(
      new THREE.CircleGeometry(0.038 + leafRng() * 0.026, 6),
      new THREE.MeshStandardMaterial({
        color: leafColors[li % leafColors.length],
        roughness: 0.85,
        side: THREE.DoubleSide,
      })
    );
    leaf.rotation.x = -Math.PI / 2;
    leaf.rotation.z = leafRng() * Math.PI;
    leaf.scale.set(1.4, 0.8, 1);
    leaf.position.set((leafRng() - 0.5) * 3.4, 0.025, -2.15 - leafRng() * 0.70);
    ghostGroup.add(leaf);
  }

  const ghostFence = makeRailFence(18);
  ghostFence.position.set(0, 0.0, -3.55);
  ghostFence.scale.set(1.0, 1.18, 1.0);
  ghostGroup.add(ghostFence);

  const ghost = makeGhost({ seed: 719 });
  ghost.root.position.set(-0.08, 0.0, -2.85);
  ghost.root.rotation.y = -0.62;
  ghostGroup.add(ghost.root);
  addContactShadow(ghostGroup, -0.08, 0.02, -2.85, 0.30, 0.30, 0.38);

  const ghostTrees = [
    [-2.9, 0.0, -5.8, 21, 0.84, 'red'],
    [-1.3, 0.0, -6.4, 22, 0.86, 'orange'],
    [1.3, 0.0, -5.8, 23, 0.85, 'red'],
    [2.9, 0.0, -6.6, 24, 0.88, 'orange'],
    [-3.6, 0.0, -8.2, 25, 0.92, 'amber'],
    [-1.5, 0.0, -8.6, 26, 0.90, 'orange'],
    [1.4, 0.0, -8.8, 27, 0.92, 'red'],
    [2.6, 0.0, -9.4, 28, 0.92, 'amber'],
    [-2.3, 0.0, -10.8, 29, 0.96, 'gold'],
    [3.5, 0.0, -11.2, 30, 0.95, 'amber'],
    [0.4, 0.0, -12.0, 31, 0.98, 'orange'],
  ];
  for (const [tx, ty, tz, seed, sc, tone] of ghostTrees) {
    const tr = makeAutumnTree(seed, {
      tone,
      height: 6.2,
      trunkFrac: 0.34,
      trunkR: 0.21,
      barkColor: '#221a14',
    });
    tr.position.set(tx, ty, tz);
    tr.scale.setScalar(sc);
    ghostGroup.add(tr);
    addContactShadow(ghostGroup, tx, 0.02, tz, 0.80, 0.80, 0.42);
  }

  const busWindowFrame = makeBusWindowFrame();
  ghostGroup.add(busWindowFrame);

  // ---- Group 3: Driver POV Down Autumn Road (Shot 3, 210 m depth dissolving into fog) ----
  const roadGroup = new THREE.Group();
  scene.add(roadGroup);

  roadGroup.add(makeSky());

  const roadGrass = makeGrassField({
    width: 110,
    length: 230,
    count: 3600,
    roadHalfWidth: 4.55,
    fenceXs: [-4.95, 4.95],
    seed: 777,
  });
  roadGrass.position.set(0, 0, -100);
  roadGroup.add(roadGrass);

  const mainRoad = makeRoad(230, 7.2);
  mainRoad.position.set(0, 0, -100);
  roadGroup.add(mainRoad);

  // Split-rail fences along both verges out to z=-200
  for (let fz = -12; fz >= -196; fz -= 16) {
    for (const sx of [-1, 1]) {
      const f = makeRailFence(16);
      f.rotation.y = Math.PI / 2;
      f.position.set(sx * 4.95, 0, fz);
      roadGroup.add(f);
    }
  }

  // Two-storey clapboard houses (behind fences, warm lit yellow windows)
  const houseConfigs = [
    [-10.6, -20, Math.PI * 0.44, 31],
    [10.8, -28, -Math.PI * 0.44, 32],
    [-10.8, -40, Math.PI * 0.46, 33],
    [11.0, -50, -Math.PI * 0.45, 34],
    [-10.6, -64, Math.PI * 0.46, 35],
    [10.8, -76, -Math.PI * 0.44, 36],
    [-10.8, -90, Math.PI * 0.45, 37],
    [11.0, -104, -Math.PI * 0.46, 38],
    [-10.6, -122, Math.PI * 0.46, 39],
    [11.0, -136, -Math.PI * 0.45, 40],
    [-10.8, -154, Math.PI * 0.45, 41],
    [11.0, -168, -Math.PI * 0.46, 42],
  ];
  for (const [hx, hz, ry, seed] of houseConfigs) {
    const h = makeHouse(seed);
    h.position.set(hx, 0, hz);
    h.rotation.y = ry;
    roadGroup.add(h);
  }

  // Mailbox on right road edge
  const mailboxSpecs = [
    [4.25, -19.5, Math.PI, 1],
    [-4.30, -24.0, 0, 2],
    [4.25, -48.0, Math.PI, 3],
    [-4.30, -62.0, 0, 4],
    [4.25, -74.0, Math.PI, 5],
  ];
  for (const [mx, mz, ry, mSeed] of mailboxSpecs) {
    const mb = makeMailbox(mSeed);
    mb.position.set(mx, 0, mz);
    mb.rotation.y = ry;
    roadGroup.add(mb);
  }

  // "SPEED LIMIT 40" sign near right edge of windshield
  const speedSign = makeSpeedLimitSign();
  speedSign.position.set(4.12, 0, -16.4);
  speedSign.rotation.y = -0.05;
  roadGroup.add(speedSign);

  // Big round autumn trees lining both sides with gaps keeping houses, poles & 40 sign visible
  const treeRng = createRng(5521);
  // Left side: large deep-red crown filling top-left corner of windshield, then big round orange/amber/gold crowns
  const leftSpecs = [
    [-5.6, -14.2, 'red', 1.32, 0.65],
    [-6.9, -23.5, 'orange', 1.16, 0.25],
    [-7.8, -31.5, 'amber', 1.10, 0.20],
    [-7.0, -46.0, 'gold', 1.12, 0.20],
    [-8.2, -55.0, 'orange', 1.14, 0.15],
    [-7.2, -69.0, 'amber', 1.10, 0.20],
    [-8.4, -79.0, 'red', 1.16, 0.15],
    [-7.4, -95.0, 'orange', 1.14, 0.20],
    [-8.4, -108.0, 'gold', 1.15, 0.15],
    [-7.6, -124.0, 'amber', 1.14, 0.15],
    [-8.4, -140.0, 'orange', 1.16, 0.15],
    [-7.8, -158.0, 'gold', 1.16, 0.15],
    [-8.4, -176.0, 'amber', 1.16, 0.15],
  ];
  for (let i = 0; i < leftSpecs.length; i++) {
    const [tx, tz, tone, sc, leanX] = leftSpecs[i];
    const tr = makeAutumnTree(100 + i * 7, { tone, leanX });
    tr.position.set(tx, 0, tz);
    tr.rotation.y = treeRng() * Math.PI * 2;
    tr.scale.setScalar(sc);
    roadGroup.add(tr);
  }

  // Right side: big round yellow, amber & orange crowns set behind utility poles & 40 sign
  const rightSpecs = [
    [7.4, -22.5, 'gold', 1.24, -0.20],
    [8.8, -32.0, 'amber', 1.18, -0.15],
    [7.8, -42.5, 'orange', 1.12, -0.20],
    [9.0, -54.5, 'gold', 1.16, -0.15],
    [8.0, -65.5, 'amber', 1.14, -0.18],
    [9.0, -80.5, 'orange', 1.16, -0.15],
    [8.0, -93.0, 'gold', 1.16, -0.15],
    [9.0, -109.0, 'amber', 1.18, -0.15],
    [8.2, -124.0, 'orange', 1.16, -0.15],
    [9.0, -141.0, 'gold', 1.18, -0.15],
    [8.4, -159.0, 'amber', 1.18, -0.15],
    [8.8, -177.0, 'orange', 1.18, -0.15],
  ];
  for (let i = 0; i < rightSpecs.length; i++) {
    const [tx, tz, tone, sc, leanX] = rightSpecs[i];
    const tr = makeAutumnTree(200 + i * 7, { tone, leanX });
    tr.position.set(tx, 0, tz);
    tr.rotation.y = treeRng() * Math.PI * 2;
    tr.scale.setScalar(sc);
    roadGroup.add(tr);
  }

  // Utility poles along right shoulder + sagging power wires converging to vanishing point
  const polePositions = [];
  for (let pz = -14; pz >= -196; pz -= 16) {
    const pole = makePole();
    pole.position.set(4.75, 0, pz);
    roadGroup.add(pole);
    polePositions.push([4.75, 0, pz]);
  }
  roadGroup.add(makePowerWires(polePositions, 8.4));

  // Scattered fallen red & orange leaves along near road & verge
  const roadLeafRng = createRng(4410);
  const roadLeafCols = ['#b0301c', '#c9651f', '#9c3a1c', '#d9a033'];
  for (let li = 0; li < 90; li++) {
    const lx = (roadLeafRng() > 0.5 ? 1 : -1) * (1.5 + roadLeafRng() * 2.5);
    const lz = -4 - roadLeafRng() * 34;
    const leaf = new THREE.Mesh(
      new THREE.CircleGeometry(0.042 + roadLeafRng() * 0.025, 6),
      new THREE.MeshStandardMaterial({
        color: roadLeafCols[li % roadLeafCols.length],
        roughness: 0.88,
        side: THREE.DoubleSide,
      })
    );
    leaf.rotation.x = -Math.PI / 2;
    leaf.rotation.z = roadLeafRng() * Math.PI;
    leaf.scale.set(1.4, 0.75, 1);
    leaf.position.set(lx, 0.022, lz);
    roadGroup.add(leaf);
  }

  // Real 3D rear-view mirror render target & camera inside bus (HalfFloat preserves linear HDR range)
  const mirrorRT = new THREE.WebGLRenderTarget(1024, 320, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });
  const mirrorCam = new THREE.PerspectiveCamera(34, 346 / 80, 0.08, 60);
  mirrorCam.position.set(0.0, 1.32, 1.88);
  mirrorCam.lookAt(0.0, 0.72, -1.2);
  mirrorCam.updateProjectionMatrix();

  const driverCab = makeBusDriverCab({ mirrorMap: mirrorRT.texture });
  roadGroup.add(driverCab);

  return {
    scene,
    busGroup, busInterior, kid, kidBack, kidYellow, dino,
    ghostGroup, ghost, busWindowFrame,
    roadGroup, driverCab, mirrorRT, mirrorCam,
  };
}

function setState(t) {
  const driftX = Math.sin(t * 2.1) * 0.004;
  const driftY = Math.cos(t * 1.6) * 0.003;

  S.busGroup.visible = false;
  S.ghostGroup.visible = false;
  S.roadGroup.visible = false;

  S.dino.position.set(0.89, 0.455, 0.25);
  S.dino.scale.setScalar(1.20);

  if (t < 1.0) {
    // 0-1 s: Closer kid portrait (~25% closer than S10): head ~40% frame width, framed head-to-knees,
    // green seat back behind, riveted light-grey ceiling & yellow window posts, beanie girl on left.
    S.busGroup.visible = true;
    S.kidBack.root.visible = true;
    S.kidYellow.root.visible = false;
    S.busInterior.userData.footprints.visible = true;
    lookRig.setDirectionalFog({
      coolColor: '#7a828e',
      warmColor: '#e8a57a',
      glowDir: [0.85, 0.08, -0.45],
      near: 4.2,
      far: 42.0,
      glowPower: 1.2,
      warmStrength: 0.90,
    });
    lookRig.ambient.intensity = 0.28;
    lookRig.ambient.color.set('#a69f96');
    lookRig.hemi.intensity = 0.95;
    lookRig.hemi.color.set('#a8b4c2');
    lookRig.hemi.groundColor.set('#52463a');
    lookRig.key.intensity = 1.85;
    lookRig.key.color.set('#ffd8a8');
    lookRig.fitSun(new THREE.Vector3(0.65, 0.34, -0.68), new THREE.Vector3(2.5, 0.8, -3.5), 11, 11, 2, 120);
    lookRig.faceFill.intensity = 1.38;
    lookRig.faceFill.distance = 0;
    lookRig.faceFill.decay = 0;
    lookRig.faceFill.color.set('#ffdcb8');
    lookRig.faceFill.position.set(2.2, 1.50, 1.40);
    lookRig.bloomPass.strength = 0.02;
    lookRig.bloomPass.threshold = 1.05;
    if (lookRig.aoPass?.blendIntensity !== undefined) lookRig.aoPass.blendIntensity = 0.72;

    const breathe = Math.sin(t * Math.PI * 2) * 0.008;
    S.kid.setPose({
      pelvisRot: [0, 0, 0],
      pelvisPos: [0, 0.495, 0.03],
      torso: [0.05 + breathe, -0.06, 0.0],
      head: [-0.04, 0.16, 0.12],
      armL: [-0.26, 0.14, -0.18],
      forearmL: [-0.92, -0.18, -0.12],
      handL: [0.18, 0.0, 0.08],
      armR: [-0.26, -0.14, 0.18],
      forearmR: [-0.92, 0.18, 0.12],
      handR: [0.18, 0.0, -0.08],
      legL: [-1.45, 0.05, 0],
      shinL: [1.42, 0, 0],
      legR: [-1.45, -0.05, 0],
      shinR: [1.42, 0, 0],
    });
    S.kid.setFace({
      eyes: 'normal',
      brows: -0.78,
      mouth: 'open',
      look: [0.16, 0.04],
    });

    camera.fov = 66;
    camera.position.set(0.16 + driftX, 1.21 + driftY, 1.25);
    camera.lookAt(0.56, 0.96, 0.22);
  } else if (t < 2.0) {
    // 1-2 s: Ghost standing on road shoulder seen through bus window, lit by the same daylight
    // as the scene, with darker #4f6234 lawn, visible trunks below crowns, long trunk shadows, and warm haze.
    S.ghostGroup.visible = true;
    lookRig.setDirectionalFog({
      coolColor: '#7a828e',
      warmColor: '#e8a57a',
      glowDir: [0.0, 0.06, -1.0],
      near: 3.6,
      far: 38.0,
      glowPower: 1.3,
      warmStrength: 0.82,
    });
    lookRig.ambient.intensity = 0.06;
    lookRig.ambient.color.set('#9ea6b0');
    lookRig.hemi.intensity = 0.72;
    lookRig.hemi.color.set('#9eb0c4');
    lookRig.hemi.groundColor.set('#3d4928');
    lookRig.key.intensity = 2.00;
    lookRig.key.color.set('#ffdcb0');
    lookRig.fitSun(new THREE.Vector3(0.68, 0.25, 0.69), new THREE.Vector3(0.0, 0.5, -6.5), 11, 11, 4, 115);
    lookRig.faceFill.intensity = 1.05;
    lookRig.faceFill.distance = 4.5;
    lookRig.faceFill.decay = 2.0;
    lookRig.faceFill.color.set('#e8ecf0');
    lookRig.faceFill.position.set(0.22, 1.52, -1.75);
    lookRig.bloomPass.strength = 0.02;
    lookRig.bloomPass.threshold = 1.05;
    if (lookRig.aoPass?.blendIntensity !== undefined) lookRig.aoPass.blendIntensity = 0.72;

    const sway = Math.sin((t - 1.0) * 2.5) * 0.012;
    S.ghost.setPose({
      pelvisRot: [0.04, -0.06, 0.02],
      torso: [0.24, 0.46, -0.10 + sway],
      head: [-0.18, -0.04, 0.34],
      armL: [0.04, 0.0, 0.18],
      forearmL: [-0.14, 0.0, -0.04],
      handL: [0.10, -0.22, 0.06],
      spreadFingersL: 0.55,
      armR: [0.12, 0.0, -0.14],
      forearmR: [-0.24, 0.0, 0.06],
      handR: [0.08, 0.15, -0.04],
      spreadFingersR: 0.25,
    });

    camera.fov = 44;
    camera.position.set(0.04 + driftX, 1.38 + driftY, -0.90);
    camera.lookAt(-0.08, 1.22, -2.85);
    camera.updateMatrixWorld();
    S.busWindowFrame.position.copy(camera.position);
    S.busWindowFrame.quaternion.copy(camera.quaternion);
  } else if (t < 3.0) {
    // 2-3 s: Driver POV up & forward, horizon ~1/3 down windshield, wide light-grey asphalt,
    // real 3D rear-view mirror reflection rendered into mirrorRT, diagonal wiper, convex side mirror,
    // hands wide at 10 & 2 with navy sleeves, orange cuffs, watch, and speedometer clear between hands.
    S.busGroup.visible = true;
    S.kidBack.root.visible = true;
    S.kidYellow.root.visible = true;
    S.busInterior.userData.footprints.visible = false;
    S.roadGroup.visible = false;

    S.kid.setPose({
      pelvisRot: [0, 0, 0],
      pelvisPos: [0, 0.495, 0.03],
      torso: [0.04, 0.0, 0.0],
      head: [0.0, 0.0, 0.0],
      armL: [-0.26, 0.14, -0.16],
      forearmL: [-0.90, -0.16, -0.10],
      handL: [0.18, 0.0, 0.08],
      armR: [-0.26, -0.14, 0.16],
      forearmR: [-0.90, 0.16, 0.10],
      handR: [0.18, 0.0, -0.08],
      legL: [-1.45, 0.05, 0],
      shinL: [1.42, 0, 0],
      legR: [-1.45, -0.05, 0],
      shinR: [1.42, 0, 0],
    });
    S.kid.setFace({ eyes: 'normal', brows: -0.65, mouth: 'closed', look: [0.0, 0.0] });

    lookRig.setDirectionalFog({
      coolColor: '#7a828e',
      warmColor: '#e8a57a',
      glowDir: [0.65, 0.10, -0.68],
      near: 40.0,
      far: 300.0,
      glowPower: 1.3,
      warmStrength: 1.0,
    });
    lookRig.ambient.intensity = 0.28;
    lookRig.ambient.color.set('#a69f96');
    lookRig.hemi.intensity = 0.95;
    lookRig.hemi.color.set('#a8b4c2');
    lookRig.hemi.groundColor.set('#52463a');
    lookRig.key.intensity = 1.80;
    lookRig.key.color.set('#ffd8a8');
    lookRig.fitSun(new THREE.Vector3(0.65, 0.34, -0.68), new THREE.Vector3(0.0, 0.8, 0.0), 8, 8, 2, 100);
    lookRig.faceFill.intensity = 1.32;
    lookRig.faceFill.distance = 0;
    lookRig.faceFill.decay = 0;
    lookRig.faceFill.color.set('#ffdcb8');
    lookRig.faceFill.position.set(0.60, 1.45, 1.65);

    glr.setRenderTarget(S.mirrorRT);
    glr.render(S.scene, S.mirrorCam);
    glr.setRenderTarget(null);

    S.busGroup.visible = false;
    S.roadGroup.visible = true;
    lookRig.setDirectionalFog({
      coolColor: '#7a828e',
      warmColor: '#e8a57a',
      glowDir: [0.10, 0.03, -1.0],
      near: 25.0,
      far: 300.0,
      glowPower: 1.3,
      warmStrength: 1.0,
    });
    lookRig.ambient.intensity = 0.08;
    lookRig.ambient.color.set('#9e9a94');
    lookRig.hemi.intensity = 0.84;
    lookRig.hemi.color.set('#9aa8ba');
    lookRig.hemi.groundColor.set('#4c4438');
    lookRig.key.intensity = 1.95;
    lookRig.key.color.set('#ffd8a8');
    lookRig.fitSun(new THREE.Vector3(0.42, 0.27, -0.87), new THREE.Vector3(0.0, 0.0, -42.0), 34, 24, 5, 165);
    lookRig.faceFill.intensity = 0.48;
    lookRig.faceFill.color.set('#e2dcd4');
    lookRig.faceFill.position.set(0.25, 2.25, -0.25);
    lookRig.bloomPass.strength = 0.08;
    lookRig.bloomPass.threshold = 0.85;
    lookRig.bloomPass.radius = 0.28;
    if (lookRig.aoPass?.blendIntensity !== undefined) lookRig.aoPass.blendIntensity = 0.68;

    camera.fov = 56;
    camera.position.set(0.0 + driftX * 0.5, 2.34 + driftY * 0.5, -0.14);
    camera.lookAt(0.0, -1.20, -40.0);
  } else {
    // 3-4 s: Camera beside seat, slightly above. Kid on LEFT in three-quarter view turned to RIGHT,
    // head bowed looking down at plush, hands resting on knees, plush big on RIGHT half belted with red buckle,
    // green seat back behind, window on right showing outside.
    S.busGroup.visible = true;
    S.kidBack.root.visible = false;
    S.kidYellow.root.visible = false;
    S.busInterior.userData.footprints.visible = false;

    S.dino.position.set(0.88, 0.455, 0.246);
    S.dino.scale.setScalar(1.24);
    lookRig.setDirectionalFog({
      coolColor: '#7a828e',
      warmColor: '#e8a57a',
      glowDir: [0.85, 0.08, -0.45],
      near: 4.2,
      far: 42.0,
      glowPower: 1.2,
      warmStrength: 0.90,
    });
    lookRig.ambient.intensity = 0.28;
    lookRig.ambient.color.set('#a69f96');
    lookRig.hemi.intensity = 0.95;
    lookRig.hemi.color.set('#a8b4c2');
    lookRig.hemi.groundColor.set('#52463a');
    lookRig.key.intensity = 1.85;
    lookRig.key.color.set('#ffd8a8');
    lookRig.fitSun(new THREE.Vector3(0.65, 0.34, -0.68), new THREE.Vector3(2.5, 0.8, -3.5), 11, 11, 2, 120);
    lookRig.faceFill.intensity = 1.42;
    lookRig.faceFill.distance = 0;
    lookRig.faceFill.decay = 0;
    lookRig.faceFill.color.set('#ffdcb8');
    lookRig.faceFill.position.set(2.2, 1.50, 1.55);
    lookRig.bloomPass.strength = 0.02;
    lookRig.bloomPass.threshold = 1.05;
    if (lookRig.aoPass?.blendIntensity !== undefined) lookRig.aoPass.blendIntensity = 0.72;

    const breathe = Math.sin(t * Math.PI * 2) * 0.008;
    S.kid.setPose({
      pelvisRot: [0, 0.12, 0],
      pelvisPos: [0, 0.495, 0.03],
      torso: [0.12 + breathe, 0.26, 0.0],
      head: [0.34, 0.32, -0.04],
      armL: [-0.28, 0.14, -0.16],
      forearmL: [-0.90, -0.16, -0.10],
      handL: [0.35, 0.0, 0.05],
      armR: [-0.28, -0.14, 0.16],
      forearmR: [-0.90, 0.16, 0.10],
      handR: [0.35, 0.0, -0.05],
      legL: [-1.45, 0.05, 0],
      shinL: [1.42, 0, 0],
      legR: [-1.45, -0.05, 0],
      shinR: [1.42, 0, 0],
    });
    S.kid.setFace({
      eyes: 'normal',
      brows: -0.72,
      mouth: 'closed',
      look: [0.28, -0.36],
    });

    camera.fov = 48;
    camera.position.set(0.10 + driftX, 1.28 + driftY, 1.82);
    camera.lookAt(0.72, 0.76, 0.26);
  }

  camera.updateProjectionMatrix();
  lookRig.gradePass.uniforms.uTime.value = t;
}

function renderFrame(i) {
  const t = clamp01(i / (4 * FPS)) * 4;
  setState(t);
  lookRig.composer.render();
  ctx.drawImage(glr.domElement, 0, 0);
}

async function init() {
  ctx = document.getElementById('c').getContext('2d');
  const glc = document.createElement('canvas');
  glc.width = W_;
  glc.height = H;

  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false);

  camera = new THREE.PerspectiveCamera(50, W_ / H, 0.08, 2600);
  S = buildWorld();
  lookRig = setupSceneLook(glr, S.scene, camera);

  window.__film.frameCount = 4 * FPS; // 120 frames (0..119)
  window.__film.renderFrame = (i) => {
    try { renderFrame(i); } catch (e) { console.error('FRAME ' + e.stack); throw e; }
  };
}

window.__film = { fps: FPS, width: W_, height: H, frameCount: 120, renderFrame() {}, ready: null };
window.__film.ready = init().catch((e) => { console.error('INIT ' + e.stack); throw e; });
