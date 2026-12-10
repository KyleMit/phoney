import { useCallback, useId, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { Icon } from '@/shell/Icon';
import { useDrag } from '@/shell/gestures/useDrag';
import { MEMBERS } from '../data/members';
import { channelTitle } from '../model';
import type { Channel, LinkCard, Message, PictureSource, ReactionEffect } from '../types';
import { ReactionPills } from './ReactionPills';
import styles from './PictureViewer.module.css';

interface Props {
  entry: { channel: Channel; message: Message };
  sb: number;
  source?: PictureSource;
  closing: boolean;
  covered: boolean;
  mine: readonly string[] | undefined;
  effect?: ReactionEffect;
  onClose(): void;
  onExited(): void;
  onReact(mid: string, emoji: string): void;
  onPick(mid: string): void;
}

const CLOSE_MS = 250;
const REDUCED_CLOSE_MS = 150;

function layoutScale(element: HTMLElement, rect = element.getBoundingClientRect()): number {
  const width = element.offsetWidth;
  return width && rect.width ? rect.width / width : 1;
}

function pictureOrigin(source: DOMRect | undefined, layer: HTMLElement, frame: HTMLElement) {
  if (!source || !(source.width > 0 && source.height > 0)) return;
  const screen = layer.getBoundingClientRect();
  const target = frame.getBoundingClientRect();
  if (
    !target.width ||
    !target.height ||
    source.left >= screen.right ||
    source.right <= screen.left ||
    source.top >= screen.bottom ||
    source.bottom <= screen.top
  ) {
    return;
  }

  const scale = layoutScale(layer, screen);
  const x = (source.left - target.left + (source.width - target.width) / 2) / scale;
  const y = (source.top - target.top + (source.height - target.height) / 2) / scale;
  return `translate(${x}px, ${y}px) scale(${source.width / target.width}, ${source.height / target.height})`;
}

export function PictureViewer(p: Props) {
  const { card } = p.entry.message;
  return card ? <ViewerPanel {...p} card={card} /> : null;
}

function ViewerPanel({
  entry: { channel, message },
  card,
  sb,
  source,
  closing,
  covered,
  mine,
  effect,
  onClose,
  onExited,
  onReact,
  onPick,
}: Props & { card: LinkCard }) {
  const title = useId();
  const layer = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const focused = useRef<HTMLElement>(null);
  const scale = useRef(1);
  const exit = useRef<(() => void) | null>(null);
  const latestExited = useRef(onExited);
  const inactive = closing || covered;

  useLayoutEffect(() => {
    latestExited.current = onExited;
  }, [onExited]);

  useLayoutEffect(() => {
    const viewer = panel.current!;
    const previous = document.activeElement;
    return () => {
      if (!(previous instanceof HTMLElement) || previous === document.body) return;
      requestAnimationFrame(() => {
        if (!viewer.isConnected && previous.isConnected && document.activeElement === document.body)
          previous.focus({ preventScroll: true });
      });
    };
  }, []);

  useLayoutEffect(() => {
    if (inactive) return;
    const target = focused.current?.isConnected ? focused.current : closeButton.current;
    target?.focus({ preventScroll: true });
  }, [inactive]);

  useLayoutEffect(() => {
    const el = layer.current!;
    const origin = pictureOrigin(source?.rect, el, frame.current!);
    if (!origin) return;
    el.style.setProperty('--picture-origin', origin);
    el.style.setProperty('--picture-source-radius', '16px');
    el.style.setProperty('--picture-open-opacity', '1');
    return () => {
      el.style.removeProperty('--picture-origin');
      el.style.removeProperty('--picture-source-radius');
      el.style.removeProperty('--picture-open-opacity');
    };
  }, [source]);

  const pull = (dy: number) => {
    const el = layer.current!;
    const y = Math.max(0, dy / scale.current);
    const progress = Math.min(y / 280, 1);
    el.dataset.drag = 'active';
    el.style.setProperty('--picture-pull', `translateY(${y}px) scale(${1 - 0.15 * progress})`);
    el.style.setProperty('--picture-shade', String(1 - 0.55 * progress));
  };

  const spring = () => {
    const el = layer.current!;
    if (closing || el.dataset.drag !== 'active') return;
    el.dataset.drag = 'spring';
    el.style.removeProperty('--picture-pull');
    el.style.removeProperty('--picture-shade');
  };

  const { bind, cancel } = useDrag<HTMLDivElement>({
    scale: 1,
    axis: 'y',
    shouldStart(event) {
      return (
        !inactive &&
        !(event.target instanceof Element && event.target.closest('button')) &&
        !art.current?.getAnimations?.().some((animation) => animation.playState === 'running')
      );
    },
    onStart() {
      scale.current = layoutScale(layer.current!);
    },
    onMove({ dy }) {
      if (dy > 0 || layer.current?.dataset.drag === 'active') pull(dy);
    },
    onEnd({ dy, vy, isTap }) {
      if (isTap) return;
      const distance = dy / scale.current;
      if (distance >= 120 || (distance > 36 && vy / scale.current > 0.5)) {
        pull(dy);
        onClose();
      } else {
        spring();
      }
    },
    onCancel: spring,
  });

  const finish = useCallback(() => exit.current?.(), []);
  useLayoutEffect(() => {
    if (!closing) return;
    const el = layer.current!;
    const picture = getComputedStyle(art.current!);
    const shade = getComputedStyle(backdrop.current!);
    const destination = source?.element.isConnected
      ? pictureOrigin(source.element.getBoundingClientRect(), el, frame.current!)
      : undefined;
    if (destination) el.style.setProperty('--picture-destination', destination);
    // Back and Close can interrupt the opening or a swipe. Start from the visible frame.
    el.style.setProperty('--picture-close-transform', picture.transform);
    el.style.setProperty('--picture-close-radius', picture.borderRadius);
    el.style.setProperty('--picture-close-opacity', picture.opacity);
    el.style.setProperty('--picture-close-shade', shade.opacity);
    el.dataset.closing = '';
    cancel();

    exit.current = () => {
      exit.current = null;
      latestExited.current();
    };
    // Backgrounded Phoney apps pause CSS animations.
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const fallback = window.setTimeout(finish, (reduced ? REDUCED_CLOSE_MS : CLOSE_MS) + 40);
    return () => {
      window.clearTimeout(fallback);
      exit.current = null;
    };
  }, [cancel, closing, finish, source]);

  const handleKey = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
    if (event.key !== 'Tab') return;
    const buttons =
      event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
    const edge = event.shiftKey ? buttons[0] : buttons[buttons.length - 1];
    if (document.activeElement === edge) {
      event.preventDefault();
      (event.shiftKey ? buttons[buttons.length - 1] : buttons[0])?.focus();
    }
  };

  return (
    <div ref={layer} {...bind} className={styles.layer} data-testid="crew-picture-viewer">
      <div ref={backdrop} className={styles.backdrop} aria-hidden="true" />
      <section
        ref={panel}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-hidden={inactive || undefined}
        aria-labelledby={title}
        inert={inactive}
        onFocusCapture={(event) => {
          focused.current = event.target;
        }}
        onKeyDown={handleKey}
      >
        <header className={styles.top} style={{ paddingTop: sb }}>
          <div className={styles.header}>
            <button
              ref={closeButton}
              type="button"
              className={styles.close}
              onClick={onClose}
              aria-label="Close picture"
            >
              <Icon name="close" size={30} />
            </button>
            <div className={styles.details}>
              <h2 id={title} className={styles.title}>
                {card.title}
              </h2>
              <div className={styles.subtitle}>
                {message.who === 'me' ? 'You' : MEMBERS[message.who].name} · {channelTitle(channel)}
              </div>
            </div>
          </div>
        </header>
        <div className={styles.middle}>
          <div ref={frame} className={styles.frame}>
            <div
              ref={art}
              className={styles.art}
              style={{ background: card.bg }}
              aria-hidden="true"
              onAnimationEnd={(event) => {
                if (
                  closing &&
                  event.currentTarget === event.target &&
                  event.animationName === getComputedStyle(event.currentTarget).animationName
                ) {
                  finish();
                }
              }}
            >
              {card.e}
            </div>
          </div>
        </div>
        <footer className={styles.footer}>
          <ReactionPills
            message={message}
            mine={mine}
            effect={effect}
            dark
            onReact={onReact}
            onPick={onPick}
          />
        </footer>
      </section>
    </div>
  );
}
