// Party Town climax set: New Year's Eve on the frozen lake.
// Everything that moves is a pure function of t (frames render out of order).
// Layout (world units, avatar ~5.1 tall): stage at z -27 facing +z, crowd x -24..24 / z -14..16 facing the stage (-z),
// shore bank at z 30, hero's porch at z 36..42 facing the lake.
import {
  THREE, COL, SHIRTS, D2R, avatar, rbox, mat, emis, sign, textTex, canvasTex, gradientBg, crowdLayout, knitTube, setTubeProgress,
  resetPose, clamp01, smooth, lerp, RoundedBoxGeometry,
} from '../lib.js';

// ---------- constants ----------
const BEAT = 144 / 60; // the party bed
const N_CROWD = 40;
const CROWD = { x0: -16, x1: 16, z0: -21, z1: 23 }; // deep rather than wide: it fills a portrait frame
// crowdLayout in a space squashed in x: true spacing >= 3.8 front-to-back and >= 8 side-by-side, so in-plane dancing arms
// (reach 3.6 sideways) and forward shivering arms (reach 2.5 in front) never meet a neighbour
const LAYOUT_MIN = 3.8, LAYOUT_SX = 8 / 3.8;
const R_RING = 0.94, R_TUBE = 0.22, Y_RING = 4.0 + R_TUBE, COIL = 0.46; // scarf loop resting on the shoulders, clear of the head corners
const SHORE_Z = 30, SNOW_Y = 0.8, DECK_Y = 2.2, DECK_Z0 = 36, WALL_Z = 42;
const STAGE_Y = 1.6, DJ_Z = -29.6;

export const heroPorchSpot = { pos: [0, DECK_Y, 38.6], yaw: Math.PI }; // on the porch, facing the lake (-z)
export const bouncerSpot = { pos: [4.6, SNOW_Y, 33.2], yaw: Math.atan2(0 - 4.6, 38.6 - 33.2) }; // on the snow beside the steps, facing the hero

const hash = (n) => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const v3 = (a) => new THREE.Vector3(...a);
const polar = (c, r, a, y) => [c[0] + Math.cos(a) * r, y, c[1] + Math.sin(a) * r];

// ---------- small props ----------
function pine(s, x, z, h, y0 = SNOW_Y) {
  const g = new THREE.Group(); g.position.set(x, y0, z); s.add(g);
  const trunk = rbox(0.5, h * 0.3, 0.5, '#4A3426'); trunk.position.y = h * 0.15; g.add(trunk);
  for (let k = 0; k < 3; k++) {
    const r = h * (0.32 - k * 0.075), hh = h * 0.38, y = h * (0.3 + k * 0.2) + hh / 2;
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, hh, 9), mat('#24533F', { r: 0.9 })); c.position.y = y; c.castShadow = true; g.add(c);
    const sn = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, hh * 0.42, 9), mat('#EEF3FA', { r: 0.9 })); sn.position.y = y + hh * 0.31; g.add(sn);
  }
  return g;
}
function iceTexture() {
  const t = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#C3DAEA'; g.fillRect(0, 0, w, h);
    let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() * h, rad = 50 + r() * 170;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, r() < 0.55 ? 'rgba(255,255,255,0.22)' : 'rgba(90,140,190,0.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    const crack = (x, y, a, n, wdt) => {
      g.lineWidth = wdt; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < n; k++) {
        a += (r() - 0.5) * 1.0; x += Math.cos(a) * 16; y += Math.sin(a) * 16; g.lineTo(x, y);
        if (r() < 0.1 && wdt > 1.2) { g.stroke(); crack(x, y, a + (r() < 0.5 ? 1 : -1) * (0.6 + r()), 4 + r() * 6, wdt * 0.6); g.lineWidth = wdt; g.beginPath(); g.moveTo(x, y); }
      }
      g.stroke();
    };
    for (let i = 0; i < 22; i++) { g.strokeStyle = 'rgba(255,255,255,0.75)'; crack(80 + r() * (w - 160), 80 + r() * (h - 160), r() * 6.28, 8 + r() * 12, 1.5 + r() * 1.5); }
    for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(70,110,150,0.35)'; crack(80 + r() * (w - 160), 80 + r() * (h - 160), r() * 6.28, 6 + r() * 10, 1.2); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 8); return t;
}
function dotTexture() {
  return canvasTex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
}
function house(s, x, z, col, yaw = 0, warm) {
  const g = new THREE.Group(); g.position.set(x, SNOW_Y, z); g.rotation.y = yaw; s.add(g);
  const body = rbox(8, 7, 7, col, { knit: true }); body.position.y = 3.5; g.add(body);
  const roof = rbox(9, 1.2, 8, '#7A3B3B'); roof.position.y = 7.5; g.add(roof);
  const snow = rbox(9.2, 0.5, 8.2, '#EEF3FA'); snow.position.y = 8.3; g.add(snow);
  for (const dx of [-2.2, 2.2]) { const w = rbox(1.7, 1.9, 0.2, '#000', { material: warm }); w.position.set(dx, 4.4, -3.55); g.add(w); }
  const door = rbox(1.6, 3.0, 0.2, '#4A3426'); door.position.set(0, 1.5, -3.55); g.add(door);
  return g;
}

// ---------- avatar helpers ----------
function resetAll(c) {
  resetPose(c); c.root.position.set(c.home[0], c.baseY ?? 0, c.home[1]); c.root.rotation.y = c.yaw;
  c.armL.position.set(1.5, 2, 0); c.armR.position.set(-1.5, 2, 0);
}
function shortsAndShins(c, shortsCol, i) { // party shorts: the leg box is the shorts colour, bare shins over it
  for (const [leg, d] of [[c.legL, 1.02], [c.legR, 1.03]]) { // different depths: no coplanar faces where the two shins meet
    const shin = rbox(1.02, 0.86, d, COL.skin, { r: 0.6 }); shin.position.y = -1.23; leg.add(shin);
  }
  c.legL.children[0].material = mat(shortsCol, { knit: true }); c.legR.children[0].material = mat(shortsCol, { knit: true });
}
function partyHat(c, col) {
  const g = new THREE.Group(); g.position.set(0, 1.1, 0); g.rotation.z = 0.12; c.head.add(g);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.95, 20), mat(col, { r: 0.6 })); cone.position.y = 0.47; cone.castShadow = true; g.add(cone);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), mat('#ffffff')); pom.position.y = 0.98; g.add(pom);
  return g;
}
// arms forward and inward, hands meeting in front of the chest. The shoulder pivots move to the torso front so the
// rigid arm boxes stay in front of the torso instead of cutting through it.
function armsFront(c, fwd, inw, jL = 0, jR = 0) {
  c.armL.position.set(1.55, 2, 0.62); c.armR.position.set(-1.55, 2, 0.62);
  c.armL.rotation.set(-fwd + jL, 0, -inw); c.armR.rotation.set(-fwd + jR, 0, inw);
}
const beatAir = (t, off) => { const ph = ((t * BEAT + off) % 1 + 1) % 1; return ph < 0.5 ? Math.sin((ph / 0.5) * Math.PI) : 0; };

