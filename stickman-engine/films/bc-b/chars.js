// Style B anime-cel Black Clover cast, armoured dungeon golem, and pose helpers for films/bc-b.
// All characters use avatar() and hair() from films/aw-wheel/anime.js and Style B big anime eyes (no eyebrows).
import { THREE, rbox, canvasTex, resetPose, lerp, clamp01 } from '../party-town/lib.js';
import { avatar, hair } from '../aw-wheel/anime.js';

const rb = (w, h, d, col, r) => rbox(w, h, d, col, { radius: r ?? Math.min(w, h, d) * 0.16 });

// ---------- Style B anime face helper (big anime eyes, NO eyebrows, cut eye shapes for anger) ----------
function ell(g, x, y, rx, ry, fill) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
}
function cut(g, pts) {
  g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill(); g.restore();
}
function stroke(g, w, f) {
  g.strokeStyle = '#151515'; g.lineWidth = w; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); f(); g.stroke();
}

function drawAnimeFaceNoBrows(expr, g, W, H, iris) {
  const cx = W / 2, ey = H * 0.44, dx = 92;
  const mad = expr === 'angry' || expr === 'shout' || expr === 'smug';
  for (const s of [-1, 1]) {
    const x = cx + s * dx;
    if (expr === 'blink') {
      stroke(g, 9, () => g.ellipse(x, ey + 10, 44, 22, 0, 0.1 * Math.PI, 0.9 * Math.PI));
      continue;
    }
    ell(g, x, ey, 44, 62, '#fff');
    if (expr === 'shock') {
      ell(g, x, ey, 14, 18, iris);
      ell(g, x, ey, 6, 8, '#111');
    } else {
      ell(g, x, ey + 6, 34, 52, iris);
      ell(g, x, ey + 10, 15, 24, '#16101a');
      ell(g, x + 10, ey - 8, 9, 11, '#fff');
      ell(g, x - 10, ey + 26, 4, 4, '#fff');
    }
    if (expr === 'smug') {
      cut(g, [[x - 60, ey - 80], [x + 60, ey - 80], [x + 60, ey - 8], [x - 60, ey - 8]]);
      g.save();
      g.beginPath(); g.ellipse(x, ey, 44, 62, 0, 0, Math.PI * 2); g.clip();
      stroke(g, 8, () => { g.moveTo(x - 44, ey - 8); g.lineTo(x + 44, ey - 8); });
      g.restore();
    } else if (mad) {
      // Anger via cut eye shape only (no brow stroke or overhanging line above the eye)
      cut(g, [[x - s * 60, ey - 80], [x + s * 60, ey - 80], [x + s * 60, ey - 30], [x - s * 60, ey + 2]]);
    } else {
      stroke(g, 10, () => g.ellipse(x, ey, 46, 64, 0, 1.12 * Math.PI, 1.88 * Math.PI));
    }
  }
  const my = H * 0.74;
  stroke(g, 4, () => { g.moveTo(cx - 4, H * 0.6); g.lineTo(cx + 6, H * 0.62); });
  if (expr === 'smile' || expr === 'blink') stroke(g, 6, () => g.arc(cx, my - 26, 30, 0.25 * Math.PI, 0.75 * Math.PI));
  else if (expr === 'grin') { g.beginPath(); g.moveTo(cx - 34, my - 10); g.quadraticCurveTo(cx, my + 50, cx + 34, my - 10); g.closePath(); g.fillStyle = '#2a1418'; g.fill(); }
  else if (expr === 'smug') stroke(g, 6, () => { g.moveTo(cx - 24, my); g.quadraticCurveTo(cx + 8, my + 4, cx + 28, my - 12); });
  else if (expr === 'shock') ell(g, cx, my, 14, 20, '#2a1418');
  else if (expr === 'shout') { ell(g, cx, my, 40, 26, '#2a1418'); g.fillStyle = '#fff'; g.fillRect(cx - 32, my - 24, 64, 9); }
  else stroke(g, 6, () => { g.moveTo(cx - 24, my); g.lineTo(cx + 24, my - 2); });
}

