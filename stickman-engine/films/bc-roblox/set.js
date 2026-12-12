// Block-style Roblox sets for bc-roblox: corridor, yard, hideout, toiletroom,
// plus props: bathroom door, golem, split hill, toilet mountain, spells, and Dimension Slash rift.
import { THREE, rbox, canvasTex, gradientBg, mat, plankTex, clamp01, smooth, lerp } from '../party-town/lib.js';
import { makeAsta, makeYami, makeNoelle, makeMagna, makeBull } from './chars.js';

const rnd = (k) => {
  const x = Math.sin(k * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function tileTex(baseA, baseB, grout, cols, rows, rx = 4, ry = 4) {
  const t = canvasTex(512, 512, (g) => {
    g.fillStyle = grout;
    g.fillRect(0, 0, 512, 512);
    const cw = 512 / cols, rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        g.fillStyle = (r + c) % 2 === 0 ? baseA : baseB;
        g.fillRect(c * cw + 4, r * rh + 4, cw - 8, rh - 8);
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

function addLights(scene, { sky, ground, hemi, keyCol, keyI, keyPos }) {
  const h = new THREE.HemisphereLight(sky, ground, hemi);
  scene.add(h);
  const k = new THREE.DirectionalLight(keyCol, keyI);
  k.position.set(...keyPos);
  k.castShadow = true;
  k.shadow.mapSize.set(2048, 2048);
  k.shadow.radius = 3;
  k.shadow.bias = -0.0004;
  k.shadow.normalBias = 0.03;
  Object.assign(k.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 140 });
  scene.add(k, k.target);
  return { hemi: h, key: k };
}

// ---------- shared Dimension Slash rift ----------
export function makeRift(scene) {
  const g = new THREE.Group();
  g.visible = false;
  scene.add(g);

  const rimMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#A259FF').multiplyScalar(1.9),
    transparent: true,
    opacity: 0.85,
    toneMapped: false,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: '#050308',
    transparent: true,
    opacity: 1.0,
  });
  const segs = [];
  for (let i = 0; i < 8; i++) {
    const sg = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.0, 0.24), rimMat);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.02, 0.30), coreMat);
    sg.add(rim, core);
    g.add(sg);
    segs.push({ group: sg, j: (i === 0 || i === 7) ? 0 : (rnd(i * 3 + 1) - 0.5) * 0.65 });
  }
  const light = new THREE.PointLight('#A259FF', 0, 22, 1.2);
  g.add(light);

  const up = new THREE.Vector3(0, 1, 0);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const perp = new THREE.Vector3();

  g.userData.set = (dt, p0, p1, dur = 1.4) => {
    if (dt < 0 || dt > dur + 0.14) { g.visible = false; return; }
    g.visible = true;
    const drawU = clamp01(dt / 0.13);
    const fadeU = clamp01((dt - 0.13) / dur);
    const widen = 1.0 + 0.9 * smooth(clamp01(fadeU * 2.0));
    const alpha = 1.0 - smooth(fadeU);
    rimMat.opacity = 0.85 * alpha;
    coreMat.opacity = alpha;
    light.intensity = 18 * alpha;
    light.position.set((p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5, (p0[2] + p1[2]) * 0.5 + 1.2);

    dir.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).normalize();
    perp.set(-dir.y, dir.x, 0);
    if (perp.lengthSq() < 1e-4) perp.set(1, 0, 0);
    perp.normalize();

    let prevJ = 0;
    for (let i = 0; i < 8; i++) {
      const u0 = i / 8, u1 = (i + 1) / 8;
      const frac = clamp01((drawU - u0) / (u1 - u0));
      const j1 = segs[i].j;
      if (frac <= 0.001) {
        segs[i].group.visible = false;
        prevJ = j1;
        continue;
      }
      segs[i].group.visible = true;
      a.set(lerp(p0[0], p1[0], u0) + perp.x * prevJ, lerp(p0[1], p1[1], u0) + perp.y * prevJ, lerp(p0[2], p1[2], u0));
      const uTip = lerp(u0, u1, frac);
      const jTip = lerp(prevJ, j1, frac);
      b.set(lerp(p0[0], p1[0], uTip) + perp.x * jTip, lerp(p0[1], p1[1], uTip) + perp.y * jTip, lerp(p0[2], p1[2], uTip));
      mid.addVectors(a, b).multiplyScalar(0.5);
      dir.subVectors(b, a);
      const len = Math.max(0.05, dir.length());
      dir.divideScalar(len);
      segs[i].group.position.copy(mid);
      segs[i].group.quaternion.setFromUnitVectors(up, dir);
      const taper = Math.sin(((u0 + uTip) * 0.5) * Math.PI) * 0.75 + 0.35;
      segs[i].group.scale.set(widen * taper, len * 1.05, widen * taper);
      prevJ = j1;
    }
  };
  return g;
}

