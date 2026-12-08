import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gloss } from '../materials/gloss.js';
import { clamp, ease, lerp, rng } from '../core/time.js';
import { createCrowd } from './crowd.js';
import { makeSignTexture } from './sign.js';

const ZONE_STAGE = [0, 0, 0];
const ZONE_NURSERY = [80, 0, 0];
const ZONE_SILENT = [160, 0, 0];
const ZONE_CINEMA = [240, 0, 0];

function addSolid(parent, mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function sortAnims(animList) {
  if (!Array.isArray(animList)) return [];
  return animList
    .filter((a) => a && a.do)
    .map((a, idx) => ({ a, idx, t: a.t ?? 0 }))
    .sort((x, y) => (x.t !== y.t ? x.t - y.t : x.idx - y.idx))
    .map((x) => x.a);
}

function resolvePos(val, anchors, fallback) {
  if (typeof val === 'string' && anchors?.[val]) return anchors[val];
  if (Array.isArray(val) && val.length >= 3) return val;
  return fallback;
}

// ============================================================================
// Procedural Canvas Textures (purely deterministic via rng)
// ============================================================================

function makeStageFloorTexture(trackDisposables) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;

  ctx.fillStyle = '#1844a8';
  ctx.fillRect(0, 0, size, size);

  const wedges = 16;
  for (let i = 0; i < wedges; i++) {
    const a0 = (i / wedges) * Math.PI * 2;
    const a1 = ((i + 1) / wedges) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? '#d22436' : '#1b50c2';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, size * 0.48, a0, a1);
    ctx.closePath();
    ctx.fill();
  }

  for (const [r, col] of [
    [size * 0.44, 'rgba(246, 200, 72, 0.9)'],
    [size * 0.30, 'rgba(255, 255, 255, 0.35)'],
    [size * 0.16, 'rgba(246, 200, 72, 0.95)'],
  ]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#1a429e';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.145, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makeStudioTileTexture(trackDisposables) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#182b62';
  ctx.fillRect(0, 0, size, size);
  const step = 128;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const alt = ((x / step) + (y / step)) % 2 === 0;
      ctx.fillStyle = alt ? '#1f3878' : '#152656';
      ctx.fillRect(x + 4, y + 4, step - 8, step - 8);
      ctx.strokeStyle = 'rgba(110, 175, 255, 0.25)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 2, y + 2, step - 4, step - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makeCycloramaTexture(trackDisposables) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2a4ca8');
  g.addColorStop(0.55, '#43389c');
  g.addColorStop(1, '#1c2b68');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const cols = 24;
  const cw = w / cols;
  for (let i = 0; i < cols; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(42, 148, 240, 0.22)' : 'rgba(218, 56, 98, 0.16)';
    ctx.fillRect(i * cw + 6, 36, cw - 12, h - 72);
  }

  ctx.fillStyle = '#f2c144';
  ctx.fillRect(0, 42, w, 10);
  ctx.fillStyle = '#38d2ff';
  ctx.fillRect(0, h - 54, w, 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makeScenicFlatTexture(trackDisposables) {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#58b4ec');
  sky.addColorStop(0.65, '#9edcf5');
  sky.addColorStop(1, '#589e48');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#408446';
  ctx.beginPath();
  ctx.moveTo(0, 340);
  ctx.quadraticCurveTo(130, 230, 280, 310);
  ctx.quadraticCurveTo(410, 220, 512, 330);
  ctx.lineTo(512, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  for (const [tx, ty, tw, th, col] of [
    [85, 360, 74, 165, '#2b6a42'],
    [185, 385, 92, 200, '#1e5236'],
    [320, 370, 82, 180, '#2b6a42'],
    [425, 395, 76, 155, '#347c4a'],
  ]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(tx, ty - th);
    ctx.lineTo(tx - tw * 0.5, ty);
    ctx.lineTo(tx + tw * 0.5, ty);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = '#f2c144';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makeLedScreenTexture(trackDisposables) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, 620);
  bg.addColorStop(0, '#1e3fa0');
  bg.addColorStop(1, '#0b1640');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle LED dot grid
  ctx.fillStyle = 'rgba(130, 195, 255, 0.14)';
  for (let y = 8; y < h; y += 16) {
    for (let x = 8; x < w; x += 16) {
      ctx.fillRect(x, y, 4, 4);
    }
  }

  // Gold screen inner border
  ctx.strokeStyle = '#f7ca48';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // Red "LIVE" pill badge (top-left)
  ctx.fillStyle = '#e62429';
  ctx.beginPath();
  ctx.roundRect(54, 48, 300, 118, 22);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(106, 107, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '900 78px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LIVE', 142, 111);

  // Big digital clock "30:00" (top-right)
  ctx.fillStyle = '#090e26';
  ctx.beginPath();
  ctx.roundRect(450, 48, 520, 118, 18);
  ctx.fill();
  ctx.strokeStyle = '#52b8ff';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#ffe45e';
  ctx.font = '900 94px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('30:00', 710, 112);

  // Show title banner "BEST HITLER WINS"
  ctx.fillStyle = '#122260';
  ctx.beginPath();
  ctx.roundRect(54, 210, 916, 240, 24);
  ctx.fill();
  ctx.strokeStyle = '#f7ca48';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 84px sans-serif';
  ctx.strokeStyle = '#09102c';
  ctx.lineWidth = 12;
  ctx.lineJoin = 'round';
  ctx.strokeText('BEST HITLER WINS', 512, 334);
  ctx.fillStyle = '#ffdf5c';
  ctx.fillText('BEST HITLER WINS', 512, 334);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makeGlobeTexture(trackDisposables) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const rand = rng('gameshow:globe:continents');

  // Light-blue ocean gradient
  const ocean = ctx.createLinearGradient(0, 0, 0, h);
  ocean.addColorStop(0, '#72c8ff');
  ocean.addColorStop(0.5, '#3ca3f4');
  ocean.addColorStop(1, '#58b8f8');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, w, h);

  // Generic blobby green continents (no real borders, no flags)
  const blobs = [
    [220, 185, 92, 64], [275, 220, 68, 72], [245, 315, 58, 86],
    [520, 175, 110, 65], [610, 210, 95, 78], [545, 290, 74, 88],
    [820, 240, 84, 62], [860, 320, 62, 50],
  ];
  ctx.fillStyle = '#52c048';
  for (const [bx, by, rx, ry] of blobs) {
    for (let k = 0; k < 6; k++) {
      const ox = bx + (rand() - 0.5) * rx * 0.85;
      const oy = by + (rand() - 0.5) * ry * 0.75;
      const r = 24 + rand() * 38;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#74d662';
  for (const [bx, by, rx, ry] of blobs) {
    ctx.beginPath();
    ctx.ellipse(bx, by - 6, rx * 0.52, ry * 0.44, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle glossy beach-ball panel seams (pure toy styling, not political borders)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 3;
  for (let m = 0; m < 8; m++) {
    const mx = (m / 8) * w;
    ctx.beginPath();
    ctx.moveTo(mx, 0);
    ctx.lineTo(mx, h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makeWallpaperTexture(trackDisposables) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(0, 0, size, size);

  const stripes = 8;
  const sw = size / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#dfd0ad' : '#ede2c8';
    ctx.fillRect(i * sw, 0, sw, size);
    ctx.fillStyle = 'rgba(138, 160, 118, 0.38)';
    for (let y = 32; y < size; y += 64) {
      ctx.beginPath();
      ctx.arc(i * sw + sw * 0.5, y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makeWoodPlankTexture(seed, baseHex, lineHex, trackDisposables) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  const rows = 8;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const tone = (rand() - 0.5) * 0.12;
    ctx.fillStyle = tone > 0 ? `rgba(255,240,210,${tone.toFixed(2)})` : `rgba(30,18,8,${(-tone).toFixed(2)})`;
    ctx.fillRect(0, r * rh + 2, size, rh - 4);
    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 3;
    ctx.strokeRect(0, r * rh, size, rh);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makeLaceCurtainTexture(trackDisposables) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(252, 245, 228, 0.78)';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(220, 206, 178, 0.65)';
  ctx.lineWidth = 2;
  for (let y = 16; y < size; y += 24) {
    for (let x = 16; x < size; x += 24) {
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makeSepiaParkBackdropTexture(trackDisposables) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const rand = rng('gameshow:silent:backdrop');

  // 1914 sepia theatrical backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#d8c29e');
  sky.addColorStop(0.55, '#c4aa82');
  sky.addColorStop(1, '#8c704e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft sepia clouds
  ctx.fillStyle = 'rgba(244, 228, 198, 0.55)';
  for (const [cx, cy, r] of [[180, 120, 58], [240, 110, 48], [760, 130, 62], [820, 120, 44]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Painted park bushes & tree trunks
  ctx.fillStyle = '#74593c';
  for (const [tx, tw] of [[130, 38], [290, 28], [740, 42], [890, 32]]) {
    ctx.fillRect(tx - tw * 0.5, 160, tw, 310);
  }
  ctx.fillStyle = '#8b6e4a';
  for (const [cx, cy, rx, ry] of [
    [130, 150, 110, 82], [290, 175, 86, 68], [740, 145, 120, 88], [890, 175, 92, 70],
    [460, 340, 150, 55], [600, 345, 140, 50],
  ]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wrought-iron park fence silhouette
  ctx.fillStyle = '#5a432c';
  ctx.fillRect(0, 390, w, 8);
  ctx.fillRect(0, 345, w, 6);
  for (let fx = 16; fx < w; fx += 28) {
    ctx.fillRect(fx, 336, 5, 70);
  }

  // Winding park path
  ctx.fillStyle = '#b49870';
  ctx.beginPath();
  ctx.moveTo(410, 512);
  ctx.quadraticCurveTo(500, 420, 520, 396);
  ctx.lineTo(560, 396);
  ctx.quadraticCurveTo(590, 425, 670, 512);
  ctx.closePath();
  ctx.fill();

  // Subtle 1914 sepia film grain & vignette
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,244,220,0.08)' : 'rgba(40,26,14,0.10)';
    ctx.fillRect(rand() * w, rand() * h, 3, 2);
  }
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, 220, w * 0.5, h * 0.5, 620);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(42,28,14,0.38)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function makePosterTexture(subtitle, accentHex, trackDisposables) {
  const w = 256;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f2e2be';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = accentHex;
  ctx.fillRect(14, 14, w - 28, 72);
  ctx.strokeStyle = '#1f1812';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // Silhouette bowler & cane motif
  ctx.fillStyle = '#1e1a18';
  ctx.beginPath();
  ctx.arc(128, 178, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(98, 144, 60, 12);
  ctx.fillRect(108, 124, 40, 22);
  ctx.fillRect(104, 212, 48, 86);

  ctx.fillStyle = '#fff9eb';
  ctx.font = '900 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CHAPLIN', 128, 56);

  ctx.fillStyle = '#1e1a18';
  ctx.font = '800 20px sans-serif';
  ctx.fillText(subtitle, 128, 342);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

// ============================================================================
// Zone 1: Stage & Stage Props
// ============================================================================

function buildStageZone(group, anchors, trackGeo, trackMat, trackDisposables) {
  const stageGroup = new THREE.Group();
  stageGroup.position.set(...ZONE_STAGE);
  group.add(stageGroup);

  const mats = {
    redGloss: gloss({ base: '#d62839', roughness: 0.24, clearcoat: 1.0 }),
    blueGloss: gloss({ base: '#1a52c4', roughness: 0.24, clearcoat: 1.0 }),
    navyGloss: gloss({ base: '#14265c', roughness: 0.30, clearcoat: 0.9 }),
    goldMetal: gloss({ base: '#f0c244', metal: 0.92, roughness: 0.20 }),
    chrome: gloss({ base: '#dce2ea', metal: 0.95, roughness: 0.18 }),
    darkMetal: gloss({ base: '#242834', metal: 0.65, roughness: 0.36 }),
    mahogany: gloss({ base: '#6e2e24', roughness: 0.30, clearcoat: 0.9 }),
    cyanGlow: trackMat(new THREE.MeshBasicMaterial({ color: 0x5ae2ff, toneMapped: false })),
    amberGlow: trackMat(new THREE.MeshBasicMaterial({ color: 0xffe28a, toneMapped: false })),
    magentaGlow: trackMat(new THREE.MeshBasicMaterial({ color: 0xff62b8, toneMapped: false })),
    redGlow: trackMat(new THREE.MeshBasicMaterial({ color: 0xff3b3b, toneMapped: false })),
    offBulb: gloss({ base: '#4a4338', roughness: 0.35 }),
  };

  // Surrounding glossy tiled studio floor (36 x 36 m) so 28 mm WS has zero void below
  const tileTex = makeStudioTileTexture(trackDisposables);
  const studioFloorMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: tileTex,
    roughness: 0.28,
    clearcoat: 0.85,
  }));
  const studioFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(36, 36)), studioFloorMat);
  studioFloor.rotation.x = -Math.PI / 2;
  studioFloor.position.set(0, -0.14, 3);
  studioFloor.receiveShadow = true;
  stageGroup.add(studioFloor);

  // 14 m wide glossy red & blue game-show stage platform (top surface at y = 0)
  const stageTex = makeStageFloorTexture(trackDisposables);
  const stageTopMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: stageTex,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  }));
  const stagePlatform = addSolid(
    stageGroup,
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.0, 7.2, 0.14, 48)), [mats.goldMetal, stageTopMat, mats.navyGloss]),
    false,
    true
  );
  stagePlatform.scale.set(1.0, 1.0, 0.64);
  stagePlatform.position.set(0, -0.07, 0.2);

  // Front stage-rim chasing lights (26 bulbs along the front edge)
  const rimBulbGeo = trackGeo(new THREE.SphereGeometry(0.06, 10, 8));
  const rimBulbs = [];
  for (let i = 0; i < 26; i++) {
    const ang = lerp(-Math.PI * 0.48, Math.PI * 0.48, i / 25);
    const bx = Math.sin(ang) * 7.08;
    const bz = 0.2 + Math.cos(ang) * 7.08 * 0.64;
    const bMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffea96, toneMapped: false }));
    const bulb = new THREE.Mesh(rimBulbGeo, bMat);
    bulb.position.set(bx, -0.05, bz);
    stageGroup.add(bulb);
    rimBulbs.push(bMat);
  }

  // Full 360-degree wrap-around studio cyclorama wall + ceiling grid (zero void in ANY camera direction)
  const cycTex = makeCycloramaTexture(trackDisposables);
  const cycMat = trackMat(new THREE.MeshStandardMaterial({
    map: cycTex,
    emissive: 0x223b88,
    emissiveMap: cycTex,
    emissiveIntensity: 0.55,
    roughness: 0.55,
    side: THREE.BackSide,
  }));
  const cycWall = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(16.5, 16.5, 14.0, 48, 1, true)), cycMat);
  cycWall.position.set(0, 6.8, 3.0);
  stageGroup.add(cycWall);

  const ceiling = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(17.0, 32)), mats.navyGloss);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 13.6, 3.0);
  stageGroup.add(ceiling);

  // Decorative bright painted scenic flats flanking the stage (reference look)
  const scenicTex = makeScenicFlatTexture(trackDisposables);
  const scenicMat = trackMat(new THREE.MeshStandardMaterial({
    map: scenicTex,
    emissive: 0x385848,
    emissiveMap: scenicTex,
    emissiveIntensity: 0.32,
    roughness: 0.42,
  }));
  for (const sx of [-1, 1]) {
    const flat = addSolid(stageGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.4, 5.2, 0.18, 1, 0.03)), scenicMat));
    flat.position.set(sx * 5.3, 2.5, -3.2);
    flat.rotation.y = -sx * 0.26;
  }

  // Vertical neon totem columns flanking the LED arch
  for (const sx of [-1, 1]) {
    const col = addSolid(stageGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.42, 5.6, 0.42, 2, 0.04)), mats.blueGloss));
    col.position.set(sx * 3.55, 2.8, -2.9);
    const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 5.1, 0.46)), sx < 0 ? mats.redGlow : mats.cyanGlow);
    strip.position.set(sx * 3.55, 2.8, -2.9);
    stageGroup.add(strip);
  }

  // Giant LED Screen Backdrop (z = -3.5) with LIVE, 30:00 clock, BEST HITLER WINS
  const screenTex = makeLedScreenTexture(trackDisposables);
  const screenFrame = addSolid(
    stageGroup,
    new THREE.Mesh(trackGeo(new RoundedBoxGeometry(5.1, 2.75, 0.24, 2, 0.04)), mats.blueGloss)
  );
  screenFrame.position.set(0, 3.35, -3.58);

  const screenMat = trackMat(new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: 0xffffff,
    emissiveMap: screenTex,
    emissiveIntensity: 0.85,
    roughness: 0.22,
  }));
  const screenFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.6, 2.4)), screenMat);
  screenFace.position.set(0, 3.35, -3.45);
  screenFace.userData.readable = 'led-screen';
  stageGroup.add(screenFace);

  // Bulb-lit Arch Frame around the LED screen
  const archGroup = new THREE.Group();
  stageGroup.add(archGroup);
  for (const sx of [-1, 1]) {
    const pillar = addSolid(archGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.44, 4.9, 0.44, 2, 0.04)), mats.redGloss));
    pillar.position.set(sx * 2.78, 2.45, -3.42);
  }
  const archTop = addSolid(archGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(6.0, 0.46, 0.46, 2, 0.04)), mats.redGloss));
  archTop.position.set(0, 4.95, -3.42);
  const archBulbs = [];
  const archBulbGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 8));
  for (let i = 0; i < 15; i++) {
    const bx = lerp(-2.75, 2.75, i / 14);
    const bMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe88c, toneMapped: false }));
    const b = new THREE.Mesh(archBulbGeo, bMat);
    b.position.set(bx, 4.95, -3.16);
    archGroup.add(b);
    archBulbs.push(bMat);
  }
  for (const sx of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const by = lerp(0.55, 4.45, j / 7);
      const bMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe88c, toneMapped: false }));
      const b = new THREE.Mesh(archBulbGeo, bMat);
      b.position.set(sx * 2.78, by, -3.16);
      archGroup.add(b);
      archBulbs.push(bMat);
    }
  }

  // Overhead Lighting Truss + 6 Coloured Fresnel Spotlights
  const trussBar = addSolid(stageGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 11.4, 12)), mats.chrome));
  trussBar.rotation.z = Math.PI / 2;
  trussBar.position.set(0, 5.75, -0.8);
  const trussBar2 = addSolid(stageGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 11.4, 12)), mats.chrome));
  trussBar2.rotation.z = Math.PI / 2;
  trussBar2.position.set(0, 6.08, -0.8);
  for (const sx of [-1, 1]) {
    const tower = addSolid(stageGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 6.2, 10)), mats.darkMetal));
    tower.position.set(sx * 5.6, 3.1, -0.8);
  }
  const spotLensMats = [mats.cyanGlow, mats.amberGlow, mats.redGlow, mats.amberGlow, mats.magentaGlow, mats.cyanGlow];
  for (let i = 0; i < 6; i++) {
    const lx = lerp(-4.2, 4.2, i / 5);
    const can = addSolid(stageGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.20, 0.38, 12)), mats.darkMetal));
    can.position.set(lx, 5.45, -0.75);
    can.rotation.x = 0.62;
    const lens = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.15, 12)), spotLensMats[i]);
    lens.position.set(lx, 5.32, -0.60);
    lens.rotation.x = 0.62;
    stageGroup.add(lens);
  }

  // Two Contestant Podiums at x = ±2.6, z = 0
  function buildPodium(xPos, bodyMat, plateText, readableId) {
    const pGroup = new THREE.Group();
    pGroup.position.set(xPos, 0, 0);
    pGroup.scale.y = 0.68; // lower desk so the contestant's torso shows above it
    const body = addSolid(pGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.12, 0.80, 0.56, 2, 0.04)), bodyMat));
    body.position.y = 0.40;
    const top = addSolid(pGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.24, 0.07, 0.66, 2, 0.025)), mats.goldMetal));
    top.position.y = 0.815;

    const buzzer = addSolid(pGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 16)), mats.redGlow));
    buzzer.position.set(0, 0.87, 0.06);

    const plateTex = makeSignTexture({
      width: 512,
      height: 128,
      bg: '#10183a',
      border: '#f7ca48',
      borderWidth: 10,
      lines: [{ text: plateText, px: 76, y: 66, color: '#ffffff', stroke: '#080c1c', strokePx: 5 }],
    });
    trackDisposables.push(plateTex);
    const plateMat = trackMat(new THREE.MeshStandardMaterial({
      map: plateTex,
      emissive: 0xffffff,
      emissiveMap: plateTex,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    }));
    const plate = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.94, 0.24)), plateMat);
    plate.position.set(0, 0.62, 0.295);
    plate.userData.readable = readableId;
    pGroup.add(plate);

    const pBulbGeo = trackGeo(new THREE.SphereGeometry(0.028, 8, 6));
    for (let b = 0; b < 7; b++) {
      const bx = lerp(-0.46, 0.46, b / 6);
      const bTop = new THREE.Mesh(pBulbGeo, mats.amberGlow);
      bTop.position.set(bx, 0.76, 0.295);
      const bBot = new THREE.Mesh(pBulbGeo, mats.amberGlow);
      bBot.position.set(bx, 0.46, 0.295);
      pGroup.add(bTop, bBot);
    }

    stageGroup.add(pGroup);
  }
  buildPodium(-2.6, mats.redGloss, 'HITLER', 'plate-hitler');
  buildPodium(2.6, mats.blueGloss, 'CHAPLIN', 'plate-chaplin');

  // Judge's Desk at [5.8, 0, 3.2], angled 35° toward centre + Chair at judge.seat
  const judgeDesk = new THREE.Group();
  judgeDesk.position.set(5.8, 0, 3.2);
  judgeDesk.rotation.y = (-35 * Math.PI) / 180;
  const jdBody = addSolid(judgeDesk, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.75, 0.76, 0.72, 2, 0.03)), mats.mahogany));
  jdBody.position.y = 0.38;
  const jdFront = addSolid(judgeDesk, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.50, 0.50, 0.04, 1, 0.015)), mats.blueGloss));
  jdFront.position.set(0, 0.38, 0.365);
  const jdTrim = addSolid(judgeDesk, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.86, 0.07, 0.82, 2, 0.025)), mats.goldMetal));
  jdTrim.position.y = 0.785;

  // Brass Bell on judge's desk
  const bellBase = addSolid(judgeDesk, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.03, 16)), mats.darkMetal));
  bellBase.position.set(-0.38, 0.835, 0.14);
  const bellDome = addSolid(judgeDesk, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)), mats.goldMetal));
  bellDome.position.set(-0.38, 0.845, 0.14);
  const bellPin = addSolid(judgeDesk, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.04, 8)), mats.chrome));
  bellPin.position.set(-0.38, 0.945, 0.14);

  // Stack of Score Cards on judge's desk
  const cardMat = gloss({ base: '#faf6ec', roughness: 0.45 });
  for (let c = 0; c < 4; c++) {
    const card = addSolid(judgeDesk, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.012, 0.22)), cardMat));
    card.position.set(0.26 + c * 0.01, 0.826 + c * 0.012, 0.10);
    card.rotation.y = (c - 1.5) * 0.10;
  }

  // Judge's chair positioned at judge.seat (seat cushion top y = 0.33 m for pose 'sit')
  const jChair = new THREE.Group();
  jChair.position.set(0, 0, -0.70);
  const jcSeat = addSolid(jChair, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.56, 0.10, 0.52, 2, 0.03)), mats.redGloss));
  jcSeat.position.y = 0.28;
  const jcBack = addSolid(jChair, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.54, 0.56, 0.10, 2, 0.03)), mats.redGloss));
  jcBack.position.set(0, 0.58, -0.22);
  const jcPost = addSolid(jChair, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 0.26, 10)), mats.chrome));
  jcPost.position.y = 0.13;
  judgeDesk.add(jChair);
  stageGroup.add(judgeDesk);

  // Audience Bleachers around [-5.0, 0, 7.0], angled toward centre [0, 1, 0]
  const bleachers = new THREE.Group();
  bleachers.position.set(-5.0, 0, 7.0);
  bleachers.rotation.y = Math.atan2(5.0, -7.0);
  for (let r = 0; r < 3; r++) {
    const step = addSolid(bleachers, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.2, 0.32, 1.15, 1, 0.02)), mats.navyGloss));
    step.position.set(0, 0.16 + r * 0.32, -1.0 + r * 1.05);
    const trim = addSolid(bleachers, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.22, 0.04, 0.06)), mats.goldMetal));
    trim.position.set(0, 0.32 + r * 0.32, -1.56 + r * 1.05);
  }
  stageGroup.add(bleachers);

  // Floor Monitor Wedges & Studio TV Pedestal Camera
  for (const sx of [-1, 1]) {
    const wedge = addSolid(stageGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.54, 0.22, 0.38, 2, 0.02)), mats.darkMetal));
    wedge.position.set(sx * 1.35, 0.11, 1.05);
    wedge.rotation.x = -0.32;
  }
  const camGroup = new THREE.Group();
  camGroup.position.set(-4.3, 0, 2.5);
  camGroup.rotation.y = -0.78;
  addSolid(camGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 14)), mats.darkMetal)).position.y = 0.06;
  addSolid(camGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.15, 12)), mats.chrome)).position.y = 0.68;
  addSolid(camGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.36, 0.32, 0.54, 2, 0.02)), mats.darkMetal)).position.y = 1.38;
  const camLens = addSolid(camGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.24, 14)), mats.chrome));
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(0, 1.38, -0.36);
  const camTally = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 10, 10)), mats.redGlow);
  camTally.position.set(0, 1.58, -0.18);
  camGroup.add(camTally);
  stageGroup.add(camGroup);

  // Stage Local Studio Lighting (keeps stage bright & saturated under studio-warm)
  const stageLights = [
    [0xfff0d0, 8, 28, 1.1, [0, 5.2, 2.4]],
    [0x74b8ff, 4.5, 20, 1.15, [-4.8, 3.8, 2.5]],
    [0xffbe80, 4.5, 20, 1.15, [4.8, 3.4, 3.2]],
  ];
  for (const [col, intensity, dist, decay, pos] of stageLights) {
    const pl = new THREE.PointLight(col, intensity, dist, decay);
    pl.position.set(...pos);
    stageGroup.add(pl);
  }

  // ---- Prop: mic ([0, 0, 1.2]) ----
  const micGroup = new THREE.Group();
  micGroup.position.set(0, 0, 1.2);
  stageGroup.add(micGroup);

  const micPivot = new THREE.Group();
  micGroup.add(micPivot);
  addSolid(micPivot, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.20, 0.22, 0.04, 18)), mats.darkMetal)).position.y = 0.02;
  const micBaseRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.21, 0.016, 8, 24)), mats.cyanGlow);
  micBaseRing.rotation.x = Math.PI / 2;
  micBaseRing.position.y = 0.04;
  micPivot.add(micBaseRing);
  addSolid(micPivot, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.026, 0.88, 12)), mats.chrome)).position.y = 0.46;
  const micHead = addSolid(micPivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.085, 0.13, 0.075, 2, 0.028)), mats.chrome));
  micHead.position.set(0, 0.95, 0.03);
  micHead.rotation.x = -0.35;

  const feedbackRings = [];
  for (let i = 0; i < 3; i++) {
    const rMat = trackMat(new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x6ef0ff : 0xffe870,
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const rMesh = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.024, 8, 28)), rMat);
    rMesh.position.set(0, 0.96, 0.05);
    rMesh.visible = false;
    micGroup.add(rMesh);
    feedbackRings.push({ mesh: rMesh, mat: rMat, delay: i * 0.11 });
  }

  micGroup.userData.applyAnim = (animList, tRel = 0) => {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      micGroup.visible = false;
      return;
    }
    micGroup.visible = true;

    let activeWobble = null;
    let activeFeedback = null;
    for (const a of raw) {
      const t0 = a.t ?? 0;
      if (t0 > tRel) continue;
      if (a.do === 'wobble') activeWobble = a;
      else if (a.do === 'feedback') activeFeedback = a;
    }

    micPivot.rotation.set(0, 0, 0);
    if (activeWobble) {
      const dt = tRel - (activeWobble.t ?? 0);
      const dur = Math.max(0.05, activeWobble.dur ?? 1.0);
      if (dt >= 0 && dt <= dur) {
        const u = dt / dur;
        const env = Math.sin(u * Math.PI);
        micPivot.rotation.z = Math.sin(dt * 34) * 0.14 * env;
        micPivot.rotation.x = Math.cos(dt * 27) * 0.09 * env;
      }
    }

    for (const r of feedbackRings) {
      r.mesh.visible = false;
      if (activeFeedback) {
        const dt = tRel - (activeFeedback.t ?? 0) - r.delay;
        const life = 0.48;
        if (dt >= 0 && dt <= life) {
          const u = dt / life;
          r.mesh.visible = true;
          r.mesh.scale.setScalar(0.35 + ease.outCubic(u) * 2.1);
          r.mesh.position.set(0, 0.96 + u * 0.18, 0.05 + u * 0.28);
          r.mat.opacity = 0.95 * (1 - u);
        }
      }
    }
  };

  // ---- Prop: spot (follow-spot cone + floor light pool) ----
  const spotGroup = new THREE.Group();
  stageGroup.add(spotGroup);

  const spotBeamMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xfff0b8,
    transparent: true,
    opacity: 0.07,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  }));
  const spotConeGeo = trackGeo(new THREE.ConeGeometry(1.0, 1.0, 28, 1, true));
  spotConeGeo.translate(0, -0.5, 0);
  const spotCone = new THREE.Mesh(spotConeGeo, spotBeamMat);
  spotGroup.add(spotCone);

  const spotPoolMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xfff5c8,
    transparent: true,
    opacity: 0.2,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  }));
  const spotPool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.95, 28)), spotPoolMat);
  spotPool.rotation.x = -Math.PI / 2;
  spotGroup.add(spotPool);

  const spotPtLight = new THREE.PointLight(0xfff0c0, 3.0, 7.5, 1.3);
  spotGroup.add(spotPtLight);

  const spotOrigin = new THREE.Vector3(0, 5.8, -0.6);
  const spotTargetVec = new THREE.Vector3();
  const spotDir = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, -1, 0);

  function aimSpotAt(pt) {
    spotTargetVec.set(pt[0], pt[1], pt[2]);
    spotDir.copy(spotTargetVec).sub(spotOrigin);
    const len = Math.max(0.5, spotDir.length());
    spotDir.divideScalar(len);
    spotCone.position.copy(spotOrigin);
    spotCone.quaternion.setFromUnitVectors(upVec, spotDir);
    spotCone.scale.set(0.95, len, 0.95);
    spotPool.position.set(pt[0], pt[1] + 0.018, pt[2]);
    spotPtLight.position.set(pt[0], pt[1] + 2.1, pt[2]);
  }

  spotGroup.userData.applyAnim = (animList, tRel = 0) => {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      spotGroup.visible = false;
      return;
    }
    const onAnims = raw.filter((a) => a.do === 'on');
    if (onAnims.length === 0) {
      spotGroup.visible = true;
      aimSpotAt([0, 0, 1.2]);
      return;
    }
    let active = null;
    for (const a of onAnims) {
      if ((a.t ?? 0) <= tRel) active = a;
    }
    if (!active) {
      spotGroup.visible = false;
      return;
    }
    spotGroup.visible = true;
    const at = resolvePos(active.at, anchors, [0, 0, 1.2]);
    aimSpotAt(at);
  };

  // ---- Props: globe & globe2 ----
  const globeTex = makeGlobeTexture(trackDisposables);
  const globeMat = trackMat(new THREE.MeshPhysicalMaterial({
    map: globeTex,
    roughness: 0.14,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  }));

  function createGlobeProp(seedName) {
    const root = new THREE.Group();
    stageGroup.add(root);

    const sphere = addSolid(root, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 28, 20)), globeMat));
    const valve = addSolid(root, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 0.04, 10)), mats.chrome));
    valve.position.y = 0.45;
    sphere.add(valve);

    const shredGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.02, 0.07));
    const shredBlueMat = gloss({ base: '#3ca3f4', roughness: 0.25 });
    const shredGreenMat = gloss({ base: '#52c048', roughness: 0.25 });
    const shreds = [];
    const rand = rng(`gameshow:${seedName}`);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(shredGeo, i % 2 === 0 ? shredBlueMat : shredGreenMat);
      m.visible = false;
      root.add(m);
      const ang = (i / 14) * Math.PI * 2 + rand() * 0.4;
      const spd = 1.6 + rand() * 1.9;
      shreds.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 1.5 + rand() * 2.2,
        vz: Math.sin(ang) * spd,
        spinX: (rand() - 0.5) * 14,
        spinY: (rand() - 0.5) * 14,
      });
    }

    const puffMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0xf4fbff,
      transparent: true,
      opacity: 0.85,
      toneMapped: false,
      depthWrite: false,
    }));
    const puffs = [];
    for (let i = 0; i < 10; i++) {
      const pm = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), puffMat);
      pm.visible = false;
      root.add(pm);
      const ang = (i / 10) * Math.PI * 2;
      puffs.push({
        mesh: pm,
        dx: Math.cos(ang) * (0.4 + (i % 3) * 0.22),
        dy: ((i % 4) - 1.5) * 0.28,
        dz: Math.sin(ang) * (0.4 + (i % 2) * 0.22),
      });
    }

    root.userData.applyAnim = (animList, tRel = 0) => {
      const raw = sortAnims(animList);
      if (raw.length === 0 || raw.some((a) => a.do === 'hidden')) {
        root.visible = false;
        return;
      }

      let active = null;
      let baseAt = [0, 1.2, 0];
      for (const a of raw) {
        if ((a.t ?? 0) <= tRel) {
          active = a;
          if (a.do === 'float' && a.at) {
            baseAt = resolvePos(a.at, anchors, baseAt);
          } else if (a.do === 'dance') {
            baseAt = resolvePos(a.around ?? a.centre ?? a.at ?? a.pos ?? a.target, anchors, baseAt);
          }
        }
      }
      if (!active) {
        root.visible = false;
        return;
      }

      root.visible = true;
      for (const s of shreds) s.mesh.visible = false;
      for (const p of puffs) p.mesh.visible = false;

      if (active.do === 'float') {
        const at = resolvePos(active.at, anchors, baseAt);
        sphere.visible = true;
        sphere.scale.setScalar(1);
        sphere.position.set(at[0], at[1] + Math.sin(tRel * 2.5) * 0.08, at[2]);
        sphere.rotation.set(0, tRel * 0.65, Math.sin(tRel * 1.9) * 0.06);
      } else if (active.do === 'dance') {
        const t0 = active.t ?? 0;
        const dt = Math.max(0, tRel - t0);
        const around = resolvePos(active.around ?? active.centre ?? active.at ?? active.pos ?? active.target, anchors, baseAt);
        const lift = ease.outCubic(clamp(dt / 0.28, 0, 1)) * 0.48;
        const loopX = Math.sin(dt * 3.1) * 0.58;
        const loopZ = Math.sin(dt * 1.55) * 0.34;
        const bounceY = Math.abs(Math.sin(dt * 4.4)) * 0.36;
        sphere.visible = true;
        sphere.scale.setScalar(1);
        sphere.position.set(around[0] + loopX, around[1] + lift + bounceY, around[2] + loopZ);
        sphere.rotation.set(Math.sin(dt * 2.4) * 0.14, dt * 2.9, Math.cos(dt * 3.1) * 0.20);
      } else if (active.do === 'pop') {
        const dt = tRel - (active.t ?? 0);
        sphere.visible = false;
        const popPos = [baseAt[0], baseAt[1] + Math.sin((active.t ?? 0) * 2.5) * 0.08, baseAt[2]];
        if (dt >= 0 && dt < 0.85) {
          const u = dt / 0.85;
          for (const s of shreds) {
            const sy = popPos[1] + s.vy * dt - 4.9 * dt * dt;
            if (sy >= 0.02) {
              s.mesh.visible = true;
              s.mesh.position.set(popPos[0] + s.vx * dt, sy, popPos[2] + s.vz * dt);
              s.mesh.rotation.set(s.spinX * dt, s.spinY * dt, s.spinX * 0.5 * dt);
              s.mesh.scale.setScalar(clamp(1.1 - u * 0.6, 0.2, 1.1));
            }
          }
          if (u < 0.55) {
            const pu = u / 0.55;
            puffMat.opacity = 0.82 * (1 - pu);
            for (const p of puffs) {
              p.mesh.visible = true;
              p.mesh.position.set(
                popPos[0] + p.dx * ease.outCubic(pu) * 1.6,
                popPos[1] + p.dy * ease.outCubic(pu) * 1.4,
                popPos[2] + p.dz * ease.outCubic(pu) * 1.6
              );
              p.mesh.scale.setScalar(0.6 + pu * 1.7);
            }
          }
        }
      }
    };

    return root;
  }

  const globe = createGlobeProp('globe1');
  const globe2 = createGlobeProp('globe2');

  // ---- Prop: confetti ----
  const confettiCount = 180;
  const confGeo = trackGeo(new THREE.PlaneGeometry(0.11, 0.065));
  const confMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    toneMapped: false,
  }));
  const confettiMesh = new THREE.InstancedMesh(confGeo, confMat, confettiCount);
  confettiMesh.frustumCulled = false;
  const confettiPalette = [0xff3848, 0xffdf42, 0x3ad0ff, 0xff66cc, 0x5ae65a, 0xffffff];
  const confRand = rng('gameshow:confetti');
  const confPieces = [];
  const tmpCol = new THREE.Color();
  for (let i = 0; i < confettiCount; i++) {
    tmpCol.setHex(confettiPalette[i % confettiPalette.length]);
    confettiMesh.setColorAt(i, tmpCol);
    confPieces.push({
      x: (confRand() - 0.5) * 10.5,
      y0: 5.2 + confRand() * 1.4,
      z: -1.8 + confRand() * 5.6,
      vx: (confRand() - 0.5) * 1.4,
      vy0: 0.6 + confRand() * 1.6,
      fallSpeed: 2.0 + confRand() * 1.4,
      swayFreq: 2.5 + confRand() * 3.0,
      phase: confRand() * Math.PI * 2,
      spinX: (confRand() - 0.5) * 11,
      spinY: (confRand() - 0.5) * 11,
      delay: confRand() * 0.22,
    });
  }
  if (confettiMesh.instanceColor) confettiMesh.instanceColor.needsUpdate = true;

  const confettiGroup = new THREE.Group();
  confettiGroup.add(confettiMesh);
  stageGroup.add(confettiGroup);
  const confDummy = new THREE.Object3D();

  confettiGroup.userData.applyAnim = (animList, tRel = 0) => {
    const raw = sortAnims(animList);
    if (raw.length === 0 || raw.some((a) => a.do === 'hidden')) {
      confettiGroup.visible = false;
      return;
    }
    let active = null;
    for (const a of raw) {
      if (a.do === 'burst' && (a.t ?? 0) <= tRel) active = a;
    }
    if (!active) {
      confettiGroup.visible = false;
      return;
    }
    const dtBase = tRel - (active.t ?? 0);
    if (dtBase < 0 || dtBase > 2.4) {
      confettiGroup.visible = false;
      return;
    }
    confettiGroup.visible = true;
    for (let i = 0; i < confettiCount; i++) {
      const c = confPieces[i];
      const dt = dtBase - c.delay;
      if (dt < 0) {
        confDummy.scale.setScalar(0.0001);
        confDummy.position.set(0, -10, 0);
      } else {
        const popRise = Math.sin(clamp(dt / 0.35, 0, 1) * Math.PI * 0.5) * c.vy0 * 0.35;
        const y = Math.max(0.03, c.y0 + popRise - c.fallSpeed * dt);
        const sway = Math.sin(dt * c.swayFreq + c.phase) * 0.42;
        const fade = dt > 1.85 ? clamp(1 - (dt - 1.85) / 0.55, 0, 1) : 1;
        confDummy.position.set(c.x + c.vx * dt + sway, y, c.z + Math.cos(dt * 2.2 + c.phase) * 0.25);
        confDummy.rotation.set(c.spinX * dt, c.spinY * dt, c.phase + dt * 4);
        confDummy.scale.setScalar(fade);
      }
      confDummy.updateMatrix();
      confettiMesh.setMatrixAt(i, confDummy.matrix);
    }
    confettiMesh.instanceMatrix.needsUpdate = true;
  };

  function updateStage(tSec) {
    const step = Math.floor(tSec * 6);
    for (let i = 0; i < rimBulbs.length; i++) {
      rimBulbs[i].color.setHex((i + step) % 3 === 0 ? 0xffffff : 0xffc848);
    }
    for (let i = 0; i < archBulbs.length; i++) {
      archBulbs[i].color.setHex((i + step) % 2 === 0 ? 0xfff4b0 : 0xffb838);
    }
    const pulse = 0.85 + 0.18 * Math.sin(tSec * 5.0);
    screenMat.emissiveIntensity = pulse;
  }

  return { micGroup, spotGroup, globe, globe2, confettiGroup, updateStage };
}

