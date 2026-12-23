// Stylized-3D (Style C-3D) builders for s3-scarecrow-p3 ("The Fourth Scarecrow • Part 3").
// Reuses shared shading, textures, and primitives from ../s3d-look/kit.js, ../s3-scarecrow/kit2.js, and ../s3-scarecrow-p2/kit3.js.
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

function applyPoseToPart(part, rot, pos) {
  if (!part) return;
  if (rot) part.rotation.set(rot[0] ?? 0, rot[1] ?? 0, rot[2] ?? 0);
  if (pos) part.position.set(pos[0] ?? 0, pos[1] ?? 0, pos[2] ?? 0);
}

// ---------- Shared Procedural Textures ----------
function getStairWallpaperTex() {
  return cached('stairWallpaper_v1', () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(9321);
      g.fillStyle = '#756b5a';
      g.fillRect(0, 0, w, h);
      // Faded vertical stripes & faint vintage diamond motif
      for (let x = 0; x < w; x += 32) {
        g.fillStyle = 'rgba(235, 224, 198, 0.05)';
        g.fillRect(x, 0, 12, h);
        g.fillStyle = 'rgba(32, 26, 20, 0.08)';
        g.fillRect(x + 18, 0, 4, h);
      }
      g.strokeStyle = 'rgba(54, 46, 36, 0.14)';
      g.lineWidth = 1.5;
      for (let y = 16; y < h; y += 32) {
        for (let x = 16; x < w; x += 32) {
          g.beginPath();
          g.moveTo(x, y - 6);
          g.lineTo(x + 5, y);
          g.lineTo(x, y + 6);
          g.lineTo(x - 5, y);
          g.closePath();
          g.stroke();
        }
      }
      // Age mottling & subtle damp water stain patches
      for (let i = 0; i < 420; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(36,28,20,0.06)' : 'rgba(218,204,178,0.04)';
        g.beginPath();
        g.arc(rng() * w, rng() * h, 4 + rng() * 14, 0, Math.PI * 2);
        g.fill();
      }
    }, { srgb: true, repeat: [2.5, 2.5] })
  );
}

function getWornTreadTex() {
  return cached('wornStairTread_v1', () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(4812);
      g.fillStyle = '#4e3523';
      g.fillRect(0, 0, w, h);
      // Center foot-traffic wear (slightly lighter scuffed warm oak)
      const wear = g.createRadialGradient(w * 0.5, h * 0.65, 16, w * 0.5, h * 0.65, w * 0.45);
      wear.addColorStop(0.0, 'rgba(138, 102, 68, 0.45)');
      wear.addColorStop(0.55, 'rgba(104, 72, 46, 0.22)');
      wear.addColorStop(1.0, 'rgba(28, 18, 10, 0.20)');
      g.fillStyle = wear;
      g.fillRect(0, 0, w, h);
      // Wood grain along tread width (X)
      for (let i = 0; i < 65; i++) {
        const y = rng() * h;
        g.strokeStyle = rng() > 0.45 ? 'rgba(22, 13, 8, 0.28)' : 'rgba(148, 112, 76, 0.16)';
        g.lineWidth = 1 + rng() * 2.0;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(w * 0.35, y + (rng() - 0.5) * 8, w * 0.7, y + (rng() - 0.5) * 8, w, y);
        g.stroke();
      }
    }, { srgb: true })
  );
}

function getCeilingBoardTex() {
  return cached('kitchenCeilingBoards_v1', () =>
    canvasTex(512, 512, (g, w, h) => {
      const rng = createRng(6217);
      g.fillStyle = '#56493c';
      g.fillRect(0, 0, w, h);
      const planks = 10;
      const pw = w / planks;
      for (let i = 0; i < planks; i++) {
        const x = i * pw;
        const delta = (rng() - 0.5) * 18;
        g.fillStyle = delta > 0 ? `rgba(210,185,155,${delta / 255})` : `rgba(14,10,8,${-delta / 255})`;
        g.fillRect(x, 0, pw, h);
        g.fillStyle = 'rgba(16, 11, 8, 0.78)';
        g.fillRect(x, 0, 3, h);
        g.fillStyle = 'rgba(165, 140, 112, 0.08)';
        g.fillRect(x + 3, 0, 2, h);
        for (let s = 0; s < 14; s++) {
          g.strokeStyle = rng() > 0.5 ? 'rgba(20,14,10,0.22)' : 'rgba(130,104,78,0.10)';
          g.lineWidth = 1 + rng() * 1.5;
          const gx = x + 5 + rng() * (pw - 10);
          g.beginPath();
          g.moveTo(gx, 0);
          g.lineTo(gx + (rng() - 0.5) * 6, h);
          g.stroke();
        }
      }
    }, { srgb: true, repeat: [2.2, 2.2] })
  );
}

function getStairPhotoTex(variant = 0) {
  return cached(`stairSepiaPhoto_${variant}`, () =>
    canvasTex(128, 160, (g, w, h) => {
      g.fillStyle = '#cabba0';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#4e3f30';
      g.fillRect(10, 10, w - 20, h - 20);
      g.fillStyle = '#b4a282';
      g.fillRect(14, 14, w - 28, h - 28);
      g.fillStyle = '#3f3224';
      if (variant === 0) {
        // Couple standing by a porch post
        for (const [fx, fh] of [[48, 44], [78, 38]]) {
          g.beginPath();
          g.arc(fx, 116 - fh, 9, 0, Math.PI * 2);
          g.fill();
          g.fillRect(fx - 10, 126 - fh, 20, fh + 6);
        }
      } else {
        // Old barn & tree portrait
        g.beginPath();
        g.moveTo(28, 96);
        g.lineTo(62, 66);
        g.lineTo(96, 96);
        g.lineTo(96, 128);
        g.lineTo(28, 128);
        g.closePath();
        g.fill();
      }
      const vign = g.createRadialGradient(w * 0.5, h * 0.5, 14, w * 0.5, h * 0.5, w * 0.65);
      vign.addColorStop(0, 'rgba(0,0,0,0)');
      vign.addColorStop(1, 'rgba(30,20,12,0.45)');
      g.fillStyle = vign;
      g.fillRect(0, 0, w, h);
    }, { srgb: true })
  );
}

function getClapboardTex(baseHex = '#dcd8cd', planks = 14) {
  return cached(`p3Clap_${baseHex}_${planks}`, () =>
    canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      const ph = h / planks;
      for (let i = 0; i < planks; i++) {
        const y = i * ph;
        const grad = g.createLinearGradient(0, y, 0, y + ph);
        grad.addColorStop(0, 'rgba(0,0,0,0.16)');
        grad.addColorStop(0.18, 'rgba(255,255,255,0.06)');
        grad.addColorStop(0.88, 'rgba(0,0,0,0.04)');
        grad.addColorStop(1, 'rgba(0,0,0,0.28)');
        g.fillStyle = grad;
        g.fillRect(0, y, w, ph);
      }
    }, { srgb: true, repeat: [2.5, 2.5] })
  );
}

function getBrassEnvTex() {
  return cached('brassEnvMap_v1', () => {
    const tex = canvasTex(256, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0.00, '#362718');
      gr.addColorStop(0.28, '#8a673c');
      gr.addColorStop(0.45, '#ffe2a4');
      gr.addColorStop(0.55, '#543c24');
      gr.addColorStop(0.75, '#2a221b');
      gr.addColorStop(1.00, '#181412');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);

      const lamp = g.createRadialGradient(w * 0.28, h * 0.30, 4, w * 0.28, h * 0.30, 44);
      lamp.addColorStop(0.0, 'rgba(255, 245, 214, 1.0)');
      lamp.addColorStop(0.4, 'rgba(255, 200, 118, 0.65)');
      lamp.addColorStop(1.0, 'rgba(255, 180, 90, 0.0)');
      g.fillStyle = lamp;
      g.fillRect(0, 0, w, h);

      const win = g.createRadialGradient(w * 0.72, h * 0.42, 4, w * 0.72, h * 0.42, 36);
      win.addColorStop(0.0, 'rgba(186, 214, 255, 0.85)');
      win.addColorStop(0.5, 'rgba(110, 148, 214, 0.40)');
      win.addColorStop(1.0, 'rgba(70, 100, 160, 0.0)');
      g.fillStyle = win;
      g.fillRect(0, 0, w, h);
    }, { srgb: true });
    tex.mapping = THREE.EquirectangularReflectionMapping;
    return tex;
  });
}

// ---------- 1. Adapt Part 2 Kitchen for Part 3 (Door Pivot, Stair Opening, Ceiling Planks, Back Porch) ----------
/**
 * Adapts the Part 2 kitchen returned by makeKitchen():
 * - Exposes the real back door hinge pivot (-1.11, 0.80, 3.69) for inward swing and slam
 * - Hides Part 2's flat doorBackdrop and small extStoop so the real dusk exterior is visible outside
 * - Relocates the fridge against the -X wall and trims the back wall at x in [-0.21, 1.44] to open x in [1.44, 2.35] for the staircase
 * - Adds wooden ceiling plank geometry for Shot 9 and a shadow-casting blue dusk door-spill light for Shot 5
 */
export function adaptPart2Kitchen(kitchen) {
  const root = kitchen.root;
  const floorY = kitchen.floorY; // 0.80
  const ceilingY = floorY + 2.75; // 3.55

  // 1) Find the existing doorPivot Group at (-1.11, 0.80, 3.69)
  let doorPivot = null;
  let doorLeaf = null;
  let chairGrandpa = null;
  let wallMat = null;
  let wainscotMat = null;
  let trimWoodMat = null;

  for (const c of root.children) {
    if (
      c.isGroup &&
      Math.abs(c.position.x - (-1.11)) < 0.03 &&
      Math.abs(c.position.y - floorY) < 0.03 &&
      Math.abs(c.position.z - 3.69) < 0.03
    ) {
      doorPivot = c;
      doorLeaf = c.children[0] || null;
    }
    // Relocate fridge from (1.90, floorY, 3.16) to (-1.95, floorY, 1.50) along -X wall
    if (
      c.isGroup &&
      Math.abs(c.position.x - 1.90) < 0.05 &&
      Math.abs(c.position.z - 3.16) < 0.05
    ) {
      c.position.set(-1.95, floorY, 1.50);
      c.rotation.y = Math.PI * 0.5;
    }
    // Tuck chairSide slightly closer to table (1.18 -> 1.06) to leave clear space at the foot of the stairs
    if (
      c.isGroup &&
      Math.abs(c.position.x - 1.18) < 0.05 &&
      Math.abs(c.position.z - 2.86) < 0.05
    ) {
      c.position.set(1.06, floorY, 2.86);
    }
    if (
      c.isGroup &&
      Math.abs(c.position.x - 0.44) < 0.05 &&
      Math.abs(c.position.z - 2.06) < 0.05
    ) {
      chairGrandpa = c;
    }
    // Hide Part 2's flat doorBackdrop plane (z = 5.80) and small extStoop (z = 4.60)
    if (c.isMesh && Math.abs(c.position.z - 5.80) < 0.08 && Math.abs(c.position.x - (-0.66)) < 0.08) {
      c.visible = false;
    }
    if (c.isMesh && Math.abs(c.position.z - 4.60) < 0.08 && Math.abs(c.position.y - (floorY - 0.16)) < 0.08) {
      c.visible = false;
    }
    // Trim the right-side back wall segment x in [-0.21, 2.35] (centered at x = 1.07, z = 3.73) down to x in [-0.21, 1.44]
    if (c.isMesh && Math.abs(c.position.x - 1.07) < 0.05 && Math.abs(c.position.z - 3.73) < 0.04) {
      if (Math.abs(c.position.y - 1.325) < 0.06) {
        wainscotMat = c.material;
        c.visible = false;
      } else if (Math.abs(c.position.y - 2.70) < 0.06) {
        wallMat = c.material;
        c.visible = false;
      }
    }
    if (c.isMesh && Math.abs(c.position.x - 1.07) < 0.05 && Math.abs(c.position.z - 3.635) < 0.04) {
      trimWoodMat = c.material;
      c.visible = false;
    }
  }

  // Fallback if doorPivot was not matched by exact position: wrap door meshes in a pivot at (-1.11, floorY, 3.69)
  if (!doorPivot) {
    doorPivot = new THREE.Group();
    doorPivot.position.set(-1.11, floorY, 3.69);
    root.add(doorPivot);
  }

  // 2) Rebuild the trimmed back wall segment x in [-0.21, 1.44] (leaving x in [1.44, 2.35] open for the stairs)
  const segW = 1.44 - (-0.21); // 1.65
  const segCX = (-0.21 + 1.44) * 0.5; // 0.615
  if (wainscotMat) {
    const wGeo = new THREE.BoxGeometry(segW, 1.05, 0.16, 2, 2, 2);
    bakeVertexAO(wGeo, (_x, y) => lerp(0.68, 0.96, clamp01((y + 0.525) / 1.05)));
    const wMesh = new THREE.Mesh(wGeo, wainscotMat);
    wMesh.position.set(segCX, floorY + 0.525, 3.73);
    wMesh.castShadow = true;
    wMesh.receiveShadow = true;
    root.add(wMesh);
  }
  if (wallMat) {
    const uH = ceilingY - (floorY + 1.05);
    const uGeo = new THREE.BoxGeometry(segW, uH, 0.16, 2, 2, 2);
    bakeVertexAO(uGeo, (_x, y) => {
      const fy = clamp01((y + uH * 0.5) / uH);
      return lerp(0.92, 0.66, smooth(clamp01((fy - 0.68) / 0.32)));
    });
    const uMesh = new THREE.Mesh(uGeo, wallMat);
    uMesh.position.set(segCX, floorY + 1.05 + uH * 0.5, 3.73);
    uMesh.castShadow = true;
    uMesh.receiveShadow = true;
    root.add(uMesh);
  }
  if (trimWoodMat) {
    for (const [ty, th] of [[floorY + 1.05, 0.06], [floorY + 0.06, 0.12]]) {
      const tGeo = new THREE.BoxGeometry(segW, th, 0.03);
      bakeVertexAO(tGeo, () => 0.88);
      const tMesh = new THREE.Mesh(tGeo, trimWoodMat);
      tMesh.position.set(segCX, ty, 3.635);
      tMesh.receiveShadow = true;
      root.add(tMesh);
    }
  }

  // 3) Wooden ceiling plank boards directly underneath kitchen ceiling slab for Shot 9
  const ceilingPlankMat = new THREE.MeshStandardMaterial({
    map: getCeilingBoardTex(),
    roughness: 0.86,
    vertexColors: true,
  });
  const ceilingBoardGeo = new THREE.PlaneGeometry(4.70, 3.95, 4, 4);
  bakeVertexAO(ceilingBoardGeo, () => 0.82);
  const ceilingBoards = new THREE.Mesh(ceilingBoardGeo, ceilingPlankMat);
  ceilingBoards.rotation.x = Math.PI * 0.5;
  ceilingBoards.position.set(0, ceilingY - 0.004, 1.675);
  ceilingBoards.receiveShadow = true;
  root.add(ceilingBoards);

  // 4) Find lampPivot so we can jolt it vertically on Shot 9 footsteps
  let lampPivot = null;
  for (const c of root.children) {
    if (c.isGroup && Math.abs(c.position.x - 0.58) < 0.05 && Math.abs(c.position.y - ceilingY) < 0.05) {
      lampPivot = c;
    }
  }

  // 5) Shadow-casting cold-blue dusk SpotLight outside the back door for Shot 5 floor spill
  const doorFloorSpill = new THREE.SpotLight('#6a95e2', 0.0, 7.5, Math.PI * 0.30, 0.62, 1.15);
  doorFloorSpill.position.set(-0.66, floorY + 1.48, 4.35);
  doorFloorSpill.target.position.set(-0.42, floorY, 2.05);
  doorFloorSpill.castShadow = true;
  doorFloorSpill.shadow.mapSize.set(1024, 1024);
  doorFloorSpill.shadow.bias = -0.0007;
  doorFloorSpill.shadow.normalBias = 0.02;
  doorFloorSpill.shadow.radius = 3.5;
  root.add(doorFloorSpill, doorFloorSpill.target);

  // 6) Upgrade the back-door deadbolt to a bevelled brass plate + raised thumb-turn + metal reflections
  if (doorLeaf) {
    const brassEnv = getBrassEnvTex();
    const brassBrightMat = new THREE.MeshStandardMaterial({
      color: '#dfb85e',
      roughness: 0.22,
      metalness: 0.86,
      envMap: brassEnv,
      envMapIntensity: 1.35,
    });
    const brassDarkMat = new THREE.MeshStandardMaterial({
      color: '#735622',
      roughness: 0.42,
      metalness: 0.76,
      envMap: brassEnv,
      envMapIntensity: 0.85,
    });

    let deadboltPivot = null;
    for (const c of doorLeaf.children) {
      if (Math.abs(c.position.x - 0.34) < 0.02 && Math.abs(c.position.y - 1.06) < 0.02) {
        if (c.isMesh) c.visible = false;
        if (c.isGroup) deadboltPivot = c;
      }
      // Give doorknob brass metal reflections too
      if (c.isMesh && Math.abs(c.position.x - 0.34) < 0.02 && Math.abs(c.position.y - 0.92) < 0.02 && c.material) {
        c.material.envMap = brassEnv;
        c.material.envMapIntensity = 1.15;
        c.material.roughness = 0.26;
        c.material.metalness = 0.82;
        c.material.needsUpdate = true;
      }
    }

    // Round escutcheon plate with bevelled rim and recessed inner groove
    const platePts = [
      new THREE.Vector2(0.041, 0.000),
      new THREE.Vector2(0.041, 0.004),
      new THREE.Vector2(0.0355, 0.011),
      new THREE.Vector2(0.0295, 0.012),
      new THREE.Vector2(0.0275, 0.0085),
      new THREE.Vector2(0.0205, 0.009),
      new THREE.Vector2(0.0165, 0.015),
      new THREE.Vector2(0.001, 0.015),
    ];
    const plateGeo = new THREE.LatheGeometry(platePts, 36);
    plateGeo.rotateX(-Math.PI * 0.5);
    const bevelPlate = new THREE.Mesh(plateGeo, brassBrightMat);
    bevelPlate.position.set(0.34, 1.06, -0.0275);
    bevelPlate.castShadow = true;
    bevelPlate.receiveShadow = true;
    doorLeaf.add(bevelPlate);

    // Dark recessed crease ring around the central hub so the raised thumb-turn pops cleanly
    const seamRing = new THREE.Mesh(new THREE.TorusGeometry(0.0165, 0.0020, 8, 28), brassDarkMat);
    seamRing.position.set(0.34, 1.06, -0.0425);
    doorLeaf.add(seamRing);

    // Two small brass bezel mounting screws
    for (const sx of [-0.0315, 0.0315]) {
      const screw = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 8, 6), brassDarkMat);
      screw.scale.set(1, 1, 0.55);
      screw.position.set(0.34 + sx, 1.06, -0.0395);
      doorLeaf.add(screw);
    }

    if (deadboltPivot) {
      for (const ch of deadboltPivot.children) ch.visible = false;

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0155, 0.016, 24), brassBrightMat);
      hub.rotation.x = -Math.PI * 0.5;
      hub.position.set(0, 0, 0.002);
      hub.castShadow = true;
      deadboltPivot.add(hub);

      // Sculpted bevelled thumb-turn wing projecting out from the hub
      const wingShape = new THREE.Shape();
      wingShape.moveTo(-0.026, -0.0072);
      wingShape.quadraticCurveTo(0.0, -0.0046, 0.026, -0.0072);
      wingShape.quadraticCurveTo(0.0295, 0.0, 0.026, 0.0072);
      wingShape.quadraticCurveTo(0.0, 0.0046, -0.026, 0.0072);
      wingShape.quadraticCurveTo(-0.0295, 0.0, -0.026, -0.0072);

      const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.0032,
        bevelSize: 0.0026,
        bevelSegments: 3,
      });
      // Orient depth along -Z toward camera
      wingGeo.translate(0, 0, -0.018);
      const wing = new THREE.Mesh(wingGeo, brassBrightMat);
      wing.position.set(0, 0, -0.004);
      wing.castShadow = true;
      wing.receiveShadow = true;
      deadboltPivot.add(wing);
    }
  }

  function setDoorOpen(angleRad = 0) {
    if (doorLeaf) doorLeaf.position.z = 0;
    doorPivot.rotation.y = angleRad;
  }

  function setDoorFloorSpill(intensity = 0) {
    doorFloorSpill.intensity = intensity;
  }

  function setLampJolt(dy = 0, rx = 0, rz = 0) {
    if (!lampPivot) return;
    lampPivot.position.y = ceilingY + dy;
    lampPivot.rotation.set(rx, 0, rz);
  }

  function setChairGrandpaTransform(x = 0.44, y = floorY, z = 2.06, rotY = 0.22) {
    if (!chairGrandpa) return;
    chairGrandpa.position.set(x, y, z);
    chairGrandpa.rotation.y = rotY;
  }

  return {
    doorPivot,
    doorLeaf,
    doorFloorSpill,
    setDoorOpen,
    setDoorFloorSpill,
    setLampJolt,
    setChairGrandpaTransform,
  };
}

