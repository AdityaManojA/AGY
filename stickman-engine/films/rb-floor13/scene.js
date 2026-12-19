// FLOOR 13 • Part 1 (slug rb-floor13): 57.6 s blocky-avatar POV horror reel (Style C).
// Pure function of time: renderFrame(i) sets every piece of state from t = i / FPS.
import { THREE, W_, H, FPS, clamp01, smooth, lerp, lerp3, resetPose } from '../party-town/lib.js';
import { avatar } from './anime.js';
import {
  makeElevatorCar, makeFloor13Hallway, makePhoneHandset, makeOperatorHands,
  makeOperatorFull, makeKid, makeGrandma, makeMirrorMan,
} from './models.js';
import {
  walkAlong, idleBreath, reachArmToWorld, pointAtTarget, tugCoatPose, frozenStare, mirrorFrom,
} from './motion.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = './films/rb-floor13/';
const MIRROR_Z = 1.2;
const OFF = (c) => c.root.position.set(0, -200, 0);

// Key target coordinates in real & mirrored car space
const PANEL_13_POS = new THREE.Vector3(0.97, 1.622, -1.12);
const MIRROR_OPEN_POS = new THREE.Vector3(0.825, 1.10, 3.52);
const MIRROR_CLOSE_POS = new THREE.Vector3(0.975, 1.10, 3.52);
const SLEEVE_GRAB_POS = new THREE.Vector3(0.02, 0.94, -0.22);
const COAT_TUG_POS = new THREE.Vector3(-0.14, 0.86, 0.22);

let CUES, SHOTS_BY_ID, SFX = {};
let S; // { scene, car, mirrorCar, hallway, kid, grandma, me, mirrorKid, mirrorGrandma, mirrorMe, mirrorMan, povHands, povPhone }
let glr, ctx, composer, renderPass, bloomPass, camera, SHOTS;

function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function parseCues() {
  SHOTS_BY_ID = Object.fromEntries(CUES.shots.map((s) => [s.id, s]));
  SFX = Object.fromEntries(CUES.sfx.map((x) => [x.name, x.t]));
}

function buildWorld() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0B1012');

  // Cool dark teal shadow fill + subtle low-contrast ambient
  const hemi = new THREE.HemisphereLight('#5A828A', '#1B282B', 0.90);
  scene.add(hemi);
  const fill = new THREE.DirectionalLight('#4B7278', 0.28);
  fill.position.set(0.8, 2.2, 0.6);
  scene.add(fill);

  // Real car + mirrored duplicate car behind z = +1.2 + Floor 13 hallway
  const car = makeElevatorCar({ mirrored: false });
  scene.add(car.root);

  const mirrorCar = makeElevatorCar({ mirrored: true });
  scene.add(mirrorCar.root);

  const hallway = makeFloor13Hallway({ mirrored: false });
  scene.add(hallway);

  const mirrorHallway = makeFloor13Hallway({ mirrored: true });
  scene.add(mirrorHallway);

  // Cast
  const kid = makeKid({ mirrored: false });
  const grandma = makeGrandma();
  const me = makeOperatorFull(); // placed only when mirror needs ME (shots 13, 15, 19)

  const mirrorKid = makeKid({ mirrored: true });
  const mirrorGrandma = makeGrandma();
  const mirrorMe = makeOperatorFull();
  const mirrorMan = makeMirrorMan(); // exists ONLY in the mirror (shots 13, 15, 19, 21)

  [kid, grandma, me, mirrorKid, mirrorGrandma, mirrorMe, mirrorMan].forEach((c) => scene.add(c.root));

  // POV operator arms/gloves + lifted phone handset prop
  const povHands = makeOperatorHands();
  scene.add(povHands.root);
  const povPhone = makePhoneHandset();
  const cordMat = new THREE.MeshStandardMaterial({ color: '#23242A', roughness: 0.35, metalness: 0.15 });
  for (let ci = 0; ci < 16; ci++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.005, 8, 12), cordMat);
    coil.rotation.x = Math.PI / 2 + 0.15;
    coil.position.set(Math.sin(ci * 0.4) * 0.008, -0.12 - ci * 0.022, 0.006 * ci);
    povPhone.add(coil);
  }
  scene.add(povPhone);

  return {
    scene, hemi, fill, car, mirrorCar, hallway, mirrorHallway,
    kid, grandma, me, mirrorKid, mirrorGrandma, mirrorMe, mirrorMan,
    povHands, povPhone,
  };
}

