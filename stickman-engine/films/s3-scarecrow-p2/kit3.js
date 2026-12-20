// New stylized-3D (Style C-3D) builders for s3-scarecrow-p2 ("The Fourth Scarecrow • Part 2").
// Reuses shared shading, textures, and primitives from ../s3d-look/kit.js and ../s3-scarecrow/kit2.js.
import * as THREE from 'three';
import {
  clamp01, smooth, lerp, createRng, canvasTex,
  getKnitNormalMap, getCorduroyNormalMap, getCorduroyColorMap, getWoodTexture,
} from '../s3d-look/kit.js';

const _cache = new Map();
function cached(key, fn) {
  if (!_cache.has(key)) _cache.set(key, fn());
  return _cache.get(key);
}

function bakeVertexAO(geo, aoFn) {
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const k = clamp01(aoFn(pos.getX(i), pos.getY(i), pos.getZ(i)));
    cols[i * 3] = k;
    cols[i * 3 + 1] = k;
    cols[i * 3 + 2] = k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geo;
}

// ---------- Procedural Kitchen Textures ----------
function getFloorboardTex() {
  return cached('kitchenFloorboards_v1', () =>
    canvasTex(512, 512, (g, w, h) => {
      const rng = createRng(2109);
      g.fillStyle = '#472f20';
      g.fillRect(0, 0, w, h);
      const planks = 8;
      const pw = w / planks;
      for (let i = 0; i < planks; i++) {
        const x = i * pw;
        const delta = (rng() - 0.5) * 20;
        g.fillStyle = delta > 0 ? `rgba(215,175,135,${delta / 255})` : `rgba(18,10,6,${-delta / 255})`;
        g.fillRect(x, 0, pw, h);
        // Dark seam between floorboards
        g.fillStyle = 'rgba(14, 8, 5, 0.72)';
        g.fillRect(x, 0, 2.5, h);
        // Plank end joint
        const jointY = ((i * 173 + 67) % h);
        g.fillRect(x, jointY, pw, 2.5);
        // Wood grain streaks
        for (let s = 0; s < 18; s++) {
          g.strokeStyle = rng() > 0.5 ? 'rgba(20,12,7,0.22)' : 'rgba(140,100,66,0.12)';
          g.lineWidth = 1 + rng() * 1.8;
          const gx = x + 4 + rng() * (pw - 8);
          g.beginPath();
          g.moveTo(gx, 0);
          g.bezierCurveTo(gx + (rng() - 0.5) * 8, h * 0.35, gx + (rng() - 0.5) * 8, h * 0.7, gx, h);
          g.stroke();
        }
      }
    }, { srgb: true, repeat: [2.4, 2.6] })
  );
}

function getFloorboardNormal() {
  return cached('kitchenFloorNormal_v1', () =>
    canvasTex(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      const planks = 8;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const u = ((x / w) * planks) % 1;
          const nx = u < 0.05 ? 0.75 : u > 0.95 ? -0.75 : 0;
          const i = (y * w + x) * 4;
          img.data[i] = Math.round(128 + 127 * nx);
          img.data[i + 1] = 128;
          img.data[i + 2] = 240;
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat: [2.4, 2.6] })
  );
}

function getWallpaperTex() {
  return cached('kitchenWallpaper_v1', () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(3142);
      g.fillStyle = '#8b7f6c';
      g.fillRect(0, 0, w, h);
      // Subtle faded vertical stripe + aged plaster mottling
      for (let x = 0; x < w; x += 32) {
        g.fillStyle = 'rgba(255, 244, 224, 0.05)';
        g.fillRect(x, 0, 12, h);
        g.fillStyle = 'rgba(42, 34, 26, 0.06)';
        g.fillRect(x + 16, 0, 4, h);
      }
      for (let i = 0; i < 420; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(46,38,30,0.05)' : 'rgba(230,215,190,0.04)';
        g.beginPath();
        g.arc(rng() * w, rng() * h, 4 + rng() * 14, 0, Math.PI * 2);
        g.fill();
      }
    }, { srgb: true, repeat: [3, 2] })
  );
}

function getBeadboardTex() {
  return cached('kitchenBeadboard_v1', () =>
    canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#626658';
      g.fillRect(0, 0, w, h);
      const slats = 16;
      const sw = w / slats;
      for (let i = 0; i < slats; i++) {
        const x = i * sw;
        g.fillStyle = 'rgba(20, 22, 18, 0.32)';
        g.fillRect(x, 0, 2, h);
        g.fillStyle = 'rgba(235, 232, 218, 0.07)';
        g.fillRect(x + 2, 0, 3, h);
      }
    }, { srgb: true, repeat: [4, 1] })
  );
}

function getCheckedClothTex() {
  return cached('redWhiteCheckCloth_v1', () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(771);
      const cell = 32;
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          const rx = (x / cell) % 2 === 0;
          const ry = (y / cell) % 2 === 0;
          if (rx && ry) g.fillStyle = '#a82c26';
          else if (!rx && !ry) g.fillStyle = '#e8dfd0';
          else g.fillStyle = '#cc7066';
          g.fillRect(x, y, cell, cell);
        }
      }
      // Subtle linen weave texture
      for (let i = 0; i < w; i += 4) {
        g.fillStyle = 'rgba(255,250,240,0.06)';
        g.fillRect(i, 0, 1, h);
        g.fillRect(0, i, w, 1);
      }
      for (let i = 0; i < 900; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(255,245,235,0.05)' : 'rgba(30,15,12,0.06)';
        g.fillRect(rng() * w, rng() * h, 2, 2);
      }
    }, { srgb: true, repeat: [3.2, 3.2] })
  );
}

function getLaceCurtainTex() {
  return cached('laceCurtainTex_v1', () =>
    canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      // Translucent off-white cotton mesh with lacy diamond grid & floral eyelets
      g.fillStyle = 'rgba(232, 226, 214, 0.34)';
      g.fillRect(0, 0, w, h);

      g.strokeStyle = 'rgba(244, 240, 232, 0.78)';
      g.lineWidth = 2.0;
      const step = 16;
      for (let i = -h; i < w + h; i += step) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i + h, h);
        g.stroke();
        g.beginPath();
        g.moveTo(i, h);
        g.lineTo(i + h, 0);
        g.stroke();
      }
      // Decorative lace rosette rings
      g.strokeStyle = 'rgba(248, 245, 238, 0.88)';
      g.lineWidth = 2.4;
      for (let y = 24; y < h - 12; y += 48) {
        for (let x = 24; x < w; x += 48) {
          g.beginPath();
          g.arc(x, y, 10, 0, Math.PI * 2);
          g.stroke();
        }
      }
      // Scalloped hem along bottom edge
      g.fillStyle = 'rgba(248, 245, 238, 0.88)';
      for (let x = 0; x < w; x += 24) {
        g.beginPath();
        g.arc(x + 12, h - 6, 12, 0, Math.PI, false);
        g.fill();
      }
    }, { srgb: true, repeat: [1.5, 2.0] })
  );
}

function getClockDialTex() {
  return cached('vintageClockDial_v1', () =>
    canvasTex(256, 256, (g, w, h) => {
      const cx = w * 0.5;
      const cy = h * 0.5;
      g.fillStyle = '#ddd4c0';
      g.fillRect(0, 0, w, h);

      const gr = g.createRadialGradient(cx, cy, 20, cx, cy, w * 0.48);
      gr.addColorStop(0.0, 'rgba(255,250,238,0.35)');
      gr.addColorStop(0.8, 'rgba(195,180,152,0.12)');
      gr.addColorStop(1.0, 'rgba(80,66,48,0.42)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);

      g.strokeStyle = '#241d17';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(cx, cy, w * 0.42, 0, Math.PI * 2);
      g.stroke();

      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
        const r0 = w * 0.34;
        const r1 = w * 0.40;
        g.lineWidth = i % 3 === 0 ? 5 : 3;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        g.stroke();
      }
      // Hands paused at dusk (~6:15)
      g.lineCap = 'round';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx - 10, cy + 54);
      g.stroke();
      g.lineWidth = 4.5;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + 72, cy + 4);
      g.stroke();
      g.fillStyle = '#241d17';
      g.beginPath();
      g.arc(cx, cy, 7, 0, Math.PI * 2);
      g.fill();
    }, { srgb: true })
  );
}

function getSepiaPhotoTex(variant = 0) {
  return cached(`sepiaPhoto_${variant}`, () =>
    canvasTex(128, 160, (g, w, h) => {
      g.fillStyle = '#cfc1a6';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#5c4b39';
      g.fillRect(10, 10, w - 20, h - 20);
      g.fillStyle = '#b9a788';
      g.fillRect(14, 14, w - 28, h - 28);
      g.fillStyle = '#4e3e2d';
      if (variant === 0) {
        // Farmhouse silhouette
        g.beginPath();
        g.moveTo(28, 92);
        g.lineTo(64, 58);
        g.lineTo(100, 92);
        g.lineTo(100, 128);
        g.lineTo(28, 128);
        g.closePath();
        g.fill();
      } else if (variant === 1) {
        // Two figures standing together
        for (const [fx, fh] of [[48, 36], [78, 30]]) {
          g.beginPath();
          g.arc(fx, 118 - fh, 9, 0, Math.PI * 2);
          g.fill();
          g.fillRect(fx - 10, 128 - fh, 20, fh + 6);
        }
      } else {
        // Barn & windmill silhouette
        g.fillRect(26, 86, 46, 40);
        g.fillRect(88, 56, 8, 70);
      }
      const vign = g.createRadialGradient(w * 0.5, h * 0.5, 16, w * 0.5, h * 0.5, w * 0.65);
      vign.addColorStop(0, 'rgba(0,0,0,0)');
      vign.addColorStop(1, 'rgba(35,24,14,0.38)');
      g.fillStyle = vign;
      g.fillRect(0, 0, w, h);
    }, { srgb: true })
  );
}

