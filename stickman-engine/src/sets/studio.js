import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted } from '../materials/painted.js';
import { emitter } from '../fx/particles.js';
import { clamp, rng } from '../core/time.js';
import { makeSignTexture } from './sign.js';

function makeCurtainTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rand = rng('studio:curtain');

  ctx.fillStyle = '#152c54';
  ctx.fillRect(0, 0, 512, 512);

  // Vertical pleat shading + harvest gold stripes
  const pleats = 16;
  const pleatW = 512 / pleats;
  for (let i = 0; i < pleats; i++) {
    const x = i * pleatW;
    const grad = ctx.createLinearGradient(x, 0, x + pleatW, 0);
    grad.addColorStop(0, 'rgba(6, 12, 28, 0.45)');
    grad.addColorStop(0.5, 'rgba(42, 78, 138, 0.28)');
    grad.addColorStop(1, 'rgba(6, 12, 28, 0.45)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, pleatW, 512);

    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(217, 164, 56, 0.72)';
      ctx.fillRect(x + pleatW * 0.44, 0, pleatW * 0.12, 512);
    }
  }

  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(rand() * 512, rand() * 512, 3, 18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.needsUpdate = true;
  return tex;
}

function makeSkylineTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rand = rng('studio:skyline');

  const skyGrad = ctx.createLinearGradient(0, 0, 0, 512);
  skyGrad.addColorStop(0, '#0b142c');
  skyGrad.addColorStop(0.65, '#182b56');
  skyGrad.addColorStop(1, '#2a3d72');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle stars
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = `rgba(240, 244, 255, ${(0.25 + rand() * 0.55).toFixed(2)})`;
    ctx.fillRect(rand() * 1024, rand() * 240, 2.5, 2.5);
  }

  // City buildings with lit 1973 warm windows
  let bx = 0;
  while (bx < 1024) {
    const bw = 42 + Math.floor(rand() * 68);
    const bh = 140 + Math.floor(rand() * 220);
    const by = 512 - bh;
    ctx.fillStyle = rand() > 0.5 ? '#10182b' : '#141f38';
    ctx.fillRect(bx, by, bw - 3, bh);

    for (let wy = by + 16; wy < 492; wy += 18) {
      for (let wx = bx + 8; wx < bx + bw - 14; wx += 14) {
        if (rand() > 0.42) {
          ctx.fillStyle = rand() > 0.25 ? '#ffd478' : '#8ec4ff';
          ctx.fillRect(wx, wy, 7, 10);
        }
      }
    }
    bx += bw;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makePlaidTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#5c3824';
  ctx.fillRect(0, 0, 512, 512);

  const step = 64;
  for (let i = 0; i < 512; i += step) {
    ctx.fillStyle = 'rgba(201, 82, 30, 0.35)';
    ctx.fillRect(i, 0, 20, 512);
    ctx.fillRect(0, i, 512, 20);

    ctx.fillStyle = 'rgba(212, 154, 40, 0.32)';
    ctx.fillRect(i + 32, 0, 8, 512);
    ctx.fillRect(0, i + 32, 512, 8);

    ctx.fillStyle = 'rgba(38, 22, 14, 0.32)';
    ctx.fillRect(i + 48, 0, 6, 512);
    ctx.fillRect(0, i + 48, 512, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  return tex;
}

function makeTvScreenTexture(tvText) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  // Blue-white CRT glow backdrop
  const bg = ctx.createRadialGradient(256, 192, 30, 256, 192, 300);
  bg.addColorStop(0, '#cfe6ff');
  bg.addColorStop(0.55, '#5a8fd6');
  bg.addColorStop(1, '#182b52');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 384);

  // Studio curtain stripes in background
  ctx.fillStyle = 'rgba(20, 40, 82, 0.55)';
  for (let x = 0; x < 512; x += 32) {
    ctx.fillRect(x, 0, 14, 384);
  }

  // LATE NIGHT sign on screen
  ctx.fillStyle = '#18100c';
  ctx.fillRect(136, 36, 240, 56);
  ctx.strokeStyle = '#ffd278';
  ctx.lineWidth = 4;
  ctx.strokeRect(136, 36, 240, 56);
  ctx.fillStyle = '#ffe6a3';
  ctx.font = '900 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LATE NIGHT', 256, 65);

  // Host silhouette behind desk
  ctx.fillStyle = '#141a2b';
  ctx.beginPath();
  ctx.arc(256, 178, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(222, 212, 68, 56);

  // Studio desk silhouette
  ctx.fillStyle = '#2b1b12';
  ctx.fillRect(110, 258, 292, 92);
  ctx.fillStyle = '#4a2e1d';
  ctx.fillRect(102, 252, 308, 12);

  // Optional tvText banner
  if (tvText) {
    ctx.fillStyle = 'rgba(14, 18, 32, 0.86)';
    ctx.fillRect(36, 312, 440, 48);
    ctx.fillStyle = '#fdfcfb';
    ctx.font = '800 26px sans-serif';
    ctx.fillText(String(tvText), 256, 336);
  }

  // CRT scanlines
  ctx.fillStyle = 'rgba(10, 16, 28, 0.16)';
  for (let y = 0; y < 384; y += 6) {
    ctx.fillRect(0, y, 512, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeGeometricArtTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#efe2c4';
  ctx.fillRect(0, 0, 512, 384);

  // 1973 geometric circles & arcs in burnt orange, avocado, harvest gold
  ctx.fillStyle = '#c9521e';
  ctx.beginPath();
  ctx.arc(170, 192, 110, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#d49a28';
  ctx.beginPath();
  ctx.arc(330, 150, 86, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5c7a38';
  ctx.fillRect(240, 210, 180, 110);

  ctx.strokeStyle = '#3b2416';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 484, 356);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildStudio(opts = {}, ctx = {}) {
  const laughsOpt = opts.laughs === true;
  const tvText = opts.tvText !== undefined ? String(opts.tvText) : '';

  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  // =========================================================================
  // ZONE 1: LATE-NIGHT STUDIO STAGE (centered around [0, 0, 0])
  // =========================================================================
  const stageGroup = new THREE.Group();
  group.add(stageGroup);

  const stageFloorMat = painted({
    base: '#232028',
    variation: 0.45,
    pattern: 'plates',
    grime: 0.4,
    size: 1024,
    seed: 'studio:stageFloor',
    roughness: 0.72,
    repeat: [3, 3],
  });
  const deskWoodMat = painted({
    base: '#5c2d18',
    variation: 0.5,
    pattern: 'planks',
    grime: 0.35,
    size: 1024,
    seed: 'studio:deskWood',
    roughness: 0.55,
  });
  const trimWoodMat = painted({
    base: '#8c4a24',
    variation: 0.4,
    pattern: 'planks',
    grime: 0.25,
    size: 512,
    seed: 'studio:trimWood',
    roughness: 0.52,
  });
  const orangeFabricMat = painted({
    base: '#c85a24',
    variation: 0.45,
    pattern: 'plaster',
    grime: 0.3,
    size: 512,
    seed: 'studio:orangeFabric',
    roughness: 0.85,
  });
  const avocadoMat = painted({
    base: '#5a7638',
    variation: 0.4,
    pattern: 'plaster',
    grime: 0.25,
    size: 512,
    seed: 'studio:avocado',
    roughness: 0.82,
  });
  const goldMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xd9a438,
    roughness: 0.32,
    metalness: 0.45,
  }));
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xd0d6de,
    roughness: 0.22,
    metalness: 0.65,
  }));
  const darkMetalMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x1e2028,
    roughness: 0.45,
    metalness: 0.35,
  }));
  const bulbMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffe8a6,
    toneMapped: false,
  }));

  // Stage floor & raised dais
  const stageFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14, 14)), stageFloorMat);
  stageFloor.rotation.x = -Math.PI / 2;
  stageFloor.receiveShadow = true;
  stageGroup.add(stageFloor);

  const dais = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(6.8, 0.12, 3.8, 2, 0.02)),
    deskWoodMat
  );
  dais.position.set(0, 0.06, -1.8);
  dais.receiveShadow = true;
  stageGroup.add(dais);

  // Stage rug under desk & guest chair
  const stageRug = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(4.8, 0.02, 2.7, 1, 0.01)),
    orangeFabricMat
  );
  stageRug.position.set(0.2, 0.13, -1.7);
  stageRug.receiveShadow = true;
  stageGroup.add(stageRug);

  // Curtain & Skyline backdrop
  const curtainTex = trackMat(makeCurtainTexture());
  const curtainMat = trackMat(new THREE.MeshStandardMaterial({ map: curtainTex, roughness: 0.88 }));
  const backCurtainL = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4, 4.4)), curtainMat);
  backCurtainL.position.set(-2.9, 2.2, -3.55);
  const backCurtainR = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4, 4.4)), curtainMat);
  backCurtainR.position.set(2.9, 2.2, -3.55);
  const topValance = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(9.4, 1.0)), curtainMat);
  topValance.position.set(0, 3.9, -3.5);
  stageGroup.add(backCurtainL, backCurtainR, topValance);

  const skyTex = trackMat(makeSkylineTexture());
  const skyMat = trackMat(new THREE.MeshStandardMaterial({
    map: skyTex,
    emissive: 0x3b5898,
    emissiveMap: skyTex,
    emissiveIntensity: 0.55,
    roughness: 0.75,
  }));
  const skyline = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.6, 3.4)), skyMat);
  skyline.position.set(0, 1.9, -3.65);
  stageGroup.add(skyline);

  // "LATE NIGHT" bulb sign
  const signTex = trackMat(makeSignTexture({
    width: 1024,
    height: 256,
    bg: '#1c120d',
    border: '#d9a438',
    borderWidth: 16,
    lines: [{ text: 'LATE NIGHT', px: 124, y: 132, color: '#ffe6a3', stroke: '#8c4a18', strokePx: 6 }],
  }));
  const signFrame = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(2.55, 0.68, 0.1, 2, 0.02)),
    darkMetalMat
  );
  signFrame.position.set(0, 2.55, -3.45);
  const signFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.4, 0.58)),
    trackMat(new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: 0xffd278,
      emissiveMap: signTex,
      emissiveIntensity: 0.85,
      roughness: 0.45,
    }))
  );
  signFace.userData.readable = 'late-night-sign';
  signFace.position.set(0, 2.55, -3.39);
  stageGroup.add(signFrame, signFace);

  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.026, 8, 8));
  for (let i = 0; i < 12; i++) {
    const bx = -1.1 + (i / 11) * 2.2;
    const topBulb = new THREE.Mesh(bulbGeo, bulbMat);
    topBulb.position.set(bx, 2.86, -3.38);
    const botBulb = new THREE.Mesh(bulbGeo, bulbMat);
    botBulb.position.set(bx, 2.24, -3.38);
    stageGroup.add(topBulb, botBulb);
  }

  // Host desk (at z = -1.6)
  const deskGroup = new THREE.Group();
  const deskBody = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.75, 0.72, 0.72, 2, 0.025)),
    deskWoodMat
  );
  deskBody.position.y = 0.36;
  deskBody.castShadow = true;
  deskBody.receiveShadow = true;
  const deskTop = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.86, 0.06, 0.82, 2, 0.02)),
    trimWoodMat
  );
  deskTop.position.y = 0.75;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  const deskTrim = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.5, 0.48, 0.03, 1, 0.01)),
    goldMat
  );
  deskTrim.position.set(0, 0.38, 0.365);
  deskGroup.add(deskBody, deskTop, deskTrim);
  deskGroup.position.set(0, 0.12, -1.6);
  stageGroup.add(deskGroup);

  // Desk props (mic, mug, coaster, script sheets, pen holder, ashtray, nameplate)
  // 1. Short desk microphone
  const micGroup = new THREE.Group();
  const micBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.025, 14)), chromeMat);
  micBase.position.y = 0.012;
  const micStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.014, 0.16, 10)), chromeMat);
  micStem.position.y = 0.10;
  const micHead = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.065, 0.09, 0.045, 2, 0.015)), chromeMat);
  micHead.position.y = 0.21;
  micHead.castShadow = true;
  micGroup.add(micBase, micStem, micHead);
  micGroup.position.set(-0.18, 0.90, -1.42);
  stageGroup.add(micGroup);

  // 2. Coffee mug + coaster
  const coaster = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.01, 14)), avocadoMat);
  coaster.position.set(0.28, 0.905, -1.46);
  const mugMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4e8c8, roughness: 0.35 }));
  const mugBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.038, 0.10, 14)), mugMat);
  mugBody.position.set(0.28, 0.96, -1.46);
  mugBody.castShadow = true;
  const mugHandle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.025, 0.007, 6, 12, Math.PI)), mugMat);
  mugHandle.position.set(0.322, 0.96, -1.46);
  mugHandle.rotation.z = -Math.PI / 2;
  stageGroup.add(coaster, mugBody, mugHandle);

  // 3. Stack of script / cue-card sheets
  const paperMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf6eed8, roughness: 0.85 }));
  for (let i = 0; i < 3; i++) {
    const sheet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.006, 0.32)), paperMat);
    sheet.position.set(0.02 + i * 0.008, 0.903 + i * 0.007, -1.56);
    sheet.rotation.y = (i - 1) * 0.09;
    stageGroup.add(sheet);
  }

  // 4. Pen cup + pen + desk ashtray
  const penCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.032, 0.10, 12)), goldMat);
  penCup.position.set(0.58, 0.95, -1.72);
  const penStick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.15, 8)), darkMetalMat);
  penStick.position.set(0.59, 1.01, -1.72);
  penStick.rotation.z = -0.22;
  const ashtray = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.055, 0.028, 12)), chromeMat);
  ashtray.position.set(-0.52, 0.914, -1.52);
  stageGroup.add(penCup, penStick, ashtray);

  // 5. Host chair behind desk
  const hostChair = new THREE.Group();
  const hcSeat = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.52, 0.09, 0.5, 2, 0.02)), orangeFabricMat);
  hcSeat.position.y = 0.46;
  const hcBack = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.50, 0.56, 0.09, 2, 0.02)), orangeFabricMat);
  hcBack.position.set(0, 0.76, -0.22);
  const hcPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.44, 10)), chromeMat);
  hcPost.position.y = 0.22;
  hostChair.add(hcSeat, hcBack, hcPost);
  hostChair.position.set(0, 0.12, -2.28);
  stageGroup.add(hostChair);

  // 6. Guest armchair + side table + potted fern + tumbler
  const guestChair = new THREE.Group();
  const gcSeat = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.68, 0.18, 0.64, 2, 0.03)), orangeFabricMat);
  gcSeat.position.y = 0.36;
  gcSeat.castShadow = true;
  const gcBack = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.68, 0.58, 0.16, 2, 0.03)), orangeFabricMat);
  gcBack.position.set(0, 0.68, -0.24);
  gcBack.castShadow = true;
  for (const ax of [-0.30, 0.30]) {
    const arm = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.12, 0.28, 0.60, 2, 0.02)), orangeFabricMat);
    arm.position.set(ax, 0.50, 0);
    guestChair.add(arm);
  }
  guestChair.add(gcSeat, gcBack);
  guestChair.position.set(1.48, 0.12, -1.45);
  guestChair.rotation.y = -0.35;
  stageGroup.add(guestChair);

  const sideTable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.26, 0.46, 16)), trimWoodMat);
  sideTable.position.set(2.22, 0.35, -1.65);
  sideTable.castShadow = true;
  const tumbler = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.035, 0.11, 12)), chromeMat);
  tumbler.position.set(2.16, 0.635, -1.62);
  stageGroup.add(sideTable, tumbler);

  // Potted studio fern on left side of stage
  const planter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.16, 0.38, 14)), goldMat);
  planter.position.set(-1.55, 0.31, -2.15);
  planter.castShadow = true;
  stageGroup.add(planter);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.42, 6)), avocadoMat);
    leaf.position.set(-1.55 + Math.cos(ang) * 0.12, 0.62, -2.15 + Math.sin(ang) * 0.12);
    leaf.rotation.z = -Math.cos(ang) * 0.45;
    leaf.rotation.x = Math.sin(ang) * 0.45;
    stageGroup.add(leaf);
  }

  // Overhead studio lighting truss & 3 Fresnel spotlights
  const truss = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 5.2, 10)), darkMetalMat);
  truss.rotation.z = Math.PI / 2;
  truss.position.set(0, 3.6, -1.0);
  stageGroup.add(truss);
  for (const lx of [-1.4, 0, 1.4]) {
    const can = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 0.28, 12)), darkMetalMat);
    can.position.set(lx, 3.42, -1.0);
    can.rotation.x = 0.55;
    const lens = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.11, 12)), bulbMat);
    lens.position.set(lx, 3.34, -0.88);
    lens.rotation.x = 0.55;
    stageGroup.add(can, lens);
  }

  // Studio TV camera on pedestal at the side
  const tvCamGroup = new THREE.Group();
  const pedBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 16)), darkMetalMat);
  pedBase.position.y = 0.06;
  const pedCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.15, 12)), chromeMat);
  pedCol.position.y = 0.68;
  const camBody = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.36, 0.32, 0.54, 2, 0.02)), darkMetalMat);
  camBody.position.y = 1.38;
  camBody.castShadow = true;
  const camLens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.24, 14)), chromeMat);
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(0, 1.38, -0.36);
  const tallyMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff2b1c, toneMapped: false }));
  const tally = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 10, 10)), tallyMat);
  tally.position.set(0, 1.57, -0.18);
  tvCamGroup.add(pedBase, pedCol, camBody, camLens, tally);
  tvCamGroup.position.set(-2.15, 0, 1.05);
  tvCamGroup.rotation.y = -0.58;
  stageGroup.add(tvCamGroup);

  // Floor monitor wedge & coiled cable
  const monitor = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.46, 0.22, 0.34, 2, 0.02)), darkMetalMat);
  monitor.position.set(0.95, 0.11, 0.25);
  monitor.rotation.x = -0.35;
  const cable = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.016, 6, 20)), darkMetalMat);
  cable.rotation.x = Math.PI / 2;
  cable.position.set(-1.35, 0.02, 0.35);
  stageGroup.add(monitor, cable);

  // 3 rows of audience silhouettes (dark silhouettes, seeded, pure function of time)
  const audienceGroup = new THREE.Group();
  stageGroup.add(audienceGroup);
  const silMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x0e1018,
    roughness: 0.92,
  }));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.16, 14, 12));
  const shoulderGeo = trackGeo(new RoundedBoxGeometry(0.44, 0.30, 0.22, 2, 0.06));
  const audRand = rng('studio:audience');
  const audienceHeads = [];

  const rowSpecs = [
    { z: 1.25, baseY: 0.52, count: 6, span: 3.4 },
    { z: 2.05, baseY: 0.64, count: 6, span: 3.6 },
    { z: 2.85, baseY: 0.76, count: 5, span: 3.2 },
  ];
  for (let r = 0; r < rowSpecs.length; r++) {
    const spec = rowSpecs[r];
    for (let c = 0; c < spec.count; c++) {
      const u = spec.count > 1 ? c / (spec.count - 1) - 0.5 : 0;
      const ax = u * spec.span + (audRand() - 0.5) * 0.16;
      const az = spec.z + (audRand() - 0.5) * 0.08;
      const ay = spec.baseY + (audRand() - 0.5) * 0.05;

      const person = new THREE.Group();
      const shoulders = new THREE.Mesh(shoulderGeo, silMat);
      shoulders.position.y = -0.22;
      const head = new THREE.Mesh(headGeo, silMat);
      head.position.y = 0.06;
      person.add(shoulders, head);
      person.position.set(ax, ay, az);
      audienceGroup.add(person);

      audienceHeads.push({
        group: person,
        baseY: ay,
        phase: audRand() * Math.PI * 2,
        speed: 4.5 + audRand() * 3.0,
        amp: 0.025 + audRand() * 0.015,
      });
    }
  }

  let laughBoost = 0;
  let laughTime = 0;
  function updateAudience(t, boost) {
    const active = laughsOpt || boost > 0.001;
    for (const h of audienceHeads) {
      if (!active) {
        h.group.position.y = h.baseY;
        h.group.rotation.x = 0;
        continue;
      }
      const baseBob = laughsOpt ? Math.sin(t * h.speed + h.phase) * h.amp : 0;
      const laughWave = boost > 0.001 ? Math.abs(Math.sin(t * 13.0 + h.phase)) * 0.11 * boost : 0;
      h.group.position.y = h.baseY + baseBob + laughWave;
      h.group.rotation.x = boost > 0.001 ? -0.18 * boost * Math.abs(Math.sin(t * 11.0 + h.phase)) : 0;
    }
  }

  audienceGroup.userData.applyAnim = (animList, tRel) => {
    let boost = 0;
    for (const a of animList || []) {
      if (a.do === 'laugh') {
        const t0 = a.t ?? 0;
        const dur = Math.max(0.1, a.dur ?? 1.0);
        if (tRel >= t0 && tRel <= t0 + dur) {
          const p = (tRel - t0) / dur;
          boost = Math.sin(clamp(p, 0, 1) * Math.PI);
        }
      }
    }
    laughBoost = boost;
    laughTime = tRel;
    updateAudience(tRel, laughBoost);
  };

  // =========================================================================
  // ZONE 2: 1973 LIVING ROOM / DEN (centered at x = +80, 80 m from stage)
  // =========================================================================
  const DX = 80;
  const denGroup = new THREE.Group();
  denGroup.position.set(DX, 0, 0);
  group.add(denGroup);

  const denWallMat = painted({
    base: '#5c361e',
    variation: 0.5,
    pattern: 'planks',
    grime: 0.35,
    size: 1024,
    seed: 'studio:denWall',
    roughness: 0.68,
    repeat: [3, 2],
  });
  const denFloorMat = painted({
    base: '#4a2c1a',
    variation: 0.5,
    pattern: 'planks',
    grime: 0.4,
    size: 1024,
    seed: 'studio:denFloor',
    roughness: 0.65,
    repeat: [4, 4],
  });
  const rugMat = painted({
    base: '#c9521e',
    variation: 0.6,
    pattern: 'plaster',
    grime: 0.25,
    size: 512,
    seed: 'studio:shagRug',
    roughness: 0.9,
  });
  const plaidTex = trackMat(makePlaidTexture());
  const plaidMat = trackMat(new THREE.MeshStandardMaterial({ map: plaidTex, roughness: 0.85 }));

  // Room shell (7m x 7m x 3.2m)
  const denFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 7.2)), denFloorMat);
  denFloor.rotation.x = -Math.PI / 2;
  denFloor.receiveShadow = true;
  denGroup.add(denFloor);

  const denCeiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 7.2)), denWallMat);
  denCeiling.rotation.x = Math.PI / 2;
  denCeiling.position.y = 3.2;
  denGroup.add(denCeiling);

  const backWall = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7.2, 3.2, 0.16, 1, 0.01)), denWallMat);
  backWall.position.set(0, 1.6, -3.5);
  backWall.receiveShadow = true;
  const leftWall = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.16, 3.2, 7.2, 1, 0.01)), denWallMat);
  leftWall.position.set(-3.5, 1.6, 0);
  const rightWall = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.16, 3.2, 7.2, 1, 0.01)), denWallMat);
  rightWall.position.set(3.5, 1.6, 0);
  const frontWall = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7.2, 3.2, 0.16, 1, 0.01)), denWallMat);
  frontWall.position.set(0, 1.6, 3.5);
  denGroup.add(backWall, leftWall, rightWall, frontWall);

  // Orange shag rug
  const shagRug = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.8, 0.03, 2.7, 2, 0.01)), rugMat);
  shagRug.position.set(0, 0.015, -0.35);
  shagRug.receiveShadow = true;
  denGroup.add(shagRug);

  // Brown plaid sofa (at z = 1.35, facing -Z toward TV)
  const sofaGroup = new THREE.Group();
  const sofaBase = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.25, 0.28, 0.92, 2, 0.03)), plaidMat);
  sofaBase.position.y = 0.22;
  sofaBase.castShadow = true;
  sofaBase.receiveShadow = true;
  sofaGroup.add(sofaBase);
  for (let i = -1; i <= 1; i++) {
    const seatCush = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.64, 0.14, 0.78, 2, 0.03)), plaidMat);
    seatCush.position.set(i * 0.66, 0.41, -0.02);
    seatCush.castShadow = true;
    const backCush = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.64, 0.46, 0.18, 2, 0.03)), plaidMat);
    backCush.position.set(i * 0.66, 0.66, 0.34);
    backCush.castShadow = true;
    sofaGroup.add(seatCush, backCush);
  }
  for (const ax of [-1.05, 1.05]) {
    const arm = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.18, 0.38, 0.90, 2, 0.03)), plaidMat);
    arm.position.set(ax, 0.44, 0);
    arm.castShadow = true;
    sofaGroup.add(arm);
  }
  const pillow1 = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.32, 0.30, 0.12, 2, 0.03)), orangeFabricMat);
  pillow1.position.set(-0.78, 0.56, 0.18);
  pillow1.rotation.set(-0.2, 0.3, 0.15);
  const pillow2 = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.32, 0.30, 0.12, 2, 0.03)), avocadoMat);
  pillow2.position.set(0.78, 0.56, 0.18);
  pillow2.rotation.set(-0.2, -0.3, -0.15);
  sofaGroup.add(pillow1, pillow2);
  sofaGroup.position.set(0, 0, 1.35);
  denGroup.add(sofaGroup);

  // Coffee table + TV Guide + mug + snack bowl
  const coffeeTable = new THREE.Group();
  const ctTop = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.25, 0.05, 0.62, 2, 0.015)), trimWoodMat);
  ctTop.position.y = 0.40;
  ctTop.castShadow = true;
  ctTop.receiveShadow = true;
  coffeeTable.add(ctTop);
  for (const lx of [-0.52, 0.52]) {
    for (const lz of [-0.24, 0.24]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.018, 0.38, 8)), deskWoodMat);
      leg.position.set(lx, 0.19, lz);
      coffeeTable.add(leg);
    }
  }
  const tvGuide = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.20, 0.014, 0.26, 1, 0.004)), orangeFabricMat);
  tvGuide.position.set(-0.28, 0.432, 0.04);
  tvGuide.rotation.y = 0.18;
  const denMug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.036, 0.095, 12)), mugMat);
  denMug.position.set(0.34, 0.47, -0.06);
  const snackBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.07, 0.08, 14)), goldMat);
  snackBowl.position.set(0.06, 0.465, 0.06);
  coffeeTable.add(tvGuide, denMug, snackBowl);
  coffeeTable.position.set(0, 0, -0.22);
  denGroup.add(coffeeTable);

  // Side end table + warm table lamp
  const endTable = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.56, 0.55, 0.56, 2, 0.02)), deskWoodMat);
  endTable.position.set(1.80, 0.275, 1.25);
  endTable.castShadow = true;
  const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.24, 14)), avocadoMat);
  lampBase.position.set(1.80, 0.67, 1.25);
  const shadeMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xf0c868,
    emissive: 0xffa648,
    emissiveIntensity: 0.45,
    roughness: 0.72,
    side: THREE.DoubleSide,
  }));
  const lampShade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.28, 16, 1, true)), shadeMat);
  lampShade.position.set(1.80, 0.94, 1.25);
  const lampBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 10, 10)), bulbMat);
  lampBulb.position.set(1.80, 0.88, 1.25);
  denGroup.add(endTable, lampBase, lampShade, lampBulb);

  // Wooden Console TV with rabbit ears & glowing canvas screen (at z = -2.2)
  const tvGroup = new THREE.Group();
  const tvCab = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.38, 0.76, 0.54, 2, 0.025)), deskWoodMat);
  tvCab.position.y = 0.54;
  tvCab.castShadow = true;
  tvCab.receiveShadow = true;
  tvGroup.add(tvCab);
  for (const lx of [-0.56, 0.56]) {
    for (const lz of [-0.20, 0.20]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.018, 0.18, 8)), deskWoodMat);
      leg.position.set(lx, 0.09, lz);
      tvGroup.add(leg);
    }
  }
  const bezel = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.86, 0.62, 0.04, 2, 0.02)), darkMetalMat);
  bezel.position.set(-0.16, 0.56, 0.265);
  const tvTex = trackMat(makeTvScreenTexture(tvText));
  const tvScreenMat = trackMat(new THREE.MeshStandardMaterial({
    map: tvTex,
    emissive: 0xcfe6ff,
    emissiveMap: tvTex,
    emissiveIntensity: 1.15,
    roughness: 0.25,
  }));
  const tvScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.76, 0.54)), tvScreenMat);
  tvScreen.position.set(-0.16, 0.56, 0.29);
  tvScreen.userData.readable = 'tv-screen';
  tvGroup.add(bezel, tvScreen);

  // Speaker grille + 2 dials
  const grille = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.28, 0.36, 0.02, 1, 0.005)), goldMat);
  grille.position.set(0.46, 0.44, 0.27);
  tvGroup.add(grille);
  for (const dy of [0.72, 0.62]) {
    const dial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 12)), chromeMat);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0.46, dy, 0.28);
    tvGroup.add(dial);
  }

  // Rabbit ears
  const antBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 0.04, 12)), darkMetalMat);
  antBase.position.set(0, 0.94, 0);
  tvGroup.add(antBase);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.007, 0.01, 0.62, 8)), chromeMat);
    ear.position.set(sx * 0.16, 1.18, 0);
    ear.rotation.z = -sx * 0.52;
    tvGroup.add(ear);
  }
  tvGroup.position.set(0, 0, -2.2);
  denGroup.add(tvGroup);

  // Framed geometric painting on back wall
  const artTex = trackMat(makeGeometricArtTexture());
  const artFrame = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.16, 0.88, 0.05, 2, 0.01)), deskWoodMat);
  artFrame.position.set(-1.75, 1.72, -3.40);
  const artCanvas = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.04, 0.76)),
    trackMat(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.75 }))
  );
  artCanvas.position.set(-1.75, 1.72, -3.37);
  denGroup.add(artFrame, artCanvas);

  // Night window on back-right wall
  const nightSkyMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0f1a38, toneMapped: false }));
  const winPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.35, 1.25)), nightSkyMat);
  winPane.position.set(1.75, 1.72, -3.40);
  const winFrame = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.46, 1.36, 0.04, 1, 0.01)), trimWoodMat);
  winFrame.position.set(1.75, 1.72, -3.42);
  const mullionV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 1.25, 0.04)), trimWoodMat);
  mullionV.position.set(1.75, 1.72, -3.38);
  const mullionH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.04, 0.04)), trimWoodMat);
  mullionH.position.set(1.75, 1.72, -3.38);
  const moon = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.09, 14)), bulbMat);
  moon.position.set(2.05, 2.02, -3.39);
  denGroup.add(winFrame, winPane, mullionV, mullionH, moon);

  // Potted indoor plant + left wall credenza with books
  const denPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.14, 0.34, 14)), rugMat);
  denPot.position.set(-2.25, 0.17, -2.35);
  denGroup.add(denPot);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.07, 0.48, 6)), avocadoMat);
    frond.position.set(-2.25 + Math.cos(ang) * 0.08, 0.52, -2.35 + Math.sin(ang) * 0.08);
    frond.rotation.z = -Math.cos(ang) * 0.25;
    denGroup.add(frond);
  }

  const credenza = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.48, 0.78, 1.45, 2, 0.02)), deskWoodMat);
  credenza.position.set(-3.05, 0.39, -0.35);
  credenza.castShadow = true;
  denGroup.add(credenza);
  const bookColors = [0xc9521e, 0x5a7638, 0xd49a28, 0x244a7c];
  for (let i = 0; i < 4; i++) {
    const bMat = trackMat(new THREE.MeshStandardMaterial({ color: bookColors[i], roughness: 0.78 }));
    const book = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.26, 0.06)), bMat);
    book.position.set(-3.02, 0.91, -0.65 + i * 0.08);
    denGroup.add(book);
  }

  // Subtle dust motes in stage
  const dustFx = emitter('dust', {
    count: 45,
    origin: [0, 1.8, -1.0],
    spread: [5.5, 2.5, 4.5],
    size: 0.011,
    color: 0xffe4b5,
    seed: 'studio:dust',
  });
  stageGroup.add(dustFx.object);
  disposables.push(dustFx);

  const props = {
    audience: audienceGroup,
    tv: tvGroup,
    desk: deskGroup,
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
    const t = typeof tSec === 'number' ? tSec : f / 30;
    dustFx.update(f);

    // Pure-function TV screen flicker
    tvScreenMat.emissiveIntensity =
      1.12 + 0.12 * Math.sin(t * 23.0) + 0.07 * Math.sin(t * 41.0);

    // Pure-function audience bob (unless laugh anim is overriding)
    if (laughBoost <= 0.001) {
      updateAudience(t, 0);
    } else {
      updateAudience(laughTime, laughBoost);
    }
  }

  return {
    group,
    anchors: {
      'stage.desk': [0, 0.12, -2.15],
      'stage.centre': [0, 0, -0.6],
      'stage.audience': [0, 0, 2.0],
      'den.sofa': [DX, 0.44, 1.35],
      'den.tv': [DX - 0.16, 0.56, -1.91],
      'den.centre': [DX, 0, -0.3],
    },
    props,
    applyProps,
    update,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
