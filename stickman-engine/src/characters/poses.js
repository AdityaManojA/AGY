import { ease, lerp, clamp, rng } from '../core/time.js';

const POSE_TRANSITION_FRAMES = 4;

function cyclePhase(frame, seed, hz) {
  const offset = seed ? rng(`pose:${seed}`)() * Math.PI * 2 : 0;
  return (frame / 30) * hz * Math.PI * 2 + offset;
}

export function normPoseName(name) {
  return String(name || 'stand').trim().toLowerCase().replace(/[-_\s]+/g, '');
}

function makePose(shY, overrides = {}) {
  const base = {
    bodyOffset: [0, 0],
    bodyTilt: 0,
    squash: 1,
    headOffset: [0, 0],
    headTilt: 0,
    armL: { root: [-0.38, shY], ctrl: [-0.52, shY - 0.32], end: [-0.46, shY - 0.72] },
    armR: { root: [0.38, shY], ctrl: [0.52, shY - 0.32], end: [0.46, shY - 0.72] },
    legL: { root: [-0.16, 0.02], ctrl: [-0.19, -0.48], end: [-0.20, -1.0] },
    legR: { root: [0.16, 0.02], ctrl: [0.19, -0.48], end: [0.20, -1.0] },
  };
  return {
    ...base,
    ...overrides,
    armL: overrides.armL || base.armL,
    armR: overrides.armR || base.armR,
    legL: overrides.legL || base.legL,
    legR: overrides.legR || base.legR,
  };
}

