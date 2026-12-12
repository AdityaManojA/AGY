// Gojo v2 for the anime-worlds reels: layered two-tone spiky hair, round shades / blindfold / eyes-out modes,
// animated six-eyes irises with white lashes and a soft halo, and the Blue / Red / Purple orb kit. HDR colours (> 1) bloom.
import { THREE, rbox, avatar, canvasTex } from '../party-town/lib.js';

const HAIR = '#E4E8F0', HAIR_SH = '#B7C2D8', UNI = '#10142A';
const hairMat = new THREE.MeshStandardMaterial({ color: HAIR, roughness: 0.5, flatShading: true });
const hairShMat = new THREE.MeshStandardMaterial({ color: HAIR_SH, roughness: 0.6, flatShading: true });
function spike(len, w, shade = false, sides = 4) { // tapered spike, base at origin, pointing +y
  const m = new THREE.Mesh(new THREE.ConeGeometry(w, len, sides), shade ? hairShMat : hairMat);
  m.geometry.translate(0, len / 2, 0); m.castShadow = true; return m;
}
const rnd = (k) => { const x = Math.sin(k * 91.7) * 43758.5453; return x - Math.floor(x); };

function faceTex(mouth) {
  return canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256); g.strokeStyle = '#151515'; g.lineCap = 'round'; g.lineWidth = 7;
    if (mouth === 'smirk') { g.beginPath(); g.moveTo(104, 186); g.quadraticCurveTo(138, 196, 162, 174); g.stroke(); }
    if (mouth === 'grin') { g.fillStyle = '#5a1414'; g.beginPath(); g.moveTo(96, 166); g.lineTo(160, 166); g.quadraticCurveTo(156, 204, 128, 206); g.quadraticCurveTo(100, 204, 96, 166); g.fill(); g.fillStyle = '#fff'; g.fillRect(100, 166, 56, 10); }
    if (mouth === 'flat') { g.beginPath(); g.moveTo(110, 186); g.lineTo(148, 186); g.stroke(); }
    if (mouth === 'o') { g.fillStyle = '#5a1414'; g.beginPath(); g.ellipse(128, 186, 12, 15, 0, 0, Math.PI * 2); g.fill(); }
  });
}
// iris layers: base gradient + a separate rotating streak layer, so the eyes shimmer
const irisBase = canvasTex(256, 256, (g) => {
  const c = 128, rg = g.createRadialGradient(c, c, 2, c, c, 124);
  rg.addColorStop(0, '#FFFFFF'); rg.addColorStop(0.14, '#D8FBFF'); rg.addColorStop(0.38, '#46D8FF');
  rg.addColorStop(0.7, '#1A7FEA'); rg.addColorStop(0.92, '#0B3A9E'); rg.addColorStop(1, '#061A55');
  g.fillStyle = rg; g.beginPath(); g.arc(c, c, 124, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(6,26,85,0.9)'; g.lineWidth = 6; g.beginPath(); g.arc(c, c, 120, 0, Math.PI * 2); g.stroke();
});
const irisStreak = canvasTex(256, 256, (g) => {
  const c = 128; g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, r0 = 22 + (i % 3) * 6, r1 = 70 + (i * 37 % 40);
    g.strokeStyle = `rgba(255,255,255,${0.25 + 0.35 * ((i * 13) % 5) / 5})`; g.lineWidth = 2 + (i % 2);
    g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a + 0.08) * r1, c + Math.sin(a + 0.08) * r1); g.stroke(); }
});
const irisSpark = canvasTex(128, 128, (g) => {
  g.clearRect(0, 0, 128, 128); g.fillStyle = '#fff';
  g.beginPath(); g.ellipse(84, 40, 18, 12, -0.5, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(42, 90, 7, 0, Math.PI * 2); g.fill();
});
const softTex = canvasTex(128, 128, (g) => { const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,0.45)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); });
const streakTex = canvasTex(512, 64, (g) => {
  const lg = g.createLinearGradient(0, 0, 512, 0); lg.addColorStop(0, 'rgba(120,220,255,0)'); lg.addColorStop(0.5, 'rgba(235,252,255,1)'); lg.addColorStop(1, 'rgba(120,220,255,0)');
  g.fillStyle = lg; g.fillRect(0, 29, 512, 6);
});
const add = (map, col, op = 1) => new THREE.MeshBasicMaterial({ map, color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });

