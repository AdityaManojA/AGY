// Models for The Mirror (rb-mirror), extending sl-weakest models with:
// the Stone (pedestal, glowing rune face, silver mirror reflection of Rin),
// jagged black-and-violet sky crack, towering sky monster (with swappable grinning Rin head),
// hand effects (flame hand, frost hand), speed lines, power blasts, lunch tray note, door prop, book prop.
import { THREE, rbox, canvasTex, clamp01, smooth, lerp } from '../party-town/lib.js';
import { avatar, hair as animeHair, toonify } from './anime.js';

export function makeGate(outerCol = [0.3, 1.4, 3.0], innerCol = '#091830', r = 10) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.CircleGeometry(r * 0.92, 32),
    new THREE.MeshBasicMaterial({ color: innerCol, side: THREE.DoubleSide })
  );
  g.add(core);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(r, r * 0.12, 12, 48),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(...outerCol), toneMapped: false })
  );
  g.add(rim);
  const swirls = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(
      new THREE.TorusGeometry(r * (0.35 + i * 0.15), r * 0.035, 8, 36, Math.PI * 1.2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(...outerCol.map((v) => v * 0.85)), toneMapped: false, transparent: true, opacity: 0.75 })
    );
    s.position.z = 0.15 + i * 0.05;
    s.rotation.z = i * 1.3;
    g.add(s);
    swirls.push(s);
  }
  g.spin = (t) => { swirls.forEach((s, i) => { s.rotation.z = i * 1.3 + t * (1.5 + i * 0.4) * (i % 2 ? 1 : -1); }); };
  return g;
}

export function makeDagger(glow = false) {
  const g = new THREE.Group();
  const hilt = rbox(0.12, 0.55, 0.12, '#3A2E28'); hilt.position.y = -0.25; g.add(hilt);
  const guard = rbox(0.45, 0.1, 0.16, '#6E747E'); g.add(guard);
  const bladeMat = glow
    ? new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 1.5, 3.0), toneMapped: false })
    : new THREE.MeshStandardMaterial({ color: '#B8C0CC', metalness: 0.75, roughness: 0.35 });
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.3, 4), bladeMat);
  blade.scale.set(1.2, 1, 0.35); blade.position.y = 0.7; g.add(blade);
  return g;
}

export function makeWeapon(col = [0.4, 1.8, 3.0]) {
  const g = new THREE.Group();
  const hilt = rbox(0.14, 0.7, 0.14, '#2A2E36'); hilt.position.y = -0.3; g.add(hilt);
  const blade = rbox(0.22, 2.6, 0.08, '#9CE8FF', {
    material: new THREE.MeshBasicMaterial({ color: new THREE.Color(...col), toneMapped: false }),
  });
  blade.position.y = 1.35; g.add(blade);
  return g;
}

export function makeStatue() {
  const root = new THREE.Group();
  const S1 = '#606570', S2 = '#444852', S3 = '#4E525C';
  const base = rbox(26, 4.5, 22, S2); base.position.set(0, 2.25, 2); root.add(base);
  const back = rbox(24, 36, 4.5, S2); back.position.set(0, 22, -7.5); root.add(back);
  for (const sx of [-1, 1]) {
    const arm = rbox(4.8, 10.5, 16, S2); arm.position.set(sx * 11.2, 9.5, 2); root.add(arm);
  }
  const robe = rbox(17, 7, 11, S1, { radius: 0.8 }); robe.position.set(0, 7.5, 0); root.add(robe);
  for (const sx of [-1, 1]) {
    const thigh = rbox(5.4, 4.6, 10.5, S1, { radius: 0.7 }); thigh.position.set(sx * 4.6, 8.2, 4.5); root.add(thigh);
    const shin = rbox(4.8, 8.2, 4.8, S1, { radius: 0.6 }); shin.position.set(sx * 4.6, 4.5, 8.6); root.add(shin);
    const foot = rbox(5.2, 2.0, 6.2, S3, { radius: 0.4 }); foot.position.set(sx * 4.6, 1.0, 9.5); root.add(foot);
  }
  const torso = rbox(16, 15.5, 9.5, S1, { radius: 1.0 }); torso.position.set(0, 21.5, -1); root.add(torso);
  for (const sx of [-1, 1]) {
    const sh = rbox(5.5, 6.0, 7.2, S1, { radius: 0.8 }); sh.position.set(sx * 9.5, 26.5, -1); root.add(sh);
    const uArm = rbox(4.2, 11.5, 4.5, S1, { radius: 0.6 }); uArm.position.set(sx * 10.8, 19.0, 0); root.add(uArm);
    const fArm = rbox(4.0, 3.8, 10.5, S1, { radius: 0.6 }); fArm.position.set(sx * 11.0, 15.2, 4.2); root.add(fArm);
  }
  const head = new THREE.Group(); head.position.set(0, 32, 0.5); root.add(head);
  const skull = rbox(9.2, 10.2, 8.6, S1, { radius: 2.2 }); skull.position.y = 3.0; head.add(skull);
  const crownBand = rbox(9.6, 1.8, 8.8, S3, { radius: 0.4 }); crownBand.position.y = 7.4; head.add(crownBand);
  const crest = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.8, 2.6, 6), new THREE.MeshStandardMaterial({ color: S3, roughness: 0.8 }));
  crest.position.set(0, 9.2, 0.5); head.add(crest);
  const grin = new THREE.Mesh(
    new THREE.TorusGeometry(2.3, 0.22, 8, 28, Math.PI * 0.72),
    new THREE.MeshBasicMaterial({ color: '#181A1E' })
  );
  grin.position.set(0, 2.3, 4.25);
  grin.rotation.z = Math.PI * 1.14;
  head.add(grin);
  const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12, 0.12, 0.14), toneMapped: false });
  const eyes = [-1, 1].map((sx) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), eyeMat);
    e.scale.set(1.25, 0.18, 0.4);
    e.position.set(sx * 2.0, 4.2, 4.15);
    head.add(e);
    return e;
  });
  const eyeLight = new THREE.PointLight('#FF2020', 0, 25, 1.5);
  eyeLight.position.set(0, 36, 7); root.add(eyeLight);

  return {
    root,
    head,
    setEyes(glow) {
      if (glow <= 0) {
        eyeMat.color.setRGB(0.12, 0.12, 0.14);
        eyes.forEach((e) => e.scale.set(1.25, 0.18, 0.4));
        eyeLight.intensity = 0;
      } else {
        eyeMat.color.setRGB(3.8 * glow, 0.16 * glow, 0.12 * glow);
        eyes.forEach((e) => e.scale.set(1.25, 0.18 + 0.65 * glow, 0.45));
        eyeLight.intensity = 10 * glow;
      }
    },
  };
}

export function makeWindow(header, bodyLines, w = 5.4, h = 3.2, accent = '#48C8FF', bg = 'rgba(10, 26, 56, 0.88)', headCol = '#6CE0FF') {
  const tex = canvasTex(768, 456, (g, cw, ch) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, cw, ch);
    g.strokeStyle = accent;
    g.lineWidth = 10;
    g.strokeRect(10, 10, cw - 20, ch - 20);
    g.strokeStyle = accent;
    g.globalAlpha = 0.4;
    g.lineWidth = 3;
    g.strokeRect(24, 24, cw - 48, ch - 48);
    g.globalAlpha = 1;
    g.fillStyle = headCol;
    g.font = '900 40px "Segoe UI Black", sans-serif';
    g.textAlign = 'center';
    g.fillText(header, cw / 2, 86);
    g.fillStyle = accent;
    g.globalAlpha = 0.45;
    g.fillRect(60, 110, cw - 120, 4);
    g.globalAlpha = 1;
    g.fillStyle = '#F2FAFF';
    g.font = '700 34px "Segoe UI", sans-serif';
    bodyLines.forEach((ln, idx) => {
      g.fillText(ln, cw / 2, 185 + idx * 62);
    });
  });
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.94, side: THREE.DoubleSide, toneMapped: false })
  );
}

export function makeMonster(col = '#6B2428') {
  const c = avatar({ shirt: col, pants: '#3A181C', shoe: '#1E1418', iris: '#FF2A2A' });
  c.baseScale = 1.45;
  c.root.scale.setScalar(1.45);
  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 6), new THREE.MeshStandardMaterial({ color: '#D8CEBE' }));
    horn.position.set(sx * 0.45, 1.55, 0.1);
    horn.rotation.z = -sx * 0.35;
    c.head.add(horn);
  }
  c.setFace('shout');
  return c;
}

export function makeShadowKnight(plumed = false) {
  const c = avatar({ shirt: '#221E42', pants: '#171430', shoe: '#110E24' });
  const face = c.head.children.find((m) => m.geometry && m.geometry.type === 'PlaneGeometry');
  if (face) face.visible = false;
  const helm = rbox(1.32, 1.42, 1.24, '#2A2452', { radius: 0.35 });
  helm.position.set(0, 0.82, 0);
  c.head.add(helm);
  const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 1.6, 4.2), toneMapped: false });
  for (const sx of [-1, 1]) {
    const slit = rbox(0.36, 0.13, 0.1, '#99BBFF', { material: eyeMat, radius: 0.02 });
    slit.position.set(sx * 0.25, 0.82, 0.64);
    slit.rotation.z = sx * 0.18;
    c.head.add(slit);
  }
  for (const sx of [-1, 1]) {
    const sh = rbox(0.74, 0.48, 0.98, '#322A60', { radius: 0.08 });
    sh.position.set(sx * 1.1, 2.05, 0);
    c.torso.add(sh);
  }
  const sword = rbox(0.16, 3.1, 0.07, '#4B3E8E', { radius: 0.02 });
  sword.position.set(0, -2.5, 0.25);
  c.armR.add(sword);
  if (plumed) {
    const plume = rbox(0.24, 1.45, 1.3, '#E02858', { radius: 0.06 });
    plume.position.set(0, 1.88, -0.35);
    plume.rotation.x = -0.45;
    c.head.add(plume);
    const cape = rbox(1.75, 3.4, 0.14, '#241B46', { radius: 0.04 });
    cape.position.set(0, 0.2, -0.55);
    cape.rotation.x = 0.12;
    c.torso.add(cape);
  }
  return c;
}

// ---------- rb-mirror new models ----------

/**
 * Draw a blocky reflection of Rin onto a mirror canvas texture, or a creepy giant Rin grin.
 */
