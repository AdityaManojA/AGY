import * as THREE from 'three';
import { evalCamera } from './rig.js';

export const TYPE_MAP = {
  cut: 0,
  dissolve: 1,
  wipeForeground: 2,
  whip: 3,
  continuous: 4,
};

function dirToVec2(dir) {
  switch (dir) {
    case 'left': return [-1, 0];
    case 'right': return [1, 0];
    case 'up': return [0, 1];
    case 'down': return [0, -1];
    default: return [-1, 0];
  }
}

let quadScene = null;
let quadCam = null;
let quadMat = null;

function ensureQuad() {
  if (quadScene) return;
  quadScene = new THREE.Scene();
  quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quadMat = new THREE.ShaderMaterial({
    uniforms: {
      tA: { value: null },
      tB: { value: null },
      uType: { value: 0 },
      uMix: { value: 0.0 },
      uDir: { value: new THREE.Vector2(-1, 0) },
      uWipeColor: { value: new THREE.Color('#1a0f0a') },
      uWipeWidth: { value: 1.4 / 6.0 },
      uResolution: { value: new THREE.Vector2(1080, 1920) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tA;
      uniform sampler2D tB;
      uniform int uType;
      uniform float uMix;
      uniform vec2 uDir;
      uniform vec3 uWipeColor;
      uniform float uWipeWidth;
      uniform vec2 uResolution;
      varying vec2 vUv;

      float sdRoundedBox(vec2 p, vec2 b, float r) {
        vec2 q = abs(p) - b + r;
        return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
      }

      void main() {
        float m = clamp(uMix, 0.0, 1.0);

        if (uType == 0) {
          // cut
          gl_FragColor = m >= 0.5 ? texture2D(tB, vUv) : texture2D(tA, vUv);
          return;
        }

        if (uType == 1) {
          // dissolve
          vec4 a = texture2D(tA, vUv);
          vec4 b = texture2D(tB, vUv);
          gl_FragColor = mix(a, b, smoothstep(0.0, 1.0, m));
          return;
        }

        if (uType == 2) {
          // wipeForeground: tilted rounded dark shape sweeps across frame
          vec2 dir = normalize(uDir);
          vec2 perp = vec2(-dir.y, dir.x);
          vec2 p = vUv - 0.5;

          // Slight tilt (~10 deg) so it reads as an object passing the lens
          float angle = 0.1745;
          float ca = cos(angle);
          float sa = sin(angle);
          vec2 tilted = vec2(dot(p, dir) * ca - dot(p, perp) * sa,
                             dot(p, dir) * sa + dot(p, perp) * ca);

          float soft = 40.0 / uResolution.x;
          float halfW = uWipeWidth * 0.5;
          float sweepSpan = 1.0 + uWipeWidth + soft * 2.0 + 0.2;
          float center = -sweepSpan * 0.5 + m * sweepSpan;

          // Pixels behind the leading edge show B
          vec4 a = texture2D(tA, vUv);
          vec4 b = texture2D(tB, vUv);
          vec4 baseCol = mix(a, b, tilted.x < center ? 1.0 : 0.0);

          float d = sdRoundedBox(vec2(tilted.x - center, tilted.y), vec2(halfW, 0.75), 0.05);
          float shapeAlpha = 1.0 - smoothstep(0.0, soft, d);

          gl_FragColor = vec4(mix(baseCol.rgb, uWipeColor, shapeAlpha), 1.0);
          return;
        }

        if (uType == 3) {
          // whip: 12-tap directional blur peaking at mix 0.5 (up to 35% of frame width)
          vec2 dir = normalize(uDir);
          float blurLen = 0.35 * (1.0 - abs(2.0 * m - 1.0));
          vec4 acc = vec4(0.0);
          const int TAPS = 12;
          for (int i = 0; i < TAPS; i++) {
            float t = (float(i) / float(TAPS - 1)) - 0.5;
            vec2 uv = clamp(vUv + dir * (t * blurLen), vec2(0.001), vec2(0.999));
            acc += (m < 0.5) ? texture2D(tA, uv) : texture2D(tB, uv);
          }
          gl_FragColor = acc / float(TAPS);
          return;
        }

        // continuous (4) or fallback
        gl_FragColor = texture2D(tA, vUv);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadMat);
  quadScene.add(mesh);
}

export function composite(renderer, texA, texB, type, mix, opts = {}) {
  ensureQuad();
  const uType = TYPE_MAP[type] ?? 0;
  const dir = dirToVec2(opts?.dir || (type === 'whip' ? 'right' : 'left'));
  const wipeColor = opts?.color || '#1a0f0a';
  const frames = opts?.frames || 6;

  quadMat.uniforms.tA.value = texA;
  quadMat.uniforms.tB.value = texB || texA;
  quadMat.uniforms.uType.value = uType;
  quadMat.uniforms.uMix.value = typeof mix === 'number' ? mix : 0.0;
  quadMat.uniforms.uDir.value.set(dir[0], dir[1]);
  quadMat.uniforms.uWipeColor.value.set(wipeColor);
  quadMat.uniforms.uWipeWidth.value = 1.4 / Math.max(1, frames);

  renderer.render(quadScene, quadCam);
}

export function joinContinuous(prevShot, nextShot, ctx = {}) {
  const endState = evalCamera(prevShot, 1.0, ctx);
  return {
    pos: [...endState.pos],
    target: [...endState.target],
    mm: endState.mm,
    roll: endState.roll,
  };
}

function dist3(a, b) {
  return Math.hypot((a[0] || 0) - (b[0] || 0), (a[1] || 0) - (b[1] || 0), (a[2] || 0) - (b[2] || 0));
}

function fovDeg(mm) {
  return (2 * Math.atan(18 / (mm || 35)) * 180) / Math.PI;
}

export function validateContinuous(prevShot, nextShot, ctx = {}) {
  const expected = joinContinuous(prevShot, nextShot, ctx);
  const actual = nextShot?.camera?.arrive?.from || nextShot?.camera?.to;
  if (!actual) {
    return {
      ok: false,
      diffs: ['missing arrive.from'],
      message: `[${nextShot?.id || 'next'}] continuous transition missing camera.arrive.from`,
    };
  }

  const diffs = [];
  const posDiff = dist3(expected.pos, actual.pos || [0, 0, 0]);
  if (posDiff > 0.01) {
    diffs.push(`pos differs by ${posDiff.toFixed(4)}m (expected [${expected.pos.map((n) => n.toFixed(4)).join(',')}], got [${(actual.pos || []).join(',')}])`);
  }
  const targetDiff = dist3(expected.target, actual.target || [0, 0, 0]);
  if (targetDiff > 0.01) {
    diffs.push(`target differs by ${targetDiff.toFixed(4)}m (expected [${expected.target.map((n) => n.toFixed(4)).join(',')}], got [${(actual.target || []).join(',')}])`);
  }
  const rollDiff = Math.abs((expected.roll || 0) - (actual.roll || 0));
  if (rollDiff > 0.5) {
    diffs.push(`roll differs by ${rollDiff.toFixed(2)}deg (expected ${(expected.roll || 0).toFixed(2)}, got ${actual.roll || 0})`);
  }
  const actualMm = actual.mm ?? nextShot?.camera?.mm ?? expected.mm;
  const fovDiff = Math.abs(fovDeg(expected.mm) - fovDeg(actualMm));
  if (fovDiff > 0.5) {
    diffs.push(`fov differs by ${fovDiff.toFixed(2)}deg (expected ${expected.mm}mm, got ${actualMm}mm)`);
  }

  return {
    ok: diffs.length === 0,
    diffs,
    message: diffs.length ? `[${nextShot?.id || 'next'}] continuous join mismatch: ${diffs.join('; ')}` : '',
  };
}
