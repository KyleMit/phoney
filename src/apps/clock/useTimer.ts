import { useEffect, useMemo, useRef, useState } from 'react';
import type { PhoneServices } from '@/shell/phone/types';
import { TIMER_DONE_NOTE, TIMER_RING } from './data/timers';
import { addMinute, finishTimer, restartTimer, startTimer, togglePause } from './timer';
import type { Timer } from './types';

export interface TimerActions {
  start(secs: number, now: number): void;
  /** Pause / resume. */
  toggle(now: number): void;
  addMinute(now: number): void;
  restart(now: number): void;
  /** Delete the timer (or stop a finished one), silencing its alarm. */
  dismiss(): void;
}

/**
 * The finished-timer alarm: a beep and buzz now, then every 1.4 s for 30 s
 * or until stopped. Keeps going while Clock is in the background.
 */
function useAlarmRing(phone: PhoneServices) {
  const ids = useRef<{
    every?: ReturnType<typeof setInterval>;
    end?: ReturnType<typeof setTimeout>;
  }>({});
  const ring = useMemo(() => {
    const stop = () => {
      clearInterval(ids.current.every);
      clearTimeout(ids.current.end);
      ids.current = {};
    };
    const start = () => {
      stop();
      phone.sound('alarm');
      phone.vibrate([...TIMER_RING.firstVibe]);
      ids.current = {
        every: setInterval(() => {
          phone.sound('alarm');
          phone.vibrate(TIMER_RING.vibe);
        }, TIMER_RING.every),
        end: setTimeout(stop, TIMER_RING.forMs),
      };
    };
    return { start, stop };
  }, [phone]);
  useEffect(() => ring.stop, [ring]);
  return ring;
}

/**
 * The countdown timer. It lives at the app root so it keeps running on every
 * tab and while Clock is hidden: its finish is scheduled against the end
 * time, then rings and (if Clock isn't in front) posts a notification that
 * opens the Timers tab.
 */
export function useTimer(phone: PhoneServices): [Timer | null, TimerActions] {
  const [timer, setTimer] = useState<Timer | null>(null);
  const ring = useAlarmRing(phone);

  useEffect(() => {
    if (timer?.state !== 'running') return;
    let id: ReturnType<typeof setTimeout>;
    const check = () => {
      // Timers can fire a little early or very late (background throttling): go by the clock.
      const left = timer.end - Date.now();
      if (left > 0) {
        id = setTimeout(check, left);
        return;
      }
      setTimer((t) => (t === timer ? finishTimer(t) : t));
      ring.start();
      if (!phone.isActive('clock')) {
        phone.notify({ app: 'clock', ...TIMER_DONE_NOTE, intent: { tab: 'timers' } });
      }
    };
    id = setTimeout(check, Math.max(0, timer.end - Date.now()));
    return () => clearTimeout(id);
  }, [timer, phone, ring]);

  const actions = useMemo<TimerActions>(
    () => ({
      start: (secs, now) => setTimer(startTimer(secs * 1000, now)),
      toggle: (now) => setTimer((t) => t && togglePause(t, now)),
      addMinute: (now) => {
        ring.stop();
        setTimer((t) => t && addMinute(t, now));
      },
      restart: (now) => {
        ring.stop();
        setTimer((t) => t && restartTimer(t, now));
      },
      dismiss: () => {
        ring.stop();
        setTimer(null);
      },
    }),
    [ring],
  );

  return [timer, actions];
}