// ---------- 1. makeKitchen(opts) ----------
/**
 * Builds the farmhouse kitchen at dusk (interior floor at y = 0.80 to match Part 1 porch deck),
 * including floorboards, round checked-cloth table, chairs, low swaying brass pendant lamp,
 * apron-front sink + window looking out (-X) over the porch rail, back door (+Z) with deadbolt,
 * small square window & lace curtain, rounded fridge, wall clock, framed photos, and coat hook.
 */
export function makeKitchen(opts = {}) {
  const root = new THREE.Group();
  root.name = 'kitchen';

  const floorY = opts.floorY ?? 0.80;
  const roomH = 2.75;
  const ceilingY = floorY + roomH;
  const xL = -2.35;
  const xR = 2.35;
  const zF = -0.30;
  const zB = 3.65;
  const wallT = 0.16;

  // Materials
  const floorMat = new THREE.MeshStandardMaterial({
    map: getFloorboardTex(),
    normalMap: getFloorboardNormal(),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.78,
    vertexColors: true,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: getWallpaperTex(),
    roughness: 0.90,
    vertexColors: true,
  });
  const wainscotMat = new THREE.MeshStandardMaterial({
    map: getBeadboardTex(),
    roughness: 0.84,
    vertexColors: true,
  });
  const trimWoodMat = new THREE.MeshStandardMaterial({
    map: getWoodTexture('#4c3626'),
    roughness: 0.82,
    vertexColors: true,
  });
  const paintTrimMat = new THREE.MeshStandardMaterial({
    color: '#c9c4b4',
    roughness: 0.76,
    vertexColors: true,
  });
  const darkOakMat = new THREE.MeshStandardMaterial({
    map: getWoodTexture('#462b1a'),
    roughness: 0.72,
    vertexColors: true,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#b8903e',
    roughness: 0.34,
    metalness: 0.76,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#bfc4c8',
    roughness: 0.24,
    metalness: 0.82,
  });
  const glassMat = new THREE.MeshBasicMaterial({
    color: '#88a4cc',
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
  });

  // ---- Floor & Ceiling ----
  const roomW = xR - xL;
  const roomD = zB - zF;
  const cx = (xL + xR) * 0.5;
  const cz = (zF + zB) * 0.5;

  const floorGeo = new THREE.BoxGeometry(roomW + 0.2, 0.12, roomD + 0.2, 8, 1, 8);
  bakeVertexAO(floorGeo, (x, _y, z) => {
    const dx = clamp01((roomW * 0.5 - Math.abs(x)) / 0.55);
    const dz = clamp01((roomD * 0.5 - Math.abs(z)) / 0.55);
    return lerp(0.58, 1.0, dx * dz);
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.set(cx, floorY - 0.06, cz);
  floor.receiveShadow = true;
  root.add(floor);

  const ceilingGeo = new THREE.BoxGeometry(roomW + 0.2, 0.12, roomD + 0.2);
  bakeVertexAO(ceilingGeo, () => 0.72);
  const ceiling = new THREE.Mesh(ceilingGeo, new THREE.MeshStandardMaterial({
    color: '#5a5044',
    roughness: 0.92,
    vertexColors: true,
  }));
  ceiling.position.set(cx, ceilingY + 0.06, cz);
  root.add(ceiling);

  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, roomD), darkOakMat);
  beam.position.set(0.58, ceilingY - 0.08, cz);
  bakeVertexAO(beam.geometry, () => 0.80);
  beam.castShadow = true;
  root.add(beam);

  // ---- Wall Segment Helper (wainscoting below y = floorY + 1.05, wallpaper above) ----
  const wainH = 1.05;
  const chairY = floorY + wainH;

  function addWallBlock(x0, x1, y0, y1, z0, z1) {
    const wx = x1 - x0;
    const wy = y1 - y0;
    const wz = z1 - z0;
    if (wx <= 0.005 || wy <= 0.005 || wz <= 0.005) return;

    const lowerTop = Math.min(y1, chairY);
    if (lowerTop > y0 + 0.005) {
      const lh = lowerTop - y0;
      const g = new THREE.BoxGeometry(wx, lh, wz, 2, 2, 2);
      bakeVertexAO(g, (_x, y) => {
        const f = clamp01((y + lh * 0.5) / lh);
        return lerp(0.68, 0.96, f);
      });
      const m = new THREE.Mesh(g, wainscotMat);
      m.position.set((x0 + x1) * 0.5, y0 + lh * 0.5, (z0 + z1) * 0.5);
      m.castShadow = true;
      m.receiveShadow = true;
      root.add(m);
    }

    const upperBot = Math.max(y0, chairY);
    if (y1 > upperBot + 0.005) {
      const uh = y1 - upperBot;
      const g = new THREE.BoxGeometry(wx, uh, wz, 2, 2, 2);
      bakeVertexAO(g, (_x, y) => {
        const fy = clamp01((y + uh * 0.5) / uh);
        return lerp(0.92, 0.66, smooth(clamp01((fy - 0.68) / 0.32)));
      });
      const m = new THREE.Mesh(g, wallMat);
      m.position.set((x0 + x1) * 0.5, upperBot + uh * 0.5, (z0 + z1) * 0.5);
      m.castShadow = true;
      m.receiveShadow = true;
      root.add(m);
    }
  }

  // Front wall (z = zF) & Left-interior wall (x = xL)
  addWallBlock(xL - wallT, xR + wallT, floorY, ceilingY, zF - wallT, zF);
  addWallBlock(xL - wallT, xL, floorY, ceilingY, zF, zB + wallT);

  // Right wall (x = xR) with Sink Window opening: z in [0.68, 2.12], y in [1.82, 2.96]
  const winZ0 = 0.68;
  const winZ1 = 2.12;
  const winY0 = 1.82;
  const winY1 = 2.96;
  addWallBlock(xR, xR + wallT, floorY, ceilingY, zF, winZ0);
  addWallBlock(xR, xR + wallT, floorY, ceilingY, winZ1, zB + wallT);
  addWallBlock(xR, xR + wallT, floorY, winY0, winZ0, winZ1);
  addWallBlock(xR, xR + wallT, winY1, ceilingY, winZ0, winZ1);

  // Back wall (z = zB) with Back Door opening on screen-right (-X): x in [-1.11, -0.21], y in [0.80, 2.88]
  const doorX0 = -1.11;
  const doorX1 = -0.21;
  const doorH = 2.08;
  const doorY1 = floorY + doorH;
  addWallBlock(xL, doorX0, floorY, ceilingY, zB, zB + wallT);
  addWallBlock(doorX1, xR, floorY, ceilingY, zB, zB + wallT);
  addWallBlock(doorX0, doorX1, doorY1, ceilingY, zB, zB + wallT);

  // Chair rail & baseboards along back & sink walls
  const addTrimStrip = (x, y, z, sx, sy, sz) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    bakeVertexAO(g, () => 0.88);
    const m = new THREE.Mesh(g, trimWoodMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    root.add(m);
  };
  addTrimStrip(xR - 0.015, chairY, (zF + zB) * 0.5, 0.03, 0.06, roomD);
  addTrimStrip(xR - 0.015, floorY + 0.06, (zF + zB) * 0.5, 0.03, 0.12, roomD);
  addTrimStrip((xL + doorX0) * 0.5, chairY, zB - 0.015, doorX0 - xL, 0.06, 0.03);
  addTrimStrip((doorX1 + xR) * 0.5, chairY, zB - 0.015, xR - doorX1, 0.06, 0.03);
  addTrimStrip((xL + doorX0) * 0.5, floorY + 0.06, zB - 0.015, doorX0 - xL, 0.12, 0.03);
  addTrimStrip((doorX1 + xR) * 0.5, floorY + 0.06, zB - 0.015, xR - doorX1, 0.12, 0.03);

  // ---- Porch Deck & Rail Outside Sink Kitchen Window (+X) ----
  const porchGroup = new THREE.Group();
  root.add(porchGroup);
  const porchDeckMat = new THREE.MeshStandardMaterial({
    map: getWoodTexture('#5a4b3d'),
    roughness: 0.90,
  });
  const extTrimMat = new THREE.MeshStandardMaterial({
    color: '#c8c4b8',
    roughness: 0.82,
    vertexColors: true,
  });
  const extDeck = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.10, 6.4), porchDeckMat);
  extDeck.position.set(xR + 0.92, floorY - 0.05, 1.40);
  extDeck.receiveShadow = true;
  porchGroup.add(extDeck);

  // Porch rail along x = xR + 1.62 (looking out +X)
  const railX = xR + 1.62;
  const railH = 0.78;
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 6.2), extTrimMat);
  topRail.position.set(railX, floorY + railH, 1.40);
  bakeVertexAO(topRail.geometry, () => 0.95);
  topRail.castShadow = true;
  porchGroup.add(topRail);

  const botRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 6.2), extTrimMat);
  botRail.position.set(railX, floorY + 0.10, 1.40);
  bakeVertexAO(botRail.geometry, () => 0.85);
  porchGroup.add(botRail);

  for (let bz = -1.5; bz <= 4.3; bz += 0.15) {
    const bal = new THREE.Mesh(new THREE.BoxGeometry(0.034, railH - 0.12, 0.034), extTrimMat);
    bal.position.set(railX, floorY + 0.10 + (railH - 0.12) * 0.5, bz);
    bakeVertexAO(bal.geometry, () => 0.88);
    bal.castShadow = true;
    porchGroup.add(bal);
  }
  for (const pz of [-1.45, 0.45, 2.35, 4.25]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.65, 0.12), extTrimMat);
    post.position.set(railX, floorY + 1.325, pz);
    bakeVertexAO(post.geometry, () => 0.92);
    post.castShadow = true;
    porchGroup.add(post);
  }

  // ---- Kitchen Sink & Window Frame (+X Wall, z = 1.40) ----
  const sinkCenterZ = (winZ0 + winZ1) * 0.5;
  const cabMat = new THREE.MeshStandardMaterial({ color: '#6b7062', roughness: 0.84, vertexColors: true });
  const counterTopMat = new THREE.MeshStandardMaterial({ map: getWoodTexture('#5a402c'), roughness: 0.72 });
  const porcMat = new THREE.MeshStandardMaterial({ color: '#d4d0c4', roughness: 0.36 });

  const cabGeo = new THREE.BoxGeometry(0.62, 0.88, 1.72);
  bakeVertexAO(cabGeo, (_x, y) => lerp(0.72, 1.0, clamp01((y + 0.44) / 0.88)));
  const cabinet = new THREE.Mesh(cabGeo, cabMat);
  cabinet.position.set(xR - 0.31, floorY + 0.44, sinkCenterZ);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  root.add(cabinet);

  // Split counter planks around sink basin cutout
  for (const dz of [-0.58, 0.58]) {
    const topPiece = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 0.56), counterTopMat);
    topPiece.position.set(xR - 0.33, floorY + 0.90, sinkCenterZ + dz);
    topPiece.castShadow = true;
    topPiece.receiveShadow = true;
    root.add(topPiece);
  }
  const backStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.62), counterTopMat);
  backStrip.position.set(xR - 0.07, floorY + 0.90, sinkCenterZ);
  root.add(backStrip);

  // Farmhouse apron porcelain sink
  const sinkBasin = new THREE.Group();
  sinkBasin.position.set(xR - 0.36, floorY + 0.84, sinkCenterZ);
  root.add(sinkBasin);
  const sinkBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.62), porcMat);
  sinkBack.position.set(0.23, 0, 0);
  const sinkFront = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.62), porcMat);
  sinkFront.position.set(-0.24, -0.01, 0);
  const sinkBot = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.62), porcMat);
  sinkBot.position.set(0, -0.10, 0);
  for (const sz of [-0.28, 0.28]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.06), porcMat);
    wall.position.set(0, 0, sz);
    sinkBasin.add(wall);
  }
  sinkBasin.add(sinkBack, sinkFront, sinkBot);

  // Gooseneck faucet & twin cross-handles
  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(xR - 0.12, floorY + 0.92, sinkCenterZ),
    new THREE.Vector3(xR - 0.12, floorY + 1.14, sinkCenterZ),
    new THREE.Vector3(xR - 0.22, floorY + 1.20, sinkCenterZ),
    new THREE.Vector3(xR - 0.28, floorY + 1.10, sinkCenterZ),
  ]);
  const faucet = new THREE.Mesh(new THREE.TubeGeometry(faucetCurve, 16, 0.013, 8, false), chromeMat);
  faucet.castShadow = true;
  root.add(faucet);
  for (const hz of [-0.11, 0.11]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.04, 10), chromeMat);
    knob.position.set(xR - 0.12, floorY + 0.94, sinkCenterZ + hz);
    root.add(knob);
  }

  // Window casing, sill, horizontal sash meeting rail (high above horizon line), glass & side curtains
  const winH = winY1 - winY0;
  const winW = winZ1 - winZ0;
  const winMidY = (winY0 + winY1) * 0.5;
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, winW + 0.18), paintTrimMat);
  sill.position.set(xR + 0.04, winY0 - 0.01, sinkCenterZ);
  bakeVertexAO(sill.geometry, () => 0.90);
  root.add(sill);
  const winTopTrim = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.08, winW + 0.18), paintTrimMat);
  winTopTrim.position.set(xR + 0.04, winY1 + 0.03, sinkCenterZ);
  bakeVertexAO(winTopTrim.geometry, () => 0.88);
  root.add(winTopTrim);
  for (const wz of [winZ0 - 0.03, winZ1 + 0.03]) {
    const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.20, winH + 0.06, 0.07), paintTrimMat);
    sideTrim.position.set(xR + 0.04, winMidY, wz);
    bakeVertexAO(sideTrim.geometry, () => 0.88);
    root.add(sideTrim);
  }
  const meetRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, winW), paintTrimMat);
  meetRail.position.set(xR + 0.06, winY0 + 0.72, sinkCenterZ);
  bakeVertexAO(meetRail.geometry, () => 0.90);
  root.add(meetRail);

  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), glassMat);
  winGlass.rotation.y = -Math.PI * 0.5;
  winGlass.position.set(xR + 0.06, winMidY, sinkCenterZ);
  winGlass.userData.skipAO = true;
  root.add(winGlass);

  // Subtle side curtains framing the sink window without obstructing the empty crosses
  const winCurtainMat = new THREE.MeshStandardMaterial({
    color: '#d4cab4',
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  for (const s of [-1, 1]) {
    const curGeo = new THREE.PlaneGeometry(0.22, winH - 0.04, 4, 4);
    const cp = curGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      cp.setZ(i, Math.sin(cp.getX(i) * 32) * 0.015);
    }
    curGeo.computeVertexNormals();
    const cur = new THREE.Mesh(curGeo, winCurtainMat);
    cur.rotation.y = -Math.PI * 0.5;
    cur.position.set(xR - 0.015, winMidY, sinkCenterZ + s * (winW * 0.5 - 0.11));
    root.add(cur);
  }

  // ---- Round Wooden Table with Red-and-White Checked Cloth & Wooden Chairs (Screen-Left +X) ----
  const tableX = 0.58;
  const tableZ = 2.68;
  const tableR = 0.56;
  const tableTopY = floorY + 0.76;

  const tableGroup = new THREE.Group();
  tableGroup.position.set(tableX, floorY, tableZ);
  root.add(tableGroup);

  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(tableR, tableR, 0.045, 36), darkOakMat);
  tableTop.position.y = 0.74;
  bakeVertexAO(tableTop.geometry, () => 0.92);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  tableGroup.add(tableTop);

  // Turned pedestal column & 4 splayed oak feet
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.095, 0.68, 16), darkOakMat);
  ped.position.y = 0.37;
  bakeVertexAO(ped.geometry, (_x, y) => lerp(0.72, 0.90, clamp01((y + 0.34) / 0.68)));
  ped.castShadow = true;
  tableGroup.add(ped);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.38), darkOakMat);
    leg.position.set(Math.sin(a) * 0.18, 0.05, Math.cos(a) * 0.18);
    leg.rotation.y = a;
    leg.rotation.x = 0.12;
    bakeVertexAO(leg.geometry, () => 0.78);
    leg.castShadow = true;
    tableGroup.add(leg);
  }

  // Red-and-white checked tablecloth draping softly over the table rim
  const clothMat = new THREE.MeshStandardMaterial({
    map: getCheckedClothTex(),
    normalMap: getKnitNormalMap(28, [4, 4]),
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughness: 0.88,
    side: THREE.DoubleSide,
    vertexColors: true,
  });
  const clothTop = new THREE.Mesh(new THREE.CircleGeometry(tableR + 0.008, 40), clothMat);
  clothTop.rotation.x = -Math.PI * 0.5;
  clothTop.position.y = 0.764;
  bakeVertexAO(clothTop.geometry, () => 0.98);
  clothTop.receiveShadow = true;
  tableGroup.add(clothTop);

  const skirtGeo = new THREE.CylinderGeometry(tableR + 0.008, tableR + 0.052, 0.175, 48, 5, true);
  const sp = skirtGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i);
    const y = sp.getY(i);
    const z = sp.getZ(i);
    const f = clamp01((0.0875 - y) / 0.175);
    const ang = Math.atan2(z, x);
    const ripple = 1.0 + f * 0.045 * Math.sin(ang * 14);
    sp.setXYZ(i, x * ripple, y, z * ripple);
  }
  skirtGeo.computeVertexNormals();
  bakeVertexAO(skirtGeo, (x, y, z) => {
    const f = clamp01((0.0875 - y) / 0.175);
    const fold = 0.88 + 0.12 * Math.sin(Math.atan2(z, x) * 14);
    return lerp(0.96, 0.74, f) * fold;
  });
  const clothSkirt = new THREE.Mesh(skirtGeo, clothMat);
  clothSkirt.position.y = 0.764 - 0.0875;
  clothSkirt.castShadow = true;
  clothSkirt.receiveShadow = true;
  tableGroup.add(clothSkirt);

  // Small ceramic mug & tin plate on far half of table (clear of Grandpa's right hand)
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.088, 16), porcMat);
  mug.position.set(-0.18, 0.808, 0.18);
  mug.castShadow = true;
  tableGroup.add(mug);

  // Wooden farmhouse spindle chairs
  function makeWoodenChair() {
    const ch = new THREE.Group();
    const seatY = 0.44;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.036, 0.40), darkOakMat);
    seat.position.y = seatY;
    bakeVertexAO(seat.geometry, () => 0.90);
    seat.castShadow = true;
    seat.receiveShadow = true;
    ch.add(seat);

    for (const [lx, lz] of [[-0.17, 0.16], [0.17, 0.16], [-0.17, -0.16], [0.17, -0.16]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.013, seatY, 8), darkOakMat);
      leg.position.set(lx, seatY * 0.5, lz);
      bakeVertexAO(leg.geometry, () => 0.80);
      leg.castShadow = true;
      ch.add(leg);
    }
    // Open spindle backrest kept at mid-back height (0.86) so Grandpa's collar/shoulders stay clear
    const backH = 0.42;
    for (const sx of [-0.17, 0.17]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, backH, 8), darkOakMat);
      post.position.set(sx, seatY + backH * 0.5, -0.175);
      post.rotation.x = -0.10;
      bakeVertexAO(post.geometry, () => 0.88);
      post.castShadow = true;
      ch.add(post);
    }
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.045, 0.03), darkOakMat);
    crest.position.set(0, seatY + backH, -0.195);
    bakeVertexAO(crest.geometry, () => 0.92);
    crest.castShadow = true;
    ch.add(crest);
    for (let si = -1; si <= 1; si++) {
      const spin = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, backH - 0.03, 6), darkOakMat);
      spin.position.set(si * 0.085, seatY + backH * 0.5, -0.185);
      spin.rotation.x = -0.10;
      bakeVertexAO(spin.geometry, () => 0.86);
      ch.add(spin);
    }
    return ch;
  }

  const chairGrandpa = makeWoodenChair();
  chairGrandpa.position.set(0.44, floorY, 2.06);
  chairGrandpa.rotation.y = 0.22;
  root.add(chairGrandpa);

  const chairSide = makeWoodenChair();
  chairSide.position.set(1.18, floorY, 2.86);
  chairSide.rotation.y = -1.32;
  root.add(chairSide);

  const chairFar = makeWoodenChair();
  chairFar.position.set(0.34, floorY, 3.24);
  chairFar.rotation.y = -2.86;
  root.add(chairFar);

  // ---- Low Brass Pendant Lamp Over Table ----
  const lampPivot = new THREE.Group();
  lampPivot.position.set(tableX, ceilingY, tableZ);
  root.add(lampPivot);

  const cordLen = 1.06;
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, cordLen, 8),
    new THREE.MeshStandardMaterial({ color: '#1b1714', roughness: 0.88 })
  );
  cord.position.y = -cordLen * 0.5;
  lampPivot.add(cord);

  const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.04, 16), brassMat);
  canopy.position.y = -0.02;
  lampPivot.add(canopy);

  const lampHeadY = -cordLen;
  const socketCap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.065, 16), brassMat);
  socketCap.position.y = lampHeadY;
  lampPivot.add(socketCap);

  const shadeMat = new THREE.MeshStandardMaterial({
    color: '#b8903e',
    roughness: 0.36,
    metalness: 0.72,
    side: THREE.DoubleSide,
  });
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.13, 28, 1, true), shadeMat);
  shade.position.y = lampHeadY - 0.085;
  shade.castShadow = true;
  lampPivot.add(shade);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fff1d0',
    emissive: '#ffb466',
    emissiveIntensity: 3.0,
    roughness: 0.25,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 12), bulbMat);
  bulb.position.y = lampHeadY - 0.12;
  bulb.castShadow = false;
  lampPivot.add(bulb);

  const lampGlowTex = cached('pendantGlowTex', () =>
    canvasTex(128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(w * 0.5, h * 0.5, 2, w * 0.5, h * 0.5, w * 0.48);
      gr.addColorStop(0.0, 'rgba(255, 232, 185, 0.92)');
      gr.addColorStop(0.28, 'rgba(255, 180, 102, 0.44)');
      gr.addColorStop(0.65, 'rgba(235, 136, 56, 0.12)');
      gr.addColorStop(1.0, 'rgba(200, 100, 30, 0.0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }, { srgb: true })
  );
  const lampGlowMat = new THREE.MeshBasicMaterial({
    map: lampGlowTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const lampGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), lampGlowMat);
  lampGlow.position.set(0, lampHeadY - 0.13, 0.0);
  lampGlow.userData.skipAO = true;
  lampPivot.add(lampGlow);

  // Warm key PointLight (#ffb466) with soft shadows just below shade mouth
  const lampLight = new THREE.PointLight('#ffb466', 4.6, 9.5, 1.35);
  lampLight.position.set(0, lampHeadY - 0.16, 0);
  lampLight.castShadow = true;
  lampLight.shadow.mapSize.set(1024, 1024);
  lampLight.shadow.bias = -0.0008;
  lampLight.shadow.normalBias = 0.022;
  lampLight.shadow.radius = 4.0;
  lampLight.shadow.camera.near = 0.12;
  lampLight.shadow.camera.far = 9.0;
  lampPivot.add(lampLight);

  // Subtle tablecloth warm bounce (no shadows)
  const lampBounce = new THREE.PointLight('#ffa050', 0.58, 5.2, 1.5);
  lampBounce.position.set(tableX, tableTopY + 0.18, tableZ);
  lampBounce.castShadow = false;
  root.add(lampBounce);

  // ---- Window Cool Blue Fill (#5a6f9a) ----
  const windowFill = new THREE.SpotLight('#5a6f9a', 3.4, 11.0, Math.PI * 0.36, 0.78, 1.1);
  windowFill.position.set(xR + 0.45, floorY + 1.65, sinkCenterZ);
  windowFill.target.position.set(-0.55, floorY + 0.65, 2.55);
  windowFill.castShadow = true;
  windowFill.shadow.mapSize.set(1024, 1024);
  windowFill.shadow.bias = -0.0006;
  windowFill.shadow.radius = 4.0;
  root.add(windowFill, windowFill.target);

  const windowAmbientFill = new THREE.PointLight('#5a6f9a', 0.85, 8.5, 1.25);
  windowAmbientFill.position.set(xR - 0.42, floorY + 1.48, sinkCenterZ);
  windowAmbientFill.castShadow = false;
  root.add(windowAmbientFill);

  // ---- Back Door (z = zB, x in [-1.11, -0.21]) with Deadbolt, Small Square Window & Lace Curtain ----
  const doorMidX = (doorX0 + doorX1) * 0.5; // -0.66
  const doorW = doorX1 - doorX0; // 0.90
  const doorMat = new THREE.MeshStandardMaterial({
    color: '#6b6559',
    normalMap: getKnitNormalMap(10, [1, 1]),
    normalScale: new THREE.Vector2(0.06, 0.06),
    roughness: 0.82,
    vertexColors: true,
  });

  // Outer door frame casing
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.08, doorH + 0.06, 0.14), paintTrimMat);
  jambL.position.set(doorX0 - 0.02, floorY + doorH * 0.5, zB + 0.02);
  const jambR = jambL.clone();
  jambR.position.x = doorX1 + 0.02;
  const headCas = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.16, 0.09, 0.15), paintTrimMat);
  headCas.position.set(doorMidX, doorY1 + 0.03, zB + 0.02);
  bakeVertexAO(jambL.geometry, () => 0.90);
  bakeVertexAO(headCas.geometry, () => 0.90);
  root.add(jambL, jambR, headCas);

  // Door leaf hinged on left jamb (x = doorX0 = -1.11, screen-right)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(doorX0, floorY, zB + 0.04);
  root.add(doorPivot);

  const doorLeaf = new THREE.Group();
  doorLeaf.position.set(doorW * 0.5, 0, 0);
  doorPivot.add(doorLeaf);

  // Real square window cutout in upper door: local x in [-0.21, +0.21], y in [1.22, 1.66] (world y = [2.02, 2.46])
  const dWinHalfW = 0.21;
  const dWinY0 = 1.22;
  const dWinY1 = 1.66;
  const dThick = 0.055;
  const addDoorSlab = (lx0, lx1, ly0, ly1) => {
    const sw = lx1 - lx0;
    const sh = ly1 - ly0;
    const g = new THREE.BoxGeometry(sw, sh, dThick);
    bakeVertexAO(g, (_x, y) => lerp(0.82, 0.96, clamp01((y + sh * 0.5) / sh)));
    const m = new THREE.Mesh(g, doorMat);
    m.position.set((lx0 + lx1) * 0.5, (ly0 + ly1) * 0.5, 0);
    m.castShadow = true;
    m.receiveShadow = true;
    doorLeaf.add(m);
  };
  addDoorSlab(-doorW * 0.5, doorW * 0.5, 0, dWinY0);
  addDoorSlab(-doorW * 0.5, doorW * 0.5, dWinY1, doorH);
  addDoorSlab(-doorW * 0.5, -dWinHalfW, dWinY0, dWinY1);
  addDoorSlab(dWinHalfW, doorW * 0.5, dWinY0, dWinY1);

  // Subtle recessed lower door panels + window sash frame
  const panelInset = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.016), paintTrimMat);
  panelInset.position.set(0, 0.52, -0.028);
  bakeVertexAO(panelInset.geometry, () => 0.84);
  doorLeaf.add(panelInset);

  const dWinMidY = (dWinY0 + dWinY1) * 0.5;
  const dWinH = dWinY1 - dWinY0;
  for (const sx of [-dWinHalfW, dWinHalfW]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.036, dWinH + 0.04, 0.072), paintTrimMat);
    bar.position.set(sx, dWinMidY, 0);
    bakeVertexAO(bar.geometry, () => 0.90);
    doorLeaf.add(bar);
  }
  for (const sy of [dWinY0, dWinY1]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(dWinHalfW * 2 + 0.04, 0.036, 0.072), paintTrimMat);
    bar.position.set(0, sy, 0);
    bakeVertexAO(bar.geometry, () => 0.90);
    doorLeaf.add(bar);
  }

  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(dWinHalfW * 2, dWinH), glassMat);
  doorGlass.rotation.y = Math.PI;
  doorGlass.position.set(0, dWinMidY, 0.0);
  doorGlass.userData.skipAO = true;
  doorLeaf.add(doorGlass);

  // Lace curtain over the little square window (two soft gathered lace panels parted slightly in center)
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.50, 8), brassMat);
  rod.rotation.z = Math.PI * 0.5;
  rod.position.set(0, dWinY1 + 0.035, -0.045);
  doorLeaf.add(rod);

  const laceMat = new THREE.MeshStandardMaterial({
    map: getLaceCurtainTex(),
    transparent: true,
    alphaTest: 0.16,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const curtainL = new THREE.Mesh(new THREE.PlaneGeometry(0.13, dWinH + 0.06, 4, 4), laceMat);
  curtainL.rotation.y = Math.PI;
  curtainL.position.set(-0.175, dWinMidY, -0.048);
  const curtainR = curtainL.clone();
  curtainR.position.set(0.175, dWinMidY, -0.048);
  doorLeaf.add(curtainL, curtainR);

  // Brass doorknob & deadbolt on the inner latch edge of door (local x = +0.34 -> world x = -0.32)
  const lockX = 0.34;
  const knobPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.012, 16), brassMat);
  knobPlate.rotation.x = Math.PI * 0.5;
  knobPlate.position.set(lockX, 0.92, -0.032);
  doorLeaf.add(knobPlate);
  const knobStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.04, 12), brassMat);
  knobStem.rotation.x = Math.PI * 0.5;
  knobStem.position.set(lockX, 0.92, -0.052);
  doorLeaf.add(knobStem);
  const knobBall = new THREE.Mesh(new THREE.SphereGeometry(0.029, 16, 12), brassMat);
  knobBall.scale.set(1.0, 1.0, 0.72);
  knobBall.position.set(lockX, 0.92, -0.074);
  doorLeaf.add(knobBall);

  // Deadbolt plate + rotating thumb-turn bar (y_local = 1.06 -> world y = 1.86)
  const boltPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.014, 18), brassMat);
  boltPlate.rotation.x = Math.PI * 0.5;
  boltPlate.position.set(lockX, 1.06, -0.032);
  doorLeaf.add(boltPlate);

  const deadboltPivot = new THREE.Group();
  deadboltPivot.position.set(lockX, 1.06, -0.048);
  doorLeaf.add(deadboltPivot);

  const boltNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.024, 12), brassMat);
  boltNeck.rotation.x = Math.PI * 0.5;
  deadboltPivot.add(boltNeck);

  const boltThumb = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.016, 0.018), brassMat);
  boltThumb.position.set(0, 0, -0.014);
  boltThumb.castShadow = true;
  deadboltPivot.add(boltThumb);

  // Exterior back stoop & cold-blue dusk exterior lighting behind the back door
  const extStoop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.8), porchDeckMat);
  extStoop.position.set(doorMidX, floorY - 0.16, zB + 0.95);
  extStoop.receiveShadow = true;
  root.add(extStoop);

  const doorBackdropMat = new THREE.MeshBasicMaterial({ color: '#142034', fog: false });
  const doorBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 4.5), doorBackdropMat);
  doorBackdrop.rotation.y = Math.PI;
  doorBackdrop.position.set(doorMidX, floorY + 1.55, zB + 2.15);
  doorBackdrop.userData.skipAO = true;
  root.add(doorBackdrop);

  // Focused cold-blue light angled from just outside the window pane onto Grandpa Outside's face (under cap brim)
  const doorOutsideLight = new THREE.SpotLight('#749be0', 0.0, 2.8, Math.PI * 0.38, 0.65, 1.0);
  doorOutsideLight.position.set(doorMidX + 0.16, floorY + 1.36, zB + 0.08);
  doorOutsideLight.target.position.set(doorMidX, floorY + 1.46, zB + 0.40);
  doorOutsideLight.castShadow = false;
  root.add(doorOutsideLight, doorOutsideLight.target);

  const doorSpillLight = new THREE.SpotLight('#5a7bb8', 0.0, 5.2, Math.PI * 0.28, 0.78, 1.2);
  doorSpillLight.position.set(doorMidX, floorY + 1.48, zB + 0.32);
  doorSpillLight.target.position.set(-0.28, floorY + 0.85, 1.65);
  doorSpillLight.castShadow = false;
  root.add(doorSpillLight, doorSpillLight.target);

  // ---- Old Rounded Fridge (Back-Left Corner +X) ----
  const fridge = new THREE.Group();
  fridge.position.set(1.90, floorY, 3.16);
  fridge.rotation.y = -0.28;
  root.add(fridge);

  const fridgeMat = new THREE.MeshStandardMaterial({
    color: '#c9c6b4',
    roughness: 0.48,
    metalness: 0.08,
    vertexColors: true,
  });
  const fBodyGeo = new THREE.BoxGeometry(0.74, 1.52, 0.66, 6, 8, 6);
  const fp = fBodyGeo.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    let x = fp.getX(i);
    let y = fp.getY(i);
    let z = fp.getZ(i);
    // Soft retro rounded corners & slight domed top
    const nx = x / 0.37;
    const nz = z / 0.33;
    const ny = y / 0.76;
    if (ny > 0.72) {
      const dome = Math.cos(clamp01(Math.hypot(nx * 0.7, nz * 0.7)) * Math.PI * 0.5);
      y += dome * 0.045 * smooth(clamp01((ny - 0.72) / 0.28));
    }
    const cornerPull = Math.max(0, Math.abs(nx) - 0.75) * Math.max(0, Math.abs(nz) - 0.75);
    x -= Math.sign(x) * cornerPull * 0.35;
    z -= Math.sign(z) * cornerPull * 0.35;
    fp.setXYZ(i, x, y, z);
  }
  fBodyGeo.computeVertexNormals();
  bakeVertexAO(fBodyGeo, (_x, y) => lerp(0.68, 1.0, smooth(clamp01((y + 0.76) / 0.35))));
  const fBody = new THREE.Mesh(fBodyGeo, fridgeMat);
  fBody.position.y = 0.78;
  fBody.castShadow = true;
  fBody.receiveShadow = true;
  fridge.add(fBody);

  const fSeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.73, 0.012, 0.02),
    new THREE.MeshStandardMaterial({ color: '#4c4b46', roughness: 0.7 })
  );
  fSeam.position.set(0, 1.12, 0.332);
  fridge.add(fSeam);

  const fHandle = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.22, 6, 10), chromeMat);
  fHandle.position.set(0.24, 0.96, 0.355);
  fridge.add(fHandle);

  // ---- Wall Clock, Framed Photos & Coat Hook ----
  const clock = new THREE.Group();
  clock.position.set(0.18, floorY + 1.88, zB - 0.03);
  root.add(clock);
  const clockRimGeo = new THREE.CylinderGeometry(0.168, 0.172, 0.045, 24);
  bakeVertexAO(clockRimGeo, () => 0.88);
  const clockRim = new THREE.Mesh(clockRimGeo, darkOakMat);
  clockRim.rotation.x = Math.PI * 0.5;
  clock.add(clockRim);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.144, 24),
    new THREE.MeshStandardMaterial({ map: getClockDialTex(), roughness: 0.55 })
  );
  clockFace.rotation.y = Math.PI;
  clockFace.position.z = -0.024;
  clock.add(clockFace);

  // Framed family photos
  function addPhotoFrame(px, py, pz, rotY, wFrame, hFrame, variant) {
    const fg = new THREE.Group();
    fg.position.set(px, py, pz);
    fg.rotation.y = rotY;
    const frameGeo = new THREE.BoxGeometry(wFrame, hFrame, 0.025);
    bakeVertexAO(frameGeo, () => 0.88);
    const frame = new THREE.Mesh(frameGeo, darkOakMat);
    frame.castShadow = true;
    fg.add(frame);
    const pic = new THREE.Mesh(
      new THREE.PlaneGeometry(wFrame - 0.045, hFrame - 0.045),
      new THREE.MeshStandardMaterial({ map: getSepiaPhotoTex(variant), roughness: 0.72 })
    );
    pic.position.z = 0.014;
    fg.add(pic);
    root.add(fg);
  }
  addPhotoFrame(1.26, floorY + 1.62, zB - 0.02, Math.PI, 0.24, 0.30, 0);
  addPhotoFrame(0.96, floorY + 1.46, zB - 0.02, Math.PI, 0.20, 0.24, 1);
  addPhotoFrame(xR - 0.02, floorY + 1.56, 2.66, -Math.PI * 0.5, 0.24, 0.28, 2);

  // Coat hook rail beside the back door (with Grandpa's olive cap noticeably missing from the empty hook)
  const hookGroup = new THREE.Group();
  hookGroup.position.set(-1.48, floorY + 1.38, zB - 0.025);
  root.add(hookGroup);
  const pegRailGeo = new THREE.BoxGeometry(0.46, 0.08, 0.026);
  bakeVertexAO(pegRailGeo, () => 0.88);
  const pegRail = new THREE.Mesh(pegRailGeo, darkOakMat);
  hookGroup.add(pegRail);
  for (const hx of [-0.15, 0.0, 0.15]) {
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.010, 0.05, 8), brassMat);
    peg.rotation.x = Math.PI * 0.5;
    peg.position.set(hx, 0, -0.026);
    hookGroup.add(peg);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), brassMat);
    tip.position.set(hx, 0.008, -0.048);
    hookGroup.add(tip);
  }
  // Old hanging work scarf/coat on the left hook; right hook stays noticeably empty
  const scarfMat = new THREE.MeshStandardMaterial({ color: '#4c3e32', roughness: 0.90 });
  const hangingCoat = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.54, 10), scarfMat);
  hangingCoat.position.set(-0.15, -0.28, -0.04);
  hangingCoat.scale.set(0.85, 1.0, 0.45);
  hookGroup.add(hangingCoat);

  // ---- Controls ----
  function setLampSway(rx = 0, rz = 0) {
    lampPivot.rotation.set(rx, 0, rz);
  }

  function setLampPower(k = 1.0) {
    lampLight.intensity = 4.6 * k;
    lampBounce.intensity = 0.58 * k;
    bulbMat.emissiveIntensity = 3.0 * k;
    lampGlowMat.opacity = 0.55 * clamp01(k);
  }

  function setDoorKnock(shudderRad = 0, boltRattleRad = 0) {
    doorPivot.rotation.y = shudderRad;
    doorLeaf.position.z = Math.abs(shudderRad) * 0.25;
    deadboltPivot.rotation.y = boltRattleRad;
  }

  function setDeadbolt(angleRad = Math.PI * 0.5) {
    deadboltPivot.rotation.z = angleRad;
  }

  function setDoorWindowBlue(intensity = 0.0) {
    doorOutsideLight.intensity = intensity * 3.8;
    doorSpillLight.intensity = intensity * 1.8;
    if (intensity <= 0.01) {
      doorBackdropMat.color.set('#080b10');
    } else {
      doorBackdropMat.color.set('#142034').lerp(new THREE.Color('#345282'), clamp01(intensity * 0.65));
    }
  }

  return {
    root,
    floorY,
    tablePos: new THREE.Vector3(tableX, tableTopY, tableZ),
    doorCenterPos: new THREE.Vector3(doorMidX, floorY + 1.44, zB),
    lampLight,
    windowFill,
    setLampSway,
    setLampPower,
    setDoorKnock,
    setDeadbolt,
    setDoorWindowBlue,
  };
}

