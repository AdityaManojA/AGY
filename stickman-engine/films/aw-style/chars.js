// Three from-scratch character styles for The Wheel: 'classic' (block avatar, printed face, no brows),
// 'anime' (cel-shaded with ink outlines), 'chibi' (glossy vinyl toy). Same rig in all: root > legL/legR, torso, armL/armR, head.
import { THREE } from '../party-town/lib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TOON_RAMP = (() => {
  const t = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]), 3, 1);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
const INK = new THREE.MeshBasicMaterial({ color: '#141018', side: THREE.BackSide });
INK.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * 0.045;'); };

export function styleMat(style, color, o = {}) {
  if (style === 'anime') return new THREE.MeshToonMaterial({ color, gradientMap: TOON_RAMP, ...o });
  if (style === 'chibi') return new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.15, ...o });
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
}
export function part(style, geom, color, o = {}) {
  const m = new THREE.Mesh(geom, styleMat(style, color, o)); m.castShadow = m.receiveShadow = true;
  if (style === 'anime' && !o.noInk) m.add(new THREE.Mesh(geom, INK));
  return m;
}
const rb = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r ?? Math.min(w, h, d) * 0.14);
const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 16);
function softCyl(r, h, e) { // vertical cylinder with rounded rims (block-avatar head)
  const p = [new THREE.Vector2(0, -h / 2)];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2); p.push(new THREE.Vector2(r - e + Math.cos(a) * e, -h / 2 + e + Math.sin(a) * e)); }
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); p.push(new THREE.Vector2(r - e + Math.cos(a) * e, h / 2 - e + Math.sin(a) * e)); }
  p.push(new THREE.Vector2(0, h / 2)); return new THREE.LatheGeometry(p, 48);
}

