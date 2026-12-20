// Full film (~46.64 s @ 30 fps = 1400 frames, 1080x1920) for "THE FOURTH SCARECROW • Part 2" (s3-scarecrow-p2).
// Pure function of time t = frameIndex / FPS, timed to ./cues.json, with seeded randomness only.
// Reuses Style C-3D look, characters, and exterior props from ../s3d-look/kit.js and ../s3-scarecrow/kit2.js.
import * as THREE from 'three';
import {
  W_, H, FPS, clamp01, smooth, lerp, createRng, addContactShadow,
  makeAutumnTree, makeRailFence, makeGrassField, makePole, makePowerWires,
  setupSceneLook,
} from '../s3d-look/kit.js';
import {
  makeCornfield, makeBarn, makeWindmill, makeGrandpa, makeJune, makeDirtTrack,
} from '../s3-scarecrow/kit2.js';
import {
  makeKitchen, makeDuskSky, makeEmptyScarecrowPost, attachGrandpaStraw, attachGrandpaNapeHair,
  makePovDeadboltHands,
} from './kit3.js';

const BASE = './films/s3-scarecrow-p2/';

let CUES, SHOTS_BY_ID;
let glr, ctx, camera, lookRig, S, SHOTS;

const SPEAKER_COLORS = {
  GRANDPA: '#FFF3D6',
  ME: '#F8C26A',
  JUNE: '#FFB396',
};

function normalizeSpeaker(speaker = '') {
  if (speaker.startsWith('GRANDPA')) return 'GRANDPA';
  if (speaker.startsWith('JUNE')) return 'JUNE';
  if (speaker.startsWith('ME')) return 'ME';
  return speaker;
}

function parseCues() {
  SHOTS_BY_ID = Object.fromEntries(CUES.shots.map((s) => [s.id, s]));
}

function getSfxTime(name, shotStart, shotEnd) {
  for (const x of CUES.sfx) {
    if (x.name === name && x.t >= shotStart - 0.05 && x.t <= shotEnd + 0.05) return x.t;
  }
  return null;
}

function getKnockTimes(name, count, step, shotStart, shotEnd) {
  const found = CUES.sfx
    .filter((x) => x.name === name && x.t >= shotStart - 0.08 && x.t <= shotEnd + 0.08)
    .map((x) => x.t)
    .sort((a, b) => a - b);
  if (found.length >= count) return found.slice(0, count);
  const t0 = found.length > 0 ? found[0] : shotStart + 0.15;
  const out = [];
  for (let i = 0; i < count; i++) out.push(t0 + i * step);
  return out;
}

function knockEnvelope(t, knockTimes) {
  let env = 0;
  for (const kt of knockTimes) {
    const dt = t - kt;
    if (dt >= 0 && dt < 0.36) {
      env += Math.exp(-dt * 14.0) * Math.sin(dt * 54.0);
    }
  }
  return env;
}

function lampBuzzFlicker(t, buzzT) {
  if (buzzT === null || t < buzzT) return 1.0;
  const dt = t - buzzT;
  if (dt > 2.2) return 0.92 + 0.06 * Math.sin(dt * 38.0);
  const fastBuzz = Math.sin(dt * 72.0) * Math.cos(dt * 29.0);
  const dip1 = Math.exp(-Math.pow((dt - 0.16) / 0.055, 2));
  const dip2 = Math.exp(-Math.pow((dt - 0.44) / 0.065, 2));
  const dip3 = Math.exp(-Math.pow((dt - 0.78) / 0.075, 2));
  const dip4 = Math.exp(-Math.pow((dt - 1.12) / 0.050, 2));
  const surge = Math.exp(-Math.pow((dt - 0.58) / 0.045, 2)) * 0.25;
  const brownout = Math.max(dip1 * 0.82, dip2 * 0.88, dip3 * 0.78, dip4 * 0.84);
  return clamp01(0.95 - brownout + fastBuzz * 0.18 + surge) * 1.08;
}

function isBlink(t, seed = 1) {
  const period = 3.15 + (seed % 5) * 0.27;
  const phase = (t + (seed % 11) * 0.37) % period;
  return phase < 0.13;
}

function talkingMouth(t, speaker, closedShape = 'closed', shotId = null) {
  for (const line of CUES.lines) {
    const matchShot = shotId !== null ? line.shot === shotId : normalizeSpeaker(line.speaker) === speaker;
    if (matchShot && t >= line.s && t <= line.e) {
      const u = t - line.s;
      const syllable = Math.sin(u * 18.0) + 0.45 * Math.cos(u * 29.0);
      if (speaker === 'GRANDPA') {
        return syllable > 0.05 ? 'open' : 'smile';
      }
      return syllable > -0.30 ? 'open' : 'o';
    }
  }
  return closedShape;
}

