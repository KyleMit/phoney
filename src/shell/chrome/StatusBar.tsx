import { memo } from 'react';
import type { StatusTone } from '../phone/types';
import type { QuickSettings } from '../hooks/useQuickSettings';
import { useBattery } from '../hooks/useBattery';
import { Icon } from '../Icon';
import { useDrag } from '../gestures/useDrag';
import { useNow } from '@/lib/useNow';
import { fmtClock, fmtDuration } from '@/lib/time';
import { useElapsed } from '@/lib/useElapsed';
import styles from './StatusBar.module.css';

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
  scale: number;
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
  scale,
  quick: q,
  muted,
  callT0,
  onRestoreCall,
  onPullDown,
}: Props) {
  const now = useNow();
  const { level, charging } = useBattery();

  const light = tone === 'light';
  const fg = light ? '#ffffff' : '#1f1f1f';
  const batteryFill = q.saver ? '#f59e0b' : charging ? '#5fd38d' : fg;
  const batteryText = light || charging ? '#1f1f1f' : '#ffffff';

  const { bind } = useDrag({
    scale,
    axis: 'both',
    onEnd({ dy }) {
      if (dy > 20) onPullDown();
    },
  });

  return (
    <div className={styles.bar} style={{ color: fg }} {...bind} data-testid="status-bar">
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
            style={{ width: `${level}%`, background: batteryFill }}
          />
          <span
            className={
              charging ? `${styles.batteryText} ${styles.batteryCharging}` : styles.batteryText
            }
            style={{ color: batteryText }}
          >
            {charging && <Icon name="bolt" size={11} fill className={styles.batteryBolt} />}
            {level}
          </span>
        </div>
      </div>
    </div>
  );
});