const animeFaceCache = new Map();
function makeAnimeFaceTex(expr, iris, fx = {}) {
  const key = JSON.stringify({ expr, iris, ...fx });
  if (animeFaceCache.has(key)) return animeFaceCache.get(key);
  const W = 576, H = 512;
  const tex = canvasTex(W, H, (g) => {
    if (fx.pale) {
      const pg = g.createLinearGradient(0, 0, 0, 210);
      pg.addColorStop(0, 'rgba(55, 84, 130, 0.55)');
      pg.addColorStop(1, 'rgba(55, 84, 130, 0)');
      g.fillStyle = pg;
      g.fillRect(0, 0, W, 220);
      g.strokeStyle = 'rgba(28, 44, 76, 0.45)';
      g.lineWidth = 5;
      for (let x = 70; x <= 506; x += 28) {
        g.beginPath();
        g.moveTo(x, 12);
        g.lineTo(x, 105 + ((x * 13) % 45));
        g.stroke();
      }
    }
    drawAnimeFaceNoBrows(expr, g, W, H, iris);

    if (fx.stubble) {
      g.fillStyle = 'rgba(26, 22, 24, 0.14)';
      g.beginPath();
      g.ellipse(W / 2, H * 0.87, 170, 58, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(28, 24, 28, 0.55)';
      g.lineWidth = 4;
      g.lineCap = 'round';
      for (let row = 0; row < 4; row++) {
        for (let col = -7; col <= 7; col++) {
          const x = W / 2 + col * 21 + (row % 2) * 10;
          const y = H * 0.79 + row * 18;
          if (y < H * 0.84 && Math.abs(x - W / 2) < 58) continue;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + (col * 0.2), y + 7);
          g.stroke();
        }
      }
    }

    if (fx.sweat) {
      g.fillStyle = '#8ED8FF';
      g.strokeStyle = '#1E3C5C';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(476, 64);
      g.quadraticCurveTo(510, 118, 476, 132);
      g.quadraticCurveTo(442, 118, 476, 64);
      g.fill();
      g.stroke();
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      g.ellipse(468, 108, 6, 10, -0.3, 0, Math.PI * 2);
      g.fill();
    }

    if (fx.wet) {
      g.fillStyle = 'rgba(110, 200, 255, 0.72)';
      for (const [dx, dy, len] of [[86, 86, 66], [126, 230, 52], [456, 82, 62], [486, 224, 54], [288, 62, 42]]) {
        g.fillRect(dx - 5, dy, 10, len);
        g.beginPath();
        g.arc(dx, dy + len + 5, 7, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
  animeFaceCache.set(key, tex);
  return tex;
}

function bindFaceMap(c, iris, map) {
  const face = c.head.children.find((m) => m.geometry && m.geometry.type === 'PlaneGeometry');
  c.setFace = (name) => {
    const spec = map[name] || { expr: name };
    const expr = typeof spec === 'string' ? spec : spec.expr;
    const fx = typeof spec === 'string' ? {} : (spec.fx || {});
    if (face) {
      face.material.map = makeAnimeFaceTex(expr, iris, fx);
      face.material.needsUpdate = true;
    }
  };
  c.setFace(Object.keys(map)[0] || 'smile');
}

// ---------- shared Black Bulls mantle/robe (sized to anime.js 1.5 x 2.0 x 0.84 torso) ----------
function addBullsRobe(c) {
  const back = rb(1.66, 1.42, 0.18, '#151518', 0.05);
  back.position.set(0, 1.24, -0.46);
  c.torso.add(back);

  const trim = rb(1.70, 0.12, 0.20, '#D4AF37', 0.03);
  trim.position.set(0, 0.56, -0.46);
  c.torso.add(trim);

  for (const sx of [-1, 1]) {
    const sh = rb(0.48, 0.84, 0.94, '#151518', 0.06);
    sh.position.set(sx * 0.54, 1.60, 0);
    c.torso.add(sh);

    const fTrim = rb(0.09, 0.86, 0.08, '#D4AF37', 0.02);
    fTrim.position.set(sx * 0.34, 1.60, 0.45);
    c.torso.add(fTrim);
  }

  const clasp = rb(0.32, 0.22, 0.12, '#D4AF37', 0.04);
  clasp.position.set(0, 1.72, 0.45);
  c.torso.add(clasp);

  const emblem = rb(0.14, 0.11, 0.05, '#151518', 0.02);
  emblem.position.set(0, 1.72, 0.50);
  c.torso.add(emblem);
}

// ---------- cast builders ----------
function adjustBangs(c, fn) {
  c.head.children.forEach((m) => {
    if (m.isMesh && !m.userData.ink && m.geometry?.type === 'ConeGeometry' && m.position.z > 0.45) {
      fn(m);
    }
  });
}

export function makeAsta() {
  const iris = '#3E8E4C';
  const c = avatar({ shirt: '#1E2436', pants: '#1A1D28', shoe: '#111218', short: true, iris });
  hair(c, '#C9C7BD', 'spiky');
  adjustBangs(c, (m) => { m.position.y = 1.40; m.position.z = 0.56; m.scale.set(1.0, 0.72, 1.0); });
  c.baseScale = 0.90;
  c.root.scale.setScalar(c.baseScale);

  // White V-collar
  const cv = rb(0.44, 0.44, 0.06, '#FBFAF5', 0.02);
  cv.rotation.z = Math.PI / 4;
  cv.position.set(0, 1.88, 0.42);
  c.torso.add(cv);

  addBullsRobe(c);

  // Black Bulls headband + gold emblem (sits cleanly on forehead with spiky tips overlapping top)
  const band = rb(1.20, 0.15, 1.12, '#1A1A1D', 0.04);
  band.position.set(0, 1.09, 0);
  c.head.add(band);

  const emb = rb(0.30, 0.12, 0.06, '#D4AF37', 0.03);
  emb.position.set(0, 1.09, 0.56);
  c.head.add(emb);
  const embMark = rb(0.14, 0.06, 0.04, '#1A1A1D', 0.01);
  embMark.position.set(0, 1.09, 0.59);
  c.head.add(embMark);

  // Signature upright Asta ash-blond ahoge spike
  const ahoge = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.82, 6),
    new THREE.MeshStandardMaterial({ color: '#C9C7BD', roughness: 0.7 })
  );
  ahoge.position.set(-0.04, 1.88, 0.08);
  ahoge.rotation.set(0.18, 0, 0.08);
  c.head.add(ahoge);

  // Toggleable yellow rubber gloves (attached to armL / armR)
  const gloveParts = [];
  for (const arm of [c.armL, c.armR]) {
    const sleeve = rb(0.56, 1.24, 0.56, '#F7D02C', 0.08);
    sleeve.position.set(0, -1.40, 0);
    arm.add(sleeve);
    const cuff = rb(0.64, 0.18, 0.64, '#EBC01E', 0.05);
    cuff.position.set(0, -0.82, 0);
    arm.add(cuff);
    gloveParts.push(sleeve, cuff);
  }
  c.setGloves = (on) => { gloveParts.forEach((p) => { p.visible = on; }); };
  c.setGloves(false);

  // Toilet scrub brush attached to right hand
  const brush = new THREE.Group();
  const grip = rb(0.18, 0.48, 0.18, '#347AB0', 0.04); grip.position.y = 0.08;
  const shaft = rb(0.10, 1.15, 0.10, '#F2EFE6', 0.03); shaft.position.y = -0.72;
  const collar = rb(0.22, 0.14, 0.22, '#347AB0', 0.04); collar.position.y = -1.32;
  const headB = rb(0.42, 0.48, 0.42, '#F4F1E6', 0.15); headB.position.y = -1.58;
  brush.add(grip, shaft, collar, headB);
  for (const sy of [-1.45, -1.58, -1.71]) {
    const ring = rb(0.45, 0.05, 0.45, '#7C8692', 0.02);
    ring.position.y = sy;
    brush.add(ring);
  }
  brush.position.set(0, -1.92, 0.35);
  brush.rotation.x = 1.45;
  c.armR.add(brush);
  c.brush = brush;
  c.brush.visible = false;

  bindFaceMap(c, iris, {
    grin: { expr: 'grin' },
    smile: { expr: 'smile' },
    talkA: { expr: 'grin' },
    talkO: { expr: 'smile' },
    shock: { expr: 'shock', fx: { sweat: true } },
    shout: { expr: 'shout', fx: { sweat: true } },
    dizzy: { expr: 'shock', fx: { sweat: true } },
    pale: { expr: 'shock', fx: { sweat: true, pale: true } },
    sad: { expr: 'flat', fx: { sweat: true, pale: true } },
    sadTalk: { expr: 'shout', fx: { sweat: true, pale: true } },
  });
  return c;
}

export function makeYami() {
  const iris = '#3A2824';
  const c = avatar({ shirt: '#22242A', pants: '#1C1E24', shoe: '#101216', short: true, iris });
  hair(c, '#1A1A1E', 'short');
  adjustBangs(c, (m) => { m.visible = false; }); // Yami's hair is slicked back, open forehead
  c.baseScale = 1.12;
  c.root.scale.setScalar(c.baseScale);

  addBullsRobe(c);

  // Pale cloth waist sash + knot tail
  const sash = rb(1.58, 0.28, 0.92, '#C9C2B2', 0.05);
  sash.position.set(0, 0.24, 0);
  c.torso.add(sash);
  const tail = rb(0.22, 0.64, 0.14, '#C9C2B2', 0.04);
  tail.position.set(-0.48, -0.14, 0.47);
  tail.rotation.z = -0.15;
  c.torso.add(tail);

  // Swept-back slick-back hairline ridge + back crest cones
  const slickTop = rb(1.26, 0.26, 0.96, '#1A1A1E', 0.10);
  slickTop.position.set(0, 1.44, 0.06);
  slickTop.rotation.x = -0.22;
  c.head.add(slickTop);
  for (const [x, rz] of [[-0.28, 0.22], [0, 0], [0.28, -0.22]]) {
    const sp = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.68, 6),
      new THREE.MeshStandardMaterial({ color: '#1A1A1E', roughness: 0.7 })
    );
    sp.position.set(x, 1.68, -0.22);
    sp.rotation.set(-0.92, 0, rz);
    c.head.add(sp);
  }

  // Katana attached to right hand
  const katana = new THREE.Group();
  const hilt = rb(0.09, 0.54, 0.09, '#22232A', 0.02); hilt.position.y = 0.06;
  const tsuba = rb(0.30, 0.07, 0.22, '#D4AF37', 0.02); tsuba.position.y = -0.22;
  const blade = rb(0.07, 2.50, 0.12, '#18181D', 0.01); blade.position.y = -1.50;
  const edge = rb(0.03, 2.46, 0.05, '#D8DDE6', 0.01); edge.position.set(0, -1.50, -0.06);
  katana.add(hilt, tsuba, blade, edge);
  katana.position.set(0, -1.86, 0.24);
  katana.rotation.set(-Math.PI / 2 + 0.28, 0, -0.15);
  c.armR.add(katana);
  c.katana = katana;
  c.katana.visible = false;

  // Open folded grey newspaper attached to left hand
  const npTex = canvasTex(256, 192, (g) => {
    g.fillStyle = '#C8CCD2'; g.fillRect(0, 0, 128, 192);
    g.fillStyle = '#B4B9C2'; g.fillRect(128, 0, 128, 192);
    g.fillStyle = '#8B919A'; g.fillRect(125, 0, 6, 192);
    g.fillStyle = '#222429'; g.fillRect(12, 14, 102, 16); g.fillRect(142, 14, 102, 16);
    g.fillStyle = '#6C727C'; g.fillRect(14, 42, 98, 56);
    for (let r = 0; r < 5; r++) {
      g.fillStyle = '#3C4048';
      g.fillRect(142, 42 + r * 14, 98, 7);
      g.fillRect(14, 108 + r * 14, 98, 7);
      g.fillRect(142, 108 + r * 14, 98, 7);
    }
  });
  const npMat = new THREE.MeshStandardMaterial({ map: npTex, roughness: 0.85, side: THREE.DoubleSide });
  const newspaper = new THREE.Group();
  const pageL = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.90, 0.04), npMat);
  pageL.position.set(0.36, 0, 0.08); pageL.rotation.y = 0.28;
  const pageR = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.90, 0.04), npMat);
  pageR.position.set(-0.36, 0, 0.08); pageR.rotation.y = -0.28;
  newspaper.add(pageL, pageR);
  newspaper.position.set(-0.18, -1.82, 0.38);
  newspaper.rotation.x = 0.3;
  c.armL.add(newspaper);
  c.newspaper = newspaper;
  c.newspaper.visible = false;

  bindFaceMap(c, iris, {
    calm: { expr: 'flat', fx: { stubble: true } },
    smug: { expr: 'smug', fx: { stubble: true } },
    angry: { expr: 'angry', fx: { stubble: true } },
    furious: { expr: 'angry', fx: { stubble: true } },
    shout: { expr: 'shout', fx: { stubble: true } },
    side: { expr: 'flat', fx: { stubble: true } },
  });
  return c;
}

