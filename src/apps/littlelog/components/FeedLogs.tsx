import { memo, useState } from 'react';
import { Icon } from '@/shell/Icon';
import { MILKS, OZ, SIDES } from '../data/logs';
import { fmtTimer, NO_NURSING, nursingMs, nursingOrigin } from '../timing';
import { useTimerNow } from '../hooks';
import { useSnd } from '../context';
import type { Nursing, Side } from '../types';
import styles from './Log.module.css';

/** Add nursing: an L and an R timer (one runs at a time) and Save. */
export const NursingLog = memo(function NursingLog(p: {
  session: Nursing | null;
  onSide(side: Side): void;
  onSave(): void;
}) {
  const n = p.session ?? NO_NURSING;
  return (
    <div className={styles.feedBody}>
      <div className={styles.sides}>
        {SIDES.map((s) => (
          <SideTimer key={s} session={n} side={s} onSide={p.onSide} />
        ))}
      </div>
      <div className={styles.save} onClick={p.onSave}>
        Save
      </div>
    </div>
  );
});

/** One side's button. Only the running side re-renders each second. */
const SideTimer = memo(function SideTimer(p: {
  session: Nursing;
  side: Side;
  onSide(side: Side): void;
}) {
  const on = p.session.run?.side === p.side;
  const now = useTimerNow(on ? nursingOrigin(p.session) : null);
  return (
    <div
      className={on ? `${styles.side} ${styles.sideOn}` : styles.side}
      onClick={() => p.onSide(p.side)}
      aria-label={`${p.side} side`}
    >
      <span className={styles.sideLabel}>{p.side}</span>
      <span className={styles.sideTime} data-testid={`ll-side-${p.side}`}>
        {fmtTimer(Math.floor(nursingMs(p.session, p.side, now) / 1000))}
      </span>
      <Icon name={on ? 'pause' : 'play_arrow'} size={28} fill />
    </div>
  );
});

/** Add bottle: an ounce stepper, the milk type and Save. */
export const BottleLog = memo(function BottleLog({ onSave }: { onSave(oz: number): void }) {
  const snd = useSnd();
  const [oz, setOz] = useState<number>(OZ.start);
  const [milk, setMilk] = useState(MILKS[0]);
  const step = (by: number) => {
    snd('tap');
    setOz((o) => Math.min(OZ.max, Math.max(OZ.min, o + by)));
  };
  const pickMilk = (m: string) => {
    snd('tap');
    setMilk(m);
  };
  return (
    <div className={styles.feedBody}>
      <div className={styles.bottle}>🍼</div>
      <div className={styles.stepper}>
        <div className={styles.ozBtn} onClick={() => step(-1)} aria-label="Less">
          <Icon name="remove" size={40} />
        </div>
        <div className={styles.oz} data-testid="ll-oz">
          {oz} oz
        </div>
        <div
          className={`${styles.ozBtn} ${styles.ozPlus}`}
          onClick={() => step(1)}
          aria-label="More"
        >
          <Icon name="add" size={40} />
        </div>
      </div>
      <div className={styles.milks}>
        {MILKS.map((m) => (
          <div
            key={m}
            className={m === milk ? `${styles.milk} ${styles.milkOn}` : styles.milk}
            onClick={() => pickMilk(m)}
          >
            {m}
          </div>
        ))}
      </div>
      <div className={styles.save} onClick={() => onSave(oz)}>
        Save
      </div>
    </div>
  );
});
