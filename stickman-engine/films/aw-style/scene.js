// Style test for The Wheel redo: same cast, set and shots in 3 from-scratch styles (rows: classic, anime, chibi).
import { THREE, W_, H, FPS, gradientBg } from '../party-town/lib.js';
import { makeWheel } from '../aw-wheel/models.js';
import { makeChar, makeSpider, part } from './chars.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const STYLES = ['classic', 'anime', 'chibi'];
const HOUSE = ['#E8604C', '#F2B33D', '#3FA7A3', '#5B7FD6', '#E07A9B', '#7BB661', '#F08A4B', '#4FB3D9'];

function buildSet(style) {
  const s = new THREE.Scene(); s.background = gradientBg('#2E1A4A', '#F7A26B');
  s.fog = new THREE.Fog('#E9937A', 60, 170);
  s.add(new THREE.HemisphereLight('#FFD9C0', '#4A3A5A', style === 'anime' ? 1.6 : 1.1));
  const key = new THREE.DirectionalLight('#FFC48A', style === 'anime' ? 2.6 : 3.0); key.position.set(-30, 28, -40); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05;
  Object.assign(key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 160 }); s.add(key);
  const fill = new THREE.DirectionalLight('#8FA8FF', 0.8); fill.position.set(20, 10, 30); s.add(fill);
  const B = (w, h, d, col, x, y, z, o) => { const m = part(style, new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.08), col, o); m.position.set(x, y, z); s.add(m); return m; };
  B(200, 0.4, 200, '#4A4550', 0, -0.2, 0, { noInk: true });
  for (const sx of [-1, 1]) B(6, 0.5, 200, '#B9AFA8', sx * 11, 0, 0, { noInk: true });
  for (let i = -8; i < 8; i++) B(0.4, 0.05, 3, '#F2E6C8', 0, 0.02, i * 7, { noInk: true });
  const win = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFE2A8').multiplyScalar(1.6), toneMapped: false });
  let k = 0;
  for (const sx of [-1, 1]) for (let z = -90; z < 40; z += 9.5) {
    const h = 10 + ((k * 37) % 7), col = HOUSE[k++ % HOUSE.length], x = sx * 19;
    B(9, h, 9, col, x, h / 2, z);
    B(10, 0.8, 10, '#3B3340', x, h + 0.3, z);
    for (const wy of [h * 0.45, h * 0.75]) for (const wz of [-2.2, 2.2]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.9), (k + wz + wy) % 3 < 1.2 ? win : new THREE.MeshStandardMaterial({ color: '#2B3550', roughness: 0.2 })); w.position.set(x - sx * 4.52, wy, z + wz); w.rotation.y = -sx * Math.PI / 2; s.add(w); }
    const aw = B(1.6, 0.3, 6, ['#F4F1EA', '#C8323A', '#2F5FA8'][k % 3], x - sx * 5.2, 3.2, z); aw.rotation.z = sx * 0.35;
  }
  const cast = {
    hero: makeChar(style, { shirt: '#F4F4F4', pants: '#26324A', stripe: '#D8343E' }),
    sis: makeChar(style, { shirt: '#F49AB8', pants: '#5A3F7A', hair: '#3A2418', girl: true }),
    spider: makeSpider(style),
  };
  s.add(cast.hero.root, cast.sis.root, cast.spider);
  cast.wheel = makeWheel(style === 'chibi' ? 1.05 : 0.9); s.add(cast.wheel);
  return { s, ...cast };
}

const SETS = {};
// three shots per style: protect two-shot, low-angle face-off, angry close-up
const SHOTS = [
  (c) => { // two-shot: sister hides behind him, spider looms down the street
    c.hero.root.position.set(-0.7, 0, 0); c.hero.root.rotation.y = -0.1; c.hero.pose({ armL: [-0.25, -0.75], armR: [0.1, 0.1], head: [0, -0.15] }); c.hero.setFace('angry');
    c.sis.root.position.set(1.5, 0, -0.9); c.sis.root.scale.setScalar(0.72); c.sis.root.rotation.y = -0.35; c.sis.pose({ armL: [-1.0, 0.3], armR: [-1.2, -0.2], head: [0.1, 0.2] }); c.sis.setFace('shock');
    c.spider.position.set(-6, 0, -42); c.spider.rotation.y = 0.15;
    const top = c.hero.root.userData.top; c.wheel.position.set(-0.7, top + 0.8, 0); c.wheel.set(0, 0);
    return [[1.0, top * 0.66, 12.5], [0.3, top * 0.56, 0], 40];
  },
  (c) => { // face-off: hero tiny under the spider, low angle
    c.sis.root.position.set(0, -50, 0);
    c.hero.root.position.set(0, 0, 0); c.hero.root.rotation.y = Math.PI; c.hero.pose({ armL: [-0.2, -0.5], armR: [-0.2, 0.5], legL: [0, -0.15], legR: [0, 0.15] });
    c.spider.position.set(0, 0, -14); c.spider.rotation.y = 0;
    const top = c.hero.root.userData.top; c.wheel.position.set(0, top + 0.8, 0); c.wheel.set(1, 0.6);
    return [[2.2, 1.3, 7.5], [-0.6, 8.5, -12], 60];
  },
  (c) => { // close-up shout, wheel clicking
    c.hero.root.position.set(0, 0, 0); c.hero.root.rotation.y = 0; c.hero.pose({ head: [-0.08, 0] }); c.hero.setFace('shout');
    c.spider.position.set(8, 0, -36);
    const { top, face, camD } = c.hero.root.userData; c.wheel.position.set(0, top + 0.8, 0); c.wheel.set(1.5, 1);
    return [[0.5, face + 0.35, camD], [0, face + 0.45, 0], 40];
  },
];
let glr, composer, camera, rp;
function renderFrame(i) {
  const st = STYLES[Math.floor(i / 3) % 3], c = SETS[st];
  const [pos, look, fov] = SHOTS[i % 3](c);
  camera.fov = fov; camera.position.set(...pos); camera.lookAt(...look); camera.updateProjectionMatrix();
  rp.scene = c.s; composer.render(); document.getElementById('c').getContext('2d').drawImage(glr.domElement, 0, 0);
}
async function init() {
  const glc = document.createElement('canvas'); glc.width = W_; glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false); glr.toneMapping = THREE.ACESFilmicToneMapping; glr.toneMappingExposure = 1.05; glr.outputColorSpace = THREE.SRGBColorSpace;
  glr.shadowMap.enabled = true; glr.shadowMap.type = THREE.PCFSoftShadowMap;
  const env = new THREE.PMREMGenerator(glr).fromScene(new RoomEnvironment(), 0.04).texture;
  for (const st of STYLES) { SETS[st] = buildSet(st); SETS[st].s.environment = env; SETS[st].s.environmentIntensity = 0.35; }
  camera = new THREE.PerspectiveCamera(40, W_ / H, 0.1, 400);
  composer = new EffectComposer(glr); composer.setSize(W_, H);
  rp = new RenderPass(SETS.classic.s, camera); composer.addPass(rp);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W_, H), 0.45, 0.35, 1.2));
  composer.addPass(new OutputPass());
  window.__film.frameCount = 9; window.__film.renderFrame = renderFrame;
}
window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
