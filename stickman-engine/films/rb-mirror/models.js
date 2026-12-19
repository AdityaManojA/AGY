// Models for The Mirror (rb-mirror), extending sl-weakest models with:
// the Stone (pedestal, glowing rune face, silver mirror reflection of Rin),
// jagged black-and-violet sky crack, towering sky monster (with swappable grinning Rin head),
// hand effects (flame hand, frost hand), speed lines, power blasts, lunch tray note, door prop, book prop.
import { THREE, rbox, canvasTex, clamp01, smooth, lerp } from '../party-town/lib.js';
import { avatar, hair as animeHair } from './anime.js';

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