// ---------- printed faces ----------
function ell(g, x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }
function cut(g, pts) { g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); g.restore(); }
function stroke(g, w, f) { g.strokeStyle = '#151515'; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); f(); g.stroke(); }
export function drawFace(style, expr, g, W, H, o) {
  const cx = W / 2, ey = H * 0.44;
  if (style === 'classic') {
    g.translate(cx, H / 2); g.scale(1.9, 1.9); g.translate(-cx, -H / 2); // printed face fills the front like the reference
    const dx = 78;
    for (const s of [-1, 1]) {
      const x = cx + s * dx;
      if (expr === 'shock') { ell(g, x, ey, 34, 36, '#151515'); ell(g, x, ey, 26, 28, '#fff'); ell(g, x, ey + 2, 10, 11, '#151515'); }
      else { ell(g, x, ey, 23, 34, '#151515'); ell(g, x + 8, ey - 13, 7, 7, '#fff'); }
      if (expr === 'angry' || expr === 'shout') cut(g, [[x - s * 40, ey - 60], [x + s * 40, ey - 60], [x + s * 40, ey - 30], [x - s * 40, ey - 2]]);
    }
    const my = H * 0.66;
    if (expr === 'smile') stroke(g, 11, () => g.arc(cx, my - 40, 52, 0.22 * Math.PI, 0.78 * Math.PI));
    else if (expr === 'shock') ell(g, cx, my, 17, 23, '#151515');
    else if (expr === 'shout') { g.beginPath(); g.moveTo(cx - 48, my - 18); g.lineTo(cx + 48, my - 18); g.quadraticCurveTo(cx + 40, my + 40, cx, my + 40); g.quadraticCurveTo(cx - 40, my + 40, cx - 48, my - 18); g.fillStyle = '#151515'; g.fill(); ell(g, cx, my + 24, 22, 10, '#C9485B'); }
    else stroke(g, 10, () => { g.moveTo(cx - 30, my); g.quadraticCurveTo(cx, my - 8, cx + 30, my); });
    return;
  }
  if (style === 'anime') {
    expr = { determined: 'angry', dizzy: 'shock', smug: 'smug', grin: 'grin', blink: 'blink' }[expr] || expr;
    const dx = 92, mad = expr === 'angry' || expr === 'shout' || expr === 'smug';
    for (const s of [-1, 1]) {
      const x = cx + s * dx;
      if (expr === 'blink') { stroke(g, 9, () => g.ellipse(x, ey + 10, 44, 22, 0, 0.1 * Math.PI, 0.9 * Math.PI)); continue; }
      ell(g, x, ey, 44, 62, '#fff');
      if (expr === 'shock') { ell(g, x, ey, 14, 18, o.iris); ell(g, x, ey, 6, 8, '#111'); }
      else { ell(g, x, ey + 6, 34, 52, o.iris); ell(g, x, ey + 10, 15, 24, '#16101a'); ell(g, x + 10, ey - 12, 9, 11, '#fff'); ell(g, x - 10, ey + 26, 4, 4, '#fff'); }
      if (mad) cut(g, expr === 'smug' ? [[x - 60, ey - 80], [x + 60, ey - 80], [x + 60, ey - 8], [x - 60, ey - 8]] : [[x - s * 60, ey - 80], [x + s * 60, ey - 80], [x + s * 60, ey - 40], [x - s * 60, ey - 6]]);
      stroke(g, 10, () => { if (expr === 'smug') { g.moveTo(x - 48, ey - 8); g.lineTo(x + 48, ey - 8); } else if (mad) { g.moveTo(x + s * 50, ey - 42); g.lineTo(x - s * 50, ey - 4); } else g.ellipse(x, ey, 46, 64, 0, 1.12 * Math.PI, 1.88 * Math.PI); }); // upper lash line
      if (0) stroke(g, 6, () => { const by = ey - 86; if (expr === 'angry' || expr === 'shout') { g.moveTo(x - s * 40, by - 6); g.lineTo(x + s * 30, by + 20); } else if (expr === 'shock') { g.moveTo(x - 34, by - 8); g.quadraticCurveTo(x, by - 22, x + 34, by - 8); } else { g.moveTo(x - 32, by); g.quadraticCurveTo(x, by - 10, x + 32, by); } });
    }
    const my = H * 0.74;
    stroke(g, 4, () => { g.moveTo(cx - 4, H * 0.6); g.lineTo(cx + 6, H * 0.62); });
    if (expr === 'smile' || expr === 'blink') stroke(g, 6, () => g.arc(cx, my - 26, 30, 0.25 * Math.PI, 0.75 * Math.PI));
    else if (expr === 'grin') { g.beginPath(); g.moveTo(cx - 34, my - 10); g.quadraticCurveTo(cx, my + 50, cx + 34, my - 10); g.closePath(); g.fillStyle = '#2a1418'; g.fill(); }
    else if (expr === 'smug') stroke(g, 6, () => { g.moveTo(cx - 24, my); g.quadraticCurveTo(cx + 8, my + 4, cx + 28, my - 12); });
    else if (expr === 'shock') ell(g, cx, my, 14, 20, '#2a1418');
    else if (expr === 'shout') { ell(g, cx, my, 40, 26, '#2a1418'); g.fillStyle = '#fff'; g.fillRect(cx - 32, my - 24, 64, 9); }
    else stroke(g, 6, () => { g.moveTo(cx - 24, my); g.lineTo(cx + 24, my - 2); });
    return;
  }
  // chibi
  const dx = 98;
  for (const s of [-1, 1]) {
    const x = cx + s * dx;
    if (expr === 'shock') { ell(g, x, ey, 40, 44, '#fff'); stroke(g, 7, () => g.ellipse(x, ey, 40, 44, 0, 0, Math.PI * 2)); ell(g, x, ey, 11, 12, '#151515'); }
    else { ell(g, x, ey, 36, 50, '#1a1420'); ell(g, x + 12, ey - 18, 13, 14, '#fff'); ell(g, x - 10, ey + 22, 6, 6, '#fff'); }
    if (expr === 'angry' || expr === 'shout') cut(g, [[x - s * 50, ey - 70], [x + s * 50, ey - 70], [x + s * 50, ey - 44], [x - s * 50, ey - 8]]);
    ell(g, x + s * 22, ey + 78, 30, 14, 'rgba(240,120,140,0.55)');
  }
  const my = H * 0.7;
  if (expr === 'smile') stroke(g, 8, () => { g.moveTo(cx - 26, my - 6); g.quadraticCurveTo(cx - 13, my + 12, cx, my - 2); g.quadraticCurveTo(cx + 13, my + 12, cx + 26, my - 6); });
  else if (expr === 'shock') ell(g, cx, my + 4, 14, 18, '#3a1820');
  else if (expr === 'shout') { ell(g, cx, my + 6, 30, 24, '#3a1820'); ell(g, cx, my + 18, 16, 8, '#E2607A'); }
  else stroke(g, 8, () => { g.moveTo(cx - 20, my + 4); g.quadraticCurveTo(cx, my - 6, cx + 20, my + 4); });
}
function faceSet(style, o) {
  const cache = {};
  return (expr) => {
    if (!cache[expr]) {
      const c = document.createElement('canvas'); c.width = 576; c.height = 512;
      drawFace(style, expr, c.getContext('2d'), 576, 512, o);
      cache[expr] = new THREE.CanvasTexture(c); cache[expr].colorSpace = THREE.SRGBColorSpace; cache[expr].anisotropy = 8;
    }
    return cache[expr];
  };
}