function drawMirrorRinTex(grin = false) {
  return canvasTex(384, 576, (g, w, h) => {
    // Silvery mirror background with soft cyan-slate gradient
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, grin ? '#181422' : '#96A8BE');
    bg.addColorStop(0.5, grin ? '#261D34' : '#DCE8F5');
    bg.addColorStop(1, grin ? '#120E1A' : '#8094AC');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    if (!grin) {
      // Diagonal mirror specular sheen
      g.save();
      g.fillStyle = 'rgba(255, 255, 255, 0.28)';
      g.beginPath();
      g.moveTo(40, 0); g.lineTo(130, 0); g.lineTo(0, 180); g.lineTo(0, 70); g.closePath(); g.fill();
      g.beginPath();
      g.moveTo(240, 0); g.lineTo(285, 0); g.lineTo(0, 400); g.lineTo(0, 340); g.closePath(); g.fill();
      g.restore();

      // Rin's blue hoodie shoulders
      g.fillStyle = '#2E6FD8';
      g.strokeStyle = '#15111C';
      g.lineWidth = 8;
      g.beginPath();
      g.roundRect(56, 392, 272, 210, 30);
      g.fill(); g.stroke();
      // Hoodie collar
      g.fillStyle = '#2252A8';
      g.beginPath();
      g.roundRect(128, 378, 128, 44, 16);
      g.fill(); g.stroke();
      // Neck
      g.fillStyle = '#F1C9A5';
      g.fillRect(164, 340, 56, 50);
    }

    // Blocky head
    const hx = 92, hy = grin ? 86 : 138, hw = 200, hh = 210;
    g.fillStyle = '#F1C9A5';
    g.strokeStyle = '#15111C';
    g.lineWidth = 9;
    g.beginPath();
    g.roundRect(hx, hy, hw, hh, 34);
    g.fill(); g.stroke();

    // Messy dark-brown hair cap & bangs
    g.fillStyle = '#3B281E';
    g.beginPath();
    g.roundRect(hx - 14, hy - 34, hw + 28, 86, 26);
    g.fill(); g.stroke();
    for (const [bx, bw, bh] of [[hx - 6, 44, 58], [hx + 46, 42, 66], [hx + 100, 42, 60], [hx + 152, 46, 54]]) {
      g.beginPath();
      g.moveTo(bx, hy + 28);
      g.lineTo(bx + bw / 2, hy + 28 + bh);
      g.lineTo(bx + bw, hy + 28);
      g.closePath();
      g.fill(); g.stroke();
    }
    // Hair top spikes
    for (const [sx, sy] of [[hx + 30, hy - 30], [hx + 100, hy - 40], [hx + 166, hy - 30]]) {
      g.beginPath();
      g.moveTo(sx - 24, sy + 12);
      g.lineTo(sx, sy - 42);
      g.lineTo(sx + 24, sy + 12);
      g.closePath();
      g.fill(); g.stroke();
    }

    // Eyes
    const ey = hy + 108;
    for (const sx of [-1, 1]) {
      const ex = w / 2 + sx * 48;
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      g.ellipse(ex, ey, 26, grin ? 30 : 32, 0, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 6; g.strokeStyle = '#15111C'; g.stroke();
      // Pupils: small pinpoint in shock or creepy grin
      g.fillStyle = grin ? '#15111C' : '#3A2618';
      g.beginPath();
      g.ellipse(ex, ey + (grin ? 2 : 0), grin ? 9 : 12, grin ? 11 : 14, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      g.arc(ex + 4, ey - 5, 3.5, 0, Math.PI * 2);
      g.fill();
      if (grin) {
        // Sinister angled brow
        g.strokeStyle = '#15111C'; g.lineWidth = 8;
        g.beginPath();
        g.moveTo(ex - sx * 26, ey - 38);
        g.lineTo(ex + sx * 22, ey - 22);
        g.stroke();
      }
    }

    // Mouth
    const my = hy + 168;
    if (grin) {
      // Wide creepy grin with teeth
      g.fillStyle = '#1E0810';
      g.strokeStyle = '#15111C'; g.lineWidth = 7;
      g.beginPath();
      g.moveTo(w / 2 - 58, my - 12);
      g.quadraticCurveTo(w / 2, my + 48, w / 2 + 58, my - 12);
      g.quadraticCurveTo(w / 2, my + 8, w / 2 - 58, my - 12);
      g.closePath();
      g.fill(); g.stroke();
      // White teeth segments inside grin
      g.fillStyle = '#FAF6F0';
      g.beginPath();
      g.moveTo(w / 2 - 48, my - 6);
      g.quadraticCurveTo(w / 2, my + 24, w / 2 + 48, my - 6);
      g.quadraticCurveTo(w / 2, my + 8, w / 2 - 48, my - 6);
      g.closePath();
      g.fill();
      g.strokeStyle = '#15111C'; g.lineWidth = 3;
      for (const tx of [-28, -10, 10, 28]) {
        g.beginPath(); g.moveTo(w / 2 + tx, my - 2); g.lineTo(w / 2 + tx, my + 12); g.stroke();
      }
    } else {
      // Surprised 'o' mouth
      g.fillStyle = '#2A1418';
      g.beginPath();
      g.ellipse(w / 2, my + 2, 10, 13, 0, 0, Math.PI * 2);
      g.fill();
    }

    // Inner metallic frame sheen when mirror
    if (!grin) {
      g.strokeStyle = 'rgba(255,255,255,0.65)';
      g.lineWidth = 10;
      g.strokeRect(8, 8, w - 16, h - 16);
    }
  });
}

/**
 * The Stone: tall rough stone slab on a stepped pedestal in the town square.
 * setGlow('red' | 'blue' | 'gold' | 'silver' | null) glows with bloom.
 * setMirror(k) morphs its front face into a flat silver mirror showing Rin's face.
 */
export function makeStone() {
  const root = new THREE.Group();
  const S1 = '#565C68', S2 = '#444954', S3 = '#686F7D';

  // Stepped pedestal (compact depth so kids standing at z = -0.4 don't clip into step)
  const p1 = rbox(6.0, 0.75, 4.6, S2, { radius: 0.12 }); p1.position.y = 0.375; root.add(p1);
  const p2 = rbox(4.6, 0.95, 3.2, S3, { radius: 0.12 }); p2.position.y = 1.225; root.add(p2);

  // Rough stacked monolith slab
  const main = rbox(3.8, 7.6, 1.9, S1, { radius: 0.22 }); main.position.set(0, 5.4, 0); root.add(main);
  const cap = rbox(2.8, 1.4, 1.5, S2, { radius: 0.22 }); cap.position.set(0.15, 9.5, -0.05); cap.rotation.z = -0.07; root.add(cap);
  const sideL = rbox(1.1, 5.8, 1.6, S2, { radius: 0.18 }); sideL.position.set(-1.75, 4.6, -0.1); sideL.rotation.z = 0.06; root.add(sideL);
  const sideR = rbox(1.0, 5.0, 1.5, S3, { radius: 0.18 }); sideR.position.set(1.75, 4.2, -0.08); sideR.rotation.z = -0.08; root.add(sideR);

  // Glowing carved rune core + frame on front face
  const glowMat = new THREE.MeshBasicMaterial({ color: '#262A34', toneMapped: false });
  const runePanel = rbox(2.5, 5.1, 0.2, '#262A34', { material: glowMat, radius: 0.06 });
  runePanel.position.set(0, 5.6, 0.92);
  root.add(runePanel);

  // Carved stone frame borders around the face
  for (const [w, h, x, y] of [
    [3.0, 0.32, 0, 8.2], [3.0, 0.32, 0, 3.0],
    [0.32, 5.5, -1.35, 5.6], [0.32, 5.5, 1.35, 5.6],
  ]) {
    const f = rbox(w, h, 0.26, S3, { radius: 0.06 });
    f.position.set(x, y, 0.95);
    root.add(f);
  }

  // Flat silver mirror surface with Rin's reflection
  const mirrorMat = new THREE.MeshBasicMaterial({
    map: drawMirrorRinTex(false),
    transparent: true,
    opacity: 0,
    toneMapped: false,
  });
  const mirrorMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 5.0), mirrorMat);
  mirrorMesh.position.set(0, 5.6, 1.07);
  mirrorMesh.visible = false;
  root.add(mirrorMesh);

  // Silver sheen frame that lights up during mirror morph
  const silverRimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.5, 1.8), toneMapped: false });
  const mirrorRim = rbox(2.78, 5.32, 0.12, '#DCE6F5', { material: silverRimMat, radius: 0.05 });
  mirrorRim.position.set(0, 5.6, 0.98);
  mirrorRim.visible = false;
  root.add(mirrorRim);

  const glowLight = new THREE.PointLight('#FFFFFF', 0, 22, 1.4);
  glowLight.position.set(0, 5.6, 2.8);
  root.add(glowLight);

  const GLOWS = {
    red: [[3.2, 0.35, 0.2], '#FF3020', 22],
    blue: [[0.3, 1.7, 3.6], '#40C0FF', 22],
    gold: [[3.5, 2.3, 0.25], '#FFD040', 22],
    silver: [[2.4, 2.6, 3.0], '#E0F0FF', 18],
  };

  return {
    root,
    setGlow(colour) {
      const cfg = colour && GLOWS[colour];
      if (!cfg) {
        glowMat.color.set('#262A34');
        glowLight.intensity = 0;
        return;
      }
      glowMat.color.setRGB(...cfg[0]);
      glowLight.color.set(cfg[1]);
      glowLight.intensity = cfg[2];
    },
    setMirror(k) {
      const kk = clamp01(k);
      if (kk <= 0.01) {
        mirrorMesh.visible = false;
        mirrorRim.visible = false;
        return;
      }
      mirrorMesh.visible = true;
      mirrorRim.visible = true;
      mirrorMat.opacity = smooth(kk);
      const pulse = 1 + 1.2 * Math.sin(kk * Math.PI);
      silverRimMat.color.setRGB(1.4 * pulse, 1.55 * pulse, 1.9 * pulse);
    },
  };
}

/**
 * Jagged black-and-violet sky tear with bloom edges.
 */
