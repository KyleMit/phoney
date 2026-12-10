import {
  useCallback,
  useLayoutEffect,
  useRef,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';

interface DragDelta {
  dx: number;
  dy: number;
}

interface DragEnd extends DragDelta {
  vx: number;
  vy: number;
  isTap: boolean;
  longPressed: boolean;
}

export interface DragOptions<T extends HTMLElement> {
  scale: number;
  axis: 'x' | 'y' | 'both';
  slop?: number;
  longPressMs?: number;
  shouldLongPress?(e: ReactPointerEvent<T>): boolean;
  shouldStart?(e: ReactPointerEvent<T>): boolean;
  onStart?(e: ReactPointerEvent<T>): void;
  onMove?(delta: DragDelta): void;
  onEnd?(result: DragEnd): void;
  onCancel?(): void;
  onLongPress?(): void;
}

interface Sample {
  x: number;
  y: number;
  at: number;
}

interface PressTarget {
  id: number;
  target: Element;
}

interface Gesture extends PressTarget {
  listeners: AbortController;
  timer?: ReturnType<typeof setTimeout>;
}

const VELOCITY_WINDOW_MS = 100;
const cancelledStarts = new WeakSet<PointerEvent>();

function stop(gesture: Gesture, releaseCapture: boolean) {
  clearTimeout(gesture.timer);
  gesture.listeners.abort();
  if (releaseCapture && gesture.target.hasPointerCapture?.(gesture.id)) {
    gesture.target.releasePointerCapture(gesture.id);
  }
}

function record(samples: Sample[], sample: Sample) {
  samples.push(sample);
  const cutoff = sample.at - VELOCITY_WINDOW_MS;
  // Retain the previous point to interpolate at the start of the window.
  while (samples.length > 2 && (samples[1]?.at ?? Infinity) <= cutoff) samples.shift();
}

function velocity(samples: Sample[], end: Sample) {
  const [first, next] = samples;
  if (!first || !next) return { vx: 0, vy: 0 };
  const cutoff = Math.max(first.at, end.at - VELOCITY_WINDOW_MS);
  const elapsed = end.at - cutoff;
  if (elapsed <= 0) return { vx: 0, vy: 0 };

  const fraction = cutoff === first.at ? 0 : (cutoff - first.at) / (next.at - first.at);
  const x = first.x + (next.x - first.x) * fraction;
  const y = first.y + (next.y - first.y) * fraction;
  return { vx: (end.x - x) / elapsed, vy: (end.y - y) / elapsed };
}

/** Track a single pointer, reporting distances and velocity in phone layout pixels. */
export function useDrag<T extends HTMLElement = HTMLElement>(opts: DragOptions<T>) {
  const latest = useRef(opts);
  const active = useRef<Gesture | null>(null);
  const blockedClick = useRef<PressTarget | null>(null);

  useLayoutEffect(() => {
    latest.current = opts;
  });

  useLayoutEffect(
    () => () => {
      if (active.current) stop(active.current, true);
      active.current = null;
    },
    [],
  );

  const cancelGesture = useCallback((releaseCapture: boolean) => {
    const gesture = active.current;
    if (!gesture) return;
    active.current = null;
    blockedClick.current = gesture;
    stop(gesture, releaseCapture);
    latest.current.onCancel?.();
  }, []);
  const cancel = useCallback(() => cancelGesture(true), [cancelGesture]);

  const onPointerDownCapture = (e: ReactPointerEvent<T>) => {
    // A new press clears suppression even if a nested control stops propagation.
    if (!active.current && !cancelledStarts.has(e.nativeEvent) && e.isPrimary !== false) {
      blockedClick.current = null;
    }
  };

  const onPointerDown = (e: ReactPointerEvent<T>) => {
    const { axis, scale, slop = 10, shouldLongPress, shouldStart } = latest.current;
    if (active.current || cancelledStarts.has(e.nativeEvent) || e.isPrimary === false) return;
    if (e.button !== 0 || shouldStart?.(e) === false) return;
    const longPressMs = shouldLongPress?.(e) === false ? undefined : latest.current.longPressMs;

    const id = e.pointerId;
    // Capturing on the surface would retarget a click away from its nested control.
    const target = e.target instanceof Element ? e.target : e.currentTarget;
    const gesture: Gesture = { id, target, listeners: new AbortController() };
    active.current = gesture;

    const sample = (pointer: PointerEvent): Sample => ({
      x: pointer.clientX / scale,
      y: pointer.clientY / scale,
      at: pointer.timeStamp,
    });
    const origin = sample(e.nativeEvent);
    const samples = [origin];
    let moved = false;
    let longPressed = false;

    const advance = (point: Sample): DragDelta | undefined => {
      record(samples, point);
      const dx = point.x - origin.x;
      const dy = point.y - origin.y;
      if (!moved && Math.hypot(dx, dy) > slop) {
        const dominantAxis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (axis !== 'both' && axis !== dominantAxis) {
          // A nested surface may own the other axis for this same pointer.
          cancelGesture(false);
          return;
        }
        moved = true;
        clearTimeout(gesture.timer);
      }
      return { dx: axis === 'y' ? 0 : dx, dy: axis === 'x' ? 0 : dy };
    };

    const handleMove = (pointer: PointerEvent) => {
      if (pointer.pointerId !== id) return;
      const delta = advance(sample(pointer));
      if (delta && moved) latest.current.onMove?.(delta);
    };

    const handleUp = (pointer: PointerEvent) => {
      if (pointer.pointerId !== id) return;
      const point = sample(pointer);
      const delta = advance(point);
      if (!delta) return;
      const { vx, vy } = velocity(samples, point);
      const isTap = !moved && !longPressed && point.at - origin.at < (longPressMs ?? Infinity);
      if (!isTap) blockedClick.current = gesture;
      active.current = null;
      // Keep capture through pointerup so the browser delivers a tap to its original target.
      stop(gesture, false);
      latest.current.onEnd?.({
        ...delta,
        vx: axis === 'y' ? 0 : vx,
        vy: axis === 'x' ? 0 : vy,
        isTap,
        longPressed,
      });
    };

    const handleCancel = (pointer: PointerEvent) => {
      if (pointer.pointerId === id) cancelGesture(false);
    };

    const events = { capture: true, signal: gesture.listeners.signal };
    window.addEventListener(
      'pointerdown',
      (pointer) => {
        if (pointer.pointerId === id) return;
        cancelledStarts.add(pointer);
        cancel();
      },
      events,
    );
    window.addEventListener('pointermove', handleMove, events);
    window.addEventListener('pointerup', handleUp, events);
    window.addEventListener('pointercancel', handleCancel, events);
    window.addEventListener('lostpointercapture', handleCancel, events);

    try {
      target.setPointerCapture(id);
    } catch {
      // Synthetic events have no active browser pointer to capture.
    }

    if (longPressMs !== undefined) {
      gesture.timer = setTimeout(() => {
        longPressed = true;
        latest.current.onLongPress?.();
      }, longPressMs);
    }
    latest.current.onStart?.(e);
  };

  const onClickCapture = (e: ReactMouseEvent<T>) => {
    const blocked = blockedClick.current;
    if (!blocked || e.detail === 0) return;
    if ('pointerId' in e.nativeEvent && e.nativeEvent.pointerId !== blocked.id) return;
    // A touch release can click an overlay that appeared above the captured target.
    blockedClick.current = null;
    e.preventDefault();
    e.stopPropagation();
  };

  return { bind: { onPointerDownCapture, onPointerDown, onClickCapture }, cancel };
}
