import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gloss } from '../materials/gloss.js';
import { clamp, ease, lerp, rng } from '../core/time.js';
import { makeSignTexture } from './sign.js';

// Glossy toy-diorama ocean liners, sea, interiors and underwater set for "Miss Unsinkable".
// Zones are spaced 80 m apart along +X; actors face +Z.
// Variant selection on `liner`: uses `shot.setOpts.variant` ("olympic" | "titanic" | "britannic"),
// the engine's per-shot set option mechanism (`src/main.js`, `src/sets/index.js`).
// Fallback named props `olympic`, `titanic`, `britannic` share the same builder and work via `props[]`.

const ZONE_BEDROOM = [0, 0, 0];
const ZONE_HARBOUR = [80, 0, 0];
const ZONE_OPEN = [160, 0, 0];
const ZONE_BOATDECK = [240, 0, 0];
const ZONE_NIGHTSEA = [320, 0, 0];
const ZONE_RESCUE = [400, 0, 0];
const ZONE_CABIN = [480, 0, 0];
const ZONE_STERN = [560, 0, 0];
const ZONE_UNDER = [640, 0, 0];
const ZONE_MOTORBOAT = [720, 0, 0];
const ZONE_SUNSET = [800, 0, 0];

const UP = new THREE.Vector3(0, 1, 0);

function sortAnims(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((a) => a && a.do)
    .map((a, i) => ({ a, i, t: a.t ?? 0 }))
    .sort((x, y) => (x.t !== y.t ? x.t - y.t : x.i - y.i))
    .map((x) => x.a);
}

const isHidden = (raw) => raw.some((a) => a.do === 'hidden');

function lastAnim(raw, name, tRel) {
  let out = null;
  for (const a of raw) {
    if (a.do === name && (a.t ?? 0) <= tRel + 1e-6) out = a;
  }
  return out;
}

function firstAnim(raw, name) {
  return raw.find((a) => a.do === name) || null;
}

function resolvePos(val, anchors, fallback) {
  if (typeof val === 'string' && anchors?.[val]) return anchors[val];
  if (Array.isArray(val) && val.length >= 3) return val;
  return fallback;
}

function addSolid(parent, mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function canvasTex(w, h, draw, track, repeat = null) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeat) tex.repeat.set(repeat[0], repeat[1]);
  tex.needsUpdate = true;
  track(tex);
  return tex;
}

// ============================================================================
// Procedural Textures
// ============================================================================

function makePlankTex(seed, baseHex, seamHex, rx, ry, track) {
  return canvasTex(256, 256, (g) => {
    const rr = rng(seed);
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 256, 256);
    const rows = 8;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      const shade = (rr() - 0.5) * 0.14;
      g.fillStyle = shade > 0 ? `rgba(255,244,220,${shade.toFixed(2)})` : `rgba(25,14,6,${(-shade).toFixed(2)})`;
      g.fillRect(0, r * rh + 2, 256, rh - 3);
      g.fillStyle = seamHex;
      g.fillRect(0, r * rh, 256, 3);
    }
  }, track, [rx, ry]);
}

function makeQuiltTex(track) {
  return canvasTex(256, 256, (g) => {
    const cols = ['#c44536', '#e8d8b5', '#4f7a8e', '#dfa94c'];
    const s = 64;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        g.fillStyle = cols[(x + y * 2) % cols.length];
        g.fillRect(x * s, y * s, s, s);
        g.strokeStyle = '#f5eedc';
        g.lineWidth = 3;
        g.strokeRect(x * s + 4, y * s + 4, s - 8, s - 8);
      }
    }
  }, track, [2, 2]);
}

function makePortholeRowTex(hullHex, portholeHex, track) {
  return canvasTex(1024, 128, (g) => {
    g.fillStyle = hullHex;
    g.fillRect(0, 0, 1024, 128);
    for (let i = 0; i < 32; i++) {
      const x = 16 + i * 32;
      for (const y of [38, 86]) {
        g.fillStyle = '#14171c';
        g.beginPath();
        g.arc(x, y, 8.5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = portholeHex;
        g.beginPath();
        g.arc(x, y, 6.2, 0, Math.PI * 2);
        g.fill();
      }
    }
  }, track);
}

function makePromenadeTex(track) {
  return canvasTex(512, 128, (g) => {
    g.fillStyle = '#f5f2ea';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#24303e';
    for (let i = 0; i < 24; i++) {
      g.fillRect(10 + i * 21, 30, 12, 58);
    }
    g.fillStyle = '#d6c8ad';
    g.fillRect(0, 108, 512, 20);
  }, track, [2, 1]);
}

function makeLandscapePaintingTex(track) {
  return canvasTex(256, 192, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 192);
    gr.addColorStop(0, '#7ab8e8');
    gr.addColorStop(0.55, '#e8e2c4');
    gr.addColorStop(0.56, '#c4983a');
    gr.addColorStop(1, '#846228');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 192);
    g.fillStyle = '#5e8842';
    g.beginPath();
    g.arc(70, 128, 48, Math.PI, 0);
    g.arc(178, 128, 58, Math.PI, 0);
    g.fill();
    g.fillStyle = '#fff5d4';
    g.beginPath();
    g.arc(204, 46, 16, 0, Math.PI * 2);
    g.fill();
  }, track);
}

function makeStoneQuayTex(track) {
  return canvasTex(256, 256, (g) => {
    const rr = rng('liner:stone');
    g.fillStyle = '#756f68';
    g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) {
      const y = r * 32;
      const off = (r % 2) * 20;
      for (let c = -1; c < 7; c++) {
        const v = Math.floor(132 + (rr() - 0.5) * 28);
        g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
        g.fillRect(c * 42 + off + 2, y + 2, 38, 28);
      }
    }
  }, track, [8, 4]);
}

// ============================================================================
// Shared Sea, Horizon Mist, Sky Dome, Clouds, Stars & Moon
// ============================================================================

function buildCloudCluster(scale, mat, trackGeo) {
  const g = new THREE.Group();
  const puffs = [
    [0, 0.2, 0, 1.6, 0.9, 1.1],
    [-1.4, -0.05, 0.1, 1.2, 0.72, 0.9],
    [1.4, -0.06, -0.1, 1.25, 0.75, 0.92],
    [-0.55, 0.6, 0.1, 1.0, 0.76, 0.85],
    [0.65, 0.55, -0.08, 1.0, 0.72, 0.88],
  ];
  for (const [x, y, z, sx, sy, sz] of puffs) {
    const m = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1, 10, 8)), mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

function createSeaGeometry(amp, trackGeo) {
  const geo = trackGeo(new THREE.RingGeometry(0.001, 39.6, 56, 24));
  geo.rotateX(-Math.PI / 2);
  const base = Float32Array.from(geo.attributes.position.array);
  const updateWave = (t) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3];
      const z = base[i * 3 + 2];
      const r = Math.hypot(x, z);
      const env = clamp(1 - (r - 24) / 10, 0, 1);
      const y = env * amp * (
        Math.sin(x * 0.36 - t * 1.7 + z * 0.14)
        + 0.55 * Math.sin(z * 0.46 + t * 1.3 + x * 0.18)
        + 0.25 * Math.sin((x - z) * 0.85 - t * 2.3)
      );
      p.setY(i, y);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
  updateWave(0);
  return { geo, updateWave };
}

function buildSeaZoneEnv(parent, zoneKey, opts, sharedWaves, trackGeo, trackMat, updaters) {
  const {
    waterY = 0,
    mode = 'day', // 'day' | 'night' | 'dawn' | 'sunset'
    foamCount = 34,
  } = opts;

  const isNight = mode === 'night';
  const isDawn = mode === 'dawn';
  const isSunset = mode === 'sunset';

  const waterHex = isNight ? 0x0f2f5c : isDawn ? 0x2c6b94 : isSunset ? 0x286f96 : 0x1b83b8;
  const horizonHex = isNight ? 0x1a3870 : isDawn ? 0xffb88c : isSunset ? 0xffcf88 : 0xd9ebf5;
  const midSkyHex = isNight ? 0x0e224e : isDawn ? 0xc26e8e : isSunset ? 0xe0895e : 0x8cc6f2;
  const topSkyHex = isNight ? 0x060d24 : isDawn ? 0x2f4980 : isSunset ? 0x3b5fa8 : 0x428bd9;

  // Glossy animated sea disc (radius 39.6 m -> never intersects 80 m neighbors)
  const seaMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: waterHex,
    roughness: isNight ? 0.14 : 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  }));
  const sea = new THREE.Mesh(sharedWaves.geo, seaMat);
  sea.position.y = waterY;
  sea.receiveShadow = true;
  parent.add(sea);

  // Seamless horizon mist transition ring (r = 24..39.7 m) matching sky uHorizon
  const mistGeo = trackGeo(new THREE.RingGeometry(24, 39.7, 64, 1));
  mistGeo.rotateX(-Math.PI / 2);
  const mistMat = trackMat(new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(horizonHex) } },
    vertexShader: `
      varying float vDist;
      void main() {
        vDist = length(position.xz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vDist;
      void main() {
        float a = smoothstep(24.0, 38.6, vDist);
        gl_FragColor = vec4(uColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: false,
  }));
  const mistRing = new THREE.Mesh(mistGeo, mistMat);
  mistRing.position.y = waterY + 0.025;
  parent.add(mistRing);

  // Cartoon moving foam lines (deterministic pure function of t)
  const rr = rng(`liner:sea:${zoneKey}`);
  const foamGeo = trackGeo(new RoundedBoxGeometry(1.15, 0.04, 0.16, 1, 0.015));
  const foamMat = trackMat(new THREE.MeshBasicMaterial({
    color: isNight ? 0xb8d4f4 : isSunset ? 0xfff0d4 : 0xf4fbff,
    transparent: true,
    opacity: isNight ? 0.62 : 0.82,
    depthWrite: false,
  }));
  const foamMesh = new THREE.InstancedMesh(foamGeo, foamMat, foamCount);
  foamMesh.frustumCulled = false;
  parent.add(foamMesh);
  const foams = Array.from({ length: foamCount }, () => ({
    x: (rr() - 0.5) * 44,
    z: (rr() - 0.5) * 44,
    len: 0.7 + rr() * 1.4,
    ph: rr() * Math.PI * 2,
    sp: 0.6 + rr() * 0.7,
    yaw: (rr() - 0.5) * 0.35,
  }));
  const fDummy = new THREE.Object3D();
  const amp = sharedWaves.amp;
  updaters.push((t) => {
    for (let i = 0; i < foamCount; i++) {
      const f = foams[i];
      const fx = ((f.x + t * f.sp + 22) % 44) - 22;
      const fz = f.z;
      const r = Math.hypot(fx, fz);
      const env = clamp(1 - (r - 24) / 10, 0, 1);
      const fy = waterY + 0.03 + env * amp * (
        Math.sin(fx * 0.36 - t * 1.7 + fz * 0.14)
        + 0.55 * Math.sin(fz * 0.46 + t * 1.3 + fx * 0.18)
      );
      const pulse = 0.75 + 0.25 * Math.sin(t * 2.2 + f.ph);
      fDummy.position.set(fx, fy, fz);
      fDummy.rotation.set(0, f.yaw, 0);
      fDummy.scale.set(f.len * pulse, 1, 1);
      fDummy.updateMatrix();
      foamMesh.setMatrixAt(i, fDummy.matrix);
    }
    foamMesh.instanceMatrix.needsUpdate = true;
  });

  // Per-zone BackSide sky dome (radius 39.4 m -> completely invisible from outside)
  const skyGeo = trackGeo(new THREE.SphereGeometry(39.4, 32, 18));
  const skyMat = trackMat(new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(topSkyHex) },
      uMid: { value: new THREE.Color(midSkyHex) },
      uHorizon: { value: new THREE.Color(horizonHex) },
    },
    vertexShader: `
      varying vec3 vLocal;
      void main() {
        vLocal = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      varying vec3 vLocal;
      void main() {
        float h = clamp(normalize(vLocal).y, 0.0, 1.0);
        vec3 col = h < 0.26
          ? mix(uHorizon, uMid, smoothstep(0.0, 0.26, h))
          : mix(uMid, uTop, smoothstep(0.26, 0.85, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  }));
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  parent.add(skyDome);

  // Distant glossy clouds inside r = 24..34 m
  const cloudMat = trackMat(new THREE.MeshBasicMaterial({
    color: isNight ? 0x203866 : isDawn ? 0xffc6a8 : isSunset ? 0xffd296 : 0xf4f8fc,
    fog: false,
  }));
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.92 + (i / 8) * Math.PI * 0.84 + (rr() - 0.5) * 0.14;
    const dist = 28 + rr() * 5.5;
    const cy = 6.5 + rr() * 6.5;
    const cl = buildCloudCluster(1.2 + rr() * 0.9, cloudMat, trackGeo);
    cl.position.set(Math.cos(a) * dist, cy, Math.sin(a) * dist);
    cl.rotation.y = -a + Math.PI * 0.5;
    parent.add(cl);
  }

  // Night stars, moon & face fill lights
  if (isNight) {
    const starCount = 95;
    const starGeo = trackGeo(new THREE.OctahedronGeometry(0.11, 0));
    const starMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff8dc, toneMapped: false, fog: false }));
    const starMesh = new THREE.InstancedMesh(starGeo, starMat, starCount);
    starMesh.frustumCulled = false;
    parent.add(starMesh);
    const stars = Array.from({ length: starCount }, () => {
      const th = rr() * Math.PI * 2;
      const ph = 0.16 + rr() * 1.15;
      const rad = 36.8;
      return {
        x: Math.cos(th) * Math.cos(ph) * rad,
        y: Math.sin(ph) * rad,
        z: Math.sin(th) * Math.cos(ph) * rad,
        s: 0.6 + rr() * 1.1,
        ph: rr() * Math.PI * 2,
      };
    });
    const sDummy = new THREE.Object3D();
    updaters.push((t) => {
      for (let i = 0; i < starCount; i++) {
        const st = stars[i];
        const tw = 0.72 + 0.28 * Math.sin(t * 2.4 + st.ph);
        sDummy.position.set(st.x, st.y, st.z);
        sDummy.scale.setScalar(st.s * tw);
        sDummy.updateMatrix();
        starMesh.setMatrixAt(i, sDummy.matrix);
      }
      starMesh.instanceMatrix.needsUpdate = true;
    });

    const moon = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.75, 18, 14)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xfff4d4, toneMapped: false, fog: false }))
    );
    moon.position.set(-4.5, 11.5, -30);
    const moonHalo = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(3.5, 24)),
      trackMat(new THREE.MeshBasicMaterial({
        color: 0xaacbff,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        toneMapped: false,
        fog: false,
      }))
    );
    moonHalo.position.set(-4.5, 11.5, -30.3);
    parent.add(moon, moonHalo);

    // Cool moonlight + warm front actor fill so faces always read cleanly
    const moonFill = new THREE.PointLight(0x88b4ff, 20, 48, 0.9);
    moonFill.position.set(-6, 10, -8);
    const faceFill = new THREE.PointLight(0xfff0dc, 14, 24, 1.0);
    faceFill.position.set(0, 3.0, 6.5);
    parent.add(moonFill, faceFill);
  } else if (isDawn || isSunset) {
    const sunDisc = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(2.2, 20, 16)),
      trackMat(new THREE.MeshBasicMaterial({
        color: isDawn ? 0xffd2a8 : 0xffe288,
        toneMapped: false,
        fog: false,
      }))
    );
    sunDisc.position.set(isDawn ? 8 : -7, 3.2, -34.5);
    parent.add(sunDisc);

    const warmFill = new THREE.PointLight(0xffdfb8, 12, 28, 1.0);
    warmFill.position.set(0, 3.5, 6.0);
    parent.add(warmFill);
  }
}

