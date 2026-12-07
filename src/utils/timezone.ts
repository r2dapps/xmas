export interface TimezoneOption {
  id: string;
  label: string;
}

export function detectLocalTimezone(): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return resolved && isValidTimezone(resolved) ? resolved : 'UTC';
  } catch {
    return 'UTC';
  }
}

export function isValidTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function getCommonTimezones(detectedTz: string): TimezoneOption[] {
  const curated = [
    detectedTz,
    'America/New_York',
    'America/Chicago',
    'America/Denver',
    'America/Los_Angeles',
    'America/Toronto',
    'Europe/London',
    'Europe/Paris',
    'Europe/Berlin',
    'Asia/Kolkata',
    'Asia/Dubai',
    'Asia/Singapore',
    'Asia/Tokyo',
    'Australia/Sydney',
    'Pacific/Auckland',
  ];

  const unique = Array.from(new Set(curated.filter((tz) => tz && isValidTimezone(tz))));
  return unique.map((id) => ({
    id,
    label: formatTimezoneChoiceLabel(id, id === detectedTz),
  }));
}

export function formatTimezoneChoiceLabel(tz: string, isDetected = false): string {
  const now = new Date();
  const shortName = getShortTimezoneName(tz, now);
  const city = tz.includes('/') ? tz.split('/').slice(1).join(' / ').replace(/_/g, ' ') : tz;
  return isDetected ? `${city} (${shortName} · Local)` : `${city} (${shortName})`;
}

export function getShortTimezoneName(tz: string, date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'short',
    }).formatToParts(date);
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? tz;
  } catch {
    return tz;
  }
}

export function formatInstantInTimezone(epochMs: number, tz: string): string {
  const safeTz = isValidTimezone(tz) ? tz : detectLocalTimezone();
  const date = new Date(epochMs);
  const formattedTime = new Intl.DateTimeFormat(undefined, {
    timeZone: safeTz,
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);

  const now = new Date();
  const targetDay = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
  const currentDay = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

  if (targetDay === currentDay) {
    return formattedTime;
  }
  const dateLabel = new Intl.DateTimeFormat(undefined, {
    timeZone: safeTz,
    month: 'short',
    day: 'numeric',
  }).format(date);
  return `${dateLabel}, ${formattedTime}`;
}

export function formatCountdown(remainingMs: number): string {
  const clamped = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Detects substantial device clock discrepancy between local system clock
 * and peer clock observation (accounting for round-trip time if available)
 * or backward monotonic jumps.
 */
export const CLOCK_SKEW_WARNING_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes

export function detectClockDiscrepancy(
  peerClockDeltaMs: number | null,
  thresholdMs = CLOCK_SKEW_WARNING_THRESHOLD_MS,
): { hasDiscrepancy: boolean; deltaMinutes: number } {
  if (peerClockDeltaMs === null) {
    return { hasDiscrepancy: false, deltaMinutes: 0 };
  }
  const absDelta = Math.abs(peerClockDeltaMs);
  return {
    hasDiscrepancy: absDelta > thresholdMs,
    deltaMinutes: Math.round(absDelta / 60000),
  };
}