// ============================================================================
// Zone 2: 1889 Nursery ([80, 0, 0])
// ============================================================================

function buildNurseryZone(group, trackGeo, trackMat, trackDisposables) {
  const [nx, , nz] = ZONE_NURSERY;
  const nurseryGroup = new THREE.Group();
  nurseryGroup.position.set(nx, 0, nz);
  group.add(nurseryGroup);

  const wallTex = makeWallpaperTexture(trackDisposables);
  const floorTex = makeWoodPlankTexture('gameshow:nurseryFloor', '#9b6b43', 'rgba(54,32,16,0.42)', trackDisposables);
  const laceTex = makeLaceCurtainTexture(trackDisposables);

  const wallMat = trackMat(new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.72 }));
  const floorMat = trackMat(new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: 0.45, clearcoat: 0.45 }));
  const wainscotMat = gloss({ base: '#f0e5ce', roughness: 0.42, clearcoat: 0.35 });
  const darkWoodMat = gloss({ base: '#6b4024', roughness: 0.38, clearcoat: 0.55 });
  const warmWoodMat = gloss({ base: '#9e6238', roughness: 0.36, clearcoat: 0.6 });
  const rugMat = gloss({ base: '#d98a7c', roughness: 0.82, clearcoat: 0.08 });
  const brassMat = gloss({ base: '#e2b24a', metal: 0.9, roughness: 0.24 });
  const laceMat = trackMat(new THREE.MeshStandardMaterial({
    map: laceTex,
    transparent: true,
    opacity: 0.88,
    roughness: 0.8,
    side: THREE.DoubleSide,
  }));

  // Enclosed nursery room (8 x 7.2 x 4 m)
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.2, 7.6)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0.8);
  floor.receiveShadow = true;
  nurseryGroup.add(floor);

  const ceil = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.2, 7.6)), wainscotMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, 4.0, 0.8);
  nurseryGroup.add(ceil);

  const backWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.2, 4.0)), wallMat);
  backWall.position.set(0, 2.0, -2.6);
  const leftWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.6, 4.0)), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-4.0, 2.0, 0.8);
  const rightWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.6, 4.0)), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(4.0, 2.0, 0.8);
  const frontWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.2, 4.0)), wallMat);
  frontWall.rotation.y = Math.PI;
  frontWall.position.set(0, 2.0, 4.5);
  nurseryGroup.add(backWall, leftWall, rightWall, frontWall);

  // Cream wainscot along back & side walls
  const backWain = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.1, 0.95, 0.08)), wainscotMat);
  backWain.position.set(0, 0.475, -2.56);
  nurseryGroup.add(backWain);

  // Woven oval Victorian rug under the cradles
  const rug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.9, 1.9, 0.02, 32)), rugMat);
  rug.scale.set(1.15, 1.0, 0.72);
  rug.position.set(0, 0.01, 0.05);
  nurseryGroup.add(rug);

  // Window with lace curtains on back-left wall
  const winGroup = new THREE.Group();
  winGroup.position.set(-1.9, 2.05, -2.54);
  const paneMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe8b8, toneMapped: false }));
  winGroup.add(new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.35, 1.45)), paneMat));
  const frameOuter = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.50, 1.60, 0.06, 1, 0.015)), darkWoodMat);
  frameOuter.position.z = -0.02;
  winGroup.add(frameOuter);
  const mullV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 1.45, 0.05)), darkWoodMat);
  const mullH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.05, 0.05)), darkWoodMat);
  winGroup.add(mullV, mullH);
  for (const sx of [-1, 1]) {
    const curtain = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 1.56)), laceMat);
    curtain.position.set(sx * 0.48, 0, 0.05);
    curtain.rotation.y = -sx * 0.14;
    winGroup.add(curtain);
  }
  nurseryGroup.add(winGroup);

  // Framed Calendar Page "APRIL 1889" on back wall
  const calTex = makeSignTexture({
    width: 384,
    height: 448,
    bg: '#fbf2dc',
    border: '#7a2c24',
    borderWidth: 16,
    lines: [
      { text: 'APRIL', px: 64, y: 120, color: '#8f241c' },
      { text: '1889', px: 112, y: 268, color: '#2b1c12' },
    ],
  });
  trackDisposables.push(calTex);
  const calFrame = addSolid(nurseryGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.96, 1.12, 0.05, 1, 0.01)), darkWoodMat));
  calFrame.position.set(0, 2.05, -2.55);
  const calFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.84, 0.98)),
    trackMat(new THREE.MeshStandardMaterial({ map: calTex, roughness: 0.6 }))
  );
  calFace.position.set(0, 2.05, -2.51);
  calFace.userData.readable = 'nursery-calendar';
  nurseryGroup.add(calFace);

  // Dresser & warm oil lamp on right side
  const dresser = addSolid(nurseryGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.25, 0.92, 0.52, 2, 0.02)), darkWoodMat));
  dresser.position.set(2.35, 0.46, -2.05);
  addSolid(nurseryGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.12, 0.18, 12)), brassMat)).position.set(2.15, 1.01, -2.02);
  const lampShade = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.18, 0.22, 16)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffe4a0, toneMapped: false }))
  );
  lampShade.position.set(2.15, 1.22, -2.02);
  nurseryGroup.add(lampShade);

  // Two wooden cradles side by side 1.2 m apart (x = -0.6 and +0.6 local -> 79.4 and 80.6 world)
  function buildCradle(localX, nameText, quiltHex, readableId) {
    const pivot = new THREE.Group();
    pivot.position.set(localX, 0, 0);

    // Curved rockers (2 arc segments underneath)
    for (const sz of [-0.28, 0.28]) {
      const rocker = addSolid(pivot, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.62, 0.032, 8, 20, Math.PI * 0.48)), darkWoodMat));
      rocker.rotation.z = Math.PI * 1.26;
      rocker.position.set(0, 0.62, sz);
    }

    // Cradle bed box (mattress top at y = 0.38)
    const base = addSolid(pivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.02, 0.18, 0.66, 2, 0.02)), warmWoodMat));
    base.position.y = 0.25;
    const quiltMat = gloss({ base: quiltHex, roughness: 0.72, clearcoat: 0.1 });
    const mattress = addSolid(pivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.94, 0.08, 0.58, 2, 0.02)), quiltMat));
    mattress.position.y = 0.35;

    // Headboard & footboard
    for (const sx of [-0.48, 0.48]) {
      const endBoard = addSolid(pivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.06, 0.48, 0.66, 2, 0.02)), darkWoodMat));
      endBoard.position.set(sx, 0.48, 0);
    }
    // Back rail + lower front rail (top at y = 0.54 so baby head & torso stay completely visible)
    const backRail = addSolid(pivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.96, 0.28, 0.05, 1, 0.01)), warmWoodMat));
    backRail.position.set(0, 0.48, -0.31);
    const frontRail = addSolid(pivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.96, 0.18, 0.05, 1, 0.01)), warmWoodMat));
    frontRail.position.set(0, 0.43, 0.31);

    // Painted name board on front of cradle
    const boardTex = makeSignTexture({
      width: 512,
      height: 128,
      bg: '#fbf2dc',
      border: '#6b4024',
      borderWidth: 10,
      lines: [{ text: nameText, px: 76, y: 66, color: '#2b1a10' }],
    });
    trackDisposables.push(boardTex);
    const boardMat = trackMat(new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.45 }));
    const board = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.62, 0.16)), boardMat);
    board.position.set(0, 0.42, 0.342);
    board.userData.readable = readableId;
    pivot.add(board);

    nurseryGroup.add(pivot);
    return pivot;
  }

  const leftCradle = buildCradle(-0.6, 'CHARLIE', '#8ab8d8', 'cradle-charlie');
  const rightCradle = buildCradle(0.6, 'ADOLF', '#c8b48a', 'cradle-adolf');

  // Warm 1889 Nursery Light (overpowers studio-warm's den blue light at x=80)
  const nurseryLight = new THREE.PointLight(0xffd89c, 2.5, 16, 1.1);
  nurseryLight.position.set(0, 2.6, 1.5);
  nurseryGroup.add(nurseryLight);

  // Prop: babies (rocks left or right cradle)
  const babiesGroup = new THREE.Group();
  nurseryGroup.add(babiesGroup);
  babiesGroup.userData.applyAnim = (animList, tRel = 0) => {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      leftCradle.visible = false;
      rightCradle.visible = false;
      return;
    }
    leftCradle.visible = true;
    rightCradle.visible = true;

    let active = null;
    for (const a of raw) {
      if (a.do === 'rock' && (a.t ?? 0) <= tRel) active = a;
    }
    leftCradle.rotation.z = 0;
    rightCradle.rotation.z = 0;
    if (active) {
      const dt = tRel - (active.t ?? 0);
      const which = String(active.which ?? active.target ?? active.item ?? active.on ?? 'left').toLowerCase();
      const angle = Math.sin(dt * 4.8) * 0.13 * (0.45 + 0.55 * Math.exp(-dt * 0.4));
      if (which === 'right') {
        rightCradle.rotation.z = angle;
      } else {
        leftCradle.rotation.z = angle;
      }
    }
  };

  return { babiesGroup };
}