// ---------- World Construction ----------
function buildWorld() {
  const scene = new THREE.Scene();

  const kitchen = makeKitchen({ floorY: 0.80 });
  scene.add(kitchen.root);

  // Exterior dusk world rotated -90 deg around Y so Part 1's -Z looks straight +X out the sink window
  const exteriorRoot = new THREE.Group();
  exteriorRoot.position.set(2.45, 0, 1.40);
  exteriorRoot.rotation.y = -Math.PI * 0.5;
  scene.add(exteriorRoot);

  const duskSky = makeDuskSky();
  exteriorRoot.add(duskSky);

  const yardGrass = makeGrassField({
    width: 72,
    length: 26,
    count: 340,
    includeCenter: true,
    groundColor: '#3f4f28',
    tuftLightness: 0.42,
    tuftSat: 0.22,
    fenceZs: [-7.3],
    excludeZBand: [-4.5, 14.0],
    seed: 511,
  });
  yardGrass.position.set(0, 0, -5.5);
  exteriorRoot.add(yardGrass);

  const farGround = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 120),
    new THREE.MeshStandardMaterial({ color: '#394524', roughness: 0.96 })
  );
  farGround.rotation.x = -Math.PI * 0.5;
  farGround.position.set(0, -0.01, -90);
  farGround.receiveShadow = true;
  exteriorRoot.add(farGround);

  const crossTrack = makeDirtTrack(74, 2.6);
  crossTrack.rotation.z = Math.PI * 0.5;
  crossTrack.position.set(0, 0.008, -11.2);
  exteriorRoot.add(crossTrack);

  const sideTrack = makeDirtTrack(84, 2.6);
  sideTrack.position.set(17.5, 0.007, -52);
  exteriorRoot.add(sideTrack);

  for (const fx of [-24, -12, 0, 12, 24]) {
    const f = makeRailFence(12);
    f.position.set(fx, 0, -12.8);
    exteriorRoot.add(f);
  }
  for (let fz = -18.8; fz >= -90.8; fz -= 12) {
    const f = makeRailFence(12);
    f.rotation.y = Math.PI * 0.5;
    f.position.set(15.6, 0, fz);
    exteriorRoot.add(f);
  }

  const barn = makeBarn();
  barn.position.set(-9.5, 0, -44.0);
  barn.rotation.y = 0.52;
  exteriorRoot.add(barn);

  const windmill = makeWindmill({ height: 9.4, wheelRadius: 1.50, headYaw: -0.45 });
  windmill.root.position.set(13.8, 0, -44.0);
  exteriorRoot.add(windmill.root);

  const cornOriginZ = -13.6;
  const corn = makeCornfield({
    width: 68,
    length: 62,
    rowStep: 0.94,
    stalkStep: 0.62,
    lodOrigin: new THREE.Vector3(0, 0, 2),
    clearings: [
      { x: -9.5, z: -44.0 - cornOriginZ, r: 8.2, mode: 'remove' },
      { x: 13.8, z: -44.0 - cornOriginZ, r: 4.4, mode: 'remove' },
      // Pockets around the three empty scarecrow crosses so they read cleanly from the window
      { x: -1.30, z: -18.5 - cornOriginZ, r: 2.0, mode: 'short', scale: 0.42 },
      { x: -1.10, z: -16.2 - cornOriginZ, r: 1.8, mode: 'short', scale: 0.52 },
      { x: 0.00, z: -20.8 - cornOriginZ, r: 2.0, mode: 'short', scale: 0.42 },
      { x: 0.00, z: -18.0 - cornOriginZ, r: 1.8, mode: 'short', scale: 0.52 },
      { x: 1.30, z: -19.0 - cornOriginZ, r: 2.0, mode: 'short', scale: 0.42 },
      { x: 1.15, z: -16.5 - cornOriginZ, r: 1.8, mode: 'short', scale: 0.52 },
    ],
    seed: 4040,
  });
  corn.position.set(0, 0, cornOriginZ);
  exteriorRoot.add(corn);

  // Three empty wooden scarecrow crosses positioned clearly in sight of the kitchen sink window
  const post1 = makeEmptyScarecrowPost({ seed: 101, postLift: 1.05 });
  post1.root.position.set(-1.30, 0, -18.5);
  post1.root.rotation.y = 0.20;
  exteriorRoot.add(post1.root);

  const post2 = makeEmptyScarecrowPost({ seed: 202, postLift: 1.02 });
  post2.root.position.set(1.30, 0, -19.0);
  post2.root.rotation.y = -0.32;
  exteriorRoot.add(post2.root);

  const post3 = makeEmptyScarecrowPost({ seed: 303, postLift: 1.15 });
  post3.root.position.set(0.00, 0, -20.8);
  post3.root.rotation.y = 0.12;
  exteriorRoot.add(post3.root);

  // Far autumn tree line & power poles
  const treeRng = createRng(8842);
  const tones = ['red', 'orange', 'amber', 'gold'];
  for (let i = 0; i < 28; i++) {
    let tx = -46 + (i / 27) * 92 + (treeRng() - 0.5) * 2.2;
    let tz = -82 - treeRng() * 18;
    if (tx > -0.2 && tx < 4.2) {
      tx = tx < 2.0 ? -1.8 - treeRng() * 2.4 : 5.2 + treeRng() * 2.4;
      tz -= 4;
    }
    const sc = 0.96 + treeRng() * 0.36;
    const tr = makeAutumnTree(300 + i * 11, {
      tone: tones[i % tones.length],
      leanX: (treeRng() - 0.5) * 0.35,
    });
    tr.position.set(tx, 0, tz);
    tr.rotation.y = treeRng() * Math.PI * 2;
    tr.scale.setScalar(sc);
    exteriorRoot.add(tr);
  }
  const polePositions = [];
  for (let pz = -54; pz >= -144; pz -= 22) {
    const pole = makePole();
    pole.position.set(19.6, 0, pz);
    exteriorRoot.add(pole);
    polePositions.push([19.6, 0, pz]);
  }
  exteriorRoot.add(makePowerWires(polePositions, 8.4));

  // ---- Cast ----
  // Grandpa Inside: sitting at the round table under the lamp, back to camera
  const grandpaInside = makeGrandpa({ skinColor: '#dda47d', beardColor: '#dedbd2' });
  grandpaInside.root.position.set(0.44, kitchen.floorY, 2.06);
  grandpaInside.root.rotation.y = 0.22;
  scene.add(grandpaInside.root);
  const grandpaStraw = attachGrandpaStraw(grandpaInside);
  attachGrandpaNapeHair(grandpaInside);
  addContactShadow(scene, 0.44, kitchen.floorY + 0.004, 2.06, 0.38, 0.40, 0.42);

  // Focused short-range warm lamp rim light for Grandpa's cap/ears/nape (Shots 4, 9) and collar/flannel/straw (Shot 12)
  const grandpaRim = new THREE.SpotLight('#ffb466', 0.0, 2.4, Math.PI * 0.34, 0.85, 1.4);
  grandpaRim.castShadow = false;
  scene.add(grandpaRim, grandpaRim.target);

  // Grandpa Outside: standing outside the back door (-0.66, 3.65), facing inward (-Z)
  const grandpaOutside = makeGrandpa({ skinColor: '#dda47d', beardColor: '#dedbd2' });
  grandpaOutside.root.position.set(-0.66, 0.62, 4.02);
  grandpaOutside.root.rotation.y = Math.PI;
  scene.add(grandpaOutside.root);

  // June: standing near the table in the warm lamp light, hugging her doll
  const june = makeJune({ dollHand: 'L', seed: 707 });
  june.root.position.set(1.42, kitchen.floorY, 2.48);
  june.root.rotation.y = -1.98;
  scene.add(june.root);
  const juneShadow = addContactShadow(scene, 1.42, kitchen.floorY + 0.004, 2.48, 0.26, 0.24, 0.38);

  // POV mittens turning the deadbolt on the back door (Shot 1)
  const povHands = makePovDeadboltHands();
  povHands.root.position.set(-0.32, 1.86, 3.628);
  scene.add(povHands.root);

  return {
    scene, kitchen, exteriorRoot, windmill,
    grandpaInside, grandpaStraw, grandpaRim, grandpaOutside, june, juneShadow, povHands,
  };
}

