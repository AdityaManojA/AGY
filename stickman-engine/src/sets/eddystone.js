import * as THREE from 'three';
import { gloss } from '../materials/gloss.js';
import { clamp, ease, lerp, rng } from '../core/time.js';

// Two lighthouse rocks in the sea (wood tower vs oak-shaped stone tower), a storm, and Plymouth Hoe.
// setOpts: { mode: 'day' | 'storm' }. All anims are pure functions of shot-relative time.
const WOOD = [-8, 0, 0];
const STONE = [8, 0, 0];
const HOE = [200, 0, 0];
const SEA_Y = -0.8;
const WOOD_H = 8.4;
const STONE_H = 7.6;
const COURSES = 16;
const FLASH_FLICKER = [1.0, 0.5, 1.1, 0.55, 0.9, 0.35];

export const stoneR = (y) => 1.0 + 1.35 * Math.pow(1 - clamp(y / STONE_H, 0, 1), 2.2);

function sortAnims(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((a) => a && a.do).map((a, i) => ({ a, i, t: a.t ?? 0 }))
    .sort((x, y) => (x.t !== y.t ? x.t - y.t : x.i - y.i)).map((x) => x.a);
}
const isHidden = (raw) => raw.some((a) => a.do === 'hidden');
const last = (raw, name, tRel) => { let r = null; for (const a of raw) if (a.do === name && (a.t ?? 0) <= tRel + 1e-6) r = a; return r; };
const first = (raw, name) => raw.find((a) => a.do === name) || null;

function canvasTex(w, h, draw, track) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  track(tex);
  return tex;
}

function arrow(len, color, track, radius = 0.09) {
  const g = new THREE.Group();
  const mat = gloss({ base: color, emissive: color, emissiveIntensity: 0.35 });
  const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(radius, radius, len * 0.7, 12)), mat);
  shaft.position.y = len * 0.35;
  const head = new THREE.Mesh(track(new THREE.ConeGeometry(radius * 2.6, len * 0.3, 16)), mat);
  head.position.y = len * 0.85;
  g.add(shaft, head);
  return g; // points along +y from the origin
}

