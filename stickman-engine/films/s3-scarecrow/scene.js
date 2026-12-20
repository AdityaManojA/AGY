// Full film (~50.31 s @ 30 fps = 1510 frames, 1080x1920) for "THE FOURTH SCARECROW • Part 1" (s3-scarecrow).
// Pure function of time t = frameIndex / FPS, timed to ./cues.json, with seeded randomness only.
// Reuses Style C-3D lighting, directional fog, sky, trees, fences & grade from ../s3d-look/kit.js.
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import {
  W_, H, FPS, clamp01, smooth, lerp, createRng, addContactShadow,
  makeAutumnTree, makeRailFence, makeGrassField, makePole, makePowerWires, makeSky,
  setupSceneLook,
} from '../s3d-look/kit.js';
import {
  makeCornfield, makeCornCorridor, makeBarn, makeWindmill, makeFarmPorch, makeRockingChair,
  makeGrandpa, makeJune, makeScarecrow, makeFourth, makePovBinocularsHands,
  BinocularOverlayShader, makeDirtTrack, makeSunsetGlow,
} from './kit2.js';

const BASE = './films/s3-scarecrow/';

let CUES, SHOTS_BY_ID;
let glr, ctx, camera, lookRig, binoPass, S, SHOTS;

// Warm autumn palette for Style C-3D typography & speaker captions
const SPEAKER_COLORS = {
  GRANDPA: '#FFF3D6',
  ME: '#F8C26A',
  JUNE: '#FFB396',
};

function parseCues() {
  SHOTS_BY_ID = Object.fromEntries(CUES.shots.map((s) => [s.id, s]));
}

function getSfxTime(name, shotStart, shotEnd) {
  for (const x of CUES.sfx) {
    if (x.name === name && x.t >= shotStart - 0.05 && x.t <= shotEnd + 0.05) return x.t;
  }
  return null;
}

function isBlink(t, seed = 1) {
  const period = 3.15 + (seed % 5) * 0.27;
  const phase = (t + (seed % 11) * 0.37) % period;
  return phase < 0.13;
}

function talkingMouth(t, speaker, closedShape = 'closed') {
  for (const line of CUES.lines) {
    if (line.speaker === speaker && t >= line.s && t <= line.e) {
      const u = t - line.s;
      const syllable = Math.sin(u * 18.0) + 0.45 * Math.cos(u * 29.0);
      if (speaker === 'GRANDPA') {
        if (syllable > 0.15) return 'open';
        if (syllable > -0.55) return 'smile';
        return 'closed';
      }
      return syllable > -0.30 ? 'open' : 'o';
    }
  }
  return closedShape;
}

