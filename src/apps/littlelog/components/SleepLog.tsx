import { memo } from 'react';
import { Icon } from '@/shell/Icon';
import { fmtHM, fmtTimer, secsSince } from '../timing';
import { useTimerNow } from '../hooks';
import type { ManualTimes, TimeEnd } from '../types';
import styles from './Log.module.css';

interface Props {
  /** The running sleep timer's start, or null. */
  t0: number | null;
  manual: ManualTimes;
  onPick(which: TimeEnd): void;
  onToggle(): void;
  onSaveManual(): void;
}

/** Add sleep: start/end time rows, the START/STOP ring and "Save sleep". */
export const SleepLog = memo(function SleepLog(p: Props) {
  const canSave = p.manual.start !== null && p.manual.end !== null && p.t0 === null;
  return (
    <>
      <TimeRow label="Start Time" value={fmtHM(p.manual.start)} onClick={() => p.onPick('start')} />
      <TimeRow label="End Time" value={fmtHM(p.manual.end)} onClick={() => p.onPick('end')} />
      <div className={styles.sleepBody}>
        <SleepRing t0={p.t0} onToggle={p.onToggle} />
        {canSave && (
          <div className={styles.saveSleep} onClick={p.onSaveManual}>
            Save sleep
          </div>
        )}
      </div>
    </>
  );
});

function TimeRow(p: { label: string; value: string; onClick(): void }) {
  return (
    <div className={styles.timeRow} onClick={p.onClick}>
      <div className={styles.timeLabel}>{p.label}</div>
      <div className={styles.timeValue}>{p.value}</div>
    </div>
  );
}

/** The big ring. Only this re-renders each second while the timer runs. */
function SleepRing({ t0, onToggle }: { t0: number | null; onToggle(): void }) {
  const now = useTimerNow(t0);
  const on = t0 !== null;
  return (
    <div
      className={on ? `${styles.ringBtn} ${styles.ringOn}` : styles.ringBtn}
      onClick={onToggle}
      aria-label={on ? 'Stop sleep' : 'Start sleep'}
    >
      <div className={styles.ring} />
      <div className={styles.ringFace}>
        <Icon name={on ? 'pause' : 'play_arrow'} size={54} fill />
        <span className={styles.ringLabel}>{on ? 'STOP' : 'START'}</span>
        {t0 !== null && (
          <span className={styles.ringTime} data-testid="ll-sleep-time">
            {fmtTimer(secsSince(t0, now))}
          </span>
        )}
      </div>
    </div>
  );
}
