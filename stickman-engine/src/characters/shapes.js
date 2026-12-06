import * as THREE from 'three';

export const OUTLINE_COLOR = 0x0a0204;
export const LIMB_COLOR = 0x231a17;
export const HEAD_BASE_COLOR = 0xfbfaf5;

const RIM_DOT_THRESHOLD = 0.08;

export function makeInkMaterial(color, opts = {}) {
  return new THREE.MeshBasicMaterial({
    color,
    toneMapped: opts.toneMapped ?? false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: opts.offsetFactor ?? 0,
    polygonOffsetUnits: opts.offsetUnits ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    depthWrite: opts.depthWrite ?? true,
    depthTest: true,
  });
}

export function ensureCCW(pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  return area >= 0 ? pts : [...pts].reverse();
}

export function computeOutwardNormals(pts) {
  const ccw = ensureCCW(pts);
  const n = ccw.length;
  const normals = new Array(n);
  for (let i = 0; i < n; i++) {
    const prev = ccw[(i - 1 + n) % n];
    const curr = ccw[i];
    const next = ccw[(i + 1) % n];

    let e1x = curr[0] - prev[0];
    let e1y = curr[1] - prev[1];
    const l1 = Math.hypot(e1x, e1y) || 1;
    e1x /= l1;
    e1y /= l1;

    let e2x = next[0] - curr[0];
    let e2y = next[1] - curr[1];
    const l2 = Math.hypot(e2x, e2y) || 1;
    e2x /= l2;
    e2y /= l2;

    // For CCW polygon, outward normal of edge (dx, dy) is (dy, -dx)
    const n1x = e1y;
    const n1y = -e1x;
    const n2x = e2y;
    const n2y = -e2x;

    let mx = n1x + n2x;
    let my = n1y + n2y;
    const ml = Math.hypot(mx, my);
    if (ml < 1e-4) {
      normals[i] = [n1x, n1y];
    } else {
      mx /= ml;
      my /= ml;
      const dot = mx * n1x + my * n1y;
      const miter = dot > 0.45 ? Math.min(1.8, 1 / dot) : 1.5;
      normals[i] = [mx * miter, my * miter];
    }
  }
  return { pts: ccw, normals };
}

export function buildHeadContour(H, segs = 48) {
  const rx = 0.5 * H;
  const ry = 0.46 * H;
  const pts = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push([Math.cos(a) * rx, Math.sin(a) * ry]);
  }
  return pts;
}

export function buildBodyContour(bodyType, bodyH, H, segs = 48) {
  const h = bodyH * H;
  const isCapsule = bodyType === 'capsule-tall' || bodyType === 'capsuleTall' || bodyType === 'capsule';
  const isBurly = bodyType === 'burly';
  const baseW = isCapsule ? 0.88 * H : isBurly ? 1.24 * H : 0.94 * H;
  const rxBase = baseW * 0.5;
  const cy = h * 0.5;
  const ry = h * 0.5;
  const pts = [];

  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);
    let yNorm;
    let xScale;
    if (isCapsule) {
      // Tall capsule: rounded top/bottom domes with fuller middle
      yNorm = Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.72);
      xScale = Math.sign(cosA) * Math.pow(Math.abs(cosA), 0.55);
    } else if (isBurly) {
      // Burly: wider chest and shoulders (upper half broader than waist)
      yNorm = Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.86);
      const widthMod = 1.0 + 0.14 * sinA;
      xScale = Math.sign(cosA) * Math.pow(Math.abs(cosA), 0.78) * widthMod;
    } else {
      // Bean: slightly pear-shaped, wider in lower third
      yNorm = sinA;
      const widthMod = 1.0 - 0.1 * sinA;
      xScale = cosA * widthMod;
    }
    pts.push([xScale * rxBase, cy + yNorm * ry]);
  }
  return ensureCCW(pts);
}

export function buildHalfCapsuleFootContour(H, dir = 1, segs = 14) {
  const len = 0.18 * H;
  const r = 0.055 * H;
  const pts = [];
  // Flat sole from heel to toe at y = 0
  pts.push([-0.03 * H * dir, 0]);
  pts.push([(len - r) * dir, 0]);
  // Rounded toe arc
  for (let i = 1; i <= segs; i++) {
    const a = -Math.PI / 2 + (i / segs) * Math.PI;
    const x = (len - r + Math.cos(a) * r) * dir;
    const y = r + Math.sin(a) * r;
    pts.push([x, y]);
  }
  // Rounded heel top
  for (let i = 0; i <= 4; i++) {
    const a = Math.PI / 2 + (i / 4) * (Math.PI / 2);
    const x = (-0.01 * H + Math.cos(a) * 0.03 * H) * dir;
    const y = r + Math.sin(a) * r;
    pts.push([x, Math.max(0, y)]);
  }
  return ensureCCW(pts);
}