function resetChar(c, face = 'calm_smile') {
  c.root.rotation.order = 'XYZ';
  resetPose(c);
  c.root.visible = true;
  c.root.scale.set(c.baseScaleX ?? c.baseScale ?? 1, c.baseScaleY ?? c.baseScale ?? 1, c.baseScaleZ ?? c.baseScale ?? 1);
  c.root.rotation.set(0, 0, 0);
  c.setFace(face);
  OFF(c);
}

function resetAll() {
  resetChar(S.kid, 'curious');
  resetChar(S.grandma, 'calm_smile');
  resetChar(S.me, 'shock');
  resetChar(S.mirrorKid, 'curious');
  resetChar(S.mirrorGrandma, 'calm_smile');
  resetChar(S.mirrorMe, 'shock');
  resetChar(S.mirrorMan, 'mirror_man');

  S.povHands.root.visible = false;
  S.povHands.left.g.visible = false;
  S.povHands.right.g.visible = false;
  S.povHands.left.g.position.set(0, 0, 0);
  S.povHands.left.g.rotation.set(0, 0, 0);
  S.povHands.right.g.position.set(0, 0, 0);
  S.povHands.right.g.rotation.set(0, 0, 0);
  S.povPhone.visible = false;
}

const put = (c, x, z, yaw = 0, y = 0) => {
  c.root.position.set(x, y, z);
  c.root.rotation.set(0, yaw, 0);
};

function syncMirror({ includeMe = false } = {}) {
  mirrorFrom(S.kid, S.mirrorKid, MIRROR_Z);
  S.mirrorKid.setFace(S.kidFace || 'curious');
  mirrorFrom(S.grandma, S.mirrorGrandma, MIRROR_Z);
  S.mirrorGrandma.setFace('calm_smile');
  if (includeMe) {
    mirrorFrom(S.me, S.mirrorMe, MIRROR_Z);
    S.mirrorMe.setFace(S.meFace || 'shock');
  } else {
    OFF(S.mirrorMe);
  }
}

function updateElevatorAt(t) {
  const clickT = SFX.click ?? 7.434;
  const flickerT = SFX.flicker ?? 15.704;
  const clunkT = SFX.clunk ?? 17.39;
  const doorsT = SFX.doors ?? 39.944;

  // Floor needle 1..13
  let floor = 1.0;
  if (t >= 13.121 && t < 14.804) {
    // Shot 6: needle starts to creep slightly
    floor = lerp(1.0, 1.35, smooth((t - 13.121) / (14.804 - 13.121))) + 0.04 * Math.sin(t * 26);
  } else if (t >= 14.804 && t < clunkT) {
    floor = 1.35 + 0.03 * Math.sin(t * 24);
  } else if (t >= clunkT && t < 19.22) {
    // Shot 8: clunk + sweeping rapidly past 8, 9, 10
    floor = lerp(1.35, 10.6, smooth((t - clunkT) / (19.22 - clunkT)));
  } else if (t >= 19.22 && t < 25.927) {
    // Shots 9-10: reaches 12 at end of shot 10
    floor = lerp(10.6, 12.0, smooth((t - 19.22) / (25.927 - 19.22)));
  } else if (t >= 25.927) {
    // Shot 11: passes 12 into blank 13 right on ding
    floor = lerp(12.0, 13.0, smooth(clamp01((t - 25.927) / 0.28)));
  }

  // Red 13 button bloom
  const glow13 = 0.94 + 0.06 * Math.sin(t * 4.5);

  // Doors slide open over 1.6 s from doors sfx
  const openK = t >= doorsT ? smooth(clamp01((t - doorsT) / 1.6)) : 0;

  // Seeded interior light flicker at sfx 'flicker' in shot 7
  let lightLv = t >= doorsT ? 0.88 : 1.0;
  if (t >= flickerT && t < flickerT + 0.46) {
    const idx = Math.floor((t - flickerT) * FPS);
    if (hash01(idx + 17) < 0.72) {
      lightLv = 0.14 + 0.36 * hash01(idx + 53);
    }
  }

  const phoneOnHook = t < clickT || t >= 17.34;
  const leverAng = t >= clunkT ? -0.24 : 0.28;

  for (const c of [S.car, S.mirrorCar]) {
    c.setFloor(floor);
    c.setGlow13(glow13);
    c.open(openK);
    c.setLight(lightLv);
    c.setPhoneOnHook(phoneOnHook);
    c.setLever(leverAng);
  }
  S.hallway.visible = openK > 0.005;
  S.mirrorHallway.visible = openK > 0.005;
}

