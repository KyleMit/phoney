import { memo } from 'react';
import { Icon } from '@/shell/Icon';
import { MEMBERS } from '../data/members';
import { PICKS } from '../data/replies';
import { reactionChips } from '../model';
import type { LinkCard, Message } from '../types';
import styles from './MessageRow.module.css';

interface Props {
  msg: Message;
  /** The user's own reactions on this message. */
  mine: readonly string[] | undefined;
  /** The reaction picker is open under this message. */
  picking: boolean;
  /** Arrived while the channel was open: pops in. */
  fresh: boolean;
  flash?: number;
  status?: string;
  onReact(mid: string, e: string): void;
  onPick(mid: string): void;
  onCard(card: LinkCard): void;
}

/** One message. Memoized: typing, or a reaction elsewhere, doesn't re-render it. */
export const MessageRow = memo(function MessageRow(p: Props) {
  const { msg: m, onReact } = p;
  const w = MEMBERS[m.who];
  const chips = reactionChips(m.reacts, p.mine);
  const card = m.card;
  return (
    <div
      className={p.fresh ? `${styles.msg} ${styles.fresh}` : styles.msg}
      data-testid="crew-msg"
      data-message-id={m.id}
    >
      {p.flash !== undefined && (
        <div key={p.flash} className={styles.flash} data-testid="crew-message-flash" />
      )}
      <div className={styles.av} style={{ background: w.bg }}>
        {w.e}
      </div>
      <div className={styles.body}>
        <div className={styles.who}>
          <span className={styles.whoName}>{w.name}</span>
          {p.status && <span className={styles.status}>{p.status}</span>}
          <span className={styles.time}>{m.time}</span>
        </div>
        <div className={styles.text}>{m.text}</div>
        {card && (
          <div className={styles.card} onClick={() => p.onCard(card)}>
            <div className={styles.cardHead}>
              <div className={styles.cardTitle}>{card.title}</div>
              <div className={styles.cardSrc}>{card.src}</div>
            </div>
            <div className={styles.cardArt} style={{ background: card.bg }}>
              {card.e}
            </div>
          </div>
        )}
        <div className={styles.reacts}>
          {chips.map((c) => (
            <div
              key={c.e}
              className={c.mine ? `${styles.react} ${styles.reactMine}` : styles.react}
              onClick={() => onReact(m.id, c.e)}
              aria-label={`${c.e} ${c.n}`}
              aria-pressed={c.mine}
            >
              <span className={styles.reactE}>{c.e}</span>
              {c.n}
            </div>
          ))}
          <div className={styles.addReact} onClick={() => p.onPick(m.id)} aria-label="Add reaction">
            <Icon name="add_reaction" size={22} />
          </div>
        </div>
        {p.picking && (
          <div className={styles.picker} data-testid="crew-picker">
            {PICKS.map((e) => (
              <div key={e} className={styles.pick} onClick={() => onReact(m.id, e)}>
                {e}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

export const DayDivider = memo(function DayDivider({ text }: { text: string }) {
  return (
    <div className={styles.divider}>
      <div className={styles.dividerLine} />
      <div className={styles.dividerText}>{text}</div>
    </div>
  );
});