// ---------- Reusable Pose Helpers ----------
function poseGrandpaAtTable(breathe = 0, headRot = [0.05, 0.02, 0]) {
  S.grandpaInside.setPose({
    pelvisPos: [0, 0.53, -0.02],
    torso: [0.06 + breathe, 0.0, 0],
    head: headRot,
    armL: [-0.36 - breathe, 0.0, 0.08],
    forearmL: [-1.14, -0.10, -0.06],
    handL: [0.04, 0, 0.06],
    armR: [-0.72 - breathe, 0.0, -0.06],
    forearmR: [-0.86, 0.08, 0.06],
    handR: [-0.04, 0, 0.0],
    legL: [-1.52, 0.08, 0],
    shinL: [1.38, 0, 0],
    legR: [-1.52, -0.08, 0],
    shinR: [1.38, 0, 0],
  });
  S.grandpaInside.setFace({ eyes: 'normal', brows: 0, mouth: 'closed', look: [0, 0] });
}

function poseGrandpaOutsideDoor(t, shotId, closeToGlass = true) {
  S.grandpaOutside.root.visible = true;
  S.grandpaOutside.root.position.set(-0.66, 0.62, closeToGlass ? 4.02 : 4.12);
  S.grandpaOutside.root.rotation.y = Math.PI;
  // Unnaturally still: almost zero breathing, head fixed straight ahead
  S.grandpaOutside.setPose({
    pelvisPos: [0, 0.90, 0],
    torso: [0.04, 0, 0],
    head: [-0.02, 0, 0.015],
    armL: [0.04, 0, 0.10],
    forearmL: [-0.18, 0, -0.04],
    handL: [0, 0, 0],
    armR: [0.04, 0, -0.10],
    forearmR: [-0.18, 0, 0.04],
    handR: [0, 0, 0],
    legL: [0.01, 0.03, 0.02],
    shinL: [0.01, 0, 0],
    legR: [-0.01, -0.03, -0.02],
    shinR: [0.01, 0, 0],
  });
  S.grandpaOutside.setFace({
    eyes: 'normal',
    brows: 0.22,
    mouth: shotId === 8 ? talkingMouth(t, 'GRANDPA', 'smile', 8) : 'smile',
    look: [0, -0.02],
  });
}

function poseJuneHuggingDoll(t, { worried = -0.68, eyes = 'normal', mouth = 'closed', head = [0.06, -0.10, 0.03], look = [-0.28, 0.04], shiver = 0 } = {}) {
  S.june.root.visible = true;
  S.juneShadow.visible = true;
  const squeeze = 0.5 + 0.5 * Math.sin(t * 4.2);
  const breathe = Math.sin(t * 2.6) * 0.005;
  S.june.setPose({
    pelvisPos: [0, 0.55, 0],
    torso: [0.05 + breathe, 0.02, 0],
    head: [head[0], head[1] + shiver, head[2]],
    armL: [-0.38, 0.10, -0.14],
    forearmL: [-1.25, -0.48 - squeeze * 0.04, -0.30],
    handL: [0.20, 0.30 + squeeze * 0.06, -0.20],
    armR: [-0.38, -0.10, 0.14],
    forearmR: [-1.25, 0.48 + squeeze * 0.04, 0.30],
    handR: [0.20, -0.30 - squeeze * 0.06, 0.20],
    legL: [-0.04, 0.04, 0],
    shinL: [0.06, 0, 0],
    legR: [0.04, -0.04, 0],
    shinR: [0.04, 0, 0],
  });
  S.june.doll.position.set(0, -0.042, -0.022);
  S.june.doll.rotation.set(0.35, 0.15, -0.20);
  S.june.setPointingHand(S.june.handR, false);
  S.june.setFace({
    eyes: eyes === 'wide' ? 'wide' : (isBlink(t, 7) ? 'closed' : eyes),
    brows: worried,
    mouth,
    look,
  });
}