// ============================================================================
// Zone 3: 1914 Sepia Silent-Film Set ([160, 0, 0])
// ============================================================================

function buildSilentZone(group, trackGeo, trackMat, trackDisposables) {
  const [sx, , sz] = ZONE_SILENT;
  const silentGroup = new THREE.Group();
  silentGroup.position.set(sx, 0, sz);
  group.add(silentGroup);

  // Every material in warm sepia / brown-grey tones
  const floorTex = makeWoodPlankTexture('gameshow:silentFloor', '#8b7254', 'rgba(42,30,18,0.45)', trackDisposables);
  const sepiaFloorMat = trackMat(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78 }));
  const sepiaLight = trackMat(new THREE.MeshStandardMaterial({ color: 0xcab28e, roughness: 0.65 }));
  const sepiaMid = trackMat(new THREE.MeshStandardMaterial({ color: 0x8e7250, roughness: 0.62 }));
  const sepiaDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b3824, roughness: 0.55 }));
  const sepiaIron = trackMat(new THREE.MeshStandardMaterial({ color: 0x33261a, roughness: 0.48, metalness: 0.35 }));
  const sepiaBrass = trackMat(new THREE.MeshStandardMaterial({ color: 0xb09060, roughness: 0.36, metalness: 0.55 }));
  const sepiaLampGlow = trackMat(new THREE.MeshBasicMaterial({ color: 0xf4dfb8, toneMapped: false }));

  // Enclosed sepia soundstage (16 x 14 x 8 m)
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(16, 14)), sepiaFloorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 1.5);
  floor.receiveShadow = true;
  silentGroup.add(floor);

  const backSoundWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(16, 8)), sepiaMid);
  backSoundWall.position.set(0, 4, -4.5);
  const leftSoundWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14, 8)), sepiaMid);
  leftSoundWall.rotation.y = Math.PI / 2;
  leftSoundWall.position.set(-8, 4, 1.5);
  const rightSoundWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14, 8)), sepiaMid);
  rightSoundWall.rotation.y = -Math.PI / 2;
  rightSoundWall.position.set(8, 4, 1.5);
  const ceilWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(16, 14)), sepiaDark);
  ceilWall.rotation.x = Math.PI / 2;
  ceilWall.position.set(0, 8, 1.5);
  silentGroup.add(backSoundWall, leftSoundWall, rightSoundWall, ceilWall);

  // Painted 1914 park backdrop + wooden stage braces
  const parkTex = makeSepiaParkBackdropTexture(trackDisposables);
  const parkMat = trackMat(new THREE.MeshStandardMaterial({ map: parkTex, roughness: 0.72 }));
  const parkDrop = addSolid(silentGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7.6, 4.2, 0.12, 1, 0.02)), sepiaDark));
  parkDrop.position.set(0, 2.1, -2.5);
  const parkFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.3, 3.9)), parkMat);
  parkFace.position.set(0, 2.1, -2.43);
  silentGroup.add(parkFace);

  // Sepia park path mat
  const pathStrip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.8, 3.2)), sepiaLight);
  pathStrip.rotation.x = -Math.PI / 2;
  pathStrip.position.set(0, 0.008, -0.8);
  silentGroup.add(pathStrip);

  // Park bench ([158.6, 0, -1.4])
  const bench = new THREE.Group();
  bench.position.set(-1.4, 0, -1.4);
  for (const lx of [-0.62, 0.62]) {
    addSolid(bench, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.08, 0.44, 0.46, 1, 0.01)), sepiaIron)).position.set(lx, 0.22, 0);
  }
  addSolid(bench, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.42, 0.06, 0.46, 1, 0.01)), sepiaDark)).position.set(0, 0.44, 0);
  addSolid(bench, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.42, 0.36, 0.05, 1, 0.01)), sepiaDark)).position.set(0, 0.72, -0.20);
  silentGroup.add(bench);

  // Vintage cast-iron park lamp post ([161.4, 0, -1.6])
  const lampPost = new THREE.Group();
  lampPost.position.set(1.4, 0, -1.6);
  addSolid(lampPost, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.18, 0.42, 10)), sepiaIron)).position.y = 0.21;
  addSolid(lampPost, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.08, 2.25, 10)), sepiaIron)).position.y = 1.52;
  lampPost.add(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.13, 0.34, 6)), sepiaLampGlow)).position.y = 2.78;
  addSolid(lampPost, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.16, 6)), sepiaIron)).position.y = 3.02;
  silentGroup.add(lampPost);

  // Director's chair with megaphone ([158.2, 0, 1.05])
  const dirChair = new THREE.Group();
  dirChair.position.set(-1.8, 0, 1.05);
  dirChair.rotation.y = 0.55;
  for (const lx of [-0.24, 0.24]) {
    addSolid(dirChair, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.88, 8)), sepiaDark)).position.set(lx, 0.44, -0.22);
    addSolid(dirChair, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8)), sepiaDark)).position.set(lx, 0.28, 0.20);
  }
  addSolid(dirChair, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.52, 0.05, 0.44, 1, 0.01)), sepiaLight)).position.set(0, 0.46, 0);
  addSolid(dirChair, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.50, 0.28, 0.04, 1, 0.01)), sepiaLight)).position.set(0, 0.78, -0.22);
  const megaphone = addSolid(dirChair, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.12, 0.34, 14)), sepiaBrass));
  megaphone.rotation.z = Math.PI / 2;
  megaphone.rotation.y = 0.35;
  megaphone.position.set(0, 0.58, 0.04);
  silentGroup.add(dirChair);

  // Two big 1914 carbon-arc film lights on stands
  for (const [lx, lz, rotY] of [[-2.2, 0.1, 0.65], [2.45, -0.35, -0.75]]) {
    const fl = new THREE.Group();
    fl.position.set(lx, 0, lz);
    fl.rotation.y = rotY;
    addSolid(fl, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 2.05, 8)), sepiaIron)).position.y = 1.025;
    for (let leg = 0; leg < 3; leg++) {
      const a = (leg / 3) * Math.PI * 2;
      const st = addSolid(fl, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.75, 6)), sepiaIron));
      st.position.set(Math.sin(a) * 0.22, 0.32, Math.cos(a) * 0.22);
      st.rotation.z = -Math.sin(a) * 0.45;
      st.rotation.x = Math.cos(a) * 0.45;
    }
    const hood = addSolid(fl, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.16, 0.38, 12)), sepiaDark));
    hood.rotation.x = Math.PI / 2;
    hood.position.y = 2.08;
    const fLens = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.24, 14)), sepiaLampGlow);
    fLens.position.set(0, 2.08, 0.20);
    fl.add(fLens);
    silentGroup.add(fl);
  }

  // ---- Prop: filmcam (hand-cranked 1914 wooden movie camera on tripod at silent.camera [161.65, 0, 1.15]) ----
  const filmcamGroup = new THREE.Group();
  filmcamGroup.position.set(1.65, 0, 1.15);
  filmcamGroup.rotation.y = 0.58; // points toward silent.tramp [160, 0, -0.3] with side crank & reels visible to front camera
  silentGroup.add(filmcamGroup);

  // Wooden tripod legs
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const leg = addSolid(filmcamGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.018, 1.18, 8)), sepiaDark));
    leg.position.set(Math.sin(a) * 0.20, 0.56, Math.cos(a) * 0.20);
    leg.rotation.z = -Math.sin(a) * 0.32;
    leg.rotation.x = Math.cos(a) * 0.32;
  }
  // Wooden camera box
  const camBox = addSolid(filmcamGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.28, 0.32, 0.42, 2, 0.02)), sepiaDark));
  camBox.position.y = 1.24;
  // Brass lens pointing -Z (toward silent.tramp)
  const lens = addSolid(filmcamGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.075, 0.18, 12)), sepiaBrass));
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 1.26, -0.26);

  // Dual film reels on top (axle along X so rotation.x spins visibly in front/3-quarter view)
  function makeFilmReel(zOff) {
    const reel = new THREE.Group();
    reel.position.set(0, 1.54, zOff);
    const drum = addSolid(reel, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.055, 18)), sepiaIron));
    drum.rotation.z = Math.PI / 2;
    for (let sp = 0; sp < 4; sp++) {
      const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.26, 0.022)), sepiaLight);
      spoke.rotation.x = (sp / 4) * Math.PI;
      reel.add(spoke);
    }
    filmcamGroup.add(reel);
    return reel;
  }
  const reelFront = makeFilmReel(-0.11);
  const reelBack = makeFilmReel(0.13);

  // Side crank handle on -X side (facing the front MS camera)
  const crankPivot = new THREE.Group();
  crankPivot.position.set(-0.155, 1.22, 0.04);
  const crankArm = addSolid(crankPivot, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, 0.18, 0.028)), sepiaBrass));
  crankArm.position.set(-0.015, -0.075, 0);
  const crankKnob = addSolid(crankPivot, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.07, 10)), sepiaDark));
  crankKnob.rotation.z = Math.PI / 2;
  crankKnob.position.set(-0.055, -0.155, 0);
  filmcamGroup.add(crankPivot);

  filmcamGroup.userData.applyAnim = (animList, tRel = 0) => {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      filmcamGroup.visible = false;
      return;
    }
    filmcamGroup.visible = true;
    let active = null;
    for (const a of raw) {
      if (a.do === 'crank' && (a.t ?? 0) <= tRel) active = a;
    }
    if (active) {
      const dt = tRel - (active.t ?? 0);
      crankPivot.rotation.x = -dt * 6.5;
      reelFront.rotation.x = -dt * 4.5;
      reelBack.rotation.x = -dt * 4.5;
    } else {
      crankPivot.rotation.x = 0;
      reelFront.rotation.x = 0;
      reelBack.rotation.x = 0;
    }
  };

  // Warm sepia local lighting
  const silentLight = new THREE.PointLight(0xffdfb0, 7, 20, 1.1);
  silentLight.position.set(0, 3.2, 2.2);
  silentGroup.add(silentLight);

  return { filmcamGroup };
}

