// Stair Town sets: the tower (spiral stairs round a concrete core, a glass elevator beside it, the lobby at the
// bottom, the party roof on top), the elevator-door floors (office, gym), and the mailman's floor-40 door.
// Every state function is a pure function of time.
import { THREE, avatar, rbox, mat, emis, canvasTex, gradientBg, textTex, sign, lights, stopwatch, COL, SHIRTS, clamp01, smooth, lerp, dance, dog, D2R } from '../party-town/lib.js';
import { makeHero, aimArm, walkCycle } from '../party-town/sets/club.js';

export const FH = 9.6, RISE = FH / 4, RP = 5.1, D0 = 2.1, TR = 1.5, SIDE = 2 * RP, NF = 6, ROOF = NF * FH, CORE = 3.0;
export const SHAFT = { x: 15, w: 10, d: 8 }; // glass elevator shaft centre x, width, depth
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

// ---------- the spiral path: P = distance along the stair centre line (4 sides per floor) ----------
const START = [[-RP, RP], [RP, RP], [RP, -RP], [-RP, -RP]], DIR = [[1, 0], [0, -1], [-1, 0], [0, 1]];
export function stairAt(P) {
  const k = Math.floor(P / SIDE), d = P - k * SIDE, s = ((k % 4) + 4) % 4;
  let y = k * RISE; for (let j = 0; j < 4; j++) y += (RISE / 4) * smooth(clamp01((d - (D0 + TR * j) + 0.3) / 0.6));
  let yaw = (Math.PI / 2) * (1 + k);
  if (d > SIDE - D0) yaw += (Math.PI / 4) * smooth((d - (SIDE - D0)) / D0); else if (d < D0) yaw -= (Math.PI / 4) * (1 - smooth(d / D0));
  return { pos: [START[s][0] + DIR[s][0] * d, y, START[s][1] + DIR[s][1] * d], yaw };
}
export const floorP = (n) => n * 4 * SIDE; // P at the foot of floor n (front-left corner)

function buildStairs(s) {
  const concrete = '#DDD6C9', tread = '#E9E3D6';
  const core = rbox(CORE * 2, ROOF, CORE * 2, concrete, { radius: 0.05 }); core.position.y = ROOF / 2; s.add(core);
  for (let k = 0; k < NF * 4; k++) {
    const sd = k % 4, base = k * RISE, [sx, sz] = START[sd], [dx, dz] = DIR[sd];
    const put = (d0, d1, top, col) => { // a box spanning d0..d1 along the side, the full stair width across it
      const len = d1 - d0, mid = (d0 + d1) / 2, th = 0.9;
      const b = rbox(dx ? len : 4.2, th, dz ? len : 4.2, col, { radius: 0.06 }); b.position.set(sx + dx * mid, top - th / 2, sz + dz * mid); s.add(b);
    };
    for (let j = 0; j < 4; j++) put(D0 + TR * j, D0 + TR * (j + 1), base + RISE * (j + 1) / 4, j % 2 ? tread : '#DCD5C6');
    put(SIDE - D0, SIDE + D0, base + RISE, '#CFC8B8'); // corner landing (the end of this side and the start of the next)
  }
}

