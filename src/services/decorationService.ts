import {
  Decoration,
  DecorationHistoryEntry,
  GiftSize,
  OrnamentColorVariant,
  OrnamentType,
  PlacementSurface,
  Vector3Tuple,
} from '../types/christmas';
import { getBranchTipSlot } from '../utils/treeGeometryMath';

export interface OrnamentCatalogItem {
  type: OrnamentType;
  label: string;
  description: string;
  defaultScale: number;
  supportsColorVariant: boolean;
}

export const GIFT_SIZE_SCALES: Record<GiftSize, number> = {
  small: 0.72,
  medium: 1.0,
  large: 1.42,
};

export const ORNAMENT_CATALOG: OrnamentCatalogItem[] = [
  {
    type: 'gold_ball',
    label: 'Crimson & Gold Bauble',
    description: 'Mirror-gloss glass sphere',
    defaultScale: 1,
    supportsColorVariant: true,
  },
  {
    type: 'silver_ball',
    label: 'Frosted Winter Orb',
    description: 'Pearl frosted sphere',
    defaultScale: 1,
    supportsColorVariant: true,
  },
  {
    type: 'poinsettia',
    label: 'Velvet Poinsettia',
    description: 'Layered Christmas flower',
    defaultScale: 1,
    supportsColorVariant: true,
  },
  {
    type: 'pinecone',
    label: 'Frosted Pinecone',
    description: 'Gilded snow-kissed cone',
    defaultScale: 1,
    supportsColorVariant: true,
  },
  {
    type: 'bell',
    label: 'Cathedral Bell',
    description: 'Turned brass sleigh bell',
    defaultScale: 1,
    supportsColorVariant: true,
  },
  {
    type: 'ribbon_bow',
    label: 'Velvet Bow',
    description: 'Hand-tied heirloom ribbon',
    defaultScale: 1,
    supportsColorVariant: true,
  },
  {
    type: 'star',
    label: 'Bethlehem Star',
    description: 'Faceted star ornament',
    defaultScale: 1,
    supportsColorVariant: true,
  },
  {
    type: 'fairy_lights',
    label: 'Fairy Cluster',
    description: 'Warm micro-lantern strand',
    defaultScale: 1,
    supportsColorVariant: false,
  },
  {
    type: 'personalized_locket',
    label: 'Memory Locket',
    description: 'Engraved note frame',
    defaultScale: 1,
    supportsColorVariant: true,
  },
  {
    type: 'angel',
    label: 'Guardian Angel',
    description: 'Ivory & gold choir angel',
    defaultScale: 1,
    supportsColorVariant: false,
  },
  {
    type: 'candy_cane',
    label: 'Candy Cane',
    description: 'Peppermint striped cane',
    defaultScale: 1,
    supportsColorVariant: true,
  },
  {
    type: 'snowflake_crystal',
    label: 'Crystal Snowflake',
    description: '6-point winter ice star',
    defaultScale: 1,
    supportsColorVariant: true,
  },
  {
    type: 'stocking',
    label: 'Holiday Stocking',
    description: 'Velvet stocking with cuff',
    defaultScale: 1,
    supportsColorVariant: true,
  },
  {
    type: 'gift_box',
    label: 'Wrapped Gift',
    description: 'Branch ornament or under-tree parcel',
    defaultScale: 1,
    supportsColorVariant: true,
  },
  {
    type: 'gift_card',
    label: 'Gift Card',
    description: 'Standing foil keepsake card',
    defaultScale: 1,
    supportsColorVariant: true,
  },
];

export function isGroundPlacementType(type: OrnamentType): boolean {
  return type === 'gift_box' || type === 'gift_card';
}

export function resolvePlacementSurface(
  type: OrnamentType,
  requested?: PlacementSurface,
  giftSize?: GiftSize,
): PlacementSurface {
  if (type === 'gift_card') return 'ground';
  if (type === 'gift_box') {
    if (requested === 'branch' || requested === 'ground') return requested;
    return giftSize === 'small' ? 'branch' : 'ground';
  }
  return 'branch';
}

