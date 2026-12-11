import * as THREE from 'three';
import { gloss } from '../materials/gloss.js';
import {
  OUTLINE_COLOR,
  makeInkMaterial,
  buildBodyContour,
  shapeGeometryFromContour,
  createOutlineRibbon,
  createRimRibbon,
} from './shapes.js';

function normKey(s) {
  return String(s || '').trim().toLowerCase().replace(/[-_\s]+/g, '');
}

function addOutlinedPart(parent, pts, fillColor, outlineMat, zFill, outlineList, rimList, contoursList) {
  const geo = shapeGeometryFromContour(pts, false);
  const mat = makeInkMaterial(fillColor, { offsetFactor: -1, offsetUnits: -1 });
  const fill = new THREE.Mesh(geo, mat);
  fill.position.z = zFill;
  parent.add(fill);

  const outline = createOutlineRibbon(pts, outlineMat, zFill - 0.001);
  parent.add(outline);
  outlineList.push(outline);

  if (rimList) {
    const rim = createRimRibbon(pts, zFill - 0.0005);
    parent.add(rim);
    rimList.push(rim);
  }
  if (contoursList) {
    contoursList.push(pts);
  }
  return fill;
}

export function createHairOrHat(def, H, outlineMat) {
  const group = new THREE.Group();
  const hatGroup = new THREE.Group();
  const outlineMeshes = [];
  const rimMeshes = [];
  const hatOutlineMeshes = [];
  const hatRimMeshes = [];
  const contours = [];

  const hatKey = normKey(def.hat);
  const hairKey = normKey(def.hair);
  const wigLift = hairKey === 'periwig' ? 0.06 * H : 0;

  if (hatKey === 'tophat') {
    // Brim centre at 0.92 of head height (0.92 H) from head bottom (-0.46 H) = +0.3864 H
    const brimCenterY = 0.3864 * H;
    // Crown height 0.52 H (<= 0.55 H), crown width ~0.61 H (~0.6 H)
    const crownPts = [
      [-0.29 * H, brimCenterY],
      [0.29 * H, brimCenterY],
      [0.32 * H, brimCenterY + 0.52 * H],
      [-0.32 * H, brimCenterY + 0.52 * H],
    ];
    addOutlinedPart(hatGroup, crownPts, 0x3b4254, outlineMat, 0.001, hatOutlineMeshes, hatRimMeshes, contours);

    // Gold hatband
    const bandGeo = new THREE.PlaneGeometry(0.59 * H, 0.07 * H);
    const bandMat = makeInkMaterial(0xd9a520, { offsetFactor: -2, offsetUnits: -2 });
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.position.set(0, brimCenterY + 0.065 * H, 0.002);
    hatGroup.add(band);

    // Brim width 1.12 H (<= 1.15 H), height 0.06 H centred at brimCenterY
    const brimPts = [
      [-0.56 * H, brimCenterY - 0.03 * H],
      [0.56 * H, brimCenterY - 0.03 * H],
      [0.54 * H, brimCenterY + 0.03 * H],
      [-0.54 * H, brimCenterY + 0.03 * H],
    ];
    addOutlinedPart(hatGroup, brimPts, 0x3b4254, outlineMat, 0.003, hatOutlineMeshes, hatRimMeshes, contours);
  } else if (hatKey === 'flatcap') {
    // Brim/visor centre at 0.92 of head height from head bottom = +0.3864 H; crown height 0.24 H (<= 0.25 H)
    const brimCenterY = 0.3864 * H;
    const capPts = [
      [-0.44 * H, brimCenterY - 0.01 * H],
      [-0.40 * H, brimCenterY + 0.14 * H],
      [-0.18 * H, brimCenterY + 0.23 * H],
      [0.18 * H, brimCenterY + 0.23 * H],
      [0.42 * H, brimCenterY + 0.13 * H],
      [0.44 * H, brimCenterY],
      [0.20 * H, brimCenterY + 0.02 * H],
      [-0.20 * H, brimCenterY + 0.02 * H],
    ];
    addOutlinedPart(hatGroup, capPts, 0x5c768d, outlineMat, 0.001, hatOutlineMeshes, hatRimMeshes, contours);

    // Visor peak jutting right-front, total width 1.00 H (<= 1.15 H), centred at brimCenterY
    const visorPts = [
      [0.10 * H, brimCenterY - 0.025 * H],
      [0.56 * H, brimCenterY - 0.03 * H],
      [0.53 * H, brimCenterY + 0.03 * H],
      [0.16 * H, brimCenterY + 0.025 * H],
    ];
    addOutlinedPart(hatGroup, visorPts, 0x465c70, outlineMat, 0.0025, hatOutlineMeshes, hatRimMeshes, contours);
  } else if (hatKey === 'slouchhat') {
    // Brim centre at 0.92 of head height from head bottom = +0.3864 H; crown <= 0.45 H
    const brimCenterY = 0.3864 * H;
    const crownPts = [
      [-0.31 * H, brimCenterY],
      [0.31 * H, brimCenterY],
      [0.27 * H, brimCenterY + 0.38 * H],
      [0.06 * H, brimCenterY + 0.34 * H],
      [-0.08 * H, brimCenterY + 0.39 * H],
      [-0.27 * H, brimCenterY + 0.35 * H],
    ];
    addOutlinedPart(hatGroup, crownPts, 0x7c6d4c, outlineMat, 0.001, hatOutlineMeshes, hatRimMeshes, contours);

    const bandGeo = new THREE.PlaneGeometry(0.61 * H, 0.065 * H);
    const bandMat = makeInkMaterial(0x4a3b28, { offsetFactor: -2, offsetUnits: -2 });
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.position.set(0, brimCenterY + 0.055 * H, 0.002);
    hatGroup.add(band);

    // Brim pinned up on the left (-X), extending flat on the right (+X)
    const brimPts = [
      [-0.36 * H, brimCenterY + 0.24 * H],
      [-0.33 * H, brimCenterY + 0.01 * H],
      [0.02 * H, brimCenterY - 0.03 * H],
      [0.54 * H, brimCenterY - 0.05 * H],
      [0.53 * H, brimCenterY + 0.01 * H],
      [-0.04 * H, brimCenterY + 0.03 * H],
      [-0.28 * H, brimCenterY + 0.04 * H],
      [-0.31 * H, brimCenterY + 0.25 * H],
    ];
    addOutlinedPart(hatGroup, brimPts, 0x7c6d4c, outlineMat, 0.003, hatOutlineMeshes, hatRimMeshes, contours);

    const pin = new THREE.Mesh(
      new THREE.CircleGeometry(0.03 * H, 12),
      makeInkMaterial(0xd4a843, { offsetFactor: -2.5, offsetUnits: -2.5 })
    );
    pin.position.set(-0.32 * H, brimCenterY + 0.18 * H, 0.004);
    hatGroup.add(pin);
  } else if (hatKey === 'strawhat') {
    // Wide brim <= 1.3 H (1.24 H), flat crown <= 0.30 H
    const brimCenterY = 0.3864 * H;
    const crownPts = [
      [-0.30 * H, brimCenterY],
      [0.30 * H, brimCenterY],
      [0.28 * H, brimCenterY + 0.24 * H],
      [-0.28 * H, brimCenterY + 0.24 * H],
    ];
    addOutlinedPart(hatGroup, crownPts, 0xe3c97b, outlineMat, 0.001, hatOutlineMeshes, hatRimMeshes, contours);

    const bandGeo = new THREE.PlaneGeometry(0.59 * H, 0.055 * H);
    const bandMat = makeInkMaterial(0x6b4423, { offsetFactor: -2, offsetUnits: -2 });
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.position.set(0, brimCenterY + 0.05 * H, 0.002);
    hatGroup.add(band);

    const brimPts = [
      [-0.62 * H, brimCenterY - 0.028 * H],
      [0.62 * H, brimCenterY - 0.028 * H],
      [0.60 * H, brimCenterY + 0.028 * H],
      [-0.60 * H, brimCenterY + 0.028 * H],
    ];
    addOutlinedPart(hatGroup, brimPts, 0xe3c97b, outlineMat, 0.003, hatOutlineMeshes, hatRimMeshes, contours);
  } else if (hatKey === 'copcap') {
    // Peaked police cap: navy crown, gold trim band, dark visor, brass badge dot
    const brimCenterY = 0.3864 * H;
    const crownPts = [
      [-0.42 * H, brimCenterY],
      [0.42 * H, brimCenterY],
      [0.48 * H, brimCenterY + 0.26 * H],
      [0.22 * H, brimCenterY + 0.31 * H],
      [-0.22 * H, brimCenterY + 0.31 * H],
      [-0.48 * H, brimCenterY + 0.26 * H],
    ];
    addOutlinedPart(hatGroup, crownPts, 0x253045, outlineMat, 0.001, hatOutlineMeshes, hatRimMeshes, contours);

    const band = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84 * H, 0.048 * H),
      makeInkMaterial(0xd9a520, { offsetFactor: -2, offsetUnits: -2 })
    );
    band.position.set(0, brimCenterY + 0.04 * H, 0.002);
    hatGroup.add(band);

    const visorPts = [
      [-0.46 * H, brimCenterY - 0.032 * H],
      [0.46 * H, brimCenterY - 0.032 * H],
      [0.42 * H, brimCenterY + 0.026 * H],
      [-0.42 * H, brimCenterY + 0.026 * H],
    ];
    addOutlinedPart(hatGroup, visorPts, 0x181f2e, outlineMat, 0.003, hatOutlineMeshes, hatRimMeshes, contours);

    const badgeOut = new THREE.Mesh(
      new THREE.CircleGeometry(0.068 * H, 14),
      makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2.3, offsetUnits: -2.3 })
    );
    badgeOut.position.set(0, brimCenterY + 0.165 * H, 0.0022);
    const badgeDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.052 * H, 14),
      makeInkMaterial(0xd9a520, { offsetFactor: -2.6, offsetUnits: -2.6 })
    );
    badgeDot.position.set(0, brimCenterY + 0.165 * H, 0.0025);
    hatGroup.add(badgeOut, badgeDot);
  } else if (hatKey === 'fedora') {
    // 1950s grey felt fedora with black band and pinched crown
    const brimCenterY = 0.3864 * H;
    const crownPts = [
      [-0.31 * H, brimCenterY],
      [0.31 * H, brimCenterY],
      [0.26 * H, brimCenterY + 0.35 * H],
      [0.12 * H, brimCenterY + 0.37 * H],
      [0, brimCenterY + 0.30 * H],
      [-0.12 * H, brimCenterY + 0.37 * H],
      [-0.26 * H, brimCenterY + 0.35 * H],
    ];
    addOutlinedPart(hatGroup, crownPts, 0x6e737b, outlineMat, 0.001, hatOutlineMeshes, hatRimMeshes, contours);

    const band = new THREE.Mesh(
      new THREE.PlaneGeometry(0.60 * H, 0.068 * H),
      makeInkMaterial(0x16161a, { offsetFactor: -2, offsetUnits: -2 })
    );
    band.position.set(0, brimCenterY + 0.055 * H, 0.002);
    hatGroup.add(band);

    const brimPts = [
      [-0.56 * H, brimCenterY - 0.045 * H],
      [-0.22 * H, brimCenterY - 0.025 * H],
      [0.22 * H, brimCenterY - 0.025 * H],
      [0.56 * H, brimCenterY - 0.045 * H],
      [0.54 * H, brimCenterY + 0.01 * H],
      [0.22 * H, brimCenterY + 0.028 * H],
      [-0.22 * H, brimCenterY + 0.028 * H],
      [-0.54 * H, brimCenterY + 0.01 * H],
    ];
    addOutlinedPart(hatGroup, brimPts, 0x6e737b, outlineMat, 0.003, hatOutlineMeshes, hatRimMeshes, contours);
  } else if (hatKey === 'headscarf') {
    // 70s burnt-orange headscarf knotted under the chin with white pattern dots, face open
    const scarfPts = [
      [-0.22 * H, -0.46 * H],
      [-0.54 * H, -0.18 * H],
      [-0.56 * H, 0.14 * H],
      [-0.36 * H, 0.46 * H],
      [0, 0.54 * H],
      [0.36 * H, 0.46 * H],
      [0.56 * H, 0.14 * H],
      [0.54 * H, -0.18 * H],
      [0.22 * H, -0.46 * H],
      [0.38 * H, -0.22 * H],
      [0.42 * H, 0.12 * H],
      [0.28 * H, 0.30 * H],
      [0, 0.34 * H],
      [-0.28 * H, 0.30 * H],
      [-0.42 * H, 0.12 * H],
      [-0.38 * H, -0.22 * H],
    ];
    addOutlinedPart(hatGroup, scarfPts, 0xd45a1a, outlineMat, 0.001, hatOutlineMeshes, hatRimMeshes, contours);

    // Knot and tails under the chin
    const tailLPts = [
      [-0.03 * H, -0.46 * H],
      [-0.19 * H, -0.60 * H],
      [-0.10 * H, -0.64 * H],
      [0.01 * H, -0.50 * H],
    ];
    addOutlinedPart(hatGroup, tailLPts, 0xc24e14, outlineMat, 0.002, hatOutlineMeshes, hatRimMeshes, contours);
    const tailRPts = [
      [-0.01 * H, -0.50 * H],
      [0.10 * H, -0.64 * H],
      [0.19 * H, -0.60 * H],
      [0.03 * H, -0.46 * H],
    ];
    addOutlinedPart(hatGroup, tailRPts, 0xc24e14, outlineMat, 0.002, hatOutlineMeshes, hatRimMeshes, contours);

    const knotOut = new THREE.Mesh(
      new THREE.CircleGeometry(0.068 * H, 14),
      makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2.2, offsetUnits: -2.2 })
    );
    knotOut.position.set(0, -0.48 * H, 0.0025);
    const knotFill = new THREE.Mesh(
      new THREE.CircleGeometry(0.052 * H, 14),
      makeInkMaterial(0xd45a1a, { offsetFactor: -2.4, offsetUnits: -2.4 })
    );
    knotFill.position.set(0, -0.48 * H, 0.0028);
    hatGroup.add(knotOut, knotFill);

    // White 70s pattern dots along the scarf band
    const dotMat = makeInkMaterial(0xfbfaf5, { offsetFactor: -2.3, offsetUnits: -2.3 });
    const dotPos = [
      [-0.32 * H, 0.37 * H],
      [0, 0.44 * H],
      [0.32 * H, 0.37 * H],
      [-0.48 * H, 0.05 * H],
      [0.48 * H, 0.05 * H],
      [-0.42 * H, -0.24 * H],
      [0.42 * H, -0.24 * H],
    ];
    for (const [dx, dy] of dotPos) {
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.026 * H, 10), dotMat);
      dot.position.set(dx, dy, 0.0022);
      hatGroup.add(dot);
    }
  } else if (hatKey === 'hood') {
    // Deep dark-purple hood shadowing the forehead while leaving eyes/brows readable
    const hoodPts = [
      [-0.24 * H, -0.50 * H],
      [-0.54 * H, -0.22 * H],
      [-0.56 * H, 0.16 * H],
      [-0.44 * H, 0.44 * H],
      [0, 0.58 * H],
      [0.44 * H, 0.44 * H],
      [0.56 * H, 0.16 * H],
      [0.54 * H, -0.22 * H],
      [0.24 * H, -0.50 * H],
      [0.36 * H, -0.26 * H],
      [0.42 * H, 0.08 * H],
      [0.34 * H, 0.24 * H],
      [0, 0.26 * H],
      [-0.34 * H, 0.24 * H],
      [-0.42 * H, 0.08 * H],
      [-0.36 * H, -0.26 * H],
    ];
    addOutlinedPart(hatGroup, hoodPts, 0x3d2252, outlineMat, 0.006, hatOutlineMeshes, hatRimMeshes, contours);

    // Forehead shadow band inside the hood opening (above brows at 0.21..0.34 H)
    const shadowPts = [
      [-0.36 * H, 0.21 * H],
      [-0.24 * H, 0.36 * H],
      [0, 0.42 * H],
      [0.24 * H, 0.36 * H],
      [0.36 * H, 0.21 * H],
      [0.18 * H, 0.25 * H],
      [0, 0.26 * H],
      [-0.18 * H, 0.25 * H],
    ];
    const shadowFill = new THREE.Mesh(
      shapeGeometryFromContour(shadowPts, false),
      makeInkMaterial(0x231230, { offsetFactor: -2.2, offsetUnits: -2.2 })
    );
    shadowFill.position.z = 0.0065;
    hatGroup.add(shadowFill);
  } else if (hatKey === 'hoplite') {
    // Bronze Corinthian helmet with cheek guards and red horsehair crest
    // 1. Red horsehair crest (behind helmet bowl)
    const crestPts = [
      [-0.14 * H, 0.48 * H],
      [-0.30 * H, 0.72 * H],
      [-0.08 * H, 0.86 * H],
      [0.24 * H, 0.82 * H],
      [0.40 * H, 0.62 * H],
      [0.24 * H, 0.48 * H],
    ];
    addOutlinedPart(hatGroup, crestPts, 0xb82525, outlineMat, 0.001, hatOutlineMeshes, hatRimMeshes, contours);

    // Crest holder ridge
    const holderPts = [
      [-0.16 * H, 0.46 * H],
      [0.20 * H, 0.46 * H],
      [0.16 * H, 0.56 * H],
      [-0.14 * H, 0.56 * H],
    ];
    addOutlinedPart(hatGroup, holderPts, 0x9e6c28, outlineMat, 0.0025, hatOutlineMeshes, hatRimMeshes, contours);

    // 2. Bronze dome + cheek guards (leaving center -0.25..+0.25 H open for eyes & mouth)
    const helmPts = [
      [-0.50 * H, 0.18 * H],
      [-0.46 * H, 0.38 * H],
      [-0.28 * H, 0.52 * H],
      [0, 0.56 * H],
      [0.28 * H, 0.52 * H],
      [0.46 * H, 0.38 * H],
      [0.50 * H, 0.18 * H],
      [0.48 * H, -0.28 * H],
      [0.28 * H, -0.36 * H],
      [0.24 * H, -0.08 * H],
      [0.30 * H, 0.18 * H],
      [0.06 * H, 0.21 * H],
      [0, 0.14 * H],
      [-0.06 * H, 0.21 * H],
      [-0.30 * H, 0.18 * H],
      [-0.24 * H, -0.08 * H],
      [-0.28 * H, -0.36 * H],
      [-0.48 * H, -0.28 * H],
    ];
    addOutlinedPart(hatGroup, helmPts, 0xc48b3b, outlineMat, 0.006, hatOutlineMeshes, hatRimMeshes, contours);
  } else if (hatKey === 'tricorn') {
    // Black three-cornered hat with thin gold edge braid, one corner pointing forward
    const brimCenterY = 0.3864 * H + wigLift;
    const tricornPts = [
      [-0.64 * H, brimCenterY + 0.18 * H],
      [-0.50 * H, brimCenterY + 0.34 * H],
      [-0.18 * H, brimCenterY + 0.28 * H],
      [0, brimCenterY + 0.32 * H],
      [0.18 * H, brimCenterY + 0.28 * H],
      [0.50 * H, brimCenterY + 0.34 * H],
      [0.64 * H, brimCenterY + 0.18 * H],
      [0.44 * H, brimCenterY - 0.02 * H],
      [0.14 * H, brimCenterY - 0.04 * H],
      [0, brimCenterY - 0.10 * H],
      [-0.14 * H, brimCenterY - 0.04 * H],
      [-0.44 * H, brimCenterY - 0.02 * H],
    ];
    addOutlinedPart(hatGroup, tricornPts, 0x1e2026, outlineMat, 0.002, hatOutlineMeshes, hatRimMeshes, contours);

    // Thin glossy gold edge braid along the upturned brim
    const goldMat = gloss({ base: '#e8b84a', metal: 1 });
    const braidPts = [
      [-0.61 * H, brimCenterY + 0.18 * H],
      [-0.48 * H, brimCenterY + 0.31 * H],
      [-0.18 * H, brimCenterY + 0.25 * H],
      [0, brimCenterY + 0.06 * H],
      [0.18 * H, brimCenterY + 0.25 * H],
      [0.48 * H, brimCenterY + 0.31 * H],
      [0.61 * H, brimCenterY + 0.18 * H],
    ];
    for (let i = 0; i < braidPts.length - 1; i++) {
      const [x0, y0] = braidPts[i];
      const [x1, y1] = braidPts[i + 1];
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy);
      if (len > 1e-5) {
        const bar = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.026 * H), goldMat);
        bar.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0.003);
        bar.rotation.z = Math.atan2(dy, dx);
        hatGroup.add(bar);
      }
    }
  } else if (hatKey === 'crown') {
    // Small glossy gold crown with fleur-de-lis points and red/blue gems
    const brimCenterY = 0.3864 * H + wigLift;
    const crownPts = [
      [-0.29 * H, brimCenterY - 0.02 * H],
      [0.29 * H, brimCenterY - 0.02 * H],
      [0.33 * H, brimCenterY + 0.24 * H],
      [0.21 * H, brimCenterY + 0.13 * H],
      [0.15 * H, brimCenterY + 0.28 * H],
      [0.08 * H, brimCenterY + 0.14 * H],
      [0, brimCenterY + 0.33 * H],
      [-0.08 * H, brimCenterY + 0.14 * H],
      [-0.15 * H, brimCenterY + 0.28 * H],
      [-0.21 * H, brimCenterY + 0.13 * H],
      [-0.33 * H, brimCenterY + 0.24 * H],
    ];
    const crownMesh = addOutlinedPart(hatGroup, crownPts, 0xe8b84a, outlineMat, 0.002, hatOutlineMeshes, hatRimMeshes, contours);
    crownMesh.material.dispose();
    crownMesh.material = gloss({ base: '#e8b84a', metal: 1 });

    // Base band + red & blue gems
    const band = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56 * H, 0.055 * H),
      gloss({ base: '#c9972c', metal: 1 })
    );
    band.position.set(0, brimCenterY + 0.03 * H, 0.0026);
    hatGroup.add(band);

    const gemPositions = [
      [-0.18 * H, 0xc82828],
      [0, 0x2058c8],
      [0.18 * H, 0xc82828],
    ];
    for (const [gx, gcol] of gemPositions) {
      const gemOut = new THREE.Mesh(new THREE.CircleGeometry(0.034 * H, 12), makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2.2, offsetUnits: -2.2 }));
      gemOut.position.set(gx, brimCenterY + 0.035 * H, 0.003);
      const gem = new THREE.Mesh(new THREE.CircleGeometry(0.024 * H, 12), gloss({ base: `#${gcol.toString(16).padStart(6, '0')}`, roughness: 0.15 }));
      gem.position.set(gx, brimCenterY + 0.035 * H, 0.0033);
      hatGroup.add(gemOut, gem);
    }
  } else if (hatKey === 'aviator') {
    // Brown leather flying cap with ear flaps and round brass goggles pushed up on the forehead
    const capLift = wigLift;
    const capPts = [
      [-0.50 * H, -0.28 * H],
      [-0.53 * H, 0.02 * H],
      [-0.51 * H, 0.26 * H],
      [-0.38 * H, 0.44 * H + capLift],
      [0, 0.52 * H + capLift],
      [0.38 * H, 0.44 * H + capLift],
      [0.51 * H, 0.26 * H],
      [0.53 * H, 0.02 * H],
      [0.50 * H, -0.28 * H],
      [0.41 * H, -0.24 * H],
      [0.44 * H, 0.08 * H],
      [0.38 * H, 0.24 * H + capLift],
      [0, 0.27 * H + capLift],
      [-0.38 * H, 0.24 * H + capLift],
      [-0.44 * H, 0.08 * H],
      [-0.41 * H, -0.24 * H],
    ];
    addOutlinedPart(hatGroup, capPts, 0x6b4423, outlineMat, 0.002, hatOutlineMeshes, hatRimMeshes, contours);

    // Dark leather goggle strap across forehead
    const strapMat = makeInkMaterial(0x3a2414, { offsetFactor: -2.0, offsetUnits: -2.0 });
    const strap = new THREE.Mesh(new THREE.PlaneGeometry(0.86 * H, 0.045 * H), strapMat);
    strap.position.set(0, 0.34 * H + capLift, 0.0025);
    hatGroup.add(strap);

    // Round brass goggles pushed up on forehead
    const brassMat = gloss({ base: '#d4a843', metal: 1 });
    const glassMat = gloss({ base: '#7ec8e3', roughness: 0.15 });
    const inkG = makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2.2, offsetUnits: -2.2 });
    const bridge = new THREE.Mesh(new THREE.PlaneGeometry(0.12 * H, 0.036 * H), brassMat);
    bridge.position.set(0, 0.35 * H + capLift, 0.0032);
    hatGroup.add(bridge);

    for (const s of [-1, 1]) {
      const gx = s * 0.165 * H;
      const gy = 0.35 * H + capLift;
      const gOut = new THREE.Mesh(new THREE.CircleGeometry(0.115 * H, 20), inkG);
      gOut.position.set(gx, gy, 0.0028);
      const gRim = new THREE.Mesh(new THREE.CircleGeometry(0.10 * H, 20), brassMat);
      gRim.position.set(gx, gy, 0.0031);
      const gLens = new THREE.Mesh(new THREE.CircleGeometry(0.072 * H, 20), glassMat);
      gLens.position.set(gx, gy, 0.0034);
      hatGroup.add(gOut, gRim, gLens);
    }
  } else if (hatKey === 'laurel') {
    // Gold-green laurel wreath ringing the head above the ears, meeting at the forehead, ribbon at back
    const hasHairCap = hairKey === 'tuft' || hairKey === 'sidepart' || hairKey === 'greysidepart';
    const laurelLift = hasHairCap ? 0.025 * H : wigLift;
    const laurelXScale = hasHairCap ? 1.04 : 1.0;

    // Short crimson-gold ribbon tails peeking out at the back behind the ears
    for (const s of [-1, 1]) {
      const rx = s * 0.46 * H * laurelXScale;
      const ry = 0.04 * H + laurelLift;
      const tailPts = [
        [rx, ry],
        [rx + s * 0.07 * H, ry - 0.15 * H],
        [rx + s * 0.02 * H, ry - 0.17 * H],
        [rx - s * 0.03 * H, ry - 0.02 * H],
      ];
      addOutlinedPart(hatGroup, tailPts, 0xb83232, outlineMat, -0.005, hatOutlineMeshes, hatRimMeshes, contours);
    }

    const addLaurelLeaf = (cx, cy, angle, len, wid, hexStr, zPos) => {
      const localPts = [
        [-len * 0.5, 0],
        [-len * 0.15, -wid * 0.5],
        [len * 0.25, -wid * 0.42],
        [len * 0.55, 0],
        [len * 0.25, wid * 0.42],
        [-len * 0.15, wid * 0.5],
      ];
      const c = Math.cos(angle);
      const sn = Math.sin(angle);
      const pts = localPts.map(([lx, ly]) => [cx + lx * c - ly * sn, cy + lx * sn + ly * c]);
      const mesh = addOutlinedPart(hatGroup, pts, 0x9cb838, outlineMat, zPos, hatOutlineMeshes, hatRimMeshes, contours);
      mesh.material.dispose();
      mesh.material = gloss({ base: hexStr, metal: 0.45, roughness: 0.22, clearcoat: 1 });
    };

    // Two sprays of 5 overlapping gold-green leaves per side, curving from above ears to forehead
    const leafSpecs = [
      [0.49, 0.16, 1.32, 0.16, 0.075, '#8fad32', 0.0024],
      [0.45, 0.24, 1.12, 0.17, 0.080, '#a8bd38', 0.0028],
      [0.36, 0.30, 0.85, 0.17, 0.080, '#9cb838', 0.0032],
      [0.24, 0.34, 0.52, 0.16, 0.075, '#b8be3c', 0.0036],
      [0.11, 0.35, 0.22, 0.15, 0.070, '#9cb838', 0.0040],
    ];
    for (const s of [-1, 1]) {
      for (const [lx, ly, ang, len, wid, hexStr, zPos] of leafSpecs) {
        addLaurelLeaf(
          s * lx * H * laurelXScale,
          ly * H + laurelLift,
          s === 1 ? Math.PI - ang : ang,
          len * H,
          wid * H,
          hexStr,
          zPos
        );
      }
    }

    // Small gold clasp / berry where the two sprays meet at the forehead
    const claspOut = new THREE.Mesh(
      new THREE.CircleGeometry(0.036 * H, 12),
      makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2.2, offsetUnits: -2.2 })
    );
    claspOut.position.set(0, 0.35 * H + laurelLift, 0.0044);
    const claspGold = new THREE.Mesh(
      new THREE.CircleGeometry(0.025 * H, 12),
      gloss({ base: '#e8b84a', metal: 1 })
    );
    claspGold.position.set(0, 0.35 * H + laurelLift, 0.0047);
    hatGroup.add(claspOut, claspGold);
  } else if (hatKey === 'bowler') {
    // Black round-crowned bowler (derby) hat with narrow curled brim and thin band; sits over curly
    const curlyLift = hairKey === 'curly' ? 0.03 * H : 0;
    const brimCenterY = 0.3864 * H + wigLift + curlyLift;

    // Round dome crown
    const crownPts = [];
    const domeSegs = 14;
    for (let i = 0; i <= domeSegs; i++) {
      const a = (i / domeSegs) * Math.PI;
      crownPts.push([Math.cos(a) * -0.35 * H, brimCenterY + Math.sin(a) * 0.34 * H]);
    }
    addOutlinedPart(hatGroup, crownPts, 0x1a1a1f, outlineMat, 0.002, hatOutlineMeshes, hatRimMeshes, contours);

    // Thin dark ribbon band
    const band = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68 * H, 0.055 * H),
      makeInkMaterial(0x34343d, { offsetFactor: -2, offsetUnits: -2 })
    );
    band.position.set(0, brimCenterY + 0.042 * H, 0.003);
    hatGroup.add(band);

    // Narrow curled brim (1.00 H total width, curled upward at tips)
    const brimPts = [
      [-0.50 * H, brimCenterY + 0.065 * H],
      [-0.44 * H, brimCenterY - 0.015 * H],
      [-0.22 * H, brimCenterY - 0.028 * H],
      [0.22 * H, brimCenterY - 0.028 * H],
      [0.44 * H, brimCenterY - 0.015 * H],
      [0.50 * H, brimCenterY + 0.065 * H],
      [0.45 * H, brimCenterY + 0.078 * H],
      [0.39 * H, brimCenterY + 0.022 * H],
      [0.20 * H, brimCenterY + 0.020 * H],
      [-0.20 * H, brimCenterY + 0.020 * H],
      [-0.39 * H, brimCenterY + 0.022 * H],
      [-0.45 * H, brimCenterY + 0.078 * H],
    ];
    addOutlinedPart(hatGroup, brimPts, 0x1a1a1f, outlineMat, 0.004, hatOutlineMeshes, hatRimMeshes, contours);
  } else if (hatKey === 'rangerhat') {
    // Classic US park-ranger campaign hat ("Montana peak"): wide flat stiff brim, 4-dent pinched crown, tan felt #b08a52, dark band
    const brimCenterY = 0.3864 * H + wigLift;
    const feltColor = 0xb08a52;
    const crownPts = [
      [-0.32 * H, brimCenterY],
      [0.32 * H, brimCenterY],
      [0.24 * H, brimCenterY + 0.34 * H],
      [0.16 * H, brimCenterY + 0.40 * H],
      [0.07 * H, brimCenterY + 0.33 * H],
      [0.00 * H, brimCenterY + 0.45 * H],
      [-0.07 * H, brimCenterY + 0.33 * H],
      [-0.16 * H, brimCenterY + 0.40 * H],
      [-0.24 * H, brimCenterY + 0.34 * H],
    ];
    addOutlinedPart(hatGroup, crownPts, feltColor, outlineMat, 0.001, hatOutlineMeshes, hatRimMeshes, contours);

    // Subtle dent crease shading on the front face so the 4-dent Montana peak reads at WS
    const creaseMat = makeInkMaterial(0x8a6738, { offsetFactor: -1.6, offsetUnits: -1.6 });
    for (const sx of [-1, 1]) {
      const dentShape = new THREE.Shape();
      dentShape.moveTo(sx * 0.03 * H, brimCenterY + 0.14 * H);
      dentShape.lineTo(sx * 0.14 * H, brimCenterY + 0.13 * H);
      dentShape.lineTo(sx * 0.15 * H, brimCenterY + 0.37 * H);
      dentShape.lineTo(sx * 0.07 * H, brimCenterY + 0.32 * H);
      dentShape.closePath();
      const dentMesh = new THREE.Mesh(new THREE.ShapeGeometry(dentShape), creaseMat);
      dentMesh.position.z = 0.0014;
      hatGroup.add(dentMesh);
    }

    // Dark ribbon band
    const band = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62 * H, 0.068 * H),
      makeInkMaterial(0x2b2118, { offsetFactor: -2, offsetUnits: -2 })
    );
    band.position.set(0, brimCenterY + 0.055 * H, 0.002);
    hatGroup.add(band);

    // Wide flat stiff brim (1.36 H total width)
    const brimPts = [
      [-0.68 * H, brimCenterY - 0.028 * H],
      [0.68 * H, brimCenterY - 0.028 * H],
      [0.66 * H, brimCenterY + 0.028 * H],
      [-0.66 * H, brimCenterY + 0.028 * H],
    ];
    addOutlinedPart(hatGroup, brimPts, feltColor, outlineMat, 0.003, hatOutlineMeshes, hatRimMeshes, contours);
  } else if (hatKey === 'stewcap') {
    // Small off-white (#f4f1ea) frilled stewardess cap sitting on top of the head
    const yBase = 0.405 * H + wigLift;
    const capWhite = 0xf4f1ea;
    const pleatMat = makeInkMaterial(0xd8d2c4, { offsetFactor: -1.8, offsetUnits: -1.8 });

    // Scalloped frill behind the front band
    const frillPts = [
      [-0.33 * H, yBase + 0.03 * H],
      [-0.36 * H, yBase + 0.11 * H],
      [-0.28 * H, yBase + 0.18 * H],
      [-0.21 * H, yBase + 0.145 * H],
      [-0.14 * H, yBase + 0.215 * H],
      [-0.07 * H, yBase + 0.175 * H],
      [0.00 * H, yBase + 0.235 * H],
      [0.07 * H, yBase + 0.175 * H],
      [0.14 * H, yBase + 0.215 * H],
      [0.21 * H, yBase + 0.145 * H],
      [0.28 * H, yBase + 0.18 * H],
      [0.36 * H, yBase + 0.11 * H],
      [0.33 * H, yBase + 0.03 * H],
    ];
    addOutlinedPart(hatGroup, frillPts, capWhite, outlineMat, 0.002, hatOutlineMeshes, hatRimMeshes, contours);

    // Subtle pleat lines between scallops
    for (const [px0, py0, px1, py1] of [
      [-0.19 * H, yBase + 0.08 * H, -0.21 * H, yBase + 0.145 * H],
      [-0.065 * H, yBase + 0.095 * H, -0.07 * H, yBase + 0.175 * H],
      [0.065 * H, yBase + 0.095 * H, 0.07 * H, yBase + 0.175 * H],
      [0.19 * H, yBase + 0.08 * H, 0.21 * H, yBase + 0.145 * H],
    ]) {
      addInkBar(hatGroup, px0, py0, px1, py1, 0.012 * H, pleatMat);
      hatGroup.children[hatGroup.children.length - 1].position.z = 0.0025;
    }

    // Crisp front band hugging the crown
    const bandPts = [
      [-0.31 * H, yBase - 0.01 * H],
      [0.00 * H, yBase + 0.008 * H],
      [0.31 * H, yBase - 0.01 * H],
      [0.29 * H, yBase + 0.088 * H],
      [0.00 * H, yBase + 0.106 * H],
      [-0.29 * H, yBase + 0.088 * H],
    ];
    addOutlinedPart(hatGroup, bandPts, capWhite, outlineMat, 0.0032, hatOutlineMeshes, hatRimMeshes, contours);
  } else if (hatKey === 'officercap') {
    // Peaked ship officer's cap: off-white top (#f4f1ea), black band, black glossy visor, small gold badge
    const brimCenterY = 0.3864 * H + wigLift;
    const crownPts = [
      [-0.43 * H, brimCenterY],
      [0.43 * H, brimCenterY],
      [0.50 * H, brimCenterY + 0.25 * H],
      [0.22 * H, brimCenterY + 0.33 * H],
      [-0.22 * H, brimCenterY + 0.33 * H],
      [-0.50 * H, brimCenterY + 0.25 * H],
    ];
    addOutlinedPart(hatGroup, crownPts, 0xf4f1ea, outlineMat, 0.001, hatOutlineMeshes, hatRimMeshes, contours);

    const band = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85 * H, 0.075 * H),
      makeInkMaterial(0x16181e, { offsetFactor: -2, offsetUnits: -2 })
    );
    band.position.set(0, brimCenterY + 0.052 * H, 0.002);
    hatGroup.add(band);

    const visorPts = [
      [-0.46 * H, brimCenterY - 0.018 * H],
      [0.00 * H, brimCenterY - 0.064 * H],
      [0.46 * H, brimCenterY - 0.018 * H],
      [0.42 * H, brimCenterY + 0.024 * H],
      [-0.42 * H, brimCenterY + 0.024 * H],
    ];
    const visorMesh = addOutlinedPart(hatGroup, visorPts, 0x111217, outlineMat, 0.003, hatOutlineMeshes, hatRimMeshes, contours);
    visorMesh.material.dispose();
    visorMesh.material = gloss({ base: '#111217', roughness: 0.12, clearcoat: 1 });

    // Subtle specular sheen bar on the patent-leather visor
    const glint = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32 * H, 0.014 * H),
      makeInkMaterial(0x5c687a, { offsetFactor: -2.4, offsetUnits: -2.4 })
    );
    glint.position.set(-0.08 * H, brimCenterY - 0.016 * H, 0.0035);
    glint.rotation.z = -0.05;
    hatGroup.add(glint);

    // Small gold officer badge
    const badgeOut = new THREE.Mesh(
      new THREE.CircleGeometry(0.058 * H, 14),
      makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2.3, offsetUnits: -2.3 })
    );
    badgeOut.position.set(0, brimCenterY + 0.175 * H, 0.0022);
    const badgeGold = new THREE.Mesh(
      new THREE.CircleGeometry(0.044 * H, 14),
      gloss({ base: '#e8b84a', metal: 1 })
    );
    badgeGold.position.set(0, brimCenterY + 0.175 * H, 0.0025);
    hatGroup.add(badgeOut, badgeGold);
  } else if (hatKey === 'brodie') {
    // WW1 round steel Brodie helmet, olive green
    const brimCenterY = 0.375 * H + wigLift;
    const olive = 0x6c7146;
    const domePts = [];
    const domeSegs = 18;
    for (let i = 0; i <= domeSegs; i++) {
      const a = (i / domeSegs) * Math.PI;
      domePts.push([Math.cos(a) * -0.38 * H, brimCenterY + Math.sin(a) * 0.23 * H]);
    }
    addOutlinedPart(hatGroup, domePts, olive, outlineMat, 0.001, hatOutlineMeshes, hatRimMeshes, contours);

    // Subtle steel highlight arc on upper-left dome
    const sheenMat = makeInkMaterial(0x8d9362, { offsetFactor: -1.8, offsetUnits: -1.8 });
    const sheen = new THREE.Mesh(new THREE.CircleGeometry(0.068 * H, 16), sheenMat);
    sheen.scale.set(1.5, 0.55, 1);
    sheen.rotation.z = 0.32;
    sheen.position.set(-0.14 * H, brimCenterY + 0.145 * H, 0.0018);
    hatGroup.add(sheen);

    // Wide shallow pressed-steel rim
    const brimPts = [
      [-0.58 * H, brimCenterY - 0.036 * H],
      [-0.24 * H, brimCenterY - 0.022 * H],
      [0.24 * H, brimCenterY - 0.022 * H],
      [0.58 * H, brimCenterY - 0.036 * H],
      [0.57 * H, brimCenterY + 0.012 * H],
      [0.24 * H, brimCenterY + 0.030 * H],
      [-0.24 * H, brimCenterY + 0.030 * H],
      [-0.57 * H, brimCenterY + 0.012 * H],
    ];
    addOutlinedPart(hatGroup, brimPts, 0x62673e, outlineMat, 0.003, hatOutlineMeshes, hatRimMeshes, contours);

    // Small steel rivet on front rim
    const rivet = new THREE.Mesh(
      new THREE.CircleGeometry(0.016 * H, 12),
      makeInkMaterial(0x3a3d24, { offsetFactor: -2.2, offsetUnits: -2.2 })
    );
    rivet.position.set(0.24 * H, brimCenterY - 0.002 * H, 0.0036);
    hatGroup.add(rivet);
  } else if (hatKey === 'stahlhelm') {
    // Coal-scuttle steel helmet, field grey, with front visor above brow line
    const lift = wigLift;
    const fieldGrey = 0x5c665a;
    const helmPts = [
      [-0.44 * H, 0.290 * H + lift],
      [0.00 * H, 0.305 * H + lift],
      [0.44 * H, 0.290 * H + lift],
      [0.55 * H, 0.245 * H + lift],
      [0.52 * H, 0.330 * H + lift],
      [0.45 * H, 0.430 * H + lift],
      [0.39 * H, 0.560 * H + lift],
      [0.24 * H, 0.665 * H + lift],
      [0.00 * H, 0.700 * H + lift],
      [-0.24 * H, 0.665 * H + lift],
      [-0.39 * H, 0.560 * H + lift],
      [-0.45 * H, 0.430 * H + lift],
      [-0.52 * H, 0.330 * H + lift],
      [-0.55 * H, 0.245 * H + lift],
    ];
    addOutlinedPart(hatGroup, helmPts, fieldGrey, outlineMat, 0.002, hatOutlineMeshes, hatRimMeshes, contours);

    // Visor shadow ridge + crown steel gleam + side vent lug
    const visorBand = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84 * H, 0.036 * H),
      makeInkMaterial(0x41483f, { offsetFactor: -1.9, offsetUnits: -1.9 })
    );
    visorBand.position.set(0, 0.312 * H + lift, 0.0026);
    const sheen = new THREE.Mesh(
      new THREE.CircleGeometry(0.072 * H, 16),
      makeInkMaterial(0x7e8a7c, { offsetFactor: -1.9, offsetUnits: -1.9 })
    );
    sheen.scale.set(1.4, 0.55, 1);
    sheen.rotation.z = 0.28;
    sheen.position.set(-0.15 * H, 0.565 * H + lift, 0.0026);
    const lug = new THREE.Mesh(
      new THREE.CircleGeometry(0.020 * H, 12),
      makeInkMaterial(0x363c35, { offsetFactor: -2.1, offsetUnits: -2.1 })
    );
    lug.position.set(0.39 * H, 0.425 * H + lift, 0.0028);
    hatGroup.add(visorBand, sheen, lug);
  } else if (hatKey === 'campaign') {
    // Wide-brim olive-khaki drill-sergeant hat with 4-dent pinched crown and cord
    const brimCenterY = 0.3864 * H + wigLift;
    const feltColor = 0x767048;
    const crownPts = [
      [-0.32 * H, brimCenterY],
      [0.32 * H, brimCenterY],
      [0.24 * H, brimCenterY + 0.34 * H],
      [0.16 * H, brimCenterY + 0.40 * H],
      [0.07 * H, brimCenterY + 0.33 * H],
      [0.00 * H, brimCenterY + 0.45 * H],
      [-0.07 * H, brimCenterY + 0.33 * H],
      [-0.16 * H, brimCenterY + 0.40 * H],
      [-0.24 * H, brimCenterY + 0.34 * H],
    ];
    addOutlinedPart(hatGroup, crownPts, feltColor, outlineMat, 0.001, hatOutlineMeshes, hatRimMeshes, contours);

    const creaseMat = makeInkMaterial(0x524d30, { offsetFactor: -1.6, offsetUnits: -1.6 });
    for (const sx of [-1, 1]) {
      const dentShape = new THREE.Shape();
      dentShape.moveTo(sx * 0.03 * H, brimCenterY + 0.14 * H);
      dentShape.lineTo(sx * 0.14 * H, brimCenterY + 0.13 * H);
      dentShape.lineTo(sx * 0.15 * H, brimCenterY + 0.37 * H);
      dentShape.lineTo(sx * 0.07 * H, brimCenterY + 0.32 * H);
      dentShape.closePath();
      const dentMesh = new THREE.Mesh(new THREE.ShapeGeometry(dentShape), creaseMat);
      dentMesh.position.z = 0.0014;
      hatGroup.add(dentMesh);
    }

    const band = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62 * H, 0.068 * H),
      makeInkMaterial(0x2d261d, { offsetFactor: -2, offsetUnits: -2 })
    );
    band.position.set(0, brimCenterY + 0.055 * H, 0.002);
    hatGroup.add(band);

    // Thin pale-blue cord & twin keeper tips
    const cordMat = makeInkMaterial(0x88adc4, { offsetFactor: -2.2, offsetUnits: -2.2 });
    const cord = new THREE.Mesh(new THREE.PlaneGeometry(0.62 * H, 0.018 * H), cordMat);
    cord.position.set(0, brimCenterY + 0.038 * H, 0.0024);
    hatGroup.add(cord);
    for (const sx of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.CircleGeometry(0.018 * H, 10), cordMat);
      tip.position.set(0.11 * H + sx * 0.035 * H, brimCenterY - 0.006 * H, 0.0034);
      hatGroup.add(tip);
    }

    const brimPts = [
      [-0.66 * H, brimCenterY - 0.028 * H],
      [0.66 * H, brimCenterY - 0.028 * H],
      [0.64 * H, brimCenterY + 0.028 * H],
      [-0.64 * H, brimCenterY + 0.028 * H],
    ];
    addOutlinedPart(hatGroup, brimPts, feltColor, outlineMat, 0.003, hatOutlineMeshes, hatRimMeshes, contours);
  }

  if (hairKey === 'sidepart' || hairKey === 'greysidepart') {
    // Swept side-parted hair helmet on upper head
    const hairColor = hairKey === 'greysidepart' ? 0x9a9a9a : 0x6b4226;
    const hairPts = [
      [-0.49 * H, 0.12 * H],
      [-0.50 * H, 0.26 * H],
      [-0.40 * H, 0.43 * H],
      [-0.14 * H, 0.52 * H],
      [0.22 * H, 0.51 * H],
      [0.45 * H, 0.39 * H],
      [0.50 * H, 0.18 * H],
      [0.43 * H, 0.16 * H],
      [0.34 * H, 0.32 * H],
      [0.06 * H, 0.30 * H],
      [-0.12 * H, 0.38 * H],
      [-0.36 * H, 0.29 * H],
      [-0.44 * H, 0.12 * H],
    ];
    addOutlinedPart(group, hairPts, hairColor, outlineMat, 0.001, outlineMeshes, rimMeshes, contours);
  } else if (hairKey === 'tuft') {
    // Hair cap with prominent cowlick tuft on top (as in ref 11)
    const tuftPts = [
      [-0.49 * H, 0.12 * H],
      [-0.48 * H, 0.28 * H],
      [-0.32 * H, 0.43 * H],
      [-0.10 * H, 0.48 * H],
      [-0.08 * H, 0.67 * H],
      [0.05 * H, 0.72 * H],
      [0.10 * H, 0.56 * H],
      [0.08 * H, 0.48 * H],
      [0.34 * H, 0.42 * H],
      [0.48 * H, 0.26 * H],
      [0.49 * H, 0.12 * H],
      [0.41 * H, 0.16 * H],
      [0.28 * H, 0.33 * H],
      [0.02 * H, 0.36 * H],
      [-0.28 * H, 0.33 * H],
      [-0.42 * H, 0.16 * H],
    ];
    addOutlinedPart(group, tuftPts, 0x6b4226, outlineMat, 0.001, outlineMeshes, rimMeshes, contours);
  } else if (hairKey === 'periwig') {
    // White powdered 18th-century wig: smooth top, two rolled curls over each ear, ribbon-tied queue at back
    const wigColor = 0xebe7dc;
    const wigPts = [
      [-0.47 * H, -0.10 * H],
      [-0.56 * H, -0.02 * H],
      [-0.53 * H, 0.06 * H],
      [-0.57 * H, 0.15 * H],
      [-0.50 * H, 0.27 * H],
      [-0.38 * H, 0.44 * H],
      [-0.14 * H, 0.52 * H],
      [0.14 * H, 0.52 * H],
      [0.38 * H, 0.44 * H],
      [0.50 * H, 0.27 * H],
      [0.57 * H, 0.15 * H],
      [0.53 * H, 0.06 * H],
      [0.56 * H, -0.02 * H],
      [0.47 * H, -0.10 * H],
      [0.42 * H, 0.14 * H],
      [0.34 * H, 0.28 * H],
      [0, 0.26 * H],
      [-0.34 * H, 0.28 * H],
      [-0.42 * H, 0.14 * H],
    ];
    addOutlinedPart(group, wigPts, wigColor, outlineMat, 0.001, outlineMeshes, rimMeshes, contours);

    // Rolled curl lines over each ear so it reads as a wig at 60 px
    const curlMat = makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2.0, offsetUnits: -2.0 });
    for (const s of [-1, 1]) {
      for (const cy of [0.13 * H, -0.02 * H]) {
        const curl = new THREE.Mesh(new THREE.PlaneGeometry(0.11 * H, 0.022 * H), curlMat);
        curl.position.set(s * 0.49 * H, cy, 0.0018);
        curl.rotation.z = s * -0.15;
        group.add(curl);
      }
    }

    // Short ribbon-tied queue at the back/bottom
    const queuePts = [
      [-0.11 * H, -0.40 * H],
      [0.11 * H, -0.40 * H],
      [0.08 * H, -0.60 * H],
      [-0.08 * H, -0.60 * H],
    ];
    addOutlinedPart(group, queuePts, wigColor, outlineMat, -0.004, outlineMeshes, rimMeshes, contours);
    const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.18 * H, 0.042 * H), curlMat);
    ribbon.position.set(0, -0.47 * H, -0.0032);
    group.add(ribbon);
  } else if (hairKey === 'pouf') {
    // Marie Antoinette tall powdered pouf (~0.55 m = 1.10 H above head), blue ribbon, pearls, white ostrich feather
    const wigColor = 0xebe7dc;
    const poufPts = [
      [-0.48 * H, -0.04 * H],
      [-0.55 * H, 0.10 * H],
      [-0.52 * H, 0.28 * H],
      [-0.50 * H, 0.62 * H],
      [-0.42 * H, 1.02 * H],
      [-0.24 * H, 1.36 * H],
      [0, 1.48 * H],
      [0.24 * H, 1.36 * H],
      [0.42 * H, 1.02 * H],
      [0.50 * H, 0.62 * H],
      [0.52 * H, 0.28 * H],
      [0.55 * H, 0.10 * H],
      [0.48 * H, -0.04 * H],
      [0.42 * H, 0.16 * H],
      [0.32 * H, 0.29 * H],
      [0, 0.27 * H],
      [-0.32 * H, 0.29 * H],
      [-0.42 * H, 0.16 * H],
    ];
    addOutlinedPart(group, poufPts, wigColor, outlineMat, 0.001, outlineMeshes, rimMeshes, contours);

    // Pale-blue ribbon band & bow
    const ribbonMat = makeInkMaterial(0x8ec5e8, { offsetFactor: -2.0, offsetUnits: -2.0 });
    const band = new THREE.Mesh(new THREE.PlaneGeometry(0.94 * H, 0.08 * H), ribbonMat);
    band.position.set(0, 0.56 * H, 0.0016);
    group.add(band);
    const bowPts = [
      [-0.28 * H, 0.66 * H],
      [-0.12 * H, 0.58 * H],
      [-0.28 * H, 0.50 * H],
    ];
    addOutlinedPart(group, bowPts, 0x8ec5e8, outlineMat, 0.002, outlineMeshes, rimMeshes, contours);

    // Pearl strings draped across the front of the pouf
    const pearlInk = makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2.1, offsetUnits: -2.1 });
    const pearlFill = makeInkMaterial(0xf7f5ee, { offsetFactor: -2.2, offsetUnits: -2.2 });
    for (const rowY of [0.84 * H, 1.06 * H]) {
      for (let i = -3; i <= 3; i++) {
        const px = i * 0.095 * H;
        const sag = (1 - (i * i) / 10) * -0.06 * H;
        const pOut = new THREE.Mesh(new THREE.CircleGeometry(0.026 * H, 10), pearlInk);
        pOut.position.set(px, rowY + sag, 0.0018);
        const pIn = new THREE.Mesh(new THREE.CircleGeometry(0.019 * H, 10), pearlFill);
        pIn.position.set(px, rowY + sag, 0.002);
        group.add(pOut, pIn);
      }
    }

    // White ostrich feather rising from top-right of the pouf
    const featherPts = [
      [0.08 * H, 1.32 * H],
      [0.18 * H, 1.54 * H],
      [0.34 * H, 1.72 * H],
      [0.44 * H, 1.66 * H],
      [0.32 * H, 1.48 * H],
      [0.16 * H, 1.28 * H],
    ];
    addOutlinedPart(group, featherPts, 0xf5f3ec, outlineMat, 0.0005, outlineMeshes, rimMeshes, contours);
  } else if (hairKey === 'hitlerhair') {
    // Flat, glossy black hair parted on the left (-X), combed across, with one lock falling over the right forehead (+X)
    const hairPts = [
      [-0.48 * H, 0.14 * H],
      [-0.49 * H, 0.27 * H],
      [-0.39 * H, 0.42 * H],
      [-0.26 * H, 0.46 * H],
      [-0.22 * H, 0.41 * H],
      [-0.14 * H, 0.49 * H],
      [0.16 * H, 0.50 * H],
      [0.42 * H, 0.41 * H],
      [0.50 * H, 0.24 * H],
      [0.46 * H, 0.14 * H],
      [0.38 * H, 0.27 * H],
      [0.28 * H, 0.32 * H],
      [0.22 * H, 0.21 * H],
      [0.13 * H, 0.33 * H],
      [-0.16 * H, 0.35 * H],
      [-0.26 * H, 0.32 * H],
      [-0.38 * H, 0.26 * H],
      [-0.44 * H, 0.14 * H],
    ];
    // flat ink black: a glossy coat reflects the warm env map and reads brown
    addOutlinedPart(group, hairPts, 0x141418, outlineMat, 0.001, outlineMeshes, rimMeshes, contours);
  } else if (hairKey === 'curly') {
    // Short black curly hair (small curls): shows under bowler hat on the sides and across crown on a bare head
    const curlPts = [
      [-0.50 * H, 0.05 * H],
      [-0.55 * H, 0.13 * H],
      [-0.51 * H, 0.21 * H],
      [-0.54 * H, 0.29 * H],
      [-0.45 * H, 0.36 * H],
      [-0.38 * H, 0.46 * H],
      [-0.26 * H, 0.48 * H],
      [-0.14 * H, 0.52 * H],
      [0.0, 0.50 * H],
      [0.14 * H, 0.52 * H],
      [0.26 * H, 0.48 * H],
      [0.38 * H, 0.46 * H],
      [0.45 * H, 0.36 * H],
      [0.54 * H, 0.29 * H],
      [0.51 * H, 0.21 * H],
      [0.55 * H, 0.13 * H],
      [0.50 * H, 0.05 * H],
      [0.44 * H, 0.13 * H],
      [0.40 * H, 0.26 * H],
      [0.26 * H, 0.32 * H],
      [0.0, 0.33 * H],
      [-0.26 * H, 0.32 * H],
      [-0.40 * H, 0.26 * H],
      [-0.44 * H, 0.13 * H],
    ];
    addOutlinedPart(group, curlPts, 0x1c1c20, outlineMat, 0.001, outlineMeshes, rimMeshes, contours);
  } else if (hairKey === 'stewbun') {
    // Dark brown (#3b2a20) hair parted in the middle with a low bun peeking at the back/nape
    const hairColor = 0x3b2a20;
    const bunPts = [];
    const bunCx = -0.44 * H;
    const bunCy = -0.24 * H;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      bunPts.push([bunCx + Math.cos(a) * 0.165 * H, bunCy + Math.sin(a) * 0.15 * H]);
    }
    addOutlinedPart(group, bunPts, hairColor, outlineMat, -0.005, outlineMeshes, rimMeshes, contours);

    // Inner coil ring inside the bun so it reads as coiled hair
    const coilMat = makeInkMaterial(0x221711, { offsetFactor: -1.8, offsetUnits: -1.8 });
    addInkBar(group, bunCx - 0.07 * H, bunCy + 0.04 * H, bunCx - 0.02 * H, bunCy - 0.05 * H, 0.016 * H, coilMat);
    group.children[group.children.length - 1].position.z = -0.0044;

    const stewHairPts = [
      [-0.47 * H, -0.18 * H],
      [-0.53 * H, 0.02 * H],
      [-0.52 * H, 0.24 * H],
      [-0.42 * H, 0.42 * H],
      [-0.20 * H, 0.515 * H],
      [0.00 * H, 0.485 * H],
      [0.20 * H, 0.515 * H],
      [0.42 * H, 0.42 * H],
      [0.52 * H, 0.24 * H],
      [0.53 * H, 0.02 * H],
      [0.47 * H, -0.18 * H],
      [0.42 * H, -0.14 * H],
      [0.43 * H, 0.08 * H],
      [0.36 * H, 0.25 * H],
      [0.18 * H, 0.33 * H],
      [0.00 * H, 0.285 * H],
      [-0.18 * H, 0.33 * H],
      [-0.36 * H, 0.25 * H],
      [-0.43 * H, 0.08 * H],
      [-0.42 * H, -0.14 * H],
    ];
    addOutlinedPart(group, stewHairPts, hairColor, outlineMat, 0.001, outlineMeshes, rimMeshes, contours);

    // Center part line and soft side-sweep wave marks
    const partMat = makeInkMaterial(0x20150f, { offsetFactor: -2.0, offsetUnits: -2.0 });
    addInkBar(group, 0, 0.29 * H, 0, 0.485 * H, 0.018 * H, partMat);
    group.children[group.children.length - 1].position.z = 0.0018;
    addInkBar(group, -0.03 * H, 0.39 * H, -0.28 * H, 0.36 * H, 0.014 * H, partMat);
    group.children[group.children.length - 1].position.z = 0.0018;
    addInkBar(group, 0.03 * H, 0.39 * H, 0.28 * H, 0.36 * H, 0.014 * H, partMat);
    group.children[group.children.length - 1].position.z = 0.0018;
  } else if (hairKey === 'blondtuft') {
    // Spiky yellow hair tuft peeking out cleanly from under a hat brim (tips stay above brow line)
    const tuftPts = [
      [-0.45 * H, 0.22 * H],
      [-0.47 * H, 0.31 * H],
      [-0.36 * H, 0.43 * H],
      [-0.12 * H, 0.50 * H],
      [0.14 * H, 0.50 * H],
      [0.37 * H, 0.43 * H],
      [0.47 * H, 0.30 * H],
      [0.45 * H, 0.21 * H],
      [0.34 * H, 0.31 * H],
      [0.24 * H, 0.265 * H],
      [0.14 * H, 0.325 * H],
      [0.02 * H, 0.258 * H],
      [-0.08 * H, 0.325 * H],
      [-0.20 * H, 0.262 * H],
      [-0.31 * H, 0.320 * H],
    ];
    addOutlinedPart(group, tuftPts, 0xf2c641, outlineMat, 0.001, outlineMeshes, rimMeshes, contours);
  } else if (hairKey === 'curlybrown') {
    // Rich brown curly hair framing crown & temples (visible bare or peeking under helmets/hats)
    const curlPts = [
      [-0.50 * H, 0.02 * H],
      [-0.56 * H, 0.10 * H],
      [-0.52 * H, 0.19 * H],
      [-0.55 * H, 0.28 * H],
      [-0.46 * H, 0.36 * H],
      [-0.39 * H, 0.46 * H],
      [-0.26 * H, 0.49 * H],
      [-0.14 * H, 0.53 * H],
      [0.00 * H, 0.51 * H],
      [0.14 * H, 0.53 * H],
      [0.26 * H, 0.49 * H],
      [0.39 * H, 0.46 * H],
      [0.46 * H, 0.36 * H],
      [0.55 * H, 0.28 * H],
      [0.52 * H, 0.19 * H],
      [0.56 * H, 0.10 * H],
      [0.50 * H, 0.02 * H],
      [0.43 * H, 0.12 * H],
      [0.40 * H, 0.26 * H],
      [0.26 * H, 0.32 * H],
      [0.00 * H, 0.33 * H],
      [-0.26 * H, 0.32 * H],
      [-0.40 * H, 0.26 * H],
      [-0.43 * H, 0.12 * H],
    ];
    addOutlinedPart(group, curlPts, 0x6b4226, outlineMat, 0.001, outlineMeshes, rimMeshes, contours);
    const curlLineMat = makeInkMaterial(0x422512, { offsetFactor: -1.9, offsetUnits: -1.9 });
    for (const s of [-1, 1]) {
      addInkBar(group, s * 0.45 * H, 0.14 * H, s * 0.52 * H, 0.16 * H, 0.016 * H, curlLineMat);
      group.children[group.children.length - 1].position.z = 0.0016;
      addInkBar(group, s * 0.42 * H, 0.25 * H, s * 0.50 * H, 0.27 * H, 0.016 * H, curlLineMat);
      group.children[group.children.length - 1].position.z = 0.0016;
    }
  }
  // 'bald', 'baldshine', or none: leaves clean head silhouette

  return {
    group,
    hatGroup,
    hasHat: hatGroup.children.length > 0,
    outlineMeshes,
    rimMeshes,
    hatOutlineMeshes,
    hatRimMeshes,
    contours,
  };
}

