import { memo, useRef, type PointerEvent } from 'react';
import type { IconName } from '../iconNames';
import type { QuickSettings as Quick, QuickToggle } from '../hooks/useQuickSettings';
import { MIN_BRIGHTNESS } from '../hooks/useQuickSettings';
import type { PhoneNotification } from '../hooks/useNotifications';
import { AppIcon } from '../AppIcon';
import { Icon } from '../Icon';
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
  const swipeY = useRef<number | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const setFromPointer = (e: PointerEvent) => {
    const el = sliderRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    p.onBrightness(MIN_BRIGHTNESS + f * (1 - MIN_BRIGHTNESS));
  };

  const pct = Math.round(((q.brightness - MIN_BRIGHTNESS) / (1 - MIN_BRIGHTNESS)) * 100);

  return (
    <>
      <div
        className={p.open ? `${styles.scrim} ${styles.scrimOn}` : styles.scrim}
        onClick={p.onClose}
      />
      <div
        className={p.open ? `${styles.shade} ${styles.open}` : styles.shade}
        onPointerDown={(e) => {
          swipeY.current = e.clientY;
        }}
        onPointerUp={(e) => {
          const y0 = swipeY.current;
          swipeY.current = null;
          if (y0 !== null && e.clientY - y0 < -50) p.onClose();
        }}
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
          ref={sliderRef}
          className={styles.brightness}
          onPointerDown={(e) => {
            e.stopPropagation();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              /* ignore */
            }
            dragging.current = true;
            setFromPointer(e);
          }}
          onPointerMove={(e) => {
            if (dragging.current) setFromPointer(e);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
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
