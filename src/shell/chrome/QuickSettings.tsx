import { memo, useRef } from 'react';
import type { IconName } from '../iconNames';
import type { QuickSettings as Quick, QuickToggle } from '../hooks/useQuickSettings';
import { MIN_BRIGHTNESS } from '../hooks/useQuickSettings';
import type { PhoneNotification } from '../hooks/useNotifications';
import { AppIcon } from '../AppIcon';
import { Icon } from '../Icon';
import { useDrag } from '../gestures/useDrag';
import { useNow } from '@/lib/useNow';
import { fmtClock, fmtLongDate } from '@/lib/time';
import { APPS } from '@/apps/registry';
import styles from './QuickSettings.module.css';

const TILES: ReadonlyArray<[QuickToggle, IconName, string]> = [
  ['wifi', 'wifi', 'Wi‑Fi'],
  ['sound', 'volume_up', 'Sound'],
  ['bt', 'bluetooth', 'Bluetooth'],
  ['airplane', 'flight', 'Airplane'],
  ['flash', 'flashlight_on', 'Flashlight'],
  ['eye', 'visibility', 'Eye comfort'],
  ['dnd', 'do_not_disturb_on', 'Do not disturb'],
  ['saver', 'battery_saver', 'Power saving'],
];

function tileIcon(key: QuickToggle, icon: IconName, q: Quick): IconName {
  if (key === 'sound' && !q.sound) return 'volume_off';
  if (key === 'flash' && !q.flash) return 'flashlight_off';
  return icon;
}

interface Props {
  open: boolean;
  scale: number;
  quick: Quick;
  notifications: readonly PhoneNotification[];
  onToggle(key: QuickToggle): void;
  onBrightness(value: number): void;
  onOpenNotification(n: PhoneNotification): void;
  onClearNotifications(): void;
  onSettings(): void;
  onClose(): void;
}

function ShadeClock() {
  const now = useNow();
  return (
    <div>
      <div className={styles.time}>{fmtClock(now)}</div>
      <div className={styles.date}>{fmtLongDate(now)}</div>
    </div>
  );
}

export const QuickSettings = memo(function QuickSettings(p: Props) {
  const q = p.quick;
  const { bind: shadeDrag } = useDrag({
    scale: p.scale,
    axis: 'both',
    shouldStart: () => p.open,
    onEnd({ dy }) {
      if (p.open && dy < -50) p.onClose();
    },
  });

  const sliderStart = useRef({ x: 0, width: 1 });
  const setFromSlider = (dx: number) => {
    if (!p.open) return;
    const { x, width } = sliderStart.current;
    const f = Math.max(0, Math.min(1, (x + dx) / width));
    p.onBrightness(MIN_BRIGHTNESS + f * (1 - MIN_BRIGHTNESS));
  };
  const { bind: brightnessDrag } = useDrag({
    scale: p.scale,
    axis: 'both',
    slop: 0,
    onStart(e) {
      const bounds = e.currentTarget.getBoundingClientRect();
      sliderStart.current = {
        x: (e.clientX - bounds.left) / p.scale,
        width: bounds.width / p.scale,
      };
      setFromSlider(0);
    },
    onMove: ({ dx }) => setFromSlider(dx),
  });

  const pct = Math.round(((q.brightness - MIN_BRIGHTNESS) / (1 - MIN_BRIGHTNESS)) * 100);

  return (
    <>
      <div
        className={p.open ? `${styles.scrim} ${styles.scrimOn}` : styles.scrim}
        onClick={p.onClose}
      />
      <div
        className={p.open ? `${styles.shade} ${styles.open}` : styles.shade}
        {...shadeDrag}
        aria-hidden={!p.open}
        data-testid="shade"
      >
        <div className={styles.head}>
          <ShadeClock />
          <div className={styles.gear} onClick={p.onSettings}>
            <Icon name="settings" size={24} />
          </div>
        </div>
        <div className={styles.tiles}>
          {TILES.map(([key, icon, label]) => (
            <div key={key} className={styles.tile} onClick={() => p.onToggle(key)} data-tile={key}>
              <div className={q[key] ? `${styles.tileBtn} ${styles.tileOn}` : styles.tileBtn}>
                <Icon name={tileIcon(key, icon, q)} size={27} fill />
              </div>
              <div className={styles.tileLabel}>{label}</div>
            </div>
          ))}
        </div>
        <div
          className={styles.brightness}
          {...brightnessDrag}
          onPointerDown={(e) => {
            e.stopPropagation();
            brightnessDrag.onPointerDown(e);
          }}
        >
          <div className={styles.brightnessFill} style={{ width: `${pct}%` }} />
          <Icon name="light_mode" size={24} fill className={styles.brightnessIcon} />
        </div>
        <div className={styles.notifHead}>
          <div>Notifications</div>
          {p.notifications.length > 0 && (
            <div className={styles.clearAll} onClick={p.onClearNotifications}>
              Clear all
            </div>
          )}
        </div>
        <div className={styles.notifs}>
          {p.notifications.length === 0 && <div className={styles.empty}>No notifications</div>}
          {p.notifications.map((n) => (
            <div key={n.id} className={styles.notif} onClick={() => p.onOpenNotification(n)}>
              <AppIcon app={n.app} size={36} />
              <div className={styles.notifBody}>
                <div className={styles.notifMeta}>
                  {APPS[n.app].name} · {n.time}
                </div>
                <div className={styles.notifTitle}>{n.title}</div>
                <div className={styles.notifText}>{n.text}</div>
              </div>
            </div>
          ))}
        </div>
        <div className={styles.handle} onClick={p.onClose} />
      </div>
    </>
  );
});