// ---------- Lighting Setup Helper (Warm Lamp + Cool Blue Dusk Fill + AO) ----------
function applyInteriorLook({
  lampPower = 1.0,
  windowPower = 1.0,
  doorBlue = 0.0,
  faceFillColor = '#7d98c4',
  faceFillIntensity = 0.25,
  faceFillPos = [0.2, 2.0, 2.2],
  ambientIntensity = 0.05,
  hemiIntensity = 0.26,
  vignette = 0.24,
} = {}) {
  lookRig.setDirectionalFog({
    coolColor: '#23324c',
    warmColor: '#7a3b34',
    glowDir: [1.0, 0.03, 0.0],
    near: 25.0,
    far: 185.0,
    glowPower: 1.4,
    warmStrength: 0.72,
  });

  lookRig.ambient.color.set('#445674');
  lookRig.ambient.intensity = ambientIntensity;
  lookRig.hemi.color.set('#5a6f9a');
  lookRig.hemi.groundColor.set('#1a1410');
  lookRig.hemi.intensity = hemiIntensity;

  // Window dusk key light streaming softly into kitchen from +X window
  lookRig.key.color.set('#5a6f9a');
  lookRig.key.intensity = 0.42 * windowPower;
  lookRig.fitSun(new THREE.Vector3(0.92, 0.34, -0.10), new THREE.Vector3(0.4, 1.5, 2.2), 4.5, 4.5, 0.5, 20);

  lookRig.faceFill.color.set(faceFillColor);
  lookRig.faceFill.intensity = faceFillIntensity;
  lookRig.faceFill.position.set(faceFillPos[0], faceFillPos[1], faceFillPos[2]);

  S.kitchen.setLampPower(lampPower);
  S.kitchen.windowFill.intensity = 3.4 * windowPower;
  S.kitchen.setDoorWindowBlue(doorBlue);

  lookRig.bloomPass.strength = 0.07;
  lookRig.bloomPass.threshold = 0.86;
  lookRig.bloomPass.radius = 0.28;
  if (lookRig.aoPass?.blendIntensity !== undefined) lookRig.aoPass.blendIntensity = 0.78;

  lookRig.gradePass.uniforms.uVignette.value = vignette;
  lookRig.gradePass.uniforms.uSaturation.value = 0.90;
  lookRig.gradePass.uniforms.uHighlightWarm.value.set(0.020, 0.008, -0.014);
  lookRig.gradePass.uniforms.uShadowCool.value.set(-0.006, -0.002, 0.010);
}

