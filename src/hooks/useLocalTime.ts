import { useEffect, useState } from 'react';
import { detectLocalTimezone } from '../utils/timezone';

export function useLocalTime(preferredTimezone?: string) {
  const [nowEpochMs, setNowEpochMs] = useState(() => Date.now());
  const detectedTimezone = detectLocalTimezone();
  const activeTimezone = preferredTimezone || detectedTimezone;

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowEpochMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return {
    nowEpochMs,
    detectedTimezone,
    activeTimezone,
  };
}
