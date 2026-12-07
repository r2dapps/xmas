import {
  AvailabilityState,
  Decoration,
  DecorationHistoryEntry,
  TreeState,
} from '../types/christmas';

export const DEFAULT_MAX_CREDITS = 2;
export const DEFAULT_INTERVAL_HOURS = 6;
export const MIN_INTERVAL_HOURS = 5;
export const MAX_INTERVAL_HOURS = 7;

export function clampIntervalHours(hours: number): number {
  return Math.min(MAX_INTERVAL_HOURS, Math.max(MIN_INTERVAL_HOURS, Math.round(hours)));
}

export function createInitialAvailability(nowEpochMs = Date.now(), intervalHours = DEFAULT_INTERVAL_HOURS): AvailabilityState {
  const safeHours = clampIntervalHours(intervalHours);
  return {
    creditsRemaining: DEFAULT_MAX_CREDITS,
    maxCredits: DEFAULT_MAX_CREDITS,
    intervalHours: safeHours,
    nextRefreshAt: nowEpochMs + safeHours * 3600 * 1000,
    lastUpdatedAt: nowEpochMs,
    revision: 1,
    lastTransactionId: 'init',
  };
}

/**
 * Refreshes availability credits deterministically based on universal epoch ms.
 * Uses absolute epoch timestamps, never local midnight or local offset assumptions.
 */
export function refreshAvailabilityIfDue(
  state: AvailabilityState,
  nowEpochMs = Date.now(),
): AvailabilityState {
  const intervalMs = clampIntervalHours(state.intervalHours) * 3600 * 1000;
  if (nowEpochMs < state.nextRefreshAt) {
    return state;
  }

  // Advance nextRefreshAt cleanly into the future by whole intervals
  const elapsedPast = nowEpochMs - state.nextRefreshAt;
  const cycles = Math.floor(elapsedPast / intervalMs) + 1;
  const nextRefreshAt = state.nextRefreshAt + cycles * intervalMs;

  return {
    ...state,
    creditsRemaining: state.maxCredits,
    nextRefreshAt,
    lastUpdatedAt: nowEpochMs,
    revision: state.revision + 1,
  };
}

export interface CreditConsumeResult {
  allowed: boolean;
  nextState: AvailabilityState;
  reason?: string;
}

/**
 * Atomically consumes 1 shared decoration credit with transaction ID deduplication.
 */
export function consumeDecorationCredit(
  state: AvailabilityState,
  transactionId: string,
  nowEpochMs = Date.now(),
): CreditConsumeResult {
  const current = refreshAvailabilityIfDue(state, nowEpochMs);

  // Idempotent guard: if same transactionId already processed, do not double-consume
  if (current.lastTransactionId === transactionId) {
    return { allowed: true, nextState: current };
  }

  if (current.creditsRemaining <= 0) {
    return {
      allowed: false,
      nextState: current,
      reason: 'No shared decoration credits remaining until next refresh.',
    };
  }

  const intervalMs = clampIntervalHours(current.intervalHours) * 3600 * 1000;
  const wasFull = current.creditsRemaining === current.maxCredits;
  const nextRefreshAt =
    wasFull && current.nextRefreshAt <= nowEpochMs
      ? nowEpochMs + intervalMs
      : current.nextRefreshAt;

  return {
    allowed: true,
    nextState: {
      ...current,
      creditsRemaining: current.creditsRemaining - 1,
      nextRefreshAt,
      lastUpdatedAt: nowEpochMs,
      revision: current.revision + 1,
      lastTransactionId: transactionId,
    },
  };
}

/**
 * Restores 1 credit ONLY when undoing an eligible newly placed decoration.
 * Deleting an ornament does NOT refund its credit.
 */
export function refundDecorationCreditOnUndo(
  state: AvailabilityState,
  transactionId: string,
  nowEpochMs = Date.now(),
): AvailabilityState {
  const current = refreshAvailabilityIfDue(state, nowEpochMs);
  if (current.lastTransactionId === transactionId) {
    return current;
  }
  return {
    ...current,
    creditsRemaining: Math.min(current.maxCredits, current.creditsRemaining + 1),
    lastUpdatedAt: nowEpochMs,
    revision: current.revision + 1,
    lastTransactionId: transactionId,
  };
}

