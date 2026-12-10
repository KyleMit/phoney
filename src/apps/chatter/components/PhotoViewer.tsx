import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from 'react';
import { Icon } from '@/shell/Icon';
import { useDrag } from '@/shell/gestures/useDrag';
import { useTimeouts } from '@/lib/timers';
import { PEOPLE, type ChatId } from '../data/people';
import { useLightStatusBar } from '../hooks';
import { fmtTime, type PhotoMsg } from '../model';
import { Avatar } from './Avatar';
import { containDialogFocus } from './dialogFocus';
import { useMediaScale } from './useMediaScale';
import styles from './PhotoViewer.module.css';

export type PhotoAction = 'react' | 'reply';

export interface PhotoViewerHandle {
  close(): void;
}

interface Props {
  ref?: Ref<PhotoViewerHandle>;
  photo: PhotoMsg;
  source: HTMLElement;
  chat: ChatId;
  sb: number;
  onClose(action?: PhotoAction): void;
}

const OPEN_MS = 260;
const SWIPE_PX = 120;
const DOUBLE_TAP_MS = 300;
const ZOOM = 1.75;
const PHONE_EASE = 'cubic-bezier(.2,.8,.2,1)';

function reducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function thumbnailOrigin(source: HTMLElement, target: HTMLElement) {
  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const scroller = source.closest('[data-testid="thread"]')?.getBoundingClientRect();
  if (!source.isConnected || !from.width || !to.width || !to.height) return;
  if (scroller && (from.bottom <= scroller.top || from.top >= scroller.bottom)) return;
  const scale = to.width / target.offsetWidth;
  const x = (from.left - to.left) / scale;
  const y = (from.top - to.top) / scale;
  return `translate(${x}px, ${y}px) scale(${from.width / to.width}, ${from.height / to.height})`;
}

function photoTime(at: number) {
  const date = new Date(at);
  return `${date.toLocaleDateString(undefined, { weekday: 'long' })} ${fmtTime(date)}`;
}

