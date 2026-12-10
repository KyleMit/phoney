import { useCallback, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useDrag } from '@/shell/gestures/useDrag';
import styles from './SheetFrame.module.css';

interface Props {
  title?: string;
  /** Accessible name when the sheet content provides its own visible heading. */
  label?: string;
  closing?: boolean;
  onClose(): void;
  onExited(): void;
  children: ReactNode;
}

function updatePan(scroller: HTMLDivElement) {
  scroller.dataset.pan =
    scroller.scrollHeight <= scroller.clientHeight
      ? 'none'
      : scroller.scrollTop <= 0
        ? 'top'
        : 'scroll';
}

/** WebKit needs a touch gate because it does not support the single-direction pan values. */
function reserveDownwardPull(scroller: HTMLDivElement) {
  let start: Touch | undefined;
  let reserved = false;
  const begin = (e: TouchEvent) => {
    start = scroller.dataset.pan === 'top' && e.touches.length === 1 ? e.touches[0] : undefined;
    reserved = false;
  };
  const move = (e: TouchEvent) => {
    if (!start || e.touches.length !== 1) return;
    if (!reserved) {
      const touch = e.touches[0]!;
      const dx = touch.clientX - start.clientX;
      const dy = touch.clientY - start.clientY;
      if (Math.hypot(dx, dy) <= 6) return;
      if (dy <= Math.abs(dx)) {
        start = undefined;
        return;
      }
      reserved = true;
    }
    if (e.cancelable) e.preventDefault();
  };
  scroller.addEventListener('touchstart', begin, { passive: true });
  scroller.addEventListener('touchmove', move, { passive: false });
  return () => {
    scroller.removeEventListener('touchstart', begin);
    scroller.removeEventListener('touchmove', move);
  };
}

export function SheetFrame({ title, label, closing = false, onClose, onExited, children }: Props) {
  const titleId = useId();
  const layer = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLButtonElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const dragSize = useRef({ height: 1, scale: 1 });
  const finishExit = useRef<(() => void) | null>(null);
  const onExitedRef = useRef(onExited);
  useLayoutEffect(() => {
    onExitedRef.current = onExited;
  }, [onExited]);

  useLayoutEffect(() => {
    const dialog = panel.current!;
    const previous = document.activeElement;
    dialog.focus({ preventScroll: true });
    return () => {
      if (!(previous instanceof HTMLElement) || previous === document.body) return;
      requestAnimationFrame(() => {
        if (!dialog.isConnected && previous.isConnected && document.activeElement === document.body)
          previous.focus({ preventScroll: true });
      });
    };
  }, []);

  useLayoutEffect(() => {
    const body = scroller.current!;
    const children = content.current!;
    updatePan(body);
    const observer =
      typeof ResizeObserver !== 'undefined' && new ResizeObserver(() => updatePan(body));
    if (observer) {
      observer.observe(body);
      observer.observe(children);
    }
    const releaseTouchGate =
      typeof CSS !== 'undefined' && !CSS.supports('touch-action', 'pan-down')
        ? reserveDownwardPull(body)
        : undefined;
    return () => {
      if (observer) observer.disconnect();
      releaseTouchGate?.();
    };
  }, []);

  const move = (dy: number) => {
    const el = layer.current!;
    const { height, scale } = dragSize.current;
    const offset = Math.max(0, dy / scale);
    el.dataset.drag = 'active';
    el.style.setProperty('--sheet-offset', `${offset}px`);
    el.style.setProperty('--sheet-opacity', String(Math.max(0, 1 - offset / height)));
  };

  const spring = () => {
    const el = layer.current!;
    if (closing || el.dataset.drag !== 'active') return;
    el.dataset.drag = 'spring';
    el.style.removeProperty('--sheet-offset');
    el.style.removeProperty('--sheet-opacity');
  };

  const { bind, cancel } = useDrag<HTMLDivElement>({
    scale: 1,
    axis: 'y',
    shouldStart(e) {
      const body = scroller.current!;
      return (
        !closing && !(e.target instanceof Node && body.contains(e.target) && body.scrollTop > 0)
      );
    },
    onStart() {
      const el = panel.current!;
      dragSize.current = {
        height: el.offsetHeight || 1,
        scale: el.getBoundingClientRect().width / el.offsetWidth || 1,
      };
    },
    onMove({ dy }) {
      if (dy > 0 || layer.current?.dataset.drag === 'active') move(dy);
    },
    onEnd({ dy, vy, isTap }) {
      if (isTap) return;
      const { height, scale } = dragSize.current;
      if (dy > 0 && (dy / scale > height / 3 || vy / scale > 0.5)) {
        move(dy);
        onClose();
      } else {
        spring();
      }
    },
    onCancel: spring,
  });

  const finish = useCallback(() => finishExit.current?.(), []);
  useLayoutEffect(() => {
    const el = layer.current!;
    if (!closing) {
      if (el.hasAttribute('data-closing')) {
        delete el.dataset.closing;
        delete el.dataset.drag;
        el.style.removeProperty('--sheet-offset');
        el.style.removeProperty('--sheet-opacity');
      }
      return;
    }

    // Sample the actual position so closing also reverses an in-flight open or drag.
    const style = getComputedStyle(panel.current!);
    el.style.setProperty('--sheet-close-transform', style.transform);
    panel.current!.style.setProperty('--sheet-close-opacity', style.opacity);
    scrim.current!.style.setProperty(
      '--sheet-close-opacity',
      getComputedStyle(scrim.current!).opacity,
    );
    el.dataset.closing = '';
    cancel();

    finishExit.current = () => {
      finishExit.current = null;
      onExitedRef.current();
    };
    // A backgrounded app pauses CSS animations, so it may never dispatch animationend.
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const fallback = window.setTimeout(finish, reduced ? 200 : 250);
    return () => {
      window.clearTimeout(fallback);
      finishExit.current = null;
    };
  }, [cancel, closing, finish]);

  return (
    <div ref={layer} className={styles.layer} aria-hidden={closing || undefined}>
      <button
        ref={scrim}
        type="button"
        className={styles.scrim}
        tabIndex={-1}
        aria-label="Dismiss sheet"
        disabled={closing}
        onClick={onClose}
        data-testid="crew-scrim"
      />
      <div
        ref={panel}
        {...bind}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : (label ?? 'Crew options')}
        tabIndex={-1}
        inert={closing}
        onAnimationEnd={(e) => {
          if (
            closing &&
            e.currentTarget === e.target &&
            e.animationName === getComputedStyle(e.currentTarget).animationName
          )
            finish();
        }}
        data-testid="crew-sheet"
      >
        <div className={styles.handleArea} aria-hidden="true" data-testid="crew-sheet-handle">
          <span className={styles.handle} />
        </div>
        {title && (
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
        )}
        <div
          ref={scroller}
          className={styles.scroller}
          onScroll={(e) => updatePan(e.currentTarget)}
          data-testid="crew-sheet-content"
        >
          <div ref={content} className={styles.content}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
