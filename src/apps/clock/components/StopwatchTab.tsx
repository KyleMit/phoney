import { memo, useLayoutEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { useAppVisible, usePhone } from '@/shell/phone/context';
import {
  addLap,
  elapsed,
  fmtStopwatch,
  isIdle,
  isRunning,
  startStopwatch,
  stopStopwatch,
  stopwatchFontSize,
  IDLE_STOPWATCH,
} from '../stopwatch';
import type { Stopwatch } from '../types';
import styles from './StopwatchTab.module.css';

interface Props {
  /** Kept by the app, so it keeps running on other tabs and in the background. */
  sw: Stopwatch;
  setSw: Dispatch<SetStateAction<Stopwatch>>;
}

/** Stopwatch: big Start, then Lap / Stop, Reset / Resume, and the laps. */
export const StopwatchTab = memo(function StopwatchTab({ sw, setSw }: Props) {
  const phone = usePhone();
  const visible = useAppVisible();
  const running = isRunning(sw);
  const idle = isIdle(sw);
  const display = useRef<HTMLDivElement>(null);

  // The time is painted straight into the DOM, never through React state:
  // once whenever the stopwatch changes, then every frame while it runs on screen.
  useLayoutEffect(() => {
    const el = display.current;
    if (!el) return;
    let shown = '';
    const paint = () => {
      const ms = elapsed(sw, Date.now());
      const text = fmtStopwatch(ms);
      if (text === shown) return;
      shown = text;
      el.textContent = text;
      el.style.fontSize = `${stopwatchFontSize(ms)}px`;
    };
    paint();
    if (!running || !visible) return;
    let raf = requestAnimationFrame(function frame() {
      paint();
      raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [sw, running, visible]);

  const start = () => {
    const now = Date.now();
    phone.sound('pop');
    setSw((s) => startStopwatch(s, now));
  };

  /** Lap while running; Reset while stopped. */
  const left = () => {
    const now = Date.now();
    if (running) {
      phone.sound('tap');
      setSw((s) => addLap(s, now));
    } else {
      phone.sound('swipe');
      setSw(IDLE_STOPWATCH);
    }
  };

  /** Stop while running; Resume while stopped. */
  const right = () => {
    const now = Date.now();
    if (!running) return start();
    phone.sound('tap');
    setSw((s) => stopStopwatch(s, now));
  };

  return (
    <div className={styles.stopwatch}>
      <div ref={display} className={styles.display} data-testid="stopwatch-time" />
      <div style={{ height: idle ? 240 : 70 }} />
      {idle ? (
        <div className={styles.startBtn} onClick={start}>
          Start
        </div>
      ) : (
        <div className={styles.buttons}>
          <div className={styles.lapBtn} onClick={left}>
            {running ? 'Lap' : 'Reset'}
          </div>
          <div className={running ? `${styles.go} ${styles.stop}` : styles.go} onClick={right}>
            {running ? 'Stop' : 'Resume'}
          </div>
        </div>
      )}
      <div className={styles.laps} data-testid="stopwatch-laps">
        {sw.laps.map((l, i) => {
          const n = sw.laps.length - i;
          return (
            <div key={n} className={styles.lap}>
              <div className={styles.lapN}>Lap {n}</div>
              <div className={styles.lapTime}>{fmtStopwatch(l.lap)}</div>
              <div className={styles.lapTotal}>{fmtStopwatch(l.total)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
