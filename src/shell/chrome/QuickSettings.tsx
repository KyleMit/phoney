import { memo, useEffect, useRef, useState, type Ref } from 'react';
import type { IconName } from '../iconNames';
import type { QuickSettings as Quick, QuickToggle } from '../hooks/useQuickSettings';
import { MIN_BRIGHTNESS } from '../hooks/useQuickSettings';
import type { PhoneNotification } from '../hooks/useNotifications';
import { AppIcon } from '../AppIcon';
import { Icon } from '../Icon';
import { useDrag } from '../gestures/useDrag';
import { useSheetSwipe, type SheetPosition, type SheetSwipe } from '../gestures/sheetSwipe';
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
  ref?: Ref<HTMLDivElement>;
  open: boolean;
  scale: number;
  position?: SheetPosition;
  quick: Quick;
  notifications: readonly PhoneNotification[];
  onToggle(key: QuickToggle): void;
  onBrightness(value: number): void;
  onOpenNotification(n: PhoneNotification): void;
  onDismissNotification(id: number): void;
  onClearNotifications(): void;
  onSettings(): void;
  onClose(): void;
  startSwipe(): SheetSwipe | undefined;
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

const DISMISS_MS = 200;

function NotificationCard({
  notification: n,
  open,
  scale,
  onOpen,
  onDismiss,
}: {
  notification: PhoneNotification;
  open: boolean;
  scale: number;
  onOpen(n: PhoneNotification): void;
  onDismiss(id: number): void;
}) {
  const width = useRef(0);
  const [offset, setOffset] = useState(0);
  const [phase, setPhase] = useState<'dragging' | 'leaving'>();

  useEffect(() => {
    if (phase !== 'leaving') return;
    const timer = setTimeout(() => onDismiss(n.id), DISMISS_MS);
    return () => clearTimeout(timer);
  }, [n.id, onDismiss, phase]);

  const reset = () => {
    setOffset(0);
    setPhase(undefined);
  };
  const { bind } = useDrag<HTMLDivElement>({
    scale,
    axis: 'x',
    shouldStart: () => open && phase !== 'leaving',
    onStart(e) {
      width.current = e.currentTarget.offsetWidth;
    },
    onMove({ dx }) {
      setPhase('dragging');
      setOffset(dx);
    },
    onCancel: reset,
    onEnd({ dx, vx, isTap }) {
      const far = Math.abs(dx) > width.current * 0.35;
      const flick = Math.abs(vx) > 0.5 && dx * vx > 0;
      if (!open || isTap || (!far && !flick)) {
        reset();
        return;
      }
      setOffset(Math.sign(dx) * width.current);
      setPhase('leaving');
    },
  });

  return (
    <div
      className={phase ? `${styles.notifWrap} ${styles.notifSwiping}` : styles.notifWrap}
      {...bind}
    >
      <div
        className={[
          styles.notif,
          phase === 'dragging' && styles.notifDragging,
          phase === 'leaving' && styles.notifLeaving,
        ]
          .filter(Boolean)
          .join(' ')}
        style={{ transform: offset ? `translateX(${offset}px)` : undefined }}
        onClick={() => {
          if (phase !== 'leaving') onOpen(n);
        }}
      >
        <AppIcon app={n.app} size={36} />
        <div className={styles.notifBody}>
          <div className={styles.notifMeta}>
            {APPS[n.app].name} · {n.time}
          </div>
          <div className={styles.notifTitle}>{n.title}</div>
          <div className={styles.notifText}>{n.text}</div>
        </div>
      </div>
    </div>
  );
}

function notificationEdges(element: HTMLDivElement) {
  return {
    top: element.scrollTop > 0,
    bottom: element.scrollTop + element.clientHeight < element.scrollHeight - 1,
  };
}

export const QuickSettings = memo(function QuickSettings({ ref, ...p }: Props) {
  const q = p.quick;
  const notificationsRef = useRef<HTMLDivElement>(null);
  const contentsRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ top: false, bottom: false });
  const scrollable = edges.top || edges.bottom;

  useEffect(() => {
    const list = notificationsRef.current;
    const contents = contentsRef.current;
    if (!list || !contents || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setEdges(notificationEdges(list)));
    observer.observe(list);
    observer.observe(contents);
    return () => observer.disconnect();
  }, []);

  const {
    bind: { onPointerDown, ...shadeCapture },
  } = useSheetSwipe({
    scale: p.scale,
    shouldStart(e) {
      const list = notificationsRef.current;
      return p.open && !(list && list.scrollTop > 0 && list.contains(e.target as Node));
    },
    startSwipe: p.startSwipe,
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
    <div className={styles.surface} {...shadeCapture}>
      <div
        className={p.open ? `${styles.scrim} ${styles.scrimOn}` : styles.scrim}
        style={p.position && { opacity: p.position.progress, transition: 'none' }}
        data-testid="shade-scrim"
        onClick={p.onClose}
      />
      <div
        ref={ref}
        className={[styles.shade, p.open && styles.open, !scrollable && styles.shadeNoScroll]
          .filter(Boolean)
          .join(' ')}
        onPointerDown={onPointerDown}
        style={
          p.position && {
            transform: `translateY(${-1.05 * p.position.height * (1 - p.position.progress)}px)`,
            transition: 'none',
          }
        }
        aria-hidden={!p.open}
        inert={!p.open}
        data-testid="shade"
      >
        <div className={styles.leftGutter} aria-hidden="true" />
        <div className={styles.rightGutter} aria-hidden="true" />
        <div className={styles.controls}>
          <div className={styles.head}>
            <ShadeClock />
            <div className={styles.gear} onClick={p.onSettings}>
              <Icon name="settings" size={24} />
            </div>
          </div>
          <div className={styles.tiles}>
            {TILES.map(([key, icon, label]) => (
              <div
                key={key}
                className={styles.tile}
                onClick={() => p.onToggle(key)}
                data-tile={key}
              >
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
              <button type="button" className={styles.clearAll} onClick={p.onClearNotifications}>
                Clear all
              </button>
            )}
          </div>
        </div>
        <div
          ref={notificationsRef}
          className={[
            styles.notifs,
            scrollable && styles.notifsScrollable,
            edges.top && styles.notifsFadeTop,
            edges.bottom && styles.notifsFadeBottom,
          ]
            .filter(Boolean)
            .join(' ')}
          role="region"
          aria-label="Notifications"
          onScroll={(e) => setEdges(notificationEdges(e.currentTarget))}
        >
          <div ref={contentsRef} className={styles.notifsContents}>
            {p.notifications.length === 0 && <div className={styles.empty}>No notifications</div>}
            {p.notifications.map((n) => (
              <NotificationCard
                key={n.id}
                notification={n}
                scale={p.scale}
                open={p.open}
                onOpen={p.onOpenNotification}
                onDismiss={p.onDismissNotification}
              />
            ))}
          </div>
        </div>
        <div className={styles.footer}>
          <div className={styles.handle} onClick={p.onClose} />
        </div>
      </div>
    </div>
  );
});
