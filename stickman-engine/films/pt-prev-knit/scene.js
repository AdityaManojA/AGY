import { previewFilm } from '../party-town/preview.js';
import { buildBedroom, buildPorch, buildTheatre, stopwatch, idle, resetPose, COL } from '../party-town/lib.js';
import { addKnitKit, resetKnit, knitPose, rollYarn, chantKnit, fingerStretch, holdUpScarf, armchair, sitIn, standUp, cat, catWalk, CAT_PACE, sweater, turtleneck, sweaterLand, wearTurtleneck, thumbsUp, speedRings, setSpeedRings, handsCenter, longScarf, growScarf } from '../party-town/sets/knit.js';

const C0 = 15.041; // a chant cue
const off = (o) => o.position.set(0, -50, 0);
previewFilm(() => {
  const B = buildBedroom({ counterWord: 'ROWS' }); const h = B.hero; const kit = addKnitKit(h);
  const chair = armchair(); chair.g.position.set(0.8, 0, -3); chair.g.rotation.y = -0.2; B.scene.add(chair.g);
  sitIn(h, chair); knitPose(h, kit, 0, 2); const scarf = longScarf(h, kit); growScarf(scarf, 0); standUp(h);
  const sw3 = stopwatch('3:00', 'MIN'), sw10 = stopwatch('0:10', 'SEC'); B.scene.add(sw3, sw10);
  const rings = speedRings(B.scene);
  sweater(B.pup, COL.red, '#F2EFE8'); const kitty = cat(); sweater(kitty, '#3FB06B', '#F8C34A'); B.scene.add(kitty.root);
  const P = buildPorch(); const tn = turtleneck(P.mail);
  const T = buildTheatre(); const kit2 = addKnitKit(T.hero);
  const S = { B, P, T, h, kit, chair, scarf, sw3, sw10, rings, kitty, tn, kit2, scene: B.scene };
  return S;
}, (() => {
  const room = (S, o = {}) => { // reset the bedroom to a clean state for one view
    const { B, h } = S; S.chair.g.rotation.y = -0.2; S.scene = B.scene; resetKnit(h, S.kit); resetPose(h); h.root.position.set(0, 0, 0); h.root.rotation.set(0, 0, 0);
    for (const x of [B.sw, B.sw1, B.dust, ...B.rings]) x.visible = false; off(B.pup.root); off(S.kitty.root);
    S.chair.g.visible = !!o.chair; B.clockSet.visible = !!o.clock; S.sw3.visible = S.sw10.visible = false;
    setSpeedRings(S.rings, false, 0); growScarf(S.scarf, 0); B.counter.material.map = B.counterTex[198]; B.counter.material.needsUpdate = true;
  };
  const chant = (t) => (S) => { room(S); chantKnit(S.h, S.kit, t, C0); };
  const meKnit = (t) => (S) => { room(S, { chair: true }); sitIn(S.h, S.chair); knitPose(S.h, S.kit, t, 2); rollYarn(S.kit, [1.9, 2.6], [1.4, 4.8], Math.min(1, t / 1.6)); S.h.setFace('smile'); };
  const rows = (t) => (S) => { room(S, { chair: true }); S.chair.g.rotation.y = 0.5; sitIn(S.h, S.chair); knitPose(S.h, S.kit, t, 9, { stub: false, yarn: false });
    growScarf(S.scarf, 0.08 + 0.92 * Math.min(1, t / 1.5)); const n = t < 0.5 ? 198 : t < 1.0 ? 199 : 200; S.B.counter.material.map = S.B.counterTex[n]; S.h.setFace('determined'); };
  const porch = (S) => { S.scene = S.P.scene; const m = S.P.mail; resetPose(m); m.root.position.set(0, 0.6, 0.5); m.root.rotation.set(0, 0, 0); S.P.letters.forEach((l) => (l.visible = false)); if (m.root.userData.thumb) m.root.userData.thumb.visible = false; return m; };
  return [
    { label: 'chant wind-up', t: C0 - 0.2, cam: [[0, 3.6, 10.8], [0, 5.3, 0]], act: (S, t) => chant(t)(S) },
    { label: 'chant CLICK hit', t: C0, cam: [[0, 3.6, 10.8], [0, 5.3, 0]], act: (S, t) => chant(t)(S) },
    { label: 'chant sparks +0.08', t: C0 + 0.08, cam: [[0, 3.6, 10.8], [0, 5.3, 0]], act: (S, t) => chant(t)(S) },
    { label: 'chant recoil +0.22', t: C0 + 0.22, cam: [[0, 3.6, 10.8], [0, 5.3, 0]], act: (S, t) => chant(t)(S) },
    { label: 'chant CLACK +0.37', t: C0 + 0.37, cam: [[0, 3.6, 10.8], [0, 5.3, 0]], act: (S, t) => chant(t)(S) },
    { label: 'chant hold +0.9', t: C0 + 0.9, cam: [[0, 3.6, 10.8], [0, 5.3, 0]], act: (S, t) => chant(t)(S) },
    { label: 'me? I knit t0.3', t: 0.3, cam: [[-1.2, 4.0, 11.5], [1.0, 2.9, -1.5]], act: (S, t) => meKnit(t)(S) },
    { label: 'me? I knit t1.5', t: 1.5, cam: [[-1.2, 4.0, 11.5], [1.0, 2.9, -1.5]], act: (S, t) => meKnit(t)(S) },
    { label: '5am stretch fists', t: 0.62, cam: [[0.4, 4.0, 14.5], [0.5, 3.5, 0]], fov: 42, act: (S, t) => { room(S, { clock: true }); S.h.root.position.set(0.6, 0, -1); fingerStretch(S.h, S.kit, t); } },
    { label: '5am stretch wiggle', t: 1.8, cam: [[0.4, 4.0, 14.5], [0.5, 3.5, 0]], fov: 42, act: (S, t) => { room(S, { clock: true }); S.h.root.position.set(0.6, 0, -1); fingerStretch(S.h, S.kit, t); } },
    { label: 'rows t0.2 (198)', t: 0.2, cam: [[-4.5, 5.0, 10.5], [2.1, 4.0, -2.6]], act: (S, t) => rows(t)(S) },
    { label: 'rows t1.6 (200)', t: 1.6, cam: [[-4.5, 5.0, 10.5], [2.1, 4.0, -2.6]], act: (S, t) => rows(t)(S) },
    { label: '3 minutes too slow', t: 0.4, cam: [[0.6, 4.3, 11.5], [0.5, 3.7, 0]], act: (S, t) => { room(S); holdUpScarf(S.h, S.kit, t); S.sw3.visible = true; S.sw3.position.set(1.75, 0.8, 3.0); S.sw3.scale.setScalar(0.7); S.sw3.rotation.set(Math.PI / 2, 0, 0.12 * Math.sin(t * 3)); } },
    { label: 'dog sweater', t: 0.5, cam: [[2.0, 2.6, 8.2], [0.2, 1.5, 0]], fov: 42, act: (S, t) => { room(S); S.h.root.position.set(0, -50, 0); const d = S.B.pup; d.root.position.set(0, 0.08, 0); d.root.rotation.y = 1.2; d.tail.rotation.set(-0.6, Math.sin(t * 18) * 0.5, 0); d.head.rotation.z = 0.1 * Math.sin(t * 3); } },
    { label: 'cat sweater strut a', t: 0.3, cam: [[-0.6, 1.9, 9.5], [-0.6, 1.3, 0]], fov: 42, act: (S, t) => { room(S); S.h.root.position.set(0, -50, 0); const c = S.kitty; c.root.position.set(-1.5 + t * CAT_PACE, 0, 0); c.root.rotation.y = Math.PI / 2; catWalk(c, t); } },
    { label: 'cat sweater strut b', t: 0.47, cam: [[1.5, 1.7, 6], [0, 1.2, 0]], fov: 42, act: (S, t) => { room(S); S.h.root.position.set(0, -50, 0); const c = S.kitty; c.root.position.set(-0.3, 0, 0); c.root.rotation.y = 0.9; catWalk(c, t); } },
    { label: 'mailman: sweater flying', t: 1.7, cam: [[0, 4.4, 16], [0, 3.8, 0]], act: (S, t) => { const m = porch(S); idle(m, t, 1); m.setFace('shock'); sweaterLand(S.tn, t, 2.0); } },
    { label: 'mailman: just landed', t: 2.06, cam: [[0, 4.4, 16], [0, 3.8, 0]], act: (S, t) => { const m = porch(S); idle(m, t, 1); m.setFace('shock'); sweaterLand(S.tn, t, 2.0); } },
    { label: 'mailman cosy wide', t: 0.5, cam: [[0, 4.4, 14], [0, 3.9, 0]], act: (S, t) => { const m = porch(S); idle(m, t, 1); wearTurtleneck(S.tn, true); thumbsUp(m, t); m.setFace('smile'); } },
    { label: 'mailman cosy close', t: 1.2, cam: [[-0.4, 5.0, 10.5], [-0.9, 4.4, 0.5]], fov: 40, act: (S, t) => { const m = porch(S); idle(m, t, 1); wearTurtleneck(S.tn, true); thumbsUp(m, t); m.setFace('smile'); } },
    { label: 'ten seconds', t: 0.37, cam: [[0, 4.2, 11.5], [0, 3.7, 0]], act: (S, t) => { room(S); knitPose(S.h, S.kit, t, 12); S.h.setFace('determined'); setSpeedRings(S.rings, true, t, handsCenter(S.h)); S.sw10.visible = true; S.sw10.position.set(1.35, 0.8, 3.0); S.sw10.scale.setScalar(0.7); S.sw10.rotation.set(Math.PI / 2, 0, 0); } },
    { label: "ECU can't see needles", t: 0.41, cam: [[1.1, 3.0, 5.2], [0, 3.4, 1.7]], fov: 44, act: (S, t) => { room(S); knitPose(S.h, S.kit, t, 16, { ghost: 1, whip: 0.45, stubLen: 0.6 }); S.h.setFace('determined'); } },
    { label: 'never danced (theatre)', t: 0.8, cam: [[0.3, 6.0, 4.5], [0, 5.3, -4]], fov: 40, act: (S, t) => { S.scene = S.T.scene; const h = S.T.hero; resetPose(h); h.root.position.set(0, 1.6, -4); knitPose(h, S.kit2, t, 2); h.setFace('flat'); S.T.judge.root.position.set(0, -50, 0); } },
    { label: 'check: knit 3/4 side', t: 0.25, cam: [[7, 5.5, 6], [0, 3.4, 0.5]], act: (S, t) => { room(S); knitPose(S.h, S.kit, t, 2); } },
    { label: 'check: sitting profile', t: 0.7, cam: [[-8.5, 3.4, 2.0], [0.8, 2.6, -2.8]], act: (S, t) => meKnit(t)(S) },
    { label: 'check: chant 3/4 hit', t: C0 + 0.327, cam: [[6, 6.5, 7], [0, 5.2, 0]], act: (S, t) => chant(t)(S) },
  ];
})());
