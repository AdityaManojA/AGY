import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gloss } from '../materials/gloss.js';
import { clamp, ease, lerp, rng } from '../core/time.js';
import { createCrowd } from './crowd.js';
import { makeSignTexture } from './sign.js';

const ZONE_FORUM = [90, 0, 0];
const ZONE_AQUEDUCT = [-420, 0, 0];

const ARCH_R_IN = 3.5;
const ARCH_SPRING_Y = -1.2;
const ARCH_DECK_Y = 2.9;
const ARCH_VOUSSOIR_COUNT = 17;

const SLAB_Z = -14;
const SLAB_LEN = 8.4;
const SLAB_W = 2.6;
const SLAB_THICK = 0.45;
const SLAB_TOP_Y = 2.05;
const SLAB_BOT_Y = 1.60;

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

function createStoneTexture(seed, baseHex, jointHex, cols, rows, trackDisposables) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const cw = size / cols;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off;
      const y = r * rh;
      const tone = Math.round((rand() - 0.5) * 18);
      ctx.fillStyle = tone > 0 ? `rgba(255,248,230,${(tone / 180).toFixed(3)})` : `rgba(45,30,15,${(-tone / 180).toFixed(3)})`;
      ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      ctx.strokeStyle = jointHex;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, cw, rh);
    }
  }

  for (let i = 0; i < 650; i++) {
    ctx.globalAlpha = 0.10 + rand() * 0.14;
    ctx.fillStyle = rand() > 0.5 ? '#fff6e0' : '#4a3822';
    ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 4, 2 + rand() * 4);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function createGrassTexture(seed, baseHex, stripeHex, trackDisposables) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  for (let s = 0; s < 8; s++) {
    if (s % 2 === 1) {
      ctx.fillStyle = stripeHex;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(s * (size / 8), 0, size / 8, size);
    }
  }
  for (let i = 0; i < 1200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const a = rand() * Math.PI * 2;
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = rand() > 0.5 ? '#88bc54' : '#3b6a25';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function createRiverbedTexture(trackDisposables) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = rng('bridges:riverbed');

  ctx.fillStyle = '#8b7a58';
  ctx.fillRect(0, 0, size, size);
  const cols = ['#a8966e', '#766547', '#bcae85', '#65583d'];
  for (let i = 0; i < 1600; i++) {
    ctx.globalAlpha = 0.35 + rand() * 0.4;
    ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 2 + rand() * 6, 1.5 + rand() * 4, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 36);
  tex.needsUpdate = true;
  trackDisposables.push(tex);
  return tex;
}

function createPlazaTexture(trackDisposables) {
  return createStoneTexture('bridges:plaza', '#dfd2b8', 'rgba(95,78,56,0.38)', 6, 6, trackDisposables);
}

function createGlossTexturedMat(tex, roughness, clearcoat, trackMat, repeatX = 1, repeatY = 1) {
  const t = tex.clone();
  t.repeat.set(repeatX, repeatY);
  t.needsUpdate = true;
  trackMat(t);
  return trackMat(new THREE.MeshPhysicalMaterial({
    map: t,
    roughness,
    metalness: 0,
    clearcoat,
    clearcoatRoughness: 0.14,
  }));
}

function buildCypress(h, mat, trunkMat, trackGeo) {
  const g = new THREE.Group();
  const trunk = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.22, h * 0.24, 8)), trunkMat));
  trunk.position.y = h * 0.12;
  const cone1 = addSolid(g, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(h * 0.17, h * 0.82, 10)), mat));
  cone1.position.y = h * 0.56;
  const cone2 = addSolid(g, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(h * 0.14, h * 0.48, 10)), mat));
  cone2.position.y = h * 0.36;
  return g;
}

function buildUmbrellaPine(h, foliageMat, trunkMat, trackGeo) {
  const g = new THREE.Group();
  const trunk = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.28, h * 0.78, 8)), trunkMat));
  trunk.position.y = h * 0.39;
  trunk.rotation.z = 0.04;
  for (const [ox, oy, oz, rx, ry] of [
    [0, h * 0.80, 0, h * 0.42, h * 0.18],
    [-h * 0.14, h * 0.76, h * 0.10, h * 0.28, h * 0.13],
    [h * 0.15, h * 0.77, -0.08, h * 0.28, h * 0.13],
  ]) {
    const cap = addSolid(g, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1, 12, 8)), foliageMat));
    cap.position.set(ox, oy, oz);
    cap.scale.set(rx, ry, rx);
  }
  return g;
}

function buildRomanHouse(w, h, d, wallMat, roofMat, woodMat, darkMat, trackGeo) {
  const g = new THREE.Group();
  const plinth = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(w + 0.25, 0.26, d + 0.25, 1, 0.03)), wallMat));
  plinth.position.y = 0.13;
  const body = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(w, h, d, 2, 0.05)), wallMat));
  body.position.y = 0.26 + h * 0.5;

  const roof = addSolid(g, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.82, h * 0.45, 4)), roofMat));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set((w * 1.12) / Math.max(w, d), 1, (d * 1.12) / Math.max(w, d));
  roof.position.y = 0.26 + h + h * 0.21;

  const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.26, h * 0.54, 0.08)), darkMat);
  door.position.set(0, 0.26 + h * 0.27, d * 0.5 + 0.02);
  g.add(door);

  const lintel = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(w * 0.34, 0.14, 0.16, 1, 0.02)), woodMat));
  lintel.position.set(0, 0.26 + h * 0.56, d * 0.5 + 0.04);

  for (const sx of [-1, 1]) {
    const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.16, h * 0.24, 0.08)), darkMat);
    win.position.set(sx * w * 0.30, 0.26 + h * 0.64, d * 0.5 + 0.02);
    const shutter = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(w * 0.09, h * 0.26, 0.06, 1, 0.01)), woodMat));
    shutter.position.set(sx * (w * 0.30 + w * 0.12), 0.26 + h * 0.64, d * 0.5 + 0.03);
    g.add(win);
  }
  return g;
}

function buildBarrelAndAmphoraCluster(woodMat, ironMat, terraMat, trackGeo) {
  const g = new THREE.Group();
  for (const [bx, by, bz, rz] of [[0, 0.36, 0, 0], [0.58, 0.36, 0.12, 0], [0.28, 0.26, 0.62, Math.PI / 2]]) {
    const barrel = new THREE.Group();
    const bBody = addSolid(barrel, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.70, 12)), woodMat));
    for (const ry of [-0.22, 0.22]) {
      const hoop = addSolid(barrel, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.245, 0.022, 6, 16)), ironMat));
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = ry;
    }
    barrel.position.set(bx, by, bz);
    barrel.rotation.z = rz;
    if (rz !== 0) barrel.rotation.y = 0.4;
    g.add(barrel);
  }
  for (const [ax, az, sc] of [[-0.52, 0.35, 0.9], [-0.36, 0.62, 0.78]]) {
    const pot = new THREE.Group();
    const body = addSolid(pot, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 10, 8)), terraMat));
    body.scale.set(1, 1.35, 1);
    body.position.y = 0.24;
    const neck = addSolid(pot, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.09, 0.18, 8)), terraMat));
    neck.position.y = 0.48;
    const rim = addSolid(pot, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.075, 0.02, 6, 10)), terraMat));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.57;
    pot.scale.setScalar(sc);
    pot.position.set(ax, 0, az);
    g.add(pot);
  }
  return g;
}

function buildStaticMarketCart(woodMat, wheelMat, canvasMat, trackGeo) {
  const g = new THREE.Group();
  const bed = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.75, 0.14, 1.05, 1, 0.02)), woodMat));
  bed.position.y = 0.48;
  for (const sz of [-0.46, 0.46]) {
    const side = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.70, 0.40, 0.08, 1, 0.02)), woodMat));
    side.position.set(0, 0.72, sz);
  }
  const hoop = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.52, 0.52, 1.45, 12, 1, false, 0, Math.PI)), canvasMat));
  hoop.rotation.z = Math.PI / 2;
  hoop.rotation.x = -Math.PI / 2;
  hoop.position.set(0, 0.90, 0);
  const wGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.10, 14));
  wGeo.rotateX(Math.PI / 2);
  for (const [wx, wz] of [[-0.55, -0.58], [0.55, -0.58], [-0.55, 0.58], [0.55, 0.58]]) {
    const w = addSolid(g, new THREE.Mesh(wGeo, wheelMat));
    w.position.set(wx, 0.32, wz);
  }
  return g;
}

function buildColumn(height, radius, marbleMat, goldMat, trackGeo) {
  const g = new THREE.Group();
  const base = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(radius * 2.5, 0.18, radius * 2.5, 1, 0.02)), marbleMat));
  base.position.y = 0.09;
  const torus = addSolid(g, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(radius * 1.06, 0.055, 8, 18)), marbleMat));
  torus.rotation.x = Math.PI / 2;
  torus.position.y = 0.21;
  const shaft = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius * 0.86, radius, height - 0.55, 16)), marbleMat));
  shaft.position.y = 0.22 + (height - 0.55) * 0.5;
  const cap = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius * 1.25, radius * 0.86, 0.24, 16)), goldMat));
  cap.position.y = height - 0.22;
  const abacus = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(radius * 2.6, 0.14, radius * 2.6, 1, 0.02)), marbleMat));
  abacus.position.y = height - 0.07;
  return g;
}

function buildVoussoirGeometry(theta0, theta1, rIn, rOut, depth, trackGeo) {
  const gap = 0.012;
  const a0 = theta0 + gap;
  const a1 = theta1 - gap;
  const shape = new THREE.Shape();
  shape.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
  shape.lineTo(Math.cos(a0) * rOut, Math.sin(a0) * rOut);
  const steps = 3;
  for (let s = 1; s <= steps; s++) {
    const a = lerp(a0, a1, s / steps);
    shape.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
  }
  for (let s = steps; s >= 0; s--) {
    const a = lerp(a0, a1, s / steps);
    shape.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
  }
  shape.closePath();

  const geo = trackGeo(new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 2,
  }));
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function buildArchBridgeAndVoussoirs(parent, mats, trackGeo, trackMat) {
  const bridgeGroup = new THREE.Group();
  parent.add(bridgeGroup);

  // Permanent stone abutments & ramps from banks (y=0 at x=±9.2) up to arch deck ends (x=±3.8, y=2.9)
  for (const sx of [-1, 1]) {
    const abutment = addSolid(bridgeGroup, new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(1.1, 4.15, 2.75, 2, 0.04)),
      mats.archStone
    ));
    abutment.position.set(sx * 4.05, 0.85, 0);

    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(5.4, 0);
    rampShape.lineTo(5.4, 2.90);
    rampShape.lineTo(0, 0);
    rampShape.closePath();
    const rampGeo = trackGeo(new THREE.ExtrudeGeometry(rampShape, { depth: 2.66, bevelEnabled: false }));
    rampGeo.translate(0, 0, -1.33);
    if (sx > 0) rampGeo.scale(-1, 1, 1);
    const ramp = addSolid(bridgeGroup, new THREE.Mesh(rampGeo, mats.archStone));
    ramp.position.set(sx * 9.2, 0, 0);

    // Ramp low parapet curbs
    const rLen = Math.hypot(5.4, 2.90);
    const rSlope = Math.atan2(2.90, 5.4);
    for (const sz of [-1.22, 1.22]) {
      const curb = addSolid(bridgeGroup, new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(rLen, 0.34, 0.24, 1, 0.03)),
        mats.archTrim
      ));
      curb.position.set(sx * 6.5, 1.56, sz);
      curb.rotation.z = sx > 0 ? -rSlope : rSlope;
    }
  }

  // Mid-span spandrel fill + deck + parapet (hidden during build until keystone lands)
  const midSpanGroup = new THREE.Group();
  bridgeGroup.add(midSpanGroup);

  const deckSlab = addSolid(midSpanGroup, new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(7.7, 0.26, 2.72, 2, 0.03)),
    mats.archDeck
  ));
  deckSlab.position.set(0, ARCH_DECK_Y - 0.13, 0);

  for (const sz of [-1.22, 1.22]) {
    const parapet = addSolid(midSpanGroup, new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(7.7, 0.34, 0.24, 1, 0.03)),
      mats.archTrim
    ));
    parapet.position.set(0, ARCH_DECK_Y + 0.17, sz);
  }

  // Stepped spandrel masonry panels above the arch haunches (x = ±1.4..±3.6)
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const px = sx * (1.25 + k * 0.56);
      const archTopY = ARCH_SPRING_Y + Math.sqrt(Math.max(0.1, (ARCH_R_IN + 0.50) ** 2 - px * px));
      const h = Math.max(0.20, ARCH_DECK_Y - 0.24 - archTopY);
      const block = addSolid(midSpanGroup, new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.58, h, 2.52, 1, 0.02)),
        mats.archStone
      ));
      block.position.set(px, archTopY + h * 0.5, 0);
    }
  }

  // 17 separate wedge-shaped voussoirs (i=0 right springer, i=8 keystone, i=16 left springer)
  const voussoirsGroup = new THREE.Group();
  bridgeGroup.add(voussoirsGroup);
  const stones = [];

  for (let i = 0; i < ARCH_VOUSSOIR_COUNT; i++) {
    const isKey = i === 8;
    const theta0 = (i / ARCH_VOUSSOIR_COUNT) * Math.PI;
    const theta1 = ((i + 1) / ARCH_VOUSSOIR_COUNT) * Math.PI;
    const rIn = isKey ? ARCH_R_IN - 0.04 : ARCH_R_IN;
    const rOut = isKey ? ARCH_R_IN + 0.62 : ARCH_R_IN + 0.48;
    const depth = isKey ? 2.86 : 2.70;
    const geo = buildVoussoirGeometry(theta0, theta1, rIn, rOut, depth, trackGeo);
    const mat = trackMat(mats.voussoirBase.clone());
    if (isKey) {
      mat.color.set('#edd396');
    } else if (i % 2 === 1) {
      mat.color.offsetHSL(0, 0, -0.025);
    }
    const mesh = addSolid(voussoirsGroup, new THREE.Mesh(geo, mat));
    mesh.position.set(0, ARCH_SPRING_Y, 0);
    stones.push({ mesh, mat, isKey, idx: i });
  }

  function applyVoussoirsAnim(animList, tRel = 0) {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      voussoirsGroup.visible = false;
      midSpanGroup.visible = false;
      return;
    }
    voussoirsGroup.visible = true;

    let buildAnim = null;
    let glowAnim = null;
    for (const a of raw) {
      if (a.do === 'build') buildAnim = a;
      else if (a.do === 'glow') glowAnim = a;
    }

    // Default state: complete arch, no glow
    for (const s of stones) {
      s.mesh.visible = true;
      s.mesh.position.set(0, ARCH_SPRING_Y, 0);
      s.mesh.scale.setScalar(1);
      s.mat.emissive.setHex(0x000000);
      s.mat.emissiveIntensity = 0;
    }
    midSpanGroup.visible = true;

    if (buildAnim) {
      const t0 = buildAnim.t ?? 0;
      const dur = Math.max(0.1, buildAnim.dur ?? 1.8);
      const u = clamp((tRel - t0) / dur, 0, 1);

      if (u < 1) {
        midSpanGroup.visible = u > 0.93;
        if (midSpanGroup.visible) {
          const dk = clamp((u - 0.93) / 0.07, 0, 1);
          midSpanGroup.position.y = (1 - ease.outCubic(dk)) * 1.4;
        } else {
          midSpanGroup.position.y = 0;
        }

        for (const s of stones) {
          // Springers (0 and 16) are always in place before t
          const distFromEnd = Math.min(s.idx, ARCH_VOUSSOIR_COUNT - 1 - s.idx);
          if (distFromEnd === 0) {
            s.mesh.visible = true;
            s.mesh.position.set(0, ARCH_SPRING_Y, 0);
            continue;
          }
          if (u <= 0) {
            s.mesh.visible = false;
            continue;
          }
          // Pairs 1..7 over u in [0, 0.80]; keystone (dist=8) last over [0.76, 0.96]
          const startU = s.isKey ? 0.76 : ((distFromEnd - 1) / 7) * 0.66;
          const spanU = s.isKey ? 0.20 : 0.16;
          if (u < startU) {
            s.mesh.visible = false;
            continue;
          }
          s.mesh.visible = true;
          const lu = clamp((u - startU) / spanU, 0, 1);
          const drop = (1 - ease.outCubic(lu)) * 3.0;
          const bounce = lu > 0.72 && lu < 1.0 ? Math.sin(((lu - 0.72) / 0.28) * Math.PI) * 0.14 : 0;
          s.mesh.position.set(0, ARCH_SPRING_Y + drop + bounce, 0);
        }
      } else {
        midSpanGroup.position.y = 0;
      }
    }

    if (glowAnim) {
      const t0 = glowAnim.t ?? 0;
      const dur = Math.max(0.1, glowAnim.dur ?? 1.2);
      if (tRel >= t0) {
        const w = clamp((tRel - t0) / dur, 0, 1.5);
        for (const s of stones) {
          const d = Math.abs(s.idx - 8) / 8; // 0 at keystone, 1 at springers
          const arrive = d * 0.78;
          const pulse = Math.exp(-Math.pow((w - arrive) / 0.16, 2)) * 1.15;
          const hold = clamp((w - arrive) / 0.14, 0, 1) * 0.36;
          s.mat.emissive.setHex(0x4a8fe0);
          s.mat.emissiveIntensity = pulse + hold;
        }
      }
    }
  }

  applyVoussoirsAnim([], 0);
  voussoirsGroup.userData.applyAnim = applyVoussoirsAnim;

  return { voussoirsGroup };
}

