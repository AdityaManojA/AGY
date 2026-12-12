// The Wheel reel: the golden eight-handled wheel that floats over the hero's head (clicks 45 deg per adaptation),
// and a blocky Mahoraga (tall, pale, wing fins on the head, the wheel above, a sword arm). HDR gold blooms.
import { THREE, rbox } from '../party-town/lib.js';
import { avatar } from './anime.js';

const GOLD = new THREE.MeshStandardMaterial({ color: '#F2B632', metalness: 0.85, roughness: 0.28, emissive: '#7A4A00', emissiveIntensity: 0.35 });

export function makeWheel(r = 0.9) {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.09, 10, 48), GOLD); rim.rotation.x = Math.PI / 2; spin.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.22, r * 0.14, 24), GOLD); spin.add(hub);
  const hubIn = new THREE.Mesh(new THREE.TorusGeometry(r * 0.32, r * 0.04, 8, 32), GOLD); hubIn.rotation.x = Math.PI / 2; spin.add(hubIn);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, arm = new THREE.Group(); arm.rotation.y = a; spin.add(arm);
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.04, r * 0.04, r, 8), GOLD); spoke.rotation.z = Math.PI / 2; spoke.position.x = r * 0.5; arm.add(spoke);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.07, r * 0.05, r * 0.42, 10), GOLD); handle.rotation.z = Math.PI / 2; handle.position.x = r * 1.25; arm.add(handle);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(r * 0.1, 12, 8), GOLD); knob.position.x = r * 1.48; arm.add(knob);
  }
  const halo = new THREE.Mesh(new THREE.TorusGeometry(r * 1.05, r * 0.03, 6, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 0.5), toneMapped: false, transparent: true, opacity: 0 }));
  halo.rotation.x = Math.PI / 2; g.add(halo);
  // clicks: number of 45 deg adaptations so far (fractional = mid-turn); flash 0..1 lights the halo on a click
  g.set = (clicks, flash = 0) => { spin.rotation.y = clicks * Math.PI / 4; halo.material.opacity = flash; halo.scale.setScalar(1 + 0.25 * flash); };
  g.tilt = 0.38; g.rotation.x = g.tilt;
  return g;
}
// a click that snaps in 0.18 s with a tiny overshoot: count of clicks done at time t given click times
export function clickState(t, times) {
  let n = 0, flash = 0;
  for (const c of times) {
    if (t < c) break;
    const k = Math.min(1, (t - c) / 0.18); n += k < 1 ? k + 0.12 * Math.sin(k * Math.PI) : 1;
    flash = Math.max(flash, Math.exp(-(t - c) * 4));
  }
  return [n, flash];
}

export function makeMahoraga() {
  const c = avatar({ shirt: '#D8D2C6', pants: '#C4BDB0', shoe: '#A8A194' });
  c.setFace('determined');
  const face = c.head.children.find((m) => m.geometry && m.geometry.type === 'PlaneGeometry'); face.visible = false;
  // head: pale block with a dark slit visor, wing fins sweeping back from the temples
  const visor = rbox(0.8, 0.12, 0.04, '#1A1A1E'); visor.position.set(0, 0.72, 0.51); c.head.add(visor);
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) {
    const fin = rbox(0.12, 0.9 - k * 0.15, 1.6 - k * 0.3, '#E2DCD0', { radius: 0.04 }); fin.position.set(sx * (0.6 + k * 0.1), 1.0 + k * 0.3, -0.45 - k * 0.15); fin.rotation.set(-0.7, 0, sx * (0.35 + k * 0.25)); c.head.add(fin);
  }
  // shoulder ridges, a white sash skirt, the long sword fused to the right forearm
  for (const sx of [-1, 1]) { const p = rbox(1.1, 0.35, 1.2, '#D6CFC2', { radius: 0.06 }); p.position.set(sx * 1.4, 2.0, 0); c.torso.add(p); }
  const skirt = rbox(2.3, 1.4, 1.25, '#D6CFC2', { knit: true }); skirt.position.set(0, -0.35, 0); c.torso.add(skirt);
  const sword = rbox(0.18, 4.2, 0.08, '#E6EEF5', { radius: 0.02 }); sword.position.set(0, -3.6, 0.2); c.armR.add(sword);
  const wheel = makeWheel(1.0); wheel.position.set(0, 2.05, 0); c.head.add(wheel);
  c.wheel = wheel; c.baseScale = 5;
  return c;
}

