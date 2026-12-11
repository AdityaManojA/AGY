import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted } from '../materials/painted.js';
import { createGroundMaterial } from '../materials/ground.js';
import { rng, clamp, lerp } from '../core/time.js';
import { makeSignTexture } from './sign.js';

const TANK_STATES = new Set(['intact', 'popping', 'burst', 'gone']);

const TANK_CX = 12.0;
const TANK_CZ = -26.0;
const TANK_R = 13.5;
const TANK_H = 16.5;
const SEAM_DIR_X = -0.28;
const SEAM_DIR_Z = 0.96;
const SEAM_THETA = Math.atan2(SEAM_DIR_X, SEAM_DIR_Z);

function addSolid(parent, mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function applySetFogGuard(mat) {
  if (!mat || mat.userData?.northendFogGuarded) return mat;
  mat.userData.northendFogGuarded = true;
  const prevKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey() : '';
  const prevCompile = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => `${prevKey}|northend-fog25`;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <fog_fragment>',
      `
      #ifdef USE_FOG
        #ifdef FOG_EXP2
          float nhFogDepth = max(0.0, vFogDepth - 24.0);
          float fogFactor = 1.0 - exp( - fogDensity * fogDensity * nhFogDepth * nhFogDepth );
        #else
          float nhNear = max(fogNear, 25.0);
          float nhFar = max(fogFar, nhNear + 24.0);
          float fogFactor = smoothstep( nhNear, nhFar, vFogDepth );
        #endif
        fogFactor = min(fogFactor, 0.70);
        gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
      #endif
      `
    );
  };
  mat.needsUpdate = true;
  return mat;
}