// ============================================================================
// Ocean Liner Builder ("olympic" | "titanic" | "britannic") & Warship Builder
// ============================================================================

function makeHullGeometry(length, beam, height, trackGeo) {
  const hl = length * 0.5;
  const hb = beam * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hl, 0);
  shape.quadraticCurveTo(-hl + 1.2, hb * 0.85, -hl + 5.5, hb);
  shape.lineTo(hl - 9.5, hb);
  shape.quadraticCurveTo(hl - 3.5, hb * 0.65, hl, 0);
  shape.quadraticCurveTo(hl - 3.5, -hb * 0.65, hl - 9.5, -hb);
  shape.lineTo(-hl + 5.5, -hb);
  shape.quadraticCurveTo(-hl + 1.2, -hb * 0.85, -hl, 0);

  const geo = trackGeo(new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.10,
    bevelSegments: 2,
  }));
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function buildOceanLiner(variant, trackGeo, trackMat, updaters, seedPrefix) {
  const isHospital = variant === 'britannic';
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const hullColor = isHospital ? '#f4f1e8' : '#1b2028';
  const hullMat = gloss({ base: hullColor, roughness: 0.28, clearcoat: 0.85 });
  const bootMat = gloss({ base: '#9b2922', roughness: 0.34, clearcoat: 0.7 });
  const whiteMat = gloss({ base: '#f7f5ee', roughness: 0.30, clearcoat: 0.75 });
  const woodDeckMat = gloss({ base: '#bf8e52', roughness: 0.44, clearcoat: 0.45 });
  const buffMat = gloss({ base: '#dfa052', roughness: 0.32, clearcoat: 0.65 });
  const darkTopMat = gloss({ base: '#1a1d22', roughness: 0.38, clearcoat: 0.55 });
  const mastMat = gloss({ base: '#c99652', roughness: 0.42, clearcoat: 0.4 });
  const goldMat = gloss({ base: '#e5b848', metal: 0.85, roughness: 0.22 });
  const greenBandMat = gloss({ base: '#258c48', roughness: 0.32, clearcoat: 0.75 });
  const redCrossMat = gloss({ base: '#cf2420', roughness: 0.30, clearcoat: 0.7 });
  const wireMat = gloss({ base: '#2c323b', roughness: 0.5 });

  // Lower red waterline hull (length 44 m, beam 5.2 m)
  const lowerHull = addSolid(body, new THREE.Mesh(makeHullGeometry(44.2, 5.1, 0.9, trackGeo), bootMat));
  lowerHull.position.y = -0.65;

  // Main upper hull (black for Olympic/Titanic, white for Britannic)
  const upperHull = addSolid(body, new THREE.Mesh(makeHullGeometry(44.0, 5.2, 2.55, trackGeo), hullMat));
  upperHull.position.y = 0.22;

  // Porthole strips on both sides of the straight mid-hull
  const portTex = makePortholeRowTex(hullColor, '#ffe492', trackMat);
  const portMat = trackMat(new THREE.MeshStandardMaterial({
    map: portTex,
    roughness: 0.3,
    emissive: 0xffd272,
    emissiveMap: portTex,
    emissiveIntensity: 0.22,
  }));
  const portGeo = trackGeo(new THREE.PlaneGeometry(28.5, 1.35));
  for (const s of [-1, 1]) {
    const pStrip = new THREE.Mesh(portGeo, portMat);
    pStrip.position.set(-1.5, 1.78, s * 2.72);
    if (s < 0) pStrip.rotation.y = Math.PI;
    body.add(pStrip);
  }

  // Trim or Britannic hospital markings (green band + 3 big red crosses)
  if (isHospital) {
    const bandGeo = trackGeo(new THREE.BoxGeometry(28.8, 0.52, 5.48));
    const band = new THREE.Mesh(bandGeo, greenBandMat);
    band.position.set(-1.5, 1.55, 0);
    body.add(band);

    const backingGeo = trackGeo(new THREE.BoxGeometry(1.9, 1.5, 0.08));
    const crossHGeo = trackGeo(new THREE.BoxGeometry(1.35, 0.42, 0.12));
    const crossVGeo = trackGeo(new THREE.BoxGeometry(0.42, 1.35, 0.12));
    for (const cx of [-10.0, -1.5, 7.0]) {
      for (const s of [-1, 1]) {
        const bg = new THREE.Mesh(backingGeo, whiteMat);
        bg.position.set(cx, 1.62, s * 2.75);
        const ch = new THREE.Mesh(crossHGeo, redCrossMat);
        ch.position.set(cx, 1.62, s * 2.78);
        const cv = new THREE.Mesh(crossVGeo, redCrossMat);
        cv.position.set(cx, 1.62, s * 2.78);
        body.add(bg, ch, cv);
      }
    }
  } else {
    const sheerBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(29.0, 0.12, 5.46)), goldMat);
    sheerBand.position.set(-1.5, 2.72, 0);
    body.add(sheerBand);
  }

  // Planked main deck
  const mainDeck = addSolid(body, new THREE.Mesh(makeHullGeometry(42.8, 4.9, 0.16, trackGeo), woodDeckMat), false, true);
  mainDeck.position.y = 2.82;

  // White superstructure (2 stepped tiers with promenade windows)
  const promTex = makePromenadeTex(trackMat);
  const promMat = trackMat(new THREE.MeshPhysicalMaterial({ map: promTex, roughness: 0.32, clearcoat: 0.6 }));
  const tier1 = addSolid(body, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(28.5, 1.15, 4.35, 2, 0.08)), promMat));
  tier1.position.set(-1.5, 3.55, 0);
  const tier1Deck = addSolid(body, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(29.0, 0.14, 4.55, 1, 0.03)), woodDeckMat), false, true);
  tier1Deck.position.set(-1.5, 4.16, 0);

  const tier2 = addSolid(body, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(23.5, 0.95, 3.55, 2, 0.08)), whiteMat));
  tier2.position.set(-1.0, 4.68, 0);
  const boatDeck = addSolid(body, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(24.2, 0.14, 3.9, 1, 0.03)), woodDeckMat), false, true);
  boatDeck.position.set(-1.0, 5.20, 0);

  // Bridge & wings at forward end of boat deck
  const bridge = addSolid(body, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.4, 0.72, 4.8, 2, 0.04)), whiteMat));
  bridge.position.set(10.6, 5.56, 0);

  // Four tall buff funnels with black tops, raked aft
  const funnelGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.78, 3.4, 18));
  const funnelCapGeo = trackGeo(new THREE.CylinderGeometry(0.66, 0.69, 1.0, 18));
  const funnelXs = [-8.2, -2.8, 2.6, 8.0];
  for (let i = 0; i < funnelXs.length; i++) {
    const fg = new THREE.Group();
    fg.position.set(funnelXs[i], 5.18, 0);
    fg.rotation.z = 0.13;
    const fShaft = addSolid(fg, new THREE.Mesh(funnelGeo, buffMat));
    fShaft.position.y = 1.7;
    const fCap = addSolid(fg, new THREE.Mesh(funnelCapGeo, darkTopMat));
    fCap.position.y = 3.85;
    const pipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 3.9, 8)), buffMat);
    pipe.position.set(0.75, 2.0, 0);
    fg.add(pipe);
    body.add(fg);
  }

  // Funnels smoke (deterministic pure function of t)
  const smokeGeo = trackGeo(new THREE.IcosahedronGeometry(0.38, 1));
  const smokeMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xd9dce2,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  }));
  const smokeCount = 24;
  const smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, smokeCount);
  smokeMesh.frustumCulled = false;
  body.add(smokeMesh);
  const sr = rng(`${seedPrefix}:smoke`);
  const smokeParts = Array.from({ length: smokeCount }, (_, idx) => ({
    fx: funnelXs[idx % 3] - 0.5,
    ph: (idx / smokeCount) + sr() * 0.2,
    sp: 0.28 + sr() * 0.12,
    oz: (sr() - 0.5) * 0.35,
  }));
  const smDummy = new THREE.Object3D();
  updaters.push((t) => {
    if (!root.visible) return;
    for (let i = 0; i < smokeCount; i++) {
      const p = smokeParts[i];
      const u = ((t * p.sp + p.ph) % 1 + 1) % 1;
      const sx = p.fx - u * 6.5;
      const sy = 9.5 + u * 3.8 + Math.sin(t * 2 + i) * 0.15;
      const sc = (0.55 + u * 1.9) * Math.sin(u * Math.PI);
      smDummy.position.set(sx, sy, p.oz);
      smDummy.scale.setScalar(Math.max(0.01, sc));
      smDummy.updateMatrix();
      smokeMesh.setMatrixAt(i, smDummy.matrix);
    }
    smokeMesh.instanceMatrix.needsUpdate = true;
  });

  // Foremast & Mainmast + rigging
  const mastGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.16, 8.6, 10));
  for (const [mx, hasCrow] of [[15.5, true], [-15.2, false]]) {
    const mg = new THREE.Group();
    mg.position.set(mx, 2.9, 0);
    mg.rotation.z = 0.10;
    const mast = addSolid(mg, new THREE.Mesh(mastGeo, mastMat));
    mast.position.y = 4.3;
    const yard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 6)), mastMat);
    yard.rotation.x = Math.PI / 2;
    yard.position.y = 6.2;
    mg.add(yard);
    if (hasCrow) {
      const nest = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.20, 0.32, 10)), whiteMat);
      nest.position.set(-0.18, 5.2, 0);
      mg.add(nest);
    }
    body.add(mg);
  }
  const stayTop = new THREE.Vector3(14.7, 11.2, 0);
  const bowTip = new THREE.Vector3(21.4, 3.1, 0);
  const stayDir = bowTip.clone().sub(stayTop);
  const stayMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, stayDir.length(), 5)), wireMat);
  stayMesh.position.copy(stayTop).addScaledVector(stayDir, 0.5);
  stayMesh.quaternion.setFromUnitVectors(UP, stayDir.normalize());
  body.add(stayMesh);

  // 16 lifeboats along boat deck (8 per side)
  const lbGeo = trackGeo(new RoundedBoxGeometry(1.5, 0.42, 0.62, 2, 0.14));
  const davitGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 0.72, 6));
  for (let i = 0; i < 8; i++) {
    const lx = -9.6 + i * 2.55;
    for (const s of [-1, 1]) {
      const lb = addSolid(body, new THREE.Mesh(lbGeo, whiteMat));
      lb.position.set(lx, 5.55, s * 2.02);
      const dv = new THREE.Mesh(davitGeo, whiteMat);
      dv.position.set(lx, 5.45, s * 1.85);
      body.add(dv);
    }
  }

  // Bow foam V-wake
  const wakeGeo = trackGeo(new THREE.ConeGeometry(1.4, 3.8, 8, 1, true));
  wakeGeo.rotateZ(Math.PI / 2);
  const wakeMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xeef9ff,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const wake = new THREE.Mesh(wakeGeo, wakeMat);
  wake.position.set(22.0, 0.18, 0);
  body.add(wake);

  return { root, body, wake };
}