// ---------- elevator ----------
function buildElevator(s) {
  const steel = '#3B414A', g = new THREE.Group(); s.add(g);
  const { x, w, d } = SHAFT;
  for (const [px, pz] of [[x - w / 2, -d / 2], [x + w / 2, -d / 2], [x - w / 2, d / 2], [x + w / 2, d / 2]]) { const p = rbox(0.5, ROOF + 7.6, 0.5, steel); p.position.set(px, (ROOF + 7.6) / 2, pz); s.add(p); }
  for (let n = 1; n <= NF; n++) for (const pz of [-d / 2, d / 2]) { const b = rbox(w, 0.4, 0.4, steel); b.position.set(x, n * FH - 0.2, pz); s.add(b); }
  const glassM = new THREE.MeshStandardMaterial({ color: '#BFE3F5', transparent: true, opacity: 0.16, roughness: 0.1, depthWrite: false });
  for (const sx of [-1, 1]) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(d, ROOF + 7.6), glassM); gl.position.set(x + sx * w / 2, (ROOF + 7.6) / 2, 0); gl.rotation.y = Math.PI / 2; s.add(gl); }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, ROOF + 7.6), glassM); back.position.set(x, (ROOF + 7.6) / 2, -d / 2); s.add(back);
  // the car: floor, roof, back wall, glass sides, two doors that fold to the sides
  const car = new THREE.Group(); s.add(car);
  const cw = w - 0.8, cd = d - 0.8, ch = 6.4;
  const fl = rbox(cw, 0.3, cd, '#7A6A58'); fl.position.y = -0.15; car.add(fl);
  const rf = rbox(cw, 0.4, cd, '#D9D4CA'); rf.position.y = ch + 0.2; car.add(rf);
  const bw = rbox(cw, ch, 0.25, '#C9B79C'); bw.position.set(0, ch / 2, -cd / 2 + 0.12); car.add(bw);
  for (const sx of [-1, 1]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(cd, ch), glassM); sw.position.set(sx * cw / 2, ch / 2, 0); sw.rotation.y = Math.PI / 2; car.add(sw); const fr = rbox(0.35, ch, 0.35, '#C9CED6'); fr.position.set(sx * cw / 2, ch / 2, cd / 2); car.add(fr); }
  const lamp = new THREE.PointLight('#FFF1DE', 12, 10, 1.4); lamp.position.set(0, ch - 0.6, 0); car.add(lamp);
  const doorM = mat('#C9CED6', { r: 0.3 });
  const doors = [-1, 1].map((sx) => { const p = new THREE.Mesh(new THREE.BoxGeometry(1, ch - 0.1, 0.2), doorM); p.castShadow = true; p.userData.sx = sx; car.add(p); return p; });
  const car_ = { g: car, doors, cw, cd, ch, x };
  setCar(car_, 0, 0);
  return car_;
}
// y: car floor height; open: 0 closed .. 1 open (the doors fold into the side frames)
export function setCar(c, y, open) {
  c.g.position.set(c.x, y + 0.3, 0);
  const half = c.cw / 2, w = Math.max(0.15, half * (1 - clamp01(open)));
  c.doors.forEach((p) => { p.scale.x = w; p.position.set(p.userData.sx * (half - w / 2), c.ch / 2, c.cd / 2 + 0.05); });
}
export const CAR_SPOTS = [[-2.3, 2.2], [2.3, 2.2], [-2.3, -0.4], [2.3, -0.4], [-2.3, -2.6], [2.3, -2.6]]; // riders, car frame (x, z)

// ---------- roof ----------
function buildRoof(s) {
  const slab = '#8D93A0', y = ROOF;
  for (const [x0, x1, z0, z1] of [[-18, 28, 7.3, 23], [-18, 28, -14, -7.3], [-18, -7.3, -7.3, 7.3], [7.3, 28, -7.3, 7.3]]) {
    if (x0 >= SHAFT.x - SHAFT.w / 2 - 0.1 && x1 <= SHAFT.x + SHAFT.w / 2 + 0.1) continue;
    const b = rbox(x1 - x0, 0.8, z1 - z0, slab, { radius: 0.05 }); b.position.set((x0 + x1) / 2, y - 0.4, (z0 + z1) / 2); s.add(b);
  }
  for (const [x0, x1, z0, z1] of [[-18, 28, 22.6, 23], [-18, 28, -14, -13.6], [-18, -17.6, -14, 23], [27.6, 28, -14, 23]]) { const p = rbox(x1 - x0, 1.2, z1 - z0, '#6B7180'); p.position.set((x0 + x1) / 2, y + 0.6, (z0 + z1) / 2); s.add(p); }
  // stair hut over the core, with the door the hero bursts out of
  const hut = new THREE.Group(); hut.position.set(0, y, 0); s.add(hut);
  for (const [w, h, d, x, yy, z] of [[14.6, 7, 0.5, 0, 3.5, -7.1], [0.5, 7, 14.6, -7.1, 3.5, 0], [0.5, 7, 14.6, 7.1, 3.5, 0], [15.2, 0.6, 15.2, 0, 7.3, 0], [5.6, 7, 0.5, -4.5, 3.5, 7.1], [5.6, 7, 0.5, 4.5, 3.5, 7.1], [3.4, 1.4, 0.5, 0, 6.3, 7.1]]) { const p = rbox(w, h, d, '#C9B79C'); p.position.set(x, yy, z); hut.add(p); }
  const hinge = new THREE.Group(); hinge.position.set(-1.7, 0, 7.1); hut.add(hinge);
  const door = rbox(3.4, 5.6, 0.25, '#2F6FB8'); door.position.set(1.7, 2.8, 0); hinge.add(door);
  const exitSign = sign([['EXIT', 90, '#ffffff', 64]], 1.6, 0.6, { w: 256, h: 128, bg: '#2E9E4F' }); exitSign.position.set(0, 6.3, 7.4); hut.add(exitSign);
  // countdown board on the hut roof
  const boardG = new THREE.Group(); s.add(boardG); const board = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.4), new THREE.MeshBasicMaterial({ color: '#ffffff' })); board.position.set(0, y + 10, 6.6); boardG.add(board);
  const bframe = rbox(9.6, 4, 0.4, '#22262E'); bframe.position.set(0, y + 10, 6.35); boardG.add(bframe);
  const legs = [-3.6, 3.6].map((x) => { const l = rbox(0.4, 2.4, 0.4, '#22262E'); l.position.set(x, y + 7.6, 6.35); boardG.add(l); return l; });
  const clockTex = {}; for (const txt of ['0:01:00', '0:00:30', '0:00:01', 'HAPPY NEW YEAR']) clockTex[txt] = textTex([[txt, txt.length > 8 ? 74 : 150, txt.length > 8 ? '#F8F30C' : '#FF4D4D', 128]], { w: 680, h: 256, bg: '#0E1014' });
  board.material.map = clockTex['0:01:00'];
  // elevator display above the roof doors
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.1), new THREE.MeshBasicMaterial({ color: '#ffffff' })); disp.position.set(SHAFT.x, y + 7.1, SHAFT.d / 2 + 0.3); s.add(disp);
  const dispTex = { on: textTex([['▲ 100', 120, '#5CFF7A', 64]], { w: 384, h: 128, bg: '#0E1014' }), off: textTex([['', 10, '#000', 64]], { w: 64, h: 32, bg: '#0E1014' }) };
  disp.material.map = dispTex.on;
  // launch pad (front left) with the crate's landing spot
  const pad = rbox(3.6, 0.5, 3.6, '#4A4F5A'); pad.position.set(-15, y + 0.25, 9.3); s.add(pad);
  const stripes = rbox(3.7, 0.52, 0.5, '#F8C34A'); stripes.position.set(-15, y + 0.26, 9.3); s.add(stripes);
  return { hinge, board, boardG, clockTex, disp, dispTex, pad };
}
export function setClock(set, txt) { set.roof.board.material.map = set.roof.clockTex[txt]; }

