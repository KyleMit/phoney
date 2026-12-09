import { memo, useEffect, useState, type CSSProperties } from 'react';
import { Icon } from '@/shell/Icon';
import { useInterval } from '@/lib/timers';
import { fmtDuration } from '@/lib/time';
import { cellKey, isBlack, isWrong, posKey, type CwSession } from '../crossword';
import type { Puzzle, Word } from '../types';
import { Cell } from './CrosswordCell';
import anim from '../animations.module.css';
import styles from './Crossword.module.css';

/**
 * The grid. Works out each square's letter and highlight; the squares are
 * memoized, so only the ones that changed re-render.
 */
export function CrosswordGrid(p: {
  puzzle: Puzzle;
  s: CwSession;
  word: Word | undefined;
  solved: boolean;
  onTap(r: number, c: number): void;
}) {
  const { puzzle: pz, s } = p;
  const inWord = new Set(p.word?.cells.map(posKey));
  const style = {
    gridTemplateColumns: `repeat(${pz.n}, minmax(0, 1fr))`,
    '--num-fs': `${pz.n > 4 ? 15 : 17}px`,
    '--let-fs': `${pz.n > 4 ? 40 : 50}px`,
  } as CSSProperties;

  const cells = [];
  for (let r = 0; r < pz.n; r++) {
    for (let c = 0; c < pz.n; c++) {
      const key = cellKey(r, c);
      if (isBlack(pz, { r, c })) {
        cells.push(<Cell key={key} r={r} c={c} black onTap={p.onTap} />);
        continue;
      }
      const f = s.fill[key];
      const wrong = s.checked && isWrong(pz, s.fill, { r, c });
      cells.push(
        <Cell
          key={key}
          r={r}
          c={c}
          num={pz.nums[key]}
          ch={f?.ch ?? ''}
          tone={s.sel.r === r && s.sel.c === c ? 'sel' : inWord.has(key) ? 'word' : null}
          ink={wrong ? 'wrong' : f?.revealed ? 'revealed' : f?.pencil ? 'pencil' : null}
          fresh={s.fresh?.key === key ? s.fresh.n : 0}
          onTap={p.onTap}
        />,
      );
    }
  }

  return (
    <div className={styles.body}>
      <div
        className={p.solved ? `${styles.grid} ${anim.bump}` : styles.grid}
        style={style}
        data-testid="pz-grid"
      >
        {cells}
      </div>
    </div>
  );
}

/** The clue under the grid: arrows step through clues, tapping the text turns direction. */
export function ClueBar(p: { word: Word; onStep(d: 1 | -1): void; onFlip(): void }) {
  return (
    <div className={styles.clueBar}>
      <div className={styles.arrow} onClick={() => p.onStep(-1)} aria-label="Previous clue">
        <Icon name="chevron_left" size={30} />
      </div>
      <div className={styles.clue} onClick={p.onFlip} data-testid="pz-clue">
        <span className={styles.clueNum}>
          {p.word.num}
          {p.word.dir}
        </span>{' '}
        {p.word.clue}
      </div>
      <div className={styles.arrow} onClick={() => p.onStep(1)} aria-label="Next clue">
        <Icon name="chevron_right" size={30} />
      </div>
    </div>
  );
}

/**
 * The solve timer: counts seconds while `running` (on screen, not solved) and
 * reports each one, so only this text re-renders every second.
 */
export const Timer = memo(function Timer(p: {
  start: number;
  running: boolean;
  show: boolean;
  onTick(secs: number): void;
}) {
  const [secs, setSecs] = useState(p.start);
  useInterval(() => setSecs((x) => x + 1), p.running ? 1000 : null);
  const { onTick } = p;
  useEffect(() => onTick(secs), [secs, onTick]);
  return (
    <div className={styles.timer} data-testid="pz-timer">
      {p.show ? fmtDuration(secs) : ''}
    </div>
  );
});