function buildWarship(trackGeo) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const greyMat = gloss({ base: '#6f7c87', roughness: 0.36, clearcoat: 0.55 });
  const darkGreyMat = gloss({ base: '#434c54', roughness: 0.42, clearcoat: 0.4 });
  const blackMat = gloss({ base: '#1e2228', roughness: 0.4 });
  const deckMat = gloss({ base: '#9e7c52', roughness: 0.5 });

  // Low grey hull (20 m long, 3.1 m beam)
  const hull = addSolid(body, new THREE.Mesh(makeHullGeometry(20.0, 3.1, 1.85, trackGeo), greyMat));
  hull.position.y = -0.35;

  // Protruding ram bow spur (+X is bow)
  const ramGeo = trackGeo(new THREE.ConeGeometry(0.95, 3.0, 4));
  ramGeo.rotateZ(-Math.PI / 2);
  ramGeo.rotateX(Math.PI / 4);
  const ram = addSolid(body, new THREE.Mesh(ramGeo, darkGreyMat));
  ram.scale.set(1.0, 0.72, 0.62);
  ram.position.set(10.8, 0.25, 0);

  const deck = addSolid(body, new THREE.Mesh(makeHullGeometry(19.2, 2.8, 0.14, trackGeo), deckMat), false, true);
  deck.position.y = 1.55;

  // Armoured bridge & conning tower
  const bridge = addSolid(body, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.6, 1.25, 2.1, 2, 0.05)), greyMat));
  bridge.position.set(3.2, 2.25, 0);

  // Two raked funnels
  for (const fx of [0.5, -2.5]) {
    const fg = new THREE.Group();
    fg.position.set(fx, 1.65, 0);
    fg.rotation.z = 0.14;
    const shaft = addSolid(fg, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 2.5, 14)), greyMat));
    shaft.position.y = 1.25;
    const band = addSolid(fg, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.41, 0.43, 0.62, 14)), blackMat));
    band.position.y = 2.45;
    body.add(fg);
  }

  // Fore & aft gun turrets with twin barrels
  for (const [tx, rotY] of [[6.2, 0], [-6.4, Math.PI]]) {
    const tg = new THREE.Group();
    tg.position.set(tx, 1.85, 0);
    tg.rotation.y = rotY;
    addSolid(tg, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.78, 0.56, 12)), darkGreyMat));
    for (const bz of [-0.18, 0.18]) {
      const barrel = addSolid(tg, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.65, 8)), blackMat));
      barrel.rotation.z = -Math.PI / 2;
      barrel.position.set(0.95, 0.08, bz);
    }
    body.add(tg);
  }

  // Mast
  const mast = addSolid(body, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.11, 5.2, 8)), greyMat));
  mast.position.set(2.0, 4.1, 0);

  return { root, body };
}

// ============================================================================
// Lifeboat Builder (shared by `boat16`, `lifeboat`, `driftboat`)
// ============================================================================

function buildLifeboatMesh(label, trackGeo, trackMat) {
  const g = new THREE.Group();
  const hullMat = gloss({ base: '#f5f2e8', roughness: 0.32, clearcoat: 0.7 });
  const gunwaleMat = gloss({ base: '#9e6232', roughness: 0.42, clearcoat: 0.5 });
  const benchMat = gloss({ base: '#c48646', roughness: 0.44, clearcoat: 0.45 });
  const innerMat = gloss({ base: '#5c3c22', roughness: 0.55 });

  // Tapered wooden-and-white hull shell
  const outer = addSolid(g, new THREE.Mesh(makeHullGeometry(4.2, 1.55, 0.72, trackGeo), hullMat));
  outer.position.y = -0.20;
  const inner = new THREE.Mesh(makeHullGeometry(3.75, 1.25, 0.25, trackGeo), innerMat);
  inner.position.y = 0.30;
  g.add(inner);

  // Gunwale wooden rim
  const rim = addSolid(g, new THREE.Mesh(makeHullGeometry(4.26, 1.62, 0.09, trackGeo), gunwaleMat));
  rim.position.y = 0.50;

  // 4 thwart seats
  const benchGeo = trackGeo(new RoundedBoxGeometry(0.32, 0.07, 1.32, 1, 0.015));
  const seatXs = [-1.05, -0.35, 0.35, 1.05];
  seatXs.forEach((sx, idx) => {
    const bench = addSolid(g, new THREE.Mesh(benchGeo, benchMat));
    bench.position.set(sx, 0.32, 0);

    // Seat anchor positioned so seated `pilot` pose rests on bench with head clear above rim
    const seatObj = new THREE.Object3D();
    seatObj.name = `seat.${idx + 1}`;
    seatObj.position.set(sx, 0.03, 0);
    g.add(seatObj);
    if (idx === 0) {
      const pilotAlias = new THREE.Object3D();
      pilotAlias.name = 'seat.pilot';
      pilotAlias.position.set(sx, 0.03, 0);
      g.add(pilotAlias);
    }
  });

  // Oars stowed along the thwarts
  for (const oz of [-0.46, 0.46]) {
    const oar = addSolid(g, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6)), benchMat));
    oar.rotation.z = Math.PI / 2;
    oar.position.set(0, 0.39, oz);
  }

  if (label) {
    const tex = makeSignTexture({
      width: 256,
      height: 128,
      bg: '#f5f2e8',
      border: '#1c2430',
      borderWidth: 8,
      lines: [{ text: label, px: 76, y: 66, color: '#1a202c' }],
    });
    trackMat(tex);
    const plateMat = trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }));
    const plateGeo = trackGeo(new THREE.PlaneGeometry(0.75, 0.36));
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(plateGeo, plateMat);
      p.position.set(1.15, 0.30, s * 0.82);
      if (s < 0) p.rotation.y = Math.PI;
      g.add(p);
    }
  }

  return g;
}

// ============================================================================
// Zone Builders
// ============================================================================

function buildBedroomZone(group, anchors, trackGeo, trackMat) {
  const z = new THREE.Group();
  z.position.set(...ZONE_BEDROOM);
  group.add(z);

  const floorTex = makePlankTex('liner:bedfloor', '#8c5a34', 'rgba(30,16,8,0.45)', 4, 4, trackMat);
  const floorMat = trackMat(new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: 0.36, clearcoat: 0.55 }));
  const wallMat = gloss({ base: '#ebe3ce', roughness: 0.55, clearcoat: 0.15 });
  const wainscotMat = gloss({ base: '#6e472b', roughness: 0.44, clearcoat: 0.4 });
  const ironMat = gloss({ base: '#1e2228', metal: 0.6, roughness: 0.35 });
  const brassMat = gloss({ base: '#e5b848', metal: 0.9, roughness: 0.22 });
  const woodMat = gloss({ base: '#7d4d2a', roughness: 0.4, clearcoat: 0.45 });
  const creamMat = gloss({ base: '#f7f3e8', roughness: 0.5 });

  // 1. Floor & ceiling
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.4, 9.2)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 1.0);
  floor.receiveShadow = true;
  z.add(floor);

  const ceiling = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.4, 0.18, 9.2)), wainscotMat);
  ceiling.position.set(0, 3.85, 1.0);
  z.add(ceiling);

  // Left & right walls (plain, crucifix-free)
  for (const sx of [-1, 1]) {
    const w = addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 3.8, 9.2)), wallMat), false, true);
    w.position.set(sx * 4.1, 1.9, 1.0);
    const sc = addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 1.0, 9.2)), wainscotMat), false, true);
    sc.position.set(sx * 4.08, 0.5, 1.0);
  }

  // Back wall (z = -3.4) with window cutout at x in [0.6, 2.8], y in [1.1, 2.7]
  for (const [bx, by, bw, bh] of [
    [-1.7, 1.9, 4.6, 3.8],
    [3.4, 1.9, 1.2, 3.8],
    [1.7, 0.55, 2.2, 1.1],
    [1.7, 3.25, 2.2, 1.1],
  ]) {
    const seg = addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, bh, 0.24)), wallMat), false, true);
    seg.position.set(bx, by, -3.4);
  }
  const backWain = addSolid(z, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.0, 1.0, 0.28)), wainscotMat), false, true);
  backWain.position.set(0, 0.5, -3.38);

  // 2. Window frame + exterior golden pampas grass & windmill
  const winFrame = new THREE.Group();
  winFrame.position.set(1.7, 1.9, -3.4);
  z.add(winFrame);
  for (const [wx, wy, ww, wh] of [
    [0, -0.82, 2.32, 0.10],
    [0, 0.82, 2.32, 0.10],
    [-1.12, 0, 0.10, 1.66],
    [1.12, 0, 0.10, 1.66],
    [0, 0, 0.06, 1.6],
    [0, 0, 2.2, 0.06],
  ]) {
    addSolid(winFrame, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(ww, wh, 0.30, 1, 0.01)), woodMat)).position.set(wx, wy, 0);
  }
  // Golden pampas countryside outside the window (z = -4.2..-17)
  const pampasGround = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(18, 14)),
    gloss({ base: '#c99b3e', roughness: 0.7 })
  );
  pampasGround.rotation.x = -Math.PI / 2;
  pampasGround.position.set(2.0, -0.1, -10.5);
  z.add(pampasGround);

  const pampasSky = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(20, 12)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xaad8f5, fog: false }))
  );
  pampasSky.position.set(2.0, 4.5, -17.5);
  z.add(pampasSky);

  const grassMat = gloss({ base: '#dfB348', roughness: 0.5 });
  const pr = rng('liner:pampas');
  for (let i = 0; i < 24; i++) {
    const gx = -2.2 + pr() * 8.4;
    const gz = -4.8 - pr() * 8.5;
    const h = 0.75 + pr() * 0.7;
    const tuft = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, h, 5)), grassMat);
    tuft.position.set(gx, h * 0.45, gz);
    z.add(tuft);
  }

  // Toy windmill outside window
  const mill = new THREE.Group();
  mill.position.set(3.2, 0, -10.5);
  z.add(mill);
  for (const [lx, lz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.08, 4.2, 6)), woodMat);
    leg.position.set(lx * 0.65, 2.0, lz * 0.65);
    leg.rotation.z = lx * 0.22;
    leg.rotation.x = -lz * 0.22;
    mill.add(leg);
  }
  const millHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.4, 10)), gloss({ base: '#9da7b2' }));
  millHub.rotation.x = Math.PI / 2;
  millHub.position.set(0, 4.1, 0.35);
  mill.add(millHub);
  for (let b = 0; b < 8; b++) {
    const a = (b / 8) * Math.PI * 2;
    const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.3, 0.03)), gloss({ base: '#d9dfe6' }));
    blade.position.set(Math.cos(a) * 0.75, 4.1 + Math.sin(a) * 0.75, 0.55);
    blade.rotation.z = a + Math.PI / 2;
    mill.add(blade);
  }

  // 3. Framed painting on back-left wall (crucifix-free)
  const picFrame = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.35, 1.02, 0.07, 1, 0.015)), woodMat));
  picFrame.position.set(-1.7, 2.15, -3.26);
  const picFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.18, 0.84)),
    trackMat(new THREE.MeshStandardMaterial({ map: makeLandscapePaintingTex(trackMat), roughness: 0.45 }))
  );
  picFace.position.set(-1.7, 2.15, -3.21);
  z.add(picFace);

  // 4. Iron bed with patterned quilt & pillow (around bedroom.bed [-0.3, 0.35, -1.0])
  const bed = new THREE.Group();
  bed.position.set(-0.3, 0, -1.2);
  z.add(bed);
  const mattress = addSolid(bed, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.52, 0.32, 2.15, 2, 0.06)), creamMat));
  mattress.position.set(0, 0.36, 0);
  const quiltMat = trackMat(new THREE.MeshPhysicalMaterial({ map: makeQuiltTex(trackMat), roughness: 0.5, clearcoat: 0.15 }));
  const quilt = addSolid(bed, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.56, 0.12, 1.48, 2, 0.04)), quiltMat));
  quilt.position.set(0, 0.50, 0.32);
  const pillow = addSolid(bed, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.95, 0.18, 0.48, 2, 0.07)), creamMat));
  pillow.position.set(0, 0.58, -0.68);

  // Iron headboard & footboard
  for (const [hz, hh] of [[-1.08, 1.32], [1.08, 0.88]]) {
    for (const px of [-0.74, 0.74]) {
      addSolid(bed, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, hh, 8)), ironMat)).position.set(px, hh * 0.5, hz);
      addSolid(bed, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07, 10, 8)), brassMat)).position.set(px, hh + 0.03, hz);
    }
    addSolid(bed, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 1.48, 8)), ironMat)).rotation.z = Math.PI / 2;
    bed.children[bed.children.length - 1].position.set(0, hh - 0.12, hz);
    for (let rx = -0.45; rx <= 0.46; rx += 0.3) {
      addSolid(bed, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, hh - 0.38, 6)), ironMat)).position.set(rx, (hh + 0.2) * 0.5, hz);
    }
  }

  // 5. Washstand with porcelain basin & pitcher
  const wash = new THREE.Group();
  wash.position.set(-1.95, 0, -2.35);
  z.add(wash);
  addSolid(wash, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.96, 0.82, 0.54, 2, 0.03)), woodMat)).position.y = 0.41;
  addSolid(wash, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.04, 0.06, 0.60, 1, 0.02)), creamMat)).position.y = 0.85;
  addSolid(wash, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.14, 0.16, 16)), creamMat)).position.set(-0.1, 0.94, 0.02);
  addSolid(wash, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.12, 0.28, 12)), creamMat)).position.set(0.26, 1.02, -0.04);
  const towel = addSolid(wash, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.06, 0.42, 0.34, 1, 0.01)), creamMat));
  towel.position.set(0.54, 0.62, 0);

  // 6. Nightstand + brass oil lamp + medicine bottle
  const stand = new THREE.Group();
  stand.position.set(1.15, 0, -2.35);
  z.add(stand);
  addSolid(stand, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.58, 0.72, 0.52, 2, 0.03)), woodMat)).position.y = 0.36;
  addSolid(stand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.12, 0.18, 12)), brassMat)).position.set(0, 0.81, 0);
  const lampShade = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.18, 0.22, 14)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffe49a, toneMapped: false }))
  );
  lampShade.position.set(0, 1.0, 0);
  stand.add(lampShade);
  const medBottle = addSolid(stand, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 8)), gloss({ base: '#2c7854' })));
  medBottle.position.set(-0.16, 0.81, 0.12);

  // 7. Braided oval rug
  const rug = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.55, 1.55, 0.02, 24)),
    gloss({ base: '#a84234', roughness: 0.75 })
  );
  rug.scale.set(1.25, 1, 0.82);
  rug.position.set(0.2, 0.01, 0.55);
  rug.receiveShadow = true;
  z.add(rug);

  // 8. Wooden side chair & chest of drawers & wooden trunk
  const chair = new THREE.Group();
  chair.position.set(2.05, 0, -0.8);
  chair.rotation.y = -0.45;
  z.add(chair);
  addSolid(chair, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.52, 0.07, 0.50, 1, 0.01)), woodMat)).position.y = 0.48;
  addSolid(chair, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.52, 0.56, 0.07, 1, 0.01)), woodMat)).position.set(0, 0.78, -0.22);
  for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
    addSolid(chair, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.025, 0.48, 6)), woodMat)).position.set(lx, 0.24, lz);
  }

  const wardrobe = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.85, 2.15, 1.35, 2, 0.04)), woodMat));
  wardrobe.position.set(-3.45, 1.075, 0.45);
  const trunk = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.95, 0.52, 0.62, 2, 0.04)), woodMat));
  trunk.position.set(2.8, 0.26, 1.35);

  // Warm interior light
  const roomLight = new THREE.PointLight(0xffe0ad, 14, 15, 1.1);
  roomLight.position.set(0.8, 3.0, 0.5);
  z.add(roomLight);

  anchors['bedroom.bed'] = [ZONE_BEDROOM[0] - 0.3, 0.35, -1.0];
  anchors['bedroom.side'] = [ZONE_BEDROOM[0] + 1.45, 0, -0.4];
}

