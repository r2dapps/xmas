import {
  AvailabilityState,
  ChatMessage,
  Decoration,
  DecorationHistoryEntry,
  JournalEntry,
  RoomState,
  SnapshotRecord,
  SynchronizationState,
  TreeState,
} from '../types/christmas';
import {
  createDefaultSharedTree,
  togetherDatabase,
} from '../services/togetherDatabase';

export interface TogetherWorkspaceData {
  room: RoomState;
  tree: TreeState;
  decorations: Decoration[];
  history: DecorationHistoryEntry[];
  snapshots: SnapshotRecord[];
  memories: JournalEntry[];
  chats: ChatMessage[];
  availability: AvailabilityState;
  syncState: SynchronizationState;
}

export const togetherStore = {
  async loadAll(localKey: CryptoKey | null, participantName: string): Promise<TogetherWorkspaceData> {
    const [room, tree, decorations, history, snapshots, { memories, chats }, availability, syncState] =
      await Promise.all([
        togetherDatabase.getRoomState(participantName),
        togetherDatabase.getSharedTree(),
        togetherDatabase.getDecorations(),
        togetherDatabase.getHistory(),
        togetherDatabase.getSnapshots(),
        togetherDatabase.getMemoriesAndChats(localKey),
        togetherDatabase.getAvailability(),
        togetherDatabase.getSyncState(),
      ]);

    return {
      room,
      tree,
      decorations,
      history,
      snapshots,
      memories,
      chats,
      availability,
      syncState,
    };
  },
  getDefaultTree: createDefaultSharedTree,
};
