import * as THREE from 'three';

function letterCount(word) {
  return String(word).replace(/[^a-zA-Z0-9\u00C0-\u024F]/g, '').length;
}

function buildCards(words, maxWordsPerCard, fps) {
  const cards = [];
  let i = 0;
  while (i < words.length) {
    const group = [words[i]];
    let text = String(words[i].w);

    while (group.length < maxWordsPerCard && i + 1 < words.length) {
      const lastWord = group[group.length - 1];
      if (letterCount(lastWord.w) <= 3) {
        const nextWord = words[i + 1];
        const candidate = `${text} ${nextWord.w}`;
        if (candidate.length <= 12) {
          group.push(nextWord);
          text = candidate;
          i++;
          continue;
        }
      }
      break;
    }

    const startFrame = cards.length === 0 ? 0 : Math.max(0, Math.round(group[0].t0 * fps) - 1);
    cards.push({ text, startFrame });
    i++;
  }
  return cards;
}

function tryRegisterLocalFont(fontName) {
  if (typeof FontFace === 'undefined' || typeof document === 'undefined') return;
  const candidates = [
    `./assets/fonts/${fontName}.woff2`,
    `./assets/fonts/${fontName}.ttf`,
    `./assets/fonts/Poppins-ExtraBold.woff2`,
    `./assets/fonts/Poppins-ExtraBold.ttf`,
  ];
  for (const url of candidates) {
    try {
      const face = new FontFace(fontName, `url('${url}')`, { weight: '800', style: 'normal' });
      document.fonts.add(face);
      face.load().catch(() => {});
      break;
    } catch {
      // Ignore if FontFace construction fails
    }
  }
}

export function createCaptions(wordsInput, style = {}) {
  const words = Array.isArray(wordsInput) ? wordsInput : (wordsInput?.words || []);
  const fps = style.fps || 30;
  const width = style.width || 1080;
  const height = style.height || 1920;
  const fontName = style.font || 'Poppins-ExtraBold';
  const lineHeightPx = style.lineHeightPx ?? 82;
  const centerY = style.centerY ?? 0.705;
  const fill = style.fill || '#FDFCFB';
  const stroke = style.stroke || '#0a0204';
  const strokePx = style.strokePx ?? 4;
  const shadowPx = style.shadowPx ?? 0; // opt-in: older films have no caption shadow
  const maxWordsPerCard = style.maxWordsPerCard ?? 2;

  tryRegisterLocalFont(fontName);

  const cards = buildCards(words, maxWordsPerCard, fps);
  const textureCache = new Map();
  const stripH = Math.max(256, Math.ceil(lineHeightPx * 2.5));

  let scene = null;
  let cam = null;
  let mesh = null;
  let mat = null;

  function ensureScene() {
    if (scene) return;
    scene = new THREE.Scene();
    cam = new THREE.OrthographicCamera(0, width, height, 0, -1, 1);
    mat = new THREE.MeshBasicMaterial({
      map: null,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, stripH), mat);
    mesh.position.set(width * 0.5, height * (1 - centerY), 0);
    scene.add(mesh);
  }

  function getCardTexture(text) {
    if (textureCache.has(text)) return textureCache.get(text);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = stripH;
    const ctx = canvas.getContext('2d');

    const fontStack = `'${fontName}', 'Poppins', 'Montserrat', 'Arial Black', sans-serif`;
    let fontSize = lineHeightPx;
    ctx.font = `800 ${fontSize}px ${fontStack}`;

    const maxW = width * 0.7;
    const measured = ctx.measureText(text).width;
    if (measured > maxW && measured > 0) {
      fontSize = Math.floor(fontSize * (maxW / measured));
      ctx.font = `800 ${fontSize}px ${fontStack}`;
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';

    const cx = width * 0.5;
    const cy = stripH * 0.5;

    if (strokePx > 0) {
      if (shadowPx > 0) {
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = shadowPx * 2;
        ctx.shadowOffsetY = shadowPx * 0.5;
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = strokePx * 2;
      ctx.strokeText(text, cx, cy);
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.shadowColor = 'transparent';
    }

    ctx.fillStyle = fill;
    ctx.fillText(text, cx, cy);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    textureCache.set(text, tex);
    return tex;
  }

  function textAt(frame) {
    if (cards.length === 0) return '';
    const f = Math.round(frame);
    if (f < cards[0].startFrame) return '';
    let active = cards[0].text;
    for (let i = 1; i < cards.length; i++) {
      if (cards[i].startFrame <= f) {
        active = cards[i].text;
      } else {
        break;
      }
    }
    return active;
  }

  function draw(renderer, frame) {
    const text = textAt(frame);
    if (!text) return;

    ensureScene();
    mat.map = getCardTexture(text);
    mat.needsUpdate = true;

    const prevAutoClear = renderer.autoClear;
    const prevToneMapping = renderer.toneMapping;
    renderer.setRenderTarget(null);
    renderer.autoClear = false;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.render(scene, cam);
    renderer.toneMapping = prevToneMapping;
    renderer.autoClear = prevAutoClear;
  }

  return { textAt, draw };
}
