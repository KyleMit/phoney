import { memo, useRef, type PointerEvent } from 'react';
import type { AppId } from '../phone/types';
import { AppIcon } from '../AppIcon';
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
export function RecentsScrim() {
  return <div className={styles.scrim} />;
}

/**
 * Recents gestures and labels. Swipe sideways to browse, swipe a card up to
 * close it, tap a card to open it, tap the background to leave.
 */
export const Recents = memo(function Recents(p: Props) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const W = p.phoneWidth;
  const H = p.phoneHeight - NAV_H;
  const stride = recentsStride(W);

  const onPointerDown = (e: PointerEvent) => {
    start.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const g = start.current;
    start.current = null;
    if (!g) return;
    const n = p.running.length;
    if (!n) {
      p.onClose();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const sc = p.scale || 1;
    const dx = (e.clientX - g.x) / sc;
    const dy = (e.clientY - g.y) / sc;
    const rel = (g.x - rect.left) / sc - W / 2;
    const idx = p.focus + Math.round(-rel / stride);
    const card = idx >= 0 && idx < n ? p.running[idx] : undefined;
    if (dy < -50 && Math.abs(dy) > Math.abs(dx)) {
      if (card) p.onDismiss(card);
      return;
    }
    if (Math.abs(dx) > 40) {
      p.onStep(dx > 0 ? 1 : -1);
      return;
    }
    const y = (g.y - rect.top) / sc;
    if (card && y > H * 0.1 && y < H * 0.82) {
      p.onOpen(card);
      return;
    }
    p.onClose();
  };

  const cardW = Math.round(W * RECENTS.scale);
  return (
    <div
      className={styles.touch}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      data-testid="recents"
    >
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
            onPointerUp={(e) => e.stopPropagation()}
          >
            Close all
          </div>
        </div>
      )}
    </div>
  );
});