function buildSlabBridge(parent, mats, trackGeo, trackMat, trackDisposables) {
  const slabRoot = new THREE.Group();
  parent.add(slabRoot);

  // Two square stone piers on the riverbanks (tops at y = 1.60) + bank ramps
  for (const sx of [-1, 1]) {
    const pier = addSolid(slabRoot, new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(1.15, 3.8, 2.75, 2, 0.04)),
      mats.archStone
    ));
    pier.position.set(sx * 4.05, -0.30, SLAB_Z);

    const cap = addSolid(slabRoot, new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(1.28, 0.14, 2.88, 1, 0.02)),
      mats.archTrim
    ));
    cap.position.set(sx * 4.05, 1.53, SLAB_Z);

    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(4.4, 0);
    rampShape.lineTo(4.4, SLAB_TOP_Y);
    rampShape.lineTo(0, 0);
    rampShape.closePath();
    const rampGeo = trackGeo(new THREE.ExtrudeGeometry(rampShape, { depth: SLAB_W, bevelEnabled: false }));
    rampGeo.translate(0, 0, -SLAB_W * 0.5);
    if (sx > 0) rampGeo.scale(-1, 1, 1);
    const ramp = addSolid(slabRoot, new THREE.Mesh(rampGeo, mats.archStone));
    ramp.position.set(sx * 8.6, 0, SLAB_Z);
  }

  const slabProp = new THREE.Group();
  slabProp.position.set(0, 0, SLAB_Z);
  slabRoot.add(slabProp);

  // Deformable single grey slab for intact / lay / load / crack
  const slabGeo = trackGeo(new THREE.BoxGeometry(SLAB_LEN, SLAB_THICK, SLAB_W, 52, 4, 4));
  const slabBasePos = Float32Array.from(slabGeo.attributes.position.array);
  const intactSlab = addSolid(slabProp, new THREE.Mesh(slabGeo, mats.slabStone));
  intactSlab.position.set(0, (SLAB_BOT_Y + SLAB_TOP_Y) * 0.5, 0);

  // Dark jagged underside crack (grows upward from underside at x=0 on +z, -z and bottom)
  const crackGroup = new THREE.Group();
  slabProp.add(crackGroup);
  const crackMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0a0204, toneMapped: false }));
  const crackFrontGeo = trackGeo(new THREE.BufferGeometry());
  const crackVerts = new Float32Array([
    -0.06, 0.00, 0.0,   0.06, 0.00, 0.0,   -0.02, 0.11, 0.0,
     0.06, 0.00, 0.0,   0.03, 0.11, 0.0,   -0.02, 0.11, 0.0,
    -0.02, 0.11, 0.0,   0.03, 0.11, 0.0,    0.04, 0.22, 0.0,
    -0.02, 0.11, 0.0,   0.04, 0.22, 0.0,   -0.01, 0.22, 0.0,
    -0.01, 0.22, 0.0,   0.04, 0.22, 0.0,    0.00, 0.34, 0.0,
  ]);
  crackFrontGeo.setAttribute('position', new THREE.BufferAttribute(crackVerts, 3));
  crackFrontGeo.computeVertexNormals();
  const crackFront = new THREE.Mesh(crackFrontGeo, crackMat);
  crackFront.position.set(0, SLAB_BOT_Y, SLAB_W * 0.5 + 0.015);
  const crackBack = new THREE.Mesh(crackFrontGeo, crackMat);
  crackBack.position.set(0, SLAB_BOT_Y, -SLAB_W * 0.5 - 0.015);
  crackBack.rotation.y = Math.PI;
  const crackUnder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.03, SLAB_W + 0.04)), crackMat);
  crackUnder.position.set(0, SLAB_BOT_Y - 0.005, 0);
  crackGroup.add(crackFront, crackBack, crackUnder);
  crackGroup.visible = false;

  // Falling crack chips
  const chipGeo = trackGeo(new THREE.DodecahedronGeometry(0.055, 0));
  const chipMeshes = [];
  const chipRand = rng('bridges:slabChips');
  for (let i = 0; i < 8; i++) {
    const cm = addSolid(slabProp, new THREE.Mesh(chipGeo, mats.slabStone));
    cm.visible = false;
    chipMeshes.push({
      mesh: cm,
      tOff: 0.10 + i * 0.09,
      x: (chipRand() - 0.5) * 0.25,
      z: (chipRand() - 0.5) * 2.1,
      vx: (chipRand() - 0.5) * 0.5,
      vz: (chipRand() - 0.5) * 0.4,
      spin: (chipRand() - 0.5) * 9,
    });
  }

  // Hinged broken slab halves for `break`
  const breakGroup = new THREE.Group();
  slabProp.add(breakGroup);
  const leftPivot = new THREE.Group();
  leftPivot.position.set(-3.65, SLAB_BOT_Y, 0);
  const leftHalf = addSolid(leftPivot, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.65, SLAB_THICK, SLAB_W)), mats.slabStone));
  leftHalf.position.set(1.825, SLAB_THICK * 0.5, 0);
  const rightPivot = new THREE.Group();
  rightPivot.position.set(3.65, SLAB_BOT_Y, 0);
  const rightHalf = addSolid(rightPivot, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.65, SLAB_THICK, SLAB_W)), mats.slabStone));
  rightHalf.position.set(-1.825, SLAB_THICK * 0.5, 0);
  // Dark broken inner cross-section faces (ink-accented fracture edge)
  const fractMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.9 }));
  const lFract = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, SLAB_THICK * 0.96, SLAB_W * 0.98)), fractMat);
  lFract.position.set(3.65, SLAB_THICK * 0.5, 0);
  leftPivot.add(lFract);
  const rFract = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, SLAB_THICK * 0.96, SLAB_W * 0.98)), fractMat);
  rFract.position.set(-3.65, SLAB_THICK * 0.5, 0);
  rightPivot.add(rFract);
  breakGroup.add(leftPivot, rightPivot);
  breakGroup.visible = false;

  // Deterministic dust puffs (lay) + river splash spray & foam rings (break)
  const dustMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xebe4d4, transparent: true, opacity: 0.72, depthWrite: false }));
  const dustPuffs = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.18, 1)), dustMat);
    m.visible = false;
    slabProp.add(m);
    dustPuffs.push({ mesh: m, side: i < 6 ? -1 : 1, idx: i % 6 });
  }

  const sprayMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0xeefaff,
    roughness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.85,
  }));
  const splashDroplets = [];
  const splRand = rng('bridges:slabSplash');
  for (let i = 0; i < 28; i++) {
    const m = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08 + splRand() * 0.08, 8, 6)), sprayMat);
    m.visible = false;
    slabProp.add(m);
    splashDroplets.push({
      mesh: m,
      ang: splRand() * Math.PI * 2,
      speed: 1.2 + splRand() * 2.4,
      vy: 3.4 + splRand() * 3.2,
      delay: splRand() * 0.12,
    });
  }
  const ringMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf4fcff, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }));
  const splashRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.6, 0.95, 28)), ringMat);
  splashRing.rotation.x = -Math.PI / 2;
  splashRing.position.set(0, -1.16, 0);
  splashRing.visible = false;
  slabProp.add(splashRing);

  let currentSag = 0;

  function sagAtX(x, sag) {
    if (sag <= 0) return 0;
    const u = clamp(Math.abs(x) / 3.9, 0, 1);
    const c = Math.cos(u * Math.PI * 0.5);
    return sag * c * c;
  }

  function applySlabDeform(sag) {
    const pos = slabGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const bx = slabBasePos[i * 3];
      const by = slabBasePos[i * 3 + 1];
      pos.setY(i, by - sagAtX(bx, sag));
    }
    pos.needsUpdate = true;
    slabGeo.computeVertexNormals();
  }

  function applySlabAnim(animList, tRel = 0) {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      slabProp.visible = false;
      currentSag = 0;
      return;
    }
    slabProp.visible = true;

    let yOffset = 0;
    let sag = 0;
    let crackU = 0;
    let crackDt = -1;
    let breakDt = -1;
    let layDustDt = -1;

    for (const a of raw) {
      const t0 = a.t ?? 0;
      if (a.do === 'lay') {
        const dur = Math.max(0.05, a.dur ?? 0.5);
        if (tRel < t0) {
          yOffset = 3.0;
        } else if (tRel < t0 + dur) {
          const u = clamp((tRel - t0) / dur, 0, 1);
          yOffset = (1 - clamp(u, 0, 1) ** 3) * 3.0;
        } else {
          yOffset = 0;
          layDustDt = tRel - (t0 + dur);
        }
        sag = 0;
        crackU = 0;
        breakDt = -1;
      } else if (a.do === 'load' && tRel >= t0) {
        const dur = Math.max(0.05, a.dur ?? 0.6);
        const amt = a.amount ?? a.height ?? a.n ?? 0.12;
        const u = clamp((tRel - t0) / dur, 0, 1);
        sag = amt * ease.inOutSine(u);
      } else if (a.do === 'crack' && tRel >= t0) {
        const dur = Math.max(0.05, a.dur ?? 0.9);
        crackDt = tRel - t0;
        crackU = clamp(crackDt / dur, 0, 1);
      } else if (a.do === 'break' && tRel >= t0) {
        breakDt = tRel - t0;
      }
    }

    currentSag = breakDt >= 0 ? 0 : sag;

    // Reset transient emitters
    for (const d of dustPuffs) d.mesh.visible = false;
    for (const c of chipMeshes) c.mesh.visible = false;
    for (const s of splashDroplets) s.mesh.visible = false;
    splashRing.visible = false;

    if (breakDt >= 0) {
      intactSlab.visible = false;
      crackGroup.visible = false;
      breakGroup.visible = true;

      const fallU = clamp(breakDt / 0.80, 0, 1);
      const hingeAngle = clamp(fallU, 0, 1) ** 3 * 0.88; // ~50 deg plunge into river
      leftPivot.rotation.z = -hingeAngle;
      rightPivot.rotation.z = hingeAngle;

      // Splash at water entry (breakDt >= 0.42)
      const spDt = breakDt - 0.42;
      if (spDt >= 0 && spDt < 1.6) {
        splashRing.visible = true;
        const rScale = 1 + spDt * 3.2;
        splashRing.scale.setScalar(rScale);
        ringMat.opacity = clamp(0.8 * (1 - spDt / 1.5), 0, 1);
        for (const s of splashDroplets) {
          const dt = spDt - s.delay;
          if (dt > 0 && dt < 1.3) {
            const py = -1.2 + s.vy * dt - 4.9 * dt * dt;
            if (py >= -1.25) {
              s.mesh.visible = true;
              s.mesh.position.set(
                Math.cos(s.ang) * s.speed * dt,
                py,
                Math.sin(s.ang) * s.speed * 0.7 * dt
              );
              s.mesh.scale.setScalar(clamp(1 - dt / 1.3, 0.2, 1));
            }
          }
        }
      }
    } else {
      breakGroup.visible = false;
      intactSlab.visible = true;
      intactSlab.position.set(0, (SLAB_BOT_Y + SLAB_TOP_Y) * 0.5 + yOffset, 0);
      applySlabDeform(sag);

      if (crackU > 0) {
        crackGroup.visible = true;
        const sy = Math.max(0.05, crackU);
        crackFront.position.y = SLAB_BOT_Y - sag;
        crackFront.scale.set(1, sy, 1);
        crackBack.position.y = SLAB_BOT_Y - sag;
        crackBack.scale.set(1, sy, 1);
        crackUnder.position.y = SLAB_BOT_Y - sag - 0.005;
        crackUnder.scale.set(clamp(crackU * 1.4, 0.2, 1), 1, 1);

        for (const c of chipMeshes) {
          const cdt = crackDt - c.tOff;
          if (cdt > 0 && cdt < 1.2) {
            const cy = (SLAB_BOT_Y - sag) - 4.9 * cdt * cdt;
            if (cy > -1.25) {
              c.mesh.visible = true;
              c.mesh.position.set(c.x + c.vx * cdt, cy, c.z + c.vz * cdt);
              c.mesh.rotation.set(cdt * c.spin, cdt * 3, 0);
            }
          }
        }
      } else {
        crackGroup.visible = false;
      }

      if (layDustDt >= 0 && layDustDt < 0.75) {
        const du = layDustDt / 0.75;
        for (const d of dustPuffs) {
          d.mesh.visible = true;
          const a = (d.idx / 6) * Math.PI * 2;
          const rad = 0.55 + du * 0.85;
          d.mesh.position.set(d.side * 4.05 + Math.cos(a) * rad, SLAB_BOT_Y + 0.05 + du * 0.35, Math.sin(a) * rad);
          d.mesh.scale.setScalar((1 - du) * 1.25);
        }
      }
    }
  }

  applySlabAnim([], 0);
  slabProp.userData.applyAnim = applySlabAnim;
  slabProp.userData.getSagAt = (x) => sagAtX(x, currentSag);

  return { slabProp };
}

