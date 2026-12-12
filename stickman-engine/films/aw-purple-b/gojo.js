// Gojo in Style B (cel-shaded anime): uses avatar() from ../aw-wheel/anime.js underneath,
// layered two-tone spiky white hair, round shades / eyes-out modes, animated six-eyes with white lashes,
// no eyebrows, plus makeOrb (blue/red/purple) and makeMosquito.
import { THREE, rbox, canvasTex } from '../party-town/lib.js';
import { avatar, RAMP } from '../aw-wheel/anime.js';

const HAIR = '#E4E8F0';
const HAIR_SH = '#CBD4E6';
const UNI = '#10142A';

const hairMat = new THREE.MeshStandardMaterial({ color: HAIR, roughness: 0.5 });
const hairShMat = new THREE.MeshStandardMaterial({ color: HAIR_SH, roughness: 0.6 });

function spike(len, w, shade = false, sides = 5) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(w, len, sides), shade ? hairShMat : hairMat);
  m.geometry.translate(0, len / 2, 0);
  m.castShadow = true;
  return m;
}

const rnd = (k) => {
  const x = Math.sin(k * 91.7) * 43758.5453;
  return x - Math.floor(x);
};

// Anime mouth + nose tick only (NO eyebrows; 3D six-eyes & shades sit above on the head)
function faceTex(mouth) {
  return canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = '#151515';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // Small anime nose tick matching aw-style/chars.js proportions
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(126, 152);
    g.lineTo(131, 158);
    g.stroke();

    g.lineWidth = 6.5;
    if (mouth === 'smirk') {
      g.beginPath();
      g.moveTo(108, 188);
      g.quadraticCurveTo(136, 194, 156, 176);
      g.stroke();
    } else if (mouth === 'grin') {
      g.fillStyle = '#5a1414';
      g.beginPath();
      g.moveTo(100, 174);
      g.lineTo(156, 174);
      g.quadraticCurveTo(152, 206, 128, 208);
      g.quadraticCurveTo(104, 206, 100, 174);
      g.fill();
      g.fillStyle = '#fff';
      g.fillRect(104, 174, 48, 8);
    } else if (mouth === 'shout') {
      g.fillStyle = '#4a1014';
      g.beginPath();
      g.ellipse(128, 188, 22, 16, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff';
      g.fillRect(112, 174, 32, 6);
    } else if (mouth === 'flat') {
      g.beginPath();
      g.moveTo(110, 188);
      g.lineTo(146, 188);
      g.stroke();
    } else if (mouth === 'defeated') {
      g.beginPath();
      g.moveTo(108, 194);
      g.quadraticCurveTo(128, 184, 148, 195);
      g.stroke();
      // Comic anime sweat drop on temple
      g.fillStyle = '#8AD8FF';
      g.beginPath();
      g.moveTo(212, 54);
      g.quadraticCurveTo(226, 82, 212, 88);
      g.quadraticCurveTo(198, 82, 212, 54);
      g.fill();
    } else if (mouth === 'o') {
      g.fillStyle = '#5a1414';
      g.beginPath();
      g.ellipse(128, 188, 11, 14, 0, 0, Math.PI * 2);
      g.fill();
    }
  });
}

// Iris textures (same Six-Eyes craft as gojo2.js)
const irisBase = canvasTex(256, 256, (g) => {
  const c = 128;
  const rg = g.createRadialGradient(c, c, 2, c, c, 124);
  rg.addColorStop(0, '#FFFFFF');
  rg.addColorStop(0.14, '#D8FBFF');
  rg.addColorStop(0.38, '#46D8FF');
  rg.addColorStop(0.7, '#1A7FEA');
  rg.addColorStop(0.92, '#0B3A9E');
  rg.addColorStop(1, '#061A55');
  g.fillStyle = rg;
  g.beginPath();
  g.arc(c, c, 124, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(6,26,85,0.9)';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(c, c, 120, 0, Math.PI * 2);
  g.stroke();
});

const irisStreak = canvasTex(256, 256, (g) => {
  const c = 128;
  g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const r0 = 22 + (i % 3) * 6;
    const r1 = 70 + ((i * 37) % 40);
    g.strokeStyle = `rgba(255,255,255,${0.25 + (0.35 * ((i * 13) % 5)) / 5})`;
    g.lineWidth = 2 + (i % 2);
    g.beginPath();
    g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
    g.lineTo(c + Math.cos(a + 0.08) * r1, c + Math.sin(a + 0.08) * r1);
    g.stroke();
  }
});

