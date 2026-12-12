import { previewFilm } from '../party-town/preview.js';
import { THREE, avatar } from '../party-town/lib.js';
import * as L from '../party-town/sets/lake.js';

const QA_GATE = true; // collisions found -> console.error (capture prints it and stops)
const SH = L.LAKE_SHOTS;

// ---------- QA: oriented boxes of every mesh, SAT overlap ----------
const tmpV = new THREE.Vector3();
function obb(m, shrink = 0.02) {
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
  const bb = m.geometry.boundingBox, c = bb.getCenter(new THREE.Vector3()).applyMatrix4(m.matrixWorld), sz = bb.getSize(new THREE.Vector3());
  const ax = [0, 1, 2].map((k) => new THREE.Vector3().setFromMatrixColumn(m.matrixWorld, k));
  const h = [sz.x, sz.y, sz.z].map((s, k) => Math.max(0.001, (s / 2) * ax[k].length() - shrink));
  ax.forEach((a) => a.normalize());
  return { c, ax, h, m };
}
function sat(A, B) {
  const T = B.c.clone().sub(A.c), axes = [...A.ax, ...B.ax];
  for (const a of A.ax) for (const b of B.ax) { const x = a.clone().cross(b); if (x.lengthSq() > 1e-8) axes.push(x.normalize()); }
  for (const L_ of axes) {
    const ra = A.h.reduce((s, h, k) => s + h * Math.abs(A.ax[k].dot(L_)), 0), rb = B.h.reduce((s, h, k) => s + h * Math.abs(B.ax[k].dot(L_)), 0);
    if (Math.abs(T.dot(L_)) > ra + rb) return false;
  }
  return true;
}
function ptDist(p, B) { const d = p.clone().sub(B.c); let q = 0; for (let k = 0; k < 3; k++) { const x = d.dot(B.ax[k]), e = Math.abs(x) - B.h[k]; if (e > 0) q += e * e; } return Math.sqrt(q); }
const meshesOf = (root, skip) => { const out = []; root.traverse((o) => { if (o.isMesh && o.geometry.type !== 'PlaneGeometry' && !skip?.(o)) out.push(o); }); return out; };
function partName(c, m) { for (const k of ['armL', 'armR', 'legL', 'legR', 'head']) { let o = m; while (o) { if (o === c[k]) return k; o = o.parent; } } return 'torso'; }