function partyPose(c, t) {
  resetAll(c);
  const sd = c.seed, air = beatAir(t, sd * 0.08), b = (t * BEAT * 0.5 + sd) * Math.PI * 2;
  c.pelvis.position.y = 2 + 0.34 * air;
  c.legL.rotation.x = 0.22 * air; c.legR.rotation.x = -0.22 * air;
  c.torso.rotation.z = 0.08 * Math.sin(b); c.head.rotation.z = -0.12 * Math.sin(b); c.head.rotation.y = 0.18 * Math.sin(b * 0.5 + sd);
  const st = c.style;
  if (st === 0) { // both arms pump on the beat
    c.armL.rotation.z = (125 + 40 * air) * D2R; c.armR.rotation.z = -(125 + 40 * air) * D2R;
  } else if (st === 1) { // one fist pumping, other hand on the hip
    c.armR.rotation.z = -(140 + 30 * air) * D2R; c.armL.rotation.z = 0.35;
  } else { // both arms up, waving side to side
    const w = Math.sin(b); c.armL.rotation.z = (150 + 18 * w) * D2R; c.armR.rotation.z = -(150 - 18 * w) * D2R;
  }
  c.setFace(((t + sd) % 2.7) < 0.1 ? 'blink' : (st === 1 ? 'shout' : 'grin'));
}
function freezePose(c, t) {
  resetAll(c);
  const sd = c.seed, f = t * Math.PI * 2;
  c.root.position.x += 0.035 * Math.sin(f * 11 + sd * 7); c.root.position.z += 0.02 * Math.sin(f * 13 + sd * 3);
  c.torso.rotation.z = 0.025 * Math.sin(f * 12.5 + sd);
  c.head.rotation.z = 0.05 * Math.sin(f * 14 + sd * 2); c.head.rotation.x = 0.1;
  armsFront(c, 1.3, 0.42, 0.05 * Math.sin(f * 15 + sd), 0.05 * Math.sin(f * 15 + sd + 2));
  c.setFace('shiver');
}
function warmPose(c, t) { // wrapped in the scarf: hops on the beat, free arms wave; no torso tilt so the loop stays put
  resetAll(c);
  const sd = c.seed, air = beatAir(t, sd * 0.05), b = (t * BEAT * 0.5 + sd) * Math.PI * 2;
  c.pelvis.position.y = 2 + 0.24 * air;
  c.head.rotation.y = 0.15 * Math.sin(b * 0.5 + sd);
  const wave = 0.5 + 0.5 * Math.sin(b * 2);
  c.armL.rotation.z = c.freeL ? (12 + 30 * wave) * D2R : 0.03;
  c.armR.rotation.z = c.freeR ? -(12 + 30 * (1 - wave)) * D2R : -0.03;
  c.setFace(((t + sd) % 2.9) < 0.1 ? 'blink' : 'grin');
}

// ---------- the scarf path ----------
// local frame of a crowd member: x = their left/right, z = their front
const toLocal = (p, x, z) => { const dx = x - p.x, dz = z - p.z, c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [dx * c - dz * s, dx * s + dz * c]; };
function segHits(a, b, ppl, skip, low) { // does the straight hop a->b pass through a third person's space?
  const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / 0.25);
  for (let k = 1; k < n; k++) {
    const x = lerp(a.x, b.x, k / n), z = lerp(a.z, b.z, k / n);
    for (let i = 0; i < ppl.length; i++) {
      if (skip.includes(i)) continue;
      const [lx, lz] = toLocal(ppl[i], x, z);
      if (low ? (Math.abs(lx) < 1.5 && lz > -1.2 && lz < 1.2) : (Math.abs(lx) < 2.8 && lz > -1.2 && lz < 3.0)) return true;
    }
  }
  return false;
}
function planScarf(ppl, bank) {
  // nearest-neighbour walk from the bank, then 2-opt; a hop that would pass through a third person costs 1000
  const n = ppl.length, P = [...ppl, bank], B = n;
  const cost = P.map((a, i) => P.map((b, j) => (i === j ? 0 : Math.hypot(a.x - b.x, a.z - b.z) + (segHits(a, b, ppl, [i, j], i === B || j === B) ? 1000 : 0))));
  const used = ppl.map(() => false), path = [B];
  for (let step = 0; step < n; step++) {
    const cur = path[path.length - 1];
    let best = -1; for (let i = 0; i < n; i++) if (!used[i] && (best < 0 || cost[cur][i] < cost[cur][best])) best = i;
    used[best] = true; path.push(best);
  }
  for (let pass = 0, improved = true; improved && pass < 60; pass++) {
    improved = false;
    for (let i = 0; i < n - 1; i++) for (let j = i + 2; j <= n; j++) {
      const nx = j + 1 <= n ? path[j + 1] : null;
      const d = cost[path[i]][path[j]] + (nx !== null ? cost[path[i + 1]][nx] : 0) - cost[path[i]][path[i + 1]] - (nx !== null ? cost[path[j]][nx] : 0);
      if (d < -1e-6) { const seg = path.slice(i + 1, j + 1).reverse(); path.splice(i + 1, seg.length, ...seg); improved = true; }
    }
  }
  const order = path.slice(1);
  order.blocked = order.filter((v, k) => cost[k ? order[k - 1] : B][v] >= 1000).length;
  return order;
}
const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d < 0) d += Math.PI * 2; return d; }; // a - b in [0, 2pi)
function ringPoints(p, thIn, thOut) { // one full loop + the way round to the exit; the last stretch rides on top of the first
  const c = [p.x, p.z], front = Math.atan2(Math.cos(p.yaw), Math.sin(p.yaw)), ramp = 1.2;
  let best = null;
  for (const s of [1, -1]) {
    const d = angDiff(s * thOut, s * thIn); // sweep beyond the full turn
    const fr = angDiff(s * front, s * (thIn - s * ramp)); // where the face sits along the raised stretch
    const covers = fr < ramp + d + 0.5 || fr > Math.PI * 2 - 0.5;
    const score = (covers ? 10 : 0) + d;
    if (!best || score < best.score) best = { s, d, score };
  }
  const { s, d } = best, pts = [], total = Math.PI * 2 + d, n = Math.ceil(total / (Math.PI / 6));
  pts.push(polar(c, 1.3, thIn - s * 0.35, Y_RING));
  for (let k = 0; k <= n; k++) {
    const ph = (total * k) / n, up = smooth(clamp01((ph - (Math.PI * 2 - ramp)) / ramp));
    pts.push(polar(c, R_RING, thIn + s * ph, Y_RING + COIL * up));
  }
  pts.push(polar(c, 1.3, thOut + s * 0.35, Y_RING + COIL));
  return pts;
}