// ---------- World Construction ----------
function buildWorld() {
  const scene = new THREE.Scene();

  // ---- Sky, Torn Clouds & Low Sunset Glow (West = -Z) ----
  const sky = makeSky();
  const skyDome = sky.getObjectByName('skyDome');
  scene.add(sky);

  const sunsetOrb = makeSunsetGlow({ x: -210, y: 102, z: -1650, size: 240 });
  scene.add(sunsetOrb);

  // ---- Farmhouse Porch, Rocking Chair, Grandpa & June ----
  const porch = makeFarmPorch({
    deckY: 0.80,
    wallX: -1.35,
    rightX: 1.65,
    frontZ: -2.65,
    backZ: 2.35,
    railH: 0.78,
    doorZ: -1.75,
  });
  scene.add(porch.root);

  const rockChair = makeRockingChair({ woodColor: '#4e3322' });
  rockChair.root.position.set(-0.22, porch.deckY, -0.75);
  rockChair.root.rotation.y = 0.86;
  scene.add(rockChair.root);
  addContactShadow(scene, -0.22, porch.deckY + 0.004, -0.75, 0.40, 0.44, 0.36);

  const porchBounce = new THREE.PointLight('#ffd6a6', 0.0, 8.0, 1.0);
  porchBounce.castShadow = false;
  porchBounce.position.set(0.25, 1.35, -0.70);
  scene.add(porchBounce);

  const fieldBounce = new THREE.PointLight('#ffdcb8', 0.0, 7.5, 1.0);
  fieldBounce.castShadow = false;
  fieldBounce.position.set(2.9, 1.45, -37.8);
  scene.add(fieldBounce);

  const grandpa = makeGrandpa({ skinColor: '#dda47d', beardColor: '#dedbd2' });
  rockChair.rockPivot.add(grandpa.root);

  const june = makeJune({ dollHand: 'L', seed: 707 });
  june.root.position.set(0.20, porch.deckY, -2.26);
  june.root.rotation.y = -0.68;
  scene.add(june.root);
  const juneShadow = addContactShadow(scene, 0.20, porch.deckY + 0.004, -2.26, 0.26, 0.24, 0.34);

  const povHands = makePovBinocularsHands();
  scene.add(povHands.root);

  // ---- Mown Lawn Strip, Dirt Tracks, Split-Rail Fences ----
  const envGroup = new THREE.Group();
  scene.add(envGroup);

  const yardGrass = makeGrassField({
    width: 72,
    length: 24,
    count: 360,
    includeCenter: true,
    groundColor: '#566b34',
    tuftLightness: 0.56,
    tuftSat: 0.28,
    fenceZs: [-7.3],
    excludeZBand: [-7.0, -4.4],
    seed: 511,
  });
  yardGrass.position.set(0, 0, -5.5);
  envGroup.add(yardGrass);

  const farGround = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 120),
    new THREE.MeshStandardMaterial({ color: '#4d5d2f', roughness: 0.95 })
  );
  farGround.rotation.x = -Math.PI * 0.5;
  farGround.position.set(0, -0.01, -90);
  farGround.receiveShadow = true;
  envGroup.add(farGround);

  const crossTrack = makeDirtTrack(74, 2.6);
  crossTrack.rotation.z = Math.PI * 0.5;
  crossTrack.position.set(0, 0.008, -11.2);
  envGroup.add(crossTrack);

  const sideTrack = makeDirtTrack(84, 2.6);
  sideTrack.position.set(17.5, 0.007, -52);
  envGroup.add(sideTrack);

  for (const fx of [-24, -12, 0, 12, 24]) {
    const f = makeRailFence(12);
    f.position.set(fx, 0, -12.8);
    envGroup.add(f);
  }
  for (let fz = -18.8; fz >= -90.8; fz -= 12) {
    const f = makeRailFence(12);
    f.rotation.y = Math.PI * 0.5;
    f.position.set(15.6, 0, fz);
    envGroup.add(f);
  }

  // ---- Red Barn (left), Windmill (right), Golden Cornfield + Swappable Shot 14 Corridor ----
  const barn = makeBarn();
  barn.position.set(-9.5, 0, -44.0);
  barn.rotation.y = 0.52;
  envGroup.add(barn);

  const windmill = makeWindmill({ height: 9.4, wheelRadius: 1.50, headYaw: -0.45 });
  windmill.root.position.set(13.8, 0, -44.0);
  envGroup.add(windmill.root);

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
      // Pockets around the three scarecrows (and foreground sightlines for Shots 4 & 5)
      { x: -4.6, z: -39.2 - cornOriginZ, r: 2.0, mode: 'short', scale: 0.45 },
      { x: -4.2, z: -36.5 - cornOriginZ, r: 2.2, mode: 'short', scale: 0.46 },
      // Foreground sightline channel for Shot 4 so Scarecrow 1's shirt & burlap face aren't buried in corn
      { x: -3.88, z: -33.5 - cornOriginZ, r: 1.75, mode: 'short', scale: 0.48 },
      { x: -3.50, z: -30.5 - cornOriginZ, r: 1.75, mode: 'short', scale: 0.52 },
      { x: -3.12, z: -27.5 - cornOriginZ, r: 1.75, mode: 'short', scale: 0.56 },
      { x: -2.74, z: -24.5 - cornOriginZ, r: 1.65, mode: 'short', scale: 0.62 },
      { x: -2.37, z: -21.5 - cornOriginZ, r: 1.50, mode: 'short', scale: 0.72 },
      { x: 10.2, z: -41.0 - cornOriginZ, r: 2.1, mode: 'short', scale: 0.45 },
      { x: 9.5, z: -38.2 - cornOriginZ, r: 1.9, mode: 'short', scale: 0.46 },
      { x: -1.00, z: -40.0 - cornOriginZ, r: 2.0, mode: 'short', scale: 0.46 },
      // Harvest edge corridor at far edge for Shot 8 Fourth silhouette
      { x: 1.95, z: -68.0 - cornOriginZ, r: 3.2, mode: 'short', scale: 0.42 },
      { x: 1.95, z: -63.5 - cornOriginZ, r: 2.2, mode: 'short', scale: 0.56 },
      // Small waist-high clearing at the far end of the parted corridor for Shot 16 Grandpa waving
      { x: 1.6, z: -40.0 - cornOriginZ, r: 1.15, mode: 'remove' },
      { x: 1.6, z: -39.2 - cornOriginZ, r: 3.8, mode: 'short', scale: 0.48 },
    ],
    corridor: {
      x0: 1.85,
      z0: -13.8 - cornOriginZ,
      x1: 1.65,
      z1: -37.0 - cornOriginZ,
      halfW: 1.15,
    },
    seed: 4040,
  });
  corn.position.set(0, 0, cornOriginZ);
  envGroup.add(corn);

  const cornCorridor = makeCornCorridor({
    x0: 1.85,
    z0: -13.8,
    x1: 1.65,
    z1: -37.0,
    halfW: 1.15,
    seed: 9414,
  });
  envGroup.add(cornCorridor.root);

  // ---- Three Scarecrows + The Fourth ----
  const scarecrow1 = makeScarecrow({
    seed: 101,
    postLift: 0.42,
    shirtPalette: ['#c48e44', '#261d16', '#ebd498'],
  });
  scarecrow1.root.position.set(-4.6, 0, -39.2);
  scarecrow1.root.rotation.y = 0.20;
  envGroup.add(scarecrow1.root);

  const scarecrow2 = makeScarecrow({ seed: 202 });
  scarecrow2.root.position.set(10.2, 0, -41.0);
  scarecrow2.root.rotation.y = -0.35;
  envGroup.add(scarecrow2.root);

  const scarecrow3 = makeScarecrow({ seed: 303 });
  scarecrow3.root.position.set(-1.00, 0, -40.0);
  scarecrow3.root.rotation.y = 0.14;
  envGroup.add(scarecrow3.root);

  const fourth = makeFourth({ headTilt: 0.35 });
  fourth.root.position.set(1.95, 0, -68.0);
  fourth.root.rotation.y = 0.06;
  scene.add(fourth.root);
  const fourthShadow = addContactShadow(scene, 1.95, 0.015, -68.0, 0.38, 0.38, 0.42);

  // ---- Far Autumn Tree Line & Power Poles ----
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
    envGroup.add(tr);
  }
  for (const [tx, tz, tone, sc] of [
    [-22.0, -68.0, 'red', 1.18],
    [-26.5, -80.0, 'orange', 1.24],
    [23.5, -66.0, 'gold', 1.15],
    [27.0, -82.0, 'amber', 1.22],
  ]) {
    const tr = makeAutumnTree(Math.round(Math.abs(tx * 13 + tz)), { tone });
    tr.position.set(tx, 0, tz);
    tr.scale.setScalar(sc);
    envGroup.add(tr);
  }

  const polePositions = [];
  for (let pz = -54; pz >= -144; pz -= 22) {
    const pole = makePole();
    pole.position.set(19.6, 0, pz);
    envGroup.add(pole);
    polePositions.push([19.6, 0, pz]);
  }
  envGroup.add(makePowerWires(polePositions, 8.4));

  return {
    scene, skyDome, sunsetOrb, envGroup, cornCorridor,
    porch, porchBounce, fieldBounce, rockChair, grandpa, june, juneShadow,
    povHands, windmill, fourth, fourthShadow,
  };
}