/** The full-screen copy opens from and returns to the same rendered thumbnail. */
export function PhotoViewer({ ref, photo, source, chat, sb, onClose }: Props) {
  useLightStatusBar();
  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const activeMotion = useRef<Animation | undefined>(undefined);
  const touchOnPhoto = useRef(false);
  const lastTap = useRef(-Infinity);
  const ending = useRef(false);
  const timers = useTimeouts();
  const scale = useMediaScale(root);
  const [zoomed, setZoomed] = useState(false);
  const [closing, setClosing] = useState(false);

  useLayoutEffect(() => {
    const image = picture.current;
    const container = frame.current;
    const scrim = backdrop.current;
    if (!image || !container || !scrim) return;
    closeButton.current?.focus({ preventScroll: true });
    const quiet = reducedMotion();
    const origin = quiet ? undefined : thumbnailOrigin(source, container);
    const duration = quiet ? 120 : OPEN_MS;
    const photoMotion = image.animate?.(
      origin
        ? [
            { transform: origin, borderRadius: '18px' },
            { transform: 'none', borderRadius: '0px' },
          ]
        : [{ opacity: 0 }, { opacity: 1 }],
      { duration, easing: PHONE_EASE },
    );
    const shadeMotion = scrim.animate?.([{ opacity: 0 }, { opacity: 1 }], {
      duration,
      easing: PHONE_EASE,
    });
    activeMotion.current = photoMotion;
    return () => {
      activeMotion.current?.cancel();
      shadeMotion?.cancel();
    };
  }, [source]);

  const animateImage = (transform: string, radius = '0px', duration = 200) => {
    const image = picture.current;
    if (!image) return;
    const style = window.getComputedStyle(image);
    const from = { transform: style.transform, borderRadius: style.borderRadius };
    activeMotion.current?.cancel();
    image.style.transform = transform;
    image.style.borderRadius = radius;
    activeMotion.current = image.animate?.([from, { transform, borderRadius: radius }], {
      duration,
      easing: PHONE_EASE,
    });
  };

  const close = (action?: PhotoAction) => {
    if (ending.current) return;
    ending.current = true;
    const image = picture.current;
    const container = frame.current;
    const scrim = backdrop.current;
    if (!image?.animate || !container || !scrim) {
      onClose(action);
      return;
    }
    setClosing(true);
    const quiet = reducedMotion();
    const duration = quiet ? 120 : OPEN_MS;
    const origin = quiet ? undefined : thumbnailOrigin(source, container);
    if (origin) animateImage(origin, '18px', duration);
    else {
      image.style.opacity = '0';
      image.animate([{ opacity: 1 }, { opacity: 0 }], { duration });
    }
    const opacity = window.getComputedStyle(scrim).opacity;
    scrim.style.opacity = '0';
    scrim.animate([{ opacity }, { opacity: 0 }], { duration, easing: PHONE_EASE });
    timers.set(() => onClose(action), duration);
  };

  useImperativeHandle(ref, () => ({ close }));

  const transformFor = (isZoomed: boolean, dy = 0) => {
    const down = Math.max(0, dy);
    const dragScale = 1 - 0.16 * Math.min(1, down / 240);
    const centerOffset = (1 - ZOOM) * 50;
    const zoom = isZoomed ? `translate(${centerOffset}%, ${centerOffset}%) ` : '';
    return `translateY(${down}px) ${zoom}scale(${(isZoomed ? ZOOM : 1) * dragScale})`;
  };

  const reset = () => {
    if (backdrop.current) backdrop.current.style.opacity = '1';
    animateImage(transformFor(zoomed));
  };

  const toggleZoom = () => {
    animateImage(transformFor(!zoomed), '0px', reducedMotion() ? 0 : 200);
    setZoomed(!zoomed);
  };

  const { bind } = useDrag({
    scale,
    axis: 'y',
    shouldStart: (event) =>
      !ending.current &&
      event.target instanceof Element &&
      !event.target.closest('button:not([data-photo-surface])') &&
      activeMotion.current?.playState !== 'running',
    onStart: (event) => {
      touchOnPhoto.current =
        event.target instanceof Element && Boolean(event.target.closest('[data-photo-surface]'));
    },
    onMove: ({ dy }) => {
      if (picture.current) picture.current.style.transform = transformFor(zoomed, dy);
      if (backdrop.current)
        backdrop.current.style.opacity = String(1 - Math.min(0.66, Math.max(0, dy) / 320));
    },
    onEnd({ dy, vy, isTap }) {
      if (isTap) {
        if (!touchOnPhoto.current) return;
        const now = performance.now();
        if (now - lastTap.current < DOUBLE_TAP_MS) {
          lastTap.current = -Infinity;
          toggleZoom();
        } else lastTap.current = now;
      } else if (dy >= SWIPE_PX || (dy > 36 && vy > 0.5)) close();
      else reset();
    },
    onCancel: reset,
  });

  const sender = photo.from === 'me' ? 'me' : (photo.who ?? chat);
  const style = { '--photo-sb': `${sb}px` } as CSSProperties;
  return (
    <section
      {...bind}
      ref={root}
      className={styles.viewer}
      style={style}
      role="dialog"
      aria-label="Photo viewer"
      aria-modal="true"
      onKeyDown={containDialogFocus}
      data-testid="photo-viewer"
      data-zoomed={zoomed || undefined}
    >
      <div ref={backdrop} className={styles.backdrop} />
      <div ref={frame} className={styles.frame}>
        <button
          ref={picture}
          type="button"
          className={styles.picture}
          style={{ background: photo.bg }}
          aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
          disabled={closing}
          data-photo-surface=""
          onClick={(event) => {
            if (event.detail === 0) toggleZoom();
          }}
        >
          <span className={styles.subject} aria-hidden="true">
            {photo.emoji}
          </span>
          <span className={styles.corner} aria-hidden="true">
            {photo.emoji2}
          </span>
        </button>
      </div>
      <header className={`${styles.top} ${closing ? styles.hide : ''}`} inert={closing}>
        <button
          ref={closeButton}
          type="button"
          className={styles.close}
          aria-label="Close photo"
          onClick={() => close()}
        >
          <Icon name="close" size={28} />
        </button>
        <Avatar id={sender} size={34} />
        <div>
          <div className={styles.name}>{sender === 'me' ? 'You' : PEOPLE[sender].name}</div>
          <div className={styles.time}>{photoTime(photo.at)}</div>
        </div>
      </header>
      <footer className={`${styles.actions} ${closing ? styles.hide : ''}`} inert={closing}>
        <button type="button" onClick={() => close('react')}>
          <Icon name="add_reaction" size={22} />
          React
        </button>
        <button type="button" onClick={() => close('reply')}>
          <Icon name="reply" size={22} />
          Reply
        </button>
      </footer>
    </section>
  );
}
