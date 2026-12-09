import { memo, useMemo, useRef, type ReactNode } from 'react';
import { STARS } from '../data/themes';
import { ownedItems } from '../game';
import { useFitRoom } from '../hooks';
import type { RoomTheme, ShopItem } from '../types';
import { cx } from '../cx';
import styles from '../Mochi.module.css';

/** The 360×430 room box, scaled to fit the space between the top bar and the buttons. */
export function RoomStage({ children }: { children: ReactNode }) {
  const area = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  useFitRoom(area, room);
  return (
    <div ref={area} className={styles.area}>
      <div ref={room} className={styles.room} data-testid="mochi-room">
        {children}
      </div>
    </div>
  );
}

interface SceneProps {
  theme: RoomTheme;
  owned: readonly string[];
  /** The item just bought: it pops in. */
  fresh: string | null;
  onTapItem(item: ShopItem): void;
}

/** The CSS isometric room: walls, window, stars, and everything bought from the shop. */
export const RoomScene = memo(function RoomScene({ theme, owned, fresh, onTapItem }: SceneProps) {
  const items = useMemo(() => ownedItems(owned), [owned]);
  const rug = items.find((it) => it.rug);
  return (
    <>
      <div className={styles.ceiling} />
      <div className={styles.wallL} style={{ background: theme.wallL }} />
      <div className={styles.wallR} style={{ background: theme.wallR }} />
      <div className={styles.corner} />
      <div className={styles.floor} style={{ background: theme.floor }} />
      <div className={styles.floorLines} style={{ background: theme.floorLines }} />
      <div className={styles.floorEdge} />
      <div className={styles.window} />
      <div className={styles.glass} style={{ background: theme.glass }} />
      <div className={styles.shine} />
      {STARS.map(([x, y]) => (
        <div key={`${x},${y}`} className={styles.star} style={{ left: x, top: y }}>
          ✦
        </div>
      ))}

      {rug && <div className={cx(styles.rug, fresh === rug.id && styles.rugFresh)} />}
      {items.map(
        (it) =>
          !it.rug && (
            <div
              key={it.id}
              className={cx(
                styles.item,
                fresh === it.id && styles.itemFresh,
                it.float && styles.float,
              )}
              style={{ left: it.x, top: it.y, fontSize: it.size }}
              onClick={() => onTapItem(it)}
              aria-label={it.name}
            >
              {it.emoji}
            </div>
          ),
      )}
    </>
  );
});

/** The sign above the room. Re-keyed per change so it pops every time. */
export const Banner = memo(function Banner({ text, n }: { text: string; n: number }) {
  return (
    <div
      key={n}
      className={cx(styles.banner, n > 0 && styles.bannerPop)}
      data-testid="mochi-banner"
    >
      {text}
    </div>
  );
});