// ---------- 21 Shots ----------
function buildShots() {
  const S_ = (id) => [SHOTS_BY_ID[id].s, SHOTS_BY_ID[id].e];

  return [
    { // 1. POV: kid on left third looking up curious, button panel + bright 13 on right, hand on lever
      id: 1, t: S_(1),
      cam: [[0.32, 1.52, 0.45], [0.32, 1.52, 0.45], [0.54, 1.38, -1.15], [0.54, 1.38, -1.15], 66],
      act(lt, t) {
        put(S.kid, 0.30, -0.58, 0.35);
        idleBreath(S.kid, t, 1);
        S.kid.head.rotation.set(-0.34, 0.12, 0);
        S.kid.setFace('curious'); S.kidFace = 'curious';

        put(S.grandma, -0.55, -0.82, Math.PI - 0.1);
        idleBreath(S.grandma, t, 2);
        S.grandma.setFace('calm_smile');

        S.povHands.root.visible = true;
        S.povHands.right.g.visible = true;
        S.povHands.right.g.position.set(0.76, 1.04, -0.35);
        S.povHands.right.g.rotation.set(0.16, -0.45, -0.05);
      },
    },
    { // 2. Close-up on the panel: 1 to 12 numbered and separate round glowing 13 button
      id: 2, t: S_(2),
      cam: [[0.88, 1.42, -0.24], [0.88, 1.42, -0.35], [0.90, 1.41, -1.15], [0.90, 1.41, -1.15], 45],
      act() {},
    },
    { // 3. Kid points at the 13 button; Grandma stands behind her smiling at the doors
      id: 3, t: S_(3),
      cam: [[0.42, 1.54, 0.75], [0.42, 1.54, 0.75], [0.22, 1.26, -0.95], [0.22, 1.26, -0.95], 66],
      act(lt, t) {
        put(S.kid, -0.18, -0.36, Math.PI - 0.58);
        pointAtTarget(S.kid, PANEL_13_POS, t);
        S.kid.head.rotation.set(-0.24, -0.38, 0);
        S.kid.setFace('curious'); S.kidFace = 'curious';

        put(S.grandma, -0.48, -0.84, Math.PI - 0.15);
        idleBreath(S.grandma, t, 2);
        S.grandma.setFace('calm_smile');
      },
    },
    { // 4. POV: gloved hand lifts the wall phone (click at 7.434), phone well lit
      id: 4, t: S_(4),
      cam: [[0.18, 1.54, 0.25], [0.18, 1.54, 0.25], [-1.14, 1.42, -0.40], [-1.14, 1.42, -0.40], 52],
      act(lt, t) {
        const lift = smooth(clamp01((t - (SFX.click ?? 7.434)) / 1.15));
        S.povHands.root.visible = true;
        S.povHands.left.g.visible = true;
        S.povHands.left.g.position.set(
          lerp(-0.56, -0.26, lift),
          lerp(1.28, 1.44, lift),
          lerp(-0.02, 0.14, lift)
        );
        S.povHands.left.g.rotation.set(
          lerp(0.16, 0.10, lift),
          lerp(0.84, 0.52, lift),
          0.10
        );
        if (t >= (SFX.click ?? 7.434)) {
          S.povPhone.visible = true;
          S.povPhone.position.set(
            lerp(-1.05, -0.52, lift),
            lerp(1.53, 1.50, lift),
            lerp(-0.40, -0.28, lift)
          );
          S.povPhone.rotation.set(0.12, 0.42, -0.18);
        }
      },
    },
    { // 5. Phone + cord at left edge held at ear (POV toward dial), needle steady on 1
      id: 5, t: S_(5),
      cam: [[0.05, 1.62, 0.55], [0.05, 1.62, 0.55], [-0.06, 2.20, -1.14], [-0.06, 2.20, -1.14], 62],
      act() {
        S.povHands.root.visible = true;
        S.povHands.left.g.visible = true;
        S.povHands.left.g.position.set(-0.08, 1.62, 0.22);
        S.povHands.left.g.rotation.set(0.14, 0.26, 0.12);

        S.povPhone.visible = true;
        S.povPhone.position.set(-0.17, 1.68, -0.15);
        S.povPhone.rotation.set(0.10, 0.35, -0.25);
      },
    },
    { // 6. Floor dial: needle starts to creep
      id: 6, t: S_(6),
      cam: [[0, 2.42, 0.21], [0, 2.42, 0.21], [0, 2.45, -1.14], [0, 2.45, -1.14], 52],
      act() {},
    },
    { // 7. Slow push-in on the wall phone body & coiled cord, cradle empty, with flicker
      id: 7, t: S_(7),
      cam: [[0.10, 1.50, 0.25], [-0.18, 1.46, 0.08], [-1.14, 1.38, -0.40], [-1.14, 1.38, -0.40], 50],
      act() {},
    },
    { // 8. Clunk + needle sweeps past 8, 9, 10
      id: 8, t: S_(8),
      camf(t) {
        const dt = Math.max(0, t - (SFX.clunk ?? 17.39));
        const jolt = 0.022 * Math.exp(-dt * 12) * Math.sin(dt * 48);
        return [[0, 2.42 + jolt, 0.21], [0, 2.45 + jolt * 0.5, -1.14], 52];
      },
      act() {},
    },
    { // 9. Grandma counting softly, eyes on the dial
      id: 9, t: S_(9),
      cam: [[0.48, 1.62, -1.00], [0.48, 1.62, -1.00], [-0.35, 1.48, 0.22], [-0.35, 1.48, 0.22], 48],
      act(lt, t) {
        put(S.grandma, -0.35, 0.22, Math.PI - 0.12);
        idleBreath(S.grandma, t, 2);
        S.grandma.head.rotation.x = -0.24;
        S.grandma.setFace('calm_smile');
      },
    },
    { // 10. Kid tugs Grandma's coat ("Grandma, we wanted the lobby.")
      id: 10, t: S_(10),
      cam: [[0.62, 1.62, -1.00], [0.62, 1.62, -1.00], [-0.08, 1.38, 0.20], [-0.08, 1.38, 0.20], 62],
      act(lt, t) {
        put(S.grandma, -0.35, 0.25, Math.PI - 0.10);
        idleBreath(S.grandma, t, 2);
        S.grandma.head.rotation.x = -0.15;
        S.grandma.setFace('calm_smile');

        put(S.kid, 0.18, 0.15, -Math.PI / 2 - 0.32);
        tugCoatPose(S.kid, COAT_TUG_POS, t);
        S.kid.setFace('worried'); S.kidFace = 'worried';
      },
    },
    { // 11. Needle passes 12 into blank brass + ding
      id: 11, t: S_(11),
      cam: [[0.12, 2.42, 0.18], [0.12, 2.42, 0.18], [0.12, 2.45, -1.14], [0.12, 2.45, -1.14], 50],
      act() {},
    },
    { // 12. Kid stares past me, frozen ("Mister. Look at the mirror.")
      id: 12, t: S_(12),
      cam: [[0.36, 1.56, 0.76], [0.36, 1.56, 0.76], [-0.35, 1.36, -0.65], [-0.35, 1.36, -0.65], 58],
      act(lt, t) {
        put(S.kid, -0.35, -0.65, 0.25);
        frozenStare(S.kid, t);
        S.kid.head.rotation.set(-0.12, -0.05, 0);
        S.kid.setFace('scared'); S.kidFace = 'scared';

        put(S.grandma, -0.62, -0.82, Math.PI - 0.15);
        S.grandma.setFace('calm_smile');
      },
    },
    { // 13. Silent beat: over-the-shoulder mirror reveal (~2 units from mirror) + slow push-in + boom
      id: 13, t: S_(13),
      camf(t) {
        const sh = SHOTS_BY_ID[13];
        const k = smooth(clamp01((t - sh.s) / (sh.e - sh.s)));
        const p = lerp3([0.62, 1.58, -0.82], [0.46, 1.72, 0.85], k);
        const look = lerp3([0.12, 1.46, 2.95], [0.36, 2.18, 3.05], k);
        const dt = Math.max(0, t - (SFX.boom ?? 31.669));
        const shk = 0.016 * Math.exp(-dt * 6) * Math.sin(dt * 38);
        return [[p[0] + shk, p[1] + shk * 0.6, p[2]], look, 60];
      },
      act(lt, t) {
        put(S.me, 0.14, -0.25, -0.05);
        idleBreath(S.me, t, 0);
        S.me.setFace('scared'); S.meFace = 'scared';

        put(S.kid, -0.56, -0.25, 0.12);
        frozenStare(S.kid, t);
        S.kid.setFace('scared'); S.kidFace = 'scared';

        put(S.grandma, -0.38, -0.75, 0.08);
        idleBreath(S.grandma, t, 2);
        S.grandma.setFace('calm_smile');

        syncMirror({ includeMe: true });

        // Tall grey Mirror Man standing right behind ME's left shoulder in the mirror ONLY
        put(S.mirrorMan, 0.40, 3.05, Math.PI - 0.12);
        S.mirrorMan.setFace('mirror_man');
      },
    },
    { // 14. POV turned from mirror: empty carpet & wall behind operator, kid at frame edge looking too
      id: 14, t: S_(14),
      camf(t) {
        const sh = SHOTS_BY_ID[14];
        const turn = smooth(clamp01((t - sh.s) / 0.25));
        const look = lerp3([0.10, 1.24, -0.35], [0.18, 1.08, -0.55], turn);
        return [[0.18, 1.56, 0.65], look, 68];
      },
      act(lt, t) {
        put(S.kid, -0.22, -0.38, 1.15);
        frozenStare(S.kid, t);
        S.kid.head.rotation.set(-0.08, -0.15, 0);
        S.kid.setFace('scared'); S.kidFace = 'scared';

        put(S.grandma, -0.65, -0.78, Math.PI - 0.1);
        idleBreath(S.grandma, t, 2);
        S.grandma.setFace('calm_smile');
        // Mirror Man is NOT present in real car (and OFF in this shot)
      },
    },
    { // 15. Same mirror framing as 13: Mirror Man's long finger holds OPEN button in reflection
      id: 15, t: S_(15),
      cam: [[0.62, 1.58, -0.82], [0.62, 1.58, -0.82], [0.12, 1.46, 2.95], [0.12, 1.46, 2.95], 60],
      act(lt, t) {
        put(S.me, 0.14, -0.25, -0.05);
        idleBreath(S.me, t, 0);
        S.me.setFace('scared'); S.meFace = 'scared';

        put(S.kid, -0.56, -0.25, 0.12);
        frozenStare(S.kid, t);
        S.kid.setFace('scared'); S.kidFace = 'scared';

        put(S.grandma, -0.38, -0.75, 0.08);
        idleBreath(S.grandma, t, 2);
        S.grandma.setFace('calm_smile');

        syncMirror({ includeMe: true });

        put(S.mirrorMan, 0.40, 3.05, Math.PI - 0.12);
        S.mirrorMan.setFace('mirror_man');
        reachArmToWorld(S.mirrorMan, 'armR', MIRROR_OPEN_POS);
      },
    },
    { // 16. Beat shot: doors slide open on lit red-carpet hallway, Grandma's silhouette in doorway
      id: 16, t: S_(16),
      cam: [[0.18, 1.56, 0.58], [0.18, 1.56, 0.58], [0.0, 1.36, -5.5], [0.0, 1.36, -5.5], 60],
      act(lt, t) {
        put(S.grandma, -0.16, -0.92, Math.PI);
        idleBreath(S.grandma, t, 2);
        S.grandma.setFace('calm_smile');

        put(S.kid, -0.56, -0.35, Math.PI - 0.2);
        frozenStare(S.kid, t);
        S.kid.setFace('scared'); S.kidFace = 'scared';
      },
    },
    { // 17. Grandma steps peacefully toward the open doors (slow push-in, faces below 30%)
      id: 17, t: S_(17),
      cam: [[0.62, 1.62, -2.25], [0.54, 1.62, -2.05], [-0.12, 1.56, -0.25], [-0.06, 1.64, -0.85], 58],
      act(lt, t) {
        const sh = SHOTS_BY_ID[17];
        const walkEnd = sh.s + 4.2;
        if (t < walkEnd) {
          walkAlong(S.grandma, -0.22, 0.25, -0.04, -0.95, sh.s, walkEnd, t, Math.PI);
        } else {
          put(S.grandma, -0.04, -0.95, Math.PI);
          idleBreath(S.grandma, t, 2);
        }
        S.grandma.setFace('calm_smile');

        put(S.kid, -0.58, 0.05, Math.PI - 0.2);
        frozenStare(S.kid, t);
        S.kid.setFace('scared'); S.kidFace = 'scared';
      },
    },
    { // 18. POV looking down-left at kid: scared face fully visible, hand grips maroon cuff at bottom
      id: 18, t: S_(18),
      cam: [[0.32, 1.56, 0.42], [0.32, 1.56, 0.42], [-0.22, 1.16, -0.48], [-0.22, 1.16, -0.48], 58],
      act(lt, t) {
        S.povHands.root.visible = true;
        S.povHands.left.g.visible = true;
        S.povHands.left.g.position.set(0.14, 0.92, 0.14);
        S.povHands.left.g.rotation.set(0.04, 0.28, 0.05);

        put(S.kid, -0.22, -0.46, 0.45);
        frozenStare(S.kid, t);
        S.kid.head.rotation.set(-0.34, 0.08, 0);
        reachArmToWorld(S.kid, 'armR', SLEEVE_GRAB_POS);
        S.kid.setFace('scared'); S.kidFace = 'scared';

        put(S.grandma, -0.04, -1.10, Math.PI);
        S.grandma.setFace('calm_smile');
      },
    },
    { // 19. Same mirror framing as 13/15: Mirror Man's long finger moves from OPEN to CLOSE
      id: 19, t: S_(19),
      cam: [[0.62, 1.58, -0.82], [0.62, 1.58, -0.82], [0.12, 1.46, 2.95], [0.12, 1.46, 2.95], 60],
      act(lt, t) {
        const sh = SHOTS_BY_ID[19];
        const moveK = smooth(clamp01((t - (sh.s + 0.25)) / 1.15));
        const btnTarget = new THREE.Vector3().lerpVectors(MIRROR_OPEN_POS, MIRROR_CLOSE_POS, moveK);

        put(S.me, 0.14, -0.25, -0.05);
        idleBreath(S.me, t, 0);
        S.me.setFace('scared'); S.meFace = 'scared';

        put(S.kid, -0.56, -0.25, 0.12);
        frozenStare(S.kid, t);
        S.kid.setFace('scared'); S.kidFace = 'scared';

        put(S.grandma, -0.04, -1.10, Math.PI);
        S.grandma.setFace('calm_smile');
        syncMirror({ includeMe: true });

        put(S.mirrorMan, 0.40, 3.05, Math.PI - 0.12);
        S.mirrorMan.setFace('mirror_man');
        reachArmToWorld(S.mirrorMan, 'armR', btnTarget);
      },
    },
    { // 20. POV: gloved hand hovers tensely between lever and panel ("What do I do?")
      id: 20, t: S_(20),
      cam: [[0.48, 1.52, -0.15], [0.48, 1.52, -0.15], [0.94, 1.22, -1.10], [0.94, 1.22, -1.10], 56],
      act(lt, t) {
        const wobbleX = 0.012 * Math.sin(t * 14);
        const wobbleY = 0.008 * Math.cos(t * 19);
        S.povHands.root.visible = true;
        S.povHands.right.g.visible = true;
        S.povHands.right.g.position.set(0.76 + wobbleX, 1.14 + wobbleY, -0.44);
        S.povHands.right.g.rotation.set(0.08, -0.34, -0.08);
      },
    },
    { // 21. Hold on open doors, Grandma at threshold (End card over darkened frame)
      id: 21, t: S_(21),
      cam: [[0.25, 1.56, 0.62], [0.25, 1.56, 0.62], [0.0, 1.38, -2.5], [0.0, 1.38, -2.5], 60],
      act(lt, t) {
        put(S.grandma, 0.0, -1.24, Math.PI);
        idleBreath(S.grandma, t, 2);
        S.grandma.setFace('calm_smile');

        put(S.kid, -0.55, -0.55, Math.PI - 0.3);
        frozenStare(S.kid, t);
        S.kid.setFace('scared'); S.kidFace = 'scared';

        syncMirror({ includeMe: false });
        // Mirror Man remains present in the mirror in shot 21 per spec
        put(S.mirrorMan, 0.40, 3.05, Math.PI - 0.12);
        S.mirrorMan.setFace('mirror_man');
      },
    },
  ];
}