function buildForcesProp(parent, slabProp, trackGeo, trackMat) {
  const forcesGroup = new THREE.Group();
  parent.add(forcesGroup);

  const blueMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x2277ff,
    emissive: 0x3b86ff,
    emissiveIntensity: 0.42,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  }));
  const redMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0xe63528,
    emissive: 0xff4538,
    emissiveIntensity: 0.42,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  }));

  function makeArrow(mat, shaftLen = 0.72, headLen = 0.38, shaftR = 0.085, headR = 0.19) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(shaftR, shaftR, shaftLen, 10)), mat);
    shaft.rotation.z = -Math.PI / 2;
    shaft.position.x = -shaftLen * 0.5;
    const head = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(headR, headLen, 12)), mat);
    head.rotation.z = -Math.PI / 2;
    head.position.x = headLen * 0.5;
    g.add(shaft, head);
    return g;
  }

  // Squeeze arrows (top edge of slab pointing inward toward x=0)
  const squeezeGroup = new THREE.Group();
  forcesGroup.add(squeezeGroup);
  const sqArrows = [];
  for (const sx of [-1, 1]) {
    for (const bx of [0.85, 2.15]) {
      const arr = makeArrow(blueMat, 0.72, 0.36, 0.075, 0.17);
      if (sx > 0) arr.rotation.y = Math.PI;
      squeezeGroup.add(arr);
      sqArrows.push({ mesh: arr, sx, bx });
    }
  }

  // Stretch arrows (bottom edge of slab pointing outward) + thin red strain lines
  const stretchGroup = new THREE.Group();
  forcesGroup.add(stretchGroup);
  const stArrows = [];
  for (const sx of [-1, 1]) {
    for (const bx of [0.95, 2.25]) {
      const arr = makeArrow(redMat, 0.72, 0.36, 0.075, 0.17);
      if (sx < 0) arr.rotation.y = Math.PI;
      stretchGroup.add(arr);
      stArrows.push({ mesh: arr, sx, bx });
    }
  }
  const strainLines = [];
  for (let i = 0; i < 4; i++) {
    const ln = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 1.8, 6)), redMat);
    ln.rotation.z = Math.PI / 2;
    ln.position.set(0, 0, 0);
    stretchGroup.add(ln);
    strainLines.push({ mesh: ln, dy: (i - 1.5) * 0.045 });
  }

  // Archflow arrows (riding down both sides of the arch from crown into banks)
  const archFlowGroup = new THREE.Group();
  forcesGroup.add(archFlowGroup);
  const archArrows = [];
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const arr = makeArrow(blueMat, 0.62, 0.34, 0.075, 0.17);
      archFlowGroup.add(arr);
      archArrows.push({ mesh: arr, side, phase: k / 4 });
    }
  }

  function applyForcesAnim(animList, tRel = 0) {
    const raw = sortAnims(animList);
    if (raw.length === 0 || raw.some((a) => a.do === 'hidden')) {
      forcesGroup.visible = false;
      return;
    }

    let showSqueeze = false;
    let squeezeDt = 0;
    let showStretch = false;
    let stretchDt = 0;
    let archFlow = null;

    for (const a of raw) {
      const t0 = a.t ?? 0;
      if (tRel < t0) continue;
      if (a.do === 'squeeze') {
        showSqueeze = true;
        squeezeDt = tRel - t0;
        archFlow = null;
      } else if (a.do === 'stretch') {
        showStretch = true;
        stretchDt = tRel - t0;
        archFlow = null;
      } else if (a.do === 'archflow') {
        archFlow = a;
        showSqueeze = false;
        showStretch = false;
      }
    }

    forcesGroup.visible = showSqueeze || showStretch || Boolean(archFlow);
    squeezeGroup.visible = showSqueeze;
    stretchGroup.visible = showStretch;
    archFlowGroup.visible = Boolean(archFlow);

    if (showSqueeze) {
      const pulse = 0.5 + 0.5 * Math.sin(squeezeDt * Math.PI * 3.0);
      const slide = pulse * 0.16;
      for (const a of sqArrows) {
        const x = a.sx * (a.bx - slide);
        const sag = slabProp.userData.getSagAt(x);
        a.mesh.position.set(x, SLAB_TOP_Y + 0.16 - sag, SLAB_Z + SLAB_W * 0.5 + 0.14);
        a.mesh.scale.setScalar(0.92 + 0.14 * pulse);
      }
    }

    if (showStretch) {
      const pulse = 0.5 + 0.5 * Math.sin(stretchDt * Math.PI * 3.0);
      const slide = pulse * 0.16;
      for (const a of stArrows) {
        const x = a.sx * (a.bx + slide);
        const sag = slabProp.userData.getSagAt(x);
        a.mesh.position.set(x, SLAB_BOT_Y - 0.14 - sag, SLAB_Z + SLAB_W * 0.5 + 0.14);
        a.mesh.scale.setScalar(0.92 + 0.14 * pulse);
      }
      const midSag = slabProp.userData.getSagAt(0);
      for (const l of strainLines) {
        l.mesh.position.set(0, SLAB_BOT_Y - 0.04 - midSag + l.dy, SLAB_Z + SLAB_W * 0.5 + 0.08);
        l.mesh.scale.set(1, 0.8 + 0.35 * pulse, 1);
      }
    }

    if (archFlow) {
      const dur = Math.max(0.2, archFlow.dur ?? 1.4);
      const dt = tRel - (archFlow.t ?? 0);
      const rRing = ARCH_R_IN + 0.24;
      for (const a of archArrows) {
        const u = ((dt / dur) + a.phase) % 1;
        // side -1 goes left (PI/2 -> PI), side +1 goes right (PI/2 -> 0)
        const theta = a.side < 0 ? lerp(Math.PI * 0.5, Math.PI * 0.98, u) : lerp(Math.PI * 0.5, Math.PI * 0.02, u);
        const x = Math.cos(theta) * rRing;
        const y = ARCH_SPRING_Y + Math.sin(theta) * rRing;
        a.mesh.position.set(x, y, 1.48);
        // Tangent downward along arch
        const tx = a.side < 0 ? -Math.sin(theta) : Math.sin(theta);
        const ty = a.side < 0 ? Math.cos(theta) : -Math.cos(theta);
        a.mesh.rotation.set(0, 0, Math.atan2(ty, tx));
        const edgeFade = Math.sin(u * Math.PI);
        a.mesh.scale.setScalar(0.75 + 0.35 * edgeFade);
      }
    }
  }

  applyForcesAnim([], 0);
  forcesGroup.userData.applyAnim = applyForcesAnim;
  return { forcesGroup };
}

function buildToyOx(oxBodyMat, oxHornMat, eyeDark, trackGeo) {
  const ox = new THREE.Group();
  const rig = new THREE.Group();
  ox.add(rig);

  const body = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.27, 14, 12)), oxBodyMat));
  body.scale.set(1.45, 1.0, 0.92);
  body.position.set(0, 0.52, 0);

  const hump = addSolid(rig, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.20, 12, 10)), oxBodyMat));
  hump.position.set(0.20, 0.68, 0);

  const headGroup = new THREE.Group();
  headGroup.position.set(0.45, 0.62, 0);
  const head = addSolid(headGroup, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 12, 10)), oxBodyMat));
  head.scale.set(1.15, 0.95, 0.92);
  const muzzle = addSolid(headGroup, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), oxHornMat));
  muzzle.scale.set(0.8, 0.75, 1.0);
  muzzle.position.set(0.16, -0.04, 0);
  for (const sz of [-1, 1]) {
    const horn = addSolid(headGroup, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.038, 0.22, 8)), oxHornMat));
    horn.position.set(0.03, 0.16, sz * 0.14);
    horn.rotation.set(sz * 0.55, 0, -0.35);
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 8, 8)), eyeDark);
    eye.position.set(0.12, 0.05, sz * 0.12);
    headGroup.add(eye);
  }
  rig.add(headGroup);

  const legs = [];
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.042, 0.36, 8));
  legGeo.translate(0, -0.18, 0);
  for (const [lx, lz, phase] of [[-0.24, -0.15, 0], [-0.24, 0.15, Math.PI], [0.24, -0.15, Math.PI], [0.24, 0.15, 0]]) {
    const lp = new THREE.Group();
    lp.position.set(lx, 0.36, lz);
    const lm = addSolid(lp, new THREE.Mesh(legGeo, oxBodyMat));
    const hoof = addSolid(lp, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 8, 6)), eyeDark));
    hoof.position.y = -0.35;
    rig.add(lp);
    legs.push({ pivot: lp, phase });
  }

  return { ox, rig, headGroup, legs };
}

