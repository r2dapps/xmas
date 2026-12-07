import { AvailabilityState } from '../types/christmas';
import {
  clampIntervalHours,
  refreshAvailabilityIfDue,
} from '../utils/conflictResolution';
import {
  detectClockDiscrepancy,
  detectLocalTimezone,
  formatCountdown,
  formatInstantInTimezone,
} from '../utils/timezone';

export interface MonotonicTimerAnchor {
  anchorEpochMs: number;
  anchorPerfMs: number;
}

export function createMonotonicAnchor(nowEpochMs = Date.now()): MonotonicTimerAnchor {
  return {
    anchorEpochMs: nowEpochMs,
    anchorPerfMs: typeof performance !== 'undefined' ? performance.now() : 0,
  };
}

/**
 * Estimates current universal epoch using a monotonic clock delta when available,
 * and detects large backwards/forwards OS clock jumps.
 */
export function getMonotonicEstimatedEpoch(anchor: MonotonicTimerAnchor): {
  estimatedEpochMs: number;
  systemJumpDetected: boolean;
} {
  const perfNow = typeof performance !== 'undefined' ? performance.now() : 0;
  const elapsedPerf = Math.max(0, perfNow - anchor.anchorPerfMs);
  const monotonicEstimate = anchor.anchorEpochMs + elapsedPerf;
  const systemNow = Date.now();
  const jumpDelta = Math.abs(systemNow - monotonicEstimate);
  return {
    estimatedEpochMs: systemNow,
    systemJumpDetected: jumpDelta > 120_000, // > 2 minutes clock jump while running
  };
}

export function computeRemainingAvailability(
  availability: AvailabilityState,
  displayTimezone: string,
  nowEpochMs = Date.now(),
): {
  refreshed: AvailabilityState;
  remainingMs: number;
  countdownText: string;
  nextRefreshFormatted: string;
  resolvedTimezone: string;
} {
  const refreshed = refreshAvailabilityIfDue(availability, nowEpochMs);
  const remainingMs = Math.max(0, refreshed.nextRefreshAt - nowEpochMs);
  const tz = displayTimezone || detectLocalTimezone();

  return {
    refreshed,
    remainingMs,
    countdownText: formatCountdown(remainingMs),
    nextRefreshFormatted: formatInstantInTimezone(refreshed.nextRefreshAt, tz),
    resolvedTimezone: tz,
  };
}

export function updateAvailabilityInterval(
  current: AvailabilityState,
  newIntervalHours: number,
  nowEpochMs = Date.now(),
): AvailabilityState {
  const safeHours = clampIntervalHours(newIntervalHours);
  const refreshed = refreshAvailabilityIfDue(current, nowEpochMs);
  const newRefreshAt =
    refreshed.creditsRemaining < refreshed.maxCredits
      ? Math.min(refreshed.nextRefreshAt, nowEpochMs + safeHours * 3600 * 1000)
      : nowEpochMs + safeHours * 3600 * 1000;

  return {
    ...refreshed,
    intervalHours: safeHours,
    nextRefreshAt: newRefreshAt,
    lastUpdatedAt: nowEpochMs,
    revision: refreshed.revision + 1,
  };
}

export { detectClockDiscrepancy };