// ============================================================================
// Zone 4: 1940 Cinema Front ([240, 0, 0])
// ============================================================================

function buildCinemaZone(group, anchors, opts, trackGeo, trackMat, trackDisposables) {
  const [cx, , cz] = ZONE_CINEMA;
  const cinemaGroup = new THREE.Group();
  cinemaGroup.position.set(cx, 0, cz);
  group.add(cinemaGroup);

  const brickMat = gloss({ base: '#8c3b2e', roughness: 0.62, clearcoat: 0.15 });
  const creamDecoMat = gloss({ base: '#dfd0b4', roughness: 0.42, clearcoat: 0.35 });
  const navyFacadeMat = gloss({ base: '#1e2c4a', roughness: 0.48, clearcoat: 0.30 });
  const brassMat = gloss({ base: '#e2b24a', metal: 0.9, roughness: 0.22 });
  const woodDoorMat = gloss({ base: '#5a2418', roughness: 0.35, clearcoat: 0.7 });
  const pavementMat = gloss({ base: '#787b84', roughness: 0.75, clearcoat: 0.1 });
  const asphaltMat = gloss({ base: '#2b2e38', roughness: 0.82, clearcoat: 0.1 });
  const redVelvetMat = gloss({ base: '#b8222a', roughness: 0.55, clearcoat: 0.25 });
  const glassGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffdea0, toneMapped: false }));

  // Pavement & Street + surrounding 1940 buildings so WS has zero empty void
  const pavement = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(32, 0.14, 7.6, 1, 0.02)), pavementMat);
  pavement.position.set(0, -0.07, 0.4);
  pavement.receiveShadow = true;
  cinemaGroup.add(pavement);

  const street = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(36, 16)), asphaltMat);
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, -0.14, 11.5);
  cinemaGroup.add(street);

  // Main Cinema Facade
  const mainFacade = addSolid(cinemaGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(12.4, 9.5, 2.2, 1, 0.04)), creamDecoMat));
  mainFacade.position.set(0, 4.75, -3.2);
  const upperTrim = addSolid(cinemaGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(12.7, 0.6, 2.3, 1, 0.03)), brassMat));
  upperTrim.position.set(0, 9.2, -3.2);

  // Flanking 1940 street buildings + distant dusk backdrop wall behind camera
  for (const sx of [-1, 1]) {
    const flank = addSolid(cinemaGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(10.5, 11.0, 4.2, 1, 0.04)), sx < 0 ? brickMat : navyFacadeMat));
    flank.position.set(sx * 11.2, 5.5, -3.0);
  }
  const duskBackdrop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(42, 18)), navyFacadeMat);
  duskBackdrop.position.set(0, 8.5, -5.0);
  cinemaGroup.add(duskBackdrop);

  // Cinema Entrance Doors & Brass Mullions
  const lobbyWall = addSolid(cinemaGroup, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 3.3, 0.3)), woodDoorMat));
  lobbyWall.position.set(0, 1.65, -2.05);
  for (const dx of [-1.7, 1.7]) {
    const doorPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.15, 2.35)), glassGlowMat);
    doorPane.position.set(dx, 1.35, -1.89);
    cinemaGroup.add(doorPane);
  }

  // Two Lit Poster Frames
  const posterSpecs = [
    [-3.85, 'THE GREAT DICTATOR', '#c92a2a'],
    [3.85, 'IN SOUND! 1940', '#244d9c'],
  ];
  for (const [px, sub, col] of posterSpecs) {
    const pFrame = addSolid(cinemaGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.42, 2.10, 0.14, 1, 0.02)), brassMat));
    pFrame.position.set(px, 1.75, -2.04);
    const pTex = makePosterTexture(sub, col, trackDisposables);
    const pMat = trackMat(new THREE.MeshStandardMaterial({
      map: pTex,
      emissive: 0xffe8c0,
      emissiveMap: pTex,
      emissiveIntensity: 0.45,
      roughness: 0.4,
    }));
    const pFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.22, 1.88)), pMat);
    pFace.position.set(px, 1.75, -1.96);
    cinemaGroup.add(pFace);
  }

  // Art-Deco Ticket Booth at [240, 0, -1.05]
  const booth = new THREE.Group();
  booth.position.set(0, 0, -1.05);
  addSolid(booth, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.66, 0.92, 8)), brickMat)).position.y = 0.46;
  booth.add(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.56, 0.56, 0.95, 8)), glassGlowMat)).position.y = 1.38;
  addSolid(booth, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.62, 0.28, 8)), brassMat)).position.y = 1.98;
  cinemaGroup.add(booth);

  // Velvet rope stanchions guiding the queue along the pavement
  for (let i = 0; i < 4; i++) {
    const sx = -3.8 + i * 1.15;
    const post = addSolid(cinemaGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.035, 0.88, 10)), brassMat));
    post.position.set(sx, 0.44, -0.05);
    const knob = addSolid(cinemaGroup, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 10, 8)), brassMat));
    knob.position.set(sx, 0.90, -0.05);
    if (i < 3) {
      const rope = addSolid(cinemaGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 1.15, 8)), redVelvetMat));
      rope.rotation.z = Math.PI / 2;
      rope.position.set(sx + 0.575, 0.78, -0.05);
    }
  }

  // ---- Prop: marquee ----
  const marqueeGroup = new THREE.Group();
  marqueeGroup.position.set(0, 4.05, -0.8);
  cinemaGroup.add(marqueeGroup);

  const mBox = addSolid(marqueeGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(6.4, 1.42, 2.6, 2, 0.04)), brickMat));
  const mTrimTop = addSolid(marqueeGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(6.6, 0.14, 2.75, 1, 0.02)), brassMat));
  mTrimTop.position.y = 0.72;
  const mTrimBot = addSolid(marqueeGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(6.6, 0.14, 2.75, 1, 0.02)), brassMat));
  mTrimBot.position.y = -0.72;

  const marqueeTex = makeSignTexture({
    width: 1024,
    height: 256,
    bg: '#fff3d4',
    border: '#1e1610',
    borderWidth: 12,
    lines: [
      { text: 'CHARLIE CHAPLIN', px: 68, y: 78, color: '#1b1410' },
      { text: 'THE GREAT DICTATOR', px: 74, y: 174, color: '#a81c18' },
    ],
  });
  trackDisposables.push(marqueeTex);
  const marqueeSignMat = trackMat(new THREE.MeshStandardMaterial({
    map: marqueeTex,
    emissive: 0xffe4a8,
    emissiveMap: marqueeTex,
    emissiveIntensity: 0.95,
    roughness: 0.3,
  }));
  const marqueeSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.8, 1.15)), marqueeSignMat);
  marqueeSign.position.set(0, 0, 1.32);
  marqueeSign.userData.readable = 'cinema-marquee';
  marqueeGroup.add(marqueeSign);

  // 36 Chasing Light Bulbs around the front of the marquee
  const mBulbGeo = trackGeo(new THREE.SphereGeometry(0.056, 10, 8));
  const marqueeBulbs = [];
  for (let i = 0; i < 18; i++) {
    const bx = lerp(-2.95, 2.95, i / 17);
    for (const by of [0.72, -0.72]) {
      const mat = trackMat(new THREE.MeshBasicMaterial({ color: 0x3a342c, toneMapped: false }));
      const b = new THREE.Mesh(mBulbGeo, mat);
      b.position.set(bx, by, 1.38);
      marqueeGroup.add(b);
      marqueeBulbs.push(mat);
    }
  }

  const marqueeLight = new THREE.PointLight(0xffdd90, 6, 18, 1.15);
  marqueeLight.position.set(0, -0.6, 2.1);
  marqueeGroup.add(marqueeLight);

  // Dusk ambient fill
  const duskFill = new THREE.PointLight(0x98b4ee, 4.0, 24, 1.1);
  duskFill.position.set(0, 5.8, 6.5);
  cinemaGroup.add(duskFill);

  marqueeGroup.userData.applyAnim = (animList, tRel = 0) => {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      marqueeGroup.visible = false;
      return;
    }
    marqueeGroup.visible = true;

    const lightAnims = raw.filter((a) => a.do === 'light');
    let lit = lightAnims.length === 0;
    let dt = tRel;
    if (lightAnims.length > 0) {
      let active = null;
      for (const a of lightAnims) {
        if ((a.t ?? 0) <= tRel) active = a;
      }
      if (active) {
        lit = true;
        dt = tRel - (active.t ?? 0);
      }
    }

    if (!lit) {
      marqueeSignMat.emissiveIntensity = 0.14;
      marqueeLight.intensity = 1.8;
      for (const m of marqueeBulbs) m.color.setHex(0x3a342c);
    } else {
      marqueeSignMat.emissiveIntensity = 0.95;
      marqueeLight.intensity = 6.0;
      const step = Math.floor(dt * 8);
      for (let i = 0; i < marqueeBulbs.length; i++) {
        marqueeBulbs[i].color.setHex((i + step) % 3 === 0 ? 0xfff8c8 : 0xffb236);
      }
    }
  };

  // Optional pavement queue crowd (setOpts.queue)
  let queueHandle = null;
  if (opts.queue) {
    const total = Math.max(3, opts.queue.count ?? 18);
    const segs = [
      [cx - 3.8, 0, 0.55],
      [cx - 2.4, 0, 0.55],
      [cx - 1.0, 0, 0.55],
    ];
    const perSeg = Math.ceil(total / segs.length);
    const combined = new THREE.Group();
    const subCrowds = segs.map((area, idx) => {
      const c = createCrowd(
        {
          radius: 0.65,
          faceTarget: true,
          target: [cx, 0, -1.05],
          ...opts.queue,
          count: idx === segs.length - 1 ? Math.max(1, total - perSeg * 2) : perSeg,
          area,
          seed: `${opts.queue.seed || 'gameshow:queue'}:${idx}`,
        },
        { anchors }
      );
      combined.add(c.group);
      trackDisposables.push(c);
      return c;
    });
    group.add(combined);
    queueHandle = {
      group: combined,
      applyAnim(a, t) { for (const c of subCrowds) c.applyAnim(a, t); },
      update(f, cam) { for (const c of subCrowds) c.update(f, cam); },
    };
  }

  return { marqueeGroup, queueHandle };
}