// ---------- Set 1: Corridor ----------
export function buildCorridorSet() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2E1A12');
  addLights(scene, { sky: '#FFE4C4', ground: '#5A3A28', hemi: 0.72, keyCol: '#FFE8CE', keyI: 0.75, keyPos: [-6, 14, 18] });

  const floorT = plankTex('#824F30', 'rgba(30,14,6,0.45)', 10);
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping;
  floorT.repeat.set(3, 5);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 52),
    new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.75 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 10);
  floor.receiveShadow = true;
  scene.add(floor);

  const wallT = plankTex('#6D3E24', 'rgba(24,10,4,0.45)', 8);
  wallT.wrapS = wallT.wrapT = THREE.RepeatWrapping;
  wallT.repeat.set(4, 2);
  const wallM = new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.82 });

  // Side walls, ceiling, front closure wall
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.6, 16.5, 52), wallM);
  leftW.position.set(-12.3, 8.25, 10); leftW.receiveShadow = true; scene.add(leftW);
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.6, 16.5, 52), wallM);
  rightW.position.set(12.3, 8.25, 10); rightW.receiveShadow = true; scene.add(rightW);
  const ceil = rbox(25.2, 0.8, 52.6, '#3D2214');
  ceil.position.set(0, 16.4, 10); scene.add(ceil);
  const frontW = new THREE.Mesh(new THREE.BoxGeometry(25, 16.5, 0.6), wallM);
  frontW.position.set(0, 8.25, 36); scene.add(frontW);

  // Back wall around bathroom doorway (opening x = -2.8..+2.8, y = 0..8.0 at z = -16)
  const bwL = new THREE.Mesh(new THREE.BoxGeometry(9.4, 16.5, 0.6), wallM);
  bwL.position.set(-7.5, 8.25, -16); bwL.receiveShadow = true; scene.add(bwL);
  const bwR = new THREE.Mesh(new THREE.BoxGeometry(9.4, 16.5, 0.6), wallM);
  bwR.position.set(7.5, 8.25, -16); bwR.receiveShadow = true; scene.add(bwR);
  const bwTop = new THREE.Mesh(new THREE.BoxGeometry(5.6, 8.5, 0.6), wallM);
  bwTop.position.set(0, 12.25, -16); bwTop.receiveShadow = true; scene.add(bwTop);

  // Tiled bathroom alcove behind doorway (z = -16..-26) so open/wrecked doorway never reveals void
  const alcT = tileTex('#DCECEF', '#C8E0E6', '#7B9099', 6, 4, 2, 2);
  const alcM = new THREE.MeshStandardMaterial({ map: alcT, roughness: 0.55 });
  const alcFloor = new THREE.Mesh(new THREE.PlaneGeometry(12, 10.5), alcM);
  alcFloor.rotation.x = -Math.PI / 2; alcFloor.position.set(0, 0.01, -21.2); scene.add(alcFloor);
  const alcBack = new THREE.Mesh(new THREE.BoxGeometry(12, 11, 0.5), alcM);
  alcBack.position.set(0, 5.5, -26.2); scene.add(alcBack);
  for (const sx of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 11, 10.5), alcM);
    sw.position.set(sx * 6, 5.5, -21.2); scene.add(sw);
  }
  const alcTop = rbox(12.4, 0.5, 10.6, '#8FA8B0'); alcTop.position.set(0, 11, -21.2); scene.add(alcTop);
  const alcLight = new THREE.PointLight('#DCF2FF', 8, 24, 1.5);
  alcLight.position.set(0, 8.5, -21); scene.add(alcLight);

  // Crooked wooden wall pillars & ceiling rafters
  for (let i = 0; i < 6; i++) {
    const pz = -12 + i * 7.0;
    const tilt = (i % 2 === 0 ? 1 : -1) * 0.035;
    for (const sx of [-1, 1]) {
      const post = rbox(0.85, 15.8, 0.85, '#3A2113');
      post.position.set(sx * 11.6, 7.9, pz);
      post.rotation.z = sx * tilt;
      scene.add(post);
    }
    const rafter = rbox(23.8, 0.85, 0.85, '#3A2113');
    rafter.position.set(0, 14.8, pz);
    rafter.rotation.z = tilt * 0.8;
    scene.add(rafter);
  }

  // Crimson runner rug with gold trim
  const rug = rbox(7.4, 0.08, 42, '#962226', { knit: true, radius: 0.02 });
  rug.position.set(0, 0.04, 5.5); scene.add(rug);
  for (const rx of [-3.55, 3.55]) {
    const trim = rbox(0.28, 0.09, 41.6, '#D4AF37', { radius: 0.01 });
    trim.position.set(rx, 0.045, 5.5); scene.add(trim);
  }

  // Crooked framed portraits + candle sconces along walls
  const flameMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFBE45').multiplyScalar(1.8),
    toneMapped: false,
  });
  const portCols = [['#2B3B58', '#E0B98C'], ['#5A262E', '#D8B296'], ['#284A3A', '#D6C49C'], ['#46325C', '#DEC4B2']];
  for (let i = 0; i < 4; i++) {
    const pz = -10 + i * 7.0;
    const side = i % 2 === 0 ? -1 : 1;
    const pg = new THREE.Group();
    pg.position.set(side * 11.75, 6.8 + (i % 2) * 0.4, pz);
    pg.rotation.y = side * -Math.PI / 2;
    pg.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.07;
    pg.add(rbox(2.9, 3.6, 0.24, '#362012'));
    const pTex = canvasTex(128, 160, (g) => {
      g.fillStyle = portCols[i][0]; g.fillRect(0, 0, 128, 160);
      g.fillStyle = '#18181E'; g.fillRect(34, 86, 60, 74);
      g.fillStyle = portCols[i][1]; g.fillRect(42, 34, 44, 44);
      g.fillStyle = '#111'; g.fillRect(50, 48, 8, 10); g.fillRect(70, 48, 8, 10);
      g.fillRect(54, 66, 20, 4);
    });
    const pFace = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 3.05), new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.6 }));
    pFace.position.z = 0.14;
    pg.add(pFace);
    scene.add(pg);

    // Opposite-wall iron sconce + candle
    const sx = -side * 11.4;
    const sc = new THREE.Group();
    sc.position.set(sx, 6.6, pz);
    sc.add(rbox(0.8, 0.2, 0.4, '#24272F'));
    const wax = rbox(0.28, 0.75, 0.28, '#F4EAD2');
    wax.position.set(-side * 0.28, 0.46, 0); sc.add(wax);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 5), flameMat);
    fl.position.set(-side * 0.28, 1.05, 0); sc.add(fl);
    scene.add(sc);
  }

  // Side corridor furniture (|x| >= 9.0, clear of queue & cameras)
  const coat = new THREE.Group();
  coat.position.set(-9.6, 0, -12);
  const cBase = rbox(1.6, 0.3, 1.6, '#362012'); cBase.position.y = 0.15;
  const cPole = rbox(0.28, 5.2, 0.28, '#362012'); cPole.position.y = 2.6;
  const cloak = rbox(1.1, 3.2, 0.9, '#1B1C24'); cloak.position.set(0.15, 3.6, 0);
  coat.add(cBase, cPole, cloak); scene.add(coat);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 2.6, 12), mat('#6E4124'));
  barrel.position.set(9.8, 1.3, -12); barrel.castShadow = true; scene.add(barrel);
  const crate = rbox(2.2, 2.0, 2.2, '#4A2B18'); crate.position.set(9.8, 1.0, -8.8); scene.add(crate);

  const bench = new THREE.Group();
  bench.position.set(10.0, 0, 2.5);
  const bTop = rbox(2.0, 0.35, 5.4, '#4A2B18'); bTop.position.y = 1.4;
  bench.add(bTop);
  for (const bz of [-2.0, 2.0]) { const leg = rbox(1.7, 1.3, 0.4, '#362012'); leg.position.set(0, 0.65, bz); bench.add(leg); }
  scene.add(bench);

  // Hanging wrought-iron chandelier high at y = 13.4
  const chand = new THREE.Group();
  chand.position.set(0, 13.4, -3.5);
  const rod = rbox(0.22, 2.8, 0.22, '#24272F'); rod.position.y = 1.4; chand.add(rod);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.16, 6, 16), mat('#24272F'));
  ring.rotation.x = Math.PI / 2; chand.add(ring);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 5), flameMat);
    fl.position.set(Math.cos(a) * 2.4, 0.36, Math.sin(a) * 2.4);
    chand.add(fl);
  }
  scene.add(chand);

  // Interior warm fill lights balanced below bloom threshold (1.35)
  const f1 = new THREE.PointLight('#FFE2BD', 16, 38, 1.4); f1.position.set(0, 8.5, 11); scene.add(f1);
  const f2 = new THREE.PointLight('#FFD8AE', 14, 34, 1.4); f2.position.set(0, 8.0, -4); scene.add(f2);
  const f3 = new THREE.PointLight('#FFEAD0', 8, 22, 1.5); f3.position.set(0, 7.2, -10.5); scene.add(f3);

  // Prop `bathdoor` at (0, 0, -15.8)
  const bathdoor = new THREE.Group();
  bathdoor.position.set(0, 0, -15.8);
  scene.add(bathdoor);

  const intactFrame = new THREE.Group();
  bathdoor.add(intactFrame);
  for (const sx of [-1, 1]) {
    const jb = rbox(0.6, 8.2, 0.8, '#362012'); jb.position.set(sx * 2.9, 4.1, 0); intactFrame.add(jb);
  }
  const hdr = rbox(6.4, 0.65, 0.85, '#362012'); hdr.position.set(0, 8.15, 0); intactFrame.add(hdr);

  const wreckedFrame = new THREE.Group();
  wreckedFrame.visible = false;
  bathdoor.add(wreckedFrame);
  for (const [x, y, w, h, rz] of [
    [-3.1, 2.1, 0.9, 4.2, 0.14], [-2.9, 6.0, 1.1, 3.4, -0.22],
    [3.1, 2.3, 0.9, 4.5, -0.18], [2.9, 6.2, 1.1, 3.2, 0.24],
    [-1.4, 8.1, 2.6, 0.7, -0.15], [1.4, 8.2, 2.6, 0.7, 0.18],
  ]) {
    const sp = rbox(w, h, 0.5, '#683E24'); sp.position.set(x, y, 0); sp.rotation.z = rz; wreckedFrame.add(sp);
  }
  for (const [dx, dz, ry, len] of [[-4.8, 2.4, 0.4, 2.8], [4.6, 2.0, -0.5, 3.0], [-5.2, 4.2, 0.85, 2.1], [5.0, 4.0, -0.75, 2.4]]) {
    const deb = rbox(len, 0.22, 0.65, '#683E24'); deb.position.set(dx, 0.11, dz); deb.rotation.y = ry; wreckedFrame.add(deb);
  }

  // Door leaf
  const doorLeaf = new THREE.Group();
  doorLeaf.position.set(0, 3.9, 0);
  bathdoor.add(doorLeaf);
  const doorSlab = rbox(5.3, 7.8, 0.42, '#784828', { radius: 0.06 });
  doorLeaf.add(doorSlab);
  for (const sy of [-2.2, 2.2]) {
    const strap = rbox(5.1, 0.34, 0.48, '#24272F'); strap.position.y = sy; doorLeaf.add(strap);
  }
  const knob = rbox(0.36, 0.36, 0.36, '#D4AF37', { radius: 0.1 }); knob.position.set(1.9, -0.5, 0.32); doorLeaf.add(knob);

  const signTex = canvasTex(768, 288, (g) => {
    g.fillStyle = '#EFE3C6'; g.fillRect(0, 0, 768, 288);
    g.strokeStyle = '#3A2214'; g.lineWidth = 18; g.strokeRect(9, 9, 750, 270);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#8A1C1C'; g.font = '900 92px "Segoe UI Black", sans-serif'; g.fillText('DO NOT', 384, 96);
    g.fillStyle = '#24140E'; g.font = '900 96px "Segoe UI Black", sans-serif'; g.fillText('DISTURB', 384, 198);
  });
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.2, 0.12),
    new THREE.MeshStandardMaterial({ map: signTex, color: '#D4CCC0', roughness: 0.65 })
  );
  signBoard.position.set(0, 1.0, 0.26);
  doorLeaf.add(signBoard);

  // Small bull skull above sign
  const miniSkull = new THREE.Group();
  miniSkull.position.set(0, 2.55, 0.28);
  miniSkull.add(rbox(0.92, 0.92, 0.42, '#EAE3D2', { radius: 0.16 }));
  for (const sx of [-1, 1]) {
    const h = rbox(0.85, 0.26, 0.26, '#EAE3D2', { radius: 0.06 });
    h.position.set(sx * 0.72, 0.30, 0.05); h.rotation.z = sx * 0.38;
    miniSkull.add(h);
  }
  doorLeaf.add(miniSkull);

  // Steam puffs pouring out after blast
  const steam = Array.from({ length: 18 }, () => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#DCE4EC', transparent: true, opacity: 0.45, roughness: 0.9, depthWrite: false })
    );
    m.visible = false;
    bathdoor.add(m);
    return m;
  });

  // Giant stone Golem fist for Shot 9 door punch
  const golemFist = new THREE.Group();
  const armBlock = rbox(12.0, 3.0, 3.0, '#6E7278', { radius: 0.25 }); armBlock.position.set(-6.0, 0, 0);
  const fistBlock = rbox(3.8, 3.8, 3.8, '#4D5158', { radius: 0.3 }); fistBlock.position.set(1.2, 0, 0);
  const mossCap = rbox(2.2, 0.7, 2.6, '#447D2F', { radius: 0.15 }); mossCap.position.set(-1.8, 1.7, 0);
  golemFist.add(armBlock, fistBlock, mossCap);
  golemFist.visible = false;
  scene.add(golemFist);

  const rift = makeRift(scene);

  const yami = makeYami();
  const asta = makeAsta();
  const noelle = makeNoelle();
  const magna = makeMagna();
  const bull1 = makeBull(1);
  const bull2 = makeBull(2);
  scene.add(yami.root, asta.root, noelle.root, magna.root, bull1.root, bull2.root);

  return {
    scene,
    yami, asta, noelle, magna, bull1, bull2,
    bathdoor, intactFrame, wreckedFrame, doorLeaf, steam, golemFist, rift,
    anchors: {
      door: [0, 0, -13.6],
      q1: [-2.8, 0, -9.2],
      q2: [-1.4, 0, -5.8],
      q3: [0.0, 0, -2.4],
      q4: [1.4, 0, 1.0],
      q5: [2.8, 0, 4.4],
      front: [0, 0, 8.5],
    },
  };
}

