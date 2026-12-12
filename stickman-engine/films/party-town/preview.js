// Preview harness for one set: each frame i renders views[i] (a still, or a moment of an animation).
// Usage in films/pt-prev-<name>/scene.js:
//   import { previewFilm } from '../party-town/preview.js';
//   previewFilm(() => buildLake(), [{ cam: [[x,y,z],[lx,ly,lz]], fov: 44, t: 0, act(set, t) {...} }, ...]);
// Render: node tools/capture.mjs --film pt-prev-<name> --page sketch.html --out out/pt-prev-<name>   (frames in out/.../frames/f*.png)
import { THREE, W_, H } from './lib.js';
export function previewFilm(build, views) {
  async function init() {
    await document.fonts.load('900 64px "Segoe UI Black"');
    const out = document.getElementById('c'); const ctx = out.getContext('2d');
    const glc = document.createElement('canvas'); glc.width = W_; glc.height = H;
    const glr = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
    glr.setSize(W_, H, false); glr.toneMapping = THREE.ACESFilmicToneMapping; glr.toneMappingExposure = 1.2; glr.outputColorSpace = THREE.SRGBColorSpace;
    glr.shadowMap.enabled = true; glr.shadowMap.type = THREE.PCFSoftShadowMap;
    const camera = new THREE.PerspectiveCamera(44, W_ / H, 0.1, 300);
    const set = build();
    window.__film.frameCount = views.length;
    window.__film.renderFrame = (i) => {
      const v = views[i]; v.act?.(set, v.t ?? 0);
      camera.fov = v.fov ?? 44; camera.position.set(...v.cam[0]); camera.lookAt(...v.cam[1]); camera.updateProjectionMatrix();
      glr.render(set.scene, camera);
      ctx.drawImage(glc, 0, 0);
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(228,228,228)'; ctx.fillRect(0, 0, W_, H); ctx.restore(); // same grade as the film
      ctx.fillStyle = '#000a'; ctx.fillRect(0, 0, W_, 70); ctx.fillStyle = '#fff'; ctx.font = '900 40px "Segoe UI Black"'; ctx.fillText(`view ${i}: ${v.label || ''}`, 20, 50);
    };
  }
  window.__film = { fps: 30, width: W_, height: H, frameCount: 0, renderFrame() {}, ready: null };
  window.__film.ready = init();
}