// ---------- 2. makeDuskSky() ----------
/**
 * Blue dusk sky dome with a dark slate-blue zenith/mid-sky and a narrow dying red
 * sunset strip along the -Z horizon (rotated to -X in exteriorRoot).
 */
export function makeDuskSky() {
  const skyGroup = new THREE.Group();
  skyGroup.name = 'duskSky';

  const skyTex = cached('duskSkyRedStrip_v2', () =>
    canvasTex(2048, 1024, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0.00, '#0b1424');
      grad.addColorStop(0.28, '#15243e');
      grad.addColorStop(0.41, '#263b5e');
      grad.addColorStop(0.460, '#3e4b68');
      grad.addColorStop(0.478, '#7e3632');
      grad.addColorStop(0.496, '#c2482c');
      grad.addColorStop(0.506, '#a43828');
      grad.addColorStop(0.518, '#4f2c34');
      grad.addColorStop(0.555, '#1e2a3c');
      grad.addColorStop(1.00, '#121824');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);

      // Soft warm setting sun glow right on the horizon (u = 0.75 => -Z), no hard point or ellipses
      const outerGlow = g.createRadialGradient(w * 0.75, h * 0.500, 12, w * 0.75, h * 0.500, w * 0.22);
      outerGlow.addColorStop(0.0, 'rgba(242, 134, 68, 0.72)');
      outerGlow.addColorStop(0.22, 'rgba(222, 90, 46, 0.58)');
      outerGlow.addColorStop(0.50, 'rgba(168, 56, 36, 0.28)');
      outerGlow.addColorStop(0.82, 'rgba(80, 44, 68, 0.08)');
      outerGlow.addColorStop(1.0, 'rgba(28, 38, 60, 0.0)');
      g.fillStyle = outerGlow;
      g.fillRect(0, 0, w, h);

      const sunHorizon = g.createRadialGradient(w * 0.75, h * 0.498, 4, w * 0.75, h * 0.498, w * 0.055);
      sunHorizon.addColorStop(0.0, 'rgba(255, 192, 118, 0.58)');
      sunHorizon.addColorStop(0.45, 'rgba(244, 136, 68, 0.30)');
      sunHorizon.addColorStop(1.0, 'rgba(220, 92, 46, 0.0)');
      g.fillStyle = sunHorizon;
      g.fillRect(0, 0, w, h);
    }, { srgb: true })
  );

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2000, 40, 24),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  dome.userData.skipAO = true;
  skyGroup.add(dome);
  return skyGroup;
}