// ---------- props ----------
const puffTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
export function crate() {
  const g = new THREE.Group();
  const b = rbox(2.6, 1.8, 1.8, '#C0392B'); b.position.y = 0.9; g.add(b);
  const lab = sign([['FIREWORKS', 76, '#ffffff', 64]], 2.3, 0.6, { w: 512, h: 128, bg: '#C0392B' }); lab.position.set(0, 1.0, 0.91); g.add(lab);
  for (const x of [-1.1, 1.1]) { const s = rbox(0.18, 1.84, 1.84, '#8E2A20'); s.position.set(x, 0.9, 0); g.add(s); }
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.7, 10), mat(['#FFD166', '#4CC9F0', '#7CFF9B'][i])); r.position.set(-0.7 + i * 0.7, 2.0, 0); g.add(r); }
  return g;
}
function groceryBag() {
  const g = new THREE.Group();
  const b = rbox(1.0, 1.1, 0.7, '#C8A26B'); b.position.y = -0.75; g.add(b);
  const bread = rbox(0.3, 0.7, 0.3, '#E2B36A'); bread.position.set(-0.2, -0.1, 0); bread.rotation.z = 0.2; g.add(bread);
  const leaf = rbox(0.35, 0.5, 0.3, '#4FA84A'); leaf.position.set(0.25, -0.2, 0); g.add(leaf);
  return g;
}

