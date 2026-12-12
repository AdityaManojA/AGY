// Push Town sets: blocky vehicles (car, bus, mail van, Santa's truck), the day street (traffic jam, office, gym,
// the neighbour's mailbox, the hero's garage, the tryout course) and Snow Hill at night. State setters are pure.
import { THREE, avatar, rbox, mat, emis, canvasTex, gradientBg, textTex, sign, stopwatch, COL, SHIRTS, clamp01, smooth, lerp } from '../party-town/lib.js';
import { makeHero, aimArm, walkCycle } from '../party-town/sets/club.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const glassM = () => new THREE.MeshStandardMaterial({ color: '#BFE3F5', transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false });

// ---------- vehicles: local +x is forward, y up; v.rear is the x of the back face ----------
export function vehicle(kind, col) {
  const g = new THREE.Group(), v = { g, kind, wheels: [], lights: [], r: 1 };
  const add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  const wheel = (x, z, r) => {
    const w = new THREE.Group(); w.position.set(x, r, z); g.add(w);
    const ty = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.9, 20), mat('#22252B', { r: 0.9 })); ty.rotation.x = Math.PI / 2; ty.castShadow = true; w.add(ty);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.96, 12), mat('#C9CED6')); hub.rotation.x = Math.PI / 2; w.add(hub);
    w.add(rbox(r * 1.3, 0.22, 0.98, '#7A808A')); v.wheels.push(w); v.r = r;
  };
  const lamp = (x, y, z, c) => { const m = emis(c); m.userData.c = c; const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.9), m); add(b, x, y, z); v.lights.push(m); };
  if (kind === 'car') {
    v.rear = -5; add(rbox(10, 2.0, 5, col), 0, 1.7, 0);
    add(new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.5, 4.6), glassM()), -0.4, 3.95, 0);
    add(rbox(5.6, 0.35, 4.9, col), -0.4, 5.35, 0);
    for (const x of [-2.95, 2.15]) for (const z of [-2.25, 2.25]) add(rbox(0.3, 2.5, 0.3, col), x, 3.95, z);
    for (const z of [-1.6, 1.6]) { lamp(5.02, 2.1, z, '#FFF6C8'); lamp(-5.02, 2.1, z, '#FF3B3B'); }
    for (const x of [-3.2, 3.2]) for (const z of [-2.3, 2.3]) wheel(x, z, 1.0);
    v.seat = [0.3, 1.1, 1.7];
  } else if (kind === 'bus') {
    v.rear = -11; add(rbox(22, 3.4, 6, col), 0, 2.6, 0);
    add(new THREE.Mesh(new THREE.BoxGeometry(21.6, 3.0, 5.8), glassM()), 0, 5.8, 0);
    add(rbox(22, 0.5, 6, col), 0, 7.55, 0);
    for (let x = -10.8; x <= 10.9; x += 4.32) for (const z of [-2.85, 2.85]) add(rbox(0.35, 3.0, 0.3, col), x, 5.8, z);
    const dest = sign([['TOWN LOOP', 70, '#F8C34A', 64]], 4.4, 0.9, { w: 512, h: 128, bg: '#0E1014' }); dest.rotation.y = Math.PI / 2; add(dest, 11.02, 6.8, 0);
    for (const z of [-2.2, 2.2]) { lamp(11.02, 2.0, z, '#FFF6C8'); lamp(-11.02, 2.0, z, '#FF3B3B'); }
    for (const x of [-7.5, 7.5]) for (const z of [-2.6, 2.6]) wheel(x, z, 1.2);
    v.seat = [9, 1.6, 3.6];
  } else if (kind === 'van') {
    v.rear = -6.5; add(rbox(13, 2.6, 5.6, col), 0, 2.1, 0);
    add(new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.8, 5.4), glassM()), 4.5, 4.8, 0);
    add(rbox(4.2, 0.4, 5.6, col), 4.5, 6.4, 0);
    for (const z of [-2.65, 2.65]) add(rbox(0.3, 2.8, 0.3, col), 6.35, 4.8, z);
    // cargo box: x -6.5..2.5, y 3.4..8.4; the near wall comes off for the cutaway
    add(rbox(9, 5, 0.3, col), -2, 5.9, -2.65); add(rbox(9, 0.4, 5.6, col), -2, 8.6, 0);
    add(rbox(0.3, 5, 5.6, col), -6.35, 5.9, 0); add(rbox(0.3, 5, 5.6, col), 2.35, 5.9, 0);
    v.near = add(rbox(9, 5, 0.3, col), -2, 5.9, 2.65);
    const logo = sign([['MAIL', 110, '#ffffff', 64]], 4.4, 1.3, { w: 512, h: 150, bg: '#2F4A8A' }); v.near.add(logo); logo.position.set(0, 0.6, 0.17);
    v.inside = new THREE.Group(); g.add(v.inside);
    const stool = rbox(1.6, 1.2, 1.6, '#C8A26B'); stool.position.set(-2.4, 4.0, -0.4); v.inside.add(stool);
    const shelf = rbox(5, 0.25, 1.4, '#8A6A48'); shelf.position.set(-2.6, 6.1, -2.0); v.inside.add(shelf);
    for (let i = 0; i < 8; i++) { const l = rbox(0.8, 0.5, 0.08, i % 2 ? '#ffffff' : '#F2EFE8'); l.position.set(-4.6 + i * 0.55, 6.5, -2.0); l.rotation.z = 0.1 * (i % 3 - 1); v.inside.add(l); }
    const lampI = new THREE.PointLight('#FFF1DE', 14, 9, 1.4); lampI.position.set(-2, 7.6, 0); v.inside.add(lampI);
    for (const z of [-2.0, 2.0]) { lamp(6.52, 2.0, z, '#FFF6C8'); lamp(-6.52, 2.0, z, '#FF3B3B'); }
    for (const x of [-4.3, 4.3]) for (const z of [-2.5, 2.5]) wheel(x, z, 1.1);
    v.seat = [4.2, 1.4, 2.7];
  } else if (kind === 'truck') {
    v.rear = -8.5; add(rbox(17, 1.4, 6, '#2B2D30'), 0, 1.7, 0);
    add(rbox(4, 2.4, 6, col), 6.5, 3.6, 0);
    add(new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.4, 5.6), glassM()), 6.6, 6.0, 0);
    add(rbox(4.2, 0.4, 6, col), 6.5, 7.4, 0);
    for (const z of [-2.85, 2.85]) add(rbox(0.3, 2.4, 0.3, col), 8.35, 6.0, z);
    add(rbox(12.7, 0.4, 6, '#8A5A3A'), -2.15, 2.6, 0);
    for (const z of [-2.85, 2.85]) add(rbox(12.7, 0.9, 0.3, '#7A4A2A'), -2.15, 3.25, z);
    add(rbox(0.3, 0.9, 6, '#7A4A2A'), -8.4, 3.25, 0);
    const pc = ['#E1335D', '#2EC4B6', '#F8C34A', '#1D79D9', '#7CFF9B', '#B388FF'];
    for (let i = 0; i < 14; i++) { const s = 1.2 + hash(i) * 0.9; const b = rbox(s, s, s, pc[i % 6]); b.position.set(-7.4 + (i % 5) * 2.3, 2.8 + s / 2 + Math.floor(i / 5) * 1.5, -1.6 + hash(i + 4) * 3.2); b.rotation.y = hash(i + 9) * 0.6; g.add(b); const rb = rbox(s * 1.02, s * 1.02, 0.18, '#ffffff'); b.add(rb); }
    const dash = emis('#5CFF7A'); dash.userData.c = '#5CFF7A'; add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.35, 4.4), dash), 7.9, 5.0, 0); v.lights.push(dash);
    for (const z of [-2.2, 2.2]) lamp(8.52, 2.6, z, '#FFF6C8');
    v.head = new THREE.PointLight('#FFF1C8', 0, 40, 1.4); add(v.head, 11, 3, 0);
    for (const x of [-5.5, -2.5, 6]) for (const z of [-2.8, 2.8]) wheel(x, z, 1.2);
    v.seat = [6.3, 1.5, 3.6];
  }
  return v;
}
// x, y, z of the vehicle origin; yaw about y; pitch about local z (nose up > 0); dist rolls the wheels
export function setV(v, x, y, z, yaw = 0, dist = x, pitch = 0) {
  v.g.position.set(x, y, z); v.g.rotation.set(0, yaw, pitch); v.g.visible = true;
  v.wheels.forEach((w) => (w.rotation.z = -dist / v.r));
}
export function lightsOn(v, on) { v.lights.forEach((m) => m.color.set(on ? m.userData.c : '#2A2C30')); if (v.head) v.head.intensity = on ? 160 : 0; }
// seat an avatar inside a vehicle (child of it), facing forward, hands forward
export function seat(v, c, at = v.seat, wave = 0, t = 0) {
  if (c.root.parent !== v.g) v.g.add(c.root);
  c.root.position.set(at[0], 0, at[1]); c.root.rotation.set(0, Math.PI / 2, 0); c.pelvis.position.y = at[2];
  c.legL.rotation.x = c.legR.rotation.x = -Math.PI / 2; c.armL.rotation.x = c.armR.rotation.x = -1.2;
  if (wave) { c.armR.rotation.x = 0; c.armR.rotation.z = -2.5 + 0.35 * Math.sin(t * 9); }
}

