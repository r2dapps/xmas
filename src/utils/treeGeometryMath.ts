import { TreeBaseStyle, TreeVariant, Vector3Tuple } from '../types/christmas';

export interface BoughTransformSpec {
  pos: Vector3Tuple;
  angle: number;
  rotY: number;
  pitch: number;
  scale: Vector3Tuple;
  tierFrac: number;
  tier: number;
  tipPosition: Vector3Tuple;
}

const BOUGH_LENGTH = 1.08;

/**
 * Deterministic shared pine-bough layout used by both the 3D tree mesh builder
 * and ornament branch-tip attachment math so every ornament attaches to a real branch tip.
 */
export function computeBoughTransforms(): BoughTransformSpec[] {
  const result: BoughTransformSpec[] = [];
  const tierCount = 12;

  for (let tier = 0; tier < tierCount; tier++) {
    const frac = tier / (tierCount - 1); // 0 bottom .. 1 top
    const y = 0.95 + frac * 4.25;
    const ringRadius = 0.14;
    const boughsInTier = Math.round(34 - frac * 24);
    const lenScale = 1.65 - frac * 1.18;
    const widthScale = 1.28 - frac * 0.72;

    for (let j = 0; j < boughsInTier; j++) {
      const jitter = ((tier * 13 + j * 7) % 17) / 17 - 0.5;
      const angle = (j / boughsInTier) * Math.PI * 2 + tier * 0.55 + jitter * 0.18;
      const pitch = 0.28 - frac * 0.14 + jitter * 0.08;
      const sVar = 0.88 + (((tier + j * 3) % 10) / 10) * 0.24;

      const scaleX = widthScale * sVar;
      const scaleY = widthScale * 0.85 * sVar;
      const scaleZ = lenScale * sVar;
      const posY = y + jitter * 0.1;

      const reach = ringRadius + BOUGH_LENGTH * scaleZ * Math.cos(pitch);
      const tipY = posY - BOUGH_LENGTH * scaleZ * Math.sin(pitch);

      result.push({
        pos: {
          x: Math.cos(angle) * ringRadius,
          y: posY,
          z: Math.sin(angle) * ringRadius,
        },
        angle,
        rotY: -angle + Math.PI / 2,
        pitch,
        scale: { x: scaleX, y: scaleY, z: scaleZ },
        tierFrac: frac,
        tier,
        tipPosition: {
          x: Math.cos(angle) * reach,
          y: tipY,
          z: Math.sin(angle) * reach,
        },
      });
    }
  }

  return result;
}

/**
 * Picks a natural outer branch-tip slot for the N-th ornament so it visibly hangs
 * from a real evergreen needle tip, cycling cleanly around the visible front, sides, and tiers.
 */
export function getBranchTipSlot(index: number): {
  position: Vector3Tuple;
  rotation: Vector3Tuple;
} {
  const boughs = computeBoughTransforms();
  // Select boughs in tiers 1..10 (avoid lowest skirt floor sweep & very crown needle)
  const eligible = boughs.filter((b) => b.tier >= 1 && b.tier <= 10);
  // Step coprime-like stride so consecutive placements climb & sweep organically
  const goldenStep = 19;
  const frontBias = eligible.findIndex(
    (b) => b.tier === 3 && Math.abs(Math.sin(b.angle) - 1) < 0.25,
  );
  const startOffset = frontBias >= 0 ? frontBias : 0;
  const chosen = eligible[(startOffset + index * goldenStep) % eligible.length];

  const radial = Math.hypot(chosen.tipPosition.x, chosen.tipPosition.z);
  // Tuck slightly into the branch tip so ornaments visibly hang from needles instead of floating in air
  const outScale = Math.max(0.35, radial - 0.08) / (radial || 1);

  return {
    position: {
      x: Number((chosen.tipPosition.x * outScale).toFixed(3)),
      y: Number((chosen.tipPosition.y - 0.04).toFixed(3)),
      z: Number((chosen.tipPosition.z * outScale).toFixed(3)),
    },
    rotation: {
      x: 0,
      y: Number((-chosen.angle + Math.PI / 2).toFixed(3)),
      z: 0,
    },
  };
}

