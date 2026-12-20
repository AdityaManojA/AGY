// School bus interior, muddy aisle footprints, side-window frame, and driver POV cab.
import * as THREE from 'three';
import { canvasTex, createRng } from './kit.js';

function getRibbedFloorMaps() {
  const normalMap = canvasTex(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    const ribs = 22;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const nx = Math.cos(((x / w) * ribs) % 1 * Math.PI * 2) * 0.78;
        const i = (y * w + x) * 4;
        img.data[i] = Math.round(128 + 127 * nx);
        img.data[i + 1] = 128;
        img.data[i + 2] = 240;
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }, { srgb: false, repeat: [3, 6] });

  const map = canvasTex(256, 256, (g, w, h) => {
    const rng = createRng(512);
    const ribs = 22;
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const rib = 0.74 + 0.26 * Math.sin(((x / w) * ribs) % 1 * Math.PI * 2);
        const grit = 0.90 + 0.16 * rng();
        const v = Math.round(28 * rib * grit);
        const i = (y * w + x) * 4;
        img.data[i] = v;
        img.data[i + 1] = v + 3;
        img.data[i + 2] = v + 4;
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }, { srgb: true, repeat: [3, 6] });

  return { map, normalMap };
}

function getCeilingPanelTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const rng = createRng(733);
    g.fillStyle = '#a4acae';
    g.fillRect(0, 0, w, h);
    // Subtle brushed metal grain
    for (let i = 0; i < 380; i++) {
      const y = rng() * h;
      g.strokeStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(30,36,38,0.04)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    // Soft AO along panel seam edges
    const aoX = g.createLinearGradient(0, 0, w, 0);
    aoX.addColorStop(0, 'rgba(28,34,36,0.26)');
    aoX.addColorStop(0.12, 'rgba(28,34,36,0)');
    aoX.addColorStop(0.88, 'rgba(28,34,36,0)');
    aoX.addColorStop(1, 'rgba(28,34,36,0.26)');
    g.fillStyle = aoX;
    g.fillRect(0, 0, w, h);

    const aoY = g.createLinearGradient(0, 0, 0, h);
    aoY.addColorStop(0, 'rgba(28,34,36,0.22)');
    aoY.addColorStop(0.10, 'rgba(28,34,36,0)');
    aoY.addColorStop(0.90, 'rgba(28,34,36,0)');
    aoY.addColorStop(1, 'rgba(28,34,36,0.22)');
    g.fillStyle = aoY;
    g.fillRect(0, 0, w, h);
  }, { srgb: true, repeat: [1, 8] });
}

function getWallPanelTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#969c98';
    g.fillRect(0, 0, w, h);
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(24,28,26,0.24)');
    grad.addColorStop(0.18, 'rgba(24,28,26,0.03)');
    grad.addColorStop(0.76, 'rgba(24,28,26,0.03)');
    grad.addColorStop(1, 'rgba(24,28,26,0.26)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }, { srgb: true });
}

function getVinylSeatTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const rng = createRng(821);
    g.fillStyle = '#2a4a3e';
    g.fillRect(0, 0, w, h);
    // Soft vinyl pebbling
    for (let i = 0; i < 1200; i++) {
      g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(8,18,14,0.04)';
      g.fillRect(rng() * w, rng() * h, 2, 2);
    }
    // Soft AO darkening near edges & seams
    const ao = g.createRadialGradient(w * 0.5, h * 0.5, w * 0.22, w * 0.5, h * 0.5, w * 0.72);
    ao.addColorStop(0, 'rgba(24,52,42,0)');
    ao.addColorStop(1, 'rgba(8,18,14,0.34)');
    g.fillStyle = ao;
    g.fillRect(0, 0, w, h);
  }, { srgb: true });
}

function getCornerAOTex() {
  return canvasTex(64, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, 'rgba(6,8,8,0.68)');
    gr.addColorStop(0.45, 'rgba(6,8,8,0.20)');
    gr.addColorStop(1, 'rgba(6,8,8,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  }, { srgb: true });
}

function getFootprintTexture() {
  return canvasTex(128, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const mudBlob = (cx, cy, rx, ry, rot = 0) => {
      g.save();
      g.translate(cx, cy);
      g.rotate(rot);
      const gr = g.createRadialGradient(0, 0, rx * 0.2, 0, 0, Math.max(rx, ry));
      gr.addColorStop(0, 'rgba(176, 144, 104, 0.98)');
      gr.addColorStop(0.70, 'rgba(142, 112, 76, 0.92)');
      gr.addColorStop(1, 'rgba(98, 74, 48, 0)');
      g.scale(1, ry / rx);
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, rx, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    mudBlob(64, 198, 21, 31);
    mudBlob(58, 152, 14, 24, 0.1);
    mudBlob(66, 102, 28, 33, -0.08);
    const toes = [
      [40, 50, 11, 15],
      [56, 45, 8.2, 12],
      [70, 49, 7.4, 11],
      [83, 58, 6.8, 10],
      [94, 68, 6.0, 8.5],
    ];
    for (const [tx, ty, rx, ry] of toes) mudBlob(tx, ty, rx, ry);
  }, { srgb: true });
}

function makeRoundedPadGeo(width, height, depth, radius = 0.035) {
  const bevel = Math.min(0.032, width * 0.08, height * 0.28, depth * 0.28);
  const r = Math.min(radius, (height - bevel * 2) * 0.42, (depth - bevel * 2) * 0.42);
  const hw = Math.max(0.008, depth * 0.5 - r - bevel);
  const hh = Math.max(0.008, height * 0.5 - r - bevel);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh - r);
  shape.lineTo(hw, -hh - r);
  shape.quadraticCurveTo(hw + r, -hh - r, hw + r, -hh);
  shape.lineTo(hw + r, hh);
  shape.quadraticCurveTo(hw + r, hh + r, hw, hh + r);
  shape.lineTo(-hw, hh + r);
  shape.quadraticCurveTo(-hw - r, hh + r, -hw - r, hh);
  shape.lineTo(-hw - r, -hh);
  shape.quadraticCurveTo(-hw - r, -hh - r, -hw, -hh - r);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.05, width - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 8,
  });
  // Extrude is along +Z in (X=depth, Y=height). Rotate so width is along X and depth is along Z.
  geo.translate(0, 0, -(width - bevel * 2) * 0.5);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the school bus interior:
 * - padded rounded dark-green vinyl benches with piping seams & baked AO
 * - dark ribbed rubber aisle floor + muddy barefoot footprint decals + corner AO strips
 * - grey riveted metal ceiling panels with raised seam ribs & subtle dome lights
 * - yellow window frames & black rubber gaskets along side walls
 */