function buildHarbourZone(group, anchors, sharedWaves, trackGeo, trackMat, updaters) {
  const z = new THREE.Group();
  z.position.set(...ZONE_HARBOUR);
  group.add(z);

  buildSeaZoneEnv(z, 'harbour', { waterY: -1.2, mode: 'day' }, sharedWaves, trackGeo, trackMat, updaters);

  const stoneMat = trackMat(new THREE.MeshPhysicalMaterial({ map: makeStoneQuayTex(trackMat), roughness: 0.48, clearcoat: 0.35 }));
  const copingMat = gloss({ base: '#d6cebc', roughness: 0.4 });
  const ironMat = gloss({ base: '#252a30', metal: 0.5, roughness: 0.36 });
  const woodMat = gloss({ base: '#9e6232', roughness: 0.45, clearcoat: 0.4 });
  const ropeMat = gloss({ base: '#d8b474', roughness: 0.65 });
  const craneMat = gloss({ base: '#34495e', roughness: 0.38, clearcoat: 0.5 });

  // Stone quay deck (y = 0, z in [-1.5..14])
  const quay = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(36, 1.8, 15.5, 2, 0.08)), stoneMat), false, true);
  quay.position.set(0, -0.9, 6.25);
  const coping = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(36.2, 0.22, 0.95, 1, 0.03)), copingMat));
  coping.position.set(0, -0.05, -1.1);

  // Mooring bollards + coiled ropes + perched gulls
  const gullMat = gloss({ base: '#f7f8fa', roughness: 0.45 });
  const beakMat = gloss({ base: '#f2b638', roughness: 0.4 });
  for (const bx of [-9, -4.5, 0, 4.5, 9]) {
    const bol = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.20, 0.55, 10)), ironMat));
    bol.position.set(bx, 0.28, -0.8);
    const coil = addSolid(z, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.06, 8, 16)), ropeMat));
    coil.rotation.x = Math.PI / 2;
    coil.position.set(bx + 0.6, 0.06, -0.4);
    if (bx !== 0) {
      const gg = new THREE.Group();
      gg.position.set(bx, 0.64, -0.8);
      const gb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), gullMat);
      gb.scale.set(0.85, 0.9, 1.3);
      const gk = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.03, 0.1, 6)), beakMat);
      gk.rotation.x = Math.PI / 2;
      gk.position.set(0, 0.02, 0.15);
      gg.add(gb, gk);
      z.add(gg);
    }
  }

  // Harbour cranes
  for (const [cx, cz, yaw] of [[-7.2, 1.2, 0.35], [7.8, 1.6, -0.45]]) {
    const cr = new THREE.Group();
    cr.position.set(cx, 0, cz);
    cr.rotation.y = yaw;
    addSolid(cr, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.4, 1.2, 1.4, 2, 0.04)), craneMat)).position.y = 0.6;
    addSolid(cr, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.42, 4.4, 0.42, 1, 0.02)), craneMat)).position.y = 3.2;
    const jib = addSolid(cr, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.28, 4.8, 0.28, 1, 0.02)), craneMat));
    jib.position.set(0.6, 5.8, -1.5);
    jib.rotation.x = -0.68;
    z.add(cr);
  }

  // Crates, barrels & steamer trunks
  const crateGeo = trackGeo(new RoundedBoxGeometry(0.82, 0.72, 0.82, 2, 0.04));
  for (const [cx, cy, cz] of [[-3.8, 0.36, 1.4], [-2.9, 0.36, 1.5], [-3.35, 1.08, 1.45], [3.6, 0.36, 1.8], [4.5, 0.36, 1.4]]) {
    addSolid(z, new THREE.Mesh(crateGeo, woodMat)).position.set(cx, cy, cz);
  }
  for (const [bx, bz] of [[-5.0, 2.2], [-4.5, 2.6], [4.9, 2.2]]) {
    addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.26, 0.78, 12)), gloss({ base: '#824c28' }))).position.set(bx, 0.39, bz);
  }

  // Customs shed with SOUTHAMPTON sign on right rear
  const shed = new THREE.Group();
  shed.position.set(11.5, 0, 7.5);
  shed.rotation.y = -0.5;
  z.add(shed);
  addSolid(shed, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(8.5, 4.2, 4.0, 2, 0.05)), gloss({ base: '#a65038' }))).position.y = 2.1;
  const sTex = makeSignTexture({
    width: 640,
    height: 140,
    bg: '#f2e6c8',
    border: '#2c2218',
    borderWidth: 10,
    lines: [{ text: 'SOUTHAMPTON', px: 64, y: 72, color: '#1e2430' }],
  });
  trackMat(sTex);
  const sSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.8, 0.84)), trackMat(new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.5 })));
  sSign.position.set(0, 3.3, -2.04);
  sSign.rotation.y = Math.PI;
  shed.add(sSign);

  // Moored liner alongside the quay
  const moored = buildOceanLiner('olympic', trackGeo, trackMat, updaters, 'harbour:moored');
  moored.root.position.set(1.5, -1.2, -5.8);
  moored.wake.visible = false;
  z.add(moored.root);

  // Gangway from quay to moored liner
  const gangway = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.1, 0.12, 3.6, 1, 0.02)), woodMat));
  gangway.position.set(-1.6, 0.80, -2.4);
  gangway.rotation.x = 0.52;

  anchors['harbour.quay'] = [ZONE_HARBOUR[0], 0, 1.8];
}

function buildOpenZone(group, anchors, opts, sharedWaves, trackGeo, trackMat, updaters) {
  const z = new THREE.Group();
  z.position.set(...ZONE_OPEN);
  group.add(z);

  buildSeaZoneEnv(z, 'open', { waterY: 0, mode: 'day', foamCount: 44 }, sharedWaves, trackGeo, trackMat, updaters);

  // Variant selection via setOpts.variant (plus fallback olympic/titanic/britannic props)
  const defaultVariant = opts.variant || opts.liner?.variant || 'olympic';

  function makeLinerProp(variantName, seedId) {
    const liner = buildOceanLiner(variantName, trackGeo, trackMat, updaters, seedId);
    z.add(liner.root);

    liner.root.userData.applyAnim = (list, tRel = 0) => {
      const raw = sortAnims(list);
      if (isHidden(raw)) {
        liner.root.visible = false;
        return;
      }
      liner.root.visible = true;

      const s = lastAnim(raw, 'sail', tRel) || firstAnim(raw, 'sail');
      let lx = 0;
      let lz = -4.0;
      let yaw = 0;
      if (s) {
        const dur = Math.max(0.05, s.dur ?? 2.0);
        const u = clamp((tRel - (s.t ?? 0)) / dur, 0, 1);
        const from = resolvePos(s.from, anchors, [ZONE_OPEN[0] - 8, 0, -4.0]);
        const to = resolvePos(s.to, anchors, [ZONE_OPEN[0] + 6, 0, -4.0]);
        lx = lerp(from[0], to[0], u) - ZONE_OPEN[0];
        lz = lerp(from[2], to[2], u);
        if (Math.hypot(to[0] - from[0], to[2] - from[2]) > 0.01) {
          yaw = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
        }
        liner.wake.visible = u > 0 && u < 1;
      } else {
        liner.wake.visible = false;
      }

      const lst = lastAnim(raw, 'list', tRel);
      let sinkY = 0;
      let bowPitch = 0;
      let heelRoll = 0;
      if (lst) {
        const dur = Math.max(0.05, lst.dur ?? 2.0);
        const k = ease.inOutSine(clamp((tRel - (lst.t ?? 0)) / dur, 0, 1));
        sinkY = -3.4 * k;
        bowPitch = -0.28 * k; // tilts bow-down (+X goes down)
        heelRoll = 0.14 * k;
      }

      const waveHeave = 0.08 * Math.sin(tRel * 1.9);
      liner.root.position.set(lx, sinkY + waveHeave, lz);
      liner.root.rotation.set(heelRoll + 0.02 * Math.sin(tRel * 1.5), yaw, bowPitch + 0.015 * Math.cos(tRel * 1.3));
    };

    return liner.root;
  }

  const linerProp = makeLinerProp(defaultVariant, `open:liner:${defaultVariant}`);
  const olympicProp = makeLinerProp('olympic', 'open:olympic');
  const titanicProp = makeLinerProp('titanic', 'open:titanic');
  const britannicProp = makeLinerProp('britannic', 'open:britannic');
  olympicProp.visible = false;
  titanicProp.visible = false;
  britannicProp.visible = false;

  // Warship (HMS Hawke)
  const warship = buildWarship(trackGeo);
  warship.root.visible = false;
  z.add(warship.root);
  warship.root.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    const s = lastAnim(raw, 'sail', tRel) || firstAnim(raw, 'sail');
    if (isHidden(raw) || !s) {
      warship.root.visible = false;
      return;
    }
    warship.root.visible = true;
    const dur = Math.max(0.05, s.dur ?? 2.0);
    const u = clamp((tRel - (s.t ?? 0)) / dur, 0, 1);
    const from = resolvePos(s.from, anchors, [ZONE_OPEN[0] + 18, 0, -2.5]);
    const to = resolvePos(s.to, anchors, [ZONE_OPEN[0] + 10, 0, -2.5]);
    const wx = lerp(from[0], to[0], u) - ZONE_OPEN[0];
    const wz = lerp(from[2], to[2], u);
    const yaw = Math.hypot(to[0] - from[0], to[2] - from[2]) > 0.01
      ? Math.atan2(-(to[2] - from[2]), to[0] - from[0])
      : Math.PI;
    warship.root.position.set(wx, 0.07 * Math.sin(tRel * 2.2 + 1.1), wz);
    warship.root.rotation.set(0.025 * Math.sin(tRel * 1.8), yaw, 0.02 * Math.cos(tRel * 1.5));
  };

  // Spiky sea mine + blast FX (water column, orange flash, debris)
  const mineGroup = new THREE.Group();
  z.add(mineGroup);

  const mineBody = new THREE.Group();
  mineGroup.add(mineBody);
  const mineMat = gloss({ base: '#1e232a', metal: 0.45, roughness: 0.38 });
  addSolid(mineBody, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.56, 16, 12)), mineMat));
  const spikeGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.28, 8));
  for (const dir of [
    [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
    [0.7, 0.7, 0], [-0.7, 0.7, 0], [0.7, 0, 0.7], [-0.7, 0, 0.7], [0.7, 0, -0.7], [-0.7, 0, -0.7],
  ]) {
    const v = new THREE.Vector3(...dir).normalize();
    const sp = addSolid(mineBody, new THREE.Mesh(spikeGeo, mineMat));
    sp.position.copy(v).multiplyScalar(0.62);
    sp.quaternion.setFromUnitVectors(UP, v);
  }

  const blastGroup = new THREE.Group();
  blastGroup.visible = false;
  z.add(blastGroup);
  const plumeMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, roughness: 0.25, clearcoat: 0.8, transparent: true, opacity: 0.92 }));
  const plumeCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.85, 1.35, 6.5, 16)), plumeMat);
  plumeCol.position.y = 3.2;
  const flashMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff8a24, transparent: true, opacity: 0.95, toneMapped: false }));
  const flashBall = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(1.6, 1)), flashMat);
  flashBall.position.y = 0.8;
  const blastLight = new THREE.PointLight(0xff8e2b, 0, 22, 1.2);
  blastLight.position.y = 1.6;

  const debCount = 36;
  const debMesh = new THREE.InstancedMesh(trackGeo(new THREE.DodecahedronGeometry(0.22, 0)), plumeMat, debCount);
  debMesh.frustumCulled = false;
  const dr = rng('liner:mineBlast');
  const debParts = Array.from({ length: debCount }, () => ({
    a: dr() * Math.PI * 2,
    sp: 2.5 + dr() * 4.5,
    vy: 6.5 + dr() * 6.5,
    s: 0.6 + dr() * 1.1,
  }));
  const dDummy = new THREE.Object3D();
  blastGroup.add(plumeCol, flashBall, blastLight, debMesh);

  mineGroup.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      mineGroup.visible = false;
      blastGroup.visible = false;
      return;
    }
    const bl = lastAnim(raw, 'blast', tRel) || firstAnim(raw, 'blast');
    const atWorld = resolvePos(bl?.at || bl?.pos, anchors, [ZONE_OPEN[0] + 6, 0.2, 0.5]);
    const mx = atWorld[0] - ZONE_OPEN[0];
    const mz = atWorld[2];

    if (!bl || tRel < (bl.t ?? 0)) {
      mineGroup.visible = true;
      mineGroup.position.set(mx, 0.15 + 0.12 * Math.sin(tRel * 2.6), mz);
      mineGroup.rotation.set(0.08 * Math.sin(tRel * 2.0), tRel * 0.4, 0.08 * Math.cos(tRel * 1.8));
      blastGroup.visible = false;
      return;
    }

    const dt = tRel - (bl.t ?? 0);
    mineGroup.visible = false;
    blastGroup.visible = dt < 1.8;
    if (!blastGroup.visible) return;

    blastGroup.position.set(mx, 0, mz);
    const upK = ease.outExpo(clamp(dt / 0.28, 0, 1));
    const fadeK = clamp(1 - (dt - 0.5) / 1.2, 0, 1);
    plumeCol.scale.set(0.8 + dt * 0.6, Math.max(0.05, upK * fadeK), 0.8 + dt * 0.6);
    plumeCol.position.y = 3.2 * upK * fadeK;
    plumeMat.opacity = 0.92 * fadeK;

    const flashK = clamp(1 - dt / 0.35, 0, 1);
    flashBall.visible = flashK > 0.02;
    flashBall.scale.setScalar(0.5 + (1 - flashK) * 1.8);
    flashMat.opacity = flashK;
    blastLight.intensity = 24 * flashK;

    for (let i = 0; i < debCount; i++) {
      const dp = debParts[i];
      const py = Math.max(0, dp.vy * dt - 4.9 * dt * dt);
      dDummy.position.set(Math.cos(dp.a) * dp.sp * dt, py, Math.sin(dp.a) * dp.sp * dt);
      dDummy.scale.setScalar(dp.s * fadeK);
      dDummy.updateMatrix();
      debMesh.setMatrixAt(i, dDummy.matrix);
    }
    debMesh.instanceMatrix.needsUpdate = true;
  };

  // Collision crunch puff + metal sparks (`bump`)
  const bumpGroup = new THREE.Group();
  bumpGroup.visible = false;
  group.add(bumpGroup);
  const puffMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf6f8fc, roughness: 0.4, transparent: true, opacity: 0.9 }));
  const puffSpheres = Array.from({ length: 8 }, (_, i) => {
    const m = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.65, 1)), puffMat);
    const a = (i / 8) * Math.PI * 2;
    m.userData = { a, r: 0.65 + (i % 2) * 0.45 };
    bumpGroup.add(m);
    return m;
  });
  const spkCount = 26;
  const spkGeo = trackGeo(new THREE.OctahedronGeometry(0.14, 0));
  const spkMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffd24a, toneMapped: false }));
  const spkMesh = new THREE.InstancedMesh(spkGeo, spkMat, spkCount);
  spkMesh.frustumCulled = false;
  bumpGroup.add(spkMesh);
  const br = rng('liner:bump');
  const spkParts = Array.from({ length: spkCount }, () => ({
    a: br() * Math.PI * 2,
    sp: 3.5 + br() * 5.0,
    vy: 2.5 + br() * 4.5,
    s: 0.6 + br() * 0.9,
  }));
  const bDummy = new THREE.Object3D();

  bumpGroup.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      bumpGroup.visible = false;
      return;
    }
    const b = raw.filter((a) => a.do !== 'hidden' && (a.t ?? 0) <= tRel + 1e-6).pop();
    if (!b) {
      bumpGroup.visible = false;
      return;
    }
    const dt = tRel - (b.t ?? 0);
    if (dt < 0 || dt > 1.3) {
      bumpGroup.visible = false;
      return;
    }
    bumpGroup.visible = true;
    const at = resolvePos(b.at || b.pos, anchors, [ZONE_OPEN[0] + 6, 0.8, -2.5]);
    bumpGroup.position.set(at[0], at[1], at[2]);

    const exp = ease.outCubic(clamp(dt / 0.45, 0, 1));
    const fade = clamp(1 - (dt - 0.35) / 0.85, 0, 1);
    puffMat.opacity = 0.9 * fade;
    puffSpheres.forEach((m, idx) => {
      const r = m.userData.r * (0.4 + exp * 1.4);
      m.position.set(Math.cos(m.userData.a) * r, 0.35 * exp + (idx % 3) * 0.22, Math.sin(m.userData.a) * r);
      m.scale.setScalar(Math.max(0.05, (0.6 + exp * 0.9) * fade));
    });
    for (let i = 0; i < spkCount; i++) {
      const sp = spkParts[i];
      bDummy.position.set(Math.cos(sp.a) * sp.sp * dt, Math.max(-0.5, sp.vy * dt - 4.9 * dt * dt), Math.sin(sp.a) * sp.sp * dt);
      bDummy.rotation.set(dt * 10, dt * 8, i);
      bDummy.scale.setScalar(Math.max(0.01, sp.s * fade));
      bDummy.updateMatrix();
      spkMesh.setMatrixAt(i, bDummy.matrix);
    }
    spkMesh.instanceMatrix.needsUpdate = true;
  };

  return { linerProp, olympicProp, titanicProp, britannicProp, warshipProp: warship.root, mineProp: mineGroup, bumpProp: bumpGroup };
}