export function makeSkyCrack() {
  const root = new THREE.Group();
  const coreMat = new THREE.MeshBasicMaterial({ color: '#040208', side: THREE.DoubleSide });
  const rimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 0.45, 3.6), toneMapped: false, side: THREE.DoubleSide });

  const segs = [
    [-16, -2.2, 6.5, 1.5, 0.28],
    [-11, -0.5, 6.8, 2.4, -0.22],
    [-5.5, 1.1, 7.2, 3.2, 0.16],
    [0, 0.2, 8.2, 4.4, -0.10],
    [5.8, -0.8, 7.2, 3.4, 0.20],
    [11.4, 0.6, 6.8, 2.2, -0.24],
    [16.2, 2.1, 6.2, 1.3, 0.25],
  ];

  const shards = [];
  for (const [x, y, w, h, rz] of segs) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(w * 1.15, h * 1.55, 0.35), rimMat);
    rim.position.set(x, y, -0.15);
    rim.rotation.z = rz;
    root.add(rim);

    const core = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.5), coreMat);
    core.position.set(x, y, 0.05);
    core.rotation.z = rz;
    root.add(core);
  }

  for (let i = 0; i < 10; i++) {
    const sx = -14 + i * 3.1;
    const sy = (i % 2 ? 1 : -1) * (2.6 + (i % 3) * 0.9);
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 4), rimMat);
    sh.position.set(sx, sy, 0.4);
    sh.rotation.z = (i % 2 ? 0.6 : -0.6);
    root.add(sh);
    shards.push({ m: sh, bx: sx, by: sy });
  }

  return {
    root,
    setOpen(k, t = 0) {
      const kk = smooth(clamp01(k));
      root.visible = kk > 0.01;
      root.scale.set(0.2 + 0.8 * kk, Math.max(0.05, kk), 1);
      shards.forEach((s, i) => {
        s.m.position.y = s.by + Math.sin(t * 5 + i) * 0.35 * kk;
        s.m.rotation.y = t * 1.5 + i;
      });
    },
  };
}

/**
 * Huge dark blocky Sky Monster with glowing eyes and swappable giant Rin face.
 */
export function makeSkyMonster() {
  const root = new THREE.Group();
  const baseScale = 3.15;
  root.scale.setScalar(baseScale);

  const dark = '#242838';
  const plate = '#343A52';
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 0.42, 3.2), toneMapped: false });

  const pelvis = new THREE.Group(); pelvis.position.y = 2; root.add(pelvis);

  const limb = (x, y, w, parent) => {
    const g = new THREE.Group(); g.position.set(x, y, 0); parent.add(g);
    const upper = rbox(w, 1.15, w, dark, { radius: 0.14 }); upper.position.y = -0.58; g.add(upper);
    const lower = rbox(w * 0.96, 1.0, w * 0.96, plate, { radius: 0.14 }); lower.position.y = -1.55; g.add(lower);
    return g;
  };

  const legL = limb(0.55, 0, 0.82, pelvis);
  const legR = limb(-0.55, 0, 0.82, pelvis);

  const torso = new THREE.Group(); pelvis.add(torso);
  const chest = rbox(2.35, 2.2, 1.35, dark, { radius: 0.18 }); chest.position.y = 1.1; torso.add(chest);
  const chestPlate = rbox(1.9, 1.1, 1.46, plate, { radius: 0.15 }); chestPlate.position.y = 1.45; torso.add(chestPlate);
  // Glowing violet chest crack
  const chestCrack = rbox(0.24, 1.25, 1.5, '#C060FF', { material: glow, radius: 0.04 }); chestCrack.position.y = 1.35; torso.add(chestCrack);

  // Heavy shoulder pads
  for (const sx of [-1, 1]) {
    const sh = rbox(0.95, 0.85, 1.25, plate, { radius: 0.15 });
    sh.position.set(sx * 1.45, 2.0, 0);
    sh.rotation.z = -sx * 0.2;
    torso.add(sh);
  }

  const armL = limb(1.62, 2.0, 0.72, torso);
  const armR = limb(-1.62, 2.0, 0.72, torso);

  const head = new THREE.Group(); head.position.y = 2.2; torso.add(head);

  // Default monster head
  const monsterHead = new THREE.Group(); head.add(monsterHead);
  const skull = rbox(1.38, 1.45, 1.28, dark, { radius: 0.2 }); skull.position.y = 0.75; monsterHead.add(skull);
  const crest = rbox(1.5, 0.42, 1.38, plate, { radius: 0.1 }); crest.position.y = 1.32; monsterHead.add(crest);
  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.95, 5), new THREE.MeshStandardMaterial({ color: '#4B5070', roughness: 0.6 }));
    horn.position.set(sx * 0.52, 1.8, -0.05);
    horn.rotation.z = -sx * 0.38;
    monsterHead.add(horn);
  }
  const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 0.35, 1.5), toneMapped: false });
  for (const sx of [-1, 1]) {
    const e = rbox(0.32, 0.15, 0.12, '#FF40A0', { material: eyeMat, radius: 0.02 });
    e.position.set(sx * 0.3, 0.84, 0.64);
    e.rotation.z = sx * 0.22;
    monsterHead.add(e);
  }
  const mouthSlit = rbox(0.68, 0.14, 0.12, '#FF40A0', { material: eyeMat, radius: 0.02 });
  mouthSlit.position.set(0, 0.36, 0.64);
  monsterHead.add(mouthSlit);

  // Giant grinning Rin face head (for Line 19: "With my face.")
  const rinHead = new THREE.Group(); rinHead.visible = false; head.add(rinHead);
  const rSkull = rbox(1.42, 1.52, 1.28, '#F1C9A5', { radius: 0.22 }); rSkull.position.y = 0.78; rinHead.add(rSkull);
  const rFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 1.48),
    new THREE.MeshBasicMaterial({ map: drawMirrorRinTex(true), toneMapped: false })
  );
  rFace.position.set(0, 0.78, 0.65);
  rinHead.add(rFace);
  // Dark-brown blocky hair around Rin's monster head
  const hairDummy = { head: rinHead };
  animeHair(hairDummy, '#3B281E', 'spiky');

  return {
    root, pelvis, torso, head, armL, armR, legL, legR, baseScale,
    setFace() {},
    setRinFace(on) {
      monsterHead.visible = !on;
      rinHead.visible = !!on;
    },
  };
}

/**
 * Flickering flame cluster for a hand (boom/bloom).
 */
export function makeFlameHand() {
  const g = new THREE.Group();
  const mats = [
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.55, 1.15, 0.35), toneMapped: false }),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 0.42, 0.06), toneMapped: false }),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.16, 0.03), toneMapped: false }),
  ];
  // Bright core around the fist (only core passes bloom threshold)
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mats[0]);
  core.position.set(0, 0.05, 0);
  g.add(core);

  const tongues = [];
  const specs = [
    [0, 0.34, 0, 0.32, 0.98, 0, 0, 0],
    [-0.2, 0.22, 0.14, 0.24, 0.78, 1, 0.2, 0.25],
    [0.2, 0.24, -0.12, 0.24, 0.8, 1, -0.2, -0.25],
    [0.05, 0.18, 0.22, 0.22, 0.72, 2, 0.45, -0.1],
    [-0.12, 0.18, -0.2, 0.22, 0.74, 2, -0.4, 0.15],
    [0.22, 0.12, 0.18, 0.2, 0.66, 1, 0.55, -0.45],
    [-0.22, 0.12, -0.16, 0.2, 0.66, 2, -0.5, 0.45],
    [0, 0.02, 0, 0.36, 0.5, 1, 0, 0],
  ];
  for (const [x, y, z, r, h, mi, rx, rz] of specs) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mats[mi]);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    g.add(m);
    tongues.push({ m, x, y, z, h, rx, rz });
  }
  const light = new THREE.PointLight('#FF8820', 0, 8, 1.5);
  light.position.set(0, 0.35, 0.3);
  g.add(light);

  return {
    root: g,
    update(t, intensity = 1) {
      g.visible = intensity > 0.02;
      if (!g.visible) {
        light.intensity = 0;
        return;
      }
      g.scale.setScalar(intensity);
      light.intensity = 4.5 * intensity * (0.88 + 0.24 * Math.sin(t * 28));
      core.scale.setScalar(0.92 + 0.18 * Math.sin(t * 24));
      tongues.forEach((f, i) => {
        const s = 0.82 + 0.4 * Math.sin(t * 24 + i * 2.1);
        f.m.scale.set(0.92 + 0.18 * Math.cos(t * 18 + i), s, 0.92 + 0.18 * Math.sin(t * 20 + i));
        f.m.position.y = f.y + 0.08 * Math.sin(t * 26 + i);
        f.m.rotation.z = f.rz + 0.25 * Math.sin(t * 17 + i * 1.7);
      });
    },
  };
}

/**
 * Ice crystal cluster creeping up an arm with flying shards around it.
 */
export function makeFrostArm() {
  const g = new THREE.Group();
  const iceMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.42, 0.98, 1.5), toneMapped: false });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#BCEEFF', emissive: '#48B8E8', emissiveIntensity: 0.35, roughness: 0.2, transparent: true, opacity: 0.9 });

  const armShards = [];
  // Progressively placed from wrist (y = -1.75) up to shoulder (y = -0.15)
  const armSpecs = [
    [0.24, -1.75, 0.18, 0.16, 0.65, 0.35, -0.8],
    [-0.24, -1.65, -0.15, 0.16, 0.68, -0.35, 0.85],
    [0.18, -1.45, -0.22, 0.17, 0.72, -0.5, -0.65],
    [-0.22, -1.30, 0.22, 0.17, 0.70, 0.5, 0.7],
    [0.26, -1.10, 0.05, 0.18, 0.76, 0.1, -0.95],
    [-0.25, -0.95, -0.18, 0.18, 0.74, -0.4, 0.9],
    [0.20, -0.75, 0.24, 0.19, 0.78, 0.55, -0.7],
    [-0.22, -0.55, 0.16, 0.18, 0.72, 0.4, 0.85],
    [0.24, -0.35, -0.20, 0.19, 0.75, -0.45, -0.8],
    [-0.18, -0.20, 0.22, 0.17, 0.65, 0.5, 0.75],
  ];
  armSpecs.forEach(([x, y, z, r, h, rx, rz], i) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), i % 2 ? rimMat : iceMat);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    g.add(m);
    armShards.push(m);
  });

  // Flying ice crystal shards bursting outward from the arm
  const flyers = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.16 + (i % 3) * 0.04, 0), i % 2 ? iceMat : rimMat);
    m.scale.set(0.65, 1.7, 0.65);
    const by = -1.7 + (i / 11) * 1.5;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    m.position.set(dx * 0.4, by, dz * 0.4);
    m.rotation.set(ang, i * 0.7, ang * 0.5);
    g.add(m);
    flyers.push({ m, dx, dz, by, phase: i * 0.52 });
  }

  return {
    root: g,
    setProgress(k, t = 0) {
      const kk = clamp01(k);
      g.visible = kk > 0.02;
      if (!g.visible) return;
      armShards.forEach((m, i) => {
        const local = clamp01((kk - i * 0.065) / 0.35);
        m.scale.setScalar(0.01 + 0.99 * smooth(local));
      });
      flyers.forEach((f, i) => {
        const travel = (kk * 1.3 + (i % 4) * 0.12) % 1.0;
        const rad = 0.45 + 1.15 * travel;
        f.m.position.set(f.dx * rad, f.by + 0.25 * travel, f.dz * rad);
        f.m.rotation.y = t * 5 + f.phase;
        f.m.rotation.x = t * 3.5 + f.phase;
        const sc = Math.sin(Math.PI * travel) * (0.6 + 0.4 * kk);
        f.m.scale.set(0.65 * sc, 1.7 * sc, 0.65 * sc);
      });
    },
  };
}