function addInkBar(parent, x0, y0, x1, y1, thickness, mat) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 1e-5) return;
  const geo = new THREE.PlaneGeometry(len, thickness);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0);
  mesh.rotation.z = Math.atan2(dy, dx);
  parent.add(mesh);
}

export function createBodyDetails(def, bodyH, H) {
  const group = new THREE.Group();
  const h = bodyH * H;
  const extras = Array.isArray(def.extras) ? def.extras.map(normKey) : [];
  const has = (k) => extras.includes(k);
  const inkMat = makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2, offsetUnits: -2 });
  const strokeW = 0.024 * H;

  if (has('collar') || has('collarv') || has('suit') || has('coat')) {
    const whiteShirt = new THREE.Shape();
    whiteShirt.moveTo(-0.14 * H, h * 0.94);
    whiteShirt.lineTo(0.14 * H, h * 0.94);
    whiteShirt.lineTo(0, h * 0.72);
    whiteShirt.closePath();
    const shirtMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(whiteShirt),
      makeInkMaterial(0xfbfaf5, { offsetFactor: -1.5, offsetUnits: -1.5 })
    );
    shirtMesh.position.z = -0.0003;
    group.add(shirtMesh);

    addInkBar(group, -0.15 * H, h * 0.94, 0, h * 0.72, strokeW, inkMat);
    addInkBar(group, 0.15 * H, h * 0.94, 0, h * 0.72, strokeW, inkMat);
  }

  if (has('tie')) {
    const tieShape = new THREE.Shape();
    tieShape.moveTo(-0.04 * H, h * 0.74);
    tieShape.lineTo(0.04 * H, h * 0.74);
    tieShape.lineTo(0.055 * H, h * 0.44);
    tieShape.lineTo(0, h * 0.36);
    tieShape.lineTo(-0.055 * H, h * 0.44);
    tieShape.closePath();
    const tie = new THREE.Mesh(new THREE.ShapeGeometry(tieShape), inkMat);
    tie.position.z = 0.0002;
    group.add(tie);
  }

  if (has('buttons') || has('suit') || has('coat')) {
    const btnGeo = new THREE.CircleGeometry(0.025 * H, 14);
    for (let i = 0; i < 3; i++) {
      const btn = new THREE.Mesh(btnGeo, inkMat);
      btn.position.set(0, h * (0.62 - i * 0.14), 0.0002);
      group.add(btn);
    }
  }

  if (has('pocket') || has('suit') || has('coat')) {
    const px = 0.18 * H;
    const py = h * 0.68;
    const pw = 0.14 * H;
    const ph = 0.12 * H;
    addInkBar(group, px - pw * 0.5, py + ph * 0.5, px + pw * 0.5, py + ph * 0.5, strokeW * 0.85, inkMat);
    addInkBar(group, px - pw * 0.5, py - ph * 0.5, px + pw * 0.5, py - ph * 0.5, strokeW * 0.85, inkMat);
    addInkBar(group, px - pw * 0.5, py - ph * 0.5, px - pw * 0.5, py + ph * 0.5, strokeW * 0.85, inkMat);
    addInkBar(group, px + pw * 0.5, py - ph * 0.5, px + pw * 0.5, py + ph * 0.5, strokeW * 0.85, inkMat);
  }

  if (has('belt')) {
    const belt = new THREE.Mesh(new THREE.PlaneGeometry(0.86 * H, 0.09 * H), inkMat);
    belt.position.set(0, h * 0.24, 0.0002);
    group.add(belt);
    const buckle = new THREE.Mesh(
      new THREE.RingGeometry(0.032 * H, 0.052 * H, 4),
      makeInkMaterial(0xfbfaf5, { offsetFactor: -2.5, offsetUnits: -2.5 })
    );
    buckle.rotation.z = Math.PI / 4;
    buckle.position.set(0, h * 0.24, 0.0005);
    group.add(buckle);
  }

  if (has('badge')) {
    const badge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18 * H, 0.08 * H),
      makeInkMaterial(0xfbfaf5, { offsetFactor: -2, offsetUnits: -2 })
    );
    badge.position.set(-0.18 * H, h * 0.72, 0.0002);
    group.add(badge);
  }

  if (has('braces')) {
    const braceMat = makeInkMaterial(0x4a3b2c, { offsetFactor: -1.8, offsetUnits: -1.8 });
    for (const sx of [-0.15 * H, 0.15 * H]) {
      addInkBar(group, sx, h * 0.90, sx, h * 0.25, 0.042 * H, braceMat);
      const clip = new THREE.Mesh(
        new THREE.PlaneGeometry(0.055 * H, 0.045 * H),
        makeInkMaterial(0xd4a843, { offsetFactor: -2.2, offsetUnits: -2.2 })
      );
      clip.position.set(sx, h * 0.25, 0.0003);
      group.add(clip);
    }
  }

  if (has('bandolier')) {
    const leatherMat = makeInkMaterial(0x6b4423, { offsetFactor: -1.8, offsetUnits: -1.8 });
    addInkBar(group, -0.35 * H, h * 0.86, 0.35 * H, h * 0.24, 0.085 * H, inkMat);
    addInkBar(group, -0.35 * H, h * 0.86, 0.35 * H, h * 0.24, 0.062 * H, leatherMat);
    const brassMat = makeInkMaterial(0xd4a843, { offsetFactor: -2.3, offsetUnits: -2.3 });
    for (let i = 0; i < 6; i++) {
      const t = 0.16 + i * 0.135;
      const cx = THREE.MathUtils.lerp(-0.35 * H, 0.35 * H, t);
      const cy = THREE.MathUtils.lerp(h * 0.86, h * 0.24, t);
      const shell = new THREE.Mesh(new THREE.PlaneGeometry(0.026 * H, 0.068 * H), brassMat);
      shell.position.set(cx, cy, 0.0005);
      shell.rotation.z = -0.65;
      group.add(shell);
    }
  }

  if (has('binoculars')) {
    addInkBar(group, -0.14 * H, h * 0.94, 0, h * 0.64, strokeW * 0.7, inkMat);
    addInkBar(group, 0.14 * H, h * 0.94, 0, h * 0.64, strokeW * 0.7, inkMat);
    const bodyMat = makeInkMaterial(0x3b3f45, { offsetFactor: -2.2, offsetUnits: -2.2 });
    const bridge = new THREE.Mesh(new THREE.PlaneGeometry(0.12 * H, 0.045 * H), inkMat);
    bridge.position.set(0, h * 0.63, 0.0004);
    group.add(bridge);
    for (const sx of [-0.055 * H, 0.055 * H]) {
      const barrel = new THREE.Mesh(new THREE.PlaneGeometry(0.065 * H, 0.12 * H), bodyMat);
      barrel.position.set(sx, h * 0.61, 0.0006);
      group.add(barrel);
      const lens = new THREE.Mesh(
        new THREE.CircleGeometry(0.024 * H, 12),
        makeInkMaterial(0x6ea0b5, { offsetFactor: -2.4, offsetUnits: -2.4 })
      );
      lens.position.set(sx, h * 0.56, 0.0008);
      group.add(lens);
    }
  }

  if (has('medals')) {
    const ribbonColors = [0xc43b3b, 0x3b6dc4];
    const discColors = [0xd4a843, 0xc8cdd4];
    for (let i = 0; i < 2; i++) {
      const mx = (0.15 + i * 0.09) * H;
      const my = h * 0.72;
      const rib = new THREE.Mesh(
        new THREE.PlaneGeometry(0.048 * H, 0.06 * H),
        makeInkMaterial(ribbonColors[i], { offsetFactor: -2.1, offsetUnits: -2.1 })
      );
      rib.position.set(mx, my + 0.03 * H, 0.0003);
      group.add(rib);
      const discOut = new THREE.Mesh(new THREE.CircleGeometry(0.032 * H, 14), inkMat);
      discOut.position.set(mx, my - 0.018 * H, 0.0003);
      group.add(discOut);
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(0.024 * H, 14),
        makeInkMaterial(discColors[i], { offsetFactor: -2.3, offsetUnits: -2.3 })
      );
      disc.position.set(mx, my - 0.018 * H, 0.0005);
      group.add(disc);
    }
  }

  if (has('robe')) {
    const robeShape = new THREE.Shape();
    robeShape.moveTo(-0.34 * H, h * 0.96);
    robeShape.lineTo(0.34 * H, h * 0.96);
    robeShape.lineTo(0.54 * H, -0.26 * H);
    robeShape.lineTo(-0.54 * H, -0.26 * H);
    robeShape.closePath();
    const robeMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(robeShape),
      makeInkMaterial(0x1b1c22, { offsetFactor: -1.4, offsetUnits: -1.4 })
    );
    robeMesh.position.z = -0.0002;
    group.add(robeMesh);
    addInkBar(group, -0.34 * H, h * 0.96, -0.54 * H, -0.26 * H, strokeW, inkMat);
    addInkBar(group, 0.34 * H, h * 0.96, 0.54 * H, -0.26 * H, strokeW, inkMat);
    addInkBar(group, -0.54 * H, -0.26 * H, 0.54 * H, -0.26 * H, strokeW, inkMat);
    addInkBar(group, 0, h * 0.88, 0, -0.26 * H, strokeW * 0.7, inkMat);

    // White collar tabs
    const tabMat = makeInkMaterial(0xfbfaf5, { offsetFactor: -2.0, offsetUnits: -2.0 });
    for (const sx of [-0.075 * H, 0.075 * H]) {
      const tab = new THREE.Mesh(new THREE.PlaneGeometry(0.10 * H, 0.17 * H), tabMat);
      tab.position.set(sx, h * 0.86, 0.0004);
      tab.rotation.z = sx < 0 ? 0.12 : -0.12;
      group.add(tab);
    }
  }

  if (has('sleeves')) {
    const sleeveMat = makeInkMaterial(0xf4efe2, { offsetFactor: -1.7, offsetUnits: -1.7 });
    for (const s of [-1, 1]) {
      const sx = s * 0.38 * H;
      const sy = h * 0.72;
      const sleeve = new THREE.Mesh(new THREE.PlaneGeometry(0.18 * H, 0.16 * H), sleeveMat);
      sleeve.position.set(sx, sy, 0.0003);
      sleeve.rotation.z = s * -0.25;
      group.add(sleeve);
      addInkBar(group, sx - 0.09 * H, sy - 0.07 * H, sx + 0.09 * H, sy - 0.07 * H, strokeW * 0.85, inkMat);
    }
  }

  if (has('apron')) {
    // White bar apron from waist to knees (sits in front of legs at z = 0.003 + 0.002 = 0.005)
    const waistY = h * 0.46;
    const kneeY = -0.42 * H;
    const apronShape = new THREE.Shape();
    apronShape.moveTo(-0.42 * H, waistY);
    apronShape.lineTo(0.42 * H, waistY);
    apronShape.lineTo(0.46 * H, kneeY);
    apronShape.lineTo(-0.46 * H, kneeY);
    apronShape.closePath();
    const apronMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(apronShape),
      makeInkMaterial(0xf5f2e8, { offsetFactor: -2.2, offsetUnits: -2.2 })
    );
    apronMesh.position.z = 0.003;
    group.add(apronMesh);

    const apronInk = new THREE.Group();
    apronInk.position.z = 0.0035;
    addInkBar(apronInk, -0.42 * H, waistY, 0.42 * H, waistY, strokeW * 1.05, inkMat);
    addInkBar(apronInk, -0.42 * H, waistY, -0.46 * H, kneeY, strokeW * 0.9, inkMat);
    addInkBar(apronInk, 0.42 * H, waistY, 0.46 * H, kneeY, strokeW * 0.9, inkMat);
    addInkBar(apronInk, -0.46 * H, kneeY, 0.46 * H, kneeY, strokeW * 0.9, inkMat);
    addInkBar(apronInk, -0.42 * H, waistY - 0.04 * H, 0.42 * H, waistY - 0.04 * H, strokeW * 0.6, inkMat);
    group.add(apronInk);
  }

  if (has('cardigan')) {
    // Mustard knit cardigan with V-neck undershirt, placket, buttons, and pockets
    const shirtShape = new THREE.Shape();
    shirtShape.moveTo(-0.14 * H, h * 0.94);
    shirtShape.lineTo(0.14 * H, h * 0.94);
    shirtShape.lineTo(0, h * 0.64);
    shirtShape.closePath();
    const shirtMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(shirtShape),
      makeInkMaterial(0xfbfaf5, { offsetFactor: -1.5, offsetUnits: -1.5 })
    );
    shirtMesh.position.z = -0.0002;
    group.add(shirtMesh);

    const knitMat = makeInkMaterial(0xd49b24, { offsetFactor: -1.6, offsetUnits: -1.6 });
    for (const s of [-1, 1]) {
      const panel = new THREE.Shape();
      panel.moveTo(s * 0.14 * H, h * 0.94);
      panel.lineTo(s * 0.38 * H, h * 0.86);
      panel.lineTo(s * 0.44 * H, h * 0.16);
      panel.lineTo(0, h * 0.16);
      panel.lineTo(0, h * 0.64);
      panel.closePath();
      const pMesh = new THREE.Mesh(new THREE.ShapeGeometry(panel), knitMat);
      pMesh.position.z = 0.0001;
      group.add(pMesh);

      addInkBar(group, s * 0.14 * H, h * 0.94, 0, h * 0.64, strokeW * 0.9, inkMat);
      const px = s * 0.22 * H;
      const py = h * 0.32;
      addInkBar(group, px - 0.08 * H, py + 0.06 * H, px + 0.08 * H, py + 0.06 * H, strokeW * 0.7, inkMat);
      addInkBar(group, px - 0.08 * H, py - 0.06 * H, px + 0.08 * H, py - 0.06 * H, strokeW * 0.7, inkMat);
      addInkBar(group, px - 0.08 * H, py - 0.06 * H, px - 0.08 * H, py + 0.06 * H, strokeW * 0.7, inkMat);
      addInkBar(group, px + 0.08 * H, py - 0.06 * H, px + 0.08 * H, py + 0.06 * H, strokeW * 0.7, inkMat);
    }
    addInkBar(group, 0, h * 0.64, 0, h * 0.16, strokeW * 0.75, inkMat);
    addInkBar(group, -0.44 * H, h * 0.16, 0.44 * H, h * 0.16, strokeW * 0.85, inkMat);

    const btnGeo = new THREE.CircleGeometry(0.026 * H, 12);
    for (let i = 0; i < 3; i++) {
      const btn = new THREE.Mesh(btnGeo, inkMat);
      btn.position.set(0.02 * H, h * (0.56 - i * 0.14), 0.0004);
      group.add(btn);
    }
  }

  if (has('bathrobe')) {
    // Maroon bathrobe with shawl collar and tied belt
    const robeShape = new THREE.Shape();
    robeShape.moveTo(-0.36 * H, h * 0.94);
    robeShape.lineTo(0.36 * H, h * 0.94);
    robeShape.lineTo(0.48 * H, -0.20 * H);
    robeShape.lineTo(-0.48 * H, -0.20 * H);
    robeShape.closePath();
    const robeMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(robeShape),
      makeInkMaterial(0x7c2230, { offsetFactor: -1.4, offsetUnits: -1.4 })
    );
    robeMesh.position.z = 0.0001;
    group.add(robeMesh);

    const collarShape = new THREE.Shape();
    collarShape.moveTo(-0.18 * H, h * 0.94);
    collarShape.lineTo(0.18 * H, h * 0.94);
    collarShape.lineTo(0, h * 0.62);
    collarShape.closePath();
    const undershirt = new THREE.Mesh(
      new THREE.ShapeGeometry(collarShape),
      makeInkMaterial(0xfbfaf5, { offsetFactor: -1.6, offsetUnits: -1.6 })
    );
    undershirt.position.z = 0.0003;
    group.add(undershirt);

    const lapelMat = makeInkMaterial(0x9a2f40, { offsetFactor: -1.8, offsetUnits: -1.8 });
    for (const s of [-1, 1]) {
      const lapel = new THREE.Shape();
      lapel.moveTo(s * 0.18 * H, h * 0.94);
      lapel.lineTo(s * 0.27 * H, h * 0.90);
      lapel.lineTo(s * 0.04 * H, h * 0.56);
      lapel.lineTo(0, h * 0.62);
      lapel.closePath();
      const lMesh = new THREE.Mesh(new THREE.ShapeGeometry(lapel), lapelMat);
      lMesh.position.z = 0.0005;
      group.add(lMesh);
    }

    addInkBar(group, -0.36 * H, h * 0.94, -0.48 * H, -0.20 * H, strokeW * 0.9, inkMat);
    addInkBar(group, 0.36 * H, h * 0.94, 0.48 * H, -0.20 * H, strokeW * 0.9, inkMat);
    addInkBar(group, -0.48 * H, -0.20 * H, 0.48 * H, -0.20 * H, strokeW * 0.9, inkMat);
    addInkBar(group, -0.18 * H, h * 0.94, 0, h * 0.62, strokeW * 0.85, inkMat);
    addInkBar(group, 0.18 * H, h * 0.94, 0, h * 0.62, strokeW * 0.85, inkMat);
    addInkBar(group, 0, h * 0.62, 0, -0.20 * H, strokeW * 0.7, inkMat);

    // Tied robe belt
    const beltMat = makeInkMaterial(0x5c1722, { offsetFactor: -2.0, offsetUnits: -2.0 });
    const belt = new THREE.Mesh(new THREE.PlaneGeometry(0.90 * H, 0.08 * H), beltMat);
    belt.position.set(0, h * 0.38, 0.0007);
    group.add(belt);
    addInkBar(group, -0.45 * H, h * 0.42, 0.45 * H, h * 0.42, strokeW * 0.6, inkMat);
    addInkBar(group, -0.45 * H, h * 0.34, 0.45 * H, h * 0.34, strokeW * 0.6, inkMat);
    addInkBar(group, -0.02 * H, h * 0.38, -0.10 * H, h * 0.14, 0.05 * H, beltMat);
    addInkBar(group, 0.02 * H, h * 0.38, 0.10 * H, h * 0.14, 0.05 * H, beltMat);
    const knot = new THREE.Mesh(new THREE.CircleGeometry(0.05 * H, 12), inkMat);
    knot.position.set(0, h * 0.38, 0.0009);
    group.add(knot);
  }

  if (has('chiton')) {
    // Knee-length cream Greek tunic with thin brown belt and shoulder drape
    const kneeY = -0.38 * H;
    const chitonShape = new THREE.Shape();
    chitonShape.moveTo(-0.35 * H, h * 0.95);
    chitonShape.lineTo(0.35 * H, h * 0.95);
    chitonShape.lineTo(0.46 * H, kneeY);
    chitonShape.lineTo(-0.46 * H, kneeY);
    chitonShape.closePath();
    const chitonMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(chitonShape),
      makeInkMaterial(0xf4ebd9, { offsetFactor: -1.4, offsetUnits: -1.4 })
    );
    chitonMesh.position.z = 0.0002;
    group.add(chitonMesh);

    // Subtle vertical pleat lines
    const pleatMat = makeInkMaterial(0xd6c7ab, { offsetFactor: -1.6, offsetUnits: -1.6 });
    for (const px of [-0.20 * H, 0, 0.20 * H]) {
      addInkBar(group, px * 0.75, h * 0.32, px, kneeY + 0.02 * H, strokeW * 0.45, pleatMat);
    }

    // Diagonal shoulder drape across chest
    const drapeShape = new THREE.Shape();
    drapeShape.moveTo(-0.35 * H, h * 0.95);
    drapeShape.lineTo(-0.14 * H, h * 0.95);
    drapeShape.lineTo(0.42 * H, h * 0.38);
    drapeShape.lineTo(0.40 * H, h * 0.22);
    drapeShape.closePath();
    const drapeMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(drapeShape),
      makeInkMaterial(0xe6d9be, { offsetFactor: -1.7, offsetUnits: -1.7 })
    );
    drapeMesh.position.z = 0.0004;
    group.add(drapeMesh);
    addInkBar(group, -0.35 * H, h * 0.95, 0.40 * H, h * 0.22, strokeW * 0.65, inkMat);
    addInkBar(group, -0.14 * H, h * 0.95, 0.42 * H, h * 0.38, strokeW * 0.55, inkMat);

    // Thin brown belt at waist
    const beltMat = makeInkMaterial(0x6b4423, { offsetFactor: -2.0, offsetUnits: -2.0 });
    const belt = new THREE.Mesh(new THREE.PlaneGeometry(0.84 * H, 0.048 * H), beltMat);
    belt.position.set(0, h * 0.34, 0.0007);
    group.add(belt);
    addInkBar(group, -0.42 * H, h * 0.364, 0.42 * H, h * 0.364, strokeW * 0.45, inkMat);
    addInkBar(group, -0.42 * H, h * 0.316, 0.42 * H, h * 0.316, strokeW * 0.45, inkMat);

    // Tunic outline bars
    addInkBar(group, -0.35 * H, h * 0.95, -0.46 * H, kneeY, strokeW * 0.85, inkMat);
    addInkBar(group, 0.35 * H, h * 0.95, 0.46 * H, kneeY, strokeW * 0.85, inkMat);
    addInkBar(group, -0.46 * H, kneeY, 0.46 * H, kneeY, strokeW * 0.85, inkMat);
  }

  if (has('frockcoat')) {
    // 18th-century knee-length coat in actor's color, gold-trimmed edges, wide cuffs, row of gold buttons
    const coatColor = def.color || '#d9a520';
    const coatMat = makeInkMaterial(coatColor, { offsetFactor: -1.4, offsetUnits: -1.4 });
    const goldMat = gloss({ base: '#e8b84a', metal: 1 });
    const kneeY = -0.38 * H;

    // Cream waistcoat / shirt visible at chest V
    const vestShape = new THREE.Shape();
    vestShape.moveTo(-0.15 * H, h * 0.95);
    vestShape.lineTo(0.15 * H, h * 0.95);
    vestShape.lineTo(0, h * 0.56);
    vestShape.closePath();
    const vestMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(vestShape),
      makeInkMaterial(0xf4efe2, { offsetFactor: -1.5, offsetUnits: -1.5 })
    );
    vestMesh.position.z = -0.0001;
    group.add(vestMesh);

    // Coat panels (flaring to knee-length skirt)
    for (const s of [-1, 1]) {
      const panel = new THREE.Shape();
      panel.moveTo(s * 0.14 * H, h * 0.95);
      panel.lineTo(s * 0.38 * H, h * 0.86);
      panel.lineTo(s * 0.48 * H, kneeY);
      panel.lineTo(s * 0.03 * H, kneeY);
      panel.lineTo(0, h * 0.56);
      panel.closePath();
      const pMesh = new THREE.Mesh(new THREE.ShapeGeometry(panel), coatMat);
      pMesh.position.z = 0.0001;
      group.add(pMesh);

      // Gold trim along front edge, hem, and wide cuff
      addInkBar(group, s * 0.14 * H, h * 0.95, 0, h * 0.56, strokeW * 0.85, goldMat);
      addInkBar(group, s * 0.03 * H, kneeY + 0.02 * H, s * 0.48 * H, kneeY + 0.02 * H, strokeW * 0.75, goldMat);
      addInkBar(group, s * 0.38 * H, h * 0.86, s * 0.48 * H, kneeY, strokeW * 0.85, inkMat);
      addInkBar(group, s * 0.03 * H, kneeY, s * 0.48 * H, kneeY, strokeW * 0.85, inkMat);

      // Wide flared cuff at lower side
      const cuff = new THREE.Mesh(new THREE.PlaneGeometry(0.14 * H, 0.11 * H), coatMat);
      cuff.position.set(s * 0.42 * H, h * 0.46, 0.0004);
      cuff.rotation.z = s * -0.18;
      group.add(cuff);
      addInkBar(group, s * 0.36 * H, h * 0.51, s * 0.48 * H, h * 0.51, strokeW * 0.7, goldMat);
    }

    // Row of gold buttons down the front
    const btnGeo = new THREE.CircleGeometry(0.026 * H, 12);
    for (let i = 0; i < 4; i++) {
      const btn = new THREE.Mesh(btnGeo, goldMat);
      btn.position.set(0.02 * H, h * (0.52 - i * 0.13), 0.0005);
      group.add(btn);
    }
  }

  if (has('cravat')) {
    // White lace neck cloth spilling from the collar
    const laceMat = makeInkMaterial(0xf5f2e8, { offsetFactor: -2.0, offsetUnits: -2.0 });
    const cravatShape = new THREE.Shape();
    cravatShape.moveTo(-0.12 * H, h * 0.96);
    cravatShape.lineTo(0.12 * H, h * 0.96);
    cravatShape.lineTo(0.09 * H, h * 0.74);
    cravatShape.lineTo(0.13 * H, h * 0.64);
    cravatShape.lineTo(0, h * 0.58);
    cravatShape.lineTo(-0.13 * H, h * 0.64);
    cravatShape.lineTo(-0.09 * H, h * 0.74);
    cravatShape.closePath();
    const cravatMesh = new THREE.Mesh(new THREE.ShapeGeometry(cravatShape), laceMat);
    cravatMesh.position.z = 0.0012;
    group.add(cravatMesh);
    addInkBar(group, -0.12 * H, h * 0.96, -0.13 * H, h * 0.64, strokeW * 0.65, inkMat);
    addInkBar(group, 0.12 * H, h * 0.96, 0.13 * H, h * 0.64, strokeW * 0.65, inkMat);
    addInkBar(group, -0.13 * H, h * 0.64, 0, h * 0.58, strokeW * 0.65, inkMat);
    addInkBar(group, 0.13 * H, h * 0.64, 0, h * 0.58, strokeW * 0.65, inkMat);
    addInkBar(group, -0.07 * H, h * 0.78, 0.07 * H, h * 0.78, strokeW * 0.45, inkMat);
    addInkBar(group, -0.09 * H, h * 0.68, 0.09 * H, h * 0.68, strokeW * 0.45, inkMat);
  }

  if (has('stripes')) {
    // Horizontal black & white prison stripes over the torso contour
    const stripeRows = 128;
    const stripeData = new Uint8Array(stripeRows * 4);
    const numBands = 9;
    for (let y = 0; y < stripeRows; y++) {
      const band = Math.floor((y / stripeRows) * numBands);
      const isBlack = band % 2 === 1;
      const v = isBlack ? 30 : 242;
      const idx = y * 4;
      stripeData[idx] = v;
      stripeData[idx + 1] = isBlack ? 32 : 239;
      stripeData[idx + 2] = isBlack ? 36 : 230;
      stripeData[idx + 3] = 255;
    }
    const stripeTex = new THREE.DataTexture(stripeData, 1, stripeRows, THREE.RGBAFormat);
    stripeTex.colorSpace = THREE.SRGBColorSpace;
    stripeTex.minFilter = THREE.NearestFilter;
    stripeTex.magFilter = THREE.NearestFilter;
    stripeTex.needsUpdate = true;

    const torsoContour = buildBodyContour(def.body || 'bean', bodyH, H);
    const stripeGeo = shapeGeometryFromContour(torsoContour, true);
    const stripeMat = new THREE.MeshBasicMaterial({
      map: stripeTex,
      toneMapped: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1.5,
      polygonOffsetUnits: -1.5,
    });
    const stripeMesh = new THREE.Mesh(stripeGeo, stripeMat);
    stripeMesh.position.z = 0.0005;
    group.add(stripeMesh);
  }

  if (has('gown')) {
    // Wide bell-shaped court gown (pannier hips) in actor's color, gold trim, lace neckline; hides legs
    const gownColor = def.color || '#9fc3e6';
    const gownMat = makeInkMaterial(gownColor, { offsetFactor: -1.6, offsetUnits: -1.6 });
    const goldMat = gloss({ base: '#e8b84a', metal: 1 });
    const laceMat = makeInkMaterial(0xf5f2e8, { offsetFactor: -1.8, offsetUnits: -1.8 });

    // Lace neckline on bodice
    const laceShape = new THREE.Shape();
    laceShape.moveTo(-0.22 * H, h * 0.94);
    laceShape.lineTo(0.22 * H, h * 0.94);
    laceShape.lineTo(0.10 * H, h * 0.72);
    laceShape.lineTo(-0.10 * H, h * 0.72);
    laceShape.closePath();
    const laceMesh = new THREE.Mesh(new THREE.ShapeGeometry(laceShape), laceMat);
    laceMesh.position.z = 0.0004;
    group.add(laceMesh);
    addInkBar(group, -0.22 * H, h * 0.94, -0.10 * H, h * 0.72, strokeW * 0.7, inkMat);
    addInkBar(group, 0.22 * H, h * 0.94, 0.10 * H, h * 0.72, strokeW * 0.7, inkMat);
    addInkBar(group, -0.10 * H, h * 0.72, 0.10 * H, h * 0.72, strokeW * 0.7, inkMat);

    // Skirt pivoted at waist (y = h * 0.42) so sit spreads & shortens it cleanly above ground
    const waistY = h * 0.42;
    const hemRel = -(waistY + 0.90 * H);
    const skirtGroup = new THREE.Group();
    skirtGroup.position.set(0, waistY, 0.004);
    group.add(skirtGroup);

    // bell profile: narrow waist, pannier hips, flared hem with a slight downward arc
    const halfW = (u) => (0.34 + 0.5 * Math.sin(Math.min(u / 0.35, 1) * Math.PI / 2) + 0.1 * u * u) * H;
    const N = 14;
    const right = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      right.push([halfW(u), hemRel * u]);
    }
    const hem = [];
    for (let i = 1; i < 8; i++) {
      const x = right[N][0] * (1 - (2 * i) / 8);
      hem.push([x, hemRel - 0.05 * H * Math.sin((Math.PI * i) / 8)]);
    }
    const outline = [...right, ...hem, ...right.slice().reverse().map(([x, y]) => [-x, y])];
    const skirtShape = new THREE.Shape();
    skirtShape.moveTo(outline[0][0], outline[0][1]);
    for (const [x, y] of outline.slice(1)) skirtShape.lineTo(x, y);
    skirtShape.closePath();
    const skirtMesh = new THREE.Mesh(new THREE.ShapeGeometry(skirtShape), gownMat);
    skirtGroup.add(skirtMesh);

    // Gold trim at hem & central front panel
    addInkBar(skirtGroup, -0.88 * H, hemRel + 0.05 * H, 0.88 * H, hemRel + 0.05 * H, strokeW * 0.85, goldMat);
    addInkBar(skirtGroup, -0.2 * H, 0, -0.3 * H, hemRel, strokeW * 0.65, goldMat);
    addInkBar(skirtGroup, 0.2 * H, 0, 0.3 * H, hemRel, strokeW * 0.65, goldMat);

    // Skirt outline, in front of the fill (z) so it reads like the body's ink line
    const outlineGroup = new THREE.Group();
    outlineGroup.position.z = 0.002;
    skirtGroup.add(outlineGroup);
    for (let i = 0; i < outline.length - 1; i++) {
      addInkBar(outlineGroup, outline[i][0], outline[i][1], outline[i + 1][0], outline[i + 1][1], strokeW * 1.1, inkMat);
    }

    group.userData.hasGown = true;
    group.userData.updateForPose = (pose) => {
      const sitK = THREE.MathUtils.clamp(-(pose?.bodyOffset?.[1] || 0) / 0.34, 0, 1);
      skirtGroup.scale.set(
        THREE.MathUtils.lerp(1.0, 1.28, sitK),
        THREE.MathUtils.lerp(1.0, 0.72, sitK),
        1
      );
    };
  }

  if (has('toga')) {
    // White wool Roman toga over the left shoulder (-X): curved inked silhouette (no flat board edges),
    // a curved border sash in the actor's color, a hanging fold beside the body and soft swag ridges.
    const woolMat = makeInkMaterial(0xf6f3ea, { offsetFactor: -1.4, offsetUnits: -1.4 });
    const foldMat = makeInkMaterial(0xe4dfd2, { offsetFactor: -1.5, offsetUnits: -1.5 });
    const ridgeMat = makeInkMaterial(0xd2cbbb, { offsetFactor: -1.8, offsetUnits: -1.8 });
    const borderMat = makeInkMaterial(def.color || '#a32b2b', { offsetFactor: -1.9, offsetUnits: -1.9 });
    const smooth = (pts, n = 48, closed = true) =>
      new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getSpacedPoints(n).map((v) => [v.x, v.y])
        .slice(0, closed ? -1 : undefined);
    const fillAndInk = (parent, pts, mat, z, inkW) => {
      const s = new THREE.Shape();
      s.moveTo(pts[0][0], pts[0][1]);
      for (const [x, y] of pts.slice(1)) s.lineTo(x, y);
      s.closePath();
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mat);
      m.position.z = z;
      parent.add(m);
      const ink = new THREE.Group();
      ink.position.z = z + 0.0006;
      parent.add(ink);
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        addInkBar(ink, a[0], a[1], b[0], b[1], inkW, inkMat);
      }
    };
    const curveBar = (parent, pts, w, mat, n = 20) => {
      const c = smooth(pts, n, false);
      for (let i = 0; i < c.length - 1; i++) addInkBar(parent, c[i][0], c[i][1], c[i + 1][0], c[i + 1][1], w, mat);
    };

    // 1. Torso: rounded shoulders, slightly bloused sides
    const torso = smooth([
      [-0.41 * H, h * 0.42], [-0.44 * H, h * 0.66], [-0.38 * H, h * 0.88], [-0.22 * H, h * 0.98],
      [0.0, h * 0.95], [0.22 * H, h * 0.93], [0.36 * H, h * 0.84], [0.42 * H, h * 0.62], [0.41 * H, h * 0.42],
      [0.0, h * 0.40],
    ]);
    fillAndInk(group, torso, woolMat, 0.0012, strokeW * 0.9);

    // 2. Curved border sash: left shoulder over the chest to the right hip
    const sash = new THREE.Group();
    sash.position.z = 0.0028;
    group.add(sash);
    const sashPath = [[-0.24 * H, h * 0.97], [-0.02 * H, h * 0.74], [0.22 * H, h * 0.56], [0.42 * H, h * 0.46]];
    curveBar(sash, sashPath, 0.085 * H, borderMat);
    curveBar(sash, sashPath.map(([x, y]) => [x + 0.03 * H, y + 0.05 * H]), strokeW * 0.6, inkMat);
    curveBar(sash, sashPath.map(([x, y]) => [x - 0.03 * H, y - 0.05 * H]), strokeW * 0.6, inkMat);
    // swag ridges below the sash
    curveBar(sash, [[-0.36 * H, h * 0.80], [-0.12 * H, h * 0.58], [0.16 * H, h * 0.46]], strokeW * 0.5, ridgeMat);
    curveBar(sash, [[-0.40 * H, h * 0.64], [-0.18 * H, h * 0.48], [0.06 * H, h * 0.43]], strokeW * 0.5, ridgeMat);

    // 3. Hanging fold from the left shoulder down beside the body (the toga's signature tail)
    const tail = smooth([
      [-0.30 * H, h * 0.95], [-0.47 * H, h * 0.80], [-0.53 * H, h * 0.45], [-0.55 * H, h * 0.10],
      [-0.50 * H, -0.30 * H], [-0.40 * H, -0.28 * H], [-0.40 * H, h * 0.20], [-0.36 * H, h * 0.62],
    ]);
    fillAndInk(group, tail, foldMat, 0.0034, strokeW * 0.85);
    const tailRidge = new THREE.Group();
    tailRidge.position.z = 0.0042;
    group.add(tailRidge);
    curveBar(tailRidge, [[-0.40 * H, h * 0.80], [-0.47 * H, h * 0.30], [-0.46 * H, -0.20 * H]], strokeW * 0.45, ridgeMat);

    // 4. Lower wrap pivoted at the waist so sit spreads and shortens it: curved sides, arced hem to the shins
    const waistY = h * 0.42;
    const hemRel = -(waistY + 0.62 * H);
    const skirtGroup = new THREE.Group();
    skirtGroup.position.set(0, waistY, 0.004);
    group.add(skirtGroup);
    const wrap = smooth([
      [-0.41 * H, 0.0], [-0.47 * H, hemRel * 0.45], [-0.49 * H, hemRel * 0.92], [-0.30 * H, hemRel * 1.02],
      [0.0, hemRel * 1.05], [0.30 * H, hemRel * 1.02], [0.49 * H, hemRel * 0.92], [0.47 * H, hemRel * 0.45],
      [0.41 * H, 0.0], [0.0, 0.02 * H],
    ]);
    fillAndInk(skirtGroup, wrap, woolMat, 0, strokeW * 0.9);
    const lowerDecor = new THREE.Group();
    lowerDecor.position.z = 0.0012;
    skirtGroup.add(lowerDecor);
    // border along the hem and two curved swag folds
    curveBar(lowerDecor, [[-0.46 * H, hemRel * 0.86], [0.0, hemRel * 0.97], [0.46 * H, hemRel * 0.86]], 0.06 * H, borderMat);
    curveBar(lowerDecor, [[-0.40 * H, -0.04 * H], [0.05 * H, hemRel * 0.40], [0.44 * H, hemRel * 0.62]], strokeW * 0.5, ridgeMat);
    curveBar(lowerDecor, [[-0.44 * H, hemRel * 0.35], [-0.02 * H, hemRel * 0.66], [0.40 * H, hemRel * 0.80]], strokeW * 0.5, ridgeMat);

    const prevUpdate = group.userData.updateForPose;
    group.userData.updateForPose = (pose) => {
      prevUpdate?.(pose);
      const sitK = THREE.MathUtils.clamp(-(pose?.bodyOffset?.[1] || 0) / 0.34, 0, 1);
      skirtGroup.scale.set(THREE.MathUtils.lerp(1.0, 1.18, sitK), THREE.MathUtils.lerp(1.0, 0.58, sitK), 1);
    };
  }

  // Body extra "smoke" (grey wisps rising from chest/shoulder as a pure function of frame):
  // Timed in film.json via face key extras (like rage):
  //   "faces": [{ "t": 0.0, "eyes": "squint", "brows": "none", "mouth": "line", "extras": ["singed", "smoke"] }]
  // Or persistent in cast[id].extras:
  //   "extras": ["collar", "smoke"]
  const smokeGroup = new THREE.Group();
  smokeGroup.position.z = 0.004;
  smokeGroup.visible = false;
  group.add(smokeGroup);
  const smokeStreams = [
    { originX: -0.26 * H, originY: h * 0.88, speed: 0.72, amp: 0.07 * H },
    { originX: 0.06 * H, originY: h * 0.72, speed: 0.84, amp: 0.06 * H },
  ];
  const smokePuffs = [];
  for (let si = 0; si < smokeStreams.length; si++) {
    for (let pi = 0; pi < 4; pi++) {
      const pMat = makeInkMaterial(pi % 2 === 0 ? 0x9da4ad : 0xb8bec6, {
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        offsetFactor: -1.5,
        offsetUnits: -1.5,
      });
      const pMesh = new THREE.Mesh(new THREE.CircleGeometry(0.068 * H, 12), pMat);
      smokeGroup.add(pMesh);
      smokePuffs.push({ mesh: pMesh, streamIdx: si, puffIdx: pi, stream: smokeStreams[si] });
    }
  }
  group.userData.updateSmoke = (active, frame = 0) => {
    smokeGroup.visible = Boolean(active);
    if (!active) return;
    const t = frame / 30;
    for (let i = 0; i < smokePuffs.length; i++) {
      const p = smokePuffs[i];
      const u = ((t * p.stream.speed + p.puffIdx * 0.25) % 1 + 1) % 1;
      const sway = Math.sin(u * Math.PI * 2 + t * 2.2 + p.streamIdx * 1.7) * p.stream.amp;
      p.mesh.position.set(p.stream.originX + sway, p.stream.originY + u * 0.52 * H, p.streamIdx * 0.0002);
      const sc = 0.52 + u * 0.88;
      p.mesh.scale.set(sc, sc * 1.12, 1);
      p.mesh.material.opacity = Math.sin(u * Math.PI) * 0.58;
    }
  };

  return group;
}

