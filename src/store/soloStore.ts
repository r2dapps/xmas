import {
  Decoration,
  DecorationHistoryEntry,
  JournalEntry,
  SnapshotRecord,
  TreeState,
} from '../types/christmas';
import { createDefaultSoloTree, soloDatabase } from '../services/soloDatabase';

export interface SoloWorkspaceData {
  tree: TreeState;
  decorations: Decoration[];
  history: DecorationHistoryEntry[];
  snapshots: SnapshotRecord[];
  memories: JournalEntry[];
}

export const soloStore = {
  async loadAll(localKey: CryptoKey | null): Promise<SoloWorkspaceData> {
    const [tree, decorations, history, snapshots, memories] = await Promise.all([
      soloDatabase.getTreeState(),
      soloDatabase.getDecorations(),
      soloDatabase.getHistory(),
      soloDatabase.getSnapshots(),
      soloDatabase.getMemories(localKey),
    ]);
    return { tree, decorations, history, snapshots, memories };
  },
  getDefaultTree: createDefaultSoloTree,
};
