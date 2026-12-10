import { useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@/shell/Icon';
import { usePhone } from '@/shell/phone/context';
import { useTimeouts } from '@/lib/timers';
import { completesSheetSwipe, sheetProgress } from '@/shell/gestures/sheetSwipe';
import { useDrag } from '@/shell/gestures/useDrag';
import { SCENES } from '../data/media';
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
  const [picked, setPicked] = useState<readonly number[]>([]);
  const [position, setPosition] = useState<{
    offset: number;
    progress: number;
    closing?: true;
  } | null>(null);
  const closing = useRef(false);
  const timers = useTimeouts();
  const height = () => sheet.current?.offsetHeight || 1;
  const dismiss = () => {
    if (closing.current) return;
    closing.current = true;
    setPosition({ offset: height(), progress: 1, closing: true });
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
      setPosition({ offset: Math.max(0, dy), progress: sheetProgress(height(), dy, 1) }),
    onEnd({ dy, vy, isTap }) {
      if (!isTap && completesSheetSwipe(sheetProgress(height(), dy, 1), vy, 1)) dismiss();
      else setPosition(null);
    },
    onCancel: () => setPosition(null),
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
      className={`${styles.overlay} ${position?.closing ? styles.closing : ''}`}
      style={style}
      inert={position?.closing}
    >
      <button type="button" className={styles.scrim} aria-label="Close gallery" onClick={dismiss} />
      <section
        {...bind}
        ref={sheet}
        className={`${styles.sheet} ${position && !position.closing ? styles.dragging : ''}`}
        role="dialog"
        aria-label="Gallery"
        aria-modal="true"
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
