import * as THREE from 'three';

const ENV_MOODS = {
  'golden-hour': {
    zenith: [0.30, 0.48, 0.85],
    horizon: [1.25, 0.95, 0.70],
    ground: [0.22, 0.20, 0.17],
    sunDir: [-0.5, 0.35, 0.45],
    sunCore: [6.0, 4.6, 3.0],
    sunGlow: [0.9, 0.6, 0.35],
  },
  'warm-day': {
    zenith: [0.22, 0.44, 0.80],
    horizon: [1.24, 0.86, 0.48],
    ground: [0.38, 0.22, 0.12],
    sunDir: [-0.86, 0.28, -0.42],
    sunCore: [5.6, 4.1, 2.2],
    sunGlow: [1.05, 0.65, 0.30],
  },
  'night-lanterns': {
    zenith: [0.02, 0.04, 0.11],
    horizon: [0.07, 0.13, 0.26],
    ground: [0.03, 0.04, 0.08],
    sunDir: [0.45, 0.72, -0.52],
    sunCore: [0.45, 0.60, 0.95],
    sunGlow: [0.08, 0.13, 0.24],
  },
  'night-meadow': {
    zenith: [0.02, 0.05, 0.12],
    horizon: [0.08, 0.16, 0.29],
    ground: [0.04, 0.07, 0.10],
    sunDir: [0.38, 0.78, -0.49],
    sunCore: [0.75, 0.92, 1.35],
    sunGlow: [0.10, 0.17, 0.30],
  },
  'fog-night': {
    zenith: [0.06, 0.10, 0.18],
    horizon: [0.14, 0.21, 0.32],
    ground: [0.08, 0.12, 0.18],
    sunDir: [0.42, 0.76, 0.48],
    sunCore: [0.40, 0.55, 0.85],
    sunGlow: [0.10, 0.15, 0.24],
  },
  'fog-day': {
    zenith: [0.56, 0.65, 0.74],
    horizon: [0.80, 0.85, 0.89],
    ground: [0.36, 0.36, 0.34],
    sunDir: [-0.45, 0.72, 0.52],
    sunCore: [1.4, 1.35, 1.2],
    sunGlow: [0.35, 0.35, 0.32],
  },
  dawn: {
    zenith: [0.22, 0.28, 0.54],
    horizon: [1.18, 0.62, 0.48],
    ground: [0.28, 0.19, 0.18],
    sunDir: [0.82, 0.22, -0.52],
    sunCore: [4.8, 3.0, 2.2],
    sunGlow: [0.95, 0.48, 0.38],
  },
};

export function makeMoodEnv(renderer, mood = 'golden-hour') {
  const cfg = ENV_MOODS[mood] || ENV_MOODS['golden-hour'];
  const scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 64, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uSun: { value: new THREE.Vector3(...cfg.sunDir).normalize() },
      uZenith: { value: new THREE.Vector3(...cfg.zenith) },
      uHorizon: { value: new THREE.Vector3(...cfg.horizon) },
      uGround: { value: new THREE.Vector3(...cfg.ground) },
      uSunCore: { value: new THREE.Vector3(...cfg.sunCore) },
      uSunGlow: { value: new THREE.Vector3(...cfg.sunGlow) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSun;
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uSunCore;
      uniform vec3 uSunGlow;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = h > 0.0
          ? mix(uHorizon, uZenith, pow(h, 0.6))
          : mix(uHorizon * 0.6, uGround, pow(-h, 0.5));
        float s = max(dot(d, uSun), 0.0);
        col += uSunCore * pow(s, 400.0) + uSunGlow * pow(s, 12.0);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.02);
  pmrem.dispose();
  geo.dispose();
  mat.dispose();
  return target.texture;
}

// Golden-hour sky as an environment map (or mood-specific sky when mood is passed).
export function makeSkyEnv(renderer, mood = 'golden-hour') {
  return makeMoodEnv(renderer, mood);
}