/**
 * Glowing golden strength fist aura.
 */
export function makeGoldFist() {
  const g = new THREE.Group();
  const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.08, 0.18), toneMapped: false, transparent: true, opacity: 0.92 });
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.68, 0.12), toneMapped: false, transparent: true, opacity: 0.85 });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), coreMat);
  g.add(core);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 8, 24), ringMat);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  const light = new THREE.PointLight('#FFD040', 0, 8, 1.5);
  g.add(light);
  return {
    root: g,
    update(t, intensity = 1) {
      g.visible = intensity > 0.02;
      if (!g.visible) {
        light.intensity = 0;
        return;
      }
      const p = 0.92 + 0.14 * Math.sin(t * 20);
      g.scale.setScalar(intensity * p);
      ring.rotation.z = t * 6;
      light.intensity = 4.0 * intensity;
    },
  };
}

/**
 * Blocky open palm for high-five pose (fingers along +Z, palm flat facing -Y).
 */
export function makeOpenPalm() {
  const g = new THREE.Group();
  const skin = '#F1C9A5';
  const palm = rbox(0.46, 0.14, 0.44, skin, { radius: 0.04 });
  palm.position.set(0, 0, 0.22);
  g.add(palm);
  for (let i = 0; i < 4; i++) {
    const f = rbox(0.09, 0.11, 0.34, skin, { radius: 0.03 });
    f.position.set(-0.16 + i * 0.11, 0, 0.56);
    g.add(f);
  }
  const thumb = rbox(0.1, 0.11, 0.26, skin, { radius: 0.03 });
  thumb.position.set(0.3, 0, 0.24);
  thumb.rotation.y = -0.55;
  g.add(thumb);
  return g;
}

/**
 * Pale-blue ice crystal cluster creeping over a hand/fingers.
 */
export function makeFrostHand() {
  const g = new THREE.Group();
  const iceMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 1.05, 1.55), toneMapped: false });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#BCEEFF', emissive: '#48B8E8', emissiveIntensity: 0.35, roughness: 0.2, transparent: true, opacity: 0.88 });
  const shards = [];
  const specs = [
    [0, -0.15, 0, 0.36, 0.5, 0, 0, 0],
    [0.24, -0.2, 0.15, 0.16, 0.65, 0.5, 0, -0.7],
    [-0.24, -0.18, 0.15, 0.16, 0.65, 0.4, 0, 0.7],
    [0.18, 0.12, -0.2, 0.15, 0.72, -0.5, 0, -0.6],
    [-0.18, 0.15, -0.18, 0.15, 0.72, -0.4, 0, 0.6],
    [0.0, -0.3, 0.25, 0.15, 0.68, 1.1, 0, 0.1],
    [0.0, 0.35, 0.18, 0.18, 0.6, 0.3, 0, -0.2],
  ];
  specs.forEach(([x, y, z, r, h, rx, ry, rz], i) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), i === 0 ? iceMat : rimMat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    g.add(m);
    shards.push(m);
  });
  return {
    root: g,
    setProgress(k) {
      const kk = clamp01(k);
      g.visible = kk > 0.02;
      if (!g.visible) return;
      shards.forEach((m, i) => {
        const local = clamp01((kk - i * 0.09) / 0.35);
        m.scale.setScalar(0.01 + 0.99 * smooth(local));
      });
    },
  };
}

/**
 * Cartoon speed lines trailing behind a zooming character.
 */
export function makeSpeedLines(col = '#FFFFFF') {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.78 });
  const bars = [];
  for (let i = 0; i < 16; i++) {
    const len = 2.4 + (i % 4) * 1.1;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.08), mat);
    const y = 0.5 + (i % 6) * 0.85;
    const z = -1.2 + ((i * 7) % 5) * 0.6;
    const ox = -1.8 - (i % 5) * 1.4;
    m.position.set(ox, y, z);
    g.add(m);
    bars.push({ m, ox, y, z });
  }
  return {
    root: g,
    update(t, speed = 18) {
      bars.forEach((b, i) => {
        const shift = ((t * speed + i * 1.37) % 5.5);
        b.m.position.x = b.ox - shift;
      });
    },
  };
}

/**
 * Glowing energy blast / shockwave ring for hero attacks & montage punches.
 */
export function makePowerBlast(col = [1.45, 0.55, 0.12]) {
  const g = new THREE.Group();
  const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(...col), toneMapped: false, transparent: true, opacity: 0.92 });
  const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(...col.map((v) => v * 0.5)), toneMapped: false, transparent: true, opacity: 0.82 });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 12, 10), beamMat);
  beam.rotation.x = Math.PI / 2;
  g.add(beam);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), coreMat);
  core.position.z = 5.5;
  g.add(core);
  return g;
}

/**
 * School lunch tray with food blocks + legible "MIRROR BOY" note.
 */
export function makeNoteTray() {
  const g = new THREE.Group();
  const tray = rbox(2.8, 0.14, 1.9, '#3A6EA5', { radius: 0.05 });
  g.add(tray);
  const milk = rbox(0.45, 0.65, 0.45, '#F2F6FA', { radius: 0.04 }); milk.position.set(-0.9, 0.38, -0.45); g.add(milk);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 16), new THREE.MeshStandardMaterial({ color: '#F4F6F8', roughness: 0.5 }));
  plate.position.set(-0.55, 0.1, 0.28); g.add(plate);

  // Crisp tilted note card facing camera
  const noteTex = canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#FFF7C8';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#C8A848'; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#18181E';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 74px "Segoe UI Black", "Arial Black", sans-serif';
    c.fillText('MIRROR', w / 2, 86);
    c.fillStyle = '#C82228';
    c.fillText('BOY', w / 2, 174);
  });
  const note = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.82, 0.06),
    new THREE.MeshBasicMaterial({ map: noteTex, toneMapped: false })
  );
  note.position.set(0.6, 0.55, 0.25);
  note.rotation.x = -0.35;
  note.rotation.y = -0.15;
  g.add(note);
  return g;
}

/**
 * Ripped-off wooden door prop for the Uncle.
 */
export function makeDoorProp() {
  const g = new THREE.Group();
  const body = rbox(2.3, 4.4, 0.24, '#8E5836', { radius: 0.06 });
  g.add(body);
  for (const py of [1.0, -1.0]) {
    const pan = rbox(1.5, 1.4, 0.3, '#724428', { radius: 0.04 });
    pan.position.y = py;
    g.add(pan);
  }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: '#F2C040', metalness: 0.7, roughness: 0.3 }));
  knob.position.set(0.85, 0, 0.16);
  g.add(knob);
  return g;
}

/**
 * Pale-blue book prop for the Ice-Club Girl.
 */
export function makeBookProp() {
  const g = new THREE.Group();
  const cover = rbox(0.85, 1.1, 0.18, '#58B0F0', { radius: 0.03 });
  g.add(cover);
  const pages = rbox(0.76, 1.02, 0.14, '#F5F7FA', { radius: 0.02 });
  pages.position.x = 0.04;
  g.add(pages);
  return g;
}

// ==========================================================================
// FLOOR 13 • Part 1 (rb-floor13) Models & Cast
// ==========================================================================

const MIRROR_Z = 1.2;

function stdMat(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.roughness ?? 0.75,
    metalness: o.metalness ?? 0.05,
    map: o.map ?? null,
    emissive: o.emissive ?? '#000000',
    emissiveIntensity: o.emissiveIntensity ?? 0,
    transparent: o.transparent ?? false,
    opacity: o.opacity ?? 1,
  });
}

function makeWoodTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#332018';
    g.fillRect(0, 0, w, h);
    // Subtle vertical wood grain
    for (let i = 0; i < 64; i++) {
      g.fillStyle = i % 2 ? 'rgba(18, 10, 6, 0.22)' : 'rgba(72, 46, 32, 0.14)';
      g.fillRect(i * 8, 0, 4, h);
    }
    // Recessed wainscot panel rectangles (upper + lower)
    const drawPanel = (x, y, pw, ph) => {
      g.fillStyle = '#281812';
      g.fillRect(x, y, pw, ph);
      g.strokeStyle = '#4B3022';
      g.lineWidth = 4;
      g.strokeRect(x + 2, y + 2, pw - 4, ph - 4);
      g.strokeStyle = '#180E0A';
      g.lineWidth = 3;
      g.strokeRect(x + 8, y + 8, pw - 16, ph - 16);
    };
    for (const px of [24, 184, 344]) {
      drawPanel(px, 28, 144, 280);
      drawPanel(px, 344, 144, 140);
    }
  });
}

function makeCarpetTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#33161B';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5B3D24';
    g.lineWidth = 4;
    const step = 64;
    for (let y = 0; y <= h; y += step) {
      for (let x = 0; x <= w; x += step) {
        g.beginPath();
        g.moveTo(x, y - 22);
        g.lineTo(x + 22, y);
        g.lineTo(x, y + 22);
        g.lineTo(x - 22, y);
        g.closePath();
        g.stroke();
        g.fillStyle = '#4A1F24';
        g.beginPath();
        g.arc(x, y, 6, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
}

function makeHallCarpetTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#621A22';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8E2E38';
    g.lineWidth = 5;
    for (let y = 0; y < h; y += 64) {
      for (let x = 0; x < w; x += 64) {
        g.strokeRect(x + 8, y + 8, 48, 48);
      }
    }
    // Muted gold runner borders on edges
    g.fillStyle = '#9A7438';
    g.fillRect(24, 0, 14, h);
    g.fillRect(w - 38, 0, 14, h);
  });
}

function makeWallpaperTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#2C1E24';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      g.fillStyle = (x / 32) % 2 ? 'rgba(72, 38, 44, 0.45)' : 'rgba(20, 12, 16, 0.35)';
      g.fillRect(x, 0, 16, h);
    }
    g.fillStyle = 'rgba(110, 68, 56, 0.28)';
    for (let y = 32; y < h; y += 64) {
      for (let x = 32; x < w; x += 64) {
        g.beginPath();
        g.moveTo(x, y - 14);
        g.lineTo(x + 10, y);
        g.lineTo(x, y + 14);
        g.lineTo(x - 10, y);
        g.closePath();
        g.fill();
      }
    }
  });
}