// ---------- 3. makeEmptyScarecrowPost(opts) ----------
function getEmptyPostBurlapTex() {
  return cached('emptyPostBurlapTex_v1', () =>
    canvasTex(128, 128, (g, w, h) => {
      const rng = createRng(613);
      g.fillStyle = '#9f8256';
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 5) {
        g.fillStyle = (y / 5) % 2 === 0 ? 'rgba(36,24,14,0.24)' : 'rgba(220,198,158,0.14)';
        g.fillRect(0, y, w, 2);
      }
      for (let x = 0; x < w; x += 5) {
        g.fillStyle = (x / 5) % 2 === 0 ? 'rgba(36,24,14,0.24)' : 'rgba(220,198,158,0.14)';
        g.fillRect(x, 0, 2, h);
      }
      for (let i = 0; i < 240; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(58,42,24,0.22)' : 'rgba(224,204,166,0.18)';
        g.fillRect(rng() * w, rng() * h, 2 + rng() * 4, 1.5);
      }
    }, { srgb: true, repeat: [1.5, 1.5] })
  );
}

/**
 * Weathered wooden cross post with NO scarecrow on it, plus bits of torn burlap
 * and hanging straw clinging to the empty crossbar.
 */
export function makeEmptyScarecrowPost(opts = {}) {
  const seed = opts.seed ?? 101;
  const rng = createRng(seed);
  const root = new THREE.Group();
  root.name = 'emptyScarecrowPost';

  const woodMat = new THREE.MeshStandardMaterial({
    map: getWoodTexture('#463628'),
    roughness: 0.92,
  });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#7e6a48', roughness: 0.92 });
  const burlapMat = new THREE.MeshStandardMaterial({
    map: getEmptyPostBurlapTex(),
    roughness: 0.94,
    side: THREE.DoubleSide,
    vertexColors: true,
  });
  const strawMat = new THREE.MeshStandardMaterial({
    color: '#d8b664',
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  const darkStrawMat = new THREE.MeshStandardMaterial({
    color: '#b49042',
    roughness: 0.88,
    side: THREE.DoubleSide,
  });

  const postGroup = new THREE.Group();
  postGroup.rotation.z = (rng() - 0.5) * 0.05;
  postGroup.rotation.x = (rng() - 0.5) * 0.04;
  root.add(postGroup);

  const postLift = opts.postLift ?? 0.25;
  const postH = 2.48 + postLift;
  const barY = 1.98 + postLift;
  const barLen = 1.12;

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, postH, 8), woodMat);
  post.position.y = postH * 0.5;
  post.castShadow = true;
  post.receiveShadow = true;
  postGroup.add(post);

  const barGroup = new THREE.Group();
  barGroup.position.set(0, barY, 0);
  barGroup.rotation.y = (rng() - 0.5) * 0.14;
  postGroup.add(barGroup);

  const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.044, barLen, 8), woodMat);
  crossBar.rotation.z = Math.PI * 0.5;
  crossBar.castShadow = true;
  barGroup.add(crossBar);

  // Twine lashing around the cross intersection + loose dangling twine end
  const lash = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.014, 6, 12), ropeMat);
  lash.rotation.x = Math.PI * 0.4;
  lash.rotation.y = 0.6;
  barGroup.add(lash);

  const dangleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03, -0.02, 0.04),
    new THREE.Vector3(0.06, -0.14, 0.05),
    new THREE.Vector3(0.04, -0.26, 0.03),
  ]);
  barGroup.add(new THREE.Mesh(new THREE.TubeGeometry(dangleCurve, 8, 0.008, 6, false), ropeMat));

  // Torn scraps of burlap hanging from the crossbar
  function makeTornBurlapScrap(wScrap, hScrap, scrapSeed) {
    const sRng = createRng(scrapSeed);
    const geo = new THREE.PlaneGeometry(wScrap, hScrap, 5, 6);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      const f = clamp01((hScrap * 0.5 - y) / hScrap); // 0 at top wrap, 1 at torn bottom
      // Wrap slightly over crossbar at top, flutter softly down, jagged torn hem
      const jag = f > 0.72 ? (sRng() - 0.5) * 0.09 * f : 0;
      const taper = 1.0 - f * 0.28 + Math.sin(f * 7.0 + scrapSeed) * 0.08;
      x *= taper;
      const z = (1.0 - f) * 0.045 * Math.cos((y / hScrap) * Math.PI) + Math.sin(f * 5.0 + x * 12.0) * 0.026 * f;
      pos.setXYZ(i, x, y - jag, z);
    }
    geo.computeVertexNormals();
    bakeVertexAO(geo, (_x, y) => lerp(0.78, 0.96, clamp01((y + hScrap * 0.5) / hScrap)));
    const m = new THREE.Mesh(geo, burlapMat);
    m.position.y = -hScrap * 0.45;
    m.castShadow = true;
    return m;
  }

  const scrapOffsets = [
    [-0.36 + (rng() - 0.5) * 0.08, 0.19, 0.36],
    [0.06 + (rng() - 0.5) * 0.06, 0.15, 0.28],
    [0.37 + (rng() - 0.5) * 0.08, 0.21, 0.40],
  ];
  scrapOffsets.forEach(([sx, sw, sh], idx) => {
    const scrapHolder = new THREE.Group();
    scrapHolder.position.set(sx, 0.02, 0.01);
    scrapHolder.rotation.z = (rng() - 0.5) * 0.18;
    scrapHolder.rotation.x = 0.08 + (rng() - 0.5) * 0.12;
    scrapHolder.add(makeTornBurlapScrap(sw, sh, seed + idx * 31));
    barGroup.add(scrapHolder);
  });

  // Bits of dry golden straw caught in the lashing and hanging under the torn burlap
  function addHangingStrawBundle(bx, by, bz, count, lenMin, lenMax, bSeed) {
    const bRng = createRng(bSeed);
    const g = new THREE.Group();
    g.position.set(bx, by, bz);
    for (let i = 0; i < count; i++) {
      const len = lerp(lenMin, lenMax, bRng());
      const stalk = new THREE.Mesh(
        new THREE.ConeGeometry(0.008 + bRng() * 0.004, len, 4),
        i % 3 === 0 ? darkStrawMat : strawMat
      );
      // Point downward (-Y) with frayed wind-blown splay
      stalk.position.set((bRng() - 0.5) * 0.06, -len * 0.45, (bRng() - 0.5) * 0.05);
      stalk.rotation.set(Math.PI + (bRng() - 0.5) * 0.48, bRng() * Math.PI, (bRng() - 0.5) * 0.56);
      stalk.castShadow = true;
      g.add(stalk);
    }
    barGroup.add(g);
  }

  addHangingStrawBundle(-0.36, -0.02, 0.01, 12, 0.20, 0.36, seed + 51);
  addHangingStrawBundle(0.02, -0.01, 0.02, 14, 0.18, 0.34, seed + 67);
  addHangingStrawBundle(0.37, -0.02, 0.01, 12, 0.20, 0.36, seed + 83);

  return { root };
}