// ---------- the whole tower set ----------
export function buildTower() {
  const s = new THREE.Scene(); s.background = gradientBg('#7EC8F0', '#DDF1FB');
  const hemi = new THREE.HemisphereLight('#e4eef9', '#a08a70', 1.6); s.add(hemi);
  const key = new THREE.DirectionalLight('#FFF1DE', 2.3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 4; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 90 }); s.add(key, key.target);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), mat('#C9C2B4', { r: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
  const lobby = new THREE.Mesh(new THREE.PlaneGeometry(50, 40), mat('#E6DFD2', { r: 0.6, map: canvasTex(256, 256, (g) => { g.fillStyle = '#E6DFD2'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#CFC6B5'; g.lineWidth = 3; for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } }) }));
  lobby.material.map.wrapS = lobby.material.map.wrapT = THREE.RepeatWrapping; lobby.material.map.repeat.set(6, 5);
  lobby.rotation.x = -Math.PI / 2; lobby.position.set(5, 0.01, 4); lobby.receiveShadow = true; s.add(lobby);
  // building back wall with a window grid, side columns
  const winTex = (lit) => canvasTex(256, 256, (g) => { g.fillStyle = '#8FA3B8'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = lit && hash(x * 7 + y * 13) > 0.3 ? '#FFD27A' : '#2C3E55'; g.fillRect(16 + x * 128, 24 + y * 128, 96, 80); } });
  const wallDay = winTex(false), wallNight = winTex(true); for (const t of [wallDay, wallNight]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, NF * 2); }
  const wallM = new THREE.MeshStandardMaterial({ map: wallDay, roughness: 0.8 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(48, ROOF), wallM); wall.position.set(5, ROOF / 2, -14.2); s.add(wall);
  for (const x of [-18, 28]) { const c = rbox(1.2, ROOF, 1.2, '#6B7180'); c.position.set(x, ROOF / 2, -13.6); s.add(c); }
  // distant city
  const city = []; for (let i = 0; i < 26; i++) { const h = 20 + hash(i) * 60, w = 8 + hash(i + 50) * 10; const b = rbox(w, h, 10, ['#6E8299', '#7D8FA6', '#5F7189'][i % 3]); b.castShadow = false; b.position.set(-130 + i * 11 + hash(i + 9) * 4, h / 2, -95 - hash(i + 3) * 30); s.add(b); city.push(b); }
  buildStairs(s);
  const car = buildElevator(s);
  const roof = buildRoof(s);
  // basement corner: the fireworks crate waits by the stair foot
  const bwall = rbox(7, 8, 0.5, '#5C5348'); bwall.position.set(-13, 4, -4); s.add(bwall);
  const bsign = sign([['BASEMENT', 80, '#ffffff', 64]], 3.4, 0.85, { w: 512, h: 128, bg: '#22262E' }); bsign.position.set(-13, 5.8, -3.7); s.add(bsign);
  const box = crate(); s.add(box);
  // floor numbers on the core, beside every front flight
  const floorSigns = []; for (let n = 0; n < NF; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshStandardMaterial({ roughness: 0.6 })); m.position.set(-1.4, n * FH + 7.2, CORE + 0.02); s.add(m); floorSigns.push(m); }
  const numTex = new Map(); const num = (n) => { if (!numTex.has(n)) numTex.set(n, textTex([[String(n), n > 99 ? 150 : 180, '#141619', 128]], { w: 384, h: 256, bg: '#F8C34A' })); return numTex.get(n); };
  // people
  const hero = makeHero(); s.add(hero.root);
  const bagL = groceryBag(), bagR = groceryBag(); hero.handL.add(bagL); hero.handR.add(bagR);
  const pup = dog(); s.add(pup.root);
  const mail = avatar({ shirt: COL.navy, short: true, pants: '#22262E', shoe: '#222', cap: COL.navy, stripe: '#F8C34A', extra: 'stache' }); s.add(mail.root);
  const judge = avatar({ shirt: '#5B6470', pants: '#3B414A', shoe: '#222', extra: 'glasses' }); s.add(judge.root);
  const riders = Array.from({ length: 12 }, (_, i) => { const c = avatar({ shirt: SHIRTS[(i * 3) % 8], short: i % 2 > 0, pants: ['#2A3446', '#4A3426', '#22262E'][i % 3], shoe: '#222', cap: i % 5 === 0 ? SHIRTS[(i + 2) % 8] : null, bag: i % 4 === 1 ? COL.bag : null }); c.seed = i * 0.9; s.add(c.root); return c; });
  const crowd = []; let i = 0;
  for (const [z, xs] of [[12, [-5.7, 1.6, 8.9, 16.2, 23.5]], [16, [-9.35, -2, 5.25, 12.6, 19.9]], [20, [-13, -5.7, 1.6, 8.9, 16.2, 23.5]]]) for (const x of xs) {
    const c = avatar({ shirt: SHIRTS[i % 8], short: i % 3 > 0, pants: ['#2A3446', '#4A3426', '#22262E'][i % 3], shoe: '#222', cap: i % 4 === 0 ? SHIRTS[(i + 3) % 8] : null });
    c.home = [x, z]; c.seed = i * 0.7; s.add(c.root); crowd.push(c); i++;
  }
  const shadow = avatar({ shirt: '#111', pants: '#111', shoe: '#111', cap: '#111' }); shadow.root.traverse((m) => { if (m.isMesh) { m.material = new THREE.MeshBasicMaterial({ color: '#1A1C22', transparent: true, opacity: 0.55, depthWrite: false }); m.castShadow = false; } }); s.add(shadow.root);
  const puffs = [0, 1, 2, 3].map(() => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false })); m.renderOrder = 3; s.add(m); return m; });
  // fireworks
  const fwDirs = Array.from({ length: 90 }, (_, q) => { const u = hash(q * 3.1) * 2 - 1, a = hash(q * 7.7) * Math.PI * 2, r = Math.sqrt(1 - u * u); return [r * Math.cos(a), u, r * Math.sin(a)]; });
  const dot = canvasTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  const fw = Array.from({ length: 7 }, () => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fwDirs.length * 3), 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.6, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); p.frustumCulled = false; s.add(p);
    const tr = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: '#FFE7A8' })); s.add(tr);
    return { p, tr };
  });
  const fwLight = new THREE.PointLight('#ffffff', 0, 120, 1.2); s.add(fwLight);
  const banner = sign([['ROOFTOP PARTY CREW', 74, '#E1335D', 80], ['TRYOUTS', 92, '#1D79D9', 185]], 9, 2.6, { w: 1024, h: 296, bg: '#FFF6DE', border: '#141619' }); banner.position.set(SHAFT.x, 9.0, SHAFT.d / 2 + 0.35); s.add(banner);
  const panel = rbox(0.6, 1.0, 0.25, '#C9CED6'); panel.position.set(SHAFT.x - SHAFT.w / 2 - 0.7, 3.6, SHAFT.d / 2 + 0.3); s.add(panel);
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 16), emis('#FFD27A')); btn.rotation.x = Math.PI / 2; btn.position.set(0, 0, 0.16); panel.add(btn);
  const sw = stopwatch('10:00', 'MIN'); s.add(sw);
  const set = { scene: s, banner, panel, sw, hemi, key, wallM, wallDay, wallNight, city, car, roof, box, floorSigns, num, hero, bagL, bagR, pup, mail, judge, riders, crowd, shadow, puffs, fw, fwDirs, fwLight };
  return set;
}

