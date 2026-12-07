import {
  AvailabilityState,
  ChatMessage,
  Decoration,
  DecorationHistoryEntry,
  JournalEntry,
  SyncMessage,
  TreeState,
} from '../types/christmas';
import { decryptJsonWithKey, encryptJsonWithKey } from '../utils/crypto';
import {
  applyDecorationOperation,
  mergeDecorationLists,
  reconcileAvailability,
  reconcileTreeState,
} from '../utils/conflictResolution';

export interface FullSyncSnapshot {
  tree: TreeState;
  decorations: Decoration[];
  history: DecorationHistoryEntry[];
  availability: AvailabilityState;
  memories: JournalEntry[];
  chats: ChatMessage[];
}

export async function encodeSyncMessage(
  msg: SyncMessage,
  sharedKey: CryptoKey | null,
): Promise<string> {
  if (sharedKey && msg.payload !== undefined) {
    const encrypted = await encryptJsonWithKey(sharedKey, msg.payload);
    const envelope: SyncMessage = {
      kind: msg.kind,
      actionId: msg.actionId,
      senderId: msg.senderId,
      senderName: msg.senderName,
      timestamp: msg.timestamp,
      revision: msg.revision,
      encrypted,
    };
    return JSON.stringify(envelope);
  }
  return JSON.stringify(msg);
}

export async function decodeSyncMessage(
  raw: string,
  sharedKey: CryptoKey | null,
): Promise<SyncMessage | null> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object') return null;
  const candidate = parsed as Partial<SyncMessage>;
  if (!candidate.kind || !candidate.actionId || !candidate.senderId) {
    return null;
  }

  if (candidate.encrypted) {
    if (!sharedKey) return null;
    try {
      const payload = await decryptJsonWithKey(sharedKey, candidate.encrypted);
      return {
        ...(candidate as SyncMessage),
        payload,
      };
    } catch {
      return null;
    }
  }

  return candidate as SyncMessage;
}

export function mergeIncomingFullState(
  local: FullSyncSnapshot,
  remote: FullSyncSnapshot,
  processedActionIds: Set<string>,
): {
  tree: TreeState;
  decorations: Decoration[];
  history: DecorationHistoryEntry[];
  availability: AvailabilityState;
  memories: JournalEntry[];
  chats: ChatMessage[];
} {
  // Identify deletions from combined history so deleted items stay deleted unless re-added at higher timestamp
  const combinedHistoryMap = new Map<string, DecorationHistoryEntry>();
  for (const h of [...local.history, ...remote.history]) {
    combinedHistoryMap.set(h.actionId, h);
    processedActionIds.add(h.actionId);
  }
  const combinedHistory = Array.from(combinedHistoryMap.values()).sort(
    (a, b) => a.timestamp - b.timestamp,
  );

  const latestActionPerDec = new Map<string, DecorationHistoryEntry>();
  for (const h of combinedHistory) {
    const prev = latestActionPerDec.get(h.decorationId);
    if (!prev || h.timestamp >= prev.timestamp) {
      latestActionPerDec.set(h.decorationId, h);
    }
  }
  const deletedIds = new Set<string>();
  for (const [decId, entry] of latestActionPerDec.entries()) {
    if (entry.type === 'delete') {
      deletedIds.add(decId);
    }
  }

  const decorations = mergeDecorationLists(local.decorations, remote.decorations, deletedIds);
  const tree = reconcileTreeState(local.tree, remote.tree);
  const availability = reconcileAvailability(local.availability, remote.availability);

  const memoryMap = new Map<string, JournalEntry>();
  for (const m of [...local.memories, ...remote.memories]) {
    const prev = memoryMap.get(m.id);
    if (!prev || m.updatedAt > prev.updatedAt) {
      memoryMap.set(m.id, m);
    }
  }

  const chatMap = new Map<string, ChatMessage>();
  for (const c of [...local.chats, ...remote.chats]) {
    chatMap.set(c.id, c);
  }

  return {
    tree,
    decorations,
    history: combinedHistory,
    availability,
    memories: Array.from(memoryMap.values()).sort((a, b) => b.createdAt - a.createdAt),
    chats: Array.from(chatMap.values()).sort((a, b) => a.timestamp - b.timestamp),
  };
}

export { applyDecorationOperation };