// ---------- 15 Shots ----------
function buildShots() {
  const S_ = (id) => [SHOTS_BY_ID[id].s, SHOTS_BY_ID[id].e];

  return [
    { // 1. POV: my mitten turning the deadbolt on the back door, shaking. Cover tag first 2 s.
      id: 1, t: S_(1),
      act(t, lt, dur) {
        S.povHands.root.visible = true;
        applyInteriorLook({
          lampPower: 1.15,
          windowPower: 0.85,
          doorBlue: 0.0,
          faceFillColor: '#ffbe78',
          faceFillIntensity: 0.95,
          faceFillPos: [-0.08, 2.08, 3.12],
          ambientIntensity: 0.09,
          hemiIntensity: 0.30,
        });

        const boltT = getSfxTime('bolt', SHOTS_BY_ID[1].s, SHOTS_BY_ID[1].e) ?? 0.15;
        const turnU = smooth(clamp01((t - boltT) / Math.min(1.15, dur * 0.45)));
        const angle = lerp(0.0, -Math.PI * 0.5, turnU);
        S.kitchen.setDeadbolt(angle);

        const shakeX = Math.sin(t * 34.0) * 0.0036 + Math.cos(t * 53.0) * 0.0020;
        const shakeY = Math.cos(t * 37.0) * 0.0032 + Math.sin(t * 23.0) * 0.0018;
        S.povHands.setTurn(angle, shakeX, shakeY);

        camera.fov = 40;
        camera.position.set(-0.335 + shakeX * 0.70, 1.855 + shakeY * 0.70, 3.08);
        camera.lookAt(-0.32 + shakeX * 1.15, 1.855 + shakeY * 1.15, 3.63);
      },
    },
    { // 2. Wide on the dark kitchen, Grandpa at the table under the lamp, his back to us
      id: 2, t: S_(2),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        const driftX = Math.sin(t * 1.9) * 0.003;
        const driftY = Math.cos(t * 1.5) * 0.0025;

        applyInteriorLook({
          lampPower: 1.05,
          windowPower: 1.05,
          doorBlue: 0.0,
          faceFillColor: '#5a6f9a',
          faceFillIntensity: 0.22,
          faceFillPos: [1.6, 2.3, 1.4],
          ambientIntensity: 0.05,
          hemiIntensity: 0.26,
        });

        const swayZ = Math.sin(t * 1.65) * 0.018;
        const swayX = Math.cos(t * 1.25) * 0.010;
        S.kitchen.setLampSway(swayX, swayZ);

        const breathe = Math.sin(t * 1.6) * 0.0018;
        poseGrandpaAtTable(breathe);
        poseJuneHuggingDoll(t, {
          worried: -0.64,
          mouth: 'closed',
          head: [0.05, 0.02, 0.02],
          look: [-0.24, 0.02],
        });

        camera.fov = 62;
        camera.position.set(lerp(-1.68, -1.56, push) + driftX, 2.04 + driftY, lerp(-0.18, -0.02, push));
        camera.lookAt(0.22, 1.80, 2.68);
      },
    },
    { // 3. June in the lamp light, hugging her doll, looking at his back, worried
      id: 3, t: S_(3),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        const driftX = Math.sin(t * 2.0) * 0.0025;
        const driftY = Math.cos(t * 1.6) * 0.002;

        applyInteriorLook({
          lampPower: 1.15,
          windowPower: 0.90,
          doorBlue: 0.0,
          faceFillColor: '#ffb466',
          faceFillIntensity: 0.72,
          faceFillPos: [0.68, 2.15, 2.35],
          ambientIntensity: 0.05,
          hemiIntensity: 0.28,
        });

        S.kitchen.setLampSway(Math.cos(t * 1.25) * 0.008, Math.sin(t * 1.65) * 0.014);
        poseGrandpaAtTable(Math.sin(t * 1.6) * 0.0016);
        poseJuneHuggingDoll(t, {
          worried: -0.72,
          mouth: talkingMouth(t, 'JUNE', 'closed', 3),
          head: [0.04, 0.08, 0.03],
          look: [-0.30, 0.04],
        });

        camera.fov = 38;
        camera.position.set(lerp(0.62, 0.68, push) + driftX, 1.90 + driftY, lerp(1.32, 1.42, push));
        camera.lookAt(1.42, 1.82, 2.48);
      },
    },
    { // 4. Close on the back of his head and cap, the lamp swaying
      id: 4, t: S_(4),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        const driftX = Math.sin(t * 1.7) * 0.002;
        const driftY = Math.cos(t * 1.4) * 0.002;

        applyInteriorLook({
          lampPower: 1.24,
          windowPower: 1.05,
          doorBlue: 0.0,
          faceFillColor: '#ffb466',
          faceFillIntensity: 0.45,
          faceFillPos: [0.58, 2.38, 2.35],
          ambientIntensity: 0.08,
          hemiIntensity: 0.30,
          vignette: 0.28,
        });

        // Warm lamp rim catching the top of his olive cap, ears, and white nape hair
        S.grandpaRim.color.set('#ffb86c');
        S.grandpaRim.intensity = 3.2;
        S.grandpaRim.angle = Math.PI * 0.32;
        S.grandpaRim.position.set(0.58, 2.52, 1.82);
        S.grandpaRim.target.position.set(0.44, 2.10, 2.10);
        S.grandpaRim.target.updateMatrixWorld();

        const swayZ = Math.sin(t * 2.15) * 0.032;
        const swayX = Math.cos(t * 1.55) * 0.016;
        S.kitchen.setLampSway(swayX, swayZ);
        poseGrandpaAtTable(Math.sin(t * 1.5) * 0.0015);

        camera.fov = 34;
        camera.position.set(lerp(0.32, 0.36, push) + driftX, 2.24 + driftY, lerp(1.22, 1.32, push));
        camera.lookAt(0.47, 2.16, 2.22);
      },
    },
    { // 5. POV out of the window over the sink: three empty crosses in the blue dusk field. Slow push.
      id: 5, t: S_(5),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        const driftX = Math.sin(t * 2.1) * 0.003;
        const driftY = Math.cos(t * 1.7) * 0.003;

        lookRig.setDirectionalFog({
          coolColor: '#253552',
          warmColor: '#8c3c30',
          glowDir: [1.0, 0.02, 0.0],
          near: 26.0,
          far: 175.0,
          glowPower: 1.35,
          warmStrength: 0.85,
        });
        lookRig.ambient.color.set('#3f5478');
        lookRig.ambient.intensity = 0.20;
        lookRig.hemi.color.set('#5a729e');
        lookRig.hemi.groundColor.set('#232620');
        lookRig.hemi.intensity = 0.68;
        lookRig.key.color.set('#7490c2');
        lookRig.key.intensity = 1.35;
        lookRig.fitSun(new THREE.Vector3(0.45, 0.32, -0.84), new THREE.Vector3(24.0, 1.5, 1.4), 26, 26, 2, 140);
        lookRig.faceFill.intensity = 0.0;
        S.kitchen.setLampPower(0.35);
        S.kitchen.windowFill.intensity = 2.0;

        lookRig.bloomPass.strength = 0.06;
        lookRig.gradePass.uniforms.uVignette.value = 0.24;
        lookRig.gradePass.uniforms.uHighlightWarm.value.set(0.016, 0.004, -0.010);
        lookRig.gradePass.uniforms.uShadowCool.value.set(-0.006, -0.002, 0.012);

        camera.fov = 38;
        camera.position.set(lerp(0.88, 1.18, push), 2.13 + driftY, 1.40 + driftX);
        camera.lookAt(22.0, 2.02, 1.40);
      },
    },
    { // 6. POV closer on the empty crosses
      id: 6, t: S_(6),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        const driftX = Math.sin(t * 2.3) * 0.004;
        const driftY = Math.cos(t * 1.9) * 0.003;

        lookRig.setDirectionalFog({
          coolColor: '#253552',
          warmColor: '#8c3c30',
          glowDir: [1.0, 0.02, 0.0],
          near: 26.0,
          far: 175.0,
          glowPower: 1.35,
          warmStrength: 0.85,
        });
        lookRig.ambient.color.set('#3f5478');
        lookRig.ambient.intensity = 0.26;
        lookRig.hemi.color.set('#5e77a4');
        lookRig.hemi.groundColor.set('#282a22');
        lookRig.hemi.intensity = 0.78;
        lookRig.key.color.set('#7894c6');
        lookRig.key.intensity = 1.42;
        lookRig.fitSun(new THREE.Vector3(0.45, 0.32, -0.84), new THREE.Vector3(24.0, 1.5, 1.4), 26, 26, 2, 140);
        lookRig.faceFill.intensity = 0.0;
        S.kitchen.setLampPower(0.30);
        S.kitchen.windowFill.intensity = 1.8;

        camera.fov = lerp(21.0, 19.2, push);
        camera.position.set(lerp(2.48, 3.05, push), 2.12 + driftY, 1.40 + driftX);
        camera.lookAt(22.0, 2.04, 1.40);
      },
    },
    { // 7. Back door, its little window dark. Three knocks 0.42 s apart: door shudders, deadbolt rattles.
      id: 7, t: S_(7),
      act(t) {
        applyInteriorLook({
          lampPower: 0.65,
          windowPower: 0.85,
          doorBlue: 0.0,
          faceFillColor: '#768eb8',
          faceFillIntensity: 0.38,
          faceFillPos: [-0.25, 2.04, 2.75],
          ambientIntensity: 0.06,
          hemiIntensity: 0.26,
        });

        const knocks = getKnockTimes('knock3', 3, 0.42, SHOTS_BY_ID[7].s, SHOTS_BY_ID[7].e);
        const env = knockEnvelope(t, knocks);
        S.kitchen.setDoorKnock(Math.max(-0.002, env * 0.011), env * 0.14);

        const driftX = Math.sin(t * 2.0) * 0.002;
        const driftY = Math.cos(t * 1.6) * 0.002;
        camera.fov = 42;
        camera.position.set(-0.56 + driftX + env * 0.002, 2.02 + driftY + env * 0.003, 2.12);
        camera.lookAt(-0.56, 2.02, 3.65);
      },
    },
    { // 8. Through the door's little window: Grandpa's smiling face too close to the glass, lit blue.
      id: 8, t: S_(8),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        applyInteriorLook({
          lampPower: 0.35,
          windowPower: 0.45,
          doorBlue: 1.35,
          faceFillColor: '#6f96dc',
          faceFillIntensity: 0.24,
          faceFillPos: [-0.66, 2.24, 3.55],
          ambientIntensity: 0.04,
          hemiIntensity: 0.20,
          vignette: 0.30,
        });

        poseGrandpaOutsideDoor(t, 8, true);

        camera.fov = 40;
        camera.position.set(-0.66, 2.24, lerp(2.42, 2.58, push));
        camera.lookAt(-0.66, 2.24, 4.02);
      },
    },
    { // 9. Back of Grandpa at the table, not moving.
      id: 9, t: S_(9),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        applyInteriorLook({
          lampPower: 1.18,
          windowPower: 1.05,
          doorBlue: 0.50,
          faceFillColor: '#ffb466',
          faceFillIntensity: 0.42,
          faceFillPos: [0.58, 2.35, 2.35],
          ambientIntensity: 0.08,
          hemiIntensity: 0.30,
          vignette: 0.28,
        });

        // Warm lamp rim catching top of cap, ears, white nape hair, and upper shoulders
        S.grandpaRim.color.set('#ffb86c');
        S.grandpaRim.intensity = 3.4;
        S.grandpaRim.angle = Math.PI * 0.34;
        S.grandpaRim.position.set(0.58, 2.48, 1.82);
        S.grandpaRim.target.position.set(0.44, 2.04, 2.10);
        S.grandpaRim.target.updateMatrixWorld();

        S.kitchen.setLampSway(0.004 * Math.cos(t * 1.1), 0.006 * Math.sin(t * 1.4));
        // Unnaturally still: zero head/shoulder motion
        poseGrandpaAtTable(0.0);

        camera.fov = 40;
        camera.position.set(lerp(0.28, 0.32, push), 2.12, lerp(1.04, 1.12, push));
        camera.lookAt(0.48, 2.00, 2.26);
      },
    },
    { // 10. The door again, four knocks (0.42 s apart), each a small shudder
      id: 10, t: S_(10),
      act(t) {
        applyInteriorLook({
          lampPower: 0.55,
          windowPower: 0.80,
          doorBlue: 0.70,
          faceFillColor: '#6f8ec4',
          faceFillIntensity: 0.35,
          faceFillPos: [-0.28, 2.04, 2.75],
          ambientIntensity: 0.05,
          hemiIntensity: 0.25,
        });

        poseGrandpaOutsideDoor(t, 10, false);

        const knocks = getKnockTimes('knock4', 4, 0.42, SHOTS_BY_ID[10].s, SHOTS_BY_ID[10].e);
        const env = knockEnvelope(t, knocks);
        S.kitchen.setDoorKnock(Math.max(-0.002, env * 0.012), env * 0.16);

        const driftX = Math.sin(t * 2.2) * 0.002;
        const driftY = Math.cos(t * 1.8) * 0.002;
        camera.fov = 42;
        camera.position.set(-0.56 + driftX + env * 0.0025, 2.03 + driftY + env * 0.0035, 2.12);
        camera.lookAt(-0.56, 2.03, 3.65);
      },
    },
    { // 11. June mouthing "four", terrified.
      id: 11, t: S_(11),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        applyInteriorLook({
          lampPower: 1.05,
          windowPower: 0.90,
          doorBlue: 0.45,
          faceFillColor: '#e8a878',
          faceFillIntensity: 0.62,
          faceFillPos: [0.68, 2.05, 2.20],
          ambientIntensity: 0.05,
          hemiIntensity: 0.28,
          vignette: 0.28,
        });

        S.kitchen.setLampSway(0.005 * Math.cos(t * 1.2), 0.008 * Math.sin(t * 1.5));
        const shiver = Math.sin(t * 19.0) * 0.006;
        poseJuneHuggingDoll(t, {
          worried: -0.86,
          eyes: 'wide',
          mouth: talkingMouth(t, 'JUNE', 'o', 11),
          head: [0.02, 0.16, 0.04],
          look: [0.22, 0.04],
          shiver,
        });

        camera.fov = 30;
        camera.position.set(lerp(0.62, 0.72, push), 1.88, lerp(1.64, 1.78, push));
        camera.lookAt(1.40, 1.84, 2.48);
      },
    },
    { // 12. The lamp flickers (sfx "buzz"). Slow push on his shoulder: straw pokes out of his collar.
      id: 12, t: S_(12),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        const buzzT = getSfxTime('buzz', SHOTS_BY_ID[12].s, SHOTS_BY_ID[12].e);
        const flicker = lampBuzzFlicker(t, buzzT);

        applyInteriorLook({
          lampPower: 1.25 * flicker,
          windowPower: 0.72,
          doorBlue: 0.40,
          faceFillColor: '#ffb466',
          faceFillIntensity: 0.20 * flicker,
          faceFillPos: [0.55, 2.28, 2.18],
          ambientIntensity: 0.04,
          hemiIntensity: 0.22,
          vignette: 0.30,
        });

        // Keep kitchen dark while rim-lighting his shoulder, collar flannel check, and straw from the lamp
        S.grandpaRim.color.set('#ffb466');
        S.grandpaRim.intensity = 3.6 * flicker;
        S.grandpaRim.angle = Math.PI * 0.32;
        S.grandpaRim.position.set(0.64, 2.34, 1.88);
        S.grandpaRim.target.position.set(0.40, 1.84, 2.06);
        S.grandpaRim.target.updateMatrixWorld();

        S.kitchen.setLampSway(Math.cos(t * 1.6) * 0.012, Math.sin(t * 2.1) * 0.018);
        S.grandpaStraw.setStrawVisible(true);
        poseGrandpaAtTable(Math.sin(t * 1.5) * 0.0014);

        camera.fov = 34;
        camera.position.set(lerp(0.12, 0.20, push), lerp(2.08, 2.04, push), lerp(1.36, 1.50, push));
        camera.lookAt(0.36, 1.83, 2.05);
      },
    },
    { // 13. Close-up of his hand on the tablecloth, straw sticking out of the flannel cuff.
      id: 13, t: S_(13),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        applyInteriorLook({
          lampPower: 1.25,
          windowPower: 0.65,
          doorBlue: 0.35,
          faceFillColor: '#ffb466',
          faceFillIntensity: 0.50,
          faceFillPos: [0.35, 2.12, 2.42],
          ambientIntensity: 0.05,
          hemiIntensity: 0.24,
          vignette: 0.28,
        });

        S.kitchen.setLampSway(Math.cos(t * 1.4) * 0.008, Math.sin(t * 1.8) * 0.012);
        S.grandpaStraw.setStrawVisible(true);
        poseGrandpaAtTable(0.001 * Math.sin(t * 1.4));

        S.grandpaInside.root.updateMatrixWorld(true);
        const handPos = new THREE.Vector3();
        const forearmPos = new THREE.Vector3();
        S.grandpaInside.handR.getWorldPosition(handPos);
        S.grandpaInside.forearmR.getWorldPosition(forearmPos);
        const target = handPos.clone().lerp(forearmPos, 0.20);

        camera.fov = lerp(28, 25, push);
        camera.position.set(
          target.x - lerp(0.32, 0.26, push),
          target.y + lerp(0.28, 0.23, push),
          target.z - lerp(0.24, 0.19, push)
        );
        camera.lookAt(target.x, target.y - 0.01, target.z);
      },
    },
    { // 14. POV between table (left, Grandpa's back) and door (right, face in window): both Grandpas in one frame.
      id: 14, t: S_(14),
      act(t) {
        applyInteriorLook({
          lampPower: 1.05,
          windowPower: 0.90,
          doorBlue: 1.25,
          faceFillColor: '#5a6f9a',
          faceFillIntensity: 0.22,
          faceFillPos: [-0.20, 2.10, 2.60],
          ambientIntensity: 0.05,
          hemiIntensity: 0.25,
          vignette: 0.26,
        });

        S.kitchen.setLampSway(Math.cos(t * 1.3) * 0.008, Math.sin(t * 1.7) * 0.012);
        S.grandpaStraw.setStrawVisible(true);
        poseGrandpaAtTable(0.0012 * Math.sin(t * 1.5));
        poseGrandpaOutsideDoor(t, 14, true);

        const boomT = getSfxTime('boom', SHOTS_BY_ID[14].s, SHOTS_BY_ID[14].e);
        const dt = boomT !== null ? Math.max(0, t - boomT) : 10;
        const flinch = boomT !== null && t >= boomT ? 0.007 * Math.exp(-dt * 9.0) * Math.sin(dt * 32.0) : 0.0;
        const driftX = Math.sin(t * 2.2) * 0.003;
        const driftY = Math.cos(t * 1.8) * 0.0025 + flinch;

        camera.fov = 62;
        camera.position.set(0.02 + driftX, 2.04 + driftY, -0.22);
        camera.lookAt(-0.02 + driftX * 2.0, 1.98 + driftY * 2.0, 3.20);
      },
    },
    { // 15. Hold on dark kitchen with door window lit blue + End card
      id: 15, t: S_(15),
      act(t) {
        applyInteriorLook({
          lampPower: 0.14,
          windowPower: 0.70,
          doorBlue: 1.20,
          faceFillColor: '#5a6f9a',
          faceFillIntensity: 0.16,
          faceFillPos: [-0.30, 2.08, 2.75],
          ambientIntensity: 0.03,
          hemiIntensity: 0.18,
          vignette: 0.30,
        });

        S.kitchen.setLampSway(0.004 * Math.cos(t * 1.0), 0.006 * Math.sin(t * 1.3));
        S.grandpaStraw.setStrawVisible(true);
        poseGrandpaAtTable(0.0);
        poseGrandpaOutsideDoor(t, 15, true);

        camera.fov = 60;
        camera.position.set(-0.06, 2.00, -0.15);
        camera.lookAt(-0.08, 1.98, 3.20);
      },
    },
  ];
}