// ---------- the character ----------
export function makeChar(style, o = {}) {
  const c = { skin: '#E8BC94', shirt: '#F4F4F4', pants: '#2A3446', shoe: '#1d1d22', hair: '#1f1c1c', iris: '#6B3A1E', girl: false, ...o };
  const P = (geom, col, extra) => part(style, geom, col, extra);
  const root = new THREE.Group(), rig = { root };
  const limb = (x, y, top, bottom, w, len, topLen) => { // pivot at the joint, hangs down
    const pv = new THREE.Group(); pv.position.set(x, y, 0); root.add(pv);
    if (style === 'chibi') {
      const a = P(capsule(w / 2, len - w), bottom); a.position.y = -len / 2; pv.add(a);
      if (topLen) { const s = P(capsule(w / 2 + 0.04, topLen * 0.5), top); s.position.y = -topLen * 0.45; pv.add(s); }
    } else {
      const a = P(rb(w, len, w), bottom); a.position.y = -len / 2; pv.add(a);
      if (topLen) { const s = P(rb(w + 0.04, topLen, w + 0.04), top); s.position.y = -topLen / 2; pv.add(s); }
    }
    return pv;
  };
  let headH, faceMesh, headTop;
  const faces = faceSet(style, c);
  const faceMat = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  if (style === 'classic') {
    rig.legL = limb(-0.5, 2, c.pants, c.pants, 0.96, 2); rig.legR = limb(0.5, 2, c.pants, c.pants, 0.96, 2);
    rig.torso = P(rb(2, 2, 1, 0.12), c.shirt); rig.torso.position.y = 3; root.add(rig.torso);
    rig.armL = limb(-1.5, 3.95, c.shirt, c.skin, 0.96, 2, 0.95); rig.armR = limb(1.5, 3.95, c.shirt, c.skin, 0.96, 2, 0.95);
    rig.head = new THREE.Group(); rig.head.position.y = 4.02; root.add(rig.head);
    const hd = P(softCyl(0.64, 1.25, 0.22), c.skin); hd.position.y = 0.64; rig.head.add(hd);
    faceMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.643, 0.643, 0.72, 32, 1, true, -0.62, 1.24), faceMat); faceMesh.position.y = 0.6; rig.head.add(faceMesh);
    const H = (w, h, d, x, y, z, ry = 0, rz = 0) => { const m = P(rb(w, h, d, 0.1), c.hair); m.position.set(x, y, z); m.rotation.set(0, ry, rz); rig.head.add(m); };
    H(1.42, 0.42, 1.42, 0, 1.3, -0.02); H(1.42, 0.95, 0.38, 0, 0.92, -0.55);
    H(0.32, 0.6, 1.2, -0.62, 1.02, -0.08); H(0.32, 0.6, 1.2, 0.62, 1.02, -0.08);
    if (c.girl) { H(1.36, 1.5, 0.34, 0, 0.45, -0.62); H(0.3, 1.25, 0.5, -0.66, 0.55, 0.1); H(0.3, 1.25, 0.5, 0.66, 0.55, 0.1); }
    else for (const [x, z, r] of [[-0.35, 0.3, 0.3], [0.05, 0.25, -0.1], [0.42, 0.1, -0.35], [0, -0.3, 0]]) H(0.32, 0.4, 0.32, x, 1.58, z, 0.6, r);
    headTop = 5.6; root.userData.face = 4.6; root.userData.camD = 3.3;
    if (c.stripe) { const s = P(rb(2.02, 0.28, 1.02, 0.06), c.stripe); s.position.y = 2.3; root.add(s); }
  } else if (style === 'anime') {
    rig.legL = limb(-0.38, 2.5, c.pants, c.pants, 0.66, 2.5); rig.legR = limb(0.38, 2.5, c.pants, c.pants, 0.66, 2.5);
    for (const l of [rig.legL, rig.legR]) { const s = P(rb(0.74, 0.36, 1.0, 0.12), c.shoe); s.position.set(0, -2.36, 0.14); l.add(s); }
    rig.torso = P(rb(1.55, 2.0, 0.85, 0.22), c.shirt); rig.torso.position.y = 3.5; root.add(rig.torso);
    rig.armL = limb(-1.02, 4.3, c.shirt, c.skin, 0.52, 2.2, 0.9); rig.armR = limb(1.02, 4.3, c.shirt, c.skin, 0.52, 2.2, 0.9);
    const neck = P(new THREE.CylinderGeometry(0.2, 0.22, 0.4, 16), c.skin, { noInk: true }); neck.position.y = 4.65; root.add(neck);
    rig.head = new THREE.Group(); rig.head.position.y = 4.75; root.add(rig.head);
    const hd = P(rb(1.3, 1.45, 1.25, 0.42), c.skin); hd.position.y = 0.72; rig.head.add(hd);
    faceMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 1.03), faceMat); faceMesh.position.set(0, 0.62, 0.63); rig.head.add(faceMesh);
    const cap = P(rb(1.46, 0.6, 1.42, 0.28), c.hair); cap.position.set(0, 1.42, -0.04); rig.head.add(cap);
    const back = P(rb(1.42, 1.2, 0.4, 0.18), c.hair); back.position.set(0, 0.95, -0.52); rig.head.add(back);
    const spike = (x, y, z, rx, rz, len, r = 0.24) => { const m = P(new THREE.ConeGeometry(r, len, 6), c.hair); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); rig.head.add(m); };
    if (c.girl) {
      const long = P(rb(1.5, 2.1, 0.5, 0.2), c.hair); long.position.set(0, 0.3, -0.5); rig.head.add(long);
      for (const x of [-0.42, -0.14, 0.14, 0.42]) spike(x, 1.25, 0.6, 2.6, -x * 0.4, 0.62, 0.22);
    } else {
      for (const [x, z, rx, rz] of [[-0.45, 0.2, -0.5, 0.6], [0, 0.2, -0.6, 0], [0.45, 0.2, -0.5, -0.6], [-0.3, -0.35, -1.1, 0.4], [0.3, -0.35, -1.1, -0.4], [0, -0.5, -1.4, 0]]) spike(x, 1.75, z, rx, rz, 0.9);
      for (const x of [-0.45, -0.15, 0.15, 0.45]) spike(x, 1.28, 0.62, 2.7, -x * 0.5, 0.55, 0.2);
    }
    headTop = 6.7; root.userData.face = 5.4; root.userData.camD = 3.6;
  } else {
    rig.legL = limb(-0.32, 1.3, c.pants, c.pants, 0.5, 1.2); rig.legR = limb(0.32, 1.3, c.pants, c.pants, 0.5, 1.2);
    for (const l of [rig.legL, rig.legR]) { const s = P(new THREE.SphereGeometry(0.32, 20, 12), c.shoe); s.scale.set(1, 0.6, 1.3); s.position.set(0, -1.18, 0.1); l.add(s); }
    rig.torso = P(capsule(0.62, 0.55), c.shirt); rig.torso.position.y = 1.85; root.add(rig.torso);
    rig.armL = limb(-0.74, 2.3, c.shirt, c.skin, 0.36, 1.15, 0.6); rig.armR = limb(0.74, 2.3, c.shirt, c.skin, 0.36, 1.15, 0.6);
    rig.head = new THREE.Group(); rig.head.position.y = 2.6; root.add(rig.head);
    const hd = P(new THREE.SphereGeometry(1.2, 48, 32), c.skin); hd.scale.set(1.08, 0.95, 1); hd.position.y = 1.05; rig.head.add(hd);
    faceMesh = new THREE.Mesh(new THREE.SphereGeometry(1.205, 48, 24, Math.PI / 2 - 0.82, 1.64, Math.PI / 2 - 0.55, 1.15), faceMat);
    faceMesh.scale.set(1.08, 0.95, 1); faceMesh.position.y = 1.05; rig.head.add(faceMesh);
    const cap = P(new THREE.SphereGeometry(1.27, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.42), c.hair); cap.scale.set(1.08, 0.95, 1); cap.position.y = 1.08; cap.rotation.x = -0.28; rig.head.add(cap);
    const backH = P(new THREE.SphereGeometry(1.25, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), c.hair); backH.scale.set(1.08, 0.95, 1); backH.position.set(0, 1.05, -0.05); backH.rotation.x = -1.2; rig.head.add(backH);
    for (const [x, r] of [[-0.55, 0.5], [-0.15, 0.2], [0.3, -0.25], [0.65, -0.55]]) { const t = P(new THREE.SphereGeometry(0.34, 20, 12), c.hair); t.scale.set(1, 1.3, 0.7); t.position.set(x, 1.95, 0.72); t.rotation.z = r; rig.head.add(t); }
    if (c.girl) for (const s of [-1, 1]) { const b = P(new THREE.SphereGeometry(0.46, 24, 16), c.hair); b.position.set(s * 1.05, 1.95, -0.3); rig.head.add(b); }
    headTop = 4.9; root.userData.face = 3.6; root.userData.camD = 4.6;
  }
  root.userData.top = headTop; root.userData.face ??= headTop - 1;
  rig.setFace = (e) => { faceMat.map = faces(e); faceMat.needsUpdate = true; };
  rig.setFace('flat');
  rig.pose = (p = {}) => {
    for (const k of ['armL', 'armR', 'legL', 'legR']) { const v = p[k] || [0, 0]; rig[k].rotation.set(v[0], 0, v[1] || 0); }
    const h = p.head || [0, 0]; rig.head.rotation.set(h[0], h[1], h[2] || 0);
  };
  return rig;
}