export function makeNoelle() {
  const iris = '#9B6BD8';
  const c = avatar({ shirt: '#5C3A78', pants: '#4A2E62', shoe: '#1A1524', short: true, iris });
  hair(c, '#D5DBE5', 'long');
  adjustBangs(c, (m) => {
    const sx = m.position.x < 0 ? -1 : 1;
    m.position.x = sx * (Math.abs(m.position.x) + 0.12);
    m.position.y = 1.32;
    m.rotation.z = -sx * 0.35;
    m.scale.set(1.1, 0.78, 0.9);
  });
  c.baseScale = 0.92;
  c.root.scale.setScalar(c.baseScale);

  // Flared purple dress skirt
  const skirt = rb(1.66, 0.96, 0.96, '#5C3A78', 0.08);
  skirt.position.set(0, -0.12, 0);
  c.torso.add(skirt);

  addBullsRobe(c);

  // Silver twin high pigtails with purple hair ties and tapered anime tips
  for (const sx of [-1, 1]) {
    const tie = rb(0.24, 0.22, 0.24, '#3B2A54', 0.05);
    tie.position.set(sx * 0.68, 1.32, -0.06);
    c.head.add(tie);

    const upperTail = rb(0.38, 1.02, 0.36, '#E2E7F0', 0.12);
    upperTail.position.set(sx * 0.98, 0.86, 0.0);
    upperTail.rotation.z = sx * 0.34;
    c.head.add(upperTail);

    const lowerTail = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 1.35, 8),
      new THREE.MeshStandardMaterial({ color: '#C3CCD9', roughness: 0.7 })
    );
    lowerTail.position.set(sx * 1.24, -0.12, 0.02);
    lowerTail.rotation.z = Math.PI + sx * 0.12;
    c.head.add(lowerTail);
  }

  bindFaceMap(c, iris, {
    annoyed: { expr: 'smug' },
    determined: { expr: 'angry' },
    shout: { expr: 'shout' },
    shock: { expr: 'shock' },
    wet: { expr: 'angry', fx: { wet: true } },
    wide: { expr: 'shock', fx: { sweat: true } },
  });
  return c;
}

