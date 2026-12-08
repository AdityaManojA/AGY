import * as THREE from 'three';

// Explainer overlay cards (film.cards), drawn over the frame before the captions.
// { t0, t1, kind: 'panel'|'counter'|'badge', x, y, w (0..1 of the frame), ... }
//   panel:   title, lines[] typed in one by one every `gap` s (default 0.45), or at times[] (film seconds)
//   counter: label, from, to, dur (default 1.2), prefix, suffix
//   badge:   text
export const CARD_KINDS = ['panel', 'counter', 'badge'];

const MONO = `'Consolas', 'Courier New', monospace`;
const BOLD = `'Poppins-ExtraBold', 'Poppins', 'Arial Black', sans-serif`;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const outCubic = (t) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
const outBack = (t) => {
  const c = 1.7;
  const u = Math.min(Math.max(t, 0), 1) - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};

function drawPanel(ctx, c, W, tIn, accent) {
  const x = c.x * W;
  const y = c.y * (W * 16 / 9);
  const w = c.w * W;
  const lines = c.lines || [];
  const lineH = 54;
  const h = 96 + Math.max(1, lines.length) * lineH;
  ctx.fillStyle = 'rgba(12, 22, 52, 0.92)';
  roundRect(ctx, x, y, w, h, 24);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#dfe6ff';
  ctx.font = `700 34px ${MONO}`;
  ctx.fillText(String(c.title || '').toUpperCase(), x + 30, y + 46);

  const gap = c.gap ?? 0.45;
  // line i starts at times[i] (film seconds) when given, else every `gap` s after 0.3 s
  const start = (i) => (c.times ? c.times[i] - c.t0 : 0.3 + i * gap);
  ctx.font = `600 36px ${MONO}`;
  lines.forEach((line, i) => {
    const lt = tIn - start(i);
    if (lt <= 0) {
      if (i === 0 || tIn - start(i - 1) > 0) {
        // placeholder bar until the line types in
        ctx.fillStyle = 'rgba(223, 230, 255, 0.18)';
        roundRect(ctx, x + 30, y + 96 + i * lineH - 8, Math.min(w - 60, 220), 16, 8);
        ctx.fill();
      }
      return;
    }
    const text = String(line);
    const shown = text.slice(0, Math.ceil(text.length * Math.min(1, lt / 0.35)));
    ctx.fillStyle = accent;
    ctx.fillText('>', x + 30, y + 96 + i * lineH);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(shown, x + 66, y + 96 + i * lineH);
  });
}

function drawCounter(ctx, c, W, tIn, accent) {
  const x = c.x * W;
  const y = c.y * (W * 16 / 9);
  const w = c.w * W;
  const h = 190;
  ctx.fillStyle = 'rgba(12, 22, 52, 0.92)';
  roundRect(ctx, x, y, w, h, 24);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#dfe6ff';
  ctx.font = `700 30px ${MONO}`;
  ctx.fillText(String(c.label || '').toUpperCase(), x + 30, y + 42);

  const from = c.from ?? 0;
  const to = c.to ?? 0;
  const v = from + (to - from) * outCubic(tIn / (c.dur ?? 1.2));
  const num = Math.round(v).toLocaleString('en-US');
  let size = 92;
  ctx.font = `800 ${size}px ${BOLD}`;
  const text = `${c.prefix || ''}${num}${c.suffix || ''}`;
  const maxW = w - 60;
  const m = ctx.measureText(text).width;
  if (m > maxW) {
    size = Math.floor(size * maxW / m);
    ctx.font = `800 ${size}px ${BOLD}`;
  }
  ctx.fillStyle = accent;
  ctx.fillText(text, x + 30, y + 122);
}

function drawBadge(ctx, c, W, accent) {
  const H = W * 16 / 9;
  ctx.font = `800 44px ${BOLD}`;
  const text = String(c.text || '');
  const tw = ctx.measureText(text).width;
  const w = tw + 64;
  const h = 84;
  const x = c.x * W;
  const y = c.y * H;
  ctx.fillStyle = accent;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0a0204';
  ctx.stroke();
  ctx.fillStyle = '#0a0204';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 32, y + h / 2 + 2);
}

export function createCards(cards = [], { fps = 30, width = 1080, height = 1920 } = {}) {
  if (!cards.length) return { draw() {} };
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(0, width, height, 0, -1, 1);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })
  );
  mesh.position.set(width / 2, height / 2, 0);
  scene.add(mesh);

  function draw(renderer, frame) {
    const t = frame / fps;
    const live = cards.filter((c) => t >= c.t0 && t < c.t1);
    if (!live.length) return;
    ctx.clearRect(0, 0, width, height);
    for (const c of live) {
      const tIn = t - c.t0;
      const tOut = c.t1 - t;
      const accent = c.accent || '#e7c35a';
      const s = 0.85 + 0.15 * outBack(tIn / 0.22);
      ctx.save();
      ctx.globalAlpha = Math.min(1, tIn / 0.15, tOut / 0.17);
      const ox = (c.x + (c.w || 0.3) / 2) * width;
      const oy = c.y * height;
      ctx.translate(ox, oy);
      ctx.scale(s, s);
      ctx.translate(-ox, -oy);
      if (c.kind === 'counter') drawCounter(ctx, c, width, tIn, accent);
      else if (c.kind === 'badge') drawBadge(ctx, c, width, accent);
      else drawPanel(ctx, c, width, tIn, accent);
      ctx.restore();
    }
    tex.needsUpdate = true;

    const prevAutoClear = renderer.autoClear;
    const prevToneMapping = renderer.toneMapping;
    renderer.setRenderTarget(null);
    renderer.autoClear = false;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.render(scene, cam);
    renderer.toneMapping = prevToneMapping;
    renderer.autoClear = prevAutoClear;
  }

  return { draw };
}