// ---------- state helpers ----------
export function sky(set, mode) { // day | sunset | night
  const S = { day: ['#7EC8F0', '#DDF1FB', 1.6, 2.3, '#FFF1DE'], sunset: ['#F08A5D', '#FBD9A6', 1.3, 2.0, '#FFB070'], night: ['#0B1030', '#2A2E5A', 0.8, 0.8, '#9FB2FF'] }[mode];
  if (set.mode !== mode) { set.scene.background = gradientBg(S[0], S[1]); set.mode = mode; }
  set.hemi.intensity = S[2]; set.key.intensity = S[3]; set.key.color.set(S[4]);
  set.wallM.map = mode === 'night' ? set.wallNight : set.wallDay; set.roof.boardG.visible = mode === 'night';
  set.city.forEach((b) => b.material.color.set(mode === 'night' ? '#1E2440' : '#7D8FA6'));
}
export function sunAt(set, look) { set.key.position.set(look[0] - 14, look[1] + 26, look[2] + 18); set.key.target.position.set(...look); }

export function resetTower(set) {
  const off = (o) => o.position.set(0, -80, 0);
  for (const c of [set.hero, set.mail, set.judge, set.shadow, ...set.riders, ...set.crowd]) { resetC(c); off(c.root); }
  off(set.pup.root); set.pup.root.rotation.set(0, 0, 0);
  set.bagL.visible = set.bagR.visible = false; set.box.position.set(-13, 0, -1.6); set.box.rotation.set(0, 0, 0); if (set.box.parent !== set.scene) set.scene.add(set.box);
  set.puffs.forEach((m) => (m.visible = false));
  set.fw.forEach((f) => { f.p.visible = false; f.tr.visible = false; }); set.fwLight.intensity = 0;
  set.banner.visible = false; set.sw.visible = false; set.roof.hinge.rotation.y = 0; setClock(set, '0:01:00'); set.roof.disp.material.map = set.roof.dispTex.on;
  setCar(set.car, 0, 0);
  set.floorSigns.forEach((m, n) => (m.material.map = set.num(n + 1)));
  sky(set, 'day');
}
export function resetC(c) {
  c.root.visible = true; c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1);
  c.pelvis.position.set(0, 2, 0); c.pelvis.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.torso.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0);
  for (const l of [c.armL, c.armR, c.legL, c.legR]) { l.rotation.set(0, 0, 0); l.quaternion.identity(); }
  if (c.elbowL) { c.elbowL.quaternion.identity(); c.elbowR.quaternion.identity(); }
  c.setFace('smile');
}
// simple-armed walk (crowd avatars)
export function walkSimple(c, ph, amp = 0.5) { const a = Math.sin(ph) * amp; c.legL.rotation.x = a; c.legR.rotation.x = -a; c.armL.rotation.x = -a * 0.8; c.armR.rotation.x = a * 0.8; c.pelvis.position.y = 2 * Math.cos(a) + 0.47 * Math.abs(Math.sin(a)); }