// ---------- hero pushing: hands land on the vehicle's back face, whatever the vehicle ----------
const PU = V(0.12, -0.2, 1).normalize(), PF = V(0.04, 0.02, 1).normalize(), mir = (v) => V(-v.x, v.y, v.z);
export function pushPose(h, ph, lean = 0.42) {
  walkCycle(h, ph, 1.0); h.torso.rotation.x = lean; h.head.rotation.x = -0.3;
  aimArm(h, 1, PU, PF); aimArm(h, -1, mir(PU), mir(PF));
}
// groundY(x) gives the ground height under the hero; still: stand pushing without walking
export function pushBehind(h, v, ph, groundY = () => 0, still = false) {
  v.g.updateMatrixWorld(true);
  const f = V(1, 0, 0).applyQuaternion(v.g.quaternion); f.y = 0; f.normalize();
  const back = v.g.localToWorld(V(v.rear, 0, 0));
  let x = back.x - f.x * 3, z = back.z - f.z * 3;
  h.root.rotation.set(0, Math.atan2(f.x, f.z), 0);
  if (still) { pushPose(h, 0); h.legL.rotation.x = -0.35; h.legR.rotation.x = 0.35; h.pelvis.position.y = 1.9; } else pushPose(h, ph);
  for (let k = 0; k < 2; k++) { // two passes: the ground height moves with x on the hill
    h.root.position.set(x, groundY(x), z); h.root.updateMatrixWorld(true);
    const a = V(), b = V(); h.handL.getWorldPosition(a); h.handR.getWorldPosition(b); a.add(b).multiplyScalar(0.5);
    const d = (back.x - a.x) * f.x + (back.z - a.z) * f.z - 0.15; x += f.x * d; z += f.z * d;
  }
  h.root.position.set(x, groundY(x), z);
}