export function getTreeVariantShapeMultiplier(treeVariant: TreeVariant = 'nordic_spruce'): {
  xz: number;
  y: number;
} {
  if (treeVariant === 'alpine_fir') return { xz: 0.86, y: 1.06 };
  if (treeVariant === 'frosted_cedar' || treeVariant === 'white_snow') return { xz: 1.12, y: 0.98 };
  if (treeVariant === 'golden_tips') return { xz: 1.04, y: 1.03 };
  if (treeVariant === 'crimson_berry') return { xz: 1.05, y: 1.02 };
  return { xz: 1.0, y: 1.0 };
}

/**
 * Adapts a stored ornament coordinate so branch-hung decorations always sit flush
 * on the active tree silhouette (Classic Pine, Feathered Frond, or Grand Noble Fir).
 */
export function adaptPositionToTreeEnvelope(
  pos: Vector3Tuple,
  isGround: boolean,
  treeBaseStyle: TreeBaseStyle = 'classic',
  treeVariant: TreeVariant = 'nordic_spruce',
): Vector3Tuple {
  if (isGround) return pos;

  const shapeMult = getTreeVariantShapeMultiplier(treeVariant);
  const isFeathered = treeBaseStyle === 'feathered' || treeVariant === 'feathered_pine';

  if (isFeathered) {
    const fBaseY = 0.72;
    const fHeight = 4.95;
    const fBaseRadius = 1.92;
    const scaledY = Math.min(5.35 * shapeMult.y, Math.max(0.85, pos.y * shapeMult.y));
    const normY = Math.min(0.95, Math.max(0, (scaledY / shapeMult.y - fBaseY) / fHeight));
    // Feathered fronds reach (fBaseRadius * (1 - normY) + 0.16) * shapeMult.xz at their outer tips
    const frondTipR = (Math.max(0.24, fBaseRadius * (1 - normY)) + 0.14) * shapeMult.xz;
    const radial = Math.hypot(pos.x, pos.z);
    if (radial > 0.05) {
      // Hang visibly on the outer feathered frond tips rather than sinking inside dense needles
      const factor = frondTipR / radial;
      return {
        x: Number((pos.x * factor).toFixed(3)),
        y: Number(scaledY.toFixed(3)),
        z: Number((pos.z * factor).toFixed(3)),
      };
    }
    return { x: pos.x, y: Number(scaledY.toFixed(3)), z: pos.z };
  }

  if (treeBaseStyle === 'royal_noble') {
    const nBaseY = 0.82;
    const nHeight = 4.65;
    const nBaseRadius = 2.02;
    const scaledY = Math.min(5.35 * shapeMult.y, Math.max(0.88, pos.y * shapeMult.y));
    const normY = Math.min(0.95, Math.max(0, (scaledY / shapeMult.y - nBaseY) / nHeight));
    const nobleTipR = (Math.max(0.3, nBaseRadius * Math.pow(1 - normY, 0.92)) + 0.18) * shapeMult.xz;
    const radial = Math.hypot(pos.x, pos.z);
    if (radial > 0.05) {
      const factor = nobleTipR / radial;
      return {
        x: Number((pos.x * factor).toFixed(3)),
        y: Number(scaledY.toFixed(3)),
        z: Number((pos.z * factor).toFixed(3)),
      };
    }
    return { x: pos.x, y: Number(scaledY.toFixed(3)), z: pos.z };
  }

  return {
    x: Number((pos.x * shapeMult.xz).toFixed(3)),
    y: Number((pos.y * shapeMult.y).toFixed(3)),
    z: Number((pos.z * shapeMult.xz).toFixed(3)),
  };
}