function qa(set) {
  const errs = [];
  const people = [...set.crowd, set.dj];
  const isIcicle = (o) => o.geometry.type === 'ConeGeometry' && o.material.transparent;
  set.scene.updateMatrixWorld(true);
  const stat = set.colliders.map((m) => obb(m));
  const check = (name, t, scarfK) => {
    set.scene.updateMatrixWorld(true);
    const boxes = people.map((c) => meshesOf(c.root, isIcicle).map((m) => ({ ...obb(m), part: partName(c, m) })));
    const heroB = meshesOf(set.hero.root).map((m) => ({ ...obb(m), part: partName(set.hero, m) }));
    const nm = (i) => (i === people.length - 1 ? 'dj' : `p${i}`);
    for (let i = 0; i < people.length; i++) {
      for (let j = i + 1; j < people.length; j++) {
        if (people[i].root.position.distanceTo(people[j].root.position) > 9.5) continue;
        for (const A of boxes[i]) for (const B of boxes[j]) if (sat(A, B)) { errs.push(`${name} t${t.toFixed(2)} ${nm(i)}.${A.part} x ${nm(j)}.${B.part}`); break; }
      }
      for (const A of boxes[i]) for (const S of stat) if (A.c.distanceTo(S.c) < 12 && sat(A, S)) errs.push(`${name} t${t.toFixed(2)} ${nm(i)}.${A.part} x static@${S.c.toArray().map((v) => v.toFixed(1))} ${S.m.geometry.type} parent=${S.m.parent?.type} h=${S.h.map((v) => v.toFixed(2))}`);
      // arms against own torso / head / each other
      const own = boxes[i], arms = own.filter((b) => b.part === 'armL' || b.part === 'armR'), body = own.filter((b) => b.part === 'torso' || b.part === 'head');
      for (const A of arms) { for (const B of body) if (sat(A, B)) errs.push(`${name} t${t.toFixed(2)} ${nm(i)} self ${A.part} x ${B.part}`); for (const B of arms) if (B.part !== A.part && sat(A, B)) errs.push(`${name} ${nm(i)} arms touch`); }
    }
    for (const A of heroB) for (const S of stat) if (A.c.distanceTo(S.c) < 12 && sat(A, S)) errs.push(`${name} hero.${A.part} x static@${S.c.toArray().map((v) => v.toFixed(1))} ${S.m.geometry.type} parent=${S.m.parent?.type} h=${S.h.map((v) => v.toFixed(2))}`);
    if (scarfK > 0) { // scarf tube centres against every box
      const pos = set.scarf.mesh.geometry.attributes.position, segs = pos.count / 13 - 1, upto = Math.floor(segs * scarfK);
      const all = [...boxes.flatMap((bs, i) => bs.map((b) => ({ ...b, who: nm(i) }))), ...heroB.map((b) => ({ ...b, who: 'hero' })), ...stat.map((b) => ({ ...b, who: 'static' }))];
      let hits = 0;
      for (let q = 0; q <= upto; q += 3) {
        const p = new THREE.Vector3(); for (let j = 0; j < 12; j++) p.add(tmpV.fromBufferAttribute(pos, q * 13 + j)); p.multiplyScalar(1 / 12);
        if (p.y < 0.2) { errs.push(`${name} scarf under ice @${q} (${p.toArray().map((v) => v.toFixed(2))})`); hits++; }
        for (const B of all) { if (B.c.distanceTo(p) > 4) continue; const d = ptDist(p, B); if (d < 0.22 - 0.035) { if (hits++ < 12) errs.push(`${name} t${t.toFixed(2)} scarf@${q}/${segs} (${p.toArray().map((v) => v.toFixed(2))}) in ${B.who}.${B.part || ''} d${d.toFixed(2)} k${scarfK} uIn${(set.crowd[+B.who.slice(1)] || {}).uIn?.toFixed(3)}`); } }
      }
    }
  };
  for (let k = 0; k < 30; k++) { const t = k * 0.0731; L.crowdParty(set, t); L.heroKnit(set, t, 1); check('party', t, 0); }
  for (let k = 0; k < 16; k++) { const t = k * 0.0571; L.crowdFreeze(set, t); check('freeze', t, 0); }
  L.setScarf(set, 1);
  for (let k = 0; k < 16; k++) { const t = k * 0.0731; L.crowdWarm(set, t); check('warm', t, 1); }
  for (let k = 1; k < 10; k++) { const kk = k / 10, t = k * 0.11; L.crowdByScarf(set, t, kk); check('byScarf', t, kk); }
  return { errs, heaters: set.heaters.length };
}