// ---------- shared bits ----------
const facade = (base, lit) => { const t = canvasTex(256, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = lit && hash(x * 5 + y * 11) > 0.25 ? '#FFD27A' : '#2C3E55'; g.fillRect(28 + x * 128, 30 + y * 128, 72, 74); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(28 + x * 128, 100 + y * 128, 72, 6); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function house(col, roofCol, lit) {
  const g = new THREE.Group();
  const body = rbox(12, 8, 10, col); body.position.y = 4; g.add(body);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(11, 7), new THREE.MeshStandardMaterial({ map: facade(col, lit), roughness: 0.8 })); front.position.set(0, 4, 5.02); g.add(front);
  front.material.map.repeat.set(2, 1.4);
  for (const s of [-1, 1]) { const r = rbox(7.6, 0.8, 11, roofCol); r.position.set(s * 3.2, 9.6, 0); r.rotation.z = -s * 0.55; g.add(r); }
  const door = rbox(2.2, 3.8, 0.3, '#8A5A3A'); door.position.set(0, 1.9, 5.1); g.add(door);
  const chim = rbox(1.6, 4, 1.6, '#A0463A'); chim.position.set(3.4, 11, -1.5); g.add(chim);
  const glow = emis('#FF9A3C'); const cap = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 1.2), glow); cap.position.set(3.4, 13.02, -1.5); g.add(cap); glow.color.set('#3A2A22');
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), new THREE.MeshStandardMaterial({ roughness: 0.6 })); plate.position.set(2.2, 4.6, 5.2); g.add(plate);
  return { g, glow, plate, chimTop: V(3.4, 13.1, -1.5), front };
}