export function makeBusInterior() {
  const root = new THREE.Group();
  root.name = 'busInterior';

  const vinylMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getVinylSeatTex(),
    roughness: 0.64,
    metalness: 0.0,
  });
  const seamMat = new THREE.MeshStandardMaterial({ color: '#142c22', roughness: 0.74 });
  const metalLegMat = new THREE.MeshStandardMaterial({ color: '#5c6264', roughness: 0.52, metalness: 0.40 });
  const yellowFrameMat = new THREE.MeshStandardMaterial({ color: '#c9a02a', roughness: 0.64, metalness: 0.05 });
  const gasketMat = new THREE.MeshStandardMaterial({ color: '#1a1c1e', roughness: 0.84 });
  const wallMat = new THREE.MeshStandardMaterial({ map: getWallPanelTex(), roughness: 0.82 });
  const ceilingMat = new THREE.MeshStandardMaterial({
    map: getCeilingPanelTex(),
    roughness: 0.64,
    metalness: 0.12,
  });
  const ribMat = new THREE.MeshStandardMaterial({ color: '#7e868a', roughness: 0.56, metalness: 0.18 });
  const rivetMat = new THREE.MeshStandardMaterial({ color: '#a8b0b4', roughness: 0.40, metalness: 0.35 });
  const lightLensMat = new THREE.MeshStandardMaterial({
    color: '#ffeac2',
    emissive: '#ffcf86',
    emissiveIntensity: 0.38,
    roughness: 0.30,
  });

  // Floor (x: -1.2..1.2, z: -5.2..2.2)
  const floorMaps = getRibbedFloorMaps();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(2.44, 7.6),
    new THREE.MeshStandardMaterial({
      map: floorMaps.map,
      normalMap: floorMaps.normalMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.74,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -1.5);
  floor.receiveShadow = true;
  root.add(floor);

  // Baked corner AO strips along floor-wall seams
  const aoMat = new THREE.MeshBasicMaterial({
    map: getCornerAOTex(),
    transparent: true,
    depthWrite: false,
  });
  for (const s of [-1, 1]) {
    const floorCorner = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 7.6), aoMat);
    floorCorner.rotation.x = -Math.PI / 2;
    if (s > 0) floorCorner.rotation.z = Math.PI;
    floorCorner.position.set(s * 0.98, 0.002, -1.5);
    floorCorner.userData.skipAO = true;
    root.add(floorCorner);
  }

  // Muddy barefoot footprint decals along the dark ribbed aisle (grouped so Shot 4 can hide them)
  const footprintsGroup = new THREE.Group();
  root.add(footprintsGroup);
  root.userData.footprints = footprintsGroup;

  const fpTex = getFootprintTexture();
  const fpMat = new THREE.MeshStandardMaterial({
    map: fpTex,
    transparent: true,
    roughness: 0.84,
    depthWrite: false,
  });
  const fpGeo = new THREE.PlaneGeometry(0.16, 0.29);
  const fpSteps = [
    [-0.14, 1.38, 1],
    [0.08, 1.06, -1],
    [-0.14, 0.74, 1],
    [0.08, 0.42, -1],
    [-0.14, 0.08, 1],
    [0.08, -0.26, -1],
    [-0.13, -0.60, 1],
    [0.08, -0.96, -1],
    [-0.13, -1.32, 1],
  ];
  for (const [fx, fz, side] of fpSteps) {
    const fp = new THREE.Mesh(fpGeo, fpMat);
    fp.rotation.x = -Math.PI / 2;
    fp.rotation.z = side * 0.06;
    fp.scale.x = side;
    fp.position.set(fx, 0.004, fz);
    fp.receiveShadow = true;
    fp.userData.skipAO = true;
    footprintsGroup.add(fp);
  }

  // Padded rounded green vinyl bench with seams
  const seatPadGeo = makeRoundedPadGeo(0.82, 0.135, 0.49, 0.052);
  const backPadGeo = makeRoundedPadGeo(0.82, 0.76, 0.15, 0.055);
  const seamCurveGeo = new THREE.CapsuleGeometry(0.008, 0.74, 4, 8);

  function buildBench(sideSign) {
    const bg = new THREE.Group();
    const w = 0.82;

    const cushion = new THREE.Mesh(seatPadGeo, vinylMat);
    cushion.position.set(0, 0.388, 0.03);
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    bg.add(cushion);

    // Front cushion seam piping
    const frontSeam = new THREE.Mesh(seamCurveGeo, seamMat);
    frontSeam.rotation.z = Math.PI / 2;
    frontSeam.position.set(0, 0.440, 0.264);
    bg.add(frontSeam);

    const back = new THREE.Mesh(backPadGeo, vinylMat);
    back.position.set(0, 0.80, -0.20);
    back.castShadow = true;
    back.receiveShadow = true;
    bg.add(back);

    // Top & mid backrest stitch seams
    const topSeam = new THREE.Mesh(seamCurveGeo, seamMat);
    topSeam.rotation.z = Math.PI / 2;
    topSeam.position.set(0, 1.158, -0.145);
    bg.add(topSeam);

    const creaseSeam = new THREE.Mesh(seamCurveGeo, seamMat);
    creaseSeam.rotation.z = Math.PI / 2;
    creaseSeam.position.set(0, 0.46, -0.125);
    bg.add(creaseSeam);

    // Grey steel leg support on aisle side
    const aisleX = -sideSign * (w * 0.5 - 0.09);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.34, 10), metalLegMat);
    leg.position.set(aisleX, 0.17, 0.16);
    leg.castShadow = true;
    bg.add(leg);

    const legBack = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.34, 10), metalLegMat);
    legBack.position.set(aisleX, 0.17, -0.18);
    bg.add(legBack);

    return bg;
  }

  const rowZs = [0.18, -0.78, -1.74, -2.70, -3.66, -4.62];
  for (const rz of rowZs) {
    const rightBench = buildBench(1);
    rightBench.position.set(0.74, 0, rz);
    root.add(rightBench);

    const leftBench = buildBench(-1);
    leftBench.position.set(-0.74, 0, rz);
    root.add(leftBench);
  }

  // Seatbelt strapped snugly across Rex plush & bench at z=0.18 with silver/red buckle on Rex
  const beltMat = new THREE.MeshStandardMaterial({ color: '#1b1e21', roughness: 0.62 });
  const buckleMetal = new THREE.MeshStandardMaterial({ color: '#cfd3d7', roughness: 0.30, metalness: 0.55 });
  const buckleRed = new THREE.MeshStandardMaterial({ color: '#c4322b', roughness: 0.40 });

  const beltCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.13, 0.54, 0.17),
    new THREE.Vector3(1.06, 0.59, 0.34),
    new THREE.Vector3(0.92, 0.60, 0.385),
    new THREE.Vector3(0.76, 0.58, 0.37),
    new THREE.Vector3(0.62, 0.54, 0.33),
    new THREE.Vector3(0.40, 0.49, 0.22),
  ]);
  const beltGeo = new THREE.TubeGeometry(beltCurve, 28, 0.026, 6, false);
  beltGeo.scale(1.0, 1.0, 0.38);
  const belt = new THREE.Mesh(beltGeo, beltMat);
  belt.castShadow = true;
  root.add(belt);

  const buckleGroup = new THREE.Group();
  buckleGroup.position.set(0.89, 0.595, 0.394);
  buckleGroup.rotation.y = -0.14;
  const bHousing = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.026), buckleMetal);
  const bBtn = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.038, 0.014), buckleRed);
  bBtn.position.z = 0.011;
  buckleGroup.add(bHousing, bBtn);
  root.add(buckleGroup);

  // Side walls, yellow window frames & black gaskets
  for (const s of [-1, 1]) {
    const wallX = s * 1.20;
    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.84, 7.6), wallMat);
    lowerWall.position.set(wallX, 0.42, -1.5);
    lowerWall.receiveShadow = true;
    root.add(lowerWall);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 7.6), gasketMat);
    sill.position.set(wallX - s * 0.01, 0.84, -1.5);
    root.add(sill);

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.10, 7.6), yellowFrameMat);
    topRail.position.set(wallX - s * 0.01, 1.68, -1.5);
    root.add(topRail);

    for (let z = 1.65; z >= -5.2; z -= 0.96) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.84, 0.10), yellowFrameMat);
      pillar.position.set(wallX - s * 0.01, 1.26, z);
      pillar.castShadow = false;
      pillar.receiveShadow = true;
      root.add(pillar);

      const gask = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.82, 0.045), gasketMat);
      gask.position.set(wallX - s * 0.01, 1.26, z);
      root.add(gask);

      const sash = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.86), gasketMat);
      sash.position.set(wallX - s * 0.01, 1.32, z - 0.48);
      root.add(sash);
    }
  }

  // Grey riveted metal arched ceiling panels + ribs
  for (const s of [-1, 1]) {
    const eave = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.045, 7.6), ceilingMat);
    eave.position.set(s * 0.97, 1.87, -1.5);
    eave.rotation.z = s * 0.54;
    eave.receiveShadow = true;
    root.add(eave);
  }
  const roofCenter = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.05, 7.6), ceilingMat);
  roofCenter.position.set(0, 2.04, -1.5);
  roofCenter.receiveShadow = true;
  root.add(roofCenter);

  // Longitudinal seam channel strips between roof & eaves
  for (const s of [-1, 1]) {
    const longSeam = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.035, 7.6), ribMat);
    longSeam.position.set(s * 0.74, 2.005, -1.5);
    longSeam.rotation.z = s * 0.25;
    root.add(longSeam);
  }

  // Transverse ribs & dome-head rivets every 0.96 m
  const rivetGeo = new THREE.SphereGeometry(0.017, 10, 8);
  rivetGeo.scale(1, 0.6, 1);
  for (let z = 1.65; z >= -5.2; z -= 0.96) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.042, 0.065), ribMat);
    rib.position.set(0, 2.005, z);
    rib.castShadow = false;
    rib.receiveShadow = true;
    root.add(rib);

    for (const s of [-1, 1]) {
      const eaveRib = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.042, 0.065), ribMat);
      eaveRib.position.set(s * 0.96, 1.855, z);
      eaveRib.rotation.z = s * 0.54;
      root.add(eaveRib);

      // Rivets along sloped eave panels (visible in Shot 1 & 4)
      for (const frac of [0.22, 0.52, 0.80]) {
        const er = new THREE.Mesh(rivetGeo, rivetMat);
        const ex = s * (0.76 + frac * 0.42);
        const ey = 1.985 - frac * 0.25;
        er.position.set(ex, ey, z - 0.48);
        er.rotation.z = s * 0.54;
        root.add(er);
      }
    }

    for (const rx of [-0.58, -0.29, 0, 0.29, 0.58]) {
      const rv = new THREE.Mesh(rivetGeo, rivetMat);
      rv.position.set(rx, 1.982, z);
      root.add(rv);
    }
  }

  // Subtle dim warm dome lights along left side of ceiling
  for (const lz of [-0.5, -2.6]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.032, 0.16), ribMat);
    housing.position.set(-0.62, 1.99, lz);
    root.add(housing);
    const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.020, 0.12), lightLensMat);
    fixture.position.set(-0.62, 1.978, lz);
    root.add(fixture);
  }

  // Back wall bulkhead
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.44, 2.1, 0.1), wallMat);
  backWall.position.set(0, 1.05, -5.25);
  root.add(backWall);

  return root;
}

