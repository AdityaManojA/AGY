import * as THREE from 'three';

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

  const boxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const boxMat = trackMat(new THREE.MeshStandardMaterial({ color: '#c8704a' }));
  const box = new THREE.Mesh(boxGeo, boxMat);
  box.position.set(0.6, 0.5, -0.4);
  box.castShadow = true;
  group.add(box);

  function applyProps() {}

  function update(tSec, frameIndex) {}

  return {
    group,
    anchors: {
      center: [0, 0, 0],
      box: [0.6, 0.5, -0.4],
    },
    props: {},
    applyProps,
    update,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