export function createPropsSet(H, outlineMat, def = {}) {
  const root = new THREE.Group();
  const outlineMeshes = [];
  const inkMat = makeInkMaterial(OUTLINE_COLOR, { offsetFactor: -2, offsetUnits: -2 });
  const extras = Array.isArray(def.extras) ? def.extras.map(normKey) : [];
  const hasHookstick = extras.includes('hookstick');
  const hasMug = extras.includes('mug');
  const hasRoll = extras.includes('roll');
  const hasArmful = extras.includes('armful');
  const hasNewspaper = extras.includes('newspaper');
  const hasPricegun = extras.includes('pricegun');
  const hasScroll = extras.includes('scroll');
  const hasShield = extras.includes('shield');
  const hasCane = extras.includes('cane');

  // 1. Coin purse + falling coins
  const purseGroup = new THREE.Group();
  const pursePts = [
    [-0.14 * H, -0.18 * H],
    [0.14 * H, -0.18 * H],
    [0.17 * H, -0.04 * H],
    [0.08 * H, 0.09 * H],
    [-0.08 * H, 0.09 * H],
    [-0.17 * H, -0.04 * H],
  ];
  addOutlinedPart(purseGroup, pursePts, 0xc98a3b, outlineMat, 0, outlineMeshes);
  const clasp = new THREE.Mesh(new THREE.PlaneGeometry(0.16 * H, 0.03 * H), inkMat);
  clasp.position.set(0, 0.06 * H, 0.001);
  purseGroup.add(clasp);
  root.add(purseGroup);

  const coinsGroup = new THREE.Group();
  const coinPts = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    coinPts.push([Math.cos(a) * 0.055 * H, Math.sin(a) * 0.055 * H]);
  }
  const coins = [];
  for (let i = 0; i < 3; i++) {
    const cg = new THREE.Group();
    addOutlinedPart(cg, coinPts, 0xf5d135, outlineMat, 0, outlineMeshes);
    coinsGroup.add(cg);
    coins.push(cg);
  }
  root.add(coinsGroup);

  // 2. Rolled paper scroll
  const rolledPaper = new THREE.Group();
  const rollPts = [
    [-0.06 * H, -0.20 * H],
    [0.06 * H, -0.20 * H],
    [0.07 * H, 0.22 * H],
    [-0.07 * H, 0.22 * H],
  ];
  addOutlinedPart(rolledPaper, rollPts, 0xf4efe2, outlineMat, 0, outlineMeshes);
  rolledPaper.rotation.z = -0.35;
  root.add(rolledPaper);

  // 3. Open law sheet
  const openPaper = new THREE.Group();
  const sheetPts = [
    [-0.24 * H, -0.18 * H],
    [0.24 * H, -0.18 * H],
    [0.26 * H, 0.20 * H],
    [-0.26 * H, 0.20 * H],
  ];
  addOutlinedPart(openPaper, sheetPts, 0xf4efe2, outlineMat, 0, outlineMeshes);
  for (let r = 0; r < 4; r++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.32 * H, 0.02 * H), inkMat);
    line.position.set(0, (0.10 - r * 0.07) * H, 0.001);
    openPaper.add(line);
  }
  root.add(openPaper);

  // 4. Wooden crate
  const crate = new THREE.Group();
  const cratePts = [
    [-0.30 * H, -0.24 * H],
    [0.30 * H, -0.24 * H],
    [0.30 * H, 0.24 * H],
    [-0.30 * H, 0.24 * H],
  ];
  addOutlinedPart(crate, cratePts, 0xc28445, outlineMat, 0, outlineMeshes);
  addInkBar(crate, -0.26 * H, -0.20 * H, 0.26 * H, 0.20 * H, 0.022 * H, inkMat);
  addInkBar(crate, -0.26 * H, 0.20 * H, 0.26 * H, -0.20 * H, 0.022 * H, inkMat);
  root.add(crate);

  // 5. Paint brush
  const paintBrush = new THREE.Group();
  const handlePts = [
    [-0.03 * H, -0.24 * H],
    [0.03 * H, -0.24 * H],
    [0.045 * H, 0.14 * H],
    [-0.045 * H, 0.14 * H],
  ];
  addOutlinedPart(paintBrush, handlePts, 0xb8763e, outlineMat, 0, outlineMeshes);
  const bristlePts = [
    [-0.07 * H, 0.14 * H],
    [0.07 * H, 0.14 * H],
    [0.08 * H, 0.30 * H],
    [-0.08 * H, 0.30 * H],
  ];
  addOutlinedPart(paintBrush, bristlePts, 0xfdfcfb, outlineMat, 0.0005, outlineMeshes);
  root.add(paintBrush);

  // 6. Held binoculars (for binocularsUp pose): two khaki cylinders side by side, rubber rings, lens glints, bridge, gripping fingers
  const binocularsHeld = new THREE.Group();
  const khakiMat = makeInkMaterial(0x8a7a52, { offsetFactor: -2.1, offsetUnits: -2.1 });
  const rubberMat = makeInkMaterial(0x1c1917, { offsetFactor: -2.2, offsetUnits: -2.2 });
  const lensMat = makeInkMaterial(0x4d8ea6, { offsetFactor: -2.4, offsetUnits: -2.4 });
  const glintMat = makeInkMaterial(0xfbfaf5, { offsetFactor: -2.6, offsetUnits: -2.6 });
  const fingerMat = makeInkMaterial(0x231a17, { offsetFactor: -2.7, offsetUnits: -2.7 });

  const bBridgeOut = new THREE.Mesh(new THREE.PlaneGeometry(0.14 * H, 0.044 * H), inkMat);
  bBridgeOut.position.set(0, 0, 0.0004);
  const bBridge = new THREE.Mesh(new THREE.PlaneGeometry(0.13 * H, 0.028 * H), khakiMat);
  bBridge.position.set(0, 0, 0.0006);
  binocularsHeld.add(bBridgeOut, bBridge);

  for (const s of [-1, 1]) {
    const sx = s * 0.155 * H;
    // Short cylinder depth wall extending slightly below/back
    const wallOut = new THREE.Mesh(new THREE.CircleGeometry(0.094 * H, 20), inkMat);
    wallOut.position.set(sx, -0.020 * H, 0.0001);
    const wallFill = new THREE.Mesh(new THREE.CircleGeometry(0.084 * H, 20), khakiMat);
    wallFill.position.set(sx, -0.018 * H, 0.0002);
    binocularsHeld.add(wallOut, wallFill);

    // Front rim: outer black rubber ring -> khaki barrel -> inner rubber ring -> lens -> white glint
    const outerRubber = new THREE.Mesh(new THREE.CircleGeometry(0.094 * H, 22), inkMat);
    outerRubber.position.set(sx, 0, 0.0007);
    const khakiBody = new THREE.Mesh(new THREE.CircleGeometry(0.083 * H, 22), khakiMat);
    khakiBody.position.set(sx, 0, 0.0009);
    const innerRubber = new THREE.Mesh(new THREE.CircleGeometry(0.067 * H, 22), rubberMat);
    innerRubber.position.set(sx, 0, 0.0011);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.052 * H, 20), lensMat);
    lens.position.set(sx, 0, 0.0013);
    const glint = new THREE.Mesh(new THREE.CircleGeometry(0.015 * H, 12), glintMat);
    glint.scale.set(1.25, 0.7, 1);
    glint.rotation.z = 0.5;
    glint.position.set(sx - 0.018 * H, 0.018 * H, 0.0016);
    binocularsHeld.add(outerRubber, khakiBody, innerRubber, lens, glint);

    // Three visible gripping fingers wrapping around the outer side of each cylinder
    for (let f = -1; f <= 1; f++) {
      const fy = f * 0.028 * H;
      const fx = sx + s * 0.082 * H;
      const fOut = new THREE.Mesh(new THREE.CircleGeometry(0.022 * H, 10), inkMat);
      fOut.scale.set(1.3, 0.85, 1);
      fOut.position.set(fx, fy, 0.0019);
      const finger = new THREE.Mesh(new THREE.CircleGeometry(0.016 * H, 10), fingerMat);
      finger.scale.set(1.3, 0.85, 1);
      finger.position.set(fx, fy, 0.0021);
      binocularsHeld.add(fOut, finger);
    }
  }
  root.add(binocularsHeld);

  // 7. Hookstick (1.1 m = 2.2 H wooden stick with nail hook at tip, held in right hand)
  const hookstick = new THREE.Group();
  const stickLen = 2.2 * H;
  const stickPts = [
    [-0.032 * H, -0.25 * H],
    [0.032 * H, -0.25 * H],
    [0.028 * H, stickLen - 0.25 * H],
    [-0.028 * H, stickLen - 0.25 * H],
  ];
  addOutlinedPart(hookstick, stickPts, 0x8c5a2b, outlineMat, 0, outlineMeshes);
  const nailPts = [
    [0.01 * H, stickLen - 0.28 * H],
    [0.16 * H, stickLen - 0.22 * H],
    [0.18 * H, stickLen - 0.36 * H],
    [0.12 * H, stickLen - 0.37 * H],
    [0.11 * H, stickLen - 0.27 * H],
    [0.01 * H, stickLen - 0.32 * H],
  ];
  addOutlinedPart(hookstick, nailPts, 0x3a3f45, outlineMat, 0.0005, outlineMeshes);
  root.add(hookstick);

  // 8. Glass beer mug (held in right hand, follows the hand like hookstick)
  const mug = new THREE.Group();
  const mugHandlePts = [
    [-0.04 * H, -0.02 * H],
    [0.045 * H, -0.02 * H],
    [0.045 * H, 0.10 * H],
    [-0.04 * H, 0.10 * H],
    [-0.04 * H, 0.075 * H],
    [0.02 * H, 0.075 * H],
    [0.02 * H, 0.005 * H],
    [-0.04 * H, 0.005 * H],
  ];
  addOutlinedPart(mug, mugHandlePts, 0xd8eef5, outlineMat, 0, outlineMeshes);
  const mugBodyPts = [
    [-0.22 * H, -0.09 * H],
    [-0.04 * H, -0.09 * H],
    [-0.04 * H, 0.17 * H],
    [-0.22 * H, 0.17 * H],
  ];
  addOutlinedPart(mug, mugBodyPts, 0xd8eef5, outlineMat, 0.0002, outlineMeshes);
  const beerMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14 * H, 0.16 * H),
    makeInkMaterial(0xd98a26, { offsetFactor: -2.1, offsetUnits: -2.1 })
  );
  beerMesh.position.set(-0.13 * H, 0.015 * H, 0.0006);
  const foamMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.15 * H, 0.075 * H),
    makeInkMaterial(0xfbfaf5, { offsetFactor: -2.2, offsetUnits: -2.2 })
  );
  foamMesh.position.set(-0.13 * H, 0.13 * H, 0.0008);
  const foamPuff = new THREE.Mesh(
    new THREE.CircleGeometry(0.042 * H, 12),
    makeInkMaterial(0xfbfaf5, { offsetFactor: -2.2, offsetUnits: -2.2 })
  );
  foamPuff.position.set(-0.15 * H, 0.165 * H, 0.0008);
  mug.add(beerMesh, foamMesh, foamPuff);
  root.add(mug);

  // 8b. Small grey dented tin cup (prop key "tincup", held in right hand, no foam, a little dark syrup inside)
  const hasTincup = extras.includes('tincup');
  const tincup = new THREE.Group();
  tincup.visible = hasTincup;
  const tinHandlePts = [
    [-0.035 * H, -0.01 * H],
    [0.032 * H, -0.01 * H],
    [0.035 * H, 0.08 * H],
    [-0.035 * H, 0.08 * H],
    [-0.035 * H, 0.062 * H],
    [0.016 * H, 0.062 * H],
    [0.016 * H, 0.008 * H],
    [-0.035 * H, 0.008 * H],
  ];
  addOutlinedPart(tincup, tinHandlePts, 0x7a828c, outlineMat, 0, outlineMeshes);
  const tinBodyPts = [
    [-0.165 * H, -0.075 * H],
    [-0.035 * H, -0.075 * H],
    [-0.032 * H, 0.02 * H],
    [-0.034 * H, 0.115 * H],
    [-0.174 * H, 0.115 * H],
    [-0.168 * H, 0.055 * H],
    [-0.148 * H, 0.025 * H],
    [-0.166 * H, -0.015 * H],
  ];
  addOutlinedPart(tincup, tinBodyPts, 0x8c949e, outlineMat, 0.0002, outlineMeshes);
  const tinShade = new THREE.Mesh(
    new THREE.PlaneGeometry(0.036 * H, 0.165 * H),
    makeInkMaterial(0x6c747e, { offsetFactor: -2.0, offsetUnits: -2.0 })
  );
  tinShade.position.set(-0.062 * H, 0.02 * H, 0.0004);
  const tinHi = new THREE.Mesh(
    new THREE.PlaneGeometry(0.022 * H, 0.155 * H),
    makeInkMaterial(0xb4bcc4, { offsetFactor: -2.0, offsetUnits: -2.0 })
  );
  tinHi.position.set(-0.132 * H, 0.02 * H, 0.0004);
  const tinRimOut = new THREE.Mesh(
    new THREE.CircleGeometry(0.072 * H, 16),
    inkMat
  );
  tinRimOut.scale.set(1.04, 0.30, 1);
  tinRimOut.position.set(-0.103 * H, 0.114 * H, 0.0005);
  const tinRimIn = new THREE.Mesh(
    new THREE.CircleGeometry(0.058 * H, 16),
    makeInkMaterial(0x4a5058, { offsetFactor: -2.1, offsetUnits: -2.1 })
  );
  tinRimIn.scale.set(1.02, 0.25, 1);
  tinRimIn.position.set(-0.103 * H, 0.114 * H, 0.0007);
  const syrupPool = new THREE.Mesh(
    new THREE.CircleGeometry(0.044 * H, 14),
    makeInkMaterial(0x2b1005, { offsetFactor: -2.2, offsetUnits: -2.2 })
  );
  syrupPool.scale.set(1.0, 0.24, 1);
  syrupPool.position.set(-0.103 * H, 0.109 * H, 0.0009);
  const syrupDrip = new THREE.Mesh(
    new THREE.CircleGeometry(0.015 * H, 10),
    makeInkMaterial(0x2b1005, { offsetFactor: -2.2, offsetUnits: -2.2 })
  );
  syrupDrip.scale.set(0.7, 1.5, 1);
  syrupDrip.position.set(-0.125 * H, 0.088 * H, 0.0008);
  tincup.add(tinShade, tinHi, tinRimOut, tinRimIn, syrupPool, syrupDrip);
  if (hasTincup) {
    const origUpdateMW = tincup.updateMatrixWorld.bind(tincup);
    tincup.updateMatrixWorld = function (force) {
      const limbMeshes = root.parent?.children?.filter(
        (c) => c.isMesh && c.geometry?.userData?.segments === 14
      );
      const armR = limbMeshes?.[3];
      const posAttr = armR?.geometry?.attributes?.position;
      if (posAttr) {
        const segs = armR.geometry.userData.segments;
        const idx = segs * 2;
        if (idx + 1 < posAttr.count) {
          const hx = 0.5 * (posAttr.getX(idx) + posAttr.getX(idx + 1)) + armR.position.x;
          const hy = 0.5 * (posAttr.getY(idx) + posAttr.getY(idx + 1)) + armR.position.y;
          tincup.position.set(hx, hy, 0.002);
        }
      }
      origUpdateMW(force);
    };
  }
  root.add(tincup);

  // Helper: single toilet paper roll in a pastel wrapper (shared by roll & armful)
  function buildTpRollGroup(wrapperColor, zBase = 0) {
    const g = new THREE.Group();
    const rPts = [
      [-0.085 * H, -0.095 * H],
      [0.085 * H, -0.095 * H],
      [0.085 * H, 0.095 * H],
      [-0.085 * H, 0.095 * H],
    ];
    addOutlinedPart(g, rPts, wrapperColor, outlineMat, zBase, outlineMeshes);
    const topBand = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16 * H, 0.045 * H),
      makeInkMaterial(0xfbfaf5, { offsetFactor: -2.1, offsetUnits: -2.1 })
    );
    topBand.position.set(0, 0.068 * H, zBase + 0.0004);
    const botBand = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16 * H, 0.03 * H),
      makeInkMaterial(0xfbfaf5, { offsetFactor: -2.1, offsetUnits: -2.1 })
    );
    botBand.position.set(0, -0.072 * H, zBase + 0.0004);
    const tubeHole = new THREE.Mesh(
      new THREE.CircleGeometry(0.022 * H, 12),
      makeInkMaterial(0x4a3b2c, { offsetFactor: -2.2, offsetUnits: -2.2 })
    );
    tubeHole.scale.set(1.2, 0.55, 1);
    tubeHole.position.set(0, 0.072 * H, zBase + 0.0006);
    g.add(topBand, botBand, tubeHole);
    return g;
  }

  // 9. Single toilet roll (follows right hand)
  const rollProp = buildTpRollGroup(0xa8e6cf, 0);
  root.add(rollProp);

  // 10. Armful of ~8 stacked rolls (two-handed against chest)
  const armfulProp = new THREE.Group();
  const stackOffsets = [
    [-0.16 * H, -0.10 * H, 0xf5b8c8, 0.05],
    [0.0 * H, -0.10 * H, 0xa8e6cf, -0.03],
    [0.16 * H, -0.10 * H, 0x9cd3f5, -0.06],
    [-0.15 * H, 0.05 * H, 0x9cd3f5, -0.04],
    [0.01 * H, 0.06 * H, 0xf5b8c8, 0.04],
    [0.16 * H, 0.05 * H, 0xa8e6cf, 0.02],
    [-0.08 * H, 0.20 * H, 0xa8e6cf, 0.06],
    [0.08 * H, 0.20 * H, 0xf5b8c8, -0.05],
  ];
  for (let i = 0; i < stackOffsets.length; i++) {
    const [sx, sy, col, rot] = stackOffsets[i];
    const r = buildTpRollGroup(col, i * 0.0002);
    r.position.set(sx, sy, 0);
    r.rotation.z = rot;
    r.scale.setScalar(0.88);
    armfulProp.add(r);
  }
  root.add(armfulProp);

  // 11. Folded newspaper with front page "SHORTAGE!" (two-handed)
  const newspaperProp = new THREE.Group();
  const npPts = [
    [-0.25 * H, -0.18 * H],
    [0.25 * H, -0.18 * H],
    [0.26 * H, 0.19 * H],
    [-0.26 * H, 0.19 * H],
  ];
  addOutlinedPart(newspaperProp, npPts, 0xf4efe2, outlineMat, 0, outlineMeshes);
  const npCanvas = document.createElement('canvas');
  npCanvas.width = 256;
  npCanvas.height = 192;
  const nCtx = npCanvas.getContext('2d');
  nCtx.fillStyle = '#f4efe2';
  nCtx.fillRect(0, 0, 256, 192);
  nCtx.fillStyle = '#181414';
  nCtx.fillRect(14, 14, 228, 4);
  nCtx.font = 'bold 34px sans-serif';
  nCtx.textAlign = 'center';
  nCtx.fillText('SHORTAGE!', 128, 52);
  nCtx.fillRect(14, 60, 228, 3);
  nCtx.fillStyle = '#5c554c';
  nCtx.fillRect(18, 74, 100, 56);
  for (let row = 0; row < 4; row++) {
    nCtx.fillRect(130, 76 + row * 14, 108, 7);
  }
  for (let row = 0; row < 3; row++) {
    nCtx.fillRect(18, 142 + row * 13, 220, 7);
  }
  const npTex = new THREE.CanvasTexture(npCanvas);
  npTex.colorSpace = THREE.SRGBColorSpace;
  const npFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.49 * H, 0.35 * H),
    new THREE.MeshBasicMaterial({ map: npTex, toneMapped: false, side: THREE.DoubleSide })
  );
  npFace.position.set(0, 0.005 * H, 0.001);
  newspaperProp.add(npFace);
  root.add(newspaperProp);

  // 12. Orange price gun (follows right hand)
  const pricegunProp = new THREE.Group();
  const pgBodyPts = [
    [-0.08 * H, -0.02 * H],
    [0.14 * H, -0.02 * H],
    [0.15 * H, 0.07 * H],
    [-0.09 * H, 0.08 * H],
  ];
  addOutlinedPart(pricegunProp, pgBodyPts, 0xe86a24, outlineMat, 0.0002, outlineMeshes);
  const pgGripPts = [
    [-0.07 * H, -0.13 * H],
    [0.01 * H, -0.13 * H],
    [0.03 * H, -0.01 * H],
    [-0.05 * H, -0.01 * H],
  ];
  addOutlinedPart(pricegunProp, pgGripPts, 0xd45617, outlineMat, 0, outlineMeshes);
  const pgRollOut = new THREE.Mesh(new THREE.CircleGeometry(0.052 * H, 14), inkMat);
  pgRollOut.position.set(-0.01 * H, 0.09 * H, 0.0004);
  const pgRollIn = new THREE.Mesh(
    new THREE.CircleGeometry(0.038 * H, 14),
    makeInkMaterial(0x2b2826, { offsetFactor: -2.2, offsetUnits: -2.2 })
  );
  pgRollIn.position.set(-0.01 * H, 0.09 * H, 0.0006);
  const pgTag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.045 * H, 0.032 * H),
    makeInkMaterial(0xfbfaf5, { offsetFactor: -2.2, offsetUnits: -2.2 })
  );
  pgTag.position.set(0.16 * H, 0.025 * H, 0.0005);
  pricegunProp.add(pgRollOut, pgRollIn, pgTag);
  root.add(pricegunProp);

  // 13. Open papyrus scroll (two-handed at chest height, rolled at both ends, faint text lines)
  const scrollProp = new THREE.Group();
  const scrollSheetPts = [
    [-0.20 * H, -0.14 * H],
    [0.20 * H, -0.14 * H],
    [0.20 * H, 0.14 * H],
    [-0.20 * H, 0.14 * H],
  ];
  addOutlinedPart(scrollProp, scrollSheetPts, 0xebd9b4, outlineMat, 0, outlineMeshes);
  for (const sx of [-0.21 * H, 0.21 * H]) {
    const endPts = [
      [sx - 0.035 * H, -0.16 * H],
      [sx + 0.035 * H, -0.16 * H],
      [sx + 0.035 * H, 0.16 * H],
      [sx - 0.035 * H, 0.16 * H],
    ];
    addOutlinedPart(scrollProp, endPts, 0xd4ba8a, outlineMat, 0.0005, outlineMeshes);
  }
  const scrollTextMat = makeInkMaterial(0x6b583e, { offsetFactor: -2.1, offsetUnits: -2.1 });
  for (let r = 0; r < 4; r++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.26 * H, 0.014 * H), scrollTextMat);
    line.position.set(0, (0.075 - r * 0.05) * H, 0.0008);
    scrollProp.add(line);
  }
  root.add(scrollProp);

  // 14. Hoplite shield (~0.85 m round bronze aspis on left forearm) + spear (right hand)
  const shieldGroup = new THREE.Group();
  const shieldDiscPts = [];
  const shieldR = 0.85 * H;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    shieldDiscPts.push([Math.cos(a) * shieldR, Math.sin(a) * shieldR]);
  }
  addOutlinedPart(shieldGroup, shieldDiscPts, 0xd49b3b, outlineMat, 0, outlineMeshes);
  const shieldInner = new THREE.Mesh(
    new THREE.CircleGeometry(0.70 * H, 28),
    makeInkMaterial(0xb87d28, { offsetFactor: -1.8, offsetUnits: -1.8 })
  );
  shieldInner.position.z = 0.0004;
  shieldGroup.add(shieldInner);
  const shieldBossOut = new THREE.Mesh(new THREE.CircleGeometry(0.18 * H, 18), inkMat);
  shieldBossOut.position.z = 0.0007;
  const shieldBoss = new THREE.Mesh(
    new THREE.CircleGeometry(0.15 * H, 18),
    makeInkMaterial(0xe3ad4b, { offsetFactor: -2.2, offsetUnits: -2.2 })
  );
  shieldBoss.position.z = 0.0009;
  shieldGroup.add(shieldBossOut, shieldBoss);
  root.add(shieldGroup);

  const spearGroup = new THREE.Group();
  const spearShaftPts = [
    [-0.022 * H, -0.75 * H],
    [0.022 * H, -0.75 * H],
    [0.020 * H, 1.85 * H],
    [-0.020 * H, 1.85 * H],
  ];
  addOutlinedPart(spearGroup, spearShaftPts, 0x7a4e26, outlineMat, 0, outlineMeshes);
  const spearTipPts = [
    [-0.055 * H, 1.82 * H],
    [0.055 * H, 1.82 * H],
    [0, 2.18 * H],
  ];
  addOutlinedPart(spearGroup, spearTipPts, 0xb8c0c8, outlineMat, 0.0004, outlineMeshes);
  root.add(spearGroup);

  // 15. Tramp walking cane (thin black shaft + curved crook, held in right hand)
  const caneGroup = new THREE.Group();
  const caneShaftPts = [
    [-0.015 * H, -1.00 * H],
    [0.015 * H, -1.00 * H],
    [0.015 * H, 0.04 * H],
    [-0.015 * H, 0.04 * H],
  ];
  addOutlinedPart(caneGroup, caneShaftPts, 0x18181c, outlineMat, 0, outlineMeshes);
  const crookPts = [];
  const crookSegs = 10;
  const crookCx = 0.075 * H;
  const crookCy = 0.04 * H;
  const crookR = 0.075 * H;
  const crookThick = 0.015 * H;
  for (let i = 0; i <= crookSegs; i++) {
    const a = Math.PI - (i / crookSegs) * (Math.PI * 1.15);
    crookPts.push([crookCx + Math.cos(a) * (crookR + crookThick), crookCy + Math.sin(a) * (crookR + crookThick)]);
  }
  for (let i = crookSegs; i >= 0; i--) {
    const a = Math.PI - (i / crookSegs) * (Math.PI * 1.15);
    crookPts.push([crookCx + Math.cos(a) * Math.max(0.01 * H, crookR - crookThick), crookCy + Math.sin(a) * Math.max(0.01 * H, crookR - crookThick)]);
  }
  addOutlinedPart(caneGroup, crookPts, 0x18181c, outlineMat, 0.0002, outlineMeshes);
  root.add(caneGroup);

  // Held props watercan, fishingrod, stick in film.json:
  // Persistent in cast[id].extras: "extras": ["collar", "watercan"]
  // Or timed in actor.faces[].extras: "faces": [{ "t": 0.0, "eyes": "dot", "brows": "flat", "mouth": "line", "extras": ["fishingrod"] }]
  // 16. Dented tin watercan with bail handle and tilt splash
  const watercanGroup = new THREE.Group();
  const canPts = [
    [-0.12 * H, -0.28 * H],
    [0.12 * H, -0.28 * H],
    [0.12 * H, 0.04 * H],
    [-0.12 * H, 0.04 * H],
  ];
  addOutlinedPart(watercanGroup, canPts, 0xc3ccd6, outlineMat, 0, outlineMeshes);
  // blue label band so it reads as a tin of water, not paper
  const canLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.235 * H, 0.12 * H),
    makeInkMaterial(0x2f7fd0, { offsetFactor: -2.1, offsetUnits: -2.1 })
  );
  canLabel.position.set(0, -0.13 * H, 0.0005);
  watercanGroup.add(canLabel);
  const canRim = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24 * H, 0.036 * H),
    makeInkMaterial(0x78828d, { offsetFactor: -2.1, offsetUnits: -2.1 })
  );
  canRim.position.set(0, 0.035 * H, 0.0005);
  watercanGroup.add(canRim);
  // Wire bail handle arch at top
  const bailPts = [];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    bailPts.push([Math.cos(a) * 0.10 * H, 0.04 * H + Math.sin(a) * 0.09 * H]);
  }
  for (let i = 0; i < bailPts.length - 1; i++) {
    addInkBar(watercanGroup, bailPts[i][0], bailPts[i][1], bailPts[i + 1][0], bailPts[i + 1][1], 0.016 * H, inkMat);
  }
  // Small water splash when tilted (e.g. drink pose)
  const splashGroup = new THREE.Group();
  splashGroup.position.set(-0.08 * H, 0.06 * H, 0.001);
  splashGroup.visible = false;
  const waterMat = makeInkMaterial(0x64c8f5, { offsetFactor: -2.2, offsetUnits: -2.2 });
  const waterHiMat = makeInkMaterial(0xb8ecff, { offsetFactor: -2.4, offsetUnits: -2.4 });
  const splashDrops = [];
  for (let i = 0; i < 4; i++) {
    const dg = new THREE.Group();
    const dOut = new THREE.Mesh(new THREE.CircleGeometry(0.036 * H, 10), inkMat);
    const dIn = new THREE.Mesh(new THREE.CircleGeometry(0.025 * H, 10), i % 2 === 0 ? waterMat : waterHiMat);
    dIn.position.z = 0.0002;
    dg.add(dOut, dIn);
    splashGroup.add(dg);
    splashDrops.push(dg);
  }
  watercanGroup.add(splashGroup);
  root.add(watercanGroup);

  // 17. Fishing rod (cork grip, rod, line, small trout on the hook)
  const fishingrodGroup = new THREE.Group();
  const rodGripPts = [
    [-0.022 * H, -0.22 * H],
    [0.022 * H, -0.22 * H],
    [0.024 * H, 0.14 * H],
    [-0.024 * H, 0.14 * H],
  ];
  addOutlinedPart(fishingrodGroup, rodGripPts, 0x8c5a2b, outlineMat, 0, outlineMeshes);
  const rodShaftPts = [
    [-0.018 * H, 0.14 * H],
    [0.018 * H, 0.14 * H],
    [0.009 * H, 1.85 * H],
    [-0.009 * H, 1.85 * H],
  ];
  addOutlinedPart(fishingrodGroup, rodShaftPts, 0x424c57, outlineMat, 0.0002, outlineMeshes);
  const reelOut = new THREE.Mesh(new THREE.CircleGeometry(0.052 * H, 12), inkMat);
  reelOut.position.set(0.042 * H, 0.08 * H, 0.0004);
  const reelIn = new THREE.Mesh(
    new THREE.CircleGeometry(0.036 * H, 12),
    makeInkMaterial(0x89949e, { offsetFactor: -2.2, offsetUnits: -2.2 })
  );
  reelIn.position.set(0.042 * H, 0.08 * H, 0.0006);
  fishingrodGroup.add(reelOut, reelIn);

  const lineGroup = new THREE.Group();
  lineGroup.position.set(0, 1.84 * H, 0.0008);
  const lineDrop = 0.92 * H;
  addInkBar(lineGroup, 0, 0, 0, -lineDrop, 0.010 * H, makeInkMaterial(0xd8e4ec, { offsetFactor: -2.1, offsetUnits: -2.1 }));
  // Hook + small trout dangling at the end of the line
  const troutGroup = new THREE.Group();
  troutGroup.position.set(0, -lineDrop - 0.12 * H, 0.0004);
  const troutBodyPts = [
    [0, 0.14 * H],
    [0.065 * H, 0.05 * H],
    [0.055 * H, -0.07 * H],
    [0.02 * H, -0.14 * H],
    [0.07 * H, -0.22 * H],
    [0, -0.18 * H],
    [-0.07 * H, -0.22 * H],
    [-0.02 * H, -0.14 * H],
    [-0.055 * H, -0.07 * H],
    [-0.065 * H, 0.05 * H],
  ];
  addOutlinedPart(troutGroup, troutBodyPts, 0x6e9676, outlineMat, 0, outlineMeshes);
  const bellyPts = [
    [0.005 * H, 0.10 * H],
    [0.048 * H, 0.04 * H],
    [0.042 * H, -0.06 * H],
    [0.01 * H, -0.12 * H],
    [0, -0.04 * H],
  ];
  const bellyMesh = new THREE.Mesh(
    shapeGeometryFromContour(bellyPts, false),
    makeInkMaterial(0xdde4d3, { offsetFactor: -1.8, offsetUnits: -1.8 })
  );
  bellyMesh.position.z = 0.0003;
  const troutEye = new THREE.Mesh(new THREE.CircleGeometry(0.013 * H, 8), inkMat);
  troutEye.position.set(-0.022 * H, 0.07 * H, 0.0005);
  troutGroup.add(bellyMesh, troutEye);
  lineGroup.add(troutGroup);
  fishingrodGroup.add(lineGroup);
  root.add(fishingrodGroup);

  // 18. Crooked tree branch ("stick")
  const stickGroup = new THREE.Group();
  const branchPts = [
    [-0.028 * H, -0.22 * H],
    [0.028 * H, -0.22 * H],
    [0.045 * H, 0.48 * H],
    [-0.015 * H, 1.05 * H],
    [0.052 * H, 1.68 * H],
    [0.008 * H, 1.72 * H],
    [-0.062 * H, 1.06 * H],
    [-0.002 * H, 0.48 * H],
  ];
  addOutlinedPart(stickGroup, branchPts, 0x6e4726, outlineMat, 0, outlineMeshes);
  const twigPts = [
    [-0.015 * H, 1.02 * H],
    [0.02 * H, 0.98 * H],
    [0.18 * H, 1.24 * H],
    [0.14 * H, 1.27 * H],
  ];
  addOutlinedPart(stickGroup, twigPts, 0x6e4726, outlineMat, 0.0002, outlineMeshes);
  root.add(stickGroup);

  // 19. Toothbrush (bone white handle, row of bristles, ~0.6 H long)
  const toothbrushGroup = new THREE.Group();
  const tbHandlePts = [
    [-0.022 * H, -0.14 * H],
    [0.022 * H, -0.14 * H],
    [0.018 * H, 0.28 * H],
    [0.024 * H, 0.46 * H],
    [-0.024 * H, 0.46 * H],
    [-0.018 * H, 0.28 * H],
  ];
  addOutlinedPart(toothbrushGroup, tbHandlePts, 0xf2ede0, outlineMat, 0, outlineMeshes);
  const tbBristlePts = [
    [-0.088 * H, 0.31 * H],
    [-0.020 * H, 0.31 * H],
    [-0.020 * H, 0.45 * H],
    [-0.088 * H, 0.45 * H],
  ];
  addOutlinedPart(toothbrushGroup, tbBristlePts, 0xfaf8f2, outlineMat, 0.0004, outlineMeshes);
  for (let i = 0; i < 4; i++) {
    const by = (0.338 + i * 0.032) * H;
    addInkBar(toothbrushGroup, -0.022 * H, by, -0.085 * H, by, 0.010 * H, inkMat);
    toothbrushGroup.children[toothbrushGroup.children.length - 1].position.z = 0.0008;
  }
  root.add(toothbrushGroup);

  // 20. Swaddled baby in cream blanket with small round pink face and closed eyes
  const babyGroup = new THREE.Group();
  const swaddlePts = [
    [-0.38 * H, -0.06 * H],
    [-0.36 * H, 0.12 * H],
    [-0.18 * H, 0.21 * H],
    [0.16 * H, 0.19 * H],
    [0.38 * H, 0.08 * H],
    [0.39 * H, -0.08 * H],
    [0.22 * H, -0.20 * H],
    [-0.18 * H, -0.21 * H],
  ];
  addOutlinedPart(babyGroup, swaddlePts, 0xf4ebd6, outlineMat, 0, outlineMeshes);
  const foldMat = makeInkMaterial(0xd8ccb4, { offsetFactor: -1.8, offsetUnits: -1.8 });
  addInkBar(babyGroup, -0.04 * H, 0.17 * H, 0.14 * H, -0.17 * H, 0.018 * H, foldMat);
  babyGroup.children[babyGroup.children.length - 1].position.z = 0.0004;
  addInkBar(babyGroup, 0.12 * H, 0.16 * H, 0.28 * H, -0.12 * H, 0.016 * H, foldMat);
  babyGroup.children[babyGroup.children.length - 1].position.z = 0.0004;
  const babyHeadOut = new THREE.Mesh(new THREE.CircleGeometry(0.155 * H, 18), inkMat);
  babyHeadOut.position.set(-0.20 * H, 0.02 * H, 0.0006);
  const babyHeadFill = new THREE.Mesh(
    new THREE.CircleGeometry(0.138 * H, 18),
    makeInkMaterial(0xf7c5be, { offsetFactor: -2.2, offsetUnits: -2.2 })
  );
  babyHeadFill.position.set(-0.20 * H, 0.02 * H, 0.0008);
  babyGroup.add(babyHeadOut, babyHeadFill);
  for (const s of [-1, 1]) {
    const ex = -0.20 * H + s * 0.052 * H;
    const ey = 0.032 * H;
    addInkBar(babyGroup, ex - 0.028 * H, ey, ex, ey - 0.012 * H, 0.012 * H, inkMat);
    babyGroup.children[babyGroup.children.length - 1].position.z = 0.0011;
    addInkBar(babyGroup, ex, ey - 0.012 * H, ex + 0.028 * H, ey, 0.012 * H, inkMat);
    babyGroup.children[babyGroup.children.length - 1].position.z = 0.0011;
  }
  const babyMouth = new THREE.Mesh(new THREE.CircleGeometry(0.014 * H, 10), inkMat);
  babyMouth.position.set(-0.20 * H, -0.032 * H, 0.0011);
  babyGroup.add(babyMouth);
  babyGroup.rotation.z = 0.22;
  root.add(babyGroup);

  // 21. Lifebelt (white ring with four red bands worn around the torso at chest height)
  const lifebeltGroup = new THREE.Group();
  const lbOuterRx = 0.54 * H;
  const lbOuterRy = 0.31 * H;
  const lbInnerRx = 0.31 * H;
  const lbInnerRy = 0.14 * H;
  const lbSegs = 32;
  const lbOuterPts = [];
  const lbInnerPts = [];
  for (let i = 0; i < lbSegs; i++) {
    const a = (i / lbSegs) * Math.PI * 2;
    lbOuterPts.push([Math.cos(a) * lbOuterRx, Math.sin(a) * lbOuterRy]);
    lbInnerPts.push([Math.cos(a) * lbInnerRx, Math.sin(a) * lbInnerRy]);
  }
  const lbShape = new THREE.Shape();
  lbShape.moveTo(lbOuterPts[0][0], lbOuterPts[0][1]);
  for (let i = 1; i < lbSegs; i++) lbShape.lineTo(lbOuterPts[i][0], lbOuterPts[i][1]);
  lbShape.closePath();
  const lbHole = new THREE.Path();
  lbHole.moveTo(lbInnerPts[0][0], lbInnerPts[0][1]);
  for (let i = lbSegs - 1; i >= 1; i--) lbHole.lineTo(lbInnerPts[i][0], lbInnerPts[i][1]);
  lbHole.closePath();
  lbShape.holes.push(lbHole);
  const lbFill = new THREE.Mesh(
    new THREE.ShapeGeometry(lbShape),
    makeInkMaterial(0xf4f1ea, { offsetFactor: -1.6, offsetUnits: -1.6 })
  );
  lbFill.position.z = 0;
  lifebeltGroup.add(lbFill);
  const lbOuterOutline = createOutlineRibbon(lbOuterPts, outlineMat, 0.0008);
  lifebeltGroup.add(lbOuterOutline);
  outlineMeshes.push(lbOuterOutline);
  for (let i = 0; i < lbSegs; i++) {
    const p0 = lbInnerPts[i];
    const p1 = lbInnerPts[(i + 1) % lbSegs];
    addInkBar(lifebeltGroup, p0[0], p0[1], p1[0], p1[1], 0.022 * H, inkMat);
    lifebeltGroup.children[lifebeltGroup.children.length - 1].position.z = 0.0008;
  }
  const bandRedMat = makeInkMaterial(0xc9322c, { offsetFactor: -2.0, offsetUnits: -2.0 });
  for (const ang of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75]) {
    const da = 0.18;
    const a0 = ang - da;
    const a1 = ang + da;
    const bShape = new THREE.Shape();
    bShape.moveTo(Math.cos(a0) * lbInnerRx, Math.sin(a0) * lbInnerRy);
    bShape.lineTo(Math.cos(a0) * lbOuterRx, Math.sin(a0) * lbOuterRy);
    bShape.lineTo(Math.cos(ang) * lbOuterRx, Math.sin(ang) * lbOuterRy);
    bShape.lineTo(Math.cos(a1) * lbOuterRx, Math.sin(a1) * lbOuterRy);
    bShape.lineTo(Math.cos(a1) * lbInnerRx, Math.sin(a1) * lbInnerRy);
    bShape.lineTo(Math.cos(ang) * lbInnerRx, Math.sin(ang) * lbInnerRy);
    bShape.closePath();
    const bMesh = new THREE.Mesh(new THREE.ShapeGeometry(bShape), bandRedMat);
    bMesh.position.z = 0.0005;
    lifebeltGroup.add(bMesh);
    addInkBar(lifebeltGroup, Math.cos(a0) * lbInnerRx, Math.sin(a0) * lbInnerRy, Math.cos(a0) * lbOuterRx, Math.sin(a0) * lbOuterRy, 0.016 * H, inkMat);
    lifebeltGroup.children[lifebeltGroup.children.length - 1].position.z = 0.0007;
    addInkBar(lifebeltGroup, Math.cos(a1) * lbInnerRx, Math.sin(a1) * lbInnerRy, Math.cos(a1) * lbOuterRx, Math.sin(a1) * lbOuterRy, 0.016 * H, inkMat);
    lifebeltGroup.children[lifebeltGroup.children.length - 1].position.z = 0.0007;
  }
  root.add(lifebeltGroup);

  function hideAll() {
    purseGroup.visible = false;
    coinsGroup.visible = false;
    rolledPaper.visible = false;
    openPaper.visible = false;
    crate.visible = false;
    paintBrush.visible = false;
    binocularsHeld.visible = false;
    hookstick.visible = false;
    mug.visible = false;
    rollProp.visible = false;
    armfulProp.visible = false;
    newspaperProp.visible = false;
    pricegunProp.visible = false;
    scrollProp.visible = false;
    shieldGroup.visible = false;
    spearGroup.visible = false;
    caneGroup.visible = false;
    watercanGroup.visible = false;
    fishingrodGroup.visible = false;
    stickGroup.visible = false;
    toothbrushGroup.visible = false;
    babyGroup.visible = false;
    lifebeltGroup.visible = false;
  }
  const bodyH = typeof def.bodyH === 'number' ? def.bodyH : 1.0;

  const shY = bodyH * 0.72;
  const isHitlerHair = normKey(def.hair) === 'hitlerhair';

  function updateForPose(poseName, armLWorld, armRWorld, frame, faceExtras = []) {
    hideAll();
    const k = normKey(poseName);
    const activeExtras = new Set([
      ...extras,
      ...(Array.isArray(faceExtras) ? faceExtras.map(normKey) : []),
    ]);
    const hasWatercan = activeExtras.has('watercan');
    const hasFishingrod = activeExtras.has('fishingrod');
    const hasStick = activeExtras.has('stick');
    const hasToothbrush = activeExtras.has('brush') && !isHitlerHair;
    const hasBaby = activeExtras.has('baby');
    const hasLifebelt = activeExtras.has('lifebelt');
    if (hasHookstick) {
      hookstick.visible = true;
      hookstick.position.set(armRWorld[0], armRWorld[1], 0.001);
      if (k === 'swingstick') {
        const phase = (frame / 30) * 2.2 * Math.PI * 2;
        hookstick.rotation.z = -0.35 + Math.sin(phase) * 0.95;
      } else {
        hookstick.rotation.z = -0.45;
      }
    }
    if ((k === 'drink' && !hasWatercan) || (hasMug && k !== 'pilot')) {
      mug.visible = true;
      if (k === 'drink') {
        mug.position.set(armRWorld[0] - 0.02 * H, armRWorld[1] + 0.02 * H, 0.002);
        mug.rotation.z = 0.42;
      } else {
        mug.position.set(armRWorld[0], armRWorld[1], 0.002);
        mug.rotation.z = 0;
      }
    }
    if (hasWatercan) {
      watercanGroup.visible = true;
      watercanGroup.position.set(armRWorld[0], armRWorld[1] - 0.05 * H, 0.002);
      if (k === 'drink') {
        watercanGroup.position.set(armRWorld[0] - 0.02 * H, armRWorld[1] + 0.02 * H, 0.002);
        watercanGroup.rotation.z = 1.05;
        splashGroup.visible = true;
        const t = frame / 30;
        for (let i = 0; i < splashDrops.length; i++) {
          const u = ((t * 1.8 + i * 0.25) % 1 + 1) % 1;
          splashDrops[i].position.set(-0.04 * H - u * 0.14 * H, 0.06 * H + (1 - u) * 0.05 * H - u * u * 0.22 * H, 0);
          splashDrops[i].scale.setScalar(0.65 + (1 - u) * 0.45);
        }
      } else {
        splashGroup.visible = false;
        if (k === 'walk') {
          watercanGroup.rotation.z = Math.sin((frame / 30) * 1.8 * Math.PI * 2) * 0.18;
        } else if (k === 'run') {
          watercanGroup.rotation.z = Math.sin((frame / 30) * 3.1 * Math.PI * 2) * 0.28;
        } else if (k === 'swingstick') {
          watercanGroup.rotation.z = -0.35 + Math.sin((frame / 30) * 2.2 * Math.PI * 2) * 0.55;
        } else if (k === 'point') {
          watercanGroup.rotation.z = -0.45;
        } else {
          watercanGroup.rotation.z = 0.04;
        }
      }
    }
    if (hasFishingrod) {
      fishingrodGroup.visible = true;
      fishingrodGroup.position.set(armRWorld[0], armRWorld[1], 0.002);
      let rodRot = -0.52;
      if (k === 'walk') {
        rodRot = -0.52 + Math.sin((frame / 30) * 1.8 * Math.PI * 2) * 0.14;
      } else if (k === 'run') {
        rodRot = -0.62 + Math.sin((frame / 30) * 3.1 * Math.PI * 2) * 0.22;
      } else if (k === 'swingstick') {
        rodRot = -0.45 + Math.sin((frame / 30) * 2.2 * Math.PI * 2) * 0.72;
      } else if (k === 'point') {
        rodRot = -0.95;
      } else if (k === 'drink') {
        rodRot = -0.22;
      }
      fishingrodGroup.rotation.z = rodRot;
      const sway = Math.sin((frame / 30) * 3.2) * 0.10;
      lineGroup.rotation.z = -rodRot + sway;
    }
    if (hasStick) {
      stickGroup.visible = true;
      stickGroup.position.set(armRWorld[0], armRWorld[1], 0.002);
      if (k === 'swingstick') {
        const phase = (frame / 30) * 2.2 * Math.PI * 2;
        stickGroup.rotation.z = -0.35 + Math.sin(phase) * 0.95;
      } else if (k === 'walk') {
        stickGroup.rotation.z = -0.32 + Math.sin((frame / 30) * 1.8 * Math.PI * 2) * 0.24;
      } else if (k === 'run') {
        stickGroup.rotation.z = -0.45 + Math.sin((frame / 30) * 3.1 * Math.PI * 2) * 0.34;
      } else if (k === 'point') {
        stickGroup.rotation.z = -1.05;
      } else if (k === 'drink') {
        stickGroup.rotation.z = -0.20;
      } else {
        stickGroup.rotation.z = -0.38;
      }
    }
    if (hasToothbrush) {
      toothbrushGroup.visible = true;
      if (k === 'brushteeth') {
        toothbrushGroup.position.set(armRWorld[0] + 0.01 * H, armRWorld[1] + 0.01 * H, 0.002);
        toothbrushGroup.rotation.z = 0.72;
      } else if (k === 'walk') {
        toothbrushGroup.position.set(armRWorld[0], armRWorld[1] + 0.14 * H, 0.002);
        toothbrushGroup.rotation.z = -0.06 + Math.sin((frame / 30) * 1.8 * Math.PI * 2) * 0.15;
      } else {
        toothbrushGroup.position.set(armRWorld[0], armRWorld[1] + 0.14 * H, 0.002);
        toothbrushGroup.rotation.z = -0.06;
      }
    }
    if (hasBaby) {
      babyGroup.visible = true;
      const mx = (armLWorld[0] + armRWorld[0]) * 0.5;
      const my = (armLWorld[1] + armRWorld[1]) * 0.5;
      babyGroup.position.set(mx, k === 'cradle' ? my + 0.06 * H : my + 0.36 * H, 0.0025);
    }
    if (hasLifebelt) {
      lifebeltGroup.visible = true;
      const cx = (armLWorld[0] + armRWorld[0]) * 0.5;
      const my = (armLWorld[1] + armRWorld[1]) * 0.5;
      let hipY = armLWorld[1] - (shY - 0.72) * H;
      if (k === 'swim') hipY = my - (shY - 0.12) * H;
      else if (k === 'jump') hipY = my - (shY + 0.68) * H;
      else if (k === 'cradle') hipY = my - (shY - 0.32) * H;
      else if (k === 'walk') hipY = my - (shY - 0.60) * H;
      else if (k === 'run') hipY = my - (shY - 0.12) * H;
      else if (k === 'sit' || k === 'sofa' || k === 'sitsmug' || k === 'readscroll') hipY = my - (shY - 0.44) * H;
      else if (k === 'pilot') hipY = my - (shY - 0.04) * H;
      else if (k === 'cheer') hipY = my - (shY + 0.72) * H;
      else if (k === 'armswide') hipY = my - (shY + 0.44) * H;
      else if (k === 'shrug') hipY = my - (shY + 0.12) * H;
      else if (k === 'armscrossed') hipY = my - (shY - 0.25) * H;
      else if (k === 'grabhead') hipY = my - (bodyH + 0.72) * H;
      const chestY = hipY + bodyH * 0.54 * H;
      lifebeltGroup.position.set(cx, chestY, 0.0028);
      lifebeltGroup.scale.set(1, Math.min(1, bodyH / 0.85), 1);
    }
    if (hasRoll) {
      rollProp.visible = true;
      rollProp.position.set(armRWorld[0], armRWorld[1] + 0.04 * H, 0.002);
    }
    if (hasArmful) {
      armfulProp.visible = true;
      const mx = (armLWorld[0] + armRWorld[0]) * 0.5;
      const my = (armLWorld[1] + armRWorld[1]) * 0.5;
      armfulProp.position.set(mx, my + 0.08 * H, 0.002);
    }
    if (hasNewspaper) {
      newspaperProp.visible = true;
      if (Math.abs(armRWorld[0] - armLWorld[0]) > 0.75 * H) {
        newspaperProp.position.set(armRWorld[0], armRWorld[1] + 0.04 * H, 0.002);
      } else {
        const mx = (armLWorld[0] + armRWorld[0]) * 0.5;
        const my = (armLWorld[1] + armRWorld[1]) * 0.5;
        newspaperProp.position.set(mx, my + 0.06 * H, 0.002);
      }
    }
    if (hasPricegun) {
      pricegunProp.visible = true;
      pricegunProp.position.set(armRWorld[0] + 0.03 * H, armRWorld[1] + 0.02 * H, 0.002);
    }
    if (hasScroll) {
      scrollProp.visible = true;
      const mx = (armLWorld[0] + armRWorld[0]) * 0.5;
      const my = (armLWorld[1] + armRWorld[1]) * 0.5;
      scrollProp.position.set(mx, my + 0.04 * H, 0.002);
    }
    if (hasShield) {
      shieldGroup.visible = true;
      shieldGroup.position.set(armLWorld[0] - 0.26 * H, armLWorld[1] - 0.18 * H, 0.003);
      spearGroup.visible = true;
      spearGroup.position.set(armRWorld[0], armRWorld[1], 0.001);
      spearGroup.rotation.z = k === 'charge' ? -1.18 : -0.35;
    }
    if (hasCane) {
      caneGroup.visible = true;
      caneGroup.position.set(armRWorld[0], armRWorld[1], 0.002);
      if (k === 'walk') {
        const phase = (frame / 30) * 1.8 * Math.PI * 2;
        caneGroup.rotation.z = -0.22 + Math.sin(phase) * 0.32;
      } else if (k === 'tiphat') {
        caneGroup.rotation.z = -0.75;
      } else if (k === 'cheer') {
        caneGroup.rotation.z = -0.40;
      } else if (k === 'armswide') {
        caneGroup.rotation.z = -0.50;
      } else if (k === 'shout') {
        caneGroup.rotation.z = -0.35;
      } else {
        caneGroup.rotation.z = -0.18;
      }
    }
    if (k === 'holdpurse') {
      purseGroup.visible = true;
      purseGroup.position.set(armRWorld[0], armRWorld[1] - 0.10 * H, 0);
    } else if (k === 'tipcoins') {
      purseGroup.visible = true;
      purseGroup.position.set(armLWorld[0], armLWorld[1] - 0.06 * H, 0);
      coinsGroup.visible = true;
      for (let i = 0; i < coins.length; i++) {
        const phase = ((frame * 0.09 + i * 0.33) % 1);
        const cx = THREE.MathUtils.lerp(armRWorld[0], armLWorld[0], phase);
        const cy = THREE.MathUtils.lerp(armRWorld[1] - 0.03 * H, armLWorld[1] + 0.03 * H, phase);
        coins[i].position.set(cx, cy, 0.001);
      }
    } else if (k === 'holdpaper' || k === 'slamlectern') {
      rolledPaper.visible = true;
      rolledPaper.position.set(armRWorld[0], armRWorld[1], 0);
      rolledPaper.rotation.z = k === 'slamlectern' ? -1.15 : -0.35;
    } else if (k === 'readpaper' && !hasNewspaper) {
      openPaper.visible = true;
      const mx = (armLWorld[0] + armRWorld[0]) * 0.5;
      const my = (armLWorld[1] + armRWorld[1]) * 0.5;
      openPaper.position.set(mx, my + 0.04 * H, 0);
    } else if (k === 'carrycrate') {
      crate.visible = true;
      const mx = (armLWorld[0] + armRWorld[0]) * 0.5;
      const my = (armLWorld[1] + armRWorld[1]) * 0.5 + 0.12 * H;
      crate.position.set(mx, my, 0);
    } else if (k === 'stackcrate') {
      crate.visible = true;
      const mx = (armLWorld[0] + armRWorld[0]) * 0.5 + 0.06 * H;
      const my = (armLWorld[1] + armRWorld[1]) * 0.5 + 0.18 * H;
      crate.position.set(mx, my, 0);
    } else if (k === 'paintbrush') {
      paintBrush.visible = true;
      paintBrush.position.set(armRWorld[0], armRWorld[1] + 0.08 * H, 0);
      paintBrush.rotation.z = -0.3;
    } else if (k === 'binocularsup') {
      binocularsHeld.visible = true;
      const mx = (armLWorld[0] + armRWorld[0]) * 0.5;
      const my = (armLWorld[1] + armRWorld[1]) * 0.5;
      binocularsHeld.position.set(mx, my, 0.004);
    }
  }

  return { group: root, outlineMeshes, updateForPose };
}