function buildCartProp(parent, anchors, slabProp, mats, trackGeo) {
  const cartRoot = new THREE.Group();
  parent.add(cartRoot);

  const wagonGroup = new THREE.Group();
  cartRoot.add(wagonGroup);

  // Heavy wooden cart deck + stakes + 4 spoked wheels
  const bed = addSolid(wagonGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.6, 0.18, 1.45, 2, 0.03)), mats.darkWood));
  bed.position.y = 0.52;
  for (const sx of [-0.95, 0, 0.95]) {
    for (const sz of [-0.66, 0.66]) {
      const stake = addSolid(wagonGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.48, 8)), mats.darkWood));
      stake.position.set(sx, 0.78, sz);
    }
  }
  const yokePole = addSolid(wagonGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.45, 0.09, 0.09, 1, 0.01)), mats.darkWood));
  yokePole.position.set(1.90, 0.52, 0);

  const wheels = [];
  const wheelRimGeo = trackGeo(new THREE.TorusGeometry(0.38, 0.055, 8, 18));
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 10));
  hubGeo.rotateX(Math.PI / 2);
  const spokeGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.05, 0.05));
  for (const [wx, wz] of [[-0.82, -0.76], [0.82, -0.76], [-0.82, 0.76], [0.82, 0.76]]) {
    const wp = new THREE.Group();
    wp.position.set(wx, 0.42, wz);
    addSolid(wp, new THREE.Mesh(wheelRimGeo, mats.iron));
    addSolid(wp, new THREE.Mesh(hubGeo, mats.darkWood));
    const s1 = addSolid(wp, new THREE.Mesh(spokeGeo, mats.darkWood));
    const s2 = addSolid(wp, new THREE.Mesh(spokeGeo, mats.darkWood));
    s2.rotation.z = Math.PI / 2;
    wagonGroup.add(wp);
    wheels.push(wp);
  }

  // Huge white marble column lying lengthwise along the cart
  const colGroup = new THREE.Group();
  colGroup.position.set(0, 0.98, 0);
  const colShaft = addSolid(colGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.34, 2.75, 18)), mats.marble));
  colShaft.rotation.z = Math.PI / 2;
  const colBase = addSolid(colGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.24, 0.84, 0.84, 1, 0.03)), mats.marble));
  colBase.position.x = -1.42;
  const colCap = addSolid(colGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.32, 0.28, 16)), mats.gold));
  colCap.rotation.z = Math.PI / 2;
  colCap.position.x = 1.44;
  wagonGroup.add(colGroup);

  // Two toy oxen with wooden yoke
  const oxenGroup = new THREE.Group();
  cartRoot.add(oxenGroup);
  const oxMat = gloss({ base: '#9e532b', roughness: 0.28 });
  const hornMat = gloss({ base: '#f4edd8', roughness: 0.25 });
  const eyeDark = gloss({ base: '#141112', roughness: 0.15 });
  const oxL = buildToyOx(oxMat, hornMat, eyeDark, trackGeo);
  oxL.ox.position.set(2.05, 0, -0.44);
  const oxR = buildToyOx(oxMat, hornMat, eyeDark, trackGeo);
  oxR.ox.position.set(2.05, 0, 0.44);
  const yokeBar = addSolid(oxenGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.14, 0.11, 1.18, 1, 0.02)), mats.darkWood));
  yokeBar.position.set(2.36, 0.72, 0);
  oxenGroup.add(oxL.ox, oxR.ox);

  function sampleBridgePath(bridge, u) {
    const p = clamp(u, 0, 1);
    if (bridge === 'arch') {
      let x;
      let y;
      let slope = 0;
      if (p < 0.28) {
        const k = p / 0.28;
        x = lerp(-9.2, -3.8, k);
        y = lerp(0, ARCH_DECK_Y, k);
        slope = Math.atan2(ARCH_DECK_Y, 5.4);
      } else if (p <= 0.72) {
        const k = (p - 0.28) / 0.44;
        x = lerp(-3.8, 3.8, k);
        y = ARCH_DECK_Y;
        slope = 0;
      } else {
        const k = (p - 0.72) / 0.28;
        x = lerp(3.8, 9.2, k);
        y = lerp(ARCH_DECK_Y, 0, k);
        slope = -Math.atan2(ARCH_DECK_Y, 5.4);
      }
      return { x, y, z: 0, slope, rotY: 0 };
    }
    if (bridge === 'forum') {
      const fc = anchors['forum.cart'];
      return { x: fc[0], y: fc[1], z: fc[2], slope: 0, rotY: -0.35 };
    }
    // slab bridge (z = -14)
    let x;
    let y;
    let slope = 0;
    if (p < 0.25) {
      const k = p / 0.25;
      x = lerp(-8.6, -4.2, k);
      y = lerp(0, SLAB_TOP_Y, k);
      slope = Math.atan2(SLAB_TOP_Y, 4.4);
    } else if (p <= 0.75) {
      const k = (p - 0.25) / 0.50;
      x = lerp(-4.2, 4.2, k);
      y = SLAB_TOP_Y - slabProp.userData.getSagAt(x);
      slope = 0;
    } else {
      const k = (p - 0.75) / 0.25;
      x = lerp(4.2, 8.6, k);
      y = lerp(SLAB_TOP_Y, 0, k);
      slope = -Math.atan2(SLAB_TOP_Y, 4.4);
    }
    return { x, y, z: SLAB_Z, slope, rotY: 0 };
  }

  function applyCartAnim(animList, tRel = 0) {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      cartRoot.visible = false;
      return;
    }
    cartRoot.visible = true;

    let pose = sampleBridgePath('forum', 0);
    let walkDist = 0;
    let walking = false;
    let fallDt = -1;

    for (const a of raw) {
      const t0 = a.t ?? 0;
      if (a.do === 'park') {
        if (tRel >= t0 || raw.length === 1) {
          pose = sampleBridgePath(a.bridge ?? a.on ?? 'slab', a.at ?? 0);
          walking = false;
        }
      } else if (a.do === 'roll') {
        const br = a.bridge ?? a.on ?? 'slab';
        const fromU = a.from ?? 0;
        const toU = a.to ?? 0.5;
        const dur = Math.max(0.05, a.dur ?? 1.2);
        if (tRel < t0) {
          pose = sampleBridgePath(br, fromU);
          walking = false;
        } else if (tRel <= t0 + dur) {
          const u = ease.inOutSine((tRel - t0) / dur);
          const curU = lerp(fromU, toU, u);
          pose = sampleBridgePath(br, curU);
          walkDist = Math.abs(curU - fromU) * 18;
          walking = true;
        } else {
          pose = sampleBridgePath(br, toU);
          walkDist = Math.abs(toU - fromU) * 18;
          walking = false;
        }
      } else if (a.do === 'fall' && tRel >= t0) {
        fallDt = tRel - t0;
      }
    }

    // Reset sub-transforms
    wagonGroup.position.set(0, 0, 0);
    wagonGroup.rotation.set(0, 0, 0);
    oxenGroup.position.set(0, 0, 0);
    oxenGroup.rotation.set(0, 0, 0);
    oxL.ox.position.set(2.05, 0, -0.44);
    oxR.ox.position.set(2.05, 0, 0.44);
    oxL.ox.rotation.set(0, 0, 0);
    oxR.ox.rotation.set(0, 0, 0);

    cartRoot.position.set(pose.x, pose.y, pose.z);
    cartRoot.rotation.set(0, pose.rotY, pose.slope);

    for (const w of wheels) {
      w.rotation.z = -walkDist / 0.38;
    }

    if (fallDt >= 0) {
      // Cart & marble column tumble down into river (y = -1.7)
      const gDrop = Math.min(3.75, 4.9 * fallDt * fallDt);
      wagonGroup.position.set(-0.35 * Math.min(fallDt, 0.9), -gDrop, 0.15 * Math.min(fallDt, 0.9));
      wagonGroup.rotation.set(0.25 * Math.min(fallDt, 1.0), 0.18 * Math.min(fallDt, 1.0), -0.55 * Math.min(fallDt, 1.0));

      // Toy oxen splash into water, then pop up & paddle toward east bank!
      const tHit = 0.78;
      const oxWorldY = fallDt < tHit
        ? pose.y - 5.2 * fallDt * fallDt
        : lerp(-1.45, -1.16, ease.outBack(clamp((fallDt - tHit) / 0.45, 0, 1))) + Math.sin((fallDt - tHit) * 6.0) * 0.04;
      const oxDropY = oxWorldY - pose.y;
      const paddleX = Math.max(0, fallDt - tHit) * 1.4;
      oxenGroup.position.set(paddleX, oxDropY, 0.45 * Math.min(fallDt, 0.8));
      oxenGroup.rotation.set(0, 0, fallDt < tHit ? -0.4 * (fallDt / tHit) : 0.08 * Math.sin(fallDt * 7));
      for (const ox of [oxL, oxR]) {
        for (const l of ox.legs) {
          l.pivot.rotation.z = Math.sin(fallDt * 12 + l.phase) * 0.65;
        }
      }
    } else {
      for (const ox of [oxL, oxR]) {
        const cyc = walking ? Math.sin(walkDist * 4.5) * 0.45 : 0;
        for (const l of ox.legs) {
          l.pivot.rotation.z = cyc * (l.phase === 0 ? 1 : -1);
        }
        ox.headGroup.rotation.z = walking ? Math.sin(walkDist * 4.5) * 0.08 : Math.sin(tRel * 2.2) * 0.05;
      }
    }
  }

  applyCartAnim([], 0);
  cartRoot.userData.applyAnim = applyCartAnim;
  return { cartRoot };
}

function buildTrafficProp(parent, mats, trackGeo) {
  const trafficGroup = new THREE.Group();
  parent.add(trafficGroup);

  const donkeyMat = gloss({ base: '#7d746d', roughness: 0.35 });
  const sackMat = gloss({ base: '#d9c398', roughness: 0.55 });
  const cartEntries = [];

  for (let i = 0; i < 6; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const g = new THREE.Group();
    const bed = addSolid(g, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.05, 0.10, 0.62, 1, 0.02)), mats.darkWood));
    bed.position.y = 0.28;
    const wheels = [];
    const wGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 12));
    wGeo.rotateX(Math.PI / 2);
    for (const wz of [-0.36, 0.36]) {
      const w = addSolid(g, new THREE.Mesh(wGeo, mats.iron));
      w.position.set(-0.1, 0.22, wz);
      wheels.push(w);
    }
    const sack = addSolid(g, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 8)), sackMat));
    sack.scale.set(1.3, 0.78, 0.95);
    sack.position.set(-0.15, 0.44, 0);
    const pot = addSolid(g, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 8, 8)), mats.terracotta));
    pot.scale.set(0.9, 1.35, 0.9);
    pot.position.set(0.22, 0.48, 0.12);

    // Toy donkey
    const dBody = addSolid(g, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), donkeyMat));
    dBody.scale.set(1.4, 0.95, 0.82);
    dBody.position.set(0.76, 0.36, 0);
    const dHead = addSolid(g, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.10, 10, 8)), donkeyMat));
    dHead.scale.set(1.25, 0.88, 0.85);
    dHead.position.set(0.98, 0.48, 0);
    for (const sz of [-0.04, 0.04]) {
      const ear = addSolid(g, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.025, 0.14, 6)), donkeyMat));
      ear.position.set(0.93, 0.60, sz);
    }

    if (dir < 0) g.rotation.y = Math.PI;
    trafficGroup.add(g);
    cartEntries.push({ group: g, wheels, dir, laneZ: SLAB_Z + (dir > 0 ? -0.58 : 0.58), phase: i / 6 });
  }

  function applyTrafficAnim(animList, tRel = 0) {
    const raw = sortAnims(animList);
    if (raw.length === 0 || raw.some((a) => a.do === 'hidden')) {
      trafficGroup.visible = false;
      return;
    }
    let flowAnim = null;
    for (const a of raw) {
      if (a.do === 'flow' && tRel >= (a.t ?? 0)) flowAnim = a;
    }
    if (!flowAnim) {
      trafficGroup.visible = false;
      return;
    }
    trafficGroup.visible = true;
    const dt = tRel - (flowAnim.t ?? 0);
    for (const c of cartEntries) {
      const u = (c.phase + dt * 0.16) % 1;
      const s = c.dir > 0 ? u : 1 - u;
      let x;
      let y;
      let slope = 0;
      if (s < 0.25) {
        const k = s / 0.25;
        x = lerp(-8.6, -4.2, k);
        y = lerp(0, SLAB_TOP_Y, k);
        slope = Math.atan2(SLAB_TOP_Y, 4.4);
      } else if (s <= 0.75) {
        const k = (s - 0.25) / 0.50;
        x = lerp(-4.2, 4.2, k);
        y = SLAB_TOP_Y;
        slope = 0;
      } else {
        const k = (s - 0.75) / 0.25;
        x = lerp(4.2, 8.6, k);
        y = lerp(SLAB_TOP_Y, 0, k);
        slope = -Math.atan2(SLAB_TOP_Y, 4.4);
      }
      c.group.position.set(x, y, c.laneZ);
      c.group.rotation.z = c.dir > 0 ? slope : -slope;
      for (const w of c.wheels) w.rotation.z = -u * 35;
    }
  }

  applyTrafficAnim([], 0);
  trafficGroup.userData.applyAnim = applyTrafficAnim;
  return { trafficGroup };
}