function makeDialFaceTex(mirrored = false) {
  return canvasTex(512, 280, (g, w, h) => {
    // Brass plate background
    g.fillStyle = '#8F7038';
    g.fillRect(0, 0, w, h);

    const cx = w / 2, cy = h - 32;
    const outerR = 224, innerR = 148;

    // Cream vintage inner dial arc for 1..12, leaving the 13th slot as blank brass
    g.fillStyle = '#CFC3A4';
    g.beginPath();
    g.arc(cx, cy, outerR, Math.PI, 0, false);
    g.closePath();
    g.fill();

    // Blank brass wedge over the 13 position on the right (or left when mirrored)
    g.fillStyle = '#8B6D36';
    g.beginPath();
    g.moveTo(cx, cy);
    if (!mirrored) {
      g.arc(cx, cy, outerR + 4, -0.37, 0.05, false);
    } else {
      g.arc(cx, cy, outerR + 4, Math.PI - 0.05, Math.PI + 0.37, false);
    }
    g.closePath();
    g.fill();

    // Inner brass hub semicircle
    g.fillStyle = '#73582A';
    g.beginPath();
    g.arc(cx, cy, innerR * 0.42, Math.PI, 0, false);
    g.closePath();
    g.fill();

    // Outer brass border ring
    g.strokeStyle = '#523D1B';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(cx, cy, outerR - 4, Math.PI, 0, false);
    g.stroke();

    // Tick marks and numbers 1..12 (13th position stays blank brass!)
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let f = 1; f <= 12; f++) {
      const baseTheta = ((165 - (f - 1) * 12.45) * Math.PI) / 180;
      const theta = mirrored ? Math.PI - baseTheta : baseTheta;
      const tx1 = cx + Math.cos(theta) * (outerR - 14);
      const ty1 = cy - Math.sin(theta) * (outerR - 14);
      const tx2 = cx + Math.cos(theta) * (outerR - 28);
      const ty2 = cy - Math.sin(theta) * (outerR - 28);
      g.strokeStyle = '#2B1F12';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(tx1, ty1);
      g.lineTo(tx2, ty2);
      g.stroke();

      const nx = cx + Math.cos(theta) * (outerR - 50);
      const ny = cy - Math.sin(theta) * (outerR - 50);
      g.fillStyle = '#1E150C';
      g.font = '700 28px Georgia, "Times New Roman", serif';
      g.fillText(String(f), nx, ny);
    }
  });
}

function makePanelPlateTex(mirrored = false) {
  return canvasTex(384, 780, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#9E7D42');
    grad.addColorStop(0.5, '#856734');
    grad.addColorStop(1, '#6B5126');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    g.strokeStyle = '#3B2B14';
    g.lineWidth = 10;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.strokeStyle = '#B89756';
    g.lineWidth = 3;
    g.strokeRect(18, 18, w - 36, h - 36);

    // Map local (-0.19..+0.19, -0.39..+0.39) to canvas (0..w, h..0)
    const toX = (lx) => (mirrored ? (0.5 - lx / 0.38) * w : (0.5 + lx / 0.38) * w);
    const toY = (ly) => (0.5 - ly / 0.78) * h;

    // 1..12 labels beside/below button wells (bottom row 1,2 up to top row 11,12)
    g.fillStyle = '#1C140A';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 22px Georgia, "Times New Roman", serif';
    for (let f = 1; f <= 12; f++) {
      const row = 5 - Math.floor((f - 1) / 2); // row 5 = 1,2; row 0 = 11,12
      const col = (f - 1) % 2;
      const lx = col === 0 ? -0.07 : 0.07;
      const ly = 0.215 - row * 0.068;
      // Dark button bezel ring
      const cx = toX(lx), cy = toY(ly);
      g.fillStyle = '#2A1E0F';
      g.beginPath();
      g.arc(cx, cy, 22, 0, Math.PI * 2);
      g.fill();
    }

    // Unlabeled 13 bezel directly above 12 (no number)
    const x13 = toX(0.07), y13 = toY(0.302);
    g.fillStyle = '#2A1E0F';
    g.beginPath();
    g.arc(x13, y13, 24, 0, Math.PI * 2);
    g.fill();

    // OPEN & CLOSE plaque labels
    const openX = toX(-0.075), closeX = toX(0.075), btnY = toY(-0.22);
    for (const [bx, label] of [[openX, 'OPEN'], [closeX, 'CLOSE']]) {
      g.fillStyle = '#24190C';
      g.fillRect(bx - 54, btnY - 22, 108, 44);
      g.strokeStyle = '#C8A55E';
      g.lineWidth = 3;
      g.strokeRect(bx - 54, btnY - 22, 108, 44);
      g.fillStyle = '#F5ECD8';
      g.font = '700 22px Georgia, "Times New Roman", serif';
      g.fillText(label, bx, btnY + 1);
    }
  });
}

/**
 * Vintage hotel elevator car: 2.4 wide x 2.4 deep x 2.8 high.
 * Set mirrored=true for the reflected duplicate behind z = +1.2.
 */
