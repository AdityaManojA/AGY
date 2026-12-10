import { validateContinuous } from '../camera/transitions.js';

export const TOP_KEYS = new Set([
  'slug', 'fps', 'width', 'height', 'audio', 'captions', 'cast', 'shots', 'look', 'cards',
]);

export const AUDIO_KEYS = new Set(['vo', 'mix']);

export const CAPTION_KEYS = new Set([
  'font', 'lineHeightPx', 'centerY', 'fill', 'stroke', 'strokePx', 'shadowPx', 'maxWordsPerCard',
]);

export const CAST_KEYS = new Set(['species', 'body', 'bodyH', 'color', 'hair', 'hat', 'extras', 'shiny']);

export const SHOT_KEYS = new Set([
  'id', 't0', 't1', 'set', 'setOpts', 'light', 'transitionIn',
  'camera', 'actors', 'props', 'fx', 'sfx',
]);

export const TRANSITION_TYPES = new Set([
  'open', 'cut', 'dissolve', 'wipeForeground', 'whip', 'continuous',
]);

export const TRANSITION_KEYS = new Set(['type', 'frames', 'dir', 'ease', 'opts']);

export const CAMERA_KEYS = new Set([
  'move', 'mm', 'arrive', 'to', 'drift',
  'revealFrom', 'snapAt', 'shake', 'follow', 'targetId', 'focus',
]);
export const ARRIVE_KEYS = new Set(['from', 'frames', 'ease']);
export const CAM_POSE_KEYS = new Set(['pos', 'target', 'mm', 'roll']);

export const ACTOR_KEYS = new Set([
  'id', 'at', 'offset', 'scale', 'poses', 'faces',
  'talk', 'impacts', 'leaps', 'holds', 'hatKnocks', 'travel', 'ride', 'shiny',
]);
export const RIDE_KEYS = new Set(['prop', 'seat']);
export const POSE_KEYS = new Set(['t', 'pose']);
export const FACE_KEYS = new Set(['t', 'expr', 'eyes', 'brows', 'mouth', 'extras']);
export const PROP_KEYS = new Set(['id', 'anim']);
export const PROP_ANIM_KEYS = new Set(['t', 'do', 'dur', 'n', 'to', 'at', 'from', 'area', 'radius', 'target', 'path', 'on', 'arc', 'centre', 'count', 'height', 'period', 'pos', 'spin', 'item']);
export const SFX_KEYS = new Set(['t', 'name', 'gain']);

export const DEFAULT_TRANSITION_FRAMES = {
  open: 0,
  cut: 0,
  continuous: 0,
  dissolve: 8,
  whip: 6,
  wipeForeground: 6,
};

function checkUnknownKeys(obj, allowed, scope, problems) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      problems.push(`[${scope}] unknown field "${key}"`);
    }
  }
}

