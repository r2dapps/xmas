import { useEffect, useMemo, useRef } from 'react';
import { AvailabilityState } from '../types/christmas';
import {
  computeRemainingAvailability,
  createMonotonicAnchor,
  detectClockDiscrepancy,
  getMonotonicEstimatedEpoch,
} from '../services/timeService';

export function useDecorationTimer(params: {
  availability: AvailabilityState;
  displayTimezone: string;
  nowEpochMs: number;
  peerClockDeltaMs: number | null;
  onAutoRefresh?: (refreshed: AvailabilityState) => void;
}) {
  const anchorRef = useRef(createMonotonicAnchor());

  const computed = useMemo(
    () =>
      computeRemainingAvailability(
        params.availability,
        params.displayTimezone,
        params.nowEpochMs,
      ),
    [params.availability, params.displayTimezone, params.nowEpochMs],
  );

  useEffect(() => {
    if (
      computed.refreshed.revision !== params.availability.revision ||
      computed.refreshed.creditsRemaining !== params.availability.creditsRemaining
    ) {
      params.onAutoRefresh?.(computed.refreshed);
    }
  }, [computed.refreshed, params.availability.revision, params.availability.creditsRemaining, params.onAutoRefresh]);

  const monotonicCheck = getMonotonicEstimatedEpoch(anchorRef.current);
  const peerDiscrepancy = detectClockDiscrepancy(params.peerClockDeltaMs);

  return {
    creditsRemaining: computed.refreshed.creditsRemaining,
    maxCredits: computed.refreshed.maxCredits,
    intervalHours: computed.refreshed.intervalHours,
    countdownText: computed.countdownText,
    nextRefreshFormatted: computed.nextRefreshFormatted,
    resolvedTimezone: computed.resolvedTimezone,
    hasClockWarning: monotonicCheck.systemJumpDetected || peerDiscrepancy.hasDiscrepancy,
    clockWarningMessage: monotonicCheck.systemJumpDetected
      ? 'System clock jumped significantly. Shared countdown timing may be affected.'
      : peerDiscrepancy.hasDiscrepancy
        ? `Device clocks differ by ~${peerDiscrepancy.deltaMinutes} min. Shared timers use each device's clock.`
        : null,
  };
}