// ---------- the day street ----------
export const LANE = { far: -2.6, near: 2.6 }, X = { office: 100, gym: 180, nb: 260, home: -120, start: 362, finish: 470 };
export function buildTown() {
  const s = new THREE.Scene(); s.background = gradientBg('#7EC8F0', '#DDF1FB');
  const hemi = new THREE.HemisphereLight('#e4eef9', '#8a7a60', 1.5); s.add(hemi);
  const key = new THREE.DirectionalLight('#FFF1DE', 2.3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 4; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 120 }); s.add(key, key.target);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(1400, 500), mat('#86C266', { r: 0.95 })); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; s.add(grass);
  const roadT = canvasTex(256, 64, (g) => { g.fillStyle = '#4A4F5A'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#F2EFE8'; g.fillRect(0, 30, 120, 4); });
  roadT.wrapS = THREE.RepeatWrapping; roadT.repeat.set(90, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(900, 12), new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.9 })); road.rotation.x = -Math.PI / 2; road.position.set(125, 0.02, 0); road.receiveShadow = true; s.add(road);
  for (const z of [8, -8]) { const w = rbox(900, 0.3, 4, '#D8D3C8', { radius: 0.02 }); w.position.set(125, 0.15, z); s.add(w); }
  // back row of buildings, with gaps for the special lots
  const busy = [[X.office - 14, X.office + 14], [X.gym - 14, X.gym + 14], [X.nb - 14, X.nb + 16], [X.home - 14, X.home + 16]];
  const winT = [facade('#C9B79C', false), facade('#9DB4C9', false), facade('#D9A78C', false)];
  for (let i = 0, x = -320; x < 580; i++, x += 24) {
    if (busy.some(([a, b]) => x > a - 10 && x < b + 10)) continue;
    const h = 12 + hash(i) * 16, col = ['#C9B79C', '#9DB4C9', '#D9A78C'][i % 3];
    const b = rbox(20, h, 12, col); b.position.set(x, h / 2, -21); s.add(b);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(18.6, h - 1.4), new THREE.MeshStandardMaterial({ map: winT[i % 3].clone(), roughness: 0.8 })); f.material.map.repeat.set(3, Math.round(h / 6)); f.material.map.needsUpdate = true; f.position.set(x, h / 2 + 0.4, -14.98); s.add(f);
  }
  // office and gym
  const lot = (x, col, h, word, wcol) => {
    const b = rbox(24, h, 12, col); b.position.set(x, h / 2, -21); s.add(b);
    const sg = sign([[word, 110, wcol, 64]], 9, 2.2, { w: 512, h: 128, bg: '#141619' }); sg.position.set(x, h - 2.6, -14.9); s.add(sg);
    const door = rbox(3.6, 5.4, 0.3, '#22262E'); door.position.set(x, 2.7, -14.9); s.add(door);
    return b;
  };
  lot(X.office, '#7D9BB8', 30, 'OFFICE', '#5CFF7A');
  const office = new THREE.Mesh(new THREE.PlaneGeometry(22, 18), new THREE.MeshStandardMaterial({ map: (() => { const t = facade('#7D9BB8', false); t.repeat.set(4, 3); return t; })(), roughness: 0.6 })); office.position.set(X.office, 16, -14.95); s.add(office);
  lot(X.gym, '#E8ECEF', 16, 'GYM', '#E1335D');
  const gwin = new THREE.Mesh(new THREE.PlaneGeometry(16, 5.6), glassM()); gwin.position.set(X.gym, 3.6, -14.8); s.add(gwin);
  const gymIn = new THREE.Mesh(new THREE.PlaneGeometry(16, 5.6), mat('#3B4250')); gymIn.position.set(X.gym, 3.6, -18); s.add(gymIn);
  const gymmers = [-4.5, 4.5].map((dx, i) => { const c = avatar({ shirt: ['#F15BB5', '#2EC4B6'][i], short: true, pants: '#22262E', shoe: '#222' }); c.root.position.set(X.gym + dx, 0.3, -16.5); s.add(c.root); const tm = rbox(3, 0.6, 4, '#22262E'); tm.position.set(X.gym + dx, 0.3, -16.5); s.add(tm); return c; });
  // neighbour: house, driveway, mailbox
  const nb = house('#F2D7A0', '#9B3B32', false); nb.g.position.set(X.nb, 0, -24); s.add(nb.g);
  const drive = (x) => { const d = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 11), mat('#A9A49A', { r: 0.9 })); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.32, -14.5); d.receiveShadow = true; s.add(d); };
  drive(X.nb); drive(X.home);
  const mb = new THREE.Group(); mb.position.set(X.nb + 4.8, 0, -8.6); s.add(mb);
  const post = rbox(0.3, 3.2, 0.3, '#5C4733'); post.position.y = 1.6; mb.add(post);
  const box = rbox(1.0, 1.0, 1.6, '#1D79D9'); box.position.y = 3.6; mb.add(box);
  const flag = new THREE.Group(); flag.position.set(0.55, 3.6, 0.3); mb.add(flag); const fl = rbox(0.1, 1.0, 0.25, '#E1335D'); fl.position.y = 0.5; flag.add(fl);
  // hero's house with an open garage
  const home = house('#B7D7C9', '#5C6B7A', false); home.g.position.set(X.home - 6, 0, -26); s.add(home.g);
  const gar = new THREE.Group(); gar.position.set(X.home, 0, -24); s.add(gar);
  for (const [w, h, d, x, y, z] of [[0.4, 7, 12, -4, 3.5, 0], [0.4, 7, 12, 4, 3.5, 0], [8.4, 0.5, 12.4, 0, 7.2, 0], [8, 7, 0.4, 0, 3.5, -6]]) { const p = rbox(w, h, d, '#B7D7C9'); p.position.set(x, y, z); gar.add(p); }
  const gl = new THREE.PointLight('#FFF1DE', 10, 12, 1.4); gl.position.set(0, 6, -2); gar.add(gl);
  // tryout course: gantry banner, cones, start line, parking bay
  const gan = new THREE.Group(); gan.position.set(X.start, 0, 0); s.add(gan);
  for (const z of [-7.5, 7.5]) { const p = rbox(0.6, 13, 0.6, '#3B414A'); p.position.set(0, 6.5, z); gan.add(p); }
  const banner = sign([['SANTA DELIVERY CREW', 70, '#E1335D', 80], ['TRYOUTS', 96, '#1D79D9', 190]], 15, 4, { w: 1024, h: 280, bg: '#FFF6DE', border: '#141619' }); banner.position.set(0, 11.2, 0.4); gan.add(banner);
  const startL = rbox(1, 0.05, 12, '#F2EFE8'); startL.position.set(X.start + 2, 0.05, 0); s.add(startL);
  for (let x = X.start + 14; x < X.finish - 12; x += 9) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.6, 14), mat('#FF7A1A')); c.position.set(x, 0.8, 0); c.castShadow = true; s.add(c); }
  for (const z of [LANE.far, LANE.near]) for (const dx of [-6, 6]) { const l = rbox(0.3, 0.05, 4.6, '#F2EFE8'); l.position.set(X.finish + dx, 0.05, z); s.add(l); }
  const P = sign([['P', 120, '#ffffff', 64]], 1.6, 1.6, { w: 128, h: 128, bg: '#1D79D9' }); P.position.set(X.finish + 7, 6, 8.5); s.add(P);
  const Pp = rbox(0.25, 5.4, 0.25, '#8A9099'); Pp.position.set(X.finish + 7, 2.7, 8.4); s.add(Pp);
  // people and vehicles
  const hero = makeHero(); s.add(hero.root);
  const heroCar = vehicle('car', COL.red); s.add(heroCar.g);
  const jam = Array.from({ length: 10 }, (_, i) => { const v = vehicle('car', ['#2EC4B6', '#F8C34A', '#1D79D9', '#B388FF', '#F2EFE8', '#3FB06B', '#FF8C42', '#5B6470', '#E1335D', '#7EC8F0'][i]); s.add(v.g);
    v.driver = avatar({ shirt: SHIRTS[(i * 3) % 8], short: i % 2 > 0, pants: '#2A3446', shoe: '#222', cap: i % 4 === 0 ? SHIRTS[(i + 2) % 8] : null }); seat(v, v.driver); return v; });
  const walkerOpts = [{ shirt: '#5B6470', pants: '#3B414A', shoe: '#222', bag: COL.bag }, { shirt: '#F15BB5', short: true, pants: '#22262E', shoe: '#222' }];
  const walkers = walkerOpts.map((o) => { const c = avatar(o); s.add(c.root); return c; });
  const bus = vehicle('bus', '#F8C34A'); s.add(bus.g);
  bus.pax = [-6, -2, 2, 6].map((x, i) => { const c = avatar({ shirt: SHIRTS[(i * 5 + 1) % 8], short: true, pants: '#2A3446', shoe: '#222', cap: i === 2 ? COL.navy : null }); seat(bus, c, [x, 1.6, 3.6]); return c; });
  bus.driver = avatar({ shirt: COL.navy, pants: '#22262E', shoe: '#222', cap: COL.navy }); seat(bus, bus.driver);
  const van = vehicle('van', '#F2EFE8'); s.add(van.g);
  const mail = avatar({ shirt: COL.navy, short: true, pants: '#22262E', shoe: '#222', cap: COL.navy, stripe: '#F8C34A', extra: 'stache' });
  const cup = new THREE.Group(); const cupB = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 14), mat('#ffffff')); cup.add(cupB); const tea = new THREE.Mesh(new THREE.CircleGeometry(0.25, 14), mat('#8A5A3A')); tea.rotation.x = -Math.PI / 2; tea.position.y = 0.24; cup.add(tea); s.add(cup);
  const judge = avatar({ shirt: '#5B6470', pants: '#3B414A', shoe: '#222', extra: 'glasses' }); s.add(judge.root);
  const judgeCar = vehicle('car', '#8A9099'); s.add(judgeCar.g);
  const nbCar = vehicle('car', '#2EC4B6'); s.add(nbCar.g); nbCar.driver = avatar({ shirt: '#FF8C42', pants: '#2A3446', shoe: '#222', extra: 'stache' }); seat(nbCar, nbCar.driver);
  const sw = stopwatch('10:00', 'MIN'); s.add(sw);
  const blink = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.3), emis('#FFA21A')); s.add(m); return m; });
  const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.08, 6, 48, Math.PI), new THREE.MeshBasicMaterial({ color: '#FFA21A', transparent: true, opacity: 0.7, depthWrite: false })); s.add(r); return r; });
  const puffTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const puffs = [0, 1, 2, 3].map(() => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, opacity: 0.8, depthWrite: false })); m.renderOrder = 3; s.add(m); return m; });
  return { scene: s, hemi, key, hero, heroCar, jam, walkers, gymmers, bus, van, mail, cup, judge, judgeCar, nbCar, flag, sw, blink, rings, puffs, banner };
}
export function townSky(set, mode) {
  const S = { day: ['#7EC8F0', '#DDF1FB', 1.5, 2.3, '#FFF1DE'], sunset: ['#F08A5D', '#FBD9A6', 1.25, 2.0, '#FFB070'] }[mode];
  if (set.mode !== mode) { set.scene.background = gradientBg(S[0], S[1]); set.mode = mode; }
  set.hemi.intensity = S[2]; set.key.intensity = S[3]; set.key.color.set(S[4]);
}
export function sunAt(set, look) { set.key.position.set(look[0] - 18, look[1] + 34, look[2] + 24); set.key.target.position.set(...look); }

