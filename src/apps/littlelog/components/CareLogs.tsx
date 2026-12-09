import { memo, useCallback, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { DIAPERS, MILESTONES } from '../data/logs';
import { BUBBLES } from '../fx';
import { milestonesDone } from '../log';
import { fmtTimer, secsSince } from '../timing';
import { useBurst, useTimerNow } from '../hooks';
import { useSnd } from '../context';
import type { DiaperOption, Milestone } from '../types';
import { Burst } from './common';
import styles from './Log.module.css';

/** Add diaper: Pee / Poo / Both (each bursts its emoji) and Save. */
export const DiaperLog = memo(function DiaperLog({
  onSave,
}: {
  onSave(d: DiaperOption | null): void;
}) {
  const phone = usePhone();
  const snd = useSnd();
  const [pick, setPick] = useState<DiaperOption | null>(null);
  const [burst, fire] = useBurst();
  const choose = (d: DiaperOption) => {
    snd('pop');
    phone.vibrate(15);
    setPick(d);
    fire(d.burst);
  };
  return (
    <>
      <div className={styles.diaperBody}>
        {DIAPERS.map((d) => (
          <div
            key={d.type}
            className={d === pick ? `${styles.diaper} ${styles.diaperOn}` : styles.diaper}
            onClick={() => choose(d)}
          >
            <span className={styles.diaperEmoji}>{d.e}</span>
            <span className={styles.diaperLabel}>{d.type}</span>
          </div>
        ))}
        <div className={styles.saveDiaper} onClick={() => onSave(pick)}>
          Save
        </div>
      </div>
      <Burst burst={burst} />
    </>
  );
});

/** Milestones: tap a star to mark one reached (with a ⭐ burst) or not. */
export const MilestonesLog = memo(function MilestonesLog({
  done,
  onToggle,
}: {
  done: readonly string[];
  onToggle(id: string, wasOn: boolean): void;
}) {
  const [burst, fire] = useBurst();
  const tap = useCallback(
    (m: Milestone, on: boolean) => {
      if (!on) fire('⭐');
      onToggle(m.id, on);
    },
    [fire, onToggle],
  );
  return (
    <>
      <div className={styles.msProgress}>
        {milestonesDone(done)} of {MILESTONES.length} milestones
      </div>
      {MILESTONES.map((m) => (
        <MilestoneRow key={m.id} m={m} on={done.includes(m.id)} onTap={tap} />
      ))}
      <Burst burst={burst} />
    </>
  );
});

const MilestoneRow = memo(function MilestoneRow(p: {
  m: Milestone;
  on: boolean;
  onTap(m: Milestone, on: boolean): void;
}) {
  return (
    <div
      className={p.on ? `${styles.ms} ${styles.msOn}` : styles.ms}
      onClick={() => p.onTap(p.m, p.on)}
    >
      <span className={styles.msEmoji}>{p.m.e}</span>
      <div className={styles.msLabel}>{p.m.label}</div>
      <Icon name="star" size={32} fill={p.on} className={styles.msStar} />
    </div>
  );
});

/** Add bath: a bath timer with bubbles rising while it runs. */
export const BathLog = memo(function BathLog(p: { t0: number | null; onToggle(): void }) {
  return (
    <>
      <div className={styles.bathBody}>
        <div className={styles.tub}>🛁</div>
        {p.t0 !== null && <BathTime t0={p.t0} />}
        <div className={styles.bathBtn} onClick={p.onToggle}>
          {p.t0 !== null ? 'All done!' : 'Start bath'}
        </div>
      </div>
      {p.t0 !== null &&
        BUBBLES.map((b, i) => (
          <div
            key={i}
            className={styles.bubble}
            style={{
              left: `${b.x}%`,
              fontSize: b.size,
              animationDuration: `${b.dur}s`,
              animationDelay: `${b.delay}s`,
            }}
          >
            🫧
          </div>
        ))}
    </>
  );
});

/** The bath's running time; the only part that re-renders each second. */
function BathTime({ t0 }: { t0: number }) {
  const now = useTimerNow(t0);
  return (
    <div className={styles.bathTime} data-testid="ll-bath-time">
      {fmtTimer(secsSince(t0, now))}
    </div>
  );
}
