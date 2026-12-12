// Look test for the Gojo hero: 4 stills (blindfold full body, blindfold close-up, eyes-out close-up, eyes-out medium).
import { THREE, W_, H, FPS, gradientBg, rbox } from '../party-town/lib.js';
import { makeGojo } from '../aw-blindfold/gojo.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const scene = new THREE.Scene();
scene.background = gradientBg('#05070F', '#16213F');
scene.add(new THREE.HemisphereLight('#7C93C8', '#0A0C14', 0.9));
const key = new THREE.DirectionalLight('#FFE4CC', 2.4); key.position.set(4, 9, 8); scene.add(key);
const rim = new THREE.DirectionalLight('#4FC3FF', 3.0); rim.position.set(-6, 6, -8); scene.add(rim);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#1A1E2A', roughness: 0.4, metalness: 0.2 }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
for (let i = -3; i <= 3; i++) { const p = rbox(1.2, 12, 1.2, '#232A3C'); p.position.set(i * 6, 6, -10); scene.add(p); }
const g = makeGojo(); scene.add(g.root);

const STILLS = [
  { mode: 'fold', face: 'smirk', cam: [[0, 6, 17], [0, 5.5, 0]], fov: 40 },
  { mode: 'fold', face: 'smirk', cam: [[1.2, 5.6, 5.6], [0, 5.5, 0]], fov: 32 },
  { mode: 'eyes', face: 'eyesSmirk', cam: [[0, 5.4, 4.6], [0, 5.35, 0]], fov: 30, glint: 1 },
  { mode: 'eyes', face: 'eyesFlat', cam: [[-2.5, 5.2, 10], [0, 4.6, 0]], fov: 38, glint: 0 },
];
let glr, composer, camera, rp;
function renderFrame(i) {
  const s = STILLS[Math.min(i, STILLS.length - 1)];
  g.mode(s.mode, 1, s.glint || 0); g.setFace(s.face);
  camera.fov = s.fov; camera.position.set(...s.cam[0]); camera.lookAt(...s.cam[1]); camera.updateProjectionMatrix();
  composer.render();
  document.getElementById('c').getContext('2d').drawImage(glr.domElement, 0, 0);
}
async function init() {
  const glc = document.createElement('canvas'); glc.width = W_; glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false); glr.toneMapping = THREE.ACESFilmicToneMapping; glr.toneMappingExposure = 1.1; glr.outputColorSpace = THREE.SRGBColorSpace;
  camera = new THREE.PerspectiveCamera(40, W_ / H, 0.1, 400);
  composer = new EffectComposer(glr); composer.setSize(W_, H);
  rp = new RenderPass(scene, camera); composer.addPass(rp);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W_, H), 0.55, 0.25, 1.02)); // threshold > 1: only the HDR eyes bloom
  composer.addPass(new OutputPass());
  window.__film.frameCount = STILLS.length; window.__film.renderFrame = renderFrame;
}
window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