export function shapeGeometryFromContour(pts, verticalUV = false) {
  const ccw = ensureCCW(pts);
  const shape = new THREE.Shape();
  shape.moveTo(ccw[0][0], ccw[0][1]);
  for (let i = 1; i < ccw.length; i++) {
    shape.lineTo(ccw[i][0], ccw[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 1);
  if (verticalUV) {
    const pos = geo.attributes.position;
    let yMin = Infinity;
    let yMax = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < yMin) yMin = y;
      if (y > yMax) yMax = y;
    }
    const span = Math.max(1e-5, yMax - yMin);
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = 0.5;
      uv[i * 2 + 1] = (pos.getY(i) - yMin) / span;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  return geo;
}

export function createVerticalGradientTexture(hexColor) {
  const cTop = new THREE.Color(hexColor);
  const cBot = cTop.clone().multiplyScalar(0.9);
  const rows = 64;
  const data = new Uint8Array(rows * 4);
  const tmp = new THREE.Color();
  for (let y = 0; y < rows; y++) {
    const t = y / (rows - 1);
    tmp.copy(cBot).lerp(cTop, t).convertLinearToSRGB();
    const idx = y * 4;
    data[idx] = Math.round(tmp.r * 255);
    data[idx + 1] = Math.round(tmp.g * 255);
    data[idx + 2] = Math.round(tmp.b * 255);
    data[idx + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, 1, rows, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createOutlineRibbon(pts, material, zPos = 0) {
  const { pts: ccw, normals } = computeOutwardNormals(pts);
  const n = ccw.length;
  const vertCount = (n + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const indices = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.userData.contour = ccw;
  geo.userData.normals = normals;

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.z = zPos;
  updateOutlineRibbon(mesh, 0.01);
  return mesh;
}

export function updateOutlineRibbon(mesh, widthWorld) {
  const geo = mesh.geometry;
  const { contour, normals } = geo.userData;
  const pos = geo.attributes.position;
  const n = contour.length;
  const inner = -0.18 * widthWorld;

  for (let i = 0; i <= n; i++) {
    const idx = i % n;
    const [bx, by] = contour[idx];
    const [nx, ny] = normals[idx];
    const nLen = Math.hypot(nx, ny) || 1;
    const dirY = ny / nLen;
    // Lower edge is 15% heavier than upper edge
    const bottomWeight = 1 + 0.15 * Math.max(0, -dirY);
    const outer = widthWorld * bottomWeight;

    const v0 = i * 2;
    pos.setXYZ(v0, bx + nx * inner, by + ny * inner, 0);
    pos.setXYZ(v0 + 1, bx + nx * outer, by + ny * outer, 0);
  }
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
}

export function createRimRibbon(pts, zPos = 0) {
  const { pts: ccw, normals } = computeOutwardNormals(pts);
  const n = ccw.length;
  const vertCount = (n + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const indices = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.userData.contour = ccw;
  geo.userData.normals = normals;

  const mat = makeInkMaterial(0xffffff, { offsetFactor: -3, offsetUnits: -3 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = zPos;
  mesh.visible = false;
  return mesh;
}

export function updateRimRibbon(mesh, dirX, dirY, color, strength, outlineWorld, rimWorld) {
  if (!strength || strength <= 0) {
    mesh.visible = false;
    return;
  }
  const len = Math.hypot(dirX, dirY);
  if (len < 1e-4) {
    mesh.visible = false;
    return;
  }
  const dx = dirX / len;
  const dy = dirY / len;
  mesh.visible = true;
  mesh.material.color.set(color ?? 0xffb347);

  const geo = mesh.geometry;
  const { contour, normals } = geo.userData;
  const pos = geo.attributes.position;
  const n = contour.length;

  for (let i = 0; i <= n; i++) {
    const idx = i % n;
    const [bx, by] = contour[idx];
    const [nx, ny] = normals[idx];
    const nLen = Math.hypot(nx, ny) || 1;
    const unx = nx / nLen;
    const uny = ny / nLen;
    const dot = unx * dx + uny * dy;
    const bottomWeight = 1 + 0.15 * Math.max(0, -uny);
    const edgeOut = outlineWorld * bottomWeight;

    const k = dot > RIM_DOT_THRESHOLD
      ? Math.min(1, ((dot - RIM_DOT_THRESHOLD) / (1 - RIM_DOT_THRESHOLD)) * strength)
      : 0;
    const inner = edgeOut - rimWorld * 0.45 * k;
    const outer = edgeOut + rimWorld * 0.55 * k;

    const v0 = i * 2;
    pos.setXYZ(v0, bx + nx * inner, by + ny * inner, 0);
    pos.setXYZ(v0 + 1, bx + nx * outer, by + ny * outer, 0);
  }
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
}

export function createLimbRibbon(material, segments = 14, capSegs = 6) {
  const bodyVerts = (segments + 1) * 2;
  const capVerts = (capSegs + 2) * 2;
  const totalVerts = bodyVerts + capVerts;
  const positions = new Float32Array(totalVerts * 3);
  const indices = [];

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  // Start cap fan
  const startBase = bodyVerts;
  for (let i = 0; i < capSegs; i++) {
    indices.push(startBase, startBase + i + 1, startBase + i + 2);
  }
  // End cap fan
  const endBase = bodyVerts + capSegs + 2;
  for (let i = 0; i < capSegs; i++) {
    indices.push(endBase, endBase + i + 1, endBase + i + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.userData.segments = segments;
  geo.userData.capSegs = capSegs;
  return new THREE.Mesh(geo, material);
}

export function updateLimbRibbon(mesh, root, ctrl, end, widthWorld) {
  const geo = mesh.geometry;
  const { segments, capSegs } = geo.userData;
  const pos = geo.attributes.position;
  const half = widthWorld * 0.5;

  let t0x = 2 * (ctrl[0] - root[0]);
  let t0y = 2 * (ctrl[1] - root[1]);
  if (Math.hypot(t0x, t0y) < 1e-4) {
    t0x = end[0] - root[0];
    t0y = end[1] - root[1];
  }
  let t1x = 2 * (end[0] - ctrl[0]);
  let t1y = 2 * (end[1] - ctrl[1]);
  if (Math.hypot(t1x, t1y) < 1e-4) {
    t1x = end[0] - root[0];
    t1y = end[1] - root[1];
  }

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const omt = 1 - t;
    const px = omt * omt * root[0] + 2 * omt * t * ctrl[0] + t * t * end[0];
    const py = omt * omt * root[1] + 2 * omt * t * ctrl[1] + t * t * end[1];

    let tx = 2 * omt * (ctrl[0] - root[0]) + 2 * t * (end[0] - ctrl[0]);
    let ty = 2 * omt * (ctrl[1] - root[1]) + 2 * t * (end[1] - ctrl[1]);
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    const nx = -ty * half;
    const ny = tx * half;

    pos.setXYZ(i * 2, px + nx, py + ny, 0);
    pos.setXYZ(i * 2 + 1, px - nx, py - ny, 0);
  }

  const bodyVerts = (segments + 1) * 2;
  const a0 = Math.atan2(-t0y, -t0x);
  pos.setXYZ(bodyVerts, root[0], root[1], 0);
  for (let i = 0; i <= capSegs; i++) {
    const ang = a0 - Math.PI * 0.5 + (i / capSegs) * Math.PI;
    pos.setXYZ(bodyVerts + 1 + i, root[0] + Math.cos(ang) * half, root[1] + Math.sin(ang) * half, 0);
  }

  const endBase = bodyVerts + capSegs + 2;
  const a1 = Math.atan2(t1y, t1x);
  pos.setXYZ(endBase, end[0], end[1], 0);
  for (let i = 0; i <= capSegs; i++) {
    const ang = a1 - Math.PI * 0.5 + (i / capSegs) * Math.PI;
    pos.setXYZ(endBase + 1 + i, end[0] + Math.cos(ang) * half, end[1] + Math.sin(ang) * half, 0);
  }

  pos.needsUpdate = true;
  geo.computeBoundingSphere();
}

export function createContactShadowMesh(H) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(10, 2, 4, 1.0)');
  grad.addColorStop(0.55, 'rgba(10, 2, 4, 0.55)');
  grad.addColorStop(1, 'rgba(10, 2, 4, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(0.9 * H, 0.52 * H);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.004;
  mesh.userData.texture = tex;
  return mesh;
}