// ---------- Set 2: Yard ----------
function buildBlockTree(h, col) {
  const g = new THREE.Group();
  const trunk = rbox(1.1, h * 0.55, 1.1, '#5A3A22');
  trunk.position.y = h * 0.275;
  g.add(trunk);
  const c1 = rbox(4.6, 2.8, 4.6, col, { radius: 0.25 }); c1.position.y = h * 0.65;
  const c2 = rbox(3.4, 2.4, 3.4, '#4CA23D', { radius: 0.22 }); c2.position.y = h * 0.85;
  g.add(c1, c2);
  return g;
}

export function buildYardSet() {
  const scene = new THREE.Scene();
  const goldenBg = gradientBg('#2A3E72', '#F5AD62');
  const sunnyBg = gradientBg('#3B86DE', '#BFE4FA');
  scene.background = goldenBg;
  const { hemi, key } = addLights(scene, { sky: '#FFE0B8', ground: '#4B6B38', hemi: 1.0, keyCol: '#FFD692', keyI: 2.2, keyPos: [-22, 26, 24] });

  const grassT = canvasTex(512, 512, (g) => {
    g.fillStyle = '#4F8C36'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 180; i++) {
      g.fillStyle = i % 2 ? 'rgba(60,110,40,0.35)' : 'rgba(110,165,60,0.22)';
      g.fillRect(rnd(i * 3) * 512, rnd(i * 5) * 512, 28, 28);
    }
  });
  grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping;
  grassT.repeat.set(16, 16);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // Perimeter hills so camera never sees void edge
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const dist = 78 + rnd(i) * 14;
    const w = 22 + rnd(i + 7) * 12, h = 10 + rnd(i + 13) * 8;
    const hm = rbox(w, h, 18, '#3E782E', { radius: 2 });
    hm.position.set(Math.cos(a) * dist, h * 0.38, Math.sin(a) * dist);
    hm.rotation.y = -a;
    scene.add(hm);
  }

  // Stone stepping pads toward hideout door
  for (let i = 0; i < 5; i++) {
    const st = rbox(2.0, 0.14, 1.6, '#7C7882', { radius: 0.05 });
    st.position.set(19.5 + (i % 2 ? 0.3 : -0.3), 0.07, 4.0 + i * 2.4);
    scene.add(st);
  }

  // Crooked Gothic Black Bulls Hideout at (19.5, 0, -4)
  const bldg = new THREE.Group();
  bldg.position.set(19.5, 0, -4);
  scene.add(bldg);
  const hall = rbox(13, 9.5, 10, '#726C78', { radius: 0.25 }); hall.position.set(0, 4.75, 0); bldg.add(hall);
  const hDoor = rbox(4.2, 6.4, 0.4, '#42291A'); hDoor.position.set(0, 3.2, 5.1); bldg.add(hDoor);
  for (const sx of [-1, 1]) {
    const jamb = rbox(0.55, 6.8, 0.6, '#2D1B10'); jamb.position.set(sx * 2.25, 3.4, 5.12); bldg.add(jamb);
  }
  const lintel = rbox(5.2, 0.65, 0.65, '#2D1B10'); lintel.position.set(0, 6.75, 5.12); bldg.add(lintel);
  for (const sy of [1.8, 4.6]) {
    const strap = rbox(4.0, 0.28, 0.14, '#24272F'); strap.position.set(0, sy, 5.32); bldg.add(strap);
  }
  const hKnob = rbox(0.32, 0.32, 0.26, '#D4AF37', { radius: 0.08 }); hKnob.position.set(-1.45, 3.0, 5.36); bldg.add(hKnob);
  const s2 = new THREE.Group();
  s2.position.set(-0.5, 9.5, 0); s2.rotation.z = -0.05;
  const s2Body = rbox(14, 7.0, 10.6, '#482D1E', { radius: 0.25 }); s2Body.position.y = 3.5; s2.add(s2Body);
  const s2Roof = new THREE.Mesh(new THREE.ConeGeometry(9.6, 6.5, 4), mat('#2B3042'));
  s2Roof.rotation.y = Math.PI / 4; s2Roof.position.y = 10.2; s2Roof.castShadow = true; s2.add(s2Roof);
  bldg.add(s2);
  const turret = new THREE.Group();
  turret.position.set(6.5, 0, -1.0); turret.rotation.z = 0.06;
  const tCyl = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.4, 21, 8), mat('#6E6874')); tCyl.position.y = 10.5; tCyl.castShadow = true; turret.add(tCyl);
  const tSpire = new THREE.Mesh(new THREE.ConeGeometry(3.6, 7.5, 8), mat('#2B3042')); tSpire.position.y = 24.5; tSpire.castShadow = true; turret.add(tSpire);
  bldg.add(turret);
  const winGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFD272').multiplyScalar(1.35), toneMapped: false });
  for (const [wx, wy, wz] of [[-3.8, 5.0, 5.15], [3.8, 5.0, 5.15], [-3.0, 13.0, 5.4], [3.0, 13.0, 5.4], [6.5, 17.0, 2.0]]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.25), winGlow); w.position.set(wx, wy, wz); bldg.add(w);
  }

  // Forest trees around yard edges & left forest entrance
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = 36 + rnd(i + 20) * 18;
    const tx = Math.cos(a) * r, tz = Math.sin(a) * r;
    if (Math.abs(tx) < 16 && tz > -8) continue;
    if (tx > 6 && tx < 28 && tz > -14 && tz < 12) continue;
    if (Math.abs(tx - 2) < 28 && tz < -26) continue;
    const tr = buildBlockTree(11 + rnd(i) * 5, i % 2 ? '#367E2E' : '#2B6824');
    tr.position.set(tx, 0, tz); scene.add(tr);
  }
  for (const [tx, tz, h] of [[-17, -16, 13], [-21, -8, 14], [-18, 2, 12], [-24, -22, 15]]) {
    const tr = buildBlockTree(h, '#2B6824'); tr.position.set(tx, 0, tz); scene.add(tr);
  }

  // Wooden fence on left yard edge + boulders
  for (let fz = -6; fz <= 12; fz += 4) {
    const p = rbox(0.45, 2.6, 0.45, '#4A2E1B'); p.position.set(-14, 1.3, fz); scene.add(p);
  }
  for (const ry of [1.9, 1.0]) {
    const rail = rbox(0.25, 0.28, 18.4, '#4A2E1B'); rail.position.set(-14, ry, 3); scene.add(rail);
  }
  for (const [rx, rz, rs] of [[-15, -13, 2.0], [-16, 9, 1.6], [26, -13, 2.2]]) {
    const rk = rbox(rs * 1.3, rs * 0.9, rs, '#5F6468', { radius: 0.2 }); rk.position.set(rx, rs * 0.45, rz); scene.add(rk);
  }

  // ---------- Blocky Dungeon Golem (~17 units tall, pre-split along diagonal plane) ----------
  const golem = new THREE.Group();
  golem.position.set(-1.5, 0, -9.0);
  scene.add(golem);

  const gLowerPivot = new THREE.Group(); gLowerPivot.position.set(0, 3.5, 0);
  const gLower = new THREE.Group(); gLower.position.set(0, -3.5, 0); gLowerPivot.add(gLower);
  const gUpperPivot = new THREE.Group(); gUpperPivot.position.set(0, 10.5, 0);
  const gUpper = new THREE.Group(); gUpper.position.set(0, -10.5, 0); gUpperPivot.add(gUpper);
  golem.add(gLowerPivot, gUpperPivot);

  const GS = '#6E7278', GD = '#4D5158', GM = '#447D2F';
  // Lower half: feet, legs, pelvis, lower torso, left forearm
  for (const sx of [-2.4, 2.4]) {
    const ft = rbox(3.1, 1.9, 3.8, GD, { radius: 0.2 }); ft.position.set(sx, 0.95, 0.4); gLower.add(ft);
    const lg = rbox(2.8, 3.9, 2.8, GS, { radius: 0.2 }); lg.position.set(sx, 3.8, 0); gLower.add(lg);
  }
  const pelv = rbox(7.2, 2.6, 4.4, GD, { radius: 0.25 }); pelv.position.set(0, 6.6, 0); gLower.add(pelv);
  const lTorso = rbox(8.6, 2.6, 5.0, GS, { radius: 0.25 }); lTorso.position.set(-0.6, 8.6, 0); gLower.add(lTorso);
  const lForearm = rbox(2.8, 3.8, 2.8, GD, { radius: 0.25 }); lForearm.position.set(-6.0, 6.2, 0.3); gLower.add(lForearm);

  // Upper half: upper chest, shoulders, right arm, head, moss, eyes
  const uTorso = rbox(8.8, 3.8, 5.2, GS, { radius: 0.25 }); uTorso.position.set(0.3, 11.4, 0); gUpper.add(uTorso);
  const lSh = rbox(3.0, 3.2, 3.2, GS, { radius: 0.3 }); lSh.position.set(-5.6, 12.2, 0); gUpper.add(lSh);
  const rSh = rbox(3.0, 3.2, 3.2, GS, { radius: 0.3 }); rSh.position.set(5.6, 12.2, 0); gUpper.add(rSh);
  const rArm = rbox(2.8, 4.8, 2.8, GD, { radius: 0.25 }); rArm.position.set(6.0, 8.6, 0.3); gUpper.add(rArm);
  const gHead = rbox(4.4, 3.6, 4.0, GS, { radius: 0.25 }); gHead.position.set(0, 15.0, 0.2); gUpper.add(gHead);
  const gBrow = rbox(4.2, 1.0, 1.2, GD, { radius: 0.15 }); gBrow.position.set(0, 16.0, 1.9); gUpper.add(gBrow);
  for (const [mx, my, mz, mw, mh] of [
    [-5.4, 14.0, 0.4, 2.4, 1.2], [5.4, 14.0, -0.3, 2.2, 1.1],
    [-0.8, 16.9, 0.2, 2.6, 0.9], [2.4, 10.6, 2.6, 2.2, 1.5],
  ]) {
    const ms = rbox(mw, mh, 1.8, GM, { radius: 0.2 }); ms.position.set(mx, my, mz); gUpper.add(ms);
  }
  const gEyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FF5A1E').multiplyScalar(1.9), toneMapped: false });
  const golemEyes = [-1.0, 1.0].map((ex) => {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 0.35), gEyeMat);
    e.position.set(ex, 15.1, 2.25); e.rotation.z = ex < 0 ? -0.18 : 0.18; gUpper.add(e); return e;
  });

  // Diagonal cut caps revealed during split
  const gCutLower = rbox(9.2, 0.45, 5.4, '#18141E');
  gCutLower.position.set(-0.2, 9.5, 0); gCutLower.rotation.z = -0.46; gCutLower.visible = false; gLower.add(gCutLower);
  const gCutUpper = rbox(9.2, 0.45, 5.4, '#18141E');
  gCutUpper.position.set(0.2, 9.7, 0); gCutUpper.rotation.z = -0.46; gCutUpper.visible = false; gUpper.add(gCutUpper);

  const gCutFlash = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.55, 0.55),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#B878FF').multiplyScalar(2.2), toneMapped: false })
  );
  gCutFlash.position.set(0, 9.6, 3.0); gCutFlash.rotation.z = -0.46; gCutFlash.visible = false; golem.add(gCutFlash);

  const gDust = Array.from({ length: 16 }, () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshStandardMaterial({ color: '#C8BCAE', transparent: true, opacity: 0.75, roughness: 0.9 }));
    m.visible = false; golem.add(m); return m;
  });

  // ---------- Big Green Hill behind yard (pre-split diagonally) ----------
  const hill = new THREE.Group();
  hill.position.set(2, 0, -46);
  scene.add(hill);
  const hillLower = new THREE.Group();
  const hillUpper = new THREE.Group();
  hill.add(hillLower, hillUpper);

  // Lower base slabs + upper crest slabs meeting cleanly along diagonal
  const hBase1 = rbox(56, 11, 24, '#437F30', { radius: 1.5 }); hBase1.position.set(0, 5.5, 0); hillLower.add(hBase1);
  const hBase2 = rbox(26, 7, 22, '#437F30', { radius: 1.5 }); hBase2.position.set(-12, 13.5, 0); hillLower.add(hBase2);
  const hTop1 = rbox(42, 8, 22, '#4A8C36', { radius: 1.5 }); hTop1.position.set(4, 15.0, 0); hillUpper.add(hTop1);
  const hTop2 = rbox(28, 7, 19, '#52983C', { radius: 1.5 }); hTop2.position.set(2, 21.0, 0); hillUpper.add(hTop2);

  const hCutL = rbox(44, 0.8, 22, '#2B1D16'); hCutL.position.set(0, 13.5, 0.2); hCutL.rotation.z = -0.42; hCutL.visible = false; hillLower.add(hCutL);
  const hCutU = rbox(44, 0.8, 22, '#2B1D16'); hCutU.position.set(0, 14.0, 0.2); hCutU.rotation.z = -0.42; hCutU.visible = false; hillUpper.add(hCutU);

  const hDust = Array.from({ length: 18 }, () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2), new THREE.MeshStandardMaterial({ color: '#CFC4B4', transparent: true, opacity: 0.75, roughness: 0.9 }));
    m.visible = false; hill.add(m); return m;
  });

  // ---------- Spell FX in Yard ----------
  const waterBolts = Array.from({ length: 14 }, () => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.9, 0.9),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#47C4FF').multiplyScalar(1.35), toneMapped: false })
    );
    m.visible = false; scene.add(m); return m;
  });
  const fireball = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 1.8, 1.8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#FF6E1A').multiplyScalar(2.0), toneMapped: false })
  );
  fireball.visible = false; scene.add(fireball);
  const fizzleSmoke = Array.from({ length: 8 }, () => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.65, 0.65),
      new THREE.MeshStandardMaterial({ color: '#9DA2AB', transparent: true, opacity: 0.8, roughness: 0.9 })
    );
    m.visible = false; scene.add(m); return m;
  });

  const rift = makeRift(scene);
  const yami = makeYami();
  const asta = makeAsta();
  const noelle = makeNoelle();
  const magna = makeMagna();
  scene.add(yami.root, asta.root, noelle.root, magna.root);

  return {
    scene, goldenBg, sunnyBg, hemi, key,
    yami, asta, noelle, magna,
    golem, gLowerPivot, gUpperPivot, golemEyes, gCutLower, gCutUpper, gCutFlash, gDust,
    hill, hillUpper, hCutL, hCutU, hDust,
    waterBolts, fireball, fizzleSmoke, rift,
    anchors: {
      yami: [17, 0, 3.6],
      asta: [-5.5, 0, 8.2],
      noelle: [0.0, 0, 9.2],
      magna: [5.5, 0, 8.2],
      golem: [-1.5, 0, -9.0],
    },
  };
}

