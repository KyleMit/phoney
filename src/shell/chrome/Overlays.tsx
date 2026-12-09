import { memo } from 'react';
import type { PhoneNotification } from '../hooks/useNotifications';
import type { ToastState } from '../hooks/useToast';
import { AppIcon } from '../AppIcon';
import { APPS } from '@/apps/registry';
import styles from './Overlays.module.css';

export const HeadsUp = memo(function HeadsUp({
  n,
  top,
  onOpen,
}: {
  n: PhoneNotification;
  top: number;
  onOpen(): void;
}) {
  return (
    <div className={styles.headsUp} style={{ top }} onClick={onOpen} data-testid="heads-up">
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
      <div key={toast.key} className={styles.toast} role="status">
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
