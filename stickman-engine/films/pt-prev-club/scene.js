import { previewFilm } from '../party-town/preview.js';
import { buildClub, pinkSweater, CAMS, actTryoutsDoor, actDanceFloor, actLouder, actBouncerCU, actHeroCU } from '../party-town/sets/club.js';
const T0 = 50; // film time of each shot start (beat phase only)
const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const v = (cam, k, label, act, lt) => ({ cam: [lerp(cam[0], cam[1], k), lerp(cam[2], cam[3], k)], fov: cam[4], t: T0 + lt, label, act: (S, t) => act(S, t - T0, t) });
const home = T0 + 1.4, can = T0 + 0.9;
let sweater = null;
previewFilm(() => buildClub(), [
  v(CAMS.door, 0, 'door start', actTryoutsDoor, 0), v(CAMS.door, 0.5, 'door mid', actTryoutsDoor, 0.9), v(CAMS.door, 1, 'door end', actTryoutsDoor, 1.8),
  v(CAMS.floor, 0, 'floor start', actDanceFloor, 0), v(CAMS.floor, 0.3, 'floor flick', actDanceFloor, 0.45), v(CAMS.floor, 1, 'floor end', actDanceFloor, 2.4),
  v(CAMS.louderSpeaker, 0, 'speaker start', (S, lt, t) => actLouder(S, lt, t, home), 0), v(CAMS.louderSpeaker, 1, 'speaker end', (S, lt, t) => actLouder(S, lt, t, home), 1.1),
  v(CAMS.louderWide, 0, 'wide before home', (S, lt, t) => actLouder(S, lt, t, home), 1.2), v(CAMS.louderWide, 0.3, 'wide uncross', (S, lt, t) => actLouder(S, lt, t, home), 1.55),
  v(CAMS.louderWide, 0.6, 'wide walking', (S, lt, t) => actLouder(S, lt, t, home), 2.3), v(CAMS.louderWide, 1, 'wide end', (S, lt, t) => actLouder(S, lt, t, home), 3.4),
  v(CAMS.bouncerCU, 0, 'bouncer cu start', (S, lt, t) => actBouncerCU(S, lt, t, can), 0), v(CAMS.bouncerCU, 0.45, 'bouncer cu mid-move', (S, lt, t) => actBouncerCU(S, lt, t, can), 0.78), v(CAMS.bouncerCU, 1, 'bouncer cu point', (S, lt, t) => actBouncerCU(S, lt, t, can), 1.7),
  v(CAMS.heroCU, 0, 'hero cu start', actHeroCU, 0), v(CAMS.heroCU, 1, 'hero cu end', actHeroCU, 1.6),
  v(CAMS.louderWide, 0.85, 'wide bouncer exiting', (S, lt, t) => actLouder(S, lt, t, home), 2.7),
  v([[6, 6.5, 12], [6, 6.5, 12], [0, 4.5, -1.9], [0, 4.5, -1.9], 44], 0, 'pink sweater', (S, lt, t) => { if (!sweater) sweater = pinkSweater(S.bouncer); actBouncerCU(S, lt, t, can); }, 0),
  v([[-0.7, 6.2, 12], [-0.7, 6.2, 12], [-0.4, 5.0, -1.9], [-0.4, 5.0, -1.9], 44], 0, 'pink sweater pointing', (S, lt, t) => { if (!sweater) sweater = pinkSweater(S.bouncer); actBouncerCU(S, lt, t, can); }, 1.7),
]);