function shotAt(t) {
  return SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) || SHOTS[SHOTS.length - 1];
}

function setState(t) {
  const sh = shotAt(t);
  const lt = t - sh.t[0];
  const dur = Math.max(0.01, sh.t[1] - sh.t[0]);

  S.povHands.root.visible = false;
  S.june.root.visible = false;
  S.juneShadow.visible = false;
  S.grandpaOutside.root.visible = false;
  S.grandpaStraw.setStrawVisible(false);
  S.grandpaRim.intensity = 0.0;

  S.kitchen.setDoorKnock(0, 0);
  S.kitchen.setDeadbolt(-Math.PI * 0.5);
  S.kitchen.setLampSway(0, 0);
  S.windmill.setRotorAngle(t * 0.32);

  sh.act(t, lt, dur);

  camera.updateProjectionMatrix();
  lookRig.gradePass.uniforms.uTime.value = t;
}

// ---------- Style C-3D Typography Overlays ----------
function drawSpacedText(text, cx, y, spacing) {
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const rawW = widths.reduce((a, b) => a + b, 0);
  const effSpacing = rawW + spacing * Math.max(0, chars.length - 1) > W_ - 120
    ? Math.max(1, (W_ - 120 - rawW) / Math.max(1, chars.length - 1))
    : spacing;
  const totalW = rawW + effSpacing * Math.max(0, chars.length - 1);
  let x = cx - totalW / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x, y);
    x += widths[i] + effSpacing;
  }
}

