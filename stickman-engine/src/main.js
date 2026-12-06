import * as THREE from 'three';
import { rng } from './core/time.js';
import { buildTimeline } from './core/timeline.js';
import { createRenderer } from './core/renderer.js';
import { buildSet } from './sets/index.js';
import { applyPreset } from './light/presets.js';
import { createCharacter } from './characters/Character.js';
import { evalCamera, applyCamera, subframes } from './camera/rig.js';
import { createCaptions } from './captions.js';

const params = new URLSearchParams(window.location.search);
const slug = params.get('film');
const frameParam = params.get('frame');
const debugMode = params.get('debug') === '1';

const canvas = document.getElementById('c');
const debugEl = document.getElementById('debug-overlay');
if (debugMode && debugEl) {
  debugEl.style.display = 'block';
}

async function fetchJson(url, optional = false) {
  const res = await fetch(url);
  if (!res.ok) {
    if (optional && res.status === 404) return null;
    throw new Error(`Failed to load ${url}: HTTP ${res.status}`);
  }
  return res.json();
}

const filmApi = {
  ready: null,
  slug: slug || '',
  fps: 30,
  width: 1080,
  height: 1920,
  frameCount: 0,
  renderFrame() {},
  info() {
    return { shotIds: [], transition: null, captionText: '' };
  },
};

window.__film = filmApi;

