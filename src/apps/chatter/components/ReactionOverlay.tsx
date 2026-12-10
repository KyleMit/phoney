import { useLayoutEffect, useRef, type RefObject } from 'react';
import { Icon } from '@/shell/Icon';
import { phoneRect } from '@/shell/layers/placement';
import { REACTS } from '../data/replies';
import { PEOPLE, isPersonId } from '../data/people';
import type { ChatMsg } from '../model';
import type { VoicePlayer } from '../voicePlayback';
import { localScale } from '../timeline';
import { LiftedBubble, type ReactionSurface } from './MessageList';
import { Avatar } from './Avatar';
import styles from './ReactionOverlay.module.css';

export interface ReactionAnchor {
  id: number;
  element: HTMLElement;
  mode: ReactionSurface;
}

interface Props {
  anchor: ReactionAnchor;
  message: ChatMsg;
  voice: VoicePlayer;
  host: RefObject<HTMLDivElement | null>;
  scroller: RefObject<HTMLDivElement | null>;
  onDismiss(): void;
  onChoose(emoji: string, source: HTMLElement): void;
  onMore(source: HTMLElement): void;
  onReply(): void;
  onCopy(): void;
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

/** An app-local scrim and anchored popover, outside the clipping scroll container. */
export function ReactionOverlay(p: Props) {
  const bar = useRef<HTMLDivElement>(null);
  const lift = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const mine = p.message.from === 'me';
  const mode = p.anchor.mode;
  const element = p.anchor.element;
  const host = p.host;
  const scroller = p.scroller;

  useLayoutEffect(() => {
    const root = host.current;
    const scroll = scroller.current;
    const box = bar.current;
    if (!root || !scroll || !box) return;
    const position = () => {
      const scale = localScale(root);
      const bubble = phoneRect(element, root, scale);
      const view = phoneRect(scroll, root, scale);
      const upper = view.top + 6;
      const lower = view.top + view.height - 6;
      const gap = 8;
      const bw = box.offsetWidth;
      const bh = box.offsetHeight;
      const left = (width: number) =>
        clamp(
          mine ? bubble.left + bubble.width - width : bubble.left,
          8,
          root.clientWidth - width - 8,
        );
      const move = (node: HTMLElement, x: number, y: number) => {
        node.style.left = `${x}px`;
        node.style.top = `${y}px`;
      };
      box.style.maxHeight = `${Math.max(32, lower - upper)}px`;
      const ghost = lift.current;
      const buttons = actions.current;
      if (mode === 'people' || !ghost || !buttons) {
        const top =
          bubble.top - bh - gap >= upper ? bubble.top - bh - gap : bubble.top + bubble.height + gap;
        move(box, left(bw), clamp(top, upper, lower - bh));
        return;
      }
      const ah = buttons.offsetHeight;
      const maxGhost = Math.max(0, lower - upper - bh - ah - 2 * gap);
      const height = Math.min(bubble.height, maxGhost);
      const above = bubble.top - bh - gap >= upper;
      const top = clamp(
        bubble.top,
        upper + (above ? bh + gap : 0),
        lower - height - ah - gap - (above ? 0 : bh + gap),
      );
      ghost.style.width = `${bubble.width}px`;
      ghost.style.height = `${height}px`;
      ghost.style.setProperty('--gradient-height', `${view.height}px`);
      ghost.style.setProperty('--gradient-top', `${top - view.top}px`);
      move(ghost, bubble.left, top);
      move(box, left(bw), above ? top - bh - gap : top + height + gap);
      move(buttons, left(buttons.offsetWidth), top + height + gap + (above ? 0 : bh + gap));
    };
    position();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(position);
    observer.observe(scroll);
    observer.observe(box);
    return () => observer.disconnect();
  }, [element, host, mine, mode, scroller]);

  return (
    <div className={styles.overlay}>
      <div
        className={styles.scrim}
        onPointerCancel={p.onDismiss}
        onWheel={p.onDismiss}
        onClick={p.onDismiss}
        data-testid="reaction-scrim"
      />
      {mode === 'picker' && (
        <div ref={lift} className={styles.lift} aria-hidden="true" inert>
          <LiftedBubble message={p.message} voice={p.voice} />
        </div>
      )}
      {mode === 'picker' ? (
        <>
          <div ref={bar} className={styles.picker} role="dialog" aria-label="React to message">
            {REACTS.map((emoji) => (
              <button
                type="button"
                className={styles.pick}
                key={emoji}
                aria-pressed={p.message.reacts.me === emoji}
                onClick={(e) => p.onChoose(emoji, e.currentTarget)}
              >
                {emoji}
              </button>
            ))}
            <button
              type="button"
              className={`${styles.pick} ${styles.more}`}
              aria-label="More reactions"
              onClick={(e) => p.onMore(e.currentTarget)}
            >
              <Icon name="add" size={23} />
            </button>
          </div>
          <div ref={actions} className={styles.actions}>
            <button type="button" onClick={p.onReply}>
              <Icon name="reply" size={19} /> Reply
            </button>
            <button type="button" onClick={p.onCopy}>
              <Icon name="content_copy" size={19} /> Copy
            </button>
          </div>
        </>
      ) : (
        <div ref={bar} className={styles.people} role="dialog" aria-label="Reactions">
          {Object.entries(p.message.reacts).map(([id, emoji]) => {
            if (!isPersonId(id)) return null;
            return id === 'me' ? (
              <button
                type="button"
                className={styles.person}
                key={id}
                onClick={(e) => p.onChoose(emoji, e.currentTarget)}
                aria-label={`Remove your ${emoji} reaction`}
              >
                <Avatar id={id} size={24} />
                <span>{PEOPLE[id].name}</span>
                <span>{emoji}</span>
              </button>
            ) : (
              <div className={styles.person} key={id}>
                <Avatar id={id} size={24} />
                <span>{PEOPLE[id].name}</span>
                <span>{emoji}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface Flight {
  id: number;
  emoji: string;
  x: number;
  y: number;
  toX: number;
  toY: number;
}

export function ReactionFlight({ flight, onLand }: { flight: Flight; onLand(id: number): void }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = el.current;
    if (!node?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      const id = requestAnimationFrame(() => onLand(flight.id));
      return () => cancelAnimationFrame(id);
    }
    const dx = flight.toX - flight.x;
    const dy = flight.toY - flight.y;
    const motion = node.animate(
      [
        { transform: 'translate(-50%, -50%)', easing: 'ease-out' },
        {
          transform: `translate(calc(-50% + ${dx / 2}px), calc(-50% + ${dy / 2 - 35}px)) scale(.86)`,
          offset: 0.48,
          easing: 'ease-in',
        },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.55)` },
      ],
      { duration: 300, fill: 'both' },
    );
    motion.onfinish = () => onLand(flight.id);
    return () => {
      motion.onfinish = null;
      motion.cancel();
    };
  }, [flight, onLand]);

  return (
    <div
      ref={el}
      className={styles.flight}
      style={{ left: flight.x, top: flight.y }}
      aria-hidden="true"
    >
      {flight.emoji}
    </div>
  );
}