// ---------- Reusable Pose Helpers ----------
function poseGrandpaSeated(breathe = 0, headRot = [0.06, -0.10, 0]) {
  if (S.grandpa.root.parent !== S.rockChair.rockPivot) {
    S.rockChair.rockPivot.add(S.grandpa.root);
  }
  S.grandpa.root.position.set(0, 0, 0);
  S.grandpa.root.rotation.set(0, 0, 0);
  S.grandpa.root.visible = true;

  // Keep palms resting palms-down on the oak armrests; shoulder counter-pitches breathing so hands stay planted
  S.grandpa.setPose({
    pelvisPos: [0, 0.53, -0.02],
    torso: [-0.14 + breathe, 0.02, 0],
    head: headRot,
    armL: [-0.12 - breathe, 0.0, 0.12],
    forearmL: [-1.06, -0.06, -0.06],
    handL: [0.06, 0, 0.06],
    armR: [-0.12 - breathe, 0.0, -0.12],
    forearmR: [-1.06, 0.06, 0.06],
    handR: [0.06, 0, -0.06],
    legL: [-1.52, 0.08, 0],
    shinL: [1.38, 0, 0],
    legR: [-1.52, -0.08, 0],
    shinR: [1.38, 0, 0],
  });
}

function poseGrandpaFieldWave(t, lt) {
  if (S.grandpa.root.parent !== S.scene) {
    S.scene.add(S.grandpa.root);
  }
  S.grandpa.root.position.set(1.6, 0, -40.0);
  S.grandpa.root.rotation.set(0, -0.04, 0);
  S.grandpa.root.visible = true;

  const wave = Math.sin(lt * 3.2);
  const breathe = Math.sin(t * 2.1) * 0.006;
  S.grandpa.setPose({
    pelvisPos: [0, 0.90, 0],
    torso: [0.02 + breathe, 0, 0],
    head: [-0.02, Math.sin(lt * 1.4) * 0.03, 0.02],
    armL: [0.06, 0, 0.14],
    forearmL: [-0.24, 0, -0.05],
    handL: [0, 0, 0],
    armR: [0.20, 0, -1.95],
    forearmR: [-0.20, 0, -0.65 + wave * 0.34],
    handR: [0, 0, wave * 0.14],
    legL: [0.02, 0.04, 0.03],
    shinL: [0.02, 0, 0],
    legR: [-0.02, -0.04, -0.03],
    shinR: [0.02, 0, 0],
  });
  S.grandpa.setFace({
    eyes: isBlink(t, 16) ? 'closed' : 'normal',
    brows: 0.14,
    mouth: 'smile',
    look: [0, 0],
  });
}

function placeFourth(x, z, rotY = 0.06) {
  S.fourth.root.visible = true;
  S.fourth.root.position.set(x, 0, z);
  S.fourth.root.rotation.set(0, rotY, 0);
  S.fourth.head.rotation.set(0.02, 0, 0.35);
  S.fourthShadow.visible = true;
  S.fourthShadow.position.set(x, 0.015, z);
}

// ---------- Lighting Progression Across Sunset ----------
function getSunsetRigParams(t) {
  const uDay = smooth(clamp01((t - 8.0) / 38.0));
  const uEnd = smooth(clamp01((t - CUES.end_card) / 3.0));

  const sunY = lerp(0.20, 0.11, uDay) - uEnd * 0.03;
  const sunDir = new THREE.Vector3(-0.20, sunY, -0.96).normalize();

  const orbY = lerp(102, 34, uDay) - uEnd * 22;
  S.sunsetOrb.position.y = orbY;
  S.sunsetOrb.material.color
    .set('#ffffff')
    .lerp(new THREE.Color('#ffbe9c'), uDay)
    .lerp(new THREE.Color('#ff946e'), uEnd);

  if (S.skyDome) {
    S.skyDome.material.color
      .set('#ffffff')
      .lerp(new THREE.Color('#e6c0c8'), uDay)
      .lerp(new THREE.Color('#b66a6e'), uEnd);
  }

  const keyColor = new THREE.Color('#ffd8a8')
    .lerp(new THREE.Color('#ffbe8c'), uDay)
    .lerp(new THREE.Color('#ff9c6c'), uEnd);
  const hemiColor = new THREE.Color('#9aa8ba')
    .lerp(new THREE.Color('#7e8aa6'), uDay)
    .lerp(new THREE.Color('#66708e'), uEnd);
  const coolFog = new THREE.Color('#7a828e')
    .lerp(new THREE.Color('#636f84'), uDay)
    .lerp(new THREE.Color('#505a70'), uEnd);
  const warmFog = new THREE.Color('#e8a57a')
    .lerp(new THREE.Color('#d4846e'), uDay)
    .lerp(new THREE.Color('#bc6254'), uEnd);

  lookRig.ambient.color.set('#9e9a94');
  lookRig.hemi.color.copy(hemiColor);
  lookRig.hemi.groundColor.set('#4c4438');
  lookRig.hemi.intensity = lerp(0.84, 0.72, uDay) - uEnd * 0.10;
  lookRig.key.color.copy(keyColor);
  lookRig.key.intensity = lerp(1.95, 1.66, uDay) - uEnd * 0.24;

  lookRig.bloomPass.strength = 0.07;
  lookRig.bloomPass.threshold = 0.88;
  lookRig.bloomPass.radius = 0.28;
  if (lookRig.aoPass?.blendIntensity !== undefined) lookRig.aoPass.blendIntensity = 0.70;

  lookRig.gradePass.uniforms.uHighlightWarm.value.set(
    lerp(0.020, 0.024, uDay) + uEnd * 0.008,
    lerp(0.008, 0.004, uDay) - uEnd * 0.003,
    lerp(-0.016, -0.018, uDay) - uEnd * 0.004
  );
  lookRig.gradePass.uniforms.uShadowCool.value.set(
    lerp(-0.004, -0.006, uDay),
    lerp(-0.001, -0.002, uDay),
    lerp(0.006, 0.010, uDay)
  );

  return {
    sunDir,
    coolColor: '#' + coolFog.getHexString(),
    warmColor: '#' + warmFog.getHexString(),
    warmStrength: lerp(1.0, 0.78, uDay) - uEnd * 0.06,
  };
}