export function buildEddystone(opts = {}, ctx = {}) {
  const storm = opts.mode === 'storm';
  const group = new THREE.Group();
  const disposables = [];
  const T = (x) => { disposables.push(x); return x; };
  const rand = rng('eddystone');
  const props = {};
  const updaters = [];

  // ---------------- sea ----------------
  const seaMat = T(new THREE.MeshPhysicalMaterial({
    color: storm ? 0x2a4b5f : 0x1f7fae, roughness: storm ? 0.2 : 0.1, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05,
  }));
  const seaGeo = T(new THREE.PlaneGeometry(240, 160, 120, 80));
  seaGeo.rotateX(-Math.PI / 2);
  const seaBase = Float32Array.from(seaGeo.attributes.position.array);
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.position.set(0, SEA_Y, -20);
  sea.receiveShadow = true;
  group.add(sea);
  const amp = storm ? 0.42 : 0.07;
  updaters.push((t) => {
    const p = seaGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = seaBase[i * 3], z = seaBase[i * 3 + 2];
      p.setY(i, amp * (Math.sin(x * 0.35 - t * 1.7 + z * 0.12) + 0.6 * Math.sin(z * 0.5 + t * 1.3 + x * 0.2) + 0.3 * Math.sin((x + z) * 1.1 - t * 2.6)));
    }
    p.needsUpdate = true;
    seaGeo.computeVertexNormals();
  });

  // foam rings around the rocks
  const foamMat = T(new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.75, depthWrite: false }));
  const foams = [];
  for (const [c, r] of [[WOOD, 2.9], [STONE, 4.3]]) {
    const f = new THREE.Mesh(T(new THREE.RingGeometry(r, r + 0.35, 40)), foamMat);
    f.rotation.x = -Math.PI / 2; f.position.set(c[0], SEA_Y + 0.06, c[2]);
    group.add(f); foams.push(f);
  }
  updaters.push((t) => foams.forEach((f, i) => { const s = 1 + 0.05 * Math.sin(t * 2.2 + i * 2); f.scale.set(s, s, 1); f.position.y = SEA_Y + 0.06 + (storm ? 0.25 : 0.03) * Math.sin(t * 1.7 + i); }));

  if (storm) { // dark overcast dome over the storm preset's bright sky
    const sky = canvasTex(4, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#16202b'); gr.addColorStop(0.55, '#33424f'); gr.addColorStop(1, '#5d6c76'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); }, T);
    const dome = new THREE.Mesh(T(new THREE.SphereGeometry(150, 32, 16)), T(new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false })));
    dome.position.y = -10; group.add(dome);
  }

  // ---------------- rocks ----------------
  const rockMat = gloss({ base: '#4d4a48', roughness: 0.45, clearcoat: 0.5 });
  const weedMat = gloss({ base: '#3c5a2e', roughness: 0.6, clearcoat: 0.3 });
  function rock(c, r, seed) {
    const rr = rng(seed);
    const geo = T(new THREE.IcosahedronGeometry(1, 3));
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
      const n = 1 + 0.12 * Math.sin(v.x * 5.1 + v.z * 3.3) + 0.08 * Math.sin(v.y * 7 + v.x * 2);
      v.multiplyScalar(n);
      v.set(v.x * r, v.y * 1.6 - 0.7, v.z * r);
      if (v.y > 0) v.y = 0.0;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, rockMat);
    m.position.set(c[0], 0, c[2]); m.castShadow = m.receiveShadow = true;
    group.add(m);
    for (let k = 0; k < 7; k++) { // loose boulders and weed at the waterline
      const a = rr() * Math.PI * 2, d = r * (0.95 + rr() * 0.25);
      const b = new THREE.Mesh(T(new THREE.DodecahedronGeometry(0.35 + rr() * 0.4, 0)), k % 3 ? rockMat : weedMat);
      b.position.set(c[0] + Math.cos(a) * d, SEA_Y + 0.1 + rr() * 0.3, c[2] + Math.sin(a) * d);
      b.rotation.set(rr() * 3, rr() * 3, rr() * 3); b.castShadow = true;
      group.add(b);
    }
  }
  rock(WOOD, 2.8, 'rock:wood');
  rock(STONE, 4.2, 'rock:stone');

  // ---------------- lantern (shared builder) ----------------
  function lantern(parent, y, r) {
    const g = new THREE.Group(); g.position.y = y; parent.add(g);
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x9fd0e0, emissive: 0xffd36b, emissiveIntensity: 0, roughness: 0.05, transparent: true, opacity: 0.6, clearcoat: 1 });
    T(glassMat);
    const glass = new THREE.Mesh(T(new THREE.CylinderGeometry(r, r, 0.9, 16)), glassMat); glass.position.y = 0.45; g.add(glass);
    const frameMat = gloss({ base: '#1d2124' });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const bar = new THREE.Mesh(T(new THREE.BoxGeometry(0.05, 0.92, 0.05)), frameMat);
      bar.position.set(Math.cos(a) * r, 0.45, Math.sin(a) * r); g.add(bar);
    }
    const dome = new THREE.Mesh(T(new THREE.SphereGeometry(r * 1.08, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), gloss({ base: '#2c3133' }));
    dome.position.y = 0.9; g.add(dome);
    const knob = new THREE.Mesh(T(new THREE.SphereGeometry(0.1, 12, 8)), gloss({ base: '#e8b84a', metal: 1 })); knob.position.y = 0.9 + r * 1.08; g.add(knob);
    const flame = new THREE.Mesh(T(new THREE.SphereGeometry(r * 0.45, 16, 12)), T(new THREE.MeshBasicMaterial({ color: 0xffe38a, toneMapped: false })));
    flame.position.y = 0.45; g.add(flame);
    const light = new THREE.PointLight(0xffc964, 0, 26, 1.3); light.position.y = 0.45; g.add(light);
    const beamMat = T(new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
    const beams = new THREE.Group(); beams.position.y = 0.45; g.add(beams);
    for (const s of [1, -1]) {
      const cone = new THREE.Mesh(T(new THREE.ConeGeometry(0.9, 16, 20, 1, true)), beamMat);
      cone.rotation.z = s * Math.PI / 2; cone.position.x = -s * 8; beams.add(cone);
    }
    const set = (k, t) => {
      glassMat.emissiveIntensity = 1.6 * k; flame.visible = k > 0.02; flame.scale.setScalar(0.4 + 0.6 * k);
      light.intensity = 14 * k; beamMat.opacity = 0.1 * k; beams.visible = opts.beams === true && k > 0.02; beams.rotation.y = t * 1.1;
    };
    set(0, 0);
    return { g, set };
  }
  // lit {t} ramps on over 0.35 s; dark {t} off
  const litLevel = (raw, tRel) => {
    let k = 0;
    for (const a of raw) {
      const dt = tRel - (a.t ?? 0);
      if (dt < 0) continue;
      if (a.do === 'lit') k = clamp(dt / 0.35, 0, 1) * (dt < 0.35 ? (0.6 + 0.4 * Math.sin(dt * 60)) : 1);
      if (a.do === 'dark') k = 0;
    }
    return k;
  };

  // ---------------- wooden tower ----------------
  const plankTex = canvasTex(256, 256, (g) => {
    g.fillStyle = '#b27a44'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? 'rgba(90,50,20,0.18)' : 'rgba(255,220,170,0.12)'; g.fillRect(i * 32, 0, 32, 256);
      g.fillStyle = '#5c3a1c'; g.fillRect(i * 32, 0, 3, 256);
    }
    for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(80,45,20,0.25)'; g.fillRect((k * 37) % 256, (k * 91) % 256, 2, 14); }
  }, T);
  plankTex.repeat.set(3, 3);
  const plankMat = T(new THREE.MeshPhysicalMaterial({ map: plankTex, roughness: 0.4, clearcoat: 0.8 }));
  const trimMat = gloss({ base: '#b8302a' });
  const goldMat = gloss({ base: '#e8b84a', metal: 1 });

  const woodRoot = new THREE.Group(); woodRoot.position.set(...WOOD); group.add(woodRoot);
  const stump = new THREE.Mesh(T(new THREE.CylinderGeometry(0.93, 0.98, 0.5, 8)), plankMat); stump.position.y = 0.25; stump.visible = false; woodRoot.add(stump);
  const woodPivot = new THREE.Group(); woodPivot.position.x = 0.97; woodRoot.add(woodPivot); // tips over its +x base edge
  const woodTower = new THREE.Group(); woodTower.position.x = -0.97; woodPivot.add(woodTower);
  const woodParts = []; // revealed in order by `build`
  const rAt = (y) => lerp(0.98, 0.7, y / WOOD_H);
  for (const [y0, y1] of [[0, 3.0], [3.0, 5.6], [5.6, 7.2]]) {
    const m = new THREE.Mesh(T(new THREE.CylinderGeometry(rAt(y1), rAt(y0), y1 - y0, 8)), plankMat);
    m.position.y = (y0 + y1) / 2; m.castShadow = m.receiveShadow = true;
    const band = new THREE.Mesh(T(new THREE.CylinderGeometry(rAt(y1) + 0.04, rAt(y1) + 0.04, 0.16, 8)), trimMat); band.position.y = (y1 - y0) / 2 - 0.08; m.add(band);
    woodTower.add(m); woodParts.push(m);
  }
  for (const y of [3.0, 5.6]) { // carved balconies with railings and brackets
    const b = new THREE.Group(); b.position.y = y; woodTower.add(b); woodParts.push(b);
    const deck = new THREE.Mesh(T(new THREE.CylinderGeometry(1.45, 1.45, 0.12, 16)), plankMat); b.add(deck);
    const rail = new THREE.Mesh(T(new THREE.TorusGeometry(1.42, 0.04, 6, 32)), goldMat); rail.rotation.x = Math.PI / 2; rail.position.y = 0.5; b.add(rail);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const post = new THREE.Mesh(T(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6)), trimMat); post.position.set(Math.cos(a) * 1.42, 0.25, Math.sin(a) * 1.42); b.add(post);
      if (k % 2 === 0) { const br = new THREE.Mesh(T(new THREE.BoxGeometry(0.08, 0.5, 0.08)), trimMat); br.position.set(Math.cos(a) * 1.1, -0.28, Math.sin(a) * 1.1); br.rotation.z = Math.cos(a) * 0.6; br.rotation.x = -Math.sin(a) * 0.6; b.add(br); }
    }
  }
  const woodTop = new THREE.Group(); woodTop.position.y = 7.2; woodTower.add(woodTop); woodParts.push(woodTop);
  const woodLantern = lantern(woodTop, 0, 0.6);
  for (const s of [-1, 1]) { // pennants
    const pole = new THREE.Mesh(T(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6)), goldMat); pole.position.set(s * 0.75, 0.9, 0); woodTop.add(pole);
    const flag = new THREE.Mesh(T(new THREE.ConeGeometry(0.18, 0.7, 3)), trimMat); flag.rotation.z = -Math.PI / 2; flag.position.set(s * 0.75 + 0.35, 1.35, 0); woodTop.add(flag);
  }

  const woodSplash = spray(70, 'splash:wood', 0xffffff);
  const woodFall = (raw, tRel) => {
    const sn = last(raw, 'snap', tRel);
    if (!sn) return null;
    return tRel - sn.t;
  };
  woodRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) { woodRoot.visible = false; woodSplash.set(null); return; }
    woodRoot.visible = true;
    const b = last(raw, 'build', tRel) || first(raw, 'build');
    const k = b ? clamp((tRel - (b.t ?? 0)) / Math.max(0.05, b.dur ?? 1), 0, 1) : 1;
    woodParts.forEach((p, i) => {
      const u = clamp(k * woodParts.length - i, 0, 1);
      p.visible = u > 0; p.scale.setScalar(u > 0 ? ease.outBack(u) : 1);
    });
    const sw = last(raw, 'sway', tRel);
    let ang = sw ? -0.05 * (0.5 + 0.5 * Math.sin((tRel - sw.t) * 4.2 - Math.PI / 2)) : 0;
    const fall = woodFall(raw, tRel);
    stump.visible = fall !== null;
    let dropY = 0;
    if (fall !== null) {
      ang = -1.62 * Math.pow(clamp(fall / 1.15, 0, 1), 2.2);
      dropY = -2.2 * clamp((fall - 1.3) / 2.0, 0, 1);
      woodTower.position.y = 0.5; // the stump stays on the rock
    } else woodTower.position.y = 0;
    woodPivot.rotation.z = ang; woodPivot.position.y = dropY;
    woodLantern.set(fall !== null && fall > 0.2 ? 0 : litLevel(raw, tRel), tRel);
    woodSplash.set(fall !== null && fall > 1.1 ? { origin: [WOOD[0] + 7.0, SEA_Y, 0], dt: fall - 1.1, mode: 'splash' } : null);
  };
  props.woodtower = woodRoot;

  // ---------------- stone tower (oak-trunk profile, 16 granite courses) ----------------
  const courseTex = [0, 1].map((odd) => canvasTex(512, 64, (g) => {
    g.fillStyle = '#b9b4aa'; g.fillRect(0, 0, 512, 64);
    const rr = rng(`course${odd}`);
    for (let i = 0; i < 12; i++) {
      const x = i * 512 / 12 + (odd ? 21 : 0);
      g.fillStyle = `rgba(${rr() > 0.5 ? '255,250,235' : '60,55,48'},${0.06 + rr() * 0.1})`; g.fillRect(x + 3, 4, 512 / 12 - 6, 56);
      g.fillStyle = '#56524b'; g.fillRect(x, 0, 3, 64);
    }
    g.fillStyle = '#56524b'; g.fillRect(0, 0, 512, 4);
    for (let k = 0; k < 300; k++) { g.fillStyle = rr() > 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(40,40,40,0.2)'; g.fillRect(rr() * 512, rr() * 64, 2, 2); }
  }, T));
  const courseMats = courseTex.map((map) => T(new THREE.MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 0.6 })));
  const stoneRoot = new THREE.Group(); stoneRoot.position.set(...STONE); group.add(stoneRoot);
  const courses = [];
  for (let i = 0; i < COURSES; i++) {
    const y0 = (i / COURSES) * STONE_H, y1 = ((i + 1) / COURSES) * STONE_H;
    const pts = [0, 0.5, 1].map((u) => { const y = lerp(y0, y1, u); return new THREE.Vector2(stoneR(y), y); });
    const m = new THREE.Mesh(T(new THREE.LatheGeometry(pts, 48)), courseMats[i % 2]);
    m.castShadow = m.receiveShadow = true;
    stoneRoot.add(m); courses.push(m);
  }
  const capMat = gloss({ base: '#a8a398', roughness: 0.4 });
  const cap = new THREE.Mesh(T(new THREE.CircleGeometry(1, 48)), capMat); cap.rotation.x = -Math.PI / 2; stoneRoot.add(cap);
  const stoneTop = new THREE.Group(); stoneTop.position.y = STONE_H; stoneRoot.add(stoneTop);
  const gallery = new THREE.Mesh(T(new THREE.CylinderGeometry(1.3, 1.1, 0.16, 32)), capMat); gallery.position.y = 0.08; stoneTop.add(gallery);
  const grail = new THREE.Mesh(T(new THREE.TorusGeometry(1.26, 0.035, 6, 40)), gloss({ base: '#1d2124' })); grail.rotation.x = Math.PI / 2; grail.position.y = 0.55; stoneTop.add(grail);
  for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; const p = new THREE.Mesh(T(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 5)), gloss({ base: '#1d2124' })); p.position.set(Math.cos(a) * 1.26, 0.35, Math.sin(a) * 1.26); stoneTop.add(p); }
  const stoneLantern = lantern(stoneTop, 0.16, 0.62);
  // loose cut blocks on the rock (visible while building)
  const blocks = new THREE.Group(); stoneRoot.add(blocks);
  for (let k = 0; k < 5; k++) {
    const b = new THREE.Mesh(T(new THREE.BoxGeometry(0.7, 0.42, 0.5)), courseMats[k % 2]);
    b.position.set(1.6 + (k % 3) * 0.75, 0.21 + Math.floor(k / 3) * 0.42, 2.4 - Math.floor(k / 3) * 0.1); b.rotation.y = 0.2 * k; b.castShadow = true; blocks.add(b);
  }
  const stoneSpray = spray(110, 'splash:stone', 0xffffff);
  stoneRoot.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    if (isHidden(raw)) { stoneRoot.visible = false; stoneSpray.set(null); return; }
    stoneRoot.visible = true;
    const b = last(raw, 'build', tRel) || first(raw, 'build');
    let k = 1;
    if (b) k = lerp(b.from ?? 0, b.to ?? 1, clamp((tRel - (b.t ?? 0)) / Math.max(0.05, b.dur ?? 1), 0, 1));
    const n = Math.round(k * COURSES);
    courses.forEach((c, i) => { c.visible = i < n; });
    const topY = (n / COURSES) * STONE_H;
    cap.visible = n > 0 && n < COURSES; cap.position.y = topY + 0.002; cap.scale.setScalar(stoneR(topY));
    stoneTop.visible = n >= COURSES; blocks.visible = n < COURSES;
    const xr = last(raw, 'xray', tRel);
    const op = xr ? 1 - 0.55 * clamp((tRel - xr.t) / 0.4, 0, 1) : 1;
    for (const m of courseMats) { m.transparent = op < 0.999; m.opacity = op; m.depthWrite = op >= 0.999; }
    stoneLantern.set(n >= COURSES ? litLevel(raw, tRel) : 0, tRel);
    const hit = last(raw, 'spray', tRel);
    stoneSpray.set(hit && tRel - hit.t < 2.2 ? { origin: [STONE[0] - stoneR(0.8) - 0.1, 0.4, 0], dt: tRel - hit.t, mode: 'climb' } : null);
  };
  props.stonetower = stoneRoot;

  // ---------------- spray particles ----------------
  function spray(n, seed, color) {
    const rr = rng(seed);
    const geo = T(new THREE.SphereGeometry(0.16, 8, 6));
    const mat = T(new THREE.MeshPhysicalMaterial({ color, roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.9 }));
    const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.frustumCulled = false; mesh.visible = false; group.add(mesh);
    const parts = Array.from({ length: n }, () => ({ a: rr() * Math.PI * 2, u: rr(), v: rr(), s: 0.5 + rr() * 1.1, d: rr() * 0.25 }));
    const dm = new THREE.Object3D();
    return {
      set(o) {
        if (!o || o.dt < 0) { mesh.visible = false; return; }
        mesh.visible = true;
        mat.opacity = 0.9 * (1 - clamp((o.dt - 1.0) / 1.0, 0, 1));
        parts.forEach((p, i) => {
          const t = Math.max(0, o.dt - p.d);
          let x, y, z;
          if (o.mode === 'climb') { // hugs the curve: up the tower face, then flares over the top
            const h = Math.min(STONE_H + 1.5, (7 + 6 * p.u) * t - 3 * t * t + 0.0);
            const y0 = Math.max(0, h);
            const out = y0 > STONE_H ? (y0 - STONE_H) * 0.8 : 0;
            const ang = Math.PI + (p.v - 0.5) * 1.6;
            const rr2 = stoneR(Math.min(y0, STONE_H)) + 0.25 + out + p.u * 0.3;
            x = STONE[0] + Math.cos(ang) * rr2; z = Math.sin(ang) * rr2; y = y0 - 4.9 * Math.max(0, t - 1.1) ** 2;
          } else { // splash: ballistic burst
            const sp = 3 + 4 * p.u;
            x = o.origin[0] + Math.cos(p.a) * sp * 0.5 * t; z = o.origin[2] + Math.sin(p.a) * sp * 0.5 * t;
            y = o.origin[1] + (5 + 4 * p.v) * t - 4.9 * t * t;
          }
          dm.position.set(x, Math.max(SEA_Y, y), z); dm.scale.setScalar(p.s * (1 + t * 0.6)); dm.updateMatrix();
          mesh.setMatrixAt(i, dm.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      },
    };
  }

  // ---------------- the storm wave ----------------
  const WAVE_NZ = 48;
  const WAVE_SURF_SEGS = 44;
  const WAVE_NP = WAVE_SURF_SEGS + 4;
  const WAVE_Z_HALF = 1.28; // ~6.14 m along z at default height 2.4
  const WAVE_SWELL = [
    [-2.10, 0.00], [-1.50, 0.32], [-0.90, 0.82], [-0.38, 1.45],
    [0.05, 1.95], [0.38, 2.12], [0.62, 2.00], [0.72, 1.75],
    [0.56, 1.52], [0.42, 1.32], [0.30, 1.02], [0.28, 0.64],
    [0.40, 0.28], [0.68, 0.00],
  ];
  const WAVE_CURL = [
    [-2.10, 0.00], [-1.48, 0.36], [-0.86, 0.94], [-0.32, 1.64],
    [0.12, 2.16], [0.48, 2.30], [0.80, 2.08], [0.86, 1.66],
    [0.64, 1.38], [0.42, 1.48], [0.14, 1.22], [0.08, 0.74],
    [0.28, 0.30], [0.68, 0.00],
  ];
  const profX = new Float32Array(WAVE_NP + 1);
  const profY = new Float32Array(WAVE_NP + 1);
  const waveCtrlX = new Float32Array(WAVE_CURL.length);
  const waveCtrlY = new Float32Array(WAVE_CURL.length);
  function evalWaveProfile(curl) {
    const m = WAVE_CURL.length;
    for (let i = 0; i < m; i++) {
      waveCtrlX[i] = lerp(WAVE_SWELL[i][0], WAVE_CURL[i][0], curl);
      waveCtrlY[i] = lerp(WAVE_SWELL[i][1], WAVE_CURL[i][1], curl);
    }
    for (let iv = 0; iv <= WAVE_SURF_SEGS; iv++) {
      const t = (iv / WAVE_SURF_SEGS) * (m - 1);
      const idx = Math.min(m - 2, Math.floor(t));
      const f = t - idx;
      const i0 = Math.max(0, idx - 1), i1 = idx, i2 = idx + 1, i3 = Math.min(m - 1, idx + 2);
      const f2 = f * f, f3 = f2 * f;
      profX[iv] = 0.5 * ((2 * waveCtrlX[i1]) + (-waveCtrlX[i0] + waveCtrlX[i2]) * f
        + (2 * waveCtrlX[i0] - 5 * waveCtrlX[i1] + 4 * waveCtrlX[i2] - waveCtrlX[i3]) * f2
        + (-waveCtrlX[i0] + 3 * waveCtrlX[i1] - 3 * waveCtrlX[i2] + waveCtrlX[i3]) * f3);
      profY[iv] = 0.5 * ((2 * waveCtrlY[i1]) + (-waveCtrlY[i0] + waveCtrlY[i2]) * f
        + (2 * waveCtrlY[i0] - 5 * waveCtrlY[i1] + 4 * waveCtrlY[i2] - waveCtrlY[i3]) * f2
        + (-waveCtrlY[i0] + 3 * waveCtrlY[i1] - 3 * waveCtrlY[i2] + waveCtrlY[i3]) * f3);
    }
    profX[WAVE_SURF_SEGS + 1] = 0.68; profY[WAVE_SURF_SEGS + 1] = -0.22;
    profX[WAVE_SURF_SEGS + 2] = -0.71; profY[WAVE_SURF_SEGS + 2] = -0.22;
    profX[WAVE_SURF_SEGS + 3] = -2.10; profY[WAVE_SURF_SEGS + 3] = -0.22;
    profX[WAVE_NP] = -2.10; profY[WAVE_NP] = 0.0;
  }

  const waveGeo = T(new THREE.BufferGeometry());
  const waveVertCount = (WAVE_NZ + 1) * (WAVE_NP + 1);
  const wavePos = new Float32Array(waveVertCount * 3);
  const waveUvs = new Float32Array(waveVertCount * 2);
  const waveIdx = [];
  for (let iu = 0; iu <= WAVE_NZ; iu++) {
    for (let iv = 0; iv <= WAVE_NP; iv++) {
      const k = iu * (WAVE_NP + 1) + iv;
      waveUvs[k * 2] = iu / WAVE_NZ;
      waveUvs[k * 2 + 1] = iv / WAVE_NP;
      if (iu < WAVE_NZ && iv < WAVE_NP) {
        const a = k, b = k + (WAVE_NP + 1), c = b + 1, d = a + 1;
        waveIdx.push(a, b, d, b, c, d);
      }
    }
  }
  waveGeo.setAttribute('position', new THREE.BufferAttribute(wavePos, 3));
  waveGeo.setAttribute('uv', new THREE.BufferAttribute(waveUvs, 2));
  waveGeo.setIndex(waveIdx);

  function updateWaveGeo(curl) {
    evalWaveProfile(curl);
    const p = waveGeo.attributes.position;
    for (let iu = 0; iu <= WAVE_NZ; iu++) {
      const theta = (iu / WAVE_NZ) * Math.PI;
      const s = -Math.cos(theta);
      const sinT = Math.sin(theta);
      const yEnv = Math.pow(sinT, 0.68);
      const xEnv = 0.45 + 0.55 * Math.pow(sinT, 0.55);
      const xBow = 0.35 * (1 - s * s);
      const z = s * WAVE_Z_HALF;
      for (let iv = 0; iv <= WAVE_NP; iv++) {
        const ripple = iv <= WAVE_SURF_SEGS ? 0.025 * yEnv * Math.sin((iv / WAVE_SURF_SEGS) * Math.PI) * Math.sin(s * 9.0 + iv * 0.42) : 0;
        const x = -0.55 + (profX[iv] + 0.55) * xEnv + xBow + ripple;
        const y = profY[iv] * yEnv;
        const idx = iu * (WAVE_NP + 1) + iv;
        p.setXYZ(idx, x, y, z);
      }
    }
    p.needsUpdate = true;
    waveGeo.computeVertexNormals();
  }
  updateWaveGeo(1);

  const waveTex = canvasTex(512, 512, (g) => {
    const rr = rng('wave:tex');
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0.00, '#072e40');
    gr.addColorStop(0.16, '#0d546b');
    gr.addColorStop(0.28, '#1e8da3');
    gr.addColorStop(0.34, '#3fd0d4');
    gr.addColorStop(0.38, '#eef8fc');
    gr.addColorStop(0.54, '#eef8fc');
    gr.addColorStop(0.59, '#106378');
    gr.addColorStop(0.70, '#073144');
    gr.addColorStop(0.83, '#136f88');
    gr.addColorStop(0.90, '#dff3fa');
    gr.addColorStop(1.00, '#072e40');
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);

    // Organic scalloped foam border along crest & barrel roof
    g.fillStyle = '#eef8fc';
    for (let px = 0; px < 512; px += 2) {
      const u = px / 512;
      const topY = (0.37 + 0.018 * Math.sin(u * 28) + 0.01 * Math.sin(u * 61 + 1.1)) * 512;
      const botY = (0.55 + 0.022 * Math.sin(u * 23 + 0.7) + 0.012 * Math.sin(u * 53)) * 512;
      g.fillRect(px, topY, 3, botY - topY);
    }

    // Lacy foam streaks running down the concave face & barrel
    for (let k = 0; k < 42; k++) {
      const x0 = (0.08 + rr() * 0.84) * 512;
      const y0 = (0.48 + rr() * 0.06) * 512;
      const len = (0.16 + rr() * 0.28) * 512;
      const sway = (rr() - 0.5) * 24;
      g.strokeStyle = rr() > 0.3 ? `rgba(236, 249, 255, ${(0.35 + rr() * 0.45).toFixed(2)})` : 'rgba(130, 224, 236, 0.35)';
      g.lineWidth = 2 + rr() * 5;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo(x0 + sway * 0.5, y0 + len * 0.5, x0 + sway, y0 + len);
      g.stroke();
    }

    // Subtle back-slope water striations climbing into the crest
    for (let k = 0; k < 28; k++) {
      const x0 = rr() * 512;
      const y0 = (0.12 + rr() * 0.16) * 512;
      g.strokeStyle = 'rgba(170, 232, 240, 0.22)';
      g.lineWidth = 1.5 + rr() * 2.5;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x0 + (rr() - 0.5) * 14, y0 + 55 + rr() * 50);
      g.stroke();
    }

    // Both z-ends break into frothy whitewater foam
    for (const side of [0, 1]) {
      for (let k = 0; k < 46; k++) {
        const edge = rr() * 0.15;
        const px = (side ? 1 - edge : edge) * 512;
        const py = (0.12 + rr() * 0.80) * 512;
        const r = 6 + rr() * 18 * (1 - edge / 0.16);
        g.fillStyle = rr() > 0.25 ? `rgba(238, 248, 252, ${(0.45 + rr() * 0.45).toFixed(2)})` : 'rgba(165, 228, 238, 0.45)';
        g.beginPath();
        g.ellipse(px, py, r * 0.7, r * 1.4, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }, T);
  waveTex.wrapS = waveTex.wrapT = THREE.ClampToEdgeWrapping;
  waveTex.flipY = false;
  waveTex.needsUpdate = true;

  const wave = new THREE.Group(); wave.visible = false; group.add(wave);
  const waveMat = T(new THREE.MeshPhysicalMaterial({
    map: waveTex, roughness: 0.10, metalness: 0.02, clearcoat: 1.0, clearcoatRoughness: 0.05,
  }));
  const waveBody = new THREE.Mesh(waveGeo, waveMat);
  waveBody.castShadow = true; waveBody.receiveShadow = true; wave.add(waveBody);

  // Sculpted 3D foam puffs: rolling crest (52), breaking ends (44), front toe churn (24)
  const FOAM_CREST = 52, FOAM_END = 44, FOAM_TOE = 24;
  const FOAM_TOTAL = FOAM_CREST + FOAM_END + FOAM_TOE;
  const foamGeo = T(new THREE.SphereGeometry(1, 12, 10));
  const waveFoamMat = gloss({ base: '#eef8fc', roughness: 0.36, clearcoat: 0.5 });
  const foamMesh = new THREE.InstancedMesh(foamGeo, waveFoamMat, FOAM_TOTAL);
  foamMesh.castShadow = true; foamMesh.receiveShadow = true; foamMesh.frustumCulled = false;
  wave.add(foamMesh);
  const foamRand = rng('wave:foam');
  const foamData = Array.from({ length: FOAM_TOTAL }, (_, idx) => {
    if (idx < FOAM_CREST) {
      const frac = idx / (FOAM_CREST - 1);
      return { kind: 'crest', s: lerp(-0.90, 0.90, frac) + (foamRand() - 0.5) * 0.05, phase: foamRand(), r: 0.13 + foamRand() * 0.11, jx: (foamRand() - 0.5) * 0.07, jy: (foamRand() - 0.5) * 0.06 };
    }
    if (idx < FOAM_CREST + FOAM_END) {
      const side = (idx - FOAM_CREST) < FOAM_END / 2 ? -1 : 1;
      return { kind: 'end', side, s: side * (0.74 + foamRand() * 0.28), xOff: -1.15 + foamRand() * 2.05, yOff: 0.04 + foamRand() * 0.50, phase: foamRand(), r: 0.10 + foamRand() * 0.13 };
    }
    const frac = (idx - FOAM_CREST - FOAM_END) / (FOAM_TOE - 1);
    return { kind: 'toe', s: lerp(-0.85, 0.85, frac) + (foamRand() - 0.5) * 0.06, phase: foamRand(), r: 0.08 + foamRand() * 0.08 };
  });
  const foamObj = new THREE.Object3D();

  function updateFoamPuffs(tRel, collapseC) {
    const cEase = ease.outCubic(collapseC);
    for (let i = 0; i < FOAM_TOTAL; i++) {
      const f = foamData[i];
      const sClamp = clamp(f.s, -1, 1);
      const sinT = Math.sqrt(Math.max(0, 1 - sClamp * sClamp));
      const yEnv = Math.pow(sinT, 0.68);
      const xEnv = 0.45 + 0.55 * Math.pow(sinT, 0.55);
      const xBow = 0.35 * (1 - sClamp * sClamp);
      const z = f.s * WAVE_Z_HALF;

      let px = 0, py = 0, rad = f.r;
      if (f.kind === 'crest') {
        const rollU = ((tRel * 1.35 + f.phase) % 1 + 1) % 1;
        const fIdx = lerp(15.5, 27.5, rollU);
        const k0 = Math.floor(fIdx), frac = fIdx - k0;
        px = lerp(profX[k0], profX[Math.min(WAVE_SURF_SEGS, k0 + 1)], frac) + f.jx;
        py = lerp(profY[k0], profY[Math.min(WAVE_SURF_SEGS, k0 + 1)], frac) + f.jy;
        rad *= Math.pow(Math.sin(Math.PI * rollU), 0.45) * (0.45 + 0.55 * yEnv);
      } else if (f.kind === 'end') {
        px = f.xOff;
        py = f.yOff + 0.05 * Math.sin(tRel * 4.2 + f.phase * 6.28);
        rad *= 0.65 + 0.35 * Math.sin(tRel * 3.5 + f.phase * 6.28);
      } else {
        px = 0.66 + 0.08 * Math.sin(tRel * 5.0 + f.phase * 6.28);
        py = 0.05 + 0.06 * (0.5 + 0.5 * Math.cos(tRel * 4.5 + f.phase * 6.28));
        rad *= 0.35 + 0.65 * yEnv;
      }

      const wx = -0.55 + (px + 0.55) * xEnv + xBow + cEase * (0.35 + f.phase * 0.45);
      const wy = Math.max(0.02, py * (f.kind === 'end' ? Math.max(0.35, yEnv) : yEnv) * (1 - 0.7 * cEase));
      const wz = z + (f.kind === 'end' ? f.side * 0.14 * cEase : 0);
      foamObj.position.set(wx, wy, wz);
      foamObj.scale.set(rad * (1 + 0.25 * cEase), rad * (0.82 - 0.35 * cEase), rad * 1.15);
      foamObj.updateMatrix();
      foamMesh.setMatrixAt(i, foamObj.matrix);
    }
    foamMesh.instanceMatrix.needsUpdate = true;
  }

  const waveSpray = spray(80, 'splash:wave', 0xffffff);
  wave.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const h = raw.filter((a) => a.do === 'hit' && (a.t ?? 0) - Math.max(1.6, (a.dur ?? 1.2) + 0.25) <= tRel).pop();
    if (isHidden(raw) || !h) { wave.visible = false; waveSpray.set(null); return; }
    const tgt = h.at === 'stone' ? STONE : WOOD;
    const tr = h.at === 'stone' ? stoneR(1) : 0.98;
    const dur = Math.max(0.05, h.dur ?? 1.2);
    const hScale = h.height ?? 2.4;
    const u = clamp((tRel - (h.t - dur)) / dur, 0, 1); // reaches the tower at h.t
    const after = tRel - h.t;
    const c = after > 0 ? clamp(after / 0.35, 0, 1) : 0;
    const cEase = ease.outCubic(c);
    const preFade = tRel < h.t - dur ? clamp((tRel - (h.t - dur - 0.25)) / 0.25, 0, 1) : 1;
    const swellY = lerp(0.35, 1.0, ease.inOutSine(u)) * (1 + 0.04 * Math.sin(u * Math.PI * 2));
    const sx = hScale * (after > 0 ? 1 + 0.22 * cEase : lerp(0.75, 1.0, ease.outCubic(u)));
    const sy = hScale * (after > 0 ? Math.max(0, 1 - cEase) : swellY * preFade);
    const sz = hScale * (after > 0 ? 1 + 0.16 * cEase : lerp(0.84, 1.0, ease.outCubic(u)));
    wave.visible = sy > 0.01 && preFade > 0.01;
    const travelX = lerp(tgt[0] - 9, tgt[0] - tr - 0.95 * hScale, ease.inOutSine(u));
    wave.position.set(travelX + (after > 0 ? 0.45 * cEase : 0), SEA_Y - 0.14 - (1 - preFade) * 1.2, tgt[2]);
    wave.scale.set(Math.max(0.01, sx), Math.max(0.01, sy), Math.max(0.01, sz));
    const curl = after > 0 ? 1.0 + 0.22 * cEase : lerp(0.22, 1.0, ease.inOutCubic(u));
    updateWaveGeo(curl);
    updateFoamPuffs(tRel, c);
    waveSpray.set(after >= 0 && after < 2.2 && h.at !== 'stone' ? { origin: [tgt[0] - tr, 4.5, 0], dt: after, mode: 'splash' } : null);
  };
  props.wave = wave;

  // ---------------- explainers ----------------
  const lever = new THREE.Group(); lever.visible = false; group.add(lever);
  const push = arrow(2.6, '#e0483a', T, 0.14); push.rotation.z = -Math.PI / 2; push.position.set(WOOD[0] - 3.9, 6.6, 0.6); lever.add(push);
  const pivot = new THREE.Mesh(T(new THREE.ConeGeometry(0.42, 0.62, 3)), gloss({ base: '#f2c230', emissive: '#f2c230', emissiveIntensity: 0.4 }));
  pivot.position.set(WOOD[0] + 0.97, 0.31, 0.9); lever.add(pivot);
  const swing = new THREE.Mesh(T(new THREE.TorusGeometry(2.2, 0.09, 8, 32, Math.PI / 3)), gloss({ base: '#e0483a', emissive: '#e0483a', emissiveIntensity: 0.35 }));
  swing.position.set(WOOD[0] + 0.97, 0.2, 0.9); swing.rotation.z = Math.PI / 3; lever.add(swing);
  const swingHead = new THREE.Mesh(T(new THREE.ConeGeometry(0.24, 0.5, 12)), gloss({ base: '#e0483a' }));
  swingHead.position.set(WOOD[0] + 0.97 + 2.2 * Math.cos(Math.PI / 3), 0.2 + 2.2 * Math.sin(Math.PI / 3), 0.9); swingHead.rotation.z = Math.PI / 3 + Math.PI; lever.add(swingHead);
  const lineMat = T(new THREE.LineDashedMaterial({ color: 0xfff3c0, dashSize: 0.25, gapSize: 0.18 }));
  const lline = new THREE.Line(T(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(WOOD[0] + 0.97, 0, 1.0), new THREE.Vector3(WOOD[0] - 0.5, 6.6, 1.0)])), lineMat);
  lline.computeLineDistances(); lever.add(lline);
  lever.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const s = last(raw, 'show', tRel);
    if (isHidden(raw) || !s) { lever.visible = false; return; }
    lever.visible = true;
    const k = ease.outBack(clamp((tRel - s.t) / 0.35, 0, 1));
    push.scale.setScalar(Math.max(0.01, k)); push.position.x = WOOD[0] - 3.9 + 0.25 * Math.sin((tRel - s.t) * 9);
    pivot.scale.setScalar(Math.max(0.01, k)); swing.scale.setScalar(Math.max(0.01, k)); swingHead.scale.setScalar(Math.max(0.01, k));
  };
  props.lever = lever;

  const cog = new THREE.Group(); cog.visible = false; group.add(cog);
  const ball = new THREE.Mesh(T(new THREE.SphereGeometry(0.42, 24, 16)), gloss({ base: '#f08a24', emissive: '#f08a24', emissiveIntensity: 0.6 }));
  ball.position.set(STONE[0], 1.5, 0); cog.add(ball);
  const down = arrow(1.2, '#f08a24', T, 0.1); down.rotation.z = Math.PI; down.position.set(STONE[0], 1.05, 0); cog.add(down);
  cog.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const s = last(raw, 'show', tRel);
    if (isHidden(raw) || !s) { cog.visible = false; return; }
    cog.visible = true;
    const k = ease.outBack(clamp((tRel - s.t) / 0.35, 0, 1));
    ball.scale.setScalar(Math.max(0.01, k * (1 + 0.06 * Math.sin((tRel - s.t) * 8)))); down.scale.setScalar(Math.max(0.01, k));
  };
  props.cog = cog;

  // blue chevrons riding up the curved face (-x side) and flaring over the top
  const flow = new THREE.Group(); flow.visible = false; group.add(flow);
  const flowPts = [];
  for (let i = 0; i <= 24; i++) { const y = (i / 24) * (STONE_H + 1.6); const yy = Math.min(y, STONE_H); flowPts.push(new THREE.Vector3(STONE[0] - stoneR(yy) - 0.35 - (y > STONE_H ? (y - STONE_H) * 0.9 : 0), y, 0.9)); }
  const flowCurve = new THREE.CatmullRomCurve3(flowPts);
  const flowMat = gloss({ base: '#3d8ee0', emissive: '#3d8ee0', emissiveIntensity: 0.45 });
  const tube = new THREE.Mesh(T(new THREE.TubeGeometry(flowCurve, 60, 0.05, 6, false)), flowMat); flow.add(tube);
  const chev = Array.from({ length: 5 }, () => { const c = new THREE.Mesh(T(new THREE.ConeGeometry(0.22, 0.5, 12)), flowMat); flow.add(c); return c; });
  const up = new THREE.Vector3(0, 1, 0);
  flow.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const s = last(raw, 'show', tRel);
    if (isHidden(raw) || !s) { flow.visible = false; return; }
    flow.visible = true;
    const dt = tRel - s.t;
    tube.scale.setScalar(1);
    chev.forEach((c, i) => {
      const u = ((dt * 0.55 + i / chev.length) % 1);
      c.position.copy(flowCurve.getPointAt(u));
      c.quaternion.setFromUnitVectors(up, flowCurve.getTangentAt(u));
      c.visible = dt > i * 0.08;
    });
  };
  props.flow = flow;

  // the jigsaw: one course of dovetailed granite blocks around a centre stone
  const course = new THREE.Group(); course.visible = false; course.position.set(STONE[0], STONE_H + 2.2, 0); group.add(course);
  const NB = 8, R0 = 0.42, R1 = 1.55, RM = (R0 + R1) / 2, WR = 0.12, WT = 0.25, D = 0.3;
  const P = (r, a, dn = 0) => new THREE.Vector2(r * Math.cos(a) - dn * Math.sin(a), r * Math.sin(a) + dn * Math.cos(a));
  const blockMats = [gloss({ base: '#ded6c6', roughness: 0.5 }), gloss({ base: '#6f6a62', roughness: 0.5 })];
  const blockMat = blockMats[0];
  const edgeMat = T(new THREE.LineBasicMaterial({ color: 0x1b1b1b }));
  const courseBlocks = [];
  for (let b = 0; b < NB; b++) {
    const a0 = (b / NB) * Math.PI * 2, a1 = ((b + 1) / NB) * Math.PI * 2;
    const s = new THREE.Shape();
    const pts = [];
    for (let k = 0; k <= 6; k++) pts.push(P(R0, lerp(a0, a1, k / 6)));
    pts.push(P(RM - WR, a1), P(RM - WT, a1, D), P(RM + WT, a1, D), P(RM + WR, a1));
    for (let k = 0; k <= 10; k++) pts.push(P(R1, lerp(a1, a0, k / 10)));
    pts.push(P(RM + WR, a0), P(RM + WT, a0, D), P(RM - WT, a0, D), P(RM - WR, a0));
    pts.forEach((p, i) => (i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y)));
    const geo = T(new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false }));
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, blockMats[b % 2]); m.castShadow = true;
    const mid = (a0 + a1) / 2; geo.translate(-RM * Math.cos(mid) * 0.03, 0, RM * Math.sin(mid) * 0.03); // hairline gap so each block reads
    m.scale.setScalar(0.96);
    m.add(new THREE.LineSegments(T(new THREE.EdgesGeometry(geo, 30)), edgeMat));
    const holder = new THREE.Group(); holder.add(m); course.add(holder);
    courseBlocks.push({ holder, dir: new THREE.Vector3(Math.cos((a0 + a1) / 2), 0, -Math.sin((a0 + a1) / 2)) });
  }
  const centre = new THREE.Mesh(T(new THREE.CylinderGeometry(R0 - 0.01, R0 - 0.01, 0.4, 32)), blockMat); centre.position.y = 0.2; course.add(centre);
  const pushArrow = arrow(1.1, '#3d8ee0', T, 0.09); course.add(pushArrow);
  course.userData.applyAnim = (list, tRel) => {
    const raw = sortAnims(list);
    const s = last(raw, 'assemble', tRel) || first(raw, 'assemble');
    if (isHidden(raw) || !s) { course.visible = false; return; }
    course.visible = true;
    const dur = s.dur ?? 1.2;
    courseBlocks.forEach((cb, i) => {
      const u = ease.outCubic(clamp((tRel - (s.t ?? 0) - (i / NB) * dur * 0.6) / (dur * 0.4), 0, 1));
      cb.holder.position.copy(cb.dir).multiplyScalar((1 - u) * 1.6);
      cb.holder.position.y = (1 - u) * 0.6;
    });
    const p = last(raw, 'push', tRel);
    pushArrow.visible = !!p;
    if (p) { // blue arrow shoves one block outward; it only shivers, the tabs hold
      const dt = tRel - p.t;
      const cb = courseBlocks[0];
      pushArrow.position.copy(cb.dir).multiplyScalar(-0.1); pushArrow.position.y = 0.2;
      pushArrow.quaternion.setFromUnitVectors(up, cb.dir);
      pushArrow.scale.setScalar(Math.max(0.01, ease.outBack(clamp(dt / 0.3, 0, 1))));
      cb.holder.position.addScaledVector(cb.dir, 0.03 * Math.sin(dt * 40) * Math.exp(-dt * 2));
    }
  };
  props.course = course;

  // ---------------- ships ----------------
  function ship(seed) {
    const g = new THREE.Group(); g.visible = false; group.add(g);
    const hullShape = new THREE.Shape();
    [[-1.6, 0.9], [-1.35, 0], [1.2, 0], [1.9, 0.9]].forEach(([x, y], i) => (i ? hullShape.lineTo(x, y) : hullShape.moveTo(x, y)));
    const hg = T(new THREE.ExtrudeGeometry(hullShape, { depth: 1.1, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.15, bevelSegments: 2 }));
    hg.translate(0, 0, -0.55);
    const hull = new THREE.Mesh(hg, gloss({ base: '#6b3f22' })); hull.castShadow = true; g.add(hull);
    const stripe = new THREE.Mesh(T(new THREE.BoxGeometry(3.3, 0.14, 1.32)), gloss({ base: '#e8b84a' })); stripe.position.set(0.2, 0.72, 0); g.add(stripe);
    const sailMat = gloss({ base: '#f6f1e4', roughness: 0.5 });
    for (const [x, h] of [[-0.4, 2.6], [0.9, 2.1]]) {
      const mast = new THREE.Mesh(T(new THREE.CylinderGeometry(0.06, 0.07, h + 0.6, 8)), gloss({ base: '#4a2c16' })); mast.position.set(x, 0.9 + (h + 0.6) / 2, 0); g.add(mast);
      for (const [y, w] of [[0.9 + h * 0.35, 1.3], [0.9 + h * 0.75, 1.0]]) {
        const sail = new THREE.Mesh(T(new THREE.BoxGeometry(0.06, h * 0.36, w * 1.4)), sailMat); sail.position.set(x + 0.08, y, 0); sail.castShadow = true; g.add(sail);
      }
    }
    const fl = new THREE.Mesh(T(new THREE.ConeGeometry(0.12, 0.5, 3)), trimMat); fl.rotation.z = -Math.PI / 2; fl.position.set(-0.15, 4.05, 0); g.add(fl);
    const lamp = new THREE.Mesh(T(new THREE.SphereGeometry(0.12, 10, 8)), T(new THREE.MeshBasicMaterial({ color: 0xffd36b, toneMapped: false }))); lamp.position.set(-1.5, 1.3, 0); g.add(lamp);
    const ph = rng(seed)() * 6;
    g.userData.applyAnim = (list, tRel) => {
      const raw = sortAnims(list);
      const s = raw.filter((a) => a.do === 'sail').filter((a, i) => i === 0 || (a.t ?? 0) <= tRel).pop();
      if (isHidden(raw) || !s) { g.visible = false; return; }
      g.visible = true;
      const u = clamp((tRel - (s.t ?? 0)) / Math.max(0.05, s.dur ?? 3), 0, 1);
      const from = s.from || [0, 0, 0], to = s.to || from;
      g.position.set(lerp(from[0], to[0], u), SEA_Y - 0.1 + 0.12 * Math.sin(tRel * 2.1 + ph), lerp(from[2], to[2], u));
      g.rotation.y = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
      g.rotation.x = 0.05 * Math.sin(tRel * 1.7 + ph); g.rotation.z = 0.04 * Math.sin(tRel * 1.3 + ph);
    };
    return g;
  }
  props.ship = ship('ship1');
  props.ship2 = ship('ship2');

  // ---------------- rain + lightning flash (storm only) ----------------
  const rainGroup = new THREE.Group(); rainGroup.visible = storm; group.add(rainGroup);
  const NR = 1400;
  const rainMesh = new THREE.InstancedMesh(T(new THREE.PlaneGeometry(0.035, 0.9)), T(new THREE.MeshBasicMaterial({ color: 0xdaf2ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })), NR);
  rainMesh.frustumCulled = false; rainGroup.add(rainMesh);
  const rainE = Array.from({ length: NR }, () => ({ x: (rand() - 0.5) * 44, z: -16 + rand() * 30, y0: rand() * 15, sp: 15 + rand() * 5 }));
  const rd = new THREE.Object3D();
  updaters.push((t) => {
    if (!rainGroup.visible) return;
    rainE.forEach((r, i) => { const y = 14 - ((r.y0 + t * r.sp) % 15); rd.position.set(r.x + (14 - y) * 0.12, y, r.z); rd.rotation.set(0, 0, -0.14); rd.updateMatrix(); rainMesh.setMatrixAt(i, rd.matrix); });
    rainMesh.instanceMatrix.needsUpdate = true;
  });
  rainGroup.userData.applyAnim = (list) => { rainGroup.visible = storm && !isHidden(sortAnims(list)); };
  props.rain = rainGroup;

  const lp = ctx.lightPreset;
  const base = lp ? { lift: lp.grade?.lift ? [...lp.grade.lift] : null, gain: lp.grade?.gain ? [...lp.grade.gain] : null, bloom: lp.bloom ?? 0.35, amb: lp.ambient?.isColor ? lp.ambient.getHex() : null } : null;
  const flashLight = new THREE.DirectionalLight(0xeef2ff, 0); flashLight.position.set(-10, 30, 20); group.add(flashLight);
  const flash = new THREE.Group(); group.add(flash);
  flash.userData.applyAnim = (list, tRel, fps = 30) => {
    const raw = sortAnims(list);
    let k = 0;
    if (!isHidden(raw)) for (const a of raw) if (a.do === 'on') {
      const f = Math.floor((tRel - (a.t ?? 0)) * fps + 1e-4);
      if (f >= 0 && f < FLASH_FLICKER.length) k = Math.max(k, FLASH_FLICKER[f] * 0.8);
    }
    flashLight.intensity = 6 * k;
    if (lp && base) {
      if (base.lift) lp.grade.lift = base.lift.map((v, i) => v + [0.4, 0.42, 0.5][i] * k);
      if (base.gain) lp.grade.gain = base.gain.map((v, i) => v + [0.4, 0.42, 0.5][i] * k);
      lp.bloom = base.bloom + 0.4 * k;
      if (base.amb !== null) lp.ambient.setHex(base.amb).lerp(new THREE.Color(0xeef6ff), k * 0.8);
    }
  };
  props.flash = flash;

  // ---------------- Plymouth Hoe today ----------------
  const hoe = new THREE.Group(); hoe.position.set(...HOE); group.add(hoe);
  const grass = new THREE.Mesh(T(new THREE.BoxGeometry(70, 1, 36)), gloss({ base: '#5c9a3c', roughness: 0.55, clearcoat: 0.4 }));
  grass.position.set(0, -0.5, 6); grass.receiveShadow = true; hoe.add(grass);
  const path = new THREE.Mesh(T(new THREE.BoxGeometry(70, 0.04, 2.2)), gloss({ base: '#d9c9a3', roughness: 0.6 })); path.position.set(0, 0.02, 4.2); path.receiveShadow = true; hoe.add(path);
  const hoeSea = new THREE.Mesh(T(new THREE.PlaneGeometry(400, 200)), gloss({ base: '#2f86b8', roughness: 0.12 }));
  hoeSea.rotation.x = -Math.PI / 2; hoeSea.position.set(0, -6, -110); hoe.add(hoeSea);
  const cliff = new THREE.Mesh(T(new THREE.BoxGeometry(70, 6, 2)), gloss({ base: '#7d7468', roughness: 0.5 })); cliff.position.set(0, -3, -12.4); hoe.add(cliff);
  const red = gloss({ base: '#c8322e' }), white = gloss({ base: '#f4f1ea' });
  for (let i = 0; i < COURSES; i++) {
    const y0 = (i / COURSES) * STONE_H, y1 = ((i + 1) / COURSES) * STONE_H;
    const pts = [0, 0.5, 1].map((u) => { const y = lerp(y0, y1, u); return new THREE.Vector2(stoneR(y) * 0.8, y); });
    const m = new THREE.Mesh(T(new THREE.LatheGeometry(pts, 40)), Math.floor(i / 2) % 2 ? white : red); m.castShadow = true; hoe.add(m);
  }
  const hTop = new THREE.Group(); hTop.position.y = STONE_H; hoe.add(hTop);
  const hg = new THREE.Mesh(T(new THREE.CylinderGeometry(1.1, 0.95, 0.16, 32)), white); hg.position.y = 0.08; hTop.add(hg);
  const hoeLantern = lantern(hTop, 0.16, 0.55);
  hoeLantern.set(0, 0);
  for (let k = 0; k < 9; k++) { // railings, benches, flowerbeds
    const x = -24 + k * 6;
    const bench = new THREE.Mesh(T(new THREE.BoxGeometry(1.6, 0.45, 0.5)), gloss({ base: '#2f5a3a' })); bench.position.set(x + 3, 0.22, 6.2); bench.castShadow = true; if (Math.abs(x + 3) > 3) hoe.add(bench);
  }
  for (let k = 0; k < 30; k++) { const post = new THREE.Mesh(T(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6)), gloss({ base: '#1d2124' })); post.position.set(-30 + k * 2, 0.45, -10.8); hoe.add(post); }
  const hrail = new THREE.Mesh(T(new THREE.BoxGeometry(60, 0.06, 0.06)), gloss({ base: '#1d2124' })); hrail.position.set(0, 0.9, -10.8); hoe.add(hrail);
  const farLight = new THREE.Mesh(T(new THREE.CylinderGeometry(0.5, 0.9, 6, 16)), gloss({ base: '#9a948a' })); farLight.position.set(18, -4, -120); hoe.add(farLight);

  const anchors = {
    'wood.base': [WOOD[0], 0, 0],
    'wood.deck': [WOOD[0] + 1.25, 0, 1.95],
    'wood.top': [WOOD[0], WOOD_H, 0],
    'stone.base': [STONE[0], 0, 0],
    'stone.deck': [STONE[0] - 0.9, 0, 3.0],
    'stone.block': [STONE[0] + 1.6, 0, 2.4],
    'stone.top': [STONE[0], STONE_H, 0],
    'sea.mid': [0, SEA_Y, 0],
    'hoe.tower': [HOE[0], 0, 0],
    'hoe.lawn': [HOE[0], 0, 5.0],
  };

  function applyProps(specs, tRel = 0, fps = 30) {
    const done = new Set();
    for (const s of specs || []) { const p = props[s.id]; if (p?.userData?.applyAnim) { p.userData.applyAnim(s.anim, tRel, fps); done.add(s.id); } }
    for (const [id, p] of Object.entries(props)) if (!done.has(id)) p.userData.applyAnim?.([], tRel, fps);
  }
  function update(tSec, frame) {
    const t = (typeof frame === 'number' ? frame : Math.round(tSec * 30)) / 30;
    for (const u of updaters) u(t);
  }
  applyProps([], 0, 30);
  update(0, 0);

  return { group, anchors, props, applyProps, update, dispose() { for (const d of disposables) d.dispose?.(); } };
}
