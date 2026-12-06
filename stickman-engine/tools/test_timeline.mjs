import assert from 'node:assert/strict';
import { validateFilm, buildTimeline } from '../src/core/timeline.js';

function makeShot(id, t0, t1) {
  return {
    id,
    t0,
    t1,
    set: 'placeholder',
    light: 'exterior-sunny',
    camera: { move: 'static', mm: 35, to: { pos: [0, 1.5, 5], target: [0, 1, 0] } },
  };
}

function makeFilm(shots, fps = 30) {
  return {
    slug: 'test', fps, width: 1080, height: 1920,
    cast: {},
    shots,
  };
}

// 1. Valid 3-shot film passes
const validFilm = makeFilm([
  makeShot('s1', 0, 1),
  makeShot('s2', 1, 2.5),
  makeShot('s3', 2.5, 4),
]);
validateFilm(validFilm);
const tl = buildTimeline(validFilm);
assert.equal(tl.frameCount, 120);

// 2. Film with a 1 s gap fails with a gap message
const gapFilm = makeFilm([
  makeShot('s1', 0, 1),
  makeShot('s2', 2, 3),
]);
assert.throws(
  () => validateFilm(gapFilm),
  (err) => err instanceof Error && /gap/i.test(err.message)
);

// 3. A 0.01 s shot fails (less than 1 frame at 30 fps)
const shortFilm = makeFilm([
  makeShot('s1', 0, 0.01),
]);
assert.throws(
  () => validateFilm(shortFilm),
  (err) => err instanceof Error && /1 frame/i.test(err.message)
);

// 4. at() on the valid film returns k in [0, 1) for its first, a middle and its last frame
for (const frameIdx of [0, Math.floor(tl.frameCount / 2), tl.frameCount - 1]) {
  const res = tl.at(frameIdx);
  assert.ok(res.a.k >= 0 && res.a.k < 1, `expected k in [0, 1) at frame ${frameIdx}, got ${res.a.k}`);
}

console.log('timeline tests: ok');
