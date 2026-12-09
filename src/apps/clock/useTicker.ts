import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { nextTickDelay } from './time';

/**
 * The wall-clock time (ms), re-read every `period` ms while `period` isn't
 * null. Pass null to stop ticking (while the app is hidden, or nothing is
 * counting). Ticks land just after each multiple of `period` counted from
 * `phase`, so a seconds display changes on time, and the value refreshes as
 * soon as ticking (re)starts. The setter lets a tap stamp the exact time it
 * acted on.
 */
export function useTicker(
  period: number | null,
  phase = 0,
): [number, Dispatch<SetStateAction<number>>] {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (period === null) return;
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      id = setTimeout(tick, nextTickDelay(t, period, phase));
    };
    id = setTimeout(tick, 0);
    return () => clearTimeout(id);
  }, [period, phase]);
  return [now, setNow];
}
