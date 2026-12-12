// Gojo-style hero for the anime-worlds reels: white spiky hair, high-collar dark uniform,
// black blindfold that pushes the hair up, and glowing six-eyes irises (bloom-ready: colour > 1).
import { THREE, rbox, avatar, canvasTex } from '../party-town/lib.js';

const HAIR = '#D9DEE8', UNI = '#12172A';

// face decal: no printed eyes; lashes only when the eyes are out, plus the mouth
function faceTex(mouth, lashes) {
  return canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = '#111'; g.lineCap = 'round';
    if (lashes) { // heavy upper lashes, slightly lidded: the cool look
      g.lineWidth = 9;
      [[80, 1], [176, -1]].forEach(([x, s]) => { g.beginPath(); g.moveTo(x - 30 * s, 98); g.quadraticCurveTo(x, 84, x + 28 * s, 92); g.stroke(); });
    }
    g.lineWidth = 8;
    if (mouth === 'smirk') { g.beginPath(); g.moveTo(104, 184); g.quadraticCurveTo(136, 194, 160, 172); g.stroke(); }
    if (mouth === 'grin') { g.beginPath(); g.arc(128, 160, 36, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    if (mouth === 'flat') { g.beginPath(); g.moveTo(108, 184); g.lineTo(150, 184); g.stroke(); }
  });
}