export function isDecorationOnGround(
  dec: Pick<Decoration, 'type' | 'position' | 'placementSurface'>,
): boolean {
  if (dec.placementSurface === 'branch') return false;
  if (dec.placementSurface === 'ground') return true;
  if (dec.type === 'gift_card') return true;
  if (dec.type === 'gift_box') {
    // Preserve legacy saved floor gift boxes while recognizing elevated branch-hung gifts
    return dec.position.y <= 0.58;
  }
  return false;
}

export function getGroundRestY(type: OrnamentType, scale = 1): number {
  if (type === 'gift_card') {
    return Number((0.15 * scale).toFixed(3));
  }
  return Number((0.18 * scale).toFixed(3));
}

/**
 * Computes a natural surface position snapped to real pine branch tips
 * (or neatly arranged on the skirt & floor under the tree for gifts and gift cards).
 */
export function computeNaturalPlacement(
  type: OrnamentType,
  existingCount: number,
  scale = 1,
  placementSurface?: PlacementSurface,
): { position: Vector3Tuple; rotation: Vector3Tuple } {
  const surface = resolvePlacementSurface(type, placementSurface);
  if (surface === 'ground') {
    // Fan gifts and gift cards around the front & sides of the embroidered tree skirt
    const angle = existingCount * 2.18 + 0.65;
    const radius =
      type === 'gift_card'
        ? 1.55 + (existingCount % 2) * 0.42
        : 1.35 + (existingCount % 3) * 0.42;
    return {
      position: {
        x: Number((Math.cos(angle) * radius).toFixed(3)),
        y: getGroundRestY(type, scale),
        z: Number((Math.sin(angle) * radius).toFixed(3)),
      },
      rotation: { x: 0, y: Number((-angle + Math.PI / 2).toFixed(3)), z: 0 },
    };
  }

  return getBranchTipSlot(existingCount);
}

export function clampDecorationPosition(
  pos: Vector3Tuple,
  type: OrnamentType,
  placementSurface?: PlacementSurface,
): Vector3Tuple {
  const onGround =
    placementSurface !== undefined
      ? placementSurface === 'ground'
      : isDecorationOnGround({ type, position: pos });
  if (onGround) {
    const radial = Math.hypot(pos.x, pos.z);
    const clampedRadial = Math.min(3.3, Math.max(0.85, radial || 1.45));
    const angle = Math.atan2(pos.z, pos.x);
    return {
      x: Number((Math.cos(angle) * clampedRadial).toFixed(3)),
      y: Number(Math.min(0.75, Math.max(0.12, pos.y)).toFixed(3)),
      z: Number((Math.sin(angle) * clampedRadial).toFixed(3)),
    };
  }
  return {
    x: Number(Math.min(2.6, Math.max(-2.6, pos.x)).toFixed(3)),
    y: Number(Math.min(5.55, Math.max(0.65, pos.y)).toFixed(3)),
    z: Number(Math.min(2.6, Math.max(-2.6, pos.z)).toFixed(3)),
  };
}

export function clampDecorationScale(scale: number): number {
  return Number(Math.min(1.85, Math.max(0.55, scale)).toFixed(2));
}

export function createDecorationRecord(params: {
  type: OrnamentType;
  position: Vector3Tuple;
  rotation: Vector3Tuple;
  scale?: number;
  colorVariant?: OrnamentColorVariant;
  giftSize?: GiftSize;
  placementSurface?: PlacementSurface;
  message: string;
  memoryDate: string;
  authorName: string;
  authorId: string;
  isPrivateWish?: boolean;
  now?: number;
}): Decoration {
  const now = params.now ?? Date.now();
  const resolvedSurface =
    params.placementSurface ??
    (params.type === 'gift_box'
      ? params.position.y > 0.58
        ? 'branch'
        : 'ground'
      : params.type === 'gift_card'
        ? 'ground'
        : 'branch');
  const resolvedScale =
    params.scale ?? (params.giftSize ? GIFT_SIZE_SCALES[params.giftSize] : 1);
  return {
    id: `dec_${crypto.randomUUID()}`,
    type: params.type,
    position: clampDecorationPosition(params.position, params.type, resolvedSurface),
    rotation: params.rotation,
    scale: clampDecorationScale(resolvedScale),
    colorVariant: params.colorVariant ?? (params.type === 'silver_ball' ? 'silver' : 'gold'),
    giftSize: params.giftSize,
    placementSurface: resolvedSurface,
    message: params.message.trim(),
    memoryDate: params.memoryDate,
    authorName: params.authorName,
    authorId: params.authorId,
    isPrivateWish: params.isPrivateWish ?? false,
    createdAt: now,
    updatedAt: now,
    revision: 1,
  };
}

