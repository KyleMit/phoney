import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useTimeouts } from '@/lib/timers';
import { fitScale } from './room';
import { msToNextSecond, secondsLeft } from './game';
import type { Burst } from './types';

type TimeoutId = ReturnType<typeof setTimeout>;

/** Mochi's speech bubble: `talk(text)` shows it for 2.2s (a new line restarts the clock). */
export function useTalk(ms = 2200): [say: string, talk: (text: string) => void] {
  const [say, setSay] = useState('');
  const timeouts = useTimeouts();
  const timer = useRef<TimeoutId | undefined>(undefined);
  const talk = useCallback(
    (text: string) => {
      timeouts.clear(timer.current);
      setSay(text);
      timer.current = timeouts.set(() => setSay(''), ms);
    },
    [timeouts, ms],
  );
  return [say, talk];
}

/** A short-lived batch of effects (sparkles, rain): `fire()` starts a new one, gone after `ms`. */
export function useBurst<T>(make: () => T[], ms: number): [Burst<T> | null, () => void] {
  const [burst, setBurst] = useState<Burst<T> | null>(null);
  const timeouts = useTimeouts();
  const timer = useRef<TimeoutId | undefined>(undefined);
  const seq = useRef(0);
  const fire = useCallback(() => {
    timeouts.clear(timer.current);
    seq.current += 1;
    setBurst({ id: seq.current, items: make() });
    timer.current = timeouts.set(() => setBurst(null), ms);
  }, [timeouts, make, ms]);
  return [burst, fire];
}

/**
 * Calls `onDone` once the wall clock reaches `end` (null: nothing running).
 * It is one timeout, not a tick, so it also finishes while the app is in the
 * background. Timers can come back late after the screen was off, so it
 * re-checks the clock whenever the page becomes visible again.
 */
export function useFocusTimer(end: number | null, onDone: () => void): void {
  const latest = useRef(onDone);
  useEffect(() => {
    latest.current = onDone;
  });
  useEffect(() => {
    if (end === null) return;
    let done = false;
    let id: TimeoutId | undefined;
    const check = () => {
      clearTimeout(id);
      if (done) return;
      const left = end - Date.now();
      if (left > 0) {
        id = setTimeout(check, left);
        return;
      }
      done = true;
      latest.current();
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    id = setTimeout(check, Math.max(0, end - Date.now()));
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      done = true;
      clearTimeout(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [end]);
}

/**
 * Seconds left until `end`, re-rendering once per displayed second, in step
 * with the end time. Pass `running = false` (app hidden) to stop ticking;
 * it catches up as soon as it runs again.
 */
export function useSecondsLeft(end: number, running: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    let id: TimeoutId;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t < end) id = setTimeout(tick, msToNextSecond(end, t));
    };
    id = setTimeout(tick, 0);
    return () => clearTimeout(id);
  }, [end, running]);
  return secondsLeft(end, now);
}

/**
 * Scales `room` to fit `area` (the prototype's fit()). Measures layout size,
 * so the shell's zoom and desktop-frame transforms don't skew it, and writes
 * the transform straight to the element: resizing never re-renders React.
 */
export function useFitRoom(
  area: RefObject<HTMLElement | null>,
  room: RefObject<HTMLElement | null>,
): void {
  useLayoutEffect(() => {
    const a = area.current;
    const r = room.current;
    if (!a || !r || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      r.style.transform = `scale(${fitScale(a.clientWidth, a.clientHeight).toFixed(3)})`;
    });
    ro.observe(a);
    return () => ro.disconnect();
  }, [area, room]);
}
