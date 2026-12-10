import { Fragment, memo, useRef, type CSSProperties } from 'react';
import { Icon } from '@/shell/Icon';
import { fmtDuration } from '@/lib/time';
import { useDrag } from '@/shell/gestures/useDrag';
import { usePhone } from '@/shell/phone/context';
import { PEOPLE, type ChatId, type PersonId } from '../data/people';
import { VOICE_BARS } from '../data/media';
import { isBig, sameSender, type ChatMsg, type Thread, type VoiceMsg } from '../model';
import { lastSent } from '../threads';
import {
  localScale,
  messageAuthor,
  quotedText,
  readersFor,
  receiptFor,
  startsTimeBlock,
  timelineTime,
  type Receipt,
} from '../timeline';
import { Avatar } from './Avatar';
import styles from './MessageList.module.css';

export type ReactionSurface = 'picker' | 'people';

interface ListProps {
  thread: Thread;
  chat: ChatId;
  now: number;
  freshAfter: number;
  focusId?: number;
  timeId: number | null;
  bouncingId: number | undefined;
  flyingId?: number;
  typing: PersonId | undefined;
  playingId: number | null;
  onTap(id: number): void;
  onReactOverlay(id: number, anchor: HTMLElement, mode: ReactionSurface): void;
  onReply(id: number): void;
  onQuote(id: number): void;
  onPlay(m: VoiceMsg): void;
}

const REPLY_THRESHOLD = 56;

export const MessageList = memo(function MessageList(p: ListProps) {
  const messages = p.thread.msgs.filter((m) => m.type !== 'date');
  const byId = new Map(messages.map((message) => [message.id, message]));
  const own = lastSent(messages);
  const tail = messages.at(-1);
  const typing = p.typing;
  const joinsDots = Boolean(
    typing &&
    tail?.from === 'them' &&
    (tail.who ?? p.chat) === typing &&
    !isBig(tail) &&
    tail.type !== 'sticker',
  );

  return (
    <>
      {messages.map((message, index) => {
        const previous = messages[index - 1];
        const next = messages[index + 1];
        const timeBlock = startsTimeBlock(message, previous);
        const joinPrev = !timeBlock && sameSender(previous, message);
        const joinNext = next
          ? !startsTimeBlock(next, message) && sameSender(message, next)
          : joinsDots;
        const receipt = message === own ? receiptFor(p.thread, message.id) : undefined;
        return (
          <Fragment key={message.id}>
            {timeBlock && <div className={styles.date}>{timelineTime(message.at, p.now)}</div>}
            <MessageRow
              m={message}
              chat={p.chat}
              joinPrev={joinPrev}
              joinNext={joinNext}
              quote={message.replyTo ? byId.get(message.replyTo) : undefined}
              fresh={message.id > p.freshAfter}
              highlighted={p.focusId === message.id}
              time={p.timeId === message.id ? timelineTime(message.at, p.now) : undefined}
              receipt={receipt}
              readers={receipt === 'seen' ? readersFor(p.thread, p.chat, message.id) : undefined}
              bouncing={p.bouncingId === message.id}
              flying={p.flyingId === message.id}
              playing={p.playingId === message.id}
              onTap={p.onTap}
              onReactOverlay={p.onReactOverlay}
              onReply={p.onReply}
              onQuote={p.onQuote}
              onPlay={p.onPlay}
            />
          </Fragment>
        );
      })}
      {typing && <TypingIndicator who={typing} joined={joinsDots} />}
    </>
  );
});

interface RowProps {
  m: ChatMsg;
  chat: ChatId;
  joinPrev: boolean;
  joinNext: boolean;
  quote?: ChatMsg;
  fresh: boolean;
  highlighted?: boolean;
  time?: string;
  receipt?: Receipt;
  readers?: readonly PersonId[];
  bouncing: boolean;
  flying: boolean;
  playing: boolean;
  onTap(id: number): void;
  onReactOverlay(id: number, anchor: HTMLElement, mode: ReactionSurface): void;
  onReply(id: number): void;
  onQuote(id: number): void;
  onPlay(m: VoiceMsg): void;
}

