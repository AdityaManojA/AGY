import * as THREE from 'three';
import { rng } from './core/time.js';
import { buildTimeline } from './core/timeline.js';
import { createRenderer } from './core/renderer.js';
import { makeSkyEnv } from './light/env.js';
import { createCards } from './cards.js';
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
window.__measure = () => null;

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
  const R = createRenderer(canvas, film.look);
  const envTex = film.look?.env ? makeSkyEnv(R.renderer) : null;
  let focusA = null;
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
      if (envTex) {
        scene.environment = envTex;
        scene.environmentIntensity = film.look.env;
      }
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
      if (actorSpec.ride) {
        char.setPose('pilot', { at: shot.f0 });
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
      for (const hk of actorSpec.hatKnocks || []) {
        char.hatKnock({
          at: shot.f0 + Math.round(hk.t * film.fps),
          endFrame: shot.f1,
          dir: hk.dir || [1, 1, 0],
          stomp: Boolean(hk.stomp),
          fps: film.fps,
        });
      }
    }
  }

  const cards = createCards(film.cards || [], { fps: film.fps, width: film.width, height: film.height });
  const captions = createCaptions(wordsData || { words: [] }, film.captions || {});

  const _ridePos = new THREE.Vector3();
  const _rideQuat = new THREE.Quaternion();
  const _rideScale = new THREE.Vector3();

  function applyActorTransform(char, actorSpec, shot, entry, tRel) {
    const scale = typeof actorSpec.scale === 'number' ? actorSpec.scale : 1;
    if (actorSpec.ride) {
      const propObj = entry.set.props?.[actorSpec.ride.prop];
      const seatKey = actorSpec.ride.seat || 'pilot';
      const seatObj = propObj?.getObjectByName(`seat.${seatKey}`) || propObj?.getObjectByName(seatKey);
      if (!propObj || !seatObj) {
        throw new Error(`src/main.js: shot "${shot.id}" actor "${actorSpec.id}" ride target "${actorSpec.ride.prop}.${seatKey}" not found`);
      }
      propObj.updateWorldMatrix(true, true); // parents too: on a shot's first frame the zone group matrix is stale
      seatObj.matrixWorld.decompose(_ridePos, _rideQuat, _rideScale);
      char.group.position.copy(_ridePos);
      char.group.quaternion.copy(_rideQuat);
      char.group.scale.copy(_rideScale).multiplyScalar(scale);
      char.group.userData.riding = true;
    } else {
      const anchor = entry.set.anchors?.[actorSpec.at] || [0, 0, 0];
      const offset = actorSpec.offset || [0, 0, 0];
      // travel: [dx, dy, dz] covered linearly over the shot, so walks go somewhere
      const travel = actorSpec.travel || [0, 0, 0];
      const u = Math.min(1, Math.max(0, tRel / Math.max(1e-6, shot.t1 - shot.t0)));
      char.group.quaternion.identity();
      char.group.position.set(
        anchor[0] + offset[0] + travel[0] * u,
        anchor[1] + offset[1] + travel[1] * u,
        anchor[2] + offset[2] + travel[2] * u
      );
      char.group.scale.setScalar(scale);
      char.group.userData.riding = false;
    }
  }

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
      applyActorTransform(char, actorSpec, shot, entry, tRel);

      const face = resolvePoseOrFace(actorSpec.faces, tRel);
      char.setFace(face || {});
      char.setShiny?.(Boolean(actorSpec.shiny ?? film.cast?.[actorSpec.id]?.shiny));

      entry.scene.add(char.group);
      activeActors.push(char);
    }

    if (target === R.targetA) {
      const c0 = camStates[0];
      const d = c0.target ? Math.hypot(c0.target[0] - c0.pos[0], c0.target[1] - c0.pos[1], c0.target[2] - c0.pos[2]) : 3;
      focusA = { dist: shot.camera?.focus ?? d, near: camera.near, far: camera.far, valid: !isSubframeMove };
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
      focus: focusA,
    });
    cards.draw(R.renderer, frameIndex);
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

  function isEffectivelyVisible(obj) {
    let cur = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  }

  function isDescendantOf(obj, ancestor) {
    let cur = obj;
    while (cur) {
      if (cur === ancestor) return true;
      cur = cur.parent;
    }
    return false;
  }

  function projectToScreenPx(worldPos, cam) {
    const vCam = worldPos.clone().applyMatrix4(cam.matrixWorldInverse);
    const ndc = worldPos.clone().project(cam);
    return {
      x: (ndc.x * 0.5 + 0.5) * film.width,
      y: (-ndc.y * 0.5 + 0.5) * film.height,
      inFront: vCam.z < 0,
      camZ: vCam.z,
    };
  }

  function rayOccluded(raycaster, sceneChildren, targetWorldPos, cam, ignoreFn, tol = 0.01) {
    const dir = targetWorldPos.clone().sub(cam.position);
    const dist = dir.length();
    if (dist <= tol) return false;
    dir.divideScalar(dist);
    raycaster.set(cam.position, dir);
    raycaster.near = 0.01;
    raycaster.far = dist - tol;
    const hits = raycaster.intersectObjects(sceneChildren, true);
    for (let h = 0; h < hits.length; h++) {
      const hitObj = hits[h].object;
      if (!isEffectivelyVisible(hitObj)) continue;
      if (hitObj.isPoints || hitObj.isLine || hitObj.isLineSegments) continue;
      if (hitObj.material?.transparent && hitObj.material?.depthWrite === false) continue;
      if (ignoreFn(hitObj)) continue;
      if (hits[h].distance < dist - tol) return true;
    }
    return false;
  }

  function measureShot(shot, k, frameIndex) {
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
    applyCamera(camera, camStates[camStates.length - 1]);
    camera.updateMatrixWorld(true);

    const activeActors = [];
    const tRel = (frameIndex - shot.f0) / film.fps;
    for (const actorSpec of shot.actors || []) {
      const char = castMap.get(actorSpec.id);
      if (!char) continue;
      applyActorTransform(char, actorSpec, shot, entry, tRel);

      const face = resolvePoseOrFace(actorSpec.faces, tRel);
      char.setFace(face || {});
      char.setShiny?.(Boolean(actorSpec.shiny ?? film.cast?.[actorSpec.id]?.shiny));

      entry.scene.add(char.group);
      char.update(frameIndex, camera, entry.lightPreset);
      activeActors.push({
        id: actorSpec.id,
        def: film.cast?.[actorSpec.id] || {},
        char,
      });
    }

    entry.scene.updateMatrixWorld(true);
    const raycaster = new THREE.Raycaster();
    const W = film.width;
    const H = film.height;

    const texts = [];
    entry.scene.traverse((obj) => {
      if (!obj.isMesh || typeof obj.userData?.readable !== 'string') return;
      if (!isEffectivelyVisible(obj)) return;

      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      const bb = obj.geometry.boundingBox;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      let anyInFront = false;

      const corner = new THREE.Vector3();
      for (let cx = 0; cx < 2; cx++) {
        for (let cy = 0; cy < 2; cy++) {
          for (let cz = 0; cz < 2; cz++) {
            corner.set(
              cx ? bb.max.x : bb.min.x,
              cy ? bb.max.y : bb.min.y,
              cz ? bb.max.z : bb.min.z
            ).applyMatrix4(obj.matrixWorld);
            const p = projectToScreenPx(corner, camera);
            if (p.inFront) anyInFront = true;
            if (p.x < minX) minX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.x > maxX) maxX = p.x;
            if (p.y > maxY) maxY = p.y;
          }
        }
      }

      const bboxArea = Math.max(0, maxX - minX) * Math.max(0, maxY - minY);
      const ix0 = Math.max(0, minX);
      const iy0 = Math.max(0, minY);
      const ix1 = Math.min(W, maxX);
      const iy1 = Math.min(H, maxY);
      const interArea = Math.max(0, ix1 - ix0) * Math.max(0, iy1 - iy0);
      const insideFraction = anyInFront && bboxArea > 0 ? interArea / bboxArea : 0;
      const minMarginPx = Math.min(minX, W - maxX, minY, H - maxY);
      const captionOverlapPx = Math.max(0, Math.min(maxY, 1440) - Math.max(minY, 1250));

      const extents = [
        { axis: 0, len: bb.max.x - bb.min.x, min: bb.min.x, max: bb.max.x },
        { axis: 1, len: bb.max.y - bb.min.y, min: bb.min.y, max: bb.max.y },
        { axis: 2, len: bb.max.z - bb.min.z, min: bb.min.z, max: bb.max.z },
      ].sort((a, b) => b.len - a.len);
      const uAx = extents[0];
      const vAx = extents[1];
      const nAx = extents[2];
      const nMid = (nAx.min + nAx.max) * 0.5;

      const ignoreGroup = obj.parent && obj.parent !== entry.set.group ? obj.parent : null;
      const ignoreFn = (hitObj) =>
        hitObj === obj || (ignoreGroup !== null && isDescendantOf(hitObj, ignoreGroup));

      let occludedHits = 0;
      const sampleLocal = new THREE.Vector3();
      for (let col = 0; col < 5; col++) {
        const u = uAx.min + ((col + 0.5) / 5) * uAx.len;
        for (let row = 0; row < 3; row++) {
          const v = vAx.min + ((row + 0.5) / 3) * vAx.len;
          sampleLocal.setComponent(uAx.axis, u);
          sampleLocal.setComponent(vAx.axis, v);
          sampleLocal.setComponent(nAx.axis, nMid);
          const sampleWorld = sampleLocal.clone().applyMatrix4(obj.matrixWorld);
          if (rayOccluded(raycaster, entry.scene.children, sampleWorld, camera, ignoreFn, 0.01)) {
            occludedHits++;
          }
        }
      }

      texts.push({
        label: obj.userData.readable,
        bbox: {
          x0: minX,
          y0: minY,
          x1: maxX,
          y1: maxY,
          w: maxX - minX,
          h: maxY - minY,
        },
        insideFraction,
        minMarginPx,
        captionOverlapPx,
        occluded: occludedHits / 15,
      });
    });

    const faces = [];
    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    for (const actor of activeActors) {
      const rigGroup = actor.char.group.children.find((c) => c.isGroup);
      const isEmu = actor.def.species === 'emu';
      const headGroup = rigGroup ? rigGroup.children[isEmu ? 2 : 1] : null;
      const headWorldPos = new THREE.Vector3();
      if (headGroup) {
        headGroup.getWorldPosition(headWorldPos);
      } else {
        actor.char.group.getWorldPosition(headWorldPos);
      }

      const p = projectToScreenPx(headWorldPos, camera);
      const baseDiam = isEmu ? 0.16 : 0.50;
      const worldDiam =
        baseDiam *
        Math.max(1e-4, actor.char.group.scale.x) *
        (headGroup ? headGroup.scale.x : 1);
      const dist = Math.max(1e-4, Math.abs(p.camZ));
      const worldH = 2 * dist * Math.tan(fovRad * 0.5);
      const headDiameterPx = (worldDiam / worldH) * H;
      const insideFrame = p.inFront && p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H;
      const insideCaptionBand = p.inFront && p.y >= 1250 && p.y <= 1440;
      const occluded = rayOccluded(
        raycaster,
        entry.scene.children,
        headWorldPos,
        camera,
        (hitObj) => isDescendantOf(hitObj, actor.char.group),
        0.02
      );

      faces.push({
        id: actor.id,
        headCenter: { x: p.x, y: p.y },
        headDiameterPx,
        insideFrame,
        insideCaptionBand,
        occluded,
      });
    }

    let flock = null;
    if (entry.set.props?.flock) {
      const bodyMesh = entry.set.props.flock.children[0];
      if (bodyMesh && bodyMesh.isInstancedMesh) {
        const projScreenMatrix = new THREE.Matrix4().multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse
        );
        const frustum = new THREE.Frustum().setFromProjectionMatrix(projScreenMatrix);
        const m4 = new THREE.Matrix4();
        const pos = new THREE.Vector3();
        let inFrustum = 0;
        const count = bodyMesh.count;
        for (let bi = 0; bi < count; bi++) {
          bodyMesh.getMatrixAt(bi, m4);
          pos.setFromMatrixPosition(m4).applyMatrix4(bodyMesh.matrixWorld);
          if (frustum.containsPoint(pos)) inFrustum++;
        }

        let activeBeh = shot.setOpts?.flock?.behaviour || 'graze';
        for (const ps of shot.props || []) {
          if (ps.id === 'flock' && Array.isArray(ps.anim)) {
            for (const a of ps.anim) {
              if ((a.t ?? 0) <= tRelSet + 1e-6 && a.do) {
                activeBeh = a.do;
              }
            }
          }
        }
        const moving = ['walk', 'run', 'scatter', 'charge', 'fall'].includes(activeBeh);
        flock = {
          count,
          inFrustumFraction: count > 0 ? inFrustum / count : 0,
          moving,
        };
      }
    }

    for (const actor of activeActors) {
      entry.scene.remove(actor.char.group);
    }

    return {
      shotId: shot.id,
      texts,
      faces,
      flock,
    };
  }

  function measureFrame(i) {
    const frameIndex = Math.max(0, Math.min(timeline.frameCount - 1, Math.round(i)));
    renderFrame(frameIndex);
    const s = timeline.at(frameIndex);
    const out = measureShot(s.a.shot, s.a.k, frameIndex);
    return {
      frame: frameIndex,
      width: film.width,
      height: film.height,
      transition: s.b ? { type: s.type, k: s.mix } : null,
      ...out,
      incoming: s.b ? measureShot(s.b.shot, s.b.k, frameIndex) : null,
    };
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
  window.__measure = measureFrame;

  if (frameParam !== null && frameParam !== '') {
    const parsed = parseInt(frameParam, 10);
    if (Number.isFinite(parsed)) {
      renderFrame(parsed);
    }
  }
}

filmApi.ready = init();