function buildStoneYardAndProps(parent, anchors, mats, trackGeo, trackMat) {
  const yardGroup = new THREE.Group();
  parent.add(yardGroup);

  // Workbench with mallet & chisels near yard.carver
  const benchPos = [5.1, 0, 2.3];
  const benchTop = addSolid(yardGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.5, 0.10, 0.7, 1, 0.02)), mats.darkWood));
  benchTop.position.set(benchPos[0], 0.76, benchPos[2]);
  for (const [lx, lz] of [[-0.62, -0.26], [0.62, -0.26], [-0.62, 0.26], [0.62, 0.26]]) {
    const leg = addSolid(yardGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.76, 8)), mats.darkWood));
    leg.position.set(benchPos[0] + lx, 0.38, benchPos[2] + lz);
  }
  const mallet = addSolid(yardGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 10)), mats.darkWood));
  mallet.rotation.z = Math.PI / 2;
  mallet.position.set(benchPos[0] - 0.25, 0.89, benchPos[2] + 0.08);
  const chisel = addSolid(yardGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 6)), mats.iron));
  chisel.rotation.z = Math.PI / 2;
  chisel.rotation.y = 0.4;
  chisel.position.set(benchPos[0] + 0.25, 0.83, benchPos[2] - 0.05);

  // Low trestle + stone block being carved at yard.block
  const blkPos = anchors['yard.block'];
  const trestle = addSolid(yardGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.85, 0.56, 0.65, 1, 0.02)), mats.darkWood));
  trestle.position.set(blkPos[0], 0.28, blkPos[2]);
  const carvingStone = addSolid(yardGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.66, 0.44, 0.52, 2, 0.04)), mats.archStone));
  carvingStone.position.set(blkPos[0], blkPos[1], blkPos[2]);

  // Rough blocks + finished wedge stones around yard
  for (const [rx, ry, rz, sx, sy, sz] of [
    [4.4, 0.28, 5.2, 0.75, 0.56, 0.62],
    [4.9, 0.24, 6.2, 0.68, 0.48, 0.58],
    [7.2, 0.26, 2.2, 0.72, 0.52, 0.60],
  ]) {
    const rb = addSolid(yardGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(sx, sy, sz, 1, 0.04)), mats.slabStone));
    rb.position.set(rx, ry, rz);
    rb.rotation.y = rx * 0.4;
  }
  const wedgeGeo = buildVoussoirGeometry(1.3, 1.75, 1.8, 2.25, 0.48, trackGeo);
  for (const [wx, wz, ry] of [[6.9, 5.9, 0.4], [7.5, 5.7, -0.3]]) {
    const ws = addSolid(yardGroup, new THREE.Mesh(wedgeGeo, mats.archStone));
    ws.position.set(wx, -1.68, wz);
    ws.rotation.y = ry;
  }

  // `chips` prop: deterministic puffs of stone chips from yard.block every `every` s
  const chipsGroup = new THREE.Group();
  chipsGroup.position.set(blkPos[0], blkPos[1] + 0.22, blkPos[2]);
  parent.add(chipsGroup);
  const chipGeo = trackGeo(new THREE.DodecahedronGeometry(0.042, 0));
  const chipEntries = [];
  const cRand = rng('bridges:yardChips');
  for (let i = 0; i < 14; i++) {
    const m = addSolid(chipsGroup, new THREE.Mesh(chipGeo, mats.archStone));
    m.visible = false;
    chipEntries.push({
      mesh: m,
      vx: (cRand() - 0.5) * 1.6,
      vy: 1.8 + cRand() * 1.4,
      vz: (cRand() - 0.5) * 1.6,
      spin: (cRand() - 0.5) * 12,
    });
  }

  function applyChipsAnim(animList, tRel = 0) {
    const raw = sortAnims(animList);
    if (raw.length === 0 || raw.some((a) => a.do === 'hidden')) {
      chipsGroup.visible = false;
      return;
    }
    let carveAnim = null;
    for (const a of raw) {
      if (a.do === 'carve' && tRel >= (a.t ?? 0)) carveAnim = a;
    }
    if (!carveAnim) {
      chipsGroup.visible = false;
      return;
    }
    chipsGroup.visible = true;
    const period = Math.max(0.15, carveAnim.every ?? carveAnim.period ?? 0.45);
    const localDt = (tRel - (carveAnim.t ?? 0)) % period;
    for (const c of chipEntries) {
      const py = c.vy * localDt - 4.9 * localDt * localDt;
      if (py >= -0.95) {
        c.mesh.visible = true;
        c.mesh.position.set(c.vx * localDt, py, c.vz * localDt);
        c.mesh.rotation.set(localDt * c.spin, localDt * 4, 0);
        c.mesh.scale.setScalar(clamp(1 - localDt / period, 0.35, 1));
      } else {
        c.mesh.visible = false;
      }
    }
  }
  applyChipsAnim([], 0);
  chipsGroup.userData.applyAnim = applyChipsAnim;

  // `teststone` rig at yard.test
  const testCenter = anchors['yard.test'];
  const testGroup = new THREE.Group();
  testGroup.position.set(testCenter[0], 0, testCenter[2]);
  testGroup.rotation.y = Math.PI / 4; // faces diagonal Shot 5 camera & +z
  parent.add(testGroup);

  const plinth = addSolid(testGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.5, 0.16, 1.1, 1, 0.02)), mats.slabStone));
  plinth.position.y = 0.08;
  for (const fx of [-1.05, 0, 1.05]) {
    const post = addSolid(testGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.14, 2.35, 0.14, 1, 0.02)), mats.darkWood));
    post.position.set(fx, 1.25, -0.25);
  }
  const topBeam = addSolid(testGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.4, 0.16, 0.22, 1, 0.02)), mats.darkWood));
  topBeam.position.set(0, 2.38, -0.25);

  // Left station: upright stone post + hanging round stone weight
  const stonePost = addSolid(testGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.20, 0.92, 14)), mats.archStone));
  stonePost.position.set(-0.56, 0.62, 0.05);
  const weightDrum = addSolid(testGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 18)), mats.slabStone));
  weightDrum.rotation.x = Math.PI / 2;
  const weightBand = addSolid(weightDrum, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.36, 0.03, 6, 18)), mats.iron));
  weightBand.rotation.x = Math.PI / 2;
  testGroup.add(weightDrum);

  // Right station: horizontal stone bar + 2 wooden clamps
  const clampGeo = trackGeo(new RoundedBoxGeometry(0.22, 0.42, 0.34, 1, 0.02));
  const clampL = addSolid(testGroup, new THREE.Mesh(clampGeo, mats.darkWood));
  const clampR = addSolid(testGroup, new THREE.Mesh(clampGeo, mats.darkWood));
  const barHalfGeo = trackGeo(new RoundedBoxGeometry(0.54, 0.15, 0.15, 1, 0.02));
  const barPivotL = new THREE.Group();
  barPivotL.position.set(0.06, 0.98, 0.05);
  const barHalfL = addSolid(barPivotL, new THREE.Mesh(barHalfGeo, mats.archStone));
  barHalfL.position.x = 0.25;
  const barPivotR = new THREE.Group();
  barPivotR.position.set(1.06, 0.98, 0.05);
  const barHalfR = addSolid(barPivotR, new THREE.Mesh(barHalfGeo, mats.archStone));
  barHalfR.position.x = -0.25;
  testGroup.add(clampL, clampR, barPivotL, barPivotR);

  // Chalky dust puffs for squeeze and snap
  const puffMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf4eee0, transparent: true, opacity: 0.78, depthWrite: false }));
  const sqPuffs = [];
  const snPuffs = [];
  for (let i = 0; i < 8; i++) {
    const a = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.11, 1)), puffMat);
    a.visible = false;
    testGroup.add(a);
    sqPuffs.push({ mesh: a, ang: (i / 8) * Math.PI * 2 });
    const b = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.12, 1)), puffMat);
    b.visible = false;
    testGroup.add(b);
    snPuffs.push({ mesh: b, ang: (i / 8) * Math.PI * 2 });
  }

  function applyTeststoneAnim(animList, tRel = 0) {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      testGroup.visible = false;
      return;
    }
    testGroup.visible = true;

    let squeezeDt = -1;
    let snapDt = -1;
    for (const a of raw) {
      if (a.do === 'squeeze' && tRel >= (a.t ?? 0)) squeezeDt = tRel - (a.t ?? 0);
      if (a.do === 'snap' && tRel >= (a.t ?? 0)) snapDt = tRel - (a.t ?? 0);
    }

    // Weight position
    if (squeezeDt < 0) {
      weightDrum.position.set(-0.56, 1.96, 0.05);
    } else {
      const dropU = clamp(squeezeDt / 0.22, 0, 1);
      const bounce = squeezeDt > 0.22 && squeezeDt < 0.42 ? Math.sin(((squeezeDt - 0.22) / 0.20) * Math.PI) * 0.06 : 0;
      weightDrum.position.set(-0.56, lerp(1.96, 1.44, clamp(dropU, 0, 1) ** 3) + bounce, 0.05);
    }
    for (const p of sqPuffs) {
      if (squeezeDt >= 0.20 && squeezeDt < 0.85) {
        const u = (squeezeDt - 0.20) / 0.65;
        p.mesh.visible = true;
        p.mesh.position.set(-0.56 + Math.cos(p.ang) * (0.22 + u * 0.45), 1.08 + u * 0.25, 0.05 + Math.sin(p.ang) * (0.22 + u * 0.45));
        p.mesh.scale.setScalar(1 - u * 0.8);
      } else {
        p.mesh.visible = false;
      }
    }

    // Tension bar + clamps
    if (snapDt < 0) {
      clampL.position.set(0.06, 0.98, 0.05);
      clampR.position.set(1.06, 0.98, 0.05);
      barPivotL.position.set(0.06, 0.98, 0.05);
      barPivotR.position.set(1.06, 0.98, 0.05);
      barPivotL.rotation.z = 0;
      barPivotR.rotation.z = 0;
    } else {
      const pullU = clamp(snapDt / 0.16, 0, 1);
      const pull = ease.outCubic(pullU) * 0.16;
      clampL.position.set(0.06 - pull, 0.98, 0.05);
      clampR.position.set(1.06 + pull, 0.98, 0.05);
      const fallDt = Math.max(0, snapDt - 0.12);
      const fallU = clamp(fallDt / 0.45, 0, 1);
      const fallY = lerp(0.98, 0.28, clamp(fallU, 0, 1) ** 3);
      barPivotL.position.set(0.06 - pull * 0.5, fallY, 0.05);
      barPivotR.position.set(1.06 + pull * 0.5, fallY, 0.05);
      barPivotL.rotation.z = -fallU * 0.72;
      barPivotR.rotation.z = fallU * 0.72;
    }
    for (const p of snPuffs) {
      if (snapDt >= 0.12 && snapDt < 0.85) {
        const u = (snapDt - 0.12) / 0.73;
        p.mesh.visible = true;
        p.mesh.position.set(0.56 + Math.cos(p.ang) * (0.08 + u * 0.5), 0.98 + u * 0.35, 0.05 + Math.sin(p.ang) * (0.08 + u * 0.5));
        p.mesh.scale.setScalar((1 - u * 0.85) * 1.2);
      } else {
        p.mesh.visible = false;
      }
    }
  }

  applyTeststoneAnim([], 0);
  testGroup.userData.applyAnim = applyTeststoneAnim;

  return { chipsGroup, testGroup };
}

function buildTollBoothsAndCoins(parent, anchors, mats, trackGeo, trackMat, trackDisposables) {
  const boothData = {};
  const specs = [
    {
      key: 'slab',
      pos: anchors['toll.slab'],
      label: 'TOLL 1',
      bg: '#b82520',
      border: '#e8b84a',
      textCol: '#f9df7c',
      roofMat: mats.terracotta,
      wallMat: mats.redWood,
    },
    {
      key: 'arch',
      pos: anchors['toll.arch'],
      label: 'TOLL 2',
      bg: '#e8dcc2',
      border: '#5e3d24',
      textCol: '#2c1e12',
      roofMat: mats.darkWood,
      wallMat: mats.lightWood,
    },
  ];

  for (const s of specs) {
    const bg = new THREE.Group();
    bg.position.set(s.pos[0], 0, s.pos[2] - 0.55);
    const body = addSolid(bg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.35, 1.75, 1.05, 1, 0.03)), s.wallMat));
    body.position.y = 0.88;
    const roof = addSolid(bg, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.15, 0.72, 4)), s.roofMat));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.08;
    const counter = addSolid(bg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.48, 0.10, 0.48, 1, 0.02)), mats.darkWood));
    counter.position.set(0, 0.96, 0.58);

    const signTex = makeSignTexture({
      width: 512,
      height: 192,
      bg: s.bg,
      border: s.border,
      borderWidth: 16,
      lines: [{ text: s.label, px: 102, y: 96, color: s.textCol }],
    });
    trackDisposables.push(signTex);
    const signMat = trackMat(new THREE.MeshPhysicalMaterial({ map: signTex, roughness: 0.35, clearcoat: 0.7 }));
    const signBoard = addSolid(bg, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 0.48, 0.08)), signMat));
    signBoard.position.set(0, 2.02, 0.72);
    signBoard.userData.readable = s.label;

    parent.add(bg);
    boothData[s.key] = { counterWorld: [s.pos[0], 1.02, s.pos[2] + 0.04] };
  }

  // `coins` prop: pile on each counter + animated falling coins on spill
  const coinsGroup = new THREE.Group();
  parent.add(coinsGroup);
  const coinGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.024, 12));

  for (const key of ['slab', 'arch']) {
    const [cx, cy, cz] = boothData[key].counterWorld;
    for (let i = 0; i < 6; i++) {
      const c = addSolid(coinsGroup, new THREE.Mesh(coinGeo, mats.gold));
      c.position.set(cx - 0.25 + (i % 3) * 0.14, cy + Math.floor(i / 3) * 0.026, cz + (i % 2) * 0.08);
    }
  }

  const spillCoins = [];
  for (let i = 0; i < 8; i++) {
    const c = addSolid(coinsGroup, new THREE.Mesh(coinGeo, mats.gold));
    c.visible = false;
    spillCoins.push({
      mesh: c,
      ox: (i - 3.5) * 0.09,
      oz: ((i % 3) - 1) * 0.08,
      delay: i * 0.04,
    });
  }

  function applyCoinsAnim(animList, tRel = 0) {
    const raw = sortAnims(animList);
    if (raw.some((a) => a.do === 'hidden')) {
      coinsGroup.visible = false;
      return;
    }
    coinsGroup.visible = true;
    for (const sc of spillCoins) sc.mesh.visible = false;

    let spillAnim = null;
    for (const a of raw) {
      if (a.do === 'spill' && tRel >= (a.t ?? 0)) spillAnim = a;
    }
    if (spillAnim) {
      const boothKey = spillAnim.booth ?? spillAnim.on ?? spillAnim.target ?? 'slab';
      const base = boothData[boothKey]?.counterWorld || boothData.slab.counterWorld;
      const dt = tRel - (spillAnim.t ?? 0);
      for (const sc of spillCoins) {
        const ldt = dt - sc.delay;
        if (ldt >= 0) {
          sc.mesh.visible = true;
          const u = clamp(ldt / 0.40, 0, 1);
          const bounce = u >= 1 && ldt < 0.60 ? Math.sin(((ldt - 0.40) / 0.20) * Math.PI) * 0.09 : 0;
          sc.mesh.position.set(
            base[0] + sc.ox,
            lerp(base[1] + 0.72, base[1] + 0.04, clamp(u, 0, 1) ** 3) + bounce,
            base[2] + sc.oz + 0.05
          );
          sc.mesh.rotation.set(u < 1 ? ldt * 12 : 0, ldt * 4, 0);
        }
      }
    }
  }

  applyCoinsAnim([], 0);
  coinsGroup.userData.applyAnim = applyCoinsAnim;
  return { coinsGroup };
}