function buildBoatdeckZone(group, anchors, sharedWaves, trackGeo, trackMat, updaters) {
  const z = new THREE.Group();
  z.position.set(...ZONE_BOATDECK);
  group.add(z);

  buildSeaZoneEnv(z, 'boatdeck', { waterY: -4.5, mode: 'night', foamCount: 28 }, sharedWaves, trackGeo, trackMat, updaters);

  const deckTex = makePlankTex('liner:boatdeck', '#b5844c', 'rgba(38,22,10,0.45)', 6, 4, trackMat);
  const deckMat = trackMat(new THREE.MeshPhysicalMaterial({ map: deckTex, roughness: 0.38, clearcoat: 0.5 }));
  const whiteMat = gloss({ base: '#f4f1e8', roughness: 0.32, clearcoat: 0.7 });
  const buffMat = gloss({ base: '#d99c52', roughness: 0.35, clearcoat: 0.6 });
  const ironMat = gloss({ base: '#252a32', metal: 0.4, roughness: 0.35 });
  const lampGlow = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe49a, toneMapped: false }));

  // Planked boat deck (z in [-2.2, 8.5], y = 0)
  const deck = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(28, 0.5, 11.2, 1, 0.04)), deckMat), false, true);
  deck.position.set(0, -0.25, 3.4);

  // White railing along edge (z = -2.1)
  const topRail = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(26, 0.07, 0.09, 1, 0.01)), whiteMat));
  topRail.position.set(0, 0.95, -2.1);
  const midRail = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(26, 0.05, 0.07, 1, 0.01)), whiteMat));
  midRail.position.set(0, 0.52, -2.1);
  for (let rx = -12; rx <= 12; rx += 1.6) {
    addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 0.96, 6)), whiteMat)).position.set(rx, 0.48, -2.1);
  }

  // Huge funnel base + deckhouse flank on left
  const funnelBase = addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.45, 1.55, 5.8, 20)), buffMat));
  funnelBase.position.set(-4.0, 2.9, -0.6);
  funnelBase.rotation.z = 0.12;
  const deckHouse = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.5, 2.6, 3.8, 2, 0.06)), whiteMat));
  deckHouse.position.set(-7.5, 1.3, 0.4);

  // Ventilator cowls, deck bench, lifebuoy, and glowing deck lamps
  for (const vx of [-2.2, 3.8]) {
    addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 1.25, 12)), whiteMat)).position.set(vx, 0.62, -1.2);
    const cowl = addSolid(z, new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.38, 12, 10)), gloss({ base: '#c43b2e' })));
    cowl.position.set(vx, 1.32, -1.2);
  }
  const bench = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.5, 0.48, 0.55, 1, 0.02)), gloss({ base: '#9e6232' })));
  bench.position.set(-1.8, 0.24, 0.2);
  const railBuoy = addSolid(z, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.26, 0.08, 8, 16)), gloss({ base: '#d9382c' })));
  railBuoy.position.set(-0.2, 0.58, -2.02);

  for (const lx of [-2.0, 3.6]) {
    addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 8)), ironMat)).position.set(lx, 1.3, -1.9);
    const globe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 12, 10)), lampGlow);
    globe.position.set(lx, 2.65, -1.9);
    z.add(globe);
  }

  // Hanging sister lifeboat on left davits
  for (const dx of [-3.6, -1.4]) {
    addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 2.5, 8)), whiteMat)).position.set(dx, 1.25, -2.0);
    const arm = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.14, 0.14, 1.1, 1, 0.02)), whiteMat));
    arm.position.set(dx, 2.45, -2.45);
    arm.rotation.x = 0.25;
  }
  const leftBoat = buildLifeboatMesh(null, trackGeo, trackMat);
  leftBoat.position.set(-2.5, 1.25, -2.6);
  z.add(leftBoat);

  // Davits & Prop `boat16` on right (x = +2.2, z = -2.6)
  for (const dx of [1.0, 3.4]) {
    addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 2.5, 8)), whiteMat)).position.set(dx, 1.25, -2.0);
    const arm = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.14, 0.14, 1.1, 1, 0.02)), whiteMat));
    arm.position.set(dx, 2.45, -2.45);
    arm.rotation.x = 0.25;
  }
  const boat16 = buildLifeboatMesh('16', trackGeo, trackMat);
  z.add(boat16);

  const ropeMat = gloss({ base: '#d8c298', roughness: 0.6 });
  const falls = [1.0, 3.4].map((fx) => {
    const r = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1, 6)), ropeMat);
    z.add(r);
    return { r, fx };
  });

  boat16.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      boat16.visible = false;
      falls.forEach((f) => { f.r.visible = false; });
      return;
    }
    boat16.visible = true;
    const lw = lastAnim(raw, 'lower', tRel);
    let y = 1.25;
    let swing = 0.02 * Math.sin(tRel * 1.8);
    if (lw) {
      const dur = Math.max(0.05, lw.dur ?? 1.5);
      const u = ease.inOutSine(clamp((tRel - (lw.t ?? 0)) / dur, 0, 1));
      y = lerp(1.25, -3.9, u);
      swing += 0.05 * Math.sin((tRel - (lw.t ?? 0)) * 3.5) * (1 - u * 0.5);
    }
    boat16.position.set(2.2, y, -2.6);
    boat16.rotation.set(swing, 0, 0.03 * Math.sin(tRel * 2.1));
    falls.forEach(({ r, fx }) => {
      r.visible = true;
      const topY = 2.45;
      const botY = y + 0.45;
      const len = Math.max(0.1, topY - botY);
      r.scale.set(1, len, 1);
      r.position.set(fx, (topY + botY) * 0.5, -2.6);
    });
  };

  anchors['boatdeck.rail'] = [ZONE_BOATDECK[0] - 1.5, 0, -1.2];
  anchors['boatdeck.boat'] = [ZONE_BOATDECK[0] + 0.6, 0, -0.8];
  return boat16;
}

function buildNightseaZone(group, sharedWaves, trackGeo, trackMat, updaters) {
  const z = new THREE.Group();
  z.position.set(...ZONE_NIGHTSEA);
  group.add(z);

  buildSeaZoneEnv(z, 'nightsea', { waterY: 0, mode: 'night', foamCount: 38 }, sharedWaves, trackGeo, trackMat, updaters);

  // Pale iceberg in background
  const iceMat = gloss({ base: '#cfe8fa', roughness: 0.25, clearcoat: 0.9 });
  const berg = new THREE.Group();
  berg.position.set(-5.8, -0.3, -22);
  z.add(berg);
  for (const [bx, by, bz, r, h] of [[0, 1.8, 0, 3.0, 4.2], [-2.2, 1.1, 1.0, 2.0, 2.8], [2.1, 1.3, -0.5, 2.2, 3.2]]) {
    const cone = addSolid(berg, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(r, h, 6)), iceMat));
    cone.position.set(bx, by, bz);
  }

  // Stern of sinking liner far off with glowing lights
  const sinkStern = new THREE.Group();
  sinkStern.position.set(5.4, -0.4, -24.5);
  sinkStern.rotation.set(0.12, -0.35, 0.42);
  z.add(sinkStern);
  addSolid(sinkStern, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(12, 3.2, 3.6, 2, 0.2)), gloss({ base: '#1a202a' }))).position.y = 0.8;
  addSolid(sinkStern, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(8, 1.2, 2.8, 2, 0.08)), gloss({ base: '#dce2ec' }))).position.set(1, 2.8, 0);
  const sternFunnel = addSolid(sinkStern, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.62, 2.8, 12)), gloss({ base: '#cfa05e' })));
  sternFunnel.position.set(-1.5, 4.2, 0);
  const glowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe492, toneMapped: false }));
  for (let i = -4; i <= 4; i++) {
    const win = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.16, 8)), glowMat);
    win.position.set(i * 1.1, 1.35, 1.84);
    sinkStern.add(win);
  }

  // Floating ice chunks & wooden debris in midground
  const woodMat = gloss({ base: '#7d4d2a', roughness: 0.45 });
  for (const [dx, dz] of [[-5.5, -5.5], [5.8, -6.5], [-4.2, 3.2], [4.6, 2.8]]) {
    const chunk = addSolid(z, new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.38, 0)), iceMat));
    chunk.position.set(dx, 0.05, dz);
    chunk.scale.set(1.4, 0.45, 1.1);
  }
  for (const [px, pz, ry] of [[-6.2, -2.0, 0.4], [6.5, -3.2, -0.5]]) {
    const plank = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.4, 0.08, 0.28, 1, 0.01)), woodMat));
    plank.position.set(px, 0.04, pz);
    plank.rotation.y = ry;
  }

  // Prop `lifeboat` (4 seats: seat.1..4 + seat.pilot)
  const lifeboat = buildLifeboatMesh('16', trackGeo, trackMat);
  const bowLantern = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.13, 10, 8)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffdf88, toneMapped: false }))
  );
  bowLantern.position.set(1.75, 0.85, 0);
  const boatFill = new THREE.PointLight(0xffdca8, 10, 10, 1.2);
  boatFill.position.set(0, 1.6, 1.8);
  lifeboat.add(bowLantern, boatFill);
  z.add(lifeboat);

  lifeboat.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      lifeboat.visible = false;
      return;
    }
    lifeboat.visible = true;
    const b = lastAnim(raw, 'bob', tRel);
    const amp = b ? (b.height ?? 1.0) : 0.7;
    lifeboat.position.set(0, 0.07 * amp * Math.sin(tRel * 2.1), 0);
    lifeboat.rotation.set(0.04 * amp * Math.sin(tRel * 1.7), 0, 0.03 * amp * Math.cos(tRel * 1.5));
  };

  return lifeboat;
}