// ---------- 4. attachGrandpaStraw(grandpa) ----------
/**
 * Attaches dry golden straw stalks inside Grandpa Inside's back shirt collar and
 * right flannel shirt cuff, hidden in Shots 1-11 and revealed from Shot 12 on.
 */
export function attachGrandpaStraw(grandpa) {
  const strawMat = new THREE.MeshStandardMaterial({
    color: '#dec06e',
    roughness: 0.84,
    side: THREE.DoubleSide,
  });
  const darkStrawMat = new THREE.MeshStandardMaterial({
    color: '#bfa04e',
    roughness: 0.86,
    side: THREE.DoubleSide,
  });

  function buildTuft(count, spreadR, lenMin, lenMax, dirVec, seed) {
    const rng = createRng(seed);
    const g = new THREE.Group();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirVec.clone().normalize());
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      const r = spreadR * (0.25 + rng() * 0.75);
      const len = lerp(lenMin, lenMax, rng());
      const stalk = new THREE.Mesh(
        new THREE.ConeGeometry(0.0042 + rng() * 0.0020, len, 4),
        i % 3 === 0 ? darkStrawMat : strawMat
      );
      stalk.position.set(Math.cos(a) * r, len * 0.45, Math.sin(a) * r);
      stalk.rotation.set((rng() - 0.5) * 0.58, a, (rng() - 0.5) * 0.58);
      stalk.castShadow = true;
      g.add(stalk);
    }
    g.quaternion.copy(quat);
    return g;
  }

  // Collar straw poking out of the back of his flannel collar (-Z toward camera)
  const collarStraw = new THREE.Group();
  collarStraw.position.set(0.015, 0.556, -0.042);
  collarStraw.add(buildTuft(20, 0.036, 0.060, 0.115, new THREE.Vector3(0.18, 0.78, -0.58), 901));
  grandpa.torso.add(collarStraw);

  // Cuff straw sticking out of his right flannel shirt cuff along wrist/back of hand
  const cuffStraw = new THREE.Group();
  cuffStraw.position.set(0.0, -0.228, 0.018);
  cuffStraw.add(buildTuft(16, 0.032, 0.055, 0.105, new THREE.Vector3(0.05, -0.94, 0.34), 902));
  grandpa.forearmR.add(cuffStraw);

  function setStrawVisible(vis) {
    collarStraw.visible = vis;
    cuffStraw.visible = vis;
  }
  setStrawVisible(false);

  return { collarStraw, cuffStraw, setStrawVisible };
}

