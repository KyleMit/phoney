import { memo } from 'react';
import { useAppVisible, usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import type { SoundName } from '@/shell/phone/types';
import { fmtRemain, progressPct, remainingMs } from '../timer';
import { useTicker } from '../useTicker';
import type { TimerActions } from '../useTimer';
import type { Timer } from '../types';
import styles from './TimerRun.module.css';

interface Props {
  timer: Timer;
  actions: TimerActions;
}

/** A running, paused or finished timer: countdown ring, +1:00, delete / pause / restart. */
export const TimerRun = memo(function TimerRun({ timer: t, actions }: Props) {
  const phone = usePhone();
  const visible = useAppVisible();
  const running = t.state === 'running';
  const done = t.state === 'done';
  // Re-read the clock 4× a second while counting down on screen, in step with the end time.
  const [now, setNow] = useTicker(running && visible ? 250 : null, running ? t.end : 0);
  const pct = progressPct(t, now).toFixed(2);
  const color = done ? '#f2b8b5' : '#a8c7fa';

  /** A button that acts on the time it was tapped. */
  const act = (sound: SoundName, fn: (now: number) => void) => () => {
    const at = Date.now();
    phone.sound(sound);
    setNow(at);
    fn(at);
  };
  const dismiss = (sound: SoundName) => () => {
    phone.sound(sound);
    actions.dismiss();
  };

  return (
    <div className={styles.run}>
      <div
        className={done ? `${styles.ring} ${styles.flash}` : styles.ring}
        style={{ background: `conic-gradient(${color} 0 ${pct}%, #2f3035 ${pct}% 100%)` }}
      >
        <div className={styles.inner}>
          <div className={styles.label}>{done ? '⏰' : running ? 'Timer' : 'Paused'}</div>
          <div
            className={done ? `${styles.remain} ${styles.remainDone}` : styles.remain}
            data-testid="timer-remain"
          >
            {done ? 'Time’s up!' : fmtRemain(remainingMs(t, now))}
          </div>
          <div className={styles.addMin} onClick={act('pop', actions.addMinute)}>
            +1:00
          </div>
        </div>
      </div>
      <div className={styles.controls}>
        <div className={styles.side} onClick={dismiss('swipe')} aria-label="Delete timer">
          <Icon name="delete" size={28} />
        </div>
        <div
          className={done ? `${styles.play} ${styles.playDone}` : styles.play}
          onClick={done ? dismiss('tap') : act('tap', actions.toggle)}
          aria-label={done ? 'Stop' : running ? 'Pause' : 'Resume'}
        >
          <Icon name={done ? 'stop' : running ? 'pause' : 'play_arrow'} size={44} fill />
        </div>
        <div className={styles.side} onClick={act('pop', actions.restart)} aria-label="Restart">
          <Icon name="replay" size={28} />
        </div>
      </div>
    </div>
  );
});