export function makeGojo() {
  const c = avatar({ shirt: UNI, pants: UNI, shoe: '#0B0D14' });
  c.baseScale = 1.15; c.root.scale.setScalar(c.baseScale);
  const collar = rbox(1.3, 0.3, 1.16, UNI, { radius: 0.08 }); collar.position.set(0, 2.0, 0); c.torso.add(collar);
  const skirt = rbox(2.12, 1.1, 1.12, UNI, { knit: true }); skirt.position.set(0, -0.2, 0); c.torso.add(skirt);
  const zip = rbox(0.06, 1.9, 0.02, '#3B4566'); zip.position.set(0, 1.1, 0.51); c.torso.add(zip);

  const face = c.head.children.find((m) => m.geometry && m.geometry.type === 'PlaneGeometry');
  const faces = { smirk: faceTex('smirk'), grin: faceTex('grin'), flat: faceTex('flat'), o: faceTex('o') };
  c.setFace = (e) => { face.material.map = faces[e.replace(/^eyes/, '').toLowerCase()] || faces.smirk; };

  // hair, pushed up (blindfold): a dense two-tier crown swept up and slightly back-right
  const up = new THREE.Group();
  const crown = rbox(1.1, 0.34, 1.1, HAIR, { radius: 0.1 }); crown.position.y = 1.1; up.add(crown);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + rnd(i) * 0.3, r = 0.2 + 0.25 * rnd(i + 3), tier = i % 2;
    const s = spike(0.5 + 0.45 * rnd(i + 7) + tier * 0.15, 0.13 + 0.06 * rnd(i + 1), rnd(i + 2) > 0.6, 5);
    s.position.set(Math.cos(a) * r, 1.2 + tier * 0.05, Math.sin(a) * r);
    s.rotation.set(Math.sin(a) * 0.55 - 0.18, 0, -Math.cos(a) * 0.55 - 0.12); up.add(s);
  }
  c.head.add(up);

  // hair, down (shades / eyes out): fluffy cap, layered bangs falling over the brow, side locks, nape
  const down = new THREE.Group();
  const cap = rbox(1.14, 0.38, 1.14, HAIR, { radius: 0.12 }); cap.position.y = 1.12; down.add(cap);
  const back = rbox(1.12, 0.75, 0.34, HAIR, { radius: 0.08 }); back.position.set(0, 0.8, -0.44); down.add(back);
  [[-0.48, -0.35, 0.3], [-0.26, -0.15, 0.22], [-0.02, 0.05, 0.26], [0.22, 0.18, 0.2], [0.47, 0.38, 0.3]].forEach(([x, rz, h], i) => {
    const s = spike(h, 0.12, i % 2 === 1, 4); s.rotation.set(Math.PI - 0.45, 0, rz); s.position.set(x, 1.1, 0.5); down.add(s);
  });
  for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) { const s = spike(0.55 - k * 0.12, 0.16, k === 1); s.rotation.set(Math.PI - 0.1 * k, 0, -sx * (0.25 + 0.15 * k)); s.position.set(sx * 0.57, 1.05 - k * 0.05, 0.25 - k * 0.3); down.add(s); }
  for (let i = 0; i < 14; i++) { const a = -1.3 + i * 0.2; const s = spike(0.35 + 0.2 * rnd(i + 11), 0.15, rnd(i + 5) > 0.55, 5); s.rotation.set(-0.75 - 0.3 * rnd(i), 0, -a * 0.75); s.position.set(Math.sin(a) * 0.45, 1.22, 0.05 - Math.abs(a) * 0.12); down.add(s); }
  for (let i = 0; i < 5; i++) { const s = spike(0.4, 0.15, i % 2 === 0); s.rotation.set(Math.PI - 0.6, 0, (i - 2) * 0.3); s.position.set((i - 2) * 0.2, 1.0, -0.58); down.add(s); }
  c.head.add(down);

  // blindfold
  const fold = new THREE.Group();
  const band = rbox(1.08, 0.42, 1.08, '#07080B', { radius: 0.05 }); band.position.set(0, 0.72, 0); fold.add(band);
  const knot = rbox(0.3, 0.2, 0.14, '#07080B'); knot.position.set(0.1, 0.72, -0.58); fold.add(knot);
  [0.2, -0.05].forEach((x, i) => { const t = rbox(0.12, 0.42, 0.04, '#07080B'); t.position.set(x, 0.48, -0.6); t.rotation.z = i ? -0.25 : 0.3; fold.add(t); });
  c.head.add(fold);

  // round shades: black lenses, thin bridge and arms; slide down the nose with shadesDrop
  const shades = new THREE.Group();
  const lensMat = new THREE.MeshStandardMaterial({ color: '#05060A', roughness: 0.15, metalness: 0.6 });
  for (const sx of [-0.21, 0.21]) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 32), lensMat); l.rotation.x = Math.PI / 2; l.position.set(sx, 0, 0); shades.add(l);
    const glare = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.04), new THREE.MeshBasicMaterial({ color: '#9FB3D9' })); glare.position.set(sx + 0.06, 0.07, 0.02); glare.rotation.z = -0.5; shades.add(glare);
  }
  const bridge = rbox(0.1, 0.025, 0.025, '#1a1a1a'); bridge.position.set(0, 0.04, 0); shades.add(bridge);
  for (const sx of [-1, 1]) { const arm = rbox(0.025, 0.025, 0.55, '#1a1a1a'); arm.position.set(sx * 0.53, 0.04, -0.27); shades.add(arm); }
  shades.position.set(0, 0.7, 0.53); c.head.add(shades);

  // eyes: base iris, rotating streaks, sparkles, white lashes with a dark lid line, halo, glint streak
  const eyes = new THREE.Group(), baseMats = [], streaks = [], halos = [];
  for (const sx of [-0.2, 0.2]) {
    const e = new THREE.Group(); e.position.set(sx, 0.67, 0.508); eyes.add(e);
    const bm = new THREE.MeshBasicMaterial({ map: irisBase, transparent: true, toneMapped: false }); baseMats.push(bm);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.135, 40), bm); iris.scale.y = 1.15; e.add(iris);
    const st = new THREE.Mesh(new THREE.CircleGeometry(0.13, 40), add(irisStreak, new THREE.Color(1.4, 1.6, 1.8), 0.9)); st.scale.y = 1.15; st.position.z = 0.002; e.add(st); streaks.push(st);
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.3), new THREE.MeshBasicMaterial({ map: irisSpark, transparent: true, toneMapped: false, color: new THREE.Color(2, 2, 2) })); sp.position.z = 0.004; e.add(sp);
    const lid = rbox(0.33, 0.035, 0.03, '#2A2F3A', { radius: 0.01 }); lid.position.set(0, 0.15, 0.006); lid.rotation.z = sx > 0 ? -0.1 : 0.1; e.add(lid);
    const lash = rbox(0.36, 0.07, 0.035, '#F4F7FC', { radius: 0.015 }); lash.position.set(0, 0.185, 0.01); lash.rotation.z = sx > 0 ? -0.12 : 0.12; e.add(lash);
    const flick = rbox(0.12, 0.05, 0.03, '#F4F7FC'); flick.position.set(Math.sign(sx) * 0.18, 0.16, 0.01); flick.rotation.z = Math.sign(sx) * -0.6; e.add(flick);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), add(softTex, new THREE.Color('#3FC8FF'), 0.0)); halo.position.z = 0.012; e.add(halo); halos.push(halo);
  }
  const streakMat = add(streakTex, new THREE.Color(1.5, 1.7, 2.0), 0);
  const glints = [-0.2, 0.2].map((sx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.16), streakMat); p.position.set(sx, 0.69, 0.53); eyes.add(p); return p; });
  c.head.add(eyes);

  // mode: 'fold' | 'shades' | 'eyes'. glow 0..1, glint 0..1, t drives the iris shimmer, shadesDrop 0..1 slides the shades down the nose
  c.mode = (m, { glow = 1, glint = 0, t = 0, shadesDrop = 0 } = {}) => {
    up.visible = fold.visible = m === 'fold'; down.visible = m !== 'fold';
    shades.visible = m === 'shades'; eyes.visible = m !== 'fold';
    shades.position.y = 0.7 - 0.14 * shadesDrop; shades.rotation.x = 0.25 * shadesDrop;
    baseMats.forEach((bm) => bm.color.setScalar(1 + 0.5 * glow));
    streaks.forEach((s, i) => { s.rotation.z = t * (i ? -0.8 : 0.8); s.material.opacity = 0.5 + 0.4 * glow; });
    halos.forEach((h) => (h.material.opacity = 0.2 * glow));
    streakMat.opacity = glint; glints.forEach((g) => (g.scale.x = 0.3 + 0.9 * glint));
  };
  c.mode('fold'); c.setFace('smirk');
  return c;
}