// ---------- shots ----------
const cam = (c, f) => { const l = (a, b) => a.map((v, i) => v + (b[i] - v) * f); return [l(c[0], c[1]), l(c[2], c[3])]; };
const V = [];
const shot = (label, c, fs, act) => fs.forEach((f) => { const [p, q] = cam(c, f); V.push({ cam: [p, q], fov: c[4], label: `${label} ${f}`, t: f, act }); });
let bouncer = null;
function base(set, o) {
  L.setPartyLights(set, o.lights); L.setThermo(set, o.thermo ?? 0); L.setIcicles(set, o.ice ?? 0); L.setScarf(set, o.scarf ?? 0);
  L.setHeaters(set, o.ht ?? 0, o.off ?? 1e9); L.fireworks(set, o.fwT ?? 0, o.fw ?? 0, o.fwA); L.heroKnit(set, o.ht ?? 0, o.knit ?? 0); bouncer.root.visible = !!o.bouncer;
}
shot('1 flash-fwd', SH.flashForward, [0, 1], (s, f) => { base(s, { lights: 1, scarf: 1, ht: 9, off: -9, fw: 1, fwT: 3.1 + f * 1.4, fwA: L.FW_AREA.shore }); L.crowdWarm(s, 3 + f * 1.4); });
shot('2 party', SH.party, [0, 0.5, 1], (s, f) => { base(s, { lights: 1, fw: 1, fwT: 1 + f * 3.5, ht: f * 3.5 }); L.crowdParty(s, 1 + f * 3.5); });
shot('3 heaters', SH.heatersBreak, [0, 0.35, 0.6, 1], (s, f) => { base(s, { lights: 1, ht: f, off: 0.1 }); L.crowdParty(s, 5 + f); });
shot('4 minus20', SH.minus20, [0, 1], (s, f) => { base(s, { lights: 0, thermo: 0.4 + 0.6 * f, ice: 0.3 + 0.7 * f, ht: 9, off: 0 }); L.crowdFreeze(s, f * 2.8); });
shot('5 shiver', SH.shivering, [0, 1], (s, f) => { base(s, { lights: 0, thermo: 1, ice: 1, ht: 9, off: 0 }); L.crowdFreeze(s, 3 + f * 1.2); });
shot('6 porch push', SH.porchPush, [0, 1], (s, f) => { base(s, { lights: 0, thermo: 1, ice: 1, ht: 9, off: 0 }); L.crowdFreeze(s, 5 + f * 1.6); });
shot('7 click-clack', SH.clickClack, [0, 0.5, 1], (s, f) => { const k = L.scarfMarks(s).crowdStart * f; base(s, { lights: 0, thermo: 1, ice: 1, ht: 9, off: 0, scarf: k, knit: 1 }); L.heroKnit(s, 7 + f * 2.9, 1); L.crowdFreeze(s, 7 + f * 2.9); });
shot('8 top-down', SH.scarfTopDown, [0, 0.33, 0.66, 1], (s, f) => { const m = L.scarfMarks(s).crowdStart, k = m + (1 - m) * f; base(s, { lights: 0, thermo: 1, ice: 1, ht: 9, off: 0, scarf: k }); L.crowdByScarf(s, 10 + f * 2, k); });
shot('9 warm', SH.warm, [0, 1], (s, f) => { base(s, { lights: 1, scarf: 1, ht: 9, off: 0, fw: 1, fwT: 12 + f * 2.4, ice: 0.5, fwA: L.FW_AREA.shore }); L.crowdWarm(s, 12 + f * 2.4); });
shot('10 ending', SH.ending, [0, 1], (s, f) => { base(s, { lights: 1, scarf: 1, ht: 9, off: 0, fw: 1, fwT: 15 + f * 2.5, bouncer: 1 }); L.crowdWarm(s, 15 + f * 2.5); });

previewFilm(() => {
  const set = L.buildLake();
  bouncer = avatar({ shirt: '#F15BB5', pants: '#22262E', shoe: '#111', extra: 'shades' }); bouncer.root.scale.setScalar(1.25);
  bouncer.root.position.set(...L.bouncerSpot.pos); bouncer.root.rotation.y = L.bouncerSpot.yaw; bouncer.setFace('smug'); set.scene.add(bouncer.root);
  const sh3 = L.lakeShots(set).heatersBreak; V.filter((v) => v.label.startsWith('3 ')).forEach((v) => { const [p, q] = cam(sh3, v.t); v.cam = [p, q]; v.fov = sh3[4]; });
  const r = qa(set); if (set.scarf.order.blocked) r.errs.push('blocked hops ' + set.scarf.order.blocked);
  const hh = set.heroHandsRest; const summary = `QA ${r.errs.length} problems; hands ${[...hh.L, ...hh.R].map((v) => v.toFixed(2)).join(",")}`;
  const cats = {}; // group by kind, drop times and coordinates
  r.errs.forEach((e) => { const k = e.replace(/t[\d.]+ /, '').replace(/@[^ ]*/g, '@').replace(/\(.*?\)/, '').replace(/ d[\d.-]+$/, ''); (cats[k] = cats[k] || [0, e])[0]++; });
  if (QA_GATE && r.errs.length) console.error(`${summary} segs ${set.scarf.mesh.geometry.attributes.position.count / 13 - 1}\n` + Object.entries(cats).slice(0, 60).map(([k, [n, e]]) => `${n}x ${e}`).join('\n'));
  V.unshift({ cam: [[0, 80, -10], [0, 0, 5]], fov: 50, label: summary, act: (s) => base(s, { lights: 1, scarf: 1, ht: 9, off: 0 }) });
  V.forEach((v) => { const a = v.act; v.act = a ? (s) => a(s, v.t) : null; });
  return set;
}, V);
