// Party Town, shots 3-5: the rule of three. "They party on weekdays. They party on weekends. They party at the library."
// Each build returns { scene, ...chars }; each act(set, lt, t) is a pure function of time (lt = time since shot start).
import { THREE, rbox, mat, avatar, dance, resetPose, sign, canvasTex, smallSet, gradientBg, plankTex, SHIRTS, emis, clamp01, smooth, D2R, blinkAt } from '../lib.js';

// ---------- shared helpers ----------
// userData.body marks solids for the preview's intersection check (the film ignores it)
const tag = (o, id) => { o.traverse((m) => { if (m.isMesh) m.userData.body = id; }); return o; };
const put = (parent, m, x, y, z, id = 'static') => { m.position.set(x, y, z); parent.add(m); if (id) tag(m, id); return m; };
const frac = (x) => x - Math.floor(x);
const hatTexs = new Map();
function hatTex(col) {
  if (!hatTexs.has(col)) hatTexs.set(col, canvasTex(128, 128, (g) => {
    g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffffff';
    for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 32, 128); g.lineTo(i * 32 + 14, 128); g.lineTo(i * 32 + 14 + 64, 0); g.lineTo(i * 32 + 64, 0); g.closePath(); g.fill(); }
    g.fillStyle = '#F8F30C'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc((i * 47) % 128, (i * 71) % 128, 5, 0, 7); g.fill(); }
  }));
  return hatTexs.get(col);
}
function partyHat(c, col, tilt = 0) {
  const g = new THREE.Group(); g.position.y = 1.1; g.rotation.z = tilt; c.head.add(g);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.0, 28), new THREE.MeshStandardMaterial({ map: hatTex(col), roughness: 0.6 }));
  cone.position.y = 0.5; cone.castShadow = true; g.add(cone);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), mat('#ffffff', { knit: true })); pom.position.y = 1.02; pom.castShadow = true; g.add(pom);
  return g;
}
function tie(c, col) {
  put(c.torso, rbox(0.32, 1.25, 0.06, col, { radius: 0.02 }), 0, 1.13, 0.53, null);
  put(c.torso, rbox(0.38, 0.28, 0.08, col, { radius: 0.03 }), 0, 1.84, 0.54, null);
  for (const s of [1, -1]) { const cl = put(c.torso, rbox(0.46, 0.2, 0.05, '#ffffff', { radius: 0.02 }), s * 0.3, 1.88, 0.525, null); cl.rotation.z = s * 0.45; }
}
// pose: lib dance, optional "arms up" variant (narrower: for tight spots), facing toward the camera
function groove(c, t, o) {
  resetPose(c);
  const sway = (o.sway ?? 0.12) * Math.sin(t * Math.PI * 1.2 + o.seed);
  c.root.position.set(o.x + sway, o.y ?? 0, o.z); c.root.rotation.y = (o.yaw ?? 0) + 0.06 * Math.sin(t * 2.4 + o.seed);
  dance(c, t, o.seed, o.amp ?? 1);
  if (o.up) { const b = t * 2.4 * Math.PI + o.seed, lo = o.up === true ? 148 : o.up; c.armL.rotation.z = (lo + (174 - lo) * Math.abs(Math.sin(b))) * D2R; c.armR.rotation.z = -(lo + (174 - lo) * Math.abs(Math.cos(b))) * D2R; }
  c.setFace(blinkAt(t, o.seed) ? 'blink' : (o.face || 'grin'));
}
// mirror ball: one tile per flat facet, faintly self-lit so it sparkles without an env map
function discoBall(r, rope) {
  const g = new THREE.Group();
  const tex = canvasTex(512, 256, (x) => {
    for (let i = 0; i < 32; i++) for (let j = 0; j < 16; j++) {
      const v = (Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1; const k = Math.abs(v);
      x.fillStyle = k > 0.93 ? ['#FF6FB5', '#6FE3FF', '#FFE66F'][(i + j) % 3] : `hsl(215,12%,${45 + k * 50}%)`;
      x.fillRect(i * 16, j * 16, 15, 15);
    }
  });
  const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.45, metalness: 0.4, roughness: 0.2, flatShading: true });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), m); ball.castShadow = true; g.add(ball);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, rope, 6), mat('#222222')); cord.position.y = r + rope / 2; g.add(cord);
  return { g, ball };
}
// streamers hanging from a point, twisting and swaying
function streamer(parent, x, y, z, col, len) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const geo = new THREE.PlaneGeometry(0.28, len, 1, 12); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const yy = p.getY(i); const a = (yy / len) * Math.PI * 3; p.setX(i, p.getX(i) * Math.cos(a)); p.setZ(i, p.getX(i) * Math.sin(a) * 0.9 + 0.001 * i); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.7 })); m.position.y = -len / 2; g.add(m);
  return g;
}

