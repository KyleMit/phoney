import { memo, useEffect, useRef, useState } from 'react';
import type { AppId } from '../phone/types';
import { AppIcon } from '../AppIcon';
import { useDrag } from '../gestures/useDrag';
import { NAV_H, RECENTS } from '../layout';
import { APPS } from '@/apps/registry';
import { RECENTS_DISMISS_SHIFT, recentsStride, type RecentDrag } from './placement';
import styles from './Recents.module.css';

interface Props {
  running: readonly AppId[];
  focus: number;
  dismissing: AppId | '*' | null;
  recentDrag: RecentDrag | null;
  phoneWidth: number;
  phoneHeight: number;
  /** Device-frame scale (pointer deltas are divided by it). */
  scale: number;
  onDrag(value: RecentDrag | null): void;
  onOpen(id: AppId): void;
  onDismiss(id: AppId): void;
  onStep(delta: number): void;
  onClose(): void;
  onCloseAll(): void;
}

function dominantAxis(dx: number, dy: number) {
  return Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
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
  const start = useRef<{ card?: AppId; axis?: 'x' | 'y' } | null>(null);
  const W = p.phoneWidth;
  const H = p.phoneHeight - NAV_H;
  const stride = recentsStride(W);
  const clearDrag = () => {
    start.current = null;
    p.onDrag(null);
  };

  const { bind } = useDrag({
    scale: p.scale,
    axis: 'both',
    onStart(e) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - rect.left) / p.scale;
      const y = (e.clientY - rect.top) / p.scale;
      const idx = p.focus + Math.round((W / 2 - x) / stride);
      const card = p.running[idx];
      const canPick = card !== p.dismissing && p.dismissing !== '*';
      start.current = {
        card: canPick && y > H * 0.1 && y < H * 0.82 ? card : undefined,
      };
    },
    onMove({ dx, dy }) {
      const gesture = start.current;
      if (!gesture) return;
      gesture.axis ??= dominantAxis(dx, dy);
      const { card } = gesture;
      if (gesture.axis === 'y' && card && p.running.includes(card)) {
        p.onDrag({ id: card, dy: Math.min(0, dy) });
      }
    },
    onEnd({ dx, dy, vy, isTap }) {
      const gesture = start.current;
      clearDrag();
      if (!gesture) return;
      const { card } = gesture;
      if (isTap) {
        if (card && p.running.includes(card)) p.onOpen(card);
        else p.onClose();
        return;
      }
      if ((gesture.axis ?? dominantAxis(dx, dy)) === 'x') {
        if (p.running.length && Math.abs(dx) > 40) p.onStep(dx > 0 ? 1 : -1);
      } else if (card && p.running.includes(card) && dy < 0 && (dy < -50 || vy < -0.5)) {
        p.onDismiss(card);
      }
    },
    onCancel: clearDrag,
  });

  const cardW = Math.round(W * RECENTS.scale);
  return (
    <div className={styles.touch} {...bind} data-testid="recents">
      {p.running.map((id, i) => {
        const offset = i - p.focus;
        const dismissing = p.dismissing === id || p.dismissing === '*';
        const drag = !dismissing && p.recentDrag?.id === id ? p.recentDrag : null;
        let dy = 0;
        if (dismissing) dy = (H * RECENTS_DISMISS_SHIFT) / 100;
        else if (drag) dy = drag.dy;

        return (
          <div
            key={id}
            className={drag ? `${styles.label} ${styles.labelTracking}` : styles.label}
            style={{
              left: Math.round(W / 2 - offset * stride - W * (RECENTS.scale / 2)),
              top: Math.round(H * 0.15 - 40),
              width: cardW,
              opacity: dismissing || Math.abs(offset) > 2 ? 0 : 1,
              transform: `translateY(${dy}px)`,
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
