import { useCallback, useRef } from 'react';
import {
  AvailabilityState,
  ChatMessage,
  Decoration,
  DecorationHistoryEntry,
  JournalEntry,
  RoomState,
  SyncMessage,
  SynchronizationState,
  TreeState,
} from '../types/christmas';
import {
  applyDecorationOperation,
  FullSyncSnapshot,
  mergeIncomingFullState,
} from '../services/synchronizationService';
import { togetherDatabase } from '../services/togetherDatabase';
import { reconcileAvailability, reconcileTreeState } from '../utils/conflictResolution';

export function useSharedRoom(params: {
  localKey: CryptoKey | null;
  room: RoomState;
  setRoom: React.Dispatch<React.SetStateAction<RoomState>>;
  tree: TreeState;
  setTree: React.Dispatch<React.SetStateAction<TreeState>>;
  decorations: Decoration[];
  setDecorations: React.Dispatch<React.SetStateAction<Decoration[]>>;
  history: DecorationHistoryEntry[];
  setHistory: React.Dispatch<React.SetStateAction<DecorationHistoryEntry[]>>;
  availability: AvailabilityState;
  setAvailability: React.Dispatch<React.SetStateAction<AvailabilityState>>;
  memories: JournalEntry[];
  setMemories: React.Dispatch<React.SetStateAction<JournalEntry[]>>;
  chats: ChatMessage[];
  setChats: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  syncState: SynchronizationState;
  setSyncState: React.Dispatch<React.SetStateAction<SynchronizationState>>;
  sendMessageRef: React.MutableRefObject<((msg: SyncMessage) => Promise<boolean>) | null>;
}) {
  const stateRef = useRef(params);
  stateRef.current = params;

  const processedIdsRef = useRef<Set<string>>(new Set(params.syncState.processedActionIds));
  for (const id of params.syncState.processedActionIds) {
    processedIdsRef.current.add(id);
  }

  const sendFullStateHandshake = useCallback(async () => {
    const s = stateRef.current;
    const send = s.sendMessageRef.current;
    if (!send) return;

    const snapshot: FullSyncSnapshot = {
      tree: s.tree,
      decorations: s.decorations,
      history: s.history,
      availability: s.availability,
      memories: s.memories,
      chats: s.chats,
    };

    await send({
      kind: 'full_state',
      actionId: `sync_${crypto.randomUUID()}`,
      senderId: s.room.localParticipantId,
      senderName: s.room.localParticipantName,
      timestamp: Date.now(),
      revision: s.syncState.localRevision,
      payload: snapshot,
    });

    // Exchange clock observation ping for discrepancy detection
    await send({
      kind: 'clock_ping',
      actionId: `ping_${crypto.randomUUID()}`,
      senderId: s.room.localParticipantId,
      senderName: s.room.localParticipantName,
      timestamp: Date.now(),
      revision: s.syncState.localRevision,
      payload: { sentAtEpochMs: Date.now() },
    });
  }, []);

  const handleIncomingMessage = useCallback(async (msg: SyncMessage) => {
    const s = stateRef.current;
    if (msg.senderId === s.room.localParticipantId) return;

    if (msg.kind === 'clock_ping') {
      const payload = msg.payload as { sentAtEpochMs?: number } | undefined;
      if (payload?.sentAtEpochMs) {
        const send = s.sendMessageRef.current;
        await send?.({
          kind: 'clock_pong',
          actionId: `pong_${crypto.randomUUID()}`,
          senderId: s.room.localParticipantId,
          senderName: s.room.localParticipantName,
          timestamp: Date.now(),
          revision: s.syncState.localRevision,
          payload: {
            pingSentAt: payload.sentAtEpochMs,
            responderEpochMs: Date.now(),
          },
        });
      }
      return;
    }

    if (msg.kind === 'clock_pong') {
      const payload = msg.payload as { pingSentAt?: number; responderEpochMs?: number } | undefined;
      if (payload?.pingSentAt && payload?.responderEpochMs) {
        const now = Date.now();
        const rtt = Math.max(0, now - payload.pingSentAt);
        const estimatedPeerNow = payload.responderEpochMs + rtt / 2;
        const deltaMs = estimatedPeerNow - now;
        const nextSync: SynchronizationState = {
          ...s.syncState,
          lastPeerClockDeltaMs: deltaMs,
          lastSyncedAt: now,
        };
        s.setSyncState(nextSync);
        await togetherDatabase.saveSyncState(nextSync);
      }
      return;
    }

    // Deduplicate already processed operations
    if (processedIdsRef.current.has(msg.actionId)) return;
    processedIdsRef.current.add(msg.actionId);

    const trimmedProcessed = Array.from(processedIdsRef.current).slice(-400);

    if (msg.kind === 'full_state') {
      const remote = msg.payload as FullSyncSnapshot | undefined;
      if (!remote || !Array.isArray(remote.decorations)) return;

      const merged = mergeIncomingFullState(
        {
          tree: s.tree,
          decorations: s.decorations,
          history: s.history,
          availability: s.availability,
          memories: s.memories,
          chats: s.chats,
        },
        remote,
        processedIdsRef.current,
      );

      s.setTree(merged.tree);
      s.setDecorations(merged.decorations);
      s.setHistory(merged.history);
      s.setAvailability(merged.availability);
      s.setMemories(merged.memories);
      s.setChats(merged.chats);

      const updatedRoom: RoomState = {
        ...s.room,
        partnerParticipantName: msg.senderName || s.room.partnerParticipantName,
      };
      s.setRoom(updatedRoom);
      await togetherDatabase.saveRoomState(updatedRoom);

      const nextSync: SynchronizationState = {
        ...s.syncState,
        remoteRevision: Math.max(s.syncState.remoteRevision, msg.revision),
        processedActionIds: Array.from(processedIdsRef.current).slice(-400),
        lastSyncedAt: Date.now(),
      };
      s.setSyncState(nextSync);

      await togetherDatabase.commitTogetherMutation({
        decorations: merged.decorations,
        availability: merged.availability,
        syncState: nextSync,
        tree: merged.tree,
      });
      for (const mem of merged.memories) {
        await togetherDatabase.saveMemory(mem, s.localKey);
      }
      for (const chat of merged.chats) {
        await togetherDatabase.saveChatMessage(chat, s.localKey);
      }
      return;
    }

    if (msg.kind === 'decoration_op') {
      const payload = msg.payload as {
        entry?: DecorationHistoryEntry;
        availability?: AvailabilityState;
      } | undefined;
      if (!payload?.entry) return;

      const res = applyDecorationOperation(s.decorations, payload.entry, processedIdsRef.current);
      // Note: actionId was added above for msg.actionId, also track entry.actionId
      processedIdsRef.current.add(payload.entry.actionId);

      const nextAvailability = payload.availability
        ? reconcileAvailability(s.availability, payload.availability)
        : s.availability;

      const nextSync: SynchronizationState = {
        ...s.syncState,
        remoteRevision: Math.max(s.syncState.remoteRevision, msg.revision),
        processedActionIds: trimmedProcessed,
        lastSyncedAt: Date.now(),
      };

      s.setDecorations(res.nextList);
      s.setHistory((prev) =>
        prev.some((h) => h.actionId === payload.entry!.actionId)
          ? prev
          : [...prev, payload.entry!],
      );
      s.setAvailability(nextAvailability);
      s.setSyncState(nextSync);

      await togetherDatabase.commitTogetherMutation({
        decorations: res.nextList,
        historyEntry: payload.entry,
        availability: nextAvailability,
        syncState: nextSync,
      });
      return;
    }

    if (msg.kind === 'tree_update') {
      const remoteTree = msg.payload as TreeState | undefined;
      if (!remoteTree) return;
      const mergedTree = reconcileTreeState(s.tree, remoteTree);
      s.setTree(mergedTree);
      await togetherDatabase.saveSharedTree(mergedTree);
      return;
    }

    if (msg.kind === 'availability_update') {
      const remoteAvail = msg.payload as AvailabilityState | undefined;
      if (!remoteAvail) return;
      const reconciled = reconcileAvailability(s.availability, remoteAvail);
      s.setAvailability(reconciled);
      await togetherDatabase.saveAvailability(reconciled);
      return;
    }

    if (msg.kind === 'journal_entry') {
      const entry = msg.payload as JournalEntry | undefined;
      if (!entry || !entry.id) return;
      s.setMemories((prev) => {
        const exists = prev.some((m) => m.id === entry.id);
        return exists
          ? prev.map((m) => (m.id === entry.id ? entry : m))
          : [entry, ...prev];
      });
      await togetherDatabase.saveMemory(entry, s.localKey);
      return;
    }

    if (msg.kind === 'chat_message') {
      const chat = msg.payload as ChatMessage | undefined;
      if (!chat || !chat.id) return;
      s.setChats((prev) => (prev.some((c) => c.id === chat.id) ? prev : [...prev, chat]));
      await togetherDatabase.saveChatMessage(chat, s.localKey);
    }
  }, []);

  const broadcastDecorationOp = useCallback(
    async (entry: DecorationHistoryEntry, availability?: AvailabilityState) => {
      const s = stateRef.current;
      const send = s.sendMessageRef.current;
      const nextSync: SynchronizationState = {
        ...s.syncState,
        localRevision: s.syncState.localRevision + 1,
        processedActionIds: [...s.syncState.processedActionIds.slice(-399), entry.actionId],
      };
      s.setSyncState(nextSync);
      await togetherDatabase.saveSyncState(nextSync);

      if (!send) return;
      await send({
        kind: 'decoration_op',
        actionId: entry.actionId,
        senderId: s.room.localParticipantId,
        senderName: s.room.localParticipantName,
        timestamp: Date.now(),
        revision: nextSync.localRevision,
        payload: { entry, availability },
      });
    },
    [],
  );

  const broadcastTreeUpdate = useCallback(async (tree: TreeState) => {
    const s = stateRef.current;
    const send = s.sendMessageRef.current;
    if (!send) return;
    await send({
      kind: 'tree_update',
      actionId: `tree_${crypto.randomUUID()}`,
      senderId: s.room.localParticipantId,
      senderName: s.room.localParticipantName,
      timestamp: Date.now(),
      revision: tree.revision,
      payload: tree,
    });
  }, []);

  const broadcastAvailability = useCallback(async (availability: AvailabilityState) => {
    const s = stateRef.current;
    const send = s.sendMessageRef.current;
    if (!send) return;
    await send({
      kind: 'availability_update',
      actionId: `avail_${crypto.randomUUID()}`,
      senderId: s.room.localParticipantId,
      senderName: s.room.localParticipantName,
      timestamp: Date.now(),
      revision: availability.revision,
      payload: availability,
    });
  }, []);

  const broadcastJournalEntry = useCallback(async (entry: JournalEntry) => {
    const s = stateRef.current;
    const send = s.sendMessageRef.current;
    if (!send) return;
    await send({
      kind: 'journal_entry',
      actionId: `jour_${crypto.randomUUID()}`,
      senderId: s.room.localParticipantId,
      senderName: s.room.localParticipantName,
      timestamp: Date.now(),
      revision: s.syncState.localRevision,
      payload: entry,
    });
  }, []);

  const broadcastChatMessage = useCallback(async (chat: ChatMessage) => {
    const s = stateRef.current;
    const send = s.sendMessageRef.current;
    if (!send) return;
    await send({
      kind: 'chat_message',
      actionId: `chat_${chat.id}`,
      senderId: s.room.localParticipantId,
      senderName: s.room.localParticipantName,
      timestamp: chat.timestamp,
      revision: s.syncState.localRevision,
      payload: chat,
    });
  }, []);

  return {
    sendFullStateHandshake,
    handleIncomingMessage,
    broadcastDecorationOp,
    broadcastTreeUpdate,
    broadcastAvailability,
    broadcastJournalEntry,
    broadcastChatMessage,
  };
}
