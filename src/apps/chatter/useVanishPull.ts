import { useEffect, useRef, useState, type RefObject } from 'react';
import { useDrag } from '@/shell/gestures/useDrag';

const VANISH_PULL_PX = 96;

export function useVanishPull(
  scroller: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  onComplete: () => void,
) {
  const [atBottom, setAtBottom] = useState(true);
  const [progress, setProgress] = useState(0);
  const scale = useRef(1);
  const { bind, cancel } = useDrag<HTMLDivElement>({
    axis: 'y',
    scale: 1,
    shouldStart() {
      return enabled && (scroller.current?.scrollTop ?? -2) >= -1;
    },
    onStart(event) {
      const root = event.currentTarget;
      scale.current = root.getBoundingClientRect().width / root.offsetWidth || 1;
    },
    onMove({ dy }) {
      setProgress(Math.min(1, Math.max(0, -dy / scale.current / VANISH_PULL_PX)));
    },
    onEnd({ dy, isTap }) {
      setProgress(0);
      if (!isTap && enabled && -dy / scale.current >= VANISH_PULL_PX) onComplete();
    },
    onCancel: () => setProgress(0),
  });

  useEffect(() => {
    if (!enabled) cancel();
  }, [cancel, enabled]);

  return {
    bind,
    progress,
    available: enabled && atBottom,
    onScroll() {
      setAtBottom((scroller.current?.scrollTop ?? -2) >= -1);
    },
  };
}