// ---------- render & Style C overlays ----------
function shotAt(t) {
  return SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) || SHOTS[SHOTS.length - 1];
}

function setState(t, sh) {
  const lt = t - sh.t[0];
  const dur = Math.max(0.01, sh.t[1] - sh.t[0]);
  const k = smooth(clamp01(lt / dur));
  resetAll();
  updateElevatorAt(t);
  sh.act(lt, t);

  let p, look, fov;
  if (sh.camf) {
    [p, look, fov] = sh.camf(t);
  } else {
    const [from, to, lf, lt2, f] = sh.cam;
    p = lerp3(from, to, k);
    look = lerp3(lf, lt2, k);
    fov = f;
  }
  camera.fov = fov;
  camera.position.set(...p);
  camera.lookAt(...look);
  camera.updateProjectionMatrix();
  renderPass.scene = S.scene;
  renderPass.camera = camera;
}

function drawSpacedText(text, cx, y, spacing) {
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
  let x = cx - totalW / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x, y);
    x += widths[i] + spacing;
  }
}

function drawCoverTag(t) {
  if (t >= 2.4) return;
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;
  ctx.textBaseline = 'top';

  const topY = Math.round(H * 0.04);
  ctx.font = '600 64px Georgia, "Times New Roman", serif';
  drawSpacedText('FLOOR 13', W_ / 2, topY, 10);

  ctx.textAlign = 'center';
  ctx.font = '600 38px Georgia, "Times New Roman", serif';
  ctx.fillText('Part 1', W_ / 2, topY + 76);
  ctx.restore();
}