export function setYardLight(yd, mode) {
  if (mode === 'sunny') {
    yd.scene.background = yd.sunnyBg;
    yd.hemi.color.set('#E2F2FF'); yd.hemi.intensity = 1.2;
    yd.key.color.set('#FFF4E0'); yd.key.intensity = 2.3;
  } else {
    yd.scene.background = yd.goldenBg;
    yd.hemi.color.set('#FFCFA0'); yd.hemi.intensity = 1.05;
    yd.key.color.set('#FFD48A'); yd.key.intensity = 2.2;
  }
}

export function setGolemState(yd, { pos = yd.anchors.golem, walkU = 0, splitDt = -1 } = {}) {
  const bob = walkU > 0 && walkU < 1 ? Math.abs(Math.sin(walkU * Math.PI * 6)) * 0.65 : 0;
  const waddle = walkU > 0 && walkU < 1 ? Math.sin(walkU * Math.PI * 6) * 0.06 : 0;
  yd.golem.position.set(pos[0], pos[1] + bob, pos[2]);
  yd.golem.rotation.set(0, 0, waddle);

  if (splitDt >= 0) {
    const slideU = smooth(clamp01((splitDt - 0.06) / 0.45));
    const fallU = smooth(clamp01((splitDt - 0.45) / 0.85));
    yd.gCutLower.visible = true;
    yd.gCutUpper.visible = true;
    yd.gCutFlash.visible = splitDt < 0.25;
    yd.golemEyes.forEach((e) => { e.visible = splitDt < 0.55; });

    yd.gUpperPivot.position.set(1.1 * (3.8 * slideU + 4.8 * fallU), 10.5 - 0.45 * (3.6 * slideU) - 5.0 * fallU * fallU, 1.2 * fallU);
    yd.gUpperPivot.rotation.set(0.22 * fallU, 0, -0.82 * fallU);
    yd.gLowerPivot.position.set(-1.8 * fallU, 3.5 - 0.3 * fallU, -0.6 * fallU);
    yd.gLowerPivot.rotation.set(-0.12 * fallU, 0, 0.28 * fallU);

    if (splitDt >= 0.06 && splitDt < 1.8) {
      const a = (splitDt - 0.06) / 1.74;
      yd.gDust.forEach((d, i) => {
        d.visible = true;
        const ang = i * 2.39;
        d.position.set(Math.cos(ang) * (2 + 7 * a), 7.5 + (i % 4) * 1.6 * a - 3 * a * a, Math.sin(ang) * (2 + 5 * a));
        d.scale.setScalar(Math.max(0.05, Math.sin(a * Math.PI) * (0.9 + (i % 3) * 0.4)));
        d.rotation.set(a * i, a * 2, 0);
      });
    } else {
      yd.gDust.forEach((d) => { d.visible = false; });
    }
  } else {
    yd.gCutLower.visible = false;
    yd.gCutUpper.visible = false;
    yd.gCutFlash.visible = false;
    yd.golemEyes.forEach((e) => { e.visible = true; });
    yd.gUpperPivot.position.set(0, 10.5, 0); yd.gUpperPivot.rotation.set(0, 0, 0);
    yd.gLowerPivot.position.set(0, 3.5, 0); yd.gLowerPivot.rotation.set(0, 0, 0);
    yd.gDust.forEach((d) => { d.visible = false; });
  }
}

