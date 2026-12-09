import { useNow } from '@/lib/useNow';
import { CROSSWORDS } from '../data/crosswords';
import { GAME_CARDS, HIVE_CARD_HEXES, type GameCard } from '../data/games';
import { cardDate, greeting, gridThumb } from '../home';
import type { Game } from '../types';
import styles from './GamesTab.module.css';

/** Today's greeting, the Letter Hive card and a card per game. */
export function GamesTab({ onOpen }: { onOpen(g: Game): void }) {
  const now = useNow();
  const { greet, sub } = greeting(now.getHours());
  const date = cardDate(now);
  return (
    <>
      <div className={styles.greet}>
        <div className={styles.greetTitle}>{greet}</div>
        <div className={styles.greetSub}>{sub}</div>
      </div>
      <div className={styles.hive} onClick={() => onOpen('hive')} data-testid="pz-open-hive">
        <div className={styles.hiveText}>
          <div className={styles.hiveTitle}>Letter Hive</div>
          <div className={styles.hiveSub}>How many words can you make with 7 letters?</div>
        </div>
        <div className={styles.hiveArt}>
          <div className={styles.hiveNew}>NEW</div>
          {HIVE_CARD_HEXES.map((h) => (
            <div
              key={h.ch}
              className={h.center ? `${styles.hex} ${styles.hexCenter}` : styles.hex}
              style={{ left: h.x, top: h.y }}
            >
              {h.ch}
            </div>
          ))}
        </div>
      </div>
      {GAME_CARDS.map((g) => (
        <Card key={g.game} card={g} date={date} onOpen={onOpen} />
      ))}
      <div className={styles.end} />
    </>
  );
}

function Card({ card: g, date, onOpen }: { card: GameCard; date: string; onOpen(g: Game): void }) {
  return (
    <div
      className={styles.card}
      style={{ background: g.bg }}
      onClick={() => onOpen(g.game)}
      data-testid={`pz-open-${g.game}`}
    >
      <div className={styles.cardText}>
        <div className={styles.cardTitle}>{g.title}</div>
        <div className={styles.cardSub}>{g.sub}</div>
        <div className={styles.cardGap} />
        <div className={styles.cardDate}>{date}</div>
      </div>
      <div className={styles.cardSide}>
        {g.game === 'match' ? <PairsThumb /> : <GridThumb rows={CROSSWORDS[g.game].rows} />}
        <div className={styles.by}>{g.by}</div>
      </div>
      {g.badge && <div className={styles.badge}>{g.badge}</div>}
    </div>
  );
}

function GridThumb({ rows }: { rows: readonly string[] }) {
  return (
    <div
      className={styles.thumb}
      style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }}
    >
      {gridThumb(rows).map((ink, i) => (
        <div key={i} className={ink ? styles.thumbInk : styles.thumbSq} />
      ))}
    </div>
  );
}

function PairsThumb() {
  return (
    <div className={styles.pairs}>
      <div className={styles.pairFace}>🐶</div>
      <div className={styles.pairBack} />
      <div className={styles.pairBack} />
      <div className={styles.pairFace}>🐶</div>
    </div>
  );
}