function applyMolassesLook(mat) {
  if (!mat || mat.userData?.northendMolassesLook) return mat;
  mat.userData.northendMolassesLook = true;
  const prevKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey() : '';
  const prevCompile = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => `${prevKey}|northend-molasses-v1`;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
      #include <lights_fragment_end>
      {
        vec3 molDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
        float molLuma = max(dot(molDiffuse, vec3(0.2126, 0.7152, 0.0722)), 0.002);

        // Tint sky/envMap reflection warm amber-brown and cap relative to diffuse
        // so bright presets (warm-day, dawn, fog-day) never wash the flood into snow or pink ice
        reflectedLight.indirectSpecular *= vec3(0.92, 0.46, 0.16);
        float indSpecLuma = dot(reflectedLight.indirectSpecular, vec3(0.2126, 0.7152, 0.0722));
        float maxIndSpec = molLuma * 0.26;
        if (indSpecLuma > maxIndSpec && indSpecLuma > 1e-6) {
          reflectedLight.indirectSpecular *= maxIndSpec / indSpecLuma;
        }

        // Small warm caramel highlights from direct lights, no broad white glare
        reflectedLight.directSpecular *= vec3(1.0, 0.56, 0.22);
        float dirSpecLuma = dot(reflectedLight.directSpecular, vec3(0.2126, 0.7152, 0.0722));
        float maxDirSpec = molLuma * 1.35 + 0.008;
        if (dirSpecLuma > maxDirSpec && dirSpecLuma > 1e-6) {
          reflectedLight.directSpecular *= maxDirSpec / dirSpecLuma;
        }
      }
      `
    );
  };
  mat.needsUpdate = true;
  return applySetFogGuard(mat);
}

function makeMolassesMaps(track, repeat = [2, 2]) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  const rand = rng('northend:molassesMapsV2');

  // Rich opaque dark molasses brown base (#4d2509) with viscous swirls
  ctx.fillStyle = '#4d2509';
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#dbdbdb';
  rCtx.fillRect(0, 0, size, size);

  const wrapOffsets = [
    [0, 0], [-size, 0], [size, 0],
    [0, -size], [0, size],
    [-size, -size], [size, -size], [-size, size], [size, size],
  ];

  // Viscous thickness lobes & tonal swirls
  for (let i = 0; i < 140; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 24 + rand() * 68;
    const ry = rx * (0.35 + rand() * 0.45);
    const a = rand() * Math.PI;
    const isCrest = rand() > 0.45;
    ctx.fillStyle = isCrest ? 'rgba(94,48,16,0.38)' : 'rgba(46,20,6,0.40)';
    for (const [ox, oy] of wrapOffsets) {
      if (x + ox < -rx || x + ox > size + rx || y + oy < -rx || y + oy > size + rx) continue;
      ctx.save();
      ctx.translate(x + ox, y + oy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const rBump = Math.max(rx, ry);
    for (const [ox, oy] of wrapOffsets) {
      const bx = x + ox;
      const by = y + oy;
      if (bx < -rBump || bx > size + rBump || by < -rBump || by > size + rBump) continue;
      const g = bCtx.createRadialGradient(bx, by, 0, bx, by, rBump);
      const val = isCrest ? 205 : 65;
      g.addColorStop(0, `rgba(${val},${val},${val},0.22)`);
      g.addColorStop(1, `rgba(${val},${val},${val},0)`);
      bCtx.fillStyle = g;
      bCtx.beginPath();
      bCtx.arc(bx, by, rBump, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  // Curved viscous drag ripples (thick goo ridges + glossy crests)
  ctx.lineCap = 'round';
  bCtx.lineCap = 'round';
  rCtx.lineCap = 'round';
  for (let i = 0; i < 85; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 65 + rand() * 150;
    const dy1 = (rand() - 0.5) * 34;
    const dy2 = (rand() - 0.5) * 22;
    const lw = 5 + rand() * 9;

    ctx.strokeStyle = rand() > 0.48 ? 'rgba(110,58,20,0.32)' : 'rgba(42,18,5,0.36)';
    ctx.lineWidth = lw;
    bCtx.strokeStyle = 'rgba(225,225,225,0.28)';
    bCtx.lineWidth = lw * 1.1;
    rCtx.strokeStyle = 'rgba(185,185,185,0.45)';
    rCtx.lineWidth = lw * 0.85;

    for (const [ox, oy] of wrapOffsets) {
      const sx = x + ox;
      const sy = y + oy;
      if (sx < -len || sx > size + len || sy < -40 || sy > size + 40) continue;
      for (const targetCtx of [ctx, bCtx, rCtx]) {
        targetCtx.beginPath();
        targetCtx.moveTo(sx, sy);
        targetCtx.quadraticCurveTo(sx + len * 0.5, sy + dy1, sx + len, sy + dy2);
        targetCtx.stroke();
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  const roughnessMap = new THREE.CanvasTexture(rCanvas);

  for (const tex of [map, bumpMap, roughnessMap]) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    track(tex);
  }
  return { map, bumpMap, roughnessMap };
}

function makeMolassesGlossMat(trackMat) {
  const { map, bumpMap, roughnessMap } = makeMolassesMaps(trackMat, [3, 6]);
  return applyMolassesLook(trackMat(new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.075,
    roughnessMap,
    color: new THREE.Color('#ffffff'),
    metalness: 0.0,
    roughness: 0.34,
    envMapIntensity: 0.25,
  })));
}

function makeMolassesWaveMat(trackMat) {
  const { map, bumpMap, roughnessMap } = makeMolassesMaps(trackMat, [3, 4]);
  return applyMolassesLook(trackMat(new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.095,
    roughnessMap,
    color: new THREE.Color('#ffffff'),
    metalness: 0.0,
    roughness: 0.30,
    envMapIntensity: 0.28,
  })));
}

function makeMolassesDripMat(trackMat) {
  return applyMolassesLook(trackMat(new THREE.MeshStandardMaterial({
    color: new THREE.Color('#452008'),
    metalness: 0.0,
    roughness: 0.28,
    envMapIntensity: 0.22,
  })));
}

function makeTankTexture(track, isInterior = false) {
  const size = isInterior ? 1024 : 2048;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = rng(isInterior ? 'northend:tankInnerV2' : 'northend:tankOuterV2');

  ctx.fillStyle = isInterior ? '#2c1507' : '#4e2c1a';
  ctx.fillRect(0, 0, size, size);

  // Brushed iron paint & weathered blotches
  for (let i = 0; i < 850; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = (18 + rand() * 54) * (size / 1024);
    const ry = rx * (0.25 + rand() * 0.45);
    ctx.fillStyle = isInterior
      ? (rand() > 0.5 ? 'rgba(61,31,10,0.22)' : 'rgba(26,11,3,0.26)')
      : (rand() > 0.5 ? 'rgba(112,66,38,0.18)' : 'rgba(28,12,5,0.20)');
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5 horizontal rings x 20 vertical plate seams with visible rivet rows
  const rows = 5;
  const cols = 20;
  const rowH = size / rows;
  const colW = size / cols;
  const sc = size / 1024;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const off = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + off;
      const shade = (rand() - 0.5) * 0.09;
      ctx.fillStyle = shade > 0
        ? `rgba(88,48,28,${shade.toFixed(3)})`
        : `rgba(14,6,3,${(-shade).toFixed(3)})`;
      ctx.fillRect(x, y, colW, rowH);
    }

    // Horizontal plate seam + subtle bevel
    ctx.strokeStyle = isInterior ? 'rgba(10,3,1,0.78)' : 'rgba(14,6,2,0.88)';
    ctx.lineWidth = 3.2 * sc;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();

    if (!isInterior) {
      ctx.strokeStyle = 'rgba(102,58,34,0.34)';
      ctx.lineWidth = 1.6 * sc;
      ctx.beginPath();
      ctx.moveTo(0, y + 3.5 * sc);
      ctx.lineTo(size, y + 3.5 * sc);
      ctx.stroke();
    }

    // Double row of prominent rivets along horizontal lap seam
    const stepX = 11 * sc;
    for (let rx = 6 * sc; rx < size; rx += stepX) {
      for (const ryOff of [7 * sc, 15 * sc]) {
        ctx.fillStyle = isInterior ? 'rgba(18,7,2,0.85)' : 'rgba(14,6,2,0.92)';
        ctx.beginPath();
        ctx.arc(rx, y + ryOff, 2.5 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isInterior ? 'rgba(58,24,10,0.55)' : 'rgba(94,54,34,0.82)';
        ctx.beginPath();
        ctx.arc(rx - 0.6 * sc, y + ryOff - 0.6 * sc, 1.3 * sc, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Vertical plate seams + rivets
    for (let col = 0; col <= cols; col++) {
      const vx = ((col * colW + off) % size + size) % size;
      ctx.strokeStyle = isInterior ? 'rgba(10,3,1,0.72)' : 'rgba(14,6,2,0.85)';
      ctx.lineWidth = 2.8 * sc;
      ctx.beginPath();
      ctx.moveTo(vx, y);
      ctx.lineTo(vx, y + rowH);
      ctx.stroke();

      for (let ry = y + 18 * sc; ry < y + rowH - 8 * sc; ry += 11 * sc) {
        ctx.fillStyle = 'rgba(14,6,2,0.90)';
        ctx.beginPath();
        ctx.arc(vx + 5.5 * sc, ry, 2.3 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isInterior ? 'rgba(58,24,10,0.5)' : 'rgba(92,52,32,0.78)';
        ctx.beginPath();
        ctx.arc(vx + 4.9 * sc, ry - 0.5 * sc, 1.2 * sc, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Heavy dark molasses drip stains running down seams
  const stainCount = isInterior ? 75 : 58;
  for (let i = 0; i < stainCount; i++) {
    const useSeam = rand() < 0.72;
    const rowIdx = Math.floor(rand() * rows);
    const sy = rowIdx * rowH;
    const off = (rowIdx % 2) * (colW * 0.5);
    const sx = useSeam
      ? (((Math.floor(rand() * cols) * colW + off + (rand() - 0.5) * 14 * sc) % size) + size) % size
      : rand() * size;
    const len = (isInterior ? 0.38 : 0.16 + rand() * 0.42) * size;
    const w = (4 + rand() * 9) * sc;
    const gr = ctx.createLinearGradient(0, sy, 0, sy + len);
    gr.addColorStop(0.0, 'rgba(14, 4, 1, 0.90)');
    gr.addColorStop(0.55, 'rgba(22, 8, 2, 0.65)');
    gr.addColorStop(1.0, 'rgba(22, 8, 2, 0.0)');
    ctx.fillStyle = gr;
    ctx.fillRect(sx - w * 0.5, sy, w, len);

    // Narrow darker center run inside each stain
    ctx.fillStyle = 'rgba(10, 3, 1, 0.68)';
    ctx.fillRect(sx - w * 0.18, sy, w * 0.36, len * 0.72);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  track(tex);
  return tex;
}

function createMaterials(trackMat, disposables) {
  const guard = (m) => applySetFogGuard(m);

  const cobble = guard(createGroundMaterial('cobble', 'northend:cobble', disposables));
  if (cobble.map) {
    cobble.map.repeat.set(5.14, 29.1);
  }

  const apron = guard(painted({
    base: '#4e4840',
    variation: 0.55,
    pattern: 'cobbles',
    grime: 0.45,
    size: 512,
    seed: 'northend:apron',
    roughness: 0.86,
    repeat: [6, 6],
  }));

  const sidewalk = guard(painted({
    base: '#aea696',
    variation: 0.45,
    pattern: 'plaster',
    grime: 0.38,
    size: 512,
    seed: 'northend:sidewalk',
    roughness: 0.85,
    repeat: [2, 18],
  }));

  const brickRed = guard(painted({
    base: '#944330',
    variation: 0.65,
    pattern: 'bricks',
    grime: 0.48,
    size: 1024,
    seed: 'northend:brickRed',
    roughness: 0.84,
    repeat: [2, 3],
  }));

  const brickBrown = guard(painted({
    base: '#6e3f30',
    variation: 0.6,
    pattern: 'bricks',
    grime: 0.52,
    size: 1024,
    seed: 'northend:brickBrown',
    roughness: 0.86,
    repeat: [2, 3],
  }));

  const brickTan = guard(painted({
    base: '#9e6f4e',
    variation: 0.55,
    pattern: 'bricks',
    grime: 0.44,
    size: 1024,
    seed: 'northend:brickTan',
    roughness: 0.84,
    repeat: [2, 3],
  }));

  const limestone = guard(painted({
    base: '#b8af9e',
    variation: 0.4,
    pattern: 'plates',
    grime: 0.35,
    size: 512,
    seed: 'northend:limestone',
    roughness: 0.82,
  }));

  const steelDark = guard(painted({
    base: '#2b323b',
    variation: 0.45,
    pattern: 'plates',
    grime: 0.45,
    size: 1024,
    seed: 'northend:steelDark',
    roughness: 0.64,
    metalness: 0.24,
    repeat: [2, 1],
  }));

  const iron = guard(painted({
    base: '#1e2228',
    variation: 0.35,
    pattern: 'rust',
    grime: 0.45,
    size: 512,
    seed: 'northend:iron',
    roughness: 0.62,
    metalness: 0.26,
  }));

  const wood = guard(painted({
    base: '#6b4729',
    variation: 0.55,
    pattern: 'planks',
    grime: 0.48,
    size: 512,
    seed: 'northend:woodV2',
    roughness: 0.84,
  }));

  const horseBrown = guard(painted({
    base: '#5a361e',
    variation: 0.45,
    pattern: 'plaster',
    grime: 0.3,
    size: 256,
    seed: 'northend:horseBrown',
    roughness: 0.78,
  }));

  const pierWood = guard(painted({
    base: '#644228',
    variation: 0.6,
    pattern: 'planks',
    grime: 0.58,
    size: 1024,
    seed: 'northend:pierWood',
    roughness: 0.86,
    repeat: [4, 4],
  }));

  const water = guard(painted({
    base: '#254a73',
    variation: 0.58,
    pattern: 'water',
    grime: 0.12,
    size: 1024,
    seed: 'northend:water',
    roughness: 0.48,
    metalness: 0.16,
    repeat: [10, 10],
  }));

  const windowDark = guard(trackMat(new THREE.MeshStandardMaterial({
    color: 0x202b38,
    roughness: 0.4,
    metalness: 0.2,
  })));

  const fireRed = guard(painted({
    base: '#a62c24',
    variation: 0.4,
    pattern: 'planks',
    grime: 0.25,
    size: 512,
    seed: 'northend:fireRed',
    roughness: 0.65,
  }));

  const trainMaroon = guard(painted({
    base: '#7d2824',
    variation: 0.35,
    pattern: 'plates',
    grime: 0.28,
    size: 512,
    seed: 'northend:trainMaroon',
    roughness: 0.58,
    metalness: 0.15,
  }));

  const trainCream = guard(painted({
    base: '#dfd2b2',
    variation: 0.3,
    pattern: 'plaster',
    grime: 0.2,
    size: 256,
    seed: 'northend:trainCream',
    roughness: 0.65,
  }));

  const molasses = makeMolassesGlossMat(trackMat);
  const waveMat = makeMolassesWaveMat(trackMat);
  const dripMat = makeMolassesDripMat(trackMat);

  const puffMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xe6e0d4,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    toneMapped: false,
  }));

  const streakMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xe6e0d4,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    toneMapped: false,
  }));

  const brassMat = guard(trackMat(new THREE.MeshStandardMaterial({
    color: 0xd4a843,
    roughness: 0.32,
    metalness: 0.78,
  })));

  const lampGlobe = guard(trackMat(new THREE.MeshStandardMaterial({
    color: 0xf4ecd8,
    emissive: new THREE.Color(0xffcf70),
    emissiveIntensity: 0.45,
    roughness: 0.35,
  })));

  const fireGlobe = guard(trackMat(new THREE.MeshStandardMaterial({
    color: 0xe63b2e,
    emissive: new THREE.Color(0xff3824),
    emissiveIntensity: 0.6,
    roughness: 0.35,
  })));

  return {
    cobble,
    apron,
    sidewalk,
    brickRed,
    brickBrown,
    brickTan,
    limestone,
    steelDark,
    iron,
    wood,
    horseBrown,
    pierWood,
    water,
    windowDark,
    fireRed,
    trainMaroon,
    trainCream,
    molasses,
    waveMat,
    dripMat,
    puffMat,
    streakMat,
    brassMat,
    lampGlobe,
    fireGlobe,
  };
}

function buildCommercialStreetAndHarbour(group, mats, trackGeo, trackMat) {
  const basePlaneGeo = trackGeo(new THREE.PlaneGeometry(240, 240));
  basePlaneGeo.rotateX(-Math.PI / 2);
  const basePlane = new THREE.Mesh(basePlaneGeo, mats.apron);
  basePlane.position.set(0, -1.65, -20);
  group.add(basePlane);

  // Commercial Street cobbled roadway: x in [-7.2, +7.2], z in [-39.5, +42.0]
  const roadGeo = trackGeo(new THREE.PlaneGeometry(14.4, 81.5));
  roadGeo.rotateX(-Math.PI / 2);
  const road = new THREE.Mesh(roadGeo, mats.cobble);
  road.position.set(0, 0, 1.25);
  road.receiveShadow = true;
  group.add(road);

  // Tank yard apron east of Commercial Street: x in [+7.2, +26.5], z in [-39.5, +42.0]
  const yardGeo = trackGeo(new THREE.BoxGeometry(19.3, 1.4, 81.5));
  const yard = addSolid(group, new THREE.Mesh(yardGeo, mats.apron), false, true);
  yard.position.set(16.85, -0.7, 1.25);

  // West sidewalk: x in [-10.5, -7.2], top at y = 0.14
  const westSwGeo = trackGeo(new RoundedBoxGeometry(3.3, 0.28, 81.5, 2, 0.03));
  const westSw = addSolid(group, new THREE.Mesh(westSwGeo, mats.sidewalk), false, true);
  westSw.position.set(-8.85, 0.0, 1.25);

  // East curb / sidewalk along south street: z in [-4.5, +42.0]
  const eastSwGeo = trackGeo(new RoundedBoxGeometry(2.6, 0.24, 46.5, 2, 0.03));
  const eastSw = addSolid(group, new THREE.Mesh(eastSwGeo, mats.sidewalk), false, true);
  eastSw.position.set(8.5, 0.0, 18.75);

  // Stone seawall cap along harbour edge z = -39.5 and east edge x = +26.5
  const seawallN = addSolid(group, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(42, 1.6, 1.2)), mats.limestone), false, true);
  seawallN.position.set(6.0, -0.78, -39.5);
  const seawallE = addSolid(group, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 1.6, 82)), mats.limestone), false, true);
  seawallE.position.set(26.5, -0.78, 1.5);

  // Boston Harbor water behind (z < -39.5) and east (x > +26.5)
  const waterN = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(240, 130)).rotateX(-Math.PI / 2), mats.water);
  waterN.position.set(10, -1.35, -104);
  waterN.receiveShadow = true;
  const waterE = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(140, 180)).rotateX(-Math.PI / 2), mats.water);
  waterE.position.set(96.5, -1.35, 10);
  waterE.receiveShadow = true;
  group.add(waterN, waterE);

  // Timber wharf behind tank: apron z in [-46.5, -39.5], x in [-4.0, +22.0], top at y = 0.28
  const wharfApron = addSolid(group, new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(26.0, 0.34, 7.2, 2, 0.04)),
    mats.pierWood
  ), true, true);
  wharfApron.position.set(9.0, 0.11, -43.0);

  // Timber pier finger jutting out into the harbour: x in [-2.0, +9.0], z in [-62.0, -46.5]
  const pierFinger = addSolid(group, new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(11.0, 0.34, 15.5, 2, 0.04)),
    mats.pierWood
  ), true, true);
  pierFinger.position.set(3.5, 0.11, -54.25);

  // Timber pilings supporting wharf & pier
  const pilingGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.21, 2.2, 8));
  for (const px of [-3.5, 1.0, 5.5, 10.0, 15.0, 21.0]) {
    const pil = addSolid(group, new THREE.Mesh(pilingGeo, mats.pierWood));
    pil.position.set(px, -0.65, -46.4);
  }
  for (const pz of [-50.0, -55.5, -61.0]) {
    for (const px of [-1.6, 8.6]) {
      const pil = addSolid(group, new THREE.Mesh(pilingGeo, mats.pierWood));
      pil.position.set(px, -0.65, pz);
    }
  }

  // Mooring bollards on wharf
  const bolGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 0.48, 8));
  const bolCapGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 8));
  for (const [bx, bz] of [[-2.8, -46.0], [11.5, -46.0], [18.5, -46.0], [-1.2, -53.5], [8.2, -53.5], [-1.2, -60.5], [8.2, -60.5]]) {
    const stem = addSolid(group, new THREE.Mesh(bolGeo, mats.iron));
    stem.position.set(bx, 0.52, bz);
    const cap = addSolid(group, new THREE.Mesh(bolCapGeo, mats.iron));
    cap.position.set(bx, 0.78, bz);
  }

  // Small harbour cargo shed at far west end of pier
  const wShed = new THREE.Group();
  wShed.position.set(-0.2, 0.28, -56.5);
  addSolid(wShed, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.8, 2.8, 4.8, 2, 0.04)), mats.wood)).position.y = 1.4;
  const wRoof = addSolid(wShed, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.4, 1.4, 4)), mats.iron));
  wRoof.rotation.y = Math.PI / 4;
  wRoof.scale.set(0.85, 1, 1.15);
  wRoof.position.y = 3.5;
  group.add(wShed);

  // Moored 1919 steam lighter / harbour barge
  const barge = new THREE.Group();
  barge.position.set(16.5, -1.35, -53.5);
  barge.rotation.y = 0.08;
  addSolid(barge, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(12.5, 1.8, 4.0, 2, 0.14)), mats.brickBrown)).position.y = 0.4;
  addSolid(barge, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(11.6, 0.2, 3.6, 2, 0.03)), mats.pierWood)).position.y = 1.32;
  addSolid(barge, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.2, 1.6, 2.4, 2, 0.05)), mats.trainCream)).position.set(-2.5, 2.1, 0);
  addSolid(barge, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.5, 3.8, 12)), mats.iron)).position.set(-2.0, 3.5, 0);
  const bMast = addSolid(barge, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 8)), mats.wood));
  bMast.position.set(2.8, 3.8, 0);
  group.add(barge);

  // Wharf crates/barrels
  const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.24, 0.78, 10));
  const crateGeo = trackGeo(new RoundedBoxGeometry(0.7, 0.65, 0.7, 2, 0.03));
  for (const [bx, bz] of [[9.8, -44.8], [10.6, -45.2], [-2.5, -43.5]]) {
    const b = addSolid(group, new THREE.Mesh(barrelGeo, mats.wood));
    b.position.set(bx, 0.67, bz);
  }
  for (const [cx, cz] of [[8.8, -45.4], [-2.8, -44.8]]) {
    const cr = addSolid(group, new THREE.Mesh(crateGeo, mats.wood));
    cr.position.set(cx, 0.60, cz);
  }

  void trackMat;
}

function buildTenementsAndFirehouse(group, mats, trackGeo, trackMat, after) {
  // West side building facades at x = -10.5 (bodies x in [-17.5, -10.5])
  const westBuildings = [
    { side: 'west', z: 26.0, w: 10.5, h: 12.2, mat: mats.brickBrown, fe: true, sign: 'TAILOR', awn: '#4a352c' },
    { side: 'west', z: 14.5, w: 11.0, h: 14.8, mat: mats.brickRed, fe: true, sign: 'GROCERY', awn: '#355c3d' },
    { side: 'west', z: 2.0, w: 11.0, h: 13.6, mat: mats.brickTan, fe: true, sign: 'BAKERY', awn: '#7a2f28' },
    // Engine 31 Firehouse at z = -12.0 (visible in wide s01 and s04/s05!)
    { side: 'west', z: -12.0, w: 11.6, h: 10.8, mat: mats.brickRed, firehouse: true },
    { side: 'west', z: -24.5, w: 11.0, h: 12.8, mat: mats.brickBrown, fe: true, sign: 'HARDWARE', awn: '#2c4863' },
    { side: 'west', z: -36.0, w: 10.8, h: 14.4, mat: mats.brickRed, fe: true, sign: 'SHIPPING', awn: '#3d4f3a' },
  ];

  // East side buildings south of the tank yard (face at x = +8.5, body x = +12.0)
  // Keeps z < -3.0 open for tank yard and s02/s03/s05 cameras!
  const eastBuildings = [
    { side: 'east', z: 2.0, w: 9.6, h: 11.2, mat: mats.brickBrown, fe: true, sign: 'COOPERAGE', awn: '#6e3a24' },
    { side: 'east', z: 13.5, w: 10.6, h: 13.4, mat: mats.brickRed, fe: true, sign: 'PROVISIONS', awn: '#2d5044' },
    { side: 'east', z: 25.5, w: 11.0, h: 12.6, mat: mats.brickTan, fe: true, sign: 'TAVERN', awn: '#7a2824' },
  ];

  const buildings = [...westBuildings, ...eastBuildings];

  const winTransforms = [];
  const sillTransforms = [];
  const winGeo = trackGeo(new THREE.BoxGeometry(0.10, 1.55, 0.95));
  const sillGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.14, 1.12));

  for (const b of buildings) {
    const isEast = b.side === 'east';
    const bodyX = isEast ? 12.0 : -14.0;
    const faceX = isEast ? 8.5 : -10.5;
    const faceSign = isEast ? -1 : 1; // +1 faces +X (west side), -1 faces -X (east side)

    const bg = new THREE.Group();
    bg.position.set(bodyX, 0, b.z);
    if (isEast) {
      bg.rotation.y = Math.PI;
    }
    group.add(bg);

    addSolid(bg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7.0, b.h, b.w, 2, 0.05)), b.mat)).position.y = b.h * 0.5;
    addSolid(bg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7.16, 0.9, b.w + 0.16, 2, 0.03)), mats.limestone)).position.y = 0.45;
    addSolid(bg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7.36, 0.44, b.w + 0.36, 2, 0.03)), mats.limestone)).position.y = b.h - 0.16;

    if (b.firehouse) {
      const bayDoorGeo = trackGeo(new RoundedBoxGeometry(0.18, 3.4, 2.9, 2, 0.03));
      const bayArchGeo = trackGeo(new RoundedBoxGeometry(0.24, 0.36, 3.3, 2, 0.02));
      for (const bz of [-2.4, 2.4]) {
        const door = addSolid(bg, new THREE.Mesh(bayDoorGeo, mats.fireRed));
        door.position.set(3.52, 1.84, bz);
        const lintel = addSolid(bg, new THREE.Mesh(bayArchGeo, mats.limestone));
        lintel.position.set(3.56, 3.65, bz);
      }

      const tower = addSolid(bg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.2, 4.2, 3.2, 2, 0.04)), mats.brickRed));
      tower.position.set(1.6, b.h + 2.0, 0);
      const towerCap = addSolid(bg, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.4, 1.8, 4)), mats.steelDark));
      towerCap.rotation.y = Math.PI / 4;
      towerCap.position.set(1.6, b.h + 4.9, 0);
      const bell = addSolid(bg, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.42, 0.55, 10)), mats.brassMat));
      bell.position.set(2.4, b.h + 2.4, 0);

      const fhTex = trackMat(makeSignTexture({
        width: 1024,
        height: 224,
        bg: '#1c1412',
        border: '#d4a843',
        borderWidth: 14,
        lines: [{ text: 'ENGINE 31', px: 112, y: 114, color: '#fdf6e4' }],
      }));
      const fhBack = addSolid(bg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.14, 1.0, 5.2, 2, 0.02)), mats.wood));
      fhBack.position.set(3.58, 4.45, 0);
      const fhFace = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(5.0, 0.88)),
        applySetFogGuard(trackMat(new THREE.MeshStandardMaterial({ map: fhTex, roughness: 0.55 })))
      );
      fhFace.rotation.y = Math.PI / 2;
      fhFace.position.set(3.67, 4.45, 0);
      bg.add(fhFace);

      const globeGeo = trackGeo(new THREE.SphereGeometry(0.2, 10, 8));
      for (const lz of [-4.6, 0.0, 4.6]) {
        const bracket = addSolid(bg, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.08, 0.08)), mats.iron));
        bracket.position.set(3.72, 3.2, lz);
        const globe = new THREE.Mesh(globeGeo, mats.fireGlobe);
        globe.position.set(3.92, 3.35, lz);
        bg.add(globe);
      }

      for (let fl = 0; fl < 2; fl++) {
        const wy = 6.2 + fl * 2.8;
        for (const wz of [-3.8, -1.3, 1.3, 3.8]) {
          winTransforms.push({ x: faceX + faceSign * 0.04, y: wy, z: b.z + wz });
          sillTransforms.push({ x: faceX + faceSign * 0.08, y: wy - 0.82, z: b.z + wz });
        }
      }
    } else {
      const floors = Math.max(2, Math.floor((b.h - 2.6) / 2.8));
      const cols = 4;
      for (let fl = 0; fl < floors; fl++) {
        const wy = 3.8 + fl * 2.8;
        if (wy > b.h - 1.2) break;
        for (let c = 0; c < cols; c++) {
          const wz = ((c + 0.5) / cols - 0.5) * (b.w - 1.8);
          winTransforms.push({ x: faceX + faceSign * 0.04, y: wy, z: b.z + wz });
          sillTransforms.push({ x: faceX + faceSign * 0.08, y: wy - 0.82, z: b.z + wz });
        }
      }

      const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.3, 1.3)), mats.wood);
      door.position.set(3.52, 1.25, 0);
      bg.add(door);
      for (const sz of [-2.8, 2.8]) {
        const shopW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 1.9, 2.6)), mats.windowDark);
        shopW.position.set(3.52, 1.55, sz);
        bg.add(shopW);
      }

      if (b.sign) {
        const sTex = trackMat(makeSignTexture({
          width: 768,
          height: 192,
          bg: '#efe2c6',
          border: '#2d1c12',
          borderWidth: 12,
          lines: [{ text: b.sign, px: 76, y: 98, color: '#1b120d' }],
        }));
        const sBack = addSolid(bg, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.12, 0.82, 4.4, 2, 0.02)), mats.wood));
        sBack.position.set(3.58, 3.15, 0);
        const sFace = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(4.2, 0.7)),
          applySetFogGuard(trackMat(new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.65 })))
        );
        sFace.rotation.y = Math.PI / 2;
        sFace.position.set(3.66, 3.15, 0);
        bg.add(sFace);
      }
      if (b.awn) {
        const awnMat = applySetFogGuard(painted({
          base: b.awn,
          variation: 0.4,
          pattern: 'planks',
          grime: 0.25,
          size: 256,
          seed: `northend:awn:${b.awn}`,
          roughness: 0.82,
        }));
        const awn = addSolid(bg, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.12, b.w * 0.72)), awnMat));
        awn.position.set(4.08, 2.52, 0);
        awn.rotation.z = -0.26;
      }
      if (b.fe) {
        const feBalGeo = trackGeo(new THREE.BoxGeometry(0.85, 0.08, 2.6));
        const feRailGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.05, 2.6));
        for (let fl = 0; fl < 2; fl++) {
          const fy = 3.4 + fl * 2.8;
          const bal = addSolid(bg, new THREE.Mesh(feBalGeo, mats.iron));
          bal.position.set(3.92, fy, 1.4);
          const rail = new THREE.Mesh(feRailGeo, mats.iron);
          rail.position.set(4.32, fy + 0.68, 1.4);
          bg.add(rail);
        }
      }
    }

    // After state: ~1 m high glossy dark-brown molasses coating along buildings near the tank (z <= +20)
    if (after && b.z <= 20) {
      const coat = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.28, 1.05, b.w + 0.28, 2, 0.04)),
        mats.molasses
      );
      coat.position.set(3.54, 0.52, 0);
      coat.receiveShadow = true;
      bg.add(coat);

      // Thick molasses drip tongues running down from the coating edge
      const tongueGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 0.46, 8));
      for (const tz of [-b.w * 0.34, -b.w * 0.1, b.w * 0.14, b.w * 0.36]) {
        const tg = new THREE.Mesh(tongueGeo, mats.dripMat);
        tg.position.set(3.64, 0.96, tz);
        tg.scale.set(0.45, 1.0, 1.2);
        bg.add(tg);
      }
    }
  }

  // Emit instanced windows & sills
  const dummy = new THREE.Object3D();
  if (winTransforms.length > 0) {
    const winInst = new THREE.InstancedMesh(winGeo, mats.windowDark, winTransforms.length);
    const sillInst = new THREE.InstancedMesh(sillGeo, mats.limestone, sillTransforms.length);
    for (let i = 0; i < winTransforms.length; i++) {
      dummy.position.set(winTransforms[i].x, winTransforms[i].y, winTransforms[i].z);
      dummy.updateMatrix();
      winInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(sillTransforms[i].x, sillTransforms[i].y, sillTransforms[i].z);
      dummy.updateMatrix();
      sillInst.setMatrixAt(i, dummy.matrix);
    }
    winInst.instanceMatrix.needsUpdate = true;
    sillInst.instanceMatrix.needsUpdate = true;
    group.add(winInst, sillInst);
  }
}

function buildSpokedWheel(radius, mats, trackGeo) {
  const wg = new THREE.Group();
  const rim = addSolid(wg, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(radius, 0.045, 8, 18)), mats.iron));
  rim.rotation.y = Math.PI / 2;
  const felloe = addSolid(wg, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(radius - 0.04, 0.035, 6, 18)), mats.wood));
  felloe.rotation.y = Math.PI / 2;
  const hub = addSolid(wg, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.16, 10)).rotateZ(Math.PI / 2), mats.wood));
  void hub;
  const spokeGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.022, radius * 1.88, 6));
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(spokeGeo, mats.wood);
    sp.rotation.x = (i / 4) * Math.PI;
    wg.add(sp);
  }
  return wg;
}

function buildHorseCart(group, mats, trackGeo) {
  // 1919 wooden delivery cart & draft horse parked on Commercial St at [4.6, 0, -2.0] facing +Z
  const cart = new THREE.Group();
  cart.position.set(4.6, 0, -2.0);
  cart.rotation.y = -0.12;

  // Wagon bed & side boards
  addSolid(cart, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.48, 0.16, 2.5, 2, 0.03)), mats.wood)).position.set(0, 0.78, -0.5);
  for (const sx of [-0.70, 0.70]) {
    addSolid(cart, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.08, 0.46, 2.46, 2, 0.02)), mats.wood)).position.set(sx, 1.06, -0.5);
  }
  addSolid(cart, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.44, 0.46, 0.08, 2, 0.02)), mats.wood)).position.set(0, 1.06, -1.70);
  // Driver seat
  addSolid(cart, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.36, 0.12, 0.42, 2, 0.02)), mats.wood)).position.set(0, 1.32, 0.45);

  // Cargo: 2 hooped barrels + 2 crates in the wagon bed
  const bGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.24, 0.78, 10));
  const hGeo = trackGeo(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 10));
  for (const [bx, bz] of [[-0.32, -0.65], [0.30, -0.82]]) {
    const b = addSolid(cart, new THREE.Mesh(bGeo, mats.wood));
    b.position.set(bx, 1.25, bz);
    for (const hy of [-0.2, 0.2]) {
      const h = new THREE.Mesh(hGeo, mats.iron);
      h.position.set(bx, 1.25 + hy, bz);
      cart.add(h);
    }
  }
  const cGeo = trackGeo(new RoundedBoxGeometry(0.56, 0.48, 0.56, 2, 0.03));
  addSolid(cart, new THREE.Mesh(cGeo, mats.wood)).position.set(-0.22, 1.10, -1.32);
  addSolid(cart, new THREE.Mesh(cGeo, mats.wood)).position.set(0.32, 1.10, -1.30);

  // 4 spoked wheels (front smaller, rear larger)
  for (const [wx, wy, wz, rad] of [
    [-0.82, 0.44, 0.48, 0.44],
    [0.82, 0.44, 0.48, 0.44],
    [-0.84, 0.54, -1.32, 0.54],
    [0.84, 0.54, -1.32, 0.54],
  ]) {
    const wh = buildSpokedWheel(rad, mats, trackGeo);
    wh.position.set(wx, wy, wz);
    cart.add(wh);
  }

  // Twin shafts extending forward to the horse
  const shaftGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.07, 2.05));
  for (const sx of [-0.42, 0.42]) {
    const sh = addSolid(cart, new THREE.Mesh(shaftGeo, mats.wood));
    sh.position.set(sx, 0.94, 1.65);
    sh.rotation.x = -0.10;
  }

  // Draft horse hitched in front (+Z)
  const horse = new THREE.Group();
  horse.position.set(0, 0, 2.05);
  addSolid(horse, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.58, 0.64, 1.48, 2, 0.14)), mats.horseBrown)).position.set(0, 1.18, 0);
  // Neck & head
  const neck = addSolid(horse, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.28, 0.68, 0.36, 2, 0.08)), mats.horseBrown));
  neck.position.set(0, 1.56, 0.62);
  neck.rotation.x = 0.45;
  const head = addSolid(horse, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.26, 0.32, 0.58, 2, 0.07)), mats.horseBrown));
  head.position.set(0, 1.72, 0.98);
  head.rotation.x = 0.55;
  // Leather collar
  const collar = addSolid(horse, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.26, 0.055, 6, 12)), mats.iron));
  collar.position.set(0, 1.32, 0.52);
  collar.rotation.x = 0.35;
  // Mane & tail
  const mane = addSolid(horse, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.56, 0.14)), mats.iron));
  mane.position.set(0, 1.62, 0.48);
  mane.rotation.x = 0.45;
  const tail = addSolid(horse, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.08, 0.72, 6)), mats.iron));
  tail.position.set(0, 1.02, -0.78);
  tail.rotation.x = 0.25;
  // 4 legs
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.05, 0.92, 6));
  for (const [lx, lz] of [[-0.20, 0.52], [0.20, 0.52], [-0.20, -0.52], [0.20, -0.52]]) {
    const leg = addSolid(horse, new THREE.Mesh(legGeo, mats.horseBrown));
    leg.position.set(lx, 0.46, lz);
  }
  cart.add(horse);
  group.add(cart);
}

function buildStreetClutterProps(group, mats, trackGeo, after) {
  // Crates & hooped barrels lining both sidewalks so Commercial St feels busy and lived-in
  const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.27, 0.25, 0.84, 10));
  const hoopGeo = trackGeo(new THREE.CylinderGeometry(0.282, 0.282, 0.045, 10));
  const crateGeo = trackGeo(new RoundedBoxGeometry(0.68, 0.62, 0.68, 2, 0.03));

  const barrelSpots = [
    [-7.6, 0.14, 7.5],
    [-7.9, 0.14, 8.2],
    [-7.6, 0.14, -4.5],
    [-8.1, 0.14, -5.2],
    [-7.7, 0.14, -18.5],
    [7.4, 0.12, 6.2],
    [7.6, 0.12, 7.0],
    [7.5, 0.12, -1.2],
  ];
  for (const [bx, by, bz] of barrelSpots) {
    if (after && bz < 8) continue; // after state uses tilted stuck barrels in buildAfterEffects
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    addSolid(bg, new THREE.Mesh(barrelGeo, mats.wood)).position.y = 0.42;
    for (const hy of [0.20, 0.64]) {
      const hp = new THREE.Mesh(hoopGeo, mats.iron);
      hp.position.y = hy;
      bg.add(hp);
    }
    group.add(bg);
  }

  const crateSpots = [
    [-7.8, 0.14, 4.0, 0.15],
    [-7.7, 0.14, 4.8, -0.2],
    [-7.9, 0.76, 4.4, 0.4],
    [-7.7, 0.14, -16.8, 0.1],
    [7.5, 0.12, 2.8, -0.15],
    [7.6, 0.12, 3.6, 0.25],
    [7.5, 0.74, 3.2, -0.35],
    [7.6, 0.12, 11.2, 0.18],
  ];
  for (const [cx, cy, cz, ry] of crateSpots) {
    if (after && cz < 8) continue;
    const cr = addSolid(group, new THREE.Mesh(crateGeo, mats.wood));
    cr.position.set(cx, cy + 0.31, cz);
    cr.rotation.y = ry;
  }
}

function buildElevatedRailwayAndTrain(group, mats, trackGeo, after) {
  const elGroup = new THREE.Group();
  const elX = -4.2;
  const colHalfW = 1.25;
  const deckY = 6.2;

  const colGeo = trackGeo(new RoundedBoxGeometry(0.38, deckY - 0.35, 0.38, 2, 0.02));
  const crossGeo = trackGeo(new RoundedBoxGeometry(colHalfW * 2 + 0.6, 0.72, 0.44, 2, 0.02));
  const kneeGeo = trackGeo(new THREE.BoxGeometry(0.14, 1.35, 0.18));
  const coatColGeo = trackGeo(new THREE.CylinderGeometry(0.27, 0.30, 1.05, 8));

  const bentZ = -22;
  const colZs = [-42, -32, -22, -12, -2, 8, 18, 28, 38];

  for (const cz of colZs) {
    const isBentCol = after && cz === bentZ;
    const bentGroup = new THREE.Group();
    bentGroup.position.set(elX, 0, cz);
    if (isBentCol) {
      bentGroup.rotation.z = 0.24;
    }

    for (const sx of [-colHalfW, colHalfW]) {
      const col = addSolid(bentGroup, new THREE.Mesh(colGeo, mats.steelDark));
      col.position.set(sx, (deckY - 0.35) * 0.5, 0);
      const knee = addSolid(bentGroup, new THREE.Mesh(kneeGeo, mats.steelDark));
      knee.position.set(sx * 0.68, deckY - 1.15, 0);
      knee.rotation.z = sx > 0 ? 0.68 : -0.68;
      if (after && cz >= -32 && cz <= 18) {
        const colCoat = new THREE.Mesh(coatColGeo, mats.molasses);
        colCoat.position.set(sx, 0.52, 0);
        bentGroup.add(colCoat);
      }
    }
    const cross = addSolid(bentGroup, new THREE.Mesh(crossGeo, mats.steelDark));
    cross.position.set(0, deckY - 0.48, 0);
    elGroup.add(bentGroup);
  }

  function addStraightSpan(z0, z1, y0 = deckY, y1 = deckY, roll = 0) {
    const len = Math.abs(z1 - z0);
    const midZ = (z0 + z1) * 0.5;
    const midY = (y0 + y1) * 0.5;
    const pitch = Math.atan2(y1 - y0, z1 - z0);
    const sg = new THREE.Group();
    sg.position.set(elX, midY, midZ);
    sg.rotation.x = -pitch;
    sg.rotation.z = roll;

    const girderGeo = trackGeo(new RoundedBoxGeometry(0.28, 0.96, len + 0.08, 2, 0.02));
    const flangeGeo = trackGeo(new THREE.BoxGeometry(0.40, 0.10, len + 0.08));
    const railGeo = trackGeo(new THREE.BoxGeometry(0.10, 0.12, len + 0.08));
    for (const sx of [-colHalfW, colHalfW]) {
      addSolid(sg, new THREE.Mesh(girderGeo, mats.steelDark)).position.set(sx, -0.48, 0);
      addSolid(sg, new THREE.Mesh(flangeGeo, mats.iron)).position.set(sx, -0.94, 0);
      addSolid(sg, new THREE.Mesh(railGeo, mats.iron)).position.set(sx * 0.58, 0.14, 0);
    }
    const tieGeo = trackGeo(new THREE.BoxGeometry(2.3, 0.12, 0.22));
    const tieCount = Math.max(4, Math.floor(len * 1.4));
    for (let i = 0; i < tieCount; i++) {
      const tz = -len * 0.5 + ((i + 0.5) / tieCount) * len;
      const tie = new THREE.Mesh(tieGeo, mats.wood);
      tie.position.set(0, 0.04, tz);
      sg.add(tie);
    }
    elGroup.add(sg);
    return sg;
  }

  addStraightSpan(-46, -22);
  addStraightSpan(-12, 46);

  if (!after) {
    addStraightSpan(-22, -12);
  } else {
    const sagY = deckY - 2.05;
    const s1 = addStraightSpan(-22, -17, deckY - 0.35, sagY, 0.22);
    const s2 = addStraightSpan(-17, -12, sagY, deckY, 0.18);
    const girderDripGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.015, 0.55, 6));
    for (const sMesh of [s1, s2]) {
      const dripCoat = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.38, 0.40, 4.8, 2, 0.06)),
        mats.molasses
      );
      dripCoat.position.set(colHalfW, -0.62, 0);
      sMesh.add(dripCoat);
      for (const dz of [-1.4, -0.2, 1.1]) {
        const gd = new THREE.Mesh(girderDripGeo, mats.dripMat);
        gd.position.set(colHalfW, -1.06, dz);
        sMesh.add(gd);
      }
    }
  }

  // Two coupled Boston Elevated maroon-and-cream train cars on the rails
  const trainGroup = new THREE.Group();
  const carLen = 8.2;
  const carW = 2.35;
  const carH = 2.55;
  const chassisGeo = trackGeo(new RoundedBoxGeometry(carW, 0.26, carLen, 2, 0.04));
  const lowerGeo = trackGeo(new RoundedBoxGeometry(carW - 0.06, carH * 0.52, carLen - 0.2, 2, 0.06));
  const upperGeo = trackGeo(new RoundedBoxGeometry(carW - 0.10, carH * 0.42, carLen - 0.24, 2, 0.05));
  const roofGeo = trackGeo(new RoundedBoxGeometry(carW + 0.14, 0.24, carLen + 0.1, 2, 0.06));
  const clerGeo = trackGeo(new RoundedBoxGeometry(carW * 0.62, 0.26, carLen * 0.86, 2, 0.04));
  const tWinGeo = trackGeo(new THREE.BoxGeometry(carW + 0.02, 0.72, 0.82));
  const hlGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 10)).rotateX(Math.PI / 2);

  for (const carZ of [-4.5, 4.5]) {
    const cg = new THREE.Group();
    cg.position.z = carZ;
    addSolid(cg, new THREE.Mesh(chassisGeo, mats.iron)).position.y = 0.28;
    addSolid(cg, new THREE.Mesh(lowerGeo, mats.trainMaroon)).position.y = 0.95;
    addSolid(cg, new THREE.Mesh(upperGeo, mats.trainCream)).position.y = 2.02;
    addSolid(cg, new THREE.Mesh(roofGeo, mats.steelDark)).position.y = 2.65;
    addSolid(cg, new THREE.Mesh(clerGeo, mats.trainMaroon)).position.y = 2.86;
    for (let i = -3; i <= 3; i++) {
      const w = new THREE.Mesh(tWinGeo, mats.windowDark);
      w.position.set(0, 2.02, i * 1.05);
      cg.add(w);
    }
    for (const hz of [-carLen * 0.5 - 0.04, carLen * 0.5 + 0.04]) {
      const hl = new THREE.Mesh(hlGeo, mats.lampGlobe);
      hl.position.set(0, 1.1, hz);
      cg.add(hl);
    }
    trainGroup.add(cg);
  }

  trainGroup.position.set(elX, deckY + 0.18, after ? 8.5 : -9.5);
  elGroup.add(trainGroup);
  group.add(elGroup);

  return { trainGroup, elX, deckY };
}

function buildDripDropGeo(trackGeo) {
  // Pear-shaped viscous drop attached below the strand
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.018),
    new THREE.Vector2(0.088, 0.068),
    new THREE.Vector2(0.082, 0.125),
    new THREE.Vector2(0.052, 0.185),
    new THREE.Vector2(0.022, 0.245),
    new THREE.Vector2(0.012, 0.295),
    new THREE.Vector2(0.0, 0.305),
  ];
  return trackGeo(new THREE.LatheGeometry(pts, 12));
}

function buildMolassesTank(group, mats, tankState, trackGeo, trackMat) {
  const tankGroup = new THREE.Group();
  tankGroup.position.set(TANK_CX, 0, TANK_CZ);
  group.add(tankGroup);

  const outerTex = makeTankTexture(trackMat, false);
  const innerTex = makeTankTexture(trackMat, true);

  const outerMat = applySetFogGuard(trackMat(new THREE.MeshStandardMaterial({
    map: outerTex,
    roughness: 0.72,
    metalness: 0.10,
    envMapIntensity: 0.38,
  })));

  const innerMat = applyMolassesLook(trackMat(new THREE.MeshStandardMaterial({
    map: innerTex,
    bumpMap: mats.molasses.bumpMap,
    bumpScale: 0.04,
    roughness: 0.32,
    metalness: 0.0,
    envMapIntensity: 0.24,
    side: THREE.BackSide,
  })));

  // Riveted dark-brown steel base ring (not limestone/wood!)
  const baseRing = addSolid(tankGroup, new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(TANK_R + 0.28, TANK_R + 0.38, 0.40, 48)),
    outerMat
  ), true, true);
  baseRing.position.y = 0.20;

  const baseFlange = addSolid(tankGroup, new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(TANK_R + 0.32, TANK_R + 0.32, 0.10, 48)),
    mats.iron
  ), false, true);
  baseFlange.position.y = 0.40;

  // Dark molasses drip stains on base ring
  const baseStainGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.34, 0.42, 8));
  for (const angOff of [-0.12, -0.05, 0.0, 0.05, 0.11, 0.18, -0.20]) {
    const th = SEAM_THETA + angOff;
    const bs = new THREE.Mesh(baseStainGeo, mats.dripMat);
    bs.position.set(Math.sin(th) * (TANK_R + 0.25), 0.21, Math.cos(th) * (TANK_R + 0.25));
    bs.scale.set(1.0, 1.0, 0.35);
    bs.rotation.y = th;
    tankGroup.add(bs);
  }

  const dripDrops = [];
  const poppingRivets = [];
  const bulgeStrips = [];
  const syrupJets = [];

  if (tankState === 'intact' || tankState === 'popping') {
    const shell = addSolid(tankGroup, new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(TANK_R, TANK_R, TANK_H, 56, 1, true)),
      outerMat
    ));
    shell.position.y = 0.40 + TANK_H * 0.5;

    // 5 horizontal lap bands
    for (let r = 0; r <= 5; r++) {
      const band = addSolid(tankGroup, new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(TANK_R + 0.07, TANK_R + 0.07, 0.15, 56, 1, true)),
        mats.iron
      ), false, true);
      band.position.y = 0.40 + r * (TANK_H / 5);
    }

    // 3D instanced rivets along horizontal ring seams & hero vertical seams (1 draw call)
    const rivetHeadGeo = trackGeo(new THREE.SphereGeometry(0.055, 6, 5));
    const ringCount = 6;
    const ringRivets = 72;
    const vertSeamSteps = 22;
    const vertSeamCols = 6;
    const totalRivets = ringCount * ringRivets + vertSeamSteps * vertSeamCols;
    const rivetInst = new THREE.InstancedMesh(rivetHeadGeo, mats.iron, totalRivets);
    const dummy = new THREE.Object3D();
    let rIdx = 0;
    for (let r = 0; r < ringCount; r++) {
      const ry = 0.40 + r * (TANK_H / 5);
      for (let c = 0; c < ringRivets; c++) {
        const a = (c / ringRivets) * Math.PI * 2;
        dummy.position.set(Math.sin(a) * (TANK_R + 0.09), ry, Math.cos(a) * (TANK_R + 0.09));
        dummy.scale.set(1, 1, 0.65);
        dummy.rotation.set(0, a, 0);
        dummy.updateMatrix();
        rivetInst.setMatrixAt(rIdx++, dummy.matrix);
      }
    }
    for (let vs = 0; vs < vertSeamCols; vs++) {
      const a = SEAM_THETA + (vs - 2.5) * 0.314;
      for (let k = 0; k < vertSeamSteps; k++) {
        const ry = 0.75 + (k / vertSeamSteps) * (TANK_H - 0.8);
        dummy.position.set(Math.sin(a) * (TANK_R + 0.05), ry, Math.cos(a) * (TANK_R + 0.05));
        dummy.scale.set(1, 1, 0.65);
        dummy.rotation.set(0, a, 0);
        dummy.updateMatrix();
        rivetInst.setMatrixAt(rIdx++, dummy.matrix);
      }
    }
    rivetInst.instanceMatrix.needsUpdate = true;
    tankGroup.add(rivetInst);

    // Domed conical steel roof + center vent cupola
    const roof = addSolid(tankGroup, new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(TANK_R + 0.15, 2.0, 56)),
      outerMat
    ));
    roof.position.y = 0.40 + TANK_H + 1.0;
    const cupola = addSolid(tankGroup, new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.45, 1.55, 0.95, 16)),
      mats.iron
    ));
    cupola.position.y = 0.40 + TANK_H + 2.0;

    // Top perimeter walkway + handrail
    const walkY = 0.40 + TANK_H + 0.12;
    const walkway = addSolid(tankGroup, new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(TANK_R - 0.15, 0.38, 6, 48)).rotateX(Math.PI / 2),
      mats.iron
    ));
    walkway.scale.set(1, 1, 0.35);
    walkway.position.y = walkY;

    const topRail = addSolid(tankGroup, new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(TANK_R + 0.18, 0.04, 6, 48)).rotateX(Math.PI / 2),
      mats.iron
    ), false, false);
    topRail.position.y = walkY + 0.95;

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 6));
    const postCount = 24;
    const postInst = new THREE.InstancedMesh(postGeo, mats.iron, postCount);
    for (let i = 0; i < postCount; i++) {
      const a = (i / postCount) * Math.PI * 2;
      dummy.position.set(Math.sin(a) * (TANK_R + 0.18), walkY + 0.48, Math.cos(a) * (TANK_R + 0.18));
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      postInst.setMatrixAt(i, dummy.matrix);
    }
    postInst.instanceMatrix.needsUpdate = true;
    tankGroup.add(postInst);

    // Vertical steel ladder to the right of the hero seam
    const ladAngle = SEAM_THETA + 0.26;
    const ladGroup = new THREE.Group();
    ladGroup.position.set(Math.sin(ladAngle) * (TANK_R + 0.22), 0.40, Math.cos(ladAngle) * (TANK_R + 0.22));
    ladGroup.rotation.y = ladAngle;
    const railSideGeo = trackGeo(new THREE.BoxGeometry(0.06, TANK_H + 0.8, 0.06));
    for (const rx of [-0.26, 0.26]) {
      const lr = addSolid(ladGroup, new THREE.Mesh(railSideGeo, mats.iron));
      lr.position.set(rx, (TANK_H + 0.8) * 0.5, 0);
    }
    const rungGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 6)).rotateZ(Math.PI / 2);
    const rungCount = 36;
    const rungInst = new THREE.InstancedMesh(rungGeo, mats.iron, rungCount);
    for (let i = 0; i < rungCount; i++) {
      dummy.position.set(0, 0.45 + i * 0.45, 0);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      rungInst.setMatrixAt(i, dummy.matrix);
    }
    rungInst.instanceMatrix.needsUpdate = true;
    ladGroup.add(rungInst);
    tankGroup.add(ladGroup);

    // Tapered organic dark molasses drip streaks hugging the tank seams (no boxy slats!)
    const streakSpecs = [
      [-0.085, 3.6, 5.2, 0.09],
      [-0.04, 2.7, 3.8, 0.075],
      [0.018, 3.2, 4.6, 0.095],
      [0.065, 2.3, 3.4, 0.07],
      [0.115, 2.9, 4.1, 0.08],
      [-0.14, 4.1, 5.4, 0.085],
    ];
    for (const [angOff, midY, len, rad] of streakSpecs) {
      const th = SEAM_THETA + angOff;
      const stGeo = trackGeo(new THREE.CylinderGeometry(rad * 0.35, rad, len, 7));
      const st = new THREE.Mesh(stGeo, mats.dripMat);
      st.position.set(Math.sin(th) * (TANK_R + 0.02), midY, Math.cos(th) * (TANK_R + 0.02));
      st.scale.set(1.2, 1.0, 0.35);
      st.rotation.y = th;
      tankGroup.add(st);
    }

    if (tankState === 'intact') {
      // Small dark opaque puddles directly under the drips (not a giant beige mirror disc)
      const dripConfigs = [
        { angOff: -0.08, startY: 3.4, rOff: 0.22, speed: 0.21, phase: 0.28, puddleR: 0.26 },
        { angOff: -0.04, startY: 2.85, rOff: 0.24, speed: 0.22, phase: 0.80, puddleR: 0.34 },
        { angOff: 0.02, startY: 3.25, rOff: 0.22, speed: 0.19, phase: 0.15, puddleR: 0.38 },
        { angOff: 0.065, startY: 2.60, rOff: 0.24, speed: 0.25, phase: 0.65, puddleR: 0.28 },
      ];
      const dropGeo = buildDripDropGeo(trackGeo);
      const strandGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.022, 1.0, 8));
      strandGeo.translate(0, -0.5, 0); // anchored at top (y=0) extending downward

      for (const dc of dripConfigs) {
        const th = SEAM_THETA + dc.angOff;
        const dx = Math.sin(th) * (TANK_R + dc.rOff);
        const dz = Math.cos(th) * (TANK_R + dc.rOff);

        // Small dark puddle on the ground under each drip
        const puddle = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(dc.puddleR, dc.puddleR * 1.08, 0.018, 16)),
          mats.dripMat
        );
        puddle.position.set(Math.sin(th) * (TANK_R + 0.56), 0.012, Math.cos(th) * (TANK_R + 0.56));
        puddle.scale.set(1.15, 1.0, 0.85);
        puddle.rotation.y = th;
        puddle.receiveShadow = true;
        tankGroup.add(puddle);

        const strand = new THREE.Mesh(strandGeo, mats.dripMat);
        strand.castShadow = true;
        strand.position.set(dx, dc.startY, dz);
        tankGroup.add(strand);

        const drop = new THREE.Mesh(dropGeo, mats.dripMat);
        drop.castShadow = true;
        tankGroup.add(drop);

        // Static thick bead clinging at the seam exit
        const bead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 8, 6)), mats.dripMat);
        bead.scale.set(1.0, 1.4, 0.8);
        bead.position.set(dx, dc.startY, dz);
        tankGroup.add(bead);

        dripDrops.push({
          strand,
          drop,
          x: dx,
          z: dz,
          ...dc,
        });
      }
    }

    if (tankState === 'popping') {
      // Outward-bulging vertical seam flanges + split dark fissure + dark rivet holes
      const flangeGeo = trackGeo(new RoundedBoxGeometry(0.55, 2.75, 0.18, 2, 0.03));
      const holeGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 10)).rotateX(Math.PI / 2);
      const holeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0b0402 }));

      for (let i = 0; i < 5; i++) {
        const by = 1.8 + i * 2.7;
        const bulgeAmt = 0.16 + Math.sin(((i + 0.5) / 5) * Math.PI) * 0.42;
        const baseR = TANK_R + bulgeAmt;

        const fg = new THREE.Group();
        fg.position.set(Math.sin(SEAM_THETA) * baseR, by, Math.cos(SEAM_THETA) * baseR);
        fg.rotation.y = SEAM_THETA;

        for (const side of [-1, 1]) {
          const plate = addSolid(fg, new THREE.Mesh(flangeGeo, outerMat));
          plate.position.set(side * 0.28, 0, -0.04);
          plate.rotation.y = side * -0.42;

          for (const hy of [-0.95, 0.0, 0.95]) {
            const h = new THREE.Mesh(holeGeo, holeMat);
            h.position.set(side * 0.16, hy, 0.05);
            h.rotation.y = side * -0.42;
            fg.add(h);
          }
        }

        const fissure = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.74, 0.22)), mats.dripMat);
        fissure.position.set(0, 0, -0.02);
        fg.add(fissure);

        tankGroup.add(fg);
        bulgeStrips.push({ mesh: fg, baseR, by, idx: i });
      }

      // Short dark syrup jets squirting from the popped rivet holes
      const jetHeights = [2.6, 4.2, 5.8, 7.2, 8.8, 10.4];
      for (let j = 0; j < jetHeights.length; j++) {
        const jy = jetHeights[j];
        const jAng = SEAM_THETA + (j % 2 === 0 ? -0.015 : 0.015);
        const outX = Math.sin(jAng);
        const outZ = Math.cos(jAng);
        const bulgeAmt = 0.22 + Math.sin(clamp((jy - 1.0) / 13.0, 0, 1) * Math.PI) * 0.36;
        const rStart = TANK_R + bulgeAmt + 0.04;
        const jetLen = 1.05 + (j % 3) * 0.32;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(outX * rStart, jy, outZ * rStart),
          new THREE.Vector3(outX * (rStart + jetLen * 0.45), jy + 0.06, outZ * (rStart + jetLen * 0.45)),
          new THREE.Vector3(outX * (rStart + jetLen * 0.85), jy - 0.18, outZ * (rStart + jetLen * 0.85)),
          new THREE.Vector3(outX * (rStart + jetLen), jy - 0.58, outZ * (rStart + jetLen)),
        ]);
        const jetGeo = trackGeo(new THREE.TubeGeometry(curve, 10, 0.042, 7, false));
        const jetMesh = new THREE.Mesh(jetGeo, mats.dripMat);
        jetMesh.castShadow = true;
        tankGroup.add(jetMesh);

        // Tip droplet
        const tip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 8, 6)), mats.dripMat);
        tip.position.set(outX * (rStart + jetLen), jy - 0.62, outZ * (rStart + jetLen));
        tankGroup.add(tip);
        syrupJets.push({ jetMesh, tip, phase: j * 0.4 });
      }

      // 18 chunky dark flying rivets with tapered motion streaks & small subtle exit wisps
      const rivetMat = applySetFogGuard(trackMat(new THREE.MeshStandardMaterial({
        color: 0x262b33,
        roughness: 0.45,
        metalness: 0.45,
      })));
      const rivetShaftGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 8)).rotateX(Math.PI / 2);
      const rivetHeadGeo = trackGeo(new THREE.SphereGeometry(0.115, 8, 6));
      const streakGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.072, 1.25, 6)).rotateX(Math.PI / 2);
      streakGeo.translate(0, 0, -0.625); // trails behind along -Z
      const puffGeo = trackGeo(new THREE.SphereGeometry(0.10, 8, 6));

      const popRand = rng('northend:poppingRivetsV2');
      for (let i = 0; i < 18; i++) {
        const rivetGrp = new THREE.Group();
        addSolid(rivetGrp, new THREE.Mesh(rivetShaftGeo, rivetMat));
        const rHead = addSolid(rivetGrp, new THREE.Mesh(rivetHeadGeo, rivetMat));
        rHead.position.z = 0.11;
        tankGroup.add(rivetGrp);

        const streak = new THREE.Mesh(streakGeo, mats.streakMat);
        streak.visible = false;
        tankGroup.add(streak);

        const puff = new THREE.Mesh(puffGeo, mats.puffMat);
        puff.visible = false;
        tankGroup.add(puff);

        const angJit = SEAM_THETA + (popRand() - 0.5) * 0.08;
        const flyAng = SEAM_THETA - 0.12 + (popRand() - 0.5) * 0.52;
        const startY = 2.0 + (i / 17) * 10.8 + (popRand() - 0.5) * 0.25;
        const bulgeAmt = 0.18 + Math.sin(clamp((startY - 1.0) / 13.0, 0, 1) * Math.PI) * 0.40;
        const r0 = TANK_R + bulgeAmt + 0.08;
        // Stagger tPop so 8+ rivets are mid-flight at f00110 (tRel = 0.667s)
        const tPop = (i / 18) * 0.72;
        poppingRivets.push({
          rivet: rivetGrp,
          streak,
          puff,
          x0: Math.sin(angJit) * r0,
          y0: startY,
          z0: Math.cos(angJit) * r0,
          dx: Math.sin(flyAng),
          dz: Math.cos(flyAng),
          speed: 7.2 + popRand() * 4.2,
          vy: 1.4 + popRand() * 2.6,
          tPop,
          spinSpeed: 12 + popRand() * 14,
        });
      }
    }
  } else if (tankState === 'burst') {
    const gapAngle = 0.78;
    const shellStart = SEAM_THETA + gapAngle * 0.5;
    const shellLen = Math.PI * 2 - gapAngle;

    const outerSplit = addSolid(tankGroup, new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(TANK_R, TANK_R, TANK_H, 48, 1, true, shellStart, shellLen)),
      outerMat
    ));
    outerSplit.position.y = 0.40 + TANK_H * 0.5;

    const innerSplit = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(TANK_R - 0.08, TANK_R - 0.08, TANK_H, 48, 1, true, shellStart, shellLen)),
      innerMat
    );
    innerSplit.position.y = 0.40 + TANK_H * 0.5;
    innerSplit.receiveShadow = true;
    tankGroup.add(innerSplit);

    // Glossy dark-brown molasses pool inside the burst tank
    const innerPool = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(TANK_R - 0.1, 40)).rotateX(-Math.PI / 2),
      mats.molasses
    );
    innerPool.position.y = 0.48;
    innerPool.receiveShadow = true;
    tankGroup.add(innerPool);

    // Peeled-outward torn steel plate petals along both split edges
    const plateGeo = trackGeo(new RoundedBoxGeometry(3.8, 5.0, 0.14, 2, 0.02));
    for (const side of [-1, 1]) {
      const edgeAng = SEAM_THETA + side * (gapAngle * 0.5);
      const ex = Math.sin(edgeAng) * TANK_R;
      const ez = Math.cos(edgeAng) * TANK_R;
      for (let tier = 0; tier < 3; tier++) {
        const pivot = new THREE.Group();
        pivot.position.set(ex, 0.40 + 2.6 + tier * 5.2, ez);
        const flap = addSolid(pivot, new THREE.Mesh(plateGeo, outerMat));
        const innerCoat = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(3.7, 4.9, 0.08)),
          mats.molasses
        );
        innerCoat.position.set(-side * 1.85, 0, -0.06);
        flap.position.set(-side * 1.85, 0, 0);
        pivot.rotation.y = edgeAng + side * (0.85 + tier * 0.16);
        pivot.rotation.x = 0.08 * (tier - 1);
        pivot.add(innerCoat);
        tankGroup.add(pivot);
      }
    }

    const roofRim = addSolid(tankGroup, new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(TANK_R + 0.1, 2.0, 44, 1, false, shellStart + 0.25, shellLen - 0.5)),
      outerMat
    ));
    roofRim.position.y = 0.40 + TANK_H + 0.72;
    roofRim.rotation.x = -0.06;
  } else if (tankState === 'gone') {
    const baseCoat = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(TANK_R + 1.8, 48)).rotateX(-Math.PI / 2),
      mats.molasses
    );
    baseCoat.position.y = 0.03;
    baseCoat.receiveShadow = true;
    tankGroup.add(baseCoat);

    const ringCoat = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(TANK_R + 0.2, 48)).rotateX(-Math.PI / 2),
      mats.molasses
    );
    ringCoat.position.y = 0.41;
    ringCoat.receiveShadow = true;
    tankGroup.add(ringCoat);

    // Twisted torn steel plates scattered across yard & near wharf
    const tornGeo = trackGeo(new RoundedBoxGeometry(4.4, 0.14, 3.2, 2, 0.03));
    const tornPlates = [
      [-6.5, 0.55, -10.8, 0.22, 0.45, -0.18],
      [-4.2, 0.72, -12.4, -0.28, 1.15, 0.22],
      [-8.8, 0.48, -7.2, 0.15, -0.6, 0.28],
      [-3.5, 0.45, 9.8, -0.18, 0.35, 0.14],
      [1.8, 0.62, 11.2, 0.25, -0.5, -0.22],
      [4.2, 0.42, -9.5, 0.14, 0.85, -0.15],
      [0.5, 0.52, -3.5, -0.20, 0.15, 0.25],
      [7.8, 0.48, 4.0, 0.19, -1.1, 0.12],
      [-9.5, 0.52, 2.5, -0.16, 0.7, -0.24],
    ];
    for (const [px, py, pz, rx, ry, rz] of tornPlates) {
      const pGroup = new THREE.Group();
      pGroup.position.set(px, py, pz);
      pGroup.rotation.set(rx, ry, rz);
      addSolid(pGroup, new THREE.Mesh(tornGeo, outerMat));
      const syrupCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.08, 2.6)), mats.molasses);
      syrupCap.position.y = 0.07;
      pGroup.add(syrupCap);
      tankGroup.add(pGroup);
    }

    const brokenLad = new THREE.Group();
    brokenLad.position.set(-5.8, 0.42, -11.8);
    brokenLad.rotation.set(0.08, 0.9, Math.PI / 2 - 0.12);
    for (const lx of [-0.24, 0.24]) {
      addSolid(brokenLad, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 4.6, 0.06)), mats.iron)).position.x = lx;
    }
    tankGroup.add(brokenLad);
  }

  function updateTank(tSec, tRel) {
    if (tankState === 'intact') {
      for (let i = 0; i < dripDrops.length; i++) {
        const d = dripDrops[i];
        const u = ((tSec * d.speed + d.phase) % 1 + 1) % 1;
        // Viscous stretching strand for first 52%, then slow heavy drop with trailing tail
        if (u < 0.52) {
          const stretch = u / 0.52;
          const strandLen = 0.12 + stretch * 1.15;
          d.strand.visible = true;
          d.strand.position.set(d.x, d.startY, d.z);
          d.strand.scale.set(1.0 - stretch * 0.45, strandLen, 1.0 - stretch * 0.45);
          d.drop.position.set(d.x, d.startY - strandLen - 0.12, d.z);
          d.drop.scale.set(0.95, 1.0 + stretch * 0.35, 0.95);
        } else {
          const fallU = (u - 0.52) / 0.48;
          const y = lerp(d.startY - 1.38, 0.04, fallU * fallU);
          // Thin snapping tail remains at seam while drop falls
          const tailLen = Math.max(0.06, 0.85 * (1 - fallU * 1.4));
          d.strand.visible = tailLen > 0.08;
          d.strand.position.set(d.x, d.startY, d.z);
          d.strand.scale.set(0.55, tailLen, 0.55);
          d.drop.position.set(d.x, y, d.z);
          d.drop.scale.set(0.85, 1.55, 0.85);
        }
      }
    } else if (tankState === 'popping') {
      const localT = typeof tRel === 'number' ? tRel : (tSec % 1.5);
      for (const b of bulgeStrips) {
        const tremor = Math.sin(localT * 34 + b.idx * 1.7) * 0.025;
        const r = b.baseR + tremor;
        b.mesh.position.set(Math.sin(SEAM_THETA) * r, b.by, Math.cos(SEAM_THETA) * r);
      }
      for (const s of syrupJets) {
        const pulse = 0.92 + 0.14 * Math.sin(localT * 18 + s.phase);
        s.jetMesh.scale.set(1, pulse, 1);
      }
      for (const p of poppingRivets) {
        const dt = localT - p.tPop;
        if (dt < 0) {
          p.rivet.position.set(p.x0, p.y0, p.z0);
          p.rivet.rotation.set(0, SEAM_THETA, 0);
          p.streak.visible = false;
          p.puff.visible = false;
        } else {
          const wx = p.x0 + p.dx * p.speed * dt;
          const wy = Math.max(0.08, p.y0 + p.vy * dt - 4.9 * dt * dt);
          const wz = p.z0 + p.dz * p.speed * dt;
          p.rivet.position.set(wx, wy, wz);
          p.rivet.rotation.set(dt * p.spinSpeed, SEAM_THETA, dt * p.spinSpeed * 0.7);

          // Orient motion streak backward along instantaneous velocity vector
          const vx = p.dx * p.speed;
          const vy = p.vy - 9.8 * dt;
          const vz = p.dz * p.speed;
          p.streak.visible = wy > 0.15 && dt < 0.78;
          if (p.streak.visible) {
            p.streak.position.set(wx, wy, wz);
            p.streak.lookAt(
              TANK_CX + wx + vx,
              wy + vy,
              TANK_CZ + wz + vz
            );
          }

          if (dt < 0.14) {
            const pu = dt / 0.14;
            const sc = Math.max(0.1, Math.sin(pu * Math.PI) * 1.1);
            p.puff.visible = true;
            p.puff.position.set(p.x0 + p.dx * (0.15 + dt * 1.4), p.y0 + 0.04, p.z0 + p.dz * (0.15 + dt * 1.4));
            p.puff.scale.setScalar(sc);
          } else {
            p.puff.visible = false;
          }
        }
      }
    }
  }

  return { tankGroup, updateTank };
}

function buildWoodenShed(group, mats, trackGeo, after) {
  // Weathered timber watchman / cooper shack near tank base at [0.8, 0, -13.8]
  const shed = new THREE.Group();
  shed.position.set(0.8, 0, -13.8);
  group.add(shed);

  if (!after) {
    addSolid(shed, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.5, 2.3, 2.3, 2, 0.03)), mats.wood)).position.y = 1.15;
    // Corner framing posts
    const pGeo = trackGeo(new THREE.BoxGeometry(0.14, 2.34, 0.14));
    for (const [px, pz] of [[-1.2, -1.1], [1.2, -1.1], [-1.2, 1.1], [1.2, 1.1]]) {
      addSolid(shed, new THREE.Mesh(pGeo, mats.iron)).position.set(px, 1.17, pz);
    }
    const roof = addSolid(shed, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.25, 1.05, 4)), mats.iron));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.82;
    shed.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 1.65, 0.12)), mats.iron)).position.set(-0.4, 0.85, 1.16);
    shed.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.65, 0.10)), mats.windowDark)).position.set(0.6, 1.35, 1.16);
  } else {
    const rubble = addSolid(shed, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.8, 0.55, 2.6, 2, 0.04)), mats.wood));
    rubble.position.set(0, 0.28, 0);
    rubble.rotation.set(0.12, 0.2, -0.18);

    const cavedRoof = addSolid(shed, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.1, 0.85, 4)), mats.iron));
    cavedRoof.rotation.set(0.28, Math.PI / 4 + 0.35, -0.32);
    cavedRoof.position.set(0.15, 0.72, 0.1);

    const plankGeo = trackGeo(new THREE.BoxGeometry(1.8, 0.09, 0.26));
    for (const [px, py, pz, rx, ry, rz] of [
      [-0.8, 0.45, 0.9, 0.3, 0.4, -0.4],
      [0.9, 0.35, 1.1, -0.2, -0.5, 0.3],
      [0.2, 0.68, -0.7, 0.4, 0.8, 0.25],
    ]) {
      const pl = addSolid(shed, new THREE.Mesh(plankGeo, mats.wood));
      pl.position.set(px, py, pz);
      pl.rotation.set(rx, ry, rz);
    }

    const coat = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.1, 0.35, 2.9, 2, 0.08)), mats.molasses);
    coat.position.y = 0.22;
    shed.add(coat);
  }
}

function buildGooSlabGeo(w, d, baseH, segX, segZ, centerX, centerZ, edgeDrop, trackGeo) {
  // Displaced closed-top viscous slab with thickness bumps, drag ripples radiating from the tank,
  // and soft wavy tapered edges so spilled molasses reads as thick goo rather than flat boards.
  const nx = segX;
  const nz = segZ;
  const vertCount = (nx + 1) * (nz + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  for (let iz = 0; iz <= nz; iz++) {
    const v = iz / nz;
    const lz = (v - 0.5) * d;
    const wz = centerZ + lz;
    const edgeZ = Math.min(v, 1 - v) * d;

    for (let ix = 0; ix <= nx; ix++) {
      const u = ix / nx;
      const lx = (u - 0.5) * w;
      const wx = centerX + lx;
      const edgeX = Math.min(u, 1 - u) * w;

      const i = iz * (nx + 1) + ix;
      uvs[i * 2] = u;
      uvs[i * 2 + 1] = v;

      let y = 0;
      if (ix > 0 && ix < nx && iz > 0 && iz < nz) {
        const edgeDist = Math.min(edgeX, edgeZ);
        const edgeWobble = 0.22 * Math.sin(wx * 0.8 + wz * 0.5) + 0.14 * Math.cos(wx * 1.4 - wz * 0.9);
        const edgeT = edgeDrop
          ? clamp((edgeDist + edgeWobble) / Math.max(0.35, edgeDrop), 0, 1)
          : 1;
        const edgeProfile = edgeT * edgeT * (3 - 2 * edgeT);

        // Organic thickness bumps + radial drag ripples outward from burst tank
        const rTank = Math.hypot(wx - TANK_CX, wz - TANK_CZ);
        const dragRipple = 0.032 * Math.sin(rTank * 2.1 + 0.7 * Math.sin(wx * 0.45));
        const thickBump =
          0.055 * Math.sin(wx * 0.42 + wz * 0.26) * Math.cos(wz * 0.34 - wx * 0.22) +
          0.028 * Math.sin(wx * 1.05 - wz * 0.85);
        const tankSurge = 0.22 * Math.exp(-(rTank * rTank) / 280.0);

        y = Math.max(0.015, (baseH + tankSurge + thickBump + dragRipple) * edgeProfile);
      }

      positions[i * 3] = lx;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = lz;
    }
  }

  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const a = iz * (nx + 1) + ix;
      const b = a + 1;
      const c = a + (nx + 1);
      const dIdx = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, dIdx);
    }
  }

  const geo = trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildAfterEffects(group, mats, trackGeo) {
  const afterGroup = new THREE.Group();
  group.add(afterGroup);

  // Dark-brown glossy molasses flood across Commercial Street & tank apron with thickness bumps & drag ripples
  const streetFlood = new THREE.Mesh(
    buildGooSlabGeo(14.8, 72.0, 0.26, 36, 84, 0, -2.0, 0.85, trackGeo),
    mats.molasses
  );
  streetFlood.position.set(0, 0.01, -2.0);
  streetFlood.receiveShadow = true;
  afterGroup.add(streetFlood);

  const yardFlood = new THREE.Mesh(
    buildGooSlabGeo(20.0, 32.0, 0.24, 30, 40, 16.0, -24.0, 0.90, trackGeo),
    mats.molasses
  );
  yardFlood.position.set(16.0, 0.01, -24.0);
  yardFlood.receiveShadow = true;
  afterGroup.add(yardFlood);

  // Organic spill tongue onto the timber wharf edge near seawall
  const wharfSpill = new THREE.Mesh(
    buildGooSlabGeo(8.8, 2.5, 0.075, 22, 12, 6.5, -40.1, 0.55, trackGeo),
    mats.molasses
  );
  wharfSpill.position.set(6.5, 0.282, -40.1);
  wharfSpill.receiveShadow = true;
  afterGroup.add(wharfSpill);

  // Crates & barrels stuck tilted in the dark-brown molasses
  const crateGeo = trackGeo(new RoundedBoxGeometry(0.76, 0.68, 0.76, 2, 0.03));
  const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.26, 0.84, 10));
  const hoopGeo = trackGeo(new THREE.CylinderGeometry(0.295, 0.295, 0.05, 10));

  const stuckCrates = [
    [4.4, 0.34, -10.6, 0.32, 0.5, -0.25],
    [0.4, 0.34, -8.8, -0.28, 1.1, 0.35],
    [5.4, 0.34, -4.2, 0.22, -0.4, 0.30],
    [-1.4, 0.34, -1.5, -0.35, 0.8, -0.18],
    [6.2, 0.34, -37.2, 0.28, 0.6, -0.22],
    [4.8, 0.34, -38.8, -0.22, 1.1, 0.18],
  ];
  for (const [cx, cy, cz, rx, ry, rz] of stuckCrates) {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.rotation.set(rx, ry, rz);
    addSolid(cg, new THREE.Mesh(crateGeo, mats.wood));
    const cap = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.84, 0.26, 0.84, 2, 0.04)), mats.molasses);
    cap.position.y = -0.18;
    cg.add(cap);
    afterGroup.add(cg);
  }

  const stuckBarrels = [
    [3.1, 0.36, -9.6, 0.45, 0.2, -0.32],
    [5.8, 0.34, -11.4, -0.52, 0.9, 0.24],
    [1.2, 0.36, -1.8, 0.38, -0.7, 0.42],
    [7.4, 0.36, -38.4, 0.42, 0.4, -0.35],
    [5.4, 0.36, -36.5, -0.38, 0.8, 0.25],
  ];
  for (const [bx, by, bz, rx, ry, rz] of stuckBarrels) {
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    bg.rotation.set(rx, ry, rz);
    addSolid(bg, new THREE.Mesh(barrelGeo, mats.wood));
    for (const hy of [-0.22, 0.22]) {
      const hp = new THREE.Mesh(hoopGeo, mats.iron);
      hp.position.y = hy;
      bg.add(hp);
    }
    const baseDip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.34, 0.28, 10)), mats.molasses);
    baseDip.position.y = -0.26;
    bg.add(baseDip);
    afterGroup.add(bg);
  }
}

function buildMolassesWave(group, mats, trackGeo) {
  const NX = 56;
  const NZ = 96;
  const vertCount = (NX + 1) * (NZ + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  for (let iz = 0; iz <= NZ; iz++) {
    for (let ix = 0; ix <= NX; ix++) {
      const i = iz * (NX + 1) + ix;
      uvs[i * 2] = ix / NX;
      uvs[i * 2 + 1] = iz / NZ;
    }
  }

  for (let iz = 0; iz < NZ; iz++) {
    for (let ix = 0; ix < NX; ix++) {
      const a = iz * (NX + 1) + ix;
      const b = a + 1;
      const c = a + (NX + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const mesh = new THREE.Mesh(geo, mats.waveMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.visible = false;
  group.add(mesh);

  // Debris sitting in the leaning front face (barrel, spoked cart wheel, crate, planks, hat)
  const debrisGroup = new THREE.Group();
  debrisGroup.visible = false;
  group.add(debrisGroup);

  const dBarrel = new THREE.Group();
  addSolid(dBarrel, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.34, 0.31, 0.96, 12)), mats.wood));
  for (const hy of [-0.26, 0.26]) {
    const hp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.355, 0.355, 0.055, 12)), mats.iron);
    hp.position.y = hy;
    dBarrel.add(hp);
  }
  const dBarrelCoat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.37, 0.37, 0.42, 12)), mats.molasses);
  dBarrelCoat.position.y = -0.24;
  dBarrel.add(dBarrelCoat);
  debrisGroup.add(dBarrel);

  const dWheel = buildSpokedWheel(0.72, mats, trackGeo);
  debrisGroup.add(dWheel);

  const dCrate = addSolid(debrisGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.86, 0.76, 0.86, 2, 0.04)), mats.wood));

  const plankGeo = trackGeo(new THREE.BoxGeometry(0.30, 0.09, 2.35));
  const dPlanks = [];
  for (let i = 0; i < 5; i++) {
    const pl = addSolid(debrisGroup, new THREE.Mesh(plankGeo, mats.wood));
    dPlanks.push(pl);
  }

  // Straw boater / felt hat caught in the wave face
  const dHat = new THREE.Group();
  const hatStrawMat = applySetFogGuard(painted({
    base: '#c9aa6c',
    variation: 0.35,
    pattern: 'plaster',
    grime: 0.3,
    size: 256,
    seed: 'northend:waveHat',
    roughness: 0.78,
  }));
  const hatBrim = addSolid(dHat, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.34, 0.35, 0.03, 18)), hatStrawMat));
  hatBrim.position.y = 0;
  const hatCrown = addSolid(dHat, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.20, 0.21, 0.19, 18)), hatStrawMat));
  hatCrown.position.y = 0.10;
  const hatBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.208, 0.208, 0.045, 18)), mats.iron);
  hatBand.position.y = 0.04;
  dHat.add(hatBand);
  debrisGroup.add(dHat);

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function updateWave(progress) {
    const p = clamp(progress, 0, 1);
    if (p <= 0.002) {
      mesh.visible = false;
      debrisGroup.visible = false;
      return;
    }
    mesh.visible = true;

    const zStart = -16.5;
    const zFront = lerp(-13.0, 34.0, p);
    const riseIn = smoothstep(0, 0.14, p);
    const bell = Math.sin(Math.PI * Math.pow(p, 0.88));
    const crestH = 1.05 * riseIn + 6.20 * bell; // ~7.25 m at p=0.5, 1.05 m at p=1.0
    const sheetH = lerp(1.55, 1.05, p) * smoothstep(0, 0.12, p);
    const curlScale = smoothstep(0.08, 0.28, p) * (1 - smoothstep(0.80, 1.0, p));

    const lipOverhang = 1.75 * curlScale;
    const faceLean = 0.95 * curlScale;
    const zToe = Math.max(zStart + 0.8, zFront - lipOverhang - faceLean);
    const zThroat = zToe + faceLean;
    const zBack = Math.max(zStart + 0.5, zToe - 3.6 * riseIn);

    const lipEndAngle = Math.PI * 0.85;
    const lipEndZ = zThroat + Math.sin(lipEndAngle) * lipOverhang;
    const lipEndY = crestH - (1 - Math.cos(lipEndAngle)) * (1.22 * curlScale);
    const throatY = crestH * 0.70;

    const posAttr = geo.attributes.position;
    let idx = 0;
    for (let iz = 0; iz <= NZ; iz++) {
      const v = iz / NZ;
      let zBase;
      let yBase;

      if (iz === 0) {
        zBase = zStart;
        yBase = 0;
      } else if (v <= 0.24) {
        // Long glossy molasses sheet stretching all the way back to the burst tank
        const kv = v / 0.24;
        zBase = lerp(zStart + 0.35, zBack, kv);
        yBase = sheetH * (0.94 + 0.14 * smoothstep(0.45, 1.0, kv));
      } else if (v <= 0.38) {
        // Steep rear climb to the wave crest
        const kv = (v - 0.24) / 0.14;
        zBase = lerp(zBack, zThroat, smoothstep(0.0, 1.0, kv));
        yBase = lerp(sheetH * 1.08, crestH, smoothstep(0.0, 1.0, kv));
      } else if (v <= 0.64) {
        // Thick half-pipe curled lip rolling forward & tucking into concave hollow roof
        const kv = (v - 0.38) / 0.26;
        if (kv <= 0.55) {
          const a = (kv / 0.55) * lipEndAngle;
          zBase = zThroat + Math.sin(a) * lipOverhang;
          yBase = crestH - (1 - Math.cos(a)) * (1.22 * curlScale);
        } else {
          const k2 = (kv - 0.55) / 0.45;
          zBase = lerp(lipEndZ, zThroat, smoothstep(0.0, 1.0, k2));
          yBase = lerp(lipEndY, throatY, k2) + 0.52 * Math.sin(k2 * Math.PI) * curlScale;
        }
      } else if (v <= 0.96) {
        // Near-vertical leaning front face (~32% of rows for smooth stacked horizontal folds)
        const kv = (v - 0.64) / 0.32;
        zBase = lerp(zThroat, zToe, kv);
        yBase = lerp(throatY, 0.25 * riseIn, kv);
      } else {
        // Grounded street toe
        const kv = (v - 0.96) / 0.04;
        zBase = zToe + 0.28 * riseIn * kv;
        yBase = 0.25 * riseIn * (1 - kv);
      }

      const tankFlare = v < 0.22 ? (1 - v / 0.22) * 6.5 : 0;
      const xMin = -7.4;
      const xMax = 7.4 + tankFlare;

      // Normalized vertical position along the leaning front face (v in [0.64, 0.96])
      const inFace = v >= 0.64 && v <= 0.96;
      const kvFace = inFace ? (v - 0.64) / 0.32 : 0;
      const faceEnv = inFace ? Math.sin(kvFace * Math.PI) * curlScale : 0;

      for (let ix = 0; ix <= NX; ix++) {
        const u = ix / NX;
        const x = lerp(xMin, xMax, u);
        // Wall-to-wall street height (gentle taper right near curbs, no loaf hump)
        const latEnv = (iz === 0 || iz === NZ) ? 0 : (0.90 + 0.10 * Math.sin(u * Math.PI));

        // Subtle organic liquid undulation across the crest and sheet
        const crestWave =
          (0.28 * Math.sin(u * Math.PI * 3.0 + p * 2.0) +
            0.16 * Math.cos(u * Math.PI * 5.0 - 0.6)) *
          smoothstep(0.28, 0.62, v) *
          curlScale;
        const sheetRipple =
          v < 0.36 ? 0.08 * Math.sin(u * Math.PI * 5.0 + v * 18.0) : 0;
        const lobeForward =
          (0.36 * Math.sin(u * Math.PI * 2.0 + 0.35) +
            0.22 * Math.cos(u * Math.PI * 5.0)) *
          smoothstep(0.30, 0.92, v) *
          curlScale;

        // Stacked horizontal viscous folds across the leaning front face
        const foldPhase = kvFace * Math.PI * 7.0 + 0.30 * Math.sin(u * Math.PI * 3.0);
        const foldZ =
          faceEnv *
          (0.42 * Math.sin(foldPhase) + 0.14 * Math.sin(foldPhase * 2.0));
        const foldY = faceEnv * (0.14 * Math.cos(foldPhase));

        const y = Math.max(0, (yBase + crestWave + sheetRipple + foldY) * latEnv);
        const z = zBase + lobeForward + foldZ;
        posAttr.setXYZ(idx++, x, y, z);
      }
    }
    posAttr.needsUpdate = true;
    geo.computeVertexNormals();

    // Position debris visibly embedded in the leaning front face
    if (curlScale > 0.15) {
      debrisGroup.visible = true;
      const faceZAt = (x, hf) => {
        const u = clamp((x + 7.4) / 14.8, 0, 1);
        const lobe =
          (0.36 * Math.sin(u * Math.PI * 2.0 + 0.35) +
            0.22 * Math.cos(u * Math.PI * 5.0)) *
          curlScale;
        const kvFace = clamp(1 - hf, 0, 1);
        const faceEnv = Math.sin(kvFace * Math.PI) * curlScale;
        const foldPhase = kvFace * Math.PI * 7.0 + 0.30 * Math.sin(u * Math.PI * 3.0);
        const foldZ = faceEnv * (0.42 * Math.sin(foldPhase) + 0.14 * Math.sin(foldPhase * 2.0));
        return lerp(zToe, zThroat, hf) + lobe + foldZ;
      };
      const faceYAt = (hf) => lerp(0.35, crestH * 0.70, hf);

      dBarrel.position.set(-1.55, faceYAt(0.40), faceZAt(-1.55, 0.40) + 0.24);
      dBarrel.rotation.set(0.58, 0.42, -0.48);

      dWheel.position.set(2.55, faceYAt(0.56), faceZAt(2.55, 0.56) + 0.20);
      dWheel.rotation.set(0.24, 0.48, -0.35);

      dCrate.position.set(0.25, faceYAt(0.74), faceZAt(0.25, 0.74) + 0.24);
      dCrate.rotation.set(0.48, 0.65, 0.32);

      dHat.position.set(-0.65, faceYAt(0.34), faceZAt(-0.65, 0.34) + 0.28);
      dHat.rotation.set(0.75, 0.35, -0.30);

      const plankLayout = [
        [-2.75, 0.66, 0.20, 0.72, 0.25, 0.18],
        [1.35, 0.32, 0.22, 0.85, -0.35, -0.22],
        [-0.35, 0.52, 0.22, 0.60, 0.48, 0.28],
        [3.65, 0.42, 0.20, 0.76, -0.42, -0.15],
        [-1.30, 0.80, 0.22, 0.66, 0.30, -0.25],
      ];
      for (let i = 0; i < dPlanks.length; i++) {
        const [px, hf, zOff, rx, ry, rz] = plankLayout[i];
        dPlanks[i].position.set(px, faceYAt(hf), faceZAt(px, hf) + zOff);
        dPlanks[i].rotation.set(rx, ry, rz);
      }
    } else {
      debrisGroup.visible = false;
    }
  }

  return { mesh, updateWave };
}

export function buildNorthend(opts = {}, ctx = {}) {
  void ctx;
  const tankState = opts.tank || 'intact';
  if (!TANK_STATES.has(tankState)) {
    throw new Error(
      `src/sets/northend.js: unknown setOpts.tank "${opts.tank}". Expected one of: ${[...TANK_STATES].join(', ')}`
    );
  }
  const after = Boolean(opts.after);
  const waveSpec = opts.wave && typeof opts.wave === 'object' ? opts.wave : null;

  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  const mats = createMaterials(trackMat, disposables);

  buildCommercialStreetAndHarbour(group, mats, trackGeo, trackMat);
  buildTenementsAndFirehouse(group, mats, trackGeo, trackMat, after);
  const { trainGroup, elX, deckY } = buildElevatedRailwayAndTrain(group, mats, trackGeo, after);
  const { updateTank } = buildMolassesTank(group, mats, tankState, trackGeo, trackMat);
  buildWoodenShed(group, mats, trackGeo, after);
  buildStreetClutterProps(group, mats, trackGeo, after);

  if (!after && !waveSpec) {
    buildHorseCart(group, mats, trackGeo);
  }

  if (after) {
    buildAfterEffects(group, mats, trackGeo);
  }

  // Street lamps along both curbs of Commercial Street
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 8));
  const neckGeo = trackGeo(new THREE.TorusGeometry(0.26, 0.035, 6, 12, Math.PI));
  const globeGeo = trackGeo(new THREE.SphereGeometry(0.18, 10, 8));
  for (const [lx, lz, rot] of [
    [-7.4, -22, 0], [-7.4, -6, 0], [-7.4, 6, 0], [-7.4, 18, 0],
    [7.4, -2, Math.PI], [7.4, 10, Math.PI], [7.4, 22, Math.PI],
  ]) {
    const lg = new THREE.Group();
    lg.position.set(lx, 0.12, lz);
    lg.rotation.y = rot;
    addSolid(lg, new THREE.Mesh(poleGeo, mats.iron)).position.y = 1.8;
    addSolid(lg, new THREE.Mesh(neckGeo, mats.iron)).position.set(0.26, 3.6, 0);
    lg.add(new THREE.Mesh(globeGeo, mats.lampGlobe)).position.set(0.52, 3.5, 0);
    group.add(lg);
  }

  // Fire hydrant near Engine 31 firehouse
  const hyd = new THREE.Group();
  hyd.position.set(-7.5, 0.14, -7.2);
  addSolid(hyd, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.65, 8)), mats.fireRed)).position.y = 0.32;
  addSolid(hyd, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 8, 8)), mats.fireRed)).position.y = 0.65;
  group.add(hyd);

  // Deformable molasses wave
  const wave = buildMolassesWave(group, mats, trackGeo);
  if (waveSpec) {
    const initP = typeof waveSpec.progress === 'number' ? waveSpec.progress : (waveSpec.from ?? 0);
    wave.updateWave(initP);
  }

  let lastTSec = 0;
  let lastTRel = 0;

  function resolveWaveProgress(propSpecs, tRel) {
    for (const ps of propSpecs || []) {
      if (ps.id === 'wave' && Array.isArray(ps.anim)) {
        for (const a of ps.anim) {
          if (a && a.do === 'roll') {
            const dur = Math.max(0.001, a.dur ?? 1.5);
            const u = clamp((tRel - (a.t ?? 0)) / dur, 0, 1);
            return lerp(a.from ?? 0, a.to ?? 1, u);
          }
        }
      }
    }
    if (waveSpec) {
      if (typeof waveSpec.progress === 'number') return clamp(waveSpec.progress, 0, 1);
      if (typeof waveSpec.from === 'number' && typeof waveSpec.to === 'number') {
        const dur = Math.max(0.001, waveSpec.dur ?? 1.5);
        const u = clamp(tRel / dur, 0, 1);
        return lerp(waveSpec.from, waveSpec.to, u);
      }
    }
    return 0;
  }

  function applyProps(propSpecs, tRel = 0) {
    lastTRel = tRel;
    updateTank(lastTSec, tRel);
    if (waveSpec || (propSpecs || []).some((ps) => ps.id === 'wave')) {
      wave.updateWave(resolveWaveProgress(propSpecs, tRel));
    }
  }

  function update(tSec, frame) {
    const t = typeof tSec === 'number' ? tSec : (typeof frame === 'number' ? frame / 30 : 0);
    lastTSec = t;
    if (!after) {
      trainGroup.position.set(elX, deckY + 0.18, -7.5 - (t % 14) * 0.85);
    }
    updateTank(t, lastTRel);
  }

  const anchors = {
    'tank.drip': [8.0, 0.0, -12.1],
    'street.wide': [1.0, 0.0, 22.0],
    'street.close': [1.5, 0.0, 2.0],
    'street.runner': [1.35, 0.0, 14.2],
    'rail.under': [-4.2, 0.0, 6.0],
    firehouse: [-6.6, 0.0, -12.0],
    wharf: [4.0, 0.28, -42.5],
  };

  function dispose() {
    for (const d of disposables) d.dispose?.();
  }

  return {
    group,
    anchors,
    props: {
      wave: wave.mesh,
    },
    applyProps,
    update,
    dispose,
  };
}