export function setHillSplit(yd, dt = -1) {
  if (dt >= 0) {
    const slideU = smooth(clamp01((dt - 0.05) / 0.65));
    yd.hCutL.visible = true;
    yd.hCutU.visible = true;
    yd.hillUpper.position.set(6.5 * slideU, -2.9 * slideU, 0);
    yd.hillUpper.rotation.set(0, 0, -0.09 * slideU);
    if (dt >= 0.05 && dt < 1.8) {
      const a = (dt - 0.05) / 1.75;
      yd.hDust.forEach((d, i) => {
        d.visible = true;
        const x = -16 + (i / 17) * 32;
        d.position.set(x + slideU * 2.5, 14 - x * 0.42 + 4.5 * a, 12);
        d.scale.setScalar(Math.max(0.05, Math.sin(a * Math.PI) * 1.4));
      });
    } else {
      yd.hDust.forEach((d) => { d.visible = false; });
    }
  } else {
    yd.hCutL.visible = false;
    yd.hCutU.visible = false;
    yd.hillUpper.position.set(0, 0, 0);
    yd.hillUpper.rotation.set(0, 0, 0);
    yd.hDust.forEach((d) => { d.visible = false; });
  }
}

// ---------- Set 3: Hideout interior (Shot 8: through three walls) ----------
export function buildHideoutSet() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2B1B14');
  addLights(scene, { sky: '#FFE4C0', ground: '#5A3A28', hemi: 1.2, keyCol: '#FFE6C4', keyI: 1.6, keyPos: [0, 14, 18] });

  const floorT = plankTex('#7D4E30', 'rgba(30,14,6,0.45)', 10);
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(5, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(54, 34), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.78 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 2); floor.receiveShadow = true; scene.add(floor);

  const backWall = rbox(54, 16, 0.8, '#5C3824'); backWall.position.set(0, 8, -12); scene.add(backWall);
  const rug = rbox(32, 0.08, 12, '#8E2226', { knit: true }); rug.position.set(0, 0.04, 1); scene.add(rug);

  // 3 breakable interior walls at x = -8, 0, +8
  const walls = [-8.0, 0.0, 8.0].map((wx) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0, 0);
    const pillarF = rbox(0.8, 1.4, 1.4, '#3B2214'); pillarF.position.set(0, 0.7, 4.2); wg.add(pillarF);
    const pillarB = rbox(0.8, 14, 1.4, '#3B2214'); pillarB.position.set(0, 7, -4.2); wg.add(pillarB);
    const header = rbox(0.8, 5.5, 9.8, '#6B4229'); header.position.set(0, 11.2, 0); wg.add(header);
    const panel = rbox(0.55, 8.5, 7.2, '#8F6242'); panel.position.set(0, 4.25, 0); wg.add(panel);
    const debris = Array.from({ length: 10 }, (_, j) => {
      const m = rbox(0.7, 1.1, 0.9, j % 2 ? '#8F6242' : '#C8BCAE');
      m.visible = false; wg.add(m); return m;
    });
    scene.add(wg);
    return { wg, panel, debris };
  });

  const fill = new THREE.PointLight('#FFE2BA', 60, 48, 0.8); fill.position.set(0, 9, 14); scene.add(fill);
  const asta = makeAsta();
  scene.add(asta.root);
  return { scene, walls, asta };
}