function buildScarf(set, crowd) {
  const ppl = crowd.map((c) => ({ x: c.home[0], z: c.home[1], yaw: c.yaw }));
  const r1 = R_TUBE + 0.03, rIce = R_TUBE + 0.08;
  // porch: from just below the hero's hands, down the steps, over the snow and the bank onto the ice
  const hm = set.heroHandsRest; const hx = (hm.L[0] + hm.R[0]) / 2, hz = (hm.L[2] + hm.R[2]) / 2, hy = Math.min(hm.L[1], hm.R[1]);
  const start = [[hx, hy - 0.25, hz], [0, 4.0, 35.75], [0, 1.85 + r1 + 0.05, 35.55],
    [0, 1.85 + r1, 35.25], [0, 1.5 + r1 + 0.03, 34.9], [0, 1.5 + r1, 34.55], [0, 1.15 + r1 + 0.03, 34.2], [0, 1.15 + r1, 33.85],
    [0, SNOW_Y + r1 + 0.03, 33.2], [0, SNOW_Y + r1, 32.0]];
  for (const a of [10, 35, 58]) { const ar = a * D2R; start.push([0, 0.8 * 0 + (0.8 + r1) * Math.cos(ar), SHORE_Z + 0.8 - (0.8 + r1) * Math.sin(ar)]); }
  start.push([0, r1 + 0.12, SHORE_Z - 0.75], [0, rIce, SHORE_Z - 1.6]);
  const bank = { x: 0, z: SHORE_Z - 1.6 };
  const order = planScarf(ppl, bank);
  const pts = start.map((p) => p), own = start.map(() => [-1, -1, 0]);
  const add = (p, a, b = a, w = 0) => { pts.push(p); own.push([a, b, w]); };
  const uMark = []; // control index where each person's loop begins
  for (let k = 0; k < order.length; k++) {
    const i = order[k], p = ppl[i], c = [p.x, p.z];
    const prev = k ? ppl[order[k - 1]] : bank, next = k < order.length - 1 ? ppl[order[k + 1]] : null;
    const thIn = Math.atan2(prev.z - p.z, prev.x - p.x);
    let thOut;
    if (next) thOut = Math.atan2(next.z - p.z, next.x - p.x);
    else { // tail drops behind or in front, whichever is further from the way in
      const back = Math.atan2(-Math.cos(p.yaw), -Math.sin(p.yaw)), fr = back + Math.PI;
      thOut = Math.abs(angDiff(back, thIn) - Math.PI) < Math.abs(angDiff(fr, thIn) - Math.PI) ? back : fr;
    }
    if (k === 0) { // rise off the ice behind the first person
      const L = Math.hypot(prev.x - p.x, prev.z - p.z);
      for (let f = 0.25; f < 1; f += 0.25) add([lerp(bank.x, p.x, f * (L - 3.9) / L), rIce, lerp(bank.z, p.z, f * (L - 3.9) / L)], -1);
      uMark[i] = pts.length; add(polar(c, 3.4, thIn, rIce), -1); add(polar(c, 3.0, thIn, rIce + 0.12), -1); add(polar(c, 2.6, thIn, 0.95), -1); add(polar(c, 2.3, thIn, 2.7), i, i, 0);
    }
    for (const q of ringPoints(p, thIn, thOut)) add(q, i);
    // which shoulders carry the scarf: those arms stay down in the warm dance
    const sideOf = (th) => { const [lx] = toLocal(p, p.x + Math.cos(th), p.z + Math.sin(th)); return Math.abs(lx) > 0.5 ? Math.sign(lx) : 0; };
    const sides = [sideOf(thIn), sideOf(thOut)];
    crowd[i].freeL = !sides.includes(1); crowd[i].freeR = !sides.includes(-1);
    if (next) {
      uMark[order[k + 1]] = pts.length; // the next person warms up as the scarf flies toward them
      const L = Math.hypot(next.x - p.x, next.z - p.z);
      if (L > 4.6) {
        add(polar(c, 2.1, thOut, Y_RING + 0.06), i, next === null ? i : order[k + 1], 0.1);
        const sag = Math.min(1.0, 0.12 * (L - 4.2));
        for (const f of [0.25, 0.5, 0.75]) { const rr = 2.1 + (L - 4.2) * f; add(polar(c, rr, thOut, Y_RING - sag * Math.sin(Math.PI * f)), i, order[k + 1], rr / L); }
        add(polar(c, L - 2.1, thOut, Y_RING), i, order[k + 1], 0.9);
      } else add(polar(c, L / 2, thOut, Y_RING + 0.1), i, order[k + 1], 0.5);
    } else {
      add(polar(c, 2.1, thOut, 3.8), i); add(polar(c, 2.6, thOut, 1.9), i, i, 0); add(polar(c, 2.85, thOut, rIce + 0.2), -1); add(polar(c, 3.2, thOut, rIce), -1); add(polar(c, 3.8, thOut, rIce), -1);
    }
  }
  const mesh = knitTube(pts, R_TUBE, COL.red);
  mesh.frustumCulled = false;
  // knit stitches along the length (the shared normal map repeats every 1/30 of u)
  const curve = new THREE.CatmullRomCurve3(pts.map(v3)), len = curve.getLength();
  const uv = mesh.geometry.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setX(q, uv.getX(q) * len / 3.75);
  // per tube ring: which control points it sits between, so the loops ride along when people hop
  const pos = mesh.geometry.attributes.position, segs = pos.count / 13 - 1;
  const segMap = new Float32Array((segs + 1) * 2);
  for (let q = 0; q <= segs; q++) { const tt = curve.getUtoTmapping(q / segs) * (pts.length - 1); const k0 = Math.min(pts.length - 2, Math.floor(tt)); segMap[q * 2] = k0; segMap[q * 2 + 1] = tt - k0; }
  const uOf = (k) => { for (let q = 0; q <= segs; q++) if (segMap[q * 2] >= k) return q / segs; return 1; }; // same u the drawn tube uses
  crowd.forEach((c, i) => (c.uIn = uOf(uMark[i])));
  return { mesh, pts, own, order, segMap, base: Float32Array.from(pos.array), curve, len, uStartCrowd: uOf(start.length) };
}
function skinScarf(set) {
  const S = set.scarf, D = set.crowd.map((c) => [c.root.position.x - c.home[0], c.root.position.y + c.pelvis.position.y - 2, c.root.position.z - c.home[1]]);
  const cp = S.own.map(([a, b, w]) => (a < 0 ? [0, 0, 0] : [lerp(D[a][0], D[b][0], w), lerp(D[a][1], D[b][1], w), lerp(D[a][2], D[b][2], w)]));
  const arr = S.mesh.geometry.attributes.position.array, base = S.base, segs = S.segMap.length / 2 - 1;
  for (let q = 0; q <= segs; q++) {
    const k0 = S.segMap[q * 2], f = S.segMap[q * 2 + 1], A = cp[k0], B = cp[k0 + 1];
    const dx = lerp(A[0], B[0], f), dy = lerp(A[1], B[1], f), dz = lerp(A[2], B[2], f);
    for (let j = 0; j < 13; j++) { const o = (q * 13 + j) * 3; arr[o] = base[o] + dx; arr[o + 1] = base[o + 1] + dy; arr[o + 2] = base[o + 2] + dz; }
  }
  S.mesh.geometry.attributes.position.needsUpdate = true;
}

