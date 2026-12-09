import { memo, useRef, useState, type PointerEvent } from 'react';
import type { LauncherId } from '../phone/types';
import { AppIcon } from '../AppIcon';
import { Icon } from '../Icon';
import { useNow } from '@/lib/useNow';
import { fmtClock, fmtLongDate } from '@/lib/time';
import { LAUNCHER_DOCK, LAUNCHER_GRID, appName } from '@/apps/registry';
import type { Wallpaper } from './wallpapers';
import styles from './Launcher.module.css';

export const WallpaperView = memo(function WallpaperView({ wp }: { wp: Wallpaper }) {
  return (
    <>
      <div className={styles.wallA} style={{ background: wp.a }} />
      <div className={styles.wallB} style={{ background: wp.b }} />
      <div className={styles.wallLine} style={{ background: wp.line }} />
      <div className={styles.wallC} style={{ background: wp.c }} />
    </>
  );
});

interface LauncherProps {
  shown: boolean;
  interactive: boolean;
  onOpen(id: LauncherId): void;
  onSearch(): void;
  onSurprise(): void;
  onVoice(): void;
  onSnow(): void;
  onSwipe(dir: 'up' | 'down'): void;
}

const SWIPE_MIN_PX = 60;

function AppTile({
  id,
  onOpen,
  grid,
}: {
  id: LauncherId;
  onOpen(id: LauncherId): void;
  grid?: boolean;
}) {
  return (
    <div className={styles.app} onClick={() => onOpen(id)} data-app={id}>
      <AppIcon app={id} size={58} />
      <div className={styles.label} style={grid ? undefined : { maxWidth: 'none' }}>
        {appName(id)}
      </div>
    </div>
  );
}

function WidgetClock({ onOpen }: { onOpen(): void }) {
  const now = useNow();
  return (
    <div className={styles.clock} onClick={onOpen}>
      <div className={styles.time}>{fmtClock(now)}</div>
      <div className={styles.date}>{fmtLongDate(now)}</div>
    </div>
  );
}

/** Home screen: search pill, weather/clock widget, app grid and dock. Swipe up = drawer, down = shade. */
export const Launcher = memo(function Launcher(p: LauncherProps) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: PointerEvent) => {
    start.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent) => {
    const g = start.current;
    start.current = null;
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (Math.abs(dy) > SWIPE_MIN_PX && Math.abs(dy) > Math.abs(dx) * 1.3) {
      p.onSwipe(dy < 0 ? 'up' : 'down');
    }
  };
  let cls = styles.home;
  if (!p.shown) cls += ` ${styles.homeHidden}`;
  if (!p.interactive) cls += ` ${styles.inert}`;

  return (
    <div
      className={cls}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      data-testid="launcher"
      aria-hidden={!p.shown}
    >
      <div className={styles.gap1} />
      <div className={styles.searchPill}>
        <div className={styles.searchHit} onClick={p.onSearch}>
          <Icon name="search" size={28} />
          <span>Search</span>
        </div>
        <div className={styles.pillBtn} onClick={p.onSurprise}>
          <Icon name="auto_awesome" size={26} />
        </div>
        <div className={styles.pillBtn} onClick={p.onVoice}>
          <Icon name="mic" size={26} fill />
        </div>
      </div>
      <div className={styles.gap2} />
      <div className={styles.widget}>
        <div className={styles.weather} onClick={p.onSnow}>
          <Icon name="weather_snowy" size={58} />
          <div className={styles.weatherText}>
            <div className={styles.temp}>36°</div>
            <div className={styles.place}>
              <Icon name="location_on" size={16} />
              <span>Home</span>
            </div>
          </div>
        </div>
        <WidgetClock onOpen={() => p.onOpen('clock')} />
      </div>
      <div className={styles.gap3} />
      <div className={styles.grid}>
        {LAUNCHER_GRID.map((id) => (
          <AppTile key={id} id={id} onOpen={p.onOpen} grid />
        ))}
      </div>
      <div className={styles.gapFill} />
      <div className={styles.dock}>
        {LAUNCHER_DOCK.map((id) => (
          <AppTile key={id} id={id} onOpen={p.onOpen} />
        ))}
      </div>
    </div>
  );
});

interface Flake {
  x: number;
  size: number;
  opacity: number;
  duration: number;
  delay: number;
}

function makeFlakes(n = 30): Flake[] {
  return Array.from({ length: n }, () => ({
    x: Math.round(Math.random() * 100),
    size: 12 + Math.round(Math.random() * 18),
    opacity: 0.6 + Math.random() * 0.4,
    duration: 3 + Math.random() * 3,
    delay: Math.random() * 2,
  }));
}

/** Snowfall over the home screen (tap the weather). Re-keyed per tap. */
export const Snowfall = memo(function Snowfall() {
  const [flakes] = useState(makeFlakes);
  return (
    <div className={styles.snow}>
      {flakes.map((f, i) => (
        <div
          key={i}
          className={styles.flake}
          style={{
            left: `${f.x}%`,
            fontSize: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
          }}
        >
          ❄
        </div>
      ))}
    </div>
  );
});