// ---------- 1. office: "They party on weekdays." ----------
const DESK = 2.4; // desk top height: a dancer on a desk stands at root y = DESK
function desk(parent, x, z, w, d) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  put(g, rbox(w, 0.24, d, '#D9B48A'), 0, DESK - 0.12, 0);
  for (const s of [1, -1]) put(g, rbox(0.22, DESK - 0.24, d - 0.3, '#9AA3AE'), s * (w / 2 - 0.3), (DESK - 0.24) / 2, 0);
  put(g, rbox(w - 0.8, 1.2, 0.1, '#9AA3AE'), 0, 1.5, -d / 2 + 0.3);
  return g;
}
let screenTex;
function monitor(parent, x, z, rotY = 0) {
  screenTex ||= canvasTex(320, 200, (g) => {
    g.fillStyle = '#132B4F'; g.fillRect(0, 0, 320, 200);
    g.fillStyle = '#ffffff'; g.font = '900 30px "Segoe UI Black", sans-serif'; g.fillText('PARTY KPI', 16, 38);
    [40, 62, 90, 120, 150].forEach((h, i) => { g.fillStyle = SHIRTS[i]; g.fillRect(28 + i * 56, 188 - h, 38, h); });
    g.strokeStyle = '#F8F30C'; g.lineWidth = 6; g.beginPath(); g.moveTo(30, 150); g.lineTo(110, 120); g.lineTo(190, 100); g.lineTo(300, 40); g.stroke();
  });
  const g = new THREE.Group(); g.position.set(x, DESK, z); g.rotation.y = rotY; parent.add(g);
  put(g, rbox(0.9, 0.08, 0.6, '#2B2D30'), 0, 0.04, 0);
  put(g, rbox(0.2, 0.7, 0.18, '#2B2D30'), 0, 0.42, -0.08);
  put(g, rbox(2.0, 1.3, 0.16, '#2B2D30', { radius: 0.05 }), 0, 1.35, -0.06);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.14), new THREE.MeshBasicMaterial({ map: screenTex })); scr.position.set(0, 1.35, 0.035); g.add(scr);
  return g;
}
function calendarTex() {
  return canvasTex(1024, 640, (g) => {
    g.fillStyle = '#FFFDF6'; g.fillRect(0, 0, 1024, 640);
    g.fillStyle = '#D93A2E'; g.fillRect(0, 0, 1024, 150);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.font = '900 96px "Segoe UI Black", sans-serif'; g.fillText('THIS WEEK', 512, 80);
    ['MON', 'TUE', 'WED', 'THU', 'FRI'].forEach((d, i) => {
      const cx = 104 + i * 204;
      g.fillStyle = '#222'; g.font = '900 64px "Segoe UI Black", sans-serif'; g.fillText(d, cx, 230);
      g.strokeStyle = '#ddd'; g.lineWidth = 4; g.strokeRect(cx - 100, 180, 200, 440);
      g.strokeStyle = '#E1335D'; g.lineWidth = 12; g.beginPath(); g.ellipse(cx, 230, 92, 52, -0.08, 0, Math.PI * 2); g.stroke();
      // party sticker: a striped hat with a star burst behind
      g.save(); g.translate(cx, 440);
      g.fillStyle = SHIRTS[(i + 2) % 8]; g.beginPath(); for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2, r = k % 2 ? 50 : 82; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill();
      g.fillStyle = SHIRTS[i]; g.beginPath(); g.moveTo(0, -60); g.lineTo(40, 50); g.lineTo(-40, 50); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, -64, 13, 0, 7); g.fill();
      g.restore();
      g.fillStyle = '#E1335D'; g.font = '900 46px "Segoe UI Black", sans-serif'; g.fillText('PARTY', cx, 575);
    });
  });
}
function windowTex() {
  return canvasTex(256, 384, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#5BA8E0'); gr.addColorStop(1, '#CDE9F7'); g.fillStyle = gr; g.fillRect(0, 0, 256, 384);
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(70, 80, 46, 18, 0, 0, 7); g.ellipse(100, 70, 34, 20, 0, 0, 7); g.fill();
    [[0, 230, 60], [56, 180, 50], [100, 260, 70], [168, 150, 48], [210, 210, 46]].forEach(([x, y, w], i) => {
      g.fillStyle = ['#9FB4C8', '#8AA2B8', '#A9BCCD', '#93A9BE', '#9DB2C6'][i]; g.fillRect(x, y, w, 384 - y);
      g.fillStyle = 'rgba(255,255,255,0.55)'; for (let yy = y + 12; yy < 384; yy += 22) for (let xx = x + 8; xx < x + w - 8; xx += 14) g.fillRect(xx, yy, 7, 10);
    });
  });
}
export function buildOffice() {
  const s = smallSet(new THREE.Color('#DDE6EC'), '#8E9AA6', { hemi: 1.05, keyI: 2.2, sky: '#EAF2FA', ground: '#8a8478' });
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: '#7E8C9A', roughness: 1, map: canvasTex(256, 256, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#d8d8d8'; g.lineWidth = 3; for (let i = 0; i <= 256; i += 64) { g.strokeRect(i, 0, 64, 256); g.strokeRect(0, i, 256, 64); } }) }));
  carpet.material.map.wrapS = carpet.material.map.wrapT = THREE.RepeatWrapping; carpet.material.map.repeat.set(8, 6);
  carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.005, 0); carpet.receiveShadow = true; s.add(carpet);
  const wallM = mat('#EDE6D6', { r: 0.9 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), wallM); back.position.set(0, 8, -8); back.receiveShadow = true; s.add(back);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), mat('#F4F2EC')); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 14, 0); s.add(ceil);
  put(s, rbox(40, 0.6, 0.2, '#B8AE9A'), 0, 0.3, -7.9, null);
  // windows: daylight city view, with frames and a warm sun patch
  const wt = windowTex();
  for (const x of [-5.6, 5.6]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 6), new THREE.MeshBasicMaterial({ map: wt })); w.position.set(x, 6.6, -7.97); s.add(w);
    for (const [fw, fh, fx, fy] of [[4.9, 0.3, 0, 3.15], [4.9, 0.3, 0, -3.15], [0.3, 6.6, 2.35, 0], [0.3, 6.6, -2.35, 0], [0.2, 6, 0, 0], [4.4, 0.2, 0, 0.9]]) put(s, rbox(fw, fh, 0.24, '#F7F5F0'), x + fx, 6.6 + fy, -7.85, null);
  }
  // calendar: the gag of the shot, pinned up high and centre
  put(s, rbox(5.2, 3.5, 0.12, '#3A3F4B'), 0, 11.0, -7.92, null);
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 3.12), new THREE.MeshStandardMaterial({ map: calendarTex(), roughness: 0.8 })); cal.position.set(0, 11.0, -7.84); s.add(cal);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), mat('#E1335D')); pin.position.set(0, 12.65, -7.8); s.add(pin);
  // ceiling light panels with crepe streamers and a small mirror ball
  const swing = [];
  for (const [x, z] of [[-4.5, -3], [4.5, -3], [-4.5, 3], [4.5, 3]]) {
    put(s, rbox(3.6, 0.22, 1.2, '#D7D9DC'), x, 13.85, z, null);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.95), emis('#FFFDF2')); glow.rotation.x = Math.PI / 2; glow.position.set(x, 13.73, z); s.add(glow);
    for (let i = 0; i < 4; i++) swing.push(streamer(s, x - 1.5 + i, 13.72, z + (i % 2 ? 0.35 : -0.35), SHIRTS[(i + (x > 0 ? 2 : 5) + (z > 0 ? 1 : 0)) % 8], 1.4 + ((i * 7) % 3) * 0.35));
  }
  const disco = discoBall(0.6, 1.6); disco.g.position.set(3.4, 11.8, -1); s.add(disco.g);
  // desks, monitors, the water cooler
  desk(s, 0.4, 0, 5.4, 2.6); monitor(s, -1.2, -0.65, 0.15);
  put(s, rbox(0.8, 0.3, 0.6, '#ffffff'), 2.65, DESK + 0.15, -0.9); // paper stack
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.4, 16), mat('#E1335D')); put(s, mug, -1.8, DESK + 0.2, 0.6); mug.castShadow = true;
  desk(s, -3.8, -4.6, 5.0, 2.6); monitor(s, -5.1, -5.2, 0.25);
  desk(s, 4.6, -4.6, 5.0, 2.6); monitor(s, 3.6, -5.2, -0.15); monitor(s, 5.7, -5.2, -0.3);
  const cooler = new THREE.Group(); cooler.position.set(-6.6, 0, -2.2); s.add(cooler);
  put(cooler, rbox(1.3, 2.9, 1.3, '#E9ECEF'), 0, 1.45, 0);
  put(cooler, rbox(0.5, 0.25, 0.2, '#1D79D9'), 0, 2.2, 0.72);
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.5, 28), new THREE.MeshStandardMaterial({ color: '#7FC4F0', roughness: 0.15, transparent: true, opacity: 0.75 })); put(cooler, bottle, 0, 3.65, 0);
  // the workers: shirts and ties
  const worker = (shirt, tieC, pants, extra, hat) => { const c = avatar({ shirt, pants, shoe: '#2B2D30', extra }); tie(c, tieC); if (hat) partyHat(c, hat, 0.12); s.add(c.root); return c; };
  const boss = worker('#F3F4F6', '#E1335D', '#2A3446', 'glasses', '#1D79D9'); // on the front desk
  const backer = worker('#CFE3F7', '#F8C34A', '#3B414A', '', '#E1335D'); // on the back-left desk
  const left = worker('#F6E7C8', '#1D79D9', '#4A3426', 'stache', null);
  const right = worker('#D8F0DD', '#9B5DE5', '#2A3446', '', '#F8C34A');
  const cast = { boss, back: backer, left, right }; Object.entries(cast).forEach(([k, c]) => tag(c.root, k));
  // papers
  const paperTex = canvasTex(64, 84, (g) => { g.fillStyle = '#fdfcf6'; g.fillRect(0, 0, 64, 84); g.fillStyle = '#9aa4b2'; for (let y = 12; y < 76; y += 9) g.fillRect(8, y, 40 + ((y * 7) % 12), 3); });
  const paperGeo = new THREE.PlaneGeometry(0.55, 0.72); const paperMat = new THREE.MeshStandardMaterial({ map: paperTex, side: THREE.DoubleSide, roughness: 0.9 });
  const papers = Array.from({ length: 44 }, (_, i) => { const m = new THREE.Mesh(paperGeo, paperMat); m.castShadow = true; m.userData.body = 'paper' + i; s.add(m); return m; });
  return { scene: s, ...cast, papers, swing, disco };
}
export function actOffice(S, lt, t) {
  groove(S.boss, t, { x: 1.0, y: DESK, z: 0.45, seed: 0.3 });
  groove(S.back, t, { x: -3.4, y: DESK, z: -4.1, seed: 2.1, yaw: 0.1, up: true });
  groove(S.left, t, { x: -3.0, z: -2.4, seed: 1.2, up: true, yaw: 0.1 });
  groove(S.right, t, { x: 4.8, z: -1.0, seed: 3.4, yaw: -0.1, up: true });
  // papers drift down in lanes that miss everyone: between the desk rows and in front of the dancers
  // papers flutter down behind everyone (clear of the calendar) and in the gap between the desk rows, never across a face
  S.papers.forEach((m, i) => {
    const mid = i % 3 === 0; const f = frac(t * (mid ? 0.42 : 0.3) + i * 0.618); const u = (i * 0.37) % 1;
    const x = mid ? 0.5 + u * 1.9 + Math.sin(t * 1.7 + i) * 0.2 : (u < 0.5 ? -1 : 1) * (3 + (u % 0.5) * 6.4) + Math.sin(t * 1.7 + i) * 0.3;
    const z = mid ? -2.6 + Math.sin(t + i) * 0.15 : -6.6 - (i % 3) * 0.25;
    m.position.set(x, (mid ? 8.6 : 13.2) * (1 - f), z);
    m.rotation.set(Math.sin(t * 2.3 + i) * 1.1, t * 1.6 + i, Math.sin(t * 1.9 + i * 2) * 0.8);
    m.scale.setScalar(smooth(clamp01(f * (mid ? 6 : 10))) * smooth(clamp01((1 - f) * 12)));
  });
  S.swing.forEach((g, i) => { g.rotation.z = Math.sin(t * 2.2 + i) * 0.12; g.rotation.y = t * 0.8 + i; });
  S.disco.g.rotation.y = t * 1.4;
}
export const CAM_OFFICE = [[0.4, 10.0, 27], [0.2, 9.7, 24.5], [0, 5.6, -2], [0, 5.7, -2], 44];

