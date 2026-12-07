import * as THREE from 'three';
import { SnowfallIntensity } from '../../types/christmas';

export interface SnowSystemHandles {
  points: THREE.Points;
  update: (dt: number, elapsed: number, intensity: SnowfallIntensity) => void;
  dispose: () => void;
}

function createSnowflakeSprite(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 250, 240, 0.95)');
  grad.addColorStop(0.5, 'rgba(247, 241, 229, 0.45)');
  grad.addColorStop(1, 'rgba(247, 241, 229, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSnowSystem(count = 480): SnowSystemHandles {
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 20;
    positions[i * 3 + 1] = Math.random() * 11;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 20;
    speeds[i] = 0.35 + Math.random() * 0.55;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  geometry.setAttribute('position', posAttr);

  const sprite = createSnowflakeSprite();
  const material = new THREE.PointsMaterial({
    map: sprite,
    color: 0xf7f1e5,
    size: 0.14,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;

  return {
    points,
    update: (dt: number, elapsed: number, intensity: SnowfallIntensity) => {
      if (intensity === 'still') {
        points.visible = false;
        return;
      }
      points.visible = true;
      const speedMul = intensity === 'flurry' ? 1.8 : 0.9;
      material.opacity = intensity === 'flurry' ? 0.85 : 0.65;
      const clampedDt = Math.min(dt, 0.1);

      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        positions[idx + 1] -= speeds[i] * speedMul * clampedDt;
        positions[idx] += Math.sin(elapsed * 0.7 + phases[i]) * 0.14 * clampedDt;
        positions[idx + 2] += Math.cos(elapsed * 0.55 + phases[i]) * 0.12 * clampedDt;

        if (positions[idx + 1] < 0.05) {
          positions[idx + 1] = 10.5;
          positions[idx] = (Math.random() - 0.5) * 20;
          positions[idx + 2] = (Math.random() - 0.5) * 20;
        }
      }
      posAttr.needsUpdate = true;
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
      sprite.dispose();
    },
  };
}
