import type { ConfettiPiece, WinCard } from '../types';
import anim from '../animations.module.css';
import styles from './WinOverlay.module.css';

interface Props {
  card: WinCard;
  confetti: readonly ConfettiPiece[];
  onPrimary(): void;
  onSecondary(): void;
}

/** Confetti and the win card. Every finished game celebrates. */
export function WinOverlay({ card, confetti, onPrimary, onSecondary }: Props) {
  return (
    <div className={styles.overlay} data-testid="pz-win">
      {confetti.map((f, i) => (
        <div
          key={i}
          className={`${styles.confetti} ${anim.fall}`}
          style={{
            left: `${f.x}%`,
            fontSize: f.s,
            animationDuration: `${f.d}s`,
            animationDelay: `${f.dl}s`,
          }}
        >
          {f.e}
        </div>
      ))}
      <div className={`${styles.card} ${anim.popCard}`}>
        <div className={styles.emoji}>{card.e}</div>
        <div className={styles.title}>{card.title}</div>
        <div className={styles.sub}>{card.sub}</div>
        <div className={styles.primary} onClick={onPrimary}>
          {card.primary}
        </div>
        <div className={styles.secondary} onClick={onSecondary}>
          {card.secondary}
        </div>
      </div>
    </div>
  );
}