export const BUILDERS = {
  stand: (shY) => makePose(shY),

  handonhip: (shY) => makePose(shY, {
    bodyTilt: 0.03,
    headTilt: -0.04,
    armR: { root: [0.38, shY], ctrl: [0.74, shY - 0.24], end: [0.36, 0.24] },
  }),

  armscrossed: (shY) => makePose(shY, {
    bodyTilt: -0.02,
    armL: { root: [-0.38, shY], ctrl: [-0.18, shY - 0.36], end: [0.24, shY - 0.26] },
    armR: { root: [0.38, shY], ctrl: [0.18, shY - 0.40], end: [-0.24, shY - 0.24] },
  }),

  point: (shY) => makePose(shY, {
    bodyTilt: -0.05,
    headTilt: 0.03,
    armL: { root: [-0.38, shY], ctrl: [-0.62, shY - 0.22], end: [-0.35, 0.25] },
    armR: { root: [0.38, shY], ctrl: [0.72, shY + 0.08], end: [1.10, shY + 0.14] },
  }),

  shrug: (shY) => makePose(shY, {
    squash: 0.96,
    headOffset: [0, -0.03],
    headTilt: 0.08,
    armL: { root: [-0.38, shY], ctrl: [-0.64, shY - 0.28], end: [-0.74, shY + 0.12] },
    armR: { root: [0.38, shY], ctrl: [0.64, shY - 0.28], end: [0.74, shY + 0.12] },
  }),

  wave: (shY) => makePose(shY, {
    bodyTilt: 0.04,
    headTilt: -0.06,
    armR: { root: [0.38, shY], ctrl: [0.76, shY + 0.18], end: [0.62, shY + 0.62] },
  }),

  holdpurse: (shY) => makePose(shY, {
    bodyTilt: 0.02,
    armL: { root: [-0.38, shY], ctrl: [-0.62, shY - 0.26], end: [-0.34, 0.22] },
    armR: { root: [0.38, shY], ctrl: [0.62, shY - 0.26], end: [0.54, shY - 0.12] },
  }),

  tipcoins: (shY) => makePose(shY, {
    bodyTilt: -0.04,
    headTilt: 0.04,
    armL: { root: [-0.38, shY], ctrl: [-0.44, shY - 0.42], end: [-0.14, shY - 0.34] },
    armR: { root: [0.38, shY], ctrl: [0.52, shY + 0.05], end: [0.16, shY + 0.02] },
  }),

  holdpaper: (shY) => makePose(shY, {
    armR: { root: [0.38, shY], ctrl: [0.60, shY - 0.26], end: [0.50, shY - 0.06] },
  }),

  readpaper: (shY) => makePose(shY, {
    bodyTilt: -0.03,
    headTilt: -0.07,
    armL: { root: [-0.38, shY], ctrl: [-0.46, shY - 0.36], end: [-0.20, shY - 0.16] },
    armR: { root: [0.38, shY], ctrl: [0.46, shY - 0.36], end: [0.22, shY - 0.16] },
  }),

  slamlectern: (shY) => makePose(shY, {
    bodyOffset: [0.05, -0.05],
    bodyTilt: -0.15,
    squash: 0.93,
    headOffset: [0.04, -0.04],
    headTilt: -0.08,
    armL: { root: [-0.38, shY], ctrl: [-0.56, shY - 0.30], end: [-0.42, 0.16] },
    armR: { root: [0.38, shY], ctrl: [0.66, shY - 0.16], end: [0.56, 0.06] },
    legL: { root: [-0.16, 0.02], ctrl: [-0.26, -0.45], end: [-0.28, -0.95] },
    legR: { root: [0.16, 0.02], ctrl: [0.24, -0.45], end: [0.24, -0.95] },
  }),

  carrycrate: (shY) => makePose(shY, {
    bodyOffset: [0, -0.04],
    bodyTilt: 0.05,
    squash: 0.96,
    armL: { root: [-0.38, shY], ctrl: [-0.44, shY - 0.40], end: [-0.26, shY - 0.28] },
    armR: { root: [0.38, shY], ctrl: [0.44, shY - 0.40], end: [0.26, shY - 0.28] },
    legL: { root: [-0.16, 0.02], ctrl: [-0.28, -0.45], end: [-0.24, -0.96] },
    legR: { root: [0.16, 0.02], ctrl: [0.12, -0.45], end: [0.22, -0.96] },
  }),

  stackcrate: (shY) => makePose(shY, {
    bodyOffset: [0, 0.03],
    bodyTilt: -0.06,
    squash: 1.03,
    headTilt: 0.08,
    armL: { root: [-0.38, shY], ctrl: [-0.10, shY + 0.38], end: [0.22, shY + 0.46] },
    armR: { root: [0.38, shY], ctrl: [0.68, shY + 0.16], end: [0.64, shY + 0.38] },
    legL: { root: [-0.16, 0.02], ctrl: [-0.20, -0.50], end: [-0.20, -1.03] },
    legR: { root: [0.16, 0.02], ctrl: [0.20, -0.50], end: [0.20, -1.03] },
  }),

  paintbrush: (shY) => makePose(shY, {
    bodyTilt: -0.06,
    armL: { root: [-0.38, shY], ctrl: [-0.58, shY - 0.22], end: [-0.62, shY - 0.50] },
    armR: { root: [0.38, shY], ctrl: [0.68, shY + 0.06], end: [0.92, shY + 0.26] },
  }),

  armswide: (shY) => makePose(shY, {
    squash: 1.03,
    headTilt: 0.04,
    armL: { root: [-0.38, shY], ctrl: [-0.74, shY + 0.12], end: [-0.94, shY + 0.44] },
    armR: { root: [0.38, shY], ctrl: [0.74, shY + 0.12], end: [0.94, shY + 0.44] },
  }),

  climbladder: (shY) => makePose(shY, {
    bodyTilt: -0.06,
    armL: { root: [-0.38, shY], ctrl: [-0.54, shY + 0.28], end: [-0.32, shY + 0.64] },
    armR: { root: [0.38, shY], ctrl: [0.58, shY - 0.04], end: [0.36, shY + 0.26] },
    legL: { root: [-0.16, 0.02], ctrl: [-0.42, -0.14], end: [-0.26, -0.56] },
    legR: { root: [0.16, 0.02], ctrl: [0.22, -0.48], end: [0.18, -1.0] },
  }),

  sit: (shY) => makePose(shY, {
    bodyOffset: [0, -0.34],
    bodyTilt: 0.04,
    armL: { root: [-0.38, shY], ctrl: [-0.46, shY - 0.34], end: [-0.22, shY - 0.44] },
    armR: { root: [0.38, shY], ctrl: [0.46, shY - 0.34], end: [0.22, shY - 0.44] },
    legL: { root: [-0.16, 0.02], ctrl: [-0.42, -0.02], end: [-0.38, -0.66] },
    legR: { root: [0.16, 0.02], ctrl: [0.40, -0.02], end: [0.36, -0.66] },
  }),

  aimgun: (shY) => makePose(shY, {
    bodyTilt: -0.04,
    headTilt: 0.03,
    armL: { root: [-0.38, shY], ctrl: [-0.10, shY - 0.36], end: [0.22, 0.32] },
    armR: { root: [0.38, shY], ctrl: [0.48, shY - 0.32], end: [0.28, 0.30] },
  }),

  salute: (shY) => makePose(shY, {
    bodyTilt: 0.02,
    armL: { root: [-0.38, shY], ctrl: [-0.48, shY - 0.34], end: [-0.44, shY - 0.72] },
    armR: { root: [0.38, shY], ctrl: [0.72, shY + 0.14], end: [0.28, shY + 0.62] },
  }),

  shout: (shY) => makePose(shY, {
    bodyTilt: -0.08,
    squash: 1.04,
    headTilt: 0.10,
    armL: { root: [-0.38, shY], ctrl: [-0.64, shY - 0.18], end: [-0.74, shY - 0.44] },
    armR: { root: [0.38, shY], ctrl: [0.64, shY - 0.18], end: [0.74, shY - 0.44] },
  }),

  hammer: (shY) => makePose(shY, {
    bodyTilt: 0.05,
    headTilt: -0.04,
    armL: { root: [-0.38, shY], ctrl: [-0.56, shY - 0.24], end: [-0.46, shY - 0.56] },
    armR: { root: [0.38, shY], ctrl: [0.68, shY + 0.24], end: [0.44, shY + 0.58] },
  }),

  binocularsup: (shY, bodyH = 1.0) => makePose(shY, {
    headTilt: 0.02,
    armL: { root: [-0.38, shY], ctrl: [-0.62, shY + 0.14], end: [-0.24, bodyH + 0.398] },
    armR: { root: [0.38, shY], ctrl: [0.62, shY + 0.14], end: [0.24, bodyH + 0.398] },
  }),

  walk: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 1.8);
    const s = Math.sin(p);
    const bob = Math.abs(Math.cos(p)) * 0.04;
    const liftL = Math.max(0, s) * 0.18;
    const liftR = Math.max(0, -s) * 0.18;
    return makePose(shY, {
      bodyOffset: [0, bob],
      bodyTilt: -0.05,
      armL: { root: [-0.38, shY], ctrl: [-0.46 - s * 0.18, shY - 0.30], end: [-0.38 - s * 0.36, shY - 0.64 + Math.abs(s) * 0.08] },
      armR: { root: [0.38, shY], ctrl: [0.46 + s * 0.18, shY - 0.30], end: [0.38 + s * 0.36, shY - 0.64 + Math.abs(s) * 0.08] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.16 + s * 0.24, -0.44 + liftL * 0.5], end: [-0.16 + s * 0.42, -1.0 + liftL] },
      legR: { root: [0.16, 0.02], ctrl: [0.16 - s * 0.24, -0.44 + liftR * 0.5], end: [0.16 - s * 0.42, -1.0 + liftR] },
    });
  },

  run: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 3.1);
    const s = Math.sin(p);
    const bob = Math.abs(Math.cos(p)) * 0.09;
    const liftL = Math.max(0, s) * 0.34;
    const liftR = Math.max(0, -s) * 0.34;
    return makePose(shY, {
      bodyOffset: [0, bob],
      bodyTilt: -0.16,
      headTilt: 0.06,
      armL: { root: [-0.38, shY], ctrl: [-0.52 - s * 0.28, shY - 0.28], end: [-0.22 - s * 0.44, shY - 0.18 + Math.abs(s) * 0.16] },
      armR: { root: [0.38, shY], ctrl: [0.52 + s * 0.28, shY - 0.28], end: [0.22 + s * 0.44, shY - 0.18 + Math.abs(s) * 0.16] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.14 + s * 0.38, -0.36 + liftL * 0.6], end: [-0.14 + s * 0.58, -1.0 + liftL] },
      legR: { root: [0.16, 0.02], ctrl: [0.14 - s * 0.38, -0.36 + liftR * 0.6], end: [0.14 - s * 0.58, -1.0 + liftR] },
    });
  },

  stomp: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 2.2);
    const lift = Math.max(0, Math.sin(p));
    const stamp = Math.pow(lift, 0.65);
    return makePose(shY, {
      bodyOffset: [0, stamp * 0.05 - (1 - stamp) * 0.04],
      bodyTilt: 0.05 * stamp,
      squash: stamp > 0.1 ? 1.03 : 0.93,
      armL: { root: [-0.38, shY], ctrl: [-0.62, shY - 0.18], end: [-0.48, shY - 0.42 + stamp * 0.12] }, // fists down: reads as stomping, not cheering
      armR: { root: [0.38, shY], ctrl: [0.62, shY - 0.18], end: [0.48, shY - 0.42 + stamp * 0.12] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.22, -0.46], end: [-0.22, -1.0] },
      legR: { root: [0.16, 0.02], ctrl: [0.44 * stamp + 0.18 * (1 - stamp), -0.14 * stamp - 0.46 * (1 - stamp)], end: [0.24, -1.0 + 0.52 * stamp] },
    });
  },

  punch: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 2.8);
    const s = Math.sin(p);
    const jabR = Math.max(0, s);
    const jabL = Math.max(0, -s);
    return makePose(shY, {
      bodyTilt: -0.08 - jabR * 0.06 + jabL * 0.06,
      armL: { root: [-0.38, shY], ctrl: [-0.48 + jabL * 0.54, shY + 0.02], end: [-0.26 + jabL * 1.18, shY + 0.10] },
      armR: { root: [0.38, shY], ctrl: [0.48 + jabR * 0.54, shY + 0.02], end: [0.26 + jabR * 0.92, shY + 0.10] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.28, -0.46], end: [-0.30, -1.0] },
      legR: { root: [0.16, 0.02], ctrl: [0.28, -0.46], end: [0.30, -1.0] },
    });
  },

  swingstick: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 2.2);
    const s = Math.sin(p);
    return makePose(shY, {
      bodyTilt: -0.08 + s * 0.08,
      headTilt: -0.04,
      armL: { root: [-0.38, shY], ctrl: [-0.62, shY - 0.18], end: [-0.52, shY - 0.52] },
      armR: { root: [0.38, shY], ctrl: [0.68, shY + 0.24 + s * 0.26], end: [0.42 - s * 0.24, shY + 0.58 + s * 0.22] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.24, -0.46], end: [-0.26, -1.0] },
      legR: { root: [0.16, 0.02], ctrl: [0.26, -0.46], end: [0.28, -1.0] },
    });
  },

  grabhead: (shY, bodyH = 1.0) => makePose(shY, {
    bodyTilt: 0.06,
    squash: 0.95,
    headOffset: [0, -0.03],
    headTilt: -0.05,
    armL: { root: [-0.38, shY], ctrl: [-0.72, shY + 0.34], end: [-0.34, bodyH + 0.72] },
    armR: { root: [0.38, shY], ctrl: [0.72, shY + 0.34], end: [0.34, bodyH + 0.72] },
  }),

  tiphat: (shY, bodyH = 1.0) => makePose(shY, {
    bodyTilt: 0.03,
    headTilt: 0.06,
    armL: { root: [-0.38, shY], ctrl: [-0.50, shY - 0.32], end: [-0.42, shY - 0.70] },
    armR: { root: [0.38, shY], ctrl: [0.72, shY + 0.22], end: [0.42, bodyH + 0.76] },
  }),

  cheer: (shY) => makePose(shY, {
    squash: 1.04,
    headTilt: 0.05,
    armL: { root: [-0.38, shY], ctrl: [-0.70, shY + 0.26], end: [-0.74, shY + 0.72] },
    armR: { root: [0.38, shY], ctrl: [0.70, shY + 0.26], end: [0.74, shY + 0.72] },
  }),

  gavel: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 1.8);
    const raise = Math.max(0, Math.sin(p));
    return makePose(shY, {
      bodyTilt: -0.08 + raise * 0.06,
      armL: { root: [-0.38, shY], ctrl: [-0.54, shY - 0.28], end: [-0.36, 0.22] },
      armR: { root: [0.38, shY], ctrl: [0.68, shY + 0.08 + raise * 0.36], end: [0.54, shY - 0.16 + raise * 0.72] },
    });
  },

  sternpoint: (shY) => makePose(shY, {
    bodyTilt: -0.14,
    headTilt: -0.06,
    armL: { root: [-0.38, shY], ctrl: [-0.66, shY - 0.22], end: [-0.36, 0.24] },
    armR: { root: [0.38, shY], ctrl: [0.72, shY - 0.12], end: [0.98, shY - 0.36] },
  }),

  drink: (shY, bodyH = 1.0) => makePose(shY, {
    bodyTilt: 0.08,
    headTilt: 0.14,
    armL: { root: [-0.38, shY], ctrl: [-0.48, shY - 0.34], end: [-0.44, shY - 0.70] },
    armR: { root: [0.38, shY], ctrl: [0.68, shY - 0.06], end: [0.22, bodyH + 0.20] },
  }),

  slapcounter: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 2.2);
    const raise = Math.pow(Math.max(0, Math.sin(p)), 0.55);
    return makePose(shY, {
      bodyTilt: -0.06 - (1 - raise) * 0.08,
      squash: raise > 0.2 ? 1.02 : 0.94,
      armL: { root: [-0.38, shY], ctrl: [-0.54, shY - 0.28], end: [-0.40, shY - 0.54] },
      armR: { root: [0.38, shY], ctrl: [0.66, shY - 0.10 + raise * 0.32], end: [0.46, shY - 0.38 + raise * 0.68] },
    });
  },

  pilot: (shY) => makePose(shY, {
    bodyOffset: [0, -0.34],
    bodyTilt: -0.04,
    headTilt: 0.02,
    armL: { root: [-0.38, shY], ctrl: [-0.44, shY - 0.18], end: [-0.18, shY - 0.04] },
    armR: { root: [0.38, shY], ctrl: [0.44, shY - 0.18], end: [0.18, shY - 0.04] },
    legL: { root: [-0.16, 0.02], ctrl: [-0.42, -0.02], end: [-0.36, -0.66] },
    legR: { root: [0.16, 0.02], ctrl: [0.40, -0.02], end: [0.34, -0.66] },
  }),

  tiptoe: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 1.6);
    const s = Math.sin(p);
    const liftL = Math.max(0, s) * 0.34;
    const liftR = Math.max(0, -s) * 0.34;
    return makePose(shY, {
      bodyOffset: [0, 0.04 + Math.abs(Math.cos(p)) * 0.03],
      bodyTilt: -0.10,
      headTilt: 0.08,
      armL: { root: [-0.38, shY], ctrl: [-0.66, shY - 0.14], end: [-0.52 - s * 0.10, shY + 0.10] },
      armR: { root: [0.38, shY], ctrl: [0.66, shY - 0.14], end: [0.52 + s * 0.10, shY + 0.10] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.32, -0.34 + liftL * 1.15], end: [-0.18 + s * 0.24, -1.0 + liftL] },
      legR: { root: [0.16, 0.02], ctrl: [0.32, -0.34 + liftR * 1.15], end: [0.18 - s * 0.24, -1.0 + liftR] },
    });
  },

  hiccup: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const off = seed ? rng(`pose:${seed}`)() : 0;
    const phase = (((frame / 30) + off * 0.8) % 0.8) / 0.8;
    const jolt = phase < 0.22 ? Math.sin((phase / 0.22) * Math.PI) : 0;
    return makePose(shY, {
      bodyOffset: [0, jolt * 0.07],
      bodyTilt: 0.05 * jolt,
      squash: 1 + jolt * 0.07,
      headOffset: [0, jolt * 0.05],
      headTilt: jolt * 0.12,
      armL: { root: [-0.38, shY], ctrl: [-0.58, shY - 0.22 + jolt * 0.16], end: [-0.48, shY - 0.62 + jolt * 0.18] },
      armR: { root: [0.38, shY], ctrl: [0.58, shY - 0.22 + jolt * 0.16], end: [0.48, shY - 0.62 + jolt * 0.18] },
    });
  },

  jawdrop: (shY) => makePose(shY, {
    bodyOffset: [-0.04, -0.02],
    bodyTilt: 0.14,
    squash: 0.98,
    headTilt: 0.10,
    armL: { root: [-0.38, shY], ctrl: [-0.44, shY - 0.42], end: [-0.42, shY - 0.86] },
    armR: { root: [0.38, shY], ctrl: [0.44, shY - 0.42], end: [0.42, shY - 0.86] },
  }),

  wipeglass: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 2.0);
    const sx = Math.sin(p) * 0.10;
    const sy = Math.cos(p) * 0.08;
    return makePose(shY, {
      bodyTilt: -0.04,
      headTilt: -0.05,
      armL: { root: [-0.38, shY], ctrl: [-0.48, shY - 0.30], end: [-0.06, shY - 0.16] },
      armR: { root: [0.38, shY], ctrl: [0.50 + sx * 0.4, shY - 0.24], end: [0.06 + sx, shY - 0.10 + sy] },
    });
  },

  grab: (shY) => makePose(shY, {
    bodyOffset: [0.04, -0.02],
    bodyTilt: -0.14,
    headTilt: 0.04,
    armL: { root: [-0.38, shY], ctrl: [-0.58, shY - 0.28], end: [-0.54, shY - 0.56] },
    armR: { root: [0.38, shY], ctrl: [0.76, shY + 0.06], end: [1.06, shY + 0.12] },
    legL: { root: [-0.16, 0.02], ctrl: [-0.24, -0.46], end: [-0.26, -1.0] },
    legR: { root: [0.16, 0.02], ctrl: [0.24, -0.46], end: [0.26, -1.0] },
  }),

  pushcart: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 1.8);
    const s = Math.sin(p);
    const bob = Math.abs(Math.cos(p)) * 0.035;
    const liftL = Math.max(0, s) * 0.16;
    const liftR = Math.max(0, -s) * 0.16;
    return makePose(shY, {
      bodyOffset: [0, bob],
      bodyTilt: -0.16,
      headTilt: 0.05,
      armL: { root: [-0.38, shY], ctrl: [0.10, shY - 0.22], end: [0.58, shY - 0.18] },
      armR: { root: [0.38, shY], ctrl: [0.14, shY - 0.24], end: [0.64, shY - 0.20] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.16 + s * 0.22, -0.44 + liftL * 0.5], end: [-0.16 + s * 0.38, -1.0 + liftL] },
      legR: { root: [0.16, 0.02], ctrl: [0.16 - s * 0.22, -0.44 + liftR * 0.5], end: [0.16 - s * 0.38, -1.0 + liftR] },
    });
  },

  hug: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 1.2);
    const s = Math.sin(p);
    const bob = Math.abs(Math.cos(p)) * 0.025;
    return makePose(shY, {
      bodyOffset: [s * 0.02, bob],
      bodyTilt: s * 0.06,
      headTilt: -s * 0.05,
      armL: { root: [-0.38, shY], ctrl: [-0.54, shY - 0.34], end: [-0.14, shY - 0.22] },
      armR: { root: [0.38, shY], ctrl: [0.54, shY - 0.34], end: [0.14, shY - 0.22] },
    });
  },

  apologize: (shY) => makePose(shY, {
    bodyTilt: -0.06,
    squash: 0.96,
    headOffset: [0.02, -0.04],
    headTilt: -0.16,
    armL: { root: [-0.38, shY], ctrl: [-0.36, shY - 0.34], end: [-0.04, shY - 0.14] },
    armR: { root: [0.38, shY], ctrl: [0.36, shY - 0.34], end: [0.04, shY - 0.14] },
  }),

  laugh: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 2.6);
    const s = Math.sin(p);
    const bob = Math.abs(Math.cos(p)) * 0.045;
    return makePose(shY, {
      bodyOffset: [0, bob],
      bodyTilt: 0.12 + s * 0.08,
      squash: 1.02 + s * 0.03,
      headTilt: 0.16 + s * 0.10,
      armL: { root: [-0.38, shY], ctrl: [-0.56, shY - 0.24 + s * 0.08], end: [-0.32, shY - 0.34 + s * 0.08] },
      armR: { root: [0.38, shY], ctrl: [0.56, shY - 0.24 + s * 0.08], end: [0.32, shY - 0.34 + s * 0.08] },
    });
  },

  sofa: (shY) => makePose(shY, {
    bodyOffset: [0, -0.34],
    bodyTilt: 0.16,
    squash: 0.96,
    headTilt: 0.08,
    armL: { root: [-0.38, shY], ctrl: [-0.54, shY - 0.28], end: [-0.46, shY - 0.44] },
    armR: { root: [0.38, shY], ctrl: [0.54, shY - 0.28], end: [0.46, shY - 0.44] },
    legL: { root: [-0.16, 0.02], ctrl: [-0.44, -0.06], end: [-0.46, -0.64] },
    legR: { root: [0.16, 0.02], ctrl: [0.44, -0.06], end: [0.46, -0.64] },
  }),

  tagprice: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 2.2);
    const jab = Math.pow(Math.max(0, Math.sin(p)), 0.7);
    return makePose(shY, {
      bodyTilt: -0.04 - jab * 0.06,
      armL: { root: [-0.38, shY], ctrl: [-0.48, shY - 0.32], end: [-0.38, shY - 0.62] },
      armR: { root: [0.38, shY], ctrl: [0.52 + jab * 0.24, shY - 0.12], end: [0.56 + jab * 0.48, shY + 0.02 + jab * 0.06] },
    });
  },

  bow: (shY, bodyH = 1.0, frame = 0, seed = '', elapsed = 18) => {
    const k = ease.inOutCubic(clamp(elapsed / 18, 0, 1));
    return makePose(shY, {
      bodyOffset: [0.08 * k, -0.08 * k],
      bodyTilt: -0.45 * k,
      squash: lerp(1.0, 0.96, k),
      headOffset: [0.02 * k, -0.02 * k],
      headTilt: -0.18 * k,
      armL: { root: [-0.38, shY], ctrl: [-0.66, shY - 0.10 + 0.14 * k], end: [-0.94, shY - 0.24 + 0.44 * k] },
      armR: { root: [0.38, shY], ctrl: [0.66, shY - 0.18 + 0.08 * k], end: [0.92, shY - 0.24 + 0.16 * k] },
    });
  },

  sitsmug: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 0.7);
    const s = Math.sin(p);
    return makePose(shY, {
      bodyOffset: [s * 0.015, -0.34],
      bodyTilt: 0.06 + s * 0.04,
      headTilt: 0.10 + s * 0.03,
      armL: { root: [-0.38, shY], ctrl: [-0.18, shY - 0.36], end: [0.24, shY - 0.26] },
      armR: { root: [0.38, shY], ctrl: [0.18, shY - 0.40], end: [-0.24, shY - 0.24] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.42, -0.02], end: [-0.38, -0.66] },
      legR: { root: [0.16, 0.02], ctrl: [0.40, -0.02], end: [0.36, -0.66] },
    });
  },

  lookup: (shY) => makePose(shY, {
    bodyTilt: 0.08,
    squash: 0.96,
    headOffset: [-0.03, 0.03],
    headTilt: 0.34,
    armL: { root: [-0.38, shY], ctrl: [-0.58, shY - 0.18], end: [-0.52, shY - 0.50] },
    armR: { root: [0.38, shY], ctrl: [0.58, shY - 0.18], end: [0.52, shY - 0.50] },
  }),

  charge: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 3.2);
    const s = Math.sin(p);
    const bob = Math.abs(Math.cos(p)) * 0.09;
    const liftL = Math.max(0, s) * 0.34;
    const liftR = Math.max(0, -s) * 0.34;
    return makePose(shY, {
      bodyOffset: [0, bob],
      bodyTilt: -0.22,
      headTilt: 0.08,
      armL: { root: [-0.38, shY], ctrl: [-0.16, shY - 0.14], end: [0.12, shY - 0.04 + Math.abs(s) * 0.05] },
      armR: { root: [0.38, shY], ctrl: [0.68, shY + 0.12], end: [0.46, shY + 0.36 - s * 0.05] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.14 + s * 0.38, -0.36 + liftL * 0.6], end: [-0.14 + s * 0.58, -1.0 + liftL] },
      legR: { root: [0.16, 0.02], ctrl: [0.14 - s * 0.38, -0.36 + liftR * 0.6], end: [0.14 - s * 0.58, -1.0 + liftR] },
    });
  },

  readscroll: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 0.9);
    const nod = Math.sin(p) * 0.04;
    return makePose(shY, {
      bodyOffset: [0, -0.34],
      bodyTilt: -0.04,
      headTilt: -0.14 + nod,
      armL: { root: [-0.38, shY], ctrl: [-0.46, shY - 0.32], end: [-0.22, shY - 0.18] },
      armR: { root: [0.38, shY], ctrl: [0.46, shY - 0.32], end: [0.22, shY - 0.18] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.42, -0.02], end: [-0.38, -0.66] },
      legR: { root: [0.16, 0.02], ctrl: [0.40, -0.02], end: [0.36, -0.66] },
    });
  },

  peer: (shY) => makePose(shY, {
    bodyOffset: [0.06, -0.04],
    bodyTilt: -0.20,
    headTilt: -0.10,
    armL: { root: [-0.38, shY], ctrl: [-0.14, shY - 0.24], end: [0.26, shY - 0.28] },
    armR: { root: [0.38, shY], ctrl: [0.56, shY - 0.20], end: [0.48, shY - 0.26] },
  }),

  brushteeth: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 3.6);
    const scrub = Math.sin(p) * 0.055;
    return makePose(shY, {
      bodyTilt: 0.03,
      headTilt: 0.04 + Math.sin(p) * 0.02,
      armL: { root: [-0.38, shY], ctrl: [-0.50, shY - 0.34], end: [-0.46, shY - 0.72] },
      armR: { root: [0.38, shY], ctrl: [0.64 + scrub * 0.3, shY - 0.02], end: [0.24 + scrub, bodyH - 0.04] },
    });
  },

  cradle: (shY) => makePose(shY, {
    bodyTilt: 0.03,
    headTilt: -0.08,
    armL: { root: [-0.38, shY], ctrl: [-0.64, shY - 0.30], end: [-0.20, shY - 0.32] },
    armR: { root: [0.38, shY], ctrl: [0.64, shY - 0.30], end: [0.20, shY - 0.32] },
  }),

  swim: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 1.8);
    const sL = Math.sin(p);
    const cL = Math.cos(p);
    const sR = -sL;
    const cR = -cL;
    return makePose(shY, {
      bodyOffset: [0, Math.sin(p * 2) * 0.03],
      bodyTilt: 0,
      headTilt: Math.sin(p) * 0.04,
      armL: { root: [-0.38, shY], ctrl: [-0.68, shY - 0.08 + cL * 0.14], end: [-0.52 + sL * 0.14, shY - 0.12 + cL * 0.24] },
      armR: { root: [0.38, shY], ctrl: [0.68, shY - 0.08 + cR * 0.14], end: [0.52 + sR * 0.14, shY - 0.12 + cR * 0.24] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.26, -0.36 + sL * 0.12], end: [-0.22, -0.82 + sL * 0.22] },
      legR: { root: [0.16, 0.02], ctrl: [0.26, -0.36 + sR * 0.12], end: [0.22, -0.82 + sR * 0.22] },
    });
  },

  jump: (shY) => makePose(shY, {
    bodyOffset: [0, 0.14],
    bodyTilt: -0.04,
    squash: 1.05,
    headTilt: 0.06,
    armL: { root: [-0.38, shY], ctrl: [-0.72, shY + 0.24], end: [-0.68, shY + 0.68] },
    armR: { root: [0.38, shY], ctrl: [0.72, shY + 0.24], end: [0.68, shY + 0.68] },
    legL: { root: [-0.16, 0.02], ctrl: [-0.46, -0.10], end: [-0.24, -0.58] },
    legR: { root: [0.16, 0.02], ctrl: [0.46, -0.10], end: [0.24, -0.58] },
  }),

  wade: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 1.1);
    const s = Math.sin(p);
    const bob = Math.abs(Math.cos(p)) * 0.03;
    const liftL = Math.max(0, s) * 0.22;
    const liftR = Math.max(0, -s) * 0.22;
    return makePose(shY, {
      bodyOffset: [0, bob],
      bodyTilt: s * 0.04,
      headTilt: -s * 0.03,
      armL: { root: [-0.38, shY], ctrl: [-0.70, shY - 0.06 + s * 0.06], end: [-0.94, shY + 0.04 + s * 0.12] },
      armR: { root: [0.38, shY], ctrl: [0.70, shY - 0.06 - s * 0.06], end: [0.94, shY + 0.04 - s * 0.12] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.20 + s * 0.22, -0.40 + liftL * 0.7], end: [-0.18 + s * 0.34, -1.0 + liftL] },
      legR: { root: [0.16, 0.02], ctrl: [0.20 - s * 0.22, -0.40 + liftR * 0.7], end: [0.18 - s * 0.34, -1.0 + liftR] },
    });
  },

  pour: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 1.4);
    const pulse = Math.sin(p) * 0.02;
    return makePose(shY, {
      bodyTilt: -0.06,
      headTilt: -0.10,
      armL: { root: [-0.38, shY], ctrl: [-0.26, shY - 0.32], end: [0.08, shY - 0.30] },
      armR: { root: [0.38, shY], ctrl: [0.56, shY - 0.06], end: [0.30, shY + 0.08 + pulse] },
    });
  },

  holdup: (shY) => makePose(shY, {
    bodyTilt: 0.04,
    squash: 1.02,
    headTilt: 0.06,
    armL: { root: [-0.38, shY], ctrl: [-0.52, shY - 0.32], end: [-0.46, shY - 0.72] },
    armR: { root: [0.38, shY], ctrl: [0.72, shY + 0.18], end: [0.64, shY + 0.54] },
  }),

  clutchshoulder: (shY) => makePose(shY, {
    bodyTilt: -0.08,
    squash: 0.94,
    headOffset: [0.02, -0.04],
    headTilt: -0.08,
    armL: { root: [-0.38, shY], ctrl: [-0.48, shY - 0.32], end: [-0.40, shY - 0.66] },
    armR: { root: [0.38, shY], ctrl: [0.18, shY - 0.26], end: [-0.34, shY - 0.02] },
  }),

  float: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 0.9);
    const bob = Math.sin(p) * 0.05;
    const sway = Math.cos(p * 0.7) * 0.04;
    return makePose(shY, {
      bodyOffset: [sway * 0.3, -0.06 + bob],
      bodyTilt: 0.16 + Math.sin(p * 0.8) * 0.03,
      headTilt: 0.10 + Math.cos(p) * 0.03,
      armL: { root: [-0.38, shY], ctrl: [-0.68, shY + 0.04 + Math.sin(p) * 0.05], end: [-0.96, shY + 0.12 + Math.sin(p + 0.5) * 0.08] },
      armR: { root: [0.38, shY], ctrl: [0.68, shY + 0.04 - Math.sin(p) * 0.05], end: [0.96, shY + 0.12 - Math.sin(p + 0.5) * 0.08] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.28, -0.34 + Math.cos(p) * 0.05], end: [-0.24, -0.78 + Math.cos(p + 0.4) * 0.07] },
      legR: { root: [0.16, 0.02], ctrl: [0.28, -0.34 - Math.cos(p) * 0.05], end: [0.24, -0.78 - Math.cos(p + 0.4) * 0.07] },
    });
  },

  pushup: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const worldToBody = (wx, wy, tilt) => {
      const c = Math.cos(-tilt);
      const s = Math.sin(-tilt);
      return [wx * c - wy * s, wx * s + wy * c];
    };
    const p = cyclePhase(frame, seed, 1.4);
    const lift = 0.5 - 0.5 * Math.cos(p);
    const tilt = -1.38 + lift * 0.18;
    const hipYOff = -0.56 + lift * 0.16; // -0.78 sank the bean into the floor
    const handYFromHip = 0.04 - (1.0 + hipYOff);
    const handX = shY * 0.92 + 0.14;
    const elbowX = shY * 0.72 - 0.08 * (1 - lift);
    const elbowY = handYFromHip * 0.40 + 0.14 * (1 - lift);
    return makePose(shY, {
      bodyOffset: [-0.24, hipYOff],
      bodyTilt: tilt,
      squash: lerp(0.96, 1.02, lift),
      headTilt: -tilt * 0.5 + 0.08,
      armL: {
        root: [-0.26, shY],
        ctrl: worldToBody(elbowX + 0.10, elbowY + 0.04, tilt),
        end: worldToBody(handX + 0.12, handYFromHip + 0.02, tilt),
      },
      armR: {
        root: [0.26, shY],
        ctrl: worldToBody(elbowX, elbowY, tilt),
        end: worldToBody(handX, handYFromHip, tilt),
      },
      legL: { root: [-0.10, 0.02], ctrl: [-0.34, -0.04 - lift * 0.04], end: [-0.58, -(1.0 + hipYOff) + 0.02] },
      legR: { root: [0.06, 0.02], ctrl: [-0.26, -0.06 - lift * 0.04], end: [-0.50, -(1.0 + hipYOff)] },
    });
  },

  swordready: (shY) => makePose(shY, {
    bodyOffset: [0, -0.05],
    bodyTilt: -0.10,
    squash: 0.96,
    headTilt: 0.05,
    armL: { root: [-0.38, shY], ctrl: [-0.12, shY - 0.24], end: [0.22, shY - 0.16] },
    armR: { root: [0.38, shY], ctrl: [0.56, shY - 0.20], end: [0.34, shY - 0.04] },
    legL: { root: [-0.16, 0.02], ctrl: [-0.32, -0.44], end: [-0.34, -0.95] },
    legR: { root: [0.16, 0.02], ctrl: [0.34, -0.44], end: [0.36, -0.95] },
  }),

  swordswing: (shY, bodyH = 1.0, frame = 0, seed = '', elapsed = 16) => {
    const uWind = ease.inOutSine(clamp(elapsed / 7, 0, 1));
    const uSlash = ease.outExpo(clamp((elapsed - 7) / 9, 0, 1));
    const thetaStart = 0.785;
    const thetaWind = 2.02;
    const thetaEnd = -0.34;
    const theta = elapsed < 7
      ? lerp(thetaStart, thetaWind, uWind)
      : lerp(thetaWind, thetaEnd, uSlash);
    const gx = elapsed < 7
      ? lerp(0.28, -0.10, uWind)
      : lerp(-0.10, 0.42, uSlash);
    const gy = elapsed < 7
      ? lerp(shY - 0.10, bodyH + 0.56, uWind)
      : lerp(bodyH + 0.56, shY - 0.22, uSlash);
    const dx = Math.cos(theta) * 0.075;
    const dy = Math.sin(theta) * 0.075;
    return makePose(shY, {
      bodyOffset: [elapsed < 7 ? lerp(0, -0.04, uWind) : lerp(-0.04, 0.06, uSlash), -0.05],
      bodyTilt: elapsed < 7 ? lerp(-0.10, 0.16, uWind) : lerp(0.16, -0.24, uSlash),
      squash: elapsed < 7 ? lerp(0.96, 1.04, uWind) : lerp(1.04, 0.92, uSlash),
      headTilt: elapsed < 7 ? lerp(0.05, 0.10, uWind) : lerp(0.10, -0.06, uSlash),
      armL: { root: [-0.38, shY], ctrl: [gx - 0.28, (shY + gy) * 0.5 + 0.08], end: [gx - dx, gy - dy] },
      armR: { root: [0.38, shY], ctrl: [gx + 0.28, (shY + gy) * 0.5 + 0.08], end: [gx + dx, gy + dy] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.34, -0.44], end: [-0.36, -0.95] },
      legR: { root: [0.16, 0.02], ctrl: [0.36, -0.44], end: [0.38, -0.95] },
    });
  },

  knocked: (shY) => {
    const tilt = 0.92;
    const c = Math.cos(-tilt);
    const s = Math.sin(-tilt);
    const worldToBody = (wx, wy) => [wx * c - wy * s, wx * s + wy * c];
    return makePose(shY, {
      bodyOffset: [0, -0.82],
      bodyTilt: tilt,
      squash: 0.96,
      headTilt: -0.40,
      armL: { root: [-0.32, shY], ctrl: worldToBody(-0.48, -0.06), end: worldToBody(-0.40, -0.15) },
      armR: { root: [0.38, shY], ctrl: [0.48, shY - 0.22], end: [0.28, shY - 0.44] },
      legL: { root: [-0.08, 0.02], ctrl: [0.24, -0.06], end: [0.50, -0.18] },
      legR: { root: [0.12, 0.02], ctrl: [0.42, -0.02], end: [0.74, -0.18] },
    });
  },

  getup: (shY, bodyH = 1.0, frame = 0, seed = '', elapsed = 18) => {
    const k = ease.inOutCubic(clamp(elapsed / 18, 0, 1));
    return makePose(shY, {
      bodyOffset: [0, lerp(-0.34, 0, k)],
      bodyTilt: lerp(-0.22, -0.04, k),
      squash: lerp(0.95, 1.02, k),
      headTilt: lerp(-0.08, 0.04, k),
      armL: {
        root: [-0.38, shY],
        ctrl: [lerp(-0.32, -0.56, k), lerp(shY - 0.34, shY - 0.24, k)],
        end: [lerp(-0.18, -0.46, k), lerp(shY - 0.62, shY - 0.56, k)],
      },
      armR: {
        root: [0.38, shY],
        ctrl: [lerp(0.54, 0.60, k), lerp(shY - 0.24, shY - 0.16, k)],
        end: [lerp(0.42, 0.48, k), lerp(shY - 0.44, shY - 0.38, k)],
      },
      legL: {
        root: [-0.16, 0.02],
        ctrl: [lerp(-0.34, -0.22, k), lerp(-0.34, -0.48, k)],
        end: [lerp(-0.44, -0.22, k), lerp(-0.66, -1.0, k)],
      },
      legR: {
        root: [0.16, 0.02],
        ctrl: [lerp(0.40, 0.24, k), lerp(-0.08, -0.48, k)],
        end: [lerp(0.30, 0.24, k), lerp(-0.66, -1.0, k)],
      },
    });
  },

  broomride: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 1.3);
    const bob = Math.sin(p) * 0.06;
    const wob = Math.sin(p * 0.75) * 0.06;
    return makePose(shY, {
      bodyOffset: [0, 0.06 + bob],
      bodyTilt: -0.08 + wob,
      headTilt: 0.05 - wob * 0.6,
      armL: { root: [-0.38, shY], ctrl: [-0.58, shY - 0.14], end: [-0.36, shY - 0.36] },
      armR: { root: [0.38, shY], ctrl: [0.54, shY - 0.24], end: [0.24, -0.08] },
      legL: { root: [-0.14, 0.02], ctrl: [-0.32, -0.18], end: [-0.26, -0.58 + Math.sin(p) * 0.04] },
      legR: { root: [0.14, 0.02], ctrl: [0.34, -0.14], end: [0.28, -0.54 - Math.sin(p) * 0.04] },
    });
  },

  fistbump: (shY) => makePose(shY, {
    bodyTilt: -0.06,
    headTilt: 0.03,
    armL: { root: [-0.38, shY], ctrl: [-0.52, shY - 0.30], end: [-0.42, shY - 0.66] },
    armR: { root: [0.38, shY], ctrl: [0.68, shY - 0.02], end: [0.92, shY + 0.04] },
  }),

  handonhead: (shY, bodyH = 1.0) => makePose(shY, {
    bodyTilt: 0.04,
    headTilt: -0.04,
    armL: { root: [-0.38, shY], ctrl: [-0.74, shY + 0.42], end: [-1.24, bodyH + 0.56] },
    armR: { root: [0.38, shY], ctrl: [0.52, shY - 0.32], end: [0.46, shY - 0.70] },
  }),

  onehandslash: (shY, bodyH = 1.0, frame = 0, seed = '', elapsed = 16) => {
    const uWind = ease.inOutSine(clamp(elapsed / 5, 0, 1));
    const uSlash = ease.outExpo(clamp((elapsed - 5) / 7, 0, 1));
    const rx = elapsed < 5
      ? lerp(0.22, 0.44, uWind)
      : lerp(0.44, 0.84, uSlash);
    const ry = elapsed < 5
      ? lerp(shY - 0.16, shY + 0.46, uWind)
      : lerp(shY + 0.46, shY - 0.10, uSlash);
    const rcx = elapsed < 5
      ? lerp(0.46, 0.66, uWind)
      : lerp(0.66, 0.64, uSlash);
    const rcy = elapsed < 5
      ? lerp(shY - 0.36, shY + 0.12, uWind)
      : lerp(shY + 0.12, shY - 0.04, uSlash);
    return makePose(shY, {
      bodyOffset: [elapsed < 5 ? lerp(0, -0.04, uWind) : lerp(-0.04, 0.05, uSlash), -0.02],
      bodyTilt: elapsed < 5 ? lerp(-0.03, 0.10, uWind) : lerp(0.10, -0.18, uSlash),
      squash: elapsed < 5 ? lerp(1.0, 1.04, uWind) : lerp(1.04, 0.94, uSlash),
      headTilt: elapsed < 5 ? lerp(-0.07, 0.04, uWind) : lerp(0.04, -0.04, uSlash),
      armL: { root: [-0.38, shY], ctrl: [-0.50, shY - 0.24], end: [-0.30, shY - 0.06] },
      armR: { root: [0.38, shY], ctrl: [rcx, rcy], end: [rx, ry] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.26, -0.46], end: [-0.28, -0.98] },
      legR: { root: [0.16, 0.02], ctrl: [0.28, -0.46], end: [0.30, -0.98] },
    });
  },

  scrub: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 3.2);
    const s = Math.sin(p);
    const c = Math.cos(p);
    return makePose(shY, {
      bodyOffset: [s * 0.03, -0.44],
      bodyTilt: -0.26 + s * 0.06,
      squash: 0.98 + c * 0.02,
      headTilt: -0.10 + Math.sin(p * 2) * 0.03,
      armL: { root: [-0.38, shY], ctrl: [-0.48, shY - 0.30], end: [-0.22, -0.42] },
      armR: { root: [0.38, shY], ctrl: [0.64 + s * 0.12, shY - 0.12 + c * 0.06], end: [0.74 + s * 0.22, shY - 0.42 + c * 0.08] },
      legL: { root: [-0.14, 0.02], ctrl: [-0.04, -0.54], end: [-0.46, -0.56] },
      legR: { root: [0.14, 0.02], ctrl: [0.24, -0.54], end: [-0.14, -0.56] },
    });
  },

  castspell: (shY, bodyH = 1.0, frame = 0, seed = '') => {
    const p = cyclePhase(frame, seed, 2.4);
    const pulse = Math.sin(p) * 0.025;
    return makePose(shY, {
      bodyOffset: [0, -0.04],
      bodyTilt: -0.08,
      squash: 0.97,
      headTilt: 0.04,
      armL: { root: [-0.38, shY], ctrl: [-0.52, shY - 0.16], end: [-0.58, shY + 0.20 + pulse] },
      armR: { root: [0.38, shY], ctrl: [0.52, shY - 0.16], end: [0.58, shY + 0.20 - pulse] },
      legL: { root: [-0.16, 0.02], ctrl: [-0.26, -0.44], end: [-0.28, -0.96] },
      legR: { root: [0.16, 0.02], ctrl: [0.26, -0.44], end: [0.28, -0.96] },
    });
  },
};

