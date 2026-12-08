import * as THREE from 'three';

const cache = new Map();

// Glossy toy-paint look (look.env films): lacquered colour, polished brass/gold, chrome.
// gloss({ base: '#1d8fa8' }) painted lacquer; gloss({ base: '#e8b84a', metal: 1 }) brass.
export function gloss(opts = {}) {
  const o = {
    base: opts.base || '#c9783a',
    metal: opts.metal ?? 0,
    roughness: opts.roughness ?? (opts.metal ? 0.22 : 0.35),
    clearcoat: opts.clearcoat ?? (opts.metal ? 0 : 1),
    emissive: opts.emissive || null,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  };
  const key = JSON.stringify(o);
  if (cache.has(key)) return cache.get(key);
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(o.base),
    metalness: o.metal,
    roughness: o.roughness,
    clearcoat: o.clearcoat,
    clearcoatRoughness: 0.08,
    ...(o.emissive ? { emissive: new THREE.Color(o.emissive), emissiveIntensity: o.emissiveIntensity } : {}),
  });
  cache.set(key, mat);
  return mat;
}