// ---------- 2. makeStaircase(opts) ----------
/**
 * Builds the narrow wooden staircase rising out of the back-left corner of the kitchen
 * (x in [1.44, 2.35], starting at z = 2.90, climbing +Z to landing at z = 5.42..6.38, y = 3.20):
 * worn treads and risers, turned oak newel posts, banister with turned spindles,
 * faded stairwell wallpaper, two slightly tilted framed photos, and an ajar bedroom door
 * on a hinge pivot at the top spilling warm yellow light (#ffcf86) down the landing and stairs.
 */
export function makeStaircase(opts = {}) {
  const root = new THREE.Group();
  root.name = 'staircase';

  const floorY = opts.floorY ?? 0.80;
  const xRight = 1.44;
  const xLeft = 2.35;
  const stairW = xLeft - xRight; // 0.91
  const midX = (xRight + xLeft) * 0.5; // 1.895

  const steps = 12;
  const rise = 0.20;
  const run = 0.21;
  const zStart = 2.90;
  const zWall = 3.65;
  const landingZ0 = zStart + steps * run; // 5.42
  const landingZ1 = 6.38;
  const landingY = floorY + steps * rise; // 3.20

  const treadMat = new THREE.MeshStandardMaterial({
    map: getWornTreadTex(),
    roughness: 0.78,
    vertexColors: true,
  });
  const riserMat = new THREE.MeshStandardMaterial({
    map: getWoodTexture('#3a271b'),
    roughness: 0.86,
    vertexColors: true,
  });
  const oakMat = new THREE.MeshStandardMaterial({
    map: getWoodTexture('#452c1c'),
    roughness: 0.72,
    vertexColors: true,
  });
  const stairWallMat = new THREE.MeshStandardMaterial({
    map: getStairWallpaperTex(),
    roughness: 0.90,
    vertexColors: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#bdb6a4',
    roughness: 0.80,
    vertexColors: true,
  });
  const extClapMat = new THREE.MeshStandardMaterial({
    map: getClapboardTex('#d6d2c6', 14),
    roughness: 0.86,
    vertexColors: true,
  });

  // ---- Treads, Risers & Sloped Stringers ----
  for (let i = 0; i < steps; i++) {
    const sy = floorY + i * rise;
    const sz = zStart + i * run;

    const riserGeo = new THREE.BoxGeometry(stairW - 0.04, rise, 0.026);
    bakeVertexAO(riserGeo, (_x, y) => lerp(0.68, 0.92, clamp01((y + rise * 0.5) / rise)));
    const riser = new THREE.Mesh(riserGeo, riserMat);
    riser.position.set(midX, sy + rise * 0.5, sz + 0.013);
    riser.castShadow = true;
    riser.receiveShadow = true;
    root.add(riser);

    const treadGeo = new THREE.BoxGeometry(stairW - 0.02, 0.036, run + 0.032);
    bakeVertexAO(treadGeo, (x, _y, z) => {
      const edgeAO = lerp(0.84, 1.0, clamp01((stairW * 0.45 - Math.abs(x)) / 0.14));
      return z > 0.04 ? edgeAO * 0.82 : edgeAO;
    });
    const tread = new THREE.Mesh(treadGeo, treadMat);
    tread.position.set(midX, sy + rise - 0.014, sz + run * 0.5 - 0.008);
    tread.castShadow = true;
    tread.receiveShadow = true;
    root.add(tread);
  }

  // Solid under-stair wedge wall on the visible right side inside kitchen (z = 2.90..3.65)
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(zStart, floorY);
  wedgeShape.lineTo(zWall + 0.16, floorY);
  wedgeShape.lineTo(zWall + 0.16, floorY + (zWall + 0.16 - zStart) * (rise / run) + 0.04);
  wedgeShape.closePath();
  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, { depth: stairW, bevelEnabled: false });
  wedgeGeo.rotateY(-Math.PI * 0.5);
  wedgeGeo.translate(xLeft, 0, 0);
  bakeVertexAO(wedgeGeo, () => 0.78);
  const underStair = new THREE.Mesh(wedgeGeo, riserMat);
  underStair.castShadow = true;
  underStair.receiveShadow = true;
  root.add(underStair);

  // Sloped stringer beam along x = 1.46
  const slopeLen = Math.hypot(steps * run, steps * rise);
  const slopeAng = Math.atan2(rise, run); // ~0.761 rad
  const stringerGeo = new THREE.BoxGeometry(0.055, 0.22, slopeLen + 0.14);
  bakeVertexAO(stringerGeo, () => 0.86);
  const stringer = new THREE.Mesh(stringerGeo, oakMat);
  stringer.position.set(xRight + 0.035, floorY + steps * rise * 0.5 - 0.06, zStart + steps * run * 0.5);
  stringer.rotation.x = -slopeAng;
  stringer.castShadow = true;
  stringer.receiveShadow = true;
  root.add(stringer);

  // ---- Turned Newel Posts, Banister Handrail & Turned Spindles ----
  function makeTurnedNewel(h = 1.04) {
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.24, 0.095), oakMat);
    plinth.position.y = 0.12;
    bakeVertexAO(plinth.geometry, () => 0.85);
    plinth.castShadow = true;
    g.add(plinth);

    const pts = [
      new THREE.Vector2(0.042, 0.24),
      new THREE.Vector2(0.044, 0.30),
      new THREE.Vector2(0.028, 0.38),
      new THREE.Vector2(0.036, 0.52),
      new THREE.Vector2(0.032, 0.72),
      new THREE.Vector2(0.025, 0.82),
      new THREE.Vector2(0.042, 0.88),
      new THREE.Vector2(0.030, h - 0.09),
      new THREE.Vector2(0.048, h - 0.05),
      new THREE.Vector2(0.040, h - 0.01),
      new THREE.Vector2(0.002, h),
    ];
    const shaftGeo = new THREE.LatheGeometry(pts, 18);
    bakeVertexAO(shaftGeo, (_x, y) => lerp(0.80, 0.98, clamp01(y / h)));
    const shaft = new THREE.Mesh(shaftGeo, oakMat);
    shaft.castShadow = true;
    g.add(shaft);
    return g;
  }

  function makeTurnedSpindle(h = 0.76) {
    const pts = [
      new THREE.Vector2(0.016, 0),
      new THREE.Vector2(0.016, 0.08),
      new THREE.Vector2(0.010, 0.14),
      new THREE.Vector2(0.015, h * 0.45),
      new THREE.Vector2(0.011, h * 0.75),
      new THREE.Vector2(0.016, h * 0.88),
      new THREE.Vector2(0.013, h),
    ];
    const geo = new THREE.LatheGeometry(pts, 10);
    bakeVertexAO(geo, (_x, y) => lerp(0.78, 0.96, clamp01(y / h)));
    return geo;
  }

  const railX = xRight + 0.045; // 1.485
  const bottomNewel = makeTurnedNewel(1.04);
  bottomNewel.position.set(railX, floorY, zStart - 0.02);
  root.add(bottomNewel);

  const topNewel = makeTurnedNewel(0.94);
  topNewel.position.set(railX, landingY, landingZ0 + 0.02);
  root.add(topNewel);

  const spindleGeo = makeTurnedSpindle(0.78);
  for (let i = 1; i < steps; i++) {
    const sy = floorY + i * rise;
    const sz = zStart + i * run;
    const sp = new THREE.Mesh(spindleGeo, oakMat);
    sp.position.set(railX, sy + 0.02, sz + 0.06);
    sp.castShadow = true;
    root.add(sp);
  }

  // Continuous sloped oak handrail from bottom newel to top newel
  const railBottom = new THREE.Vector3(railX, floorY + 0.92, zStart - 0.02);
  const railTop = new THREE.Vector3(railX, landingY + 0.84, landingZ0 + 0.02);
  const railVec = new THREE.Vector3().subVectors(railTop, railBottom);
  const railLen = railVec.length();
  const railGeo = new THREE.BoxGeometry(0.056, 0.046, railLen);
  bakeVertexAO(railGeo, (_x, y) => (y < 0 ? 0.78 : 0.98));
  const handrail = new THREE.Mesh(railGeo, oakMat);
  handrail.position.copy(railBottom).addScaledVector(railVec, 0.5);
  handrail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), railVec.clone().normalize());
  handrail.castShadow = true;
  root.add(handrail);

  // Horizontal landing handrail continuation (for Grandma's hand at y = 4.06, x = 1.485, z = 5.44..5.86)
  const landRailGeo = new THREE.BoxGeometry(0.056, 0.046, 0.44);
  bakeVertexAO(landRailGeo, () => 0.94);
  const landRail = new THREE.Mesh(landRailGeo, oakMat);
  landRail.position.set(railX, landingY + 0.86, landingZ0 + 0.23);
  landRail.castShadow = true;
  root.add(landRail);

  // ---- Top Landing Deck & Baseboard ----
  const landD = landingZ1 - landingZ0;
  const landDeckGeo = new THREE.BoxGeometry(stairW + 0.08, 0.14, landD + 0.08);
  bakeVertexAO(landDeckGeo, () => 0.90);
  const landDeck = new THREE.Mesh(landDeckGeo, treadMat);
  landDeck.position.set(midX, landingY - 0.07, (landingZ0 + landingZ1) * 0.5);
  landDeck.receiveShadow = true;
  landDeck.castShadow = true;
  root.add(landDeck);

  // ---- Stairwell Walls (Faded Wallpaper Inside, White Clapboard Outside) & Sloped Ceiling ----
  const shaftZ0 = zWall + 0.12; // 3.77 (beyond kitchen back wall)
  const shaftD = landingZ1 - shaftZ0 + 0.18;
  const shaftCZ = (shaftZ0 + landingZ1 + 0.18) * 0.5;
  const shaftTopY = landingY + 2.30; // 5.50

  // Left wall (x = 2.35): runs from z = 2.88 to 6.50, y = 0.80 to shaftTopY (so kitchen section z=2.88..3.77 has wallpaper too!)
  const leftWallZ0 = 2.88;
  const leftWallD = landingZ1 + 0.18 - leftWallZ0;
  const leftWallH = shaftTopY - floorY;
  const leftWallGeo = new THREE.BoxGeometry(0.14, leftWallH, leftWallD, 1, 4, 4);
  bakeVertexAO(leftWallGeo, (_x, y) => {
    const fy = clamp01((y + leftWallH * 0.5) / leftWallH);
    return lerp(0.76, 0.96, smooth(clamp01(fy / 0.25)));
  });
  const leftWall = new THREE.Mesh(leftWallGeo, stairWallMat);
  leftWall.position.set(xLeft + 0.05, floorY + leftWallH * 0.5, (leftWallZ0 + landingZ1 + 0.18) * 0.5);
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  root.add(leftWall);

  // Exterior clapboard backing on the stairwell sides (z > 3.77)
  const extShaftH = shaftTopY - floorY;
  const extRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, extShaftH, shaftD), extClapMat);
  extRightWall.position.set(xRight - 0.13, floorY + extShaftH * 0.5, shaftCZ);
  extRightWall.castShadow = true;
  root.add(extRightWall);

  const extLeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, extShaftH, shaftD), extClapMat);
  extLeftWall.position.set(xLeft + 0.13, floorY + extShaftH * 0.5, shaftCZ);
  extLeftWall.castShadow = true;
  root.add(extLeftWall);

  // Right stairwell wall (x = 1.44): starts beyond kitchen back wall (z = 3.77..6.50) so kitchen side stays open
  const rightWallGeo = new THREE.BoxGeometry(0.14, extShaftH, shaftD, 1, 4, 4);
  bakeVertexAO(rightWallGeo, (_x, y) => lerp(0.78, 0.96, clamp01((y + extShaftH * 0.5) / extShaftH)));
  const rightWall = new THREE.Mesh(rightWallGeo, stairWallMat);
  rightWall.position.set(xRight - 0.05, floorY + extShaftH * 0.5, shaftCZ);
  rightWall.receiveShadow = true;
  rightWall.castShadow = true;
  root.add(rightWall);

  // Archway trim framing the stairwell opening at z = 3.65 (top header at y = 3.50, right stile at x = 1.44)
  const archRight = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.75, 0.18), trimMat);
  archRight.position.set(xRight - 0.01, floorY + 1.375, zWall + 0.06);
  bakeVertexAO(archRight.geometry, () => 0.88);
  root.add(archRight);
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(stairW + 0.14, 0.10, 0.20), trimMat);
  archTop.position.set(midX, floorY + 2.70, zWall + 0.06);
  bakeVertexAO(archTop.geometry, () => 0.86);
  root.add(archTop);

  // Sloped stairwell ceiling rising above the stairs + flat landing ceiling
  const ceilSlopeLen = 2.40;
  const ceilSlope = new THREE.Mesh(new THREE.BoxGeometry(stairW + 0.28, 0.14, ceilSlopeLen), riserMat);
  ceilSlope.position.set(midX, 4.46, 4.62);
  ceilSlope.rotation.x = -slopeAng;
  root.add(ceilSlope);
  const landCeil = new THREE.Mesh(new THREE.BoxGeometry(stairW + 0.28, 0.14, 1.85), riserMat);
  landCeil.position.set(midX, shaftTopY + 0.04, 6.20);
  root.add(landCeil);

  // ---- Two Slightly Tilted Framed Family Photos Along the Stairwell Wall (x = 2.33) ----
  function addTiltedStairPhoto(py, pz, tiltRad, wFrame, hFrame, variant) {
    const mount = new THREE.Group();
    mount.position.set(xLeft - 0.028, py, pz);
    mount.rotation.y = -Math.PI * 0.5;
    const frameGrp = new THREE.Group();
    frameGrp.rotation.z = tiltRad;
    mount.add(frameGrp);

    const frameGeo = new THREE.BoxGeometry(wFrame, hFrame, 0.024);
    bakeVertexAO(frameGeo, () => 0.86);
    const frame = new THREE.Mesh(frameGeo, oakMat);
    frame.castShadow = true;
    frameGrp.add(frame);

    const pic = new THREE.Mesh(
      new THREE.PlaneGeometry(wFrame - 0.044, hFrame - 0.044),
      new THREE.MeshStandardMaterial({ map: getStairPhotoTex(variant), roughness: 0.74 })
    );
    pic.position.z = 0.014;
    frameGrp.add(pic);
    root.add(mount);
  }
  addTiltedStairPhoto(2.26, 3.44, 0.075, 0.24, 0.30, 0);
  addTiltedStairPhoto(2.84, 4.22, -0.062, 0.24, 0.30, 1);

  // ---- Landing Back Wall (z = 6.38) with Bedroom Doorway & Hinge-Pivoted Bedroom Door ----
  const bDoorX0 = 1.56;
  const bDoorX1 = 2.26;
  const bDoorW = bDoorX1 - bDoorX0; // 0.70
  const bDoorH = 1.90;
  const bDoorY1 = landingY + bDoorH; // 5.10
  const bDoorMidX = (bDoorX0 + bDoorX1) * 0.5; // 1.91

  const addBackWallBlock = (x0, x1, y0, y1) => {
    const bw = x1 - x0;
    const bh = y1 - y0;
    if (bw <= 0.005 || bh <= 0.005) return;
    const g = new THREE.BoxGeometry(bw, bh, 0.14);
    bakeVertexAO(g, () => 0.86);
    const m = new THREE.Mesh(g, stairWallMat);
    m.position.set((x0 + x1) * 0.5, y0 + bh * 0.5, landingZ1 + 0.07);
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
  };
  addBackWallBlock(xRight - 0.12, bDoorX0, landingY, shaftTopY);
  addBackWallBlock(bDoorX1, xLeft + 0.12, landingY, shaftTopY);
  addBackWallBlock(bDoorX0, bDoorX1, bDoorY1, shaftTopY);

  // Bedroom doorframe casing
  const bJambR = new THREE.Mesh(new THREE.BoxGeometry(0.055, bDoorH + 0.05, 0.16), trimMat);
  bJambR.position.set(bDoorX0 - 0.02, landingY + bDoorH * 0.5, landingZ1 + 0.05);
  const bJambL = bJambR.clone();
  bJambL.position.x = bDoorX1 + 0.02;
  const bHeader = new THREE.Mesh(new THREE.BoxGeometry(bDoorW + 0.13, 0.065, 0.16), trimMat);
  bHeader.position.set(bDoorMidX, bDoorY1 + 0.025, landingZ1 + 0.05);
  root.add(bJambR, bJambL, bHeader);

  // Hinged Bedroom Door (hinge at x = bDoorX0 = 1.56, opens inward +Z via negative rotation.y)
  const bedroomDoorPivot = new THREE.Group();
  bedroomDoorPivot.position.set(bDoorX0, landingY, landingZ1 + 0.04);
  root.add(bedroomDoorPivot);

  const bDoorMat = new THREE.MeshStandardMaterial({
    color: '#6b6356',
    roughness: 0.80,
    vertexColors: true,
  });
  const bPanelMat = new THREE.MeshStandardMaterial({
    color: '#8e8474',
    roughness: 0.78,
    vertexColors: true,
  });
  const bDoorSlabGeo = new THREE.BoxGeometry(bDoorW, bDoorH, 0.048);
  bakeVertexAO(bDoorSlabGeo, (_x, y) => lerp(0.82, 0.96, clamp01((y + bDoorH * 0.5) / bDoorH)));
  const bDoorSlab = new THREE.Mesh(bDoorSlabGeo, bDoorMat);
  bDoorSlab.position.set(bDoorW * 0.5, bDoorH * 0.5, 0);
  bDoorSlab.castShadow = true;
  bDoorSlab.receiveShadow = true;
  bedroomDoorPivot.add(bDoorSlab);

  for (const [py, ph] of [[0.46, 0.62], [1.34, 0.66]]) {
    const pan = new THREE.Mesh(new THREE.BoxGeometry(bDoorW - 0.18, ph, 0.062), bPanelMat);
    pan.position.set(bDoorW * 0.5, py, 0);
    bakeVertexAO(pan.geometry, () => 0.88);
    bedroomDoorPivot.add(pan);
  }
  const bKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#b8903e', roughness: 0.35, metalness: 0.72 })
  );
  bKnob.position.set(bDoorW - 0.075, 0.92, -0.042);
  bedroomDoorPivot.add(bKnob);

  // ---- Warm Yellow Bedroom Chamber (#ffcf86) Behind Door & Shadow-Casting Light Strip ----
  const bedDepth = 1.40;
  const bedW = 1.40;
  const bedBackMat = new THREE.MeshBasicMaterial({ color: '#ffcf86', fog: false });
  const bedBack = new THREE.Mesh(new THREE.PlaneGeometry(bedW, bDoorH + 0.40), bedBackMat);
  bedBack.rotation.y = Math.PI;
  bedBack.position.set(bDoorMidX, landingY + bDoorH * 0.5 + 0.05, landingZ1 + bedDepth);
  bedBack.userData.skipAO = true;
  root.add(bedBack);

  const bedFloorMat = new THREE.MeshStandardMaterial({
    color: '#d8a65a',
    emissive: '#ffcf86',
    emissiveIntensity: 0.35,
    roughness: 0.85,
  });
  const bedFloor = new THREE.Mesh(new THREE.PlaneGeometry(bedW, bedDepth), bedFloorMat);
  bedFloor.rotation.x = -Math.PI * 0.5;
  bedFloor.position.set(bDoorMidX, landingY + 0.002, landingZ1 + bedDepth * 0.5);
  root.add(bedFloor);

  const bedSideMat = new THREE.MeshStandardMaterial({
    color: '#e6b872',
    emissive: '#ffcf86',
    emissiveIntensity: 0.45,
    roughness: 0.88,
  });
  for (const sx of [bDoorMidX - bedW * 0.5, bDoorMidX + bedW * 0.5]) {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(bedDepth, bDoorH + 0.40), bedSideMat);
    sw.rotation.y = sx < bDoorMidX ? Math.PI * 0.5 : -Math.PI * 0.5;
    sw.position.set(sx, landingY + bDoorH * 0.5 + 0.05, landingZ1 + bedDepth * 0.5);
    root.add(sw);
  }
  const bedCeil = new THREE.Mesh(new THREE.PlaneGeometry(bedW, bedDepth), bedSideMat);
  bedCeil.rotation.x = Math.PI * 0.5;
  bedCeil.position.set(bDoorMidX, landingY + bDoorH + 0.25, landingZ1 + bedDepth * 0.5);
  root.add(bedCeil);

  // Primary warm yellow spotlight inside bedroom casting the real strip of light through the ajar door gap
  const stairSpot = new THREE.SpotLight('#ffcf86', 7.5, 9.0, Math.PI * 0.34, 0.42, 1.0);
  stairSpot.position.set(bDoorX1 - 0.08, landingY + 1.48, landingZ1 + 0.68);
  stairSpot.target.position.set(midX, floorY + 1.15, zStart + 0.60);
  stairSpot.castShadow = true;
  stairSpot.shadow.mapSize.set(1024, 1024);
  stairSpot.shadow.bias = -0.0006;
  stairSpot.shadow.normalBias = 0.018;
  stairSpot.shadow.radius = 2.8;
  root.add(stairSpot, stairSpot.target);

  // Soft landing bounce light so stair wallpaper, photos, and Grandma's rim read warmly
  const stairBounce = new THREE.PointLight('#ffcf86', 1.4, 5.2, 1.35);
  stairBounce.position.set(midX, landingY + 1.05, landingZ1 - 0.35);
  stairBounce.castShadow = false;
  root.add(stairBounce);

  function setBedroomDoorOpen(angleRad = -0.22) {
    bedroomDoorPivot.rotation.y = angleRad;
  }

  function setBedroomLight(intensity = 1.0) {
    stairSpot.intensity = 7.5 * intensity;
    stairBounce.intensity = 1.4 * intensity;
    const c = new THREE.Color('#ffcf86').multiplyScalar(clamp01(0.45 + 0.55 * intensity));
    bedBackMat.color.copy(c);
    bedFloorMat.emissiveIntensity = 0.35 * intensity;
    bedSideMat.emissiveIntensity = 0.45 * intensity;
  }

  setBedroomDoorOpen(-0.22);

  return {
    root,
    landingY,
    landingZ: landingZ0,
    bedroomDoorZ: landingZ1,
    stairSpot,
    stairBounce,
    setBedroomDoorOpen,
    setBedroomLight,
  };
}

