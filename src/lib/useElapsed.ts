import { useState } from 'react';
import { useInterval } from './timers';

/** Seconds since `t0` (0 while `t0` is 0, e.g. a call still ringing), ticking once a second. */
export function useElapsed(t0: number): number {
  const [now, setNow] = useState(() => Date.now());
  useInterval(() => setNow(Date.now()), t0 ? 1000 : null);
  return t0 ? Math.max(0, Math.floor((now - t0) / 1000)) : 0;
}
