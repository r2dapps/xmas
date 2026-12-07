import { isValidTimezone } from './timezone';

export function formatMemoryDate(isoDate: string, tz?: string): string {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: tz && isValidTimezone(tz) ? tz : 'UTC',
  };
  return new Intl.DateTimeFormat(undefined, options).format(parsed);
}

export function formatTimestamp(epochMs: number, tz?: string): string {
  const safeTz = tz && isValidTimezone(tz) ? tz : undefined;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: safeTz,
  }).format(new Date(epochMs));
}

export function getTodayIsoDate(tz?: string): string {
  const safeTz = tz && isValidTimezone(tz) ? tz : undefined;
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: safeTz,
  }).format(new Date());
}