function wrapLines(text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return [text];
  const words = text.split(/\s+/);
  let best = [text];
  let bestMax = Infinity;
  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(' ');
    const l2 = words.slice(i).join(' ');
    const m = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width);
    if (m < bestMax) {
      bestMax = m;
      best = [l1, l2];
    }
  }
  return best;
}

function drawCaption(t) {
  if (t >= CUES.end_card) return;
  let active = null;
  for (const line of CUES.lines) {
    const sh = SHOTS_BY_ID[line.shot];
    if (sh && t >= line.s - 0.1 && t < sh.e) {
      active = line;
      break;
    }
  }
  if (!active) return;

  ctx.save();
  ctx.font = '600 58px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;

  const lines = wrapLines(active.text, 900);
  const topY = Math.round(H * 0.13);
  const lh = 72;
  lines.forEach((ln, idx) => ctx.fillText(ln, W_ / 2, topY + idx * lh));
  ctx.restore();
}

function drawEndCard() {
  // Darken held shot 21 picture by 35%
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(0, 0, W_, H);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;

  ctx.font = '700 72px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('What would you do?', W_ / 2, Math.round(H * 0.22));

  // Two options left-aligned inside a centred block at ~70% height
  ctx.font = '600 60px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  const opts = [
    ['A', ' \u00B7 Let her off'],
    ['B', ' \u00B7 Close the doors'],
  ];
  const fullW = Math.max(...opts.map(([k, rest]) => ctx.measureText(k + rest).width));
  const blockX = Math.round((W_ - fullW) / 2);
  const startY = Math.round(H * 0.70);
  const gap = 86;

  opts.forEach(([letter, rest], idx) => {
    const y = startY + idx * gap;
    ctx.fillStyle = '#e8b84a';
    ctx.fillText(letter, blockX, y);
    const lw = ctx.measureText(letter).width;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(rest, blockX + lw, y);
  });
  ctx.restore();
}