// ---------- 18 Shots ----------
function buildShots() {
  const S_ = (id) => [SHOTS_BY_ID[id].s, SHOTS_BY_ID[id].e];

  return [
    { // 1. Approved porch wide: Grandpa rocking gently, talking; cover tag for first 2 s
      id: 1, t: S_(1),
      act(t, lt, dur, env) {
        const push = smooth(clamp01(lt / dur));
        const driftX = Math.sin(t * 2.0) * 0.004;
        const driftY = Math.cos(t * 1.55) * 0.003;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [-0.14, 0.04, -0.99],
          near: 20.0,
          far: 215.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.22;
        lookRig.hemi.groundColor.set('#7d6e5c');
        S.porchBounce.intensity = 0.85;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(-1.0, 1.2, -24.0), 34, 34, 2, 165);
        lookRig.faceFill.intensity = 1.15;
        lookRig.faceFill.color.set('#ffdcb8');
        lookRig.faceFill.position.set(1.4, 1.95, 0.8);

        S.rockChair.setRock(Math.sin(t * Math.PI * 1.15) * 0.030);
        const breathe = Math.sin(t * 2.2) * 0.005;
        const headSweep = smooth(clamp01((lt - 2.6) / 1.4)) - smooth(clamp01((lt - 5.1) / 1.1));
        poseGrandpaSeated(breathe, [0.06, -0.06 - headSweep * 0.14, 0]);
        S.grandpa.setFace({
          eyes: isBlink(t, 1) ? 'closed' : 'normal',
          brows: -0.06,
          mouth: talkingMouth(t, 'GRANDPA', 'closed'),
          look: [-0.08 - headSweep * 0.22, -0.02],
        });

        camera.fov = 48;
        camera.position.set(lerp(1.30, 1.16, push) + driftX, lerp(1.88, 1.86, push) + driftY, lerp(2.75, 2.46, push));
        camera.lookAt(-0.31, 1.66, -2.0);
      },
    },
    { // 2. Approved POV: mittens lift the brass binoculars off the porch rail
      id: 2, t: S_(2),
      act(t, lt, dur, env) {
        S.povHands.root.visible = true;
        const driftX = Math.sin(t * 2.0) * 0.002;
        const driftY = Math.cos(t * 1.55) * 0.0015;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [-0.08, 0.04, -1.0],
          near: 16.0,
          far: 175.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.14;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(-2.0, 1.6, -18.0), 26, 26, 1, 140);
        lookRig.faceFill.intensity = 1.25;
        lookRig.faceFill.color.set('#ffe0bc');
        lookRig.faceFill.position.set(0.75, 1.98, -1.45);

        const u = smooth(clamp01(lt / (dur * 0.88)));
        const swayX = Math.sin(lt * 4.2) * 0.004;
        S.povHands.rig.position.set(
          0.215 + swayX,
          lerp(1.64, 1.85, u),
          lerp(-2.58, -2.42, u)
        );
        S.povHands.rig.rotation.set(lerp(-0.44, -0.13, u), -0.06, swayX * 2.0);

        camera.fov = 54;
        camera.position.set(0.25 + driftX, 1.92 + driftY, -1.96);
        camera.lookAt(-0.85, lerp(1.64, 1.75, u), -20.0);
      },
    },
    { // 3. Close-up of Grandpa: warm sunset light on half his face, eyes on the field
      id: 3, t: S_(3),
      act(t, lt, dur, env) {
        const push = smooth(clamp01(lt / dur));
        const driftX = Math.sin(t * 1.8) * 0.002;
        const driftY = Math.cos(t * 1.4) * 0.002;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [-0.14, 0.04, -0.99],
          near: 18.0,
          far: 195.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.08;
        lookRig.hemi.intensity = 0.56;
        S.porchBounce.intensity = 0.24;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(-0.22, 1.9, -0.75), 5, 5, 1, 80);

        // Warm low-sun directional side key across the field-facing half of Grandpa's face
        lookRig.faceFill.intensity = 1.65;
        lookRig.faceFill.color.set('#ffbe78');
        lookRig.faceFill.position.set(0.72, 2.12, -2.05);

        S.rockChair.setRock(Math.sin(t * Math.PI * 1.15) * 0.022);
        const breathe = Math.sin(t * 2.2) * 0.004;
        poseGrandpaSeated(breathe, [0.05, -0.34, 0.01]);
        S.grandpa.setFace({
          eyes: isBlink(t, 3) ? 'closed' : 'normal',
          brows: -0.04,
          mouth: talkingMouth(t, 'GRANDPA', 'closed'),
          look: [-0.52, -0.02],
        });

        camera.fov = 34;
        camera.position.set(lerp(0.49, 0.41, push) + driftX, lerp(2.08, 2.06, push) + driftY, lerp(0.18, 0.05, push));
        camera.lookAt(-0.25, 2.02, -0.77);
      },
    },
    { // 4. Binocular view: Scarecrow 1 beside the red barn + quick whip right at cut to Shot 5
      id: 4, t: S_(4),
      act(t, lt, dur, env) {
        const rem = dur - lt;
        binoPass.uniforms.uEnabled.value = 1.0;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [-0.14, 0.03, -0.99],
          near: 20.0,
          far: 185.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.16;
        lookRig.hemi.groundColor.set('#756654');
        lookRig.fitSun(env.sunDir, new THREE.Vector3(-4.6, 2.0, -39.2), 18, 18, 2, 160);
        lookRig.faceFill.intensity = 1.25;
        lookRig.faceFill.color.set('#ffdcb8');
        lookRig.faceFill.position.set(-2.0, 2.0, -36.5);
        S.fieldBounce.intensity = 2.0;
        S.fieldBounce.color.set('#ffdcb8');
        S.fieldBounce.position.set(-3.2, 2.1, -37.2);

        const settle = 1.0 - smooth(clamp01(lt / 0.18));
        const whipOut = rem < 0.16 ? smooth(clamp01((0.16 - rem) / 0.16)) : 0.0;

        const handDriftX = Math.sin(t * 2.3) * 0.006 + Math.cos(t * 4.1) * 0.0025;
        const handDriftY = Math.cos(t * 1.9) * 0.005 + Math.sin(t * 3.7) * 0.002;
        binoPass.uniforms.uDrift.value.set(handDriftX * 0.45, handDriftY * 0.45);
        binoPass.uniforms.uWhipBlur.value.set(whipOut * 0.044, -settle * 0.016);

        camera.fov = 15.0;
        camera.position.set(0.05, 2.24, -2.35);
        camera.lookAt(
          -4.6 + whipOut * 5.6 + handDriftX * 10.0,
          2.05 - settle * 0.85 + handDriftY * 9.0,
          -39.2
        );
      },
    },
    { // 5. Binocular view: Scarecrow 2 under the windmill (swoop from blades down onto scarecrow 2 + whip left at cut)
      id: 5, t: S_(5),
      act(t, lt, dur, env) {
        const rem = dur - lt;
        binoPass.uniforms.uEnabled.value = 1.0;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [0.16, 0.03, -0.98],
          near: 20.0,
          far: 185.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.08;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(11.4, 3.0, -42.0), 22, 22, 2, 160);
        lookRig.faceFill.intensity = 0.0;

        const whipIn = 1.0 - smooth(clamp01(lt / 0.16));
        const tiltDown = 1.0 - smooth(clamp01(lt / 0.36));
        const whipOut = rem < 0.15 ? smooth(clamp01((0.15 - rem) / 0.15)) : 0.0;

        const handDriftX = Math.sin(t * 2.4) * 0.006 + Math.cos(t * 4.3) * 0.0025;
        const handDriftY = Math.cos(t * 2.0) * 0.005 + Math.sin(t * 3.5) * 0.002;
        binoPass.uniforms.uDrift.value.set(handDriftX * 0.45, handDriftY * 0.45);
        binoPass.uniforms.uWhipBlur.value.set((whipIn - whipOut) * 0.044, -tiltDown * 0.012);

        camera.fov = 14.5;
        camera.position.set(0.05, 2.24, -2.35);
        camera.lookAt(
          11.25 - whipIn * 3.2 - whipOut * 5.6 + handDriftX * 10.0,
          lerp(1.92, 6.40, tiltDown) + handDriftY * 9.0,
          -41.5
        );
      },
    },
    { // 6. Binocular view: Scarecrow 3 in the middle of the corn (whip-in settle from right)
      id: 6, t: S_(6),
      act(t, lt, _dur, env) {
        binoPass.uniforms.uEnabled.value = 1.0;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [-0.02, 0.03, -1.0],
          near: 20.0,
          far: 185.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.08;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(-1.0, 1.8, -40.0), 18, 18, 2, 160);
        lookRig.faceFill.intensity = 0.0;

        const whipIn = 1.0 - smooth(clamp01(lt / 0.16));
        const settleX = 1.0 - smooth(clamp01(lt / 0.24));

        const handDriftX = Math.sin(t * 2.5) * 0.006 + Math.cos(t * 4.0) * 0.0025;
        const handDriftY = Math.cos(t * 1.95) * 0.005 + Math.sin(t * 3.6) * 0.002;
        binoPass.uniforms.uDrift.value.set(handDriftX * 0.45, handDriftY * 0.45);
        binoPass.uniforms.uWhipBlur.value.set(-whipIn * 0.044, 0.0);

        camera.fov = 12.5;
        camera.position.set(0.05, 2.24, -2.35);
        camera.lookAt(-1.00 + settleX * 3.4 + handDriftX * 10.0, 1.82 + handDriftY * 10.0, -40.0);
      },
    },
    { // 7. Approved June shot: pointing out at the field, holding her corn-husk doll
      id: 7, t: S_(7),
      act(t, lt, dur, env) {
        S.june.root.visible = true;
        S.juneShadow.visible = true;
        S.june.root.position.set(0.20, S.porch.deckY, -2.26);
        S.june.root.rotation.set(0, -0.68, 0);

        const driftX = Math.sin(t * 2.0) * 0.002;
        const driftY = Math.cos(t * 1.55) * 0.0015;
        const push = smooth(clamp01(lt / dur));

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [-0.15, 0.04, -1.0],
          near: 18.0,
          far: 195.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.14;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(0.0, 1.6, -2.3), 7, 7, 1, 90);
        lookRig.faceFill.intensity = 1.32;
        lookRig.faceFill.color.set('#ffdcb8');
        lookRig.faceFill.position.set(1.35, 2.00, -0.65);

        const breathe = Math.sin(lt * Math.PI * 1.8) * 0.007;
        const pointPulse = Math.sin(lt * 5.0) * 0.015;
        S.june.setPose({
          pelvisPos: [0, 0.55, 0],
          torso: [0.04 + breathe, 0.04, 0.0],
          head: [0.02, -0.24, 0.02],
          armL: [-0.36, 0.05, 0.20],
          forearmL: [-1.08, -0.24, -0.10],
          handL: [0.35, -0.20, -0.15],
          armR: [-0.22 + pointPulse, 0.12, -1.92],
          forearmR: [-0.14, 0.0, -0.08],
          handR: [0.0, -2.20, 0.0],
          legL: [-0.04, 0.04, 0],
          shinL: [0.06, 0, 0],
          legR: [0.04, -0.04, 0],
          shinR: [0.04, 0, 0],
        });
        S.june.doll.position.set(0, -0.042, -0.022);
        S.june.doll.rotation.set(1.08, 0.12, 0.06);
        S.june.setPointingHand(S.june.handR, true);
        S.june.setFace({
          eyes: isBlink(t, 7) ? 'closed' : 'normal',
          brows: -0.44,
          mouth: talkingMouth(t, 'JUNE', 'o'),
          look: [-0.45, 0.06],
        });

        camera.fov = 52;
        camera.position.set(0.36 + driftX, 1.88 + driftY, lerp(-0.45, -0.50, push));
        camera.lookAt(-0.10, 1.70, -2.26);
      },
    },
    { // 8. Approved S15 binocular framing: The Fourth at the far edge by the tree line
      id: 8, t: S_(8),
      act(t, lt, dur, env) {
        placeFourth(1.95, -68.0, 0.06);
        binoPass.uniforms.uEnabled.value = 1.0;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [0.02, 0.03, -1.0],
          near: 20.0,
          far: 185.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.08;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(0.0, 1.4, -52.0), 28, 28, 2, 160);
        lookRig.faceFill.intensity = 0.0;

        const handDriftX = Math.sin(lt * 2.4) * 0.008 + Math.cos(lt * 4.1) * 0.003;
        const handDriftY = Math.cos(lt * 1.9) * 0.006 + Math.sin(lt * 3.7) * 0.002;
        binoPass.uniforms.uDrift.value.set(handDriftX * 0.45, handDriftY * 0.45);

        camera.fov = lerp(10.2, 9.9, smooth(clamp01(lt / dur)));
        camera.position.set(0.05, 2.24, -2.35);
        camera.lookAt(0.25 + handDriftX * 10.0, 1.78 + handDriftY * 10.0, -68.0);
      },
    },
    { // 9. POV turn from the field to the porch: empty rocking chair still rocking, Grandpa gone
      id: 9, t: S_(9),
      act(t, lt, dur, env) {
        const turn = smooth(clamp01(lt / 0.52));
        const driftX = Math.sin(t * 2.1) * 0.004;
        const driftY = Math.cos(t * 1.7) * 0.003;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [-0.14, 0.04, -0.99],
          near: 18.0,
          far: 195.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.20;
        lookRig.hemi.groundColor.set('#7d6e5c');
        S.porchBounce.intensity = 0.68;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(-0.3, 1.2, -1.0), 12, 12, 1, 100);
        lookRig.faceFill.intensity = 0.55;
        lookRig.faceFill.color.set('#ffd4a8');
        lookRig.faceFill.position.set(0.6, 1.9, -1.2);

        const rockAmp = lerp(0.055, 0.028, clamp01(lt / dur));
        S.rockChair.setRock(Math.sin(t * Math.PI * 1.35) * rockAmp);

        // Turn smoothly from field-left (-2.65 rad) past the porch wall to the empty rocking chair (-0.44 rad)
        const yaw = lerp(-2.65, -0.44, turn);
        const pitch = lerp(-0.08, -0.36, turn);
        const camX = 0.42 + driftX;
        const camY = 1.88 + driftY;
        const camZ = -1.90;

        camera.fov = 52;
        camera.position.set(camX, camY, camZ);
        camera.lookAt(
          camX + Math.sin(yaw) * 1.6,
          camY + Math.sin(pitch) * 1.6,
          camZ + Math.cos(yaw) * 1.6
        );
      },
    },
    { // 10. June, worried, squeezing the corn-husk doll
      id: 10, t: S_(10),
      act(t, lt, dur, env) {
        S.june.root.visible = true;
        S.juneShadow.visible = true;
        S.june.root.position.set(0.20, S.porch.deckY, -2.26);
        S.june.root.rotation.set(0, -0.45, 0);

        const push = smooth(clamp01(lt / dur));
        const driftX = Math.sin(t * 1.9) * 0.002;
        const driftY = Math.cos(t * 1.6) * 0.002;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [-0.15, 0.04, -1.0],
          near: 18.0,
          far: 195.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.14;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(0.0, 1.6, -2.3), 7, 7, 1, 90);
        lookRig.faceFill.intensity = 1.25;
        lookRig.faceFill.color.set('#ffdcb8');
        lookRig.faceFill.position.set(1.25, 1.98, -0.65);

        const squeeze = 0.5 + 0.5 * Math.sin(lt * 4.5);
        const breathe = Math.sin(lt * 3.0) * 0.007;
        const headShift = Math.sin(lt * 1.6) * 0.04;
        S.june.setPose({
          pelvisPos: [0, 0.55, 0],
          torso: [0.06 + breathe, 0.02, 0],
          head: [0.08, -0.12 + headShift, 0.04],
          armL: [-0.38, 0.10, -0.14],
          forearmL: [-1.25, -0.48 - squeeze * 0.05, -0.30],
          handL: [0.20, 0.30 + squeeze * 0.08, -0.20],
          armR: [-0.38, -0.10, 0.14],
          forearmR: [-1.25, 0.48 + squeeze * 0.05, 0.30],
          handR: [0.20, -0.30 - squeeze * 0.08, 0.20],
          legL: [-0.04, 0.04, 0],
          shinL: [0.06, 0, 0],
          legR: [0.04, -0.04, 0],
          shinR: [0.04, 0, 0],
        });
        S.june.doll.position.set(0, -0.042, -0.022);
        S.june.doll.rotation.set(0.35, 0.15, -0.20);
        S.june.setPointingHand(S.june.handR, false);
        S.june.setFace({
          eyes: isBlink(t, 10) ? 'closed' : 'normal',
          brows: -0.68,
          mouth: talkingMouth(t, 'JUNE', 'closed'),
          look: [0.18, 0.04],
        });

        camera.fov = 44;
        camera.position.set(lerp(0.58, 0.53, push) + driftX, 1.84 + driftY, lerp(-1.05, -1.16, push));
        camera.lookAt(0.18, 1.66, -2.24);
      },
    },
    { // 11. Binocular view: The Fourth halfway into the corn, head tilted toward us, bigger in circle
      id: 11, t: S_(11),
      act(t, lt, _dur, env) {
        placeFourth(1.65, -39.5, 0.04);
        binoPass.uniforms.uEnabled.value = 1.0;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [0.04, 0.03, -1.0],
          near: 20.0,
          far: 185.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.08;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(1.65, 2.0, -39.5), 18, 18, 2, 160);
        lookRig.faceFill.intensity = 0.25;
        lookRig.faceFill.color.set('#d8c4b8');
        lookRig.faceFill.position.set(0.5, 2.3, -16.0);

        // Involuntary startle flinch in our hands on the boom SFX (The Fourth never moves)
        const boomT = getSfxTime('boom', SHOTS_BY_ID[11].s, SHOTS_BY_ID[11].e) ?? 26.363;
        const dt = Math.max(0, t - boomT);
        const flinch = t >= boomT ? 0.012 * Math.exp(-dt * 9.0) * Math.sin(dt * 34.0) : 0.0;

        const handDriftX = Math.sin(lt * 3.1) * 0.008 + Math.cos(lt * 5.2) * 0.003;
        const handDriftY = Math.cos(lt * 2.5) * 0.006 + flinch;
        binoPass.uniforms.uDrift.value.set(handDriftX * 0.45, handDriftY * 0.45);

        camera.fov = 11.2;
        camera.position.set(0.05, 2.24, -2.35);
        camera.lookAt(1.55 + handDriftX * 7.0, 2.18 + handDriftY * 7.0, -39.5);
      },
    },
    { // 12. POV: binoculars up, mittens gripping tight, a slight tremble
      id: 12, t: S_(12),
      act(t, lt, _dur, env) {
        S.povHands.root.visible = true;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [-0.08, 0.04, -1.0],
          near: 16.0,
          far: 175.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.14;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(-2.0, 1.6, -18.0), 26, 26, 1, 140);
        lookRig.faceFill.intensity = 1.15;
        lookRig.faceFill.color.set('#f8d0ac');
        lookRig.faceFill.position.set(0.75, 1.98, -1.45);

        const trembleX = Math.sin(t * 27.0) * 0.0026 + Math.cos(t * 41.0) * 0.0016;
        const trembleY = Math.cos(t * 31.0) * 0.0022 + Math.sin(t * 19.0) * 0.0014;
        const roll = Math.sin(t * 23.0) * 0.012;

        S.povHands.rig.position.set(0.195 + trembleX, 1.862 + trembleY, -2.36);
        S.povHands.rig.rotation.set(-0.08 + trembleY * 1.4, -0.04, roll);

        camera.fov = 50;
        camera.position.set(0.24 + trembleX * 0.4, 1.92 + trembleY * 0.4, -1.98);
        camera.lookAt(-0.35 + trembleX * 4.0, 1.78 + trembleY * 4.0, -20.0);
      },
    },
    { // 13. June with both hands over her eyes, the corn-husk doll in one of them
      id: 13, t: S_(13),
      act(t, lt, dur, env) {
        S.june.root.visible = true;
        S.juneShadow.visible = true;
        S.june.root.position.set(0.20, S.porch.deckY, -2.26);
        S.june.root.rotation.set(0, -0.45, 0);

        const push = smooth(clamp01(lt / dur));
        const driftX = Math.sin(t * 2.2) * 0.002;
        const driftY = Math.cos(t * 1.8) * 0.002;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [-0.15, 0.04, -1.0],
          near: 18.0,
          far: 195.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.14;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(0.0, 1.6, -2.3), 7, 7, 1, 90);
        lookRig.faceFill.intensity = 1.22;
        lookRig.faceFill.color.set('#ffdcb8');
        lookRig.faceFill.position.set(1.25, 1.98, -0.65);

        const shiver = Math.sin(lt * 18.0) * 0.008;
        S.june.setPose({
          pelvisPos: [0, 0.55, 0],
          torso: [0.06, 0.02, 0],
          head: [0.06, -0.06 + shiver, 0.02],
          armL: [-1.95, 0.0, 0.12],
          forearmL: [-1.22, 0.0, -0.75],
          handL: [0.12, 2.45, -0.18],
          armR: [-1.95, 0.0, -0.12],
          forearmR: [-1.22, 0.0, 0.75],
          handR: [0.10, -2.75, 0.12],
          legL: [-0.04, 0.04, 0],
          shinL: [0.06, 0, 0],
          legR: [0.04, -0.04, 0],
          shinR: [0.04, 0, 0],
        });
        // Seat the corn-husk doll cleanly in June's left hand beside her cheek without clipping her face
        S.june.doll.position.set(0.026, -0.036, 0.016);
        S.june.doll.rotation.set(0.32, 0.25, -0.82);
        S.june.setPointingHand(S.june.handR, false);
        S.june.setFace({
          eyes: 'closed',
          brows: -0.76,
          mouth: talkingMouth(t, 'JUNE', 'closed'),
          look: [0, 0],
        });

        camera.fov = 42;
        camera.position.set(lerp(0.54, 0.49, push) + driftX, 1.86 + driftY, lerp(-1.12, -1.21, push));
        camera.lookAt(0.18, 1.72, -2.24);
      },
    },
    { // 14. Binocular view: line of parted swaying corn leads to near fence; Fourth large at fence, grin clear
      id: 14, t: S_(14),
      act(t, lt, _dur, env) {
        placeFourth(1.85, -13.35, 0.04);
        S.cornCorridor.setSway(t, true);
        binoPass.uniforms.uEnabled.value = 1.0;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [0.06, 0.03, -1.0],
          near: 20.0,
          far: 185.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.08;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(1.85, 1.8, -16.0), 14, 14, 2, 120);
        // Gentle porch-side dusk fill so the burlap texture, button eyes, wide stitched grin & near fence read cleanly
        lookRig.faceFill.intensity = 0.72;
        lookRig.faceFill.color.set('#e8d0be');
        lookRig.faceFill.position.set(0.8, 2.35, -4.5);

        const handDriftX = Math.sin(lt * 3.4) * 0.008 + Math.cos(lt * 5.8) * 0.003;
        const handDriftY = Math.cos(lt * 2.8) * 0.006;
        binoPass.uniforms.uDrift.value.set(handDriftX * 0.45, handDriftY * 0.45);

        camera.fov = 44;
        camera.position.set(1.10, 2.40, -2.35);
        camera.lookAt(1.65 + handDriftX * 2.5, 1.56 + handDriftY * 2.5, -13.4);
      },
    },
    { // 15. POV of screen door, dark inside, faint warm lamp glow deep inside, nobody visible; slow push-in
      id: 15, t: S_(15),
      act(t, lt, dur, env) {
        S.envGroup.visible = false;
        S.porch.setDoorOpen(0.0);
        S.porch.setInteriorLamp(0.82);

        const push = smooth(clamp01(lt / dur));
        const driftX = Math.sin(t * 1.9) * 0.003;
        const driftY = Math.cos(t * 1.5) * 0.003;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [-0.15, 0.04, -1.0],
          near: 18.0,
          far: 180.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.12;
        lookRig.hemi.intensity = 0.56;
        S.porchBounce.intensity = 0.34;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(-1.35, 1.8, -1.75), 6, 6, 1, 60);
        lookRig.faceFill.intensity = 0.0;

        camera.fov = 48;
        camera.position.set(lerp(0.24, -0.42, push) + driftX, lerp(1.88, 1.86, push) + driftY, lerp(-1.52, -1.66, push));
        camera.lookAt(-1.40, 1.82, -1.76);
      },
    },
    { // 16. Binocular view: Grandpa stands at the far end of the parted corridor, smiling and waving us toward him slowly
      id: 16, t: S_(16),
      act(t, lt, _dur, env) {
        poseGrandpaFieldWave(t, lt);
        S.cornCorridor.setSway(t, true);
        binoPass.uniforms.uEnabled.value = 1.0;

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [0.08, 0.03, -1.0],
          near: 20.0,
          far: 185.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.20;
        lookRig.hemi.groundColor.set('#7d6e5c');
        lookRig.fitSun(env.sunDir, new THREE.Vector3(1.6, 1.4, -40.0), 14, 14, 2, 160);
        lookRig.faceFill.intensity = 1.15;
        lookRig.faceFill.color.set('#ffdcb8');
        lookRig.faceFill.position.set(3.8, 1.55, -36.5);
        S.fieldBounce.intensity = 2.4;
        S.fieldBounce.color.set('#ffdcb8');
        S.fieldBounce.position.set(2.9, 1.45, -37.8);

        const handDriftX = Math.sin(lt * 2.5) * 0.007 + Math.cos(lt * 4.3) * 0.0025;
        const handDriftY = Math.cos(lt * 2.0) * 0.0055;
        binoPass.uniforms.uDrift.value.set(handDriftX * 0.45, handDriftY * 0.45);

        camera.fov = 10.0;
        camera.position.set(1.35, 2.24, -2.35);
        camera.lookAt(1.60 + handDriftX * 6.0, 1.35 + handDriftY * 6.0, -40.0);
      },
    },
    { // 17. POV between the open screen door (left) and the field (right), binoculars lowered in mittens
      id: 17, t: S_(17),
      act(t, lt, _dur, env) {
        S.povHands.root.visible = true;
        S.porch.setDoorOpen(1.10);
        S.porch.setInteriorLamp(0.75);

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [-0.14, 0.04, -0.99],
          near: 18.0,
          far: 185.0,
          glowPower: 1.3,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.16;
        S.porchBounce.intensity = 0.45;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(-0.6, 1.5, -2.5), 14, 14, 1, 100);
        lookRig.faceFill.intensity = 0.85;
        lookRig.faceFill.color.set('#f6cba4');
        lookRig.faceFill.position.set(1.1, 2.0, -0.4);

        const boomT = getSfxTime('boom', SHOTS_BY_ID[17].s, SHOTS_BY_ID[17].e) ?? 44.551;
        const dt = Math.max(0, t - boomT);
        const jolt = t >= boomT ? 0.008 * Math.exp(-dt * 9.0) * Math.sin(dt * 32.0) : 0.0;
        const swayX = Math.sin(lt * 2.4) * 0.004;
        const swayY = Math.cos(lt * 2.0) * 0.003 + jolt;

        // Place lowered binoculars cleanly in front/below camera view direction (+0.18, 1.88, +1.25 -> -0.85, 1.66, -3.50)
        S.povHands.rig.position.set(0.066 + swayX, 1.59 + swayY, 0.723);
        S.povHands.rig.rotation.set(-0.44, 0.21, swayX * 1.5);

        camera.fov = 60;
        camera.position.set(0.18 + swayX * 0.4, 1.88 + swayY * 0.5, 1.25);
        camera.lookAt(-0.85, 1.66, -3.50);
      },
    },
    { // 18. Hold on the field as the sun touches the horizon (darker, redder sky) + End card
      id: 18, t: S_(18),
      act(_t, lt, dur, env) {
        const u = smooth(clamp01(lt / dur));

        lookRig.setDirectionalFog({
          coolColor: env.coolColor,
          warmColor: env.warmColor,
          glowDir: [-0.08, 0.02, -1.0],
          near: 20.0,
          far: 185.0,
          glowPower: 1.35,
          warmStrength: env.warmStrength,
        });
        lookRig.ambient.intensity = 0.08;
        lookRig.fitSun(env.sunDir, new THREE.Vector3(-1.0, 1.4, -44.0), 34, 34, 2, 165);
        lookRig.faceFill.intensity = 0.0;

        camera.fov = 44;
        camera.position.set(0.05, 2.24, -2.35);
        camera.lookAt(-1.6, lerp(2.12, 1.98, u), -68.0);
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

  // Reset per-shot visibility & shared state so every frame is a pure function of t
  S.envGroup.visible = true;
  S.cornCorridor.setSway(t, false);
  S.porch.setDoorOpen(0.0);
  S.porch.setInteriorLamp(0.0);
  S.porchBounce.intensity = 0.0;
  S.fieldBounce.intensity = 0.0;
  S.rockChair.setRock(0.0);

  S.june.root.visible = false;
  S.juneShadow.visible = false;
  S.povHands.root.visible = false;
  S.grandpa.root.visible = false;
  S.fourth.root.visible = false;
  S.fourthShadow.visible = false;

  binoPass.uniforms.uEnabled.value = 0.0;
  binoPass.uniforms.uDrift.value.set(0, 0);
  binoPass.uniforms.uWhipBlur.value.set(0, 0);

  // Windmill fan rotates continuously across the film
  S.windmill.setRotorAngle(t * 0.45);

  const env = getSunsetRigParams(t);
  sh.act(t, lt, dur, env);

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
  ctx.fillText('Part 1', W_ / 2, topY + 66);
  ctx.restore();
}

function wrapLines(text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return [text];
  const words = text.split(/\s+/);
  // Try balanced 2-line split first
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
  // Greedy fallback for 3+ lines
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
  if (t >= CUES.end_card) return;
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
  ctx.fillStyle = SPEAKER_COLORS[active.speaker] || '#FFF3D6';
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
  // Darken held horizon field by 35% with warm dusk tone
  ctx.fillStyle = 'rgba(12, 4, 3, 0.35)';
  ctx.fillRect(0, 0, W_, H);

  ctx.save();
  ctx.shadowColor = 'rgba(14, 6, 3, 0.92)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;

  ctx.font = '700 72px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#FFF3D6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('What would you do?', W_ / 2, Math.round(H * 0.22));

  // Two options left-aligned inside a centred block at ~70% height
  ctx.font = '600 60px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  const opts = [
    ['A', ' \u00B7 Go inside'],
    ['B', ' \u00B7 Run to Grandpa'],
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

  if (t >= CUES.end_card) {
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

  binoPass = new ShaderPass(BinocularOverlayShader);
  binoPass.uniforms.uAspect.value = W_ / H;
  lookRig.composer.addPass(binoPass);

  SHOTS = buildShots();

  window.__film.frameCount = Math.ceil(CUES.duration * FPS);
  window.__film.renderFrame = (i) => {
    try { renderFrame(i); } catch (e) { console.error('FRAME ' + e.stack); throw e; }
  };
}

window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init().catch((e) => { console.error('INIT ' + e.stack); throw e; });