function buildRescueZone(group, anchors, sharedWaves, trackGeo, trackMat, updaters) {
  const z = new THREE.Group();
  z.position.set(...ZONE_RESCUE);
  group.add(z);

  buildSeaZoneEnv(z, 'rescue', { waterY: -4.5, mode: 'dawn', foamCount: 28 }, sharedWaves, trackGeo, trackMat, updaters);

  const deckTex = makePlankTex('liner:rescue', '#a87846', 'rgba(35,20,8,0.45)', 5, 4, trackMat);
  const deckMat = trackMat(new THREE.MeshPhysicalMaterial({ map: deckTex, roughness: 0.4, clearcoat: 0.45 }));
  const whiteMat = gloss({ base: '#f2efe6', roughness: 0.34, clearcoat: 0.65 });
  const woolMat = gloss({ base: '#9e5842', roughness: 0.78, clearcoat: 0.05 });
  const woolAlt = gloss({ base: '#c99b56', roughness: 0.78, clearcoat: 0.05 });
  const corkWhite = gloss({ base: '#f5f2e8', roughness: 0.5 });
  const corkRed = gloss({ base: '#c9342c', roughness: 0.5 });

  const deck = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(24, 0.5, 11, 1, 0.04)), deckMat), false, true);
  deck.position.set(0, -0.25, 3.1);

  const rail = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(22, 0.08, 0.09, 1, 0.01)), whiteMat));
  rail.position.set(0, 0.96, -2.3);
  for (let rx = -10; rx <= 10; rx += 1.6) {
    addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 0.96, 6)), whiteMat)).position.set(rx, 0.48, -2.3);
  }

  // Pile of folded wool blankets
  for (let i = 0; i < 4; i++) {
    const bl = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.1, 0.16, 0.85, 2, 0.04)), i % 2 ? woolAlt : woolMat));
    bl.position.set(-3.2, 0.08 + i * 0.16, -0.8);
    bl.rotation.y = (i - 1.5) * 0.12;
  }

  // Pile of lifebelts
  const beltGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.11, 10, 18));
  for (let i = 0; i < 4; i++) {
    const lb = addSolid(z, new THREE.Mesh(beltGeo, i % 2 ? corkRed : corkWhite));
    lb.rotation.x = Math.PI / 2;
    lb.position.set(2.8 + (i % 2) * 0.15, 0.11 + i * 0.21, -1.1);
  }

  // Deckhouse wall, vent cowl, bench, steaming tea crate
  addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.5, 2.8, 3.6, 2, 0.05)), whiteMat)).position.set(-7.5, 1.4, -0.4);
  addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.5, 2.8, 3.6, 2, 0.05)), whiteMat)).position.set(7.5, 1.4, -0.4);
  addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.6, 0.48, 0.52, 1, 0.02)), gloss({ base: '#8c5a30' }))).position.set(1.6, 0.24, 0.4);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.56, 12)), gloss({ base: '#d9b44a', metal: 0.8 }))).position.set(-2.2, 0.28, -1.5);

  anchors['rescue.deck'] = [ZONE_RESCUE[0], 0, 0.5];
  anchors['rescue.rail'] = [ZONE_RESCUE[0] - 1.8, 0, -1.5];
}

function buildCabinZone(group, anchors, trackGeo, trackMat) {
  const z = new THREE.Group();
  z.position.set(...ZONE_CABIN);
  group.add(z);

  // Entire room tilts together via cabinPivot
  const cabinPivot = new THREE.Group();
  z.add(cabinPivot);

  const floorTex = makePlankTex('liner:cabinFloor', '#8f5d38', 'rgba(30,15,6,0.45)', 3, 3, trackMat);
  const floorMat = trackMat(new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: 0.36, clearcoat: 0.5 }));
  const wallMat = gloss({ base: '#f2ecdc', roughness: 0.48, clearcoat: 0.25 });
  const mahogMat = gloss({ base: '#6e3b24', roughness: 0.36, clearcoat: 0.55 });
  const brassMat = gloss({ base: '#e5b848', metal: 0.9, roughness: 0.22 });
  const whiteMat = gloss({ base: '#f7f5ee', roughness: 0.35 });
  const blanketMat = gloss({ base: '#a6362c', roughness: 0.65 });

  // Floor, ceiling, side walls, back wall (open +Z stage front)
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.0, 6.2)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0.8);
  floor.receiveShadow = true;
  cabinPivot.add(floor);

  const ceiling = addSolid(cabinPivot, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 0.16, 6.2)), wallMat), false, true);
  ceiling.position.set(0, 3.15, 0.8);

  for (const sx of [-1, 1]) {
    addSolid(cabinPivot, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 3.2, 6.2)), wallMat), false, true).position.set(sx * 2.45, 1.6, 0.8);
    addSolid(cabinPivot, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.95, 6.2)), mahogMat), false, true).position.set(sx * 2.43, 0.47, 0.8);
  }

  // Back wall (z = -2.2) with circular porthole cut-in illusion
  addSolid(cabinPivot, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 3.2, 0.18)), wallMat), false, true).position.set(0, 1.6, -2.2);
  addSolid(cabinPivot, new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 0.95, 0.22)), mahogMat), false, true).position.set(0, 0.47, -2.18);

  // Two-tier bunk bed on left
  const bunk = new THREE.Group();
  bunk.position.set(-1.62, 0, -0.7);
  cabinPivot.add(bunk);
  for (const [px, pz] of [[-0.55, -0.95], [0.55, -0.95], [-0.55, 0.95], [0.55, 0.95]]) {
    addSolid(bunk, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 2.1, 8)), mahogMat)).position.set(px, 1.05, pz);
  }
  for (const by of [0.46, 1.48]) {
    addSolid(bunk, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.15, 0.16, 1.95, 2, 0.04)), whiteMat)).position.set(0, by, 0);
    addSolid(bunk, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.18, 0.08, 1.25, 2, 0.03)), blanketMat)).position.set(0, by + 0.08, 0.28);
  }

  // Washstand with oval mirror & cup holding toothbrush (`cup`)
  const wash = new THREE.Group();
  wash.position.set(0.45, 0, -1.72);
  cabinPivot.add(wash);
  addSolid(wash, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.05, 0.84, 0.52, 2, 0.03)), mahogMat)).position.y = 0.42;
  addSolid(wash, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.12, 0.06, 0.56, 1, 0.02)), whiteMat)).position.y = 0.86;
  addSolid(wash, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.14, 0.14, 16)), whiteMat)).position.set(-0.18, 0.94, 0.02);

  const mirrorFrame = addSolid(cabinPivot, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.04, 8, 24)), brassMat));
  mirrorFrame.scale.set(0.85, 1.2, 1);
  mirrorFrame.position.set(0.35, 1.65, -2.06);
  const mirrorGlass = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.30, 20)), gloss({ base: '#9ec8e0', metal: 0.75, roughness: 0.1 }));
  mirrorGlass.scale.set(0.85, 1.2, 1);
  mirrorGlass.position.set(0.35, 1.65, -2.08);
  cabinPivot.add(mirrorGlass);

  // Prop `cup` (tumbler + bone-white toothbrush inside)
  const cupGroup = new THREE.Group();
  cupGroup.position.set(0.80, 0.89, -1.62);
  cabinPivot.add(cupGroup);
  const tumbler = addSolid(cupGroup, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.052, 0.15, 14)), whiteMat));
  tumbler.position.y = 0.075;
  const brushGroup = new THREE.Group();
  brushGroup.position.set(0.01, 0.13, 0);
  brushGroup.rotation.z = -0.22;
  cupGroup.add(brushGroup);
  const brushHandle = addSolid(brushGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.025, 0.24, 0.02, 1, 0.006)), gloss({ base: '#f4ebd4' })));
  brushHandle.position.y = 0.08;
  const bristles = addSolid(brushGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.04, 0.05, 0.022, 1, 0.004)), whiteMat));
  bristles.position.set(0.015, 0.19, 0);

  cupGroup.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      cupGroup.visible = false;
      return;
    }
    cupGroup.visible = true;
    const gr = lastAnim(raw, 'grab', tRel);
    brushGroup.visible = !gr;
  };

  // Porthole showing blue sea & sky
  const portGroup = new THREE.Group();
  portGroup.position.set(-0.75, 1.85, -2.06);
  cabinPivot.add(portGroup);
  portGroup.add(new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.36, 0.055, 10, 24)), brassMat));
  const portSky = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.34, 20)), trackMat(new THREE.MeshBasicMaterial({ color: 0x86c6f0 })));
  portSky.position.z = -0.02;
  const portSea = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.34, 20, Math.PI, Math.PI)), trackMat(new THREE.MeshBasicMaterial({ color: 0x1a7db0 })));
  portSea.position.z = -0.01;
  portGroup.add(portSky, portSea);

  // Hanging brass lamp swinging as a pure function of t
  const lampPivot = new THREE.Group();
  lampPivot.position.set(0.0, 3.05, -0.35);
  cabinPivot.add(lampPivot);
  addSolid(lampPivot, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 6)), brassMat)).position.y = -0.32;
  const lampShade = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.22, 0.20, 14)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffe6a0, toneMapped: false }))
  );
  lampShade.position.y = -0.68;
  lampPivot.add(lampShade);

  // Steamer trunk, cabin door, lifebelt, rug
  addSolid(cabinPivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.85, 0.48, 0.56, 2, 0.03)), mahogMat)).position.set(1.65, 0.24, -1.45);
  addSolid(cabinPivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.10, 2.15, 0.92, 1, 0.02)), mahogMat)).position.set(2.33, 1.075, 0.0);
  const belt = addSolid(cabinPivot, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.08, 8, 16)), gloss({ base: '#e84838' })));
  belt.rotation.y = Math.PI / 2;
  belt.position.set(2.30, 1.45, -1.05);
  const rug = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.6, 0.02, 2.2, 1, 0.01)), gloss({ base: '#44688c' }));
  rug.position.set(0.05, 0.01, -0.3);
  cabinPivot.add(rug);

  const cabLight = new THREE.PointLight(0xffe0ad, 14, 12, 1.1);
  cabLight.position.set(0, 2.5, 0.2);
  cabinPivot.add(cabLight);

  cabinPivot.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      cabinPivot.visible = false;
      return;
    }
    cabinPivot.visible = true;
    const tl = lastAnim(raw, 'tilt', tRel);
    let tiltAng = 0;
    if (tl) {
      const dur = Math.max(0.05, tl.dur ?? 1.4);
      const u = ease.inOutSine(clamp((tRel - (tl.t ?? 0)) / dur, 0, 1));
      tiltAng = 0.12 * u; // ~7 deg room list
    }
    cabinPivot.rotation.z = tiltAng;
    lampPivot.rotation.z = -tiltAng * 0.8 + 0.10 * Math.sin(tRel * 2.8);
  };

  anchors['cabin.wash'] = [ZONE_CABIN[0] - 0.15, 0, -0.7];
  anchors['cabin.door'] = [ZONE_CABIN[0] + 1.4, 0, 0.0];
  return { cabinProp: cabinPivot, cupProp: cupGroup };
}