function buildValleyDressing(parent, mats, trackGeo, trackMat, trackDisposables) {
  const banners = [];
  const boats = [];

  // Dense village behind slab (z < -16) & between bridges (z = -12..-2.5)
  const houseSpecs = [
    [-9.5, 0, -21, 3.6, 2.5, 3.0, 0.12],
    [-14.5, 0, -26, 4.2, 3.2, 3.4, -0.08],
    [8.5, 0, -20, 3.8, 2.6, 3.1, -0.15],
    [14.0, 0, -25, 4.4, 3.0, 3.6, 0.10],
    [8.4, 0, -5.8, 3.4, 2.4, 2.9, -0.18],
    [-10.6, 0, -8.2, 3.5, 2.5, 3.0, 0.20],
    [-15.2, 0, -17.5, 3.6, 2.7, 3.0, 0.06],
    [13.8, 0, -16.8, 3.8, 2.8, 3.1, -0.10],
  ];
  for (const [hx, hy, hz, w, h, d, ry] of houseSpecs) {
    const house = buildRomanHouse(w, h, d, mats.creamWall, mats.terracotta, mats.darkWood, mats.darkVoid, trackGeo);
    house.position.set(hx, hy, hz);
    house.rotation.y = ry;
    parent.add(house);
  }

  // Rolling green hills behind & flanking the valley + hilltop Roman temple
  const hillGeo = trackGeo(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5));
  for (const [hx, hz, sx, sy, sz] of [
    [10, -40, 18, 5.2, 13],
    [-16, -44, 22, 6.2, 14],
    [32, -38, 24, 7.5, 16],
    [-36, -34, 24, 7.0, 16],
    [0, -68, 52, 13.0, 22],
    [-48, -62, 42, 12.0, 22],
    [48, -62, 42, 12.0, 22],
    [-34, 12, 22, 6.0, 26],
    [34, 12, 22, 6.0, 26],
  ]) {
    const hill = addSolid(parent, new THREE.Mesh(hillGeo, mats.hillGrass), false, true);
    hill.position.set(hx, -0.2, hz);
    hill.scale.set(sx, sy, sz);
  }

  // Small Roman temple crowning the hill behind the valley at [10, 4.9, -40]
  const hTemple = new THREE.Group();
  hTemple.position.set(10, 4.7, -40);
  const htBase = addSolid(hTemple, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(5.2, 0.7, 4.4, 1, 0.03)), mats.marble));
  htBase.position.y = 0.35;
  for (const cx of [-1.8, -0.6, 0.6, 1.8]) {
    const col = buildColumn(2.4, 0.20, mats.marble, mats.gold, trackGeo);
    col.position.set(cx, 0.7, 1.6);
    hTemple.add(col);
  }
  const htCella = addSolid(hTemple, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.8, 2.3, 2.4, 1, 0.03)), mats.creamWall));
  htCella.position.set(0, 1.85, -0.4);
  const htRoof = addSolid(hTemple, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.8, 1.4, 4)), mats.terracotta));
  htRoof.rotation.y = Math.PI / 4;
  htRoof.scale.set(1.15, 1, 0.95);
  htRoof.position.set(0, 3.75, 0);
  parent.add(hTemple);

  // Market stalls with red & cream awnings
  for (const [sx, sz, ry] of [[-7.0, -5.8, 0.25], [7.8, -17.0, -0.20]]) {
    const stall = new THREE.Group();
    stall.position.set(sx, 0, sz);
    stall.rotation.y = ry;
    const tbl = addSolid(stall, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.1, 0.85, 0.95, 1, 0.02)), mats.darkWood));
    tbl.position.y = 0.425;
    for (const px of [-0.95, 0.95]) {
      const post = addSolid(stall, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 2.1, 8)), mats.darkWood));
      post.position.set(px, 1.05, -0.35);
    }
    const awning = addSolid(stall, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.3, 0.08, 1.35, 1, 0.02)), mats.bannerRed));
    awning.position.set(0, 1.98, 0.05);
    awning.rotation.x = 0.25;
    parent.add(stall);
  }

  // Barrel & amphora clusters, parked market carts, Roman fountain
  for (const [bx, bz] of [[5.6, -4.4], [-5.4, -8.8], [5.8, -17.6], [-6.8, -16.8]]) {
    const cl = buildBarrelAndAmphoraCluster(mats.darkWood, mats.iron, mats.terracotta, trackGeo);
    cl.position.set(bx, 0, bz);
    parent.add(cl);
  }
  for (const [cx, cz, ry] of [[-6.4, -18.8, 0.35], [6.6, -9.2, -0.4]]) {
    const mc = buildStaticMarketCart(mats.darkWood, mats.iron, mats.creamWall, trackGeo);
    mc.position.set(cx, 0, cz);
    mc.rotation.y = ry;
    parent.add(mc);
  }
  const well = new THREE.Group();
  well.position.set(6.2, 0, -22.5);
  const wBasin = addSolid(well, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.05, 0.65, 14)), mats.archStone));
  wBasin.position.y = 0.325;
  const wWater = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.76, 0.76, 0.04, 14)), mats.riverWater);
  wWater.position.y = 0.58;
  well.add(wWater);
  parent.add(well);

  // Wooden riverside jetty & bobbing skiff boat at [-2.4, -1.2, -6.5]
  const jetty = addSolid(parent, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.5, 0.14, 2.2, 1, 0.02)), mats.darkWood));
  jetty.position.set(-4.1, -0.52, -6.5);
  const skiff = new THREE.Group();
  skiff.position.set(-2.35, -1.18, -6.5);
  const hull = addSolid(skiff, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.28, 1.9, 10)), mats.darkWood));
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1.1, 1, 0.55);
  parent.add(skiff);
  boats.push(skiff);

  // Red & gold banners on poles
  const bannerSpecs = [
    [-5.4, -3.4], [5.4, -3.4], [-5.4, -10.6], [5.4, -10.6],
    [-6.4, -17.5], [6.4, -17.5], [-6.8, -22.5], [6.8, -22.5],
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const [bx, bz] = bannerSpecs[i];
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    const pole = addSolid(bg, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 3.8, 8)), mats.darkWood));
    pole.position.y = 1.9;
    const finial = addSolid(bg, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 10, 8)), mats.gold));
    finial.position.y = 3.84;
    const clothPivot = new THREE.Group();
    clothPivot.position.set(0, 3.45, 0);
    const cloth = addSolid(clothPivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.75, 1.25, 0.03, 1, 0.01)), mats.bannerRed));
    cloth.position.set(0.38, -0.62, 0);
    const goldBand = addSolid(clothPivot, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.14, 0.04)), mats.gold));
    goldBand.position.set(0.38, -1.16, 0);
    bg.add(clothPivot);
    parent.add(bg);
    banners.push({ pivot: clothPivot, phase: i * 0.9 });
  }

  // Cypress trees & umbrella pines across valley banks & background slopes
  const cypressCoords = [
    [-6.2, 0, -4.0, 5.2], [6.8, 0, -3.5, 5.5], [-7.5, 0, -11.0, 4.8], [7.2, 0, -11.2, 5.0],
    [-6.2, 0, -19.0, 5.6], [6.4, 0, -19.2, 5.4], [-11.8, 0, -22.5, 6.2], [11.5, 0, -22.0, 6.0],
    [-4.8, 0, -27.5, 5.8], [5.2, 0, -28.0, 6.1], [-12.0, 0, 5.5, 5.4], [12.5, 0, -4.5, 5.6],
    [4.6, 2.2, -35.0, 5.2], [-6.5, 2.4, -36.0, 5.5],
  ];
  for (const [tx, ty, tz, th] of cypressCoords) {
    const c = buildCypress(th, mats.cypress, mats.darkWood, trackGeo);
    c.position.set(tx, ty, tz);
    parent.add(c);
  }

  const pineCoords = [
    [-12.2, 0, -12.5, 6.2], [11.6, 0, -11.8, 6.4], [-11.0, 0, -18.0, 6.0], [11.8, 0, -18.5, 6.5],
    [-8.0, 0, -29.0, 6.8], [8.5, 0, -30.5, 6.6], [-16.5, 0, -4.0, 6.2], [16.0, 0, -10.5, 6.4],
  ];
  for (const [px, py, pz, ph] of pineCoords) {
    const p = buildUmbrellaPine(ph, mats.pine, mats.darkWood, trackGeo);
    p.position.set(px, py, pz);
    parent.add(p);
  }

  // Reeds along shallow water edges (InstancedMesh, clear of bridge spans)
  const reedGeo = trackGeo(new THREE.ConeGeometry(0.032, 0.72, 4));
  reedGeo.translate(0, 0.36, 0);
  const reedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b8732, roughness: 0.75 }));
  const reedRand = rng('bridges:reeds');
  const reedMatrices = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 160; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const rz = -42 + reedRand() * 68;
    if (Math.abs(rz) < 2.2 || Math.abs(rz - SLAB_Z) < 2.2) continue;
    const rx = side * (3.22 + reedRand() * 0.22);
    dummy.position.set(rx, -1.28, rz);
    dummy.rotation.set((reedRand() - 0.5) * 0.22, reedRand() * Math.PI * 2, (reedRand() - 0.5) * 0.22);
    dummy.scale.setScalar(0.75 + reedRand() * 0.7);
    dummy.updateMatrix();
    reedMatrices.push(dummy.matrix.clone());
  }
  const reedMesh = new THREE.InstancedMesh(reedGeo, reedMat, reedMatrices.length);
  reedMesh.frustumCulled = false;
  for (let i = 0; i < reedMatrices.length; i++) reedMesh.setMatrixAt(i, reedMatrices[i]);
  reedMesh.instanceMatrix.needsUpdate = true;
  parent.add(reedMesh);
  trackDisposables.push(reedMesh);

  return { banners, boats };
}

function buildValleyZone(group, mats, trackGeo, trackMat, trackDisposables) {
  const valley = new THREE.Group();
  group.add(valley);

  // Grass banks at y = 0 (west x = -120..-3.5, east x = +3.5..+120)
  for (const sx of [-1, 1]) {
    const bank = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(116.5, 180)), mats.grass);
    bank.rotation.x = -Math.PI / 2;
    bank.position.set(sx * (3.5 + 116.5 * 0.5), 0, -20);
    bank.receiveShadow = true;
    valley.add(bank);
  }

  // Sculpted riverbed under shallow water near banks (x = -3.5..+3.5)
  const bedGeo = trackGeo(new THREE.PlaneGeometry(7.4, 180, 14, 36));
  bedGeo.rotateX(-Math.PI / 2);
  const bPos = bedGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const edge = clamp(Math.abs(x) / 3.5, 0, 1);
    bPos.setY(i, lerp(-2.2, -1.45, edge * edge));
  }
  bedGeo.computeVertexNormals();
  const riverbed = new THREE.Mesh(bedGeo, mats.riverbed);
  riverbed.position.set(0, 0, -20);
  riverbed.receiveShadow = true;
  valley.add(riverbed);

  // Submerged river pebbles visible through shallow bank water
  const pebGeo = trackGeo(new THREE.DodecahedronGeometry(0.16, 0));
  pebGeo.scale(1.2, 0.55, 1.0);
  const pebRand = rng('bridges:riverPebbles');
  const pebMesh = new THREE.InstancedMesh(pebGeo, mats.slabStone, 110);
  pebMesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 110; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const px = side * (2.1 + pebRand() * 1.25);
    const pz = -36 + pebRand() * 62;
    const edge = clamp(Math.abs(px) / 3.5, 0, 1);
    dummy.position.set(px, lerp(-2.15, -1.42, edge * edge), pz);
    dummy.rotation.set(0, pebRand() * Math.PI * 2, 0);
    dummy.scale.setScalar(0.6 + pebRand() * 1.1);
    dummy.updateMatrix();
    pebMesh.setMatrixAt(i, dummy.matrix);
  }
  pebMesh.instanceMatrix.needsUpdate = true;
  valley.add(pebMesh);
  trackDisposables.push(pebMesh);

  // Stone-lined riverbanks (x = ±3.55, y = -2.2..0.05)
  for (const sx of [-1, 1]) {
    const wall = addSolid(valley, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 2.25, 160)), mats.bankStone), false, true);
    wall.position.set(sx * 3.72, -1.10, -20);
    const coping = addSolid(valley, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.14, 160)), mats.archTrim), false, true);
    coping.position.set(sx * 3.70, 0.0, -20);
  }

  // Glossy semi-transparent river water surface at y = -1.2 with animated ripples & glints
  const waterGeo = trackGeo(new THREE.PlaneGeometry(7.2, 180, 24, 110));
  waterGeo.rotateX(-Math.PI / 2);
  const waterBasePos = Float32Array.from(waterGeo.attributes.position.array);
  const waterMesh = new THREE.Mesh(waterGeo, mats.riverWater);
  waterMesh.position.set(0, -1.2, -20);
  waterMesh.receiveShadow = true;
  valley.add(waterMesh);

  const glintGeo = trackGeo(new THREE.PlaneGeometry(0.48, 0.14));
  glintGeo.rotateX(-Math.PI / 2);
  const glintMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff8dc, transparent: true, opacity: 0.85, toneMapped: false }));
  const glintRand = rng('bridges:valleyGlints');
  const glintCount = 96;
  const glintMesh = new THREE.InstancedMesh(glintGeo, glintMat, glintCount);
  glintMesh.frustumCulled = false;
  const glintEntries = [];
  for (let i = 0; i < glintCount; i++) {
    glintEntries.push({
      x: (glintRand() * 2 - 1) * 3.0,
      z: -40 + glintRand() * 64,
      phase: glintRand() * Math.PI * 2,
      speed: 0.9 + glintRand() * 1.4,
      scale: 0.6 + glintRand() * 0.9,
    });
  }
  valley.add(glintMesh);
  trackDisposables.push(glintMesh);

  const { banners, boats } = buildValleyDressing(valley, mats, trackGeo, trackMat, trackDisposables);

  function updateValley(tSec) {
    const pos = waterGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = waterBasePos[i * 3];
      const z = waterBasePos[i * 3 + 2];
      const w = Math.sin(z * 0.9 - tSec * 2.6 + x * 0.6) * 0.032 + Math.cos(x * 1.4 + z * 0.4 - tSec * 1.8) * 0.018;
      pos.setY(i, w);
    }
    pos.needsUpdate = true;
    waterGeo.computeVertexNormals();

    for (let i = 0; i < glintCount; i++) {
      const g = glintEntries[i];
      const gz = ((g.z + tSec * 0.85 + 40) % 64) - 40;
      const pulse = Math.pow(Math.max(0, Math.sin(tSec * 2.6 * g.speed + g.phase)), 3);
      dummy.position.set(g.x, -1.16, gz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(g.scale * (0.4 + 0.9 * pulse), 1, 0.5 + 0.8 * pulse);
      dummy.updateMatrix();
      glintMesh.setMatrixAt(i, dummy.matrix);
    }
    glintMesh.instanceMatrix.needsUpdate = true;

    for (const b of banners) {
      b.pivot.rotation.z = Math.sin(tSec * 2.4 + b.phase) * 0.14;
      b.pivot.rotation.y = Math.cos(tSec * 1.9 + b.phase) * 0.18;
    }
    for (const sk of boats) {
      sk.position.y = -1.18 + Math.sin(tSec * 2.0) * 0.03;
      sk.rotation.z = Math.sin(tSec * 1.6) * 0.04;
    }
  }

  return { valley, updateValley };
}