// ---------- build ----------
export function buildLake() {
  const s = new THREE.Scene(); s.background = gradientBg('#060A1F', '#2A3768');
  s.fog = new THREE.Fog('#1F2A55', 110, 260);
  const hemi = new THREE.HemisphereLight('#B9C6EC', '#4A4860', 1.2); s.add(hemi);
  const key = new THREE.DirectionalLight('#C6D2FF', 1.4); key.position.set(-28, 55, -42); key.target.position.set(0, 0, 4); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 4; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.04;
  Object.assign(key.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 1, far: 170 }); s.add(key, key.target);
  const colliders = [];
  const col = (m) => { colliders.push(m); return m; };

  // sky: stars on a dome and a moon over the stage
  const starN = 900, sp = new Float32Array(starN * 3);
  for (let i = 0; i < starN; i++) { const a = hash(i) * Math.PI * 2, e = (6 + 80 * Math.pow(hash(i + 0.5), 0.8)) * D2R; sp.set([Math.cos(a) * Math.cos(e) * 230, Math.sin(e) * 230, Math.sin(a) * Math.cos(e) * 230], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  s.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 2.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 })));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshBasicMaterial({ color: '#F4F1E2', fog: false })); moon.position.set(-70, 110, -170); moon.lookAt(0, 0, 0); s.add(moon);

  // ice and snowy banks
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshStandardMaterial({ map: iceTexture(), color: '#A9C4E0', roughness: 0.32, metalness: 0.05 }));
  ice.rotation.x = -Math.PI / 2; ice.receiveShadow = true; s.add(ice);
  const snowM = mat('#D5E0EE', { r: 0.95 });
  for (const [w, d, x, z] of [[300, 60, 0, SHORE_Z + 30], [300, 60, 0, -100], [60, 200, -95, -20], [60, 200, 95, -20]]) {
    const b = new THREE.Mesh(new RoundedBoxGeometry(w, 1.6, d, 3, 0.8), snowM); b.position.set(x, 0, z); b.receiveShadow = true; s.add(b);
  }

  // town on the north shore, pines all round
  const warmWin = emis('#FFD27A');
  const hcols = ['#E8A4A4', '#A4C8E8', '#E8D9A4', '#B8E0B0', '#D4B8E8', '#F2C29B'];
  [[-17, 47], [17, 47], [-32, 50], [32, 50], [-47, 46], [47, 46]].forEach(([x, z], i) => house(s, x, z, hcols[i], 0, warmWin));
  [[-75, -10, Math.PI / 2], [-75, -35, Math.PI / 2], [75, -18, -Math.PI / 2], [75, 5, -Math.PI / 2]].forEach(([x, z, y], i) => house(s, x, z, hcols[(i + 2) % 6], y, warmWin));
  for (let i = 0; i < 70; i++) {
    const side = i % 4, f = hash(i * 3.1), h = 7 + 6 * hash(i * 1.7);
    let x, z;
    if (side === 0) { x = -60 + 120 * f; z = 56 + 14 * hash(i * 2.3); if (Math.abs(x) < 9) x += 18 * Math.sign(x || 1); }
    else if (side === 1) { x = -90 + 180 * f; z = -74 - 18 * hash(i * 2.3); }
    else { x = (side === 2 ? -1 : 1) * (68 + 16 * hash(i * 2.3)); z = -70 + 120 * f; }
    pine(s, x, z, h);
  }

  // hero's house and porch (faces the lake)
  const hcol = '#9DC3D9';
  const hb = col(rbox(12, 8, 9, hcol, { knit: true })); hb.position.set(0, SNOW_Y + 4, WALL_Z + 4.5); s.add(hb);
  const hr = rbox(13, 1.3, 10, '#7A3B3B'); hr.position.set(0, SNOW_Y + 8.6, WALL_Z + 4.5); s.add(hr);
  const hs = rbox(13.2, 0.5, 10.2, '#EEF3FA'); hs.position.set(0, SNOW_Y + 9.45, WALL_Z + 4.5); s.add(hs);
  for (const dx of [-3.8, 3.8]) {
    const w = rbox(2.4, 2.2, 0.2, '#000', { material: warmWin }); w.position.set(dx, 5.0, WALL_Z - 0.05); s.add(w);
    const fr = rbox(2.8, 0.3, 0.3, '#F2EFE8'); fr.position.set(dx, 3.75, WALL_Z - 0.1); s.add(fr);
  }
  const door = col(rbox(2.2, 4.0, 0.2, '#5A3A28')); door.position.set(0, DECK_Y + 2.0, WALL_Z - 0.05); s.add(door);
  const deckT = canvasTex(256, 256, (g) => { g.fillStyle = '#A9784F'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(60,35,15,0.45)'; g.fillRect(0, i * 32, 256, 3); } });
  const deck = col(new THREE.Mesh(new RoundedBoxGeometry(11, 1.4, 6, 3, 0.08), new THREE.MeshStandardMaterial({ map: deckT, roughness: 0.8 })));
  deck.position.set(0, SNOW_Y + 0.7, DECK_Z0 + 3); deck.castShadow = deck.receiveShadow = true; s.add(deck);
  [[1.85, 35.65], [1.5, 34.95], [1.15, 34.25]].forEach(([top, zc]) => { const st = col(rbox(3.4, top - SNOW_Y + 0.02, 0.7, '#B98A5E')); st.position.set(0, SNOW_Y + (top - SNOW_Y) / 2 - 0.01, zc); s.add(st); });
  for (const sx of [-1, 1]) {
    const post = col(rbox(0.4, 6.6, 0.4, '#F2EFE8')); post.position.set(sx * 5.2, DECK_Y + 3.3, DECK_Z0 + 0.35); s.add(post);
    const rail = col(rbox(3.0, 0.22, 0.22, '#F2EFE8')); rail.position.set(sx * 3.55, DECK_Y + 1.35, DECK_Z0 + 0.35); s.add(rail);
    for (const bx of [2.4, 3.2, 4.0, 4.8]) { const bal = col(rbox(0.16, 1.3, 0.16, '#F2EFE8')); bal.position.set(sx * bx, DECK_Y + 0.65, DECK_Z0 + 0.35); s.add(bal); }
  }
  const proof = col(rbox(11.8, 0.45, 6.6, '#7A3B3B')); proof.position.set(0, DECK_Y + 6.82, DECK_Z0 + 3.1); s.add(proof);
  const psnow = rbox(12.0, 0.3, 6.8, '#EEF3FA'); psnow.position.set(0, DECK_Y + 7.18, DECK_Z0 + 3.1); s.add(psnow);
  // porch light
  const lamp = rbox(0.5, 0.7, 0.5, '#000', { material: emis('#FFE6A8') }); lamp.position.set(2.0, DECK_Y + 3.4, WALL_Z - 0.35); s.add(lamp);
  const lampCap = rbox(0.7, 0.14, 0.7, '#2B2D30'); lampCap.position.set(2.0, DECK_Y + 3.82, WALL_Z - 0.35); s.add(lampCap);
  const porchLight = new THREE.PointLight('#FFC77A', 40, 20, 1.3); porchLight.position.set(2.4, DECK_Y + 5.5, 36.7); s.add(porchLight); // under the porch roof, in front of the hero
  const bulbP = col(new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), emis('#FFE6A8'))); bulbP.position.set(2.4, DECK_Y + 5.6, 36.7); s.add(bulbP);
  const cord = col(rbox(0.06, 0.75, 0.06, '#222')); cord.position.set(2.4, DECK_Y + 6.22, 36.7); s.add(cord);
  const wallLight = new THREE.PointLight('#FFC77A', 12, 10, 1.5); wallLight.position.set(2.0, DECK_Y + 3.4, WALL_Z - 1.2); s.add(wallLight);
  // rocking chair
  const rock = new THREE.Group(); rock.position.set(-3.3, DECK_Y, 38.6); rock.rotation.y = Math.PI + 0.35; s.add(rock);
  const wood = '#8E5A36';
  const seat = rbox(1.7, 0.22, 1.6, wood); seat.position.y = 1.35; rock.add(seat);
  const back = rbox(1.7, 2.1, 0.2, wood); back.position.set(0, 2.45, -0.8); back.rotation.x = -0.18; rock.add(back);
  for (const sx of [-0.75, 0.75]) {
    for (const lz of [-0.6, 0.6]) { const leg = rbox(0.16, 1.1, 0.16, wood); leg.position.set(sx, 0.72, lz); rock.add(leg); }
    const rocker = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.08, 6, 24, 1.05), mat(wood)); rocker.rotation.set(0, Math.PI / 2, Math.PI * 1.5 - 0.525); rocker.position.set(sx, 2.52, 0); rocker.castShadow = true; rock.add(rocker);
    const arm = rbox(0.2, 0.14, 1.5, wood); arm.position.set(sx * 1.05, 2.05, 0); rock.add(arm);
  }
  const cushion = rbox(1.5, 0.2, 1.4, COL.red, { knit: true }); cushion.position.y = 1.55; rock.add(cushion);
  colliders.push(...rock.children.filter((m) => m.isMesh));

  // stage, DJ booth, banner
  const stg = new THREE.Group(); stg.position.z = -4; s.add(stg); // stage, DJ booth, banner (DJ_Z matches the shift)
  const stage = col(rbox(20, STAGE_Y, 9, '#2B2D36')); stage.position.set(0, STAGE_Y / 2, -27); stg.add(stage);
  const skirt = rbox(20.2, 0.3, 9.2, '#F8C34A'); skirt.position.set(0, STAGE_Y - 0.1, -27); stg.add(skirt);
  const backdrop = rbox(16, 8, 0.5, '#1A1430'); backdrop.position.set(0, STAGE_Y + 4, -31.2); stg.add(backdrop);
  const ledCols = ['#E1335D', '#9B5DE5', '#1D79D9', '#2EC4B6'];
  const leds = [];
  for (let i = 0; i < 4; i++) { const l = rbox(14.5, 0.5, 0.2, '#000', { material: emis(ledCols[i]) }); l.position.set(0, STAGE_Y + 1.6 + i * 1.6, -30.9); stg.add(l); leds.push(l); }
  const booth = col(rbox(6, 2.2, 1.4, '#1B1D22')); booth.position.set(0, STAGE_Y + 1.1, -23.6); stg.add(booth);
  const boothFace = rbox(5.4, 1.2, 0.12, '#000', { material: emis('#2EC4B6') }); boothFace.position.set(0, STAGE_Y + 1.1, -22.86); stg.add(boothFace);
  for (const dx of [-1.6, 1.6]) { const tt = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 28), mat('#3A3F4B', { r: 0.4 })); tt.position.set(dx, STAGE_Y + 2.26, -23.6); stg.add(tt); }
  for (const sx of [-1, 1]) {
    const spk = col(rbox(2.6, 4.6, 2, '#141619')); spk.position.set(sx * 7.6, STAGE_Y + 2.3, -26); stg.add(spk);
    for (const [y, r] of [[1.2, 0.8], [3.2, 0.55]]) { const cone = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.1, 28), mat('#3A3F4B', { r: 0.5 })); cone.rotation.x = Math.PI / 2; cone.position.set(sx * 7.6, STAGE_Y + y, -24.97); stg.add(cone); }
    const pole = col(rbox(0.5, 13, 0.5, '#8a8f98', { r: 0.4 })); pole.position.set(sx * 10.2, STAGE_Y + 6.5, -24.2); stg.add(pole);
  }
  const truss = rbox(21, 0.5, 0.5, '#8a8f98', { r: 0.4 }); truss.position.set(0, STAGE_Y + 12.75, -24.2); stg.add(truss);
  const banner = sign([['HAPPY NEW YEAR', 150, '#F8C34A', 128]], 18, 2.6, { w: 1600, h: 256, bg: '#C7243A', border: '#F8C34A' });
  banner.material = new THREE.MeshBasicMaterial({ map: banner.material.map }); banner.material.color.set('#e6e6e6');
  banner.position.set(0, STAGE_Y + 11.0, -24.0); stg.add(banner);
  const stageLights = [['#F15BB5', -6], ['#2EC4B6', 6]].map(([c, x]) => { const l = new THREE.PointLight(c, 60, 26, 1.3); l.position.set(x, 9, -19); stg.add(l); return l; });
  const dj = avatar({ shirt: '#2B2D30', short: true, pants: '#1B1D22', shoe: '#ECEBE6', cap: '#9B5DE5', extra: 'shades' });
  dj.home = [0, DJ_Z]; dj.yaw = 0; dj.seed = 0.3; dj.style = 0; dj.baseY = STAGE_Y; s.add(dj.root);
  for (const sx of [-1, 1]) { const cup = rbox(0.26, 0.6, 0.6, '#E1335D'); cup.position.set(sx * 0.58, 0.68, 0); dj.head.add(cup); const arm = rbox(0.14, 0.75, 0.2, '#141619'); arm.position.set(sx * 0.6, 1.1, 0); dj.head.add(arm); }
  const band = rbox(1.34, 0.14, 0.2, '#141619'); band.position.y = 1.48; dj.head.add(band);

  // icicles (grow with the freeze)
  const icicles = []; const iceM = new THREE.MeshStandardMaterial({ color: '#DDF2FF', roughness: 0.15, transparent: true, opacity: 0.9 });
  const icicle = (parent, x, y, z, len) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.09, len, 8), iceM); m.rotation.x = Math.PI; m.geometry.translate(0, -len / 2, 0); m.position.set(x, y, z); parent.add(m); icicles.push(m); };
  for (let i = 0; i < 13; i++) icicle(stg, -2.8 + i * 0.47, STAGE_Y + 2.2, -22.8, 0.35 + 0.45 * hash(i));
  for (let i = 0; i < 26; i++) icicle(stg, -8.6 + i * 0.69, STAGE_Y + 9.68, -23.95, 0.3 + 0.6 * hash(i + 9));
  for (const x of [-0.3, -0.1, 0.12, 0.3]) icicle(dj.head, x, 0.2, 0.62, 0.28 + 0.12 * hash(x * 10));
  for (const x of [-0.35, 0, 0.35]) icicle(dj.head, x, 1.05, 1.0, 0.22); // off the cap brim
  for (const sx of [-1, 1]) for (const z of [-0.3, 0.3]) icicle(sx > 0 ? dj.armL : dj.armR, 0, -2.0, z, 0.3);

  // thermometer sign
  const thermo = new THREE.Group(); thermo.position.set(5.3, STAGE_Y, -27.4); thermo.rotation.y = -0.15; s.add(thermo); // on the stage, stage right
  const board = col(rbox(3.4, 7.6, 0.4, '#ECEBE6')); board.position.y = 4.8; thermo.add(board);
  for (const sx of [-1, 1]) { const leg = col(rbox(0.3, 1.2, 0.3, '#5c6068')); leg.position.set(sx * 1.2, 0.6, 0); thermo.add(leg); }
  const head = sign([['MINUS', 120, '#1D79D9', 80], ['20', 190, '#C7243A', 225]], 3.1, 2.4, { w: 512, h: 320, bg: '#ECEBE6' });
  head.position.set(0, 7.25, 0.21); thermo.add(head);
  const scale = sign([['  0', 46, '#333', 40], [' -10', 46, '#333', 165], [' -20', 46, '#1D79D9', 290]], 1.0, 3.6, { w: 128, h: 330, bg: '#ECEBE6' });
  scale.position.set(0.7, 3.75, 0.21); thermo.add(scale);
  const tube = rbox(0.6, 4.4, 0.3, '#ffffff', { r: 0.2 }); tube.position.set(-0.5, 3.8, 0.3); thermo.add(tube);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), emis('#E02828')); bulb.position.set(-0.5, 1.45, 0.4); thermo.add(bulb);
  const fluid = rbox(0.34, 1, 0.12, '#000', { material: emis('#E02828'), radius: 0.03 }); fluid.position.set(-0.5, 1.6, 0.46); thermo.add(fluid);

  // the hero on his porch (knitting pose; another module adds the needles)
  const hero = avatar({ shirt: COL.white, short: true, pants: COL.pants, shoe: COL.shoe, cap: COL.red });
  hero.home = [heroPorchSpot.pos[0], heroPorchSpot.pos[2]]; hero.yaw = heroPorchSpot.yaw; hero.baseY = DECK_Y; s.add(hero.root);

  // the crowd in party clothes
  let pts = null;
  for (let seed = 1; !pts && seed < 200; seed++) { try { pts = crowdLayout(N_CROWD, CROWD.x0, CROWD.x1, CROWD.z0, CROWD.z1, LAYOUT_MIN, seed * 7 + 3, LAYOUT_SX); } catch (e) { /* next seed */ } }
  const shortsCols = ['#2A3446', '#F8C34A', '#1D79D9', '#ECEBE6', '#3FB06B', '#E1335D', '#22262E'];
  const crowd = pts.map(([x, z], i) => {
    const shirt = SHIRTS[(i * 5) % 8], hat = i % 3 === 0;
    const c = avatar({ shirt, short: true, pants: shortsCols[i % 7], shoe: i % 2 ? '#222' : '#ECEBE6', cap: !hat && i % 7 === 2 ? SHIRTS[(i + 3) % 8] : null, extra: i % 5 === 1 ? 'shades' : (i % 11 === 4 ? 'glasses' : '') });
    shortsAndShins(c, shortsCols[i % 7], i);
    if (hat) partyHat(c, SHIRTS[(i * 5 + 3) % 8]);
    c.home = [x, z]; c.yaw = Math.PI + (hash(i * 4.7) - 0.5) * 0.16; c.seed = hash(i * 1.3) * 6; c.style = i % 3;
    s.add(c.root); return c;
  });
  // breath puffs (3 per person)
  const puffTex = dotTexture();
  crowd.forEach((c) => { c.puffs = [0, 1, 2].map(() => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: '#F4F8FF', transparent: true, opacity: 0.5, depthWrite: false })); m.renderOrder = 2; s.add(m); return m; }); });

  const set = { scene: s, hemi, key, crowd, hero, dj, icicles, thermoFluid: fluid, stageLights, leds, porchLight, colliders, boothFace };
  heroKnit(set, 0, 0); s.updateMatrixWorld(true);
  set.heroHandsRest = heroHands(set);
  set.scarf = buildScarf(set, crowd); s.add(set.scarf.mesh);

  // heaters in the gaps of the crowd (clear of every footprint and of the scarf)
  const foot = (p, x, z, pad) => { const [lx, lz] = toLocal(p, x, z); return (Math.abs(lx) < 3.7 + pad && Math.abs(lz) < 0.7 + pad) || (Math.abs(lx) < 2.15 + pad && lz > -1.4 - pad && lz < 2.65 + pad); };
  const scarfXZ = set.scarf.pts.filter((q, k) => k > 8).map((q) => [q[0], q[2]]);
  const segD = (x, z) => { let d = 1e9; for (let k = 0; k + 1 < scarfXZ.length; k++) { const [ax, az] = scarfXZ[k], [bx, bz] = scarfXZ[k + 1]; const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1; const f = clamp01(((x - ax) * vx + (z - az) * vz) / l2); d = Math.min(d, Math.hypot(x - ax - vx * f, z - az - vz * f)); } return d; };
  const cand = [];
  for (let x = CROWD.x0 + 2; x <= CROWD.x1 - 2; x += 0.5) for (let z = CROWD.z0 + 1; z <= CROWD.z1 - 1; z += 0.5) {
    if (crowd.some((c) => foot({ x: c.home[0], z: c.home[1], yaw: c.yaw }, x, z, 0.95))) continue;
    if (segD(x, z) < 1.4) continue;
    cand.push([x, z]);
  }
  const heaterPos = [];
  if (cand.length) {
    const h0 = (p) => -p[0] + 0.6 * Math.abs(p[1] + 6); // right edge of the crowd: a camera can stand outside it
    heaterPos.push(cand.reduce((b, p) => (h0(p) < h0(b) ? p : b))); // near the front, right of centre: the shot-3 heater (room for a camera in front)
    while (heaterPos.length < 5) { let best = null, bd = -1; for (const p of cand) { const d = Math.min(...heaterPos.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))); if (d > bd) { bd = d; best = p; } } if (bd < 6) break; heaterPos.push(best); }
  }
  set.heaters = heaterPos.map(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); s.add(g);
    const base = col(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.25, 24), mat('#5c6068', { r: 0.4 }))); base.position.y = 0.125; base.castShadow = true; g.add(base);
    const tank = col(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.3, 20), mat('#8a8f98', { r: 0.35 }))); tank.position.y = 0.9; tank.castShadow = true; g.add(tank);
    const glass = col(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 4.4, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })));
    glass.position.y = 3.75; glass.renderOrder = 3; g.add(glass);
    const flame = new THREE.Group(); g.add(flame); // licking tongues of fire up the glass column
    for (let k = 0; k < 6; k++) { const tg = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.15, 10), emis(k % 2 ? '#FF5A10' : '#FF8A20')); tg.position.y = 2.05 + k * 0.72; tg.rotation.y = k; flame.add(tg); }
    const flameCore = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.0, 10), emis('#FFC060')); flameCore.position.y = 3.75; g.add(flameCore);
    const dead = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.2, 10), mat('#3A3F4B')); dead.position.y = 3.75; g.add(dead);
    const neck = col(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.3, 12), mat('#8a8f98', { r: 0.35 }))); neck.position.y = 6.6; g.add(neck);
    for (const y of [1.55, 5.95]) { const ring = col(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 20), mat('#8a8f98', { r: 0.35 }))); ring.position.y = y; g.add(ring); }
    const refl = col(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.45, 0.55, 28), mat('#C9CED6', { r: 0.3 }))); refl.position.y = 7.45; refl.castShadow = true; g.add(refl);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color: '#FF9A3A', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.set(2.8, 6.0, 1); halo.position.y = 3.8; g.add(halo);
    const light = new THREE.PointLight('#FF9A4A', 45, 16, 1.4); light.position.y = 4.2; g.add(light);
    for (let k = 0; k < 6; k++) icicle(g, Math.cos(k * 1.05) * 1.35, 7.2, Math.sin(k * 1.05) * 1.35, 0.18 + 0.2 * hash(k + i * 10));
    return { g, flame, flameCore, dead, halo, light, glass };
  });

  // string lights on poles across the ice (poles outside the crowd)
  const bulbOn = emis('#FFD27A'), bulbOff = emis('#3a3a44'), bulbCols = ['#FFD27A', '#F15BB5', '#2EC4B6', '#F8C34A'].map(emis);
  const bulbs = [], warm = [];
  for (const z of [-16, -5, 6, 17]) {
    for (const sx of [-1, 1]) { const p = col(rbox(0.36, 13, 0.36, '#6B4A2E')); p.position.set(sx * 20.5, 6.5, z); s.add(p); }
    const N = 28, curvePts = [];
    for (let i = 0; i <= N; i++) { const f = i / N, x = -20.5 + 41 * f, y = 12.8 - 2.3 * Math.sin(Math.PI * f); curvePts.push(new THREE.Vector3(x, y, z)); }
    const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 80, 0.04, 5), mat('#22262E')); s.add(wire);
    for (let i = 1; i < N; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bulbCols[i % 4]); b.position.copy(curvePts[i]).add(new THREE.Vector3(0, -0.22, 0)); s.add(b); bulbs.push(b); }
    const pl = new THREE.PointLight('#FFC36B', 26, 22, 1.4); pl.position.set(0, 10, z); s.add(pl); warm.push(pl);
  }
  Object.assign(set, { bulbs, bulbCols, bulbOff, warm, bulbOn });

  // fireworks
  const dot = dotTexture(), FW = 7, FP = 90;
  const dirs = Array.from({ length: FP }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / FP, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  set.fw = Array.from({ length: FW }, () => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FP * 3), 3));
    const m = new THREE.PointsMaterial({ map: dot, size: 1.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const p = new THREE.Points(geo, m); p.frustumCulled = false; s.add(p);
    const tgeo = new THREE.BufferGeometry(); tgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
    const tr = new THREE.Points(tgeo, new THREE.PointsMaterial({ map: dot, size: 0.9, color: '#FFE6B0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); tr.frustumCulled = false; s.add(tr);
    return { p, tr };
  });
  set.fwDirs = dirs; set.fwLight = new THREE.PointLight('#ffffff', 0, 90, 1.2); s.add(set.fwLight);

  // default state: party on
  setPartyLights(set, 1); setHeaters(set, 0, 1e9); setThermo(set, 0); setIcicles(set, 0); setScarf(set, 0); crowdParty(set, 0); fireworks(set, 0, 0); heroKnit(set, 0, 1);
  return set;
}

// ---------- states (pure functions of t) ----------
function hidePuffs(c) { c.puffs.forEach((m) => (m.visible = false)); }
function puffs(c, t) { // breath clouds from the mouth: grow, drift forward and up, fade
  c.root.updateMatrixWorld(true);
  c.puffs.forEach((m, k) => {
    const p = ((t * 0.75 + c.seed * 0.37 + k / 3) % 1 + 1) % 1;
    const v = new THREE.Vector3(0, 0.45 + 0.35 * p, 0.62 + 1.1 * p); c.head.localToWorld(v);
    m.position.copy(v); m.scale.setScalar(0.35 + 1.0 * p); m.material.opacity = 0.75 * Math.sin(Math.PI * Math.min(1, p * 1.15)) * (p < 0.87 ? 1 : 0); m.visible = true;
  });
}
export function crowdParty(set, t) {
  set.crowd.forEach((c) => { partyPose(c, t); hidePuffs(c); });
  partyPose(set.dj, t); set.dj.setFace(((t + 0.4) % 2.4) < 0.1 ? 'blink' : 'grin');
  skinScarf(set);
}
export function crowdFreeze(set, t) {
  set.crowd.forEach((c) => { freezePose(c, t); puffs(c, t); });
  freezePose(set.dj, t);
  skinScarf(set);
}
export function crowdWarm(set, t) {
  set.crowd.forEach((c) => { warmPose(c, t); hidePuffs(c); });
  partyPose(set.dj, t);
  skinScarf(set);
}
// people the scarf has reached (k past their loop) are warm, the rest still shiver
export function crowdByScarf(set, t, k) {
  set.crowd.forEach((c) => { if (k >= c.uIn) { warmPose(c, t); hidePuffs(c); } else { freezePose(c, t); puffs(c, t); } });
  freezePose(set.dj, t);
  skinScarf(set);
}
export function setScarf(set, k) { setTubeProgress(set.scarf.mesh, k); }
// k where the scarf reaches the ice edge / the first person
export const scarfMarks = (set) => ({ iceEdge: 0, crowdStart: set.scarf.uStartCrowd });

export function setHeaters(set, t, offAt) {
  set.heaters.forEach((h, i) => {
    const t0 = offAt + i * 0.35, sp = t - t0; // sputter for 0.8 s from t0, then out
    let on = 1;
    if (sp >= 0.8) on = 0;
    else if (sp >= 0) { const n = Math.floor(t * 18) + i * 31; on = hash(n) > 0.25 + 0.6 * (sp / 0.8) ? 0.45 + 0.55 * hash(n + 7) : 0; }
    const fl = on > 0 ? on * (0.9 + 0.1 * Math.sin(t * 23 + i * 5) * Math.sin(t * 7.3 + i)) : 0;
    h.flame.visible = h.flameCore.visible = fl > 0; h.dead.visible = fl === 0;
    h.flame.children.forEach((tg, k) => { const w = fl * (0.75 + 0.25 * Math.sin(t * 19 + k * 2.3 + i)); tg.scale.set(w, 0.7 + 0.5 * w, w); });
    h.flameCore.scale.set(1, Math.max(0.05, fl), 1);
    h.halo.material.opacity = 0.8 * fl; h.halo.visible = fl > 0; h.light.intensity = 45 * fl;
  });
}
export function setThermo(set, k) { // k 0: mild, 1: minus twenty (red line drops)
  const top = lerp(5.6, 2.05, clamp01(k)), bot = 1.55;
  set.thermoFluid.scale.y = top - bot; set.thermoFluid.position.y = (top + bot) / 2;
}
export function setIcicles(set, k) { set.icicles.forEach((m, i) => { const kk = clamp01(k * 1.3 - hash(i) * 0.3); m.visible = kk > 0.01; m.scale.set(1, Math.max(0.01, kk), 1); }); }
export function setPartyLights(set, on) {
  on = clamp01(on);
  set.bulbs.forEach((b, i) => (b.material = on > 0.5 ? set.bulbCols[i % 4] : set.bulbOff));
  set.warm.forEach((p) => (p.intensity = 26 * on));
  set.stageLights.forEach((l) => (l.intensity = 60 * on));
  set.leds.forEach((l) => (l.visible = on > 0.5)); set.boothFace.visible = on > 0.5;
  set.hemi.color.set('#A9BCEE').lerp(new THREE.Color('#B9C6EC'), on); set.hemi.groundColor.set('#3C4664').lerp(new THREE.Color('#4A4860'), on);
  set.hemi.intensity = lerp(1.15, 1.2, on);
  set.key.color.set('#B8C8FF').lerp(new THREE.Color('#C6D2FF'), on); set.key.intensity = lerp(1.5, 1.4, on);
}
// area: { z: [z0, z1], y: [y0, y1] } of the burst centres (stage side by default; pass [5, 45] for shots looking toward the shore)
export function fireworks(set, t, on = 1, area = FW_AREA.stage) {
  let flash = 0, flashCol = null, flashPos = null;
  set.fw.forEach((f, j) => {
    const period = 2.6 + 0.35 * (j % 3), off = j * 0.53, cyc = Math.floor((t - off) / period), lt = t - off - cyc * period;
    const r = (n) => hash(j * 97.1 + cyc * 13.7 + n);
    const c = [-28 + 56 * r(1), lerp(area.y[0], area.y[1], r(2)), lerp(area.z[0], area.z[1], r(3))];
    const colr = ['#FF4D6D', '#FFD166', '#4CC9F0', '#B388FF', '#7CFF9B', '#FF8C42', '#ffffff'][Math.floor(r(4) * 7)];
    f.p.material.color.set(colr);
    const posA = f.p.geometry.attributes.position, tA = f.tr.geometry.attributes.position;
    const show = on > 0 && cyc >= 0 && Math.floor(r(6) * 5) !== 0; // the odd slot stays dark: irregular rhythm
    if (show && lt < 0.55) { // rocket rising
      const k = lt / 0.55;
      for (let q = 0; q < 8; q++) { const kk = Math.max(0, k - q * 0.03); tA.setXYZ(q, c[0], lerp(2, c[1], 1 - (1 - kk) * (1 - kk)), c[2]); }
      tA.needsUpdate = true; f.tr.visible = true; f.p.visible = false;
    } else if (show && lt < 2.75) {
      const tau = lt - 0.55, R = 6 + 4 * r(5), ex = R * (1 - Math.exp(-4 * tau));
      set.fwDirs.forEach((d, q) => posA.setXYZ(q, c[0] + d[0] * ex, c[1] + d[1] * ex - 1.3 * tau * tau, c[2] + d[2] * ex));
      posA.needsUpdate = true; f.p.visible = true; f.tr.visible = false;
      f.p.material.opacity = Math.pow(1 - tau / 2.2, 1.4) * on; f.p.material.size = 1.5 - 0.4 * tau / 2.2;
      const fl = Math.max(0, 1 - tau / 0.7); if (fl > flash) { flash = fl; flashCol = colr; flashPos = c; }
    } else { f.p.visible = false; f.tr.visible = false; }
  });
  set.fwLight.intensity = 900 * flash * flash; if (flashPos) { set.fwLight.position.set(...flashPos); set.fwLight.color.set(flashCol); }
}

// ---------- hero ----------
// speed 0: still hands; 1: knitting fast (the needles blur)
export function heroKnit(set, t, speed = 1) {
  const h = set.hero; resetAll(h);
  const f = t * Math.PI * 2 * 9 * speed;
  armsFront(h, 1.22, 0.45, 0.07 * speed * Math.sin(f), 0.07 * speed * Math.sin(f + Math.PI));
  h.armL.rotation.z += 0.03 * speed * Math.sin(f * 0.5); h.armR.rotation.z -= 0.03 * speed * Math.sin(f * 0.5 + 1);
  h.head.rotation.x = 0.22; h.torso.scale.y = 1 + 0.01 * Math.sin(t * 3);
  h.setFace(speed > 0.5 ? 'determined' : 'smile');
}
// world positions of the hero's hands (bottom centre of each arm) for the current pose
export function heroHands(set) {
  const h = set.hero; h.root.updateMatrixWorld(true);
  const L = h.armL.localToWorld(new THREE.Vector3(0, -2.0, 0)), R = h.armR.localToWorld(new THREE.Vector3(0, -2.0, 0));
  return { L: L.toArray(), R: R.toArray() };
}

// ---------- recommended cameras: [from, to, lookFrom, lookTo, fov] ----------
export const LAKE_SHOTS = {
  flashForward: [[-26, 26, -40], [-23, 25, -37], [2, 1, 8], [2, 1, 9], 40],
  party: [[5, 15, 30], [4, 14.2, 26], [0, 6, -26], [0, 6.4, -26], 44],
  heatersBreak: [[0, 5.5, 0], [0, 5.4, 0], [0, 4, 0], [0, 4, 0], 40], // see lakeShots(set): framed on heater 0
  minus20: [[-2, 9, -9], [-1.5, 8.8, -11], [2.6, 4.2, -28], [2.6, 4.2, -28], 44],
  shivering: [[0, 17, -24], [0, 16, -21.5], [0, 3, 6], [0, 3, 6], 44],
  porchPush: [[1.5, 13, 2], [1, 10, 15], [0, 4.5, 38], [0, 4.5, 38], 42],
  clickClack: [[4, 5.6, 24.5], [3.3, 5.4, 26], [0, 4.4, 35.5], [0, 4.3, 35.3], 46],
  scarfTopDown: [[0, 84, -14], [0, 80, -12], [0, 0, 4], [0, 0, 5], 44],
  warm: [[2, 17, -24], [0.5, 16, -21], [0, 6.5, 8], [0, 6.5, 8], 44],
  ending: [[2.5, 8.6, 18.5], [2.4, 8.2, 20.5], [1.2, 4.8, 35], [1.2, 4.8, 35], 42],
};
// fireworks area per shot (see fireworks()): toward the stage, or over the shore for cameras looking at the town
export const FW_AREA = { stage: { z: [-75, -35], y: [24, 34] }, shore: { z: [40, 64], y: [15, 23] } };
// the full camera list; heatersBreak is framed on heater 0 (the first to sputter), dancers behind it
export function lakeShots(set) {
  const [hx, , hz] = set.heaters[0].g.position.toArray(), ppl = set.crowd.map((c) => c.home);
  const segD = (px, pz, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, f = clamp01(((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz)); return Math.hypot(px - ax - vx * f, pz - az - vz * f); };
  let best = null; // a camera spot on the stage side with a clear line to the heater
  for (let a = -0.6; a <= 2.2; a += 0.1) for (let d = 6; d <= 10; d += 0.5) {
    const cx = hx + Math.sin(a) * d, cz = hz - Math.cos(a) * d;
    if (cz < -24.5) continue;
    let clr = 1e9; for (const [px, pz] of ppl) clr = Math.min(clr, Math.hypot(px - cx, pz - cz), segD(px, pz, cx, cz, hx, hz) + 0.6);
    const score = clr - Math.abs(d - 8) * 0.1;
    if (!best || score > best.score) best = { score, cx, cz };
  }
  const { cx, cz } = best, dx = (hx - cx) / 9, dz = (hz - cz) / 9;
  return { ...LAKE_SHOTS, heatersBreak: [[cx, 5.6, cz], [cx + dx * 1.2, 5.5, cz + dz * 1.2], [hx + dx * 2, 4.9, hz + dz * 2], [hx + dx * 2, 4.9, hz + dz * 2], 40] };
}