export function validateFilm(film) {
  const problems = [];
  if (!film || typeof film !== 'object' || Array.isArray(film)) {
    throw new Error('film.json validation failed:\n- [root] film must be a JSON object');
  }

  checkUnknownKeys(film, TOP_KEYS, 'root', problems);

  if (typeof film.slug !== 'string' || !film.slug) {
    problems.push('[root] missing or invalid required field "slug"');
  }
  if (typeof film.fps !== 'number' || !Number.isFinite(film.fps) || film.fps <= 0) {
    problems.push('[root] missing or invalid required field "fps"');
  }
  if (typeof film.width !== 'number' || !Number.isFinite(film.width) || film.width <= 0) {
    problems.push('[root] missing or invalid required field "width"');
  }
  if (typeof film.height !== 'number' || !Number.isFinite(film.height) || film.height <= 0) {
    problems.push('[root] missing or invalid required field "height"');
  }

  if (film.audio !== undefined) {
    checkUnknownKeys(film.audio, AUDIO_KEYS, 'root.audio', problems);
  }
  if (film.captions !== undefined) {
    checkUnknownKeys(film.captions, CAPTION_KEYS, 'root.captions', problems);
  }
  if (film.cast !== undefined) {
    if (typeof film.cast !== 'object' || film.cast === null || Array.isArray(film.cast)) {
      problems.push('[root] field "cast" must be an object');
    } else {
      for (const [cid, def] of Object.entries(film.cast)) {
        checkUnknownKeys(def, CAST_KEYS, `cast.${cid}`, problems);
      }
    }
  }

  if (!Array.isArray(film.shots) || film.shots.length === 0) {
    problems.push('[root] missing or empty required array "shots"');
    throw new Error(`film.json validation failed:\n- ${problems.join('\n- ')}`);
  }

  const fps = typeof film.fps === 'number' && film.fps > 0 ? film.fps : 30;
  let prevShot = null;

  for (let idx = 0; idx < film.shots.length; idx++) {
    const s = film.shots[idx];
    const sid = s && typeof s.id === 'string' && s.id ? s.id : `shots[${idx}]`;

    if (!s || typeof s !== 'object' || Array.isArray(s)) {
      problems.push(`[${sid}] shot must be an object`);
      continue;
    }

    checkUnknownKeys(s, SHOT_KEYS, sid, problems);

    if (typeof s.id !== 'string' || !s.id) {
      problems.push(`[${sid}] missing required field "id"`);
    }
    const hasT0 = typeof s.t0 === 'number' && Number.isFinite(s.t0);
    const hasT1 = typeof s.t1 === 'number' && Number.isFinite(s.t1);
    if (!hasT0) {
      problems.push(`[${sid}] missing or invalid required field "t0"`);
    }
    if (!hasT1) {
      problems.push(`[${sid}] missing or invalid required field "t1"`);
    }
    if (hasT0 && hasT1) {
      const f0 = Math.round(s.t0 * fps);
      const f1 = Math.round(s.t1 * fps);
      if (f1 - f0 < 1) {
        problems.push(`[${sid}] shot must span at least 1 frame at ${fps} fps (f0=${f0}, f1=${f1})`);
      }
      if (idx === 0 && f0 !== 0) {
        problems.push(`[${sid}] first shot must start at frame 0 (got f0=${f0})`);
      }
    }
    if (typeof s.set !== 'string' || !s.set) {
      problems.push(`[${sid}] missing required field "set"`);
    }
    if (typeof s.light !== 'string' || !s.light) {
      problems.push(`[${sid}] missing required field "light"`);
    }
    if (!s.camera || typeof s.camera !== 'object') {
      problems.push(`[${sid}] missing required field "camera"`);
    } else {
      checkUnknownKeys(s.camera, CAMERA_KEYS, `${sid}.camera`, problems);
      if (s.camera.arrive !== undefined) {
        checkUnknownKeys(s.camera.arrive, ARRIVE_KEYS, `${sid}.camera.arrive`, problems);
        if (s.camera.arrive?.from !== undefined) {
          checkUnknownKeys(s.camera.arrive.from, CAM_POSE_KEYS, `${sid}.camera.arrive.from`, problems);
        }
      }
      if (s.camera.to !== undefined) {
        checkUnknownKeys(s.camera.to, CAM_POSE_KEYS, `${sid}.camera.to`, problems);
      }
    }

    if (prevShot && hasT0 && typeof prevShot.t1 === 'number' && Number.isFinite(prevShot.t1)) {
      const f0 = Math.round(s.t0 * fps);
      const prevF1 = Math.round(prevShot.t1 * fps);
      if (f0 < prevF1) {
        problems.push(`[${sid}] field "t0" (f0=${f0}) overlaps previous shot "${prevShot.id}" (f1=${prevF1})`);
      } else if (f0 > prevF1) {
        problems.push(`[${sid}] gap before shot (f0=${f0}) after previous shot "${prevShot.id}" (f1=${prevF1})`);
      }
    }

    if (s.transitionIn !== undefined) {
      checkUnknownKeys(s.transitionIn, TRANSITION_KEYS, `${sid}.transitionIn`, problems);
      const tType = s.transitionIn?.type;
      if (typeof tType !== 'string' || !TRANSITION_TYPES.has(tType)) {
        problems.push(`[${sid}] invalid field "transitionIn.type" (${String(tType)})`);
      } else {
        const n = s.transitionIn.frames ?? DEFAULT_TRANSITION_FRAMES[tType] ?? 0;
        if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) {
          problems.push(`[${sid}] invalid field "transitionIn.frames" (${String(n)})`);
        } else if (idx === 0 && n > 0) {
          problems.push(`[${sid}] field "transitionIn.frames" (${n}) cannot exceed 0 on the first shot`);
        } else if (prevShot && typeof prevShot.t0 === 'number' && typeof prevShot.t1 === 'number') {
          const prevFrames = Math.round(prevShot.t1 * fps) - Math.round(prevShot.t0 * fps);
          if (n > prevFrames) {
            problems.push(`[${sid}] field "transitionIn.frames" (${n}) is longer than outgoing shot "${prevShot.id}" (${prevFrames} frames)`);
          }
        }
        if (tType === 'continuous') {
          if (!prevShot) {
            problems.push(`[${sid}] field "transitionIn.type" (continuous) requires a previous shot`);
          } else {
            const check = validateContinuous(prevShot, s, { fps });
            if (!check.ok) {
              problems.push(check.message);
            }
          }
        }
      }
    }

    if (s.actors !== undefined) {
      if (!Array.isArray(s.actors)) {
        problems.push(`[${sid}] field "actors" must be an array`);
      } else {
        for (let ai = 0; ai < s.actors.length; ai++) {
          const a = s.actors[ai];
          checkUnknownKeys(a, ACTOR_KEYS, `${sid}.actors[${ai}]`, problems);
          if (!a || typeof a.id !== 'string' || !a.id) {
            problems.push(`[${sid}] actors[${ai}] missing required field "id"`);
          }
          if (a?.ride !== undefined) {
            checkUnknownKeys(a.ride, RIDE_KEYS, `${sid}.actors[${ai}].ride`, problems);
          }
          if (Array.isArray(a?.poses)) {
            a.poses.forEach((p, pi) => checkUnknownKeys(p, POSE_KEYS, `${sid}.actors[${ai}].poses[${pi}]`, problems));
          }
          if (Array.isArray(a?.faces)) {
            a.faces.forEach((f, fi) => checkUnknownKeys(f, FACE_KEYS, `${sid}.actors[${ai}].faces[${fi}]`, problems));
          }
        }
      }
    }

    if (s.props !== undefined) {
      if (!Array.isArray(s.props)) {
        problems.push(`[${sid}] field "props" must be an array`);
      } else {
        s.props.forEach((p, pi) => {
          checkUnknownKeys(p, PROP_KEYS, `${sid}.props[${pi}]`, problems);
          if (Array.isArray(p?.anim)) {
            p.anim.forEach((an, ani) => checkUnknownKeys(an, PROP_ANIM_KEYS, `${sid}.props[${pi}].anim[${ani}]`, problems));
          }
        });
      }
    }

    if (s.fx !== undefined && !Array.isArray(s.fx)) {
      problems.push(`[${sid}] field "fx" must be an array`);
    }
    if (s.sfx !== undefined) {
      if (!Array.isArray(s.sfx)) {
        problems.push(`[${sid}] field "sfx" must be an array`);
      } else {
        s.sfx.forEach((x, xi) => checkUnknownKeys(x, SFX_KEYS, `${sid}.sfx[${xi}]`, problems));
      }
    }

    prevShot = s;
  }

  if (problems.length > 0) {
    throw new Error(`film.json validation failed (${problems.length} issue${problems.length > 1 ? 's' : ''}):\n- ${problems.join('\n- ')}`);
  }
}