export function makeMagna() {
  const iris = '#6B3A1E';
  const c = avatar({ shirt: '#2A2A30', pants: '#222228', shoe: '#121318', short: true, iris });
  hair(c, '#E8C84A', 'short');
  adjustBangs(c, (m) => { m.visible = false; }); // pompadour sweeps upward, no downward bangs
  c.baseScale = 1.00;
  c.root.scale.setScalar(c.baseScale);

  addBullsRobe(c);

  // Tall blond pompadour prow
  const pompBase = rb(0.96, 0.48, 1.16, '#E8C84A', 0.14);
  pompBase.position.set(0, 1.54, 0.12);
  pompBase.rotation.x = -0.18;
  c.head.add(pompBase);

  const pompProw = rb(0.84, 0.42, 0.86, '#F8E27D', 0.14);
  pompProw.position.set(0, 1.72, 0.44);
  pompProw.rotation.x = -0.25;
  c.head.add(pompProw);

  // 3D orange-tinted sunglasses aligned to anime.js eyes (x = +-0.16, y = 0.74, z = 0.58)
  const shades = new THREE.Group();
  const lensMat = new THREE.MeshStandardMaterial({ color: '#FF9436', roughness: 0.25, transparent: true, opacity: 0.84 });
  for (const sx of [-0.175, 0.175]) {
    const frame = rb(0.32, 0.22, 0.06, '#141418', 0.03);
    frame.position.set(sx, 0, 0);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.15, 0.07), lensMat);
    lens.position.set(sx, 0, 0.005);
    shades.add(frame, lens);
  }
  const bridge = rb(0.14, 0.04, 0.05, '#141418', 0.01);
  bridge.position.set(0, 0.03, 0);
  shades.add(bridge);
  shades.position.set(0, 0.74, 0.58);
  c.head.add(shades);
  c.shades = shades;
  c.setShades = (dy = 0, rz = 0, vis = true) => {
    shades.visible = vis;
    shades.position.set(0, 0.74 + dy, 0.58 + Math.abs(dy) * 0.28);
    shades.rotation.z = rz;
  };

  bindFaceMap(c, iris, {
    smug: { expr: 'smug' },
    shout: { expr: 'shout' },
    shock: { expr: 'shock', fx: { sweat: true } },
    wide: { expr: 'shock', fx: { sweat: true } },
    angry: { expr: 'angry' },
  });
  return c;
}