function drawCoverTag(t) {
  if (t >= 2.0) return;
  ctx.save();
  ctx.fillStyle = '#FFF3D6';
  ctx.shadowColor = 'rgba(16, 7, 3, 0.90)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;
  ctx.textBaseline = 'top';

  const topY = Math.round(H * 0.04);
  ctx.font = '600 50px Georgia, "Times New Roman", serif';
  drawSpacedText('THE FOURTH SCARECROW', W_ / 2, topY, 4);

  ctx.textAlign = 'center';
  ctx.font = '600 36px Georgia, "Times New Roman", serif';
  ctx.fillText('Part 2', W_ / 2, topY + 66);
  ctx.restore();
}

function wrapLines(text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return [text];
  const words = text.split(/\s+/);
  let best = null;
  let bestMax = Infinity;
  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(' ');
    const l2 = words.slice(i).join(' ');
    const m = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width);
    if (m <= maxWidth && m < bestMax) {
      bestMax = m;
      best = [l1, l2];
    }
  }
  if (best) return best;
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (cur && ctx.measureText(test).width > maxWidth) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawCaption(t) {
  const endCardT = typeof CUES.end_card === 'number' ? CUES.end_card : (CUES.end_card?.t ?? SHOTS_BY_ID[15].s);
  if (t >= endCardT) return;
  let active = null;
  for (let i = 0; i < CUES.lines.length; i++) {
    const line = CUES.lines[i];
    const shotEnd = SHOTS_BY_ID[line.shot]?.e ?? line.e;
    const nextStart = i + 1 < CUES.lines.length ? CUES.lines[i + 1].s : Infinity;
    const holdEnd = Math.min(shotEnd, nextStart);
    if (t >= line.s && t < holdEnd) {
      active = line;
      break;
    }
  }
  if (!active) return;

  ctx.save();
  ctx.font = '600 58px Georgia, "Times New Roman", serif';
  ctx.fillStyle = SPEAKER_COLORS[normalizeSpeaker(active.speaker)] || '#FFF3D6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(14, 6, 3, 0.92)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;

  const lines = wrapLines(active.text, 900);
  const topY = Math.round(H * 0.13);
  const lh = 72;
  lines.forEach((ln, idx) => ctx.fillText(ln, W_ / 2, topY + idx * lh));
  ctx.restore();
}

