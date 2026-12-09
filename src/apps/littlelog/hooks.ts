import { useCallback, useEffect, useState } from 'react';
import { useAppVisible } from '@/shell/phone/context';
import { useTimeouts } from '@/lib/timers';
import { BURST_MS } from './fx';

/**
 * Wall-clock "now" for a running timer's face. Re-renders on each whole second
 * counted from `origin` (when the face last read 0), and only while the app is
 * on screen; `origin` null means stopped. Timers are computed from start times,
 * so the face is right again the moment the app is back on screen.
 */
export function useTimerNow(origin: number | null): number {
  const visible = useAppVisible();
  const [now, setNow] = useState(Date.now);
  const ticking = visible && origin !== null;
  useEffect(() => {
    if (!ticking || origin === null) return;
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      const into = (((t - origin) % 1000) + 1000) % 1000;
      id = setTimeout(tick, 1000 - into + 5);
    };
    // Catch up straight away: the face may have been hidden for a while.
    id = setTimeout(tick, 0);
    return () => clearTimeout(id);
  }, [ticking, origin]);
  return now;
}

export interface BurstState {
  /** New per burst, so a quick second tap replays the animation. */
  id: number;
  e: string;
}

/** An emoji burst that clears itself after its animation; `fire` (re)starts it. */
export function useBurst() {
  const [burst, setBurst] = useState<BurstState | null>(null);
  const timeouts = useTimeouts();
  const fire = useCallback(
    (e: string) => {
      setBurst((b) => ({ id: (b?.id ?? 0) + 1, e }));
      timeouts.clearAll();
      timeouts.set(() => setBurst(null), BURST_MS);
    },
    [timeouts],
  );
  return [burst, fire] as const;
}