export function makeBull(idx) {
  const isOne = idx === 1;
  const iris = isOne ? '#5A3A28' : '#3E5C76';
  const c = avatar({
    shirt: isOne ? '#6A4A3A' : '#3A5A6A',
    pants: '#22242C',
    shoe: '#121318',
    short: true,
    iris,
  });
  hair(c, isOne ? '#5E3C24' : '#3A2418', isOne ? 'short' : 'spiky');
  c.baseScale = isOne ? 0.98 : 1.04;
  c.root.scale.setScalar(c.baseScale);
  addBullsRobe(c);

  bindFaceMap(c, iris, {
    worried: { expr: 'shock', fx: { sweat: true } },
    clench: { expr: 'angry' },
    shock: { expr: 'shock', fx: { sweat: true } },
    frown: { expr: 'flat' },
  });
  return c;
}

// ---------- Armoured Style-B Dungeon Golem (sphere shells, plated armour, HDR eyes, pre-split) ----------
const _Y = new THREE.Vector3(0, 1, 0);
function segLimb(a, b, r0, r1, col) {
  const d = new THREE.Vector3().subVectors(b, a);
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r1, r0, d.length(), 14),
    new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })
  );
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(_Y, d.normalize());
  m.castShadow = true;
  return m;
}
function shell(r, col, x, y, z, sx = 1, sy = 1, sz = 1, parent) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(r, 28, 20),
    new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })
  );
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  parent.add(m);
  return m;
}

