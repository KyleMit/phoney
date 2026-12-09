import type { ReactNode } from 'react';
import { FOCUS_LENGTHS } from '../data/focus';
import { COLORS, HATS } from '../data/looks';
import { SHOP } from '../data/shop';
import { shopState, weekBars } from '../game';
import type { FocusSecs, Outfit, ShopItem, SheetKind } from '../types';
import { cx } from '../cx';
import styles from './Sheet.module.css';

const TITLES: Record<SheetKind, string> = {
  shop: 'Shop 🏪',
  stats: 'Mochi’s stats',
  style: 'Dress up Mochi',
  settings: 'Settings',
  giveup: 'Give up?',
};

/** The bottom sheet frame: scrim, title and ✕. Tapping the scrim closes it too. */
export function Sheet({
  kind,
  onClose,
  children,
}: {
  kind: SheetKind;
  onClose(): void;
  children: ReactNode;
}) {
  return (
    <>
      <div className={styles.scrim} onClick={onClose} data-testid="mochi-scrim" />
      <div className={styles.sheet} data-testid="mochi-sheet">
        <div className={styles.head}>
          <div className={styles.title}>{TITLES[kind]}</div>
          <div className={styles.close} onClick={onClose} aria-label="Close">
            ✕
          </div>
        </div>
        {children}
      </div>
    </>
  );
}

export function ShopGrid(p: {
  socks: number;
  owned: readonly string[];
  onBuy(item: ShopItem): void;
}) {
  return (
    <div className={styles.shop}>
      {SHOP.map((item) => {
        const state = shopState(item, p.socks, p.owned);
        return (
          <div
            key={item.id}
            className={cx(
              styles.card,
              state === 'owned' && styles.cardOwned,
              state === 'short' && styles.cardShort,
            )}
            onClick={() => p.onBuy(item)}
            aria-label={`Buy ${item.name}`}
          >
            <span className={styles.cardEmoji}>{item.emoji}</span>
            <span className={styles.cardName}>{item.name}</span>
            <span className={styles.cardPrice}>
              {state === 'owned' ? 'Owned ✓' : `🧦 ${item.price}`}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function Stats(p: { sessions: number; earned: number; items: number }) {
  const stats = [
    { v: p.sessions, l: 'Focus times' },
    { v: p.earned, l: 'Socks earned' },
    { v: p.items, l: 'Room items' },
  ];
  return (
    <>
      <div className={styles.stats}>
        {stats.map((s) => (
          <div key={s.l} className={styles.stat}>
            <div className={styles.statValue}>{s.v}</div>
            <div className={styles.statLabel}>{s.l}</div>
          </div>
        ))}
      </div>
      <div className={styles.week}>
        {weekBars(p.sessions).map((w, i) => (
          <div key={i} className={styles.day}>
            <div className={styles.bar} style={{ height: `${w.h}%` }} />
            <div className={styles.dayLabel}>{w.day}</div>
          </div>
        ))}
      </div>
    </>
  );
}

export function DressUp(p: { outfit: Outfit; onColor(c: string): void; onHat(h: string): void }) {
  return (
    <>
      <div className={styles.label}>Color</div>
      <div className={styles.colors}>
        {COLORS.map((c, i) => (
          <div
            key={c}
            className={cx(styles.color, c === p.outfit.color && styles.colorOn)}
            style={{ background: c }}
            onClick={() => p.onColor(c)}
            aria-label={`Color ${i + 1}`}
          />
        ))}
      </div>
      <div className={styles.label}>Hat</div>
      <div className={styles.hats}>
        {HATS.map((h) => (
          <div
            key={h || 'none'}
            className={cx(styles.hat, h === p.outfit.hat && styles.hatOn)}
            onClick={() => p.onHat(h)}
            aria-label={h ? `Hat ${h}` : 'No hat'}
          >
            {h || '🚫'}
          </div>
        ))}
      </div>
    </>
  );
}

interface Row {
  emoji: string;
  label: string;
  /** Green background. */
  on?: boolean;
  /** ✅ on the right. */
  check?: boolean;
  tap(): void;
}

function Rows({ rows }: { rows: readonly Row[] }) {
  return rows.map((r) => (
    <div key={r.label} className={cx(styles.row, r.on && styles.rowOn)} onClick={r.tap}>
      <span className={styles.rowEmoji}>{r.emoji}</span>
      <div className={styles.rowLabel}>{r.label}</div>
      {r.check && <span className={styles.check}>✅</span>}
    </div>
  ));
}

export function SettingsRows(p: {
  focusSecs: FocusSecs;
  mute: boolean;
  onFocusSecs(secs: FocusSecs): void;
  onToggleMute(): void;
}) {
  const rows: Row[] = FOCUS_LENGTHS.map(({ secs, label }) => ({
    emoji: '⏱️',
    label: `Focus for ${label}`,
    on: secs === p.focusSecs,
    check: secs === p.focusSecs,
    tap: () => p.onFocusSecs(secs),
  }));
  rows.push({
    emoji: p.mute ? '🔇' : '🔊',
    label: p.mute ? 'Sounds off' : 'Sounds on',
    tap: p.onToggleMute,
  });
  return <Rows rows={rows} />;
}

export function GiveUpRows(p: { onKeepGoing(): void; onGiveUp(): void }) {
  return (
    <Rows
      rows={[
        { emoji: '💪', label: 'Keep going!', on: true, tap: p.onKeepGoing },
        { emoji: '😢', label: 'Give up (Mochi will be sad)', tap: p.onGiveUp },
      ]}
    />
  );
}
