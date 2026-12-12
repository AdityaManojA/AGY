// Look test for Gojo v2 + the Blue / Red / Purple orbs: 6 stills.
import { THREE, W_, H, FPS, gradientBg, rbox } from '../party-town/lib.js';
import { makeGojo, makeOrb } from '../aw-purple/gojo2.js';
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
const blue = makeOrb('blue'), red = makeOrb('red'), purple = makeOrb('purple'); scene.add(blue, red, purple);
const HEAD = 4.62 * 1.15;

const STILLS = [
  { mode: 'fold', face: 'smirk', cam: [[1.4, HEAD + 0.2, 6], [0, HEAD, 0]], fov: 32 },
  { mode: 'shades', face: 'smirk', cam: [[0, HEAD, 5.2], [0, HEAD - 0.05, 0]], fov: 30, drop: 0 },
  { mode: 'shades', face: 'smirk', cam: [[0, HEAD, 4.6], [0, HEAD - 0.05, 0]], fov: 30, drop: 1, glow: 1 },
  { mode: 'eyes', face: 'flat', cam: [[0, HEAD + 0.05, 4.2], [0, HEAD + 0.03, 0]], fov: 28, glow: 1, glint: 0.8, t: 1 },
  { mode: 'eyes', face: 'smirk', cam: [[0, 5.5, 14], [0, 4.2, 0]], fov: 40, glow: 1, orbs: 'br' },
  { mode: 'eyes', face: 'grin', cam: [[2, 5.5, 13], [0, 4.5, 0]], fov: 42, glow: 1, orbs: 'p' },
];
let glr, composer, camera;
function renderFrame(i) {
  const s = STILLS[Math.min(i, STILLS.length - 1)];
  g.mode(s.mode, { glow: s.glow ?? 1, glint: s.glint || 0, t: s.t || 0, shadesDrop: s.drop || 0 }); g.setFace(s.face);
  g.armL.rotation.set(0, 0, 0.06); g.armR.rotation.set(0, 0, -0.06);
  blue.set(0, 0); red.set(0, 0); purple.set(0, 0);
  if (s.orbs === 'br') { g.armL.rotation.set(-1.4, 0, -0.5); g.armR.rotation.set(-1.4, 0, 0.5); blue.position.set(2.2, 4.0, 2.8); red.position.set(-2.2, 4.0, 2.8); blue.set(0.7, 1.3); red.set(0.7, 1.3); }
  if (s.orbs === 'p') { g.armR.rotation.set(-1.55, 0, 0.1); purple.position.set(-1.6, 4.6, 4.2); purple.set(1.6, 2.1); }
  camera.fov = s.fov; camera.position.set(...s.cam[0]); camera.lookAt(...s.cam[1]); camera.updateProjectionMatrix();
  composer.render(); document.getElementById('c').getContext('2d').drawImage(glr.domElement, 0, 0);
}
async function init() {
  const glc = document.createElement('canvas'); glc.width = W_; glc.height = H;
  glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  glr.setSize(W_, H, false); glr.toneMapping = THREE.ACESFilmicToneMapping; glr.toneMappingExposure = 1.1; glr.outputColorSpace = THREE.SRGBColorSpace;
  camera = new THREE.PerspectiveCamera(40, W_ / H, 0.1, 400);
  composer = new EffectComposer(glr); composer.setSize(W_, H);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W_, H), 0.7, 0.35, 1.35));
  composer.addPass(new OutputPass());
  window.__film.frameCount = STILLS.length; window.__film.renderFrame = renderFrame;
}
window.__film = { fps: FPS, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
window.__film.ready = init();