export function makeArmouredGolem() {
  const golem = new THREE.Group();
  const gLowerPivot = new THREE.Group(); gLowerPivot.position.set(0, 3.5, 0);
  const gLower = new THREE.Group(); gLower.position.set(0, -3.5, 0); gLowerPivot.add(gLower);
  const gUpperPivot = new THREE.Group(); gUpperPivot.position.set(0, 10.5, 0);
  const gUpper = new THREE.Group(); gUpper.position.set(0, -10.5, 0); gUpperPivot.add(gUpper);
  golem.add(gLowerPivot, gUpperPivot);

  const SHELL = '#383C46', PLATE = '#5B606E', MOSS = '#3E782E', SPIKE = '#D9D2E6';
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // Lower half: armoured clawed feet, jointed boulder legs, plated pelvis, lower torso, left forearm
  for (const sx of [-1, 1]) {
    const hip = V(sx * 2.5, 6.4, 0), knee = V(sx * 2.8, 3.6, 0.5), foot = V(sx * 2.6, 0.7, 0.2);
    gLower.add(segLimb(hip, knee, 1.35, 1.15, SHELL), segLimb(knee, foot, 1.15, 1.45, PLATE));
    shell(1.3, PLATE, knee.x, knee.y, knee.z, 1.0, 0.9, 1.0, gLower);
    shell(1.6, SHELL, foot.x, 0.85, 0.5, 1.1, 0.65, 1.45, gLower);
    for (const dx of [-0.6, 0.6]) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.1, 8), new THREE.MeshStandardMaterial({ color: SPIKE, roughness: 0.4 }));
      sp.position.set(foot.x + dx, 0.65, 2.1); sp.rotation.x = Math.PI / 2 - 0.15; gLower.add(sp);
    }
  }
  shell(3.6, SHELL, 0, 6.8, 0, 1.25, 0.72, 0.85, gLower);
  shell(4.2, PLATE, -0.4, 8.6, 0, 1.15, 0.62, 0.82, gLower);
  // Left forearm (stays with lower half on diagonal split)
  const lElb = V(-5.9, 9.2, 0.2), lHand = V(-6.4, 5.2, 0.9);
  gLower.add(segLimb(lElb, lHand, 1.25, 1.45, PLATE));
  shell(1.65, SHELL, lHand.x, lHand.y, lHand.z, 1.0, 1.05, 1.05, gLower);
  for (const dz of [-0.7, 0, 0.7]) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.0, 8), new THREE.MeshStandardMaterial({ color: SPIKE, roughness: 0.4 }));
    sp.position.set(lHand.x - 0.6, lHand.y - 1.5, lHand.z + dz); sp.rotation.x = Math.PI; gLower.add(sp);
  }

  // Upper half: plated carapace torso, shoulder domes with spikes, right arm, armoured head, glowing HDR eyes
  shell(4.6, SHELL, 0.2, 11.4, 0, 1.15, 0.78, 0.84, gUpper);
  for (let i = 0; i < 4; i++) {
    const bp = new THREE.Mesh(
      new THREE.SphereGeometry(4.5, 24, 8, 0, Math.PI * 2, 0, 0.52),
      new THREE.MeshStandardMaterial({ color: i % 2 ? PLATE : SHELL, roughness: 0.45 })
    );
    bp.scale.set(1.06 - i * 0.07, 0.42, 0.58);
    bp.position.set(0, 13.5 - i * 0.6, -1.6 + i * 0.9);
    bp.rotation.x = -0.35 + i * 0.14;
    gUpper.add(bp);
  }
  for (const sx of [-1, 1]) {
    shell(2.1, PLATE, sx * 5.2, 12.6, 0, 1.15, 0.95, 1.05, gUpper);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 8), new THREE.MeshStandardMaterial({ color: SPIKE, roughness: 0.4 }));
    sp.position.set(sx * 6.5, 14.3, 0); sp.rotation.z = -sx * 0.65; gUpper.add(sp);
  }
  // Right arm (stays with upper half)
  const rSh = V(5.4, 12.2, 0), rElb = V(6.0, 9.2, 0.2), rHand = V(6.4, 5.4, 0.9);
  gUpper.add(segLimb(rSh, rElb, 1.3, 1.2, SHELL), segLimb(rElb, rHand, 1.25, 1.45, PLATE));
  shell(1.3, PLATE, rElb.x, rElb.y, rElb.z, 1, 1, 1, gUpper);
  shell(1.65, SHELL, rHand.x, rHand.y, rHand.z, 1.0, 1.05, 1.05, gUpper);

  // Head + brow carapace + horns + moss patches + HDR eyes + point light
  shell(2.5, SHELL, 0, 15.0, 0.3, 1.12, 0.92, 1.05, gUpper);
  const crown = rb(4.4, 1.1, 3.8, PLATE, 0.4); crown.position.set(0, 16.5, 0.3); gUpper.add(crown);
  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.4, 8), new THREE.MeshStandardMaterial({ color: SPIKE, roughness: 0.4 }));
    horn.position.set(sx * 1.9, 17.2, 0.6); horn.rotation.set(0.35, 0, -sx * 0.42); gUpper.add(horn);
  }
  for (const [mx, my, mz, r] of [[-4.8, 14.2, 0.4, 1.1], [4.9, 14.1, -0.3, 1.0], [-0.6, 17.3, -0.2, 1.2], [2.1, 11.4, 3.1, 1.0]]) {
    shell(r, MOSS, mx, my, mz, 1.25, 0.65, 1.0, gUpper);
  }
  const gEyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FF5A1E').multiplyScalar(2.4), toneMapped: false });
  const golemEyes = [-1.05, 1.05].map((ex) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.50, 14, 10), gEyeMat);
    e.scale.set(1.3, 0.72, 0.7);
    e.position.set(ex, 15.2, 2.65);
    e.rotation.z = ex < 0 ? -0.18 : 0.18;
    gUpper.add(e);
    return e;
  });
  const glow = new THREE.PointLight('#FF5A1E', 90, 24, 1.5);
  glow.position.set(0, 15.0, 5.2);
  gUpper.add(glow);

  // Diagonal cut caps revealed during split
  const gCutLower = rb(9.4, 0.45, 5.8, '#18141E', 0.08);
  gCutLower.position.set(-0.2, 9.5, 0); gCutLower.rotation.z = -0.46; gCutLower.visible = false; gLower.add(gCutLower);
  const gCutUpper = rb(9.4, 0.45, 5.8, '#18141E', 0.08);
  gCutUpper.position.set(0.2, 9.7, 0); gCutUpper.rotation.z = -0.46; gCutUpper.visible = false; gUpper.add(gCutUpper);

  const gCutFlash = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.55, 0.55),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#B878FF').multiplyScalar(2.4), toneMapped: false })
  );
  gCutFlash.position.set(0, 9.6, 3.3); gCutFlash.rotation.z = -0.46; gCutFlash.visible = false; golem.add(gCutFlash);

  const gDust = Array.from({ length: 16 }, () => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#C8BCAE', transparent: true, opacity: 0.75, roughness: 0.9 })
    );
    m.visible = false; golem.add(m); return m;
  });

  return { golem, gLowerPivot, gUpperPivot, golemEyes, gCutLower, gCutUpper, gCutFlash, gDust };
}

