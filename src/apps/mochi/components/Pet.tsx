import { memo } from 'react';
import { useAppVisible } from '@/shell/phone/context';
import { fmtDuration } from '@/lib/time';
import { useSecondsLeft } from '../hooks';
import { cx } from '../cx';
import styles from './Pet.module.css';

interface Props {
  color: string;
  hat: string;
  /** Speech bubble text ('' for none). */
  say: string;
  /** End time of the running focus session, or null. */
  focusEnd: number | null;
  /** Bumped per tap: each one jumps. */
  jumps: number;
  onTap(): void;
}

/** Mochi: idle bob (CSS), jump on tap, speech bubble, and a book + countdown while focusing. */
export const Pet = memo(function Pet({ color, hat, say, focusEnd, jumps, onTap }: Props) {
  const focusing = focusEnd !== null;
  const body = { background: color };
  // Two identical keyframes, alternated, so every tap restarts the jump.
  const jump = jumps > 0 && (jumps % 2 ? styles.jump : styles.jump2);
  return (
    <div
      className={cx(styles.mochi, jump, focusing && styles.focusing)}
      onClick={onTap}
      aria-label="Mochi"
    >
      {say && (
        <div className={styles.say} data-testid="mochi-say">
          {say}
        </div>
      )}
      {focusing && <FocusTimer end={focusEnd} />}
      <div className={cx(styles.foot, styles.footL)} style={body} />
      <div className={cx(styles.foot, styles.footR)} style={body} />
      <div className={styles.bob}>
        <div className={cx(styles.arm, styles.armL)} style={body} />
        <div className={cx(styles.arm, styles.armR)} style={body} />
        <div className={styles.body} style={body}>
          <div className={cx(styles.eye, styles.eyeL)} />
          <div className={cx(styles.eye, styles.eyeR)} />
          <div className={cx(styles.cheek, styles.cheekL)} />
          <div className={cx(styles.cheek, styles.cheekR)} />
          <div className={styles.mouth} />
        </div>
        {hat && <div className={styles.hat}>{hat}</div>}
      </div>
      {focusing && <div className={styles.book}>📖</div>}
    </div>
  );
});

/** The countdown bubble. Only this re-renders each second, and only while the app is on screen. */
const FocusTimer = memo(function FocusTimer({ end }: { end: number }) {
  const visible = useAppVisible();
  const left = useSecondsLeft(end, visible);
  return (
    <div className={styles.timer} data-testid="mochi-timer">
      {fmtDuration(left)}
    </div>
  );
});
