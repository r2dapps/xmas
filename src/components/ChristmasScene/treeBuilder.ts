import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  LightAnimationMode,
  LightColorTheme,
  LightingPreset,
  LightPatternDesign,
  TreeBaseStyle,
  TreeVariant,
} from '../../types/christmas';

import { computeBoughTransforms, getTreeVariantShapeMultiplier } from '../../utils/treeGeometryMath';

const LIGHT_COLOR_PALETTES: Record<LightColorTheme, number[]> = {
  warm_gold: [0xffd27d, 0xffae42, 0xffe8a3],
  multicolor: [0xff3b3b, 0xffd23f, 0x28d160, 0x3898ff, 0xc75cff],
  noel_classic: [0xd92638, 0xe5ca94, 0xfff4dc],
  frosted_ice: [0xb8e6ff, 0xffffff, 0x7cc4ff],
  aurora_emerald: [0x34d399, 0xd4b475, 0x6ee7b7],
  candy_cane: [0xe6293b, 0xfff6ea],
  bethlehem_starlight: [0xfff6dd, 0xffd27a, 0x9ecaff],
  royal_crimson_gold: [0xc81d2c, 0xe8c170, 0xfff1cf],
};

export interface BuiltTreeHandles {
  root: THREE.Group;
  boughRaycastProxy: THREE.Mesh;
  topperGroup: THREE.Group;
  topperLight: THREE.PointLight;
  fairyBulbsMesh: THREE.InstancedMesh;
  fairyGlowMaterial: THREE.MeshBasicMaterial;
  foliageMaterial: THREE.MeshStandardMaterial;
  foliageMesh: THREE.InstancedMesh;
  garlandWire: THREE.Mesh;
  updateVariant: (variant: TreeVariant, baseStyle?: TreeBaseStyle) => void;
  updateLighting: (
    preset: LightingPreset,
    christmasEveLit: boolean,
    elapsed: number,
    lightRamp?: number,
    lightColorTheme?: LightColorTheme,
    lightAnimation?: LightAnimationMode,
    lightPattern?: LightPatternDesign,
  ) => void;
  dispose: () => void;
}

function createCanvasBarkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3b2618';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    const h = 16 + (i % 34);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(22, 13, 8, 0.45)' : 'rgba(92, 62, 42, 0.32)';
    ctx.fillRect(x, y, 3 + (i % 4), h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  return tex;
}

function createTreeSkirtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ede3cf';
  ctx.fillRect(0, 0, 512, 512);

  // Outer Santa crimson velvet trim ring + champagne gold embroidery
  ctx.strokeStyle = '#9e1b24';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 256, 238, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#c5a263';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(256, 256, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(256, 256, 206, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle woven linen grain
  ctx.fillStyle = 'rgba(160, 140, 110, 0.08)';
  for (let y = 0; y < 512; y += 4) {
    ctx.fillRect(0, y, 512, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
  grad.addColorStop(0, 'rgba(4, 10, 7, 0.72)');
  grad.addColorStop(0.55, 'rgba(4, 10, 7, 0.28)');
  grad.addColorStop(1, 'rgba(4, 10, 7, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNeedleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const baseGrad = ctx.createLinearGradient(0, 0, 0, 128);
  baseGrad.addColorStop(0, '#a6bea8');
  baseGrad.addColorStop(0.55, '#dce8dd');
  baseGrad.addColorStop(1, '#ffffff');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 320; i++) {
    const x = (i * 37) % 128;
    const y = (i * 61) % 128;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(250, 253, 250, 0.72)' : 'rgba(130, 168, 140, 0.45)';
    ctx.fillRect(x, y, 2, 10);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createFivePointStarGeometry(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createStarRayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(64, 64);
  for (let k = 0; k < 4; k++) {
    ctx.save();
    ctx.rotate((k * Math.PI) / 4);
    const len = k % 2 ? 36 : 60;
    const grad = ctx.createLinearGradient(-len, 0, len, 0);
    grad.addColorStop(0, 'rgba(255, 210, 122, 0)');
    grad.addColorStop(0.5, 'rgba(255, 244, 200, 0.95)');
    grad.addColorStop(1, 'rgba(255, 210, 122, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.lineTo(0, -2.6);
    ctx.lineTo(len, 0);
    ctx.lineTo(0, 2.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, 24);
  core.addColorStop(0, 'rgba(255, 250, 224, 0.92)');
  core.addColorStop(0.4, 'rgba(255, 218, 130, 0.42)');
  core.addColorStop(1, 'rgba(255, 210, 120, 0)');
  ctx.fillStyle = core;
  ctx.fillRect(-64, -64, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const VARIANT_PALETTES: Record<
  TreeVariant,
  { base: number; tip: number; roughness: number; snowMix?: number; goldMix?: number; berryMix?: number }
> = {
  nordic_spruce: { base: 0x0b2a19, tip: 0x1d4d32, roughness: 0.72 },
  alpine_fir: { base: 0x103542, tip: 0x266575, roughness: 0.66, snowMix: 0.12 },
  frosted_cedar: { base: 0x143c2c, tip: 0x92aba0, roughness: 0.58, snowMix: 0.42 },
  white_snow: { base: 0xcbd5dc, tip: 0xf4f7f9, roughness: 0.52, snowMix: 0.65 },
  golden_tips: { base: 0x103a24, tip: 0x265e3b, roughness: 0.62, goldMix: 0.42 },
  crimson_berry: { base: 0x0a2918, tip: 0x1e5133, roughness: 0.62, berryMix: 0.08, goldMix: 0.11 },
  feathered_pine: { base: 0x0b2a19, tip: 0x1d4d32, roughness: 0.8 },
};

function createFeatheredFrondGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  let offset = 0;
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const dir = new THREE.Vector3();

  const needle = (
    x: number,
    y: number,
    dx: number,
    dy: number,
    dz: number,
    len: number,
    radius: number,
    shade: number,
  ) => {
    const g = new THREE.ConeGeometry(radius, len, 4, 1, true);
    g.translate(0, len / 2, 0);
    q.setFromUnitVectors(up, dir.set(dx, dy, dz).normalize());
    m.compose(new THREE.Vector3(x, y, 0), q, one);
    g.applyMatrix4(m);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(shade, shade, shade);
    }
    g.index?.array.forEach((v) => idx.push(v + offset));
    offset += p.count;
    g.dispose();
  };

  for (let k = 0; k < 15; k++) {
    const x = k / 15;
    const y = -0.38 * x * x;
    const taper = 1 - x * 0.65;
    needle(x, y, 1, -0.76 * x, 0, 0.11, 0.022, 0.4);
    for (const side of [-1, 1]) {
      needle(x, y, 0.5, -0.25, side * 0.9, 0.5 * taper + 0.14, 0.045, 0.55 + 0.45 * x);
      needle(x, y + 0.01, 0.45, 0.6, side * 0.55, 0.4 * taper + 0.1, 0.04, 0.5 + 0.5 * x);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  return geo;
}

export function buildChristmasTree(
  initialVariant: TreeVariant,
  maxAnisotropy: number,
): BuiltTreeHandles {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Soft contact shadow disc at ground level (y = 0.015)
  const shadowTex = createRadialShadowTexture();
  disposables.push(shadowTex);
  const contactShadowGeo = new THREE.CircleGeometry(3.35, 48);
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.7,
  });
  const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  root.add(contactShadow);
  disposables.push(contactShadowGeo, contactShadowMat);

  // 2. Plush Ivory & Santa Crimson Embroidered Tree Skirt
  const skirtTex = createTreeSkirtTexture();
  skirtTex.anisotropy = maxAnisotropy;
  disposables.push(skirtTex);
  const skirtGeo = new THREE.ConeGeometry(2.26, 0.14, 48, 1, false);
  const skirtMat = new THREE.MeshStandardMaterial({
    map: skirtTex,
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.04,
  });
  const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
  skirtMesh.position.y = 0.07;
  skirtMesh.receiveShadow = true;
  root.add(skirtMesh);
  disposables.push(skirtGeo, skirtMat);

  // 3. Brass Tree Stand Collar + Bark Trunk
  const standGeo = new THREE.CylinderGeometry(0.32, 0.44, 0.24, 24);
  const standMat = new THREE.MeshStandardMaterial({
    color: 0xc29e56,
    metalness: 0.88,
    roughness: 0.24,
  });
  const standMesh = new THREE.Mesh(standGeo, standMat);
  standMesh.position.y = 0.22;
  standMesh.castShadow = true;
  root.add(standMesh);
  disposables.push(standGeo, standMat);

  const barkTex = createCanvasBarkTexture();
  barkTex.anisotropy = maxAnisotropy;
  disposables.push(barkTex);
  const trunkGeo = new THREE.CylinderGeometry(0.08, 0.28, 5.75, 18);
  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkTex,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.02,
  });
  const trunkMesh = new THREE.Mesh(trunkGeo, trunkMat);
  trunkMesh.position.y = 2.95;
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  root.add(trunkMesh);
  disposables.push(trunkGeo, trunkMat);

  // Inner dark evergreen core cone & crown leader (eliminates see-through gaps near top)
  const innerCoreGeo = new THREE.ConeGeometry(1.18, 4.35, 18);
  const innerCoreMat = new THREE.MeshStandardMaterial({
    color: 0x0a2a18,
    roughness: 0.96,
    metalness: 0.0,
  });
  const innerCoreMesh = new THREE.Mesh(innerCoreGeo, innerCoreMat);
  innerCoreMesh.position.y = 2.95;
  root.add(innerCoreMesh);

  const crownLeadGeo = new THREE.ConeGeometry(0.24, 1.05, 10);
  const crownLeadMat = new THREE.MeshStandardMaterial({
    color: 0x164a2c,
    roughness: 0.85,
    metalness: 0.02,
  });
  const crownLeadMesh = new THREE.Mesh(crownLeadGeo, crownLeadMat);
  crownLeadMesh.position.y = 5.38;
  root.add(crownLeadMesh);
  disposables.push(innerCoreGeo, innerCoreMat, crownLeadGeo, crownLeadMat);

  // 4. Sculpted Pine Bough Fronds via InstancedMesh
  const needleTex = createNeedleTexture();
  needleTex.anisotropy = maxAnisotropy;
  disposables.push(needleTex);

  const frondSpecs = [
    { rx: 0, ry: 0, rz: 0, sx: 0.96, sy: 1.02, sz: 0.44, tx: 0, ty: 0.54, tz: 0 },
    { rx: 0.08, ry: 0.36, rz: -0.14, sx: 0.65, sy: 0.84, sz: 0.36, tx: -0.17, ty: 0.48, tz: 0.03 },
    { rx: 0.08, ry: -0.36, rz: 0.14, sx: 0.65, sy: 0.84, sz: 0.36, tx: 0.17, ty: 0.48, tz: 0.03 },
    { rx: -0.14, ry: 0.16, rz: 0, sx: 0.58, sy: 0.76, sz: 0.38, tx: 0, ty: 0.46, tz: -0.07 },
    { rx: 0.16, ry: -0.14, rz: 0, sx: 0.55, sy: 0.7, sz: 0.34, tx: 0, ty: 0.42, tz: 0.07 },
  ];
  const frondParts = frondSpecs.map((spec) => {
    const part = new THREE.ConeGeometry(0.33, 1.08, 6, 2);
    part.scale(spec.sx, spec.sy, spec.sz);
    part.translate(spec.tx, spec.ty, spec.tz);
    part.rotateX(spec.rx);
    part.rotateY(spec.ry);
    part.rotateZ(spec.rz);
    return part;
  });
  const mergedBough = mergeGeometries(frondParts, false);
  frondParts.forEach((p) => p.dispose());
  const boughGeo = mergedBough ?? new THREE.ConeGeometry(0.38, 1.15, 7, 2);
  boughGeo.rotateX(Math.PI / 2);

  const foliageMaterial = new THREE.MeshStandardMaterial({
    map: needleTex,
    color: 0xffffff,
    roughness: VARIANT_PALETTES[initialVariant].roughness,
    metalness: 0.05,
  });

  const sharedBoughs = computeBoughTransforms();
  const boughTransforms: {
    pos: THREE.Vector3;
    rotY: number;
    pitch: number;
    scale: THREE.Vector3;
    tierFrac: number;
  }[] = sharedBoughs.map((b) => ({
    pos: new THREE.Vector3(b.pos.x, b.pos.y, b.pos.z),
    rotY: b.rotY,
    pitch: b.pitch,
    scale: new THREE.Vector3(b.scale.x, b.scale.y, b.scale.z),
    tierFrac: b.tierFrac,
  }));

  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    boughTransforms.push({
      pos: new THREE.Vector3(Math.cos(a) * 0.04, 5.12, Math.sin(a) * 0.04),
      rotY: a,
      pitch: -1.16,
      scale: new THREE.Vector3(0.42, 0.42, 0.52),
      tierFrac: 1,
    });
  }

  const foliageMesh = new THREE.InstancedMesh(boughGeo, foliageMaterial, boughTransforms.length);
  foliageMesh.castShadow = true;
  foliageMesh.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const baseColor = new THREE.Color();
  const tipColor = new THREE.Color();
  const instanceColor = new THREE.Color();

  boughTransforms.forEach((b, idx) => {
    dummy.position.copy(b.pos);
    dummy.rotation.set(0, 0, 0);
    dummy.rotateY(b.rotY);
    dummy.rotateX(b.pitch);
    dummy.scale.copy(b.scale);
    dummy.updateMatrix();
    foliageMesh.setMatrixAt(idx, dummy.matrix);
  });
  foliageMesh.instanceMatrix.needsUpdate = true;
  foliageMesh.computeBoundingSphere();
  root.add(foliageMesh);
  disposables.push(boughGeo, foliageMaterial);

  // 4b. Feathered Drooping Frond Tree Style (from uploaded ChristmasTree.ts)
  const featheredGroup = new THREE.Group();
  const fGeo = createFeatheredFrondGeometry();
  const fMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    side: THREE.DoubleSide,
    envMapIntensity: 0.15,
  });
  const fBaseY = 0.72;
  const fHeight = 4.95;
  const fBaseRadius = 1.92;
  const fWhorls = 13;
  const fSlots: Array<{ y: number; a: number; s: number }> = [];
  let fSeed = 7;
  const fRng = () => {
    fSeed = (fSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(fSeed ^ (fSeed >>> 15), 1 | fSeed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < fWhorls; i++) {
    const y = fBaseY + 0.15 + (i * (fHeight - 0.65)) / (fWhorls - 1);
    const r = Math.max(0.24, fBaseRadius * (1 - (y - fBaseY) / fHeight)) + 0.16;
    const n = Math.max(4, Math.round(10 - i * 0.5));
    for (let j = 0; j < n; j++) {
      for (let layer = 0; layer < 2; layer++) {
        fSlots.push({
          y: y - layer * 0.14,
          a: ((j + layer * 0.5) / n) * Math.PI * 2 + i * 0.7 + (fRng() - 0.5) * 0.25,
          s: r * (layer ? 0.78 : 1),
        });
      }
    }
  }
  const featheredMesh = new THREE.InstancedMesh(fGeo, fMat, fSlots.length);
  const fCol = new THREE.Color();
  fSlots.forEach((f, i) => {
    dummy.position.set(0, f.y, 0);
    dummy.rotation.set(0, -f.a, (fRng() - 0.5) * 0.2 - 0.04);
    dummy.scale.set(f.s, 1 + 0.12 * f.s, 1 + 0.12 * f.s);
    dummy.updateMatrix();
    featheredMesh.setMatrixAt(i, dummy.matrix);
    fCol.setHSL(0.38 + fRng() * 0.04, 0.6, 0.28 + fRng() * 0.12);
    featheredMesh.setColorAt(i, fCol);
  });
  featheredMesh.instanceMatrix.needsUpdate = true;
  if (featheredMesh.instanceColor) featheredMesh.instanceColor.needsUpdate = true;
  featheredMesh.castShadow = true;
  featheredMesh.receiveShadow = true;
  featheredGroup.add(featheredMesh);
  featheredGroup.visible = false;
  root.add(featheredGroup);
  disposables.push(fGeo, fMat);

  // 4c. Grand Noble Fir Sculpted Tiered Cushion Tree Style ('royal_noble')
  const nobleGroup = new THREE.Group();
  const nobleTuftSpecs = [
    { rx: -0.18, ry: 0, rz: 0, sx: 1.05, sy: 0.96, sz: 0.58, tx: 0, ty: 0.5, tz: 0.05 },
    { rx: -0.1, ry: 0.42, rz: -0.2, sx: 0.78, sy: 0.82, sz: 0.48, tx: -0.22, ty: 0.44, tz: 0.04 },
    { rx: -0.1, ry: -0.42, rz: 0.2, sx: 0.78, sy: 0.82, sz: 0.48, tx: 0.22, ty: 0.44, tz: 0.04 },
    { rx: -0.32, ry: 0.22, rz: -0.1, sx: 0.68, sy: 0.74, sz: 0.44, tx: -0.11, ty: 0.58, tz: 0.11 },
    { rx: -0.32, ry: -0.22, rz: 0.1, sx: 0.68, sy: 0.74, sz: 0.44, tx: 0.11, ty: 0.58, tz: 0.11 },
    { rx: 0.14, ry: 0, rz: 0, sx: 0.82, sy: 0.72, sz: 0.46, tx: 0, ty: 0.34, tz: -0.06 },
  ];
  const nobleParts = nobleTuftSpecs.map((spec) => {
    const part = new THREE.ConeGeometry(0.36, 0.98, 7, 2);
    part.scale(spec.sx, spec.sy, spec.sz);
    part.translate(spec.tx, spec.ty, spec.tz);
    part.rotateX(spec.rx);
    part.rotateY(spec.ry);
    part.rotateZ(spec.rz);
    return part;
  });
  const mergedNoble = mergeGeometries(nobleParts, false);
  nobleParts.forEach((p) => p.dispose());
  const nobleGeo = mergedNoble ?? new THREE.ConeGeometry(0.42, 1.04, 7, 2);
  nobleGeo.rotateX(Math.PI / 2);

  const nobleMat = new THREE.MeshStandardMaterial({
    map: needleTex,
    color: 0xffffff,
    roughness: 0.64,
    metalness: 0.06,
  });

  const nobleSlots: Array<{
    pos: THREE.Vector3;
    rotY: number;
    pitch: number;
    scale: THREE.Vector3;
    tierFrac: number;
  }> = [];
  const nobleTiers = 14;
  for (let tier = 0; tier < nobleTiers; tier++) {
    const frac = tier / (nobleTiers - 1);
    const y = 0.86 + frac * 4.42;
    const countInTier = Math.max(6, Math.round(28 - frac * 19));
    const radiusScale = 1.72 * Math.pow(1 - frac * 0.82, 0.92);
    const widthScale = 1.24 - frac * 0.62;
    for (let j = 0; j < countInTier; j++) {
      const jitter = ((tier * 11 + j * 13) % 19) / 19 - 0.5;
      const angle = (j / countInTier) * Math.PI * 2 + tier * 0.68 + jitter * 0.14;
      const sVar = 0.92 + (((tier * 5 + j * 3) % 10) / 10) * 0.18;
      // Gently upturned noble-fir bough attitude (lush sculpted cushions)
      const pitch = 0.08 - frac * 0.24 + jitter * 0.06;
      nobleSlots.push({
        pos: new THREE.Vector3(Math.cos(angle) * 0.12, y + jitter * 0.07, Math.sin(angle) * 0.12),
        rotY: -angle + Math.PI / 2,
        pitch,
        scale: new THREE.Vector3(widthScale * sVar, widthScale * 0.96 * sVar, radiusScale * sVar),
        tierFrac: frac,
      });
    }
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    nobleSlots.push({
      pos: new THREE.Vector3(Math.cos(a) * 0.05, 5.2, Math.sin(a) * 0.05),
      rotY: a,
      pitch: -1.18,
      scale: new THREE.Vector3(0.46, 0.46, 0.54),
      tierFrac: 1,
    });
  }

  const nobleMesh = new THREE.InstancedMesh(nobleGeo, nobleMat, nobleSlots.length);
  nobleMesh.castShadow = true;
  nobleMesh.receiveShadow = true;
  nobleSlots.forEach((slot, idx) => {
    dummy.position.copy(slot.pos);
    dummy.rotation.set(0, 0, 0);
    dummy.rotateY(slot.rotY);
    dummy.rotateX(slot.pitch);
    dummy.scale.copy(slot.scale);
    dummy.updateMatrix();
    nobleMesh.setMatrixAt(idx, dummy.matrix);
  });
  nobleMesh.instanceMatrix.needsUpdate = true;
  nobleMesh.computeBoundingSphere();
  nobleGroup.add(nobleMesh);
  nobleGroup.visible = false;
  root.add(nobleGroup);
  disposables.push(nobleGeo, nobleMat);

  const applyVariantColors = (variant: TreeVariant, baseStyle: TreeBaseStyle = 'classic') => {
    const isFeathered = baseStyle === 'feathered' || variant === 'feathered_pine';
    const isNoble = !isFeathered && baseStyle === 'royal_noble';
    foliageMesh.visible = !isFeathered && !isNoble;
    featheredGroup.visible = isFeathered;
    nobleGroup.visible = isNoble;
    const resolvedVariant: TreeVariant =
      variant === 'feathered_pine' ? 'nordic_spruce' : variant;
    const pal = VARIANT_PALETTES[resolvedVariant] ?? VARIANT_PALETTES.nordic_spruce;
    foliageMaterial.roughness = pal.roughness;
    nobleMat.roughness = Math.max(0.48, pal.roughness - 0.05);
    baseColor.setHex(pal.base);
    tipColor.setHex(pal.tip);
    const shapeMult = getTreeVariantShapeMultiplier(resolvedVariant);

    trunkMesh.scale.set(1, shapeMult.y, 1);
    trunkMesh.position.y = 2.95 * shapeMult.y;
    innerCoreMesh.scale.set(shapeMult.xz, shapeMult.y, shapeMult.xz);
    innerCoreMesh.position.y = 2.95 * shapeMult.y;
    crownLeadMesh.scale.set(shapeMult.xz, shapeMult.y, shapeMult.xz);
    crownLeadMesh.position.y = 5.38 * shapeMult.y;
    innerCoreMat.color.setHex(resolvedVariant === 'white_snow' ? 0xb5c2ca : 0x0a2a18);
    crownLeadMat.color.setHex(
      resolvedVariant === 'white_snow'
        ? 0xdce5ea
        : resolvedVariant === 'alpine_fir'
          ? 0x174f5c
          : 0x164a2c,
    );
    topperGroup.position.y = 6.02 * shapeMult.y;
    ribbonMesh.scale.set(shapeMult.xz, shapeMult.y, shapeMult.xz);
    boughRaycastProxy.scale.set(shapeMult.xz, shapeMult.y, shapeMult.xz);
    boughRaycastProxy.position.y = 3.1 * shapeMult.y;
    garlandWire.scale.set(shapeMult.xz, shapeMult.y, shapeMult.xz);
    fairyBulbsMesh.scale.set(shapeMult.xz, shapeMult.y, shapeMult.xz);
    featheredGroup.scale.set(shapeMult.xz, shapeMult.y, shapeMult.xz);
    nobleGroup.scale.set(shapeMult.xz, shapeMult.y, shapeMult.xz);

    if (resolvedVariant === 'alpine_fir') {
      ribbonMat.color.setHex(0xdbe8f5);
      ribbonMat.emissive.setHex(0x1f3548);
    } else if (resolvedVariant === 'frosted_cedar' || resolvedVariant === 'crimson_berry') {
      ribbonMat.color.setHex(0xb41f2a);
      ribbonMat.emissive.setHex(0x3a080d);
    } else if (resolvedVariant === 'white_snow') {
      ribbonMat.color.setHex(0x9e1b24);
      ribbonMat.emissive.setHex(0x33070b);
    } else {
      ribbonMat.color.setHex(0xe3c27a);
      ribbonMat.emissive.setHex(0x3b270b);
    }

    const accentColor = new THREE.Color();
    const pickFoliageColor = (
      idx: number,
      tierFrac: number,
      out: THREE.Color,
      snowHex: number,
      goldHex: number,
    ) => {
      const rand = ((idx * 37) % 100) / 100;
      if (pal.berryMix && rand < pal.berryMix) {
        accentColor.setHex(0x8e1924);
        out.copy(baseColor).lerp(accentColor, 0.54);
      } else if (pal.snowMix && rand < pal.snowMix) {
        out.setHex(snowHex);
      } else if (pal.goldMix && rand < (pal.berryMix ?? 0) + pal.goldMix) {
        accentColor.setHex(goldHex);
        out.copy(tipColor).lerp(accentColor, 0.62);
      } else {
        const mix = (((idx * 17) % 100) / 100) * 0.48 + tierFrac * 0.42;
        out.copy(baseColor).lerp(tipColor, Math.min(1, mix));
      }
    };

    if (isFeathered) {
      fMat.roughness = pal.roughness;
      const fColor = new THREE.Color();
      for (let i = 0; i < featheredMesh.count; i++) {
        const tierMix = i / Math.max(1, featheredMesh.count - 1);
        pickFoliageColor(i, tierMix, fColor, 0xdbe5ec, 0xc9a864);
        featheredMesh.setColorAt(i, fColor);
      }
      if (featheredMesh.instanceColor) {
        featheredMesh.instanceColor.needsUpdate = true;
      }
      return;
    }

    if (isNoble) {
      nobleSlots.forEach((slot, idx) => {
        pickFoliageColor(idx, slot.tierFrac, instanceColor, 0xedf4f8, 0xd9b878);
        nobleMesh.setColorAt(idx, instanceColor);
      });
      if (nobleMesh.instanceColor) {
        nobleMesh.instanceColor.needsUpdate = true;
      }
      return;
    }

    boughTransforms.forEach((b, idx) => {
      dummy.position.set(b.pos.x * shapeMult.xz, b.pos.y * shapeMult.y, b.pos.z * shapeMult.xz);
      dummy.rotation.set(0, 0, 0);
      dummy.rotateY(b.rotY);
      dummy.rotateX(b.pitch);
      dummy.scale.set(b.scale.x * shapeMult.xz, b.scale.y * shapeMult.y, b.scale.z * shapeMult.xz);
      dummy.updateMatrix();
      foliageMesh.setMatrixAt(idx, dummy.matrix);

      pickFoliageColor(idx, b.tierFrac, instanceColor, 0xeaf2f6, 0xd4b475);
      foliageMesh.setColorAt(idx, instanceColor);
    });
    foliageMesh.instanceMatrix.needsUpdate = true;
    if (foliageMesh.instanceColor) {
      foliageMesh.instanceColor.needsUpdate = true;
    }
  };

  // 5. Invisible raycast proxy cone for accurate ornament placement
  const proxyGeo = new THREE.ConeGeometry(2.04, 4.75, 24);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  const boughRaycastProxy = new THREE.Mesh(proxyGeo, proxyMat);
  boughRaycastProxy.position.y = 3.1;
  boughRaycastProxy.userData.isTreeSurface = true;
  root.add(boughRaycastProxy);
  disposables.push(proxyGeo, proxyMat);

  // 6. Sweeping Champagne Gold Mesh Ribbon Cascade (inspired by luxury Christmas tree draping)
  const ribbonPts: THREE.Vector3[] = [];
  const ribbonTurns = 4.2;
  for (let i = 0; i <= 96; i++) {
    const t = i / 96;
    const y = 1.08 + t * 3.98 + Math.sin(t * Math.PI * 10) * 0.08;
    const r = Math.max(0.26, 1.84 * (1 - t * 0.86));
    const theta = t * Math.PI * 2 * ribbonTurns + 0.5;
    ribbonPts.push(new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r));
  }
  const ribbonCurve = new THREE.CatmullRomCurve3(ribbonPts);
  const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 110, 0.026, 6, false);
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3c27a,
    metalness: 0.78,
    roughness: 0.28,
    clearcoat: 0.45,
    emissive: 0x3b270b,
    emissiveIntensity: 0.35,
  });
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  root.add(ribbonMesh);
  disposables.push(ribbonGeo, ribbonMat);

  // 7. Dense Warm Amber Fairy Light Garland (192 glowing micro-bulbs nested outer & inner)
  const curvePts: THREE.Vector3[] = [];
  const turns = 7.5;
  const samples = 130;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const y = 0.96 + t * 4.32;
    const r = Math.max(0.2, 1.82 * (1 - t * 0.87)) + Math.sin(t * 28) * 0.05;
    const theta = t * Math.PI * 2 * turns;
    curvePts.push(new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(curvePts);
  const wireGeo = new THREE.TubeGeometry(garlandCurve, 130, 0.009, 5, false);
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0x102418,
    roughness: 0.75,
    metalness: 0.15,
  });
  const garlandWire = new THREE.Mesh(wireGeo, wireMat);
  root.add(garlandWire);
  disposables.push(wireGeo, wireMat);

  const bulbCount = 192;
  const bulbGeo = new THREE.SphereGeometry(0.034, 8, 8);
  const fairyGlowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  });
  const fairyBulbsMesh = new THREE.InstancedMesh(bulbGeo, fairyGlowMaterial, bulbCount);
  const bulbColor = new THREE.Color();
  const bulbPatterns: Record<LightPatternDesign, THREE.Vector3[]> = {
    spiral: [],
    vertical_cascade: [],
    ring_tiers: [],
    cathedral_drape: [],
  };
  for (let i = 0; i < bulbCount; i++) {
    const t = i / (bulbCount - 1);
    // 1. Spiral garland
    const spPt = garlandCurve.getPointAt(t).clone();
    if (i % 3 === 1) {
      spPt.x *= 0.84;
      spPt.z *= 0.84;
    }
    bulbPatterns.spiral.push(spPt);

    // 2. Vertical cascade (8 drapes from star down to lower boughs)
    const strand = i % 8;
    const strandFrac = Math.floor(i / 8) / (bulbCount / 8 - 1);
    const vY = 1.0 + (1 - strandFrac) * 4.25;
    const vR = Math.max(0.22, 1.84 * (1 - (1 - strandFrac) * 0.87));
    const vTheta = (strand / 8) * Math.PI * 2 + Math.sin(strandFrac * 4) * 0.08;
    bulbPatterns.vertical_cascade.push(
      new THREE.Vector3(Math.cos(vTheta) * vR, vY, Math.sin(vTheta) * vR),
    );

    // 3. Concentric horizontal ring tiers (6 rings)
    const ringIdx = Math.min(5, Math.floor((i / bulbCount) * 6));
    const ringFrac = ringIdx / 5;
    const rY = 1.1 + ringFrac * 3.95;
    const rR = Math.max(0.26, 1.78 * (1 - ringFrac * 0.84));
    const perRing = bulbCount / 6;
    const rTheta = ((i % perRing) / perRing) * Math.PI * 2;
    bulbPatterns.ring_tiers.push(
      new THREE.Vector3(Math.cos(rTheta) * rR, rY, Math.sin(rTheta) * rR),
    );

    // 4. Scalloped Cathedral Swag Drapes (6 festive catenary tiers)
    const swagDip = Math.abs(Math.sin(rTheta * 3 + ringIdx * 0.5)) * (0.28 * (1 - ringFrac * 0.55));
    const cY = Math.max(0.95, rY - swagDip);
    const cR = Math.max(0.26, 1.84 * (1 - ((cY - 0.95) / 4.4) * 0.84));
    bulbPatterns.cathedral_drape.push(
      new THREE.Vector3(Math.cos(rTheta) * cR, cY, Math.sin(rTheta) * cR),
    );

    dummy.position.copy(spPt);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    fairyBulbsMesh.setMatrixAt(i, dummy.matrix);
  }
  const bulbPositions = bulbPatterns.spiral;
  void bulbPositions;
  fairyBulbsMesh.instanceMatrix.needsUpdate = true;
  fairyBulbsMesh.computeBoundingSphere();
  root.add(fairyBulbsMesh);
  disposables.push(bulbGeo, fairyGlowMaterial);

  // Warm interior tree glow lights so baubles & crimson ornaments reflect candlelight
  const innerLowerGlow = new THREE.PointLight(0xffb85c, 2.2, 5.2, 1.7);
  innerLowerGlow.position.set(0.35, 1.85, 0.85);
  root.add(innerLowerGlow);

  const innerMidGlow = new THREE.PointLight(0xffc978, 1.9, 4.8, 1.7);
  innerMidGlow.position.set(-0.35, 3.6, 0.7);
  root.add(innerMidGlow);

  // 8. Radiant Bethlehem Star Topper raised cleanly above the crown needles
  const topperGroup = new THREE.Group();
  topperGroup.position.set(0, 6.02, 0);

  const collarGeo = new THREE.CylinderGeometry(0.034, 0.072, 0.48, 16);
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xedd08c,
    metalness: 0.94,
    roughness: 0.14,
    clearcoat: 0.7,
    emissive: 0x6b4b16,
    emissiveIntensity: 0.35,
  });
  const collar = new THREE.Mesh(collarGeo, goldMat);
  collar.position.y = -0.34;
  topperGroup.add(collar);

  const outerStarGeo = createFivePointStarGeometry(0.38, 0.16, 0.07);
  const outerStar = new THREE.Mesh(outerStarGeo, goldMat);
  topperGroup.add(outerStar);

  // Secondary rotated burst behind main star for depth
  const burstGeo = createFivePointStarGeometry(0.26, 0.06, 0.04);
  const burstStar = new THREE.Mesh(burstGeo, goldMat);
  burstStar.rotation.z = Math.PI / 5;
  burstStar.position.z = -0.025;
  topperGroup.add(burstStar);

  const innerStarGeo = createFivePointStarGeometry(0.18, 0.08, 0.095);
  const innerStarMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: 0xffd06e,
    emissiveIntensity: 2.5,
    roughness: 0.12,
    metalness: 0.15,
  });
  const innerStar = new THREE.Mesh(innerStarGeo, innerStarMat);
  topperGroup.add(innerStar);

  const topperLight = new THREE.PointLight(0xffdca0, 3.4, 8.8, 1.7);
  topperLight.position.set(0, 0.05, 0.24);
  topperGroup.add(topperLight);

  const starRayTex = createStarRayTexture();
  const starRayMat = new THREE.SpriteMaterial({
    map: starRayTex,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.72,
  });
  const starRaySprite = new THREE.Sprite(starRayMat);
  starRaySprite.scale.setScalar(1.55);
  starRaySprite.position.z = -0.02;
  topperGroup.add(starRaySprite);

  root.add(topperGroup);
  disposables.push(
    collarGeo,
    outerStarGeo,
    burstGeo,
    innerStarGeo,
    goldMat,
    innerStarMat,
    starRayTex,
    starRayMat,
  );

  applyVariantColors(initialVariant);

  return {
    root,
    boughRaycastProxy,
    topperGroup,
    topperLight,
    fairyBulbsMesh,
    fairyGlowMaterial,
    foliageMaterial,
    foliageMesh,
    garlandWire,
    updateVariant: applyVariantColors,
    updateLighting: (
      preset: LightingPreset,
      christmasEveLit: boolean,
      elapsed: number,
      lightRamp = 1,
      lightColorTheme: LightColorTheme = 'warm_gold',
      lightAnimation: LightAnimationMode = 'twinkle',
      lightPattern: LightPatternDesign = 'spiral',
    ) => {
      const lm = Math.max(0.08, Math.min(1, lightRamp));
      const eveBoost = christmasEveLit ? 1.45 : 1.0;
      const baseIntensity =
        preset === 'midnight_starlight'
          ? 1.55
          : preset === 'christmas_eve_glow'
            ? 1.85
            : 1.4;
      const hdrGain = baseIntensity * eveBoost * (0.28 + 0.72 * lm);
      const palette = LIGHT_COLOR_PALETTES[lightColorTheme] ?? LIGHT_COLOR_PALETTES.warm_gold;
      const activePositions = bulbPatterns[lightPattern] ?? bulbPatterns.spiral;
      garlandWire.visible = lightPattern === 'spiral';

      topperLight.intensity =
        ((christmasEveLit ? 4.6 : 3.1) + Math.sin(elapsed * 2.2) * 0.25) * lm;
      innerStarMat.emissiveIntensity = (christmasEveLit ? 3.1 : 2.35) * (0.22 + 0.78 * lm);
      innerLowerGlow.intensity = (christmasEveLit ? 3.1 : 2.1) * lm;
      innerMidGlow.intensity = (christmasEveLit ? 2.6 : 1.8) * lm;

      starRayMat.opacity = (christmasEveLit ? 0.92 : 0.68) * lm;
      starRayMat.rotation = elapsed * 0.14;
      starRaySprite.scale.setScalar(
        (christmasEveLit ? 1.82 : 1.48) + 0.14 * Math.sin(elapsed * 2.1),
      );

      for (let i = 0; i < bulbCount; i++) {
        const pt = activePositions[i];
        let wave = 0.85 + 0.3 * Math.sin(elapsed * 2.4 + i * 0.85);
        let colorGain = hdrGain * (0.85 + 0.25 * wave);
        let paletteIdx = i % palette.length;

        if (lightAnimation === 'rgb_chase') {
          const chase = (elapsed * 4.5 - i * 0.18) % palette.length;
          paletteIdx = Math.floor((chase + palette.length) % palette.length);
          wave = 0.95 + 0.35 * Math.sin(elapsed * 6.0 - i * 0.4);
          colorGain = hdrGain * (0.9 + 0.35 * wave);
        } else if (lightAnimation === 'wave') {
          const heightWave = Math.sin(elapsed * 3.2 - pt.y * 1.45);
          wave = 0.75 + 0.55 * Math.max(0, heightWave);
          colorGain = hdrGain * (0.45 + 0.95 * Math.max(0, heightWave));
        } else if (lightAnimation === 'breathing') {
          const breath = 0.5 + 0.5 * Math.sin(elapsed * 1.6);
          wave = 0.7 + 0.5 * breath;
          colorGain = hdrGain * (0.35 + 1.05 * breath);
        } else if (lightAnimation === 'sparkle') {
          const flash = Math.pow(Math.max(0, Math.sin(elapsed * 7.5 + i * 2.31)), 6);
          wave = 0.75 + 0.65 * flash;
          colorGain = hdrGain * (0.45 + 1.35 * flash);
        } else if (lightAnimation === 'candle_flicker') {
          const flame =
            0.5 +
            0.28 * Math.sin(elapsed * 5.2 + i * 1.9) +
            0.22 * Math.sin(elapsed * 11.7 + i * 3.7);
          wave = 0.82 + 0.36 * flame;
          colorGain = hdrGain * (0.68 + 0.72 * flame);
        } else if (lightAnimation === 'aurora_sweep') {
          const angle = Math.atan2(pt.z, pt.x);
          const ribbon = 0.5 + 0.5 * Math.sin(elapsed * 2.1 - pt.y * 1.15 + angle * 1.6);
          paletteIdx = Math.floor(ribbon * palette.length) % palette.length;
          wave = 0.78 + 0.52 * ribbon;
          colorGain = hdrGain * (0.55 + 1.05 * ribbon);
        }

        dummy.position.copy(pt);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar((christmasEveLit ? wave * 1.18 : wave) * (0.65 + 0.35 * lm));
        dummy.updateMatrix();
        fairyBulbsMesh.setMatrixAt(i, dummy.matrix);

        const hex = palette[paletteIdx];
        bulbColor.setHex(hex).multiplyScalar(colorGain);
        fairyBulbsMesh.setColorAt(i, bulbColor);
      }
      fairyBulbsMesh.instanceMatrix.needsUpdate = true;
      if (fairyBulbsMesh.instanceColor) {
        fairyBulbsMesh.instanceColor.needsUpdate = true;
      }
    },
    dispose: () => {
      foliageMesh.dispose();
      featheredMesh.dispose();
      nobleMesh.dispose();
      fairyBulbsMesh.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