function buildForumZone(group, anchors, mats, trackGeo) {
  const [fx, , fz] = ZONE_FORUM;
  const forum = new THREE.Group();
  group.add(forum);

  const plaza = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(42, 42)), mats.plaza);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(fx, 0, fz);
  plaza.receiveShadow = true;
  forum.add(plaza);

  const lawn = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(90, 90)), mats.grass);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(fx, -0.02, fz);
  lawn.receiveShadow = true;
  forum.add(lawn);

  // Marble temple under construction at forum.temple ([90, 0.75, -7.5])
  const tp = anchors['forum.temple'];
  const temple = new THREE.Group();
  temple.position.set(tp[0], 0, tp[2]);
  forum.add(temple);

  for (let s = 0; s < 3; s++) {
    const step = addSolid(temple, new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(10.6 - s * 0.6, 0.25, 8.2 - s * 0.5, 1, 0.02)),
      mats.marble
    ));
    step.position.y = 0.125 + s * 0.25;
  }

  // 4 finished white marble columns + 2 missing column bases
  const colPositions = [-3.6, -2.16, -0.72, 0.72, 2.16, 3.6];
  for (let i = 0; i < colPositions.length; i++) {
    const cx = colPositions[i];
    if (i < 4) {
      const col = buildColumn(4.5, 0.34, mats.marble, mats.gold, trackGeo);
      col.position.set(cx, 0.75, 2.8);
      temple.add(col);
    } else {
      // Bare marble column base waiting for new column
      const base = addSolid(temple, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.88, 0.22, 0.88, 1, 0.02)), mats.marble));
      base.position.set(cx, 0.86, 2.8);
    }
  }
  // Rear columns & cella wall
  for (const cx of [-3.6, 3.6]) {
    const col = buildColumn(4.5, 0.34, mats.marble, mats.gold, trackGeo);
    col.position.set(cx, 0.75, -2.6);
    temple.add(col);
  }
  const cella = addSolid(temple, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(5.6, 3.6, 3.4, 1, 0.04)), mats.creamWall));
  cella.position.set(-0.6, 2.55, -0.6);
  const architrave = addSolid(temple, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(5.6, 0.55, 1.0, 1, 0.03)), mats.marble));
  architrave.position.set(-1.4, 5.52, 2.8);

  // Wooden scaffolding around the unfinished right side
  const scaf = new THREE.Group();
  scaf.position.set(2.9, 0.75, 2.6);
  for (const sx of [-1.2, 0.2, 1.5]) {
    for (const sz of [-0.7, 0.7]) {
      const pole = addSolid(scaf, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.06, 4.9, 8)), mats.darkWood));
      pole.position.set(sx, 2.45, sz);
    }
  }
  for (const sy of [1.8, 3.5]) {
    const plank = addSolid(scaf, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.0, 0.10, 1.55, 1, 0.01)), mats.lightWood));
    plank.position.set(0.15, sy, 0);
  }
  temple.add(scaf);

  // Roman wooden jib crane with treadwheel & hanging rope
  const crane = new THREE.Group();
  crane.position.set(4.9, 0.0, 1.5);
  const wheel = addSolid(crane, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.95, 0.10, 8, 18)), mats.darkWood));
  wheel.position.set(0.4, 1.15, 0);
  const jib = addSolid(crane, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.22, 6.2, 0.22, 1, 0.02)), mats.darkWood));
  jib.position.set(-0.75, 3.25, 0);
  jib.rotation.z = 0.42;
  const rope = addSolid(crane, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 3.4, 6)), mats.lightWood));
  rope.position.set(-1.95, 4.1, 0);
  temple.add(crane);

  // Raised dais with purple cloth & gilded throne (forum.emperor at [85.5, 0.50, 1.15])
  const emp = anchors['forum.emperor'];
  const dais = new THREE.Group();
  dais.position.set(emp[0], 0, emp[2] - 0.15);
  const step1 = addSolid(dais, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.5, 0.25, 2.7, 1, 0.02)), mats.marble));
  step1.position.y = 0.125;
  const step2 = addSolid(dais, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.8, 0.25, 2.1, 1, 0.02)), mats.marble));
  step2.position.y = 0.375;
  const cloth = addSolid(dais, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.2, 0.52, 2.25, 1, 0.02)), mats.royalPurple));
  cloth.position.y = 0.26;
  const chairSeat = addSolid(dais, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.85, 0.42, 0.65, 1, 0.02)), mats.gold));
  chairSeat.position.set(0, 0.71, -0.45);
  const chairBack = addSolid(dais, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.85, 0.92, 0.12, 1, 0.02)), mats.gold));
  chairBack.position.set(0, 1.15, -0.74);
  forum.add(dais);

  // Background Roman forum colonnade, basilica & cypresses
  for (const [bx, bz] of [[fx - 12, fz - 16], [fx + 12, fz - 16]]) {
    const h = buildRomanHouse(6.5, 4.2, 4.5, mats.creamWall, mats.terracotta, mats.darkWood, mats.darkVoid, trackGeo);
    h.position.set(bx, 0, bz);
    forum.add(h);
  }
  for (const [cx, cz] of [[fx - 8.5, fz - 11], [fx + 9.5, fz - 11], [fx - 11, fz + 2], [fx + 10, fz + 4]]) {
    const c = buildCypress(5.5, mats.cypress, mats.darkWood, trackGeo);
    c.position.set(cx, 0, cz);
    forum.add(c);
  }
  const bgHill = addSolid(forum, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), mats.hillGrass), false, true);
  bgHill.position.set(fx, -0.2, fz - 42);
  bgHill.scale.set(42, 9.5, 18);
}

function buildAqueductTier(parent, xStart, xEnd, yBot, yTop, archCount, depth, pierMat, trackGeo, wideCenter = false) {
  const span = xEnd - xStart;
  const archTopY = yTop - 1.35;
  const widths = [];
  if (wideCenter && archCount === 6) {
    const sideW = (span - span * 0.21) / 5;
    for (let i = 0; i < 6; i++) widths.push(i === 2 ? span * 0.21 : sideW);
  } else {
    const w = span / archCount;
    for (let i = 0; i < archCount; i++) widths.push(w);
  }

  let curX = xStart;
  for (let i = 0; i < archCount; i++) {
    const bayW = widths[i];
    const pierW = bayW * 0.26;
    const archR = (bayW - pierW) * 0.5;
    const springY = Math.max(yBot + 0.5, archTopY - archR);
    const cx = curX + bayW * 0.5;

    // Left pier of bay (and right outer pier on last bay)
    const pLeft = addSolid(parent, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(pierW, yTop - yBot, depth, 1, 0.04)), pierMat));
    pLeft.position.set(curX, (yBot + yTop) * 0.5, 0);
    if (i === archCount - 1) {
      const pRight = addSolid(parent, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(pierW, yTop - yBot, depth, 1, 0.04)), pierMat));
      pRight.position.set(curX + bayW, (yBot + yTop) * 0.5, 0);
    }

    // Semicircular arch spandrel extrude above springY
    const spShape = new THREE.Shape();
    spShape.moveTo(-archR, 0);
    spShape.lineTo(-archR, yTop - springY);
    spShape.lineTo(archR, yTop - springY);
    spShape.lineTo(archR, 0);
    const segs = 12;
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI;
      spShape.lineTo(Math.cos(a) * archR, Math.sin(a) * archR);
    }
    spShape.closePath();
    const spGeo = trackGeo(new THREE.ExtrudeGeometry(spShape, { depth, bevelEnabled: false }));
    spGeo.translate(0, 0, -depth * 0.5);
    const spMesh = addSolid(parent, new THREE.Mesh(spGeo, pierMat));
    spMesh.position.set(cx, springY, 0);

    curX += bayW;
  }
}

function buildAqueductZone(group, mats, trackGeo, trackMat, trackDisposables) {
  const [ax, , az] = ZONE_AQUEDUCT;
  const aq = new THREE.Group();
  group.add(aq);

  // Wide green gorge river (x = -164..-116, z = -140..+105, y = 0) + riverbed
  const aqBed = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(52, 245)), mats.riverbed);
  aqBed.rotation.x = -Math.PI / 2;
  aqBed.position.set(ax, -1.2, az - 18);
  aq.add(aqBed);

  const aqWater = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(50, 245)), mats.gorgeWater);
  aqWater.rotation.x = -Math.PI / 2;
  aqWater.position.set(ax, 0.0, az - 18);
  aqWater.receiveShadow = true;
  aq.add(aqWater);

  // Rocky gorge cliffs flanking the river (x = -245..-168 and -112..-35) so bridge anchors solidly with zero gaps
  const cliffGeo = trackGeo(new THREE.BoxGeometry(88, 44, 245));
  for (const sx of [-1, 1]) {
    const bankSlope = addSolid(aq, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18, 5.5, 245)), mats.rockCliff), false, true);
    bankSlope.position.set(ax + sx * 27, 2.2, az - 18);
    bankSlope.rotation.z = sx * 0.22;

    const cliff = addSolid(aq, new THREE.Mesh(cliffGeo, mats.rockCliff), false, true);
    cliff.position.set(ax + sx * 72, 19, az - 18);
  }

  // Distant sunlit gorge mountains & layered hills behind the aqueduct (z = -30..-155)
  const mtnGeo = trackGeo(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5));
  for (const [mx, mz, sx, sy, sz, mat] of [
    [ax - 44, -42, 34, 24, 22, mats.hillGrass],
    [ax + 44, -46, 36, 26, 22, mats.hillGrass],
    [ax - 12, -88, 52, 32, 28, mats.distantHill],
    [ax + 26, -98, 56, 36, 30, mats.distantHill],
    [ax - 55, -108, 58, 38, 32, mats.distantHill],
    [ax, -135, 95, 48, 36, mats.distantHill],
  ]) {
    const m = new THREE.Mesh(mtnGeo, mat);
    m.position.set(mx, -0.5, mz);
    m.scale.set(sx, sy, sz);
    aq.add(m);
  }

  // Pont du Gard 3-tier mortarless stone aqueduct centred at [-140, 0, 0]
  const bridge = new THREE.Group();
  bridge.position.set(ax, 0, az);
  aq.add(bridge);

  // Lower tier: 6 large arches (y=0..14), wide middle river arch
  buildAqueductTier(bridge, -24, 24, 0, 14.0, 6, 4.6, mats.honeyStone, trackGeo, true);
  // Lower pedestrian walkway slab & stone parapet along +z side of Tier 1
  const walkway = addSolid(bridge, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(66, 0.55, 6.2, 1, 0.04)), mats.honeyStone));
  walkway.position.set(0, 13.9, 0.65);

  // Middle tier: 11 arches (y=14..27)
  buildAqueductTier(bridge, -28, 28, 14.0, 27.0, 11, 4.0, mats.honeyStone, trackGeo, false);
  const cornice2 = addSolid(bridge, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(68, 0.45, 4.4, 1, 0.03)), mats.archTrim));
  cornice2.position.set(0, 27.0, 0);

  // Top tier: 33 small arches (y=27..34.2) + top water channel attic (y=34.2..35.8)
  buildAqueductTier(bridge, -30, 30, 27.0, 34.2, 33, 3.4, mats.honeyStone, trackGeo, false);
  const attic = addSolid(bridge, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(72, 1.5, 3.6, 1, 0.04)), mats.honeyStone));
  attic.position.set(0, 34.95, 0);

  // Wing walls extending into rocky cliffs on both sides
  for (const sx of [-1, 1]) {
    const wing = addSolid(bridge, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(12, 35.6, 4.4, 1, 0.04)), mats.honeyStone));
    wing.position.set(sx * 33, 17.8, 0);
  }

  // Scrub bushes & stone pines on the rocky gorge banks
  const pineGeo = trackGeo(new THREE.ConeGeometry(1.5, 5.2, 8));
  pineGeo.translate(0, 2.6, 0);
  const bushGeo = trackGeo(new THREE.IcosahedronGeometry(1.1, 1));
  const aqRand = rng('bridges:aqFoliage');
  const dummy = new THREE.Object3D();
  const aqPines = new THREE.InstancedMesh(pineGeo, mats.cypress, 64);
  const aqBushes = new THREE.InstancedMesh(bushGeo, mats.pine, 90);
  aqPines.frustumCulled = false;
  aqBushes.frustumCulled = false;

  for (let i = 0; i < 64; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const px = ax + side * (22 + aqRand() * 24);
    const pz = -55 + aqRand() * 115;
    const py = px < ax - 32 || px > ax + 32 ? 32 : 4.2 + aqRand() * 6.0;
    dummy.position.set(px, py, pz);
    dummy.rotation.set(0, aqRand() * Math.PI * 2, 0);
    dummy.scale.setScalar(0.8 + aqRand() * 0.9);
    dummy.updateMatrix();
    aqPines.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < 90; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const bx = ax + side * (19 + aqRand() * 18);
    const bz = -45 + aqRand() * 105;
    dummy.position.set(bx, 3.0 + aqRand() * 5.0, bz);
    dummy.rotation.set(0, aqRand() * Math.PI * 2, 0);
    dummy.scale.set(1.1, 0.7, 1.1);
    dummy.updateMatrix();
    aqBushes.setMatrixAt(i, dummy.matrix);
  }
  aqPines.instanceMatrix.needsUpdate = true;
  aqBushes.instanceMatrix.needsUpdate = true;
  aq.add(aqPines, aqBushes);
  trackDisposables.push(aqPines, aqBushes);

  // Tiny tourists in sun hats on the lower walkway (y = 14.2, z = +2.8)
  const tourists = [];
  const headMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbfaf5, toneMapped: false }));
  const hatMat = gloss({ base: '#f0cf65', roughness: 0.35 });
  const tunicPalette = ['#d6453a', '#3274b5', '#e59a32', '#4c8e58', '#8c4fa6'];
  for (let i = 0; i < 10; i++) {
    const tg = new THREE.Group();
    const tx = lerp(-16, 16, i / 9);
    tg.position.set(tx, 14.2, 2.85);
    const body = addSolid(tg, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 8, 8)), gloss({ base: tunicPalette[i % tunicPalette.length] })));
    body.scale.set(0.85, 1.35, 0.65);
    body.position.y = 0.42;
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 8, 8)), headMat);
    head.position.y = 0.80;
    const brim = addSolid(tg, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 10)), hatMat));
    brim.position.y = 0.92;
    const crown = addSolid(tg, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.13, 0.09, 10)), hatMat));
    crown.position.y = 0.97;
    tg.add(head);
    bridge.add(tg);
    tourists.push({ group: tg, baseX: tx, phase: i * 1.1 });
  }

  // Animated water sun glints on the wide gorge river
  const aqGlintGeo = trackGeo(new THREE.PlaneGeometry(1.4, 0.32));
  aqGlintGeo.rotateX(-Math.PI / 2);
  const aqGlintMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe4a0, transparent: true, opacity: 0.88, toneMapped: false }));
  const gCount = 110;
  const aqGlints = new THREE.InstancedMesh(aqGlintGeo, aqGlintMat, gCount);
  aqGlints.frustumCulled = false;
  const gEntries = [];
  for (let i = 0; i < gCount; i++) {
    gEntries.push({
      x: ax + (aqRand() * 2 - 1) * 18.0,
      z: -35 + aqRand() * 98,
      phase: aqRand() * Math.PI * 2,
      scale: 0.7 + aqRand() * 1.1,
    });
  }
  aq.add(aqGlints);
  trackDisposables.push(aqGlints);

  function updateAqueduct(tSec) {
    for (let i = 0; i < gCount; i++) {
      const g = gEntries[i];
      const gz = ((g.z + tSec * 0.6 + 35) % 98) - 35;
      const p = Math.pow(Math.max(0, Math.sin(tSec * 2.2 + g.phase)), 3);
      dummy.position.set(g.x, 0.06, gz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(g.scale * (0.4 + 0.9 * p), 1, 0.5 + 0.8 * p);
      dummy.updateMatrix();
      aqGlints.setMatrixAt(i, dummy.matrix);
    }
    aqGlints.instanceMatrix.needsUpdate = true;

    for (const tr of tourists) {
      tr.group.position.x = tr.baseX + Math.sin(tSec * 0.45 + tr.phase) * 0.9;
      tr.group.position.y = 14.2 + Math.abs(Math.sin(tSec * 3.5 + tr.phase)) * 0.04;
    }
  }

  return { updateAqueduct };
}