// ---------- 3. makeBackPorch(opts) ----------
/**
 * Builds the back farmhouse porch outside the back door (+Z beyond z = 3.65):
 * white clapboard back wall around the doorway, wooden deck at y = 0.78, threshold sill,
 * porch railings, corner posts, roof overhang, and wooden steps down to ground level y = 0.
 */
export function makeBackPorch(opts = {}) {
  const root = new THREE.Group();
  root.name = 'backPorch';

  const deckY = 0.78;
  const wallZ = 3.81;
  const deckZ1 = 5.15;
  const xL = -2.45;
  const xR = 1.32;
  const deckW = xR - xL;
  const deckD = deckZ1 - wallZ;
  const deckCX = (xL + xR) * 0.5;
  const deckCZ = (wallZ + deckZ1) * 0.5;

  const clapMat = new THREE.MeshStandardMaterial({
    map: getClapboardTex('#dcd8cd', 14),
    roughness: 0.86,
    vertexColors: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#d4d0c4',
    roughness: 0.78,
    vertexColors: true,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    map: getWoodTexture('#5a4839'),
    roughness: 0.88,
    vertexColors: true,
  });

  // Back exterior clapboard wall around doorway (door opening is x in [-1.11, -0.21], y in [0.80, 2.88])
  const addExtWall = (x0, x1, y0, y1) => {
    const bw = x1 - x0;
    const bh = y1 - y0;
    if (bw <= 0.01 || bh <= 0.01) return;
    const g = new THREE.BoxGeometry(bw, bh, 0.08);
    bakeVertexAO(g, () => 0.90);
    const m = new THREE.Mesh(g, clapMat);
    m.position.set((x0 + x1) * 0.5, y0 + bh * 0.5, wallZ + 0.03);
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
  };
  addExtWall(-2.51, -1.11, 0, 3.62);
  addExtWall(-0.21, 1.38, 0, 3.62);
  addExtWall(-1.11, -0.21, 2.88, 3.62);

  // Threshold sill & porch deck
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.04, 0.24), deckMat);
  sill.position.set(-0.66, 0.79, 3.74);
  sill.receiveShadow = true;
  root.add(sill);

  const deckGeo = new THREE.BoxGeometry(deckW, 0.10, deckD, 4, 1, 4);
  bakeVertexAO(deckGeo, () => 0.88);
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.set(deckCX, deckY - 0.05, deckCZ);
  deck.receiveShadow = true;
  deck.castShadow = true;
  root.add(deck);

  const skirt = new THREE.Mesh(
    new THREE.BoxGeometry(deckW - 0.14, deckY - 0.08, deckD - 0.10),
    new THREE.MeshStandardMaterial({ color: '#3b332b', roughness: 0.94 })
  );
  skirt.position.set(deckCX, (deckY - 0.08) * 0.5, deckCZ);
  root.add(skirt);

  // Porch posts & roof overhang
  const roofY = deckY + 2.65;
  for (const px of [xL + 0.10, -1.26, -0.06, xR - 0.10]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, roofY - deckY, 0.11), trimMat);
    post.position.set(px, deckY + (roofY - deckY) * 0.5, deckZ1 - 0.08);
    bakeVertexAO(post.geometry, () => 0.90);
    post.castShadow = true;
    root.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.18, 0.14), trimMat);
  beam.position.set(deckCX, roofY - 0.04, deckZ1 - 0.08);
  bakeVertexAO(beam.geometry, () => 0.88);
  root.add(beam);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(deckW + 0.24, 0.14, deckD + 0.30),
    new THREE.MeshStandardMaterial({ color: '#353130', roughness: 0.92 })
  );
  roof.position.set(deckCX, roofY + 0.12, deckCZ + 0.08);
  roof.rotation.x = 0.08;
  roof.castShadow = true;
  root.add(roof);

  // Porch railings flanking the central steps opening x in [-1.26, -0.06]
  function addBackRail(x0, x1) {
    const len = Math.abs(x1 - x0);
    const cx = (x0 + x1) * 0.5;
    const rz = deckZ1 - 0.08;
    const railH = 0.78;
    const topR = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.08), trimMat);
    topR.position.set(cx, deckY + railH, rz);
    const botR = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.06), trimMat);
    botR.position.set(cx, deckY + 0.10, rz);
    root.add(topR, botR);

    const cnt = Math.max(2, Math.floor(len / 0.14));
    for (let i = 1; i < cnt; i++) {
      const bal = new THREE.Mesh(new THREE.BoxGeometry(0.032, railH - 0.12, 0.032), trimMat);
      bal.position.set(lerp(x0, x1, i / cnt), deckY + 0.10 + (railH - 0.12) * 0.5, rz);
      bal.castShadow = true;
      root.add(bal);
    }
  }
  addBackRail(xL + 0.10, -1.26);
  addBackRail(-0.06, xR - 0.10);

  // Steps descending to ground y = 0 at z = 5.15..6.05
  const stepCount = 3;
  const stepRise = deckY / stepCount;
  const stepDepth = 0.28;
  for (let s = 0; s < stepCount; s++) {
    const sy = deckY - (s + 1) * stepRise;
    const sz = deckZ1 + (s + 0.5) * stepDepth;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, stepDepth + 0.03), deckMat);
    tread.position.set(-0.66, sy + stepRise - 0.025, sz);
    tread.castShadow = true;
    tread.receiveShadow = true;
    root.add(tread);
  }

  return { root, deckY };
}