/**
 * Generates an inspiring designer showcase set for the Cascade Auto-Decorate Demo:
 * ornaments attach to branch tips across the full height, paired with multi-sized gifts & gift cards under the tree.
 */
export function generateRandomDemoDecorations(
  actorId: string,
  actorName: string,
  memoryDate: string,
): Decoration[] {
  const treeTypes: OrnamentType[] = [
    'gold_ball',
    'silver_ball',
    'poinsettia',
    'pinecone',
    'bell',
    'ribbon_bow',
    'star',
    'fairy_lights',
    'personalized_locket',
    'angel',
    'candy_cane',
    'snowflake_crystal',
    'stocking',
    'gift_box',
  ];
  const variants: OrnamentColorVariant[] = ['gold', 'crimson', 'silver', 'ivory', 'forest'];
  const sizes: GiftSize[] = ['small', 'medium', 'large'];
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

  const now = Date.now();
  const count = 42;
  const treeItems: Decoration[] = Array.from({ length: count }, (_, i) => {
    const slot = getBranchTipSlot(Math.floor(Math.random() * 48) + i);
    const t = pick(treeTypes);
    return createDecorationRecord({
      type: t,
      position: slot.position,
      rotation: slot.rotation,
      scale: t === 'gift_box' ? 0.86 : 0.95 + Math.random() * 0.35,
      colorVariant: pick(variants),
      giftSize: t === 'gift_box' ? 'small' : undefined,
      placementSurface: 'branch',
      message: t === 'gift_box' ? 'Mini branch gift ornament' : 'Random holiday preview',
      memoryDate,
      authorName: actorName,
      authorId: actorId,
      now: now + i,
    });
  });

  const groundItems: Decoration[] = Array.from({ length: 16 }, (_, i) => {
    const sz = pick(sizes);
    const scale = GIFT_SIZE_SCALES[sz];
    const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
    const radius = 1.35 + Math.random() * 0.85;
    const type = i % 3 === 0 ? 'gift_card' : 'gift_box';
    return createDecorationRecord({
      type,
      position: {
        x: Number((Math.cos(angle) * radius).toFixed(3)),
        y: Number(((type === 'gift_card' ? 0.14 : 0.2) * scale).toFixed(3)),
        z: Number((Math.sin(angle) * radius).toFixed(3)),
      },
      rotation: { x: 0, y: Number((-angle + Math.PI / 2).toFixed(3)), z: 0 },
      scale,
      colorVariant: pick(variants),
      giftSize: sz,
      placementSurface: 'ground',
      message: 'Festive gift',
      memoryDate,
      authorName: actorName,
      authorId: actorId,
      now: now + 100 + i,
    });
  });

  return [...treeItems, ...groundItems];
}