export function makeElevatorCar({ mirrored = false } = {}) {
  const root = new THREE.Group();
  const zSign = mirrored ? -1 : 1;
  const zAt = (z) => (mirrored ? 2 * MIRROR_Z - z : z);

  const woodTex = makeWoodTex();
  const carpetTex = makeCarpetTex();
  carpetTex.repeat.set(2, 2);
  carpetTex.wrapS = carpetTex.wrapT = THREE.RepeatWrapping;

  const woodMat = stdMat('#FFFFFF', { map: woodTex, roughness: 0.72, metalness: 0.04 });
  const darkWoodMat = stdMat('#261710', { roughness: 0.75 });
  const brassMat = stdMat('#9E7C40', { roughness: 0.36, metalness: 0.72 });
  const darkBrassMat = stdMat('#6A5226', { roughness: 0.44, metalness: 0.65 });
  const carpetMat = stdMat('#FFFFFF', { map: carpetTex, roughness: 0.94, metalness: 0.0 });

  // Floor (2.4 x 2.4)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.08, 2.44), carpetMat);
  floor.position.set(0, -0.04, zAt(0));
  floor.receiveShadow = true;
  root.add(floor);

  // Ceiling (2.4 x 2.4)
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.08, 2.44), darkWoodMat);
  ceil.position.set(0, 2.84, zAt(0));
  root.add(ceil);

  // Warm recessed ceiling light panel
  const panelFrame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 1.36), darkBrassMat);
  panelFrame.position.set(0, 2.79, zAt(0));
  root.add(panelFrame);

  const ceilPanelMat = new THREE.MeshStandardMaterial({
    color: '#FFE0AE',
    emissive: new THREE.Color('#FFC67B'),
    emissiveIntensity: 1.8,
    roughness: 0.3,
  });
  const ceilPanel = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.04, 1.22), ceilPanelMat);
  ceilPanel.position.set(0, 2.775, zAt(0));
  root.add(ceilPanel);

  const ceilLight = new THREE.PointLight('#FFD49A', 1.25, 8.5, 1.35);
  ceilLight.position.set(0, 2.65, zAt(0));
  root.add(ceilLight);

  // Side walls (x = -1.2 and x = +1.2)
  for (const sx of [-1, 1]) {
    const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.8, 2.44), woodMat);
    wallMesh.position.set(sx * 1.23, 1.4, zAt(0));
    wallMesh.receiveShadow = true;
    root.add(wallMesh);

    // Baseboard, dado rail, crown molding
    for (const [y, h, d] of [[0.06, 0.12, 0.04], [0.95, 0.06, 0.04], [2.74, 0.12, 0.04]]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(d, h, 2.4), brassMat);
      trim.position.set(sx * 1.19, y, zAt(0));
      root.add(trim);
    }
  }

  // Front wall (z = -1.2, or z = +3.6 if mirrored) with doorway opening x in [-0.66, +0.66], y in [0, 2.15]
  const fz = zAt(-1.23);
  for (const sx of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.8, 0.06), woodMat);
    jamb.position.set(sx * 0.94, 1.4, fz);
    jamb.receiveShadow = true;
    root.add(jamb);

    const vTrim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.18, 0.08), darkBrassMat);
    vTrim.position.set(sx * 0.67, 1.09, zAt(-1.19));
    root.add(vTrim);

    for (const [y, h] of [[0.06, 0.12], [0.95, 0.06], [2.74, 0.12]]) {
      const hTrim = new THREE.Mesh(new THREE.BoxGeometry(0.54, h, 0.04), brassMat);
      hTrim.position.set(sx * 0.93, y, zAt(-1.185));
      root.add(hTrim);
    }
  }
  const header = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.65, 0.06), woodMat);
  header.position.set(0, 2.475, fz);
  root.add(header);
  const lintelTrim = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 0.08), darkBrassMat);
  lintelTrim.position.set(0, 2.16, zAt(-1.19));
  root.add(lintelTrim);
  const crownFront = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.04), brassMat);
  crownFront.position.set(0, 2.74, zAt(-1.185));
  root.add(crownFront);

  // Sliding brass doors (two leaves)
  const makeDoorLeaf = (sx) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.67, 2.15, 0.045), darkBrassMat);
    body.position.y = 1.075;
    g.add(body);
    // Decorative inset brass panels
    for (const py of [0.55, 1.55]) {
      const inset = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.055), brassMat);
      inset.position.y = py;
      g.add(inset);
    }
    // Rubber/brass meeting strip
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.15, 0.06), stdMat('#2B2012', { roughness: 0.6 }));
    edge.position.set(-sx * 0.325, 1.075, 0);
    g.add(edge);
    g.position.set(sx * 0.335, 0, zAt(-1.20));
    root.add(g);
    return g;
  };
  const doorL = makeDoorLeaf(-1);
  const doorR = makeDoorLeaf(1);

  // Above the doors: Brass Semicircle Floor Dial + Needle
  const dialGroup = new THREE.Group();
  dialGroup.position.set(0, 2.44, zAt(-1.16));
  root.add(dialGroup);

  const dialRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.04, 32, 1, false, Math.PI * 0.5, Math.PI),
    brassMat
  );
  dialRim.rotation.x = Math.PI / 2;
  dialRim.position.y = -0.10;
  dialGroup.add(dialRim);

  const dialFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.36),
    stdMat('#FFFFFF', { map: makeDialFaceTex(mirrored), roughness: 0.5, metalness: 0.15 })
  );
  dialFace.position.set(0, 0.04, zSign * 0.025);
  if (mirrored) dialFace.rotation.y = Math.PI;
  dialGroup.add(dialFace);

  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, -0.098, zSign * 0.034);
  dialGroup.add(needlePivot);
  const needleArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.21, 0.008),
    stdMat('#6E1614', { roughness: 0.4, metalness: 0.2 })
  );
  needleArm.position.y = 0.095;
  needlePivot.add(needleArm);
  const needleCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.026, 0.016, 16),
    brassMat
  );
  needleCap.rotation.x = Math.PI / 2;
  needlePivot.add(needleCap);

  // Right of the doors: Brass Button Panel (x = +0.90, y = 1.32)
  const panelGroup = new THREE.Group();
  panelGroup.position.set(0.90, 1.32, zAt(-1.155));
  root.add(panelGroup);

  const panelBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.78, 0.03), darkBrassMat);
  panelGroup.add(panelBox);

  const panelFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.78),
    stdMat('#FFFFFF', { map: makePanelPlateTex(mirrored), roughness: 0.42, metalness: 0.45 })
  );
  panelFace.position.z = zSign * 0.017;
  if (mirrored) panelFace.rotation.y = Math.PI;
  panelGroup.add(panelFace);

  // 1..12 round buttons in 2 columns (1,2 at bottom .. 11,12 at top)
  const btnCapMat = stdMat('#D4C8AA', { roughness: 0.35, metalness: 0.20 });
  for (let f = 1; f <= 12; f++) {
    const row = 5 - Math.floor((f - 1) / 2);
    const col = (f - 1) % 2;
    const lx = col === 0 ? -0.07 : 0.07;
    const ly = 0.215 - row * 0.068;
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.016, 18), btnCapMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(lx, ly, zSign * 0.022);
    panelGroup.add(btn);

    // Crisp number decal on each round button
    const numTex = canvasTex(128, 128, (g) => {
      g.clearRect(0, 0, 128, 128);
      g.fillStyle = '#140D06';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '700 66px Georgia, serif';
      g.fillText(String(f), 64, 68);
    });
    const numPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.034, 0.034),
      new THREE.MeshBasicMaterial({ map: numTex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })
    );
    numPlane.position.set(lx, ly, zSign * 0.032);
    if (mirrored) numPlane.rotation.y = Math.PI;
    panelGroup.add(numPlane);
  }

  // Unlabeled 13 button above 12 (own separate round button + tight red glow)
  const btn13Collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.023, 0.023, 0.012, 18),
    stdMat('#2A1E0F', { roughness: 0.45, metalness: 0.5 })
  );
  btn13Collar.rotation.x = Math.PI / 2;
  btn13Collar.position.set(0.07, 0.302, zSign * 0.020);
  panelGroup.add(btn13Collar);

  const btn13Mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.28, 0.16, 0.12), toneMapped: false });
  const btn13 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.020, 18), btn13Mat);
  btn13.rotation.x = Math.PI / 2;
  btn13.position.set(0.07, 0.302, zSign * 0.024);
  panelGroup.add(btn13);

  const glow13Light = new THREE.PointLight('#FF2414', 0, 0.85, 1.6);
  glow13Light.position.set(0.07, 0.302, zSign * 0.10);
  panelGroup.add(glow13Light);

  // OPEN & CLOSE button caps (raised tactile brass buttons on the plaques)
  const openBtn = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.038, 0.016), brassMat);
  openBtn.position.set(-0.075, -0.22, zSign * 0.02);
  panelGroup.add(openBtn);
  const closeBtn = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.038, 0.016), brassMat);
  closeBtn.position.set(0.075, -0.22, zSign * 0.02);
  panelGroup.add(closeBtn);

  // Brass Lever box below-right of panel (x = +1.05, y = 1.00, z = -1.10)
  const leverBox = new THREE.Group();
  leverBox.position.set(1.04, 1.00, zAt(-1.11));
  root.add(leverBox);
  const leverBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.08), darkBrassMat);
  leverBox.add(leverBase);
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0, 0, zSign * 0.04);
  leverBox.add(leverPivot);
  const leverRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 12), brassMat);
  leverRod.rotation.x = zSign * (Math.PI / 2 - 0.35);
  leverRod.position.set(0, 0.06, zSign * 0.09);
  leverPivot.add(leverRod);
  const leverGrip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.09, 12),
    stdMat('#22120E', { roughness: 0.5 })
  );
  leverGrip.rotation.z = Math.PI / 2;
  leverGrip.position.set(0, 0.12, zSign * 0.16);
  leverPivot.add(leverGrip);

  // Left Wall: Black Wall Phone (x = -1.14, y = 1.44, z = -0.40) + dedicated warm wall light
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(-1.14, 1.44, zAt(-0.40));
  root.add(phoneGroup);
  const phoneBackplate = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.34, 0.24), brassMat);
  phoneBackplate.position.set(-0.045, 0, 0);
  phoneGroup.add(phoneBackplate);
  const phoneMat = stdMat('#23242A', { roughness: 0.28, metalness: 0.22 });
  const phoneBox = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.26, 0.18), phoneMat);
  phoneGroup.add(phoneBox);
  const phoneDialRim = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.018, 18), brassMat);
  phoneDialRim.rotation.z = Math.PI / 2;
  phoneDialRim.position.set(0.052, -0.02, 0);
  phoneGroup.add(phoneDialRim);
  const phoneDialCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.022, 16), stdMat('#D9CCA8', { roughness: 0.4 }));
  phoneDialCenter.rotation.z = Math.PI / 2;
  phoneDialCenter.position.set(0.054, -0.02, 0);
  phoneGroup.add(phoneDialCenter);
  const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.042, 0.13), brassMat);
  cradle.position.set(0.055, 0.115, 0);
  phoneGroup.add(cradle);

  // Coiled phone cord hanging under the wall phone box
  for (let ci = 0; ci < 14; ci++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0045, 8, 14), phoneMat);
    coil.rotation.x = Math.PI / 2 + 0.15;
    coil.position.set(0.032 + Math.sin(ci * 0.4) * 0.008, -0.14 - ci * 0.022, zSign * (0.02 + ci * 0.003));
    phoneGroup.add(coil);
  }

  const phoneLight = new THREE.PointLight('#FFE2B8', 0.55, 1.1, 1.3);
  phoneLight.position.set(-0.85, 1.56, zAt(-0.40));
  root.add(phoneLight);

  // Cradled handset (hidden when ME lifts it)
  const cradledHandset = makePhoneHandset();
  cradledHandset.position.set(0.088, 0.09, 0);
  cradledHandset.rotation.set(0, 0, -0.08);
  phoneGroup.add(cradledHandset);

  // Back wall frame around the mirror (at z = MIRROR_Z = 1.2)
  if (!mirrored) {
    for (const sx of [-1, 1]) {
      const mStile = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.8, 0.06), woodMat);
      mStile.position.set(sx * 1.13, 1.4, MIRROR_Z);
      root.add(mStile);
      const bEdge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.58, 0.07), brassMat);
      bEdge.position.set(sx * 1.05, 1.4, MIRROR_Z);
      root.add(bEdge);
    }
    const mBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.06), woodMat);
    mBase.position.set(0, 0.07, MIRROR_Z);
    root.add(mBase);
    const mTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.06), woodMat);
    mTop.position.set(0, 2.73, MIRROR_Z);
    root.add(mTop);
    for (const [y, h] of [[0.13, 0.04], [2.67, 0.04]]) {
      const bBar = new THREE.Mesh(new THREE.BoxGeometry(2.14, h, 0.07), brassMat);
      bBar.position.set(0, y, MIRROR_Z);
      root.add(bBar);
    }

    // Subtle mirror glass sheen plane so it clearly reads as glass
    const glassTex = canvasTex(512, 640, (g, w, h) => {
      g.fillStyle = 'rgba(130, 165, 170, 0.10)';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(220, 240, 245, 0.07)';
      g.beginPath();
      g.moveTo(40, 0); g.lineTo(130, 0); g.lineTo(0, 220); g.lineTo(0, 110); g.closePath(); g.fill();
      g.beginPath();
      g.moveTo(310, 0); g.lineTo(355, 0); g.lineTo(0, 480); g.lineTo(0, 420); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(210, 230, 235, 0.18)';
      g.lineWidth = 6;
      g.strokeRect(4, 4, w - 8, h - 8);
    });
    const mirrorGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.54),
      new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    mirrorGlass.position.set(0, 1.4, MIRROR_Z);
    root.add(mirrorGlass);
  }

  return {
    root,
    open(k) {
      const kk = clamp01(k);
      const slide = 0.54 * smooth(kk);
      doorL.position.x = -0.335 - slide;
      doorR.position.x = 0.335 + slide;
    },
    setFloor(f) {
      const ff = Math.max(1, Math.min(13, f));
      const baseTheta = ((165 - (ff - 1) * 12.45) * Math.PI) / 180;
      if (!mirrored) {
        needlePivot.rotation.z = baseTheta - Math.PI / 2;
      } else {
        needlePivot.rotation.z = -(baseTheta - Math.PI / 2);
      }
    },
    setGlow13(k) {
      const kk = clamp01(k);
      if (kk <= 0.01) {
        btn13Mat.color.setRGB(0.28, 0.16, 0.12);
        glow13Light.intensity = 0;
      } else {
        btn13Mat.color.setRGB(1.85 * kk, 0.18 * kk, 0.12 * kk);
        glow13Light.intensity = 0.48 * kk;
      }
    },
    setLever(ang) {
      leverPivot.rotation.z = mirrored ? -ang : ang;
    },
    setLight(level) {
      const lv = Math.max(0.05, level);
      ceilLight.intensity = 1.25 * lv;
      ceilPanelMat.emissiveIntensity = 1.8 * lv;
      phoneLight.intensity = 0.55 * lv;
    },
    setPhoneOnHook(on) {
      cradledHandset.visible = !!on;
    },
  };
}

/**
 * Vintage black wall-phone handset (used in cradle & in POV operator hand).
 */
export function makePhoneHandset() {
  const g = new THREE.Group();
  const mat = stdMat('#23242A', { roughness: 0.28, metalness: 0.22 });
  const rimMat = stdMat('#8F7038', { roughness: 0.38, metalness: 0.65 });
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.19, 0.038), mat);
  g.add(grip);
  for (const py of [0.088, -0.088]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.052, 14), mat);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(-0.025, py, 0);
    g.add(cap);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.008, 14), rimMat);
    ring.rotation.z = Math.PI / 2;
    ring.position.set(-0.048, py, 0);
    g.add(ring);
  }
  return g;
}

