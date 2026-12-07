import * as THREE from 'three';
import { LightingPreset } from '../../types/christmas';

export interface SkyAtmosphereHandles {
  group: THREE.Group;
  update: (preset: LightingPreset, elapsed: number, lightRamp: number) => void;
  dispose: () => void;
}

const PRESET_SKY_COLORS: Record<
  LightingPreset,
  { zenith: number; mid: number; horizon: number }
> = {
  candlelight_evening: {
    zenith: 0x05140c,
    mid: 0x0e251a,
    horizon: 0x3b2818,
  },
  midnight_starlight: {
    zenith: 0x020710,
    mid: 0x08172b,
    horizon: 0x1a304d,
  },
  christmas_eve_glow: {
    zenith: 0x08120c,
    mid: 0x15271a,
    horizon: 0x5c3417,
  },
};

function createSoftGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 252, 240, 1)');
  grad.addColorStop(0.28, 'rgba(255, 215, 145, 0.72)');
  grad.addColorStop(1, 'rgba(255, 184, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarDotTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.45, 'rgba(255, 244, 216, 0.65)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSkyAtmosphere(initialPreset: LightingPreset): SkyAtmosphereHandles {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const glowTex = createSoftGlowTexture();
  const dotTex = createStarDotTexture();
  disposables.push(glowTex, dotTex);

  // 1. Seamless Gradient Night Sky Dome
  const initColors = PRESET_SKY_COLORS[initialPreset];
  const skyGeo = new THREE.SphereGeometry(56, 20, 14);
  const skyUniforms = {
    uZenith: { value: new THREE.Color(initColors.zenith) },
    uMid: { value: new THREE.Color(initColors.mid) },
    uHorizon: { value: new THREE.Color(initColors.horizon) },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader:
      'varying float vH; void main() { vH = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:
      'uniform vec3 uZenith, uMid, uHorizon; varying float vH; void main() { vec3 col = mix(uMid, uZenith, smoothstep(-0.04, 0.72, vH)); col = mix(col, uHorizon, smoothstep(0.22, -0.02, vH) * 0.52); gl_FragColor = vec4(col, 1.0); }',
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.renderOrder = -2;
  group.add(skyDome);
  disposables.push(skyGeo, skyMat);

  // 2. Crisp Starfield high in winter dome
  const starCount = 240;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 137.5) % 360) * (Math.PI / 180);
    const elev = 0.14 + (((i * 73) % 100) / 100) * 1.18;
    const rad = 50;
    starPos[i * 3] = Math.cos(theta) * Math.cos(elev) * rad;
    starPos[i * 3 + 1] = Math.sin(elev) * rad;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(elev) * rad;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    map: dotTex,
    color: 0xfff3d4,
    size: 0.95,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);
  disposables.push(starGeo, starMat);

  // 3. Distant Winter Moon + Soft Halo
  const moonPos = new THREE.Vector3(-22, 22, -34);
  const moonGeo = new THREE.SphereGeometry(2.1, 24, 16);
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xfff6e0, fog: false });
  const moon = new THREE.Mesh(moonGeo, moonMat);
  moon.position.copy(moonPos);
  group.add(moon);
  disposables.push(moonGeo, moonMat);

  const moonHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbcd3ff,
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    fog: false,
  });
  const moonHalo = new THREE.Sprite(moonHaloMat);
  moonHalo.position.copy(moonPos);
  moonHalo.scale.setScalar(13.5);
  group.add(moonHalo);
  disposables.push(moonHaloMat);

  // 4. Distant Warm Sanctuary Bokeh Lights along outer woodland horizon
  const bokehCount = 56;
  const bokehPos = new Float32Array(bokehCount * 3);
  for (let i = 0; i < bokehCount; i++) {
    const a = (i / bokehCount) * Math.PI * 2 + 0.35;
    const r = 17.5 + ((i * 29) % 10);
    bokehPos[i * 3] = Math.cos(a) * r;
    bokehPos[i * 3 + 1] = 0.8 + ((i * 19) % 8);
    bokehPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const bokehGeo = new THREE.BufferGeometry();
  bokehGeo.setAttribute('position', new THREE.BufferAttribute(bokehPos, 3));
  const bokehMat = new THREE.PointsMaterial({
    map: glowTex,
    color: 0xffc67a,
    size: 1.75,
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    fog: false,
  });
  const bokeh = new THREE.Points(bokehGeo, bokehMat);
  group.add(bokeh);
  disposables.push(bokehGeo, bokehMat);

  const targetZenith = new THREE.Color();
  const targetMid = new THREE.Color();
  const targetHorizon = new THREE.Color();

  return {
    group,
    update: (preset: LightingPreset, elapsed: number, lightRamp: number) => {
      const cfg = PRESET_SKY_COLORS[preset];
      targetZenith.setHex(cfg.zenith);
      targetMid.setHex(cfg.mid);
      targetHorizon.setHex(cfg.horizon);
      skyUniforms.uZenith.value.lerp(targetZenith, 0.08);
      skyUniforms.uMid.value.lerp(targetMid, 0.08);
      skyUniforms.uHorizon.value.lerp(targetHorizon, 0.08);

      bokehMat.opacity = (0.16 + 0.08 * Math.sin(elapsed * 0.9)) * lightRamp;
      starMat.opacity = 0.65 + 0.18 * Math.sin(elapsed * 0.6);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
