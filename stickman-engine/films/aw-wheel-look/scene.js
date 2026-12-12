// Look test: the wheel over a kid (2 angles), mid-click flash, Mahoraga full body backlit at sunset with the kid in front.
import { THREE, W_, H, FPS, avatar, gradientBg, smallSet } from '../party-town/lib.js';
import { makeWheel, makeMahoraga } from '../aw-wheel/models.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const day = smallSet(gradientBg('#7FC4F0', '#D8EEFA'), '#8C8F96');
const kid = avatar({ shirt: '#F2F2F2', pants: '#2A3446', shoe: '#222', stripe: '#E1335D' }); day.add(kid.root);
const wheel = makeWheel(0.9); wheel.position.set(0, 6.0, 0); day.add(wheel);
const dusk = smallSet(gradientBg('#2A1438', '#F08A5D'), '#5A4A52', { hemi: 0.7, keyI: 1.6 });
const back = new THREE.PointLight('#FFC27A', 400, 80, 1.4); back.position.set(0, 18, -30); dusk.add(back);
const kid2 = avatar({ shirt: '#F2F2F2', pants: '#2A3446', shoe: '#222', stripe: '#E1335D' }); dusk.add(kid2.root); kid2.root.position.set(0, 0, 6);
const w2 = makeWheel(0.9); w2.position.set(0, 6.0, 6); dusk.add(w2);
const mh = makeMahoraga(); mh.root.scale.setScalar(5); mh.root.position.set(0, 0, -12); dusk.add(mh.root);

const STILLS = [
  { s: day, cam: [[0, 6.2, 9], [0, 5.4, 0]], fov: 40, clicks: 0, flash: 0 },
  { s: day, cam: [[3.5, 4.2, 7], [0, 5.6, 0]], fov: 44, clicks: 0.5, flash: 1 },
  { s: dusk, cam: [[0, 5, 40], [0, 18, -8]], fov: 58, clicks: 1, flash: 0.6, mclick: 0.3 },
  { s: dusk, cam: [[4, 2, 16], [0, 26, -12]], fov: 60, clicks: 2, flash: 0, mclick: 1 },
];
let glr, composer, camera, rp;
function renderFrame(i) {
  const st = STILLS[Math.min(i, STILLS.length - 1)];
  kid.setFace(st.flash > 0.5 ? 'shock' : 'smile'); wheel.set(st.clicks, st.flash); w2.set(st.clicks, st.flash); mh.wheel.set(st.mclick || 0, 0.25);
  camera.fov = st.fov; camera.position.set(...st.cam[0]); camera.lookAt(...st.cam[1]); camera.updateProjectionMatrix();
  rp.scene = st.s; composer.render(); document.getElementById('c').getContext('2d').drawImage(glr.domElement, 0, 0);
}
async function init() {
  const glc = document.createElement('canvas'); glc.width = W_; glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false); glr.toneMapping = THREE.ACESFilmicToneMapping; glr.toneMappingExposure = 1.1; glr.outputColorSpace = THREE.SRGBColorSpace;
  camera = new THREE.PerspectiveCamera(40, W_ / H, 0.1, 400);
  composer = new EffectComposer(glr); composer.setSize(W_, H);
  rp = new RenderPass(day, camera); composer.addPass(rp);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W_, H), 0.6, 0.35, 1.3));
  composer.addPass(new OutputPass());
  window.__film.frameCount = STILLS.length; window.__film.renderFrame = renderFrame;
}
window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
