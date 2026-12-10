import { memo, type MouseEvent } from 'react';
import { Icon } from '@/shell/Icon';
import { fmtDuration } from '@/lib/time';
import { PEOPLE, type ChatId, type PersonId } from '../data/people';
import { REACTS } from '../data/replies';
import { VOICE_BARS } from '../data/media';
import { isBig, sameSender, type ChatMsg, type Message, type VoiceMsg } from '../model';
import { Avatar } from './Avatar';
import styles from './MessageList.module.css';

interface ListProps {
  msgs: readonly Message[];
  chat: ChatId;
  /** Messages with a higher id arrived this session and pop in. */
  freshAfter: number;
  /** Message whose reaction picker is open. */
  pickId: number | null;
  focusId?: number;
  playingId: number | null;
  onTap(id: number): void;
  onReact(id: number, emoji: string): void;
  onPlay(m: VoiceMsg): void;
}

/**
 * The conversation. Memoized (as is each row) so the composer, typing dots
 * and tray never re-render the messages.
 */
export const MessageList = memo(function MessageList(p: ListProps) {
  return (
    <>
      {p.msgs.map((m, i) =>
        m.type === 'date' ? (
          <div key={m.id} className={styles.date}>
            {m.text}
          </div>
        ) : (
          <MessageRow
            key={m.id}
            m={m}
            chat={p.chat}
            joinPrev={sameSender(p.msgs[i - 1], m)}
            joinNext={sameSender(m, p.msgs[i + 1])}
            fresh={m.id > p.freshAfter}
            picking={p.pickId === m.id}
            highlighted={p.focusId === m.id}
            playing={p.playingId === m.id}
            onTap={p.onTap}
            onReact={p.onReact}
            onPlay={p.onPlay}
          />
        ),
      )}
    </>
  );
});

interface RowProps {
  m: ChatMsg;
  chat: ChatId;
  /** Same sender as the previous / next message: tighter gap, one avatar, one name. */
  joinPrev: boolean;
  joinNext: boolean;
  fresh: boolean;
  picking: boolean;
  highlighted: boolean;
  playing: boolean;
  onTap(id: number): void;
  onReact(id: number, emoji: string): void;
  onPlay(m: VoiceMsg): void;
}

const MessageRow = memo(function MessageRow(p: RowProps) {
  const { m } = p;
  const me = m.from === 'me';
  const reaction = m.reacts.me ?? Object.values(m.reacts)[0];
  const sender =
    !me && m.type === 'text' && m.wave
      ? `${PEOPLE[m.who ?? p.chat].name} waved back`
      : !me && m.who && !p.joinPrev
        ? PEOPLE[m.who].name
        : '';
  const cls = [
    styles.row,
    me ? styles.rowMe : styles.rowThem,
    p.joinPrev && styles.joined,
    reaction && styles.reacted,
    p.fresh && styles.fresh,
  ];
  const tap = (e: MouseEvent) => {
    e.stopPropagation();
    p.onTap(m.id);
  };

  return (
    <div className={cls.filter(Boolean).join(' ')} data-testid="msg">
      {sender && <div className={styles.sender}>{sender}</div>}
      <div className={styles.line}>
        {!me && (
          <Avatar
            id={m.who ?? p.chat}
            size={30}
            className={p.joinNext ? styles.avHidden : undefined}
          />
        )}
        <div
          className={
            p.highlighted ? `${styles.bubbleWrap} ${styles.highlighted}` : styles.bubbleWrap
          }
          data-intent-highlight={p.highlighted || undefined}
          onClick={tap}
        >
          {p.picking && <ReactionPicker me={me} onPick={(emoji) => p.onReact(m.id, emoji)} />}
          <Bubble m={m} me={me} playing={p.playing} onPlay={p.onPlay} />
          {reaction && (
            <div className={`${styles.react} ${me ? styles.reactMe : styles.reactThem}`}>
              {reaction}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

function ReactionPicker({ me, onPick }: { me: boolean; onPick(emoji: string): void }) {
  return (
    <div className={`${styles.picker} ${me ? styles.pickerMe : styles.pickerThem}`}>
      {REACTS.map((e) => (
        <div
          key={e}
          className={styles.pick}
          onClick={(ev) => {
            ev.stopPropagation();
            onPick(e);
          }}
        >
          {e}
        </div>
      ))}
    </div>
  );
}

interface BubbleProps {
  m: ChatMsg;
  me: boolean;
  playing: boolean;
  onPlay(m: VoiceMsg): void;
}

function Bubble({ m, me, playing, onPlay }: BubbleProps) {
  const tone = me ? styles.out : styles.in;
  switch (m.type) {
    case 'text':
      if (m.storyReply) {
        return (
          <div className={`${styles.text} ${tone}`}>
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
        <div className={`${styles.text} ${tone}`}>{m.text}</div>
      );
    case 'dice':
      return <div className={`${styles.text} ${tone}`}>🎲 I rolled a {m.value}!</div>;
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
        <div className={`${styles.voice} ${tone}`}>
          <div
            className={`${styles.play} ${me ? styles.playMe : styles.playThem}`}
            onClick={(e) => {
              e.stopPropagation();
              onPlay(m);
            }}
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
}

/** Their typing dots, under the last message. */
export function TypingIndicator({ who }: { who: PersonId }) {
  return (
    <div className={styles.typing} data-testid="typing">
      <Avatar id={who} size={30} />
      <div className={styles.dots}>
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
      </div>
    </div>
  );
}