export const POSE_NAMES = Object.keys(BUILDERS);

export function getPose(name, bodyH = 1.0, frame = 0, seed = '', elapsed = 18) {
  const shY = bodyH * 0.72;
  const key = normPoseName(name);
  const fn = BUILDERS[key] || BUILDERS.stand;
  return fn(shY, bodyH, frame, seed, elapsed);
}

function lerpVec2(a, b, k) {
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
}

function lerpLimb(a, b, k) {
  return {
    root: lerpVec2(a.root, b.root, k),
    ctrl: lerpVec2(a.ctrl, b.ctrl, k),
    end: lerpVec2(a.end, b.end, k),
  };
}

export function interpolatePose(a, b, k) {
  return {
    bodyOffset: lerpVec2(a.bodyOffset, b.bodyOffset, k),
    bodyTilt: lerp(a.bodyTilt, b.bodyTilt, k),
    squash: lerp(a.squash, b.squash, k),
    headOffset: lerpVec2(a.headOffset, b.headOffset, k),
    headTilt: lerp(a.headTilt, b.headTilt, k),
    armL: lerpLimb(a.armL, b.armL, k),
    armR: lerpLimb(a.armR, b.armR, k),
    legL: lerpLimb(a.legL, b.legL, k),
    legR: lerpLimb(a.legR, b.legR, k),
  };
}