// ---------- 2. weekend: "They party on weekends." ----------
const CF = 1.3; // bouncy castle floor height
function castleBannerTex() {
  return canvasTex(1024, 256, (g) => {
    g.fillStyle = '#FFF6D6'; g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = '#1D79D9'; g.lineWidth = 18; g.strokeRect(9, 9, 1006, 238);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 170px "Segoe UI Black", sans-serif';
    g.fillStyle = '#E1335D'; g.fillText('SAT', 270, 136); g.fillStyle = '#1D79D9'; g.fillText('SUN', 754, 136);
    g.fillStyle = '#F8C34A'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k / 10) * Math.PI * 2, r = k % 2 ? 34 : 78; g.lineTo(512 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.closePath(); g.fill();
  });
}
function balloon(parent, x, y, z, col, len) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), new THREE.MeshStandardMaterial({ color: col, roughness: 0.25 })); b.scale.set(1, 1.18, 1); b.position.y = len; b.castShadow = true; g.add(b);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.16, 8), mat(col)); knot.position.y = len - 0.68; g.add(knot);
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, len - 0.7, 4), mat('#ffffff')); str.position.y = (len - 0.7) / 2; g.add(str);
  return g;
}
export function buildWeekend() {
  const s = smallSet(gradientBg('#3D9BE0', '#BFE3F7'), '#5CC45E', { hemi: 1.0, keyI: 2.6, sky: '#CFE8FA', ground: '#5E8A4C' });
  // the block behind: picket fence, houses, trees
  for (let x = -16; x <= 16; x += 1.1) put(s, rbox(0.55, 2.4, 0.2, '#ffffff'), x, 1.2, -10, null);
  for (const y of [0.8, 1.9]) put(s, rbox(34, 0.25, 0.15, '#ffffff'), 0, y, -10.15, null);
  for (const [x, col, rc] of [[-10, '#F2C29B', '#C2453A'], [0, '#A4C8E8', '#7A3B3B'], [10, '#E8D9A4', '#3F6B8A']]) {
    put(s, rbox(8, 7, 5, col, { knit: true }), x, 3.5, -16, null);
    put(s, rbox(9, 1.2, 6, rc), x, 7.6, -16, null);
    for (const dx of [-2, 2]) { put(s, rbox(1.8, 1.8, 0.2, '#2E4A66'), x + dx, 4.6, -13.45, null); }
  }
  const tree = (x, z, r) => { put(s, rbox(0.7, 4, 0.7, '#7A4E2E'), x, 2, z, null); for (const [dx, dy, k] of [[0, 0, 1], [0.9, -0.5, 0.7], [-0.9, -0.4, 0.75]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r * k, 20, 14), mat('#3E9B44', { r: 0.9 })); m.position.set(x + dx * r, 4.6 + dy * r, z); m.castShadow = true; s.add(m); } };
  tree(-13, -12, 2.2); tree(14, -11.5, 2.4);
  // bouncy castle: base, puffy walls of capsules, four jiggling towers, banner arch
  const castle = new THREE.Group(); castle.position.set(0, 0, -2); s.add(castle);
  put(castle, rbox(10.4, 1.2, 7.4, '#1D79D9', { radius: 0.45 }), 0, 0.6, 0);
  put(castle, rbox(9.6, 0.12, 6.6, '#F8C34A', { radius: 0.05 }), 0, CF - 0.06 + 0.02, 0); // pad: top at CF + 0.02 (bouncers land at CF)
  const tube = (len, col) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, len, 8, 16), mat(col, { r: 0.45 })); m.castShadow = true; m.receiveShadow = true; return m; };
  for (let i = 0; i < 9; i++) put(castle, tube(3.8, i % 2 ? '#F8C34A' : '#E1335D'), -3.6 + i * 0.9, CF + 2.3, -3.1);
  for (const sx of [1, -1]) for (let i = 0; i < 5; i++) put(castle, tube(2.2, i % 2 ? '#F8C34A' : '#E1335D'), sx * 4.6, CF + 1.5, -2.2 + i * 0.85);
  const towers = [];
  for (const [x, z] of [[-4.6, -3.1], [4.6, -3.1], [-4.6, 2.9], [4.6, 2.9]]) {
    const tw = new THREE.Group(); tw.position.set(x, CF, z); castle.add(tw); towers.push(tw);
    const front = z > 0; const h = front ? 3.4 : 9.3;
    put(tw, new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, h, 28), mat('#E1335D', { r: 0.45 })), 0, h / 2, 0);
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; put(tw, new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), mat('#F8C34A', { r: 0.45 })), Math.cos(a) * 0.62, h + 0.1, Math.sin(a) * 0.62); }
    put(tw, new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.6, 24), mat('#1D79D9', { r: 0.45 })), 0, h + 1.0, 0);
    tw.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    balloon(tw, 0, h + 1.8, 0, SHIRTS[(towers.length * 3 + 1) % 8], 1.6);
    balloon(tw, front ? (x < 0 ? -0.7 : 0.7) : 0.5, h + 1.4, 0.3, SHIRTS[(towers.length * 3 + 4) % 8], 1.9);
  }
  // arch between the tall back towers carries the banner, above the bouncers' reach
  put(castle, rbox(8.6, 2.0, 0.7, '#E1335D', { radius: 0.3 }), 0, CF + 10.6, -3.1);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.7), new THREE.MeshStandardMaterial({ map: castleBannerTex(), roughness: 0.7 })); banner.position.set(0, CF + 10.6, -2.73); castle.add(banner);
  put(castle, tube(7.6, '#F8C34A'), 0, CF + 0.35, 3.15).rotation.z = Math.PI / 2; // front lip
  // BBQ: kettle grill, sausages, smoke
  const bbq = new THREE.Group(); bbq.position.set(3.6, 0, 5.9); s.add(bbq);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.5; const l = put(bbq, rbox(0.14, 2.3, 0.14, '#2B2D30'), Math.cos(a) * 0.5, 1.1, Math.sin(a) * 0.5); l.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); }
  put(bbq, new THREE.Mesh(new THREE.SphereGeometry(0.95, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2B2D30', roughness: 0.4, side: THREE.DoubleSide })), 0, 2.45, 0);
  const coals = new THREE.Mesh(new THREE.CircleGeometry(0.88, 28), emis('#FF7A2E')); coals.rotation.x = -Math.PI / 2; coals.position.y = 2.25; bbq.add(coals);
  const grate = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.03, 28), new THREE.MeshStandardMaterial({ color: '#888', wireframe: true })); grate.position.y = 2.42; bbq.add(grate);
  for (let k = 0; k < 4; k++) { const sg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.6, 4, 8), mat('#A8432A', { r: 0.5 })); sg.rotation.z = Math.PI / 2; sg.position.set(0, 2.53, -0.45 + k * 0.3); bbq.add(sg); }
  const smokeMat = new THREE.MeshStandardMaterial({ color: '#ECEBE6', transparent: true, opacity: 0.5, roughness: 1, depthWrite: false });
  const smoke = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), smokeMat); bbq.add(m); return m; });
  // people: two bouncing on the castle, two on the lawn (one at the grill), two neighbours behind the fence
  const folk = (shirt, pants, o = {}) => { const c = avatar({ shirt, pants, shoe: '#222', short: true, ...o }); s.add(c.root); return c; };
  const bounceL = folk('#F8C34A', '#2A3446'); partyHat(bounceL, '#9B5DE5', 0.15);
  const bounceR = folk('#2EC4B6', '#4A3426', { cap: '#E1335D' });
  const lawn = folk('#F15BB5', '#2A3446', { extra: 'shades' }); partyHat(lawn, '#1D79D9', -0.12);
  const griller = folk('#3FB06B', '#22262E', { extra: 'stache' }); partyHat(griller, '#E1335D', 0.1);
  put(griller.torso, rbox(1.5, 1.7, 0.06, '#ffffff', { radius: 0.03 }), 0, 0.85, 0.53, null); // apron
  const spat = new THREE.Group(); griller.armL.add(spat); spat.position.set(0, -2.05, 0.1); spat.rotation.x = Math.PI;
  put(spat, rbox(0.1, 1.1, 0.1, '#5a3a22'), 0, 0.55, 0, null); put(spat, rbox(0.5, 0.45, 0.06, '#C9CED6', { r: 0.3 }), 0, 1.25, 0, null);
  const cast = { bounceL, bounceR, lawn, griller }; Object.entries(cast).forEach(([k, c]) => tag(c.root, k));
  return { scene: s, ...cast, towers, smoke, castle };
}
function bounce(c, t, o) {
  resetPose(c);
  const u = frac(t * o.rate + o.phase); const h = o.h * 4 * u * (1 - u); const air = clamp01(h / 0.45);
  c.root.position.set(o.x, CF + h, o.z); c.root.rotation.y = o.yaw ?? 0;
  c.legL.rotation.x = 0.32 * air; c.legR.rotation.x = -0.32 * air;
  c.armL.rotation.z = (150 + 26 * air) * D2R; c.armR.rotation.z = -(150 + 26 * air) * D2R;
  c.torso.rotation.z = 0.08 * Math.sin(t * 4 + o.phase * 6);
  c.head.rotation.x = -0.15 * air;
  c.setFace(air > 0.5 ? 'grin' : 'smile');
  return u;
}
export function actWeekend(S, lt, t) {
  bounce(S.bounceL, t, { x: -1.5, z: -0.9, rate: 0.9, phase: 0.1, h: 2.1, yaw: 0.08 });
  bounce(S.bounceR, t, { x: 1.6, z: -3.0, rate: 0.9, phase: 0.6, h: 2.3, yaw: -0.08 });
  groove(S.lawn, t, { x: -2.1, z: 7.0, seed: 0.9, yaw: 0.06, up: true });
  groove(S.griller, t, { x: 1.4, z: 5.4, seed: 2.2, face: 'smile' });
  S.griller.armL.rotation.z = (140 + 22 * Math.abs(Math.sin(t * 2.4 * Math.PI + 2.2))) * D2R; // spatula waved overhead, the grill beside him
  S.towers.forEach((tw, i) => { tw.rotation.z = 0.03 * Math.sin(t * 5.5 + i * 1.3); tw.rotation.x = 0.025 * Math.sin(t * 4.3 + i); });
  S.smoke.forEach((m, i) => { const f = frac(t * 0.5 + i / 7); m.position.set(0.2 + f * 0.9 + Math.sin(f * 5 + i) * 0.2, 2.7 + f * 3.0, Math.cos(i * 2) * 0.25); m.scale.setScalar(0.4 + f * 1.3); m.material.opacity = 0.5; m.visible = f < 0.92; });
}
export const CAM_WEEKEND = [[0, 9.6, 29], [0.3, 9.3, 26], [0, 5.0, -2], [0.2, 5.1, -2], 44];