const irisSpark = canvasTex(128, 128, (g) => {
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = '#fff';
  g.beginPath();
  g.ellipse(84, 40, 18, 12, -0.5, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(42, 90, 7, 0, Math.PI * 2);
  g.fill();
});

const softTex = canvasTex(128, 128, (g) => {
  const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, 'rgba(255,255,255,1)');
  rg.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 128, 128);
});

const streakTex = canvasTex(512, 64, (g) => {
  const lg = g.createLinearGradient(0, 0, 512, 0);
  lg.addColorStop(0, 'rgba(120,220,255,0)');
  lg.addColorStop(0.5, 'rgba(235,252,255,1)');
  lg.addColorStop(1, 'rgba(120,220,255,0)');
  g.fillStyle = lg;
  g.fillRect(0, 29, 512, 6);
});

const addMat = (map, col, op = 1) =>
  new THREE.MeshBasicMaterial({
    map,
    color: col,
    transparent: true,
    opacity: op,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

export function makeGojo() {
  const c = avatar({ shirt: UNI, pants: UNI, shoe: '#0B0D14' });
  c.baseScale = 1.15;
  c.root.scale.setScalar(c.baseScale);

  // High collar, coat skirt, and slim zipper fitted to anime.js torso (1.5 x 2.0 x 0.84)
  const collar = rbox(1.06, 0.34, 0.94, UNI, { radius: 0.08 });
  collar.position.set(0, 2.02, 0);
  c.torso.add(collar);

  const skirt = rbox(1.58, 0.96, 0.92, UNI, { radius: 0.14 });
  skirt.position.set(0, -0.15, 0);
  c.torso.add(skirt);

  const zip = rbox(0.05, 1.9, 0.02, '#3B4566');
  zip.position.set(0, 1.05, 0.43);
  zip.userData.ink = true;
  c.torso.add(zip);

  // Replace anime.js default printed face with eyebrow-free mouth/nose decal
  const face = c.head.children.find((m) => m.geometry && m.geometry.type === 'PlaneGeometry');
  const faces = {
    smirk: faceTex('smirk'),
    grin: faceTex('grin'),
    shout: faceTex('shout'),
    flat: faceTex('flat'),
    defeated: faceTex('defeated'),
    o: faceTex('o'),
  };
  c.setFace = (e) => {
    const key = e.replace(/^eyes/, '').toLowerCase();
    face.material.map = faces[key] || faces.smirk;
  };

  // Layered spiky white hair fitted to anime.js head (1.16 x 1.28 x 1.08 centered at y=0.78)
  const hairGrp = new THREE.Group();
  const cap = rbox(1.22, 0.36, 1.16, HAIR, { radius: 0.14 });
  cap.position.set(0, 1.32, -0.02);
  hairGrp.add(cap);

  const back = rbox(1.24, 0.9, 0.36, HAIR, { radius: 0.12 });
  back.position.set(0, 0.98, -0.46);
  hairGrp.add(back);

  // Side temple locks framing head cleanly
  for (const sx of [-1, 1]) {
    const temple = rbox(0.2, 0.66, 0.8, HAIR, { radius: 0.08 });
    temple.position.set(sx * 0.58, 1.04, -0.04);
    hairGrp.add(temple);
  }

  // Natural asymmetric anime bangs draping over forehead (z=0.56) above eyes
  [
    [-0.45, -0.34, 0.48, 0.18],
    [-0.21, -0.1, 0.34, 0.17],
    [0.04, 0.08, 0.41, 0.18],
    [0.25, 0.2, 0.32, 0.16],
    [0.46, 0.36, 0.48, 0.18],
  ].forEach(([x, rz, h, w]) => {
    const s = spike(h, w, false, 5);
    s.rotation.set(Math.PI - 0.12, 0, rz);
    s.position.set(x, 1.35, 0.55);
    hairGrp.add(s);
  });

  // Side locks
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const s = spike(0.62 - k * 0.12, 0.18, k === 1);
      s.rotation.set(Math.PI - 0.08 * k, 0, -sx * (0.24 + 0.14 * k));
      s.position.set(sx * 0.62, 1.24 - k * 0.06, 0.32 - k * 0.3);
      hairGrp.add(s);
    }
  }

  // Full dynamic crown spikes fanning organically upward and outward
  for (let i = 0; i < 18; i++) {
    const a = -1.4 + i * 0.165;
    const s = spike(0.68 + 0.32 * rnd(i + 11), 0.23, rnd(i + 5) > 0.7, 5);
    s.rotation.set(-0.42 - 0.45 * rnd(i), 0, -a * 0.78);
    s.position.set(Math.sin(a) * 0.44, 1.42, 0.16 - Math.abs(a) * 0.18);
    hairGrp.add(s);
  }

  // Upper side/back flare spikes so hair silhouette frames the face in close-ups
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const s = spike(0.65 - k * 0.1, 0.22, k === 2, 5);
      s.rotation.set(-0.2 - k * 0.2, 0, -sx * (0.85 + k * 0.25));
      s.position.set(sx * 0.48, 1.36 - k * 0.14, 0.12 - k * 0.22);
      hairGrp.add(s);
    }
  }

  // Nape spikes
  for (let i = 0; i < 5; i++) {
    const s = spike(0.48, 0.18, true);
    s.rotation.set(Math.PI - 0.55, 0, (i - 2) * 0.3);
    s.position.set((i - 2) * 0.22, 1.1, -0.6);
    hairGrp.add(s);
  }
  c.head.add(hairGrp);

  // Round shades (sits at y=0.74, z=0.59 in front of eyes)
  const shades = new THREE.Group();
  const lensMat = new THREE.MeshStandardMaterial({ color: '#06070C', roughness: 0.2, metalness: 0.5 });
  for (const sx of [-0.21, 0.21]) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 32), lensMat);
    l.rotation.x = Math.PI / 2;
    l.position.set(sx, 0, 0);
    shades.add(l);
    const glare = new THREE.Mesh(
      new THREE.PlaneGeometry(0.1, 0.042),
      new THREE.MeshBasicMaterial({ color: '#9FB3D9' }),
    );
    glare.position.set(sx + 0.06, 0.07, 0.02);
    glare.rotation.z = -0.5;
    shades.add(glare);
  }
  const bridge = rbox(0.1, 0.028, 0.028, '#1a1a1a');
  bridge.position.set(0, 0.04, 0);
  bridge.userData.ink = true;
  shades.add(bridge);
  for (const sx of [-1, 1]) {
    const arm = rbox(0.028, 0.028, 0.62, '#1a1a1a');
    arm.position.set(sx * 0.58, 0.04, -0.31);
    arm.userData.ink = true;
    shades.add(arm);
  }
  shades.position.set(0, 0.74, 0.59);
  c.head.add(shades);

  // Six-eyes: crisp sclera + shifting irisGroup (for cross-eyes) + white lashes + dark lid line + halo + glint
  const eyes = new THREE.Group();
  const baseMats = [];
  const streaks = [];
  const halos = [];
  const irisGroups = [];
  const lids = [];
  const halfLids = [];

  for (const sx of [-0.21, 0.21]) {
    const e = new THREE.Group();
    e.position.set(sx, 0.74, 0.553);
    eyes.add(e);

    const sclera = new THREE.Mesh(
      new THREE.CircleGeometry(0.145, 32),
      new THREE.MeshBasicMaterial({ color: '#F6F8FF' }),
    );
    sclera.scale.set(1.16, 0.94, 1);
    sclera.position.z = 0.001;
    e.add(sclera);

    const ig = new THREE.Group();
    ig.position.z = 0.006;
    e.add(ig);
    irisGroups.push({ g: ig, sx });

    const bm = new THREE.MeshBasicMaterial({ map: irisBase, transparent: true, depthWrite: false, toneMapped: false });
    baseMats.push(bm);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.122, 40), bm);
    iris.scale.y = 1.08;
    ig.add(iris);

    const st = new THREE.Mesh(
      new THREE.CircleGeometry(0.118, 40),
      addMat(irisStreak, new THREE.Color(1.3, 1.5, 1.7), 0.8),
    );
    st.scale.y = 1.08;
    st.position.z = 0.002;
    ig.add(st);
    streaks.push(st);

    const sp = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.24),
      new THREE.MeshBasicMaterial({
        map: irisSpark,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        color: new THREE.Color(1.6, 1.6, 1.6),
      }),
    );
    sp.position.z = 0.004;
    ig.add(sp);

    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.58),
      addMat(softTex, new THREE.Color('#3FC8FF'), 0.0),
    );
    halo.position.z = 0.012;
    ig.add(halo);
    halos.push(halo);

    // Skin-colored upper eyelid cover for half-lidded defeated look (toon-lit skin matching anime.js SKIN)
    const halfLid = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.16),
      new THREE.MeshToonMaterial({ color: '#F1C9A5', gradientMap: RAMP }),
    );
    halfLid.position.set(0, 0.142, 0.009);
    halfLid.receiveShadow = true;
    halfLid.visible = false;
    e.add(halfLid);
    halfLids.push(halfLid);

    // Crisp dark upper eyelash arc hugging the top rim of the sclera (NO eyebrows in Style B)
    const lid = new THREE.Mesh(
      new THREE.RingGeometry(0.13, 0.152, 28, 1, 0.25, Math.PI - 0.5),
      new THREE.MeshBasicMaterial({ color: '#15111c', side: THREE.DoubleSide }),
    );
    lid.scale.set(1.16, 0.94, 1);
    lid.position.set(0, 0, 0.01);
    lid.rotation.z = sx > 0 ? -0.04 : 0.04;
    lid.userData.ink = true;
    e.add(lid);
    lids.push({ m: lid, sx });
  }

  const streakMat = addMat(streakTex, new THREE.Color(1.25, 1.45, 1.75), 0);
  const glints = [-0.21, 0.21].map((sx) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.09), streakMat);
    p.position.set(sx, 0.74, 0.575);
    eyes.add(p);
    return p;
  });
  c.head.add(eyes);

  // mode: 'shades' | 'eyes'
  // glow: 0..1.5, glint: 0..1, t: shimmer time, shadesDrop: 0..1 slides shades down nose,
  // crossEyes: 0..1 crosses pupils inward toward nose, lidDrop: 0..1 lowers lids for defeated look
  c.mode = (m, { glow = 1, glint = 0, t = 0, shadesDrop = 0, crossEyes = 0, lidDrop = 0 } = {}) => {
    shades.visible = m === 'shades';
    eyes.visible = true;
    shades.position.y = 0.74 - 0.18 * shadesDrop;
    shades.rotation.x = 0.28 * shadesDrop;

    baseMats.forEach((bm) => bm.color.setScalar(0.8 + 0.4 * glow));
    streaks.forEach((s, i) => {
      s.rotation.z = t * (i ? -0.8 : 0.8);
      s.material.opacity = 0.3 + 0.45 * Math.min(1, glow);
    });
    halos.forEach((h) => (h.material.opacity = 0.14 * glow));
    streakMat.opacity = 0.65 * glint;
    glints.forEach((g) => (g.scale.x = 0.3 + 0.8 * glint));

    irisGroups.forEach(({ g, sx }) => {
      g.position.x = -Math.sign(sx) * 0.048 * crossEyes;
      g.position.y = -0.02 * crossEyes;
    });
    halfLids.forEach((hl) => {
      hl.visible = lidDrop > 0.05;
      hl.scale.y = Math.max(0.01, lidDrop);
      hl.position.y = 0.142 - 0.08 * lidDrop;
    });
    const lidFlat = Math.max(0.25, 1 - 1.5 * lidDrop);
    const lidSy = 0.94 * lidFlat;
    const lidBlend = Math.min(1, lidDrop * 2.2);
    const lidY = (0.142 - 0.16 * lidDrop - 0.141 * lidSy) * lidBlend;
    lids.forEach(({ m: l, sx }) => {
      l.scale.y = lidSy;
      l.position.y = lidY;
      l.rotation.z = (sx > 0 ? -0.04 : 0.04) * (1 - lidDrop);
    });
  };

  c.mode('shades');
  c.setFace('smirk');
  return c;
}

