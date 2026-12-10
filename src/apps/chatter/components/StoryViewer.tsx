import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from 'react';
import { useTimeouts } from '@/lib/timers';
import { useDrag } from '@/shell/gestures/useDrag';
import { useAppVisible, usePhone } from '@/shell/phone/context';
import type { PhoneRect } from '@/shell/layers/placement';
import { Icon } from '@/shell/Icon';
import { PEOPLE } from '../data/people';
import { STORIES, STORY_ORDER, STORY_REACTIONS, type StoryOwner } from '../data/stories';
import {
  MAX_HEARTS,
  heartBurst,
  nextStory,
  prevStory,
  stepStoryOwner,
  type Heart,
  type StoryPos,
} from '../stories';
import { useChatterActions } from '../context';
import { useLightStatusBar } from '../hooks';
import { Avatar } from './Avatar';
import styles from './Story.module.css';

const STORY_MOTION_MS = 320;
const DISMISS_PX = 120;
const PAGE_SWIPE_PX = 56;
const cardKey = ({ owner, idx }: StoryPos) => `${owner}:${idx}`;

export interface StoryViewerHandle {
  back(): void;
}

interface Props {
  owner: StoryOwner;
  sb: number;
  /** A snapshot of the ring order when the viewer opened. */
  order?: readonly StoryOwner[];
  /** Ring rectangle in phone layout pixels, when opened from the Chats list. */
  origin?: PhoneRect;
  ref?: Ref<StoryViewerHandle>;
}