/**
 * Floor 13 Hallway beyond the elevator doors (z = -1.2 to z = -11.0, or mirrored beyond z = +3.6).
 * Dark red carpet, dim blooming sconces, dark wallpaper, one door ajar at end with warm light.
 */
export function makeFloor13Hallway({ mirrored = false } = {}) {
  const root = new THREE.Group();
  const zAt = (z) => (mirrored ? 2 * MIRROR_Z - z : z);
  const carpetTex = makeHallCarpetTex();
  carpetTex.wrapS = carpetTex.wrapT = THREE.RepeatWrapping;
  carpetTex.repeat.set(1, 5);
  const wallTex = makeWallpaperTex();
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  wallTex.repeat.set(4, 1);

  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.08, 10.2),
    stdMat('#FFFFFF', { map: carpetTex, roughness: 0.95 })
  );
  carpet.position.set(0, -0.04, zAt(-6.3));
  carpet.receiveShadow = true;
  root.add(carpet);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 10.2), stdMat('#120C0E', { roughness: 0.9 }));
  ceiling.position.set(0, 2.84, zAt(-6.3));
  root.add(ceiling);

  const wallMat = stdMat('#FFFFFF', { map: wallTex, roughness: 0.88 });
  for (const sx of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.84, 10.2), wallMat);
    wall.position.set(sx * 1.38, 1.4, zAt(-6.3));
    root.add(wall);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 10.2), stdMat('#241210', { roughness: 0.8 }));
    trim.position.set(sx * 1.33, 0.07, zAt(-6.3));
    root.add(trim);
  }

  // Warm blooming wall sconces along the corridor
  const sconceMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.15, 0.42), toneMapped: false });
  const sconceShadeMat = stdMat('#422518', { roughness: 0.5, metalness: 0.4 });
  for (const sz of [-3.4, -6.4, -9.2]) {
    for (const sx of [-1, 1]) {
      const sg = new THREE.Group();
      sg.position.set(sx * 1.29, 1.78, zAt(sz));
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.20, 0.12), sconceShadeMat);
      sg.add(back);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), sconceMat);
      bulb.position.set(-sx * 0.055, 0.04, 0);
      sg.add(bulb);
      root.add(sg);
    }
    const sl = new THREE.PointLight('#FF984C', 2.8, 7.5, 1.2);
    sl.position.set(0, 1.85, zAt(sz));
    root.add(sl);
  }

  // End wall at z = -11.0 with one door ajar and warm light spilling out
  const endWallL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.84, 0.12), wallMat);
  endWallL.position.set(-0.96, 1.4, zAt(-11.0));
  root.add(endWallL);
  const endWallR = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.84, 0.12), wallMat);
  endWallR.position.set(0.96, 1.4, zAt(-11.0));
  root.add(endWallR);
  const endHeader = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.12), wallMat);
  endHeader.position.set(0, 2.48, zAt(-11.0));
  root.add(endHeader);

  // Warm interior room backing behind the ajar door
  const warmRoom = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 2.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.02, 0.52), toneMapped: false, side: THREE.DoubleSide })
  );
  warmRoom.position.set(0, 1.06, zAt(-11.45));
  root.add(warmRoom);

  // Ajar door swung slightly open
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.52, 0, zAt(-10.95));
  doorPivot.rotation.y = mirrored ? -0.58 : 0.58;
  const doorSlab = new THREE.Mesh(new THREE.BoxGeometry(1.04, 2.12, 0.06), stdMat('#2B1612', { roughness: 0.7 }));
  doorSlab.position.set(0.52, 1.06, 0);
  doorPivot.add(doorSlab);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), stdMat('#A58442', { roughness: 0.35, metalness: 0.7 }));
  knob.position.set(0.92, 1.0, mirrored ? -0.05 : 0.05);
  doorPivot.add(knob);
  root.add(doorPivot);

  const warmSpill = new THREE.PointLight('#FFB85C', 6.5, 10.5, 1.15);
  warmSpill.position.set(0.15, 1.25, zAt(-10.35));
  root.add(warmSpill);

  const floorSpill = new THREE.PointLight('#FFC470', 4.0, 7.5, 1.2);
  floorSpill.position.set(0.10, 0.45, zAt(-10.0));
  root.add(floorSpill);

  return root;
}

// ---------- Floor 13 Custom Faces & Cast ----------

const f13FaceCache = {};
function f13FaceTex(expr, iris = '#4A3222') {
  const key = expr + iris;
  if (f13FaceCache[key]) return f13FaceCache[key];
  const tex = canvasTex(576, 512, (g, cw, ch) => {
    const cx = cw / 2, ey = ch * 0.44, dx = 92;
    const ell = (x, y, rx, ry, col) => {
      g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill();
    };
    const st = (w, fn) => {
      g.strokeStyle = '#151515'; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); fn(); g.stroke();
    };

    if (expr === 'mirror_man') {
      // Pale grey face, NO eyes, wide unsettling black smile
      const my = ch * 0.65;
      g.fillStyle = '#08080A';
      g.beginPath();
      g.moveTo(cx - 188, my - 52);
      g.quadraticCurveTo(cx, my + 142, cx + 188, my - 52);
      g.quadraticCurveTo(cx, my + 24, cx - 188, my - 52);
      g.closePath();
      g.fill();
      return;
    }

    if (expr === 'calm_smile') {
      // Grandma: serene slightly hooded eyes + gentle distant smile + soft lashes
      for (const s of [-1, 1]) {
        const x = cx + s * dx;
        ell(x, ey + 6, 40, 32, '#fff');
        ell(x, ey + 10, 24, 24, iris);
        ell(x, ey + 12, 11, 11, '#111');
        ell(x + 7, ey - 2, 5, 5, '#fff');
        // Calm upper eyelid & thin soft brow
        st(9, () => { g.moveTo(x - 42, ey - 4); g.quadraticCurveTo(x, ey - 22, x + 42, ey - 4); });
        st(6, () => { g.moveTo(x - 32, ey - 42); g.quadraticCurveTo(x, ey - 50, x + 32, ey - 42); });
      }
      const my = ch * 0.74;
      st(7, () => { g.arc(cx, my - 26, 36, 0.22 * Math.PI, 0.78 * Math.PI); });
    } else if (expr === 'curious') {
      // Kid: bright inquisitive eyes, slightly raised brows, small open 'o'/parted mouth
      for (const s of [-1, 1]) {
        const x = cx + s * dx;
        ell(x, ey, 44, 58, '#fff');
        ell(x, ey + 4, 30, 44, iris);
        ell(x, ey + 6, 13, 19, '#111');
        ell(x + 9, ey - 12, 8, 9, '#fff');
        st(9, () => g.ellipse(x, ey, 45, 59, 0, 1.12 * Math.PI, 1.88 * Math.PI));
        st(7, () => { g.moveTo(x - 32, ey - 66); g.quadraticCurveTo(x, ey - 80, x + 32, ey - 68); });
      }
      const my = ch * 0.74;
      g.fillStyle = '#2A1418';
      g.beginPath();
      g.ellipse(cx, my + 2, 14, 15, 0, 0, Math.PI * 2);
      g.fill();
    } else if (expr === 'worried') {
      for (const s of [-1, 1]) {
        const x = cx + s * dx;
        ell(x, ey + 2, 44, 54, '#fff');
        st(8, () => g.ellipse(x, ey + 2, 44, 54, 0, 0, Math.PI * 2));
        ell(x, ey + 6, 22, 30, iris);
        ell(x, ey + 8, 10, 13, '#111');
        ell(x + 6, ey - 8, 6, 7, '#fff');
        st(9, () => { g.moveTo(x - s * 40, ey - 58); g.quadraticCurveTo(x, ey - 68, x + s * 38, ey - 82); });
      }
      const my = ch * 0.75;
      st(7, () => {
        g.moveTo(cx - 32, my + 8);
        g.quadraticCurveTo(cx, my - 12, cx + 32, my + 8);
      });
    } else if (expr === 'scared') {
      for (const s of [-1, 1]) {
        const x = cx + s * dx;
        ell(x, ey, 46, 66, '#fff');
        st(8, () => g.ellipse(x, ey, 46, 66, 0, 0, Math.PI * 2));
        ell(x, ey + 3, 14, 18, iris);
        ell(x, ey + 3, 7, 9, '#111');
        ell(x + 5, ey - 8, 5, 6, '#fff');
        st(9, () => { g.moveTo(x - s * 40, ey - 64); g.quadraticCurveTo(x, ey - 76, x + s * 38, ey - 88); });
      }
      const my = ch * 0.75;
      g.fillStyle = '#2A1418';
      g.beginPath();
      g.ellipse(cx, my + 4, 24, 22, 0, 0, Math.PI * 2);
      g.fill();
    }
  });
  f13FaceCache[key] = tex;
  return tex;
}

function attachF13Faces(c, iris) {
  const faceMesh = c.head.children.find((m) => m.geometry && m.geometry.type === 'PlaneGeometry');
  const orig = c.setFace;
  c.setFace = (e) => {
    if (e === 'calm_smile' || e === 'curious' || e === 'worried' || e === 'scared' || e === 'mirror_man') {
      if (faceMesh) faceMesh.material.map = f13FaceTex(e, iris);
    } else {
      orig(e);
    }
  };
  return faceMesh;
}

function colorLowerArms(c, color) {
  for (const arm of [c.armL, c.armR]) {
    if (arm.children[1]) arm.children[1].material = new THREE.MeshToonMaterial({ color });
  }
}

function addLongSleeves(c, color, cuffColor = null) {
  for (const arm of [c.armL, c.armR]) {
    const sleeve = rbox(0.54, 0.72, 0.54, color, { radius: 0.08 });
    sleeve.position.set(0, -1.24, 0);
    arm.add(sleeve);
    if (cuffColor) {
      const btn = rbox(0.1, 0.1, 0.1, cuffColor, { radius: 0.02 });
      btn.position.set(0.28, -1.46, 0.1);
      arm.add(btn);
    }
  }
}

/**
 * ME (Operator) full-body avatar, seen ONLY in the mirror.
 */