// segment box from a to b (Vector3), thickness th
const _Y = new THREE.Vector3(0, 1, 0);
export function seg(a, b, th, col) {
  const d = new THREE.Vector3().subVectors(b, a), m = rbox(th, d.length(), th, col, { radius: th * 0.25 });
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(_Y, d.normalize()); return m;
}
// the calamity: a dark sea spider taller than the lighthouse, a row of glowing teal eyes, one claw that swings
export function makeSpider() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const C = '#2E2A3A', C2 = '#4A4260', RIM = '#7FE8D8', V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ball = (r, col, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 24), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; body.add(m); return m; };
  ball(5, C, 0, 17.5, -6, 1.1, 0.8, 1.35); // abdomen
  for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(5.15, 36, 8, 0, Math.PI * 2, 0, 0.55), new THREE.MeshStandardMaterial({ color: C2, roughness: 0.45 })); p.scale.set(1.05 - i * 0.08, 0.45, 0.42); p.position.set(0, 21.2 - i * 0.35, -10.5 + i * 2.2); p.rotation.x = -0.35 + i * 0.16; body.add(p); }
  ball(3.4, C, 0, 15, 2.5, 1.15, 0.85, 1.1); // head
  const crown = rbox(5.2, 1.4, 4.2, C2, { radius: 0.5 }); crown.position.set(0, 17.4, 2.4); body.add(crown);
  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 3.0, 2.6), toneMapped: false });
  for (const [x, y, r] of [[-0.9, 16.2, 0.55], [0.9, 16.2, 0.55], [-2.1, 15.9, 0.4], [2.1, 15.9, 0.4], [-0.55, 15.1, 0.32], [0.55, 15.1, 0.32], [-1.5, 15.0, 0.26], [1.5, 15.0, 0.26]]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), eyeM); e.position.set(x, y, 6.1 - Math.abs(x) * 0.45); body.add(e);
  }
  for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.2, 10), new THREE.MeshStandardMaterial({ color: '#D9D2E6', roughness: 0.4 })); f.position.set(sx * 1.0, 12.6, 5.0); f.rotation.set(Math.PI - 0.35, 0, sx * 0.25); body.add(f); }
  const glow = new THREE.PointLight(RIM, 160, 34, 1.6); glow.position.set(0, 15, 10); body.add(glow);
  const joint = (p, r, parent) => { const j = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshStandardMaterial({ color: C2, roughness: 0.45 })); j.position.copy(p); parent.add(j); };
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) {
    const leg = new THREE.Group(), hip = V(sx * 3.5, 16, -6 + k * 2.6); leg.position.copy(hip); body.add(leg);
    const knee = V(sx * (9 + k), 9 + k * 0.6, (k - 1.5) * 5), ank = V(sx * (13 + k * 1.3), -6, (k - 1.5) * 8), foot = V(sx * (14 + k * 1.5), -16, (k - 1.5) * 9);
    leg.add(seg(V(0, 0, 0), knee, 1.3, C2), seg(knee, ank, 0.95, C), seg(ank, foot, 0.5, '#D9D2E6')); joint(knee, 1.1, leg); joint(ank, 0.8, leg); leg.userData = { sx, k };
  }
  const claw = new THREE.Group(); claw.position.set(2.8, 14, 5); body.add(claw);
  const el = V(1, -4, 6), tip = V(0, -12, 13);
  claw.add(seg(V(0, 0, 0), el, 1.5, C2), seg(el, tip, 1.1, C)); joint(el, 1.2, claw);
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.6, 8), new THREE.MeshStandardMaterial({ color: '#E6DFF2', roughness: 0.4 })); spike.position.copy(tip); spike.quaternion.setFromUnitVectors(_Y, V(0, -8, 7).normalize()); claw.add(spike);
  return { root, body, claw, legs: body.children.filter((o) => o.userData.sx) };
}
// lightning bolt: 10 HDR segments on a jagged path, re-rolled by t
export function makeBolt() {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 0.9), toneMapped: false });
  const parts = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1, 0.22), mat); g.add(m); return m; });
  g.set = (a, b, t) => {
    const pts = [a]; const r = (n) => { const x = Math.sin(n * 91.7 + Math.floor(t * 30) * 13.1) * 43758.5; return x - Math.floor(x) - 0.5; };
    for (let i = 1; i < 10; i++) pts.push(new THREE.Vector3().lerpVectors(a, b, i / 10).add(new THREE.Vector3(r(i) * 2, r(i + 0.3) * 2, r(i + 0.6) * 2)));
    pts.push(b);
    parts.forEach((m, i) => { const p = pts[i], q = pts[i + 1], d = new THREE.Vector3().subVectors(q, p); m.position.copy(p).addScaledVector(d, 0.5); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(_Y, d.normalize()); });
    g.visible = true;
  };
  return g;
}
