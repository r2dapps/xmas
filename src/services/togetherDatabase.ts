import {
  AvailabilityState,
  BackupPayload,
  ChatMessage,
  Decoration,
  DecorationHistoryEntry,
  EncryptedPayload,
  JournalEntry,
  RoomState,
  SnapshotRecord,
  SynchronizationState,
  TreeState,
} from '../types/christmas';
import { createInitialAvailability } from '../utils/conflictResolution';
import { decryptJsonWithKey, encryptJsonWithKey } from '../utils/crypto';
import {
  idbDelete,
  idbGet,
  idbGetAll,
  idbPut,
  idbReplaceStore,
  idbRunAtomic,
  openVersionedDatabase,
} from './idbHelper';

export const TOGETHER_DB_NAME = 'Christmas_Together';
const TOGETHER_DB_VERSION = 1;

const STORES = {
  ROOM_STATE: 'room_state',
  SHARED_TREE: 'shared_tree',
  DECORATIONS: 'decorations',
  DECORATION_HISTORY: 'decoration_history',
  SNAPSHOTS: 'snapshots',
  MEMORIES: 'memories',
  SYNC_STATE: 'synchronization_state',
  AVAILABILITY_STATE: 'availability_state',
} as const;

interface StoredMemoryOrChat {
  id: string;
  recordKind?: 'journal' | 'chat';
  encryptedPayload?: EncryptedPayload;
  plain?: JournalEntry | ChatMessage;
}

let togetherDbPromise: Promise<IDBDatabase> | null = null;