function getNapeHairTex() {
  return cached('grandpaNapeHairTex_v1', () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(743);
      g.fillStyle = '#cfccc3';
      g.fillRect(0, 0, w, h);

      // Fine vertical white-grey hair strands flowing from under cap band to nape
      for (let i = 0; i < 640; i++) {
        const x = rng() * w;
        const y0 = rng() * h * 0.85;
        const len = 24 + rng() * 68;
        const sway = (rng() - 0.5) * 4.5;
        const tone = rng();
        if (tone > 0.62) g.strokeStyle = 'rgba(244, 242, 236, 0.36)';
        else if (tone > 0.25) g.strokeStyle = 'rgba(176, 173, 166, 0.32)';
        else g.strokeStyle = 'rgba(116, 113, 108, 0.28)';
        g.lineWidth = 0.8 + rng() * 1.1;
        g.beginPath();
        g.moveTo(x, y0);
        g.quadraticCurveTo(x + sway * 0.6, y0 + len * 0.5, x + sway, y0 + len);
        g.stroke();
      }

      // Soft shadow tucked under the cap rim at top
      const topShade = g.createLinearGradient(0, 0, 0, h * 0.24);
      topShade.addColorStop(0.0, 'rgba(54, 52, 48, 0.42)');
      topShade.addColorStop(1.0, 'rgba(54, 52, 48, 0.0)');
      g.fillStyle = topShade;
      g.fillRect(0, 0, w, h * 0.24);

      // Soft tapered grey-shadow edge at the lower nape hairline
      const botShade = g.createLinearGradient(0, h * 0.78, 0, h);
      botShade.addColorStop(0.0, 'rgba(96, 86, 76, 0.0)');
      botShade.addColorStop(1.0, 'rgba(96, 86, 76, 0.34)');
      g.fillStyle = botShade;
      g.fillRect(0, h * 0.78, w, h * 0.22);
    }, { srgb: true })
  );
}