/**
 * Bus side-window frame for Shot 2: slim dark vertical window post along the left edge
 * and lower yellow sill at bottom-right (no dark box at the top).
 */
export function makeBusWindowFrame() {
  const g = new THREE.Group();
  g.name = 'busWindowFrame';

  const frameMat = new THREE.MeshStandardMaterial({ color: '#1e2124', roughness: 0.82 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: '#c9a02a', roughness: 0.64 });

  // Slim dark vertical bus window post along the left edge of the frame
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.90, 0.045), frameMat);
  leftPost.position.set(-0.210, 0.0, -1.0);
  g.add(leftPost);

  // Subtle angled yellow & dark rubber lower window sill at bottom-right corner
  const botSill = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.04), yellowMat);
  botSill.position.set(0.10, -0.368, -1.0);
  botSill.rotation.z = 0.26;
  g.add(botSill);

  const botGasket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.022, 0.044), frameMat);
  botGasket.position.set(0.095, -0.341, -1.0);
  botGasket.rotation.z = 0.26;
  g.add(botGasket);

  return g;
}

function makeGaugeTexture({ label = 'MPH', sub = '40 MPH', maxVal = 80, needleVal = 40, step = 10, big = true }) {
  return canvasTex(256, 256, (g, w, h) => {
    const cx = w * 0.5, cy = h * 0.5, r = w * 0.46;
    g.fillStyle = '#15181a';
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();

    // Subtle inner dial ring
    g.strokeStyle = '#3c4246';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
    g.stroke();

    const startAng = Math.PI * 0.75;
    const sweep = Math.PI * 1.5;

    // Tick marks & numbers
    const ticks = 32;
    for (let i = 0; i <= ticks; i++) {
      const f = i / ticks;
      const a = startAng + f * sweep;
      const isMaj = i % 4 === 0;
      const r0 = isMaj ? r * 0.72 : r * 0.80;
      const r1 = r * 0.88;
      g.strokeStyle = isMaj ? '#e4e0d4' : '#8a8c88';
      g.lineWidth = isMaj ? 3.5 : 1.8;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      g.stroke();

      if (big && isMaj) {
        const val = Math.round(f * maxVal);
        const rt = r * 0.56;
        g.fillStyle = '#e8e4d8';
        g.font = 'bold 20px sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(val), cx + Math.cos(a) * rt, cy + Math.sin(a) * rt);
      }
    }

    // Labels
    g.fillStyle = '#b4aa90';
    g.font = big ? 'bold 16px sans-serif' : 'bold 20px sans-serif';
    g.textAlign = 'center';
    g.fillText(label, cx, cy + (big ? 42 : 34));
    if (sub) {
      g.fillStyle = '#e8b658';
      g.font = 'bold 17px sans-serif';
      g.fillText(sub, cx, cy + 68);
    }

    // Orange needle
    const nf = needleVal / maxVal;
    const na = startAng + nf * sweep;
    g.strokeStyle = '#ee6820';
    g.lineWidth = big ? 6 : 5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx - Math.cos(na) * 14, cy - Math.sin(na) * 14);
    g.lineTo(cx + Math.cos(na) * (r * 0.78), cy + Math.sin(na) * (r * 0.78));
    g.stroke();

    g.fillStyle = '#2d3134';
    g.beginPath();
    g.arc(cx, cy, 12, 0, Math.PI * 2);
    g.fill();
  }, { srgb: true });
}

