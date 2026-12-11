export type AppMode = 'solo' | 'together';

export type TreeBaseStyle = 'classic' | 'feathered' | 'royal_noble';

export type TreeVariant =
  | 'nordic_spruce'
  | 'alpine_fir'
  | 'frosted_cedar'
  | 'white_snow'
  | 'golden_tips'
  | 'crimson_berry'
  | 'feathered_pine';

export type SkyTheme =
  | 'evening_pine'
  | 'midnight_indigo'
  | 'golden_sunset'
  | 'aurora_borealis'
  | 'dawn_rose'
  | 'starlit_velvet'
  | 'bethlehem_night';

export type LightingPreset = 'candlelight_evening' | 'midnight_starlight' | 'christmas_eve_glow';

export type SnowfallIntensity = 'gentle' | 'flurry' | 'still';

export type VerseLanguage = 'en' | 'te';

export type OrnamentType =
  | 'gold_ball'
  | 'silver_ball'
  | 'poinsettia'
  | 'pinecone'
  | 'bell'
  | 'ribbon_bow'
  | 'star'
  | 'fairy_lights'
  | 'personalized_locket'
  | 'angel'
  | 'candy_cane'
  | 'snowflake_crystal'
  | 'stocking'
  | 'gift_box'
  | 'gift_card';

export type OrnamentColorVariant = 'gold' | 'crimson' | 'silver' | 'ivory' | 'forest';
export type GiftSize = 'small' | 'medium' | 'large';
export type PlacementSurface = 'branch' | 'ground';

export interface ChurchShareConfig {
  churchName: string;
  greeting: string;
  language: 'en' | 'te' | 'bilingual';
  christmasEveVigil: boolean;
  preDecorated: boolean;
  pastorMessage?: string;
  serviceTime?: string;
  prayerRequests?: string[];
}

export interface Vector3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface OrnamentNote {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: number;
}

export interface Decoration {
  id: string;
  type: OrnamentType;
  position: Vector3Tuple;
  rotation: Vector3Tuple;
  scale: number;
  colorVariant?: OrnamentColorVariant;
  giftSize?: GiftSize;
  placementSurface?: PlacementSurface;
  message: string;
  notes?: OrnamentNote[];
  memoryDate: string; // ISO date YYYY-MM-DD
  authorName: string;
  authorId: string;
  isPrivateWish?: boolean;
  createdAt: number; // Unix epoch ms
  updatedAt: number; // Unix epoch ms
  revision: number;
}

export interface DecorationHistoryEntry {
  actionId: string;
  type: 'add' | 'update' | 'delete';
  decorationId: string;
  before: Decoration | null;
  after: Decoration | null;
  consumedCredit: boolean;
  actorId: string;
  actorName: string;
  timestamp: number;
  revision: number;
}

export interface TreeState {
  id: string;
  variant: TreeVariant;
  lighting: LightingPreset;
  topperLit: boolean;
  christmasEveLit: boolean;
  completedSequence: boolean;
  dedication: string;
  revision: number;
  updatedAt: number;
}

export interface SnapshotRecord {
  id: string;
  title: string;
  dedication: string;
  createdAt: number;
  imageDataUrl: string; // High-res JPG data URL
  decorationsSnapshot: Decoration[];
  treeSnapshot: TreeState;
  authorName: string;
}

export interface JournalEntry {
  id: string;
  kind: 'tradition' | 'prayer' | 'memory';
  title: string;
  body: string;
  year: number;
  createdAt: number;
  updatedAt: number;
  authorName: string;
  authorId: string;
  encrypted?: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  encryptedPayload?: EncryptedPayload;
}

export interface AvailabilityState {
  creditsRemaining: number;
  maxCredits: number;
  intervalHours: number; // 5 to 7, default 6
  nextRefreshAt: number; // Universal Unix epoch ms
  lastUpdatedAt: number;
  revision: number;
  lastTransactionId: string;
}

export interface SynchronizationState {
  roomId: string;
  localRevision: number;
  remoteRevision: number;
  processedActionIds: string[];
  lastSyncedAt: number | null;
  lastPeerClockDeltaMs: number | null;
}

export interface RoomState {
  roomId: string;
  roomTitle: string;
  localParticipantId: string;
  localParticipantName: string;
  partnerParticipantName: string;
  createdAt: number;
}

export type CarolMode = 'auto' | 'jingle_bells' | 'silent_night' | 'joy_to_world' | 'advent_harp';

export type LightColorTheme =
  | 'warm_gold'
  | 'multicolor'
  | 'noel_classic'
  | 'frosted_ice'
  | 'aurora_emerald'
  | 'candy_cane'
  | 'bethlehem_starlight'
  | 'royal_crimson_gold';

export type LightAnimationMode =
  | 'twinkle'
  | 'rgb_chase'
  | 'wave'
  | 'breathing'
  | 'sparkle'
  | 'candle_flicker'
  | 'aurora_sweep';

export type LightPatternDesign =
  | 'spiral'
  | 'vertical_cascade'
  | 'ring_tiers'
  | 'cathedral_drape';

export type GroundTheme =
  | 'christmas_plaza'
  | 'snow_meadow'
  | 'starlight_ice'
  | 'candlelit_village'
  | 'frozen_lake'
  | 'pine_hills'
  | 'nativity_courtyard';

export interface AppSettings {
  id: 'user_settings';
  preferredMode: AppMode;
  participantName: string;
  displayTimezone: string; // IANA timezone string, never synced to peer
  detectedTimezone: string;
  verseLanguage: VerseLanguage;
  snowfall: SnowfallIntensity;
  soundMuted: boolean;
  soundVolume: number; // 0..1
  bloomStrength: number; // 0..1.4
  mountainMist?: number; // 0..1 procedural snow-mountain fog density
  treeBaseStyle?: TreeBaseStyle;
  lightColorTheme?: LightColorTheme;
  lightAnimation?: LightAnimationMode;
  lightPattern?: LightPatternDesign;
  groundTheme?: GroundTheme;
  skyTheme?: SkyTheme;
  carolMode?: CarolMode;
  autoRotateCamera: boolean;
  touchSensitivity: number; // 0.5..1.5
  hasCompletedIntro: boolean;
}

export interface PinAuthRecord {
  id: 'pin_auth';
  saltBase64: string;
  pinHashBase64: string;
  createdAt: number;
  updatedAt: number;
}

export interface EncryptedPayload {
  iv: string; // base64
  ciphertext: string; // base64
}

export interface BackupPayload {
  formatVersion: 1;
  mode: AppMode;
  exportedAt: number;
  data: {
    treeState: TreeState | null;
    decorations: Decoration[];
    history: DecorationHistoryEntry[];
    snapshots: SnapshotRecord[];
    memories: JournalEntry[];
    availability?: AvailabilityState | null;
    roomState?: RoomState | null;
    settings?: AppSettings | null;
  };
}

export interface SyncMessage {
  kind:
    | 'hello'
    | 'full_state'
    | 'decoration_op'
    | 'tree_update'
    | 'availability_update'
    | 'journal_entry'
    | 'chat_message'
    | 'clock_ping'
    | 'clock_pong';
  actionId: string;
  senderId: string;
  senderName: string;
  timestamp: number;
  revision: number;
  encrypted?: EncryptedPayload;
  payload?: unknown;
}