// iris: white core -> electric cyan -> deep blue rim, star-like streaks, two highlights
const irisTex = canvasTex(256, 256, (g) => {
  const c = 128;
  const rg = g.createRadialGradient(c, c, 4, c, c, 124);
  rg.addColorStop(0, '#FFFFFF'); rg.addColorStop(0.18, '#C8F6FF'); rg.addColorStop(0.45, '#3FD2FF');
  rg.addColorStop(0.8, '#1477E0'); rg.addColorStop(1, '#0A2F8A');
  g.fillStyle = rg; g.beginPath(); g.arc(c, c, 124, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3;
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 14) { g.beginPath(); g.moveTo(c + Math.cos(a) * 30, c + Math.sin(a) * 30); g.lineTo(c + Math.cos(a) * 112, c + Math.sin(a) * 112); g.stroke(); }
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(c + 40, c - 44, 26, 18, -0.5, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(c - 44, c + 46, 10, 0, Math.PI * 2); g.fill();
});
// horizontal lens streak for the reveal glint
const streakTex = canvasTex(512, 64, (g) => {
  const lg = g.createLinearGradient(0, 0, 512, 0);
  lg.addColorStop(0, 'rgba(120,220,255,0)'); lg.addColorStop(0.5, 'rgba(230,250,255,1)'); lg.addColorStop(1, 'rgba(120,220,255,0)');
  g.fillStyle = lg; g.fillRect(0, 28, 512, 8);
  const rg = g.createRadialGradient(256, 32, 0, 256, 32, 32); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(120,220,255,0)');
  g.fillStyle = rg; g.fillRect(224, 0, 64, 64);
});

function spike(len, w) { // a tapered hair spike, base at origin, pointing +y
  const m = new THREE.Mesh(new THREE.ConeGeometry(w, len, 4), new THREE.MeshStandardMaterial({ color: HAIR, roughness: 0.55, flatShading: true }));
  m.geometry.translate(0, len / 2, 0); m.castShadow = true; return m;
}

export function makeGojo() {
  const c = avatar({ shirt: UNI, pants: UNI, shoe: '#0B0D14' });
  c.baseScale = 1.15; c.root.scale.setScalar(c.baseScale);
  // high collar + coat skirt
  const collar = rbox(1.3, 0.3, 1.16, UNI, { radius: 0.08 }); collar.position.set(0, 2.0, 0); c.torso.add(collar);
  const skirt = rbox(2.12, 1.1, 1.12, UNI, { knit: true }); skirt.position.set(0, -0.2, 0); c.torso.add(skirt);
  const zip = rbox(0.06, 1.9, 0.02, '#3B4566'); zip.position.set(0, 1.1, 0.51); c.torso.add(zip);

  // face decals swap
  const face = c.head.children.find((m) => m.geometry && m.geometry.type === 'PlaneGeometry');
  const faces = { smirk: faceTex('smirk', false), grin: faceTex('grin', false), flat: faceTex('flat', false), eyesSmirk: faceTex('smirk', false), eyesFlat: faceTex('flat', false), eyesGrin: faceTex('grin', false) };
  c.setFace = (e) => { face.material.map = faces[e] || faces.smirk; };

  // hair, blindfold version: the band pushes it up into a tall crown
  const up = new THREE.Group();
  const crown = rbox(1.08, 0.34, 1.08, HAIR, { radius: 0.08 }); crown.position.y = 1.08; up.add(crown);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, r = 0.36;
    const s = spike(0.55 + 0.25 * ((i * 7) % 3) / 2, 0.2);
    s.position.set(Math.cos(a) * r, 1.15, Math.sin(a) * r);
    s.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    up.add(s);
  }
  for (const [x, z, h] of [[0, 0, 0.85], [0.18, 0.1, 0.7], [-0.2, -0.05, 0.75]]) { const s = spike(h, 0.24); s.position.set(x, 1.2, z); up.add(s); }
  c.head.add(up);

  // hair, eyes-out version: soft bangs falling over the forehead, sides down
  const down = new THREE.Group();
  const cap = rbox(1.12, 0.36, 1.12, HAIR, { radius: 0.1 }); cap.position.y = 1.1; down.add(cap);
  const back = rbox(1.1, 0.7, 0.3, HAIR, { radius: 0.06 }); back.position.set(0, 0.8, -0.44); down.add(back);
  [[-0.44, -0.2, 0.34], [0, 0, 0.26], [0.44, 0.2, 0.34]].forEach(([x, rz, h]) => { // short bangs between and beside the eyes
    const s = spike(h, 0.14); s.rotation.set(Math.PI - 0.35, 0, rz); s.position.set(x, 1.1, 0.5); down.add(s);
  });
  for (const sx of [-1, 1]) { const s = spike(0.55, 0.2); s.rotation.set(Math.PI, 0, -sx * 0.35); s.position.set(sx * 0.56, 1.05, 0.05); down.add(s); }
  for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; const s = spike(0.45 + 0.12 * (i % 2), 0.2); s.rotation.set(-0.9, 0, -a * 0.7); s.position.set(Math.sin(a) * 0.42, 1.2, 0.05 - Math.abs(a) * 0.1); down.add(s); }
  c.head.add(down);

  // blindfold: wraps the head, sits low enough to hide everything above the mouth line
  const band = rbox(1.08, 0.42, 1.08, '#07080B', { radius: 0.05 }); band.position.set(0, 0.72, 0); c.head.add(band);
  const knot = rbox(0.3, 0.2, 0.14, '#07080B'); knot.position.set(0.1, 0.72, -0.58); c.head.add(knot);
  const tails = [0.2, -0.05].map((x, i) => { const t = rbox(0.12, 0.42, 0.04, '#07080B'); t.position.set(x, 0.48, -0.6); t.rotation.z = i ? -0.25 : 0.3; c.head.add(t); return t; });

  // glowing eyes
  const eyes = new THREE.Group(), irisMats = [];
  for (const sx of [-0.2, 0.2]) {
    const m = new THREE.MeshBasicMaterial({ map: irisTex, transparent: true, toneMapped: false });
    irisMats.push(m);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.13, 32), m); iris.scale.y = 1.2; iris.position.set(sx, 0.68, 0.508); eyes.add(iris);
    const lash = rbox(0.34, 0.06, 0.04, '#0B0B10', { radius: 0.02 }); lash.position.set(sx, 0.85, 0.515); lash.rotation.z = sx > 0 ? -0.12 : 0.12; eyes.add(lash);
  }
  const streakMat = new THREE.MeshBasicMaterial({ map: streakTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const streaks = [-0.2, 0.2].map((sx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.2), streakMat); p.position.set(sx, 0.72, 0.53); eyes.add(p); return p; });
  c.head.add(eyes);

  // mode: 'fold' (blindfold on) | 'eyes' (blindfold off, eyes glowing). glow 0..1 drives bloom strength; glint 0..1 the streaks
  c.mode = (m, glow = 1, glint = 0) => {
    const f = m === 'fold';
    up.visible = band.visible = knot.visible = f; tails.forEach((t) => (t.visible = f));
    down.visible = eyes.visible = !f;
    irisMats.forEach((im) => im.color.setScalar(1 + 1.0 * glow)); // > 1 => picked up by the bloom pass
    streakMat.opacity = glint; streaks.forEach((s) => (s.scale.x = 0.3 + 0.9 * glint));
  };
  c.mode('fold'); c.setFace('smirk');
  return c;
}
