import { memo, useState, type PointerEvent } from 'react';
import type { StatusTone } from '../phone/types';
import type { QuickSettings } from '../hooks/useQuickSettings';
import { Icon } from '../Icon';
import { useNow } from '@/lib/useNow';
import { fmtClock, fmtDuration } from '@/lib/time';
import { useInterval } from '@/lib/timers';
import { useElapsed } from '@/lib/useElapsed';
import styles from './StatusBar.module.css';

const DRAIN_EVERY_MS = 4 * 60 * 1000;
const MIN_BATTERY = 9;

function CallPill({ t0, onRestore }: { t0: number; onRestore(): void }) {
  const secs = useElapsed(t0);
  return (
    <div
      className={styles.callPill}
      onClick={onRestore}
      onPointerDown={(e) => e.stopPropagation()}
      data-testid="call-pill"
    >
      <Icon name="call" size={14} fill />
      <span>{fmtDuration(secs)}</span>
    </div>
  );
}

interface Props {
  tone: StatusTone;
  quick: QuickSettings;
  muted: boolean;
  /** Minimized call: connection time (0 while ringing), or null for no call. */
  callT0: number | null;
  onRestoreCall(): void;
  /** Pull down on the bar opens the shade. */
  onPullDown(): void;
}

export const StatusBar = memo(function StatusBar({
  tone,
  quick: q,
  muted,
  callT0,
  onRestoreCall,
  onPullDown,
}: Props) {
  const now = useNow();
  const [battery, setBattery] = useState(87);
  useInterval(() => setBattery((b) => Math.max(MIN_BATTERY, b - 1)), DRAIN_EVERY_MS);

  const light = tone === 'light';
  const fg = light ? '#ffffff' : '#1f1f1f';

  const onPointerDown = (e: PointerEvent) => {
    const y0 = e.clientY;
    const up = (ev: globalThis.PointerEvent) => {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (ev.clientY - y0 > 20) onPullDown();
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  return (
    <div
      className={styles.bar}
      style={{ color: fg }}
      onPointerDown={onPointerDown}
      data-testid="status-bar"
    >
      <div className={styles.left}>
        <span>{fmtClock(now)}</span>
        {callT0 !== null && <CallPill t0={callT0} onRestore={onRestoreCall} />}
      </div>
      <div className={styles.right}>
        {q.bt && <Icon name="bluetooth" size={17} />}
        {muted && <Icon name="volume_off" size={18} fill />}
        {q.dnd && <Icon name="do_not_disturb_on" size={17} fill />}
        {q.airplane && <Icon name="flight" size={17} fill />}
        {q.wifi && !q.airplane && <Icon name="wifi" size={18} fill />}
        {!q.airplane && <Icon name="signal_cellular_alt" size={18} fill />}
        <div
          className={styles.battery}
          style={{ background: light ? 'rgba(255,255,255,.38)' : 'rgba(0,0,0,.2)' }}
        >
          <div
            className={styles.batteryFill}
            style={{ width: `${battery}%`, background: q.saver ? '#f59e0b' : fg }}
          />
          <span className={styles.batteryText} style={{ color: light ? '#1f1f1f' : '#ffffff' }}>
            {battery}
          </span>
        </div>
      </div>
    </div>
  );
});