export function evaluatePoseSchedule(schedule, frame, bodyH = 1.0, seed = '') {
  if (!schedule || schedule.length === 0) {
    return { pose: getPose('stand', bodyH, frame, seed), activeName: 'stand' };
  }

  let idx = 0;
  for (let i = 0; i < schedule.length; i++) {
    if (schedule[i].at <= frame) idx = i;
    else break;
  }

  const curr = schedule[idx];
  const elapsed = Math.max(0, frame - curr.at);
  const currPose = getPose(curr.name, bodyH, frame, seed, elapsed);
  if (idx === 0) {
    return { pose: currPose, activeName: curr.name };
  }

  if (elapsed >= POSE_TRANSITION_FRAMES) {
    return { pose: currPose, activeName: curr.name };
  }

  const prev = schedule[idx - 1];
  const prevElapsed = Math.max(0, frame - prev.at);
  const prevPose = getPose(prev.name, bodyH, frame, seed, prevElapsed);
  const k = ease.outBack(clamp(elapsed / POSE_TRANSITION_FRAMES, 0, 1));
  return {
    pose: interpolatePose(prevPose, currPose, k),
    activeName: curr.name,
  };
}

export function createIdleSampler(id) {
  const r = rng(`idle:${id}`);
  const phaseBreath = r() * Math.PI * 2;
  const phaseShift = r() * Math.PI * 2;
  const phaseBob = r() * Math.PI * 2;

  return function sampleIdle(frame, H, worldPerPx, amplitude = 1.0) {
    const t = frame / 30;
    const breathSquash = 1 + amplitude * 0.015 * Math.sin(2 * Math.PI * 0.4 * t + phaseBreath);
    const weightShiftX = amplitude * 0.01 * H * Math.sin(2 * Math.PI * 0.23 * t + phaseShift);
    const headBobY = amplitude * Math.min(0.012 * H, worldPerPx) * Math.sin(2 * Math.PI * 0.4 * t + phaseBob);
    return { breathSquash, weightShiftX, headBobY };
  };
}

export function impactSquashAt(impacts, frame) {
  let factor = 1.0;
  for (let i = 0; i < impacts.length; i++) {
    const d = frame - impacts[i];
    if (d === 0 || d === 1) factor *= 0.8;
    else if (d === 2) factor *= 1.08;
  }
  return factor;
}

export function leapHeadScaleAt(leaps, frame) {
  let scale = 1.0;
  for (let i = 0; i < leaps.length; i++) {
    const d = frame - leaps[i];
    if (d === 0) scale = Math.max(scale, 1.42);
    else if (d === 1) scale = Math.max(scale, 1.6);
    else if (d === 2) scale = Math.max(scale, 1.38);
  }
  return scale;
}
