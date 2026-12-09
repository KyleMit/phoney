import { memo, type MouseEvent } from 'react';
import { Icon } from '@/shell/Icon';
import { useNow } from '@/lib/useNow';
import { TILE_ROWS } from '../data/home';
import { tileLines } from '../log';
import type { Alarms, LogEntry, LogScreen, TileDef } from '../types';
import styles from './Home.module.css';

interface Props {
  entries: readonly LogEntry[];
  msDone: number;
  alarms: Alarms;
  onNap(): void;
  onOpen(screen: LogScreen): void;
  onAlarm(screen: LogScreen, wasOn: boolean): void;
}

/** Home: the Nap Finder banner and a tile per thing to log. */
export const HomeTab = memo(function HomeTab(p: Props) {
  // Minute clock: "Just now" becomes "1 min ago" without per-second renders.
  const now = useNow().getTime();
  return (
    <>
      <Hero onNap={p.onNap} />
      <div className={styles.rows}>
        {TILE_ROWS.map((row, i) => (
          <div key={i} className={styles.row}>
            {row.map((t) => {
              const [sub, sub2] = tileLines(t, p.entries, p.msDone, now);
              return (
                <Tile
                  key={t.kind}
                  tile={t}
                  sub={sub}
                  sub2={sub2}
                  alarm={t.alarm ? !!p.alarms[t.kind] : null}
                  onOpen={p.onOpen}
                  onAlarm={p.onAlarm}
                />
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
});

const Hero = memo(function Hero({ onNap }: { onNap(): void }) {
  return (
    <div className={styles.hero}>
      <div className={styles.napRow}>
        <div className={styles.napPill} onClick={onNap}>
          Nap Finder
        </div>
        <div className={styles.napCal} onClick={onNap}>
          📅
        </div>
      </div>
      <div className={styles.heroText}>Nap Finder guesses the best time for the next nap</div>
      <div className={styles.heroFace}>😴</div>
      <div className={styles.heroSpark}>✨</div>
      <div className={styles.heroMoon}>🌙</div>
      <div className={styles.heroBar} onClick={onNap}>
        <Icon name="bedtime" size={26} fill />
        <span>Try Nap Finder now</span>
        <Icon name="arrow_forward" size={26} />
      </div>
    </div>
  );
});

const Tile = memo(function Tile(p: {
  tile: TileDef;
  sub: string;
  sub2: string;
  /** The reminder bell's state; null when the tile has none. */
  alarm: boolean | null;
  onOpen(screen: LogScreen): void;
  onAlarm(screen: LogScreen, wasOn: boolean): void;
}) {
  const t = p.tile;
  const alarmTap = (e: MouseEvent) => {
    e.stopPropagation();
    p.onAlarm(t.kind, !!p.alarm);
  };
  return (
    <div
      className={styles.tile}
      style={{ height: t.h, background: t.bg }}
      onClick={() => p.onOpen(t.kind)}
      data-testid={`ll-tile-${t.kind}`}
    >
      <Icon
        name={t.icon}
        size={t.is}
        className={styles.tileIcon}
        style={{ left: t.ix, top: t.iy, color: t.ic }}
      />
      <div className={styles.tileText} style={{ left: t.tx }}>
        <div className={styles.tileTitle} style={{ fontSize: t.fs }}>
          {t.title}
        </div>
        {p.sub && <div className={styles.tileSub}>{p.sub}</div>}
        {p.sub2 && <div className={styles.tileSub2}>{p.sub2}</div>}
      </div>
      {p.alarm !== null && (
        <div
          className={styles.alarm}
          onClick={alarmTap}
          aria-label={`${t.title} reminder ${p.alarm ? 'on' : 'off'}`}
        >
          <Icon name={p.alarm ? 'alarm_on' : 'alarm_add'} size={30} fill={p.alarm} />
        </div>
      )}
      {t.last && <div className={styles.last}>LAST</div>}
    </div>
  );
});