/** Full-screen viewer. CSS handles the card clock so hiding the app pauses it. */
export function StoryViewer({ owner, sb, order = STORY_ORDER, origin, ref }: Props) {
  useLightStatusBar();
  const phone = usePhone();
  const visible = useAppVisible();
  const act = useChatterActions();
  const timers = useTimeouts();
  const [pos, setPos] = useState<StoryPos>({ owner, idx: 0 });
  const [run, setRun] = useState(0);
  const [keyboard, setKeyboard] = useState(false);
  const [held, setHeld] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [pull, setPull] = useState(0);
  const [closing, setClosing] = useState(false);
  const [viewersOpen, setViewersOpen] = useState(false);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [draft, setDraft] = useState('');
  const drafts = useRef(new Map<string, string>());
  const root = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ scale: number; axis: 'x' | 'y' | null }>({ scale: 1, axis: null });
  // Keyboard and animation callbacks can outlive the render that created them.
  const latest = useRef({
    pos,
    draft: '',
    heartId: 0,
    closing: false,
    completed: false,
    closeTimer: undefined as ReturnType<typeof setTimeout> | undefined,
  });

  const finishClose = () => {
    if (latest.current.completed) return;
    latest.current.completed = true;
    timers.clear(latest.current.closeTimer);
    act.closeStory();
  };

  const requestClose = () => {
    if (latest.current.closing) return;
    latest.current.closing = true;
    phone.closeKeyboard();
    setClosing(true);
    setPull(0);
    latest.current.closeTimer = timers.set(finishClose, STORY_MOTION_MS + 50);
  };

  useImperativeHandle(ref, () => ({
    back() {
      if (viewersOpen) setViewersOpen(false);
      else requestClose();
    },
  }));

  const updateDraft = (value: string) => {
    const key = cardKey(latest.current.pos);
    if (value) drafts.current.set(key, value);
    else drafts.current.delete(key);
    latest.current.draft = value;
    setDraft(value);
  };

  const go = (next: StoryPos) => {
    if (latest.current.closing) return;
    if (keyboard) {
      phone.closeKeyboard();
      setKeyboard(false);
    }
    if (next.owner !== latest.current.pos.owner) act.markSeen(next.owner);
    latest.current.pos = next;
    latest.current.draft = drafts.current.get(cardKey(next)) ?? '';
    setDraft(latest.current.draft);
    setHearts([]);
    setPos(next);
    setRun((r) => r + 1);
  };

  const next = () => {
    const target = nextStory(latest.current.pos, order);
    if (target) go(target);
    else requestClose();
  };

  const prev = () => go(prevStory(latest.current.pos, order));

  const settleGesture = () => {
    setHeld(false);
    setDragging(false);
    setPull(0);
  };

  const { bind, cancel } = useDrag<HTMLDivElement>({
    axis: 'both',
    scale: 1,
    longPressMs: 250,
    shouldStart: () => !keyboard && !viewersOpen && !latest.current.closing,
    onStart: () => {
      const width = root.current?.offsetWidth;
      const renderedWidth = root.current?.getBoundingClientRect().width;
      gesture.current = { scale: width && renderedWidth ? renderedWidth / width : 1, axis: null };
      // Give the current gesture priority if the card was about to advance.
      setDragging(true);
    },
    onLongPress: () => setHeld(true),
    onMove: ({ dx, dy }) => {
      const drag = gesture.current;
      drag.axis ??= Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (drag.axis === 'y') setPull(Math.max(0, dy / drag.scale));
    },
    onEnd: ({ dx, dy, isTap }) => {
      const { scale } = gesture.current;
      const axis = gesture.current.axis ?? (Math.abs(dx) > Math.abs(dy) ? 'x' : 'y');
      settleGesture();
      if (isTap) return;
      if (axis === 'y' && dy / scale >= DISMISS_PX) requestClose();
      if (axis === 'x' && Math.abs(dx) / scale >= PAGE_SWIPE_PX) {
        const owner = stepStoryOwner(latest.current.pos.owner, dx < 0 ? 1 : -1, order);
        if (owner) go({ owner, idx: 0 });
      }
    },
    onCancel: settleGesture,
  });
  useEffect(() => {
    if (!visible) cancel();
  }, [cancel, visible]);

  const showReaction = (emoji?: string) => {
    phone.sound('pop');
    phone.vibrate(15);
    const burst = heartBurst(latest.current.heartId, emoji);
    latest.current.heartId += burst.length;
    setHearts((h) => [...h, ...burst].slice(-MAX_HEARTS));
  };

  const send = (text: string, reaction = false) => {
    const current = latest.current.pos;
    const value = text.trim();
    if (current.owner === 'me' || !value || latest.current.closing) return;
    act.sendStoryReply(current, value);
    if (reaction) {
      showReaction(value);
    } else {
      phone.sound('pop');
      updateDraft('');
      phone.setKbValue('');
    }
    phone.closeKeyboard();
  };

  const reply = () => {
    phone.openKeyboard({
      value: latest.current.draft,
      enter: 'send',
      onChange: updateDraft,
      onSubmit: (value) => {
        if (!value.trim()) return value;
        send(value);
        return '';
      },
      onClose: () => setKeyboard(false),
    });
    setKeyboard(true);
  };

  const cards = STORIES[pos.owner];
  const card = cards[pos.idx] ?? cards[0]!;
  const viewers = card.viewers ?? [];
  const paused = keyboard || held || dragging || viewersOpen || closing;
  const ring = origin
    ? {
        '--story-x': `${origin.left + origin.width / 2}px`,
        '--story-y': `${origin.top + origin.height / 2}px`,
      }
    : {};
  const style: CSSProperties & Record<`--story-${string}`, string | number | undefined> = {
    ...ring,
    '--story-bg': card.bg,
    '--story-pull': `${pull}px`,
    '--story-scale': 1 - Math.min(1, pull / DISMISS_PX) * 0.18,
    '--story-duration': `${STORY_MOTION_MS}ms`,
  };

  return (
    <div
      ref={root}
      className={styles.story}
      style={style}
      role="dialog"
      aria-modal="true"
      aria-label={pos.owner === 'me' ? 'Your story' : `${PEOPLE[pos.owner].name}’s story`}
      data-testid="story"
    >
      <div className={styles.motion} data-dragging={dragging || undefined}>
        <div
          className={styles.surface}
          style={{ paddingTop: sb }}
          data-from-ring={!!origin || undefined}
          data-closing={closing || undefined}
          data-held={held || undefined}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget && closing) finishClose();
          }}
        >
          <div className={styles.bars} aria-hidden="true">
            {cards.map((_, i) => (
              <div key={i} className={styles.track}>
                {i === pos.idx ? (
                  <div
                    key={run}
                    className={`${styles.fill} ${styles.fillRun}${paused ? ` ${styles.paused}` : ''}`}
                    onAnimationEnd={() => {
                      if (!paused) next();
                    }}
                    data-testid="story-progress"
                  />
                ) : (
                  <div
                    className={i < pos.idx ? `${styles.fill} ${styles.fillDone}` : styles.fill}
                  />
                )}
              </div>
            ))}
          </div>
          <div className={styles.top} inert={held || viewersOpen || closing}>
            <Avatar id={pos.owner} size={38} className={styles.av} />
            <div className={styles.name}>
              {pos.owner === 'me' ? 'Your story' : PEOPLE[pos.owner].name}
            </div>
            <div className={styles.time}>{card.time}</div>
            <div className={styles.grow} />
            <button className={styles.close} onClick={requestClose} aria-label="Close story">
              <Icon name="close" size={28} />
            </button>
          </div>
          <div className={styles.stage} inert={viewersOpen || closing} {...bind}>
            <div className={styles.emoji}>{card.e}</div>
            <div className={styles.caption}>{card.t}</div>
            <button
              className={styles.prev}
              onClick={() => !keyboard && prev()}
              aria-label="Previous"
            />
            <button className={styles.next} onClick={() => !keyboard && next()} aria-label="Next" />
            {hearts.map((h) => (
              <div
                key={h.id}
                className={styles.heart}
                style={{ left: `${h.x}%` }}
                aria-hidden="true"
                onAnimationEnd={() =>
                  setHearts((current) => current.filter(({ id }) => id !== h.id))
                }
              >
                {h.e}
              </div>
            ))}
          </div>
          {pos.owner === 'me' ? (
            <div className={styles.foot} inert={held || viewersOpen || closing}>
              <button className={styles.seen} onClick={() => setViewersOpen(true)}>
                <Icon name="visibility" size={24} fill />
                <span className={styles.faces} aria-hidden="true">
                  {viewers.map((id) => (
                    <Avatar key={id} id={id} size={30} />
                  ))}
                </span>
                Seen by {viewers.length}
              </button>
            </div>
          ) : (
            <div className={styles.controls} inert={held || closing}>
              {keyboard && (
                <div className={styles.reactions} aria-label="Story reactions">
                  {STORY_REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      aria-label={`React ${emoji}`}
                      onClick={() => send(emoji, true)}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
              <div className={styles.foot}>
                <button
                  className={styles.reply}
                  data-focused={keyboard || undefined}
                  onClick={reply}
                >
                  {draft || (keyboard ? `Reply to ${PEOPLE[pos.owner].name}…` : 'Send message…')}
                </button>
                <button className={styles.footBtn} onClick={() => showReaction()} aria-label="Like">
                  <Icon name="favorite" size={32} fill />
                </button>
                {draft.trim() && (
                  <button className={styles.footBtn} onClick={() => send(draft)} aria-label="Send">
                    <Icon name="send" size={30} fill />
                  </button>
                )}
              </div>
            </div>
          )}
          {viewersOpen && (
            <div className={styles.viewerOverlay}>
              <button
                className={styles.viewerScrim}
                onClick={() => setViewersOpen(false)}
                aria-label="Dismiss viewers"
              />
              <section
                className={styles.viewerList}
                role="dialog"
                aria-modal="true"
                aria-label="Story viewers"
              >
                <header className={styles.viewerHeader}>
                  <strong>Seen by {viewers.length}</strong>
                  <button
                    className={styles.close}
                    onClick={() => setViewersOpen(false)}
                    aria-label="Close viewers"
                  >
                    <Icon name="close" size={24} />
                  </button>
                </header>
                <ul>
                  {viewers.map((id) => (
                    <li key={id}>
                      <Avatar id={id} size={34} />
                      {PEOPLE[id].name}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