const MessageRow = memo(function MessageRow(p: RowProps) {
  const phone = usePhone();
  const { m } = p;
  const me = m.from === 'me';
  const reacts = Object.entries(m.reacts);
  const reactions = reacts
    .filter(([author]) => !p.flying || author !== 'me')
    .map(([, emoji]) => emoji);
  const sender =
    !me && m.type === 'text' && m.wave
      ? `${PEOPLE[m.who ?? p.chat].name} waved back`
      : !me && m.who && !p.joinPrev
        ? PEOPLE[m.who].name
        : '';
  const moving = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const gesture = useRef({ scale: 1, crossed: false, held: false });
  const progress = (dx: number) => Math.max(0, (dx * (me ? -1 : 1)) / gesture.current.scale);
  const resetSwipe = () => {
    const el = moving.current;
    if (!el) return;
    el.removeAttribute('data-swiping');
    el.style.removeProperty('--swipe-shift');
    el.style.removeProperty('--swipe-arrow');
    el.removeAttribute('data-ready');
  };
  const showPicker = () => {
    if (anchor.current) p.onReactOverlay(m.id, anchor.current, 'picker');
  };
  const { bind } = useDrag<HTMLDivElement>({
    axis: 'x',
    scale: 1,
    slop: 8,
    longPressMs: 400,
    shouldStart(e) {
      return !(
        e.target instanceof Element &&
        e.target.closest('button, [data-voice-control], [data-play-note]')
      );
    },
    onStart(e) {
      gesture.current = { scale: localScale(e.currentTarget), crossed: false, held: false };
    },
    onLongPress() {
      gesture.current.held = true;
      phone.vibrate(10);
      showPicker();
    },
    onMove({ dx }) {
      if (gesture.current.held || !moving.current) return;
      const distance = progress(dx);
      const crossed = distance >= REPLY_THRESHOLD;
      if (crossed && !gesture.current.crossed) phone.vibrate(10);
      gesture.current.crossed ||= crossed;
      const el = moving.current;
      el.dataset.swiping = '';
      if (crossed) el.dataset.ready = '';
      else delete el.dataset.ready;
      el.style.setProperty('--swipe-shift', `${Math.min(distance, 80) * (me ? -1 : 1)}px`);
      el.style.setProperty('--swipe-arrow', String(Math.min(distance / REPLY_THRESHOLD, 1)));
    },
    onEnd({ dx, isTap, longPressed }) {
      if (!isTap && !longPressed && progress(dx) >= REPLY_THRESHOLD) p.onReply(m.id);
      resetSwipe();
    },
    onCancel: resetSwipe,
  });
  const cls = [
    styles.row,
    me ? styles.rowMe : styles.rowThem,
    p.joinPrev && styles.joined,
    reacts.length > 0 && styles.reacted,
  ];
  const bubbleStyle = {
    '--corner-top': p.joinPrev ? '4px' : undefined,
    '--corner-bottom': p.joinNext ? '4px' : undefined,
  } as CSSProperties;

  return (
    <div className={cls.filter(Boolean).join(' ')} data-testid="msg" data-msg-id={m.id}>
      {p.time && (
        <div className={styles.bubbleTime} data-testid="bubble-time">
          {p.time}
        </div>
      )}
      {sender && <div className={styles.sender}>{sender}</div>}
      <div className={styles.line}>
        {!me && (
          <Avatar
            id={m.who ?? p.chat}
            size={30}
            className={p.joinNext ? styles.avHidden : undefined}
          />
        )}
        <div ref={moving} className={styles.bubbleWrap}>
          <span className={styles.swipeArrow} aria-hidden="true">
            <Icon name="reply" size={20} />
          </span>
          <div className={styles.swipeBox}>
            {p.quote && (
              <button type="button" className={styles.quote} onClick={() => p.onQuote(p.quote!.id)}>
                <Icon name="reply" size={15} />
                <span>{quotedText(p.quote)}</span>
              </button>
            )}
            <div
              ref={anchor}
              className={`${styles.anchor} ${p.highlighted ? styles.highlighted : ''}`}
              style={bubbleStyle}
              data-msg-anchor
              data-intent-highlight={p.highlighted || undefined}
              aria-label={`Message from ${messageAuthor(m, p.chat)}`}
              tabIndex={0}
              {...bind}
              onClick={() => p.onTap(m.id)}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  p.onTap(m.id);
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                showPicker();
              }}
            >
              <div
                className={[styles.bubbleVisual, p.fresh && styles.fresh, p.time && styles.timed]
                  .filter(Boolean)
                  .join(' ')}
              >
                <Bubble m={m} me={me} playing={p.playing} onPlay={p.onPlay} />
              </div>
            </div>
            {reactions.length > 0 && (
              <button
                type="button"
                className={`${styles.react} ${p.bouncing ? styles.bounce : ''}`}
                aria-label={`Show ${reactions.length} ${reactions.length === 1 ? 'reaction' : 'reactions'}`}
                onClick={() => {
                  if (anchor.current) p.onReactOverlay(m.id, anchor.current, 'people');
                }}
              >
                {reactions.slice(0, 3).join(' ')}
                {reactions.length > 3 && (
                  <span className={styles.count}>+{reactions.length - 3}</span>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
      {p.receipt && <MessageReceipt status={p.receipt} readers={p.readers} />}
    </div>
  );
});

function MessageReceipt({ status, readers }: { status: Receipt; readers?: readonly PersonId[] }) {
  return (
    <div
      className={styles.receipt}
      role="status"
      data-receipt-seen={status === 'seen' || undefined}
    >
      {status === 'seen' && readers?.length ? (
        <span
          className={styles.readers}
          aria-label={`Seen by ${readers.map((id) => PEOPLE[id].name).join(', ')}`}
        >
          {readers.slice(0, 3).map((id) => (
            <Avatar key={id} id={id} size={15} />
          ))}
          {readers.length > 3 && <span>+{readers.length - 3}</span>}
        </span>
      ) : (
        <>
          <Icon
            name={status === 'sending' ? 'radio_button_unchecked' : 'check_circle'}
            size={14}
            fill={status === 'delivered'}
          />
          <span>{status === 'sending' ? 'Sending' : status === 'seen' ? 'Seen' : 'Delivered'}</span>
        </>
      )}
    </div>
  );
}

const ignorePlay = () => {};
export const LiftedBubble = ({ message }: { message: ChatMsg }) => (
  <Bubble m={message} me={message.from === 'me'} playing={false} onPlay={ignorePlay} />
);

interface BubbleProps {
  m: ChatMsg;
  me: boolean;
  playing: boolean;
  onPlay(m: VoiceMsg): void;
}

const Bubble = memo(function Bubble({ m, me, playing, onPlay }: BubbleProps) {
  const tone = me ? styles.out : styles.in;
  switch (m.type) {
    case 'text':
      if (m.storyReply) {
        return (
          <div className={`${styles.text} ${tone}`} data-bubble-gradient={me || undefined}>
            <div className={styles.storyQuote}>
              <span aria-hidden="true">{m.storyReply.emoji}</span>
              <div>
                <span>Replied to your story</span>
                <strong>{m.storyReply.caption}</strong>
              </div>
            </div>
            {m.text}
          </div>
        );
      }
      return isBig(m) ? (
        <div className={styles.big}>{m.text}</div>
      ) : (
        <div className={`${styles.text} ${tone}`} data-bubble-gradient={me || undefined}>
          {m.text}
        </div>
      );
    case 'dice':
      return (
        <div className={`${styles.text} ${tone}`} data-bubble-gradient={me || undefined}>
          🎲 I rolled a {m.value}!
        </div>
      );
    case 'sticker':
      return <div className={styles.sticker}>{m.emoji}</div>;
    case 'gif':
      return (
        <div className={styles.gif} style={{ background: m.bg }}>
          <span className={styles.gifEmoji} style={{ animation: m.anim || 'none' }}>
            {m.emoji}
          </span>
          <span className={styles.gifTag}>GIF</span>
        </div>
      );
    case 'photo':
      return (
        <div className={styles.photo} style={{ background: m.bg }}>
          <span className={styles.photoEmoji}>{m.emoji}</span>
          <span className={styles.photoEmoji2}>{m.emoji2}</span>
        </div>
      );
    case 'voice':
      return (
        <div className={`${styles.voice} ${tone}`} data-bubble-gradient={me || undefined}>
          <div
            className={`${styles.play} ${me ? styles.playMe : styles.playThem}`}
            onClick={(e) => {
              e.stopPropagation();
              onPlay(m);
            }}
            data-play-note
            aria-label={playing ? 'Pause' : 'Play'}
          >
            <Icon name={playing ? 'pause' : 'play_arrow'} size={24} fill />
          </div>
          <div className={styles.wave}>
            {VOICE_BARS.map((h, j) => (
              <div
                key={j}
                className={playing ? `${styles.waveBar} ${styles.waveBarLit}` : styles.waveBar}
                // While playing, bar j lights up j/16 of the way through (CSS-timed).
                style={{
                  height: h,
                  animationDelay: playing ? `${(j / VOICE_BARS.length) * m.dur}s` : undefined,
                }}
              />
            ))}
          </div>
          <div className={styles.dur}>{fmtDuration(m.dur)}</div>
        </div>
      );
  }
});

/** Their dots are the next bubble in the same run when they follow their own message. */
function TypingIndicator({ who, joined }: { who: PersonId; joined: boolean }) {
  return (
    <div className={`${styles.typing} ${joined ? styles.typingJoined : ''}`} data-testid="typing">
      <Avatar id={who} size={30} className={styles.typingAvatar} />
      <div className={styles.dots} aria-label={`${PEOPLE[who].name} is typing`}>
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
      </div>
    </div>
  );
}
