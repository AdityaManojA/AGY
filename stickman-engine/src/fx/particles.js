import * as THREE from 'three';
import { rng } from '../core/time.js';

const SUPPORTED_TYPES = new Set([
  'dust',
  'bubbles',
  'glints',
  'leaves',
  'smoke',
  'inkSplat',
]);

export function emitter(type, opts = {}) {
  if (!SUPPORTED_TYPES.has(type)) {
    throw new Error(`src/fx/particles.js: unknown emitter type "${type}". Expected one of: ${[...SUPPORTED_TYPES].join(', ')}`);
  }

  const count = opts.count || (type === 'inkSplat' ? 12 : 60);
  const rand = rng(opts.seed || `fx:${type}`);
  const origin = opts.origin || [0, 0, 0];
  const dummy = new THREE.Object3D();

  let geo;
  let mat;

  if (type === 'dust') {
    geo = new THREE.OctahedronGeometry(opts.size || 0.018, 0);
    mat = new THREE.MeshBasicMaterial({
      color: opts.color || 0xfff3d6,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  } else if (type === 'bubbles') {
    geo = new THREE.SphereGeometry(opts.size || 0.04, 12, 10);
    mat = new THREE.MeshStandardMaterial({
      color: 0xb8eeff,
      emissive: 0x5cc8e8,
      emissiveIntensity: 0.12,
      roughness: 0.1,
      metalness: 0.05,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
  } else if (type === 'glints') {
    geo = new THREE.OctahedronGeometry(opts.size || 0.11, 0);
    mat = new THREE.MeshBasicMaterial({
      color: 0xfff6d1,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  } else if (type === 'leaves') {
    geo = new THREE.PlaneGeometry(opts.size || 0.14, (opts.size || 0.14) * 0.55);
    mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.7,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
  } else if (type === 'smoke') {
    geo = new THREE.IcosahedronGeometry(opts.size || 0.32, 1);
    mat = new THREE.MeshStandardMaterial({
      color: opts.color || 0xd6d2cc,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.72,
    });
  } else {
    // inkSplat
    geo = new THREE.SphereGeometry(opts.size || 0.014, 6, 6);
    mat = new THREE.MeshBasicMaterial({
      color: 0x0a0204,
    });
  }

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.position.set(origin[0], origin[1], origin[2]);
  mesh.frustumCulled = false;
  mesh.castShadow = type === 'leaves';
  mesh.receiveShadow = false;

  const spread = opts.spread || (type === 'glints' ? [16, 0.05, 10] : type === 'leaves' ? [14, 4.5, 6] : [2.4, 2.8, 2.4]);
  const particles = [];
  const leafPalette = [
    new THREE.Color(0x9bc53d),
    new THREE.Color(0xe5a93c),
    new THREE.Color(0xd1603d),
    new THREE.Color(0x7ca936),
  ];

  for (let i = 0; i < count; i++) {
    particles.push({
      x: (rand() - 0.5) * spread[0],
      y: rand() * spread[1],
      z: (rand() - 0.5) * spread[2],
      speed: 0.5 + rand() * 1.1,
      phase: rand() * Math.PI * 2,
      scale: type === 'bubbles' ? (0.5 + rand() * 1.0) : (0.55 + rand() * 0.9),
      angle: rand() * Math.PI * 2,
      vx: (rand() - 0.5) * 0.6,
      vy: 0.3 + rand() * 0.5,
      vz: (rand() - 0.5) * 0.6,
    });
    if (type === 'leaves') {
      mesh.setColorAt(i, leafPalette[Math.floor(rand() * leafPalette.length)]);
    }
  }
  if (type === 'leaves' && mesh.instanceColor) {
    mesh.instanceColor.needsUpdate = true;
  }

  function update(frame) {
    const f = typeof frame === 'number' ? frame : 0;
    const t = f / 30;

    for (let i = 0; i < count; i++) {
      const p = particles[i];

      if (type === 'dust') {
        const px = p.x + Math.sin(t * 0.7 * p.speed + p.phase) * 0.25;
        const py = ((p.y + t * 0.14 * p.speed) % spread[1]);
        const pz = p.z + Math.cos(t * 0.6 * p.speed + p.phase) * 0.25;
        const pulse = 0.65 + 0.35 * Math.sin(t * 2.1 + p.phase);
        dummy.position.set(px, py, pz);
        dummy.rotation.set(t * 0.4 + p.phase, t * 0.3, 0);
        dummy.scale.setScalar(p.scale * pulse);
      } else if (type === 'bubbles') {
        const h = spread[1] || 2.5;
        const life = ((p.y + t * 1.4 * p.speed) % h);
        const frac = life / h;
        const px = p.x + Math.sin(t * 3.5 + p.phase) * 0.18;
        const pz = p.z + Math.cos(t * 3.1 + p.phase) * 0.18;
        const s = p.scale * (1.0 - 0.65 * frac);
        dummy.position.set(px, life, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(s);
      } else if (type === 'glints') {
        const px = p.x + Math.sin(t * 0.25 + p.phase) * 0.15;
        const pz = p.z + Math.cos(t * 0.2 + p.phase) * 0.15;
        const wave = Math.max(0, Math.sin(t * 2.8 * p.speed + p.phase));
        const s = p.scale * Math.pow(wave, 4);
        dummy.position.set(px, 0.07, pz);
        dummy.rotation.set(0, p.phase + t * 0.5, Math.PI * 0.25);
        dummy.scale.set(s * 1.3, s * 0.4, s * 1.3);
      } else if (type === 'leaves') {
        const h = spread[1] || 4.5;
        const fall = h - ((p.y + t * 0.75 * p.speed) % h);
        const driftX = ((p.x + t * 0.9 * p.speed + spread[0] * 0.5) % spread[0]) - spread[0] * 0.5;
        const px = driftX + Math.sin(t * 2.2 + p.phase) * 0.35;
        const pz = p.z + Math.cos(t * 1.8 + p.phase) * 0.25;
        dummy.position.set(px, fall, pz);
        dummy.rotation.set(
          Math.sin(t * 3.0 + p.phase) * 0.9,
          p.angle + t * 1.2,
          Math.cos(t * 2.4 + p.phase) * 0.7
        );
        dummy.scale.setScalar(p.scale);
      } else if (type === 'smoke') {
        const lifeMax = spread[1] || 4.0;
        const progress = ((p.y + t * 1.35 * p.speed) % lifeMax) / lifeMax;
        const py = progress * lifeMax;
        const px = p.x * 0.2 + progress * 2.6 + Math.sin(t * 1.8 + p.phase) * 0.22;
        const pz = p.z * 0.2 - progress * 0.8 + Math.cos(t * 1.5 + p.phase) * 0.22;
        const s = p.scale * (0.45 + progress * 1.85) * (1 - Math.pow(progress, 4));
        dummy.position.set(px, py, pz);
        dummy.rotation.set(t * 0.4 + p.phase, t * 0.3, p.phase);
        dummy.scale.setScalar(Math.max(0.001, s));
      } else {
        // inkSplat
        const startF = opts.startFrame ?? 0;
        const dt = Math.max(0, (f - startF) / 30);
        if (f < startF) {
          dummy.position.set(0, -10, 0);
          dummy.scale.setScalar(0.0001);
        } else {
          const arcT = Math.min(dt, 0.35);
          const px = p.vx * arcT * 0.7;
          const py = Math.max(0.002, p.vy * arcT - 2.2 * arcT * arcT);
          const pz = p.vz * arcT * 0.7;
          const flat = py <= 0.003 ? 1.5 : 1.0;
          dummy.position.set(px, py, pz);
          dummy.rotation.set(0, p.angle, 0);
          dummy.scale.set(p.scale * flat, p.scale * (py <= 0.003 ? 0.2 : 1.0), p.scale * flat);
        }
      }

      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  }

  update(0);

  function dispose() {
    geo.dispose();
    mat.dispose();
  }

  return { object: mesh, update, dispose };
}
