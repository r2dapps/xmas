import {
  AppSettings,
  BackupPayload,
  Decoration,
  DecorationHistoryEntry,
  EncryptedPayload,
  JournalEntry,
  PinAuthRecord,
  SnapshotRecord,
  TreeState,
} from '../types/christmas';
import { decryptJsonWithKey, encryptJsonWithKey } from '../utils/crypto';
import { detectLocalTimezone } from '../utils/timezone';
import {
  idbDelete,
  idbGet,
  idbGetAll,
  idbPut,
  idbReplaceStore,
  idbRunAtomic,
  openVersionedDatabase,
} from './idbHelper';

export const SOLO_DB_NAME = 'Christmas_Solo';
const SOLO_DB_VERSION = 1;

const STORES = {
  TREE_STATE: 'tree_state',
  DECORATIONS: 'decorations',
  DECORATION_HISTORY: 'decoration_history',
  SNAPSHOTS: 'snapshots',
  SETTINGS: 'settings',
  MEMORIES: 'memories',
} as const;

interface StoredEncryptedRecord {
  id: string;
  encryptedPayload?: EncryptedPayload;
  plain?: JournalEntry;
}

let soloDbPromise: Promise<IDBDatabase> | null = null;

function getDb(): Promise<IDBDatabase> {
  if (!soloDbPromise) {
    soloDbPromise = openVersionedDatabase(SOLO_DB_NAME, SOLO_DB_VERSION, (db) => {
      if (!db.objectStoreNames.contains(STORES.TREE_STATE)) {
        db.createObjectStore(STORES.TREE_STATE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.DECORATIONS)) {
        db.createObjectStore(STORES.DECORATIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.DECORATION_HISTORY)) {
        db.createObjectStore(STORES.DECORATION_HISTORY, { keyPath: 'actionId' });
      }
      if (!db.objectStoreNames.contains(STORES.SNAPSHOTS)) {
        db.createObjectStore(STORES.SNAPSHOTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.MEMORIES)) {
        db.createObjectStore(STORES.MEMORIES, { keyPath: 'id' });
      }
    });
  }
  return soloDbPromise;
}

export function createDefaultSoloTree(): TreeState {
  return {
    id: 'solo_tree',
    variant: 'nordic_spruce',
    lighting: 'candlelight_evening',
    topperLit: true,
    christmasEveLit: false,
    completedSequence: false,
    dedication: 'Peace, joy, and light under the evergreen.',
    revision: 1,
    updatedAt: Date.now(),
  };
}

export function createDefaultSettings(): AppSettings {
  const detected = detectLocalTimezone();
  return {
    id: 'user_settings',
    preferredMode: 'solo',
    participantName: 'Beloved',
    displayTimezone: detected,
    detectedTimezone: detected,
    verseLanguage: 'en',
    snowfall: 'gentle',
    soundMuted: false,
    soundVolume: 0.45,
    bloomStrength: 0.03,
    mountainMist: 0.45,
    treeBaseStyle: 'classic',
    lightColorTheme: 'warm_gold',
    lightAnimation: 'twinkle',
    lightPattern: 'spiral',
    groundTheme: 'christmas_plaza',
    skyTheme: 'evening_pine',
    carolMode: 'auto',
    autoRotateCamera: false,
    touchSensitivity: 1.0,
    hasCompletedIntro: false,
  };
}

