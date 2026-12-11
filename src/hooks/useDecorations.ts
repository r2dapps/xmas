import { useCallback } from 'react';
import {
  AppMode,
  AvailabilityState,
  Decoration,
  DecorationHistoryEntry,
  GiftSize,
  OrnamentColorVariant,
  OrnamentType,
  PlacementSurface,
  Vector3Tuple,
} from '../types/christmas';
import {
  clampDecorationPosition,
  clampDecorationScale,
  computeNaturalPlacement,
  computeRedoTransition,
  computeUndoTransition,
  createDecorationRecord,
  createHistoryEntry,
  GIFT_SIZE_SCALES,
} from '../services/decorationService';
import { soloDatabase } from '../services/soloDatabase';
import { togetherDatabase } from '../services/togetherDatabase';
import {
  consumeDecorationCredit,
  refundDecorationCreditOnUndo,
} from '../utils/conflictResolution';

export function useDecorations(params: {
  mode: AppMode;
  actorId: string;
  actorName: string;
  decorations: Decoration[];
  setDecorations: React.Dispatch<React.SetStateAction<Decoration[]>>;
  setHistory: React.Dispatch<React.SetStateAction<DecorationHistoryEntry[]>>;
  availability: AvailabilityState;
  setAvailability: React.Dispatch<React.SetStateAction<AvailabilityState>>;
  undoRedo: {
    undoStack: DecorationHistoryEntry[];
    redoStack: DecorationHistoryEntry[];
    pushAction: (entry: DecorationHistoryEntry) => void;
    popUndo: () => DecorationHistoryEntry | null;
    popRedo: () => DecorationHistoryEntry | null;
  };
  onSyncOperation?: (entry: DecorationHistoryEntry, nextAvailability?: AvailabilityState) => void;
}) {
  const {
    mode,
    actorId,
    actorName,
    decorations,
    setDecorations,
    setHistory,
    availability,
    setAvailability,
    undoRedo,
    onSyncOperation,
  } = params;

  const commitChange = useCallback(
    async (
      nextDecorations: Decoration[],
      entry: DecorationHistoryEntry,
      nextAvailability?: AvailabilityState,
    ) => {
      setDecorations(nextDecorations);
      setHistory((prev) => [...prev, entry]);
      if (nextAvailability) {
        setAvailability(nextAvailability);
      }

      if (mode === 'solo') {
        await soloDatabase.commitDecorationChange(nextDecorations, entry);
      } else {
        await togetherDatabase.commitTogetherMutation({
          decorations: nextDecorations,
          historyEntry: entry,
          availability: nextAvailability,
        });
        onSyncOperation?.(entry, nextAvailability);
      }
    },
    [mode, setDecorations, setHistory, setAvailability, onSyncOperation],
  );

  const addDecoration = useCallback(
    async (input: {
      type: OrnamentType;
      message: string;
      memoryDate: string;
      colorVariant?: OrnamentColorVariant;
      giftSize?: GiftSize;
      placementSurface?: PlacementSurface;
      scale?: number;
      isPrivateWish?: boolean;
      position?: Vector3Tuple;
      rotation?: Vector3Tuple;
    }): Promise<{ ok: boolean; error?: string; decoration?: Decoration }> => {
      const txId = `place_${crypto.randomUUID()}`;
      const nextAvailability: AvailabilityState | undefined = undefined;
      void txId;
      void availability;
      void consumeDecorationCredit;

      const resolvedScale =
        input.scale ?? (input.giftSize ? GIFT_SIZE_SCALES[input.giftSize] : 1);

      const placement =
        input.position && input.rotation
          ? { position: input.position, rotation: input.rotation }
          : computeNaturalPlacement(
              input.type,
              decorations.length,
              resolvedScale,
              input.placementSurface,
            );

      const created = createDecorationRecord({
        type: input.type,
        position: placement.position,
        rotation: placement.rotation,
        scale: resolvedScale,
        colorVariant: input.colorVariant,
        giftSize: input.giftSize,
        placementSurface: input.placementSurface,
        message: input.message,
        memoryDate: input.memoryDate,
        authorName: actorName,
        authorId: actorId,
        isPrivateWish: input.isPrivateWish,
      });

      const entry = createHistoryEntry({
        type: 'add',
        decorationId: created.id,
        before: null,
        after: created,
        consumedCredit: mode === 'together',
        actorId,
        actorName,
        revision: created.revision,
      });

      const nextList = [...decorations, created];
      undoRedo.pushAction(entry);
      await commitChange(nextList, entry, nextAvailability);
      return { ok: true, decoration: created };
    },
    [mode, availability, decorations, actorId, actorName, undoRedo, commitChange],
  );

  const updateDecoration = useCallback(
    async (
      id: string,
      patch: Partial<
        Pick<
          Decoration,
          'position' | 'rotation' | 'scale' | 'message' | 'notes' | 'memoryDate' | 'colorVariant' | 'giftSize' | 'isPrivateWish'
        >
      >,
    ) => {
      const existing = decorations.find((d) => d.id === id);
      if (!existing) return;

      const updated: Decoration = {
        ...existing,
        ...patch,
        position: patch.position
          ? clampDecorationPosition(patch.position, existing.type, existing.placementSurface)
          : existing.position,
        scale: patch.scale !== undefined ? clampDecorationScale(patch.scale) : existing.scale,
        updatedAt: Date.now(),
        revision: existing.revision + 1,
      };

      const entry = createHistoryEntry({
        type: 'update',
        decorationId: id,
        before: existing,
        after: updated,
        consumedCredit: false, // Moving/rotating/resizing/editing are always free
        actorId,
        actorName,
        revision: updated.revision,
      });

      const nextList = decorations.map((d) => (d.id === id ? updated : d));
      undoRedo.pushAction(entry);
      await commitChange(nextList, entry);
    },
    [decorations, actorId, actorName, undoRedo, commitChange],
  );

  const deleteDecoration = useCallback(
    async (id: string) => {
      const existing = decorations.find((d) => d.id === id);
      if (!existing) return;

      const entry = createHistoryEntry({
        type: 'delete',
        decorationId: id,
        before: existing,
        after: null,
        consumedCredit: false, // Deleting does not refund original credit
        actorId,
        actorName,
        revision: existing.revision + 1,
      });

      const nextList = decorations.filter((d) => d.id !== id);
      undoRedo.pushAction(entry);
      await commitChange(nextList, entry);
    },
    [decorations, actorId, actorName, undoRedo, commitChange],
  );

  const undoLatest = useCallback(async () => {
    const target = undoRedo.undoStack[undoRedo.undoStack.length - 1];
    if (!target) return false;
    undoRedo.popUndo();

    const transition = computeUndoTransition(decorations, target);
    let nextAvailability: AvailabilityState | undefined;
    if (mode === 'together' && transition.shouldRefundCredit) {
      nextAvailability = refundDecorationCreditOnUndo(availability, `undo_${target.actionId}`);
    }

    const undoHistoryType =
      target.type === 'add' ? 'delete' : target.type === 'delete' ? 'add' : 'update';
    const nextDec =
      undoHistoryType === 'delete'
        ? null
        : transition.nextDecorations.find((d) => d.id === target.decorationId) ?? null;

    const entry = createHistoryEntry({
      type: undoHistoryType,
      decorationId: target.decorationId,
      before: target.after,
      after: nextDec,
      consumedCredit: false,
      actorId,
      actorName,
      revision: (nextDec?.revision ?? target.revision) + 1,
    });

    await commitChange(transition.nextDecorations, entry, nextAvailability);
    return true;
  }, [undoRedo, decorations, mode, availability, actorId, actorName, commitChange]);

  const redoLatest = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const target = undoRedo.redoStack[undoRedo.redoStack.length - 1];
    if (!target) return { ok: false };

    const transition = computeRedoTransition(decorations, target);
    let nextAvailability: AvailabilityState | undefined;

    if (mode === 'together' && transition.shouldConsumeCredit) {
      const res = consumeDecorationCredit(availability, `redo_${target.actionId}`);
      if (!res.allowed) {
        return { ok: false, error: res.reason };
      }
      nextAvailability = res.nextState;
    }

    undoRedo.popRedo();
    const nextDec =
      target.type === 'delete'
        ? null
        : transition.nextDecorations.find((d) => d.id === target.decorationId) ?? null;

    const entry = createHistoryEntry({
      type: target.type,
      decorationId: target.decorationId,
      before: target.before,
      after: nextDec,
      consumedCredit: transition.shouldConsumeCredit,
      actorId,
      actorName,
      revision: (nextDec?.revision ?? target.revision) + 1,
    });

    await commitChange(transition.nextDecorations, entry, nextAvailability);
    return { ok: true };
  }, [undoRedo, decorations, mode, availability, actorId, actorName, commitChange]);

  return {
    addDecoration,
    updateDecoration,
    deleteDecoration,
    undoLatest,
    redoLatest,
  };
}