export function generateCascadeDemoDecorations(
  actorId: string,
  actorName: string,
  memoryDate: string,
): Decoration[] {
  const treeSpecs: Array<{
    type: OrnamentType;
    colorVariant: OrnamentColorVariant;
    scale: number;
    message: string;
  }> = [
    { type: 'poinsettia', colorVariant: 'crimson', scale: 1.25, message: 'Velvet crimson poinsettia' },
    { type: 'gold_ball', colorVariant: 'gold', scale: 1.22, message: 'Warm champagne bauble' },
    { type: 'gold_ball', colorVariant: 'crimson', scale: 1.25, message: 'Santa red glass bauble' },
    { type: 'poinsettia', colorVariant: 'gold', scale: 1.18, message: 'Champagne velvet poinsettia' },
    { type: 'ribbon_bow', colorVariant: 'crimson', scale: 1.18, message: 'Velvet ribbon bow' },
    { type: 'bell', colorVariant: 'gold', scale: 1.12, message: 'Cathedral bell of joy' },
    { type: 'silver_ball', colorVariant: 'ivory', scale: 1.18, message: 'Frosted pearl orb' },
    { type: 'pinecone', colorVariant: 'gold', scale: 1.15, message: 'Gilded forest pinecone' },
    { type: 'star', colorVariant: 'gold', scale: 1.1, message: 'Star of Bethlehem' },
    { type: 'poinsettia', colorVariant: 'crimson', scale: 1.2, message: 'Crimson Christmas bloom' },
    { type: 'gold_ball', colorVariant: 'crimson', scale: 1.2, message: 'Ruby ornament glow' },
    { type: 'angel', colorVariant: 'ivory', scale: 1.12, message: 'Choir angel of peace' },
    { type: 'fairy_lights', colorVariant: 'gold', scale: 1.15, message: 'Candlelight cluster' },
    { type: 'gold_ball', colorVariant: 'gold', scale: 1.15, message: 'Brushed gold sphere' },
    { type: 'personalized_locket', colorVariant: 'crimson', scale: 1.08, message: 'Our love keepsake' },
    { type: 'silver_ball', colorVariant: 'silver', scale: 1.12, message: 'Winter snow orb' },
    { type: 'poinsettia', colorVariant: 'crimson', scale: 1.18, message: 'Scarlet poinsettia' },
    { type: 'ribbon_bow', colorVariant: 'gold', scale: 1.15, message: 'Champagne ribbon' },
    { type: 'pinecone', colorVariant: 'gold', scale: 1.1, message: 'Frosted winter pinecone' },
    { type: 'gold_ball', colorVariant: 'crimson', scale: 1.12, message: 'Joyful crimson bauble' },
    { type: 'bell', colorVariant: 'gold', scale: 1.05, message: 'Midnight chime' },
    { type: 'poinsettia', colorVariant: 'gold', scale: 1.12, message: 'Gold Christmas flower' },
    { type: 'star', colorVariant: 'ivory', scale: 1.05, message: 'North Star promise' },
    { type: 'gold_ball', colorVariant: 'gold', scale: 1.1, message: 'Golden hope' },
    { type: 'fairy_lights', colorVariant: 'gold', scale: 1.1, message: 'Warm amber twinkle' },
    { type: 'ribbon_bow', colorVariant: 'crimson', scale: 1.12, message: 'Heirloom Santa bow' },
    { type: 'silver_ball', colorVariant: 'ivory', scale: 1.08, message: 'Snowflake pearl' },
    { type: 'poinsettia', colorVariant: 'crimson', scale: 1.1, message: 'Nativity blossom' },
    { type: 'gold_ball', colorVariant: 'crimson', scale: 1.05, message: 'Merry & bright' },
    { type: 'angel', colorVariant: 'ivory', scale: 1.0, message: 'Peace on earth' },
    { type: 'gold_ball', colorVariant: 'gold', scale: 1.08, message: 'Champagne glow' },
    { type: 'poinsettia', colorVariant: 'crimson', scale: 1.12, message: 'Royal poinsettia' },
    { type: 'bell', colorVariant: 'crimson', scale: 1.04, message: 'Joyful sleigh bell' },
    { type: 'silver_ball', colorVariant: 'silver', scale: 1.06, message: 'Ice crystal orb' },
    { type: 'pinecone', colorVariant: 'ivory', scale: 1.04, message: 'Snow-frosted cone' },
    { type: 'ribbon_bow', colorVariant: 'crimson', scale: 1.08, message: 'Santa velvet bow' },
    { type: 'star', colorVariant: 'gold', scale: 1.02, message: 'Guiding light' },
    { type: 'gold_ball', colorVariant: 'crimson', scale: 1.02, message: 'Blessing orb' },
    { type: 'angel', colorVariant: 'gold', scale: 0.96, message: 'Herald angel' },
    { type: 'fairy_lights', colorVariant: 'gold', scale: 1.0, message: 'Crown twinkle cluster' },
  ];

  const groundSpecs: Array<{
    type: 'gift_box' | 'gift_card';
    colorVariant: OrnamentColorVariant;
    giftSize: GiftSize;
    angle: number;
    radius: number;
    message: string;
  }> = [
    { type: 'gift_box', colorVariant: 'crimson', giftSize: 'large', angle: 0.65, radius: 1.66, message: 'Grand Santa Red Gift' },
    { type: 'gift_box', colorVariant: 'gold', giftSize: 'large', angle: 2.38, radius: 1.64, message: 'Champagne Keepsake Box' },
    { type: 'gift_box', colorVariant: 'ivory', giftSize: 'large', angle: 5.2, radius: 1.72, message: 'Snowfall Treasure Chest' },
    { type: 'gift_box', colorVariant: 'ivory', giftSize: 'medium', angle: 1.25, radius: 1.92, message: 'Warm Ivory Ribbon Gift' },
    { type: 'gift_box', colorVariant: 'crimson', giftSize: 'medium', angle: 1.95, radius: 1.88, message: 'Holiday Blessings Box' },
    { type: 'gift_box', colorVariant: 'forest', giftSize: 'medium', angle: 3.12, radius: 1.78, message: 'Forest Evergreen Parcel' },
    { type: 'gift_box', colorVariant: 'gold', giftSize: 'medium', angle: 4.72, radius: 1.85, message: 'Golden Joy Package' },
    { type: 'gift_box', colorVariant: 'forest', giftSize: 'small', angle: 1.56, radius: 2.12, message: 'Little Evergreen Parcel' },
    { type: 'gift_box', colorVariant: 'gold', giftSize: 'small', angle: 0.35, radius: 1.52, message: 'Golden Ribbon Parcel' },
    { type: 'gift_box', colorVariant: 'crimson', giftSize: 'small', angle: 2.75, radius: 1.48, message: 'Crimson Stocking Box' },
    { type: 'gift_box', colorVariant: 'crimson', giftSize: 'medium', angle: 4.15, radius: 1.62, message: 'Festive Midnight Gift' },
    { type: 'gift_box', colorVariant: 'ivory', giftSize: 'small', angle: 5.82, radius: 1.56, message: 'Winter Dove Parcel' },
    { type: 'gift_card', colorVariant: 'crimson', giftSize: 'large', angle: 1.72, radius: 1.42, message: 'Love Across Every Mile Card' },
    { type: 'gift_card', colorVariant: 'gold', giftSize: 'medium', angle: 1.12, radius: 1.38, message: 'Christmas Peace Gift Card' },
    { type: 'gift_card', colorVariant: 'ivory', giftSize: 'small', angle: 2.08, radius: 1.34, message: 'Prayer & Joy Card' },
    { type: 'gift_card', colorVariant: 'crimson', giftSize: 'medium', angle: 0.88, radius: 2.02, message: 'Immanuel Grace Card' },
    { type: 'gift_card', colorVariant: 'gold', giftSize: 'small', angle: 3.62, radius: 1.45, message: 'Star of Bethlehem Card' },
    { type: 'gift_card', colorVariant: 'forest', giftSize: 'large', angle: 4.95, radius: 1.48, message: 'Church Fellowship Gift Card' },
  ];

  const now = Date.now();
  const treeItems = treeSpecs.map((spec, i) => {
    const slot = getBranchTipSlot(i);
    return createDecorationRecord({
      type: spec.type,
      position: slot.position,
      rotation: slot.rotation,
      scale: spec.scale,
      colorVariant: spec.colorVariant,
      message: spec.message,
      memoryDate,
      authorName: actorName,
      authorId: actorId,
      now: now + i,
    });
  });

  const groundItems = groundSpecs.map((g, i) => {
    const scale = GIFT_SIZE_SCALES[g.giftSize];
    return createDecorationRecord({
      type: g.type,
      position: {
        x: Number((Math.cos(g.angle) * g.radius).toFixed(3)),
        y: getGroundRestY(g.type, scale),
        z: Number((Math.sin(g.angle) * g.radius).toFixed(3)),
      },
      rotation: { x: 0, y: Number((-g.angle + Math.PI / 2).toFixed(3)), z: 0 },
      scale,
      colorVariant: g.colorVariant,
      giftSize: g.giftSize,
      message: g.message,
      memoryDate,
      authorName: actorName,
      authorId: actorId,
      now: now + treeSpecs.length + i,
    });
  });

  return [...treeItems, ...groundItems];
}

