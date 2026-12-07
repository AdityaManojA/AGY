import * as THREE from 'three';
import { createCrowd } from './crowd.js';
import { createLooseHats } from './looseHats.js';
import { createPlane } from './plane.js';

export function buildPlaceholder(opts = {}, ctx = {}) {
  const group = new THREE.Group();
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  const groundGeo = trackGeo(new THREE.PlaneGeometry(12, 12));
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3a3f4a' }));
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.set(0, 0, 0);
  ground.receiveShadow = true;
  group.add(ground);

  if (opts.plane || opts.plane2) {
    const extGeo = trackGeo(new THREE.PlaneGeometry(80, 120));
    extGeo.rotateX(-Math.PI / 2);
    const extGround = new THREE.Mesh(extGeo, groundMat);
    extGround.position.set(0, -0.002, -30);
    extGround.receiveShadow = true;
    group.add(extGround);
  }

  const boxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const boxMat = trackMat(new THREE.MeshStandardMaterial({ color: '#c8704a' }));
  const box = new THREE.Mesh(boxGeo, boxMat);
  box.position.set(0.6, 0.5, -0.4);
  box.castShadow = true;
  group.add(box);

  const anchors = {
    center: [0, 0, 0],
    box: [0.6, 0.5, -0.4],
  };
  const props = {};

  const crowd = opts.crowd ? createCrowd(opts.crowd, { anchors }) : null;
  if (crowd) {
    group.add(crowd.group);
    props.crowd = crowd.group;
    disposables.push(crowd);
  }

  const hats = opts.hats ? createLooseHats(opts.hats, { anchors }) : null;
  if (hats) {
    group.add(hats.group);
    props.hats = hats.group;
    disposables.push(hats);
  }

  const plane = opts.plane ? createPlane(opts.plane, { anchors }) : null;
  if (plane) {
    group.add(plane.group);
    props.plane = plane.group;
    disposables.push(plane);
  }

  const plane2 = opts.plane2 ? createPlane(opts.plane2, { anchors }) : null;
  if (plane2) {
    group.add(plane2.group);
    props.plane2 = plane2.group;
    disposables.push(plane2);
  }

  function applyProps(propSpecs, tRel) {
    let crowdAnimated = false;
    let hatsAnimated = false;
    let planeAnimated = false;
    let plane2Animated = false;
    for (const ps of propSpecs || []) {
      if (ps.id === 'crowd' && crowd) {
        crowd.applyAnim(ps.anim, tRel);
        crowdAnimated = true;
      } else if (ps.id === 'hats' && hats) {
        hats.applyAnim(ps.anim, tRel);
        hatsAnimated = true;
      } else if (ps.id === 'plane' && plane) {
        plane.applyAnim(ps.anim, tRel);
        planeAnimated = true;
      } else if (ps.id === 'plane2' && plane2) {
        plane2.applyAnim(ps.anim, tRel);
        plane2Animated = true;
      }
    }
    if (crowd && !crowdAnimated) crowd.applyAnim([], tRel);
    if (hats && !hatsAnimated) hats.applyAnim([], tRel);
    if (plane && !planeAnimated) plane.applyAnim([], tRel);
    if (plane2 && !plane2Animated) plane2.applyAnim([], tRel);
  }

  function update(tSec, frameIndex) {}

  return {
    group,
    anchors,
    props,
    applyProps,
    update,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
