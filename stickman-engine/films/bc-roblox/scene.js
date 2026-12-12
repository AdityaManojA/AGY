// Black Clover "Toilet Break" in the Roblox block look (slug: bc-roblox).
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import {
  THREE, W_, H, FPS, clamp01, smooth, lerp, lerp3, idle,
} from '../party-town/lib.js';
import { createCards } from '../../src/cards.js';
import {
  resetChar, walkCycle, runCycle, stompQueue, jawdropPose, castPose, oneHandSlash, readPaperPose, armsCrossedPose, scrubPose,
} from './chars.js';
import {
  buildCorridorSet, buildYardSet, buildHideoutSet, buildToiletSet,
  setYardLight, setGolemState, setHillSplit, setHideoutWalls,
} from './set.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const WORDS_URL = './films/bc-roblox/words.json';
const CARDS_URL = './films/bc-toilet/cards.json';
const DURATION = 42.0;
const YAMI_TALK = [
  [23.894, 24.899], [25.199, 26.49],
  [34.382, 35.605], [35.809, 36.352], [36.652, 37.576], [37.876, 38.746],
];

let WORDS = [], CARDS_CTRL = null, S = null, SHOTS = [];

function speakingAt(t, who) {
  for (let i = 0; i < WORDS.length; i++) {
    const w = WORDS[i];
    if (w.who === who && t >= w.t0 && t <= w.t1 + 0.04) return w;
  }
  return null;
}

function yamiTalkingAt(t) {
  return YAMI_TALK.some(([t0, t1]) => t >= t0 && t <= t1 + 0.04);
}

const put = (c, [x, y, z], yaw = 0) => {
  c.root.position.set(x, y, z);
  c.root.rotation.set(0, yaw, 0);
};

// ---------- reset ----------
function resetAll() {
  const cr = S.corridor;
  resetChar(cr.yami, 'calm');
  resetChar(cr.asta, 'grin');
  resetChar(cr.noelle, 'annoyed');
  resetChar(cr.magna, 'smug');
  resetChar(cr.bull1, 'worried');
  resetChar(cr.bull2, 'frown');
  cr.intactFrame.visible = true;
  cr.wreckedFrame.visible = false;
  cr.doorLeaf.visible = true;
  cr.doorLeaf.position.set(0, 3.9, 0);
  cr.doorLeaf.rotation.set(0, 0, 0);
  cr.steam.forEach((m) => { m.visible = false; });
  cr.golemFist.visible = false;
  cr.rift.visible = false;

  const yd = S.yard;
  setYardLight(yd, 'golden');
  resetChar(yd.yami, 'calm');
  resetChar(yd.asta, 'shout');
  resetChar(yd.noelle, 'determined');
  resetChar(yd.magna, 'smug');
  setGolemState(yd, { pos: yd.anchors.golem, walkU: 0, splitDt: -1 });
  setHillSplit(yd, -1);
  yd.golem.visible = false;
  yd.waterBolts.forEach((m) => { m.visible = false; });
  yd.fireball.visible = false;
  yd.fizzleSmoke.forEach((m) => { m.visible = false; });
  yd.rift.visible = false;

  const hd = S.hideout;
  resetChar(hd.asta, 'shock');
  setHideoutWalls(hd, 0, [99, 99, 99]);

  const tr = S.toilet;
  resetChar(tr.asta, 'shock');
  resetChar(tr.yami, 'smug');
  tr.foam.forEach((m) => { m.visible = false; });
}