function drawEndCard() {
  ctx.fillStyle = 'rgba(10, 12, 18, 0.35)';
  ctx.fillRect(0, 0, W_, H);

  ctx.save();
  ctx.shadowColor = 'rgba(14, 6, 3, 0.92)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;

  const title = (typeof CUES.end_card === 'object' && CUES.end_card?.title) || 'Who do you trust?';
  ctx.font = '700 72px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#FFF3D6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(title, W_ / 2, Math.round(H * 0.22));

  ctx.font = '600 60px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  const opts = [
    ['A', ' \u00B7 Grandpa inside'],
    ['B', ' \u00B7 Grandpa at the door'],
  ];
  const fullW = Math.max(...opts.map(([k, rest]) => ctx.measureText(k + rest).width));
  const blockX = Math.round((W_ - fullW) / 2);
  const startY = Math.round(H * 0.70);
  const gap = 86;

  opts.forEach(([letter, rest], idx) => {
    const y = startY + idx * gap;
    ctx.fillStyle = '#EE9E3E';
    ctx.fillText(letter, blockX, y);
    const lw = ctx.measureText(letter).width;
    ctx.fillStyle = '#FFF3D6';
    ctx.fillText(rest, blockX + lw, y);
  });
  ctx.restore();
}

function renderFrame(i) {
  const t = i / FPS;
  setState(t);
  lookRig.composer.render();

  ctx.filter = 'none';
  ctx.drawImage(glr.domElement, 0, 0);

  const endCardT = typeof CUES.end_card === 'number' ? CUES.end_card : (CUES.end_card?.t ?? SHOTS_BY_ID[15].s);
  if (t >= endCardT) {
    drawEndCard();
    return;
  }

  drawCoverTag(t);
  drawCaption(t);
}

async function init() {
  CUES = await (await fetch(BASE + 'cues.json')).json();
  parseCues();
  await document.fonts.load('600 58px Georgia');
  await document.fonts.load('700 72px Georgia');

  ctx = document.getElementById('c').getContext('2d');
  const glc = document.createElement('canvas');
  glc.width = W_;
  glc.height = H;

  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false);

  camera = new THREE.PerspectiveCamera(50, W_ / H, 0.08, 2600);
  S = buildWorld();
  lookRig = setupSceneLook(glr, S.scene, camera);

  SHOTS = buildShots();

  window.__film.frameCount = Math.ceil(CUES.duration * FPS);
  window.__film.renderFrame = (i) => {
    try { renderFrame(i); } catch (e) { console.error('FRAME ' + e.stack); throw e; }
  };
}

window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init().catch((e) => { console.error('INIT ' + e.stack); throw e; });
