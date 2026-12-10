import { memo, useEffect, useRef, useState } from 'react';
import type { AppId } from '../phone/types';
import { AppIcon } from '../AppIcon';
import { useDrag } from '../gestures/useDrag';
import { NAV_H, RECENTS } from '../layout';
import { APPS } from '@/apps/registry';
import { recentsStride } from './placement';
import styles from './Recents.module.css';

interface Props {
  running: readonly AppId[];
  focus: number;
  dismissing: AppId | '*' | null;
  phoneWidth: number;
  phoneHeight: number;
  /** Device-frame scale (pointer deltas are divided by it). */
  scale: number;
  onOpen(id: AppId): void;
  onDismiss(id: AppId): void;
  onStep(delta: number): void;
  onClose(): void;
  onCloseAll(): void;
}

/** Scrim behind the cards (the cards themselves are the app layers, transformed). */
export function RecentsScrim({ open }: { open: boolean }) {
  const [retained, setRetained] = useState(open);
  if (open && !retained) setRetained(true);

  useEffect(() => {
    if (open || !retained) return;
    const timeout = setTimeout(() => setRetained(false), 250);
    return () => clearTimeout(timeout);
  }, [open, retained]);

  if (!retained) return null;
  return (
    <div
      className={open ? styles.scrim : `${styles.scrim} ${styles.scrimClosing}`}
      aria-hidden="true"
    />
  );
}

/**
 * Recents gestures and labels. Swipe sideways to browse, swipe a card up to
 * close it, tap a card to open it, tap the background to leave.
 */
export const Recents = memo(function Recents(p: Props) {
  const start = useRef({ x: 0, y: 0 });
  const W = p.phoneWidth;
  const H = p.phoneHeight - NAV_H;
  const stride = recentsStride(W);

  const { bind } = useDrag({
    scale: p.scale,
    axis: 'both',
    onStart(e) {
      const rect = e.currentTarget.getBoundingClientRect();
      start.current = {
        x: (e.clientX - rect.left) / p.scale,
        y: (e.clientY - rect.top) / p.scale,
      };
    },
    onEnd({ dx, dy, isTap }) {
      if (!p.running.length) {
        if (isTap) p.onClose();
        return;
      }
      const { x, y } = start.current;
      const idx = p.focus + Math.round((W / 2 - x) / stride);
      const card = p.running[idx];
      if (dy < -50 && Math.abs(dy) > Math.abs(dx)) {
        if (card) p.onDismiss(card);
      } else if (Math.abs(dx) > 40) {
        p.onStep(dx > 0 ? 1 : -1);
      } else if (isTap) {
        if (card && y > H * 0.1 && y < H * 0.82) p.onOpen(card);
        else p.onClose();
      }
    },
  });

  const cardW = Math.round(W * RECENTS.scale);
  return (
    <div className={styles.touch} {...bind} data-testid="recents">
      {p.running.map((id, i) => {
        const offset = i - p.focus;
        const gone = Math.abs(offset) > 2 || p.dismissing === id || p.dismissing === '*';
        return (
          <div
            key={id}
            className={styles.label}
            style={{
              left: Math.round(W / 2 - offset * stride - W * (RECENTS.scale / 2)),
              top: Math.round(H * 0.15 - 40),
              width: cardW,
              opacity: gone ? 0 : 1,
            }}
          >
            <AppIcon app={id} size={28} />
            <div>{APPS[id].name}</div>
          </div>
        );
      })}
      {p.running.length === 0 && <div className={styles.empty}>No recent apps</div>}
      {p.running.length > 0 && (
        <div className={styles.closeAllWrap}>
          <div
            className={styles.closeAll}
            onClick={p.onCloseAll}
            onPointerDown={(e) => e.stopPropagation()}
          >
            Close all
          </div>
        </div>
      )}
    </div>
  );
});