function setSteam(cr, dt) {
  if (dt < 0) { cr.steam.forEach((m) => { m.visible = false; }); return; }
  const ramp = clamp01(dt / 0.35);
  const settle = clamp01(1 - (dt - 2.2) / 2.6) * 0.65 + 0.35;
  cr.steam.forEach((m, i) => {
    m.visible = true;
    const age = ((dt * (0.8 + (i % 4) * 0.22) + i * 0.14) % 1.8) / 1.8;
    const x0 = ((i % 5) - 2) * 0.9;
    const y0 = 1.2 + (i % 4) * 1.4;
    m.position.set(x0 * (1 + age * 0.5) + Math.sin(dt * 2.2 + i) * 0.35, y0 + age * 2.4, -0.5 + age * 4.2);
    const sc = (0.7 + (i % 3) * 0.35) * ramp * settle * (0.5 + age * 1.1) * (1 - age * age * age);
    m.scale.setScalar(Math.max(0.05, sc));
    m.material.opacity = 0.42 * (1 - age);
  });
}

// ---------- 16 shots matching SHOTLIST.md verbatim ----------
function buildShots() {
  const yd = () => S.yard;
  const cr = () => S.corridor;
  const hd = () => S.hideout;
  const tr = () => S.toilet;

  return [
    { // 1. HOOK: Yami at yard.yami, katana drawn, onehandslash 0.2, rift 0.35
      t: [0.00, 3.05], set: 'yard',
      cam: [[13.8, 2.5, 26.6], [14.1, 2.6, 24.8], [14.2, 2.8, 4.0], [14.2, 2.8, 4.0], 44],
      act(lt, t) {
        const c = yd(), y = c.yami;
        setYardLight(c, 'golden');
        put(y, c.anchors.yami, -0.15);
        idle(y, t);
        y.katana.visible = true;
        y.setFace(lt > 1.5 ? 'smug' : 'calm');
        oneHandSlash(y, t - 0.20, false);
        c.rift.userData.set(t - 0.35, [10.4, 6.5, 6.2], [11.6, 1.5, 6.5], 1.5);
      },
    },
    { // 2. MS Asta waves at corridor.front, Yami walks behind; Asta thumbs back at 4.2
      t: [3.05, 4.99], set: 'corridor',
      cam: [[0.0, 3.4, 23.2], [0.0, 3.3, 22.0], [0.6, 2.8, 6.0], [0.6, 2.8, 6.0], 42],
      act(lt, t) {
        const c = cr(), a = c.asta, y = c.yami;
        put(a, c.anchors.front);
        idle(a, t);
        const talk = speakingAt(t, 'asta');
        a.setFace(talk ? (Math.floor(t * 11) % 2 ? 'talkA' : 'talkO') : 'grin');
        if (t < 4.15) {
          const w = clamp01((t - 3.15) / 0.25);
          a.armR.rotation.set(-2.5 * w, 0, -0.35 - 0.35 * Math.sin(t * 14));
        } else {
          // Thumb/point back over shoulder at Yami
          const p = clamp01((t - 4.15) / 0.20);
          a.armR.rotation.set(0.45 * p, 0, -1.05 * p);
          a.head.rotation.y = 0.25 * p;
        }
        // Yami walks behind left-to-right, cleanly separated to the right of Asta
        const u = clamp01(lt / 1.94);
        put(y, [lerp(-4.0, 6.0, u), 0, -3.2], Math.PI / 3);
        walkCycle(y, t * 8.5, 0.55);
        y.setFace('calm');
      },
    },
    { // 3. WS corridor queue (noelle, magna, bull1, bull2, asta); rift 5.8, yami steps out 6.4, jawdrop 7.0
      t: [4.99, 7.75], set: 'corridor',
      cam: [[-7.2, 7.4, 26.2], [-6.6, 7.2, 24.8], [0.8, 3.2, -4.5], [0.8, 3.2, -4.5], 50],
      act(lt, t) {
        const c = cr();
        const queue = [
          [c.noelle, [1.5, 0, -9.2], 'annoyed'],
          [c.magna, [2.1, 0, -5.8], 'smug'],
          [c.bull1, [2.7, 0, -2.4], 'worried'],
          [c.bull2, [3.3, 0, 1.0], 'frown'],
          [c.asta, [3.9, 0, 4.4], 'shout'],
        ];
        const jaw = t >= 7.0;
        queue.forEach(([ch, pos, face], idx) => {
          put(ch, pos);
          if (jaw) {
            jawdropPose(ch);
            ch.setFace('shock');
          } else {
            stompQueue(ch, t, idx * 1.1);
            ch.setFace(face);
          }
        });
        c.rift.userData.set(t - 5.8, [-5.2, 6.2, -13.0], [-0.8, 2.2, -13.0], 1.4);
        if (t >= 6.4 && t < 7.55) {
          const u = clamp01((t - 6.4) / 0.65);
          const enter = clamp01((t - 7.12) / 0.40);
          put(c.yami, [lerp(-3.2, -0.3, u), 0, lerp(-13.2, -17.2, enter)], enter > 0.05 ? Math.PI : Math.PI / 3);
          walkCycle(c.yami, t * 9, 0.6);
          c.yami.setFace('smug');
        }
        // Door swings inward briefly as Yami enters
        if (t >= 6.95 && t <= 7.70) {
          const openU = t < 7.25 ? smooth(clamp01((t - 6.95) / 0.30)) : 1 - smooth(clamp01((t - 7.45) / 0.25));
          const ang = -1.15 * openU;
          c.doorLeaf.position.set(-2.65 + 2.65 * Math.cos(ang), 3.9, -2.65 * Math.sin(ang));
          c.doorLeaf.rotation.set(0, ang, 0);
        }
      },
    },
    { // 4. CU bathroom door and DO NOT DISTURB sign; slow push
      t: [7.75, 11.05], set: 'corridor',
      cam: [[0.2, 5.1, -6.2], [0.1, 5.1, -7.8], [0.0, 5.1, -15.8], [0.0, 5.1, -15.8], 42],
      act() {},
    },
    { // 5. WS yard: Asta runs from forest, Golem stomps out behind him
      t: [11.05, 13.25], set: 'yard',
      cam: [[2.4, 6.6, 36.0], [2.0, 6.4, 34.2], [-1.0, 5.0, -4.0], [-1.0, 5.0, -4.0], 50],
      act(lt, t) {
        const c = yd();
        setYardLight(c, 'sunny');
        c.golem.visible = true;
        const au = clamp01(lt / 2.2);
        put(c.asta, [lerp(-3.2, -0.8, au), 0, lerp(1.5, 10.5, au)]);
        runCycle(c.asta, t * 14);
        c.asta.setFace(Math.floor(t * 6) % 2 ? 'shock' : 'shout');

        const gu = clamp01((t - 11.2) / 2.0);
        const gx = lerp(-8.5, -1.5, gu), gz = lerp(-18.0, -9.0, gu);
        setGolemState(c, { pos: [gx, 0, gz], walkU: gu, splitDt: -1 });
      },
    },
    { // 6. MS Noelle castspell 13.5 -> water blast bounces off at 14.2 -> drenched furious
      t: [13.25, 14.80], set: 'yard',
      cam: [[2.8, 4.4, 27.5], [2.6, 4.3, 26.2], [-0.2, 4.3, 4.5], [-0.2, 4.3, 4.5], 44],
      act(lt, t) {
        const c = yd();
        setYardLight(c, 'sunny');
        c.golem.visible = true;
        setGolemState(c, { pos: c.anchors.golem, walkU: 0, splitDt: -1 });
        put(c.noelle, c.anchors.noelle);
        idle(c.noelle, t);
        if (t < 13.5) {
          c.noelle.setFace('determined');
        } else if (t < 14.2) {
          const u = clamp01((t - 13.5) / 0.7);
          castPose(c.noelle, u * 2.5);
          c.noelle.setFace('shout');
          c.waterBolts.forEach((b, i) => {
            b.visible = true;
            const k = clamp01(u - i * 0.03);
            b.position.set(lerp(0, -1.5, k) + (i % 3 - 1) * 0.45, lerp(3.4, 7.5, k), lerp(8.0, -6.5, k));
            b.rotation.set(t * 6 + i, t * 4, 0);
          });
        } else {
          const u = clamp01((t - 14.2) / 0.6);
          c.noelle.setFace('wet');
          c.noelle.armL.rotation.set(-0.6, 0, 0.75);
          c.noelle.armR.rotation.set(-0.6, 0, -0.75);
          c.waterBolts.forEach((b, i) => {
            b.visible = u < 0.9;
            const a = i * 2.39;
            const r = 1.9 + 2.6 * u;
            b.position.set(Math.cos(a) * r, 2.2 + Math.sin(u * Math.PI) * 1.1 - u * 1.4, 9.2 + Math.sin(a) * r * 0.7);
            b.scale.setScalar(Math.max(0.15, 0.55 - u * 0.35));
          });
        }
      },
    },
    { // 7. MS Magna castspell 15.0 -> fireball fizzles 15.6 -> sunglasses slide down
      t: [14.80, 16.32], set: 'yard',
      cam: [[4.0, 4.4, 26.5], [4.0, 4.3, 25.2], [5.5, 4.6, 8.2], [5.5, 4.6, 8.2], 44],
      act(lt, t) {
        const c = yd();
        setYardLight(c, 'sunny');
        c.golem.visible = true;
        setGolemState(c, { pos: c.anchors.golem, walkU: 0, splitDt: -1 });
        put(c.magna, c.anchors.magna);
        idle(c.magna, t);
        if (t < 15.0) {
          c.magna.setFace('smug');
          c.magna.setShades(0, 0, true);
        } else if (t < 15.6) {
          const u = clamp01((t - 15.0) / 0.6);
          castPose(c.magna, u * 2.5);
          c.magna.setFace('shout');
          c.magna.setShades(0, 0, true);
          c.fireball.visible = true;
          c.fireball.position.set(lerp(5.5, 4.2, u), lerp(3.8, 5.2, u), lerp(7.0, 2.5, u));
          c.fireball.scale.setScalar(1.0 - 0.55 * u);
          c.fireball.rotation.set(t * 8, t * 6, 0);
        } else {
          const u = clamp01((t - 15.6) / 0.7);
          c.magna.setFace('shock');
          c.magna.armL.rotation.set(-0.4, 0, 0.55);
          c.magna.armR.rotation.set(-0.4, 0, -0.55);
          c.magna.setShades(-0.34 * smooth(clamp01(u * 2.5)), 0.16 * smooth(clamp01(u * 2.5)), true);
          c.fizzleSmoke.forEach((s, i) => {
            s.visible = u < 0.95;
            const a = (i / 8) * Math.PI * 2;
            s.position.set(4.2 + Math.cos(a) * (0.4 + 1.4 * u), 5.2 + u * 1.6, 2.5 + Math.sin(a) * (0.4 + 1.4 * u));
            s.scale.setScalar(Math.max(0.1, (1 - u) * 1.1));
          });
        }
      },
    },
    { // 8. WS hideout: Asta flies left to right through 3 walls (16.6, 16.9, 17.2) + shake
      t: [16.32, 17.78], set: 'hideout',
      camf(t) {
        let sh = 0;
        for (const h of [16.6, 16.9, 17.2]) if (t >= h) sh += 0.55 * Math.exp(-(t - h) * 14);
        const dx = sh * Math.sin(t * 95), dy = sh * Math.cos(t * 81);
        return [[12.5 + dx, 6.2 + dy, 26.0], [dx * 0.5, 4.2 + dy * 0.5, 0], 48];
      },
      act(lt, t) {
        const c = hd();
        setHideoutWalls(c, t, [16.6, 16.9, 17.2]);
        const u = clamp01(lt / 1.45);
        put(c.asta, [lerp(-11.0, 11.0, u), 4.0 + Math.sin(u * Math.PI) * 1.4, 0.2]);
        c.asta.root.rotation.set(0.3, Math.PI / 2, -0.45 - u * 5.0);
        c.asta.armL.rotation.x = -2.2; c.asta.armR.rotation.x = -2.2;
        c.asta.legL.rotation.x = 0.5; c.asta.legR.rotation.x = -0.5;
        c.asta.setFace(t > 16.6 ? 'dizzy' : 'shock');
      },
    },
    { // 9. WS corridor: Golem fist smashes in at 18.3, bathdoor blasts at 18.4, steam, stillness until 19.9
      t: [17.78, 19.90], set: 'corridor',
      camf(t) {
        const sh = t >= 18.4 ? 0.75 * Math.exp(-(t - 18.4) * 11) : 0;
        const dx = sh * Math.sin(t * 97), dy = sh * Math.cos(t * 79);
        const k = smooth(clamp01((t - 17.78) / 2.12));
        return [[lerp(1.6, 1.2, k) + dx, 4.8 + dy, lerp(6.2, 4.8, k)], [dx * 0.5, 4.2 + dy * 0.5, -15.8], 48];
      },
      act(lt, t) {
        const c = cr();
        // Golem fist smashes in from left at 18.3, impacts at 18.4, retracts by 18.85
        if (t >= 18.22 && t < 18.90) {
          c.golemFist.visible = true;
          const fx = t < 18.40
            ? lerp(-15.0, -1.5, smooth(clamp01((t - 18.22) / 0.18)))
            : lerp(-1.5, -16.0, smooth(clamp01((t - 18.40) / 0.50)));
          c.golemFist.position.set(fx, 4.2, -13.2);
        }
        const dt = t - 18.40;
        if (dt >= 0) {
          const flyU = clamp01(dt / 0.75);
          if (flyU < 1) {
            c.doorLeaf.visible = true;
            const k = 1 - Math.pow(1 - flyU, 3);
            c.doorLeaf.position.set(lerp(0, 6.5, k), lerp(3.9, 9.2, k), lerp(0, 17.5, flyU));
            c.doorLeaf.rotation.set(-flyU * 5.0, flyU * 3.6, -flyU * 4.2);
          } else {
            c.doorLeaf.visible = false;
          }
          setSteam(c, dt);
        }
      },
    },
    { // 10. MS corridor: Yami walks out of steam at 20.5 with newspaper, reads at 21.4
      t: [19.90, 23.75], set: 'corridor',
      cam: [[1.0, 4.0, 5.5], [0.8, 3.8, 4.0], [0.0, 3.6, -11.5], [0.0, 3.6, -11.5], 42],
      act(lt, t) {
        const c = cr(), y = c.yami;
        c.doorLeaf.visible = false;
        setSteam(c, t - 18.40);
        const wu = clamp01((t - 20.5) / 1.2);
        put(y, [0, 0, lerp(-15.2, -10.2, wu)]);
        y.newspaper.visible = true;
        y.setFace('calm');
        if (t < 20.5) {
          idle(y, t);
          y.armL.rotation.set(-0.9, 0.2, 0.1);
        } else if (t < 21.6) {
          walkCycle(y, t * 8, 0.55);
          y.armL.rotation.set(-1.0, 0.2, 0.1);
        } else {
          idle(y, t);
          readPaperPose(y, t);
        }
      },
    },
    { // 11. MS low angle yard (golden-hour): Yami with newspaper + katana onehandslash 25.0, rift 25.6, flash 25.7
      t: [23.75, 26.90], set: 'yard',
      cam: [[15.8, 2.2, 26.8], [15.5, 2.3, 25.0], [14.3, 2.8, 4.0], [14.3, 2.8, 4.0], 44],
      act(lt, t) {
        const c = yd(), y = c.yami;
        setYardLight(c, 'golden');
        put(y, c.anchors.yami, -0.15);
        idle(y, t);
        y.newspaper.visible = true;
        const talk = yamiTalkingAt(t);
        if (t < 25.0) {
          readPaperPose(y, t);
          y.setFace(talk ? (Math.floor(t * 10) % 2 ? 'talkA' : 'talkO') : 'angry');
        } else {
          y.katana.visible = true;
          oneHandSlash(y, t - 25.0, true);
          y.setFace(talk ? 'shout' : 'furious');
        }
        c.rift.userData.set(t - 25.60, [10.4, 6.5, 6.2], [11.6, 1.5, 6.5], 1.2);
      },
    },
    { // 12. WS yard: Golem splits 27.9 ("half"), Hill splits 29.3 ("hill behind it"), trio jawdrop 29.4
      t: [26.90, 30.05], set: 'yard',
      cam: [[0.0, 6.2, 40.0], [0.0, 6.0, 38.5], [0.0, 4.6, -10.0], [0.0, 4.6, -10.0], 52],
      act(lt, t) {
        const c = yd();
        setYardLight(c, 'golden');
        c.golem.visible = true;
        setGolemState(c, { pos: c.anchors.golem, walkU: 0, splitDt: t - 27.90 });
        setHillSplit(c, t - 29.30);
        c.rift.userData.set(t - 27.55, [-9.0, 14.5, -5.0], [6.5, 5.5, -5.0], 1.2);

        const jaw = t >= 29.40;
        const trio = [
          [c.asta, [-3.8, 0, 9.0], 'shout'],
          [c.noelle, [0.0, 0, 9.4], 'wide'],
          [c.magna, [3.8, 0, 9.0], 'shock'],
        ];
        trio.forEach(([ch, pos, f]) => {
          put(ch, pos);
          if (jaw) {
            jawdropPose(ch);
            ch.setFace('shock');
          } else {
            idle(ch, t);
            ch.setFace(f);
          }
        });
        c.magna.setShades(jaw ? -0.34 : 0, jaw ? 0.16 : 0, true);
      },
    },
    { // 13. MS corridor: Yami beside wrecked doorway (bathdoor wreck), looks at it at 30.8
      t: [30.05, 32.55], set: 'corridor',
      cam: [[1.6, 4.1, 7.2], [1.5, 4.0, 5.8], [1.2, 3.2, -13.5], [1.2, 3.2, -13.5], 44],
      act(lt, t) {
        const c = cr(), y = c.yami;
        c.intactFrame.visible = false;
        c.wreckedFrame.visible = true;
        c.doorLeaf.visible = false;
        put(y, [3.2, 0, -12.6], -0.2);
        idle(y, t);
        y.newspaper.visible = true;
        if (t < 30.8) {
          readPaperPose(y, t);
          y.setFace('calm');
        } else {
          const u = clamp01((t - 30.8) / 0.35);
          y.armL.rotation.set(lerp(-1.05, -0.35, u), 0.15, 0.08);
          y.head.rotation.y = lerp(0, 0.65, u);
          y.setFace(t > 31.4 ? 'angry' : 'side');
        }
      },
    },
    { // 14. CU Yami turns his glare to camera at 32.9; slow push
      t: [32.55, 34.25], set: 'corridor',
      cam: [[3.2, 5.2, -5.2], [3.2, 5.2, -6.8], [3.2, 5.15, -12.6], [3.2, 5.15, -12.6], 38],
      act(lt, t) {
        const c = cr(), y = c.yami;
        c.intactFrame.visible = false;
        c.wreckedFrame.visible = true;
        c.doorLeaf.visible = false;
        put(y, [3.2, 0, -12.6], 0);
        idle(y, t);
        y.newspaper.visible = true;
        y.armL.rotation.set(-0.35, 0.1, 0.08);
        const turn = smooth(clamp01((t - 32.85) / 0.25));
        y.head.rotation.y = lerp(0.55, 0.0, turn);
        y.head.rotation.x = lerp(0, 0.08, turn);
        y.setFace(t > 32.9 ? 'furious' : 'angry');
      },
    },
    { // 15. WS toiletroom: Asta (gloves, brush) jawdropped before 40 toilets; Yami arms crossed behind
      t: [34.25, 39.85], set: 'toilet',
      cam: [[2.4, 5.8, 27.5], [2.2, 5.6, 26.2], [1.4, 4.2, -4.0], [1.4, 4.2, -4.0], 48],
      act(lt, t) {
        const c = tr();
        c.lampPivot.rotation.z = Math.sin(t * 1.4) * 0.05;
        put(c.asta, [-0.8, 0, 2.8]);
        c.asta.setGloves(true);
        c.asta.brush.visible = true;
        if (t < 34.5) {
          idle(c.asta, t);
          c.asta.setFace('shock');
        } else {
          jawdropPose(c.asta);
          c.asta.setFace(t > 36.6 ? 'pale' : 'shock');
        }

        put(c.yami, [5.4, 0, -2.5], -0.35);
        idle(c.yami, t);
        armsCrossedPose(c.yami);
        const yTalk = yamiTalkingAt(t);
        c.yami.setFace(yTalk ? (Math.floor(t * 10) % 2 ? 'talkA' : 'talkO') : 'smug');
      },
    },
    { // 16. MS toiletroom: Asta kneeling & scrubbing foreground toilet, "I'm still scrubbing", 39 LEFT
      t: [39.85, 42.05], set: 'toilet',
      cam: [[2.4, 3.6, 17.5], [2.0, 3.4, 16.2], [-2.0, 2.0, 0.2], [-2.0, 2.0, 0.2], 42],
      act(lt, t) {
        const c = tr();
        c.lampPivot.rotation.z = Math.sin(t * 1.4) * 0.05;
        put(c.asta, [-1.7, 0, 1.0], -0.75);
        c.asta.setGloves(true);
        c.asta.brush.visible = true;
        scrubPose(c.asta, t);
        const aTalk = speakingAt(t, 'asta');
        c.asta.setFace(aTalk ? (Math.floor(t * 10) % 2 ? 'sadTalk' : 'sad') : 'sad');
        c.foam.forEach((f, i) => {
          f.visible = true;
          const a = t * 5 + i * 0.8;
          f.position.set(-3.2 + Math.cos(a) * 0.65, 1.35 + Math.abs(Math.sin(t * 12 + i)) * 0.35, -0.2 + Math.sin(a) * 0.65);
          f.scale.setScalar(0.6 + 0.5 * Math.sin(t * 9 + i));
        });
      },
    },
  ];
}