function buildSternZone(group, anchors, sharedWaves, trackGeo, trackMat, updaters) {
  const z = new THREE.Group();
  z.position.set(...ZONE_STERN);
  group.add(z);

  buildSeaZoneEnv(z, 'stern', { waterY: 0, mode: 'day', foamCount: 40 }, sharedWaves, trackGeo, trackMat, updaters);

  const whiteMat = gloss({ base: '#f4f1e8', roughness: 0.3, clearcoat: 0.75 });
  const greenMat = gloss({ base: '#258c48', roughness: 0.34, clearcoat: 0.7 });
  const redMat = gloss({ base: '#cf2420', roughness: 0.32, clearcoat: 0.7 });
  const bronzeMat = gloss({ base: '#d49a3a', metal: 0.88, roughness: 0.22 });
  const darkMat = gloss({ base: '#232830', roughness: 0.45 });

  // Towering Britannic stern rising out of water (partially tilted stern-up)
  const sternHull = new THREE.Group();
  sternHull.position.set(-1.5, 0.2, -5.8);
  sternHull.rotation.set(0.08, 0.18, 0.14);
  z.add(sternHull);

  const sternLower = addSolid(sternHull, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.8, 2.2, 6.2, 18)), whiteMat));
  sternLower.scale.set(1.55, 1, 0.85);
  sternLower.position.y = 2.6;
  const greenStripe = addSolid(sternHull, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.86, 3.65, 0.72, 18)), greenMat));
  greenStripe.scale.set(1.55, 1, 0.85);
  greenStripe.position.y = 3.8;
  const crossH = addSolid(sternHull, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.75, 0.52, 0.2, 1, 0.02)), redMat));
  crossH.position.set(0.6, 3.8, 3.22);
  const crossV = addSolid(sternHull, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.52, 1.75, 0.2, 1, 0.02)), redMat));
  crossV.position.set(0.6, 3.8, 3.22);
  const poopDeck = addSolid(sternHull, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(10.5, 0.9, 5.2, 2, 0.08)), whiteMat));
  poopDeck.position.set(-0.5, 5.8, 0);
  const rudder = addSolid(sternHull, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.28, 2.6, 1.35, 1, 0.03)), darkMat));
  rudder.position.set(-1.2, 0.2, 2.5);

  // Prop `props`: two huge 3-blade bronze propellers, upper half out of water
  const propsGroup = new THREE.Group();
  z.add(propsGroup);

  const rotors = [];
  for (const px of [-3.4, 0.8]) {
    const mount = new THREE.Group();
    mount.position.set(px, 0.22, 4.4); // camera side (+z), was hidden behind the hull
    mount.rotation.y = 0.18;
    propsGroup.add(mount);

    const shaft = addSolid(mount, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 2.2, 12)), bronzeMat));
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = -1.0;

    const rotor = new THREE.Group();
    mount.add(rotor);
    addSolid(rotor, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.38, 0.95, 14)), bronzeMat)).rotation.x = Math.PI / 2;

    for (let b = 0; b < 3; b++) {
      const a = (b / 3) * Math.PI * 2;
      const bladePivot = new THREE.Group();
      bladePivot.rotation.z = a;
      const blade = addSolid(bladePivot, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.56, 1.65, 0.10, 2, 0.03)), bronzeMat));
      blade.position.y = 0.92;
      blade.rotation.y = 0.42;
      rotor.add(bladePivot);
    }
    rotors.push(rotor);
  }

  // Churning white foam around both propellers
  const churnCount = 48;
  const churnMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, roughness: 0.28, clearcoat: 0.6, transparent: true, opacity: 0.88 }));
  const churnMesh = new THREE.InstancedMesh(trackGeo(new THREE.SphereGeometry(0.36, 10, 8)), churnMat, churnCount);
  churnMesh.frustumCulled = false;
  propsGroup.add(churnMesh);
  const cr = rng('liner:churn');
  const churns = Array.from({ length: churnCount }, (_, idx) => ({
    cx: idx % 2 === 0 ? -3.4 : 0.8,
    a: cr() * Math.PI * 2,
    r: 0.8 + cr() * 1.9,
    ph: cr() * Math.PI * 2,
    s: 0.65 + cr() * 0.95,
  }));
  const cDummy = new THREE.Object3D();

  propsGroup.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      propsGroup.visible = false;
      return;
    }
    propsGroup.visible = true;
    const sp = lastAnim(raw, 'spin', tRel);
    const dt = sp ? Math.max(0, tRel - (sp.t ?? 0)) : 0;
    const rate = sp ? 14.0 : 0.8;
    const ang = tRel * rate;
    rotors[0].rotation.z = ang;
    rotors[1].rotation.z = -ang * 1.05 + 0.5;

    const surge = sp ? 1.0 + 0.35 * clamp(dt / 0.4, 0, 1) : 0.55;
    for (let i = 0; i < churnCount; i++) {
      const c = churns[i];
      const u = ((tRel * 2.4 + c.ph) % 1 + 1) % 1;
      const rad = c.r * surge * (0.65 + u * 0.7);
      cDummy.position.set(c.cx + Math.cos(c.a) * rad, 0.08 + Math.sin(u * Math.PI) * 0.65 * surge, 4.3 + Math.sin(c.a) * rad * 0.8);
      cDummy.scale.setScalar(0.4 * c.s * (0.5 + Math.sin(u * Math.PI) * 0.9) * surge); // smaller so the blades show
      cDummy.updateMatrix();
      churnMesh.setMatrixAt(i, cDummy.matrix);
    }
    churnMesh.instanceMatrix.needsUpdate = true;
  };

  // Prop `driftboat` (rides actors, moves via `drift` toward the propellers)
  const driftboat = buildLifeboatMesh('12', trackGeo, trackMat);
  z.add(driftboat);
  driftboat.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      driftboat.visible = false;
      return;
    }
    driftboat.visible = true;
    const dr = lastAnim(raw, 'drift', tRel) || firstAnim(raw, 'drift');
    let bx = 4.2;
    let bz = 2.6;
    if (dr) {
      const dur = Math.max(0.05, dr.dur ?? 2.0);
      const u = ease.inOutSine(clamp((tRel - (dr.t ?? 0)) / dur, 0, 1));
      const from = resolvePos(dr.from, anchors, [ZONE_STERN[0] + 5.5, 0, 2.8]);
      const to = resolvePos(dr.to, anchors, [ZONE_STERN[0] - 0.5, 0, -0.8]);
      bx = lerp(from[0], to[0], u) - ZONE_STERN[0];
      bz = lerp(from[2], to[2], u);
    }
    driftboat.position.set(bx, 0.08 * Math.sin(tRel * 2.3), bz);
    driftboat.rotation.set(0.04 * Math.sin(tRel * 1.9), -0.35, 0.03 * Math.cos(tRel * 1.7));
  };

  // Background lifeboats & floating oars/lifebuoy around stern
  for (const [lx, lz, yaw] of [[-5.8, 2.2, 0.45], [6.2, -1.2, -0.6]]) {
    const ob = buildLifeboatMesh(null, trackGeo, trackMat);
    ob.position.set(lx, 0, lz);
    ob.rotation.y = yaw;
    z.add(ob);
  }
  const farBuoy = addSolid(z, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.08, 8, 16)), redMat));
  farBuoy.rotation.x = Math.PI / 2;
  farBuoy.position.set(-2.2, 0.06, 2.4);
  const swimRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.45, 0.72, 24)), churnMat);
  swimRing.rotation.x = -Math.PI / 2;
  swimRing.position.set(3.8, 0.04, 3.2);
  z.add(swimRing);

  anchors['stern.water'] = [ZONE_STERN[0] + 3.8, -0.75, 3.2];
  anchors['stern.boat'] = [ZONE_STERN[0] + 5.5, 0.25, 2.8];
  return { propsProp: propsGroup, driftboatProp: driftboat };
}

