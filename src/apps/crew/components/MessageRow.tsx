import { memo, useRef, type CSSProperties } from 'react';
import { MEMBERS } from '../data/members';
import type { LinkCard, MemberId, Message, ReactionEffect } from '../types';
import { ReactionPills } from './ReactionPills';
import styles from './MessageRow.module.css';

interface Props {
  msg: Message;
  /** The user's own reactions on this message. */
  mine: readonly string[] | undefined;
  effect?: ReactionEffect;
  continuation: boolean;
  groupContinues: boolean;
  /** Arrived while the channel was open: pops in. */
  fresh: boolean;
  flash?: number;
  status?: string;
  onReact(mid: string, e: string): void;
  onPick(mid: string): void;
  onCard(mid: string, source?: DOMRect): void;
}

/** One message. Memoized: typing, or a reaction elsewhere, doesn't re-render it. */
export const MessageRow = memo(function MessageRow(p: Props) {
  const { msg: m } = p;
  const w = MEMBERS[m.who];
  const classes = [
    styles.msg,
    p.fresh && styles.fresh,
    p.continuation && styles.continuation,
    p.groupContinues && styles.groupContinues,
  ];
  return (
    <div
      className={classes.filter(Boolean).join(' ')}
      data-testid="crew-msg"
      data-message-id={m.id}
    >
      {p.flash !== undefined && (
        <div key={p.flash} className={styles.flash} data-testid="crew-message-flash" />
      )}
      {!p.continuation && <MessageAvatar who={m.who} />}
      <div className={styles.body}>
        {!p.continuation && (
          <div className={styles.who}>
            <span className={styles.whoName}>{w.name}</span>
            {p.status && <span className={styles.status}>{p.status}</span>}
            <span className={styles.time}>{m.time}</span>
          </div>
        )}
        {m.text && (
          <button type="button" className={styles.text} onClick={() => p.onPick(m.id)}>
            {m.text}
          </button>
        )}
        {m.sticker && (
          <button
            type="button"
            className={styles.sticker}
            style={
              {
                backgroundColor: m.sticker.bg ?? '#dcf5d4',
                '--sticker-animation': m.sticker.anim,
              } as CSSProperties
            }
            aria-label={`${m.sticker.emoji} Sticker`}
            onClick={() => p.onPick(m.id)}
          >
            {m.sticker.emoji}
          </button>
        )}
        {m.card && <MessageCard card={m.card} onOpen={(source) => p.onCard(m.id, source)} />}
        <ReactionPills
          message={m}
          mine={p.mine}
          effect={p.effect}
          onReact={p.onReact}
          onPick={p.onPick}
        />
      </div>
    </div>
  );
});

function MessageAvatar({ who }: { who: MemberId }) {
  const member = MEMBERS[who];
  return (
    <div className={styles.av} style={{ backgroundColor: member.bg }} aria-hidden="true">
      {member.e}
    </div>
  );
}

function MessageCard({ card, onOpen }: { card: LinkCard; onOpen(source?: DOMRect): void }) {
  const art = useRef<HTMLSpanElement>(null);
  return (
    <button
      type="button"
      className={styles.card}
      onClick={() => onOpen(art.current?.getBoundingClientRect())}
    >
      <span className={styles.cardHead}>
        <span className={styles.cardTitle}>{card.title}</span>
        <span className={styles.cardSrc}>{card.src}</span>
      </span>
      <span ref={art} className={styles.cardArt} style={{ background: card.bg }} aria-hidden="true">
        {card.e}
      </span>
    </button>
  );
}

export function TypingRow({ who }: { who: MemberId }) {
  return (
    <div
      className={styles.typing}
      role="status"
      aria-label={`${MEMBERS[who].name} is typing`}
      data-testid="crew-typing"
    >
      <MessageAvatar who={who} />
      <div className={styles.typingPill} aria-hidden="true">
        <span className={styles.typingDot} />
        <span className={styles.typingDot} />
        <span className={styles.typingDot} />
      </div>
    </div>
  );
}

export const DayDivider = memo(function DayDivider({ text }: { text: string }) {
  return (
    <div className={styles.divider}>
      <div className={styles.dividerLine} />
      <div className={styles.dividerText}>{text}</div>
    </div>
  );
});
