import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted } from '../materials/painted.js';
import { emitter } from '../fx/particles.js';
import { clamp, ease, rng } from '../core/time.js';
import { makeSignTexture } from './sign.js';
import { createCalendarProp } from './deskProps.js';

export function buildBar(opts = {}, ctx = {}) {
  const calStart = String(opts.calendar ?? '1956');
  const neonOn = opts.neon !== false;

  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  // --- Materials ---
  const darkWoodMat = painted({
    base: '#452414',
    variation: 0.5,
    pattern: 'planks',
    grime: 0.42,
    ink: 0,
    size: 1024,
    seed: 'bar:darkwood',
    roughness: 0.58,
    repeat: [2, 2],
  });
  const floorMat = painted({
    base: '#3b2216',
    variation: 0.55,
    pattern: 'planks',
    grime: 0.5,
    ink: 0,
    size: 1024,
    seed: 'bar:floor',
    roughness: 0.72,
    repeat: [4, 4],
  });
  const plasterMat = painted({
    base: '#6e503c',
    variation: 0.5,
    pattern: 'plaster',
    grime: 0.45,
    ink: 0,
    size: 1024,
    seed: 'bar:plaster',
    roughness: 0.86,
  });
  const brickMat = painted({
    base: '#7a3b2a',
    variation: 0.55,
    pattern: 'bricks',
    grime: 0.5,
    ink: 0,
    size: 1024,
    seed: 'bar:brick',
    roughness: 0.84,
    repeat: [3, 2],
  });
  const brassMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xd9a83e,
    roughness: 0.28,
    metalness: 0.45,
  }));
  const mirrorMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x8ea4b8,
    roughness: 0.14,
    metalness: 0.65,
  }));
  const greenGlassMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x1c6e3b,
    emissive: 0x0b3319,
    emissiveIntensity: 0.45,
    roughness: 0.28,
  }));
  const bulbMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xfff0c2,
    toneMapped: false,
  }));

  // --- Room Shell (7.6m wide x 8.4m deep x 3.6m high) ---
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.8, 8.6)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.8, 8.6)), darkWoodMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 3.6;
  group.add(ceiling);

  for (const bz of [-3.0, -1.0, 1.0, 3.0]) {
    const beam = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7.6, 0.18, 0.22, 1, 0.02)), darkWoodMat);
    beam.position.set(0, 3.51, bz);
    group.add(beam);
  }

  // Back wall (z = -4.0)
  const backWainscot = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7.6, 1.25, 0.2, 2, 0.02)), darkWoodMat);
  backWainscot.position.set(0, 0.625, -4.0);
  backWainscot.receiveShadow = true;
  const backUpper = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7.6, 2.4, 0.2, 2, 0.02)), plasterMat);
  backUpper.position.set(0, 2.45, -4.0);
  backUpper.receiveShadow = true;
  group.add(backWainscot, backUpper);

  // Side walls (x = -3.8, x = +3.8)
  for (const sx of [-3.8, 3.8]) {
    const sideWain = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.2, 1.25, 8.4, 2, 0.02)), darkWoodMat);
    sideWain.position.set(sx, 0.625, 0.1);
    sideWain.receiveShadow = true;
    const sideBrick = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.2, 2.4, 8.4, 2, 0.02)), brickMat);
    sideBrick.position.set(sx, 2.45, 0.1);
    sideBrick.receiveShadow = true;
    group.add(sideWain, sideBrick);
  }

  // Front wall (z = +4.2) with door (x = -2.2) and window (x = +1.2)
  const frontLeft = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.1, 3.6, 0.22, 2, 0.02)), brickMat);
  frontLeft.position.set(-3.25, 1.8, 4.2);
  const frontMid = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.5, 3.6, 0.22, 2, 0.02)), brickMat);
  frontMid.position.set(-0.85, 1.8, 4.2);
  const frontRight = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.3, 3.6, 0.22, 2, 0.02)), brickMat);
  frontRight.position.set(3.15, 1.8, 4.2);
  const frontDoorHeader = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.15, 1.3, 0.22, 2, 0.02)), darkWoodMat);
  frontDoorHeader.position.set(-2.2, 2.95, 4.2);
  const frontWinSill = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.6, 0.9, 0.24, 2, 0.02)), darkWoodMat);
  frontWinSill.position.set(1.2, 0.45, 4.2);
  const frontWinHeader = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.6, 0.9, 0.22, 2, 0.02)), brickMat);
  frontWinHeader.position.set(1.2, 3.15, 4.2);
  group.add(frontLeft, frontMid, frontRight, frontDoorHeader, frontWinSill, frontWinHeader);

  // Front door leaf (ajar slightly)
  const doorMesh = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.05, 2.3, 0.08, 2, 0.02)), darkWoodMat);
  doorMesh.position.set(-2.2, 1.15, 4.22);
  group.add(doorMesh);

  // Window glass & Red Neon BAR sign (text on outside face only; soft glow inside)
  const winGlassMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x1d2b45,
    transparent: true,
    opacity: 0.35,
    roughness: 0.15,
  }));
  const winGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.55, 1.8)), winGlassMat);
  winGlass.position.set(1.2, 1.8, 4.2);
  winGlass.rotation.y = Math.PI;
  group.add(winGlass);

  if (neonOn) {
    const neonTex = trackMat(makeSignTexture({
      width: 512,
      height: 256,
      bg: '#1c0506',
      border: '#ff2b1c',
      borderWidth: 10,
      lines: [{ text: 'BAR', px: 136, y: 132, color: '#ff3020', stroke: '#ff8a78', strokePx: 4 }],
    }));
    const neonOutMat = trackMat(new THREE.MeshStandardMaterial({
      map: neonTex,
      emissive: 0xff2618,
      emissiveMap: neonTex,
      emissiveIntensity: 1.8,
      side: THREE.FrontSide,
    }));
    const neonOutside = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.95, 0.46)), neonOutMat);
    neonOutside.position.set(1.2, 2.05, 4.26);
    group.add(neonOutside);

    // Inside face: warm red glow box only (never mirrored text)
    const neonInMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0xff2e20,
      transparent: true,
      opacity: 0.72,
      toneMapped: false,
      side: THREE.FrontSide,
    }));
    const neonInside = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.95, 0.46)), neonInMat);
    neonInside.position.set(1.2, 2.05, 4.14);
    neonInside.rotation.y = Math.PI;
    group.add(neonInside);

    const neonLight = new THREE.PointLight(0xff2a1c, 1.8, 4.5, 1.6);
    neonLight.position.set(1.2, 2.05, 3.85);
    group.add(neonLight);
  }

  // --- Bar Counter + Brass Foot Rail ---
  const counterGroup = new THREE.Group();
  const counterBase = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(5.2, 1.08, 0.72, 2, 0.03)), darkWoodMat);
  counterBase.position.set(0, 0.54, -1.65);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  const counterTop = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(5.36, 0.06, 0.84, 2, 0.02)), darkWoodMat);
  counterTop.position.set(0, 1.11, -1.65);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  counterGroup.add(counterBase, counterTop);

  // Brass foot rail
  const footRail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 5.1, 12)), brassMat);
  footRail.rotation.z = Math.PI / 2;
  footRail.position.set(0, 0.16, -1.16);
  counterGroup.add(footRail);
  for (const bx of [-2.2, -0.75, 0.75, 2.2]) {
    const bracket = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 8)), brassMat);
    bracket.position.set(bx, 0.08, -1.16);
    counterGroup.add(bracket);
  }
  group.add(counterGroup);

  // --- 6 Bar Stools ---
  const stoolX = [-2.0, -1.2, -0.4, 0.4, 1.2, 2.0];
  const seatGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.17, 0.06, 16));
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.014, 0.70, 8));
  const ringGeo = trackGeo(new THREE.TorusGeometry(0.14, 0.01, 6, 16));
  for (const sx of stoolX) {
    const stool = new THREE.Group();
    const seat = new THREE.Mesh(seatGeo, darkWoodMat);
    seat.position.y = 0.69;
    seat.castShadow = true;
    seat.receiveShadow = true;
    stool.add(seat);
    for (let li = 0; li < 4; li++) {
      const ang = (li / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(legGeo, darkWoodMat);
      leg.position.set(Math.cos(ang) * 0.11, 0.34, Math.sin(ang) * 0.11);
      leg.rotation.z = -Math.cos(ang) * 0.1;
      leg.rotation.x = Math.sin(ang) * 0.1;
      leg.castShadow = true;
      stool.add(leg);
    }
    const ring = new THREE.Mesh(ringGeo, brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.24;
    stool.add(ring);
    stool.position.set(sx, 0, -0.82);
    group.add(stool);
  }

  // --- Green-shaded Hanging Bar Lamp ---
  const lampGroup = new THREE.Group();
  const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 1.25, 8)), brassMat);
  cord.position.y = 0.625;
  const shade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.18, 20, 1, true)), greenGlassMat);
  const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 10, 10)), bulbMat);
  bulb.position.y = -0.04;
  lampGroup.add(cord, shade, bulb);
  lampGroup.position.set(-0.35, 2.35, -1.65);
  group.add(lampGroup);

  // --- Beer Taps on Counter ---
  const tapGroup = new THREE.Group();
  const tapColumn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 0.32, 12)), brassMat);
  tapColumn.position.y = 0.16;
  const tapBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 12)), brassMat);
  tapBar.rotation.z = Math.PI / 2;
  tapBar.position.y = 0.32;
  tapGroup.add(tapColumn, tapBar);
  const tapColors = [0xc82820, 0xf2e4c4, 0x1a1816];
  for (let i = 0; i < 3; i++) {
    const handleMat = trackMat(new THREE.MeshStandardMaterial({ color: tapColors[i], roughness: 0.4 }));
    const handle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.008, 0.12, 8)), handleMat);
    handle.position.set((i - 1) * 0.095, 0.38, 0.02);
    handle.rotation.x = 0.22;
    tapGroup.add(handle);
  }
  tapGroup.position.set(0.65, 1.14, -1.75);
  group.add(tapGroup);

  // --- Static Mugs on Counter (prop: "mugs") ---
  const mugsGroup = new THREE.Group();
  const glassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6a832, roughness: 0.25, metalness: 0.1 }));
  const foamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbf8ef, roughness: 0.85 }));
  const mugBodyGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.042, 0.13, 14));
  const mugFoamGeo = trackGeo(new THREE.CylinderGeometry(0.046, 0.045, 0.025, 14));
  const mugHandleGeo = trackGeo(new THREE.TorusGeometry(0.032, 0.008, 6, 12, Math.PI));
  for (const mx of [-0.85, -0.15, 1.15]) {
    const mug = new THREE.Group();
    const body = new THREE.Mesh(mugBodyGeo, glassMat);
    body.position.y = 0.065;
    body.castShadow = true;
    const foam = new THREE.Mesh(mugFoamGeo, foamMat);
    foam.position.y = 0.135;
    const handle = new THREE.Mesh(mugHandleGeo, glassMat);
    handle.position.set(0.044, 0.068, 0);
    handle.rotation.z = -Math.PI / 2;
    mug.add(body, foam, handle);
    mug.position.set(mx, 1.14, -1.50);
    mugsGroup.add(mug);
  }
  group.add(mugsGroup);

  // --- Counter Dressing (shaker, ice bucket, coasters, towel) ---
  const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc8d0d8, roughness: 0.25, metalness: 0.55 }));
  const shaker = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 0.20, 12)), steelMat);
  shaker.position.set(-1.35, 1.24, -1.78);
  shaker.castShadow = true;
  const iceBucket = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.072, 0.15, 14)), steelMat);
  iceBucket.position.set(1.55, 1.215, -1.76);
  iceBucket.castShadow = true;
  const coaster = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.018, 14)), plasterMat);
  coaster.position.set(-0.55, 1.149, -1.46);
  const towel = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.22, 0.018, 0.16, 1, 0.005)), foamMat);
  towel.position.set(0.22, 1.149, -1.82);
  towel.rotation.y = 0.25;
  group.add(shaker, iceBucket, coaster, towel);

  // --- Coins on Counter (prop: "coins", anim: "drop" { t, n }) ---
  const coinsGroup = new THREE.Group();
  const maxCoins = 12;
  const coinGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.005, 14));
  const coinRand = rng('bar:coins');
  const coinEntries = [];
  for (let i = 0; i < maxCoins; i++) {
    const coin = new THREE.Mesh(coinGeo, brassMat);
    coin.castShadow = true;
    const tx = 0.06 + coinRand() * 0.28;
    const tz = -1.48 + coinRand() * 0.15;
    const delay = i * 0.035;
    const spin = (coinRand() > 0.5 ? 1 : -1) * (8 + coinRand() * 6);
    coin.position.set(tx, 1.143, tz);
    coinsGroup.add(coin);
    coinEntries.push({ mesh: coin, tx, tz, delay, spin });
  }
  group.add(coinsGroup);

  coinsGroup.userData.applyAnim = (animList, tRel) => {
    let dropSpec = null;
    for (const a of animList || []) {
      if (a.do === 'drop') dropSpec = a;
    }
    if (!dropSpec) {
      for (let i = 0; i < maxCoins; i++) {
        const c = coinEntries[i];
        c.mesh.visible = i < 5;
        c.mesh.position.set(c.tx, 1.143, c.tz);
        c.mesh.rotation.set(0, i * 0.6, 0);
      }
      return;
    }

    const count = clamp(Math.round(dropSpec.n ?? 6), 1, maxCoins);
    const t0 = dropSpec.t ?? 0;
    for (let i = 0; i < maxCoins; i++) {
      const c = coinEntries[i];
      if (i >= count) {
        c.mesh.visible = false;
        continue;
      }
      const dt = tRel - (t0 + c.delay);
      if (dt < 0) {
        c.mesh.visible = false;
      } else if (dt < 0.24) {
        c.mesh.visible = true;
        const p = dt / 0.24;
        c.mesh.position.set(c.tx, 1.143 + (1 - p * p) * 0.52, c.tz);
        c.mesh.rotation.set(p * c.spin, i * 0.8, p * 2.5);
      } else if (dt < 0.40) {
        c.mesh.visible = true;
        const p = (dt - 0.24) / 0.16;
        c.mesh.position.set(c.tx, 1.143 + Math.sin(p * Math.PI) * 0.075, c.tz);
        c.mesh.rotation.set((1 - p) * 0.6, i * 0.8, (1 - p) * 0.4);
      } else {
        c.mesh.visible = true;
        c.mesh.position.set(c.tx, 1.143, c.tz);
        c.mesh.rotation.set(0, i * 0.8, 0);
      }
    }
  };

  // --- Back Bar Cabinet, Mirror, Shelves & 28+ Distinct Bottles ---
  const backCabinet = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(5.2, 0.96, 0.56, 2, 0.02)), darkWoodMat);
  backCabinet.position.set(0, 0.48, -3.56);
  backCabinet.castShadow = true;
  backCabinet.receiveShadow = true;
  group.add(backCabinet);

  const mirrorFrame = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.7, 1.45, 0.08, 2, 0.02)), darkWoodMat);
  mirrorFrame.position.set(0, 1.98, -3.86);
  const mirrorPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.45, 1.22)), mirrorMat);
  mirrorPane.position.set(0, 1.98, -3.81);
  group.add(mirrorFrame, mirrorPane);

  // 2 Back-bar shelves
  for (const sy of [1.38, 1.88]) {
    const shelf = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.5, 0.04, 0.26, 1, 0.01)), darkWoodMat);
    shelf.position.set(0, sy, -3.68);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    group.add(shelf);
  }

  // 28 distinct bottles across the 2 shelves + cabinet top
  const bottleRand = rng('bar:bottles');
  const bottleColors = [0x2a6e38, 0xa8561e, 0x8c1e1e, 0x224c8a, 0xd4a438, 0x3b2416];
  const bottleMats = bottleColors.map((col) => trackMat(new THREE.MeshStandardMaterial({
    color: col,
    roughness: 0.22,
    metalness: 0.12,
  })));
  const bottleBodyGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.04, 0.21, 10));
  const bottleNeckGeo = trackGeo(new THREE.CylinderGeometry(0.013, 0.022, 0.09, 8));
  const labelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf2e6c8, roughness: 0.8 }));
  const labelGeo = trackGeo(new THREE.CylinderGeometry(0.039, 0.04, 0.08, 10));

  for (let i = 0; i < 28; i++) {
    const row = i < 14 ? 0 : 1;
    const colIdx = i % 14;
    const bx = -1.52 + colIdx * 0.235 + (bottleRand() - 0.5) * 0.03;
    const by = row === 0 ? 1.40 : 1.90;
    const bz = -3.66 + (bottleRand() - 0.5) * 0.05;
    const hScale = 0.82 + bottleRand() * 0.36;
    const bMat = bottleMats[i % bottleMats.length];

    const bottle = new THREE.Group();
    const bBody = new THREE.Mesh(bottleBodyGeo, bMat);
    bBody.position.y = 0.105;
    bBody.castShadow = true;
    const bNeck = new THREE.Mesh(bottleNeckGeo, bMat);
    bNeck.position.y = 0.245;
    const bLabel = new THREE.Mesh(labelGeo, labelMat);
    bLabel.position.y = 0.105;
    bottle.add(bBody, bNeck, bLabel);
    bottle.scale.set(1, hScale, 1);
    bottle.position.set(bx, by, bz);
    group.add(bottle);
  }

  // Cash register on back cabinet
  const registerGroup = new THREE.Group();
  const regBase = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.42, 0.14, 0.34, 2, 0.02)), brassMat);
  regBase.position.y = 0.07;
  regBase.castShadow = true;
  const regTop = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.36, 0.24, 0.24, 2, 0.02)), brassMat);
  regTop.position.set(0, 0.24, -0.03);
  regTop.castShadow = true;
  registerGroup.add(regBase, regTop);
  registerGroup.position.set(-1.95, 0.96, -3.52);
  registerGroup.rotation.y = 0.22;
  group.add(registerGroup);

  // Chalkboard menu on back wall (left of mirror)
  const menuTex = trackMat(makeSignTexture({
    width: 512,
    height: 384,
    bg: '#1c2420',
    border: '#5c3a21',
    borderWidth: 16,
    lines: [
      { text: 'TONIGHT', px: 46, y: 80, color: '#f0d888' },
      { text: 'BEER  25¢', px: 54, y: 185, color: '#e8e4d8' },
      { text: 'ALE   30¢', px: 54, y: 280, color: '#e8e4d8' },
    ],
  }));
  const menuBoard = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.92, 0.68)),
    trackMat(new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.88 }))
  );
  menuBoard.position.set(-2.65, 2.05, -3.84);
  group.add(menuBoard);

  // Wall Calendar (imported from deskProps.js — no copy!)
  const calendarProp = createCalendarProp(
    { calendar: calStart, calendarHeader: 'NEW YORK' },
    { woodMat: darkWoodMat, brassMat, trackGeo, trackMat }
  );
  const calendarGroup = calendarProp.group;
  calendarGroup.position.set(2.55, 1.95, -3.84);
  calendarGroup.rotation.x = Math.PI / 2;
  calendarGroup.scale.setScalar(1.45);
  group.add(calendarGroup);

  // Drifting interior dust motes
  const dustFx = emitter('dust', {
    count: 55,
    origin: [0, 1.6, -0.5],
    spread: [5.0, 2.4, 5.0],
    size: 0.012,
    color: 0xffe4b5,
    seed: 'bar:dust',
  });
  group.add(dustFx.object);
  disposables.push(dustFx);

  const props = {
    calendar: calendarGroup,
    coins: coinsGroup,
    mugs: mugsGroup,
  };

  function applyProps(propSpecs, tRel, fps = 30) {
    for (const ps of propSpecs || []) {
      const target = props[ps.id];
      if (target?.userData?.applyAnim) {
        target.userData.applyAnim(ps.anim, tRel, fps);
      }
    }
  }

  function update(tSec, frame) {
    const f = typeof frame === 'number' ? frame : Math.round(tSec * 30);
    dustFx.update(f);
  }

  return {
    group,
    anchors: {
      'bar.counter': [0, 0, -2.55],
      'bar.stool1': [-1.2, 0.72, -0.82],
      'bar.stool2': [-0.4, 0.72, -0.82],
      'bar.stool3': [0.4, 0.72, -0.82],
      'bar.door': [-2.2, 0, 3.6],
      'bar.window': [1.2, 0, 3.6],
      'bar.calendar': [2.55, 1.95, -3.84],
    },
    props,
    applyProps,
    update,
    dispose() {
      calendarProp.dispose();
      for (const d of disposables) d.dispose?.();
    },
  };
}