// ---------- render ----------
let glr, ctx, composer, renderPass, camera;
function shotAt(t) {
  return SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) || SHOTS[SHOTS.length - 1];
}

function setState(t, sh) {
  const lt = t - sh.t[0];
  const dur = Math.max(0.01, Math.min(sh.t[1], DURATION) - sh.t[0]);
  const k = smooth(clamp01(lt / dur));
  resetAll();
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
  renderPass.scene = S[sh.set].scene;
  renderPass.camera = camera;
}

function renderFrame(i) {
  const t = i / FPS;
  const sh = shotAt(t);
  setState(t, sh);
  composer.render();
  if (CARDS_CTRL) CARDS_CTRL.draw(glr, i);
  ctx.drawImage(glr.domElement, 0, 0);

  if (t > 24.85 && t < 25.75) speedLines(t);

  // White impact flashes on Shot 9 door punch (18.40) and Shot 11 Dimension Slash (25.70)
  const fk = Math.max(
    t >= 18.40 ? Math.exp(-(t - 18.40) * 14) : 0,
    t >= 25.70 ? Math.exp(-(t - 25.70) * 11) : 0
  );
  if (fk > 0.02) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(1, fk * 1.15).toFixed(3)})`;
    ctx.fillRect(0, 0, W_, H);
  }

  drawCaption(t);
}

function speedLines(t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(215,180,255,0.40)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 48; i++) {
    const a = i * 0.7 + Math.floor(t * 24) * 1.3;
    const r0 = 420 + (i * 37) % 200;
    ctx.beginPath();
    ctx.moveTo(540 + Math.cos(a) * r0, 960 + Math.sin(a) * r0);
    ctx.lineTo(540 + Math.cos(a) * 1400, 960 + Math.sin(a) * 1400);
    ctx.stroke();
  }
  ctx.restore();
}

function box(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }

const KEY = new Set([
  'captain', 'slice', 'space', 'asta', 'yami', 'skip', 'toilet', 'rule',
  'never', 'interrupt', 'bathroom', 'dungeon', 'boss', 'noelle', 'magna',
  'three', 'walls', 'punched', 'door', 'newspaper', 'dark', 'magic',
  'dimension', 'slash', 'split', 'half', 'hill', 'hole', 'surpass',
  'limits', 'scrubbing',
]);

function drawCaption(t) {
  const ws = WORDS;
  let i = -1;
  for (let j = 0; j < ws.length; j++) if (ws[j].t0 <= t) i = j;
  if (i < 0 || t > ws[i].t1 + 0.5) return;
  const w = ws[i].w.replace(/[.,?!"]/g, '');
  const key = KEY.has(w.toLowerCase().replace(/'.*/, ''));
  const sc = 1 + 0.12 * Math.exp(-(t - ws[i].t0) * 22);
  ctx.save();
  ctx.translate(540, 1324);
  ctx.scale(sc, sc);
  ctx.font = '900 70px "Segoe UI Black", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(w.toUpperCase()).width;
  ctx.fillStyle = '#141619';
  box(-tw / 2 - 26, -50, tw + 52, 100, 14);
  ctx.fillStyle = key ? '#F8F30C' : '#FCFFFF';
  ctx.fillText(w.toUpperCase(), 0, 3);
  ctx.restore();
}

async function init() {
  const [wordsData, cardsData] = await Promise.all([
    fetch(WORDS_URL).then((r) => r.json()),
    fetch(CARDS_URL).then((r) => r.json()),
  ]);
  WORDS = wordsData.words || [];
  try {
    const face = new FontFace('Poppins-ExtraBold', "url('./assets/fonts/Poppins-ExtraBold.woff2')", { weight: '800', style: 'normal' });
    document.fonts.add(face);
    await face.load();
  } catch { /* ignore if font unavailable */ }
  await document.fonts.load('900 64px "Segoe UI Black"');

  ctx = document.getElementById('c').getContext('2d');
  const glc = document.createElement('canvas');
  glc.width = W_; glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false);
  glr.toneMapping = THREE.ACESFilmicToneMapping;
  glr.toneMappingExposure = 1.2;
  glr.outputColorSpace = THREE.SRGBColorSpace;
  glr.shadowMap.enabled = true;
  glr.shadowMap.type = THREE.PCFSoftShadowMap;

  camera = new THREE.PerspectiveCamera(42, W_ / H, 0.1, 600);
  S = {
    corridor: buildCorridorSet(),
    yard: buildYardSet(),
    hideout: buildHideoutSet(),
    toilet: buildToiletSet(),
  };
  SHOTS = buildShots();
  CARDS_CTRL = createCards(cardsData, { fps: FPS, width: W_, height: H });

  composer = new EffectComposer(glr);
  composer.setSize(W_, H);
  renderPass = new RenderPass(S.yard.scene, camera);
  composer.addPass(renderPass);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W_, H), 0.55, 0.3, 1.35));
  composer.addPass(new OutputPass());

  window.__film.frameCount = Math.round(DURATION * FPS);
  window.__film.renderFrame = renderFrame;
}

window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