function getNapeHairNormalMap() {
  return cached('grandpaNapeHairNormal_v1', () =>
    canvasTex(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const v = y / h;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const wave1 = Math.sin(u * Math.PI * 2 * 56 + Math.sin(v * Math.PI * 3.0) * 1.1);
          const wave2 = Math.sin(u * Math.PI * 2 * 112 + v * 5.0) * 0.45;
          const nx = Math.max(-0.85, Math.min(0.85, wave1 * 0.45 + wave2 * 0.25));
          const ny = Math.sin(v * Math.PI * 16 + u * 8.0) * 0.05;
          const i = (y * w + x) * 4;
          img.data[i] = Math.round(128 + 127 * nx);
          img.data[i + 1] = Math.round(128 + 127 * ny);
          img.data[i + 2] = 244;
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false })
  );
}

/**
 * Attaches short, thin, soft white-grey hair as one smooth curved shell hugging
 * the back of Grandpa's skull and nape just below the olive cap band (< 1 cm proud).
 */
export function attachGrandpaNapeHair(grandpa) {
  // Hide the fat capsule side wisps from makeGrandpa so nothing sticks out > 1 cm
  for (const child of grandpa.head.children) {
    if (
      child.isMesh &&
      child.geometry?.type === 'CapsuleGeometry' &&
      child.position.z < -0.02 &&
      Math.abs(child.position.x) > 0.10
    ) {
      child.visible = false;
    }
  }

  const hairMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getNapeHairTex(),
    normalMap: getNapeHairNormalMap(),
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.76,
    vertexColors: true,
  });
  const napeGroup = new THREE.Group();
  napeGroup.name = 'grandpaNapeHair';
  grandpa.head.add(napeGroup);

  // Match headMesh ellipsoid in makeGrandpa: center (0, 0.168, 0.010)
  const cx = 0.0;
  const cy = 0.168;
  const cz = 0.010;
  const headR = 0.146;
  const rx = headR * 0.96;
  const ry = headR * 1.12;
  const rz = headR * 0.98;

  const nu = 52;
  const nv = 16;
  const maxAng = 1.24; // sweeps cleanly behind the ears without overlapping them
  const stride = nu + 1;

  const pos = [];
  const uv = [];
  const cols = [];
  const idx = [];

  for (let iv = 0; iv <= nv; iv++) {
    const v = iv / nv;
    for (let iu = 0; iu <= nu; iu++) {
      const u = (iu / nu) * 2 - 1;
      const ang = u * maxAng;

      // Top edge tucks slightly inside the rear cap rim; bottom edge hugs the nape
      const yTop = 0.230 - 0.0155 * Math.cos(ang);
      const yBot = lerp(0.130, 0.152, smooth(Math.abs(u)))
        + 0.0025 * Math.sin(u * Math.PI * 5.0) * (1.0 - u * u);
      const y = lerp(yTop, yBot, v);
      const dy = y - cy;
      const k = Math.sqrt(Math.max(0.02, 1.0 - (dy * dy) / (ry * ry)));

      const sx = cx + rx * k * Math.sin(ang);
      const sz = cz - rz * k * Math.cos(ang);

      let nx = sx / (rx * rx);
      let ny = dy / (ry * ry);
      let nz = (sz - cz) / (rz * rz);
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;

      // Hugs skull within 4.5-6.9 mm and tapers flush into skull at nape and behind ears
      const edgeMask = smooth(clamp01((1.0 - Math.abs(u)) / 0.22)) * smooth(clamp01((1.0 - v) / 0.30));
      const topMask = lerp(0.72, 1.0, smooth(clamp01(v / 0.22)));
      const strandRipple = 0.0007 * Math.sin(u * 28.0 + v * 1.4) * (1.0 - Math.abs(u)) * Math.sin(v * Math.PI);
      const offset = lerp(-0.0018, 0.0062 * topMask, edgeMask) + strandRipple * edgeMask;

      pos.push(sx + nx * offset, y + ny * offset, sz + nz * offset);
      uv.push(iu / nu, 1.0 - v);

      const topAo = lerp(0.70, 1.0, smooth(clamp01(v / 0.28)));
      const botAo = lerp(0.84, 1.0, smooth(clamp01((1.0 - v) / 0.25)));
      const sideAo = lerp(0.82, 1.0, smooth(clamp01((1.0 - Math.abs(u)) / 0.25)));
      const ao = topAo * botAo * sideAo;
      cols.push(ao, ao, ao);
    }
  }

  for (let iv = 0; iv < nv; iv++) {
    for (let iu = 0; iu < nu; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }

  const shellGeo = new THREE.BufferGeometry();
  shellGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  shellGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shellGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  shellGeo.setIndex(idx);
  shellGeo.computeVertexNormals();

  const hairShell = new THREE.Mesh(shellGeo, hairMat);
  hairShell.castShadow = true;
  hairShell.receiveShadow = true;
  napeGroup.add(hairShell);
  return napeGroup;
}