// hero on the stairs: P along the path; run 0..1 (0 stands); carry: null | 'bags' | 'dog' | 'mail' | 'crate'
const UP_L = V(0.15, 1, 0.55).normalize(), FO_L = V(-0.45, 0.8, 0.5).normalize();
export function heroStairs(set, P, ph, o = {}) {
  const h = set.hero, { pos, yaw } = stairAt(P);
  h.root.position.set(pos[0], pos[1] + (o.dy || 0), pos[2]); h.root.rotation.y = yaw;
  if (o.run === 0) { aimArm(h, 1, V(0, -1, 0.05), V(0, -1, 0.15)); aimArm(h, -1, V(0, -1, 0.05), V(0, -1, 0.15)); }
  else { walkCycle(h, ph, 1.5); h.torso.rotation.x = 0.18; }
  carry(set, o.carry);
}
export function carry(set, what, o_roll = -0.7) {
  const h = set.hero;
  set.bagL.visible = set.bagR.visible = what === 'bags';
  if (what === 'bags') { aimArm(h, 1, V(0.1, -1, 0.15).normalize(), V(0.05, -1, 0.3).normalize()); aimArm(h, -1, V(-0.1, -1, 0.15).normalize(), V(-0.05, -1, 0.3).normalize()); return; }
  if (!what) return;
  aimArm(h, 1, UP_L, FO_L); aimArm(h, -1, V(-UP_L.x, UP_L.y, UP_L.z), V(-FO_L.x, FO_L.y, FO_L.z)); h.torso.rotation.x = 0;
  h.root.updateMatrixWorld(true); const top = h.torso.localToWorld(V(0, 3.95, 1.1)); const q = new THREE.Quaternion(); h.torso.getWorldQuaternion(q);
  if (what === 'dog') { const d = set.pup.root; d.position.copy(top).add(V(0, -0.02, 0)); d.quaternion.copy(q); d.rotateY(-Math.PI / 2); }
  if (what === 'crate') { const b = set.box; b.position.copy(top); b.quaternion.copy(q); b.rotateY(-Math.PI / 2); }
  if (what === 'mail') { const m = set.mail; m.root.position.copy(top).add(V(0, 0.5, 0)); m.root.quaternion.copy(q); m.root.rotateX(-Math.PI / 2); m.root.rotateY(o_roll); m.root.translateY(-2.6); m.armL.rotation.z = 0.05; m.armR.rotation.z = -0.05; m.setFace('smile'); }
}
// breath clouds on each huss: born at the mouth, drift forward and up, fade in 0.45 s
export function huffs(set, c, t, onsets) {
  const past = onsets.filter((o) => o <= t).slice(-set.puffs.length);
  c.root.updateMatrixWorld(true);
  past.forEach((o, k) => {
    const m = set.puffs[k], a = (t - o) / 0.45; if (a >= 1) return;
    const v = V(0, 0.5 + 0.4 * a, 0.7 + 1.6 * a); c.head.localToWorld(v);
    m.position.copy(v); m.scale.setScalar(0.5 + 1.4 * a); m.material.opacity = 0.85 * (1 - a); m.visible = true;
  });
}
export function crowdRoof(set, t, cheer = 0, hide = []) {
  set.crowd.forEach((c, i) => { if (hide.includes(i)) return; c.root.position.set(c.home[0], ROOF, c.home[1]); c.root.rotation.y = Math.sin(c.seed * 3) * 0.15; dance(c, t, c.seed, 0.8 + 0.4 * cheer); c.setFace(cheer ? 'grin' : (t + c.seed) % 3 < 0.1 ? 'blink' : 'grin'); });
}
export function crowdStare(set, t) { // music cut: everyone frozen, staring at the dead elevator
  set.crowd.forEach((c) => { c.root.position.set(c.home[0], ROOF, c.home[1]); c.root.rotation.y = Math.atan2(SHAFT.x - c.home[0], 2 - c.home[1]) * 0.6; c.armL.rotation.z = 0.1; c.armR.rotation.z = -0.1; c.setFace('shock'); });
}
// fireworks over the roof; area x/z of the burst centres, y height band
export function fireworks(set, t, on = 1, from = [-15, ROOF + 1, 9.3]) {
  let flash = 0, flashCol = null, flashPos = null;
  set.fw.forEach((f, j) => {
    const period = 2.3 + 0.3 * (j % 3), off = j * 0.41, cyc = Math.floor((t - off) / period), lt = t - off - cyc * period;
    const r = (n) => hash(j * 97.1 + cyc * 13.7 + n);
    const c = [-24 + 60 * r(1), ROOF + 26 + 14 * r(2), -30 + 26 * r(3)];
    const colr = ['#FF4D6D', '#FFD166', '#4CC9F0', '#B388FF', '#7CFF9B', '#FF8C42', '#ffffff'][Math.floor(r(4) * 7)];
    f.p.material.color.set(colr);
    if (on && cyc >= 0 && lt < 0.6) { const k = lt / 0.6; f.tr.position.set(lerp(from[0], c[0], k), lerp(from[1], c[1], 1 - (1 - k) * (1 - k)), lerp(from[2], c[2], k)); f.tr.visible = true; f.p.visible = false; }
    else if (on && cyc >= 0 && lt < 2.6) {
      const tau = lt - 0.6, R = 7 + 5 * r(5), ex = R * (1 - Math.exp(-4 * tau)), pa = f.p.geometry.attributes.position;
      set.fwDirs.forEach((d, q) => pa.setXYZ(q, c[0] + d[0] * ex, c[1] + d[1] * ex - 1.4 * tau * tau, c[2] + d[2] * ex)); pa.needsUpdate = true;
      f.p.visible = true; f.tr.visible = false; f.p.material.opacity = Math.pow(1 - tau / 2, 1.3); f.p.material.size = 1.8 - 0.5 * tau / 2;
      const fl = Math.max(0, 1 - tau / 0.6); if (fl > flash) { flash = fl; flashCol = colr; flashPos = c; }
    } else { f.p.visible = false; f.tr.visible = false; }
  });
  set.fwLight.intensity = 1400 * flash * flash; if (flashPos) { set.fwLight.position.set(...flashPos); set.fwLight.color.set(flashCol); }
}

