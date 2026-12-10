import { useEffect, useRef, useState } from 'react';
import { appName } from '@/apps/registry';
import { fmtClock } from '@/lib/time';
import { useNow } from '@/lib/useNow';
import { AppIcon } from '../AppIcon';
import { Icon } from '../Icon';
import { useDrag } from '../gestures/useDrag';
import type { SheetSwipe } from '../gestures/sheetSwipe';
import type { PhoneNotification } from '../hooks/useNotifications';
import { WallpaperView } from '../launcher/Launcher';
import type { Wallpaper } from '../launcher/wallpapers';
import { STATUS_BAR_H } from '../layout';
import styles from './LockScreen.module.css';

interface Props {
  wallpaper: Wallpaper;
  notifications: readonly PhoneNotification[];
  height: number;
  scale: number;
  leaving: boolean;
  startShadeSwipe?(): SheetSwipe | undefined;
  onUnlock(): void;
  onOpenNotification(notification: PhoneNotification): void;
}

export function LockScreen({
  wallpaper,
  notifications,
  height,
  scale,
  leaving,
  startShadeSwipe,
  onUnlock,
  onOpenNotification,
}: Props) {
  const now = useNow();
  const [dragY, setDragY] = useState<number | null>(null);
  const fromTop = useRef(false);
  const shadeSwipe = useRef<SheetSwipe | undefined>(undefined);
  useEffect(() => () => shadeSwipe.current?.cancel(), []);

  const { bind } = useDrag<HTMLDivElement>({
    scale,
    axis: 'y',
    shouldStart: () => !leaving,
    onStart: (event) => {
      const top = event.currentTarget.getBoundingClientRect().top;
      fromTop.current = event.clientY - top <= STATUS_BAR_H * scale;
    },
    onMove: ({ dy }) => {
      if (fromTop.current && dy > 0) shadeSwipe.current ??= startShadeSwipe?.();
      if (shadeSwipe.current) shadeSwipe.current.move(dy);
      else setDragY(Math.min(0, dy));
    },
    onEnd: ({ dy, vy, isTap }) => {
      const shade = shadeSwipe.current;
      shadeSwipe.current = undefined;
      if (shade) shade.end(dy, vy);
      else if (!isTap && dy < 0 && (-dy / height > 0.25 || vy < -0.5)) {
        onUnlock();
        return;
      }
      setDragY(null);
    },
    onCancel: () => {
      shadeSwipe.current?.cancel();
      shadeSwipe.current = undefined;
      setDragY(null);
    },
  });
  const moving = !leaving && dragY !== null;
  const style = moving
    ? { transform: `translateY(${dragY}px)`, opacity: Math.max(0, 1 + dragY / height) }
    : undefined;
  const className = [styles.screen, moving && styles.dragging, leaving && styles.leaving]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      {...bind}
      className={className}
      style={style}
      role="dialog"
      aria-label="Lock screen"
      inert={leaving}
      data-testid="lock-screen"
    >
      <WallpaperView wp={wallpaper} />
      <div className={styles.dim} />
      <div className={styles.clock}>
        <div className={styles.time}>{fmtClock(now)}</div>
        <div className={styles.date}>
          {now.toLocaleDateString(undefined, {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })}
        </div>
      </div>
      <div className={styles.notifications}>
        {notifications.slice(0, 3).map((notification) => (
          <button
            key={notification.id}
            className={styles.notification}
            type="button"
            onClick={() => onOpenNotification(notification)}
          >
            <AppIcon app={notification.app} size={36} />
            <span className={styles.message}>
              <span className={styles.meta}>
                {appName(notification.app)} · {notification.time}
              </span>
              <span className={styles.title}>{notification.title}</span>
              <span className={styles.text}>{notification.text}</span>
            </span>
          </button>
        ))}
      </div>
      <button
        className={styles.hint}
        type="button"
        aria-label="Unlock"
        onClick={(event) => {
          if (event.detail === 0) onUnlock();
        }}
      >
        <Icon name="lock" size={30} fill />
        <span>Swipe up to unlock</span>
      </button>
    </div>
  );
}