// ---------- Blue / Red / Purple Orbs ----------
const orbTex = canvasTex(256, 256, (g) => {
  const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  rg.addColorStop(0, 'rgba(255,255,255,1)');
  rg.addColorStop(0.25, 'rgba(255,255,255,0.9)');
  rg.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 256, 256);
});

const ringTex = canvasTex(256, 256, (g) => {
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 6;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.arc(128, 128, 60 + i * 10, i * 0.9, i * 0.9 + 1.8 + (i % 2));
    g.stroke();
  }
});

export function makeOrb(kind) {
  const col = {
    blue: new THREE.Color(0.18, 0.65, 2.1),
    red: new THREE.Color(2.2, 0.22, 0.18),
    purple: new THREE.Color(1.25, 0.28, 2.2),
  }[kind];
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 32, 16),
    new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.05), toneMapped: false }),
  );
  g.add(core);
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: orbTex,
      color: col,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  glow.scale.setScalar(2.0);
  g.add(glow);
  const ring = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: ringTex,
      color: col,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  ring.scale.setScalar(1.95);
  g.add(ring);

  const N = 40;
  const pos = new Float32Array(N * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: col,
      size: 0.12,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  g.add(pts);

  g.userData = { core, glow, ring, pts, kind };
  g.set = (s, t) => {
    g.visible = s > 0.001;
    g.scale.setScalar(Math.max(0.001, s));
    ring.material.rotation = t * (kind === 'red' ? -3 : 3);
    glow.scale.setScalar(2.0 * (1 + 0.06 * Math.sin(t * 20)));
    for (let i = 0; i < N; i++) {
      const ph = (t * 0.9 + rnd(i)) % 1;
      const a = rnd(i + 9) * 6.28 + t * (kind === 'red' ? 1 : -4);
      const r = kind === 'red' ? 0.6 + ph * 2.4 : 2.8 - ph * 2.3;
      const y = (rnd(i + 4) - 0.5) * 2 * (1 - ph * 0.6);
      pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
    }
    geo.attributes.position.needsUpdate = true;
  };
  g.set(0, 0);
  return g;
}