// ---------- 3. library: "They party at the library." ----------
const bookTex = () => canvasTex(64, 64, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#E6CF86'; g.fillRect(0, 8, 64, 5); g.fillRect(0, 50, 64, 5); });
function bookshelf(parent, x, z, rotY, w, h, d, rows, seed) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  const wood = '#6E4426';
  for (const s of [1, -1]) put(g, rbox(0.26, h, d, wood), s * (w / 2 - 0.13), h / 2, 0);
  put(g, rbox(w, h, 0.14, '#4E2F1A'), 0, h / 2, -d / 2 + 0.07);
  const pitch = (h - 0.24) / rows;
  for (let i = 0; i <= rows; i++) put(g, rbox(w - 0.1, 0.22, d, wood), 0, 0.11 + i * pitch, 0);
  let r = seed * 9301 + 49297; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const books = [];
  for (let row = 0; row < rows; row++) {
    let bx = -w / 2 + 0.3; const y0 = 0.22 + row * pitch;
    while (true) {
      const bw = 0.2 + rnd() * 0.22; if (bx + bw > w / 2 - 0.3) break;
      if (rnd() < 0.06) { bx += 0.3; continue; }
      const bh = (pitch - 0.22) * (0.68 + rnd() * 0.28); const bd = d * (0.62 + rnd() * 0.15);
      books.push([bx + bw / 2, y0 + bh / 2, -d / 2 + 0.16 + bd / 2, bw - 0.02, bh, bd, ['#C0392B', '#1F6FB2', '#E2A72E', '#2E8B57', '#8E44AD', '#D35400', '#16A085', '#F1E3C0', '#2C3E50', '#E1335D'][Math.floor(rnd() * 10)]]);
      bx += bw;
    }
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: bookTex(), roughness: 0.75 }), books.length);
  const m4 = new THREE.Matrix4(); const col = new THREE.Color();
  books.forEach(([bx, by, bz, bw, bh, bd, c], i) => { m4.makeScale(bw, bh, bd).setPosition(bx, by, bz); im.setMatrixAt(i, m4); im.setColorAt(i, col.set(c)); });
  im.castShadow = true; im.receiveShadow = true; g.add(im);
  return g;
}
function shhTex() {
  return canvasTex(512, 300, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 300); g.strokeStyle = '#D93A2E'; g.lineWidth = 22; g.strokeRect(11, 11, 490, 278);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#D93A2E'; g.font = '900 170px "Segoe UI Black", sans-serif'; g.fillText('SHH!', 256, 158);
  });
}
export function buildLibrary() {
  const s = new THREE.Scene(); s.background = new THREE.Color('#1A1424');
  s.add(new THREE.HemisphereLight('#C9B8E8', '#3a2a20', 0.75));
  const key = new THREE.DirectionalLight('#FFE2C0', 1.3); key.position.set(-8, 16, 14); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80 }); s.add(key);
  const fT = plankTex('#8A5A36', 'rgba(40,20,10,0.4)', 10); fT.wrapS = fT.wrapT = THREE.RepeatWrapping; fT.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), new THREE.MeshStandardMaterial({ map: fT, roughness: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), mat('#7B2A3A', { r: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.01, 1); rug.receiveShadow = true; s.add(rug);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(50, 30), mat('#3B2E4A')); wall.position.set(0, 15, -7.2); wall.receiveShadow = true; s.add(wall);
  // back wall of shelves, two aisles of shelves either side
  for (const [x, sd] of [[-4.3, 1], [0, 2], [4.3, 3]]) bookshelf(s, x, -6.4, 0, 4.3, 9.5, 1.4, 6, sd);
  for (const [sx, sd] of [[-1, 4], [1, 5]]) { bookshelf(s, sx * 5.9, -2.4, -sx * Math.PI / 2, 5.6, 8, 1.4, 5, sd); }
  const quiet = sign([['QUIET PLEASE', 84, '#F3E9D2', 64]], 5.6, 0.7, { w: 1024, h: 128, bg: '#2A1E16' }); quiet.position.set(0, 10.25, -7.15); s.add(quiet);
  // mirror ball with colored beams and moving light pools
  const disco = discoBall(1.05, 3); disco.g.position.set(-2.2, 11.4, 1.5); s.add(disco.g);
  const glow = new THREE.PointLight('#ffffff', 10, 10, 1.5); glow.position.set(-2.2, 9.8, 3.0); s.add(glow);
  const fill = new THREE.PointLight('#FFD9A8', 14, 11, 1.5); fill.position.set(1.5, 7.5, -1.5); s.add(fill); // keeps the back reader's face lit between sweeps
  const spots = ['#FF4FA3', '#3FD8FF', '#FFE14F', '#8C6CFF', '#5CFF9D'].map((c) => {
    const sp = new THREE.SpotLight(c, 170, 40, 0.13, 0.45, 1.3); sp.position.copy(disco.g.position); s.add(sp, sp.target);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    beam.geometry.translate(0, -0.5, 0); s.add(beam);
    return { sp, beam };
  });
  // the librarian: cardigan, glasses, bun, the SHH! sign; two readers
  const lib = avatar({ shirt: '#8B5E83', sleeve: '#8B5E83', pants: '#3B414A', shoe: '#5a3a22', extra: 'glasses' });
  put(lib.torso, rbox(0.7, 1.96, 0.06, '#F3E9D2', { radius: 0.02 }), 0, 1.0, 0.52, null); // blouse in the open cardigan
  for (let k = 0; k < 3; k++) put(lib.torso, new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat('#F8C34A')), 0.48, 0.5 + k * 0.5, 0.53, null);
  put(lib.head, rbox(1.06, 0.3, 1.06, '#9AA0A6', { radius: 0.12 }), 0, 1.13, -0.02, null);
  put(lib.head, new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), mat('#9AA0A6', { knit: true })), 0, 0.95, -0.62, null);
  const shh = new THREE.Group(); lib.armL.add(shh); shh.position.set(0, -2.05, 0);
  put(shh, rbox(0.14, 1.3, 0.14, '#7A4E2E'), 0, 0.65, 0, null);
  put(shh, rbox(2.1, 1.3, 0.12, '#D93A2E', { radius: 0.05 }), 0, 1.75, 0, null);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.18), new THREE.MeshStandardMaterial({ map: shhTex(), roughness: 0.6 })); face.position.set(0, 1.75, 0.065); shh.add(face);
  s.add(lib.root);
  const readA = avatar({ shirt: '#2EC4B6', short: true, pants: '#2A3446', shoe: '#222' }); partyHat(readA, '#F8C34A', 0.12);
  const readB = avatar({ shirt: '#FF8C42', pants: '#4A3426', shoe: '#222', extra: 'shades' }); partyHat(readB, '#E1335D', -0.1);
  const book = new THREE.Group(); readA.armL.add(book); book.position.set(0, -2.15, 0.1);
  put(book, rbox(1.0, 0.7, 0.14, '#1F6FB2', { radius: 0.03 }), 0, 0, 0, null);
  s.add(readA.root, readB.root);
  const cast = { librarian: lib, readA, readB }; Object.entries(cast).forEach(([k, c]) => tag(c.root, k));
  return { scene: s, ...cast, shh, disco, spots };
}
export function actLibrary(S, lt, t) {
  const L = S.librarian;
  groove(L, t, { x: -0.2, z: 2.6, seed: 0.4, amp: 0.85, face: 'grin' });
  L.armR.rotation.z = -(25 + 20 * Math.abs(Math.sin(t * 2.4 * Math.PI + 0.4))) * D2R; // free hand low on the beat, clear of the readers
  L.armL.rotation.z = (162 + 7 * Math.sin(t * 2.4 * Math.PI)) * D2R; // sign held high, wagging on the beat
  S.shh.rotation.z = -(L.armL.rotation.z + L.torso.rotation.z) + 0.12 * Math.sin(t * 2.4 * Math.PI); // stays upright
  groove(S.readA, t, { x: -2.4, z: -1.6, seed: 1.6, up: 160, yaw: 0.1 });
  groove(S.readB, t, { x: 0.8, z: -4.2, seed: 2.9, up: true, yaw: -0.08 });
  S.disco.ball.rotation.y = t * 1.3;
  const o = S.disco.g.position;
  S.spots.forEach(({ sp, beam }, i) => {
    const a = t * 1.3 + (i / S.spots.length) * Math.PI * 2; const r = 4 + (i % 2) * 1.5;
    const tgt = new THREE.Vector3(Math.cos(a) * r, i % 3 === 0 ? 0 : 3.5 + (i % 2) * 2.5, -1 + Math.sin(a) * r * 0.9);
    if (tgt.y > 0) tgt.z = -5.6; // land on the back shelves
    sp.target.position.copy(tgt);
    const dir = tgt.clone().sub(o); const len = dir.length();
    beam.position.copy(o); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
    const rad = Math.tan(sp.angle) * len; beam.scale.set(rad, len, rad);
  });
}
export const CAM_LIBRARY = [[-0.4, 11, 23], [0.2, 10.6, 20.5], [0, 4.8, -1], [0.2, 4.9, -1], 44];
