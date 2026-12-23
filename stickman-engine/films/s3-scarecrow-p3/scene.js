// Full film (~50 s @ 30 fps, 1080x1920) for "THE FOURTH SCARECROW • Part 3" (s3-scarecrow-p3).
// Pure function of time t = frameIndex / FPS, timed to ./cues.json, with seeded randomness only.
// Reuses Style C-3D look, kitchen, characters, and exterior props from ../s3d-look/kit.js, ../s3-scarecrow/kit2.js, and ../s3-scarecrow-p2/kit3.js.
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
} from '../s3-scarecrow-p2/kit3.js';
import {
  adaptPart2Kitchen, makeStaircase, makeBackPorch, makeGrandma, makeDoorwaySilhouette,
  makeEmptyChairPile, configureGrandpaEerieSmile, makeDustFall, makeFallingStraw,
  makeSingleMittenDeadboltHands,
} from './kit4.js';

const BASE = './films/s3-scarecrow-p3/';

let CUES, SHOTS_BY_ID;
let glr, ctx, camera, lookRig, S, SHOTS;

const SPEAKER_COLORS = {
  GRANDPA: '#FFF3D6',
  GRANDMA: '#EAE0EC',
  ME: '#F8C26A',
  JUNE: '#FFB396',
};

function normalizeSpeaker(speaker = '') {
  const s = speaker.toUpperCase();
  if (s.startsWith('GRANDPA')) return 'GRANDPA';
  if (s.startsWith('GRANDMA')) return 'GRANDMA';
  if (s.startsWith('JUNE')) return 'JUNE';
  if (s.startsWith('ME')) return 'ME';
  return s;
}

function parseCues() {
  SHOTS_BY_ID = Object.fromEntries(CUES.shots.map((s) => [s.id, s]));
}

function getLineForShot(shotId) {
  return CUES.lines.find((l) => l.shot === shotId) || null;
}

function getSfxTime(name, shotStart, shotEnd) {
  for (const x of CUES.sfx) {
    if (x.name === name && x.t >= shotStart - 0.05 && x.t <= shotEnd + 0.05) return x.t;
  }
  return null;
}

function getEventTimes(name, count, step, shotStart, shotEnd) {
  const found = CUES.sfx
    .filter((x) => x.name === name && x.t >= shotStart - 0.08 && x.t <= shotEnd + 0.08)
    .map((x) => x.t)
    .sort((a, b) => a - b);
  if (found.length >= count) return found.slice(0, count);
  const t0 = found.length > 0 ? found[0] : shotStart + 0.20;
  const out = [];
  for (let i = 0; i < count; i++) out.push(t0 + i * step);
  return out;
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
      if (speaker === 'GRANDMA') {
        return syllable > -0.10 ? 'open' : 'o';
      }
      return syllable > -0.30 ? 'open' : 'o';
    }
  }
  return closedShape;
}