export function createHistoryEntry(params: {
  type: 'add' | 'update' | 'delete';
  decorationId: string;
  before: Decoration | null;
  after: Decoration | null;
  consumedCredit: boolean;
  actorId: string;
  actorName: string;
  revision: number;
  timestamp?: number;
}): DecorationHistoryEntry {
  return {
    actionId: `act_${crypto.randomUUID()}`,
    type: params.type,
    decorationId: params.decorationId,
    before: params.before,
    after: params.after,
    consumedCredit: params.consumedCredit,
    actorId: params.actorId,
    actorName: params.actorName,
    timestamp: params.timestamp ?? Date.now(),
    revision: params.revision,
  };
}

/**
 * Pure undo/redo state transition helper for local decoration editing.
 * Rule:
 * - Only placing a genuinely new decoration consumes a credit.
 * - Moving, rotating, resizing, and editing existing decorations are always free.
 * - Deleting an ornament does NOT refund its original credit.
 * - Undoing an eligible new placement restores its credit.
 */
export function computeUndoTransition(
  decorations: Decoration[],
  entry: DecorationHistoryEntry,
): { nextDecorations: Decoration[]; shouldRefundCredit: boolean } {
  if (entry.type === 'add') {
    return {
      nextDecorations: decorations.filter((d) => d.id !== entry.decorationId),
      shouldRefundCredit: entry.consumedCredit,
    };
  }
  if (entry.type === 'update' && entry.before) {
    const bumped: Decoration = {
      ...entry.before,
      revision: Math.max(entry.before.revision, (entry.after?.revision ?? entry.before.revision)) + 1,
      updatedAt: Date.now(),
    };
    return {
      nextDecorations: decorations.map((d) => (d.id === entry.decorationId ? bumped : d)),
      shouldRefundCredit: false,
    };
  }
  if (entry.type === 'delete' && entry.before) {
    const restored: Decoration = {
      ...entry.before,
      revision: entry.before.revision + 1,
      updatedAt: Date.now(),
    };
    const exists = decorations.some((d) => d.id === entry.decorationId);
    return {
      nextDecorations: exists
        ? decorations.map((d) => (d.id === entry.decorationId ? restored : d))
        : [...decorations, restored],
      shouldRefundCredit: false,
    };
  }
  return { nextDecorations: decorations, shouldRefundCredit: false };
}

