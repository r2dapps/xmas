import * as THREE from 'three';
import { LightingPreset, SkyTheme } from '../../types/christmas';
import { computeMountainFogParams } from '../../utils/atmosphereMath';

export interface MountainMistHandles {
  group: THREE.Group;
  update: (
    elapsed: number,
    mistDensity: number,
    preset: LightingPreset,
    skyTheme?: SkyTheme,
    baseFogDensity?: number,
  ) => void;
  dispose: () => void;
}

const NOISE_GLSL = `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.52;
  for (int i = 0; i < 4; i++) {
    v += amp * valueNoise(p);
    p = p * 2.03 + vec2(17.1, 31.7);
    amp *= 0.5;
  }
  return v;
}
`;

/**
 * Procedural height-based snow-mountain mist:
 * 1) Three drifting valley mist blankets hugging the snowfield outside the tree clearing
 * 2) A distant cylindrical mountain-ridge fog curtain fading smoothly beneath the stars
 */
export function buildMountainMist(): MountainMistHandles {
  const group = new THREE.Group();
  group.name = 'ProceduralMountainMist';
  const disposables: Array<{ dispose: () => void }> = [];

  const targetBaseColor = new THREE.Color(0xc9ddd4);
  const targetGlowColor = new THREE.Color(0xf2d9b1);

  const sharedUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0.25 },
    uRidgeOpacity: { value: 0.22 },
    uColor: { value: new THREE.Color(0xc9ddd4) },
    uGlowColor: { value: new THREE.Color(0xf2d9b1) },
  };

  // Layer A: Drifting Ground-Hugging Snow Valley Mist Blankets (open inner clearing around the hero tree)
  const layerConfigs = [
    { y: 0.24, innerR: 3.6, outerR: 26.5, speed: 0.042, scale: 0.14, weight: 1.0, phase: 0.0 },
    { y: 0.84, innerR: 4.9, outerR: 27.0, speed: -0.031, scale: 0.11, weight: 0.72, phase: 2.3 },
    { y: 1.56, innerR: 6.4, outerR: 27.5, speed: 0.024, scale: 0.09, weight: 0.46, phase: 4.7 },
  ];

  layerConfigs.forEach((cfg, idx) => {
    const geo = new THREE.RingGeometry(cfg.innerR, cfg.outerR, 64, 1);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      uniforms: {
        uTime: sharedUniforms.uTime,
        uOpacity: sharedUniforms.uOpacity,
        uColor: sharedUniforms.uColor,
        uGlowColor: sharedUniforms.uGlowColor,
        uInnerR: { value: cfg.innerR },
        uOuterR: { value: cfg.outerR },
        uSpeed: { value: cfg.speed },
        uScale: { value: cfg.scale },
        uWeight: { value: cfg.weight },
        uPhase: { value: cfg.phase },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uColor;
        uniform vec3 uGlowColor;
        uniform float uInnerR;
        uniform float uOuterR;
        uniform float uSpeed;
        uniform float uScale;
        uniform float uWeight;
        uniform float uPhase;
        varying vec3 vWorldPos;
        ${NOISE_GLSL}
        void main() {
          float dist = length(vWorldPos.xz);
          // Smoothly clear around the hero Christmas tree & floor presents
          float innerFade = smoothstep(uInnerR, uInnerR + 4.4, dist);
          float outerFade = 1.0 - smoothstep(uOuterR - 8.5, uOuterR, dist);
          vec2 uv = vWorldPos.xz * uScale + vec2(uTime * uSpeed + uPhase, uTime * abs(uSpeed) * 0.45);
          float n1 = fbm(uv);
          float n2 = fbm(uv * 1.65 - vec2(uTime * uSpeed * 0.65, -uPhase));
          float wisps = smoothstep(0.32, 0.84, n1 * 0.65 + n2 * 0.35);
          // Subtle golden lantern warmth nearer the village plaza, cooler glacial mist further out
          float warmFactor = (1.0 - smoothstep(4.5, 16.0, dist)) * 0.48;
          vec3 col = mix(uColor, uGlowColor, warmFactor);
          float alpha = wisps * innerFade * outerFade * uOpacity * uWeight;
          if (alpha < 0.003) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = cfg.y;
    mesh.renderOrder = 1 + idx;
    group.add(mesh);
    disposables.push(geo, mat);
  });

  // Layer B: Distant Alpine Snow-Ridge Mist Curtain (soft height-based horizon haze beneath the stars)
  const ridgeGeo = new THREE.CylinderGeometry(19.2, 21.8, 9.6, 56, 1, true);
  const ridgeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    fog: false,
    uniforms: {
      uTime: sharedUniforms.uTime,
      uRidgeOpacity: sharedUniforms.uRidgeOpacity,
      uColor: sharedUniforms.uColor,
      uGlowColor: sharedUniforms.uGlowColor,
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uRidgeOpacity;
      uniform vec3 uColor;
      uniform vec3 uGlowColor;
      varying vec2 vUv;
      ${NOISE_GLSL}
      void main() {
        // Wrap seamlessly around cylinder azimuth using sin/cos of angle
        float ang = vUv.x * 6.2831853;
        vec2 cloudUv = vec2(cos(ang) * 2.2 + uTime * 0.025, sin(ang) * 2.2 + vUv.y * 3.1);
        float n = fbm(cloudUv + vec2(0.0, -uTime * 0.012));
        // Thickest low near the snow horizon (vUv.y ~ 0.08..0.38), vanishing cleanly below stars
        float bottomFade = smoothstep(0.0, 0.14, vUv.y);
        float topFade = 1.0 - smoothstep(0.28, 0.92, vUv.y + (n - 0.5) * 0.22);
        float density = bottomFade * topFade * smoothstep(0.26, 0.82, n);
        vec3 col = mix(uGlowColor, uColor, smoothstep(0.05, 0.58, vUv.y));
        float alpha = density * uRidgeOpacity;
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const ridgeMesh = new THREE.Mesh(ridgeGeo, ridgeMat);
  ridgeMesh.position.y = 4.2;
  ridgeMesh.renderOrder = 0;
  group.add(ridgeMesh);
  disposables.push(ridgeGeo, ridgeMat);

  return {
    group,
    update: (
      elapsed: number,
      mistDensity: number,
      preset: LightingPreset,
      skyTheme?: SkyTheme,
      baseFogDensity = 0.017,
    ) => {
      const params = computeMountainFogParams(mistDensity, baseFogDensity, preset, skyTheme);
      sharedUniforms.uTime.value = elapsed;
      sharedUniforms.uOpacity.value = params.valleySheetOpacity;
      sharedUniforms.uRidgeOpacity.value = params.ridgeVeilOpacity;

      targetBaseColor.setHex(params.mistColorHex);
      targetGlowColor.setHex(params.mistGlowHex);
      sharedUniforms.uColor.value.lerp(targetBaseColor, 0.08);
      sharedUniforms.uGlowColor.value.lerp(targetGlowColor, 0.08);
      group.visible = params.mistDensity > 0.005;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