// ---------- World Construction ----------
function buildWorld() {
  const scene = new THREE.Scene();

  // Part 2 kitchen + Part 3 doorway/stairwell/ceiling-plank adaptations
  const kitchen = makeKitchen({ floorY: 0.80 });
  const kitchenExt = adaptPart2Kitchen(kitchen);
  scene.add(kitchen.root);

  // Narrow wooden staircase rising out of the back-left corner into the dark upstairs landing
  const staircase = makeStaircase({ floorY: kitchen.floorY });
  scene.add(staircase.root);

  // Back porch outside the back door (+Z beyond z = 3.65)
  const backPorch = makeBackPorch();
  scene.add(backPorch.root);

  // Exterior dusk world rotated 180 deg around Y so Part 2's -Z looks straight +Z out the back door
  const exteriorRoot = new THREE.Group();
  exteriorRoot.position.set(-0.66, 0, 5.20);
  exteriorRoot.rotation.y = Math.PI;
  scene.add(exteriorRoot);

  const duskSky = makeDuskSky();
  exteriorRoot.add(duskSky);

  const yardGrass = makeGrassField({
    width: 72,
    length: 24,
    count: 320,
    includeCenter: true,
    groundColor: '#3a4925',
    tuftLightness: 0.40,
    tuftSat: 0.22,
    fenceZs: [-6.5],
    excludeZBand: [-3.5, 14.0],
    seed: 511,
  });
  yardGrass.position.set(0, 0, -12.0);
  exteriorRoot.add(yardGrass);

  const farGround = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 120),
    new THREE.MeshStandardMaterial({ color: '#333e20', roughness: 0.96 })
  );
  farGround.rotation.x = -Math.PI * 0.5;
  farGround.position.set(0, -0.01, -72);
  farGround.receiveShadow = true;
  exteriorRoot.add(farGround);

  const crossTrack = makeDirtTrack(74, 2.6);
  crossTrack.rotation.z = Math.PI * 0.5;
  crossTrack.position.set(0, 0.008, -8.5);
  exteriorRoot.add(crossTrack);

  for (const fx of [-24, -12, 0, 12, 24]) {
    const f = makeRailFence(12);
    f.position.set(fx, 0, -10.2);
    exteriorRoot.add(f);
  }

  const barn = makeBarn();
  barn.position.set(-10.5, 0, -40.0);
  barn.rotation.y = 0.52;
  exteriorRoot.add(barn);

  const windmill = makeWindmill({ height: 9.4, wheelRadius: 1.50, headYaw: -0.45 });
  windmill.root.position.set(13.8, 0, -40.0);
  exteriorRoot.add(windmill.root);

  const cornOriginZ = -10.8;
  const corn = makeCornfield({
    width: 68,
    length: 62,
    rowStep: 0.94,
    stalkStep: 0.62,
    lodOrigin: new THREE.Vector3(0, 0, 2),
    clearings: [
      { x: -10.5, z: -40.0 - cornOriginZ, r: 8.2, mode: 'remove' },
      { x: 13.8, z: -40.0 - cornOriginZ, r: 4.4, mode: 'remove' },
      // Pockets around the three empty scarecrow posts visible past Grandpa through the open back door
      { x: 3.15, z: -12.4 - cornOriginZ, r: 1.9, mode: 'short', scale: 0.42 },
      { x: 3.85, z: -14.2 - cornOriginZ, r: 1.9, mode: 'short', scale: 0.42 },
      { x: -0.10, z: -13.0 - cornOriginZ, r: 1.9, mode: 'short', scale: 0.42 },
    ],
    seed: 4040,
  });
  corn.position.set(0, 0, cornOriginZ);
  exteriorRoot.add(corn);

  // Three empty scarecrow posts positioned in the blue dusk field so they read past Grandpa in Shot 5
  const post1 = makeEmptyScarecrowPost({ seed: 101, postLift: 1.05 });
  post1.root.position.set(3.15, 0, -12.4);
  post1.root.rotation.y = 0.22;
  exteriorRoot.add(post1.root);

  const post2 = makeEmptyScarecrowPost({ seed: 202, postLift: 1.08 });
  post2.root.position.set(3.85, 0, -14.2);
  post2.root.rotation.y = -0.28;
  exteriorRoot.add(post2.root);

  const post3 = makeEmptyScarecrowPost({ seed: 303, postLift: 1.12 });
  post3.root.position.set(-0.10, 0, -13.0);
  post3.root.rotation.y = 0.14;
  exteriorRoot.add(post3.root);

  // Far autumn tree line & utility poles
  const treeRng = createRng(8842);
  const tones = ['red', 'orange', 'amber', 'gold'];
  for (let i = 0; i < 24; i++) {
    let tx = -44 + (i / 23) * 88 + (treeRng() - 0.5) * 2.0;
    const tz = -76 - treeRng() * 16;
    if (Math.abs(tx) < 2.2) tx += tx >= 0 ? 2.6 : -2.6;
    const tr = makeAutumnTree(300 + i * 11, {
      tone: tones[i % tones.length],
      leanX: (treeRng() - 0.5) * 0.35,
    });
    tr.position.set(tx, 0, tz);
    tr.rotation.y = treeRng() * Math.PI * 2;
    tr.scale.setScalar(0.96 + treeRng() * 0.34);
    exteriorRoot.add(tr);
  }
  const polePositions = [];
  for (let pz = -48; pz >= -136; pz -= 22) {
    const pole = makePole();
    pole.position.set(18.6, 0, pz);
    exteriorRoot.add(pole);
    polePositions.push([18.6, 0, pz]);
  }
  exteriorRoot.add(makePowerWires(polePositions, 8.4));

  // ---- Cast ----
  // Grandpa (Inside): seated at the round table for Shots 1 & 2, gone by Shot 7
  const grandpaInside = makeGrandpa({ skinColor: '#dda47d', beardColor: '#dedbd2' });
  grandpaInside.root.position.set(0.44, kitchen.floorY, 2.06);
  grandpaInside.root.rotation.y = 0.22;
  scene.add(grandpaInside.root);
  const grandpaInsideStraw = attachGrandpaStraw(grandpaInside);
  attachGrandpaNapeHair(grandpaInside);
  const grandpaInsideShadow = addContactShadow(scene, 0.44, kitchen.floorY + 0.004, 2.06, 0.38, 0.40, 0.42);

  // Empty chair slump (Part 1 flannel shirt, olive cap, straw on seat & floor) for Shots 7 & 15
  const emptyChairPile = makeEmptyChairPile(grandpaInside);
  emptyChairPile.root.position.set(0.44, kitchen.floorY, 2.06);
  emptyChairPile.root.rotation.y = 0.22;
  scene.add(emptyChairPile.root);

  // Grandpa (Door): outside door window -> threshold -> inside kitchen -> behind June -> close behind ME
  const grandpaDoor = makeGrandpa({ skinColor: '#dda47d', beardColor: '#dedbd2' });
  grandpaDoor.root.position.set(-0.66, backPorch.deckY, 4.02);
  grandpaDoor.root.rotation.y = Math.PI;
  scene.add(grandpaDoor.root);
  attachGrandpaNapeHair(grandpaDoor);
  const grandpaDoorEerie = configureGrandpaEerieSmile(grandpaDoor);
  const grandpaDoorShadow = addContactShadow(scene, -0.66, backPorch.deckY + 0.004, 3.92, 0.34, 0.34, 0.44);

  // June: beside back door in Shot 3; at the foot of the stairs in Shot 11
  const june = makeJune({ dollHand: 'L', seed: 707 });
  june.root.position.set(-0.08, kitchen.floorY, 2.98);
  scene.add(june.root);
  const juneShadow = addContactShadow(scene, -0.08, kitchen.floorY + 0.004, 2.98, 0.26, 0.24, 0.38);

  // Grandma: upstairs on the landing with one hand on the banister (Shot 12)
  const grandma = makeGrandma();
  grandma.root.position.set(1.66, staircase.landingY, 5.70);
  grandma.root.rotation.y = Math.PI - 0.14;
  scene.add(grandma.root);
  const grandmaShadow = addContactShadow(scene, 1.66, staircase.landingY + 0.004, 5.70, 0.28, 0.28, 0.38);

  // Flat dark cap-and-shoulders silhouette in the lit bedroom doorway behind Grandma
  const doorSilhouette = makeDoorwaySilhouette();
  doorSilhouette.root.position.set(2.06, staircase.landingY, staircase.bedroomDoorZ + 0.14);
  doorSilhouette.root.rotation.y = Math.PI;
  scene.add(doorSilhouette.root);

  // POV single knit mitten turning the brass deadbolt in Shot 4
  const povHands = makeSingleMittenDeadboltHands();
  povHands.root.position.set(-0.32, 1.86, 3.622);
  scene.add(povHands.root);

  // Ceiling dust (Shot 9) & drifting straw piece (Shot 14)
  const dustFall = makeDustFall();
  scene.add(dustFall.root);
  const fallingStraw = makeFallingStraw();
  scene.add(fallingStraw.root);

  // Dedicated character rim / glint lights so no character is ever a flat black shape on mobile
  const grandpaRim = new THREE.SpotLight('#ffb466', 0.0, 4.5, Math.PI * 0.36, 0.85, 1.2);
  grandpaRim.castShadow = false;
  scene.add(grandpaRim, grandpaRim.target);

  const coolRim = new THREE.SpotLight('#6e94d8', 0.0, 5.5, Math.PI * 0.38, 0.85, 1.2);
  coolRim.castShadow = false;
  scene.add(coolRim, coolRim.target);

  return {
    scene, kitchen, kitchenExt, staircase, backPorch, exteriorRoot, windmill,
    grandpaInside, grandpaInsideStraw, grandpaInsideShadow, emptyChairPile,
    grandpaDoor, grandpaDoorEerie, grandpaDoorShadow,
    june, juneShadow, grandma, grandmaShadow, doorSilhouette,
    povHands, dustFall, fallingStraw, grandpaRim, coolRim,
  };
}

