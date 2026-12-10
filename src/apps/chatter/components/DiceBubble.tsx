import { useEffect, useState } from 'react';
import { useAppVisible, usePhone } from '@/shell/phone/context';
import type { DieValue } from '../model';
import { rollDie } from '../effects';
import styles from './DiceBubble.module.css';

const pips: Record<DieValue, readonly number[]> = {
  1: [5],
  2: [1, 9],
  3: [1, 5, 9],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9],
};

const bounces = [340, 570, 780];

export function DiceBubble({ value, fresh }: { value: DieValue; fresh: boolean }) {
  const phone = usePhone();
  const visible = useAppVisible();
  const [motion] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [finished, setFinished] = useState(!fresh || !motion);
  const [face, setFace] = useState(value);
  const rolling = fresh && !finished && motion;

  useEffect(() => {
    if (!rolling || !visible) return;
    const spinner = setInterval(() => setFace(rollDie()), 95);
    const ticks = bounces.map((at) => setTimeout(() => phone.sound('tap'), at));
    const complete = setTimeout(() => setFinished(true), 960);
    return () => {
      clearInterval(spinner);
      ticks.forEach(clearTimeout);
      clearTimeout(complete);
    };
  }, [phone, rolling, visible]);

  return (
    <div className={styles.dice} aria-label={rolling ? 'Rolling dice' : `Rolled a ${value}`}>
      <div
        className={rolling ? `${styles.face} ${styles.rolling}` : styles.face}
        aria-hidden="true"
      >
        {pips[rolling ? face : value].map((slot) => (
          <span
            key={slot}
            className={styles.pip}
            style={{ gridArea: `${Math.ceil(slot / 3)} / ${((slot - 1) % 3) + 1}` }}
          />
        ))}
      </div>
      {!rolling && <span className={fresh && motion ? styles.caption : ''}>Rolled a {value}</span>}
    </div>
  );
}