export function resetC(c) {
  c.root.visible = true; c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1);
  c.pelvis.position.set(0, 2, 0); c.pelvis.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.torso.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0);
  for (const l of [c.armL, c.armR, c.legL, c.legR]) { l.rotation.set(0, 0, 0); l.quaternion.identity(); }
  if (c.elbowL) { c.elbowL.quaternion.identity(); c.elbowR.quaternion.identity(); }
  c.setFace('smile');
}
export function walkSimple(c, ph, amp = 0.5) { const a = Math.sin(ph) * amp; c.legL.rotation.x = a; c.legR.rotation.x = -a; c.armL.rotation.x = -a * 0.8; c.armR.rotation.x = a * 0.8; c.pelvis.position.y = 2 * Math.cos(a) + 0.47 * Math.abs(Math.sin(a)); }
const OFF = (o) => { o.position.set(0, -200, 0); };
export function resetTown(set) {
  for (const c of [set.hero, set.judge, set.mail, ...set.walkers]) { if (c.root.parent !== set.scene) set.scene.add(c.root); resetC(c); OFF(c.root); }
  for (const v of [set.heroCar, set.judgeCar, set.bus, set.van, set.nbCar, ...set.jam]) { OFF(v.g); lightsOn(v, false); }
  set.jam.forEach((v) => { resetC(v.driver); seat(v, v.driver); });
  set.bus.pax.forEach((c, i) => { resetC(c); seat(set.bus, c, [[-6, -2, 2, 6][i], 1.6, 3.6]); }); resetC(set.bus.driver); seat(set.bus, set.bus.driver);
  resetC(set.nbCar.driver); seat(set.nbCar, set.nbCar.driver);
  resetC(set.mail); OFF(set.mail.root); set.van.near.visible = true; OFF(set.cup); set.van.inside.visible = false;
  set.gymmers.forEach((c) => resetC(c)); set.flag.rotation.z = 0;
  set.sw.visible = false; set.blink.forEach(OFF); set.rings.forEach(OFF); set.puffs.forEach((m) => (m.visible = false));
  townSky(set, 'day');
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

// ---------- Snow Hill at night ----------
const SLOPE = 0.22;
export const hillY = (x) => SLOPE * (x > 10 ? x - 5 : x > 0 ? (x * x) / 20 : 0);
export const hillA = (x) => Math.atan(SLOPE * (x > 10 ? 1 : x > 0 ? x / 10 : 0));
export const HOUSE_X = Array.from({ length: 8 }, (_, j) => 18 + j * 22);
export function buildHill() {
  const s = new THREE.Scene(); s.background = gradientBg('#0B1030', '#2A2E5A');
  const hemi = new THREE.HemisphereLight('#AFC2FF', '#3A4060', 1.0); s.add(hemi);
  const key = new THREE.DirectionalLight('#B8C8FF', 1.1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 4; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 160 }); s.add(key, key.target);
  const field = (w, d, z, col, y0 = 0) => { const geo = new THREE.PlaneGeometry(w, d, 160, 1); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hillY(p.getX(i) + 70) + y0); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat(col, { r: 0.95 })); m.position.set(70, 0, z); m.position.x = 70; m.receiveShadow = true; s.add(m); return m; };
  field(320, 200, -40, '#EEF3FA'); field(320, 10, 0, '#AEB6C4', 0.06);
  const houses = HOUSE_X.map((x, j) => { const h = house(['#E8C9A0', '#B7D7C9', '#D9A7A0', '#C9D0E8'][j % 4], '#F4F7FB', true); h.g.position.set(x, hillY(x), -17); s.add(h.g); h.x = x; return h; });
  // town clock at the foot of the hill
  const clockTex = {}; for (const txt of ['11:00', '11:59', '12:00']) clockTex[txt] = textTex([[txt, 150, txt === '12:00' ? '#F8F30C' : '#FF4D4D', 128]], { w: 512, h: 256, bg: '#0E1014' });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ map: clockTex['11:00'] })); board.position.set(-16, 11, -7.6); s.add(board);
  const bf = rbox(6.6, 3.6, 0.4, '#22262E'); bf.position.set(-16, 11, -7.85); s.add(bf);
  const bp = rbox(0.5, 9.4, 0.5, '#22262E'); bp.position.set(-16, 4.7, -7.9); s.add(bp);
  const truck = vehicle('truck', '#C0392B'); s.add(truck.g);
  const santaOpts = { shirt: '#C0392B', pants: '#C0392B', shoe: '#222', cap: '#C0392B', extra: 'stache' };
  const beard = (c) => { const b = rbox(1.0, 0.6, 0.35, '#ffffff'); b.position.set(0, 0.18, 0.58); c.head.add(b); const pom = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat('#ffffff')); pom.position.set(0, 1.5, 0); c.head.add(pom); return c; };
  const santa = beard(avatar(santaOpts)); seat(truck, santa);
  const santaW = beard(avatar(santaOpts)); s.add(santaW.root);
  const elves = [-1.6, 1.6].map((z) => { const c = avatar({ shirt: '#2E9E4F', short: true, pants: '#C0392B', shoe: '#222', cap: '#2E9E4F' }); c.root.scale.setScalar(0.62); truck.g.add(c.root); c.root.position.set(-1.0, 2.8, z); c.root.rotation.y = -Math.PI / 2 + (z > 0 ? 0.6 : -0.6); return c; });
  const hero = makeHero(); s.add(hero.root);
  const keys = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 16), mat('#C9CED6')); keys.add(ring); const k1 = rbox(0.12, 0.6, 0.06, '#F8C34A'); k1.position.y = -0.45; keys.add(k1); s.add(keys);
  const gift = rbox(1.2, 1.2, 1.2, '#E1335D'); const gr = rbox(1.24, 1.24, 0.2, '#ffffff'); gift.add(gr); s.add(gift);
  const prints = Array.from({ length: 16 }, (_, i) => { const p = rbox(0.6, 0.06, 0.9, '#8C95A6'); p.position.set(-40 + i * 2.2, 0.05, 1.2 + (i % 2 ? 0.7 : -0.7)); s.add(p); return p; });
  // falling snow
  const N = 700, sp = new Float32Array(N * 3); const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const dot = canvasTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: 0.7, map: dot, transparent: true, depthWrite: false })); snow.frustumCulled = false; s.add(snow);
  const puffTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const puffs = [0, 1, 2, 3].map(() => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, opacity: 0.8, depthWrite: false })); m.renderOrder = 3; s.add(m); return m; });
  const numTex = new Map(); const num = (n) => { if (!numTex.has(n)) numTex.set(n, textTex([[String(n), 170, '#141619', 128]], { w: 384, h: 256, bg: '#F8C34A' })); return numTex.get(n); };
  return { scene: s, hemi, key, houses, board, clockTex, truck, santa, santaW, elves, hero, keys, gift, prints, snow, puffs, num };
}
export function hillSunAt(set, look) { set.key.position.set(look[0] + 20, look[1] + 40, look[2] + 30); set.key.target.position.set(...look); }
export function resetHill(set, t) {
  for (const c of [set.hero, set.santaW]) { resetC(c); OFF(c.root); }
  resetC(set.santa); seat(set.truck, set.santa); set.elves.forEach((c) => { c.setFace('smile'); c.head.rotation.set(0, 0, 0); });
  OFF(set.truck.g); lightsOn(set.truck, true); OFF(set.keys); OFF(set.gift); set.prints.forEach((p) => (p.visible = false));
  set.houses.forEach((h, j) => { h.glow.color.set('#3A2A22'); h.plate.material.map = set.num(j + 1); });
  set.board.material.map = set.clockTex['11:00']; set.puffs.forEach((m) => (m.visible = false));
  const p = set.snow.geometry.attributes.position; // snow falls 3 units/s, drifts a little, wraps in a 90-unit tall box
  for (let i = 0; i < p.count; i++) { const y = (hash(i + 3) * 90 - t * (2.5 + hash(i) * 1.5)) % 90; p.setXYZ(i, -50 + hash(i) * 240 + Math.sin(t + i) * 0.6, (y + 90) % 90, -40 + hash(i + 7) * 70); }
  p.needsUpdate = true;
}
// truck on the hill road at x (its centre); dist rolls the wheels
export function truckAt(set, x) { setV(set.truck, x, hillY(x), 0, 0, x, hillA(x)); }
export function setHillClock(set, txt) { set.board.material.map = set.clockTex[txt]; }