function makeWatchDialTexture() {
  return canvasTex(128, 128, (g, w, h) => {
    const cx = 64, cy = 64, r = 58;
    g.fillStyle = '#f5f4ef';
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.strokeStyle = '#1e2022';
      g.lineWidth = i % 3 === 0 ? 3.5 : 1.8;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 43, cy + Math.sin(a) * 43);
      g.lineTo(cx + Math.cos(a) * 53, cy + Math.sin(a) * 53);
      g.stroke();
    }
    // Clock hands (~10:20)
    g.strokeStyle = '#18191b';
    g.lineCap = 'round';
    g.lineWidth = 4.5;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx - 26, cy - 18);
    g.stroke();

    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + 12, cy + 36);
    g.stroke();
  }, { srgb: true });
}

function makeRearViewMirrorTex() {
  return canvasTex(512, 160, (g, w, h) => {
    // Bus interior reflection seen in rear-view mirror (matching sky2.jpg / ref_t2.jpg)
    g.fillStyle = '#5f686a';
    g.fillRect(0, 0, w, h);

    // Side windows with autumn trees
    for (const sx of [0, w - 58]) {
      g.fillStyle = '#c88022';
      g.fillRect(sx, 8, 58, 92);
      g.fillStyle = '#b48818';
      g.fillRect(sx, 0, 58, 10);
      g.fillRect(sx, 96, 58, 8);
      g.fillStyle = '#181a1c';
      g.fillRect(sx + 26, 8, 5, 92);
    }

    // Ribbed ceiling & centre aisle back perspective
    g.fillStyle = '#6f777a';
    g.fillRect(58, 0, w - 116, 42);
    g.fillStyle = '#50575a';
    for (let rx = 80; rx <= w - 80; rx += 56) {
      g.fillRect(rx, 0, 3, 40);
    }
    g.fillStyle = '#1c2020';
    g.fillRect(w * 0.44, 42, w * 0.12, h - 42);

    // Rear green vinyl bench backs
    g.fillStyle = '#1a4233';
    g.beginPath();
    g.roundRect(78, 18, 128, 88, 14);
    g.roundRect(306, 18, 128, 88, 14);
    g.fill();

    // Back passenger (girl in red beanie)
    g.fillStyle = '#7c2424';
    g.beginPath();
    g.arc(214, 34, 18, Math.PI, 0);
    g.fill();
    g.fillStyle = '#9c6244';
    g.beginPath();
    g.ellipse(214, 48, 14, 16, 0, 0, Math.PI * 2);
    g.fill();

    // Foreground left: Plush Rex in green seat + seatbelt
    g.fillStyle = '#7ca058';
    g.beginPath();
    g.ellipse(112, 114, 24, 18, 0, 0, Math.PI * 2);
    g.arc(134, 96, 13, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ca6c38';
    for (const bx of [95, 106, 117]) {
      g.beginPath();
      g.arc(bx, 93, 5, Math.PI, 0);
      g.fill();
    }
    g.fillStyle = '#1e2022';
    g.fillRect(88, 110, 48, 9);
    g.fillStyle = '#c8342a';
    g.fillRect(108, 111, 7, 7);

    // Foreground left-center: Kid in #3f63a8 blue puffer
    g.fillStyle = '#3f63a8';
    g.beginPath();
    g.roundRect(148, 88, 54, 70, 14);
    g.fill();
    g.fillStyle = '#f0b98f';
    g.beginPath();
    g.ellipse(175, 68, 20, 18, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#3b2416';
    g.beginPath();
    g.arc(175, 60, 21, Math.PI * 0.95, Math.PI * 2.05);
    g.fill();
    g.fillStyle = '#181412';
    g.beginPath();
    g.arc(167, 68, 3, 0, Math.PI * 2);
    g.arc(183, 68, 3, 0, Math.PI * 2);
    g.fill();

    // Foreground right: Kid with round glasses in yellow puffer
    g.fillStyle = '#d4a022';
    g.beginPath();
    g.roundRect(320, 86, 56, 72, 14);
    g.fill();
    g.fillStyle = '#f0b98f';
    g.beginPath();
    g.ellipse(348, 66, 20, 18, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#6d4424';
    g.beginPath();
    g.arc(348, 56, 21, Math.PI * 0.95, Math.PI * 2.05);
    g.fill();
    g.strokeStyle = '#18181a';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(340, 66, 7, 0, Math.PI * 2);
    g.arc(356, 66, 7, 0, Math.PI * 2);
    g.stroke();

    // Subtle mirror glass reflection sheen
    const sheen = g.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(255,255,255,0.08)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.06)');
    g.fillStyle = sheen;
    g.fillRect(0, 0, w, h);
  }, { srgb: true });
}

function makeCrayonDrawingTex() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#e5dcc8';
    g.fillRect(0, 0, w, h);
    // Child's crayon drawing of an orange autumn tree
    g.fillStyle = '#5a3a22';
    g.fillRect(w * 0.45, h * 0.56, 12, 46);
    g.strokeStyle = '#c84a18';
    g.lineWidth = 5;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      g.beginPath();
      g.moveTo(w * 0.5, h * 0.42);
      g.lineTo(w * 0.5 + Math.cos(a) * 32, h * 0.42 + Math.sin(a) * 26);
      g.stroke();
    }
    g.fillStyle = '#5c7238';
    g.fillRect(10, h * 0.88, w - 20, 6);
  }, { srgb: true });
}