// ---------- 4. makeGrandma(opts) ----------
function getGrandmaSkinMap(skinHex = '#e6ba9a') {
  return cached(`grandmaSkin_v2_${skinHex}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = skinHex;
      g.fillRect(0, 0, w, h);
      const blush = (cx, cy, rx, ry, col0, col1) => {
        g.save();
        g.translate(cx, cy);
        g.scale(1, ry / rx);
        const gr = g.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
        gr.addColorStop(0, col0);
        gr.addColorStop(1, col1);
        g.fillStyle = gr;
        g.beginPath();
        g.arc(0, 0, rx, 0, Math.PI * 2);
        g.fill();
        g.restore();
      };
      // Warm rosy cheeks & gentle nose tip warmth
      blush(w * 0.365, h * 0.555, 30, 22, 'rgba(220, 96, 86, 0.38)', 'rgba(220, 96, 86, 0)');
      blush(w * 0.635, h * 0.555, 30, 22, 'rgba(220, 96, 86, 0.38)', 'rgba(220, 96, 86, 0)');
      blush(w * 0.50, h * 0.535, 14, 12, 'rgba(222, 114, 98, 0.22)', 'rgba(222, 114, 98, 0)');

      // Soft eye-socket warmth
      blush(w * 0.435, h * 0.478, 17, 12, 'rgba(98, 56, 38, 0.18)', 'rgba(98, 56, 38, 0)');
      blush(w * 0.565, h * 0.478, 17, 12, 'rgba(98, 56, 38, 0.18)', 'rgba(98, 56, 38, 0)');

      // Soft age wrinkles / crow's-feet at outer eye corners & gentle under-eye creases
      g.strokeStyle = 'rgba(104, 58, 38, 0.38)';
      g.lineWidth = 1.6;
      g.lineCap = 'round';
      for (const s of [-1, 1]) {
        const ex = w * (0.5 + s * 0.098);
        const ey = h * 0.478;
        for (const dy of [-4.5, 0, 4.8]) {
          g.beginPath();
          g.moveTo(ex, ey + dy * 0.4);
          g.lineTo(ex + s * 11, ey + dy * 1.15);
          g.stroke();
        }
        // Soft curved under-eye crease
        g.beginPath();
        g.arc(w * (0.5 + s * 0.064), h * 0.486, 13, 0.25 * Math.PI, 0.75 * Math.PI);
        g.stroke();
      }
      // Faint gentle forehead worry lines
      g.strokeStyle = 'rgba(104, 58, 38, 0.18)';
      g.lineWidth = 1.2;
      for (const fy of [0.392, 0.410]) {
        g.beginPath();
        g.moveTo(w * 0.455, h * fy);
        g.quadraticCurveTo(w * 0.50, h * (fy - 0.004), w * 0.545, h * fy);
        g.stroke();
      }
    }, { srgb: true })
  );
}

function getGrandmaHairTex(baseHex = '#dcdad2') {
  return cached(`grandmaHairTex_v2_${baseHex}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(882);
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      // Fine silver-white hair strands flowing cleanly along sweep direction (U), never horizontal forehead bands
      for (let i = 0; i < 860; i++) {
        const y = rng() * h;
        const x0 = rng() * w;
        const len = 34 + rng() * 82;
        const tone = rng();
        if (tone > 0.62) g.strokeStyle = 'rgba(250, 248, 244, 0.34)';
        else if (tone > 0.24) g.strokeStyle = 'rgba(196, 193, 186, 0.26)';
        else g.strokeStyle = 'rgba(142, 138, 132, 0.22)';
        g.lineWidth = 0.7 + rng() * 0.9;
        g.beginPath();
        g.moveTo(x0, y);
        g.quadraticCurveTo(x0 + len * 0.5, y + (rng() - 0.5) * 3, x0 + len, y + (rng() - 0.5) * 5);
        g.stroke();
      }
      const softGrad = g.createLinearGradient(0, 0, 0, h);
      softGrad.addColorStop(0.0, 'rgba(128, 124, 118, 0.14)');
      softGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.05)');
      softGrad.addColorStop(1.0, 'rgba(116, 112, 106, 0.16)');
      g.fillStyle = softGrad;
      g.fillRect(0, 0, w, h);
    }, { srgb: true, repeat: [1.2, 1.0] })
  );
}

function getGrandmaHairNormalMap() {
  return cached('grandmaHairNormal_v2', () =>
    canvasTex(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const v = y / h;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const wave1 = Math.sin(v * Math.PI * 2 * 38 + Math.sin(u * Math.PI * 3) * 0.8);
          const wave2 = Math.sin(v * Math.PI * 2 * 76 + u * 4.0) * 0.35;
          const ny = Math.max(-0.55, Math.min(0.55, wave1 * 0.26 + wave2 * 0.14));
          const nx = Math.sin(u * Math.PI * 10 + v * 4.0) * 0.04;
          const i = (y * w + x) * 4;
          img.data[i] = Math.round(128 + 127 * nx);
          img.data[i + 1] = Math.round(128 + 127 * ny);
          img.data[i + 2] = 246;
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    }, { srgb: false, repeat: [1.2, 1.0] })
  );
}

function getGrandmaIrisTex() {
  return cached('grandmaIris_v1', () =>
    canvasTex(128, 128, (g, w, h) => {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const r = w * 0.48;
      const gr = g.createRadialGradient(cx, cy, r * 0.16, cx, cy, r);
      gr.addColorStop(0.0, '#7c8d94');
      gr.addColorStop(0.55, '#54666e');
      gr.addColorStop(1.0, '#2c363b');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }, { srgb: true })
  );
}