export function setHideoutWalls(hd, t, hitTimes) {
  hd.walls.forEach((w, i) => {
    const dt = t - hitTimes[i];
    if (dt < 0) {
      w.panel.visible = true;
      w.debris.forEach((d) => { d.visible = false; });
    } else {
      w.panel.visible = false;
      const u = clamp01(dt / 0.8);
      w.debris.forEach((d, j) => {
        if (u >= 1) { d.visible = false; return; }
        d.visible = true;
        const vy = (j % 3) * 4.5 + 2;
        d.position.set(1.5 + u * (5 + (j % 4) * 3), Math.max(0.4, 3.8 + vy * u - 14 * u * u), (j - 4.5) * 0.75);
        d.rotation.set(u * j, u * 4, u * 3);
      });
    }
  });
}

// ---------- Set 4: Toilet Room ----------
function makeBlockToilet(porcCol, darkCol) {
  const g = new THREE.Group();
  const base = rbox(0.9, 0.65, 1.0, porcCol, { r: 0.25, radius: 0.06 }); base.position.set(0, 0.32, 0.1);
  const bowl = rbox(1.3, 0.65, 1.4, porcCol, { r: 0.25, radius: 0.14 }); bowl.position.set(0, 0.88, 0.22);
  const hole = rbox(0.86, 0.12, 0.94, darkCol, { r: 0.3, radius: 0.08 }); hole.position.set(0, 1.18, 0.25);
  const tank = rbox(1.35, 1.3, 0.65, porcCol, { r: 0.25, radius: 0.08 }); tank.position.set(0, 1.55, -0.58);
  const lid = rbox(1.45, 0.18, 0.72, porcCol, { r: 0.25, radius: 0.04 }); lid.position.set(0, 2.26, -0.58);
  const lever = rbox(0.28, 0.08, 0.08, '#D2D8E0', { r: 0.2 }); lever.position.set(-0.75, 1.9, -0.35);
  g.add(base, bowl, hole, tank, lid, lever);
  return g;
}