function buildDriverHandAndArm(side, wristPos, cornerPos, skinMat, sleeveMat, cuffStripeMat, withWatch = false) {
  // side: -1 for left hand (10 o'clock), +1 for right hand (2 o'clock).
  // Wrists angle outward to bottom corners, palms face inward toward wheel center,
  // and rounded fingers curl forward over the rim.
  const group = new THREE.Group();

  const armVec = new THREE.Vector3().subVectors(cornerPos, wristPos);
  const armLen = armVec.length();
  const armDir = armVec.clone().normalize();
  const upVec = new THREE.Vector3(0, 1, 0);

  // Hand group at wristPos: local -Y is palm (facing inward toward wheel center),
  // local -Z extends forward over rim, local +Y is back of hand (angled outward-up).
  const hand = new THREE.Group();
  hand.position.copy(wristPos);
  hand.rotation.set(0.30, side * 0.26, -side * 0.80);
  group.add(hand);

  // Soft rounded palm block gripping the wheel rim with palm facing inward
  const palmGeo = new THREE.SphereGeometry(0.035, 18, 14);
  palmGeo.scale(1.02, 0.54, 1.06);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.position.set(0, 0.006, -0.016);
  palm.castShadow = true;
  hand.add(palm);

  // 4 short rounded cartoon fingers curling forward (-Z) and down (-Y) around the rim
  const fSpecs = [
    [-0.022, 0.017, -0.10],
    [-0.007, 0.020, -0.03],
    [0.008, 0.019, 0.03],
    [0.022, 0.016, 0.10],
  ];
  for (const [fx, fLen, fYaw] of fSpecs) {
    const fRoot = new THREE.Group();
    fRoot.position.set(fx * -side, 0.008, -0.044);
    fRoot.rotation.y = fYaw * -side;

    const seg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0096, fLen, 8, 12), skinMat);
    seg1.rotation.x = Math.PI / 2 + 0.55;
    seg1.position.set(0, -0.006, -0.011);
    seg1.castShadow = true;
    fRoot.add(seg1);

    const seg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0088, fLen * 0.90, 8, 12), skinMat);
    seg2.rotation.x = 0.24;
    seg2.position.set(0, -0.022, -0.019);
    seg2.castShadow = true;
    fRoot.add(seg2);

    hand.add(fRoot);
  }

  // Rounded thumb gripping inner/back side of rim (medial side = -side * X)
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0108, 0.022, 8, 12), skinMat);
  thumb.position.set(-side * 0.034, -0.002, -0.016);
  thumb.rotation.set(Math.PI / 2 + 0.24, 0, side * 0.55);
  thumb.castShadow = true;
  hand.add(thumb);

  // Forearm + wrist + navy sleeve (#1f2a44) + wide orange cuff stripe (#c8742a) out to bottom corner
  const armPivot = new THREE.Group();
  armPivot.position.copy(wristPos);
  armPivot.quaternion.setFromUnitVectors(upVec, armDir);
  group.add(armPivot);

  // Bare skin wrist
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.085, 16), skinMat);
  wrist.position.set(0, 0.038, 0);
  wrist.castShadow = true;
  armPivot.add(wrist);

  // Navy jacket sleeve (#1f2a44): radiusBottom=0.037 at wrist (-Y), radiusTop=0.049 at elbow (+Y)
  const sleeveLen = Math.max(0.28, armLen - 0.055);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.037, sleeveLen, 18), sleeveMat);
  sleeve.position.set(0, 0.075 + sleeveLen * 0.5, 0);
  sleeve.castShadow = true;
  armPivot.add(sleeve);

  // Wide orange cuff stripe (#c8742a) at each sleeve end
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.0422, 0.0405, 0.036, 18), cuffStripeMat);
  stripe.position.set(0, 0.098, 0);
  armPivot.add(stripe);

  if (withWatch) {
    // Silver round watch with white face turned up directly toward the camera and brown strap
    const watch = new THREE.Group();
    watch.position.set(0, 0.048, 0);

    const strap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0285, 0.0285, 0.017, 20),
      new THREE.MeshStandardMaterial({ color: '#633d24', roughness: 0.70 })
    );
    watch.add(strap);

    const dialHolder = new THREE.Group();
    const watchWorldPos = wristPos.clone().addScaledVector(armDir, 0.048);
    const camUpWorld = new THREE.Vector3(0.0, 2.34, -0.14).sub(watchWorldPos).normalize();
    const camUpLocal = camUpWorld.clone().applyQuaternion(armPivot.quaternion.clone().invert());
    camUpLocal.y = 0;
    if (camUpLocal.lengthSq() > 1e-5) camUpLocal.normalize();
    else camUpLocal.set(0, 0, 1);

    const watchQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), camUpLocal);
    dialHolder.quaternion.copy(watchQuat);
    dialHolder.position.copy(camUpLocal).multiplyScalar(0.028);

    const caseMat = new THREE.MeshStandardMaterial({ color: '#d4d8dc', roughness: 0.24, metalness: 0.72 });
    const wCase = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 24), caseMat);
    dialHolder.add(wCase);

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.0215, 0.0024, 8, 24), caseMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.y = 0.0038;
    dialHolder.add(bezel);

    const dial = new THREE.Mesh(
      new THREE.CircleGeometry(0.0195, 24),
      new THREE.MeshStandardMaterial({
        map: makeWatchDialTexture(),
        roughness: 0.34,
        emissive: new THREE.Color('#7a7870'),
        emissiveIntensity: 0.08,
      })
    );
    dial.rotation.x = -Math.PI / 2;
    dial.position.y = 0.0046;
    dialHolder.add(dial);

    watch.add(dialHolder);
    armPivot.add(watch);
  }

  return group;
}