// ---------- pose helpers (pure functions of time) ----------
export function resetChar(c, face) {
  resetPose(c);
  c.root.visible = true;
  c.root.scale.setScalar(c.baseScale ?? 1);
  c.root.position.set(0, -200, 0);
  if (c.katana) c.katana.visible = false;
  if (c.newspaper) c.newspaper.visible = false;
  if (c.brush) c.brush.visible = false;
  if (c.setGloves) c.setGloves(false);
  if (c.setShades) c.setShades(0, 0, true);
  if (face) c.setFace(face);
}

export function walkCycle(c, ph, amp = 0.65) {
  const a = Math.sin(ph) * amp;
  c.legL.rotation.x = a;
  c.legR.rotation.x = -a;
  c.armL.rotation.x = -a * 0.9;
  c.armR.rotation.x = a * 0.9;
  c.pelvis.position.y = 2 + 0.18 * Math.abs(Math.cos(ph));
}

export function runCycle(c, ph) {
  const a = Math.sin(ph) * 0.95;
  c.legL.rotation.x = a;
  c.legR.rotation.x = -a;
  c.armL.rotation.x = -a * 1.1;
  c.armR.rotation.x = a * 1.1;
  c.torso.rotation.x = 0.22;
  c.pelvis.position.y = 2 + 0.30 * Math.abs(Math.cos(ph));
}

