import { memo, useRef, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { useTimeouts } from '@/lib/timers';
import { burst } from '../confetti';
import { CONFETTI_COUNT } from '../data/confetti';
import { MATCH_SET, PAIRS } from '../data/match';
import { useOverlayBack, useStableCallback } from '../hooks';
import { allMatched, deal, flip, openPairMatches, settle, type MatchState } from '../match';
import type { ConfettiPiece } from '../types';
import { WinOverlay } from './WinOverlay';
import anim from '../animations.module.css';
import styles from './MatchUp.module.css';

interface Props {
  sb: number;
  onExit(): void;
  onSolved(): void;
}

/** How long a flipped pair stays up before it's settled. */
const MATCH_MS = 450;
const MISS_MS = 900;
/** Pause between the last match and the celebration. */
const WIN_MS = 500;

/** Match Up: flip two cards at a time and find all the pairs. A fresh deal on every open. */
export const MatchUp = memo(function MatchUp({ sb, onExit, onSolved }: Props) {
  const phone = usePhone();
  const timeouts = useTimeouts();
  const [m, setM] = useState<MatchState>(() => deal(MATCH_SET, PAIRS));
  const mRef = useRef(m);
  const [win, setWin] = useState<{ moves: number; confetti: ConfettiPiece[] } | null>(null);

  const update = (next: MatchState) => {
    mRef.current = next;
    setM(next);
  };

  const redeal = () => {
    phone.sound('whoosh');
    timeouts.clearAll();
    update(deal(MATCH_SET, PAIRS));
  };

  const flipCard = useStableCallback((i: number) => {
    const next = flip(mRef.current, i);
    if (!next) return;
    phone.sound('tap');
    phone.vibrate(8);
    update(next);
    if (next.open.length < 2) return;
    const same = openPairMatches(next);
    timeouts.set(
      () => {
        const after = settle(mRef.current);
        phone.sound(same ? 'coin' : 'nav');
        update(after);
        if (!allMatched(after)) return;
        timeouts.set(() => {
          phone.sound('success');
          onSolved();
          setWin({ moves: after.moves, confetti: burst(CONFETTI_COUNT) });
        }, WIN_MS);
      },
      same ? MATCH_MS : MISS_MS,
    );
  });

  useOverlayBack(() => {
    if (!win) return false;
    setWin(null);
    return true;
  });

  const back = () => {
    phone.sound('nav');
    onExit();
  };

  return (
    <>
      <div className={styles.head} style={{ paddingTop: sb }}>
        <div className={styles.bar}>
          <div className={styles.btn} onClick={back} aria-label="Back">
            <Icon name="arrow_back" size={28} />
          </div>
          <div className={styles.title}>Match Up</div>
          <div className={styles.moves} data-testid="pz-moves">
            Moves: {m.moves}
          </div>
          <div className={styles.btn} onClick={redeal} aria-label="New game">
            <Icon name="refresh" size={28} />
          </div>
        </div>
      </div>
      <div className={styles.body}>
        <div className={styles.grid}>
          {m.cards.map((c, i) => (
            <MatchCard
              key={c.id}
              i={i}
              e={c.e}
              up={c.up || c.done}
              done={c.done}
              bump={c.done && m.bump === c.e}
              onFlip={flipCard}
            />
          ))}
        </div>
      </div>
      {win && (
        <WinOverlay
          card={{
            e: '🏆',
            title: 'All matched!',
            sub: `You did it in ${win.moves} moves.`,
            primary: 'Play again',
            secondary: 'Back to puzzles',
          }}
          confetti={win.confetti}
          onPrimary={() => {
            setWin(null);
            redeal();
          }}
          onSecondary={() => {
            setWin(null);
            onExit();
          }}
        />
      )}
    </>
  );
});

const MatchCard = memo(function MatchCard(p: {
  i: number;
  e: string;
  up: boolean;
  done: boolean;
  bump: boolean;
  onFlip(i: number): void;
}) {
  let face = styles.face;
  if (p.done) face += ` ${styles.done}`;
  if (p.bump) face += ` ${anim.bump}`;
  return (
    <div
      className={styles.card}
      onClick={() => p.onFlip(p.i)}
      data-testid="pz-card"
      data-emoji={p.e}
      data-state={p.done ? 'done' : p.up ? 'up' : 'down'}
    >
      <div className={p.up ? `${styles.inner} ${styles.up}` : styles.inner}>
        <div className={face}>{p.e}</div>
        <div className={styles.back}>?</div>
      </div>
    </div>
  );
});