// ---------- elevator-door floors: office and gym ----------
export function buildFloor(kind) {
  const s = new THREE.Scene(); s.background = gradientBg('#E9EEF3', '#F7F4EE');
  lights(s, { sky: '#e6eef8', ground: '#8a7a68', hemi: 1.15, key: '#FFF1DE', keyI: 2.0, keyPos: [-9, 16, 14] });
  const floorC = kind === 'gym' ? '#3B4250' : '#B9A88E';
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat(floorC, { r: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl);
  const wallC = kind === 'gym' ? '#E8ECEF' : '#D9E4EC';
  for (const [w, x] of [[14, -12], [14, 12]]) { const p = rbox(w, 10, 0.6, wallC); p.position.set(x, 5, -4); s.add(p); }
  const lintel = rbox(10.2, 3.2, 0.6, wallC); lintel.position.set(0, 8.4, -4); s.add(lintel);
  const frame = rbox(10.6, 7.2, 0.4, '#9AA2AE'); frame.position.set(0, 3.4, -4.25); s.add(frame);
  const inside = rbox(10, 6.8, 7, '#D9D4CA'); inside.position.set(0, 3.4, -8.2); s.add(inside); inside.material = new THREE.MeshStandardMaterial({ color: '#E8E1D2', side: THREE.BackSide, roughness: 0.8 });
  const lamp = new THREE.PointLight('#FFF1DE', 25, 12, 1.4); lamp.position.set(0, 6, -7); s.add(lamp);
  const doors = [-1, 1].map((sx) => { const p = new THREE.Mesh(new THREE.BoxGeometry(1, 6.8, 0.25), mat('#C9CED6', { r: 0.3 })); p.castShadow = true; p.userData.sx = sx; s.add(p); return p; });
  const disp = sign([[kind === 'gym' ? 'GYM' : 'OFFICE', 92, '#5CFF7A', 64]], 3.6, 0.9, { w: 512, h: 128, bg: '#0E1014' }); disp.position.set(0, 8.2, -3.65); s.add(disp);
  const props = [];
  if (kind === 'office') for (const x of [-3.4, 3.4]) { const d = rbox(2.8, 0.3, 2.6, '#8A6A48'); d.position.set(x, 3.0, 5.2); s.add(d); for (const lx of [-1.2, 1.2]) { const l = rbox(0.25, 2.85, 2.2, '#5C4733'); l.position.set(x + lx, 1.42, 5.2); s.add(l); } const mon = rbox(1.8, 1.2, 0.2, '#22262E'); mon.position.set(x, 3.9, 4.4); s.add(mon); }
  if (kind === 'gym') for (const x of [-3.2, 3.2]) { const base = rbox(3.6, 0.6, 6, '#22262E'); base.position.set(x, 0.3, 5.5); s.add(base); const belt = rbox(2.8, 0.05, 5.4, '#3A3F4B'); belt.position.set(x, 0.62, 5.5); s.add(belt); const post = rbox(0.3, 3.6, 0.3, '#5C6068'); post.position.set(x, 2.1, 8.2); s.add(post); const cons = rbox(3.0, 0.8, 0.6, '#22262E'); cons.position.set(x, 4.0, 8.2); s.add(cons); }
  const people = Array.from({ length: 3 }, (_, i) => { const c = avatar({ shirt: kind === 'gym' ? ['#F15BB5', '#2EC4B6', '#FF8C42'][i] : ['#5B6470', '#2F4A8A', '#E1335D'][i], short: kind === 'gym', pants: kind === 'gym' ? '#22262E' : '#3B414A', shoe: '#222', extra: i === 1 && kind === 'office' ? 'glasses' : '', bag: kind === 'office' && i === 2 ? COL.bag : null }); c.seed = i; s.add(c.root); return c; });
  return { scene: s, doors, people, kind };
}
export function setFloorDoors(F, open) { const w = Math.max(0.15, 5 * (1 - clamp01(open))); F.doors.forEach((p) => { p.scale.x = w; p.position.set(p.userData.sx * (5 - w / 2), 3.4, -4.0); }); }
// doors open at 0.3 s; three riders walk out to their desks / treadmills
export function actFloor(F, lt, t) {
  setFloorDoors(F, smooth(clamp01((lt - 0.2) / 0.5)));
  const ends = F.kind === 'gym' ? [[-3.2, 5.0], [3.2, 5.0], [0, 9.6]] : [[-3.4, 7.4], [3.4, 7.4], [0, 10.2]];
  F.people.forEach((c, i) => {
    resetC(c); const [ex, ez] = ends[i], sx = [-2.6, 2.6, 0][i], sz = -6.5 + (i === 2 ? -1.6 : 0);
    const k = clamp01((lt - 0.55 - i * 0.12) / 1.3), kk = smooth(k);
    let x = lerp(sx, ex, kk), z = lerp(sz, ez, kk), y = 0;
    if (F.kind === 'gym' && i < 2 && kk > 0.85) y = 0.65 * clamp01((kk - 0.85) / 0.1);
    c.root.position.set(x, y, z); c.root.rotation.y = Math.atan2(ex - sx, ez - sz) * (1 - smooth(clamp01((k - 0.85) / 0.15))) + (F.kind === 'office' && i < 2 && k >= 1 ? Math.PI : 0);
    if (k < 1) walkSimple(c, lt * 10 + i); else if (F.kind === 'gym' && i < 2) { c.root.rotation.y = Math.PI; walkSimple(c, t * 14 + i, 0.7); } else { c.head.rotation.y = 0.1 * Math.sin(t * 2 + i); }
    c.setFace(F.kind === 'gym' && k >= 1 ? 'determined' : 'smile');
  });
}
export const CAM_FLOOR = [[0, 7.4, 30], [0, 7.0, 27.5], [0, 3.6, 2], [0, 3.7, 2], 44];

// ---------- floor 40: the mailman's new home on the landing ----------
export function buildMail40() {
  const s = new THREE.Scene(); s.background = gradientBg('#E9EEF3', '#F7F4EE');
  lights(s, { sky: '#e6eef8', ground: '#8a7a68', hemi: 1.15, key: '#FFF1DE', keyI: 2.0, keyPos: [-9, 16, 14] });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat('#CFC8B8', { r: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl);
  for (const [w, x] of [[12, -9.5], [12, 9.5]]) { const p = rbox(w, 11, 0.6, '#B9B4AA'); p.position.set(x, 5.5, -3); s.add(p); }
  const lintel = rbox(7.2, 4, 0.6, '#B9B4AA'); lintel.position.set(0, 9, -3); s.add(lintel);
  const room = new THREE.Mesh(new THREE.BoxGeometry(7, 7, 7), new THREE.MeshStandardMaterial({ color: '#F3E2C0', side: THREE.BackSide, roughness: 0.8 })); room.position.set(0, 3.5, -6.6); s.add(room);
  const lamp = new THREE.PointLight('#FFD9A0', 30, 12, 1.4); lamp.position.set(0, 6, -5.5); s.add(lamp);
  const big = sign([['40', 200, '#141619', 128]], 2.4, 1.6, { w: 384, h: 256, bg: '#F8C34A' }); big.position.set(-6, 6.6, -2.68); s.add(big);
  const plate = sign([['MAILMAN', 64, '#ffffff', 64]], 2.6, 0.65, { w: 512, h: 128, bg: '#2F4A8A' }); plate.position.set(0, 7.6, -2.68); s.add(plate);
  const mat_ = rbox(3.2, 0.08, 1.6, '#C0392B'); mat_.position.set(0, 0.04, -1.4); s.add(mat_);
  const desk = rbox(3.2, 0.3, 2, '#8A6A48'); desk.position.set(5.4, 2.6, 0.4); s.add(desk);
  for (const lx of [-1.4, 1.4]) { const l = rbox(0.25, 2.45, 1.8, '#5C4733'); l.position.set(5.4 + lx, 1.22, 0.4); s.add(l); }
  const pile = []; for (let i = 0; i < 6; i++) { const l = rbox(0.9, 0.06, 0.6, i % 2 ? '#ffffff' : '#F2EFE8'); l.position.set(5.0 + (i % 3) * 0.4, 2.8 + i * 0.07, 0.4); l.rotation.y = i * 0.3; s.add(l); pile.push(l); }
  const plant = new THREE.Group(); plant.position.set(-4.6, 0, -1.4); s.add(plant); const pot = rbox(1.2, 1.2, 1.2, '#B8654A'); pot.position.y = 0.6; plant.add(pot); const bush = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), mat('#3FB06B')); bush.position.y = 2.0; bush.castShadow = true; plant.add(bush);
  const mail = avatar({ shirt: COL.navy, short: true, pants: '#22262E', shoe: '#222', cap: COL.navy, stripe: '#F8C34A', extra: 'stache' }); s.add(mail.root);
  return { scene: s, mail };
}
export function actMail40(M, lt, t) {
  const m = M.mail; resetC(m); m.root.position.set(0, 0, -3.4); m.root.rotation.y = 0.15;
  m.torso.scale.y = 1 + 0.012 * Math.sin(t * Math.PI);
  m.armR.rotation.z = -2.5 + 0.35 * Math.sin(t * 9); m.armR.rotation.x = -0.1; m.armL.rotation.z = 0.08;
  m.setFace(lt % 2.2 < 0.1 ? 'blink' : 'smile');
}
export const CAM_MAIL40 = [[1.2, 5.4, 17], [0.6, 5.2, 14.6], [0.4, 4.4, -2], [0.3, 4.4, -2], 44];
