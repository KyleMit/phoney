import { useRef } from 'react';
import { useDrag, type DragOptions } from './useDrag';

export type SheetName = 'drawer' | 'shade';

export interface SheetPosition {
  height: number;
  progress: number;
}

export interface SheetSwipe {
  move(dy: number): void;
  end(dy: number, vy: number): void;
  cancel(): void;
}

export function sheetProgress(height: number, dy: number, direction: number) {
  return Math.max(0, Math.min(1, (dy * direction) / height));
}

export function completesSheetSwipe(progress: number, vy: number, direction: number) {
  return progress > 0.35 || (progress > 0 && vy * direction > 0.5);
}

/** A vertical drag that starts tracking only after passing the shared gesture slop. */
export function useSheetSwipe<T extends HTMLElement>({
  scale,
  shouldStart,
  startSwipe,
}: {
  scale: number;
  shouldStart?: DragOptions<T>['shouldStart'];
  startSwipe(): SheetSwipe | undefined;
}) {
  const swipe = useRef<SheetSwipe | undefined>(undefined);
  return useDrag<T>({
    scale,
    axis: 'y',
    shouldStart,
    onStart() {
      swipe.current = undefined;
    },
    onMove({ dy }) {
      swipe.current ??= startSwipe();
      swipe.current?.move(dy);
    },
    onEnd({ dy, vy, isTap }) {
      if (!isTap) (swipe.current ?? startSwipe())?.end(dy, vy);
      swipe.current = undefined;
    },
    onCancel() {
      swipe.current?.cancel();
      swipe.current = undefined;
    },
  });
}