// ---------- armoured spider ----------
function limbSeg(style, a, b, r0, r1, col, o) {
  const d = new THREE.Vector3().subVectors(b, a), m = part(style, new THREE.CylinderGeometry(r1, r0, d.length(), 12), col, o);
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
}
export function makeSpider(style) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const shell = style === 'anime' ? '#3a3448' : '#2b2733', plate = style === 'anime' ? '#5c5270' : '#4a4456', o = style === 'classic' ? { metalness: 0.55, roughness: 0.38 } : {};
  const abd = part(style, new THREE.SphereGeometry(4, 40, 28), shell, o); abd.scale.set(1.25, 0.95, 1.6); abd.position.set(0, 12.5, -6.5); body.add(abd);
  for (let i = 0; i < 5; i++) { const p = part(style, new THREE.SphereGeometry(4.1, 32, 8, 0, Math.PI * 2, 0, 0.5), plate, o); p.scale.set(1.15 - i * 0.1, 0.5, 0.5); p.position.set(0, 15.6 - i * 0.2, -10 + i * 1.9); p.rotation.x = -0.25 + i * 0.12; body.add(p); }
  const ceph = part(style, new THREE.SphereGeometry(2.9, 36, 24), shell, o); ceph.scale.set(1.1, 0.8, 1.2); ceph.position.set(0, 11.5, 0); body.add(ceph);
  const crown = part(style, new RoundedBoxGeometry(4, 1.2, 3.6, 3, 0.4), plate, o); crown.position.set(0, 13.4, 0.2); body.add(crown);
  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#9FFFF0').multiplyScalar(3), toneMapped: false });
  for (const [x, y, r] of [[-0.75, 12.4, 0.42], [0.75, 12.4, 0.42], [-1.65, 12.15, 0.3], [1.65, 12.15, 0.3], [-0.45, 11.6, 0.26], [0.45, 11.6, 0.26], [-1.2, 11.5, 0.2], [1.2, 11.5, 0.2]]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), eyeM); e.position.set(x, y, 3.3 - Math.abs(x) * 0.35); body.add(e);
  }
  for (const s of [-1, 1]) { // fangs
    const f = part(style, new THREE.ConeGeometry(0.45, 2.6, 10), plate, o); f.position.set(s * 0.8, 9.6, 2.9); f.rotation.set(Math.PI - 0.3, 0, s * 0.25); body.add(f);
  }
  const legs = [];
  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1, k = i % 4, ang = (-0.75 + k * 0.5) * (side < 0 ? 1 : 1);
    const lg = new THREE.Group(); body.add(lg); legs.push(lg);
    const hip = new THREE.Vector3(side * 2.6, 11.4, 1.2 - k * 1.5);
    const dir = new THREE.Vector3(side * Math.cos(ang), 0, Math.sin(-ang) * 1.2 + 0.2).normalize();
    const knee = hip.clone().addScaledVector(dir, 6).add(new THREE.Vector3(0, 6.5, 0));
    const ankle = hip.clone().addScaledVector(dir, 12.5).add(new THREE.Vector3(0, 2, 0));
    const foot = hip.clone().addScaledVector(dir, 15).setY(0);
    lg.add(limbSeg(style, hip, knee, 0.75, 0.6, shell, o), limbSeg(style, knee, ankle, 0.6, 0.45, shell, o), limbSeg(style, ankle, foot, 0.45, 0.06, plate, o));
    for (const [p, r] of [[knee, 0.85], [ankle, 0.62]]) { const j = part(style, new THREE.SphereGeometry(r, 16, 12), plate, o); j.position.copy(p); lg.add(j); }
  }
  const glow = new THREE.PointLight('#7FFFE8', 120, 30, 1.6); glow.position.set(0, 11.5, 6); body.add(glow);
  g.userData = { body, legs }; return g;
}