// ---------- Reusable Pose Helpers ----------
function poseGrandpaAtTable(breathe = 0, headRot = [0.05, 0.02, 0]) {
  S.grandpaInside.root.visible = true;
  S.grandpaInsideShadow.visible = true;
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

function poseGrandpaStanding(t, {
  pos = [-0.66, 0.78, 3.92],
  rotY = Math.PI,
  head = [-0.02, 0, 0.015],
  mouth = 'smile',
  eerie = false,
  blink = false,
  armsForward = 0.0,
} = {}) {
  S.grandpaDoor.root.visible = true;
  S.grandpaDoorShadow.visible = true;
  S.grandpaDoor.root.position.set(pos[0], pos[1], pos[2]);
  S.grandpaDoor.root.rotation.set(0, rotY, 0);
  S.grandpaDoorShadow.position.set(pos[0], pos[1] + 0.004, pos[2]);

  // Arms hanging unnaturally still at his sides (optional slight forward sleeve lift for Shot 14 straw)
  S.grandpaDoor.setPose({
    pelvisPos: [0, 0.90, 0],
    torso: [0.03, 0, 0],
    head,
    armL: [0.02 - armsForward, 0, 0.09],
    forearmL: [-0.12 - armsForward * 1.1, 0, -0.03],
    handL: [0, 0, 0],
    armR: [0.02, 0, -0.09],
    forearmR: [-0.12, 0, 0.03],
    handR: [0, 0, 0],
    legL: [0.01, 0.03, 0.02],
    shinL: [0.01, 0, 0],
    legR: [-0.01, -0.03, -0.02],
    shinR: [0.01, 0, 0],
  });
  S.grandpaDoor.setFace({
    eyes: blink && isBlink(t, 5) ? 'closed' : 'normal',
    brows: eerie ? 0.28 : 0.20,
    mouth,
    look: [0, -0.02],
  });
  S.grandpaDoorEerie.setEerieSmile(eerie, mouth);
}

function poseJuneHuggingDoll(t, {
  pos = [-0.08, 0.80, 2.98],
  rotY = -2.42,
  worried = -0.68,
  eyes = 'normal',
  mouth = 'closed',
  head = [0.04, -0.10, 0.03],
  look = [0, 0],
  allowBlink = true,
} = {}) {
  S.june.root.visible = true;
  S.juneShadow.visible = true;
  S.june.root.position.set(pos[0], pos[1], pos[2]);
  S.june.root.rotation.set(0, rotY, 0);
  S.juneShadow.position.set(pos[0], pos[1] + 0.004, pos[2]);

  const squeeze = 0.5 + 0.5 * Math.sin(t * 3.8);
  const breathe = Math.sin(t * 2.4) * 0.005;
  S.june.setPose({
    pelvisPos: [0, 0.55, 0],
    torso: [0.04 + breathe, 0.0, 0],
    head,
    armL: [-0.38, 0.10, -0.14],
    forearmL: [-1.25, -0.48 - squeeze * 0.04, -0.30],
    handL: [0.20, 0.30 + squeeze * 0.06, -0.20],
    armR: [-0.38, -0.10, 0.14],
    forearmR: [-1.25, 0.48 + squeeze * 0.04, 0.30],
    handR: [0.20, -0.30 - squeeze * 0.06, 0.20],
    legL: [-0.02, 0.03, 0],
    shinL: [0.03, 0, 0],
    legR: [0.02, -0.03, 0],
    shinR: [0.02, 0, 0],
  });
  S.june.doll.position.set(0, -0.042, -0.022);
  S.june.doll.rotation.set(0.35, 0.15, -0.20);
  S.june.setPointingHand(S.june.handR, false);
  S.june.setFace({
    eyes: eyes === 'wide' ? 'wide' : (allowBlink && isBlink(t, 7) ? 'closed' : eyes),
    brows: worried,
    mouth,
    look,
  });
}

function poseGrandmaOnLanding(t, mouth = 'closed') {
  S.grandma.root.visible = true;
  S.grandmaShadow.visible = true;
  S.grandma.root.position.set(1.66, S.staircase.landingY, 5.70);
  S.grandma.root.rotation.set(0, Math.PI - 0.14, 0);
  S.grandmaShadow.position.set(1.66, S.staircase.landingY + 0.004, 5.70);

  const breathe = Math.sin(t * 2.0) * 0.006;
  // Left hand emerges from under shawl to rest on the banister; right hand emerges gently in front to hold the shawl closed
  S.grandma.setPose({
    pelvisPos: [0, 0.72, 0],
    torso: [0.05 + breathe, 0.0, 0],
    head: [0.10, 0.04, 0.02],
    armL: [-0.36 - breathe, 0.0, 0.12],
    forearmL: [-0.82, 0.0, -0.06],
    handL: [0.46, 0.0, 0.02],
    armR: [-0.36 - breathe, 0.0, -0.14],
    forearmR: [-0.88, 0.0, 0.42],
    handR: [0.12, 0.0, -0.06],
    legL: [0.0, 0.0, 0],
    shinL: [0.0, 0, 0],
    legR: [0.0, 0.0, 0],
    shinR: [0.0, 0, 0],
  });
  S.grandma.setFace({
    eyes: isBlink(t, 12) ? 'closed' : 'normal',
    brows: -0.55,
    mouth,
    look: [0.04, -0.16],
  });
}

// ---------- Lighting Setup Helper (Matching Part 2 Grade, Grain & Vignette) ----------
function applyInteriorLook({
  lampPower = 1.0,
  windowPower = 1.0,
  doorBlue = 0.0,
  bedroomPower = 0.35,
  faceFillColor = '#7d98c4',
  faceFillIntensity = 0.25,
  faceFillPos = [0.2, 2.0, 2.2],
  ambientIntensity = 0.06,
  hemiIntensity = 0.28,
  vignette = 0.24,
  fogGlowDir = [0.0, 0.03, 1.0],
} = {}) {
  lookRig.setDirectionalFog({
    coolColor: '#213049',
    warmColor: '#753932',
    glowDir: fogGlowDir,
    near: 24.0,
    far: 180.0,
    glowPower: 1.4,
    warmStrength: 0.65,
  });

  lookRig.ambient.color.set('#445674');
  lookRig.ambient.intensity = ambientIntensity;
  lookRig.hemi.color.set('#5a6f9a');
  lookRig.hemi.groundColor.set('#1c1510');
  lookRig.hemi.intensity = hemiIntensity;

  // Cool blue dusk directional light entering softly from back yard / window
  lookRig.key.color.set('#5f79aa');
  lookRig.key.intensity = 0.50 * windowPower;
  lookRig.fitSun(new THREE.Vector3(-0.15, 0.32, 0.94), new THREE.Vector3(0.2, 1.5, 2.8), 6.0, 6.0, 0.5, 28);

  lookRig.faceFill.color.set(faceFillColor);
  lookRig.faceFill.intensity = faceFillIntensity;
  lookRig.faceFill.position.set(faceFillPos[0], faceFillPos[1], faceFillPos[2]);

  S.kitchen.setLampPower(lampPower);
  S.kitchen.windowFill.intensity = 3.2 * windowPower;
  S.kitchen.setDoorWindowBlue(doorBlue);
  S.staircase.setBedroomLight(bedroomPower);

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
    { // 1. POV stepping back from Grandpa's back at the table, straw at his collar clearly lit. Tag first 2 s.
      id: 1, t: S_(1),
      act(t, lt, dur) {
        const u = smooth(clamp01(lt / dur));
        const stepBobY = Math.abs(Math.sin(lt * 7.2)) * 0.010 * (1.0 - u * 0.25);
        const stepBobX = Math.sin(lt * 3.6) * 0.007;
        const driftX = Math.sin(t * 2.1) * 0.003;
        const driftY = Math.cos(t * 1.7) * 0.0025;

        applyInteriorLook({
          lampPower: 1.25,
          windowPower: 0.90,
          doorBlue: 0.35,
          faceFillColor: '#ffb870',
          faceFillIntensity: 0.42,
          faceFillPos: [0.42, 2.32, 1.85],
          ambientIntensity: 0.07,
          hemiIntensity: 0.28,
          vignette: 0.26,
        });

        // Rim-light the collar, flannel shoulders, and protruding golden straw cleanly
        S.grandpaRim.color.set('#ffbe70');
        S.grandpaRim.intensity = 4.2;
        S.grandpaRim.angle = Math.PI * 0.32;
        S.grandpaRim.position.set(0.66, 2.42, 1.82);
        S.grandpaRim.target.position.set(0.44, 1.92, 2.04);
        S.grandpaRim.target.updateMatrixWorld();

        S.kitchen.setLampSway(Math.cos(t * 1.3) * 0.008, Math.sin(t * 1.7) * 0.014);
        S.grandpaInsideStraw.setStrawVisible(true);
        poseGrandpaAtTable(0.0);

        camera.fov = 46;
        camera.position.set(lerp(0.32, 0.22, u) + stepBobX + driftX, 2.04 + stepBobY + driftY, lerp(1.00, 0.50, u));
        camera.lookAt(0.45, 2.02, 2.06);
      },
    },
    { // 2. Close on the back of his head and cap, white nape hair, lamp swaying.
      id: 2, t: S_(2),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        const driftX = Math.sin(t * 1.8) * 0.002;
        const driftY = Math.cos(t * 1.5) * 0.002;

        applyInteriorLook({
          lampPower: 1.24,
          windowPower: 1.00,
          doorBlue: 0.30,
          faceFillColor: '#ffb466',
          faceFillIntensity: 0.45,
          faceFillPos: [0.58, 2.38, 2.35],
          ambientIntensity: 0.08,
          hemiIntensity: 0.30,
          vignette: 0.28,
        });

        S.grandpaRim.color.set('#ffb86c');
        S.grandpaRim.intensity = 3.5;
        S.grandpaRim.angle = Math.PI * 0.32;
        S.grandpaRim.position.set(0.58, 2.52, 1.82);
        S.grandpaRim.target.position.set(0.44, 2.10, 2.10);
        S.grandpaRim.target.updateMatrixWorld();

        S.kitchen.setLampSway(Math.cos(t * 1.55) * 0.016, Math.sin(t * 2.15) * 0.032);
        S.grandpaInsideStraw.setStrawVisible(true);
        poseGrandpaAtTable(0.0);

        camera.fov = 34;
        camera.position.set(lerp(0.32, 0.36, push) + driftX, 2.24 + driftY, lerp(1.22, 1.32, push));
        camera.lookAt(0.47, 2.16, 2.22);
      },
    },
    { // 3. June, chest up, beside the back door; blue-lit Grandpa face in the door window behind her, both clearly visible.
      id: 3, t: S_(3),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        const driftX = Math.sin(t * 2.0) * 0.0025;
        const driftY = Math.cos(t * 1.6) * 0.002;

        applyInteriorLook({
          lampPower: 1.05,
          windowPower: 0.80,
          doorBlue: 1.45,
          faceFillColor: '#ffc280',
          faceFillIntensity: 0.44,
          faceFillPos: [-0.32, 1.96, 1.90],
          ambientIntensity: 0.08,
          hemiIntensity: 0.28,
          vignette: 0.26,
        });

        // Dedicated warm camera-side key fill on June's face so both eyes and mouth read clearly (stops before Grandpa in door window)
        S.grandpaRim.color.set('#ffc480');
        S.grandpaRim.intensity = 4.6;
        S.grandpaRim.distance = 2.4;
        S.grandpaRim.angle = Math.PI * 0.34;
        S.grandpaRim.position.set(-0.38, 2.02, 1.82);
        S.grandpaRim.target.position.set(-0.08, 1.88, 2.98);
        S.grandpaRim.target.updateMatrixWorld();

        // Cool blue edge rim on June's right shoulder & knit hat from the door window behind her
        S.coolRim.color.set('#7aa4ea');
        S.coolRim.intensity = 2.8;
        S.coolRim.distance = 5.5;
        S.coolRim.angle = Math.PI * 0.36;
        S.coolRim.position.set(-0.62, 2.24, 3.62);
        S.coolRim.target.position.set(-0.08, 1.82, 2.98);
        S.coolRim.target.updateMatrixWorld();

        S.kitchen.setLampSway(Math.cos(t * 1.2) * 0.006, Math.sin(t * 1.6) * 0.010);
        poseGrandpaAtTable(0.0);

        poseGrandpaStanding(t, {
          pos: [-0.66, S.backPorch.deckY, 4.02],
          rotY: Math.PI,
          head: [-0.02, -0.06, 0.01],
          mouth: 'smile',
          blink: false,
        });

        poseJuneHuggingDoll(t, {
          pos: [-0.08, S.kitchen.floorY, 2.98],
          rotY: -2.42,
          worried: -0.70,
          eyes: 'normal',
          mouth: talkingMouth(t, 'JUNE', 'closed', 3),
          head: [-0.04, -0.22, 0.02],
          look: [-0.18, 0.10],
        });

        camera.fov = 40;
        camera.position.set(lerp(-0.02, -0.04, push) + driftX, 1.92 + driftY, lerp(1.48, 1.56, push));
        camera.lookAt(-0.38, 1.96, 3.55);
      },
    },
    { // 4. POV: the mitten turns the deadbolt at sfx "bolt". Deadbolt centred and lit.
      id: 4, t: S_(4),
      act(t, lt, dur) {
        S.povHands.root.visible = true;
        applyInteriorLook({
          lampPower: 1.15,
          windowPower: 0.85,
          doorBlue: 0.65,
          faceFillColor: '#ffbe78',
          faceFillIntensity: 0.72,
          faceFillPos: [-0.14, 2.08, 3.12],
          ambientIntensity: 0.10,
          hemiIntensity: 0.32,
        });

        // Grazing metallic highlight across the bevelled brass plate & raised thumb-turn
        S.grandpaRim.color.set('#ffd898');
        S.grandpaRim.intensity = 3.8;
        S.grandpaRim.distance = 2.5;
        S.grandpaRim.angle = Math.PI * 0.32;
        S.grandpaRim.position.set(-0.02, 2.18, 3.22);
        S.grandpaRim.target.position.set(-0.32, 1.86, 3.63);
        S.grandpaRim.target.updateMatrixWorld();

        const boltT = getSfxTime('bolt', SHOTS_BY_ID[4].s, SHOTS_BY_ID[4].e) ?? (SHOTS_BY_ID[4].s + 0.15);
        const turnU = smooth(clamp01((t - boltT) / Math.min(1.05, dur * 0.48)));
        const angle = lerp(-Math.PI * 0.5, 0.0, turnU);
        S.kitchen.setDeadbolt(angle);

        const shakeX = Math.sin(t * 32.0) * 0.0032 + Math.cos(t * 51.0) * 0.0018;
        const shakeY = Math.cos(t * 35.0) * 0.0028 + Math.sin(t * 21.0) * 0.0016;
        S.povHands.setTurn(angle, shakeX, shakeY);

        camera.fov = 40;
        camera.position.set(-0.335 + shakeX * 0.70, 1.855 + shakeY * 0.70, 3.08);
        camera.lookAt(-0.32 + shakeX * 1.15, 1.855 + shakeY * 1.15, 3.63);
      },
    },
    { // 5. From inside, door swings slowly inward over sfx "creak". Blue light fans across floorboards. Grandpa standing full figure, arms at sides, smiling.
      id: 5, t: S_(5),
      act(t, lt, dur) {
        S.kitchen.setDeadbolt(0.0);
        const creakT = getSfxTime('creak', SHOTS_BY_ID[5].s, SHOTS_BY_ID[5].e) ?? (SHOTS_BY_ID[5].s + 0.12);
        const openU = smooth(clamp01((t - creakT) / Math.max(0.85, dur - (creakT - SHOTS_BY_ID[5].s) - 0.15)));
        const doorAngle = lerp(0.04, 1.32, openU);
        S.kitchenExt.setDoorOpen(doorAngle);

        applyInteriorLook({
          lampPower: 0.45,
          windowPower: 0.75,
          doorBlue: lerp(0.35, 1.10, openU),
          faceFillColor: '#769be2',
          faceFillIntensity: lerp(0.20, 0.52, openU),
          faceFillPos: [-0.66, 2.20, 3.40],
          ambientIntensity: 0.07,
          hemiIntensity: 0.34,
          vignette: 0.28,
        });

        // Shadow-casting blue dusk light fanning across the floorboards as the door opens
        S.kitchenExt.setDoorFloorSpill(lerp(0.4, 7.2, openU));

        // Cool outdoor dusk backlight + subtle warm interior rim so Grandpa's figure & flannel read clearly
        S.coolRim.color.set('#7fa8f0');
        S.coolRim.intensity = lerp(1.0, 4.4, openU);
        S.coolRim.angle = Math.PI * 0.42;
        S.coolRim.position.set(-0.66, 2.75, 5.10);
        S.coolRim.target.position.set(-0.66, 1.75, 3.92);
        S.coolRim.target.updateMatrixWorld();

        S.grandpaRim.color.set('#ffb466');
        S.grandpaRim.intensity = 1.6;
        S.grandpaRim.angle = Math.PI * 0.34;
        S.grandpaRim.position.set(0.15, 2.25, 2.80);
        S.grandpaRim.target.position.set(-0.66, 1.85, 3.92);
        S.grandpaRim.target.updateMatrixWorld();

        poseGrandpaAtTable(0.0);
        poseGrandpaStanding(t, {
          pos: [-0.66, S.backPorch.deckY, 3.92],
          rotY: Math.PI,
          head: [-0.02, 0.0, 0.015],
          mouth: 'smile',
          blink: false,
        });

        const driftX = Math.sin(t * 1.8) * 0.003;
        const driftY = Math.cos(t * 1.4) * 0.0025;
        camera.fov = 54;
        camera.position.set(-0.28 + driftX, 1.88 + driftY, lerp(1.12, 1.00, openU));
        camera.lookAt(-0.64, 1.76, 3.88);
      },
    },
    { // 6. Him from the waist up in the doorway. No blinking.
      id: 6, t: S_(6),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        S.kitchen.setDeadbolt(0.0);
        S.kitchenExt.setDoorOpen(1.32);
        S.kitchenExt.setDoorFloorSpill(6.2);

        applyInteriorLook({
          lampPower: 0.55,
          windowPower: 0.65,
          doorBlue: 1.15,
          faceFillColor: '#7ea2e6',
          faceFillIntensity: 0.58,
          faceFillPos: [-0.52, 2.26, 3.35],
          ambientIntensity: 0.07,
          hemiIntensity: 0.30,
          vignette: 0.28,
        });

        S.coolRim.color.set('#80a8f0');
        S.coolRim.intensity = 3.6;
        S.coolRim.angle = Math.PI * 0.40;
        S.coolRim.position.set(-0.66, 2.68, 4.95);
        S.coolRim.target.position.set(-0.66, 2.15, 3.92);
        S.coolRim.target.updateMatrixWorld();

        S.grandpaRim.color.set('#ffb466');
        S.grandpaRim.intensity = 1.8;
        S.grandpaRim.angle = Math.PI * 0.34;
        S.grandpaRim.position.set(0.15, 2.28, 2.80);
        S.grandpaRim.target.position.set(-0.66, 2.05, 3.92);
        S.grandpaRim.target.updateMatrixWorld();

        poseGrandpaAtTable(0.0);
        poseGrandpaStanding(t, {
          pos: [-0.66, S.backPorch.deckY, 3.92],
          rotY: Math.PI,
          head: [-0.01, 0.0, 0.015],
          mouth: talkingMouth(t, 'GRANDPA', 'smile', 6),
          eerie: true,
          blink: false, // Strictly no blinking
        });

        camera.fov = 40;
        camera.position.set(-0.52, 2.22, lerp(2.14, 2.28, push));
        camera.lookAt(-0.66, 2.20, 3.92);
      },
    },
    { // 7. Slow push on the empty chair pile pulled back from table, three-quarter front, clear of table/tablecloth.
      id: 7, t: S_(7),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        S.kitchen.setDeadbolt(0.0);
        S.kitchenExt.setDoorOpen(1.25);

        // Pull chair + pile ~0.70 m back from table for Shot 7 only, turned three-quarters to the camera
        const pileX = 0.36;
        const pileY = S.kitchen.floorY;
        const pileZ = 1.36;
        const pileRotY = 1.85;
        S.kitchenExt.setChairGrandpaTransform(pileX, pileY, pileZ, pileRotY);
        S.emptyChairPile.root.position.set(pileX, pileY, pileZ);
        S.emptyChairPile.root.rotation.y = pileRotY;
        S.emptyChairPile.root.visible = true;

        applyInteriorLook({
          lampPower: 1.18,
          windowPower: 0.72,
          doorBlue: 0.40,
          faceFillColor: '#e8a868',
          faceFillIntensity: 0.28,
          faceFillPos: [0.95, 1.85, 0.45],
          ambientIntensity: 0.09,
          hemiIntensity: 0.30,
          vignette: 0.26,
        });

        // Warm overhead lamp spill highlighting the collapsed flannel folds, open collar, olive cap, and straw
        S.grandpaRim.color.set('#ffc27a');
        S.grandpaRim.intensity = 2.2;
        S.grandpaRim.distance = 4.8;
        S.grandpaRim.angle = Math.PI * 0.36;
        S.grandpaRim.position.set(0.58, 2.42, 2.30);
        S.grandpaRim.target.position.set(pileX, 1.26, pileZ);
        S.grandpaRim.target.updateMatrixWorld();

        S.kitchen.setLampSway(Math.cos(t * 1.4) * 0.008, Math.sin(t * 1.8) * 0.014);

        const driftX = Math.sin(t * 1.9) * 0.002;
        const driftY = Math.cos(t * 1.5) * 0.0018;
        camera.fov = 44;
        camera.position.set(lerp(1.36, 1.28, push) + driftX, lerp(1.88, 1.83, push) + driftY, lerp(-0.09, 0.02, push));
        camera.lookAt(pileX, 1.34, pileZ);
      },
    },
    { // 8. Low close-up of him inside the kitchen under the lamp, centered face with both eyes in frame, clear upturned smile.
      id: 8, t: S_(8),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        S.kitchen.setDeadbolt(0.0);
        S.kitchenExt.setDoorOpen(0.95);
        S.emptyChairPile.root.visible = true;

        applyInteriorLook({
          lampPower: 1.38,
          windowPower: 0.45,
          doorBlue: 0.25,
          faceFillColor: '#ffbe78',
          faceFillIntensity: 0.62,
          faceFillPos: [-0.36, 1.92, 1.72], // Low warm bounce from below catches wide smile & eyes glinting under cap brim
          ambientIntensity: 0.05,
          hemiIntensity: 0.22,
          vignette: 0.30,
        });

        // Rim light catching cap edge, shoulder flannel & glint along cheek
        S.grandpaRim.color.set('#ffb466');
        S.grandpaRim.intensity = 3.2;
        S.grandpaRim.distance = 4.5;
        S.grandpaRim.angle = Math.PI * 0.34;
        S.grandpaRim.position.set(0.45, 2.52, 2.55);
        S.grandpaRim.target.position.set(-0.22, 2.40, 2.38);
        S.grandpaRim.target.updateMatrixWorld();

        S.kitchen.setLampSway(Math.cos(t * 1.4) * 0.008, Math.sin(t * 1.7) * 0.012);

        poseGrandpaStanding(t, {
          pos: [-0.22, S.kitchen.floorY, 2.38],
          rotY: Math.PI - 0.20,
          head: [0.06, -0.02, 0.015],
          mouth: talkingMouth(t, 'GRANDPA', 'smile', 8),
          eerie: true,
          blink: false,
        });

        camera.fov = 44;
        camera.position.set(-0.34, 2.04, lerp(1.16, 1.30, push));
        camera.lookAt(-0.182, 2.425, 2.192);
      },
    },
    { // 9. Looking up at the ceiling boards and the lamp. sfx "steps" starts at its cue time with 3 steps 0.95 s apart: lamp jolts and dust falls.
      id: 9, t: S_(9),
      act(t) {
        S.kitchen.setDeadbolt(0.0);
        S.kitchenExt.setDoorOpen(0.85);
        S.dustFall.root.visible = true;

        applyInteriorLook({
          lampPower: 1.25,
          windowPower: 0.70,
          doorBlue: 0.20,
          faceFillColor: '#ffba72',
          faceFillIntensity: 0.42,
          faceFillPos: [0.40, 2.50, 2.25],
          ambientIntensity: 0.07,
          hemiIntensity: 0.28,
          vignette: 0.28,
        });

        const stepTimes = getEventTimes('steps', 3, 0.95, SHOTS_BY_ID[9].s, SHOTS_BY_ID[9].e);
        let joltRotZ = 0;
        let joltRotX = 0;
        let joltDropY = 0;
        let camShake = 0;

        for (let si = 0; si < stepTimes.length; si++) {
          const dt = t - stepTimes[si];
          if (dt >= 0 && dt < 0.90) {
            const env = Math.exp(-dt * 4.5);
            const sign = si % 2 === 0 ? 1 : -1;
            joltRotZ += sign * env * 0.055 * Math.sin(dt * 12.0 + 0.4);
            joltRotX += env * 0.030 * Math.cos(dt * 10.5);
            joltDropY -= Math.exp(-dt * 12.0) * 0.016 * Math.abs(Math.sin(dt * 28.0));
            camShake += Math.exp(-dt * 12.0) * Math.sin(dt * 46.0) * 0.008;
          }
        }

        S.kitchenExt.setLampJolt(
          joltDropY,
          Math.cos(t * 1.4) * 0.006 + joltRotX,
          Math.sin(t * 1.8) * 0.010 + joltRotZ
        );
        S.dustFall.update(t, stepTimes);

        const driftX = Math.sin(t * 1.9) * 0.003;
        const driftY = Math.cos(t * 1.6) * 0.003;
        camera.fov = 52;
        camera.position.set(0.12 + driftX, 1.80 + driftY + camShake, 1.85);
        camera.lookAt(0.56 + driftX * 0.5, 3.25 + camShake * 1.5, 2.62);
      },
    },
    { // 10. Up the dark staircase from the bottom. Bedroom door opens a little on the line, widening the strip of light.
      id: 10, t: S_(10),
      act(t, lt, dur) {
        S.kitchen.setDeadbolt(0.0);
        S.kitchenExt.setDoorOpen(0.75);
        S.emptyChairPile.root.visible = true;

        const line10 = getLineForShot(10);
        const openStart = line10 ? line10.s : (SHOTS_BY_ID[10].s + dur * 0.25);
        const openEnd = line10 ? Math.min(SHOTS_BY_ID[10].e, openStart + 1.4) : (SHOTS_BY_ID[10].s + dur * 0.85);
        const openU = smooth(clamp01((t - openStart) / Math.max(0.4, openEnd - openStart)));

        const doorAngle = lerp(-0.32, -0.78, openU);
        S.staircase.setBedroomDoorOpen(doorAngle);

        applyInteriorLook({
          lampPower: 0.42,
          windowPower: 0.65,
          doorBlue: 0.28,
          bedroomPower: lerp(0.85, 1.35, openU),
          faceFillColor: '#e8c698',
          faceFillIntensity: 0.50,
          faceFillPos: [1.35, 2.15, 2.45],
          ambientIntensity: 0.12,
          hemiIntensity: 0.38,
          vignette: 0.28,
        });

        // Soft cool kitchen dusk light grazing the bottom newel post, oak banister, spindles & lower stair risers
        S.coolRim.color.set('#7a98cc');
        S.coolRim.intensity = 3.4;
        S.coolRim.distance = 5.5;
        S.coolRim.angle = Math.PI * 0.42;
        S.coolRim.position.set(0.75, 2.25, 1.65);
        S.coolRim.target.position.set(1.75, 1.55, 3.25);
        S.coolRim.target.updateMatrixWorld();

        // Warm upstairs bedroom bounce spilling softly down onto the worn oak stair treads from top to bottom
        S.grandpaRim.color.set('#ffcf86');
        S.grandpaRim.intensity = 2.8;
        S.grandpaRim.distance = 4.5;
        S.grandpaRim.angle = Math.PI * 0.38;
        S.grandpaRim.position.set(1.895, 2.95, 4.10);
        S.grandpaRim.target.position.set(1.85, 1.35, 3.15);
        S.grandpaRim.target.updateMatrixWorld();

        const push = smooth(clamp01(lt / dur));
        const driftX = Math.sin(t * 1.7) * 0.003;
        const driftY = Math.cos(t * 1.4) * 0.003;
        camera.fov = 62;
        camera.position.set(1.52 + driftX, 1.68 + driftY, lerp(1.45, 1.58, push));
        camera.lookAt(1.90, 2.95, 5.65);
      },
    },
    { // 11. June at the foot of the stairs, face up, relieved small smile, warm light on her face, Grandpa out of focus or in shadow far behind her.
      id: 11, t: S_(11),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        S.kitchen.setDeadbolt(0.0);
        S.kitchenExt.setDoorOpen(0.75);
        S.emptyChairPile.root.visible = true;
        S.staircase.setBedroomDoorOpen(-0.72);

        applyInteriorLook({
          lampPower: 0.22,
          windowPower: 0.35,
          doorBlue: 0.30,
          bedroomPower: 1.25,
          faceFillColor: '#ffcf86',
          faceFillIntensity: 0.88,
          faceFillPos: [1.92, 2.55, 3.45], // Warm upstairs light falling onto June's upturned face
          ambientIntensity: 0.05,
          hemiIntensity: 0.22,
          vignette: 0.28,
        });

        // Subtle cool rim on Grandpa far behind June so his shadowed silhouette reads clearly on a phone
        S.coolRim.color.set('#6f96d8');
        S.coolRim.intensity = 2.2;
        S.coolRim.angle = Math.PI * 0.38;
        S.coolRim.position.set(1.55, 2.55, 1.35);
        S.coolRim.target.position.set(0.88, 2.15, 0.35);
        S.coolRim.target.updateMatrixWorld();

        poseJuneHuggingDoll(t, {
          pos: [1.82, S.kitchen.floorY, 2.66],
          rotY: 0.10,
          worried: 0.18, // Relieved small smile
          eyes: 'normal',
          mouth: talkingMouth(t, 'JUNE', 'closed', 11),
          head: [-0.40, 0.04, 0.04],
          look: [0.04, 0.36],
        });

        // Grandpa standing still far behind June in the shadowed front kitchen
        poseGrandpaStanding(t, {
          pos: [0.88, S.kitchen.floorY, 0.35],
          rotY: 0.14,
          head: [-0.02, 0.02, 0.02],
          mouth: 'smile',
          eerie: true,
          blink: false,
        });

        camera.fov = 42;
        camera.position.set(2.06, 2.12, lerp(3.90, 3.78, push));
        camera.lookAt(1.76, 1.98, 2.66);
      },
    },
    { // 12. Closer on Grandma on the landing, rim-lit; the cap-and-shoulders silhouette in the lit doorway behind her, appearing by a slow half step on "Grandpa's up here with me".
      id: 12, t: S_(12),
      act(t, lt, dur) {
        const push = smooth(clamp01(lt / dur));
        S.staircase.setBedroomDoorOpen(-1.08);
        S.doorSilhouette.root.visible = true;

        const line12 = getLineForShot(12);
        const stepStart = line12 ? lerp(line12.s, line12.e, 0.42) : (SHOTS_BY_ID[12].s + dur * 0.45);
        const stepEnd = line12 ? line12.e : (SHOTS_BY_ID[12].s + dur * 0.90);
        const stepU = smooth(clamp01((t - stepStart) / Math.max(0.35, stepEnd - stepStart)));
        S.doorSilhouette.setStep(stepU);

        applyInteriorLook({
          lampPower: 0.18,
          windowPower: 0.25,
          doorBlue: 0.15,
          bedroomPower: 1.55,
          faceFillColor: '#ffcf86',
          faceFillIntensity: 0.22, // Keep room fill gentle so doorway silhouette stays crisp & dark
          faceFillPos: [1.62, 4.18, 4.55],
          ambientIntensity: 0.06,
          hemiIntensity: 0.22,
          vignette: 0.28,
        });

        // Dedicated warm rim shining through the open doorway onto Grandma's grey bun, hair wings, round shoulders & shawl
        S.grandpaRim.color.set('#ffcf86');
        S.grandpaRim.intensity = 5.4;
        S.grandpaRim.distance = 4.0;
        S.grandpaRim.angle = Math.PI * 0.36;
        S.grandpaRim.position.set(2.05, 4.86, 6.38);
        S.grandpaRim.target.position.set(1.66, 4.42, 5.70);
        S.grandpaRim.target.updateMatrixWorld();

        // Tight warm fill light on Grandma's face, wire glasses, bun & dusty-lilac shawl (stops at 1.75 m before the silhouette at 1.85 m)
        S.coolRim.color.set('#ffd49c');
        S.coolRim.intensity = 4.2;
        S.coolRim.distance = 1.75;
        S.coolRim.angle = Math.PI * 0.30;
        S.coolRim.position.set(1.44, 4.48, 4.78);
        S.coolRim.target.position.set(1.64, 4.38, 5.68);
        S.coolRim.target.updateMatrixWorld();

        poseGrandmaOnLanding(t, talkingMouth(t, 'GRANDMA', 'closed', 12));

        camera.fov = 58;
        camera.position.set(1.84, 4.14, lerp(4.50, 4.62, push));
        camera.lookAt(1.78, 4.44, 5.68);
      },
    },
    { // 13. The back door slams at sfx "slam"; the deadbolt turns by itself 0.8 s later.
      id: 13, t: S_(13),
      act(t) {
        const slamT = getSfxTime('slam', SHOTS_BY_ID[13].s, SHOTS_BY_ID[13].e) ?? (SHOTS_BY_ID[13].s + 0.25);
        const boltT = slamT + 0.80;

        // Slam from ajar (0.50 rad) to closed (0) over 0.14 s with realistic latch bounce
        const slamU = clamp01((t - slamT) / 0.14);
        let doorAngle = lerp(0.50, 0.0, slamU * slamU);
        let flinch = 0;
        if (t >= slamT + 0.14) {
          const dt = t - (slamT + 0.14);
          doorAngle = Math.max(0.0, Math.exp(-dt * 18.0) * 0.032 * Math.sin(dt * 52.0));
          flinch = Math.exp(-dt * 14.0) * 0.008 * Math.sin(dt * 44.0);
        }
        S.kitchenExt.setDoorOpen(doorAngle);

        const boltU = smooth(clamp01((t - boltT) / 0.28));
        S.kitchen.setDeadbolt(lerp(0.0, -Math.PI * 0.5, boltU));

        applyInteriorLook({
          lampPower: 0.45,
          windowPower: 0.65,
          doorBlue: 0.90,
          faceFillColor: '#ffb872',
          faceFillIntensity: 0.52,
          faceFillPos: [-0.20, 2.02, 2.85], // Catching brass deadbolt clearly so it gleams as it turns by itself
          ambientIntensity: 0.06,
          hemiIntensity: 0.24,
          vignette: 0.28,
        });

        const driftX = Math.sin(t * 2.0) * 0.0025;
        const driftY = Math.cos(t * 1.6) * 0.002;
        camera.fov = 44;
        camera.position.set(-0.45 + driftX, 1.94 + driftY + flinch, 1.95);
        camera.lookAt(-0.48 + driftX, 1.96 + flinch * 1.4, 3.65);
      },
    },
    { // 14. POV slow turn that lands on Grandpa standing very close, looking down at us, smiling. One piece of straw drifts from his sleeve.
      id: 14, t: S_(14),
      act(t, lt, dur) {
        S.kitchen.setDeadbolt(-Math.PI * 0.5);
        S.kitchenExt.setDoorOpen(0.0);
        S.fallingStraw.root.visible = true;

        applyInteriorLook({
          lampPower: 1.05,
          windowPower: 0.55,
          doorBlue: 0.25,
          faceFillColor: '#ffb466',
          faceFillIntensity: 0.44,
          faceFillPos: [0.15, 2.15, 1.25],
          ambientIntensity: 0.06,
          hemiIntensity: 0.24,
          vignette: 0.30,
        });

        // Subtle cool dusk rim behind Grandpa so his shoulders and cap separate cleanly from front wall
        S.coolRim.color.set('#6a8fd4');
        S.coolRim.intensity = 2.4;
        S.coolRim.distance = 5.5;
        S.coolRim.angle = Math.PI * 0.38;
        S.coolRim.position.set(-0.85, 2.48, -0.20);
        S.coolRim.target.position.set(-0.42, 2.28, 0.02);
        S.coolRim.target.updateMatrixWorld();

        // Warm lamp-side highlight catching his chest & the drifting golden straw in front of his chest
        S.grandpaRim.color.set('#ffc880');
        S.grandpaRim.intensity = 2.8;
        S.grandpaRim.distance = 4.5;
        S.grandpaRim.angle = Math.PI * 0.32;
        S.grandpaRim.position.set(0.35, 2.30, 1.35);
        S.grandpaRim.target.position.set(-0.36, 2.02, 0.30);
        S.grandpaRim.target.updateMatrixWorld();

        poseGrandpaStanding(t, {
          pos: [-0.42, S.kitchen.floorY, 0.02],
          rotY: 0.14,
          head: [0.16, 0.0, 0.025], // Looking down at ME
          mouth: 'smile',
          eerie: true,
          blink: false,
          armsForward: 0.0,
        });

        const turnU = smooth(clamp01((lt - 0.10) / (dur * 0.56)));
        const strawStart = Math.max(0.1, dur - 1.15);
        const strawU = clamp01((lt - strawStart) / Math.max(0.3, dur - strawStart));
        S.fallingStraw.root.visible = lt >= strawStart - 0.05;
        S.fallingStraw.update(strawU, new THREE.Vector3(-0.31, 2.16, 0.28));

        // Slow tense POV turn from back-right kitchen (+Z / -X) around to Grandpa right behind us
        const camPos = new THREE.Vector3(-0.28, 1.78, 1.08);
        const startYaw = 0.22; // Looking toward back-right kitchen
        const endTarget = new THREE.Vector3(-0.42, 2.24, 0.02);
        const endYaw = Math.atan2(endTarget.x - camPos.x, endTarget.z - camPos.z); // clockwise turn through -X
        const startPitch = 0.02;
        const endPitch = Math.atan2(endTarget.y - camPos.y, Math.hypot(endTarget.x - camPos.x, endTarget.z - camPos.z));

        const yaw = lerp(startYaw, endYaw, turnU);
        const pitch = lerp(startPitch, endPitch, turnU);
        const lookDist = 1.0;
        const lx = camPos.x + Math.sin(yaw) * Math.cos(pitch) * lookDist;
        const ly = camPos.y + Math.sin(pitch) * lookDist;
        const lz = camPos.z + Math.cos(yaw) * Math.cos(pitch) * lookDist;

        const driftX = Math.sin(t * 2.1) * 0.0025;
        const driftY = Math.cos(t * 1.7) * 0.002;
        camera.fov = 52;
        camera.position.set(camPos.x + driftX, camPos.y + driftY, camPos.z);
        camera.lookAt(lx, ly, lz);
      },
    },
    { // 15. End card over a dim hold on the kitchen with the stairs on the left and the back door on the right.
      id: 15, t: S_(15),
      act(t) {
        S.kitchen.setDeadbolt(-Math.PI * 0.5);
        S.kitchenExt.setDoorOpen(0.0);
        S.emptyChairPile.root.visible = true;
        S.staircase.setBedroomDoorOpen(-0.75);

        applyInteriorLook({
          lampPower: 0.48,
          windowPower: 0.90,
          doorBlue: 1.45,
          bedroomPower: 1.85,
          faceFillColor: '#8ba8dc',
          faceFillIntensity: 0.46,
          faceFillPos: [0.20, 2.10, 2.30],
          ambientIntensity: 0.13,
          hemiIntensity: 0.42,
          vignette: 0.24,
        });

        // Warm upstairs bedroom light strip spilling visibly down the top of the stairs on the left
        S.grandpaRim.color.set('#ffcf86');
        S.grandpaRim.intensity = 6.5;
        S.grandpaRim.distance = 5.5;
        S.grandpaRim.angle = Math.PI * 0.34;
        S.grandpaRim.position.set(2.05, 4.10, 5.10);
        S.grandpaRim.target.position.set(1.85, 2.15, 3.45);
        S.grandpaRim.target.updateMatrixWorld();

        // Soft cool fill so the lower stair treads, banister & newel post (left) and back door (right) read cleanly behind card text
        S.coolRim.color.set('#88aee8');
        S.coolRim.intensity = 3.2;
        S.coolRim.distance = 6.0;
        S.coolRim.angle = Math.PI * 0.44;
        S.coolRim.position.set(0.35, 2.35, 1.45);
        S.coolRim.target.position.set(1.55, 1.65, 3.15);
        S.coolRim.target.updateMatrixWorld();

        S.kitchen.setLampSway(0.004 * Math.cos(t * 1.0), 0.006 * Math.sin(t * 1.3));

        camera.fov = 80;
        camera.position.set(0.68, 2.04, -0.20);
        camera.lookAt(0.60, 2.12, 3.65);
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
  S.grandpaInside.root.visible = false;
  S.grandpaInsideShadow.visible = false;
  S.grandpaInsideStraw.setStrawVisible(false);
  S.emptyChairPile.root.visible = false;
  S.grandpaDoor.root.visible = false;
  S.grandpaDoorShadow.visible = false;
  S.grandpaDoorEerie.setEerieSmile(false, 'smile');
  S.grandma.root.visible = false;
  S.grandmaShadow.visible = false;
  S.doorSilhouette.root.visible = false;
  S.dustFall.root.visible = false;
  S.fallingStraw.root.visible = false;

  S.grandpaRim.intensity = 0.0;
  S.grandpaRim.distance = 4.5;
  S.grandpaRim.angle = Math.PI * 0.36;
  S.grandpaRim.penumbra = 0.85;
  S.coolRim.intensity = 0.0;
  S.coolRim.distance = 5.5;
  S.coolRim.angle = Math.PI * 0.38;
  S.coolRim.penumbra = 0.85;

  S.kitchen.setDoorKnock(0, 0);
  S.kitchenExt.setDoorOpen(0);
  S.kitchenExt.setDoorFloorSpill(0);
  S.kitchenExt.setLampJolt(0, 0, 0);
  S.kitchenExt.setChairGrandpaTransform(0.44, S.kitchen.floorY, 2.06, 0.22);
  S.emptyChairPile.root.position.set(0.44, S.kitchen.floorY, 2.06);
  S.emptyChairPile.root.rotation.y = 0.22;
  S.kitchen.setDeadbolt(-Math.PI * 0.5);
  S.staircase.setBedroomDoorOpen(-0.22);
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
  ctx.fillText('Part 3', W_ / 2, topY + 62);

  ctx.fillStyle = '#F8C26A';
  ctx.font = '600 28px Georgia, "Times New Roman", serif';
  ctx.fillText('You chose B', W_ / 2, topY + 106);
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

function getEndCardTime() {
  if (typeof CUES.end_card === 'number') return CUES.end_card;
  if (CUES.end_card && typeof CUES.end_card.t === 'number') return CUES.end_card.t;
  return SHOTS_BY_ID[15]?.s ?? CUES.duration;
}

function drawCaption(t) {
  if (t >= getEndCardTime()) return;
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

function parseEndCardOptions() {
  const ec = typeof CUES.end_card === 'object' && CUES.end_card ? CUES.end_card : null;
  const raw = Array.isArray(ec?.options) ? ec.options : null;
  if (raw && raw.length >= 2) {
    return raw.slice(0, 2).map((opt, idx) => {
      if (typeof opt === 'string') {
        const m = /^([A-Za-z])\s*([\u00B7·:\-].*)$/.exec(opt.trim());
        return m ? [m[1], ' ' + m[2]] : [idx === 0 ? 'A' : 'B', ' \u00B7 ' + opt.trim()];
      }
      if (opt && typeof opt === 'object') {
        const key = opt.key || opt.letter || (idx === 0 ? 'A' : 'B');
        const label = opt.label || opt.text || '';
        return [key, label.startsWith(' \u00B7') ? label : ' \u00B7 ' + label];
      }
      return idx === 0 ? ['A', ' \u00B7 Upstairs to Grandma'] : ['B', ' \u00B7 Out to the field'];
    });
  }
  return [
    ['A', ' \u00B7 Upstairs to Grandma'],
    ['B', ' \u00B7 Out to the field'],
  ];
}

function drawEndCard() {
  ctx.fillStyle = 'rgba(10, 12, 18, 0.14)';
  ctx.fillRect(0, 0, W_, H);

  ctx.save();
  ctx.shadowColor = 'rgba(14, 6, 3, 0.92)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;

  const ec = typeof CUES.end_card === 'object' && CUES.end_card ? CUES.end_card : null;
  const title = ec?.title || ec?.question || 'Where do you run?';
  ctx.font = '700 72px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#FFF3D6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(title, W_ / 2, Math.round(H * 0.22));

  ctx.font = '600 60px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  const opts = parseEndCardOptions();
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

  if (t >= getEndCardTime()) {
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