function getDb(): Promise<IDBDatabase> {
  if (!togetherDbPromise) {
    togetherDbPromise = openVersionedDatabase(TOGETHER_DB_NAME, TOGETHER_DB_VERSION, (db) => {
      if (!db.objectStoreNames.contains(STORES.ROOM_STATE)) {
        db.createObjectStore(STORES.ROOM_STATE, { keyPath: 'roomId' });
      }
      if (!db.objectStoreNames.contains(STORES.SHARED_TREE)) {
        db.createObjectStore(STORES.SHARED_TREE, { keyPath: 'id' });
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
      if (!db.objectStoreNames.contains(STORES.MEMORIES)) {
        db.createObjectStore(STORES.MEMORIES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.SYNC_STATE)) {
        db.createObjectStore(STORES.SYNC_STATE, { keyPath: 'roomId' });
      }
      if (!db.objectStoreNames.contains(STORES.AVAILABILITY_STATE)) {
        db.createObjectStore(STORES.AVAILABILITY_STATE, { keyPath: 'id' });
      }
    });
  }
  return togetherDbPromise;
}

export function createDefaultRoomState(participantName = 'You'): RoomState {
  const randomCode = Math.random().toString(36).slice(2, 8).toUpperCase();
  return {
    roomId: 'shared_room',
    roomTitle: `Our Christmas Tree · ${randomCode}`,
    localParticipantId: `peer_${crypto.randomUUID()}`,
    localParticipantName: participantName,
    partnerParticipantName: 'Partner',
    createdAt: Date.now(),
  };
}

export function createDefaultSharedTree(): TreeState {
  return {
    id: 'shared_tree',
    variant: 'nordic_spruce',
    lighting: 'candlelight_evening',
    topperLit: true,
    christmasEveLit: false,
    completedSequence: false,
    dedication: 'Across miles and time zones, one shared evergreen.',
    revision: 1,
    updatedAt: Date.now(),
  };
}

export function createDefaultSyncState(): SynchronizationState {
  return {
    roomId: 'shared_room',
    localRevision: 1,
    remoteRevision: 0,
    processedActionIds: [],
    lastSyncedAt: null,
    lastPeerClockDeltaMs: null,
  };
}

export const togetherDatabase = {
  async getRoomState(participantName?: string): Promise<RoomState> {
    const db = await getDb();
    const existing = await idbGet<RoomState>(db, STORES.ROOM_STATE, 'shared_room');
    if (existing) return existing;
    const defaults = createDefaultRoomState(participantName);
    await idbPut(db, STORES.ROOM_STATE, defaults);
    return defaults;
  },

  async saveRoomState(room: RoomState): Promise<void> {
    const db = await getDb();
    await idbPut(db, STORES.ROOM_STATE, room);
  },

  async getSharedTree(): Promise<TreeState> {
    const db = await getDb();
    const existing = await idbGet<TreeState>(db, STORES.SHARED_TREE, 'shared_tree');
    if (existing) return existing;
    const defaults = createDefaultSharedTree();
    await idbPut(db, STORES.SHARED_TREE, defaults);
    return defaults;
  },

  async saveSharedTree(tree: TreeState): Promise<void> {
    const db = await getDb();
    await idbPut(db, STORES.SHARED_TREE, tree);
  },

  async getDecorations(): Promise<Decoration[]> {
    const db = await getDb();
    const items = await idbGetAll<Decoration>(db, STORES.DECORATIONS);
    return items.sort((a, b) => a.createdAt - b.createdAt);
  },

  async getHistory(): Promise<DecorationHistoryEntry[]> {
    const db = await getDb();
    const items = await idbGetAll<DecorationHistoryEntry>(db, STORES.DECORATION_HISTORY);
    return items.sort((a, b) => a.timestamp - b.timestamp);
  },

  async getAvailability(): Promise<AvailabilityState> {
    const db = await getDb();
    const existing = await idbGet<AvailabilityState & { id: string }>(
      db,
      STORES.AVAILABILITY_STATE,
      'shared_availability',
    );
    if (existing) {
      const { id: _id, ...rest } = existing;
      return rest;
    }
    const defaults = createInitialAvailability();
    await idbPut(db, STORES.AVAILABILITY_STATE, { id: 'shared_availability', ...defaults });
    return defaults;
  },

  async saveAvailability(state: AvailabilityState): Promise<void> {
    const db = await getDb();
    await idbPut(db, STORES.AVAILABILITY_STATE, { id: 'shared_availability', ...state });
  },

  async getSyncState(): Promise<SynchronizationState> {
    const db = await getDb();
    const existing = await idbGet<SynchronizationState>(db, STORES.SYNC_STATE, 'shared_room');
    if (existing) return existing;
    const defaults = createDefaultSyncState();
    await idbPut(db, STORES.SYNC_STATE, defaults);
    return defaults;
  },

  async saveSyncState(state: SynchronizationState): Promise<void> {
    const db = await getDb();
    await idbPut(db, STORES.SYNC_STATE, state);
  },

  async commitTogetherMutation(params: {
    decorations: Decoration[];
    historyEntry?: DecorationHistoryEntry;
    availability?: AvailabilityState;
    syncState?: SynchronizationState;
    tree?: TreeState;
  }): Promise<void> {
    const db = await getDb();
    const storeNames = [
      STORES.DECORATIONS,
      STORES.DECORATION_HISTORY,
      STORES.AVAILABILITY_STATE,
      STORES.SYNC_STATE,
      STORES.SHARED_TREE,
    ];
    await idbRunAtomic(db, storeNames, (tx) => {
      const decStore = tx.objectStore(STORES.DECORATIONS);
      decStore.clear();
      for (const dec of params.decorations) {
        decStore.put(dec);
      }
      if (params.historyEntry) {
        tx.objectStore(STORES.DECORATION_HISTORY).put(params.historyEntry);
      }
      if (params.availability) {
        tx.objectStore(STORES.AVAILABILITY_STATE).put({
          id: 'shared_availability',
          ...params.availability,
        });
      }
      if (params.syncState) {
        tx.objectStore(STORES.SYNC_STATE).put(params.syncState);
      }
      if (params.tree) {
        tx.objectStore(STORES.SHARED_TREE).put(params.tree);
      }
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

  async getMemoriesAndChats(localKey: CryptoKey | null): Promise<{
    memories: JournalEntry[];
    chats: ChatMessage[];
  }> {
    const db = await getDb();
    const rows = await idbGetAll<StoredMemoryOrChat>(db, STORES.MEMORIES);
    const memories: JournalEntry[] = [];
    const chats: ChatMessage[] = [];

    for (const row of rows) {
      let decoded: JournalEntry | ChatMessage | null = null;
      if (row.encryptedPayload && localKey) {
        try {
          decoded = await decryptJsonWithKey<JournalEntry | ChatMessage>(
            localKey,
            row.encryptedPayload,
          );
        } catch {
          decoded = null;
        }
      } else if (row.plain) {
        decoded = row.plain;
      }
      if (!decoded) continue;

      if (row.recordKind === 'chat' || 'text' in decoded) {
        chats.push(decoded as ChatMessage);
      } else {
        memories.push({ ...(decoded as JournalEntry), encrypted: Boolean(row.encryptedPayload) });
      }
    }

    return {
      memories: memories.sort((a, b) => b.createdAt - a.createdAt),
      chats: chats.sort((a, b) => a.timestamp - b.timestamp),
    };
  },

  async saveMemory(entry: JournalEntry, localKey: CryptoKey | null): Promise<void> {
    const db = await getDb();
    if (localKey) {
      const encryptedPayload = await encryptJsonWithKey(localKey, entry);
      await idbPut<StoredMemoryOrChat>(db, STORES.MEMORIES, {
        id: entry.id,
        recordKind: 'journal',
        encryptedPayload,
      });
    } else {
      await idbPut<StoredMemoryOrChat>(db, STORES.MEMORIES, {
        id: entry.id,
        recordKind: 'journal',
        plain: entry,
      });
    }
  },

  async deleteMemory(id: string): Promise<void> {
    const db = await getDb();
    await idbDelete(db, STORES.MEMORIES, id);
  },

  async saveChatMessage(msg: ChatMessage, localKey: CryptoKey | null): Promise<void> {
    const db = await getDb();
    const toStore: ChatMessage = {
      id: msg.id,
      senderId: msg.senderId,
      senderName: msg.senderName,
      text: msg.text,
      timestamp: msg.timestamp,
    };
    if (localKey) {
      const encryptedPayload = await encryptJsonWithKey(localKey, toStore);
      await idbPut<StoredMemoryOrChat>(db, STORES.MEMORIES, {
        id: msg.id,
        recordKind: 'chat',
        encryptedPayload,
      });
    } else {
      await idbPut<StoredMemoryOrChat>(db, STORES.MEMORIES, {
        id: msg.id,
        recordKind: 'chat',
        plain: toStore,
      });
    }
  },

  async exportBackup(localKey: CryptoKey | null): Promise<BackupPayload> {
    const [roomState, treeState, decorations, history, snapshots, { memories }, availability] =
      await Promise.all([
        this.getRoomState(),
        this.getSharedTree(),
        this.getDecorations(),
        this.getHistory(),
        this.getSnapshots(),
        this.getMemoriesAndChats(localKey),
        this.getAvailability(),
      ]);
    return {
      formatVersion: 1,
      mode: 'together',
      exportedAt: Date.now(),
      data: {
        roomState,
        treeState,
        decorations,
        history,
        snapshots,
        memories,
        availability,
      },
    };
  },

  async importBackup(payload: BackupPayload, localKey: CryptoKey | null): Promise<void> {
    const db = await getDb();
    if (payload.data.roomState) {
      await idbPut(db, STORES.ROOM_STATE, payload.data.roomState);
    }
    if (payload.data.treeState) {
      await idbPut(db, STORES.SHARED_TREE, payload.data.treeState);
    }
    if (payload.data.availability) {
      await idbPut(db, STORES.AVAILABILITY_STATE, {
        id: 'shared_availability',
        ...payload.data.availability,
      });
    }
    await idbReplaceStore(db, STORES.DECORATIONS, payload.data.decorations);
    await idbReplaceStore(db, STORES.DECORATION_HISTORY, payload.data.history);
    await idbReplaceStore(db, STORES.SNAPSHOTS, payload.data.snapshots ?? []);

    const { chats } = await this.getMemoriesAndChats(localKey);
    await idbReplaceStore(db, STORES.MEMORIES, []);
    for (const mem of payload.data.memories ?? []) {
      await this.saveMemory(mem, localKey);
    }
    for (const chat of chats) {
      await this.saveChatMessage(chat, localKey);
    }
  },
};
