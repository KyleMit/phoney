import { memo } from 'react';
import type { Coin, Wallet } from '../types';
import { cx } from '../cx';
import styles from '../Mochi.module.css';

const COINS: readonly { coin: Coin; emoji: string; label: string }[] = [
  { coin: 'socks', emoji: '🧦', label: 'Add a sock' },
  { coin: 'scarves', emoji: '🧣', label: 'Add a scarf' },
];

interface Props {
  wallet: Wallet;
  /** Bumped each time a coin changes; its icon pops. */
  kicks: Readonly<Record<Coin, number>>;
  mute: boolean;
  onAdd(coin: Coin): void;
  onToggleMute(): void;
}

/** Socks and scarves (with their + buttons) and Mochi's speaker toggle. */
export const TopBar = memo(function TopBar({ wallet, kicks, mute, onAdd, onToggleMute }: Props) {
  return (
    <div className={styles.top}>
      {COINS.map(({ coin, emoji, label }) => (
        <div key={coin} className={styles.wallet}>
          {/* Re-keyed per kick so the pop replays every time. */}
          <span key={kicks[coin]} className={cx(styles.walletIcon, kicks[coin] > 0 && styles.kick)}>
            {emoji}
          </span>
          <span data-testid={`mochi-${coin}`}>{wallet[coin]}</span>
          <div className={styles.plus} onClick={() => onAdd(coin)} aria-label={label}>
            +
          </div>
        </div>
      ))}
      <div className={styles.spacer} />
      <div
        className={styles.speaker}
        onClick={onToggleMute}
        aria-label={mute ? 'Sounds off' : 'Sounds on'}
      >
        {mute ? '🔇' : '🔊'}
      </div>
    </div>
  );
});
