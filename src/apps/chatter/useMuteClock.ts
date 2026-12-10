import { useEffect, useState } from 'react';
import type { Muted } from './store';

const MAX_TIMEOUT_MS = 2_147_483_647;

/** Repaint once at the next mute expiry, including after a frozen page resumes. */
export function useMuteClock(muted: Muted): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const next = Math.min(
      ...Object.values(muted).filter(
        (until): until is number => typeof until === 'number' && until > now,
      ),
    );
    const refresh = () => setNow(Date.now());
    const timeout = Number.isFinite(next)
      ? setTimeout(refresh, Math.min(MAX_TIMEOUT_MS, Math.max(0, next - Date.now())))
      : undefined;
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [muted, now]);
  return now;
}
