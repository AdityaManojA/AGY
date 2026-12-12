// Roblox-block Black Clover cast and pose/prop helpers for bc-roblox.
// Uses avatar / rbox / canvasTex from ../party-town/lib.js, built in the same style as aw-blindfold/gojo.js.
import { THREE, rbox, avatar, canvasTex, resetPose, lerp, clamp01 } from '../party-town/lib.js';

// ---------- custom Roblox face decal generator ----------
const faceTexCache = new Map();
export function makeFaceTex(spec = {}) {
  const key = JSON.stringify(spec);
  if (faceTexCache.has(key)) return faceTexCache.get(key);
  const {
    eyes = 'dot',
    brows = 'flat',
    mouth = 'line',
    stubble = false,
    wet = false,
    sweat = false,
    pale = false,
  } = spec;

  const t = canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);

    if (pale) {
      const pg = g.createLinearGradient(0, 0, 0, 150);
      pg.addColorStop(0, 'rgba(65, 92, 130, 0.55)');
      pg.addColorStop(1, 'rgba(65, 92, 130, 0)');
      g.fillStyle = pg;
      g.fillRect(0, 0, 256, 160);
    }

    if (stubble) {
      g.fillStyle = 'rgba(28, 22, 20, 0.20)';
      g.fillRect(28, 164, 200, 82);
      g.fillStyle = 'rgba(20, 16, 15, 0.52)';
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 14; c++) {
          const x = 36 + c * 14 + (r % 2) * 7;
          const y = 172 + r * 14;
          if (y < 208 && Math.abs(x - 128) < 48) continue; // keep mouth clear
          g.fillRect(x, y, 4, 4);
        }
      }
    }

    const ex = [80, 176], ey = 114;

    // eyes
    if (eyes === 'shock') {
      ex.forEach((x) => {
        g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 8;
        g.beginPath(); g.arc(x, ey, 26, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#111'; g.beginPath(); g.arc(x, ey, 7, 0, Math.PI * 2); g.fill();
      });
    } else if (eyes === 'wide') {
      ex.forEach((x) => {
        g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 7;
        g.beginPath(); g.ellipse(x, ey, 22, 26, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#111'; g.beginPath(); g.arc(x, ey + 2, 11, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 4, ey - 4, 4, 0, Math.PI * 2); g.fill();
      });
    } else if (eyes === 'squint') {
      g.strokeStyle = '#111'; g.lineWidth = 10; g.lineCap = 'round';
      ex.forEach((x, i) => {
        const s = i === 0 ? 1 : -1;
        g.beginPath();
        g.moveTo(x - 18 * s, ey - 10);
        g.lineTo(x + 14 * s, ey);
        g.lineTo(x - 18 * s, ey + 10);
        g.stroke();
      });
    } else if (eyes === 'smug') {
      ex.forEach((x) => {
        g.fillStyle = '#111';
        g.beginPath(); g.ellipse(x, ey + 4, 18, 14, 0, 0, Math.PI); g.fill();
        g.strokeStyle = '#111'; g.lineWidth = 9; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - 22, ey + 2); g.lineTo(x + 22, ey + 2); g.stroke();
      });
    } else if (eyes === 'angry' || eyes === 'furious') {
      ex.forEach((x, i) => {
        const s = i === 0 ? 1 : -1;
        g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 7;
        g.beginPath(); g.arc(x, ey + 4, 18, 0, Math.PI); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#111'; g.beginPath(); g.arc(x, ey + 8, 7, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#111'; g.lineWidth = 9; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - 24 * s, ey - 6); g.lineTo(x + 22 * s, ey + 6); g.stroke();
      });
    } else if (eyes === 'sad') {
      ex.forEach((x, i) => {
        const s = i === 0 ? 1 : -1;
        g.fillStyle = '#111';
        g.beginPath(); g.ellipse(x, ey + 6, 15, 18, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#111'; g.lineWidth = 8; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - 22 * s, ey + 2); g.lineTo(x + 22 * s, ey - 8); g.stroke();
      });
    } else if (eyes === 'dizzy') {
      g.strokeStyle = '#111'; g.lineWidth = 6;
      ex.forEach((x) => {
        g.beginPath();
        for (let a = 0; a < Math.PI * 6; a += 0.25) {
          const r = 2 + a * 1.15;
          const px = x + Math.cos(a) * r, py = ey + Math.sin(a) * r;
          if (a === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.stroke();
      });
    } else if (eyes === 'side') {
      ex.forEach((x) => {
        g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 7;
        g.beginPath(); g.ellipse(x, ey, 19, 17, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#111'; g.beginPath(); g.arc(x + 8, ey, 8, 0, Math.PI * 2); g.fill();
      });
    } else if (eyes === 'blink') {
      g.strokeStyle = '#111'; g.lineWidth = 9; g.lineCap = 'round';
      ex.forEach((x) => { g.beginPath(); g.moveTo(x - 18, ey); g.lineTo(x + 18, ey); g.stroke(); });
    } else {
      // dot / calm
      ex.forEach((x) => {
        g.fillStyle = '#111';
        g.beginPath(); g.ellipse(x, ey, 16, 22, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff';
        g.beginPath(); g.arc(x + 5, ey - 8, 5, 0, Math.PI * 2); g.fill();
      });
    }

    // brows
    g.strokeStyle = '#111'; g.lineWidth = 10; g.lineCap = 'round';
    if (brows === 'angry') {
      [[ex[0], 1], [ex[1], -1]].forEach(([x, s]) => {
        g.beginPath(); g.moveTo(x - 24 * s, 66); g.lineTo(x + 22 * s, 84); g.stroke();
      });
    } else if (brows === 'furious') {
      g.lineWidth = 12;
      [[ex[0], 1], [ex[1], -1]].forEach(([x, s]) => {
        g.beginPath(); g.moveTo(x - 26 * s, 62); g.lineTo(x + 24 * s, 90); g.stroke();
      });
    } else if (brows === 'worried' || brows === 'sad') {
      [[ex[0], 1], [ex[1], -1]].forEach(([x, s]) => {
        g.beginPath(); g.moveTo(x - 22 * s, 84); g.lineTo(x + 20 * s, 68); g.stroke();
      });
    } else if (brows === 'raised') {
      ex.forEach((x) => {
        g.beginPath(); g.arc(x, 76, 24, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
      });
    } else if (brows === 'oneup') {
      g.beginPath(); g.moveTo(ex[0] - 20, 74); g.lineTo(ex[0] + 20, 78); g.stroke();
      g.beginPath(); g.arc(ex[1], 74, 22, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    } else {
      ex.forEach((x) => { g.beginPath(); g.moveTo(x - 20, 74); g.lineTo(x + 20, 74); g.stroke(); });
    }

    // mouth
    g.strokeStyle = '#111'; g.lineWidth = 8; g.lineCap = 'round';
    if (mouth === 'smile') {
      g.beginPath(); g.arc(128, 152, 32, 0.18 * Math.PI, 0.82 * Math.PI); g.stroke();
    } else if (mouth === 'smirk') {
      g.beginPath(); g.moveTo(100, 184); g.quadraticCurveTo(136, 194, 162, 170); g.stroke();
    } else if (mouth === 'frown') {
      g.beginPath(); g.arc(128, 206, 30, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke();
    } else if (mouth === 'o' || mouth === 'talkO') {
      g.fillStyle = '#5c1218'; g.strokeStyle = '#111'; g.lineWidth = 6;
      g.beginPath(); g.ellipse(128, 186, mouth === 'talkO' ? 18 : 15, mouth === 'talkO' ? 22 : 19, 0, 0, Math.PI * 2);
      g.fill(); g.stroke();
    } else if (mouth === 'wobble') {
      g.beginPath(); g.moveTo(94, 186);
      for (let x = 94; x <= 162; x += 4) g.lineTo(x, 186 + Math.sin((x - 94) / 7) * 7);
      g.stroke();
    } else if (mouth === 'clench') {
      g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 6;
      g.fillRect(92, 172, 72, 22); g.strokeRect(92, 172, 72, 22);
      for (let x = 104; x < 164; x += 12) { g.beginPath(); g.moveTo(x, 172); g.lineTo(x, 194); g.stroke(); }
    } else if (mouth === 'grin' || mouth === 'shout' || mouth === 'talkA') {
      const top = mouth === 'shout' ? 156 : 164;
      const bot = mouth === 'shout' ? 222 : (mouth === 'talkA' ? 208 : 202);
      const hw = mouth === 'shout' ? 46 : (mouth === 'talkA' ? 32 : 40);
      g.fillStyle = '#6b1414';
      g.beginPath();
      g.moveTo(128 - hw, top); g.lineTo(128 + hw, top);
      g.quadraticCurveTo(128 + hw, bot, 128, bot);
      g.quadraticCurveTo(128 - hw, bot, 128 - hw, top);
      g.closePath(); g.fill();
      g.fillStyle = '#fff'; g.fillRect(128 - hw + 4, top, hw * 2 - 8, 12);
      g.fillStyle = '#e07a8a'; g.beginPath(); g.ellipse(128, bot - 10, hw * 0.45, 9, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#111'; g.lineWidth = 5; g.stroke();
    } else {
      // line
      g.beginPath(); g.moveTo(104, 184); g.lineTo(152, 184); g.stroke();
    }

    if (sweat) {
      g.fillStyle = '#8CD8FF'; g.strokeStyle = '#224466'; g.lineWidth = 3;
      g.beginPath();
      g.moveTo(212, 46); g.quadraticCurveTo(234, 84, 212, 92); g.quadraticCurveTo(190, 84, 212, 46);
      g.fill(); g.stroke();
    }

    if (wet) {
      g.fillStyle = 'rgba(110, 200, 255, 0.72)';
      for (const [dx, dy, h] of [[42, 62, 54], [64, 134, 38], [194, 58, 48], [212, 128, 44], [128, 44, 28]]) {
        g.fillRect(dx - 4, dy, 8, h);
        g.beginPath(); g.arc(dx, dy + h + 4, 6, 0, Math.PI * 2); g.fill();
      }
    }
  });
  faceTexCache.set(key, t);
  return t;
}

function attachFaces(c, map) {
  const face = c.head.children.find((m) => m.geometry && m.geometry.type === 'PlaneGeometry');
  c.setFace = (name) => {
    const tex = map[name] || map.calm || Object.values(map)[0];
    if (face && tex) {
      face.material.map = tex;
      face.material.needsUpdate = true;
    }
  };
  c.setFace(Object.keys(map)[0]);
}

// ---------- shared outfit pieces ----------
function addBullsRobe(c) {
  // Short black mantle over shoulders, gold trim, gold bull-skull chest clasp
  const back = rbox(2.18, 1.48, 0.22, '#151518', { knit: true, radius: 0.06 });
  back.position.set(0, 1.26, -0.56);
  c.torso.add(back);

  const trim = rbox(2.22, 0.14, 0.24, '#d4af37', { radius: 0.03 });
  trim.position.set(0, 0.56, -0.56);
  c.torso.add(trim);

  for (const sx of [-1, 1]) {
    const sh = rbox(0.66, 0.92, 1.12, '#151518', { knit: true, radius: 0.06 });
    sh.position.set(sx * 0.74, 1.60, 0);
    c.torso.add(sh);

    const fTrim = rbox(0.11, 0.94, 0.08, '#d4af37', { radius: 0.02 });
    fTrim.position.set(sx * 0.43, 1.60, 0.54);
    c.torso.add(fTrim);
  }

  const clasp = rbox(0.36, 0.26, 0.14, '#d4af37', { radius: 0.05 });
  clasp.position.set(0, 1.72, 0.54);
  c.torso.add(clasp);

  const skullDot = rbox(0.16, 0.14, 0.06, '#151518', { radius: 0.02 });
  skullDot.position.set(0, 1.72, 0.60);
  c.torso.add(skullDot);
}

function hairSpike(len, w, col) {
  const m = new THREE.Mesh(
    new THREE.ConeGeometry(w, len, 4),
    new THREE.MeshStandardMaterial({ color: col, roughness: 0.65, flatShading: true })
  );
  m.geometry.translate(0, len / 2, 0);
  m.castShadow = true;
  return m;
}

// ---------- cast builders ----------
export function makeAsta() {
  const c = avatar({ shirt: '#1e2436', pants: '#1a1d28', shoe: '#101218', short: true });
  c.baseScale = 0.90;
  c.root.scale.setScalar(c.baseScale);

  // White V-collar
  const cv = rbox(0.54, 0.54, 0.06, '#fbfaf5', { radius: 0.02 });
  cv.rotation.z = Math.PI / 4;
  cv.position.set(0, 1.88, 0.50);
  c.torso.add(cv);

  addBullsRobe(c);

  // Black Bulls headband + gold emblem
  const band = rbox(1.06, 0.20, 1.06, '#1a1a1d', { radius: 0.03 });
  band.position.set(0, 0.94, 0);
  c.head.add(band);

  const emb = rbox(0.30, 0.17, 0.06, '#d4af37', { radius: 0.04 });
  emb.position.set(0, 0.94, 0.53);
  c.head.add(emb);
  const embMark = rbox(0.14, 0.09, 0.03, '#1a1a1d', { radius: 0.01 });
  embMark.position.set(0, 0.94, 0.56);
  c.head.add(embMark);

  // Ash-blond spiky hair (#c9c7bd / #9b988e) + tall iconic ahoge spike
  const ASH = '#c9c7bd', ASH_D = '#9b988e';
  const cap = rbox(1.08, 0.28, 1.08, ASH, { radius: 0.06 });
  cap.position.set(0, 1.12, -0.02);
  c.head.add(cap);

  const backHair = rbox(1.06, 0.66, 0.28, ASH_D, { radius: 0.05 });
  backHair.position.set(0, 0.78, -0.44);
  c.head.add(backHair);

  // Radiating crown spikes
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const sp = hairSpike(0.55 + (i % 3) * 0.14, 0.21, i % 2 === 0 ? ASH : ASH_D);
    sp.position.set(Math.cos(a) * 0.36, 1.14, Math.sin(a) * 0.36);
    sp.rotation.set(Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75);
    c.head.add(sp);
  }
  // Side flares (readable silhouette from front)
  for (const sx of [-1, 1]) {
    for (const [yOff, rz, len] of [[0.92, -sx * 1.15, 0.56], [0.70, -sx * 1.35, 0.48]]) {
      const sp = hairSpike(len, 0.18, ASH);
      sp.position.set(sx * 0.48, yOff, -0.04);
      sp.rotation.z = rz;
      c.head.add(sp);
    }
  }
  // Forehead spiky fringe over headband
  for (const [fx, rz, len] of [[-0.32, 0.25, 0.34], [0, 0, 0.36], [0.32, -0.25, 0.34]]) {
    const sp = hairSpike(len, 0.16, ASH);
    sp.position.set(fx, 1.06, 0.48);
    sp.rotation.set(Math.PI - 0.35, 0, rz);
    c.head.add(sp);
  }
  // Signature tall upright Asta strand
  const ahoge = hairSpike(0.86, 0.18, ASH);
  ahoge.position.set(-0.04, 1.18, 0.08);
  ahoge.rotation.set(0.18, 0, 0.08);
  c.head.add(ahoge);

  // Yellow rubber gloves (toggleable)
  const gloves = new THREE.Group();
  for (const arm of [c.armL, c.armR]) {
    const sleeve = rbox(1.06, 1.12, 1.06, '#f7d02c', { r: 0.4, radius: 0.08 });
    sleeve.position.set(0, -1.46, 0);
    arm.add(sleeve);
    const cuff = rbox(1.16, 0.22, 1.16, '#ebc01e', { r: 0.4, radius: 0.05 });
    cuff.position.set(0, -0.92, 0);
    arm.add(cuff);
  }
  c.gloves = gloves; // note: parts live inside armL/armR, toggled together
  const gloveParts = [];
  for (const arm of [c.armL, c.armR]) {
    gloveParts.push(arm.children[arm.children.length - 2], arm.children[arm.children.length - 1]);
  }
  c.setGloves = (on) => { gloveParts.forEach((p) => { p.visible = on; }); };
  c.setGloves(false);

  // Toilet scrub brush attached to right hand
  const brush = new THREE.Group();
  const grip = rbox(0.20, 0.56, 0.20, '#347ab0', { r: 0.4, radius: 0.05 });
  grip.position.y = 0.1;
  const shaft = rbox(0.12, 1.25, 0.12, '#f2efe6', { r: 0.5 });
  shaft.position.y = -0.78;
  const collar = rbox(0.24, 0.16, 0.24, '#347ab0', { r: 0.4 });
  collar.position.y = -1.42;
  const headB = rbox(0.46, 0.54, 0.46, '#f4f1e6', { r: 0.8, radius: 0.16 });
  headB.position.y = -1.70;
  for (const sy of [-1.56, -1.70, -1.84]) {
    const ring = rbox(0.49, 0.06, 0.49, '#7c8692', { radius: 0.02 });
    ring.position.y = sy;
    brush.add(ring);
  }
  brush.add(grip, shaft, collar, headB);
  brush.position.set(0, -2.05, 0.55);
  brush.rotation.x = 1.25;
  c.armR.add(brush);
  c.brush = brush;
  c.brush.visible = false;

  attachFaces(c, {
    grin: makeFaceTex({ eyes: 'dot', brows: 'raised', mouth: 'grin' }),
    smile: makeFaceTex({ eyes: 'dot', brows: 'flat', mouth: 'smile' }),
    talkA: makeFaceTex({ eyes: 'dot', brows: 'raised', mouth: 'talkA' }),
    talkO: makeFaceTex({ eyes: 'dot', brows: 'raised', mouth: 'talkO' }),
    shock: makeFaceTex({ eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true }),
    shout: makeFaceTex({ eyes: 'wide', brows: 'worried', mouth: 'shout', sweat: true }),
    dizzy: makeFaceTex({ eyes: 'dizzy', brows: 'worried', mouth: 'wobble' }),
    pale: makeFaceTex({ eyes: 'wide', brows: 'worried', mouth: 'wobble', sweat: true, pale: true }),
    sad: makeFaceTex({ eyes: 'sad', brows: 'sad', mouth: 'frown', sweat: true }),
    sadTalk: makeFaceTex({ eyes: 'sad', brows: 'worried', mouth: 'talkO', sweat: true }),
  });
  return c;
}

export function makeYami() {
  const c = avatar({ shirt: '#22242a', pants: '#1c1e24', shoe: '#0e0f14', short: true });
  c.baseScale = 1.12;
  c.root.scale.setScalar(c.baseScale);

  addBullsRobe(c);

  // Pale cloth waist sash + knot tail
  const sash = rbox(2.08, 0.34, 1.08, '#c9c2b2', { knit: true, radius: 0.05 });
  sash.position.set(0, 0.25, 0);
  c.torso.add(sash);
  const tail = rbox(0.26, 0.72, 0.16, '#c9c2b2', { knit: true, radius: 0.04 });
  tail.position.set(-0.62, -0.14, 0.56);
  tail.rotation.z = -0.15;
  c.torso.add(tail);

  // Yami slickback black hair (#1a1a1e)
  const HC = '#1a1a1e';
  const cap = rbox(1.06, 0.26, 1.08, HC, { radius: 0.06 });
  cap.position.set(0, 1.12, -0.02);
  c.head.add(cap);
  const back = rbox(1.06, 0.72, 0.30, HC, { radius: 0.05 });
  back.position.set(0, 0.76, -0.44);
  c.head.add(back);
  for (const sx of [-1, 1]) {
    const sb = rbox(0.14, 0.44, 0.62, HC, { radius: 0.03 });
    sb.position.set(sx * 0.50, 0.88, -0.12);
    c.head.add(sb);
  }
  // Swept-back top spikes
  for (const [x, h, rz] of [[-0.28, 0.50, 0.20], [0, 0.62, 0], [0.28, 0.48, -0.20]]) {
    const sp = hairSpike(h, 0.22, HC);
    sp.position.set(x, 1.14, -0.08);
    sp.rotation.set(-0.68, 0, rz);
    c.head.add(sp);
  }

  // Katana attached to right hand
  const katana = new THREE.Group();
  const hilt = rbox(0.11, 0.58, 0.11, '#22232a', { radius: 0.02 });
  hilt.position.y = 0.06;
  const tsuba = rbox(0.34, 0.08, 0.24, '#d4af37', { r: 0.35, radius: 0.02 });
  tsuba.position.y = -0.24;
  const blade = rbox(0.08, 2.55, 0.14, '#18181d', { r: 0.3, radius: 0.01 });
  blade.position.y = -1.54;
  const edge = rbox(0.03, 2.50, 0.05, '#d8dde6', { r: 0.25 });
  edge.position.set(0, -1.54, -0.07);
  katana.add(hilt, tsuba, blade, edge);
  katana.position.set(0, -1.95, 0.30);
  katana.rotation.set(-Math.PI / 2 + 0.28, 0, -0.15);
  c.armR.add(katana);
  c.katana = katana;
  c.katana.visible = false;

  // Open folded grey newspaper attached to left hand
  const npTex = canvasTex(256, 192, (g) => {
    g.fillStyle = '#c8ccd2'; g.fillRect(0, 0, 128, 192);
    g.fillStyle = '#b4b9c2'; g.fillRect(128, 0, 128, 192);
    g.fillStyle = '#8b919a'; g.fillRect(125, 0, 6, 192);
    g.fillStyle = '#222429'; g.fillRect(12, 14, 102, 16); g.fillRect(142, 14, 102, 16);
    g.fillStyle = '#6c727c'; g.fillRect(14, 42, 98, 56);
    for (let r = 0; r < 5; r++) {
      g.fillStyle = '#3c4048';
      g.fillRect(142, 42 + r * 14, 98, 7);
      g.fillRect(14, 108 + r * 14, 98, 7);
      g.fillRect(142, 108 + r * 14, 98, 7);
    }
  });
  const npMat = new THREE.MeshStandardMaterial({ map: npTex, roughness: 0.85, side: THREE.DoubleSide });
  const newspaper = new THREE.Group();
  const pageL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.96, 0.04), npMat);
  pageL.position.set(0.38, 0, 0.08); pageL.rotation.y = 0.28;
  const pageR = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.96, 0.04), npMat);
  pageR.position.set(-0.38, 0, 0.08); pageR.rotation.y = -0.28;
  newspaper.add(pageL, pageR);
  newspaper.position.set(-0.2, -1.9, 0.45);
  newspaper.rotation.x = 0.3;
  c.armL.add(newspaper);
  c.newspaper = newspaper;
  c.newspaper.visible = false;

  attachFaces(c, {
    calm: makeFaceTex({ eyes: 'dot', brows: 'flat', mouth: 'line', stubble: true }),
    squint: makeFaceTex({ eyes: 'squint', brows: 'flat', mouth: 'line', stubble: true }),
    smug: makeFaceTex({ eyes: 'smug', brows: 'oneup', mouth: 'smirk', stubble: true }),
    angry: makeFaceTex({ eyes: 'angry', brows: 'angry', mouth: 'frown', stubble: true }),
    furious: makeFaceTex({ eyes: 'furious', brows: 'furious', mouth: 'clench', stubble: true }),
    shout: makeFaceTex({ eyes: 'angry', brows: 'furious', mouth: 'shout', stubble: true }),
    talkA: makeFaceTex({ eyes: 'angry', brows: 'angry', mouth: 'talkA', stubble: true }),
    talkO: makeFaceTex({ eyes: 'smug', brows: 'oneup', mouth: 'talkO', stubble: true }),
    side: makeFaceTex({ eyes: 'side', brows: 'oneup', mouth: 'line', stubble: true }),
  });
  return c;
}

export function makeNoelle() {
  const c = avatar({ shirt: '#5c3a78', pants: '#4a2e62', shoe: '#1a1524', short: true });
  c.baseScale = 0.92;
  c.root.scale.setScalar(c.baseScale);

  // Flared purple dress skirt
  const skirt = rbox(2.14, 0.98, 1.12, '#5c3a78', { knit: true, radius: 0.08 });
  skirt.position.set(0, -0.15, 0);
  c.torso.add(skirt);

  addBullsRobe(c);

  // Silver hair (#d5dbe5 / #b8c1ce) + twin high pigtails
  const SL = '#d5dbe5', SL_D = '#b8c1ce', TIE = '#3b2a54';
  const cap = rbox(1.08, 0.30, 1.08, SL, { radius: 0.08 });
  cap.position.set(0, 1.10, -0.02);
  c.head.add(cap);
  const nape = rbox(1.06, 0.56, 0.28, SL_D, { radius: 0.06 });
  nape.position.set(0, 0.78, -0.44);
  c.head.add(nape);

  // Centre-parted front bangs
  for (const sx of [-1, 1]) {
    const bang = rbox(0.46, 0.34, 0.16, SL, { radius: 0.04 });
    bang.position.set(sx * 0.26, 0.98, 0.48);
    bang.rotation.z = sx * -0.22;
    c.head.add(bang);

    // High hair tie + flared two-segment long twin pigtail (readable from front at phone size)
    const tie = rbox(0.28, 0.24, 0.28, TIE, { radius: 0.05 });
    tie.position.set(sx * 0.64, 1.06, -0.06);
    c.head.add(tie);

    const upperTail = rbox(0.46, 1.15, 0.44, '#e2e7f0', { radius: 0.09 });
    upperTail.position.set(sx * 0.98, 0.58, 0.02);
    upperTail.rotation.z = sx * 0.32;
    c.head.add(upperTail);

    const lowerTail = rbox(0.40, 1.12, 0.38, '#c3ccd9', { radius: 0.09 });
    lowerTail.position.set(sx * 1.18, -0.34, 0.04);
    lowerTail.rotation.z = sx * 0.08;
    c.head.add(lowerTail);
  }

  attachFaces(c, {
    annoyed: makeFaceTex({ eyes: 'squint', brows: 'angry', mouth: 'frown' }),
    determined: makeFaceTex({ eyes: 'angry', brows: 'angry', mouth: 'clench' }),
    shout: makeFaceTex({ eyes: 'angry', brows: 'furious', mouth: 'shout' }),
    shock: makeFaceTex({ eyes: 'shock', brows: 'raised', mouth: 'o' }),
    wet: makeFaceTex({ eyes: 'angry', brows: 'furious', mouth: 'clench', wet: true }),
    wide: makeFaceTex({ eyes: 'wide', brows: 'worried', mouth: 'wobble' }),
  });
  return c;
}

export function makeMagna() {
  const c = avatar({ shirt: '#2a2a30', pants: '#222228', shoe: '#111216', short: true });
  c.baseScale = 1.00;
  c.root.scale.setScalar(c.baseScale);

  addBullsRobe(c);

  // Shaved temple strips + tall blond pompadour (#e8c84a / #f8e27d)
  for (const sx of [-1, 1]) {
    const shv = rbox(0.12, 0.42, 0.72, '#b4afa2', { radius: 0.02 });
    shv.position.set(sx * 0.50, 0.82, -0.06);
    c.head.add(shv);
  }
  const pompBase = rbox(0.92, 0.50, 1.18, '#e8c84a', { radius: 0.12 });
  pompBase.position.set(0, 1.24, 0.06);
  pompBase.rotation.x = -0.18;
  c.head.add(pompBase);

  const pompProw = rbox(0.84, 0.46, 0.92, '#f8e27d', { radius: 0.14 });
  pompProw.position.set(0, 1.48, 0.30);
  pompProw.rotation.x = -0.25;
  c.head.add(pompProw);

  // 3D sunglasses group so they can slide down his nose in Shot 7
  const shades = new THREE.Group();
  const lensCol = '#FF9436';
  for (const sx of [-0.21, 0.21]) {
    const frame = rbox(0.38, 0.24, 0.08, '#111216', { radius: 0.03 });
    frame.position.set(sx, 0, 0);
    const lens = rbox(0.30, 0.16, 0.09, lensCol, { r: 0.2, radius: 0.02 });
    lens.position.set(sx, 0, 0.01);
    shades.add(frame, lens);
  }
  const bridge = rbox(0.18, 0.05, 0.07, '#111216');
  bridge.position.set(0, 0.04, 0);
  shades.add(bridge);
  shades.position.set(0, 0.68, 0.55);
  c.head.add(shades);
  c.shades = shades;
  c.setShades = (dy = 0, rz = 0, vis = true) => {
    shades.visible = vis;
    shades.position.set(0, 0.68 + dy, 0.55 + Math.abs(dy) * 0.35);
    shades.rotation.z = rz;
  };

  attachFaces(c, {
    smug: makeFaceTex({ eyes: 'smug', brows: 'angry', mouth: 'grin' }),
    shout: makeFaceTex({ eyes: 'angry', brows: 'furious', mouth: 'shout' }),
    shock: makeFaceTex({ eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true }),
    wide: makeFaceTex({ eyes: 'wide', brows: 'worried', mouth: 'wobble', sweat: true }),
    angry: makeFaceTex({ eyes: 'angry', brows: 'furious', mouth: 'clench' }),
  });
  return c;
}

export function makeBull(idx) {
  const isOne = idx === 1;
  const c = avatar({
    shirt: isOne ? '#6a4a3a' : '#3a5a6a',
    pants: '#22242c',
    shoe: '#111216',
    short: true,
  });
  c.baseScale = isOne ? 0.98 : 1.04;
  c.root.scale.setScalar(c.baseScale);
  addBullsRobe(c);

  if (isOne) {
    // tuft hair
    const hc = '#5e3c24';
    const cap = rbox(1.06, 0.24, 1.06, hc, { radius: 0.06 });
    cap.position.set(0, 1.12, -0.02);
    const tuft = rbox(0.46, 0.42, 0.48, '#b8843a', { radius: 0.1 });
    tuft.position.set(0, 1.28, 0.22);
    tuft.rotation.x = -0.25;
    c.head.add(cap, tuft);
  } else {
    // curly hair
    const hc = '#3a2418';
    const cap = rbox(1.10, 0.34, 1.10, hc, { radius: 0.12 });
    cap.position.set(0, 1.12, -0.02);
    c.head.add(cap);
    for (const [x, y, z] of [[-0.5, 0.94, 0], [0.5, 0.94, 0], [-0.3, 1.25, 0.2], [0.3, 1.25, 0.2], [0, 1.15, -0.45]]) {
      const b = rbox(0.36, 0.34, 0.36, hc, { radius: 0.14 });
      b.position.set(x, y, z);
      c.head.add(b);
    }
  }

  attachFaces(c, {
    worried: makeFaceTex({ eyes: 'wide', brows: 'worried', mouth: 'wobble' }),
    clench: makeFaceTex({ eyes: 'squint', brows: 'worried', mouth: 'clench' }),
    shock: makeFaceTex({ eyes: 'shock', brows: 'raised', mouth: 'o' }),
    frown: makeFaceTex({ eyes: 'side', brows: 'worried', mouth: 'frown' }),
  });
  return c;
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
  // Impatient crossing/bouncing in toilet queue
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
  // Fast flat diagonal slash with right katana arm; left arm holds newspaper up if active
  if (dt < 0) {
    c.armR.rotation.set(-0.25, 0, -0.25);
  } else if (dt < 0.22) {
    const u = clamp01(dt / 0.22);
    c.armR.rotation.set(lerp(-0.25, -2.25, u), 0, lerp(-0.25, 0.55, u));
    c.torso.rotation.y = lerp(0, 0.25, u);
  } else if (dt < 0.48) {
    const u = clamp01((dt - 0.22) / 0.26);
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
  // Kneeling/crouched scrub motion
  c.pelvis.position.y = 1.25;
  c.legL.rotation.x = 1.15;
  c.legR.rotation.x = 1.15;
  c.torso.rotation.x = 0.42;
  c.head.rotation.x = -0.22;
  const s = Math.sin(t * 20);
  c.armR.rotation.x = -1.15 + 0.35 * s;
  c.armR.rotation.z = -0.1 + 0.18 * Math.cos(t * 20);
  c.armL.rotation.x = -0.85;
}
