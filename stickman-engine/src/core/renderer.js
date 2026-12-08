import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { composite } from '../camera/transitions.js';

const WIDTH = 1080;
const HEIGHT = 1920;

const BlitShader = {
  uniforms: {
    tSource: { value: null },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tSource;
    varying vec2 vUv;
    void main() {
      gl_FragColor = texture2D(tSource, vUv);
    }
  `,
};

const GradeVignetteGrainShader = {
  uniforms: {
    tDiffuse: { value: null },
    uLift: { value: new THREE.Vector3(0, 0, 0) },
    uGamma: { value: new THREE.Vector3(1, 1, 1) },
    uGain: { value: new THREE.Vector3(1, 1, 1) },
    uSaturation: { value: 1.0 },
    uVignette: { value: 0.3 },
    uGrain: { value: 0.02 },
    uSeed: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec3 uLift;
    uniform vec3 uGamma;
    uniform vec3 uGain;
    uniform float uSaturation;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uSeed;
    varying vec2 vUv;

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      col = max(col + uLift, vec3(0.0));
      col = pow(col, 1.0 / max(uGamma, vec3(0.001)));
      col = col * uGain;

      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      vec2 d = vUv - 0.5;
      float vig = 1.0 - uVignette * dot(d, d) * 2.0;
      col *= clamp(vig, 0.0, 1.0);

      float noise = fract(
        sin(dot(gl_FragCoord.xy + vec2(uSeed * 17.13, uSeed * 31.7), vec2(12.9898, 78.233))) * 43758.5453
      );
      col += (noise - 0.5) * uGrain;

      gl_FragColor = vec4(max(col, vec3(0.0)), tex.a);
    }
  `,
};

// Depth of field for look.dof films: gathers a golden-angle disk sized by each pixel's circle of confusion.
const DofShader = {
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: null },
    uFocus: { value: 3.0 },
    uAperture: { value: 14.0 },
    uMaxBlur: { value: 14.0 },
    uNear: { value: 0.05 },
    uFar: { value: 500.0 },
    uOn: { value: 1.0 },
    uTexel: { value: new THREE.Vector2(1 / WIDTH, 1 / HEIGHT) },
  },
  vertexShader: BlitShader.vertexShader,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform float uFocus, uAperture, uMaxBlur, uNear, uFar, uOn;
    uniform vec2 uTexel;
    varying vec2 vUv;
    float viewZ(vec2 uv) {
      float d = texture2D(tDepth, uv).x;
      return (uNear * uFar) / (uFar - d * (uFar - uNear));
    }
    float coc(vec2 uv) {
      float z = viewZ(uv);
      return min(uAperture * abs(z - uFocus) / max(z, 0.001), uMaxBlur);
    }
    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      float c = coc(vUv) * uOn;
      if (c < 0.5) { gl_FragColor = base; return; }
      vec3 acc = base.rgb;
      float wsum = 1.0;
      for (int i = 1; i < 32; i++) {
        float fi = float(i);
        float r = sqrt(fi / 32.0) * c;
        float a = fi * 2.39996;
        vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uTexel;
        // a sharp sample nearer than its own blur does not spread onto a blurred neighbour
        float w = clamp(coc(uv) / max(r, 1.0), 0.0, 1.0);
        acc += texture2D(tDiffuse, uv).rgb * w;
        wsum += w;
      }
      gl_FragColor = vec4(acc / wsum, base.a);
    }
  `,
};

function makeTarget(withDepthTexture = false) {
  return new THREE.WebGLRenderTarget(WIDTH, HEIGHT, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.HalfFloatType,
    depthBuffer: true,
    stencilBuffer: false,
    ...(withDepthTexture ? { depthTexture: new THREE.DepthTexture(WIDTH, HEIGHT) } : {}),
  });
}

function setVec3(target, val, fallback) {
  if (val && typeof val === 'object') {
    if (Array.isArray(val)) {
      target.set(val[0] ?? fallback, val[1] ?? fallback, val[2] ?? fallback);
      return;
    }
    if ('x' in val && 'y' in val && 'z' in val) {
      target.set(val.x, val.y, val.z);
      return;
    }
  }
  if (typeof val === 'number') {
    target.set(val, val, val);
    return;
  }
  target.set(fallback, fallback, fallback);
}

export function createRenderer(canvas, look = null) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(1);
  renderer.setSize(WIDTH, HEIGHT, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const dof = look?.dof ? { aperture: 14, maxBlur: 14, ...look.dof } : null;
  if (typeof look?.exposure === 'number') renderer.toneMappingExposure = look.exposure;
  const targetA = makeTarget(Boolean(dof));
  const targetB = makeTarget(Boolean(dof));
  const subTarget = makeTarget();
  const blendTarget = makeTarget();
  const composerTarget = makeTarget();

  const accumScene = new THREE.Scene();
  const accumCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const accumMat = new THREE.ShaderMaterial({
    uniforms: {
      tSource: { value: null },
      uWeight: { value: 1.0 },
    },
    vertexShader: BlitShader.vertexShader,
    fragmentShader: `
      uniform sampler2D tSource;
      uniform float uWeight;
      varying vec2 vUv;
      void main() {
        gl_FragColor = texture2D(tSource, vUv) * uWeight;
      }
    `,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendEquationAlpha: THREE.AddEquation,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const accumGeo = new THREE.PlaneGeometry(2, 2);
  accumScene.add(new THREE.Mesh(accumGeo, accumMat));

  const composer = new EffectComposer(renderer, composerTarget);
  composer.setPixelRatio(1);
  composer.setSize(WIDTH, HEIGHT);

  const blitPass = new ShaderPass(BlitShader, 'tUnused');
  blitPass.uniforms.tSource.value = blendTarget.texture;
  composer.addPass(blitPass);

  let dofPass = null;
  if (dof) {
    dofPass = new ShaderPass(DofShader);
    dofPass.uniforms.tDepth.value = targetA.depthTexture;
    dofPass.uniforms.uAperture.value = dof.aperture;
    dofPass.uniforms.uMaxBlur.value = dof.maxBlur;
    composer.addPass(dofPass);
  }

  const bloomPass = new UnrealBloomPass(new THREE.Vector2(WIDTH, HEIGHT), 0.3, 0.5, 0.97);
  composer.addPass(bloomPass);

  const gradePass = new ShaderPass(GradeVignetteGrainShader);
  composer.addPass(gradePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  const fxaaPass = new ShaderPass(FXAAShader);
  fxaaPass.material.uniforms.resolution.value.set(1 / WIDTH, 1 / HEIGHT);
  fxaaPass.renderToScreen = true;
  composer.addPass(fxaaPass);

  function renderShot(target, scene, camera) {
    renderer.setRenderTarget(target);
    renderer.clear(true, true, true);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
  }

  function renderSubframe(target, scene, camera, weight, clearTarget = false) {
    renderer.setRenderTarget(subTarget);
    renderer.clear(true, true, true);
    renderer.render(scene, camera);

    accumMat.uniforms.tSource.value = subTarget.texture;
    accumMat.uniforms.uWeight.value = weight;
    renderer.setRenderTarget(target);
    if (clearTarget) {
      const prevColor = new THREE.Color();
      renderer.getClearColor(prevColor);
      const prevAlpha = renderer.getClearAlpha();
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, true);
      renderer.setClearColor(prevColor, prevAlpha);
    }
    renderer.render(accumScene, accumCam);
    renderer.setRenderTarget(null);
  }

  function blend(type, mix, opts = {}) {
    renderer.setRenderTarget(blendTarget);
    renderer.clear(true, true, true);
    composite(renderer, targetA.texture, targetB.texture, type, mix, opts);
    renderer.setRenderTarget(null);
  }

  function finish(frame, postParams = {}) {
    bloomPass.strength = typeof postParams.bloom === 'number' ? postParams.bloom : 0.3;

    const grade = postParams.grade || {};
    setVec3(gradePass.uniforms.uLift.value, grade.lift, 0);
    setVec3(gradePass.uniforms.uGamma.value, grade.gamma, 1);
    setVec3(gradePass.uniforms.uGain.value, grade.gain, 1);
    gradePass.uniforms.uSaturation.value = typeof grade.saturation === 'number' ? grade.saturation : 1.0;
    gradePass.uniforms.uVignette.value = typeof grade.vignette === 'number' ? grade.vignette : 0.3;
    gradePass.uniforms.uSeed.value = frame;
    if (dofPass) {
      const f = postParams.focus;
      dofPass.uniforms.uOn.value = f && f.valid !== false ? 1 : 0;
      if (f) {
        dofPass.uniforms.uFocus.value = f.dist;
        dofPass.uniforms.uNear.value = f.near;
        dofPass.uniforms.uFar.value = f.far;
      }
    }

    composer.render();
    renderer.setRenderTarget(null);
  }

  function dispose() {
    targetA.dispose();
    targetB.dispose();
    subTarget.dispose();
    blendTarget.dispose();
    composerTarget.dispose();
    accumGeo.dispose();
    accumMat.dispose();
    composer.dispose();
    renderer.dispose();
  }

  return {
    renderer,
    targetA,
    targetB,
    renderShot,
    renderSubframe,
    blend,
    finish,
    dispose,
  };
}
