// Style B for The Wheel: cel-shaded anime avatar with the same rig as party-town's avatar() (root > pelvis > legs, torso > arms, head),
// so every shot drives it unchanged; plus toonify(), which turns a whole set into toon shading with ink outlines.
import { THREE } from '../party-town/lib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { drawFace } from '../aw-style/chars.js';

export const RAMP = (() => {
  const t = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]), 3, 1);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
// screen-space ink: the back faces pushed out ~3 px along the normal, so the line is the same weight at any scale
export const INK = new THREE.MeshBasicMaterial({ color: '#15111c', side: THREE.BackSide });
INK.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vec3 vn = normalize(normalMatrix * normal); vec2 dn = (projectionMatrix * vec4(vn, 0.0)).xy;
    if (dot(dn, dn) > 1e-8) gl_Position.xy += normalize(dn) * 0.0075 * gl_Position.w;`);
};
const SKIN = '#F1C9A5';
const toon = (color) => new THREE.MeshToonMaterial({ color, gradientMap: RAMP });
function P(geom, color, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geom, toon(color)); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z);
  const ink = new THREE.Mesh(geom, INK); ink.userData.ink = true; m.add(ink); parent.add(m); return m;
}
const rb = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r ?? Math.min(w, h, d) * 0.2);

const faceCache = {};
function animeFace(expr, iris) {
  const k = expr + iris;
  if (!faceCache[k]) {
    const c = document.createElement('canvas'); c.width = 576; c.height = 512;
    drawFace('anime', expr, c.getContext('2d'), 576, 512, { iris });
    faceCache[k] = new THREE.CanvasTexture(c); faceCache[k].colorSpace = THREE.SRGBColorSpace; faceCache[k].anisotropy = 8;
  }
  return faceCache[k];
}

export function avatar(o) {
  const root = new THREE.Group();
  const pelvis = new THREE.Group(); pelvis.position.y = 2; root.add(pelvis);
  const limb = (x, y, top, bot, w, split, parent) => { // 2-long limb hanging from its pivot
    const g = new THREE.Group(); g.position.set(x, y, 0); parent.add(g);
    P(rb(w, 2 * split, w), top, g, 0, -split, 0);
    P(rb(w * 0.94, 2 * (1 - split) + 0.04, w * 0.94), bot, g, 0, -2 * split - (1 - split) + 0.02, 0);
    return g;
  };
  const legL = limb(0.36, 0, o.pants, o.shoe, 0.66, 0.84, pelvis), legR = limb(-0.36, 0, o.pants, o.shoe, 0.66, 0.84, pelvis);
  const torso = new THREE.Group(); pelvis.add(torso);
  P(rb(1.5, 2.0, 0.84, 0.24), o.shirt, torso, 0, 1, 0);
  if (o.stripe) P(rb(1.53, 0.24, 0.87, 0.08), o.stripe, torso, 0, 1.35, 0);
  if (o.bag) P(rb(0.8, 0.7, 0.45), o.bag, torso, -1.1, 0.2, 0.2);
  const armL = limb(1.02, 2, o.sleeve || o.shirt, SKIN, 0.5, o.short ? 0.4 : 0.48, torso);
  const armR = limb(-1.02, 2, o.sleeve || o.shirt, SKIN, 0.5, o.short ? 0.4 : 0.48, torso);
  const head = new THREE.Group(); head.position.y = 2; torso.add(head);
  P(new THREE.CylinderGeometry(0.2, 0.22, 0.36, 14), SKIN, head, 0, 0.1, 0);
  P(rb(1.16, 1.28, 1.08, 0.38), SKIN, head, 0, 0.78, 0);
  const iris = o.iris || '#6B3A1E';
  const faceMat = new THREE.MeshBasicMaterial({ transparent: true, map: animeFace('smile', iris), polygonOffset: true, polygonOffsetFactor: -2 });
  faceMat.color.set(0xe6e6e6);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.89), faceMat); face.position.set(0, 0.68, 0.547); head.add(face);
  if (o.extra === 'glasses') for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 8, 24), new THREE.MeshBasicMaterial({ color: '#222' })); r.position.set(sx * 0.16, 0.74, 0.58); head.add(r); }
  if (o.cap) { P(rb(1.24, 0.42, 1.2, 0.18), o.cap, head, 0, 1.4, 0); P(rb(1.1, 0.08, 0.6, 0.03), o.cap, head, 0, 1.22, 0.72); }
  return { root, pelvis, torso, head, armL, armR, legL, legR, setFace(e) { faceMat.map = animeFace(e, iris); } };
}

// anime hair: kind 'spiky' (hero, rival), 'long' (girls), 'short' (everyone else)
export function hair(c, col, kind = 'short') {
  const h = c.head, cone = (x, y, z, rx, rz, len, r = 0.22) => { const m = P(new THREE.ConeGeometry(r, len, 6), col, h, x, y, z); m.rotation.set(rx, 0, rz); };
  P(rb(1.3, 0.5, 1.26, 0.22), col, h, 0, 1.43, -0.03);
  P(rb(1.26, 1.0, 0.36, 0.16), col, h, 0, 1.0, -0.47);
  for (const sx of [-1, 1]) P(rb(0.2, 0.75, 0.9, 0.08), col, h, sx * 0.6, 1.05, -0.05);
  for (const x of [-0.4, -0.13, 0.14, 0.41]) cone(x, 1.3, 0.55, 2.7, -x * 0.5, 0.5, 0.18); // bangs
  if (kind === 'spiky') for (const [x, z, rx, rz] of [[-0.42, 0.15, -0.5, 0.6], [0, 0.18, -0.6, 0], [0.42, 0.15, -0.5, -0.6], [-0.28, -0.32, -1.1, 0.4], [0.28, -0.32, -1.1, -0.4], [0, -0.45, -1.4, 0]]) cone(x, 1.72, z, rx, rz, 0.8);
  else if (kind === 'long') { P(rb(1.36, 1.9, 0.42, 0.18), col, h, 0, 0.35, -0.42); for (const sx of [-1, 1]) P(rb(0.24, 1.3, 0.5, 0.1), col, h, sx * 0.62, 0.45, 0.05); }
  else for (const [x, z] of [[-0.3, 0], [0.3, 0], [0, -0.3]]) cone(x, 1.72, z, -0.9, -x, 0.45, 0.26);
}

// turn a built set into the anime look: toon materials and ink on everything that is not ground, glass or glow
export function toonify(root, inkMax = 40) {
  const cache = new Map(), meshes = [];
  root.traverse((m) => { if (m.isMesh && !m.userData.ink) meshes.push(m); });
  for (const m of meshes) {
    const mm = m.material;
    if (!mm || Array.isArray(mm) || !mm.isMeshStandardMaterial) continue;
    let t = cache.get(mm);
    if (!t) {
      t = new THREE.MeshToonMaterial({ color: mm.color, map: mm.map, gradientMap: RAMP, emissive: mm.emissive, emissiveMap: mm.emissiveMap, emissiveIntensity: mm.emissiveIntensity, transparent: mm.transparent, opacity: mm.opacity, side: mm.side, alphaTest: mm.alphaTest, depthWrite: mm.depthWrite });
      cache.set(mm, t);
    }
    m.material = t;
    const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    const r = g.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z);
    if (!mm.transparent && r < inkMax && g.type !== 'PlaneGeometry' && g.attributes.normal && !m.children.some((k) => k.userData.ink)) {
      const ink = new THREE.Mesh(g, INK); ink.userData.ink = true; m.add(ink);
    }
  }
}
