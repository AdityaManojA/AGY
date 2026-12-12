// Black Clover "Toilet Break" in Style B anime cel (slug: bc-b).
// Pure function of time: renderFrame(i) sets every piece of state from t, so any frame renders alone.
import {
  THREE, W_, H, FPS, clamp01, smooth, lerp, lerp3, idle, rbox,
} from '../party-town/lib.js';
import { toonify } from '../aw-wheel/anime.js';
import {
  resetChar, walkCycle, runCycle, stompQueue, jawdropPose, castPose,
  oneHandSlash, readPaperPose, armsCrossedPose, scrubPose,
} from './chars.js';
import {
  buildCorridorSet, buildYardSet, buildHideoutSet, buildToiletSet,
  setYardLight, setGolemState, setHillSplit, setHideoutWalls,
} from './set.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = './films/bc-b/';
let CUES, WORDS = [], DURATION, S = null, SHOTS = [];

function speakingAt(t, who) {
  for (let i = 0; i < WORDS.length; i++) {
    const w = WORDS[i];
    if (w.who === who && t >= w.t0 && t <= w.t1 + 0.04) return w;
  }
  return null;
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
  if (tr.doorPivot) tr.doorPivot.rotation.set(0, 0, 0);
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

// ---------- 16 shots aligned to cues.json ----------
function buildShots() {
  const yd = () => S.yard;
  const cr = () => S.corridor;
  const hd = () => S.hideout;
  const tr = () => S.toilet;
  const SH = CUES.shots;
  const E = CUES.events;
  const span = (i) => [SH[i].t0, SH[i].t1];

  return [
    { // 1. HOOK: Yami at yard.yami, katana drawn, onehandslash, rift; cover tag TOILET BREAK
      t: span(0), set: 'yard', cover: true,
      cam: [[14.5, 2.7, 25.5], [14.8, 2.9, 23.6], [15.2, 3.2, 4.0], [15.2, 3.2, 4.0], 44],
      act(lt, t) {
        const c = yd(), y = c.yami;
        setYardLight(c, 'golden');
        put(y, c.anchors.yami, -0.15);
        idle(y, t);
        y.katana.visible = true;
        y.setFace(lt > 1.5 ? 'smug' : 'calm');
        oneHandSlash(y, t - E.slash1, false);
        c.rift.userData.set(t - E.rift1, [11.8, 6.8, 6.2], [12.8, 1.5, 6.5], 1.5);
      },
    },
    { // 2. MS Asta waves at corridor.front, Yami walks behind; Asta thumbs back on Captain Yami
      t: span(1), set: 'corridor',
      cam: [[0.2, 3.6, 23.0], [0.2, 3.5, 21.8], [0.6, 3.2, 5.5], [0.6, 3.2, 5.5], 44],
      act(lt, t) {
        const c = cr(), a = c.asta, y = c.yami;
        put(a, [-1.5, 0, 8.5]);
        idle(a, t);
        const talk = speakingAt(t, 'asta');
        a.setFace(talk ? (Math.floor(t * 11) % 2 ? 'talkA' : 'talkO') : 'grin');
        if (t < 4.15) {
          const w = clamp01((t - 3.15) / 0.25);
          a.armR.rotation.set(-2.5 * w, 0, -0.35 - 0.35 * Math.sin(t * 14));
        } else {
          const p = clamp01((t - 4.15) / 0.20);
          a.armL.rotation.set(0.45 * p, 0, 1.05 * p);
          a.head.rotation.y = -0.25 * p;
        }
        const u = clamp01(lt / (SH[1].t1 - SH[1].t0));
        put(y, [lerp(0.6, 6.2, u), 0, -3.2], Math.PI / 3);
        walkCycle(y, t * 8.5, 0.55);
        y.setFace('calm');
      },
    },
    { // 3. WS corridor queue; rift opens, Yami steps out and enters bathroom, queue jawdrops
      t: span(2), set: 'corridor',
      cam: [[-7.6, 7.6, 27.6], [-7.0, 7.4, 26.2], [1.0, 3.4, -4.5], [1.0, 3.4, -4.5], 50],
      act(lt, t) {
        const c = cr();
        const queue = [
          [c.noelle, [1.5, 0, -9.2], 'annoyed'],
          [c.magna, [2.1, 0, -5.8], 'smug'],
          [c.bull1, [2.7, 0, -2.4], 'worried'],
          [c.bull2, [3.3, 0, 1.0], 'frown'],
          [c.asta, [3.9, 0, 4.4], 'shout'],
        ];
        const jaw = t >= E.queue_jawdrop;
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
        c.rift.userData.set(t - E.rift2, [-5.2, 6.4, -13.0], [-0.8, 2.2, -13.0], 1.4);
        if (t >= E.yami_enter && t < 7.55) {
          const u = clamp01((t - E.yami_enter) / 0.65);
          const enter = clamp01((t - 7.12) / 0.40);
          put(c.yami, [lerp(-3.2, -0.3, u), 0, lerp(-13.2, -17.2, enter)], enter > 0.05 ? Math.PI : Math.PI / 3);
          walkCycle(c.yami, t * 9, 0.6);
          c.yami.setFace('smug');
        }
        if (t >= 6.95 && t <= 7.70) {
          const openU = t < 7.25 ? smooth(clamp01((t - 6.95) / 0.30)) : 1 - smooth(clamp01((t - 7.45) / 0.25));
          const ang = -1.15 * openU;
          c.doorLeaf.position.set(-2.65 + 2.65 * Math.cos(ang), 3.9, -2.65 * Math.sin(ang));
          c.doorLeaf.rotation.set(0, ang, 0);
        }
      },
    },
    { // 4. CU bathroom door and DO NOT DISTURB sign; slow push
      t: span(3), set: 'corridor',
      cam: [[0.2, 5.1, -6.2], [0.1, 5.1, -7.8], [0.0, 5.1, -15.8], [0.0, 5.1, -15.8], 42],
      act() {},
    },
    { // 5. WS yard (sunny): Asta runs from forest, Armoured Golem stomps out behind him
      t: span(4), set: 'yard',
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
    { // 6. MS Noelle castspell -> water bounces off -> drenched furious
      t: span(5), set: 'yard',
      cam: [[3.0, 5.2, 31.0], [2.8, 5.0, 29.6], [-0.4, 5.8, 0.0], [-0.4, 5.8, 0.0], 50],
      act(lt, t) {
        const c = yd();
        setYardLight(c, 'sunny');
        c.golem.visible = true;
        setGolemState(c, { pos: c.anchors.golem, walkU: 0, splitDt: -1 });
        put(c.noelle, c.anchors.noelle);
        idle(c.noelle, t);
        if (t < E.noelle_cast) {
          c.noelle.setFace('determined');
        } else if (t < E.noelle_splash) {
          const u = clamp01((t - E.noelle_cast) / (E.noelle_splash - E.noelle_cast));
          castPose(c.noelle, u * 2.5);
          c.noelle.setFace('shout');
          c.waterBolts.forEach((b, i) => {
            b.visible = true;
            const k = clamp01(u - i * 0.03);
            b.position.set(lerp(0, -1.5, k) + (i % 3 - 1) * 0.45, lerp(3.4, 7.5, k), lerp(8.0, -6.5, k));
            b.scale.setScalar(0.85);
          });
        } else {
          const u = clamp01((t - E.noelle_splash) / 0.6);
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
    { // 7. MS Magna castspell -> fireball fizzles -> sunglasses slide down
      t: span(6), set: 'yard',
      cam: [[9.8, 4.9, 34.0], [9.2, 4.8, 32.5], [1.2, 5.6, 0.0], [1.2, 5.6, 0.0], 50],
      act(lt, t) {
        const c = yd();
        setYardLight(c, 'sunny');
        c.golem.visible = true;
        setGolemState(c, { pos: c.anchors.golem, walkU: 0, splitDt: -1 });
        put(c.magna, c.anchors.magna);
        idle(c.magna, t);
        if (t < E.magna_cast) {
          c.magna.setFace('smug');
          c.magna.setShades(0, 0, true);
        } else if (t < E.magna_fizzle) {
          const u = clamp01((t - E.magna_cast) / (E.magna_fizzle - E.magna_cast));
          castPose(c.magna, u * 2.5);
          c.magna.setFace('shout');
          c.magna.setShades(0, 0, true);
          c.fireball.visible = true;
          c.fireball.position.set(lerp(5.5, 4.2, u), lerp(3.8, 5.2, u), lerp(7.0, 2.5, u));
          c.fireball.scale.setScalar(1.0 - 0.55 * u);
        } else {
          const u = clamp01((t - E.magna_fizzle) / 0.7);
          c.magna.setFace('shock');
          c.magna.armL.rotation.set(-0.4, 0, 0.55);
          c.magna.armR.rotation.set(-0.4, 0, -0.55);
          const slide = smooth(clamp01(u * 2.5));
          c.magna.setShades(-0.15 * slide, 0.14 * slide, true);
          c.fizzleSmoke.forEach((s, i) => {
            s.visible = u < 0.95;
            const a = (i / 8) * Math.PI * 2;
            s.position.set(4.2 + Math.cos(a) * (0.4 + 1.4 * u), 5.2 + u * 1.6, 2.5 + Math.sin(a) * (0.4 + 1.4 * u));
            s.scale.setScalar(Math.max(0.1, (1 - u) * 1.1));
          });
        }
      },
    },
    { // 8. WS hideout: Asta flies left-to-right through 3 walls synced to E.walls
      t: span(7), set: 'hideout', lines: true,
      camf(t) {
        let sh = 0;
        for (const h of E.walls) if (t >= h) sh += 0.55 * Math.exp(-(t - h) * 14);
        const dx = sh * Math.sin(t * 95), dy = sh * Math.cos(t * 81);
        const u = clamp01((t - SH[7].t0) / (SH[7].t1 - SH[7].t0));
        const ax = (u - 0.397) * 38.9 - 2.2;
        return [[ax * 0.75 + 2.5 + dx, 6.2 + dy, 33.0], [ax * 0.85 + 1.5 + dx * 0.4, 4.4 + dy * 0.4, 0], 50];
      },
      act(lt, t) {
        const c = hd();
        setHideoutWalls(c, t, E.walls);
        const u = clamp01(lt / (SH[7].t1 - SH[7].t0));
        const ax = (u - 0.397) * 38.9 - 2.2;
        put(c.asta, [ax, 4.2 + Math.sin(u * Math.PI) * 1.2, 0.2]);
        c.asta.root.rotation.set(0.15, 0.25, -0.35 - u * 3.2);
        c.asta.armL.rotation.x = -2.2; c.asta.armR.rotation.x = -2.2;
        c.asta.legL.rotation.x = 0.5; c.asta.legR.rotation.x = -0.5;
        c.asta.setFace(t > E.walls[0] ? 'dizzy' : 'shock');
      },
    },
    { // 9. WS corridor: Armoured Golem fist smashes in, bathdoor blasts, steam, stillness
      t: span(8), set: 'corridor',
      camf(t) {
        const sh = t >= E.door_blast ? 0.75 * Math.exp(-(t - E.door_blast) * 11) : 0;
        const dx = sh * Math.sin(t * 97), dy = sh * Math.cos(t * 79);
        const k = smooth(clamp01((t - SH[8].t0) / (SH[8].t1 - SH[8].t0)));
        return [[lerp(2.8, 2.2, k) + dx, 5.2 + dy, lerp(9.5, 8.0, k)], [-0.6 + dx * 0.5, 4.4 + dy * 0.5, -14.5], 50];
      },
      act(lt, t) {
        const c = cr();
        if (t >= E.fist - 0.08 && t < E.door_blast + 0.75) {
          c.golemFist.visible = true;
          const fx = t < E.door_blast + 0.04
            ? lerp(-14.5, -0.8, smooth(clamp01((t - (E.fist - 0.08)) / (E.door_blast + 0.04 - (E.fist - 0.08)))))
            : t < E.door_blast + 0.30
              ? -0.8
              : lerp(-0.8, -16.0, smooth(clamp01((t - (E.door_blast + 0.30)) / 0.45)));
          c.golemFist.position.set(fx, 4.2, -13.2);
        }
        const dt = t - E.door_blast;
        if (dt >= 0) {
          const flyU = clamp01(dt / 0.85);
          if (flyU < 1) {
            c.doorLeaf.visible = true;
            const k = 1 - Math.pow(1 - flyU, 3);
            c.doorLeaf.position.set(lerp(0, 4.2, k), lerp(3.9, 7.6, k), lerp(0, 12.0, flyU));
            c.doorLeaf.rotation.set(-flyU * 3.8, flyU * 2.8, -flyU * 3.2);
          } else {
            c.doorLeaf.visible = false;
          }
          setSteam(c, dt);
        }
      },
    },
    { // 10. MS corridor: Yami walks out of steam with newspaper, reads
      t: span(9), set: 'corridor',
      cam: [[1.0, 4.2, 5.5], [0.8, 4.0, 4.0], [0.0, 3.8, -11.5], [0.0, 3.8, -11.5], 42],
      act(lt, t) {
        const c = cr(), y = c.yami;
        c.doorLeaf.visible = false;
        setSteam(c, t - E.door_blast);
        const wu = clamp01((t - E.yami_walk_out) / 1.2);
        put(y, [0, 0, lerp(-15.2, -10.2, wu)]);
        y.newspaper.visible = true;
        y.setFace('calm');
        if (t < E.yami_walk_out) {
          idle(y, t);
          y.armL.rotation.set(-0.9, 0.2, 0.1);
        } else if (t < E.yami_read + 0.15) {
          walkCycle(y, t * 8, 0.55);
          y.armL.rotation.set(-1.0, 0.2, 0.1);
        } else {
          idle(y, t);
          readPaperPose(y, t);
        }
      },
    },
    { // 11. MS low angle yard (golden-hour): Yami with newspaper + katana slash, rift, flash (no Yami TTS gap)
      t: span(10), set: 'yard', lines: true,
      cam: [[16.2, 2.4, 26.2], [16.0, 2.6, 24.4], [15.4, 3.2, 4.0], [15.4, 3.2, 4.0], 44],
      act(lt, t) {
        const c = yd(), y = c.yami;
        setYardLight(c, 'golden');
        put(y, c.anchors.yami, -0.15);
        idle(y, t);
        y.newspaper.visible = true;
        if (t < E.slash2) {
          readPaperPose(y, t);
          y.setFace('angry');
        } else {
          y.katana.visible = true;
          oneHandSlash(y, t - E.slash2, true);
          y.setFace('furious');
        }
        c.rift.userData.set(t - E.rift3, [11.8, 6.8, 6.2], [12.8, 1.5, 6.5], 1.2);
      },
    },
    { // 12. WS yard: Golem splits diagonally, Hill splits behind, trio jawdrop
      t: span(11), set: 'yard',
      cam: [[0.5, 6.4, 44.5], [0.5, 6.2, 43.0], [0.5, 5.2, -10.0], [0.5, 5.2, -10.0], 54],
      act(lt, t) {
        const c = yd();
        setYardLight(c, 'golden');
        c.golem.visible = true;
        setGolemState(c, { pos: c.anchors.golem, walkU: 0, splitDt: t - E.golem_split });
        setHillSplit(c, t - E.hill_split);
        c.rift.userData.set(t - (E.golem_split - 0.35), [-9.0, 14.5, -5.0], [6.5, 5.5, -5.0], 1.2);

        const jaw = t >= E.trio_jawdrop;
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
        c.magna.setShades(jaw ? -0.15 : 0, jaw ? 0.14 : 0, true);
      },
    },
    { // 13. MS corridor: Yami beside wrecked doorway, turns head to look at the hole
      t: span(12), set: 'corridor',
      cam: [[1.6, 4.2, 7.2], [1.5, 4.1, 5.8], [1.2, 3.4, -13.5], [1.2, 3.4, -13.5], 44],
      act(lt, t) {
        const c = cr(), y = c.yami;
        c.intactFrame.visible = false;
        c.wreckedFrame.visible = true;
        c.doorLeaf.visible = false;
        put(y, [3.2, 0, -12.6], -0.2);
        idle(y, t);
        y.newspaper.visible = true;
        if (t < E.yami_look_hole) {
          readPaperPose(y, t);
          y.setFace('calm');
        } else {
          const u = clamp01((t - E.yami_look_hole) / 0.35);
          y.armL.rotation.set(lerp(-1.05, -0.35, u), 0.15, 0.08);
          y.head.rotation.y = lerp(0, -0.68, u);
          y.setFace(t > E.yami_look_hole + 0.6 ? 'angry' : 'side');
        }
      },
    },
    { // 14. CU Yami turns his glare to camera; slow push (clean single)
      t: span(13), set: 'corridor',
      cam: [[3.2, 5.3, -5.2], [3.2, 5.3, -6.8], [3.2, 5.25, -12.6], [3.2, 5.25, -12.6], 38],
      act(lt, t) {
        const c = cr(), y = c.yami;
        c.intactFrame.visible = false;
        c.wreckedFrame.visible = true;
        c.doorLeaf.visible = false;
        put(y, [3.2, 0, -12.6], 0);
        idle(y, t);
        y.newspaper.visible = true;
        y.armL.rotation.set(-0.35, 0.1, 0.08);
        const turn = smooth(clamp01((t - (E.glare - 0.08)) / 0.25));
        y.head.rotation.y = lerp(-0.55, 0.0, turn);
        y.head.rotation.x = lerp(0, 0.06, turn);
        y.setFace(t > E.glare ? 'furious' : 'angry');
      },
    },
    { // 15. WS toiletroom: Asta (gloves, brush) jawdropped before 40 toilets; Yami arms crossed behind
      t: span(14), set: 'toilet',
      cam: [[2.4, 5.8, 27.5], [2.2, 5.6, 26.2], [1.4, 4.2, -4.0], [1.4, 4.2, -4.0], 48],
      act(lt, t) {
        const c = tr();
        c.lampPivot.rotation.z = Math.sin(t * 1.4) * 0.05;
        put(c.asta, [-0.8, 0, 2.8]);
        c.asta.setGloves(true);
        c.asta.brush.visible = true;
        jawdropPose(c.asta);
        c.asta.setFace('pale');

        put(c.yami, [5.4, 0, -2.5], -0.35);
        idle(c.yami, t);
        armsCrossedPose(c.yami);
        c.yami.setFace('smug');
      },
    },
    { // 16. MS toiletroom -> wide payoff: Asta keeps scrubbing defeatedly, Yami walks past with newspaper and shuts door, fade to black
      t: span(15), set: 'toilet',
      camf(t) {
        const yExit = E.yami_exit_start ?? 30.55;
        const holdEnd = yExit + 0.10;
        const panEnd = holdEnd + 0.65;
        if (t <= holdEnd) {
          const u = smooth(clamp01((t - SH[15].t0) / Math.max(0.01, holdEnd - SH[15].t0)));
          return [lerp3([2.2, 3.8, 17.5], [1.8, 3.6, 16.2], u), [-1.8, 2.2, 0.2], 42];
        }
        if (t <= panEnd) {
          const u = smooth(clamp01((t - holdEnd) / (panEnd - holdEnd)));
          return [
            lerp3([1.8, 3.6, 16.2], [-11.2, 5.0, 27.0], u),
            lerp3([-1.8, 2.2, 0.2], [5.0, 3.4, -2.0], u),
            lerp(42, 60, u),
          ];
        }
        const v = clamp01((t - panEnd) / Math.max(0.01, SH[15].t1 - panEnd));
        return [lerp3([-11.2, 5.0, 27.0], [-11.4, 5.0, 27.2], v), [5.0, 3.4, -2.0], 60];
      },
      act(lt, t) {
        const c = tr();
        c.lampPivot.rotation.z = Math.sin(t * 1.4) * 0.05;
        put(c.asta, [-1.75, 0, 0.45], -0.50);
        c.asta.setGloves(true);
        c.asta.brush.visible = true;
        const scrubRate = t < 31.3 ? 1.0 : 0.72;
        scrubPose(c.asta, t * scrubRate);
        const defeat = smooth(clamp01((t - 31.0) / 0.8));
        c.asta.torso.rotation.x += 0.14 * defeat;
        c.asta.head.rotation.x += 0.14 * defeat;
        const aTalk = speakingAt(t, 'asta');
        c.asta.setFace(aTalk ? (Math.floor(t * 10) % 2 ? 'sadTalk' : 'sad') : 'sad');
        c.foam.forEach((f, i) => {
          f.visible = true;
          const a = t * 5 * scrubRate + i * 0.8;
          f.position.set(-3.0 + Math.cos(a) * 0.55, 1.32 + Math.abs(Math.sin(t * 12 * scrubRate + i)) * 0.30, -0.2 + Math.sin(a) * 0.55);
          f.scale.setScalar(0.55 + 0.45 * Math.sin(t * 9 * scrubRate + i));
        });

        const yWalk0 = (E.yami_exit_start ?? 30.55) + 0.20;
        const thud = E.door_thud ?? 32.40;
        const yEnterDoor = thud - 0.12;
        c.yami.newspaper.visible = true;
        if (t < yWalk0) {
          put(c.yami, [4.6, 0, -3.5], Math.PI / 2 - 0.38);
          idle(c.yami, t);
          readPaperPose(c.yami, t);
          c.yami.setFace('calm');
        } else if (t < yEnterDoor) {
          const wu = clamp01((t - yWalk0) / (yEnterDoor - yWalk0));
          put(c.yami, [lerp(4.6, 15.65, wu), 0, lerp(-3.5, -2.5, wu)], Math.PI / 2 - 0.38);
          walkCycle(c.yami, t * 8.5, 0.55);
          c.yami.armL.rotation.set(-1.15, -0.65, 0.18);
          c.yami.head.rotation.x = 0.14;
          c.yami.setFace('smug');
        } else {
          c.yami.root.visible = false;
        }

        if (c.doorPivot) {
          const shut0 = (E.door_shut_start ?? 32.05) + 0.05;
          if (t < shut0) {
            c.doorPivot.rotation.y = -1.30;
          } else if (t < thud) {
            const du = clamp01((t - shut0) / (thud - shut0));
            c.doorPivot.rotation.y = lerp(-1.30, 0, du * du);
          } else {
            c.doorPivot.rotation.y = 0;
          }
        }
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
  const E = CUES.events;
  const shakes = [E.door_blast, E.flash2, E.golem_split];
  let a = 0;
  for (const x of shakes) if (t > x) a += 0.45 * Math.exp(-(t - x) * 10);
  if (E.door_thud != null && t >= E.door_thud) a += 0.18 * Math.exp(-(t - E.door_thud) * 18);
  if (a > 0.005) {
    const d = [a * Math.sin(t * 97), a * Math.sin(t * 71 + 1), a * Math.sin(t * 83 + 2)];
    p = p.map((v, i) => v + d[i]);
    look = look.map((v, i) => v + d[i]);
  }
  camera.fov = fov;
  camera.position.set(...p);
  camera.lookAt(...look);
  camera.updateProjectionMatrix();
  renderPass.scene = S[sh.set].scene;
  renderPass.camera = camera;
}

function renderFrame(i) {
  const t = Math.min(i / FPS, DURATION - 0.001);
  const sh = shotAt(t);
  setState(t, sh);
  composer.render();

  const E = CUES.events;
  const imp = [E.door_blast, E.rift3].some((x) => t >= x && t < x + 2 / FPS);
  ctx.filter = imp ? 'grayscale(1) contrast(4) invert(1)' : 'none';
  ctx.drawImage(glr.domElement, 0, 0);
  ctx.filter = 'none';

  if (sh.lines) speedLines(t, sh.set === 'yard' ? 'rgba(215,180,255,0.40)' : 'rgba(255,240,220,0.34)');

  const fk = Math.max(
    t >= E.door_blast + 2 / FPS ? Math.exp(-(t - (E.door_blast + 2 / FPS)) * 22) * 0.50 : 0,
    t >= E.flash2 ? Math.exp(-(t - E.flash2) * 12) : 0
  );
  if (fk > 0.02) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(1, fk).toFixed(3)})`;
    ctx.fillRect(0, 0, W_, H);
  }

  if (sh.cover) tag('TOILET BREAK', 300, '#F8F30C');
  drawCaption(t);

  if (E.fade_black0 != null && t >= E.fade_black0) {
    const fb = clamp01((t - E.fade_black0) / Math.max(0.01, (E.fade_black1 ?? DURATION) - E.fade_black0));
    ctx.fillStyle = `rgba(0,0,0,${smooth(fb).toFixed(3)})`;
    ctx.fillRect(0, 0, W_, H);
  }
}

function speedLines(t, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 5;
  for (let i = 0; i < 48; i++) {
    const a = i * 0.7 + Math.floor(t * 24) * 1.3;
    const r0 = 440 + (i * 37) % 220;
    ctx.beginPath();
    ctx.moveTo(540 + Math.cos(a) * r0, 960 + Math.sin(a) * r0);
    ctx.lineTo(540 + Math.cos(a) * 1500, 960 + Math.sin(a) * 1500);
    ctx.stroke();
  }
  ctx.restore();
}

function box(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }

function tag(txt, y, col, size = 96) {
  ctx.font = `900 ${size}px "Segoe UI Black", "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width;
  ctx.fillStyle = '#141619';
  box(540 - w / 2 - 34, y - size * 0.7, w + 68, size * 1.4, 18);
  ctx.fillStyle = col;
  ctx.fillText(txt, 540, y + 4);
}

const KEY = new Set([
  'captain', 'slice', 'space', 'asta', 'yami', 'skip', 'toilet', 'rule',
  'never', 'interrupt', 'bathroom', 'dungeon', 'boss', 'noelle', 'magna',
  'water', 'fireball', 'fizzled', 'three', 'walls', 'punched', 'door',
  'newspaper', 'split', 'half', 'hill', 'hole', 'still', 'scrubbing',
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

function setupToiletDoor(tr) {
  for (const m of tr.scene.children) {
    if (m.isMesh && Math.abs(m.position.x - 16.0) < 0.1 && Math.abs(m.position.z + 2.5) < 0.1) {
      m.visible = false;
    }
  }
  const doorGroup = new THREE.Group();
  doorGroup.position.set(16.0, 0, -2.5);
  tr.scene.add(doorGroup);

  const recess = rbox(0.18, 7.6, 4.2, '#140D09', { radius: 0.02 });
  recess.position.set(0.12, 3.8, 0);
  doorGroup.add(recess);

  const jambFar = rbox(0.55, 7.8, 0.38, '#362012');
  jambFar.position.set(0, 3.9, -2.28);
  const jambNear = rbox(0.55, 7.8, 0.38, '#362012');
  jambNear.position.set(0, 3.9, 2.28);
  const header = rbox(0.55, 0.55, 4.94, '#362012');
  header.position.set(0, 7.9, 0);
  doorGroup.add(jambFar, jambNear, header);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.08, 0, -2.10);
  doorGroup.add(doorPivot);

  const slab = rbox(0.36, 7.6, 4.2, '#70492A', { radius: 0.05 });
  slab.position.set(0, 3.8, 2.10);
  doorPivot.add(slab);

  for (const sy of [1.6, 5.8]) {
    const strap = rbox(0.42, 0.30, 4.0, '#24272F');
    strap.position.set(0, sy, 2.10);
    doorPivot.add(strap);
  }
  const knob = rbox(0.26, 0.34, 0.34, '#D4AF37', { radius: 0.08 });
  knob.position.set(-0.24, 3.4, 3.65);
  doorPivot.add(knob);

  tr.doorPivot = doorPivot;
}

async function init() {
  const [cuesData, wordsData] = await Promise.all([
    fetch(BASE + 'cues3.json').then((r) => r.json()),
    fetch(BASE + 'words.json').then((r) => r.json()),
  ]);
  CUES = cuesData;
  WORDS = wordsData.words || [];
  DURATION = CUES.duration || CUES.total || CUES.story_duration || CUES.manga0;
  await document.fonts.load('900 64px "Segoe UI Black"');

  ctx = document.getElementById('c').getContext('2d');
  const glc = document.createElement('canvas');
  glc.width = W_; glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false);
  glr.toneMapping = THREE.ACESFilmicToneMapping;
  glr.toneMappingExposure = 1.15;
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
  setupToiletDoor(S.toilet);
  for (const k in S) toonify(S[k].scene);
  SHOTS = buildShots();

  composer = new EffectComposer(glr);
  composer.setSize(W_, H);
  renderPass = new RenderPass(S.yard.scene, camera);
  composer.addPass(renderPass);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W_, H), 0.6, 0.35, 1.3));
  composer.addPass(new OutputPass());

  window.__film.frameCount = Math.round(DURATION * FPS);
  window.__film.renderFrame = (i) => {
    try { renderFrame(i); } catch (e) { console.error('FRAME ' + e.stack); throw e; }
  };
}

window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init().catch((e) => { console.error('INIT ' + e.stack); throw e; });