export function makeOperatorFull() {
  const c = avatar({ shirt: '#5C1822', pants: '#2B161B', shoe: '#18181E', cap: '#5C1822', iris: '#3A261A' });
  animeHair(c, '#261D18', 'short');
  addLongSleeves(c, '#5C1822', '#C8A048');
  colorLowerArms(c, '#E8E4DC'); // white gloves
  // Brass uniform buttons down the front of maroon jacket
  for (const by of [0.45, 0.85, 1.25, 1.65]) {
    const b = rbox(0.12, 0.12, 0.1, '#C8A048', { radius: 0.03 });
    b.position.set(0, by, 0.44);
    c.torso.add(b);
  }
  // Gold cap band & badge
  const band = rbox(1.26, 0.1, 1.22, '#C8A048', { radius: 0.03 });
  band.position.set(0, 1.24, 0);
  c.head.add(band);

  attachF13Faces(c, '#3A261A');
  toonify(c.root);
  c.baseScale = 0.34;
  c.root.scale.setScalar(0.34);
  return c;
}

/**
 * POV Operator arms/hands (maroon sleeves, brass buttons, white gloves).
 */
export function makeOperatorHands() {
  const root = new THREE.Group();
  const makeArm = (side) => {
    const g = new THREE.Group();
    // Arm extends forward along -Z from elbow (z = 0) to wrist/hand (z = -0.58)
    const sleeve = rbox(0.13, 0.13, 0.42, '#5C1822', { radius: 0.025 });
    sleeve.position.set(0, 0, -0.21);
    g.add(sleeve);
    for (const bz of [-0.35, -0.39]) {
      const btn = rbox(0.024, 0.024, 0.024, '#C8A048', { radius: 0.008 });
      btn.position.set(side * 0.068, 0.02, bz);
      g.add(btn);
    }
    const glove = new THREE.Group();
    glove.position.set(0, 0, -0.43);
    g.add(glove);
    const palm = rbox(0.115, 0.095, 0.14, '#E8E4DC', { radius: 0.022 });
    palm.position.set(0, 0, -0.07);
    glove.add(palm);
    const fingers = rbox(0.105, 0.075, 0.09, '#E2DDD4', { radius: 0.018 });
    fingers.position.set(0, -0.01, -0.155);
    glove.add(fingers);
    const thumb = rbox(0.042, 0.045, 0.09, '#E8E4DC', { radius: 0.012 });
    thumb.position.set(-side * 0.065, 0.02, -0.08);
    thumb.rotation.y = side * 0.35;
    glove.add(thumb);
    return { g, glove, fingers };
  };
  const left = makeArm(-1);
  const right = makeArm(1);
  root.add(left.g, right.g);
  toonify(root);
  return { root, left, right };
}

/**
 * KID: girl about 8, yellow raincoat with hood down, two dark braids, small brown suitcase.
 */
export function makeKid({ mirrored = false } = {}) {
  const c = avatar({ shirt: '#C99B28', pants: '#262A34', shoe: '#1D1E24', iris: '#4A301C' });
  addLongSleeves(c, '#C99B28');

  // Flared raincoat skirt & front placket
  const skirt = rbox(1.66, 0.78, 0.96, '#C99B28', { radius: 0.16 });
  skirt.position.set(0, 0.18, 0);
  c.torso.add(skirt);
  const placket = rbox(0.18, 1.9, 0.1, '#B3861E', { radius: 0.03 });
  placket.position.set(0, 0.88, 0.44);
  c.torso.add(placket);
  // Hood down resting behind shoulders
  const hood = rbox(1.26, 0.42, 0.56, '#B88C20', { radius: 0.12 });
  hood.position.set(0, 1.84, -0.44);
  hood.rotation.x = 0.25;
  c.torso.add(hood);

  // Dark hair cap, bangs, and two dark braids
  const h = c.head, hcol = '#221A18';
  const cap = rbox(1.28, 0.46, 1.24, hcol, { radius: 0.2 });
  cap.position.set(0, 1.42, -0.02);
  h.add(cap);
  const backH = rbox(1.24, 0.86, 0.34, hcol, { radius: 0.14 });
  backH.position.set(0, 0.98, -0.48);
  h.add(backH);
  for (const bx of [-0.36, -0.12, 0.12, 0.36]) {
    const bang = rbox(0.24, 0.3, 0.22, hcol, { radius: 0.06 });
    bang.position.set(bx, 1.26, 0.52);
    h.add(bang);
  }
  for (const sx of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const seg = rbox(0.26 - j * 0.025, 0.28, 0.26 - j * 0.025, hcol, { radius: 0.09 });
      seg.position.set(sx * (0.64 + j * 0.03), 0.86 - j * 0.26, -0.12 - j * 0.05);
      h.add(seg);
    }
    const tie = rbox(0.22, 0.09, 0.22, '#B33B2E', { radius: 0.03 });
    tie.position.set(sx * 0.72, 0.02, -0.26);
    h.add(tie);
  }

  // Small brown suitcase in left hand (or right hand when mirrored!)
  const caseGroup = new THREE.Group();
  const caseBody = rbox(0.28, 0.68, 0.92, '#6A4426', { radius: 0.06 });
  caseBody.position.set(0, -0.42, 0);
  caseGroup.add(caseBody);
  const caseHandle = rbox(0.08, 0.16, 0.32, '#3B2514', { radius: 0.02 });
  caseHandle.position.set(0, -0.02, 0);
  caseGroup.add(caseHandle);
  const caseStrap = rbox(0.3, 0.68, 0.1, '#4B2F18', { radius: 0.02 });
  caseStrap.position.set(0, -0.42, 0.22);
  caseGroup.add(caseStrap);
  caseGroup.position.set(mirrored ? -0.1 : 0.1, -1.96, 0.05);
  (mirrored ? c.armR : c.armL).add(caseGroup);

  attachF13Faces(c, '#4A301C');
  toonify(c.root);
  c.baseScale = 0.24;
  c.root.scale.setScalar(0.24);
  return c;
}

/**
 * GRANDMA: grey bun, long green coat, pearl necklace, calm distant smile.
 */
export function makeGrandma() {
  const c = avatar({ shirt: '#3B5240', pants: '#27292E', shoe: '#1E1D22', iris: '#4B555E' });
  addLongSleeves(c, '#3B5240');

  // Long green coat skirt reaching below knees
  const coatSkirt = rbox(1.68, 1.38, 0.98, '#3B5240', { radius: 0.16 });
  coatSkirt.position.set(0, -0.32, 0);
  c.torso.add(coatSkirt);
  const lapel = rbox(0.92, 0.42, 0.92, '#2F4334', { radius: 0.08 });
  lapel.position.set(0, 1.82, 0.02);
  c.torso.add(lapel);

  // Pearl necklace around upper chest/collar
  for (let i = -3; i <= 3; i++) {
    const ang = i * 0.24;
    const pearl = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 8),
      new THREE.MeshToonMaterial({ color: '#E8E3D8' })
    );
    pearl.position.set(Math.sin(ang) * 0.44, 1.94 - Math.cos(ang) * 0.12, 0.44);
    c.torso.add(pearl);
  }

  // Mid-grey hair & round bun at back
  const hcol = '#9a9a9a';
  const hairCap = rbox(1.26, 0.46, 1.22, hcol, { radius: 0.2 });
  hairCap.position.set(0, 1.4, -0.02);
  c.head.add(hairCap);
  const backH = rbox(1.22, 0.88, 0.36, hcol, { radius: 0.16 });
  backH.position.set(0, 0.96, -0.46);
  c.head.add(backH);
  for (const sx of [-1, 1]) {
    const sideH = rbox(0.2, 0.65, 0.84, hcol, { radius: 0.08 });
    sideH.position.set(sx * 0.58, 1.05, -0.04);
    c.head.add(sideH);
  }
  const bun = rbox(0.64, 0.64, 0.58, hcol, { radius: 0.26 });
  bun.position.set(0, 1.08, -0.72);
  c.head.add(bun);

  attachF13Faces(c, '#4B555E');
  toonify(c.root);
  c.baseScale = 0.32;
  c.root.scale.setScalar(0.32);
  return c;
}

/**
 * MIRROR MAN (exists ONLY in the mirror): very tall thin blocky figure, grey suit,
 * black bowler hat, pale grey face with a wide black smile and no eyes.
 */
export function makeMirrorMan() {
  const c = avatar({ shirt: '#4A4E56', pants: '#383C44', shoe: '#181A1E', iris: '#111111' });
  addLongSleeves(c, '#4A4E56');
  colorLowerArms(c, '#c9c9c4'); // pale grey hands

  // Replace head/neck skin tone with pale grey
  c.head.traverse((m) => {
    if (m.isMesh && !m.userData.ink && m.material && m.material.color && m.geometry.type !== 'PlaneGeometry') {
      m.material.color.set('#c9c9c4');
    }
  });

  // Dark tie & suit buttons
  const tie = rbox(0.20, 1.25, 0.1, '#14151A', { radius: 0.03 });
  tie.position.set(0, 1.28, 0.43);
  c.torso.add(tie);
  for (const by of [0.55, 0.90]) {
    const btn = rbox(0.11, 0.11, 0.09, '#1A1C22', { radius: 0.02 });
    btn.position.set(0, by, 0.44);
    c.torso.add(btn);
  }

  // Black bowler hat (curved brim + rounded dome crown + hatband)
  const hatMat = '#141418';
  const brim = rbox(1.56, 0.12, 1.56, hatMat, { radius: 0.05 });
  brim.position.set(0, 1.38, 0);
  c.head.add(brim);
  const crown = rbox(1.12, 0.56, 1.12, hatMat, { radius: 0.26 });
  crown.position.set(0, 1.62, 0);
  c.head.add(crown);
  const band = rbox(1.15, 0.10, 1.15, '#2E3038', { radius: 0.02 });
  band.position.set(0, 1.46, 0);
  c.head.add(band);

  // Elongated creepy index finger on both hands for pressing OPEN / CLOSE
  for (const arm of [c.armL, c.armR]) {
    const longFinger = rbox(0.14, 0.56, 0.14, '#c9c9c4', { radius: 0.04 });
    longFinger.position.set(0, -2.22, 0.08);
    arm.add(longFinger);
  }

  attachF13Faces(c, '#111111');
  c.setFace('mirror_man');
  toonify(c.root);

  // Soft cold light from the front and below so pale grey face & smile read immediately
  const coldLight = new THREE.PointLight('#C8E4FF', 1.6, 2.2, 1.2);
  coldLight.position.set(0, 3.3, 2.0);
  c.root.add(coldLight);

  c.root.traverse((m) => {
    if (m.isMesh) m.castShadow = false;
  });

  c.baseScaleX = 0.30;
  c.baseScaleY = 0.47;
  c.baseScaleZ = 0.30;
  c.root.scale.set(0.30, 0.47, 0.30);
  return c;
}
