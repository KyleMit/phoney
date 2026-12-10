import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@/shell/Icon';
import { useTimeouts } from '@/lib/timers';
import { MEMBERS } from '../data/members';
import { channelEntries, channelMeta, channelName, dmMember, isDivider } from '../model';
import type { Channel, Message, MessageAnchor, MineMap } from '../types';
import type { CrewActions } from '../useCrew';
import { Composer } from './Composer';
import { DayDivider, MessageRow } from './MessageRow';
import styles from './ChannelView.module.css';

interface Props {
  channel: Channel;
  sent: readonly Message[] | undefined;
  mine: MineMap;
  /** Message whose reaction picker is open. */
  picking: string | null;
  autoFocus: boolean;
  muted: boolean;
  status: string;
  highlight: MessageAnchor | null;
  sb: number;
  actions: CrewActions;
}

/** A channel or DM: header, messages, and the composer (or the read-only bar). Keyed by channel. */
export const ChannelView = memo(function ChannelView(p: Props) {
  const { channel: ch, sent, mine, picking, actions: a } = p;
  const highlight = p.highlight?.chan === ch.id ? p.highlight : null;
  const entries = useMemo(() => channelEntries(ch, sent), [ch, sent]);
  // Messages that arrive while the channel is open pop in.
  const [seen] = useState(() => new Set(entries.map((e) => e.id)));
  const lastId = entries.at(-1)?.id;
  const [resumedAt, setResumedAt] = useState<number>();
  const anchored = highlight !== null && resumedAt !== highlight.seq;
  const scrollRef = useRef<HTMLDivElement>(null);
  const focusFrame = useRef<number | undefined>(undefined);
  const focusTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const timers = useTimeouts();
  const member = dmMember(ch);
  const faces = ch.memberIds.filter((id) => id !== 'me').slice(0, 4);

  const pin = useCallback(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);
  const cancelFocusPin = useCallback(() => {
    if (focusFrame.current !== undefined) cancelAnimationFrame(focusFrame.current);
    timers.clear(focusTimer.current);
  }, [timers]);

  // Resuming the composer restores auto-scroll after reading a linked message.
  const pinSoon = useCallback(() => {
    if (highlight) setResumedAt(highlight.seq);
    cancelFocusPin();
    focusFrame.current = requestAnimationFrame(pin);
    focusTimer.current = timers.set(pin, 250);
  }, [cancelFocusPin, highlight, pin, timers]);

  // A jump owns this visit's initial scroll, including after the keyboard collapses.
  useLayoutEffect(() => {
    if (!highlight) return;
    cancelFocusPin();
    const center = () => {
      const scroller = scrollRef.current;
      const target =
        scroller &&
        Array.from(scroller.children).find(
          (child): child is HTMLElement =>
            child instanceof HTMLElement && child.dataset.messageId === highlight.msg,
        );
      if (!scroller || !target) {
        pin();
        return;
      }
      scroller.scrollTop = target.offsetTop - (scroller.clientHeight - target.offsetHeight) / 2;
    };
    center();
    const frame = requestAnimationFrame(center);
    return () => cancelAnimationFrame(frame);
  }, [cancelFocusPin, highlight, pin]);

  useLayoutEffect(() => {
    if (anchored) return;
    pin();
    const timer = timers.set(pin, 250);
    return () => timers.clear(timer);
  }, [anchored, lastId, pin, timers]);

  useLayoutEffect(() => cancelFocusPin, [cancelFocusPin]);

  const send = useCallback((text: string) => a.send(ch.id, text), [a, ch.id]);
  const attach = useCallback(() => a.openSheet('attach'), [a]);

  return (
    <>
      <div className={styles.head} style={{ paddingTop: p.sb }}>
        <div className={styles.bar}>
          <button type="button" className={styles.back} onClick={a.goBack} aria-label="Back">
            <Icon name="arrow_back" size={30} />
          </button>
          <button
            type="button"
            className={styles.info}
            onClick={() => a.openSheet('info')}
            data-testid="crew-channel-info"
          >
            <span className={styles.tile} style={{ backgroundColor: ch.bg }} aria-hidden="true">
              {ch.e}
              {member && <span className={styles.presence} />}
            </span>
            <span className={styles.titles}>
              <span className={styles.name}>
                {ch.dm ? channelName(ch) : `# ${ch.id}`}
                {p.muted && (
                  <span className={styles.muted} aria-label="Muted">
                    🔕
                  </span>
                )}
              </span>
              <span className={styles.meta}>
                {!member && faces.length > 0 && (
                  <span className={styles.faces} aria-hidden="true">
                    {faces.map((id) => (
                      <span
                        key={id}
                        className={styles.face}
                        style={{ backgroundColor: MEMBERS[id].bg }}
                      >
                        {MEMBERS[id].e}
                      </span>
                    ))}
                  </span>
                )}
                {channelMeta(ch)}
              </span>
            </span>
            <Icon name="expand_more" size={24} className={styles.chevron} />
          </button>
        </div>
      </div>
      <div ref={scrollRef} className={styles.scroll} data-testid="crew-messages">
        {entries.map((e) =>
          isDivider(e) ? (
            <DayDivider key={e.id} text={e.div} />
          ) : (
            <MessageRow
              key={e.id}
              msg={e}
              mine={mine[e.id]}
              status={e.who === 'me' ? p.status : undefined}
              picking={picking === e.id}
              fresh={!seen.has(e.id)}
              flash={highlight?.msg === e.id ? highlight.seq : undefined}
              onReact={a.react}
              onPick={a.togglePicker}
              onCard={a.openCard}
            />
          ),
        )}
      </div>
      {ch.readOnly ? (
        <div className={styles.readOnly}>
          <div className={styles.readOnlyText}>Only some people can post.</div>
          <div className={styles.help} onClick={a.readOnlyHelp} aria-label="Who can post">
            <Icon name="help" size={28} />
          </div>
        </div>
      ) : (
        <Composer
          placeholder={`Message ${member ? member.name : `#${ch.id}`}`}
          autoFocus={p.autoFocus}
          onSend={send}
          onAttach={attach}
          onFocus={pinSoon}
        />
      )}
    </>
  );
});