function renderFrame(i) {
  const t = i / FPS;
  const sh = shotAt(t);
  setState(t, sh);
  composer.render();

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
  await document.fonts.load('600 64px Georgia');
  await document.fonts.load('700 72px Georgia');

  ctx = document.getElementById('c').getContext('2d');
  const glc = document.createElement('canvas');
  glc.width = W_;
  glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false);
  glr.toneMapping = THREE.ACESFilmicToneMapping;
  glr.toneMappingExposure = 0.96;
  glr.outputColorSpace = THREE.SRGBColorSpace;
  glr.shadowMap.enabled = false;

  camera = new THREE.PerspectiveCamera(54, W_ / H, 0.08, 100);
  S = buildWorld();
  SHOTS = buildShots();

  composer = new EffectComposer(glr);
  composer.setSize(W_, H);
  renderPass = new RenderPass(S.scene, camera);
  composer.addPass(renderPass);
  bloomPass = new UnrealBloomPass(new THREE.Vector2(W_, H), 0.42, 0.22, 1.35);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  window.__film.frameCount = Math.round(CUES.duration * FPS);
  window.__film.renderFrame = (i) => {
    try { renderFrame(i); } catch (e) { console.error('FRAME ' + e.stack); throw e; }
  };
}

window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init().catch((e) => { console.error('INIT ' + e.stack); throw e; });
