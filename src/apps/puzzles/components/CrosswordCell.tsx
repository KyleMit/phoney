import { memo } from 'react';
import anim from '../animations.module.css';
import styles from './Crossword.module.css';

/** Square background: selected (yellow), in the current word (blue), or plain. */
export type Tone = 'sel' | 'word' | null;
/** Letter colour: pencil (grey), revealed (blue), wrong after a check (red, struck through). */
export type Ink = 'pencil' | 'revealed' | 'wrong' | null;

export interface CellProps {
  r: number;
  c: number;
  black?: boolean;
  num?: number;
  ch?: string;
  tone?: Tone;
  ink?: Ink;
  /** Non-zero while this is the square just filled; a new value replays the pop. */
  fresh?: number;
  onTap(r: number, c: number): void;
}

/**
 * One grid square. Memoized with only primitive props, so typing a letter
 * re-renders just the squares whose letter or highlight changed.
 */
export const Cell = memo(function Cell({
  r,
  c,
  black,
  num,
  ch,
  tone,
  ink,
  fresh = 0,
  onTap,
}: CellProps) {
  if (black) return <div className={`${styles.cell} ${styles.black}`} />;
  let cls = styles.cell;
  if (tone) cls += ` ${styles[tone]}`;
  let letter = styles.letter;
  if (ink) letter += ` ${styles[ink]}`;
  if (fresh) letter += ` ${anim.popLetter}`;
  return (
    <div className={cls} onClick={() => onTap(r, c)} data-testid={`pz-cell-${r}-${c}`}>
      {num !== undefined && <span className={styles.num}>{num}</span>}
      {/* Re-keyed per fill so the pop replays even in the same square. */}
      <span key={fresh} className={letter}>
        {ch}
      </span>
      {ink === 'wrong' && <div className={styles.strike} />}
    </div>
  );
});
