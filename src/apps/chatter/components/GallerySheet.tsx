import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@/shell/Icon';
import { usePhone } from '@/shell/phone/context';
import { useTimeouts } from '@/lib/timers';
import { completesSheetSwipe, sheetProgress } from '@/shell/gestures/sheetSwipe';
import { useDrag } from '@/shell/gestures/useDrag';
import { SCENES } from '../data/media';
import { containDialogFocus } from './dialogFocus';
import { useMediaScale } from './useMediaScale';
import styles from './GallerySheet.module.css';

interface Props {
  onSend(picked: readonly number[]): void;
  onClose(): void;
}

/** The gallery uses the same pretend scenes as the camera. A tap only selects a tile. */
export function GallerySheet({ onSend, onClose }: Props) {
  const phone = usePhone();
  const sheet = useRef<HTMLElement>(null);
  const scale = useMediaScale(sheet);
  useLayoutEffect(() => {
    sheet.current?.focus({ preventScroll: true });
  }, []);
  const [picked, setPicked] = useState<readonly number[]>([]);
  const [position, setPosition] = useState<{
    offset: number;
    progress: number;
    phase: 'dragging' | 'settled' | 'closing';
  } | null>(null);
  const closing = useRef(false);
  const timers = useTimeouts();
  const height = () => sheet.current?.offsetHeight || 1;
  const settle = () =>
    setPosition((current) =>
      current?.phase === 'dragging' ? { offset: 0, progress: 0, phase: 'settled' } : current,
    );
  const dismiss = () => {
    if (closing.current) return;
    closing.current = true;
    setPosition({ offset: height(), progress: 1, phase: 'closing' });
    timers.set(
      onClose,
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 120 : 280,
    );
  };
  const { bind } = useDrag({
    scale,
    axis: 'y',
    shouldStart: () => !closing.current,
    onMove: ({ dy }) =>
      setPosition({
        offset: Math.max(0, dy),
        progress: sheetProgress(height(), dy, 1),
        phase: 'dragging',
      }),
    onEnd({ dy, vy, isTap }) {
      if (!isTap && completesSheetSwipe(sheetProgress(height(), dy, 1), vy, 1)) dismiss();
      else settle();
    },
    onCancel: settle,
  });
  const pick = (id: number) => {
    phone.sound('tap');
    setPicked((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };
  const style = {
    '--gallery-drag': `${position?.offset ?? 0}px`,
    '--gallery-open': 1 - (position?.progress ?? 0),
  } as CSSProperties;

  return (
    <div
      className={[styles.overlay, position && styles[position.phase]].filter(Boolean).join(' ')}
      style={style}
      inert={position?.phase === 'closing'}
    >
      <button
        type="button"
        className={styles.scrim}
        tabIndex={-1}
        aria-label="Close gallery"
        onClick={dismiss}
      />
      <section
        {...bind}
        ref={sheet}
        className={styles.sheet}
        role="dialog"
        aria-label="Gallery"
        aria-modal="true"
        tabIndex={-1}
        onKeyDown={containDialogFocus}
        data-testid="gallery"
      >
        <div className={styles.grip} aria-hidden="true" />
        <h2 className={styles.title}>Gallery</h2>
        <div className={styles.grid}>
          {SCENES.map((scene, id) => {
            const order = picked.indexOf(id) + 1;
            return (
              <button
                key={id}
                type="button"
                className={styles.tile}
                style={{ background: scene.bg }}
                aria-label={`Photo ${id + 1}`}
                aria-pressed={order > 0}
                onClick={() => pick(id)}
              >
                <span aria-hidden="true">{scene.e}</span>
                <span className={styles.badge} aria-hidden="true">
                  {order || ''}
                </span>
              </button>
            );
          })}
        </div>
        <div className={styles.footer}>
          <button
            type="button"
            className={styles.send}
            disabled={!picked.length}
            onClick={() => onSend(picked)}
          >
            <Icon name="send" size={22} fill />
            {picked.length ? `Send ${picked.length}` : 'Send'}
          </button>
        </div>
      </section>
    </div>
  );
}
