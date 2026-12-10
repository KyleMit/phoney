import { memo, useRef, useState, type CSSProperties } from 'react';
import { useDrag } from '../gestures/useDrag';
import type { PhoneNotification } from '../hooks/useNotifications';
import type { ToastState } from '../hooks/useToast';
import { AppIcon } from '../AppIcon';
import { APPS } from '@/apps/registry';
import styles from './Overlays.module.css';

export const HeadsUp = memo(function HeadsUp({
  n,
  top,
  scale,
  leaving,
  onOpen,
  onDismiss,
}: {
  n: PhoneNotification;
  top: number;
  scale: number;
  leaving: boolean;
  onOpen(n: PhoneNotification): void;
  onDismiss(id: number): void;
}) {
  const [offset, setOffset] = useState<number | null>(null);
  const tapReady = useRef(false);
  const { bind } = useDrag<HTMLDivElement>({
    scale,
    axis: 'y',
    shouldStart: () => !leaving,
    onStart() {
      tapReady.current = false;
    },
    onMove({ dy }) {
      if (!leaving) setOffset(Math.min(0, dy));
    },
    onEnd({ dy, vy, isTap }) {
      tapReady.current = isTap;
      setOffset(null);
      if (!leaving && !isTap && (dy < -30 || (dy < 0 && vy < -0.3))) {
        onDismiss(n.id);
      }
    },
    onCancel() {
      setOffset(null);
    },
  });

  const style = {
    top,
    '--heads-up-y': offset === null ? undefined : `${offset}px`,
  } as CSSProperties;
  const motion = leaving ? styles.headsUpLeaving : offset !== null ? styles.headsUpDragging : '';
  return (
    <div
      {...bind}
      className={`${styles.headsUp} ${motion}`}
      style={style}
      onClick={(e) => {
        // Replacing the card during a touch can retarget the old release here.
        const canOpen = !leaving && (tapReady.current || e.detail === 0);
        tapReady.current = false;
        if (canOpen) onOpen(n);
      }}
      aria-hidden={leaving}
      data-testid="heads-up"
    >
      <AppIcon app={n.app} size={40} />
      <div className={styles.huBody}>
        <div className={styles.huMeta}>{APPS[n.app].name} · now</div>
        <div className={styles.huTitle}>{n.title}</div>
        <div className={styles.huText}>{n.text}</div>
      </div>
    </div>
  );
});

export const Toast = memo(function Toast({ toast, bottom }: { toast: ToastState; bottom: number }) {
  return (
    <div className={styles.toastWrap} style={{ bottom }}>
      <div
        key={toast.key}
        className={`${styles.toast} ${toast.leaving ? styles.toastLeaving : ''}`}
        role="status"
      >
        {toast.text}
      </div>
    </div>
  );
});

/** Flashlight glow, eye-comfort tint and brightness dimming over everything. */
export const ScreenFilters = memo(function ScreenFilters({
  flash,
  eye,
  brightness,
}: {
  flash: boolean;
  eye: boolean;
  brightness: number;
}) {
  return (
    <>
      <div className={styles.flash} style={{ opacity: flash ? 1 : 0 }} />
      <div className={styles.eye} style={{ opacity: eye ? 0.22 : 0 }} />
      <div className={styles.dim} style={{ opacity: ((1 - brightness) * 0.75).toFixed(3) }} />
    </>
  );
});