/**
 * Driver POV bus hood (#f2b51c), diagonal wiper, dark windshield frame, long top rear-view mirror,
 * round light grey-blue side mirror, dark dashboard with MPH/RPM/FUEL gauges, tilted steering wheel,
 * and wide-apart hands at 10 & 2 o'clock with navy sleeves, orange cuff stripes, and silver wristwatch (Shot 3).
 */
export function makeBusDriverCab({ mirrorMap = null } = {}) {
  const g = new THREE.Group();
  g.name = 'busDriverCab';

  const hoodMat = new THREE.MeshStandardMaterial({ color: '#d6a228', roughness: 0.52, metalness: 0.06 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1b1d1f', roughness: 0.74 });
  const dashMat = new THREE.MeshStandardMaterial({ color: '#26282b', roughness: 0.78 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: '#787d82', roughness: 0.38, metalness: 0.48 });
  const mirrorGlass = new THREE.MeshStandardMaterial({
    color: '#6e90a6',
    roughness: 0.32,
    metalness: 0.10,
    emissive: new THREE.Color('#344c5c'),
    emissiveIntensity: 0.08,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: '#e8b38c',
    roughness: 0.80,
    metalness: 0.0,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: '#1f2a44',
    roughness: 0.82,
    metalness: 0.0,
  });
  const cuffStripeMat = new THREE.MeshStandardMaterial({
    color: '#b86c28',
    roughness: 0.76,
    metalness: 0.0,
  });

  // ---- Smaller Rounded Yellow School-Bus Hood at bottom-right of windshield ----
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(0.0, 0.0);
  hoodShape.lineTo(0.76, 0.0);
  hoodShape.lineTo(0.76, 0.13);
  hoodShape.quadraticCurveTo(0.76, 0.18, 0.64, 0.19);
  hoodShape.lineTo(0.14, 0.19);
  hoodShape.quadraticCurveTo(0.02, 0.18, 0.0, 0.11);
  hoodShape.closePath();

  const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
    depth: 1.18,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.040,
    bevelSegments: 4,
    curveSegments: 10,
  });
  hoodGeo.translate(-0.08, 1.660, -2.42);
  const hoodBody = new THREE.Mesh(hoodGeo, hoodMat);
  hoodBody.castShadow = true;
  hoodBody.receiveShadow = true;
  g.add(hoodBody);

  // Yellow cowl lip at base of windshield
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.24), hoodMat);
  cowl.position.set(0.0, 1.880, -1.20);
  g.add(cowl);

  // Black windshield wiper arm lying diagonally from lower left up toward center of hood
  const wiperGroup = new THREE.Group();
  wiperGroup.position.set(-0.08, 2.002, -1.16);
  wiperGroup.rotation.z = 0.20;
  const wiperArm = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.015, 0.016), darkMat);
  wiperGroup.add(wiperArm);
  const wiperBlade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.014), darkMat);
  wiperBlade.position.set(-0.10, 0.012, 0.0);
  wiperBlade.rotation.z = -0.06;
  wiperGroup.add(wiperBlade);
  g.add(wiperGroup);

  // Dark windshield left A-pillar & top header
  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 0.08), darkMat);
  pillarL.position.set(-0.255, 2.28, -0.96);
  g.add(pillarL);

  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.09, 0.08), darkMat);
  topFrame.position.set(0, 2.665, -0.96);
  g.add(topFrame);

  // ---- Long Black-Rimmed Rear-View Mirror at Very Top Edge of Frame (~1/6 height) + Crayon Drawing ----
  const rvmGroup = new THREE.Group();
  rvmGroup.position.set(0.0, 2.562, -0.78);
  rvmGroup.scale.setScalar(0.90);
  g.add(rvmGroup);

  const rvmStalk = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.09, 0.026), bezelMat);
  rvmStalk.position.set(0.02, 0.055, -0.01);
  rvmGroup.add(rvmStalk);

  const rvmFrame = new THREE.Mesh(new THREE.BoxGeometry(0.362, 0.096, 0.018), darkMat);
  rvmGroup.add(rvmFrame);

  const rvmGeo = new THREE.PlaneGeometry(0.346, 0.080);
  if (mirrorMap) {
    // Flip mirror reflection horizontally
    const uvAttr = rvmGeo.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setX(i, 1.0 - uvAttr.getX(i));
    }
    uvAttr.needsUpdate = true;
  }
  const rvmGlass = new THREE.Mesh(
    rvmGeo,
    new THREE.MeshBasicMaterial({ map: mirrorMap || makeRearViewMirrorTex(), toneMapped: Boolean(mirrorMap), fog: false })
  );
  rvmGlass.position.z = 0.010;
  rvmGroup.add(rvmGlass);

  const crayonNote = new THREE.Mesh(
    new THREE.PlaneGeometry(0.048, 0.058),
    new THREE.MeshBasicMaterial({ map: makeCrayonDrawingTex(), fog: false })
  );
  crayonNote.position.set(0.194, -0.008, 0.004);
  crayonNote.rotation.z = -0.06;
  rvmGroup.add(crayonNote);

  // ---- Round Light Blue-Grey Side Mirror on Black Stalk from Left Window Post ----
  const stalkStart = new THREE.Vector3(-0.37, 1.97, -1.525);
  const stalkEnd = new THREE.Vector3(-0.232, 2.045, -1.518);
  const stalkVec = new THREE.Vector3().subVectors(stalkEnd, stalkStart);
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, stalkVec.length(), 10), darkMat);
  stalk.position.copy(stalkStart).addScaledVector(stalkVec, 0.5);
  stalk.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), stalkVec.normalize());
  g.add(stalk);

  const mirrorRim = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.020, 24), darkMat);
  mirrorRim.rotation.x = Math.PI / 2;
  mirrorRim.position.set(-0.232, 2.045, -1.50);
  g.add(mirrorRim);

  const mirrorFace = new THREE.Mesh(new THREE.CircleGeometry(0.060, 24), mirrorGlass);
  mirrorFace.position.set(-0.232, 2.045, -1.488);
  g.add(mirrorFace);

  // ---- Dark Charcoal Dashboard, Speedometer & Side Gauges (d=0.80 m from camera) ----
  const dashBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.26), dashMat);
  dashBody.position.set(0, 1.885, -1.07);
  dashBody.receiveShadow = true;
  g.add(dashBody);

  const dashBrow = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.58, 14), dashMat);
  dashBrow.rotation.z = Math.PI / 2;
  dashBrow.position.set(0, 2.012, -0.98);
  g.add(dashBrow);

  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.16),
    new THREE.MeshStandardMaterial({ color: '#141618', roughness: 0.7 })
  );
  panel.position.set(0, 1.968, -0.938);
  g.add(panel);

  function addGauge(gx, gy, r, texOpts) {
    const gg = new THREE.Group();
    gg.position.set(gx, gy, -0.934);

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0038, 8, 28), bezelMat);
    gg.add(bezel);

    const face = new THREE.Mesh(
      new THREE.CircleGeometry(r * 0.96, 28),
      new THREE.MeshStandardMaterial({
        map: makeGaugeTexture(texOpts),
        roughness: 0.32,
        emissive: new THREE.Color('#6a6456'),
        emissiveIntensity: 0.20,
      })
    );
    face.position.z = 0.001;
    gg.add(face);
    g.add(gg);
  }

  addGauge(0.0, 1.992, 0.048, { label: 'MPH', sub: '40 MPH', maxVal: 80, needleVal: 40, big: true });
  addGauge(-0.088, 1.984, 0.026, { label: 'RPM', sub: '', maxVal: 60, needleVal: 26, big: false });
  addGauge(0.088, 1.984, 0.026, { label: 'FUEL', sub: '', maxVal: 100, needleVal: 64, big: false });
  addGauge(0.088, 1.940, 0.017, { label: 'TEMP', sub: '', maxVal: 100, needleVal: 48, big: false });

  // ---- Tilted Steering Wheel + Hands Wide Apart at 10 & 2 o'clock ----
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(0.0, 2.010, -0.70);
  wheelGroup.rotation.x = -0.56;
  g.add(wheelGroup);

  const rimRadius = 0.185;
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(rimRadius, 0.016, 14, 44), darkMat);
  wheelRim.castShadow = true;
  wheelGroup.add(wheelRim);

  const hornPad = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.048, 0.022, 24), dashMat);
  hornPad.rotation.x = Math.PI / 2;
  hornPad.position.z = 0.004;
  wheelGroup.add(hornPad);

  const hornRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.0026, 8, 28), bezelMat);
  hornRing.position.z = 0.016;
  wheelGroup.add(hornRing);

  for (const sx of [-1, 1]) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.020, 0.012), dashMat);
    spoke.position.set(sx * 0.105, -0.024, 0.0);
    spoke.rotation.z = sx * -0.24;
    wheelGroup.add(spoke);
  }

  // Exact world positions on wheel rim wider apart (~10 & ~2 o'clock, leaving speedometer open)
  wheelGroup.updateMatrixWorld(true);
  const leftAng = Math.PI * 0.5 + 0.88;
  const rightAng = Math.PI * 0.5 - 0.88;
  const leftWristPos = new THREE.Vector3(Math.cos(leftAng) * rimRadius, Math.sin(leftAng) * rimRadius, 0.006)
    .applyMatrix4(wheelGroup.matrixWorld);
  const rightWristPos = new THREE.Vector3(Math.cos(rightAng) * rimRadius, Math.sin(rightAng) * rimRadius, 0.006)
    .applyMatrix4(wheelGroup.matrixWorld);

  // Left arm (with silver round watch) & right arm slanting out to bottom corners without crossing
  g.add(buildDriverHandAndArm(
    -1, leftWristPos, new THREE.Vector3(-0.29, 1.84, -0.44),
    skinMat, sleeveMat, cuffStripeMat, true
  ));
  g.add(buildDriverHandAndArm(
    1, rightWristPos, new THREE.Vector3(0.29, 1.84, -0.44),
    skinMat, sleeveMat, cuffStripeMat, false
  ));

  return g;
}