// ============================================================================
// Set Entry Point
// ============================================================================

export function buildGameshow(opts = {}) {
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  const anchors = {
    'stage.left': [-2.6, 0, -0.58],
    'stage.right': [2.6, 0, -0.58],
    'stage.mic': [0, 0, 0.75],
    'judge.seat': [6.20, 0, 2.63],
    'stage.audience': [-5.0, 0, 7.0],
    'stage.wide': [0, 3.2, 12],
    'stage.front': [0, 1.5, 5],
    'nursery.left': [79.4, 0.38, 0],
    'nursery.right': [80.6, 0.38, 0],
    'silent.tramp': [160.0, 0, -0.3],
    'silent.camera': [161.65, 0, 1.15],
    'cinema.front': [240.0, 0, 0.6],
  };

  const { micGroup, spotGroup, globe, globe2, confettiGroup, updateStage } =
    buildStageZone(group, anchors, trackGeo, trackMat, disposables);
  const { babiesGroup } = buildNurseryZone(group, trackGeo, trackMat, disposables);
  const { filmcamGroup } = buildSilentZone(group, trackGeo, trackMat, disposables);
  const { marqueeGroup, queueHandle } = buildCinemaZone(group, anchors, opts, trackGeo, trackMat, disposables);

  // Audience bleachers crowd (setOpts.audience)
  let audienceHandle = null;
  if (opts.audience) {
    const total = Math.max(6, opts.audience.count ?? 30);
    const bleacherAng = Math.atan2(5.0, -7.0);
    const sinB = Math.sin(bleacherAng);
    const cosB = Math.cos(bleacherAng);
    const slots = [];
    for (const tier of [
      { rowZ: -1.0, y: 0.32 },
      { rowZ: 0.05, y: 0.64 },
      { rowZ: 1.10, y: 0.96 },
    ]) {
      for (const rowX of [-1.0, 1.0]) {
        slots.push([
          -5.0 + cosB * rowX + sinB * tier.rowZ,
          tier.y,
          7.0 - sinB * rowX + cosB * tier.rowZ,
        ]);
      }
    }
    const perSlot = Math.ceil(total / slots.length);
    const combined = new THREE.Group();
    let remaining = total;
    const subCrowds = slots.map((area, idx) => {
      const cnt = idx === slots.length - 1 ? Math.max(1, remaining) : Math.min(perSlot, remaining);
      remaining -= cnt;
      const c = createCrowd(
        {
          radius: 0.50,
          faceTarget: true,
          target: [0, 1.0, 0],
          ...opts.audience,
          count: cnt,
          area,
          seed: `${opts.audience.seed || 'gameshow:aud'}:${idx}`,
        },
        { anchors }
      );
      combined.add(c.group);
      disposables.push(c);
      return c;
    });
    group.add(combined);
    audienceHandle = {
      group: combined,
      applyAnim(a, t) { for (const c of subCrowds) c.applyAnim(a, t); },
      update(f, cam) { for (const c of subCrowds) c.update(f, cam); },
    };
  }

  const props = {
    mic: micGroup,
    globe,
    globe2,
    confetti: confettiGroup,
    spot: spotGroup,
    babies: babiesGroup,
    filmcam: filmcamGroup,
    marquee: marqueeGroup,
  };
  if (audienceHandle) props.audience = audienceHandle.group;
  if (queueHandle) props.queue = queueHandle.group;

  let lastGlobalFrame = 0;
  let shotOffsetFrames = 0;

  function applyProps(propSpecs, tRel = 0, fps = 30) {
    const fRate = fps || 30;
    shotOffsetFrames = Math.round((lastGlobalFrame / fRate - tRel) * fRate);

    const animated = new Set();
    for (const ps of propSpecs || []) {
      if (ps.id === 'audience' && audienceHandle) {
        audienceHandle.applyAnim(ps.anim, tRel);
        animated.add('audience');
      } else if (ps.id === 'queue' && queueHandle) {
        queueHandle.applyAnim(ps.anim, tRel);
        animated.add('queue');
      } else {
        const target = props[ps.id];
        if (target?.userData?.applyAnim) {
          target.userData.applyAnim(ps.anim, tRel, fRate);
          animated.add(ps.id);
        }
      }
    }

    if (!animated.has('mic')) micGroup.userData.applyAnim([], tRel);
    if (!animated.has('globe')) globe.userData.applyAnim([], tRel);
    if (!animated.has('globe2')) globe2.userData.applyAnim([], tRel);
    if (!animated.has('confetti')) confettiGroup.userData.applyAnim([], tRel);
    if (!animated.has('spot')) spotGroup.userData.applyAnim([], tRel);
    if (!animated.has('babies')) babiesGroup.userData.applyAnim([], tRel);
    if (!animated.has('filmcam')) filmcamGroup.userData.applyAnim([], tRel);
    if (!animated.has('marquee')) marqueeGroup.userData.applyAnim([], tRel);
    if (audienceHandle && !animated.has('audience')) audienceHandle.applyAnim([], tRel);
    if (queueHandle && !animated.has('queue')) queueHandle.applyAnim([], tRel);
  }

  function update(tSec, frame) {
    const f = typeof frame === 'number' ? frame : Math.round(tSec * 30);
    const t = f / 30;
    lastGlobalFrame = f;
    updateStage(t);
    const localFrame = Math.max(0, f - shotOffsetFrames);
    if (audienceHandle) audienceHandle.update(localFrame);
    if (queueHandle) queueHandle.update(localFrame);
  }

  applyProps([], 0, 30);
  update(0, 0);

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