export const soloDatabase = {
  async getPinAuth(): Promise<PinAuthRecord | null> {
    const db = await getDb();
    return idbGet<PinAuthRecord>(db, STORES.SETTINGS, 'pin_auth');
  },

  async savePinAuth(record: PinAuthRecord): Promise<void> {
    const db = await getDb();
    await idbPut(db, STORES.SETTINGS, record);
  },

  async getSettings(): Promise<AppSettings> {
    const db = await getDb();
    const existing = await idbGet<AppSettings>(db, STORES.SETTINGS, 'user_settings');
    if (existing) return existing;
    const defaults = createDefaultSettings();
    await idbPut(db, STORES.SETTINGS, defaults);
    return defaults;
  },

  async saveSettings(settings: AppSettings): Promise<void> {
    const db = await getDb();
    await idbPut(db, STORES.SETTINGS, settings);
  },

  async getTreeState(): Promise<TreeState> {
    const db = await getDb();
    const existing = await idbGet<TreeState>(db, STORES.TREE_STATE, 'solo_tree');
    if (existing) return existing;
    const defaults = createDefaultSoloTree();
    await idbPut(db, STORES.TREE_STATE, defaults);
    return defaults;
  },

  async saveTreeState(tree: TreeState): Promise<void> {
    const db = await getDb();
    await idbPut(db, STORES.TREE_STATE, tree);
  },

  async getDecorations(): Promise<Decoration[]> {
    const db = await getDb();
    const items = await idbGetAll<Decoration>(db, STORES.DECORATIONS);
    return items.sort((a, b) => a.createdAt - b.createdAt);
  },

  async saveDecoration(decoration: Decoration): Promise<void> {
    const db = await getDb();
    await idbPut(db, STORES.DECORATIONS, decoration);
  },

  async deleteDecoration(id: string): Promise<void> {
    const db = await getDb();
    await idbDelete(db, STORES.DECORATIONS, id);
  },

  async replaceDecorations(decorations: Decoration[]): Promise<void> {
    const db = await getDb();
    await idbReplaceStore(db, STORES.DECORATIONS, decorations);
  },

  async getHistory(): Promise<DecorationHistoryEntry[]> {
    const db = await getDb();
    const items = await idbGetAll<DecorationHistoryEntry>(db, STORES.DECORATION_HISTORY);
    return items.sort((a, b) => a.timestamp - b.timestamp);
  },

  async appendHistory(entry: DecorationHistoryEntry): Promise<void> {
    const db = await getDb();
    await idbPut(db, STORES.DECORATION_HISTORY, entry);
  },

  async commitDecorationChange(
    decorations: Decoration[],
    historyEntry: DecorationHistoryEntry,
  ): Promise<void> {
    const db = await getDb();
    await idbRunAtomic(db, [STORES.DECORATIONS, STORES.DECORATION_HISTORY], (tx) => {
      const decStore = tx.objectStore(STORES.DECORATIONS);
      decStore.clear();
      for (const dec of decorations) {
        decStore.put(dec);
      }
      tx.objectStore(STORES.DECORATION_HISTORY).put(historyEntry);
    });
  },

  async getSnapshots(): Promise<SnapshotRecord[]> {
    const db = await getDb();
    const items = await idbGetAll<SnapshotRecord>(db, STORES.SNAPSHOTS);
    return items.sort((a, b) => b.createdAt - a.createdAt);
  },

  async saveSnapshot(snapshot: SnapshotRecord): Promise<void> {
    const db = await getDb();
    await idbPut(db, STORES.SNAPSHOTS, snapshot);
  },

  async deleteSnapshot(id: string): Promise<void> {
    const db = await getDb();
    await idbDelete(db, STORES.SNAPSHOTS, id);
  },

  async getMemories(localKey: CryptoKey | null): Promise<JournalEntry[]> {
    const db = await getDb();
    const rows = await idbGetAll<StoredEncryptedRecord | JournalEntry>(db, STORES.MEMORIES);
    const out: JournalEntry[] = [];
    for (const row of rows) {
      if ('encryptedPayload' in row && row.encryptedPayload) {
        if (localKey) {
          try {
            const dec = await decryptJsonWithKey<JournalEntry>(localKey, row.encryptedPayload);
            out.push({ ...dec, encrypted: true });
          } catch {
            // Skip unreadable entry if key mismatch
          }
        }
      } else if ('plain' in row && row.plain) {
        out.push(row.plain);
      } else if ('title' in row) {
        out.push(row as JournalEntry);
      }
    }
    return out.sort((a, b) => b.createdAt - a.createdAt);
  },

  async saveMemory(entry: JournalEntry, localKey: CryptoKey | null): Promise<void> {
    const db = await getDb();
    if (localKey) {
      const encryptedPayload = await encryptJsonWithKey(localKey, entry);
      await idbPut<StoredEncryptedRecord>(db, STORES.MEMORIES, {
        id: entry.id,
        encryptedPayload,
      });
    } else {
      await idbPut(db, STORES.MEMORIES, entry);
    }
  },

  async deleteMemory(id: string): Promise<void> {
    const db = await getDb();
    await idbDelete(db, STORES.MEMORIES, id);
  },

  async exportBackup(localKey: CryptoKey | null): Promise<BackupPayload> {
    const [treeState, decorations, history, snapshots, memories, settings] = await Promise.all([
      this.getTreeState(),
      this.getDecorations(),
      this.getHistory(),
      this.getSnapshots(),
      this.getMemories(localKey),
      this.getSettings(),
    ]);
    return {
      formatVersion: 1,
      mode: 'solo',
      exportedAt: Date.now(),
      data: {
        treeState,
        decorations,
        history,
        snapshots,
        memories,
        settings,
      },
    };
  },

  async importBackup(payload: BackupPayload, localKey: CryptoKey | null): Promise<void> {
    const db = await getDb();
    if (payload.data.treeState) {
      await idbPut(db, STORES.TREE_STATE, payload.data.treeState);
    }
    await idbReplaceStore(db, STORES.DECORATIONS, payload.data.decorations);
    await idbReplaceStore(db, STORES.DECORATION_HISTORY, payload.data.history);
    await idbReplaceStore(db, STORES.SNAPSHOTS, payload.data.snapshots ?? []);
    if (payload.data.settings) {
      await idbPut(db, STORES.SETTINGS, payload.data.settings);
    }
    const memories = payload.data.memories ?? [];
    await idbReplaceStore(db, STORES.MEMORIES, []);
    for (const mem of memories) {
      await this.saveMemory(mem, localKey);
    }
  },
};