/**
 * Deterministic reconciliation of availability state between two peers:
 * Higher revision wins; on equal revision, lower creditsRemaining or earlier nextRefreshAt
 * wins conservatively to prevent simultaneous placement from consuming the same credit twice.
 */
export function reconcileAvailability(
  local: AvailabilityState,
  remote: AvailabilityState,
  nowEpochMs = Date.now(),
): AvailabilityState {
  const refreshedLocal = refreshAvailabilityIfDue(local, nowEpochMs);
  const refreshedRemote = refreshAvailabilityIfDue(remote, nowEpochMs);

  if (refreshedRemote.revision > refreshedLocal.revision) {
    return refreshedRemote;
  }
  if (refreshedLocal.revision > refreshedRemote.revision) {
    return refreshedLocal;
  }

  // Tie-breaker for concurrent edits at the same revision:
  // Conservative merge prevents double-spending the same credit
  if (refreshedRemote.creditsRemaining < refreshedLocal.creditsRemaining) {
    return refreshedRemote;
  }
  if (refreshedLocal.creditsRemaining < refreshedRemote.creditsRemaining) {
    return refreshedLocal;
  }
  return refreshedRemote.lastUpdatedAt > refreshedLocal.lastUpdatedAt
    ? refreshedRemote
    : refreshedLocal;
}

/**
 * Deterministic Last-Write-Wins merge for two decoration lists using (revision, updatedAt, id).
 */
export function mergeDecorationLists(
  localList: Decoration[],
  remoteList: Decoration[],
  deletedIds: Set<string> = new Set(),
): Decoration[] {
  const map = new Map<string, Decoration>();

  for (const item of localList) {
    if (!deletedIds.has(item.id)) {
      map.set(item.id, item);
    }
  }

  for (const remote of remoteList) {
    if (deletedIds.has(remote.id)) continue;
    const existing = map.get(remote.id);
    if (!existing) {
      map.set(remote.id, remote);
      continue;
    }
    if (
      remote.revision > existing.revision ||
      (remote.revision === existing.revision && remote.updatedAt > existing.updatedAt) ||
      (remote.revision === existing.revision &&
        remote.updatedAt === existing.updatedAt &&
        remote.authorId > existing.authorId)
    ) {
      map.set(remote.id, remote);
    }
  }

  return Array.from(map.values()).sort((a, b) => a.createdAt - b.createdAt);
}

/**
 * Applies a single decoration history operation idempotently.
 */
export function applyDecorationOperation(
  currentList: Decoration[],
  entry: DecorationHistoryEntry,
  processedActionIds: Set<string>,
): { nextList: Decoration[]; applied: boolean } {
  if (processedActionIds.has(entry.actionId)) {
    return { nextList: currentList, applied: false };
  }

  let nextList = [...currentList];
  if (entry.type === 'add' && entry.after) {
    const idx = nextList.findIndex((d) => d.id === entry.after!.id);
    if (idx === -1) {
      nextList.push(entry.after);
    } else if (entry.after.revision >= nextList[idx].revision) {
      nextList[idx] = entry.after;
    }
  } else if (entry.type === 'update' && entry.after) {
    const idx = nextList.findIndex((d) => d.id === entry.after!.id);
    if (idx !== -1) {
      const existing = nextList[idx];
      if (
        entry.after.revision > existing.revision ||
        (entry.after.revision === existing.revision && entry.after.updatedAt >= existing.updatedAt)
      ) {
        nextList[idx] = entry.after;
      }
    } else {
      nextList.push(entry.after);
    }
  } else if (entry.type === 'delete') {
    nextList = nextList.filter((d) => d.id !== entry.decorationId);
  }

  return { nextList, applied: true };
}

export function reconcileTreeState(local: TreeState, remote: TreeState): TreeState {
  if (remote.revision > local.revision) return remote;
  if (local.revision > remote.revision) return local;
  return remote.updatedAt > local.updatedAt ? remote : local;
}