// ---------- Blue / Red / Purple ----------
const orbTex = canvasTex(256, 256, (g) => { const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.25, 'rgba(255,255,255,0.9)'); rg.addColorStop(0.5, 'rgba(255,255,255,0.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 256, 256); });
const ringTex = canvasTex(256, 256, (g) => { g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(128, 128, 60 + i * 10, i * 0.9, i * 0.9 + 1.8 + (i % 2)); g.stroke(); } });
// an orb: HDR core sphere + additive glow sprite + swirl ring + 40 particles that spiral in (blue) or burst out (red)
export function makeOrb(kind) {
  const col = { blue: new THREE.Color(0.35, 0.75, 2.6), red: new THREE.Color(2.8, 0.35, 0.3), purple: new THREE.Color(1.6, 0.5, 2.8) }[kind];
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 16), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.2), toneMapped: false })); g.add(core);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: orbTex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.scale.setScalar(3.2); g.add(glow);
  const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); ring.scale.setScalar(2.6); g.add(ring);
  const N = 40, pos = new Float32Array(N * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size: 0.12, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); g.add(pts);
  g.userData = { core, glow, ring, pts, kind };
  g.set = (s, t) => { // s: size 0..1 (0 hides it), t: time for the motion
    g.visible = s > 0.001; g.scale.setScalar(Math.max(0.001, s));
    ring.material.rotation = t * (kind === 'red' ? -3 : 3); glow.scale.setScalar(3.2 * (1 + 0.06 * Math.sin(t * 20)));
    for (let i = 0; i < N; i++) {
      const ph = ((t * 0.9 + rnd(i)) % 1), a = rnd(i + 9) * 6.28 + t * (kind === 'red' ? 1 : -4), r = kind === 'red' ? 0.6 + ph * 2.4 : 2.8 - ph * 2.3, y = (rnd(i + 4) - 0.5) * 2 * (1 - ph * 0.6);
      pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
    }
    geo.attributes.position.needsUpdate = true;
  };
  g.set(0, 0); return g;
}
