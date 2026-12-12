import { previewFilm } from '../party-town/preview.js';
import { THREE, lerp3 } from '../party-town/lib.js';
import { OBB } from 'three/addons/math/OBB.js';
import * as D from '../party-town/sets/day.js';

const SETS = { office: [D.buildOffice, D.actOffice, D.CAM_OFFICE], weekend: [D.buildWeekend, D.actWeekend, D.CAM_WEEKEND], library: [D.buildLibrary, D.actLibrary, D.CAM_LIBRARY] };
const DUR = 1.5, T0 = 10; // shot starts at an arbitrary global time

// intersection check: every tagged mesh pair from different bodies (static-static and paper-paper skipped), over 3 s of dance
function check(name, S, act) {
  const ms = []; S.scene.traverse((m) => { if (m.isMesh && m.userData.body && !m.isInstancedMesh) { m.geometry.computeBoundingBox(); ms.push(m); } });
  const bad = new Map();
  for (let t = 0; t < 3; t += 1 / 60) {
    act(S, t, T0 + t); S.scene.updateMatrixWorld(true);
    const ob = ms.map((m) => { const b = m.geometry.boundingBox.clone(); const sz = b.getSize(new THREE.Vector3()); b.expandByVector(new THREE.Vector3(...sz.toArray().map((v) => (v > 0.1 ? -0.03 : 0.01)))); return new OBB().fromBox3(b).applyMatrix4(m.matrixWorld); });
    for (let i = 0; i < ms.length; i++) {
      const a = ms[i].userData.body; if (!ms[i].visible || ms[i].scale.x < 0.01) continue;
      if (a !== 'static' && !a.startsWith('paper')) { const bb = new THREE.Box3().setFromObject(ms[i]); if (bb.min.y < -0.1) bad.set(`${a} below floor`, t.toFixed(2)); }
      for (let j = i + 1; j < ms.length; j++) {
        const b = ms[j].userData.body; if (!ms[j].visible || ms[j].scale.x < 0.01 || a === b || (a === 'static' && b === 'static') || (a.startsWith('paper') && b.startsWith('paper'))) continue;
        if (a.startsWith('paper') && b === 'static' || b.startsWith('paper') && a === 'static') continue;
        if (ob[i].intersectsOBB(ob[j])) { const k = `${a}/${b}`; if (!bad.has(k)) bad.set(k, t.toFixed(2) + ' @' + ms[j].getWorldPosition(new THREE.Vector3()).toArray().map((v) => v.toFixed(1))); }
      }
    }
  }
  if (bad.size) console.error(`[${name}] ` + [...bad].map(([k, v]) => `${k} t=${v}`).join(' | '));
}

const built = {};
const S = {};
const views = [];
for (const name of Object.keys(SETS)) {
  const [, act, cam] = SETS[name];
  for (const lt of [0, 0.75, 1.5, 0.2, 0.42]) {
    const k = Math.min(1, lt / DUR);
    views.push({ label: `${name} lt=${lt}`, fov: cam[4], get cam() { return [lerp3(cam[0], cam[1], k), lerp3(cam[2], cam[3], k)]; }, t: lt,
      act: (_, t) => { S.scene = built[name].scene; act(built[name], t, T0 + t); } });
  }
}
previewFilm(() => { for (const n in SETS) { built[n] = SETS[n][0](); if (!globalThis.NOCHECK) check(n, built[n], SETS[n][1]); } S.scene = built.office.scene; return S; }, views);
