import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted, inkContour } from '../materials/painted.js';
import { emitter } from '../fx/particles.js';
import { clamp, ease, lerp, rng } from '../core/time.js';
import { makeSignTexture } from './sign.js';
import { createLooseHats } from './looseHats.js';

export function buildOfficeDesk(opts = {}, ctx = {}) {
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  // Mahogany desk base
  const woodMat = painted({
    base: '#61301c',
    variation: 0.55,
    pattern: 'planks',
    grime: 0.4,
    ink: 0,
    size: 1024,
    seed: 'desk:wood',
    roughness: 0.65,
  });
  const leatherMat = painted({
    base: '#1f5c3d',
    variation: 0.5,
    pattern: 'plaster',
    grime: 0.35,
    ink: 0.08,
    size: 1024,
    seed: 'desk:leather',
    roughness: 0.72,
  });
  const brassMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xd9a83e,
    roughness: 0.32,
    metalness: 0.3,
  }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xf4c430,
    emissive: 0x6b4b08,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.3,
  }));

  const deskGeo = trackGeo(new RoundedBoxGeometry(3.2, 0.16, 2.2, 3, 0.03));
  const desk = new THREE.Mesh(deskGeo, woodMat);
  desk.position.set(0, -0.08, 0);
  desk.receiveShadow = true;
  group.add(desk);

  const inlayGeo = trackGeo(new RoundedBoxGeometry(2.2, 0.02, 1.45, 2, 0.01));
  const inlay = new THREE.Mesh(inlayGeo, leatherMat);
  inlay.position.set(0, 0.005, 0);
  inlay.receiveShadow = true;
  group.add(inlay);

  // Brass lamp (upper left corner of desk, glowing bulb)
  const lampGroup = new THREE.Group();
  const lampBaseGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 0.05, 16));
  const lampStemGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.026, 0.48, 10));
  const lampShadeGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.16, 16, 1, true));
  const bulbMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfff0b8,
    emissive: 0xffd278,
    emissiveIntensity: 1.2,
  }));
  const lampBase = new THREE.Mesh(lampBaseGeo, brassMat);
  lampBase.position.y = 0.025;
  const lampStem = new THREE.Mesh(lampStemGeo, brassMat);
  lampStem.position.y = 0.26;
  const lampShade = new THREE.Mesh(lampShadeGeo, brassMat);
  lampShade.position.set(0.08, 0.48, 0.05);
  lampShade.rotation.z = -0.35;
  const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 10, 10)), bulbMat);
  bulb.position.set(0.08, 0.44, 0.05);
  lampGroup.add(lampBase, lampStem, lampShade, bulb);
  lampGroup.position.set(-0.58, 0.015, -0.38);
  group.add(lampGroup);

  // Inkwell + quill
  const inkwellGroup = new THREE.Group();
  const inkBodyGeo = trackGeo(new RoundedBoxGeometry(0.11, 0.1, 0.11, 2, 0.02));
  const inkBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x12151f, roughness: 0.2, metalness: 0.2 }));
  const inkBody = new THREE.Mesh(inkBodyGeo, inkBodyMat);
  inkBody.position.y = 0.05;
  inkBody.castShadow = true;
  const inkCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.042, 0.03, 12)), brassMat);
  inkCollar.position.y = 0.11;
  inkwellGroup.add(inkBody, inkCollar);
  inkwellGroup.position.set(0.42, 0.015, -0.28);
  group.add(inkwellGroup);

  // Open ledger book
  const ledgerGroup = new THREE.Group();
  const coverMat = painted({ base: '#6e231c', variation: 0.4, pattern: 'plaster', grime: 0.4, size: 512, seed: 'desk:ledger' });
  const pageMat = painted({ base: '#f2e8cf', variation: 0.3, pattern: 'none', grime: 0.2, size: 512, seed: 'desk:pages' });
  const cover = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.56, 0.03, 0.42, 2, 0.01)), coverMat);
  cover.position.y = 0.015;
  cover.castShadow = true;
  const pages = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.52, 0.035, 0.38, 2, 0.01)), pageMat);
  pages.position.y = 0.032;
  ledgerGroup.add(cover, pages);
  ledgerGroup.position.set(-0.48, 0.015, 0.18);
  ledgerGroup.rotation.y = 0.22;
  group.add(ledgerGroup);

  // Stack of gold coins
  const coinGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.009, 14));
  for (let i = 0; i < 6; i++) {
    const coin = new THREE.Mesh(coinGeo, goldMat);
    coin.position.set(0.38 + (i % 2) * 0.015, 0.02 + i * 0.0095, 0.22);
    coin.castShadow = true;
    group.add(coin);
  }
  for (let i = 0; i < 4; i++) {
    const coin = new THREE.Mesh(coinGeo, goldMat);
    coin.position.set(0.46, 0.02 + i * 0.0095, 0.16);
    coin.castShadow = true;
    group.add(coin);
  }

  // Policy paper (id: "policy")
  const hasCustomPaper = opts.paperTitle !== undefined || opts.paperLines !== undefined;
  let policyLines;
  if (!hasCustomPaper) {
    policyLines = [
      { text: 'MARINE UNDERWRITERS', px: 42, y: 120, color: '#472c1d' },
      { text: 'POLICY:', px: 72, y: 270, color: '#1b1410' },
      { text: 'S.S. MARIGOLD', px: 84, y: 380, color: '#b53424' },
      { text: 'HULL & CARGO COVERED', px: 38, y: 500, color: '#3b2416' },
    ];
  } else {
    policyLines = [];
    let nextY = 200;
    if (opts.paperTitle) {
      const titleStr = String(opts.paperTitle);
      const colonIdx = titleStr.indexOf(':');
      if (colonIdx > 0 && colonIdx < titleStr.length - 1 && titleStr.length > 14) {
        policyLines.push({ text: titleStr.slice(0, colonIdx + 1).trim(), px: 64, y: 210, color: '#472c1d' });
        policyLines.push({ text: titleStr.slice(colonIdx + 1).trim(), px: 78, y: 325, color: '#1b1410' });
        nextY = 450;
      } else {
        policyLines.push({ text: titleStr, px: titleStr.length > 16 ? 64 : 78, y: 260, color: '#1b1410' });
        nextY = 390;
      }
    }
    if (Array.isArray(opts.paperLines)) {
      for (const line of opts.paperLines) {
        if (typeof line === 'string') {
          policyLines.push({ text: line, px: 44, y: nextY, color: '#3b2416' });
          nextY += 80;
        } else if (line && typeof line === 'object') {
          policyLines.push({ y: nextY, px: 44, color: '#3b2416', ...line });
          nextY += 80;
        }
      }
    }
  }

  const policyTex = trackMat(makeSignTexture({
    width: 1024,
    height: 1024,
    bg: '#ebdcb9',
    border: '#3b2416',
    borderWidth: 16,
    lines: policyLines,
  }));
  const policyGeo = trackGeo(new THREE.PlaneGeometry(0.62, 0.78));
  policyGeo.rotateX(-Math.PI / 2);
  const policyMat = trackMat(new THREE.MeshStandardMaterial({ map: policyTex, roughness: 0.78 }));
  const policyMesh = new THREE.Mesh(policyGeo, policyMat);
  policyMesh.userData.readable = 'policy';
  policyMesh.position.set(0.02, 0.022, 0.04);
  policyMesh.receiveShadow = true;
  group.add(policyMesh);

  // Red imprint decal (appears on stamp slam; default "INSURED")
  const stampText = opts.stampText ?? 'INSURED';
  const measureCtx = document.createElement('canvas').getContext('2d');
  let imprintPx = 88;
  const maxImprintWidth = (512 - 14 * 2) * 0.88;
  while (imprintPx > 12) {
    measureCtx.font = `bold ${imprintPx}px sans-serif`;
    if (measureCtx.measureText(stampText).width <= maxImprintWidth) break;
    imprintPx -= 2;
  }
  const imprintTex = trackMat(makeSignTexture({
    width: 512,
    height: 192,
    transparent: true,
    border: '#c82820',
    borderWidth: 14,
    lines: [{ text: stampText, px: imprintPx, y: 98, color: '#c82820' }],
  }));
  const imprintGeo = trackGeo(new THREE.PlaneGeometry(0.36, 0.14));
  imprintGeo.rotateX(-Math.PI / 2);
  const imprintMat = trackMat(new THREE.MeshBasicMaterial({
    map: imprintTex,
    transparent: true,
    depthWrite: false,
  }));
  const imprintMesh = new THREE.Mesh(imprintGeo, imprintMat);
  imprintMesh.userData.readable = 'stamp';
  imprintMesh.position.set(0.02, 0.026, 0.19);
  imprintMesh.rotation.y = -0.08;
  imprintMesh.visible = false;
  group.add(imprintMesh);

  // Ink splats on slam: irregular seeded ink blots scattered around the stamped word perimeter, never over any letter
  let splatSeed = 0x5f3759df;
  const splatRng = () => {
    splatSeed = (splatSeed * 1664525 + 1013904223) >>> 0;
    return splatSeed / 4294967296;
  };

  const splatMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xc82820,
    roughness: 0.24,
    metalness: 0.05,
  }));
  const splatGroup = new THREE.Group();
  splatGroup.visible = false;
  group.add(splatGroup);

  const splatEntries = [];
  const splatCount = 14;
  let attempts = 0;
  while (splatEntries.length < splatCount && attempts < 200) {
    attempts++;
    const dx = (splatRng() - 0.5) * 0.54;
    const dz = (splatRng() - 0.5) * 0.28;
    // Keep-out over the stamped word (imprintMesh is 0.36 x 0.14)
    if (Math.abs(dx) < 0.195 && Math.abs(dz) < 0.085) continue;

    const baseR = 0.009 + splatRng() * 0.007;
    const ptsCount = 12 + Math.floor(splatRng() * 9); // 12 to 20 points
    const pts = [];
    for (let j = 0; j < ptsCount; j++) {
      const ang = (j / ptsCount) * Math.PI * 2 + (splatRng() - 0.5) * (Math.PI / ptsCount);
      const r = baseR * (0.4 + splatRng() * 0.6); // 40% to 100% of base
      pts.push(new THREE.Vector2(Math.cos(ang) * r, Math.sin(ang) * r));
    }
    const blotShape = new THREE.Shape();
    blotShape.moveTo(pts[0].x, pts[0].y);
    blotShape.splineThru([...pts.slice(1), pts[0]]);
    const blotGeo = trackGeo(new THREE.ShapeGeometry(blotShape, 12));
    blotGeo.rotateX(-Math.PI / 2);

    const entryGroup = new THREE.Group();
    entryGroup.add(new THREE.Mesh(blotGeo, splatMat));

    // 1 to 3 tiny satellite droplets
    const satCount = 1 + Math.floor(splatRng() * 3);
    for (let s = 0; s < satCount; s++) {
      const satAng = splatRng() * Math.PI * 2;
      const satDist = baseR * (1.3 + splatRng() * 1.15);
      const satR = baseR * (0.18 + splatRng() * 0.22);
      const satGeo = trackGeo(new THREE.CircleGeometry(satR, 8));
      satGeo.rotateX(-Math.PI / 2);
      const satMesh = new THREE.Mesh(satGeo, splatMat);
      satMesh.position.set(Math.cos(satAng) * satDist, 0, Math.sin(satAng) * satDist);
      entryGroup.add(satMesh);
    }

    splatGroup.add(entryGroup);
    splatEntries.push({
      mesh: entryGroup,
      dx,
      dz,
      sc: 0.85 + splatRng() * 0.45,
      rotY: splatRng() * Math.PI * 2,
    });
  }

  function updateSplats(framesSinceSlam) {
    const dt = Math.max(0, framesSinceSlam / 30);
    const p = clamp(dt / 0.22, 0, 1);
    const arc = Math.sin(p * Math.PI) * 0.045;
    for (let i = 0; i < splatEntries.length; i++) {
      const { mesh, dx, dz, sc, rotY } = splatEntries[i];
      const sx = dx * (0.65 + 0.35 * p);
      const sz = dz * (0.65 + 0.35 * p);
      mesh.position.set(0.02 + sx, 0.027 + arc, 0.19 + sz);
      mesh.rotation.set(0, rotY, 0);
      mesh.scale.set(sc, 1, sc);
    }
  }

  // Rubber stamp prop (id: "stamp") with inkContour
  const stampGroup = new THREE.Group();
  const stampBaseGeo = trackGeo(new RoundedBoxGeometry(0.22, 0.06, 0.12, 2, 0.015));
  const stampHandleGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.042, 0.18, 12));
  const stampKnobGeo = trackGeo(new THREE.SphereGeometry(0.048, 12, 12));
  const stampWoodMat = painted({ base: '#9e4722', variation: 0.45, pattern: 'planks', grime: 0.3, size: 512, seed: 'desk:stamp' });
  const stampBase = new THREE.Mesh(stampBaseGeo, stampWoodMat);
  stampBase.position.y = 0.03;
  stampBase.castShadow = true;
  const stampHandle = new THREE.Mesh(stampHandleGeo, stampWoodMat);
  stampHandle.position.y = 0.14;
  stampHandle.castShadow = true;
  const stampKnob = new THREE.Mesh(stampKnobGeo, stampWoodMat);
  stampKnob.position.y = 0.24;
  stampGroup.add(
    stampBase, inkContour(stampBaseGeo, 0.008),
    stampHandle,
    stampKnob
  );
  // Offset outlines to match parts
  stampGroup.children[1].position.y = 0.03;
  stampGroup.position.set(0.02, 0.48, 0.19);
  stampGroup.rotation.y = -0.08;
  group.add(stampGroup);

  // Foreground wipe crate (id: "wipeCrate")
  const wipeCrateGeo = trackGeo(new RoundedBoxGeometry(0.55, 0.55, 0.55, 2, 0.03));
  const wipeCrateMat = painted({ base: '#c9783a', variation: 0.5, pattern: 'planks', grime: 0.45, size: 512, seed: 'desk:wipecrate' });
  const wipeCrateGroup = new THREE.Group();
  wipeCrateGroup.add(new THREE.Mesh(wipeCrateGeo, wipeCrateMat), inkContour(wipeCrateGeo, 0.014));
  wipeCrateGroup.position.set(-2.5, 0.55, 0.65);
  wipeCrateGroup.visible = false;
  group.add(wipeCrateGroup);

  let slamStartFrame = 99999;

  stampGroup.userData.applyAnim = (animList, tRel, fps = 30) => {
    let y = 0.48;
    let sx = 1;
    let sy = 1;
    let stamped = false;
    let visible = true;

    for (const a of animList || []) {
      if (a.do === 'slam') {
        const fRel = (tRel - (a.t ?? 0)) * fps;
        slamStartFrame = Math.round((a.t ?? 0) * fps) + 3;
        if (fRel >= 0 && fRel < 3) {
          // Down in 3 frames
          const k = clamp(fRel / 3, 0, 1);
          y = 0.48 - 0.455 * (k * k);
        } else if (fRel >= 3 && fRel < 5) {
          // Squash on paper
          y = 0.025;
          sy = 0.78;
          sx = 1.15;
          stamped = true;
        } else if (fRel >= 5 && fRel < 13) {
          // Lift straight up and out of frame within 8 frames
          const k = clamp((fRel - 5) / 8, 0, 1);
          y = 0.025 + 2.625 * ease.outCubic(k);
          stamped = true;
        } else if (fRel >= 13) {
          y = 2.65;
          stamped = true;
          visible = false;
        }
      }
    }

    stampGroup.visible = visible;
    stampGroup.position.y = y;
    stampGroup.scale.set(sx, sy, sx);
    const cast = visible && y < 0.7;
    stampBase.castShadow = cast;
    stampHandle.castShadow = cast;
    imprintMesh.visible = stamped;
    splatGroup.visible = stamped;
  };

  wipeCrateGroup.userData.applyAnim = (animList, tRel) => {
    for (const a of animList || []) {
      if (a.do === 'wipe') {
        const dur = Math.max(0.001, a.dur ?? 0.25);
        const k = clamp((tRel - (a.t ?? 0)) / dur, 0, 1);
        wipeCrateGroup.visible = k > 0 && k < 1;
        wipeCrateGroup.position.x = -1.8 + k * 3.6;
      }
    }
  };

  function applyProps(propSpecs, tRel, fps = 30) {
    for (const ps of propSpecs || []) {
      if (ps.id === 'stamp') stampGroup.userData.applyAnim(ps.anim, tRel, fps);
      if (ps.id === 'wipeCrate') wipeCrateGroup.userData.applyAnim(ps.anim, tRel, fps);
    }
  }

  function update(tSec, frame) {
    const f = typeof frame === 'number' ? frame : Math.round(tSec * 30);
    updateSplats(Math.max(0, f - slamStartFrame));
  }

  return {
    group,
    anchors: {
      'desk.center': [0, 0.02, 0.05],
      'desk.stamp': [0.02, 0.025, 0.19],
    },
    props: {
      policy: policyMesh,
      stamp: stampGroup,
      wipeCrate: wipeCrateGroup,
    },
    applyProps,
    update,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}