function getNightgownTex(baseHex = '#e2dcd0') {
  return cached(`nightgownTex_v2_${baseHex}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(4119);
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < w; i += 4) {
        g.fillStyle = 'rgba(255,252,244,0.06)';
        g.fillRect(i, 0, 1, h);
        g.fillRect(0, i, w, 1);
      }
      g.fillStyle = 'rgba(130, 118, 112, 0.12)';
      for (let y = 16; y < h; y += 32) {
        for (let x = 16; x < w; x += 32) {
          g.beginPath();
          g.arc(x + ((y / 32) % 2) * 16, y, 2.0, 0, Math.PI * 2);
          g.fill();
        }
      }
      for (let i = 0; i < 650; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(255,250,242,0.06)' : 'rgba(60,52,44,0.05)';
        g.fillRect(rng() * w, rng() * h, 2, 2);
      }
    }, { srgb: true, repeat: [3, 3] })
  );
}

function getLilacShawlTex(baseHex = '#a68cab') {
  return cached(`lilacShawlTex_v1_${baseHex}`, () =>
    canvasTex(256, 256, (g, w, h) => {
      const rng = createRng(5204);
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      // Soft knitted dusty-lilac heather texture & subtle diagonal knit stitches
      for (let y = 0; y < h; y += 6) {
        for (let x = 0; x < w; x += 8) {
          const v = rng();
          g.fillStyle = v > 0.55 ? 'rgba(226, 206, 232, 0.14)' : 'rgba(72, 54, 78, 0.12)';
          g.fillRect(x + ((y / 6) % 2) * 3, y, 3, 2);
        }
      }
      for (let i = 0; i < 500; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(232, 214, 236, 0.08)' : 'rgba(64, 48, 70, 0.07)';
        g.beginPath();
        g.arc(rng() * w, rng() * h, 2 + rng() * 6, 0, Math.PI * 2);
        g.fill();
      }
    }, { srgb: true, repeat: [2.5, 2.0] })
  );
}

/**
 * Builds Grandma (~1.54 m tall, small and round):
 * Soft grey-white center-parted hair swept in smooth wings over her ears into a large top-back round bun,
 * round older face with small round wire glasses, thin pale worried eyebrows, rosy cheeks, eye wrinkles,
 * small mouth, closed nightgown collar with small lace ruffle around neck, knitted dusty-lilac shawl
 * with visible folds and fringe draped over rounded shoulders and closed at chest, and both arms emerging clearly.
 */
export function makeGrandma(opts = {}) {
  const skinHex = opts.skinColor || '#e6ba9a';
  const hairHex = opts.hairColor || '#dcdad2';
  const gownHex = opts.gownColor || '#e2dcd0';
  const shawlHex = opts.shawlColor || '#a68cab';

  const root = new THREE.Group();
  root.name = 'grandma';

  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.80, metalness: 0.0 });
  const headSkinMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getGrandmaSkinMap(skinHex),
    roughness: 0.80,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getGrandmaHairTex(hairHex),
    normalMap: getGrandmaHairNormalMap(),
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughness: 0.72,
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  const gownMat = new THREE.MeshStandardMaterial({
    map: getNightgownTex(gownHex),
    normalMap: getKnitNormalMap(26, [3, 3]),
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughness: 0.86,
    side: THREE.DoubleSide,
    vertexColors: true,
  });
  const laceCollarMat = new THREE.MeshStandardMaterial({
    color: '#f2ece0',
    normalMap: getKnitNormalMap(38, [4, 2]),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.88,
    side: THREE.DoubleSide,
    vertexColors: true,
  });
  const shawlMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getLilacShawlTex(shawlHex),
    normalMap: getKnitNormalMap(34, [4, 2.5]),
    normalScale: new THREE.Vector2(0.56, 0.56),
    roughness: 0.86,
    side: THREE.DoubleSide,
    vertexColors: true,
  });
  const fringeMat = new THREE.MeshStandardMaterial({
    color: '#b49cb8',
    roughness: 0.88,
    vertexColors: true,
  });
  const slipperMat = new THREE.MeshStandardMaterial({ color: '#5c4b4a', roughness: 0.84 });

  // Small, round proportions: pelvis y = 0.72, torso 0.48, neck/head 0.34 => ~1.54 m tall
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.72, 0);
  root.add(pelvis);

  const torso = new THREE.Group();
  pelvis.add(torso);

  // Full ankle-length pale nightgown closed completely up around the neck (y = -0.68..+0.495)
  const gownPts = [
    new THREE.Vector2(0.002, 0.495),
    new THREE.Vector2(0.056, 0.495),
    new THREE.Vector2(0.072, 0.474),
    new THREE.Vector2(0.132, 0.448),
    new THREE.Vector2(0.168, 0.365),
    new THREE.Vector2(0.184, 0.220),
    new THREE.Vector2(0.198, 0.050),
    new THREE.Vector2(0.220, -0.220),
    new THREE.Vector2(0.246, -0.520),
    new THREE.Vector2(0.260, -0.680),
  ];
  const gownGeo = new THREE.LatheGeometry(gownPts, 44);
  const gp = gownGeo.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    let x = gp.getX(i);
    const y = gp.getY(i);
    let z = gp.getZ(i);
    const ang = Math.atan2(z, x);
    const skirtF = clamp01((0.28 - y) / 0.96);
    const folds = 1.0 + skirtF * (0.075 * Math.sin(ang * 9.0) + 0.032 * Math.cos(ang * 15.0));
    x *= 1.04 * folds;
    z *= 0.92 * folds;
    if (y > 0.16 && y < 0.46) z += (y - 0.16) * 0.04;
    gp.setXYZ(i, x, y, z);
  }
  gownGeo.computeVertexNormals();
  bakeVertexAO(gownGeo, (x, y, z) => {
    const ang = Math.atan2(z, x);
    const skirtF = clamp01((0.28 - y) / 0.96);
    const foldAo = 1.0 - skirtF * 0.16 * (0.5 - 0.5 * Math.sin(ang * 9.0));
    const hemAo = y < -0.56 ? lerp(1.0, 0.78, clamp01((-0.56 - y) / 0.12)) : 1.0;
    return foldAo * hemAo;
  });
  const gownMesh = new THREE.Mesh(gownGeo, gownMat);
  gownMesh.castShadow = true;
  gownMesh.receiveShadow = true;
  torso.add(gownMesh);

  // ---- Nightgown Collar with Small Lace Ruffle Snug Around the Neck (Closes Neck/Chin Gap) ----
  const laceCols = 64;
  const laceRows = 5;
  const lacePos = [];
  const laceUv = [];
  const laceAo = [];
  const laceIdx = [];
  for (let ir = 0; ir <= laceRows; ir++) {
    const v = ir / laceRows; // 0 = snug neck band top, 1 = outer scalloped ruffle edge
    for (let ic = 0; ic <= laceCols; ic++) {
      const u = ic / laceCols;
      const ang = u * Math.PI * 2;
      const pleat = Math.sin(ang * 22.0) * 0.0075 * smooth(v);
      const scallop = Math.abs(Math.sin(ang * 11.0)) * 0.005 * v * v;
      const r = lerp(0.060, 0.094 + scallop, smooth(v));
      const rx = r * 1.04;
      const rz = r * 0.96;
      const yBase = lerp(0.492, 0.460, Math.pow(v, 0.85)) + pleat;
      const frontTilt = Math.cos(ang) * 0.008 * v; // tilts slightly down at front throat
      lacePos.push(Math.sin(ang) * rx, yBase - frontTilt, Math.cos(ang) * rz + 0.022);
      laceUv.push(u * 4.0, v);
      const ao = lerp(0.86, 1.02, v) * (0.90 + 0.10 * Math.sin(ang * 22.0));
      laceAo.push(ao, ao, ao);
    }
  }
  const lStride = laceCols + 1;
  for (let ir = 0; ir < laceRows; ir++) {
    for (let ic = 0; ic < laceCols; ic++) {
      const a = ir * lStride + ic;
      const b = a + 1;
      const c = a + lStride;
      const d = c + 1;
      laceIdx.push(a, c, b, b, c, d);
    }
  }
  const laceGeo = new THREE.BufferGeometry();
  laceGeo.setAttribute('position', new THREE.Float32BufferAttribute(lacePos, 3));
  laceGeo.setAttribute('uv', new THREE.Float32BufferAttribute(laceUv, 2));
  laceGeo.setAttribute('color', new THREE.Float32BufferAttribute(laceAo, 3));
  laceGeo.setIndex(laceIdx);
  laceGeo.computeVertexNormals();
  const laceCollar = new THREE.Mesh(laceGeo, laceCollarMat);
  laceCollar.castShadow = true;
  torso.add(laceCollar);

  // Small pearl button closing the lace collar at the front throat
  const pearlMat = new THREE.MeshStandardMaterial({ color: '#f5f1e8', roughness: 0.30 });
  const throatPearl = new THREE.Mesh(new THREE.SphereGeometry(0.0078, 12, 10), pearlMat);
  throatPearl.position.set(0, 0.464, 0.094);
  torso.add(throatPearl);

  // ---- Knitted Dusty-Lilac Shawl Draped Over Rounded Shoulders, Closed at Chest, with Visible Folds & Fringe ----
  const shCols = 64;
  const shRows = 16;
  const shPos = [];
  const shUv = [];
  const shAo = [];
  const shIdx = [];

  function shawlPoint(ang, v) {
    // ang = 0 is front center (+Z), +-PI is back (-Z)
    const sa = Math.sin(ang);
    const ca = Math.cos(ang);

    // Hem drop varies around body: lower point at chest front (0.14) and back (0.12), arched over sides (0.24) for arms
    const sideArmArch = Math.exp(-Math.pow((Math.abs(ang) - Math.PI * 0.52) / 0.46, 2));
    const frontPoint = Math.exp(-Math.pow(ang / 0.72, 2));
    const backPoint = Math.exp(-Math.pow((Math.PI - Math.abs(ang)) / 0.90, 2));
    const yTop = 0.462 - frontPoint * 0.014;
    const yBot = lerp(0.165, 0.255, sideArmArch) - frontPoint * 0.040 - backPoint * 0.045;
    const yBase = lerp(yTop, yBot, v);

    // Rounded sloping shoulder contour hugging neck at top and draping smoothly over rounded shoulders & upper arms
    const shoulderRound = Math.sin(Math.pow(v, 0.62) * Math.PI * 0.62);
    const rx = lerp(0.084, 0.215, Math.pow(v, 0.66)) + shoulderRound * 0.022;
    const rz = lerp(0.080, 0.190, Math.pow(v, 0.68)) + shoulderRound * 0.016;

    // Visible knitted drape folds + subtle crossed overlap down front chest
    const foldWave = (0.010 * Math.sin(ang * 9.0 + v * 1.4) + 0.005 * Math.cos(ang * 15.0 - v * 2.0)) * smooth(clamp01((v - 0.12) / 0.65));
    const frontOverlap = frontPoint * (sa >= 0 ? 0.010 : -0.002) * smooth(clamp01((v - 0.15) / 0.55));
    const hemScallop = v > 0.75 ? Math.sin(ang * 16.0) * 0.006 * ((v - 0.75) / 0.25) : 0;

    const px = sa * (rx + foldWave);
    const py = yBase + hemScallop;
    const pz = ca * (rz + foldWave) + 0.014 + frontOverlap;
    return [px, py, pz, foldWave];
  }

  for (let ir = 0; ir <= shRows; ir++) {
    const v = ir / shRows;
    for (let ic = 0; ic <= shCols; ic++) {
      const u = ic / shCols;
      const ang = (u * 2 - 1) * Math.PI;
      const [px, py, pz, foldWave] = shawlPoint(ang, v);
      shPos.push(px, py, pz);
      shUv.push(u * 2.0, v);
      const foldAo = clamp01(0.92 + foldWave * 9.5);
      const collarEdgeAo = v < 0.10 ? lerp(0.86, 1.0, v / 0.10) : 1.0;
      const hemEdgeAo = v > 0.88 ? lerp(1.0, 0.88, (v - 0.88) / 0.12) : 1.0;
      const ao = foldAo * collarEdgeAo * hemEdgeAo;
      shAo.push(ao, ao, ao);
    }
  }
  const sStride = shCols + 1;
  for (let ir = 0; ir < shRows; ir++) {
    for (let ic = 0; ic < shCols; ic++) {
      const a = ir * sStride + ic;
      const b = a + 1;
      const c = a + sStride;
      const d = c + 1;
      shIdx.push(a, c, b, b, c, d);
    }
  }
  const shawlGeo = new THREE.BufferGeometry();
  shawlGeo.setAttribute('position', new THREE.Float32BufferAttribute(shPos, 3));
  shawlGeo.setAttribute('uv', new THREE.Float32BufferAttribute(shUv, 2));
  shawlGeo.setAttribute('color', new THREE.Float32BufferAttribute(shAo, 3));
  shawlGeo.setIndex(shIdx);
  shawlGeo.computeVertexNormals();
  const shawlMesh = new THREE.Mesh(shawlGeo, shawlMat);
  shawlMesh.castShadow = true;
  shawlMesh.receiveShadow = true;
  torso.add(shawlMesh);

  // Diagonal knitted lapel fold & small pearl/silver brooch closing the shawl at the chest
  const lapelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.048, 0.448, 0.088),
    new THREE.Vector3(-0.014, 0.382, 0.174),
    new THREE.Vector3(0.016, 0.285, 0.205),
    new THREE.Vector3(0.032, 0.145, 0.206),
  ]);
  const lapelGeo = new THREE.TubeGeometry(lapelCurve, 18, 0.014, 8, false);
  bakeVertexAO(lapelGeo, () => 0.98);
  const lapelFold = new THREE.Mesh(lapelGeo, shawlMat);
  lapelFold.scale.set(1.2, 1.0, 0.55);
  lapelFold.castShadow = true;
  torso.add(lapelFold);

  const broochMat = new THREE.MeshStandardMaterial({ color: '#d8d2c6', roughness: 0.26, metalness: 0.65 });
  const brooch = new THREE.Mesh(new THREE.SphereGeometry(0.011, 14, 10), broochMat);
  brooch.scale.set(1.15, 0.92, 0.45);
  brooch.position.set(-0.004, 0.365, 0.184);
  torso.add(brooch);

  // Knitted yarn fringe tassels hanging around the bottom hem of the shawl
  const fringeRng = createRng(7314);
  const fringeCount = 56;
  const tasselGeo = new THREE.ConeGeometry(0.0046, 0.056, 5);
  tasselGeo.rotateX(Math.PI);
  bakeVertexAO(tasselGeo, (_x, y) => lerp(0.84, 1.02, clamp01((y + 0.028) / 0.056)));
  const knotGeo = new THREE.SphereGeometry(0.0052, 6, 5);
  bakeVertexAO(knotGeo, () => 0.92);

  for (let fi = 0; fi < fringeCount; fi++) {
    const ang = ((fi / fringeCount) * 2 - 1) * Math.PI;
    const [hx, hy, hz] = shawlPoint(ang, 1.0);
    const knot = new THREE.Mesh(knotGeo, fringeMat);
    knot.position.set(hx, hy - 0.002, hz);
    torso.add(knot);

    const tassel = new THREE.Mesh(tasselGeo, fringeMat);
    const lenScale = 0.85 + fringeRng() * 0.32;
    tassel.scale.set(1.0, lenScale, 1.0);
    tassel.position.set(hx * 1.01, hy - 0.028 * lenScale, hz * 1.01);
    tassel.rotation.set((fringeRng() - 0.5) * 0.14, 0, (fringeRng() - 0.5) * 0.14);
    tassel.castShadow = true;
    torso.add(tassel);
  }

  // ---- Arms (Nightgown Sleeves Emerging Cleanly from Beneath the Shawl + Older Hands) ----
  function buildGrandmaArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.168, 0.380, 0.012);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.140, 10, 18), gownMat);
    upper.position.set(0, -0.095, 0);
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.200, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.135, 10, 18), gownMat);
    forearm.position.set(0, -0.090, 0);
    forearm.castShadow = true;
    elbow.add(forearm);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.037, 0.030, 16), laceCollarMat);
    cuff.position.set(0, -0.172, 0);
    elbow.add(cuff);

    const hand = new THREE.Group();
    hand.position.set(0, -0.192, 0);
    elbow.add(hand);

    const palmGeo = new THREE.SphereGeometry(0.032, 16, 12);
    palmGeo.scale(0.95, 1.02, 0.52);
    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.position.set(0, -0.024, 0);
    palm.castShadow = true;
    hand.add(palm);

    const fSpecs = [
      [-0.018, -0.046, -0.002, 0.016, 0.0080, -0.08],
      [-0.006, -0.049, -0.002, 0.018, 0.0084, -0.02],
      [0.007, -0.048, -0.002, 0.017, 0.0082, 0.04],
      [0.018, -0.044, -0.001, 0.014, 0.0076, 0.09],
    ];
    for (const [fx, fy, fz, len, rad, rz] of fSpecs) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 6, 10), skinMat);
      f.position.set(fx * side, fy, fz);
      f.rotation.set(0.32, 0, rz * side);
      f.castShadow = true;
      hand.add(f);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0086, 0.018, 6, 10), skinMat);
    thumb.position.set(-0.025 * side, -0.028, -0.009);
    thumb.rotation.set(0.28, 0, -0.50 * side);
    hand.add(thumb);

    return { shoulder, elbow, hand };
  }

  const armLParts = buildGrandmaArm(1);
  const armRParts = buildGrandmaArm(-1);
  torso.add(armLParts.shoulder, armRParts.shoulder);

  // ---- Legs & Soft Slippers Touching y = 0 ----
  function buildGrandmaLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.085, -0.02, 0);

    const knee = new THREE.Group();
    knee.position.set(0, -0.34, 0);
    hip.add(knee);

    const foot = new THREE.Group();
    foot.position.set(0, -0.32, 0.02);
    knee.add(foot);

    const slipper = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.105, 8, 14), slipperMat);
    slipper.rotation.x = Math.PI * 0.5;
    slipper.scale.set(1.04, 1.0, 0.72);
    slipper.position.set(0, -0.006, 0.032);
    slipper.castShadow = true;
    foot.add(slipper);

    const sole = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.049, 0.108, 6, 12),
      new THREE.MeshStandardMaterial({ color: '#2b2220', roughness: 0.88 })
    );
    sole.rotation.x = Math.PI * 0.5;
    sole.scale.set(1.06, 1.0, 0.28);
    sole.position.set(0, -0.026, 0.034);
    foot.add(sole);

    return { hip, knee, foot };
  }

  const legLParts = buildGrandmaLeg(1);
  const legRParts = buildGrandmaLeg(-1);
  pelvis.add(legLParts.hip, legRParts.hip);

  // ---- Neck + Round Softer Older Head + Round Wire Glasses + Swept Silver-White Wings & High Round Bun ----
  const head = new THREE.Group();
  head.position.set(0, 0.475, 0.022);
  torso.add(head);

  const neckGeo = new THREE.CylinderGeometry(0.056, 0.068, 0.075, 20, 3);
  bakeVertexAO(neckGeo, (_x, y) => lerp(0.92, 0.86, clamp01((y + 0.037) / 0.075)));
  const neckMat = skinMat.clone();
  neckMat.vertexColors = true;
  const neck = new THREE.Mesh(neckGeo, neckMat);
  neck.position.set(0, 0.006, 0.004);
  head.add(neck);

  const headR = 0.140;
  const headGeo = new THREE.SphereGeometry(headR, 64, 48);
  headGeo.rotateY(-Math.PI * 0.5);
  const hp = headGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    let x = hp.getX(i) * 1.05;
    let y = hp.getY(i) * 0.99;
    let z = hp.getZ(i) * 0.98;

    // Soft fuller older cheeks & rounded jawline
    const cheekBand = Math.exp(-Math.pow((y + 0.024) / 0.058, 2));
    x *= 1.0 + 0.08 * cheekBand;
    if (z > 0.02) {
      const cheekApple = Math.exp(-Math.pow((Math.abs(x) - 0.058) / 0.038, 2)) * cheekBand;
      z += cheekApple * 0.009;
    }
    if (z > 0.04) {
      const ed = Math.hypot((Math.abs(x) - 0.046) / 0.030, (y - 0.014) / 0.022);
      if (ed < 1.3) z -= Math.exp(-ed * ed * 1.6) * 0.008;
    }
    if (y < -0.04) {
      const t = clamp01((-0.04 - y) / 0.10);
      x *= 1 - 0.08 * t;
      z += 0.010 * Math.exp(-(x * x) / 0.0032) * t;
    }
    // Soft older button nose
    if (z > 0.06) {
      const nxd = x / 0.018;
      const nyd = (y + 0.012) / 0.020;
      const nd2 = nxd * nxd + nyd * nyd;
      if (nd2 < 3.6) {
        const nb = Math.exp(-nd2 * 1.2);
        z += nb * 0.020;
        y -= nb * 0.004;
      }
    }
    hp.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();

  const headMesh = new THREE.Mesh(headGeo, headSkinMat);
  headMesh.position.set(0, 0.156, 0.008);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Soft C-shaped ears
  const earMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinHex).lerp(new THREE.Color('#cc7a62'), 0.24),
    roughness: 0.78,
  });
  for (const s of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(s * 0.146, 0.150, -0.004);
    eg.rotation.y = s * 0.28;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.009, 10, 18, Math.PI * 1.48), earMat);
    rim.rotation.z = s > 0 ? -Math.PI * 0.74 : Math.PI * 0.26;
    rim.scale.set(0.84, 1.20, 0.70);
    eg.add(rim);
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), earMat);
    lobe.scale.set(0.56, 1.12, 0.66);
    lobe.position.set(-s * 0.003, -0.014, 0.001);
    eg.add(lobe);
    head.add(eg);
  }

  // Same Eye Construction as makeGrandpa
  const scleraMat = new THREE.MeshStandardMaterial({ color: '#edeae2', roughness: 0.34 });
  const irisMat = new THREE.MeshStandardMaterial({ map: getGrandmaIrisTex(), roughness: 0.26 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#070809', roughness: 0.14 });
  const highlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const lidLineMat = new THREE.MeshStandardMaterial({ color: '#463226', roughness: 0.55 });

  function buildGrandmaEye(side) {
    const eyeRoot = new THREE.Group();
    eyeRoot.position.set(side * 0.047, 0.170, 0.120);
    eyeRoot.rotation.y = side * 0.12;
    head.add(eyeRoot);

    const R = 0.025;
    const eyeShape = new THREE.Group();
    eyeShape.scale.set(1.02, 0.92, 0.66);
    eyeRoot.add(eyeShape);

    eyeShape.add(new THREE.Mesh(new THREE.SphereGeometry(R, 24, 18), scleraMat));
    const gaze = new THREE.Group();
    eyeShape.add(gaze);

    const irisAng = 0.68;
    const irisR = R * 1.012;
    const irisGeo = new THREE.SphereGeometry(irisR, 22, 14, 0, Math.PI * 2, 0, irisAng);
    irisGeo.rotateX(Math.PI * 0.5);
    const irisUv = irisGeo.attributes.uv;
    const irisPos = irisGeo.attributes.position;
    const irisRim = irisR * Math.sin(irisAng);
    for (let i = 0; i < irisPos.count; i++) {
      irisUv.setXY(i, 0.5 + (irisPos.getX(i) / irisRim) * 0.48, 0.5 + (irisPos.getY(i) / irisRim) * 0.48);
    }
    irisUv.needsUpdate = true;
    gaze.add(new THREE.Mesh(irisGeo, irisMat));

    const pupilGeo = new THREE.SphereGeometry(R * 1.02, 18, 12, 0, Math.PI * 2, 0, 0.34);
    pupilGeo.rotateX(Math.PI * 0.5);
    gaze.add(new THREE.Mesh(pupilGeo, pupilMat));

    const spec = new THREE.Mesh(new THREE.SphereGeometry(0.0038, 10, 8), highlightMat);
    spec.scale.set(1, 1, 0.45);
    spec.position.set(-0.0065, 0.0060, R * 0.96);
    gaze.add(spec);

    const upperLidPivot = new THREE.Group();
    eyeShape.add(upperLidPivot);
    const lidGeo = new THREE.SphereGeometry(R * 1.036, 20, 10, 0, Math.PI * 2, 0, 1.22);
    const lidHood = new THREE.Mesh(lidGeo, skinMat);
    lidHood.rotation.x = -0.36;
    upperLidPivot.add(lidHood);

    const lidLinePts = [];
    for (let i = 0; i <= 12; i++) {
      const u = (i / 12) * 2 - 1;
      const lx = u * R * 0.92;
      const ly = R * (0.42 - 0.38 * u * u);
      const lz = Math.sqrt(Math.max(1e-5, (R * 1.04) ** 2 - lx * lx - ly * ly));
      lidLinePts.push(new THREE.Vector3(lx, ly, lz));
    }
    upperLidPivot.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lidLinePts), 14, 0.0020, 6, false),
      lidLineMat
    ));

    return { eyeRoot, gaze, upperLidPivot };
  }

  const eyeL = buildGrandmaEye(1);
  const eyeR = buildGrandmaEye(-1);

  // ---- Small Round Wire Glasses ----
  const wireMat = new THREE.MeshStandardMaterial({
    color: '#c9a65a',
    roughness: 0.24,
    metalness: 0.85,
    envMap: getBrassEnvTex(),
    envMapIntensity: 1.25,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: '#eef4ff',
    transparent: true,
    opacity: 0.11,
    roughness: 0.08,
    metalness: 0.15,
    depthWrite: false,
  });
  const glassesGroup = new THREE.Group();
  head.add(glassesGroup);
  for (const s of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0315, 0.0023, 10, 32), wireMat);
    rim.position.set(s * 0.047, 0.170, 0.145);
    rim.rotation.y = s * 0.10;
    glassesGroup.add(rim);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.0305, 24), lensMat);
    lens.position.set(s * 0.047, 0.170, 0.1445);
    lens.rotation.y = s * 0.10;
    lens.userData.skipAO = true;
    glassesGroup.add(lens);

    // Temple arm curving back over the top of the ear
    const templeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.077, 0.172, 0.142),
      new THREE.Vector3(s * 0.128, 0.173, 0.070),
      new THREE.Vector3(s * 0.142, 0.168, 0.002),
      new THREE.Vector3(s * 0.140, 0.154, -0.022),
    ]);
    glassesGroup.add(new THREE.Mesh(new THREE.TubeGeometry(templeCurve, 14, 0.0018, 6, false), wireMat));
  }
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.016, 0.172, 0.145),
    new THREE.Vector3(0.0, 0.179, 0.151),
    new THREE.Vector3(0.016, 0.172, 0.145),
  ]);
  glassesGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 10, 0.0019, 6, false), wireMat));

  // ---- Thin Pale Curved Eyebrows Raised in Worry ----
  const browMat = new THREE.MeshStandardMaterial({ color: '#e6e4dc', roughness: 0.68 });
  function makeCurvedBrow() {
    const g = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.017, -0.002, -0.002),
      new THREE.Vector3(0.0, 0.0035, 0.002),
      new THREE.Vector3(0.017, -0.002, -0.002),
    ]);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.0036, 8, false), browMat);
    m.scale.set(1.0, 0.9, 0.65);
    g.add(m);
    return g;
  }
  const browL = makeCurvedBrow();
  browL.position.set(0.047, 0.214, 0.130);
  head.add(browL);

  const browR = makeCurvedBrow();
  browR.position.set(-0.047, 0.214, 0.130);
  head.add(browR);

  // ---- Small Gentle Mouth ----
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.088, 0.131);
  head.add(mouthGroup);

  const lipColMat = new THREE.MeshStandardMaterial({ color: '#a85f5a', roughness: 0.72 });
  const closedMouth = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0024, 0.018, 6, 10),
    lipColMat
  );
  closedMouth.rotation.z = Math.PI * 0.5;
  mouthGroup.add(closedMouth);

  const openMouthGroup = new THREE.Group();
  openMouthGroup.visible = false;
  mouthGroup.add(openMouthGroup);

  const openLipRim = new THREE.Mesh(new THREE.TorusGeometry(0.0082, 0.0026, 8, 20), lipColMat);
  openLipRim.scale.set(1.06, 0.85, 0.55);
  openMouthGroup.add(openLipRim);

  const openMouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.0082, 14, 10),
    new THREE.MeshStandardMaterial({ color: '#471a1d', roughness: 0.88 })
  );
  openMouth.scale.set(1.02, 0.82, 0.36);
  openMouth.position.z = -0.001;
  openMouthGroup.add(openMouth);

  // ---- Soft Grey-White Hair: Center-Parted Smooth Wings Over Tops of Ears + Large High Round Bun ----
  const hairGroup = new THREE.Group();
  hairGroup.position.set(0, 0.156, 0.008);
  head.add(hairGroup);

  const skRx = headR * 1.05;
  const skRy = headR * 0.99;
  const skRz = headR * 0.98;

  // 1) Rear skull hair cap (only back & lower-back crown, tucked smoothly inside skull in front so NO forehead brim)
  const rearCapGeo = new THREE.SphereGeometry(headR * 1.04, 42, 32);
  rearCapGeo.rotateY(-Math.PI * 0.5);
  const rcp = rearCapGeo.attributes.position;
  for (let i = 0; i < rcp.count; i++) {
    let x = rcp.getX(i) * 1.05;
    let y = rcp.getY(i) * 0.99;
    let z = rcp.getZ(i) * 0.98;
    const len = Math.hypot(x, y, z) || 1;
    const ny = y / len;
    const nz = z / len;
    // Tuck forward hemisphere (nz > -0.05) and nape bottom (ny < -0.45) smoothly inside the skull
    const frontTuck = smooth(clamp01((nz + 0.05) / 0.35));
    const napeTuck = smooth(clamp01((-ny - 0.38) / 0.25));
    const sc = lerp(1.03, 0.78, Math.max(frontTuck, napeTuck));
    rcp.setXYZ(i, x * sc, y * sc, z * sc);
  }
  rearCapGeo.computeVertexNormals();
  bakeVertexAO(rearCapGeo, (_x, y, z) => (y < -0.02 && z < -0.04 ? 0.84 : 0.98));
  const rearCap = new THREE.Mesh(rearCapGeo, hairMat);
  rearCap.castShadow = true;
  hairGroup.add(rearCap);

  // 2) Two smooth swept-back wings (s = -1, +1) parted in the middle, arching over temples & tops of ears into bun
  function buildSweptWing(side) {
    const nu = 28; // along sweep from center part (0) around temple/ear to back (1)
    const nv = 16; // across wing width from lower hairline (0) up to center-part / crown ridge (1)
    const pos = [];
    const uv = [];
    const cols = [];
    const idx = [];

    for (let iv = 0; iv <= nv; iv++) {
      const v = iv / nv;
      for (let iu = 0; iu <= nu; iu++) {
        const u = iu / nu;

        // Hairline elevation (v=0): highest at center part (0.72), curves softly down over temple/ear-top (0.18), back to nape (0.04)
        const elevBot = u < 0.55
          ? lerp(0.72, 0.16, smooth(u / 0.55))
          : lerp(0.16, 0.02, smooth((u - 0.55) / 0.45));
        // Crown ridge elevation (v=1): curves smoothly over the top of the skull along center part line
        const elevTop = lerp(0.74, 1.46, Math.sin(u * Math.PI * 0.55));
        const elev = lerp(elevBot, elevTop, v);

        // Azimuth angle from +Z: along hairline sweeps from near-center (0.05) over temple/ear (1.55) to back (3.06);
        // along top ridge stays near center part line for front crown, then sweeps into back bun
        const thBot = side * lerp(0.05, 3.06, Math.pow(u, 0.92));
        const thTop = side * lerp(0.025, 2.95, Math.pow(u, 1.45));
        const theta = lerp(thBot, thTop, Math.pow(v, 1.25));

        const nx = Math.cos(elev) * Math.sin(theta);
        const ny = Math.sin(elev);
        const nz = Math.cos(elev) * Math.cos(theta);

        // Smooth pillowy wing volume over temples/sides, tapering cleanly flush at center part & hairline
        const vArch = Math.sin(v * Math.PI);
        const frontPartFade = smooth(clamp01(u / 0.12));
        const backMerge = 1.0 - 0.25 * smooth(clamp01((u - 0.80) / 0.20));
        const wingThick = lerp(-0.002, 0.020 * vArch * backMerge, frontPartFade)
          + 0.012 * Math.sin(u * Math.PI * 0.85) * Math.pow(v, 0.65);

        // Subtle longitudinal sweep wave running along the wing (u direction)
        const sweepWave = 0.0022 * Math.sin(v * Math.PI * 5.0) * vArch * frontPartFade;
        const off = wingThick + sweepWave;

        pos.push(
          (skRx + off) * nx,
          (skRy + off) * ny,
          (skRz + off) * nz
        );
        uv.push(u, v);

        const partShade = v > 0.88 && u < 0.65 ? lerp(1.0, 0.82, (v - 0.88) / 0.12) : 1.0;
        const templeHighlight = 0.96 + 0.06 * vArch;
        const ao = partShade * templeHighlight;
        cols.push(ao, ao, ao);
      }
    }

    const stride = nu + 1;
    for (let iv = 0; iv < nv; iv++) {
      for (let iu = 0; iu < nu; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        if (side > 0) idx.push(a, b, c, b, d, c);
        else idx.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, hairMat);
    mesh.castShadow = true;
    return mesh;
  }

  hairGroup.add(buildSweptWing(1), buildSweptWing(-1));

  // 3) Large Clearly Visible Round Bun on Top of the Back of the Head (Visible Above Crown in Front View!)
  const bunGeo = new THREE.SphereGeometry(0.092, 36, 28);
  const bunPos = bunGeo.attributes.position;
  for (let i = 0; i < bunPos.count; i++) {
    let bx = bunPos.getX(i) * 1.08;
    let by = bunPos.getY(i) * 0.96;
    let bz = bunPos.getZ(i) * 0.92;
    const ang = Math.atan2(by, bx);
    const rad = Math.hypot(bx, by);
    const spiral = 0.0045 * Math.sin(ang * 2.0 + rad * 36.0);
    bz += spiral;
    bunPos.setXYZ(i, bx, by, bz);
  }
  bunGeo.computeVertexNormals();
  bakeVertexAO(bunGeo, (_x, y, z) => {
    const baseAo = y < -0.04 ? lerp(0.84, 1.0, clamp01((y + 0.088) / 0.048)) : 1.0;
    return baseAo * lerp(0.86, 1.04, clamp01((0.08 - z) / 0.16));
  });
  const bun = new THREE.Mesh(bunGeo, hairMat);
  bun.position.set(0, 0.145, -0.086);
  bun.rotation.x = -0.18;
  bun.castShadow = true;
  hairGroup.add(bun);

  function setFace({ eyes = 'normal', brows = 0, mouth = 'closed', look = [0, 0] } = {}) {
    let lidRot = 0.04;
    if (eyes === 'wide') lidRot = -0.12;
    else if (eyes === 'narrow') lidRot = 0.18;
    else if (eyes === 'closed') lidRot = 0.54;
    eyeL.upperLidPivot.rotation.x = lidRot;
    eyeR.upperLidPivot.rotation.x = lidRot;

    const lx = Math.max(-1, Math.min(1, look[0] ?? 0));
    const ly = Math.max(-1, Math.min(1, look[1] ?? 0));
    for (const eye of [eyeL, eyeR]) {
      eye.gaze.rotation.y = lx * 0.28;
      eye.gaze.rotation.x = -ly * 0.22;
    }

    // Worried eyebrows (b < 0): inner ends lift upward and brows raise softly above wire glasses
    const b = Math.max(-1, Math.min(1, brows));
    browL.position.y = 0.214 + (b < 0 ? -b * 0.008 : b * 0.004);
    browR.position.y = browL.position.y;
    browL.rotation.z = b * 0.26;
    browR.rotation.z = -b * 0.26;

    if (mouth === 'open') {
      closedMouth.visible = false;
      openMouthGroup.visible = true;
      openMouthGroup.scale.set(1.02, 0.92, 1.0);
    } else if (mouth === 'o') {
      closedMouth.visible = false;
      openMouthGroup.visible = true;
      openMouthGroup.scale.set(0.76, 0.88, 1.0);
    } else {
      closedMouth.visible = true;
      openMouthGroup.visible = false;
    }
  }

  function setPose(pose = {}) {
    applyPoseToPart(pelvis, pose.pelvisRot, pose.pelvisPos);
    applyPoseToPart(torso, pose.torso);
    applyPoseToPart(head, pose.head);
    applyPoseToPart(armLParts.shoulder, pose.armL);
    applyPoseToPart(armLParts.elbow, pose.forearmL);
    applyPoseToPart(armLParts.hand, pose.handL);
    applyPoseToPart(armRParts.shoulder, pose.armR);
    applyPoseToPart(armRParts.elbow, pose.forearmR);
    applyPoseToPart(armRParts.hand, pose.handR);
    applyPoseToPart(legLParts.hip, pose.legL);
    applyPoseToPart(legLParts.knee, pose.shinL);
    applyPoseToPart(legLParts.foot, pose.footL);
    applyPoseToPart(legRParts.hip, pose.legR);
    applyPoseToPart(legRParts.knee, pose.shinR);
    applyPoseToPart(legRParts.foot, pose.footR);
  }

  setFace();
  return {
    root, pelvis, torso, head,
    armL: armLParts.shoulder, forearmL: armLParts.elbow, handL: armLParts.hand,
    armR: armRParts.shoulder, forearmR: armRParts.elbow, handR: armRParts.hand,
    legL: legLParts.hip, shinL: legLParts.knee, footL: legLParts.foot,
    legR: legRParts.hip, shinR: legRParts.knee, footR: legRParts.foot,
    setFace, setPose,
  };
}

// ---------- 5. makeDoorwaySilhouette() ----------
/**
 * Builds the flat dark cap-and-shoulders silhouette of Grandpa's proportions
 * standing in the lit bedroom doorway behind Grandma in Shot 12.
 * Supports setStep(u) for his slow half-step appearance on "Grandpa's up here with me".
 */
export function makeDoorwaySilhouette() {
  const root = new THREE.Group();
  root.name = 'doorwaySilhouette';

  const silMat = new THREE.MeshStandardMaterial({
    color: '#040406',
    roughness: 0.98,
    metalness: 0.0,
  });

  const fig = new THREE.Group();
  root.add(fig);

  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.92, 10), silMat);
    leg.position.set(s * 0.104, 0.46, 0);
    fig.add(leg);
  }

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.175, 0.60, 14), silMat);
  torso.scale.set(1.12, 1.0, 0.66);
  torso.position.set(0, 1.18, 0);
  fig.add(torso);

  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), silMat);
  shoulderCap.scale.set(1.06, 0.42, 0.62);
  shoulderCap.position.set(0, 1.44, 0);
  fig.add(shoulderCap);

  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.46, 6, 10), silMat);
    arm.position.set(s * 0.235, 1.16, 0);
    arm.rotation.z = s * 0.07;
    fig.add(arm);
  }

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.08, 10), silMat);
  neck.position.set(0, 1.50, 0.01);
  fig.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.146, 18, 14), silMat);
  head.scale.set(0.96, 1.12, 0.94);
  head.position.set(0, 1.66, 0.01);
  fig.add(head);

  const capGroup = new THREE.Group();
  capGroup.position.set(0, 1.72, 0.01);
  capGroup.rotation.set(-0.08, 0.34, 0);
  fig.add(capGroup);

  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.150, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    silMat
  );
  crown.scale.set(1.01, 0.85, 1.05);
  capGroup.add(crown);

  const brimShape = new THREE.Shape();
  brimShape.moveTo(-0.140, 0.0);
  brimShape.bezierCurveTo(-0.145, 0.115, -0.075, 0.185, 0.0, 0.185);
  brimShape.bezierCurveTo(0.075, 0.185, 0.145, 0.115, 0.140, 0.0);
  brimShape.quadraticCurveTo(0.0, 0.056, -0.140, 0.0);
  const brimGeo = new THREE.ExtrudeGeometry(brimShape, { depth: 0.014, bevelEnabled: false });
  brimGeo.rotateX(Math.PI * 0.5);
  const brim = new THREE.Mesh(brimGeo, silMat);
  brim.position.set(0, 0.010, 0.086);
  capGroup.add(brim);

  function setStep(u = 0) {
    const k = smooth(clamp01(u));
    fig.position.set(lerp(0.32, 0.0, k), Math.sin(k * Math.PI) * 0.016, lerp(0.10, 0.0, k));
    fig.rotation.z = Math.sin(k * Math.PI) * 0.025;
  }

  setStep(0);
  return { root, fig, setStep };
}

// ---------- 6. makeEmptyChairPile(grandpaRef) ----------
/**
 * Empty chair prop for Shot 7 / Shot 15:
 * Empty, collapsed red-and-black buffalo check flannel shirt slumped onto the chair seat
 * with fallen-in shoulders, fabric folds, open collar, two flat empty sleeves hanging over
 * the sides of the seat, Grandpa's olive cap tilted on the collar, and golden straw
 * spilling out of the collar, both cuffs, seat, and floorboards underneath.
 */
export function makeEmptyChairPile(grandpaRef) {
  const root = new THREE.Group();
  root.name = 'emptyChairPile';

  let shirtMat = grandpaRef?.torso?.children?.[0]?.material;
  let capMat = null;
  if (grandpaRef?.head) {
    // Match capGroup specifically by (0, 0.228, -0.004) + map texture so we never match browL (white hair at y = 0.220)
    const capGrp = grandpaRef.head.children.find(
      (c) =>
        c.isGroup &&
        Math.abs(c.position.x) < 0.01 &&
        Math.abs(c.position.y - 0.228) < 0.01 &&
        c.position.z < 0 &&
        c.children?.[0]?.material?.map
    );
    if (capGrp?.children?.[0]?.material) capMat = capGrp.children[0].material;
  }
  if (shirtMat) {
    shirtMat = shirtMat.clone();
    shirtMat.side = THREE.DoubleSide;
    shirtMat.roughness = 0.90;
    shirtMat.vertexColors = true;
  } else {
    shirtMat = new THREE.MeshStandardMaterial({
      color: '#9c2520',
      roughness: 0.90,
      side: THREE.DoubleSide,
      vertexColors: true,
    });
  }
  if (capMat) {
    capMat = capMat.clone();
    // Olive-green calibration (#6b6a3a range on screen under warm overhead lamp, zero clipped highlights)
    capMat.color.set('#bed094');
    capMat.roughness = 0.92;
    capMat.metalness = 0.0;
    capMat.vertexColors = true;
  } else {
    capMat = new THREE.MeshStandardMaterial({
      color: '#6b6a3a',
      roughness: 0.92,
      vertexColors: true,
    });
  }

  const darkInteriorMat = new THREE.MeshStandardMaterial({
    color: '#220b0a',
    roughness: 0.96,
    side: THREE.DoubleSide,
  });
  const buttonMat = new THREE.MeshStandardMaterial({ color: '#241d18', roughness: 0.60 });
  const strawMat = new THREE.MeshStandardMaterial({ color: '#dfc06c', roughness: 0.84, side: THREE.DoubleSide });
  const darkStrawMat = new THREE.MeshStandardMaterial({ color: '#b89848', roughness: 0.88, side: THREE.DoubleSide });

  // Seat top in chair local space is y = 0.458 (x in [-0.21, 0.21], z in [-0.20, 0.20]),
  // backrest front face is around z = -0.165..-0.18 up to crest y = 0.86.
  // 1) Empty collapsed flannel shirt torso: fallen-in shoulders, sunken chest hollow, gravity folds, open neck
  function buildCollapsedShirtGeo() {
    const nu = 56;
    const nv = 28;
    const pos = [];
    const uv = [];
    const cols = [];
    const idx = [];

    for (let iv = 0; iv <= nv; iv++) {
      const v = iv / nv; // 0 = hem pooling on seat, 1 = open collar rim
      const baseY = lerp(0.460, 0.675, Math.pow(v, 0.84));
      const czCenter = lerp(0.032, -0.022, smooth(v));

      // Torso width narrows at fallen-in shoulders and tapers to open collar
      const waistW = lerp(0.194, 0.172, smooth(clamp01(v / 0.55)));
      const shoulderIn = lerp(waistW, 0.148, smooth(clamp01((v - 0.50) / 0.32)));
      const rx = lerp(shoulderIn, 0.072, smooth(clamp01((v - 0.78) / 0.22)));

      // Back depth rests gently against backrest; front depth collapses inward across upper chest
      const rzBack = lerp(0.155, 0.088, smooth(v));
      const rzFrontBase = lerp(0.155, 0.066, smooth(clamp01((v - 0.18) / 0.74)));

      for (let iu = 0; iu <= nu; iu++) {
        const u = iu / nu;
        const theta = (u * 2 - 1) * Math.PI;
        const st = Math.sin(theta);
        const ct = Math.cos(theta);
        const front = Math.max(0, ct);
        const side = Math.abs(st);

        // Fallen-in shoulder droop on sides + open V-neck dip at front collar
        const shoulderDroop = 0.052 * Math.pow(side, 1.35) * smooth(clamp01((v - 0.50) / 0.45));
        const collarV = 0.028 * Math.pow(front, 1.9) * smooth(clamp01((v - 0.72) / 0.28));
        const seatRipple = (1.0 - smooth(clamp01(v / 0.25))) * 0.008 * Math.sin(theta * 6.0);

        // Caved-in upper chest hollow + midriff collapse buckle + vertical drape folds
        const chestHollow = -0.040 * Math.pow(front, 1.35) * Math.sin(clamp01((v - 0.28) / 0.64) * Math.PI);
        const rz = (ct >= 0 ? rzFrontBase : rzBack) + chestHollow;

        const foldA = Math.sin(theta * 5.0 + v * 2.1) * 0.014 * (1.0 - 0.58 * v);
        const foldB = Math.cos(theta * 9.0 - v * 3.0) * 0.007 * Math.sin(v * Math.PI);
        const buckle = 0.014 * Math.sin(v * Math.PI * 3.0) * (0.35 + 0.65 * front) * (1.0 - 0.45 * v);
        const fold = foldA + foldB + buckle;

        const px = st * (rx + fold);
        const py = Math.max(0.460, baseY - shoulderDroop - collarV + seatRipple);
        const pz = czCenter + ct * (rz + fold);

        pos.push(px, py, pz);
        uv.push(u * 1.4, v);

        const foldAo = clamp01(0.84 + fold * 11.0);
        const seatAo = lerp(0.78, 1.0, clamp01(v / 0.22));
        const hollowAo = 1.0 - 0.16 * Math.max(0, -chestHollow / 0.040);
        const ao = foldAo * seatAo * hollowAo;
        cols.push(ao, ao, ao);
      }
    }

    const stride = nu + 1;
    for (let iv = 0; iv < nv; iv++) {
      for (let iu = 0; iu < nu; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  const shirtBody = new THREE.Mesh(buildCollapsedShirtGeo(), shirtMat);
  shirtBody.castShadow = true;
  shirtBody.receiveShadow = true;
  root.add(shirtBody);

  // Dark inner neck shadow disk recessed inside the open collar
  const neckHoleShadow = new THREE.Mesh(new THREE.CircleGeometry(0.064, 20), darkInteriorMat);
  neckHoleShadow.rotation.x = -Math.PI * 0.5 + 0.34;
  neckHoleShadow.position.set(0.0, 0.645, -0.015);
  root.add(neckHoleShadow);

  // Front button placket curving down the collapsed chest + 3 dark buttons (top undone)
  const placketPts = [
    new THREE.Vector3(0.0, 0.646, 0.042),
    new THREE.Vector3(0.002, 0.590, 0.056),
    new THREE.Vector3(-0.002, 0.535, 0.118),
    new THREE.Vector3(0.0, 0.476, 0.168),
  ];
  const placketGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(placketPts), 16, 0.016, 8, false);
  placketGeo.scale(1.1, 1.0, 0.45);
  bakeVertexAO(placketGeo, () => 0.94);
  const placket = new THREE.Mesh(placketGeo, shirtMat);
  placket.castShadow = true;
  root.add(placket);

  for (const [bx, by, bz] of [[0.002, 0.590, 0.064], [-0.001, 0.538, 0.125], [0.0, 0.486, 0.168]]) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.005, 10), buttonMat);
    btn.rotation.x = Math.PI * 0.35;
    btn.position.set(bx, by, bz);
    root.add(btn);
  }

  // Open collar band + two spread-open pointed flannel collar flaps at the top
  const collarBand = new THREE.Mesh(
    bakeVertexAO(new THREE.TorusGeometry(0.072, 0.017, 10, 24, Math.PI * 1.56), () => 0.92),
    shirtMat
  );
  collarBand.rotation.x = Math.PI * 0.5 + 0.38;
  collarBand.rotation.z = -Math.PI * 0.28;
  collarBand.position.set(0.0, 0.672, -0.018);
  collarBand.castShadow = true;
  root.add(collarBand);

  for (const s of [-1, 1]) {
    const flapShape = new THREE.Shape();
    flapShape.moveTo(0.0, 0.0);
    flapShape.lineTo(s * 0.056, -0.008);
    flapShape.lineTo(s * 0.044, -0.054);
    flapShape.lineTo(s * 0.006, -0.026);
    flapShape.closePath();
    const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
      depth: 0.007,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
    });
    bakeVertexAO(flapGeo, (_x, y) => lerp(0.84, 1.0, clamp01((y + 0.054) / 0.054)));
    const flap = new THREE.Mesh(flapGeo, shirtMat);
    flap.position.set(s * 0.014, 0.662, 0.036);
    flap.rotation.set(0.62, s * 0.42, s * -0.18);
    flap.castShadow = true;
    root.add(flap);
  }

  // 2) Two flat empty sleeves draping over the left and right sides of the seat
  function buildFlatEmptySleeve(side) {
    const pts = side > 0
      ? [
        [0.140, 0.595, -0.025],
        [0.205, 0.510, 0.022],
        [0.232, 0.460, 0.052],
        [0.242, 0.340, 0.060],
        [0.248, 0.215, 0.066],
      ]
      : [
        [-0.142, 0.592, -0.022],
        [-0.206, 0.506, 0.030],
        [-0.234, 0.458, 0.062],
        [-0.244, 0.342, 0.072],
        [-0.248, 0.224, 0.080],
      ];
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const nLen = 24;
    const nRad = 18;
    const pos = [];
    const uv = [];
    const cols = [];
    const idx = [];

    for (let il = 0; il <= nLen; il++) {
      const t = il / nLen;
      const cPos = curve.getPoint(t);
      const tang = curve.getTangent(t).normalize();

      // Broad flat face oriented along local Z/vertical twist so empty sleeve hangs flat against seat side
      const refAxis = new THREE.Vector3(0, 0.25 * (1 - t), 1).normalize();
      const flatNormal = new THREE.Vector3().crossVectors(tang, refAxis).normalize();
      const widthAxis = new THREE.Vector3().crossVectors(flatNormal, tang).normalize();

      const wHalf = lerp(0.064, 0.048, smooth(t));
      const flatThick = lerp(0.024, 0.014, smooth(clamp01(t / 0.55)))
        + 0.005 * smooth(clamp01((t - 0.85) / 0.15)); // cuff opens slightly at bottom

      for (let ir = 0; ir <= nRad; ir++) {
        const u = ir / nRad;
        const ang = u * Math.PI * 2;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const crease = 0.0032 * Math.sin(ang * 3.0 + t * 6.0);

        const vx = cPos.x + widthAxis.x * (ca * wHalf) + flatNormal.x * (sa * flatThick + crease);
        const vy = cPos.y + widthAxis.y * (ca * wHalf) + flatNormal.y * (sa * flatThick + crease);
        const vz = cPos.z + widthAxis.z * (ca * wHalf) + flatNormal.z * (sa * flatThick + crease);

        pos.push(vx, vy, vz);
        uv.push(u, t * 2.0);
        const ao = clamp01(0.88 + Math.sin(ang * 3.0 + t * 6.0) * 0.10) * lerp(0.92, 1.0, t);
        cols.push(ao, ao, ao);
      }
    }

    const stride = nRad + 1;
    for (let il = 0; il < nLen; il++) {
      for (let ir = 0; ir < nRad; ir++) {
        const a = il * stride + ir;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    }

    const sleeveGeo = new THREE.BufferGeometry();
    sleeveGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sleeveGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    sleeveGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    sleeveGeo.setIndex(idx);
    sleeveGeo.computeVertexNormals();

    const sleeveMesh = new THREE.Mesh(sleeveGeo, shirtMat);
    sleeveMesh.castShadow = true;
    sleeveMesh.receiveShadow = true;
    root.add(sleeveMesh);

    // Flattened open cuff band + dark cuff interior around bottom of sleeve
    const cuffEnd = pts[pts.length - 1];
    const cuffGeo = new THREE.CylinderGeometry(0.036, 0.038, 0.034, 16, 1, true);
    cuffGeo.scale(0.55, 1.0, 1.32);
    bakeVertexAO(cuffGeo, () => 0.90);
    const cuff = new THREE.Mesh(cuffGeo, shirtMat);
    cuff.position.set(cuffEnd[0], cuffEnd[1] - 0.004, cuffEnd[2]);
    cuff.rotation.z = side * 0.05;
    cuff.castShadow = true;
    root.add(cuff);

    const cuffHole = new THREE.Mesh(new THREE.CircleGeometry(0.034, 14), darkInteriorMat);
    cuffHole.scale.set(0.52, 1.28, 1.0);
    cuffHole.rotation.x = Math.PI * 0.5;
    cuffHole.position.set(cuffEnd[0], cuffEnd[1] - 0.016, cuffEnd[2]);
    root.add(cuffHole);

    return cuffEnd;
  }

  const cuffR = buildFlatEmptySleeve(1);
  const cuffL = buildFlatEmptySleeve(-1);

  // 3) Olive-green flat cap resting tilted on the open collar (with bevelled brim matching shots 1 & 2)
  const capGroup = new THREE.Group();
  capGroup.position.set(-0.020, 0.704, -0.024);
  capGroup.rotation.set(0.18, 0.14, -0.22);
  root.add(capGroup);

  const crownGeo = new THREE.SphereGeometry(0.146, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.51);
  crownGeo.scale(1.01, 0.85, 1.05);
  bakeVertexAO(crownGeo, (_x, y) => lerp(0.80, 0.96, clamp01(y / 0.12)));
  const crown = new THREE.Mesh(crownGeo, capMat);
  crown.castShadow = true;
  crown.receiveShadow = true;
  capGroup.add(crown);

  const capBtnGeo = new THREE.SphereGeometry(0.011, 10, 8);
  bakeVertexAO(capBtnGeo, () => 0.86);
  const capBtn = new THREE.Mesh(capBtnGeo, capMat);
  capBtn.position.set(0, 0.125, 0);
  capGroup.add(capBtn);

  const brimShape = new THREE.Shape();
  brimShape.moveTo(-0.140, 0.0);
  brimShape.bezierCurveTo(-0.145, 0.115, -0.075, 0.180, 0.0, 0.180);
  brimShape.bezierCurveTo(0.075, 0.180, 0.145, 0.115, 0.140, 0.0);
  brimShape.quadraticCurveTo(0.0, 0.056, -0.140, 0.0);
  const brimGeo = new THREE.ExtrudeGeometry(brimShape, {
    depth: 0.011,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  brimGeo.rotateX(Math.PI * 0.5);
  const bp = brimGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const bx = bp.getX(i);
    const bz = bp.getZ(i);
    bp.setY(i, bp.getY(i) - (bx * bx) * 1.45 - Math.max(0, bz - 0.05) * 0.15);
  }
  brimGeo.computeVertexNormals();
  bakeVertexAO(brimGeo, (_x, y, z) => (y < 0 ? 0.68 : lerp(0.86, 0.98, clamp01(z / 0.18))));
  const brim = new THREE.Mesh(brimGeo, capMat);
  brim.position.set(0, 0.008, 0.088);
  brim.castShadow = true;
  brim.receiveShadow = true;
  capGroup.add(brim);

  // 4) Loose golden straw poking out of the open collar & both cuffs, piled on the seat, and scattered on the floor
  function addStrawHeap(cx, cy, cz, count, spreadX, spreadZ, lenMin, lenMax, seed, flat = true, dirX = 0, dirZ = 0) {
    const rng = createRng(seed);
    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    for (let i = 0; i < count; i++) {
      const len = lerp(lenMin, lenMax, rng());
      const stalk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0032, 0.0056, len, 5),
        i % 3 === 0 ? darkStrawMat : strawMat
      );
      const rx = (rng() - 0.5) * spreadX;
      const rz = (rng() - 0.5) * spreadZ;
      const ry = flat ? rng() * 0.022 : (rng() - 0.5) * 0.04;
      stalk.position.set(rx, ry, rz);
      if (flat) {
        stalk.rotation.set(Math.PI * 0.5 + (rng() - 0.5) * 0.28, rng() * Math.PI * 2, (rng() - 0.5) * 0.22);
      } else {
        stalk.rotation.set(dirX + (rng() - 0.5) * 0.65, rng() * Math.PI * 2, dirZ + (rng() - 0.5) * 0.65);
      }
      stalk.castShadow = true;
      g.add(stalk);
    }
    root.add(g);
  }

  // Straw poking out of the open collar under/beside the tilted cap
  addStrawHeap(0.012, 0.665, 0.015, 26, 0.09, 0.08, 0.09, 0.16, 6102, false, 0.78, -0.15);

  // Straw poking visibly out of both hanging flattened cuffs
  addStrawHeap(cuffR[0], cuffR[1] - 0.045, cuffR[2], 18, 0.032, 0.068, 0.09, 0.15, 6103, false, 2.75, -0.22);
  addStrawHeap(cuffL[0], cuffL[1] - 0.045, cuffL[2], 18, 0.032, 0.068, 0.09, 0.15, 6105, false, 2.75, 0.22);

  // Golden straw piled on the exposed wooden chair seat around & in front of the collapsed shirt
  addStrawHeap(0.00, 0.464, 0.11, 65, 0.34, 0.22, 0.09, 0.17, 6101, true);

  // Scattered straw on the kitchen floorboards beneath and forward of the chair (y = 0.007)
  addStrawHeap(0.02, 0.007, 0.14, 88, 0.58, 0.56, 0.10, 0.19, 6104, true);

  return { root };
}

// ---------- 7. Eerie Smile & Dust/Straw FX Helpers ----------
/**
 * Enhances a makeGrandpa() instance with an upturned smiling moustache, raised smiling cheeks,
 * and a clearly visible upturned smiling mouth with upper teeth glint for Shots 6, 8, and 14
 * (and fixes the beardGroup lookup so nothing attaches to his ear).
 */
export function configureGrandpaEerieSmile(grandpa) {
  // Match beardGroup accurately by (0, 0.168, 0.010) so we never accidentally select his ear!
  const beardGroup = grandpa.head.children.find(
    (c) =>
      c.isGroup &&
      Math.abs(c.position.x) < 0.01 &&
      Math.abs(c.position.y - 0.168) < 0.01 &&
      Math.abs(c.position.z - 0.010) < 0.01
  );
  const oldMouthHole = beardGroup?.children?.find(
    (c) => c.isMesh && Math.abs(c.position.y - (-0.070)) < 0.015 && c.position.z > 0.10
  );
  const oldStache = beardGroup?.children?.find(
    (c) => c.isMesh && c.geometry?.type === 'TubeGeometry'
  );

  // Gently raise the apple of both cheeks on Grandpa's head mesh & raise lower-eye smile crinkle lids
  const headMesh = grandpa.head.children.find(
    (c) => c.isMesh && c.geometry?.attributes?.position?.count > 1000
  );
  if (headMesh?.geometry?.attributes?.position) {
    const hp = headMesh.geometry.attributes.position;
    for (let i = 0; i < hp.count; i++) {
      let x = hp.getX(i);
      let y = hp.getY(i);
      let z = hp.getZ(i);
      if (z > 0.03) {
        const w =
          Math.exp(-Math.pow((Math.abs(x) - 0.062) / 0.032, 2)) *
          Math.exp(-Math.pow((y + 0.016) / 0.030, 2));
        if (w > 0.01) {
          x += Math.sign(x) * w * 0.006;
          y += w * 0.009;
          z += w * 0.012;
          hp.setXYZ(i, x, y, z);
        }
      }
    }
    hp.needsUpdate = true;
    headMesh.geometry.computeVertexNormals();
  }
  // Nudge lower eye crinkle lids upward slightly for genuine raised-cheek smile eyes
  for (const child of grandpa.head.children) {
    if (child.isGroup && Math.abs(child.position.y - 0.184) < 0.01 && Math.abs(child.position.x) > 0.03) {
      const eyeShape = child.children[0];
      const lowerCrinkle = eyeShape?.children?.find(
        (m) => m.isMesh && m.geometry?.type === 'CapsuleGeometry'
      );
      if (lowerCrinkle) lowerCrinkle.position.y += 0.003;
    }
  }

  let smileStache = null;
  let smileMouthGroup = null;
  if (beardGroup) {
    if (oldStache) oldStache.visible = false;
    if (oldMouthHole) oldMouthHole.visible = false;

    const stacheMat = oldStache?.material || new THREE.MeshStandardMaterial({ color: '#dedbd2', roughness: 0.78 });
    // Sculpted upturned smiling moustache whose ends curve upward instead of drooping into a frown
    const smileStacheCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.070, -0.044, 0.112),
      new THREE.Vector3(-0.048, -0.056, 0.127),
      new THREE.Vector3(-0.022, -0.055, 0.138),
      new THREE.Vector3(0.0, -0.049, 0.143),
      new THREE.Vector3(0.022, -0.055, 0.138),
      new THREE.Vector3(0.048, -0.056, 0.127),
      new THREE.Vector3(0.070, -0.044, 0.112),
    ]);
    const ssGeo = new THREE.TubeGeometry(smileStacheCurve, 32, 0.0145, 10, false);
    const ssp = ssGeo.attributes.position;
    for (let i = 0; i < ssp.count; i++) {
      const sx = ssp.getX(i);
      const sy = ssp.getY(i);
      const sz = ssp.getZ(i);
      // Taper outer ends gently while keeping center bushy
      const tipF = clamp01((Math.abs(sx) - 0.040) / 0.032);
      if (tipF > 0) {
        ssp.setZ(i, sz - tipF * 0.002);
        ssp.setY(i, sy + tipF * 0.002);
      }
    }
    ssGeo.computeVertexNormals();
    bakeVertexAO(ssGeo, (_x, y) => (y < -0.054 ? 0.86 : 1.0));
    smileStache = new THREE.Mesh(ssGeo, stacheMat);
    smileStache.castShadow = true;
    beardGroup.add(smileStache);

    // Clearly visible upturned mouth (dark mouth opening + curved upper teeth arc + warm lower lip smile curve)
    smileMouthGroup = new THREE.Group();
    beardGroup.add(smileMouthGroup);

    const holeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.044, -0.062, 0.123),
      new THREE.Vector3(-0.024, -0.073, 0.134),
      new THREE.Vector3(0.0, -0.077, 0.138),
      new THREE.Vector3(0.024, -0.073, 0.134),
      new THREE.Vector3(0.044, -0.062, 0.123),
    ]);
    const holeGeo = new THREE.TubeGeometry(holeCurve, 24, 0.0085, 8, false);
    const holeMesh = new THREE.Mesh(
      holeGeo,
      new THREE.MeshStandardMaterial({ color: '#2e1211', roughness: 0.90 })
    );
    smileMouthGroup.add(holeMesh);

    const teethCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.037, -0.061, 0.126),
      new THREE.Vector3(-0.020, -0.069, 0.137),
      new THREE.Vector3(0.0, -0.072, 0.141),
      new THREE.Vector3(0.020, -0.069, 0.137),
      new THREE.Vector3(0.037, -0.061, 0.126),
    ]);
    const teethMesh = new THREE.Mesh(
      new THREE.TubeGeometry(teethCurve, 20, 0.0042, 6, false),
      new THREE.MeshStandardMaterial({ color: '#e4dfd2', roughness: 0.34 })
    );
    smileMouthGroup.add(teethMesh);

    const lipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.042, -0.068, 0.122),
      new THREE.Vector3(-0.022, -0.080, 0.134),
      new THREE.Vector3(0.0, -0.085, 0.137),
      new THREE.Vector3(0.022, -0.080, 0.134),
      new THREE.Vector3(0.042, -0.068, 0.122),
    ]);
    const lipMesh = new THREE.Mesh(
      new THREE.TubeGeometry(lipCurve, 22, 0.0052, 8, false),
      new THREE.MeshStandardMaterial({ color: '#c48064', roughness: 0.72 })
    );
    smileMouthGroup.add(lipMesh);
  }

  function setEerieSmile(active = false, mouthState = 'smile') {
    if (oldStache) oldStache.visible = false;
    if (oldMouthHole) oldMouthHole.visible = false;
    if (smileStache) smileStache.visible = true;
    if (smileMouthGroup) {
      smileMouthGroup.visible = true;
      const sx = active ? 1.08 : 0.96;
      const sy = mouthState === 'open' ? 1.24 : (active ? 1.05 : 0.92);
      // Scale slightly around the mouth center (-0.072 in beardGroup Y)
      smileMouthGroup.position.y = -0.072 * (1 - sy);
      smileMouthGroup.scale.set(sx, sy, 1.0);
    }
  }

  return { setEerieSmile };
}

/**
 * Fine, warm, varied-size & varied-opacity dust particles falling in small concentrated
 * streams from the real ceiling board gaps and beam seam on each footstep in Shot 9.
 */
export function makeDustFall(opts = {}) {
  const count = opts.count ?? 135;
  const rng = createRng(opts.seed ?? 9909);
  const root = new THREE.Group();
  root.name = 'ceilingDustFall';

  const moteTex = cached('warmDustMoteTex_v1', () =>
    canvasTex(64, 64, (g, w, h) => {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const gr = g.createRadialGradient(cx, cy, 1, cx, cy, w * 0.48);
      gr.addColorStop(0.0, 'rgba(235, 198, 146, 1.0)');
      gr.addColorStop(0.42, 'rgba(218, 176, 122, 0.55)');
      gr.addColorStop(1.0, 'rgba(190, 148, 96, 0.0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }, { srgb: true })
  );

  // Real plank seam X coordinates on ceilingBoards (width 4.70, repeat 2.2, 10 planks/tile -> pitch 0.2136 m)
  // plus the wooden beam edge seams at x = 0.49 and x = 0.67 (y_beam_bot = 3.39)
  const gapStreamsByStep = [
    [
      { x: 0.427, y: 3.54, z: 2.52 },
      { x: 0.490, y: 3.39, z: 2.38 },
      { x: 0.670, y: 3.39, z: 2.74 },
      { x: 0.855, y: 3.54, z: 2.48 },
    ],
    [
      { x: 0.214, y: 3.54, z: 2.66 },
      { x: 0.427, y: 3.54, z: 2.34 },
      { x: 0.670, y: 3.39, z: 2.52 },
      { x: 0.855, y: 3.54, z: 2.82 },
    ],
    [
      { x: 0.427, y: 3.54, z: 2.72 },
      { x: 0.490, y: 3.39, z: 2.60 },
      { x: 0.670, y: 3.39, z: 2.36 },
      { x: 0.855, y: 3.54, z: 2.62 },
    ],
  ];

  const tones = ['#dfc08e', '#cba472', '#e8cda0', '#bc9260'];
  const particles = [];
  for (let i = 0; i < count; i++) {
    const burstIdx = i % 3;
    const streams = gapStreamsByStep[burstIdx];
    const anchor = streams[Math.floor(i / 3) % streams.length];

    const mat = new THREE.SpriteMaterial({
      map: moteTex,
      color: tones[i % tones.length],
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.visible = false;
    sprite.userData.skipAO = true;
    root.add(sprite);

    const isFineDust = rng() < 0.72;
    const baseSize = isFineDust ? lerp(0.0042, 0.0095, rng()) : lerp(0.0095, 0.0155, rng());
    const baseOpacity = isFineDust ? lerp(0.16, 0.42, rng()) : lerp(0.28, 0.56, rng());

    particles.push({
      sprite,
      burstIdx,
      delay: Math.pow(rng(), 1.35) * 0.42, // tight initial burst followed by trailing trickle
      x0: anchor.x + (rng() - 0.5) * 0.022,
      y0: anchor.y - rng() * 0.02,
      z0: anchor.z + (rng() - 0.5) * 0.075,
      vx: (rng() - 0.5) * 0.032,
      vz: (rng() - 0.5) * 0.032,
      fallSpeed: isFineDust ? (0.34 + rng() * 0.30) : (0.52 + rng() * 0.32),
      swayPhase: rng() * Math.PI * 2,
      baseSize,
      baseOpacity,
    });
  }

  function update(t, stepTimes) {
    for (const p of particles) {
      const st = stepTimes[p.burstIdx];
      if (st === undefined || t < st + p.delay) {
        p.sprite.visible = false;
        continue;
      }
      const dt = t - (st + p.delay);
      const life = 1.95;
      if (dt > life) {
        p.sprite.visible = false;
        continue;
      }
      p.sprite.visible = true;
      const y = p.y0 - p.fallSpeed * dt;
      const swayAmp = 0.014 * smooth(clamp01(dt / 0.6));
      const swayX = Math.sin(dt * 3.8 + p.swayPhase) * swayAmp;
      const swayZ = Math.cos(dt * 3.2 + p.swayPhase) * swayAmp;
      p.sprite.position.set(p.x0 + p.vx * dt + swayX, y, p.z0 + p.vz * dt + swayZ);
      p.sprite.scale.setScalar(p.baseSize);

      const fadeIn = smooth(clamp01(dt / 0.12));
      const fadeOut = 1.0 - smooth(clamp01((dt - 0.85) / (life - 0.85)));
      p.sprite.material.opacity = p.baseOpacity * fadeIn * fadeOut;
    }
  }

  return { root, update };
}

/**
 * Single crisp golden piece of straw (>= 6% of frame height long) drifting down
 * through the warm lamp light in front of Grandpa's chest during Shot 14.
 */
export function makeFallingStraw() {
  const root = new THREE.Group();
  root.name = 'fallingStrawPiece';

  const strawMat = new THREE.MeshStandardMaterial({
    color: '#edd07c',
    emissive: '#543c14',
    emissiveIntensity: 0.28,
    roughness: 0.68,
    side: THREE.DoubleSide,
  });

  // 0.105 m long (~11% of frame height at Shot 14 chest distance)
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0050, 0.105, 8), strawMat);
  stalk.castShadow = true;
  root.add(stalk);

  function update(u = 0, originPos) {
    const k = clamp01(u);
    const drift = smooth(k);
    const sway = Math.sin(k * Math.PI * 2.2) * 0.022 * drift;
    root.position.set(
      originPos.x + sway - drift * 0.085,
      originPos.y - drift * 0.30,
      originPos.z + drift * 0.045
    );
    // Keep mostly sideways/diagonal across the camera plane so full >= 6% height length reads cleanly
    root.rotation.set(
      0.18 + Math.sin(k * 3.8) * 0.22,
      0.24 + Math.cos(k * 3.2) * 0.32,
      0.72 + Math.sin(k * 4.5) * 0.28
    );
  }

  return { root, update };
}

// ---------- 8. makeSingleMittenDeadboltHands(opts) ----------
/**
 * Single sculpted knit green mitten (#2f5a38) with an integrated thumb gripping the brass
 * deadbolt thumb-turn, plus June's rust-orange corduroy sleeve cuff (#c45e28) for Shot 4.
 * Replaces the stacked multi-ball shape with one continuous seamless mitten pouch + thumb.
 */
export function makeSingleMittenDeadboltHands(opts = {}) {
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
    normalMap: getKnitNormalMap(36, [2.5, 2.5]),
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughness: 0.84,
    vertexColors: true,
  });

  // Pivots at the deadbolt thumb-turn center (0, 0, 0)
  const turnPivot = new THREE.Group();
  root.add(turnPivot);

  const handGroup = new THREE.Group();
  handGroup.position.set(-0.028, -0.040, -0.010);
  handGroup.rotation.set(0.10, -0.10, 0.14);
  turnPivot.add(handGroup);

  // Build one continuous seamless knit mitten body (wrist -> flared palm -> rounded dome tip)
  const nRings = 28;
  const nSegs = 28;
  const mPos = [];
  const mUv = [];
  const mAo = [];
  const mIdx = [];
  const totalLen = 0.116; // y from -0.062 (wrist cuff) to +0.054 (rounded mitten dome tip)

  for (let ir = 0; ir <= nRings; ir++) {
    const v = ir / nRings;
    const y = lerp(-0.062, 0.054, v);

    // Smooth continuous mitten profile: wrist -> wide mitten palm -> smoothly rounded dome tip
    const tipCap = v > 0.62 ? Math.cos(clamp01((v - 0.62) / 0.38) * Math.PI * 0.5) : 1.0;
    const palmSwell = Math.sin(clamp01(v / 0.75) * Math.PI * 0.5);
    const rx = lerp(0.025, 0.036, palmSwell) * Math.pow(Math.max(0.001, tipCap), 0.72);
    const rz = lerp(0.021, 0.023, palmSwell) * Math.pow(Math.max(0.001, tipCap), 0.72);

    // Gentle natural forward curl of the mitten fingertip around the thumb-turn (+Z)
    const curlZ = 0.015 * Math.pow(smooth(clamp01((v - 0.30) / 0.70)), 1.4);
    const tiltX = -0.006 * smooth(clamp01((v - 0.45) / 0.55));

    for (let is = 0; is <= nSegs; is++) {
      const u = is / nSegs;
      const ang = u * Math.PI * 2;
      const px = Math.cos(ang) * rx + tiltX;
      const pz = Math.sin(ang) * rz + curlZ;
      mPos.push(px, y, pz);
      mUv.push(u, v);

      const palmShadow = pz > 0 ? 0.88 : 1.0;
      const wristShadow = v < 0.12 ? lerp(0.84, 1.0, v / 0.12) : 1.0;
      const ao = palmShadow * wristShadow;
      mAo.push(ao, ao, ao);
    }
  }
  const mStride = nSegs + 1;
  for (let ir = 0; ir < nRings; ir++) {
    for (let is = 0; is < nSegs; is++) {
      const a = ir * mStride + is;
      const b = a + 1;
      const c = a + mStride;
      const d = c + 1;
      mIdx.push(a, c, b, b, c, d);
    }
  }
  const mittenGeo = new THREE.BufferGeometry();
  mittenGeo.setAttribute('position', new THREE.Float32BufferAttribute(mPos, 3));
  mittenGeo.setAttribute('uv', new THREE.Float32BufferAttribute(mUv, 2));
  mittenGeo.setAttribute('color', new THREE.Float32BufferAttribute(mAo, 3));
  mittenGeo.setIndex(mIdx);
  mittenGeo.computeVertexNormals();
  const mittenBody = new THREE.Mesh(mittenGeo, mittenMat);
  mittenBody.castShadow = true;
  mittenBody.receiveShadow = true;
  handGroup.add(mittenBody);

  // Integrated mitten thumb emerging cleanly from the palm side to pinch the opposite edge of the thumb-turn
  const thumbPts = [
    new THREE.Vector3(0.014, -0.032, 0.002),
    new THREE.Vector3(0.036, -0.010, 0.006),
    new THREE.Vector3(0.047, 0.012, 0.010),
  ];
  const thumbCurve = new THREE.CatmullRomCurve3(thumbPts);
  const thumbGeo = new THREE.TubeGeometry(thumbCurve, 14, 0.0135, 12, false);
  const tp = thumbGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    // Taper gently at tip
    const py = tp.getY(i);
    if (py > 0.004) {
      const f = clamp01((py - 0.004) / 0.018);
      tp.setX(i, lerp(tp.getX(i), 0.046, f * 0.22));
    }
  }
  thumbGeo.computeVertexNormals();
  bakeVertexAO(thumbGeo, () => 0.96);
  const thumbMesh = new THREE.Mesh(thumbGeo, mittenMat);
  thumbMesh.castShadow = true;
  handGroup.add(thumbMesh);

  const thumbCap = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 10), mittenMat);
  thumbCap.position.set(0.047, 0.012, 0.010);
  thumbCap.scale.set(0.95, 1.05, 0.95);
  bakeVertexAO(thumbCap.geometry, () => 0.98);
  handGroup.add(thumbCap);

  // Ribbed knit mitten wrist cuff smoothly overlapping the mitten base
  const mittenCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.030, 0.030, 20), mittenMat);
  mittenCuff.scale.set(1.0, 1.0, 0.86);
  mittenCuff.position.set(0, -0.068, 0);
  bakeVertexAO(mittenCuff.geometry, () => 0.90);
  handGroup.add(mittenCuff);

  // Rust-orange corduroy jacket cuff & sleeve at bottom-right frame edge
  const cuffPivot = new THREE.Group();
  cuffPivot.position.set(-0.012, -0.092, -0.014);
  handGroup.add(cuffPivot);

  const sleeveDir = new THREE.Vector3(-0.46, -0.82, -0.26).normalize();
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.038, 0.042, 20), cuffRibMat);
  cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), sleeveDir);
  cuff.castShadow = true;
  cuffPivot.add(cuff);

  const armGeo = new THREE.CylinderGeometry(0.039, 0.049, 0.22, 20, 4);
  bakeVertexAO(armGeo, (_x, y) => lerp(0.84, 1.0, clamp01((0.11 - y) / 0.22)));
  const arm = new THREE.Mesh(armGeo, sleeveMat);
  arm.position.copy(sleeveDir).multiplyScalar(0.125);
  arm.quaternion.copy(cuff.quaternion);
  arm.castShadow = true;
  cuffPivot.add(arm);

  function setTurn(turnAngle = 0, shakeX = 0, shakeY = 0) {
    // Starts at 0 when deadbolt is vertical (-PI/2), rotates smoothly with the thumb-turn toward horizontal (0)
    const wristRot = (turnAngle + Math.PI * 0.5) * 0.62;
    turnPivot.rotation.set(0, 0, wristRot);
    cuffPivot.rotation.set(0, 0, -wristRot * 0.72);
    turnPivot.position.set(shakeX, shakeY, 0);
  }

  return { root, turnPivot, handGroup, cuffPivot, setTurn };
}
