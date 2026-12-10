import { useCallback, useEffect, useRef, type PointerEvent } from 'react';
import { Icon } from '@/shell/Icon';
import { useAppVisible, usePhone } from '@/shell/phone/context';
import styles from './Composer.module.css';

const HOLD_MS = 1500;
const TAP_MS = 140;
const MAX_SCALE = 3.5;
const TICKS = [
  { scale: 1.5, sound: 'nav' },
  { scale: 2.5, sound: 'tap' },
  { scale: 3.5, sound: 'key' },
] as const;

function scaleAt(elapsedMs: number) {
  const progress = Math.min(1, elapsedMs / HOLD_MS);
  return 1 + ((MAX_SCALE - 1) * (1 - Math.cos(Math.PI * progress))) / 2;
}

interface Hold {
  id: number;
  start: number;
  frame: number;
  nextTick: number;
}

function inside(event: PointerEvent<HTMLButtonElement>) {
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return (
    event.clientX >= left &&
    event.clientX <= right &&
    event.clientY >= top &&
    event.clientY <= bottom
  );
}

interface Props {
  quick: string;
  hasDraft: boolean;
  onSend(): void;
  onQuick(scale?: number): void;
}

export function ComposerSend({ quick, hasDraft, onSend, onQuick }: Props) {
  const phone = usePhone();
  const visible = useAppVisible();
  const hold = useRef<Hold | null>(null);
  const preview = useRef<HTMLSpanElement>(null);

  const cancel = useCallback(() => {
    if (hold.current) cancelAnimationFrame(hold.current.frame);
    hold.current = null;
    preview.current?.removeAttribute('data-visible');
  }, []);

  useEffect(() => {
    const stopIfHidden = () => {
      if (!visible || document.hidden || hasDraft) cancel();
    };
    stopIfHidden();
    document.addEventListener('visibilitychange', stopIfHidden);
    return () => {
      document.removeEventListener('visibilitychange', stopIfHidden);
      cancel();
    };
  }, [cancel, hasDraft, visible]);

  const start = (event: PointerEvent<HTMLButtonElement>) => {
    if (hasDraft || !visible || document.hidden || event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const gesture = { id: event.pointerId, start: performance.now(), frame: 0, nextTick: 0 };
    hold.current = gesture;
    const animate = () => {
      if (hold.current !== gesture) return;
      const elapsed = performance.now() - gesture.start;
      const scale = scaleAt(elapsed);
      const element = preview.current;
      if (element && elapsed >= TAP_MS) {
        element.setAttribute('data-visible', '');
        element.style.setProperty('--grown', String(scale));
        element.style.setProperty('--rise', `${(-48 * (scale - 1)) / (MAX_SCALE - 1)}px`);
        element.style.setProperty('--tilt', `${Math.sin(elapsed / 64) * 6}deg`);
      }
      while (TICKS[gesture.nextTick] && scale >= TICKS[gesture.nextTick]!.scale) {
        phone.sound(TICKS[gesture.nextTick]!.sound);
        phone.vibrate(10);
        gesture.nextTick++;
      }
      if (scale < MAX_SCALE) gesture.frame = requestAnimationFrame(animate);
    };
    gesture.frame = requestAnimationFrame(animate);
  };

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    if (hold.current?.id === event.pointerId && !inside(event)) cancel();
  };

  const finish = (event: PointerEvent<HTMLButtonElement>) => {
    const gesture = hold.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    const elapsed = performance.now() - gesture.start;
    cancel();
    if (visible && !document.hidden && !hasDraft && inside(event)) {
      onQuick(elapsed >= TAP_MS ? scaleAt(elapsed) : undefined);
    }
  };

  return (
    <button
      type="button"
      className={`${styles.send} ${hasDraft ? styles.sendDraft : ''}`}
      aria-label={hasDraft ? 'Send' : 'Quick reaction'}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onClick={(event) => {
        if (hasDraft) onSend();
        // Pointer gestures send on release. Keyboard and assistive clicks have no pointer.
        else if (event.detail === 0) onQuick();
      }}
    >
      <span className={styles.quick} aria-hidden="true">
        <span key={quick} className={styles.quickGlyph}>
          {quick}
        </span>
      </span>
      <span className={styles.sendArrow} aria-hidden="true">
        <Icon name="send" size={30} fill />
      </span>
      <span ref={preview} className={styles.quickPreview} aria-hidden="true">
        {quick}
      </span>
    </button>
  );
}