export function buildBridges(opts = {}) {
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  const anchors = {
    'arch.deck': [0, ARCH_DECK_Y, 0],
    'arch.west': [-9.2, 0, 0],
    'arch.east': [9.2, 0, 0],
    'arch.under': [0, -1.2, 0],
    'arch.keystone': [0, 2.6, 0],

    'slab.deck': [0, SLAB_TOP_Y, SLAB_Z],
    'slab.west': [-8.6, 0, SLAB_Z],
    'slab.east': [8.6, 0, SLAB_Z],
    'slab.under': [0, -1.2, SLAB_Z],

    'toll.slab': [-8.6, 0, -11.8],
    'toll.arch': [-9.4, 0, 2.2],

    'yard.carver': [5.8, 0, 4.8],
    'yard.block': [6.4, 0.78, 5.1],
    'yard.test': [9.2, 0.95, 3.8],

    'valley.wide': [0, 6, 22],
    'valley.side': [0, 0.2, 12],
    'valley.crowd': [-7.4, 0, -7.0],
    'valley.crowdEast': [7.4, 0, -7.0],

    'forum.emperor': [ZONE_FORUM[0] - 4.5, 0.50, 1.15],
    'forum.messenger': [ZONE_FORUM[0] - 3.0, 0.0, 2.65],
    'forum.temple': [ZONE_FORUM[0], 0.75, -7.5],
    'forum.cart': [ZONE_FORUM[0] + 1.2, 0.0, -1.2],

    'aqueduct.centre': [ZONE_AQUEDUCT[0], 0.2, 6.0],
    'aqueduct.view': [ZONE_AQUEDUCT[0], 15, 70],
  };

  const warmStoneTex = createStoneTexture('bridges:warmStone', '#e5c687', 'rgba(110,78,38,0.42)', 4, 4, disposables);
  const honeyStoneTex = createStoneTexture('bridges:honeyStone', '#d9b174', 'rgba(105,72,34,0.38)', 6, 6, disposables);
  const greySlabTex = createStoneTexture('bridges:greySlab', '#8e959c', 'rgba(54,58,64,0.28)', 8, 2, disposables);
  const grassTex = createGrassTexture('bridges:grass', '#5a943c', '#4c8032', disposables);
  const bedTex = createRiverbedTexture(disposables);
  const plazaTex = createPlazaTexture(disposables);

  const mats = {
    archStone: createGlossTexturedMat(warmStoneTex, 0.40, 0.45, trackMat, 2, 2),
    archDeck: createGlossTexturedMat(warmStoneTex, 0.42, 0.40, trackMat, 3, 1),
    archTrim: gloss({ base: '#f0daaa', roughness: 0.34, clearcoat: 0.65 }),
    voussoirBase: gloss({ base: '#e8cb8e', roughness: 0.30, clearcoat: 0.78 }),
    honeyStone: createGlossTexturedMat(honeyStoneTex, 0.45, 0.35, trackMat, 3, 2),
    slabStone: createGlossTexturedMat(greySlabTex, 0.44, 0.45, trackMat, 2, 1),
    bankStone: createGlossTexturedMat(warmStoneTex, 0.46, 0.35, trackMat, 14, 1),
    plaza: createGlossTexturedMat(plazaTex, 0.38, 0.55, trackMat, 6, 6),
    grass: trackMat(new THREE.MeshPhysicalMaterial({ map: grassTex, roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.3 })),
    hillGrass: gloss({ base: '#6ca346', roughness: 0.68, clearcoat: 0.15 }),
    distantHill: gloss({ base: '#9cb084', roughness: 0.80, clearcoat: 0.05 }),
    rockCliff: gloss({ base: '#9d8a6f', roughness: 0.72, clearcoat: 0.12 }),
    riverbed: trackMat(new THREE.MeshStandardMaterial({ map: bedTex, roughness: 0.90 })),
    riverWater: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0x1e96ab,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.72,
    })),
    gorgeWater: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0x1d7d74,
      roughness: 0.10,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.86,
    })),
    marble: gloss({ base: '#f7f3eb', roughness: 0.18, clearcoat: 0.92 }),
    creamWall: gloss({ base: '#efe2c8', roughness: 0.36, clearcoat: 0.55 }),
    terracotta: gloss({ base: '#c95c35', roughness: 0.32, clearcoat: 0.72 }),
    darkWood: gloss({ base: '#6e4526', roughness: 0.45, clearcoat: 0.40 }),
    lightWood: gloss({ base: '#b88954', roughness: 0.45, clearcoat: 0.40 }),
    redWood: gloss({ base: '#9c2d25', roughness: 0.32, clearcoat: 0.75 }),
    iron: gloss({ base: '#2c3038', metal: 0.75, roughness: 0.36 }),
    gold: gloss({ base: '#e8b84a', metal: 1.0, roughness: 0.22 }),
    royalPurple: gloss({ base: '#5a2a7a', roughness: 0.34, clearcoat: 0.65 }),
    bannerRed: gloss({ base: '#c22922', roughness: 0.32, clearcoat: 0.65 }),
    cypress: gloss({ base: '#2c5931', roughness: 0.48, clearcoat: 0.35 }),
    pine: gloss({ base: '#3e7d38', roughness: 0.46, clearcoat: 0.38 }),
    darkVoid: trackMat(new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.95 })),
  };

  const { updateValley } = buildValleyZone(group, mats, trackGeo, trackMat, disposables);
  const { voussoirsGroup } = buildArchBridgeAndVoussoirs(group, mats, trackGeo, trackMat);
  const { slabProp } = buildSlabBridge(group, mats, trackGeo, trackMat, disposables);
  const { forcesGroup } = buildForcesProp(group, slabProp, trackGeo, trackMat);
  const { cartRoot } = buildCartProp(group, anchors, slabProp, mats, trackGeo);
  const { trafficGroup } = buildTrafficProp(group, mats, trackGeo);
  const { chipsGroup, testGroup } = buildStoneYardAndProps(group, anchors, mats, trackGeo, trackMat);
  const { coinsGroup } = buildTollBoothsAndCoins(group, anchors, mats, trackGeo, trackMat, disposables);

  buildForumZone(group, anchors, mats, trackGeo);
  const { updateAqueduct } = buildAqueductZone(group, mats, trackGeo, trackMat, disposables);

  // Crowd along both banks between the bridges
  let crowdHandle = null;
  if (opts.crowd) {
    if (opts.crowd.area) {
      const c = createCrowd(opts.crowd, { anchors });
      group.add(c.group);
      disposables.push(c);
      crowdHandle = c;
    } else {
      const total = Math.max(2, opts.crowd.count ?? 40);
      const half = Math.ceil(total / 2);
      const cWest = createCrowd({ radius: 3.0, ...opts.crowd, count: half, area: 'valley.crowd', seed: `${opts.crowd.seed || 'bridges'}:w` }, { anchors });
      const cEast = createCrowd({ radius: 3.0, ...opts.crowd, count: total - half, area: 'valley.crowdEast', seed: `${opts.crowd.seed || 'bridges'}:e` }, { anchors });
      const combined = new THREE.Group();
      combined.add(cWest.group, cEast.group);
      group.add(combined);
      disposables.push(cWest, cEast);
      crowdHandle = {
        group: combined,
        applyAnim(a, t) { cWest.applyAnim(a, t); cEast.applyAnim(a, t); },
        update(f, cam) { cWest.update(f, cam); cEast.update(f, cam); },
      };
    }
  }

  const props = {
    voussoirs: voussoirsGroup,
    slab: slabProp,
    forces: forcesGroup,
    cart: cartRoot,
    traffic: trafficGroup,
    teststone: testGroup,
    chips: chipsGroup,
    coins: coinsGroup,
  };
  if (crowdHandle) props.crowd = crowdHandle.group;

  let lastGlobalFrame = 0;
  let shotOffsetFrames = 0;

  function applyProps(propSpecs, tRel = 0, fps = 30) {
    const fRate = fps || 30;
    shotOffsetFrames = Math.round((lastGlobalFrame / fRate - tRel) * fRate);

    const animated = new Set();
    const orderedSpecs = [...(propSpecs || [])].sort((a, b) => (a?.id === 'slab' ? -1 : b?.id === 'slab' ? 1 : 0));
    for (const ps of orderedSpecs) {
      if (ps.id === 'crowd' && crowdHandle) {
        crowdHandle.applyAnim(ps.anim, tRel);
        animated.add('crowd');
      } else {
        const target = props[ps.id];
        if (target?.userData?.applyAnim) {
          target.userData.applyAnim(ps.anim, tRel, fRate);
          animated.add(ps.id);
        }
      }
    }

    if (!animated.has('voussoirs')) voussoirsGroup.userData.applyAnim([], tRel);
    if (!animated.has('slab')) slabProp.userData.applyAnim([], tRel);
    if (!animated.has('forces')) forcesGroup.userData.applyAnim([], tRel);
    if (!animated.has('cart')) cartRoot.userData.applyAnim([], tRel);
    if (!animated.has('traffic')) trafficGroup.userData.applyAnim([], tRel);
    if (!animated.has('teststone')) testGroup.userData.applyAnim([], tRel);
    if (!animated.has('chips')) chipsGroup.userData.applyAnim([], tRel);
    if (!animated.has('coins')) coinsGroup.userData.applyAnim([], tRel);
    if (crowdHandle && !animated.has('crowd')) crowdHandle.applyAnim([], tRel);
  }

  function update(tSec, frame) {
    const f = typeof frame === 'number' ? frame : Math.round(tSec * 30);
    const t = f / 30;
    lastGlobalFrame = f;
    updateValley(t);
    updateAqueduct(t);
    if (crowdHandle) crowdHandle.update(Math.max(0, f - shotOffsetFrames));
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