export function computeRedoTransition(
  decorations: Decoration[],
  entry: DecorationHistoryEntry,
): { nextDecorations: Decoration[]; shouldConsumeCredit: boolean } {
  if (entry.type === 'add' && entry.after) {
    const exists = decorations.some((d) => d.id === entry.decorationId);
    const reapplied: Decoration = {
      ...entry.after,
      revision: entry.after.revision + 1,
      updatedAt: Date.now(),
    };
    return {
      nextDecorations: exists
        ? decorations.map((d) => (d.id === entry.decorationId ? reapplied : d))
        : [...decorations, reapplied],
      shouldConsumeCredit: entry.consumedCredit,
    };
  }
  if (entry.type === 'update' && entry.after) {
    const reapplied: Decoration = {
      ...entry.after,
      revision: entry.after.revision + 2,
      updatedAt: Date.now(),
    };
    return {
      nextDecorations: decorations.map((d) => (d.id === entry.decorationId ? reapplied : d)),
      shouldConsumeCredit: false,
    };
  }
  if (entry.type === 'delete') {
    return {
      nextDecorations: decorations.filter((d) => d.id !== entry.decorationId),
      shouldConsumeCredit: false,
    };
  }
  return { nextDecorations: decorations, shouldConsumeCredit: false };
}
