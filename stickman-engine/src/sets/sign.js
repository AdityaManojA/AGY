import * as THREE from 'three';

export function makeSignTexture({
  width = 1024,
  height = 256,
  bg = '#efe4c8',
  border = '#3b2416',
  borderWidth = 14,
  lines = [],
  transparent = false,
}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!transparent) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.clearRect(0, 0, width, height);
  }

  if (borderWidth > 0 && border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = borderWidth;
    ctx.strokeRect(
      borderWidth * 0.5,
      borderWidth * 0.5,
      width - borderWidth,
      height - borderWidth
    );
  }

  for (const line of lines) {
    const px = line.px || 64;
    const weight = line.weight || '800';
    ctx.font = `${weight} ${px}px sans-serif`;
    ctx.textAlign = line.align || 'center';
    ctx.textBaseline = 'middle';
    const x = line.x ?? width * 0.5;
    const y = line.y ?? height * 0.5;
    if (line.stroke) {
      ctx.strokeStyle = line.stroke;
      ctx.lineWidth = line.strokePx || Math.max(2, px * 0.08);
      ctx.lineJoin = 'round';
      ctx.strokeText(line.text, x, y);
    }
    ctx.fillStyle = line.color || '#1c120d';
    ctx.fillText(line.text, x, y);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function makePlimsollTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const c = size * 0.5;
  const r = size * 0.30;
  const lw = size * 0.055;

  // Dark subtle backing outline for contrast
  ctx.strokeStyle = '#0a0204';
  ctx.lineWidth = lw + size * 0.025;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(size * 0.08, c);
  ctx.lineTo(size * 0.92, c);
  ctx.stroke();

  // Crisp white mark
  ctx.strokeStyle = '#fdfcfb';
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(size * 0.08, c);
  ctx.lineTo(size * 0.92, c);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
