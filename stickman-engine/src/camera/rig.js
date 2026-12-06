import { rng, clamp, lerp, ease } from '../core/time.js';

function add3(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function sub3(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function scale3(a, s) {
  return [a[0] * s, a[1] * s, a[2] * s];
}

function len3(a) {
  return Math.hypot(a[0], a[1], a[2]);
}

function norm3(a) {
  const l = len3(a);
  if (l < 1e-8) return [0, 0, -1];
  return [a[0] / l, a[1] / l, a[2] / l];
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function lerp3(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function rotateAroundY(point, center, rad) {
  if (!rad) return point;
  const dx = point[0] - center[0];
  const dz = point[2] - center[2];
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [center[0] + dx * c + dz * s, point[1], center[2] - dx * s + dz * c];
}

function rotateAroundAxis(v, axis, rad) {
  if (!rad) return v;
  const k = norm3(axis);
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const kCrossV = cross3(k, v);
  const kDotV = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  return [
    v[0] * c + kCrossV[0] * s + k[0] * kDotV * (1 - c),
    v[1] * c + kCrossV[1] * s + k[1] * kDotV * (1 - c),
    v[2] * c + kCrossV[2] * s + k[2] * kDotV * (1 - c),
  ];
}

function evalEaseUnclamped(name, t) {
  if (t < 0) {
    if (name === 'outCubic') return 1 - Math.pow(1 - t, 3);
    if (name === 'outExpo') return 3 * t;
    return t;
  }
  if (t > 1) {
    return 1 + (t - 1);
  }
  const fn = ease[name] || ease.outCubic;
  return fn(t);
}

function evalDriftCurve(t) {
  if (t < 0) return t;
  if (t > 1) return 1 + (t - 1);
  return ease.inOutSine(t);
}

export const MOVE_DEFAULTS = {
  pushIn: { arriveFrames: 12, drift: { push: 0.06, orbitDeg: 0, rollDeg: 2, pedestal: 0, truck: 0 } },
  pullOut: { arriveFrames: 12, drift: { push: -0.08, orbitDeg: 0, rollDeg: -2, pedestal: 0, truck: 0 } },
  orbit: { arriveFrames: 12, drift: { push: 0.04, orbitDeg: 8, rollDeg: 2, pedestal: 0, truck: 0 } },
  crane: { arriveFrames: 14, drift: { push: -0.04, orbitDeg: 0, rollDeg: 1.5, pedestal: 0.25, truck: 0 } },
  truck: { arriveFrames: 12, drift: { push: 0.03, orbitDeg: 0, rollDeg: 1, pedestal: 0, truck: 0.3 } },
  pedestal: { arriveFrames: 12, drift: { push: 0.03, orbitDeg: 0, rollDeg: 1, pedestal: 0.25, truck: 0 } },
  track: { arriveFrames: 12, drift: { push: 0.04, orbitDeg: 0, rollDeg: 1.5, pedestal: 0, truck: 0 } },
  followObject: { arriveFrames: 12, drift: { push: 0.05, orbitDeg: 0, rollDeg: 2, pedestal: 0, truck: 0 } },
  revealPullback: { arriveFrames: 0, drift: { push: -0.06, orbitDeg: 0, rollDeg: 2, pedestal: 0, truck: 0 } },
  whip: { arriveFrames: 6, drift: { push: 0.05, orbitDeg: 0, rollDeg: 2, pedestal: 0, truck: 0 } },
  snapZoom: { arriveFrames: 10, drift: { push: 0.04, orbitDeg: 0, rollDeg: 1, pedestal: 0, truck: 0 } },
};

function defaultFromPose(move, toPos, toTarget) {
  const away = sub3(toPos, toTarget);
  const dist = Math.max(0.2, len3(away));
  const dir = norm3(away);
  const right = norm3(cross3(scale3(dir, -1), [0, 1, 0]));

  switch (move) {
    case 'pullOut':
      return { pos: add3(toTarget, scale3(dir, dist * 0.8)), target: [...toTarget] };
    case 'orbit':
      return { pos: rotateAroundY(toPos, toTarget, (-15 * Math.PI) / 180), target: [...toTarget] };
    case 'crane':
      return { pos: [toPos[0], toPos[1] - 0.6, toPos[2] * 0.9], target: [...toTarget] };
    case 'truck':
      return { pos: sub3(toPos, scale3(right, 0.5)), target: sub3(toTarget, scale3(right, 0.5)) };
    case 'pedestal':
      return { pos: [toPos[0], toPos[1] - 0.5, toPos[2]], target: [toTarget[0], toTarget[1] - 0.5, toTarget[2]] };
    case 'whip':
      return { pos: [...toPos], target: add3(toTarget, scale3(right, -2.5)) };
    default:
      return { pos: add3(toTarget, scale3(dir, dist * 1.25)), target: [...toTarget] };
  }
}

function resolveDrift(cam, move) {
  const preset = MOVE_DEFAULTS[move]?.drift || MOVE_DEFAULTS.pushIn.drift;
  const d = cam.drift || {};
  const hasExplicit = cam.drift && (
    d.push !== undefined ||
    d.orbitDeg !== undefined ||
    d.rollDeg !== undefined ||
    d.pedestal !== undefined ||
    d.truck !== undefined
  );

  let push = hasExplicit ? (d.push ?? 0) : preset.push;
  const orbitDeg = hasExplicit ? (d.orbitDeg ?? 0) : preset.orbitDeg;
  const rollDeg = clamp(hasExplicit ? (d.rollDeg ?? 0) : preset.rollDeg, -10, 10);
  const pedestal = hasExplicit ? (d.pedestal ?? 0) : preset.pedestal;
  const truck = hasExplicit ? (d.truck ?? 0) : preset.truck;

  if (push === 0 && orbitDeg === 0 && rollDeg === 0 && pedestal === 0 && truck === 0) {
    push = 0.03;
  }

  return { push, orbitDeg, rollDeg, pedestal, truck };
}

function applyDriftOffset(pos, target, baseRoll, drift, s) {
  const away = sub3(pos, target);
  const dist = Math.max(0.1, len3(away));
  const dir = norm3(away);
  const forward = scale3(dir, -1);
  const right = norm3(cross3(forward, [0, 1, 0]));

  let nextPos = sub3(pos, scale3(dir, dist * drift.push * s));
  let nextTarget = [...target];

  if (drift.orbitDeg) {
    nextPos = rotateAroundY(nextPos, nextTarget, (drift.orbitDeg * s * Math.PI) / 180);
  }
  if (drift.pedestal) {
    nextPos = [nextPos[0], nextPos[1] + drift.pedestal * s, nextPos[2]];
    nextTarget = [nextTarget[0], nextTarget[1] + drift.pedestal * s, nextTarget[2]];
  }
  if (drift.truck) {
    const shift = scale3(right, drift.truck * s);
    nextPos = add3(nextPos, shift);
    nextTarget = add3(nextTarget, shift);
  }

  return {
    pos: nextPos,
    target: nextTarget,
    roll: baseRoll + drift.rollDeg * s,
  };
}

function resolveTrackedTarget(cam, fallbackTarget, globalFrame, ctx) {
  const followSpec = cam.follow || cam.drift?.follow || cam.targetId || cam.drift?.targetId;
  if (!followSpec) return fallbackTarget;

  const id = typeof followSpec === 'string' ? followSpec : followSpec.id;
  if (!id) return fallbackTarget;

  const prop = ctx?.props?.[id];
  if (prop?.userData && typeof prop.userData.evalAt === 'function') {
    // Closed-form 6-frame low-pass average over [frame - 5, frame]
    let acc = [0, 0, 0];
    let weightSum = 0;
    for (let j = 0; j < 6; j++) {
      const w = 6 - j;
      const p = prop.userData.evalAt(globalFrame - j);
      acc = add3(acc, scale3(p, w));
      weightSum += w;
    }
    return scale3(acc, 1 / weightSum);
  }

  if (prop?.position) {
    return [prop.position.x, prop.position.y, prop.position.z];
  }

  const anchor = ctx?.anchors?.[id];
  if (Array.isArray(anchor) && anchor.length === 3) {
    return [...anchor];
  }

  return fallbackTarget;
}

function applyShake(pos, target, roll, shake, shotId, globalFrame, fps) {
  if (!shake || !shake.deg) return { pos, target, roll };
  const deg = shake.deg;
  const hz = shake.hz || 2.0;
  const tSec = globalFrame / fps;
  const rand = rng(`shake:${shotId || 'shot'}`);
  const p = [rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2];

  const yawDeg = deg * (0.65 * Math.sin(2 * Math.PI * hz * tSec + p[0]) + 0.35 * Math.sin(2 * Math.PI * hz * 1.73 * tSec + p[1]));
  const pitchDeg = deg * (0.65 * Math.sin(2 * Math.PI * hz * 1.13 * tSec + p[2]) + 0.35 * Math.sin(2 * Math.PI * hz * 1.91 * tSec + p[3]));
  const rollNoise = deg * 0.5 * (0.65 * Math.sin(2 * Math.PI * hz * 0.89 * tSec + p[4]) + 0.35 * Math.sin(2 * Math.PI * hz * 1.57 * tSec + p[5]));

  const view = sub3(target, pos);
  const dist = Math.max(0.2, len3(view));
  const fwd = norm3(view);
  const right = norm3(cross3(fwd, [0, 1, 0]));
  const up = norm3(cross3(right, fwd));

  const yawOff = scale3(right, dist * Math.tan((yawDeg * Math.PI) / 180));
  const pitchOff = scale3(up, dist * Math.tan((pitchDeg * Math.PI) / 180));

  return {
    pos,
    target: add3(target, add3(yawOff, pitchOff)),
    roll: roll + rollNoise,
  };
}

export function evalCamera(shot, k, ctx = {}) {
  const cam = shot?.camera || {};
  const move = cam.move || 'pushIn';
  const fps = ctx.fps || 30;
  const f0 = typeof shot?.f0 === 'number' ? shot.f0 : Math.round((shot?.t0 || 0) * fps);
  const f1 = typeof shot?.f1 === 'number' ? shot.f1 : Math.round((shot?.t1 || 1) * fps);
  const totalFrames = Math.max(1, f1 - f0);
  const localFrame = k * totalFrames;
  const globalFrame = f0 + localFrame;

  const toPose = cam.to || cam.arrive?.from || { pos: [0, 1.2, 3.5], target: [0, 1, 0] };
  const toPos = toPose.pos || [0, 1.2, 3.5];
  const toTargetBase = toPose.target || [0, 1, 0];
  const toTarget = (move === 'track' || move === 'followObject')
    ? resolveTrackedTarget(cam, toTargetBase, globalFrame, ctx)
    : toTargetBase;
  const toRoll = toPose.roll || 0;

  const baseMm = cam.mm || cam.arrive?.from?.mm || toPose.mm || 35;
  let mm = baseMm;
  if (move === 'snapZoom') {
    const snapAtSec = cam.snapAt ?? cam.drift?.snapAt ?? 0;
    const snapStart = snapAtSec * fps;
    const snapDur = 4;
    const endMm = toPose.mm || cam.drift?.snapMm || Math.round(baseMm * 1.6);
    if (localFrame <= snapStart) {
      mm = baseMm;
    } else if (localFrame >= snapStart + snapDur) {
      mm = endMm;
    } else {
      mm = lerp(baseMm, endMm, ease.outExpo((localFrame - snapStart) / snapDur));
    }
  } else if ((toPose.mm || cam.mm) && cam.arrive?.from?.mm) {
    mm = lerp(cam.arrive.from.mm, toPose.mm || cam.mm, clamp(k, 0, 1));
  }

  const drift = resolveDrift(cam, move);

  let pos;
  let target;
  let roll;

  if (move === 'revealPullback') {
    const rf = cam.revealFrom || cam.drift?.revealFrom || {};
    const rfTarget = rf.target || rf.point || toTarget;
    let rfPos = rf.pos;
    if (!rfPos) {
      const dir = norm3(sub3(toPos, rfTarget));
      const dist = rf.dist ?? rf.distance ?? 0.9;
      rfPos = add3(rfTarget, scale3(dir, dist));
    }
    const rfRoll = rf.roll || 0;
    const pullFrames = Math.max(1, totalFrames - 8);

    if (localFrame <= pullFrames) {
      const t = evalEaseUnclamped('outCubic', localFrame / pullFrames);
      pos = lerp3(rfPos, toPos, t);
      target = lerp3(rfTarget, toTarget, t);
      roll = lerp(rfRoll, toRoll, t);
    } else {
      const driftFrames = Math.max(1, totalFrames - pullFrames);
      const tDrift = (localFrame - pullFrames) / driftFrames;
      const s = evalDriftCurve(tDrift);
      ({ pos, target, roll } = applyDriftOffset(toPos, toTarget, toRoll, drift, s));
    }
  } else {
    const defaultArriveFrames = MOVE_DEFAULTS[move]?.arriveFrames ?? 12;
    const arriveFrames = cam.arrive?.frames ?? (cam.arrive ? defaultArriveFrames : defaultArriveFrames);
    const arriveEase = cam.arrive?.ease || 'outCubic';
    const fromPose = cam.arrive?.from || defaultFromPose(move, toPos, toTarget);
    const fromPos = fromPose.pos || toPos;
    const fromTarget = (move === 'track' || move === 'followObject')
      ? toTarget
      : (fromPose.target || toTarget);
    const fromRoll = fromPose.roll || 0;

    if (arriveFrames > 0 && localFrame < arriveFrames) {
      const t = evalEaseUnclamped(arriveEase, localFrame / arriveFrames);
      pos = lerp3(fromPos, toPos, t);
      target = lerp3(fromTarget, toTarget, t);
      roll = lerp(fromRoll, toRoll, t);
    } else {
      const driftFrames = Math.max(1, totalFrames - arriveFrames);
      const tDrift = (localFrame - arriveFrames) / driftFrames;
      const s = evalDriftCurve(tDrift);
      ({ pos, target, roll } = applyDriftOffset(toPos, toTarget, toRoll, drift, s));
    }
  }

  const shake = cam.shake || cam.drift?.shake;
  if (shake) {
    ({ pos, target, roll } = applyShake(pos, target, roll, shake, shot?.id, globalFrame, fps));
  }

  return { pos, target, mm, roll };
}

export function applyCamera(camera, state) {
  const pos = state.pos || [0, 1.2, 3.5];
  const target = state.target || [0, 1, 0];
  camera.position.set(pos[0], pos[1], pos[2]);

  const fwd = norm3(sub3(target, pos));
  const baseUp = Math.abs(fwd[1]) > 0.999 ? [0, 0, -1] : [0, 1, 0];
  const rollRad = ((state.roll || 0) * Math.PI) / 180;
  const rolledUp = rotateAroundAxis(baseUp, fwd, rollRad);

  camera.up.set(rolledUp[0], rolledUp[1], rolledUp[2]);
  camera.lookAt(target[0], target[1], target[2]);

  const mm = state.mm || 35;
  camera.fov = (2 * Math.atan(18 / mm) * 180) / Math.PI;
  camera.updateProjectionMatrix();
}

export function subframes(shot, frame, n = 4, ctx = {}) {
  const count = Math.max(1, Math.round(n));
  const fps = ctx.fps || 30;
  const f0 = typeof shot?.f0 === 'number' ? shot.f0 : Math.round((shot?.t0 || 0) * fps);
  const f1 = typeof shot?.f1 === 'number' ? shot.f1 : Math.round((shot?.t1 || 1) * fps);
  const dur = Math.max(1, f1 - f0);
  const states = [];
  for (let i = 0; i < count; i++) {
    const subFrame = frame + ((i + 0.5) / count - 0.5);
    const k = (subFrame - f0) / dur;
    states.push(evalCamera(shot, k, { ...ctx, fps, frame: subFrame }));
  }
  return states;
}