export function stompQueue(c, t, seed = 0) {
  const b = Math.abs(Math.sin(t * 7.5 + seed));
  c.pelvis.position.y = 2 + b * 0.16;
  c.torso.rotation.z = Math.sin(t * 4.5 + seed) * 0.07;
  c.legL.rotation.z = -0.14;
  c.legR.rotation.z = 0.14;
  c.armL.rotation.x = -0.5; c.armL.rotation.z = -0.35;
  c.armR.rotation.x = -0.5; c.armR.rotation.z = 0.35;
}

export function jawdropPose(c) {
  c.armL.rotation.set(-0.45, 0, 0.55);
  c.armR.rotation.set(-0.45, 0, -0.55);
  c.torso.rotation.x = -0.08;
  c.head.rotation.x = -0.16;
}

export function castPose(c, k) {
  const s = clamp01(k);
  c.armL.rotation.x = lerp(0, -1.45, s);
  c.armR.rotation.x = lerp(0, -1.45, s);
  c.armL.rotation.z = lerp(0.06, -0.15, s);
  c.armR.rotation.z = lerp(-0.06, 0.15, s);
  c.torso.rotation.x = 0.12 * s;
}

export function oneHandSlash(c, dt, holdNewspaper = false) {
  if (dt < 0) {
    c.armR.rotation.set(-0.25, 0, -0.25);
  } else if (dt < 0.18) {
    const u = clamp01(dt / 0.18);
    c.armR.rotation.set(lerp(-0.25, -2.25, u), 0, lerp(-0.25, 0.55, u));
    c.torso.rotation.y = lerp(0, 0.25, u);
  } else if (dt < 0.40) {
    const u = clamp01((dt - 0.18) / 0.22);
    const e = 1 - Math.pow(1 - u, 3);
    c.armR.rotation.set(lerp(-2.25, -0.75, e), 0, lerp(0.55, -0.82, e));
    c.torso.rotation.y = lerp(0.25, -0.28, e);
  } else {
    c.armR.rotation.set(-0.75, 0, -0.82);
    c.torso.rotation.y = -0.28;
  }
  if (holdNewspaper) {
    c.armL.rotation.set(-1.15, 0.2, 0.12);
  }
}

export function readPaperPose(c, t = 0) {
  c.armL.rotation.set(-1.05, 0.25, 0.08);
  c.armR.rotation.set(-0.95, -0.20, -0.05);
  c.head.rotation.x = 0.18 + 0.03 * Math.sin(t * 2.2);
}

export function armsCrossedPose(c) {
  c.armL.rotation.set(-0.95, 0, -0.65);
  c.armR.rotation.set(-0.95, 0, 0.65);
}

export function scrubPose(c, t) {
  // Forward crouch cleanly above the floor, brush scrubbing inside the toilet bowl
  c.pelvis.position.y = 1.50;
  c.legL.rotation.x = 0.62;
  c.legR.rotation.x = 0.62;
  c.torso.rotation.x = 0.32;
  c.head.rotation.x = -0.18;
  const s = Math.sin(t * 20);
  c.armR.rotation.x = -1.72 + 0.24 * s;
  c.armR.rotation.z = -0.10 + 0.16 * Math.cos(t * 20);
  c.armL.rotation.x = -0.78;
}