export function buildHall(opts = {}, ctx = {}) {
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  const panelMat = painted({
    base: '#3b2418',
    variation: 0.55,
    pattern: 'planks',
    grime: 0.5,
    ink: 0,
    size: 1024,
    seed: 'hall:panel',
    roughness: 0.72,
    repeat: [3, 2],
  });
  const upperWallMat = painted({
    base: '#d8cbb0',
    variation: 0.5,
    pattern: 'plaster',
    grime: 0.35,
    ink: 0,
    size: 1024,
    seed: 'hall:wall',
    roughness: 0.85,
  });
  const floorMat = painted({
    base: '#543524',
    variation: 0.5,
    pattern: 'planks',
    grime: 0.4,
    ink: 0,
    size: 1024,
    seed: 'hall:floor',
    roughness: 0.65,
    repeat: [4, 4],
  });
  const benchMat = painted({
    base: '#1f5e41',
    variation: 0.45,
    pattern: 'plaster',
    grime: 0.35,
    ink: 0,
    size: 512,
    seed: 'hall:bench',
    roughness: 0.74,
  });
  const carpetMat = painted({
    base: '#9c2c24',
    variation: 0.4,
    pattern: 'none',
    grime: 0.35,
    ink: 0,
    size: 512,
    seed: 'hall:carpet',
    roughness: 0.88,
  });

  // Floor
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(12, 14)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Red carpet runner
  const carpet = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.6, 0.02, 10, 1, 0.005)), carpetMat);
  carpet.position.set(0, 0.01, -1.0);
  carpet.receiveShadow = true;
  group.add(carpet);

  // Back wall (wainscot + upper plaster)
  const backWainscot = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(12, 2.2, 0.25, 2, 0.03)), panelMat);
  backWainscot.position.set(0, 1.1, -5.5);
  backWainscot.receiveShadow = true;
  const backUpper = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(12, 4.0, 0.25, 2, 0.03)), upperWallMat);
  backUpper.position.set(0, 4.2, -5.5);
  backUpper.receiveShadow = true;
  group.add(backWainscot, backUpper);

  // Right wall with tall window cutout frame
  const rightWall = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.25, 6.2, 14, 2, 0.03)), panelMat);
  rightWall.position.set(4.5, 3.1, -1.0);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // Tall glowing window on right wall
  const windowGlowMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfff5e0,
    emissive: 0xfff1dc,
    emissiveIntensity: 1.6,
  }));
  const windowPane = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.12, 3.2, 1.8, 2, 0.02)), windowGlowMat);
  windowPane.position.set(4.36, 3.6, -1.4);
  group.add(windowPane);

  // Receding green benches (4 rows on left & right)
  const benchGeo = trackGeo(new RoundedBoxGeometry(2.4, 0.55, 0.65, 2, 0.04));
  const benchBackGeo = trackGeo(new RoundedBoxGeometry(2.4, 0.65, 0.14, 2, 0.03));
  for (let r = 0; r < 4; r++) {
    const bz = -1.5 - r * 1.1;
    for (const bx of [-2.4, 2.4]) {
      const bSeat = new THREE.Mesh(benchGeo, benchMat);
      bSeat.position.set(bx, 0.28, bz);
      bSeat.castShadow = true;
      bSeat.receiveShadow = true;
      const bBack = new THREE.Mesh(benchBackGeo, benchMat);
      bBack.position.set(bx, 0.72, bz - 0.26);
      bBack.castShadow = true;
      group.add(bSeat, bBack);
    }
  }

  // Lectern in center-front
  const lecternGroup = new THREE.Group();
  const lecBodyGeo = trackGeo(new RoundedBoxGeometry(0.85, 1.15, 0.65, 3, 0.04));
  const lecTopGeo = trackGeo(new RoundedBoxGeometry(0.98, 0.1, 0.78, 2, 0.02));
  const lecBody = new THREE.Mesh(lecBodyGeo, panelMat);
  lecBody.position.y = 0.58;
  lecBody.castShadow = true;
  lecBody.receiveShadow = true;
  const lecTop = new THREE.Mesh(lecTopGeo, panelMat);
  lecTop.position.set(0, 1.18, 0.04);
  lecTop.rotation.x = 0.18;
  lecTop.castShadow = true;
  lecternGroup.add(lecBody, lecTop);
  lecternGroup.position.set(0, 0, -0.4);
  group.add(lecternGroup);

  // Optional brass nameplate on lectern front
  let nameplateGroup = null;
  if (opts.nameplate) {
    const plateStr = String(opts.nameplate);
    const measureCtx = document.createElement('canvas').getContext('2d');
    let platePx = 68;
    const maxPlateW = (1024 - 24 * 2) * 0.88;
    while (platePx > 20) {
      measureCtx.font = `800 ${platePx}px sans-serif`;
      if (measureCtx.measureText(plateStr).width <= maxPlateW) break;
      platePx -= 2;
    }
    const plateTex = trackMat(makeSignTexture({
      width: 1024,
      height: 256,
      bg: '#d9a83e',
      border: '#3b2416',
      borderWidth: 16,
      lines: [{ text: plateStr, px: platePx, y: 128, color: '#1c120d', weight: '800' }],
    }));
    const plateBrassMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xd9a83e,
      roughness: 0.34,
      metalness: 0.35,
    }));
    const plateFaceMat = trackMat(new THREE.MeshStandardMaterial({
      map: plateTex,
      roughness: 0.38,
      metalness: 0.25,
    }));

    nameplateGroup = new THREE.Group();
    const plateBack = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.78, 0.2, 0.022, 2, 0.005)),
      plateBrassMat
    );
    plateBack.castShadow = true;
    const plateFace = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.75, 0.18)),
      plateFaceMat
    );
    plateFace.position.z = 0.012;
    plateFace.userData.readable = 'nameplate';
    nameplateGroup.add(plateBack, plateFace);
    nameplateGroup.position.set(0, 0.86, 0.335);
    lecternGroup.add(nameplateGroup);
  }

  // Gavel prop on lectern top (id: "gavel") with slam anim + dust puff
  const gavelGroup = new THREE.Group();
  const gavelWoodMat = painted({
    base: '#7a3d1e',
    variation: 0.45,
    pattern: 'planks',
    grime: 0.3,
    size: 512,
    seed: 'hall:gavel',
    roughness: 0.58,
  });
  const soundBlockGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.032, 16));
  const soundBlock = new THREE.Mesh(soundBlockGeo, gavelWoodMat);
  soundBlock.position.set(0, 0.016, -0.14);
  soundBlock.castShadow = true;
  soundBlock.receiveShadow = true;
  gavelGroup.add(soundBlock);

  const gavelPivot = new THREE.Group();
  gavelPivot.position.set(0, 0.055, 0.08);
  const handleGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.017, 0.24, 10));
  handleGeo.rotateX(Math.PI / 2);
  const handleMesh = new THREE.Mesh(handleGeo, gavelWoodMat);
  handleMesh.position.set(0, 0, -0.1);
  handleMesh.castShadow = true;
  const handleOut = inkContour(handleGeo, 0.004);
  handleOut.position.copy(handleMesh.position);

  const headGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.12, 12));
  headGeo.rotateZ(Math.PI / 2);
  const headMesh = new THREE.Mesh(headGeo, gavelWoodMat);
  headMesh.position.set(0, 0, -0.22);
  headMesh.castShadow = true;
  const headOut = inkContour(headGeo, 0.005);
  headOut.position.copy(headMesh.position);

  gavelPivot.add(handleMesh, handleOut, headMesh, headOut);
  gavelGroup.add(gavelPivot);

  // Dust puff on gavel hit (14 instanced specks)
  const puffCount = 14;
  const puffGeo = trackGeo(new THREE.IcosahedronGeometry(0.028, 0));
  const puffMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xeae0cc,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  }));
  const puffMesh = new THREE.InstancedMesh(puffGeo, puffMat, puffCount);
  puffMesh.frustumCulled = false;
  puffMesh.visible = false;
  gavelGroup.add(puffMesh);

  const puffRand = rng('hall:gavelPuff');
  const puffSeeds = [];
  for (let i = 0; i < puffCount; i++) {
    const a = (i / puffCount) * Math.PI * 2 + (puffRand() - 0.5) * 0.3;
    puffSeeds.push({
      dx: Math.cos(a) * (0.14 + puffRand() * 0.14),
      dz: Math.sin(a) * (0.14 + puffRand() * 0.14),
      vy: 0.06 + puffRand() * 0.09,
      sc: 0.65 + puffRand() * 0.7,
    });
  }
  const puffDummy = new THREE.Object3D();

  gavelGroup.position.set(0.28, 1.24, -0.30);
  gavelGroup.rotation.x = 0.18;
  if (opts.gavel) group.add(gavelGroup); // opt-in: older films have no gavel

  // Scroll prop (id: "scroll") with inkContour and "unroll" animation
  const scrollGroup = new THREE.Group();
  const scrollLines = opts.scrollText
    ? (() => {
        const txt = String(opts.scrollText);
        if (txt.includes('\n')) {
          const parts = txt.split('\n').map((s) => s.trim()).filter(Boolean);
          return parts.map((p, idx) => ({
            text: p,
            px: 88,
            y: 256 + (idx - (parts.length - 1) * 0.5) * 110,
            color: idx === 0 ? '#b53424' : '#1b1410',
          }));
        }
        return [{ text: txt, px: txt.length > 12 ? 76 : 124, y: 260, color: '#b53424' }];
      })()
    : [
        { text: 'BILL OF SAFETY', px: 54, y: 110, color: '#472c1d' },
        { text: 'NO MORE', px: 96, y: 245, color: '#b53424' },
        { text: 'COFFIN SHIPS', px: 96, y: 365, color: '#1b1410' },
      ];
  const scrollTex = trackMat(makeSignTexture({
    width: 1024,
    height: 512,
    bg: '#f5e9c9',
    border: '#5c3a21',
    borderWidth: 14,
    lines: scrollLines,
  }));
  const scrollSheetGeo = trackGeo(new THREE.PlaneGeometry(0.82, 0.52));
  const scrollSheetMat = trackMat(new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: scrollTex },
      uUnroll: { value: 1.0 },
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
      uniform float uUnroll;
      varying vec2 vUv;
      void main() {
        if (1.0 - vUv.y > uUnroll) discard;
        gl_FragColor = texture2D(uMap, vUv);
      }
    `,
    side: THREE.DoubleSide,
  }));
  const scrollSheet = new THREE.Mesh(scrollSheetGeo, scrollSheetMat);
  scrollSheet.userData.readable = 'scroll';
  scrollSheet.castShadow = true;

  const rodGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 12));
  rodGeo.rotateZ(Math.PI / 2);
  const rodMat = painted({ base: '#8c5828', variation: 0.4, pattern: 'planks', size: 512, seed: 'hall:rod' });
  const topRod = new THREE.Mesh(rodGeo, rodMat);
  topRod.position.y = 0.26;
  const botRod = new THREE.Mesh(rodGeo, rodMat);
  botRod.position.y = -0.26;

  scrollGroup.add(
    scrollSheet,
    topRod, inkContour(rodGeo, 0.008),
    botRod
  );
  scrollGroup.children[2].position.y = 0.26;
  scrollGroup.position.set(0, 1.32, 0.02);
  scrollGroup.rotation.x = -0.22;
  if (opts.scroll !== false) group.add(scrollGroup); // straw-hat hides the plimsoll scroll

  // Optional banner over the benches (default none)
  let bannerGroup = null;
  if (opts.bannerText) {
    const bannerStr = String(opts.bannerText);
    const bannerTex = trackMat(makeSignTexture({
      width: 1536,
      height: 256,
      bg: '#7a201b',
      border: '#d9a83e',
      borderWidth: 16,
      lines: [{ text: bannerStr, px: bannerStr.length > 20 ? 72 : 88, y: 128, color: '#f5e9c9' }],
    }));
    bannerGroup = new THREE.Group();
    const bannerGeo = trackGeo(new THREE.PlaneGeometry(5.4, 0.9));
    const bannerMat = trackMat(new THREE.MeshStandardMaterial({
      map: bannerTex,
      roughness: 0.78,
      side: THREE.DoubleSide,
    }));
    const bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
    bannerMesh.userData.readable = 'banner';
    bannerMesh.castShadow = true;

    const bannerRodGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 5.65, 12));
    bannerRodGeo.rotateZ(Math.PI / 2);
    const bannerRod = new THREE.Mesh(bannerRodGeo, rodMat);
    bannerRod.position.y = 0.46;

    bannerGroup.add(bannerMesh, bannerRod);
    bannerGroup.position.set(0, 2.85, -3.8);
    group.add(bannerGroup);
  }

  scrollGroup.userData.applyAnim = (animList, tRel) => {
    let unroll = 1.0;
    for (const a of animList || []) {
      if (a.do === 'unroll') {
        const dur = Math.max(0.001, a.dur ?? 0.8);
        unroll = ease.outCubic(clamp((tRel - (a.t ?? 0)) / dur, 0, 1));
      }
    }
    scrollSheetMat.uniforms.uUnroll.value = Math.max(0.08, unroll);
    botRod.position.y = 0.26 - 0.52 * Math.max(0.08, unroll);
  };

  gavelGroup.userData.applyAnim = (animList, tRel, fps = 30) => {
    const fRate = fps || 30;
    let rotX = 0;
    let hitFrames = -1;

    for (const a of animList || []) {
      if (a.do === 'slam') {
        const fRel = (tRel - (a.t ?? 0)) * fRate;
        if (fRel >= 0 && fRel < 6) {
          // Raise 6 frames
          rotX = ease.outCubic(fRel / 6) * 0.95;
        } else if (fRel >= 6 && fRel < 8) {
          // Hit in 2 frames
          const k = (fRel - 6) / 2;
          rotX = lerp(0.95, 0, k * k);
        } else if (fRel >= 8 && fRel < 13) {
          // Small bounce
          const k = (fRel - 8) / 5;
          rotX = Math.sin(k * Math.PI) * 0.16;
          hitFrames = fRel - 8;
        } else if (fRel >= 13) {
          rotX = 0;
          hitFrames = fRel - 8;
        }
      }
    }

    gavelPivot.rotation.x = rotX;
    if (hitFrames >= 0 && hitFrames < 14) {
      puffMesh.visible = true;
      const p = clamp(hitFrames / 14, 0, 1);
      for (let i = 0; i < puffCount; i++) {
        const ps = puffSeeds[i];
        const sc = ps.sc * (1.0 - p * 0.85) * Math.sin(Math.min(1, p * 2.5) * Math.PI * 0.5);
        puffDummy.position.set(ps.dx * p, 0.03 + ps.vy * Math.sin(p * Math.PI), -0.14 + ps.dz * p);
        puffDummy.scale.setScalar(Math.max(0.001, sc));
        puffDummy.updateMatrix();
        puffMesh.setMatrixAt(i, puffDummy.matrix);
      }
      puffMesh.instanceMatrix.needsUpdate = true;
    } else {
      puffMesh.visible = false;
    }
  };

  const hallAnchors = {
      'hall.lectern': [0, 0, -0.4],
      'hall.speaker': [0, 0, -1.0],
      'hall.benches': [-2.4, 0, -2.0],
      'hall.lectern.top': [-0.15, 1.25, -0.35],
  };
  const hats = opts.hats ? createLooseHats(opts.hats, { anchors: hallAnchors }) : null;
  if (hats) group.add(hats.group);

  function applyProps(propSpecs, tRel, fps = 30) {
    for (const ps of propSpecs || []) {
      if (ps.id === 'hats' && hats) hats.applyAnim(ps.anim, tRel);
      if (ps.id === 'scroll') scrollGroup.userData.applyAnim(ps.anim, tRel);
      if (ps.id === 'gavel') gavelGroup.userData.applyAnim(ps.anim, tRel, fps);
    }
  }

  function update() {}

  return {
    group,
    anchors: hallAnchors,
    props: {
      scroll: scrollGroup,
      lectern: lecternGroup,
      gavel: gavelGroup,
      ...(nameplateGroup ? { nameplate: nameplateGroup } : {}),
      ...(bannerGroup ? { banner: bannerGroup } : {}),
    },
    applyProps,
    update,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