// ---------- Anime Mosquito ----------
export function makeMosquito() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Humped thorax
  const thorax = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 12),
    new THREE.MeshStandardMaterial({ color: '#2B2F3D', roughness: 0.5 }),
  );
  thorax.scale.set(0.85, 1.05, 1.15);
  thorax.position.set(0, 0.04, 0.02);
  body.add(thorax);

  // Curved banded mosquito abdomen (alternating charcoal & silver-gray segments)
  const segCols = ['#222530', '#96A0B8', '#222530', '#96A0B8', '#222530'];
  segCols.forEach((col, i) => {
    const t = i / (segCols.length - 1);
    const r = 0.135 * (1 - t * 0.42);
    const seg = new THREE.Mesh(
      new THREE.SphereGeometry(r, 12, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }),
    );
    seg.scale.set(0.88, 0.88, 1.25);
    seg.position.set(0, 0.01 - t * 0.14 - t * t * 0.06, -0.18 - i * 0.125);
    body.add(seg);
  });

  // Small head + glowing crimson eyes + V-antennae + long needle proboscis (+z)
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 14, 10),
    new THREE.MeshStandardMaterial({ color: '#1B1E28', roughness: 0.5 }),
  );
  head.position.set(0, 0.03, 0.22);
  body.add(head);

  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 0.2, 0.25), toneMapped: false });
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), eyeM);
    e.position.set(sx * 0.06, 0.055, 0.275);
    body.add(e);

    const ant = rbox(0.014, 0.2, 0.014, '#1B1E28');
    ant.position.set(sx * 0.06, 0.14, 0.31);
    ant.rotation.set(0.55, 0, -sx * 0.4);
    ant.userData.ink = true;
    body.add(ant);
  }

  // Long thin sharp proboscis pointing +z
  const needle = new THREE.Mesh(
    new THREE.ConeGeometry(0.022, 0.52, 8),
    new THREE.MeshStandardMaterial({ color: '#14161D', roughness: 0.35 }),
  );
  needle.rotation.x = Math.PI / 2;
  needle.position.set(0, -0.01, 0.54);
  needle.userData.ink = true;
  body.add(needle);

  // Two translucent veined wings angled upward-back
  const wingGeo = new THREE.SphereGeometry(0.24, 14, 8);
  wingGeo.scale(1.8, 0.05, 0.52);
  wingGeo.translate(0.38, 0, 0);
  const wingMat = new THREE.MeshBasicMaterial({
    color: '#DDF2FF',
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  const wings = [-1, 1].map((sx) => {
    const wg = new THREE.Group();
    wg.position.set(sx * 0.05, 0.15, 0.0);
    const w = new THREE.Mesh(wingGeo, wingMat);
    if (sx < 0) w.scale.x = -1;
    wg.add(w);
    // Thin leading-edge dark vein so wings stay readable against bright skin/walls
    const vein = rbox(0.68, 0.016, 0.022, '#2B3242');
    vein.position.set(sx * 0.34, 0.005, 0.09);
    vein.userData.ink = true;
    wg.add(vein);
    body.add(wg);
    return { g: wg, sx };
  });

  // 6 long jointed mosquito legs (femur arching up/out + tibia dropping down/back)
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const zOff = 0.06 - k * 0.11;
      const femur = rbox(0.018, 0.24, 0.018, '#1B1E28');
      femur.position.set(sx * 0.18, 0.04, zOff - k * 0.04);
      femur.rotation.set(-0.35 - k * 0.2, 0, -sx * 0.95);
      femur.userData.ink = true;
      body.add(femur);

      const tibia = rbox(0.016, 0.34, 0.016, '#1B1E28');
      tibia.position.set(sx * 0.31, -0.1, zOff - 0.08 - k * 0.09);
      tibia.rotation.set(0.35 + k * 0.15, 0, sx * 0.22);
      tibia.userData.ink = true;
      body.add(tibia);
    }
  }

  root.set = (t, scale = 0.75) => {
    root.visible = true;
    root.scale.setScalar(scale);
    const flap = Math.sin(t * 78) * 0.65 + 0.3;
    wings.forEach(({ g, sx }) => {
      g.rotation.z = sx * flap;
      g.rotation.y = sx * -0.35;
    });
  };
  return root;
}
