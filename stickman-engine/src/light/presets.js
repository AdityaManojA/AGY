import * as THREE from 'three';
import { clamp, lerp } from '../core/time.js';
import { emitter } from '../fx/particles.js';

export const PRESET_NAMES = [
  'exterior-sunny',
  'canteen-spotlight',
  'day-interior-window',
  'outback-noon',
  'outback-dusk',
  'street-day',
  'street-dusk',
  'street-night',
  'bar-warm',
  'studio-warm',
  'greek-dusk',
  'golden-hour',
  'storm',
  'warm-day',
  'night-lanterns',
  'night-meadow',
  'fog-night',
  'fog-day',
  'dawn',
];

function createMoodSkyDome({ radius = 320, top, mid = null, horizon, sunDir = null, sunColor = null, stars = false }) {
  const skyGeo = new THREE.SphereGeometry(radius, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(top) },
      uMid: { value: new THREE.Color(mid ?? horizon) },
      uHasMid: { value: mid !== null ? 1.0 : 0.0 },
      uHorizon: { value: new THREE.Color(horizon) },
      uSunDir: { value: (sunDir ? sunDir.clone().normalize() : new THREE.Vector3(0, 1, 0)) },
      uSunColor: { value: new THREE.Color(sunColor ?? 0x000000) },
      uHasSun: { value: sunDir && sunColor ? 1.0 : 0.0 },
      uStars: { value: stars ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform float uHasMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uHasSun;
      uniform float uStars;
      varying vec3 vLocalPos;

      float starHash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 d = normalize(vLocalPos);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.52, h));
        if (uHasMid > 0.5) {
          vec3 low = mix(uHorizon, uMid, smoothstep(0.0, 0.20, h));
          col = mix(low, uTop, smoothstep(0.16, 0.58, h));
        }
        if (uHasSun > 0.5) {
          float sd = max(dot(d, uSunDir), 0.0);
          col += uSunColor * (pow(sd, 10.0) * 0.45 + pow(sd, 96.0) * 0.65);
        }
        if (uStars > 0.5 && h > 0.12) {
          float gridScale = 200.0;
          vec3 scaled = d * gridScale;
          vec3 cell = floor(scaled);
          float r = starHash(cell);
          float horizonFade = smoothstep(0.12, 0.50, h);
          float threshold = mix(0.9985, 0.9945, horizonFade);
          if (r > threshold) {
            vec3 p = fract(scaled);
            vec3 jitter = vec3(
              starHash(cell + vec3(1.3, 0.0, 0.0)),
              starHash(cell + vec3(0.0, 7.1, 0.0)),
              starHash(cell + vec3(0.0, 0.0, 13.7))
            ) * 0.54 + 0.23;
            float dist = length(p - jitter);
            float bRand = starHash(cell + vec3(3.1, 5.7, 9.2));
            float rStar = mix(0.11, 0.22, pow(bRand, 1.5));
            if (dist < rStar) {
              float core = pow(clamp(1.0 - dist / rStar, 0.0, 1.0), 1.4);
              float bright = 0.22 + 0.85 * pow(bRand, 2.2);
              vec3 starTint = mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.95, 0.84), starHash(cell + vec3(11.3, 2.9, 6.1)));
              col += starTint * core * bright * horizonFade;
            }
          }
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  // Render after set opaque geometry (incl. any set skyDome with depthWrite:false) so mood sky replaces day domes.
  skyMesh.renderOrder = 1;
  skyMesh.frustumCulled = false;
  return { skyMesh, skyGeo, skyMat };
}

function createDriftingFogSheets(colorHex, baseOpacity) {
  const distances = [5.2, 7.0, 9.2, 11.2];
  const geo = new THREE.PlaneGeometry(26, 30);
  const sheets = [];
  const mats = [];

  for (let i = 0; i < distances.length; i++) {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(colorHex) },
        uOpacity: { value: baseOpacity * (0.85 + i * 0.1) },
        uSpeed: { value: (i % 2 === 0 ? 1 : -1) * (0.018 + i * 0.004) },
        uPhase: { value: i * 1.73 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uSpeed;
        uniform float uPhase;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          vec2 p = vec2(vUv.x * 3.4 + uTime * uSpeed + uPhase, vUv.y * 2.2 + sin(uTime * 0.25 + uPhase) * 0.04);
          float n1 = noise(p);
          float n2 = noise(p * 2.1 - vec2(uTime * uSpeed * 0.6, 0.0));
          float wisp = 0.55 + 0.45 * (0.65 * n1 + 0.35 * n2);
          float heightFade = smoothstep(0.96, 0.30, vUv.y);
          float alpha = uOpacity * wisp * heightFade;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    sheets.push({ mesh, dist: distances[i] });
    mats.push(mat);
  }
  return { sheets, geo, mats };
}

function isLanternObject(obj) {
  if (!obj) return false;
  if (obj.userData && obj.userData._isPresetLanternLight) return false;
  if (obj.userData && obj.userData.lantern === true) return true;
  return typeof obj.name === 'string' && /^lantern/i.test(obj.name);
}

const _lanternBox = new THREE.Box3();
const _lanternPos = new THREE.Vector3();
const _lanternOrigin = new THREE.Vector3(0, 0, 0);

function collectLanternPositions(root, out) {
  if (!root || !root.visible) return;
  if (isLanternObject(root)) {
    if (root.isMesh && root.geometry?.attributes?.position) {
      if (!root.geometry.boundingBox) root.geometry.computeBoundingBox();
      _lanternBox.copy(root.geometry.boundingBox).applyMatrix4(root.matrixWorld);
      if (!_lanternBox.isEmpty()) _lanternBox.getCenter(_lanternPos);
      else root.getWorldPosition(_lanternPos);
    } else {
      root.getWorldPosition(_lanternPos);
    }
    out.push({
      pos: _lanternPos.clone(),
      color: root.userData?.lanternColor ?? 0xffa84c,
      intensity: typeof root.userData?.lanternIntensity === 'number' ? root.userData.lanternIntensity : 6.5,
      distance: typeof root.userData?.lanternDistance === 'number' ? root.userData.lanternDistance : 9.5,
    });
    return;
  }
  const children = root.children;
  for (let i = 0; i < children.length; i++) {
    collectLanternPositions(children[i], out);
  }
}

function createLampHaloTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;
  const grad = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.18, 'rgba(255, 255, 255, 0.55)');
  grad.addColorStop(0.50, 'rgba(255, 255, 255, 0.16)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function collectLampGlowTargets(root, out) {
  if (!root || !root.visible) return;
  if (root.userData && (root.userData._isPresetLanternLight || root.userData._isPresetLampHalo)) return;
  if (isLanternObject(root)) {
    if (root.isMesh && root.geometry?.attributes?.position) {
      if (!root.geometry.boundingBox) root.geometry.computeBoundingBox();
      _lanternBox.copy(root.geometry.boundingBox).applyMatrix4(root.matrixWorld);
      if (!_lanternBox.isEmpty()) _lanternBox.getCenter(_lanternPos);
      else root.getWorldPosition(_lanternPos);
    } else {
      root.getWorldPosition(_lanternPos);
    }
    out.push({
      pos: _lanternPos.clone(),
      color: root.userData?.lanternColor ?? 0xffa84c,
      isLantern: true,
    });
    return;
  }
  if (root.isMesh && !root.isInstancedMesh && root.geometry?.type === 'SphereGeometry') {
    if (!root.geometry.boundingSphere) root.geometry.computeBoundingSphere();
    const rad = root.geometry.boundingSphere?.radius ?? 1;
    const mat = root.material;
    const hasEmissive = Boolean(mat?.emissive && typeof mat.emissiveIntensity === 'number' && mat.emissiveIntensity >= 0.8);
    const isBrightBulb = Boolean(mat?.isMeshBasicMaterial && mat.toneMapped === false && mat.color && (mat.color.r > 0.75 || mat.color.g > 0.75));
    if (rad <= 0.45 && (hasEmissive || isBrightBulb)) {
      root.getWorldPosition(_lanternPos);
      out.push({
        pos: _lanternPos.clone(),
        color: hasEmissive ? mat.emissive.getHex() : mat.color.getHex(),
        isLantern: false,
      });
    }
  }
  const children = root.children;
  for (let i = 0; i < children.length; i++) {
    collectLampGlowTargets(children[i], out);
  }
}

function addMoodDirectional(scene, added, { color, intensity, dir, scalar = 48, shadowRange = 32, far = 135, radius = 3.0 }) {
  const light = new THREE.DirectionalLight(color, intensity);
  light.position.copy(dir).multiplyScalar(scalar);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.camera.left = -shadowRange;
  light.shadow.camera.right = shadowRange;
  light.shadow.camera.top = shadowRange;
  light.shadow.camera.bottom = -shadowRange;
  light.shadow.camera.near = 1;
  light.shadow.camera.far = far;
  light.shadow.bias = -0.0005;
  light.shadow.normalBias = 0.025;
  light.shadow.radius = radius;
  scene.add(light);
  added.push(light);
  return light;
}

function createGodRayShaderMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uFrame: { value: 0 },
      uColor: { value: new THREE.Color(0xfff1dc) },
      uOpacity: { value: 0.44 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uFrame;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float scroll = uFrame * 0.015;
        float n1 = noise(vec2(vUv.x * 7.0 + scroll, vUv.y * 3.0 - scroll * 0.5));
        float n2 = noise(vec2(vUv.x * 13.0 - scroll * 0.6, vUv.y * 5.0));
        float streaks = 0.72 + 0.28 * (0.65 * n1 + 0.35 * n2);
        float edgeFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        float lengthFade = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float alpha = uOpacity * streaks * edgeFade * lengthFade;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export function applyPreset(scene, name, opts = {}) {
  if (!PRESET_NAMES.includes(name)) {
    throw new Error(`src/light/presets.js: unknown lighting preset "${name}". Expected one of: ${PRESET_NAMES.join(', ')}`);
  }

  const added = [];
  const disposables = [];
  const updaters = [];
  const beforeRenderHooks = [];
  const hadOwnBeforeRender = Object.prototype.hasOwnProperty.call(scene, 'onBeforeRender');
  const prevOnBeforeRender = scene.onBeforeRender;
  const prevEnvIntensity = scene.environmentIntensity;
  let envIntensityChanged = false;
  let lastCamera = null;

  function setEnvIntensity(val) {
    if (typeof prevEnvIntensity === 'number') {
      scene.environmentIntensity = Math.min(prevEnvIntensity, val);
      envIntensityChanged = true;
    }
  }

  let keyLight = null;
  let hemiLight = null;
  let ambientLight = null;
  let rim = null;
  const keyDir = new THREE.Vector3();
  const ambientColor = new THREE.Color();
  let bloom = 0.35;
  let vignette = 0.28;
  const grade = {
    lift: [0, 0, 0],
    gamma: [1, 1, 1],
    gain: [1, 1, 1],
    saturation: 1.15,
    vignette: 0.28,
  };

  function registerSkyDome(skyCfg) {
    const { skyMesh, skyGeo, skyMat } = createMoodSkyDome(skyCfg);
    scene.add(skyMesh);
    added.push(skyMesh);
    disposables.push(skyGeo, skyMat);
    beforeRenderHooks.push((cam) => {
      if (cam) skyMesh.position.set(cam.position.x, 0, cam.position.z);
    });
    return skyMesh;
  }

  function registerFogSheets(colorHex, opacity) {
    const { sheets, geo, mats } = createDriftingFogSheets(colorHex, opacity);
    for (const s of sheets) {
      scene.add(s.mesh);
      added.push(s.mesh);
    }
    disposables.push(geo, ...mats);
    updaters.push((frame) => {
      const tSec = frame / 30;
      for (const m of mats) m.uniforms.uTime.value = tSec;
    });
    const _fwd = new THREE.Vector3();
    beforeRenderHooks.push((cam) => {
      if (!cam) return;
      _fwd.set(0, 0, -1).applyQuaternion(cam.quaternion);
      for (const s of sheets) {
        s.mesh.position.copy(cam.position).addScaledVector(_fwd, s.dist);
        s.mesh.quaternion.copy(cam.quaternion);
      }
    });
  }

  if (name === 'exterior-sunny') {
    keyDir.set(-0.5, 0.75, 0.45).normalize();
    keyLight = new THREE.DirectionalLight(0xffd296, 3.2);
    keyLight.position.copy(keyDir).multiplyScalar(28);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 65;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);
    added.push(keyLight);

    hemiLight = new THREE.HemisphereLight(0xb8d4f0, 0xd98a4a, 0.65);
    scene.add(hemiLight);
    added.push(hemiLight);

    // Gradient sky dome (#9cc8ea zenith -> #d9ebf5 horizon) matching distance fog
    const skyGeo = new THREE.SphereGeometry(140, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0x9cc8ea) },
        uHorizon: { value: new THREE.Color(0xd9ebf5) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.42, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);
    added.push(skyMesh);
    disposables.push(skyGeo, skyMat);

    ambientColor.set(0xb8d4f0);
    scene.background = new THREE.Color(0xd9ebf5);
    scene.fog = new THREE.Fog(0xd9ebf5, 22, 78);

    bloom = 0.35;
    vignette = 0.22;
    grade.lift = [0.012, 0.002, -0.005];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.08, 1.0, 0.88];
    grade.saturation = 1.0;
    grade.vignette = vignette;
  } else if (name === 'canteen-spotlight') {
    const spotPos = opts.spotPos || [0.05, 1.9, 0.05];
    const spotTarget = opts.spotTarget || [0.02, 0.0, 0.08];
    keyDir.set(
      spotPos[0] - spotTarget[0],
      spotPos[1] - spotTarget[1],
      spotPos[2] - spotTarget[2]
    ).normalize();

    keyLight = new THREE.SpotLight(0xffdba0, 8.5, 8, Math.PI / 9, 0.85, 2.0);
    keyLight.position.set(spotPos[0], spotPos[1], spotPos[2]);
    keyLight.target.position.set(spotTarget[0], spotTarget[1], spotTarget[2]);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.015;
    scene.add(keyLight);
    scene.add(keyLight.target);
    added.push(keyLight, keyLight.target);

    // Subtle soft cone mesh (additive, 3% opacity so it doesn't wash out the desk)
    const coneH = spotPos[1] - spotTarget[1];
    const coneR = Math.tan(Math.PI / 9) * coneH * 0.85;
    const coneGeo = new THREE.ConeGeometry(coneR, coneH, 32, 1, true);
    coneGeo.translate(0, -coneH * 0.5, 0);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xffdba0,
      transparent: true,
      opacity: 0.03,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const coneMesh = new THREE.Mesh(coneGeo, coneMat);
    coneMesh.position.set(spotPos[0], spotPos[1], spotPos[2]);
    coneMesh.lookAt(spotTarget[0], spotTarget[1], spotTarget[2]);
    coneMesh.rotateX(Math.PI / 2);
    scene.add(coneMesh);
    added.push(coneMesh);
    disposables.push(coneGeo, coneMat);

    ambientLight = new THREE.AmbientLight(0x1a1e26, 0.06);
    hemiLight = new THREE.HemisphereLight(0x1a1e26, 0x0d1016, 0.06);
    scene.add(ambientLight, hemiLight);
    added.push(ambientLight, hemiLight);

    ambientColor.set(0x1a1e26);
    scene.background = new THREE.Color(0x0b0d12);
    scene.fog = null;

    bloom = 0.2;
    vignette = 0.55;
    grade.lift = [0.0, 0.0, 0.0];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.02, 0.98, 0.92];
    grade.saturation = 1.08;
    grade.vignette = vignette;
  } else if (name === 'day-interior-window') {
    keyDir.set(0.62, 0.68, 0.38).normalize();
    keyLight = new THREE.DirectionalLight(0xfff1dc, 2.5);
    keyLight.position.copy(keyDir).multiplyScalar(12);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);
    added.push(keyLight);

    hemiLight = new THREE.HemisphereLight(0xa8bdd8, 0x3e282d, 0.38);
    scene.add(hemiLight);
    added.push(hemiLight);

    // Volumetric god-ray shaft from high window across lectern
    const rayGeo = new THREE.CylinderGeometry(0.55, 1.25, 7.2, 24, 1, true);
    const rayMat = createGodRayShaderMaterial();
    const rayMesh = new THREE.Mesh(rayGeo, rayMat);
    rayMesh.position.set(1.1, 1.9, -0.4);
    rayMesh.rotation.set(0.18, 0, -0.82);
    scene.add(rayMesh);
    added.push(rayMesh);
    disposables.push(rayGeo, rayMat);

    // Drifting dust motes in the shaft
    const dustFx = emitter('dust', {
      count: 75,
      origin: [0.6, 0.5, -0.2],
      spread: [2.8, 3.2, 2.2],
      seed: 'preset:day-interior-window:dust',
    });
    scene.add(dustFx.object);
    added.push(dustFx.object);
    disposables.push(dustFx);

    updaters.push((frame) => {
      rayMat.uniforms.uFrame.value = frame;
      dustFx.update(frame);
    });

    ambientColor.set(0xcfe0ff);
    scene.background = new THREE.Color(0x283244);
    scene.fog = new THREE.Fog(0x2c364a, 9, 28);

    bloom = 0.4;
    vignette = 0.32;
    grade.lift = [0.0, 0.0, 0.02];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.04, 1.0, 0.95];
    grade.saturation = 1.18;
    grade.vignette = vignette;
  } else if (name === 'outback-noon') {
    keyDir.set(-0.55, 0.78, 0.30).normalize();
    keyLight = new THREE.DirectionalLight(0xfff2cc, 3.0);
    keyLight.position.copy(keyDir).multiplyScalar(42);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -38;
    keyLight.shadow.camera.right = 38;
    keyLight.shadow.camera.top = 38;
    keyLight.shadow.camera.bottom = -38;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 115;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight);
    added.push(keyLight);

    hemiLight = new THREE.HemisphereLight(0x88bce8, 0xb87a56, 0.62);
    scene.add(hemiLight);
    added.push(hemiLight);

    const skyGeo = new THREE.SphereGeometry(260, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0x4f8fd6) },
        uHorizon: { value: new THREE.Color(0xcfe4f2) },
        uFrame: { value: 0 },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform float uFrame;
        varying vec3 vWorldPos;
        void main() {
          vec3 d = normalize(vWorldPos);
          float h = clamp(d.y, 0.0, 1.0);
          float shimmer = sin(d.x * 42.0 + uFrame * 0.25) * cos(d.z * 38.0 - uFrame * 0.19) * 0.008 * (1.0 - smoothstep(0.0, 0.06, h));
          vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.46, clamp(h + shimmer, 0.0, 1.0)));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);
    added.push(skyMesh);
    disposables.push(skyGeo, skyMat);

    updaters.push((frame) => {
      skyMat.uniforms.uFrame.value = frame;
    });

    ambientColor.set(0x88bce8);
    scene.background = new THREE.Color(0xcfe4f2);
    scene.fog = new THREE.Fog(0xcfe4f2, 55, 210);

    bloom = 0.25;
    vignette = 0.18;
    grade.lift = [0.005, 0.002, 0.0];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.03, 1.0, 0.96];
    grade.saturation = 0.92;
    grade.vignette = vignette;
  } else if (name === 'outback-dusk') {
    keyDir.set(-0.78, 0.24, -0.58).normalize();
    keyLight = new THREE.DirectionalLight(0xff8c42, 2.65);
    keyLight.position.copy(keyDir).multiplyScalar(48);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -38;
    keyLight.shadow.camera.right = 38;
    keyLight.shadow.camera.top = 38;
    keyLight.shadow.camera.bottom = -38;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 125;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight);
    added.push(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffb878, 1.25);
    fillLight.position.set(24, 18, 30);
    scene.add(fillLight);
    added.push(fillLight);

    hemiLight = new THREE.HemisphereLight(0x9a86b8, 0xc97246, 1.15);
    scene.add(hemiLight);
    added.push(hemiLight);

    const skyGeo = new THREE.SphereGeometry(260, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0x5b4b7a) },
        uHorizon: { value: new THREE.Color(0xf2a15a) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.48, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);
    added.push(skyMesh);
    disposables.push(skyGeo, skyMat);

    ambientColor.set(0x7a6899);
    scene.background = new THREE.Color(0xd88e64);
    scene.fog = new THREE.Fog(0xd88e64, 48, 195);

    bloom = 0.30;
    vignette = 0.24;
    grade.lift = [0.015, 0.008, 0.015];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.08, 1.0, 0.95];
    grade.saturation = 1.05;
    grade.vignette = vignette;
  } else if (name === 'bar-warm') {
    keyDir.set(0.25, 0.85, 0.46).normalize();
    keyLight = new THREE.DirectionalLight(0xffbe6b, 2.1);
    keyLight.position.copy(keyDir).multiplyScalar(10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);
    added.push(keyLight);

    // Warm amber lamp pool over the bar counter
    const barLamp = new THREE.PointLight(0xffaa44, 8.0, 9.5, 1.5);
    barLamp.position.set(-0.35, 2.25, -1.65);
    scene.add(barLamp);
    added.push(barLamp);

    // Subtle warm back-bar accent light
    const backLamp = new THREE.PointLight(0xff9838, 4.5, 7.5, 1.5);
    backLamp.position.set(1.2, 2.15, -3.1);
    scene.add(backLamp);
    added.push(backLamp);

    // Cool blue fill from the front window
    const windowFill = new THREE.DirectionalLight(0x6d98e6, 0.95);
    windowFill.position.set(2.2, 2.6, 5.5);
    scene.add(windowFill);
    added.push(windowFill);

    hemiLight = new THREE.HemisphereLight(0x7aa0e8, 0x3b2214, 0.7);
    ambientLight = new THREE.AmbientLight(0x3d2a1c, 0.38);
    scene.add(hemiLight, ambientLight);
    added.push(hemiLight, ambientLight);

    ambientColor.set(0x7aa0e8);
    scene.background = new THREE.Color(0x16110e);
    scene.fog = new THREE.Fog(0x211813, 8, 24);

    bloom = 0.36;
    vignette = 0.24;
    // Unlit heads (0xfbfaf5) stay >= 215/255 sRGB (~233 center, >=219 mid)
    grade.lift = [0.015, 0.008, 0.0];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.04, 1.0, 0.94];
    grade.saturation = 1.1;
    grade.vignette = vignette;
  } else if (name === 'studio-warm') {
    keyDir.set(0.28, 0.82, 0.50).normalize();
    keyLight = new THREE.DirectionalLight(0xffc878, 2.2);
    keyLight.position.copy(keyDir).multiplyScalar(12);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);
    added.push(keyLight);

    // Blue rim light behind the stage
    const rimLight = new THREE.DirectionalLight(0x5b8ef0, 1.35);
    rimLight.position.set(-4.5, 4.5, -7.0);
    scene.add(rimLight);
    added.push(rimLight);

    // Warm overhead stage pool
    const stageSpot = new THREE.PointLight(0xffd28a, 6.5, 12, 1.5);
    stageSpot.position.set(0, 3.2, -0.9);
    scene.add(stageSpot);
    added.push(stageSpot);

    // Den zone (at x = 80): cool TV glow + warm table lamp
    const tvGlow = new THREE.PointLight(0x78b4ff, 5.5, 9.5, 1.4);
    tvGlow.position.set(80, 0.95, -1.7);
    scene.add(tvGlow);
    added.push(tvGlow);

    const denLamp = new THREE.PointLight(0xffa648, 6.2, 9.5, 1.5);
    denLamp.position.set(81.8, 1.35, 1.25);
    scene.add(denLamp);
    added.push(denLamp);

    const denFill = new THREE.PointLight(0xffe0b2, 2.6, 11, 1.4);
    denFill.position.set(78.5, 2.6, 0.8);
    scene.add(denFill);
    added.push(denFill);

    hemiLight = new THREE.HemisphereLight(0x8aa8e0, 0x3b2618, 0.75);
    ambientLight = new THREE.AmbientLight(0x3a2c22, 0.42);
    scene.add(hemiLight, ambientLight);
    added.push(hemiLight, ambientLight);

    ambientColor.set(0x8aa8e0);
    scene.background = new THREE.Color(0x10131c);
    scene.fog = new THREE.Fog(0x141824, 12, 34);

    bloom = 0.36;
    vignette = 0.22;
    // Unlit heads (0xfbfaf5) stay >= 215/255 sRGB (~234 center, >=222 mid)
    grade.lift = [0.014, 0.008, 0.004];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.03, 1.0, 0.96];
    grade.saturation = 1.08;
    grade.vignette = vignette;
  } else if (name === 'street-day') {
    keyDir.set(-0.48, 0.78, 0.40).normalize();
    keyLight = new THREE.DirectionalLight(0xffe4b8, 3.1);
    keyLight.target.position.set(50, 0, -50);
    keyLight.position.copy(keyDir).multiplyScalar(90).add(keyLight.target.position);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -95;
    keyLight.shadow.camera.right = 95;
    keyLight.shadow.camera.top = 95;
    keyLight.shadow.camera.bottom = -95;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 240;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight, keyLight.target);
    added.push(keyLight, keyLight.target);

    hemiLight = new THREE.HemisphereLight(0xa8ccf0, 0xc88a58, 1.0);
    scene.add(hemiLight);
    added.push(hemiLight);

    const skyGeo = new THREE.SphereGeometry(280, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0x7db2e8) },
        uHorizon: { value: new THREE.Color(0xdceaf5) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.45, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    skyMesh.position.set(50, 0, -50);
    scene.add(skyMesh);
    added.push(skyMesh);
    disposables.push(skyGeo, skyMat);

    ambientColor.set(0xa8ccf0);
    scene.background = new THREE.Color(0xdceaf5);
    scene.fog = new THREE.Fog(0xdceaf5, 38, 115);

    bloom = 0.28;
    vignette = 0.20;
    grade.lift = [0.008, 0.004, 0.0];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.04, 1.01, 0.94];
    grade.saturation = 1.04;
    grade.vignette = vignette;
  } else if (name === 'street-dusk') {
    keyDir.set(-0.72, 0.28, -0.63).normalize();
    keyLight = new THREE.DirectionalLight(0xff9448, 2.5);
    keyLight.target.position.set(50, 0, -50);
    keyLight.position.copy(keyDir).multiplyScalar(95).add(keyLight.target.position);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -95;
    keyLight.shadow.camera.right = 95;
    keyLight.shadow.camera.top = 95;
    keyLight.shadow.camera.bottom = -95;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 250;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight, keyLight.target);
    added.push(keyLight, keyLight.target);

    const fillLight = new THREE.DirectionalLight(0x8a98d8, 0.75);
    fillLight.position.set(110, 26, 20);
    scene.add(fillLight);
    added.push(fillLight);

    hemiLight = new THREE.HemisphereLight(0x6e6aa8, 0xb86644, 0.95);
    scene.add(hemiLight);
    added.push(hemiLight);

    const skyGeo = new THREE.SphereGeometry(280, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0x3d3c6e) },
        uHorizon: { value: new THREE.Color(0xf09854) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.48, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    skyMesh.position.set(50, 0, -50);
    scene.add(skyMesh);
    added.push(skyMesh);
    disposables.push(skyGeo, skyMat);

    ambientColor.set(0x6e6aa8);
    scene.background = new THREE.Color(0xc98062);
    scene.fog = new THREE.Fog(0xc98062, 35, 110);

    bloom = 0.35;
    vignette = 0.25;
    grade.lift = [0.012, 0.006, 0.014];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.06, 0.99, 0.95];
    grade.saturation = 1.08;
    grade.vignette = vignette;
  } else if (name === 'street-night') {
    keyDir.set(0.45, 0.75, 0.48).normalize();
    keyLight = new THREE.DirectionalLight(0x5a7ec5, 1.7);
    keyLight.target.position.set(50, 0, -50);
    keyLight.position.copy(keyDir).multiplyScalar(90).add(keyLight.target.position);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -95;
    keyLight.shadow.camera.right = 95;
    keyLight.shadow.camera.top = 95;
    keyLight.shadow.camera.bottom = -95;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 240;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight, keyLight.target);
    added.push(keyLight, keyLight.target);

    hemiLight = new THREE.HemisphereLight(0x3a5088, 0x2a3250, 1.6);
    ambientLight = new THREE.AmbientLight(0x2a3c6a, 1.0);
    scene.add(hemiLight, ambientLight);
    added.push(hemiLight, ambientLight);

    // Warm sodium-orange lamp pools across avenue, station, bend, and docks
    const lampPools = [
      [-9.3, 4.2, -96, 0xffa838, 22, 22],
      [9.3, 4.2, -96, 0xffa838, 22, 22],
      [-9.3, 4.2, -112, 0xffa838, 22, 22],
      [9.3, 4.2, -112, 0xffa838, 22, 22],
      [96.5, 3.4, -95.5, 0x72f09c, 16, 16],
      [103.5, 3.4, -95.5, 0x72f09c, 16, 16],
      [4.5, 4.2, 0, 0xffa838, 18, 18],
      [104, 4.2, 3, 0xffa838, 18, 18],
    ];
    for (const [lx, ly, lz, lcol, lint, ldist] of lampPools) {
      const pt = new THREE.PointLight(lcol, lint, ldist, 1.5);
      pt.position.set(lx, ly, lz);
      scene.add(pt);
      added.push(pt);
    }

    const skyGeo = new THREE.SphereGeometry(280, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0x070d1f) },
        uHorizon: { value: new THREE.Color(0x162448) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.48, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    skyMesh.position.set(50, 0, -50);
    scene.add(skyMesh);
    added.push(skyMesh);
    disposables.push(skyGeo, skyMat);

    ambientColor.set(0x1b2d5c);
    scene.background = new THREE.Color(0x111c3a);
    scene.fog = new THREE.Fog(0x111c3a, 28, 95);

    bloom = 0.42;
    vignette = 0.24;
    // Unlit heads (0xfbfaf5) stay >= 230/255 sRGB across the frame
    grade.lift = [0.0, 0.0, 0.015];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [0.95, 0.96, 1.06];
    grade.saturation = 1.05;
    grade.vignette = vignette;
  } else if (name === 'bar-warm') {
    keyDir.set(0.25, 0.85, 0.46).normalize();
    keyLight = new THREE.DirectionalLight(0xffbe6b, 2.1);
    keyLight.position.copy(keyDir).multiplyScalar(10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);
    added.push(keyLight);

    // Warm amber lamp pool over the bar counter
    const barLamp = new THREE.PointLight(0xffaa44, 8.0, 9.5, 1.5);
    barLamp.position.set(-0.35, 2.25, -1.65);
    scene.add(barLamp);
    added.push(barLamp);

    // Subtle warm back-bar accent light
    const backLamp = new THREE.PointLight(0xff9838, 4.5, 7.5, 1.5);
    backLamp.position.set(1.2, 2.15, -3.1);
    scene.add(backLamp);
    added.push(backLamp);

    // Cool blue fill from the front window
    const windowFill = new THREE.DirectionalLight(0x6d98e6, 0.95);
    windowFill.position.set(2.2, 2.6, 5.5);
    scene.add(windowFill);
    added.push(windowFill);

    hemiLight = new THREE.HemisphereLight(0x7aa0e8, 0x3b2214, 0.7);
    ambientLight = new THREE.AmbientLight(0x3d2a1c, 0.38);
    scene.add(hemiLight, ambientLight);
    added.push(hemiLight, ambientLight);

    ambientColor.set(0x7aa0e8);
    scene.background = new THREE.Color(0x16110e);
    scene.fog = new THREE.Fog(0x211813, 8, 24);

    bloom = 0.36;
    vignette = 0.24;
    // Unlit heads (0xfbfaf5) stay >= 215/255 sRGB (~233 center, >=219 mid)
    grade.lift = [0.015, 0.008, 0.0];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.04, 1.0, 0.94];
    grade.saturation = 1.1;
    grade.vignette = vignette;
  } else if (name === 'studio-warm') {
    keyDir.set(0.28, 0.82, 0.50).normalize();
    keyLight = new THREE.DirectionalLight(0xffc878, 2.2);
    keyLight.position.copy(keyDir).multiplyScalar(12);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);
    added.push(keyLight);

    // Blue rim light behind the stage
    const rimLight = new THREE.DirectionalLight(0x5b8ef0, 1.35);
    rimLight.position.set(-4.5, 4.5, -7.0);
    scene.add(rimLight);
    added.push(rimLight);

    // Warm overhead stage pool
    const stageSpot = new THREE.PointLight(0xffd28a, 6.5, 12, 1.5);
    stageSpot.position.set(0, 3.2, -0.9);
    scene.add(stageSpot);
    added.push(stageSpot);

    // Den zone (at x = 80): cool TV glow + warm table lamp
    const tvGlow = new THREE.PointLight(0x78b4ff, 5.5, 9.5, 1.4);
    tvGlow.position.set(80, 0.95, -1.7);
    scene.add(tvGlow);
    added.push(tvGlow);

    const denLamp = new THREE.PointLight(0xffa648, 6.2, 9.5, 1.5);
    denLamp.position.set(81.8, 1.35, 1.25);
    scene.add(denLamp);
    added.push(denLamp);

    const denFill = new THREE.PointLight(0xffe0b2, 2.6, 11, 1.4);
    denFill.position.set(78.5, 2.6, 0.8);
    scene.add(denFill);
    added.push(denFill);

    hemiLight = new THREE.HemisphereLight(0x8aa8e0, 0x3b2618, 0.75);
    ambientLight = new THREE.AmbientLight(0x3a2c22, 0.42);
    scene.add(hemiLight, ambientLight);
    added.push(hemiLight, ambientLight);

    ambientColor.set(0x8aa8e0);
    scene.background = new THREE.Color(0x10131c);
    scene.fog = new THREE.Fog(0x141824, 12, 34);

    bloom = 0.36;
    vignette = 0.22;
    // Unlit heads (0xfbfaf5) stay >= 215/255 sRGB (~234 center, >=222 mid)
    grade.lift = [0.014, 0.008, 0.004];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.03, 1.0, 0.96];
    grade.saturation = 1.08;
    grade.vignette = vignette;
  } else if (name === 'greek-dusk') {
    keyDir.set(-0.80, 0.22, -0.56).normalize();
    keyLight = new THREE.DirectionalLight(0xff8e46, 2.75);
    keyLight.position.copy(keyDir).multiplyScalar(60);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -45;
    keyLight.shadow.camera.right = 45;
    keyLight.shadow.camera.top = 45;
    keyLight.shadow.camera.bottom = -45;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 160;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight);
    added.push(keyLight);

    // Cool violet-blue fill from opposite sky so shadowed stone & faces read cleanly
    const fillLight = new THREE.DirectionalLight(0x9a8ae8, 1.2);
    fillLight.position.set(28, 22, 36);
    scene.add(fillLight);
    added.push(fillLight);

    hemiLight = new THREE.HemisphereLight(0x8e7cc8, 0xcc6e42, 1.15);
    ambientLight = new THREE.AmbientLight(0x4b3860, 0.32);
    scene.add(hemiLight, ambientLight);
    added.push(hemiLight, ambientLight);

    const skyGeo = new THREE.SphereGeometry(420, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0x463872) },
        uHorizon: { value: new THREE.Color(0xf49854) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.48, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);
    added.push(skyMesh);
    disposables.push(skyGeo, skyMat);

    ambientColor.set(0x8e7cc8);
    scene.background = new THREE.Color(0xd88864);
    scene.fog = new THREE.Fog(0xc97e68, 42, 185);

    bloom = 0.32;
    vignette = 0.24;
    // Unlit stickman faces (0xfbfaf5) stay well above 190/255 sRGB
    grade.lift = [0.014, 0.006, 0.016];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.06, 0.99, 0.98];
    grade.saturation = 1.06;
    grade.vignette = vignette;
  } else if (name === 'golden-hour') {
    keyDir.set(-0.5, 0.35, 0.45).normalize();
    keyLight = new THREE.DirectionalLight(0xffcb82, 3.0);
    keyLight.position.copy(keyDir).multiplyScalar(55);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 28;
    keyLight.shadow.camera.top = 28;
    keyLight.shadow.camera.bottom = -28;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 140;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    keyLight.shadow.radius = 3.0;
    scene.add(keyLight);
    added.push(keyLight);

    // Cool sky hemisphere fill + warm rim from behind
    hemiLight = new THREE.HemisphereLight(0x7fa6e8, 0xc88a54, 0.85);
    const rimLight = new THREE.DirectionalLight(0xffad58, 1.85);
    rimLight.position.set(24, 18, -32);
    scene.add(hemiLight, rimLight);
    added.push(hemiLight, rimLight);

    const skyGeo = new THREE.SphereGeometry(360, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0x4d7ad9) },
        uHorizon: { value: new THREE.Color(0xf7c58c) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.55, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);
    added.push(skyMesh);
    disposables.push(skyGeo, skyMat);

    ambientColor.set(0x7fa6e8);
    scene.background = new THREE.Color(0xf0c99e);
    scene.fog = new THREE.Fog(0xf0c99e, 30, 145);

    bloom = 0.45;
    vignette = 0.22;
    grade.lift = [0.022, 0.014, 0.008];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.07, 1.01, 0.92];
    grade.saturation = 1.08;
    grade.vignette = vignette;
  } else if (name === 'storm') {
    keyDir.set(-0.35, 0.85, 0.40).normalize();
    keyLight = new THREE.DirectionalLight(0xc8e4ff, 2.35);
    keyLight.target.position.set(200, 0, 0);
    keyLight.position.copy(keyDir).multiplyScalar(120).add(keyLight.target.position);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -230;
    keyLight.shadow.camera.right = 230;
    keyLight.shadow.camera.top = 75;
    keyLight.shadow.camera.bottom = -75;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 360;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight, keyLight.target);
    added.push(keyLight, keyLight.target);

    // Warm rim from behind-right to separate silhouettes & warm edge highlights
    const rimLight = new THREE.DirectionalLight(0xffbe72, 1.2);
    rimLight.position.set(240, 28, -55);
    rimLight.target.position.set(200, 0, 0);
    scene.add(rimLight, rimLight.target);
    added.push(rimLight, rimLight.target);

    hemiLight = new THREE.HemisphereLight(0x62b2d8, 0x2f5452, 1.45);
    ambientLight = new THREE.AmbientLight(0x3e7492, 0.78);
    scene.add(hemiLight, ambientLight);
    added.push(hemiLight, ambientLight);

    rim = {
      dir: new THREE.Vector3(0.42, 0.48, -0.77).normalize(),
      color: 0xffc67d,
      strength: 0.95,
    };

    const skyGeo = new THREE.SphereGeometry(480, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0x14426b) },
        uHorizon: { value: new THREE.Color(0x4c90b2) },
        uFrame: { value: 0 },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform float uFrame;
        varying vec3 vWorldPos;
        void main() {
          vec3 d = normalize(vWorldPos - vec3(200.0, 0.0, 0.0));
          float h = clamp(d.y, 0.0, 1.0);
          float band = sin(d.x * 9.0 + uFrame * 0.015) * cos(d.z * 7.0 - uFrame * 0.01) * 0.08;
          vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.48, clamp(h + band, 0.0, 1.0)));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    skyMesh.position.set(200, 0, 0);
    scene.add(skyMesh);
    added.push(skyMesh);
    disposables.push(skyGeo, skyMat);

    updaters.push((frame) => {
      skyMat.uniforms.uFrame.value = frame;
    });

    ambientColor.set(0x62b2d8);
    scene.background = new THREE.Color(0x3e7d9c);
    scene.fog = new THREE.Fog(0x3e7d9c, 26, 92);

    bloom = 0.38;
    vignette = 0.22;
    grade.lift = [0.018, 0.028, 0.038];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.03, 1.06, 1.08];
    grade.saturation = 1.16;
    grade.vignette = vignette;
  } else if (name === 'warm-day') {
    keyDir.set(-0.86, 0.28, -0.42).normalize();
    keyLight = addMoodDirectional(scene, added, {
      color: 0xffbe66,
      intensity: 2.55,
      dir: keyDir,
      scalar: 48,
      shadowRange: 34,
      far: 140,
      radius: 3.5,
    });

    hemiLight = new THREE.HemisphereLight(0x7ca2d6, 0x8a4e24, 0.55);
    ambientLight = new THREE.AmbientLight(0xa36434, 0.32);
    scene.add(hemiLight, ambientLight);
    added.push(hemiLight, ambientLight);
    setEnvIntensity(0.55);

    registerSkyDome({
      top: 0x4b89cf,
      mid: 0x8bb6df,
      horizon: 0xf2c685,
      sunDir: keyDir,
      sunColor: 0xffc870,
    });

    ambientColor.set(0xf5d6a4);
    scene.background = new THREE.Color(0xebc68e);
    scene.fog = new THREE.Fog(0xebc68e, 26, 92);

    bloom = 0.36;
    vignette = 0.20;
    grade.lift = [0.012, 0.004, -0.008];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.08, 0.99, 0.84];
    grade.saturation = 1.16;
    grade.vignette = vignette;
  } else if (name === 'night-lanterns') {
    keyDir.set(0.45, 0.72, -0.52).normalize();
    keyLight = addMoodDirectional(scene, added, {
      color: 0x5c80c8,
      intensity: 0.70,
      dir: keyDir,
      scalar: 56,
      shadowRange: 36,
      far: 150,
      radius: 2.5,
    });

    hemiLight = new THREE.HemisphereLight(0x284478, 0x0a101d, 0.48);
    ambientLight = new THREE.AmbientLight(0x182848, 0.25);
    scene.add(hemiLight, ambientLight);
    added.push(hemiLight, ambientLight);
    setEnvIntensity(0.18);

    rim = {
      dir: keyDir.clone(),
      color: 0x8bb8ff,
      strength: 1.0,
    };

    const MAX_LANTERN_LIGHTS = 8;
    const lanternPool = [];
    for (let i = 0; i < MAX_LANTERN_LIGHTS; i++) {
      const pt = new THREE.PointLight(0xffa84c, 0, 9.5, 1.5);
      pt.visible = false;
      pt.userData._isPresetLanternLight = true;
      scene.add(pt);
      added.push(pt);
      lanternPool.push(pt);
    }

    const syncLanternLights = (cam) => {
      scene.updateMatrixWorld(true);
      const found = [];
      collectLanternPositions(scene, found);
      const refPos = cam ? cam.position : _lanternOrigin;
      for (let i = 0; i < found.length; i++) {
        found[i].distSq = found[i].pos.distanceToSquared(refPos);
      }
      found.sort((a, b) => {
        const d = a.distSq - b.distSq;
        if (Math.abs(d) > 1e-6) return d;
        if (a.pos.x !== b.pos.x) return a.pos.x - b.pos.x;
        if (a.pos.y !== b.pos.y) return a.pos.y - b.pos.y;
        return a.pos.z - b.pos.z;
      });
      const activeCount = Math.min(MAX_LANTERN_LIGHTS, found.length);
      for (let i = 0; i < MAX_LANTERN_LIGHTS; i++) {
        const pt = lanternPool[i];
        if (i < activeCount) {
          const item = found[i];
          pt.position.copy(item.pos);
          pt.color.set(item.color);
          pt.intensity = item.intensity;
          pt.distance = item.distance;
          pt.visible = true;
        } else {
          pt.intensity = 0;
          pt.visible = false;
        }
      }
    };

    syncLanternLights(null);
    updaters.push(() => syncLanternLights(lastCamera));
    beforeRenderHooks.push((cam) => syncLanternLights(cam));

    registerSkyDome({
      top: 0x071026,
      horizon: 0x162b54,
      stars: true,
    });

    ambientColor.set(0x688cd4);
    scene.background = new THREE.Color(0x0b152d);
    scene.fog = new THREE.Fog(0x0d1936, 22, 85);

    bloom = 0.36;
    vignette = 0.26;
    grade.lift = [0.004, 0.008, 0.016];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [0.98, 1.00, 1.08];
    grade.saturation = 1.06;
    grade.vignette = vignette;
  } else if (name === 'night-meadow') {
    keyDir.set(0.38, 0.78, -0.49).normalize();
    keyLight = addMoodDirectional(scene, added, {
      color: 0x9ec0f0,
      intensity: 1.35,
      dir: keyDir,
      scalar: 56,
      shadowRange: 38,
      far: 155,
      radius: 2.5,
    });

    hemiLight = new THREE.HemisphereLight(0x3a5a8c, 0x0d1522, 0.95);
    ambientLight = new THREE.AmbientLight(0x1c2f4f, 0.42);
    scene.add(hemiLight, ambientLight);
    added.push(hemiLight, ambientLight);

    rim = {
      dir: keyDir.clone(),
      color: 0xa4ccff,
      strength: 0.9,
    };

    registerSkyDome({
      top: 0x06101f,
      horizon: 0x11253d,
      stars: true,
    });

    ambientColor.set(0x5c82bf);
    scene.background = new THREE.Color(0x0c192c);
    scene.fog = new THREE.Fog(0x0e1d33, 18, 72);

    bloom = 0.28;
    vignette = 0.28;
    grade.lift = [0.0, 0.006, 0.018];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [0.90, 0.97, 1.10];
    grade.saturation = 0.96;
    grade.vignette = vignette;
  } else if (name === 'fog-night') {
    keyDir.set(0.42, 0.76, 0.48).normalize();
    keyLight = addMoodDirectional(scene, added, {
      color: 0x6285c0,
      intensity: 0.95,
      dir: keyDir,
      scalar: 48,
      shadowRange: 30,
      far: 130,
      radius: 3.5,
    });

    hemiLight = new THREE.HemisphereLight(0x2c4268, 0x0e1624, 0.75);
    ambientLight = new THREE.AmbientLight(0x1e2e4a, 0.40);
    scene.add(hemiLight, ambientLight);
    added.push(hemiLight, ambientLight);
    setEnvIntensity(0.20);

    rim = {
      dir: keyDir.clone(),
      color: 0x7ea6e0,
      strength: 0.85,
    };

    const fogNear = 5.5;
    const fogFar = 29.0;
    const haloTex = createLampHaloTexture();
    disposables.push(haloTex);

    const MAX_FOG_HALOS = 12;
    const haloPool = [];
    for (let i = 0; i < MAX_FOG_HALOS; i++) {
      const mat = new THREE.SpriteMaterial({
        map: haloTex,
        color: 0xffd278,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
        fog: false,
        toneMapped: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      sp.renderOrder = 3;
      sp.userData._isPresetLampHalo = true;
      scene.add(sp);
      added.push(sp);
      disposables.push(mat);
      haloPool.push(sp);
    }

    const MAX_FOG_LIGHTS = 4;
    const fogLightPool = [];
    for (let i = 0; i < MAX_FOG_LIGHTS; i++) {
      const pt = new THREE.PointLight(0xffa84c, 0, 14, 1.5);
      pt.visible = false;
      pt.userData._isPresetLanternLight = true;
      scene.add(pt);
      added.push(pt);
      fogLightPool.push(pt);
    }

    const syncFogLamps = (cam) => {
      scene.updateMatrixWorld(true);
      const found = [];
      collectLampGlowTargets(scene, found);
      const refPos = cam ? cam.position : _lanternOrigin;
      for (let i = 0; i < found.length; i++) {
        found[i].distSq = found[i].pos.distanceToSquared(refPos);
      }
      found.sort((a, b) => {
        const d = a.distSq - b.distSq;
        if (Math.abs(d) > 1e-6) return d;
        if (a.pos.x !== b.pos.x) return a.pos.x - b.pos.x;
        if (a.pos.y !== b.pos.y) return a.pos.y - b.pos.y;
        return a.pos.z - b.pos.z;
      });

      const activeHalos = Math.min(MAX_FOG_HALOS, found.length);
      for (let i = 0; i < MAX_FOG_HALOS; i++) {
        const sp = haloPool[i];
        if (i < activeHalos) {
          const item = found[i];
          const dist = Math.sqrt(item.distSq);
          if (dist > 45) {
            sp.visible = false;
            continue;
          }
          const fogVis = clamp(1 - (dist - fogNear) / (fogFar - fogNear), 0.22, 1.0);
          const scale = item.isLantern ? 1.5 : 2.6;
          sp.position.copy(item.pos);
          sp.scale.set(scale, scale, 1);
          sp.material.color.setHex(item.color);
          sp.material.opacity = 0.75 * fogVis;
          sp.visible = true;
        } else {
          sp.visible = false;
        }
      }

      const activeLights = Math.min(MAX_FOG_LIGHTS, found.length);
      for (let i = 0; i < MAX_FOG_LIGHTS; i++) {
        const pt = fogLightPool[i];
        if (i < activeLights && found[i].distSq < 36 * 36) {
          pt.position.copy(found[i].pos);
          pt.color.setHex(found[i].color);
          pt.intensity = 9.5;
          pt.distance = 14;
          pt.visible = true;
        } else {
          pt.intensity = 0;
          pt.visible = false;
        }
      }
    };

    syncFogLamps(null);
    updaters.push(() => syncFogLamps(lastCamera));
    beforeRenderHooks.push((cam) => syncFogLamps(cam));

    registerSkyDome({
      top: 0x0b1422,
      horizon: 0x132036,
    });
    registerFogSheets(0x1b2c47, 0.09);

    ambientColor.set(0x6480ad);
    scene.background = new THREE.Color(0x132036);
    scene.fog = new THREE.Fog(0x132036, fogNear, fogFar);

    bloom = 0.34;
    vignette = 0.26;
    grade.lift = [0.004, 0.008, 0.016];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [0.95, 0.98, 1.06];
    grade.saturation = 0.94;
    grade.vignette = vignette;
  } else if (name === 'fog-day') {
    keyDir.set(-0.45, 0.72, 0.52).normalize();
    keyLight = addMoodDirectional(scene, added, {
      color: 0xf2f4f8,
      intensity: 2.1,
      dir: keyDir,
      scalar: 48,
      shadowRange: 30,
      far: 130,
      radius: 4.0,
    });

    hemiLight = new THREE.HemisphereLight(0xd4dee8, 0x8a8c88, 1.15);
    ambientLight = new THREE.AmbientLight(0xc2ccd6, 0.45);
    scene.add(hemiLight, ambientLight);
    added.push(hemiLight, ambientLight);

    registerSkyDome({
      top: 0xb2c0cc,
      horizon: 0xc9d4dc,
    });
    registerFogSheets(0xdbe3e8, 0.22);

    ambientColor.set(0xd2dce6);
    scene.background = new THREE.Color(0xc9d4dc);
    scene.fog = new THREE.Fog(0xc9d4dc, 3.8, 11.5);

    bloom = 0.24;
    vignette = 0.22;
    grade.lift = [0.008, 0.010, 0.012];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [0.98, 1.0, 1.02];
    grade.saturation = 0.88;
    grade.vignette = vignette;
  } else if (name === 'dawn') {
    keyDir.set(0.75, 0.28, -0.60).normalize();
    keyLight = addMoodDirectional(scene, added, {
      color: 0xff8c6b,
      intensity: 2.65,
      dir: keyDir,
      scalar: 48,
      shadowRange: 34,
      far: 140,
      radius: 3.0,
    });

    const fillLight = new THREE.DirectionalLight(0xc49ae8, 0.95);
    fillLight.position.set(-20, 18, 30);
    scene.add(fillLight);
    added.push(fillLight);

    hemiLight = new THREE.HemisphereLight(0xd992b8, 0x6b3a3a, 1.05);
    ambientLight = new THREE.AmbientLight(0x523648, 0.35);
    scene.add(hemiLight, ambientLight);
    added.push(hemiLight, ambientLight);

    rim = {
      dir: keyDir.clone(),
      color: 0xffa07a,
      strength: 0.95,
    };

    registerSkyDome({
      top: 0x3d3b72,
      mid: 0xd96b78,
      horizon: 0xffa064,
      sunDir: keyDir,
      sunColor: 0xffb078,
    });

    ambientColor.set(0xd8b8d0);
    scene.background = new THREE.Color(0xe68b6e);
    scene.fog = new THREE.Fog(0xe68b6e, 30, 130);

    bloom = 0.38;
    vignette = 0.22;
    grade.lift = [0.020, 0.008, 0.016];
    grade.gamma = [1.0, 1.0, 1.0];
    grade.gain = [1.06, 0.98, 0.96];
    grade.saturation = 1.10;
    grade.vignette = vignette;
  }

  if (beforeRenderHooks.length > 0) {
    scene.onBeforeRender = function onPresetBeforeRender(renderer, s, cam, rt) {
      if (typeof prevOnBeforeRender === 'function') {
        prevOnBeforeRender.call(this, renderer, s, cam, rt);
      }
      if (cam) lastCamera = cam;
      for (let i = 0; i < beforeRenderHooks.length; i++) {
        beforeRenderHooks[i](cam);
      }
    };
  }

  const baseState = {
    bloom,
    keyIntensity: keyLight ? keyLight.intensity : 1,
    ambientIntensity: hemiLight ? hemiLight.intensity : 0.5,
    saturation: grade.saturation,
    vignette,
  };

  const animList = Array.isArray(opts.anim) ? opts.anim : [];

  const result = {
    keyDir,
    ambient: ambientColor,
    bloom,
    vignette,
    grade,
    ...(rim ? { rim } : {}),
    update(frame, tRel = 0) {
      for (const fn of updaters) fn(frame, tRel);

      if (animList.length > 0) {
        let curBloom = baseState.bloom;
        let curKey = baseState.keyIntensity;
        let curAmb = baseState.ambientIntensity;
        let curSat = baseState.saturation;
        let curVig = baseState.vignette;

        for (const a of animList) {
          const dur = Math.max(0.001, a.dur ?? 0.3);
          const p = clamp((tRel - (a.t ?? 0)) / dur, 0, 1);
          if (p <= 0) continue;
          if (a.param === 'bloom') curBloom = lerp(curBloom, a.to, p);
          else if (a.param === 'keyIntensity') curKey = lerp(curKey, a.to, p);
          else if (a.param === 'ambientIntensity') curAmb = lerp(curAmb, a.to, p);
          else if (a.param === 'saturation') curSat = lerp(curSat, a.to, p);
          else if (a.param === 'vignette') curVig = lerp(curVig, a.to, p);
        }

        result.bloom = curBloom;
        if (keyLight) keyLight.intensity = curKey;
        if (hemiLight) hemiLight.intensity = curAmb;
        if (ambientLight) ambientLight.intensity = curAmb;
        result.grade.saturation = curSat;
        result.vignette = curVig;
        result.grade.vignette = curVig;
      }
    },
    dispose() {
      if (envIntensityChanged) {
        scene.environmentIntensity = prevEnvIntensity;
      }
      if (beforeRenderHooks.length > 0) {
        if (hadOwnBeforeRender) scene.onBeforeRender = prevOnBeforeRender;
        else delete scene.onBeforeRender;
      }
      for (const obj of added) scene.remove(obj);
      for (const d of disposables) d.dispose();
    },
  };

  return result;
}