function buildUnderZone(group, anchors, trackGeo, trackMat, updaters) {
  const z = new THREE.Group();
  z.position.set(...ZONE_UNDER);
  group.add(z);

  // Underwater dome (blue-green depth gradient)
  const domeMat = trackMat(new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(0x289bb8) },
      uBot: { value: new THREE.Color(0x093445) },
    },
    vertexShader: `
      varying vec3 vLocal;
      void main() {
        vLocal = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uBot;
      varying vec3 vLocal;
      void main() {
        float h = clamp(normalize(vLocal).y * 0.5 + 0.5, 0.0, 1.0);
        gl_FragColor = vec4(mix(uBot, uTop, smoothstep(0.15, 0.85, h)), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  }));
  z.add(new THREE.Mesh(trackGeo(new THREE.SphereGeometry(39.2, 28, 16)), domeMat));

  // Overhead shimmering water surface at y = +3.8
  const surfGeo = trackGeo(new THREE.PlaneGeometry(60, 60, 32, 32));
  surfGeo.rotateX(Math.PI / 2);
  const surfMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x5ed0e8,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  }));
  const surfMesh = new THREE.Mesh(surfGeo, surfMat);
  surfMesh.position.y = 3.8;
  z.add(surfMesh);

  // Seabed below at y = -4.2 with scattered stones & sunken planks
  const bedMat = gloss({ base: '#154e5e', roughness: 0.75 });
  const seabed = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(36, 36)), bedMat);
  seabed.rotation.x = -Math.PI / 2;
  seabed.position.y = -4.2;
  z.add(seabed);

  const rockMat = gloss({ base: '#215866', roughness: 0.6 });
  const ur = rng('liner:under');
  for (let i = 0; i < 16; i++) {
    const r = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.45 + ur() * 0.7, 0)), rockMat);
    r.position.set((ur() - 0.5) * 18, -4.0, -3 - ur() * 14);
    z.add(r);
  }
  // Floating underwater planks & dark fish silhouettes for scene density
  const plankMat = gloss({ base: '#5e3c22', roughness: 0.55 });
  for (const [px, py, pz, rz] of [[-3.2, 1.4, -4.5, 0.28], [3.0, -1.6, -3.5, -0.22], [-2.0, -2.4, -2.5, 0.14]]) {
    const pl = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.4, 0.08, 0.28, 1, 0.01)), plankMat);
    pl.position.set(px, py, pz);
    pl.rotation.z = rz;
    z.add(pl);
  }
  const fishMat = gloss({ base: '#143c4c', roughness: 0.4 });
  for (const [fx, fy, fz] of [[-2.4, 0.6, -5.0], [2.6, 1.2, -6.0], [1.8, -0.8, -4.2], [-1.5, -1.4, -5.5]]) {
    const fish = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 8, 6)), fishMat);
    fish.scale.set(1.8, 0.7, 0.5);
    fish.position.set(fx, fy, fz);
    z.add(fish);
  }

  // God-ray light shafts slanting down from surface
  const rayMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x8ef0ff,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const rays = [];
  for (let i = 0; i < 7; i++) {
    const ray = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.95, 8.5, 14, 1, true)), rayMat);
    ray.position.set(-7.5 + i * 2.5, 0.2, -3.5 - (i % 3) * 2.5);
    ray.rotation.z = -0.22;
    z.add(ray);
    rays.push(ray);
  }

  // Rising underwater bubbles
  const bubCount = 65;
  const bubMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xcff8ff, transparent: true, opacity: 0.65 }));
  const bubMesh = new THREE.InstancedMesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 6)), bubMat, bubCount);
  bubMesh.frustumCulled = false;
  z.add(bubMesh);
  const bubs = Array.from({ length: bubCount }, () => ({
    x: (ur() - 0.5) * 16,
    z: -8 + ur() * 11,
    y0: ur() * 7.5,
    sp: 1.0 + ur() * 1.4,
    s: 0.5 + ur() * 1.1,
    ph: ur() * 6.28,
  }));
  const bDummy = new THREE.Object3D();
  updaters.push((t) => {
    for (let i = 0; i < bubCount; i++) {
      const b = bubs[i];
      const py = -3.8 + ((b.y0 + t * b.sp) % 7.5);
      bDummy.position.set(b.x + Math.sin(t * 3 + b.ph) * 0.14, py, b.z);
      bDummy.scale.setScalar(b.s);
      bDummy.updateMatrix();
      bubMesh.setMatrixAt(i, bDummy.matrix);
    }
    bubMesh.instanceMatrix.needsUpdate = true;
    rays.forEach((ry, idx) => { ry.rotation.y = Math.sin(t * 0.5 + idx) * 0.12; });
  });

  // Underwater fill light so submerged actors read clearly
  const underFill = new THREE.PointLight(0x88e8ff, 18, 28, 0.9);
  underFill.position.set(0, 2.2, 4.5);
  z.add(underFill);

  // Prop `keel`: dark riveted hull bottom + keel ridge passing overhead
  const keelGroup = new THREE.Group();
  z.add(keelGroup);
  const keelHullMat = gloss({ base: '#18242e', roughness: 0.35, clearcoat: 0.5 });
  const keelRidgeMat = gloss({ base: '#303b46', roughness: 0.4 });
  addSolid(keelGroup, new THREE.Mesh(makeHullGeometry(24, 4.6, 2.0, trackGeo), keelHullMat)).position.y = 0.3;
  addSolid(keelGroup, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(20, 0.52, 0.48, 1, 0.04)), keelRidgeMat)).position.y = 0.05;

  keelGroup.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      keelGroup.visible = false;
      return;
    }
    keelGroup.visible = true;
    const p = lastAnim(raw, 'pass', tRel) || firstAnim(raw, 'pass');
    let kx = 0;
    let ky = 2.6;
    if (p) {
      const dur = Math.max(0.05, p.dur ?? 2.0);
      const u = clamp((tRel - (p.t ?? 0)) / dur, 0, 1);
      const from = resolvePos(p.from, anchors, [ZONE_UNDER[0] - 14, 2.5, -1.2]);
      const to = resolvePos(p.to, anchors, [ZONE_UNDER[0] + 14, 2.5, -1.2]);
      kx = lerp(from[0], to[0], u) - ZONE_UNDER[0];
      ky = lerp(from[1], to[1], u);
    }
    keelGroup.position.set(kx, ky + 0.08 * Math.sin(tRel * 1.8), -1.2);
    keelGroup.rotation.z = -0.05;
  };

  anchors['under.float'] = [ZONE_UNDER[0], -0.5, 0];
  return keelGroup;
}

function buildMotorboatZone(group, anchors, sharedWaves, trackGeo, trackMat, updaters) {
  const z = new THREE.Group();
  z.position.set(...ZONE_MOTORBOAT);
  group.add(z);

  buildSeaZoneEnv(z, 'motorboat', { waterY: 0, mode: 'day', foamCount: 38 }, sharedWaves, trackGeo, trackMat, updaters);

  // Floating debris & distant lifeboat for scene density
  const woodMat = gloss({ base: '#8a542c', roughness: 0.45 });
  for (const [dx, dz] of [[-5.2, -3.5], [5.5, -5.0], [-4.0, 3.6], [4.2, 2.4]]) {
    addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(1.3, 0.09, 0.34, 1, 0.01)), woodMat)).position.set(dx, 0.03, dz);
  }
  const farBoat = buildLifeboatMesh(null, trackGeo, trackMat);
  farBoat.position.set(-9.5, 0, -10.5);
  farBoat.rotation.y = 0.4;
  z.add(farBoat);

  const swimRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.45, 0.72, 24)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.85, depthWrite: false }))
  );
  swimRing.rotation.x = -Math.PI / 2;
  swimRing.position.set(-2.2, 0.04, 1.4);
  z.add(swimRing);

  // Prop `launch` (motor launch with 3 ride seats + wake)
  const launch = new THREE.Group();
  z.add(launch);
  const creamHull = gloss({ base: '#f5f0e2', roughness: 0.25, clearcoat: 0.85 });
  const mahogDeck = gloss({ base: '#8c4924', roughness: 0.32, clearcoat: 0.75 });
  const brassMat = gloss({ base: '#e5b848', metal: 0.9, roughness: 0.2 });

  addSolid(launch, new THREE.Mesh(makeHullGeometry(5.2, 1.85, 0.76, trackGeo), creamHull)).position.y = -0.20;
  addSolid(launch, new THREE.Mesh(makeHullGeometry(4.8, 1.60, 0.10, trackGeo), mahogDeck)).position.y = 0.54;
  const screen = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.08, 0.46, 1.35, 1, 0.01)),
    trackMat(new THREE.MeshPhysicalMaterial({ color: 0xaadfff, transparent: true, opacity: 0.55, roughness: 0.1 }))
  );
  screen.position.set(0.9, 0.80, 0);
  screen.rotation.z = 0.25;
  launch.add(screen);
  const wheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.025, 8, 16)), brassMat);
  wheel.rotation.y = Math.PI / 2;
  wheel.position.set(0.5, 0.78, 0.32);
  launch.add(wheel);

  for (const [idx, sx] of [[1, -0.8], [2, 0.2], [3, 1.2]]) {
    const bench = addSolid(launch, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.36, 0.07, 1.4, 1, 0.01)), mahogDeck));
    bench.position.set(sx, 0.34, 0);
    const sObj = new THREE.Object3D();
    sObj.name = `seat.${idx}`;
    sObj.position.set(sx, 0.03, 0);
    launch.add(sObj);
    if (idx === 1) {
      const pilot = new THREE.Object3D();
      pilot.name = 'seat.pilot';
      pilot.position.set(sx, 0.03, 0);
      launch.add(pilot);
    }
  }

  const wake = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.9, 2.4, 8, 1, true)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xeef9ff, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }))
  );
  wake.rotation.z = -Math.PI / 2;
  wake.position.set(-3.2, 0.08, 0);
  launch.add(wake);

  launch.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      launch.visible = false;
      return;
    }
    launch.visible = true;
    const ar = lastAnim(raw, 'arrive', tRel) || firstAnim(raw, 'arrive');
    let lx = 0.6;
    let lz = 0.2;
    let yaw = Math.PI;
    if (ar) {
      const dur = Math.max(0.05, ar.dur ?? 1.8);
      const u = ease.outCubic(clamp((tRel - (ar.t ?? 0)) / dur, 0, 1));
      const from = resolvePos(ar.from, anchors, [ZONE_MOTORBOAT[0] + 12, 0, 1.2]);
      const to = resolvePos(ar.to, anchors, [ZONE_MOTORBOAT[0] + 0.6, 0, 0.2]);
      lx = lerp(from[0], to[0], u) - ZONE_MOTORBOAT[0];
      lz = lerp(from[2], to[2], u);
      yaw = Math.hypot(to[0] - from[0], to[2] - from[2]) > 0.01
        ? Math.atan2(-(to[2] - from[2]), to[0] - from[0])
        : Math.PI;
      wake.visible = u < 0.96;
    } else {
      wake.visible = false;
    }
    const b = lastAnim(raw, 'bob', tRel);
    const amp = b ? (b.height ?? 1.0) : 0.8;
    launch.position.set(lx, 0.08 * amp * Math.sin(tRel * 2.4), lz);
    launch.rotation.set(0.04 * amp * Math.sin(tRel * 2.0), yaw, 0.03 * amp * Math.cos(tRel * 1.8));
  };

  anchors['motorboat.water'] = [ZONE_MOTORBOAT[0] - 2.2, -0.75, 1.4];
  return launch;
}

function buildSunsetZone(group, anchors, sharedWaves, trackGeo, trackMat, updaters) {
  const z = new THREE.Group();
  z.position.set(...ZONE_SUNSET);
  group.add(z);

  buildSeaZoneEnv(z, 'sunset', { waterY: -4.5, mode: 'sunset', foamCount: 30 }, sharedWaves, trackGeo, trackMat, updaters);

  const deckTex = makePlankTex('liner:sunset', '#b88248', 'rgba(40,22,8,0.45)', 5, 4, trackMat);
  const deckMat = trackMat(new THREE.MeshPhysicalMaterial({ map: deckTex, roughness: 0.38, clearcoat: 0.55 }));
  const whiteMat = gloss({ base: '#f5f1e6', roughness: 0.32, clearcoat: 0.7 });
  const teakMat = gloss({ base: '#945628', roughness: 0.4, clearcoat: 0.5 });
  const stripeMat = gloss({ base: '#2c5488', roughness: 0.55 });
  const brassMat = gloss({ base: '#e5b848', metal: 0.9, roughness: 0.22 });

  const deck = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(24, 0.5, 11, 1, 0.04)), deckMat), false, true);
  deck.position.set(0, -0.25, 3.1);

  const rail = addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(22, 0.08, 0.09, 1, 0.01)), teakMat));
  rail.position.set(0, 0.96, -2.2);
  for (let rx = -10; rx <= 10; rx += 1.6) {
    addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 0.96, 6)), whiteMat)).position.set(rx, 0.48, -2.2);
  }

  // 3 Wooden deck chairs
  for (const cx of [-2.4, 1.4, 3.2]) {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, -0.4);
    ch.rotation.y = -0.18;
    addSolid(ch, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.68, 0.07, 1.15, 1, 0.01)), teakMat)).position.set(0, 0.36, 0);
    const back = addSolid(ch, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.68, 0.78, 0.07, 1, 0.01)), stripeMat));
    back.position.set(0, 0.68, 0.52);
    back.rotation.x = 0.32;
    z.add(ch);
  }

  // Side promenade columns, bulkhead lamps, small tea table, lifebuoy
  for (const dx of [-6.5, 6.5]) {
    addSolid(z, new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.2, 2.9, 3.4, 2, 0.05)), whiteMat)).position.set(dx, 1.45, -0.2);
    const lamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 10, 8)), trackMat(new THREE.MeshBasicMaterial({ color: 0xffe49a, toneMapped: false })));
    lamp.position.set(dx > 0 ? dx - 1.65 : dx + 1.65, 2.1, -0.2);
    z.add(lamp);
  }
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.24, 0.54, 12)), teakMat)).position.set(2.3, 0.27, -0.3);
  addSolid(z, new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.08, 8, 16)), gloss({ base: '#d9382c' }))).position.set(-3.4, 0.58, -2.12);
  const brassBell = addSolid(z, new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.24, 12)), brassMat));
  brassBell.position.set(-1.2, 1.12, -2.15);

  anchors['sunset.rail'] = [ZONE_SUNSET[0] - 1.2, 0, -1.3];
  anchors['sunset.chair'] = [ZONE_SUNSET[0] + 1.4, 0, -0.4];
}

// ============================================================================
// Global FX Props (`splash`, `bubbles`)
// ============================================================================

function buildGlobalFxProps(group, anchors, trackGeo, trackMat) {
  // Global `splash { t, at }`
  const splashGroup = new THREE.Group();
  splashGroup.visible = false;
  group.add(splashGroup);

  const spCount = 64;
  const spMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf6fbff, roughness: 0.2, clearcoat: 0.8, transparent: true, opacity: 0.9 }));
  const spMesh = new THREE.InstancedMesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 6)), spMat, spCount);
  spMesh.frustumCulled = false;
  const ringMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.75, depthWrite: false }));
  const spRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.4, 0.95, 24)), ringMat);
  spRing.rotation.x = -Math.PI / 2;
  splashGroup.add(spMesh, spRing);

  const sr = rng('liner:globalSplash');
  const spParts = Array.from({ length: spCount }, () => ({
    a: sr() * Math.PI * 2,
    sp: 2.0 + sr() * 4.5,
    vy: 4.5 + sr() * 5.0,
    s: 0.5 + sr() * 1.0,
    d: sr() * 0.15,
  }));
  const spDummy = new THREE.Object3D();

  splashGroup.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      splashGroup.visible = false;
      return;
    }
    const a = raw.filter((x) => x.do !== 'hidden' && (x.t ?? 0) <= tRel + 1e-6).pop();
    if (!a) {
      splashGroup.visible = false;
      return;
    }
    const dt = tRel - (a.t ?? 0);
    if (dt < 0 || dt > 1.6) {
      splashGroup.visible = false;
      return;
    }
    splashGroup.visible = true;
    const at = resolvePos(a.at || a.pos, anchors, [ZONE_OPEN[0], 0, 0]);
    splashGroup.position.set(at[0], at[1], at[2]);
    const fade = clamp(1 - (dt - 0.5) / 1.1, 0, 1);
    spMat.opacity = 0.9 * fade;
    ringMat.opacity = 0.75 * fade;
    spRing.scale.setScalar(1 + dt * 2.8);
    for (let i = 0; i < spCount; i++) {
      const p = spParts[i];
      const pt = Math.max(0, dt - p.d);
      const py = Math.max(0, p.vy * pt - 4.9 * pt * pt);
      spDummy.position.set(Math.cos(p.a) * p.sp * 0.6 * pt, py, Math.sin(p.a) * p.sp * 0.6 * pt);
      spDummy.scale.setScalar(p.s * (0.7 + pt * 0.4) * fade);
      spDummy.updateMatrix();
      spMesh.setMatrixAt(i, spDummy.matrix);
    }
    spMesh.instanceMatrix.needsUpdate = true;
  };

  // Global `bubbles { t, at }`
  const bubGroup = new THREE.Group();
  bubGroup.visible = false;
  group.add(bubGroup);
  const bCount = 56;
  const bMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xcff8ff, transparent: true, opacity: 0.7 }));
  const bMesh = new THREE.InstancedMesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), bMat, bCount);
  bMesh.frustumCulled = false;
  bubGroup.add(bMesh);
  const br = rng('liner:globalBubbles');
  const bParts = Array.from({ length: bCount }, () => ({
    ox: (br() - 0.5) * 1.8,
    oz: (br() - 0.5) * 1.8,
    sp: 1.6 + br() * 1.8,
    s: 0.45 + br() * 0.95,
    ph: br() * 6.28,
    d: br() * 0.35,
  }));
  const bDummy = new THREE.Object3D();

  bubGroup.userData.applyAnim = (list, tRel = 0) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) {
      bubGroup.visible = false;
      return;
    }
    const a = raw.filter((x) => x.do !== 'hidden' && (x.t ?? 0) <= tRel + 1e-6).pop();
    if (!a) {
      bubGroup.visible = false;
      return;
    }
    const dt = tRel - (a.t ?? 0);
    if (dt < 0 || dt > 2.4) {
      bubGroup.visible = false;
      return;
    }
    bubGroup.visible = true;
    const at = resolvePos(a.at || a.pos, anchors, [ZONE_UNDER[0], -1, 0]);
    bubGroup.position.set(at[0], at[1], at[2]);
    const fade = clamp(1 - (dt - 1.2) / 1.2, 0, 1);
    bMat.opacity = 0.7 * fade;
    for (let i = 0; i < bCount; i++) {
      const p = bParts[i];
      const pt = Math.max(0, dt - p.d);
      bDummy.position.set(p.ox + Math.sin(pt * 4 + p.ph) * 0.18, pt * p.sp, p.oz + Math.cos(pt * 3.5 + p.ph) * 0.18);
      bDummy.scale.setScalar(p.s * fade);
      bDummy.updateMatrix();
      bMesh.setMatrixAt(i, bDummy.matrix);
    }
    bMesh.instanceMatrix.needsUpdate = true;
  };

  return { splashProp: splashGroup, bubblesProp: bubGroup };
}

// ============================================================================
// Set Entry Point (`liner`)
// ============================================================================

export function buildLiner(opts = {}, ctx = {}) {
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };
  const updaters = [];
  const anchors = {};

  // Shared wave geometries (day/open vs calm night/deck)
  const dayWaves = { ...createSeaGeometry(0.13, trackGeo), amp: 0.13 };
  const nightWaves = { ...createSeaGeometry(0.08, trackGeo), amp: 0.08 };
  updaters.push((t) => {
    dayWaves.updateWave(t);
    nightWaves.updateWave(t);
  });

  buildBedroomZone(group, anchors, trackGeo, trackMat);
  buildHarbourZone(group, anchors, dayWaves, trackGeo, trackMat, updaters);
  const openProps = buildOpenZone(group, anchors, opts, dayWaves, trackGeo, trackMat, updaters);
  const boat16Prop = buildBoatdeckZone(group, anchors, nightWaves, trackGeo, trackMat, updaters);
  const lifeboatProp = buildNightseaZone(group, nightWaves, trackGeo, trackMat, updaters);
  buildRescueZone(group, anchors, nightWaves, trackGeo, trackMat, updaters);
  const cabinProps = buildCabinZone(group, anchors, trackGeo, trackMat);
  const sternProps = buildSternZone(group, anchors, dayWaves, trackGeo, trackMat, updaters);
  const keelProp = buildUnderZone(group, anchors, trackGeo, trackMat, updaters);
  const launchProp = buildMotorboatZone(group, anchors, dayWaves, trackGeo, trackMat, updaters);
  buildSunsetZone(group, anchors, nightWaves, trackGeo, trackMat, updaters);
  const fxProps = buildGlobalFxProps(group, anchors, trackGeo, trackMat);

  const props = {
    liner: openProps.linerProp,
    olympic: openProps.olympicProp,
    titanic: openProps.titanicProp,
    britannic: openProps.britannicProp,
    warship: openProps.warshipProp,
    mine: openProps.mineProp,
    bump: openProps.bumpProp,
    boat16: boat16Prop,
    lifeboat: lifeboatProp,
    cabin: cabinProps.cabinProp,
    cup: cabinProps.cupProp,
    props: sternProps.propsProp,
    driftboat: sternProps.driftboatProp,
    keel: keelProp,
    launch: launchProp,
    splash: fxProps.splashProp,
    bubbles: fxProps.bubblesProp,
  };

  function applyProps(propSpecs, tRel = 0, fps = 30) {
    const specs = propSpecs || [];
    const specIds = new Set(specs.map((s) => s.id));
    const hasNamedVariant = specIds.has('olympic') || specIds.has('titanic') || specIds.has('britannic');

    const animated = new Set();
    for (const ps of specs) {
      const target = props[ps.id];
      if (target?.userData?.applyAnim) {
        target.userData.applyAnim(ps.anim, tRel, fps);
        animated.add(ps.id);
      }
    }

    for (const [id, target] of Object.entries(props)) {
      if (animated.has(id)) continue;
      if (id === 'olympic' || id === 'titanic' || id === 'britannic') {
        target.visible = false;
      } else if (id === 'liner' && hasNamedVariant) {
        target.visible = false;
      } else {
        target.userData?.applyAnim?.([], tRel, fps);
      }
    }
  }

  function update(tSec, frame) {
    const t = (typeof frame === 'number' ? frame : Math.round(tSec * 30)) / 30;
    for (const u of updaters) u(t);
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