async function init() {
  if (!slug) {
    throw new Error('Missing required query parameter: ?film=<slug>');
  }

  const base = `./films/${encodeURIComponent(slug)}`;
  const [film, wordsData] = await Promise.all([
    fetchJson(`${base}/film.json`),
    fetchJson(`${base}/words.json`, true),
  ]);

  const timeline = buildTimeline(film);
  const R = createRenderer(canvas);
  const camera = new THREE.PerspectiveCamera(
    (2 * Math.atan(18 / 35) * 180) / Math.PI,
    film.width / film.height,
    0.05,
    500
  );

  const setCache = new Map();
  function getSetEntry(shot) {
    const optsJson = JSON.stringify(shot.setOpts || {});
    const key = `${shot.set}|${optsJson}`;
    let entry = setCache.get(key);
    if (!entry) {
      const scene = new THREE.Scene();
      const lightPreset = applyPreset(scene, shot.light, {});
      const set = buildSet(shot.set, shot.setOpts || {}, {
        rng: rng(`set:${shot.set}:${optsJson}`),
        lightPreset,
        THREE,
      });
      scene.add(set.group);
      entry = { scene, set, lightPreset, lightName: shot.light };
      setCache.set(key, entry);
    } else if (entry.lightName !== shot.light) {
      entry.lightPreset?.dispose?.();
      entry.lightPreset = applyPreset(entry.scene, shot.light, {});
      entry.lightName = shot.light;
    }
    return entry;
  }

  const castMap = new Map();
  for (const [id, def] of Object.entries(film.cast || {})) {
    castMap.set(id, createCharacter({ id, ...def }));
  }

  // Register per-shot character schedules once (Character.js stores global-frame schedules)
  for (const shot of timeline.shots) {
    for (const actorSpec of shot.actors || []) {
      const char = castMap.get(actorSpec.id);
      if (!char) continue;
      for (const p of actorSpec.poses || []) {
        char.setPose(p.pose, { at: shot.f0 + Math.round(p.t * film.fps) });
      }
      for (const tk of actorSpec.talk || []) {
        char.talk(shot.f0 + Math.round(tk.t0 * film.fps), shot.f0 + Math.round(tk.t1 * film.fps));
      }
      for (const im of actorSpec.impacts || []) {
        char.impact(shot.f0 + Math.round(im * film.fps));
      }
      for (const lp of actorSpec.leaps || []) {
        char.leap(shot.f0 + Math.round(lp * film.fps));
      }
      for (const hd of actorSpec.holds || []) {
        char.holdFrom(
          shot.f0 + Math.round(hd.t * film.fps),
          Math.round(hd.frames ?? hd.dur * film.fps)
        );
      }
    }
  }

  const captions = createCaptions(wordsData || { words: [] }, film.captions || {});

  function resolvePoseOrFace(list, tRel) {
    if (!Array.isArray(list) || list.length === 0) return null;
    let chosen = list[0];
    for (let j = 0; j < list.length; j++) {
      if (list[j].t <= tRel) chosen = list[j];
      else break;
    }
    return chosen;
  }

  function drawShot(target, shot, k, frameIndex) {
    const entry = getSetEntry(shot);
    const tSec = frameIndex / film.fps;
    entry.set.update(tSec, frameIndex);
    const tRelSet = (frameIndex - shot.f0) / film.fps;
    entry.set.applyProps?.(shot.props, tRelSet, film.fps);
    entry.lightPreset?.update?.(frameIndex, tRelSet);

    const camCtx = {
      fps: film.fps,
      frame: frameIndex,
      anchors: entry.set.anchors,
      props: entry.set.props,
    };
    const move = shot.camera?.move;
    const isSubframeMove = move === 'whip' || move === 'snapZoom';
    const camStates = isSubframeMove
      ? subframes(shot, frameIndex, 4, camCtx)
      : [evalCamera(shot, k, camCtx)];

    const activeActors = [];
    const tRel = (frameIndex - shot.f0) / film.fps;
    for (const actorSpec of shot.actors || []) {
      const char = castMap.get(actorSpec.id);
      if (!char) continue;
      const anchor = entry.set.anchors?.[actorSpec.at] || [0, 0, 0];
      const offset = actorSpec.offset || [0, 0, 0];
      const scale = typeof actorSpec.scale === 'number' ? actorSpec.scale : 1;
      char.group.position.set(
        anchor[0] + offset[0],
        anchor[1] + offset[1],
        anchor[2] + offset[2]
      );
      char.group.scale.setScalar(scale);

      const face = resolvePoseOrFace(actorSpec.faces, tRel);
      char.setFace(face || {});

      entry.scene.add(char.group);
      activeActors.push(char);
    }

    for (let si = 0; si < camStates.length; si++) {
      applyCamera(camera, camStates[si]);
      for (const char of activeActors) {
        char.update(frameIndex, camera, entry.lightPreset);
      }
      if (isSubframeMove) {
        R.renderSubframe(target, entry.scene, camera, 1 / camStates.length, si === 0);
      } else {
        R.renderShot(target, entry.scene, camera);
      }
    }

    for (const char of activeActors) {
      entry.scene.remove(char.group);
    }
    return entry.lightPreset;
  }

  function info(i) {
    const frameIndex = Math.max(0, Math.min(timeline.frameCount - 1, Math.round(i)));
    const s = timeline.at(frameIndex);
    return {
      shotIds: s.b ? [s.a.shot.id, s.b.shot.id] : [s.a.shot.id],
      transition: s.b ? { type: s.type, k: s.mix } : null,
      captionText: captions.textAt(frameIndex),
    };
  }

  function renderFrame(i) {
    const frameIndex = Math.max(0, Math.min(timeline.frameCount - 1, Math.round(i)));
    const s = timeline.at(frameIndex);
    const lightA = drawShot(R.targetA, s.a.shot, s.a.k, frameIndex);
    let postLight = lightA;
    if (s.b) {
      const lightB = drawShot(R.targetB, s.b.shot, s.b.k, frameIndex);
      R.blend(s.type, s.mix, s.opts);
      postLight = s.mix >= 0.5 ? lightB : lightA;
    } else {
      R.blend('cut', 0, s.opts);
    }

    R.finish(frameIndex, {
      bloom: postLight?.bloom ?? 0.3,
      grade: postLight?.grade,
    });
    captions.draw(R.renderer, frameIndex);

    if (debugMode && debugEl) {
      const inf = info(frameIndex);
      debugEl.textContent =
        `frame: ${frameIndex} / ${timeline.frameCount}\n` +
        `shots: ${inf.shotIds.join(' -> ')}\n` +
        `transition: ${inf.transition ? `${inf.transition.type} (${inf.transition.k.toFixed(2)})` : 'none'}\n` +
        `caption: ${inf.captionText || ''}`;
    }
  }

  // Pre-warm sets so textures/shaders are ready before resolving __film.ready
  for (const shot of timeline.shots) {
    getSetEntry(shot);
  }
  await document.fonts.ready;

  filmApi.slug = film.slug;
  filmApi.fps = film.fps;
  filmApi.width = film.width;
  filmApi.height = film.height;
  filmApi.frameCount = timeline.frameCount;
  filmApi.renderFrame = renderFrame;
  filmApi.info = info;

  if (frameParam !== null && frameParam !== '') {
    const parsed = parseInt(frameParam, 10);
    if (Number.isFinite(parsed)) {
      renderFrame(parsed);
    }
  }
}

filmApi.ready = init();