export function buildToiletSet() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#8FB8B8');
  addLights(scene, { sky: '#EAF6F8', ground: '#5E8284', hemi: 0.78, keyCol: '#FFF4E4', keyI: 0.85, keyPos: [6, 16, 18] });

  const flT = tileTex('#7AA6A4', '#6A9694', '#3E5B5D', 6, 6, 4, 6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 52), new THREE.MeshStandardMaterial({ map: flT, roughness: 0.45 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 2); floor.receiveShadow = true; scene.add(floor);

  const wlT = tileTex('#A2CFC8', '#90C0B9', '#527874', 6, 4, 4, 2);
  const wlM = new THREE.MeshStandardMaterial({ map: wlT, roughness: 0.5 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(34, 18, 0.6), wlM); back.position.set(0, 9, -24); back.receiveShadow = true; scene.add(back);
  const front = new THREE.Mesh(new THREE.BoxGeometry(34, 18, 0.6), wlM); front.position.set(0, 9, 28); scene.add(front);
  for (const sx of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.6, 18, 52), wlM); sw.position.set(sx * 16.5, 9, 2); sw.receiveShadow = true; scene.add(sw);
  }
  const ceil = rbox(34, 0.8, 52, '#8CA4AB'); ceil.position.set(0, 18.2, 2); scene.add(ceil);

  // Sinks + mirrors along left wall
  for (let i = 0; i < 3; i++) {
    const sz = -6 + i * 6.5;
    const ped = rbox(1.1, 2.2, 1.1, '#E6EBEF'); ped.position.set(-14.6, 1.1, sz); scene.add(ped);
    const basin = rbox(1.9, 0.6, 2.5, '#E6EBEF'); basin.position.set(-14.5, 2.4, sz); scene.add(basin);
    const mirror = rbox(0.18, 3.0, 2.4, '#A8C8DC', { r: 0.2 }); mirror.position.set(-16.0, 4.8, sz); scene.add(mirror);
  }

  // Toilet paper pyramid on front-left
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3 - row; col++) {
      const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.72, 10), mat('#F2F4F6'));
      tp.position.set(-12.5, 0.36 + row * 0.72, 9.5 + (col - (2 - row) * 0.5) * 0.82);
      tp.castShadow = true; scene.add(tp);
    }
  }

  // Bathroom exit door on right wall + wet-floor sign
  const rDoor = rbox(0.4, 7.6, 4.2, '#70492A'); rDoor.position.set(16.0, 3.8, -2.5); scene.add(rDoor);
  const wet = rbox(1.4, 2.2, 1.1, '#F0C428'); wet.position.set(9.5, 1.1, 6.5); wet.rotation.y = -0.35; scene.add(wet);

  // Yellow mop bucket on wheels + upright wooden mop (clear of Yami)
  const bucket = new THREE.Group();
  bucket.position.set(8.8, 0, 4.2);
  const bBox = rbox(1.8, 1.4, 1.4, '#E0A428', { r: 0.3 }); bBox.position.y = 0.85;
  const bWater = rbox(1.5, 0.16, 1.1, '#6BC4D8', { r: 0.2 }); bWater.position.y = 1.36;
  const mopStick = rbox(0.16, 4.5, 0.16, '#70492A'); mopStick.position.set(-0.2, 2.7, 0); mopStick.rotation.z = 0.22;
  const mopHead = rbox(0.9, 0.6, 0.7, '#EAE2CF', { radius: 0.2 }); mopHead.position.set(0.3, 0.8, 0);
  bucket.add(bBox, bWater, mopStick, mopHead);
  scene.add(bucket);

  // Dangling ceiling lamp
  const lampPivot = new THREE.Group();
  lampPivot.position.set(0, 17.8, -5.0);
  const cord = rbox(0.12, 3.6, 0.12, '#2C343E'); cord.position.y = -1.8;
  const shade = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.1, 12), mat('#3D4C58')); shade.position.y = -3.8;
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFF0B2').multiplyScalar(1.8), toneMapped: false })
  );
  bulb.position.y = -4.2;
  lampPivot.add(cord, shade, bulb);
  scene.add(lampPivot);

  // Comic mountain of 40 blocky porcelain toilets at (-2.0, 0, -10.5)
  const pile = new THREE.Group();
  pile.position.set(-2.0, 0, -10.5);
  scene.add(pile);
  const layers = [
    { count: 14, y: 0.0, rMax: 5.6, tilt: 0.12 },
    { count: 11, y: 2.2, rMax: 4.2, tilt: 0.22 },
    { count: 8, y: 4.4, rMax: 2.9, tilt: 0.28 },
    { count: 5, y: 6.6, rMax: 1.7, tilt: 0.34 },
    { count: 2, y: 8.8, rMax: 0.7, tilt: 0.36 },
  ];
  let idx = 0;
  for (let li = 0; li < layers.length; li++) {
    const lay = layers[li];
    for (let i = 0; i < lay.count; i++) {
      const a = (i / lay.count) * Math.PI * 2 + li * 0.45 + (rnd(idx + 3) - 0.5) * 0.28;
      const rad = lay.count <= 2 ? (i === 0 ? 0.5 : 0.15) : (0.38 + (i % 3) * 0.26) * lay.rMax;
      const tm = makeBlockToilet(idx % 3 === 0 ? '#CFD8E0' : '#E5EAEF', '#2C343E');
      tm.position.set(Math.cos(a) * rad, lay.y, Math.sin(a) * rad * 0.8);
      tm.rotation.set((rnd(idx + 11) - 0.5) * lay.tilt, (rnd(idx + 17) - 0.5) * Math.PI * 1.4, (rnd(idx + 23) - 0.5) * lay.tilt);
      pile.add(tm);
      idx++;
    }
  }

  // Foreground toilet for Shot 16 scrubbing at (-2.8, 0, +0.2)
  const scrubToilet = makeBlockToilet('#E5EAEF', '#2C343E');
  scrubToilet.position.set(-3.2, 0, -0.4);
  scrubToilet.rotation.y = 0.45;
  scene.add(scrubToilet);

  const foam = Array.from({ length: 8 }, () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), mat('#F7FCFF', { r: 0.3 }));
    m.visible = false; scene.add(m); return m;
  });

  const fill1 = new THREE.PointLight('#FFF2DC', 14, 38, 1.4); fill1.position.set(0, 9, 12); scene.add(fill1);
  const fill2 = new THREE.PointLight('#EEF8FF', 10, 32, 1.4); fill2.position.set(0, 10, -8); scene.add(fill2);

  const asta = makeAsta();
  const yami = makeYami();
  scene.add(asta.root, yami.root);

  return {
    scene, asta, yami, lampPivot, scrubToilet, foam,
    anchors: {
      scrub: [-1.4, 0, 2.4],
      door: [7.8, 0, -2.5],
    },
  };
}