export function buildTimeline(film) {
  validateFilm(film);

  const fps = film.fps;
  const shots = film.shots.map((shot) => {
    const f0 = Math.round(shot.t0 * fps);
    const f1 = Math.round(shot.t1 * fps);
    const tType = shot.transitionIn?.type || 'cut';
    const transFrames = shot.transitionIn?.frames ?? DEFAULT_TRANSITION_FRAMES[tType] ?? 0;
    return {
      ...shot,
      f0,
      f1,
      transitionType: tType,
      transitionFrames: transFrames,
      transitionOpts: shot.transitionIn?.opts || shot.transitionIn || {},
    };
  });

  const frameCount = shots[shots.length - 1].f1;

  function at(frameIndex) {
    const i = Math.max(0, Math.min(frameCount - 1, Math.round(frameIndex)));

    let idx = shots.length - 1;
    for (let s = 0; s < shots.length; s++) {
      if (i < shots[s].f1) {
        idx = s;
        break;
      }
    }

    const curr = shots[idx];
    const next = idx + 1 < shots.length ? shots[idx + 1] : null;
    const currDur = Math.max(1, curr.f1 - curr.f0);
    const currK = (i - curr.f0) / currDur;

    if (next && next.transitionFrames > 0) {
      const start = next.f0 - next.transitionFrames;
      if (i >= start && i < next.f0) {
        const nextDur = Math.max(1, next.f1 - next.f0);
        const nextK = (i - next.f0) / nextDur;
        const mix = (i - start + 1) / (next.transitionFrames + 1);
        return {
          a: { shot: curr, k: currK },
          b: { shot: next, k: nextK },
          mix,
          type: next.transitionType,
          opts: next.transitionOpts,
        };
      }
    }

    return {
      a: { shot: curr, k: currK },
      b: null,
      mix: 0,
      type: curr.transitionType,
      opts: curr.transitionOpts,
    };
  }

  return { frameCount, shots, at };
}