// ---------- 5. makePovDeadboltHands(opts) ----------
/**
 * POV mitten matching Part 1's dark-green knit mittens (#2f5a38) and rust-orange
 * corduroy jacket cuffs (#c45e28), gripping and turning the back-door deadbolt in Shot 1
 * while keeping the deadbolt centered and only a hint of cuff at the bottom-right edge.
 */
export function makePovDeadboltHands(opts = {}) {
  const root = new THREE.Group();
  root.name = 'povDeadboltHands';

  const cordHex = opts.cuffColor || '#c45e28';
  const mittenHex = opts.mittenColor || '#2f5a38';

  const sleeveMat = new THREE.MeshStandardMaterial({
    map: getCorduroyColorMap(cordHex, 42),
    normalMap: getCorduroyNormalMap(42),
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.84,
    vertexColors: true,
  });
  const cuffRibMat = new THREE.MeshStandardMaterial({
    color: '#a8481e',
    normalMap: getKnitNormalMap(28, [2, 1]),
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughness: 0.84,
  });
  const mittenMat = new THREE.MeshStandardMaterial({
    color: mittenHex,
    normalMap: getKnitNormalMap(34, [2.5, 2.5]),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.84,
    vertexColors: true,
  });

  // Pivots at the deadbolt center (0,0,0); mitten approaches from bottom-right (-X, -Y)
  const turnPivot = new THREE.Group();
  root.add(turnPivot);

  const handGroup = new THREE.Group();
  handGroup.position.set(-0.028, -0.038, -0.018);
  handGroup.rotation.set(0.14, -0.22, 0.28);
  turnPivot.add(handGroup);

  const palmGeo = new THREE.SphereGeometry(0.034, 20, 16);
  palmGeo.scale(0.86, 0.96, 1.06);
  bakeVertexAO(palmGeo, (x, y) => (x > 0 ? 0.86 : 1.0) * (y < -0.01 ? 0.86 : 1.0));
  const palm = new THREE.Mesh(palmGeo, mittenMat);
  palm.castShadow = true;
  handGroup.add(palm);

  // Curled mitten fingers reaching up-left to grip the outer edge of the brass thumb-turn
  const tipGeo = new THREE.CapsuleGeometry(0.019, 0.032, 8, 14);
  tipGeo.scale(1.08, 1.0, 0.82);
  bakeVertexAO(tipGeo, () => 0.98);
  const tip = new THREE.Mesh(tipGeo, mittenMat);
  tip.position.set(0.010, 0.034, 0.014);
  tip.rotation.set(0.24, 0, -0.44);
  tip.castShadow = true;
  handGroup.add(tip);

  // Thumb pinching the opposite side of the brass knob
  const thumbGeo = new THREE.CapsuleGeometry(0.014, 0.030, 8, 12);
  bakeVertexAO(thumbGeo, () => 1.0);
  const thumb = new THREE.Mesh(thumbGeo, mittenMat);
  thumb.position.set(0.032, 0.024, 0.012);
  thumb.rotation.set(0.32, 0, 0.42);
  thumb.castShadow = true;
  handGroup.add(thumb);

  const wristGeo = new THREE.CylinderGeometry(0.028, 0.032, 0.064, 18);
  bakeVertexAO(wristGeo, () => 0.92);
  const wrist = new THREE.Mesh(wristGeo, mittenMat);
  wrist.position.set(-0.024, -0.056, -0.028);
  wrist.rotation.set(-Math.PI * 0.28, 0, -0.42);
  handGroup.add(wrist);

  // Cuff & sleeve pivot at the wrist so the rust-orange cuff stays tucked at the bottom-right frame edge
  const cuffPivot = new THREE.Group();
  cuffPivot.position.set(-0.042, -0.092, -0.044);
  handGroup.add(cuffPivot);

  const sleeveDir = new THREE.Vector3(-0.52, -0.78, -0.26).normalize();
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.039, 0.042, 20), cuffRibMat);
  cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), sleeveDir);
  cuff.castShadow = true;
  cuffPivot.add(cuff);

  const armGeo = new THREE.CylinderGeometry(0.040, 0.050, 0.22, 20, 4);
  bakeVertexAO(armGeo, (_x, y) => lerp(0.84, 1.0, clamp01((0.11 - y) / 0.22)));
  const arm = new THREE.Mesh(armGeo, sleeveMat);
  arm.position.copy(sleeveDir).multiplyScalar(0.125);
  arm.quaternion.copy(cuff.quaternion);
  arm.castShadow = true;
  cuffPivot.add(arm);

  function setTurn(turnAngle = 0, shakeX = 0, shakeY = 0) {
    // Wrist twists with the bolt while the forearm cuff remains anchored near the bottom-right edge
    const wristRot = turnAngle * 0.42 + 0.20;
    turnPivot.rotation.set(0, 0, wristRot);
    cuffPivot.rotation.set(0, 0, -wristRot * 0.72);
    turnPivot.position.set(shakeX, shakeY, 0);
  }

  return { root, turnPivot, handGroup, cuffPivot, setTurn };
}
